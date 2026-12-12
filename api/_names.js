// Display names people choose for their profile (Build 1211N).
//
// Until now every name on Matchday was drawn from a fixed list, because a
// public board with typed names invites offensive ones. The owner asked for
// chosen names with a safeguard, so this is the safeguard. It is deliberately
// plain JavaScript with no imports: the API uses it, and the tests (and a
// browser, where Node is unavailable) can load the same file.
//
// Three layers, cheapest first:
//   1. Shape. 3-20 characters of letters, digits, spaces and _ . - ' with at
//      least two letters. No emoji or look-alike Unicode, which is the usual
//      way round a word list.
//   2. Reserved words. Nobody may pose as the site or its staff.
//   3. Slurs and sexual terms, matched after undoing the usual disguises:
//      case, digits and symbols standing in for letters (n1gg3r, f@g),
//      separators (n.i.g.g.e.r) and doubled letters (fagggot).
//
// Two strengths of match, because a word list cannot tell context apart:
// STRICT terms are refused anywhere inside the name, since no real word
// contains them; WORD terms are refused only as a whole word, because they
// also sit inside ordinary names (Hancock, Dickerson, Analytics, therapist,
// torpedo, crisis, raccoon).
//
// This is a floor, not moderation. A determined person will find a name no
// list anticipates; the server keeps every name change rate-limited and a
// name can always be cleared (see clearProfileName in _profiles.js).

