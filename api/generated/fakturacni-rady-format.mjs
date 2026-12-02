import { T as e, r as t } from "./doklady-BR_FWCld.js";
// src/lib/fakturacni-rady.ts
function n(e) {
	let t = Uint8Array.from(Buffer.from(e.data, "base64")).buffer;
	return r(e.nazev, t);
}
function r(n, r, i) {
	let a = e(n, r);
	if (a.info.druh !== "faktury") throw Error("Očekávám export vystavených faktur.");
	if (i && (a.info.obdobi?.od !== `${i}-01-01` || a.info.obdobi?.do !== `${i}-12-31` || a.faktury.some(({ vystaveni: e }) => !e.startsWith(`${i}-`)))) throw Error("Export vystavených faktur neodpovídá celému roku.");
	return a.faktury.map(({ cislo: e, forma: n }) => ({
		cislo: e,
		forma: t(n)
	}));
}
function i(e, t) {
	return t.map(({ id: t, prefix: n, sirka: r = 3 }) => {
		let i = /* @__PURE__ */ new Set();
		for (let { cislo: a, forma: o } of e) {
			let e = a.toUpperCase();
			if (!e.startsWith(n)) continue;
			let s = e.slice(n.length);
			if (s.length !== r || !/^\d+$/.test(s) || o !== t || i.has(e)) throw Error("Export obsahuje nejednoznačné číslo v pilotní řadě.");
			i.add(e);
		}
		return {
			id: t,
			cisla: [...i].sort()
		};
	});
}
export { n as cislaZFaktur, r as cislaZeSesituFaktur, i as roztriditCisla };
