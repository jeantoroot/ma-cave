import test from "node:test";
import assert from "node:assert/strict";
globalThis.localStorage ??= { getItem: () => null, setItem() { }, removeItem() { } };
const { refus } = await import("../js/drive.js");
const corps = (code, reason) => JSON.stringify({ error: { code, message: "texte de Google", errors: [{ domain: "x", reason, message: "m" }] } });
test("un 403 dit sa vraie raison", () => {
  assert.equal(refus(403, corps(403, "storageQuotaExceeded")).message, "plein");
  for (const r of ["userRateLimitExceeded", "rateLimitExceeded", "dailyLimitExceeded"]) assert.equal(refus(403, corps(403, r)).message, "cadence");
  assert.equal(refus(403, corps(403, "insufficientFilePermissions")).message, "interdit");
  assert.match(refus(403, corps(403, "appNotAuthorizedToFile")).detail, /403 appNotAuthorizedToFile\ntexte de Google/);
});
test("une réponse illisible ne cache pas l'erreur", () => {
  assert.equal(refus(403, "<html>").message, "interdit"); assert.equal(refus(403, "").detail, "Google 403");
  assert.equal(refus(429, "").message, "cadence"); assert.equal(refus(503, "x").message, "google");
});