export const NAME_MIN = 3;
export const NAME_MAX = 20;
const SHAPE_RE = /^[A-Za-z0-9 _.'-]+$/;

// Refused anywhere in the squashed name.
const STRICT = [
  "nigger", "nigga", "niggah", "nigguh", "nigg", "faggot", "fagot", "faggit", "fagget",
  "retard", "tranny", "trannie", "shemale", "chink", "gook", "wetback", "beaner", "spick",
  "raghead", "towelhead", "sandnigger", "kyke", "heeb", "zipperhead", "coonass", "porchmonkey",
  "junglebunny", "jigaboo", "jiggaboo", "darkie", "golliwog", "pickaninny", "halfbreed",
  "hitler", "nazi", "heilhitler", "siegheil", "kkk", "whitepower", "whitepride", "1488",
  "gaschamber", "holocaust", "genocide", "molest", "lolicon",
  "fuck", "fuk", "fck", "phuck", "motherfu", "shit", "bitch", "biatch", "whore", "slut",
  "cunt", "twat", "pussy", "penis", "vagina", "dildo", "blowjob", "handjob", "cumshot",
  "jizz", "cumlord", "cumslut", "cumdump", "porn", "hentai", "bukkake", "orgasm", "masturbat", "jerkoff", "jackoff",
  "asshole", "arsehole", "dickhead", "cocksuck", "titties", "boobs", "nudes", "sexy",
  "killyourself", "suicide", "terrorist",
];
// Refused as a whole word (or a whole word plus "s").
const WORD = [
  "fag", "fags", "coon", "spic", "kike", "dyke", "homo", "nig", "jap", "paki", "wop", "dago",
  "chinaman", "gypsy", "cracker", "honky", "redskin", "squaw", "injun", "mong", "spaz",
  "cum", "cock", "dick", "tit", "tits", "ass", "arse", "rape", "raped", "sex", "nude", "milf",
  "hoe", "thot", "skank", "slag", "wank", "wanker", "prick", "bastard", "damn", "piss",
  "nazis", "kys", "kill", "negro", "negroes", "rapist", "pedo", "paedo", "anal", "isis",
];
// Nobody may pose as the site or its people.
const RESERVED_STRICT = ["matchday", "matchdayterminal", "trdlab", "administrator", "admin", "moderator", "official"];
const RESERVED_WORD = ["mod", "mods", "staff", "support", "system", "owner", "founder", "team matchday"];

const LEET = { "0": "o", "1": "i", "2": "z", "3": "e", "4": "a", "5": "s", "6": "g", "7": "t", "8": "b", "9": "g", "@": "a", "$": "s", "!": "i", "|": "i", "+": "t" };

function deleet(text) {
  return [...String(text).toLowerCase()].map(ch => LEET[ch] || ch).join("");
}
const lettersOnly = text => text.replace(/[^a-z]/g, "");
const undouble = text => text.replace(/(.)\1+/g, "$1");

// Squashed forms the STRICT list is checked against: with and without the
// digit mapping (so "1488" and "kys" survive), and with doubled letters both
// kept and collapsed (so "fagggot" and "nigger" both meet their entries).
function squashedForms(name) {
  const plain = String(name).toLowerCase();
  const forms = new Set();
  for (const base of [lettersOnly(deleet(plain)), plain.replace(/[^a-z0-9]/g, "")]) {
    forms.add(base);
    forms.add(undouble(base));
  }
  return [...forms].filter(Boolean);
}
// Whole words: split on anything that is not a letter, before and after the
// digit mapping, so "dick 22" and "d1ck" are both a word "dick".
function wordForms(name) {
  const plain = String(name).toLowerCase();
  const words = new Set();
  for (const text of [plain, deleet(plain)]) {
    for (const word of text.split(/[^a-z]+/)) {
      if (!word) continue;
      words.add(word);
      words.add(undouble(word));
    }
  }
  return words;
}

function hits(name, strict, word) {
  const squashed = squashedForms(name);
  const collapsed = undouble;
  // Like with like: a collapsed form against a collapsed term, so "niiigger"
  // and "fagggot" meet their entries without every double letter matching.
  // A collapsed term shorter than four letters ("kkk" -> "k") would match
  // nearly anything, so short ones are only checked as written.
  const collapsedTerm = term => { const c = collapsed(term); return c.length >= 4 ? c : ""; };
  if (strict.some(term => squashed.some(form => form.includes(term)
    || (form === undouble(form) && collapsedTerm(term) && form.includes(collapsedTerm(term)))))) return true;
  const words = wordForms(name);
  const joined = String(name).toLowerCase().replace(/[^a-z]+/g, " ").trim();
  return word.some(term => term.includes(" ")
    ? joined === term
    : words.has(term) || words.has(term + "s") || words.has(collapsed(term)));
}

// For other short strings that reach the page (a team name the browser
// sends): true when the text holds a refused or reserved term.
export function isOffensive(text) {
  return hits(text, STRICT, WORD) || hits(text, RESERVED_STRICT, []);
}

// Collapses runs of spaces and trims; everything else is kept as typed.
export function tidyName(raw) {
  return String(raw ?? "").replace(/\s+/g, " ").trim();
}

// Lower-case, separators dropped: "Big Red" and "big_red" are one name, so two
// people cannot hold names that only differ in punctuation.
export function nameKey(name) {
  return tidyName(name).toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Returns { ok: true, name } or { ok: false, reason }. Reasons are written to
// be shown as they are.
export function checkName(raw) {
  const name = tidyName(raw);
  if (name.length < NAME_MIN || name.length > NAME_MAX) {
    return { ok: false, reason: `Names are ${NAME_MIN} to ${NAME_MAX} characters.` };
  }
  if (!SHAPE_RE.test(name)) {
    return { ok: false, reason: "Use letters, numbers, spaces and _ . - ' only." };
  }
  if ((name.match(/[A-Za-z]/g) || []).length < 2) {
    return { ok: false, reason: "Use at least two letters." };
  }
  if (/[_.'-]{2,}/.test(name)) {
    return { ok: false, reason: "That name isn't allowed. Try another." };
  }
  if (hits(name, RESERVED_STRICT, RESERVED_WORD)) {
    return { ok: false, reason: "That name is reserved. Try another." };
  }
  if (hits(name, STRICT, WORD)) {
    return { ok: false, reason: "That name isn't allowed. Try another." };
  }
  return { ok: true, name };
}
