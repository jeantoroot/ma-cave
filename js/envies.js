// La liste à acheter : les envies repérées en magasin (champ sh d'une fiche sans bouteille) et les vins à reprendre (rp).
// Une envie n'a aucune bouteille : elle ne compte donc ni dans la cave, ni dans l'apogée, ni dans les statistiques.
import { prixEnLigne } from "./donnees.js";
import { genre } from "./boissons.js";

/** Repérée, mais jamais achetée : aucune bouteille, ni en cave ni sortie. */
export const estEnvie = (C, w) => !!w && !w.del && !!w.sh && !C.toutes().some(b => b.w === w.id);
export function envies(C) { const S = new Set(C.toutes().map(b => b.w)); return Object.values(C.etat.vins).filter(w => !w.del && w.sh && !S.has(w.id)).sort((a, b) => b.sh.d - a.sh.d || (a.id < b.id ? -1 : 1)); }
/** Une seule liste, deux catégories. g : un seul univers, sinon tout. */
export function aAcheter(C, g) {
  const E = envies(C), ids = new Set(E.map(w => w.id)), n = id => C.enCave(id).length, bon = w => g === undefined || genre(w) === g;
  return { envies: E.filter(bon), reprendre: Object.values(C.etat.vins).filter(w => !w.del && w.rp && !ids.has(w.id) && bon(w)).sort((a, b) => n(a.id) - n(b.id) || a.n.localeCompare(b.n)) };
}

const pareil = .1;
/** Le prix du magasin face au prix vu en ligne. Rien s'il en manque un. pc : écart en %, an : la page parle d'une autre année, flou : elle ne dit pas l'année. */
export function comparer(w) {
  const p = w?.sh?.v, l = w && prixEnLigne(w); if (!p || !l?.v) return null;
  const r = (p - l.v) / l.v; return { p, l, pc: Math.round(r * 100), e: r < -pareil ? "bas" : r <= pareil ? "juste" : r < .5 ? "haut" : "loin", an: !w.zb && l.y && w.y && l.y !== w.y ? l.y : 0, flou: !w.zb && !!w.y && !l.y };
}

const plat = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/,/g, ".");
/** Bière, spiritueux ou autre boisson : le prix d'une seule bouteille, et de cette contenance si la page en donne une. */
export function prixDuFormat(w, citation, page) {
  const t = plat(citation), titre = plat(page?.t), cl = s => [...s.matchAll(/(\d+(?:\.\d+)?)\s*(cl|ml|l|litres?)(?![a-z])/g)].map(m => Number(m[1]) * ({ cl: 1, ml: .1 }[m[2]] || 100)).filter(v => v >= 1 && v <= 500);
  if (!/€|\beuros?\b|\beur\b/.test(t + " " + plat(page?.c)) || /[$£]|\b(usd|gbp|chf)\b/.test(t)) return false;
  if (/\b(pack|lot|carton|caisse|coffret|fut|visite|verre|degustation)s?\b|\b\d+\s*(bouteilles|canettes|x)\b|\bx\s?\d+\b|\/\s*(l|litre|kg)\b|\b(le|au|par) litre\b/.test(t) || /\b(pack|lot|carton|caisse|coffret|fut)s?\b|\b\d+\s*x\s*\d+|\bx\s?\d+\b/.test(titre)) return false;
  const V = cl(t).length ? cl(t) : cl(titre); return !V.length || V.some(v => Math.abs(v - (w.cl || 75)) < 1);
}

/** Ce qui entre en cave. y, q, b : année, nombre et prix payé confirmés. photo : celle prise au retour, si elle montre une autre année. nl : lots lus sur la bouteille rapportée ; celui de la bouteille vue en magasin ne vaut pas pour elle.
    Une envie devient la bouteille achetée. Un vin à reprendre garde sa fiche, sauf pour une autre année : il lui faut la sienne. */
export function acheter(C, w, { y = w.y || 0, b = 0, photo = null, nl = null, id = "", autreMillesime, t = Date.now() }) {
  const env = estEnvie(C, w), autre = !w.zb && y !== (w.y || 0), m = w.sh?.m || "", net = env ? autreMillesime(w, { ...w, y, tz: y ? 0 : w.tz }) : w, note = b ? { b, h: [...(net.h || []).filter(() => env || !autre), { d: t, v: b, s: m || "Prix payé" }] } : {}, chez = m ? { pr: { q: "a", v: m } } : {};
  if (env) return { autre, id: w.id, L: [["vins", { ...net, ...note, ...chez, nl, tv: { d: t, s: "scan" }, ...(photo || {}) }]] };
  if (!autre) return { autre, id: w.id, L: [["vins", { ...w, rp: 0, ...(b ? { h: note.h } : {}), ...(w.pr ? {} : chez) }]] };
  const n = { id, n: w.n, y, c: w.c, r: w.r, cl: w.cl, f: 0, t: 0, acc: w.acc, ean: w.ean, tk: { app: w.tk?.app || "" }, vg: { ...w.vg }, sh: w.sh, ...note, ...chez, tv: { d: t, s: "scan" }, ...(photo || {}) };
  return { autre, id, L: [["vins", n], ["vins", { ...w, rp: 0 }]] };
}
