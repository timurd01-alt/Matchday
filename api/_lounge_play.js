// Things fans do together in a Lounge room: high fives, and Pop-a-shot
// challenges with a weekly room record.
//
// One address, `?action=lounge-play`, takes every action (`do`), and what a
// room is doing travels with its chat (`readPlay` is added to `lounge-chat`),
// so seeing other fans costs no request a page does not already make.
//
// Nothing here is typed by a fan, so there are no words to check. Who may take
// part follows the Lounge: only fans who are in the room and shown can reach
// another fan. A hidden or private fan, or one stopped in Talk, can still
// shoot, but nobody else sees it. Nobody is ever made up.
//
// A page never sends a score. It sends when each shot was held and let go and
// from where, and the server plays the game again to count it.
import { connectionStopped, isTopicId, newId } from "./_debates.js";
import { HERE_MS, ROOMS } from "./_lounge.js";
import { PUBLIC_ID_RE } from "./_profiles.js";

export const PLAY_A_DAY = 1500, PLAY_KEEP_MS = 86400000, RECORD_KEEP_MS = 35 * 86400000;
export const FIVE_MS = 60000, FIVE_AGAIN_MS = 20000, FIVES_UNRETURNED = 3;
export const DUEL_MS = 600000, NO_THANKS_MS = 3600000, DUELS_OPEN = 3, RUN_LATE_MS = 60000;
export const BOARD_MAX = 5, SHOTS_MAX = 160;

export async function ensurePlaySchema(db) {
  // One row for each high five, challenge and solo game, gone after a
  // day. `until_at` is when the room stops being shown it.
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
  // Each fan's part in one: a run at the hoop.
  await db.query(`CREATE TABLE IF NOT EXISTS lounge_play_fans(
    play_id VARCHAR(12) NOT NULL REFERENCES lounge_play(id) ON DELETE CASCADE,
    owner_id VARCHAR(64) NOT NULL,
    score INT NOT NULL DEFAULT 0,
    marks TEXT NOT NULL DEFAULT '',
    started_at BIGINT NOT NULL,
    done_at BIGINT,
    PRIMARY KEY(play_id, owner_id)
  )`);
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

// One item as the pages see it, or null when someone in it is not shown. Owner
// ids never leave: people are a name and a public id.
function shown(row, fans, who) {
  const at = Number(row.created_at), mine = fans.filter(f => f.play_id === row.id), out = { id: row.id, kind: row.kind, at };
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
     WHERE room=$1 AND until_at > $2 AND state <> 'alone' AND kind IN ('five','shot') ORDER BY created_at DESC LIMIT 40`, [room, now])).rows;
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
export const FIVES_FOR_BADGE = 3, RIVALS_FOR_BADGE = 2;
async function fivedWith(db, owner, now) {
  const rows = (await db.query("SELECT owner_id, to_id FROM lounge_play WHERE kind='five' AND state='back' AND created_at > $2 AND (owner_id=$1 OR to_id=$1)", [owner, now - PLAY_KEEP_MS])).rows;
  return new Set(rows.map(r => r.owner_id === owner ? r.to_id : r.owner_id)).size;
}
// How many different fans this one finished a Pop-a-shot challenge with today,
// scoring in each.
async function shotWith(db, owner, now) {
  const rows = (await db.query(
    `SELECT p.owner_id, p.to_id FROM lounge_play p JOIN lounge_play_fans f ON f.play_id=p.id AND f.owner_id=$1
     WHERE p.kind='shot' AND p.state='done' AND p.to_id IS NOT NULL AND p.created_at > $2 AND f.score > 0`, [owner, now - PLAY_KEEP_MS])).rows;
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
    if (row.to_id && row.state === "done") for (const fan of [row.owner_id, row.to_id]) if (await shotWith(db, fan, now) >= RIVALS_FOR_BADGE) await award(db, "halftime-show", [fan], now);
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

const DO = { five, shoot, shot, no: decline };
export async function playIn(db, { owner, profile, founder, body, ipKey, people, allowed, now = Date.now() }) {
  const run = Object.hasOwn(DO, String(body?.do)) ? DO[body.do] : null, room = String(body?.room ?? "");
  if (!run) return no(400, "Unknown action.");
  if (!ROOMS.has(room)) return no(400, "Pick a room from the list.");
  if (!await allowed()) return no(429, "That's a lot of playing for one day. Come back tomorrow.");
  const stopped = !founder && (profile.debate_blocked || await connectionStopped(db, ipKey));
  if (body.do === "shoot") await sweepPlay(db, now);
  return run(db, { owner, profile, body, room, to: body.to, now, people, shy: stopped ? "stopped" : profile.is_private || profile.lounge_hidden ? "hidden" : "" });
}
