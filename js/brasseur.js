// Ce que l'étiquette d'une bière ou d'une autre boisson ne dit pas, cherché en ligne : le producteur d'abord.
// Une seule recherche par boisson. Chaque valeur doit se lire dans une page qui parle bien d'elle, sinon la case reste vide.
import { norm } from "./donnees.js";
import { boissonSure, completerBoisson, devine } from "./boissons.js";
import { chercherPages } from "./collecte.js";

const plat = s => " " + norm(String(s || "")).replace(/[^a-z0-9]+/g, " ").trim() + " ";
const VAGUES = new Set("biere bieres beer beers bier brasserie brewery brouwerij artisanale bio de du des la le les l d et a au aux the of by cidre cidrerie distillerie distillery maison domaine cuvee bouteille cl".split(" "));
const mots = s => [...new Set(plat(s).trim().split(" ").filter(m => m.length > 1 && !VAGUES.has(m)))];
const hote = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } }, chemin = u => { try { return decodeURIComponent(new URL(u).pathname); } catch { return ""; } };
const QUOI = { b: "bière brasserie", a: "producteur", s: "distillerie producteur" };
const REPERES = ["% vol", "% alc", "alc.", "abv", "ibu", "ebu", "arôme", "aroma", "style", "°c", "amertume", "houblon", "dégustation", "notes de", "ans d'âge", "years old"];

/** Que manque-t-il qu'une page pourrait dire ? */
export const manque = w => !!w?.zb && !!w.n && (!w.tk?.deg || w.zb.t === "autre" || !w.zb.ar || !w.vg?.nom || !w.r || w.zb.g === "b" && !w.zb.i && !w.zb.m);
const styleDe = (g, s) => { const t = devine(g, s); return t === "autre" ? "" : t; };
/** Âge écrit : « 12 ans », « 12 years old », « 12 yo ». */
const ageDe = s => Number(plat(s).match(/ (\d{1,2}) (?:ans|years?|yo|y o) /)?.[1]) || 0, ageVoulu = w => w.zb.a || ageDe(w.n) || Number(plat(w.n).match(/ (\d{1,2}) /)?.[1]) || 0;
/** La page parle-t-elle de cette boisson ? Tout son nom dans le titre ou l'adresse ; seul le style peut n'être que dans le texte. Un autre style dans le titre : une autre boisson de la même maison. */
export function parleBoisson(w, p) {
  const g = w.zb.g, tete = plat(p.t + " " + hote(p.u) + " " + chemin(p.u)), M = mots(w.n), style = m => !!styleDe(g, m), nus = M.filter(m => !style(m)); if (!nus.length || !nus.every(m => tete.includes(` ${m} `))) return false;
  if (!M.filter(style).every(m => tete.includes(` ${m} `) || plat(p.c).includes(` ${m} `))) return false;
  if (g === "s") { const A = ageVoulu(w), P = ageDe(p.t); if (P !== A && (P || !plat(p.t).includes(` ${A} `) && ageDe(p.c) !== A)) return false; } // un autre âge : une autre bouteille
  const a = styleDe(g, p.t), b = styleDe(g, w.n) || (w.zb.t === "autre" ? "" : w.zb.t); return !a || !b || a === b;
}
/** Le site du producteur lui-même : son nom, ou celui de la boisson, est dans l'adresse du site. */
const sien = (w, p) => { const h = hote(p.u).replace(/[^a-z0-9]/g, ""); return mots(w.vg?.nom || "").concat(mots(w.n)).some(m => m.length > 4 && !styleDe(w.zb.g, m) && h.includes(m)); };
/** Les pages utiles, producteur en tête. */
export const tri = (w, L) => L.filter(p => parleBoisson(w, p)).sort((a, b) => sien(w, b) - sien(w, a)).slice(0, 5);

