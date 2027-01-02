// Où ranger une bouteille : par urgence, par valeur, puis par famille. Ce sont des propositions, jamais des obligations.
import { valeur, stade, norm } from "./donnees.js";
import { genre, limite } from "./boissons.js";

export const THEMES = { vite: "À boire vite", fete: "Jours de fête", garde: "Garde et belles bouteilles", rouge: "Rouges", clair: "Blancs, rosés et doux", bulles: "Bulles", autres: "Bières, spiritueux et autres" };

/** Thèmes qui conviennent à un vin, du meilleur au moins bon. */
export function envies(w, an = new Date().getFullYear()) {
  if (genre(w)) return ["passe", "bientot"].includes(limite(w).e) ? ["vite", "autres"] : ["autres"];
  const v = valeur(w), s = stade(w, an), famille = w.c === "S" ? "bulles" : w.c === "R" ? "rouge" : w.c ? "clair" : "";
  if (s === "past") return ["vite", famille];
  if (v >= 25) return s === "ok" && w.t <= an + 4 ? ["fete", "garde"] : ["garde", "fete"];
  if (w.t && w.t <= an + 1) return ["vite", famille];
  if (w.t >= an + 4 && v >= 15) return ["garde", famille];
  return [famille];
}

/** Meilleure place libre pour ce vin. plan : place -> vin. */
export function suggerer(w, casiers, plan, an) {
  const E = envies(w, an).filter(Boolean); let mieux = null;
  for (const r of casiers) for (let y = 0; y < r.rows; y++) {
    const th = r.th?.[y] || "", i = E.indexOf(th), base = th ? i < 0 ? 0 : 100 - i * 25 : 40, rang = [...Array(r.cols).keys()].map(x => plan[`${r.id}:${x}:${y}`]);
    let voisins = 0; for (const o of rang) if (o) voisins += (o.id === w.id ? 12 : 0) + (w.r && norm(o.r) === norm(w.r) ? 5 : 0) + (w.c && o.c === w.c ? 2 : 0);
    for (let x = 0; x < r.cols; x++) {
      if (rang[x]) continue;
      const note = base + Math.min(24, voisins) + (rang[x - 1]?.id === w.id || rang[x + 1]?.id === w.id ? 3 : 0) - y * .05 - x * .01;
      if (!mieux || note > mieux.note) mieux = { k: `${r.id}:${x}:${y}`, note, th: i < 0 ? "" : th };
    }
  }
  return mieux;
}

/** Répartit les thèmes sur les rangées. Le plus grand casier, le plus pratique, reçoit ce qui tourne ; le deuxième, la garde. */
export function repartir(casiers, vins, an) {
  const L = [...casiers].sort((a, b) => b.cols * b.rows - a.cols * a.rows), [grand, second] = L; if (!grand) return [];
  const n = {}; for (const w of vins) { const t = envies(w, an)[0]; if (t) n[t] = (n[t] || 0) + 1; }
  const T = Object.keys(THEMES).filter(t => n[t] && !(second && t === "garde")), part = Object.fromEntries(T.map(t => [t, Math.max(1, Math.ceil(n[t] / grand.cols))])), somme = () => T.reduce((a, t) => a + part[t], 0);
  // Trop de rangées : on retire d'abord celle qui serait la moins remplie.
  while (somme() > grand.rows) { const t = T.map(t => [n[t] - (part[t] - 1) * grand.cols + (part[t] > 1 ? 0 : 1e3), t]).sort((a, b) => a[0] - b[0])[0][1]; if (part[t] > 1) part[t]--; else T.splice(T.indexOf(t), 1); }
  const th = T.flatMap(t => Array(part[t]).fill(t)); while (T.length && th.length < grand.rows) th.splice(Math.max(0, th.lastIndexOf("rouge")) + 1, 0, th.includes("rouge") ? "rouge" : th[0]);
  return [[grand.id, th], ...(second ? [[second.id, Array(second.rows).fill("garde")]] : [])];
}

/** Donne une place à chaque bouteille : les vins d'une même famille se suivent. Un vin sans couleur ni apogée reste à identifier. */
export function toutPlacer(bouteilles, vin, casiers, plan, an) {
  const P = { ...plan }, R = [], T = Object.keys(THEMES), cle = w => [T.indexOf(envies(w, an)[0]), norm(w.r), w.c, w.n].join("|");
  for (const b of bouteilles.filter(b => envies(vin(b.w), an)[0]).sort((a, c) => cle(vin(a.w)) < cle(vin(c.w)) ? -1 : 1)) { const s = suggerer(vin(b.w), casiers, P, an); if (!s) break; P[s.k] = vin(b.w); R.push([b, s.k]); }
  return R;
}
