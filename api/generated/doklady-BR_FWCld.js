import { a as e, d as t, f as n, g as r, h as i, i as a, l as o, m as s, p as c, r as l, s as u, t as d, u as f } from "./zaklad-BALOwaPP.js";
import * as p from "xlsx";
// src/lib/nacteni.ts
var m = class {
	mapa = /* @__PURE__ */ new Map();
	constructor(e) {
		e.forEach((e, t) => {
			let n = o(e);
			n && !this.mapa.has(n) && this.mapa.set(n, t);
		});
	}
	ma(...e) {
		return e.every((e) => this.mapa.has(e));
	}
	i(e) {
		return this.mapa.get(e) ?? -1;
	}
	hodnota(e, t) {
		let n = this.i(t);
		return n >= 0 ? e[n] ?? null : null;
	}
	vsechny() {
		return [...this.mapa.entries()];
	}
};
function h(e) {
	return e.ma("cislo faktury", "datum duzp") ? "faktury" : e.ma("cislo faktury", "nazev", "mnozstvi") ? "polozky" : e.ma("c. dokladu", "prijem", "vydej") ? "pokladna" : e.ma("cislo prijemky", "kod zbozi") ? "naskladneni" : e.ma("cislo vydejky", "kod zbozi") ? "vydej" : e.ma("zakazka", "prace", "prace cas") ? "mechanici" : e.ma("datum", "typ", "pridal / vydal", "hodnota [bez dph]", "hodnota [s dph]") ? "skladoveDoklady" : null;
}
function g(e, t) {
	let n = t.i("#") >= 0 ? e[t.i("#")] : e[t.i("id")];
	return n != null && /^\d+$/.test(String(n).trim());
}
var _ = /^(|celkem za:|0([.,]0+)?(\s*kč)?|obsahuje všechny položky .*)$/i, v = [
	[/^Vystavene_faktury_polozky_/i, "polozky"],
	[/^Vystavene_faktury_/i, "faktury"],
	[/^Pokladna_/i, "pokladna"],
	[/^Naskladnene_zbozi_/i, "naskladneni"],
	[/^Vydane_zbozi_/i, "vydej"],
	[/^Mechanici_zakazky_/i, "mechanici"],
	[/^Prijemky_vydejky_/i, "skladoveDoklady"]
];
function y(e) {
	let t = /(\d{4}-\d{2}-\d{2})[_ -]+(\d{4}-\d{2}-\d{2})/.exec(e);
	return t ? {
		od: t[1],
		do: t[2]
	} : void 0;
}
function b(e, t, n) {
	let r = [];
	return e.forEach((e, o) => {
		if (!g(e, t)) return;
		let s = (n) => t.hodnota(e, n), c = i(s("typ")), u = /dobropis|opravn/i.test(c), d = (e) => u && e > 0 ? -e : e;
		r.push({
			id: i(s("id")),
			cislo: i(s("cislo faktury")),
			forma: i(s("forma uhrady")),
			typ: c,
			vs: i(s("variabilni symbol")),
			zakaznik: i(s("zakaznik")),
			ico: i(s("ico")),
			dic: i(s("dic")),
			adresa: i(s("adresa")).replace(/^[\s,]+$/, ""),
			ucet: i(s("ucet")),
			popis: i(s("popis")),
			vystaveni: a(s("datum vystaveni")),
			splatnost: a(s("datum splatnosti")),
			duzp: a(s("datum duzp")) || a(s("datum vystaveni")),
			duzpChybi: !a(s("datum duzp")),
			zaplaceno: a(s("datum zaplaceni")),
			djmSDph: d(l(s("djm [s dph]"))),
			celkemBez: d(l(s("celkem [bez dph]"))),
			celkemS: d(l(s("celkem [s dph]"))),
			zaokrouhleni: l(s("zaukrouhleni") ?? s("zaokrouhleni")),
			castkaBez: d(l(s("castka [bez dph]"))),
			castkaS: d(l(s("castka [s dph]"))),
			castecnaUhrada: l(s("castecna uh. [kc]")),
			stav: i(s("stav")),
			zakazka: i(s("cislo zakazky")),
			dobropis: u,
			zdroj: n(o)
		});
	}), r;
}
function x(e, t, n, r) {
	let a = [];
	return e.forEach((e, s) => {
		if (!g(e, t)) return;
		let u = (n) => t.hodnota(e, n), d = {
			fakturaId: i(u("id")),
			cisloFaktury: i(u("cislo faktury")),
			zdroj: n(s)
		};
		if (o(u("forma uhrady")) === "djm") {
			r.pocet++;
			let e = l(u("sleva [%]")), t = l(u("cena mj s dph"));
			a.push({
				...d,
				nazev: i(u("datum vystaveni")) || "Drobný jednicový materiál",
				kod: "DJM",
				mnozstvi: 1,
				jednotka: "",
				sazba: l(u("mnozstvi")) || 21,
				sleva: 0,
				cenaMjS: l(u("celkova cena bez dph")),
				bez: e,
				dph: t,
				s: l(u("celkova cena bez dph")) || c(e + t),
				djm: !0
			});
			return;
		}
		let f = i(u("nazev")), p = i(u("kod"));
		a.push({
			...d,
			nazev: f,
			kod: p,
			mnozstvi: l(u("mnozstvi")),
			jednotka: i(u("jednotka")),
			sazba: l(u("dph")),
			sleva: l(u("sleva [%]")),
			cenaMjS: l(u("cena mj s dph")),
			bez: l(u("celkova cena bez dph")),
			dph: l(u("dph celkem")),
			s: l(u("celkova cena s dph")),
			djm: o(p) === "djm" || o(f) === "drobny jednicovy material"
		});
	}), a;
}
function S(e, t, n) {
	let r = [], o = (e, n) => ({
		zaklad: l(t.hodnota(e, `dph ${n}% - zaklad`)),
		dph: l(t.hodnota(e, `dph ${n}% - dph`)),
		celkem: l(t.hodnota(e, `dph ${n}% - celkem`))
	});
	return e.forEach((e, s) => {
		if (!g(e, t)) return;
		let c = t.hodnota(e, "datum a cas");
		r.push({
			datum: a(c),
			cas: d(c),
			cislo: i(t.hodnota(e, "c. dokladu")),
			popis: i(t.hodnota(e, "popis")),
			faktura: i(t.hodnota(e, "faktura")),
			sazby: {
				0: o(e, 0),
				12: o(e, 12),
				21: o(e, 21)
			},
			prijem: l(t.hodnota(e, "prijem")),
			vydej: l(t.hodnota(e, "vydej")),
			zdroj: n(s)
		});
	}), r;
}
function C(e, t, r, o) {
	let s = [];
	return e.forEach((e, c) => {
		if (!g(e, t)) return;
		let u = (n) => t.hodnota(e, n), f = u("datum a cas");
		s.push({
			smer: o,
			datum: a(f),
			cas: d(f),
			druh: i(u(o === "prijem" ? "nazev pohybu" : "typ")),
			doklad: i(u(o === "prijem" ? "cislo prijemky" : "cislo vydejky")),
			kod: i(u("kod zbozi")),
			popis: i(u("popis zbozi")),
			dodavatel: i(u("dodavatel")),
			mnozstvi: l(u("mnozstvi")),
			sklad: i(u("sklad")),
			cenaMjBez: l(u("cena mj bez dph")),
			cenaMjS: l(u("cena mj s dph")),
			bez: l(u("celkem bez dph")),
			...o === "prijem" && n(u("celkem bez dph")) === null ? { bezNeplatne: !0 } : {},
			s: l(u("celkem s dph")),
			poznamka: i(u("poznamka")),
			zdroj: r(c)
		});
	}), s;
}
function w(e, t, n, r) {
	let a = [];
	return e.forEach((e, o) => {
		if (!g(e, t)) return;
		let s = (n) => t.hodnota(e, n);
		a.push({
			mechanik: r,
			zakazka: i(s("zakazka")),
			material: l(s("material")),
			prace: l(s("prace")),
			cas: l(s("prace cas")),
			ostatni: l(s("ostatni")),
			zdroj: n(o)
		});
	}), a;
}
function T(e) {
	let t = typeof e == "number" ? p.SSF.parse_date_code(e) : null, n = t ? `${String(t.y).padStart(4, "0")}-${String(t.m).padStart(2, "0")}-${String(t.d).padStart(2, "0")}` : a(e);
	if (!n) return "";
	let [r, i, o] = n.split("-").map(Number), s = new Date(Date.UTC(r, i - 1, o));
	return s.getUTCFullYear() === r && s.getUTCMonth() === i - 1 && s.getUTCDate() === o ? n : "";
}
function E(e, t, n, r) {
	let a = [];
	return e.forEach((e, s) => {
		if (!g(e, t)) return;
		let c = (n) => t.hodnota(e, n), u = o(c("typ")), d = u === "vratka ze zakazky / prodeje", f = u === "prijem" || u === "prijemka" || d ? "prijem" : u === "vydej" || u === "vydejka" ? "vydej" : null, p = T(c("datum")), m = n(s);
		f || r.push(`Řádek ${m.radek}: neznámý typ skladového dokladu „${i(c("typ"))}“, řádek nebyl načten.`), p || r.push(`Řádek ${m.radek}: neplatné datum skladového dokladu „${i(c("datum"))}“, řádek nebyl načten.`), f && p && a.push({
			id: i(c("id pohybu")),
			cislo: i(c("cislo dokladu")),
			datum: p,
			smer: f,
			typ: d ? "Vratka ze zakázky / prodeje" : f === "prijem" ? "Příjem" : "Výdej",
			partner: i(c("klient")),
			vydal: i(c("pridal / vydal")),
			nazev: i(c("nazev")),
			zakazka: i(c("zakazka")),
			faktura: i(c("faktura")),
			objednavka: i(c("objednavka")),
			bez: l(c("hodnota [bez dph]")),
			s: l(c("hodnota [s dph]")),
			zdroj: m
		});
	}), a.some((e) => !e.id && !e.cislo) && r.push("Export příjemek a výdejek neobsahuje ID pohybu ani číslo dokladu. Opakované řádky rozlišujeme podle celého obsahu, protože pořadové # není stálý identifikátor. Dva různé doklady se zcela shodným obsahem nelze odlišit; pro přesné rozlišení načtěte podklady přes doplněk."), a;
}
function D(e, t, n) {
	for (let r of e) {
		let e = r.findIndex((e) => o(e).startsWith("celkem za"));
		if (e < 0) continue;
		let i = r.slice(e + 1).map(l).find((e) => e !== 0);
		if (i !== void 0 && Math.abs(i - t) > .05 + n * .005) return `Součet řádků (${t.toFixed(2)} Kč bez DPH) nesouhlasí s patičkou souboru (${i.toFixed(2)} Kč). Export může být neúplný.`;
	}
	return null;
}
function O(e, t) {
	let n = p.read(t, {
		type: "array",
		cellDates: !1,
		raw: !0
	}), r = {
		info: {
			nazev: e,
			druh: "faktury",
			pocet: 0,
			obdobi: y(e),
			varovani: []
		},
		faktury: [],
		polozky: [],
		pokladna: [],
		pohyby: [],
		mechanici: [],
		skladoveDoklady: []
	}, i = null, a = { pocet: 0 };
	for (let t of n.SheetNames) {
		let s = p.utils.sheet_to_json(n.Sheets[t], {
			header: 1,
			raw: !0,
			defval: null,
			blankrows: !0
		}), c = s.findIndex((e) => e.some((e) => ["#", "id"].includes(o(e))));
		if (c < 0) continue;
		let l = new m(s[c]), u = h(l);
		if (!u) continue;
		if (i && u !== i) {
			r.info.varovani.push(`List „${t}“ má jiný druh dat (${u}) a byl přeskočen.`);
			continue;
		}
		i = u;
		let d = s.slice(c + 1), f = (n) => ({
			soubor: e,
			list: t,
			radek: c + 2 + n
		});
		switch (u) {
			case "faktury":
				r.faktury.push(...b(d, l, f));
				break;
			case "polozky":
				r.polozky.push(...x(d, l, f, a));
				break;
			case "pokladna":
				r.pokladna.push(...S(d, l, f));
				break;
			case "naskladneni":
			case "vydej": {
				let e = C(d, l, f, u === "naskladneni" ? "prijem" : "vydej");
				r.pohyby.push(...e);
				let t = D(d, e.reduce((e, t) => e + t.bez, 0), e.length);
				t && r.info.varovani.push(t);
				break;
			}
			case "mechanici":
				r.mechanici.push(...w(d, l, f, t.trim()));
				break;
			case "skladoveDoklady": r.skladoveDoklady.push(...E(d, l, f, r.info.varovani));
		}
	}
	let s = n.SheetNames.every((e) => p.utils.sheet_to_json(n.Sheets[e], {
		header: 1,
		defval: null
	}).flat().every((e) => e === null || _.test(String(e).trim())));
	if (!i && s && (i = v.find(([t]) => t.test(e))?.[1] ?? null, i && r.info.varovani.push("Export je prázdný, za toto období v IC Office nejsou žádné záznamy.")), !i) throw Error(`Soubor „${e}“ nevypadá jako export z IC Office. Očekávám záhlaví faktur, položek faktur, pokladny, naskladněného nebo vydaného zboží, příjemek a výdejek či mechaniků.`);
	return r.info.druh = i, r.info.pocet = r.faktury.length + r.polozky.length + r.pokladna.length + r.pohyby.length + r.mechanici.length + r.skladoveDoklady.length, a.pocet && r.info.varovani.push(`${a.pocet} řádků drobného jednicového materiálu mělo v exportu posunuté sloupce; načteny opravené.`), r;
}
function k(e, t) {
	let n = /* @__PURE__ */ new Set();
	return e.filter((e) => {
		let r = t(e);
		return !n.has(r) && (n.add(r), !0);
	});
}
function A(e) {
	let t = (e) => JSON.stringify([
		e.smer,
		e.cislo,
		e.datum
	]), n = (e) => JSON.stringify([
		e.smer,
		e.typ ?? (e.smer === "prijem" ? "Příjem" : "Výdej"),
		e.datum,
		e.partner,
		e.vydal,
		e.nazev,
		e.zakazka,
		e.faktura,
		e.objednavka,
		e.bez,
		e.s
	]), r = k(e.filter((e) => e.id), (e) => e.id), i = new Set(r.filter((e) => e.cislo).map(t)), a = k(e.filter((e) => !e.id && e.cislo && !i.has(t(e))), t), o = new Set([...r, ...a].map(n)), s = k(e.filter((e) => !e.id && !e.cislo && !o.has(n(e))), n);
	return [
		...r,
		...a,
		...s
	];
}
function ee(e) {
	let t = k(e.flatMap((e) => e.faktury), (e) => e.id || e.cislo), n = /* @__PURE__ */ new Map();
	for (let t of e) for (let e of t.polozky) n.has(e.fakturaId) || n.set(e.fakturaId, t.info.nazev);
	let r = e.flatMap((e) => e.polozky.filter((t) => n.get(t.fakturaId) === e.info.nazev)), i = k(e.flatMap((e) => e.pokladna), (e) => `${e.cislo}|${e.datum}`), a = k(e.flatMap((e) => e.pohyby), (e) => [
		e.smer,
		e.datum,
		e.cas,
		e.kod,
		e.doklad,
		e.mnozstvi,
		e.bez,
		e.sklad,
		e.druh
	].join("|")), o = k(e.flatMap((e) => e.mechanici), (e) => `${e.mechanik}|${e.zakazka}|${e.prace}|${e.material}|${e.cas}`), s = A(e.flatMap((e) => e.skladoveDoklady));
	return {
		soubory: e.map((e) => e.info),
		faktury: t,
		polozky: r,
		pokladna: i,
		pohyby: a,
		mechanici: o,
		skladoveDoklady: s
	};
}
// src/lib/nastaveni.ts
var te = (e) => e === "jiny" ? "isdoc" : e, j = {
	firma: {
		nazev: "",
		ulice: "",
		cisloPopisne: "",
		obec: "",
		psc: "",
		ico: "",
		dic: "",
		ufo: "",
		pracufo: "",
		email: "",
		telefon: "",
		sestavil: "",
		cisloUctu: "",
		kodBanky: ""
	},
	sklady: {},
	polozky: {},
	pocatecniZustatekPokladny: 0,
	datumTrzeb: "duzp",
	zahrnoutPokladnuDoTrzeb: !0,
	predkontaceFaktur: "",
	predkontacePokladny: "",
	zkratkaPokladny: "",
	cleniDph: "",
	vychoziObdobi: "den",
	ucetniProgram: "pohoda",
	odeslani: {
		komu: "",
		prilohy: [
			"pdf",
			"xlsx",
			"skladoveDoklady"
		],
		klic: "",
		automaticky: !1,
		cas: "07:00",
		obdobi: "den"
	}
};
function M(e) {
	return /test|ukázk|ukazk|průvodce|pruvodce|demo/i.test(e);
}
function N(e, t) {
	return e.sklady[t] ?? {
		ucet: "",
		pocatecniStav: 0,
		vyloucen: M(t)
	};
}
function P(e) {
	return [`${e.ulice} ${e.cisloPopisne}`.trim(), `${e.psc} ${e.obec}`.trim()].filter(Boolean).join(", ");
}
// src/lib/vypocty.ts
var F = [
	21,
	12,
	0
];
function I() {
	return {
		21: {
			zaklad: 0,
			dph: 0
		},
		12: {
			zaklad: 0,
			dph: 0
		},
		0: {
			zaklad: 0,
			dph: 0
		}
	};
}
function L(e, t, n, r) {
	let i = t >= 17 ? 21 : t > 0 ? 12 : 0;
	e[i].zaklad = c(e[i].zaklad + n), e[i].dph = c(e[i].dph + r);
}
function R(e) {
	let t = I();
	for (let n of e) for (let e of F) L(t, e, n[e].zaklad, n[e].dph);
	return t;
}
var z = (e, t) => `${o(e)}|${o(t)}`, B = class {
	polozky = /* @__PURE__ */ new Set();
	ceny = /* @__PURE__ */ new Map();
	constructor(e, t) {
		for (let n of e) {
			if (!n.kod || (this.polozky.add(z(n.kod, n.popis)), N(t, n.sklad).vyloucen)) continue;
			let e = o(n.kod), r = this.ceny.get(e) ?? [];
			r.push(n), this.ceny.set(e, r);
		}
		for (let e of this.ceny.values()) e.sort((e, t) => (e.datum + e.cas).localeCompare(t.datum + t.cas));
	}
	jeSkladova(e, t) {
		return !!e && this.polozky.has(z(e, t));
	}
	cena(e, t) {
		let n = this.ceny.get(o(e));
		if (!n?.length) return null;
		let r = n.filter((e) => e.datum <= t), i = [...r].reverse().find((e) => e.smer === "vydej") ?? [...r].reverse().find((e) => e.smer === "prijem") ?? n.find((e) => e.datum > t);
		return i ? {
			cenaMj: i.cenaMjBez,
			zdroj: i.zdroj,
			puvod: i.smer
		} : null;
	}
};
function V(e, t, n) {
	return e.djm ? "djm" : !e.nazev && !e.kod && e.bez === 0 ? "prazdna" : n.polozky[z(e.kod, e.nazev)] || (/^hod/i.test(e.jednotka) ? "vykon" : t.jeSkladova(e.kod, e.nazev) ? "material" : "vykon");
}
function H(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e.polozky) {
		let e = t.get(n.fakturaId) ?? [];
		e.push(n), t.set(n.fakturaId, e);
	}
	return e.faktury.map((e) => {
		let n = t.get(e.id) ?? [], r = I();
		if (n.length) for (let t of n) L(r, t.sazba, e.dobropis && t.bez > 0 ? -t.bez : t.bez, e.dobropis && t.dph > 0 ? -t.dph : t.dph);
		else {
			let t = c(e.celkemS - e.celkemBez);
			L(r, e.celkemBez ? Math.round(t / e.celkemBez * 100) : 0, e.celkemBez, t);
		}
		let i = s(F, (e) => r[e].zaklad), a = s(F, (e) => r[e].dph), o = n.length > 0 && (Math.abs(i - e.celkemBez) > .05 || Math.abs(i + a - e.celkemS) > .05);
		return {
			f: e,
			polozky: n,
			rozpis: r,
			bezPolozek: n.length === 0,
			nesouhlasi: o
		};
	});
}
function U(e, t) {
	return t.datumTrzeb === "vystaveni" ? e.vystaveni : e.duzp;
}
function W(e) {
	let t = o(e);
	return t.startsWith("hotov") ? "H" : t.startsWith("kart") || t.includes("karta") ? "K" : t.startsWith("prevod") ? "F" : t.startsWith("dobirk") ? "D" : t.startsWith("zaloh") ? "Z" : e ? e.slice(0, 1).toUpperCase() : "";
}
function G(e) {
	let [t, n] = e.split(":").map(Number);
	return (t || 0) * 60 + (n || 0);
}
function K(e, t, n, i) {
	let a = new B(e.pohyby, t), o = [];
	for (let { f: s, polozky: l, rozpis: u, nesouhlasi: d } of H(e)) {
		let e = U(s, t);
		if (!r(e, n, i)) continue;
		let f = 0, p = 0, m = 0, h = 0, g = 0, _ = s.dobropis ? -1 : 1;
		for (let n of l) {
			let r = _ * Math.abs(n.bez);
			switch (V(n, a, t)) {
				case "material": {
					p += r;
					let t = a.cena(n.kod, e);
					t ? f += _ * Math.abs(n.mnozstvi) * t.cenaMj : g++;
					break;
				}
				case "vykon":
					m += r;
					break;
				case "djm": h += r;
			}
		}
		l.length || (m = s.celkemBez), o.push({
			datum: e,
			zakazka: s.zakazka,
			doklad: s.cislo,
			odberatel: s.zakaznik,
			materialNaklady: c(f),
			materialPc: c(p),
			vykony: c(m),
			djm: c(h),
			dph: c(s.celkemS - s.celkemBez),
			placeno: s.castkaS,
			zaokrouhleni: s.zaokrouhleni,
			forma: W(s.forma),
			rozpis: u,
			bezSkladoveCeny: g,
			nesouhlasi: d,
			zdroje: [s.zdroj, ...l.map((e) => e.zdroj)],
			pokladna: !1
		});
	}
	if (t.zahrnoutPokladnuDoTrzeb) {
		let t = e.pohyby.filter((e) => e.smer === "vydej" && /^prodej/i.test(e.druh) && !/dobropis/i.test(e.poznamka));
		for (let a of e.pokladna) {
			if (a.faktura || a.prijem <= 0 || !r(a.datum, n, i)) continue;
			let e = I();
			for (let t of F) L(e, t, a.sazby[t].zaklad, a.sazby[t].dph);
			let l = s(F, (t) => e[t].zaklad), u = s(F, (t) => e[t].dph), d = t.filter((e) => e.datum === a.datum && Math.abs(G(e.cas) - G(a.cas)) <= 15);
			o.push({
				datum: a.datum,
				zakazka: "",
				doklad: a.cislo,
				odberatel: a.popis || "Prodej za hotové",
				materialNaklady: s(d, (e) => e.bez),
				materialPc: l,
				vykony: 0,
				djm: 0,
				dph: u,
				placeno: a.prijem,
				zaokrouhleni: c(a.prijem - l - u),
				forma: "H",
				rozpis: e,
				bezSkladoveCeny: +!d.length,
				nesouhlasi: !1,
				zdroje: [a.zdroj, ...d.map((e) => e.zdroj)],
				pokladna: !0
			});
		}
	}
	return o.sort((e, t) => e.datum.localeCompare(t.datum) || e.doklad.localeCompare(t.doklad));
}
var ne = "2027-01-01";
function q(e, t, n) {
	let i = /* @__PURE__ */ new Map(), a = (e, t, n, r) => {
		let a = i.get(e) ?? {
			datum: e,
			hotove: 0,
			kartou: 0,
			pocet: 0,
			zdroje: []
		};
		a.hotove = c(a.hotove + t), a.kartou = c(a.kartou + n), a.pocet++, a.zdroje.push(r), i.set(e, a);
	};
	for (let i of e.pokladna) r(i.datum, t, n) && (i.prijem || i.vydej) && a(i.datum, c(i.prijem - i.vydej), 0, i.zdroj);
	let s = new Set(e.pokladna.map((e) => e.faktura).filter(Boolean)), l = [];
	for (let i of e.faktury) {
		let e = W(i.forma);
		if (e !== "H" && e !== "K" || s.has(i.cislo)) continue;
		let c = i.zaplaceno || i.vystaveni;
		if (!r(c, t, n)) continue;
		if (o(i.stav).startsWith("nezaplac")) {
			l.push(i.cislo);
			continue;
		}
		let u = i.dobropis ? -Math.abs(i.castkaS) : i.castkaS;
		a(c, e === "H" ? u : 0, e === "K" ? u : 0, i.zdroj);
	}
	return {
		dny: [...i.values()].sort((e, t) => e.datum.localeCompare(t.datum)),
		nezaplacene: l
	};
}
var J = [
	"predchoziInventura",
	"pocatek",
	"prijem",
	"prevodNa",
	"prevodZe",
	"dobropisy",
	"manka",
	"vydej",
	"storno",
	"prodej",
	"neucetni",
	"konec"
];
function Y(e) {
	let t = o(e.druh), n = o(e.poznamka);
	return /invent|manko|prebyt/.test(t + " " + n) ? "manka" : t.includes("prevod") ? e.smer === "prijem" ? "prevodNa" : "prevodZe" : e.smer === "prijem" ? "prijem" : n.includes("dobropis") || t.includes("dobropis") ? "dobropisy" : n.includes("storno") || e.bez < 0 ? "storno" : t.startsWith("prodej") ? "prodej" : "vydej";
}
function X(e, t) {
	switch (t) {
		case "prijem":
		case "prevodNa":
		case "storno": return 1;
		case "manka": return e.smer === "prijem" ? 1 : -1;
		default: return -1;
	}
}
function Z(e, t) {
	return X(e, t) * Math.abs(e.bez);
}
function Q(e) {
	return e || "Bez skladu";
}
function re(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	for (let i of e.pohyby) {
		let e = Q(i.sklad);
		if (N(t, e).vyloucen || n && i.datum > n) continue;
		let a = i.kod || i.popis, o = JSON.stringify([e, a]), s = r.get(o) ?? {
			sklad: e,
			kod: a,
			popis: "",
			prijato: 0,
			vydano: 0,
			zustatek: 0,
			hodnota: 0,
			zdroje: []
		}, c = Y(i), l = Math.abs(i.mnozstvi);
		X(i, c) > 0 ? s.prijato += l : s.vydano += l, s.hodnota += Z(i, c), i.popis && (s.popis = i.popis), s.zdroje.push(i.zdroj), r.set(o, s);
	}
	return [...r.values()].map((e) => ({
		...e,
		prijato: Math.round(e.prijato * 1e3) / 1e3,
		vydano: Math.round(e.vydano * 1e3) / 1e3,
		zustatek: Math.round((e.prijato - e.vydano) * 1e3) / 1e3,
		hodnota: c(e.hodnota)
	})).sort((e, t) => e.sklad.localeCompare(t.sklad, "cs") || e.kod.localeCompare(t.kod, "cs"));
}
function ie(e, t, n, i) {
	let a = /* @__PURE__ */ new Map();
	for (let n of e.pohyby) {
		let e = Q(n.sklad);
		if (N(t, e).vyloucen) continue;
		let r = a.get(e) ?? [];
		r.push(n), a.set(e, r);
	}
	let o = [];
	for (let [e, s] of a) {
		let a = N(t, e), l = Object.fromEntries(J.map((e) => [e, 0]));
		l.predchoziInventura = a.pocatecniStav;
		let u = a.pocatecniStav, d = [];
		for (let e of s) {
			let t = Y(e);
			if (n && e.datum < n) u += Z(e, t);
			else if (r(e.datum, n, i)) {
				let n = Z(e, t);
				l[t] = c(l[t] + (t === "manka" ? n : Math.abs(n))), d.push(e.zdroj);
			}
		}
		l.pocatek = c(u), l.konec = c(l.pocatek + l.prijem + l.prevodNa - l.prevodZe - l.dobropisy + l.manka - l.vydej + l.storno - l.prodej + l.neucetni), o.push({
			sklad: e,
			ucet: a.ucet.trim(),
			hodnoty: l,
			zdroje: d
		});
	}
	return o.sort((e, t) => (e.ucet || "￿").localeCompare(t.ucet || "￿") || e.sklad.localeCompare(t.sklad, "cs"));
}
function ae(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e.mechanici) {
		let e = t.get(n.mechanik) ?? {
			mechanik: n.mechanik,
			zakazky: 0,
			cas: 0,
			prace: 0,
			material: 0,
			ostatni: 0,
			celkem: 0,
			zdroje: [],
			sez: /* @__PURE__ */ new Set()
		};
		e.sez.add(n.zakazka), e.cas = c(e.cas + n.cas), e.prace = c(e.prace + n.prace), e.material = c(e.material + n.material), e.ostatni = c(e.ostatni + n.ostatni), e.zdroje.push(n.zdroj), t.set(n.mechanik, e);
	}
	return [...t.values()].map(({ sez: e, ...t }) => ({
		...t,
		zakazky: e.size,
		celkem: c(t.prace + t.material + t.ostatni)
	})).sort((e, t) => t.prace - e.prace);
}
function oe(e, t, n, i) {
	let a = [...e.pokladna].sort((e, t) => (e.datum + e.cas + e.cislo).localeCompare(t.datum + t.cas + t.cislo)), o = t.pocatecniZustatekPokladny, l = [], u = o;
	for (let e of a) n && e.datum < n ? (o = c(o + e.prijem - e.vydej), u = o) : r(e.datum, n, i) && (o = c(o + e.prijem - e.vydej), l.push({
		d: e,
		zustatek: o
	}));
	let d = I();
	for (let { d: e } of l) for (let t of F) L(d, t, e.sazby[t].zaklad, e.sazby[t].dph);
	return {
		radky: l,
		pocatek: u,
		konec: o,
		prijmy: s(l, (e) => e.d.prijem),
		vydaje: s(l, (e) => e.d.vydej),
		rozpis: d
	};
}
function $(n, i, a) {
	let o = H(n).filter((e) => r(e.f.duzp, i, a)), c = n.pokladna.filter((e) => !e.faktura && r(e.datum, i, a)), l = [], d = I(), p = [];
	for (let { f: e, rozpis: t } of o) {
		let n = s(F, (e) => t[e].zaklad + t[e].dph);
		if (u(e.dic) && Math.abs(n) > 1e4) l.push({
			dicOdberatele: e.dic.replace(/\s/g, "").toUpperCase(),
			evidencniCislo: e.cislo,
			dppd: e.duzp,
			rozpis: t,
			odberatel: e.zakaznik,
			zdroj: e.zdroj
		});
		else {
			for (let e of F) L(d, e, t[e].zaklad, t[e].dph);
			!u(e.dic) && e.ico && Math.abs(n) > 1e4 && p.push(`Faktura ${e.cislo} (${e.zakaznik}) je nad 10 000 Kč a odběratel má IČO ${e.ico}, ale v exportu nemá DIČ. Pokud je plátcem DPH, patří do A.4.`);
		}
	}
	for (let o of n.faktury) !o.duzp || o.duzp >= i || !r(o.vystaveni, i, a) || p.push(`Faktura ${o.cislo} je vystavená ${e(o.vystaveni)}, ale DUZP má ${e(o.duzp)}, takže patří do období ${t(o.duzp.slice(0, 7))} a v tomto podkladu není. Pokud je za ten měsíc kontrolní hlášení už podané, podejte následné (do 5 pracovních dnů od zjištění) a dodatečné přiznání.`);
	let m = n.soubory.filter((e) => e.druh === "faktury" && e.obdobi).map((e) => e.obdobi.do).sort().pop(), h = f(i.slice(0, 7));
	i === h.od && a === h.do && m && m <= a && p.push(`Export vystavených faktur končí dnem vystavení ${e(m)}. Faktury vystavené později s DUZP v tomto měsíci v něm nejsou (IC Office filtruje podle data vystavení). Před podáním kontrolního hlášení načtěte i faktury vystavené do 15 dnů po konci měsíce.`);
	let g = I();
	for (let e of c) for (let t of F) L(g, t, e.sazby[t].zaklad, e.sazby[t].dph);
	for (let e of F) L(d, e, g[e].zaklad, g[e].dph);
	let _ = R(o.map((e) => e.rozpis));
	return {
		faktury: o,
		doklady: c,
		a4: l,
		a5: d,
		zFaktur: _,
		zPokladny: g,
		celkem: R([_, g]),
		upozorneni: p
	};
}
// src/lib/export/doklady.ts
function se(e) {
	let [t = "", n = "", r = ""] = e.split(",").map((e) => e.trim());
	return {
		ulice: t,
		obec: n,
		psc: r
	};
}
function ce(e) {
	let t = /^(.*?)[\s,]+(\d+[\w/]*)$/.exec(e.trim());
	return t ? {
		ulice: t[1],
		cislo: t[2]
	} : {
		ulice: e.trim(),
		cislo: ""
	};
}
function le(e, t, n) {
	return H(e).filter((e) => r(e.f.duzp, t, n)).map(({ f: e, polozky: t, rozpis: n }) => ({
		f: e,
		polozky: t,
		rozpis: n
	}));
}
function ue(e, t, n) {
	return e.pokladna.filter((e) => !e.faktura && r(e.datum, t, n));
}
function de(e) {
	let t = o(e);
	return t.startsWith("hotov") ? "hotove" : t.includes("kart") ? "karta" : t.startsWith("prevod") ? "prevod" : t.startsWith("dobir") ? "dobirka" : "jine";
}
function fe(e) {
	return e.sazba >= 17 ? 21 : e.sazba > 0 ? 12 : 0;
}
function pe(e, t) {
	let n = e.dobropis ? -1 : 1, r = n * Math.abs(t.bez), i = n * Math.abs(t.dph), a = t.mnozstvi || 1;
	return {
		bez: r,
		dph: i,
		s: c(r + i),
		mnozstvi: a,
		cenaMj: r / a,
		cenaMjS: (r + i) / a
	};
}
function me(e, t) {
	if (e === t) return e;
	let n = f(e.slice(0, 7));
	return e === n.od && t === n.do ? e.slice(0, 7) : `${e}_${t}`;
}
export { te as C, ee as E, P as S, O as T, H as _, ue as a, W as b, ce as c, ie as d, q as f, ae as g, re as h, le as i, F as l, oe as m, me as n, se as o, $ as p, de as r, fe as s, pe as t, ne as u, R as v, N as w, j as x, K as y };
