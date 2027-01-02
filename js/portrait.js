// Portrait de la cave, sans IA : des phrases tirées des chiffres, puis des conseils qui suivent l'objectif choisi.
import { valeur } from "./donnees.js";
import { profil } from "./profil.js";
import { enStock, etaler, composer, outils, etat, echappe } from "./stats.js";

const b = n => n + " bouteille" + (n > 1 ? "s" : ""), pc = (n, t) => Math.round(n / t * 100) + "\u00a0%", et = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " et " + L.at(-1);
const ADJ = { R: "rouge", B: "blanche", P: "rosée", S: "de bulles", D: "de vins doux", O: "de vins orange" }, NOM = { R: "rouges", B: "blancs", P: "rosés", S: "bulles", D: "doux", O: "orange" };
/** Repères de répartition, à notre choix et affichés : à boire d'ici fin an+1, puis jusqu'à an+4, puis après. */
export const BUTS = { vite: ["Boire bientôt", [.6, .3, .1]], equilibre: ["Équilibre", [.4, .35, .25]], garde: ["Garde", [.2, .3, .5]] };
const compter = (L, f) => { const M = new Map(); for (const w of L) for (const k of [].concat(f(w)).filter(Boolean)) M.set(k, (M.get(k) || 0) + 1); return [...M].sort((x, y) => y[1] - x[1]); };
/** Trois durées, sans les bouteilles dépassées ni celles sans période. */
export const durees = (L, an) => { const T = L.filter(w => w.t >= an); return [T.filter(w => w.t <= an + 1), T.filter(w => w.t > an + 1 && w.t <= an + 4), T.filter(w => w.t > an + 4)]; };

/** Ce qui domine et ce qui se dessine. Chaque fait porte l'axe de la composition qui le détaille. */
export function portrait(L, an) {
  const n = L.length, F = []; if (n < 8) return null;
  const C = compter(L, w => w.c), [c1, c2] = C, sur = c1 && c1[1] >= n * .5, S = etaler(L, an), loin = S.connues && durees(L, an)[2].length / S.connues;
  const R = composer(L, "r").R, V = composer(L, "vn"), Y = L.filter(w => w.y), vn = n - V.vides.length, seuls = V.R.filter(g => g.L.length === 1).length;
  const variee = V.R.length > vn * .6, titre = `Une cave ${sur ? `plutôt ${ADJ[c1[0]]}` : "de toutes les couleurs"}${variee ? ", très variée" : ""}${S.connues < n / 2 ? "" : loin < .2 ? ", à boire assez vite" : loin > .5 ? ", faite pour attendre" : ", bien étalée"}`;
  if (c1) F.push({ i: "wine", d: "c", t: "Couleurs", x: sur ? `${c1[1]} ${NOM[c1[0]]} sur ${n}${c2 ? `, puis ${c2[1]} ${NOM[c2[0]]}` : ""}.` : `${et(C.slice(0, 3).map(([k, x]) => `${x} ${NOM[k]}`))} sur ${n}.` });
  if (R.length > 1) { let s = 0, i = 0; while (i < R.length && i < 4 && s < n / 2) s += R[i++].L.length; F.push({ i: "lieu", d: "r", t: "Régions", x: s >= n / 2 ? `${et(R.slice(0, i).map(g => `${g.l} (${g.L.length})`))} ${i > 1 ? "font" : "fait"} ${pc(s, n)} de la cave. ${R.length} régions ou pays en tout.` : `Très dispersée : ${R.length} régions ou pays, aucune ne domine.` }); }
  for (const c of C.filter(x => x[1] >= 8 && x[1] >= n * .2).map(x => x[0]).slice(0, 2)) { // le goût des couleurs qui comptent
    const W = L.filter(w => w.c === c), G = composer(W, "cep").R.slice(0, 2), P = compter(W, w => profil(w, an).m).filter(x => x[1] >= W.length * .3).slice(0, 2).map(x => x[0].toLowerCase()); if (!G.length) continue;
    F.push({ i: "raisin", d: "cep", c, t: `Tes ${NOM[c]}`, x: `Surtout ${et(G.map(g => `${g.l.toLowerCase()} (${g.L.length})`))}${P.length ? `. Styles qui reviennent le plus : ${et(P)}` : ""}.` });
  }
  if (Y.length >= n / 2) { const j = Y.filter(w => w.y >= an - 5).length, v = [...Y].sort((p, q) => p.y - q.y)[0]; F.push({ i: "horloge", d: "y", t: "Âge", x: `${pc(j, Y.length)} de millésimes ${an - 5} ou plus récents. Le plus ancien est un ${v.y}.` }); }
  if (V.R.length > 1) F.push({ i: "groupe", d: "vn", t: "Vignerons", x: variee ? `${V.R.length} vignerons, dont ${seuls} avec une seule bouteille : tu explores plus que tu ne stockes.` : `${V.R.length} vignerons. Le plus présent : ${V.R[0].l} (${V.R[0].L.length}).` });
  const Q = L.map(valeur).filter(Boolean).sort((x, y) => x - y); if (Q.length >= n / 2) F.push({ i: "tag", d: "prix", t: "Prix", x: `La moitié des bouteilles sont sous ${Math.ceil(Q[Q.length >> 1])}\u00a0€, et ${Q.filter(v => v >= 25).length} valent 25 € ou plus (${Q.length} prix connus sur ${n}).` });
  return { titre, F };
}

