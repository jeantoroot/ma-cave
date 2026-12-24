// État de la cave. Chaque fiche porte `u`, sa date de modification : la fusion
// entre deux téléphones garde, fiche par fiche, la version la plus récente.
export const TABLES = ["vins", "bts", "cas", "reg"];
export const vide = () => ({ v: 1, vins: {}, bts: {}, cas: {}, reg: {} });
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const plusRecent = (a, b) => a.u !== b.u ? a.u > b.u : JSON.stringify(a) > JSON.stringify(b);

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

/** Caractère d'un vin : une liste courte et fermée par couleur, pour que les mots se recoupent d'une fiche à l'autre. */
export const CARACTERE = {
  R: ["Léger", "Fruité", "Souple", "Épicé", "Boisé", "Élégant", "Charpenté", "Puissant"], B: ["Vif", "Sec", "Fruité", "Floral", "Minéral", "Rond", "Boisé", "Gourmand"], P: ["Vif", "Léger", "Fruité", "Floral", "Gourmand", "Charpenté"],
  S: ["Vif", "Sec", "Fruité", "Floral", "Brioché", "Rond"], D: ["Moelleux", "Liquoreux", "Fruité", "Frais", "Miellé", "Épicé"], O: ["Sec", "Fruité", "Floral", "Épicé", "Tannique", "Puissant"]
};
export const caracteres = c => CARACTERE[c] || [...new Set(Object.values(CARACTERE).flat())];
/** Trois mots au plus, pris dans la liste de cette couleur. */
export const bonCaractere = (L, c) => [...new Set((Array.isArray(L) ? L : []).map(x => caracteres(c).find(m => norm(m) === norm(x))).filter(Boolean))].slice(0, 3);
/** Mots personnels : libres, courts, sans doublon. */
const mesMots = L => [...new Map((Array.isArray(L) ? L : []).map(x => txt(x, 30).replace(/\s+/g, " ").trim()).filter(Boolean).map(x => [norm(x), x])).values()].slice(0, 8);
/** Mots personnels déjà utilisés dans la cave, les plus fréquents d'abord. */
export const motsConnus = vins => { const M = new Map(); for (const m of vins.flatMap(w => w.ta || [])) { const k = norm(m), x = M.get(k) || { m, n: 0 }; x.n++; M.set(k, x); } return [...M.values()].sort((a, b) => b.n - a.n || a.m.localeCompare(b.m, "fr")).map(x => x.m); };

const nb = (x, max = 1e6) => { const n = Number(x); return n > 0 && n < max ? n : 0; };
const txt = (s, n) => String(s ?? "").slice(0, n);
const lien = u => /^https:\/\//.test(u || "") ? txt(u, 2000) : "";

const fiche = (o, champs) => Object.fromEntries(Object.entries(champs).map(([k, n]) => [k, txt(o?.[k], n).trim()]));

