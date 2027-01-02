// Photos prises à la chaîne : gardées tout de suite sur l'appareil, recadrées plus tard si la cave n'a pas de réseau.
import { op } from "./stockage.js";
/** Vin sans photo à lui : aucune image, ou seulement une image du web. */
export const sansPhoto = w => !w.todo && (!w.ph || !!w.pw);
/** Dans l'ordre où on passe devant : casier par casier, rangée par rangée, puis les endroits sans casier, puis le reste. */
export function tournee(C) {
  const O = [...C.casiers(), ...C.zones()].map(r => r.id), P = new Map();
  for (const [k, b] of Object.entries(C.plan())) { const [c, x, y] = k.split(":"), r = [O.indexOf(c), +y, +x], a = P.get(b.w); if (!a || (r[0] - a.r[0] || r[1] - a.r[1] || r[2] - a.r[2]) < 0) P.set(b.w, { r, k }); }
  return C.fiches().filter(w => C.enCave(w.id).length && sansPhoto(w)).map(w => ({ w, k: P.get(w.id)?.k || "", r: P.get(w.id)?.r || [999, 0, 0] })).sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1] || a.r[2] - b.r[2] || a.w.n.localeCompare(b.w.n));
}
export const file = async () => (await op("readonly", s => s.get("photos"))) || [];
/** p : la photo. prov : l'image affichée en attendant, pour savoir si elle a été changée entre-temps. */
export async function garder(id, p, prov) { const L = (await file()).filter(x => x.id !== id); await op("readwrite", s => { s.put(p, "photo-" + id); return s.put([...L, { id, prov, n: 0 }], "photos"); }); }
export const photo = id => op("readonly", s => s.get("photo-" + id));
export async function retirer(id) { const L = (await file()).filter(x => x.id !== id); await op("readwrite", s => { s.delete("photo-" + id); return s.put(L, "photos"); }); }
export async function rate(id) { const L = await file(), x = L.find(x => x.id === id); if (x) { x.n++; await op("readwrite", s => s.put(L, "photos")); } return x?.n || 9; }
