// Player profiles (Build 1211N): a page per player in the spirit of a game
// client's profile -- a chosen name, avatar, frame and backdrop, a level that
// grows with play, earned badges and a few showcases the owner arranges.
//
// What a player can type is exactly one thing, the name, and it passes the
// safeguard in _names.js. Everything else is picked from the lists below, so
// no other free text and no upload ever reaches another visitor's screen.
// The lists are kept in step with app-profile.js (tests/test_profiles.py).
//
// A profile belongs to whoever owns the pick rows: an anonymous device id or,
// once signed in, the account's owner key -- the same rule as verified_picks.
// It is reached publicly only by `public_id`, a random slug: the owner id is a
// credential (anyone holding a device id can pick as that guest), so it never
// leaves the server.

import crypto from "node:crypto";
import { checkName, nameKey, isOffensive, NAME_MAX } from "./_names.js";

export const AVATARS = [
  "mono-lime", "mono-sky", "mono-coral", "mono-violet", "mono-gold", "mono-mint",
  "team",
  "icon-football", "icon-basketball", "icon-trophy", "icon-flame", "icon-crown",
  "icon-star", "icon-whistle", "icon-megaphone", "icon-chart",
];
export const FRAMES = ["none", "lime", "gold", "ice", "ember", "neon", "pixel"];
// The neon frame glows in a colour the player picks; lime is plain "neon".
// Stored in the frame column as "neon-<colour>" (fits its 16 characters).
export const NEON_COLORS = ["sky", "coral", "violet", "gold", "mint", "rainbow"];
const ALL_FRAMES = [...FRAMES, ...NEON_COLORS.map(c => `neon-${c}`)];
export const BACKDROPS = ["terminal", "night", "dusk", "gridiron", "hardwood", "frost"];
export const TAGLINES = [
  "none", "chalk", "upsets", "vibes", "fade", "ride", "bracket", "hoops", "saturday",
  "numbers", "homer", "lurker", "rookie", "closer",
];
export const SHOWCASES = ["record", "form", "badges", "bracket", "team"];
export const DEFAULT_SHOWCASES = ["record", "form", "badges"];
export const PUBLIC_ID_RE = /^[A-Za-z0-9_-]{10}$/;
const TEAM_RE = /^[A-Za-z0-9 .&'()-]{2,60}$/;
// Profiles made before the 2027 season starts carry a founder badge.
const FOUNDER_BEFORE = Date.parse("2027-01-01T00:00:00Z");

export async function ensureProfileSchema(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS profiles(
    owner_id VARCHAR(64) PRIMARY KEY,
    public_id CHAR(10) NOT NULL UNIQUE,
    handle VARCHAR(64) NOT NULL,
    display_name VARCHAR(${NAME_MAX}),
    name_key VARCHAR(${NAME_MAX}),
    avatar VARCHAR(24) NOT NULL DEFAULT 'mono-lime',
    frame VARCHAR(16) NOT NULL DEFAULT 'none',
    backdrop VARCHAR(16) NOT NULL DEFAULT 'terminal',
    tagline VARCHAR(16) NOT NULL DEFAULT 'none',
    favorite_team VARCHAR(60),
    showcases VARCHAR(60) NOT NULL DEFAULT 'record,form,badges',
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL,
    last_seen_at BIGINT NOT NULL
  )`);
  // Earned badges (Build 1215D). A badge, once earned, is kept: the rules
  // that award them are going to change (Pick Six, the sport-specific Sharp),
  // and a player must not lose one they already hold. Keyed on the public id,
  // not the owner, because signing in or restoring a code moves the profile
  // row to a new owner and the public id is what survives the move. Holds
  // nothing private: a public id and badge ids, both already on the profile.
  await db.query(`CREATE TABLE IF NOT EXISTS profile_badges(
    public_id CHAR(10) NOT NULL,
    badge VARCHAR(24) NOT NULL,
    earned_at BIGINT NOT NULL,
    PRIMARY KEY(public_id, badge)
  )`);
  // Names are unique by their squashed key, so "Big Red" and "big_red" cannot
  // both exist. A race between two saves is settled by this index.
  await db.query("CREATE UNIQUE INDEX IF NOT EXISTS profiles_name_key_idx ON profiles(name_key) WHERE name_key IS NOT NULL");
  // Players from before profiles existed get one now, rather than only when
  // they next pick: otherwise the Community list starts empty and their
  // leaderboard names lead nowhere. "Member since" is their first pick. A
  // public_id clash skips that player until the next cold start, and a
  // failure here never blocks the API.
  try {
    await db.query(
      `INSERT INTO profiles(owner_id,public_id,handle,created_at,updated_at,last_seen_at)
       SELECT x.device_id, substr(md5(random()::text || x.device_id), 1, 10),
              (array_agg(x.handle ORDER BY x.created_at DESC))[1],
              MIN(x.created_at), MAX(x.created_at), MAX(x.created_at)
       FROM (SELECT device_id, handle, created_at FROM verified_picks
             UNION ALL SELECT device_id, handle, created_at FROM cfp_brackets) x
       WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.owner_id = x.device_id)
       GROUP BY x.device_id
       ON CONFLICT DO NOTHING`
    );
  } catch (error) {
    console.error("profile backfill skipped", error?.code || error);
  }
}

const newPublicId = () => crypto.randomBytes(8).toString("base64url").slice(0, 10);

// Creates the row on first contact and keeps its pool handle current. Called
// from every request that already resolved an owner, so every player on the
// board has a profile page without having to make one.
export async function ensureProfile(db, ownerId, handle) {
  const now = Date.now();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const row = await db.query(
        `INSERT INTO profiles(owner_id,public_id,handle,created_at,updated_at,last_seen_at)
         VALUES($1,$2,$3,$4,$4,$4)
         ON CONFLICT(owner_id) DO UPDATE SET handle=EXCLUDED.handle, last_seen_at=EXCLUDED.last_seen_at
         RETURNING *`,
        [ownerId, newPublicId(), String(handle || "").slice(0, 64), now]
      );
      return row.rows[0];
    } catch (error) {
      // Only a public_id collision is worth another draw.
      if (error?.code !== "23505" || attempt === 2) throw error;
    }
  }
  return null;
}

// What every surface shows for a player: their chosen name, else the pool
// handle (already passed through collegeHandle by the caller).
export function shownName(profile, fallbackHandle) {
  return profile?.display_name || fallbackHandle || "";
}

function pickFrom(list, value, fallback) {
  const v = String(value ?? "");
  return list.includes(v) ? v : fallback;
}

export function isAcceptableTeam(raw) {
  const team = String(raw ?? "").replace(/\s+/g, " ").trim();
  if (!team) return { ok: true, team: null };
  if (!TEAM_RE.test(team)) return { ok: false };
  // A team name is chosen from a list in the page, but the server only sees a
  // string, so it gets the same word check as a name.
  if (isOffensive(team)) return { ok: false };
  return { ok: true, team };
}

export function parseShowcases(raw) {
  const list = Array.isArray(raw) ? raw : String(raw ?? "").split(",");
  const out = [];
  for (const item of list) {
    const v = String(item);
    if (SHOWCASES.includes(v) && !out.includes(v)) out.push(v);
    if (out.length === 3) break;
  }
  return out;
}

// Validates a save. Returns { ok, fields } or { ok: false, error, field }.
export function parseProfileEdit(body) {
  const fields = {
    avatar: pickFrom(AVATARS, body?.avatar, "mono-lime"),
    frame: pickFrom(ALL_FRAMES, body?.frame, "none"),
    backdrop: pickFrom(BACKDROPS, body?.backdrop, "terminal"),
    tagline: pickFrom(TAGLINES, body?.tagline, "none"),
    showcases: parseShowcases(body?.showcases),
  };
  const team = isAcceptableTeam(body?.team);
  if (!team.ok) return { ok: false, field: "team", error: "Pick a team from the list." };
  fields.favorite_team = team.team;
  const rawName = String(body?.name ?? "").trim();
  if (rawName) {
    const check = checkName(rawName);
    if (!check.ok) return { ok: false, field: "name", error: check.reason };
    fields.display_name = check.name;
    fields.name_key = nameKey(check.name);
  } else {
    fields.display_name = null;
    fields.name_key = null;
  }
  return { ok: true, fields };
}

// Saves an edit. A name change is rate-limited by the caller.
export async function saveProfile(db, ownerId, fields) {
  if (fields.name_key) {
    const taken = await db.query(
      "SELECT 1 FROM profiles WHERE name_key=$1 AND owner_id<>$2",
      [fields.name_key, ownerId]
    );
    if (taken.rows[0]) return { ok: false, field: "name", error: "That name is taken. Try another." };
  }
  try {
    const row = await db.query(
      `UPDATE profiles SET display_name=$2, name_key=$3, avatar=$4, frame=$5, backdrop=$6,
         tagline=$7, favorite_team=$8, showcases=$9, updated_at=$10
       WHERE owner_id=$1 RETURNING *`,
      [ownerId, fields.display_name, fields.name_key, fields.avatar, fields.frame, fields.backdrop,
        fields.tagline, fields.favorite_team, fields.showcases.join(","), Date.now()]
    );
    return row.rows[0] ? { ok: true, profile: row.rows[0] } : { ok: false, error: "Profile not found." };
  } catch (error) {
    if (error?.code === "23505") return { ok: false, field: "name", error: "That name is taken. Try another." };
    throw error;
  }
}

// ---- Level, XP and badges --------------------------------------------------
// XP rewards playing (10 a pick) and being right (20 more a correct one).
// Levels are triangular: level L needs 100*L(L+1)/2,
// so each level asks 100 XP more than the one before -- quick early levels,
// a long road to the high ones.
export function levelFor(xp) {
  const level = Math.floor((Math.sqrt(1 + (8 * Math.max(0, xp)) / 100) - 1) / 2);
  const floor = (100 * level * (level + 1)) / 2;
  const next = (100 * (level + 1) * (level + 2)) / 2;
  return { level, xp, floor, next };
}

export function longestRun(hitsInOrder) {
  let best = 0, run = 0;
  for (const hit of hitsInOrder) { run = hit ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}

export function badgesFor(stats) {
  const graded = stats.graded || 0;
  const list = [
    ["rookie", stats.picks > 0],
    ["ten", graded >= 10],
    ["fifty", graded >= 50],
    ["century", graded >= 100],
    ["two-sport", (stats.bySport?.ncaaf?.graded || 0) > 0 && (stats.bySport?.ncaam?.graded || 0) > 0],
    ["hot-hand", stats.bestRun >= 5],
    ["sharp", graded >= 20 && stats.hits / graded >= 0.6],
    ["bracket", !!stats.bracket],
    ["founder", Number(stats.createdAt) > 0 && Number(stats.createdAt) < FOUNDER_BEFORE],
    ["verified", !!stats.verified],
  ];
  return list.filter(([, earned]) => earned).map(([id]) => id);
}

// Every badge id the server can award, in the order the badge case lists
// them. A stored id that is no longer here is never shown.
export const BADGE_IDS = badgesFor({
  picks: 1, graded: 100, hits: 100, bestRun: 100, bracket: true, verified: true, createdAt: 1,
  bySport: { ncaaf: { graded: 1 }, ncaam: { graded: 1 } },
});

// Orders earned badges oldest first, so the last one is the latest earned;
// badges earned together keep the badge-case order.
export function orderBadges(rows) {
  const rank = id => BADGE_IDS.indexOf(id);
  return rows
    .filter(row => rank(row.badge) >= 0)
    .sort((a, b) => (Number(a.earned_at) - Number(b.earned_at)) || (rank(a.badge) - rank(b.badge)))
    .map(row => row.badge)
    .filter((id, i, all) => all.indexOf(id) === i);
}

// Records what the rules award today and returns everything ever earned:
// stored badges are never dropped. The store must never break a profile, so
// any failure falls back to today's computed list.
export async function keepBadges(db, publicId, computed) {
  if (!PUBLIC_ID_RE.test(String(publicId || ""))) return computed;
  try {
    if (computed.length) {
      await db.query(
        `INSERT INTO profile_badges(public_id,badge,earned_at)
         SELECT $1, b, $3 FROM unnest($2::text[]) AS b
         ON CONFLICT DO NOTHING`,
        [publicId, computed, Date.now()]
      );
    }
    const stored = await db.query(
      "SELECT badge, earned_at FROM profile_badges WHERE public_id=$1",
      [publicId]
    );
    const kept = orderBadges(stored.rows);
    return kept.concat(computed.filter(id => !kept.includes(id)));
  } catch (error) {
    console.error("badge store skipped", error?.code || error);
    return computed;
  }
}

// Stores badges for profiles that have never been viewed since the store
// began, a few at a time, so every held badge is on record before the rules
// change. Only profiles that certainly earn one are picked (every profile
// made before 2027 is a founding fan; anyone with a pick or bracket has the
// first-pick or bracket badge), so a profile with nothing to store is never
// fetched again and again.
export async function storeMissingBadges(db, cfp, limit = 25) {
  const rows = await db.query(
    `SELECT p.* FROM profiles p
     WHERE NOT EXISTS (SELECT 1 FROM profile_badges b WHERE b.public_id = p.public_id)
       AND (p.created_at < $1
            OR p.owner_id LIKE 'acct-%'
            OR EXISTS (SELECT 1 FROM verified_picks v WHERE v.device_id = p.owner_id)
            OR EXISTS (SELECT 1 FROM cfp_brackets c WHERE c.device_id = p.owner_id))
     ORDER BY p.created_at ASC LIMIT $2`,
    [FOUNDER_BEFORE, limit]
  );
  for (const profile of rows.rows) await profileStats(db, profile, cfp);
  return rows.rows.length;
}

// Everything the page shows about one player, from server-held rows only.
export async function profileStats(db, profile, cfp) {
  const owner = profile.owner_id;
  const bySportRows = await db.query(
    `SELECT comp, COUNT(*)::int AS picks,
            COUNT(*) FILTER (WHERE result IS NOT NULL)::int AS graded,
            COUNT(*) FILTER (WHERE result=pick)::int AS hits,
            MAX(created_at) AS last_pick
     FROM verified_picks WHERE device_id=$1 AND comp IN ('ncaaf','ncaam') GROUP BY comp`,
    [owner]
  );
  const bySport = {};
  let picks = 0, graded = 0, hits = 0, lastPick = 0;
  for (const row of bySportRows.rows) {
    bySport[row.comp] = { picks: row.picks, graded: row.graded, hits: row.hits };
    picks += row.picks; graded += row.graded; hits += row.hits;
    lastPick = Math.max(lastPick, Number(row.last_pick) || 0);
  }
  const ordered = await db.query(
    `SELECT (result=pick) AS hit FROM verified_picks
     WHERE device_id=$1 AND result IS NOT NULL ORDER BY kickoff ASC, match_id ASC LIMIT 3000`,
    [owner]
  );
  const results = ordered.rows.map(row => !!row.hit);
  const bracketRow = cfp
    ? (await db.query("SELECT picks FROM cfp_brackets WHERE device_id=$1 AND season=$2", [owner, cfp.season])).rows[0]
    : null;
  // Before the lock only the fact of a bracket is public, as on the board, so
  // nobody can copy one from a profile.
  const bracket = bracketRow
    ? { season: cfp.season, locked: Date.now() >= cfp.lockAt, champion: Date.now() >= cfp.lockAt ? Number(bracketRow.picks.split(",")[10]) : null }
    : null;
  const verified = /^acct-/.test(owner);
  const stats = {
    picks, graded, hits, bySport, lastPick,
    form: results.slice(-10).reverse(),
    bestRun: longestRun(results),
    bracket, verified, createdAt: Number(profile.created_at),
  };
  stats.badges = await keepBadges(db, profile.public_id, badgesFor(stats));
  // Same formula as the Community list, which has no badges to hand.
  const xp = picks * 10 + hits * 20;
  stats.level = levelFor(xp);
  return stats;
}

// The public shape of a profile. Never includes owner_id.
// Site roles, assigned here and nowhere else: keyed by the server-drawn public
// id, so no player can claim one by name or by anything they send. The id
// survives a recovery-code restore and a later sign-in, which carry the
// profile row (and its public id) across. Owner, 2026-12-12: the founder is
// the site's owner, first player on the board.
export const ROLES = { "2ecb38c76b": "founder" };
export const roleFor = publicId => ROLES[String(publicId || "")] || null;

export function publicProfile(profile, handle, stats) {
  return {
    pid: profile.public_id,
    role: roleFor(profile.public_id),
    name: shownName(profile, handle),
    chosenName: !!profile.display_name,
    handle,
    avatar: profile.avatar,
    frame: profile.frame,
    backdrop: profile.backdrop,
    tagline: profile.tagline,
    team: profile.favorite_team || null,
    showcases: parseShowcases(profile.showcases),
    memberSince: Number(profile.created_at),
    lastSeen: Number(profile.last_seen_at),
    ...(stats ? { stats } : {}),
  };
}
