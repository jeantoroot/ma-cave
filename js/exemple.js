// Cave d'exemple, pour essayer l'appli sans compte. Vins inventés, jamais envoyés dans Drive.
const AN = new Date().getFullYear();
// Nom, millésime (en âge), couleur, région, début et fin d'apogée (depuis cette année), valeur, nombre, accords
const VINS = [
  ["Clos des Hirondelles", 9, "R", "Saint-Émilion", -3, 4, 34, 2, ["Gigot d'agneau", "Magret de canard", "Vieux gouda"]],
  ["Domaine du Vieux Lavoir", 4, "R", "Chinon", -2, 2, 13, 3, ["Rillettes", "Poulet rôti", "Sainte-maure"]],
  ["Les Trois Sentiers", 2, "R", "Beaujolais-Villages", -1, 0, 9, 2, ["Charcuterie", "Pizza maison", "Saint-marcellin"]],
  ["Château Bellombre", 15, "R", "Pauillac", -4, -1, 58, 1, ["Côte de bœuf", "Pigeon rôti", "Brie de Meaux"]],
  ["Mas de la Garrigue", 5, "R", "Faugères", -2, 3, 15, 2, ["Daube", "Côtelettes au thym", "Tomme de brebis"]],
  ["Domaine des Brumes", 1, "R", "Cornas", 5, 15, 46, 2, ["Gibier", "Bœuf braisé", "Comté affiné"]],
  ["La Petite Ourse", 1, "B", "Muscadet", 0, 2, 9, 2, ["Huîtres", "Moules marinières", "Chèvre frais"]],
  ["Domaine de l'Écluse", 5, "B", "Meursault", -1, 4, 52, 1, ["Saint-Jacques", "Poularde à la crème", "Comté"]],
  ["Les Pierres Bleues", 3, "B", "Alsace, riesling", -1, 6, 16, 2, ["Choucroute", "Truite aux amandes", "Munster"]],
  ["Cabanon rose", 2, "P", "Côtes de Provence", -1, -1, 11, 2, ["Salade niçoise", "Grillades", "Pissaladière"]],
  ["Maison Aubépine, brut", 0, "S", "Champagne", -1, 2, 32, 2, ["Apéritif", "Gougères", "Saumon fumé"]],
  ["Clos Mirabel", 8, "D", "Sauternes", -2, 12, 38, 1, ["Roquefort", "Foie gras", "Tarte à l'abricot"]]
];
const MOTS = [["Élégant", "Charpenté"], ["Fruité", "Souple"], ["Léger", "Fruité"], ["Puissant", "Boisé"], ["Épicé", "Charpenté"], ["Puissant", "Épicé"], ["Vif", "Minéral"], ["Rond", "Boisé"], ["Sec", "Minéral"], ["Léger", "Fruité"], ["Vif", "Brioché"], ["Liquoreux", "Miellé"]];
export function exemple() {
  const u = Date.now(), jour = 864e5, vins = {}, bts = {}, places = { R: [], X: [] };
  for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) places.R.push(`demo-a:${x}:${y}`);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) places.X.push(`demo-b:${x}:${y}`);
  VINS.forEach(([n, age, c, r, f, t, v, q, acc], i) => {
    const id = "demo-v" + i;
    vins[id] = { id, u, n, y: age ? AN - age : 0, c, r, f: AN + f, t: AN + t, fe: "est", h: [{ d: u - 300 * jour, v: Math.round(v * .9), s: "Achat" }, { d: u - 20 * jour, v, s: "Exemple" }], acc, si: { e: "est", m: MOTS[i] }, ...(i === 0 ? { ta: ["Coup de cœur"] } : i === 11 ? { ta: ["Cadeau"] } : {}) };
    for (let k = 0; k < q; k++) { const b = `demo-b${i}-${k}`; bts[b] = { id: b, u, w: id, k: i === 6 && k ? "" : places[c === "R" ? "R" : "X"].shift() || "" }; }
  });
  bts["demo-s1"] = { id: "demo-s1", u, w: "demo-v1", k: "", s: { d: u - 6 * jour, w: "Bue", n: 4, o: "Entre amis", p: "", c: "Fruits rouges, très souple. Parfait avec le poulet." } };
  bts["demo-s2"] = { id: "demo-s2", u, w: "demo-v10", k: "", s: { d: u - 40 * jour, w: "Offerte", n: 0, o: "Fête", p: "", c: "" } };
  return { app: "ma-cave", v: 1, vins, bts, reg: {}, cas: {
    "demo-a": { id: "demo-a", u, n: "Grand casier", cols: 6, rows: 4, mat: "metal", x: 0, y: 0, th: ["vite", "fete", "rouge", "garde"] },
    "demo-b": { id: "demo-b", u, n: "Casier en bois", cols: 4, rows: 3, mat: "bois", x: 7, y: 1, th: ["clair", "clair", "bulles"] } } };
}
