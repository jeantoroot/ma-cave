// Statistiques de la cave. Une bouteille compte pour une. Les vins seulement : ni autres boissons, ni bières.
import { valeur, valeursDe, nu, norm } from "./donnees.js";
export const HORIZON = 10;
const SUR = ["moi", "web", "dos"];
/** Un vin, et pas une autre boisson ni une bière (elles portent « zb »). */
export const estVin = w => !w.zb;
/** Bouteilles de vin en cave, avec leur fiche. c : une seule couleur, ou vide pour toutes. f : filtres posés, tous à la fois. */
export const enStock = (C, c = "", f = [], an = 0) => C.enCave().map(b => C.vin(b.w)).filter(w => estVin(w) && (!c || w.c === c) && f.every(x => cles(w, x.d, an).has(x.k)));

/** Étalement des apogées. L : une fiche par bouteille.
    tranches : chaque bouteille une seule fois, selon la dernière année où la boire.
    annees : bouteilles à point chaque année ; une même bouteille peut donc compter plusieurs années. */
export function etaler(L, an) {
  const T = [["past", "Période dépassée", 1, an - 1], ["a", `D'ici fin ${an + 1}`, an, an + 1], ["b", `${an + 2} à ${an + 4}`, an + 2, an + 4], ["c", `${an + 5} à ${an + 9}`, an + 5, an + 9], ["d", `${an + 10} et après`, an + 10, 9999], ["unk", "Sans période", 0, 0]];
  return {
    total: L.length, connues: L.filter(w => w.t).length, estimees: L.filter(w => w.t && !SUR.includes(w.fe)).length,
    tranches: T.map(([k, l, de, a]) => ({ k, l, L: L.filter(w => (w.t || 0) >= de && (w.t || 0) <= a) })),
    annees: Array.from({ length: HORIZON }, (_, i) => an + i).map(y => ({ y, L: L.filter(w => w.t >= y && (w.f || 0) <= y) }))
  };
}

const b = n => n + " bouteille" + (n > 1 ? "s" : "");
/** Ce que l'étalement raconte, et quoi acheter. Rien si trop peu de périodes sont connues pour conclure. */
export function avis(S, an) {
  const n = S.connues, N = Object.fromEntries(S.tranches.map(t => [t.k, t.L.length])), loin = N.c + N.d, pret = S.annees[0].L.length; if (n < 5 || n < S.total / 2) return null;
  const vite = N.past + N.a, attend = n - N.past - pret, D = [];
  const titre = loin < n * .2 ? "Surtout à boire dans les 5 ans" : pret < n * .2 ? "Surtout du vin à attendre" : "Bien étalée dans le temps";
  if (vite) D.push(`${b(vite)} sur ${n} ${vite > 1 ? "sont" : "est"} à ouvrir d'ici fin ${an + 1}${N.past ? `, dont ${N.past} qui ${N.past > 1 ? "ont" : "a"} déjà dépassé ${N.past > 1 ? "leur" : "sa"} période` : ""}.`);
  D.push(loin ? `${b(loin)} ${loin > 1 ? "tiendront" : "tiendra"} encore en ${an + 5}${N.d ? `, et ${N.d} en ${an + 10}` : `, aucune en ${an + 10}`}.` : `Aucune ne tiendra jusqu'en ${an + 5}.`);
  const conseil = loin < n * .2 ? `Pour tes prochains achats, vise des vins de garde, à boire en ${an + 5} ou après.${pret >= n * .2 ? " Pour tout de suite, tu as de quoi faire." : ""}` : pret < n * .2 ? `Il y a peu à ouvrir maintenant${attend ? ` : ${b(attend)} ${attend > 1 ? "doivent" : "doit"} encore attendre` : ""}. Quelques vins prêts à boire compléteraient bien.` : `Tu as de quoi ouvrir maintenant et de quoi attendre. Rien à rattraper.`;
  return { titre, faits: D, conseil };
}

