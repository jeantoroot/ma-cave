// Inventaire en photos : des photos prises en vrac, devant puis dos, deviennent des bouteilles comptées et des fiches complétées.
// Tout est gardé sur l'appareil dès l'import. Rien n'est jamais sorti de la cave ici.
import { op } from "./stockage.js";
import { norm } from "./donnees.js";
import { joindreLots } from "./lot.js";
import { genre, completerBoisson } from "./boissons.js";
import { notees } from "./reconnaitre.js";

// ---------- Ce qui est gardé : l'état léger dans « serie », chaque photo et chaque lecture à part.
export const neuve = () => ({ L: [], lot: [], vu: [], d: Date.now() });
export const lireSerie = async () => (await op("readonly", s => s.get("serie"))) || null;
export const ecrireSerie = S => op("readwrite", s => s.put(structuredClone(S), "serie"));
export const lireCle = k => op("readonly", s => s.get("ser-" + k));
export const mettre = (k, v) => op("readwrite", s => s.put(v, "ser-" + k));
export const oter = L => op("readwrite", s => { let r; for (const k of L) r = s.delete("ser-" + k); return r || s.count(); });
export const vider = () => op("readwrite", s => { s.delete("serie"); return s.delete(IDBKeyRange.bound("ser-", "ser-\uffff")); });

// ---------- Ordre des prises
/** Heure de la prise écrite dans un JPEG (EXIF DateTimeOriginal), en millisecondes ; 0 si elle n'y est pas. */
export function heureExif(tampon) {
  const d = new DataView(tampon); try {
    if (d.getUint16(0) !== 0xffd8) return 0;
    for (let p = 2; p + 4 < d.byteLength;) {
      const m = d.getUint16(p), l = d.getUint16(p + 2); if (m >> 8 !== 0xff || m === 0xffda) return 0;
      if (m !== 0xffe1 || d.getUint32(p + 4) !== 0x45786966) { p += 2 + l; continue; }
      const t = p + 10, e = d.getUint16(t) === 0x4949, lire = o => {
        const R = {}; for (let i = 0, n = d.getUint16(o, e); i < n; i++) { const q = o + 2 + i * 12, c = d.getUint32(q + 4, e); R[d.getUint16(q, e)] = { v: d.getUint32(q + 8, e), c }; } return R;
      }, A = lire(t + d.getUint32(t + 4, e)), B = A[0x8769] ? lire(t + A[0x8769].v) : {}, x = B[0x9003] || A[0x0132]; if (!x) return 0;
      let s = ""; for (let i = 0; i < 19; i++) s += String.fromCharCode(d.getUint8(t + x.v + i)); return heureDe(s);
    }
  } catch { } return 0;
}
const heureDe = s => { const m = /(20\d\d)\D?([01]\d)\D?([0-3]\d)\D{1,2}([0-2]\d)\D?([0-5]\d)\D?([0-5]\d)/.exec(s); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : 0; };
/** Heure de prise d'une photo : dans l'image, sinon dans son nom, sinon la date du fichier. */
export async function heure(f) { let t = 0; try { t = heureExif(await f.slice(0, 262144).arrayBuffer()); } catch { } return t || heureDe(f.name) || f.lastModified || 0; }

// ---------- Regrouper devant et dos
/** Sans lecture : devant, dos, devant, dos. Un code-barres est presque toujours au dos. f : "a" devant, "b" dos, "x" ignorée ; m : choisi à la main. */
export function alterner(lot) {
  let avant = "b"; return lot.map(x => { const f = x.m || x.ia ? x.f : x.c ? "b" : avant === "a" ? "b" : "a"; if (f !== "x") avant = f; return { ...x, f }; });
}
/** Une photo de devant commence une bouteille, celles du dos s'y ajoutent. */
export function grouper(lot) {
  const G = []; for (const x of lot) { if (x.f === "x") continue; if (x.f === "a" || !G.length) G.push({ a: x, b: [] }); else G.at(-1).b.push(x); } return G;
}

