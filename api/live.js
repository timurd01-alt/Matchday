// Live scores for games in progress.
//
// The site is a static GitHub Pages build refreshed at most hourly, so on its
// own it can only say "Score shown after final". This relays NCAA.com's public
// scoreboard (through the free ncaa-api service the build already reads for
// final scores) to the browser, trimmed to what a score line shows: state,
// period, clock and the two scores, keyed by NCAA.com's game id. The hourly
// build stamps that id on each fixture (live_ids.py).
//
// `?sport=&game=<NCAA.com id>` returns one game's box score -- team totals and
// each player's line, trimmed to the columns the page shows -- for the match
// window, the same way: trimmed and edge-cached
// (an hour once the game is final, since a final box no longer changes).
//
// Every response is edge-cached for 30 seconds, so the upstream sees about two
// reads a minute per sport however many people are watching (its public limit
// is 3 requests a second per IP). The two upstream paths are fixed: nothing a
// caller sends becomes part of a URL, so this cannot be used as an open proxy.
// Research and terms: docs/research/2026-12-05-live-scores.md.

import { setHeaders } from "./_accounts.js";

const UPSTREAM = (process.env.LIVE_UPSTREAM || "https://ncaa-api.henrygd.me").replace(/\/+$/, "");
const USER_AGENT = "MatchdayTerminalBot/1.0 (https://matchdayterminal.com)";
const SPORTS = new Set(["ncaam", "ncaaf"]);

// NCAA.com files a basketball game under its US Eastern date. A late tip runs
// past midnight, so until the morning yesterday's board is read as well.
function easternDays(now = new Date()) {
  const part = d => new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(d).reduce((o, p) => (o[p.type] = p.value, o), {});
  const today = part(now);
  const days = [`${today.year}/${today.month}/${today.day}`];
  if (Number(today.hour) < 6) {
    const y = part(new Date(now.getTime() - 24 * 3600e3));
    days.unshift(`${y.year}/${y.month}/${y.day}`);
  }
  return days;
}

function boardPaths(sport, now) {
  return sport === "ncaam"
    ? easternDays(now).map(day => `/scoreboard/basketball-men/d1/${day}`)
    // Football's board is by week; the current week holds today's games.
    : ["/scoreboard/football/fbs"];
}

