// Ce que l'appli sait sans réseau ni IA : l'appellation et les cépages écrits dans le nom du vin,
// puis la région et les cépages habituels de l'appellation. Ces derniers restent une estimation.
import { norm } from "./donnees.js";

const CF = "Cabernet franc", CS = "Cabernet sauvignon", ME = "Merlot", GR = "Grenache", SY = "Syrah", MO = "Mourvèdre", CI = "Cinsault", CA = "Carignan", PN = "Pinot noir", CH = "Chardonnay", GA = "Gamay", CB = "Chenin blanc", SB = "Sauvignon blanc", SE = "Sémillon", AL = "Aligoté";
const l = (...x) => x.join(", "), GSM = l(GR, SY, MO), BDX = l(ME, CS, CF), GAUCHE = l(CS, ME), DROITE = l(ME, CF), SEC = l(SB, SE), BRG = { R: PN, B: CH }, CRU = { R: GA }, LGD = { R: l(SY, GR, CA, MO), P: l(GR, CI, SY) };
/** Région, puis appellations et leurs cépages habituels par couleur. */
const T = {
  Alsace: { "Alsace": {}, "Crémant d'Alsace": { S: l("Pinot blanc", "Auxerrois", CH) } },
  Beaujolais: { "Beaujolais": { R: GA, B: CH }, "Beaujolais nouveau": CRU, "Beaujolais-Villages": { R: GA, B: CH }, "Morgon": CRU, "Fleurie": CRU, "Brouilly": CRU, "Côte de Brouilly": CRU, "Moulin-à-Vent": CRU, "Chénas": CRU, "Chiroubles": CRU, "Juliénas": CRU, "Régnié": CRU, "Saint-Amour": CRU },
  Bordeaux: { "Bordeaux": { R: BDX, B: SEC }, "Bordeaux supérieur": { R: BDX }, "Saint-Émilion": { R: DROITE }, "Saint-Émilion grand cru": { R: DROITE }, "Montagne-Saint-Émilion": { R: DROITE }, "Lussac-Saint-Émilion": { R: DROITE }, "Puisseguin-Saint-Émilion": { R: DROITE }, "Pomerol": { R: DROITE }, "Lalande-de-Pomerol": { R: DROITE }, "Fronsac": { R: DROITE }, "Canon-Fronsac": { R: DROITE }, "Castillon Côtes de Bordeaux": { R: DROITE }, "Francs Côtes de Bordeaux": { R: DROITE }, "Blaye Côtes de Bordeaux": { R: BDX }, "Cadillac Côtes de Bordeaux": { R: BDX }, "Côtes de Bourg": { R: BDX }, "Médoc": { R: GAUCHE }, "Haut-Médoc": { R: GAUCHE }, "Pauillac": { R: GAUCHE }, "Margaux": { R: GAUCHE }, "Saint-Estèphe": { R: GAUCHE }, "Saint-Julien": { R: GAUCHE }, "Moulis-en-Médoc": { R: GAUCHE }, "Listrac-Médoc": { R: GAUCHE }, "Pessac-Léognan": { R: GAUCHE, B: SEC }, "Entre-deux-Mers": { B: SEC }, "Sauternes": { D: l(SE, SB) }, "Barsac": { D: l(SE, SB) }, "Loupiac": { D: l(SE, SB) }, "Sainte-Croix-du-Mont": { D: l(SE, SB) } },
  Bourgogne: { "Bourgogne": BRG, "Bourgogne aligoté": { B: AL }, "Bourgogne Hautes-Côtes de Beaune": BRG, "Bourgogne Hautes-Côtes de Nuits": BRG, "Crémant de Bourgogne": { S: l(PN, CH) }, "Chablis": { B: CH }, "Petit Chablis": { B: CH }, "Meursault": { B: CH }, "Puligny-Montrachet": { B: CH }, "Chassagne-Montrachet": BRG, "Pommard": { R: PN }, "Volnay": { R: PN }, "Côte de Beaune": BRG, "Savigny-lès-Beaune": BRG, "Aloxe-Corton": BRG, "Santenay": BRG, "Nuits-Saint-Georges": BRG, "Gevrey-Chambertin": { R: PN }, "Chambolle-Musigny": { R: PN }, "Morey-Saint-Denis": BRG, "Vosne-Romanée": { R: PN }, "Marsannay": BRG, "Fixin": BRG, "Mercurey": BRG, "Givry": BRG, "Rully": BRG, "Montagny": { B: CH }, "Mâcon-Villages": { B: CH }, "Pouilly-Fuissé": { B: CH }, "Saint-Véran": { B: CH }, "Viré-Clessé": { B: CH }, "Irancy": { R: PN }, "Saint-Bris": { B: SB } },
  Champagne: { "Champagne": { S: l(PN, "Meunier", CH) } },
  Jura: { "Arbois": {}, "Côtes du Jura": {}, "Château-Chalon": { B: "Savagnin" }, "L'Étoile": { B: l(CH, "Savagnin") }, "Crémant du Jura": { S: CH } },
  Languedoc: { "Pic Saint-Loup": { R: GSM, P: GSM }, "Faugères": LGD, "Saint-Chinian": LGD, "Minervois": LGD, "Corbières": LGD, "Fitou": { R: l(CA, GR, SY) }, "Terrasses du Larzac": LGD, "La Clape": { ...LGD, B: "Bourboulenc" }, "Picpoul de Pinet": { B: "Piquepoul" }, "Limoux": {}, "Blanquette de Limoux": { S: "Mauzac" }, "Crémant de Limoux": { S: l(CH, CB) } },
  Loire: { "Chinon": { R: CF, P: CF, B: CB }, "Bourgueil": { R: CF, P: CF }, "Saint-Nicolas-de-Bourgueil": { R: CF, P: CF }, "Saumur-Champigny": { R: CF }, "Saumur": { R: CF, B: CB, S: CB }, "Anjou": { R: l(CF, CS), B: CB }, "Anjou-Villages": { R: l(CF, CS) }, "Anjou-Villages Brissac": { R: l(CF, CS) }, "Cabernet d'Anjou": { P: l(CF, CS) }, "Rosé d'Anjou": { P: "Grolleau" }, "Savennières": { B: CB }, "Coteaux du Layon": { D: CB, B: CB }, "Bonnezeaux": { D: CB }, "Quarts de Chaume": { D: CB }, "Vouvray": { B: CB, D: CB, S: CB }, "Montlouis-sur-Loire": { B: CB, D: CB, S: CB }, "Crémant de Loire": { S: l(CB, CF, CH) }, "Touraine": {}, "Muscadet": { B: "Melon de Bourgogne" }, "Muscadet Sèvre et Maine": { B: "Melon de Bourgogne" }, "Sancerre": { B: SB, R: PN, P: PN }, "Pouilly-Fumé": { B: SB }, "Menetou-Salon": { B: SB, R: PN, P: PN }, "Quincy": { B: SB }, "Reuilly": { B: SB, R: PN }, "Cheverny": {} },
  Provence: { "Côtes de Provence": { P: l(GR, CI, SY), R: l(GR, SY, MO) }, "Coteaux d'Aix-en-Provence": { P: l(GR, CI, SY) }, "Coteaux varois en Provence": { P: l(GR, CI, SY) }, "Bandol": { R: MO, P: l(MO, GR, CI) }, "Cassis": { B: l("Marsanne", "Clairette") } },
  "Rhône": { "Côtes du Rhône": { R: l(GR, SY), P: l(GR, CI) }, "Côtes du Rhône Villages": { R: GSM }, "Châteauneuf-du-Pape": { R: GSM }, "Gigondas": { R: GSM }, "Vacqueyras": { R: GSM }, "Rasteau": { R: GSM }, "Cairanne": { R: GSM }, "Lirac": { R: GSM }, "Tavel": { P: l(GR, CI) }, "Ventoux": { R: l(GR, SY) }, "Luberon": { R: l(GR, SY) }, "Côte-Rôtie": { R: SY }, "Cornas": { R: SY }, "Saint-Joseph": { R: SY, B: l("Marsanne", "Roussanne") }, "Crozes-Hermitage": { R: SY, B: l("Marsanne", "Roussanne") }, "Hermitage": { R: SY, B: l("Marsanne", "Roussanne") }, "Saint-Péray": { B: l("Marsanne", "Roussanne") }, "Condrieu": { B: "Viognier" }, "Clairette de Die": { S: l("Muscat", "Clairette") }, "Muscat de Beaumes-de-Venise": { D: "Muscat à petits grains" } },
  Roussillon: { "Côtes du Roussillon": { R: l(GR, SY, CA) }, "Côtes du Roussillon Villages": { R: l(GR, SY, CA) }, "Collioure": { R: l(GR, SY, MO) }, "Banyuls": { D: GR, R: GR }, "Maury": { D: GR, R: GR }, "Rivesaltes": {}, "Muscat de Rivesaltes": { D: "Muscat" } },
  "Sud-Ouest": { "Cahors": { R: "Malbec" }, "Madiran": { R: "Tannat" }, "Bergerac": { R: BDX, B: SEC }, "Monbazillac": { D: l(SE, SB) }, "Jurançon": { D: l("Petit manseng", "Gros manseng"), B: l("Gros manseng", "Petit manseng") }, "Jurançon sec": { B: l("Gros manseng", "Petit manseng") }, "Pacherenc du Vic-Bilh": {}, "Fronton": { R: "Négrette" }, "Gaillac": {}, "Buzet": { R: BDX }, "Irouléguy": { R: l("Tannat", CF) }, "Marcillac": { R: "Fer servadou" }, "Côtes de Gascogne": {}, "Côtes de Duras": {} },
  Savoie: { "Chignin-Bergeron": { B: "Roussanne" }, "Roussette de Savoie": { B: "Altesse" }, "Vin de Savoie": {} },
  Corse: { "Patrimonio": {}, "Ajaccio": {} }, Porto: { "Porto": {} }
};
const plat = s => " " + norm(s).replace(/[^a-z0-9]+/g, " ").trim() + " ";
const APP = Object.entries(T).flatMap(([r, A]) => Object.entries(A).map(([app, cep]) => ({ app, r, cep, m: plat(app) }))).sort((a, b) => b.m.length - a.m.length);
const NOMS = ["Cabernet sauvignon", "Cabernet franc", "Merlot", "Syrah", "Pinot noir", "Pinot gris", "Pinot blanc", "Chardonnay", "Riesling", "Gewurztraminer", "Sylvaner", "Chasselas", "Auxerrois", "Muscat ottonel", "Muscat", "Gamay", "Gamaret", "Sauvignon", "Chenin", "Viognier", "Grenache", "Carignan", "Mourvèdre", "Malbec", "Tannat", "Savagnin", "Poulsard", "Trousseau", "Aligoté", "Vermentino", "Marsanne", "Roussanne", "Saperavi", "Viorica", "Rară neagră", "Primitivo", "Tempranillo", "Sangiovese", "Nebbiolo", "Lambrusco"].map(n => ({ n, m: plat(n) })).sort((a, b) => b.m.length - a.m.length);

