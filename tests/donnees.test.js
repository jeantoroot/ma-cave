import test from "node:test"; import assert from "node:assert/strict";
import { creerCave, fusionner, vide, lire, ecrire, csv, stade } from "../js/donnees.js";
const V = (id, u, n = "Domaine Test") => ({ id, u, n, y: 2020, cl: 75, c: "R", r: "", f: 0, t: 0, h: [], acc: [], fs: [] });
const copie = e => JSON.parse(JSON.stringify(e));
test("deux téléphones convergent, dans les deux sens", () => {
  const a = vide(); a.vins.x = V("x", 5, "Ancien"); a.vins.a = V("a", 5); const b = copie(a);
  b.vins.x = V("x", 9, "Nouveau"); a.bts.z = { id: "z", u: 7, w: "a", k: "", s: null }; b.vins.a = { id: "a", del: 1, u: 8 };
  const a2 = copie(a), b2 = copie(b); assert.deepEqual(fusionner(a2, b), { change: true, retard: true }); fusionner(b2, a);
  assert.deepEqual(a2, { ...b2, bts: a2.bts }); assert.deepEqual(a2.bts, b2.bts); assert.equal(a2.vins.x.n, "Nouveau"); assert.ok(a2.vins.a.del);
  assert.deepEqual(fusionner(a2, b2), { change: false, retard: false });
});
test("deux sorties simultanées du même vin comptent toutes les deux", () => {
  const e = vide(); e.vins.a = V("a", 1); e.bts.p = { id: "p", u: 1, w: "a", k: "", s: null }; e.bts.q = { id: "q", u: 1, w: "a", k: "", s: null };
  const f = copie(e); creerCave(e).poser([["bts", { ...e.bts.p, s: { d: 1 } }]]); creerCave(f).poser([["bts", { ...f.bts.q, s: { d: 2 } }]]);
  fusionner(e, f); assert.equal(creerCave(e).enCave().length, 0); assert.equal(creerCave(e).sorties().length, 2);
});
test("une place prise deux fois : l'autre bouteille est à ranger", () => {
  const e = vide(); e.vins.a = V("a", 1); e.cas.c = { id: "c", u: 1, n: "C", cols: 2, rows: 2 };
  e.bts.p = { id: "p", u: 1, w: "a", k: "c:0:0", s: null }; e.bts.q = { id: "q", u: 2, w: "a", k: "c:0:0", s: null }; e.bts.r = { id: "r", u: 2, w: "a", k: "c:5:0", s: null };
  const C = creerCave(e); assert.equal(C.plan()["c:0:0"].id, "q"); assert.deepEqual(C.aRanger().map(b => b.id), ["p", "r"]);
});
test("annuler rétablit et se synchronise", () => {
  const e = vide(); e.vins.a = V("a", 1); const C = creerCave(e), u = C.poser([["vins", { ...e.vins.a, n: "B" }], ["vins", V("n", 0)]]);
  const f = copie(e); u(); assert.equal(e.vins.a.n, "Domaine Test"); assert.equal(C.vin("n"), null); fusionner(f, e); assert.equal(f.vins.a.n, "Domaine Test");
});
test("la clé d'IA ne sort pas dans un export", () => {
  const e = vide(); e.reg.ia = { id: "ia", v: "SECRET", u: 1 }; assert.ok(!ecrire(e).includes("SECRET")); assert.equal(lire(ecrire(e, true)).reg.ia.v, "SECRET");
});
test("un fichier abîmé ou hostile est nettoyé", () => {
  assert.throws(() => lire("{}")); assert.throws(() => lire("pas du json"));
  const e = lire(JSON.stringify({ app: "ma-cave", v: 1, vins: { a: { n: "A", ph: "javascript:1", fs: [{ t: "x", u: "javascript:1" }] }, "b\"><img": { n: "B" } } }));
  assert.equal(e.vins.a.ph, ""); assert.deepEqual(e.vins.a.fs, []); assert.equal(Object.keys(e.vins).length, 1);
});
test("csv et stades", () => {
  const e = vide(); e.vins.a = V("a", 1, "=1+1"); e.bts.p = { id: "p", u: 1, w: "a", k: "", s: null }; assert.ok(csv(creerCave(e)).includes("\"'=1+1\""));
  assert.equal(stade({ f: 2020, t: 2025 }, 2026), "past"); assert.equal(stade({ f: 2020, t: 2026 }, 2026), "ok"); assert.equal(stade({ f: 2028, t: 2030 }, 2026), "wait"); assert.equal(stade({}, 2026), "unk");
});
test("une fiche enregistrée revient identique du fichier", () => {
  const e = vide(), C = creerCave(e); C.poser([["vins", { id: "a", n: "A" }], ["bts", { id: "b", w: "a" }], ["cas", { id: "c", n: "C", cols: 6, rows: 3 }], ["reg", { id: "ia", v: "k" }]]);
  assert.deepEqual(fusionner(e, lire(ecrire(e, true))), { change: false, retard: false });
});

