import test from "node:test";
import assert from "node:assert/strict";
import { entree, debut, recolteMax, gardeTypique, suivi, memeEntree, quandEntree } from "../js/annees.js";
import { lire, ecrire, approx } from "../js/donnees.js";
const N = Date.UTC(2027, 0, 2), V = x => ({ id: "v", n: "Vin Inventé", y: 0, c: "R", tk: {}, or: [], ...x });

test("année seule ou mois, jamais dans le futur", () => {
  assert.equal(entree("2024", "", N).a, 1); assert.equal(quandEntree(entree("2024", "", N)), "2024 environ"); assert.equal(quandEntree(entree(2024, 5, N)), "mai 2024");
  for (const x of ["", "abc", "2028", "1900", "24"]) assert.equal(entree(x, "", N), null); assert.equal(entree(2027, 3, N), null); assert.ok(entree(2027, "", N).d <= N);
  assert.ok(memeEntree(entree(2024, "", N), entree(2024, "", N))); assert.ok(!memeEntree(entree(2024, 7, N), entree(2024, "", N)));
});
test("sans date connue, on demande au lieu d'inventer", () => { assert.equal(suivi(V(), N).e, "date"); assert.equal(debut(V()), 0); });
test("le rappel suit la durée de garde", () => {
  const e = (an, x) => suivi(V({ tv: entree(an, 1, N), ...x }), N).e;
  assert.equal(e(2023), "passe"); assert.equal(e(2026), ""); assert.equal(e(2024, { tw: [0, 3] }), "bientot"); assert.equal(e(2023, { tk: { app: "Porto" }, c: "D" }), ""); assert.equal(e(2025, { c: "P" }), "passe");
  assert.deepEqual(gardeTypique(V({ c: "S", tk: { app: "Champagne" } })), [0, 3]); assert.deepEqual(gardeTypique(V({ c: "S", tk: { app: "Crémant de Loire" } })), [0, 2]);
  assert.equal(suivi(V({ y: 2020 }), N).g, null); assert.equal(suivi(V({ zb: { g: "b" } }), N).g, null); assert.equal(suivi(V({ f: 2026, t: 2028, fe: "moi" }), N).g, null);
});
test("un indice d'année ne devient jamais un millésime", () => {
  const w = V({ tv: entree(2026, 1, N), or: [{ d: "Médaille d'or", s: "Concours inventé 2019" }] }); assert.deepEqual(recolteMax(w), { y: 2019, m: 1 }); assert.equal(suivi(w, N).e, "passe");
  const { etat } = { etat: lire(JSON.stringify({ app: "ma-cave", v: 1, vins: { a: { id: "a", u: 1, n: "Inventé", ra: 2019, tw: [0, 3], tv: { d: Date.UTC(2026, 0, 15), s: "moi", a: 1 } }, b: { id: "b", u: 1, n: "Daté", y: 2018, ra: 2019 } }, bts: {}, cas: {}, reg: {} })) };
  const a = etat.vins.a; assert.equal(a.y, 0); assert.equal(a.ra, 2019); assert.equal(a.tv.a, 1); assert.equal(a.t, 2023); assert.ok(approx(a)); assert.equal(etat.vins.b.ra, undefined);
});