/** Remet une fiche dans sa forme exacte : mêmes champs, même ordre, valeurs sûres. */
function propre(t, id, r) {
  const u = nb(r.u, 1e14) || 1;
  if (r.del) { return { id, del: 1, u }; }
  if (t === "vins") return {
    // « si » (caractère) et « ta » (mots personnels) se placent avant « n » : à date égale, la fiche qui les a l'emporte sur celle d'une ancienne version de l'appli.
    id, u, ...(r.si?.e ? { si: { e: r.si.e === "moi" ? "moi" : "est", m: bonCaractere(r.si.m, r.c) } } : {}), ...(mesMots(r.ta).length ? { ta: mesMots(r.ta) } : {}), n: txt(r.n, 160), y: nb(r.y, 2200), cl: nb(r.cl, 3000) || 75, c: /^[RBPSDO]$/.test(r.c) ? r.c : "", r: txt(r.r, 80),
    f: nb(r.f, 2300), t: nb(r.t, 2300), fe: ["moi", "web", "est", "dos"].includes(r.fe) ? r.fe : "", fx: txt(r.fx, 400),
    fs: (Array.isArray(r.fs) ? r.fs : []).slice(0, 6).map(s => ({ t: txt(s?.t, 120), u: lien(s?.u) })).filter(s => s.u),
    b: nb(r.b), px: r.px && nb(r.px.v) ? { v: nb(r.px.v), d: nb(r.px.d, 1e14), s: txt(r.px.s, 120), u: lien(r.px.u), y: nb(r.px.y, 2200) } : null, pd: nb(r.pd, 1e14), h: (Array.isArray(r.h) ? r.h : []).slice(-60).map(p => ({ d: nb(p?.d, 1e14), v: nb(p?.v), s: txt(p?.s, 80), ...(lien(p?.u) ? { u: lien(p.u) } : {}) })).filter(p => p.d && p.v),
    acc: (Array.isArray(r.acc) ? r.acc : []).slice(0, 9).map(a => txt(a, 80)),
    tk: fiche(r.tk, { app: 80, cep: 120, deg: 20, srv: 30, car: 80 }), vg: { ...fiche(r.vg, { nom: 100, com: 80, txt: 600 }), url: lien(r.vg?.url) }, sav: (Array.isArray(r.sav) ? r.sav : []).slice(0, 3).map(a => txt(a, 300)).filter(Boolean), fo: ["web", "est"].includes(r.fo) ? r.fo : "", fw: nb(r.fw, 1e14), ...(lien(r.fk?.u) ? { fk: { t: txt(r.fk.t, 120), u: lien(r.fk.u) } } : {}),
    ph: /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(r.ph || "") ? r.ph : "", pf: r.pf ? 1 : 0, pw: r.pw && lien(r.pw.u) ? { t: txt(r.pw.t, 120), u: lien(r.pw.u), y: nb(r.pw.y, 2200) } : null, ean: (Array.isArray(r.ean) ? r.ean : []).map(String).filter(c => /^\d{13}$/.test(c)).slice(0, 6), dos: fiche(r.dos, { cep: 120, deg: 20, srv: 60, gar: 160, txt: 500 }), todo: r.todo ? 1 : 0 };
  if (t === "bts") return { id, u, w: txt(r.w, 60), k: /^[\w-]+:\d+:\d+$/.test(r.k || "") ? r.k : "",
    s: r.s ? { d: nb(r.s.d, 1e14) || 1, w: txt(r.s.w, 30), n: Math.min(5, nb(r.s.n)), o: txt(r.s.o, 40), p: txt(r.s.p, 80), c: txt(r.s.c, 600) } : null };
  if (t === "cas") return { id, u, ...(r.zone ? { zone: 1 } : {}), n: txt(r.n, 40), cols: Math.min(14, Math.ceil(nb(r.cols))) || 6, rows: Math.min(20, Math.ceil(nb(r.rows))) || 3,
    mat: ["metal", "plastique", "bois"].includes(r.mat) ? r.mat : "metal", x: nb(r.x, 200), y: nb(r.y, 200), th: (Array.isArray(r.th) ? r.th : []).slice(0, 20).map(t => txt(t, 10)) };
  if (id === "rl") return { id, u, v: txt(r.v, 400) }; // relais de recherche : adresse et jeton
  if (id === "ia" || id === "pk") return { id, u, v: txt(r.v, 200) }; // clés Gemini et sélecteur de fichiers
}

