# Security audit before accounts/profiles — 2026-12-11

Scope: `origin/main` at b6eccfd (the live code, not the local `pickem-full-week` checkout).
Server surface on main is six Vercel functions in `api/` (no Flask server any more):
`auth.js`, `auth-callback.js`, `_accounts.js`, `leaderboard.js`, `_cfp_bracket.js`, `live.js`.
The public site is GitHub Pages built from an explicit file allowlist in `deploy.yml`.

Live check: `GET /api/leaderboard?action=providers` returns `{"providers":[]}` — no sign-in
provider is configured in Vercel, so account creation is currently impossible on production.

## The 14 checks

| # | Vulnerability | Status | Where / evidence |
|---|---|---|---|
| 1 | Exposed admin routes | Not present | No admin route, role or dashboard in `api/` or the frontend. |
| 2 | IDOR | Clean, one low note | Every read/write keys on the caller's own session token or device id; responses never return `device_id`/`owner_key`. Note: `/api/auth?deviceId=` lets the caller name *any* device id to claim on first sign-in (`_accounts.js` `claimDevicePicks`). Exploitable only by someone who already knows a victim's 12–60 char random device id, which is never published. |
| 3 | API keys in frontend | Clean | No key patterns in shipped JS/HTML or anywhere in git history (pickaxe scan). Provider keys live in CI secrets / gitignored `config_keys.py`. |
| 4 | Client-side price trust | N/A | No commerce. Analogous check passes: pick totals and grades are computed server-side from published results, never from the browser. |
| 5 | Negative quantities | N/A | No quantities. Bracket seeds and tiebreak are range-checked (`_cfp_bracket.js` `parseBracket`, `parseTiebreak` 0–200). |
| 6 | Unverified payment webhooks | N/A | No payments or webhooks. |
| 7 | Coupon reuse | N/A | No coupons. |
| 8 | Role escalation at signup | Not present | `accounts` has no role column; signup can only set a server-drawn handle. |
| 9 | Missing rate limits on login/OTP | OK | No password or OTP login exists (OAuth only). `/api/auth` and `/api/auth-callback` are limited to 20/min per IP; sign-in codes are 256-bit, single-use, 2-minute TTL. Leaderboard writes 30/min + 500/day per IP. Per-device limits can be dodged by rotating device ids, but the per-IP limit still holds. |
| 10 | Prompt injection | N/A | No LLM is called at runtime. |
| 11 | XSS in user fields | Clean today | The only user-visible identity (handle) is drawn from a fixed pool and validated server-side (`poolHandle`); all render paths checked (`app-2-views.js:301`, `:309`, box scores `app-1-core.js:2693`) go through `esc()`. Third-party names (NCAA box scores, news) are escaped too; links use `safeHref`. **Becomes the top risk once profiles accept free text** — see below. |
| 12 | Unsafe file uploads | N/A | No upload endpoint. |
| 13 | Exposed .env / .git | Clean | Pages publishes an allowlist only; `.vercelignore` denies everything except `api/`, `package*.json`, `vercel.json`, `public/`. Nothing env-like was ever committed. Gap: `.env` is not in `.gitignore`. |
| 14 | SQL injection | Clean | Every query in `api/` is parameterised (`$1…`). The only string-built SQL is in local research/backup scripts over hard-coded table names. |

## Real findings to fix

**Status 2026-12-11 (Build 1211S): findings 1-3 fixed.** Sign-in now requires a
browser-held verifier (`verifierMatches` in `api/_accounts.js`), localhost is
trusted only when `VERCEL_ENV` is not `production`, and `.env` files are
ignored. `tests/test_signin_hardening.py` holds all three. Finding 4 stands
while profiles carry no free text beyond the filtered name.

1. **Login CSRF on OAuth sign-in (medium).** `oauth_states` is stored server-side but not bound
   to the browser that started sign-in. An attacker can start sign-in, finish it with their own
   Google account, stop before following the callback, and send that callback link to a victim:
   the victim ends up signed in to the attacker's account (and their picks/profile edits land
   there). Fix: the browser generates a random verifier, stores it in `sessionStorage`, sends
   `sha256(verifier)` to `/api/auth`; `oauth_states`/`signin_codes` keep the hash; the
   `session-exchange` call must present the verifier (PKCE-style).
2. **localhost accepted in production (low).** `setHeaders` CORS and the `/api/auth` return
   origin both accept any `http://localhost:*`. Fix: only when `process.env.VERCEL_ENV !== "production"`.
3. **`.env` not gitignored (low, preventive).** Add `.env`, `.env.*`, `!.env.example`.
4. **Session token in `localStorage` + CSP `script-src 'unsafe-inline'` (latent).** Fine while no
   user text is rendered; once profiles render user-written content, any escaping slip becomes
   account takeover. Fix before free text ships: keep every profile field behind `esc()`, move
   inline `onclick` handlers out so CSP can drop `'unsafe-inline'`, or at minimum keep profile
   text to curated choices.

## What profiles change

The site deliberately never accepted user text ("moderation is not a thing we staff",
`_accounts.js`). A Steam-style profile with bios, custom names, shared models or data reverses
that and brings items 10–12 back into scope: stored XSS, uploads, abuse/moderation. Decision
2026-12-11: shared models/data ship as a "Coming soon" slot only; customisation should stay on
curated choices (banner, accent, showcase picks, badges) until a moderation plan exists.
