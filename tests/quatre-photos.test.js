import test from "node:test";
import assert from "node:assert/strict";
import { VUES, placeLibre } from "../js/donnees.js";

test("une photo de plus prend la première place libre, quatre au plus", () => {
  assert.deepEqual(Object.values(VUES), ["to", "tr", "tq"]);
  assert.equal(placeLibre({}), 2);
  assert.equal(placeLibre({ to: "x" }), 3);
  assert.equal(placeLibre({ to: "x", tq: "y" }), 3, "une place supprimée se remplit d'abord");
  assert.equal(placeLibre({ to: "x", tr: "y", tq: "z" }), 0);
  assert.equal(placeLibre({ to: "x", mq: { tr: "ref:1" } }), 4, "une photo encore dans Drive garde sa place");
  assert.equal(placeLibre({ to: "x" }, n => n === "3"), 4, "une photo en cours de lecture aussi");
});
