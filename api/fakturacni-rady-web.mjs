import { druhyRad } from "./fakturacni-rady-definice.mjs";

const html = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]);
const casCz = new Intl.DateTimeFormat("cs-CZ", { dateStyle: "short", timeStyle: "medium", timeZone: "Europe/Prague" });
const popisyRezervace = {
  rezervovano: "Rezervováno",
  "ceka-na-overeni": "Čeká na ověření v IC Office",
  "nalezeno-v-ic-office": "Číslo nalezeno v IC Office",
  preskoceno: "Přeskočeno v exportu",
  zruseno: "Rezervace zrušena",
};

function casZmeny(cas) {
  return `<time datetime="${new Date(cas).toISOString()}">${html(casCz.format(cas))}</time>`;
}

export function strankaRad({ stavNacteni, posledniChybaZdroje, rady, muzeNastavit }, uzivatel, upozorneni = "", vyhledani) {
  const radky = rady.map(({ id, nazev, cislo, rezervace, historie, akce, lzeRezervovat, mezery, pocetMezer, dalsiCislo, vlastniCislo }) => `
    <tr>
      <th scope="row">${html(nazev)}</th>
      <td class="cislo">${html(cislo ?? "—")}</td>
      <td class="cislo">${html(dalsiCislo ?? "—")}</td>
      <td>${rezervace.length ? `<ul>${rezervace.map((r) =>
        `<li><strong class="cislo">${html(r.cislo)}</strong> <span>${html(r.uzivatel)}</span>
          <small>${html(popisyRezervace[r.stav])} · ${casZmeny(r.zmeneno)}</small></li>`).join("")}</ul>`
        : "Žádné"}
        ${historie.length ? `<details class="posledni-zmeny"><summary>Poslední změny</summary>
          <ul>${historie.map((r) => `<li><span class="cislo">${html(r.cislo)}</span> ${html(r.uzivatel)}
            <small>${html(popisyRezervace[r.stav])} · ${casZmeny(r.zmeneno)}</small></li>`).join("")}</ul>
        </details>` : ""}</td>
      <td>${mezery.length ? `<details class="mezery"><summary>${pocetMezer}</summary>
        <ul>${mezery.map(({ od, do: doCisla }) => `<li class="cislo">${html(od === doCisla ? od : `${od}–${doCisla}`)}</li>`).join("")}</ul></details>` : "—"}</td>
      <td>${vlastniCislo
        ? `<form method="post" action="/zrusit-rezervaci/${html(id)}">
          <input type="hidden" name="cislo" value="${html(vlastniCislo)}">
          <button type="submit" class="vedlejsi" aria-label="Uvolnit číslo, ${html(nazev)}">Uvolnit</button></form>`
        : lzeRezervovat
        ? `<form method="post" action="/rezervovat/${html(id)}"><button aria-label="Rezervovat číslo, ${html(nazev)}">Rezervovat</button></form>`
        : html(akce === "Rezervovat" ? "Pozastaveno" : akce)}</td>
    </tr>`).join("");
  return `<!doctype html>
<html lang="cs">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fakturační řady IC Office</title>
  <link rel="stylesheet" href="/styl.css">
  <script src="/obnovovani.js" defer></script>
</head>
<body>
  <main>
    <header>
      <div>
        <h1 id="nadpis">Fakturační řady IC Office</h1>
        <p id="stav-nacteni" role="status">${html(stavNacteni)}</p>
        <p id="chyba-zdroje"${posledniChybaZdroje ? "" : " hidden"}>${posledniChybaZdroje
          ? `Poslední problém se synchronizací nastal ${casZmeny(posledniChybaZdroje.cas)}. ${html(posledniChybaZdroje.popis)}` : ""}</p>
        <p id="spojeni" role="status" hidden>Spojení s přehledem je přerušené. Vidíte stav z posledního načtení.</p>
      </div>
      <div class="uzivatel"><span>${html(uzivatel)}</span><a href="/">Obnovit přehled</a>
        ${muzeNastavit ? '<a href="/nastaveni-rad">Nastavení řad</a>' : ""}</div>
    </header>
    ${upozorneni ? `<p class="upozorneni" role="alert">${html(upozorneni)}</p>` : ""}
    <div class="prehled" role="region" aria-labelledby="nadpis" tabindex="0">
      <table aria-labelledby="nadpis">
        <thead><tr><th scope="col">Úhrada</th><th scope="col">Poslední číslo</th><th scope="col">Další volné</th><th scope="col">Rezervace týmu</th><th scope="col">Chybí v exportu</th><th scope="col">Akce</th></tr></thead>
        <tbody>${radky}</tbody>
      </table>
    </div>
    <p class="poznamka">Rezervace platí v tomto přehledu. Stav „Číslo nalezeno v IC Office“ vychází z exportu vystavených faktur. Při ručním vystavení zkontrolujte i konkrétní doklad v IC Office.</p>
    <form class="vyhledani" method="post" action="/historie-rezervace">
      <label>Číslo faktury <input name="cislo" value="${html(vyhledani?.cislo ?? "")}" minlength="2" maxlength="31" autocapitalize="characters" spellcheck="false" required></label>
      <button type="submit" class="vedlejsi">Dohledat historii</button>
    </form>
    ${vyhledani ? `<section class="historie-cisla" data-cislo="${html(vyhledani.cislo)}" aria-label="Historie čísla ${html(vyhledani.cislo)}">
      <h2 class="cislo">${html(vyhledani.cislo)}</h2>
      ${vyhledani.rezervace ? `
      <p>Rezervoval ${html(vyhledani.rezervace.uzivatel)}.</p>
      <ol>${vyhledani.rezervace.historie.map((zmena) =>
        `<li>${html(popisyRezervace[zmena.stav])} · ${casZmeny(zmena.cas)}</li>`).join("")}</ol>`
      : "<p>V týmovém přehledu pro toto číslo není uložená rezervace.</p>"}
    </section>` : ""}
  </main>
</body>
</html>`;
}

