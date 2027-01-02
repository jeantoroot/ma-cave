import test from "node:test"; import assert from "node:assert/strict"; import { contourValable, enveloppe } from "../js/photo.js";
test("contour tordu : le rectangle qui l'entoure, sinon rien", () => {
  const T = [[180, 280], [500, 100], [820, 280], [820, 760], [500, 990], [180, 760]]; assert.equal(contourValable(T, 1000, 1000), false); const R = enveloppe(T, 1000, 1000); assert.deepEqual(R[0], [180, 100]); assert.deepEqual(R[3], [820, 990]); assert.ok(contourValable(R, 1000, 1000));
  assert.equal(enveloppe(null, 10, 10), null); assert.equal(enveloppe(T.slice(1), 1000, 1000), null); assert.equal(enveloppe(T.map(([x, y]) => [x / 20, y / 20]), 1000, 1000), null);
});
