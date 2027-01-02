// Vins sans millésime. La date d'entrée en cave n'est jamais un millésime : elle sert seulement à compter depuis quand
// la bouteille attend. w.tv = { d, s, a } : date, s « moi » ou « scan » (ajout dans l'appli), a = 1 si seule l'année est connue.
// w.ra : récolte au plus tard, un indice noté par la personne. Une médaille datée en donne un aussi.
const AN = 365.25 * 864e5, plat = s => " " + String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " ";

/** Année seule ou année et mois, jamais dans le futur. null si l'année ne va pas. */
export function entree(an, mois, auj = Date.now()) {
  const y = Number(an), m = Number(mois) || 0; if (!Number.isInteger(y) || y < 1950 || y > new Date(auj).getUTCFullYear() || m < 0 || m > 12) return null;
  const d = Date.UTC(y, m ? m - 1 : 6, m ? 15 : 1); if (m && Date.UTC(y, m - 1, 1) > auj) return null; return { d: Math.min(d, auj), s: "moi", ...(m ? {} : { a: 1 }) };
}
export const anEntree = v => v ? new Date(v.d).getUTCFullYear() : 0;
export const moisEntree = v => v && !v.a ? new Date(v.d).getUTCMonth() + 1 : 0;
export const memeEntree = (a, b) => anEntree(a) === anEntree(b) && moisEntree(a) === moisEntree(b);
export const quandEntree = v => v.a ? `${anEntree(v)} environ` : new Date(v.d).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

/** { y, m } : récoltée en y ou avant, m = 1 si c'est une médaille datée qui le dit. */
export function recolteMax(w) {
  if (w.y) return null; const M = (w.or || []).flatMap(p => [...`${p.d} ${p.s}`.matchAll(/\b(19[5-9]\d|20\d\d)\b/g)].map(x => +x[1])), m = M.length ? Math.min(...M) : 0;
  return m && (!w.ra || m < w.ra) ? { y: m, m: 1 } : w.ra ? { y: w.ra, m: 0 } : null;
}
/** Le moment d'où l'on compte : son entrée en cave, ou plus tôt si un indice prouve que la bouteille est plus vieille. 0 : inconnu. */
export const debut = w => { const r = recolteMax(w), a = r ? Date.UTC(r.y + 1, 6, 1) : 0, d = w.tv?.d || 0; return a && d ? Math.min(a, d) : a || d; };

/** Repère habituel, en années après l'achat, quand rien de précis n'est connu pour ce vin. Ce n'est qu'une estimation. */
export function gardeTypique(w) {
  const t = plat([w.tk?.app, w.n, w.r].join(" ")), a = re => re.test(t);
  if (a(/ (porto|port|madere|madeira|marsala|banyuls|maury|rivesaltes|rasteau|xeres|jerez|sherry) /) && !a(/ muscat /)) return [0, 6];
  if (w.c === "S") return a(/ champagne /) ? [0, 3] : [0, 2]; return { P: [0, 1], R: [0, 3], D: [0, 4] }[w.c] || [0, 2];
}
/** Où en est une bouteille sans millésime. e : "" (ok ou non concernée), "date" (entrée inconnue), "bientot" (six mois), "passe". */
export function suivi(w, auj = Date.now()) {
  if (!w || w.y || w.zb || w.todo || !w.tw && w.t && ["moi", "web", "dos"].includes(w.fe)) return { e: "", g: null }; // une vraie période est notée
  const g = w.tw || gardeTypique(w), d = debut(w), x = { g, type: !w.tw, d, ans: d ? Math.max(0, (auj - d) / AN) : 0 }; if (!d) return { ...x, e: "date" };
  const reste = g[1] - x.ans; return { ...x, e: reste < 0 ? "passe" : reste < .5 ? "bientot" : "" };
}
export const duree = ans => ans < .125 ? "peu de temps" : ans < .96 ? `${Math.max(1, Math.round(ans * 12))} mois` : Math.round(ans) === 1 ? "1 an environ" : `${Math.round(ans)} ans environ`;
