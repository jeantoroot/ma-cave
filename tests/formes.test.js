import test from "node:test"; import assert from "node:assert/strict"; import { forme, FORMES, bouteille } from "../js/dessin.js"; import { contourValable, affiner, detouree } from "../js/photo.js";
const f = (c, r, x = {}) => forme({ n: "Essai", c, r, ...x });
test("chaque grande famille de vin a sa bouteille", () => {
  for (const [a, b] of [[f("R", "Bordeaux"), "bordelaise"], [f("R", "Bourgogne"), "bourguignonne"], [f("R", "Beaujolais"), "bourguignonne"], [f("R", "Rhône"), "rhodanienne"], [f("B", "Alsace"), "flute"], [f("R", "Alsace"), "flute"], [f("S", "Alsace"), "champenoise"], [f("S", ""), "champenoise"], [f("P", "Provence"), "provencale"], [f("P", "Bordeaux"), "bordelaise"], [f("D", "Porto"), "porto"], [f("D", "Alsace"), "flute"], [f("D", "Bordeaux"), "bordelaise"], [f("B", "Jura", { n: "Vin Jaune" }), "clavelin"], [f("B", "Jura"), "bourguignonne"], [f("R", "Moldavie", { tk: { cep: "Pinot noir" } }), "bourguignonne"], [f("", ""), "bordelaise"], [f("R", "Languedoc", { n: "Portofino" }), "bordelaise"]]) assert.equal(a, b);
  for (const k of Object.keys(FORMES)) assert.ok(k); assert.match(bouteille({ id: "a", n: "A", y: 0, c: "S", r: "" }, 0), /^<svg/);
});
test("les vrais bords sont retrouvés autour d'un contour approximatif", () => {
  const w = 400, h = 400, d = new Uint8ClampedArray(w * h * 4), V = [[80, 100], [200, 116], [320, 100], [320, 280], [200, 296], [80, 280]], bord = x => 100 + 16 * (1 - ((x - 200) / 120) ** 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(x >= 80 && x < 320 && y >= bord(x) && y < bord(x) + 180 ? [240, 232, 210, 255] : [30, 50, 38, 255], (y * w + x) * 4);
  const Q = affiner({ data: d, width: w, height: h }, V.map(([x, y], i) => [x + [5, -4, -6, 4, 3, -5][i], y + [-5, 4, 5, -4, 5, 4][i]])); assert.ok(contourValable(Q, w, h)); for (const i of [0, 2, 3, 5]) assert.ok(Math.hypot(Q[i][0] - V[i][0], Q[i][1] - V[i][1]) < 2.5, JSON.stringify(Q)); assert.ok(Math.abs(Q[1][1] - 116) < 2);
});
test("sans bord visible, le contour reçu est gardé", () => { const P = [[80, 100], [200, 110], [320, 100], [320, 280], [200, 290], [80, 280]], Q = affiner({ data: new Uint8ClampedArray(400 * 400 * 4).fill(128), width: 400, height: 400 }, P); Q.forEach((q, i) => assert.ok(Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) < 1)); });
test("une image sans transparence n'est pas prise pour une ancienne découpe", () => { assert.ok(!detouree("")); assert.ok(!detouree("data:image/jpeg;base64,AAAA")); });
