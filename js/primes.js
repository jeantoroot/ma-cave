// Médailles et étoiles. Rien n'est deviné : la page doit venir d'un concours ou d'un guide connu, et parler
// de ce vin, de cette cuvée, de ce millésime et de cette couleur. Au moindre doute, l'appli n'affiche rien.
import { norm } from "./donnees.js";

/** Sources acceptées : domaine, nom affiché, et où lire l'année de l'édition. */
const SOURCES = [
  ["hachette-vins.com", "Guide Hachette", /(?:edition|guide hachette(?: des)? vins) (20\d\d)/],
  ["concours-de-bordeaux.com", "Concours de Bordeaux", /(?:concours|palmares|medaille)[^.]{0,40}?(20\d\d)/],
  ["concoursmondial.com", "Concours Mondial de Bruxelles", /\/(?:results|resultats|ergebnisse)\/(20\d\d)\//],
  ["gilbertgaillard.com", "Concours Gilbert & Gaillard", /(?:challenge|concours|tasted in|deguste en)[^.]{0,20}?(20\d\d)/],
  ["concours-general-agricole.fr", "Concours Général Agricole", /(?:concours|palmares)[^.]{0,40}?(20\d\d)/],
  ["internationalwinechallenge.com", "International Wine Challenge", /challenge[^.]{0,20}?(20\d\d)/],
  ["decanter.com", "Decanter World Wine Awards", /\/dwwa\/(20\d\d)\//]
];
export const DOMAINES = SOURCES.map(s => s[0]);
export const sourceSure = u => { try { const x = new URL(u), h = x.hostname; return x.protocol === "https:" && SOURCES.find(([d]) => h === d || h.endsWith("." + d)) || null; } catch { return null; } };

const plat = s => norm(String(s || "")).replace(/[^a-z0-9]+/g, " ").trim();
// Mots qui ne distinguent pas une cuvée d'une autre.
const VAGUES = new Set("de du des la le les l d et en a au aux the of by wine vin vins rouge blanc rose red white chateau ch domaine dom maison famille cuvee cave igp aoc aop pays".split(" "));
const mots = s => plat(s).split(" ").filter(m => m && !VAGUES.has(m) && !/^(19|20)\d\d$/.test(m));

const MEDAILLES = [["double gold|grand gold|grande medaille d or|double or|grand or", "Grande médaille d'or"], ["gold|or", "Médaille d'or"], ["silver|argent", "Médaille d'argent"], ["bronze", "Médaille de bronze"]];
/** La distinction écrite sur la page. Deux médailles différentes sur la même page : on ne sait pas laquelle, donc aucune. */
function distinction(domaine, texte) {
  if (domaine === "hachette-vins.com") { const m = /a obtenu la note de ([123]) etoiles?/.exec(texte); return m ? `${m[1]} étoile${m[1] > 1 ? "s" : ""}` : ""; }
  const V = new Set();
  for (const m of texte.matchAll(/\b(grande medaille d or|double or|grand or)\b|\bmedaille (?:d |de )?(or|argent|bronze)\b|\b(double gold|grand gold|gold|silver|bronze) medal\b/g)) V.add(MEDAILLES.find(([r]) => new RegExp(`^(${r})$`).test(m[1] || m[2] || m[3]))[1]);
  return V.size === 1 ? [...V][0] : "";
}

/** La page parle-t-elle exactement de ce vin ? Le titre doit porter tout son nom, son année, et aucune autre cuvée. */
function memeVin(w, x) {
  if (!w.y || !w.n) return false;
  const titre = String(x.t || ""), an = new RegExp(`(^|\\D)${w.y}(\\D|$)`), tete = plat(titre), avant = titre.split(new RegExp(`\\b${w.y}\\b`))[0].split(/ [-–•|:] /)[0], url = plat(decodeURIComponent(new URL(x.u).pathname));
  if (!an.test(titre) && !new RegExp(`(^| )${w.y}( |$)`).test(url)) return false;
  const ici = new Set([...tete.split(" "), ...url.split(" ")]), siens = mots(w.n), connus = new Set([w.n, w.vg?.nom, w.tk?.app, w.r].flatMap(mots));
  if (!siens.length || !siens.every(m => ici.has(m)) || mots(avant).some(m => !connus.has(m))) return false;
  const vues = [...ici].filter(m => ["rouge", "blanc", "rose"].includes(m));
  return !vues.length || !w.c || vues.some(m => ({ rouge: "RSD", blanc: "BSDO", rose: "PSD" })[m].includes(w.c));
}

/** Distinctions prouvées parmi des pages trouvées : [{ d: "Médaille d'argent", s: "Concours de Bordeaux 2013", u }]. */
export function primesDans(w, L) {
  const R = [];
  for (const x of L || []) {
    const S = sourceSure(x?.u); if (!S) continue; let ok; try { ok = memeVin(w, x); } catch { ok = false; } if (!ok) continue;
    const texte = plat(x.t + " " + x.c), d = distinction(S[0], texte); if (!d) continue;
    const an = S[2].exec(texte)?.[1] || S[2].exec(x.u.toLowerCase())?.[1] || "";
    if (!R.some(r => r.d === d && r.s.startsWith(S[1]))) R.push({ d, s: (S[1] + " " + (an >= w.y ? an : "")).trim(), u: x.u });
  }
  return R.slice(0, 4);
}
/** Ajoute sans doublon : ce qui était déjà prouvé reste. */
export const joindre = (A = [], B = []) => [...A, ...B.filter(b => !A.some(a => a.u === b.u || a.d === b.d && a.s === b.s))].slice(0, 4);
/** À chercher : jamais fait, ou il y a presque un an. Sans millésime, aucune distinction ne peut être prouvée. */
export const aPrimer = w => !w.todo && !!w.n && !!w.y && !(w.od > Date.now() - 330 * 864e5);
/** Court, pour la fiche : « Argent, Concours de Bordeaux 2013 ». */
export const court = p => p.d.replace(/^Médaille (d'|de )/, "").replace(/^./, c => c.toUpperCase()) + ", " + p.s;
