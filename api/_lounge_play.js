// Things fans do together in a Lounge room: high fives, a Pop-a-shot challenge
// with a weekly room record, and a trivia round everyone answers at the same
// time.
//
// One address, `?action=lounge-play`, takes every action (`do`), and what a
// room is doing travels with its chat (`readPlay` is added to `lounge-chat`),
// so seeing other fans costs no request a page does not already make.
//
// Nothing here is typed by a fan, so there are no words to check. Who may take
// part follows the Lounge: only fans who are in the room and shown can reach
// another fan. A hidden or private fan, or one stopped in Talk, can still
// shoot and play trivia, but nobody else sees it. Nobody is ever made up: a
// round with one fan in it says so.
//
// A page never sends a score. It sends when each shot was held and let go and
// from where, and the server plays the game again to count it.
import { connectionStopped, isTopicId, newId } from "./_debates.js";
import { HERE_MS, ROOMS } from "./_lounge.js";
import { PUBLIC_ID_RE } from "./_profiles.js";

export const PLAY_A_DAY = 1500, PLAY_KEEP_MS = 86400000, RECORD_KEEP_MS = 35 * 86400000;
export const FIVE_MS = 60000, FIVE_AGAIN_MS = 20000, FIVES_UNRETURNED = 3;
export const DUEL_MS = 600000, NO_THANKS_MS = 3600000, DUELS_OPEN = 3, RUN_LATE_MS = 60000;
export const QUESTIONS = 5, ANSWER_MS = 15000, REVEAL_MS = 4500, QUICK_MS = 2400, READ_MS = 3400, TOGETHER_NEXT_MS = 7000, LATE_MS = 2500, ALONE_MS = 3000, TOGETHER_MS = 12000, STANDINGS_MS = 30000;
export const BOARD_MAX = 5, SHOTS_MAX = 160;

export async function ensurePlaySchema(db) {
  // One row for each high five, challenge, solo game and trivia round, gone
  // after a day. `until_at` is when the room stops being shown it.
  await db.query(`CREATE TABLE IF NOT EXISTS lounge_play(
    id VARCHAR(12) PRIMARY KEY,
    room VARCHAR(16) NOT NULL,
    kind VARCHAR(8) NOT NULL,
    owner_id VARCHAR(64) NOT NULL,
    to_id VARCHAR(64),
    state VARCHAR(8) NOT NULL,
    seed INT NOT NULL DEFAULT 0,
    data TEXT,
    created_at BIGINT NOT NULL,
    until_at BIGINT NOT NULL
  )`);
  await db.query("CREATE INDEX IF NOT EXISTS lounge_play_room_idx ON lounge_play(room, until_at)");
  await db.query("CREATE INDEX IF NOT EXISTS lounge_play_owner_idx ON lounge_play(owner_id, created_at)");
  // Each fan's part in one: a run at the hoop, or their answers in a round.
  await db.query(`CREATE TABLE IF NOT EXISTS lounge_play_fans(
    play_id VARCHAR(12) NOT NULL REFERENCES lounge_play(id) ON DELETE CASCADE,
    owner_id VARCHAR(64) NOT NULL,
    score INT NOT NULL DEFAULT 0,
    marks TEXT NOT NULL DEFAULT '',
    started_at BIGINT NOT NULL,
    done_at BIGINT,
    PRIMARY KEY(play_id, owner_id)
  )`);
  // One trivia round at a time in a room, however many fans start one at once.
  await db.query("CREATE UNIQUE INDEX IF NOT EXISTS lounge_play_round ON lounge_play(room) WHERE kind='quiz' AND state='open'");
  // A fan's best Pop-a-shot in a room in one week, kept five weeks.
  await db.query(`CREATE TABLE IF NOT EXISTS lounge_records(
    week CHAR(10) NOT NULL,
    room VARCHAR(16) NOT NULL,
    owner_id VARCHAR(64) NOT NULL,
    score INT NOT NULL,
    set_at BIGINT NOT NULL,
    PRIMARY KEY(week, room, owner_id)
  )`);
}
export async function sweepPlay(db, now = Date.now()) {
  await db.query("DELETE FROM lounge_play WHERE created_at < $1", [now - PLAY_KEEP_MS]);
  await db.query("DELETE FROM lounge_records WHERE set_at < $1", [now - RECORD_KEEP_MS]);
}
export async function erasePlayOwner(db, ownerId) {
  await db.query("DELETE FROM lounge_play WHERE owner_id=$1 OR to_id=$1", [ownerId]);
  await db.query("DELETE FROM lounge_play_fans WHERE owner_id=$1", [ownerId]);
  await db.query("DELETE FROM lounge_records WHERE owner_id=$1", [ownerId]);
}
// A guest who signs in keeps their record, the better of the two where both
// have one. What was in progress is dropped: it lasts minutes.
export async function movePlayOwner(db, toOwner, fromOwner) {
  await db.query("DELETE FROM lounge_play WHERE owner_id=$1 OR to_id=$1", [fromOwner]);
  await db.query("DELETE FROM lounge_play_fans WHERE owner_id=$1", [fromOwner]);
  await db.query(
    `INSERT INTO lounge_records(week, room, owner_id, score, set_at)
     SELECT week, room, $1, score, set_at FROM lounge_records WHERE owner_id=$2
     ON CONFLICT(week, room, owner_id) DO UPDATE SET
       set_at=CASE WHEN EXCLUDED.score > lounge_records.score THEN EXCLUDED.set_at ELSE lounge_records.set_at END,
       score=CASE WHEN EXCLUDED.score > lounge_records.score THEN EXCLUDED.score ELSE lounge_records.score END`,
    [toOwner, fromOwner]);
  await db.query("DELETE FROM lounge_records WHERE owner_id=$1", [fromOwner]);
}