async function readBoard(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const r = await fetch(UPSTREAM + path, { headers: { "User-Agent": USER_AGENT }, signal: controller.signal });
    if (!r.ok) throw new Error(`upstream ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

const score = v => (v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v));

// Only what a score line shows. Games not yet started are left out.
export function trimBoard(payload) {
  const games = {};
  for (const item of payload?.games || []) {
    const g = item?.game || {};
    const state = String(g.gameState || "").toLowerCase();
    if (!g.gameID || (state !== "live" && state !== "final")) continue;
    games[String(g.gameID)] = {
      s: state,
      p: String(g.currentPeriod || "").slice(0, 16),
      c: String(g.contestClock || "").slice(0, 8),
      h: score(g.home?.score),
      a: score(g.away?.score),
    };
  }
  return games;
}

const n = v => (v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v));

// Team totals only, as numbers, under short stable keys the page reads.
export function trimTeamStats(sport, t) {
  t = t || {};
  if (sport === "ncaam") {
    return {
      pts: n(t.points), fgm: n(t.fieldGoalsMade), fga: n(t.fieldGoalsAttempted),
      tpm: n(t.threePointsMade), tpa: n(t.threePointsAttempted),
      ftm: n(t.freeThrowsMade), fta: n(t.freeThrowsAttempted),
      orb: n(t.offensiveRebounds), reb: n(t.totalRebounds), ast: n(t.assists),
      to: n(t.turnovers), stl: n(t.steals), blk: n(t.blockedShots), pf: n(t.personalFouls),
    };
  }
  const pass = t.TeamPassingStats || {}, rush = t.TeamRushingStats || {}, def = t.TeamDefenseStats || {};
  const py = n(pass.passingYards), ry = n(rush.rushingYards);
  const ints = n(pass.passingInterceptions), fum = n(t.fumblesLost);
  return {
    fd: n(t.firstDowns), plays: n(t.teamPlays),
    yds: py == null && ry == null ? null : (py || 0) + (ry || 0),
    py, cmp: n(pass.passingCompletions), att: n(pass.passingAttempts),
    ry, rush: n(rush.rushingAttempts),
    tdc: n(t.thirdDowns), tda: n(t.thirdDownAttempts), fdc: n(t.fourthDowns), fda: n(t.fourthDownAttempts),
    to: ints == null && fum == null ? null : (ints || 0) + (fum || 0),
    pen: n(t.penalty), peny: n(t.penaltyYards), sacks: n(def.sacks),
  };
}

// NCAA.com sends football names in capitals ("JADEN CRAIG"); show them in
// normal case, keeping the capital after Mc, O', hyphens and apostrophes.
export function nameCase(name) {
  if (!name || name !== name.toUpperCase()) return name;
  return name.toLowerCase()
    .replace(/(^|[\s\-'.])([a-z])/g, (m, sep, ch) => sep + ch.toUpperCase())
    .replace(/\bMc([a-z])/g, (m, ch) => "Mc" + ch.toUpperCase())
    .replace(/\b(Ii|Iii|Iv)\b/g, w => w.toUpperCase());
}
const fullName = p => nameCase(`${p?.firstName || ""} ${p?.lastName || ""}`.trim().slice(0, 60));

// Each player's line, only the columns the match window shows.
export function trimPlayers(sport, list) {
  list = Array.isArray(list) ? list : [];
  if (sport === "ncaam") {
    return list.map(p => ({
      n: fullName(p), no: n(p.number), pos: String(p.position || "").slice(0, 4), st: !!p.starter,
      min: n(p.minutesPlayed), pts: n(p.points), reb: n(p.totalRebounds), orb: n(p.offensiveRebounds),
      ast: n(p.assists), stl: n(p.steals), blk: n(p.blockedShots), to: n(p.turnovers), pf: n(p.personalFouls),
      fgm: n(p.fieldGoalsMade), fga: n(p.fieldGoalsAttempted), tpm: n(p.threePointsMade), tpa: n(p.threePointsAttempted),
      ftm: n(p.freeThrowsMade), fta: n(p.freeThrowsAttempted),
    })).filter(p => p.n);
  }
  const of = cat => list.filter(p => p?.category === cat && fullName(p));
  return {
    pass: of("passing").map(p => ({ n: fullName(p), cmp: n(p.passingCompletions), att: n(p.passingAttempts),
      yds: n(p.passingYards), td: n(p.passingTDs), int: n(p.passingInterceptions) })),
    rush: of("rushing").map(p => ({ n: fullName(p), car: n(p.rushingAttempts), yds: n(p.rushingYards),
      td: n(p.rushingTDs), lng: n(p.rushingLong) })),
    rec: of("receiving").map(p => ({ n: fullName(p), rec: n(p.receivingReceptions), yds: n(p.receivingYards),
      td: n(p.receivingTDs), lng: n(p.receivingLong) })),
  };
}

export function trimBox(sport, payload) {
  const teams = payload?.teams || [];
  const side = home => {
    const team = teams.find(t => !!t.isHome === home);
    const box = (payload?.teamBoxscore || []).find(b => String(b.teamId) === String(team?.teamId));
    return box ? { team: trimTeamStats(sport, box.teamStats), players: trimPlayers(sport, box.playerStats) } : null;
  };
  const h = side(true), a = side(false);
  if (!h || !a) return null;
  const status = String(payload?.status || "").toUpperCase();
  return { s: status === "F" ? "final" : status === "I" ? "live" : "pre", home: h.team, away: a.team,
           players: { home: h.players, away: a.players } };
}

async function gameBox(res, sport, game) {
  if (!/^\d{4,12}$/.test(game)) return res.status(400).json({ ok: false, error: "bad game id" });
  let box = null;
  try {
    box = trimBox(sport, await readBoard(`/game/${game}/boxscore`));
  } catch (e) {
    box = null;
  }
  if (!box) {
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=15");
    return res.status(502).json({ ok: false, error: "box score unavailable" });
  }
  // A final box no longer changes; a live one is refreshed every 30 s.
  res.setHeader("Cache-Control", box.s === "final"
    ? "public, max-age=300, s-maxage=3600"
    : "public, max-age=10, s-maxage=30, stale-while-revalidate=30");
  return res.status(200).json({ ok: true, ...box });
}

export default async function handler(req, res) {
  setHeaders(req, res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ ok: false, error: "GET only" });
  const sport = String(req.query?.sport || "").toLowerCase();
  if (!SPORTS.has(sport)) return res.status(400).json({ ok: false, error: "sport must be ncaam or ncaaf" });
  if (req.query?.game != null) return gameBox(res, sport, String(req.query.game));

  const games = {};
  let failed = 0;
  const paths = boardPaths(sport, new Date());
  for (const path of paths) {
    try {
      Object.assign(games, trimBoard(await readBoard(path)));
    } catch (e) {
      failed += 1;
    }
  }
  if (failed === paths.length) {
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=15");
    return res.status(502).json({ ok: false, error: "scoreboard unavailable" });
  }
  res.setHeader("Cache-Control", "public, max-age=10, s-maxage=30, stale-while-revalidate=30");
  return res.status(200).json({ ok: true, at: new Date().toISOString(), games });
}
