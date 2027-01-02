// État de la cave. Chaque fiche porte `u`, sa date de modification : la fusion
// entre deux téléphones garde, fiche par fiche, la version la plus récente.
import { debut } from "./annees.js";
import { boissonSure, genre, sorte, GENRES } from "./boissons.js";
import { bonProfil, profil } from "./profil.js";
import { estNumero } from "./phototheque.js";
import { lotsSurs } from "./lot.js";
export const TABLES = ["vins", "bts", "cas", "reg"];
export const vide = () => ({ v: 1, vins: {}, bts: {}, cas: {}, reg: {} });
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// À date égale, la fiche qui a ses photos l'emporte sur celle qui les attend encore.
const plusRecent = (a, b) => a.u !== b.u ? a.u > b.u : !a.mq !== !b.mq ? !a.mq : JSON.stringify(a) > JSON.stringify(b);

/** Fusionne `autre` dans `etat`. Dit si `etat` a changé et si `autre` était en retard. */
export function fusionner(etat, autre) {
  let change = false, retard = false;
  for (const t of TABLES) {
    const a = etat[t], b = autre[t] || {};
    for (const id of Object.keys(b)) {
      if (["__proto__", "constructor", "prototype"].includes(id)) continue;
      if (!a[id] || plusRecent(b[id], a[id])) { a[id] = b[id]; change = true; }
    }
    for (const id of Object.keys(a)) if (!b[id] || plusRecent(a[id], b[id])) retard = true;
  }
  return { change, retard };
}

/** Mots personnels : libres, courts, sans doublon. */
const mesMots = L => [...new Map((Array.isArray(L) ? L : []).map(x => txt(x, 30).replace(/\s+/g, " ").trim()).filter(Boolean).map(x => [norm(x), x])).values()].slice(0, 8);
/** Mots personnels déjà utilisés dans la cave, les plus fréquents d'abord. */
export const motsConnus = vins => { const M = new Map(); for (const m of vins.flatMap(w => w.ta || [])) { const k = norm(m), x = M.get(k) || { m, n: 0 }; x.n++; M.set(k, x); } return [...M.values()].sort((a, b) => b.n - a.n || a.m.localeCompare(b.m, "fr")).map(x => x.m); };

const nb = (x, max = 1e6) => { const n = Number(x); return n > 0 && n < max ? n : 0; };
const txt = (s, n) => String(s ?? "").slice(0, n);
const lien = u => /^https:\/\//.test(u || "") ? txt(u, 2000) : "";

const fiche = (o, champs) => Object.fromEntries(Object.entries(champs).map(([k, n]) => [k, txt(o?.[k], n).trim()]));

const imageSure = x => /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(x || "") ? x : "";
/** Photos pas encore reçues sur cet appareil, voir phototheque.js. */
/** Les photos d'une bouteille après celle de devant, dans l'ordre : le rang et son champ. */
export const VUES = { 2: "to", 3: "tr", 4: "tq" };
/** Première place libre pour une photo de plus, ou 0 si les quatre sont là. « pris » : places déjà promises. */
export const placeLibre = (w, pris = () => false) => +Object.keys(VUES).find(n => !w[VUES[n]] && !w.mq?.[VUES[n]] && !pris(n)) || 0;
const manquantes = r => { const o = {}; for (const k of ["ph", "to", "tr", "tq"]) if (!imageSure(r[k])) { const n = estNumero(r[k]) ? r[k] : r.mq?.[k]; if (estNumero(n)) o[k] = n; } return Object.keys(o).length ? { mq: o } : {}; };
/** Vin sans millésime : une durée de garde en années, comptée depuis l'entrée en cave. Les années calculées servent
    seulement de repère pour les listes et les rappels. Une année notée ensuite efface cette durée. */
