// Synchronisation avec un seul fichier dans Google Drive.
// Portée « drive.file » : l'appli ne voit que le fichier qu'elle a créé ou que l'on a choisi.
import { fusionner, lire, ecrire, propre } from "./donnees.js";
import { LOTS, alleger, attendues, completerPhotos, lotDe, numero, photosDe } from "./phototheque.js";
import { reglages as R, garderReglages, op } from "./stockage.js";

const API = "https://www.googleapis.com/drive/v3/files", ENVOI = "https://www.googleapis.com/upload/drive/v3/files";
const PORTEE = "https://www.googleapis.com/auth/drive.file", NOM = "Ma cave à vin.json", CH = "id,headRevisionId,trashed,ownedByMe,capabilities(canEdit)";
// Identifiant public de l'appli auprès de Google : il n'est valable que depuis l'adresse de l'appli et n'a rien de secret.
const CLIENT = "557775465222-0bms6703enickhr1ulltjinoovg0mb43.apps.googleusercontent.com";
export const idClient = () => R.cid || CLIENT;
// La session dure une heure. Elle est gardée pour survivre à une fermeture de l'appli ; elle n'ouvre que le fichier de la cave.
const KJ = "ma-cave-session", garderJeton = j => { jeton = j; try { if (j) localStorage.setItem(KJ, JSON.stringify(j)); else localStorage.removeItem(KJ); } catch { } };
let jeton = (() => { try { const j = JSON.parse(localStorage.getItem(KJ)); return j?.v && j.fin > Date.now() ? j : null; } catch { return null; } })(), client = null, clientPour = "";

const script = src => new Promise((ok, ko) => {
  if (document.querySelector(`script[src="${src}"]`)?.dataset.ok) return ok();
  const s = document.createElement("script"); s.src = src; s.onload = () => { s.dataset.ok = 1; ok(); }; s.onerror = () => { s.remove(); ko(new Error("reseau")); }; document.head.append(s);
});
export const preparer = () => script("https://accounts.google.com/gsi/client");
export const connecte = () => !!jeton && jeton.fin > Date.now() + 60e3;

/** À appeler depuis un geste : Google ouvre une petite fenêtre. */
export async function connexion() {
  if (connecte()) return;
  await preparer();
  await new Promise((ok, ko) => {
    if (!client || clientPour !== idClient()) {
      client = google.accounts.oauth2.initTokenClient({ client_id: idClient(), scope: PORTEE, callback: () => { } }); clientPour = idClient();
    }
    client.callback = r => {
      if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, PORTEE)) return ko(new Error("refus"));
      garderJeton({ v: r.access_token, fin: Date.now() + r.expires_in * 1000 }); ok();
    };
    client.error_callback = e => ko(new Error(e.type === "popup_failed_to_open" ? "fenetre" : "refus"));
    client.requestAccessToken({ prompt: "", ...(R.mail ? { login_hint: R.mail } : {}) });
  });
  if (!R.mail) try {
    const u = await (await appel("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)")).json();
    garderReglages({ mail: u.user.emailAddress });
  } catch { }
}

/** Google répond 403 pour des raisons très différentes : la vraie est dans le corps de la réponse. */
export function refus(statut, corps) {
  let j; try { j = JSON.parse(corps).error; } catch { }
  const r = j?.errors?.[0]?.reason || "", e = new Error(r === "storageQuotaExceeded" ? "plein" : statut === 429 || /ratelimit|dailylimit/i.test(r) ? "cadence" : statut === 403 ? "interdit" : "google");
  e.detail = `Google ${statut}${r ? " " + r : ""}${j?.message ? "\n" + String(j.message).slice(0, 300) : ""}`; return e;
}
/** Place prise et place totale du compte Google, en octets. Sans limite connue : null. */
export async function espace() {
  const q = (await (await appel("https://www.googleapis.com/drive/v3/about?fields=storageQuota")).json()).storageQuota;
  return q?.limit ? { pris: +q.usage, total: +q.limit } : null;
}

async function appel(url, o = {}) {
  let r;
  try { r = await fetch(url, { ...o, cache: "no-store", headers: { ...o.headers, Authorization: "Bearer " + jeton.v } }); } catch { throw new Error("reseau"); }
  if (r.status === 401) { garderJeton(null); throw new Error("session"); }
  if (r.status === 404) throw new Error("introuvable");
  if (!r.ok) { const e = refus(r.status, await r.text().catch(() => "")); e.detail += `\nÉtape : ${o.method === "PUT" ? "envoi du contenu" : o.method === "PATCH" ? url.includes("resumable") ? "début de l'envoi" : "envoi simple" : "lecture"}${taille ? `, ${(taille / 1e6).toFixed(1)} Mo` : ""}`; throw e; }
  return r;
}

