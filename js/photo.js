// Étiquettes : détourage et lumière, calculées sur l'appareil. Rien n'est inventé, chaque pixel vient de la photo.
const image = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
const toile = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ecart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), entre = (x, a, b) => Math.max(a, Math.min(b, x));

/** Contour [haut gauche, haut milieu, haut droite, bas droite, bas milieu, bas gauche] plausible pour une étiquette ? */
export function contourValable(P, w, h) {
  if (!P || P.length !== 6 || P.some(p => p.some(v => !Number.isFinite(v)) || p[0] < -2 || p[1] < -2 || p[0] > w + 2 || p[1] > h + 2)) return false;
  const [hg, hm, hd, bd, bm, bg] = P, S = [hg, hd, bd, bg], cotes = S.map((p, i) => ecart(p, S[(i + 1) % 4]));
  if (Math.min(...cotes) < Math.min(w, h) * .07 || cotes[0] / cotes[2] > 1.8 || cotes[2] / cotes[0] > 1.8 || cotes[1] / cotes[3] > 1.8 || cotes[3] / cotes[1] > 1.8) return false;
  if (S.some((p, i) => { const a = S[(i + 1) % 4], b = S[(i + 2) % 4]; return (a[0] - p[0]) * (b[1] - a[1]) - (a[1] - p[1]) * (b[0] - a[0]) <= 0; })) return false;
  // Le milieu doit rester près du milieu, avec une courbure crédible.
  const haut = Math.max(cotes[1], cotes[3]);
  return [[hg, hm, hd], [bg, bm, bd]].every(([a, m, b]) => { const d = ecart(a, b), x = b[0] - a[0], y = b[1] - a[1], t = ((m[0] - a[0]) * x + (m[1] - a[1]) * y) / d / d, e = Math.abs((m[0] - a[0]) * y - (m[1] - a[1]) * x) / d; return t > .3 && t < .7 && e < haut * .3; });
}

/** Dernier recours quand le contour n'est pas crédible : le rectangle droit qui l'entoure. Rien s'il est minuscule ou incomplet. */
export function enveloppe(P, w, h) {
  if (!P || P.length !== 6 || P.some(p => p.some(v => !Number.isFinite(v)))) return null; const X = P.map(p => entre(p[0], 0, w)), Y = P.map(p => entre(p[1], 0, h)), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), m = (a + b) / 2;
  const R = [[a, c], [m, c], [b, c], [b, d], [m, d], [a, d]]; return b - a >= w * .12 && d - c >= h * .08 && contourValable(R, w, h) ? R : null;
}

const pli = (p, m, q) => [2 * m[0] - (p[0] + q[0]) / 2, 2 * m[1] - (p[1] + q[1]) / 2], sur = (a, m, b, t) => { const c = pli(a, m, b), u = 1 - t; return [0, 1].map(k => u * u * a[k] + 2 * u * t * c[k] + t * t * b[k]); };

/** Meilleure courbe de degré n (1 ou 2) à travers des points [t, écart, force], sans se laisser tirer par les points faux. Rien si trop peu s'accordent. */
function ajuster(L, n, tol) {
  const val = (c, t) => c.reduce((s, x, k) => s + x * t ** k, 0), N = L.length; let R = null, force = 0;
  const essai = c => { const I = L.filter(p => Math.abs(val(c, p[0]) - p[1]) < tol), f = I.reduce((s, p) => s + p[2], 0); if (f > force) { force = f; R = { c, I }; } };
  const par = Q => { // interpolation de Lagrange, en coefficients
    const c = Array(n + 1).fill(0); Q.forEach((q, i) => { let P = [1], d = 1; Q.forEach((r, j) => { if (j === i) return; P = [...P, 0].map((_, k) => (P[k - 1] ?? 0) - r[0] * (P[k] ?? 0)); d *= q[0] - r[0]; }); P.forEach((x, k) => c[k] += x * q[1] / d); }); return c; };
  for (let a = 0; a < N; a++) for (let b = a + 3; b < N; b += 2) if (n === 1) essai(par([L[a], L[b]])); else for (let c = b + 3; c < N; c += 2) essai(par([L[a], L[b], L[c]]));
  if (!R || R.I.length < N * .5) return null;
  // Moindres carrés sur les points d'accord.
  const M = Array.from({ length: n + 1 }, (_, i) => [...Array.from({ length: n + 1 }, (_, j) => R.I.reduce((s, p) => s + p[0] ** (i + j), 0)), R.I.reduce((s, p) => s + p[1] * p[0] ** i, 0)]);
  for (let i = 0; i <= n; i++) { if (Math.abs(M[i][i]) < 1e-9) return null; for (let r = 0; r <= n; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let k = i; k <= n + 1; k++) M[r][k] -= f * M[i][k]; } }
  const c = M.map((r, i) => r[n + 1] / r[i]); return t => val(c, t);
}

