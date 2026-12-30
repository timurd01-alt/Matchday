// Matchday accounts (shared by /api/auth, /api/auth-callback, /api/leaderboard).
//
// Why accounts exist: identity used to be `localStorage['matchday.device']`
// alone, so clearing a browser or picking up a second device produced a new
// person with a new handle and an empty record. An account is a durable row
// that a third-party sign-in maps onto, so the handle and the pick history
// survive the browser.
//
// The site (GitHub Pages) and this API (Vercel) are different origins, so a
// session cookie would be a third-party cookie and blocked by default in
// several browsers. Sessions are therefore bearer tokens the client stores
// itself. Losing the token is harmless -- signing in again returns the same
// account, which is the whole point.

import crypto from "node:crypto";
import { Client } from "pg";
import { ensureProfileSchema, roleFor } from "./_profiles.js";
import { ensureDebateSchema, eraseDebateOwner, moveDebateOwner } from "./_debates.js";
import { ensureIdeasSchema, eraseIdeasOwner, moveIdeasOwner } from "./_ideas.js";
import { ensureLoungeSchema } from "./_lounge.js";
import { ensureChatSchema, eraseChatOwner, moveChatOwner, sweepChat } from "./_lounge_chat.js";
import { ensurePlaySchema, erasePlayOwner, movePlayOwner, sweepPlay } from "./_lounge_play.js";
import { CHALLENGE_RE, verifierMatches, isLocalDevOrigin, newRecoveryCode, normalizeRecoveryCode, recoveryHash } from "./_signin.js";

export const PUBLIC_SITE_ORIGIN = process.env.PUBLIC_SITE_ORIGIN || "https://matchdayterminal.com";
export const PUBLIC_DATA_ORIGIN = process.env.PUBLIC_DATA_ORIGIN || PUBLIC_SITE_ORIGIN;
export const SAFE_ORIGINS = new Set([
  PUBLIC_SITE_ORIGIN,
  PUBLIC_DATA_ORIGIN,
  ...(process.env.ALLOWED_ORIGINS || "").split(",").map(v => v.trim()).filter(Boolean),
]);

// localhost counts only outside production; see _signin.js.
export function isTrustedOrigin(origin) {
  return SAFE_ORIGINS.has(origin) || isLocalDevOrigin(origin);
}

// Handles stay assigned, never free text: a public board with user-typed names
// is an open door for offensive ones, and moderation is not a thing we staff.
// Made-up football and basketball terms, never real people (2026-12-16): a
// stranger posting picks under a real athlete's name reads as that athlete,
// and using a real person's name without permission is a legal risk the site
// does not need. Avoid trademarks too (no "Final Four", "March Madness").
// The fallback twelve. The digest fallbacks (an older alias, a guest with no
// name of their own) index into this list. Changing it renames everyone on a
// fallback name, as the 2026-12-16 move off athletes' names deliberately did.
export const LEGACY_HANDLE_POOL = [
  "Blitz Hound", "Red Zone Rover", "Hail Mary", "Fourth and Long", "Two Minute Drill", "Goal Line Stand",
  "Press Break", "Bank Shot", "Buzzer Beater", "Fast Break", "Alley Oop", "Sixth Man",
];
// Keep in step with the browser's pool in app-1-core.js.
export const FOOTBALL_HANDLES = [
  "Blitz Hound", "Red Zone Rover", "Hail Mary", "Fourth and Long", "Two Minute Drill", "Goal Line Stand",
  "Option Pitch", "Wishbone", "Flea Flicker", "Onside Kick", "Coffin Corner", "Fair Catch",
  "Play Action", "Quarterback Sneak", "Hook and Ladder", "Victory Formation", "Wildcat Snap", "Shotgun Snap",
  "Pocket Passer", "Chain Gang", "Gridiron Ghost", "Tailgate Captain", "Fight Song", "Saturday Lights",
  "Homecoming King", "Student Section", "Marching Band", "Stadium Echo", "Crossbar Kick", "Bowl Season",
  "Rivalry Week", "Trick Play",
];
export const BASKETBALL_HANDLES = [
  "Press Break", "Bank Shot", "Buzzer Beater", "Fast Break", "Alley Oop", "Sixth Man",
  "Shot Clock", "Bounce Pass", "Box Out", "Pick and Roll", "Backdoor Cut", "Zone Defense",
  "Corner Three", "Free Throw", "Fadeaway", "Floater", "Jump Ball", "Tip Off",
  "Nothing But Net", "Swish", "Glass Cleaner", "Pep Band", "Bench Mob", "Court Storm",
  "Overtime", "Half Court Heave", "Triple Double", "Post Up", "Euro Step", "Charge Taken",
  "Rim Runner", "Bracket Watcher",
];
export const HANDLE_POOL = [...new Set([...LEGACY_HANDLE_POOL, ...FOOTBALL_HANDLES, ...BASKETBALL_HANDLES])];
// Accounts can hold an older handle (a pro player, or one of the college
// athletes used until 2026-12-16). Their owner key and pick history stay
// untouched; only the public alias changes to a name from the pool.
// Names carry a jersey-style number, 1-99. Older four-digit tags (#6669) map
// to one with the same formula the browser uses, so a name reads the same
// everywhere and never changes again.
export function jerseyNumber(tag) {
  const n = Number(tag);
  return n >= 1 && n <= 99 ? n : 1 + (n % 99);
}
export function collegeHandle(handle) {
  const value = String(handle || "");
  const own = HANDLE_POOL.find(name => value.startsWith(name + " #"));
  if (own) return `${own} #${jerseyNumber(value.slice(own.length + 2))}`;
  const digest = crypto.createHash("sha256").update("college-handle:" + value).digest();
  return `${LEGACY_HANDLE_POOL[digest[0] % LEGACY_HANDLE_POOL.length]} #${1 + digest.readUInt16BE(1) % 99}`;
}
// A name the browser asks for: accepted only when it is exactly one of the
// assigned names with a 1-99 number, so a guest still cannot type a handle.
export function poolHandle(value) {
  const match = /^(.+) #(\d{1,2})$/.exec(String(value || ""));
  if (!match || !HANDLE_POOL.includes(match[1])) return "";
  const number = Number(match[2]);
  return number >= 1 && number <= 99 ? `${match[1]} #${number}` : "";
}

