import { due, avance, reprise, report } from "./recherche.js";
import { entree, memeEntree, quandEntree } from "./annees.js";
import { lotsSurs, joindreLots } from "./lot.js";
import { prixEnLigne, creerCave, lire, ecrire, csv, uid, vide, valeur, prixAncien, nouveauPrix, motsConnus, approx, norm, cleVin, heriter, fusionner, avecGout, autreMillesime, autreCouleur, VUES, placeLibre, completer as completerFiches, ajouts, corrections } from "./donnees.js";
import { FAMILLES } from "./accords.js";
import { lireLocal, ecrireLocal, reglages as R, garderReglages } from "./stockage.js";
import { ic, I, codeBarres, esc } from "./dessin.js";
import { ecrans, pl, VERSION, PLATS, aCompleter } from "./ecrans.js";
import * as drive from "./drive.js";
import { aNoter, proposer, maPeriode, reprendre } from "./apres.js";
import * as copies from "./copies.js";
import { fondre, profil } from "./profil.js";
import { primesDans, joindre, aPrimer, macarons } from "./primes.js";
import { file, garder, photo, retirer, rate } from "./photos.js";
import * as serie from "./serie.js";
import { bip, preparerSon } from "./son.js";
import { lireQr } from "./qr.js";
import { genre, sorte, boissonSure, devine, SORTES, volumeDe, completerBoisson, apports as gagne } from "./boissons.js";
import { questions, enAttente, accepter as corriger, refuser } from "./doutes.js";
import { lireEtiquette, lireDos, trierPhotos, situer, decrire, chercher, estimer, synthese, nommer, prixDansPages, releverBoisson, idees } from "./ia.js";
import { ressemblances, codes, code13, saitFilmer } from "./reconnaitre.js";
import { pointer, lieux, bilan, freres } from "./inventaire.js";
import { suggerer } from "./rangement.js";
import { habiller } from "./saison.js";
import { repartir, toutPlacer } from "./rangement.js";
import { lireRelais, nouveauJeton, script, appeler, pages, pageQr, versionScript, VERSION_SCRIPT, PANNES } from "./relais.js";
import { rassembler } from "./collecte.js";
import { manque, tri, prouver, poserWeb, pagesBoisson, parleBoisson } from "./brasseur.js";
import { nettoyer, parleDe } from "./memevin.js";
import * as resas from "./reservations.js";
import { essentiels, enClair, cherchable, poserEssentiels } from "./minimum.js";
import { envies, estEnvie, prixDuFormat, acheter } from "./envies.js";
import { deduire, socle } from "./appellations.js";
import { chercherProduit, avecCode, nomProuve, vague } from "./codes.js";
import { depuis, coder, dessinerCarte } from "./carte.js";
import { exemple } from "./exemple.js";
import { redresser, redresserAncienne, detouree, contourValable, enveloppe, eclairer } from "./photo.js";

const $ = s => document.querySelector(s), attendre = ms => new Promise(r => setTimeout(r, ms));
const MSG = { reseau: "Pas de réseau. Ce sera fait plus tard.", session: "La connexion Google a expiré. Touche « Synchroniser ».", introuvable: "Le fichier de la cave est introuvable dans Drive.", interdit: "Google refuse l'accès à ce fichier. Vérifie qu'il est partagé en « Éditeur ».", plein: "L'espace de stockage Google est plein. La cave reste enregistrée sur ce téléphone.", cadence: "Google reçoit trop de demandes. L'appli réessaiera toute seule.", google: "Google Drive a un problème. L'appli réessaiera toute seule.", lecture: "Ce fichier est partagé en lecture seule. Il faut le droit « Éditeur ».", refus: "La connexion à Google n'a pas été acceptée.", fenetre: "Le navigateur a bloqué la fenêtre de Google. Autorise-la, puis réessaie.", format: "Ce fichier n'est pas une cave.", lent: "Google met trop de temps à répondre. Réessaie dans un moment.", minute: "Trop de demandes en une minute. Réessaie dans un instant.", jour: "La limite gratuite du jour est atteinte. Elle repart demain matin.", indispo: "Google ne propose pas cette fonction avec ta clé.", panne: "L'IA de Google est surchargée. Réessaie dans quelques minutes.", cle: "La clé Gemini est refusée. Vérifie-la dans les réglages.", ia: "L'IA a répondu, mais sa réponse est illisible. Réessaie." };
const dire = e => MSG[e?.message] || (e instanceof SyntaxError ? MSG.format : "Quelque chose n'a pas marché. Réessaie.");

/** Prochain minuit en Californie, quand Google remet la limite du jour à zéro. */
const remise = () => { const [h, m, s] = new Date().toLocaleTimeString("en-GB", { timeZone: "America/Los_Angeles" }).split(":").map(Number); return new Date(Date.now() + (86400 - (h % 24) * 3600 - m * 60 - s) * 1e3); };
const quand = d => `${d.toDateString() === new Date().toDateString() ? "aujourd'hui" : "demain"} vers ${d.toLocaleTimeString("fr-FR", { hour: "numeric", minute: "2-digit" }).replace(":00", "\u00a0h").replace(":", "\u00a0h\u00a0")}`;
// Titre, ce qui s'est passé, quoi faire et quand. Le reste de l'appli continue toujours de marcher.
const SOUCIS = {
  plein: e => ["Ton espace Google est plein", `Google n'accepte plus d'envoi${e.place ? ` : ${e.place}` : ""}. Ta cave reste enregistrée sur ce téléphone.`, "Libère de la place sur one.google.com/storage, puis vide la corbeille de Drive. Touche ensuite « Réessayer »."],
  cadence: () => ["Trop de demandes à Google Drive", "Ta cave reste enregistrée sur ce téléphone.", "C'est temporaire. L'appli réessaiera toute seule dans quelques minutes."],
  google: () => ["Google Drive ne répond pas bien", "Ta cave reste enregistrée sur ce téléphone.", "C'est sans doute temporaire. L'appli réessaiera toute seule dans quelques minutes."],
  interdit: () => ["Google refuse l'accès au fichier", "Ta cave reste enregistrée sur ce téléphone.", "Vérifie que le fichier est partagé en « Éditeur ». Si c'est le cas, envoie une capture du détail technique."],
  minute: e => ["Un peu trop vite", "L'offre gratuite de Google limite le nombre de demandes par minute.", `C'est temporaire. Réessaie dans ${e.attente > 90 ? Math.ceil(e.attente / 60) + " minutes" : e.attente > 5 ? e.attente + " secondes" : "une minute"}.`],
  jour: () => ["Limite du jour atteinte", "L'offre gratuite de Google limite le nombre de demandes par jour.", `C'est temporaire. Elle repart ${quand(remise())}. D'ici là, tu peux tout saisir à la main.`],
  indispo: () => ["Pas disponible avec ta clé", "Google ne propose plus cette fonction, ou pas dans l'offre gratuite.", "Attendre n'y changera rien. Envoie une capture du détail technique pour que ce soit corrigé."],
  panne: () => ["L'IA de Google est surchargée", "Le problème vient de Google, pas de ta cave.", "C'est temporaire. Réessaie dans quelques minutes."],
  lent: () => ["Google met trop de temps à répondre", "Le réseau est faible ou Google est surchargé.", "C'est temporaire. Réessaie dans un moment."],
  reseau: () => ["Pas de connexion", "Internet est nécessaire pour cette action.", "Réessaie une fois le réseau revenu. Ta cave reste utilisable."],
  cle: () => ["La clé Gemini est refusée", "Elle est incomplète, supprimée ou bloquée par Google.", "Attendre n'y changera rien. Vérifie-la dans les réglages, ou crée-en une autre."],
  ia: () => ["Réponse illisible", "L'IA a répondu, mais l'appli n'a rien pu en tirer.", "Réessaie une fois. Si ça recommence, envoie une capture du détail technique."]
};
let refaire = null;
/** Explique une erreur dans une fenêtre qui reste à l'écran. */
function expliquer(e, encore) {
  const s = SOUCIS[e?.message]; if (!s) return dit(dire(e)); const [t, q, f] = s(e); refaire = encore || null; $("#toast").hidden = true;
  $("#stitre").textContent = t; $("#squoi").textContent = q; $("#sfaire").textContent = f; $("#sdet").textContent = `${new Date().toLocaleString("fr-FR")}, version ${VERSION}\n${e.detail || e.message}`; $("#souci details").open = false;
  $("#sencore").hidden = !encore || ["jour", "indispo", "cle"].includes(e.message); $("#scle").hidden = e.message !== "cle"; if (!$("#souci").open) $("#souci").showModal();
}

// ---------- État
const E = { bq: "", sq: "", sd: "", serie: null, minis: {}, humeur: "diner", hq: "", tour: 0, plat: "", tourP: 0, groupes: [], q: "", filtre: "tous", tri: "apogee", lum: "", oq: "", porte: null, bouge: false, ring: "", ajout: null, cadre: null, cherche: "", lot: null, rien: false, suppr: "", code: "", repas: "", ic: null, iq: "", neufs: null, apport: null, maj: [], suite: [], champ: "", part: { m: "", e: 0 }, prix: "", lotP: null, cr: [], pan: 0, tousPlats: 0, gout: "", copies: [], copie: null, propose: null, plus: "", resa: "", sort: "", auto: "", sansCam: 0, note: "", codeLit: "", dosLit: "", mots: "" };
const etat = vide();
let ecriture = 0;
const local = () => ecrireLocal(etat).catch(() => dit("Ce téléphone n'a plus de place : la modification n'est pas gardée."));
const C = creerCave(etat, () => { garderReglages({ sale: 1 }); local(); clearTimeout(ecriture); ecriture = setTimeout(() => synchro(false), delai()); });
// Tout le fichier part à chaque envoi : au-delà de 3 Mo, on regroupe les modifications. Après un refus de Google, on attend la prochaine tentative.
let echecs = 0, repos = 0;
const delai = () => Math.max(E.serieLit ? 20000 : drive.taille > 3e6 ? 15000 : 1000, repos - Date.now());

// ---------- Copies datées
const relireCopies = async () => { E.copies = await copies.lister().catch(() => []); };
/** Une copie par jour, prise avant la première synchronisation : une erreur venue d'un autre appareil n'y est pas encore. */
async function copieDuJour(m) { if (R.demo) return; try { await copies.copier(etat, m); } catch (e) { console.warn("copie", e?.message); } await relireCopies(); }

// ---------- Synchronisation
let sy = "", refuse = false;
const SY = {
  coul: () => !R.fid ? "#a89aa0" : sy === "erreur" ? "#ff8a65" : sy === "cours" || R.sale || !drive.connecte() ? "#ecd766" : "#9ccc3c",
  court: () => !R.fid ? "Local" : sy === "cours" ? "Synchronise" : sy === "erreur" ? "À vérifier" : !drive.connecte() && navigator.onLine ? "Se reconnecter" : R.sale ? "À envoyer" : drive.connecte() ? "À jour" : "En pause",
  texte: () => !R.fid ? "Pas encore sauvegardée dans Drive" : sy === "cours" ? "Synchronisation en cours" : sy === "erreur" ? SY.err : R.sale ? drive.connecte() || !navigator.onLine ? "Des modifications attendent d'être envoyées" : "Des modifications attendent : touche « Synchroniser » pour te reconnecter" : drive.connecte() ? drive.suiviPhotos.reste ? `Données à jour. ${pl(drive.suiviPhotos.reste, "photo")} à envoyer` : "À jour dans Google Drive" : "Connexion Google en pause", err: ""
};
SY.photos = () => drive.suiviPhotos;
const pastille = () => { const v = route()[0]; if (v !== "reglages") { const p = $(".sync"); if (p) { p.style.setProperty("--k", SY.coul()); p.lastChild.textContent = SY.court(); } if (v === "vins" && E.lot && !saisie()) dessiner(); } else if (!saisie()) dessiner(); };
const saisie = () => !!document.activeElement?.closest?.("form, input[type=search]");
// La clé du sélecteur de fichiers suit la cave : chaque appareil connecté peut ainsi inviter.
function partagerCle() { const k = etat.reg.pk?.v; if (!R.cle && k) garderReglages({ cle: k }); else if (R.cle && !k) C.poser([["reg", { id: "pk", v: R.cle }]]); }
async function synchro(geste) {
  if (!R.fid) return;
  if (!drive.connecte() && !geste) return pastille();
  if (geste !== "bouton" && drive.connecte() && repos > Date.now()) return;
  sy = "cours"; pastille();
  try {
    await drive.connexion(); refuse = false;
    await drive.synchroniser(etat, async () => { await local(); if (!saisie() && !E.ajout && !E.cadre) dessiner(); }, geste === "bouton");
    sy = ""; echecs = repos = 0; partagerCle(); if (geste === "bouton") {
      const P = drive.suiviPhotos; if (P.erreur) expliquer(P.erreur, () => synchro("bouton")); else dit(!P.acces ? "Données synchronisées. Il reste à autoriser les photos, juste en dessous." : "Cave synchronisée avec Drive.");
    }
    if (R.sale) { clearTimeout(ecriture); ecriture = setTimeout(() => synchro(false), delai()); } // modifié pendant l'envoi
  } catch (e) {
    if (["reseau", "session"].includes(e.message)) sy = ""; else { sy = "erreur"; SY.err = dire(e); }
    if (["refus", "fenetre"].includes(e.message)) refuse = true;
    if (["plein", "cadence", "google", "interdit"].includes(e.message)) { const ms = Math.min(60e3 * 2 ** echecs++, 30 * 60e3); repos = Date.now() + ms; clearTimeout(ecriture); ecriture = setTimeout(() => synchro(false), ms + 50); }
    if (e.message === "plein") try { const q = await drive.espace(), go = x => (x / 1e9).toLocaleString("fr-FR", { maximumFractionDigits: 1 }); if (q && q.pris > .9 * q.total) e.place = `${go(q.pris)} Go pris sur ${go(q.total)}`; } catch { }
    if (geste === "bouton") expliquer(e, () => synchro("bouton"));
  }
  pastille();
}
// Google exige un geste pour rouvrir la session : on profite du premier toucher, puis des enregistrements.
// L'onglet « Scanner » ouvre directement l'appareil photo, si l'accès a déjà été donné.
document.addEventListener("click", async e => { if (!e.target.closest("nav .cam, .photo") || !saitFilmer()) return; try { if ((await navigator.permissions.query({ name: "camera" })).state !== "granted") return; } catch { return; } await attendre(60); if (route()[0] === "ajout" && !E.ajout) scanner(); });
document.addEventListener("click", e => { if (R.fid && navigator.onLine && !drive.connecte() && (!refuse || e.target.closest(".sync")) && !e.target.closest("[data-a=synchro],a[target],input[type=file],label.file,label.shot")) { synchro(true); } }, true);

// Toucher l'onglet déjà ouvert remonte en haut. La recherche et les filtres ne bougent pas.
document.addEventListener("click", e => { const a = e.target.closest("#nav a"); if (!a || a.classList.contains("cam") || a.hash !== "#" + (route().join("-").replace(/-$/, "")) ) return; e.preventDefault(); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); });

// Réception : tant que l'appli est à l'écran et utilisée, on regarde toutes les 20 s si l'autre appareil a envoyé quelque chose.
let touche = Date.now(); document.addEventListener("pointerdown", () => { touche = Date.now(); }, true);
setInterval(async () => { if (document.visibilityState !== "visible" || !navigator.onLine || !R.fid || !drive.connecte() || Date.now() - touche > 6e5) return; try { if (await drive.nouveaute()) synchro(false); } catch { } }, 2e4);

// ---------- Installation, proposée par le navigateur quand elle est possible
let installe = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installe = e; if (["reglages", "accueil"].includes(route()[0]) && !saisie()) dessiner(); });
addEventListener("appinstalled", () => { installe = null; if (!saisie()) dessiner(); });
const APP = { installee: () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true, possible: () => !!installe, apple: () => /iPhone|iPad/.test(navigator.userAgent) };

