// Talk (Build 1217Q): community debates, answered in one tap.
//
// The owner's direction (2026-12-17): a community opinion and debate platform,
// not a social network. Every interaction should produce something useful (a
// split, a fanbase comparison), and a fan should be able to take part in ten
// debates in two minutes without typing a word. Writing is optional on top.
//
// A topic is a question in a category with up to three fixed tags. Its format
// decides how fans answer it:
//   - one-tap formats ("sides" kind): a poll with 2-4 answers the starter
//     writes, head to head between two teams, or a preset scale (Agree /
//     Disagree, A-F, Buy / Hold / Sell, ...);
//   - "pick": a team and, if you like, a season ("Best team of the 2000s?");
//   - "open": a discussion with no vote, just takes.
// Where you stand is hidden until you answer. Then you see the split, and how
// each conference's fans split, grouped by the favourite team on their
// profile; a group shows only once it has FANBASE_MIN fans, so no one's
// answer can be picked out.
//
// Takes are up to 600 characters, with a stat card of two teams or one game
// (with the model's chance) from the site's own data. Others reply (one
// level) and react in one tap: Fair point (counts toward ranking only from a
// fan who stands elsewhere), Learned something, Changed my mind (credits the
// take that did it), Report. Fans save topics to come back to.
//
// Fans start most topics: anyone may, and a starter's first three are
// reviewed by the founder. The site's own starter set (SEEDS) is only there so
// the page is never empty; Matchday adding topics on a schedule is to come.
// Every typed word passes checkText() in _names.js.
import crypto from "node:crypto";
import { checkText, isOffensive } from "./_names.js";

// Categories and tags follow the owner's research of 2026-12-17: a few primary
// categories with fixed tags instead of dozens of forums. "sport" is College
// Football or College Basketball, whichever sport the topic is in, with that
// sport's own tags. Tags are picked from these lists, never typed.
export const BOARDS = ["general", "sport", "games", "rankings", "teams", "recruiting", "coaching",
  "history", "matchday", "offtopic"];
const COMMON_TAGS = {
  general: ["Discussion", "Hot take", "Question", "Hypothetical", "Off-season", "Rule changes", "Athlete welfare"],
  games: ["Pregame", "Postgame", "Rivalry", "Predictions", "Upset watch", "Officiating", "The rematch"],
  rankings: ["AP Poll", "Power ratings", "Statistics", "Strength of schedule", "Contender or pretender", "Overrated", "Underrated"],
  teams: ["Conference strength", "Realignment", "Scheduling", "Rivalries", "Blue bloods", "Facilities"],
  recruiting: ["Recruiting", "Transfer portal", "NIL", "Revenue sharing", "Roster building"],
  coaching: ["Hot seat", "Coaching carousel", "Strategy", "Play calling", "Late-game decisions"],
  history: ["Historic teams", "Historic upsets", "Historic runs", "Awards history", "Traditions", "Uniforms",
    "Stadiums and arenas", "Mascots and bands", "Student sections"],
  matchday: ["Challenge the model", "Pick 'Em", "Feedback", "Suggestions"],
  offtopic: ["Introductions", "Gaming", "Casual"],
};
const SPORT_TAGS = {
  ncaaf: ["CFP", "CFP committee", "Bowls", "Heisman", "Conference title games", "Group of Five", "FCS",
    "Independents", "Quarterbacks", "Schemes", "Spring football", "NFL Draft", "Video games"],
  ncaam: ["March Madness", "Bracketology", "Bubble", "Selection Sunday", "NET", "Quad records",
    "Conference tournaments", "Mid-majors", "Blue bloods", "Final Four", "Player of the Year",
    "Freshmen", "Schemes", "NBA Draft"],
};
export function tagsFor(comp, board) {
  return board === "sport" ? (SPORT_TAGS[comp] || []) : (COMMON_TAGS[board] || []);
}
export const TAGS_MAX = 3;

