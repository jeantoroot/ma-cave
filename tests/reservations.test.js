import { test } from "node:test"; import assert from "node:assert/strict";
import { creerCave, lire, ecrire, vide, fusionner, completer, valeur } from "../js/donnees.js";
import * as R from "../js/reservations.js";
const cave = () => { const e = lire({ app: "ma-cave", v: 1, vins: { a: { id: "a", u: 1, n: "Clos du Test", y: 2020, c: "R" }, b: { id: "b", u: 1, n: "Domaine Essai", y: 2022, c: "B" } }, bts: { a1: { id: "a1", u: 1, w: "a", k: "c:0:0" }, a2: { id: "a2", u: 1, w: "a", k: "c:1:0" }, b1: { id: "b1", u: 1, w: "b", k: "" } }, cas: { c: { id: "c", u: 1, n: "Casier", cols: 4, rows: 2 } } }); return creerCave(e); };
const f = (...L) => ({ format: "reservations", reservations: L }), r = (i, b, x = {}) => ({ reservation_id: i, bouteille_id: b, vin_id: b[0], cuvee: "Vin " + b, date: "2031-04-13", occasion: "Pâques", statut: "reservee", accord_et_notes: "Agneau", ...x });
const passer = (C, brut) => { const x = R.importerResas(C, brut); if (x.L.length) C.poser(x.L); return x; };
test("un fichier réserve la bonne bouteille, sans toucher au stock ni au rangement", () => {
  const C = cave(), x = passer(C, f(r("p-1", "a1"))); assert.equal(x.neuves, 1); assert.deepEqual(C.etat.bts.a1.xr, { o: "Pâques", d: "2031-04-13", t: "Agneau", i: "p-1" });
  assert.equal(C.enCave().length, 3); assert.equal(C.etat.bts.a1.k, "c:0:0"); assert.equal(R.libres(C, "a").length, 1); assert.equal(R.toutReserve(C, "a"), false);
});
test("le même fichier redonné ne crée aucun doublon", () => {
  const C = cave(), F = f(r("p-1", "a1"), r("p-2", "b1"), r("p-2", "b1")); passer(C, F); const x = passer(C, F); assert.deepEqual([x.L.length, x.neuves, x.pareilles], [0, 0, 3]); assert.equal(R.reservees(C).length, 2);
});
test("un fichier corrigé met à jour, sauf ce qui a été changé, annulé ou ouvert dans l'appli", () => {
  const C = cave(); passer(C, f(r("p-1", "a1"), r("p-2", "a2"), r("p-3", "b1")));
  assert.equal(passer(C, f(r("p-1", "a1", { date: "2031-04-20" }))).changees, 1); assert.equal(C.etat.bts.a1.xr.d, "2031-04-20");
  C.poser([["bts", R.poser(C.etat.bts.a1, { o: "Anniversaire", d: "", t: "" })], ["bts", R.liberer(C.etat.bts.a2)], ["bts", { ...C.etat.bts.b1, s: { d: 5, w: "Bue" } }]]);
  const x = passer(C, f(r("p-1", "a1"), r("p-2", "a2"), r("p-3", "b1"))); assert.deepEqual([x.L.length, x.gardees], [0, 3]); assert.equal(C.etat.bts.a1.xr.o, "Anniversaire"); assert.equal(R.active(C.etat.bts.a2), false);
});
test("ce qui ne correspond pas est laissé de côté et expliqué", () => {
  const C = cave(); C.poser([["bts", { ...C.etat.bts.a2, s: { d: 5 } }], ["bts", R.poser(C.etat.bts.b1, { o: "Noël", d: "", t: "" })]]);
  const x = passer(C, f(r("1", "zz"), r("2", "a1", { vin_id: "b" }), r("3", "a2"), r("4", "b1"), r("", "a1"), r("6", "a1", { statut: "annulee" }), null)); assert.equal(x.L.length, 0); assert.equal(x.refus.length, 7); assert.equal(C.etat.bts.b1.xr.o, "Noël");
});
test("une réservation survit au fichier, et à une ancienne version de l'appli à date égale", () => {
  const C = cave(); passer(C, f(r("p-1", "a1"))); const e = lire(ecrire(C.etat)); assert.deepEqual(e.bts.a1.xr, C.etat.bts.a1.xr);
  const vieux = lire(ecrire(e)); delete vieux.bts.a1.xr; fusionner(vieux, e); assert.ok(vieux.bts.a1.xr); const x = vide(); fusionner(x, e); assert.ok(x.bts.a1.xr);
});
test("on prend d'abord une bouteille libre, ou celle réservée pour aujourd'hui", () => {
  const C = cave(), auj = new Date().toLocaleDateString("sv"); C.poser([["bts", R.poser(C.etat.bts.a1, { o: "Noël", d: "2031-12-25", t: "" })]]); assert.equal(R.aPrendre(C, "a").id, "a2"); assert.equal(R.aPrendre(C, "a", "c:0:0").id, "a1");
  C.poser([["bts", R.poser(C.etat.bts.a1, { o: "Fête", d: auj, t: "" })]]); assert.equal(R.aPrendre(C, "a").id, "a1");
});
test("dates, passé et ancienne réservation du vin", () => {
  assert.equal(R.quand({ o: "Dimanche", d: "2027-01-10" }, 2027), "Dimanche 10 janvier"); assert.equal(R.quand({ o: "Pâques", d: "2027-03-28" }, 2026), "Pâques, dimanche 28 mars 2027"); assert.equal(R.quand({ o: "noël", d: "" }), "Noël");
  const C = cave(); C.poser([["vins", { ...C.vin("a"), rv: "Noël" }], ["bts", R.poser(C.etat.bts.b1, { o: "", d: "2020-01-01", t: "" })]]); assert.equal(R.passee(C.etat.bts.b1), true); assert.equal(R.proches(C).length, 1);
  C.poser(R.reprendreAnciennes(C)); assert.equal(C.vin("a").rv, undefined); assert.equal(R.toutReserve(C, "a"), true); assert.equal(R.reprendreAnciennes(C).length, 0);
});
test("un prix en ligne importé reste derrière un prix noté", () => {
  const C = cave(); C.poser([["vins", { ...C.vin("a"), h: [{ d: 1, v: 9 }] }]]); const px = { v: 14, d: 50, s: "Clos du Test", u: "https://a.exemple/x" }, b = { app: "ma-cave", v: 1, complement: 1, vins: { a: { id: "a", n: "Clos du Test", px } } };
  C.poser(completer(C.etat, b)); assert.equal(C.vin("a").px.v, 14); assert.equal(valeur(C.vin("a")), 9); assert.equal(completer(C.etat, b).length, 0);
});
