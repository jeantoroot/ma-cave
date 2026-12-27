// Du plat à la bouteille. Des règles simples et connues, sur l'appareil : rien n'est envoyé, et ça marche sans réseau.
import { profil } from "./profil.js";
import { norm, valeur, stade, approx, cleVin } from "./donnees.js";

const TANNIN = "cabernet|syrah|shiraz|malbec|cot|tannat|mourvedre|merlot|carignan|saperavi|tempranillo|nebbiolo|touriga", LEGER = "gamay|gamaret|pinot noir|grolleau|poulsard|trousseau|cinsault|beaujolais", VIF = "sauvignon blanc|sauvignon$|melon|muscadet|riesling|chablis|picpoul|aligote|sylvaner|chasselas|colombard|jacquere", ROND = "chardonnay|chenin|viognier|roussanne|marsanne|pinot gris|savagnin|grenache blanc|semillon", AROME = "gewurztraminer|gewurz|muscat|riesling|pinot gris|viorica";
/** p : ce que le plat demande par couleur, de 0 (non) à 3 (parfait). x : cépages ou appellations qui vont encore mieux. */
export const FAMILLES = {
  boeuf: { l: "Viande rouge", q: "la viande rouge", m: "boeuf|entrecote|steak|bavette|onglet|cote a l'os|tournedos|rosbif|burger|hamburger|tartare|viande rouge|faux filet|rumsteck|bourguignon|pot au feu|chili|bolognaise|parmentier|carpaccio", p: { R: 3 }, x: TANNIN },
  agneau: { l: "Agneau", q: "l'agneau", m: "agneau|gigot|mouton|souris|navarin|couscous|tajine|mechoui|merguez|kebab", p: { R: 3, P: 1 }, x: TANNIN + "|grenache" },
  mijote: { l: "Gibier ou plat mijoté", q: "un plat mijoté ou du gibier", m: "daube|gibier|chevreuil|sanglier|civet|lievre|lapin|cassoulet|canard|magret|confit|ragout|coq au vin|potee|petit sale|boudin noir|osso|joue|champignon|truffe", p: { R: 3, O: 1 }, x: TANNIN + "|pinot noir" },
  volaille: { l: "Volaille ou viande blanche", q: "une viande blanche", m: "poulet|volaille|dinde|chapon|pintade|poularde|caille|veau|blanquette|porc|roti|filet mignon|escalope|cordon bleu|paupiette|cote de porc|nuggets", p: { R: 2, B: 2.4, P: 1, S: 1, O: 1 }, x: LEGER + "|" + ROND },
  charcuterie: { l: "Charcuterie", q: "la charcuterie", m: "charcuterie|saucisson|saucisse|jambon|pate de|pate en|rillettes|terrine|andouille|chorizo|planche|knack|lardon|quiche|flammekueche|tarte flambee", p: { R: 2.3, B: 2, P: 2, S: 1, O: 1 }, x: LEGER + "|" + VIF },
  poisson: { l: "Poisson", q: "le poisson", m: "poisson|saumon|cabillaud|thon|bar|dorade|daurade|truite|sole|lieu|sardine|maquereau|lotte|raie|brandade|morue|colin|merlu|fish|sushi|sashimi|ceviche", p: { B: 3, S: 1.6, P: 1.4, O: 1 }, x: VIF + "|" + ROND },
  mer: { l: "Fruits de mer", q: "les fruits de mer", m: "huitre|crevette|gambas|moule|saint jacques|st jacques|fruits? de mer|coquillage|crabe|homard|langouste|langoustine|bulot|calamar|encornet|poulpe|paella", p: { B: 3, S: 2.3, P: 1 }, x: VIF },
  fromage: { l: "Fromage", q: "le fromage", m: "fromage|comte|chevre|camembert|brie|munster|gruyere|beaufort|emmental|reblochon|morbier|cantal|burrata|mozzarella", p: { B: 2.5, R: 1.8, S: 1.2, O: 2, D: 1 }, x: "savagnin|" + VIF + "|" + ROND },
  fondu: { l: "Raclette, fondue", q: "le fromage fondu", m: "raclette|fondue|tartiflette|gratin|croque|welsh|truffade|aligot|mont d or", p: { B: 3, R: 1.2, S: 1, O: 1 }, x: "savagnin|" + VIF },
  bleu: { l: "Fromage bleu, foie gras", q: "ces goûts puissants", m: "roquefort|bleu|gorgonzola|stilton|fourme|foie gras", p: { D: 3, B: 1, S: 1 }, x: AROME + "|gros manseng" },
  epice: { l: "Cuisine épicée", q: "les épices", m: "curry|epice|epicee|thai|indien|chinois|asiatique|vietnamien|wok|nem|bo bun|pad|sucre sale|aigre doux|gingembre|massala|masala|tandoori|tikka|mexicain|tacos|fajita|coreen|japonais|ramen", p: { B: 2.6, P: 2, O: 2.2, D: 1.2, R: .8, S: 1 }, x: AROME },
  tomate: { l: "Pizza, pâtes", q: "la tomate et les herbes", m: "pizza|pate|pates|spaghetti|lasagne|tomate|risotto|gnocchi|ravioli|ratatouille|moussaka|italien", p: { R: 2.4, P: 2, B: 1.5, S: .6 }, x: LEGER + "|primitivo|sangiovese|grenache|merlot" },
  grillade: { l: "Grillades", q: "les grillades", m: "barbecue|grillade|plancha|brochette|ribs|bbq", p: { R: 2.6, P: 2.2, B: 1 }, x: "grenache|syrah|merlot|cinsault" },
  leger: { l: "Salade, légumes, œufs", q: "un plat léger", m: "salade|legume|soupe|omelette|oeuf|oeufs|vegetarien|tarte salee|taboule|houmous|asperge|courgette|aubergine|avocat|sandwich|falafel", p: { B: 2.5, P: 2.4, R: 1, S: 1.2, O: 1.4 }, x: VIF + "|" + LEGER },
  choucroute: { l: "Choucroute, baeckeoffe", q: "les plats d'Alsace", m: "choucroute|baeckeoffe|alsacien|spaetzle", p: { B: 3, S: 1, R: .8 }, x: "alsace|riesling|sylvaner|pinot blanc|pinot gris" },
  chocolat: { l: "Chocolat", q: "le chocolat", m: "chocolat|brownie|foret noire|moelleux|mousse au", p: { D: 3, S: .6 }, x: "maury|banyuls|porto|rivesaltes|grenache noir" },
  dessert: { l: "Dessert", q: "un dessert", m: "dessert|gateau|tarte|fruit|creme brulee|glace|patisserie|galette|buche|crepe|tiramisu|pain d'epices", p: { D: 3, S: 2 }, x: AROME + "|gros manseng" },
  apero: { l: "Apéritif", q: "l'apéritif", m: "apero|aperitif|tapas|gougere|toast|chips|cacahuete|amuse", p: { S: 3, B: 2.2, P: 2, D: 1, R: .8 }, x: VIF + "|gros manseng" }
};
const plat = s => " " + norm(String(s || "")).replace(/[^a-z0-9]+/g, " ").trim() + " ", mots = r => new RegExp(` (?:${r.replace(/'/g, " ")})(?:s|x)?(?= )`), contient = (s, r) => new RegExp(`(?:${r})`).test(s);
/** Les familles reconnues dans ce que l'on mange. « Tarte aux fruits » ou « salade de chèvre » peuvent en toucher deux. */
export function familles(t) {
  if (FAMILLES[t]) return [t]; let s = plat(t); const L = [];
  // Les plats qui portent un nom trompeur passent d'abord, et leur mot ne sert plus ensuite.
  for (const [r, f] of [[/ (tarte flambee|tarte a l oignon|quiche)(?= )/, "charcuterie"], [/ (tarte salee|tarte aux legumes|tarte a la tomate)(?= )/, "leger"], [/ (confit de canard|parmentier de canard)(?= )/, "mijote"], [/ (coq au vin|boudin noir|joue de boeuf|boeuf bourguignon|bourguignon|pot au feu)(?= )/, "mijote"], [/ (rotis? de boeuf)(?= )/, "boeuf"], [/ (salade de fruits)(?= )/, "dessert"], [/ (moelleux au chocolat|mousse au chocolat|tarte au chocolat|gateau au chocolat|chocolat)(?= )/, "chocolat"], [/ (pate en croute|pate de campagne|pate de foie)(?= )/, "charcuterie"], [/ (fruits? de mer)(?= )/, "mer"], [/ (saucisse grillee|saucisses grillees)(?= )/, "grillade"]]) if (r.test(s)) { L.push(f); s = s.replace(r, " "); }
  for (const [k, f] of Object.entries(FAMILLES)) if (!L.includes(k) && mots(f.m).test(s)) L.push(k);
  return L.slice(0, 3);
}
const NOMS = { R: "Un rouge", B: "Un blanc", P: "Un rosé", S: "Des bulles", D: "Un vin doux", O: "Un vin orange" };
/** Vins de la cave pour ce plat, les meilleurs d'abord, avec la raison et ce qu'il faut savoir avant d'ouvrir. */
export function choisir(texte, vins, an = new Date().getFullYear()) {
  const K = familles(texte), F = K.map(k => FAMILLES[k]); if (!F.length) return { K, L: [] };
  const L = [];
  for (const w of vins) {
    if (w.todo || !w.c) continue; const T = plat([w.n, w.tk?.app, w.tk?.cep, w.r].join(" ")).replace(/ (\d+)(?= )/g, ""), dx = profil(w, an).d, sucree = ["Demi-sec", "Moelleux", "Doux"].includes(dx), sucre = w.c === "B" && (sucree || !dx && contient(T, "gros manseng")), P = F.map(f => sucree && "SP".includes(w.c) ? [FAMILLES.dessert, FAMILLES.apero, FAMILLES.epice].includes(f) ? Math.max(f.p[w.c] || 0, f === FAMILLES.dessert ? 2.6 : 2) : (f.p[w.c] || 0) * .6 : sucre ? f === FAMILLES.chocolat ? 1 : Math.max(f.p.D || 0, (f.p.B || 0) * .5) : f.p[w.c] || 0);
    if (Math.min(...P) <= 0) continue; const base = P.reduce((a, b) => a + b, 0) / P.length; if (base < 1) continue;
    const s = stade(w, an), vieux = s === "past" && an - w.t > (w.c === "R" || w.c === "D" ? 6 : 3), v = valeur(w), cher = v >= 25, plus = F.find(f => contient(T.trim(), f.x)), mien = (w.acc || []).find(a => familles(a).some(k => K.includes(k)));
    const note = base * 2 + (plus ? 1.6 : 0) + (mien ? 1.6 : 0) + (s === "past" ? vieux ? .3 : 1.8 : s === "ok" ? w.t <= an ? 2.6 : w.t === an + 1 ? 2.2 : 1 : s === "wait" ? -4 : 0) - (cher ? 2.5 : 0) - (w.rv ? 8 : 0);
    const nature = w.c === "R" ? contient(T, LEGER) ? "Un rouge léger" : contient(T, TANNIN) ? "Un rouge charpenté" : "Un rouge" : w.c === "B" ? sucre ? "Un blanc doux" : contient(T, VIF) ? "Un blanc vif" : contient(T, ROND) ? "Un blanc rond" : "Un blanc" : NOMS[w.c];
    const pourquoi = mien ? `Sa fiche le conseille avec : ${mien.charAt(0).toLowerCase() + mien.slice(1)}.` : `${nature} : ${base >= 2.2 ? "très bien" : "possible"} avec ${F.map(f => f.q).join(" et ")}.`;
    const quand = vieux ? "Son apogée est loin : goûte-la avant de servir, et prévois-en une autre." : s === "past" ? "Son apogée est passée : ne la garde plus." : s === "ok" && w.t <= an + 1 && !approx(w) ? `À boire avant la fin de ${w.t}.` : "";
    const attention = [w.rv && `Réservée : ${w.rv}.`, cher && `Belle bouteille, environ ${Math.round(v)} €.`, s === "wait" && (approx(w) ? "Elle gagnerait à attendre encore." : `Elle serait meilleure à partir de ${w.f}.`)].filter(Boolean).join(" ");
    L.push({ w, note, pourquoi, quand, attention });
  }
  // Un seul millésime par vin : le mieux placé.
  const vus = new Set(); return { K, L: L.sort((a, b) => b.note - a.note || a.w.t - b.w.t || valeur(a.w) - valeur(b.w)).filter(x => { const k = cleVin(x.w); return !vus.has(k) && vus.add(k); }) };
}