export const DEVICE_RE = /^mdx-[a-z0-9]{12,60}$/;
export const OWNER_RE = /^acct-[0-9a-f]{24}$/;
export const TOKEN_RE = /^[A-Za-z0-9_-]{40,90}$/;
export const SESSION_TTL_MS = 180 * 86400000;
const SIGNIN_CODE_TTL_MS = 120000;
const OAUTH_STATE_TTL_MS = 600000;

// Scopes are the narrowest that still identify a returning user, because a
// scope is a promise about what we look at, not merely about what we keep.
// `openid` yields the subject id alone; adding `email` would put an address in
// the id_token that this code reads past and discards -- data we asked for,
// were trusted with, and had no use for. GitHub needs no scope at all (an
// OAuth app may read its own user's id unscoped), so it asks for none and its
// consent screen says so.
export const PROVIDERS = {
  google: {
    authorize: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scope: "openid",
    idEnv: "GOOGLE_CLIENT_ID",
    secretEnv: "GOOGLE_CLIENT_SECRET",
  },
  github: {
    authorize: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    scope: "",
    idEnv: "GITHUB_CLIENT_ID",
    secretEnv: "GITHUB_CLIENT_SECRET",
  },
};

export function providerConfigured(name) {
  const provider = PROVIDERS[name];
  return !!(provider && process.env[provider.idEnv] && process.env[provider.secretEnv]);
}

// Google rejects a registered redirect URI that carries a query string, so the
// callback lives at its own clean path rather than behind `?action=`.
export function redirectUri() {
  const base = process.env.API_ORIGIN || "https://matchday-lake-omega.vercel.app";
  return process.env.OAUTH_REDIRECT_URI || `${base}/api/auth-callback`;
}

export function newClient() {
  return new Client({ connectionString: process.env.DATABASE_URL });
}

