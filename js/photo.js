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

/** Découpe l'étiquette le long de ses bords, remise d'aplomb si la photo penche. Son arrondi est gardé. */
export async function detourer(src, P, max = 520) {
  const i = await image(src), [hg, hm, hd, bd, bm, bg] = P, a = Math.atan2(hd[1] - hg[1] + bd[1] - bg[1], hd[0] - hg[0] + bd[0] - bg[0]), co = Math.cos(-a), si = Math.sin(-a);
  const Q = P.map(([x, y]) => [x * co - y * si, x * si + y * co]), x0 = Math.min(...Q.map(p => p[0])), y0 = Math.min(...Q.map(p => p[1])), L = Math.max(...Q.map(p => p[0])) - x0, H = Math.max(...Q.map(p => p[1])) - y0, k = Math.min(1.5, max / Math.max(L, H));
  const c = toile(Math.round(L * k), Math.round(H * k)), g = c.getContext("2d", { willReadFrequently: true }), T = Q.map(([x, y]) => [(x - x0) * k, (y - y0) * k]), pli = (p, m, q) => [2 * m[0] - (p[0] + q[0]) / 2, 2 * m[1] - (p[1] + q[1]) / 2];
  g.beginPath(); g.moveTo(...T[0]); g.quadraticCurveTo(...pli(T[0], T[1], T[2]), ...T[2]); g.lineTo(...T[3]); g.quadraticCurveTo(...pli(T[3], T[4], T[5]), ...T[5]); g.closePath(); g.clip();
  g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); g.rotate(-a); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0);
  const D = g.getImageData(0, 0, c.width, c.height); eclairer(D); g.reset(); g.putImageData(D, 0, 0);
  const u = c.toDataURL("image/webp", .85); if (u.startsWith("data:image/webp")) return u;
  g.globalCompositeOperation = "destination-over"; g.fillStyle = "#26382b"; g.fillRect(0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .82);
}

/** Ombres atténuées, teinte de l'éclairage adoucie, contraste étalé. */
export function eclairer(D) {
  const { data: d, width: w, height: h } = D, N = 7, lum = p => .3 * d[p] + .59 * d[p + 1] + .11 * d[p + 2];
  const rang = (a, q) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] ?? 0;
  // Clarté du papier, zone par zone.
  const Z = Array.from({ length: N * N }, (_, n) => { const a = [], cx = n % N, cy = n / N | 0; for (let y = Math.floor(cy * h / N); y < (cy + 1) * h / N; y += 2) for (let x = Math.floor(cx * w / N); x < (cx + 1) * w / N; x += 2) { const p = (Math.min(y, h - 1) * w + Math.min(x, w - 1)) * 4; if (d[p + 3] > 200) a.push(lum(p)); } return a.length > 8 ? rang(a, .8) : 0; });
  const vues = Z.filter(Boolean), fort = Math.max(1, rang([...vues], .92)), clair = rang([...vues], .4) > fort * .5; // sinon l'étiquette est sombre : on n'éclaircit pas ses aplats
  const gain = Z.map(z => clair ? z < fort * .4 ? 1 : entre((fort / z) ** .75, 1, 1.7) : 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = entre((x + .5) / w * N - .5, 0, N - 1.001), gy = entre((y + .5) / h * N - .5, 0, N - 1.001), i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, n = j * N + i, p = (y * w + x) * 4;
    const f = (gain[n] * (1 - u) + gain[n + 1] * u) * (1 - v) + (gain[n + N] * (1 - u) + gain[n + N + 1] * u) * v;
    d[p] = d[p] * f; d[p + 1] = d[p + 1] * f; d[p + 2] = d[p + 2] * f;
  }
  const T = [[], [], []], Y = []; for (let p = 0; p < d.length; p += 4 * 7) { if (d[p + 3] < 200) continue; Y.push(lum(p)); for (let j = 0; j < 3; j++) T[j].push(d[p + j]); }
  const bas = rang(Y, .01), haut = Math.max(bas + 60, rang(Y, .97)), blanc = T.map(t => Math.max(1, rang(t, .9))), m = Math.max(...blanc);
  const teinte = blanc.map(b => clair ? entre((m / b) ** .6, 1, 1.35) : 1), B = Math.min(bas, 40), k = Math.min(clair ? 1.6 : 1.2, 240 / (haut - B));
  for (let p = 0; p < d.length; p += 4) for (let j = 0; j < 3; j++) d[p + j] = (d[p + j] * teinte[j] - B) * k;
}