function garde(r) {
  const y = nb(r.y, 2200), d = nb(r.tv?.d, 1e14), G = Array.isArray(r.tw) ? r.tw.map(x => Math.round(Number(x))) : [], ok = G.length === 2 && G[0] >= 0 && G[1] >= G[0] && G[1] > 0 && G[1] <= 80;
  if (!ok) return { f: nb(r.f, 2300), t: nb(r.t, 2300) }; if (y) return { f: 0, t: 0, fe: "", fx: "" };
  const x = debut({ tv: d ? { d } : null, ra: nb(r.ra, 2200), or: r.or || [] }), an = x ? new Date(x).getFullYear() : 0; return { tw: G, f: an && an + G[0], t: an && an + G[1] };
}
/** Réservation d'une bouteille, voir reservations.js. Annulée, elle ne garde que son numéro de fichier. */
export function resaSure(x) {
  const i = /^[\w:.-]{1,80}$/.test(x?.i || "") ? x.i : ""; if (!x) return null; if (x.n) return i ? { i, n: 1 } : null;
  const d = /^\d{4}-\d\d-\d\d$/.test(x.d || "") && !isNaN(Date.parse(x.d)) ? x.d : "", o = txt(x.o, 60).trim(), t = txt(x.t, 400).trim();
  return o || d || t ? { o, d, t, ...(i ? { i } : {}), ...(x.m ? { m: 1 } : {}) } : null;
}
const primesSures = L => (Array.isArray(L) ? L : []).slice(0, 4).map(p => ({ d: txt(p?.d, 40).trim(), s: txt(p?.s, 80).trim(), u: lien(p?.u), ...(imageSure(p?.im) && p.im.length < 4e4 ? { im: p.im } : {}) })).filter(p => p.d && p.s && (p.u || p.im)); // une page, ou la photo du macaron
const questionsSures = L => (Array.isArray(L) ? L : []).slice(-8).map(q => ({ k: q?.k, v: txt(q?.v, 120).trim(), t: txt(q?.t, 120), u: lien(q?.u), ...(q?.non ? { non: 1 } : {}) })).filter(q => ["app", "cep", "deg", "vn", "r", "cl", "zt"].includes(q.k) && q.v);
/** Prix en ligne des recherches précédentes, pour suivre leur évolution. */
const anciens = L => (Array.isArray(L) ? L : []).slice(-12).map(p => ({ d: nb(p?.d, 1e14), v: nb(p?.v), y: nb(p?.y, 2200) })).filter(p => p.d && p.v);
/** Remet une fiche dans sa forme exacte : mêmes champs, même ordre, valeurs sûres. */
export function propre(t, id, r) {
  const u = nb(r.u, 1e14) || 1;
  if (r.del) { return { id, del: 1, u }; }
  const z = t === "vins" && boissonSure(r.zb, r.n); if (z) r = { ...r, c: "", si: null, tw: null, f: 0, t: 0, po: null, qs: (Array.isArray(r.qs) ? r.qs : []).filter(q => ["deg", "cl", "zt"].includes(q?.k)) }; // ni couleur, ni apogée, ni goût de vin
  const g = t === "vins" ? garde(r) : null;
  if (t === "vins") return {
    // zb : pas un vin, voir boissons.js. tz : sans millésime, c'est voulu. tw : durée de garde. tv : entrée en cave (date, et si elle vient du scan ou de lui). to : photo du dos (tp : recadrée). tr : troisième photo, côté, goulot ou date.
    // Ces champs, « te » (cépages estimés), « ta » (mots personnels), « sp » (à ne pas réunir avec ses autres millésimes), « si » (goût, voir profil.js), « sh » (repérée en magasin : date, prix vu, magasin, voir envies.js), « rc » (coup de cœur), « ra » (récolte au plus tard, voir annees.js), « qs » (questions en attente ou refusées, voir doutes.js), « qr » (page du QR code de l'étiquette, et date de sa lecture), « po » (période d'origine, quand il a noté la sienne), « or » (médailles et étoiles, voir primes.js) et « od » (date de leur recherche), « oa » (avis d'un guide), « pr » (offerte par, ou achetée chez), « rp » (à racheter), « rv » (réservée pour), « no » (note personnelle) et « nl » (numéros de lot, tels quels, voir lot.js) se placent avant « n », dans l'ordre inverse de l'alphabet : à date égale, la fiche qui en a l'emporte sur celle d'une ancienne version de l'appli.
    id, u, ...(z ? { zb: z } : {}), ...(r.tz && !nb(r.y, 2200) ? { tz: 1 } : {}), ...(g.tw ? { tw: g.tw } : {}), ...(nb(r.tv?.d, 1e14) ? { tv: { d: nb(r.tv.d, 1e14), s: r.tv.s === "moi" ? "moi" : "scan", ...(r.tv.a ? { a: 1 } : {}) } } : {}), ...(imageSure(r.tr) && r.tr.length < 2e5 ? { tr: r.tr } : {}), ...(imageSure(r.tq) && r.tq.length < 2e5 ? { tq: r.tq } : {}), ...(r.tp && imageSure(r.to) ? { tp: 1 } : {}), ...(imageSure(r.to) && r.to.length < 2e5 ? { to: r.to } : {}), ...(r.te && r.tk?.cep ? { te: 1 } : {}), ...(mesMots(r.ta).length ? { ta: mesMots(r.ta) } : {}), ...(r.sp ? { sp: 1 } : {}), ...(r.si ? { si: bonProfil(r.si, r.c) } : {}), ...(nb(r.sh?.d, 1e14) ? { sh: { d: nb(r.sh.d, 1e14), ...(nb(r.sh.v, 1e5) ? { v: nb(r.sh.v, 1e5) } : {}), ...(txt(r.sh.m, 60).trim() ? { m: txt(r.sh.m, 60).trim() } : {}) } } : {}), ...(txt(r.rv, 60).trim() ? { rv: txt(r.rv, 60).trim() } : {}), ...(r.rp ? { rp: 1 } : {}), ...(r.rc ? { rc: 1 } : {}), ...(nb(r.ra, 2200) >= 1950 && !nb(r.y, 2200) && !z ? { ra: nb(r.ra, 2200) } : {}), ...(questionsSures(r.qs).length ? { qs: questionsSures(r.qs) } : {}), ...(lien(r.qr?.u) ? { qr: { u: lien(r.qr.u), ...(nb(r.qr.l, 1e14) ? { l: nb(r.qr.l, 1e14) } : {}) } } : {}), ...(txt(r.pr?.v, 60).trim() ? { pr: { q: r.pr.q === "a" ? "a" : "o", v: txt(r.pr.v, 60).trim() } } : {}), ...(nb(r.po?.t, 2300) && r.fe === "moi" ? { po: { f: nb(r.po.f, 2300), t: nb(r.po.t, 2300), e: ["web", "est", "dos"].includes(r.po.e) ? r.po.e : "est" } } : {}), ...(primesSures(r.or).length ? { or: primesSures(r.or) } : {}), ...(nb(r.od, 1e14) ? { od: nb(r.od, 1e14) } : {}), ...(avisSur(r.oa, nb(r.y, 2200)) ? { oa: avisSur(r.oa, nb(r.y, 2200)) } : {}), ...(txt(r.no, 1000).trim() ? { no: txt(r.no, 1000).trim() } : {}), ...(lotsSurs(r.nl).length ? { nl: lotsSurs(r.nl) } : {}), n: txt(r.n, 160), y: nb(r.y, 2200), cl: nb(r.cl, 3000) || 75, c: /^[RBPSDO]$/.test(r.c) ? r.c : "", r: txt(r.r, 80),
    f: g.f, t: g.t, fe: g.fe ?? (["moi", "web", "est", "dos"].includes(r.fe) ? r.fe : ""), fx: g.fx ?? txt(r.fx, 400),
    fs: (Array.isArray(r.fs) ? r.fs : []).slice(0, 6).map(s => ({ t: txt(s?.t, 120), u: lien(s?.u) })).filter(s => s.u),
    b: nb(r.b), px: r.px && nb(r.px.v) ? { v: nb(r.px.v), d: nb(r.px.d, 1e14), s: txt(r.px.s, 120), u: lien(r.px.u), y: nb(r.px.y, 2200), ...(anciens(r.px.p).length ? { p: anciens(r.px.p) } : {}) } : null, pd: nb(r.pd, 1e14), h: (Array.isArray(r.h) ? r.h : []).slice(-60).map(p => ({ d: nb(p?.d, 1e14), v: nb(p?.v), s: txt(p?.s, 80), ...(lien(p?.u) ? { u: lien(p.u) } : {}) })).filter(p => p.d && p.v),
    acc: (Array.isArray(r.acc) ? r.acc : []).slice(0, 9).map(a => txt(a, 80)),
    tk: fiche(r.tk, { app: 80, cep: 120, deg: 20, srv: 30, car: 80 }), vg: { ...fiche(r.vg, { nom: 100, com: 80, txt: 600 }), url: lien(r.vg?.url) }, sav: (Array.isArray(r.sav) ? r.sav : []).slice(0, 3).map(a => txt(a, 300)).filter(Boolean), fo: ["web", "est"].includes(r.fo) ? r.fo : "", fw: nb(r.fw, 1e14), ...(lien(r.fk?.u) ? { fk: { t: txt(r.fk.t, 120), u: lien(r.fk.u) } } : {}),
    ...manquantes(r), ph: imageSure(r.ph), pf: r.pf ? 1 : 0, pw: r.pw && lien(r.pw.u) ? { t: txt(r.pw.t, 120), u: lien(r.pw.u), y: nb(r.pw.y, 2200) } : null, ean: (Array.isArray(r.ean) ? r.ean : []).map(String).filter(c => /^\d{13}$/.test(c)).slice(0, 6), dos: fiche(r.dos, { cep: 120, deg: 20, srv: 60, gar: 160, txt: 500 }), todo: r.todo ? 1 : 0 };
  // « xr » (réservation) et « xo » (date d'ouverture d'un spiritueux, qui reste en cave) se placent avant « w », pour la même raison.
  if (t === "bts") return { id, u, ...(resaSure(r.xr) ? { xr: resaSure(r.xr) } : {}), ...(nb(r.xo, 1e14) ? { xo: nb(r.xo, 1e14) } : {}), w: txt(r.w, 60), k: /^[\w-]+:\d+:\d+$/.test(r.k || "") ? r.k : "",
    s: r.s ? { d: nb(r.s.d, 1e14) || 1, w: txt(r.s.w, 30), n: Math.min(5, nb(r.s.n)), o: txt(r.s.o, 40), p: txt(r.s.p, 80), c: txt(r.s.c, 600), ...(["jeune", "point", "tard"].includes(r.s.q) ? { q: r.s.q } : {}), ...(r.s.z ? { z: 1 } : {}) } : null };
  if (t === "cas") return { id, u, ...(r.zone ? { zone: 1 } : {}), n: txt(r.n, 40), cols: Math.min(14, Math.ceil(nb(r.cols))) || 6, rows: Math.min(20, Math.ceil(nb(r.rows))) || 3,
    mat: ["metal", "plastique", "bois"].includes(r.mat) ? r.mat : "metal", x: nb(r.x, 200), y: nb(r.y, 200), th: (Array.isArray(r.th) ? r.th : []).slice(0, 20).map(t => txt(t, 10)) };
  if (id === "rl") return { id, u, v: txt(r.v, 400) }; // relais de recherche : adresse et jeton
  if (id === "ia" || id === "pk") return { id, u, v: txt(r.v, 200) }; // clés Gemini et sélecteur de fichiers
}