export function setHeaders(req, res) {
  const origin = String(req.headers.origin || "");
  // Always vary on Origin. Some responses are edge-cached; if a request with no
  // Origin (a crawler, a health check) is cached without Vary, that copy -- which
  // carries no Allow-Origin -- is served to the site too and every browser call
  // fails as a CORS error until the cache expires or a deploy purges it.
  res.setHeader("Vary", "Origin");
  if (isTrustedOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
}

export function requestIp(req) {
  return String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown")
    .split(",")[0].trim().slice(0, 64);
}

export function opaqueKey(value) {
  // Rate-limit buckets are keyed by an HMAC of an identifier -- an IP, a device
  // id, a session token -- so the table never stores the identifier itself. That
  // only holds while the key is secret. With a literal fallback ("matchday"),
  // anyone could compute the bucket key for an IP or device that is not theirs
  // and spend that victim's allowance for them, locking them out with the
  // rate limiter working exactly as designed.
  //
  // There is no safe default, so there is no default. DATABASE_URL is an
  // acceptable derivation because this module cannot function without it
  // anyway; if neither is present the request fails loudly rather than
  // silently using a key an attacker already knows.
  const secret = process.env.RATE_LIMIT_SECRET || process.env.DATABASE_URL;
  if (!secret) {
    throw new Error("RATE_LIMIT_SECRET or DATABASE_URL must be set to key rate limits");
  }
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

export async function consumeLimit(db, key, windowMs, limit) {
  const start = Math.floor(Date.now() / windowMs) * windowMs;
  const row = await db.query(
    `INSERT INTO rate_limits(bucket_key,bucket_start,request_count) VALUES($1,$2,1)
     ON CONFLICT(bucket_key) DO UPDATE SET
       bucket_start=EXCLUDED.bucket_start,
       request_count=CASE WHEN rate_limits.bucket_start=EXCLUDED.bucket_start
                          THEN rate_limits.request_count+1 ELSE 1 END
     RETURNING request_count`,
    [key, start]
  );
  return Number(row.rows[0]?.request_count || 0) <= limit;
}

// ---- Database hours -------------------------------------------------------
// Neon's free plan gives 100 CU-hours a month: 400 hours awake at the smallest
// size. Past that the database stops until the 1st, and with it profiles,
// Pick 'Em, Talk and sign-in. It sleeps after five quiet minutes, so the time
// awake is each gap between requests, capped at five minutes. An estimate:
// Neon's own figure needs a key this project does not keep.
export const FREE_AWAKE_HOURS = 400;
export const FREE_STORED_MB = 1000;
const SLEEP_AFTER_MS = 5 * 60000;
let awakeNotedAt = 0;
export async function recordAwake(db, now = Date.now()) {
  // Once per half minute per server is plenty and keeps this row uncontended.
  if (now - awakeNotedAt < 30000) return;
  awakeNotedAt = now;
  try {
    await db.query(
      `INSERT INTO usage_meter(month, awake_ms, last_at) VALUES($1, $3, $2)
       ON CONFLICT(month) DO UPDATE SET
         awake_ms = usage_meter.awake_ms + LEAST($3::bigint, GREATEST(0, EXCLUDED.last_at - usage_meter.last_at)),
         last_at = GREATEST(usage_meter.last_at, EXCLUDED.last_at)`,
      [new Date(now).toISOString().slice(0, 7), now, SLEEP_AFTER_MS]
    );
  } catch (error) { console.error("usage meter", error?.message); }
}
export async function usageReport(db, now = Date.now()) {
  const row = (await db.query("SELECT awake_ms FROM usage_meter WHERE month=$1", [new Date(now).toISOString().slice(0, 7)])).rows[0];
  const hours = Number(row?.awake_ms || 0) / 3600000;
  const mb = Number((await db.query("SELECT pg_database_size(current_database()) AS n")).rows[0].n) / 1e6;
  return { ok: true, awakeHours: Math.round(hours * 10) / 10, freeHours: FREE_AWAKE_HOURS, storedMb: Math.round(mb), freeMb: FREE_STORED_MB };
}

let schemaPromise;
export async function ensureSchema(db) {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      // device_id holds either an anonymous `mdx-` id or an account's stable
      // `acct-` owner key. Keeping one column means signing in migrates rows
      // in place instead of forcing a primary-key rewrite, and two devices on
      // one account collapse onto the same rows for free.
      await db.query(`CREATE TABLE IF NOT EXISTS verified_picks(
        device_id VARCHAR(64) NOT NULL,
        comp VARCHAR(16) NOT NULL,
        match_id VARCHAR(100) NOT NULL,
        handle VARCHAR(64) NOT NULL,
        pick CHAR(1) NOT NULL,
        kickoff BIGINT NOT NULL,
        result CHAR(1),
        created_at BIGINT NOT NULL,
        graded_at BIGINT,
        PRIMARY KEY(device_id, comp, match_id)
      )`);
      await db.query(`CREATE TABLE IF NOT EXISTS rate_limits(
        bucket_key VARCHAR(80) PRIMARY KEY,
        bucket_start BIGINT NOT NULL,
        request_count INT NOT NULL
      )`);
      await db.query("CREATE INDEX IF NOT EXISTS verified_picks_graded_idx ON verified_picks(graded_at)");
      // Every player's pick on one game: the crowd split behind a profile's
      // best pick and worst miss (Build 1216Z).
      await db.query("CREATE INDEX IF NOT EXISTS verified_picks_match_idx ON verified_picks(comp, match_id)");
      // The two teams, saved when the pick locks (Build 1215F), so the
      // favourite-team badges can tell which games involved a player's team.
      await db.query("ALTER TABLE verified_picks ADD COLUMN IF NOT EXISTS home VARCHAR(80)");
      await db.query("ALTER TABLE verified_picks ADD COLUMN IF NOT EXISTS away VARCHAR(80)");
      // The model's chance for the side picked, 0-100, at the moment of the
      // pick (Build 1218G): how hard a player's picks were.
      await db.query("ALTER TABLE verified_picks ADD COLUMN IF NOT EXISTS pick_chance REAL");
      // CFP bracket challenge: one bracket per owner per season, eleven seeds
      // in slot order (see _cfp_bracket.js). Scores are never stored; they are
      // worked out from published results on every read.
      await db.query(`CREATE TABLE IF NOT EXISTS usage_meter(
        month CHAR(7) PRIMARY KEY,
        awake_ms BIGINT NOT NULL DEFAULT 0,
        last_at BIGINT NOT NULL
      )`);
      // Visits a day, as totals only (_visits.js).
      await db.query(`CREATE TABLE IF NOT EXISTS site_visits(
        day CHAR(10) PRIMARY KEY,
        first_time INTEGER NOT NULL DEFAULT 0,
        came_back INTEGER NOT NULL DEFAULT 0
      )`);
      await db.query(`CREATE TABLE IF NOT EXISTS cfp_brackets(
        device_id VARCHAR(64) NOT NULL,
        season INT NOT NULL,
        handle VARCHAR(64) NOT NULL,
        picks VARCHAR(40) NOT NULL,
        tiebreak INT NOT NULL,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL,
        PRIMARY KEY(device_id, season)
      )`);
      await db.query(`CREATE TABLE IF NOT EXISTS accounts(
        owner_key VARCHAR(64) PRIMARY KEY,
        handle VARCHAR(64) NOT NULL UNIQUE,
        reshuffled BOOLEAN NOT NULL DEFAULT FALSE,
        created_at BIGINT NOT NULL,
        last_seen_at BIGINT NOT NULL
      )`);
      // No email, no name, no avatar: the provider's opaque subject id is all
      // that is needed to recognise a returning user, so it is all we keep.
      await db.query(`CREATE TABLE IF NOT EXISTS account_identities(
        provider VARCHAR(16) NOT NULL,
        subject VARCHAR(128) NOT NULL,
        owner_key VARCHAR(64) NOT NULL REFERENCES accounts(owner_key) ON DELETE CASCADE,
        created_at BIGINT NOT NULL,
        PRIMARY KEY(provider, subject)
      )`);
      await db.query(`CREATE TABLE IF NOT EXISTS sessions(
        token_hash CHAR(64) PRIMARY KEY,
        owner_key VARCHAR(64) NOT NULL REFERENCES accounts(owner_key) ON DELETE CASCADE,
        created_at BIGINT NOT NULL,
        expires_at BIGINT NOT NULL
      )`);
      await db.query(`CREATE TABLE IF NOT EXISTS oauth_states(
        state_hash CHAR(64) PRIMARY KEY,
        provider VARCHAR(16) NOT NULL,
        return_origin VARCHAR(200) NOT NULL,
        device_id VARCHAR(64),
        expires_at BIGINT NOT NULL
      )`);
      // Sign-in is bound to the browser that started it (see startOauth).
      await db.query("ALTER TABLE oauth_states ADD COLUMN IF NOT EXISTS challenge CHAR(64)");
      // The browser never receives its session token over a redirect URL --
      // it receives a single-use code it trades for one, so the durable
      // credential never lands in history, logs or a Referer header.
      await db.query(`CREATE TABLE IF NOT EXISTS signin_codes(
        code_hash CHAR(64) PRIMARY KEY,
        owner_key VARCHAR(64) NOT NULL REFERENCES accounts(owner_key) ON DELETE CASCADE,
        device_id VARCHAR(64),
        expires_at BIGINT NOT NULL
      )`);
      await db.query("ALTER TABLE signin_codes ADD COLUMN IF NOT EXISTS challenge CHAR(64)");
      // One recovery code per player; making a new one replaces the old.
      await db.query(`CREATE TABLE IF NOT EXISTS recovery_codes(
        owner_id VARCHAR(64) PRIMARY KEY,
        code_hash CHAR(64) NOT NULL UNIQUE,
        created_at BIGINT NOT NULL
      )`);
      // Player profiles (Build 1211N): see _profiles.js.
      await ensureProfileSchema(db);
      // Talk (Build 1217Q): see _debates.js.
      await ensureDebateSchema(db);
      // Workshop ideas and votes (Build 1232H): see _ideas.js.
      await ensureIdeasSchema(db);
      // The Lounge (Build 1222A): columns on the profile row, see _lounge.js.
      await ensureLoungeSchema(db);
      await ensureChatSchema(db);
      await ensurePlaySchema(db);
    })().catch(error => { schemaPromise = null; throw error; });
  }
  return schemaPromise;
}

