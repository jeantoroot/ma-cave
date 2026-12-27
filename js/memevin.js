// Une page trouvée en ligne parle-t-elle vraiment de ce vin ? Une phrase exacte prise sur la page d'un autre produit ne vaut rien.
import { norm } from "./donnees.js";
import { appellation } from "./appellations.js";

const plat = s => " " + norm(String(s || "")).replace(/[^a-z0-9]+/g, " ").trim() + " ";
// Mots trop courants pour reconnaître un vin.
const VAGUES = new Set("de du des la le les l d et en a au aux un une the of by and di del dell della wine wines vin vins rouge blanc rose red white rosso bianco bio organic chateau ch domaine dom maison famille vignobles vignoble cave caves cuvee clos aoc aop igp pays appellation bouteille lidl millesime".split(" "));
export const motsForts = s => [...new Set(plat(s).trim().split(" ").filter(m => m.length > 1 && !VAGUES.has(m) && !/^(19|20)\d\d$/.test(m)))];
const adresse = u => { try { const x = new URL(u); return x.hostname.replace(/^www\./, "") + " " + decodeURIComponent(x.pathname); } catch { return ""; } };
const dans = (t, m) => t.includes(` ${m} `) || m.length > 4 && (t.includes(` ${m}s `) || m.endsWith("s") && t.includes(` ${m.slice(0, -1)} `));
const COULEURS = { rouge: "RSD", blanc: "BSDO", rose: "PSD" };

/** Vrai si le titre ou l'adresse de la page nomment ce domaine et cette cuvée, sans en nommer une autre. */
export function parleDe(w, page) {
  if (!page || !w?.n) return false; const M = motsForts(w.n), tete = plat(page.t + " " + adresse(page.u)), titre = plat(page.t); if (!M.length) return false;
  const vus = M.filter(m => dans(tete, m)).length;
  // Un nom court doit être complet. Un nom long peut perdre un mot sur quatre, comme le nom d'un groupement.
  if (vus < (M.length < 4 ? M.length : Math.ceil(M.length * .75))) return false;
  const siens = plat([w.n, w.vg?.nom, w.tk?.app, w.r].join(" "));
  // Une autre appellation, une autre cuvée ou une autre couleur dans le titre : c'est un autre vin.
  const a = appellation(page.t), mienne = appellation(w.tk?.app || "") || appellation(w.n); if (a && mienne && a.app !== a.r && !plat(mienne.app).includes(plat(a.app).trim()) && !plat(a.app).includes(plat(mienne.app).trim()) && !siens.includes(plat(a.app))) return false;
  if (["cuvee", "reserve", "vieilles vignes", "prestige", "tradition", "grand cru", "premier cru", "vendanges tardives", "grains nobles", "cremant"].some(m => titre.includes(` ${m} `) && !siens.includes(` ${m} `) && !(m === "cuvee" && new RegExp(` cuvee (${M.join("|")}) `).test(titre)))) return false;
  const C = Object.keys(COULEURS).filter(m => titre.includes(` ${m} `) && !siens.includes(` ${m} `)); return !(C.length === 1 && w.c && !COULEURS[C[0]].includes(w.c));
}
/** Un prix doit être en euros et celui d'une bouteille de ce format : ni un lot, ni une visite. */
export const prixDeBouteille = (w, citation, page) => { const t = plat(citation); return !/[$£]|\b(?:usd|gbp|chf|dkk|sek|pln)\b/i.test(citation) && /€|\beuros?\b|\beur\b/i.test(citation + " " + (page?.c || "")) && !/ (visite|visites|atelier|personne|personnes|carton|cartons|caisse|coffret|verre|adulte|entree|lot|lots) | (6|12|3|24) bouteilles | x ?(3|6|12) /.test(t) && ((w.cl || 75) !== 75 || !/ (magnum|jeroboam|demi bouteille|150 cl|37 5 cl|1 5 l) /.test(t)); };
/** Année écrite dans le titre de la page. */
export const anDuTitre = page => Number(/(?:^|\D)((?:19[5-9]|20[0-4])\d)(?:\D|$)/.exec(page?.t || "")?.[1]) || 0;

/** Reprend ce qui a déjà été enregistré avant ce contrôle. Renvoie la fiche corrigée, ou rien si tout est bon.
    Ses prix notés, sa période, ses corrections et les fiches préparées à la main ne sont pas concernés. */
export function nettoyer(w) {
  const n = { ...w }, P = w.fs || [], bon = p => parleDe(w, p); let v = 0;
  // Avant cette date, le script de recherche ne savait pas encore chercher les médailles : rien n'a vraiment été cherché.
  if (w.od && w.od < Date.UTC(2026, 11, 28) && !w.or?.length) { n.od = 0; v = 1; }
  if (w.px?.u && !bon({ t: w.px.s, u: w.px.u })) { n.px = null; n.pd = 0; v = 1; }
  // La page des caractéristiques n'est reprise que si c'est l'appli qui l'avait choisie, pas une fiche préparée à la main.
  if (w.fk?.u && [w.px?.u, ...(w.fw ? P.map(p => p.u) : [])].includes(w.fk.u) && !bon(w.fk)) { n.fk = null; n.fo = "est"; v = 1; }
  if (w.fw) {
    if (w.fe === "web" && /^« /.test(w.fx || "") && P[0] && !bon(P[0])) { Object.assign(n, { fe: "", f: 0, t: 0, fx: "", fs: [], fw: 0, fo: "est" }); if (w.tw) n.tw = null; v = 1; }
    if (w.po?.e === "web" && !(P[0] && bon(P[0]))) { n.po = null; v = 1; }
  }
  if (w.si?.k?.u && !bon(w.si.k)) { n.si = { ...w.si, k: undefined, o: Object.fromEntries(Object.entries(w.si.o).map(([k, o]) => [k, o === "web" ? "est" : o])) }; v = 1; }
  return v ? n : null;
}
