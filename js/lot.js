// Numéro de lot : noté tel qu'il est écrit. Chaque producteur choisit son code, donc il ne change jamais rien tout seul.
// Quand l'année manque, et seulement là, il peut donner une année possible, que la personne accepte ou non.
const net = x => String(x ?? "").replace(/[\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim(), cle = x => net(x).toUpperCase().replace(/[^A-Z0-9]/g, "");
/** Quatre lots au plus, tels quels, sans doublon. Accepte aussi la saisie « L123 ; L456 ». Il faut au moins un chiffre. */
export function lotsSurs(L) {
  const R = []; for (const x of (Array.isArray(L) ? L : typeof L === "string" ? L.split(/[;\n]/) : []).slice(0, 12)) { const t = net(typeof x === "string" ? x : "").replace(/^(?:num[ée]ro de |n[°o]\s*(?:de )?)?lot\b\s*(?:n[°o])?\s*:?\s*/i, "").slice(0, 30).trim(); if (/\d/.test(t) && !R.some(y => cle(y) === cle(t))) R.push(t); }
  return R.slice(0, 4);
}
export const joindreLots = (a, b) => lotsSurs([...(a || []), ...lotsSurs(b)]);

const bissextile = y => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0), jourAn = (j, y) => j >= 1 && j <= (bissextile(y) ? 366 : 365);
/** Toutes les lectures connues d'un lot. k : la règle, y : l'année, m : 1 si c'est une date, donc celle de la mise en bouteille.
    Seules des formes vues sur de vraies bouteilles, ou courantes, sont reconnues. Le reste ne dit rien. */
export function lectures(lot, an = new Date().getFullYear()) {
  const t = net(lot).toUpperCase(), R = [], de = s => 2000 + +s, mois = s => +s >= 1 && +s <= 12, jour = s => +s >= 1 && +s <= 31;
  const dit = (k, y, m = 0) => { if (y >= 1990 && y <= an && !R.some(x => x.k === k && x.y === y)) R.push({ k, y, m }); };
  const u = t.replace(/^L(?:OT)?[\s.:-]*(?=\d)/, ""), L = u !== t; let x;
  // Une date avec ses séparateurs : 06.04.18 ; un jour de l'année : 26/197.
  if (x = /^(\d{1,2})[./ -](\d{1,2})[./ -](20\d\d|\d\d)\b/.exec(u)) { const a = de(x[3].slice(-2)); if (jour(x[1]) && mois(x[2])) dit("jma", a, 1); if (x[3].length === 2 && mois(x[2]) && jour(x[3])) dit("amj", de(x[1]), 1); return R; }
  if (x = /^(\d\d)[/ .-](\d{3})\b/.exec(u)) { if (jourAn(+x[2], de(x[1]))) dit("aj", de(x[1]), 1); return R; }
  if (x = /^(\d{3})[/ .-](\d\d)$/.exec(u)) { if (jourAn(+x[1], de(x[2]))) dit("ja", de(x[2]), 1); return R; }
  if (x = /^(?:\d{1,3}[./ -])?(20\d\d)$/.exec(u)) { if (L || u.length > 4) dit("an", +x[1]); return R; } // L2025, L03.2021
  if (x = /^(\d\d)[./ -](\d\d)$/.exec(u)) { if (mois(x[1]) && +x[2] > 12) dit("fin", de(x[2])); return R; } // 08-21, mais pas 08-11, qui peut être un jour et un mois
  // Des chiffres collés, après un « L ». Deux lectures possibles : les deux sont gardées, et l'appli se taira.
  if (L && (x = /^(\d{4})(?:[A-Z]{1,3})?$/.exec(u))) {
    if (+u.slice(2, 4) > 12) dit("fin", de(u.slice(2, 4)));
    for (const d of [an - an % 10, an - an % 10 - 10]) if (jourAn(+u.slice(1, 4), d + +u[0])) dit("uj", d + +u[0], 1); return R;
  }
  if (L && /^\d{5}$/.test(u)) { if (jourAn(+u.slice(2), de(u.slice(0, 2)))) dit("aj", de(u.slice(0, 2)), 1); if (jourAn(+u.slice(0, 3), de(u.slice(3)))) dit("ja", de(u.slice(3)), 1); return R; }
  if (L && /^\d{6}$/.test(u)) { const [a, b, c] = u.match(/../g); if (jour(a) && mois(b)) dit("jma", de(c), 1); if (mois(b) && jour(c)) dit("amj", de(a), 1); return R; }
  // Des initiales puis l'année : AN19, LGN22. Pas RN01, qui est plutôt un numéro d'ordre. Puis SCH0724, mois et année ; DUS1710 peut aussi être un 17 octobre, donc rien.
  if (x = /^(?:L[ .:-]+)?[A-Z]{2,5}[ .-]?(\d\d)$/.exec(t)) { if (+x[1] >= 10) dit("ini", de(x[1])); return R; }
  if (x = /^(?:L[ .:-]+)?[A-Z]{2,5}[ .-]?(\d\d)(\d\d)$/.exec(t)) { if (mois(x[1]) && +x[2] > 12) dit("inim", de(x[2])); return R; }
  return R;
}
const nom = w => cle((w.vg?.nom || "").normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
/** Une lecture s'accorde-t-elle avec le millésime écrit ? Une mise en bouteille vient entre la récolte et quatre ans après. */
const juste = (r, y) => r.m ? r.y >= y && r.y <= y + 4 : r.y === y;
/** Ce que les lots du même producteur ont déjà montré, sur ses vins dont l'année est connue : règles vérifiées et règles démenties. */
export function habitudes(w, vins, an) {
  const n = nom(w), oui = new Set(), non = new Set(); if (n.length < 4) return { oui, non };
  for (const v of vins) if (v.id !== w.id && !v.del && v.y && nom(v) === n) for (const l of v.nl || []) for (const r of lectures(l, an)) (juste(r, v.y) ? oui : non).add(r.k);
  for (const k of non) oui.delete(k); return { oui, non };
}
/** Année possible d'un vin dont l'année manque : { y, m, lot, chez }, sinon null. Au moindre doute entre deux années, rien.
    m : 1 si le lot est une date de mise en bouteille, donc pas un millésime. chez : le même producteur a déjà fait ainsi.
    max : récolte au plus tard, si un indice la donne. Un vin déclaré sans millésime n'en attend pas. */
export function anneePossible(w, vins = [], max = 0, an = new Date().getFullYear()) {
  if (!w || w.y || w.tz || w.zb || !w.nl?.length) return null;
  const { oui, non } = habitudes(w, vins, an), V = w.nl.map(lot => { let L = lectures(lot, an).filter(r => !non.has(r.k)); if (L.some(r => oui.has(r.k))) L = L.filter(r => oui.has(r.k)); return L.map(r => ({ ...r, lot })); }).filter(L => L.length);
  if (!V.length || V.some(L => new Set(L.map(r => r.y + ":" + r.m)).size > 1)) return null;
  const R = V.map(L => L[0]); if (R.some(r => r.y !== R[0].y || r.m !== R[0].m)) return null;
  const r = R[0]; return !r.m && max && r.y > max ? null : { y: r.y, m: r.m, lot: r.lot, chez: oui.has(r.k) ? 1 : 0 };
}