export function strankaNastaveniRad({ rok, revize, rady, uzamceno }, letos, zprava = "", vstup) {
  const pole = druhyRad.map(({ id, nazev }, index) => {
    const rada = rady[index];
    const hodnota = (klic) => html(vstup?.get(`${id}-${klic}`) ?? rada?.[klic] ?? "");
    return `<fieldset${uzamceno ? " disabled" : ""}>
      <legend>${html(nazev)}</legend>
      <div class="pole-rady">
        <label>Prefix <input name="${id}-prefix" value="${hodnota("prefix")}" maxlength="22" required autocapitalize="characters" spellcheck="false"></label>
        <label>Počet číslic <input name="${id}-sirka" value="${hodnota("sirka")}" type="number" min="1" max="9" required></label>
        <label>První pořadí <input name="${id}-zacatek" value="${hodnota("zacatek")}" type="number" min="0" max="999999999" required></label>
      </div>
    </fieldset>`;
  }).join("");
  return `<!doctype html>
<html lang="cs">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Nastavení fakturačních řad IC Office</title>
  <link rel="stylesheet" href="/styl.css">
</head>
<body>
  <main>
    <header>
      <h1>Nastavení fakturačních řad</h1>
      <a href="/">Přehled řad</a>
    </header>
    <form class="vyber-roku" method="get" action="/nastaveni-rad">
      <label>Rok <input name="rok" value="${rok}" type="number" min="1000" max="9999" required></label>
      <button type="submit" class="vedlejsi">Zobrazit rok</button>
      <a href="/nastaveni-rad?rok=${Number(letos) + 1}">Příští rok</a>
    </form>
    ${zprava ? `<p class="zprava" role="status">${html(zprava)}</p>` : ""}
    <p>Prefix může obsahovat písmena A–Z, číslice, pomlčku nebo lomítko. Například prefix H2027- a čtyři číslice od 1 dají H2027-0001.</p>
    ${uzamceno ? '<p class="zprava">Nastavení minulého roku nebo období s evidovanými čísly je uzamčené.</p>' : ""}
    <form class="definice-rad" method="post" action="/nastaveni-rad">
      <input type="hidden" name="rok" value="${rok}">
      <input type="hidden" name="revize" value="${revize}">
      ${pole}
      ${uzamceno ? "" : '<button type="submit">Uložit řady</button>'}
    </form>
  </main>
</body>
</html>`;
}

