import { a as e, i as t, l as n, o as r, r as i, s as a, t as o } from "./doklady-BR_FWCld.js";
import { m as s, p as c } from "./zaklad-BALOwaPP.js";
import { a as l, i as u, n as d, o as f, r as p, t as m } from "./xml-NDSWBdnV.js";
// src/lib/export/money.ts
var h = {
	hotove: "hotově",
	karta: "kartou",
	prevod: "převodem",
	dobirka: "dobírkou",
	jine: "převodem"
};
function g(e) {
	return l("SouhrnDPH", p("Zaklad0", d(e[0].zaklad)), p("Zaklad5", d(e[12].zaklad)), p("Zaklad22", d(e[21].zaklad)), p("DPH5", d(e[12].dph)), p("DPH22", d(e[21].dph)));
}
function _({ f: e, polozky: t, rozpis: m }, _) {
	let v = r(e.adresa), y = t.map((t, n) => {
		let r = o(e, t);
		return l("Polozka", p("Popis", t.nazev.slice(0, 50)), p("PocetMJ", f(r.mnozstvi)), p("SazbaDPH", a(t)), p("Cena", f(r.cenaMj)), l("SouhrnDPH", p("Zaklad_MJ", f(r.cenaMj)), p("DPH_MJ", f(r.dph / r.mnozstvi)), p("Zaklad", d(r.bez)), p("DPH", d(r.dph))), p("CenaTyp", "0"), p("Poradi", n + 1));
	});
	if (!t.length) {
		let t = 0;
		for (let r of n) m[r].zaklad && y.push(l("Polozka", p("Popis", e.popis || `Faktura ${e.cislo}`), p("PocetMJ", "1"), p("SazbaDPH", r), p("Cena", d(m[r].zaklad)), p("CenaTyp", "0"), p("Poradi", ++t)));
	}
	let b = c(s(n, (e) => m[e].zaklad + m[e].dph) + e.zaokrouhleni);
	return l("FaktVyd", p("Doklad", e.cislo), p("Popis", (e.popis || (e.zakazka ? `Zakázka ${e.zakazka}` : `Faktura ${e.cislo}`)).slice(0, 50)), p("Vystaveno", e.vystaveni), p("DatUcPr", e.duzp), p("PlnenoDPH", e.duzp), u("Splatno", e.splatnost), u("Uhrazeno", e.zaplaceno), u("KodDPH", _.cleniDph), p("ZjednD", "0"), p("VarSymbol", e.vs || e.cislo), p("Druh", "N"), p("Dobropis", e.dobropis ? "1" : "0"), p("Uhrada", h[i(e.forma)]), u("PredKontac", _.predkontaceFaktur), p("ZpVypDPH", "1"), p("SazbaDPH1", "12"), p("SazbaDPH2", "21"), g(m), p("Celkem", d(b)), u("Poznamka", e.zakazka ? `Zakázka ${e.zakazka}, import z IC Office` : "Import z IC Office"), l("DodOdb", p("ObchNazev", e.zakaznik), l("ObchAdresa", p("Ulice", v.ulice), p("Misto", v.obec), p("PSC", v.psc), p("KodStatu", "CZ")), p("FaktNazev", e.zakaznik), u("ICO", e.ico), u("DIC", e.dic), l("FaktAdresa", p("Ulice", v.ulice), p("Misto", v.obec), p("PSC", v.psc), p("KodStatu", "CZ")), p("PlatceDPH", e.dic ? "1" : "0"), p("FyzOsoba", e.ico ? "0" : "1")), l("SeznamPolozek", ...y));
}
function v(e, t) {
	let r = {
		21: e.sazby[21],
		12: e.sazby[12],
		0: e.sazby[0]
	}, i = e.vydej > e.prijem, a = i ? e.vydej : e.prijem, o = n.filter((t) => e.sazby[t].zaklad).map((t, n) => l("NormPolozka", p("Poradi", n + 1), p("Popis", (e.popis || "Prodej za hotové").slice(0, 50)), p("Cena", d(e.sazby[t].zaklad)), p("CenaTyp", "0"), p("SazbaDPH", t), p("PocetMJ", "1")));
	return l("PokDokl", p("Vydej", i ? "1" : "0"), p("Doklad", e.cislo), p("Popis", (e.popis || "Prodej za hotové").slice(0, 50)), p("DatUcPr", e.datum), p("DatVyst", e.datum), p("DatPlat", e.datum), p("DatPln", e.datum), u("Pokl", t.zkratkaPokladny), u("PrKont", t.predkontacePokladny), u("Cleneni", t.cleniDph), p("ZpVypDPH", "1"), p("SSazba", "12"), p("ZSazba", "21"), g(r), p("Celkem", d(a)), p("ZjednD", "0"), o.length ? l("SeznamNormPolozek", ...o) : "");
}
function y(n, r, i, a) {
	let o = t(n, i, a).map((e) => _(e, r)), s = e(n, i, a).map((e) => v(e, r)), c = /* @__PURE__ */ new Date();
	return `<?xml version="1.0" encoding="UTF-8"?>\n<MoneyData${m({
		ICAgendy: r.firma.ico.replace(/\s/g, ""),
		description: `Doklady z IC Office ${i} až ${a}`,
		ExpZkratka: "_FV",
		ExpDate: c.toISOString().slice(0, 10),
		ExpTime: c.toTimeString().slice(0, 8)
	})}>\n` + (o.length ? `<SeznamFaktVyd>\n${o.join("\n")}\n</SeznamFaktVyd>\n` : "") + (s.length ? `<SeznamPokDokl>\n${s.join("\n")}\n</SeznamPokDokl>\n` : "") + "</MoneyData>\n";
}
export { y as moneyXml };
