import test from "node:test"; import assert from "node:assert/strict";
import { vide, lire, fusionner, creerCave, motsConnus, memeValeur, heriter, csv } from "../js/donnees.js"; import { depuis } from "../js/carte.js";
const cave = v => lire({ app: "ma-cave", v: 1, vins: v }), base = { n: "Clos", c: "R", u: 5 };
test("les mots personnels sont courts, sans doublon", () => { assert.deepEqual(cave({ a: { ...base, ta: [" À  racheter ", "à racheter", "", "x".repeat(99)] } }).vins.a.ta, ["à racheter", "x".repeat(30)]); });
test("une ancienne version de l'appli n'efface pas les mots, dans un sens comme dans l'autre", () => {
  const neuf = () => cave({ a: { ...base, ta: ["Cadeau"] } }), vieux = () => cave({ a: base });
  const x = neuf(); assert.equal(fusionner(x, vieux()).change, false); assert.deepEqual(x.vins.a.ta, ["Cadeau"]); const y = vieux(); assert.equal(fusionner(y, neuf()).change, true); assert.deepEqual(y.vins.a.ta, ["Cadeau"]);
});
test("les mots se retrouvent et ne passent jamais dans la carte ou d'un vin à l'autre", () => {
  const e = cave({ a: { ...base, ta: ["Cadeau de Paul"] }, b: { ...base, ta: ["cadeau de paul", "Noël"] } }), C = creerCave(e);
  assert.deepEqual(motsConnus(Object.values(e.vins)), ["Cadeau de Paul", "Noël"]); assert.ok(memeValeur(e.vins.b, "ta", "Cadeau de Paul")); assert.ok(!JSON.stringify(depuis(e.vins.a, [], "", 0)).includes("Paul"));
  assert.equal(heriter({ ...base, id: "z" }, Object.values(e.vins)).ta, undefined); assert.ok(csv(creerCave({ ...vide(), vins: e.vins, bts: { p: { id: "p", u: 1, w: "a", k: "", s: null } } })).includes("Cadeau de Paul"));
});
