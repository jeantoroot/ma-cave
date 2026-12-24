import test from "node:test"; import assert from "node:assert/strict";
import { coder, decoder, depuis } from "../js/carte.js";
test("la carte ne contient ni prix, ni rangement, ni photo, ni clé", () => {
  const w = { id: "x1", n: "Château d'Été", y: 2015, c: "R", r: "Bordeaux", tk: { app: "Pauillac", cep: "Merlot" }, f: 2024, t: 2030, fe: "est", b: 42, h: [{ v: 58 }], ph: "data:image/jpeg;base64,AAAA", ean: ["3327790104013"], sav: ["privé"], acc: [], si: { e: "est", m: ["Puissant", "Boisé"] }, ta: ["Cadeau de Paul"] };
  const d = decoder(coder(depuis(w, ["Canard rôti"], "Superbe 🍷", 5)));
  assert.deepEqual(d, { n: "Château d'Été", y: 2015, c: "R", r: "Pauillac", cep: "Merlot", si: ["Puissant", "Boisé"], srv: "", f: 2024, t: 2030, est: 1, acc: ["Canard rôti"], m: "Superbe 🍷", e: 5 });
});
test("un lien abîmé ou piégé est refusé ou nettoyé", () => {
  assert.equal(decoder("%%%"), null); assert.equal(decoder(""), null);
  const d = decoder(btoa(JSON.stringify({ n: "A".repeat(999), y: "2015<b>", c: "constructor", acc: "x", e: 99, vg: { url: "javascript:alert(1)" } })));
  assert.equal(d.n.length, 160); assert.equal(d.y, 0); assert.equal(d.c, ""); assert.deepEqual(d.acc, []); assert.equal(d.e, 0); assert.equal(d.vg, undefined);
});