/** Ce que l'on peut compter : clé, titre, note, et libellé du tri dans l'ordre. */
export const AXES = [["c", "Couleur", "", "Par nom"], ["cep", "Cépage", "Un assemblage compte une fois pour chacun de ses cépages : le total dépasse donc le nombre de bouteilles.", "Par nom"], ["r", "Région", "", "Par nom"], ["y", "Millésime", "", "Par année"], ["app", "Appellation", "", "Par nom"], ["prix", "Prix", "Selon le dernier prix noté ou vu en ligne.", "Par prix"], ["vn", "Vigneron", "", "Par nom"]];
const PRIX = [[10, "Moins de 10 €"], [15, "10 à 15 €"], [25, "15 à 25 €"], [1e9, "25 € et plus"]], MEMES = { "grenache noir": "grenache", "sauvignon": "sauvignon blanc", "sauvignon white": "sauvignon blanc", "chenin": "chenin blanc", "cot": "malbec" };
const groupes = (w, d) => d === "y" ? [w.y || w.tz && "Sans millésime"] : d === "prix" ? (v => [v && PRIX.find(p => v < p[0])[1]])(valeur(w)) : d === "c" ? [NOMS.find(n => n[0] === w.c)?.[1]] : valeursDe(w, d);
/** Groupes d'un vin sur un axe : clé, puis écriture. L'axe « t » est la tranche d'années. */
const cles = (w, d, an) => d === "t" ? new Map(etaler([w], an).tranches.filter(t => t.L.length).map(t => [t.k, t.l])) : new Map(groupes(w, d).filter(Boolean).map(v => { const n = typeof v === "number" ? "" + v : d === "prix" || d === "c" ? v : nu(v).replace(/^protected geographical indication /, ""); return [MEMES[d === "cep" ? n : ""] || n, "" + v]; }));
/** Regroupe les bouteilles. tri : plus, moins ou ordre (nom, année, prix). Ce qui n'est pas renseigné reste à part, en dernier. */
export function composer(L, d, tri = "plus") {
  const M = new Map(), vides = []; for (const w of L) {
    const V = cles(w, d); if (!V.size) vides.push(w);
    for (const [k, v] of V) { const G = M.get(k) || { k, noms: {}, L: [] }; G.noms[v] = (G.noms[v] || 0) + 1; G.L.push(w); M.set(k, G); }
  }
  const nom = G => { const N = d === "cep" && Object.values(MEMES).includes(G.k) ? G.k : Object.entries(G.noms).sort((a, b) => (norm(b[0]) === G.k) - (norm(a[0]) === G.k) || b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0][0]; return d === "cep" ? N[0].toUpperCase() + N.slice(1).toLowerCase() : N; };
  const rang = G => PRIX.findIndex(p => p[1] === G.l), ordre = (a, b) => d === "y" ? (+b.l || 0) - (+a.l || 0) : d === "prix" ? rang(a) - rang(b) : a.l.localeCompare(b.l, "fr"), R = [...M.values()].map(G => ({ k: G.k, l: nom(G), L: G.L }));
  return { R: R.sort((a, b) => (tri === "plus" ? b.L.length - a.L.length : tri === "moins" ? a.L.length - b.L.length : 0) || ordre(a, b)), vides };
}
/** Une phrase sur la répartition : combien de groupes suffisent à faire la moitié. */
export function resume(G, d, total) {
  const R = [...G.R].sort((a, b) => b.L.length - a.L.length), n = total - G.vides.length; if (R.length < 2 || n < 5) return "";
  const un = R[0], part = Math.round(un.L.length / n * 100), ex = R.filter(x => x.L.length === un.L.length).length > 1; if (ex) return `${R.length} ${MOTS[d]} différents.`.replace("couleurs différents", "couleurs différentes").replace("régions différents", "régions différentes").replace("appellations différents", "appellations différentes");
  const seuls = R.filter(x => x.L.length === 1).length; return `En tête : ${un.l}, avec ${b(un.L.length)}, soit ${part}\u00a0%.${seuls > 1 ? ` ${seuls} ${MOTS[d]} ${d === "cep" ? "n'apparaissent qu'une fois" : "n'ont qu'une bouteille"}.` : ""}`;
}
const MOTS = { c: "couleurs", cep: "cépages", r: "régions", y: "millésimes", app: "appellations", prix: "tranches de prix", vn: "vignerons" };

