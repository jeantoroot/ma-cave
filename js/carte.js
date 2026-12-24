// Une fiche de vin à partager, comme une carte. Elle ne contient que les champs choisis ici : jamais de prix, de rangement ni de clé.
import { approx } from "./donnees.js";
import { COUL, bouteille } from "./dessin.js";

const txt = (v, n) => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "", an = v => Number.isInteger(v) && v > 1700 && v < 2200 ? v : 0;
/** Ne garde que les champs connus, à la bonne taille. Sert à l'envoi et à la lecture d'un lien reçu. */
export function nettoyer(d) {
  const f = an(d.f), t = an(d.t);
  const G = Array.isArray(d.g) && d.g.length === 2 && d.g.every(x => Number.isInteger(x) && x >= 0 && x <= 80) && d.g[1] >= d.g[0] && d.g[1] ? { g: d.g } : {};
  return { ...G, n: txt(d.n, 160), y: an(d.y), c: Object.hasOwn(COUL, d.c) ? d.c : "", r: txt(d.r, 80), cep: txt(d.cep, 120), srv: txt(d.srv, 30), f: f && t >= f ? f : 0, t: f && t >= f ? t : 0, est: d.est ? 1 : 0, acc: (Array.isArray(d.acc) ? d.acc : []).map(x => txt(x, 60)).filter(Boolean).slice(0, 3), m: txt(d.m, 240), e: [1, 2, 3, 4, 5].includes(d.e) ? d.e : 0 };
}
export const depuis = (w, plats, m, e) => nettoyer({ n: w.n, y: w.y, c: w.c, r: w.tk?.app || w.r, cep: w.tk?.cep && w.te ? w.tk.cep + " (estimation)" : w.tk?.cep, srv: w.tk?.srv, ...(approx(w) ? { g: w.tw } : { f: w.f, t: w.t }), est: !["moi", "dos", "web"].includes(w.fe), acc: plats, m, e });
/** Les informations sont dans le lien lui-même, après le # : elles ne passent par aucun serveur. */
export function coder(d) {
  const court = Object.fromEntries(Object.entries(nettoyer(d)).filter(([, v]) => Array.isArray(v) ? v.length : v));
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(court)))).replace(/\+/g, ".").replace(/\//g, "_").replace(/=+$/, "");
}
export function decoder(s) {
  try { const d = nettoyer(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\./g, "+").replace(/_/g, "/")), c => c.charCodeAt())))); return d.n ? d : null; } catch { return null; }
}
export const infos = d => [d.y || "Sans millésime", COUL[d.c][0], d.r].filter((x, i) => x && (i !== 1 || d.c)).join(", ");
export const periode = d => d.g ? `À boire ${d.g[0] ? `entre ${d.g[0]} et ${d.g[1]} ans` : `dans ${d.g[1] > 1 ? `les ${d.g[1]} ans` : "l'année"}`} après l'achat` : d.t ? `À boire ${d.est ? "plutôt " : ""}de ${d.f} à ${d.t}` : "";

let police;
const enDonnees = async u => { const b = await (await fetch(u)).blob(); return new Promise((ok, non) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = non; r.readAsDataURL(b); }); };

/** Dessine la carte en image. photo : l'étiquette photographiée par l'utilisateur, ou rien. */
export async function dessinerCarte(d, photo) {
  police ??= await enDonnees("polices/gabarito.woff2").catch(() => "");
  await Promise.all(["700 60px Gabarito", "500 36px Figtree", "600 36px Figtree"].map(f => document.fonts.load(f))).catch(() => { });
  const L = 1080, H = 1350, k = document.createElement("canvas"); k.width = L; k.height = H; const g = k.getContext("2d");
  const fond = g.createLinearGradient(0, 0, L, H); fond.addColorStop(0, "#6b1540"); fond.addColorStop(1, "#430a25"); g.fillStyle = fond; g.fillRect(0, 0, L, H);
  const defs = document.querySelector("#cyl")?.outerHTML || "";
  const svg = bouteille({ id: "carte", n: d.n, y: d.y, c: d.c, r: d.r, ...photo }, 0).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg" width="780" height="2398"').replace("<defs>", `<defs>${defs}<style>@font-face{font-family:Gabarito;font-weight:400 900;src:url(${police})}</style>`);
  const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await im.decode();
  g.drawImage(im, 0, 0, 780, 2398, 70, 150, 341, 1050);
  const x = 470, large = L - x - 70; let y = 0, trace = false;
  const lignes = (t, font, max, l = large) => { g.font = font; const R = [""]; for (const m of t.split(" ")) { const e = (R.at(-1) + " " + m).trim(); if (R.at(-1) && g.measureText(e).width > l) R.push(m); else R[R.length - 1] = e; } if (R.length > max) { R.length = max; R[max - 1] = R[max - 1].replace(/.{0,2}$/, "…"); } return R; };
  const ecrire = (t, taille, poids, coul, max, apres) => { const f = `${poids} ${taille}px ${poids === 700 ? "Gabarito" : "Figtree"}, sans-serif`; for (const l of lignes(t, f, max)) { g.font = f; g.fillStyle = coul; y += taille * 1.18; if (trace) g.fillText(l, x, y, large); } y += apres; };
  // Deux passages : le premier mesure, le second dessine le texte centré à côté de la bouteille.
  const texte = bas => {
    const petit = d.n.length > 60; ecrire(d.n, petit ? 52 : 64, 700, "#fff", 6, 18); ecrire(infos(d), 38, 500, "#f6d3e0", 2, 26);
    if (d.e) { g.fillStyle = "#dcea5a"; const s = new Path2D("M12 2.5l2.9 6.2 6.7.8-5 4.6 1.4 6.7-6-3.4-6 3.4 1.4-6.7-5-4.6 6.7-.8z"); for (let i = 0; i < 5; i++) { g.save(); g.translate(x - 5 + i * 62, y); g.scale(2.4, 2.4); g.globalAlpha = i < d.e ? 1 : .25; if (trace) g.fill(s); g.restore(); } y += 88; }
    if (d.m) { ecrire(`« ${d.m} »`, 38, 600, "#dcea5a", 6, 26); }
    if (d.t || d.g) ecrire(periode(d), 36, 600, "#fff", 2, 22);
    if (d.acc.length && y < bas - 120) { ecrire("Avec quoi ?", 36, 700, "#fff", 1, 0); for (const a of d.acc) if (y < bas) ecrire(a, 34, 500, "#f6d3e0", 2, 4); }
  };
  texte(980); const haut = Math.max(120, 150 + (1050 - y) / 2 - 20); trace = true; y = haut; texte(haut + 980);
  g.fillStyle = "#ffffff26"; g.fillRect(70, 1238, L - 140, 2); g.font = "500 30px Figtree, sans-serif"; g.fillStyle = "#f0c4d5"; g.fillText("Ma cave", 70, 1296); g.textAlign = "right"; g.fillText("À consommer avec modération", L - 70, 1296);
  return new Promise((ok, non) => k.toBlob(b => b ? ok(b) : non(new Error("image")), "image/jpeg", .9));
}
