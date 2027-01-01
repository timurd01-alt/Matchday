// Player profiles (Build 1211N): a page per player in the spirit of a game
// client's profile -- a chosen name, avatar, frame and backdrop, a level that
// grows with play, earned badges and a few showcases the owner arranges.
//
// What a player can type is their name and a short description, both checked
// by _names.js. A picture they upload (Build 1216J) is shown to nobody else
// until the owner approves it. Everything else is picked from the lists below.
// The lists are kept in step with app-profile.js (tests/test_profiles.py).
//
// A profile belongs to whoever owns the pick rows: an anonymous device id or,
// once signed in, the account's owner key -- the same rule as verified_picks.
// It is reached publicly only by `public_id`, a random slug: the owner id is a
// credential (anyone holding a device id can pick as that guest), so it never
// leaves the server.

import crypto from "node:crypto";
import { checkName, nameKey, isOffensive, NAME_MAX, checkBio, BIO_MAX, checkCardLine, CARD_LINE_MAX, CAPTION_MAX } from "./_names.js";
import { debateRecordFor, talkFacts } from "./_debates.js";
import { TROPHY_IDS as BADGE_IDS, trophiesFor } from "./_trophies.js";

export { BADGE_IDS };

export const AVATARS = [
  "mono-lime", "mono-sky", "mono-coral", "mono-violet", "mono-gold", "mono-mint",
  "team",
  "icon-football", "icon-basketball", "icon-trophy", "icon-flame", "icon-crown",
  "icon-star", "icon-whistle", "icon-megaphone", "icon-chart",
  // More ready-made pictures, all free (owner, 2026-12-30).
  "mono-red", "mono-orange", "mono-blue", "mono-pink", "mono-green", "mono-white",
  "pic-blackout", "pic-streetball", "pic-yardline", "pic-midfield", "pic-laces", "pic-swish",
  "pic-gameclock", "pic-megaphone", "pic-referee", "pic-cooler", "pic-roundball",
  // Retired 2027-01-01: not offered any more, but fans who wear one keep it.
  "pic-centercourt", "pic-uprights", "pic-floodlights", "pic-helmet", "pic-jersey", "pic-playcall",
  "photo",
];
export const FRAMES = ["none", "lime", "gold", "ice", "ember", "neon", "pixel",
  "silver", "bronze", "carbon", "ruby", "emerald", "holo",
  // Borders with a shape of their own (Build 1229V).
  "football", "basketball", "crest", "ticket", "goalposts", "backboard", "jumbotron", "stadium", "laurel", "ring",
  // Borders with a pattern of their own (owner, 2026-12-30).
  "corners", "stripes", "hashmarks", "pennants", "letterman", "marquee", "whistle", "checkers", "net", "rope", "steel"];
// Fans' own pictures and photos (owner, 2026-12-30: off). While `open` is false
// the server refuses every new one, the founder's too, and shows nobody one that
// is already stored; removing, reporting and reviewing still work, and nothing
// stored is deleted. To bring them back, set this and PROFILE_UPLOADS_OPEN in
// app-profile.js to true.
export const FAN_UPLOADS = { open: false };
export const UPLOADS_OFF = "Picture and photo uploads are off right now.";
// A stored picture's version when it may be shown, and the avatar to draw.
export const shownPicture = version => FAN_UPLOADS.open && version ? Number(version) : null;
export const shownAvatar = (avatar, picture) => avatar === "photo" && !picture ? "mono-lime" : avatar;
// Extras on the fan card (Build 1229V): a glow behind the picture and a style
// for the name. All of them are earned. Stored in one column as
// "aura|ink|spot"; the spot is what fills the big spot on the page.
export const AURAS = ["none", "team", "pulse", "stardust", "comet", "lightning", "fire",
  "sunburst", "halftone", "echo", "homeaway", "aurora", "pixels", "confetti"];
export const INKS = ["none", "stitched", "neon", "chrome", "ice", "fire", "foil"];
// The big spot (owner, 2026-12-25): empty is the pinned game, a badge id is
// that trophy. The longest set of three fits the column's 40 characters.
export const SPOTS = ["rivalry", "bracket", "teams", "photo"];
export function unpackExtras(text) {
  const [aura, ink, spot] = String(text || "").split("|");
  return { aura: pickFrom(AURAS, aura, "none"), ink: pickFrom(INKS, ink, "none"),
    spot: SPOTS.includes(spot) || BADGE_IDS.includes(spot) ? spot : "" };
}
export const packExtras = x => `${x.aura}|${x.ink}${x.spot ? `|${x.spot}` : ""}`;
// A page from before the big spot saves without it: the stored one stays.
export function keepSpot(extras, stored, sent) {
  return extras === undefined || sent ? extras : packExtras({ ...unpackExtras(extras), spot: unpackExtras(stored).spot });
}
// A trophy can stand there only once it is earned.
export function spotLocked(extras, stored, badges) {
  const spot = unpackExtras(extras).spot;
  return BADGE_IDS.includes(spot) && spot !== unpackExtras(stored).spot && !(badges || []).includes(spot)
    ? "Earn that trophy first." : null;
}
// The neon frame glows in a colour the player picks; lime is plain "neon".
// Stored in the frame column as "neon-<colour>" (fits its 16 characters).
export const NEON_COLORS = ["sky", "coral", "violet", "gold", "mint", "rainbow",
  "orange", "pink", "crimson", "teal", "white", "blue", "sunset", "flag"];
const ALL_FRAMES = [...FRAMES, ...NEON_COLORS.map(c => `neon-${c}`)];
// "team" paints the profile in the favourite team's colours, with a banner
// (Build 1215G); without a team it falls back to the terminal look.
// Plain colors, all of them free (owner, 2026-12-26: "just make some basic for
// now and all available"). The ids are older than the colors, so what a fan
// already wears stays close.
export const BACKDROPS = ["terminal", "frost", "night", "alpine", "playbook", "gridiron", "hardwood", "sunset", "finallap", "flowstate",
  "gold", "pink", "lime", "maroon", "aqua", "white", "orangeblue", "purplegold", "greengold", "redblack", "crimsoncream", "navyred", "team"];