const sha256 = value => crypto.createHash("sha256").update(value).digest("hex");
const randomToken = () => crypto.randomBytes(32).toString("base64url");

function drawHandle() {
  const name = HANDLE_POOL[crypto.randomInt(HANDLE_POOL.length)];
  return `${name} #${1 + crypto.randomInt(99)}`;
}

export async function findOrCreateAccount(db, provider, subject) {
  const now = Date.now();
  const existing = await db.query(
    `SELECT a.* FROM accounts a JOIN account_identities i ON i.owner_key=a.owner_key
     WHERE i.provider=$1 AND i.subject=$2`,
    [provider, subject]
  );
  if (existing.rows[0]) {
    await db.query("UPDATE accounts SET last_seen_at=$1 WHERE owner_key=$2", [now, existing.rows[0].owner_key]);
    return existing.rows[0];
  }
  const ownerKey = `acct-${crypto.randomBytes(12).toString("hex")}`;
  let account = null;
  for (let attempt = 0; attempt < 12 && !account; attempt += 1) {
    const inserted = await db.query(
      `INSERT INTO accounts(owner_key,handle,created_at,last_seen_at) VALUES($1,$2,$3,$3)
       ON CONFLICT(handle) DO NOTHING RETURNING *`,
      [ownerKey, drawHandle(), now]
    );
    account = inserted.rows[0] || null;
  }
  if (!account) return null;
  // Two tabs finishing sign-in at once: whoever loses the identity race keeps
  // the account that actually owns the identity row.
  const claimed = await db.query(
    `INSERT INTO account_identities(provider,subject,owner_key,created_at) VALUES($1,$2,$3,$4)
     ON CONFLICT(provider,subject) DO NOTHING RETURNING owner_key`,
    [provider, subject, account.owner_key, now]
  );
  if (!claimed.rows[0]) {
    await db.query("DELETE FROM accounts WHERE owner_key=$1", [account.owner_key]);
    const winner = await db.query(
      `SELECT a.* FROM accounts a JOIN account_identities i ON i.owner_key=a.owner_key
       WHERE i.provider=$1 AND i.subject=$2`,
      [provider, subject]
    );
    return winner.rows[0] || null;
  }
  return account;
}

