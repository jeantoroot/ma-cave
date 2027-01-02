// Gemini refuse toute la demande si son format contient une valeur vide ou un champ exigé mais non décrit : chaque demande est vérifiée ici.
import test from "node:test"; import assert from "node:assert/strict"; import * as ia from "../js/ia.js";
const verifier = (s, ou) => {
  assert.ok(["OBJECT", "ARRAY", "STRING", "INTEGER", "NUMBER", "BOOLEAN"].includes(s?.type), ou + " : type");
  if ("enum" in s) { assert.ok(s.enum.length, ou + " : liste vide"); for (const x of s.enum) assert.ok(typeof x === "string" && x.trim(), ou + " : valeur vide"); assert.equal(new Set(s.enum).size, s.enum.length, ou + " : doublon"); }
  if (s.type === "OBJECT") { assert.ok(Object.keys(s.properties || {}).length, ou + " : sans champ"); for (const k of s.required || []) assert.ok(k in s.properties, `${ou} : ${k} exigé, non décrit`); assert.equal(new Set(s.required).size, (s.required || []).length, ou + " : exigé deux fois"); for (const [k, x] of Object.entries(s.properties)) verifier(x, ou + "." + k); }
  if (s.type === "ARRAY") verifier(s.items, ou + "[]");
};
test("aucun format envoyé à Gemini ne contient de valeur vide", async () => {
  const P = "data:image/jpeg;base64,AAAA", vin = { n: "Domaine Fictif", y: 2020, c: "R", r: "", cl: 75, tk: {}, vg: {}, zb: null }, pages = [{ t: "Domaine Fictif 2020", u: "https://exemple.fr", c: "Domaine Fictif 2020, 12 €" }], boire = g => ({ n: "Maison Fictive", y: 0, c: "", r: "", cl: 33, tk: {}, vg: {}, zb: { g, t: "autre" } });
  const appels = { lireEtiquette: [[P, "k"]], lireDos: [[P, "k", "R"], ...["a", "b", "s"].map(g => [P, "k", "", { g, t: "autre" }])], trierPhotos: [[[P], "k"]], synthese: [[vin, pages, "k"]], prixDansPages: [[vin, pages, "k"]], estimer: [[vin, "k"]], decrire: [[[vin], "k"]], idees: [[vin, [], "k"]] };
  const avant = globalThis.fetch, vus = {}, fautes = []; let nom = "";
  globalThis.fetch = async (u, o) => { const s = JSON.parse(o.body).generationConfig?.responseSchema; vus[nom] = (vus[nom] || 0) + 1; try { if (s) verifier(s, nom); } catch (e) { fautes.push(e.message); } return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: "{}" }] } }] }) }; };
  try {
    for (const [f, v] of Object.entries(ia)) {
      if (typeof v !== "function" || v.constructor.name !== "AsyncFunction") continue; nom = f;
      for (const a of appels[f] || [[vin, pages, "k"], [boire("b"), pages, "k"], ["4006381333931", pages, "k"], [vin, "k"], [P, "k"]]) try { await v(...a); } catch { }
      assert.ok(vus[f], f + " n'a pas été vérifiée");
    }
  } finally { globalThis.fetch = avant; }
  assert.deepEqual([...new Set(fautes)], []);
});
