// Synchronisation avec un seul fichier dans Google Drive.
// Portée « drive.file » : l'appli ne voit que le fichier qu'elle a créé ou que l'on a choisi.
import { fusionner, lire, ecrire } from "./donnees.js";
import { reglages as R, garderReglages } from "./stockage.js";

const API = "https://www.googleapis.com/drive/v3/files", ENVOI = "https://www.googleapis.com/upload/drive/v3/files";
const PORTEE = "https://www.googleapis.com/auth/drive.file", NOM = "Ma cave à vin.json", CH = "id,headRevisionId,trashed,capabilities(canEdit)";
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

async function choisir() {
  await script("https://apis.google.com/js/api.js");
  await new Promise((ok, ko) => gapi.load("picker", { callback: ok, onerror: () => ko(new Error("reseau")) }));
  const P = google.picker, vue = new P.DocsView(P.ViewId.DOCS).setMode(P.DocsViewMode.LIST);
  if (R.invite && vue.setFileIds) vue.setFileIds(R.invite); else vue.setQuery("Ma cave à vin");
  return new Promise(ok => new P.PickerBuilder().addView(vue).setOAuthToken(jeton.v).setDeveloperKey(R.cle).setAppId(idClient().split("-")[0]).setLocale("fr").setTitle("Choisis « Ma cave à vin »")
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

/** Coup d'œil léger : la cave a-t-elle changé dans Drive ? */
export const nouveaute = async () => !enCours && (await (await appel(`${API}/${encodeURIComponent(R.fid)}?fields=headRevisionId&supportsAllDrives=true`)).json()).headRevisionId !== R.rev;

let enCours = null;
/** Descend ce qui a changé, fusionne, puis remonte ce qui manque. */
export const synchroniser = (etat, surChange) => enCours ??= (async () => {
  const id = encodeURIComponent(R.fid);
  const m = await (await appel(`${API}/${id}?fields=${CH}&supportsAllDrives=true`)).json();
  if (m.trashed) throw new Error("introuvable");
  let monter = !!R.sale;
  if (m.headRevisionId !== R.rev || !R.rev) {
    const t = await (await appel(`${API}/${id}?alt=media&supportsAllDrives=true`)).text();
    if (t.trim()) { const f = fusionner(etat, lire(t)); if (f.change) await surChange(); monter = f.retard; } else monter = true;
  }
  let rev = m.headRevisionId;
  if (monter) {
    garderReglages({ sale: 0 }); // une modification pendant l'envoi le remettra à 1
    try { rev = (await envoyer(id, ecrire(etat, true))).headRevisionId; } catch (e) { garderReglages({ sale: 1 }); throw e; }
  } else garderReglages({ sale: 0 });
  garderReglages({ rev, vu: Date.now() });
})().finally(() => { enCours = null; });

export const deconnecter = () => { garderJeton(null); garderReglages({ fid: "", rev: "", mail: "", sale: 0 }); };
