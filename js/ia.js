// Lecture d'étiquette et recherche d'apogée avec l'API Gemini (offre gratuite).
const URL_ = "https://generativelanguage.googleapis.com/v1beta/models/";
// Essayés dans l'ordre : si Google retire un modèle ou qu'un quota est atteint, on passe au suivant.
// Lecture : le plus rapide d'abord, avec le moins de réflexion possible. Lire une étiquette n'en demande pas.
export const LECTURE = [["gemini-3.5-flash-lite", "minimal"], ["gemini-3.6-flash", "minimal"], ["gemini-3.8-flash", "low"], ["gemini-3.1-flash-lite"]];
export const RECHERCHE = [["gemini-2.5-flash-lite"]];

async function demander(modeles, cle, corps, delai) {
  let err = new Error("ia");
  for (const [m, niveau] of modeles) {
    const envoi = n => fetch(URL_ + m + ":generateContent", { method: "POST", signal: AbortSignal.timeout(delai), headers: { "Content-Type": "application/json", "x-goog-api-key": cle }, body: JSON.stringify(n ? { ...corps, generationConfig: { ...corps.generationConfig, thinkingConfig: { thinkingLevel: n } } } : corps) });
    let r;
    try { r = await envoi(niveau); if (r.status === 400 && niveau && !/API.?key/i.test(await r.clone().text())) r = await envoi(); }
    catch (e) { if (e.name === "TimeoutError") { err = new Error("lent"); continue; } throw new Error("reseau"); }
    if (r.ok) {
      let rep; try { rep = await r.json(); } catch { err = new Error("lent"); continue; }
      const d = rep.candidates?.[0], t = (d?.content?.parts || []).filter(p => !p.thought).map(p => p.text || "").join("");
      const j = t.match(/\{[\s\S]*\}/);
      try { return { d: JSON.parse(j[0]), g: d.groundingMetadata }; } catch { err = new Error("ia"); continue; }
    }
    if (r.status === 429) { err = new Error("quota"); continue; }
    if (r.status === 404 || r.status >= 500) continue;
    const t = await r.text(); throw new Error(/API.?key/i.test(t) || r.status === 403 || r.status === 401 ? "cle" : "ia");
  }
  throw err;
}
const s = String, n = x => Number(x) > 0 ? Math.round(Number(x)) : 0, COUL = { rouge: "R", blanc: "B", rose: "P", bulles: "S", doux: "D", orange: "O" };

export async function lireEtiquette(photo, cle) {
  const T = "STRING", I = "INTEGER";
  const { d } = await demander(LECTURE, cle, {
    contents: [{ parts: [{ inline_data: { mime_type: photo.slice(5, photo.indexOf(";")), data: photo.split(",")[1] } }, {
      text: `Lis l'étiquette de cette bouteille de vin. N'invente rien : laisse vide ce que tu ne lis pas et ne peux pas déduire avec certitude.
nom : producteur ou château, puis cuvée ou appellation. millesime : l'année imprimée sur l'étiquette ou la bouteille, sinon 0. Ne la devine jamais. region : région viticole courte (Alsace, Loire, Bordeaux...), ou pays si ce n'est pas la France. couleur : inconnue si tu n'es pas sûr. volume_cl : le volume imprimé, sinon 0. accords : trois idées de plats, courtes, en français.
contour : six points du bord de l'étiquette principale, dans cet ordre : coin haut gauche, milieu du bord haut, coin haut droit, coin bas droit, milieu du bord bas, coin bas gauche. Chaque point est donné par y puis x, de 0 à 1000, soit douze nombres.` }] }],
    generationConfig: { temperature: 0, responseMimeType: "application/json", responseSchema: { type: "OBJECT", required: ["nom", "millesime", "couleur", "region", "volume_cl", "accords", "contour"], properties: { nom: { type: T }, millesime: { type: I }, couleur: { type: T, enum: [...Object.keys(COUL), "inconnue"] }, region: { type: T }, volume_cl: { type: "NUMBER" }, accords: { type: "ARRAY", items: { type: T } }, contour: { type: "ARRAY", items: { type: I } } } } }
  }, 12e3);
  const c = Array.isArray(d.contour) && d.contour.length === 12 ? [0, 1, 2, 3, 4, 5].map(i => [d.contour[2 * i + 1] / 1000, d.contour[2 * i] / 1000]) : null;
  return { n: s(d.nom || "").trim().slice(0, 160), y: n(d.millesime) > 1850 ? n(d.millesime) : 0, c: COUL[d.couleur] || "", r: s(d.region || "").slice(0, 80), cl: Number(d.volume_cl) > 0 ? Number(d.volume_cl) : 75,
    acc: (d.accords || []).slice(0, 3).map(a => s(a).slice(0, 80)), contour: c };
}