// ---------- Reconnaître
const CEPAGES = ["riesling", "sylvaner", "pinot blanc", "pinot gris", "pinot noir", "gewurztraminer", "gewurz", "muscat", "chasselas", "auxerrois", "chardonnay", "savagnin", "trousseau", "poulsard", "aligote", "sauvignon", "chenin", "viognier", "syrah", "grenache", "merlot", "malbec", "gamay", "cabernet", "cinsault", "mourvedre"];
// Deux bouteilles du même domaine se distinguent souvent par un seul de ces mots.
const CUVEES = ["grand cru", "premier cru", "1er cru", "vieilles vignes", "vendanges tardives", "grains nobles", "reserve", "prestige", "tradition", "moelleux", "demi sec", "brut", "rose", "blanc de blancs", "blanc de noirs", "vin jaune", "vin de paille", "cremant"];
const plat = s => " " + norm(s).replace(/[^a-z0-9]+/g, " ").trim() + " ", dans = (L, t) => L.filter(m => t.includes(" " + m + " ") || t.includes(" " + m + "s "));
/** Vrai si l'étiquette et la fiche disent deux choses différentes : couleur, cépage ou cuvée. */
export function contredit(l, w) {
  if (genre(l) !== genre(w)) return true;
  if (l.c && w.c && l.c !== w.c) return true;
  const a = plat(l.n), b = plat(w.n), ca = dans(CEPAGES, a).map(x => x.slice(0, 6) === "gewurz" ? "gewurz" : x), cb = dans(CEPAGES, b).map(x => x.slice(0, 6) === "gewurz" ? "gewurz" : x), la = plat(l.n + " " + (l.tk?.app || "") + " " + (l.tk?.cep || "")), fb = plat(w.n + " " + (w.tk?.app || "") + " " + (w.tk?.cep || ""));
  if (ca.length && cb.length ? !ca.some(x => cb.includes(x)) : ca.length ? w.tk?.cep && !ca.some(x => plat(w.tk.cep).includes(" " + x)) : cb.length && l.tk?.cep && !cb.some(x => plat(l.tk.cep).includes(" " + x))) return true;
  return dans(CUVEES, a).some(x => !fb.includes(" " + x)) || dans(CUVEES, b).some(x => !la.includes(" " + x));
}
/** Décide quel vin est sur la photo. w : sûr ; sinon L : les candidats à proposer. enCave(id) : bouteilles en cave. */
export function decider(l, codes, vins, enCave) {
  const S = l.n ? notees(l, vins) : [], K = vins.filter(w => codes.some(c => w.ean.includes(c))), an = w => (w.y ? l.y === w.y : !l.y) && !(l.zb?.a && w.zb?.a && l.zb.a !== w.zb.a); // même année et, pour un spiritueux, pas un autre âge
  const L = [...new Set([...K.filter(an), ...S.map(x => x.w), ...K].map(w => w.id))].slice(0, 5), bon = w => enCave(w.id) > 0 && an(w) && !contredit(l, w);
  const k = K.filter(w => bon(w) && S.some(x => x.w === w)); if (k.length === 1) return { w: k[0].id, L };
  const [x, ...R] = S.filter(x => an(x.w)).sort((a, b) => b.n - a.n); if (x && x.n >= .72 && bon(x.w) && !R.some(y => y.n > x.n - .12)) return { w: x.w.id, L };
  return { w: "", L };
}

// ---------- Compléter la fiche
const vides = (a, b) => Object.fromEntries(Object.keys({ ...b, ...a }).map(k => [k, a?.[k] || b?.[k] || ""]));
/** Remplit ce qui manque avec ce qui est lu sur l'étiquette. Ce qui est déjà noté ne change pas, sauf des cépages seulement estimés. */
export function completerDevant(w, l, codes = []) {
  const n = { ...w, ean: [...new Set([...(w.ean || []), ...codes])] }; if (!l?.n) return n;
  const b = w.zb ? completerBoisson(w, l) : w; if (w.zb) { n.zb = b.zb; n.cl = b.cl; n.r = b.r; }
  for (const k of ["c", "r"]) n[k] ||= l[k] || ""; if (!n.y && !n.tz && l.y) n.y = l.y;
  n.tk = vides(b.tk, l.tk); n.vg = vides(b.vg, l.vg); if (w.te && l.tk?.cep) { n.tk.cep = l.tk.cep; n.te = 0; } if (!n.acc?.length) n.acc = l.acc || []; if (l.nl) n.nl = joindreLots(w.nl, l.nl); return n;
}
/** Ce qui a changé, pour pouvoir revenir en arrière si ce n'était pas ce vin. */
export function ecart(a, b) { const av = {}, ap = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== "u" && JSON.stringify(a[k]) !== JSON.stringify(b[k])) { av[k] = a[k]; ap[k] = b[k]; } return { av, ap }; }
export function remettre(w, { av, ap }) { const n = { ...w }; for (const k in ap) if (JSON.stringify(w[k]) === JSON.stringify(ap[k])) { if (av[k] === undefined) delete n[k]; else n[k] = av[k]; } return n; }

