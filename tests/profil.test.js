import test from "node:test"; import assert from "node:assert/strict";
import { bonProfil, fondre, prouver, depuisTexte, duDos, profil, motsProfil } from "../js/profil.js";
import { bonDegre, bonneAnnee } from "../js/ia.js"; import { avecGout, lire, creerCave, completer, csv, repond, valeursDe } from "../js/donnees.js"; import { choisir } from "../js/accords.js";
const V = (o = {}) => Object.values(lire({ app: "ma-cave", v: 1, vins: { a: { n: "Clos A", c: "R", y: 2020, ...o } } }).vins)[0];
test("seuls les mots des listes sont gardés", () => {
  const p = bonProfil({ d: "sec", p: "énorme", m: ["Boisé", "Magique", "Miellé"], a: ["Fruits rouges", "Goudron"], o: { m: "web" } }, "R"); assert.equal(p.d, "Sec"); assert.equal(p.p, undefined); assert.deepEqual(p.m, ["Boisé"]); assert.deepEqual(p.a, ["Fruits rouges"]); assert.equal(p.o.a, "est");
});
test("un avis ne remplace ni le dos, ni une page, ni ton choix", () => {
  const moi = { d: "Doux", o: { d: "moi" } }, dos = { a: ["Agrumes"], o: { a: "dos" } }, est = { d: "Sec", a: ["Fleurs"], p: "Léger", x: 1 }, r = fondre({ ...moi, ...dos, o: { ...moi.o, ...dos.o } }, est, "B");
  assert.equal(r.d, "Doux"); assert.deepEqual(r.a, ["Agrumes"]); assert.equal(r.p, "Léger"); assert.equal(r.o.p, "est"); assert.equal(r.x, 1); assert.equal(fondre({ p: "", o: { p: "moi" } }, est, "B").p, "");
});
test("« lu en ligne » seulement si le mot est dans la page", () => {
  const pg = { t: "Domaine", u: "https://exemple.fr/v", c: "Un vin puissant, notes de cassis." }, r = prouver({ p: "Corsé", m: ["Boisé"], a: ["Fruits noirs", "Fleurs"] }, pg, "R");
  assert.equal(r.o.p, "web"); assert.equal(r.o.m, "est"); assert.deepEqual(r.a, ["Fruits noirs"]); assert.equal(r.k.u, pg.u); assert.equal(prouver({ d: "Sec" }, { t: "", u: pg.u, c: "Un demi-sec" }, "B").o.d, "est"); assert.equal(prouver({ d: "Sec" }, null, "B").o.d, "est");
});
test("le dos : arômes et douceur, sans prendre les plats pour des arômes", () => {
  const r = duDos("arômes de cerise, bouche ronde", "demi-sec", "B"); assert.equal(r.d, "Demi-sec"); assert.equal(r.o.d, "dos"); assert.ok(r.a.includes("Fruits rouges")); assert.equal(depuisTexte("Idéal avec un dessert aux fruits rouges.", "R").a, undefined);
});
test("le nom dit la douceur, le cépage donne un repère signalé, jamais enregistré", () => {
  const w = V({ n: "Crémant Brut", c: "S" }); assert.equal(profil(w).d, "Brut"); assert.equal(profil(w).o.d, "nom"); const s = V({ tk: { cep: "Syrah" } }); assert.equal(profil(s).o.a, "hab"); assert.equal(s.si, undefined);
});
test("carafage : jamais de « vieux vin » pour un vin jeune déjà passé", () => {
  assert.equal(profil(V({ y: 2023, f: 2023, t: 2024, tk: { cep: "Gamay" } }), 2026).car, "Inutile"); assert.match(profil(V({ y: 1995, t: 2010 }), 2026).car, /^Non/); assert.match(profil(V({ c: "S" }), 2026).car, /bulles/); assert.equal(profil(V({ tk: { car: "Deux heures" } }), 2026).car, "Deux heures");
});
test("le goût reste dans le fichier, et la photo du dos recadrée aussi", () => {
  const to = "data:image/webp;base64,AAAA", w = V({ si: { d: "Doux", x: 1, o: { d: "moi" } }, to, tp: 1 }); assert.deepEqual(w.si, { o: { d: "moi" }, d: "Doux", x: 1 }); assert.equal(w.tp, 1); assert.equal(V({ tp: 1 }).tp, undefined);
  const C = creerCave(lire({ app: "ma-cave", v: 1, vins: { a: w } })); assert.deepEqual(C.vin("a").si, w.si);
});
test("plusieurs critères : l'un ou l'autre dans un groupe, tous les groupes ensemble", () => {
  const a = V({ c: "S", n: "Brut", si: { a: ["Agrumes"] } }), L = [{ k: "c", v: "S" }, { k: "c", v: "D" }]; assert.ok(repond(a, L)); assert.ok(!repond(a, [...L, { k: "gd", v: "Doux" }])); assert.ok(repond(a, [...L, { k: "gd", v: "Doux" }], "gd")); assert.ok(repond(a, [])); assert.deepEqual(valeursDe(a, "ga"), ["Agrumes"]);
  assert.match(motsProfil(V({ c: "D" })), /vin doux/i);
});
test("un blanc doux va au dessert, pas un blanc sec", () => {
  const L = choisir("foie gras", [{ ...V({ n: "Sec", c: "B", si: { d: "Sec" } }), id: "s", b: 9 }, { ...V({ n: "Moel", c: "B", si: { d: "Moelleux" } }), id: "m", b: 9 }], 2026).L; if (L.length) assert.equal(L[0].w.n, "Moel");
  assert.equal(choisir("tarte aux pommes", [{ ...V({ n: "Moel", c: "B", si: { d: "Moelleux" } }), b: 9 }], 2026).L[0].w.n, "Moel");
});
test("degré et millésime impossibles : écartés", () => { assert.equal(bonDegre("13,5 % vol"), "13,5"); assert.equal(bonDegre("75"), ""); assert.equal(bonDegre(""), ""); assert.equal(bonneAnnee(2090), 0); assert.equal(bonneAnnee(2019), 2019); });
test("le goût ajouté tout seul n'empêche pas un import plus complet de corriger la fiche", () => {
  const v = V({ r: "Languedoc", u: 1 }), w = V({ ...avecGout({ ...v, u: 1 }, { d: "Sec", x: 1, o: {} }), u: 9 }), x = { app: "ma-cave", v: 1, complement: 1, vins: { a: { r: "Roussillon" } } };
  assert.equal(completer({ vins: { a: w } }, x)[0][1].r, "Roussillon"); assert.equal(completer({ vins: { a: { ...w, r: "Corbières" } } }, x).length, 0);
});
