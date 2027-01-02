// Tout ce qui est dessiné : icônes, bouteilles, casiers.
import { sorte } from "./boissons.js";
import { norm } from "./donnees.js";
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt() + ";");
export const COUL = { R: ["Rouge", "#a3174a"], B: ["Blanc", "#ecd766"], P: ["Rosé", "#f39ab0"], S: ["Bulles", "#d9b64a"], D: ["Doux ou muté", "#c9761f"], O: ["Orange", "#e59236"], "": ["Couleur à préciser", "#a89aa0"] };
/** Couleur de la capsule : celle du vin, ou celle du type de boisson. */
export const teinte = w => w.zb ? sorte(w).k : COUL[w.c][1];
export const ic = (d, x = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;
export const I = {
  coeur: '<path d="M12 20.2C5.6 15.9 3.2 12.7 3.2 9.2A4.6 4.6 0 0 1 12 7.4a4.6 4.6 0 0 1 8.8 1.8c0 3.5-2.4 6.7-8.8 11z"/>', medaille: '<circle cx="12" cy="15" r="5.5"/><path d="M9 10L6 3h4l2 5 2-5h4l-3 7M12 12.8v4.4"/>',
  tag: '<path d="M3.5 11.5V4h7.5l9.5 9.5-7.5 7.5z"/><circle cx="8" cy="8.4" r="1.2"/>', compte: '<circle cx="12" cy="8" r="4.2"/><path d="M3.8 20.5c.8-4.3 4-6.4 8.2-6.4s7.4 2.1 8.2 6.4"/>', crayon: '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/>', gauche: '<path d="M15 5l-7 7 7 7"/>', droite: '<path d="M9 5l7 7-7 7"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', wine: '<path d="M10 2h4v6c0 2 3 3 3 6v8H7v-8c0-3 3-4 3-6zM7 15h10"/>', cam: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/>',
  rack: '<path d="M3 3v18M21 3v18M3 11c3 3 6 3 9 0 3 3 6 3 9 0M3 19c3 3 6 3 9 0 3 3 6 3 9 0"/>', book: '<path d="M5 3h14v18H5zM9 8h6M9 12h6"/>',
  regle: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  horloge: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', sablier: '<path d="M6 3h12M6 21h12M7.5 3c0 5 3 6 4.5 9-1.5 3-4.5 4-4.5 9M16.5 3c0 5-3 6-4.5 9 1.5 3 4.5 4 4.5 9"/>',
  couvert: '<path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18M17.5 3c-2.2 1.5-3 4-3 8h3zM17.5 11v10"/>', etiquette: '<path d="M3 12V4h8l10 10-7.5 7.5z"/><circle cx="7.5" cy="8.5" r="1.2"/>', barres3: '<path d="M4 20h16M6.5 16v-3M12 16V9M17.5 16V4"/>', liste: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  panier: '<path d="M3 4h2.5L8 15h10l2.2-8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="16.5" cy="19.5" r="1.3"/>', code: '<path d="M4 5v14M8 5v14M11 5v14M15 5v14M17.5 5v14M20.5 5v14"/>', raisin: '<path d="M12 6.5V3c2 0 3.5.8 4.2 2.3"/><circle cx="8" cy="9" r="2"/><circle cx="12" cy="9" r="2"/><circle cx="16" cy="9" r="2"/><circle cx="10" cy="13" r="2"/><circle cx="14" cy="13" r="2"/><circle cx="12" cy="17" r="2"/>',
  ampoule: '<path d="M9 18h6M10 21h4M9.5 15.5c0-1-.4-1.7-1.2-2.5a5.7 5.7 0 1 1 7.4 0c-.8.8-1.2 1.5-1.2 2.5z"/>', texte: '<path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h3"/>', verre: '<path d="M7.5 3h9l.5 5a5 5 0 0 1-10 0zM12 13v7.5M8.5 20.5h7"/>', lieu: '<path d="M12 21c-4-4.5-6.5-7.5-6.5-11a6.5 6.5 0 0 1 13 0c0 3.5-2.5 6.5-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  tumbler: '<path d="M5 5h14l-1.4 15H6.4zM5.7 12h12.6M9.5 14.5h3.5V18H9.5z"/>',
  choppe: '<path d="M5 8.5h11V20H5zM16 11h2.5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H16M8.7 12.5v4M12.3 12.5v4M5 8.5a2.6 2.6 0 0 1 1.5-4.3 3.5 3.5 0 0 1 6-.5A2.6 2.6 0 0 1 16 8.5"/>', pomme: '<path d="M12 7.5c-2-1.6-6.5-1.4-7.2 3C4 15.5 7.5 21 9.8 21c1 0 1.3-.5 2.2-.5s1.2.5 2.2.5c2.3 0 5.8-5.5 5-10.5-.7-4.4-5.2-4.6-7.2-3zM12 7.5c0-2.5 1-4 3-4.7"/>',
  croix: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', partage: '<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.3 10.7l6.9-3.9M8.3 13.3l6.9 3.9"/>', externe: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', etincelle: '<path d="M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v5M16.5 18.5h5"/>',
  loupe: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>', barres: '<path d="M5 20v-7M12 20V5M19 20V10M3 20h18"/>', magasin: '<path d="M4.5 11v9h15v-9M3 9l2-5h14l2 5c0 1.3-1.2 2.3-3 2.3S15 10.3 15 9c0 1.3-1.2 2.3-3 2.3S9 10.3 9 9c0 1.3-1.2 2.3-3 2.3S3 10.3 3 9zM10 20v-5h4v5"/>', bulle: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
  fichier: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4 19.5h16"/>', flocon: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/>', groupe: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 19.5c.6-3.6 3-5.3 6.5-5.3s5.9 1.7 6.5 5.3M16 4.8a3.4 3.4 0 0 1 0 6.4M18 14.5c2 .7 3.2 2.3 3.6 5"/>', image: '<path d="M3 5h18v14H3zM3 16l5-5 4.5 4.5L15 13l6 5"/><circle cx="15.5" cy="9" r="1.3"/>', nuage: '<path d="M7 18.5a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.3 3.9 3.9 0 0 1-.5 7.7z"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/><circle cx="12" cy="12" r="6.6"/>'
};
export const ETOILE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.7.8-5 4.6 1.4 6.7-6-3.4-6 3.4 1.4-6.7-5-4.6 6.7-.8z"/></svg>';

/** Grandes familles de bouteilles : silhouette, puis bord gauche et largeur du corps, là où se pose l'étiquette. */
export const FORMES = {
  bordelaise: ["M41 6h18v62c0 14 21 14 21 34v132q0 8-8 8H28q-8 0-8-8V102c0-20 21-20 21-34z", 20, 60],
  bourguignonne: ["M41 6h18v58c0 24 23 32 23 66v104q0 8-8 8H26q-8 0-8-8V130c0-34 23-42 23-66z", 18, 64],
  rhodanienne: ["M41 6h18v66c0 17 21 24 21 50v112q0 8-8 8H28q-8 0-8-8V122c0-26 21-33 21-50z", 20, 60],
  flute: ["M42 6h16v52c0 34 20 44 20 84v92q0 8-8 8H30q-8 0-8-8v-92c0-40 20-50 20-84z", 22, 56],
  champenoise: ["M42 4h16q3 0 3 4v6q0 3-2 4v44c0 28 25 34 25 72v98q0 10-10 10H26q-10 0-10-10v-98c0-38 25-44 25-72V18q-2-1-2-4V8q0-4 3-4z", 16, 68],
  provencale: ["M41 6h18v58c0 20 22 28 22 54 0 20-5 30-5 52 0 20 4 38 4 60q0 12-9 12H29q-9 0-9-12c0-22 4-40 4-60 0-22-5-32-5-52 0-26 22-34 22-54z", 23, 54],
  porto: ["M39 6h22v24c0 6 4 8 4 18s-4 12-4 20c0 12 20 10 20 26v138q0 10-9 10H28q-9 0-9-10V94c0-16 20-14 20-26 0-8-4-10-4-20s4-12 4-18z", 19, 62],
  biere: ["M42 24h16v50c0 26 20 30 20 54v104q0 8-8 8H30q-8 0-8-8V128c0-24 20-28 20-54z", 22, 56],
  clavelin: ["M40 6h20v56c0 8 24 6 24 22v150q0 8-8 8H24q-8 0-8-8V84c0-16 24-14 24-22z", 16, 68],
  spiritueux: ["M40 22h20v40c0 12 26 14 26 30v136q0 10-10 10H24q-10 0-10-10V92c0-16 26-18 26-30z", 14, 72]
};
/** Forme habituelle d'un vin, d'après son type, son appellation, sa région puis son cépage. Un repère pour l'œil, pas la vraie bouteille. */
export function forme(w) {
  const n = " " + norm([w.n, w.tk?.app, w.r].join(" ")).replace(/[^a-z0-9]+/g, " ") + " ", c = norm(w.tk?.cep || w.dos?.cep || "").split(/,|;| et /)[0], a = x => new RegExp(` (?:${x})`).test(n);
  if (w.zb) return sorte(w).f || ({ b: "biere", s: "spiritueux" }[w.zb.g] || "bordelaise");
  if (w.c === "S") return "champenoise";
  if (a("vin jaune|chateau chalon")) return "clavelin";
  if (a("porto |maury|banyuls|rivesaltes|madere|madeira|xeres|jerez|sherry|marsala|mas amiel vintage") && "D".includes(w.c || "-")) return "porto";
  if (a("alsace|moselle |mosel|rheingau|pfalz|allemagne")) return "flute";
  if (a("bordeaux|medoc|saint emilion|pomerol|sauternes|graves|cadillac")) return "bordelaise";
  if (w.c === "P" && !a("loire|anjou|chinon|touraine|bourgogne|beaujolais")) return "provencale";
  if (a("rhone|chateauneuf|gigondas|vacqueyras|saint joseph|cornas|hermitage|crozes|cote rotie|condrieu|tavel|lirac")) return "rhodanienne";
  if (a("beaujolais|bourgogne|jura |arbois|savoie|sancerre|pouilly|muscadet|quincy|reuilly|menetou|vouvray|montlouis|savennieres|chablis")) return "bourguignonne";
  if (/riesling|gewurz|sylvaner/.test(c)) return "flute"; if (/pinot noir|chardonnay|gamay/.test(c)) return "bourguignonne";
  return "bordelaise";
}

export function bouteille(w, mini, vb = "10 0 80 246") {
  const f = forme(w), [d, ex, el] = FORMES[f], bulles = f === "champenoise";
  const verre = w.zb ? { b: "#5a3216", s: "#7a4a1e" }[w.zb.g] || "#3b4a2c" : { B: "#b9bd62", P: "#ee93aa", O: "#d98636", D: "#4d2412" }[w.c] || "#26382b", cap = teinte(w), id = "b" + w.id + (mini ? "m" : ""), h = f === "biere" ? 34 : f === "spiritueux" ? 46 : bulles ? 66 : f === "porto" ? 30 : 44;
  const lignes = [""];
  if (!w.ph && !mini) for (const x of w.n.replace(/ [–-] /g, " ").replace(/(\S{6,}-)(?=\S{5})/g, "$1 ").split(" ")) { const l = lignes.length - 1; if ((lignes[l] + " " + x).trim().length > 12 && lignes[l]) lignes.push(x); else lignes[l] = (lignes[l] + " " + x).trim(); }
  const t = lignes.slice(0, 4);
  const net = w.ph && (w.pf || w.pw);
  const etiquette = net ? `<image href="${w.ph}" x="${ex + 2}" y="122" width="${el - 4}" height="100" preserveAspectRatio="xMidYMid meet"/><path fill="url(#cyl)" opacity=".45" d="M10 0h80v246H10z"/>` : w.ph ? `<image href="${w.ph}" x="10" y="134" width="80" height="78" preserveAspectRatio="xMidYMid slice"/><path fill="url(#cyl)" d="M10 134h80v78H10z"/>`
    : mini ? "" : t.map((l, i) => `<text x="50" y="${155 - (t.length - 3) * 4 + i * 10}" text-anchor="middle" font-family="Gabarito,sans-serif" font-weight="600" font-size="${l.length > 11 ? 7.4 : 8.6}" fill="#430a25">${esc(l)}</text>`).join("") + `<text x="50" y="202" text-anchor="middle" font-family="Gabarito,sans-serif" font-weight="600" font-size="13" fill="#a3174a">${w.y || ""}</text>`;
  return `<svg viewBox="${vb}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})"><path fill="${verre}" d="M0 0h100v246H0z"/><path fill="#000" opacity=".22" d="M62 0h40v246H62z"/><path fill="#fff" opacity=".3" d="M27 104h5v130h-5zM44 34h3v34h-3z"/><path fill="${cap}" d="M30 0h40v${h}H30z"/><path fill="#000" opacity=".2" d="M54 0h20v${h}H54z"/>${net ? "" : `<path fill="#fff8fa" d="M10 134h80v78H10z"/><path fill="${cap}" d="M10 134h80v5H10zM10 207h80v5H10z"/><path fill="#5a1033" opacity=".1" d="M66 134h30v78H66z"/>`}${etiquette}</g></svg>`;
}

/** Casier vu de face, bouteilles couchées. u : taille d'une place. o : { plan, vin, allume, ring, porte } */
export function casier(r, u, o, grand) {
  const wd = r.cols * u, h = r.rows * u, metal = r.mat === "metal", bois = r.mat === "bois", c = metal ? "#c9ccd6" : bois ? "#b27845" : "#f3c3d3";
  const s = [`<rect x="${-u * .1}" y="${-u * .08}" width="${wd + u * .2}" height="${h + u * .2}" rx="${u * .14}" fill="#2b0517"/>`];
  for (let y = 0; y < r.rows; y++) for (let x = 0; x < r.cols; x++) {
    const k = `${r.id}:${x}:${y}`, b = o.plan[k], w = b && o.vin(b.w), cx = (x + .5) * u, cy = (y + .5) * u; let g;
    if (w) {
      const verre = w.zb?.g === "b" ? "#6b3d1c" : w.zb?.g === "s" ? "#8a5522" : { B: "#8f9550", P: "#c96a84", O: "#a8622a" }[w.c] || "#33493a";
      g = `<g${o.allume(w) ? "" : ' class="dim"'}><circle cx="${cx}" cy="${cy}" r="${u * .41}" fill="${verre}"/><path d="M${cx - u * .3} ${cy - u * .12}A${u * .33} ${u * .33} 0 0 1 ${cx} ${cy - u * .33}" stroke="#fff" stroke-opacity=".5" stroke-width="${u * .05}" fill="none" stroke-linecap="round"/><circle cx="${cx + u * .02}" cy="${cy + u * .04}" r="${u * .26}" fill="#000" opacity=".35"/><circle cx="${cx}" cy="${cy}" r="${u * .24}" fill="${teinte(w)}"/><circle cx="${cx - u * .03}" cy="${cy - u * .03}" r="${u * .18}" fill="#fff" opacity=".16"/>${grand && w.y ? `<text x="${cx}" y="${cy + 4.8}" text-anchor="middle" font-family="Figtree,sans-serif" font-size="${Math.min(13.5, u * .27)}" font-weight="700" fill="${"BSPO".includes(w.c || "-") ? "#2a0a18" : "#fff"}">${String(w.y).slice(2)}</text>` : ""}</g>`;
    } else g = `<circle cx="${cx}" cy="${cy}" r="${u * .36}" fill="#fff" opacity="${o.porte && grand ? .28 : .07}"/>` + (o.porte && grand ? `<path d="M${cx - u * .12} ${cy}h${u * .24}M${cx} ${cy - u * .12}v${u * .24}" stroke="#dcea5a" stroke-width="3" stroke-linecap="round"/>` : "");
    if (o.ring === k) g += `<circle class="ring" cx="${cx}" cy="${cy}" r="${u * .45}" fill="none" stroke="#dcea5a" stroke-width="${u * .08}"/>`;
    s.push(grand ? `<g data-a="place" data-k="${k}" role="button" tabindex="0" aria-label="${w ? esc(w.n + " " + (w.y || "")) : "Place libre"}, rangée ${y + 1}, place ${x + 1}"><rect x="${x * u}" y="${y * u}" width="${u}" height="${u}" fill="transparent"/>${g}</g>` : g);
  }
  for (let y = 1; y <= r.rows; y++) {
    let p = `M0 ${y * u - u * .24}`; for (let x = 0; x < r.cols; x++) p += `Q${(x + .5) * u} ${y * u + u * .2} ${(x + 1) * u} ${y * u - u * .24}`;
    s.push(bois ? `<path pointer-events="none" d="M0 ${y * u}H${wd}" stroke="${c}" stroke-width="${u * .12}"/>` : `<path pointer-events="none" d="${p}" fill="none" stroke="${c}" stroke-width="${u * (metal ? .055 : .12)}"/>`);
  }
  for (const x of bois ? [0, r.cols / 2, r.cols] : metal ? [0, r.cols] : [...Array(r.cols + 1).keys()]) s.push(`<path pointer-events="none" d="M${x * u} ${-u * .08}V${h + u * .14}" stroke="${c}" stroke-width="${u * (metal ? .1 : .09)}" stroke-linecap="round"/>`);
  return s.join("");
}

export function piece(casiers, o, bouge) {
  const U = 20, wd = Math.max(18, ...casiers.map(r => r.x + r.cols)), h = Math.max(3, ...casiers.map(r => r.y + r.rows)) + (bouge ? 2 : 0);
  return `<svg class="room ${bouge ? "mv" : ""}" id="room" viewBox="-14 -14 ${wd * U + 28} ${h * U + 42}"><path fill="#38061d" d="M-40 ${h * U + 3}h${wd * U + 80}v60H-40z"/>${bouge ? "" : casiers.map(r => { // un casier en hauteur est posé sur un meuble, sauf si un autre casier est dessous
    const b = r.y + r.rows; return h - b < 1 || casiers.some(o => o.y >= b && o.x < r.x + r.cols && r.x < o.x + o.cols) ? "" : `<rect x="${r.x * U - 5}" y="${b * U + 4}" width="${r.cols * U + 10}" height="${(h - b) * U}" rx="4" fill="#2b0517"/><path d="M${(r.x + r.cols / 2) * U} ${b * U + 14}V${h * U - 6}" stroke="#ffffff1f" stroke-width="2"/>`; }).join("")}${casiers.map(r => `<g data-a="${bouge ? "" : "casier"}" data-id="${r.id}" role="button" tabindex="0" aria-label="${esc(r.n)}" transform="translate(${r.x * U} ${r.y * U})">${casier(r, U, o)}<rect width="${r.cols * U}" height="${r.rows * U}" fill="transparent"${bouge ? ' stroke="#dcea5a" stroke-width="2" stroke-dasharray="6 5"' : ""}/></g>`).join("")}</svg>`;
}

/** Code-barres EAN-13 redessiné à partir de ses chiffres, avec ses marges blanches : il se scanne à l'écran. */
export function codeBarres(c) {
  const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"], inv = m => m.replace(/./g, b => 1 - b), G = m => [...inv(m)].reverse().join(""), P = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][c[0]];
  const m = "101" + [...c.slice(1, 7)].map((d, i) => P[i] === "L" ? L[d] : G(L[d])).join("") + "01010" + [...c.slice(7)].map(d => inv(L[d])).join("") + "101";
  const garde = i => i < 3 || i > 91 || i > 44 && i < 50, t = (x, s) => `<text x="${x}" y="69" font-size="10" text-anchor="middle" textLength="${s.length > 1 ? 38 : 6}">${s}</text>`;
  return `<svg class="ean" viewBox="0 0 113 74" role="img" aria-label="Code-barres ${c}"><path fill="#fff" d="M0 0h113v74H0z"/><g fill="#000" shape-rendering="crispEdges">${[...m].map((b, i) => b === "1" ? `<path d="M${11 + i} 4h1v${garde(i) ? 60 : 55}h-1z"/>` : "").join("")}</g><g fill="#000" font-family="Figtree,sans-serif">${t(6, c[0])}${t(35.5, c.slice(1, 7))}${t(81.5, c.slice(7))}</g></svg>`;
}