test("un prix en ligne n'écrase jamais un prix noté", async () => {
  const { valeur, prixNote, prixEnLigne, prixAncien } = await import("../js/donnees.js"), px = { v: 30, d: 5, s: "Page", u: "https://a.fr/", y: 0 }, w = { n: "A", b: 0, h: [{ d: 1, v: 12, s: "Oeni" }], px, pd: 5 };
  assert.equal(valeur(w), 12); assert.equal(prixNote(w).v, 12); assert.equal(prixEnLigne(w).v, 30); assert.equal(valeur({ ...w, h: [] }), 30); assert.equal(valeur({ ...w, h: [], b: 9 }), 9);
  assert.equal(prixAncien(w), true); assert.equal(prixAncien({ n: "A", h: [], px: null, pd: Date.now() }), false); assert.equal(prixAncien({ n: "A", h: [], px: null, pd: 0 }), true);
});

test("une fiche reprend de la cave ce qui est commun, pas ce qui change selon la cuvée", async () => {
  const { heriter, valeursDe, memeValeur } = await import("../js/donnees.js"), V = (id, n, o = {}) => ({ id, n, y: 2020, r: "", tk: { app: "", cep: "" }, vg: { nom: "", com: "", txt: "", url: "" }, ...o });
  const a = V("a", "Domaine Truc Rosé", { r: "Loire", tk: { app: "Chinon", cep: "Cabernet franc 100 %" }, vg: { nom: "Domaine Truc", com: "Panzoult", txt: "", url: "https://truc.fr/" } });
  const n = heriter(V("b", "Domaine Truc Vieilles Vignes"), [a]); assert.equal(n.vg.nom, "Domaine Truc"); assert.equal(n.vg.url, "https://truc.fr/"); assert.equal(n.r, "Loire"); assert.equal(n.tk.app, ""); assert.equal(n.tk.cep, "");
  assert.equal(heriter(V("c", "Le Clos, Chinon"), [a]).r, "Loire"); assert.equal(heriter(V("d", "Autre chose"), [a]).r, "");
  assert.equal(heriter(V("e", "Domaine Truc", { r: "Alsace" }), [a]).r, "Alsace");
  assert.deepEqual(valeursDe({ tk: { cep: "Merlot 60 %, Cabernet franc (40%)" } }, "cep"), ["Merlot", "Cabernet franc"]); assert.ok(memeValeur({ tk: { app: "AOC Chinon" } }, "app", "chinon"));
});

