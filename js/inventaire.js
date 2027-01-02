// Inventaire : on pointe les bouteilles endroit par endroit, puis on compare avec la cave.
import { norm } from "./donnees.js";

/** Endroit de chaque bouteille en cave : identifiant du casier ou de l'endroit, vide si elle est à ranger. */
export function lieux(C) { const L = Object.fromEntries(C.enCave().map(b => [b.id, ""])); for (const [k, b] of Object.entries(C.plan())) L[b.id] = k.split(":")[0]; return L; }

/** Pointe une bouteille de ce vin ici. Prend d'abord une bouteille attendue ici, sinon une d'ailleurs, sinon une en trop. */
export function pointer(inv, C, w, lieu) {
  const L = lieux(C), B = C.enCave(w).filter(b => inv.vus[b.id] === undefined), b = B.find(b => L[b.id] === lieu) || B.find(b => !L[b.id]) || B[0];
  if (b) { inv.vus[b.id] = lieu; return L[b.id] === lieu ? "ici" : "ailleurs"; }
  inv.plus.push({ w, l: lieu }); return "plus";
}

/** Écarts pour les endroits terminés. */
export function bilan(inv, C) {
  const L = lieux(C), R = { manque: [], bouge: [], plus: inv.plus.filter(p => C.vin(p.w)) };
  for (const b of C.enCave()) { const v = inv.vus[b.id]; if (v === undefined) { if (inv.faits.includes(L[b.id])) R.manque.push(b); } else if (v !== L[b.id]) R.bouge.push([b, v]); }
  return R;
}
/** Le même vin dans tous ses millésimes en cave. */
export const freres = (C, w) => C.fiches().filter(x => norm(x.n) === norm(w.n));
