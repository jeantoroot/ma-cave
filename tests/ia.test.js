import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { classer } from "../js/ia.js"; import { VERSION } from "../js/ecrans.js"; import { completer, lire } from "../js/donnees.js"; import { exemple } from "../js/exemple.js";
const err = (o) => JSON.stringify({ error: o }), quota = (id, v = "20") => err({ status: "RESOURCE_EXHAUSTED", message: "Quota", details: [{ violations: [{ quotaId: id, quotaValue: v }] }, { retryDelay: "34.2s" }] });
test("les refus de Google sont distingués", () => {
  const a = classer(429, quota("GenerateRequestsPerMinutePerProjectPerModel-FreeTier"), "m"); assert.equal(a.message, "minute"); assert.equal(a.attente, 35);
  assert.equal(classer(429, quota("GenerateRequestsPerDayPerProjectPerModel-FreeTier"), "m").message, "jour");
  assert.equal(classer(429, quota("GenerateRequestsPerDayPerProjectPerModel-FreeTier", "0"), "m").message, "indispo");
  assert.equal(classer(404, err({ message: "no longer available to new users" }), "m").message, "indispo");
  assert.equal(classer(503, "", "m").message, "panne"); assert.equal(classer(400, err({ message: "API key not valid" }), "m").message, "cle"); assert.equal(classer(400, "x", "m").message, "ia");
  assert.ok(!classer(400, err({ message: "clé AIzaSyABC-123_x refusée" }), "m").detail.includes("AIzaSy"));
});
test("la version affichée suit celle du service worker", () => { assert.equal(VERSION, "0." + readFileSync(new URL("../sw.js", import.meta.url), "utf8").match(/VERSION = "(\d+)"/)[1]); });
test("une image du web ne remplace jamais une photo", () => {
  const ph = "data:image/webp;base64,AAAA", V = (id, p) => ({ id, u: 5, n: "A", ph: p, acc: [], fs: [] }), e = { vins: { a: V("a", ""), b: V("b", "data:image/jpeg;base64,BBBB") } }, x = { ph, pw: { t: "Page", u: "https://exemple.fr/", y: 2019 } };
  const R = completer(e, { app: "ma-cave", v: 1, etiquettes: 1, vins: { a: x, b: x, inconnu: x } }); assert.equal(R.length, 1); assert.equal(R[0][1].id, "a"); assert.equal(R[0][1].pw.y, 2019);
});
test("la cave d'exemple est valide", () => { const e = lire(exemple()); assert.equal(Object.keys(e.vins).length, 12); for (const b of Object.values(e.bts)) assert.ok(e.vins[b.w]); });
test("les relevés de prix d'un complément s'ajoutent sans doublon", () => {
  const p = { d: 2e12, v: 20, s: "Site", u: "https://exemple.fr/" }, e = { vins: { a: { id: "a", u: 5, n: "A", acc: [], fs: [], h: [{ d: 1e12, v: 12, s: "Oeni" }] } } }, x = { app: "ma-cave", v: 1, complement: 1, vins: { a: { h: [p] } } };
  const [[, w]] = completer(e, x); assert.deepEqual(w.h, [{ d: 1e12, v: 12, s: "Oeni" }, p]); e.vins.a = w; assert.equal(completer(e, x).length, 0);
});
