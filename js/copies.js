// Copies datées de la cave, gardées sur l'appareil, et retour à l'une d'elles.
import { lire, ecrire, TABLES } from "./donnees.js";
import { op } from "./stockage.js";
const J = 864e5, jourDe = t => new Date(t).toLocaleDateString("sv");
/** Combien garder : les 7 derniers jours, puis une par semaine pendant un mois et demi, puis une par mois pendant un an. Une copie faite avant un import ou un retour en arrière reste 30 jours. */
export function aGarder(L, t = Date.now()) {
  const vus = new Set(); return [...L].sort((a, b) => b.t - a.t).filter(c => {
    const age = (t - c.t) / J; if (c.m) return age < 30; if (age < 7) return true;
    const k = age < 45 ? "s" + Math.floor(c.t / J / 7) : age < 366 ? "m" + jourDe(c.t).slice(0, 7) : ""; if (!k || vus.has(k)) return false; vus.add(k); return true;
  });
}
const bouteilles = e => Object.values(e.bts).filter(b => !b.del && !b.s && e.vins[b.w] && !e.vins[b.w].del).length;
/** Change dès qu'une fiche change : évite deux copies identiques. */
export const empreinte = e => { let n = 0, u = 0, s = 0; for (const t of TABLES) if (t !== "reg") for (const r of Object.values(e[t])) { n++; u = Math.max(u, r.u || 0); s = (s + (r.u || 0)) % 1e12; } return [n, u, s].join("-"); };
export const lister = async () => (await op("readonly", s => s.get("copies"))) || [];
/** Garde une copie. m : pourquoi (« avant un import »), vide pour la copie du jour. Les clés n'y sont jamais. */
export async function copier(etat, m = "") {
  if (!Object.values(etat.vins).some(w => !w.del)) return null;
  const L = await lister(), t = Date.now(), p = empreinte(etat); if (L.some(c => c.p === p) || !m && L.some(c => !c.m && jourDe(c.t) === jourDe(t))) return null;
  const texte = ecrire(etat, false), c = { k: "copie-" + t, t, m, p, n: bouteilles(etat), o: texte.length }, reste = aGarder([...L, c], t), jetees = L.filter(x => !reste.includes(x));
  await op("readwrite", s => { s.put(texte, c.k); for (const x of jetees) s.delete(x.k); return s.put(reste, "copies"); }); return c;
}
export const ouvrir = async k => lire(await op("readonly", s => s.get(k)));
/** Ce qu'il faut enregistrer pour revenir à une copie. Les clés et les réglages restent ceux d'aujourd'hui. bilan : combien de vins reviennent, changent ou partent. */
export function retour(etat, copie) {
  const L = [], nu = r => JSON.stringify({ ...r, u: 0 }), bilan = { reviennent: 0, changent: 0, partent: 0, bouteilles: bouteilles(copie) };
  for (const t of TABLES) {
    if (t === "reg") continue;
    for (const [id, r] of Object.entries(copie[t])) { const a = etat[t][id]; if (a && nu(a) === nu(r)) continue; L.push([t, r.del ? { id, del: 1 } : { ...r }]); if (t === "vins") bilan[r.del ? "partent" : !a || a.del ? "reviennent" : "changent"] += r.del && (!a || a.del) ? 0 : 1; }
    for (const [id, a] of Object.entries(etat[t])) if (!a.del && !copie[t][id]) { L.push([t, { id, del: 1 }]); if (t === "vins") bilan.partent++; }
  }
  return { L, bilan };
}
