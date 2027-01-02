import { test } from "node:test"; import assert from "node:assert/strict";
import { creerCave, lire } from "../js/donnees.js";
import { etaler, avis, enStock } from "../js/stats.js";
const AN = 2030, v = (f, t, x = {}) => ({ f, t, fe: "est", c: "R", ...x }), n = (S, k) => S.tranches.find(t => t.k === k).L.length, fois = (k, w) => Array(k).fill(w);
test("chaque bouteille est dans une seule tranche, bornes comprises", () => {
  const S = etaler([v(2020, 2029), v(2020, 2030), v(2020, 2031), v(2020, 2032), v(2020, 2034), v(2020, 2035), v(2020, 2039), v(2020, 2040), v(0, 0)], AN);
  assert.deepEqual(S.tranches.map(t => t.L.length), [1, 2, 2, 2, 1, 1]); assert.equal(S.tranches.reduce((a, t) => a + t.L.length, 0), S.total); assert.equal(S.connues, 8); assert.equal(S.estimees, 8);
});
test("une année compte les bouteilles à point cette année-là, ni trop jeunes ni dépassées", () => {
  const S = etaler([v(2031, 2033), v(2020, 2029), v(0, 2030), v(0, 0)], AN); assert.deepEqual(S.annees.map(a => a.L.length), [1, 1, 1, 1, 0, 0, 0, 0, 0, 0]); assert.equal(S.annees[9].y, 2039);
});
test("l'avis suit la cave, et se tait quand on en sait trop peu", () => {
  const A = L => avis(etaler(L, AN), AN);
  assert.match(A(fois(9, v(2025, 2031)).concat(v(2025, 2036))).conseil, /vins de garde, à boire en 2035/);
  assert.match(A(fois(9, v(2036, 2045)).concat(v(2025, 2031))).conseil, /9 bouteilles doivent encore attendre/);
  assert.equal(A(fois(5, v(2025, 2031)).concat(fois(5, v(2028, 2042)))).titre, "Bien étalée dans le temps");
  assert.match(A(fois(6, v(2020, 2028))).faits.join(" "), /dont 6 qui ont déjà dépassé leur période.*Aucune ne tiendra jusqu'en 2035/);
  assert.equal(A(fois(4, v(2025, 2031))), null); assert.equal(A(fois(5, v(2025, 2031)).concat(fois(6, v(0, 0)))), null);
});
test("les sorties et les autres boissons ne comptent pas, deux bouteilles du même vin comptent pour deux", () => {
  const C = creerCave(lire({ app: "ma-cave", v: 1, vins: { a: { id: "a", u: 1, n: "Clos du Test", c: "R" }, b: { id: "b", u: 1, n: "Essai", c: "B" } }, bts: { 1: { id: "1", u: 1, w: "a" }, 2: { id: "2", u: 1, w: "a" }, 3: { id: "3", u: 1, w: "b" }, 4: { id: "4", u: 1, w: "b", s: { d: 5, w: "Bue" } } } }));
  assert.equal(enStock(C).length, 3); assert.equal(enStock(C, "B").length, 1); C.etat.vins.b.zb = { g: "b" }; assert.equal(enStock(C).length, 2);
});