/** Appellation écrite dans le nom. « Domaine de Fleurie » est un nom de domaine : il ne compte pas. */
export function appellation(nom) {
  const t = plat(nom); for (const a of APP) { const i = t.indexOf(a.m); if (i >= 0 && !/ (domaine|chateau|clos|mas|maison|cave|caves|famille)( de| du| des| d| la| le| les| l)*$/.test(t.slice(0, i))) return a; } return null;
}
/** Cépages écrits en toutes lettres dans le nom. */
export function cepagesDuNom(nom) {
  let t = plat(nom).replace(/ (muscat de|clairette de) [a-z]+/g, " "); const R = []; for (const c of NOMS) { const i = t.indexOf(c.m); if (i >= 0) { R.push([i, c.n]); t = t.replace(c.m, " " + "_".repeat(c.m.length - 2) + " "); } } return R.sort((a, b) => a[0] - b[0]).map(x => x[1]).join(", ");
}
/** Remplit seulement ce qui est vide. te : cépages déduits de l'appellation, donc à confirmer. */
export function deduire(w) {
  // « Bordeaux » ou « Alsace » notés comme région ne disent pas l'appellation : on ne la devine pas.
  const n = { ...w, tk: { ...w.tk } }, a = appellation(n.tk.app || w.n) || (!n.tk.app && APP.find(x => x.m === plat(w.r || "") && x.app !== x.r)) || null;
  if (a) { n.tk.app ||= a.app; n.r ||= a.r; }
  if (!n.tk.cep && !w.dos?.cep) { const c = cepagesDuNom(w.n), t = plat(w.n), h = a?.app === "Champagne" && t.includes(" blanc de blancs ") ? CH : a?.app === "Champagne" && t.includes(" blanc de noirs ") ? l(PN, "Meunier") : a?.cep[w.c]; if (c) n.tk.cep = c; else if (h) Object.assign(n, { te: 1 }).tk.cep = h; }
  return n;
}
/** Appellations où le cépage est imposé, ou presque (85 % au moins) : le connaître par l'appellation suffit. */
const IMPOSE = new Set(["Chablis", "Petit Chablis", "Meursault", "Puligny-Montrachet", "Bourgogne aligoté", "Pommard", "Volnay", "Cornas", "Condrieu", "Château-Chalon", "Picpoul de Pinet", "Savennières", "Vouvray", "Beaujolais nouveau", "Morgon", "Fleurie", "Brouilly", "Côte de Brouilly", "Moulin-à-Vent", "Chénas", "Chiroubles", "Juliénas", "Régnié", "Saint-Amour"]);
/** Dans l'ordre : le vin, son année, sa composition. Une étape incertaine ne sert pas de base à la suivante, donc pas d'estimation. */
export function socle(w) {
  const a = appellation(w.tk?.app || ""), impose = !!a && IMPOSE.has(a.app) && !!a.cep[w.c] && !a.cep[w.c].includes(",");
  const k = !w.n || !w.c ? "c" : !w.y && !w.tz ? "y" : !w.dos?.cep && !impose && (!w.tk?.cep || w.te) ? "cep" : ""; return { ok: !k, k, m: { c: "couleur inconnue", y: "millésime inconnu", cep: "cépages non confirmés" }[k] || "" };
}
/** Infos de base encore absentes d'une fiche. */
/** Un vin sans millésime n'a rien à compléter de ce côté, une fois que c'est dit. */
export const manquantes = w => w.todo ? [] : [["y", "millésime", w.y || w.tz], ["app", "appellation", w.tk?.app], ["cep", "cépages", w.tk?.cep || w.dos?.cep], ["r", "région", w.r], ["vn", "vigneron", w.vg?.nom]].filter(x => !x[2]).map(x => x[1]);
