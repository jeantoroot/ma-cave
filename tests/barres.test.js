import test from "node:test"; import assert from "node:assert/strict";
import { lireBarres } from "../js/reconnaitre.js"; import { codeBarres } from "../js/dessin.js";
/** Dessine le code en pixels : m points par barre, penché, flou, bruité, peu contrasté. */
function photo(c, { m = 3, pente = 0, flou = 0, bruit = 0, noir = 30, blanc = 220, tourne = 0, bombe = 0 } = {}) {
  const B = new Set([...codeBarres(c).matchAll(/M(\d+) 4h1/g)].map(x => +x[1])), L = Math.round(113 * m) + 80, H = 160, G = new Float32Array(L * H); let g = 7; const alea = () => (g = g * 16807 % 2147483647) / 2147483647 - .5;
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { let s = 0; for (let k = 0; k < 4; k++) { const u = x + k / 4 - 40 - (y - 80) * pente, d = 113 * m / 2, X = (bombe ? d + d * Math.asin(Math.max(-1, Math.min(1, (u - d) / d * Math.sin(bombe)))) / bombe : u) / m; s += y > 20 && y < 140 && B.has(Math.floor(X)) ? noir : blanc; } G[y * L + x] = s / 4 * (1 - .25 * x / L); }
  const F = new Float32Array(L * H); for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { let s = 0, n = 0; for (let d = -flou; d <= flou; d++) if (x + d >= 0 && x + d < L) { s += G[y * L + x + d]; n++; } F[y * L + x] = s / n + alea() * bruit; }
  const w = tourne ? H : L, h = tourne ? L : H, data = new Uint8ClampedArray(L * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { const p = (tourne ? x * w + y : y * w + x) * 4; data[p] = data[p + 1] = data[p + 2] = F[y * L + x]; data[p + 3] = 255; }
  return { data, width: w, height: h };
}
const C = ["3327790104013", "4006381333931", "3760093540011", "0012345678905", "9782070612758"].filter(c => [...c].reduce((a, x, i) => a + x * (i % 2 ? 3 : 1), 0) % 10 === 0);
test("lit un code net, penché, flou, bruité, tourné, à l'envers ou peu contrasté", () => {
  assert.ok(C.length >= 4);
  for (const c of C) for (const o of [{}, { m: 2 }, { m: 5.3 }, { pente: .15 }, { m: 4, flou: 1, bruit: 20 }, { tourne: 1 }, { noir: 90, blanc: 150 }, { m: 3, bombe: .7 }, { m: 4, bombe: .95 }, { m: 4, bombe: .7, pente: .1, flou: 1, bruit: 12 }]) assert.equal(lireBarres(photo(c, o)), c, c + JSON.stringify(o));
  const p = photo(C[0]), d = new Uint8ClampedArray(p.data.length); for (let i = 0; i < d.length; i += 4) d.set(p.data.subarray(i, i + 4), d.length - 4 - i); assert.equal(lireBarres({ ...p, data: d }), C[0]);
});
test("n'invente pas de code dans une image quelconque", () => {
  let g = 3; const a = () => (g = g * 16807 % 2147483647) / 2147483647; for (let n = 0; n < 40; n++) { const w = 500, h = 200, data = new Uint8ClampedArray(w * h * 4); let v = 0; for (let x = 0; x < w; x++) { if (a() < .3) v = a() * 255; for (let y = 0; y < h; y++) data.fill(v, (y * w + x) * 4, (y * w + x) * 4 + 3); } assert.equal(lireBarres({ data, width: w, height: h }), ""); }
});
