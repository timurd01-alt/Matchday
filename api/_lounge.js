// The Lounge (Build 1222A): a fan's saved look, where they last sat, and who
// has been in lately. Every choice comes from the lists below, so nothing a
// player types is ever stored. The columns live on the profile row, so they
// move with a sign-in and go with a deleted profile.
import { lockedReason, shownName, shownPicture, shownAvatar, PUBLIC_ID_RE } from "./_profiles.js";

// A saved look stores each choice by its place in its list, so only ever add
// to the end of one, and add new lists after the last.
export const LOOK_LISTS = {
  style: ["bald", "buzz", "short", "spiky", "curls", "afro", "long", "bob", "pony", "bun", "mohawk", "locs", "fade", "pomp", "part", "slick", "topknot", "mullet", "shag", "bowl", "receding", "cornrows", "puffs", "pigtails", "braids", "bangs", "wavy", "ringlets", "crew", "temples", "waves", "twists", "pixie", "shoulder", "lowbun", "lowpony"],
  hair: ["black", "brown", "auburn", "blond", "silver", "red", "blue", "white", "green", "pink", "purple", "orange", "dark", "sandy", "ash", "copper"],
  skin: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15"],
  eyec: ["dark", "brown", "blue", "green", "gray", "violet", "amber", "teal", "red", "pink", "hazel", "honey", "ice", "navy"],
  beard: ["none", "stubble", "mustache", "goatee", "beard", "big", "trimmed", "salt", "handlebar", "strap", "burns", "soul"],
  beardc: ["auto", "black", "brown", "auburn", "blond", "silver", "red", "blue", "white", "green", "pink", "purple", "orange", "dark", "sandy", "ash", "copper"],
  hat: ["none", "cap", "backwards", "beanie", "headband", "visor", "bucket", "cowboy", "hardhat", "tophat", "helmet", "crown", "classic", "trucker", "cuffed", "striped", "flat", "trapper", "camo", "script", "rally", "dome", "durag", "fedora", "batting", "leather", "foamball", "foamhoop", "straw", "earband"],
  hatc: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  eyew: ["none", "glasses", "round", "shades", "aviators", "wrap", "half", "retro", "clear", "goggles", "shield", "square"],
  paint: ["none", "stripes", "halves", "band", "black", "dots", "full", "tiger", "whiskers", "bars", "freckles", "rosy"],
  ears: ["none", "hoops", "phones", "studs", "buds", "headset"],
  neck: ["none", "chain", "scarf", "medal", "beads", "lanyard", "bandana", "whistle", "net", "towel", "bigchain", "tags"],
  back: ["none", "pack", "cape", "wings", "sling", "flag", "batbag", "ballbag"],
  kit: ["plain", "stripe", "number", "sleeves", "sash", "hoops", "varsity", "tux", "gold", "tank", "hoodie", "flannel", "college", "crew", "football", "basketball", "satin", "windbreaker", "raglan", "zip", "polo", "denim", "overshirt", "vest", "bomber", "puffer", "blazer", "henley", "ringer", "baseball", "hockey", "ref", "shooting", "warmup", "pads", "rugby"],
  topc: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  trimc: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  legs: ["jeans", "slacks", "track", "shorts", "gym", "skirt", "joggers", "cargo", "ripped", "cords", "camo", "wide", "sweatshorts", "board", "football", "knickers", "tearaway", "leggings"],
  legc: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  shoes: ["sneakers", "hightops", "slides", "boots", "western", "runners", "retro", "canvas", "skate", "cleats", "slidesocks", "chelsea"],
  shoec: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  pet: ["none", "brown", "gray", "golden", "black", "spotted", "husky", "ginger", "midnight", "smoke", "siamese", "snowbun", "hazelbun", "fox", "arctic", "raccoon", "panda", "piglet", "spotpig", "duckling", "mallard", "penguin", "icepenguin", "turtle", "tortoise", "goat", "darkgoat", "gator", "whitegator"],
  eyesh: ["classic", "round", "tall", "wide", "sleepy", "sharp", "lashes", "dots", "almond", "hooded", "upturned", "downturned", "narrow", "bright", "tired", "focused"],
  browsh: ["classic", "straight", "arched", "angry", "worried", "none", "bushy", "thin", "slanted", "notched", "joined", "raised"],
  browc: ["auto", "black", "brown", "auburn", "blond", "silver", "red", "blue", "white", "green", "pink", "purple", "orange", "dark", "sandy", "ash", "copper"],
  nosesh: ["classic", "button", "straight", "wide", "pointed", "none", "broken", "flat", "upturned", "strong", "long", "round"],
  mouthsh: ["smirk", "smile", "grin", "flat", "frown", "open", "tongue", "lips", "guard", "gum", "half", "pout", "yell", "teeth", "toothpick", "wide"],
  mouthc: ["auto", "red", "pink", "purple", "orange", "blue", "brown", "black"],
  eyewc: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  paintc: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  earsc: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  neckc: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  backc: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  cardbg: ["plain", "stripes", "stadium", "court", "sunset", "night", "lockers", "pennants"],
  cardc: ["auto", "team", "trim", "red", "orange", "gold", "green", "teal", "sky", "blue", "navy", "purple", "pink", "white", "gray", "black", "brown", "tan", "maroon", "crimson", "forest", "olive", "cream", "charcoal", "royal", "copper"],
  pose: ["stand", "cheer", "wave", "toast", "five", "groan"],
  headsh: ["classic", "round", "oval", "square", "long", "heart", "diamond", "pear", "chisel", "slender", "broad", "vline", "soft", "angular", "blocky"],
  hold: ["none", "football", "basketball", "finger", "poms", "towel", "pennant", "cup", "helmet", "glove", "megaphone", "clipboard", "trophy", "popcorn", "sign", "cowbell"],
};
// Levels are the profile's own (300 XP each). Keep in step with LOUNGE_UNLOCKS
// in app-lounge.js; test_lounge.py compares the two.
export const LOUNGE_UNLOCKS = {
  "hat:cap": { level: 1 }, "hat:beanie": { level: 2 }, "hat:headband": { level: 3 }, "hat:backwards": { level: 3 },
  "hat:visor": { level: 4 }, "hat:bucket": { level: 5 }, "hat:cowboy": { level: 8 }, "hat:hardhat": { level: 9 },
  "hat:helmet": { level: 12 }, "hat:tophat": { level: 20 }, "hat:crown": { level: 30 },
  "kit:sleeves": { level: 1 }, "kit:sash": { level: 2 }, "kit:hoodie": { level: 3 }, "kit:hoops": { level: 4 },
  "kit:flannel": { level: 6 }, "kit:varsity": { level: 7 }, "kit:tux": { level: 15 }, "kit:gold": { level: 30 },
  "eyew:shades": { level: 2 }, "eyew:aviators": { level: 6 }, "eyew:wrap": { level: 9 },
  "ears:phones": { level: 6 }, "neck:scarf": { level: 4 }, "neck:chain": { level: 10 }, "neck:medal": { level: 16 },
  "back:pack": { level: 5 }, "back:cape": { level: 19 }, "back:wings": { level: 25 },
  "shoes:hightops": { level: 2 }, "shoes:boots": { level: 4 }, "shoes:western": { level: 8 },
  "pet:brown": { level: 23 }, "pet:gray": { level: 37 }, "pet:golden": { level: 95 },
  "pet:black": { level: 21 }, "pet:spotted": { level: 52 }, "pet:husky": { level: 67 }, "pet:ginger": { level: 15 },
  "pet:midnight": { level: 28 }, "pet:smoke": { level: 46 }, "pet:siamese": { level: 74 }, "pet:snowbun": { level: 19 },
  "pet:hazelbun": { level: 49 }, "pet:fox": { level: 40 }, "pet:arctic": { level: 78 }, "pet:raccoon": { level: 55 },
  "pet:panda": { level: 86 }, "pet:piglet": { level: 31 }, "pet:spotpig": { level: 61 }, "pet:duckling": { level: 17 },
  "pet:mallard": { level: 34 }, "pet:penguin": { level: 64 }, "pet:icepenguin": { level: 90 }, "pet:turtle": { level: 25 },
  "pet:tortoise": { level: 58 }, "pet:goat": { level: 43 }, "pet:darkgoat": { level: 70 }, "pet:gator": { level: 82 },
  "pet:whitegator": { level: 100 },
  "hat:cuffed": { level: 2 }, "hat:trucker": { level: 3 }, "hat:striped": { level: 4 }, "hat:flat": { level: 6 }, "hat:trapper": { level: 10 },
  "kit:denim": { level: 3 }, "kit:vest": { level: 4 }, "kit:windbreaker": { level: 5 }, "kit:satin": { level: 8 },
  "shoes:retro": { level: 3 },
  "hat:script": { level: 2 }, "hat:rally": { level: 5 }, "hat:dome": { level: 5 }, "hat:camo": { level: 4 }, "hat:fedora": { level: 9 },
  "kit:bomber": { level: 6 }, "kit:puffer": { level: 5 }, "kit:blazer": { level: 9 }, "kit:ref": { level: 4 }, "kit:hockey": { level: 7 }, "kit:pads": { level: 12 },
  "neck:beads": { level: 2 }, "neck:whistle": { level: 5 }, "neck:lanyard": { level: 7 },
  "back:sling": { level: 3 }, "back:flag": { level: 8 }, "shoes:chelsea": { level: 3 },
  "hat:batting": { level: 6 }, "hat:leather": { level: 11 }, "hat:foamball": { level: 7 }, "hat:foamhoop": { level: 7 },
  "eyew:shield": { level: 10 }, "ears:headset": { level: 9 }, "neck:net": { level: 18 }, "neck:bigchain": { level: 14 },
  "back:batbag": { level: 6 }, "back:ballbag": { level: 7 },
  "hold:finger": { level: 1 }, "hold:poms": { level: 2 }, "hold:pennant": { level: 2 }, "hold:sign": { level: 3 }, "hold:glove": { level: 4 },
  "hold:megaphone": { level: 5 }, "hold:cowbell": { level: 6 }, "hold:clipboard": { level: 7 }, "hold:helmet": { level: 10 }, "hold:trophy": { level: 24 },
};
export const LOOK_KEYS = Object.keys(LOOK_LISTS);
// Body, head and face sliders: eleven steps each, one character a slider.
export const SHAPE_KEYS = ["tall", "muscle", "weight", "shoulder", "arms", "legs", "hsize", "hwide", "hlong", "jaw", "neck", "ears", "eyes", "gap", "eyey", "brow", "nose", "mouth"];
const SHAPE_RE = /^[0-9a]{18}$/;
// What a fan's card shows, one 1 or 0 each: description, team, picks, fan
// since, last visit, badges.
const SHOW_RE = /^[01]{6}$/;
// Numbers with a meaning nobody should wear by accident or on purpose.
export const NUMBERS_OFF = new Set([69, 88]);
export const SEAT_RE = /^(t[1-4]:[0-5]|couch:[0-2]|bar:[0-4])$/;
// The rooms: "" is the Matchday bar, the rest are the conferences. Keep in step
// with LEAGUES in app-lounge.js; test_lounge.py compares the two.
export const ROOMS = new Set(["", "SEC", "BIG TEN", "BIG 12", "ACC", "PAC-12", "BIG EAST", "AMERICAN", "MOUNTAIN WEST", "SUN BELT", "MAC", "CUSA", "A-10", "AMERICA EAST", "ASUN", "BIG SKY", "BIG SOUTH", "BIG WEST", "CAA", "HORIZON", "IVY LEAGUE", "MAAC", "MEAC", "MVC", "NEC", "OVC", "PATRIOT", "SOCON", "SOUTHLAND", "SUMMIT", "SWAC", "UAC", "WCC"]);
// A Watch Party (app-watch.js) is a room too, named by its game, the same id the
// scores use. Nobody types one: the page sends the game it shows.
export const GAME_ROOM_RE = /^(cfbd|cbbd)-\d{1,11}$/;
export const isRoom = room => ROOMS.has(room) || GAME_ROOM_RE.test(room);
// A page in the room says so once a minute, so two missed calls means gone.
export const HERE_MS = 150000, REGULARS_MAX = 200;
// A bar has 22 seats, so everyone inside can sit down and be seen. A game's
// Watch Party has no limit: it is one room for everyone watching that game.
export const ROOM_MAX = 20;

