// Live scoreboard rules, kept apart from the request handler so they can be
// tested without a network or a database.
//
// CFBD and CBBD (one shared monthly pool, 30,000 calls on Tier 2) are read at
// most every twenty seconds per sport for the whole site, never once per visitor.
export const LIVE_SOURCES = {
  ncaaf: { url: "https://api.collegefootballdata.com/scoreboard?classification=fbs", prefix: "cfbd", dailyCalls: 500 },
  ncaam: { url: "https://api.collegebasketballdata.com/scoreboard", prefix: "cbbd", dailyCalls: 650 },
};
// Left for the engine and the hourly site build. If the plan ever drops back
// to the free 1,000 calls, this alone switches live scores off.
export const LIVE_RESERVE = 5000;
const MINUTE = 60000;

function periodLabel(sport, period, clock) {
  const n = Number(period);
  if (!Number.isInteger(n) || n < 1) return "";
  const regulation = sport === "ncaaf" ? 4 : 2;
  const over = /^0?0:00$/.test(String(clock || "").trim());
  if (n === regulation / 2 && over) return "HALF";
  if (n <= regulation) return ["1st", "2nd", "3rd", "4th"][n - 1];
  return n === regulation + 1 ? "OT" : `${n - regulation}OT`;
}

// Only what a score line shows. Never the provider's response: their terms bar
// passing raw data on, and a page has no use for the rest.
export function shapeBoard(sport, rows, now = Date.now()) {
  // `starts` stays on the server: when each game in play began (_stats.js).
  const games = {}, starts = {};
  let playing = 0, nextStart = null;
  for (const g of Array.isArray(rows) ? rows : []) {
    const start = Date.parse(g?.startDate);
    if (g?.status === "scheduled") {
      // Still waiting on a late tipoff counts as due; hours later it is not.
      if (Number.isFinite(start) && start > now - 180 * MINUTE && (nextStart === null || start < nextStart)) nextStart = start;
      continue;
    }
    const final = g?.status === "final" || g?.status === "completed";
    if (!final && g?.status !== "in_progress") continue;
    if (final && !(start > now - 12 * 60 * MINUTE)) continue;
    const h = g.homeTeam?.points, a = g.awayTeam?.points;
    if (!/^\d+$/.test(String(g.id)) || !Number.isInteger(h) || !Number.isInteger(a)) continue;
    const row = { s: final ? "final" : "live", h, a };
    if (!final) {
      playing += 1;
      starts[`${LIVE_SOURCES[sport].prefix}-${g.id}`] = { t: start };
      row.p = periodLabel(sport, g.period, g.clock);
      const clock = String(g.clock || "").trim();
      // College football overtime is untimed; a clock there means nothing.
      row.c = /^\d{1,2}:\d{2}$/.test(clock) && !(sport === "ncaaf" && Number(g.period) > 4) ? clock : "";
    }
    games[`${LIVE_SOURCES[sport].prefix}-${g.id}`] = row;
  }
  return { games, playing, nextStart, starts };
}

// Every score the board has shown, for the Watch Party's chart: one row per game
// each time its score or period changes. It comes from reads already made, so it
// costs no provider call.
export const TRAIL_KEEP_MS = 36 * 60 * MINUTE;
export function trailRows(board) {
  return Object.entries(board?.games || {}).filter(([, g]) => g.s === "final" || g.p)
    .map(([game, g]) => ({ game, p: g.s === "final" ? "FINAL" : g.p, c: g.c || "", h: g.h, a: g.a }));
}

// How long the stored board stands before one visitor's request may refresh it.
export function refreshAfter(sport, board, spentToday, now = Date.now()) {
  const cap = LIVE_SOURCES[sport].dailyCalls;
  if (spentToday >= cap) return Infinity;
  const due = board && (board.playing > 0 || (board.nextStart !== null && board.nextStart <= now + 2 * MINUTE));
  if (board && !due) return 15 * MINUTE;
  // Quick while the day is young; past half of its calls once a minute, past 80%
  // every other minute, so the late games are still covered inside the same cap.
  return spentToday >= cap * 0.8 ? 2 * MINUTE : spentToday >= cap * 0.5 ? MINUTE : 20000;
}

// How long an answer may be reused without asking the database (memory and
// edge). Eight seconds while anything is on or about to be; with nothing on,
// until two minutes before the next start, and never over ten minutes.
export function boardHolds(board, boardAt, now = Date.now()) {
  const short = 8000;
  if (!board || board.playing > 0 || !(now - Number(boardAt) < 15 * MINUTE)) return short;
  const next = board.nextStart === null || board.nextStart === undefined ? Infinity : board.nextStart - 2 * MINUTE - now;
  return Math.max(short, Math.min(10 * MINUTE, 15 * MINUTE - (now - Number(boardAt)), next));
}

// The engine's newest win chances for the games about to start (cloud/live_picks.py
// in the private engine writes them). Checked here, so a bad row never reaches a page.
export function shapePicks(body) {
  const pct = v => Number.isFinite(v) && v > 0 && v < 100;
  return (Array.isArray(body?.picks) ? body.picks : []).filter(p =>
    /^[\w:-]{1,64}$/.test(String(p?.id)) && (p.p === "h" || p.p === "a") && pct(p.m) &&
    Array.isArray(p.s) && p.s.length === 2 && p.s.every(pct) && Number.isFinite(Date.parse(p.t)) && Number.isFinite(Date.parse(p.k)));
}

// How long those win chances may be reused without asking the database, which sleeps (and
// stops using the free plan's hours) only after five quiet minutes. The engine looks 4 to 21
// minutes before a lock (pipeline/engine_timer.py), and its list names every game of the next
// day, so: two minutes while a lock's look is due and not in yet, else until the next one is,
// and never over fifteen minutes (it also looks once an hour before a day's first locks).
const LOOK = 21 * MINUTE, LOCK = 60 * MINUTE;
export function picksHold(picks, at, now = Date.now()) {
  const short = 2 * MINUTE, long = 15 * MINUTE;
  let next = Infinity;
  for (const p of picks || []) {
    const lock = Date.parse(p.k) - LOCK;
    if (lock > now && lock > Number(at) + LOOK && lock < next) next = lock;
  }
  return Math.max(short, Math.min(long, next - LOOK - now));
}

export function mayCall(remaining) {
  return remaining === null || remaining === undefined || Number(remaining) > LIVE_RESERVE;
}