/** Taille du dernier envoi : un gros fichier part moins souvent. */
export let taille = 0;
async function envoyer(id, texte) {
  const corps = new Blob([texte], { type: "application/json" }); taille = corps.size;
  const simple = async () => (await appel(`${ENVOI}/${id}?uploadType=media&fields=${CH}`, { method: "PATCH", body: corps, headers: { "Content-Type": "application/json" } })).json();
  if (corps.size < 4.5e6) return simple();
  try {
    const s = await appel(`${ENVOI}/${id}?uploadType=resumable&fields=${CH}`, { method: "PATCH", headers: { "Content-Type": "application/json", "X-Upload-Content-Type": "application/json" }, body: "{}" });
    const ou = s.headers.get("Location"); if (!ou) throw Object.assign(new Error("google"), { detail: "Pas d'adresse d'envoi" });
    return await (await appel(ou, { method: "PUT", body: corps })).json();
  } catch (e) {
    // L'envoi en deux temps est refusé : essayer en un seul. Inutile si la place manque ou si Google demande de ralentir.
    if (!["interdit", "google", "introuvable"].includes(e.message)) throw e;
    try { return await simple(); } catch (f) { f.detail = `${f.detail || f.message}\nAvant, en deux temps : ${e.detail || e.message}`; throw f; }
  }
}

/** Retrouve la cave de ce compte, à lui ou déjà rejointe. Une cave partagée passe avant les autres. */
export async function retrouver() {
  await connexion();
  const q = encodeURIComponent(`name='${NOM}' and trashed=false`);
  const { files } = await (await appel(`${API}?q=${q}&orderBy=modifiedTime desc&fields=files(id,shared)`)).json();
  const f = files.find(x => x.shared) || files[0]; if (!f) return false;
  garderReglages({ fid: f.id, rev: "", sale: 1, invite: "" }); return true;
}
/** Retrouve la cave de ce compte, sinon la crée. */
export async function ouvrirMaCave() {
  if (await retrouver()) return;
  const f = await (await appel(`${API}?fields=id`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: NOM, mimeType: "application/json" }) })).json();
  garderReglages({ fid: f.id, rev: "", sale: 1 });
}

/** Même compte sur un autre appareil : l'accès existe déjà, inutile de choisir le fichier. */
async function dejaAccessible(id) {
  try { return !(await (await appel(`${API}/${encodeURIComponent(id)}?fields=${CH}&supportsAllDrives=true`)).json()).trashed; }
  catch (e) { if (e.message === "introuvable" || e.message === "interdit") return false; throw e; }
}

async function choisir(ids) {
  await script("https://apis.google.com/js/api.js");
  await new Promise((ok, ko) => gapi.load("picker", { callback: ok, onerror: () => ko(new Error("reseau")) }));
  const P = google.picker, vue = new P.DocsView(P.ViewId.DOCS).setMode(P.DocsViewMode.LIST);
  if (ids) vue.setFileIds(ids.join(",")); else if (R.invite && vue.setFileIds) vue.setFileIds(R.invite); else vue.setQuery("Ma cave à vin");
  return new Promise(ok => (ids ? new P.PickerBuilder().enableFeature(P.Feature.MULTISELECT_ENABLED) : new P.PickerBuilder()).addView(vue).setOAuthToken(jeton.v).setDeveloperKey(R.cle).setAppId(idClient().split("-")[0]).setLocale("fr").setTitle(ids ? "Choisis tous les fichiers de photos" : "Choisis « Ma cave à vin »")
    .setCallback(d => { if (d.action === P.Action.PICKED) ok(d.docs[0].id); else if (d.action === P.Action.CANCEL) ok(null); }).build().setVisible(true));
}

/** Ouvre la cave de l'invitation. Sinon, laisse choisir le fichier : c'est ce choix qui en donne l'accès à l'appli. */
export async function rejoindre() {
  await connexion();
  const id = R.invite && await dejaAccessible(R.invite) ? R.invite : await choisir();
  if (!id) return false;
  const m = await (await appel(`${API}/${encodeURIComponent(id)}?fields=${CH}&supportsAllDrives=true`)).json();
  if (!m.capabilities?.canEdit) throw new Error("lecture");
  lire(await (await appel(`${API}/${encodeURIComponent(id)}?alt=media`)).text());
  garderReglages({ fid: id, rev: "", sale: 0 });
  return true;
}

