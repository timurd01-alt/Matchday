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
  "fvck", "fcuk", "fukk", "biotch", "nibba", "niqqa", "niqq", "kneegrow", "unaliveyourself", "neckyourself",
  "killyourself", "killurself", "killyoself", "hangyourself", "hangurself", "drinkbleach", "suicide", "terrorist",
];
// Refused as a whole word (or a whole word plus "s").
const WORD = [
  "fag", "fags", "coon", "spic", "kike", "dyke", "homo", "nig", "jap", "paki", "wop", "dago",
  "chinaman", "gypsy", "cracker", "honky", "redskin", "squaw", "injun", "mong", "spaz",
  "cum", "cock", "dick", "tit", "tits", "ass", "arse", "rape", "raped", "sex", "nude", "milf",
  "hoe", "thot", "skank", "slag", "wank", "wanker", "prick", "bastard", "damn", "piss",
  "fgt", "azz", "nazis", "kys", "kill", "negro", "negroes", "rapist", "pedo", "paedo", "anal", "isis",
];
// Nobody may pose as the site or its people.
const RESERVED_STRICT = ["matchday", "matchdayterminal", "platform26", "trdlab", "administrator", "admin", "moderator", "official"];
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

// ---- Descriptions (Build 1216H) ----------------------------------------------
// A short line about yourself on your profile: the second typed thing, so it
// meets the same lists as names, word by word. A whole sentence cannot be
// squashed into one string the way a name is ("class hit" would read as a
// slur), so each word is checked on its own, and runs of single letters
// ("f u c k") are joined back into the word they spell. Links, emails,
// @handles and phone numbers are refused outright: they are how spam and
// strangers asking for contact get in.
export const BIO_MAX = 160;
const BIO_SHAPE_RE = /^[A-Za-z0-9 .,!?'"&()#:;\/+%-]*$/;
const LINK_RE = /(https?:|www\.|\.(com|net|org|io|gg|co|me|tv|xyz|app|dev|ly|us|uk|info|biz|link|site|online|club|shop|live|fun|gl|to|cc)\b|discord|snapchat|onlyfans|telegram|whatsapp)/i;
const PHONE_RE = /(\d[\s.()-]*){7,}/;

export function tidyBio(raw) {
  return String(raw ?? "").replace(/\s+/g, " ").trim();
}

function bioWords(bio) {
  const tokens = bio.split(" ").filter(Boolean);
  const out = [...tokens];
  // Join runs of one-character tokens: "f u c k" -> "fuck".
  let run = [];
  for (const token of [...tokens, ""]) {
    if (token.replace(/[^A-Za-z0-9@$!|+]/g, "").length === 1) { run.push(token); continue; }
    if (run.length >= 2) out.push(run.join(""));
    run = [];
  }
  return out;
}

// The big line on a fan card (Build 1223J): the player's own words in place of
// their team's name. Same checks as a description, only shorter.
export const CARD_LINE_MAX = 30;
export function checkCardLine(raw) {
  const line = tidyBio(raw);
  if (line.length > CARD_LINE_MAX) return { ok: false, reason: `The card line is up to ${CARD_LINE_MAX} characters.` };
  const seen = checkBio(line);
  if (!seen.ok) return { ok: false, reason: seen.reason.replace("That description", "That line") };
  return { ok: true, line };
}

// The words under a fan's own photo (Build 1229Z): the same checks again.
export const CAPTION_MAX = 40;
export function checkCaption(raw) {
  const caption = tidyBio(raw);
  if (caption.length > CAPTION_MAX) return { ok: false, reason: `Captions are up to ${CAPTION_MAX} characters.` };
  const seen = checkBio(caption);
  if (!seen.ok) return { ok: false, reason: seen.reason.replace("That description", "That caption") };
  return { ok: true, caption };
}

// Returns { ok: true, bio } (bio "" clears it) or { ok: false, reason }.
export function checkBio(raw) {
  const bio = tidyBio(raw);
  if (!bio) return { ok: true, bio: "" };
  if (bio.length > BIO_MAX) return { ok: false, reason: `Descriptions are up to ${BIO_MAX} characters.` };
  if (bio.includes("@") || LINK_RE.test(bio)) return { ok: false, reason: "Links, emails and @handles aren't allowed." };
  if (!BIO_SHAPE_RE.test(bio)) return { ok: false, reason: "Use letters, numbers, spaces and simple punctuation only." };
  if (PHONE_RE.test(bio)) return { ok: false, reason: "Phone numbers aren't allowed." };
  if (extreme(bio) || bioWords(bio).some(word => hits(word, STRICT, WORD))) {
    return { ok: false, reason: "That description isn't allowed. Try different words." };
  }
  if (hits(bio, [], WORD)) return { ok: false, reason: "That description isn't allowed. Try different words." };
  return { ok: true, bio };
}

// ---- Debate text (Build 1217Q) -------------------------------------------------
// Debate questions, sides, takes and replies meet the description rules word
// by word, at their own lengths. Two differences: curly quotes and dashes are
// allowed (people paste them), and only a real phone shape is refused, since a
// take is full of years and scores ("2010-2019", "35-14, 42-3").
const TEXT_SHAPE_RE = /^[A-Za-z0-9 .,!?'"&()#:;\/+%\-\u2018\u2019\u201c\u201d\u2013\u2014\n]*$/;
const TEXT_PHONE_RE = /(\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b|\d{10,})/;

export function tidyText(raw) {
  return String(raw ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n")
    .split("\n").map(line => line.trim()).join("\n").trim();
}

// Everyday swearing (Build 1223G, owner 2026-12-21). Takes and replies may use
// it: the server sends it starred out, and a reader who turns the censor off in
// their settings sees it as written. Only these words are allowed through;
// slurs, hate, threats and sexual language are refused whatever the setting.
const SWEAR_RE = /^(?:(?:mother|mutha|cluster|mind|un)?fuck(?:s|ed|er|ers|in|ing|face|up|ups|ery)?|(?:bull|horse|bat|ape|dip|dog|chicken)?shit(?:s|ty|tier|tiest|ting|show|shows|head|heads|hole|holes|load|storm)?|bitch(?:es|ed|in|ing|y)?|(?:dumb|jack)?ass(?:es)?|(?:ass|arse)holes?|arse|(?:god)?damn(?:ed|it)?|dammit|dick(?:s|head|heads)?|pricks?|bastards?|piss(?:ed|es|er|ing)?)$/;
function isSwear(word) {
  const w = String(word).toLowerCase();
  if (!/[a-z]/.test(w)) return false;
  return [w, deleet(w)].some(form => SWEAR_RE.test(form) || SWEAR_RE.test(undouble(form)));
}
function eachSwear(text, change) {
  return String(text ?? "").replace(/[A-Za-z0-9]+/g, (word, at, all) =>
    // "Dick Vitale" is a name.
    isSwear(word) && !(word === "Dick" && /^ [A-Z][a-z]/.test(all.slice(at + 4))) ? change(word) : word);
}
// The same length as the original, so a shortened excerpt lines up.
export const maskSwears = text => eachSwear(text, word => word[0] + "*".repeat(word.length - 1));
const withoutSwears = text => eachSwear(text, () => "word").replace(/\bDick(?= [A-Z][a-z])/g, "word");

// Extremist slogans and calls to kill a people. Whole phrases, so a history
// topic that names a war or a regime is not one.
const EXTREME_RE = /\b(?:(?:death to|gas|kill|exterminate|lynch|hang)(?: all)?(?: the| of the)? (?:jews?|blacks|muslims?|gays|mexicans|asians|arabs|immigrants|hindus|sikhs)|hitler (?:was right|did nothing wrong|was a hero)|(?:heil|hail) hitler|sieg heil|blood and soil|white (?:power|pride|genocide)|jews will not replace us|you will not replace us|gas chambers? for|(?:join|support|praise|long live) (?:isis|al qaeda|the kkk|the nazis))\b/;
const extreme = text => [String(text).toLowerCase(), deleet(text)].some(t => EXTREME_RE.test(t.replace(/[^a-z]+/g, " ")));

// Returns { ok: true, text } or { ok: false, reason }. With swearing: true the
// words in SWEAR_RE pass; everything else is held to the same lists.
export function checkText(raw, { min = 1, max = 600, what = "That", swearing = false } = {}) {
  const text = tidyText(raw);
  if (text.length < min) return { ok: false, reason: `${what} needs at least ${min} characters.` };
  if (text.length > max) return { ok: false, reason: `${what} is up to ${max} characters.` };
  if (text.includes("@") || LINK_RE.test(text)) return { ok: false, reason: "Links, emails and @handles aren't allowed." };
  if (!TEXT_SHAPE_RE.test(text)) return { ok: false, reason: "Use letters, numbers, spaces and simple punctuation only." };
  if (TEXT_PHONE_RE.test(text)) return { ok: false, reason: "Phone numbers aren't allowed." };
  const flat = text.replace(/\n/g, " ");
  const severity = textSeverity(flat);
  const refused = body => bioWords(body).some(word => hits(word, STRICT, WORD)) || hits(body, [], WORD) || splitHit(body, JOIN_TERMS) || reversedHit(body);
  const clean = severity !== "severe" && !refused(withoutSwears(flat));
  if (!clean) return { ok: false, reason: `${what} isn't allowed. Try different words.`, severity };
  if (!swearing && refused(flat)) return { ok: false, reason: `${what} can't include swearing. That's only for takes and replies.`, severity };
  return { ok: true, text };
}

// Talk strikes (Build 1217X, owner 2026-12-17): how bad refused text was.
// "severe" -- slurs, hate slogans, telling someone to kill themselves, the
// sexual abuse of children, extremist slogans -- stops the writer at once.
// "minor" -- crude and sexual words -- is a strike; three stop the writer.
// Everyday swearing is not a strike (see SWEAR_RE). "none" is refused
// but costs nothing, because those words have honest uses in sports talk
// ("kill the clock", a history topic). Only these lists decide; a fan is
// never stopped for a word that is not in them.
const SEVERE_STRICT = [
  "nigger", "nigga", "niggah", "nigguh", "nigg", "faggot", "fagot", "faggit", "fagget",
  "tranny", "trannie", "chink", "gook", "wetback", "beaner", "spick", "raghead", "towelhead",
  "sandnigger", "kyke", "zipperhead", "coonass", "porchmonkey", "junglebunny", "jigaboo", "jiggaboo",
  "pickaninny", "nibba", "niqqa", "niqq", "kneegrow", "unaliveyourself", "neckyourself", "killurself", "killyoself", "hangyourself", "hangurself", "drinkbleach", "darkie", "golliwog", "heeb", "halfbreed", "shemale", "heilhitler", "siegheil", "whitepower", "1488", "gaschamber", "killyourself",
  "molest", "lolicon",
];
const SEVERE_WORD = ["fgt", "fag", "fags", "coon", "spic", "kike", "kys", "pedo", "paedo", "rapist"];
const NO_STRIKE_STRICT = ["hitler", "nazi", "holocaust", "genocide", "suicide", "terrorist", "sexy", "boobs"];
const NO_STRIKE_WORD = ["kill", "damn", "nazis", "isis", "gypsy", "cracker", "jap", "mong", "homo", "sex", "hoe", "prick", "bastard", "piss", "redskin"];

// A word broken by spaces ("fu ck", "nig ger", "kill your self"): two or three
// neighbouring pieces joined, and a term counts only when the joined text
// starts with it, so "raccoon ass" is not read as one word. Checked only for
// slurs, self-harm phrases and the strongest swearing, where a false match
// across two honest words is very unlikely.
const JOIN_CRUDE = ["whore", "slut", "cunt", "cocksuck"];
const JOIN_SWEARS = ["fuck", "fuk", "phuck", "motherfu", "shit", "bitch", "biatch", "whore", "slut", "cunt", "asshole", "dickhead", "cocksuck"];
function reversedHit(flat) {
  return String(flat).toLowerCase().split(/\s+/).map(p => lettersOnly(deleet(p))).filter(p => p.length >= 5)
    .some(p => { const r = [...p].reverse().join(""); return SEVERE_STRICT.some(t => t.length >= 5 && (r.includes(t) || undouble(r).includes(undouble(t)))); });
}
function splitHit(flat, terms) {
  const pieces = String(flat).toLowerCase().split(/\s+/).filter(Boolean)
    .map(p => lettersOnly(deleet(p)) || p.replace(/[^a-z0-9]/g, ""));
  for (let i = 0; i < pieces.length; i++) {
    for (let n = 2; n <= 3 && i + n <= pieces.length; n++) {
      const joined = pieces.slice(i, i + n).join("");
      if (terms.some(t => joined.startsWith(t) || undouble(joined).startsWith(undouble(t)) && undouble(t).length >= 4)) return true;
    }
  }
  return false;
}

export function textSeverity(raw) {
  const flat = String(raw ?? "").replace(/\n/g, " ");
  const words = bioWords(flat).filter(w => !isSwear(w.replace(/[^A-Za-z0-9]/g, "")));
  const spoken = withoutSwears(flat);
  const any = (strict, word) => words.some(w => hits(w, strict, word)) || hits(spoken, [], word);
  if (extreme(flat) || any(SEVERE_STRICT, SEVERE_WORD) || splitHit(flat, SEVERE_STRICT) || reversedHit(flat)) return "severe";
  const strictLeft = STRICT.filter(t => !SEVERE_STRICT.includes(t) && !NO_STRIKE_STRICT.includes(t));
  const wordLeft = WORD.filter(t => !SEVERE_WORD.includes(t) && !NO_STRIKE_WORD.includes(t));
  if (any(strictLeft, wordLeft) || splitHit(flat, JOIN_CRUDE)) return "minor";
  return "none";
}
const JOIN_TERMS = [...SEVERE_STRICT, ...JOIN_SWEARS];