/** Conseils selon l'objectif. k sert à écarter un conseil pour de bon. */
export function conseils(L, an, but, sorties = []) {
  const K = [], [A, B, D] = durees(L, an), n = A.length + B.length + D.length, p = BUTS[but][1], past = L.filter(w => w.t && w.t < an).length, N = [A, B, D].map(x => x.length), Q = [`à boire d'ici fin ${an + 1}`, `à boire entre ${an + 2} et ${an + 4}`, `qui tiennent jusqu'en ${an + 5} ou après`];
  if (past) K.push({ k: "past", t: `Ouvre d'abord ${past > 1 ? `les ${past} bouteilles dont la période est dépassée` : "la bouteille dont la période est dépassée"}.`, x: "Beaucoup de périodes sont des estimations : goûte avant de juger.", v: "past" });
  if (n >= 8) {
    const E = N.map((x, i) => x / n - p[i]), m = E.indexOf(Math.min(...E)), t = E.indexOf(Math.max(...E)); // bouteilles à ajouter pour atteindre le repère
    if (E[m] < -.07) { const q = Math.ceil((p[m] * n - N[m]) / (1 - p[m])); K.push({ k: "manque" + m, t: `Vise environ ${b(q)} ${Q[m]}.`, x: `Tu en as ${N[m]} sur ${n}, soit ${pc(N[m], n)}. Le repère choisi est de ${pc(p[m], 1)}.` }); }
    if (E[t] > .07) K.push({ k: "trop" + t, t: `Pas besoin de racheter des vins ${Q[t]}.`, x: `Tu en as déjà ${N[t]}, soit ${pc(N[t], n)} pour un repère de ${pc(p[t], 1)}.` });
    if (Math.max(...E.map(Math.abs)) <= .07) K.push({ k: "ok", t: "Ta cave suit ton objectif.", x: "Remplace simplement ce que tu ouvres." });
    if (but !== "vite") { const P = ["R", "B"].map(c => { const W = L.filter(w => w.c === c && w.t >= an); return [c, W.length, W.filter(w => w.t > an + 4).length]; }).filter(x => x[1] >= 8 && x[2] / x[1] < p[2] / 2).sort((x, y) => x[2] / x[1] - y[2] / y[1])[0]; if (P) K.push({ k: "garde" + P[0], t: `Pour la garde, regarde d'abord du côté des ${NOM[P[0]]}.`, x: `${P[2] ? `${P[2]} seulement` : "Aucun"} sur ${P[1]} ${P[2] > 1 ? "tiendront" : "ne tiendra"} jusqu'en ${an + 5}.`.replace(/^(\d+ seulement sur \d+) ne tiendra/, "$1 tiendra") }); }
  }
  const aime = sorties.find(s => s.s.n >= 4 && !L.some(w => w.id === s.w)); if (aime) K.push({ k: "aime" + aime.w, t: `Tu avais mis ${aime.s.n} étoiles à ${aime.nom}, et il n'y en a plus.`, x: "Une idée de rachat.", id: aime.w });
  return K;
}

