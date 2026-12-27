// Copie locale (IndexedDB) : l'appli s'ouvre et fonctionne sans réseau.
const ouvrir = () => new Promise((ok, ko) => {
  const r = indexedDB.open("ma-cave", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("kv");
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
let base;
export async function op(mode, f) {
  const db = await (base ??= ouvrir());
  return new Promise((ok, ko) => { const t = db.transaction("kv", mode), r = f(t.objectStore("kv")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => ko(t.error); });
}
export const lireLocal = () => op("readonly", s => s.get("cave"));
export const ecrireLocal = v => op("readwrite", s => s.put(v, "cave"));

const K = "ma-cave-reglages";
export const reglages = (() => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } })();
export const garderReglages = p => { Object.assign(reglages, p); try { localStorage.setItem(K, JSON.stringify(reglages)); } catch { } };
