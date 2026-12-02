import { r as e } from "./rolldown-runtime-DfEuXgQw.js";
import { c as t, i as n, l as r, o as i, r as a, s as o, t as s } from "./doklady-BR_FWCld.js";
import { m as c, p as l } from "./zaklad-BALOwaPP.js";
import { a as u, n as d, o as f, r as p } from "./xml-NDSWBdnV.js";
// src/lib/export/isdoc.ts
async function m(e, t) {
	let n = new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(`isdoc|${e}|${t}`)));
	n[6] = n[6] & 15 | 80, n[8] = n[8] & 63 | 128;
	let r = [...n.slice(0, 16)].map((e) => e.toString(16).padStart(2, "0")).join("").toUpperCase();
	return `${r.slice(0, 8)}-${r.slice(8, 12)}-${r.slice(12, 16)}-${r.slice(16, 20)}-${r.slice(20, 32)}`;
}
function h(e, t, n, r, i, a, o) {
	return u("Party", u("PartyIdentification", p("ID", t)), u("PartyName", p("Name", e)), u("PostalAddress", p("StreetName", r), p("BuildingNumber", i), p("CityName", a), p("PostalZone", o.replace(/\s/g, "")), u("Country", p("IdentificationCode", "CZ"), p("Name", "Česká republika"))), n ? u("PartyTaxScheme", p("CompanyID", n.replace(/\s/g, "").toUpperCase()), p("TaxScheme", "VAT")) : "");
}
async function g(e, n) {
	let { f: g, polozky: _, rozpis: v } = e, y = i(g.adresa), b = t(y.ulice), x = _.map((e, t) => {
		let n = s(g, e);
		return u("InvoiceLine", p("ID", t + 1), `<InvoicedQuantity unitCode="${e.jednotka && e.jednotka.replace(/[^\p{L}\d.]/gu, "").slice(0, 10) || "ks"}">${f(n.mnozstvi)}</InvoicedQuantity>`, p("LineExtensionAmount", d(n.bez)), p("LineExtensionAmountTaxInclusive", d(n.s)), p("LineExtensionTaxAmount", d(n.dph)), p("UnitPrice", f(n.cenaMj)), p("UnitPriceTaxInclusive", f(n.cenaMjS)), u("ClassifiedTaxCategory", p("Percent", o(e)), p("VATCalculationMethod", "0")), u("Item", p("Description", e.nazev), e.kod ? u("SellersItemIdentification", p("ID", e.kod)) : ""));
	});
	if (!_.length) {
		let e = 0;
		for (let t of r) {
			if (!v[t].zaklad) continue;
			let n = l(v[t].zaklad + v[t].dph);
			x.push(u("InvoiceLine", p("ID", ++e), "<InvoicedQuantity unitCode=\"ks\">1</InvoicedQuantity>", p("LineExtensionAmount", d(v[t].zaklad)), p("LineExtensionAmountTaxInclusive", d(n)), p("LineExtensionTaxAmount", d(v[t].dph)), p("UnitPrice", d(v[t].zaklad)), p("UnitPriceTaxInclusive", d(n)), u("ClassifiedTaxCategory", p("Percent", t), p("VATCalculationMethod", "0")), u("Item", p("Description", g.popis || `Faktura ${g.cislo}`))));
		}
	}
	let S = r.filter((e) => v[e].zaklad || v[e].dph), C = S.map((e) => {
		let t = v[e].zaklad, n = v[e].dph;
		return u("TaxSubTotal", p("TaxableAmount", d(t)), p("TaxAmount", d(n)), p("TaxInclusiveAmount", d(t + n)), p("AlreadyClaimedTaxableAmount", "0.00"), p("AlreadyClaimedTaxAmount", "0.00"), p("AlreadyClaimedTaxInclusiveAmount", "0.00"), p("DifferenceTaxableAmount", d(t)), p("DifferenceTaxAmount", d(n)), p("DifferenceTaxInclusiveAmount", d(t + n)), u("TaxCategory", p("Percent", e)));
	}), w = c(S, (e) => v[e].zaklad), T = c(S, (e) => v[e].dph), E = l(w + T), D = l(E + g.zaokrouhleni), O = t(n.ulice + (n.cisloPopisne ? ` ${n.cisloPopisne}` : "")), k = a(g.forma) === "prevod" && n.cisloUctu && n.kodBanky ? u("Payment", p("PaidAmount", d(D)), p("PaymentMeansCode", "42"), u("Details", p("PaymentDueDate", g.splatnost || g.vystaveni), p("ID", n.cisloUctu), p("BankCode", n.kodBanky), p("Name", ""), p("IBAN", ""), p("BIC", ""), p("VariableSymbol", (g.vs || g.cislo).replace(/\D/g, "").slice(0, 10)))) : u("Payment", p("PaidAmount", d(D)), p("PaymentMeansCode", a(g.forma) === "karta" ? "48" : a(g.forma) === "hotove" ? "10" : "42")), A = await m(n.ico, g.cislo);
	return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<Invoice xmlns=\"http://isdoc.cz/namespace/2013\" version=\"6.0.2\">" + p("DocumentType", g.dobropis ? "2" : "1") + p("ID", g.cislo) + p("UUID", A) + p("IssueDate", g.vystaveni) + p("TaxPointDate", g.duzp) + p("VATApplicable", "true") + p("ElectronicPossibilityAgreementReference", "") + p("Note", g.zakazka ? `Zakázka ${g.zakazka}` : "") + p("LocalCurrencyCode", "CZK") + p("CurrRate", "1") + p("RefCurrRate", "1") + u("AccountingSupplierParty", h(n.nazev, n.ico.replace(/\s/g, ""), n.dic, O.ulice, O.cislo, n.obec, n.psc)) + u("AccountingCustomerParty", h(g.zakaznik, g.ico, g.dic, b.ulice, b.cislo, y.obec, y.psc)) + u("InvoiceLines", ...x) + u("TaxTotal", ...C, p("TaxAmount", d(T))) + u("LegalMonetaryTotal", p("TaxExclusiveAmount", d(w)), p("TaxInclusiveAmount", d(E)), p("AlreadyClaimedTaxExclusiveAmount", "0.00"), p("AlreadyClaimedTaxInclusiveAmount", "0.00"), p("DifferenceTaxExclusiveAmount", d(w)), p("DifferenceTaxInclusiveAmount", d(E)), p("PayableRoundingAmount", d(g.zaokrouhleni)), p("PaidDepositsAmount", "0.00"), p("PayableAmount", d(D))) + u("PaymentMeans", k) + "</Invoice>\n";
}
async function _(t, r, i, a) {
	let o = n(t, i, a);
	if (o.length === 1) {
		let e = await g(o[0], r);
		return {
			nazev: `${o[0].f.cislo}.isdoc`,
			obsah: new Blob([e], { type: "application/xml" })
		};
	}
	let { default: s } = await import("./jszip.min-Dw-Oh1vc.js").then((t) => /* @__PURE__ */ e(t.default, 1)), c = new s();
	for (let e of o) c.file(`${e.f.cislo}.isdoc`, await g(e, r));
	return {
		nazev: `ISDOC_faktury_${i}_${a}.zip`,
		obsah: await c.generateAsync({ type: "blob" })
	};
}
export { _ as isdocBalik };
