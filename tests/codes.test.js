import test from "node:test";
import assert from "node:assert/strict";
import { vague, lireProduit, avecCode, nomProuve } from "../js/codes.js";
import { lire, completer, fusionner, approx, stade, csv, creerCave } from "../js/donnees.js";
import { coder, depuis } from "../js/carte.js";

const F = v => lire({ app: "ma-cave", v: 1, vins: { a: { id: "a", u: 5, n: "Clos", ...v } } }), an = new Date().getFullYear();
const P = (n, cat = ["en:wines", "en:red-wines"], brands = "") => lireProduit({ status: 1, product: { product_name: n, brands, categories_tags: cat } });

test("un nom trop vague ne sert pas de réponse", () => {
  for (const n of ["Vin rouge", "Bordeaux 2019", "Vin de France blanc sec 75 cl", "", "Côtes du Rhône"]) assert.equal(vague(n), true, n);
  for (const n of ["Tariquet Premières Grives", "Chinon Les Picasses"]) assert.equal(vague(n), false, n);
  assert.equal(P("Vin rouge").e, "vague");
});
test("le millésime n'est jamais pris du code-barres", () => {
  const x = P("Les Premières Grives 2021 75cl", ["en:wines", "en:white-wines"], "Tariquet,Autre"); assert.deepEqual([x.e, x.n, x.c], ["trouve", "Tariquet Les Premières Grives", "B"]); assert.equal("y" in x, false);
});
test("un produit absent, ou qui n'est pas du vin, est écarté", () => { assert.equal(lireProduit({ status: 0 }).e, "inconnu"); assert.equal(P("Pâte à tartiner", ["en:spreads"]).e, "autre"); });
test("une page ne prouve un nom que si le code et le nom y sont", () => {
  const A = { t: "Tariquet Premières Grives", c: "EAN 3 327790 104013", u: "https://a.fr" }, B = { t: "Autre", c: "rien", u: "https://b.fr" };
  assert.deepEqual(avecCode([A, B], "3327790104013"), [A]); assert.equal(nomProuve("Tariquet Premières Grives", A), true); assert.equal(nomProuve("Château Pétrus", A), false);
});
test("sans millésime : une durée, jamais des années présentées comme sûres", () => {
  const w = F({ tz: 1, tw: [2, 5], tv: { d: Date.UTC(an, 5, 1), s: "scan" } }).vins.a; assert.deepEqual([w.tz, w.tw, w.f, w.t, approx(w), stade(w)], [1, [2, 5], an + 2, an + 5, true, "wait"]);
  const C = creerCave(F({ tz: 1, tw: [2, 5], tv: { d: Date.UTC(an, 5, 1) } })); C.poser([["bts", { id: "b", w: "a" }]]); const L = csv(C); assert.match(L, /"2 ans";"5 ans"/); assert.ok(!L.includes(String(an + 5)));
});
test("une année notée ensuite l'emporte sur la durée", () => { const w = F({ y: 2020, tz: 1, tw: [2, 5], tv: { d: 1e12 }, f: 2099, t: 2100 }).vins.a; assert.deepEqual([w.tz, w.tw, w.f, w.t], [undefined, undefined, 0, 0]); });
test("sans date d'entrée, la durée reste sans repère", () => assert.equal(stade(F({ tz: 1, tw: [2, 5] }).vins.a), "unk"));
test("la photo du dos est vérifiée", () => { assert.ok(F({ to: "data:image/webp;base64,AAAA" }).vins.a.to); assert.equal(F({ to: "javascript:alert(1)" }).vins.a.to, undefined); });
test("la note personnelle se remplit par import sans écraser, et n'est pas partagée", () => {
  const b = { app: "ma-cave", v: 1, complement: 1, vins: { a: { n: "Clos", no: "Cadeau de Paul" } } }; assert.equal(completer(F({}), b)[0][1].no, "Cadeau de Paul"); assert.equal(completer(F({ no: "La mienne" }), b).length, 0);
  const w = F({ no: "Secret de famille" }).vins.a, d = Buffer.from(coder(depuis(w, [], "", 0)), "base64").toString(); assert.match(d, /Clos/); assert.ok(!d.includes("Secret"));
});
test("un téléphone resté sur l'ancienne version n'efface pas les nouveaux champs", () => {
  for (const x of [{ no: "Note" }, { tz: 1 }, { tv: { d: 1e12 } }, { to: "data:image/webp;base64,AAAA" }]) { const neuf = F(x), vieux = F({}), e = structuredClone(vieux); fusionner(e, neuf); assert.deepEqual(e.vins.a, neuf.vins.a); const f = structuredClone(neuf); fusionner(f, vieux); assert.deepEqual(f.vins.a, neuf.vins.a); }
});
