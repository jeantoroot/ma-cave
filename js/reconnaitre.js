// Retrouver un vin de la cave à partir d'un nom lu ou d'un code-barres.
import { norm } from "./donnees.js";

const mots = s => [...new Set(norm(s).split(/[^a-z0-9]+/).filter(m => m.length > 1 && !["de", "du", "des", "la", "le", "les", "et", "en", "au", "aux", "sur", "vin", "wine", "aoc", "aop", "igp"].includes(m)))];
function proche(a, b) { // une lettre d'écart, pour les erreurs de lecture
  if (a === b) return true; if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (a[i] && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

/** Vins qui ressemblent à ce qui a été lu, du plus proche au moins proche. Les mots rares comptent plus que « château ». */
export const ressemblances = (lu, vins) => notees(lu, vins).slice(0, 4).map(x => x.w);
/** Les mêmes, avec leur note de 0 à 1. */
export function notees(lu, vins) {
  const M = vins.map(w => mots(w.n)), poids = m => Math.log((vins.length + 2) / (1 + M.filter(L => L.some(x => proche(m, x))).length)) + .2, A = mots(lu.n), pa = A.reduce((s, m) => s + poids(m), 0);
  if (!A.length) return [];
  return vins.map((w, i) => {
    const pb = M[i].reduce((s, m) => s + poids(m), 0), c = A.filter(m => M[i].some(x => proche(m, x))).reduce((s, m) => s + poids(m), 0);
    let n = Math.max(2 * c / (pa + pb), c > 5 ? .85 * c / Math.min(pa, pb) : 0); if (lu.c && w.c && lu.c !== w.c) n *= .7;
    return { w, n, tri: n + (lu.y && w.y === lu.y ? .2 : 0) };
  }).filter(x => x.n >= .62).sort((a, b) => b.tri - a.tri);
}

/** Code EAN ou UPC, sur 13 chiffres ; vide si la clé de contrôle est fausse. */
export function code13(s) {
  s = String(s || "").replace(/\D/g, ""); if (![8, 12, 13].includes(s.length)) return ""; s = s.padStart(13, "0");
  return [...s].reduce((a, c, i) => a + c * (i % 2 ? 3 : 1), 0) % 10 ? "" : s;
}

// ---------- Lecture d'un code-barres sans l'aide du navigateur
const LARGEURS = ["3211", "2221", "2122", "1411", "1132", "1231", "1114", "1312", "1213", "3112"].map(x => [...x].map(Number)), PARITE = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
/** Chiffre dont les quatre barres ressemblent le plus à R, à partir de i. */
function chiffre(R, i, gauche) {
  const t = R[i] + R[i + 1] + R[i + 2] + R[i + 3], m = [0, 1, 2, 3].map(k => R[i + k] / t * 7); let b = null;
  for (let d = 0; d < 10; d++) for (const g of gauche ? [0, 1] : [0]) { const e = LARGEURS[d].reduce((s, _, k) => s + Math.abs(m[k] - LARGEURS[d][g ? 3 - k : k]), 0); if (!b || e < b.e) b = { d, g, e }; }
  return b.e < 1.7 ? b : null;
}
/** Cherche un code dans une suite de largeurs, clair et sombre en alternance ; R[0] est clair. */
function dansBarres(R) {
  for (const n of [6, 4]) { // EAN-13 et UPC, puis EAN-8
    const N = 11 + n * 8; for (let i = 1; i + N < R.length; i += 2) {
      let L = 0; for (let k = 0; k < N; k++) L += R[i + k]; const u = L / (n === 6 ? 95 : 67), un = k => R[i + k] > u * .35 && R[i + k] < u * 1.9;
      if (R[i - 1] < u * 4 || R[i + N] < u * 4 || ![0, 1, 2, N - 3, N - 2, N - 1].every(un) || ![0, 1, 2, 3, 4].every(k => un(3 + n * 4 + k))) continue;
      let c = "", p = ""; for (let k = 0; k < 2 * n; k++) { const x = chiffre(R, i + 3 + k * 4 + (k < n ? 0 : 5), k < n && n === 6); if (!x) { c = ""; break; } c += x.d; if (k < n) p += x.g ? "G" : "L"; }
      if (!c) continue; if (n === 6) { const d = PARITE.indexOf(p); if (d < 0) continue; c = d + c; } const v = code13(c); if (v) return v;
    }
  }
  return "";
}
/** Largeurs des barres le long d'une ligne de gris. Les bords sont placés entre deux points, pour lire aussi les codes fins. */
function barres(G) {
  const n = G.length, f = Math.max(12, n / 24 | 0), S = new Float32Array(n + 1); for (let i = 0; i < n; i++) S[i + 1] = S[i] + G[i];
  const seuil = i => { const a = Math.max(0, i - f), b = Math.min(n, i + f + 1); return (S[b] - S[a]) / (b - a) - 4; }, R = []; let avant = 0, noir = false, e0 = G[0] - seuil(0);
  for (let i = 1; i < n; i++) { const e = G[i] - seuil(i); if (e < 0 !== noir) { const x = i - 1 + Math.min(1, Math.max(0, e0 / (e0 - e || 1))); R.push(Math.max(.01, x - avant)); avant = x; noir = !noir; } e0 = e; }
  R.push(n - avant); if (noir) R.push(n); return R;
}
/** Codes lus dans des pixels RGBA. Il faut deux lignes d'accord, pour ne jamais se tromper de vin. */
export function lireBarres({ data, width: w, height: h }) {
  const vus = {}, essai = (long, large, px) => {
    for (let l = 1; l < 40; l++) {
      const y = Math.round(l * large / 40), G = new Float32Array(long); for (let x = 0; x < long; x++) { let s = 0; for (let d = -1; d <= 1; d++) { const p = px(x, Math.min(large - 1, Math.max(0, y + d))) * 4; s += data[p] * .3 + data[p + 1] * .59 + data[p + 2] * .11; } G[x] = s / 3; }
      const R = barres(G), c = dansBarres(R) || dansBarres(barres(G.reverse())); if (c && (vus[c] = (vus[c] || 0) + 1) > 1) return c;
    }
    return "";
  };
  return essai(w, h, (x, y) => y * w + x) || essai(h, w, (x, y) => x * w + y);
}
function pixels(source, max) {
  const video = !!source.videoWidth, l = source.videoWidth || source.naturalWidth || source.width, h = source.videoHeight || source.naturalHeight || source.height; if (!l || !h) return null;
  // Sur la vidéo, seul le milieu est lu, à pleine finesse : un code-barres y garde assez de points par barre.
  const L = video ? Math.min(l, h) * .96 : l, H = video ? Math.min(l, h) * .7 : h, k = Math.min(1, max / Math.max(L, H)), c = document.createElement("canvas"); c.width = L * k; c.height = H * k; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(source, (l - L) / 2, (h - H) / 2, L, H, 0, 0, c.width, c.height); return g.getImageData(0, 0, c.width, c.height);
}
let detecteur; // null : le navigateur ne sait pas lire les codes-barres
async function natif() { try { const F = ["ean_13", "ean_8", "upc_a"], S = await BarcodeDetector.getSupportedFormats?.(); return !S || S.includes("ean_13") ? new BarcodeDetector({ formats: S ? F.filter(f => S.includes(f)) : F }) : null; } catch { return null; } }
/** L'appli peut-elle ouvrir l'appareil photo ? */
export const saitFilmer = () => !!globalThis.navigator?.mediaDevices?.getUserMedia;
/** Codes visibles sur une image ou une vidéo, lus sur l'appareil. */
export async function codes(source) {
  if (detecteur === undefined) detecteur = await natif();
  if (detecteur) try { const L = (await detecteur.detect(source)).map(c => code13(c.rawValue)).filter(Boolean); if (L.length) return L; } catch { }
  // Sur certains téléphones, le lecteur du navigateur existe mais ne trouve jamais rien : celui de l'appli prend toujours le relais.
  try { const D = pixels(source, source.videoWidth ? 1100 : 1600), c = D && lireBarres(D); return c ? [c] : []; } catch { return []; }
}
