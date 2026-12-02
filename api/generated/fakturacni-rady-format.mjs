import { T as e, r as t } from "./doklady-BR_FWCld.js";
// src/lib/fakturacni-rady.ts
function n(n) {
	let r = Uint8Array.from(Buffer.from(n.data, "base64")).buffer, i = e(n.nazev, r);
	if (i.info.druh !== "faktury") throw Error("Očekávám export vystavených faktur.");
	return i.faktury.map(({ cislo: e, forma: n }) => ({
		cislo: e,
		forma: t(n)
	}));
}
function r(e, t) {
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
export { n as cislaZFaktur, r as roztriditCisla };
