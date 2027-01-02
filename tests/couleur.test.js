import test from "node:test";
import assert from "node:assert/strict";
import { lire, corrections, completer, autreCouleur } from "../js/donnees.js";
const V = o => lire({ app: "ma-cave", v: 1, vins: { a: { n: "Zorglub", c: "B", y: 2015, u: 5, f: 2016, t: 2020, fe: "est", fx: "x", fo: "est", fw: 9, te: 1, tk: { cep: "Chardonnay", srv: "10°", app: "Zorg" }, fk: { t: "blanc", u: "https://a.fr/blanc" }, px: { v: 9, d: 5, s: "p", u: "https://a.fr/p" }, h: [{ d: 1, v: 12, s: "noté" }, { d: 2, v: 9, s: "p", u: "https://a.fr/p" }], si: { d: "Sec", a: ["Agrumes"], o: { d: "moi", a: "est" }, x: 1 }, ...o } }, bts: { b: { w: "a", u: 1 } }, cas: {}, reg: {} });
test("changer de couleur efface ce qui parlait de l'ancienne", () => {
  const e = V(), w = corrections(e, { a: { c: "R", cep: "Pinot noir" } }).V.a;
  assert.equal(w.c, "R"); assert.equal(w.tk.cep, "Pinot noir"); assert.equal(w.tk.app, "Zorg"); assert.equal(w.tk.srv, ""); assert.equal(w.t, 0); assert.equal(w.fk, null); assert.equal(w.px, null); assert.equal(w.fw, 0);
  assert.deepEqual(w.h.map(p => p.s), ["noté"]); assert.deepEqual(w.si, { d: "Sec", o: { d: "moi" } }); // « x » parti : le goût sera redemandé
});
test("la période du même fichier se pose ensuite, et rejouer ne change rien", () => {
  const e = V(), b = { app: "ma-cave", v: 1, corrections: { a: { c: "R" } }, vins: { a: { id: "a", y: 2015, f: 2018, t: 2025, fe: "est", fx: "cherché", fw: 20 } } };
  const K = corrections(e, b.corrections), x = completer({ ...e, vins: { ...e.vins, ...K.V } }, b)[0][1]; assert.deepEqual([x.f, x.t, x.fw, x.tk.cep], [2018, 2025, 20, ""]);
  const e2 = lire({ app: "ma-cave", ...e, vins: { a: x } }); assert.deepEqual(corrections(e2, b.corrections).V, {}); assert.equal(completer(e2, b).length, 0);
});
test("sa période et celle du dos restent ; une couleur ajoutée n'efface rien", () => {
  for (const fe of ["moi", "dos"]) { const w = V({ fe }).vins.a; assert.equal(autreCouleur(w, { ...w, c: "R" }).t, 2020); }
  const w = V({ c: "" }).vins.a; assert.equal(autreCouleur(w, { ...w, c: "R" }).t, 2020);
});