/** Avis d'un guide : son nom, sa page, un court résumé, et le millésime jugé : une autre année sur la fiche l'efface. */
const avisSur = (a, y) => lien(a?.u) && txt(a.s, 60).trim() && nb(a.y, 2200) === y ? { y, s: txt(a.s, 60).trim(), u: lien(a.u), t: txt(a.t, 280).trim() } : null;
/** Vérifie un fichier de cave (Drive ou import) avant de l'utiliser. */
export function lire(texte) {
  const d = typeof texte === "string" ? JSON.parse(texte) : texte;
  if (d?.app !== "ma-cave" || ![1, 2].includes(d.v)) throw new Error("format");
  const e = vide();
  for (const t of TABLES) for (const [id, r] of Object.entries(d[t] || {})) {
    if (!/^[\w-]{1,60}$/.test(id) || ["__proto__", "constructor", "prototype"].includes(id) || !r || typeof r !== "object") continue;
    const x = propre(t, id, r); if (x) e[t][id] = x;
  }
  return e;
}

/** Texte du fichier. Sans `prive`, les clés sont retirées. */
export const ecrire = (e, prive) => JSON.stringify({ app: "ma-cave", ...e, reg: prive ? e.reg : {} });

export function creerCave(etat, surChangement = () => { }) {
  const C = {
    etat,
    /** Enregistre des fiches ; renvoie de quoi annuler. */
    poser(liste) {
      const avant = liste.map(([t, r]) => [t, r.id, etat[t][r.id]]);
      for (const [t, r] of liste) etat[t][r.id] = propre(t, r.id, { ...r, u: Math.max(Date.now(), (etat[t][r.id]?.u || 0) + 1) });
      surChangement();
      return () => C.poser(avant.map(([t, id, r]) => [t, r ? { ...r } : { id, del: 1 }]));
    },
    vin: id => { const w = etat.vins[id]; return w && !w.del ? w : null; },
    casier: id => { const r = etat.cas[id]; return r && !r.del ? r : null; },
    /** Endroits sans casier : frigo, étagère… Un nom, et les bouteilles qui y sont. */
    zones: () => Object.values(etat.cas).filter(r => !r.del && r.zone).sort((a, b) => a.n.localeCompare(b.n) || (a.id < b.id ? -1 : 1)),
    casiers: () => Object.values(etat.cas).filter(r => !r.del && !r.zone).sort((a, b) => a.x - b.x || a.y - b.y || (a.id < b.id ? -1 : 1)),
    toutes: () => Object.values(etat.bts).filter(b => !b.del && C.vin(b.w)),
    enCave: id => C.toutes().filter(b => !b.s && (!id || b.w === id)),
    sorties: () => C.toutes().filter(b => b.s).sort((a, b) => b.s.d - a.s.d || (a.id < b.id ? -1 : 1)),
    /** Toutes les fiches en cave, ou un seul genre : « » vins, « a » autres boissons, « b » bières, « s » spiritueux. */
    fiches(g) { const s = new Set(C.enCave().map(b => b.w)), L = [...s].map(C.vin); return g === undefined ? L : L.filter(w => genre(w) === g); },
    /** Les vins seulement : compteurs, apogée, accords et recherches les concernent eux. */
    vins: () => C.fiches(""),
    /** Place -> bouteille. Si deux téléphones ont pris la même place, la plus récente la garde. */
    plan() {
      const p = {};
      for (const b of C.enCave()) {
        if (!b.k) continue;
        const [c, x, y] = b.k.split(":"), r = C.casier(c);
        if (r?.zone) p[c + ":0:0:" + b.id] = b;
        else if (r && x < r.cols && y < r.rows && (!p[b.k] || plusRecent(b, p[b.k]))) p[b.k] = b;
      }
      return p;
    },
    aRanger() { const s = new Set(Object.values(C.plan()).map(b => b.id)); return C.enCave().filter(b => !s.has(b.id)); }
  };
  return C;
}

