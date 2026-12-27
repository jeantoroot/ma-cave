import test from "node:test"; import assert from "node:assert/strict";
import { contredit, ecrit, questions, enAttente, accepter, refuser } from "../js/doutes.js";
import { lire, nouveauPrix, prixAncien } from "../js/donnees.js";
const w = { id: "a", n: "Test", y: 2020, r: "Loire", tk: { app: "Anjou", cep: "Merlot", deg: "13" }, vg: { nom: "Domaine Truc" } }, P = { t: "Fiche", u: "https://a.fr/x", c: "Test 2020, 100 % Cabernet franc, 12,5 % vol, Domaine Truc" };
test("une précision n'est pas une contradiction", () => { assert.ok(!contredit("cep", "Merlot", "Merlot 85 %, Cabernet franc 15 %")); assert.ok(contredit("cep", "Merlot", "Cabernet franc")); assert.ok(!contredit("app", "Bordeaux", "AOC Bordeaux")); assert.ok(!contredit("vn", "Domaine Truc", "Truc")); assert.ok(!contredit("deg", "13", "13,0 %")); assert.ok(contredit("deg", "13", "14.5")); assert.ok(!contredit("app", "", "Anjou")); });
test("la page doit vraiment le dire", () => { assert.deepEqual(ecrit({ cep: "Cabernet franc", app: "Chinon", deg: "12.5" }, P, 2020), { cep: "Cabernet franc", deg: "12.5" }); assert.equal(ecrit({ deg: "12.5" }, P, 2019).deg, undefined); assert.deepEqual(ecrit({ cep: "Merlot" }, null, 2020), {}); });
test("question, puis réponse, sans la reposer", () => {
  const q = questions(w, { cep: "Cabernet franc", vn: "Domaine Truc" }, P); assert.equal(q.length, 1); const a = { ...w, qs: q }, x = enAttente(a); assert.equal(x.v, "Cabernet franc"); assert.equal(a.tk.cep, "Merlot");
  const oui = accepter(a, x); assert.equal(oui.tk.cep, "Cabernet franc"); assert.equal(enAttente(oui), null); const non = refuser(a, x); assert.equal(non.tk.cep, "Merlot"); assert.equal(enAttente(non), null); assert.equal(enAttente({ ...non, qs: questions(non, { cep: "Cabernet franc" }, P) }), null);
  assert.equal(enAttente({ ...a, tk: { ...a.tk, cep: "Cabernet franc" } }), null);
});
test("questions et distinctions survivent à l'enregistrement, juste avant le nom", () => {
  const v = lire({ app: "ma-cave", v: 1, vins: { a: { ...w, id: "a", u: 5, qs: [{ k: "cep", v: "X", t: "", u: "" }, { k: "zz", v: "X" }], or: [{ d: "1 étoile", s: "Guide", u: "https://a.fr/" }, { d: "faux", s: "x", u: "javascript:1" }], od: 9 } }, bts: {}, cas: {}, reg: {} }).vins.a;
  assert.equal(v.qs.length, 1); assert.equal(v.or.length, 1); const K = Object.keys(v); assert.ok(K.indexOf("qs") < K.indexOf("or") && K.indexOf("or") < K.indexOf("od") && K.indexOf("od") < K.indexOf("n"));
});
test("un nouveau prix garde l'ancien", () => { const j = 864e5, a = { px: { v: 10, d: j, y: 2020 } }, n = nouveauPrix(a, { v: 12, d: 200 * j }); assert.deepEqual(n.p, [{ d: j, v: 10, y: 2020 }]); assert.equal(nouveauPrix({ px: null }, { v: 12, d: j }).p, undefined); assert.ok(prixAncien({ n: "x", pd: Date.now() - 200 * j })); assert.ok(!prixAncien({ n: "x", pd: Date.now() })); });