export const obnovovaniRad = `
let probihaObnova = false;
async function obnovitPrehled() {
  const tabulka = document.querySelector("tbody");
  if (document.hidden || probihaObnova) return;
  const spojeni = document.querySelector("#spojeni");
  const historie = document.querySelector(".historie-cisla");
  function oznacitSpojeni(ok) {
    spojeni.hidden = ok;
    for (const odeslat of tabulka.querySelectorAll("button[type=submit], form button")) odeslat.disabled = !ok;
  }
  probihaObnova = true;
  try {
    const dotaz = { cache: "no-store", signal: AbortSignal.timeout(10000) };
    const odpoved = historie
      ? await fetch("/historie-rezervace", { ...dotaz, method: "POST", body: new URLSearchParams({ cislo: historie.dataset.cislo }) })
      : await fetch("/", dotaz);
    if (!odpoved.ok) return oznacitSpojeni(false);
    const aktualni = new DOMParser().parseFromString(await odpoved.text(), "text/html");
    const noveRadky = aktualni.querySelector("tbody");
    const novyStav = aktualni.querySelector("#stav-nacteni");
    const novaChyba = aktualni.querySelector("#chyba-zdroje");
    const novaHistorie = aktualni.querySelector(".historie-cisla");
    if (!noveRadky || !novyStav || !novaChyba || (historie && !novaHistorie)) return oznacitSpojeni(false);
    oznacitSpojeni(true);
    if (!tabulka.contains(document.activeElement) && !tabulka.isEqualNode(noveRadky)) {
      for (const [index, radek] of Array.from(tabulka.rows).entries()) {
        for (const druh of [".posledni-zmeny", ".mezery"]) {
          const puvodni = radek.querySelector(druh);
          const nove = noveRadky.rows[index]?.querySelector(druh);
          if (puvodni?.open && nove) nove.open = true;
        }
      }
      tabulka.replaceWith(noveRadky);
    }
    const stav = document.querySelector("#stav-nacteni");
    if (stav.textContent !== novyStav.textContent) stav.textContent = novyStav.textContent;
    const chyba = document.querySelector("#chyba-zdroje");
    if (!chyba.isEqualNode(novaChyba)) chyba.replaceWith(novaChyba);
    if (historie && !historie.isEqualNode(novaHistorie)) historie.replaceWith(novaHistorie);
  } catch {
    oznacitSpojeni(false);
  } finally {
    probihaObnova = false;
  }
}
setInterval(obnovitPrehled, 15000);
document.addEventListener("visibilitychange", obnovitPrehled);
`;

export const stylRad = `
:root {
  color-scheme: light;
  font: 1rem/1.5 system-ui, sans-serif;
  color: #141920;
  background: #f6f7f9;
}
body { margin: 0; }
main { max-inline-size: 64rem; margin-inline: auto; padding: clamp(1rem, 5vw, 3.5rem); }
header { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: .75rem 1.5rem; margin-block-end: 1.25rem; }
h1 { margin: 0; font-size: clamp(1.7rem, 5vw, 2.45rem); line-height: 1.15; letter-spacing: -.025em; }
p { margin: .55rem 0 0; color: #4a525e; }
a { color: #684211; text-underline-offset: .2em; }
.uzivatel { display: flex; flex-wrap: wrap; gap: .35rem 1rem; color: #4a525e; }
.prehled { overflow-x: auto; background: #fff; border: 1px solid #c3c9d1; border-radius: .45rem; }
table { inline-size: 100%; border-collapse: collapse; text-align: start; }
th, td { padding: .8rem clamp(.75rem, 2.2vw, 1.25rem); text-align: start; vertical-align: middle; }
thead { background: #eef0f3; color: #4a525e; font-size: .9rem; }
tbody tr { border-block-start: 1px solid #e3e6eb; }
tbody th, .cislo { white-space: nowrap; }
.cislo { font-variant-numeric: tabular-nums; }
ul { padding: 0; margin: 0; list-style: none; }
li + li { margin-block-start: .4rem; }
li small { display: block; color: #4a525e; }
summary { cursor: pointer; }
button { font: inherit; font-weight: 600; cursor: pointer; color: #fff; background: #263545; border: 1px solid transparent; border-radius: .35rem; padding: .55rem .85rem; min-block-size: 2.75rem; }
button:hover { background: #394f66; }
button.vedlejsi { color: #263545; background: #fff; border-color: #c3c9d1; }
button.vedlejsi:hover { background: #eef0f3; }
:focus-visible { outline: 2px solid #8a581e; outline-offset: 3px; }
.poznamka { margin-block-start: 1rem; font-size: .9rem; }
.posledni-zmeny { margin-block-start: .5rem; }
.posledni-zmeny ul { padding-inline-start: .6rem; margin-block-start: .4rem; }
.vyhledani { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; margin-block: 1.25rem; }
.historie-cisla h2 { margin: 0; font-size: 1.1rem; }
.historie-cisla ol { padding-inline-start: 1.25rem; }
.upozorneni { color: #782822; margin-block-end: 1rem; }
.vyber-roku { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; }
.vyber-roku a { align-self: center; }
.vyber-roku input { inline-size: 7rem; }
.zprava { padding: .5rem .75rem; border-inline-start: .2rem solid #8a581e; background: #fff; }
.definice-rad { display: grid; gap: 1rem; margin-block-start: 1rem; max-inline-size: 44rem; }
.definice-rad button { justify-self: start; }
fieldset { margin: 0; min-inline-size: 0; padding: .75rem; background: #fff; border: 1px solid #c3c9d1; border-radius: .45rem; }
legend { padding-inline: .35rem; font-weight: 600; }
.pole-rady { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .75rem; }
label { display: grid; gap: .25rem; font-weight: 600; }
input { box-sizing: border-box; inline-size: 100%; padding: .55rem; min-block-size: 2.75rem; font: inherit; font-weight: 400;
  color: #141920; background: #fff; border: 1px solid #aeb7c2; border-radius: .35rem; }
input:disabled { background: #eef0f3; }
`;