// Un prix noté passe toujours avant un prix trouvé en ligne.
export const valeur = w => w.h?.length ? w.h[w.h.length - 1].v : w.b || w.px?.v || 0;
/** Dernier prix noté par l'utilisateur (ou importé), et dernier prix lu sur une page. */
export const prixNote = w => (w.h || []).filter(p => !p.u).at(-1) || null;
export const prixEnLigne = w => w.px?.u ? w.px : (w.h || []).filter(p => p.u).at(-1) || null;
/** Prix cherché il y a plus de cinq mois, ou jamais : à mettre à jour une ou deux fois par an. */
export const prixAncien = w => !w.todo && !!w.n && !(Math.max(w.pd || 0, w.px?.d || 0) > Date.now() - 150 * 864e5);
/** Un nouveau prix en ligne remplace l'ancien, qui rejoint la petite histoire des prix vus. Le même jour, il le remplace seulement. */
export const nouveauPrix = (w, p) => { const a = w.px, P = [...(a?.p || []), ...(a?.v && p.d - a.d > 20 * 36e5 ? [{ d: a.d, v: a.v, y: a.y || 0 }] : [])].slice(-12); return { ...p, ...(P.length ? { p: P } : {}) }; };
export const stade = (w, an = new Date().getFullYear()) => !w.t ? "unk" : w.t < an ? "past" : w.f <= an ? "ok" : "wait";
/** Période approximative d'un vin sans millésime : on ne montre jamais ses années de calendrier. */
export const approx = w => !w.y && (!!w.tw || !!w.t && !["moi", "web", "dos"].includes(w.fe));
export const norm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe");

