import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { chmod, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { druhyRad, noveRady } from "./fakturacni-rady-definice.mjs";
import { vytvoritPilot } from "./fakturacni-rady.mjs";
import { nacistFakturacniRadyNaPozadi, overitFirmuNaPozadi } from "./ucetni-pozadi.mjs";

const PREFIX = "/sestavy/api/fakturacni-rady";
const ID_FIRMY = /^email-[a-f0-9]{32}$/;
const ICO = /^\d{8}$/;
const interval = 5 * 60_000;
const soubehNacitani = 2;
const casPraha = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague", dateStyle: "short" });
const objekt = v => v !== null && typeof v === "object" && !Array.isArray(v);
const klice = (v, pole) => objekt(v) && Object.keys(v).length === pole.length && pole.every(k => Object.hasOwn(v, k));
const text = (v, max) => typeof v === "string" && v.length <= max && !!v.trim()
  && !Array.from(v).some(znak => znak < " " || znak === "\u007f");
const nazevKlic = nazev => nazev.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("cs");
const kod = value => typeof value === "string" && ID_FIRMY.test(value);

function json(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(JSON.stringify(data));
  return true;
}

async function telo(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] ?? "")) throw new Error();
  let bajty = 0;
  const casti = [];
  for await (const cast of req.iterator({ destroyOnReturn: false })) {
    bajty += cast.length;
    if (bajty > 16_384) { req.resume(); throw new Error(); }
    casti.push(cast);
  }
  const obsah = JSON.parse(Buffer.concat(casti).toString("utf8"));
  if (!objekt(obsah)) throw new Error();
  return obsah;
}

function hlavickyFirmy(hlavicky) {
  try {
    const ico = hlavicky["x-ic-ico"];
    const nazev = decodeURIComponent(hlavicky["x-ic-firma"] ?? "");
    if (typeof ico === "string" && ICO.test(ico) && text(nazev, 500)) return { ico, nazev: nazevKlic(nazev) };
  } catch { /* Neplatná hlavička nemůže identifikovat firmu. */ }
  return null;
}

function definiceZData(rady) {
  if (!Array.isArray(rady) || rady.length !== druhyRad.length) throw new Error("Zadejte všechny tři fakturační řady.");
  const formular = new URLSearchParams();
  for (const { id } of druhyRad) {
    const r = rady.find(polozka => polozka?.id === id);
    if (!klice(r, ["id", "prefix", "sirka", "zacatek"]) || typeof r.prefix !== "string" ||
        !Number.isInteger(r.sirka) || !Number.isInteger(r.zacatek)) throw new Error("Zadejte platný formát všech tří řad.");
    formular.set(`${id}-prefix`, r.prefix);
    formular.set(`${id}-sirka`, String(r.sirka));
    formular.set(`${id}-zacatek`, String(r.zacatek));
  }
  return noveRady(formular);
}

