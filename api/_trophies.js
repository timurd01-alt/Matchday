// The fifty trophies (owner, 2026-12-26): names, artwork and requirements are
// the approved Matchday Fifty catalogue; each picture is assets/trophies/<id>.svg.
// They replaced the 23 badges before them, whose stored rows are kept.
//
// Every rule is worked out from a player's graded picks. What a pick row does
// not hold (the score, overtime, a neutral floor, conferences, seeds) comes from
// this season's finals and trophy-facts.js (pipeline/trophy_facts.py), joined by
// game id. A fact we do not have never earns anything: the trophy waits for it.
import { easternDay, isTeam, longestRun } from "./_profiles.js";
import { loadFinals } from "./_finals.js";

export const TROPHY_IDS = [
  "by-one", "at-the-horn", "regular", "fourth-and-short", "sixth-seed", "sweet-sixteen", "extra-session", "three-will-do", "snip-the-net", "bowl-bound",
  "century-club", "bring-the-chains", "maple-palace", "home-stand", "clean-sweep", "throwback-saturday", "heat-check", "all-access", "fifty-yard-line", "night-kick",
  "bracket-buster", "season-opener", "triple-splash", "keeper-of-the-jug", "road-kicks", "league-sweep", "shutout", "inside-the-pylon", "beyond-the-arc", "raise-the-banner",
  "twelve-over-five", "end-zone", "timeout", "letter-club", "toppled", "pigskin-classic", "board-work", "road-dog", "elite-eight", "postseason-citrus",
  "crown-jewel", "drawn-up", "touchdown-margin", "coachs-call", "march-glory", "front-page-upset", "two-for-two", "ring-season", "glass-slipper", "next-possession",
];

// Bits in trophy-facts.js. Keep in step with pipeline/trophy_facts.py.
export const FLAGS = { overtime: 1, neutral: 2, conference: 4, opening: 8, bowl: 16, title: 32, toppled: 64, tournament: 128, horn: 256 };

// {ncaaf: Map(number -> game), ncaam: Map}. The score is always there; `known`
// says whether the facts are.
export function joinGames(finals, facts) {
  const games = {};
  for (const comp of ["ncaaf", "ncaam"]) {
    games[comp] = new Map();
    for (const game of finals?.[comp] || []) {
      const number = /-(\d+)$/.exec(String(game?.id || ""))?.[1];
      const h = Number(game?.score?.home), a = Number(game?.score?.away);
      if (!number || !Number.isFinite(h) || !Number.isFinite(a) || h === a) continue;
      const fact = facts?.[comp]?.[number];
      const [bits = 0, homeConf = 0, awayConf = 0, homeSeed = 0, awaySeed = 0] = fact || [];
      const row = { h, a, known: !!fact, conf: { h: homeConf, a: awayConf }, seed: { h: homeSeed, a: awaySeed } };
      for (const [name, bit] of Object.entries(FLAGS)) row[name] = !!(bits & bit);
      games[comp].set(number, row);
    }
  }
  return games;
}

export function readFacts(script) {
  const line = /^window\.MATCHDAY_TROPHY_FACTS=(\{.*\});$/m.exec(String(script || ""));
  return line ? JSON.parse(line[1]) : null;
}

// One read every ten minutes per server, shared by every profile.
let held = null;
export async function loadGames(origin, now = Date.now()) {
  if (held && now - held.at < 600000) return held.games;
  try {
    const [finals, facts] = await Promise.all([
      loadFinals(origin),
      fetch(`${origin}/trophy-facts.js`, { redirect: "error" }).then(async r => (r.ok ? readFacts(await r.text()) : null)).catch(() => null),
    ]);
    if (!finals) return held?.games || null;
    const games = joinGames(finals, facts);
    games.ready = !!facts;
    held = { at: now, games };
    return games;
  } catch (error) {
    console.error("trophy games skipped", error?.code || error);
    return held?.games || null;
  }
}