// Rewards (Build 1216ZO, owner 2026-12-16: "unlockable things ... reaching a
// level, or being like 60% correct on picks"). A key is "frame:<id>",
// "glow:<colour>" or "backdrop:<id>"; anything not listed is free. A rate
// unlock needs at least RATE_MIN graded picks, so one lucky pick cannot earn
// it. Keep in step with PROFILE_UNLOCKS in app-profile.js.
export const RATE_MIN = 25;
// Levels here were re-set in Build 1217J, when every level started costing
// the same 300 XP: each item asks for the XP it asked for before (old level
// L needed 50*L*(L+1) XP), so nothing got easier or harder to earn.
export const UNLOCKS = {
  "frame:silver": { level: 1 }, "frame:bronze": { level: 2 }, "frame:carbon": { level: 5 },
  "frame:ruby": { level: 12 }, "frame:emerald": { level: 19 }, "frame:holo": { rate: 60 },
  "glow:orange": { level: 1 }, "glow:pink": { level: 2 }, "glow:crimson": { level: 5 },
  "glow:teal": { level: 10 }, "glow:white": { rate: 60 },
  // Rainbow is the rarest (owner, 2026-12-16: "exclusive and hard to get",
  // then "make rainbow hard to attain"): 21,000 XP, 65% right and 100 graded.
  "glow:rainbow": { level: 70, rate: 65, picks: 100 },
  // More to earn (owner, 2026-12-16): a few of the original items too.
  "frame:ember": { level: 4 }, "frame:pixel": { level: 7 },
  "glow:violet": { level: 4 }, "glow:gold": { level: 7 },
  // Other ways to earn (owner, 2026-12-17: "not only pick rate and level"):
  // picks in one sport, picks in both, a winning streak, badges, time as a
  // member and a locked bracket.
  // Every new border and extra is earned (owner, 2026-12-24: "make sure people
  // need to work for those").
  "frame:football": { sport: { ncaaf: 75 } },
  "frame:basketball": { sport: { ncaam: 75 } },
  "frame:crest": { level: 10 },
  "frame:ticket": { level: 12 },
  "frame:goalposts": { sport: { ncaaf: 150 } },
  "frame:backboard": { sport: { ncaam: 150 } },
  "frame:jumbotron": { both: 100 },
  "frame:stadium": { level: 25 },
  "frame:laurel": { rate: 60, picks: 150 },
  "frame:ring": { both: 250, rate: 60, streak: 15 },
  "aura:team": { level: 8 },
  "aura:pulse": { feat: "rally-cry" },
  "aura:stardust": { level: 20 },
  "aura:comet": { streak: 14 },
  "aura:lightning": { rate: 60, picks: 200 },
  "aura:fire": { streak: 18 },
  "ink:stitched": { level: 10 },
  "ink:neon": { feat: "halftime-show" },
  "ink:chrome": { level: 18 },
  "ink:ice": { rate: 60, picks: 100 },
  "ink:fire": { streak: 16 },
  "ink:foil": { rate: 65, picks: 150 },
  // The looks of 2026-12-30: set above what any fan had that day.
  "glow:blue": { level: 9 },
  "glow:sunset": { level: 16 },
  "glow:flag": { level: 28 },
  "frame:corners": { level: 8 },
  "frame:stripes": { level: 15 },
  "frame:hashmarks": { sport: { ncaaf: 100 } },
  "frame:pennants": { level: 22 },
  "frame:letterman": { level: 30 },
  "frame:marquee": { badges: 20 },
  "frame:whistle": { streak: 13 },
  "frame:checkers": { both: 75 },
  "frame:net": { sport: { ncaam: 100 } },
  "frame:rope": { days: 180 },
  "frame:steel": { level: 35 },
  "aura:echo": { level: 9 },
  "aura:halftone": { level: 14 },
  "aura:homeaway": { level: 24 },
  "aura:aurora": { level: 40 },
  "aura:pixels": { badges: 25 },
  "aura:sunburst": { streak: 15 },
  "aura:confetti": { both: 125 },
};
export function unlockKeys(frame, backdrop, extras) {
  const f = String(frame || "none"), m = /^neon-([a-z]+)$/.exec(f);
  return [m ? `glow:${m[1]}` : `frame:${f}`, `backdrop:${backdrop || "terminal"}`,
    ...["aura", "ink"].map(kind => `${kind}:${unpackExtras(extras)[kind]}`)];
}
// The reason an item is still locked for these stats, or null when it is open.
export function lockedReason(key, stats, rules = UNLOCKS) {
  const rule = rules[key];
  if (!rule) return null;
  const level = Number(stats?.level?.level) || 0;
  const graded = Number(stats?.graded) || 0, hits = Number(stats?.hits) || 0;
  if (rule.level && level < rule.level) return `Reach level ${rule.level} to unlock this.`;
  if (rule.picks && graded < rule.picks) return `Have ${rule.picks} graded picks to unlock this.`;
  if (rule.hits && hits < rule.hits) return `Get ${rule.hits} picks right to unlock this.`;
  if (rule.feat && !(stats?.feats || []).includes(rule.feat)) return `${FEATS[rule.feat]} to unlock this.`;
  const sportName = { ncaaf: "football", ncaam: "basketball" };
  for (const [k, n] of Object.entries(rule.sport || {})) {
    if ((Number(stats?.bySport?.[k]?.graded) || 0) < n) return `Have ${n} graded ${sportName[k] || k} picks to unlock this.`;
  }
  if (rule.both && ["ncaaf", "ncaam"].some(k => (Number(stats?.bySport?.[k]?.graded) || 0) < rule.both)) {
    return `Have ${rule.both} graded picks in each sport to unlock this.`;
  }
  if (rule.streak && (Number(stats?.bestRun) || 0) < rule.streak) return `Get ${rule.streak} picks right in a row to unlock this.`;
  if (rule.badges && (stats?.badges || []).length < rule.badges) return `Earn ${rule.badges} trophies to unlock this.`;
  if (rule.days) {
    const since = Number(stats?.createdAt) || Date.now();
    if (Date.now() - since < rule.days * 86400000) return `Be a member for ${rule.days} days to unlock this.`;
  }
  if (rule.bracket && !stats?.bracket?.locked) return "Lock in a bracket to unlock this.";
  if (rule.rate && (graded < RATE_MIN || (hits * 100) / graded < rule.rate)) {
    return `Get ${rule.rate}% of your picks right (at least ${RATE_MIN} graded) to unlock this.`;
  }
  return null;
}
export const SHOWCASES = ["record", "form", "badges", "bracket", "team", "top5", "potw", "calls",
  // The fan card (Build 1217J): Your next game is open to everyone, the rest
  // open as a player climbs (SHOWCASE_LEVELS).
  "next", "dna", "diary", "rivalry", "memories", "scout", "career", "ring",
  // Debate record (Build 1217Q), open to everyone.
  "debates",
  // The other teams a fan follows (Build 1229F), open to everyone.
  "follows"];
// Every section can be on at once (Build 1216Z): the editor is a list of
// switches, not five slots.
export const SHOWCASE_MAX = 18;
// Showcases a player unlocks by level (owner, 2026-12-17). The sections that
// existed before stay open to everyone. Keep in step with app-profile.js.
// Your next game, Fan DNA and the season are the profile itself and open
// from level 1 (owner, 2026-12-17); levels open the extras.
export const SHOWCASE_LEVELS = { rivalry: 50, memories: 75, scout: 125, career: 150, ring: 300 };
// At this level the fan card gets a foil finish.
export function showcaseOpen(id, level) { return (Number(level) || 0) >= (SHOWCASE_LEVELS[id] || 0); }
// "Fan since": a year from a list, never typed.
export const FAN_SINCE_MIN = 1930;
export function parseFanSince(raw, now = Date.now()) {
  if (raw === null || raw === "" || raw === undefined) return { ok: true, year: null };
  const year = Number(raw), max = new Date(now).getUTCFullYear();
  if (!Number.isInteger(year) || year < FAN_SINCE_MIN || year > max) return { ok: false };
  return { ok: true, year };
}
// Games I'll never forget: up to three of the player's own graded picks.
export const MEMORIES_MAX = 3;
export const TOP_TEAMS_MAX = 5;
// Hometown (Build 1216X): a country and, in the US, a
// state, both picked from lists. Never a city or anything typed: players can
// be 13, and a town beside a name and a picture is too close to an address.
// Keep in step with PROFILE_COUNTRIES / PROFILE_US_STATES in app-profile.js.
export const COUNTRIES = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
export const US_STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
export function parseHometown(country, region) {
  const c = String(country ?? "").trim().toUpperCase();
  const r = String(region ?? "").trim().toUpperCase();
  if (!c) return { ok: true, country: null, region: null };
  if (!COUNTRIES.includes(c)) return { ok: false };
  if (!r) return { ok: true, country: c, region: null };
  if (c !== "US" || !US_STATES.includes(r)) return { ok: false };
  return { ok: true, country: c, region: r };
}
const POTW_RE = /^(ncaaf|ncaam):[A-Za-z0-9_.:-]{1,64}$/;
export const DEFAULT_SHOWCASES = ["record", "form", "badges"];
// What a profile that never chose its sections shows (Build 1217J).
export const NEVER_CHOSEN_SHOWCASES = ["next", "record", "form", "badges"];
export const PUBLIC_ID_RE = /^[A-Za-z0-9_-]{10}$/;
const TEAM_RE = /^[A-Za-z0-9 .&'()-]{2,60}$/;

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
    -- Preset tags, retired in Build 1230H (owner, 2026-12-26).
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
  // Which earned badges the profile shows (Build 1215F): up to five, in the
  // player's order. NULL means never chosen (the latest five are shown);
  // an empty list or badges_off hides the badge case.
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS badge_pins VARCHAR(400)");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS badges_off BOOLEAN NOT NULL DEFAULT false");
  // A private profile (Build 1218B): hidden from Players and shown to others
  // as a name and avatar only.
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT false");
  // The team-banner profile (Build 1215G): more taglines, a rival, a top five
  // and a pinned pick ("comp:matchId", always one of the player's own).
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS taglines VARCHAR(60)");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS rival_team VARCHAR(60)");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS top_teams VARCHAR(320)");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS potw VARCHAR(80)");
  // Descriptions and pictures (Build 1216J).
  await db.query(`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS bio VARCHAR(${BIO_MAX})`);
  await db.query(`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS card_line VARCHAR(${CARD_LINE_MAX})`);
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS picture_blocked BOOLEAN NOT NULL DEFAULT false");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS home_country VARCHAR(2)");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS home_region VARCHAR(2)");
  // The fan card (Build 1217J).
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS fan_since SMALLINT");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS memories VARCHAR(260)");
  // The teams a fan follows (Build 1229F), "|"-separated. NULL means this
  // profile has never saved a list, which is not the same as an empty one.
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS follow_teams TEXT");
  // The fan card's glow and name style (Build 1229V).
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS extras VARCHAR(40)");
  // The page a fan sets up (Build 1230H): readPage and parsePage.
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS page TEXT");
  // Eighteen section ids no longer fit the 60 characters the column began
  // with: switching ten on refused the whole save.
  await db.query("ALTER TABLE profiles ALTER COLUMN showcases TYPE VARCHAR(200)");
  // One picture a profile: a 256x256 JPEG of ~15-40 KB. Keyed on the public id
  // (it survives sign-in and restores) and deleted with the profile.
  await db.query(`CREATE TABLE IF NOT EXISTS profile_pictures(
    public_id CHAR(10) PRIMARY KEY REFERENCES profiles(public_id) ON DELETE CASCADE,
    jpeg BYTEA NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'pending',
    version BIGINT NOT NULL,
    uploaded_at BIGINT NOT NULL,
    reviewed_at BIGINT
  )`);
  // The fan's own photo for the big spot (Build 1229Z), one a profile, with
  // the same review list as a picture. reported_at: NULL is never reported, 0 is
  // reported and kept by the founder, a time is waiting for another look.
  await db.query(`CREATE TABLE IF NOT EXISTS profile_photos(
    public_id CHAR(10) PRIMARY KEY REFERENCES profiles(public_id) ON DELETE CASCADE,
    jpeg BYTEA NOT NULL,
    caption VARCHAR(${CAPTION_MAX}) NOT NULL DEFAULT '',
    status VARCHAR(10) NOT NULL DEFAULT 'pending',
    version BIGINT NOT NULL,
    uploaded_at BIGINT NOT NULL,
    reviewed_at BIGINT,
    reported_at BIGINT
  )`);
  // Approved by the automatic check, with nobody having looked (Build 1230A).
  await db.query("ALTER TABLE profile_photos ADD COLUMN IF NOT EXISTS auto_ok BOOLEAN NOT NULL DEFAULT false");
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
    if (out.length === SHOWCASE_MAX) break;
  }
  return out;
}

