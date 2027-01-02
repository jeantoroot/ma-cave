// L'appli s'ouvre sans réseau. Changer VERSION à chaque mise à jour.
const VERSION = "72", CACHE = "ma-cave-" + VERSION;
const FICHIERS = ["./", "index.html", "style.css", "confidentialite.html", "mentions-legales.html", "manifest.webmanifest", "js/app.js", "js/ecrans.js", "js/dessin.js", "js/donnees.js", "js/annees.js", "js/lot.js", "js/aide.js", "js/recherche.js", "js/stockage.js", "js/drive.js", "js/phototheque.js", "js/ia.js", "js/photo.js", "js/reconnaitre.js", "js/rangement.js", "js/saison.js", "js/inventaire.js", "js/exemple.js", "js/relais.js", "js/collecte.js", "js/brasseur.js", "js/carte.js", "js/appellations.js", "js/codes.js", "js/accords.js", "js/profil.js", "js/copies.js", "js/apres.js", "js/primes.js", "js/photos.js", "js/serie.js", "js/son.js", "js/qr.js", "js/boissons.js", "js/jsqr.js", "js/jsqr-LICENCE.txt", "js/memevin.js", "js/reservations.js", "js/envies.js", "js/minimum.js", "js/doutes.js", "js/stats.js", "js/portrait.js", "polices/figtree.woff2", "polices/figtree-ext.woff2", "polices/gabarito.woff2", "polices/LICENCE-figtree.txt", "polices/LICENCE-gabarito.txt", "icones/192.png", "icones/512.png", "icones/masque.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith("ma-cave-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});

// Le lendemain d'une bouteille : une notification préparée sur l'appareil, sans serveur. Chrome réveille l'appli quand il veut, d'où l'heure variable.
const lireKv = (db, k) => new Promise((ok, ko) => { const r = db.transaction("kv").objectStore("kv").get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
async function hier() {
  const t = new Date(), h = t.getHours(); if (h < 9 || h > 21) return;
  const db = await new Promise((ok, ko) => { const r = indexedDB.open("ma-cave", 1); r.onupgradeneeded = () => r.transaction.abort(); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  try {
    const e = await lireKv(db, "cave"), dits = (await lireKv(db, "avis")) || [], jour = d => new Date(d).toDateString();
    const L = Object.values(e?.bts || {}).filter(b => !b.del && b.s && (b.s.w || "Bue") === "Bue" && !b.s.n && !b.s.c && !b.s.q && !b.s.z && t - b.s.d < 4 * 864e5 && jour(b.s.d) !== jour(t) && !dits.includes(b.id) && e.vins[b.w] && !e.vins[b.w].del).sort((a, b) => b.s.d - a.s.d); if (!L.length) return;
    const w = e.vins[L[0].w]; await self.registration.showNotification("Alors, c'était comment ?", { body: w.n + (w.y ? " " + w.y : "") + (L.length > 1 ? `, et ${L.length - 1} de plus` : ""), icon: "icones/192.png", tag: "hier" });
    await new Promise(ok => { const x = db.transaction("kv", "readwrite"); x.objectStore("kv").put([...dits, ...L.map(b => b.id)].slice(-100), "avis"); x.oncomplete = x.onerror = ok; });
  } finally { db.close(); }
}
self.addEventListener("periodicsync", e => { if (e.tag === "hier") e.waitUntil(hier().catch(() => { })); });
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil((async () => { const L = await self.clients.matchAll({ type: "window" }), c = L[0]; if (c) { await c.focus(); return c.navigate("./#accueil").catch(() => { }); } return self.clients.openWindow("./#accueil"); })()); });