/** Le contour vu par l'IA est juste à quelques pour cent près. On cherche tout près le vrai bord du papier, côté par côté : là où la couleur change d'un coup, le long d'une ligne régulière. Un côté sans bord net reste où il était. */
export function affiner(D, P) {
  const { data: d, width: w, height: h } = D, [hg, hm, hd, bd, bm, bg] = P, ht = (ecart(hg, bg) + ecart(hd, bd)) / 2, lg = (ecart(hg, hd) + ecart(bg, bd)) / 2, N = 28;
  const vers = (a, b) => { const l = ecart(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, e = Math.max(2, Math.round(Math.min(ht, lg) * .012));
  const cote = (point, dir, porte, n) => {
    const V = [[], []]; for (let i = 0; i < N; i++) { // V : papier plus clair, ou plus foncé, que ce qui l'entoure. Un même bord garde le même sens.
      const t = (i + .5) / N, p = point(t), [dx, dy] = dir(t), S = []; // couleurs le long de la perpendiculaire, de l'extérieur vers l'intérieur
      for (let o = -porte - e; o <= porte + e; o++) { const x = Math.round(p[0] + dx * o), y = Math.round(p[1] + dy * o), q = (entre(y, 0, h - 1) * w + entre(x, 0, w - 1)) * 4; S.push([d[q], d[q + 1], d[q + 2]]); }
      const mieux = [0, 0], ou = [0, 0]; for (let k = e; k < S.length - e; k++) { let f = 0, z = 0; for (let c = 0; c < 3; c++) { let a = 0, b = 0; for (let j = 1; j <= e; j++) { a += S[k - j][c]; b += S[k + j - 1][c]; } f += Math.abs(a - b) / e; z += b - a; } const o = k - e - porte; f *= Math.exp(-((o / porte) ** 2) * .6); const n = z > 0 ? 0 : 1; if (f > mieux[n]) { mieux[n] = f; ou[n] = o; } }
      for (const n of [0, 1]) if (mieux[n] > 24) V[n].push([t, ou[n], mieux[n]]);
    } const total = L => L.reduce((s, p) => s + p[2], 0), L = total(V[0]) >= total(V[1]) ? V[0] : V[1]; return L.length < N * .5 ? null : ajuster(L, n, Math.max(1.5, porte * .14));
  };
  const pv = Math.max(6, Math.round(ht * .06)), ph = Math.max(6, Math.round(lg * .06)), G = vers(hg, bg), R = vers(hd, bd), mel = (A, B, t) => [A[0] * (1 - t) + B[0] * t, A[1] * (1 - t) + B[1] * t], X1 = vers(hg, hd), X2 = vers(bg, bd), non = v => v.map(x => -x), nul = () => 0;
  const H = cote(t => sur(hg, hm, hd, t), t => mel(G, R, t), pv, 2) || nul, B = cote(t => sur(bg, bm, bd, t), t => non(mel(G, R, t)), pv, 2) || nul, g = cote(t => mel(hg, bg, t), t => mel(X1, X2, t), ph, 1) || nul, r = cote(t => mel(hd, bd, t), t => non(mel(X1, X2, t)), ph, 1) || nul;
  // Nouveaux coins : là où les bords retrouvés se croisent.
  const haut = t => { const p = sur(hg, hm, hd, t), v = mel(G, R, t); return [p[0] + v[0] * H(t), p[1] + v[1] * H(t)]; }, bas = t => { const p = sur(bg, bm, bd, t), v = mel(G, R, t); return [p[0] - v[0] * B(t), p[1] - v[1] * B(t)]; };
  const a0 = g(0) / ecart(hg, hd), a1 = 1 - r(0) / ecart(hg, hd), b0 = g(1) / ecart(bg, bd), b1 = 1 - r(1) / ecart(bg, bd), Q = [haut(a0), haut((a0 + a1) / 2), haut(a1), bas(b1), bas((b0 + b1) / 2), bas(b0)];
  return contourValable(Q, w, h) ? Q : P;
}

/** Assez nette pour l'écran d'un téléphone, assez légère pour un fichier renvoyé à chaque modification : 45 Ko environ. */
const alleger = c => { let u = ""; for (const q of [.85, .75, .65, .55, .45]) { u = c.toDataURL("image/webp", q); if (!u.startsWith("data:image/webp")) u = c.toDataURL("image/jpeg", q); if (u.length < 6.2e4) break; } return u; };
/** Redresse l'étiquette : ses bords deviennent droits, comme sur une bouteille vue bien en face. La perspective est corrigée aussi.
    ajuste : chercher les vrais bords autour du contour reçu. lumiere : atténuer les ombres. */
export async function redresser(src, P, max = 800, { ajuste = true, lumiere = true } = {}) {
  const i = await image(src), lg = Math.max(ecart(P[0], P[2]), ecart(P[5], P[3])), ht = Math.max(ecart(P[0], P[5]), ecart(P[2], P[3])), k = Math.min(1.5, max / Math.max(lg, ht)), X = P.map(p => p[0]), Y = P.map(p => p[1]), m = Math.max(lg, ht) * .1;
  const x0 = Math.max(0, Math.min(...X) - m), y0 = Math.max(0, Math.min(...Y) - m), x1 = Math.min(i.width, Math.max(...X) + m), y1 = Math.min(i.height, Math.max(...Y) + m);
  const s = toile(Math.ceil((x1 - x0) * k), Math.ceil((y1 - y0) * k)), gs = s.getContext("2d", { willReadFrequently: true }); gs.imageSmoothingQuality = "high"; gs.drawImage(i, x0, y0, x1 - x0, y1 - y0, 0, 0, s.width, s.height);
  const S = gs.getImageData(0, 0, s.width, s.height); let Q = P.map(([x, y]) => [(x - x0) * k, (y - y0) * k]); if (ajuste) Q = affiner(S, affiner(S, Q));
  const [hg, hm, hd, bd, bm, bg] = Q, hG = ecart(hg, bg), hD = ecart(hd, bd), lH = ecart(hg, hd), lB = ecart(bg, bd), W = Math.max(8, Math.round((lH + lB) / 2)), H = Math.max(8, Math.round((hG + hD) / 2)), c = toile(W, H), gc = c.getContext("2d", { alpha: false }), O = gc.createImageData(W, H), a = S.data, b = O.data, w = S.width;
  for (let x = 0; x < W; x++) {
    const u = .003 + (x + .5) / W * .994, t = u * hG / ((1 - u) * hD + u * hG), A = sur(hg, hm, hd, t), B = sur(bg, bm, bd, t); // le côté le plus haut est le plus proche : ses points sont plus écartés
    for (let y = 0; y < H; y++) {
      const v = .004 + (y + .5) / H * .992, r = v * lH / ((1 - v) * lB + v * lH), px = entre(A[0] + (B[0] - A[0]) * r - .5, 0, w - 1.001), py = entre(A[1] + (B[1] - A[1]) * r - .5, 0, S.height - 1.001), ix = px | 0, iy = py | 0, fx = px - ix, fy = py - iy, q = (iy * w + ix) * 4, o = (y * W + x) * 4;
      for (let j = 0; j < 3; j++) b[o + j] = (a[q + j] * (1 - fx) + a[q + 4 + j] * fx) * (1 - fy) + (a[q + w * 4 + j] * (1 - fx) + a[q + w * 4 + 4 + j] * fx) * fy; b[o + 3] = 255;
    }
  }
  if (lumiere) eclairer(O); gc.putImageData(O, 0, 0); return alleger(c);
}

/** Une image WebP avec de la transparence ? C'est ainsi que les étiquettes bombées ont été gardées jusqu'à la 0.25. */
export function detouree(u) { if (!u?.startsWith("data:image/webp;base64,")) return false; const o = atob(u.slice(23, 63)); return o.slice(12, 16) === "VP8X" && !!(o.charCodeAt(20) & 16); }
/** Redresse une étiquette déjà détourée, d'après la forme de sa découpe. Rien si cette forme n'est pas nette. */
export async function redresserAncienne(src) {
  const i = await image(src), w = i.width, h = i.height, c = toile(w, h), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, w, h).data, plein = (x, y) => d[(y * w + x) * 4 + 3] > 200;
  const coin = f => { let m = Infinity, r = null; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (plein(x, y) && f(x, y) < m) { m = f(x, y); r = [x, y]; } return r; }; let aire = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) aire += plein(x, y);
  const hg = coin((x, y) => x + y), hd = coin((x, y) => y - x), bd = coin((x, y) => -x - y), bg = coin((x, y) => x - y); if (!hg || aire > w * h * .995) return "";
  const col = (a, b, sens) => { const x = Math.round((a[0] + b[0]) / 2); let y = sens > 0 ? 0 : h - 1; while (y >= 0 && y < h && !plein(x, y)) y += sens; return [x, y]; }, hm = col(hg, hd, 1), bm = col(bg, bd, -1), P = [[hg[0] + 1, hg[1] + 1], [hm[0], hm[1] + 1], [hd[0], hd[1] + 1], bd, bm, [bg[0] + 1, bg[1]]];
  if (!contourValable(P, w, h)) return "";
  // L'aire de la découpe doit être celle d'une étiquette ainsi bordée, sinon elle a une autre forme et on n'y touche pas.
  const T = [...Array(21)].map((_, n) => sur(P[0], P[1], P[2], n / 20)).concat([...Array(21)].map((_, n) => sur(P[3], P[4], P[5], n / 20))), s = Math.abs(T.reduce((s, p, n) => { const q = T[(n + 1) % T.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  return Math.abs(s / aire - 1) < .06 ? redresser(src, P, Math.max(w, h), { ajuste: false, lumiere: false }) : "";
}

/** Éclairage de la photo, en logarithme, sur une grille de N sur N. Une ombre change doucement d'une case à l'autre, un dessin change d'un coup :
    on ne garde que les variations douces, puis on reconstruit la lumière qui les explique. Un aplat sombre voulu par l'étiquette reste donc sombre. */
function lumiereDe(d, w, h, N, lum) {
  const L = new Float32Array(N * N), H = new Uint16Array(128); let avant = 0;
  for (let c = 0; c < N * N; c++) {
    const cx = c % N, cy = c / N | 0, x0 = cx * w / N | 0, x1 = Math.max(x0 + 1, (cx + 1) * w / N | 0), y0 = cy * h / N | 0, y1 = Math.max(y0 + 1, (cy + 1) * h / N | 0); H.fill(0); let n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = (y * w + x) * 4; if (d[p + 3] > 200) { H[lum(p) >> 1]++; n++; } }
    let r = n * .8, q = 0; while (q < 127 && (r -= H[q]) > 0) q++; avant = L[c] = n ? Math.log(q * 2 + 6) : avant; // le papier, pas l'encre
  }
  const doux = (a, b) => { const g = L[b] - L[a]; return Math.abs(g) < .13 ? g : 0; }, I = new Float32Array(N * N);
  for (let t = 0; t < 220; t++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = y * N + x; let s = 0, n = 0; if (x) { s += I[c - 1] + doux(c - 1, c); n++; } if (x < N - 1) { s += I[c + 1] - doux(c, c + 1); n++; } if (y) { s += I[c - N] + doux(c - N, c); n++; } if (y < N - 1) { s += I[c + N] - doux(c, c + N); n++; }
    I[c] += 1.85 * (s / n - I[c]);
  }
  return I;
}
/** Ombres débouchées, teinte de l'éclairage adoucie, contraste un peu étalé. Léger exprès : rien n'est brûlé, une étiquette sombre reste sombre. */
export function eclairer(D) {
  const { data: d, width: w, height: h } = D, N = 40, lum = p => .3 * d[p] + .59 * d[p + 1] + .11 * d[p + 2], rang = (a, q) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] ?? 0;
  const I = lumiereDe(d, w, h, N, lum), fort = rang([...I], .9), gain = [...I].map(v => Math.exp(entre((fort - v) * .8, 0, .95)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = entre((x + .5) / w * N - .5, 0, N - 1.001), gy = entre((y + .5) / h * N - .5, 0, N - 1.001), i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, n = j * N + i, p = (y * w + x) * 4;
    let f = (gain[n] * (1 - u) + gain[n + 1] * u) * (1 - v) + (gain[n + N] * (1 - u) + gain[n + N + 1] * u) * v; f = Math.min(f, 250 / Math.max(1, d[p], d[p + 1], d[p + 2])); if (f > 1) { d[p] *= f; d[p + 1] *= f; d[p + 2] *= f; }
  }
  const T = [[], [], []], Y = []; for (let p = 0; p < d.length; p += 4 * 7) { if (d[p + 3] < 200) continue; Y.push(lum(p)); for (let j = 0; j < 3; j++) T[j].push(d[p + j]); }
  const bas = rang(Y, .01), haut = Math.min(255, Math.max(bas + 60, rang(Y, .97))), clair = rang(Y, .5) > haut * .55, blanc = T.map(t => Math.max(1, rang(t, .9))), m = Math.max(...blanc);
  const teinte = blanc.map(b => clair ? entre((m / b) ** .5, 1, 1.25) : 1), B = Math.min(bas, 30), k = entre(236 / (haut - B), 1, clair ? 1.5 : 1.15);
  for (let p = 0; p < d.length; p += 4) for (let j = 0; j < 3; j++) { const v = (d[p + j] * teinte[j] - B) * k; d[p + j] = v > 225 ? 225 + 30 * (1 - Math.exp((225 - v) / 30)) : v; }
}
