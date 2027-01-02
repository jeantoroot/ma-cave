// Relais de recherche : un petit script dans le compte Google de l'utilisateur interroge Tavily,
// qui refuse les appels d'une page web. Le jeton et l'adresse restent dans le fichier Drive privé,
// la clé Tavily reste dans les propriétés du script.
import { norm } from "./donnees.js";
import { DOMAINES } from "./primes.js";

/** Version du script. 2 : médailles. 3 : page d'un QR code. 4 : la question vient de l'appli, donc plus besoin de recoller le script pour changer une recherche. */
export const VERSION_SCRIPT = 4;
const FORME = /^(https:\/\/script\.google\.com\/(?:macros|a\/macros\/[\w.-]+)\/s\/[\w-]{20,200}\/exec) ([a-f0-9]{48})$/;
export const lireRelais = v => { const m = FORME.exec(v || ""); return m && { url: m[1], jeton: m[2] }; };
export const nouveauJeton = () => [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, "0")).join("");

/** Le script à coller dans Google Apps Script, avec son jeton secret. */
export const script = jeton => `// Relais de recherche de l'appli « Ma cave ». Ne partage pas ce code : il contient un jeton secret.
const JETON = "${jeton}";
const PAR_JOUR = 300;
const SURS = ${JSON.stringify(DOMAINES)}; // concours et guides acceptés pour les médailles

function doPost(e) {
  let r;
  try { r = traiter(JSON.parse(e.postData.contents)); } catch (x) { r = { erreur: "panne" }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() { return ContentService.createTextOutput("Le relais de Ma cave est en place. Copie l'adresse de cette page dans l'appli."); }

function traiter(d) {
  if (!d || d.j !== JETON) return { erreur: "jeton" };
  if (d.a === "version") return { ok: 1, v: ${VERSION_SCRIPT} };
  const P = PropertiesService.getScriptProperties();
  if (d.a === "cle") {
    const cle = String(d.cle || "").trim();
    if (!/^tvly-[\\w-]{10,200}$/.test(cle)) return { erreur: "cle" };
    const r = chercher(["vin de Chinon"], cle);
    if (!r.erreur) P.setProperty("TAVILY", cle);
    return r.erreur ? r : { ok: 1 };
  }
  if (d.a === "page") return page(String(d.u || ""), P);
  if (d.a === "q") return question(d, P);
  const cle = P.getProperty("TAVILY"), nom = String(d.a === "code" ? String(d.n || "").replace(/\\D/g, "") : d.n || "").replace(/["\\s]+/g, " ").trim().slice(0, 160), an = Number(d.y) > 1800 ? " " + Number(d.y) : "";
  if (!cle) return { erreur: "cle" };
  if (!nom) return { erreur: "panne" };
  if (!compter(P)) return { erreur: "jour" };
  const prix = nom + an + " prix bouteille euros";
  if (d.a === "code") return chercher(['"' + nom + '" vin'], cle);
  const primes = { q: nom + an + " médaille étoile", d: SURS };
  if (d.a === "primes") return chercher([primes], cle);
  const Q = d.a === "prix" ? [prix] : d.a === "cote" ? [prix, primes] : [nom + an + " apogée garde à boire", prix, primes];
  if (d.a === "fiche") Q.push(nom + " vigneron domaine site officiel cépages");
  return chercher(Q, cle);
}

// Une seule recherche, écrite par l'appli. Vingt pages coûtent autant qu'une.
function question(d, P) {
  const cle = P.getProperty("TAVILY"), q = String(d.q || "").replace(/["\\s]+/g, " ").trim().slice(0, 300), D = (Array.isArray(d.d) ? d.d : []).map(String).filter(x => /^[a-z0-9.-]{4,60}$/.test(x)).slice(0, 30);
  if (!cle) return { erreur: "cle" };
  if (!q) return { erreur: "panne" };
  if (!compter(P)) return { erreur: "jour" };
  const r = { query: q, search_depth: "basic", max_results: Math.min(20, Math.max(1, Number(d.m) || 10)), include_raw_content: "text" };
  if (D.length) r.include_domains = D; else r.country = "france";
  return chercher([{ r: r, x: (Array.isArray(d.x) ? d.x : []).map(x => String(x).toLowerCase()).filter(x => x).slice(0, 30) }], cle);
}

// Le début de la page, puis ce qui entoure les mots utiles : la période ou le prix sont souvent loin du début.
function passages(c, h, X) {
  let s = String(c || "").slice(0, 1200), fin = 0; h = String(h || "").slice(0, 200000).replace(/\\s+/g, " "); const bas = h.toLowerCase(), M = [];
  X.forEach(x => { let i = -1; for (let n = 0; n < 2 && (i = bas.indexOf(x, i + 1)) >= 0; n++) { M.push(i); i += 200; } });
  M.sort((a, b) => a - b).forEach(i => { if (i < fin || s.length > 3000) return; const a = Math.max(fin, i - 80); fin = i + 220; s += " … " + h.slice(a, fin); });
  return s.slice(0, 3200);
}

// La page d'un QR code lu sur une étiquette : son titre et son texte, sans le code.
function page(u, P) {
  if (!/^https:\\/\\/[\\w.-]+\\.[a-z]{2,}([\\/?#]\\S*)?$/i.test(u) || u.length > 1000) return { erreur: "panne" };
  if (!compter(P)) return { erreur: "jour" };
  const r = UrlFetchApp.fetch(u, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200 || !/html|text/.test(String(r.getHeaders()["Content-Type"]))) return { ok: 1, t: "", c: "", v: ${VERSION_SCRIPT} };
  const h = r.getContentText().slice(0, 600000), t = (/<title[^>]*>([\\s\\S]*?)<\\/title>/i.exec(h) || [])[1] || "";
  const c = h.replace(/<(script|style|svg|noscript)[\\s\\S]*?<\\/\\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\\s+/g, " ").trim();
  return { ok: 1, t: t.trim().slice(0, 200), c: c.slice(0, 6000), v: ${VERSION_SCRIPT} };
}

function compter(P) {
  const verrou = LockService.getScriptLock(); verrou.waitLock(10000);
  try {
    const jour = Utilities.formatDate(new Date(), "Europe/Paris", "yyyy-MM-dd"), c = (P.getProperty("COMPTE") || "").split(" "), n = c[0] === jour ? Number(c[1]) + 1 : 1;
    if (n > PAR_JOUR) return false;
    P.setProperty("COMPTE", jour + " " + n); return true;
  } finally { verrou.releaseLock(); }
}

function chercher(questions, cle) {
  const R = UrlFetchApp.fetchAll(questions.map(q => ({ url: "https://api.tavily.com/search", method: "post", contentType: "application/json", muteHttpExceptions: true, headers: { Authorization: "Bearer " + cle }, payload: JSON.stringify(q.r ? q.r : q.q ? { query: q.q, include_domains: q.d, search_depth: "basic", max_results: 6 } : { query: q, search_depth: "basic", max_results: 6 }) })));
  const vus = {}, L = [];
  for (let i = 0; i < R.length; i++) {
    const r = R[i], X = questions[i].x;
    const s = r.getResponseCode();
    if (s !== 200) return { erreur: s === 401 ? "cle" : s === 429 ? "minute" : s === 432 || s === 433 ? "mois" : "panne", code: s };
    for (const x of JSON.parse(r.getContentText()).results || []) if (!vus[x.url]) { vus[x.url] = 1; L.push({ t: String(x.title || "").slice(0, 120), u: x.url, c: X ? passages(x.content, x.raw_content, X) : String(x.content || "").slice(0, 1800) }); }
  }
  return { ok: 1, L: L, v: ${VERSION_SCRIPT} };
}
`;