// ---------- Bilan
/** Ce qui existe, ce qui n'a pas été vu, ce qui est en plus. Chaque bouteille photographiée compte pour une. */
export function compte(S, C) {
  const V = new Map(); for (const x of S.L) if (x.e === "ok" && C.vin(x.w)) V.set(x.w, (V.get(x.w) || 0) + 1);
  const R = { vues: [...V.values()].reduce((a, b) => a + b, 0), total: C.enCave().length, manque: [], plus: [], doutes: S.L.filter(x => x.e === "doute"), attente: S.L.filter(x => x.e === "att").length, dos: S.L.filter(x => x.e === "ok" && x.d).length };
  for (const w of C.fiches()) { const m = C.enCave(w.id).length - (V.get(w.id) || 0); if (m > 0) R.manque.push({ w, n: m }); }
  for (const [id, v] of V) { const n = v - C.enCave(id).length; if (n > 0) R.plus.push({ w: C.vin(id), n }); } return R;
}

/** Bouteilles reconnues ailleurs, d'après ses photos. Redonner le même lot ne les compte pas deux fois. Renvoie le nombre ajouté. */
export function recevoir(S, { lot, L }, existe) {
  const cle = String(lot || "lot").slice(0, 40); let n = 0; if (!Array.isArray(L)) return 0; const avant = S.L.filter(x => !x.im).map(x => x.id);
  for (const { id, w } of L.slice(0, 2000)) { const i = cle + ":" + String(id).slice(0, 60); if (!id || !existe(w) || S.L.some(x => x.id === i) || S.im?.includes(i)) continue; S.L.push({ id: i, a: "", b: [], c: [], e: "ok", C: [], w, d: 0, dv: 1, im: cle }); S.im = [...(S.im || []), i]; n++; }
  if (n) { S.fini = 0; if (avant.length) S.av = [...new Set([...(S.av || []), ...avant])]; } return n;
}

/** Ce que vaut un code-barres scanné. t : « un » (un seul vin possible, il en reste à voir), « choix » (plusieurs années, L : celles qui restent),
    « trop » (toutes déjà vues), « hors » (connu, plus aucune en cave), « rien » (code inconnu). T : toutes les années connues. vins : ceux en cave et ceux déjà bus. */
export function parScan(code, S, C, vins) {
  const T = (noms => vins.filter(w => noms.has(norm(w.n))))(new Set(vins.filter(w => w.ean?.includes(code)).map(w => norm(w.n)))).sort((a, b) => (a.y || 0) - (b.y || 0)).map(w => w.id);
  const K = T.filter(id => C.enCave(id).length), L = K.filter(id => C.enCave(id).length > vues(S, id)); if (!T.length) return { t: "rien", L: [], T };
  return !K.length ? { t: "hors", L: T, T } : !L.length ? { t: "trop", L: K, T } : K.length === 1 ? { t: "un", L, T } : { t: "choix", L, T };
}
/** Combien de bouteilles de ce vin ont déjà été comptées. */
export const vues = (S, id) => S ? S.L.filter(x => x.e === "ok" && x.w === id).length : 0;

// ---------- Dossier du téléphone où copier les photos
export const garderDossier = d => op("readwrite", s => s.put(d, "dossier"));
export const lireDossier = () => op("readonly", s => s.get("dossier"));
