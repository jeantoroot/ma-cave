import test from "node:test"; import assert from "node:assert/strict";
import { saison, anneeFetee } from "../js/saison.js";
const j = (a, m, d) => new Date(a, m - 1, d, 12);

test("Noël jusqu'au 26 décembre, puis le Nouvel An jusqu'au 15 janvier", () => {
  for (const [d, s] of [[j(2026, 11, 30), ""], [j(2026, 12, 1), "noel"], [j(2026, 12, 26), "noel"], [j(2026, 12, 27), "nouvelan"], [j(2027, 1, 2), "nouvelan"], [j(2027, 1, 15), "nouvelan"], [j(2027, 1, 16), ""]]) assert.equal(saison(d), s);
});
test("l'année affichée est celle qui arrive, puis celle qui commence", () => {
  assert.equal(anneeFetee(j(2026, 12, 31)), 2027); assert.equal(anneeFetee(j(2027, 1, 2)), 2027);
});