export async function otevritFiremniFakturacniRady({
  adresar, klic, ucty, potrebaUctu, origin = "https://nastroje.mujautoservis.eu",
  overitFirmu = overitFirmuNaPozadi, nacistRady = nacistFakturacniRadyNaPozadi, ted = Date.now,
}) {
  const uloziste = join(adresar, "fakturacni-rady");
  await mkdir(uloziste, { recursive: true, mode: 0o700 });
  await chmod(uloziste, 0o700);
  const cesta = join(uloziste, "pripojeni.sqlite");
  const db = new DatabaseSync(cesta);
  try {
    await chmod(cesta, 0o600);
    db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;
      CREATE TABLE IF NOT EXISTS pripojeni (
        firma TEXT PRIMARY KEY, ico TEXT NOT NULL UNIQUE, nazev TEXT NOT NULL, nazev_klic TEXT NOT NULL,
        revize INTEGER NOT NULL, prihlaseni BLOB
      );`);
  } catch (e) { db.close(); throw e; }
  const sifra = Buffer.from(hkdfSync("sha256", klic, "", "ic-office-firemni-fakturacni-rady-v1", 32));
  const ctiPripojeni = db.prepare("SELECT * FROM pripojeni WHERE firma=?");
  const ctiFirmuIc = db.prepare("SELECT firma, nazev_klic FROM pripojeni WHERE ico=?");
  const pripojene = db.prepare("SELECT firma FROM pripojeni WHERE prihlaseni IS NOT NULL ORDER BY firma");
  const nastavitPripojeni = db.prepare(`INSERT INTO pripojeni VALUES (?,?,?,?,?,?)
    ON CONFLICT(firma) DO UPDATE SET nazev=excluded.nazev, nazev_klic=excluded.nazev_klic,
      revize=excluded.revize, prihlaseni=excluded.prihlaseni
    WHERE pripojeni.ico=excluded.ico
      AND pripojeni.revize=excluded.revize-1`);
  const odebratPripojeni = db.prepare(`UPDATE pripojeni SET prihlaseni=NULL, revize=revize+1
    WHERE firma=? AND prihlaseni IS NOT NULL`);
  const tymy = new Map();
  const posledniPokus = new Map();
  const overovani = new Map();
  const dnes = () => casPraha.format(ted());
  const aktualniRok = () => dnes().slice(0, 4);
  const kontrolaPozadi = new AbortController();
  const synchronizace = new Map();

  function kontext(r) {
    return Buffer.from(JSON.stringify([r.firma, r.ico, r.nazev_klic, r.revize]));
  }
  function zasifrovat(r, prihlaseni) {
    const iv = randomBytes(12);
    const c = createCipheriv("aes-256-gcm", sifra, iv);
    c.setAAD(kontext(r));
    const data = Buffer.concat([c.update(JSON.stringify(prihlaseni), "utf8"), c.final()]);
    return Buffer.concat([iv, c.getAuthTag(), data]);
  }
  function desifrovat(r) {
    const obsah = Buffer.from(r.prihlaseni);
    const d = createDecipheriv("aes-256-gcm", sifra, obsah.subarray(0, 12));
    d.setAuthTag(obsah.subarray(12, 28));
    d.setAAD(kontext(r));
    return JSON.parse(Buffer.concat([d.update(obsah.subarray(28)), d.final()]).toString("utf8"));
  }

  function tym(firma) {
    if (tymy.has(firma)) return tymy.get(firma);
    if (!kod(firma) || !ctiPripojeni.get(firma)) return null;
    const sluzba = vytvoritPilot({
      soubor: join(uloziste, `${firma}.sqlite`), ucty: new Map(), puvod: origin, firma, interval, dnes, ted,
      async nacist(definice, rok) {
        const r = ctiPripojeni.get(firma);
        if (kontrolaPozadi.signal.aborted || !r?.prihlaseni) throw Object.assign(new Error(), { code: "IC_ABORTED" });
        const overitPredSpustenim = () => !kontrolaPozadi.signal.aborted && ctiPripojeni.get(firma)?.revize === r.revize;
        const radky = await nacistRady({
          prihlaseni: desifrovat(r), ocekavaneIco: r.ico, nazev: r.nazev, role: "export", definice,
          obdobi: { od: `${rok}-01-01`, do: `${rok}-12-31` },
        }, { overitPredSpustenim });
        if (!overitPredSpustenim()) throw Object.assign(new Error(), { code: "IC_ABORTED" });
        return radky;
      },
    });
    tymy.set(firma, sluzba);
    return sluzba;
  }

  function tick() {
    if (kontrolaPozadi.signal.aborted) return;
    const cas = ted();
    const splatne = pripojene.all().map(r => r.firma)
      .filter(firma => !overovani.has(firma) && !synchronizace.has(firma)
        && cas - (posledniPokus.get(firma) ?? -Infinity) >= interval)
      .sort((a, b) => (posledniPokus.get(a) ?? 0) - (posledniPokus.get(b) ?? 0))
      .slice(0, soubehNacitani - synchronizace.size);
    for (const firma of splatne) {
      posledniPokus.set(firma, cas);
      const prace = Promise.resolve().then(() => tym(firma).obnovit())
        .catch(() => console.error('{"udalost":"chyba-uloziste-fakturacnich-rad"}'))
        .finally(() => synchronizace.delete(firma));
      synchronizace.set(firma, prace);
    }
    return Promise.all(synchronizace.values());
  }

  function prehledNastaveni(firma, rok = aktualniRok()) {
    const r = ctiPripojeni.get(firma);
    return {
      pripojeni: r ? { ico: r.ico, nazev: r.nazev, aktivni: !!r.prihlaseni } : null,
      nastaveni: tym(firma)?.nastaveniRad(rok) ?? { rok, revize: 0, rady: [], uzamceno: rok < aktualniRok() },
      pristupy: ucty.firemni.pristupyKRadam(firma),
    };
  }

  function prehledSpolecny(firma, ucet, stav, rezervace) {
    const jmena = ucty.firemni.jmenaProRady(firma);
    const popsat = r => ({ ...r, uzivatel: jmena.get(r.uzivatel) ?? "Odebraný člen", vlastni: r.uzivatel === ucet.firma });
    const prehled = {
      ...stav, firma, ucet: ucet.firma, muzeNastavit: firma === ucet.firma,
      rady: stav.rady.map(r => ({ ...r, rezervace: r.rezervace.map(popsat), historie: r.historie.map(popsat) })),
    };
    return { prehled, rezervace: rezervace && popsat(rezervace) };
  }

  async function pripojit(req, res, ucet, data) {
    const firma = ucet.firma;
    const chyba = (status, zprava) => json(res, status, { chyba: zprava });
    if (!klice(data, ["firma", "ico", "nazev", "email", "heslo", "emailSpravce", "hesloSpravce"]) ||
        typeof data.ico !== "string" || !ICO.test(data.ico) || !text(data.nazev, 500) ||
        !text(data.email, 320) || !text(data.heslo, 4096) ||
        !text(data.emailSpravce, 320) || !text(data.hesloSpravce, 4096)) {
      return chyba(400, "Vyplňte IČO, název firmy a údaje správce a účtu pro export.");
    }
    if (data.email.trim().toLowerCase() === data.emailSpravce.trim().toLowerCase()) {
      return chyba(400, "Zvolte podúčet IC Office pro pravidelné načítání faktur.");
    }
    const r = ctiPripojeni.get(firma);
    const identita = nazevKlic(data.nazev);
    if (r && r.ico !== data.ico) {
      return chyba(409, "Tento účet už má číselné řady přiřazené k jiné firmě IC Office.");
    }
    if (kontrolaPozadi.signal.aborted) return chyba(503, "Služba se právě restartuje. Zkuste to za chvíli.");
    if (overovani.has(firma) || synchronizace.has(firma)) {
      return chyba(409, "Právě probíhá ověření nebo načítání faktur. Zkuste to za chvíli.");
    }
    if (!ucty.limit([[`fakturacni-rady-pripojeni:${firma}`, 10]])) {
      return chyba(429, "Příliš mnoho pokusů o připojení. Zkuste to za hodinu.");
    }
    const prihlaseni = { email: data.email.trim(), heslo: data.heslo };
    const prerusit = new AbortController();
    const zrusit = () => prerusit.abort();
    res.once("close", zrusit);
    const signal = AbortSignal.any([prerusit.signal, kontrolaPozadi.signal, AbortSignal.timeout(45_000)]);
    const overitShodu = async (udaje, role) => {
      const emailPoductu = role === "spravce" ? prihlaseni.email : undefined;
      const profil = await overitFirmu({ prihlaseni: udaje, ocekavaneIco: data.ico, role, emailPoductu, signal });
      if (profil.ico !== data.ico || nazevKlic(profil.nazev) !== identita) {
        throw Object.assign(new Error(), { code: "IC_COMPANY" });
      }
      return profil;
    };
    const cekani = Promise.resolve().then(async () => {
      await overitShodu({ email: data.emailSpravce.trim(), heslo: data.hesloSpravce }, "spravce");
      return overitShodu(prihlaseni, "export");
    });
    overovani.set(firma, cekani);
    try {
      const icFirma = await cekani;
      if (prerusit.signal.aborted) return true;
      if (kontrolaPozadi.signal.aborted) return chyba(503, "Služba se právě restartuje. Zkuste to za chvíli.");
      if (potrebaUctu(req)?.firma !== firma) return chyba(401, "Přihlaste se znovu do firemního účtu.");
      const jinyTym = ctiFirmuIc.get(icFirma.ico)?.firma;
      if (jinyTym && jinyTym !== firma) return chyba(409, "Pro tuto firmu IC Office už existují týmové číselné řady.");
      const novy = { firma, ico: icFirma.ico, nazev: icFirma.nazev, nazev_klic: identita, revize: (r?.revize ?? 0) + 1 };
      if (nastavitPripojeni.run(firma, novy.ico, novy.nazev, identita, novy.revize, zasifrovat(novy, prihlaseni)).changes !== 1) {
        return chyba(409, "Připojení firmy se mezitím změnilo. Obnovte nastavení.");
      }
      tymy.get(firma)?.zneplatnitNacteni();
      posledniPokus.delete(firma);
      return json(res, 200, prehledNastaveni(firma));
    } catch (e) {
      if (prerusit.signal.aborted) return true;
      if (e?.code === "IC_LOGIN") return chyba(409, "IC Office nepotvrdil přihlašovací údaje.");
      if (e?.code === "IC_COMPANY") return chyba(409, "IC Office nepotvrdil zadané IČO a název firmy.");
      if (e?.code === "IC_ROLE") return chyba(409, "IC Office nepotvrdil správce nebo sdílený podúčet s přístupem k exportu faktur.");
      return chyba(503, "Připojení k IC Office se nepodařilo ověřit. Zkuste to později.");
    } finally { res.off("close", zrusit); overovani.delete(firma); }
  }

  async function obsluha(req, res) {
    const cesta = (req.url ?? "").split("?", 1)[0];
    if (cesta !== PREFIX && !cesta.startsWith(PREFIX + "/")) return false;
    const akce = cesta.slice(PREFIX.length);
    const chyba = (status, zprava) => json(res, status, { chyba: zprava });
    if (req.headers.origin && req.headers.origin !== origin || req.headers["sec-fetch-site"] === "cross-site"
      || req.method === "POST" && req.headers.origin !== origin) {
      return chyba(403, "Požadavek musí přijít z Účetních sestav.");
    }
    const ucet = potrebaUctu(req);
    if (!ucet) return chyba(401, "Přihlaste se do Účetních sestav.");
    if (req.method !== "GET" && req.method !== "POST") return chyba(405, "Nepovolená metoda.");
    const parametry = new URL(req.url, origin).searchParams;

    if (req.method === "GET" && akce === "/nastaveni") {
      const rok = parametry.get("rok") ?? aktualniRok();
      if (parametry.get("firma") !== ucet.firma) return chyba(403, "Nastavení je dostupné správci firmy.");
      if (!/^[1-9]\d{3}$/.test(rok)) return chyba(400, "Zadejte platný rok.");
      return json(res, 200, prehledNastaveni(ucet.firma, rok));
    }

    if (req.method === "POST" && ["/pripojit", "/odpojit", "/nastaveni", "/pristup"].includes(akce)) {
      let data;
      try { data = await telo(req); } catch { return chyba(400, "Neplatný požadavek."); }
      if (potrebaUctu(req)?.firma !== ucet.firma) return chyba(401, "Přihlaste se znovu do firemního účtu.");
      const firma = ucet.firma;
      if (data.firma !== firma) return chyba(403, "Tuto změnu může provést správce firmy.");
      if (akce === "/pripojit") return pripojit(req, res, ucet, data);
      if (akce === "/odpojit") {
        if (!klice(data, ["firma"])) return chyba(400, "Neplatný požadavek.");
        if (overovani.has(firma)) return chyba(409, "Připojení se právě ověřuje. Zkuste to po dokončení.");
        odebratPripojeni.run(firma);
        tymy.get(firma)?.zneplatnitNacteni();
        await synchronizace.get(firma);
        return json(res, 200, prehledNastaveni(firma));
      }
      if (akce === "/pristup") {
        if (!klice(data, ["firma", "email", "povolit"]) || !text(data.email, 254) || typeof data.povolit !== "boolean") {
          return chyba(400, "Zvolte člena týmu a jeho oprávnění.");
        }
        if (!ucty.firemni.nastavitPristupKRade(firma, data.email, data.povolit)) {
          return chyba(409, "Kolega musí nejprve přijmout firemní pozvánku.");
        }
        return json(res, 200, prehledNastaveni(firma));
      }
      const { rok, revize } = data;
      if (!klice(data, ["firma", "rok", "revize", "rady"]) || typeof rok !== "string" || !/^[1-9]\d{3}$/.test(rok)
        || !Number.isSafeInteger(revize) || revize < 0) return chyba(400, "Neplatné nastavení roku.");
      if (!ctiPripojeni.get(firma)?.prihlaseni) return chyba(409, "Nejdřív připojte IC Office.");
      let definice;
      try { definice = definiceZData(data.rady); } catch (e) { return chyba(400, e.message); }
      const konflikt = tym(firma).zmenitRady(rok, revize, definice);
      if (konflikt) return chyba(409, konflikt);
      if (rok === aktualniRok()) posledniPokus.delete(firma);
      return json(res, 200, prehledNastaveni(firma, rok));
    }

    const zWebu = req.method === "GET" && akce === "/stav" && parametry.has("firma");
    const ic = zWebu ? null : hlavickyFirmy(req.headers);
    const spojeni = ic && ctiFirmuIc.get(ic.ico);
    const firma = zWebu ? parametry.get("firma") : spojeni?.nazev_klic === ic?.nazev ? spojeni?.firma : null;
    if (!kod(firma) || !ucty.firemni.smiFakturacniRady(ucet, firma)) {
      return chyba(403, "Tento účet nemá přístup k fakturačním řadám této firmy.");
    }
    const ocekavanyProstor = req.headers["x-ic-prostor"];
    if ((!zWebu && akce !== "/stav" || ocekavanyProstor !== undefined) && ocekavanyProstor !== firma) {
      return chyba(403, "Firma se změnila. Obnovte panel.");
    }
    if (!ctiPripojeni.get(firma)?.prihlaseni) return chyba(409, "Správce musí připojit IC Office.");
    const sluzba = tym(firma);
    if (req.method === "GET" && akce === "/stav") {
      return json(res, 200, prehledSpolecny(firma, ucet, sluzba.stav(ucet.firma)).prehled);
    }
    const vysledek = sluzba.obslouzitRezervaci({
      metoda: req.method, cesta: akce, hlavicky: req.headers, uzivatel: ucet.firma,
    });
    if (!vysledek) return chyba(404, "Požadovaná akce neexistuje.");
    const data = vysledek.data;
    if (data.stav) {
      const { prehled, rezervace } = prehledSpolecny(firma, ucet, data.stav, data.rezervace);
      data.stav = prehled;
      if (Object.hasOwn(data, "rezervace")) data.rezervace = rezervace;
    }
    return json(res, vysledek.status, data);
  }

  return {
    obsluha, tick,
    zastavit: () => kontrolaPozadi.abort(),
    async zavrit() {
      kontrolaPozadi.abort();
      await Promise.allSettled([...synchronizace.values(), ...overovani.values()]);
      for (const sluzba of tymy.values()) sluzba.zavrit();
      sifra.fill(0);
      db.close();
    },
  };
}
