import { test } from "node:test";
import assert from "node:assert/strict";
import { heure, heureExif, alterner, grouper, decider, contredit, completerDevant, ecart, remettre, compte } from "../js/serie.js";

const vin = (id, n, y, c = "B", p = {}) => ({ id, n, y, c, r: "", ean: [], tk: { app: "", cep: "", deg: "", srv: "", car: "" }, vg: { nom: "", com: "", txt: "", url: "" }, acc: [], ...p }), lu = (n, y, c = "B", p = {}) => ({ n, y, c, r: "", tk: { app: "", cep: "", deg: "" }, vg: { nom: "" }, acc: [], ...p });
const V = [vin("a", "Domaine Exemple Pinot Gris", 2022), vin("b", "Domaine Exemple Riesling", 2022), vin("c", "Château Inventé", 2016, "R"), vin("d", "Château Inventé", 2018, "R"), vin("e", "Maison Fictive Brut", 0, "S")], un = () => 1;

test("devant et dos : un code-barres est au dos, un choix à la main reste", () => {
  const f = L => alterner(L).map(x => x.f).join("");
  assert.equal(f([{}, {}, {}, {}]), "abab"); assert.equal(f([{}, { c: "1" }, { c: "1" }, {}]), "abba"); assert.equal(f([{}, { m: 1, f: "a" }, {}, {}]), "aaba"); assert.equal(f([{}, { m: 1, f: "x" }, {}]), "axb");
  const G = grouper(alterner([{ p: 1 }, { p: 2, m: 1, f: "a" }, { p: 3 }, { p: 4, c: "1" }])); assert.deepEqual(G.map(g => [g.a.p, ...g.b.map(x => x.p)]), [[1], [2, 3, 4]]);
});
test("heure de prise : EXIF, puis nom, puis date du fichier", async () => {
  const t = "2027:01:02 11:30:05\0", b = new Uint8Array(200), d = new DataView(b.buffer); d.setUint16(0, 0xffd8); d.setUint16(2, 0xffe1); d.setUint16(4, 150); d.setUint32(6, 0x45786966); d.setUint16(12, 0x4949); d.setUint16(14, 42, true); d.setUint32(16, 8, true); d.setUint16(20, 1, true); d.setUint16(22, 0x8769, true); d.setUint32(26, 1, true); d.setUint32(30, 40, true); d.setUint16(52, 1, true); d.setUint16(54, 0x9003, true); d.setUint32(58, 20, true); d.setUint32(62, 70, true); [...t].forEach((c, i) => b[82 + i] = c.charCodeAt(0));
  const h = new Date(2027, 0, 2, 11, 30, 5).getTime(); assert.equal(heureExif(b.buffer), h); assert.equal(heureExif(new Uint8Array(4).buffer), 0);
  const f = (name, lastModified) => Object.assign(new Blob(["x"]), { name, lastModified }); assert.equal(await heure(f("20270102_113005.jpg", 5)), h); assert.equal(await heure(f("1000012345.jpg", 5)), 5);
});
test("reconnaître : sûr seulement si le vin et l'année concordent", () => {
  assert.equal(decider(lu("Domaine Exemple Pinot Gris", 2022), [], V, un).w, "a"); assert.equal(decider(lu("Château Inventé", 2018, "R"), [], V, un).w, "d");
  const r = decider(lu("Château Inventé", 2020, "R"), [], V, un); assert.equal(r.w, ""); assert.deepEqual(r.L.sort(), ["c", "d"]);
  assert.equal(decider(lu("Château Inventé", 0, "R"), [], V, un).w, ""); assert.equal(decider(lu("Maison Fictive Brut", 0, "S"), [], V, un).w, "e");
  assert.equal(decider(lu("Domaine Exemple Sylvaner", 2022), [], V, un).w, ""); assert.equal(decider(lu("Domaine Exemple Pinot Gris Vendanges Tardives", 2022), [], V, un).w, "");
  assert.equal(decider(lu("Domaine Exemple Pinot Gris", 2022), [], V, () => 0).w, ""); assert.deepEqual(decider(lu("", 0, ""), [], V, un), { w: "", L: [] });
});
test("spiritueux : deux âges différents ne sont pas la même bouteille", () => {
  const sp = a => ({ id: "g" + a, n: "Glen Fictif Single Malt", y: 0, c: "", ean: [], zb: { g: "s", t: "whisky", ...(a ? { a } : {}) } });
  assert.equal(decider(sp(18), [], [sp(12)], un).w, ""); assert.deepEqual(decider(sp(18), [], [sp(12)], un).L, ["g12"]);
  assert.equal(decider(sp(12), [], [sp(12), sp(18)], un).w, "g12"); assert.equal(decider(sp(0), [], [sp(12)], un).w, "g12");
});
test("code-barres : aide à choisir, ne prouve jamais l'année", () => {
  const K = V.map(w => w.id === "c" ? { ...w, ean: ["3760000000000"] } : w); assert.equal(decider(lu("Inventé", 2016, "R"), ["3760000000000"], K, un).w, "c"); assert.equal(decider(lu("Inventé", 2019, "R"), ["3760000000000"], K, un).w, ""); assert.deepEqual(decider(lu("", 0), ["3760000000000"], K, un), { w: "", L: ["c"] });
});
test("contredit : couleur, cépage, cuvée", () => { assert.ok(contredit(lu("X", 0, "R"), V[0])); assert.ok(contredit(lu("Domaine Exemple Riesling", 0), V[0])); assert.ok(!contredit(lu("Domaine Exemple Gewurztraminer", 0), vin("z", "Domaine Exemple Gewurz", 0))); });
test("compléter remplit les vides, et revenir en arrière ne touche pas au reste", () => {
  const w = vin("a", "Nom à moi", 2022, "B", { r: "Alsace" }), n = completerDevant(w, lu("Autre nom", 2021, "R", { r: "Loire", tk: { app: "Alsace", cep: "", deg: "13" } }), ["376"]);
  assert.equal(n.n, "Nom à moi"); assert.equal(n.y, 2022); assert.equal(n.c, "B"); assert.equal(n.r, "Alsace"); assert.equal(n.tk.app, "Alsace"); assert.deepEqual(n.ean, ["376"]);
  const e = ecart(w, n); assert.deepEqual(remettre({ ...n, no: "note écrite après" }, e), { ...w, no: "note écrite après" });
});
test("bilan : chaque bouteille photographiée compte pour une", () => {
  const B = [{ w: "a" }, { w: "a" }, { w: "b" }], C = { vin: id => V.find(w => w.id === id), fiches: () => [V[0], V[1]], enCave: id => B.filter(b => !id || b.w === id) }, x = w => ({ e: "ok", w });
  const r = compte({ L: [x("a"), x("b"), x("b"), { e: "doute" }, { e: "att" }] }, C); assert.equal(r.vues, 3); assert.equal(r.total, 3); assert.deepEqual(r.manque.map(m => [m.w.id, m.n]), [["a", 1]]); assert.deepEqual(r.plus.map(m => [m.w.id, m.n]), [["b", 1]]); assert.equal(r.attente, 1); assert.equal(r.doutes.length, 1);
});
test("lumière : une ombre douce est débouchée, un aplat sombre reste sombre, rien n'est brûlé", async () => {
  const { eclairer } = await import("../js/photo.js"), W = 200, H = 200, image = f => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = f(x, y), p = (y * W + x) * 4; d[p] = d[p + 1] = d[p + 2] = v; d[p + 3] = 255; } const D = { data: d, width: W, height: H }; eclairer(D); return (x, y) => d[(y * W + x) * 4]; };
  const ombre = image(x => 90 + 130 * x / W); assert.ok(ombre(10, 100) > 135, "ombre " + ombre(10, 100)); const aplat = image((x, y) => y < 100 ? 225 : 30); assert.ok(aplat(100, 160) < 45); assert.ok(aplat(100, 40) < 252); const blanc = image(() => 250); assert.ok(blanc(100, 100) < 256 && blanc(100, 100) > 220);
});
test("code-barres seul : compté, choix d'année, scan en trop, inconnu", async () => {
  const { parScan } = await import("../js/serie.js"), c = "3760000000000", W = [vin("c", "Château Inventé", 2016, "R", { ean: [c] }), vin("d", "Château Inventé", 2018, "R"), vin("a", "Domaine Exemple", 2022, "B", { ean: ["1"] }), vin("z", "Fini", 2010, "R", { ean: ["2"] })], n = { c: 1, d: 1, a: 2 };
  const C = { enCave: id => Array(n[id] || 0).fill(0) }, S = (...L) => ({ L: L.map(w => ({ e: "ok", w })) }), f = (k, ...L) => { const r = parScan(k, S(...L), C, W); return r.t + ":" + r.L; };
  assert.equal(f("1"), "un:a"); assert.equal(f("1", "a"), "un:a"); assert.equal(f("1", "a", "a"), "trop:a"); assert.equal(f(c), "choix:c,d"); assert.equal(f(c, "c"), "choix:d"); assert.equal(f(c, "c", "d"), "trop:c,d"); assert.equal(f("2"), "hors:z"); assert.equal(f("9"), "rien:"); assert.equal(parScan(c, null, C, W).t, "choix");
});
test("inventaire reçu par fichier : pas deux fois, et ce qui était déjà compté est signalé", async () => {
  const { recevoir } = await import("../js/serie.js"), S = { L: [{ id: "z", e: "ok", w: "a" }] }, f = { lot: "photos", L: [{ id: "1", w: "a", d: 1 }, { id: "2", w: "b" }, { id: "3", w: "inconnu" }] }, la = w => w !== "inconnu";
  assert.equal(recevoir(S, f, la), 2); assert.deepEqual(S.av, ["z"]); S.L = S.L.filter(x => x.w !== "b"); assert.equal(recevoir(S, f, la), 0); assert.equal(S.L.length, 2);
});