// ---------- Affichage
const X = ecrans(C, E, SY, APP), V = X.V;
const route = () => { const h = decodeURIComponent(location.hash.slice(1)) || "accueil", i = h.indexOf("-"), v = i < 0 ? h : h.slice(0, i); return Object.hasOwn(V, v) ? [v, i < 0 ? "" : h.slice(i + 1)] : ["accueil", ""]; };
let dernier = "", brouillon = null;
const TITRES = { accueil: "Accueil", vins: "Mes vins", cave: "Ma cave", ajout: "Scanner", journal: "Bouteilles sorties", achats: "À acheter", envie: "À acheter", reservations: "Réservées", imprimer: "Ma cave à vin", reglages: "Mon compte", apropos: "À propos", inventaire: "Inventaire", serie: "Inventaire en photos", bilan: "Bilan", photos: "Photographier mes vins", boissons: "Autres boissons et bières", sansan: "Vins sans millésime", casiers: "Mes casiers", aide: "Lire une bouteille" };
// Place de l'élément actif et volets ouverts, pour les retrouver quand l'écran est redessiné.
const repere = e => !e?.closest?.("#app") ? "" : e.id ? "#" + CSS.escape(e.id) : e.dataset.a ? "[data-a]" + Object.entries(e.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join("") : "";
const nomVolet = d => [...d.firstElementChild.childNodes].find(n => n.nodeType === 3)?.data.replace(/\d+/g, "").trim() || "";
const STATS = ["portrait", "stats", "composition"];
/** Le volet des statistiques. Ouvert en modal, il se referme aussi au bouton Retour du téléphone. Parti vers une fiche, on le retrouve au retour. */
function voletStats(v) {
  const d = $("#volet"), x = STATS.includes(v) ? E.stats?.volet : null; if (!x) { if (d.open) d.close(); return; }
  $("#vtitre").innerHTML = x.t; $("#vcorps").innerHTML = x.h; if (!d.open) { d.showModal(); d.scrollTop = 0; }
}
$("#volet").addEventListener("close", () => { if (STATS.includes(route()[0]) && E.stats?.k && !$("#volet").open) { E.stats.k = ""; dessiner(); } });
if (!("closedBy" in HTMLDialogElement.prototype)) $("#volet").addEventListener("click", e => { if (e.target === $("#volet") && e.clientY < $("#volet").getBoundingClientRect().top) $("#volet").close(); });
let remplace = false; const hauteurs = new Map(), pile = []; // position de chaque écran visité, rendue au retour en arrière
/** Les couleurs de l'univers affiché : bière, autre boisson, ou rien pour le vin et les écrans communs. */
function habit(v, a) {
  const commun = v === "accueil" && (C.enCave().length || C.sorties().length), w = v === "ajout" ? E.ajout?.w : ["vin", "envie", "modifier", "sortie", "note"].includes(v) ? C.vin(a) || C.vin(etat.bts[a]?.w) : null, g = v === "boissons" ? SORTES[a] ? a : "a" : commun ? "n" : genre(w), r = document.documentElement;
  if (v === "boissons" && E.bg !== g) { E.bg = g; E.bq = ""; } if ((r.dataset.u || "") === g) return; if (g) r.dataset.u = g; else delete r.dataset.u;
  $("meta[name=theme-color]").content = getComputedStyle(r).getPropertyValue("--wine").trim();
}
function dessiner() {
  const [v, a] = route(), y = scrollY, h = v + a, meme = h === dernier, cx = $(".chips")?.scrollLeft || 0, actif = repere(document.activeElement);
  const ouverts = meme ? [...document.querySelectorAll("#app details")].filter(d => d.open).map(nomVolet) : [];
  const fermes = meme ? [...document.querySelectorAll("#app details[data-o]")].filter(d => !d.open).map(nomVolet) : [];
  habit(v, a); try { $("#app").innerHTML = V[v](a); } catch (e) { console.error(e); $("#app").innerHTML = X.panne(); }
  $("#app").dataset.v = v; document.title = (TITRES[v] || $("#app h1")?.textContent || "Ma cave") + (v === "cave" ? "" : " · Ma cave");
  if (meme) document.querySelectorAll("#app details").forEach(d => { if (ouverts.includes(nomVolet(d))) d.open = true; if (fermes.includes(nomVolet(d))) d.open = false; });
  if (v === "reglages" && E.scriptV === undefined) verifierScript(); if (v === "partager") peindreCarte(); if (v === "vins") X.liste(); if (v === "cave") X.trouves();
  if (brouillon?.h === h) { const f = $(`form[data-f="${brouillon.f}"]`); if (f) { for (const k in brouillon.v) if (f.elements[k]) f.elements[k].value = brouillon.v[k]; f.querySelectorAll("input[type=checkbox]").forEach(x => x.checked = x.name in brouillon.v); peindre(f); } }
  if (v !== "modifier" && v !== "cadrer") E.gf = null;
  const onglet = { vin: "vins", boissons: "vins", achats: "vins", envie: "vins", reservations: "vins", imprimer: "reglages", partager: "vins", modifier: "vins", sortie: "accueil", casier: "cave", casiers: "cave", inventaire: "cave", sansan: "vins", portrait: "cave", stats: "cave", composition: "cave", serie: "cave", photos: "cave", bilan: "cave", reglage: "cave", choisir: "cave", note: "vins", journal: "vins", cadrer: "ajout", apropos: "reglages", aide: "ajout" }[v] ?? v;
  $("#nav").innerHTML = [["accueil", "Accueil", "home"], ["vins", "Bouteilles", "wine"], ["ajout", "Scanner", "cam"], ["cave", "Cave", "rack"], ["reglages", "Compte", "compte"]].map(([k, l, i]) => `<a href="#${k}"${k === "ajout" ? ' class="cam"' : k === "reglages" ? ' class="lg"' : ""}${onglet === k ? ' aria-current="page"' : ""}>${k === "ajout" ? `<i>${ic(I[i])}</i>` : ic(I[i])}${l}</a>`).join("");
  voletStats(v); ajuster(); if (h === dernier && $(".chips")) $(".chips").scrollLeft = cx;
  let haut = meme ? y : 0;
  if (!meme && dernier && !remplace) { hauteurs.set(dernier, y); if (pile.at(-1) === h) { pile.pop(); haut = hauteurs.get(h) || 0; } else { pile.push(dernier); if (pile.length > 40) pile.shift(); } }
  scrollTo(0, haut);
  // Le lecteur d'écran et le clavier suivent : même bouton après un rafraîchissement, titre après un changement d'écran.
  if (meme) { if (actif && document.activeElement === document.body) try { $(actif)?.focus({ preventScroll: true }); } catch { } } else if (dernier) { const t = $("#app h1"); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
  const o = $(".ring"); if (v === "casier" && o) { const b = o.getBoundingClientRect(); if (b.bottom > innerHeight - 300 || b.top < 0) scrollBy(0, b.top - (innerHeight - 300) / 2); }
  dernier = h;
}
/** Ouvre le volet de ce nom s'il le faut, et amène un résultat à l'écran. */
function montrer(sel, volet) {
  if (volet) document.querySelectorAll("#app details").forEach(d => { if (nomVolet(d) === volet) { d.open = true; d.dataset.vise = 1; } });
  const e = $(volet ? "#app details[data-vise]" : sel); if (e) { delete e.dataset.vise; e.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
}
const aller = h => { if (decodeURIComponent(location.hash) === "#" + h) dessiner(); else location.hash = h; };
function peindre(f) { if (!f.elements.w || !f.elements.o) return; f.querySelectorAll("[data-a=etoile]").forEach(b => (b.classList.toggle("on", +b.dataset.v <= +f.elements.n.value), b.setAttribute("aria-pressed", b.dataset.v === f.elements.n.value))); f.querySelectorAll("[data-a=moment]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === f.elements.q?.value)); f.querySelectorAll("[data-a=choix]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === f.elements[b.dataset.n].value)); }
const noter = f => { if (!["cle", "google", "relais", "mini"].includes(f.dataset.f)) brouillon = { h: route().join(""), f: f.dataset.f, v: Object.fromEntries(new FormData(f)) }; };
let minuteur, defaire = null;
function dit(m, u) { defaire = u || null; const t = $("#toast"); t.textContent = m; $("#voix").textContent = m; if (u) { const b = document.createElement("button"); b.textContent = "Annuler"; b.dataset.a = "annuler"; t.append(b); } t.hidden = false; clearTimeout(minuteur); minuteur = setTimeout(() => t.hidden = true, u ? 10000 : Math.max(2800, m.length * 65)); }

// ---------- Photos
async function charger(fichier) {
  const u = URL.createObjectURL(fichier), i = new Image(); i.src = u; await i.decode();
  // Une version moyenne pour lire et envoyer à l'IA, une grande (g) pour recadrer l'étiquette sans la rendre floue.
  const reduire = m => { const k = Math.min(1, m / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height); return { src: c.toDataURL("image/jpeg", .85), w: c.width, h: c.height }; };
  const p = reduire(1400); if (Math.max(i.width, i.height) > 1600) p.g = reduire(2600); URL.revokeObjectURL(u); return p;
}
async function decouper(src, x, y, cote, taille = 480) {
  const i = new Image(); i.src = src; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = taille; const g = c.getContext("2d");
  g.fillStyle = "#26382b"; g.fillRect(0, 0, taille, taille); g.imageSmoothingQuality = "high"; g.drawImage(i, x, y, cote, cote, 0, 0, taille, taille); return c.toDataURL("image/jpeg", .8);
}
/** Étiquette détourée à partir du contour vu par l'IA ; rien si ce contour n'est pas crédible. */
async function decoupe(q, contour, max, lumiere = R.lumiere !== 0) { const p = q.g || q, P = contour?.map(([x, y]) => [x * p.w, y * p.h]); try { return contourValable(P, p.w, p.h) ? await redresser(p.src, P, max, { lumiere }) : ""; } catch { return ""; } }
/** RÈGLE DES PHOTOS, la même pour toutes les boissons, devant comme derrière, partout dans l'appli : l'étiquette est détourée et redressée.
    Le contour vu pendant la lecture d'abord, sinon l'IA le cherche seul, sinon un simple recadrage droit autour de l'étiquette. « » si rien n'est trouvé. K : contour retenu. */
async function etiquetteNette(p, contour, face = "devant", max) {
  let net = await decoupe(p, contour, max); if (net) return { net, K: contour }; let K = null;
  if (cle() && navigator.onLine) try { K = await situer(p.src, cle(), face); net = await decoupe(p, K, max); if (net) return { net, K }; } catch { }
  for (const c of [K, contour]) { const q = p.g || p, R = c && enveloppe(c.map(([x, y]) => [x * q.w, y * q.h]), q.w, q.h), k = R?.map(([x, y]) => [x / q.w, y / q.h]); net = k ? await decoupe(p, k, max) : ""; if (net) return { net, K: k }; }
  return { net: "", K: null };
}
/** Carré simple : autour de l'étiquette si l'IA l'a située, sinon au centre. */
function carre(p, contour) {
  const m = Math.min(p.w, p.h), X = contour?.map(q => q[0] * p.w), Y = contour?.map(q => q[1] * p.h), a = contour && [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
  const bon = a && a.every(Number.isFinite) && Math.max(a[1] - a[0], a[3] - a[2]) > m * .1, c = bon ? Math.min(m, Math.max(a[1] - a[0], a[3] - a[2]) * 1.06) : m, cx = bon ? (a[0] + a[1]) / 2 : p.w / 2, cy = bon ? (a[2] + a[3]) / 2 : p.h / 2;
  return decouper(p.src, Math.max(0, Math.min(p.w - c, cx - c / 2)), Math.max(0, Math.min(p.h - c, cy - c / 2)), c);
}
function ajuster() { const f = $("#crop"), c = E.cadre; if (!f || !c) return; const k = c.z / Math.min(c.w, c.h), w = c.w * k, h = c.h * k, mx = (w - 1) / 2, my = (h - 1) / 2; c.x = Math.max(-mx, Math.min(mx, c.x)); c.y = Math.max(-my, Math.min(my, c.y)); const n = f.clientWidth, i = f.firstElementChild; i.style.width = w * n + "px"; i.style.transform = `translate(calc(-50% + ${c.x * n}px),calc(-50% + ${c.y * n}px))`; }
const cadrer = (p, id, S = {}) => { E.cadre = { ...p, z: 1, x: 0, y: 0, id, ...suite(S) }; aller("cadrer"); };
/** Les photos qui attendent derrière celle de devant : p2, p3 et p4. */
const suite = ({ p2, p3, p4 }) => ({ p2, p3, p4 }), prochaine = A => [2, 3, 4].find(n => A["p" + n]);
const cle = () => etat.reg.ia?.v, neuf = () => ({ n: "", y: 0, c: "", r: "", f: 0, t: 0, b: 0, cl: 75 });

/** Tous les vins connus, même ceux qui ont été bus. */
const connus = () => { const S = new Set(C.toutes().map(b => b.w)); return [...S].map(C.vin).filter(w => w && !w.todo); };
/** Code-barres connu : un vin de la cave, même bu, ou une bouteille repérée en magasin. */
const parCode = c => c ? [...connus(), ...envies(C)].filter(w => w.ean.includes(c)) : [];
const imageDe = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
/** Code nouveau : Open Food Facts, puis des pages du web où ce numéro est écrit. Le résultat est gardé sur l'appareil.
    Renvoie la proposition, ou rien. Une panne n'est pas gardée : le code sera cherché de nouveau. */
async function chercherCode(c) {
  const vu = R.codes?.[c]; if (vu) return vu.e === "trouve" ? vu : null; if (!navigator.onLine || E.codeLit === c) return null; E.codeLit = c; let x = null;
  try { x = await chercherProduit(c); } catch { }
  const conf = lireRelais(etat.reg.rl?.v);
  if (x?.e !== "trouve" && x?.e !== "autre" && conf && cle()) try { const L = avecCode(await pages(conf, { n: c }, "code"), c); x ||= { e: "inconnu" }; if (L.length) { const y = await nommer(c, L, cle()); if (y.n && y.p && !vague(y.n) && nomProuve(y.n, y.p)) x = { e: "trouve", n: y.n, c: y.c, s: y.p.t, u: y.p.u }; } } catch { }
  if (x) garderReglages({ codes: Object.fromEntries([...Object.entries(R.codes || {}), [c, x]].slice(-300)) });
  if (E.codeLit === c) E.codeLit = ""; if (E.code === c && route()[0] === "ajout" && !E.ajout && !$("#lecteur").open) dessiner(); return x?.e === "trouve" ? x : null;
}
/** Code-barres lu : le vin est connu, ou bien on retient le code pour la photo qui suit. */
function codeLu(c, photos) {
  const L = parCode(c); E.code = L.length ? "" : c;
  if (!L.length) chercherCode(c); if (L.length) { E.ajout = { w: neuf(), code: c, trouve: L.map(w => w.id), ...photos }; dernier = ""; if (L.length === 1) { reconnue(L[0].id); if (photos) lireVues(photos, L[0].id); return; } }
  if (route()[0] === "ajout") dessiner(); else aller("ajout");
}
/** Ouvre la fiche de la bouteille reconnue. E.vu garde la photo et la fiche d'avant, pour pouvoir revenir en arrière. an : il dit que c'est une autre année, que la photo ne donne pas. */
function reconnue(id, an = 0) {
  const a = E.ajout, avant = C.vin(id); if (!a || !avant) return;
  // Une photo qui montre une autre année ne va pas sur cette fiche : l'étiquette prévaut.
  const autre = !!an || !!(a.w.y && a.w.y !== avant.y); retenir(id, autre); const w = C.vin(id);
  E.vu = { id, a, avant, autre, an, photo: w.ph !== avant.ph, code: w.ean.length > avant.ean.length, lot: (w.nl || []).length > (avant.nl || []).length }; E.ajout = null; fermerLecteur();
  const h = (estEnvie(C, w) ? "envie-" : "vin-") + id; if (route()[0] === "ajout") location.replace("#" + h); else aller(h);
}
/** « Ce n'est pas elle » : la fiche ouverte redevient comme avant, et la photo revient à l'écran d'ajout. */
function oublierVu() {
  const v = E.vu, w = v && C.vin(v.id); if (!v) return null; E.vu = null;
  v.non = 1; const x = w && v.dos ? serie.remettre(w, v.dos) : w;
  if (w && (v.photo || v.code || v.dos || v.lot)) C.poser([["vins", { ...x, ...(v.photo ? { ph: v.avant.ph, pf: v.avant.pf, pw: v.avant.pw } : {}), ...(v.code ? { ean: x.ean.filter(c => c !== v.a.code) } : {}), ...(v.lot ? { nl: v.avant.nl } : {}) }]]);
  return v;
}
/** Le dos peut être pris tout de suite, pendant la lecture de devant. Il est lu dès qu'on sait de quelle bouteille il s'agit. */
function dosPris(p, A, n) { if (!A || E.ajout !== A) return; n ||= placeLibre(A.w, k => A["p" + k] || A.enc === +k); if (!n) return dit("Les quatre photos sont déjà prises."); A["p" + n] = p; suiteDos(); }
/** Une seule lecture à la fois : sans cela, deux photos pourraient viser la même place et l'une se perdrait. */
let filVues = Promise.resolve();
const enFile = f => filVues = filVues.then(f).catch(e => expliquer(e));
/** Des photos de plus pour une fiche : chacune prend la première place libre, l'une après l'autre. */
const ajouterVues = (P, id) => enFile(async () => { const vu = E.vu?.id === id ? E.vu : null; for (const p of P) { if (vu?.non || !C.vin(id)) return; const n = placeLibre(C.vin(id)); if (!n) return dit("Les quatre photos sont déjà prises."); await photoDos(p, id, n); } });
async function suiteDos() {
  const A = E.ajout; if (!A || !prochaine(A)) return; if (A.attend || A.trouve?.length || A.lit) return dessiner(); A.lit = 1;
  return enFile(async () => { try { for (let n; n = prochaine(A);) { const p = A["p" + n], id = E.ajout === A ? "" : A.id; if (id === undefined) break; A["p" + n] = null; A.enc = n; await photoDos(p, id, n); A.enc = 0; } } finally { A.lit = A.enc = 0; } });
}
/** Les photos suivantes d'une bouteille déjà connue, sauf si « Ce n'est pas elle » est touché entre les deux. */
function lireVues(S, id) { const vu = E.vu?.id === id ? E.vu : null, V = suite(S); return enFile(async () => { for (const n of [2, 3, 4]) if (V["p" + n] && !vu?.non) await photoDos(V["p" + n], id, n); }); }
/** L'appareil photo est ouvert pour le dos : on ne change pas d'écran sous ses doigts. */
const viseFini = async A => { while (A.vise && (ouvre || $("#lecteur").open)) await attendre(150); };
/** Deux à quatre photos choisies ensemble : l'IA dit laquelle est devant. Sans elle, c'est la première sans code-barres, presque toujours imprimé derrière. */
async function rangerPhotos(P) {
  let i = -1; if (cle() && navigator.onLine) try { dit("Je regarde laquelle est devant…"); i = (await trierPhotos(await Promise.all(P.map(miniature)), cle())).indexOf("a"); } catch { }
  if (i < 0) for (let k = 0; k < P.length && i < 0; k++) if (!(await codes(await imageDe(P[k].src))).length) i = k;
  $("#toast").hidden = true; const [p] = P.splice(Math.max(0, i), 1); return photographier(p, { p2: P[0], p3: P[1], p4: P[2] });
}
async function photographier(p, S = {}) {
  const V = suite(S); let c; for (const q of [p, V.p2, V.p3, V.p4]) if (q && !c) [c] = await codes(await imageDe(q.src));
  if (c) { if (parCode(c).length && c !== E.code) return codeLu(c, V.p2 && await (async () => { const { net } = await etiquetteNette(p); return { ph: net || await carre(p), pf: !!net, ...V }; })()); E.code = c; chercherCode(c); }
  if (!cle() || !navigator.onLine) return cadrer(p, "", V);
  const debut = Date.now(), A = E.ajout = { attend: 1, src: p.src, p, ...V, code: E.code, w: neuf() }; dessiner();
  try {
    const l = await lireEtiquette(p.src, cle()); if (E.ajout !== A) return;
    if (!l.n && R.codes?.[E.code]?.e === "trouve") Object.assign(l, { n: R.codes[E.code].n, c: l.c || R.codes[E.code].c }); if (!l.n) throw new Error("ia");
    const secs = Math.max(1, Math.round((Date.now() - debut) / 1000)), brut = await carre(p, l.contour), { net } = await etiquetteNette(p, l.contour);
    await viseFini(A); if (E.ajout !== A) return; const { contour, ...w } = l; Object.assign(A, { attend: 0, lu: 1, secs, brut, net, ph: net || brut, pf: !!net, code: E.code, trouve: ressemblances(l, [...connus(), ...envies(C)]).map(w => w.id), w: { ...A.w, ...w } }); dernier = "";
    const sur = serie.decider(l, [], [...connus(), ...envies(C)], () => 1).w; if (sur && (l.y || A.trouve.length < 2)) { reconnue(sur); lireVues(A, sur); return; } dessiner(); suiteDos();
  } catch (e) { await viseFini(A); if (E.ajout !== A) return; E.ajout = null; cadrer(p, "", A); expliquer(e, () => { E.cadre = null; aller("ajout"); photographier(p, A); }); }
}
/** Étiquette arrière en petit : elle sert de souvenir, son texte est déjà lu sur la grande photo. Environ 20 Ko, car tout le fichier part à chaque synchronisation. */
async function petite(src) {
  const i = await imageDe(src), c = document.createElement("canvas"); let k = Math.min(1, 720 / Math.max(i.width, i.height)), r = "";
  for (const q of [.6, .45, .35, .3]) { c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); r = c.toDataURL("image/webp", q); if (!r.startsWith("data:image/webp")) r = c.toDataURL("image/jpeg", q); if (r.length < 4e4) break; k *= .88; } return r;
}
/** Étiquette arrière recadrée le long de ses bords, comme celle de devant. Rien si le contour vu n'est pas crédible. */
const dosNet = async (p, contour) => { const { net: x } = await etiquetteNette(p, contour, "dos", 720); return x ? petite(x) : ""; };
/** La fiche avec ce que dit le dos. Un vide est rempli, une contradiction devient une question. */
function avecDos(w, d, c, net, entier) {
  if (d?.nl) w = { ...w, nl: joindreLots(w.nl, d.nl) };
  const n = { ...w, to: net || entier, tp: net ? 1 : 0, ean: [...new Set([...(w.ean || []), ...(c ? [c] : [])])] };
  if (d && w.zb) { if (Object.values(d.dos).some(Boolean)) n.dos = d.dos; Object.assign(n, completerBoisson(n, { tk: d.dos, ...d })); n.zb.dl = 1; n.qs = questions(n, { deg: d.dos.deg, cl: d.cl ? d.cl + " cl" : "", zt: d.zb?.g === w.zb.g && d.zb.t !== "autre" ? sorte(d).l : "" }, { t: "Le dos de la bouteille" }); if (d.acc.length) n.acc = [...new Set([...d.acc, ...(w.acc || [])])].slice(0, 9); return n; }
  if (w.zb) n.zb = { ...w.zb, dl: 0 }; // photo changée, pas encore lue
  if (d) { n.si = fondre(w.si, d.si, w.c); if (Object.values(d.dos).some(Boolean)) { n.dos = d.dos; n.qs = questions(n, { cep: d.dos.cep, deg: d.dos.deg }, { t: "Le dos de la bouteille" }); } if (d.acc.length) n.acc = [...new Set([...d.acc, ...(w.acc || [])])].slice(0, 9); if (d.t && !["moi", "web"].includes(w.fe)) Object.assign(n, { f: d.f, t: d.t, tw: null, fe: "dos", fx: "" }); }
  return n;
}
/** Photo du dos : code-barres lu sur l'appareil, texte lu par l'IA. id : fiche existante, sinon l'ajout en cours. */
async function photoDos(p, id, rang = 2) {
  const trois = rang > 2, place = VUES[rang], nom = { 2: "le dos", 3: "la troisième photo", 4: "la quatrième photo" }[rang];
  // La photo a pu être prise pendant que l'appli ouvrait la fiche reconnue : elle va sur cette fiche.
  if (!id && !E.ajout && E.vu) id = E.vu.id; let A = id ? null : E.ajout; if (!id && !A) return; const vu = id && E.vu?.id === id ? E.vu : null; if (vu) { vu.a["p" + rang] = p; vu.w0 ||= C.vin(id); } const entier = await petite(p.src); let net = ""; E.dosLit = id || ""; let [c] = await codes(await imageDe(p.src)), d = null, m = "";
  if (A) { A.dos = "cours"; garderForm(); dessiner(); } else dit(trois ? `Lecture de ${nom}…` : "Lecture du dos…");
  if (cle() && navigator.onLine) try { d = await lireDos(p.src, cle(), (A ? A.w : C.vin(id))?.c, (A ? A.w : C.vin(id))?.zb); c ||= code13(d.code); net = trois && d.v === 0 ? "" : await dosNet(p, d.contour); } catch (e) { m = dire(e); expliquer(e, () => photoDos(p, id, rang)); }
  E.dosLit = ""; if (vu?.non) return; if (A && E.ajout !== A) { if (!A.id) return; id = A.id; A = null; } // ajoutée avant la fin de la lecture
  // Ce qui est en train d'être saisi compte comme noté : le dos ne remplit que le reste.
  const fa = A && $("form[data-f=ajout]"); if (fa) { A.w = lireForm(fa, A.w); brouillon = null; } else if (A && brouillon?.f === "ajout") for (const k in brouillon.v) if (!brouillon.v[k]) delete brouillon.v[k];
  const w = A ? A.w : C.vin(id); if (!w) return; const n = avecDos(w, d, c, net, entier), plus = w.zb ? gagne(w, n) : [];
  if (trois) { Object.assign(n, { to: w.to, tp: w.tp, [place]: net || entier }); if (w.dos && n.dos) n.dos = Object.fromEntries(Object.keys({ ...n.dos, ...w.dos }).map(k => [k, w.dos[k] || n.dos[k] || ""])); if (w.zb) n.zb.dl = w.zb.dl; }
  const lu = [net ? "la photo recadrée" : "la photo", c && "code-barres", d && Object.values(d.dos).some(Boolean) && "infos du dos", d?.nl && "numéro de lot"].filter(Boolean); m ||= plus.length ? `Complété avec ${nom} : ${plus.join(", ")}.` : "Retenu : " + lu.join(", ") + ".";
  const qr = await lireQr([p]); if (qr && n.qr?.u !== qr) { n.qr = { u: qr }; lu.push("QR code"); m = m.replace(/\.$/, ", QR code."); }
  if (!A) { const fm = brouillon?.f === "modifier" && $("form[data-f=modifier]"); if (fm) for (const k in brouillon.v) if (intact(fm.elements[k], brouillon.v[k])) delete brouillon.v[k]; const u = lu.length && C.poser([["vins", n]]); if (vu && u) vu.dos = serie.ecart(vu.w0, C.vin(id)); if (qr) lireQrs(); dessiner(); if (d && lu.length && !vu && !w.zb && !trois && route()[1] === id) montrer("", "Au dos de la bouteille"); return $("#souci").open ? undefined : dit(m, u || undefined); }
  A.dos = lu.length ? "lu" : ""; if (!trois) A.dosV = net ? { net, entier } : null; A.w = n; if (c) A.code = c; dessiner(); if (!$("#souci").open) dit(m);
}
/** Champ que personne n'a touché : il peut recevoir la valeur lue. */
const intact = (e, v) => !e?.type ? !v : e.type === "checkbox" ? false : e.type.startsWith("select") ? v === ([...e.options].find(o => o.defaultSelected) || e.options[0])?.value : v === e.defaultValue;
const garderForm = () => { const f = $("form[data-f=ajout]"); if (f) noter(f); };

// ---------- Lecteur de codes-barres
let flux = null, prendre = null, seance = 0, ouvre = false, objectifs = [];
const piste = () => flux?.getVideoTracks()[0], capacites = () => { try { return piste()?.getCapabilities?.() || {}; } catch { return {}; } };
const regler = async o => { try { await piste().applyConstraints({ advanced: [o] }); return true; } catch { return false; } };
/** Ouvre un objectif et demande la mise au point continue. Renvoie vrai si l'objectif sait la faire. */
async function filmer(id) {
  flux?.getTracks().forEach(t => t.stop()); flux = null; const v = $("#lvid");
  const f = await navigator.mediaDevices.getUserMedia({ video: { ...(id ? { deviceId: { exact: id } } : { facingMode: "environment" }), width: { ideal: 1920 }, height: { ideal: 1080 } } });
  flux = f; v.srcObject = f; await v.play().catch(() => { });
  // Sur Android, les capacités de l'objectif n'arrivent parfois qu'après les premières images.
  for (let i = 0; i < 6 && !capacites().focusMode && flux === f; i++) await attendre(80);
  return !!capacites().focusMode?.includes("continuous") && await regler({ focusMode: "continuous" });
}
/** Caméras arrière du téléphone, l'objectif principal d'abord : sur Android c'est le plus petit numéro, « camera2 0 ».
    Les suivants sont le grand-angle, souvent sans mise au point, et le téléobjectif, flou de près. */
const numero = d => +(/camera2? (\d+)/.exec(d.label)?.[1] ?? 99);
const arrieres = async () => { try { return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput" && /back|rear|environment|arri[eè]re/i.test(d.label)).sort((a, b) => numero(a) - numero(b)); } catch { return []; } };
function boutonsCamera() {
  const c = capacites(), i = objectifs.findIndex(d => d.deviceId === piste()?.getSettings?.().deviceId);
  $("#llampe").hidden = !c.torch; $("#llampe").setAttribute("aria-pressed", "false"); $("#lzoom").hidden = !(c.zoom?.max >= 2); $("#lzoom").setAttribute("aria-pressed", "false");
  $("#lobj").hidden = objectifs.length < 2; $("#lobj").textContent = `Objectif ${i + 1 || 1} sur ${objectifs.length}`;
}
/** Ouvre l'appareil photo. vu(code) est appelé pour chaque code lu deux fois de suite ; le lecteur se ferme si vu() renvoie vrai.
    photo(p), facultatif, reçoit l'image quand on touche le déclencheur : code-barres et étiquette sur le même écran. */
async function lecteur(vu, photo, message = "Place le code-barres dans le cadre.") {
  const d = $("#lecteur"), v = $("#lvid"); if (flux || d.open || ouvre) return; ouvre = true; const n = ++seance, fini = () => n !== seance; $("#lmsg").textContent = "J'ouvre l'appareil photo…"; preparerSon(); $("#lson").setAttribute("aria-pressed", R.son !== 0); for (const i of ["lok", "linfo", "lobj", "lzoom", "llampe", "lphoto", "lgal", "lapp", "lvif", "lserie", "lscan"]) $("#" + i).hidden = true; d.showModal();
  try {
    let net; try { net = await filmer(R.objectif); } catch (e) { if (!R.objectif || e.name === "NotAllowedError") throw e; garderReglages({ objectif: "" }); net = await filmer(); }
    objectifs = await arrieres();
    // Certains téléphones donnent d'abord le grand-angle, à distance fixe : on passe à l'objectif principal, sinon au premier qui fait la mise au point.
    if (!R.objectif && objectifs.length > 1) {
      const premier = piste()?.getSettings?.().deviceId, essais = objectifs.filter(o => o.deviceId !== premier && (!net || numero(o) < numero(objectifs.find(x => x.deviceId === premier) || o))); let bon = "";
      for (const o of essais.slice(0, 4)) if (fini()) break; else if (await filmer(o.deviceId).catch(() => false)) { bon = o.deviceId; break; }
      if (bon) garderReglages({ objectif: bon }); else if (essais.length && !fini()) await filmer(premier);
    }
  } catch (e) { flux?.getTracks().forEach(t => t.stop()); flux = null; if (fini()) return; fermerLecteur(); E.sansCam = e.name || 1; if (route()[0] === "ajout") return dessiner(); return dit(e.name === "NotFoundError" ? "Aucun appareil photo trouvé sur cet appareil." : "L'appli n'a pas accès à l'appareil photo. Autorise-le dans le navigateur."); } finally { ouvre = false; }
  if (fini()) { flux?.getTracks().forEach(t => t.stop()); flux = null; return; } prendre = photo || null; $("#lphoto").hidden = !photo; $("#lgal").hidden = !photo || !!photo.suite; if (photo?.suite) vifPeindre(); $("#lapp").hidden = !photo || !matchMedia("(pointer:coarse)").matches; boutonsCamera(); const m = capacites().focusMode;
  if (!photo?.suite) $("#lmsg").textContent = message + (m?.includes("single-shot") ? " Si c'est flou, touche l'image." : photo && !m?.includes("continuous") && !$("#lapp").hidden ? " Si c'est flou, ouvre plutôt l'appareil photo du téléphone." : ""); let avant = "";
  while (!fini() && d.open) { const [c] = v.videoWidth ? await codes(v) : []; if (fini()) return; photo?.voit?.(c); if (c && c === avant) { if (!photo?.suite) { navigator.vibrate?.(60); bip("code"); } avant = ""; if (await vu(c)) { if (!fini()) fermerLecteur(); return; } await attendre(1200); } else avant = c || ""; await attendre(120); }
}
function fermerLecteur() { seance++; flux?.getTracks().forEach(t => t.stop()); flux = prendre = null; $("#lvid").srcObject = null; if ($("#lecteur").open) $("#lecteur").close(); }
/** Toucher l'image : mise au point à cet endroit, puis retour à la mise au point continue. */
$("#lvid").addEventListener("click", async e => {
  const c = capacites(), v = e.target, b = v.getBoundingClientRect(), k = Math.max(b.width / v.videoWidth, b.height / v.videoHeight), borne = x => Math.min(1, Math.max(0, x)); if (!c.focusMode?.includes("single-shot")) return;
  const f = flux, i = $("#lpoint"); i.style.left = e.clientX - b.left + "px"; i.style.top = e.clientY - b.top + "px"; i.hidden = false;
  const p = { x: borne(((e.clientX - b.left - b.width / 2) / k + v.videoWidth / 2) / v.videoWidth), y: borne(((e.clientY - b.top - b.height / 2) / k + v.videoHeight / 2) / v.videoHeight) };
  await regler({ ...(c.pointsOfInterest || "pointsOfInterest" in navigator.mediaDevices.getSupportedConstraints() ? { pointsOfInterest: [p] } : {}), focusMode: "single-shot" }) || await regler({ focusMode: "single-shot" }); await attendre(2500); i.hidden = true; if (flux === f && c.focusMode.includes("continuous")) regler({ focusMode: "continuous" });
});
/** Photo prise par l'appareil lui-même, mise au point comprise. Rien si le téléphone tarde ou refuse. */
async function photoBrute() {
  if (!globalThis.ImageCapture || !piste()) return null;
  try { return await Promise.race([new ImageCapture(piste()).takePhoto(), attendre(3000).then(() => null)]); } catch { return null; }
}
const vraiePhoto = async () => { const b = await photoBrute(); try { return b ? await charger(b) : null; } catch { return null; } };
/** Ce que l'appareil photo sait faire ici, à envoyer en capture d'écran si l'image reste floue. */
async function infosCamera() {
  const c = capacites(), r = piste()?.getSettings?.() || {}; let m = ""; try { m = (await navigator.userAgentData.getHighEntropyValues(["model", "platformVersion"])); m = `${m.model || "?"}, Android ${m.platformVersion || "?"}`; } catch { }
  return [`Ma cave ${VERSION}`, `Appareil : ${m || "non précisé"}`, `Navigateur : ${/(?:SamsungBrowser|Firefox|Edg\w*|Chrome|Version)\/[\d.]+/.exec(navigator.userAgent)?.[0] || "?"}`, `Objectif : ${piste()?.label || "?"}`, `Image : ${r.width || "?"} × ${r.height || "?"}`, `Mise au point : ${r.focusMode || "?"} (possible : ${c.focusMode?.join(", ") || "aucune indiquée"})`, `Distance : ${c.focusDistance ? `${r.focusDistance ?? "?"} (${c.focusDistance.min} à ${c.focusDistance.max})` : "non indiquée"}`, `Zoom : ${c.zoom ? `${c.zoom.min} à ${c.zoom.max}` : "non"}`, `Photo directe : ${globalThis.ImageCapture ? "oui" : "non"}`, `Objectifs arrière : ${objectifs.length}`, ...objectifs.map(o => "  " + o.label)].join("\n");
}
// Le geste retour d'Android et la touche Échap ferment la fenêtre sans passer par le bouton : il faut aussi éteindre l'appareil photo.
$("#lecteur").addEventListener("close", () => { if (!flux && !ouvre || $("#lecteur").open) return; fermerLecteur(); if (route()[0] === "ajout" && E.code) dessiner(); });
// L'appareil photo du téléphone a besoin de la caméra : on la lui laisse. S'il est fermé sans photo, on revient à l'écran d'avant.
$("#lphone").addEventListener("click", () => flux?.getTracks().forEach(t => t.stop()));
$("#lphone").addEventListener("cancel", () => fermerLecteur());
/** Garde seulement ce qui était visible à l'écran, réduit à la taille utile pour lire l'étiquette. */
function capture(v) {
  const L = v.videoWidth, H = v.videoHeight, b = v.getBoundingClientRect(), k = Math.max(b.width / L, b.height / H), l = Math.min(L, b.width / k), h = Math.min(H, b.height / k), r = Math.min(1, 1400 / Math.max(l, h)), c = document.createElement("canvas");
  c.width = Math.round(l * r); c.height = Math.round(h * r); c.getContext("2d").drawImage(v, (L - l) / 2, (H - h) / 2, l, h, 0, 0, c.width, c.height); return { src: c.toDataURL("image/jpeg", .85), w: c.width, h: c.height };
}
/** L'écran « Scanner » : un code connu ouvre sa fiche, un code nouveau est retenu en attendant la photo de l'étiquette. */
const scanner = () => lecteur(c => { if (parCode(c).length) { codeLu(c); return true; } if (E.code !== c) { E.code = c; $("#lmsg").textContent = "Code-barres retenu, ce vin est nouveau. Montre son étiquette et touche le bouton."; chercherCode(c).then(x => { if (x && E.code === c && $("#lecteur").open) { $("#lmsg").textContent = `Ce serait : ${x.n}. Montre l'étiquette pour vérifier et lire l'année, ou confirme.`; $("#lok").hidden = false; } }); } return false; }, photographier, "Montre l'étiquette et touche le bouton. Un code-barres se lit tout seul.");

// ---------- Inventaire : gardé sur cet appareil jusqu'à la fin.
const garderInv = () => garderReglages({ inv: R.inv });
/** Choix entre plusieurs vins, ou pointage direct s'il n'y en a qu'un. Renvoie le message, ou rien s'il faut choisir. */
function invVu(L, code) {
  const S = [...new Map(L.flatMap(w => freres(C, w)).map(w => [w.id, w])).values()]; if (S.length !== 1) { E.ic = { L: S.map(w => w.id), code }; dessiner(); return ""; }
  return invPointer(S[0].id, code);
}
function invPointer(id, code) {
  const w = C.vin(id), r = pointer(R.inv, C, id, R.inv.l); if (code && !w.ean.includes(code)) C.poser([["vins", { ...w, ean: [...w.ean, code] }]]);
  E.ic = null; E.iq = ""; garderInv(); dessiner(); return `${w.n}${w.y ? " " + w.y : ""} : ${{ ici: "pointée.", ailleurs: "pointée, elle était notée ailleurs.", plus: "une de plus que prévu." }[r]}`;
}
async function invPhoto(p) {
  const [c] = await codes(await imageDe(p.src)), K = c ? parCode(c).filter(w => C.enCave(w.id).length) : []; let m;
  if (K.length) m = invVu(K, c);
  else if (!cle() || !navigator.onLine) m = "Sans réseau ou sans clé Gemini, cherche-la par son nom.";
  else { dit("Lecture de l'étiquette…"); try { const l = await lireEtiquette(p.src, cle()), L = ressemblances(l, C.fiches()); if (L.length && L[0].y === l.y && l.y) m = invPointer(L[0].id, c); else if (L.length) { E.ic = { L: L.map(w => w.id), code: c || "" }; dessiner(); } else { E.ic = { L: [], code: c || "" }; dessiner(); m = `Pas dans ta cave : ${l.n || "étiquette illisible"}. Cherche-la par son nom.`; } } catch (e) { expliquer(e, () => invPhoto(p)); } }
  if (m) dit(m); else $("#toast").hidden = true;
}

/** Étiquettes photographiées sans réseau. */
let lecture = false;
async function lireEnAttente() {
  if (lecture || !cle() || !navigator.onLine) return; lecture = true;
  try {
    for (const w of [...C.vins(), ...envies(C)].filter(w => w.todo && w.ph)) {
      const l = await lireEtiquette(w.ph, cle()), i = new Image(); i.src = w.ph; await i.decode(); const { net } = await etiquetteNette({ src: w.ph, w: i.width, h: i.height }, l.contour), a = C.vin(w.id); if (!a?.todo) continue;
      const V = [a.to, a.tr, a.tq].filter(Boolean), d = V.length && l.n ? await lireDos(V.length > 1 ? V : V[0], cle(), l.c, l.zb) : null; if (!C.vin(w.id)?.todo) continue; // le dos photographié en même temps
      if (!l.n) { C.poser([["vins", { ...a, n: "Étiquette illisible", todo: 0 }]]); continue; }
      const lu = { ...a, n: l.n, y: l.y, c: l.c, r: l.r, cl: l.cl, acc: l.acc, tk: l.tk, vg: l.vg, ...(l.nl ? { nl: l.nl } : {}), ...(l.zb ? { zb: l.zb } : {}), ...(net ? { ph: net, pf: 1 } : {}), todo: 0 }; C.poser([["vins", d ? { ...avecDos(lu, d, code13(d.code), "", a.to), tp: a.tp } : lu]]); ficheAuto(w.id, w.sh ? 1 : 0); dit("Étiquette lue : " + l.n); if (!saisie()) dessiner();
    }
  } catch { } finally { lecture = false; }
}

// ---------- Apogée et prix
/** Ce que l'appli sait déjà sans rien demander : les autres fiches de la cave, puis le nom du vin et son appellation. */
const enrichir = w => deduire(heriter(w, connus()));
/** vues : pages déjà connues, comme celle d'un QR code. Elles ne servent qu'à prouver, jamais à estimer. */
async function completer(id, vues, auto) {
  // D'abord ce que la cave sait déjà, sans rien demander à personne.
  const u = C.vin(id), w = enrichir(u); if (JSON.stringify(w) !== JSON.stringify(u)) C.poser([["vins", w]]);
  const conf = vues || auto === 2 ? null : lireRelais(etat.reg.rl?.v); let r, panne = "", code = "", primes = null;
  // Relais d'abord. Sinon, recherche de Google si la clé y a droit (refus retenu un mois). Sinon, avis de l'IA.
  if (vues) { r = await synthese(w, vues, cle()); if (!r.web) Object.assign(r, { f: 0, t: 0, tw: null }); if (r.te) r.fiche.tk.cep = ""; if (!r.fk) Object.assign(r, { si: null, r: "", fiche: { tk: { app: "", cep: "", deg: "", srv: "", car: "" }, vg: { nom: "", com: "", txt: "", url: "" }, sav: [] } }); r.lus = []; }
  else if (conf) { let L; try { L = await rassembler(conf, w, await verifierScript(), { jours: auto ? 30 : 1 }); } catch (e) { if (e.message !== "relais") throw e; e.dite = PANNES[e.relais] || PANNES.panne; if (auto && (w.t || w.tw)) throw e; panne = PANNES[e.relais] || PANNES.panne; code = e.relais === "jour" ? "jourRelais" : e.relais || "panne"; } if (L?.v) primes = primesDans(w, L); if (L?.length) try { r = await synthese(w, L, cle()); } catch (e) { const a = C.vin(id); /* déjà prouvées sans l'IA : elles restent */ if (a && primes && a.y === w.y) C.poser([["vins", { ...a, or: joindre(a.or, primes), od: Date.now() }]]); throw e; } }
  else if (auto !== 2 && !(R.sansWeb > Date.now())) try { r = await chercher(w, cle()); } catch (e) { if (e.message !== "indispo") throw e; garderReglages({ sansWeb: Date.now() + 30 * 864e5 }); }
  r ||= await estimer(w, cle()); const a = C.vin(id); if (!a) return null; if ((a.y || 0) !== (w.y || 0)) return completer(id, vues, auto); /* année changée pendant la recherche : ce résultat ne vaut plus */ const n = { ...a };
  if (r.si) n.si = fondre(a.si, r.si, n.c || a.c); if (primes) Object.assign(n, { or: joindre(a.or, primes), od: Date.now() });
  if (r.avis) n.oa = r.avis;
  if (r.vu && r.fk) n.qs = questions(a, r.vu, r.fk); // une contradiction devient une question, jamais un remplacement
  const garde = (a = {}, b) => Object.fromEntries(Object.keys(b).map(k => [k, a[k] || b[k]])), plein = o => Object.values(o).some(Boolean);
  if (!n.r && r.r) n.r = r.r;
  if (r.t && r.web && a.fe === "moi" && (r.f !== a.f || r.t !== a.t)) n.po = { f: r.f, t: r.t, e: "web" }; // la sienne reste, la publiée s'affiche à côté
  // Ce qui a été saisi à la main n'est jamais remplacé.
  if (r.fk && plein(r.fiche.tk)) n.fk = r.fk;
  if (plein(r.fiche.tk) || plein(r.fiche.vg) || r.fiche.sav.length) Object.assign(n, { tk: garde(a.tk, r.fiche.tk), vg: garde(a.vg, r.fiche.vg), sav: a.sav?.length ? a.sav : r.fiche.sav, fo: r.src.length ? "web" : "est" });
  // De vrais cépages remplacent ceux qui étaient seulement habituels pour l'appellation.
  const cep = r.fiche.tk.cep; if (cep && !r.te && a.te) { n.tk = { ...n.tk, cep }; n.te = 0; } else if (cep && !a.tk.cep) n.te = r.te ? 1 : 0;
  // La période en dernier : publiée, ou estimée sur une base sûre (le vin, son année, ses cépages). Sinon, rien.
  const libre = !["moi", "dos"].includes(a.fe), sur = socle(n);
  if ((r.t || r.tw) && libre && (r.web || a.fe !== "web" && sur.ok)) Object.assign(n, { f: r.f, t: r.t, tw: r.tw || null, fe: r.web ? "web" : "est", fx: r.x });
  else if (libre && a.fe !== "web" && !sur.ok && !vues && !panne) Object.assign(n, { f: 0, t: 0, tw: null, fe: "", fx: "", fs: [] });
  n.fs = r.src.length && (r.web || !conf) ? r.src : r.lus?.length && ["est", ""].includes(n.fe || "") ? r.lus : a.fs; if (conf) { n.fo = a.fo === "web" ? "web" : "est"; if (!panne) n.fw = Date.now(); } if (vues) { if (!r.fk) n.fo = a.fo; n.qr = { u: a.qr?.u || vues[0].u, l: Date.now() }; } else n.fo ||= "est";
  // Affiché à part, avec sa page. Les prix notés par l'utilisateur ne bougent pas.
  if (r.prix && (r.prixSrc || r.src[0])) { const p = r.prixSrc || r.src[0]; if (parleDe(a, p)) n.px = nouveauPrix(a, { v: r.prix, d: Date.now(), s: p.t, u: p.u, y: r.prixAn || 0 }); }
  if (conf && !panne) n.pd = Date.now();
  return { r, panne, code, annuler: C.poser([["vins", n]]) };
}

/** Cherche un prix publié pour un vin, et ses médailles quand il le faut. Rien de prouvé : on retient la date, pas un prix deviné.
    Les médailles viennent seulement des sites des concours et des guides, sans IA. */
async function chercherCote(id, prix = true, primes = false) {
  const conf = lireRelais(etat.reg.rl?.v), w = C.vin(id); if (!conf || prix && !cle() || !w) return null;
  let L; try { const v = await verifierScript(); L = v >= 4 ? await rassembler(conf, w, v, { jours: prix ? 1 : 30 }) : await pages(conf, w, prix && primes ? "cote" : prix ? "prix" : "primes"); } catch (e) { if (e.message === "relais") e.dite = PANNES[e.relais] || PANNES.panne; throw e; }
  // Les médailles sont gardées avant de demander le prix à l'IA : si elle est occupée, cette partie n'est pas refaite.
  let a = C.vin(id), m = 0; if (a && primes && L.v) { const or = joindre(a.or, primesDans(w, L)); m = or.length - (a.or || []).length; C.poser([["vins", { ...a, od: Date.now(), or }]]); }
  if (!prix) return { m }; const p = L.length ? await prixDansPages(w, L, cle()) : null; a = C.vin(id); if (!a) return null;
  C.poser([["vins", { ...a, pd: Date.now(), ...(p ? { px: nouveauPrix(a, { ...p, d: Date.now() }) } : {}) }]]); return { p, m, avant: prixEnLigne(w) };
}
/** Le script installé sait-il chercher les médailles ? Demandé une fois par ouverture, sans dépenser de recherche. */
/** Pages des QR codes pas encore lues. Il faut le script à jour : le navigateur n'a pas le droit d'ouvrir ces pages lui-même. */
let litQr = false;
async function lireQrs() {
  const conf = lireRelais(etat.reg.rl?.v), L = C.vins().filter(w => w.qr && !w.qr.l); if (litQr || !L.length || !conf || !cle() || !navigator.onLine || R.demo || R.qrApres > Date.now()) return; litQr = true;
  try { if (((await verifierScript()) || 0) < 3) return;
    for (const { id, qr } of L) { let p; try { p = await pageQr(conf, qr.u); } catch (e) { if (e.relais === "panne") p = null; else throw e; } const w = C.vin(id); if (!w || w.qr?.u !== qr.u) continue;
      if (p?.c && parleDe(w, p)) await completer(id, [p]); else C.poser([["vins", { ...w, qr: { ...w.qr, l: Date.now() } }]]); if (!saisie()) dessiner(); await attendre(1500); }
  } catch (e) { console.warn("qr", e?.message); garderReglages({ qrApres: Date.now() + 30 * 6e4 }); } finally { litQr = false; }
}
async function verifierScript(encore) {
  const conf = lireRelais(etat.reg.rl?.v); if (!conf || !navigator.onLine || !encore && E.scriptV != null) return E.scriptV; if (E.scriptV === undefined) E.scriptV = null;
  const v = await versionScript(conf); if (v !== E.scriptV) { E.scriptV = v; if (route()[0] === "reglages" && !saisie()) dessiner(); } return v;
}
/** Retire ce qui avait été pris sur la page d'un autre vin, avant que l'appli ne sache le vérifier. */
function verifierPages() {
  if (saisie() || E.ajout || enCours || E.lotP || E.cherche || E.prix || document.querySelector("dialog[open]")) return;
  const L = C.vins().map(w => [w, nettoyer(w)]).filter(x => x[1]); if (!L.length) return; C.poser(L.map(x => ["vins", x[1]]));
  const n = L.filter(([a, b]) => a.px && !b.px).length; for (const [a, b] of L) if (a.t && !b.t) ficheAuto(a.id, 1); if (!saisie()) dessiner();
  if (n) rendu(n > 1 ? `${n} prix en ligne retirés` : "Un prix en ligne retiré", ["Ils venaient de la page d'un autre vin. L'appli vérifie maintenant que la page parle bien du même vin.", "Tes prix notés n'ont pas bougé.", "Pour les chercher à nouveau : Compte, « Recherche en ligne »."], {});
}
/** À l'ajout d'un vin, la fiche se remplit en silence : d'abord sans réseau, puis avec l'IA.
    Si l'IA n'est pas disponible, le vin attend dans R.suite et l'appli réessaie d'elle-même. */
/** Bière ou autre boisson : une recherche, puis les cases vides se remplissent. L'étiquette garde toujours le dernier mot. */
async function chercherBoisson(id, seul) {
  const conf = lireRelais(etat.reg.rl?.v), w = C.vin(id); if (!w?.zb || E.cherche || !conf || !cle() || !navigator.onLine || R.demo) return null;
  if (!((await verifierScript()) >= 4)) { if (!seul) dit("Il faut d'abord recoller le nouveau script : Compte, « Recherche en ligne »."); return null; }
  E.cherche = id; const ici = () => surFiche(id) && !saisie(), cote = !!w.sh; if (ici()) dessiner(); let x = null, K = [], u, L0;
  try { L0 = await pagesBoisson(conf, w, { jours: seul ? 30 : 1, prix: cote }); const L = tri(w, L0), D = await releverBoisson(w, L, cle()), a = C.vin(id); if (a?.zb) { const n = poserWeb(a, prouver(a, L, D)); K = gagne(a, n); u = C.poser([["vins", n]]); } }
  catch (e) { x = e; if (e.message === "relais") x.dite = PANNES[e.relais] || PANNES.panne; }
  // Repérée en magasin : le prix en ligne, pris dans les mêmes pages.
  if (!x && cote) try { const p = await prixDansPages(w, L0, cle(), { parle: parleBoisson, juste: prixDuFormat }), a = C.vin(id); if (a) C.poser([["vins", { ...a, pd: Date.now(), ...(p ? { px: nouveauPrix(a, { ...p, d: Date.now() }) } : {}) }]]); if (p) { K = [...K, "prix"]; u = undefined; } } catch (e) { x = e; }
  E.cherche = ""; if (ici()) dessiner(); if (x) { if (!seul) x.dite ? dit(x.dite) : expliquer(x, () => chercherBoisson(id)); return null; }
  if (ici()) dit(K.length ? `Trouvé en ligne : ${K.join(", ")}.` : seul ? "Rien de sûr trouvé en ligne." : "Rien de plus, ou rien de sûr, en ligne.", K.length ? u : undefined); return K;
}
/** Cette fiche est à l'écran, en entier ou dans la liste à acheter. */
const surFiche = id => ["vin-" + id, "envie-" + id].includes(route().join("-"));
function ficheAuto(id, refaire = 0) {
  const aFaire = b => !!b?.zb && !b.todo && (!b.zb.wb && manque(b) || !!b.sh && !b.pd), w = C.vin(id); if (aFaire(w)) { const tour = (n, ms = w.sh ? 2000 : 8000) => setTimeout(() => { const b = C.vin(id); if (!aFaire(b)) return; if (saisie()) tour(n); else if (E.cherche) { if (n) tour(n - 1); } else chercherBoisson(id, 1); }, ms); tour(w.sh ? 60 : 20, w.sh ? 600 : 8000); } /* le temps de lire le dos, et une à la fois */
  if (!w || w.todo || w.zb) return; /* la suite est faite pour le vin */ const h = enrichir(w); if (JSON.stringify(h) !== JSON.stringify(w)) C.poser([["vins", h]]);
  if (R.demo) return; garderReglages({ suite: [...(R.suite || []).filter(x => x.id !== id), { id, n: 0, ...(refaire ? { r: refaire } : {}) }].slice(-200) }); if (R.suiteApres > Date.now() + 2 * 6e4) return; garderReglages({ suiteApres: 0 }); viderSuite();
}
/** Une bière ou un spiritueux repéré sans réseau : son prix est cherché dès que possible, un à la fois, au plus une fois par heure s'il y a une panne. */
const essais = {};
function reprendreEnvies() {
  if (!navigator.onLine || R.demo || E.cherche || !cle() || !lireRelais(etat.reg.rl?.v)) return;
  const w = envies(C).find(w => w.zb && !w.todo && !w.pd && !(essais[w.id] > Date.now())); if (w) { essais[w.id] = Date.now() + 36e5; ficheAuto(w.id); }
}
/** Un lot : plusieurs vins à chercher, gardé sur l'appareil. Il se met en pause, reprend seul, et ne refait jamais ce qui est fait. */
const aChercher = id => due(!!lireRelais(etat.reg.rl?.v))(C.vin(id));
function enLot(ids) { ids = ids.filter(aChercher); if (!ids.length || R.demo || !cle()) return 0; garderReglages({ lot: { ids: [...new Set([...(R.lot?.ids || []).filter(C.vin), ...ids])], a: R.lot?.a || {}, p: 0 } }); viderSuite(); return ids.length; }
function finLot() {
  if (!R.lot || R.lot.ids.some(aChercher)) return; const V = R.lot.ids.map(C.vin).filter(Boolean), web = V.filter(w => w.fe === "web").length, est = V.filter(w => w.fe === "est").length; garderReglages({ lot: null }); E.maj = V.map(w => w.id);
  if (!saisie()) dessiner(); if (V.length) dit(`Recherche terminée : ${pl(web, "période")} avec une source, ${pl(est, "estimation")}.`);
}
let enCours = false;
async function viderSuite() {
  if (enCours || E.lotP || R.demo || !cle() || !navigator.onLine || R.suiteApres > Date.now()) return; enCours = true;
  const retirer = id => garderReglages({ suite: (R.suite || []).filter(x => x.id !== id) });
  // Les bouteilles qui viennent d'être ajoutées d'abord, puis le lot.
  const prochain = () => { const t = Date.now(), S = R.suite || [], x = S.find(x => !(x.a > t)); if (x) return x; const id = R.lot && !R.lot.p && R.lot.ids.find(id => !(R.lot.a?.[id] > t) && !S.some(x => x.id === id) && aChercher(id)); return id ? { id, lot: 1 } : null; };
  try {
    for (let x; navigator.onLine && cle() && !E.lotP && (x = prochain());) {
      const id = x.id, w = C.vin(id), ici = () => surFiche(id) && !saisie(); if (!w || !x.r && !aChercher(id)) { retirer(id); continue; }
      E.auto = id; if (ici()) dessiner(); let code = "", r = null; try { r = await completer(id, null, x.r === 2 ? 2 : 1); code = r?.code || ""; } catch (y) { code = y.message === "relais" ? y.relais === "jour" ? "jourRelais" : y.relais : y.message || "panne"; } E.auto = "";
      if (!code && !x.r && aChercher(id)) code = "rate"; const p = code ? reprise(code) : null;
      if (ici()) dit(!code ? "Fiche complétée." : "La recherche n'est pas disponible. Elle se fera plus tard, toute seule.");
      if (!code) { retirer(id); garderReglages({ suiteM: "" }); }
      else if (p.vin) { const n = x.n || 0; if (x.lot) garderReglages({ lot: R.lot && { ...R.lot, a: { ...R.lot.a, [id]: report(2) } } }); else garderReglages({ suite: R.suite.map(y => y.id === id ? { ...y, n: n + 1, a: report(n) } : y) }); }
      const v = route()[0]; if (ici() || ["vins", "reglages"].includes(v) && R.lot && !saisie()) dessiner();
      if (code) console.warn("fiche", code); if (p?.a) { garderReglages({ suiteApres: p.a, suiteM: code }); if (["vins", "reglages"].includes(route()[0]) && !saisie()) dessiner(); break; }
      finLot(); if (prochain()) await attendre(7000);
    }
    finLot();
  } finally { enCours = false; E.auto = ""; }
}

/** Goût des vins déjà en cave, par groupes de 25 au lieu d'une demande par vin. Attend que tout soit synchronisé, pour ne pas passer devant une modification faite ailleurs. */
let goute = false;
async function gouterCave() {
  if (goute || enCours || R.demo || !cle() || !navigator.onLine || R.goutApres > Date.now() || R.fid && (!drive.connecte() || R.sale)) return; goute = true; let faits = 0;
  try {
    for (;;) {
      const V = C.vins().filter(w => !w.si?.x && w.n && w.c && !w.todo && !(R.suite || []).some(x => x.id === w.id)).slice(0, 25); if (!V.length) break;
      const G = await decrire(V, cle()), P = V.map((v, i) => [C.vin(v.id), G[i]]).filter(([w]) => w && !w.si?.x).map(([w, g]) => ["vins", avecGout(w, fondre(w.si, g || { x: 1 }, w.c))]); if (!P.length) break;
      C.poser(P); faits += P.length; if (!saisie()) dessiner(); await attendre(7000);
    }
    if (faits > 3) dit(`Dégustation complétée pour ${pl(faits, "vin")}.`);
  } catch (e) { console.warn("goût", e.message); garderReglages({ goutApres: Date.now() + ({ minute: 2, reseau: 1, jour: 180, cle: 60 }[e.message] || 30) * 6e4 }); }
  finally { goute = false; }
}
/** Étiquettes gardées bombées avant la 0.26 : redressées une fois, sur l'appareil, sans réseau ni IA. Celle dont la découpe n'est pas nette reste comme elle est. */
const courbes = new Set(); let droit = false;
async function redresserCave() {
  if (droit || enCours || R.demo || R.fid && (!drive.connecte() || R.sale) || saisie()) return; droit = true; const N = new Map();
  try {
    for (const w of C.fiches()) for (const k of ["ph", "to"]) { const u = w[k]; if (k === "ph" && (!w.pf || w.pw) || !detouree(u) || courbes.has(u)) continue; let x = ""; try { x = await redresserAncienne(u); } catch { } if (!x) { courbes.add(u); continue; } N.set(w.id, { ...N.get(w.id), [k]: [u, x] }); await attendre(20); }
    // La fiche a pu changer entre-temps : on ne remplace que l'image qui a servi.
    const P = [...N].map(([id, m]) => { const w = C.vin(id), n = { ...w }; let v = 0; for (const [k, [u, x]] of Object.entries(m)) if (w?.[k] === u) { n[k] = x; v = 1; } return v ? ["vins", n] : null; }).filter(Boolean);
    if (P.length) { C.poser(P); if (!saisie()) dessiner(); dit(`Étiquettes redressées pour ${pl(P.length, "vin")}.`); }
  } finally { droit = false; }
}
/** Photos prises à la chaîne : recadrées dès qu'il y a du réseau. La lecture sert aussi à vérifier que c'est bien ce vin. */
let recadre = false;
async function recadrerFile() {
  if (recadre || R.demo || !cle() || !navigator.onLine || R.photosApres > Date.now()) return; recadre = true;
  try {
    for (const { id, prov } of await file()) {
      const p = await photo(id), w = C.vin(id); if (!p || !w || w.ph !== prov) { await retirer(id); continue; }
      let l; try { l = await lireEtiquette(p.src, cle()); } catch (e) { const m = { minute: 1, jour: 180, cle: 60, reseau: 0 }[e.message]; if (m !== undefined) { garderReglages({ photosApres: Date.now() + m * 6e4 }); break; } if (await rate(id) >= 3) await retirer(id); continue; }
      const { net } = await etiquetteNette(p, l.contour), brut = net || await carre(p, l.contour), a = C.vin(id); if (a?.ph === prov) {
        C.poser([["vins", { ...a, ph: brut, pf: net ? 1 : 0, pw: null }]]);
        const S = ressemblances(l, C.vins()), autre = l.n && S.length && !S.some(x => cleVin(x) === cleVin(a)) || l.y && a.y && l.y !== a.y; if (autre) garderReglages({ photosDoute: { ...R.photosDoute, [id]: `${l.n}${l.y ? " " + l.y : ""}` } });
      }
      await retirer(id); E.photosFile = (await file()).length; if (["photos", "vin"].includes(route()[0]) && !saisie()) dessiner(); await attendre(1500);
    }
  } catch (e) { console.warn("photos", e?.message); } finally { E.photosFile = (await file().catch(() => [])).length; recadre = false; }
}
// ---------- Inventaire en photos
let serieFile = Promise.resolve();
const garderSerie = () => serieFile = serieFile.then(() => serie.ecrireSerie(E.serie)).catch(() => dit("Ton téléphone n'a plus assez de place pour garder l'inventaire."));
const serieVue = () => { vifPeindre(); if (route()[0] === "serie" && !saisie()) dessiner(); };
async function serieOuvrir() {
  E.serie = await serie.lireSerie().catch(() => null); const S = E.serie; if (!S) return;
  for (const p of [...S.lot.map(x => x.p), ...S.L.filter(x => x.e !== "ok").flatMap(x => [x.a, ...x.b])]) if (p) E.minis[p] ||= await serie.lireCle("m" + p).catch(() => "") || "";
  serieVue(); serieLire();
}
/** La même photo, ombres débouchées, pour mieux la lire. */
async function eclaircie(src) { const i = await imageDe(src), c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); const D = g.getImageData(0, 0, c.width, c.height); eclairer(D); g.putImageData(D, 0, 0); return c.toDataURL("image/jpeg", .85); }
/** Petite image pour l'écran et pour trier devant et dos. */
async function miniature(p) { const i = await imageDe(p.src), k = Math.min(1, 420 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .7); }
/** Garde une photo tout de suite, avec son code-barres lu sur l'appareil. */
async function serieStocker(p) { const id = uid(), [c] = await codes(await imageDe(p.src)), m = await miniature(p); await serie.mettre("p" + id, p); await serie.mettre("m" + id, m); E.minis[id] = m; return { p: id, c: c || "" }; }
async function serieGarder(p, t) {
  const S = E.serie ||= serie.neuve(), { p: id, c } = await serieStocker(p); S.lot.push({ p: id, c, t, f: "" }); S.lot.sort((a, b) => a.t - b.t); S.lot = serie.alterner(S.lot); return S.lot.find(x => x.p === id);
}
const veille = async () => { try { return await navigator.wakeLock.request("screen"); } catch { return null; } };
async function serieImporter(fichiers) {
  if (E.serieCharge) return; const S = E.serie ||= serie.neuve(), nom = f => f.name + "|" + f.size, neufs = fichiers.filter(f => !S.vu.includes(nom(f))), deja = fichiers.length - neufs.length; let rates = 0, place = false, der = 0;
  E.serieCharge = { i: 0, n: neufs.length }; dessiner(); const w = await veille();
  try {
    const T = []; for (const f of neufs) T.push({ f, t: await serie.heure(f) }); T.sort((a, b) => a.t - b.t);
    for (const { f, t } of T) {
      E.serieCharge.i++; if ($("#sch")) { $("#sch").textContent = `Photo ${E.serieCharge.i} sur ${E.serieCharge.n}. Garde l'appli ouverte.`; $("#app progress").value = E.serieCharge.i; }
      let p; try { p = await charger(f); } catch { rates++; continue; }
      try { await serieGarder(p, der = Math.max(t, t === der ? der + 1 : t)); } catch (e) { console.warn("serie", e?.name); place = true; break; }
      S.vu.push(nom(f)); await garderSerie();
    }
  } finally { E.serieCharge = null; w?.release?.().catch(() => { }); }
  dernier = route().join(""); dessiner();
  const m = [place && "Ton téléphone n'a plus assez de place : compte d'abord ces photos, puis ajoute la suite.", rates && `${pl(rates, "photo")} n'${rates > 1 ? "ont" : "a"} pas pu être ouverte${rates > 1 ? "s" : ""}.`, deja && `${pl(deja, "photo")} déjà importée${deja > 1 ? "s" : ""}, pas reprise${deja > 1 ? "s" : ""}.`].filter(Boolean).join(" "); dit(m || `${pl(neufs.length, "photo")} gardée${neufs.length > 1 ? "s" : ""}.`);
  await serieTrier();
}
/** Devant ou dos : l'IA regarde les petites images par paquets de dix. Sans réseau, l'ordre des prises suffit, à vérifier à l'œil. */
async function serieTrier() {
  const S = E.serie; if (E.serieTri || !S || !cle() || !navigator.onLine || R.demo) return; E.serieTri = 1; serieVue();
  try { for (;;) { const L = S.lot.filter(x => !x.ia && !x.m).slice(0, 10); if (!L.length) break; const av = S.lot[S.lot.indexOf(L[0]) - 1], Q = (await trierPhotos([...(av ? [av] : []), ...L].map(x => E.minis[x.p]), cle())).slice(av ? 1 : 0); L.forEach((x, i) => { const y = S.lot.find(z => z.p === x.p); if (y && !y.m) Object.assign(y, { f: Q[i], ia: 1 }); }); S.lot = serie.alterner(S.lot); await garderSerie(); serieVue(); } }
  catch (e) { console.warn("tri", e?.message); } finally { E.serieTri = 0; serieVue(); }
}
/** Ce qu'une panne impose d'attendre, en minutes. Rien si c'est la photo elle-même qui pose problème. */
const pause = e => ({ minute: 1, lent: 1, panne: 2, indispo: 180, jour: 180, cle: 60, reseau: 0 })[e.message];
/** Lit les photos comptées, l'une après l'autre : d'abord tous les devants pour reconnaître les vins, puis les dos. */
async function serieLire() {
  const S = E.serie; if (E.serieLit || !S || R.demo || !cle() || !navigator.onLine || R.photosApres > Date.now()) return; E.serieLit = 1; let w = null;
  try {
    for (;;) {
      if (E.serie !== S || !navigator.onLine || document.hidden) break; const x = S.L.find(x => x.e === "att") || S.L.find(x => x.e === "doute" && x.b.length && !x.dv) || S.L.find(x => x.e === "ok" && x.d); if (!x) break; w ||= await veille(); const fait = x.e === "ok";
      try { if (x.e === "att") await serieDevant(x); else if (x.e === "doute") await serieParDos(x); else await serieDos(x); if (!fait && x.e === "ok" && (prendre?.scan ? E.scan : E.vif)?.ids.includes(x.id) && $("#lecteur").open) bip("vin"); if (R.serieErr) garderReglages({ serieErr: "" }); }
      catch (e) { garderReglages({ serieErr: `${new Date().toLocaleTimeString("fr-FR")} ${e.detail || e.message}`.slice(0, 600) }); const m = pause(e); if (m !== undefined) { garderReglages({ photosApres: m ? Date.now() + m * 6e4 : 0, photosPq: e.message }); break; } x.r = (x.r || 0) + 1; if (x.r >= 3) { x.r = 0; if (x.e === "att") { x.e = "doute"; x.C = []; } else if (x.e === "doute") x.dv = 1; else { x.d = 0; await serieMenage(x); } } }
      await garderSerie(); serieVue(); await attendre(1200);
    }
  } finally { E.serieLit = 0; w?.release?.().catch(() => { }); serieVue(); if (R.sale) synchro(false); lireQrs(); }
}
async function serieDevant(x) {
  const p = await serie.lireCle("p" + x.a); if (!p) { x.e = "doute"; x.C = []; return; }
  const plus = []; if (x.b.length > 1) for (const q of x.b.slice(0, 4)) { const o = await serie.lireCle("p" + q); if (o) plus.push(o.src); } const V = plus.length ? [p.src, ...plus] : p.src;
  let l = await lireEtiquette(V, cle()); if (!l.n) { const m = await lireEtiquette(await eclaircie(p.src), cle()); if (m.n) l = m; } // trop sombre : un deuxième essai, ombres débouchées
  const { net, K } = await etiquetteNette(p, l.contour);
  const Q = [p]; for (const q of x.b) { const o = await serie.lireCle("p" + q); if (o) Q.push(o); } const qr = await lireQr(Q), med = await photosMedailles(l.med, l.y, [p.src, ...plus]), ph = net || await carre(p, l.contour), autre = net ? await decoupe(p, K, undefined, R.lumiere === 0) : ""; await serie.mettre("r" + x.id, { l, ph, pf: net ? 1 : 0, autre, med, qr });
  E.minis[x.a] = (await miniature({ src: ph })) || ph; await serie.mettre("m" + x.a, E.minis[x.a]); x.r = 0; x.net = net ? 1 : 0; x.lum = net ? R.lumiere === 0 ? 2 : 1 : 0; x.lu = { n: l.n, y: l.y, c: l.c, ...(l.zb ? { g: l.zb.g } : {}) }; const d = serie.decider(l, x.c, connus(), id => C.enCave(id).length); if (x.e !== "att" || !E.serie?.L.includes(x)) return; x.C = d.L; if (d.w) await serieEst(x, d.w); else x.e = "doute";
}
/** Les macarons lisibles, chacun avec sa photo recadrée : c'est la preuve montrée sur la fiche. */
async function photosMedailles(M, y, P) {
  const R = []; for (const { d, s, v, b } of macarons(M, y)) { const i = await imageDe(P[v - 1] || P[0]), B = b && b[2] - b[0] > 15 && b[3] - b[1] > 15 ? b : [0, 0, 1000, 1000], c = Math.min(i.width, i.height, Math.max((B[3] - B[1]) / 1000 * i.width, (B[2] - B[0]) / 1000 * i.height) * 1.15), cx = (B[1] + B[3]) / 2000 * i.width, cy = (B[0] + B[2]) / 2000 * i.height;
    R.push({ d, s, im: await decouper(i.src, Math.max(0, Math.min(i.width - c, cx - c / 2)), Math.max(0, Math.min(i.height - c, cy - c / 2)), c, 220) }); } return R;
}
/** Toutes les vues du dos en une seule lecture. La meilleure sert de photo. Le résultat est gardé, pour ne pas demander deux fois. */
async function lireLesDos(x, coul, zb) {
  const de = x.b.join(), P = []; for (const q of x.b.slice(0, 5)) { const p = await serie.lireCle("p" + q); if (p) P.push({ q, p }); } if (!P.length) return null; const vu = await serie.lireCle("d" + x.id); if (vu?.de === de) { const o = P.find(o => o.q === vu.q); if (o) return { d: vu.d, p: o.p }; }
  const d = await lireDos(P.length > 1 ? P.map(o => o.p.src) : P[0].p.src, cle(), coul, zb), o = P[P.length > 1 ? d.v - 1 : 0] || P[0]; d.med = await photosMedailles(d.med, d.y, P.map(o => o.p.src)); d.qr = await lireQr(P.map(o => o.p)); await serie.mettre("d" + x.id, { de, q: o.q, d }); return { d, p: o.p };
}
/** Le doute vient souvent de l'année, absente devant : on la cherche au dos avant de poser la question. */
async function serieParDos(x) {
  const r = await serie.lireCle("r" + x.id), o = r?.l && await lireLesDos(x, r.l.c, r.l.zb); if (!o) { x.dv = 1; return; } const d = o.d; const k = code13(d.code); if (k && !x.c.includes(k)) x.c = [...x.c, k];
  x.dv = 1; x.r = 0; if (x.e !== "doute" || !E.serie?.L.includes(x)) return; if (!r.l.y && d.y) { r.l.y = d.y; x.lu.y = d.y; await serie.mettre("r" + x.id, r); } const s = serie.decider(r.l, x.c, connus(), id => C.enCave(id).length); x.C = s.L; if (s.w) await serieEst(x, s.w);
}
/** Ce vin est bien celui-là : la bouteille est comptée, ses photos vont sur la fiche. */
async function serieEst(x, id) {
  const w = C.vin(id), r = await serie.lireCle("r" + x.id); if (!w) return; const n = serie.completerDevant(w, r?.l, x.c); if (r?.med?.length) n.or = joindre(w.or, r.med); if (r?.qr && w.qr?.u !== r.qr) n.qr = { u: r.qr };
  const jumelle = E.serie.L.some(y => y !== x && y.e === "ok" && y.w === id && y.pf); if (r && !(jumelle && !r.pf)) Object.assign(n, { ph: r.ph, pf: r.pf, pw: null });
  await serieNoter(x, w, n); Object.assign(x, { e: "ok", w: id, pf: r?.pf || 0, d: x.b.length ? 1 : 0, r: 0 }); if (R.photosDoute?.[id]) { const { [id]: _, ...D } = R.photosDoute; garderReglages({ photosDoute: D }); } if (!x.d) await serieMenage(x);
}
/** Enregistre la fiche et retient ce qui a changé, pour pouvoir revenir en arrière. */
async function serieNoter(x, w, n) { const e = serie.ecart(w, n); if (!Object.keys(e.ap).length) return; C.poser([["vins", n]]); const v = C.vin(w.id), L = await serie.lireCle("u" + x.id) || [], f = Object.fromEntries(Object.keys(e.ap).map(k => [k, v[k]])); await serie.mettre("u" + x.id, [...L, { av: e.av, ap: f }]); }
async function serieDos(x) {
  const w0 = C.vin(x.w), o = w0 && await lireLesDos(x, w0.c, w0.zb); if (o) { const { d, p } = o, dos = d.v !== 0, entier = dos ? await petite(p.src) : "", net = dos ? await dosNet(p, d.contour) : "", w = C.vin(x.w); if (!w || x.e !== "ok") return; const n = avecDos(w, d, x.c[0] || code13(d.code), net, entier); if (!dos) Object.assign(n, { to: w.to, tp: w.tp }); if (d.med?.length) n.or = joindre(w.or, d.med); if (d.qr && w.qr?.u !== d.qr) n.qr = { u: d.qr }; await serieNoter(x, w, n); }
  x.d = 0; await serieMenage(x);
}
/** Les grandes photos ne servent plus une fois la fiche complétée. La lecture reste, pour corriger une erreur. */
async function serieMenage(x) { const P = [x.a, ...x.b].filter(Boolean); if (x.e === "ok") await serie.oter((q => [x.a, ...x.b.filter(p => p !== q)])((await serie.lireCle("d" + x.id))?.q || x.b[0]).filter(Boolean).map(p => "p" + p)); else { await serie.oter([...P.flatMap(p => ["p" + p, "m" + p]), ...["r", "u", "d"].map(k => k + x.id)]); for (const p of P) delete E.minis[p]; } }
const serieSuite = async () => { E.sd = E.sq = ""; brouillon = null; document.activeElement?.blur?.(); await garderSerie(); dessiner(); serieLire(); };
// ---------- Prise de vue bouteille par bouteille. Tu peux enchaîner : photos gardées, puis lues, pendant que tu continues.
let vifFile = Promise.resolve();
const vifEnFile = f => vifFile = vifFile.then(f).catch(e => { console.warn("vif", e?.name, e?.message); E.vif && (E.vif.p = "Cette photo n'a pas pu être gardée. Il manque peut-être de la place dans ton téléphone."); vifPeindre(); });
/** Ce que dit le lecteur : quoi photographier, et ce que l'appli a déjà compris. */
function vifPeindre() {
  if (prendre?.scan) return scanPeindre();
  const F = E.vif; if (!F || !$("#lecteur").open || !prendre?.suite) return; const S = E.serie, L = S ? S.L.filter(x => F.ids.includes(x.id)) : [], lus = L.filter(x => x.lu), x = lus.at(-1), w = x?.e === "ok" && C.vin(x.w), at = L.filter(x => x.e === "att").length, dt = L.filter(x => x.e === "doute").length;
  $("#lmsg").textContent = `Bouteille ${F.n} : ${F.e === "a" ? "l'étiquette de devant" : F.h.at(-1)?.k === "e" ? "une autre vue" : "l'étiquette du dos"}.`; $("#lserie").hidden = false; $("#lseul").hidden = F.e !== "b"; $("#lencore").hidden = F.e === "b" || !F.h.length; $("#lrefaire").hidden = !F.h.length; const v = $("#lvif"); v.hidden = !F.p && !L.length && !F.c; v.textContent = "";
  if (x && E.minis[x.a]) { const i = document.createElement("img"); i.src = E.minis[x.a]; i.alt = ""; v.append(i); } else v.append(document.createElement("span"));
  const t = document.createElement("span"); t.textContent = F.p || [F.c ? "Code-barres lu." : "", x ? w ? `Reconnue : ${w.n}${w.y ? " " + w.y : ""}.` : x.lu.n ? `Lu : ${x.lu.n}${x.lu.y ? " " + x.lu.y : ""}. À confirmer à la fin.` : "Étiquette illisible, à préciser à la fin." : "", at ? !cle() ? "Il faut une clé Gemini pour lire." : !navigator.onLine ? `${at} à lire dès qu'il y a du réseau.` : R.photosApres > Date.now() ? `${at} à lire, Google demande une pause.` : `Lecture en cours : ${at}.` : "", dt > 1 ? `${dt} à confirmer.` : ""].filter(Boolean).join(" "); v.append(t);
}
async function vifPhoto(image, brute) {
  const F = E.vif, k = F.e, id = k === "a" ? uid() : F.id, t = Date.now(), c = F.c; F.c = F.p = ""; F.h.push({ k, id }); if (k === "a") { F.id = id; F.e = "b"; F.ids.push(id); } else { F.e = "a"; F.n++; } navigator.vibrate?.(40); vifPeindre();
  return vifRanger(image, brute, id, k, t, c);
}
/** Garde la photo d'une bouteille de l'inventaire, puis lance la lecture. */
function vifRanger(image, brute, id, k, t, c) {
  return vifEnFile(async () => {
    let p = image; if (brute) try { p = await charger(brute); } catch { } if (R.galerie) await galerieGarder(brute || new Blob([Uint8Array.from(atob(image.src.split(",")[1]), c => c.charCodeAt(0))], { type: "image/jpeg" }), t, k);
    const S = E.serie ||= serie.neuve(), y = await serieStocker(p); let x = S.L.find(x => x.id === id);
    S.fini = 0; if (k === "a") S.L.push({ id, a: y.p, b: [], c: [...new Set([y.c, c].filter(Boolean))], e: cle() ? "att" : "doute", C: [], w: "", d: 0 }); else if (x) { x.b.push(y.p); x.c = [...new Set([...x.c, y.c, c].filter(Boolean))]; x.dv = 0; if (x.e === "ok") x.d = 1; }
    await garderSerie(); serieVue(); serieLire();
  });
}
/** Annule la dernière photo, ou le dernier « pas de dos ». */
function vifRefaire() {
  const F = E.vif, h = F?.h.pop(); if (!h) return; if (h.k === "e") { F.n++; F.e = "a"; return vifPeindre(); } if (h.k !== "a") F.n--; F.e = h.k === "s" ? "b" : h.k; F.p = ""; if (h.k === "a") F.ids = F.ids.filter(i => i !== h.id); else F.id = h.id; vifPeindre(); if (h.k === "s") return;
  vifEnFile(async () => {
    const S = E.serie, x = S?.L.find(x => x.id === h.id); if (!x) return; if (h.k === "b") { const p = x.b.pop(); if (!x.b.length) x.d = 0; await serie.oter(["p" + p, "m" + p]); }
    else await serieRetirer(x); await garderSerie(); serieVue();
  });
}
function seriePrendre(suite) {
  if (!suite || !E.vif) E.vif = { e: "a", n: 1, id: "", ids: [], h: [], c: "", p: "" }; const f = (image, brute) => vifPhoto(image, brute); f.suite = 1;
  lecteur(c => {
    // Après le dos, la même bouteille est souvent encore devant l'appareil : son code ne doit pas passer à la suivante.
    const F = E.vif, deja = F.vc?.c === c; if (deja && (F.e === "a" || F.vc.n === F.n)) return false; F.c = c; F.vc = { c, n: F.n }; navigator.vibrate?.(60); bip("code"); vifPeindre(); return false;
  }, f, "").then(() => { dessiner(); vifFile.then(() => { dessiner(); serieLire(); }); });
}
/** La fiche redevient comme avant cette photo ; la bouteille est de nouveau à identifier. */
async function serieDefaire(x) {
  const S = E.serie, w = C.vin(x.w); let n = w; for (const e of (await serie.lireCle("u" + x.id) || []).reverse()) n = serie.remettre(n, e);
  const seule = x.nv && !S.L.some(y => y !== x && y.w === x.w && y.e === "ok"); if (w) C.poser(seule ? [["vins", { id: w.id, del: 1 }], ...x.nv.map(b => ["bts", { id: b, del: 1 }])] : [["vins", n], ...(x.nv || x.pb || []).map(b => ["bts", { id: b, del: 1 }])]); await serie.oter(["u" + x.id]); Object.assign(x, { e: "doute", C: x.C.filter(i => i !== x.w), w: "", d: 0, dv: 1, nv: null, pb: null });
}
async function serieRetirer(x) { const S = E.serie; if (x.e === "ok") await serieDefaire(x); S.L.splice(S.L.indexOf(x), 1); await serieMenage({ ...x, e: "" }); }

// ---------- Compter au code-barres seul. E.scan : q = la question posée, der = dernier code, vide = images sans code depuis, dx = dernière bouteille comptée.
const nomAn = w => `${w.n} ${w.y || "sans millésime"}`;
function serieScanner(suite) {
  if (!suite || !E.scan) E.scan = { ids: [], q: null, der: "", vide: 0, m: "", dx: "", n: 0 }; E.vif = null;
  const f = (image, brute) => scanPhoto(image, brute); f.suite = f.scan = 1;
  // La même bouteille reste souvent devant l'appareil : le même code ne compte de nouveau qu'après avoir quitté l'image.
  f.voit = c => { const F = E.scan; if (!c) F.vide++; else if (c === F.der && F.vide < 8) F.vide = 0; };
  lecteur(async c => {
    const F = E.scan; if (F.q || F.occ || c === F.der && F.vide < 8) return false; F.der = c; F.vide = 0; navigator.vibrate?.(60); bip("code"); const r = serie.parScan(c, E.serie, C, connus());
    if (r.t === "un") await scanCompter(r.L[0], c); else F.q = { ...r, c, lu: r.t === "rien" && E.serie?.L.some(x => x.e !== "ok" && x.c.includes(c)) }; scanPeindre(); return false;
  }, f, "").then(() => { dessiner(); vifFile.then(() => { dessiner(); serieLire(); }); });
}
/** Une bouteille de plus dans l'inventaire. plus : elle n'était pas dans l'appli, on l'y ajoute. nv : bouteilles d'un vin qui vient d'être créé. */
async function scanCompter(id, c, { plus, nv } = {}) {
  const F = E.scan, S = E.serie ||= serie.neuve(), w = C.vin(id), x = { id: uid(), a: "", b: [], c: [c], k: 1, e: "ok", C: serie.parScan(c, S, C, connus()).T.slice(0, 5), w: id, d: 0, dv: 1 }; if (!w) return;
  if (plus) { const B = bouteilles(id, 1); C.poser(B); x.pb = B.map(b => b[1].id); } if (nv) x.nv = nv; S.fini = 0; S.L.push(x); F.ids.push(x.id); F.dx = x.id; F.n++;
  if (!w.ean.includes(c)) await serieNoter(x, w, { ...w, ean: [...w.ean, c] });
  F.q = null; F.vide = 0; const v = serie.vues(S, id), t = C.enCave(id).length; F.m = `Comptée : ${nomAn(w)}${t > 1 ? `, ${v} sur ${t}` : ""}.`; await garderSerie(); serieVue();
}
/** L'étiquette quand le code ne suffit pas : inconnu, absent, ou aucune des années proposées. */
async function scanPhoto(image, brute) {
  const F = E.scan, q = F.q, id = uid(); if (q?.x) await scanRetirer(q.x); F.q = null; F.vide = 0; F.ids.push(id); F.dx = id; F.n++; F.m = "Étiquette photographiée. Passe à la suivante, je la lis pendant ce temps."; navigator.vibrate?.(40); scanPeindre();
  return vifRanger(image, brute, id, "a", Date.now(), q?.c || "");
}
async function scanRetirer(id) { const F = E.scan, x = E.serie?.L.find(x => x.id === id); if (x) { await serieRetirer(x); await garderSerie(); } F.ids = F.ids.filter(i => i !== id); F.n--; if (F.dx === id) F.dx = ""; }
/** Une année tapée : celle d'une fiche existante si elle y est, sinon une nouvelle fiche du même vin. */
async function scanAnnee(y) {
  const F = E.scan, q = F.q, { T } = serie.parScan(q.c, null, C, connus()), deja = T.map(C.vin).find(w => (w.y || 0) === y), m = C.vin(q.x ? E.serie.L.find(x => x.id === q.x)?.w : q.L[0]) || C.vin(T[0]); if (!m) return;
  if (q.x) { if (deja?.id === m.id) { F.q = null; return; } await scanRetirer(q.x); delete q.x; }
  if (deja) { const reste = C.enCave(deja.id).length > serie.vues(E.serie, deja.id); if (reste) return scanCompter(deja.id, q.c); F.q = { t: C.enCave(deja.id).length ? "trop" : "hors", L: [deja.id], T, c: q.c }; return; }
  const id = uid(), B = bouteilles(id, 1); C.poser([["vins", { ...neuf(), n: m.n, c: m.c, r: m.r, cl: m.cl, tk: { ...m.tk, deg: "" }, te: m.te, vg: m.vg, acc: m.acc, y, ean: [q.c], id }], ...B]); await scanCompter(id, q.c, { nv: B.map(b => b[1].id) }); ficheAuto(id);
}
/** Chaque réponse passe une seule fois, même si le bouton est touché deux fois. */
async function scanFaire(f) { const F = E.scan; if (!F || F.occ) return; F.occ = 1; try { await f(F); } catch (e) { console.warn("scan", e?.message); F.m = "Ça n'a pas pu être enregistré. Recommence."; } finally { F.occ = 0; F.vide = 0; scanPeindre(); } }
function scanPeindre() {
  const F = E.scan, z = $("#lscan"); if (!F || !prendre?.scan || !$("#lecteur").open) return; $("#lvif").hidden = $("#lserie").hidden = true; z.hidden = false;
  const q = F.q, L = q ? q.L.map(C.vin).filter(Boolean) : [], w = L[0], b = (a, t, go = "", d = "") => `<button class="btn${go}" data-a="${a}" ${d}>${esc(t)}</button>`, passer = (t = "Passer cette bouteille") => b("scanPasser", t), un = L.length === 1, memeNom = L.every(x => x.n === w?.n), an = x => memeNom ? String(x.y || "Sans millésime") : nomAn(x), choix = (a, go) => L.map(x => b(a, an(x), go, `data-id="${x.id}"`)).join(""), dx = E.serie?.L.find(x => x.id === F.dx), lu = dx && !dx.k && (dx.e === "ok" ? `Reconnue : ${nomAn(C.vin(dx.w))}.` : dx.e === "doute" ? "Étiquette lue, à confirmer à la fin." : "");
  $("#lmsg").textContent = !q ? `Montre le code-barres. ${F.n ? pl(F.n, "bouteille") + " cette fois." : "S'il n'y en a pas, photographie l'étiquette."}` : q.t === "rien" ? "Montre l'étiquette de devant et touche le bouton rond." : "Réponds avant de passer à la suivante.";
  const H = !q ? `<span>${esc(lu || F.m || "J'attends le premier code-barres.")}</span>${F.dx ? `<div class="ch">${dx?.k ? b("scanAutre", "Autre année") : ""}${b("scanAnnuler", "Annuler")}</div>` : ""}`
    : q.t === "rien" ? `<b>${q.lu ? "Ce vin attend encore sa fiche." : "Code inconnu."}</b> Photographie son étiquette : je retrouverai sa fiche, ou tu pourras la créer à la fin.<div class="ch">${passer()}</div>`
    : q.t === "an" ? `<b>${esc(w?.n || "")}</b><br>Quelle année lis-tu sur la bouteille ?<form data-f="scanAn"><input name="y" inputmode="numeric" maxlength="4" placeholder="Vide s'il n'y en a pas" aria-label="Millésime">${'<button class="btn go">Valider</button>'}</form><div class="ch">${b("scanRetour", "Retour")}</div>`
    : q.t === "choix" ? un ? `<b>${esc(w.n)}</b><br>Il ne reste que ${w.y ? "le " + w.y : "celui sans millésime"} à compter. C'est bien l'année écrite sur la bouteille ?<div class="ch">${b("scanCest", w.y ? `Oui, ${w.y}` : "Oui", " go", `data-id="${w.id}"`)}${b("scanAutre", "Autre année")}${passer("Passer")}</div>`
      : `<b>${esc(memeNom ? w.n : "Plusieurs vins ont ce code")}</b><br>Quelle année est écrite sur la bouteille ?<div class="ch">${choix("scanCest", " go")}</div><div class="ch">${b("scanAutre", "Autre année")}${passer("Passer")}</div>`
    : q.t === "trop" ? `<b>${esc(un ? nomAn(w) : memeNom ? w.n : "Ces vins")}</b><br>${un && C.enCave(w.id).length === 1 ? "Ta seule bouteille notée est déjà comptée." : "Toutes tes bouteilles notées sont déjà comptées."} Tu en as une en plus, ou c'est la même scannée deux fois ?<div class="ch">${passer("La même, ne pas compter")}${un ? b("scanPlus", "Une en plus", " go", `data-id="${w.id}"`) : ""}</div>${un ? "" : `<div class="ch">${L.map(x => b("scanPlus", `En plus : ${an(x)}`, " go", `data-id="${x.id}"`)).join("")}</div>`}<div class="ch">${b("scanAutre", "Autre année")}</div>`
    : `<b>${esc(un ? nomAn(w) : memeNom ? w.n : "Vins déjà bus")}</b><br>L'appli n'en a plus en cave. Tu en as une ?<div class="ch">${un ? b("scanPlus", "Oui, l'ajouter", " go", `data-id="${w.id}"`) : L.map(x => b("scanPlus", `L'ajouter : ${an(x)}`, " go", `data-id="${x.id}"`)).join("")}</div><div class="ch">${b("scanAutre", "Autre année")}${passer("Passer")}</div>`;
  if (z.peint !== H) { z.innerHTML = z.peint = H; if (q?.t === "an") z.querySelector("input").focus(); }
}

// ---------- Garder aussi les photos dans le téléphone, si c'est demandé : dans un dossier choisi, sinon dans les téléchargements.
async function serieGalerie(oui) {
  E.galerieErr = ""; if (!oui) { garderReglages({ galerie: "" }); return dessiner(); }
  if (globalThis.showDirectoryPicker) try { const d = await showDirectoryPicker({ id: "ma-cave", mode: "readwrite", startIn: "pictures" }); await serie.garderDossier(d); garderReglages({ galerie: "dossier", galerieNom: d.name }); dessiner(); return dit("Les photos prises ici seront aussi gardées dans ce dossier."); } catch (e) { if (e.name === "AbortError") { dessiner(); return dit("Aucun dossier choisi : rien n'a changé."); } console.warn("dossier", e?.name); }
  garderReglages({ galerie: "telechargement" }); dessiner(); dit("Les photos prises ici iront aussi dans tes téléchargements.");
}
/** Après une fermeture, le téléphone peut redemander l'accès au dossier : il faut un toucher, celui du bouton « prendre ici ». */
async function galeriePrete() { if (R.galerie !== "dossier") return; try { const d = await serie.lireDossier(); if (await d.queryPermission({ mode: "readwrite" }) !== "granted" && await d.requestPermission({ mode: "readwrite" }) !== "granted") throw 0; E.galerieErr = ""; } catch { E.galerieErr = "Ton téléphone n'ouvre plus ce dossier. Décoche puis recoche pour le choisir de nouveau."; dit(E.galerieErr); } }
async function galerieGarder(blob, t, k) {
  const d = new Date(t), z = n => String(n).padStart(2, "0"), nom = `cave_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}_${k === "a" ? "devant" : "dos"}.jpg`;
  try { if (R.galerie === "dossier") { const f = await (await (await serie.lireDossier()).getFileHandle(nom, { create: true })).createWritable(); await f.write(blob); await f.close(); } else telecharger(nom, blob, "image/jpeg"); E.galerieErr = ""; }
  catch (e) { console.warn("galerie", e?.name); E.galerieErr = "La dernière photo n'a pas pu être copiée dans ton téléphone. Elle est bien gardée dans l'appli."; }
}
/** Étiquette illisible ou sans clé : la photo sert quand même, recadrée au milieu. */
async function serieSansLecture(x) { if (await serie.lireCle("r" + x.id)) return; const p = await serie.lireCle("p" + x.a); if (p) await serie.mettre("r" + x.id, { l: null, ph: await carre(p), pf: 0 }); }

async function photoSuite(p, id) {
  const w = C.vin(id); if (!w) return; const ph = await carre(p), { [id]: _, ...reste } = R.photosDoute || {}; garderReglages({ photosDoute: reste });
  try { await garder(id, p, ph); } catch { return dit("Ton téléphone n'a plus assez de place pour garder cette photo."); }
  E.photosId = ""; E.photosFile = (await file()).length; const u = C.poser([["vins", { ...w, ph, pf: 0, pw: null }]]); dernier = ""; dessiner(); dit(`Photo gardée : ${w.n}.`, u); recadrerFile();
}
const enFond = async () => { const A = resas.reprendreAnciennes(C); if (A.length && !saisie()) { C.poser(A); dessiner(); } verifierPages(); reprendreEnvies(); await serieLire(); await recadrerFile(); await lireQrs(); await redresserCave(); await viderSuite(); await gouterCave(); };

/** Champs changés sur la fiche, avec leur nom. */
const apports = (a, b) => [["apo", "apogée", a.f !== b.f || a.t !== b.t || String(a.tw || "") !== String(b.tw || "")], ...Object.entries({ app: "appellation", cep: "cépages", deg: "degré", srv: "service", car: "carafage" }).map(([k, l]) => [k, l, b.tk[k] !== a.tk[k]]), ["r", "région", a.r !== b.r], ["gout", "dégustation", JSON.stringify(a.si || "") !== JSON.stringify(b.si || "")], ["vn", "vigneron", b.vg.nom !== a.vg.nom], ["vu", "site du vigneron", b.vg.url !== a.vg.url], ["px", "prix en ligne", !!b.px && b.px.d !== a.px?.d], ["or", "médaille ou étoile", (b.or || []).length > (a.or || []).length]].filter(x => x[2]);

/** L'année change la période : si elle n'est plus connue, l'IA la redonne. */
/** Une autre année se cherche en ligne. Une base devenue sûre (cépages notés, par exemple) permet l'estimation, sans refaire la recherche. */
function anChange(avant) { const w = C.vin(avant.id), teinte = avant.c && w?.c !== avant.c; if (!w || w.zb) return; if (w.t || w.tw) { if (teinte) setTimeout(gouterCave, 3e4); return; } if (teinte || w.y !== avant.y) ficheAuto(w.id, 1); else if (!socle(avant).ok && socle(w).ok) ficheAuto(w.id, w.fw ? 2 : 1); }

// ---------- Actions
/** Ce qu'il reste à chercher pour toute la cave. tout : même ce qui a été cherché récemment. */
const LOTS = { reste: w => ({ prix: prixAncien(w), primes: !!E.scriptV && aPrimer(w) }), tout: w => ({ prix: !w.todo && !!w.n && !(w.pd > Date.now() - 864e5), primes: !!E.scriptV && aPrimer(w) }) };
const nombre = s => { const n = parseFloat(String(s).replace(/\s/g, "").replace(",", ".")); return n > 0 ? n : 0; };
/** Autre boisson ou bière : ses propres champs, ceux du vin restent vides. */
const lireBoisson = (d, w, sur) => { const m = nombre(d.m), g = d.g, y = nombre(d.y), entre = entree(d.da, d.dm);
  return { ...w, n: d.n.trim(), zb: { ...(w.zb?.g === g ? w.zb : {}), g, t: d.zt || devine(g, d.n), p: d.zp && d.zp === w.zb?.p + "-01" ? w.zb.p : d.zp || "", i: nombre(d.zi), a: d.za === undefined ? w.zb?.a : nombre(d.za), cs: g !== genre(w) ? [33, 70, 75].includes(w.cl) : d.zt === undefined ? w.zb?.cs : !sur && w.zb?.cs && (nombre(d.cl) || w.cl) === w.cl }, y, tz: 0, c: "", r: (d.r || "").trim(), b: nombre(d.b), cl: g !== genre(w) ? [33, 70, 75].includes(w.cl) ? volumeDe(g) : w.cl : d.zt === undefined ? w.cl : nombre(d.cl) || volumeDe(g), ...(entre && !memeEntree(entre, w.tv) ? { tv: entre } : {}), tk: { ...w.tk, app: "", cep: "", deg: d.deg ?? w.tk?.deg ?? "", srv: d.srv ?? w.tk?.srv ?? "" }, vg: { ...w.vg, nom: d.vn ?? w.vg?.nom ?? "" }, h: m && m !== (w.h?.length ? valeur(w) : 0) ? [...(w.h || []), { d: Date.now(), v: m, s: "" }] : w.h || [] }; };
const lireForm = (f, w = {}) => {
  const d = Object.fromEntries(new FormData(f)); if (d.nl !== undefined) w = { ...w, nl: lotsSurs(d.nl) }; if (d.g) return lireBoisson(d, w, f.dataset.f === "modifier"); if (w.zb) { w = { ...w, zb: null, cl: [33, 70].includes(w.cl) ? 75 : w.cl, tk: { ...w.tk, deg: d.deg ?? w.tk?.deg ?? "" }, vg: { ...w.vg, nom: d.vn ?? w.vg?.nom ?? "" } }; delete d.deg; if (["33", "70"].includes(d.cl)) d.cl = "75"; for (const k of ["f", "t", "c", "r"]) d[k] ??= ""; }
  let a = nombre(d.f) || nombre(d.t), b = nombre(d.t) || nombre(d.f); if (a > b) [a, b] = [b, a]; const m = nombre(d.m);
  const y = nombre(d.y), g = approx(w), moi = b && !(a === w.f && b === w.t), entre = entree(d.da, d.dm);
  return { ...w, n: d.n.trim(), y, tz: !y && d.tz ? 1 : 0, ...(entre ? memeEntree(entre, w.tv) ? {} : { tv: entre } : d.da === "" && w.tv ? { tv: null } : {}), c: d.c, r: d.r.trim(), b: nombre(d.b), cl: nombre(d.cl) || 75, ...(g ? moi ? { f: a, t: b, tw: null, fe: "moi", fx: "" } : {} : a !== (w.f || 0) || b !== (w.t || 0) ? b ? (({ f, t, fe, fx, po }) => ({ f, t, fe, fx, po }))(maPeriode(w, a, b)) : { f: a, t: b, fe: "", fx: "" } : {}), ...(d.deg !== undefined ? { te: d.cep.trim() === w.tk?.cep ? w.te : 0, tk: { app: d.app, cep: d.cep, deg: d.deg, srv: d.srv, car: d.car }, vg: { nom: d.vn, com: d.vc, txt: d.vt, url: d.vu }, sav: d.sav.split("\n").map(x => x.trim()).filter(Boolean) } : d.app !== undefined ? { tk: { ...w.tk, app: d.app, cep: d.cep }, vg: { ...w.vg, nom: d.vn } } : {}), h: m && m !== (w.h?.length ? valeur(w) : 0) ? [...(w.h || []), { d: Date.now(), v: m, s: "" }] : w.h || [] };
};
/** Vin, autre boisson ou bière : le formulaire change, ce qui est déjà écrit reste. */
function changerGenre(t) {
  const f = t.form, A = f.dataset.f === "ajout" && E.ajout, avant = A ? A.w : E.gf?.w || C.vin(f.dataset.id); if (!avant) return; const w = lireForm(f, avant), n = { ...w, n: w.n || "" }; brouillon = null; if (A) A.w = n; else E.gf = { id: f.dataset.id, w: n }; dessiner();
}
const facesZoom = () => [["zimg", "‹ Voir devant"], ["zdos", "Voir derrière ›"], ["ztrois", "Voir la troisième ›"], ["zquatre", "Voir la quatrième ›"]].filter(([i]) => !$("#" + i).hidden);
/** Photo suivante dans la vue en grand ; après la dernière, retour à la première. */
const suivanteZoom = () => { const r = $("#zrail"), F = facesZoom(); return (Math.round(r.scrollLeft / (r.clientWidth || 1)) + 1) % (F.length || 1); };
const coteZoom = () => { $("#zcote").textContent = facesZoom()[suivanteZoom()]?.[1] || ""; };
$("#zrail").addEventListener("scroll", coteZoom, { passive: true });
const telecharger = (nom, texte, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texte], { type })); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); };
const date = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };
const bouteilles = (w, n) => Array.from({ length: n }, () => ["bts", { id: uid(), w, k: "", s: null }]);
const ranger = ids => { if (!ids.length) return; E.porte = { b: ids[0], file: ids.slice(1) }; E.ring = ""; E.lum = E.oq = ""; aller("cave"); };
function ajouter(w, q) { const id = uid(); if (E.ajout) E.ajout.id = id; w = { ...w, tv: w.tv || { d: Date.now(), s: "scan" }, ean: [...new Set([...(w.ean || []), ...(E.ajout?.code || E.code ? [E.ajout?.code || E.code] : [])])] }; E.code = ""; const B = bouteilles(id, q); C.poser([["vins", { ...w, id }], ...B]); E.ajout = null; brouillon = null; ranger(B.map(b => b[1].id)); ficheAuto(id); }
// ---------- Fiche presque vide : ce qui manque d'essentiel est demandé avant de créer
let demande = null;
/** lire : la fiche telle qu'elle est maintenant. faire : la suite, avec la fiche complétée. id : fiche déjà dans la cave. */
function demanderEssentiels(lire, faire, id = "") {
  const w = lire(), M = essentiels(w); if (!M.length) return faire(w);
  demande = { lire, faire, pre: id || uid() }; $("#mini").innerHTML = X.mini(w, M, { id, chercher: cherchable(w) && !!cle() && !R.demo && (!w.zb || !!lireRelais(etat.reg.rl?.v)) }); if (!$("#mini").open) $("#mini").showModal();
}
$("#mini").addEventListener("close", () => { demande = null; $("#mini").innerHTML = ""; });
const finirMini = w => { const { faire } = demande; $("#mini").close(); return faire(w); };
/** Producteur, style ou type trouvés dans une page qui parle bien de cette bouteille, ou dans une autre fiche de la cave. L'année n'est jamais devinée. */
async function trouverEssentiels(w) {
  const conf = lireRelais(etat.reg.rl?.v);
  if (w.zb) {
    if (!((await verifierScript()) >= 4)) return { m: "Il faut d'abord recoller le nouveau script : Compte, « Recherche en ligne »." };
    const L = tri(w, await pagesBoisson(conf, w, { jours: 30 })), r = prouver(w, L, await releverBoisson(w, L, cle())); return { vn: r.vg.nom, zt: r.zb.t, de: r.de.vn || r.de.t };
  }
  const e = enrichir(w); if (e.vg?.nom) return { vn: e.vg.nom, m: "D'après tes autres fiches." };
  if (!conf) { const n = (await estimer(e, cle())).fiche.vg.nom; return { vn: n, m: n && "D'après l'IA, sans page consultée." }; }
  const L = await rassembler(conf, e, await verifierScript()), r = L.some(p => parleDe(e, p)) ? await synthese(e, L, cle()) : null; return { vn: r?.vu.vn, de: r?.fk };
}
/** Range la bouteille en main, puis passe à la suivante. */
function poserIci(k) {
  const p = E.porte, z = C.casier(k.split(":")[0]); C.poser([["bts", { ...etat.bts[p.b], k }]]);
  if (p.file?.length) E.porte = { b: p.file[0], file: p.file.slice(1) }; else { E.porte = null; E.ring = z.zone ? "" : k; }
  dessiner(); if (z.zone) dit("Rangée : " + z.n + ".");
}
/** Le vin reconnu garde le code-barres et, s'il n'en a pas, la photo. */
function retenir(id, sansPhoto) { const a = E.ajout, w = C.vin(id); if (!a || !w) return; const n = { ...w }; if (a.code && !w.ean.includes(a.code)) n.ean = [...w.ean, a.code]; if (!sansPhoto && (!w.ph && !w.mq?.ph || w.pw) && a.ph) Object.assign(n, { ph: a.ph, pf: a.pf, pw: null }); if (!sansPhoto && a.w.nl) n.nl = joindreLots(w.nl, a.w.nl); if (n.ean !== w.ean || n.ph !== w.ph || n.nl !== w.nl) C.poser([["vins", n]]); E.code = ""; }
const aDroite = (rows = 3) => { const L = C.casiers(); return { x: L.length ? Math.max(...L.map(r => r.x + r.cols)) + 1 : 0, y: Math.max(rows, ...L.map(r => r.y + r.rows)) - rows }; };
const nomLibre = n => { const b = n.replace(/ \d+$/, ""), L = C.casiers().map(r => r.n); let i = 2; while (L.includes(b + " " + i)) i++; return b + " " + i; };
const nomCasier = r => ({ ...r, n: $("#rn")?.value.trim() || r.n });