// ---- Pop-a-shot -------------------------------------------------------------
// The rules, sixty steps a second. lounge-play.js carries the same lines, and
// test_lounge_play.py fails if they differ, so a page and the server always
// count a game the same way.
/* shot rules start */
const SHOT = { rules: 2, first: 2100, more: 180, most: 5400, last: 600, x0: 16, x1: 224, speed: 400 / 60, fly: 36 };
const shotLevel = s => 1 + Math.floor(s.made / 4);
const shotTimes = s => s.run >= 10 ? 4 : s.run >= 6 ? 3 : s.run >= 3 ? 2 : 1;
const shotBand = s => Math.max(.085, .19 - .015 * shotLevel(s));
// Where the green sits on the power bar: higher for a hoop that has rolled away.
const shotMid = s => .7 + .12 * s.far;
const shotLate = s => s.end - s.t <= SHOT.last;
const shotPower = s => { const k = (s.t - s.hold) / 60 * Math.min(1.5, .85 + .07 * shotLevel(s)) % 2; return k > 1 ? 2 - k : k; };
const shotHand = s => 120 + Math.sin(s.t / 60 * (1.1 + .09 * shotLevel(s)) + 1 + s.seed % 97 / 15) * 78;
const shotEase = (v, to, by) => v + Math.max(-by, Math.min(by, to - v));
const shotStart = seed => ({ seed, t: 0, end: SHOT.first, score: 0, made: 0, run: 0, thrown: 0, ph: seed % 628 / 100, wide: 32, far: 0, hx: 120, hold: null, balls: [], log: [], news: [], over: false });
function shotPress(s) { if (s.over || s.hold != null || s.t >= s.end || s.balls.some(b => b.k < .35)) return false; s.hold = s.t; return true; }
function shotRelease(s, at) {
  if (s.hold == null) return false;
  const x = Math.round(Math.max(SHOT.x0, Math.min(SHOT.x1, at)) * 10) / 10, power = shotPower(s);
  s.log.push([s.hold, s.t, x]); s.hold = null; s.thrown++;
  s.balls.push({ x, k: 0, off: (power - shotMid(s)) / shotBand(s), gold: s.thrown % 5 === 0 });
  return true;
}
function shotLand(s, b) {
  const d = b.x - s.hx, a = Math.abs(d), o = Math.abs(b.off), bank = a < 6 && b.off > 1 && b.off < 1.9, rattle = a >= 7.5 || o > .8;
  if (a < 11 && o <= 1 || bank) {
    const clean = a < 4.5 && o < .55, late = shotLate(s); s.run++; s.made++;
    const times = shotTimes(s), n = (clean ? 3 : 2) * (b.gold ? 2 : 1) * times + (late ? 1 : 0), longer = s.run % 5 === 0 && s.t < s.end && s.end < SHOT.most;
    s.score += n; if (longer) s.end = Math.min(SHOT.most, s.end + SHOT.more);
    s.news.push({ what: bank ? "bank" : clean ? "swish" : rattle ? "rattle" : "good", ball: b, n, times, longer, late });
  } else { s.run = 0; s.news.push({ what: b.off < -1 ? "short" : b.off > 1 && a < 18 ? "strong" : a < 18 ? "rim" : "wide", ball: b, d }); }
}
function shotStep(s) {
  if (s.over) return;
  s.t++; const t = s.t / 60, L = shotLevel(s);
  s.ph += Math.min(1.35, .5 + L * .12) * (L > 4 && Math.sin(t * 1.3) > .55 ? .15 : 1) / 60;
  s.wide = shotEase(s.wide, Math.min(72, 22 + L * 10), .15);
  // From level 4 the hoop also rolls away and back.
  s.far = shotEase(s.far, L > 3 ? Math.sin(t * .8 + s.seed % 89) * Math.min(1, .55 + (L - 4) * .15) : 0, .012);
  s.hx = 120 + Math.sin(s.ph) * s.wide;
  s.balls = s.balls.filter(b => {
    const was = b.k; b.k += 1 / SHOT.fly;
    if (L > 2 && was < .3 && b.k >= .3 && Math.abs(shotHand(s) - b.x) < 11) { s.run = 0; s.news.push({ what: "block", ball: b, d: b.x - shotHand(s) }); return false; }
    if (b.k < 1) return true;
    shotLand(s, b); return false;
  });
  if (s.t >= s.end && !s.balls.length && s.hold == null) s.over = true;
}
/* shot rules end */
export { SHOT, shotStart, shotPress, shotRelease, shotStep };

