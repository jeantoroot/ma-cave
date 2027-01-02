// QR code d'une étiquette : lu sur l'appareil. Il donne seulement une adresse ; ce que dit la page est vérifié ailleurs.
let natif; // le lecteur du navigateur, s'il sait lire les QR codes
async function lecteurNatif() { if (natif !== undefined) return natif; try { natif = (await BarcodeDetector.getSupportedFormats()).includes("qr_code") ? new BarcodeDetector({ formats: ["qr_code"] }) : null; } catch { natif = null; } return natif; }
const image = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };

// Réseaux sociaux, magasins d'applis, consignes de tri : rien sur le vin.
const SANS_INTERET = /(^|\.)(facebook|instagram|tiktok|youtube|youtu|twitter|x|linkedin|pinterest|whatsapp|wa|snapchat|spotify|play\.google|apps\.apple|itunes\.apple|maps\.google|triman|quefairedemesdechets(\.ademe)?|consignesdetri|citeo|wine-in-moderation|wineinmoderation|info-alcool)\.[a-z.]{2,8}$/;
/** L'adresse utile d'un QR code, en https. Vide pour tout le reste : texte, wifi, carte de visite, réseau social. */
export function adresseQr(texte) {
  let s = String(texte || "").trim(); if (/^www\./i.test(s)) s = "https://" + s;
  try { const u = new URL(s); if (!/^https?:$/.test(u.protocol) || u.username || u.port || !/\.[a-z]{2,}$/i.test(u.hostname) || SANS_INTERET.test(u.hostname.toLowerCase().replace(/^www\./, ""))) return ""; u.protocol = "https:"; return u.href.length < 1000 ? u.href : ""; } catch { return ""; }
}
/** Premier QR code utile parmi des photos { src, g? }. */
export async function lireQr(photos) {
  const d = await lecteurNatif();
  for (const p of photos) {
    if (d) try { for (const c of await d.detect(await image(p.g?.src || p.src))) { const u = adresseQr(c.rawValue); if (u) return u; } } catch { }
    try {
      if (!globalThis.jsQR) await import("./jsqr.js"); const i = await image(p.g?.src || p.src), k = Math.min(1, 1300 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height);
      const u = adresseQr(globalThis.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data); if (u) return u;
    } catch { }
  }
  return "";
}
