import test from "node:test"; import assert from "node:assert/strict"; import vm from "node:vm";
import { rassembler, avisDe, recopie, parVin, GUIDES } from "../js/collecte.js";
import { script } from "../js/relais.js"; import { primesDans } from "../js/primes.js"; import { lire, corrections } from "../js/donnees.js";
const H = "https://www.hachette-vins.com/guide-vins/les-vins/", w = { id: "a", n: "Domaine Essai Grives", y: 2022, c: "R" };
const guide = { t: "Domaine Essai Grives 2022 - Chinon - Vin rouge | Guide Hachette des Vins", u: H + "dom-essai-grives-2022-2026/123/", c: "Garde 2025 à 2028. Un nez ouvert sur les fruits noirs et une bouche ample aux tanins fins." }, vente = { t: "Domaine Essai Grives 2022", u: "https://a.fr/", c: "12 € la bouteille" };
const memoire = () => { let v; return { lire: async () => v, ecrire: async x => { v = structuredClone(x); } }; };
test("une recherche suffit si un guide y est déjà, sinon deux, jamais plus", async () => {
  for (const [R, n] of [[[vente, guide], 1], [[vente], 2]]) { const Q = [], mem = memoire(), demander = async (c, x) => (Q.push(x), x.d ? [guide] : R), L = await rassembler({}, w, 4, { mem, demander }); assert.equal(Q.length, n); assert.equal(L.length, 2); assert.equal(L.v, 4); assert.equal(Q[0].m, 20); if (n > 1) assert.deepEqual(Q[1].d, GUIDES); await rassembler({}, w, 4, { mem, demander }); assert.equal(Q.length, n); }
  const Q = []; await rassembler({}, { ...w, y: 0 }, 4, { mem: memoire(), demander: async (c, x) => (Q.push(x), []) }); assert.equal(Q.length, 1);
});
test("la première recherche n'est pas repayée si la seconde échoue, ni si le vin change", async () => {
  const mem = memoire(), Q = []; let ko = 1; const demander = async (c, x) => { Q.push(x.d ? "guides" : "large"); if (x.d && ko) throw new Error("relais"); return x.d ? [] : [vente]; };
  await assert.rejects(rassembler({}, w, 4, { mem, demander })); ko = 0; await rassembler({}, w, 4, { mem, demander }); assert.deepEqual(Q, ["large", "guides", "guides"]);
  await rassembler({}, { ...w, y: 2021 }, 4, { mem, demander }); assert.equal(Q.length, 5);
});
test("un ancien script garde ses questions, et une mémoire en panne n'empêche rien", async () => {
  const A = [], mem = { lire: async () => { throw 1; }, ecrire: async () => { throw 1; } }, ancien = async (c, w, q) => (A.push(q), Object.assign([vente], { v: 2 })); const L = await rassembler({}, w, 2, { mem, ancien }); assert.deepEqual(A, ["fiche"]); assert.equal(L.v, 2); assert.deepEqual(parVin(2), [3, 4]); assert.deepEqual(parVin(4), [1, 2]);
});
test("avis : bon guide, bon vin, bonne année, et jamais recopié", () => {
  const t = "Un rouge fruité et généreux, déjà plaisant."; assert.deepEqual(avisDe(w, [vente, guide], 2, t), { y: 2022, s: "Guide Hachette 2026", u: guide.u, t });
  assert.equal(avisDe(w, [vente, guide], 1, t), null); assert.equal(avisDe({ ...w, y: 2021 }, [guide], 1, t), null); assert.equal(avisDe({ ...w, y: 2026 }, [guide], 1, t), null); assert.equal(avisDe({ ...w, n: "Domaine Autre" }, [guide], 1, t), null); assert.equal(avisDe(w, [guide], 1, ""), null);
  assert.equal(avisDe(w, [guide], 1, "Un nez ouvert sur les fruits noirs et une belle bouche.").t, ""); assert.ok(!recopie(t, guide.c));
});
test("l'année d'édition d'un guide n'est pas un millésime", () => { const p = { ...guide, t: "Domaine Essai Grives rouge : L'avis du Guide Hachette des Vins 2026", c: "a obtenu la note de 2 étoiles" }; assert.equal(primesDans(w, [p]).length, 1); assert.equal(primesDans({ ...w, y: 2026 }, [p]).length, 0); });
test("l'avis est gardé, et s'efface si l'année était fausse", () => {
  const e = lire({ app: "ma-cave", v: 1, vins: { a: { ...w, u: 1, oa: { y: 2022, s: "Guide Hachette 2026", u: guide.u, t: "Bien.", x: 1 } } }, bts: { b: { u: 1, w: "a" } } }); assert.deepEqual(e.vins.a.oa, { y: 2022, s: "Guide Hachette 2026", u: guide.u, t: "Bien." });
  assert.ok(!lire({ app: "ma-cave", v: 1, vins: { a: { ...e.vins.a, y: 2021 } } }).vins.a.oa);
  assert.ok(!corrections(e, { a: { y: 2021 } }).V.a.oa); assert.ok(!lire({ app: "ma-cave", v: 1, vins: { a: { ...w, u: 1, oa: { y: 2022, s: "X", u: "javascript:1" } } } }).vins.a.oa);
});
test("script 4 : une question de l'appli, une recherche, des passages utiles", () => {
  const J = "a".repeat(48), props = { TAVILY: "tvly-x" }, A = [], long = "Accueil ".repeat(900) + "Garde 2025 à 2028. " + "x ".repeat(900) + "Prix 12 € la bouteille" + " fin".repeat(900);
  const c = vm.createContext({ PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) }, LockService: { getScriptLock: () => ({ waitLock() { }, releaseLock() { } }) }, Utilities: { formatDate: () => "2027-01-02" }, ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    UrlFetchApp: { fetchAll: L => L.map(q => (A.push(JSON.parse(q.payload)), { getResponseCode: () => 200, getContentText: () => JSON.stringify({ results: [{ title: "P", url: "https://a.fr/", content: "Début", raw_content: long }, { title: "Q", url: "https://b.fr/", content: "Seul", raw_content: null }] }) })) } });
  vm.runInContext(script(J), c); const dit = d => JSON.parse(c.doPost({ postData: { contents: JSON.stringify({ j: J, a: "q", ...d }) } }).t);
  const r = dit({ q: 'Essai  "Grives"\n2022', m: 99, x: ["garde", "€"] }); assert.equal(r.v, 4); assert.equal(A.length, 1); assert.equal(A[0].query, "Essai Grives 2022"); assert.equal(A[0].max_results, 20); assert.equal(A[0].country, "france"); assert.match(r.L[0].c, /^Début.*Garde 2025 à 2028.*12 € la bouteille/); assert.ok(r.L[0].c.length <= 3200); assert.equal(r.L[1].c, "Seul");
  dit({ q: "Essai", d: ["hachette-vins.com", "pas un site/"], m: 8 }); assert.deepEqual(A[1].include_domains, ["hachette-vins.com"]); assert.ok(!A[1].country); assert.equal(dit({ q: " " }).erreur, "panne"); assert.equal(A.length, 2);
});