/** Vérifie un fichier de cave (Drive ou import) avant de l'utiliser. */
export function lire(texte) {
  const d = typeof texte === "string" ? JSON.parse(texte) : texte;
  if (d?.app !== "ma-cave" || d.v !== 1) throw new Error("format");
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
    vins() { const s = new Set(C.enCave().map(b => b.w)); return [...s].map(C.vin); },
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
/** Faut-il chercher ? Une recherche sans résultat n'est pas relancée avant six mois. */
export const sansPrix = w => !w.todo && !!w.n && !prixEnLigne(w) && !(w.pd > Date.now() - 182 * 864e5);
export const stade = (w, an = new Date().getFullYear()) => !w.t ? "unk" : w.t < an ? "past" : w.f <= an ? "ok" : "wait";
export const norm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function csv(C) {
  const q = s => { s = String(s ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, L = [["Vin", "Millésime", "Couleur", "Région", "Volume (cl)", "Appellation", "Cépages", "Degré", "Vigneron", "Caractère", "Mes mots", "À boire de", "à", "Prix d'achat", "Valeur", "Prix vu en ligne", "Casier", "Rangée", "Place", "Sortie le", "Motif", "Note", "Occasion", "Avec", "Commentaire"]];
  const N = { R: "Rouge", B: "Blanc", P: "Rosé", S: "Bulles", D: "Doux", O: "Orange" };
  for (const b of C.toutes()) {
    const w = C.vin(b.w), [c, x, y] = b.k.split(":"), r = !b.s && C.casier(c), s = b.s || {};
    L.push([w.n, w.y || "", N[w.c] || "", w.r, w.cl, w.tk?.app, w.tk?.cep, w.tk?.deg, w.vg?.nom, w.si?.m.join(", "), w.ta?.join(", "), w.f || "", w.t || "", w.b || "", valeur(w) || "", prixEnLigne(w)?.v || "", r ? r.n : "", r && !r.zone ? +y + 1 : "", r && !r.zone ? +x + 1 : "", s.d ? new Date(s.d).toLocaleDateString("fr-FR") : "", s.w, s.n || "", s.o, s.p, s.c]);
  }
  return "\ufeff" + L.map(l => l.map(q).join(";")).join("\r\n");
}

/** Complète des fiches existantes sans écraser ce qui a été saisi ou trouvé en ligne. Renvoie les fiches à enregistrer. */
export function completer(etat, brut) {
  const d = lire({ ...brut, reg: {}, bts: {}, cas: {} }), R = [];
  for (const x of Object.values(d.vins)) {
    const w = etat.vins[x.id]; if (!w || w.del) continue; const n = { ...w };
    for (const k of ["y", "c", "r", "b"]) if (x[k] && (!n[k] || w.u === 1 && k !== "b")) n[k] = x[k]; // u = 1 : fiche importée, jamais retouchée
    if (x.ph && !w.ph) Object.assign(n, { ph: x.ph, pf: x.pf, pw: x.pw }); // image trouvée en ligne : jamais à la place d'une photo
    if (!n.acc.length) n.acc = x.acc;
    const neufs = (x.h || []).filter(p => !(n.h || []).some(q => q.d === p.d && q.s === p.s || q.u && q.u === p.u && q.v === p.v)); if (neufs.length) n.h = [...(n.h || []), ...neufs].sort((a, b) => a.d - b.d);
    if (!n.fs.length) n.fs = x.fs;
    if (x.t && !["moi", "web", "dos"].includes(w.fe) && (!w.t || x.fe === "web")) Object.assign(n, { f: x.f, t: x.t, fe: x.fe, fx: x.fx, fs: x.fs });
    if (JSON.stringify(n) !== JSON.stringify(w)) R.push(["vins", n]);
  }
  return R;
}

const nu = s => norm(s).replace(/\b(aoc|aop|igp|appellation|controlee|protegee|d'origine)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
/** Valeurs d'un champ qui peuvent servir de filtre. Les cépages sont séparés, sans leur pourcentage. */
export function valeursDe(w, k) {
  if (k === "si") return w.si?.m || []; if (k === "ta") return w.ta || [];
  const v = { r: w.r, app: w.tk?.app, vn: w.vg?.nom, cep: w.tk?.cep }[k]; if (!v) return [];
  return (k === "cep" ? v.split(/,|;|\/|\+| et /) : [v]).map(x => (k === "cep" ? x.replace(/\(.*?\)|\d+(?:[.,]\d+)?\s*%?/g, "") : x).trim()).filter(Boolean);
}
export const memeValeur = (w, k, v) => valeursDe(w, k).some(x => k === "ta" ? norm(x) === norm(v) : nu(x) === nu(v));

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