/** Même vin d'une année à l'autre : même nom, même couleur, même contenance. Un vigneron différent suffit à les distinguer. */
export const cleVin = w => [norm(w.n).replace(/\b(19|20)\d\d\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim(), w.c, w.cl].join("|");
/** Réunit pour l'affichage les millésimes d'un même vin, à la place du premier. Les fiches ne changent pas. */
export function reunir(vins) {
  const M = new Map(), R = []; for (const w of vins) {
    const k = cleVin(w), G = !w.sp && !w.todo && w.c ? M.get(k) : null, v = nu(w.vg?.nom || "");
    if (G && (!v || !G.v || v === G.v)) { G.L.push(w); G.v ||= v; } else { const N = { L: [w], v }; R.push(N); if (!w.sp && !w.todo && w.c && !G) M.set(k, N); }
  }
  return R.flatMap(({ L }) => new Set(L.map(w => w.y)).size > 1 ? [[...L].sort((a, b) => (a.y || 9999) - (b.y || 9999))] : L.map(w => [w]));
}

export const provenance = w => !w.pr ? "" : (w.pr.q === "a" ? "Achetée : " : "Offerte par ") + w.pr.v;
export function csv(C) {
  const q = s => { s = String(s ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, L = [["Vin", "Millésime", "Couleur", "Région", "Volume (cl)", "Appellation", "Cépages", "Degré", "Vigneron", "Douceur", "Corps", "Style", "Arômes", "Mes mots", "Ma note", "Réservée pour", "Provenance", "À racheter", "Coup de cœur", "Distinctions", "À boire de", "à", "Prix d'achat", "Valeur", "Prix vu en ligne", "Casier", "Rangée", "Place", "Sortie le", "Motif", "Note", "Occasion", "Avec", "Commentaire", "Catégorie", "Type", "À consommer avant", "Amertume (IBU)", "Âge (ans)", "Ouverte le"]];
  const N = { R: "Rouge", B: "Blanc", P: "Rosé", S: "Bulles", D: "Doux", O: "Orange" };
  for (const b of C.toutes()) {
    const w = C.vin(b.w), [c, x, y] = b.k.split(":"), r = !b.s && C.casier(c), s = b.s || {};
    L.push([w.n, w.y || "", N[w.c] || "", w.r, w.cl, w.tk?.app, w.tk?.cep && w.te ? w.tk.cep + " (estimation)" : w.tk?.cep, w.tk?.deg, w.vg?.nom, ...(P => [P.d, P.p, P.m.join(", "), P.a.join("; ")])(profil(w)), w.ta?.join(", "), w.no, b.xr && !b.xr.n ? [b.xr.o, b.xr.d, b.xr.t].filter(Boolean).join(", ") : "", provenance(w), w.rp ? "oui" : "", w.rc ? "oui" : "", (w.or || []).map(p => p.d + ", " + p.s).join(" ; "), w.tw ? w.tw[0] + " ans" : approx(w) ? "" : w.f || "", w.tw ? w.tw[1] + " ans" : approx(w) ? "" : w.t || "", w.b || "", valeur(w) || "", prixEnLigne(w)?.v || "", r ? r.n : "", r && !r.zone ? +y + 1 : "", r && !r.zone ? +x + 1 : "", s.d ? new Date(s.d).toLocaleDateString("fr-FR") : "", s.w, s.n || "", s.o, s.p, s.c, GENRES[genre(w)], sorte(w)?.l || "", w.zb?.p || "", w.zb?.i || "", w.zb?.a || "", b.xo ? new Date(b.xo).toLocaleDateString("fr-FR") : ""]);
  }
  return "\ufeff" + L.map(l => l.map(q).join(";")).join("\r\n");
}

const base = w => [w.y, w.c, w.r].join("|");
/** Goût ajouté tout seul à une fiche. Si elle venait d'un import et n'avait jamais été retouchée, on le retient : un import plus complet pourra encore la corriger. */
export const avecGout = (w, si) => ({ ...w, si: w.u === 1 ? { ...si, i: base(w) } : si });
const intacte = w => w.u === 1 || !!w.si?.i && w.si.i === base(w);

/** Complète des fiches existantes sans écraser ce qui a été saisi ou trouvé en ligne. Renvoie les fiches à enregistrer. */
export function completer(etat, brut) {
  const d = lire({ ...brut, reg: {}, bts: {}, cas: {} }), R = [];
  for (const x of Object.values(d.vins)) {
    const w = etat.vins[x.id]; if (!w || w.del) continue; const n = { ...w };
    for (const k of ["y", "c", "r", "b"]) if (x[k] && !(k === "y" && w.tz) && (!n[k] || intacte(w) && k !== "b")) n[k] = x[k]; // intacte : fiche importée, jamais retouchée
    if (x.ph && x.ph !== w.ph && (!w.ph && !w.mq?.ph || w.pw && x.pw && brut.vins[x.id]?.rem)) Object.assign(n, { ph: x.ph, pf: x.pf, pw: x.pw }); // jamais à la place d'une photo ; « rem » : meilleure que l'image du web en place
    if (brut.vins[x.id].moi === 1) { // photos prises par lui : elles remplacent une image du web, jamais une photo déjà à lui
      if (x.ph && (!w.ph && !w.mq?.ph || w.pw)) Object.assign(n, { ph: x.ph, pf: x.pf, pw: null }); if (x.to && !w.to && !w.mq?.to) Object.assign(n, { to: x.to, tp: x.tp }); if (x.tr && !w.tr && !w.mq?.tr) n.tr = x.tr; if (x.tq && !w.tq && !w.mq?.tq) n.tq = x.tq;
      n.ean = [...new Set([...w.ean, ...x.ean])]; if (x.qr && !w.qr) n.qr = x.qr;
    }
    if (!n.acc.length) n.acc = x.acc; if (x.no && !w.no) n.no = x.no; if (x.nl && !w.nl) n.nl = x.nl; if (x.rc) n.rc = 1; if (x.oa && !w.oa && x.y === n.y) n.oa = x.oa; if (x.or) n.or = [...(w.or || []), ...x.or.filter(p => !(w.or || []).some(q => p.u ? q.u === p.u : q.d === p.d && q.s === p.s))].slice(0, 4); if (x.ta && !w.ta) n.ta = x.ta; if (x.si && !w.si) n.si = x.si; if (x.tz && !n.y) n.tz = 1; if (x.ra && !n.y && !w.ra) n.ra = x.ra; if (x.to && !w.to) n.to = x.to;
    // Une fiche importée remplit les vides, et remplace seulement des cépages qui n'étaient qu'estimés.
    if (x.tk.cep && (!w.tk?.cep || w.te && !x.te)) { n.tk = { ...n.tk, cep: x.tk.cep }; n.te = x.te; }
    const vides = (a, b) => Object.fromEntries(Object.keys(b).map(k => [k, a?.[k] || b[k]])), change = (a, b) => Object.keys(b).some(k => b[k] !== (a?.[k] || "")), tk = vides(n.tk, x.tk), vg = vides(n.vg, x.vg);
    if (change(w.tk, tk) || change(w.vg, vg)) { Object.assign(n, { tk, vg }); n.fo ||= x.fo; if (!n.fk && x.fk) n.fk = x.fk; }
    if (!n.sav?.length && x.sav.length) n.sav = x.sav;
    const neufs = (x.h || []).filter(p => !(n.h || []).some(q => q.d === p.d && q.s === p.s || q.u && q.u === p.u && q.v === p.v)); if (neufs.length) n.h = [...(n.h || []), ...neufs].sort((a, b) => a.d - b.d);
    if (!n.fs.length) n.fs = x.fs;
    if (x.px?.u && !(w.px?.v && w.px.d >= x.px.d)) Object.assign(n, { px: nouveauPrix(w, x.px), pd: Math.max(w.pd || 0, x.px.d) }); // prix en ligne : à part, jamais devant un prix noté
    // L'étiquette l'emporte sur une page, une page sur une estimation. Sa période à lui ne change jamais.
    // Une estimation ne remplace une estimation que si elle a été cherchée (pages lues ou date fw). « rev » : période publiée revue et corrigée.
    const rang = { web: 1, dos: 2, moi: 3 }, X = rang[x.fe] || 0, W = rang[w.fe] || 0, a = !!(w.t || w.tw), b = !!(x.t || x.tw), plusVieux = w.fw && x.fw && x.fw < w.fw, memeAn = !x.y || !n.y || x.y === n.y;
    if (memeAn && !(x.tw && n.y)) {
      if (b && !(plusVieux && X === W) && (!a || X > W && W < 2 || X === W && (X === 0 && (x.fs.length || x.fw) || X === 1 && brut.vins[x.id].rev === 1))) { Object.assign(n, { f: x.f, t: x.t, tw: x.tw, fe: x.fe || "est", fx: x.fx, fs: x.fs }); if (!x.tw) delete n.tw; }
      else if (!b && x.fw && x.fx && !W && !plusVieux) { Object.assign(n, { f: 0, t: 0, fe: "", fx: x.fx, fs: x.fs }); delete n.tw; } // cherché, rien de sûr : la case redevient vide
      else if (b && x.fe === "web" && w.fe === "moi" && x.t && (x.f !== w.f || x.t !== w.t)) n.po = { f: x.f, t: x.t, e: "web" }; // la sienne reste, la publiée s'affiche à côté
      if (x.fw > (w.fw || 0)) n.fw = x.fw;
    }
    if (JSON.stringify(n) !== JSON.stringify(w)) R.push(["vins", n]);
  }
  return R;
}

/** Un vin qui change de couleur : ce qui a été trouvé ou estimé pour l'ancienne couleur s'en va. Ce qu'il a saisi, et ce qui vient de l'étiquette, reste. */
export function autreCouleur(avant, w) {
  if (!avant.c || !w.c || avant.c === w.c || w.zb) return w; const n = { ...w, tk: { ...w.tk } }, sur = { o: {} };
  for (const k of ["d", "p", "m", "a"]) if (["moi", "dos"].includes(w.si?.o?.[k])) { sur[k] = w.si[k]; sur.o[k] = w.si.o[k]; } n.si = Object.keys(sur.o).length ? sur : null;
  if (!["moi", "dos"].includes(w.fe)) Object.assign(n, { f: 0, t: 0, tw: null, fe: "", fx: "", fs: [], po: null }); else if (w.po && w.po.e !== "dos") n.po = null;
  if (w.fo) for (const k of ["srv", "car"]) if (w.tk?.[k] && w.tk[k] === avant.tk?.[k]) n.tk[k] = "";
  if (w.te && w.tk?.cep === avant.tk?.cep) { n.tk.cep = ""; n.te = 0; }
  return Object.assign(n, { fk: null, fw: 0, px: null, pd: 0, od: 0, oa: null, acc: [], h: (w.h || []).filter(p => !p.u), or: (w.or || []).filter(p => p.im) });
}

/** Un vin qui change de millésime : la période, le prix en ligne, les médailles et l'avis trouvés pour l'ancienne année s'en vont. Ce qu'il a noté, et ce qui vient de l'étiquette, reste. */
export function autreMillesime(avant, w, sur = (avant.y || 0) !== (w.y || 0)) {
  if (w.zb || !sur) return w;
  const n = { ...w, fw: 0, px: null, pd: 0, od: 0, oa: null, h: (w.h || []).filter(p => !p.u), or: (w.or || []).filter(p => p.im) };
  if (!["moi", "dos"].includes(w.fe)) Object.assign(n, { f: 0, t: 0, tw: null, fe: "", fx: "", fs: [], po: null }); else if (w.po && w.po.e !== "dos") n.po = null;
  return n;
}

const CORR = { n: "Nom", y: "Millésime", c: "Couleur", r: "Région", cl: "Contenance", app: "Appellation", cep: "Cépages", deg: "Degré", vn: "Vigneron" };
/** Corrections qu'il a validées, lues sur l'étiquette : elles remplacent ce qui est noté. Renvoie les fiches corrigées et ce qui change.
    Une autre année rend caducs la période, le prix en ligne et les médailles trouvés pour l'ancienne, jamais ce qu'il a noté lui-même. */
export function corrections(etat, K) {
  const V = {}, T = []; for (const [id, k] of Object.entries(K || {})) {
    const w = Object.hasOwn(etat.vins, id) && etat.vins[id]; if (!w || w.del || !k || typeof k !== "object" || !Object.values(etat.bts).some(b => b.w === id && !b.del && !b.s)) continue;
    const n = { ...w, tk: { ...w.tk }, vg: { ...w.vg } }, L = [], dire = (c, a, b) => L.push(`${CORR[c]} : ${a || "vide"} devient ${b || "vide"}.`);
    for (const c of ["n", "c", "r", "app", "cep", "deg", "vn"]) {
      const v = txt(k[c], 160).trim(), [o, p] = c === "vn" ? [n.vg, "nom"] : ["n", "c", "r"].includes(c) ? [n, c] : [n.tk, c]; if (!v || c === "c" && !/^[RBPSDO]$/.test(v) || o[p] === v) continue;
      dire(c, c === "c" ? COULEURS[o[p]] : o[p], c === "c" ? COULEURS[v] : v); o[p] = v; if (c === "cep") n.te = 0; if (n.qs) n.qs = n.qs.filter(q => q.k !== c);
    }
    if (nb(k.cl) && nb(k.cl) !== n.cl) { dire("cl", n.cl && n.cl + " cl", nb(k.cl) + " cl"); n.cl = nb(k.cl); }
    const y = "y" in k ? nb(k.y, 2200) : k.tz ? 0 : w.y; if (y !== w.y || k.tz && !w.tz) {
      dire("y", w.y || (w.tz ? "sans millésime" : ""), y || "sans millésime"); n.y = y; n.tz = y ? 0 : 1;
      Object.assign(n, autreMillesime(w, n, true));
    }
    if (L.length) { V[id] = autreCouleur(w, n); T.push(...L.map(l => `${n.n}. ${l}`)); }
  } return { V, T };
}
const COULEURS = { R: "rouge", B: "blanc", P: "rosé", S: "bulles", D: "doux", O: "orange" };
/** Vins et bouteilles d'un fichier, absents de la cave. Un identifiant déjà connu, même supprimé, est laissé de côté, sauf s'il vient d'un import annulé (permis). */
export function ajouts(etat, neufs, permis = []) {
  if (!neufs) return []; const pris = x => x && !(x.del && permis.includes(x.id)), d = lire({ app: "ma-cave", v: 1, reg: {}, cas: {}, vins: neufs.vins || {}, bts: neufs.bts || {} }), V = Object.values(d.vins).filter(w => !w.del && !pris(etat.vins[w.id])), la = id => V.some(w => w.id === id) || etat.vins[id] && !etat.vins[id].del;
  return [...V.map(w => ["vins", w]), ...Object.values(d.bts).filter(b => !b.del && !b.s && !pris(etat.bts[b.id]) && la(b.w)).map(b => ["bts", { ...b, k: "" }])];
}

export const nu = s => norm(s).replace(/\b(aoc|aop|igp|appellation|controlee|protegee|d'origine)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const GOUT = { gd: "d", gp: "p", gm: "m", ga: "a" };
/** Valeurs d'un champ qui peuvent servir de filtre. Les cépages sont séparés, sans leur pourcentage. */
export function valeursDe(w, k) {
  if (k === "ta") return w.ta || []; if (k === "c") return w.c ? [w.c] : [];
  if (GOUT[k]) return [].concat(profil(w)[GOUT[k]]).filter(Boolean);
  const v = { r: w.r, app: w.tk?.app, vn: w.vg?.nom, cep: w.tk?.cep }[k]; if (!v) return [];
  return (k === "cep" ? v.split(/,|;|\/|\+| et /) : [v]).map(x => (k === "cep" ? x.replace(/\(.*?\)|\d+(?:[.,]\d+)?\s*%?/g, "") : x).trim()).filter(Boolean);
}
export const memeValeur = (w, k, v) => valeursDe(w, k).some(x => k === "ta" || k === "c" || GOUT[k] ? norm(x) === norm(v) : nu(x) === nu(v));

/** Plusieurs critères : l'un ou l'autre dans un même groupe, tous les groupes à la fois. sauf : groupe laissé de côté. */
export const repond = (w, L, sauf) => [...new Set(L.map(x => x.k))].every(k => k === sauf || L.some(x => x.k === k && memeValeur(w, k, x.v)));

/** Reprend ce que d'autres fiches de la cave savent déjà : le vigneron et sa région, la région d'une appellation.
    Jamais les cépages, l'apogée ou le prix, qui changent selon la cuvée et l'année. */
export function heriter(w, vins) {
  const n = { ...w, tk: { ...w.tk }, vg: { ...w.vg } }, A = vins.filter(x => x.id !== w.id), dans = v => { const m = nu(v); return m.length > 5 && (" " + nu(w.n) + " ").includes(" " + m + " "); }, unique = L => { const S = [...new Map(L.filter(Boolean).map(x => [nu(x), x])).values()]; return S.length === 1 ? S[0] : ""; };
  if (!n.vg.nom) n.vg.nom = A.map(x => x.vg?.nom).filter(v => v && dans(v)).sort((a, b) => b.length - a.length)[0] || "";
  if (n.vg.nom) { const F = A.filter(x => memeValeur(x, "vn", n.vg.nom)); for (const k of ["com", "txt", "url"]) n.vg[k] ||= unique(F.map(x => x.vg[k])); n.r ||= unique(F.map(x => x.r)); }
  if (!n.tk.app) n.tk.app = A.map(x => x.tk?.app).filter(v => v && dans(v)).sort((a, b) => b.length - a.length)[0] || "";
  if (n.tk.app) n.r ||= unique(A.filter(x => memeValeur(x, "app", n.tk.app)).map(x => x.r));
  return n;
}
