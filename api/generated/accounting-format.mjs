import { r as e } from "./rolldown-runtime-DfEuXgQw.js";
import { C as t, E as n, T as r, a as i, i as a, n as o, p as s, x as c } from "./doklady-BR_FWCld.js";
import { a as l, g as u, m as d, o as f, p } from "./zaklad-BALOwaPP.js";
import { n as m, t as h } from "./xml-NDSWBdnV.js";
import { i as g, n as _, o as v, r as y } from "./sestavy-DMNpGlHw.js";
// src/lib/model.ts
var b = {
	faktury: "Vystavené faktury",
	polozky: "Položky vystavených faktur",
	pokladna: "Pokladna",
	naskladneni: "Naskladněné zboží",
	vydej: "Vydané zboží",
	mechanici: "Mechanici a zakázky",
	skladoveDoklady: "Příjemky a výdejky ze skladu"
};
// src/lib/export/kh.ts
function x(e) {
	let t = e.firma, n = [];
	return /^\d{8,10}$/.test(f(t.dic)) || n.push({
		pole: "dic",
		zprava: "DIČ firmy (CZ a 8–10 číslic)"
	}), /^\d{3}$/.test(t.ufo) || n.push({
		pole: "ufo",
		zprava: "kód finančního úřadu (3 číslice)"
	}), t.pracufo && !/^\d{4}$/.test(t.pracufo) && n.push({
		pole: "pracufo",
		zprava: "kód územního pracoviště má 4 číslice"
	}), n;
}
function S(e, t, n, r, i = "B") {
	let a = s(e, n, r), o = t.firma, [c, u] = n.split("-"), d = n.slice(0, 7) === r.slice(0, 7), g = (e) => e ? m(e) : void 0, _ = (e) => ({
		zakl_dane1: g(e[21].zaklad),
		dan1: g(e[21].dph),
		zakl_dane2: g(e[12].zaklad),
		dan2: g(e[12].dph)
	}), v = o.sestavil.trim().split(/\s+/), y = [];
	y.push(`<VetaD${h({
		dokument: "KH1",
		k_uladis: "DPH",
		khdph_forma: i,
		rok: c,
		mesic: d ? String(Number(u)) : void 0,
		zdobd_od: d ? void 0 : l(n),
		zdobd_do: d ? void 0 : l(r),
		d_poddp: l((/* @__PURE__ */ new Date()).toISOString().slice(0, 10))
	})}/>`), y.push(`<VetaP${h({
		c_ufo: o.ufo,
		c_pracufo: o.pracufo,
		dic: f(o.dic),
		typ_ds: "P",
		zkrobchjm: o.nazev.slice(0, 255),
		ulice: o.ulice.slice(0, 38),
		c_pop: /^\d{1,6}$/.test(o.cisloPopisne) ? o.cisloPopisne : void 0,
		naz_obce: o.obec.slice(0, 48),
		psc: o.psc.replace(/\s/g, ""),
		stat: "ČESKÁ REPUBLIKA",
		email: o.email,
		c_telef: o.telefon.replace(/\s/g, "").slice(0, 14),
		sest_jmeno: v.length > 1 ? v.slice(0, -1).join(" ").slice(0, 20) : void 0,
		sest_prijmeni: v.at(-1)?.slice(0, 36),
		sest_telef: o.telefon.replace(/\s/g, "").slice(0, 14)
	})}/>`), a.a4.forEach((e, t) => y.push(`<VetaA4${h({
		c_radku: t + 1,
		dic_odb: f(e.dicOdberatele),
		c_evid_dd: e.evidencniCislo.slice(0, 60),
		dppd: l(e.dppd),
		..._(e.rozpis),
		kod_rezim_pl: "0",
		zdph_44: "N"
	})}/>`)), (a.a5[21].zaklad || a.a5[12].zaklad) && y.push(`<VetaA5${h(_(a.a5))}/>`);
	let b = p(a.a4.reduce((e, t) => e + t.rozpis[21].zaklad, 0) + a.a5[21].zaklad), x = p(a.a4.reduce((e, t) => e + t.rozpis[12].zaklad, 0) + a.a5[12].zaklad);
	return y.push(`<VetaC${h({
		obrat23: m(b),
		obrat5: m(x)
	})}/>`), `<?xml version="1.0" encoding="UTF-8"?>
<Pisemnost nazevSW="Ucetni sestavy IC Office" verzeSW="1.0">
<DPHKH1 verzePis="03.01">\n${y.join("\n")}\n</DPHKH1>\n</Pisemnost>\n`;
}
// src/lib/export/stazeni.ts
function C(e) {
	return e.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
}
// src/lib/skladove-prilohy.ts
var w = 10485760, T = /^Skladovy_doklad_([1-9]\d*)\.(?:pdf|html)$/, E = (e) => e.name.endsWith(".html"), D = (e) => `${E(e) ? "tiskove_podklady" : "originaly"}/${e.name}`;
function O(e) {
	return T.exec(e.name)?.[1];
}
async function k(e, t) {
	let n = O(e);
	if (!n) throw Error("Podklad skladového dokladu nemá platný název z doplňku.");
	if (e.size > w) throw Error(`Skladový podklad „${e.name}“ překračuje velikost 10 MiB.`);
	if (E(e)) {
		let r = await e.text(), i = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'"><title>Skladový doklad ${n}</title></head><body><p>Tiskový podklad z IC Office. Originální PDF není dostupné (HTTP 500). ID pohybu: ${n}.</p>`;
		if (!r.startsWith(i) || !r.endsWith("</body></html>")) throw Error(`Soubor „${e.name}“ není ověřený tiskový podklad z doplňku.`);
		let a = r.slice(i.length, -14), o = /^<\/?(?:div|p|span|b|strong|i|em|thead|tbody|tfoot|tr)>$|^<br>$|^<table border="1">$|^<\/table>$|^<(?:td|th)(?: colspan="[1-9]\d{0,2}")?(?: rowspan="[1-9]\d{0,2}")?>$|^<\/(?:td|th)>$/;
		if (a.replace(/<[^>]*>/g, (e) => o.test(e) ? "" : "<").includes("<") || !a.startsWith("<div>") || !a.endsWith("</div>") || !a.includes("<table border=\"1\">")) throw Error(`Soubor „${e.name}“ obsahuje nepovolené nebo neúplné HTML.`);
		let s = {
			tag: "",
			obsah: [],
			deti: []
		}, c = [s];
		for (let [t] of a.matchAll(/<[^>]*>|[^<]+/g)) {
			if (!t.startsWith("<")) {
				c.at(-1).obsah.push(t.replace(/&quot;/g, "\"").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&"));
				continue;
			}
			let n = /^<\/?([a-z]+)/.exec(t)[1];
			if (t.startsWith("</")) {
				if (c.length < 2 || c.pop().tag !== n) throw Error(`Soubor „${e.name}“ má neúplnou strukturu HTML.`);
			} else {
				let e = {
					tag: n,
					obsah: [],
					deti: []
				};
				c.at(-1).deti.push(e), c.at(-1).obsah.push(e), n !== "br" && c.push(e);
			}
		}
		if (c.length !== 1 || s.deti.length !== 1) throw Error(`Soubor „${e.name}“ má neúplnou strukturu HTML.`);
		let l = (e) => e.tag === "br" ? "\n" : e.obsah.map((e) => typeof e == "string" ? e : l(e)).join(""), u = (e) => e ? l(e).replace(/\s+/g, " ").trim() : "", d = s.deti[0], f = d.deti.filter((e) => e.tag === "table"), p = (e) => e.deti.flatMap((e) => e.tag === "tr" ? [e] : [
			"tbody",
			"thead",
			"tfoot"
		].includes(e.tag) ? p(e) : []), m = (e) => e.deti.filter((e) => e.tag === "td" || e.tag === "th"), h = f.map(p).filter((e) => JSON.stringify(e[0] && m(e[0]).map(u)) === JSON.stringify([
			"Název",
			"Kód",
			"Množství",
			"MJ",
			"J.Cena",
			"Cena",
			"%DPH",
			"DPH",
			"Celkem"
		]));
		if (h.length !== 1 || h[0].length < 2 || h[0].some((e) => m(e).length !== 9)) throw Error(`Soubor „${e.name}“ nemá úplnou tabulku položek.`);
		let g = f.flatMap(p).map(m), _ = g.filter((e) => u(e[0]) === "Datum příjemky/výdejky:"), v = g.filter((e) => e.length === 9 && u(e[0]) === "Celkem"), y = (t) => {
			let n = t.replace(/\s/g, "").replace(",", ".");
			if (!/^-?\d+(?:\.\d{1,2})?$/.test(n)) throw Error(`Soubor „${e.name}“ má neplatné částky.`);
			return Math.round(Number(n) * 100);
		}, b = u(d.deti[0]);
		if (!/^Skladová (?:příjemka|výdejka) č\. .+$/.test(b) || _.length !== 1 || !/^\d{2}\.\d{2}\.\d{4}$/.test(u(_[0][1])) || v.length !== 1) throw Error(`Soubor „${e.name}“ nemá úplné označení dokladu a součty.`);
		let x = y(u(v[0][5])), S = y(u(v[0][8])), C = h[0].slice(1), w = Math.ceil(C.length / 2);
		for (let t of [
			5,
			7,
			8
		]) {
			let n = C.reduce((e, n) => e + y(u(m(n)[t])), 0);
			if (Math.abs(n - y(u(v[0][t]))) > w) throw Error(`Soubor „${e.name}“ má položkové částky, které nesouhlasí se součty.`);
		}
		if (t) {
			let e = t.datum.split("-").reverse().join("."), r = t.smer === "vydej" ? "výdejka" : "příjemka";
			if (t.id !== n || b !== `Skladová ${r} č. ${t.cislo}` || u(_[0][1]) !== e || x !== Math.round(t.bez * 100) || S !== Math.round(t.s * 100)) throw Error(`Pohyb ${n}: tiskový podklad nesouhlasí s číslem, datem nebo částkami souhrnu.`);
		}
		return;
	}
	let r = new Uint8Array(await e.slice(0, 5).arrayBuffer());
	if (String.fromCharCode(...r) !== "%PDF-") throw Error(`Soubor „${e.name}“ není platný podklad PDF.`);
}
function A(e, t) {
	return e.skladoveDoklady.filter((e) => u(e.datum, t.od, t.do));
}
function j(e, t, n) {
	let r = new Set(A(e, n).map((e) => e.id).filter(Boolean)), i = /* @__PURE__ */ new Map();
	for (let e of t) {
		let t = O(e);
		t && r.has(t) && (!i.has(t) || !E(e) || E(i.get(t))) && i.set(t, e);
	}
	return [...i.values()];
}
function M(e, t, n) {
	let r = new Set(j(e, t, n).map((e) => O(e)));
	return [...new Set(A(e, n).map((e) => e.id).filter(Boolean))].filter((e) => !r.has(e)).length;
}
function N(e) {
	let t = typeof e == "number" ? e.toFixed(2).replace(".", ",") : e;
	return typeof e == "string" && /^[\s\uFEFF]*[=+\-@]/.test(t) && (t = `'${t}`), `"${t.replace(/"/g, "\"\"")}"`;
}
function P(e, t) {
	let n = new Map(t.map((e) => [O(e), e])), r = [[
		"Druh řádku",
		"Typ",
		"Datum",
		"Číslo dokladu",
		"ID pohybu",
		"Partner",
		"Přidal / Vydal",
		"Název",
		"Zakázka",
		"Faktura",
		"Objednávka",
		"Bez DPH",
		"S DPH",
		"Podklad",
		"Poznámka"
	]];
	for (let t of e) {
		let e = n.get(t.id);
		r.push([
			"Doklad",
			t.typ ?? (t.smer === "prijem" ? "Příjem" : "Výdej"),
			t.datum,
			t.cislo,
			t.id,
			t.partner,
			t.vydal,
			t.nazev,
			t.zakazka,
			t.faktura,
			t.objednavka,
			t.bez,
			t.s,
			e ? D(e) : "",
			t.id ? e && E(e) ? "Úplný tiskový podklad HTML; originální PDF v IC Office selhalo (HTTP 500)." : "" : "Ruční export bez ID pohybu; originál PDF nelze jednoznačně přiřadit."
		]);
	}
	for (let t of ["prijem", "vydej"]) {
		let n = e.filter((e) => e.smer === t);
		r.push([
			"Součet",
			t === "prijem" ? "Součet příjemek" : "Součet výdejek",
			"",
			"",
			"",
			"",
			"",
			"",
			"",
			"",
			"",
			d(n, (e) => e.bez),
			d(n, (e) => e.s),
			"",
			""
		]);
	}
	return `\uFEFF${r.map((e) => e.map(N).join(";")).join("\r\n")}\r\n`;
}
async function F(t, n, r) {
	let i = M(t, n, r);
	if (i) throw Error(`Chybí ${i} podkladů skladových dokladů za vybrané období. Načtěte podklady z IC Office znovu.`);
	let a = j(t, n, r), o = A(t, r), { default: s } = await import("./jszip.min-Dw-Oh1vc.js").then((t) => /* @__PURE__ */ e(t.default, 1)), c = new s();
	for (let e of a) await k(e, o.find((t) => t.id === O(e))), c.file(D(e), await e.arrayBuffer());
	c.file("souhrn_prijemek_vydejek.csv", P(o, a));
	let l = o.filter((e) => !e.id).length, u = a.filter(E).length;
	return c.file("informace.txt", [
		`Příjemky a výdejky ze skladu za období ${r.od} až ${r.do}.`,
		`Počet dokladů v souhrnu: ${o.length}. Počet originálních PDF: ${a.length - u}. Počet náhradních tiskových podkladů HTML: ${u}.`,
		l ? `${l} dokladů pochází z ručního exportu bez ID pohybu. Jsou zahrnuté pouze v CSV; originály PDF k nim nelze jednoznačně přiřadit.` : "Všechny doklady v souhrnu mají přiložený podklad.",
		u ? "Tiskové podklady HTML nahrazují nedostupné PDF (HTTP 500). Obsahují ověřený tiskový náhled IC Office se všemi položkami. Otevřete je v prohlížeči a případně vytiskněte do PDF; nejsou originálním PDF z IC Office." : "Podklady jsou originální PDF z IC Office.",
		"Souhrnné doklady se podruhé nezapočítávají do položkové inventury skladu."
	].join("\r\n")), c.generateAsync({
		type: "blob",
		compression: "DEFLATE"
	});
}
// src/lib/odeslani.ts
var I = [
	{
		id: "pdf",
		nazev: "Balík sestav v PDF"
	},
	{
		id: "xlsx",
		nazev: "Balík sestav v Excelu"
	},
	{
		id: "skladoveDoklady",
		nazev: "Příjemky a výdejky (ZIP s doklady a souhrnem)"
	},
	{
		id: "pohoda",
		nazev: "POHODA XML"
	},
	{
		id: "money",
		nazev: "Money S3 XML"
	},
	{
		id: "isdoc",
		nazev: "Faktury ISDOC"
	},
	{
		id: "kh",
		nazev: "Kontrolní hlášení DPH (XML pro EPO)"
	}
];
function L(e) {
	let n = t(e.ucetniProgram);
	return I.filter((e) => ![
		"pohoda",
		"money",
		"isdoc"
	].includes(e.id) || e.id === n);
}
var R = "application/xml";
function z(e, t) {
	let { data: n, n: r, o, sestavy: s } = t, c = a(n, o.od, o.do).length;
	switch (e) {
		case "skladoveDoklady": {
			if (!n.skladoveDoklady.some((e) => e.datum >= o.od && e.datum <= o.do)) return "V období nejsou načtené skladové doklady.";
			let e = M(n, t.skladovePdf ?? [], o);
			return e ? `Chybí ${e} podkladů skladových dokladů. Načtěte podklady z IC Office znovu.` : void 0;
		}
		case "pdf":
		case "xlsx": return s.some((e) => !e.chybiData) ? void 0 : "Žádná sestava zatím nemá data.";
		case "pohoda":
		case "money": return c || i(n, o.od, o.do).length ? void 0 : "V období nejsou žádné doklady.";
		case "isdoc": return c ? r.firma.ico ? void 0 : "Doplňte IČO firmy v Nastavení." : "V období nejsou žádné faktury.";
		case "kh": {
			let e = x(r);
			return e.length ? `V Nastavení chybí: ${e.map((e) => e.zprava).join(", ")}.` : void 0;
		}
	}
}
async function B(e, t) {
	let { data: n, n: r, o: i } = t, a = o(i.od, i.do), s = t.sestavy.filter((e) => !e.chybiData);
	switch (e) {
		case "skladoveDoklady": return {
			nazev: `Prijemky_vydejky_${a}.zip`,
			obsah: await F(n, t.skladovePdf ?? [], i),
			typ: "application/zip"
		};
		case "pdf": {
			let { sestavyDoPdf: e } = await import("./pdf-C8Wqpnd1.js");
			return {
				nazev: `Sestavy_${a}.pdf`,
				obsah: await e(s, r.firma),
				typ: "application/pdf"
			};
		}
		case "xlsx": {
			let { sestavyDoExcelu: e } = await import("./excel-B8Mn4Cmn.js");
			return {
				nazev: `Sestavy_${a}.xlsx`,
				obsah: await e(s, r.firma),
				typ: "application/octet-stream"
			};
		}
		case "pohoda": {
			let { pohodaXml: e } = await import("./pohoda-7ChgI-eS.js");
			return {
				nazev: `Pohoda_doklady_${a}.xml`,
				obsah: e(n, r, i.od, i.do),
				typ: R
			};
		}
		case "money": {
			let { moneyXml: e } = await import("./money-Dh8v_x1e.js");
			return {
				nazev: `MoneyS3_doklady_${a}.xml`,
				obsah: e(n, r, i.od, i.do),
				typ: R
			};
		}
		case "isdoc": {
			let { isdocBalik: e } = await import("./isdoc-C9dlfwm-.js");
			return {
				...await e(n, r.firma, i.od, i.do),
				typ: "application/octet-stream"
			};
		}
		case "kh": return {
			nazev: `KH_DPH_${a}_${C(r.firma.nazev)}.xml`,
			obsah: S(n, r, i.od, i.do),
			typ: R
		};
	}
}
function V(e) {
	return e.od === e.do ? l(e.od) : `${l(e.od)} – ${l(e.do)}`;
}
function H(e) {
	return e.split(/[\s,;]+/).filter(Boolean);
}
var U = (e) => /^[^\s@<>()[\],;:"\\]+@[^\s@<>()[\],;:"\\]+\.[^\s@<>()[\],;:"\\]{2,}$/.test(e), W = 40;
function G(e) {
	let t = g(e.data, e.n, e.o.od, e.o.do).length;
	return `Účetní podklady za ${V(e.o)}${t ? ` (k ověření: ${t})` : ""}${e.n.firma.nazev ? ` – ${e.n.firma.nazev}` : ""}`.slice(0, 200);
}
function K(e, t, n) {
	let r = [
		"Dobrý den,",
		"",
		`posílám podklady za období ${V(e.o)}${e.n.firma.nazev ? ` (${e.n.firma.nazev})` : ""}.`
	], i = g(e.data, e.n, e.o.od, e.o.do);
	if (i.length) {
		r.push("", `K OVĚŘENÍ: ${i.length} ${i.length === 1 ? "nesrovnalost" : i.length < 5 ? "nesrovnalosti" : "nesrovnalostí"} v dokladech z IC Office`);
		let e = i.slice(0, W);
		for (let t of Object.keys(y)) {
			let n = e.filter((e) => e.oblast === t);
			if (n.length) {
				r.push(`${y[t]}:`);
				for (let e of n) r.push(`  - ${e.zprava}`);
			}
		}
		i.length > e.length && r.push(`  … a dalších ${i.length - e.length}, celý seznam je pod sestavami v příloze.`);
	}
	let a = new Set(i.map((e) => e.zprava));
	for (let t of e.sestavy) if (!t.chybiData && t.souhrny.length) {
		r.push("", `${t.nazev.toUpperCase()}${t.id === "pracovnici" ? ` (${t.obdobi})` : ""}`);
		for (let e of t.souhrny) if (e.polozky.length) {
			t.souhrny.length > 1 && e.nadpis && r.push(`${e.nadpis}:`);
			for (let t of e.polozky) {
				let e = v(t.hodnota, t.typ);
				r.push(`  ${t.nazev}: ${e}${t.typ === "kc" && e ? " Kč" : ""}`);
			}
		}
		for (let e of t.upozorneni) a.has(e) || r.push(`  Upozornění: ${e}`);
	}
	return r.push("", t.length ? `Přílohy: ${t.join(", ")}` : "Bez příloh."), n.length && r.push(`Nepřiloženo: ${n.join("; ")}`), r.push("", "Zpráva vznikla automaticky v Účetních sestavách (nastroje.mujautoservis.eu/sestavy) z exportů IC Office.", "Sestavy a soubory jsou podklad pro účetnictví a daňová podání, ne samotné podání: správnost před podáním ověřuje účetní."), r.join("\n");
}
// src/lib/automaticke-podklady.ts
function q(e, t) {
	if (!e || typeof e != "object" || Array.isArray(e) || Object.getPrototypeOf(e) !== Object.prototype) throw Error("Neplatné nastavení automatického odesílání.");
	let n = e;
	if (t && Object.keys(n).some((e) => !t.includes(e))) throw Error("Nastavení automatického odesílání obsahuje neznámé pole.");
	return n;
}
function J(e, t = 500) {
	if (typeof e != "string" || e.length > t || /[\u0000-\u001f\u007f]/.test(e)) throw Error("Neplatná textová hodnota nastavení.");
	return e.trim();
}
function Y(e, t) {
	if (!t.includes(e)) throw Error("Neplatná volba nastavení.");
	return e;
}
function X(e) {
	if (typeof e != "boolean") throw Error("Neplatná volba nastavení.");
	return e;
}
function Z(e) {
	if (typeof e != "number" || !Number.isFinite(e) || Math.abs(e) > 0xe8d4a51000) throw Error("Neplatná částka nastavení.");
	return e;
}
function Q(e) {
	let t = q(e, Object.keys(c)), n = structuredClone(c), r = q(t.firma, Object.keys(n.firma));
	for (let e of Object.keys(n.firma)) n.firma[e] = J(r[e]);
	if (!n.firma.nazev || !/^\d{8}$/.test(n.firma.ico) || !U(n.firma.email) || n.firma.email.length > 254) throw Error("Doplňte název, osmimístné IČO a platný e-mail firmy.");
	for (let e of [
		"predkontaceFaktur",
		"predkontacePokladny",
		"zkratkaPokladny",
		"cleniDph"
	]) n[e] = J(t[e], 100);
	n.pocatecniZustatekPokladny = Z(t.pocatecniZustatekPokladny), n.datumTrzeb = Y(t.datumTrzeb, ["duzp", "vystaveni"]), n.zahrnoutPokladnuDoTrzeb = X(t.zahrnoutPokladnuDoTrzeb), n.vychoziObdobi = Y(t.vychoziObdobi, ["den", "mesic"]), n.ucetniProgram = Y(t.ucetniProgram, [
		"pohoda",
		"money",
		"jiny"
	]);
	let i = q(t.sklady), a = q(t.polozky);
	if (Object.keys(i).length > 1e3 || Object.keys(a).length > 2e4) throw Error("Nastavení obsahuje příliš mnoho skladů nebo položek.");
	for (let [e, t] of Object.entries(i)) {
		J(e);
		let r = q(t, [
			"ucet",
			"pocatecniStav",
			"vyloucen"
		]);
		Object.defineProperty(n.sklady, e, {
			value: {
				ucet: J(r.ucet, 100),
				pocatecniStav: Z(r.pocatecniStav),
				vyloucen: X(r.vyloucen)
			},
			enumerable: !0
		});
	}
	for (let [e, t] of Object.entries(a)) J(e, 1e3), Object.defineProperty(n.polozky, e, {
		value: Y(t, ["material", "vykon"]),
		enumerable: !0
	});
	let o = q(t.odeslani, Object.keys(n.odeslani));
	n.odeslani.komu = J(o.komu, 1500);
	let s = H(n.odeslani.komu);
	if (!s.length || s.length > 5 || !s.every((e) => e.length <= 254 && U(e))) throw Error("Zkontrolujte e-mailové adresy účetní (nejvýše pět).");
	if (n.odeslani.automaticky = X(o.automaticky), n.odeslani.cas = J(o.cas, 5), !/^([01]\d|2[0-3]):[0-5]\d$/.test(n.odeslani.cas)) throw Error("Neplatný čas odesílání.");
	n.odeslani.obdobi = Y(o.obdobi, ["den", "mesic"]);
	let l = L(n).map((e) => e.id);
	if (!Array.isArray(o.prilohy) || !o.prilohy.length || o.prilohy.length > l.length || new Set(o.prilohy).size !== o.prilohy.length) throw Error("Zvolte přílohy automatického odesílání bez opakování.");
	return n.odeslani.prilohy = o.prilohy.map((e) => Y(e, l)), n;
}
function $(e) {
	if (typeof e != "string" || e.length > 14680064 || e.length % 4 != 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(e)) throw Error("Neplatný nebo příliš velký zdrojový soubor.");
	return Uint8Array.from(atob(e), (e) => e.charCodeAt(0));
}
function ee(e) {
	let t = "";
	for (let n = 0; n < e.length; n += 32768) t += String.fromCharCode(...e.subarray(n, n + 32768));
	return btoa(t);
}
function te(e) {
	q(e, ["od", "do"]);
	for (let t of [e.od, e.do]) if (typeof t != "string" || !/^\d{4}-\d{2}-\d{2}$/.test(t) || !Number.isFinite(Date.parse(t)) || new Date(t).toISOString().slice(0, 10) !== t) throw Error("Neplatné období účetních podkladů.");
	if (e.od > e.do) throw Error("Neplatné pořadí období účetních podkladů.");
}
async function ne(e) {
	let t = Q(e.nastaveni), i = e.obdobi;
	if (te(i), !Array.isArray(e.soubory) || e.soubory.length < 7 || e.soubory.length > 2007) throw Error("Chybí úplná sada sedmi exportů IC Office.");
	let a = [], o = [], s = /* @__PURE__ */ new Set(), c = /* @__PURE__ */ new Set(), l = /* @__PURE__ */ new Set(), u = 0;
	for (let t of e.soubory) {
		q(t, ["nazev", "data"]);
		let e = J(t.nazev, 240);
		if (!e || /[/\\]/.test(e) || s.has(e)) throw Error("Duplicitní nebo neplatný název zdrojového souboru.");
		s.add(e);
		let n = $(t.data);
		if (u += n.length, u > 104857600) throw Error("Zdrojové soubory přesahují 100 MB.");
		if (/\.(pdf|html)$/i.test(e)) {
			let t = new File([n], e), r = O(t);
			if (!r || l.has(r)) throw Error("Neplatný nebo duplicitní podklad skladového dokladu.");
			l.add(r), o.push(t);
		} else {
			if (!/\.(csv|xlsx|xls)$/i.test(e)) throw Error("Neznámý druh zdrojového souboru.");
			let t = r(e, n.buffer);
			if (c.has(t.info.druh)) throw Error(`Duplicitní export: ${b[t.info.druh]}.`);
			if (c.add(t.info.druh), t.info.obdobi && (t.info.obdobi.od !== i.od || t.info.obdobi.do !== i.do)) throw Error(`Export „${e}“ patří do jiného období.`);
			let o = t.info.varovani.filter((e) => e !== "Export je prázdný, za toto období v IC Office nejsou žádné záznamy." && !/^\d+ řádků drobného jednicového materiálu mělo v exportu posunuté sloupce; načteny opravené\.$/.test(e));
			if (o.length) throw Error(`Export „${e}“ není úplný: ${o.join(" ")}`);
			a.push(t);
		}
	}
	let d = Object.keys(b).filter((e) => !c.has(e));
	if (d.length) throw Error(`Chybí exporty: ${d.map((e) => b[e]).join(", ")}.`);
	let f = n(a);
	if (f.skladoveDoklady.some((e) => !e.id)) throw Error("Skladový doklad nemá ID pohybu; úplnost jeho podkladu nelze ověřit.");
	for (let e of o) {
		let t = f.skladoveDoklady.find((t) => t.id === O(e));
		if (!t || t.datum < i.od || t.datum > i.do) throw Error("Skladový podklad nepatří do exportu zvoleného období.");
		await k(e, t);
	}
	let p = {
		data: f,
		n: t,
		o: i,
		sestavy: _(f, t, i).map((e) => ({
			...e,
			chybiData: void 0
		})),
		skladovePdf: o
	}, m = [], h = 0;
	for (let e of t.odeslani.prilohy) {
		let t = z(e, p), n = e === "skladoveDoklady" && f.skladoveDoklady.length === 0 || e === "isdoc" && f.faktury.length === 0 || ["pohoda", "money"].includes(e) && f.faktury.length === 0 && f.pokladna.length === 0;
		if (t && !n) throw Error(t);
		let r = await B(e, p), i = typeof r.obsah == "string" ? new TextEncoder().encode(r.obsah) : r.obsah instanceof Blob ? new Uint8Array(await r.obsah.arrayBuffer()) : r.obsah;
		if (h += i.byteLength, !i.byteLength || h > 20971520) throw Error("Prázdná příloha nebo přílohy přesahující 20 MB; nic nebude odesláno.");
		let a = r.nazev.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w.-]+/g, "_");
		if (a.length > 120 || m.some((e) => e.nazev === a)) throw Error("Neplatný nebo duplicitní název přílohy.");
		m.push({
			nazev: a,
			data: ee(i)
		});
	}
	let g = K(p, m.map((e) => e.nazev), []);
	if (g.length > 5e4) throw Error("Souhrn podkladů je příliš dlouhý; nic nebude odesláno.");
	return {
		komu: H(t.odeslani.komu),
		odpovedetNa: t.firma.email,
		predmet: G(p),
		text: g,
		prilohy: m,
		summary: {
			souboru: a.length,
			skladovychDokladu: f.skladoveDoklady.length,
			priloh: m.length,
			bajtu: h
		}
	};
}
export { Q as overitAutomatickeNastaveni, ne as pripravitAutomatickePodklady };