const A = {
  // Statistiques : Z.k dit quel volet est ouvert ; voletStats() le montre après chaque affichage.
  statVoir(d) { Object.assign(E.stats, { k: d.k, tout: 0 }); dessiner(); $("#volet").scrollTop = 0; }, statFermer() { E.stats.k = ""; dessiner(); }, statTout() { E.stats.tout = 1; dessiner(); }, statLignes() { E.stats.lignes = 1; dessiner(); }, statGraphe(d) { E.stats.an = +d.k; dessiner(); },
  statFiltrer(d) { const Z = E.stats; Object.assign(Z, { f: [...Z.f.filter(x => x.d !== d.d || x.k !== d.k), { d: d.d, k: d.k, l: d.l }], k: "", tout: 0, lignes: 0 }); dessiner(); scrollTo(0, 0); }, statRetirer(d) { E.stats.f = E.stats.f.filter((x, i) => i !== +d.n); dessiner(); }, statEffacer() { Object.assign(E.stats, { f: [], c: "", k: "" }); dessiner(); }, statCouleur(d) { E.stats.c = d.k; dessiner(); },
  statAxe(d) { Object.assign(E.stats, { d: d.k, k: "", tri: "", lignes: 0 }); dessiner(); }, statTrait(d) { Object.assign(E.stats, { d: d.k, k: "", tri: "", lignes: 0, ...(d.c ? { c: d.c } : {}) }); hauteurs.delete("composition"); aller("composition"); },
  statBut(d) { garderReglages({ statBut: d.k }); dessiner(); }, statNon(d) { garderReglages({ statNon: d.k ? [...new Set([...(R.statNon || []), d.k])] : [] }); dessiner(); },
  fermerBilan() { $("#bilan").close(); }, voirBilan() { const v = compte?.voir; $("#bilan").close(); if (v) aller(v); },
  annulerBilan() { compte?.u?.(); E.maj = []; if (E.filtre === "maj") E.filtre = "tous"; dessiner(); rendu("Import annulé", ["Ta cave est comme avant."]); },
  humeur(d) { E.humeur = d.k; E.tour = 0; dessiner(); }, ouvrir(d) { E.suite = [...new Set([...document.querySelectorAll($("#volet").open ? "#volet [data-a=ouvrir]" : "#app [data-a=ouvrir]")].map(b => b.dataset.id))]; aller("vin-" + d.id); }, voir(d) { E.cr = []; E.filtre = d.k; E.q = d.q || ""; E.hq = ""; aller("vins"); }, filtrer(d) { E.filtre = d.k; dessiner(); }, allumer(d) { E.lum = d.k; dessiner(); },
  retour() { const v = route()[0]; if (v === "ajout") { E.ajout = null; brouillon = null; dessiner(); } else if (v === "casier") { E.ring = ""; aller("cave"); } else if (v === "note") aller("journal"); else if (history.length > 1) history.back(); else aller("accueil"); },
  casier(d) {
    if (E.porte && C.casier(d.id)?.zone) return poserIci(d.id + ":0:0");
    E.ring = ""; aller("casier-" + d.id);
  },
  nouveau() { C.poser([["cas", { ...aDroite(), id: uid(), n: "Casier " + (C.casiers().length + 1), cols: 6, rows: 3, mat: "metal" }]]); if (route()[0] === "casiers") dessiner(); else aller("casiers"); $("#app .rack:last-of-type")?.scrollIntoView({ block: "center" }); },
  nouvelleZone() { const noms = C.zones().map(z => z.n); C.poser([["cas", { id: uid(), zone: 1, n: ["Frigo", "Étagère", "Carton"].find(n => !noms.includes(n)) || "Autre endroit" }]]); dessiner(); },
  copierCasier(d) { const r = C.casier(d.id); C.poser([["cas", { ...r, ...aDroite(r.rows), id: uid(), n: nomLibre(r.n) }]]); dessiner(); $("#app .rack:last-of-type")?.scrollIntoView({ block: "center" }); dit("Casier copié."); },
  viderCasiers() { const u = C.poser(C.casiers().map(r => ["cas", { id: r.id, del: 1 }])); dessiner(); scrollTo(0, 0); dit("Casiers effacés, tes bouteilles sont toujours là.", u); },
  ranger(d) { ranger(C.aRanger().filter(b => b.w === d.id).map(b => b.id)); }, toutRanger() { ranger(C.aRanger().map(b => b.id)); }, lacher() { E.porte = null; dessiner(); }, passer() { const p = E.porte; E.porte = { b: p.file[0], file: [...p.file.slice(1), p.b] }; dessiner(); },
  place(d) {
    const b = C.plan()[d.k];
    if (E.porte) { if (b) return dit("Cette place est prise."); return poserIci(d.k); }
    if (b) { E.ring = E.ring === d.k ? "" : d.k; dessiner(); } else aller("choisir-" + d.k);
  },
  mettre(d, e) { const k = e.closest("[data-slot]").dataset.slot, b = C.aRanger().find(b => b.w === d.id); C.poser([["bts", { ...b, k }]]); E.ring = C.casier(k.split(":")[0]).zone ? "" : k; aller("casier-" + k.split(":")[0]); },
  deplacer() { E.porte = { b: C.plan()[E.ring].id }; E.ring = ""; if (C.casier(route()[1])?.zone) aller("cave"); else { dessiner(); scrollTo(0, 0); } }, retirer() { const u = C.poser([["bts", { ...C.plan()[E.ring], k: "" }]]); E.ring = ""; dessiner(); dit("Bouteille à ranger.", u); },
  ou(d) { E.ring = X.placees(d.id)[0]; E.lum = E.oq = ""; aller("casier-" + E.ring.split(":")[0]); },
  taille(d) {
    const id = d.id || route()[1], r = nomCasier(C.casier(id)), avant = C.aRanger().length, v = Math.max(1, Math.min(d.d === "cols" ? 14 : 20, r[d.d] + +d.v)), plus = v - r[d.d], bord = d.d === "cols" ? r.x + r.cols : r.y + r.rows; if (!plus) return;
    // Un casier qui grandit pousse ses voisins au lieu de les recouvrir.
    const pousse = plus > 0 ? C.casiers().filter(o => o.id !== id && (d.d === "cols" ? o.x >= bord : o.y >= bord && o.x < r.x + r.cols && r.x < o.x + o.cols)).map(o => ["cas", { ...o, [d.d === "cols" ? "x" : "y"]: o[d.d === "cols" ? "x" : "y"] + plus }]) : [];
    C.poser([["cas", { ...r, [d.d]: v }], ...pousse]); dessiner(); const n = C.aRanger().length - avant; if (n > 0) dit(pl(n, "bouteille") + " à ranger ailleurs.");
  },
  matiere(d) { C.poser([["cas", { ...nomCasier(C.casier(d.id || route()[1])), mat: d.k }]]); dessiner(); },
  supprCasier(d) { const u = C.poser([["cas", { id: d.id || route()[1], del: 1 }]]); if (route()[0] === "casiers") dessiner(); else aller("cave"); dit("Supprimé. Les bouteilles rangées là sont à ranger.", u); },
  /** Ouvre ou referme le formulaire : une réservation à changer (b), ou une nouvelle pour ce vin (id). */
  reserver(d) { E.resa = d.b || (d.id ? "+" + d.id : ""); brouillon = null; dessiner(); if (E.resa) montrer("#resa"); },
  liberer(d) { const b = etat.bts[d.id]; if (!b) return; const u = C.poser([["bts", resas.liberer(b)]]); E.resa = ""; dessiner(); dit("Elle n'est plus réservée.", u); },
  ouvrirResa(d) { const b = etat.bts[d.id]; if (!b || b.s) return; E.sort = b.id; aller("sortie-" + b.w); },
  encore(d) { const [b] = bouteilles(d.id, 1); C.poser([b]); ranger([b[1].id]); }, plusSimple() { E.humeur = "simple"; E.tour = 0; aller("accueil"); },
  /** Un seul geste, sauf s'il y a une raison de réfléchir avant. */
  /** Un spiritueux ouvert reste en cave : on note seulement la date. Il en sort quand la bouteille est finie. */
  entamer(d) {
    const L = C.enCave(d.id), k = C.plan()[E.ring], b = d.b ? etat.bts[d.b] : k?.w === d.id && !k.xo ? k : L.find(b => !b.xo && !resas.active(b)) || L.find(b => !b.xo); if (!b || b.s) return;
    const mot = resas.active(b) ? " Elle était réservée." : "", u = C.poser([["bts", { ...b, xo: b.xo ? null : Date.now() }]]); dessiner(); dit(b.xo ? "Notée comme pas encore ouverte." : `Ouverte aujourd'hui. Elle reste dans ta cave.${mot}`, u);
  },
  finir(d) { const b = etat.bts[d.b]; if (!b || b.s) return; E.sort = b.id; aller("sortie-" + b.w); },
  ouvre(d) { if (genre(C.vin(d.id)) === "s") { const k = C.plan()[E.ring], b = k?.w === d.id ? k : null; return b?.xo ? A.finir({ b: b.id }) : A.entamer(d); } if (X.prudence(d.id)) return aller("sortie-" + d.id); sortir(d.id, { w: "Bue" }); }, ouvreQuand(d) {
    const c = etat.bts[E.sort], b = c?.w === d.id && !c.del && !c.s ? c : resas.aPrendre(C, d.id, E.ring);
    if (b && !b.xo && genre(C.vin(d.id)) === "s") { E.sort = ""; aller("vin-" + d.id); return A.entamer({ id: d.id, b: b.id }); } // un spiritueux ouvert reste en cave
    sortir(d.id, { w: "Bue" });
  },
  voirLendemain() { montrer("#lendemain"); },
  pasNoter(d) { const b = etat.bts[d.id]; C.poser([["bts", { ...b, s: { ...b.s, z: 1 } }]]); dessiner(); },
  moment(d, e) { const f = e.closest("form"), i = f.elements.q; i.value = i.value === d.v ? "" : d.v; peindre(f); noter(f); },
  accepterPeriode() { const P = E.propose, w = P && C.vin(P.id); E.propose = null; if (!w) return dessiner(); const u = C.poser([["vins", maPeriode(w, P.f, P.t)]]); dessiner(); dit(`Période changée : de ${P.f} à ${P.t}.`, u); }, refuserPeriode() { E.propose = null; dessiner(); },
  reprendrePeriode(d) { const w = C.vin(d.id); if (!w?.po) return; const u = C.poser([["vins", reprendre(w)]]); dessiner(); dit("Période d'origine reprise.", u); },
  async prevenir() {
    if (R.avis) { garderReglages({ avis: 0 }); try { await (await navigator.serviceWorker.ready).periodicSync?.unregister("hier"); } catch { } dessiner(); return dit("Notification du lendemain coupée."); }
    try {
      const r = await navigator.serviceWorker.ready; if (!r.periodicSync || !APP.installee()) return dit("Il faut l'appli installée sur l'écran d'accueil d'un téléphone Android, avec Chrome."); if (await Notification.requestPermission() !== "granted") return dit("Les notifications sont refusées pour l'appli. Tu peux les autoriser dans les réglages d'Android.");
      await r.periodicSync.register("hier", { minInterval: 6 * 36e5 }); garderReglages({ avis: 1 }); dessiner(); dit("C'est activé.");
    } catch (e) { console.warn("avis", e?.message); dit("Chrome refuse pour l'instant. Il l'accepte quand l'appli est souvent utilisée : réessaie dans quelques jours."); }
  },
  etoile(d, e) { const f = e.closest("form"), i = f.elements.n; i.value = i.value === d.v ? "" : d.v; peindre(f); noter(f); }, choix(d, e) { const f = e.closest("form"), i = f.elements[d.n]; i.value = i.value === d.v && d.n === "o" ? "" : d.v; peindre(f); noter(f); },
  remettre(d) { const u = C.poser([["bts", { ...etat.bts[d.id], s: null }]]); dessiner(); dit("Bouteille remise en cave.", u); },
  demanderSuppr(d) { E.suppr = d.id; dessiner(); $("#suppr").scrollIntoView({ block: "center" }); }, garderVin() { E.suppr = ""; dessiner(); },
  supprVin(d) { E.suppr = ""; const u = C.poser([["vins", { id: d.id, del: 1 }], ...C.toutes().filter(b => b.w === d.id).map(b => ["bts", { id: b.id, del: 1 }])]); aller("vins"); dit("Vin supprimé.", u); },
  // Devant et derrière côte à côte : le doigt vers la gauche fait venir le dos.
  zoom(d) {
    const w = C.vin(d.id), r = $("#zrail"), deux = [w.ph, w.to, w.tr, w.tq].filter(Boolean).length > 1; $("#zimg").hidden = !w.ph; $("#zdos").hidden = !w.to; $("#ztrois").hidden = !w.tr; if (w.tr) $("#ztrois").src = w.tr; $("#zquatre").hidden = !w.tq; if (w.tq) $("#zquatre").src = w.tq; if (w.ph) $("#zimg").src = w.ph; if (w.to) $("#zdos").src = w.to;
    $("#zcote").hidden = !deux; if (!$("#zoom").open) $("#zoom").showModal(); r.scrollTo({ left: Math.max(0, facesZoom().findIndex(([i]) => i === { dos: "zdos", trois: "ztrois", quatre: "zquatre" }[d.cote])) * r.clientWidth, behavior: "instant" }); coteZoom();
  },
  zoomCote() { const r = $("#zrail"); r.scrollTo({ left: suivanteZoom() * r.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); },
  oterAvant(d) { const u = C.poser([["vins", { ...C.vin(d.id), ph: "", pf: 0, pw: null }]]); dessiner(); dit("Photo de devant supprimée.", u); },
  fermerZoom() { $("#zoom").close(); },
  main() { const A = E.ajout; E.ajout = A?.p ? { w: neuf(), src: A.src, p: A.p, ph: "" } : { w: neuf() }; if (A?.p) return cadrer(A.p, "", A); dernier = ""; dessiner(); },
  quantite(d) { E.ajout.q = Math.max(1, Math.min(60, (E.ajout.q || 1) + +d.v)); $("#qty").textContent = E.ajout.q; }, recadrer() { cadrer(E.ajout.p, "ajout"); },
  invDebut() { garderReglages({ inv: { d: Date.now(), l: null, vus: {}, plus: [], faits: [] } }); dessiner(); }, invLieu(d) { R.inv.l = d.id; E.ic = null; E.iq = ""; garderInv(); dessiner(); scrollTo(0, 0); }, invLieux() { R.inv.l = null; E.ic = null; garderInv(); dessiner(); scrollTo(0, 0); },
  invFait() { const i = R.inv; if (!i.faits.includes(i.l)) i.faits.push(i.l); A.invLieux(); }, invAbandon() { const i = R.inv; garderReglages({ inv: null }); dessiner(); dit("Inventaire effacé.", () => garderReglages({ inv: i })); },
  invTape(d) { const m = invPointer(d.id, E.ic?.code); dit(m); }, invOter(d) { const L = lieux(C), i = R.inv, b = C.enCave(d.id).find(b => i.vus[b.id] === i.l); if (b) delete i.vus[b.id]; else { const n = i.plus.findIndex(p => p.w === d.id && p.l === i.l); if (n >= 0) i.plus.splice(n, 1); } garderInv(); dessiner(); }, invAnnuleChoix() { E.ic = null; dessiner(); },
  invCodes() {
    lecteur(c => { const K = parCode(c).filter(w => C.enCave(w.id).length); if (!K.length) { E.ic = { L: [], code: c }; dessiner(); dit("Code encore inconnu. Trouve ce vin par son nom ou en photo : le code sera retenu."); return true; } const m = invVu(K, c); if (!m) return true; $("#lmsg").textContent = m; return false; }, invPhoto, "Montre un code-barres, ou l'étiquette puis touche le bouton.");
  },
  invSortir(d) { const u = C.poser([["bts", { ...etat.bts[d.id], k: "", s: { d: Date.now(), w: "Absente à l'inventaire" } }]]); dessiner(); dit("Sortie de la cave. Tu la retrouves dans Vins, « Sorties ».", u); },
  invBouger() {
    const P = Object.fromEntries(Object.entries(C.plan()).map(([k, b]) => [k, C.vin(b.w)])), F = [];
    for (const [b, l] of bilan(R.inv, C).bouge) { const r = C.casier(l), s = r && !r.zone ? suggerer(C.vin(b.w), [r], P) : null, k = r?.zone ? l + ":0:0" : s?.k || ""; if (s) P[k] = C.vin(b.w); F.push(["bts", { ...b, k }]); }
    const u = C.poser(F); dessiner(); dit("Déplacements notés.", u);
  },
  invAjouter(d) { const p = R.inv.plus[+d.v], [b] = bouteilles(p.w, 1), r = C.casier(p.l); b[1].k = r?.zone ? p.l + ":0:0" : ""; C.poser([b]); R.inv.plus.splice(+d.v, 1); R.inv.vus[b[1].id] = r?.zone ? p.l : ""; garderInv(); dessiner(); dit(r?.zone ? "Bouteille ajoutée." : "Bouteille ajoutée, à ranger."); }, invIgnorer(d) { R.inv.plus.splice(+d.v, 1); garderInv(); dessiner(); },
  async serieAvant(d) { const S = E.serie, L = S?.L.filter(x => S.av?.includes(x.id)) || []; S.av = null; if (d.v) { S.L = S.L.filter(x => !L.includes(x)); for (const x of L) if (x.e !== "ok") await serieMenage({ ...x, e: "" }); } await garderSerie(); dessiner(); dit(d.v ? "Retirée du compte. Les fiches gardent leurs photos." : "Gardée dans le compte."); },
  async serieScanner() { if (R.galerie) await galeriePrete(); serieScanner(); },
  scanCest(d) { return scanFaire(F => F.q && scanCompter(d.id, F.q.c)); }, scanPlus(d) { return scanFaire(F => F.q && scanCompter(d.id, F.q.c, { plus: 1 })); },
  scanPasser() { return scanFaire(F => { F.q = null; F.m = "Pas comptée. Passe à la suivante."; F.dx = ""; }); },
  scanAutre() { return scanFaire(F => { if (F.q) { if (F.q.t !== "an") F.q = { ...F.q, t: "an", av: F.q }; return; } const x = E.serie?.L.find(x => x.id === F.dx); if (x?.k) F.q = { t: "an", L: [x.w], c: x.c[0], x: x.id, av: null }; }); },
  scanRetour() { return scanFaire(F => { F.q = F.q?.av || null; }); },
  scanAnnuler() { return scanFaire(async F => { await vifFile; if (!F.dx) return; await scanRetirer(F.dx); F.m = "Annulé, elle n'est plus comptée."; serieVue(); }); },
  async seriePrendre() { await galeriePrete(); seriePrendre(); }, vifSeul() { const F = E.vif; if (F?.e !== "b") return; F.e = "a"; F.n++; F.h.push({ k: "s", id: F.id }); vifPeindre(); }, vifRefaire, vifEncore() { const F = E.vif; if (F?.e !== "a" || !F.h.length) return; F.e = "b"; F.n--; F.h.push({ k: "e", id: F.id }); vifPeindre(); }, async serieFace(d) { const x = E.serie.lot.find(x => x.p === d.id); if (!x) return; x.f = { a: "b", b: "x", x: "a" }[x.f]; x.m = 1; E.serie.lot = serie.alterner(E.serie.lot); dessiner(); await garderSerie(); },
  async serieVider() { const L = E.serie.lot, V = E.serie.vu; E.serie.lot = []; E.serie.vu = []; await garderSerie(); dessiner(); dit(`${pl(L.length, "photo")} retirée${L.length > 1 ? "s" : ""}. Tes photos restent dans ta galerie.`, () => { E.serie.lot = [...L, ...E.serie.lot]; E.serie.vu = [...V, ...E.serie.vu]; garderSerie(); }); },
  async serieCompter() {
    const S = E.serie, G = serie.grouper(S.lot); S.fini = 0; S.L.push(...G.map(g => ({ id: uid(), a: g.a.p, b: g.b.map(x => x.p), c: [...new Set([g.a, ...g.b].map(x => x.c).filter(Boolean))], e: cle() ? "att" : "doute", C: [], w: "", d: 0 })));
    if (!cle()) for (const x of S.L) if (x.e === "doute" && !x.C.length) x.C = parCode(x.c[0]).map(w => w.id);
    const X = S.lot.filter(x => x.f === "x").map(x => x.p); S.lot = []; garderReglages({ photosApres: 0 }); await garderSerie(); await serie.oter(X.flatMap(p => ["p" + p, "m" + p])); dessiner(); scrollTo(0, 0); dit(`${pl(G.length, "bouteille")} à reconnaître.`); serieLire();
  },
  async serieCest(d) { const x = E.serie.L.find(x => x.id === d.s); if (!x || x.e !== "doute") return; await serieSansLecture(x); await serieEst(x, d.id); const w = C.vin(d.id); await serieSuite(); dit(`Comptée : ${w.n}${w.y ? " " + w.y : ""}.`); },
  async seriePlusTard(d) { const L = E.serie.L.filter(x => x.e === "doute"), i = L.findIndex(x => x.id === d.id); E.sd = L[(i + 1) % L.length].id; E.sq = ""; brouillon = null; dessiner(); },
  /** Plusieurs photos d'une seule bouteille, comptées à tort comme deux. */
  async serieMeme(d) {
    const S = E.serie, i = S.L.findIndex(x => x.id === d.id), x = S.L[i], v = S.L[i - 1]; if (!x || !v || x.e !== "doute") return; v.b = [...v.b, x.a, ...x.b].filter(Boolean); v.c = [...new Set([...v.c, ...x.c])]; v.dv = 0; if (v.e === "ok") v.d = 1; S.L.splice(i, 1); await serie.oter(["r" + x.id, "u" + x.id, "d" + x.id]); await serieSuite(); dit("Photos ajoutées à la bouteille précédente.");
  },
  async serieJeter(d) { const S = E.serie, i = S.L.findIndex(x => x.id === d.id), [x] = S.L.splice(i, 1); await serieSuite(); dit("Cette bouteille n'est pas comptée.", () => { S.L.splice(i, 0, x); garderSerie(); }); },
  async seriePasLui(d) {
    const S = E.serie, x = S.L.find(x => x.id === d.id); if (!x || x.e !== "ok") return; await serieDefaire(x);
    E.minis[x.a] ||= await serie.lireCle("m" + x.a) || ""; for (const p of x.b) E.minis[p] ||= await serie.lireCle("m" + p) || ""; E.sq = ""; brouillon = null; await garderSerie(); E.sd = x.id; dessiner(); $("#sdoute")?.scrollIntoView({ block: "start" });
  },
  /** Avec ou sans retouche de lumière, pour cette étiquette seulement. */
  async serieRetouche(d) {
    const x = E.serie.L.find(x => x.id === d.id), r = x && await serie.lireCle("r" + x.id), w = C.vin(x?.w); if (!r?.autre || w?.ph !== r.ph) return dit("Cette photo a changé depuis.");
    await serie.mettre("r" + x.id, { ...r, ph: r.autre, autre: r.ph }); x.rt = x.rt ? 0 : 1; await serieNoter(x, w, { ...w, ph: r.autre }); await garderSerie(); dessiner(); dit("Étiquette changée.");
  },
  serieAjouter(d) { const u = C.poser(bouteilles(d.id, +d.n)); dessiner(); dit(+d.n > 1 ? "Bouteilles ajoutées, à ranger." : "Bouteille ajoutée, à ranger.", u); },
  async serieFini(d) { E.serie.fini = +d.v; await garderSerie(); dessiner(); if (+d.v) { const m = $("#smanque"); if (m) { m.open = true; m.scrollIntoView({ block: "start" }); } } },
  async serieFin() { const S = E.serie; E.serie = null; E.minis = {}; await serieFile; await serie.vider(); garderReglages({ invFait: Date.now() }); dessiner(); dit("Inventaire terminé. Tes fiches gardent leurs photos.", () => { E.serie = S; garderSerie(); }); },
  invFin() { garderReglages({ inv: null, invFait: Date.now() }); aller("cave"); dit("Inventaire terminé."); },
  plat(d) { E.plat = d.k === "mer" ? "Fruits de mer" : FAMILLES[d.k].l; E.tourP = 0; dessiner(); }, tournerPlat() { E.tourP += 3; $("#ouvrir").innerHTML = X.ouvrirQuoi(); },
  separer(d) { const w = C.vin(d.id), k = cleVin(w), L = C.vins().filter(x => cleVin(x) === k && !x.sp), u = C.poser(L.map(x => ["vins", { ...x, sp: 1 }])); dessiner(); dit("Vins séparés dans la liste.", u); },
  reunirVin(d) { const w = C.vin(d.id), k = cleVin(w), L = Object.values(etat.vins).filter(x => !x.del && x.sp && cleVin(x) === k), u = C.poser(L.map(x => ["vins", { ...x, sp: 0 }])); dessiner(); dit("Millésimes réunis dans la liste.", u); },
  autresIdees() { E.tour += 3; $("#ouvrir").innerHTML = X.ouvrirQuoi(); },
  rayon(d) { E.bg = d.g; E.bq = E.hq.trim(); aller("boissons-" + d.g); }, avecPlat() { E.plat = E.hq.trim(); E.tourP = 0; E.hq = ""; dessiner(); $("#plat").scrollIntoView({ block: "center" }); },
  voisin(d) {
    const [v, id] = route(), n = +d.v; if (v !== "vin") return; const S = X.suite(id), suivant = S[S.indexOf(id) + n]; if (!suivant) return;
    E.neufs = E.apport = null; E.suppr = E.champ = E.mots = E.note = E.gout = ""; brouillon = null;
    const changer = () => { history.replaceState(null, "", "#vin-" + suivant); remplace = true; dessiner(); remplace = false; };
    document.startViewTransition ? document.startViewTransition({ update: changer, types: [n > 0 ? "suivant" : "precedent"] }) : changer();
  },
  /** Date d'entrée en cave, en un geste. « ok » confirme celle de l'ajout dans l'appli. */
  entree(d) { const w = C.vin(d.id), tv = d.v === "ok" ? { ...w.tv, s: "moi" } : entree(d.v); if (!tv) return; const u = C.poser([["vins", { ...w, tv }]]); dessiner(); dit(d.v === "ok" ? "Date confirmée." : `Noté : chez toi depuis ${quandEntree(tv)}.`, u); },
  /** Année possible d'après le lot : c'est lui qui l'accepte. Dans un formulaire, elle remplit seulement la case. */
  anneeLot(d, e) { const y = nombre(d.v), c = e?.closest("form")?.elements.y; if (c) { c.value = y; c.dispatchEvent(new Event("input", { bubbles: true })); e.closest(".note").hidden = true; c.focus(); return dit(`Année mise à ${y}. Enregistre pour la garder.`); } const w = C.vin(d.id); if (!w || w.y) return; const u = C.poser([["vins", autreMillesime(w, { ...w, y })]]); anChange(w); dessiner(); dit(`Millésime noté : ${y}.`, u); },
  sansAn(d) { const w = C.vin(d.id), u = C.poser([["vins", { ...w, tz: 1 }]]); dessiner(); dit("Noté : sans millésime.", u); },
  /** Le nom vient du code-barres : il reste l'année et l'étiquette à vérifier. */
  prendreCode() { const x = R.codes?.[E.code]; if (x?.e !== "trouve") return; const zb = boissonSure(x.zb, x.n); fermerLecteur(); E.ajout = { w: { ...neuf(), n: x.n, c: x.c, ...(zb ? { zb, cl: volumeDe(zb.g) } : {}) }, code: E.code, msg: `Nom trouvé avec le code-barres, d'après ${x.s}. Vérifie-le${x.zb ? "" : ", puis ajoute l'année"}.`, lien: x.u }; dernier = ""; aller("ajout"); },
  oterTrois(d) { const k = VUES[d.n]; if (!d.id) { garderForm(); E.ajout.w = { ...E.ajout.w, [k]: "" }; return dessiner(); } const u = C.poser([["vins", { ...C.vin(d.id), [k]: "" }]]); dessiner(); dit("Photo supprimée. Ce qui a été lu reste.", u); },
  oterDos(d) { if (!d.id) { garderForm(); E.ajout.w = { ...E.ajout.w, to: "", tp: 0 }; return dessiner(); } const u = C.poser([["vins", { ...C.vin(d.id), to: "", tp: 0 }]]); dessiner(); dit("Photo de derrière supprimée. Ce qui a été lu reste.", u); },
  mots(d) { E.mots = E.mots === d.id ? "" : d.id; brouillon = null; dessiner(); },
  plus(d) { E.plus = E.plus === d.id ? "" : d.id; brouillon = null; dessiner(); if (E.plus) montrer("#special"); }, provenance(d, e) { const f = e.closest("form"); f.elements.pq.value = d.v; f.querySelectorAll("[data-a=provenance]").forEach(b => b.setAttribute("aria-pressed", b === e)); noter(f); },
  oterAchat(d) { const w = C.vin(d.id), u = C.poser([["vins", estEnvie(C, w) ? { id: w.id, del: 1 } : { ...w, rp: 0 }]]); if (route()[0] === "envie") aller("achats"); else dessiner(); dit("Retirée de la liste.", u); },
  surListe(d) { const u = C.poser([["vins", { ...C.vin(d.id), rp: 1 }]]); dessiner(); dit("Ajoutée à ta liste.", u); },
  voirAchat(d) { aller("envie-" + d.id); }, filtreAchats(d) { E.ga = E.ga === d.v ? "" : d.v; dessiner(); },
  /** « Ça me tente » : la bouteille vue en magasin rejoint la liste, sans entrer en cave, et la recherche part aussitôt. */
  tente() {
    const a = E.ajout, f = $("form[data-f=ajout]"); if (!a) return; let w = f ? lireForm(f, a.w) : a.w, tard = 0;
    if (!w.n) { if (!a.ph) { f?.reportValidity(); return; } tard = 1; w = { ...neuf(), n: "Étiquette à lire", to: w.to, tp: w.tp, tr: w.tr, tq: w.tq, todo: 1 }; }
    const id = a.id = uid(), m = R.magasin?.t > Date.now() - 3 * 36e5 ? R.magasin.m : "";
    C.poser([["vins", { ...w, id, ph: a.ph || "", pf: a.pf, ean: [...new Set([...(w.ean || []), ...(a.code ? [a.code] : [])])], sh: { d: Date.now(), m } }]]);
    E.ajout = null; E.code = ""; brouillon = null; location.replace("#envie-" + id); if (!tard) ficheAuto(id, 1); else lireEnAttente(); dit(tard ? "Gardée. Son étiquette sera lue dès que possible." : "Gardée dans tes envies.");
  },
  /** Achetée, en un geste. Au retour à la maison (bouteille rescannée), on passe tout de suite au rangement. */
  achete(d) { const w = C.vin(d.id); if (w) acheterCa(w, { b: w.sh?.v || 0 }); },
  async partagerAchats() { const o = { title: "À acheter", text: X.texteAchats() }; try { if (navigator.share) { await navigator.share(o); dit("Liste envoyée."); } else { await navigator.clipboard.writeText(o.text); dit("Liste copiée."); } } catch (e) { dit(e.name === "AbortError" ? "Envoi annulé." : "L'envoi n'a pas marché."); } },
  imprimer() { try { print(); } catch { dit("L'impression n'est pas disponible ici. Essaie depuis un ordinateur."); } },
  noter(d) { E.note = E.note === d.id ? "" : d.id; brouillon = null; dessiner(); $("#noteperso")?.focus(); },
  mot(d) { const w = C.vin(d.id); if (!w) return; const L = w.ta || []; C.poser([["vins", { ...w, ta: L.includes(d.v) ? L.filter(m => m !== d.v) : [...L, d.v] }]]); dessiner(); },
  champ(d) { E.champ = E.champ === d.k ? "" : d.k; brouillon = null; dessiner(); $("#chv")?.focus(); },
  voirMacaron(d) { const p = C.vin(d.id)?.or?.[+d.n]; if (!p?.im) return; const i = document.createElement("img"); i.src = p.im; i.alt = ""; i.style.cssText = "width:min(70vw,280px);border-radius:12px;display:block;margin:auto"; $("#ceimg").replaceChildren(i); $("#cenom").textContent = `${p.d}, ${p.s}. Lue sur ta bouteille.`; $("#ean").showModal(); },
  voirCode(d) { $("#ceimg").innerHTML = codeBarres(d.c); $("#cenom").textContent = d.n; $("#ean").showModal(); }, fermerCode() { $("#ean").close(); }, oterCode(d) { const w = C.vin(d.id), u = C.poser([["vins", { ...w, ean: w.ean.filter(c => c !== d.c) }]]); dessiner(); dit("Code-barres retiré.", u); },
  async repas(d) {
    if (E.repas) return; E.repas = d.id; E.neufs = null; dessiner(); let x;
    try {
      const w = C.vin(d.id), avant = w.acc.length ? w.acc : PLATS[w.c] || [], vu = new Set(avant.map(a => a.toLowerCase())), p = (await idees({ ...w, vieux: w.t && w.t <= new Date().getFullYear() }, avant, cle())).filter(a => !vu.has(a.toLowerCase()));
      if (p.length) C.poser([["vins", { ...C.vin(d.id), acc: [...p, ...avant].slice(0, 9) }]]); E.neufs = { id: d.id, n: p.length };
    } catch (e) { x = e; }
    E.repas = ""; dessiner(); if (x) return expliquer(x, () => A.repas(d)); montrer("#repas"); if (!E.neufs.n) return dit("Pas de nouvelle idée cette fois."); $("#voix").textContent = E.neufs.n ? "Nouvelles idées de repas : " + C.vin(d.id).acc.slice(0, E.neufs.n).join(", ") : "Pas de nouvelle idée.";
  },
  async essayer() { if (C.vins().length || R.fid) return; fusionner(etat, lire(exemple())); garderReglages({ demo: 1, sale: 0 }); await local(); dessiner(); scrollTo(0, 0); dit("Voici une cave d'exemple. Touche à tout, rien n'est envoyé."); },
  async finEssai() { await quitterExemple(); aller("accueil"); scrollTo(0, 0); dit("Exemple effacé. À toi."); },
  async installer() { if (!installe) return; const i = installe; installe = null; i.prompt(); await i.userChoice.catch(() => { }); dessiner(); },
  fermerSouci() { $("#souci").close(); }, encoreSouci() { $("#souci").close(); const f = refaire; refaire = null; f?.(); }, souciCle() { $("#souci").close(); aller("reglages"); setTimeout(() => montrer("", "Lecture des étiquettes et IA"), 150); },
  async copierScript() {
    // Script déjà en service : même jeton, sinon l'adresse enregistrée ne répondrait plus.
    const j = lireRelais(etat.reg.rl?.v)?.jeton || R.jeton || nouveauJeton(); if (R.jeton !== j) garderReglages({ jeton: j });
    try { await navigator.clipboard.writeText(script(R.jeton)); dit("Script copié. Colle-le dans Google Apps Script."); } catch { const t = $("#code"); t.hidden = false; t.value = script(R.jeton); t.select(); dit("Copie le texte sélectionné."); }
  },
  oterRelais() { const u = C.poser([["reg", { id: "rl", v: "" }]]); dessiner(); dit("Recherche en ligne coupée. L'IA donnera des estimations.", u); },
  critere(d) { E.cr = [{ k: d.k, v: d.v }]; E.filtre = "tous"; E.q = ""; E.pan = 0; hauteurs.delete("vins"); aller("vins"); },
  /** Ajoute ou retire un critère, sans toucher aux autres. */
  trier(d) { const L = E.cr.filter(x => x.k !== d.k || x.v !== d.v); E.cr = L.length < E.cr.length ? L : [...L, { k: d.k, v: d.v }]; dessiner(); }, toutOter() { E.cr = []; E.filtre = "tous"; E.q = ""; dessiner(); }, vider(d) { const t = $("#" + d.for); t.value = ""; t.dispatchEvent(new Event("input", { bubbles: true })); t.focus(); }, panneau() { E.pan = E.pan ? 0 : 1; dessiner(); }, plusPlat() { E.tousPlats = 1; X.liste(); },
  /** Revenir à une copie : d'abord ce que ça change, ensuite seulement le geste. Une copie de l'état actuel est gardée avant. */
  async voirCopie(d) { try { const c = await copies.ouvrir(d.k), r = copies.retour(etat, c); E.copie = { k: d.k, ...r.bilan, n: r.L.length }; } catch (e) { console.error(e); E.copie = null; dit("Cette copie ne peut pas être lue."); } dessiner(); montrer("#copieok"); },
  pasCopie() { E.copie = null; dessiner(); },
  async revenir(d) {
    try {
      const c = await copies.ouvrir(d.k); await copies.copier(etat, "avant un retour en arrière"); const { L, bilan: b } = copies.retour(etat, c), u = L.length ? C.poser(L) : null; await enregistre(); await relireCopies(); E.copie = null; dessiner();
      rendu("Ta cave est revenue en arrière", [`Elle compte de nouveau ${pl(b.bouteilles, "bouteille")}.`, R.fid && "Le retour part aussi vers l'autre téléphone à la prochaine synchronisation.", "L'état d'avant est gardé dans la liste des copies, si tu changes d'avis."], { u, voir: "accueil", bouton: "Voir l'accueil" });
    } catch (e) { console.error(e); rendu("Le retour n'a pas marché", ["Ta cave n'a pas changé."], { detail: `${e?.message || ""}, version ${VERSION}` }); }
  },
  async exporterCopie(d) { try { const c = E.copies.find(x => x.k === d.k); telecharger(`ma-cave-${new Date(c.t).toLocaleDateString("sv")}.json`, ecrire(await copies.ouvrir(d.k)), "application/json"); } catch (e) { dit("Cette copie ne peut pas être lue."); } },
  gout(d) { E.gout = E.gout === d.k ? "" : d.k; dessiner(); },
  /** Un mot de goût choisi à la main : il ne sera plus remplacé. */
  choisirGout(d) {
    const w = C.vin(d.id), k = d.k; if (!w) return; const P = profil(w), multi = k === "m" || k === "a", v = multi ? P[k].includes(d.v) ? P[k].filter(x => x !== d.v) : [...P[k], d.v].slice(-(k === "m" ? 3 : 4)) : P[k] === d.v ? "" : d.v;
    C.poser([["vins", { ...w, si: { ...w.si, [k]: v, o: { ...w.si?.o, [k]: "moi" } } }]]); dessiner();
  },
  entierDos() { const A = E.ajout; if (!A?.dosV) return; garderForm(); const net = !A.w.tp; A.w = { ...A.w, to: net ? A.dosV.net : A.dosV.entier, tp: net ? 1 : 0 }; dessiner(); },
  async recadrerDos(d) {
    const w = C.vin(d.id); if (!w?.to || E.dosLit) return; if (!cle() || !navigator.onLine) return dit("Le recadrage a besoin du réseau et de la lecture d'étiquettes."); E.dosLit = d.id; dessiner(); let net = "", x = null;
    try { const i = await imageDe(w.to); net = await dosNet({ src: w.to, w: i.width, h: i.height }); } catch (e) { x = e; }
    E.dosLit = ""; const a = C.vin(d.id), u = net && a?.to === w.to ? C.poser([["vins", { ...a, to: net, tp: 1 }]]) : null; dessiner(); if (x) return expliquer(x, () => A.recadrerDos(d)); dit(u ? "Photo recadrée." : "Je n'ai pas trouvé les bords de l'étiquette. La photo reste entière.", u || undefined);
  },
  /** Dos déjà photographié, jamais lu comme celui d'une bière : on lit la photo gardée, sans la refaire. */
  async lireDosGarde(d) {
    const w = C.vin(d.id); if (!w?.to || !w.zb || E.dosLit) return; if (!cle() || !navigator.onLine) return dit("La lecture du dos a besoin du réseau et de ta clé Gemini."); E.dosLit = d.id; dessiner(); let r = null, x = null;
    try { r = await lireDos(w.tr || w.tq ? [w.to, w.tr, w.tq].filter(Boolean) : w.to, cle(), "", w.zb); } catch (e) { x = e; }
    E.dosLit = ""; const a = C.vin(d.id); if (!r || a?.to !== w.to || !a.zb) { dessiner(); return x && expliquer(x, () => A.lireDosGarde(d)); }
    const n = { ...avecDos(a, r, code13(r.code), "", a.to), tp: a.tp }, plus = gagne(a, n), u = C.poser([["vins", n]]), q = enAttente(C.vin(d.id)); dessiner();
    dit(plus.length ? `Complété avec le dos : ${plus.join(", ")}.${q ? " Une question t'attend en haut de la fiche." : ""}` : q ? "Le dos dit autre chose que ta fiche : réponds en haut." : "Rien de plus à lire sur cette photo. Si le texte y est trop petit, refais-la de plus près depuis « Modifier ».", u);
  },
  voirMaj() { E.filtre = "maj"; E.q = ""; E.cr = []; hauteurs.delete("vins"); aller("vins"); },
  recharger() { location.hash = "accueil"; location.reload(); },
  decor(d) { garderReglages({ deco: d.k }); habiller(d.k); dessiner(); },
  codeBarres(d) {
    if (d.pour === "vin") return lecteur(c => { const w = C.vin(d.id); C.poser([["vins", { ...w, ean: [...new Set([...w.ean, c])] }]]); dessiner(); dit("Code-barres retenu."); return true; });
    if (d.pour === "ajout") { garderForm(); return lecteur(c => { if (E.ajout) E.ajout.code = c; dessiner(); dit("Code-barres retenu."); return true; }); }
    lecteur(c => { codeLu(c); return true; });
  }, fermerLecteur() { fermerLecteur(); if (route()[0] === "ajout" && E.code) dessiner(); }, scanner,
  async declencher(d, b) {
    const v = $("#lvid"), f = prendre, n = seance; if (!f || !v.videoWidth || b.disabled) return; const image = capture(v); b.disabled = true; $("#lmsg").textContent = "Photo en cours, ne bouge pas."; if (f.suite) { const o = await photoBrute(); b.disabled = false; if (n === seance) f(image, o); return; }
    const p = await vraiePhoto(); b.disabled = false; if (n !== seance) return; fermerLecteur(); f(p || image);
  },
  async objectif() { const i = objectifs.findIndex(o => o.deviceId === piste()?.getSettings?.().deviceId), o = objectifs[(i + 1) % objectifs.length]; if (!o) return; try { await filmer(o.deviceId); garderReglages({ objectif: o.deviceId }); } catch { await filmer(R.objectif).catch(() => fermerLecteur()); } if (!$("#lecteur").open) return flux?.getTracks().forEach(t => t.stop()); boutonsCamera(); },
  async agrandir(d, b) { const on = b.getAttribute("aria-pressed") !== "true", z = capacites().zoom; if (z && await regler({ zoom: on ? 2 : Math.max(1, z.min) })) b.setAttribute("aria-pressed", on); },
  son(d, b) { const on = R.son === 0; garderReglages({ son: on ? 1 : 0 }); b.setAttribute("aria-pressed", on); preparerSon(); if (on) bip("code"); },
  async infosCamera() { const i = $("#linfo"); i.hidden = !i.hidden; if (!i.hidden) i.textContent = await infosCamera(); },
  async lampe(d, b) { const on = b.getAttribute("aria-pressed") !== "true"; try { await flux.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on }] }); b.setAttribute("aria-pressed", on); } catch { b.hidden = true; } }, oublierCode() { E.code = ""; dessiner(); },
  trouveFiche(d) { const a = E.ajout; reconnue(d.id); if (a && E.vu && !E.vu.autre) lireVues(a, d.id); },
  /** Photographier le dos sans attendre : pendant la lecture de devant, ou devant une bouteille nouvelle. */
  dosScan(d) { const A = E.ajout; if (!A) return; A.vise = 1; garderForm(); lecteur(c => { if (!A.code) A.code = E.code = c; return false; }, Object.assign(p => dosPris(p, A), { vues: 1 }), placeLibre(A.w, k => A["p" + k] || A.enc === +k) > 2 ? "Montre le côté, le goulot ou la date, et touche le bouton." : "Montre le dos, ou l'étiquette sous un autre angle, et touche le bouton."); }, regarder() { E.ajout = null; E.code = ""; aller("accueil"); }, garderVu() { E.ajout.garde = 1; dernier = ""; dessiner(); },
  vuNon() {
    const v = oublierVu(); if (!v) return; const { a, id } = v, L = (a.trouve || []).filter(x => x !== id);
    if (L.length || a.lu) E.ajout = { ...a, trouve: L, autre: 1 }; else { E.ajout = null; E.code = a.code; }
    dernier = ""; aller("ajout"); suiteDos();
  },
  vuAn(d) { const v = oublierVu(); if (!v) return; E.ajout = v.a; A.trouveAn(d); if (!E.ajout) dessiner(); else if (route()[0] !== "ajout") aller("ajout"); },
  trouveAn(d) { const w = C.vin(d.id), a = E.ajout; if (estEnvie(C, w)) return a.w.y && a.w.y !== w.y ? A.trouveFiche(d) : reconnue(d.id, 1); const y = a.w.y && a.w.y !== w.y ? a.w.y : 0; E.ajout = { ...a, trouve: null, autre: 1, garde: 1, w: { ...neuf(), n: w.n, c: w.c, r: w.r, cl: w.cl, acc: w.acc, tk: { app: w.tk?.app || "" }, vg: { ...w.vg }, tz: w.tz, y, ...(w.zb ? { zb: { g: w.zb.g, t: w.zb.t, cs: w.zb.cs } } : {}) } }; dernier = ""; dessiner(); suiteDos(); },
  trouveNon() { E.ajout.trouve = null; E.ajout.autre = 1; dernier = ""; if (!E.ajout.ph && !E.ajout.lu) { E.code = E.ajout.code; E.ajout = null; } dessiner(); suiteDos(); },
  proposerThemes() { const T = repartir(C.casiers(), C.enCave().map(b => C.vin(b.w))), u = C.poser(T.map(([id, th]) => ["cas", { ...C.casier(id), th }])); dessiner(); dit("Rangées réparties par famille. Change ce que tu veux.", u); },
  toutPlacer() {
    const avant = C.casiers().map(r => ["cas", { ...r }]), T = C.casiers().some(r => r.th.some(Boolean)) ? [] : repartir(C.casiers(), C.enCave().map(b => C.vin(b.w))); if (T.length) C.poser(T.map(([id, th]) => ["cas", { ...C.casier(id), th }]));
    const plan = Object.fromEntries(Object.entries(C.plan()).map(([k, b]) => [k, C.vin(b.w)])), P = toutPlacer(C.aRanger(), C.vin, C.casiers(), plan), u = C.poser(P.map(([b, k]) => ["bts", { ...b, k }])), reste = C.aRanger().length;
    dessiner(); scrollTo(0, 0); dit(`${pl(P.length, "bouteille")} ${P.length > 1 ? "placées" : "placée"} sur le plan.${reste ? " Reste " + reste + " à identifier ou sans place." : ""}`, () => { u(); if (T.length) C.poser(avant); });
  },
  memeVin(d) { const B = bouteilles(d.id, E.ajout.q || 1), w = C.vin(d.id); C.poser([...B, ...((!w.ph || w.pw) && E.ajout.ph ? [["vins", { ...w, ph: E.ajout.ph, pf: E.ajout.pf, pw: null }]] : [])]); E.ajout = null; brouillon = null; ranger(B.map(b => b[1].id)); },
  plusTard() { const p = E.ajout; ajouter({ ...neuf(), n: "Étiquette à lire", ph: p.ph, to: p.w.to, tp: p.w.tp, tr: p.w.tr, tq: p.w.tq, todo: 1 }, p.q || 1); },
  async cadre() {
    const c = E.cadre, m = Math.min(c.w, c.h) / c.z, ph = await decouper(c.src, (c.w - m) / 2 - c.x * m, (c.h - m) / 2 - c.y * m, m), p = { src: c.src, w: c.w, h: c.h }; E.cadre = null;
    if (c.id === "ajout") { Object.assign(E.ajout, { ph, brut: ph, net: "", pf: false }); history.back(); } else if (c.id) { const u = C.poser([["vins", { ...C.vin(c.id), ph, pf: 0, pw: null }]]); history.back(); dit("Photo enregistrée.", u); }
    else { const x = R.codes?.[E.code]; E.ajout = { w: { ...neuf(), ...(x?.e === "trouve" ? { n: x.n, c: x.c } : {}) }, ph, p, src: p.src, msg: cle() && !navigator.onLine ? "Pas de réseau : remplis la fiche, ou laisse l'IA la lire plus tard." : "", ...suite(c) }; aller("ajout"); suiteDos(); }
  },
  autrePhoto() { const a = E.ajout; a.pf = !a.pf; a.ph = a.pf ? a.net : a.brut; const f = $("form[data-f=ajout]"); if (f) noter(f); dessiner(); },
  async cadrerSeul() {
    const c = E.cadre; if (!c || c.attend) return; c.attend = 1; dessiner(); let ph = "", m = "Je n'ai pas trouvé le bord de l'étiquette. Cadre-la à la main.";
    try { ph = (await etiquetteNette(c)).net; } catch (e) { m = ""; expliquer(e, () => A.cadrerSeul()); }
    if (E.cadre !== c) return; c.attend = 0; if (!ph) { dessiner(); return dit(m); }
    E.cadre = null; if (c.id === "ajout") Object.assign(E.ajout, { ph, net: ph, brut: E.ajout.brut || E.ajout.ph, pf: true }); else { const u = C.poser([["vins", { ...C.vin(c.id), ph, pf: 1, pw: null }]]); dit("Étiquette détourée et enregistrée.", u); } history.back();
  },
  prixIa(d) { const w = C.vin(d.id), u = C.poser([["vins", { ...w, px: null, h: [...w.h, { d: Date.now(), v: w.px.v, s: (w.px.y && w.px.y !== w.y ? `Millésime ${w.px.y}, ` : "") + (w.px.s || "page en ligne").slice(0, 60), u: w.px.u }] }]]); dessiner(); dit("Prix ajouté à tes relevés.", u); }, prixNon(d) { const u = C.poser([["vins", { ...C.vin(d.id), px: null, pd: Date.now() }]]); dessiner(); dit("Prix retiré.", u); },
  async prixCherche(d) {
    if (E.prix) return; E.prix = d.id; dessiner(); let z, x; try { z = await chercherCote(d.id); } catch (e) { x = e; }
    E.prix = ""; if (!saisie()) dessiner(); if (x) return x.dite ? dit(x.dite) : expliquer(x, () => A.prixCherche(d)); if (z) dit(z.p ? z.avant && z.avant.v !== z.p.v ? `Prix à jour : ${z.p.v.toLocaleString("fr-FR")} €, contre ${z.avant.v.toLocaleString("fr-FR")} € avant.` : "Prix trouvé en ligne." : "Aucun prix fiable trouvé.");
  },
  ouvrirRecherche() { aller("reglages"); setTimeout(() => montrer("", cle() ? "Recherche en ligne" : "Lecture des étiquettes et IA"), 150); },
  /** Une recherche pour toute la cave, un vin après l'autre. Chaque résultat est gardé : reprendre continue là où on s'est arrêté. */
  async lotPrix(d = {}) {
    if (E.lotP) return; const L = E.lotP = { i: 0, n: 0, ok: 0, m: 0 }; await verifierScript(); if (E.lotP !== L) return;
    const M = LOTS[d.quoi || "reste"], ids = C.vins().filter(w => { const q = M(w); return q.prix || q.primes; }).map(w => w.id); L.n = ids.length; dessiner(); let x = null, rate = 0;
    for (let k = 0; k < ids.length; k++) {
      if (E.lotP !== L) return; L.i = k + 1; pastille(); const w = C.vin(ids[k]), q = w ? M(w) : {};
      try { if (q.prix || q.primes) { const n = w.or?.length || 0, tout = cle() && aChercher(w.id), r = tout ? await completer(w.id, null, 1) : await chercherCote(w.id, q.prix, q.primes); if (r?.panne) throw Object.assign(new Error("relais"), { relais: r.code, dite: r.panne }); /* période pas encore cherchée : tout en une fois */ if (tout ? C.vin(w.id)?.px?.u && C.vin(w.id).px.u !== w.px?.u : r?.p) L.ok++; if (tout ? (C.vin(w.id)?.or?.length || 0) > n : r?.m) L.m++; pastille(); } rate = 0; }
      catch (e) { if ((e.message === "minute" || e.relais === "minute") && rate < 3) { rate++; k--; await attendre(Math.min(90, e.attente || 60) * 1e3); continue; } if (e.message !== "ia") { x = e; break; } }
      if (L.i < L.n) await attendre(q.prix ? 5000 : 1200);
    }
    if (E.lotP !== L) return; E.lotP = null; if (!saisie()) dessiner(); const bilan = `${L.ok ? `${L.ok} prix trouvé${L.ok > 1 ? "s" : ""}` : "Aucun prix fiable trouvé"}${E.scriptV ? `, ${L.m ? `${pl(L.m, "vin")} avec une nouvelle médaille ou étoile` : "aucune nouvelle médaille prouvée"}` : ""}.`;
    if (x?.dite) dit(`${x.dite} ${bilan} Tu pourras reprendre plus tard.`); else if (x) expliquer(x, () => A.lotPrix(d)); else dit("Recherche terminée. " + bilan);
  },
  async verifierScript() { await verifierScript(1); garderReglages({ qrApres: 0 }); lireQrs(); dit(E.scriptV >= VERSION_SCRIPT ? "Ton script est à jour. Un vin ne consomme plus qu'une ou deux recherches." : E.scriptV != null ? "C'est encore l'ancien script. As-tu bien choisi « Nouvelle version » ?" : "Le script ne répond pas. Réessaie dans une minute."); }, stopPrix() { E.lotP = null; dessiner(); },
  photoPasse(d) { (E.photosPasse ||= []).push(d.id); E.photosId = ""; dessiner(); }, photoCelle(d) { E.photosId = d.id; dernier = ""; dessiner(); }, photoOk(d) { const { [d.id]: _, ...reste } = R.photosDoute || {}; garderReglages({ photosDoute: reste }); dessiner(); },
  coeur(d) { const w = C.vin(d.id), u = C.poser([["vins", { ...w, rc: w.rc ? 0 : 1 }]]); dessiner(); $(`[data-a=coeur]`)?.focus(); dit(w.rc ? "Retiré de tes coups de cœur." : "Ajouté à tes coups de cœur.", u); },
  prendreAvis(d) { const w = C.vin(d.id), q = enAttente(w); if (!q) return; const u = C.poser([["vins", corriger(w, q)]]); dessiner(); dit("Fiche corrigée.", u); },
  garderMien(d) { const w = C.vin(d.id), q = enAttente(w); if (!q) return; const u = C.poser([["vins", refuser(w, q)]]); dessiner(); dit("Ta fiche ne change pas.", u); },
  oterPrix(d) { const w = C.vin(d.id), u = C.poser([["vins", { ...w, h: w.h.filter((_, i) => i !== +d.v) }]]); dessiner(); dit("Relevé retiré.", u); },
  carteNote(d) { E.part.e = E.part.e ? 0 : +d.v; dessiner(); },
  async envoyerCarte(d) {
    const w = C.vin(d.id), o = { text: `Je te recommande ce vin : ${w.n}${w.y ? " " + w.y : ""}\n${lienCarte(w)}` }, f = E.part.img && new File([E.part.img], "vin.jpg", { type: "image/jpeg" });
    if (!navigator.share) return A.lienCarte(d); if (f && navigator.canShare?.({ files: [f] })) o.files = [f];
    try { await navigator.share(o); dit("Carte envoyée."); } catch (e) { dit(e.name === "AbortError" ? "Envoi annulé." : "L'envoi n'a pas marché. Essaie « Copier le lien »."); }
  },
  async lienCarte(d) { try { await navigator.clipboard.writeText(lienCarte(C.vin(d.id))); dit("Lien copié."); } catch { dit("La copie n'a pas marché. Réessaie."); } },
  async caviste(d) {
    const w = C.vin(d.id), T = w.tk || {}, texte = `Bonjour, je cherche ce vin : ${w.n}${w.y ? ", millésime " + w.y : ""}${T.app || w.r ? " (" + (T.app || w.r) + ")" : ""}${w.vg?.nom ? ", domaine : " + w.vg.nom : ""}${w.ean?.length ? ". Code-barres : " + w.ean[0] : ""}. Pouvez-vous me l'obtenir, et à quel prix ? Un autre millésime peut convenir.`;
    try {
      const o = { text: texte }; if (w.ph) { const f = new File([Uint8Array.from(atob(w.ph.split(",")[1]), c => c.charCodeAt())], "etiquette.jpg", { type: "image/jpeg" }); if (navigator.canShare?.({ files: [f] })) o.files = [f]; }
      if (navigator.share) { await navigator.share(o); dit("Message envoyé."); } else { await navigator.clipboard.writeText(texte); dit("Message copié."); }
    } catch (e) { dit(e.name === "AbortError" ? "Envoi annulé." : "Le partage n'a pas marché. Réessaie."); }
  },
  completerMini(d) { const avant = C.vin(d.id); if (!avant) return; demanderEssentiels(() => C.vin(d.id), n => { const w = C.vin(d.id), u = C.poser([["vins", w.zb ? n : autreMillesime(w, n)]]); anChange(w); dessiner(); dit("Fiche complétée.", u); }, d.id); },
  quandMeme() { const w = demande?.lire(); if (w) finirMini(poserEssentiels(w, Object.fromEntries(new FormData($("#mini form"))))); },
  fermerMini() { $("#mini").close(); },
  async chercherMini(d, b) {
    const q = demande, f = $("#mini form"), dire1 = (t, p, fin = "") => { const e = $("#mdit"); e.textContent = t; if (p?.u) { const a = document.createElement("a"); Object.assign(a, { href: p.u, target: "_blank", rel: "noopener noreferrer", textContent: p.t || "cette page" }); e.append(" D'après ", a, "."); } e.append(fin); };
    if (!q) return; if (!navigator.onLine) return dire1("Pas de réseau. Tu peux créer la fiche quand même : la recherche se fera plus tard.");
    const w = { ...neuf(), h: [], ean: [], ...poserEssentiels(q.lire(), Object.fromEntries(new FormData(f))), id: q.pre }; if (w.zb) w.tk ||= {}; else w.tk = { app: "", cep: "", deg: "", srv: "", car: "", ...w.tk }; w.vg = { nom: "", ...w.vg };
    b.disabled = true; dire1("Je cherche…"); let r, x; try { r = await trouverEssentiels(w); } catch (e) { x = e; console.warn("essentiel", e?.message); }
    if (demande !== q) return; b.disabled = false; if (x) return dire1(x.message === "relais" ? PANNES[x.relais] || PANNES.panne : dire(x));
    const K = ["vn", "zt"].filter(k => r[k] && f.elements[k] && !f.elements[k].value.trim()); for (const k of K) f.elements[k].value = r[k];
    const reste = f.elements.y && !f.elements.y.value && !f.elements.tz.checked ? " L'année, elle, se lit sur la bouteille." : "";
    dire1((K.length ? `Trouvé, à vérifier. ${r.m || ""}` : r.m && !r.vn ? r.m : "Rien de sûr trouvé. Regarde l'étiquette."), K.length ? r.de : null, reste); if (K.length) b.hidden = true;
  },
  chercherBoisson(d) { chercherBoisson(d.id); },
  async chercher(d) {
    if (E.cherche) return; E.cherche = d.id; E.apport = null; dessiner(); let r, x; const a = C.vin(d.id);
    try { r = await completer(d.id); } catch (e) { x = e; }
    E.cherche = ""; const b = C.vin(d.id), K = r && b ? apports(a, b) : []; if (r) E.apport = { id: d.id, K: K.map(k => k[0]), panne: r.panne || "" };
    if (!saisie()) dessiner(); if (x) return expliquer(x, () => A.chercher(d)); if (!r) return;
    // Le résultat est à sa place sur la fiche, marqué « nouveau » jusqu'à ce qu'on la quitte.
    if (route().join("-") === "vin-" + d.id) { if (K[0]?.[0] === "apo" || !K.length) montrer("#apogee"); else montrer("", K[0][0] === "px" ? "Valeur" : "Fiche technique"); }
    dit(K.length ? `Mis à jour : ${K.map(k => k[1]).join(", ")}.` : "Rien de nouveau pour ce vin.", K.length ? r.annuler : undefined);
  },
  /** Toute la cave en une fois. Repris là où il en était. */
  lot() { garderReglages({ suiteApres: 0, suiteM: "" }); if (R.lot) garderReglages({ lot: { ...R.lot, p: 0, a: {} } }); const n = enLot(C.vins().map(w => w.id)); dessiner(); if (!n) { finLot(); dit("Tout a déjà été cherché."); } },
  stopLot() { if (R.lot) garderReglages({ lot: { ...R.lot, p: 1 } }); dessiner(); dit("En pause. Ce qui est fait est gardé."); },
  async driveConnexion() { try { if (R.demo) { await quitterExemple(); dessiner(); } if (await drive.retrouver()) { E.rien = false; dessiner(); await synchro("bouton"); aller("accueil"); } else { E.rien = true; if (route()[0] === "reglages") dessiner(); else aller("reglages"); } } catch (e) { dit(dire(e)); } },
  autreCompte() { drive.deconnecter(); E.rien = false; dessiner(); },
  async driveMien() { try { await quitterExemple(); await drive.ouvrirMaCave(); refuse = false; dessiner(); await synchro("bouton"); } catch (e) { dit(dire(e)); } },
  async driveRejoindre() { try { await quitterExemple(); if (await drive.rejoindre()) { garderReglages({ invite: "" }); await synchro("bouton"); aller("accueil"); } } catch (e) { dit(dire(e)); } },
  async autoriserPhotos() { try { if (await drive.autoriserPhotos()) await synchro("bouton"); } catch (e) { dit(dire(e)); } },
  synchro() { refuse = false; synchro("bouton"); }, detacher() { drive.deconnecter(); sy = ""; dessiner(); dit("Déconnecté. La cave reste sur ce téléphone."); },
  async inviter() { if (!navigator.share) return A.copierLien(); try { await navigator.share({ title: "Ma cave", text: "Rejoins notre cave à vin", url: lienInvitation() }); dit("Invitation envoyée."); } catch (e) { dit(e.name === "AbortError" ? "Envoi annulé." : "L'envoi n'a pas marché. Essaie « Copier le lien »."); } },
  async copierLien() { try { await navigator.clipboard.writeText(lienInvitation()); dit("Lien copié."); } catch { dit("La copie n'a pas marché. Essaie « Envoyer le lien »."); } },
  refuserInvitation() { garderReglages({ invite: "" }); dessiner(); },
  oterCle() { const u = C.poser([["reg", { id: "ia", v: "" }]]); dessiner(); dit("Clé retirée.", u); },
  exporter() { telecharger(`ma-cave-${date()}.json`, ecrire(etat), "application/json"); dit("Export terminé. Le fichier est dans tes téléchargements."); }, exporterCsv() { telecharger(`ma-cave-${date()}.csv`, csv(C), "text/csv;charset=utf-8"); dit("Export terminé. Le fichier est dans tes téléchargements."); },
  annuler() { $("#toast").hidden = true; defaire?.(); defaire = null; dessiner(); }
};
const F = {
  scanAn(f) { const t = f.elements.y.value.trim(), y = +t || 0; if (t && !(y >= 1800 && y <= new Date().getFullYear())) { f.elements.y.value = ""; f.elements.y.placeholder = "Ex. 2018"; return; } document.activeElement?.blur?.(); return scanFaire(() => scanAnnee(y)); },
  async serieNouveau(f) {
    const d = Object.fromEntries(new FormData(f)), x = E.serie.L.find(x => x.id === f.dataset.id), n = d.n.trim(), y = nombre(d.y); if (!x || x.e !== "doute" || !n) return; if (d.y.trim() && !(y >= 1850 && y <= new Date().getFullYear())) return dit("Ce millésime n'est pas une année possible.");
    const l = (await serie.lireCle("r" + x.id))?.l || {}, fiche = { ...neuf(), ...(l.n ? { r: l.r, cl: l.cl, tk: l.tk, vg: l.vg, acc: l.acc } : {}), ...(d.g ? { zb: l.zb?.g === d.g ? l.zb : { g: d.g, t: devine(d.g, n), cs: 1 } } : {}), n, y, c: d.c, ean: x.c };
    demanderEssentiels(() => fiche, async w => {
      if (x.e !== "doute") return; await serieSansLecture(x); const id = uid(), B = bouteilles(id, 1); C.poser([["vins", { ...w, id }], ...B]);
      x.nv = B.map(b => b[1].id); await serieEst(x, id); await serieSuite(); ficheAuto(id); dit(`${w.n} : ajouté à ta cave, à ranger.`);
    });
  },
  prix(f) { const d = Object.fromEntries(new FormData(f)), v = nombre(d.v), w = C.vin(f.dataset.id); if (!v) return dit("Indique un prix."); const u = C.poser([["vins", { ...w, h: [...w.h, { d: Date.now(), v, s: d.s.trim() || "Prix vu" }] }]]); document.activeElement?.blur(); dessiner(); dit("Prix noté.", u); },
  casier(f) { C.poser([["cas", nomCasier(C.casier(f.dataset.id))]]); aller("casier-" + f.dataset.id); },
  modifier(f) { const w = C.vin(f.dataset.id); C.poser([["vins", { ...autreMillesime(w, autreCouleur(w, lireForm(f, E.gf?.id === w.id ? E.gf.w : w))), ph: w.ph, pf: w.pf, pw: w.pw, to: w.to, tp: w.tp, tr: w.tr, tq: w.tq, mq: w.mq, ean: w.ean, qr: w.qr, todo: 0 }]]); E.gf = null; anChange(w); history.back(); },
  sortie(f) { sortir(f.dataset.id, Object.fromEntries(new FormData(f))); },
  note(f) { const b = etat.bts[f.dataset.id], d = Object.fromEntries(new FormData(f)); C.poser([["bts", { ...b, s: { ...b.s, ...d } }], ...reprend(b.w, d)]); ajusterReste(b, d.q); aller(f.dataset.ici ? "accueil" : "journal"); if (f.dataset.ici) dit("C'est noté."); },
  ajout(f) {
    const p = E.ajout; p.w = lireForm(f, p.w); // le dos peut encore arriver pendant la question : la fiche est relue à la fin
    demanderEssentiels(() => p.w, w => { if (E.ajout === p) ajouter({ ...w, ph: p.ph || "", pf: p.pf }, p.q || 1); });
  },
  /** Tout est rempli : on continue. Sinon on dit ce qui manque encore, sans fermer. */
  mini(f) {
    const q = demande; if (!q) return; const d = Object.fromEntries(new FormData(f)), y = nombre(d.y); if (y && !(y >= 1800 && y <= new Date().getFullYear())) { $("#mdit").textContent = "Ce millésime n'est pas une année possible."; return f.elements.y.focus(); }
    const w = poserEssentiels(q.lire(), d), M = essentiels(w), change = M.length < essentiels(q.lire()).length;
    if (M.length && !(q.pre && C.vin(q.pre) && change)) { $("#mdit").textContent = `Il manque encore : ${enClair(M)}.`; return f.elements[M[0][0]]?.focus(); } finirMini(w);
  },
  vuPrix(f) {
    const w = C.vin(f.dataset.id), d = Object.fromEntries(new FormData(f)), v = nombre(d.v), m = d.m.trim(); if (!w) return; if (!v && !m) return dit("Indique un prix ou un magasin.");
    const u = C.poser([["vins", { ...w, sh: { d: estEnvie(C, w) && w.sh?.d || Date.now(), v, m } }]]); if (m) garderReglages({ magasin: { m, t: Date.now() } }); document.activeElement?.blur(); dessiner(); montrer("#verdict"); dit("Prix du magasin noté.", u);
  },
  achat(f) {
    const w = C.vin(f.dataset.id), d = Object.fromEntries(new FormData(f)), y = (d.y || "").trim(), q = Math.round(nombre(d.q)); if (!w) return;
    if (y && !(+y >= 1850 && +y <= new Date().getFullYear())) return dit("Ce millésime n'est pas une année possible."); if (!(q >= 1 && q <= 60)) return dit("Indique un nombre de bouteilles, entre 1 et 60.");
    acheterCa(w, { y: w.zb && d.y === undefined ? w.y || 0 : +y || 0, q, b: nombre(d.b) });
  },
  cle(f) { C.poser([["reg", { id: "ia", v: new FormData(f).get("v").trim() }]]); document.activeElement?.blur(); dessiner(); dit("Clé enregistrée."); lireEnAttente(); garderReglages({ suiteApres: 0 }); viderSuite(); },
  lien(f) { if (!accepter(new FormData(f).get("l"))) return dit("Ce lien n'est pas un lien d'invitation complet."); document.activeElement?.blur(); dessiner(); },
  special(f) {
    const w = C.vin(f.dataset.id), d = Object.fromEntries(new FormData(f)); if (!w) return;
    const u = C.poser([["vins", { ...w, rp: d.rp ? 1 : 0, pr: { q: d.pq, v: d.pv } }]]); E.plus = ""; document.activeElement?.blur(); dessiner(); dit("Fiche mise à jour.", u);
  },
  resa(f) {
    const w = C.vin(f.dataset.id), d = Object.fromEntries(new FormData(f)), x = { o: d.o.trim(), d: d.d, t: d.t.trim() }, b = f.dataset.b ? etat.bts[f.dataset.b] : resas.aPrendre(C, w?.id); if (!w || !b || b.s) return;
    if (!x.o && !x.d && !x.t) return dit("Écris au moins une occasion, une date ou une note."); if (!f.dataset.b && resas.active(b)) return dit("Toutes ses bouteilles sont déjà réservées.");
    const u = C.poser([["bts", resas.poser(b, x)]]); E.resa = ""; document.activeElement?.blur(); dessiner(); dit(f.dataset.b ? "Réservation changée." : "Bouteille réservée.", u);
  },
  maNote(f) { const w = C.vin(f.dataset.id); if (!w) return; const no = f.elements.no.value.trim(), u = C.poser([["vins", { ...w, no }]]); E.note = ""; document.activeElement?.blur(); dessiner(); dit(no ? "Note enregistrée." : "Note effacée.", u); },
  mot(f) { const w = C.vin(f.dataset.id), v = $("#motv").value.trim(); if (!w || !v) return; const m = motsConnus(C.vins()).find(x => norm(x) === norm(v)) || v; if (!(w.ta || []).includes(m)) C.poser([["vins", { ...w, ta: [...(w.ta || []), m] }]]); dessiner(); $("#motv")?.focus(); },
  champ(f) {
    const w = C.vin(f.dataset.id), k = f.dataset.k, v = $("#chv").value.trim(); if (!w) return; E.champ = "";
    if (k === "da" || k === "y") { const q = k === "da" && entree(v, $("#chm").value); if (k === "da" && v && !q) { E.champ = "da"; return dit("Écris une année passée, comme 2024. Le mois est facultatif."); } const u = C.poser([["vins", k === "da" ? { ...w, tv: q || null } : autreMillesime(w, { ...w, y: nombre(v) })]]); anChange(w); document.activeElement?.blur(); dessiner(); return dit("Fiche mise à jour.", u); }
    if (k === "ra") { const y = nombre(v); if (v && !(y >= 1950 && y <= new Date().getFullYear())) { E.champ = "ra"; return dit("Écris une année passée, comme 2019."); } const u = C.poser([["vins", { ...w, ra: y }]]); document.activeElement?.blur(); dessiner(); return dit(y ? "Repère noté." : "Repère effacé.", u); }
    if (k === "vu") { let x = v && !/^https?:\/\//i.test(v) ? "https://" + v : v.replace(/^http:/i, "https:"); try { if (x && !new URL(x).hostname.includes(".")) throw 0; } catch { E.champ = "vu"; return dit("Cette adresse ne ressemble pas à un site. Exemple : domaine-exemple.fr"); } const u = C.poser([["vins", { ...w, vg: { ...w.vg, url: x } }]]); document.activeElement?.blur(); dessiner(); return dit("Site enregistré.", u); }
    const u = C.poser([["vins", k === "nl" ? { ...w, nl: lotsSurs(v) } : k === "r" ? { ...w, r: v } : k === "vn" ? { ...w, vg: { ...w.vg, nom: v } } : { ...w, ...(k === "cep" ? { te: 0 } : {}), tk: { ...w.tk, [k]: v } }]]); anChange(w); document.activeElement?.blur(); dessiner(); dit("Fiche mise à jour.", u);
  },
  ean(f) {
    const w = C.vin(f.dataset.id), c = code13($("#eanv").value.replace(/\D/g, "")); if (!c) return dit("Ce numéro ne correspond pas à un code-barres. Vérifie les 13 chiffres."); const u = C.poser([["vins", { ...w, ean: [...new Set([...w.ean, c])] }]]); document.activeElement?.blur(); dessiner(); dit("Code-barres ajouté.", u);
  },
  async relais(f) {
    const d = new FormData(f), v = `${String(d.get("url")).trim().replace(/[?#].*$/, "")} ${R.jeton || ""}`, conf = lireRelais(v), m = $("#rmsg"), b = f.querySelector(".go");
    if (!R.jeton) return m.textContent = "Copie d'abord le script avec le bouton de l'étape 2, sur cet appareil.";
    if (!conf) return m.textContent = "L'adresse doit commencer par https://script.google.com/ et finir par /exec.";
    b.disabled = true; m.textContent = "Vérification…";
    try { await appeler(conf, { a: "cle", cle: String(d.get("cle")).trim() }); C.poser([["reg", { id: "rl", v }]]); document.activeElement?.blur(); dessiner(); montrer("#recherche"); dit("Recherche en ligne activée."); }
    catch (e) { m.textContent = PANNES[e.relais] || PANNES.panne; b.disabled = false; }
  },
  picker(f) { garderReglages({ cle: new FormData(f).get("cle").trim() }); document.activeElement?.blur(); partagerCle(); dessiner(); }
};

/** Efface la cave d'exemple. Elle n'est jamais mélangée à une vraie cave. */
async function quitterExemple() { if (!R.demo) return; clearTimeout(ecriture); for (const t of ["vins", "bts", "cas", "reg"]) for (const id of Object.keys(etat[t])) delete etat[t][id]; garderReglages({ demo: 0, sale: 0, inv: null }); await local(); }

/** Sort une bouteille de la cave : celle que l'on regardait, sinon la première rangée. */
function sortir(id, d) {
  const c = etat.bts[E.sort], b = c?.w === id && !c.del && !c.s ? c : resas.aPrendre(C, id, E.ring); if (!b) return; E.sort = "";
  const u = C.poser([["bts", { ...b, k: "", s: { ...d, o: d.o || (resas.active(b) ? b.xr.o : ""), d: Date.now() } }], ...("q" in d ? reprend(id, d) : [])]); E.ring = ""; ajusterReste(b, d.q); aller("journal"); dit(d.n || d.c || d.w !== "Bue" ? "Bouteille sortie de la cave." : "Sortie de la cave. L'accueil te demandera demain comment elle était.", u);
}
/** Une bouteille de la liste entre en cave, avec sa photo, ses infos et le prix du magasin. */
function acheterCa(w, { y, q = 1, b = 0 }) {
  const vu = E.vu?.id === w.id ? E.vu : null, photo = vu?.autre && vu.a.ph ? { ph: vu.a.ph, pf: vu.a.pf, pw: null } : null; y ??= vu?.autre ? vu.a.w.y : w.y || 0;
  const lots = vu ? [...new Set([...(vu.a.w.nl || []), ...(w.nl || []).filter(x => !(vu.avant.nl || []).includes(x))])] : null, r = acheter(C, w, { y, b, photo, nl: lots, id: uid(), autreMillesime }), B = bouteilles(r.id, q), defaire = C.poser([...r.L, ...B]), u = () => { if (E.porte && B.some(x => x[1].id === E.porte.b)) E.porte = null; return defaire(); }; brouillon = null; document.activeElement?.blur?.(); if (r.autre) ficheAuto(r.id, 1);
  if (vu) { E.vu = null; ranger(B.map(x => x[1].id)); dit("Dans ta cave. Touche l'endroit où tu la ranges.", u); return; }
  if (route()[0] === "envie") aller("achats"); else dessiner(); dit(`${q > 1 ? pl(q, "bouteille") + " dans ta cave, à ranger" : "Dans ta cave, à ranger"}. Scanne-la chez toi, je te proposerai une place.`, u);
}
/** Case « J'en reprendrais » du formulaire : elle appartient au vin, pas à la bouteille. */
const reprend = (id, d) => { const w = C.vin(id); return w && !!w.rp !== !!d.rp ? [["vins", { ...w, rp: d.rp ? 1 : 0 }]] : []; };
/** Trop jeune ou trop tard : propose de corriger la période des bouteilles qui restent, même vin et même millésime. */
function ajusterReste(b, q) { const w = C.vin(b.w), n = C.enCave(b.w).length, P = n && proposer(w, q); E.propose = P ? { id: w.id, q, n, ...P } : null; }

async function importer(fichier) {
  if (!fichier) return; rendu("Import en cours", ["Lecture du fichier…"], { attend: 1 });
  try {
    const texte = await fichier.text(), brut = JSON.parse(texte); if (R.demo) { lire(brut); await quitterExemple(); } else await copieDuJour("avant un import");
    if (Array.isArray(brut?.reservations)) return await importerResas(brut);
    if (brut?.complement || brut?.etiquettes) return await importerFiches(brut);
    const d = lire(brut), n = C.enCave().length, neufsV = Object.keys(d.vins).filter(id => !C.vin(id)), vins = neufsV.length; d.reg = {};
    // Casiers : un fichier choisi à la main l'emporte sur les réglages en place. Un fichier de casiers seul remplace la disposition.
    const seul = !Object.keys(d.vins).length, memes = (a, b) => JSON.stringify({ ...a, u: 0 }) === JSON.stringify({ ...b, u: 0 });
    const cas = Object.values(d.cas).filter(r => r.del ? C.casier(r.id) : !C.casier(r.id) || !memes(C.casier(r.id), r)); if (seul) for (const r of C.casiers()) if (!d.cas[r.id]) cas.push({ id: r.id, del: 1 });
    d.cas = {}; const { change } = fusionner(etat, d), u = cas.length ? C.poser(cas.map(r => ["cas", r])) : null; if (change && !u) C.poser([]);
    await enregistre(); const plus = C.enCave().length - n, enCherche = enLot(neufsV);
    rendu(plus || u || change ? "Import réussi" : "Rien de nouveau", plus || u || change ? [plus > 0 && `${pl(plus, "bouteille")} ajoutée${plus > 1 ? "s" : ""}.`, vins > 0 && `${pl(vins, "vin")} en plus.`, enCherche && `${pl(enCherche, "vin")} à chercher en ligne : ça se fait tout seul, l'appli ouverte. Tu peux mettre en pause dans Vins.`, u && `${pl(cas.length, "casier")} mis à jour.`, change && !plus && !vins && "Des fiches plus récentes ont été reprises."] : ["Tout ce fichier est déjà dans ta cave. Rien n'a changé."], { u: plus > 0 ? null : u, voir: seul ? "cave" : "accueil", bouton: seul ? "Voir ma cave" : "Voir l'accueil" });
    dessiner();
  } catch (e) { ratage(e); }
}
/** Écrit tout de suite sur l'appareil : un import n'est « réussi » que s'il est gardé. */
const enregistre = async () => { try { await ecrireLocal(etat); } catch { throw new Error("place"); } };
const ratage = e => { console.error(e); rendu("L'import n'a pas marché", [e?.message === "place" ? "Cet appareil n'a plus assez de place pour garder ces informations." : e?.name === "NotReadableError" || e?.name === "NotFoundError" ? "Le téléphone n'a pas laissé lire ce fichier. S'il est dans Drive, télécharge-le d'abord sur l'appareil." : e instanceof SyntaxError || e?.message === "format" ? "Ce n'est pas un fichier de Ma cave, ou il est incomplet. Choisis le fichier dont le nom finit par « .json »." : "Une erreur inattendue s'est produite.", "Ta cave n'a pas été abîmée."], { detail: `${e?.name || ""} ${e?.message || ""}, version ${VERSION}`.trim() }); };
/** Complète des fiches déjà en cave. Refaire le même import ne change rien : seuls les vides sont remplis. */
async function importerFiches(brut) {
  const avant = { ...etat.vins }, tous = Object.keys(brut.vins || {}), bons = Object.values(lire({ ...brut, reg: {}, bts: {}, cas: {} }).vins).filter(x => !x.del), connus = bons.filter(x => C.vin(x.id)), K = corrections(etat, brut.corrections), N = completerFiches({ ...etat, vins: { ...etat.vins, ...K.V } }, brut), complets = new Set(N.map(x => x[1].id)), L = [...Object.values(K.V).filter(w => !complets.has(w.id)).map(w => ["vins", w]), ...N], A = ajouts(etat, brut.neufs, R.impOte), defaire = L.length + A.length ? C.poser([...A, ...L]) : null, nv = A.filter(x => x[0] === "vins").length, nb = A.length - nv, mis = k => L.filter(([, w]) => w[k] && w[k] !== avant[w.id]?.[k]).length;
  // L'inventaire déjà commencé reste ; ce qui était compté avant ce fichier est signalé sur son écran.
  let vues = 0, S0 = null; if (brut.inventaire) { await serieFile; S0 = E.serie && structuredClone(E.serie); const S = E.serie || serie.neuve(); vues = serie.recevoir(S, brut.inventaire, id => typeof id === "string" && !!C.vin(id)); if (vues) { E.serie = S; await garderSerie(); } }
  const u = defaire || vues ? () => { defaire?.(); if (A.length) garderReglages({ impOte: A.map(x => x[1].id) }); if (vues) { E.serie = S0; if (S0) garderSerie(); else serie.vider(); } } : null;
  await enregistre(); const inconnus = bons.length - connus.length, refus = tous.length - bons.length, deja = connus.length - N.length, s = n => n > 1 ? "s" : "";
  for (const id in K.V) anChange(avant[id]);
  const enCherche = enLot(A.filter(x => x[0] === "vins").map(x => x[1].id));
  E.maj = L.map(([, w]) => w.id); if (L.length) { E.filtre = "maj"; E.q = ""; E.cr = []; } dessiner();
  rendu(u ? "Import réussi" : "Rien de nouveau", [vues && `${pl(vues, "bouteille")} comptée${s(vues)} dans l'inventaire, d'après tes photos.`, brut.inventaire && !vues && "Ces bouteilles étaient déjà comptées.", brut.inventaire && mis("ph") && `${pl(mis("ph"), "photo")} d'étiquette mise${s(mis("ph"))} sur les fiches${mis("to") ? `, et ${mis("to")} du dos` : ""}.`, (nv || nb) && `${[nv && pl(nv, "vin"), nb && pl(nb, "bouteille")].filter(Boolean).join(" et ")} ajouté${nv && !nb ? s(nv) : "es"} à ta cave.`, enCherche && `${pl(enCherche, "vin")} à chercher en ligne : ça se fait tout seul, l'appli ouverte.`, K.T.length && `Corrigé d'après l'étiquette :`, ...K.T, N.length && `${pl(N.length, "vin")} complété${s(N.length)}.`, deja && `${pl(deja, "vin")} inchangé${s(deja)}, déjà à jour.`, inconnus && `${pl(inconnus, "vin")} laissé${s(inconnus)} de côté : pas dans ta cave.`, refus && `${pl(refus, "ligne")} illisible${s(refus)}, laissée${s(refus)} de côté.`, L.length && (K.T.length ? "Le reste de ce que tu avais écrit n'a pas été remplacé." : "Ce que tu avais écrit n'a pas été remplacé.")], { u, voir: vues ? "serie" : L.length ? "vins" : "", bouton: vues ? "Voir l'inventaire" : "Voir les vins complétés" });
}
/** Réservations préparées ailleurs. Redonner le même fichier ne crée rien en double, et ce qui a été changé dans l'appli n'est pas touché. */
async function importerResas(brut) {
  const r = resas.importerResas(C, brut), u = r.L.length ? C.poser(r.L) : null, s = n => n > 1 ? "s" : ""; await enregistre(); dessiner();
  rendu(r.L.length ? "Réservations enregistrées" : "Rien de nouveau", [r.neuves && `${pl(r.neuves, "bouteille")} réservée${s(r.neuves)}.`, r.changees && `${pl(r.changees, "réservation")} mise${s(r.changees)} à jour.`, r.pareilles && `${pl(r.pareilles, "réservation")} déjà là, sans changement.`, r.gardees && `${pl(r.gardees, "réservation")} gardée${s(r.gardees)} telle${s(r.gardees)} que tu l${r.gardees > 1 ? "es as laissées" : "'as laissée"} dans l'appli.`, ...(r.refus.length ? [`${pl(r.refus.length, "ligne")} laissée${s(r.refus.length)} de côté :`, ...r.refus.slice(0, 20)] : []), r.L.length && "Ton stock et ton rangement n'ont pas changé. Tout se modifie dans Vins, « Réservées »."], { u, voir: "reservations", bouton: "Voir mes réservations" });
}
/** Compte rendu qui reste à l'écran jusqu'à ce qu'on le ferme. */
let compte = null;
function rendu(titre, lignes, o = {}) {
  compte = o; $("#btitre").textContent = titre; $("#blignes").replaceChildren(...lignes.filter(Boolean).map(x => { const p = document.createElement("p"); p.textContent = x; return p; }));
  $("#bvoir").hidden = !o.voir; $("#bvoir").textContent = o.bouton || ""; $("#bannuler").hidden = !o.u; $("#bfermer").hidden = !!o.attend; $("#bdet").hidden = !o.detail; $("#bdet").textContent = o.detail || ""; $("#toast").hidden = true; if (!$("#bilan").open) $("#bilan").showModal();
}

// ---------- Événements
document.addEventListener("click", e => { if (e.target.id === "zoom") return A.fermerZoom(); if (e.target.id === "lecteur") return A.fermerLecteur(); if (e.target.id === "ean") return A.fermerCode(); const b = e.target.closest("[data-a]"); if (b && !b.disabled && Object.hasOwn(A, b.dataset.a)) A[b.dataset.a](b.dataset, b); });
document.addEventListener("keydown", e => { const b = e.target.closest?.("g[data-a]"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); A[b.dataset.a]?.(b.dataset, b); } });
$("#toast").addEventListener("click", e => { if (!e.target.closest("button")) $("#toast").hidden = true; }); // un toucher l'écarte s'il cache quelque chose
document.addEventListener("toggle", e => { const g = e.target.dataset?.g; if (g && !E.q && !E.cr.length) E.groupes = e.target.open ? [...new Set([...E.groupes, g])] : E.groupes.filter(x => x !== g); }, true);
document.addEventListener("submit", e => { e.preventDefault(); const f = e.target; brouillon = null; F[f.dataset.f](f); });
document.addEventListener("input", e => { const t = e.target; if (t.id === "iq") { E.iq = t.value; $("#ihits").innerHTML = X.invCherche(); } else if (t.id === "sq") { E.sq = t.value; $("#shits").innerHTML = X.serieCherche($("#shits").dataset.s); } else if (t.id === "hq") { E.hq = t.value; $("#accorps").innerHTML = X.corps(); } else if (t.id === "plat") { E.plat = t.value; E.tourP = 0; $("#ouvrir").innerHTML = X.ouvrirQuoi(); } else if (t.id === "bq") { E.bq = t.value; $("#blist").innerHTML = X.rayon($("#blist").dataset.g); } else if (t.id === "q") { E.q = t.value; E.tousPlats = 0; X.liste(); } else if (t.id === "cq") { E.oq = t.value; $("#rm").innerHTML = X.piece(); X.trouves(); } else if (t.id === "zm") { E.cadre.z = +t.value; ajuster(); } else if (t.form && t.type !== "file") noter(t.form); });
// Android peut redessiner l'appli pendant qu'on choisit un fichier : le champ touché n'est alors plus dans la page, et son choix
// n'arriverait jamais. On écoute donc le champ lui-même. S'il a fallu recharger toute la page, on le dit au retour.
const suivis = new WeakSet(), choix = v => { try { v ? sessionStorage.setItem("choix", JSON.stringify(v)) : sessionStorage.removeItem("choix"); } catch { } };
document.addEventListener("click", e => {
  const t = e.target; if (t.type !== "file") return; choix({ t: Date.now(), i: t.id.startsWith("imp") ? 1 : 0 }); if (suivis.has(t)) return; suivis.add(t);
  t.addEventListener("change", x => { x.stopPropagation(); fichierChoisi(t); }); t.addEventListener("cancel", () => choix());
}, true);
function rechargePendantChoix() { let c = null; try { c = JSON.parse(sessionStorage.getItem("choix")); } catch { } choix(); if (c && Date.now() - c.t < 6e5) rendu(c.i ? "Import interrompu" : "Photo perdue", ["Ton téléphone a rechargé l'appli pendant que tu choisissais.", "Rien n'a été modifié. Recommence, en fermant d'abord d'autres applis si cela se répète."]); }
document.addEventListener("change", e => {
  const t = e.target; if (t.id === "stri") { Object.assign(E.stats, { tri: t.value, lignes: 0 }); return dessiner(); } if (t.id === "sgal") return serieGalerie(t.checked); if (t.id === "fg") return changerGenre(t); if (t.dataset.entree) return A.entree({ id: t.dataset.entree, v: t.value }); if (t.id === "slum") { garderReglages({ lumiere: t.checked ? 1 : 0 }); return dit(t.checked ? "Ombres et lumière corrigées sur les prochaines photos." : "Les prochaines photos resteront telles quelles."); } if (t.dataset.nc) { const r = C.casier(t.dataset.nc), n = t.value.trim(); if (r && n && n !== r.n) C.poser([["cas", { ...r, n }]]); else if (r) t.value = r.n; } if (t.dataset.th) { const [id, y] = t.dataset.th.split(":"), r = C.casier(id), th = Array.from({ length: r.rows }, (_, i) => r.th[i] || ""); th[y] = t.value; C.poser([["cas", { ...r, th }]]); dessiner(); return; } if (t.id === "tri") { E.tri = t.value; X.liste(); } if (t.type === "file") fichierChoisi(t); });