// ---------- Photos : un dossier et des lots, créés par le propriétaire de la cave. Voir phototheque.js.
const GET = (id, q) => appel(`${API}/${encodeURIComponent(id)}?${q}&supportsAllDrives=true`);
const creer = async (o) => (await (await appel(`${API}?fields=id`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(o) })).json()).id;
const lotsValides = p => /^[\w-]{10,}$/.test(p?.d || "") && Array.isArray(p.f) && p.f.length === LOTS && p.f.every(x => /^[\w-]{10,}$/.test(x)) ? { d: p.d, f: p.f } : null;
/** Lots de la cave ouverte, ou null. */
export const lots = () => R.lots?.fid === R.fid ? lotsValides(R.lots) : null;
const garderLots = p => garderReglages({ lots: { fid: R.fid, ...p } });
const nomLot = i => `Ma cave à vin, photos ${i + 1}.json`;
async function creerLots() {
  // Gardé au fur et à mesure : une coupure reprend où elle en était, sans créer deux fois la même chose.
  const p = R.lotsP?.fid === R.fid ? R.lotsP : { fid: R.fid, d: "", f: [] }, noter = () => garderReglages({ lotsP: p });
  if (!p.d) { p.d = await creer({ name: "Ma cave à vin, photos", mimeType: "application/vnd.google-apps.folder" }); noter(); }
  while (p.f.length < LOTS) { p.f.push(await creer({ name: nomLot(p.f.length), mimeType: "application/json", parents: [p.d] })); noter(); }
  garderReglages({ lotsP: null }); return { d: p.d, f: p.f };
}
let partages = "";
/** Ceux qui ont la cave reçoivent aussi le dossier des photos, avec le même droit et sans courriel. */
async function partagerLots(d) {
  if (partages === d) return; const L = async id => (await (await GET(id, "fields=permissions(type,role,emailAddress)")).json()).permissions || [], deja = new Set((await L(d)).map(p => p.emailAddress));
  for (const p of await L(R.fid)) if (["user", "group"].includes(p.type) && ["writer", "reader"].includes(p.role) && p.emailAddress && !deja.has(p.emailAddress))
    await appel(`${API}/${d}/permissions?sendNotificationEmail=false&supportsAllDrives=true`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: p.type, role: p.role, emailAddress: p.emailAddress }) });
  partages = d;
}
const IDX = "lots-photos";
let verifies = new Set(), essai = 0, reposPh = 0, ratePh = 0, aMoi = false;
/** État de l'envoi des photos : combien attendent, combien restent à recevoir, accès à autoriser, dernière erreur. */
export const suiviPhotos = { reste: 0, attend: 0, acces: true, erreur: null };
async function synchroPhotos(etat, surChange, force) {
  const l = lots(), S = suiviPhotos; if (!l) return;
  const ici = photosDe(etat); let idx = await op("readonly", s => s.get(IDX)); if (idx?.fid !== R.fid) idx = { fid: R.fid, L: {} };
  const aEnvoyer = () => [...ici.keys()].filter(n => !idx.L[lotDe(n)]?.h.includes(n)).length;
  S.reste = aEnvoyer(); S.attend = attendues(etat).size;
  if (!force && reposPh > Date.now()) return;
  let recu = false; essai = Date.now();
  try {
    for (let i = 0; i < LOTS; i++) {
      const veut = [...ici.keys()].filter(n => lotDe(n) === i), cherche = [...attendues(etat)].filter(n => lotDe(n) === i);
      let x = idx.L[i]; const manque = () => veut.filter(n => !x?.h.includes(n));
      if (verifies.has(i) && !manque().length && !cherche.length) continue;
      let m; try { m = await (await GET(l.f[i], `fields=${CH}`)).json(); if (m.trashed) throw new Error("introuvable"); } catch (e) {
        if (!["introuvable", "interdit"].includes(e.message)) throw e;
        if (!aMoi) { S.acces = false; return; }
        if (e.message === "interdit") throw e;
        // Le lot a été supprimé de Drive : on en refait un, et le fichier de la cave repartira avec sa nouvelle adresse.
        const f = [...l.f]; f[i] = await creer({ name: nomLot(i), mimeType: "application/json" }); l.f = f; garderLots(l); garderReglages({ sale: 1 }); delete idx.L[i]; x = null; m = { id: f[i], headRevisionId: "" };
        await op("readwrite", s => s.put(idx, IDX)); await partagerUn(f[i]);
      }
      S.acces = true; let P = null;
      if (!x || m.headRevisionId !== x.rev || manque().length || cherche.some(n => x.h.includes(n))) {
        const t = m.headRevisionId ? await (await GET(l.f[i], "alt=media")).text() : ""; P = t.trim() ? JSON.parse(t).photos || {} : {};
        x = idx.L[i] = { rev: m.headRevisionId, h: Object.keys(P) };
        for (const [id, w] of Object.entries(etat.vins)) if (w.mq) { const o = {}; for (const [k, n] of Object.entries(w.mq)) if (typeof P[n] === "string" && numero(P[n]) === n) o[k] = P[n]; if (Object.keys(o).length) { etat.vins[id] = propre("vins", id, { ...w, ...o }); recu = true; } }
        if (manque().length) {
          for (const n of manque()) P[n] = ici.get(n);
          const r = await envoyer(l.f[i], JSON.stringify({ app: "ma-cave-photos", photos: P })); x = idx.L[i] = { rev: r.headRevisionId, h: Object.keys(P) };
        }
        await op("readwrite", s => s.put(idx, IDX));
      }
      verifies.add(i); S.reste = aEnvoyer(); S.attend = attendues(etat).size;
    }
    if (aMoi) await partagerLots(l.d).catch(e => console.warn("partage des photos", e.detail || e.message));
    S.erreur = null; reposPh = ratePh = 0;
  } catch (e) { S.erreur = e; if (!["reseau", "session"].includes(e.message)) reposPh = Date.now() + Math.min(60e3 * 2 ** ratePh++, 30 * 60e3); }
  finally { S.attend = attendues(etat).size; if (recu) await surChange(); }
}
/** Un lot refait hors du dossier partagé reprend les mêmes droits. */
const partagerUn = async id => { try { partages = ""; await partagerLots(id); partages = ""; } catch { } };
/** Google demande que chaque personne invitée choisisse elle-même les fichiers de photos, une seule fois. */
export async function autoriserPhotos() {
  await connexion(); const l = lots(); if (!l) return false;
  if (!await choisir(l.f)) return false;
  verifies = new Set(); reposPh = 0; suiviPhotos.acces = true; return true;
}