/** Étiquette arrière : seulement ce qui y est écrit. */
export async function lireDos(photo, cle) {
  const T = "STRING", v = (x, n) => s(x ?? "").trim().slice(0, n);
  const { d } = await demander(LECTURE, cle, {
    contents: [{ parts: [{ inline_data: { mime_type: photo.slice(5, photo.indexOf(";")), data: photo.split(",")[1] } }, {
      text: `Voici l'étiquette arrière d'une bouteille de vin. Relève seulement ce qui y est écrit, en français, et laisse vide tout le reste : n'invente et ne déduis rien.
cepages. degre : le nombre seul. service : température ou carafage conseillés. garde : la phrase sur la garde ou l'apogée. de et a : premières et dernières années conseillées si des années sont écrites, sinon 0. accords : plats conseillés, trois au plus, courts. texte : ce qui est intéressant sur le vin ou le domaine, en deux phrases courtes, sans publicité. code : les chiffres imprimés sous le code-barres.` }] }],
    generationConfig: { temperature: 0, responseMimeType: "application/json", responseSchema: { type: "OBJECT", required: ["cepages", "degre", "service", "garde", "de", "a", "accords", "texte", "code"], properties: { cepages: { type: T }, degre: { type: T }, service: { type: T }, garde: { type: T }, de: { type: "INTEGER" }, a: { type: "INTEGER" }, accords: { type: "ARRAY", items: { type: T } }, texte: { type: T }, code: { type: T } } } }
  }, 15e3);
  const f = n(d.de), t = n(d.a), ok = t > 1950 && t < 2150 && (!f || f <= t);
  return { dos: { cep: v(d.cepages, 120), deg: v(d.degre, 20), srv: v(d.service, 60), gar: v(d.garde, 160), txt: v(d.texte, 500) }, f: ok ? f || t : 0, t: ok ? t : 0, acc: (Array.isArray(d.accords) ? d.accords : []).slice(0, 3).map(a => v(a, 80)).filter(Boolean), code: v(d.code, 30) };
}

export async function chercher(w, cle) {
  const { d, g } = await demander(RECHERCHE, cle, {
    contents: [{ parts: [{ text: `Cherche sur le web des informations sur ce vin précis : « ${w.n} », ${w.y ? "millésime " + w.y : "sans millésime"}${w.r ? ", " + w.r : ""}.
1. Sa période de dégustation (apogée) publiée par le producteur, un guide, un critique ou un marchand, pour cette cuvée et si possible ce millésime.
2. Son prix public actuel en euros pour une bouteille de ${w.cl} cl.
3. Sa fiche technique : appellation, cépages, degré d'alcool, température de service, carafage.
4. Le producteur : nom, commune, deux ou trois phrases de présentation, adresse de son site officiel (jamais un marchand).
5. Deux ou trois choses intéressantes à savoir sur la cuvée, le millésime ou l'appellation, une phrase chacune.
Laisse vide tout ce que tu ne trouves pas : n'invente ni cépage, ni degré, ni anecdote.
N'applique pas de règle générale par région. Si aucune page ne donne la période pour cette cuvée, mets "trouve": false et propose une estimation prudente qui tient compte du niveau de la cuvée, ou 0 si tu ne sais pas.
Réponds seulement avec ce JSON : {"trouve": true ou false, "de": année, "a": année, "prix": nombre ou 0, "explication": "une phrase en français sur l'apogée", "appellation": "", "cepages": "", "degre": "", "service": "", "carafage": "", "vigneron": "", "commune": "", "presentation": "", "site": "https://...", "savoir": ["", ""]}` }] }],
    tools: [{ google_search: {} }], generationConfig: { temperature: 0 }
  }, 45e3);
  const src = (g?.groundingChunks || []).map(c => c.web).filter(x => /^https:\/\//.test(x?.uri || "")).slice(0, 4).map(x => ({ t: s(x.title || "source").slice(0, 120), u: x.uri }));
  // Le site n'est retenu que si Google l'a réellement consulté pour répondre.
  const hote = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } }, consultes = (g?.groundingChunks || []).map(c => String(c.web?.title || "").toLowerCase().replace(/^www\./, ""));
  const site = /^https?:\/\//.test(d.site || "") ? s(d.site).replace(/^http:/, "https:") : "", v = x => s(x ?? "").trim();
  const fiche = { tk: { app: v(d.appellation), cep: v(d.cepages), deg: v(d.degre), srv: v(d.service), car: v(d.carafage) }, vg: { nom: v(d.vigneron), com: v(d.commune), txt: v(d.presentation), url: hote(site) && consultes.includes(hote(site)) ? site : "" }, sav: (Array.isArray(d.savoir) ? d.savoir : []).map(v).filter(Boolean) };
  let f = n(d.de), t = n(d.a); if (f > t) [f, t] = [t, f];
  const ok = f > 1900 && t < 2150 && t >= (w.y || 0);
  return { fiche, f: ok ? f : 0, t: ok ? t : 0, web: d.trouve === true && src.length > 0, src, prix: src.length && Number(d.prix) > 0 && Number(d.prix) < 1e5 ? Number(d.prix) : 0, x: s(d.explication || "").slice(0, 400) };
}

/** Trois idées de repas pour finir ce vin à temps. */
export async function idees(w, deja, cle) {
  const { d } = await demander(LECTURE, cle, {
    contents: [{ parts: [{ text: `Je veux ouvrir ce vin : « ${w.n} »${w.y ? ", " + w.y : ""}${w.r ? ", " + w.r : ""}, ${{ R: "rouge", B: "blanc", P: "rosé", S: "effervescent", D: "doux", O: "orange" }[w.c] || "couleur inconnue"}${w.vieux ? ", sans doute à son apogée ou un peu après : préfère des plats qui ne l'écrasent pas" : ""}. Propose trois plats simples de cuisine familiale qui vont avec, en six mots au plus chacun, en français.${deja.length ? " Autre chose que : " + deja.join(", ") + "." : ""}` }] }],
    generationConfig: { temperature: .9, responseMimeType: "application/json", responseSchema: { type: "OBJECT", required: ["plats"], properties: { plats: { type: "ARRAY", items: { type: "STRING" } } } } }
  }, 12e3);
  return (Array.isArray(d.plats) ? d.plats : []).slice(0, 3).map(p => s(p).trim().slice(0, 80)).filter(Boolean);
}