async function fichierChoisi(t) {
  choix(); const f = t.files[0], id = t.id, tous = [...t.files]; t.value = ""; if (!f) return;
  if (id === "serf") return serieImporter(tous);
  if (t.dataset.plus !== undefined) { const P = await chargerTous(tous), A = t.dataset.plus ? null : E.ajout; if (!P.length) return; if (A) return P.forEach(p => dosPris(p, A)); return ajouterVues(P, t.dataset.plus || E.vu?.id); }
  if (t.dataset.dos !== undefined) { let p; try { p = await charger(f); } catch { return dit("Cette photo n'a pas pu être ouverte."); } return !t.dataset.dos && E.ajout ? dosPris(p, E.ajout, +t.dataset.rang || 2) : photoDos(p, t.dataset.dos, +t.dataset.rang || 2); }
  if (id === "lfic" || id === "lphone") { const g = prendre; let p; try { p = await charger(f); } catch { return dit("Cette photo n'a pas pu être ouverte."); } fermerLecteur(); if (g?.vues) { g(p); for (const q of await chargerTous(tous.slice(1))) g(q); return; } if (g?.suite) { await g(p, f); return g.scan ? serieScanner(1) : seriePrendre(1); } return g === photographier && tous[1] ? plusieurs(p, tous) : g?.(p); }
  if (id === "avant") { let p; try { p = await charger(f); } catch { return dit("Cette photo n'a pas pu être ouverte."); } garderForm(); Object.assign(E.ajout, { p, src: p.src }); cadrer(p, "ajout"); return cadrerTout(); }
  if (id === "phs") { const v = t.dataset.id; let p; try { p = await charger(f); } catch { return dit("Cette photo n'a pas pu être ouverte."); } return photoSuite(p, v); }
  if (id === "invp") { let p; try { p = await charger(f); } catch { return dit("Cette photo n'a pas pu être ouverte."); } return invPhoto(p); }
  if (id.startsWith("imp")) return importer(f); let p; try { p = await charger(f); } catch { return dit("Cette photo n'a pas pu être ouverte."); } if (id === "lab" || t.dataset.lab) { cadrer(p, t.dataset.lab || t.dataset.id); cadrerTout(); } else if (id === "gal" && tous[1]) plusieurs(p, tous); else photographier(p);
}
/** Une photo refaite suit la même règle que les autres : détourée d'abord toute seule, cadrée à la main seulement si ça échoue. */
const cadrerTout = () => { if (cle() && navigator.onLine) A.cadrerSeul(); };
const chargerTous = async F => { const P = []; for (const f of F.slice(0, 4)) try { P.push(await charger(f)); } catch { dit("Une des photos n'a pas pu être ouverte."); } return P; };
const plusieurs = async (p, F) => { const P = [p, ...await chargerTous(F.slice(1, 4))]; if (F.length > 4) dit("Quatre photos au plus : les quatre premières sont gardées."); return P.length > 1 ? rangerPhotos(P) : photographier(p); };
// D'un vin à l'autre : balayage au doigt, flèches du clavier. Les bords de l'écran restent au geste retour du téléphone.
let glisse = null;
document.addEventListener("touchstart", e => { const t = e.touches[0]; glisse = route()[0] === "vin" && e.touches.length === 1 && !document.querySelector("dialog[open]") && !e.target.closest("input,textarea,select,.dock") && t.clientX > 24 && t.clientX < innerWidth - 24 ? { x: t.clientX, y: t.clientY, d: Date.now() } : null; }, { passive: true });
document.addEventListener("touchend", e => { if (!glisse) return; const t = e.changedTouches[0], x = t.clientX - glisse.x, y = t.clientY - glisse.y, vite = Date.now() - glisse.d < 800; glisse = null; if (vite && Math.abs(x) > 60 && Math.abs(x) > 1.8 * Math.abs(y)) A.voisin({ v: x < 0 ? 1 : -1 }); }, { passive: true });
document.addEventListener("touchcancel", () => { glisse = null; }, { passive: true });
document.addEventListener("keydown", e => { if (route()[0] !== "vin" || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.("input,textarea,select") || document.querySelector("dialog[open]")) return; if (e.key === "ArrowRight") A.voisin({ v: 1 }); if (e.key === "ArrowLeft") A.voisin({ v: -1 }); });
let gc = null, gr = null;
const ici = e => ["x", "y"].map(a => Math.max(0, Math.round((gr.r[a] + ((a === "x" ? e.clientX : e.clientY) - gr[a]) * gr.k) * 2) / 2));
document.addEventListener("pointerdown", e => {
  const f = e.target.closest("#crop"); if (f && E.cadre) gc = { x: e.clientX, y: e.clientY, a: E.cadre.x, b: E.cadre.y, n: f.clientWidth };
  const t = E.bouge && e.target.closest("#room g[data-id]"); if (t) { const s = $("#room"); gr = { t, r: C.casier(t.dataset.id), k: s.viewBox.baseVal.width / s.getBoundingClientRect().width / 20, x: e.clientX, y: e.clientY }; t.parentNode.append(t); try { t.setPointerCapture(e.pointerId); } catch { } }
});
document.addEventListener("pointermove", e => { if (gc && E.cadre) { E.cadre.x = gc.a + (e.clientX - gc.x) / gc.n; E.cadre.y = gc.b + (e.clientY - gc.y) / gc.n; ajuster(); } if (gr) { const [x, y] = ici(e); gr.t.setAttribute("transform", `translate(${x * 20} ${y * 20})`); } });
document.addEventListener("pointerup", e => { gc = null; if (!gr) return; const [x, y] = ici(e), r = gr.r; gr = null; if (C.casiers().some(o => o.id !== r.id && x < o.x + o.cols && o.x < x + r.cols && y < o.y + o.rows && o.y < y + r.rows)) dit("Il y a déjà un casier ici."); else if (x !== r.x || y !== r.y) C.poser([["cas", { ...r, x, y }]]); dessiner(); });
document.addEventListener("pointercancel", () => { gc = null; if (gr) { gr = null; dessiner(); } });
addEventListener("resize", ajuster);
const lienInvitation = () => location.origin + location.pathname + "#invitation-" + btoa(JSON.stringify({ c: drive.idClient(), k: R.cle, f: R.fid })).replace(/\+/g, ".").replace(/\//g, "_").replace(/=+$/, "");
const carteDe = w => depuis(w, w.acc?.length ? w.acc : PLATS[w.c] || [], E.part.m, E.part.e), lienCarte = w => location.origin + location.pathname + "#carte-" + coder(carteDe(w));
/** L'aperçu est l'image même qui partira. Une image trouvée sur le web n'est jamais repartagée. */
async function peindreCarte() {
  const w = C.vin(route()[1]), P = E.part; if (!w) return; const n = P.tour = (P.tour || 0) + 1; P.img = null;
  try { const b = await dessinerCarte(carteDe(w), w.ph && !w.pw ? { ph: w.ph, pf: w.pf } : {}); if (E.part !== P || P.tour !== n) return; P.img = b; const i = $("#carte"); if (i) { URL.revokeObjectURL(P.url); i.src = P.url = URL.createObjectURL(b); } } catch (e) { console.error(e); }
}
let motEcrit; document.addEventListener("input", e => { if (e.target.id !== "pmot") return; E.part.m = e.target.value; clearTimeout(motEcrit); motEcrit = setTimeout(peindreCarte, 250); });
/** Lit un lien d'invitation, ouvert ou collé. Dit s'il est valable. */
function accepter(lien) {
  const m = lien.match(/#invitation-([\w.-]+)/); if (!m) return false;
  try { const d = JSON.parse(atob(m[1].replace(/\./g, "+").replace(/_/g, "/"))); if (!/^\d+-\w+\.apps\.googleusercontent\.com$/.test(d.c) || !/^[\w.-]{10,120}$/.test(d.k) || !/^[\w-]{10,120}$/.test(d.f)) return false; if (!R.fid) garderReglages({ cid: d.c, cle: d.k, invite: d.f }); } catch { return false; }
  drive.preparer().catch(() => { }); return true;
}
function invitation() { if (!location.hash.startsWith("#invitation-")) return; const bon = accepter(location.hash); history.replaceState(null, "", R.fid ? "#accueil" : "#reglages"); if (!bon) setTimeout(() => dit("Ce lien d'invitation est incomplet. Demande qu'on te le renvoie."), 0); }
addEventListener("hashchange", () => { invitation(); const v = route()[0]; if (v !== "partager") E.part = { m: "", e: 0 }; E.bouge = v === "casiers"; E.suppr = ""; E.copie = null; E.plus = E.resa = ""; if (v !== "sortie") E.sort = ""; if (v !== "accueil" && v !== "journal") E.propose = null; E.champ = E.mots = E.note = E.gout = ""; if (!["vin", "envie"].includes(v) || route()[1] !== E.vu?.id) E.vu = null; if (v !== "vin") E.neufs = E.apport = null; if (v !== "cave") E.oq = ""; if (v !== "ajout" && v !== "cadrer") E.ajout = null, E.code = ""; fermerLecteur(); if (v !== "cadrer") E.cadre = null; if (!["cave", "casier", "reglage"].includes(v)) E.porte = null; if (brouillon && brouillon.h !== route().join("") && v !== "cadrer") brouillon = null; dessiner(); });
setInterval(() => { if (!document.hidden) enFond(); }, 6e4); document.addEventListener("visibilitychange", () => { if (!document.hidden) enFond(); });
addEventListener("online", () => { lireEnAttente(); reprendreEnvies(); garderReglages({ photosApres: 0 }); serieLire(); viderSuite(); synchro(false); }); addEventListener("offline", pastille);
document.addEventListener("visibilitychange", async () => { if (document.hidden) { if (R.sale) synchro(false); return; } try { const l = await lireLocal(); if (l && fusionner(etat, l).change && !saisie()) dessiner(); } catch { } await copieDuJour(); synchro(false); });

// ---------- Démarrage
try { const l = await lireLocal(); if (l) fusionner(etat, l); } catch { dit("Le stockage de ce navigateur est bloqué : rien ne sera gardé."); }
await copieDuJour(); if (R.avis) navigator.serviceWorker?.ready.then(r => r.periodicSync?.register("hier", { minInterval: 6 * 36e5 })).catch(() => { }); habiller(R.deco); invitation(); E.bouge = route()[0] === "casiers"; dessiner(); if (R.fid || R.invite) drive.preparer().catch(() => { }); rechargePendantChoix(); lireEnAttente(); serieOuvrir(); setTimeout(enFond, 3000); setTimeout(() => synchro(false), 300); navigator.storage?.persist?.();
// Nouvelle version : elle s'installe seule, puis la page se recharge dès que rien n'est en cours.
if ("serviceWorker" in navigator) {
  let connue = !!navigator.serviceWorker.controller, maj = false, sw = null;
  const libre = () => !saisie() && !brouillon && !E.ajout && !E.cadre && !E.ic && !E.porte && !E.lot && !E.lotP && !E.prix && !E.cherche && !E.suppr && sy !== "cours" && !document.querySelector("dialog[open]") && $("#toast").hidden;
  const tenter = () => { if (maj && libre()) location.reload(); };
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => { sw = r; }).catch(() => { });
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (connue) { maj = true; tenter(); } connue = true; });
  setInterval(tenter, 3000); document.addEventListener("visibilitychange", () => { if (document.hidden) tenter(); else habiller(R.deco), sw?.update().catch(() => { }); });
}
