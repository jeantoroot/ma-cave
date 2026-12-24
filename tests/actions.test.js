import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
test("deux actions ne portent jamais le même nom : la seconde effacerait la première", () => {
  const s = readFileSync(new URL("../js/app.js", import.meta.url), "utf8"), a = s.indexOf("const A = {"), N = [...s.slice(a, s.indexOf("\n};", a)).matchAll(/(?:^  |\}, |; )(?:async )?([a-zA-Z]+)\((?:\w+(?:, \w+)*)?\) \{/gm)].map(m => m[1]);
  assert.ok(N.length > 80); assert.deepEqual(N.filter((n, i) => N.indexOf(n) !== i), []);
});
