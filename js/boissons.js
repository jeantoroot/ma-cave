// Ce qui n'est pas du vin : boissons voisines (cidre, hypocras…) et bières. Mêmes fiches, photos, codes-barres et places
// que les vins, mais jamais mélangées à leurs compteurs, à l'apogée ni aux accords. w.zb = { g, t, p, i, m, ar, cs } :
// g « a » autre boisson ou « b » bière, t type ou style, p à consommer avant (AAAA-MM ou AAAA-MM-JJ), i amertume en IBU,
// m amertume écrite en mots (1 à 3), ar arômes écrits sur l'étiquette, cs contenance supposée, tant qu'aucune étiquette ne l'a dite.
// Les repères sont des habitudes de service pour le type, écrits ici : ni IA, ni réseau.
const plat = s => " " + String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").trim() + " ";
const T = (l, re, srv, garde, acc, x = {}) => ({ l, re, srv, garde, acc, ...x });

export const GENRES = { "": "Vin", a: "Autre boisson", b: "Bière" };
/** Ordre important pour deviner : du plus précis au plus général. */
export const SORTES = {
  a: {
    sansalcool: T("Sans alcool", "sans alcool|0 0|alcohol free|jus de|kombucha|limonade", "8 à 10 °C", "À boire avant la date indiquée.", ["Apéritif", "Goûter", "Dessert aux fruits"], { o: "Quelques jours au frais, bien fermée.", k: "#e58a5a" }),
    mistelle: T("Pineau, floc, macvin", "pineau des charentes|pineau|floc de gascogne|floc|macvin|ratafia|mistelle", "8 à 10 °C", "Déjà prêt à boire. Se garde plusieurs années fermée.", ["Melon", "Foie gras", "Fromage bleu"], { o: "Quelques semaines au frais.", k: "#c9761f" }),
    hypocras: T("Hypocras", "hypocras|hypocrace", "8 à 10 °C", "Se garde bien fermée, à l'abri de la lumière.", ["Foie gras", "Fromage bleu", "Dessert au chocolat"], { o: "Quelques semaines au frais.", k: "#8f2f2a" }),
    vinchaud: T("Vin chaud", "vins? chauds?|gluhwein|mulled|glogg", "À réchauffer doucement, sans le faire bouillir", "À boire dans l'année.", ["Pain d'épices", "Biscuits de Noël", "Marrons grillés"], { o: "Quelques jours au frais.", k: "#a3174a" }),
    hydromel: T("Hydromel", "hydromel|chouchen|mead", "8 à 12 °C", "Se garde bien fermée.", ["Apéritif", "Fromage bleu", "Dessert au miel"], { o: "Une à deux semaines au frais.", k: "#e5b93c" }),
    cidre: T("Cidre", "cidres?|cider", "8 à 10 °C", "À boire jeune, dans les deux ans en général.", ["Crêpes et galettes", "Charcuterie", "Tarte aux pommes"], { o: "Deux jours au frais, bien bouchée.", k: "#e0a03a", f: "champenoise" }),
    liqueur: T("Liqueur ou eau-de-vie", "liqueurs?|creme de|eau de vie|cognac|armagnac|calvados|rhum|whisky|gin|limoncello", "Fraîche ou à température de la pièce", "Se garde très longtemps, debout.", ["Café", "Dessert", "Digestif"], { o: "Plusieurs mois, bien fermée.", k: "#9a6a2a" }),
    poire: T("Poiré", "poire (?:fermier|brut|doux|domfront|demi)|poire", "8 à 10 °C", "À boire jeune, sur ses arômes de fruit.", ["Fruits de mer", "Fromage de chèvre", "Tarte aux fruits"], { o: "Deux jours au frais, bien bouchée.", k: "#d7cf6a", f: "champenoise" }),
    fruits: T("Vin de fruits ou d'épices", "vins? de (?:fruits?|mures?|noix|cerises?|peches?|framboises?|cassis|orange|sureau|gingembre|pissenlit)|moretum|vins? aromatises?|mures?|sangria", "8 à 12 °C", "À boire plutôt jeune.", ["Apéritif", "Fromage de chèvre", "Dessert aux fruits rouges"], { o: "Une à deux semaines au frais.", k: "#6b2450" }),
    aperitif: T("Apéritif à base de vin", "vermouth|aperitif|quinquina|guignolet|byrrh", "8 à 10 °C", "Se garde bien fermée.", ["Olives et gougères", "Charcuterie", "Fromages à pâte dure"], { o: "Un à deux mois au frais.", k: "#b5532b" }),
    autre: T("Autre", "", "", "", [], { k: "#8a8f9c" })
  },
  b: {
    sansalcool: T("Sans alcool", "sans alcool|0 0|alcohol free|alcoholfree", "3 à 6 °C", "À boire fraîche, avant la date.", ["Grillades", "Salades", "Pizza"], { am: 1, v: "Verre droit", k: "#e8cf6b" }),
    barley: T("Barley wine", "barley ?wine|vin d orge", "10 à 14 °C", "Peut vieillir plusieurs années, debout et au noir.", ["Fromage bleu", "Gibier", "Dessert au caramel"], { am: 3, v: "Tulipe", k: "#7a3b1c" }),
    quadruple: T("Quadruple", "quadrupel|quadruple|abt 12|quad", "10 à 14 °C", "Peut vieillir quelques années, debout et au noir.", ["Carbonade", "Fromages affinés", "Dessert au chocolat"], { am: 1, v: "Calice", k: "#5b2a1a" }),
    triple: T("Triple", "tripel|triple", "7 à 10 °C", "Se garde un à deux ans, debout et au noir.", ["Volaille à la crème", "Fromages à pâte pressée", "Cuisine épicée douce"], { am: 2, v: "Tulipe", k: "#e3a62f" }),
    double: T("Double", "dubbel|double", "8 à 12 °C", "Se garde un à deux ans, debout et au noir.", ["Viande en sauce", "Fromages affinés", "Pain d'épices"], { am: 1, v: "Calice", k: "#7d3f1f" }),
    neipa: T("NEIPA", "neipa|new england|hazy|juicy", "6 à 9 °C", "À boire très fraîche : ses arômes passent vite.", ["Cuisine épicée", "Tacos", "Fromage de chèvre"], { am: 2, v: "Verre à IPA ou tulipe", k: "#f0b54a" }),
    ipa: T("IPA", "ipa|india pale ale", "6 à 10 °C", "À boire jeune : le houblon s'efface avec le temps.", ["Burger", "Cuisine épicée", "Cheddar et fromages forts"], { am: 3, v: "Verre à IPA ou tulipe", k: "#d9822b" }),
    stout: T("Stout ou porter", "stout|porter", "8 à 13 °C", "À boire dans l'année ; les plus fortes peuvent vieillir.", ["Huîtres", "Viande fumée", "Dessert au chocolat"], { am: 2, v: "Pinte", k: "#1f1512" }),
    acide: T("Acide : gueuze, lambic, gose", "gueuze|geuze|lambic|lambiek|gose|sour|berliner", "5 à 10 °C", "Gueuze et lambic peuvent vieillir plusieurs années. Les autres se boivent jeunes.", ["Fruits de mer", "Fromage de chèvre", "Salades"], { am: 1, v: "Flûte ou verre droit", k: "#dcc25a" }),
    fruitee: T("Aux fruits", "kriek|framboise|fruits?|cerises?|peche|pecheresse", "4 à 8 °C", "À boire jeune, sur son fruit.", ["Apéritif", "Dessert aux fruits rouges", "Fromage frais"], { am: 1, v: "Flûte", k: "#c2334d" }),
    noel: T("De Noël", "noel|christmas|hiver|xmas", "8 à 12 °C", "À boire dans l'année, ou à garder si elle est forte.", ["Volaille de fête", "Pain d'épices", "Fromages affinés"], { am: 1, v: "Calice", k: "#9a3b1f" }),
    blanche: T("Blanche", "blanche|witbier|wit|weizen|weissbier|weisse|hefeweizen|white", "4 à 7 °C", "À boire fraîche et jeune.", ["Poisson et moules", "Salades", "Fromage de chèvre"], { am: 1, v: "Verre large et haut", k: "#f0e0a0" }),
    saison: T("Saison", "saison|farmhouse|de garde", "6 à 10 °C", "Se garde un à deux ans, debout et au noir.", ["Charcuterie", "Volaille rôtie", "Fromages à croûte lavée"], { am: 2, v: "Tulipe", k: "#e6b94a" }),
    ambree: T("Ambrée", "ambree|amber|red ale|vienna|rousse", "6 à 10 °C", "À boire dans l'année.", ["Viande grillée", "Tarte flambée", "Fromages à pâte pressée"], { am: 2, v: "Calice ou pinte", k: "#b4541f" }),
    brune: T("Brune", "brune|brown|dunkel|bock|schwarz", "8 à 12 °C", "À boire dans l'année.", ["Viande en sauce", "Gibier", "Dessert au chocolat"], { am: 2, v: "Calice ou pinte", k: "#4a2414" }),
    pils: T("Pils ou lager", "pils|pilsner|pilsener|lager|helles|marzen|kolsch", "3 à 6 °C", "À boire fraîche et jeune.", ["Grillades", "Pizza", "Friture"], { am: 2, v: "Verre droit ou flûte", k: "#f0cb45" }),
    pale: T("Pale ale", "pale ale|apa|bitter", "6 à 10 °C", "À boire jeune.", ["Burger", "Volaille grillée", "Fromages à pâte pressée"], { am: 2, v: "Pinte", k: "#dc9632" }),
    blonde: T("Blonde", "blonde?|golden|abbaye", "4 à 8 °C", "À boire dans l'année.", ["Apéritif", "Poisson", "Fromages doux"], { am: 1, v: "Calice ou tulipe", k: "#efc23f" }),
    autre: T("Autre", "", "6 à 10 °C", "", [], { k: "#c9a04a" })
  }
};
export const AMERTUMES = ["", "Douce", "Moyenne", "Marquée"];