export function vuePortrait({ C, E, R, an, item, titre, retour, essai, COUL, pic }) {
  const Z = etat(E), L = enStock(C, Z.c, Z.f, an), { onglets, chips, filtres } = outils({ E: Z, tous: enStock(C, "", Z.f, an), item, COUL }, "portrait"), but = BUTS[R.statBut] ? R.statBut : "equilibre", non = R.statNon || [], P = portrait(L, an), K = conseils(L, an, but, C.sorties().map(x => ({ ...x, nom: C.vin(x.w)?.n || "" })).filter(x => !C.vin(x.w)?.zb)), M = K.filter(k => !non.includes(k.k)), D = durees(L, an), n = D.reduce((a, x) => a + x.length, 0);
  const ligne = (i, l) => `<div><span>${l}</span><i><u style="width:${n ? D[i].length / n * 100 : 0}%"></u><s style="left:${BUTS[but][1][i] * 100}%"></s></i><b>${D[i].length}</b></div>`;
  return `<section class="hero"><div class="w">${essai()}${retour("Ma cave")}<h1>Le portrait de ma cave</h1><p style="margin-top:6px">${b(L.length)} de vin.</p>${onglets}${filtres}${chips}</div></section><div class="w">${P ? `<section class="sec"><h2>${P.titre}</h2><div class="traits">${P.F.map(f => `<button data-a="statTrait" data-k="${f.d}" data-c="${f.c || ""}"><span class="tu">${pic(f.i)}</span><span><b>${f.t}</b>${echappe(f.x)}</span></button>`).join("")}</div></section>` : '<p class="card" style="margin-top:20px">Il faut au moins 8 bouteilles pour dresser un portrait.</p>'}
<section class="sec">${titre("sablier", "Ce que je veux en faire")}<div class="chips wrap" style="margin-top:12px" role="group" aria-label="Mon objectif">${Object.entries(BUTS).map(([k, [l]]) => `<button class="chip" data-a="statBut" data-k="${k}" aria-pressed="${but === k}">${l}</button>`).join("")}</div>${n ? `<div class="hz but" style="margin-top:12px">${ligne(0, `D'ici fin ${an + 1}`)}${ligne(1, `${an + 2} à ${an + 4}`)}${ligne(2, `${an + 5} et après`)}</div><p class="small" style="margin-top:6px">Le trait montre le repère de cet objectif : ${BUTS[but][1].map(x => pc(x, 1)).join(", ")}. C'est un point de départ, pas une règle. Sans les bouteilles dépassées ni celles sans période.</p>` : ""}</section>
<section class="sec">${titre("ampoule", "Conseils")}${M.map(k => `<div class="card"><p><b>${echappe(k.t)}</b></p><p class="small" style="margin-top:4px">${echappe(k.x)}</p><div class="row" style="gap:18px;margin-top:4px">${k.v ? `<button class="txt" data-a="statTranche" data-k="${k.v}">Voir lesquelles</button>` : k.id ? `<button class="txt" data-a="ouvrir" data-id="${k.id}">Voir la fiche</button>` : ""}<button class="txt" data-a="statNon" data-k="${k.k}">Pas pour moi</button></div></div>`).join("") || '<p style="margin-top:10px">Rien à signaler.</p>'}${K.length > M.length ? '<button class="txt" data-a="statNon" data-k="">Revoir les conseils écartés</button>' : ""}</section><p class="small" style="margin:24px 0">Calculé sur ton appareil d'après tes fiches, sans IA.</p></div>`;
}
