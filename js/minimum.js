// Le minimum pour qu'une fiche serve à quelque chose. En dessous, l'appli le dit et demande, sans jamais bloquer.
// Vin : nom, producteur, et année ou « sans millésime ». Bière : nom, brasserie, style. Le reste : nom, producteur, type.
import { norm } from "./donnees.js";
import { genre } from "./boissons.js";
import { vague } from "./codes.js";

const plat = s => " " + norm(String(s || "")).replace(/[^a-z0-9]+/g, " ").trim() + " ";
const MAISONS = { "": "domaines?|chateaux?|ch|mas|maison|caves?|cellier|vignobles?|vignerons?|champagne|bodegas?|tenuta|cantina|weingut|quinta", b: "brasserie|brewery|brewing|brouwerij|brauerei|abbaye|microbrasserie", s: "distillerie|distillery|maison|domaine|chateau", a: "cidrerie|domaine|maison|ferme|brasserie|chateau|distillerie" };
const LIENS = "de|du|des|la|le|les|l|d";
/** « Domaine Test Morgon » dit déjà qui fait le vin. Le mot seul, ou suivi de rien d'utile, ne suffit pas. */
export const producteurDansNom = w => new RegExp(` (?:${MAISONS[genre(w)]})(?: (?:${LIENS}))* (?!(?:${LIENS}|rouge|blanc|blanche|rose|brut|blonde|brune|ambree|triple)? ?$)[a-z0-9]{2,}`).test(plat(w.n));
export const nomProducteur = w => ({ b: "Brasserie", s: "Distillerie ou maison" })[genre(w)] || "Producteur";
const sansNom = w => !String(w.n || "").trim() || w.n === "Étiquette illisible";

/** Ce qui manque d'essentiel : n nom, vn producteur, y année, zt style ou type. Une étiquette pas encore lue n'est pas en défaut. */
export function essentiels(w) {
  if (!w || w.todo) return []; const g = genre(w);
  return [["n", "Nom", sansNom(w)], ["vn", nomProducteur(w), !w.vg?.nom?.trim() && !producteurDansNom(w)], ["zt", g === "b" ? "Style" : "Type", g && (!w.zb.t || w.zb.t === "autre") && !w.zb.tx], ["y", "Millésime", !g && !w.y && !w.tz]].filter(x => x[2]).map(([k, l]) => [k, l]);
}
/** « producteur et millésime » */
export const enClair = M => M.map(x => x[1].toLowerCase()).join(", ").replace(/, ([^,]*)$/, " et $1");
/** Une recherche en ligne n'a de sens qu'avec un vrai nom, et pour autre chose que l'année : celle-ci ne se lit que sur la bouteille. */
export const cherchable = w => !sansNom(w) && !vague(w.n) && essentiels(w).some(([k]) => k === "vn" || k === "zt");
/** Ce qui vient d'être écrit dans la fenêtre, posé sur la fiche. Une case laissée vide ne change rien. */
export function poserEssentiels(w, d) {
  const r = { ...w }, t = k => String(d[k] || "").trim(), a = Number(t("y")) || 0, y = a >= 1800 && a <= new Date().getFullYear() ? a : 0;
  if (t("n")) r.n = t("n").slice(0, 160); if (t("vn")) r.vg = { ...w.vg, nom: t("vn").slice(0, 100) };
  if (w.zb && t("zt")) { const { tx, ...zb } = w.zb; r.zb = { ...zb, t: t("zt"), ...(t("zt") === "autre" ? { tx: 1 } : {}) }; }
  if (!w.zb && y) Object.assign(r, { y, tz: 0 }); else if (!w.zb && !w.y && d.tz) r.tz = 1;
  return r;
}
