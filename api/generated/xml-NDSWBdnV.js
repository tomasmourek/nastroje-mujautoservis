// src/lib/export/xml.ts
function e(e) {
	return String(e ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function t(t, n) {
	let r = e(n);
	return r ? `<${t}>${r}</${t}>` : `<${t}/>`;
}
function n(e, n) {
	return n === "" || n == null ? "" : t(e, n);
}
function r(e, ...t) {
	return `<${e}>${t.join("")}</${e}>`;
}
function i(t) {
	return Object.entries(t).filter(([, e]) => e !== "" && e != null).map(([t, n]) => ` ${t}="${e(n)}"`).join("");
}
function a(e) {
	return (Math.round((e + 2 ** -52) * 100) / 100).toFixed(2);
}
function o(e, t = 4) {
	return String(Number(e.toFixed(t)));
}
export { r as a, n as i, a as n, o, t as r, i as t };
