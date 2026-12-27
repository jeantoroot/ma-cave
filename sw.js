// L'appli s'ouvre sans réseau. Changer VERSION à chaque mise à jour.
const VERSION = "27", CACHE = "ma-cave-" + VERSION;
const FICHIERS = ["./", "index.html", "style.css", "confidentialite.html", "mentions-legales.html", "manifest.webmanifest", "js/app.js", "js/ecrans.js", "js/dessin.js", "js/donnees.js", "js/stockage.js", "js/drive.js", "js/ia.js", "js/photo.js", "js/reconnaitre.js", "js/rangement.js", "js/saison.js", "js/inventaire.js", "js/exemple.js", "js/relais.js", "js/carte.js", "js/appellations.js", "js/codes.js", "js/accords.js", "js/profil.js", "js/copies.js", "polices/figtree.woff2", "polices/figtree-ext.woff2", "polices/gabarito.woff2", "polices/LICENCE-figtree.txt", "polices/LICENCE-gabarito.txt", "icones/192.png", "icones/512.png", "icones/masque.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith("ma-cave-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
