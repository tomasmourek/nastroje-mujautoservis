import { createHash, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { cisloFaktury, druhyRad, legacyRady, mezeryVRade, noveRady, poradi, prekryvRad } from "./fakturacni-rady-definice.mjs";
import { obnovovaniRad, strankaNastaveniRad, strankaRad, stylRad } from "./fakturacni-rady-web.mjs";

const casCz = new Intl.DateTimeFormat("cs-CZ", { dateStyle: "short", timeStyle: "medium", timeZone: "Europe/Prague" });
const sha256 = (s) => createHash("sha256").update(s).digest();
const oknoPrihlaseni = 5 * 60_000;
const limitChyb = 5;
const klicPozadavku = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;
const ocekavaneCislo = /^[A-Z0-9/-]{2,31}$/;
const typJson = "application/json; charset=utf-8";
const neoverenyExport = zprava => Object.assign(new Error(zprava), { code: "NEOVERENY_EXPORT" });
const typHtml = "text/html; charset=utf-8";
const chybyZdroje = {
  IC_LOGIN: "IC Office nepotvrdil přihlášení.",
  IC_COMPANY: "Export nepotvrdil nastavenou firmu.",
  IC_ROLE: "IC Office nepotvrdil oprávnění podúčtu pro export.",
  IC_FORMAT: "Export neprošel kontrolou.",
  IC_NETWORK: "Spojení s IC Office selhalo.",
  IC_ABORTED: "Načítání exportu bylo přerušeno.",
  IC_RESTORE: "IC Office nepotvrdil obnovení původního filtru exportu.",
  IC_OBDOBI: "Doplněk nemohl ověřit období exportu z IC Office.",
  NEOVERENY_EXPORT: "Export neprošel kontrolou fakturačních řad.",
};

function popsatRezervaci(r, lzeDoplnit = false) {
  const historie = [
    { stav: "rezervovano", cas: r.vytvoreno, zdroj: "tym" },
    { stav: "ceka-na-overeni", cas: r.overovani, zdroj: "tym" },
    { stav: "preskoceno", cas: r.preskoceno, zdroj: "ic-office" },
    { stav: "zruseno", cas: r.zruseno, zdroj: "tym" },
    { stav: "nalezeno-v-ic-office", cas: r.pouzito, zdroj: "ic-office" },
  ].filter(({ cas }) => cas !== null);
  const posledni = historie.at(-1);
  const [rok, rada] = r.rada.split(":");
  return {
    cislo: r.cislo, uzivatel: r.uzivatel, rok, rada, vytvoreno: r.vytvoreno, cas: casCz.format(r.vytvoreno),
    zmeneno: posledni.cas, stav: posledni.stav, historie,
    lzeDoplnit: lzeDoplnit && r.doklad === 1 && posledni.stav === "ceka-na-overeni",
  };
}

async function ctiFormular(req) {
  if (req.headers["content-type"]?.split(";", 1)[0] !== "application/x-www-form-urlencoded") {
    return null;
  }
  let delka = 0;
  const casti = [];
  for await (const cast of req.iterator({ destroyOnReturn: false })) {
    delka += cast.length;
    if (delka > 4096) {
      req.resume();
      return null;
    }
    casti.push(cast);
  }
  return new URLSearchParams(Buffer.concat(casti).toString("utf8"));
}

function transakce(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const vysledek = fn();
    db.exec("COMMIT");
    return vysledek;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function nacistPilotniUcty(hodnota) {
  let nastaveni;
  try {
    nastaveni = JSON.parse(hodnota ?? "{}");
  } catch {
    throw new Error("Nastavení pilotních účtů musí být jeden objekt JSON.");
  }
  const objekt = nastaveni && typeof nastaveni === "object" && !Array.isArray(nastaveni);
  const ucty = new Map(objekt ? Object.entries(nastaveni) : []);
  if (ucty.size < 2 || new Set(ucty.values()).size !== ucty.size ||
      [...ucty].some(([jmeno, heslo]) => !/^[a-zA-Z0-9._-]{2,40}$/.test(jmeno) || typeof heslo !== "string" || heslo.length < 10 || !heslo.trim())) {
    throw new Error("Nastav nejméně dva pilotní účty v jednom objektu JSON. Každý potřebuje jiné heslo o nejméně 10 znacích.");
  }
  return ucty;
}

function pripravDatabazi(db, firma, rady) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS nastaveni (id INTEGER PRIMARY KEY CHECK (id = 1), hodnota TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sady_rad (rok TEXT PRIMARY KEY, revize INTEGER NOT NULL, rady TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS stav_rad (rada TEXT PRIMARY KEY, cislo TEXT, nacteno INTEGER NOT NULL, mezery TEXT NOT NULL DEFAULT '[]');
    CREATE TABLE IF NOT EXISTS stav_exportu (
      rok TEXT NOT NULL, revize INTEGER NOT NULL, pokus INTEGER NOT NULL,
      chyba INTEGER NOT NULL DEFAULT 0, cas_chyby INTEGER, kod_chyby TEXT, ulozeny_pokus INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (rok, revize)
    );
    CREATE TABLE IF NOT EXISTS rezervace (
      cislo TEXT PRIMARY KEY, rada TEXT NOT NULL, uzivatel TEXT NOT NULL, vytvoreno INTEGER NOT NULL,
      pouzito INTEGER, preskoceno INTEGER, zruseno INTEGER, doklad INTEGER NOT NULL DEFAULT 0, overovani INTEGER
    );
    CREATE TABLE IF NOT EXISTS pozadavky_rezervaci (
      uzivatel TEXT NOT NULL, klic TEXT NOT NULL, cislo TEXT NOT NULL, rada TEXT NOT NULL, PRIMARY KEY (uzivatel, klic)
    );
  `);
  const legacyZeZdroje = rady.map(({ id, prefix }) => [id, prefix]);
  const nastaveni = JSON.stringify([firma, legacyZeZdroje]);
  transakce(db, () => {
    if (!db.prepare("PRAGMA table_info(stav_exportu)").all().some(s => s.name === "ulozeny_pokus")) {
      db.exec("ALTER TABLE stav_exportu ADD COLUMN ulozeny_pokus INTEGER NOT NULL DEFAULT 0");
    }
    db.prepare("INSERT OR IGNORE INTO nastaveni (id, hodnota) VALUES (1, ?)").run(nastaveni);
    const [ulozenaFirma, legacy] = JSON.parse(db.prepare("SELECT hodnota FROM nastaveni WHERE id = 1").get().hodnota);
    const identitaFirmy = (jmeno) => /^(\d{8})(?: |$)/.exec(jmeno)?.[1] ?? jmeno;
    if (identitaFirmy(ulozenaFirma) !== identitaFirmy(firma) ||
        (rady.length && legacy.length && JSON.stringify(legacy) !== JSON.stringify(legacyZeZdroje))) {
      throw new Error("Databáze patří jiné firmě nebo jiné sadě fakturačních řad.");
    }
    if (rady.length && !legacy.length) {
      if (db.prepare("SELECT 1 FROM sady_rad LIMIT 1").get()) {
        throw new Error("Fakturační řady této databáze už spravuje týmové nastavení.");
      }
      db.prepare("UPDATE nastaveni SET hodnota = ? WHERE id = 1").run(nastaveni);
    }
    const stareRady = legacy.length ? legacyRady(legacy.map(([id, prefix]) => ({ id, prefix }))) : rady;
    if (stareRady.length) {
      const rok = stareRady[0].prefix.slice(0, 4);
      db.prepare("INSERT OR IGNORE INTO sady_rad (rok, revize, rady) VALUES (?, 1, ?)").run(rok, JSON.stringify(stareRady));
      const presunStav = db.prepare("UPDATE stav_rad SET rada = ? WHERE rada = ?");
      const presunRezervace = db.prepare("UPDATE rezervace SET rada = ? WHERE rada = ?");
      const presunPozadavky = db.prepare("UPDATE pozadavky_rezervaci SET rada = ? WHERE rada = ?");
      for (const { id } of stareRady) {
        const klic = `${rok}:${id}`;
        presunStav.run(klic, id);
        presunRezervace.run(klic, id);
        presunPozadavky.run(klic, id);
      }
    }
    if (!db.prepare("PRAGMA table_info(stav_rad)").all().some(({ name }) => name === "mezery")) {
      db.exec("ALTER TABLE stav_rad ADD COLUMN mezery TEXT NOT NULL DEFAULT '[]'");
    }
    const sloupceRezervaci = new Set(db.prepare("PRAGMA table_info(rezervace)").all().map(({ name }) => name));
    if (!sloupceRezervaci.has("preskoceno")) {
      db.exec("ALTER TABLE rezervace ADD COLUMN preskoceno INTEGER;");
    }
    if (!sloupceRezervaci.has("zruseno")) {
      db.exec("ALTER TABLE rezervace ADD COLUMN zruseno INTEGER; DROP INDEX IF EXISTS jedna_aktivni_rezervace;");
    }
    if (!sloupceRezervaci.has("doklad")) {
      db.exec("ALTER TABLE rezervace ADD COLUMN doklad INTEGER NOT NULL DEFAULT 0; DROP INDEX IF EXISTS jedna_aktivni_rezervace;");
    }
    if (!sloupceRezervaci.has("overovani")) {
      db.exec("ALTER TABLE rezervace ADD COLUMN overovani INTEGER;");
    }
    db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS jedna_aktivni_rezervace
      ON rezervace (rada, uzivatel) WHERE doklad = 0 AND pouzito IS NULL AND preskoceno IS NULL AND zruseno IS NULL`);
    db.exec("CREATE INDEX IF NOT EXISTS historie_rady ON rezervace (rada, cislo)");
  });
}