/** Coup d'œil léger : la cave a-t-elle changé dans Drive ? Des photos attendues comptent aussi, une fois par minute au plus. */
export const nouveaute = async () => !enCours && ((await (await GET(R.fid, "fields=headRevisionId")).json()).headRevisionId !== R.rev || suiviPhotos.attend > 0 && suiviPhotos.acces && Date.now() - essai > 6e4);

let enCours = null;
/** Descend ce qui a changé, fusionne, remonte les données, puis les photos nouvelles. Une photo refusée ne bloque jamais les données. */
export const synchroniser = (etat, surChange, force) => enCours ??= (async () => {
  const m = await (await GET(R.fid, `fields=${CH}`)).json();
  if (m.trashed) throw new Error("introuvable");
  aMoi = m.ownedByMe === true; let monter = !!R.sale;
  if (m.headRevisionId !== R.rev || !R.rev) {
    const t = await (await GET(R.fid, "alt=media")).text();
    if (t.trim()) {
      const brut = JSON.parse(t), l = lotsValides(brut.photos); if (l) garderLots(l); if (brut.v === 2) garderReglages({ leger: R.fid });
      const f = fusionner(etat, lire(completerPhotos(brut, etat))); if (f.change) await surChange(); monter = f.retard;
    } else monter = true;
  }
  let rate = null; if (aMoi && !lots()) { monter = true; try { garderLots(await creerLots()); } catch (e) { if (["reseau", "session"].includes(e.message)) { garderReglages({ sale: 1 }); throw e; } rate = e; } }
  let rev = m.headRevisionId;
  if (monter) {
    garderReglages({ sale: 0 }); // une modification pendant l'envoi le remettra à 1
    // Les données partent toujours, même si les lots n'ont pas pu être créés. Une cave encore à l'ancien format y reste tant que son propriétaire ne l'a pas ouverte ici.
    try { rev = (await envoyer(R.fid, lots() || aMoi || R.leger === R.fid ? alleger(etat, lots()) : ecrire(etat, true))).headRevisionId; } catch (e) { garderReglages({ sale: 1 }); throw e; }
  } else garderReglages({ sale: 0 });
  garderReglages({ rev, vu: Date.now() });
  if (rate) { suiviPhotos.erreur = rate; suiviPhotos.reste = photosDe(etat).size; } else await synchroPhotos(etat, surChange, force);
})().finally(() => { enCours = null; });

export const deconnecter = () => { garderJeton(null); garderReglages({ fid: "", rev: "", mail: "", sale: 0 }); };
