// Quand une page (ou le dos de la bouteille) dit autre chose que la fiche, l'appli pose la question.
// Elle ne remplace jamais rien d'elle-même, et ne repose pas une question déjà refusée.
import { norm } from "./donnees.js";
import { SORTES, sorte } from "./boissons.js";
export const CHAMPS = { app: "Appellation", cep: "Cépages", deg: "Degré", vn: "Vigneron", r: "Région", cl: "Contenance", zt: "Style ou type" };
/** Une couleur de bière ne contredit pas un style plus précis : une triple est souvent blonde. */
const TEINTES = ["Blonde", "Brune", "Ambrée", "Blanche"];
const plat = s => norm(String(s || "")).replace(/[^a-z0-9]+/g, " ").trim(), ote = s => plat(s).replace(/\b(aoc|aop|igp|vin de pays|appellation|controlee|protegee|domaine|chateau|maison|famille|cave|de|du|des|la|le|les|d|l|et)\b/g, " ").replace(/\s+/g, " ").trim();
const degre = s => Number((/\d+(?:[.,]\d+)?/.exec(s || "") || [0])[0].toString().replace(",", "."));
const cepages = s => new Set(String(s || "").split(/,|;|\/| et |\+/).map(x => plat(x.replace(/\d+(?:[.,]\d+)?\s*%?/g, ""))).filter(Boolean));
export const valeurDe = (w, k) => k === "vn" ? w.vg?.nom || "" : k === "r" ? w.r || "" : k === "cl" ? w.cl ? String(w.cl).replace(".", ",") + " cl" : "" : k === "zt" ? w.zb && w.zb.t !== "autre" ? sorte(w).l : "" : w.tk?.[k] || "";

/** Vraie contradiction ? Une précision de plus (un cépage, « IGP ») n'en est pas une. */
export function contredit(k, a, b) {
  if (!a || !b) return false;
  if (k === "deg") return !!degre(a) && !!degre(b) && Math.abs(degre(a) - degre(b)) >= .5;
  if (k === "cl") return Math.abs(degre(a) - degre(b)) >= 1;
  if (k === "zt") return a !== b && (!TEINTES.includes(b) || TEINTES.includes(a));
  if (k === "cep") { const A = cepages(a), B = cepages(b), dans = (X, Y) => [...X].every(x => [...Y].some(y => y.includes(x) || x.includes(y))); return !!A.size && !!B.size && !dans(A, B) && !dans(B, A); }
  const x = ote(a), y = ote(b); return !!x && !!y && !x.includes(y) && !y.includes(x);
}
/** Ne garde d'une lecture que ce qui est vraiment écrit dans la page. Le degré change chaque année : la page doit citer ce millésime. */
export function ecrit(V, page, y) {
  const t = page ? " " + plat(page.t + " " + page.c) + " " : ""; if (!t) return {};
  return Object.fromEntries(Object.entries(V).filter(([k, v]) => v && CHAMPS[k] && (k === "deg" ? !!y && t.includes(` ${y} `) && new RegExp(`${String(degre(v)).replace(".", "[.,]")}\\s*(%|°|degr)`).test(page.c) : k === "cep" ? [...cepages(v)].every(c => t.includes(` ${c} `)) : t.includes(` ${plat(v)} `))));
}
/** Questions à garder sur la fiche : les anciennes réponses « non », puis les nouvelles contradictions. */
export function questions(w, vu, page) {
  const non = (w.qs || []).filter(q => q.non), deja = (w.qs || []).filter(q => !q.non), N = [];
  for (const [k, v] of Object.entries(vu)) {
    if (!contredit(k, valeurDe(w, k), v) || k === "cep" && w.te || non.some(q => q.k === k && plat(q.v) === plat(v))) continue;
    N.push({ k, v, t: page.t || "", u: page.u || "" });
  }
  return [...non, ...deja.filter(q => !N.some(n => n.k === q.k)), ...N].slice(-8);
}
/** La question à poser maintenant, une seule à la fois. Une correction faite entre-temps la fait disparaître. */
export const enAttente = w => (w.qs || []).find(q => !q.non && contredit(q.k, valeurDe(w, q.k), q.v)) || null;
export const accepter = (w, q) => { const n = { ...w, qs: w.qs.filter(x => x.k !== q.k || x.v !== q.v) }; if (q.k === "vn") n.vg = { ...w.vg, nom: q.v }; else if (q.k === "r") n.r = q.v; else if (q.k === "cl") { n.cl = degre(q.v) || w.cl; if (w.zb) n.zb = { ...w.zb, cs: 0 }; } else if (q.k === "zt") n.zb = { ...w.zb, t: Object.entries(SORTES[w.zb?.g] || {}).find(([, s]) => s.l === q.v)?.[0] || w.zb?.t }; else n.tk = { ...w.tk, [q.k]: q.v }; if (q.k === "cep") n.te = 0; return n; };
export const refuser = (w, q) => ({ ...w, qs: w.qs.map(x => x.k === q.k && x.v === q.v ? { ...x, non: 1 } : x) });
