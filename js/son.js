// Les bips du lecteur, fabriqués sur place : une douchette de magasin pour un code-barres, deux notes pour un vin reconnu.
import { reglages as R } from "./stockage.js";
let A = null;
/** À appeler pendant un toucher : le téléphone n'autorise le son qu'à ce moment-là. */
export function preparerSon() { try { A ??= new AudioContext(); if (A.state === "suspended") A.resume(); } catch { } }
const SONS = { code: [[2700, 0, .11, "square", .16]], vin: [[880, 0, .09, "sine", .35], [1320, .1, .16, "sine", .35]] };
export function bip(k) {
  if (R.son === 0 || !A || A.state !== "running") return false;
  for (const [f, d, l, t, v] of SONS[k]) { const o = A.createOscillator(), g = A.createGain(), x = A.currentTime + d; o.type = t; o.frequency.value = f; g.gain.setValueAtTime(0, x); g.gain.linearRampToValueAtTime(v, x + .004); g.gain.setValueAtTime(v, x + l - .015); g.gain.linearRampToValueAtTime(0, x + l); o.connect(g).connect(A.destination); o.start(x); o.stop(x + l); } return true;
}