const NOMS = [["R", "Rouges"], ["B", "Blancs"], ["P", "Rosés"], ["S", "Bulles"], ["D", "Doux"], ["O", "Orange"]], MONTRE = 6;
export const etat = E => E.stats = { f: [], c: "", k: "", tout: 0, d: "c", tri: "", lignes: 0, ...E.stats };
/** Ce que les deux écrans ont en commun : onglets, choix de couleur et liste des vins touchés. */
export function outils({ E: Z, tous, item, COUL }, ici) {
  const N = c => tous.filter(w => w.c === c).length;
  /** Les vins de la tranche ou de l'année touchée, juste sous le graphique. */
  const liste = (k, t, L, f) => {
    if (Z.k !== k) return ""; const M = [...new Set(L)].sort((x, y) => (x.t || 9999) - (y.t || 9999) || x.n.localeCompare(y.n, "fr"));
    return `<div id="sliste" class="sliste"><div class="tete"><h3>${t} : ${b(L.length)}</h3><button class="txt" data-a="statVoir" data-k="${k}">Fermer</button></div>${f && L.length ? `<button class="puce" data-a="statFiltrer" data-d="${f.d}" data-k="${echappe(f.k)}" data-l="${echappe(f.l)}">Ne garder que ces vins</button>` : ""}${M.slice(0, Z.tout ? 999 : MONTRE).map(w => item(w, "ouvrir", w.id, L.filter(x => x === w).length)).join("") || '<p class="small">Aucune bouteille.</p>'}${M.length > MONTRE && !Z.tout ? `<button class="btn wide" style="margin-top:12px" data-a="statTout">Voir les ${M.length} vins</button>` : ""}</div>`;
  };
  const chips = `<div class="chips" style="margin-top:14px" role="group" aria-label="Couleur">${[["", "Tous", tous.length], ...NOMS.map(([k, l]) => [k, l, N(k)])].filter(x => x[2]).map(([k, l, n]) => `<button class="chip" data-a="statCouleur" data-k="${k}" aria-pressed="${Z.c === k}">${k ? `<i style="--k:${COUL[k][1]}"></i>` : ""}${l} ${n}</button>`).join("")}</div>`;
  const onglets = `<div class="seg" role="navigation" aria-label="Statistiques">${[["portrait", "Portrait"], ["stats", "Dans le temps"], ["composition", "Composition"]].map(([h, l]) => `<a href="#${h}"${h === ici ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</div>`;
  const filtres = Z.f.length ? `<div class="recherche" role="status"><b>Seulement :</b>${Z.f.map((x, i) => `<button class="chip" data-a="statRetirer" data-n="${i}" aria-pressed="true" aria-label="Retirer ${echappe(x.l)}">${echappe(x.l)} ✕</button>`).join("")}</div>` : "";
  return { liste, chips, onglets, filtres };
}
/** L'écran. E.stats : c, couleur choisie ; k, tranche ou année ouverte ; tout, liste entière. Les outils viennent de ecrans.js. */
export function vueStats({ C, E, an, item, titre, retour, essai, COUL }) {
  const Z = etat(E), tous = enStock(C, "", Z.f, an), N = c => tous.filter(w => w.c === c).length; if (Z.c && !N(Z.c)) Z.c = "";
  const S = etaler(enStock(C, Z.c, Z.f, an), an), max = Math.max(1, ...S.tranches.map(t => t.L.length)), haut = Math.max(1, ...S.annees.map(a => a.L.length)), A = avis(S, an);
  const { liste, chips, onglets, filtres } = outils({ E: Z, tous, item, COUL }, "stats");
  const tr = S.tranches.find(t => t.k === Z.k), ann = S.annees.find(a => "y" + a.y === Z.k);
  return `<section class="hero"><div class="w">${essai()}${retour("Ma cave")}<h1>Ma cave dans le temps</h1><p style="margin-top:6px">${b(tous.length)} de vin. Touche un chiffre pour voir lesquelles.</p>${onglets}${filtres}${chips}</div></section><div class="w">${!S.total ? '<p style="margin-top:20px">Rien à montrer pour l\'instant : ajoute une bouteille.</p>' : `${A ? `<section class="card" id="avis" style="margin-top:20px"><h2>${A.titre}</h2><p style="margin-top:8px">${A.faits.join(" ")}</p><p style="margin-top:8px"><b>${A.conseil}</b></p></section>` : `<p class="card" style="margin-top:20px">Trop peu de périodes connues pour donner un avis.</p>`}
<section class="sec">${titre("sablier", "À boire jusqu'à quand")}<p class="small" style="margin:6px 0 10px">Chaque bouteille une seule fois, selon la dernière année conseillée.</p><div class="hz">${S.tranches.filter(t => t.k !== "unk" || t.L.length).map(t => `<button data-a="statVoir" data-k="${t.k}" aria-expanded="${Z.k === t.k}" class="${t.k}"${t.L.length ? "" : " disabled"}><span>${t.l}</span><i><u style="width:${t.L.length / max * 100}%"></u></i><b>${t.L.length}</b></button>`).join("")}</div>${tr ? liste(tr.k, tr.l, tr.L, { d: "t", k: tr.k, l: tr.l }) : ""}</section>
<section class="sec">${titre("horloge", "À point, année par année")}<p class="small" style="margin:6px 0 10px">Ce que tu pourrais ouvrir chaque année au bon moment, sans rien boire ni acheter d'ici là. Une bouteille compte pour toutes ses bonnes années.</p><div class="ans">${S.annees.map(a => `<button data-a="statVoir" data-k="y${a.y}" aria-expanded="${Z.k === "y" + a.y}" aria-label="${a.y} : ${b(a.L.length)} à point"><b>${a.L.length}</b><i style="height:${Math.max(2, a.L.length / haut * 150)}px"></i><span>${a.y}</span></button>`).join("")}</div>${ann ? liste("y" + ann.y, ann.y, ann.L) : ""}</section>
<p class="small" style="margin:24px 0">${S.connues ? `${S.estimees} ${S.estimees > 1 ? "périodes" : "période"} sur ${S.connues} ${S.estimees > 1 ? "sont des estimations" : "est une estimation"} : lis la tendance, pas l'année exacte.` : ""}${S.total > S.connues ? ` ${b(S.total - S.connues)} sans période, hors des calculs.` : ""}</p>`}</div>`;
}
/** La composition : un axe au choix, une barre par groupe, et les vins au toucher. */
export function vueComposition({ C, E, an, item, titre, retour, essai, COUL }) {
  const Z = etat(E), tous = enStock(C, "", Z.f, an), [d, nom, note, ordre] = AXES.find(a => a[0] === Z.d) || AXES[0]; if (Z.c && !tous.some(w => w.c === Z.c)) Z.c = "";
  const { liste, chips, onglets, filtres } = outils({ E: Z, tous, item, COUL }, "composition"), L = enStock(C, d === "c" ? "" : Z.c, Z.f, an), tri = Z.tri || (d === "y" || d === "prix" ? "ordre" : "plus"), G = composer(L, d, tri), max = Math.max(1, G.vides.length, ...G.R.map(g => g.L.length)), M = Z.lignes ? G.R : G.R.slice(0, 10), coul = g => d === "c" ? COUL[NOMS.find(n => n[1] === g.l)[0]][1] : "";
  const ligne = (k, l, V, x = "", p = "", f) => `<button data-a="statVoir" data-k="${k}" aria-expanded="${Z.k === k}"${x}><span>${p ? `<em style="--k:${p}"></em>` : ""}${echappe(l)}</span><i><u style="width:${V.length / max * 100}%"></u></i><b>${V.length}</b></button>${liste(k, echappe(l), V, f)}`;
  return `<section class="hero"><div class="w">${essai()}${retour("Ma cave")}<h1>Ce que j'ai en cave</h1><p style="margin-top:6px">${b(tous.length)} de vin. Touche une ligne pour voir lesquelles.</p>${onglets}${filtres}<div class="chips" style="margin-top:14px" role="group" aria-label="Compter par">${AXES.map(([k, l]) => `<button class="chip" data-a="statAxe" data-k="${k}" aria-pressed="${d === k}">${l}</button>`).join("")}</div></div></section><div class="w">${d === "c" ? "" : `<div class="schips">${chips}</div>`}<section class="sec" style="padding-top:20px"><header style="align-items:center">${titre("barres3", nom)}<select id="stri" aria-label="Trier" style="width:auto">${[["plus", "Plus nombreux"], ["moins", "Moins nombreux"], ["ordre", ordre]].map(([k, l]) => `<option value="${k}"${tri === k ? " selected" : ""}>${l}</option>`).join("")}</select></header>${L.length ? `<p style="margin:10px 0">${echappe(resume(G, d, L.length))}</p><div class="hz compo">${M.map(g => ligne("g" + g.k.replace(/"/g, ""), g.l, g.L, "", coul(g), { d, k: g.k, l: g.l })).join("")}${G.vides.length && M.length === G.R.length ? ligne("vide", "Non précisé", G.vides, ' class="unk"') : ""}</div>${M.length < G.R.length ? `<button class="btn wide" style="margin-top:12px" data-a="statLignes">Voir les ${G.R.length - M.length} autres</button>` : ""}${note ? `<p class="small" style="margin:18px 0">${note}</p>` : ""}` : '<p>Rien à montrer pour l\'instant : ajoute une bouteille.</p>'}</section></div>`;
}
export const echappe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