test("une meilleure image du web remplace l'ancienne, jamais une photo à soi", async () => {
  const { completer, lire } = await import("../js/donnees.js"), A = "data:image/webp;base64,AAAA", B = "data:image/webp;base64,BBBB", pw = { t: "Page", u: "https://a.fr/", y: 0 };
  const etat = p => lire({ app: "ma-cave", v: 1, vins: { a: { id: "a", u: 5, n: "X", ph: A, ...p } }, bts: {}, cas: {}, reg: {} }), f = r => ({ app: "ma-cave", v: 1, complement: 1, vins: { a: { ph: B, pw, ...r } } });
  assert.equal(completer(etat({ pw }), f({ rem: 1 }))[0][1].ph, B); assert.equal(completer(etat({ pw }), f({})).length, 0); assert.equal(completer(etat({}), f({ rem: 1 })).length, 0); assert.equal(completer(etat({ ph: B, pw }), f({ rem: 1 })).length, 0);
});
test("tournée des photos : ordre des casiers, sans les vins déjà photographiés", async () => {
  const { tournee } = await import("../js/photos.js"), V = [{ id: "a", n: "A" }, { id: "b", n: "B", ph: "x", pw: { u: 1 } }, { id: "c", n: "C", ph: "x" }, { id: "d", n: "D" }];
  const C = { casiers: () => [{ id: "k" }], zones: () => [], fiches: () => V, enCave: () => [1], plan: () => ({ "k:3:1": { w: "a" }, "k:1:0": { w: "b" }, "k:0:0": { w: "c" } }) };
  assert.deepEqual(tournee(C).map(x => x.w.id), ["b", "a", "d"]);
});
test("photos à lui par fichier : remplacent une image du web, jamais la sienne ; ajouts sans doublon", async () => {
  const { lire, completer, ajouts } = await import("../js/donnees.js"), im = k => "data:image/jpeg;base64," + k.repeat(40), V = { a: { id: "a", u: 5, n: "A", ph: im("A"), pw: { u: "https://a.fr/", s: "a.fr" }, ean: ["3760000000000"] }, b: { id: "b", u: 5, n: "B", ph: im("B"), to: im("C") }, s: { id: "s", u: 9, del: 1 } }, E = lire({ app: "ma-cave", v: 1, vins: V });
  const x = { u: 1, moi: 1, ph: im("N"), pf: 1, to: im("D"), ean: ["3770000000004"] }, f = { app: "ma-cave", v: 1, complement: 1, vins: { a: { id: "a", n: "A", ...x }, b: { id: "b", n: "B", ...x } } }, R = Object.fromEntries(completer(E, f).map(([, w]) => [w.id, w]));
  assert.ok(E.vins.a.pw); assert.equal(R.a.ph, im("N")); assert.ok(!R.a.pw); assert.equal(R.a.to, im("D")); assert.equal(R.a.ean.length, 2); assert.equal(R.b.ph, im("B")); assert.equal(R.b.to, im("C")); assert.equal(completer({ ...E, vins: { ...E.vins, ...R } }, f).length, 0);
  const A = ajouts(E, { vins: { a: { id: "a", u: 1, n: "A" }, s: { id: "s", u: 1, n: "S" }, n: { id: "n", u: 1, n: "N" } }, bts: { n1: { id: "n1", u: 1, w: "n" }, s1: { id: "s1", u: 1, w: "s" }, a1: { id: "a1", u: 1, w: "a" } } }); assert.deepEqual(A.map(([t, o]) => t + o.id), ["vinsn", "btsn1", "btsa1"]);
});
test("corrections validées : remplacent, vident ce qui tenait à l'ancienne année, jamais ce qu'il a noté", async () => {
  const { lire, corrections } = await import("../js/donnees.js"), V = { a: { id: "a", u: 5, n: "A", y: 2023, f: 2025, t: 2030, fe: "est", px: { v: 9, d: 5, s: "x", u: "https://x.fr/" }, h: [{ d: 1, v: 7, s: "achat" }, { d: 2, v: 9, s: "x", u: "https://x.fr/" }], tk: { app: "Vieille", deg: "13" } }, b: { id: "b", u: 5, n: "B", y: 2021, f: 2024, t: 2026, fe: "moi" }, c: { id: "c", u: 5, n: "C", y: 2020 } };
  const E = lire({ app: "ma-cave", v: 1, vins: V, bts: { 1: { id: "1", u: 1, w: "a" }, 2: { id: "2", u: 1, w: "b" } } }), K = { a: { y: 2021, app: "Neuve", deg: "12,5 %" }, b: { y: 0, tz: 1 }, c: { y: 1999 }, zz: { y: 1 } }, r = corrections(E, K);
  assert.deepEqual(Object.keys(r.V), ["a", "b"]); assert.equal(r.V.a.y, 2021); assert.equal(r.V.a.t, 0); assert.equal(r.V.a.px, null); assert.deepEqual(r.V.a.h.map(p => p.v), [7]); assert.equal(r.V.a.tk.app, "Neuve"); assert.equal(r.V.b.t, 2026); assert.equal(r.V.b.tz, 1); assert.equal(r.T.length, 4);
  const F = lire({ app: "ma-cave", v: 1, vins: { ...E.vins, ...r.V }, bts: E.bts }); assert.equal(corrections(F, K).T.length, 0);
});
test("import : la période du dos remplace une estimation ou une page, jamais la sienne ; un sans millésime le reste", async () => {
  const { lire, completer } = await import("../js/donnees.js"), V = (fe, x = {}) => ({ u: 5, n: "A", y: 2015, f: 2020, t: 2024, fe, ...x }), E = lire({ app: "ma-cave", v: 1, vins: { a: V("est"), b: V("web"), c: V("moi"), d: V("est", { y: 0, tz: 1 }) } }), x = { u: 1, n: "A", y: 2015, f: 2030, t: 2035, fe: "dos" };
  const R = Object.fromEntries(completer(E, { app: "ma-cave", v: 1, vins: { a: x, b: x, c: x, d: { u: 1, n: "A", y: 2021 } } }).map(([, w]) => [w.id, w])); assert.equal(R.a.t, 2035); assert.equal(R.b.t, 2035); assert.ok(!R.c || R.c.t === 2024); assert.ok(!R.d || !R.d.y);
});
test("millésime changé à la main : ce qui venait de l'ancienne année s'en va, ce qu'il a noté reste", async () => {
  const { autreMillesime } = await import("../js/donnees.js"), u = "https://x.fr/", w = { id: "a", y: 2018, f: 2020, t: 2024, fe: "web", fs: [{ t: "x", u }], oa: { y: 2018, s: "Guide", u, t: "Bien." }, px: { v: 9, d: 5, s: "x", u }, pd: 5, od: 5, or: [{ d: "Or", s: "Concours", u }, { d: "Argent", s: "Photo", im: 1 }], h: [{ d: 1, v: 7, s: "achat" }, { d: 2, v: 9, s: "x", u }] };
  const n = autreMillesime(w, { ...w, y: 2019 }); assert.deepEqual([n.y, n.f, n.t, n.fe, n.oa, n.px, n.pd, n.od, n.fs.length], [2019, 0, 0, "", null, null, 0, 0, 0]); assert.deepEqual([n.or.map(p => p.d), n.h.map(p => p.v)], [["Argent"], [7]]);
  const m = autreMillesime(w, { ...w, y: 2019, fe: "moi", f: 2025, t: 2030, po: { f: 2020, t: 2024, e: "web" } }); assert.deepEqual([m.f, m.t, m.fe, m.po], [2025, 2030, "moi", null]);
  const o = { ...w, n: "Autre nom" }; assert.equal(autreMillesime(w, o), o); const s = { ...w, y: 0, tz: 1 }; assert.equal(autreMillesime({ ...w, y: 0 }, s), s); const b = { ...w, zb: { g: "b" }, y: 2019 }; assert.equal(autreMillesime(w, b), b);
});