// How fans answer. A preset's answers are fixed here, so they read the same on
// every topic; "poll" takes the starter's own, "h2h" two teams from the list.
export const FORMATS = {
  poll: { kind: "sides" },
  h2h: { kind: "sides" },
  agree: { kind: "sides", sides: ["Agree", "Disagree"] },
  grade: { kind: "sides", sides: ["A", "B", "C", "D", "F"] },
  bhs: { kind: "sides", sides: ["Buy", "Hold", "Sell"] },
  rated: { kind: "sides", sides: ["Overrated", "About right", "Underrated"] },
  contender: { kind: "sides", sides: ["Contender", "Pretender"] },
  fact: { kind: "sides", sides: ["Fact", "Fiction"] },
  expect: { kind: "sides", sides: ["Above", "Meeting", "Below"] },
  keep: { kind: "sides", sides: ["Keep", "Change"] },
  pick: { kind: "pick" },
  open: { kind: "open" },
};
// Every game can have one debate (Build 1227Y): what decides it, answered in
// one tap from the game window. Its words are fixed here, never typed, and its
// id comes from the game, so two fans answering at once share one topic. The
// row is written with the first answer, so there are never empty ones.
export const GAME_SIDES = {
  ncaaf: ["Quarterback play", "Run game", "Turnovers", "Defense"],
  ncaam: ["Shooting", "Rebounds", "Turnovers", "Defense"],
};
export const gameTopicId = (comp, matchId) => toId(crypto.createHash("sha256").update(`game:${comp}:${matchId}`).digest().subarray(0, 10));
// The topic a game would have, for a fixture that has not started. Null for
// anything else, or while a team is still to be decided.
export function gameTopicFor(comp, match, now = Date.now()) {
  const kickoff = Date.parse(match?.kickoff || "");
  const [away, home] = [match?.away, match?.home].map(t => String(t?.name || "").replace(/\s+/g, " ").trim().slice(0, 60));
  if (!GAME_SIDES[comp] || match?.status !== "UPCOMING" || !(kickoff > now)) return null;
  if (!home || !away || [home, away].some(name => /^(tbd|tba|winner|loser)\b/i.test(name))) return null;
  return {
    id: gameTopicId(comp, String(match.id)), comp, board: "games", kind: "sides", format: "poll",
    question: `What decides ${away} ${match.neutral === true ? "vs" : "at"} ${home}?`,
    sides: JSON.stringify(GAME_SIDES[comp]), tags: JSON.stringify(["Pregame"]), owner_id: null, status: "live",
    created_at: now, activity_at: now, game_id: String(match.id), unsaved: true,
  };
}
export async function saveGameTopic(db, t) {
  await db.query(
    `INSERT INTO debate_topics(id,comp,board,kind,format,question,sides,tags,owner_id,status,created_at,activity_at,game_id)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,NULL,'live',$9,$9,$10) ON CONFLICT DO NOTHING`,
    [t.id, t.comp, t.board, t.kind, t.format, t.question, t.sides, t.tags, t.created_at, t.game_id]
  );
}
export const MARKS = ["fair", "learned", "report"];
export const FANBASE_MIN = 10;
const GAME_ID_RE = /^[A-Za-z0-9_.:-]{1,40}$/;
export const QUESTION_MAX = 120, SIDE_MAX = 40, TAKE_MAX = 600, REPLY_MAX = 300;
export const TRUSTED_AFTER = 3, REPORTS_TO_HIDE = 3;
const ID_RE = /^[a-z0-9]{10}$/;
const TEAM_RE = /^[A-Za-z0-9 .&'()-]{2,60}$/;
const SEASON_RE = /^(18[6-9]\d|19\d\d|20\d\d)(-(\d{2}|\d{4}))?$/;
export const isTopicId = id => ID_RE.test(String(id || ""));
const toId = bytes => [...bytes].map(b => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
export const newId = () => toId(crypto.randomBytes(10));
// A seed's id comes from its sport and question, so two servers starting at
// once write the same rows instead of two copies.
const seedId = key => toId(crypto.createHash("sha256").update(`seed:${key}`).digest().subarray(0, 10));

// Topics the site starts with, so the page is never empty. Drawn from the
// owner's topic research of 2026-12-17. [comp, board, format, question, sides, tags]
const SEEDS = [
  ["ncaaf", "history", "pick", "Best college football team of the 2000s?", null, ["Historic teams"]],
  ["ncaaf", "history", "pick", "Best run by a program since the playoff began in 2014?", null, ["Historic runs"]],
  ["ncaaf", "history", "pick", "Greatest college football team of all time?", null, ["Historic teams"]],
  ["ncaaf", "history", "open", "The biggest upset you ever watched live", null, ["Historic upsets"]],
  ["ncaaf", "sport", "keep", "The 12-team playoff: keep it or change it?", null, ["CFP"]],
  ["ncaaf", "sport", "agree", "Conference champions should get the first-round byes.", null, ["CFP", "CFP committee"]],
  ["ncaaf", "sport", "agree", "The SEC gets preferential treatment in the playoff rankings.", null, ["CFP committee"]],
  ["ncaaf", "sport", "keep", "Bowl games outside the playoff: keep them or change them?", null, ["Bowls"]],
  ["ncaaf", "sport", "pick", "Who wins the national title this season?", null, ["CFP"]],
  ["ncaaf", "rankings", "pick", "Most overrated team in the country right now?", null, ["Overrated"]],
  ["ncaaf", "rankings", "pick", "Most underrated team in the country right now?", null, ["Underrated"]],
  ["ncaaf", "rankings", "fact", "A Group of Five team wins a playoff game this season.", null, ["Contender or pretender"]],
  ["ncaaf", "teams", "poll", "Best conference from top to bottom?", ["SEC", "Big Ten", "Big 12", "ACC"], ["Conference strength"]],
  ["ncaaf", "teams", "pick", "Which program is building the best run right now?", null, ["Blue bloods"]],
  ["ncaaf", "teams", "pick", "Toughest place to play in college football?", null, ["Facilities"]],
  ["ncaaf", "coaching", "poll", "Fourth and two at midfield, tie game, third quarter?", ["Go for it", "Punt"], ["Play calling"]],
  ["ncaaf", "recruiting", "agree", "The transfer portal has been good for the sport.", null, ["Transfer portal"]],
  ["ncaaf", "recruiting", "grade", "Grade NIL's effect on college football so far.", null, ["NIL"]],
  ["ncaaf", "general", "open", "Your hottest college football take", null, ["Hot take"]],
  ["ncaaf", "matchday", "open", "Challenge the model: where is it wrong this week?", null, ["Challenge the model"]],
  ["ncaaf", "offtopic", "open", "Introduce yourself: who do you root for?", null, ["Introductions"]],
  ["ncaam", "history", "pick", "Greatest men's college basketball team of all time?", null, ["Historic teams"]],
  ["ncaam", "history", "pick", "Best tournament run ever?", null, ["Historic runs"]],
  ["ncaam", "history", "pick", "Best men's college basketball team of the 2010s?", null, ["Historic teams"]],
  ["ncaam", "history", "open", "The best buzzer-beater you ever saw", null, ["Historic upsets"]],
  ["ncaam", "sport", "keep", "The 76-team tournament: keep it or change it?", null, ["March Madness"]],
  ["ncaam", "sport", "pick", "Who cuts down the nets this season?", null, ["March Madness", "Final Four"]],
  ["ncaam", "sport", "pick", "This season's Cinderella: who makes a run?", null, ["March Madness", "Mid-majors"]],
  ["ncaam", "sport", "agree", "The committee leans too hard on the NET.", null, ["NET", "Selection Sunday"]],
  ["ncaam", "sport", "agree", "Mid-majors deserve more at-large bids.", null, ["Bubble", "Mid-majors"]],
  ["ncaam", "rankings", "pick", "Most overrated team in the country right now?", null, ["Overrated"]],
  ["ncaam", "teams", "pick", "Best home-court atmosphere in college basketball?", null, ["Facilities"]],
  ["ncaam", "teams", "poll", "Best conference this season?", ["Big Ten", "SEC", "Big 12", "Big East"], ["Conference strength"]],
  ["ncaam", "coaching", "poll", "Up three, final seconds, they have the ball: foul or defend?", ["Foul", "Defend"], ["Late-game decisions"]],
  ["ncaam", "recruiting", "poll", "Build a title team with experience or one-and-done talent?", ["Experience", "Young talent"], ["Roster building"]],
  ["ncaam", "general", "open", "Your hottest college basketball take", null, ["Hot take"]],
  ["ncaam", "matchday", "open", "Challenge the model: where is it wrong this week?", null, ["Challenge the model"]],
  ["ncaam", "offtopic", "open", "Introduce yourself: who do you root for?", null, ["Introductions"]],
];

export async function ensureDebateSchema(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS debate_topics(
    id VARCHAR(12) PRIMARY KEY,
    comp VARCHAR(16) NOT NULL,
    board VARCHAR(16) NOT NULL,
    kind VARCHAR(8) NOT NULL,
    format VARCHAR(12) NOT NULL DEFAULT 'poll',
    question VARCHAR(160) NOT NULL,
    sides TEXT,
    tags TEXT,
    owner_id VARCHAR(64),
    status VARCHAR(10) NOT NULL,
    created_at BIGINT NOT NULL,
    activity_at BIGINT NOT NULL
  )`);
  await db.query("CREATE INDEX IF NOT EXISTS debate_topics_comp_idx ON debate_topics(comp, status, activity_at)");
  await db.query(`CREATE TABLE IF NOT EXISTS debate_stances(
    topic_id VARCHAR(12) NOT NULL,
    owner_id VARCHAR(64) NOT NULL,
    side VARCHAR(80) NOT NULL,
    changes INT NOT NULL DEFAULT 0,
    updated_at BIGINT NOT NULL,
    PRIMARY KEY(topic_id, owner_id)
  )`);
  await db.query("CREATE INDEX IF NOT EXISTS debate_stances_owner_idx ON debate_stances(owner_id)");
  await db.query(`CREATE TABLE IF NOT EXISTS debate_takes(
    id VARCHAR(12) PRIMARY KEY,
    topic_id VARCHAR(12) NOT NULL,
    parent_id VARCHAR(12),
    owner_id VARCHAR(64) NOT NULL,
    side VARCHAR(80),
    body VARCHAR(700) NOT NULL,
    evidence VARCHAR(200),
    status VARCHAR(10) NOT NULL,
    created_at BIGINT NOT NULL
  )`);
  await db.query("CREATE INDEX IF NOT EXISTS debate_takes_topic_idx ON debate_takes(topic_id, created_at)");
  await db.query("CREATE INDEX IF NOT EXISTS debate_takes_owner_idx ON debate_takes(owner_id)");
  // A mark is a one-tap reaction to a take: fair, learned, report, or
  // "changed" (written by a stance change that credits the take).
  await db.query(`CREATE TABLE IF NOT EXISTS debate_marks(
    take_id VARCHAR(12) NOT NULL,
    owner_id VARCHAR(64) NOT NULL,
    kind VARCHAR(8) NOT NULL,
    created_at BIGINT NOT NULL,
    PRIMARY KEY(take_id, owner_id, kind)
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS debate_saves(
    topic_id VARCHAR(12) NOT NULL,
    owner_id VARCHAR(64) NOT NULL,
    created_at BIGINT NOT NULL,
    PRIMARY KEY(topic_id, owner_id)
  )`);
  await db.query("ALTER TABLE profiles ADD COLUMN IF NOT EXISTS debate_blocked BOOLEAN NOT NULL DEFAULT FALSE");
  // Strikes (Build 1217X): one row per refused write or removed take.
  await db.query(`CREATE TABLE IF NOT EXISTS debate_strikes (
    owner_id TEXT NOT NULL,
    severity TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at BIGINT NOT NULL
  )`);
  await db.query("CREATE INDEX IF NOT EXISTS debate_strikes_owner_idx ON debate_strikes(owner_id)");
  // A stopped writer's connections, as one-way keys, for 30 days: a fresh
  // device or a new account on the same connection cannot start over.
  await db.query(`CREATE TABLE IF NOT EXISTS debate_stops (
    ip_key TEXT NOT NULL,
    owner_id TEXT,
    until BIGINT NOT NULL
  )`);
  await db.query("CREATE INDEX IF NOT EXISTS debate_stops_key_idx ON debate_stops(ip_key)");
  await db.query("ALTER TABLE debate_topics ADD COLUMN IF NOT EXISTS ip_key TEXT");
  await db.query("ALTER TABLE debate_topics ADD COLUMN IF NOT EXISTS game_id VARCHAR(100)");
  await db.query("ALTER TABLE debate_takes ADD COLUMN IF NOT EXISTS ip_key TEXT");
  // Device fingerprints (Build 1218A), as keyed hashes; stops carry a kind.
  await db.query("ALTER TABLE debate_topics ADD COLUMN IF NOT EXISTS fp_key TEXT");
  await db.query("ALTER TABLE debate_takes ADD COLUMN IF NOT EXISTS fp_key TEXT");
  await db.query("ALTER TABLE debate_stops ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'ip'");
  // Seeds: each inserted once by its fixed id, so adding one to the list later
  // puts it up without repeating the rest, and a removed seed stays removed.
  const seeded = new Set((await db.query("SELECT id FROM debate_topics WHERE owner_id IS NULL")).rows.map(r => r.id));
  const now = Date.now();
  for (const [i, [comp, board, format, question, sides, tags]] of SEEDS.entries()) {
    const id = seedId(`${comp}:${question}`);
    if (seeded.has(id)) continue;
    const list = sides || FORMATS[format].sides || null;
    await db.query(
      `INSERT INTO debate_topics(id,comp,board,kind,format,question,sides,tags,owner_id,status,created_at,activity_at)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,NULL,'live',$9,$9) ON CONFLICT DO NOTHING`,
      [id, comp, board, FORMATS[format].kind, format, question, list ? JSON.stringify(list) : null,
        JSON.stringify(tags || []), now - i * 1000]
    );
  }
}
export const SEED_COUNT = SEEDS.length;
export const seedList = () => SEEDS.map(([comp, board, format, question, sides, tags]) => ({ comp, board, format, question, sides, tags }));

// ---- parsing what the browser sends ------------------------------------------
function cleanTeam(raw) {
  const team = String(raw || "").replace(/\s+/g, " ").trim();
  return TEAM_RE.test(team) && !isOffensive(team) ? team : "";
}

export function parseTopic(body, comp) {
  const board = String(body?.board || "");
  const format = String(body?.format || "");
  if (!BOARDS.includes(board)) return { ok: false, field: "board", reason: "Choose a category." };
  if (!Object.hasOwn(FORMATS, format)) return { ok: false, field: "format", reason: "Choose how people answer." };
  const question = checkText(body?.question, { min: 8, max: QUESTION_MAX, what: "The question" });
  if (!question.ok) return { ok: false, field: "question", reason: question.reason, severity: question.severity };
  let sides = FORMATS[format].sides || null;
  if (format === "poll") {
    const list = [];
    for (const side of (Array.isArray(body?.sides) ? body.sides : []).slice(0, 5)) {
      if (!String(side ?? "").trim()) continue;
      const checked = checkText(side, { min: 1, max: SIDE_MAX, what: "An answer" });
      if (!checked.ok) return { ok: false, field: "sides", reason: checked.reason, severity: checked.severity };
      const text = checked.text.replace(/\n/g, " ");
      if (list.some(s => s.toLowerCase() === text.toLowerCase())) return { ok: false, field: "sides", reason: "Each answer must be different." };
      list.push(text);
    }
    if (list.length < 2 || list.length > 4) return { ok: false, field: "sides", reason: "Give two to four answers." };
    sides = list;
  } else if (format === "h2h") {
    const teams = (Array.isArray(body?.sides) ? body.sides : []).slice(0, 2).map(cleanTeam);
    if (teams.length !== 2 || !teams[0] || !teams[1]) return { ok: false, field: "sides", reason: "Pick two teams from the list." };
    if (teams[0].toLowerCase() === teams[1].toLowerCase()) return { ok: false, field: "sides", reason: "Pick two different teams." };
    sides = teams;
  }
  const allowed = tagsFor(comp, board);
  const tags = [...new Set((Array.isArray(body?.tags) ? body.tags : []).map(String))];
  if (tags.length > TAGS_MAX || tags.some(tag => !allowed.includes(tag))) {
    return { ok: false, field: "tags", reason: `Choose up to ${TAGS_MAX} tags from the list.` };
  }
  return { ok: true, topic: { board, format, kind: FORMATS[format].kind, question: question.text.replace(/\n/g, " "), sides, tags } };
}

// A stance on a one-tap topic is the answer's index, "0".."4"; on a pick
// topic it is a team name and an optional season, stored as "Team|2005".
export function parseStance(topic, body) {
  if (topic.kind === "open") return null;
  if (topic.kind === "sides") {
    const side = String(body?.side ?? "");
    const count = (parseList(topic.sides) || []).length;
    return /^[0-4]$/.test(side) && Number(side) < count ? side : null;
  }
  const team = cleanTeam(body?.team);
  const season = String(body?.season || "").trim();
  if (!team) return null;
  if (season && !SEASON_RE.test(season)) return null;
  return season ? `${team}|${season}` : team;
}

// What a take can carry from the site's own data: a stat card of up to two
// teams, or one game (drawn with the model's chance and the market's). The
// browser draws both from what the site already publishes.
export function parseEvidence(raw) {
  if (raw == null || raw === "") return { ok: true, evidence: null };
  if (typeof raw !== "object" || Array.isArray(raw)) return { ok: false, reason: "Pick teams or a game from the list." };
  const teams = [];
  for (const name of (Array.isArray(raw.teams) ? raw.teams : []).slice(0, 3)) {
    if (!String(name || "").trim()) continue;
    const team = cleanTeam(name);
    if (!team) return { ok: false, reason: "Pick teams from the list." };
    if (!teams.includes(team)) teams.push(team);
  }
  if (teams.length > 2) return { ok: false, reason: "A stat card compares up to two teams." };
  const game = raw.game == null || raw.game === "" ? null : String(raw.game);
  if (game && !GAME_ID_RE.test(game)) return { ok: false, reason: "Pick a game from the list." };
  if (game && teams.length) return { ok: false, reason: "Attach a stat card or a game, not both." };
  if (game) return { ok: true, evidence: { game } };
  return { ok: true, evidence: teams.length ? { teams } : null };
}

export function parseList(raw) {
  try { const list = JSON.parse(raw || "null"); return Array.isArray(list) ? list : null; } catch (_) { return null; }
}

// ---- reading -----------------------------------------------------------------
// How many fans stand where. One-tap: a count per answer. Picks: the ten
// most-named answers.
export function splitFor(topic, stances) {
  if (topic.kind === "open") return null;
  if (topic.kind === "sides") {
    const counts = (parseList(topic.sides) || []).map(() => 0);
    for (const s of stances) {
      const i = Number(s.side);
      if (/^\d$/.test(s.side) && i < counts.length) counts[i] += 1;
    }
    return { n: stances.length, counts };
  }
  const tally = new Map();
  for (const s of stances) tally.set(s.side, (tally.get(s.side) || 0) + 1);
  const top = [...tally.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10)
    .map(([side, n]) => ({ side, n }));
  return { n: stances.length, top, answers: tally.size };
}

// Conference of every team in a sport's published fixtures, so a fan's
// favourite team (stored by its full name, "Georgia Bulldogs") finds its
// group from the fixture name ("Georgia"): the longest fixture name the
// favourite starts with wins, so "Texas Tech Red Raiders" is not "Texas".
export function conferenceMap(data) {
  const map = new Map();
  for (const m of Array.isArray(data?.matches) ? data.matches : []) {
    for (const side of [m?.home, m?.away]) {
      const name = String(side?.name || "").trim(), group = String(side?.group || "").trim();
      if (name && group && !/^(fbs|fcs|d-?i+|independent)s?$/i.test(group)) map.set(name.toLowerCase(), group);
    }
  }
  return map;
}
export function conferenceOf(team, map) {
  const key = String(team || "").toLowerCase().trim();
  if (!key || !map?.size) return null;
  if (map.has(key)) return map.get(key);
  let best = null, bestLen = 0;
  for (const [name, group] of map) {
    if (key.startsWith(`${name} `) && name.length > bestLen) { best = group; bestLen = name.length; }
  }
  return best;
}

// The split by conference, for a one-tap topic. Rows: owner_id, side,
// favorite_team. A group shows only with FANBASE_MIN fans or more.
export function fanbasesFor(topic, rows, map, myOwner) {
  if (topic.kind !== "sides") return null;
  const size = (parseList(topic.sides) || []).length;
  const groups = new Map();
  let mine = null;
  for (const row of rows) {
    const group = conferenceOf(row.favorite_team, map);
    if (!group) continue;
    if (row.owner_id === myOwner) mine = group;
    if (!groups.has(group)) groups.set(group, { group, n: 0, counts: Array(size).fill(0) });
    const g = groups.get(group), i = Number(row.side);
    g.n += 1;
    if (i < size) g.counts[i] += 1;
  }
  const shown = [...groups.values()].filter(g => g.n >= FANBASE_MIN).sort((a, b) => b.n - a.n).slice(0, 8);
  return { groups: shown, mine: shown.some(g => g.group === mine) ? mine : null, min: FANBASE_MIN };
}

// A Fair point counts toward ranking when the marker stands somewhere else
// than the take's author did when posting.
export function crossSide(takeSide, markerSide) {
  return !!markerSide && !!takeSide && markerSide !== takeSide;
}

export async function debateRecordFor(db, ownerId) {
  const empty = { votes: 0, takes: 0, topics: 0, fairOther: 0, learned: 0, changedMinds: 0 };
  try {
    const votes = (await db.query("SELECT COUNT(*)::int AS n FROM debate_stances WHERE owner_id=$1", [ownerId])).rows[0] || {};
    const takes = (await db.query(
      "SELECT COUNT(*)::int AS n FROM debate_takes WHERE owner_id=$1 AND status='live'", [ownerId])).rows[0] || {};
    const topics = (await db.query(
      "SELECT COUNT(*)::int AS n FROM debate_topics WHERE owner_id=$1 AND status='live'", [ownerId])).rows[0] || {};
    const fair = (await db.query(
      `SELECT COUNT(*)::int AS n FROM debate_marks m
       JOIN debate_takes t ON t.id = m.take_id
       JOIN debate_stances s ON s.topic_id = t.topic_id AND s.owner_id = m.owner_id
       WHERE t.owner_id=$1 AND t.status='live' AND m.kind='fair' AND t.side IS NOT NULL AND s.side <> t.side`,
      [ownerId])).rows[0] || {};
    const other = (await db.query(
      `SELECT COUNT(*) FILTER (WHERE m.kind='learned')::int AS learned,
              COUNT(*) FILTER (WHERE m.kind='changed')::int AS changed
       FROM debate_marks m JOIN debate_takes t ON t.id = m.take_id WHERE t.owner_id=$1`, [ownerId])).rows[0] || {};
    return { votes: votes.n || 0, takes: takes.n || 0, topics: topics.n || 0, fairOther: fair.n || 0,
      learned: other.learned || 0, changedMinds: other.changed || 0 };
  } catch (error) {
    console.error("debate record skipped", error?.code || error);
    return empty;
  }
}

// What the Talk badges are earned on (Build 1229U): what other fans thought,
// never how much was written. Only fans who have locked a pick count, so a
// handful of empty profiles cannot hand one out.
export async function talkFacts(db, ownerId) {
  const plays = who => `EXISTS (SELECT 1 FROM verified_picks v WHERE v.device_id = ${who}.owner_id)`;
  try {
    const marks = (await db.query(
      `SELECT COUNT(DISTINCT CASE WHEN m.kind IN ('fair','learned') THEN m.owner_id END) AS heard,
              COUNT(DISTINCT CASE WHEN m.kind='changed' THEN m.owner_id END) AS changed
       FROM debate_marks m JOIN debate_takes t ON t.id = m.take_id
       WHERE t.owner_id=$1 AND t.status='live' AND m.owner_id <> $1 AND ${plays("m")}`, [ownerId])).rows[0] || {};
    const most = (await db.query(
      `SELECT COUNT(*) AS n FROM debate_stances s JOIN debate_topics d ON d.id = s.topic_id
       WHERE d.owner_id=$1 AND d.status='live' AND s.owner_id <> $1 AND ${plays("s")}
       GROUP BY s.topic_id ORDER BY n DESC LIMIT 1`, [ownerId])).rows[0];
    return { heardBy: Number(marks.heard || 0), changedMinds: Number(marks.changed || 0), mostAnswers: Number(most?.n || 0) };
  } catch (error) {
    console.error("talk badges skipped", error?.code || error);
    return {};
  }
}

// What leaves with an owner (account deletion, the dormant-guest sweep). Their
// takes, replies, answers, saves and marks go; a topic they started stays for
// the people who answered it, with no starter shown.
export async function eraseDebateOwner(db, ownerId) {
  // Deleting the account does not lift a stop on its connection; the link to the account goes.
  await db.query("UPDATE debate_stops SET owner_id=NULL WHERE owner_id=$1", [ownerId]);
  await db.query("DELETE FROM debate_strikes WHERE owner_id=$1", [ownerId]);
  await db.query("DELETE FROM debate_marks WHERE owner_id=$1", [ownerId]);
  await db.query("DELETE FROM debate_marks WHERE take_id IN (SELECT id FROM debate_takes WHERE owner_id=$1)", [ownerId]);
  await db.query(
    `DELETE FROM debate_marks WHERE take_id IN (SELECT id FROM debate_takes
       WHERE parent_id IN (SELECT id FROM debate_takes WHERE owner_id=$1))`, [ownerId]);
  await db.query("DELETE FROM debate_takes WHERE parent_id IN (SELECT id FROM debate_takes WHERE owner_id=$1)", [ownerId]);
  await db.query("DELETE FROM debate_takes WHERE owner_id=$1", [ownerId]);
  await db.query("DELETE FROM debate_stances WHERE owner_id=$1", [ownerId]);
  await db.query("DELETE FROM debate_saves WHERE owner_id=$1", [ownerId]);
  await db.query("UPDATE debate_topics SET owner_id=NULL, ip_key=NULL, fp_key=NULL WHERE owner_id=$1", [ownerId]);
}

// A guest's debates follow them into an account or a restored device. Where
// both answered the same topic or made the same mark, the target's own wins.
export async function moveDebateOwner(db, toOwner, fromOwner) {
  // Strikes follow a sign-in, and a stopped guest stays stopped on the account.
  await db.query("UPDATE debate_strikes SET owner_id=$1 WHERE owner_id=$2", [toOwner, fromOwner]);
  await db.query("UPDATE debate_stops SET owner_id=$1 WHERE owner_id=$2", [toOwner, fromOwner]);
  await db.query(
    `UPDATE profiles SET debate_blocked=TRUE WHERE owner_id=$1
       AND EXISTS (SELECT 1 FROM profiles WHERE owner_id=$2 AND debate_blocked)`, [toOwner, fromOwner]);
  await db.query("UPDATE debate_topics SET owner_id=$1 WHERE owner_id=$2", [toOwner, fromOwner]);
  await db.query("UPDATE debate_takes SET owner_id=$1 WHERE owner_id=$2", [toOwner, fromOwner]);
  for (const [table, key] of [["debate_stances", "topic_id"], ["debate_saves", "topic_id"]]) {
    await db.query(
      `UPDATE ${table} s SET owner_id=$1 WHERE s.owner_id=$2 AND NOT EXISTS (
         SELECT 1 FROM ${table} o WHERE o.owner_id=$1 AND o.${key}=s.${key})`, [toOwner, fromOwner]);
    await db.query(`DELETE FROM ${table} WHERE owner_id=$1`, [fromOwner]);
  }
  await db.query(
    `UPDATE debate_marks m SET owner_id=$1 WHERE m.owner_id=$2 AND NOT EXISTS (
       SELECT 1 FROM debate_marks o WHERE o.owner_id=$1 AND o.take_id=m.take_id AND o.kind=m.kind)`, [toOwner, fromOwner]);
  await db.query("DELETE FROM debate_marks WHERE owner_id=$1", [fromOwner]);
}

// Three strikes for crude words; one for a severe violation (owner,
// 2026-12-17). A strike is recorded when the filter refuses a write or the
// founder removes a take. At the limit the writer is stopped: they can still
// read and answer, but not write. Only the founder can lift it, which clears
// the strikes.
export const STRIKES_TO_STOP = 3;
export const STOP_DAYS = 30;
// A fingerprint is enforced only while it is rare: identical phones of one
// model can share one, and a stop must not catch the other fans who own them.
export const FP_SHARED_MAX = 3;
export async function stopWriter(db, ownerId, ipKey, fpKey = null) {
  await db.query("UPDATE profiles SET debate_blocked=TRUE WHERE owner_id=$1", [ownerId]);
  const since = Date.now() - STOP_DAYS * 86400000, until = Date.now() + STOP_DAYS * 86400000;
  const keys = { ip: new Set(ipKey ? [ipKey] : []), fp: new Set(fpKey ? [fpKey] : []) };
  for (const table of ["debate_takes", "debate_topics", "lounge_chat", "workshop_ideas"]) {
    for (const row of (await db.query(
      `SELECT DISTINCT ip_key, fp_key FROM ${table} WHERE owner_id=$1 AND created_at > $2 LIMIT 40`, [ownerId, since]
    )).rows) {
      if (row.ip_key) keys.ip.add(row.ip_key);
      if (row.fp_key) keys.fp.add(row.fp_key);
    }
  }
  for (const kind of ["ip", "fp"]) {
    for (const key of keys[kind]) {
      await db.query("INSERT INTO debate_stops(ip_key, owner_id, until, kind) VALUES($1,$2,$3,$4)", [key, ownerId, until, kind]);
    }
  }
}
export async function connectionStopped(db, ipKey, fpKey = null) {
  const now = Date.now();
  if (ipKey && (await db.query("SELECT 1 FROM debate_stops WHERE ip_key=$1 AND kind='ip' AND until > $2 LIMIT 1", [ipKey, now])).rows[0]) return true;
  if (!fpKey || !(await db.query("SELECT 1 FROM debate_stops WHERE ip_key=$1 AND kind='fp' AND until > $2 LIMIT 1", [fpKey, now])).rows[0]) return false;
  const shared = Number((await db.query(
    `SELECT COUNT(DISTINCT owner_id)::int AS n FROM (
       SELECT owner_id FROM debate_takes WHERE fp_key=$1 AND created_at > $2
       UNION SELECT owner_id FROM debate_topics WHERE fp_key=$1 AND created_at > $2
       UNION SELECT owner_id FROM lounge_chat WHERE fp_key=$1 AND created_at > $2
       UNION SELECT owner_id FROM workshop_ideas WHERE fp_key=$1 AND created_at > $2) w`, [fpKey, now - 90 * 86400000]
  )).rows[0]?.n || 0);
  return shared <= FP_SHARED_MAX;
}
export async function liftStop(db, ownerId) {
  await db.query("UPDATE profiles SET debate_blocked=FALSE WHERE owner_id=$1", [ownerId]);
  await db.query("DELETE FROM debate_strikes WHERE owner_id=$1", [ownerId]);
  await db.query("DELETE FROM debate_stops WHERE owner_id=$1", [ownerId]);
}
export async function recordStrike(db, ownerId, severity, reason, ipKey = null, fpKey = null) {
  if (severity !== "minor" && severity !== "severe") return null;
  await db.query("INSERT INTO debate_strikes (owner_id, severity, reason, created_at) VALUES ($1,$2,$3,$4)",
    [ownerId, severity, String(reason).slice(0, 40), Date.now()]);
  const n = Number((await db.query("SELECT COUNT(*)::int AS n FROM debate_strikes WHERE owner_id=$1", [ownerId])).rows[0]?.n || 0);
  const stopped = severity === "severe" || n >= STRIKES_TO_STOP;
  if (stopped) await stopWriter(db, ownerId, ipKey, fpKey);
  return { strikes: n, stopped };
}
export function strikeMessage(result, base) {
  if (!result) return base;
  if (result.stopped) return "That breaks the fan code. You can no longer write in Talk or the Lounge.";
  const left = STRIKES_TO_STOP - result.strikes;
  return `${base} That's strike ${result.strikes} of ${STRIKES_TO_STOP}; ${left === 1 ? "one more" : `${left} more`} and you can no longer write in Talk or the Lounge.`;
}