export async function issueSigninCode(db, ownerKey, deviceId, challenge) {
  const code = randomToken();
  await db.query("DELETE FROM signin_codes WHERE expires_at < $1", [Date.now()]);
  await db.query(
    "INSERT INTO signin_codes(code_hash,owner_key,device_id,expires_at,challenge) VALUES($1,$2,$3,$4,$5)",
    [sha256(code), ownerKey, DEVICE_RE.test(String(deviceId || "")) ? deviceId : null, Date.now() + SIGNIN_CODE_TTL_MS, challenge]
  );
  return code;
}

// A sign-in code alone is not enough: it must come with the verifier whose
// hash the browser registered when it started sign-in. Without this, someone
// could finish a sign-in with their own Google account and send the callback
// link to a victim, signing the victim into the attacker's account (login
// CSRF). The code is spent either way, so a wrong verifier cannot be retried.
export async function redeemSigninCode(db, code, verifier) {
  const row = await db.query(
    "DELETE FROM signin_codes WHERE code_hash=$1 AND expires_at > $2 RETURNING owner_key,device_id,challenge",
    [sha256(String(code || "")), Date.now()]
  );
  const found = row.rows[0];
  if (!found || !verifierMatches(found.challenge, verifier)) return null;
  return found;
}

export { CHALLENGE_RE };

export async function createSession(db, ownerKey) {
  const token = randomToken();
  const now = Date.now();
  await db.query("DELETE FROM sessions WHERE expires_at < $1", [now]);
  await db.query(
    "INSERT INTO sessions(token_hash,owner_key,created_at,expires_at) VALUES($1,$2,$3,$4)",
    [sha256(token), ownerKey, now, now + SESSION_TTL_MS]
  );
  return token;
}

export async function accountForToken(db, token) {
  const value = String(token || "");
  if (!TOKEN_RE.test(value)) return null;
  const row = await db.query(
    `SELECT a.* FROM sessions s JOIN accounts a ON a.owner_key=s.owner_key
     WHERE s.token_hash=$1 AND s.expires_at > $2`,
    [sha256(value), Date.now()]
  );
  if (row.rows[0]) {
    await db.query("UPDATE accounts SET last_seen_at=$1 WHERE owner_key=$2", [Date.now(), row.rows[0].owner_key]);
  }
  return row.rows[0] || null;
}

export async function destroySession(db, token) {
  const value = String(token || "");
  if (!TOKEN_RE.test(value)) return;
  await db.query("DELETE FROM sessions WHERE token_hash=$1", [sha256(value)]);
}

// Erasure has to be actual erasure, so this removes the picks too rather than
// orphaning them under an owner key nobody can sign into. It runs in one
// transaction: a half-deleted account -- rows gone, identity left behind --
// would let the same provider login return to a hollow account and would be a
// worse outcome than either finishing or not starting.
//
// The graded picks are the account's own contribution, so they leave with it.
// The leaderboard recomputes from the surviving rows, and the person is gone
// from it by the next read.
export async function deleteAccount(db, ownerKey) {
  if (!OWNER_RE.test(String(ownerKey || ""))) return false;
  try {
    await db.query("BEGIN");
    await db.query("DELETE FROM verified_picks WHERE device_id=$1", [ownerKey]);
    await db.query("DELETE FROM cfp_brackets WHERE device_id=$1", [ownerKey]);
    await eraseDebateOwner(db, ownerKey);
    await eraseIdeasOwner(db, ownerKey);
    await eraseChatOwner(db, ownerKey);
    await erasePlayOwner(db, ownerKey);
    await db.query(
      "DELETE FROM profile_badges WHERE public_id IN (SELECT public_id FROM profiles WHERE owner_id=$1)",
      [ownerKey]
    );
    await db.query("DELETE FROM profiles WHERE owner_id=$1", [ownerKey]);
    await db.query("DELETE FROM recovery_codes WHERE owner_id=$1", [ownerKey]);
    await db.query("DELETE FROM sessions WHERE owner_key=$1", [ownerKey]);
    await db.query("DELETE FROM signin_codes WHERE owner_key=$1", [ownerKey]);
    await db.query("DELETE FROM account_identities WHERE owner_key=$1", [ownerKey]);
    const removed = await db.query("DELETE FROM accounts WHERE owner_key=$1 RETURNING owner_key", [ownerKey]);
    await db.query("COMMIT");
    return !!removed.rows[0];
  } catch (error) {
    try { await db.query("ROLLBACK"); } catch (_) {}
    throw error;
  }
}

