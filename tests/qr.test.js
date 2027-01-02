import { test } from "node:test"; import assert from "node:assert/strict";
import { adresseQr } from "../js/qr.js"; import { script, VERSION_SCRIPT } from "../js/relais.js"; import { lire } from "../js/donnees.js";
test("QR : une adresse utile, en https ; ni réseau social, ni wifi, ni tri", () => {
  assert.equal(adresseQr("http://www.domaine-fictif.fr/vin"), "https://www.domaine-fictif.fr/vin"); assert.equal(adresseQr("www.domaine-fictif.fr"), "https://www.domaine-fictif.fr/");
  for (const x of ["", "WIFI:S:x;;", "javascript:alert(1)", "https://www.facebook.com/x", "https://instagram.com/x", "https://play.google.com/store", "http://192.168.1.1/", "https://a:b@domaine.fr/", "mailto:a@b.fr"]) assert.equal(adresseQr(x), "", x);
  assert.ok(adresseQr("https://x-domaine.fr/a"));
});
test("script du relais : lit la page, sans son code, et refuse une adresse douteuse", () => {
  const J = "a".repeat(48), P = {}, mk = (corps, type = "text/html") => new Function("PropertiesService", "UrlFetchApp", "LockService", "Utilities", "ContentService", script(J) + "; return traiter;")({ getScriptProperties: () => ({ getProperty: k => P[k], setProperty: (k, v) => { P[k] = v; } }) }, { fetch: u => ({ getResponseCode: () => 200, getHeaders: () => ({ "Content-Type": type }), getContentText: () => corps }) }, { getScriptLock: () => ({ waitLock() { }, releaseLock() { } }) }, { formatDate: () => "2027-01-02" }, {});
  const t = mk("<html><head><title>Domaine Fictif Riesling</title><style>x{}</style></head><body><script>mal()</script><p>Cépage : Riesling</p></body></html>"), r = t({ j: J, a: "page", u: "https://domaine-fictif.fr/v?id=1" });
  assert.equal(r.t, "Domaine Fictif Riesling"); assert.ok(/Cépage : Riesling/.test(r.c) && !/mal\(\)|x\{\}|</.test(r.c)); assert.equal(r.v, VERSION_SCRIPT);
  assert.ok(t({ j: J, a: "page", u: "file:///etc" }).erreur); assert.ok(t({ j: "b", a: "page", u: "https://domaine-fictif.fr" }).erreur); assert.equal(mk("%PDF", "application/pdf")({ j: J, a: "page", u: "https://domaine-fictif.fr/x" }).c, "");
});
test("QR gardé sur la fiche", () => { const e = lire({ app: "ma-cave", v: 1, bts: {}, cas: {}, reg: {}, vins: { a: { id: "a", n: "X", u: 2, qr: { u: "https://a.fr/", l: 5, z: 1 } }, b: { id: "b", n: "Y", u: 2, qr: { u: "javascript:1" } } } }); assert.deepEqual(e.vins.a.qr, { u: "https://a.fr/", l: 5 }); assert.ok(!e.vins.b.qr); });