// The men's tournament by date: its first round starts on the third Thursday of
// March. 0 the opening round, 1 the first round, 3 the round of 16, 4 the
// quarterfinals, 5 the semifinals, 6 the final.
export function tournamentRound(et) {
  const first = Math.floor(Date.UTC(et.season + 1, 2, 1) / 86400000);
  const thursday = first + ((7 - (first % 7)) % 7) + 14; // day 0 of the epoch was a Thursday
  const day = et.date - thursday;
  if (day < 0) return 0;
  return { 0: 1, 1: 1, 2: 2, 3: 2, 7: 3, 8: 3, 9: 4, 10: 4, 16: 5, 18: 6 }[day] ?? null;
}

const SATURDAY = 2; // days since the epoch, modulo 7
const group = (list, key) => {
  const map = new Map();
  for (const item of list) { const k = key(item); if (!map.has(k)) map.set(k, []); map.get(k).push(item); }
  return [...map.values()];
};
const distinct = (list, key) => new Set(list.map(key)).size;

// rows: graded picks, oldest first ({comp, match_id, pick, result, kickoff, home,
// away}). crowd: the same picks with how many fans picked the game and how many
// were on this side (crowdRows).
export function trophiesFor(rows, { games = null, crowd = [], favoriteTeam = null, now = Date.now() } = {}) {
  const today = easternDay(now - 4 * 3600000).date;
  const picks = rows.filter(row => row.result && (row.comp === "ncaaf" || row.comp === "ncaam")).map(row => {
    const clock = easternDay(row.kickoff), et = easternDay(Number(row.kickoff) - 4 * 3600000); // a start after midnight belongs to the night before
    const found = games?.[row.comp]?.get(/-(\d+)$/.exec(String(row.match_id || ""))?.[1]);
    const game = found && (found.h > found.a ? "h" : "a") === row.result ? found : null;
    const side = row.pick, hit = row.pick === row.result;
    return {
      hit, side, clock, et, foot: row.comp === "ncaaf", day: et.date, season: `${row.comp}:${et.season}`, team: side === "h" ? row.home : row.away,
      game, margin: game ? Math.abs(game.h - game.a) : null, facts: game?.known ? game : null,
      round: game?.known && game.tournament ? tournamentRound(et) : null, row,
    };
  });
  const hits = picks.filter(p => p.hit), foot = hits.filter(p => p.foot), hoops = hits.filter(p => !p.foot);
  const by = (list, points) => list.filter(p => p.margin === points).length;
  const saturday = p => p.day % 7 === SATURDAY;
  const atHome = p => p.side === "h" && p.facts && !p.facts.neutral;
  const onRoad = p => p.side === "a" && p.facts && !p.facts.neutral;
  const conf = p => p.facts?.conf[p.side] || 0;
  const seed = p => (p.round !== null ? p.facts.seed[p.side] : 0);
  const against = p => p.facts.seed[p.side === "h" ? "a" : "h"];
  const march = hoops.filter(p => p.round !== null);
  const days = group(picks, p => p.day), hitDays = list => group(list, p => p.day);
  const over = day => day[0].day < today; // a perfect day counts once the day is done
  const anySeason = (list, test) => group(list, p => p.season).some(test);
  const perfect = (list, n) => list.length >= n && list.every(p => p.hit);
  const sides = crowd.filter(c => c.result === c.pick && Number(c.pickers) > 0)
    .map(c => ({ foot: c.comp === "ncaaf", side: c.pick, all: Number(c.pickers), same: Number(c.same), match: `${c.comp}:${c.match_id}` }));
  const roadHits = new Set(hits.filter(onRoad).map(p => `${p.row.comp}:${p.row.match_id}`));

  const rules = {
    "by-one": by(hits, 1) >= 1,
    "at-the-horn": hoops.some(p => p.facts?.horn),
    regular: days.length >= 25,
    "fourth-and-short": longestRun(picks.filter(p => p.foot).map(p => p.hit)) >= 4,
    "sixth-seed": march.some(p => seed(p) === 6),
    "sweet-sixteen": march.some(p => p.round === 3),
    "extra-session": hits.some(p => p.facts?.overtime),
    "three-will-do": by(foot, 3) >= 1,
    "snip-the-net": march.some(p => p.round === 6),
    "bowl-bound": anySeason(foot.filter(p => p.facts?.bowl), list => list.length >= 3),
    "century-club": hoops.some(p => p.game?.[p.side] >= 100),
    "bring-the-chains": anySeason(foot.filter(p => p.team), list => distinct(list, p => p.team) >= 10),
    "maple-palace": hitDays(hoops.filter(p => saturday(p) && atHome(p))).some(list => list.length >= 5),
    "home-stand": hitDays(hits.filter(atHome)).some(list => list.length >= 5 && distinct(list, p => p.foot) === 2),
    "clean-sweep": days.some(day => over(day) && perfect(day, 6)),
    "throwback-saturday": hitDays(foot.filter(p => saturday(p) && atHome(p))).some(list => list.length >= 5),
    "heat-check": longestRun(picks.filter(p => !p.foot).map(p => p.hit)) >= 6,
    "all-access": hitDays(hits.filter(saturday)).some(list => distinct(list, p => p.foot) === 2),
    "fifty-yard-line": foot.filter(p => !(p.et.month === 12 && p.et.day >= 14) && p.et.month !== 1).length >= 50,
    "night-kick": foot.filter(p => p.clock.hour >= 20 || p.clock.hour < 4).length >= 3,
    "bracket-buster": march.some(p => p.round === 1 && seed(p) >= 10),
    "season-opener": foot.some(p => p.facts?.opening),
    "triple-splash": by(hoops, 3) >= 3,
    "keeper-of-the-jug": foot.some(p => p.margin !== null && p.margin <= 7 && isTeam(favoriteTeam, p.team)),
    "road-kicks": distinct(hoops.filter(p => p.team && onRoad(p)), p => p.team) >= 3,
    "league-sweep": group(picks.filter(p => p.facts?.conference), p => p.day).some(day => over(day) && perfect(day, 5)),
    shutout: foot.some(p => p.game && Math.min(p.game.h, p.game.a) === 0),
    "inside-the-pylon": by(foot, 8) >= 1,
    "beyond-the-arc": by(hoops, 3) >= 1,
    "raise-the-banner": anySeason(march.filter(p => p.round >= 5), list => list.length >= 3),
    "twelve-over-five": march.some(p => seed(p) === 12 && against(p) === 5),
    "end-zone": foot.some(p => p.game?.[p.side] >= 49),
    timeout: hitDays(hoops.filter(p => conf(p) && (p.clock.hour >= 18 || p.clock.hour < 4))).some(list => distinct(list, conf) >= 3),
    "letter-club": group(hits, p => p.et.season).some(list => list.filter(p => p.foot).length >= 10 && list.filter(p => !p.foot).length >= 10),
    toppled: hits.some(p => p.facts?.toppled),
    "pigskin-classic": picks.some(p => p.foot && p.facts?.opening),
    "board-work": hoops.filter(p => p.game && p.game.h + p.game.a < 120).length >= 4,
    "road-dog": sides.some(c => c.side === "a" && c.same / c.all < 0.25 && roadHits.has(c.match)),
    "elite-eight": anySeason(march.filter(p => p.round === 4), list => list.length >= 4),
    "postseason-citrus": foot.some(p => p.facts?.bowl && p.et.month === 1 && p.et.day === 1),
    "crown-jewel": anySeason(march.filter(p => p.round >= 3 && p.team), list => {
      const champion = list.find(p => p.round === 6)?.team;
      return !!champion && list.filter(p => p.team === champion).length >= 4;
    }),
    "drawn-up": hitDays(hoops.filter(conf)).some(list => group(list, conf).some(same => same.length >= 3)),
    "touchdown-margin": by(foot, 6) >= 1,
    "coachs-call": sides.filter(c => c.foot && c.all >= 20 && c.same * 2 < c.all).length >= 5,
    "march-glory": anySeason(march.filter(p => p.et.month === 3), list => list.length >= 20),
    "front-page-upset": sides.some(c => c.all >= 50 && c.same / c.all < 0.1),
    "two-for-two": days.some(day => over(day) && day.length === 2 && perfect(day, 2) && distinct(day, p => p.foot) === 2),
    "ring-season": foot.some(p => p.facts?.title),
    "glass-slipper": group(march.filter(p => p.team && seed(p) >= 10), p => `${p.season}:${p.team}`).some(list => distinct(list, p => p.round) >= 2),
    "next-possession": hoops.filter(p => p.margin !== null && p.margin <= 2).length >= 5,
  };
  return TROPHY_IDS.filter(id => rules[id]);
}
