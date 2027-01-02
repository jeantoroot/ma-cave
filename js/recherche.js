// La recherche d'une période de dégustation : ce qui reste à faire, où en est le lot, et la source en une ligne.
// Règle : on cherche toujours ce qui est publié avant d'estimer. w.fw = date de la dernière recherche en ligne, même sans résultat.
import { motsForts, anDuTitre } from "./memevin.js";
import { socle } from "./appellations.js";
import { PAS_VIGNERON } from "./relais.js";

const SURES = ["moi", "dos", "web"];
/** Reste-t-il à chercher ce vin ? Sans recherche en ligne installée, l'avis de l'IA suffit. */
export const due = relais => w => !!w && !w.del && !w.todo && !w.zb && !!w.n && !SURES.includes(w.fe) && (relais ? !w.fw : !w.fo);

const demain = t => { const d = new Date(t); d.setHours(24, 10, 0, 0); return d.getTime(); };
/** Après un refus : quand reprendre, et si c'est ce vin qui pose problème. Une limite ou une coupure n'est jamais la faute du vin. */
export function reprise(code, t = Date.now()) {
  const min = { reseau: 1, minute: 2, cle: 60, jeton: 60, jour: 180, acces: 30, panne: 30, lent: 10, indispo: 30 }[code];
  return { a: code === "jourRelais" || code === "mois" ? demain(t) : min ? t + min * 6e4 : 0, vin: !["reseau", "minute", "cle", "jeton", "jour", "jourRelais", "mois"].includes(code) };
}
/** Un vin qui échoue repasse plus tard, de plus en plus tard, et n'est jamais oublié. */
export const report = (n, t = Date.now()) => t + [.5, 3, 24, 168][Math.min(n, 3)] * 36e5;

const ATTENTES = { jourRelais: "Limite gratuite du jour atteinte. Ça reprend tout seul demain.", mois: "Recherches gratuites du mois épuisées. Ça reprendra tout seul.", jour: "L'IA gratuite a atteint sa limite du jour. Ça reprend tout seul dans quelques heures.", reseau: "Pas de réseau. Ça reprend tout seul.", cle: "La clé est refusée. Regarde dans Compte." };
/** Avancement du lot : { i, n, p (en pause), m (phrase) }, ou rien. */
export function avance(R, vin, relais, t = Date.now()) {
  if (!R.lot) return null; const V = R.lot.ids.map(vin).filter(w => w && !w.del), i = V.filter(w => !due(relais)(w)).length; if (!V.length || i === V.length) return null;
  return { i, n: V.length, p: !!R.lot.p, m: R.lot.p ? "En pause. Ce qui est fait est gardé." : R.suiteApres > t ? ATTENTES[R.suiteM] || "La recherche est occupée. Ça reprend tout seul." : "Garde l'appli ouverte. Si tu la fermes, ça reprendra là où c'en était." };
}

const GUIDES = [["hachette-vins.com", "le Guide Hachette"], ["larvf.com", "La Revue du vin de France"], ["bettanedesseauve.com", "Bettane et Desseauve"], ["idealwine", "iDealwine"], ["decanter.com", "Decanter"], ["jancisrobinson.com", "Jancis Robinson"], ["jamessuckling.com", "James Suckling"], ["winespectator.com", "Wine Spectator"], ["wineenthusiast.com", "Wine Enthusiast"], ["viniou", "les utilisateurs de Viniou"], ["vivino.com", "Vivino"], ["vinatis.com", "Vinatis"]];
const hote = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
/** La source en quelques mots : vigneron, guide, ou nom du site. */
export function nomSource(w, p) {
  const h = hote(p?.u); if (!h) return ""; const G = GUIDES.find(([d]) => h === d || h.endsWith("." + d) || !d.includes(".") && h.split(".").includes(d)); if (G) return G[1];
  const nu = h.replace(/[^a-z0-9]/g, ""), sien = w.vg?.url && hote(w.vg.url) === h || !PAS_VIGNERON.test(h) && motsForts(w.vg?.nom || "").some(m => m.length > 4 && nu.includes(m)); return sien ? "le vigneron" : h;
}
export const jourDe = t => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
/** Une ligne, sans pavé : d'où vient la période. file : le vin attend son tour. */
export function origine(w, { relais = false, file = false } = {}) {
  const ok = !!(w.t || w.tw), S = socle(w), base = `${w.y ? "le millésime" : "l'appellation"} et ${w.tk?.cep || w.dos?.cep ? "les cépages" : "le type de vin"}`, est = S.ok ? `Estimation d'après ${base}.` : `Estimation fragile : ${S.m}.`;
  if (ok && w.fe === "moi") return "Période que tu as notée."; if (ok && w.fe === "dos") return "Lue au dos de la bouteille.";
  if (ok && w.fe === "web") { const s = nomSource(w, w.fs?.[0]), a = anDuTitre(w.fs?.[0]); return `Trouvée en ligne${s ? ` : ${s}` : ""}${a && w.y && a !== w.y ? `, pour le millésime ${a}` : ""}.`; }
  if (w.fw || w.fs?.length) return ok ? `${est} Rien de publié pour ce vin.` : `Rien trouvé${S.ok ? "" : `, et ${S.m} : pas d'estimation`}. Tu peux noter la période toi-même.`;
  const attente = file ? "Recherche en ligne en attente." : relais ? "Pas encore cherchée en ligne." : "Sans recherche en ligne."; return ok ? `${est} ${attente}` : S.ok ? attente : `${S.m[0].toUpperCase() + S.m.slice(1)}. ${attente}`;
}