// Plays a page's shots again. Null unless every one of them could have
// happened: in order, inside the time, and no faster than the hand can move.
export function countShots(seed, log) {
  if (!Array.isArray(log) || log.length > SHOTS_MAX) return null;
  const s = shotStart(seed);
  let x = 120, at = 0;
  for (const shot of log) {
    if (!Array.isArray(shot) || shot.length !== 3) return null;
    const [down, up, from] = shot;
    if (!Number.isInteger(down) || !Number.isInteger(up) || typeof from !== "number" || !Number.isFinite(from)) return null;
    if (down < s.t || up < down || up > SHOT.most + 1 || from < SHOT.x0 || from > SHOT.x1) return null;
    if (Math.abs(from - x) > (up - at) * SHOT.speed + 1) return null;
    while (s.t < down && !s.over) shotStep(s);
    if (s.t !== down || !shotPress(s)) return null;
    // The page lets go for you when the time runs out.
    while (s.t < up && s.t < s.end) shotStep(s);
    if (s.t !== up) return null;
    shotRelease(s, from); x = from; at = up;
  }
  while (!s.over) shotStep(s);
  return { score: s.score, made: s.made, ticks: s.t };
}

// The Monday (New York) a moment's week began on: "2026-12-21".
const NY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
export function weekOf(now) {
  const day = new Date(`${NY.format(new Date(now))}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  return day.toISOString().slice(0, 10);
}
// Scores are kept under the week and the rules they were made on ("26-12-21/2"),
// so nobody is asked to beat a score from an easier game.
const recordWeek = week => `${week.slice(2)}/${SHOT.rules}`;
const weekBefore = week => { const d = new Date(`${week}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - 7); return d.toISOString().slice(0, 10); };

