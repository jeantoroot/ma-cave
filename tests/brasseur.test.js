import { test } from "node:test"; import assert from "node:assert/strict";
import { parleBoisson, tri, prouver, poserWeb, manque, pagesBoisson } from "../js/brasseur.js"; import { boissonSure, completerBoisson } from "../js/boissons.js"; import { completerDevant } from "../js/serie.js";
const w = { id: "b", n: "La Gorille Blonde", r: "", cl: 33, tk: {}, vg: {}, zb: { g: "b", t: "blonde", cs: 1 } }, P = (t, u, c) => ({ t, u, c });
const site = P("La Gorille Blonde", "https://www.brasserie-gorille.fr/blonde", "Notre blonde titre 6,5 % vol. Amertume : 22 IBU. Arômes de miel et de céréales. Brasserie du Gorille, Bretagne."), shop = P("Gorille Blonde 33 cl", "https://boutique.exemple/gorille-blonde", "Alcool 7 % vol. Blonde.");
test("la bonne boisson, pas une autre de la même brasserie", () => {
  assert.ok(parleBoisson(w, site)); assert.ok(!parleBoisson(w, P("La Gorille Triple", "https://x.fr/", "Notre triple et notre blonde"))); assert.ok(!parleBoisson(w, P("La Girafe Blonde", "https://x.fr/", ""))); assert.ok(!parleBoisson({ ...w, n: "Blonde" }, site)); assert.deepEqual(tri(w, [shop, site]), [site, shop]);
});
test("seulement ce qui est écrit, le brasseur d'abord", () => {
  const D = [{ page: 2, type: "blonde", degre: "7", ibu: "", aromes: "", producteur: "", origine: "" }, { page: 1, type: "blonde", degre: "6.5", ibu: "22", aromes: "miel, banane", producteur: "Brasserie du Gorille", origine: "Bretagne" }], r = prouver(w, [site, shop], D); assert.equal(r.tk.deg, "6,5"); assert.equal(r.zb.i, 22); assert.equal(r.zb.ar, "miel"); assert.equal(r.r, "Bretagne");
  assert.deepEqual(prouver(w, [shop], [{ page: 1, type: "", degre: "33", ibu: "7", aromes: "", producteur: "Brasserie Inventée", origine: "" }]).tk, {});
  const n = poserWeb(w, r, 5); assert.equal(n.tk.deg, "6,5"); assert.equal(n.cl, 33); assert.equal(n.zb.cs, 1); assert.deepEqual(n.zb.wb.s, [{ t: site.t, u: site.u }]); assert.ok(!n.zb.wb.v.t); assert.ok(!manque(n)); assert.deepEqual(boissonSure(n.zb), n.zb);
  assert.equal(poserWeb({ ...w, tk: { deg: "8" } }, r).tk.deg, "8");
  // L'étiquette lue ensuite corrige le web, jamais ce qu'il a noté.
  const d = completerBoisson(n, { zb: { g: "b", t: "triple", i: 30 }, tk: { deg: "8,5" }, vg: { nom: "Zéphyr" }, r: "Nord" }); assert.equal(d.tk.deg, "8,5"); assert.equal(d.zb.i, 30); assert.equal(d.zb.t, "blonde"); assert.equal(d.vg.nom, "Zéphyr"); assert.equal(d.r, "Nord"); assert.equal(completerBoisson({ ...n, tk: { deg: "9" } }, { tk: { deg: "8,5" } }).tk.deg, "9");
});
test("rien trouvé : la date reste, et une adresse douteuse est refusée", () => { const n = poserWeb(w, prouver(w, [], []), 9); assert.equal(n.zb.wb.d, 9); assert.deepEqual(n.zb.wb.s, []); assert.deepEqual(boissonSure({ ...w.zb, wb: { d: 1, s: [{ u: "javascript:1" }] } }).wb.s, []); });
test("une seule recherche, puis les pages gardées", async () => { let v, n = 0; const o = { mem: { lire: async () => v, ecrire: async x => { v = x; } }, demander: async (c, x) => (n++, assert.match(x.q, /^La Gorille Blonde Brasserie Zéphyr bière brasserie/), [site]) }, b = { ...w, vg: { nom: "Brasserie Zéphyr" } }; await pagesBoisson({}, b, o); await pagesBoisson({}, b, o); assert.equal(n, 1); await pagesBoisson({}, { ...b, zb: { ...b.zb }, vg: { nom: "Brasserie Zéphyr du Nord" } }, { ...o, demander: async () => (n++, []) }); assert.equal(n, 2); });
test("un spiritueux : le même âge, et jusqu'à 90 % vol", () => {
  const s = { id: "s", n: "Glen Exemple", r: "", tk: {}, vg: {}, zb: { g: "s", t: "whisky", a: 12 } }, T = (t, c = "") => P(t, "https://x.fr/p", c);
  assert.ok(parleBoisson(s, T("Glen Exemple 12 ans"))); assert.ok(!parleBoisson(s, T("Glen Exemple 18 ans"))); assert.ok(!parleBoisson(s, T("Glen Exemple"))); assert.ok(parleBoisson(s, T("Glen Exemple", "Ce whisky de 12 ans titre 43 %")));
  const n = { ...s, zb: { g: "s", t: "whisky" } }; assert.ok(parleBoisson(n, T("Glen Exemple"))); assert.ok(!parleBoisson(n, T("Glen Exemple 12 years old"))); assert.ok(parleBoisson({ ...n, n: "Glen Exemple 16" }, T("Glen Exemple 16 ans"))); assert.ok(parleBoisson({ ...n, n: "Gin Exemple 47", zb: { g: "s", t: "gin" } }, T("Gin Exemple 47")));
  assert.equal(prouver(s, [T("Glen Exemple 12 ans", "Alcool 80 % vol")], [{ page: 1, degre: "80" }]).tk.deg, "80");
  const q = poserWeb(s, prouver(s, [T("Glen Exemple 12 ans", "43 % vol")], [{ page: 1, degre: "43" }]), 5); assert.equal(q.zb.a, 12); assert.equal(q.tk.deg, "43"); assert.ok(q.zb.wb);
});
test("l'étiquette revue dans l'inventaire corrige aussi le web ; une origine absente se cherche", () => {
  const n = { ...w, tk: { deg: "6,5" }, vg: { nom: "Gorille" }, r: "Bretagne", zb: { ...w.zb, i: 22, ar: "miel", wb: { d: 5, v: { deg: "6,5", vn: "Gorille", r: "Bretagne" }, s: [] } } }, l = { n: "La Gorille Blonde", r: "Nord", tk: { deg: "8" }, vg: { nom: "Zéphyr" }, zb: { g: "b", t: "blonde" } };
  const a = completerDevant(n, l); assert.equal(a.tk.deg, "8"); assert.equal(a.vg.nom, "Zéphyr"); assert.equal(a.r, "Nord"); assert.equal(completerDevant({ ...n, tk: { deg: "7" } }, l).tk.deg, "7"); assert.ok(!manque(n)); assert.ok(manque({ ...n, r: "" }));
});
test("6 % s'écrit aussi 6,0 %, mais pas 60 %", () => {
  const lit = (c, degre) => prouver(w, [P("La Gorille Blonde", "https://x.fr/", c)], [{ page: 1, degre }]).tk.deg;
  assert.equal(lit("Alcool 6,0 % vol", "6.0"), "6"); assert.equal(lit("Alcool 6.00% vol", "6"), "6"); assert.equal(lit("Alcool 6,50 % vol", "6,5"), "6,5"); assert.equal(lit("60 % d'orge", "6"), undefined); assert.equal(lit("Alcool 6,5 % vol", "6"), undefined);
});
test("l'amertume de l'étiquette, même en mots, passe avant l'IBU du web", () => {
  const r = prouver(w, [site], [{ page: 1, ibu: "22" }]); assert.equal(poserWeb({ ...w, zb: { ...w.zb, m: 1 } }, r).zb.i, undefined);
  const d = completerBoisson(poserWeb(w, r), { zb: { g: "b", t: "blonde", m: 3 } }); assert.equal(d.zb.i, undefined); assert.equal(d.zb.m, 3); assert.equal(completerBoisson({ ...w, zb: { ...w.zb, i: 22 } }, { zb: { g: "b", m: 3 } }).zb.i, 22);
});
test("fiche modifiée pendant la recherche : les pages de l'ancienne ne servent plus", () => {
  const s = a => ({ id: "s", n: "Glen Exemple", r: "", tk: {}, vg: {}, zb: { g: "s", t: "whisky", a } }), L = [P("Glen Exemple 12 ans", "https://x.fr/p", "43 % vol")], D = [{ page: 1, degre: "43" }]; assert.equal(prouver(s(12), L, D).tk.deg, "43"); assert.equal(prouver(s(18), L, D).tk.deg, undefined);
});
