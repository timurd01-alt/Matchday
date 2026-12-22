// The Lounge (Build 1222A): a fan's saved look, where they last sat, and who
// has been in lately. Every choice comes from the lists below, so nothing a
// player types is ever stored. The columns live on the profile row, so they
// move with a sign-in and go with a deleted profile.
import { lockedReason, shownName, PUBLIC_ID_RE } from "./_profiles.js";

export const LOOK_LISTS = {
  style: ["spiky", "curls", "long", "buzz", "bun", "cap", "beanie", "headband", "bucket", "cowboy", "helmet", "crown"],
  hair: ["black", "brown", "auburn", "blond", "silver", "red", "blue"],
  skin: ["1", "2", "3", "4", "5", "6"],
  extra: ["none", "glasses", "paint", "beard", "shades", "scarf", "headphones", "chain", "cape"],
  kit: ["plain", "stripe", "number", "sleeves", "sash", "hoops", "varsity", "tux", "gold"],
  pet: ["none", "brown", "gray", "golden"],
};
// Levels are the profile's own (300 XP each). Keep in step with LOUNGE_UNLOCKS
// in app-lounge.js; test_lounge.py compares the two.
export const LOUNGE_UNLOCKS = {
  "style:cap": { level: 1 }, "style:beanie": { level: 2 }, "style:headband": { level: 3 },
  "style:bucket": { level: 5 }, "style:cowboy": { level: 8 }, "style:helmet": { level: 12 }, "style:crown": { level: 30 },
  "kit:sleeves": { level: 1 }, "kit:sash": { level: 2 }, "kit:hoops": { level: 4 },
  "kit:varsity": { level: 7 }, "kit:tux": { level: 15 }, "kit:gold": { level: 30 },
  "extra:shades": { level: 2 }, "extra:scarf": { level: 4 }, "extra:headphones": { level: 6 },
  "extra:chain": { level: 10 }, "extra:cape": { level: 19 },
  "pet:brown": { level: 5 }, "pet:gray": { level: 10 }, "pet:golden": { level: 30 },
};
export const LOOK_KEYS = ["style", "hair", "skin", "extra", "kit", "pet"];
// Numbers with a meaning nobody should wear by accident or on purpose.
export const NUMBERS_OFF = new Set([69, 88]);
export const SEAT_RE = /^(t[1-4]:[0-5]|couch:[0-2]|bar:[0-4])$/;
// The rooms: "" is the Matchday bar, the rest are the conferences. Keep in step
// with LEAGUES in app-lounge.js; test_lounge.py compares the two.
export const ROOMS = new Set(["", "SEC", "BIG TEN", "BIG 12", "ACC", "PAC-12", "BIG EAST", "AMERICAN", "MOUNTAIN WEST", "SUN BELT", "MAC", "CUSA", "A-10", "AMERICA EAST", "ASUN", "BIG SKY", "BIG SOUTH", "BIG WEST", "CAA", "HORIZON", "IVY LEAGUE", "MAAC", "MEAC", "MVC", "NEC", "OVC", "PATRIOT", "SOCON", "SOUTHLAND", "SUMMIT", "SWAC", "UAC", "WCC"]);
export const REGULAR_DAYS = 14, REGULARS_MAX = 200;

export async function ensureLoungeSchema(db) {
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lounge_look VARCHAR(80)");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lounge_seat VARCHAR(8)");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lounge_room VARCHAR(16) NOT NULL DEFAULT ''");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lounge_at BIGINT");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lounge_hidden BOOLEAN NOT NULL DEFAULT false");
}

// {style,hair,skin,extra,kit,pet,num} from a request, or null if any part is
// not on its list.
export function cleanLook(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const look = {};
  for (const key of LOOK_KEYS) {
    const value = String(raw[key] ?? "");
    if (!LOOK_LISTS[key].includes(value)) return null;
    look[key] = value;
  }
  const num = Number(raw.num);
  if (!Number.isInteger(num) || num < 0 || num > 99 || NUMBERS_OFF.has(num)) return null;
  look.num = num;
  return look;
}
export const packLook = look => [...LOOK_KEYS.map(key => look[key]), look.num].join(".");
export function unpackLook(text) {
  const parts = String(text || "").split(".");
  if (parts.length !== LOOK_KEYS.length + 1) return null;
  return cleanLook({ ...Object.fromEntries(LOOK_KEYS.map((key, i) => [key, parts[i]])), num: parts[LOOK_KEYS.length] });
}
// Why a look cannot be worn at these stats, or null. An item already worn
// stays, as on the profile.
export function lookLocked(look, worn, stats) {
  for (const key of LOOK_KEYS) {
    if (worn && worn[key] === look[key]) continue;
    const why = lockedReason(`${key}:${look[key]}`, stats, LOUNGE_UNLOCKS);
    if (why) return { field: key, error: why };
  }
  return null;
}

// Who has sat down lately. A private profile or one that turned this off is
// never listed, and the time is given as a day, not a moment.
export async function loungeRegulars(db, handleOf, now = Date.now()) {
  const rows = (await db.query(
    `SELECT p.public_id, p.display_name, p.handle, a.handle AS account_handle, p.favorite_team,
            p.lounge_look, p.lounge_seat, p.lounge_room, p.lounge_at
     FROM profiles p LEFT JOIN accounts a ON a.owner_key = p.owner_id
     WHERE p.lounge_at > $1 AND p.lounge_seat IS NOT NULL AND NOT p.is_private AND NOT p.lounge_hidden
     ORDER BY p.lounge_at DESC LIMIT ${REGULARS_MAX}`, [now - REGULAR_DAYS * 86400000]
  )).rows;
  return {
    ok: true,
    regulars: rows.filter(row => PUBLIC_ID_RE.test(row.public_id)).map(row => ({
      pid: row.public_id, name: shownName(row, handleOf(row.account_handle || row.handle)),
      team: row.favorite_team || null, look: unpackLook(row.lounge_look), seat: row.lounge_seat, room: ROOMS.has(row.lounge_room) ? row.lounge_room : "",
      day: new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(Number(row.lounge_at))),
    })),
  };
}
export const loungeMe = (profile, stats) => ({
  look: unpackLook(profile.lounge_look), hidden: !!profile.lounge_hidden, private: !!profile.is_private,
  team: profile.favorite_team || null, level: stats?.level || null,
});
