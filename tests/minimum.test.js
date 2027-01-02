import test from "node:test";
import assert from "node:assert/strict";
import { essentiels, enClair, cherchable, producteurDansNom, poserEssentiels } from "../js/minimum.js";
import { boissonSure } from "../js/boissons.js";
const k = w => essentiels(w).map(x => x[0]).join(" "), vin = x => ({ n: "Les Pierres Chinon", y: 2021, tk: {}, vg: {}, ...x }), b = (g, t, x) => ({ n: "La Gorille", zb: { g, t }, tk: {}, vg: {}, ...x });

test("vin : nom, producteur, année ou sans millésime", () => {
  assert.equal(k(vin()), "vn"); assert.equal(k(vin({ y: 0 })), "vn y"); assert.equal(k(vin({ y: 0, tz: 1, vg: { nom: "Dupont" } })), "");
  assert.equal(k(vin({ n: "", vg: { nom: "Dupont" } })), "n"); assert.equal(k(vin({ n: "Étiquette illisible", y: 0 })), "n vn y");
  assert.equal(k(vin({ n: "Étiquette à lire", y: 0, todo: 1 })), "");
  assert.equal(enClair(essentiels(vin({ n: "", y: 0 }))), "nom, producteur et millésime");
});
test("bière, spiritueux et autres : producteur et type, jamais l'année", () => {
  assert.equal(k(b("b", "autre")), "vn zt"); assert.equal(k(b("b", "blonde", { vg: { nom: "Gorille" } })), ""); assert.equal(k(b("s", "rhum")), "vn"); assert.equal(k(b("a", "cidre")), "vn");
  assert.equal(enClair(essentiels(b("b", "autre"))), "brasserie et style");
});
test("« Autre » choisi exprès n'est plus redemandé, et se garde", () => {
  const w = poserEssentiels(b("a", "autre"), { zt: "autre", vn: "Ferme Test" }); assert.equal(k(w), ""); assert.equal(boissonSure(w.zb).tx, 1);
  assert.equal(boissonSure({ ...w.zb, t: "cidre" }).tx, undefined); assert.equal(poserEssentiels(w, { zt: "cidre" }).zb.tx, undefined);
});
test("le producteur écrit dans le nom suffit", () => {
  for (const n of ["Domaine Test Morgon", "Château de la Pompe", "Cave de Tain Syrah"]) assert.ok(producteurDansNom(vin({ n })), n);
  for (const n of ["Les Pierres Chinon", "Vin rouge", "Cuvée du Domaine", "Château", "Cuvée du Château rouge"]) assert.ok(!producteurDansNom(vin({ n })), n);
  assert.ok(producteurDansNom(b("b", "blonde", { n: "Brasserie Fictive Blonde" }))); assert.ok(!producteurDansNom(b("b", "blonde", { n: "Brasserie Blonde" })));
});
test("recherche : un vrai nom, et pas pour l'année seule", () => {
  assert.ok(cherchable(vin())); assert.ok(!cherchable(vin({ n: "Vin rouge" }))); assert.ok(!cherchable(vin({ y: 0, vg: { nom: "Dupont" } })));
});
test("une case vide ne change rien, une année impossible non plus", () => {
  const w = vin({ vg: { nom: "Dupont", com: "Chinon" } }); assert.deepEqual(poserEssentiels(w, { n: " ", vn: "", y: "" }), w);
  assert.equal(poserEssentiels(vin({ y: 0 }), { y: "3021" }).y, 0); assert.equal(poserEssentiels(vin({ y: 0, tz: 1 }), { y: "2019" }).tz, 0); assert.equal(poserEssentiels(vin({ y: 0 }), { tz: "on" }).tz, 1);
});
