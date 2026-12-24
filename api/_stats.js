// Live team stats for the game window (Design A, 2026-12-23), kept apart from
// the request handler so the rules can be tested without a network.
//
// Rates are worked out here and rounded; a page never receives the provider's
// response, a player line or CFBD's own win chance (docs/PROVIDER_COMPLIANCE.md).
import { LIVE_RESERVE } from "./_live.js";

const MINUTE = 60000;
// Football is one read a game. Basketball is one read for every game in play.
export const STATS_DAILY = { ncaaf: 300, ncaam: 200 };
export const STATS_EVERY = 2 * MINUTE;
// Scores come first: what a day of live scores normally takes, kept back for
// every day left in the month before stats may spend anything.
const SCORES_A_DAY = 500;

export function mayReadStats(sport, remaining, spentToday, now = Date.now()) {
  const left = Number(remaining);
  if (remaining === null || remaining === undefined || !Number.isFinite(left)) return false;
  if (!(spentToday < STATS_DAILY[sport])) return false;
  const day = new Date(now), month = Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1);
  return left > LIVE_RESERVE + Math.ceil((month - now) / 86400000) * SCORES_A_DAY;
}

export function statsUrl(sport, id, games, now = Date.now()) {
  if (sport === "ncaaf") return `https://api.collegefootballdata.com/live/plays?gameId=${String(id).replace(/\D/g, "")}`;
  const starts = Object.values(games).map(g => g.t).filter(Number.isFinite);
  const iso = ms => new Date(ms).toISOString().slice(0, 19) + "Z";
  const from = starts.length ? Math.min(...starts) : now - 180 * MINUTE;
  return `https://api.collegebasketballdata.com/games/teams?startDateRange=${iso(from - 10 * MINUTE)}&endDateRange=${iso(now + 10 * MINUTE)}`;
}

// Number(null) is 0, and a missing stat is not a zero.
const num = v => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const round = (v, d) => (v === null || !Number.isFinite(v) ? null : Number(v.toFixed(d)));

function footballGame(row) {
  const side = where => (row?.teams || []).find(t => t?.homeAway === where);
  const home = side("home"), away = side("away");
  // Until both teams have had the ball, one side would read 0%.
  if (!home || !away || !(num(home.plays) > 0 && num(away.plays) > 0)) return null;
  const pair = (field, d, by = 1) => [home, away].map(t => (num(t[field]) === null ? null : round(num(t[field]) * by, d)));
  return {
    epa: pair("epaPerPlay", 2), success: pair("successRate", 0, 100), chance: pair("pointsPerOpportunity", 1), pass: pair("epaPerPass", 2),
    rush: pair("epaPerRush", 2), chances: pair("scoringOpportunities", 0), plays: pair("plays", 0), drives: pair("drives", 0),
  };
}

function basketballGame(home, away) {
  const line = s => ({
    pts: num(s?.points?.total), fgm: num(s?.fieldGoals?.made), fga: num(s?.fieldGoals?.attempted),
    tpm: num(s?.threePointFieldGoals?.made), tpa: num(s?.threePointFieldGoals?.attempted), fta: num(s?.freeThrows?.attempted),
    orb: num(s?.rebounds?.offensive), drb: num(s?.rebounds?.defensive), reb: num(s?.rebounds?.total), to: num(s?.turnovers?.total),
  });
  const h = line(home), a = line(away);
  // Nothing recorded yet, or only part of a box: no stats rather than wrong ones.
  if ([h, a].some(t => Object.values(t).includes(null) || t.fga < 1)) return null;
  const own = t => t.fga - t.orb + t.to + 0.475 * t.fta;
  const poss = (own(h) + own(a)) / 2;
  if (!(poss > 0)) return null;
  const pair = f => [f(h, a), f(a, h)];
  return {
    ppp: pair(t => round(t.pts / poss, 2)), efg: pair(t => round((t.fgm + 0.5 * t.tpm) / t.fga * 100, 0)),
    tov: pair(t => round(t.to / poss * 100, 0)), orb: pair((t, o) => (t.orb + o.drb ? round(t.orb / (t.orb + o.drb) * 100, 0) : null)),
    fg: pair(t => [t.fgm, t.fga]), three: pair(t => [t.tpm, t.tpa]), reb: pair(t => t.reb), to: pair(t => t.to),
  };
}

// {"cfbd-1": stats} or, for basketball, every game the read covered.
export function shapeStats(sport, data) {
  const games = {};
  if (sport === "ncaaf") {
    const stats = footballGame(data);
    if (stats && /^\d+$/.test(String(data.id))) games[`cfbd-${data.id}`] = stats;
    return games;
  }
  for (const row of Array.isArray(data) ? data : []) {
    if (!/^\d+$/.test(String(row?.gameId)) || games[`cbbd-${row.gameId}`]) continue;
    const [home, away] = row.isHome ? [row.teamStats, row.opponentStats] : [row.opponentStats, row.teamStats];
    const stats = basketballGame(home, away);
    if (stats) games[`cbbd-${row.gameId}`] = stats;
  }
  return games;
}
