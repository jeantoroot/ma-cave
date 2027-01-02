import test from "node:test";
import assert from "node:assert/strict";
import { due, reprise, report, avance, origine, nomSource } from "../js/recherche.js";
import { socle } from "../js/appellations.js";
import { lire, completer } from "../js/donnees.js";
const T = Date.UTC(2027, 0, 2, 12), V = x => ({ id: "v", u: 5, n: "Domaine Inventé", y: 2020, c: "R", tk: { app: "Bordeaux", cep: "Merlot" }, vg: {}, fs: [], ...x });

test("tout vin sans source est à chercher, une seule fois", () => {
  const d = due(true); assert.ok(d(V({ fe: "est", t: 2030, fo: "est" }))); assert.ok(d(V())); assert.ok(!d(V({ fe: "est", t: 2030, fw: T }))); assert.ok(!d(V({ fo: "est", fe: "moi", t: 2030 }))); assert.ok(!d(V({ zb: { g: "b" } }))); assert.ok(!due(false)(V({ fo: "est" })));
});
test("une limite ou une coupure repousse, sans jamais oublier le vin", () => {
  assert.equal(reprise("reseau", T).vin, false); assert.ok(reprise("jourRelais", T).a > T && !reprise("jourRelais", T).vin); assert.ok(reprise("format", T).vin && !reprise("format", T).a); for (let n = 0; n < 9; n++) assert.ok(report(n, T) > T);
});
test("le lot compte ce qui est fait et se met en pause", () => {
  const W = { a: V({ id: "a", fw: T, fo: "est" }), b: V({ id: "b" }) }, R = { lot: { ids: ["a", "b", "x"] } }; assert.deepEqual([avance(R, i => W[i], true, T).i, avance(R, i => W[i], true, T).n], [1, 2]);
  assert.match(avance({ ...R, suiteApres: T + 9, suiteM: "jourRelais" }, i => W[i], true, T).m, /demain/); assert.ok(avance({ lot: { ids: ["a", "b"], p: 1 } }, i => W[i], true, T).p); assert.equal(avance({ lot: { ids: ["a"] } }, i => W[i], true, T), null);
});
test("pas d'estimation sans base sûre", () => {
  assert.ok(socle(V()).ok); assert.equal(socle(V({ te: 1 })).k, "cep"); assert.equal(socle(V({ y: 0 })).k, "y"); assert.ok(socle(V({ y: 0, tz: 1 })).ok); assert.equal(socle(V({ c: "" })).k, "c");
  assert.ok(socle(V({ te: 1, tk: { app: "Morgon", cep: "Gamay" } })).ok); assert.equal(socle(V({ te: 1, tk: { app: "Pic Saint-Loup", cep: "Syrah" } })).k, "cep");
});
test("la source tient en une ligne et dit quand rien n'est trouvé", () => {
  assert.equal(nomSource(V({ vg: { nom: "Domaine Inventé" } }), { t: "x", u: "https://www.domaine-invente.fr/vin" }), "le vigneron"); assert.equal(nomSource(V(), { u: "https://www.hachette-vins.com/x" }), "le Guide Hachette");
  assert.equal(origine(V({ fe: "web", t: 2030, fs: [{ t: "Domaine Inventé 2018", u: "https://www.hachette-vins.com/x" }] })), "Trouvée en ligne : le Guide Hachette, pour le millésime 2018.");
  assert.equal(origine(V({ fe: "est", t: 2030, fw: T })), "Estimation d'après le millésime et les cépages. Rien de publié pour ce vin."); assert.match(origine(V({ te: 1, fw: T })), /^Rien trouvé, et cépages non confirmés : pas d'estimation/); assert.match(origine(V({ fe: "est", t: 2030 }), { relais: true }), /Pas encore cherchée/);
});
test("l'import d'une recherche remplace une estimation, jamais une saisie, et se rejoue sans effet", () => {
  const E = x => lire(JSON.stringify({ app: "ma-cave", v: 1, vins: { v: V({ si: undefined, ...x }) }, bts: {}, cas: {}, reg: {} })), F = [{ t: "Domaine Inventé", u: "https://exemple.fr/a" }], I = x => ({ app: "ma-cave", v: 1, complement: 1, vins: { v: { id: "v", u: 1, n: "x", ...x } } });
  const jouer = (e, i) => { const R = completer(e, i); for (const [, w] of R) e.vins[w.id] = lire(JSON.stringify({ app: "ma-cave", v: 1, vins: { [w.id]: w }, bts: {}, cas: {}, reg: {} })).vins[w.id]; assert.equal(completer(e, i).length, 0); return e.vins.v; }, est = { f: 2022, t: 2026, fe: "est" }, neuf = { f: 2024, t: 2032, fe: "est", fw: T, fs: F, fx: "Lu." };
  assert.equal(jouer(E(est), I(neuf)).t, 2032); assert.equal(jouer(E(est), I({ ...neuf, fs: [], fw: 0 })).t, 2026); assert.equal(jouer(E({ ...est, fe: "moi" }), I(neuf)).t, 2026); assert.equal(jouer(E({ ...est, fe: "web" }), I(neuf)).t, 2026); assert.equal(jouer(E({ ...est, fw: T + 5 }), I(neuf)).t, 2026);
  const w = jouer(E({ ...est, fe: "moi" }), I({ ...neuf, fe: "web" })); assert.equal(w.t, 2026); assert.equal(w.po.t, 2032);
  assert.equal(jouer(E({ ...est, fe: "web" }), I({ ...neuf, fe: "web" })).t, 2026); const r = I({ ...neuf, fe: "web" }); r.vins.v.rev = 1; assert.equal(jouer(E({ ...est, fe: "web" }), r).t, 2032);
  const vide = jouer(E(est), I({ fw: T, fx: "Rien de publié." })); assert.equal(vide.t, 0); assert.equal(vide.fe, ""); assert.equal(vide.fx, "Rien de publié."); assert.equal(jouer(E({ ...est, fe: "dos" }), I({ fw: T, fx: "Rien" })).t, 2026);
  assert.deepEqual(jouer(E({ y: 0, tz: 1, tw: [0, 2], fe: "est" }), I({ tz: 1, tw: [1, 5], fe: "est", fw: T, fs: F })).tw, [1, 5]);
});
