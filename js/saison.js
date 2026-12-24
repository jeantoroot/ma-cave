// Habillages de saison : une décoration posée sur l'appli, choisie selon la date. Ajouter une saison = une entrée ici et ses dessins.
const jj = d => (d.getMonth() + 1) * 100 + d.getDate();
const SAISONS = {
  // Du 1er décembre à l'Épiphanie.
  noel: { nom: "Noël", quand: d => jj(d) >= 1201 || jj(d) <= 106, dessin: noel }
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

/** Pose ou retire la décoration. choix : "" automatique, "non" aucune. */
export function habiller(choix) {
  const k = choix === "non" ? "" : saison(), e = document.querySelector("#saison"); if (e.dataset.k === k) return;
  e.dataset.k = k; e.innerHTML = k ? SAISONS[k].dessin() : ""; document.documentElement.dataset.saison = k;
}
