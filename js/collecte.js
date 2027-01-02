// Une recherche large par vin, qui sert à tout : période, prix, cépages, goût, médailles et avis.
// Une seconde, sur les guides et les concours, seulement si la première n'en a trouvé aucun pour ce vin.
// Les pages sont gardées un temps sur l'appareil : si l'IA est occupée, on ne repaie pas la recherche.
import { norm } from "./donnees.js";
import { pages, questionner } from "./relais.js";
import { parleDe, anDuTitre } from "./memevin.js";
import { DOMAINES, memeVin } from "./primes.js";
import { op } from "./stockage.js";

const JOUR = 864e5, GARDE = 30, PLACES = 25;
/** Guides et critiques reconnus dont on peut résumer l'avis. */
const CRITIQUES = [["hachette-vins.com", "Guide Hachette"], ["larvf.com", "La Revue du vin de France"], ["bettanedesseauve.com", "Bettane et Desseauve"], ["decanter.com", "Decanter"], ["jancisrobinson.com", "Jancis Robinson"], ["winespectator.com", "Wine Spectator"], ["wineenthusiast.com", "Wine Enthusiast"], ["jamessuckling.com", "James Suckling"]];
export const GUIDES = [...new Set([...DOMAINES, ...CRITIQUES.map(c => c[0])])];
/** Mots autour desquels le script garde un passage de la page. */
const REPERES = ["garde", "apogée", "à boire", "consommer", "drink", "€", "cépage", "assemblage", "étoile", "médaille", "medal", "°c", "% vol", "carafe", "dégustation", "robe ", "nez "];

const critique = u => { try { const x = new URL(u), h = x.hostname; return x.protocol === "https:" && CRITIQUES.find(([d]) => h === d || h.endsWith("." + d))?.[1] || ""; } catch { return ""; } };
/** Cette page de guide parle-t-elle de ce vin, et de cette année ? Un vin sans millésime ne prend pas l'avis d'un vin daté. */
const avisSur = (w, p) => !!critique(p?.u) && parleDe(w, p) && (w.y ? memeVin(w, p) : !anDuTitre(p));

const memoire = { lire: () => op("readonly", s => s.get("pages")), ecrire: v => op("readwrite", s => s.put(v, "pages")) };
const cle = w => `${w.n}|${w.y || 0}`;
async function retenir(M, id, x) {
  try { const T = { ...(await M.lire() || {}), [id]: x }, t = Date.now(); await M.ecrire(Object.fromEntries(Object.entries(T).filter(([, v]) => v.d > t - GARDE * JOUR).sort((a, b) => b[1].d - a[1].d).slice(0, PLACES))); } catch { /* sans mémoire, la recherche marche quand même */ }
}
const unir = (A, B) => [...A, ...B.filter(b => !A.some(a => a.u === b.u))];

/** Combien de recherches pour un vin, selon la version du script : [au moins, au plus]. */
export const parVin = v => v >= 4 ? [1, 2] : [3, 4];

/** Pages trouvées pour un vin. v : version du script. jours : âge accepté pour des pages déjà payées. */
export async function rassembler(conf, w, v, { jours = GARDE, mem = memoire, demander = questionner, ancien = pages } = {}) {
  let x = null; try { x = (await mem.lire())?.[w.id]; } catch { } if (!x || x.k !== cle(w) || x.d < Date.now() - jours * JOUR) x = null;
  const rendre = x => Object.assign(x.L, { v: x.v }); if (x?.fini) return rendre(x);
  if (!(v >= 4)) { const L = await ancien(conf, w, w.vg?.url ? "vin" : "fiche"); x = { k: cle(w), d: Date.now(), L: [...L], v: L.v, fini: 1 }; await retenir(mem, w.id, x); return rendre(x); }
  const nom = w.n + (w.y && !String(w.n).includes(w.y) ? " " + w.y : "");
  if (!x) { x = { k: cle(w), d: Date.now(), L: await demander(conf, { q: nom + " vin garde apogée prix cépages avis", m: 20, x: REPERES }), v }; await retenir(mem, w.id, x); }
  // Sans millésime, ni médaille ni étoile ne peuvent être prouvées : la seconde recherche ne servirait à rien.
  if (w.y && !x.L.some(p => GUIDES.some(d => p.u.includes(d)) && memeVin(w, p))) x = { ...x, L: unir(await demander(conf, { q: nom, d: GUIDES, m: 8, x: REPERES }), x.L) };
  x = { ...x, fini: 1 }; await retenir(mem, w.id, x); return rendre(x);
}

/** Une seule question, pour ce qui n'est pas du vin. Les pages déjà payées resservent. */
export async function chercherPages(conf, w, x, { jours = GARDE, mem = memoire, demander = questionner } = {}) {
  const k = `${w.zb?.g}|${w.n}|${x.q}`; let d = null; try { d = (await mem.lire())?.[w.id]; } catch { } if (d?.k === k && d.d > Date.now() - jours * JOUR) return d.L;
  const L = await demander(conf, x); await retenir(mem, w.id, { k, d: Date.now(), L, v: 4, fini: 1 }); return L;
}

const plat = s => norm(String(s || "")).replace(/[^a-z0-9]+/g, " ").trim();
/** Un résumé, pas une copie : jamais six mots de suite pris dans la page. */
export const recopie = (t, page) => { const M = plat(t).split(" "), P = ` ${plat(page)} `; for (let i = 0; i + 6 <= M.length; i++) if (P.includes(` ${M.slice(i, i + 6).join(" ")} `)) return true; return false; };
/** L'avis d'un guide : seulement si la page désignée vient d'un guide reconnu et vise ce vin et cette année. Résumé recopié : il ne reste que le lien. */
export function avisDe(w, L, source, texte) {
  const p = L[source - 1], t = String(texte || "").replace(/\s+/g, " ").trim(); if (!p || t.length < 15 || !avisSur(w, p)) return null;
  const ed = critique(p.u) === "Guide Hachette" && /-(20\d\d)\/\d+\/?$/.exec(p.u)?.[1] || "";
  return { y: w.y || 0, s: critique(p.u) + (ed ? " " + ed : ""), u: p.u, t: t.length > 260 || recopie(t, p.c) ? "" : t };
}
