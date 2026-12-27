// Ce que donne un vin à la dégustation : douceur, corps, style, arômes, service et carafage.
// Des listes courtes et fermées, pour que les mots se recoupent d'une fiche à l'autre et servent de filtres.
import { norm } from "./donnees.js";

const plat = s => " " + norm(String(s ?? "")).replace(/[^a-z0-9]+/g, " ").trim() + " ", lu = (t, r) => new RegExp(` (?:${r})`).test(t);
export const TYPES = { R: "Rouge", B: "Blanc", P: "Rosé", S: "Mousseux", D: "Vin doux", O: "Orange" };
/** Chaque mot, et ce qui le prouve dans un texte. */
export const DOUCEURS = { "Brut nature": "brut nature|zero dosage|non dose|dosage zero|pas dose", "Extra-brut": "extra brut", "Brut": "brut ", "Sec": "secs? |dry |trocken", "Demi-sec": "demi secs?|semi dry|amabile|halbtrocken|off dry", "Moelleux": "moelleu|vendanges? tardives?|spatlese", "Doux": "doux |douceur|liquoreu|grains nobles|sweet|naturellement doux" };
export const CORPS = { "Léger": "leg(er|ere)", "Moyen": "moyen|equilibre|medium", "Corsé": "corse(e|s|es)? |puissan|charpente|structure|dense|ample|genereu|full bodied|riche" };
const STYLES = { "Fruité": "fruit", "Souple": "soupl|rond|soyeu|veloute", "Frais": "frais |fraic|fresh", "Épicé": "epic|poivr|spic", "Boisé": "boise|fut |futs|chene|barrique|toaste|oak", "Élégant": "elegan|fin |finesse|delicat", "Charpenté": "charpent|tanni|tanin|structur", "Vif": "vif |vive|nerveu|acidul|tendu|fraic|crisp", "Floral": "flor|fleur", "Minéral": "miner|silex|pierre|crayeu|salin|iod", "Rond": "rond|ample|gras |onctueu", "Gourmand": "gourmand", "Brioché": "brioch|toast|pain grille", "Miellé": "miel", "Tannique": "tanni|tanin" };
const PAR = { R: ["Fruité", "Souple", "Frais", "Épicé", "Boisé", "Élégant", "Charpenté"], B: ["Vif", "Fruité", "Floral", "Minéral", "Rond", "Boisé", "Gourmand"], P: ["Vif", "Fruité", "Floral", "Gourmand"], S: ["Vif", "Fruité", "Floral", "Brioché", "Rond"], D: ["Fruité", "Frais", "Miellé", "Épicé", "Boisé"], O: ["Fruité", "Floral", "Épicé", "Tannique"] };
export const AROMES = { "Fruits rouges": "fruits? rouges?|cerise|fraise|framboise|groseille|grenadine|petits fruits", "Fruits noirs": "fruits? noirs?|cassis|mure |mures |myrtille|prune |violine|black", "Fruits blancs": "fruits? blancs?|fruits? jaunes?|poire|pomme|peche|abricot|coing|mirabelle", "Agrumes": "agrume|citron|pamplemousse|orange|citrus|mandarine", "Fruits exotiques": "exotique|ananas|mangue|litchi|passion|goyave", "Fruits confits": "confit|pruneau|figue|raisins? secs?|fruits? cuits?|compot", "Fleurs": "fleur|flora|rose |acacia|violette|aubepine|tilleul|jasmin|pivoine", "Épices": "epic|poivr|cannelle|reglisse|girofle|muscade", "Vanille, bois": "vanill|boise|chene|cedre|santal|noix de coco", "Grillé, café": "grille|torrefi|cafe |moka|fume|toast", "Cacao": "cacao|chocolat", "Sous-bois": "sous bois|champignon|truffe|humus|mousse |foret", "Cuir, tabac": "cuir|tabac|animal|gibier", "Garrigue": "garrigue|thym|romarin|laurier|herbes|provence", "Végétal": "vegetal|poivron|buis |bourgeon|herbac|menthe|eucalypt", "Miel": "miel|cire", "Noix": "noix |noisette|amande|noyau|fruits? secs?", "Brioche, beurre": "brioch|beurr|pain |levure|patisser|viennois" };
export const styles = c => PAR[c] || [...new Set(Object.values(PAR).flat())];
const LISTES = c => ({ d: Object.keys(DOUCEURS), p: Object.keys(CORPS), m: styles(c), a: Object.keys(AROMES) }), PREUVES = { d: DOUCEURS, p: CORPS, m: STYLES, a: AROMES }, MAX = { m: 3, a: 4 };
export const listes = LISTES;
const dans = (L, x) => L.find(m => plat(m) === plat(x)), RANG = { est: 1, web: 2, dos: 3, moi: 4 };
/** Ne garde que des mots de la liste. o dit d'où vient chaque information : moi, dos, web ou est (avis de l'IA). */
export function bonProfil(s, c) {
  const L = LISTES(c), R = { o: {} };
  for (const k of ["d", "p", "m", "a"]) {
    const v = MAX[k] ? [...new Set((Array.isArray(s?.[k]) ? s[k] : []).map(x => dans(L[k], x)).filter(Boolean))].slice(0, MAX[k]) : dans(L[k], s?.[k] || "") || "", o = RANG[s?.o?.[k]] ? s.o[k] : "est";
    if (v.length || o === "moi") { R[k] = v; R.o[k] = o; }
  }
  if (s?.i) R.i = String(s.i).slice(0, 120); // fiche importée, jamais retouchée à la main : voir intacte() dans donnees.js
  if (s?.x) R.x = 1; // l'avis de l'IA a déjà été demandé, même si elle n'a rien su dire
  if (R.o.a === "web" || R.o.m === "web" || R.o.d === "web" || R.o.p === "web") { const u = /^https:\/\//.test(s?.k?.u || "") ? String(s.k.u).slice(0, 2000) : ""; if (u) R.k = { t: String(s.k.t || "").slice(0, 120), u }; }
  return R;
}
/** Réunit deux profils : ce qui est plus sûr l'emporte, champ par champ. Un avis ne remplace ni une page, ni le dos, ni ce qui a été choisi. */
export function fondre(a, b, c) {
  const x = bonProfil(a, c), y = bonProfil(b, c), R = { ...x, o: { ...x.o } }; for (const k of ["d", "p", "m", "a"]) if (y[k]?.length && (RANG[y.o[k]] >= (RANG[x.o[k]] || 0))) { R[k] = y[k]; R.o[k] = y.o[k]; } if (y.k) R.k = y.k; if (y.x) R.x = 1; R.i = y.i || x.i; return bonProfil(R, c);
}
/** Un mot n'est « trouvé en ligne » que s'il se lit vraiment dans la page. Le reste redevient un avis. */
export function prouver(s, page, c) {
  const x = bonProfil(s, c), t = page ? plat(page.t + " " + page.c) : ""; if (!t) return x; let u = 0;
  for (const k of ["d", "p", "m", "a"]) { const v = x[k]; if (!v?.length) continue; const V = [].concat(v).filter(m => m === "Sec" ? lu(t.replace(/ demi secs? /g, " "), DOUCEURS.Sec) : m === "Brut" ? lu(t.replace(/ (extra brut|brut nature) /g, " "), DOUCEURS.Brut) : lu(t, PREUVES[k][m])); if (V.length) { x[k] = MAX[k] ? V : V[0]; x.o[k] = "web"; u = 1; } }
  return bonProfil(u ? { ...x, k: { t: page.t, u: page.u } } : x, c);
}
const douceurDe = t => Object.keys(DOUCEURS).sort((a, b) => ({ "Demi-sec": -2, "Brut nature": -2, "Extra-brut": -2 }[a] || 0) - ({ "Demi-sec": -2, "Brut nature": -2, "Extra-brut": -2 }[b] || 0)).find(m => lu(t, DOUCEURS[m])) || "";
/** Ce que dit un texte recopié d'une étiquette. Seules les phrases qui parlent du goût comptent : « idéal avec un dessert aux fruits rouges » n'en est pas une. */
export function depuisTexte(texte, c, tout = 0) {
  const T = String(texte || "").split(/[.!?;\n]+/).map(plat).filter(p => tout || lu(p, "arome|aromatique|nez |note|bouche|parfum|bouquet|palais|saveur|robe ") && !lu(p, "accompagn|servi|deguste|accord|ideal|parfait")).join(" "), a = Object.keys(AROMES).filter(m => lu(T, AROMES[m])), m = styles(c).filter(x => lu(T, STYLES[x]));
  return bonProfil({ a, m, o: { a: "dos", m: "dos" } }, c);
}

/** Goût écrit au dos de la bouteille. */
export const duDos = (aromes, douceur, c) => { const x = depuisTexte(aromes, c, 1), d = douceurDe(plat(douceur)); return bonProfil({ ...x, ...(d ? { d } : {}), o: { ...x.o, d: "dos" } }, c); };

// Repères de dégustation habituels par cépage : corps, style, arômes. Jamais enregistrés dans la fiche, toujours signalés.
const L = "Léger", M = "Moyen", F = "Corsé", G = {
  R: [["cabernet sauvignon", F, "Charpenté", "Fruits noirs|Épices"], ["cabernet franc", M, "Fruité|Frais", "Fruits rouges|Végétal"], ["merlot", M, "Souple|Fruité", "Fruits rouges|Fruits noirs"], ["syrah|shiraz", F, "Épicé|Charpenté", "Fruits noirs|Épices|Fleurs"], ["grenache", M, "Fruité|Épicé", "Fruits rouges|Épices|Garrigue"], ["mourvedre", F, "Charpenté|Épicé", "Fruits noirs|Cuir, tabac|Garrigue"], ["carignan", F, "Charpenté|Épicé", "Fruits noirs|Garrigue"], ["pinot noir", L, "Élégant|Fruité", "Fruits rouges|Sous-bois"], ["gamay", L, "Fruité|Souple", "Fruits rouges|Fleurs"], ["gamaret", M, "Fruité|Épicé", "Fruits noirs|Épices"], ["malbec|cot ", F, "Charpenté|Fruité", "Fruits noirs|Fleurs"], ["tannat", F, "Charpenté", "Fruits noirs|Épices"], ["tempranillo", M, "Fruité", "Fruits rouges|Épices"], ["primitivo|zinfandel", F, "Fruité|Souple", "Fruits noirs|Fruits confits|Épices"], ["saperavi", F, "Charpenté|Fruité", "Fruits noirs|Épices"], ["sangiovese", M, "Fruité|Frais", "Fruits rouges|Garrigue"], ["nebbiolo", F, "Charpenté|Élégant", "Fruits rouges|Fleurs"], ["cinsault", L, "Fruité|Souple", "Fruits rouges"], ["grolleau", L, "Fruité|Souple", "Fruits rouges"], ["poulsard|trousseau", L, "Fruité|Élégant", "Fruits rouges|Sous-bois"], ["rara neagra", M, "Fruité|Frais", "Fruits rouges"]],
  B: [["chardonnay", M, "Rond|Fruité", "Fruits blancs|Agrumes", "Sec"], ["sauvignon", L, "Vif|Fruité", "Agrumes|Végétal", "Sec"], ["riesling", L, "Vif|Minéral", "Agrumes|Fleurs"], ["pinot gris", M, "Rond", "Fruits blancs|Miel"], ["gewurztraminer", M, "Floral|Gourmand", "Fruits exotiques|Fleurs|Épices"], ["muscat|viorica", L, "Floral|Fruité", "Fleurs|Fruits blancs"], ["chenin", M, "Vif", "Fruits blancs|Miel"], ["gros manseng|petit manseng", M, "Fruité|Gourmand", "Fruits exotiques|Agrumes"], ["pinot blanc|auxerrois", L, "Fruité", "Fruits blancs|Fleurs", "Sec"], ["chasselas", L, "Fruité", "Fruits blancs|Fleurs", "Sec"], ["sylvaner|aligote", L, "Vif", "Agrumes|Fleurs", "Sec"], ["melon|muscadet", L, "Vif|Minéral", "Agrumes", "Sec"], ["viognier", M, "Rond|Floral", "Fruits blancs|Fleurs", "Sec"], ["roussanne|marsanne", M, "Rond", "Fruits blancs|Fleurs|Miel", "Sec"], ["grenache blanc", M, "Rond", "Fruits blancs", "Sec"], ["semillon", M, "Rond", "Agrumes|Miel"], ["savagnin", F, "", "Noix"]],
  S: [["muscat", L, "Fruité|Floral", "Fleurs|Fruits blancs"], ["lambrusco", L, "Fruité", "Fruits rouges"], ["chenin", L, "Vif|Fruité", "Fruits blancs|Miel"], ["chardonnay|pinot noir|meunier|pinot blanc|auxerrois", L, "Vif", "Agrumes|Fruits blancs"]],
  D: [["grenache|touriga", F, "Fruité|Épicé", "Fruits noirs|Fruits confits|Cacao"], ["gewurztraminer", M, "Épicé|Miellé", "Fruits exotiques|Fleurs|Miel"], ["pinot gris|riesling|semillon|manseng|chenin", M, "Miellé|Fruité", "Miel|Fruits confits"], ["muscat", M, "Fruité", "Fleurs|Agrumes"]],
  O: [["rkatsiteli", M, "Tannique", "Fruits blancs|Noix|Épices"]]
};
const morceaux = s => s ? s.split("|") : [];
function habituel(w, an) {
  const c = w.c, C = plat(w.tk?.cep || w.dos?.cep).trim() ? String(w.tk?.cep || w.dos?.cep).split(/,|;|\/|\+| et /) : [], T = (G[c] || []), V = C.slice(0, 2).map(x => T.find(g => lu(plat(x), g[0]))).filter(Boolean), g = V[0], n = plat([w.n, w.tk?.app].join(" ")), R = {}, age = w.y ? an - w.y : -1;
  if (g) { R.p = g[1]; R.m = morceaux(g[2]); R.a = [...new Set(V.flatMap(x => morceaux(x[3])))].slice(0, 3); if (g[4]) R.d = g[4]; }
  if (c === "B" && lu(n, "chablis")) { R.m = ["Vif", "Minéral"]; R.a = ["Agrumes", "Fruits blancs"]; }
  if (c === "P") { R.p ||= L; R.m = ["Fruité"]; R.a = ["Fruits rouges"]; } if (c === "S" && lu(n, "champagne")) { R.m = ["Vif", "Brioché"]; R.a = ["Agrumes", "Brioche, beurre"]; }
  if (c === "D") R.d = "Doux"; else if (lu(n, "cabernet d anjou|rose d anjou|coteaux du layon")) R.d = "Demi-sec"; else if (c === "P" && lu(n, "provence|bordeaux|bandol|tavel|languedoc|pays d oc|corse")) R.d = "Sec";
  if (/ (chene|fut|futs|barrique) /.test(n) && styles(c).includes("Boisé")) R.m = [...new Set(["Boisé", ...(R.m || [])])].slice(0, 3);
  return { ...R, age };
}
function service(w, p, age, past) {
  const mute = lu(plat([w.tk?.app, w.r, w.tk?.cep].join(" ")), "porto|maury|banyuls|grenache|touriga"), c = w.c;
  const srv = { R: { [L]: "13 à 15 °C", [M]: "15 à 17 °C", [F]: "16 à 18 °C" }[p] || "15 à 17 °C", B: p === L ? "8 à 10 °C" : "10 à 12 °C", P: "8 à 10 °C", S: "8 à 10 °C", D: mute ? "14 à 16 °C" : "8 à 10 °C", O: "12 à 14 °C" }[c] || "";
  const car = c === "R" ? age >= 12 || past && age >= 8 ? "Non, ouvre-la juste avant de servir : un vieux vin s'éteint vite" : p === L ? "Inutile" : age < 0 || !p ? "" : past ? "Inutile" : p === F ? age <= 7 ? "Une heure en carafe" : "Une demi-heure, après l'avoir goûtée" : age <= 4 ? "Une demi-heure, si le vin paraît fermé" : "Inutile" : c === "S" ? "Non, elle perdrait ses bulles" : c === "D" && lu(plat(w.n), "vintage") && age >= 10 ? "Décanter doucement, pour laisser le dépôt" : c === "B" || c === "P" ? "Inutile" : "";
  return { srv, car };
}
const memoire = new WeakMap();
/** Tout ce que l'on peut dire du vin, du plus sûr au moins sûr. o : origine de chaque information (hab : habituel, nom : d'après son nom, fiche : déjà noté). */
export function profil(w, an = new Date().getFullYear()) {
  const vu = memoire.get(w); if (vu?.an === an) return vu; const s = bonProfil(w.si, w.c), D = depuisTexte(w.dos?.txt, w.c), h = habituel(w, an), R = { an, o: { ...s.o }, k: s.k, d: s.d || "", p: s.p || "", m: s.m || [], a: s.a || [] };
  for (const k of ["m", "a"]) if (D[k]?.length && s.o[k] !== "moi" && s.o[k] !== "dos") { R[k] = D[k]; R.o[k] = "dos"; }
  const dn = douceurDe(plat([w.n, w.tk?.app].join(" "))); if (dn && !["moi", "dos"].includes(s.o.d) && !(w.c === "R" && dn === "Sec")) { R.d = dn; R.o.d = "nom"; }
  for (const k of ["d", "p", "m", "a"]) if (!R[k].length && R.o[k] !== "moi" && h[k]?.length) { R[k] = h[k]; R.o[k] = "hab"; }
  if (w.c === "R" && R.d === "Sec" && R.o.d !== "moi") { R.d = ""; delete R.o.d; } // un rouge est sec, sauf si on dit le contraire
  const S = service(w, R.p, h.age, !!w.t && w.t < an);
  for (const [k, v, dos] of [["srv", w.tk?.srv, w.dos?.srv], ["car", w.tk?.car, ""]]) { R[k] = v || dos || S[k]; if (R[k]) R.o[k] = v ? "fiche" : dos ? "dos" : "hab"; }
  memoire.set(w, R); return R;
}
/** Texte de recherche : « vin doux », « mousseux », « boisé », « fruits rouges »… */
export const motsProfil = w => { const P = profil(w); return [TYPES[w.c], w.c === "S" ? "bulles pétillant effervescent" : w.c === "D" ? "sucré liquoreux doux" : "", P.d, P.d && !["Sec", "Brut", "Brut nature", "Extra-brut"].includes(P.d) ? "sucré" : "", P.p, ...P.m, ...P.a].filter(Boolean).join(" "); };