// Keeping an identity forever because nobody came back is a retention policy by
// neglect. `last_seen_at` is refreshed on every authenticated request, so
// dormancy here means the account genuinely went unused for the full window,
// not merely that its owner was quiet this month.
//
// There is no scheduler in front of this function, so it is called from ordinary
// traffic and gated on a once-a-day rate-limit bucket: the first request after
// midnight pays for the sweep and every other request skips it.
export const RETENTION_MS = 540 * 86400000; // 18 months
export async function purgeDormantAccounts(db) {
  await sweepChat(db);
  await sweepPlay(db);
  const cutoff = Date.now() - RETENTION_MS;
  // The longest window is a day, so a counter untouched for two is spent.
  await db.query("DELETE FROM rate_limits WHERE bucket_start < $1", [Date.now() - 2 * 86400000]);
  const dormant = await db.query(
    // Capped so one unlucky request never pays for a huge sweep; a backlog
    // simply drains over the following days.
    "SELECT owner_key FROM accounts WHERE last_seen_at < $1 LIMIT 50",
    [cutoff]
  );
  let purged = 0;
  for (const row of dormant.rows) {
    if (await deleteAccount(db, row.owner_key)) purged += 1;
  }
  // Guest rows have no account to age out, so they are swept on the same clock.
  await db.query(
    "DELETE FROM verified_picks WHERE device_id LIKE 'mdx-%' AND created_at < $1",
    [cutoff]
  );
  await db.query(
    "DELETE FROM cfp_brackets WHERE device_id LIKE 'mdx-%' AND updated_at < $1",
    [cutoff]
  );
  await db.query(
    "DELETE FROM profiles WHERE owner_id LIKE 'mdx-%' AND last_seen_at < $1",
    [cutoff]
  );
  // A dormant guest's debate rows go with their profile, as an account's do.
  for (const row of (await db.query(
    `SELECT DISTINCT owner_id FROM (
       SELECT owner_id FROM workshop_votes UNION SELECT owner_id FROM workshop_ideas
       UNION SELECT owner_id FROM debate_takes UNION SELECT owner_id FROM debate_stances
       UNION SELECT owner_id FROM debate_marks UNION SELECT owner_id FROM debate_saves) d
     WHERE owner_id LIKE 'mdx-%' AND NOT EXISTS (SELECT 1 FROM profiles p WHERE p.owner_id = d.owner_id)
     LIMIT 200`)).rows) {
    await eraseDebateOwner(db, row.owner_id);
    await eraseIdeasOwner(db, row.owner_id);
  }
  // Badges go with their profile, however it went (this sweep, a deleted
  // account, a guest profile dropped at sign-in).
  await db.query(
    `DELETE FROM profile_badges b
     WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.public_id = b.public_id)`
  );
  // A guest's code goes with its profile: it would lead to nothing.
  await db.query(
    `DELETE FROM recovery_codes r WHERE r.owner_id LIKE 'mdx-%'
     AND NOT EXISTS (SELECT 1 FROM profiles p WHERE p.owner_id = r.owner_id)`
  );
  return purged;
}

// One-way and one-shot: rows already owned by an account are never re-assigned,
// so a guessed device id cannot lift someone else's graded history.
export async function claimDevicePicks(db, ownerKey, deviceId, handle) {
  if (!OWNER_RE.test(String(ownerKey || "")) || !DEVICE_RE.test(String(deviceId || ""))) return 0;
  return inTransaction(db, async () => {
    await settleProfiles(db, ownerKey, deviceId);
    return moveOwnerRows(db, ownerKey, deviceId, handle);
  });
}

// All of a sign-in's moves land or none do: a failure half way would leave
// picks under one owner and the profile dropped under the other.
async function inTransaction(db, work) {
  await db.query("BEGIN");
  try {
    const out = await work();
    await db.query("COMMIT");
    return out;
  } catch (error) {
    try { await db.query("ROLLBACK"); } catch (_) {}
    throw error;
  }
}

