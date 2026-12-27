// Après l'ouverture : quelles bouteilles restent à noter, et ce que l'avis change pour celles qui restent.
const J = 864e5, jourDe = t => new Date(t).toLocaleDateString("sv");
export const MOMENTS = { jeune: "Trop jeune", point: "À point", tard: "Trop tard" };
/** Bouteilles bues un jour précédent, depuis deux semaines au plus, sans note ni commentaire. La plus récente d'abord. */
export const aNoter = (C, t = Date.now()) => C.sorties().filter(b => (b.s.w || "Bue") === "Bue" && !b.s.n && !b.s.c && !b.s.q && !b.s.z && t - b.s.d < 14 * J && jourDe(b.s.d) !== jourDe(t));
/** Nouvelle période proposée pour les autres bouteilles du même vin et du même millésime. Rien si l'avis va dans le sens de la période déjà notée. */
export function proposer(w, q, an = new Date().getFullYear()) {
  if (!w?.y || !w.t) return null; const long = Math.max(1, w.t - w.f);
  if (q === "jeune") { const f = Math.max(w.f, an + 2); return f === w.f ? null : { f, t: Math.max(w.t, f + Math.min(long, 4)) }; }
  if (q === "tard") return w.t <= an ? null : { f: Math.min(w.f, an), t: an };
  return null;
}
/** Remplace la période par la sienne, en gardant celle d'origine à côté. */
export const maPeriode = (w, f, t) => ({ ...w, f, t, tw: null, fe: "moi", fx: "", ...(w.t && w.fe !== "moi" ? { po: { f: w.f, t: w.t, e: w.fe || "est" } } : {}) });
export const reprendre = w => w.po ? { ...w, f: w.po.f, t: w.po.t, fe: w.po.e, po: null } : w;
