// Retrouver un vin de la cave à partir d'un nom lu ou d'un code-barres.
import { norm } from "./donnees.js";

const mots = s => [...new Set(norm(s).split(/[^a-z0-9]+/).filter(m => m.length > 1 && !["de", "du", "des", "la", "le", "les", "et", "en", "au", "aux", "sur", "vin", "wine", "aoc", "aop", "igp"].includes(m)))];
function proche(a, b) { // une lettre d'écart, pour les erreurs de lecture
  if (a === b) return true; if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (a[i] && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

/** Vins qui ressemblent à ce qui a été lu, du plus proche au moins proche. Les mots rares comptent plus que « château ». */
export function ressemblances(lu, vins) {
  const M = vins.map(w => mots(w.n)), poids = m => Math.log((vins.length + 2) / (1 + M.filter(L => L.some(x => proche(m, x))).length)) + .2, A = mots(lu.n), pa = A.reduce((s, m) => s + poids(m), 0);
  if (!A.length) return [];
  return vins.map((w, i) => {
    const pb = M[i].reduce((s, m) => s + poids(m), 0), c = A.filter(m => M[i].some(x => proche(m, x))).reduce((s, m) => s + poids(m), 0);
    let n = Math.max(2 * c / (pa + pb), c > 5 ? .85 * c / Math.min(pa, pb) : 0); if (lu.c && w.c && lu.c !== w.c) n *= .7;
    return { w, n, tri: n + (lu.y && w.y === lu.y ? .2 : 0) };
  }).filter(x => x.n >= .62).sort((a, b) => b.tri - a.tri).slice(0, 4).map(x => x.w);
}

/** Code EAN ou UPC, sur 13 chiffres ; vide si la clé de contrôle est fausse. */
export function code13(s) {
  s = String(s || "").replace(/\D/g, ""); if (![8, 12, 13].includes(s.length)) return ""; s = s.padStart(13, "0");
  return [...s].reduce((a, c, i) => a + c * (i % 2 ? 3 : 1), 0) % 10 ? "" : s;
}

let detecteur;
export const saitLire = () => "BarcodeDetector" in globalThis;
/** Codes visibles sur une image ou une vidéo. */
export async function codes(source) {
  if (!saitLire()) return [];
  try { detecteur ??= new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a"] }); return (await detecteur.detect(source)).map(c => code13(c.rawValue)).filter(Boolean); } catch { return []; }
}
