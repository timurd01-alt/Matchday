// Live scores for games in progress.
//
// The site is a static GitHub Pages build refreshed at most hourly, so on its
// own it can only say "Score shown after final". This relays NCAA.com's public
// scoreboard (through the free ncaa-api service the build already reads for
// final scores) to the browser, trimmed to what a score line shows: state,
// period, clock and the two scores, keyed by NCAA.com's game id. The hourly
// build stamps that id on each fixture (live_ids.py).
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

export default async function handler(req, res) {
  setHeaders(req, res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ ok: false, error: "GET only" });
  const sport = String(req.query?.sport || "").toLowerCase();
  if (!SPORTS.has(sport)) return res.status(400).json({ ok: false, error: "sport must be ncaam or ncaaf" });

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
