import { test } from "node:test"; import assert from "node:assert/strict";
import { parleDe, prixDeBouteille, nettoyer } from "../js/memevin.js";
const p = (t, u = "https://marchand.exemple/x") => ({ t, u, c: "" });
test("une page n'est retenue que si elle nomme le domaine et la cuvée", () => {
  const w = { n: "Les Hauts Prés Cabernet d'Anjou", c: "P" };
  assert.equal(parleDe(w, p("Promo haut-parleurs Tonnerre")), false);
  assert.equal(parleDe(w, p("Cabernet d'Anjou Domaine Voisin 2024")), false);
  assert.equal(parleDe(w, p("Rosé 2024", "https://marchand.exemple/les-hauts-pres-cabernet-d-anjou")), true);
  assert.equal(parleDe({ n: "Lune Primitivo", c: "R" }, p("Primitivo Soleil 2022")), false);
});
test("une autre appellation, une autre cuvée ou une autre couleur est un autre vin", () => {
  const w = { n: "Jean Untel Brouilly", c: "R", tk: { app: "Brouilly" } };
  assert.equal(parleDe(w, p("Fleurie, Jean Untel")), false); assert.equal(parleDe(w, p("Brouilly 2022, Domaine Jean Untel")), true);
  assert.equal(parleDe(w, p("Jean Untel Brouilly Réserve")), false); assert.equal(parleDe(w, p("Jean Untel Brouilly rosé")), false);
  assert.equal(parleDe({ n: "Château Paul Blanc", c: "R" }, p("Château Paul Blanc 2020")), true);
});
test("un prix doit être en euros, pour une seule bouteille", () => {
  const w = { cl: 75 }, e = { c: "Prix en euros" }; assert.ok(prixDeBouteille(w, "Prix : 12,50 €")); assert.ok(prixDeBouteille(w, "Prix 12,50", e));
  for (const c of ["$16.96 la bouteille", "Carton de 6 bouteilles 60 €", "Visite et dégustation 8 € par personne", "Magnum 30 €"]) assert.equal(prixDeBouteille(w, c), false, c);
  assert.equal(prixDeBouteille(w, "Prix 12,50"), false);
});
test("le nettoyage retire le faux prix et lui seul, une seule fois", () => {
  const w = { n: "Lune Primitivo", c: "R", h: [{ d: 1, v: 9 }], px: { v: 10, s: "Soleil rouge", u: "https://a.exemple/soleil" }, pd: 5, fe: "moi", f: 2025, t: 2030, tk: {} }, n = nettoyer(w);
  assert.equal(n.px, null); assert.equal(n.pd, 0); assert.deepEqual([n.h, n.f, n.t, n.fe], [w.h, 2025, 2030, "moi"]); assert.equal(nettoyer(n), null);
  assert.equal(nettoyer({ ...w, px: { v: 10, s: "Lune Primitivo 2020", u: "https://a.exemple/" } }), null);
});
test("une apogée prise ailleurs est effacée, pas celle d'une fiche préparée à la main", () => {
  const w = { n: "Lune Primitivo", c: "R", fe: "web", f: 2025, t: 2030, fx: "« à boire avant 2030 »", fs: [p("Soleil rouge")], fw: 9 };
  assert.equal(nettoyer(w).t, 0); assert.equal(nettoyer({ ...w, fx: "Selon un guide.", fw: 0 }), null); assert.equal(nettoyer({ ...w, fs: [p("Lune Primitivo")] }), null);
});
