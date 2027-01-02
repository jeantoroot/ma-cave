// Habillages de saison : une décoration posée sur l'appli, choisie selon la date. Ajouter une saison = une entrée ici et ses dessins.
const jj = d => (d.getMonth() + 1) * 100 + d.getDate();
const SAISONS = {
  // Du 1er au 26 décembre.
  noel: { nom: "Noël", quand: d => jj(d) >= 1201 && jj(d) <= 1226, dessin: noel },
  // Du 27 décembre au 15 janvier.
  nouvelan: { nom: "le Nouvel An", quand: d => jj(d) >= 1227 || jj(d) <= 115, dessin: nouvelAn }
  // À venir : été, automne (foires aux vins).
};
export const saison = (d = new Date()) => Object.keys(SAISONS).find(k => SAISONS[k].quand(d)) || "";
export const nomSaison = k => SAISONS[k]?.nom || "";

function noel() {
  const C = ["#dcea5a", "#ff8a65", "#f3a9c6", "#8fd3ff"], n = 11, pas = 400 / n;
  const fil = Array.from({ length: n }, (_, i) => `Q${(i + .5) * pas} 17 ${(i + 1) * pas} 3`).join("");
  const lampes = Array.from({ length: n }, (_, i) => `<g class="lampe" style="animation-delay:${-(i % 4) * .7}s"><path d="M${(i + .5) * pas - 2} 9h4v4h-4z" fill="#2a0a18"/><ellipse cx="${(i + .5) * pas}" cy="18" rx="3.6" ry="5.4" fill="${C[i % 4]}"/></g>`).join("");
  const flocons = Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37 + 5) % 100}%;--t:${9 + i * 5 % 8}s;--d:${-(i * 2.3 % 14)}s;--s:${3 + i % 3 * 2}px;--x:${(i % 2 ? 1 : -1) * (8 + i % 4 * 6)}px"></i>`).join("");
  const fils = `<svg viewBox="0 0 400 26" preserveAspectRatio="xMidYMin slice"><path d="M0 3${fil}" fill="none" stroke="#1c0912" stroke-width="1.6"/>${lampes}</svg>`;
  // Un seul brin sur téléphone, plusieurs côte à côte sur grand écran.
  return `<div class="guirlande">${fils.repeat(6)}</div><div class="neige">${flocons}</div>`;
}

/** L'année fêtée : la suivante tant qu'on est en décembre. */
export const anneeFetee = (d = new Date()) => d.getFullYear() + (d.getMonth() === 11 ? 1 : 0);

// Les feux partent à l’ouverture, deux fois, puis laissent la lecture tranquille.
function nouvelAn() {
  // Ni brun doré ni vert verger : ce sont les couleurs des bières et des autres boissons.
  const C = ["#f3a9c6", "#fff3e2", "#dcea5a", "#fff3e2"], n = 16, pas = 400 / n, an = [...String(anneeFetee())], debut = (n - an.length) / 2;
  const y = x => 3 + 5 * Math.sin(Math.PI * x / 400), fil = `M0 3Q200 13 400 3`;
  const fanions = avecAn => Array.from({ length: n }, (_, i) => {
    const x = (i + .5) * pas, h = y(x), c = avecAn ? an[i - debut] : "";
    return c ? `<path d="M${x - 9.5} ${h}h19v17l-9.5 -3.5l-9.5 3.5z" fill="${C[i % 4]}"/><text x="${x}" y="${h + 11.6}" text-anchor="middle" font-family="Gabarito,sans-serif" font-weight="800" font-size="12.5" fill="#430a25">${c}</text>`
      : `<path d="M${x - 6} ${h}h12l-6 11z" fill="${C[i % 4]}" opacity=".85"/>`;
  }).join("");
  const brin = a => `<svg viewBox="0 0 400 26" preserveAspectRatio="xMidYMin slice"><path d="${fil}" fill="none" stroke="#fff3e2" stroke-opacity=".55" stroke-width="1.2"/>${fanions(a)}</svg>`;
  const feu = (x, haut, t, d, c) => `<svg class="feu" viewBox="-50 -50 100 100" style="left:${x}%;top:${haut}px;width:${t}px;height:${t}px;--d:${d}s">${Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30})"><path d="M0 -${i % 2 ? 16 : 20}V-${i % 2 ? 30 : 40}" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cy="-${i % 2 ? 36 : 47}" r="1.8" fill="#fff3e2"/></g>`).join("")}</svg>`;
  const confettis = Array.from({ length: 12 }, (_, i) => `<i style="left:${(i * 37 + 5) % 100}%;--t:${11 + i * 5 % 8}s;--d:${-(i * 2.9 % 17)}s;--x:${(i % 2 ? 1 : -1) * (8 + i % 4 * 6)}px;--c:${C[i % 3]}"></i>`).join("");
  // L'année une seule fois, à gauche sur grand écran.
  return `<div class="guirlande">${brin(true)}${brin(false).repeat(5)}</div><div class="feux">${feu(70, 34, 92, .6, "#f3a9c6")}${feu(52, 52, 58, 3, "#dcea5a")}${feu(84, 100, 50, 4.6, "#fff3e2")}</div><div class="confettis">${confettis}</div>`;
}

/** Pose ou retire la décoration. choix : "" automatique, "non" aucune. */
export function habiller(choix) {
  const k = choix === "non" ? "" : saison(), e = document.querySelector("#saison"); if (e.dataset.k === k) return;
  e.dataset.k = k; e.innerHTML = k ? SAISONS[k].dessin() : ""; document.documentElement.dataset.saison = k;
}