// ---- Trivia -----------------------------------------------------------------
// Every question and every answer is read from team_history_<sport>.json, the
// file behind the history on the site's team pages. A fact its records do not
// agree on is never asked.
function dice(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const pickOne = (list, roll) => list[Math.floor(roll() * list.length)];
function shuffled(list, roll) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const VENUE = /\b((?:[A-Z][\w.'’&-]* ){1,4}(?:Stadium|Arena|Center|Coliseum|Fieldhouse|Field House|Pavilion|Gymnasium|Gym|Dome|Garden))\b/g;
// Named in a program's story but not where it plays its home games now.
const NOT_HOME = new Set(["World Trade Center", "Golden Dome", "Carrier Dome", "Madison Square Garden", "University Center"]);
const wordsOf = text => new Set(String(text).toLowerCase().match(/[a-zà-ÿ]+/g)?.map(w => w.replace(/s$/, "")));
export function homesIn(teams) {
  const homes = new Map(), shared = new Set();
  for (const [team, { story }] of Object.entries(teams || {})) {
    for (const found of String(story || "").matchAll(VENUE)) {
      const venue = found[1].replace(/^(?:[A-Z]\w{3,}\. |(?:The|At|Inside|In|On|And|When|Its|Since|Old) )+/, "");
      if (/\b(?:old|former) $/.test(story.slice(0, found.index)) || /^Old /.test(found[1])) { shared.add(venue); continue; }
      if (venue.split(" ").length < 2 || NOT_HOME.has(venue) || [...wordsOf(team)].some(w => wordsOf(venue).has(w))) continue;
      if (homes.has(venue) && homes.get(venue) !== team) shared.add(venue);
      homes.set(venue, team);
    }
  }
  return [...homes].filter(([venue]) => !shared.has(venue)).map(([venue, team]) => ({ venue, team }));
}
// 1980 on, so the names are ones fans still argue about. 2013's title was
// later taken away, so that year is left out.
const SINCE = 1980, NO_TITLE_YEAR = new Set([2013]);
export function triviaFacts(history) {
  const hoops = history?.ncaam?.teams || {}, football = history?.ncaaf?.teams || {};
  const finals = [];
  for (const [team, facts] of Object.entries(hoops)) {
    for (const game of facts.title_games || []) {
      if (!game.won || game.year < SINCE || NO_TITLE_YEAR.has(game.year)) continue;
      const lost = (hoops[game.opponent]?.title_games || []).find(g => g.year === game.year);
      const four = Object.keys(hoops).filter(n => (hoops[n].final4_years || []).includes(game.year));
      if (lost && !lost.won && lost.opponent === team && four.length === 4 && four.includes(team) && four.includes(game.opponent)) finals.push({ year: game.year, team, over: game.opponent, four });
    }
  }
  const heismans = Object.entries(football).flatMap(([team, facts]) => (facts.heisman || []).filter(h => h.year >= SINCE).map(h => ({ ...h, team })));
  const titles = Object.entries(hoops).filter(([, f]) => f.tourney?.titles > 0 && f.tourney.titles === (f.title_years || []).length).map(([team, f]) => ({ team, n: f.tourney.titles }));
  const bowls = Object.entries(football).filter(([, f]) => f.bowls?.wins >= 5).map(([team, f]) => ({ team, n: f.bowls.wins }));
  const bids = Object.entries(hoops).filter(([, f]) => f.tourney?.bids >= 12 && f.tourney.first_bid >= 1939).map(([team, f]) => ({ team, year: f.tourney.first_bid }));
  const known = new Set([...Object.keys(football), ...bids.map(b => b.team)]);
  return { finals, heismans, titles, bowls, bids, homes: { ncaaf: homesIn(football), ncaam: homesIn(hoops).filter(h => known.has(h.team)) } };
}
const others = (list, not, n, roll) => shuffled([...new Set(list)].filter(x => !not.includes(x)), roll).slice(0, n);
// The most of something among four teams, only where the leader is clear.
function mostOf(list, gap, roll) {
  for (let i = 0; i < 40; i++) {
    const four = shuffled(list, roll).slice(0, 4).sort((a, b) => b.n - a.n);
    if (four.length === 4 && four[0].n - four[1].n >= gap) return { right: four[0].team, wrong: four.slice(1).map(t => t.team) };
  }
  return null;
}
const MAKERS = {
  champion: ["ncaam", (f, roll) => { const g = pickOne(f.finals, roll); return g && { ask: `Who won the ${g.year} men's basketball national title?`, right: g.team, wrong: g.four.filter(t => t !== g.team) }; }],
  runnerUp: ["ncaam", (f, roll) => { const g = pickOne(f.finals, roll); return g && { ask: `Who did the ${g.team} beat in the ${g.year} national title game?`, right: g.over, wrong: [...g.four.filter(t => t !== g.team && t !== g.over), ...others(f.finals.map(x => x.over), g.four, 1, roll)] }; }],
  titles: ["ncaam", (f, roll) => { const m = mostOf(f.titles, 2, roll); return m && { ask: "Which of these teams has won the most men's basketball national titles?", ...m }; }],
  firstBid: ["ncaam", (f, roll) => {
    const b = pickOne(f.bids, roll); if (!b) return null;
    const years = f.bids.map(x => x.year).filter(y => Math.abs(y - b.year) >= 4), wrong = [];
    for (const y of shuffled(years, roll)) if (wrong.length < 3 && wrong.every(w => Math.abs(w - y) >= 4)) wrong.push(y);
    return { ask: `When did the ${b.team} first play in the NCAA tournament?`, right: String(b.year), wrong: wrong.map(String) };
  }],
  heismanTeam: ["ncaaf", (f, roll) => { const h = pickOne(f.heismans, roll); return h && { ask: `Which team did ${h.name} play for in the ${h.year} Heisman season?`, right: h.team, wrong: others(f.heismans.map(x => x.team), [h.team], 3, roll) }; }],
  heismanYear: ["ncaaf", (f, roll) => {
    const h = pickOne(f.heismans, roll); if (!h) return null;
    const near = f.heismans.filter(x => x.year !== h.year && Math.abs(x.year - h.year) <= 6).map(x => x.name);
    return { ask: `Who won the Heisman Trophy in ${h.year}?`, right: h.name, wrong: others(near, [h.name], 3, roll) };
  }],
  bowlWins: ["ncaaf", (f, roll) => { const m = mostOf(f.bowls, 6, roll); return m && { ask: "Which of these teams has won the most bowl games?", ...m }; }],
  footballHome: ["ncaaf", (f, roll) => { const h = pickOne(f.homes.ncaaf, roll); return h && { ask: `Which football team plays at ${h.venue}?`, right: h.team, wrong: others(f.homes.ncaaf.map(x => x.team), [h.team], 3, roll) }; }],
  hoopsHome: ["ncaam", (f, roll) => { const h = pickOne(f.homes.ncaam, roll); return h && { ask: `Which basketball team plays at ${h.venue}?`, right: h.team, wrong: others(f.homes.ncaam.map(x => x.team), [h.team], 3, roll) }; }],
};
// A round's questions, each of a different kind, decided by the seed alone.
export function questionsFor(facts, seed, sport = "") {
  const roll = dice(seed), out = [];
  const kinds = shuffled(Object.keys(MAKERS).filter(k => !sport || MAKERS[k][0] === sport), roll);
  for (let i = 0; out.length < QUESTIONS && i < 60; i++) {
    const [of, make] = MAKERS[kinds[i % kinds.length]], q = make(facts, roll);
    if (!q || q.wrong.length !== 3 || new Set([q.right, ...q.wrong]).size !== 4 || out.some(o => o.q === q.ask)) continue;
    const answers = shuffled([q.right, ...q.wrong], roll);
    out.push({ sport: of, q: q.ask, a: answers, right: answers.indexOf(q.right) });
  }
  return out.length === QUESTIONS ? out : null;
}
let factsCache = null;
async function facts(loadHistory, now) {
  if (factsCache && now - factsCache.at < 6 * 3600000) return factsCache.facts;
  const [ncaaf, ncaam] = await Promise.all([loadHistory("ncaaf"), loadHistory("ncaam")]);
  if (!ncaaf?.teams || !ncaam?.teams) return factsCache?.facts || null;
  factsCache = { at: now, facts: triviaFacts({ ncaaf, ncaam }) };
  return factsCache.facts;
}

// ---- What a room is doing ---------------------------------------------------
const seen = "NOT p.is_private AND NOT p.lounge_hidden AND NOT COALESCE(p.debate_blocked, FALSE)";
async function board(db, room, now) {
  const week = weekOf(now), before = weekBefore(week);
  const top = (w, n) => db.query(
    `SELECT r.owner_id, r.score FROM lounge_records r JOIN profiles p ON p.owner_id = r.owner_id
     WHERE r.week=$1 AND r.room=$2 AND ${seen} ORDER BY r.score DESC, r.set_at ASC LIMIT ${n}`, [recordWeek(w), room]);
  return { week, top: (await top(week, BOARD_MAX)).rows, last: (await top(before, 1)).rows };
}
async function fansOf(db, ids) {
  if (!ids.length) return [];
  return (await db.query("SELECT play_id, owner_id, score, marks, started_at, done_at FROM lounge_play_fans WHERE play_id = ANY($1) ORDER BY started_at", [ids])).rows;
}
async function visible(db, owners) {
  const ids = [...new Set(owners.filter(Boolean))];
  if (!ids.length) return new Set();
  return new Set((await db.query(`SELECT p.owner_id FROM profiles p WHERE p.owner_id = ANY($1) AND ${seen}`, [ids])).rows.map(r => r.owner_id));
}
const roundOf = row => JSON.parse(row.data);
const closeOf = open => open[QUESTIONS - 1] + ANSWER_MS;

// One item as the pages see it, or null when someone in it is not shown. Owner
// ids never leave: people are a name and a public id.
function shown(row, fans, who) {
  const at = Number(row.created_at), mine = fans.filter(f => f.play_id === row.id), out = { id: row.id, kind: row.kind, at };
  if (row.kind === "quiz") {
    const players = mine.filter(f => who(f.owner_id)).map(f => ({ ...who(f.owner_id), marks: f.marks, score: Number(f.score) }));
    if (!players.length) return null;
    return { ...out, by: who(row.owner_id) || players[0], open: roundOf(row).open, players };
  }
  const by = who(row.owner_id), to = row.to_id ? who(row.to_id) : null;
  if (!by || row.to_id && !to) return null;
  if (row.kind === "five") return { ...out, by, to, back: row.state === "back" ? Number(row.data) : null };
  const done = row.state === "done", run = (owner, name) => {
    const f = mine.find(x => x.owner_id === owner);
    return { ...name, run: !f ? "ready" : f.done_at ? "played" : "playing", ...(done && f ? { score: Number(f.score), log: JSON.parse(f.marks || "[]") } : {}) };
  };
  return { ...out, state: row.state, by: run(row.owner_id, by), to: to && run(row.to_id, to), ...(done ? { seed: row.seed } : {}) };
}
async function present(db, rows, people, now, room) {
  const fans = await fansOf(db, rows.filter(r => r.kind !== "five").map(r => r.id)), b = room == null ? null : await board(db, room, now);
  const owners = [...rows.flatMap(r => [r.owner_id, r.to_id]), ...fans.map(f => f.owner_id), ...(b ? [...b.top, ...b.last].map(r => r.owner_id) : [])];
  const ok = await visible(db, owners), names = ok.size ? await people(db, [...ok]) : new Map();
  const who = id => { const p = ok.has(id) && names.get(id); return p && PUBLIC_ID_RE.test(p.pid) ? { pid: p.pid, name: p.name } : null; };
  const line = r => ({ ...who(r.owner_id), score: Number(r.score) });
  return { items: rows.map(r => shown(r, fans, who)).filter(Boolean), board: b && { week: b.week, top: b.top.map(line).filter(r => r.pid), last: b.last.map(line).filter(r => r.pid)[0] || null } };
}
export async function readPlay(db, room, people, now = Date.now()) {
  const rows = (await db.query(
    `SELECT id, room, kind, owner_id, to_id, state, seed, data, created_at FROM lounge_play
     WHERE room=$1 AND until_at > $2 AND state <> 'alone' ORDER BY created_at DESC LIMIT 40`, [room, now])).rows;
  return { now, ...await present(db, rows, people, now, room) };
}

// ---- Actions ----------------------------------------------------------------
const no = (status, error, more = {}) => ({ status, payload: { ok: false, error, ...more } });
const ok = more => ({ status: 200, payload: { ok: true, ...more } });
const inRoom = (p, room, now) => !!p && !p.is_private && !p.lounge_hidden && p.lounge_room === room && Number(p.lounge_at || 0) > now - HERE_MS;
const newSeed = () => parseInt(newId().replace(/[^0-9a-z]/g, "").slice(0, 6), 36) % 2147483647;
async function insert(db, row) {
  const made = await db.query(
    "INSERT INTO lounge_play(id, room, kind, owner_id, to_id, state, seed, data, created_at, until_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT DO NOTHING RETURNING id",
    [row.id, row.room, row.kind, row.owner_id, row.to_id || null, row.state, row.seed || 0, row.data || null, row.created_at, row.until_at]);
  return made.rows[0] ? row : null;
}
const one = async (db, id) => (await db.query("SELECT id, room, kind, owner_id, to_id, state, seed, data, created_at, until_at FROM lounge_play WHERE id=$1", [id])).rows[0];
const itemFor = async (db, row, people, now) => (await present(db, [row], people, now, null)).items[0] || null;

// Another fan in this room, or why not.
async function reach(db, { owner, profile, shy, room, to, now }) {
  if (shy === "stopped") return { error: no(403, "This is off for you: something you wrote broke the fan code.", { stopped: true }) };
  if (!inRoom(profile, room, now)) return { error: no(403, profile.is_private || profile.lounge_hidden ? "Turn on \"Show me to other fans\" first." : "Join the room first.") };
  if (!PUBLIC_ID_RE.test(String(to || ""))) return { error: no(400, "Pick a fan in the room.") };
  const them = (await db.query("SELECT owner_id, is_private, lounge_hidden, lounge_room, lounge_at FROM profiles WHERE public_id=$1", [String(to)])).rows[0];
  if (them?.owner_id === owner.ownerId) return { error: no(409, "That's you.") };
  if (!inRoom(them, room, now)) return { error: no(404, "That fan just left.") };
  return { them };
}

// The Lounge's badges (Build 1229U) are kept the moment they are earned, since
// everything here is gone after a day. A failure never stops the play.
async function award(db, badge, owners, now) {
  for (const owner of owners) {
    try {
      await db.query("INSERT INTO profile_badges(public_id, badge, earned_at) SELECT public_id, $2, $3 FROM profiles WHERE owner_id=$1 ON CONFLICT DO NOTHING", [owner, badge, now]);
    } catch (error) { console.error("lounge badge skipped", error?.code || error); }
  }
}
export const FIVES_FOR_BADGE = 3, ROUND_FOR_BADGE = 3;
async function fivedWith(db, owner, now) {
  const rows = (await db.query("SELECT owner_id, to_id FROM lounge_play WHERE kind='five' AND state='back' AND created_at > $2 AND (owner_id=$1 OR to_id=$1)", [owner, now - PLAY_KEEP_MS])).rows;
  return new Set(rows.map(r => r.owner_id === owner ? r.to_id : r.owner_id)).size;
}

// A high five waits a minute for the other fan. Giving one to a fan who is
// waiting for yours is the return, so two at once always meet.
async function five(db, ctx) {
  const { owner, room, now, people } = ctx, { them, error } = await reach(db, ctx);
  if (error) return error;
  const met = (await db.query(
    `UPDATE lounge_play SET state='back', data=$4, until_at=$5
     WHERE id=(SELECT id FROM lounge_play WHERE kind='five' AND state='open' AND room=$1 AND owner_id=$2 AND to_id=$3 AND until_at > $6 ORDER BY created_at DESC LIMIT 1)
       AND state='open' RETURNING *`, [room, them.owner_id, owner.ownerId, String(now), now + 20000, now])).rows[0];
  if (met) for (const fan of [owner.ownerId, them.owner_id]) if (await fivedWith(db, fan, now) >= FIVES_FOR_BADGE) await award(db, "sixth-man", [fan], now);
  if (met) return ok({ now, item: await itemFor(db, met, people, now) });
  const mine = (await db.query("SELECT state, created_at FROM lounge_play WHERE kind='five' AND owner_id=$1 AND to_id=$2 AND created_at > $3 ORDER BY created_at DESC LIMIT 20",
    [owner.ownerId, them.owner_id, now - PLAY_KEEP_MS])).rows;
  if (mine[0] && now - Number(mine[0].created_at) < (mine[0].state === "open" ? FIVE_MS : FIVE_AGAIN_MS)) return no(409, mine[0].state === "open" ? "Your hand is already up." : "You two just did.");
  let left = 0; while (left < mine.length && mine[left].state === "open") left++;
  if (left >= FIVES_UNRETURNED) return no(409, "They have not returned your last few. Let them come to you.");
  const row = await insert(db, { id: newId(), room, kind: "five", owner_id: owner.ownerId, to_id: them.owner_id, state: "open", created_at: now, until_at: now + FIVE_MS });
  return ok({ now, item: await itemFor(db, row, people, now) });
}

// Starts a run at the hoop: on your own, against a fan (`to`), or the answer
// to a challenge (`id`). Both sides of a challenge get the same hoop.
async function shoot(db, ctx) {
  const { owner, room, now, people, body, shy } = ctx;
  // A page still on the old rules would count a different game from this one.
  if (body.rules !== SHOT.rules) return no(409, "Pop-a-shot has changed. Reload the page to play.");
  let row;
  if (body.id) {
    row = isTopicId(body.id) ? await one(db, body.id) : null;
    if (!row || row.kind !== "shot" || row.to_id !== owner.ownerId || row.state !== "open" || Number(row.until_at) <= now) return no(404, "That challenge is over.");
  } else if (body.to) {
    const { them, error } = await reach(db, ctx);
    if (error) return error;
    const open = (await db.query("SELECT owner_id, to_id, state, created_at, until_at FROM lounge_play WHERE kind='shot' AND created_at > $1 AND to_id IS NOT NULL AND (owner_id=$2 OR to_id=$2)", [now - NO_THANKS_MS, owner.ownerId])).rows;
    const live = r => r.state === "open" && Number(r.until_at) > now;
    if (open.some(r => live(r) && [r.owner_id, r.to_id].includes(them.owner_id))) return no(409, "You two already have a game on.");
    if (open.some(r => r.state === "no" && r.owner_id === owner.ownerId && r.to_id === them.owner_id)) return no(409, "They can't play right now. Try again later.");
    if (open.filter(r => live(r) && r.owner_id === owner.ownerId).length >= DUELS_OPEN) return no(409, "Finish the challenges you have open first.");
    row = await insert(db, { id: newId(), room, kind: "shot", owner_id: owner.ownerId, to_id: them.owner_id, state: "open", seed: newSeed(), created_at: now, until_at: now + DUEL_MS });
  } else {
    row = await insert(db, { id: newId(), room, kind: "shot", owner_id: owner.ownerId, state: shy || !inRoom(ctx.profile, room, now) ? "alone" : "open", seed: newSeed(), created_at: now, until_at: now + SHOT.most / 60 * 1000 + RUN_LATE_MS });
  }
  const began = await db.query("INSERT INTO lounge_play_fans(play_id, owner_id, started_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING play_id", [row.id, owner.ownerId, now]);
  if (!began.rows[0]) return no(409, "You already played this one.");
  return ok({ now, id: row.id, seed: row.seed, rules: SHOT.rules, item: await itemFor(db, row, people, now) });
}
async function shot(db, ctx) {
  const { owner, now, people, body } = ctx, row = isTopicId(body.id) ? await one(db, body.id) : null;
  const run = row?.kind === "shot" && (await db.query("SELECT started_at, done_at FROM lounge_play_fans WHERE play_id=$1 AND owner_id=$2", [row.id, owner.ownerId])).rows[0];
  if (!run) return no(404, "That game is over.");
  if (run.done_at) return no(409, "That score is already in.");
  const game = countShots(row.seed, body.log), took = now - Number(run.started_at);
  if (!game || took < game.ticks / 60 * 1000 - 1500) return no(400, "That game could not be counted.");
  if (took > game.ticks / 60 * 1000 + RUN_LATE_MS) return no(400, "That took too long to count. Play another.");
  const wrote = await db.query("UPDATE lounge_play_fans SET score=$3, marks=$4, done_at=$5 WHERE play_id=$1 AND owner_id=$2 AND done_at IS NULL RETURNING play_id",
    [row.id, owner.ownerId, game.score, JSON.stringify(body.log), now]);
  if (!wrote.rows[0]) return no(409, "That score is already in.");
  if (row.state === "open") {
    const done = Number((await db.query("SELECT COUNT(*) AS n FROM lounge_play_fans WHERE play_id=$1 AND done_at IS NOT NULL", [row.id])).rows[0].n);
    // Long enough for the room to watch it back.
    if (done >= (row.to_id ? 2 : 1)) { row.state = "done"; await db.query("UPDATE lounge_play SET state='done', until_at=$2 WHERE id=$1", [row.id, now + (row.to_id ? 180000 : 60000)]); }
  }
  const key = [recordWeek(weekOf(now)), row.room, owner.ownerId];
  const was = Number((await db.query("SELECT score FROM lounge_records WHERE week=$1 AND room=$2 AND owner_id=$3", key)).rows[0]?.score || 0);
  const top = (await board(db, row.room, now)).top.filter(r => r.owner_id !== owner.ownerId)[0];
  if (game.score > 0 && ctx.shy !== "stopped") await db.query(
    `INSERT INTO lounge_records(week, room, owner_id, score, set_at) VALUES($1,$2,$3,$4,$5)
     ON CONFLICT(week, room, owner_id) DO UPDATE SET score=EXCLUDED.score, set_at=EXCLUDED.set_at WHERE EXCLUDED.score > lounge_records.score`, [...key, game.score, now]);
  const { items, board: standing } = await present(db, [row], people, now, row.room);
  return ok({ now, score: game.score, made: game.made, best: Math.max(was, game.score), better: game.score > was,
    // The room's best is a public title, so only a fan who is shown can hold it.
    record: ctx.shy ? false : game.score > Math.max(was, Number(top?.score || 0)), item: items[0] || null, board: standing });
}
async function decline(db, { owner, now, body }) {
  if (!isTopicId(body.id)) return no(400, "That challenge is over.");
  // The other fan only sees that it closed.
  await db.query("UPDATE lounge_play SET state='no', until_at=$3 WHERE id=$1 AND to_id=$2 AND kind='shot' AND state='open'", [body.id, owner.ownerId, now]);
  return ok({ now });
}

// Starts a round, or joins the one the room is already playing.
async function quiz(db, ctx) {
  const { owner, room, now, people, body, shy } = ctx, sport = ["ncaaf", "ncaam"].includes(body.sport) ? body.sport : "";
  const running = async () => (await db.query("SELECT id, room, kind, owner_id, to_id, state, seed, data, created_at FROM lounge_play WHERE kind='quiz' AND state='open' AND room=$1 LIMIT 1", [room])).rows[0];
  const joinable = r => r && closeOf(roundOf(r).open) - 3000 > now;
  const aside = !!shy || !inRoom(ctx.profile, room, now);
  let row = aside ? null : await running();
  if (!joinable(row)) {
    if (row) await db.query("UPDATE lounge_play SET state='over' WHERE id=$1", [row.id]);
    const known = await facts(ctx.loadHistory, now), seed = newSeed(), qs = known && questionsFor(known, seed, sport);
    if (!qs) return no(503, "Trivia could not load. Try again.");
    // A few seconds for others to join when there is anyone to join.
    const near = aside ? 0 : Number((await db.query(`SELECT COUNT(*) AS n FROM profiles p WHERE p.lounge_room=$1 AND p.lounge_at > $2 AND p.owner_id <> $3 AND ${seen}`, [room, now - HERE_MS, owner.ownerId])).rows[0].n);
    const first = now + (near ? TOGETHER_MS : ALONE_MS), open = Array.from({ length: QUESTIONS }, (_, i) => first + i * (ANSWER_MS + REVEAL_MS));
    const mine = { id: newId(), room, kind: "quiz", owner_id: owner.ownerId, state: aside ? "alone" : "open", seed, data: JSON.stringify({ open, qs }), created_at: now, until_at: closeOf(open) + STANDINGS_MS };
    // Two fans starting at once end up in the same round: the second is not written.
    row = await insert(db, mine) || await running();
    if (!row) return no(503, "Trivia could not load. Try again.");
  }
  const { open, qs } = roundOf(row);
  // Questions already closed when you came in are not held against you.
  const marks = open.map(t => t + ANSWER_MS < now ? "-" : ".").join("");
  await db.query("INSERT INTO lounge_play_fans(play_id, owner_id, marks, started_at) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING", [row.id, owner.ownerId, marks, now]);
  const me = (await fansOf(db, [row.id])).find(f => f.owner_id === owner.ownerId);
  if (!me.marks.includes(".")) return no(409, "The others are still finishing. One moment.");
  return ok({ now, id: row.id, open, answerMs: ANSWER_MS, revealMs: REVEAL_MS, qs: qs.map(({ sport: of, q, a }) => ({ sport: of, q, a })), marks: me.marks, score: Number(me.score), item: await itemFor(db, row, people, now) });
}
// One answer to one question. The right one is told only once yours is in or
// the time is up.
async function answer(db, ctx) {
  const { owner, now, people, body } = ctx, row = isTopicId(body.id) ? await one(db, body.id) : null, q = body.q, pick = body.pick;
  if (row?.kind !== "quiz") return no(404, "That round is over.");
  const { open, qs } = roundOf(row);
  if (!Number.isInteger(q) || q < 0 || q >= QUESTIONS || !Number.isInteger(pick) || pick < -1 || pick > 3) return no(400, "Pick one of the answers.");
  if (now < open[q] - 250) return no(409, "That question is not up yet.");
  const late = now > open[q] + ANSWER_MS + LATE_MS;
  if (pick === -1 && now < open[q] + ANSWER_MS - 500) return no(400, "Pick one of the answers.");
  const right = !late && pick === qs[q].right;
  const wrote = (await db.query(
    `UPDATE lounge_play_fans SET marks=SUBSTR(marks,1,$3) || $4 || SUBSTR(marks,$5), score=score+$6
     WHERE play_id=$1 AND owner_id=$2 AND SUBSTR(marks,$7,1)='.' RETURNING marks, score`, [row.id, owner.ownerId, q, right ? "o" : "x", q + 2, right ? 1 : 0, q + 1])).rows[0];
  const fans = await fansOf(db, [row.id]), me = fans.find(f => f.owner_id === owner.ownerId);
  if (!me) return no(403, "Join the round first.");
  // Once nobody is left to wait for, the next question comes: at once for a fan
  // alone, and with time for every page to hear of it when there are others. A
  // fan who let the last question go by is not waited for.
  const waiting = fans.some(f => f.marks[q] === "." && (q === 0 || f.marks[q - 1] !== "."));
  if (wrote && !waiting && q === QUESTIONS - 1) await db.query("UPDATE lounge_play SET state='over' WHERE id=$1 AND state='open'", [row.id]);
  // Stayed to the last question and got at least one right.
  const finished = fans.filter(f => "ox".includes(f.marks[QUESTIONS - 1]) && Number(f.score) > 0);
  if (wrote && q === QUESTIONS - 1 && finished.length >= ROUND_FOR_BADGE) await award(db, "halftime-show", finished.map(f => f.owner_id), now);
  const wait = fans.length > 1 ? TOGETHER_NEXT_MS : right ? QUICK_MS : READ_MS;
  if (wrote && !waiting && q + 1 < QUESTIONS && open[q + 1] > now + wait) {
    const sooner = open[q + 1] - now - wait, moved = open.map((t, i) => i > q ? t - sooner : t);
    const set = await db.query("UPDATE lounge_play SET data=$2, until_at=$3 WHERE id=$1 AND (SELECT COUNT(*) FROM lounge_play_fans WHERE play_id=$1) = $4 RETURNING id",
      [row.id, JSON.stringify({ open: moved, qs }), closeOf(moved) + STANDINGS_MS, fans.length]);
    if (set.rows[0]) { row.data = JSON.stringify({ open: moved, qs }); }
  }
  return ok({ now, q, right: qs[q].right, got: me.marks[q] === "o", marks: me.marks, score: Number(me.score), open: roundOf(row).open, item: await itemFor(db, row, people, now) });
}

const DO = { five, shoot, shot, no: decline, quiz, answer };
export async function playIn(db, { owner, profile, founder, body, ipKey, people, allowed, loadHistory, now = Date.now() }) {
  const run = Object.hasOwn(DO, String(body?.do)) ? DO[body.do] : null, room = String(body?.room ?? "");
  if (!run) return no(400, "Unknown action.");
  if (!ROOMS.has(room)) return no(400, "Pick a room from the list.");
  if (!await allowed()) return no(429, "That's a lot of playing for one day. Come back tomorrow.");
  const stopped = !founder && (profile.debate_blocked || await connectionStopped(db, ipKey));
  if (["quiz", "shoot"].includes(body.do)) await sweepPlay(db, now);
  return run(db, { owner, profile, body, room, to: body.to, now, people, loadHistory, shy: stopped ? "stopped" : profile.is_private || profile.lounge_hidden ? "hidden" : "" });
}
