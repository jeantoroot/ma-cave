import test from "node:test"; import assert from "node:assert/strict";
import { primesDans, sourceSure, joindre, court, aPrimer } from "../js/primes.js";
const H = "https://www.hachette-vins.com/guide-vins/les-vins/", B = "https://www.concours-de-bordeaux.com/";
const haut = { n: "Château Test Hautbois", y: 2012, c: "R" }, page = (t, u, c) => [{ t, u, c }];
test("médaille prouvée : vin, millésime et couleur", () => {
  const L = page("Château Test Hautbois", B + "58013-vin-bordeaux-rouge-chateau-test-hautbois-2012", "Concours de Bordeaux 2013. Médaille : Argent. Millésime 2012");
  assert.deepEqual(primesDans(haut, L), [{ d: "Médaille d'argent", s: "Concours de Bordeaux 2013", u: L[0].u }]); assert.equal(court(primesDans(haut, L)[0]), "Argent, Concours de Bordeaux 2013");
  assert.equal(primesDans({ ...haut, y: 2013 }, L).length, 0); assert.equal(primesDans({ ...haut, y: 0 }, L).length, 0); assert.equal(primesDans({ ...haut, c: "P" }, L).length, 0); assert.equal(primesDans({ ...haut, n: "Château Test Hautbois Prestige" }, L).length, 0);
});
test("la légende du guide n'est pas une note", () => {
  const w = { n: "Domaine Essai Grives", y: 2025, c: "D" }, t = "Domaine Essai Grives 2025 - IGP Côtes de Gascogne - Vin blanc", leg = "1 étoile = vin très réussi 2 étoiles = vin remarquable. ";
  assert.equal(primesDans(w, page(t, H + "x-2025/1/", leg)).length, 0);
  assert.deepEqual(primesDans(w, page(t, H + "x-2025/1/", leg + "Le vin a obtenu la note de 2 étoiles. Ce vin a été noté dans l'édition 2027 du Guide Hachette Vins."))[0], { d: "2 étoiles", s: "Guide Hachette 2027", u: H + "x-2025/1/" });
  assert.equal(primesDans(w, page("Domaine Essai Grives Cuvée du Maître 2025 - Vin blanc", H + "y/", "a obtenu la note de 1 étoile")).length, 0);
});
test("seulement les sites connus, et une seule médaille possible", () => {
  const w = haut, ok = "gold medal"; assert.equal(primesDans(w, page("Château Test Hautbois 2012", "https://boutique.exemple/x", ok)).length, 0); assert.equal(sourceSure("https://hachette-vins.com.mechant.fr/"), null); assert.equal(sourceSure("http://www.hachette-vins.com/"), null);
  const u = "https://results.concoursmondial.com/en/results/2014/1-chateau-test-hautbois-2012"; assert.equal(primesDans(w, page("Château Test Hautbois 2012 • Concours Mondial de Bruxelles", u, ok))[0].s, "Concours Mondial de Bruxelles 2014"); assert.equal(primesDans(w, page("Château Test Hautbois 2012 • Concours Mondial de Bruxelles", u, "Gold medal, Silver medal")).length, 0);
});
test("jamais de doublon, une recherche par an", () => { const p = { d: "1 étoile", s: "Guide", u: "https://a.fr" }; assert.equal(joindre([p], [p]).length, 1); assert.ok(aPrimer(haut)); assert.ok(!aPrimer({ ...haut, od: Date.now() })); assert.ok(!aPrimer({ ...haut, y: 0 })); });
test("macarons : couleur et concours lisibles, pas une année d'avant le vin", async () => {
  const { macarons } = await import("../js/primes.js"), m = (concours, couleur, annee, p = {}) => ({ concours, couleur, annee, photo: 1, cadre: [1, 2, 300, 400], ...p });
  assert.deepEqual(macarons([m("Concours Fictif de Paris 2021", "or", 2021)], 2020), [{ d: "Médaille d'or", s: "Concours Fictif de Paris 2021", v: 1, b: [1, 2, 300, 400] }]);
  assert.equal(macarons([m("", "or", 2021), m("Concours Fictif", "autre", 2021), m("Exposition Fictive", "or", 1900), m("Concours Fictif", "argent", 2015)], 2020).length, 0);
  assert.equal(joindre([{ d: "Médaille d'or", s: "Concours Fictif 2021", u: "https://a.fr" }], [{ d: "Médaille d'or", s: "Concours Fictif de Paris 2021", im: "x" }]).length, 1);
  assert.equal(joindre([{ d: "Médaille d'or", s: "Concours Fictif 2021", u: "" }], [{ d: "Médaille d'argent", s: "Autre Concours 2022", u: "" }]).length, 2);
});
