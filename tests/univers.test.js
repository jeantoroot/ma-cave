import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");
const bloc = s => Object.fromEntries([...css.slice(css.indexOf(s)).split("}")[0].matchAll(/--([a-z0-9]+):((?:light-dark\([^)]*\))|#[0-9a-f]+)/g)].map(m => [m[1], m[2]]));
const deux = v => v.startsWith("light-dark") ? v.slice(11, -1).split(",") : [v, v];
const lum = h => { h = h.length === 4 ? "#" + [...h.slice(1)].map(c => c + c).join("") : h; const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const U = { vin: bloc(":root,[data-u=v]{"), biere: bloc("[data-u=b]{"), autre: bloc("[data-u=a]{"), spiritueux: bloc("[data-u=s]{"), commun: bloc("[data-u=n]{") };
test("chaque univers redéfinit toutes les couleurs, sauf l'accent commun", () => {
  const K = Object.keys(U.vin).filter(k => k !== "lime").sort(); for (const u of ["biere", "autre", "spiritueux", "commun"]) assert.deepEqual(Object.keys(U[u]).sort(), K, u);
});
test("les textes restent lisibles dans chaque univers, en clair comme en foncé", () => {
  for (const [n, c] of Object.entries(U)) { for (const m of [0, 1]) for (const [t, f] of [["ink", "bg"], ["ink", "pink"], ["soft", "bg"], ["soft", "pink"], ["link", "bg"], ["link", "pink"]]) { const r = contraste(deux(c[t])[m], deux(c[f])[m]); assert.ok(r >= 4.5, `${n} ${m ? "foncé" : "clair"} : ${t} sur ${f} = ${r.toFixed(2)}`); } for (const t of ["pale", "pale2"]) assert.ok(contraste(c[t], c.wine) >= 4.5, `${n} : ${t}`); }
});
