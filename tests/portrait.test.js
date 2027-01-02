import { test } from "node:test"; import assert from "node:assert/strict";
import { creerCave, lire } from "../js/donnees.js"; import { enStock } from "../js/stats.js"; import { portrait, conseils } from "../js/portrait.js";
const AN = 2030, W = (x = {}) => ({ id: "w", n: "Vin", c: "R", r: "Loire", y: 2026, f: 2028, t: 2031, fe: "est", h: [], b: 0, tk: { cep: "Gamay" }, vg: { nom: "Domaine Essai" }, ...x }), fois = (k, w) => Array.from({ length: k }, () => w), cle = (L, b, s) => conseils(L, AN, b, s).map(k => k.k);
test("le portrait nomme ce qui domine, et se tait sur une toute petite cave", () => {
  assert.equal(portrait(fois(7, W()), AN), null); const P = portrait(fois(12, W()).concat(fois(8, W({ c: "B", r: "Alsace", t: 2045, tk: { cep: "Riesling" } }))), AN);
  assert.equal(P.titre, "Une cave plutôt rouge, bien étalée"); assert.equal(P.F[0].x, "12 rouges sur 20, puis 8 blancs."); assert.match(P.F.find(f => f.d === "r").x, /^Loire \(12\) fait 60/); assert.match(P.F.find(f => f.c === "B").x, /riesling \(8\)/);
});
test("les conseils suivent l'objectif choisi", () => {
  const L = fois(10, W({ t: 2031 })); assert.ok(cle(L, "garde").includes("manque2")); assert.ok(cle(L, "garde").includes("trop0")); assert.ok(!cle(L, "vite").includes("manque2"));
  const M = [...fois(4, W({ t: 2030 })), ...fois(4, W({ t: 2033 })), ...fois(2, W({ t: 2040 }))]; assert.deepEqual(cle(M, "equilibre"), ["ok"]); assert.deepEqual(cle([...M, W({ t: 2020 })], "equilibre"), ["past", "ok"]);
});
test("le nombre conseillé suffit à atteindre le repère", () => {
  const L = fois(30, W({ t: 2031 })), q = +/environ (\d+)/.exec(conseils(L, AN, "garde").find(k => k.k === "manque2").t)[1]; assert.ok(q / (30 + q) >= .5 && (q - 1) / (29 + q) < .5);
});
test("un vin aimé et épuisé est rappelé, pas celui qui reste", () => {
  const S = [{ w: "x", nom: "Clos du Test", s: { n: 5 } }]; assert.ok(cle([W()], "garde", S).includes("aimex")); assert.ok(!cle([W({ id: "x" })], "garde", S).includes("aimex"));
});
test("les filtres s'additionnent", () => {
  const C = creerCave(lire({ app: "ma-cave", v: 1, vins: { a: { ...W(), id: "a", u: 1 }, b: { ...W({ r: "Alsace", t: 2040 }), id: "b", u: 1 }, c: { ...W({ r: "Alsace" }), id: "c", u: 1 } }, bts: { 1: { id: "1", u: 1, w: "a" }, 2: { id: "2", u: 1, w: "b" }, 3: { id: "3", u: 1, w: "c" } } })), n = f => enStock(C, "", f, AN).length;
  assert.equal(n([{ d: "r", k: "alsace" }]), 2); assert.equal(n([{ d: "r", k: "alsace" }, { d: "t", k: "d" }]), 1); assert.equal(n([{ d: "r", k: "alsace" }, { d: "r", k: "loire" }]), 0);
});