export async function ensureLoungeSchema(db) {
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lounge_look VARCHAR(80)");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lounge_seat VARCHAR(8)");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lounge_room VARCHAR(16) NOT NULL DEFAULT ''");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lounge_at BIGINT");
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS lounge_hidden BOOLEAN NOT NULL DEFAULT false");
}

const BASE = { style: "short", hair: "brown", skin: "2", eyec: "dark", beard: "none", beardc: "auto", hat: "none", hatc: "auto", eyew: "none", paint: "none", ears: "none", neck: "none", back: "none", kit: "plain", topc: "auto", trimc: "auto", legs: "jeans", legc: "auto", shoes: "sneakers", shoec: "auto", pet: "none", eyesh: "classic", browsh: "classic", browc: "auto", nosesh: "classic", mouthsh: "smirk", mouthc: "auto", eyewc: "auto", paintc: "auto", earsc: "auto", neckc: "auto", backc: "auto", cardbg: "plain", cardc: "auto", pose: "stand", headsh: "classic", hold: "none", num: 12, shape: "555555555555555555", show: "111111" };
// A look from before the character creator had six parts, with hats among the
// hair and one extra. It becomes the same outfit in the new parts.
const OLD_KEYS = ["style", "hair", "skin", "extra", "kit", "pet"];
const OLD_EXTRA = { glasses: ["eyew", "glasses"], shades: ["eyew", "shades"], paint: ["paint", "stripes"], beard: ["beard", "beard"], scarf: ["neck", "scarf"], chain: ["neck", "chain"], headphones: ["ears", "phones"], cape: ["back", "cape"] };
function fromOld({ style, extra, hair, skin, kit, pet, num }) {
  const look = { ...BASE, hair, skin, kit, pet, num };
  if (LOOK_LISTS.style.includes(style)) look.style = style;
  else if (LOOK_LISTS.hat.includes(style)) look.hat = style;
  else return null;
  if (Object.hasOwn(OLD_EXTRA, extra)) look[OLD_EXTRA[extra][0]] = OLD_EXTRA[extra][1];
  else if (extra !== "none") return null;
  return look;
}

