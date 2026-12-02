export const druhyRad = [
  { id: "hotove", nazev: "Hotovost" },
  { id: "karta", nazev: "Karta" },
  { id: "prevod", nazev: "Převod" },
];

export function legacyRady(rady) {
  if (!rady.length) return [];
  const rok = rady[0].prefix?.slice(0, 4);
  if (rady.length !== druhyRad.length || new Set(rady.map(({ prefix }) => prefix)).size !== druhyRad.length ||
      rady.some(({ id, prefix }, index) => id !== druhyRad[index].id || !/^\d{6}$/.test(prefix) || !prefix.startsWith(rok))) {
    throw new Error("Nastav tři jedinečné šestimístné prefixy téhož roku.");
  }
  return druhyRad.map((druh, index) => ({ ...druh, prefix: rady[index].prefix, sirka: 3, zacatek: null }));
}

export function noveRady(formular) {
  return druhyRad.map(({ id, nazev }) => {
    const prefix = formular.get(`${id}-prefix`)?.trim();
    const sirka = formular.get(`${id}-sirka`);
    const zacatek = formular.get(`${id}-zacatek`);
    if (!prefix || !/^[A-Za-z0-9/-]{1,22}$/.test(prefix) || !/^[1-9]$/.test(sirka ?? "") ||
        !/^\d{1,9}$/.test(zacatek ?? "") || Number(zacatek) >= 10 ** Number(sirka)) {
      throw new Error(`${nazev} vyžaduje prefix, šířku 1 až 9 a první pořadové číslo, které se do šířky vejde.`);
    }
    return { id, nazev, prefix: prefix.toUpperCase(), sirka: Number(sirka), zacatek: Number(zacatek) };
  });
}

export function prekryvRad(nove, ostatni) {
  const zaregistrovane = [...ostatni];
  for (const rada of nove) {
    const prekryv = zaregistrovane.find(({ prefix }) => prefix.startsWith(rada.prefix) || rada.prefix.startsWith(prefix));
    if (prekryv) return `Prefix ${rada.prefix} se překrývá s prefixem ${prekryv.prefix}.`;
    zaregistrovane.push(rada);
  }
  return null;
}

export function poradi(rada, cislo) {
  if (typeof cislo !== "string" || !cislo.startsWith(rada.prefix)) return null;
  const konec = cislo.slice(rada.prefix.length);
  return konec.length === rada.sirka && /^\d+$/.test(konec) ? Number(konec) : null;
}

export function cisloFaktury(rada, index) {
  return rada.prefix + String(index).padStart(rada.sirka, "0");
}

export function mezeryVRade(rada, cisla, prvniPridelene) {
  const od = poradi(rada, cisla[0]);
  // Evidujeme chybějící čísla od první faktury nebo dřívějšího doloženého přidělení.
  let predchozi = Math.min(od ?? Infinity, poradi(rada, prvniPridelene) ?? Infinity) - 1;
  const mezery = [];
  for (const cislo of cisla) {
    const aktualni = poradi(rada, cislo);
    if (aktualni > predchozi + 1) {
      mezery.push({ od: cisloFaktury(rada, predchozi + 1), do: cisloFaktury(rada, aktualni - 1) });
    }
    predchozi = aktualni;
  }
  return mezery;
}