// "comp:matchId" ids, "|"-separated; null when one is malformed.
export function parseMemories(raw) {
  const list = Array.isArray(raw) ? raw : String(raw ?? "").split("|");
  const out = [];
  for (const item of list) {
    const v = String(item ?? "").trim();
    if (!v) continue;
    if (!POTW_RE.test(v)) return null;
    if (!out.includes(v)) out.push(v);
  }
  return out.slice(0, MEMORIES_MAX);
}

// Stored "|"-separated: team names never contain one (TEAM_RE).
export function parseTopTeams(raw) {
  const list = Array.isArray(raw) ? raw : String(raw ?? "").split("|");
  const out = [];
  for (const item of list) {
    const check = isAcceptableTeam(item);
    if (!check.ok) return null;
    if (check.team && !out.some(t => t.toLowerCase() === check.team.toLowerCase())) out.push(check.team);
  }
  return out.slice(0, TOP_TEAMS_MAX);
}

// The teams a fan follows (Build 1229F). They come from the page's own lists,
// so a name that fails the check is left out instead of refusing the rest.
export const FOLLOWS_MAX = 60;
const FOLLOW_RE = /^[\p{L}\p{N} .&'\u2019()-]{2,60}$/u;
const followKey = name => name.toLowerCase();
export function parseFollows(raw) {
  const list = Array.isArray(raw) ? raw : String(raw ?? "").split("|");
  const out = [], seen = new Set();
  for (const item of list) {
    if (typeof item !== "string") continue;
    const name = item.replace(/\s+/g, " ").trim();
    if (!FOLLOW_RE.test(name) || seen.has(followKey(name)) || isOffensive(name)) continue;
    seen.add(followKey(name));
    out.push(name);
    if (out.length === FOLLOWS_MAX) break;
  }
  return out;
}
// Two devices each send only what changed on them, so neither undoes the other.
export function mergeFollows(saved, add, remove) {
  const gone = new Set(parseFollows(Array.isArray(remove) ? remove : []).map(followKey));
  return parseFollows([...parseFollows(saved).filter(n => !gone.has(followKey(n))), ...(Array.isArray(add) ? add : [])]);
}
export async function saveFollows(db, ownerId, saved, body) {
  const teams = mergeFollows(saved, body?.add, body?.remove);
  await db.query("UPDATE profiles SET follow_teams=$2 WHERE owner_id=$1", [ownerId, teams.join("|")]);
  return teams;
}

// How many fans each team has (Build 1229J): everyone who follows it or has it
// as their favorite, once each. Totals only, private profiles left out, and
// nothing for a team below the minimum, so a small number never points at anyone.
export const TEAM_FANS_MIN = 10;
export async function teamFans(db) {
  const rows = (await db.query(
    `SELECT k.team, COUNT(*)::int AS n FROM (
       SELECT DISTINCT p.owner_id, LOWER(TRIM(t.name)) AS team
       FROM profiles p, UNNEST(STRING_TO_ARRAY(CONCAT_WS('|', p.favorite_team, p.follow_teams), '|')) AS t(name)
       WHERE NOT p.is_private AND (p.favorite_team IS NOT NULL OR p.follow_teams IS NOT NULL)
     ) k WHERE k.team <> '' GROUP BY k.team HAVING COUNT(*) >= $1`, [TEAM_FANS_MIN])).rows;
  return { ok: true, min: TEAM_FANS_MIN, teams: Object.fromEntries(rows.map(r => [r.team, r.n])) };
}

// ---- The page a fan sets up (Build 1230H) --------------------------------------
// One JSON text column: the sections in the fan's order, what stands in the
// side column, up to three things for the small box, a favorite game typed in
// by hand (it never counts as a pick) and a few words on each remembered game.
// NULL: never set up, and the page builds itself from the older choices.
// Keep the lists in step with PROFILE_BLOCKS, PROFILE_SIDES and PROFILE_SMALLS.
export const PAGE_BLOCKS = ["fav", "badges", "diary", "photo", "memories", "rivalry", "top5", "season", "dna", "career", "debates", "follows", "ring", "scout", "calls"];
export const PAGE_SIDES = ["calls", "weeks", "reads"];
export const PAGE_SMALLS = ["champion", "team", "next", "rival", "trophy", "run"];
export const PAGE_SMALL_MAX = 3;
export const OWN_WHY_MAX = 120;
export const NOTE_MAX = 80;
const onlyFrom = (list, raw) => [...new Set((Array.isArray(raw) ? raw : []).map(String))].filter(v => list.includes(v));
const score = v => (v === "" || v == null ? null : /^\d{1,3}$/.test(String(v)) ? Number(v) : NaN);

export function readPage(text) {
  if (!text) return null;
  let p;
  try { p = JSON.parse(text); } catch { return null; }
  if (!p || typeof p !== "object") return null;
  const notes = p.notes && typeof p.notes === "object" ? p.notes : {};
  return { blocks: onlyFrom(PAGE_BLOCKS, p.blocks), side: pickFrom(PAGE_SIDES, p.side, "calls"),
    small: onlyFrom(PAGE_SMALLS, p.small).slice(0, PAGE_SMALL_MAX), own: p.own || null, notes };
}

// Every typed word goes through the checks a description does.
export function parsePage(raw) {
  const no = (field, error) => ({ ok: false, field, error });
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return no("page", "Could not read your sections.");
  const words = (text, max, what) => {
    const seen = checkBio(text);
    if (!seen.ok) return { error: seen.reason.replace("That description", "That text") };
    return seen.bio.length > max ? { error: `${what} can be up to ${max} characters.` } : { text: seen.bio };
  };
  const page = { blocks: onlyFrom(PAGE_BLOCKS, raw.blocks), side: pickFrom(PAGE_SIDES, raw.side, "calls"),
    small: onlyFrom(PAGE_SMALLS, raw.small).slice(0, PAGE_SMALL_MAX), own: null, notes: {} };
  if (raw.own) {
    const o = raw.own, a = isAcceptableTeam(o.a), b = isAcceptableTeam(o.b), as = score(o.as), bs = score(o.bs);
    if (!a.ok || !b.ok) return no("own", "Check the team names.");
    if (!a.team || !b.team) return no("own", "Name both teams.");
    if (Number.isNaN(as) || Number.isNaN(bs) || (as === null) !== (bs === null)) return no("own", "Give both scores as numbers, or leave both empty.");
    const when = String(o.when ?? "").replace(/\s+/g, " ").trim();
    if (when && (!/^[A-Za-z0-9 ,./-]{2,20}$/.test(when) || !/(18|19|20)\d\d/.test(when) || isOffensive(when))) return no("own", "Give a year or a date with its year, like Mar 2008.");
    const why = words(o.why, OWN_WHY_MAX, "Why it's your favorite");
    if (why.error) return no("own", why.error);
    page.own = { a: a.team, b: b.team, as, bs, when, comp: o.comp === "ncaaf" ? "ncaaf" : "ncaam", why: why.text };
  }
  for (const [id, text] of Object.entries(raw.notes && typeof raw.notes === "object" ? raw.notes : {}).slice(0, MEMORIES_MAX)) {
    if (!POTW_RE.test(id) || !String(text ?? "").trim()) continue;
    const note = words(text, NOTE_MAX, "A note");
    if (note.error) return no("memories", note.error);
    page.notes[id] = note.text;
  }
  return { ok: true, page };
}
export const pageWords = page => JSON.stringify([page?.own || null, page?.notes || {}]);

// Validates a save. Returns { ok, fields } or { ok: false, error, field }.
export function parseProfileEdit(body) {
  const fields = {
    avatar: pickFrom(AVATARS, body?.avatar, "mono-lime"),
    frame: pickFrom(ALL_FRAMES, body?.frame, "none"),
    backdrop: pickFrom(BACKDROPS, body?.backdrop, "terminal"),
    showcases: parseShowcases(body?.showcases),
    // Left as they are when an older page saves without them.
    badge_pins: badgeChoice(body?.badges),
    badges_off: typeof body?.badgesOff === "boolean" ? body.badgesOff : undefined,
    is_private: typeof body?.private === "boolean" ? body.private : undefined,
    extras: ["aura", "ink", "spot"].some(k => body?.[k] !== undefined)
      ? packExtras(unpackExtras([body.aura, body.ink, body.spot].map(v => String(v ?? "").replace(/\|/g, "")).join("|"))) : undefined,
  };
  const team = isAcceptableTeam(body?.team);
  if (!team.ok) return { ok: false, field: "team", error: "Pick a team from the list." };
  fields.favorite_team = team.team;
  if (body?.rival !== undefined) {
    const rival = isAcceptableTeam(body.rival);
    if (!rival.ok) return { ok: false, field: "rival", error: "Pick a rival from the list." };
    if (rival.team && team.team && rival.team.toLowerCase() === team.team.toLowerCase()) {
      return { ok: false, field: "rival", error: "Your rival can't be your own team." };
    }
    fields.rival_team = rival.team;
  }
  if (Array.isArray(body?.topTeams)) {
    const top = parseTopTeams(body.topTeams);
    if (!top) return { ok: false, field: "topTeams", error: "Pick your top five from the list." };
    fields.top_teams = top.join("|");
  }
  if (body?.potw !== undefined) {
    const potw = String(body.potw ?? "").trim();
    if (potw && !POTW_RE.test(potw)) return { ok: false, field: "potw", error: "Pick one of your own picks." };
    fields.potw = potw || null;
  }
  if (body?.fanSince !== undefined) {
    const since = parseFanSince(body.fanSince);
    if (!since.ok) return { ok: false, field: "fanSince", error: "Pick a year from the list." };
    fields.fan_since = since.year;
  }
  if (body?.memories !== undefined) {
    const memories = parseMemories(body.memories);
    if (!memories) return { ok: false, field: "memories", error: "Pick games from your own graded picks." };
    fields.memories = memories.join("|");
  }
  if (body?.page !== undefined) {
    const page = parsePage(body.page);
    if (!page.ok) return page;
    fields.page = JSON.stringify(page.page);
    // The photo's own switch and the older section list follow the page, so
    // the photo is served, and followed teams are shared, only while shown.
    const { blocks, small } = page.page;
    fields.extras = packExtras({ ...unpackExtras(fields.extras), spot: blocks.includes("photo") ? "photo" : "" });
    fields.showcases = ["next", "record", "form", ...blocks.filter(id => SHOWCASES.includes(id)),
      ...(small.includes("champion") ? ["bracket"] : [])];
  }
  if (body?.homeCountry !== undefined) {
    const home = parseHometown(body.homeCountry, body.homeRegion);
    if (!home.ok) return { ok: false, field: "home", error: "Pick your hometown from the list." };
    fields.home_country = home.country;
    fields.home_region = home.region;
  }
  if (body?.bio !== undefined) {
    const bio = checkBio(body.bio);
    if (!bio.ok) return { ok: false, field: "bio", error: bio.reason };
    fields.bio = bio.bio || null;
  }
  if (body?.cardLine !== undefined) {
    const card = checkCardLine(body.cardLine);
    if (!card.ok) return { ok: false, field: "cardLine", error: card.reason };
    fields.card_line = card.line || null;
  }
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
  // A pinned pick must be one of this player's own.
  if (fields.potw) {
    const at = fields.potw.indexOf(":");
    const own = await db.query(
      "SELECT 1 FROM verified_picks WHERE device_id=$1 AND comp=$2 AND match_id=$3",
      [ownerId, fields.potw.slice(0, at), fields.potw.slice(at + 1)]
    );
    if (!own.rows[0]) return { ok: false, field: "potw", error: "Pick one of your own picks." };
  }
  // Games to remember must be this player's own graded picks.
  if (fields.memories) {
    for (const id of fields.memories.split("|")) {
      const at = id.indexOf(":");
      const own = await db.query(
        "SELECT 1 FROM verified_picks WHERE device_id=$1 AND comp=$2 AND match_id=$3 AND result IS NOT NULL",
        [ownerId, id.slice(0, at), id.slice(at + 1)]
      );
      if (!own.rows[0]) return { ok: false, field: "memories", error: "Pick games from your own graded picks." };
    }
  }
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
         favorite_team=$7, showcases=$8, updated_at=$9,
         badge_pins=CASE WHEN $10::boolean THEN $11 ELSE badge_pins END,
         badges_off=COALESCE($12::boolean, badges_off),
         rival_team=CASE WHEN $13::boolean THEN $14 ELSE rival_team END,
         top_teams=CASE WHEN $15::boolean THEN $16 ELSE top_teams END,
         potw=CASE WHEN $17::boolean THEN $18 ELSE potw END,
         bio=CASE WHEN $19::boolean THEN $20 ELSE bio END,
         home_country=CASE WHEN $21::boolean THEN $22 ELSE home_country END,
         home_region=CASE WHEN $21::boolean THEN $23 ELSE home_region END,
         fan_since=CASE WHEN $24::boolean THEN $25::smallint ELSE fan_since END,
         memories=CASE WHEN $26::boolean THEN $27 ELSE memories END,
         is_private=COALESCE($28::boolean, is_private),
         card_line=CASE WHEN $29::boolean THEN $30 ELSE card_line END,
         extras=COALESCE($31, extras),
         page=COALESCE($32, page)
       WHERE owner_id=$1 RETURNING *`,
      [ownerId, fields.display_name, fields.name_key, fields.avatar, fields.frame, fields.backdrop,
        fields.favorite_team, fields.showcases.join(","), Date.now(),
        fields.badge_pins !== undefined, fields.badge_pins ?? null, fields.badges_off ?? null,
        fields.rival_team !== undefined, fields.rival_team ?? null,
        fields.top_teams !== undefined, fields.top_teams ?? null,
        fields.potw !== undefined, fields.potw ?? null,
        fields.bio !== undefined, fields.bio ?? null,
        fields.home_country !== undefined, fields.home_country ?? null, fields.home_region ?? null,
        fields.fan_since !== undefined, fields.fan_since ?? null,
        fields.memories !== undefined, fields.memories || null,
        fields.is_private ?? null,
        fields.card_line !== undefined, fields.card_line ?? null,
        fields.extras ?? null, fields.page ?? null]
    );
    return row.rows[0] ? { ok: true, profile: row.rows[0] } : { ok: false, error: "Profile not found." };
  } catch (error) {
    if (error?.code === "23505") return { ok: false, field: "name", error: "That name is taken. Try another." };
    throw error;
  }
}

// ---- Level, XP and badges --------------------------------------------------
// XP rewards playing (10 a pick) and being right (20 more a correct one).
// Every level costs the same 300 XP (Build 1217J; it was triangular before,
// which made level 30 cost about 2,100 picks). The levels group into 14
// ranks on round numbers up to 250, 10 to 50 levels wide (owner, 2026-12-25); the
// site never spells the ladder out, players find it as they climb.
export const XP_PER_LEVEL = 300;
export const MAX_LEVEL = 250; // the top (owner, 2026-12-26)
export function levelFor(xp) {
  const points = Math.max(0, Number(xp) || 0);
  const level = Math.min(MAX_LEVEL, Math.floor(points / XP_PER_LEVEL));
  // At the top the badge stays full.
  if (level === MAX_LEVEL) return { level, xp: points, floor: (level - 1) * XP_PER_LEVEL, next: level * XP_PER_LEVEL };
  return { level, xp: points, floor: level * XP_PER_LEVEL, next: (level + 1) * XP_PER_LEVEL };
}
// Keep in step with PROFILE_CLASS_YEARS in app-profile.js.
export const CLASS_YEARS = [
  ["walkon", 0], ["freshman", 10], ["sophomore", 20], ["junior", 30], ["senior", 40], ["varsity", 50],
  ["starter", 60], ["allconference", 70], ["champion", 80], ["allamerican", 90], ["ringseason", 100], ["captain", 150],
  ["prestige", 200], ["collector", 250],
];
export function classYear(level) {
  const n = Number(level) || 0;
  let id = CLASS_YEARS[0][0];
  for (const [key, from] of CLASS_YEARS) if (n >= from) id = key;
  return id;
}

export function longestRun(hitsInOrder) {
  let best = 0, run = 0;
  for (const hit of hitsInOrder) { run = hit ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}

export const BADGE_SHOW_MAX = 5;

// Eastern-time calendar facts about a kickoff: the day, the hour, the
// Monday-to-Sunday week and the season (a season starts in July).
const ET_PARTS = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23",
});
export function easternDay(ms) {
  const parts = {};
  for (const part of ET_PARTS.formatToParts(new Date(Number(ms)))) parts[part.type] = Number(part.value);
  const days = Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / 86400000);
  return {
    year: parts.year, month: parts.month, day: parts.day, hour: parts.hour % 24,
    date: days, week: Math.floor((days - 4) / 7), season: parts.month >= 7 ? parts.year : parts.year - 1,
  };
}

const teamKey = name => String(name || "").trim().toLowerCase();
// A profile stores a team in full ("Michigan State Spartans"); a pick stores
// the slate's short name ("Michigan State"). They match when all that is left
// over is the mascot, so "Michigan" never claims a Michigan State game.
const SCHOOL_WORDS = new Set(["state", "st", "st.", "tech", "a&m", "a&t", "southern", "northern", "eastern", "western", "central",
  "christian", "baptist", "poly", "international", "city", "valley", "methodist", "wesleyan", "lutheran", "gulf", "coast",
  "southeastern", "southwestern", "northeastern", "northwestern", "upstate", "mountain", "atlantic", "college", "university", "military",
  "fort", "new", "miss", "illinois", "indiana", "utah"]);
export function isTeam(full, name) {
  const a = teamKey(full), b = teamKey(name);
  if (!a || !b) return false;
  if (a === b) return true;
  if (!a.startsWith(`${b} `)) return false;
  const next = a.slice(b.length + 1).split(" ")[0];
  return !next.startsWith("(") && !next.startsWith("a&m-") && !SCHOOL_WORDS.has(next);
}

// Two of the badges before the fifty trophies (owner, 2026-12-26) opened a
// profile look. The act still opens it, and whoever had done it keeps it.
export const FEATS = { "rally-cry": "Get 5 fans to answer a debate you started", "halftime-show": "Play Pop-a-shot against 2 fans in one day" };

// Turns stored rows into the trophy list, oldest first; trophies earned together
// keep the catalogue's order. Rows of the 23 badges before them stay in the
// table and are not shown.
export function orderBadges(rows) {
  const first = new Map();
  for (const { badge, earned_at } of rows) {
    const at = Number(earned_at);
    if (BADGE_IDS.includes(badge) && (!first.has(badge) || at < first.get(badge))) first.set(badge, at);
  }
  return [...first.keys()].sort((a, b) => (first.get(a) - first.get(b)) || (BADGE_IDS.indexOf(a) - BADGE_IDS.indexOf(b)));
}

// Records what the rules award today and returns everything ever earned:
// stored badges are never dropped. The store must never break a profile, so
// any failure falls back to today's computed list.
export async function keepBadges(db, publicId, computed) {
  const now = Date.now();
  const read = rows => ({ badges: orderBadges(rows), feats: Object.keys(FEATS).filter(id => rows.some(row => row.badge === id)) });
  const today = computed.map(badge => ({ badge, earned_at: now }));
  if (!PUBLIC_ID_RE.test(String(publicId || ""))) return read(today);
  try {
    if (computed.length) {
      await db.query(
        `INSERT INTO profile_badges(public_id,badge,earned_at)
         SELECT $1, b, $3 FROM unnest($2::text[]) AS b
         ON CONFLICT DO NOTHING`,
        [publicId, computed, now]
      );
    }
    const stored = await db.query(
      "SELECT badge, earned_at FROM profile_badges WHERE public_id=$1",
      [publicId]
    );
    return read(stored.rows.concat(today));
  } catch (error) {
    console.error("badge store skipped", error?.code || error);
    return read(today);
  }
}

// A page still open from before the fifty sends ids that are gone: that is not
// a choice to show none.
function badgeChoice(sent) {
  if (!Array.isArray(sent)) return undefined;
  const pins = parseBadgePins(sent);
  return pins.length || !sent.length ? pins.join(",") : undefined;
}

export function parseBadgePins(raw) {
  if (raw == null) return null;
  const list = Array.isArray(raw) ? raw : String(raw).split(",");
  const out = [];
  for (const item of list) {
    const id = String(item);
    if (BADGE_IDS.includes(id) && !out.includes(id)) out.push(id);
    if (out.length === BADGE_SHOW_MAX) break;
  }
  return out;
}

// What a visitor sees: nothing when the player switched badges off or chose
// none; their chosen badges they actually hold, in their order; otherwise the
// five most recently earned, newest first.
export function shownBadges(profile, earned) {
  if (profile?.badges_off) return [];
  const pins = parseBadgePins(profile?.badge_pins);
  // Choices made only of badges that are gone are no choice: the latest show.
  if (pins && (pins.length || !profile.badge_pins)) return pins.filter(id => earned.includes(id));
  return earned.slice(-BADGE_SHOW_MAX).reverse();
}

// Credits every profile once with the trophies its past picks already earned
// (2026-12-26), a few at a time, without waiting for someone to open it. The
// mark is a row of its own that is never shown. It waits for the game facts, so
// nobody is marked before those trophies could be worked out.
export const CREDITED = "credited-fifty";
export async function storeMissingBadges(db, cfp, games, limit = 25) {
  if (!games?.ready) return 0;
  const rows = await db.query(
    `SELECT p.* FROM profiles p
     WHERE NOT EXISTS (SELECT 1 FROM profile_badges b WHERE b.public_id = p.public_id AND b.badge = $1)
       AND EXISTS (SELECT 1 FROM verified_picks v WHERE v.device_id = p.owner_id AND v.result IS NOT NULL)
     LIMIT $2`,
    [CREDITED, limit]
  );
  for (const profile of rows.rows) {
    await profileStats(db, profile, cfp, games);
    await db.query("INSERT INTO profile_badges(public_id,badge,earned_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING", [profile.public_id, CREDITED, Date.now()]);
  }
  return rows.rows.length;
}

// The player's graded record on games their rival played in.
export function rivalRecord(rows, rivalTeam) {
  if (!teamKey(rivalTeam)) return null;
  let graded = 0, hits = 0;
  for (const row of rows) {
    if (!row.result || (!isTeam(rivalTeam, row.home) && !isTeam(rivalTeam, row.away))) continue;
    graded += 1; if (row.result === row.pick) hits += 1;
  }
  return { graded, hits };
}

// The pinned pick. Its side stays hidden until kickoff, as a bracket does
// before its lock, so nobody copies a pick from a profile.
export function pinnedPickView(row, now = Date.now()) {
  if (!row) return null;
  const kickoff = Number(row.kickoff) || 0;
  const out = { comp: row.comp, home: row.home || null, away: row.away || null, kickoff };
  if (kickoff > now) return { ...out, hidden: true };
  return { ...out, pick: row.pick, result: row.result || null, ...chanceOf(row) };
}
// The model's chance for the side picked, when it was saved with the pick.
const chanceOf = row => (row.pick_chance == null || !Number.isFinite(Number(row.pick_chance)) ? {} : { chance: Math.round(Number(row.pick_chance)) });

// The hardest right calls: graded and right, the lowest chance first, for the
// games drawn on a profile. Right picks with no saved chance come after.
export function boldCalls(rows, max = 5) {
  const right = rows.filter(r => r.result && r.result === r.pick && (r.pick === "h" || r.pick === "a") && r.home && r.away && /^ncaa[fm]$/.test(r.comp));
  const chance = r => chanceOf(r).chance ?? 101;
  return right.sort((a, b) => chance(a) - chance(b) || Number(b.kickoff) - Number(a.kickoff)).slice(0, max)
    .map(r => ({ comp: r.comp, home: r.home, away: r.away, pick: r.pick, result: r.result, kickoff: Number(r.kickoff) || 0, ...chanceOf(r) }));
}
async function pinnedPick(db, owner, potw) {
  const raw = String(potw || "");
  const at = raw.indexOf(":");
  if (at < 1) return null;
  try {
    const row = (await db.query(
      "SELECT comp, match_id, pick, result, kickoff, home, away, pick_chance FROM verified_picks WHERE device_id=$1 AND comp=$2 AND match_id=$3",
      [owner, raw.slice(0, at), raw.slice(at + 1)]
    )).rows[0];
    return pinnedPickView(row);
  } catch (error) {
    console.error("pinned pick skipped", error?.code || error);
    return null;
  }
}

// Best pick and worst miss, judged against the crowd (owner, 2026-12-16):
// the right pick the fewest players also made, and the miss the most players
// got right. A game counts only with at least CROWD_MIN pickers, so one
// other player cannot make a call look bold. Graded games only, so no side
// is shown before kickoff.
export const CROWD_MIN = 3;
export function crowdCalls(rows, min = CROWD_MIN) {
  let best = null, worst = null;
  const better = (a, b) => !b || a.share < b.share || (a.share === b.share && (a.pickers > b.pickers
    || (a.pickers === b.pickers && a.kickoff > b.kickoff)));
  for (const row of rows) {
    const pickers = Number(row.pickers) || 0, same = Number(row.same) || 0;
    if (!row.result || pickers < min || !same) continue;
    const call = { comp: row.comp, home: row.home || null, away: row.away || null, pick: row.pick,
      result: row.result, kickoff: Number(row.kickoff) || 0, pickers, share: Math.round(same / pickers * 100) };
    if (!call.home || !call.away) continue;
    if (row.result === row.pick) { if (better(call, best)) best = call; }
    else if (better(call, worst)) worst = call;
  }
  return best || worst ? { best, worst } : null;
}
async function crowdRows(db, owner) {
  try {
    return (await db.query(
      `SELECT v.comp, v.match_id, v.pick, v.result, v.kickoff, v.home, v.away, s.pickers, s.same
       FROM verified_picks v
       JOIN LATERAL (SELECT COUNT(*)::int AS pickers, COUNT(*) FILTER (WHERE o.pick = v.pick)::int AS same
                     FROM verified_picks o WHERE o.comp = v.comp AND o.match_id = v.match_id) s ON true
       WHERE v.device_id=$1 AND v.result IS NOT NULL ORDER BY v.kickoff DESC LIMIT 1000`,
      [owner]
    )).rows;
  } catch (error) {
    console.error("crowd calls skipped", error?.code || error);
    return [];
  }
}

// ---- Fan card facts (Build 1217J) ---------------------------------------------
// Each is built from graded pick rows only, so no side shows before kickoff.
const pickedTeam = row => (row.pick === "h" ? row.home : row.pick === "a" ? row.away : null);
const MONDAY_MS = ms => {
  const et = easternDay(ms);
  // easternDay's week counts Mondays from the epoch; turn it back into a date.
  return (et.week * 7 + 4) * 86400000;
};

// What kind of fan: their team, the crowd, the team they read best, home or road.
export function fanDna(rows, favoriteTeam, crowd = []) {
  const fav = teamKey(favoriteTeam);
  const team = { games: 0, backed: 0, hits: 0 };
  const byTeam = new Map();
  let home = 0, sided = 0;
  // How hard the picks were (Build 1218G): the model's chance for each side
  // picked, and the hits those chances add up to.
  const odds = { games: 0, hits: 0, expected: 0, sum: 0 };
  for (const row of rows) {
    if (!row.result) continue;
    const hit = row.result === row.pick;
    const chance = row.pick_chance == null ? NaN : Number(row.pick_chance);
    if (Number.isFinite(chance)) { odds.games += 1; odds.sum += chance; odds.expected += chance / 100; if (hit) odds.hits += 1; }
    if (row.pick === "h" || row.pick === "a") { sided += 1; if (row.pick === "h") home += 1; }
    for (const name of [row.home, row.away]) {
      const key = teamKey(name);
      if (!key) continue;
      const t = byTeam.get(key) || { team: name, graded: 0, hits: 0 };
      t.graded += 1; if (hit) t.hits += 1; byTeam.set(key, t);
    }
    if (isTeam(favoriteTeam, row.home) || isTeam(favoriteTeam, row.away)) {
      team.games += 1;
      if (isTeam(favoriteTeam, pickedTeam(row))) team.backed += 1;
      if (hit) team.hits += 1;
    }
  }
  let against = 0, againstHits = 0, crowdGames = 0;
  for (const row of crowd) {
    const pickers = Number(row.pickers) || 0, same = Number(row.same) || 0;
    if (!row.result || pickers < CROWD_MIN) continue;
    crowdGames += 1;
    if (same * 2 < pickers) { against += 1; if (row.result === row.pick) againstHits += 1; }
  }
  const read = [...byTeam.values()].filter(t => t.graded >= 4)
    .sort((a, b) => b.hits / b.graded - a.hits / a.graded || b.graded - a.graded)[0] || null;
  return {
    team: fav ? team : null,
    crowd: { games: crowdGames, against, hits: againstHits },
    best: read,
    home: { sided, home },
    odds: { games: odds.games, hits: odds.hits, expected: Math.round(odds.expected * 10) / 10,
      avg: odds.games ? Math.round(odds.sum / odds.games) : null },
  };
}

// The model's chance for the side picked, read on the server from the
// published slate, so a player cannot send their own (Build 1218G).
export function pickChance(match, pick) {
  if (pick !== "h" && pick !== "a") return null;
  // pick_pct is on every upcoming game the model has read (see
  // pipeline/build_public_payload.py); engine_pick only on some.
  const sides = (match?.engine_pick ?? match?.platform26_pick)?.sides;
  const raw = match?.pick_pct?.[pick]
    ?? (Array.isArray(sides) ? sides.find(s => !!s?.is_home === (pick === "h"))?.model_pct : null);
  const pct = raw == null ? NaN : Number(raw);
  return Number.isFinite(pct) ? Math.min(99, Math.max(1, pct)) : null;
}

// Picks made before the chance was saved get it from the graded scorecard in
// the published snapshot: same teams, kickoff within a day and a half.
export function scorecardChances(snapshotText) {
  // The API and the site deploy separately, so the snapshot may still carry
  // the names used before Build 1234B.
  const label = ["MATCHDAY_ENGINE_SCORECARD=", "MATCHDAY_PLATFORM26_SCORECARD="].find(l => snapshotText.includes(l));
  if (!label) return [];
  const start = snapshotText.indexOf(label) + label.length, end = snapshotText.indexOf("\n", start);
  let card;
  try { card = JSON.parse(snapshotText.slice(start, end).replace(/;\s*$/, "")); } catch (_) { return []; }
  const out = [];
  for (const [comp, sport] of Object.entries(card?.sports || {})) {
    for (const g of sport?.recent || []) {
      const names = String(g.event_name || "").split(" at ");
      const pct = Number(g.probability_pct), kick = Date.parse(g.starts_at || "");
      if (names.length !== 2 || !Number.isFinite(pct) || !Number.isFinite(kick) || !g.selection) continue;
      out.push({ comp, away: names[0], home: names[1], kickoff: kick, selection: g.selection, pct });
    }
  }
  return out;
}
// The scorecard names teams in full ("Washington Huskies"); a pick stores the
// slate's short name ("Washington"). Both sides must match and the kickoffs
// agree, so "Texas" never claims a Texas Southern game.
const sameTeam = (full, short) => !!short && (full === short || full.startsWith(`${short} `));
export function chanceFromScorecard(row, games) {
  if (row.pick !== "h" && row.pick !== "a") return null;
  const g = games.find(x => x.comp === row.comp && sameTeam(x.home, row.home) && sameTeam(x.away, row.away)
    && Math.abs(x.kickoff - Number(row.kickoff)) < 36 * 3600000);
  if (!g) return null;
  const selectionSide = g.selection === g.home ? "h" : g.selection === g.away ? "a" : "";
  if (!selectionSide) return null;
  const pct = selectionSide === row.pick ? g.pct : 100 - g.pct;
  return Math.min(99, Math.max(1, pct));
}
// The teams a player reads best and worst (three graded games or more).
export function scoutingReport(rows) {
  const byTeam = new Map();
  for (const row of rows) {
    if (!row.result) continue;
    const hit = row.result === row.pick;
    for (const name of [row.home, row.away]) {
      const key = teamKey(name);
      if (!key) continue;
      const t = byTeam.get(key) || { team: name, graded: 0, hits: 0 };
      t.graded += 1; if (hit) t.hits += 1; byTeam.set(key, t);
    }
  }
  const list = [...byTeam.values()].filter(t => t.graded >= 3);
  const rate = t => t.hits / t.graded;
  // A team is read well at half right or better; a blind spot is below half.
  const best = list.filter(t => rate(t) >= 0.5).sort((a, b) => rate(b) - rate(a) || b.graded - a.graded).slice(0, 2);
  const worst = [...list].sort((a, b) => rate(a) - rate(b) || b.graded - a.graded)
    .find(t => rate(t) < 0.5) || null;
  return best.length || worst ? { best, worst } : null;
}

// Every season, each sport, newest first.
export function careerSeasons(rows) {
  const map = new Map();
  for (const row of rows) {
    if (!row.result || !/^ncaa[fm]$/.test(row.comp)) continue;
    const season = easternDay(row.kickoff).season, key = `${row.comp}:${season}`;
    const s = map.get(key) || { comp: row.comp, season, graded: 0, hits: 0 };
    s.graded += 1; if (row.result === row.pick) s.hits += 1; map.set(key, s);
  }
  return [...map.values()].sort((a, b) => b.season - a.season || a.comp.localeCompare(b.comp));
}

// The season diary: the latest season of the sport picked most recently, a
// week a row (Monday to Sunday), with that week's graded picks.
export function seasonDiary(rows) {
  const graded = rows.filter(r => r.result && /^ncaa[fm]$/.test(r.comp));
  if (!graded.length) return null;
  const last = graded.reduce((a, b) => (Number(b.kickoff) > Number(a.kickoff) ? b : a));
  const season = easternDay(last.kickoff).season;
  const weeks = new Map();
  for (const row of graded) {
    if (row.comp !== last.comp || easternDay(row.kickoff).season !== season) continue;
    const start = MONDAY_MS(row.kickoff);
    const w = weeks.get(start) || { start, graded: 0, hits: 0, picks: [] };
    w.graded += 1; if (row.result === row.pick) w.hits += 1;
    w.picks.push({ home: row.home || null, away: row.away || null, pick: row.pick, result: row.result, kickoff: Number(row.kickoff) || 0 });
    weeks.set(start, w);
  }
  const list = [...weeks.values()].sort((a, b) => a.start - b.start).slice(-30);
  for (const w of list) w.picks = w.picks.sort((a, b) => a.kickoff - b.kickoff).slice(0, 12);
  return { comp: last.comp, season, weeks: list };
}

// The latest graded pick on a game the rival played.
export function rivalLastGame(rows, rivalTeam) {
  if (!teamKey(rivalTeam)) return null;
  let last = null;
  for (const row of rows) {
    if (!row.result || (!isTeam(rivalTeam, row.home) && !isTeam(rivalTeam, row.away))) continue;
    if (!last || Number(row.kickoff) > Number(last.kickoff)) last = row;
  }
  return last ? { home: last.home, away: last.away, pick: last.pick, result: last.result, kickoff: Number(last.kickoff) || 0 } : null;
}

async function memoryRows(db, owner, memories) {
  const ids = parseMemories(memories) || [];
  const out = [];
  for (const id of ids) {
    const at = id.indexOf(":");
    try {
      const row = (await db.query(
        "SELECT comp, pick, result, kickoff, home, away, pick_chance FROM verified_picks WHERE device_id=$1 AND comp=$2 AND match_id=$3 AND result IS NOT NULL",
        [owner, id.slice(0, at), id.slice(at + 1)]
      )).rows[0];
      if (row) out.push({ id, comp: row.comp, home: row.home, away: row.away, pick: row.pick, result: row.result, kickoff: Number(row.kickoff) || 0, ...chanceOf(row) });
    } catch (error) {
      console.error("memory skipped", error?.code || error);
    }
  }
  return out;
}

// Everything the page shows about one player, from server-held rows only.
// `games` is what the trophy rules know about finished games (loadGames).
export async function profileStats(db, profile, cfp, games = null) {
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
    `SELECT comp, match_id, pick, result, kickoff, home, away, pick_chance FROM verified_picks
     WHERE device_id=$1 AND result IS NOT NULL ORDER BY kickoff ASC, match_id ASC LIMIT 3000`,
    [owner]
  );
  const results = ordered.rows.map(row => row.result === row.pick);
  const rival = rivalRecord(ordered.rows, profile.rival_team);
  const pinned = await pinnedPick(db, owner, profile.potw);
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
    rival, potw: pinned,
  };
  const crowd = await crowdRows(db, owner);
  stats.calls = crowdCalls(crowd);
  stats.dna = fanDna(ordered.rows, profile.favorite_team, crowd);
  stats.diary = seasonDiary(ordered.rows);
  stats.bold = boldCalls(ordered.rows);
  stats.scout = scoutingReport(ordered.rows);
  stats.career = careerSeasons(ordered.rows);
  stats.rivalGame = rivalLastGame(ordered.rows, profile.rival_team);
  stats.memories = await memoryRows(db, owner, profile.memories);
  stats.debate = await debateRecordFor(db, owner);
  const computed = trophiesFor(ordered.rows, { games, crowd, favoriteTeam: profile.favorite_team });
  if ((await talkFacts(db, owner)).mostAnswers >= 5) computed.push("rally-cry");
  const kept = await keepBadges(db, profile.public_id, computed);
  stats.badges = kept.badges;
  stats.feats = kept.feats;
  // Same formula as the Community list, which has no badges to hand.
  const xp = picks * 10 + hits * 20;
  stats.level = levelFor(xp);
  stats.classYear = classYear(stats.level.level);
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

// `picture` is the profile's picture row without its bytes, or null. Others
// see an approved picture only; the owner (own=true) also sees one waiting.
// `photo` is the big spot's photo row: others learn of it only once approved
// and only while it is what fills the spot; until then they see the game.
export function publicProfile(profile, handle, stats, picture = null, own = false, photo = null) {
  const extras = unpackExtras(profile.extras);
  const showPhoto = FAN_UPLOADS.open && photo && (own || (photo.status === "approved" && extras.spot === "photo"));
  const shown = shownPicture(picture && (picture.status === "approved" || own) && picture.version);
  const page = readPage(profile.page);
  if (page) {
    page.blocks = page.blocks.filter(id => (id !== "photo" || showPhoto) && (!stats || showcaseOpen(id, stats.level?.level)));
    // A photo added after the page was set up goes under the favorite game.
    if (showPhoto && extras.spot === "photo" && !page.blocks.includes("photo")) page.blocks.splice(page.blocks[0] === "fav" ? 1 : 0, 0, "photo");
    if (!page.blocks.includes("memories")) page.notes = {};
    if (!own && !page.blocks.includes("fav")) page.own = null;
  }
  // A showcase still locked at this level is not shown (a stored one stays
  // stored and shows once the player reaches it).
  // A profile still on the column default never chose its sections; it gets
  // Your next game first (Build 1217J).
  const showcases = (String(profile.showcases ?? "record,form,badges") === "record,form,badges"
    ? NEVER_CHOSEN_SHOWCASES : parseShowcases(profile.showcases))
    .filter(id => !stats || showcaseOpen(id, stats.level?.level));
  return {
    pid: profile.public_id,
    role: roleFor(profile.public_id),
    name: shownName(profile, handle),
    chosenName: !!profile.display_name,
    handle,
    avatar: shownAvatar(profile.avatar, shown),
    frame: profile.frame,
    backdrop: pickFrom(BACKDROPS, profile.backdrop, "terminal"),
    ...extras,
    spot: extras.spot === "photo" && !showPhoto ? "" : extras.spot,
    ...(showPhoto ? { photo: { version: Number(photo.version), caption: photo.caption || "", ...(own ? { status: photo.status } : {}) } } : {}),
    team: profile.favorite_team || null,
    rival: profile.rival_team || null,
    topTeams: profile.top_teams ? parseTopTeams(profile.top_teams) || [] : [],
    potw: profile.potw || null,
    bio: profile.bio || "",
    cardLine: profile.card_line || "",
    homeCountry: profile.home_country || null,
    homeRegion: profile.home_region || null,
    picture: shown,
    ...(own && picture ? { pictureStatus: picture.status } : {}),
    // Kept out of sight while uploads are off; their owner can still remove them.
    ...(own && !FAN_UPLOADS.open && (picture || photo) ? { stored: { picture: !!picture, photo: !!photo } } : {}),
    showcases,
    page,
    // Followed teams reach others only while the fan shows that section; the
    // fan's own browser always gets them, to bring the list to a new device.
    ...(own ? { follows: profile.follow_teams == null ? null : parseFollows(profile.follow_teams) }
      : showcases.includes("follows") ? { follows: parseFollows(profile.follow_teams) } : {}),
    fanSince: profile.fan_since == null ? null : Number(profile.fan_since),
    memories: parseMemories(profile.memories) || [],
    badgesOff: !!profile.badges_off,
    private: !!profile.is_private,
    badgesChosen: profile.badge_pins != null,
    memberSince: Number(profile.created_at),
    lastSeen: Number(profile.last_seen_at),
    ...(stats ? { stats: { ...stats, badgesShown: shownBadges(profile, stats.badges || []) } } : {}),
  };
}

// What another player sees of a private profile: who it is, nothing more.
// No team, description, picks, level or badges (Build 1218B).
export function privateProfile(profile, handle, picture = null) {
  const shown = shownPicture(picture?.status === "approved" && picture.version);
  return {
    pid: profile.public_id,
    role: roleFor(profile.public_id),
    name: shownName(profile, handle),
    chosenName: !!profile.display_name,
    handle,
    avatar: shownAvatar(profile.avatar, shown),
    frame: profile.frame,
    picture: shown,
    private: true,
  };
}

// ---- Pictures (Build 1216J) ---------------------------------------------------
// The page crops and shrinks a picture to 256x256 and saves it as a JPEG; the
// server trusts none of that. It walks the JPEG's segments, insists on a real
// 256x256 baseline or progressive image, and drops every APPn and comment
// segment, so camera location and other metadata never get stored. Nothing
// here decodes pixels, so a crafted file is never rendered on the server.
export const PICTURE_SIZE = 256;
export const PICTURE_MAX_BYTES = 60000;
// The big spot's photo is wide, and small enough that thousands of them fit
// the free database.
export const PHOTO_WIDTH = 1200;
export const PHOTO_HEIGHT = 516;
export const PHOTO_MAX_BYTES = 150000;
export const cleanPhoto = buf => cleanJpeg(buf, PHOTO_WIDTH, PHOTO_HEIGHT, PHOTO_MAX_BYTES);

export function cleanJpeg(buf, width = PICTURE_SIZE, height = PICTURE_SIZE, maxBytes = PICTURE_MAX_BYTES) {
  if (!Buffer.isBuffer(buf) || buf.length < 200 || buf.length > maxBytes) return null;
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  if (buf[buf.length - 2] !== 0xff || buf[buf.length - 1] !== 0xd9) return null;
  const out = [buf.subarray(0, 2)];
  let i = 2, size = null;
  while (i < buf.length) {
    if (buf[i] !== 0xff) return null;
    const marker = buf[i + 1];
    if (marker === 0xff) { i += 1; continue; }
    if (marker === 0xd9) return null; // the end before any image data
    if (i + 4 > buf.length) return null;
    const len = buf.readUInt16BE(i + 2);
    if (len < 2 || i + 2 + len > buf.length) return null;
    const seg = buf.subarray(i, i + 2 + len);
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (len < 8) return null;
      size = { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    } else if (marker >= 0xc3 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return null; // lossless, arithmetic or hierarchical: not what a browser saves
    }
    if (marker === 0xda) {
      if (!size || size.w !== width || size.h !== height) return null;
      out.push(buf.subarray(i)); // scan data runs to the end marker
      return Buffer.concat(out);
    }
    const drop = (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe;
    if (!drop) out.push(seg);
    i += 2 + len;
  }
  return null;
}

export async function pictureRow(db, publicId) {
  return (await db.query(
    "SELECT status, version, uploaded_at FROM profile_pictures WHERE public_id=$1", [publicId]
  )).rows[0] || null;
}

export async function photoRow(db, publicId) {
  return (await db.query(
    "SELECT caption, status, version, uploaded_at FROM profile_photos WHERE public_id=$1", [publicId]
  )).rows[0] || null;
}