// Every choice, the sliders and the number from a request, or null if any part
// is not on its list.
export function cleanLook(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const from = raw.shape === undefined && raw.extra !== undefined ? fromOld(raw) : raw;
  if (!from) return null;
  const look = {};
  for (const key of LOOK_KEYS) {
    // A look saved, or a page opened, before one of these lists existed has none.
    const value = String(from[key] ?? (key === "headsh" || key === "hold" ? BASE[key] : ""));
    if (!LOOK_LISTS[key].includes(value)) return null;
    look[key] = value;
  }
  const num = Number(from.num);
  if (!Number.isInteger(num) || num < 0 || num > 99 || NUMBERS_OFF.has(num)) return null;
  look.num = num;
  if (typeof from.shape !== "string" || !SHAPE_RE.test(from.shape)) return null;
  look.shape = from.shape;
  if (typeof from.show !== "string" || !SHOW_RE.test(from.show)) return null;
  look.show = from.show;
  return look;
}
// "2.<a character a choice>.<sliders>.<number>.<card>": 68 characters, so it fits the
// column the older looks were saved in.
export const packLook = look => ["2", LOOK_KEYS.map(key => LOOK_LISTS[key].indexOf(look[key]).toString(36)).join(""), look.shape, look.num, look.show].join(".");
export function unpackLook(text) {
  const parts = String(text || "").split(".");
  if (parts[0] === "2") {
    if (parts.length !== 5 || parts[1].length > LOOK_KEYS.length || parts[1].length < LOOK_KEYS.length - 2 || !/^\d{1,2}$/.test(parts[3])) return null;
    return cleanLook({ ...Object.fromEntries(LOOK_KEYS.slice(0, parts[1].length).map((key, i) => [key, LOOK_LISTS[key][parseInt(parts[1][i], 36)]])), shape: parts[2], num: parts[3], show: parts[4] });
  }
  if (parts.length !== OLD_KEYS.length + 1) return null;
  return cleanLook({ ...Object.fromEntries(OLD_KEYS.map((key, i) => [key, parts[i]])), num: parts[OLD_KEYS.length] });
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

// Who is in the rooms right now: everyone who pressed Join Lounge and has not
// left. A private profile or one that turned this off is never listed.
export async function loungeHere(db, ownerId, body, now = Date.now()) {
  if (body?.left === true) {
    await db.query("UPDATE profiles SET lounge_at=NULL, lounge_seat=NULL WHERE owner_id=$1", [ownerId]);
    return { status: 200, payload: { ok: true } };
  }
  const seat = String(body?.seat ?? ""), room = String(body?.room ?? "");
  if (seat && !SEAT_RE.test(seat)) return { status: 400, payload: { ok: false, field: "seat", error: "Pick a seat in the room." } };
  if (!isRoom(room)) return { status: 400, payload: { ok: false, field: "room", error: "Pick a room from the list." } };
  const save = "UPDATE profiles SET lounge_seat=$2, lounge_at=$3, lounge_room=$4 WHERE owner_id=$1", values = [ownerId, seat || null, now, room];
  if (GAME_ROOM_RE.test(room)) {
    await db.query(save, values);
    return { status: 200, payload: { ok: true } };
  }
  // Still inside: the place is theirs, however full the bar is.
  const stayed = await db.query(`${save} AND lounge_room=$4 AND lounge_at > $5 RETURNING owner_id`, [...values, now - HERE_MS]);
  if (stayed.rows[0]) return { status: 200, payload: { ok: true } };
  // Coming in. One at a time for each bar, so two fans never share the last
  // place. Fans who chose not to be shown take a place too.
  await db.query("BEGIN");
  try {
    await db.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`lounge:${room}`]);
    const inside = Number((await db.query("SELECT COUNT(*) AS n FROM profiles WHERE lounge_room=$1 AND lounge_at > $2 AND owner_id <> $3", [room, now - HERE_MS, ownerId])).rows[0].n);
    if (inside < ROOM_MAX) await db.query(save, values);
    await db.query("COMMIT");
    if (inside >= ROOM_MAX) return { status: 409, payload: { ok: false, full: true, error: "This bar is full right now." } };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
  return { status: 200, payload: { ok: true } };
}
export async function loungeRegulars(db, handleOf, now = Date.now()) {
  const rows = (await db.query(
    `SELECT p.public_id, p.display_name, p.handle, a.handle AS account_handle, p.favorite_team,
            p.lounge_look, p.lounge_seat, p.lounge_room, p.avatar, p.frame, pp.version AS picture_version
     FROM profiles p LEFT JOIN accounts a ON a.owner_key = p.owner_id
     LEFT JOIN profile_pictures pp ON pp.public_id = p.public_id AND pp.status = 'approved'
     WHERE p.lounge_at > $1 AND NOT p.is_private AND NOT p.lounge_hidden
     ORDER BY p.lounge_at DESC LIMIT ${REGULARS_MAX}`, [now - HERE_MS]
  )).rows;
  const full = (await db.query(`SELECT lounge_room FROM profiles WHERE lounge_at > $1 GROUP BY lounge_room HAVING COUNT(*) >= ${ROOM_MAX}`, [now - HERE_MS])).rows;
  return {
    ok: true, full: full.map(row => row.lounge_room).filter(room => !GAME_ROOM_RE.test(room)),
    regulars: rows.filter(row => PUBLIC_ID_RE.test(row.public_id)).map(row => ({
      pid: row.public_id, name: shownName(row, handleOf(row.account_handle || row.handle)),
      team: row.favorite_team || null, look: unpackLook(row.lounge_look), seat: row.lounge_seat || "", room: isRoom(row.lounge_room) ? row.lounge_room : "",
      // Their profile picture, once approved; the same rule as the Fans page.
      avatar: shownAvatar(row.avatar, shownPicture(row.picture_version)), frame: row.frame,
      picture: shownPicture(row.picture_version),
    })),
  };
}
export const loungeMe = (profile, stats) => ({
  look: unpackLook(profile.lounge_look), hidden: !!profile.lounge_hidden, private: !!profile.is_private,
  team: profile.favorite_team || null, level: stats?.level || null,
});
