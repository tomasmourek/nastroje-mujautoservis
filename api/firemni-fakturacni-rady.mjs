import { randomUUID } from "node:crypto";
import { chmod, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { druhyRad, noveRady } from "./fakturacni-rady-definice.mjs";
import { vytvoritPilot } from "./fakturacni-rady.mjs";

const PREFIX = "/sestavy/api/fakturacni-rady";
const ID_FIRMY = /^email-[a-f0-9]{32}$/;
const interval = 5 * 60_000;
const platnostPokusu = 90_000;
const intervalRucnihoPokusu = 10_000;
const limitSnimku = 512 * 1024;
const platby = new Set(["hotove", "karta", "prevod", "dobirka", "jine"]);
const chybyCteni = { "ic-obdobi": "IC_OBDOBI", "ic-export": "IC_FORMAT", "zmena-firmy": "IC_COMPANY" };
const identifikatorPokusu = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;
const casPraha = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague", dateStyle: "short" });
const objekt = v => v !== null && typeof v === "object" && !Array.isArray(v);
const klice = (v, pole) => objekt(v) && Object.keys(v).length === pole.length && pole.every(k => Object.hasOwn(v, k));
const text = (v, max) => typeof v === "string" && v.length <= max && !!v.trim()
  && !Array.from(v).some(znak => znak < " " || znak === "\u007f");
const nazevKlic = nazev => nazev.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("cs");
const kod = value => typeof value === "string" && ID_FIRMY.test(value);

function platneIco(ico) {
  if (typeof ico !== "string" || !/^\d{8}$/.test(ico) || ico === "00000000") return false;
  const soucet = [...ico.slice(0, 7)].reduce((soucet, znak, index) => soucet + Number(znak) * (8 - index), 0);
  return Number(ico[7]) === (11 - soucet % 11) % 10;
}

function transakce(db, ulozit) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const vysledek = ulozit();
    db.exec("COMMIT");
    return vysledek;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

function json(res, status, data, dalsi = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...dalsi,
  });
  res.end(JSON.stringify(data));
  return true;
}

