// Un code-barres inconnu de la cave : on demande son nom à Open Food Facts, puis au relais s'il est installé.
// Seul le numéro du code part. Le résultat reste une proposition, et l'année n'en est jamais déduite.
import { reconnue } from "./boissons.js";
import { norm } from "./donnees.js";
import { appellation } from "./appellations.js";

const API = "https://world.openfoodfacts.org/api/v2/product/";
const VIDES = new Set("vin vins wine wines rouge rouges red blanc blancs white rose roses de du des d la le les l et a en au aux france francais francaise aoc aop igp igt doc docg appellation origine controlee protegee indication geographique bouteille bouteilles bottle cl ml litre l vol alcool sec demi doux brut mousseux petillant tranquille contient sulfites millesime cuvee cepage cepages pays mis chateau domaine champagne bordeaux bourgogne alsace loire languedoc provence beaujolais roussillon".split(" "));
const plat = s => norm(String(s || "")).replace(/[^a-z0-9]+/g, " ").trim();
/** Un nom comme « Vin rouge » ou « Bordeaux 2019 » ne permet pas de reconnaître une bouteille. */
export const vague = nom => { const a = appellation(nom), t = " " + plat(nom) + " "; return !(a ? t.replace(a.m, " ") : t).split(" ").some(m => m.length > 2 && !/^\d+$/.test(m) && !VIDES.has(m)); };
const sansAnnee = s => String(s || "").replace(/\b(19|20)\d\d\b/g, " ").replace(/\b\d+([.,]\d+)?\s*(cl|ml|l|%)(?![a-z])/gi, " ").replace(/\s+/g, " ").replace(/^[\s,;–-]+|[\s,;–-]+$/g, "").trim();
const COUL = [["S", /sparkling|champagne|cremant|effervescent|mousseux/], ["P", /ros[eé]-?wine|rose-wines|vins-roses/], ["D", /sweet-wines|vins-doux|fortified|port-wine/], ["R", /red-wine|vins-rouges/], ["B", /white-wine|vins-blancs/]];
/** Lit une réponse d'Open Food Facts : trouve, vague, autre (ce n'est pas du vin) ou inconnu. */
export function lireProduit(d) {
  const p = d?.product; if (!p || d.status === 0) return { e: "inconnu" };
  const cat = (Array.isArray(p.categories_tags) ? p.categories_tags : []).join(" ").toLowerCase(), nom = sansAnnee(p.product_name_fr || p.product_name || ""), marque = sansAnnee(String(p.brands || "").split(",")[0]);
  const vin = /wine|vins?\b|champagne|cremant/.test(cat.replace(/fruit-wines|mulled-wines|hypocras/g, "")), zb = reconnue(/\bbeers?\b|bieres?\b/.test(cat) ? "biere" : !vin && /cider|cidre|perr(?:y|ies)|mead|hydromel|liqueur|spirit|whisk|\brums?\b|rhum|cognac|armagnac|brand(?:y|ies)|\bgins?\b|vodka|tequila|eaux-de-vie|aperitif|alcoholic|hypocras|fruit-wine|mulled/.test(cat) ? "autre" : "", `${cat.replace(/[:-]/g, " ")} ${nom}`);
  if (cat && !zb && !/wine|vin(s|-|\b)|champagne|cremant|cidre|alcohol/.test(cat)) return { e: "autre" };
  const n = (marque && !plat(nom).includes(plat(marque)) ? marque + " " + nom : nom).trim().slice(0, 160); if (!n || vague(n)) return { e: "vague" };
  if (zb) return { e: "trouve", n, c: "", zb };
  return { e: "trouve", n, c: COUL.find(([, r]) => r.test(cat))?.[0] || "" };
}
export async function chercherProduit(code) {
  const r = await fetch(`${API}${code}.json?fields=product_name,product_name_fr,brands,categories_tags`, { signal: AbortSignal.timeout(8e3) });
  if (r.status === 404) return { e: "inconnu" }; if (!r.ok) throw new Error("base"); const x = lireProduit(await r.json()); return x.e === "trouve" ? { ...x, s: "Open Food Facts", u: "https://world.openfoodfacts.org/product/" + code } : x;
}
/** Pages où le numéro est vraiment écrit. Les autres résultats d'une recherche ne prouvent rien. */
export const avecCode = (L, code) => { const c = String(code).replace(/^0+/, ""); return L.filter(x => (x.t + " " + x.c + " " + x.u).replace(/(\d)[\s.-](?=\d)/g, "$1").includes(c)); };
/** Le nom proposé doit se lire dans la page : tous ses mots importants, ou presque. */
export const nomProuve = (nom, page) => { const M = plat(nom).split(" ").filter(m => m.length > 2 && !VIDES.has(m)), t = " " + plat(page.t + " " + page.c) + " "; return M.length > 0 && M.filter(m => t.includes(" " + m + " ")).length >= Math.ceil(M.length * .8); };
