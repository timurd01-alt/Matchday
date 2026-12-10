// CFP bracket challenge: the fixed 12-team tree, validation and scoring.
//
// A bracket is eleven seed numbers, one per game, in this slot order:
//   0-3   first round: 8/9, 5/12, 7/10, 6/11 (the higher seed hosts)
//   4-7   quarterfinals: 1, 4, 2 and 3 against those winners
//   8-9   semifinals: (1 side vs 4 side), (2 side vs 3 side)
//   10    national championship
// The tree has no reseeding, so a seed's path is fixed and two seeds can only
// ever meet in one slot. That is what lets a finished game from any feed be
// placed in the tree by its two teams alone. app-cfp-challenge.js carries the
// same constants; tests/test_cfp_challenge.py keeps the two identical.

export const CFP_FIRST_ROUND = [[8, 9], [5, 12], [7, 10], [6, 11]];
export const CFP_BYES = [1, 4, 2, 3];
export const CFP_POINTS = [1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 8];
const SLOTS = 11;

// Slots a seed passes through on its way to the title.
export function seedPath(seed) {
  const first = CFP_FIRST_ROUND.findIndex(pair => pair.includes(seed));
  const quarter = first >= 0 ? 4 + first : 4 + CFP_BYES.indexOf(seed);
  if (quarter < 4) return [];
  const semi = quarter <= 5 ? 8 : 9;
  return [...(first >= 0 ? [first] : []), quarter, semi, 10];
}

// The one slot where two seeds can meet, or -1.
export function meetingSlot(a, b) {
  const pb = new Set(seedPath(b));
  return seedPath(a).find(slot => pb.has(slot)) ?? -1;
}

// The two seeds a bracket sends into a slot.
export function slotEntrants(picks, slot) {
  if (slot < 4) return CFP_FIRST_ROUND[slot];
  if (slot < 8) return [CFP_BYES[slot - 4], picks[slot - 4]];
  if (slot < 10) return [picks[4 + (slot - 8) * 2], picks[5 + (slot - 8) * 2]];
  return [picks[8], picks[9]];
}

// A complete bracket whose every winner came out of the game before it.
export function parseBracket(raw) {
  if (!Array.isArray(raw) || raw.length !== SLOTS) return null;
  const picks = raw.map(Number);
  if (!picks.every(seed => Number.isInteger(seed) && seed >= 1 && seed <= 12)) return null;
  for (let slot = 0; slot < SLOTS; slot += 1) {
    if (!slotEntrants(picks, slot).includes(picks[slot])) return null;
  }
  return picks;
}

export function parseTiebreak(raw) {
  const value = Number(raw);
  return Number.isInteger(value) && value >= 0 && value <= 200 ? value : null;
}

// Winners by slot from finished games. `games` are the bowl board's playoff
// rows ({home, away, home_score, away_score, state}); `seedOf` maps a team
// name to its seed. A game between two seeds that cannot meet is ignored.
export function slotWinners(games, seedOf) {
  const winners = new Array(SLOTS).fill(0);
  const losers = [];
  let titleTotal = null;
  for (const game of games || []) {
    if (String(game?.state || "") !== "final") continue;
    const home = seedOf.get(game.home), away = seedOf.get(game.away);
    const hs = Number(game.home_score), as = Number(game.away_score);
    if (!home || !away || !Number.isFinite(hs) || !Number.isFinite(as) || hs === as) continue;
    const slot = meetingSlot(home, away);
    if (slot < 0) continue;
    winners[slot] = hs > as ? home : away;
    losers.push(hs > as ? away : home);
    if (slot === 10) titleTotal = hs + as;
  }
  return { winners, losers, titleTotal };
}

// Points won, and the most still reachable: an undecided slot still counts
// while the team picked for it has not been knocked out.
export function scoreBracket(picks, winners, losers) {
  const out = new Set(losers || []);
  let points = 0, possible = 0, correct = 0;
  picks.forEach((seed, slot) => {
    if (winners[slot]) {
      if (winners[slot] === seed) { points += CFP_POINTS[slot]; correct += 1; }
    } else if (!out.has(seed)) {
      possible += CFP_POINTS[slot];
    }
  });
  return { points, max: points + possible, correct };
}