async function telo(req, limit = 16_384) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] ?? "")) throw new Error();
  let bajty = 0;
  const casti = [];
  for await (const cast of req.iterator({ destroyOnReturn: false })) {
    bajty += cast.length;
    if (bajty > limit) { req.resume(); throw new Error(); }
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
    if (platneIco(ico) && text(nazev, 500)) return { ico, nazev: nazevKlic(nazev) };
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
  adresar, ucty, potrebaUctu, origin = "https://nastroje.mujautoservis.eu", ted = Date.now,
}) {
  const uloziste = join(adresar, "fakturacni-rady");
  await mkdir(uloziste, { recursive: true, mode: 0o700 });
  await chmod(uloziste, 0o700);
  const cesta = join(uloziste, "pripojeni.sqlite");
  const db = new DatabaseSync(cesta);
  try {
    await chmod(cesta, 0o600);
    db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON");
    transakce(db, () => {
      const prevod = db.prepare("PRAGMA table_info(pripojeni)").all().some(s => s.name === "prihlaseni");
      if (prevod) db.exec("ALTER TABLE pripojeni RENAME TO pripojeni_predchozi");
      db.exec(`CREATE TABLE IF NOT EXISTS pripojeni (
        firma TEXT PRIMARY KEY, ico TEXT NOT NULL, nazev TEXT NOT NULL, nazev_klic TEXT NOT NULL,
        revize INTEGER NOT NULL, aktivni INTEGER NOT NULL CHECK (aktivni IN (0, 1))
      );
      CREATE INDEX IF NOT EXISTS pripojeni_ic ON pripojeni (ico, nazev_klic);
      CREATE TABLE IF NOT EXISTS snimky (
        firma TEXT PRIMARY KEY, pokus TEXT NOT NULL, revize_pripojeni INTEGER NOT NULL,
        rok TEXT NOT NULL, revize INTEGER NOT NULL, poradi_pokusu INTEGER NOT NULL,
        zahajeno INTEGER NOT NULL, zpracovano INTEGER NOT NULL DEFAULT 0
      );`);
      if (prevod) db.exec(`INSERT INTO pripojeni
        SELECT firma, ico, nazev, nazev_klic, revize, prihlaseni IS NOT NULL FROM pripojeni_predchozi;
        DROP TABLE pripojeni_predchozi;`);
    });
  } catch (e) { db.close(); throw e; }
  const ctiPripojeni = db.prepare("SELECT * FROM pripojeni WHERE firma=?");
  const ctiFirmyIc = db.prepare("SELECT * FROM pripojeni WHERE ico=? AND nazev_klic=?");
  const nastavitPripojeni = db.prepare(`INSERT INTO pripojeni VALUES (?,?,?,?,1,1)
    ON CONFLICT(firma) DO UPDATE SET nazev=excluded.nazev, nazev_klic=excluded.nazev_klic,
      revize=pripojeni.revize+1, aktivni=1 WHERE pripojeni.ico=excluded.ico`);
  const odebratPripojeni = db.prepare("UPDATE pripojeni SET aktivni=0, revize=revize+1 WHERE firma=? AND aktivni=1");
  const ctiSnimek = db.prepare("SELECT * FROM snimky WHERE firma=?");
  const smazSnimek = db.prepare("DELETE FROM snimky WHERE firma=?");
  const zapisSnimek = db.prepare("INSERT OR REPLACE INTO snimky VALUES (?,?,?,?,?,?,?,0)");
  const zpracujSnimek = db.prepare("UPDATE snimky SET zpracovano=1 WHERE firma=?");
  const tymy = new Map();
  const dnes = () => casPraha.format(ted());
  const aktualniRok = () => dnes().slice(0, 4);
  let konci = false;

  function tym(firma) {
    if (tymy.has(firma)) return tymy.get(firma);
    if (!kod(firma) || !ctiPripojeni.get(firma)) return null;
    const sluzba = vytvoritPilot({
      soubor: join(uloziste, `${firma}.sqlite`), ucty: new Map(), puvod: origin, firma, interval, dnes, ted,
    });
    tymy.set(firma, sluzba);
    return sluzba;
  }

  function prehledNastaveni(firma, rok = aktualniRok()) {
    const r = ctiPripojeni.get(firma);
    return {
      pripojeni: r ? { ico: r.ico, nazev: r.nazev, aktivni: !!r.aktivni } : null,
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

  function pripojit(res, ucet, data) {
    const firma = ucet.firma;
    const chyba = (status, zprava) => json(res, status, { chyba: zprava });
    if (!klice(data, ["firma", "ico", "nazev"]) || !platneIco(data.ico) || !text(data.nazev, 500)) {
      return chyba(400, "Zadejte platné IČO a název firmy z IC Office.");
    }
    const nazev = data.nazev.trim().replace(/\s+/g, " ");
    const identita = nazevKlic(nazev);
    const vysledek = transakce(db, () => {
      const stavajici = ctiPripojeni.get(firma);
      if (stavajici && stavajici.ico !== data.ico) return "konflikt";
      if (stavajici?.aktivni && stavajici.nazev === nazev) return "stejne";
      if (!ucty.limit([[`fakturacni-rady-pripojeni:${firma}`, 10]])) return "limit";
      nastavitPripojeni.run(firma, data.ico, nazev, identita);
      smazSnimek.run(firma);
      return "ulozeno";
    });
    if (vysledek === "konflikt") return chyba(409, "Tento účet už má číselné řady přiřazené k jiné firmě IC Office.");
    if (vysledek === "limit") return chyba(429, "Příliš mnoho pokusů o připojení. Zkuste to za hodinu.");
    if (vysledek === "ulozeno") tymy.get(firma)?.zneplatnitNacteni();
    return json(res, 200, prehledNastaveni(firma));
  }

  function shodaProfila(pripojeni, ic) {
    return !!(pripojeni && ic && pripojeni.ico === ic.ico && pripojeni.nazev_klic === ic.nazev);
  }

  async function snimek(req, res, akce, ucet, ic, puvodniPripojeni, sluzba) {
    const firma = puvodniPripojeni.firma;
    const chyba = (status, zprava, dalsi) => json(res, status, { chyba: zprava }, dalsi);
    if (firma !== ucet.firma) return chyba(403, "Čísla faktur může synchronizovat jen vlastník týmu.");
    const start = akce === "/snimek/zacit";
    let data;
    try { data = await telo(req, start ? undefined : limitSnimku); }
    catch { return chyba(400, "Neplatný požadavek na synchronizaci."); }
    if (potrebaUctu(req)?.firma !== firma) return chyba(401, "Přihlaste se znovu do Účetních sestav.");
    if (konci) return chyba(503, "Služba se právě restartuje. Zkuste to za chvíli.");
    const hlasiChybu = klice(data, ["pokus", "chyba"]) && typeof data.chyba === "string" && Object.hasOwn(chybyCteni, data.chyba);
    const posilaRadky = klice(data, ["pokus", "radky"]) && Array.isArray(data.radky) && data.radky.length <= 12_000 &&
      data.radky.every(r => klice(r, ["cislo", "forma"]) && text(r.cislo, 128) && platby.has(r.forma));
    if (start ? !klice(data, []) && !(klice(data, ["rucne"]) && data.rucne === true)
      : typeof data.pokus !== "string" || !identifikatorPokusu.test(data.pokus) || (!hlasiChybu && !posilaRadky)) {
      return chyba(400, "Neplatný požadavek na synchronizaci.");
    }

    const vysledek = transakce(db, () => {
      const aktualni = ctiPripojeni.get(firma);
      if (!aktualni?.aktivni || aktualni.revize !== puvodniPripojeni.revize || !shodaProfila(aktualni, ic)) {
        return { konflikt: "Připojení firmy se změnilo. Obnovte panel." };
      }
      const predchozi = ctiSnimek.get(firma);
      const cas = ted();
      const stari = predchozi ? cas - predchozi.zahajeno : Infinity;
      if (start) {
        if (stari < platnostPokusu && !predchozi.zpracovano) return { opakovani: platnostPokusu - stari, probiha: true };
        const mezera = data.rucne ? intervalRucnihoPokusu : interval;
        if (stari < mezera) return { opakovani: mezera - stari };
        const exportRoku = sluzba.zahajitSnimek();
        if (!exportRoku) return { konflikt: "Nejdřív nastavte všechny tři fakturační řady pro aktuální rok." };
        const { rok, revize, rady, poradiPokusu } = exportRoku;
        const pokus = randomUUID();
        zapisSnimek.run(firma, pokus, aktualni.revize, rok, revize, poradiPokusu, cas);
        return { data: { pokus, rok, revize, rady } };
      }

      if (!predchozi || predchozi.pokus !== data.pokus || predchozi.zpracovano || stari >= platnostPokusu ||
          predchozi.revize_pripojeni !== aktualni.revize) {
        return { konflikt: "Pokus o synchronizaci už vypršel nebo byl dokončen." };
      }
      zpracujSnimek.run(firma);
      const { rok, revize, poradi_pokusu: poradiPokusu, zahajeno } = predchozi;
      const verze = { rok, revize, poradiPokusu, zahajeno };
      const neaktualni = { konflikt: "Nastavení fakturačních řad se změnilo. Spusťte synchronizaci znovu." };
      const stav = () => ({ data: prehledSpolecny(firma, ucet, sluzba.stav(firma)).prehled });
      if (hlasiChybu) return sluzba.odmitnoutSnimek(verze, chybyCteni[data.chyba]) ? stav() : neaktualni;
      try {
        return sluzba.prijmoutSnimek(verze, data.radky) ? stav() : neaktualni;
      } catch (e) {
        if (e?.code !== "NEOVERENY_EXPORT") throw e;
        if (!sluzba.odmitnoutSnimek(verze, e.code)) return neaktualni;
        return { neplatny: "Snímek nepotvrdil platná čísla všech tří fakturačních řad." };
      }
    });
    if (vysledek.opakovani) return chyba(vysledek.probiha ? 409 : 429,
      vysledek.probiha ? "Už probíhá synchronizace. Zkuste to za chvíli." : "Přehled byl právě načten. Zkuste to za chvíli.",
      { "Retry-After": String(Math.ceil(vysledek.opakovani / 1000)) });
    if (vysledek.konflikt) return chyba(409, vysledek.konflikt);
    if (vysledek.neplatny) return chyba(422, vysledek.neplatny);
    return json(res, 200, vysledek.data);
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
    if (konci) return chyba(503, "Služba se právě restartuje. Zkuste to za chvíli.");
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
      if (konci) return chyba(503, "Služba se právě restartuje. Zkuste to za chvíli.");
      const firma = ucet.firma;
      if (data.firma !== firma) return chyba(403, "Tuto změnu může provést správce firmy.");
      if (akce === "/pripojit") return pripojit(res, ucet, data);
      if (akce === "/odpojit") {
        if (!klice(data, ["firma"])) return chyba(400, "Neplatný požadavek.");
        transakce(db, () => {
          odebratPripojeni.run(firma);
          smazSnimek.run(firma);
        });
        tymy.get(firma)?.zneplatnitNacteni();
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
      let definice;
      try { definice = definiceZData(data.rady); } catch (e) { return chyba(400, e.message); }
      const konflikt = transakce(db, () => {
        if (!ctiPripojeni.get(firma)?.aktivni) return "Nejdřív spárujte firmu v IC Office.";
        const chyba = tym(firma).zmenitRady(rok, revize, definice);
        if (!chyba && rok === aktualniRok()) smazSnimek.run(firma);
        return chyba;
      });
      if (konflikt) return chyba(409, konflikt);
      return json(res, 200, prehledNastaveni(firma, rok));
    }

    const zWebu = req.method === "GET" && akce === "/stav" && parametry.has("firma");
    const ic = zWebu ? null : hlavickyFirmy(req.headers);
    const ocekavanyProstor = req.headers["x-ic-prostor"];
    const zvolenaFirma = zWebu ? parametry.get("firma") : ocekavanyProstor;
    if ((zvolenaFirma !== undefined && !kod(zvolenaFirma)) ||
        (!zWebu && (req.method !== "GET" || akce !== "/stav") && !zvolenaFirma) ||
        (zWebu && ocekavanyProstor !== undefined && ocekavanyProstor !== zvolenaFirma)) {
      return chyba(403, "Firma se změnila. Obnovte panel.");
    }
    const muzePristupovat = firma => ucty.firemni.smiFakturacniRady(ucet, firma);
    let pripojeni;
    if (zvolenaFirma) {
      if (!muzePristupovat(zvolenaFirma)) return chyba(403, "Tento účet nemá přístup k fakturačním řadám této firmy.");
      pripojeni = ctiPripojeni.get(zvolenaFirma);
      if (!zWebu && !shodaProfila(pripojeni, ic)) return chyba(403, "Firma se změnila. Obnovte panel.");
    } else {
      const pristupna = ic ? ctiFirmyIc.all(ic.ico, ic.nazev).filter(r => muzePristupovat(r.firma)) : [];
      const aktivni = pristupna.filter(r => r.aktivni);
      if (aktivni.length > 1) return json(res, 409, {
        chyba: "Tato firma IC Office je spárovaná s více vašimi týmy. Zvolte konkrétní tým.",
        firmy: aktivni.map(r => r.firma),
      });
      pripojeni = aktivni[0] ?? pristupna[0];
      if (!pripojeni) return chyba(403, "Tento účet nemá přístup k fakturačním řadám této firmy.");
    }
    if (!pripojeni?.aktivni) return chyba(409, "Správce musí spárovat firmu z IC Office.");
    const { firma } = pripojeni;
    const sluzba = tym(firma);
    if (req.method === "GET" && akce === "/stav") {
      return json(res, 200, prehledSpolecny(firma, ucet, sluzba.stav(ucet.firma)).prehled);
    }
    if (req.method === "POST" && (akce === "/snimek/zacit" || akce === "/snimek")) {
      return snimek(req, res, akce, ucet, ic, pripojeni, sluzba);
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
    obsluha,
    zastavit: () => { konci = true; },
    zavrit() {
      konci = true;
      for (const sluzba of tymy.values()) sluzba.zavrit();
      db.close();
    },
  };
}