// Whether a profile was ever made someone's own. Every visitor gets a row, so
// having one means nothing by itself.
export function profileIsOwn(p) {
  return !!(p && (p.display_name || p.bio || p.card_line || p.favorite_team || p.has_picture
    || p.rival_team || p.top_teams || p.home_country || p.fan_since || p.memories || p.potw || p.lounge_look
    || (p.avatar || "mono-lime") !== "mono-lime" || (p.frame || "none") !== "none" || (p.backdrop || "terminal") !== "terminal"));
}
// The guest's profile takes the account's place only when the account's was
// never touched (someone signed in on their phone first, then on the computer
// that holds their real profile), or when it carries a role.
export function guestProfileWins(account, guest) {
  if (!account || !guest) return false;
  const role = p => !!roleFor(String(p.public_id || "").trim());
  if (role(account) !== role(guest)) return role(guest);
  if (profileIsOwn(account) !== profileIsOwn(guest)) return profileIsOwn(guest);
  return !profileIsOwn(account) && Number(guest.badges || 0) > Number(account.badges || 0);
}
// Two profiles meeting at a sign-in (Build 1223O): the losing one's trophies
// and any block join the one that stays. moveOwnerRows then drops the guest's
// or, once the account's is out of the way, moves it across.
async function settleProfiles(db, ownerKey, deviceId) {
  const rows = (await db.query(
    `SELECT p.*, (EXISTS(SELECT 1 FROM profile_pictures x WHERE x.public_id=p.public_id)
         OR EXISTS(SELECT 1 FROM profile_photos y WHERE y.public_id=p.public_id)) AS has_picture,
       (SELECT COUNT(*)::int FROM profile_badges b WHERE b.public_id=p.public_id) AS badges
     FROM profiles p WHERE p.owner_id=$1 OR p.owner_id=$2`, [ownerKey, deviceId])).rows;
  const account = rows.find(r => r.owner_id === ownerKey), guest = rows.find(r => r.owner_id === deviceId);
  if (!account || !guest) return;
  const guestWins = guestProfileWins(account, guest);
  const [keep, drop] = guestWins ? [guest, account] : [account, guest];
  await db.query(
    `INSERT INTO profile_badges(public_id,badge,earned_at)
     SELECT $1, badge, earned_at FROM profile_badges WHERE public_id=$2 ON CONFLICT DO NOTHING`,
    [keep.public_id, drop.public_id]);
  await db.query(
    "UPDATE profiles SET debate_blocked=(debate_blocked OR $2::boolean), picture_blocked=(picture_blocked OR $3::boolean) WHERE public_id=$1",
    [keep.public_id, !!drop.debate_blocked, !!drop.picture_blocked]);
  if (guestWins) {
    await db.query("DELETE FROM profile_badges WHERE public_id=$1", [account.public_id]);
    await db.query("DELETE FROM profiles WHERE owner_id=$1", [ownerKey]);
  }
}

// A browser restored with a guest's recovery code folds whatever it played
// under its own device id into the restored one; the restored record wins
// wherever both picked the same game.
export async function mergeGuestDevice(db, targetDevice, fromDevice, handle) {
  if (!DEVICE_RE.test(String(targetDevice || "")) || !DEVICE_RE.test(String(fromDevice || ""))) return 0;
  if (targetDevice === fromDevice) return 0;
  return inTransaction(db, () => moveOwnerRows(db, targetDevice, fromDevice, handle));
}

async function moveOwnerRows(db, ownerKey, deviceId, handle) {
  const moved = await db.query(
    `UPDATE verified_picks v SET device_id=$1, handle=$2
     WHERE v.device_id=$3 AND NOT EXISTS (
       SELECT 1 FROM verified_picks o
       WHERE o.device_id=$1 AND o.comp=v.comp AND o.match_id=v.match_id)`,
    [ownerKey, handle, deviceId]
  );
  // Anything left collided with a pick the account already made for that
  // fixture; the account's own pick wins.
  await db.query("DELETE FROM verified_picks WHERE device_id=$1", [deviceId]);
  // A guest bracket follows the same rule: moved only where the account has
  // none for that season.
  await db.query(
    `UPDATE cfp_brackets b SET device_id=$1, handle=$2
     WHERE b.device_id=$3 AND NOT EXISTS (
       SELECT 1 FROM cfp_brackets o WHERE o.device_id=$1 AND o.season=b.season)`,
    [ownerKey, handle, deviceId]
  );
  await db.query("DELETE FROM cfp_brackets WHERE device_id=$1", [deviceId]);
  // Debates follow too; where both took a stance, the account's own wins.
  await moveDebateOwner(db, ownerKey, deviceId);
  await moveIdeasOwner(db, ownerKey, deviceId);
  await moveChatOwner(db, ownerKey, deviceId);
  await movePlayOwner(db, ownerKey, deviceId);
  // The guest's profile (name, look, showcases) comes too, unless the account
  // already has one of its own; its public link stays the same.
  await db.query(
    `UPDATE profiles p SET owner_id=$1, handle=$2
     WHERE p.owner_id=$3 AND NOT EXISTS (SELECT 1 FROM profiles o WHERE o.owner_id=$1)`,
    [ownerKey, handle, deviceId]
  );
  // A guest profile that did not move is dropped, and its badges with it.
  await db.query(
    "DELETE FROM profile_badges WHERE public_id IN (SELECT public_id FROM profiles WHERE owner_id=$1)",
    [deviceId]
  );
  await db.query("DELETE FROM profiles WHERE owner_id=$1", [deviceId]);
  // So does its recovery code, so the code still leads to this record.
  await db.query(
    `UPDATE recovery_codes r SET owner_id=$1
     WHERE r.owner_id=$2 AND NOT EXISTS (SELECT 1 FROM recovery_codes o WHERE o.owner_id=$1)`,
    [ownerKey, deviceId]
  );
  await db.query("DELETE FROM recovery_codes WHERE owner_id=$1", [deviceId]);
  return moved.rowCount || 0;
}

