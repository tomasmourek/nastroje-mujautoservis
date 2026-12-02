import { a as e, i as t, l as n, o as r, r as i, s as a, t as o } from "./doklady-BR_FWCld.js";
import { m as s, p as c } from "./zaklad-BALOwaPP.js";
import { a as l, i as u, n as d, o as f, r as p, t as m } from "./xml-NDSWBdnV.js";
// src/lib/export/cp1250.ts
var h = null;
function g() {
	let e = /* @__PURE__ */ new Map(), t = new TextDecoder("windows-1250");
	for (let n = 0; n < 256; n++) {
		let r = t.decode(new Uint8Array([n]));
		r !== "�" && !e.has(r) && e.set(r, n);
	}
	return e;
}
function _(e) {
	h ??= g();
	let t = new Uint8Array(e.length), n = 0;
	for (let r of e) t[n++] = h.get(r) ?? 63;
	return t.slice(0, n);
}
// src/lib/export/pohoda.ts
var v = {
	"xmlns:dat": "http://www.stormware.cz/schema/version_2/data.xsd",
	"xmlns:inv": "http://www.stormware.cz/schema/version_2/invoice.xsd",
	"xmlns:vch": "http://www.stormware.cz/schema/version_2/voucher.xsd",
	"xmlns:typ": "http://www.stormware.cz/schema/version_2/type.xsd"
}, y = {
	21: "high",
	12: "low",
	0: "none"
}, b = {
	hotove: "cash",
	karta: "creditcard",
	prevod: "draft",
	dobirka: "delivery",
	jine: "draft"
};
function x(e, t, n, i) {
	let a = r(t);
	return l("typ:address", p("typ:company", e), u("typ:city", a.obec), u("typ:street", a.ulice), u("typ:zip", a.psc), u("typ:ico", n), u("typ:dic", i));
}
function S(e, t, n) {
	return l(`${e}:homeCurrency`, p("typ:priceNone", d(t[0].zaklad + n)), p("typ:priceLow", d(t[12].zaklad)), p("typ:priceLowVAT", d(t[12].dph)), p("typ:priceLowSum", d(t[12].zaklad + t[12].dph)), p("typ:priceHigh", d(t[21].zaklad)), p("typ:priceHighVAT", d(t[21].dph)), p("typ:priceHighSum", d(t[21].zaklad + t[21].dph)));
}
function C({ f: e, polozky: t, rozpis: r }, s) {
	let c = i(e.forma), h = t.map((t) => {
		let n = o(e, t);
		return l("inv:invoiceItem", u("inv:code", t.kod), p("inv:text", t.nazev.slice(0, 90)), p("inv:quantity", f(n.mnozstvi)), u("inv:unit", t.jednotka), p("inv:payVAT", "false"), p("inv:rateVAT", y[a(t)]), l("inv:homeCurrency", p("typ:unitPrice", f(n.cenaMj)), p("typ:price", d(n.bez)), p("typ:priceVAT", d(n.dph)), p("typ:priceSum", d(n.s))));
	});
	if (!t.length) for (let t of n) r[t].zaklad && h.push(l("inv:invoiceItem", p("inv:text", e.popis || `Faktura ${e.cislo}`), p("inv:quantity", "1"), p("inv:payVAT", "false"), p("inv:rateVAT", y[t]), l("inv:homeCurrency", p("typ:unitPrice", d(r[t].zaklad)), p("typ:price", d(r[t].zaklad)), p("typ:priceVAT", d(r[t].dph)))));
	e.zaokrouhleni && h.push(l("inv:invoiceItem", p("inv:text", "Zaokrouhlení"), p("inv:quantity", "1"), p("inv:payVAT", "false"), p("inv:rateVAT", "none"), l("inv:homeCurrency", p("typ:unitPrice", d(e.zaokrouhleni)), p("typ:price", d(e.zaokrouhleni)), p("typ:priceVAT", "0.00"), p("typ:priceSum", d(e.zaokrouhleni)))));
	let g = l("inv:invoiceHeader", p("inv:invoiceType", e.dobropis ? "issuedCreditNotice" : "issuedInvoice"), l("inv:number", p("typ:numberRequested", e.cislo)), u("inv:symVar", e.vs || e.cislo), p("inv:date", e.vystaveni), p("inv:dateTax", e.duzp), u("inv:dateAccounting", e.duzp), u("inv:dateDue", e.splatnost), s.predkontaceFaktur ? l("inv:accounting", p("typ:ids", s.predkontaceFaktur)) : "", l("inv:classificationVAT", s.cleniDph ? p("typ:ids", s.cleniDph) : p("typ:classificationVATType", "inland")), p("inv:text", (e.popis || (e.zakazka ? `Zakázka ${e.zakazka}` : `Faktura ${e.cislo}`)).slice(0, 240)), l("inv:partnerIdentity", x(e.zakaznik, e.adresa, e.ico, e.dic)), l("inv:paymentType", p("typ:paymentType", b[c])), u("inv:note", e.zakazka ? `Zakázka ${e.zakazka}` : ""), p("inv:intNote", "Import z IC Office (Účetní sestavy).")), _ = l("inv:invoiceSummary", p("inv:roundingDocument", "none"), p("inv:roundingVAT", "none"), S("inv", r, e.zaokrouhleni));
	return `<dat:dataPackItem${m({
		version: "2.0",
		id: `FV${e.cislo}`
	})}><inv:invoice version="2.0">${g}${l("inv:invoiceDetail", ...h)}${_}</inv:invoice></dat:dataPackItem>`;
}
function w(e, t) {
	let r = s(n, (t) => e.sazby[t].zaklad), i = s(n, (t) => e.sazby[t].dph), a = c(e.prijem - e.vydej - r - i), o = e.prijem >= e.vydej, u = l("vch:voucherHeader", p("vch:voucherType", o ? "receipt" : "expense"), t.zkratkaPokladny ? l("vch:cashAccount", p("typ:ids", t.zkratkaPokladny)) : "", l("vch:number", p("typ:numberRequested", e.cislo)), p("vch:date", e.datum), p("vch:datePayment", e.datum), p("vch:dateTax", e.datum), t.predkontacePokladny ? l("vch:accounting", p("typ:ids", t.predkontacePokladny)) : "", l("vch:classificationVAT", t.cleniDph ? p("typ:ids", t.cleniDph) : p("typ:classificationVATType", "inland")), p("vch:text", (e.popis || "Prodej za hotové").slice(0, 240)), p("vch:intNote", "Import z IC Office (Účetní sestavy).")), d = l("vch:voucherSummary", p("vch:roundingDocument", "none"), p("vch:roundingVAT", "none"), S("vch", e.sazby, a));
	return `<dat:dataPackItem${m({
		version: "2.0",
		id: `PD${e.cislo}`
	})}><vch:voucher version="2.0">${u}${d}</vch:voucher></dat:dataPackItem>`;
}
function T(n, r, i, a) {
	let o = [...t(n, i, a).map((e) => C(e, r)), ...e(n, i, a).map((e) => w(e, r))], s = r.firma.ico.replace(/\s/g, "");
	return _(`<?xml version="1.0" encoding="Windows-1250"?>\n<dat:dataPack${m({
		...v,
		id: `ICO-${i}`,
		ico: s,
		application: "Ucetni sestavy IC Office",
		version: "2.0",
		note: `Doklady ${i} až ${a}`
	})}>\n` + o.join("\n") + "\n</dat:dataPack>\n");
}
export { T as pohodaXml };
