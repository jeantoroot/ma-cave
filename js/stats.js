// Statistiques de la cave. Une bouteille compte pour une. Les vins seulement : ni autres boissons, ni bières.
export const HORIZON = 10;
const SUR = ["moi", "web", "dos"];
/** Un vin, et pas une autre boisson ni une bière (elles portent « zb »). */
export const estVin = w => !w.zb;
/** Bouteilles de vin en cave, avec leur fiche. c : une seule couleur, ou vide pour toutes. */
export const enStock = (C, c = "") => C.enCave().map(b => C.vin(b.w)).filter(w => estVin(w) && (!c || w.c === c));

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

const NOMS = [["R", "Rouges"], ["B", "Blancs"], ["P", "Rosés"], ["S", "Bulles"], ["D", "Doux"], ["O", "Orange"]], MONTRE = 6;
/** L'écran. E.stats : c, couleur choisie ; k, tranche ou année ouverte ; tout, liste entière. Les outils viennent de ecrans.js. */
export function vueStats({ C, E, an, item, titre, retour, essai, COUL }) {
  const Z = E.stats ||= { c: "", k: "", tout: 0 }, tous = enStock(C), N = c => tous.filter(w => w.c === c).length; if (Z.c && !N(Z.c)) Z.c = "";
  const S = etaler(enStock(C, Z.c), an), max = Math.max(1, ...S.tranches.map(t => t.L.length)), haut = Math.max(1, ...S.annees.map(a => a.L.length)), A = avis(S, an);
  /** Les vins de la tranche ou de l'année touchée, juste sous le graphique. */
  const liste = (k, t, L) => {
    if (Z.k !== k) return ""; const M = [...new Set(L)].sort((x, y) => (x.t || 9999) - (y.t || 9999) || x.n.localeCompare(y.n, "fr"));
    return `<div id="sliste" class="sliste"><div class="tete"><h3>${t} : ${b(L.length)}</h3><button class="txt" data-a="statVoir" data-k="${k}">Fermer</button></div>${M.slice(0, Z.tout ? 999 : MONTRE).map(w => item(w, "ouvrir", w.id, L.filter(x => x === w).length)).join("") || '<p class="small">Aucune bouteille.</p>'}${M.length > MONTRE && !Z.tout ? `<button class="btn wide" style="margin-top:12px" data-a="statTout">Voir les ${M.length} vins</button>` : ""}</div>`;
  };
  const chips = `<div class="chips" style="margin-top:14px" role="group" aria-label="Couleur">${[["", "Tous", tous.length], ...NOMS.map(([k, l]) => [k, l, N(k)])].filter(x => x[2]).map(([k, l, n]) => `<button class="chip" data-a="statCouleur" data-k="${k}" aria-pressed="${Z.c === k}">${k ? `<i style="--k:${COUL[k][1]}"></i>` : ""}${l} ${n}</button>`).join("")}</div>`;
  const tr = S.tranches.find(t => t.k === Z.k), ann = S.annees.find(a => "y" + a.y === Z.k);
  return `<section class="hero"><div class="w">${essai()}${retour("Ma cave")}<h1>Ma cave dans le temps</h1><p style="margin-top:6px">${b(tous.length)} de vin. Touche un chiffre pour voir lesquelles.</p>${chips}</div></section><div class="w">${!S.total ? '<p style="margin-top:20px">Rien à montrer pour l\'instant : ajoute une bouteille.</p>' : `${A ? `<section class="card" id="avis" style="margin-top:20px"><h2>${A.titre}</h2><p style="margin-top:8px">${A.faits.join(" ")}</p><p style="margin-top:8px"><b>${A.conseil}</b></p></section>` : `<p class="card" style="margin-top:20px">Trop peu de périodes connues pour donner un avis.</p>`}
<section class="sec">${titre("sablier", "À boire jusqu'à quand")}<p class="small" style="margin:6px 0 10px">Chaque bouteille une seule fois, selon la dernière année conseillée.</p><div class="hz">${S.tranches.filter(t => t.k !== "unk" || t.L.length).map(t => `<button data-a="statVoir" data-k="${t.k}" aria-expanded="${Z.k === t.k}" class="${t.k}"${t.L.length ? "" : " disabled"}><span>${t.l}</span><i><u style="width:${t.L.length / max * 100}%"></u></i><b>${t.L.length}</b></button>`).join("")}</div>${tr ? liste(tr.k, tr.l, tr.L) : ""}</section>
<section class="sec">${titre("horloge", "À point, année par année")}<p class="small" style="margin:6px 0 10px">Ce que tu pourrais ouvrir chaque année au bon moment, sans rien boire ni acheter d'ici là. Une bouteille compte pour toutes ses bonnes années.</p><div class="ans">${S.annees.map(a => `<button data-a="statVoir" data-k="y${a.y}" aria-expanded="${Z.k === "y" + a.y}" aria-label="${a.y} : ${b(a.L.length)} à point"><b>${a.L.length}</b><i style="height:${Math.max(2, a.L.length / haut * 150)}px"></i><span>${a.y}</span></button>`).join("")}</div>${ann ? liste("y" + ann.y, ann.y, ann.L) : ""}</section>
<p class="small" style="margin:24px 0">${S.connues ? `${S.estimees} ${S.estimees > 1 ? "périodes" : "période"} sur ${S.connues} ${S.estimees > 1 ? "sont des estimations" : "est une estimation"} : lis la tendance, pas l'année exacte.` : ""}${S.total > S.connues ? ` ${b(S.total - S.connues)} sans période, hors des calculs.` : ""}</p>`}</div>`;
}
