import test from "node:test"; import assert from "node:assert/strict"; import { lotsSurs, joindreLots, lectures, anneePossible } from "../js/lot.js";
const AN = 2027, v = (nl, x = {}) => ({ id: "x", n: "Vin", y: 0, nl: [nl].flat(), vg: { nom: "" }, ...x }), a = (l, x, V, max) => { const r = anneePossible(v(l, x), V, max, AN); return r && (r.m ? "m" : "") + r.y; };
test("le lot est gardé tel quel", () => {
  assert.deepEqual(lotsSurs(["L 06.04.18", "l06.04.18", "", "sans chiffre", "Lot : 211A", "Lot n° L7418"]), ["L 06.04.18", "211A", "L7418"]);
  assert.deepEqual(lotsSurs("L1; L2 ;L3"), ["L1", "L2", "L3"]); assert.deepEqual(lotsSurs(null), []); assert.deepEqual(lotsSurs([{}, 12, "L" + "9".repeat(80)]), ["L" + "9".repeat(29)]);
  assert.deepEqual(joindreLots(["L1"], ["l1", "L2"]), ["L1", "L2"]);
});
test("formes vues sur de vraies bouteilles : jamais une année fausse", () => {
  // lot, millésime écrit, ce que l'appli aurait proposé sans lui
  for (const [l, y, r] of [["L7418", 2018, "2018"], ["L0118", 2018, null], ["lgn22", 2022, "2022"], ["L03.2021", 2021, "2021"], ["L2025", 2025, "2025"], ["L.6011", 2011, null], ["L1821EC", 2021, "2021"], ["L06.04.18", 2016, null], ["L26/197", 2025, "m2026"], ["L.16", 2022, null], ["376402", 2024, null], ["LPG1031102", 2021, null], ["L1765W1", 2014, null], ["022091", 2018, null], ["404022", 2021, null], ["RN01", 2018, null], ["L.AN19", 2019, "2019"], ["SCH0724", 2024, "2024"], ["DUS1710", 0, null], ["L752417110 15:32", 0, null], ["L.08-21", 0, "2021"], ["18-3", 0, null], ["L3324400", 0, null]]) {
    const x = a(l); assert.equal(x, r, l); if (x && y) assert.ok(x[0] === "m" ? +x.slice(1) >= y : +x === y, l + " contredit l'étiquette");
  }
});
test("seulement quand l'année manque", () => {
  assert.equal(a("L7418", { y: 2016 }), null); assert.equal(a("L7418", { tz: 1 }), null); assert.equal(a("L7418", { zb: { g: "b", t: "blonde" } }), null); assert.equal(a([]), null);
  assert.equal(a("L2029"), null, "jamais dans le futur"); assert.equal(a("L2025", {}, [], 2020), null, "une médaille prouve qu'elle est plus vieille"); assert.equal(a(["L7418", "L2025"]), null, "deux lots en désaccord"); assert.equal(a(["L7418", "RN01"]), "2018");
});
test("les habitudes du même producteur tranchent, ou font taire", () => {
  const P = { vg: { nom: "Domaine Fictif" } }, V = (nl, y, nom = "Domaine fictif") => ({ id: "v" + nl + y, y, nl: [nl], vg: { nom } });
  assert.equal(a("L0118", P, [V("L0219", 2019)]), "2018"); assert.equal(a("L0118", P, [V("L0219", 2019, "Une autre maison")]), null);
  assert.equal(a("L7418", P, [V("L8019", 2015)]), null, "chez lui la règle est fausse"); assert.equal(anneePossible(v("L0118", P), [V("L0219", 2019)], 0, AN).chez, 1);
  assert.equal(a("L7418", {}, [V("L8019", 2015, "")]), "2018", "sans producteur, rien à comparer"); assert.ok(lectures("L0118", AN).length > 1);
});
test("la fiche garde ses lots, l'import n'en remplace aucun", async () => {
  const { propre, completer, lire } = await import("../js/donnees.js"), p = x => propre("vins", "a", { n: "Vin", u: 5, ...x });
  assert.deepEqual(p({ nl: ["L1", "l 1"] }).nl, ["L1"]); assert.ok(!("nl" in p({ nl: [] }))); assert.ok(JSON.stringify(p({ nl: ["L1"] })) > JSON.stringify(p({})), "l'emporte sur une ancienne version");
  const etat = nl => ({ vins: { a: p({ nl }) }, bts: {}, cas: {}, reg: {} }), brut = { app: "ma-cave", v: 1, complement: 1, vins: { a: { id: "a", u: 1, n: "Vin", nl: ["L2"] } } };
  assert.deepEqual(completer(etat(), brut)[0][1].nl, ["L2"]); assert.equal(completer(etat(["L9"]), brut).length, 0);
});
test("l'aide s'affiche, et son volet demandé est ouvert", async () => {
  const { page, INFOS } = await import("../js/aide.js"), h = page({ retour: () => "", tuile: i => { assert.ok(i); return ""; }, ouvert: "lot" });
  assert.match(h, /id="aide-lot" open/); assert.equal((h.match(/<details/g)).length, INFOS.length); assert.doesNotMatch(h, /undefined/);
});
