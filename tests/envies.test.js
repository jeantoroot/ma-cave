import test from "node:test"; import assert from "node:assert/strict";
import { creerCave, vide, propre, autreMillesime } from "../js/donnees.js";
import { aAcheter, acheter, comparer, envies, estEnvie, prixDuFormat } from "../js/envies.js";
const fiche = (o = {}) => ({ id: "e", n: "Domaine Essai Chinon", y: 2022, c: "R", cl: 75, sh: { d: 1e12, v: 12, m: "Carrefour" }, ...o });
const cave = (...L) => { const C = creerCave(vide()); C.poser(L); return C; };
const poser = (C, r, q = 1) => C.poser([...r.L, ...Array.from({ length: q }, (_, i) => ["bts", { id: "n" + i, w: r.id, k: "", s: null }])]);

test("une envie est gardée, mais ne compte pas dans la cave", () => {
  const C = cave(["vins", fiche()]), w = C.vin("e");
  assert.deepEqual(w.sh, { d: 1e12, v: 12, m: "Carrefour" }); assert.ok(estEnvie(C, w)); assert.equal(C.fiches().length, 0); assert.equal(C.vins().length, 0); assert.equal(envies(C).length, 1);
});
test("à date égale, la fiche qui a l'envie l'emporte sur celle d'une ancienne version", () => {
  const a = propre("vins", "e", fiche({ u: 5 })), { sh, ...b } = a; assert.ok(JSON.stringify(a) > JSON.stringify(b));
  const z = propre("vins", "e", fiche({ u: 5, zb: { g: "b", t: "ipa" } })), { sh: _, ...y } = z; assert.ok(JSON.stringify(z) > JSON.stringify(y));
});
test("une seule liste, deux catégories, filtrée par univers", () => {
  const C = cave(["vins", fiche()], ["vins", fiche({ id: "b", zb: { g: "b", t: "ipa" } })], ["vins", fiche({ id: "r", sh: null, rp: 1 })], ["bts", { id: "x", w: "r", s: null }]), L = aAcheter(C);
  assert.deepEqual(L.envies.map(w => w.id).sort(), ["b", "e"]); assert.deepEqual(L.reprendre.map(w => w.id), ["r"]); assert.deepEqual(aAcheter(C, "b").envies.map(w => w.id), ["b"]); assert.equal(aAcheter(C, "b").reprendre.length, 0);
});
test("acheter une envie : même fiche, photo et infos gardées, prix et magasin notés", () => {
  const C = cave(["vins", fiche({ ph: "data:image/png;base64,AAAA", f: 2025, t: 2030, fe: "web", px: { v: 15, d: 2, s: "x", u: "https://m.fr/a", y: 2022 } })]), u = poser(C, acheter(C, C.vin("e"), { b: 11.5, autreMillesime }), 2), w = C.vin("e");
  assert.equal(C.enCave("e").length, 2); assert.equal(w.b, 11.5); assert.equal(w.h.at(-1).s, "Carrefour"); assert.deepEqual(w.pr, { q: "a", v: "Carrefour" }); assert.ok(w.ph); assert.equal(w.t, 2030); assert.equal(w.px.v, 15); assert.equal(envies(C).length, 0);
  u(); assert.equal(C.enCave().length, 0); assert.ok(estEnvie(C, C.vin("e")));
});
test("achetée dans une autre année : la période et le prix de l'ancienne année s'en vont", () => {
  const C = cave(["vins", fiche({ f: 2025, t: 2030, fe: "web", px: { v: 15, d: 2, s: "x", u: "https://m.fr/a", y: 2022 } })]), r = acheter(C, C.vin("e"), { y: 2023, b: 12, autreMillesime }); poser(C, r); const w = C.vin("e");
  assert.ok(r.autre); assert.equal(w.y, 2023); assert.equal(w.t, 0); assert.equal(w.px, null); assert.equal(w.b, 12);
});
test("achetée dans une autre année : un prix en ligne gardé dans les relevés s'en va aussi, pas ses propres prix", () => {
  const C = cave(["vins", fiche({ h: [{ d: 1, v: 9, s: "moi" }, { d: 2, v: 15, s: "x", u: "https://m.fr/a" }] })]); poser(C, acheter(C, C.vin("e"), { y: 2023, b: 12, autreMillesime })); assert.deepEqual(C.vin("e").h.map(p => p.v), [9, 12]);
});
test("le lot de la bouteille vue en magasin ne suit pas celle qui est achetée", () => {
  let C = cave(["vins", fiche({ nl: ["L22145"] })]); assert.deepEqual(C.vin("e").nl, ["L22145"]); poser(C, acheter(C, C.vin("e"), { autreMillesime })); assert.equal(C.vin("e").nl, undefined);
  C = cave(["vins", fiche({ nl: ["L22145"] })]); poser(C, acheter(C, C.vin("e"), { nl: ["L23001"], autreMillesime })); assert.deepEqual(C.vin("e").nl, ["L23001"]);
});
test("reprendre un vin : même année sur sa fiche, autre année sur une nouvelle", () => {
  const L = () => cave(["vins", fiche({ id: "r", sh: null, rp: 1, no: "à moi", h: [{ d: 5, v: 9, s: "" }] })], ["bts", { id: "x", w: "r", s: { d: 1 } }]);
  let C = L(); poser(C, acheter(C, C.vin("r"), { b: 10, id: "z", autreMillesime })); assert.equal(C.enCave("r").length, 1); assert.equal(C.vin("r").rp, undefined); assert.deepEqual(C.vin("r").h.map(p => p.v), [9, 10]);
  C = L(); poser(C, acheter(C, C.vin("r"), { y: 2024, id: "z", autreMillesime })); assert.equal(C.vin("z").y, 2024); assert.equal(C.vin("z").no, undefined); assert.deepEqual(C.vin("z").h, []); assert.equal(C.enCave("z").length, 1); assert.equal(C.vin("r").y, 2022); assert.equal(C.vin("r").rp, undefined);
});
test("le prix du magasin face au prix en ligne", () => {
  const w = (v, l, y = 2022) => fiche({ sh: { d: 1, v }, px: { v: l, d: 1, u: "https://m.fr", y } });
  assert.equal(comparer(w(10, 15)).e, "bas"); assert.equal(comparer(w(15.9, 15)).e, "juste"); assert.equal(comparer(w(19, 15)).e, "haut"); assert.equal(comparer(w(30, 15)).e, "loin"); assert.equal(comparer(w(30, 15)).pc, 100);
  assert.equal(comparer(w(10, 15, 2019)).an, 2019); assert.ok(comparer(w(10, 15, 0)).flou); assert.equal(comparer(fiche()), null); assert.equal(comparer(fiche({ sh: { d: 1 }, px: { v: 3, u: "https://m.fr" } })), null);
});
test("bière et spiritueux : une seule bouteille, de la bonne contenance", () => {
  const b = { cl: 33 }, ok = (c, t = "", w = b) => prixDuFormat(w, c, { t, c });
  assert.ok(ok("2,95 € la bouteille")); assert.ok(ok("Bouteille 33cl 2,95 €")); assert.ok(!ok("Bouteille 75 cl 6,90 €")); assert.ok(!ok("2,95 €", "Bière Essai 75cl")); assert.ok(!ok("Pack de 6 : 14 €")); assert.ok(!ok("14,50 €", "Essai 6 x 33 cl")); assert.ok(!ok("8,94 € / litre")); assert.ok(!ok("$3.50"));
  assert.ok(ok("Whisky 0,7 L à 42 €", "", { cl: 70 })); assert.ok(ok("70 cl, 40 % vol. 42 €", "", { cl: 70 })); assert.ok(!ok("Miniature 5 cl : 6 €", "", { cl: 70 })); assert.ok(!ok("Coffret 42 €", "", { cl: 70 }));
});
