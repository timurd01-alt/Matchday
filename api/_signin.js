// Sign-in checks with no database import, so they can be tested on their own
// (CI has Node but not the pg driver). Used by _accounts.js.

import crypto from "node:crypto";

const sha256 = value => crypto.createHash("sha256").update(value).digest("hex");

// A local dev server is trusted only by preview and local deployments. In
// production any program on a visitor's machine could serve localhost, read
// API responses through CORS, or be handed a sign-in code as a return origin.
const LOCAL_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
export function isLocalDevOrigin(origin) {
  return process.env.VERCEL_ENV !== "production" && LOCAL_ORIGIN_RE.test(String(origin || ""));
}

// Sign-in is bound to the browser that started it: that browser keeps a
// random verifier and registers only its SHA-256 (the challenge).
export const CHALLENGE_RE = /^[0-9a-f]{64}$/;
const VERIFIER_RE = /^[A-Za-z0-9_-]{43,128}$/;

export function verifierMatches(challenge, verifier) {
  const v = String(verifier || "");
  if (!CHALLENGE_RE.test(String(challenge || "")) || !VERIFIER_RE.test(v)) return false;
  return crypto.timingSafeEqual(Buffer.from(sha256(v)), Buffer.from(challenge));
}
