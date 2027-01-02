import { test } from "node:test"; import assert from "node:assert/strict";
import { boissonSure, devine, limite, amertume, reconnue, dateLimite, genre, completerBoisson, apports } from "../js/boissons.js"; import { questions, accepter } from "../js/doutes.js"; import { lire, creerCave, csv } from "../js/donnees.js"; import { envies, suggerer } from "../js/rangement.js"; import { lireProduit } from "../js/codes.js"; import { decider } from "../js/serie.js";
const vins = { v: { id: "v", u: 1, n: "Domaine Fictif", y: 2020, c: "R", f: 2022, t: 2030 }, c: { id: "c", u: 1, n: "Cidre Inventé", c: "B", f: 2020, t: 2021, zb: { g: "a", t: "cidre", p: "2027-02" } }, b: { id: "b", u: 1, n: "Bière Fictive Triple", cl: 33, zb: { g: "b", t: "triple", i: 30 }, tk: { deg: "8" } } }, bts = Object.fromEntries(["v", "c", "b"].map(k => [k + 1, { id: k + 1, u: 1, w: k }]));
test("trois rayons : les vins restent entre eux", () => {
  const C = creerCave(lire({ app: "ma-cave", v: 1, vins, bts })); assert.deepEqual(C.vins().map(w => w.id), ["v"]); assert.equal(C.fiches().length, 3); assert.deepEqual(C.fiches("b").map(w => w.id), ["b"]); assert.equal(C.enCave().length, 3);
  const c = C.vin("c"); assert.equal(c.c, ""); assert.equal(c.t, 0); assert.equal(genre(C.vin("v")), ""); assert.ok(!("zb" in C.vin("v"))); assert.ok(Object.keys(c).indexOf("zb") === 2); assert.ok(csv(C).includes("Autre boisson"));
});
test("types et styles devinés d'après les mots écrits", () => {
  for (const [g, x, t] of [["a", "Cidre fermier brut", "cidre"], ["a", "Hypocras médiéval", "hypocras"], ["a", "Pineau des Charentes, cognac", "mistelle"], ["s", "Eau-de-vie de poire", "eau"], ["s", "Liqueur de whisky", "liqueur"], ["s", "Rhum vieux, fût de cognac", "rhum"], ["s", "Glen Fictif Single Malt 12 ans", "whisky"], ["a", "Moretum", "fruits"], ["a", "Poiré", "poire"], ["a", "Jus sans alcool", "sansalcool"], ["a", "Machin", "autre"], ["b", "Abbaye Triple", "triple"], ["b", "New England IPA", "neipa"], ["b", "Blonde d'abbaye", "blonde"], ["b", "Bière de Noël", "noel"], ["b", "Gueuze", "acide"]]) assert.equal(devine(g, x), t, x);
  assert.equal(reconnue("vin", "Cidre"), null); assert.equal(boissonSure({ g: "z" }), null); assert.deepEqual(boissonSure({ g: "a", t: "x", p: "2027-13", i: 9 }), { g: "a", t: "autre" }); assert.equal(dateLimite("2027-05-00"), "2027-05"); assert.equal(dateLimite("mai"), "");
});
test("date limite, amertume, rangement", () => {
  const t = new Date(2027, 0, 2).getTime(), L = p => limite({ zb: { g: "b", p } }, t).e; assert.equal(L("2026-12"), "passe"); assert.equal(L("2027-01"), "bientot"); assert.equal(L("2027-01-01"), "passe"); assert.equal(L("2028-01"), "loin"); assert.equal(L(), "");
  assert.equal(amertume({ zb: { g: "b", t: "ipa" } }).n, 3); assert.equal(amertume({ zb: { g: "b", t: "ipa", i: 10 } }).n, 1); assert.equal(amertume({ zb: { g: "a", t: "cidre" } }), null);
  assert.deepEqual(envies({ zb: { g: "b", t: "ipa" }, h: [] }), ["autres"]); assert.equal(suggerer({ id: "b", zb: { g: "b", t: "ipa" }, h: [], r: "" }, [{ id: "r", rows: 2, cols: 2, th: ["rouge", "autres"] }], {}).k, "r:0:1");
});
test("code-barres d'une bière ou d'un cidre", () => {
  const P = (n, ...c) => lireProduit({ product: { product_name: n, categories_tags: c } }); assert.deepEqual(P("Brasserie Fictive Triple", "en:beverages", "en:alcoholic-beverages", "en:beers").zb, { g: "b", t: "triple" }); assert.equal(P("Cidre Inventé", "en:alcoholic-beverages", "en:ciders").zb.g, "a"); assert.ok(!P("Château Fictif", "en:alcoholic-beverages", "en:wines").zb); assert.equal(P("Yaourt machin", "en:yogurts").e, "autre");
});
test("une bière n'est jamais prise pour un vin du même nom", () => { const E = lire({ app: "ma-cave", v: 1, vins: { v: { id: "v", u: 1, n: "Saint Fictif Blonde" } } }); const V = Object.values(E.vins), l = { n: "Saint Fictif Blonde", y: 0, c: "", tk: {}, vg: {} }; assert.equal(decider(l, [], V, () => 1).w, "v"); assert.equal(decider({ ...l, zb: { g: "b", t: "blonde" } }, [], V, () => 1).w, ""); });
test("spiritueux : âge, ouverture, reclassement des anciennes liqueurs", () => {
  assert.deepEqual(boissonSure({ g: "s", t: "whisky", a: 12, i: 30 }), { g: "s", t: "whisky", a: 12 }); assert.deepEqual(boissonSure({ g: "b", t: "ipa", a: 12 }), { g: "b", t: "ipa" }); assert.equal(boissonSure({ g: "constructor" }), null);
  const E = lire({ app: "ma-cave", v: 1, vins: { x: { id: "x", u: 1, n: "Rhum Fictif", zb: { g: "a", t: "liqueur" } }, y: { id: "y", u: 1, n: "Douceur Inventée", zb: { g: "a", t: "liqueur" } } }, bts: { z: { id: "z", u: 1, w: "x", xo: 1700000000000 } } });
  assert.deepEqual(E.vins.x.zb, { g: "s", t: "rhum" }); assert.deepEqual(E.vins.y.zb, { g: "s", t: "liqueur" }); assert.equal(E.bts.z.xo, 1700000000000); const C = creerCave(E); assert.equal(C.enCave("x").length, 1); assert.equal(C.vins().length, 0); assert.ok(csv(C).includes("Spiritueux"));
  assert.equal(reconnue("spiritueux", "Truc").g, "s"); assert.equal(reconnue("autre", "Liqueur de poire").g, "s"); assert.equal(reconnue("autre", "Cidre vieilli en fût de whisky").g, "a"); assert.equal(reconnue("autre", "Poiré fermier").g, "a");
  const P = (n, ...c) => lireProduit({ product: { product_name: n, categories_tags: c } }); assert.deepEqual(P("Glen Fictif Single Malt", "en:alcoholic-beverages", "en:whiskies").zb, { g: "s", t: "whisky" });
});
test("une étiquette lue remplit ce qui manque, jamais ce qui est noté", () => {
  const w = { n: "Bière Fictive", r: "", cl: 33, tk: { deg: "6" }, vg: {}, zb: { g: "b", t: "autre", cs: 1 } }, l = { zb: { g: "b", t: "triple", i: 30, ar: "agrumes, miel" }, cl: 75, tk: { deg: "8,5" }, vg: { nom: "Brasserie Fictive" }, r: "Nord" }, n = completerBoisson(w, l);
  assert.deepEqual([n.zb.t, n.zb.i, n.zb.ar, n.cl, n.tk.deg, n.vg.nom, n.r, "cs" in n.zb], ["triple", 30, "agrumes, miel", 75, "6", "Brasserie Fictive", "Nord", false]); assert.deepEqual(apports(w, n), ["style", "contenance", "amertume", "arômes", "brasserie", "origine"]);
  assert.equal(completerBoisson({ ...w, zb: { g: "b", t: "ipa" } }, l).cl, 33); assert.equal(completerBoisson({ ...w, zb: { g: "b", t: "ipa" } }, l).zb.t, "ipa"); assert.equal(completerBoisson(w, { ...l, zb: { ...l.zb, cs: 1 }, cl: 33 }).zb.cs, 1);
  assert.deepEqual(boissonSure({ g: "b", t: "ipa", m: 3, ar: "  pin \n résine ", cs: 1 }), { g: "b", t: "ipa", m: 3, ar: "pin résine", cs: 1 }); assert.deepEqual(amertume({ zb: { g: "b", t: "blonde", m: 3 } }), { n: 3, l: "Marquée", i: 0, lu: true });
});
test("le dos contredit la fiche : une question, puis la correction", () => {
  const w = { cl: 33, tk: { deg: "6" }, zb: { g: "b", t: "blonde" } }, Q = questions(w, { deg: "8,5", cl: "75 cl", zt: "Triple" }, { t: "Le dos" }); assert.deepEqual(Q.map(q => q.k), ["deg", "cl", "zt"]);
  let n = { ...w, qs: Q }; for (const q of Q) n = accepter(n, q); assert.deepEqual([n.tk.deg, n.cl, n.zb.t, n.qs.length], ["8,5", 75, "triple", 0]);
  assert.equal(questions({ ...w, zb: { g: "b", t: "triple" } }, { zt: "Blonde", cl: "33 cl" }, {}).length, 0);
  const E = lire({ app: "ma-cave", v: 1, vins: { b: { id: "b", u: 1, n: "B", ...w, qs: [...Q, { k: "cep", v: "x" }] } } }); assert.deepEqual(E.vins.b.qs.map(q => q.k), ["deg", "cl", "zt"]);
});
