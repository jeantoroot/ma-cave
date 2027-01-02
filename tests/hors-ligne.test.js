import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

test("tous les modules de l'appli sont gardés pour l'usage sans réseau", () => {
  const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  const oublies = readdirSync(new URL("../js/", import.meta.url)).filter(f => f.endsWith(".js") && !sw.includes(`"js/${f}"`));
  assert.deepEqual(oublies, []);
});
