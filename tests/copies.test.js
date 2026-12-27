import test from "node:test"; import assert from "node:assert/strict"; import { aGarder, retour, empreinte } from "../js/copies.js"; import { lire, creerCave } from "../js/donnees.js";
const E = (v, b = {}) => lire({ app: "ma-cave", v: 1, vins: v, bts: b }), J = 864e5;
test("les copies s'espacent avec le temps", () => {
  const t = Date.UTC(2026, 11, 27, 12), L = [...Array(400)].map((_, i) => ({ k: "c" + i, t: t - i * J, m: "" })), G = aGarder([...L, { k: "i", t: t - 20 * J, m: "avant un import" }, { k: "j", t: t - 40 * J, m: "avant un import" }], t);
  assert.equal(G.filter(c => (t - c.t) / J < 7).length, 7); assert.ok(G.length < 28 && G.length > 20, String(G.length)); assert.ok(G.some(c => c.k === "i") && !G.some(c => c.k === "j")); assert.deepEqual(aGarder(G, t).length, G.length);
});
test("retour à une copie : ajouts retirés, suppressions et modifications annulées, clés gardées", () => {
  const avant = E({ a: { n: "A", u: 5 }, b: { n: "B", u: 5 } }, { x: { w: "a", u: 5 } }), etat = E({ a: { n: "A changé", u: 2e12 }, b: { id: "b", del: 1, u: 9 }, c: { n: "C", u: 9 } }, { x: { w: "a", u: 9, s: { d: 5 } } }); etat.reg.ia = { id: "ia", u: 1, v: "CLE" };
  const C = creerCave(etat), { L, bilan } = retour(etat, avant); assert.deepEqual([bilan.reviennent, bilan.changent, bilan.partent, bilan.bouteilles], [1, 1, 1, 1]);
  const u = C.poser(L); assert.equal(C.vin("a").n, "A"); assert.ok(C.vin("b")); assert.ok(!C.vin("c")); assert.equal(C.enCave().length, 1); assert.ok(etat.vins.a.u > 2e12); assert.equal(etat.reg.ia.v, "CLE"); assert.equal(retour(etat, avant).L.length, 0);
  u(); assert.equal(C.vin("a").n, "A changé"); assert.ok(C.vin("c")); assert.ok(!C.vin("b"));
});
test("l'empreinte change avec une fiche", () => { const e = E({ a: { n: "A", u: 5 } }), p = empreinte(e); assert.equal(empreinte(e), p); creerCave(e).poser([["vins", { ...e.vins.a, n: "B" }]]); assert.notEqual(empreinte(e), p); });