export function vytvoritPilot({ soubor, rady = [], ucty, spravce, puvod, firma, interval, nacist, dnes, ted = Date.now }) {
  if (spravce && !ucty.has(spravce)) throw new Error("Správce řad musí být jedním z pilotních účtů.");
  const legacy = legacyRady(rady);
  const db = new DatabaseSync(soubor);
  try {
    pripravDatabazi(db, firma, legacy);
  } catch (e) {
    db.close();
    throw e;
  }
  const ctiSadu = db.prepare("SELECT revize, rady FROM sady_rad WHERE rok = ?");
  const ctiOstatniSady = db.prepare("SELECT rady FROM sady_rad WHERE rok <> ? ORDER BY rok");
  const ulozitSadu = db.prepare(`
    INSERT INTO sady_rad (rok, revize, rady) VALUES (?, ?, ?)
    ON CONFLICT (rok) DO UPDATE SET revize = excluded.revize, rady = excluded.rady
  `);
  const smazStav = db.prepare("DELETE FROM stav_rad WHERE rada = ?");
  const ctiRadu = db.prepare("SELECT cislo, nacteno, mezery FROM stav_rad WHERE rada = ?");
  const ctiStavExportu = db.prepare("SELECT * FROM stav_exportu WHERE rok = ? AND revize = ?");
  const zahajitExport = db.prepare(`
    INSERT INTO stav_exportu (rok, revize, pokus) VALUES (?, ?, 1)
    ON CONFLICT (rok, revize) DO UPDATE SET pokus = pokus + 1 RETURNING pokus
  `);
  const uspelExport = db.prepare("UPDATE stav_exportu SET chyba = 0, ulozeny_pokus = ? WHERE rok = ? AND revize = ?");
  const selhalExport = db.prepare(`
    UPDATE stav_exportu SET chyba = 1, cas_chyby = ?, kod_chyby = ?
    WHERE rok = ? AND revize = ? AND pokus = ? AND ulozeny_pokus < pokus
  `);
  const zapisRadu = db.prepare(`
    INSERT INTO stav_rad (rada, cislo, nacteno, mezery) VALUES (?, ?, ?, ?)
    ON CONFLICT (rada) DO UPDATE SET cislo = excluded.cislo, nacteno = excluded.nacteno, mezery = excluded.mezery
  `);
  const aktivni = db.prepare(`SELECT * FROM rezervace
    WHERE rada = ? AND pouzito IS NULL AND preskoceno IS NULL AND zruseno IS NULL ORDER BY cislo`);
  const nedavne = db.prepare(`SELECT * FROM rezervace WHERE rada = ?
    ORDER BY MAX(vytvoreno, COALESCE(overovani, 0), COALESCE(pouzito, 0), COALESCE(preskoceno, 0), COALESCE(zruseno, 0)) DESC, cislo DESC
    LIMIT 12`);
  const ctiRezervaci = db.prepare("SELECT * FROM rezervace WHERE cislo = ?");
  const nepotvrzene = db.prepare("SELECT cislo FROM rezervace WHERE rada = ? AND pouzito IS NULL");
  const starsiNeoverene = db.prepare(`SELECT DISTINCT SUBSTR(rada, 1, 4) AS rok FROM rezervace
    WHERE doklad = 1 AND overovani IS NOT NULL AND pouzito IS NULL AND SUBSTR(rada, 1, 4) < ? ORDER BY rok DESC`);
  const potvrdit = db.prepare("UPDATE rezervace SET pouzito = ? WHERE cislo = ?");
  const preskocit = db.prepare(`UPDATE rezervace SET preskoceno = ?
    WHERE cislo = ? AND doklad = 0 AND preskoceno IS NULL AND zruseno IS NULL`);
  const zrusit = db.prepare(`UPDATE rezervace SET zruseno = ?
    WHERE cislo = ? AND rada = ? AND uzivatel = ? AND pouzito IS NULL AND preskoceno IS NULL AND zruseno IS NULL
      AND overovani IS NULL`);
  const krajniRezervace = db.prepare("SELECT MIN(cislo) AS prvni, MAX(cislo) AS posledni FROM rezervace WHERE rada = ?");
  const pridat = db.prepare("INSERT INTO rezervace (cislo, rada, uzivatel, vytvoreno, doklad) VALUES (?, ?, ?, ?, ?)");
  const puvodniPozadavek = db.prepare(`SELECT r.* FROM pozadavky_rezervaci p JOIN rezervace r ON r.cislo = p.cislo
    WHERE p.uzivatel = ? AND p.klic = ?`);
  const ulozitPozadavek = db.prepare("INSERT INTO pozadavky_rezervaci (uzivatel, klic, cislo, rada) VALUES (?, ?, ?, ?)");
  const otevritOverovani = db.prepare(`UPDATE rezervace SET overovani = ?
    WHERE cislo = ? AND overovani IS NULL AND pouzito IS NULL AND preskoceno IS NULL AND zruseno IS NULL`);
  const prihlaseni = new Map([...ucty].map(([uzivatel, heslo]) => [uzivatel, {
    otisk: sha256(`Basic ${Buffer.from(`${uzivatel}:${heslo}`).toString("base64")}`), chyby: 0, do: 0,
  }]));
  const neznamyUcet = { otisk: sha256(""), chyby: 0, do: 0 };
  const aktualniRok = () => dnes().slice(0, 4);
  const klicRady = (rok, id) => `${rok}:${id}`;
  const generace = (rok, revize) => `${rok}:${revize}`;
  let aktualizace, posledniUspesneNacteni;

  function sadaProRok(rok) {
    const sada = ctiSadu.get(rok);
    return sada ? { ...sada, rady: JSON.parse(sada.rady) } : { revize: 0, rady: [] };
  }

  function maCisla(rok) {
    return druhyRad.some(({ id }) => {
      const klic = klicRady(rok, id);
      return ctiRadu.get(klic)?.cislo || krajniRezervace.get(klic).posledni;
    });
  }

  function nastaveniRad(rok) {
    const { revize, rady } = sadaProRok(rok);
    return { rok, revize, rady, uzamceno: rok < aktualniRok() || maCisla(rok) };
  }

  function zmenitRady(rok, revize, rady) {
    return transakce(db, () => {
      const soucasne = nastaveniRad(rok);
      if (soucasne.revize !== revize) return "Nastavení se mezitím změnilo. Načtěte jeho aktuální verzi.";
      if (soucasne.uzamceno) return "Tento rok je uzamčený.";
      const ostatni = ctiOstatniSady.all(rok).flatMap(({ rady }) => JSON.parse(rady));
      const kolize = prekryvRad(rady, ostatni);
      if (kolize) return kolize;
      ulozitSadu.run(rok, revize + 1, JSON.stringify(rady));
      for (const { id } of druhyRad) smazStav.run(klicRady(rok, id));
      return null;
    });
  }

  function ulozitExport(rok, { revize, rady }, jeAktualniRok, pokus, radky, nacteno) {
    if (radky.length !== rady.length || radky.some(({ id, cisla }, index) => {
      const rada = rady[index];
      return id !== rada.id || cisla.some((cislo, i) => poradi(rada, cislo) === null || (i > 0 && cislo <= cisla[i - 1]));
    })) {
      throw neoverenyExport("Export nepotvrdil všechny řady.");
    }
    return transakce(db, () => {
      const exportRoku = ctiStavExportu.get(rok, revize);
      if ((jeAktualniRok && rok !== aktualniRok()) || ctiSadu.get(rok)?.revize !== revize ||
          exportRoku?.pokus !== pokus || exportRoku.ulozeny_pokus >= pokus) return false;
      for (const [index, { id, cisla }] of radky.entries()) {
        const rada = rady[index];
        const ulozenaRada = klicRady(rok, id);
        const cislo = cisla.at(-1) ?? null;
        const predchozi = ctiRadu.get(ulozenaRada)?.cislo;
        if (predchozi && (!cislo || cislo < predchozi)) throw neoverenyExport("Nový export nepotvrdil dříve evidované číslo.");
        const { prvni } = krajniRezervace.get(ulozenaRada);
        zapisRadu.run(ulozenaRada, cislo, nacteno, JSON.stringify(mezeryVRade(rada, cisla, prvni)));
        const obsazena = new Set(cisla);
        for (const { cislo: rezervovane } of nepotvrzene.all(ulozenaRada)) {
          if (obsazena.has(rezervovane)) potvrdit.run(nacteno, rezervovane);
          else if (cislo && rezervovane < cislo) preskocit.run(nacteno, rezervovane);
        }
      }
      uspelExport.run(pokus, rok, revize);
      return true;
    });
  }

  function zahajitSnimek() {
    const rok = aktualniRok();
    const { revize, rady } = sadaProRok(rok);
    if (!revize) return null;
    return { rok, revize, rady, poradiPokusu: zahajitExport.get(rok, revize).pokus };
  }

  function prijmoutSnimek({ rok, revize, poradiPokusu, zahajeno }, faktury) {
    const sada = sadaProRok(rok);
    if (rok !== aktualniRok() || sada.revize !== revize) return false;
    const cislaRad = new Map(sada.rady.map(({ id }) => [id, new Set()]));
    for (const { cislo: cisloZExportu, forma } of faktury) {
      const cislo = cisloZExportu.toUpperCase();
      const rada = sada.rady.find(({ prefix }) => cislo.startsWith(prefix));
      if (!rada) continue;
      const cisla = cislaRad.get(rada.id);
      if (forma !== rada.id || poradi(rada, cislo) === null || cisla.has(cislo)) {
        throw neoverenyExport("Export obsahuje nejednoznačné číslo v některé fakturační řadě.");
      }
      cisla.add(cislo);
    }
    const radky = sada.rady.map(({ id }) => ({ id, cisla: [...cislaRad.get(id)].sort() }));
    const prijato = ulozitExport(rok, sada, true, poradiPokusu, radky, zahajeno);
    if (prijato) posledniUspesneNacteni = generace(rok, revize);
    return prijato;
  }

  function odmitnoutSnimek({ rok, revize, poradiPokusu }, kod) {
    if (rok !== aktualniRok() || sadaProRok(rok).revize !== revize) return false;
    const zapsano = selhalExport.run(ted(), kod, rok, revize, poradiPokusu).changes === 1;
    if (zapsano) posledniUspesneNacteni = undefined;
    return zapsano;
  }

  async function nacistRok(rok, sada, jeAktualniRok) {
    const { revize } = sada;
    let pokus;
    try {
      ({ pokus } = zahajitExport.get(rok, revize));
      const radky = await nacist(sada.rady, rok);
      return ulozitExport(rok, sada, jeAktualniRok, pokus, radky, ted());
    } catch (e) {
      const kod = Object.hasOwn(chybyZdroje, e?.code) ? e.code : "NEOVERENY_EXPORT";
      if (jeAktualniRok) posledniUspesneNacteni = undefined;
      if (pokus === undefined || selhalExport.run(ted(), kod, rok, revize, pokus).changes === 1) {
        console.warn("Pilot číslování: aktualizace selhala.", kod);
      }
      return false;
    }
  }

  function obnovit() {
    if (aktualizace) return aktualizace;
    const rok = aktualniRok();
    const sada = sadaProRok(rok);
    aktualizace = Promise.resolve().then(async () => {
      const prijato = !!sada.revize && await nacistRok(rok, sada, true);
      if (prijato) posledniUspesneNacteni = generace(rok, sada.revize);
      for (const { rok: starsiRok } of starsiNeoverene.all(rok)) {
        await nacistRok(starsiRok, sadaProRok(starsiRok), false);
      }
      return prijato;
    }).finally(() => { aktualizace = undefined; });
    return aktualizace;
  }

  function stavNacteni(rok, revize, nacteno, exportRoku) {
    if (!revize) return "neplatne-rady";
    if (exportRoku?.chyba) return "chyba";
    if (nacteno === null) return "ceka";
    return posledniUspesneNacteni === generace(rok, revize) && ted() - nacteno < 2 * interval ? "cerstvy" : "zastaraly";
  }

  function stav(uzivatel, rok = aktualniRok()) {
    const { revize, rady } = sadaProRok(rok);
    const nacteno = ctiRadu.get(klicRady(rok, "hotove"))?.nacteno ?? null;
    const exportRoku = ctiStavExportu.get(rok, revize);
    const stavZdroje = stavNacteni(rok, revize, nacteno, exportRoku);
    const posledniChybaZdroje = exportRoku?.cas_chyby == null ? null : {
      cas: exportRoku.cas_chyby, popis: chybyZdroje[exportRoku.kod_chyby] ?? chybyZdroje.NEOVERENY_EXPORT,
    };
    const cerstve = stavZdroje === "cerstvy";
    const texty = {
      "neplatne-rady": `Pro rok ${rok} chybí nastavení fakturačních řad.`,
      ceka: "Čekáme na první ověřený export z IC Office.",
      chyba: nacteno === null ? "Export z IC Office se nepodařilo ověřit."
        : `Export z IC Office se nepodařilo ověřit. Poslední ověření ${casCz.format(nacteno)}.`,
      zastaraly: nacteno === null ? "" : `Poslední uložený přehled ${casCz.format(nacteno)}.`,
      cerstvy: nacteno === null ? "" : `Naposledy ověřeno ${casCz.format(nacteno)}.`,
    };
    return {
      nacteno,
      stavZdroje,
      posledniChybaZdroje,
      stavNacteni: texty[stavZdroje] + (cerstve ? "" : " Nové rezervace jsou pozastavené."),
      muzeNastavit: !!spravce && uzivatel === spravce,
      rady: druhyRad.map(({ id, nazev }, index) => {
        const rada = rady[index];
        const klic = klicRady(rok, id);
        const zaznam = ctiRadu.get(klic);
        const cislo = zaznam?.cislo ?? null;
        const rezervovane = aktivni.all(klic);
        const rezervace = rezervovane.map((r) => popsatRezervaci(r, cerstve && r.uzivatel === uzivatel));
        const historie = nedavne.all(klic).map((r) => popsatRezervaci(r, cerstve && r.uzivatel === uzivatel));
        const vlastniCislo = rezervovane.find((r) => r.doklad === 0 && r.uzivatel === uzivatel)?.cislo ?? null;
        const posledni = krajniRezervace.get(klic).posledni;
        const mezery = JSON.parse(zaznam?.mezery ?? "[]");
        const pocetMezer = rada ? mezery.reduce((pocet, rozsah) => pocet + poradi(rada, rozsah.do) - poradi(rada, rozsah.od) + 1, 0) : 0;
        const posledniPoradi = rada ? Math.max(poradi(rada, posledni) ?? -1, poradi(rada, cislo) ?? -1) : -1;
        const dalsi = posledniPoradi < 0 ? rada?.zacatek ?? Infinity : Math.max(posledniPoradi + 1, rada.zacatek ?? 0);
        const vycerpano = !!rada && Number.isFinite(dalsi) && dalsi >= 10 ** rada.sirka;
        const dalsiCislo = rada && cerstve && Number.isFinite(dalsi) && !vycerpano ? cisloFaktury(rada, dalsi) : null;
        const akce = vlastniCislo ? "Máte rezervaci"
          : !rada ? "Řada není nastavená"
          : !Number.isFinite(dalsi) ? "Chybí ověřené číslo"
          : vycerpano ? "Řada vyčerpána" : "Rezervovat";
        return { id, nazev, prefix: rada?.prefix, sirka: rada?.sirka, cislo, rezervace, historie, akce, vlastniCislo, mezery, pocetMezer,
          dalsiCislo, lzePouzitRezervaci: !!vlastniCislo && cerstve, lzeRezervovat: !!dalsiCislo && !vlastniCislo };
      }),
    };
  }

  function rezervovat(id, uzivatel, klic, proDoklad = false) {
    return transakce(db, () => {
      const rok = aktualniRok();
      const ulozenaRada = klicRady(rok, id);
      const predchozi = klic && puvodniPozadavek.get(uzivatel, klic);
      if (predchozi) return predchozi.rada === ulozenaRada && predchozi.doklad === Number(proDoklad) ? predchozi.cislo : null;
      const rada = stav(uzivatel, rok).rady.find((r) => r.id === id);
      if (!rada || (proDoklad ? !rada.dalsiCislo : !rada.lzePouzitRezervaci && !rada.lzeRezervovat)) return null;
      let cislo = proDoklad ? null : rada.vlastniCislo;
      if (!cislo) {
        cislo = rada.dalsiCislo;
        pridat.run(cislo, ulozenaRada, uzivatel, ted(), Number(proDoklad));
      }
      if (klic) ulozitPozadavek.run(uzivatel, klic, cislo, ulozenaRada);
      return cislo;
    });
  }

  function pripravitOvereni(uzivatel, klic) {
    return transakce(db, () => {
      const r = puvodniPozadavek.get(uzivatel, klic);
      if (r?.doklad !== 1 || r.pouzito !== null || r.preskoceno !== null || r.zruseno !== null) return false;
      if (r.overovani !== null) return true;
      const rok = aktualniRok();
      const nacteno = ctiRadu.get(r.rada)?.nacteno ?? null;
      const { revize } = sadaProRok(rok);
      if (!r.rada.startsWith(`${rok}:`) || stavNacteni(rok, revize, nacteno, ctiStavExportu.get(rok, revize)) !== "cerstvy") return false;
      return otevritOverovani.run(ted(), r.cislo).changes === 1;
    });
  }

  function potvrzeniRezervace(uzivatel, klic, aktualniStav) {
    const r = puvodniPozadavek.get(uzivatel, klic);
    if (r?.doklad !== 1) return null;
    return popsatRezervaci(r, r.rada.startsWith(`${aktualniRok()}:`) && aktualniStav.stavZdroje === "cerstvy");
  }

  function zrusitRezervaci(id, uzivatel, cislo) {
    return transakce(db, () => zrusit.run(ted(), cislo, klicRady(aktualniRok(), id), uzivatel).changes === 1);
  }

  function obslouzitRezervaci({ metoda, cesta, hlavicky, uzivatel }) {
    const radek = /^\/rezervovat\/(hotove|karta|prevod)$/.exec(cesta);
    const zruseni = /^\/zrusit-rezervaci\/(hotove|karta|prevod)$/.exec(cesta);
    const hledat = metoda === "GET" && cesta === "/rezervace-dokladu";
    const overit = metoda === "POST" && cesta === "/overit-rezervaci-dokladu";
    const rezervaceRady = metoda === "POST" && radek;
    if (metoda === "POST" && zruseni) {
      const cislo = hlavicky["x-rezervovane-cislo"];
      if (typeof cislo !== "string" || !ocekavaneCislo.test(cislo)) {
        return { status: 400, data: { chyba: "Chybí platné rezervované číslo." } };
      }
      const zruseno = zrusitRezervaci(zruseni[1], uzivatel, cislo);
      return { status: zruseno ? 200 : 409, data: { cislo: zruseno ? cislo : null, stav: stav(uzivatel) } };
    }
    if (!hledat && !overit && !rezervaceRady) return null;
    const klic = hlavicky["idempotency-key"];
    if (typeof klic !== "string" || !klicPozadavku.test(klic)) {
      return { status: 400, data: { chyba: "Chybí platný klíč požadavku." } };
    }
    if (rezervaceRady) {
      const rezim = hlavicky["x-rezervace-dokladu"];
      if (rezim !== undefined && rezim !== "1") {
        return { status: 400, data: { chyba: "Neznámý režim rezervace." } };
      }
      const proDoklad = rezim === "1";
      const cislo = rezervovat(radek[1], uzivatel, klic, proDoklad);
      const aktualni = stav(uzivatel);
      const rezervace = proDoklad && cislo ? potvrzeniRezervace(uzivatel, klic, aktualni) : null;
      const data = proDoklad ? { cislo, stav: aktualni, rezervace } : { cislo, stav: aktualni };
      return { status: cislo ? 200 : 409, data };
    }
    const uspesny = !overit || pripravitOvereni(uzivatel, klic);
    const aktualni = stav(uzivatel);
    const rezervace = potvrzeniRezervace(uzivatel, klic, aktualni);
    return { status: uspesny ? 200 : 409, data: { cislo: rezervace?.cislo ?? null, stav: aktualni, rezervace } };
  }

  const server = createServer(async (req, res) => {
    const odpovez = (kod, telo, typ = "text/plain; charset=utf-8", dalsi = {}) => {
      res.writeHead(kod, {
        "Content-Type": typ, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
        ...dalsi,
      }).end(telo);
    };
    if (req.method === "GET" && req.url === "/health") return odpovez(200, "ok");
    const vyzva = { "WWW-Authenticate": 'Basic realm="Fakturacni rady", charset="UTF-8"' };
    const hlavicka = req.headers.authorization;
    if (!hlavicka) return odpovez(401, "Přehled vyžaduje přihlášení.", undefined, vyzva);
    const kod = /^Basic ([A-Za-z0-9+/]+={0,2})$/.exec(hlavicka)?.[1];
    const uzivatel = kod ? Buffer.from(kod, "base64").toString("utf8").split(":", 1)[0] : "";
    const ucet = prihlaseni.get(uzivatel) ?? neznamyUcet;
    const cas = ted();
    if (cas >= ucet.do) ucet.chyby = 0;
    if (ucet.chyby >= limitChyb) return odpovez(429, "Příliš mnoho chybných přihlášení. Zkuste to později.", undefined, {
      "Retry-After": String(Math.ceil((ucet.do - cas) / 1000)),
    });
    if (!timingSafeEqual(sha256(hlavicka), ucet.otisk) || ucet === neznamyUcet) {
      if (ucet.chyby === 0) ucet.do = cas + oknoPrihlaseni;
      ucet.chyby += 1;
      return odpovez(401, "Přehled vyžaduje přihlášení.", undefined, vyzva);
    }
    try {
      if (req.method === "GET" && req.url === "/") {
        return odpovez(200, strankaRad(stav(uzivatel), uzivatel), typHtml);
      }
      if (req.method === "GET" && req.url === "/styl.css") return odpovez(200, stylRad, "text/css; charset=utf-8");
      if (req.method === "GET" && req.url === "/obnovovani.js") return odpovez(200, obnovovaniRad, "text/javascript; charset=utf-8");
      if (req.method === "GET" && req.url === "/stav") return odpovez(200, JSON.stringify(stav(uzivatel)), typJson);
      if (req.method === "POST" && req.url === "/historie-rezervace") {
        if (req.headers.origin !== puvod) return odpovez(403, "Historii lze dohledat ze stránky přehledu řad.");
        const cislo = (await ctiFormular(req))?.get("cislo")?.trim().toUpperCase();
        if (!ocekavaneCislo.test(cislo ?? "")) {
          return odpovez(400, strankaRad(stav(uzivatel), uzivatel, "Zadejte platné číslo faktury."), typHtml);
        }
        const r = ctiRezervaci.get(cislo);
        const vysledek = { cislo, rezervace: r ? popsatRezervaci(r) : null };
        return odpovez(200, strankaRad(stav(uzivatel), uzivatel, "", vysledek), typHtml);
      }
      const { pathname, searchParams } = new URL(req.url, puvod);
      if (pathname === "/nastaveni-rad") {
        if (uzivatel !== spravce) return odpovez(403, "Nastavení je dostupné jen správci fakturačních řad.");
        const letos = aktualniRok();
        if (req.method === "GET") {
          const rok = searchParams.get("rok") ?? letos;
          if (!/^[1-9]\d{3}$/.test(rok)) return odpovez(400, "Zadejte platný rok.");
          const zprava = searchParams.get("ulozeno") === "1" ? "Nastavení bylo uloženo." : "";
          return odpovez(200, strankaNastaveniRad(nastaveniRad(rok), letos, zprava), typHtml);
        }
        if (req.method === "POST") {
          if (req.headers.origin !== puvod) return odpovez(403, "Nastavení lze uložit ze stránky nastavení.");
          const formular = await ctiFormular(req);
          const rok = formular?.get("rok");
          const revize = formular?.get("revize");
          if (!/^[1-9]\d{3}$/.test(rok ?? "") || !/^\d{1,15}$/.test(revize ?? "")) return odpovez(400, "Neplatné nastavení roku.");
          let definice;
          try {
            definice = noveRady(formular);
          } catch (e) {
            return odpovez(400, strankaNastaveniRad(nastaveniRad(rok), letos, e.message, formular), typHtml);
          }
          const chyba = zmenitRady(rok, Number(revize), definice);
          if (chyba) return odpovez(409, strankaNastaveniRad(nastaveniRad(rok), letos, chyba), typHtml);
          if (rok === aktualniRok()) {
            if (aktualizace) void aktualizace.then(obnovit);
            else void obnovit();
          }
          return odpovez(303, "", undefined, { Location: `/nastaveni-rad?rok=${rok}&ulozeno=1` });
        }
      }
      if (req.method === "GET" && req.url === "/rezervace-dokladu" || req.headers.accept === "application/json" ||
          req.method === "POST" && req.url === "/overit-rezervaci-dokladu") {
        if (req.method === "POST" && req.headers.origin !== puvod) return odpovez(403, "Rezervace je dostupná z přehledu řad.");
        const vysledek = obslouzitRezervaci({ metoda: req.method, cesta: req.url, hlavicky: req.headers, uzivatel });
        if (vysledek) return odpovez(vysledek.status, JSON.stringify(vysledek.data), typJson);
      }
      const radek = /^\/rezervovat\/(hotove|karta|prevod)$/.exec(req.url);
      if (req.method === "POST" && radek) {
        if (req.headers.origin !== puvod) return odpovez(403, "Rezervaci lze vytvořit z přehledu řad.");
        if (!rezervovat(radek[1], uzivatel)) {
          return odpovez(409, strankaRad(stav(uzivatel), uzivatel, "Číslo se nepodařilo rezervovat."), typHtml);
        }
        return odpovez(303, "", undefined, { Location: "/" });
      }
      const zruseni = /^\/zrusit-rezervaci\/(hotove|karta|prevod)$/.exec(req.url);
      if (req.method === "POST" && zruseni) {
        if (req.headers.origin !== puvod) return odpovez(403, "Rezervaci lze zrušit z přehledu řad.");
        const cislo = (await ctiFormular(req))?.get("cislo");
        if (typeof cislo !== "string" || !ocekavaneCislo.test(cislo)) return odpovez(400, "Chybí platné rezervované číslo.");
        const zruseno = zrusitRezervaci(zruseni[1], uzivatel, cislo);
        if (!zruseno) return odpovez(409, strankaRad(stav(uzivatel), uzivatel, "Tato rezervace už není aktivní."), typHtml);
        return odpovez(303, "", undefined, { Location: "/" });
      }
      return odpovez(404, "Stránka nenalezena.");
    } catch {
      return odpovez(500, "Přehled se nepodařilo načíst.");
    }
  });
  return {
    server, obnovit, stav, nastaveniRad, zmenitRady, zahajitSnimek, prijmoutSnimek, odmitnoutSnimek, obslouzitRezervaci,
    zneplatnitNacteni: () => { posledniUspesneNacteni = undefined; },
    zavrit: () => db.close(),
  };
}