/** « » pour un vin, « a » pour une autre boisson, « b » pour une bière. */
export const genre = w => w?.zb?.g || "";
export const sorte = w => SORTES[genre(w)]?.[w.zb.t] || SORTES[genre(w)]?.autre || null;
/** Type ou style d'après des mots écrits. « autre » si rien ne le dit. */
export const devine = (g, texte) => { const t = plat(texte); return Object.entries(SORTES[g] || {}).find(([, s]) => s.re && new RegExp(` (?:${s.re}) `).test(t))?.[0] || "autre"; };
/** Ce qui vient du web : date de la recherche, valeurs remplies, pages lues. */
const webSur = x => { const d = Number(x?.d); if (!(d > 0)) return null; return { d, v: Object.fromEntries(["deg", "i", "t", "ar", "vn", "r"].filter(k => x.v?.[k]).map(k => [k, String(x.v[k]).slice(0, 120)])), s: (Array.isArray(x.s) ? x.s : []).filter(p => /^https:\/\/[^\s"<>]+$/.test(p?.u || "")).slice(0, 3).map(p => ({ t: String(p.t || "").slice(0, 120), u: p.u.slice(0, 2000) })) }; };
/** Champ remis dans sa forme exacte. Rien pour un vin. */
export function boissonSure(z) {
  if (!z || !SORTES[z.g]) return null; const p = /^20\d\d-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/.test(z.p || "") ? z.p : "", i = Math.round(Number(z.i)), t = Object.hasOwn(SORTES[z.g], z.t) ? z.t : "autre", ar = String(z.ar || "").replace(/\s+/g, " ").trim().slice(0, 120);
  return { g: z.g, t, ...(p ? { p } : {}), ...(z.g === "b" && i > 0 && i < 200 ? { i } : {}), ...([1, 2, 3].includes(z.m) ? { m: z.m } : {}), ...(ar ? { ar } : {}), ...(z.cs ? { cs: 1 } : {}), ...(webSur(z.wb) ? { wb: webSur(z.wb) } : {}) };
}
/** Date limite : passe, bientot (deux mois) ou loin. j : dernier jour, en millisecondes. */
export function limite(w, auj = Date.now()) {
  const p = w?.zb?.p; if (!p) return { e: "", j: 0 }; const [a, m, d] = p.split("-").map(Number), j = new Date(a, d ? m - 1 : m, d ? d + 1 : 1).getTime() - 1; return { e: j < auj ? "passe" : j - auj < 60 * 864e5 ? "bientot" : "loin", j };
}
export const quandLimite = w => { const p = w?.zb?.p; if (!p) return ""; const [a, m, d] = p.split("-").map(Number); return new Date(a, m - 1, d || 1).toLocaleDateString("fr-FR", d ? { day: "numeric", month: "long", year: "numeric" } : { month: "long", year: "numeric" }); };
/** Amertume : le chiffre de l'étiquette d'abord, puis ses mots, sinon l'habitude du style. lu : écrite sur la bouteille. */
export const amertume = w => { const i = w.zb?.i, m = w.zb?.m, n = i ? i < 20 ? 1 : i < 45 ? 2 : 3 : m || sorte(w)?.am || 0; return n ? { n, l: AMERTUMES[n], i: i || 0, lu: !!(i || m) } : null; };
/** Boisson lue sur une étiquette ou dans une base de produits. Rien si c'est du vin. */
export function reconnue(sorteLue, texte, plus = {}) { const g = sorteLue === "biere" ? "b" : sorteLue === "autre" ? "a" : ""; return g ? boissonSure({ ...plus, g, t: devine(g, texte) }) : null; }
/** Date écrite sur une étiquette, remise en AAAA-MM ou AAAA-MM-JJ. Vide si elle n'est pas complète. */
export const dateLimite = s => boissonSure({ g: "a", p: String(s || "").trim().replace(/-00$/, "") })?.p || "";
/** À boire d'abord : date la plus proche, puis par nom. */
export const ordre = (a, b) => (limite(a).j || Infinity) - (limite(b).j || Infinity) || a.n.localeCompare(b.n, "fr") || 0;
/** Remplit ce qui manque avec une étiquette lue, devant ou derrière. Ce qui est noté ne change jamais ; une contenance seulement supposée, ou une valeur trouvée en ligne, si. web : la lecture vient elle-même du web. */
export function completerBoisson(w, l, web = false) {
  const V = w.zb.wb?.v || {}, libre = (k, x) => !x || !web && V[k] === String(x);
  const z = l.zb?.g === w.zb.g ? l.zb : {}, n = { ...w, zb: { ...w.zb }, r: w.r || l.r || "", tk: { ...w.tk }, vg: { ...w.vg, nom: l.vg?.nom && libre("vn", w.vg?.nom) ? l.vg.nom : w.vg?.nom || "" } };
  if (l.r && libre("r", w.r)) n.r = l.r;
  if (z.t && z.t !== "autre" && (n.zb.t === "autre" || libre("t", n.zb.t))) n.zb.t = z.t; for (const k of ["p", "i", "m", "ar"]) if (z[k] && libre(k, n.zb[k])) n.zb[k] = z[k];
  for (const k of ["deg", "srv"]) n.tk[k] = l.tk?.[k] && libre(k, n.tk[k]) ? l.tk[k] : n.tk[k] || ""; if (w.zb.cs && l.cl && !z.cs) { n.cl = l.cl; delete n.zb.cs; } return n;
}
/** Ce qu'une lecture vient d'apporter, en mots, pour le dire. */
export const apports = (a, b) => [["style", a.zb.t !== b.zb.t], ["degré", a.tk?.deg !== b.tk?.deg], ["contenance", !!a.zb.cs && !b.zb.cs], ["amertume", a.zb.i !== b.zb.i || a.zb.m !== b.zb.m], ["arômes", a.zb.ar !== b.zb.ar], ["date", a.zb.p !== b.zb.p], [a.zb.g === "b" ? "brasserie" : "producteur", a.vg?.nom !== b.vg?.nom], ["origine", a.r !== b.r]].filter(x => x[1]).map(x => x[0]);