export async function setRecoveryCode(db, ownerId) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const code = newRecoveryCode();
    try {
      await db.query(
        `INSERT INTO recovery_codes(owner_id,code_hash,created_at) VALUES($1,$2,$3)
         ON CONFLICT(owner_id) DO UPDATE SET code_hash=EXCLUDED.code_hash, created_at=EXCLUDED.created_at`,
        [ownerId, recoveryHash(normalizeRecoveryCode(code)), Date.now()]
      );
      return code;
    } catch (error) {
      if (error?.code !== "23505" || attempt === 2) throw error;
    }
  }
  return null;
}

export async function recoveryOwner(db, raw) {
  const normalized = normalizeRecoveryCode(raw);
  if (!normalized) return null;
  const row = await db.query("SELECT owner_id FROM recovery_codes WHERE code_hash=$1", [recoveryHash(normalized)]);
  return row.rows[0]?.owner_id || null;
}

export async function recoveryMadeAt(db, ownerId) {
  const row = await db.query("SELECT created_at FROM recovery_codes WHERE owner_id=$1", [ownerId]);
  return row.rows[0] ? Number(row.rows[0].created_at) : null;
}

export async function reshuffleAccountHandle(db, ownerKey) {
  const current = await db.query("SELECT handle,reshuffled FROM accounts WHERE owner_key=$1", [ownerKey]);
  // Re-rolls are unlimited (Build 1205M): every name comes from the curated
  // pool, so another draw carries no moderation risk.
  if (!current.rows[0]) return null;
  const base = String(current.rows[0].handle).replace(/\s#\d+$/, "");
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = drawHandle();
    if (candidate.replace(/\s#\d+$/, "") === base) continue;
    const updated = await db.query(
      `UPDATE accounts SET handle=$1, reshuffled=TRUE WHERE owner_key=$2
       AND NOT EXISTS (SELECT 1 FROM accounts WHERE handle=$1) RETURNING handle`,
      [candidate, ownerKey]
    );
    if (updated.rows[0]) return updated.rows[0].handle;
  }
  return null;
}

// `challenge` is sha256 of a verifier the browser keeps to itself; it rides
// with the state to the sign-in code, and only the browser holding the
// verifier can trade that code for a session (see redeemSigninCode).
export async function startOauth(db, provider, returnOrigin, deviceId, challenge) {
  const state = randomToken();
  await db.query("DELETE FROM oauth_states WHERE expires_at < $1", [Date.now()]);
  await db.query(
    "INSERT INTO oauth_states(state_hash,provider,return_origin,device_id,expires_at,challenge) VALUES($1,$2,$3,$4,$5,$6)",
    [sha256(state), provider, returnOrigin, DEVICE_RE.test(String(deviceId || "")) ? deviceId : null, Date.now() + OAUTH_STATE_TTL_MS, challenge]
  );
  return state;
}

export async function consumeOauthState(db, state) {
  const row = await db.query(
    "DELETE FROM oauth_states WHERE state_hash=$1 AND expires_at > $2 RETURNING provider,return_origin,device_id,challenge",
    [sha256(String(state || "")), Date.now()]
  );
  return row.rows[0] || null;
}

// The id_token arrives straight from Google's token endpoint over TLS, so its
// payload is trusted without a separate signature check (it was never handled
// by the browser). GitHub has no id_token, so its subject comes from the API.
export async function exchangeCodeForSubject(providerName, code) {
  const provider = PROVIDERS[providerName];
  if (!provider) return null;
  const response = await fetch(provider.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({
      client_id: process.env[provider.idEnv] || "",
      client_secret: process.env[provider.secretEnv] || "",
      code: String(code || ""),
      redirect_uri: redirectUri(),
      grant_type: "authorization_code",
    }),
  });
  if (!response.ok) return null;
  const payload = await response.json().catch(() => null);
  if (!payload || payload.error) return null;
  if (providerName === "google") {
    const segments = String(payload.id_token || "").split(".");
    if (segments.length !== 3) return null;
    try {
      const claims = JSON.parse(Buffer.from(segments[1], "base64url").toString("utf8"));
      return claims.sub ? String(claims.sub).slice(0, 128) : null;
    } catch (_) { return null; }
  }
  const accessToken = String(payload.access_token || "");
  if (!accessToken) return null;
  const user = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "matchday-accounts",
    },
  });
  if (!user.ok) return null;
  const profile = await user.json().catch(() => null);
  return profile?.id ? String(profile.id).slice(0, 128) : null;
}
