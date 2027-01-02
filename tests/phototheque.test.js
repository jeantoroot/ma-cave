import test from "node:test";
import assert from "node:assert/strict";
import { numero, estNumero, alleger, completerPhotos, attendues, lotDe, LOTS } from "../js/phototheque.js";
import { lire, ecrire, fusionner, vide } from "../js/donnees.js";
const im = c => "data:image/webp;base64," + c.repeat(400);
const cave = () => lire({ app: "ma-cave", v: 1, vins: { a: { n: "Zorglub", u: 5, ph: im("A"), to: im("B"), tr: im("C") }, b: { n: "Sans photo", u: 3 } }, bts: {}, cas: {}, reg: {} });
test("numéro stable et lot valable", () => { const n = numero(im("A")); assert.ok(estNumero(n)); assert.equal(n, numero(im("A"))); assert.notEqual(n, numero(im("B"))); assert.ok(lotDe(n) >= 0 && lotDe(n) < LOTS); });
test("le fichier des données ne contient plus d'image", () => { const t = alleger(cave(), null); assert.ok(!t.includes("data:image")); assert.equal(JSON.parse(t).v, 2); });
test("aller et retour sur le même appareil : rien ne change", () => {
  const e = cave(), f = lire(completerPhotos(JSON.parse(alleger(e, null)), e)); assert.deepEqual(f, e); assert.deepEqual(fusionner(e, f), { change: false, retard: false });
});
test("un autre appareil attend les photos, sans jamais les perdre", () => {
  const e = cave(), autre = vide(); fusionner(autre, lire(alleger(e, null))); assert.equal(autre.vins.a.ph, ""); assert.equal(attendues(autre).size, 3);
  // Il corrige le nom sans avoir vu la photo, puis renvoie la cave : la photo est toujours là.
  autre.vins.a = { ...autre.vins.a, n: "Zorglub corrigé", u: 9 };
  const r = fusionner(e, lire(completerPhotos(JSON.parse(alleger(autre, null)), e))); assert.ok(r.change); assert.equal(e.vins.a.n, "Zorglub corrigé"); assert.equal(e.vins.a.ph, im("A")); assert.equal(e.vins.a.to, im("B"));
});
test("à date égale, la fiche qui a ses photos gagne", () => {
  const e = cave(), sans = lire(alleger(e, null)); assert.equal(fusionner(e, sans).change, false); assert.equal(fusionner(sans, e).change, true); assert.equal(sans.vins.a.ph, im("A"));
});
test("copie et export gardent le numéro d'une photo attendue", () => { const x = lire(alleger(cave(), null)); assert.deepEqual(lire(ecrire(x)).vins.a.mq, x.vins.a.mq); });
test("une photo supprimée le reste", () => { const e = cave(); e.vins.a = { ...e.vins.a, ph: "", u: 9 }; const x = lire(alleger(e, null)); assert.equal(x.vins.a.mq.ph, undefined); });
