// Les photos d'étiquettes voyagent à part des données. Dans le fichier de la cave, une photo est remplacée par son
// numéro ; l'image va dans l'un des lots de photos. On n'enlève jamais rien d'un lot : deux téléphones ne peuvent pas s'effacer une photo.
export const LOTS = 8;
const CHAMPS = ["ph", "to", "tr", "tq"], NUMERO = /^ref:[0-9a-f]{14}$/;
export const estNumero = x => NUMERO.test(x || "");

const connus = new Map();
/** Numéro d'une photo, tiré de son contenu : la même photo a toujours le même. */
export function numero(s) {
  let n = connus.get(s); if (n) return n;
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  n = "ref:" + (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, "0");
  if (connus.size > 1500) connus.clear(); connus.set(s, n); return n;
}
export const lotDe = n => parseInt(n.slice(-4), 16) % LOTS;

/** Toutes les photos présentes sur cet appareil : numéro vers image. */
export function photosDe(etat) { const M = new Map(); for (const w of Object.values(etat.vins)) if (!w.del) for (const k of CHAMPS) if (w[k]) M.set(numero(w[k]), w[k]); return M; }
/** Photos que la cave connaît mais que cet appareil n'a pas encore reçues. */
export const attendues = etat => { const S = new Set(); for (const w of Object.values(etat.vins)) for (const n of Object.values(w.mq || {})) S.add(n); return S; };

/** Le fichier des données, sans les images. Le format 2 empêche une ancienne version de l'appli de l'ouvrir et de perdre les photos. */
export function alleger(etat, photos) {
  const vins = {};
  for (const [id, w] of Object.entries(etat.vins)) {
    const x = { ...w }; for (const k of CHAMPS) { const n = w[k] ? numero(w[k]) : w.mq?.[k]; if (n) x[k] = n; }
    delete x.mq; vins[id] = x;
  }
  return JSON.stringify({ app: "ma-cave", ...etat, v: 2, vins, photos });
}
/** Remet dans un fichier reçu les images que cet appareil a déjà. Les autres restent attendues. */
export function completerPhotos(brut, etat) {
  const M = photosDe(etat);
  for (const w of Object.values(brut?.vins || {})) if (w && typeof w === "object") for (const k of CHAMPS) if (estNumero(w[k]) && M.has(w[k])) w[k] = M.get(w[k]);
  return brut;
}
