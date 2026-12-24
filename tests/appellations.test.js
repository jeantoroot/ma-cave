import test from "node:test"; import assert from "node:assert/strict";
import { deduire, appellation, cepagesDuNom, manquantes } from "../js/appellations.js"; import { lire, completer, fusionner } from "../js/donnees.js";
const V = (n, c = "R", r = "", x = {}) => deduire({ n, c, r, ...x });
test("appellation, région et cépages habituels, sans IA", () => {
  let w = V("Dominique Piron Brouilly"); assert.deepEqual([w.tk.app, w.r, w.tk.cep, w.te], ["Brouilly", "Beaujolais", "Gamay", 1]);
  assert.equal(V("X Bourgogne Hautes Côtes de Beaune").tk.app, "Bourgogne Hautes-Côtes de Beaune"); assert.equal(V("Union de Saint-Emilion Grand Cru").tk.app, "Saint-Émilion grand cru");
  assert.equal(V("Marion Blanc de Blancs Champagne", "S").tk.cep, "Chardonnay"); assert.equal(V("Brut", "S", "Chinon").tk.app, "Chinon"); assert.equal(V("Vouvray", "").tk.cep, undefined);
});
test("un cépage écrit dans le nom n'est pas une estimation", () => {
  const w = V("Weck Pinot Gris", "B", "Alsace"); assert.equal(w.tk.cep, "Pinot gris"); assert.equal(w.te, undefined); assert.equal(cepagesDuNom("Purcari Viorica – Muscat Ottonel"), "Viorica, Muscat ottonel"); assert.equal(cepagesDuNom("Cabernet d'Anjou"), "");
});
test("on ne devine pas : région large, nom de domaine, valeur déjà notée", () => {
  assert.equal(V("Château Inconnu", "R", "Bordeaux").tk.app, undefined); assert.equal(appellation("Domaine de Fleurie rouge"), null); assert.equal(appellation("Château Margaux"), null);
  const w = V("Chinon", "R", "Ailleurs", { tk: { app: "Chinon", cep: "Cot" } }); assert.deepEqual([w.r, w.tk.cep, w.te], ["Ailleurs", "Cot", undefined]); assert.equal(V("Chinon", "R", "", { dos: { cep: "Cabernet" } }).tk.cep, undefined);
  assert.deepEqual(manquantes(V("Chinon")), ["millésime", "vigneron"]); assert.deepEqual(manquantes({ ...V("Chinon"), tz: 1 }), ["vigneron"]); assert.deepEqual(manquantes({ todo: 1 }), []);
});
test("un complément importé remplit les vides et les cépages estimés, pas le reste", () => {
  const f = v => ({ app: "ma-cave", v: 1, vins: { a: { id: "a", u: 5, n: "Clos", ...v } } }), e = lire(f({ te: 1, tk: { app: "Mien", cep: "Merlot" } }));
  const [[, n]] = completer(e, f({ tk: { app: "Autre", cep: "Malbec", deg: "13" }, vg: { nom: "Paul", url: "https://a.fr/" }, fo: "web", fk: { t: "Page", u: "https://a.fr/x" } }));
  assert.deepEqual([n.tk.app, n.tk.cep, n.tk.deg, !!n.te, n.vg.nom, n.fo, n.fk.u], ["Mien", "Malbec", "13", false, "Paul", "web", "https://a.fr/x"]);
  assert.equal(completer(lire(f({ tk: { cep: "Merlot" } })), f({ te: 1, tk: { cep: "Malbec" } })).length, 0); const [[, m]] = completer(lire(f({})), f({ te: 1, tk: { cep: "Malbec" } })); assert.equal(m.te, 1);
});
test("une ancienne version ne transforme pas une estimation en certitude", () => { const f = te => lire({ app: "ma-cave", v: 1, vins: { a: { u: 5, n: "Clos", te, tk: { cep: "Merlot" } } } }), x = f(1), y = f(0); assert.equal(fusionner(x, y).change, false); fusionner(y, x); assert.equal(y.vins.a.te, 1); });
