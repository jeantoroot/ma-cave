// Une bouteille gardée pour une occasion. La réservation appartient à une bouteille précise, pas au vin :
// les autres bouteilles du même vin restent libres. Elle ne change ni le stock, ni le rangement.
// xr : { o: occasion, d: "2027-03-28" ou vide, t: plat ou note, i: numéro venu d'un fichier, m: changée à la main, n: annulée }
import { resaSure } from "./donnees.js";

const jourDe = t => new Date(t).toLocaleDateString("sv"), J = 864e5;
export const active = b => !!b?.xr && !b.xr.n;
/** Bouteilles réservées encore en cave, par date. Celles sans date viennent à la fin. */
export const reservees = (C, id) => C.enCave(id).filter(active).sort((a, b) => (a.xr.d || "9") < (b.xr.d || "9") ? -1 : (a.xr.d || "9") > (b.xr.d || "9") ? 1 : a.id < b.id ? -1 : 1);
export const libres = (C, id) => C.enCave(id).filter(b => !active(b));
/** Plus aucune bouteille libre : le vin n'est plus proposé. */
export const toutReserve = (C, id) => !libres(C, id).length && reservees(C, id).length > 0;
/** Date en toutes lettres. Une réservation notée seulement « Dimanche » ne répète pas le jour. */
export function quand(x, an = new Date().getFullYear()) {
  const d = x.d ? new Date(x.d + "T12:00:00") : null, j = d ? d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", ...(d.getFullYear() !== an ? { year: "numeric" } : {}) }) : "";
  const maj = s => s.charAt(0).toUpperCase() + s.slice(1); if (!j) return maj(x.o || "Sans occasion précise");
  return !x.o || j.startsWith(x.o.toLowerCase() + " ") ? maj(j) : `${maj(x.o)}, ${j}`;
}
/** passee : la date est derrière nous, et la bouteille est toujours là. */
export const passee = (b, t = Date.now()) => !!b.xr.d && b.xr.d < jourDe(t);
/** À rappeler à l'accueil : dans les deux semaines, ou passée sans réponse. */
export const proches = (C, t = Date.now()) => reservees(C).filter(b => b.xr.d && b.xr.d <= jourDe(t + 14 * J));
/** La bouteille à prendre : celle que l'on regarde, sinon celle réservée pour aujourd'hui, sinon une bouteille libre, et rangée si possible. */
export function aPrendre(C, id, k = "") {
  const P = C.plan(), L = C.enCave(id); if (k && P[k]?.w === id) return P[k]; const ids = new Set(Object.values(P).map(b => b.id)), rang = b => !active(b) ? 1 : b.xr.d === jourDe(Date.now()) ? 0 : 2;
  return [...L].sort((a, b) => rang(a) - rang(b) || ids.has(b.id) - ids.has(a.id))[0] || null;
}
/** Enregistre ou change une réservation. Le numéro du fichier reste, pour que le même import ne la remplace pas. */
export const poser = (b, { o, d, t }) => ({ ...b, xr: { o, d, t, ...(b.xr?.i ? { i: b.xr.i } : {}), m: 1 } });
/** Libère la bouteille. Une réservation venue d'un fichier laisse une trace, sinon le fichier la ferait revenir. */
export const liberer = b => ({ ...b, xr: b.xr?.i ? { i: b.xr.i, n: 1 } : null });
/** Ancienne réservation, notée sur le vin : elle passe sur chacune de ses bouteilles. */
export function reprendreAnciennes(C) {
  return C.vins().filter(w => w.rv).flatMap(w => [["vins", { ...w, rv: "" }], ...libres(C, w.id).filter(b => !b.xr).map(b => ["bts", { ...b, xr: { o: w.rv, d: "", t: "", m: 1 } }])]);
}
/** Lit un fichier de réservations. Rien n'est écrit ici : L est ce qu'il faut enregistrer, le reste sert au compte rendu. */
export function importerResas(C, brut) {
  const R = { L: [], neuves: 0, changees: 0, pareilles: 0, gardees: 0, refus: [] }, prises = new Set(), connues = new Map(C.toutes().filter(b => b.xr?.i).map(b => [b.xr.i, b]));
  for (const r of (Array.isArray(brut.reservations) ? brut.reservations : []).slice(0, 500)) {
    const x = resaSure({ o: r?.occasion, d: r?.date, t: r?.accord_et_notes, i: r?.reservation_id }), nom = String(r?.cuvee || r?.bouteille_id || "Ligne sans nom").slice(0, 80), non = m => R.refus.push(`${nom} : ${m}.`);
    if (!x?.i || r.statut && r.statut !== "reservee") { non(x?.i ? "elle n'est pas marquée comme réservée" : "numéro de réservation absent ou illisible"); continue; }
    if (prises.has(x.i)) { R.pareilles++; continue; } prises.add(x.i);
    const deja = connues.get(x.i);
    if (deja) {
      // Ouverte, annulée ou changée dans l'appli : c'est l'appli qui a raison.
      if (deja.s || deja.xr.n || deja.xr.m) R.gardees++; else if (deja.id !== r.bouteille_id) non("déjà réservée sur une autre bouteille"); else if (JSON.stringify(deja.xr) === JSON.stringify(x)) R.pareilles++; else { R.L.push(["bts", { ...deja, xr: x }]); R.changees++; }
      continue;
    }
    const b = C.toutes().find(b => b.id === r.bouteille_id);
    if (!b) non("bouteille introuvable dans ta cave"); else if (r.vin_id && b.w !== r.vin_id) non("le vin et la bouteille ne correspondent pas"); else if (b.s) non("déjà sortie de la cave"); else if (b.xr || R.L.some(([, y]) => y.id === b.id)) non("déjà réservée pour autre chose"); else { R.L.push(["bts", { ...b, xr: x }]); R.neuves++; }
  }
  return R;
}