const nombre = s => Number(String(s ?? "").replace(",", ".").replace(/[^\d.]/g, "")) || 0, ecritNombre = n => Number.isInteger(n) ? n + "(?:[.,]0+)?" : String(n).replace(".", "[.,]") + "0*";
/** Une lecture par page, dans l'ordre : la première valeur vraiment écrite l'emporte. */
export function prouver(w, L, D) {
  const g = w.zb.g, r = { zb: { g }, tk: {}, vg: {}, de: {} };
  for (const d of [...(Array.isArray(D) ? D : [])].sort((a, b) => a.page - b.page)) {
    const p = L[d.page - 1]; if (!p || !parleBoisson(w, p)) continue; const t = plat(p.t + " " + p.c), dans = s => plat(s).trim().length > 2 && t.includes(plat(s)), note = k => { r.de[k] = { t: p.t, u: p.u }; };
    const deg = nombre(d.degre), ibu = Math.round(nombre(d.ibu)), st = dans(d.type) ? styleDe(g, d.type) : "", ar = String(d.aromes || "").split(/[,;]/).map(s => s.trim()).filter(dans).slice(0, 5).join(", ").slice(0, 120);
    if (!r.tk.deg && deg > 0 && deg <= (g === "s" ? 90 : 75) && new RegExp(`(^|[^\\d.,])${ecritNombre(deg)}\\s*(%|°(?!\\s*c))`, "i").test(p.c)) { r.tk.deg = String(deg).replace(".", ","); note("deg"); }
    if (g === "b" && !r.zb.i && ibu > 0 && ibu < 200 && new RegExp(`(^|\\D)${ibu}\\s*ibu|ibu\\W{0,4}${ibu}(\\D|$)`, "i").test(p.c)) { r.zb.i = ibu; note("i"); }
    if (!r.zb.t && st) { r.zb.t = st; note("t"); } if (!r.zb.ar && ar) { r.zb.ar = ar; note("ar"); }
    if (!r.vg.nom && dans(d.producteur)) { r.vg.nom = String(d.producteur).trim().slice(0, 100); note("vn"); } if (!r.r && dans(d.origine)) { r.r = String(d.origine).trim().slice(0, 80); note("r"); }
  } return r;
}
const lus = w => ({ deg: w.tk?.deg, i: w.zb.i, t: w.zb.t, ar: w.zb.ar, vn: w.vg?.nom, r: w.r });
/** La fiche complétée, seulement dans ses cases vides, avec la page de chaque groupe de valeurs. L'étiquette pourra toujours corriger ce qui vient du web. */
export function poserWeb(w, r, t = Date.now()) {
  if (w.zb.m && r.zb.i) r = { ...r, zb: { ...r.zb, i: 0 } }; // l'étiquette a déjà dit son amertume, en mots
  const n = completerBoisson(w, r, true), A = lus(w), B = lus(n), K = Object.keys(B).filter(k => A[k] !== B[k] && r.de[k]), v = { ...(w.zb.wb?.v || {}), ...Object.fromEntries(K.map(k => [k, String(B[k])])) }, S = [...(w.zb.wb?.s || []), ...K.map(k => r.de[k])].filter((x, i, L) => L.findIndex(y => y.u === x.u) === i).slice(0, 3);
  n.zb = boissonSure({ ...n.zb, wb: { d: t, v, s: S } }); return n;
}
/** Une recherche, gardée un temps sur l'appareil. */
export const pagesBoisson = (conf, w, { prix, ...o } = {}) => chercherPages(conf, w, { q: `${w.n}${w.vg?.nom && !mots(w.vg.nom).every(m => mots(w.n).includes(m)) ? " " + w.vg.nom : ""}${w.zb.a && !plat(w.n).includes(` ${w.zb.a} `) ? ` ${w.zb.a} ans` : ""} ${QUOI[w.zb.g] || ""} degré alcool style arômes${prix ? " prix" : ""}`, m: prix ? 20 : 15, x: prix ? ["€", ...REPERES] : REPERES }, o);