/** Appelle le relais. Sans en-tête particulier, sinon le navigateur demanderait une autorisation que Google ne donne pas. */
export async function appeler({ url, jeton }, corps) {
  const ko = (code, detail) => Object.assign(new Error("relais"), { relais: code, detail: "relais : " + detail });
  let r, d; try { r = await fetch(url, { method: "POST", body: JSON.stringify({ j: jeton, ...corps }), signal: AbortSignal.timeout(corps.a === "q" ? 5e4 : 3e4) }); } catch (e) { throw ko(e.name === "TimeoutError" ? "panne" : "acces", e.message); }
  try { d = await r.json(); } catch { throw ko("acces", "réponse inattendue, code " + r.status); }
  if (!d?.ok) throw ko(d?.erreur || "panne", `${d?.erreur || "sans raison"} ${d?.code || ""}`.trim()); return d;
}
/** Pages trouvées pour un vin. Seuls son nom et son millésime partent. */
export async function pages(conf, w, quoi = "vin") {
  const d = await appeler(conf, { a: quoi, n: w.n, y: w.y }); return Object.assign(nettes(d.L, 1800), { v: d.v || 0 });
}
const nettes = (L, n) => (L || []).filter(x => /^https:\/\//.test(x?.u || "")).slice(0, 24).map(x => ({ t: String(x.t || "source").slice(0, 120), u: String(x.u).slice(0, 2000), c: String(x.c || "").slice(0, n) }));
/** Une recherche, quelle que soit la question : { q, d : sites, m : nombre de pages, x : mots repères }. Script 4 au moins. Une recherche dépensée. */
export const questionner = async (conf, x) => nettes((await appeler(conf, { a: "q", ...x })).L, 3200);
/** Titre et texte de la page d'un QR code. Seule son adresse part. */
export async function pageQr(conf, u) { const d = await appeler(conf, { a: "page", u }), clair = s => new DOMParser().parseFromString(String(s || "").replace(/</g, " "), "text/html").body.textContent.replace(/\s+/g, " ").trim(); return { t: clair(d.t).slice(0, 160), u, c: clair(d.c).slice(0, 6000) }; }
/** Version du script installé, sans dépenser de recherche. 0 : ancien script. Rien si on ne peut pas savoir. */
export async function versionScript(conf) { try { return (await appeler(conf, { a: "version" })).v || 0; } catch (e) { return e.relais === "panne" ? 0 : null; } }

const plat = s => norm(String(s || "")).replace(/[^a-z0-9€.,]+/g, " ").trim(), nombres = s => (String(s).match(/\d+(?:[.,]\d+)?/g) || []).map(x => Number(x.replace(",", ".")));
/** La citation existe-t-elle vraiment dans la page ? */
const citee = (x, page) => { const a = plat(x); return a.length >= 8 && !!page && plat(page.c).includes(a); };
/** Une période n'est « publiée » que si la page citée contient la phrase, et si cette phrase contient les années ou la durée. */
export function periodeProuvee(d, L, y) {
  if (d.trouve !== true || !citee(d.citation, L[d.source - 1])) return false; const N = nombres(d.citation);
  return N.includes(d.de) && N.includes(d.a) || N.includes(d.a) || !!y && N.includes(d.a - y);
}
export const prixProuve = (d, L) => d.prix > 0 && d.prix < 1e5 && citee(d.prix_citation, L[d.prix_source - 1]) && nombres(d.prix_citation).includes(d.prix);

export const PAS_VIGNERON = /(^|\.)(vivino|wine-searcher|vinatis|idealwine|nicolas|amazon|ebay|facebook|instagram|linkedin|x|youtube|tripadvisor|pagesjaunes|wikipedia|hachette-vins|larvf|viniou|oeni|cdiscount|carrefour|auchan|leclerc|intermarche|lidl|google|vin-vigne|vins|wineandco|millesima|lavinia|twil|petitballon|cavissima|societe|pappers|leboncoin)\.[a-z.]{2,6}$/;
/** Adresse du site du vigneron, prise dans une page réellement trouvée. Jamais un marchand, un guide ou un réseau social. */
export function siteVigneron(i, L) { try { const u = new URL(L[i - 1].u); return u.protocol === "https:" && !PAS_VIGNERON.test(u.hostname) && !/cave|shop|boutique|marchand|achat|vente|promo/.test(u.hostname) ? u.origin + "/" : ""; } catch { return ""; } }

/** Le millésime annoncé pour un prix doit se lire dans la page, sinon il est inconnu (0). */
export const anPrix = (d, L) => { const y = Number(d.prix_millesime), p = L[d.prix_source - 1]; return y > 1800 && y < 2200 && p && new RegExp(`(^|\\D)${y}(\\D|$)`).test(p.t + " " + p.c + " " + p.u) ? y : 0; };

/** Ce que l'appli dit quand le relais ne répond pas. L'estimation prend alors la suite. */
export const PANNES = { acces: "Le relais ne répond pas. Vérifie son adresse, et que l'accès est ouvert à « Tout le monde ».", jeton: "Ce relais ne reconnaît pas l'appli. Recopie le script, puis déploie-le à nouveau.", cle: "La clé Tavily est refusée. Vérifie-la, elle commence par « tvly- ».", minute: "Trop de recherches d'un coup. Réessaie dans une minute.", jour: "Le relais a atteint sa limite du jour. Il repart demain.", mois: "Les recherches gratuites du mois sont épuisées chez Tavily.", panne: "Le moteur de recherche a un problème. Réessaie plus tard." };
