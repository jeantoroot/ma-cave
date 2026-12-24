import test from "node:test";
import assert from "node:assert/strict";
import { familles, choisir } from "../js/accords.js";
const V = (n, c, f, t, x = {}) => ({ id: n, n, c, y: 2020, f, t, r: "", tk: { app: "", cep: "" }, acc: [], h: [], b: 10, ...x }), AN = 2026;
test("les plats courants sont reconnus, sans piège", () => {
  for (const [p, f] of [["Poulet rôti", "volaille"], ["Côte de bœuf grillée", "boeuf"], ["rôti de bœuf", "boeuf"], ["raclette", "fondu"], ["Huîtres", "mer"], ["Fruits de mer", "mer"], ["Tarte aux pommes", "dessert"], ["Tarte flambée", "charcuterie"], ["Moelleux au chocolat", "chocolat"], ["Pâtes à la bolognaise", "boeuf"], ["Choucroute", "choucroute"], ["Magret de canard", "mijote"], ["Salade de fruits", "dessert"], ["foie gras", "bleu"], ["saumon fumé", "poisson"], ["Lasagnes", "tomate"]]) assert.ok(familles(p).includes(f), p + " : " + familles(p));
  assert.ok(!familles("salade de fruits").includes("leger")); assert.ok(!familles("fruits de mer").includes("dessert")); assert.deepEqual(familles("xyz"), []); assert.deepEqual(familles("rôti de bœuf"), ["boeuf"]);
});
test("la bonne couleur d'abord, puis ce qui est à boire bientôt", () => {
  const L = choisir("steak", [V("Blanc", "B", 2020, 2030), V("Tard", "R", 2024, 2035), V("Bientôt", "R", 2020, 2026), V("Attendre", "R", 2030, 2040)], AN).L; assert.deepEqual(L.map(x => x.w.n), ["Bientôt", "Tard", "Attendre"]); assert.match(L[0].quand, /2026/); assert.match(L[2].attention, /2030/);
});
test("une belle bouteille est signalée et passe après", () => { const L = choisir("steak", [V("Grande", "R", 2020, 2030, { b: 60 }), V("Simple", "R", 2020, 2030)], AN).L; assert.equal(L[0].w.n, "Simple"); assert.match(L[1].attention, /60 €/); });
test("un blanc moelleux ne part pas avec les huîtres avant un blanc sec", () => { const L = choisir("huîtres", [V("Doux", "B", 2020, 2027, { tk: { cep: "Gros manseng" } }), V("Sec", "B", 2020, 2027)], AN).L; assert.equal(L[0].w.n, "Sec"); });
test("sans couleur ou sans fiche, le vin n'est pas proposé", () => assert.equal(choisir("steak", [V("?", "", 0, 0), V("x", "R", 0, 0, { todo: 1 })], AN).L.length, 0));
import { reunir, lire, creerCave } from "../js/donnees.js";
test("les millésimes d'un même vin sont réunis, sans toucher aux fiches", () => {
  const W = [V("Clos A", "R", 0, 0, { id: "1", y: 2020, cl: 75 }), V("Autre", "R", 0, 0, { id: "2", cl: 75 }), V("Clos A", "R", 0, 0, { id: "3", y: 2018, cl: 75 }), V("Clos A", "B", 0, 0, { id: "4", y: 2019, cl: 75 }), V("Clos A", "R", 0, 0, { id: "5", y: 2017, cl: 150 })], avant = JSON.stringify(W);
  assert.deepEqual(reunir(W).map(G => G.map(w => w.id).join("+")), ["3+1", "2", "4", "5"]); assert.equal(JSON.stringify(W), avant);
});
test("vigneron différent, vin séparé à la main ou sans couleur : pas de réunion", () => {
  const p = (a, b) => reunir([V("Clos A", "R", 0, 0, { y: 2020, cl: 75, ...a }), V("Clos A", "R", 0, 0, { y: 2018, cl: 75, ...b })]).length;
  assert.equal(p({}, {}), 1); assert.equal(p({ vg: { nom: "Dupont" } }, { vg: { nom: "Durand" } }), 2); assert.equal(p({ vg: { nom: "Dupont" } }, {}), 1); assert.equal(p({ sp: 1 }, {}), 2); assert.equal(p({ c: "" }, { c: "" }), 2); assert.equal(p({}, { y: 2020 }), 2);
});
test("le choix de séparer est gardé", () => { const C = creerCave(lire({ app: "ma-cave", v: 1, vins: { a: { n: "Clos", sp: 1 } } })); assert.equal(C.vin("a").sp, 1); });
