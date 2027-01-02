import test from "node:test"; import assert from "node:assert/strict"; import vm from "node:vm";
import { script, lireRelais, nouveauJeton, periodeProuvee, prixProuve, anPrix, siteVigneron } from "../js/relais.js";
const J = nouveauJeton(), U = "https://script.google.com/macros/s/AKfycbx_0123456789abcdefghij/exec";
/** Fait tourner le vrai script avec de faux services Google. */
function relais(statut = 200) {
  const props = {}, appels = [], c = vm.createContext({ JSON, Number, String, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() { }, releaseLock() { } }) }, Utilities: { formatDate: () => "2026-12-24" },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    UrlFetchApp: { fetchAll: L => L.map(q => { appels.push(q); return { getResponseCode: () => statut, getContentText: () => JSON.stringify({ results: [{ title: "Page", url: "https://exemple.fr/", content: "Texte" }] }) }; }) } });
  vm.runInContext(script(J), c); return { props, appels, dit: d => JSON.parse(c.doPost({ postData: { contents: typeof d === "string" ? d : JSON.stringify(d) } }).t) };
}
test("le script ne répond qu'avec le bon jeton", () => { const r = relais(); assert.equal(r.dit({ a: "vin", n: "X" }).erreur, "jeton"); assert.equal(r.dit({ j: "faux", a: "cle", cle: "tvly-abcdefghijkl" }).erreur, "jeton"); assert.equal(r.dit("pas du json").erreur, "panne"); assert.equal(r.appels.length, 0); });
test("clé rangée dans le script, puis recherche", () => {
  const r = relais(); assert.equal(r.dit({ j: J, a: "vin", n: "X" }).erreur, "cle"); assert.equal(r.dit({ j: J, a: "cle", cle: "nimporte" }).erreur, "cle"); assert.equal(r.dit({ j: J, a: "cle", cle: "tvly-abcdefghijkl" }).ok, 1); assert.equal(r.props.TAVILY, "tvly-abcdefghijkl");
  r.appels.length = 0; const d = r.dit({ j: J, a: "vin", n: "Le \"Puy\"  Emilien", y: 2011 }); assert.equal(d.L.length, 1); assert.equal(r.appels.length, 3); assert.ok(JSON.parse(r.appels[2].payload).include_domains.includes("hachette-vins.com")); assert.equal(JSON.parse(r.appels[0].payload).query, "Le Puy Emilien 2011 apogée garde à boire"); assert.ok(!JSON.stringify(d).includes("tvly"));
  r.props.COMPTE = "2026-12-24 300"; assert.equal(r.dit({ j: J, a: "vin", n: "X" }).erreur, "jour");
});
test("les refus de Tavily sont distingués", () => { for (const [s, e] of [[401, "cle"], [429, "minute"], [432, "mois"], [500, "panne"]]) { const r = relais(s); r.props.TAVILY = "tvly-x"; assert.equal(r.dit({ j: J, a: "vin", n: "X" }).erreur, e); } });
test("adresse du relais contrôlée", () => { assert.equal(lireRelais(U + " " + J).jeton, J); assert.equal(lireRelais("https://mechant.fr/macros/s/AKfycbx_0123456789abcdefghij/exec " + J), null); assert.equal(lireRelais(""), null); });
test("une période publiée doit être citée mot pour mot", () => {
  const L = [{ t: "A", u: "https://a.fr", c: "Ce vin se boira de 2024 à 2031, sur un gibier. En vente à 24,50 € la bouteille." }, { t: "B", u: "https://b.fr", c: "Potentiel de garde : 5 à 8 ans." }], d = { trouve: true, source: 1, citation: "se boira de 2024 à 2031", de: 2024, a: 2031 };
  assert.ok(periodeProuvee(d, L, 2020)); assert.ok(!periodeProuvee({ ...d, citation: "à boire de 2024 à 2031 selon le domaine" }, L, 2020)); assert.ok(!periodeProuvee({ ...d, a: 2040 }, L, 2020)); assert.ok(!periodeProuvee({ ...d, source: 9 }, L, 2020)); assert.ok(!periodeProuvee({ ...d, trouve: false }, L, 2020));
  assert.ok(periodeProuvee({ trouve: true, source: 2, citation: "Potentiel de garde : 5 à 8 ans", de: 2025, a: 2028 }, L, 2020));
  assert.ok(prixProuve({ prix: 24.5, prix_source: 1, prix_citation: "En vente à 24,50 € la bouteille" }, L)); assert.ok(!prixProuve({ prix: 30, prix_source: 1, prix_citation: "En vente à 24,50 € la bouteille" }, L));
});
test("les médailles se cherchent seulement sur les sites sûrs", () => { const r = relais(); r.props.TAVILY = "tvly-x"; r.dit({ j: J, a: "primes", n: "Puy", y: 2011 }); assert.equal(r.appels.length, 1); const p = JSON.parse(r.appels[0].payload); assert.equal(p.query, "Puy 2011 médaille étoile"); assert.ok(p.include_domains.length > 3); });
test("la recherche de prix ne consomme qu'une question", () => { const r = relais(); r.props.TAVILY = "tvly-x"; r.dit({ j: J, a: "prix", n: "Puy", y: 2011 }); assert.equal(r.appels.length, 1); assert.equal(JSON.parse(r.appels[0].payload).query, "Puy 2011 prix bouteille euros"); });
test("le millésime d'un prix doit figurer dans la page", () => { const L = [{ t: "Puy 2015", u: "https://a.fr/", c: "24,50 € la bouteille" }]; assert.equal(anPrix({ prix_source: 1, prix_millesime: 2015 }, L), 2015); assert.equal(anPrix({ prix_source: 1, prix_millesime: 2011 }, L), 0); assert.equal(anPrix({ prix_source: 3, prix_millesime: 2015 }, L), 0); });
test("le site du vigneron vient d'une page trouvée, jamais d'un marchand", () => { const L = [{ u: "https://www.domaine-truc.fr/vins/rouge?x=1" }, { u: "https://www.vivino.com/x" }, { u: "https://lacavedetruc.fr/" }, { u: "http://truc.fr/" }]; assert.equal(siteVigneron(1, L), "https://www.domaine-truc.fr/"); for (const i of [0, 2, 3, 4, 9]) assert.equal(siteVigneron(i, L), ""); });
