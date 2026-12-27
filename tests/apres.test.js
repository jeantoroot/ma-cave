import test from "node:test"; import assert from "node:assert/strict"; import { aNoter, proposer, maPeriode, reprendre } from "../js/apres.js"; import { lire, creerCave } from "../js/donnees.js";
const w = o => Object.values(lire({ app: "ma-cave", v: 1, vins: { a: { n: "A", c: "R", y: 2020, f: 2024, t: 2030, fe: "est", ...o } } }).vins)[0], J = 864e5;
test("trop jeune repousse, trop tard avance, à point ne change rien", () => {
  assert.deepEqual(proposer(w(), "jeune", 2026), { f: 2028, t: 2032 }); assert.deepEqual(proposer(w(), "tard", 2026), { f: 2024, t: 2026 }); assert.equal(proposer(w(), "point", 2026), null); assert.equal(proposer(w({ f: 2030, t: 2040 }), "jeune", 2026), null); assert.equal(proposer(w({ t: 2025 }), "tard", 2026), null); assert.equal(proposer(w({ y: 0, tz: 1 }), "jeune", 2026), null);
});
test("les deux périodes sont gardées, et l'origine peut être reprise", () => {
  const n = w({ ...maPeriode(w(), 2028, 2032), id: "a" }); assert.equal(n.fe, "moi"); assert.deepEqual(n.po, { f: 2024, t: 2030, e: "est" }); const m = w({ ...maPeriode(n, 2029, 2033) }); assert.deepEqual(m.po, n.po); const o = w(reprendre(m)); assert.deepEqual([o.f, o.t, o.fe, o.po], [2024, 2030, "est", undefined]);
});
test("à noter : seulement bue, un autre jour, sans avis", () => {
  const t = new Date(2026, 11, 27, 10).getTime(), b = (d, s = {}) => ({ w: "a", s: { d: t - d * J, w: "Bue", ...s } }), C = creerCave(lire({ app: "ma-cave", v: 1, vins: { a: { n: "A" } }, bts: { a: b(1), b: b(0), c: b(2, { n: 4 }), d: b(3, { w: "Offerte" }), e: b(5), f: b(30), g: b(2, { z: 1 }), h: b(2, { q: "point" }) } }));
  assert.deepEqual(aNoter(C, t).map(x => x.id), ["a", "e"]);
});
import { choisir } from "../js/accords.js"; import { provenance, csv } from "../js/donnees.js";
test("réservée, provenance et à racheter sont gardés, et une réservée passe après les autres", () => {
  const x = w({ rv: " Noël ", rp: 1, pr: { q: "o", v: "Paul" } }); assert.equal(x.rv, "Noël"); assert.equal(x.rp, 1); assert.equal(provenance(x), "Offerte par Paul"); assert.equal(provenance(w({ pr: { q: "a", v: "Nicolas" } })), "Achetée : Nicolas"); assert.equal(w({ pr: { v: " " } }).pr, undefined);
  const L = choisir("steak", [{ ...x, id: "a" }, { ...w({ n: "B" }), id: "b" }], 2026).L; assert.equal(L[0].w.n, "B"); assert.match(L[1].attention, /Réservée : Noël/);
  const C = creerCave(lire({ app: "ma-cave", v: 1, vins: { a: x }, bts: { b: { w: "a" } } })); assert.match(csv(C), /Offerte par Paul/); for (const l of csv(C).split("\r\n")) assert.equal(l.split(";").length, csv(C).split("\r\n")[0].split(";").length);
});
