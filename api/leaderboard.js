// Matchday verified leaderboard (Vercel + PostgreSQL).
//
// The browser may request a pick lock, but it never supplies authoritative
// totals. Picks are accepted only while the published fixture is UPCOMING and
// before kickoff; results are later read from Matchday's public generated data
// and totals are derived from those server-held rows.
//
// Rows are owned by either an anonymous device id or, once someone signs in,
// their account's stable owner key -- see `_accounts.js` for why the two share
// a column and how anonymous history gets claimed.

import { countable, countVisit, visitReport } from "./_visits.js";
import {
  PUBLIC_DATA_ORIGIN, LEGACY_HANDLE_POOL, collegeHandle, poolHandle, DEVICE_RE, SESSION_TTL_MS,
  PROVIDERS, providerConfigured, newClient, ensureSchema, setHeaders, requestIp,
  opaqueKey, consumeLimit, accountForToken, createSession, destroySession,
  redeemSigninCode, claimDevicePicks, reshuffleAccountHandle,
  deleteAccount, purgeDormantAccounts, recordAwake, usageReport,
  OWNER_RE, mergeGuestDevice, setRecoveryCode, recoveryOwner, recoveryMadeAt,
} from "./_accounts.js";
import crypto from "node:crypto";
import { loadFinals } from "./_finals.js";
import { loadGames } from "./_trophies.js";
import { parseBracket, parseTiebreak, slotWinners, scoreBracket } from "./_cfp_bracket.js";
import {
  PUBLIC_ID_RE, ensureProfile, parseProfileEdit, saveProfile, saveFollows, teamFans, profileStats, publicProfile, privateProfile, pickChance, scorecardChances, chanceFromScorecard, levelFor, roleFor, longestRun,
  storeMissingBadges, cleanJpeg, pictureRow, cleanPhoto, photoRow, packExtras, unpackExtras, FAN_UPLOADS, UPLOADS_OFF, shownPicture, shownAvatar,
  lockedReason, unlockKeys, keepSpot, spotLocked, readPage, pageWords,
} from "./_profiles.js";
import {
  BOARDS, MARKS, REPLY_MAX, TAKE_MAX, TRUSTED_AFTER, REPORTS_TO_HIDE, recordStrike, strikeMessage, stopWriter, connectionStopped, liftStop,
  isTopicId, newId, parseTopic, parseStance, parseEvidence, parseList, splitFor, crossSide, tagsFor,
  conferenceMap, fanbasesFor, gameTopicId, gameTopicFor, saveGameTopic,
} from "./_debates.js";
import { checkText, checkCaption, maskSwears } from "./_names.js";
import { alertsFor } from "./_alerts.js";
import { parseIdea, listIdeas, votesOf, waitingIdeas, ideaTaken, addIdea, voteIdea, judgeIdea } from "./_ideas.js";
import { SAY_A_DAY, readRoom, sayIn, reportMessage, chatQueue, judgeMessage } from "./_lounge_chat.js";
import { PLAY_A_DAY, playIn, readPlay } from "./_lounge_play.js";
import { cleanLook, packLook, unpackLook, lookLocked, loungeHere, loungeRegulars, loungeMe } from "./_lounge.js";

const ALLOWED_COMPS = new Set(["ncaaf", "ncaam"]);
const MATCH_RE = /^[A-Za-z0-9:_-]{1,100}$/;
// What one device or account may send. Below the shared-address limits, so one
// person can never use up a dorm's allowance alone.
export const PERSON_A_MINUTE = 90, PERSON_A_DAY = 600;

// A guest with no name of their own gets a stable one derived from the device
// id. Signed-in accounts carry a real handle row instead. The legacy pool, so
// growing the name list renames nobody.
function serverHandle(deviceId) {
  const digest = crypto.createHash("sha256").update(`handle:${deviceId}`).digest();
  const name = LEGACY_HANDLE_POOL[digest[0] % LEGACY_HANDLE_POOL.length];
  const tag = 1 + (digest.readUInt16BE(1) % 99);
  return `${name} #${tag}`;
}

// Who owns the rows this request touches: the session if there is a valid one,
// otherwise the anonymous device id the browser presented.
async function resolveOwner(db, body) {
  const account = await accountForToken(db, body?.token);
  if (account) {
    return { ownerId: account.owner_key, handle: collegeHandle(account.handle), account };
  }
  const deviceId = String(body?.deviceId || "");
  if (!DEVICE_RE.test(deviceId)) return null;
  // The name the page shows is the name on the board. The server used to
  // derive its own from the device id, so a guest saw one name, the board
  // showed another, and "new name" never reached the board at all
  // (2026-12-05). Only an assigned pool name is taken, never one an account
  // holds.
  let handle = poolHandle(body?.handle);
  if (handle && (await db.query("SELECT 1 FROM accounts WHERE handle=$1", [handle])).rows[0]) handle = "";
  return { ownerId: deviceId, handle: handle || serverHandle(deviceId), account: null };
}

// A guest's earlier picks follow the name they play under now, so the board
// never splits one player across two names.
async function renameGuestRows(db, owner) {
  if (owner.account) return;
  await db.query(
    "UPDATE verified_picks SET handle=$1 WHERE device_id=$2 AND handle IS DISTINCT FROM $1",
    [owner.handle, owner.ownerId]
  );
  await db.query(
    "UPDATE cfp_brackets SET handle=$1 WHERE device_id=$2 AND handle IS DISTINCT FROM $1",
    [owner.handle, owner.ownerId]
  );
}

// Every request that knows who is asking keeps that player's profile row
// alive and hands back the two things the page needs to link to it: the name
// to show (chosen, else the pool handle) and the public profile id.
async function profileFields(db, ownerId, handle) {
  const profile = await ensureProfile(db, ownerId, handle);
  return profile ? { name: profile.display_name || handle, chosenName: !!profile.display_name, pid: profile.public_id } : {};
}

async function loadCompetition(comp) {
  if (!ALLOWED_COMPS.has(comp)) return null;
  const response = await fetch(`${PUBLIC_DATA_ORIGIN}/data_${comp}.json`, {
    headers: { Accept: "application/json" }, redirect: "error",
  });
  if (!response.ok) return null;
  return response.json();
}

function findMatch(data, matchId) {
  return (data?.matches || []).find(match => String(match.id) === matchId) || null;
}

// data_<comp>.json holds only the current slate, so a pick whose game rolled
// off it before its owner next synced could never be graded: a player with ten
// picks sat on five graded ones and missed the season board (2026-11-15). The
// season's finals are published from the game archive; its ids carry the same
// provider number under the competition's prefix (cfbd-401858521 is
// ncaaf-401858521), so a pick is matched on that number within its sport.
async function loadSeasonFinals() {
  try {
    const history = await loadFinals(PUBLIC_DATA_ORIGIN);
    if (!history) return {};
    const finals = {};
    for (const comp of ALLOWED_COMPS) {
      const byNumber = new Map();
      for (const game of history?.[comp] || []) {
        const number = numericId(game?.id);
        const winner = finalWinner(game?.score);
        if (number && winner && game?.status === "FINISHED") byNumber.set(number, winner);
      }
      finals[comp] = byNumber;
    }
    return finals;
  } catch (_) {
    return {};
  }
}

function numericId(id) {
  const match = /-(\d+)$/.exec(String(id || ""));
  return match ? match[1] : "";
}

// College games cannot end level; a tied "final" is a provider placeholder
// (Build 1115A), never a result to grade.
function finalWinner(score) {
  const home = Number(score?.home), away = Number(score?.away);
  if (!Number.isFinite(home) || !Number.isFinite(away) || home === away) return "";
  return home > away ? "h" : "a";
}

async function lockPick(db, body) {
  const owner = await resolveOwner(db, body);
  const comp = String(body?.comp || "").toLowerCase();
  const matchId = String(body?.matchId || "");
  const pick = String(body?.pick || "").toLowerCase();
  if (!owner || !ALLOWED_COMPS.has(comp) || !MATCH_RE.test(matchId) || !["h", "d", "a"].includes(pick)) {
    return { status: 400, payload: { ok: false, error: "invalid pick" } };
  }
  const data = await loadCompetition(comp);
  const match = findMatch(data, matchId);
  const kickoff = Date.parse(match?.kickoff || "");
  if (!match || match.status !== "UPCOMING" || !Number.isFinite(kickoff) || kickoff <= Date.now() + 30000) {
    return { status: 409, payload: { ok: false, error: "pick window closed" } };
  }
  // A pick may be changed until kickoff; the window check above and the
  // kickoff guard on the update both refuse a change once the game is on.
  await db.query(
    `INSERT INTO verified_picks(device_id,comp,match_id,handle,pick,kickoff,created_at,home,away,pick_chance)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT(device_id,comp,match_id) DO UPDATE
       SET pick=EXCLUDED.pick, handle=EXCLUDED.handle, created_at=EXCLUDED.created_at,
           home=EXCLUDED.home, away=EXCLUDED.away, pick_chance=EXCLUDED.pick_chance
       WHERE verified_picks.result IS NULL AND verified_picks.kickoff > EXCLUDED.created_at + 30000`,
    [owner.ownerId, comp, matchId, owner.handle, pick, kickoff, Date.now(), teamName(match.home), teamName(match.away),
      pickChance(match, pick)]
  );
  await renameGuestRows(db, owner);
  return { status: 200, payload: { ok: true, handle: owner.handle, signedIn: !!owner.account, ...await profileFields(db, owner.ownerId, owner.handle) } };
}

const teamName = side => String(side?.name || "").slice(0, 80) || null;

async function fillPickChances(db, limit = 2000) {
  const rows = (await db.query(
    `SELECT device_id, comp, match_id, pick, kickoff, home, away FROM verified_picks
     WHERE pick_chance IS NULL AND result IS NOT NULL AND home IS NOT NULL ORDER BY kickoff DESC LIMIT $1`, [limit]
  )).rows;
  if (!rows.length) return 0;
  const response = await fetch(`${PUBLIC_DATA_ORIGIN}/matchday-cfb-snapshot.js`, { redirect: "error" });
  if (!response.ok) return 0;
  const games = scorecardChances(await response.text());
  let filled = 0;
  for (const row of rows) {
    const chance = chanceFromScorecard(row, games);
    if (chance == null) continue;
    await db.query(
      "UPDATE verified_picks SET pick_chance=$1 WHERE device_id=$2 AND comp=$3 AND match_id=$4 AND pick_chance IS NULL",
      [chance, row.device_id, row.comp, row.match_id]
    );
    filled += 1;
  }
  return filled;
}

// Picks made before team names were saved (Build 1215F) get them from the
// current slate or the season's published finals. A game in neither stays
// without names and simply does not count toward the favourite-team badges.
async function fillPickTeams(db, limit = 300) {
  const missing = await db.query(
    "SELECT DISTINCT comp, match_id FROM verified_picks WHERE home IS NULL LIMIT $1",
    [limit]
  );
  if (!missing.rows.length) return 0;
  const history = await loadFinals(PUBLIC_DATA_ORIGIN).catch(() => null);
  const names = new Map();
  for (const comp of new Set(missing.rows.map(row => row.comp))) {
    const slate = await loadCompetition(comp);
    for (const match of [...(history?.[comp] || []), ...(slate?.matches || [])]) {
      const home = teamName(match.home), away = teamName(match.away);
      if (!home || !away) continue;
      names.set(`${comp}:${match.id}`, [home, away]);
      names.set(`${comp}#${numericId(match.id)}`, [home, away]);
    }
  }
  let filled = 0;
  for (const row of missing.rows) {
    const pair = names.get(`${row.comp}:${row.match_id}`) || names.get(`${row.comp}#${numericId(row.match_id)}`);
    if (!pair) continue;
    await db.query(
      "UPDATE verified_picks SET home=$1, away=$2 WHERE comp=$3 AND match_id=$4 AND home IS NULL",
      [pair[0], pair[1], row.comp, row.match_id]
    );
    filled += 1;
  }
  return filled;
}

// Grades pending rows (device_id, comp, match_id) from the published results.
async function gradeRows(db, rows) {
  const datasets = new Map();
  for (const comp of new Set(rows.map(row => row.comp))) datasets.set(comp, await loadCompetition(comp));
  let finals = null;
  for (const row of rows) {
    const match = findMatch(datasets.get(row.comp), row.match_id);
    let result = match?.status === "FINISHED" ? String(match.score?.winner || "") : "";
    if (!match) {
      finals = finals || await loadSeasonFinals();
      result = finals[row.comp]?.get(numericId(row.match_id)) || "";
    }
    if (["h", "d", "a"].includes(result)) {
      await db.query(
        "UPDATE verified_picks SET result=$1,graded_at=$2 WHERE device_id=$3 AND comp=$4 AND match_id=$5 AND result IS NULL",
        [result, Date.now(), row.device_id, row.comp, row.match_id]
      );
    }
  }
}

// Everyone's finished picks, not only the visitor's. A pick used to be graded
// only when its own player came back, so the board stood still for anyone who
// did not (2026-12-05). At most once every five minutes, newest games first,
// so a postponed game that never goes final cannot crowd out the rest.
async function gradeEveryone(db) {
  if (!await consumeLimit(db, "grade:everyone", 300000, 1)) return;
  const pending = await db.query(
    `SELECT device_id,comp,match_id FROM verified_picks
     WHERE result IS NULL AND kickoff < $1 ORDER BY kickoff DESC LIMIT 500`,
    [Date.now()]
  );
  if (pending.rows.length) await gradeRows(db, pending.rows);
}

async function gradeAndCount(db, owner) {
  const pending = await db.query(
    "SELECT device_id,comp,match_id FROM verified_picks WHERE device_id=$1 AND result IS NULL LIMIT 500",
    [owner.ownerId]
  );
  await gradeRows(db, pending.rows);
  const stats = await db.query(
    `SELECT COUNT(*) FILTER (WHERE result IS NOT NULL)::int AS graded,
            COUNT(*) FILTER (WHERE result=pick)::int AS hits
     FROM verified_picks WHERE device_id=$1`,
    [owner.ownerId]
  );
  return stats.rows[0];
}

async function syncOwner(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  await renameGuestRows(db, owner);
  const stats = await gradeAndCount(db, owner);
  return {
    status: 200,
    payload: {
      ok: true,
      handle: owner.handle,
      signedIn: !!owner.account,
      canReshuffle: !!owner.account,
      ...stats,
      ...await profileFields(db, owner.ownerId, owner.handle),
    },
  };
}

// Trades the single-use code from the sign-in redirect for a session token,
// and folds the browser's anonymous history into the account it just proved.
async function exchangeSignin(db, body) {
  const redeemed = await redeemSigninCode(db, body?.code, body?.verifier);
  if (!redeemed) return { status: 400, payload: { ok: false, error: "sign-in expired, please try again" } };
  const account = await db.query("SELECT * FROM accounts WHERE owner_key=$1", [redeemed.owner_key]);
  if (!account.rows[0]) return { status: 400, payload: { ok: false, error: "sign-in expired, please try again" } };
  const row = account.rows[0];
  // The device id recorded when sign-in started is authoritative; a device id
  // supplied now is accepted only as a fallback for the same browser.
  const deviceId = redeemed.device_id || String(body?.deviceId || "");
  const claimed = await claimDevicePicks(db, row.owner_key, deviceId, row.handle);
  const token = await createSession(db, row.owner_key);
  const stats = await gradeAndCount(db, { ownerId: row.owner_key });
  return {
    status: 200,
    payload: {
      ok: true, token, handle: collegeHandle(row.handle), signedIn: true,
      canReshuffle: true, claimed,
      ...await profileFields(db, row.owner_key, collegeHandle(row.handle)),
      expiresAt: Date.now() + SESSION_TTL_MS, ...stats, openPicks: await openPicksFor(db, row.owner_key),
    },
  };
}

async function sessionState(db, body) {
  const account = await accountForToken(db, body?.token);
  if (!account) return { status: 200, payload: { ok: true, signedIn: false } };
  const stats = await gradeAndCount(db, { ownerId: account.owner_key });
  return {
    status: 200,
    payload: {
      ok: true, signedIn: true, handle: collegeHandle(account.handle),
      canReshuffle: true, ...stats,
      ...await profileFields(db, account.owner_key, collegeHandle(account.handle)),
    },
  };
}

async function reshuffle(db, body) {
  const account = await accountForToken(db, body?.token);
  if (!account) return { status: 401, payload: { ok: false, error: "sign in first" } };
  const handle = await reshuffleAccountHandle(db, account.owner_key);
  if (!handle) return { status: 409, payload: { ok: false, error: "no new name available, try again" } };
  return { status: 200, payload: { ok: true, handle, canReshuffle: true, ...await profileFields(db, account.owner_key, collegeHandle(handle)) } };
}

// Deleting requires the session, not just the account id: the person doing it
// must be the person signed in. The response carries no `token`, so the client
// drops its own copy and there is nothing left to present.
async function removeAccount(db, body) {
  const account = await accountForToken(db, body?.token);
  if (!account) return { status: 401, payload: { ok: false, error: "sign in first" } };
  const removed = await deleteAccount(db, account.owner_key);
  if (!removed) return { status: 409, payload: { ok: false, error: "account already gone" } };
  return { status: 200, payload: { ok: true, deleted: true, signedIn: false } };
}

// Pick rating (Build 1229Q, the owner's choice over hit rate, which safe picks
// and short records win): of 100 even games, how many this fan would be
// expected to call right; 50 is what the model's own chances expected. A fan's
// edge is right picks minus expected ones, over the luck in those games plus a
// prior worth PICK_PRIOR (skill differs by about 0.3 on the log-odds scale), so
// a short record stays near 50. Tested in docs/research/2026-12-24-fan-pick-rating.md.
const PICK_PRIOR = 1 / 0.3 ** 2;
export function pickRating(hits, expected, luck) {
  return Math.round(1000 / (1 + Math.exp(-(hits - expected) / (luck + PICK_PRIOR)))) / 10;
}

async function leaderboard(db, period) {
  const allowedPeriod = ["all", "week", "month"].includes(period) ? period : "all";
  const since = allowedPeriod === "week" ? Date.now() - 7 * 86400000
    : allowedPeriod === "month" ? Date.now() - 30 * 86400000 : 0;
  const minimum = allowedPeriod === "all" ? 10 : 3;
  try { await gradeEveryone(db); }
  catch (error) { console.error("grading sweep failed", error); }
  // Earned badges are put on record for profiles nobody has opened lately,
  // at most once every five minutes. Housekeeping: it never fails the board.
  try {
    if (await consumeLimit(db, "badges:store", 300000, 1)) {
      await fillPickTeams(db);
      await fillPickChances(db);
      await storeMissingBadges(db, ...(await profileContext()));
    }
  } catch (error) { console.error("badge store sweep failed", error); }
  // A private profile is on no board, as its own switch promises (Build 1229M).
  // Everyone with a graded pick is listed; only those past the minimum are
  // ranked, and only picks with a stored model chance count toward it: a
  // missing chance is never guessed. A Season board that hid everyone under ten
  // graded picks showed "No one has 10 graded picks yet" to a player
  // with ten picks in, five of them still to be played (2026-11-15).

  // An account's live handle wins over the one stamped on the row, so a
  // reshuffle renames the player everywhere at once.
  const rows = await db.query(
    `SELECT * FROM (SELECT COALESCE(MAX(a.handle), MAX(v.handle)) AS handle,
            MAX(p.display_name) AS display_name, MAX(p.public_id) AS pid,
            MAX(p.avatar) AS avatar, MAX(p.frame) AS frame, MAX(p.favorite_team) AS team, MAX(pp.version) AS picture_version,
            BOOL_OR(a.owner_key IS NOT NULL) AS verified,
            COUNT(*)::int AS graded,
            COUNT(*) FILTER (WHERE v.result=v.pick)::int AS hits,
            COUNT(v.pick_chance)::int AS rated,
            COUNT(*) FILTER (WHERE v.result=v.pick AND v.pick_chance IS NOT NULL)::int AS rated_hits,
            COALESCE(SUM(v.pick_chance/100.0),0)::float AS expected,
            COALESCE(SUM(v.pick_chance/100.0*(1-v.pick_chance/100.0)),0)::float AS luck
     FROM verified_picks v
     LEFT JOIN accounts a ON a.owner_key = v.device_id
     LEFT JOIN profiles p ON p.owner_id = v.device_id
     LEFT JOIN profile_pictures pp ON pp.public_id = p.public_id AND pp.status = 'approved'
     WHERE v.result IS NOT NULL AND v.graded_at >= $1 AND v.comp IN ('ncaaf','ncaam')
       AND NOT COALESCE(p.is_private, FALSE)
     GROUP BY v.device_id) f
     ORDER BY (rated >= $2) DESC, CASE WHEN rated >= $2 THEN (rated_hits - expected) / (luck + ${PICK_PRIOR}) END DESC,
              rated DESC, graded DESC
     LIMIT 200`,
    [since, minimum]
  );
  return {
    ok: true, minimum, period: allowedPeriod,
    board: rows.rows.map(({ display_name: chosen, picture_version: version, rated_hits: right, expected, luck, ...row }) => ({
      ...row, handle: collegeHandle(row.handle), name: chosen || null, pid: row.pid || null,
      avatar: shownAvatar(row.avatar, shownPicture(version)), picture: shownPicture(version),
      qualified: row.rated >= minimum, streak: 0,
      rating: row.rated >= minimum ? pickRating(right, expected, luck) : null,
    })),
  };
}

// What the community is picking: per-match counts for one competition's games
// that have not kicked off yet (plus those in the last day, so a finished
// game's split stays readable). Counts only -- no identities.
async function consensus(db, comp) {
  if (!ALLOWED_COMPS.has(comp)) return { ok: false, error: "invalid competition" };
  const rows = await db.query(
    `SELECT match_id,
            COUNT(*) FILTER (WHERE pick='h')::int AS h,
            COUNT(*) FILTER (WHERE pick='d')::int AS d,
            COUNT(*) FILTER (WHERE pick='a')::int AS a
     FROM verified_picks
     WHERE comp=$1 AND kickoff >= $2
     GROUP BY match_id`,
    [comp, Date.now() - 86400000]
  );
  const games = {};
  for (const row of rows.rows) games[row.match_id] = { h: row.h, d: row.d, a: row.a };
  return { ok: true, comp, games };
}

// A light feed of what people did: recent locked picks, and yesterday's
// records for anyone who had at least three picks graded that day. Handles are
// the assigned, pseudonymous ones already shown on the leaderboard.
async function gameNames(comp, matchIds) {
  const names = new Map();
  try {
    const data = await loadCompetition(comp);
    for (const match of data?.matches || []) {
      if (match?.home?.name && match?.away?.name) names.set(String(match.id), { home: match.home.name, away: match.away.name });
    }
    if (matchIds.every(id => names.has(id))) return names;
    const byNumber = new Map();
    for (const game of (await loadFinals(PUBLIC_DATA_ORIGIN))?.[comp] || []) {
      const number = numericId(game?.id);
      if (number && game?.home?.name && game?.away?.name) byNumber.set(number, { home: game.home.name, away: game.away.name });
    }
    for (const id of matchIds) if (!names.has(id) && byNumber.has(numericId(id))) names.set(id, byNumber.get(numericId(id)));
  } catch (_) {}
  return names;
}

async function activity(db, comp) {
  if (!ALLOWED_COMPS.has(comp)) return { ok: false, error: "invalid competition" };
  const picks = await db.query(
    `SELECT COALESCE(a.handle, v.handle) AS handle, p.display_name, p.public_id AS pid, v.match_id, v.pick, v.created_at
     FROM verified_picks v LEFT JOIN accounts a ON a.owner_key = v.device_id
     LEFT JOIN profiles p ON p.owner_id = v.device_id
     WHERE v.comp=$1 AND v.created_at >= $2
     ORDER BY v.created_at DESC LIMIT 25`,
    [comp, Date.now() - 7 * 86400000]
  );
  const dayStart = new Date(); dayStart.setUTCHours(0, 0, 0, 0);
  const since = dayStart.getTime() - 86400000;
  const days = await db.query(
    `SELECT COALESCE(MAX(a.handle), MAX(v.handle)) AS handle,
            MAX(p.display_name) AS display_name, MAX(p.public_id) AS pid,
            COUNT(*) FILTER (WHERE v.result=v.pick)::int AS wins,
            COUNT(*) FILTER (WHERE v.result<>v.pick)::int AS losses,
            MAX(v.graded_at) AS at
     FROM verified_picks v LEFT JOIN accounts a ON a.owner_key = v.device_id
     LEFT JOIN profiles p ON p.owner_id = v.device_id
     WHERE v.comp=$1 AND v.result IS NOT NULL AND v.graded_at >= $2 AND v.graded_at < $3
     GROUP BY v.device_id HAVING COUNT(*) >= 3
     ORDER BY COUNT(*) FILTER (WHERE v.result=v.pick) DESC LIMIT 5`,
    [comp, since, dayStart.getTime()]
  );
  // The page can only name a game still on its slate, so Recent activity
  // showed 1 of 23 picks once the rest had finished (2026-12-05). Each pick
  // carries its teams: from the slate, else from the season's results.
  const names = await gameNames(comp, picks.rows.map(row => row.match_id));
  const items = [
    ...picks.rows.map(row => ({ kind: "pick", handle: collegeHandle(row.handle), name: row.display_name || null, pid: row.pid || null, matchId: row.match_id, pick: row.pick, at: Number(row.created_at), ...(names.get(row.match_id) || {}) })),
    ...days.rows.map(row => ({ kind: "day", handle: collegeHandle(row.handle), name: row.display_name || null, pid: row.pid || null, wins: row.wins, losses: row.losses, at: Number(row.at) })),
  ].sort((x, y) => y.at - x.at).slice(0, 25);
  return { ok: true, comp, items };
}

// ---- Talk (Build 1217Q) ------------------------------------------------------
// Topics, answers, takes and replies; see _debates.js for the rules. Nothing
// here ever returns an owner id: people are shown by name and public id only,
// and an answer is only ever shown inside a count.
async function debatePeople(db, ownerIds) {
  const ids = [...new Set(ownerIds.filter(Boolean))];
  const people = new Map();
  if (!ids.length) return people;
  const rows = (await db.query(
    `SELECT p.owner_id, p.public_id, p.display_name, p.handle, a.handle AS account_handle
     FROM profiles p LEFT JOIN accounts a ON a.owner_key = p.owner_id WHERE p.owner_id = ANY($1)`, [ids]
  )).rows;
  for (const row of rows) {
    people.set(row.owner_id, {
      name: row.display_name || collegeHandle(row.account_handle || row.handle),
      pid: row.public_id, role: roleFor(row.public_id),
    });
  }
  return people;
}
const someone = { name: "A former player", pid: null, role: null };

async function isFounder(db, owner) {
  if (!owner) return false;
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  return !!profile && roleFor(profile.public_id) === "founder";
}

// The visitor totals, for the founder only.
async function founderVisits(db, body) {
  if (!await isFounder(db, await resolveOwner(db, body))) return { status: 403, payload: { ok: false, error: "not allowed" } };
  return { status: 200, payload: { ok: true, ...await visitReport(db) } };
}

async function loadTopic(db, topicId) {
  if (!isTopicId(topicId)) return null;
  return (await db.query("SELECT * FROM debate_topics WHERE id=$1", [topicId])).rows[0] || null;
}

// A game's own debate: the stored one, or the one its first answer will store.
async function loadGameTopic(db, body) {
  const comp = String(body?.comp || "").toLowerCase(), matchId = String(body?.matchId || "");
  if (!ALLOWED_COMPS.has(comp) || !MATCH_RE.test(matchId)) return null;
  return await loadTopic(db, gameTopicId(comp, matchId))
    || gameTopicFor(comp, findMatch(await loadCompetition(comp), matchId));
}

function topicFields(row) {
  return {
    id: row.id, comp: row.comp, board: row.board, kind: row.kind, format: row.format, question: row.question,
    sides: parseList(row.sides), tags: parseList(row.tags) || [], game: row.game_id || null,
    createdAt: Number(row.created_at), activityAt: Number(row.activity_at),
  };
}

// Each sport's team-to-conference map, read from the published fixtures and
// kept for ten minutes per server instance.
const CONFERENCES = new Map();
async function conferencesFor(comp) {
  const cached = CONFERENCES.get(comp);
  if (cached && Date.now() - cached.at < 600000) return cached.map;
  let map = cached?.map || new Map();
  try { const data = await loadCompetition(comp); if (data) map = conferenceMap(data); } catch (_) {}
  CONFERENCES.set(comp, { at: Date.now(), map });
  return map;
}

// The split and, for one-tap topics, the split by conference.
async function topicCounts(db, topic, ownerId) {
  const rows = (await db.query(
    `SELECT s.owner_id, s.side, s.changes, p.favorite_team FROM debate_stances s
     LEFT JOIN profiles p ON p.owner_id = s.owner_id WHERE s.topic_id=$1 LIMIT 50000`, [topic.id]
  )).rows;
  const mine = rows.find(row => row.owner_id === ownerId) || null;
  const split = splitFor(topic, rows);
  const fanbases = mine && topic.kind === "sides" ? fanbasesFor(topic, rows, await conferencesFor(topic.comp), ownerId) : null;
  return { rows, mine, split, fanbases };
}

// Every live topic for one sport, busiest first. Counts only: where people
// stand is hidden until a fan answers.
async function debateTopics(db, comp) {
  if (!ALLOWED_COMPS.has(comp)) return { ok: false, error: "invalid competition" };
  const rows = (await db.query(
    `SELECT t.*,
            (SELECT COUNT(*) FROM debate_stances s WHERE s.topic_id = t.id)::int AS fans,
            (SELECT COUNT(*) FROM debate_takes k WHERE k.topic_id = t.id AND k.status = 'live')::int AS takes,
            -- Popular (Build 1217U): answers and takes in the last seven days.
            ((SELECT COUNT(*) FROM debate_stances s WHERE s.topic_id = t.id AND s.updated_at > $2)
             + (SELECT COUNT(*) FROM debate_takes k WHERE k.topic_id = t.id AND k.status = 'live' AND k.created_at > $2))::int AS week
     FROM debate_topics t WHERE t.comp=$1 AND t.status='live' ORDER BY t.activity_at DESC LIMIT 300`, [comp, Date.now() - 7 * 86400000]
  )).rows;
  const people = await debatePeople(db, rows.map(row => row.owner_id));
  return {
    ok: true, comp, boards: BOARDS.map(board => ({ board, tags: tagsFor(comp, board) })),
    topics: rows.map(row => ({
      ...topicFields(row), starter: row.owner_id ? (people.get(row.owner_id) || someone) : null,
      fans: row.fans, takes: row.takes, week: row.week,
    })),
  };
}

// The asking fan's answers in one sport, with the split of every topic they
// answered, so the list can show results in place. Also their saved topics.
async function debateMine(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const comp = String(body?.comp || "").toLowerCase();
  if (!ALLOWED_COMPS.has(comp)) return { status: 400, payload: { ok: false, error: "invalid competition" } };
  const mine = (await db.query(
    `SELECT s.topic_id, s.side FROM debate_stances s JOIN debate_topics t ON t.id = s.topic_id
     WHERE s.owner_id=$1 AND t.comp=$2 AND t.status='live'`, [owner.ownerId, comp]
  )).rows;
  const saved = (await db.query(
    `SELECT v.topic_id FROM debate_saves v JOIN debate_topics t ON t.id = v.topic_id
     WHERE v.owner_id=$1 AND t.comp=$2 AND t.status='live'`, [owner.ownerId, comp]
  )).rows.map(row => row.topic_id);
  const ids = mine.map(row => row.topic_id);
  const splits = {};
  if (ids.length) {
    const topics = (await db.query("SELECT id, kind, sides FROM debate_topics WHERE id = ANY($1)", [ids])).rows;
    const all = (await db.query("SELECT topic_id, side FROM debate_stances WHERE topic_id = ANY($1) LIMIT 200000", [ids])).rows;
    for (const topic of topics) splits[topic.id] = splitFor(topic, all.filter(row => row.topic_id === topic.id));
  }
  return {
    status: 200,
    payload: { ok: true, comp, stances: Object.fromEntries(mine.map(row => [row.topic_id, row.side])), saved, splits },
  };
}

// One topic as the asking fan sees it: their answer, the split (once they
// have answered), every take with its replies and reactions.
async function topicView(db, body, flash) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const topic = await loadTopic(db, String(body?.topicId || ""));
  const founder = await isFounder(db, owner);
  const mineTopic = topic && topic.owner_id === owner.ownerId;
  if (!topic || topic.status === "removed" || (topic.status !== "live" && !mineTopic && !founder)) {
    return { status: 404, payload: { ok: false, error: "That topic is not here." } };
  }
  const { rows: stances, mine, split, fanbases } = await topicCounts(db, topic, owner.ownerId);
  const standOf = new Map(stances.map(row => [row.owner_id, row.side]));
  const takes = (await db.query(
    `SELECT * FROM debate_takes WHERE topic_id=$1 AND (status='live' OR owner_id=$2 OR $3)
     ORDER BY created_at ASC LIMIT 600`, [topic.id, owner.ownerId, founder]
  )).rows;
  const marks = (await db.query(
    `SELECT m.take_id, m.owner_id, m.kind FROM debate_marks m JOIN debate_takes t ON t.id = m.take_id
     WHERE t.topic_id=$1`, [topic.id]
  )).rows;
  const saved = !!(await db.query("SELECT 1 FROM debate_saves WHERE topic_id=$1 AND owner_id=$2", [topic.id, owner.ownerId])).rows[0];
  const people = await debatePeople(db, [topic.owner_id, ...takes.map(row => row.owner_id)]);
  const byTake = new Map();
  for (const mark of marks) {
    if (!byTake.has(mark.take_id)) byTake.set(mark.take_id, []);
    byTake.get(mark.take_id).push(mark);
  }
  const view = row => {
    const list = byTake.get(row.id) || [];
    const count = kind => list.filter(m => m.kind === kind).length;
    const mineOf = kind => list.some(m => m.kind === kind && m.owner_id === owner.ownerId);
    let evidence = null;
    try { evidence = row.evidence ? JSON.parse(row.evidence) : null; } catch (_) {}
    return {
      id: row.id, parentId: row.parent_id || null, side: row.side || null, ...censored("body", row.body), evidence,
      author: people.get(row.owner_id) || someone, mine: row.owner_id === owner.ownerId,
      status: row.status, createdAt: Number(row.created_at),
      fair: count("fair"),
      fairOther: list.filter(m => m.kind === "fair" && crossSide(row.side, standOf.get(m.owner_id))).length,
      learned: count("learned"), changed: count("changed"),
      ...(founder ? { reports: count("report") } : {}),
      marked: { fair: mineOf("fair"), learned: mineOf("learned"), report: mineOf("report"), changed: mineOf("changed") },
    };
  };
  const all = takes.map(view);
  const top = all.filter(t => !t.parentId).map(t => ({ ...t, replies: all.filter(r => r.parentId === t.id) }));
  return {
    status: 200,
    payload: {
      ok: true, ...(flash ? { flash } : {}),
      topic: { ...topicFields(topic), status: topic.status, starter: topic.owner_id ? (people.get(topic.owner_id) || someone) : null },
      stance: mine ? { side: mine.side, changes: Number(mine.changes) || 0 } : null,
      split: mine || founder ? split : (split ? { n: split.n } : null),
      fanbases, saved, takes: top,
      me: { founder, ...await profileFields(db, owner.ownerId, owner.handle) },
    },
  };
}

// The browser's device fingerprint, kept only as a keyed hash (Build 1218A).
function fingerprintKey(body) {
  const fp = String(body?.fp || "");
  return /^[0-9a-f]{32}$/.test(fp) ? opaqueKey(`fp:${fp}`) : null;
}
const STOPPED = "Writing in Talk and the Lounge is off for you: posts broke the fan code. You can still read and answer.";

const IDEAS_STOPPED = "Posting is off for you: posts broke the fan code. You can still vote.";

async function startTopic(db, body, req) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  const founder = !!profile && roleFor(profile.public_id) === "founder";
  const ipKey = opaqueKey(requestIp(req)), fpKey = fingerprintKey(body);
  if (!founder && (profile?.debate_blocked || await connectionStopped(db, ipKey, fpKey))) return { status: 403, payload: { ok: false, stopped: true, error: STOPPED } };
  const comp = String(body?.comp || "").toLowerCase();
  if (!ALLOWED_COMPS.has(comp)) return { status: 400, payload: { ok: false, error: "Choose a sport." } };
  // Fans are meant to start most topics (owner, 2026-12-17), so anyone may:
  // a starter's first three wait for review, and the daily limits below cap
  // what one device or address can send.
  const parsed = parseTopic(body, comp);
  if (!parsed.ok) {
    const strike = founder ? null : await recordStrike(db, owner.ownerId, parsed.severity, "topic", ipKey, fpKey);
    return { status: 400, payload: { ok: false, field: parsed.field, error: strikeMessage(strike, parsed.reason), stopped: !!strike?.stopped } };
  }
  if (!founder && (!await consumeLimit(db, `debate-start:${opaqueKey(owner.ownerId)}`, 86400000, 3)
      || !await consumeLimit(db, `debate-start-ip:${opaqueKey(requestIp(req))}`, 86400000, 6))) {
    return { status: 429, payload: { ok: false, error: "That's three new topics today. Start another tomorrow." } };
  }
  // A starter's first three topics wait for the founder; after that they go
  // straight up.
  const approved = Number((await db.query(
    "SELECT COUNT(*)::int AS n FROM debate_topics WHERE owner_id=$1 AND status='live'", [owner.ownerId]
  )).rows[0]?.n || 0);
  const status = founder || approved >= TRUSTED_AFTER ? "live" : "pending";
  const id = newId(), now = Date.now();
  const { board, kind, format, question, sides, tags } = parsed.topic;
  await db.query(
    `INSERT INTO debate_topics(id,comp,board,kind,format,question,sides,tags,owner_id,status,created_at,activity_at)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11)`,
    [id, comp, board, kind, format, question, sides ? JSON.stringify(sides) : null, JSON.stringify(tags),
      owner.ownerId, status, now]
  );
  await db.query("UPDATE debate_topics SET ip_key=$2, fp_key=$3 WHERE id=$1", [id, ipKey, fpKey]
  );
  return topicView(db, { ...body, topicId: id },
    status === "live" ? "Your topic is up." : "Thanks. Your topic goes up once it has been reviewed.");
}

// One tap. With `light`, answers with just the counts (the list and Quick
// fire); without, with the whole topic.
async function setStance(db, body, req) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const topic = body?.matchId ? await loadGameTopic(db, body) : await loadTopic(db, String(body?.topicId || ""));
  if (!topic || topic.status !== "live") return { status: 404, payload: { ok: false, error: "That topic is not open." } };
  if (topic.kind === "open") return { status: 409, payload: { ok: false, error: "A discussion has no vote." } };
  const side = parseStance(topic, body);
  if (!side) return { status: 400, payload: { ok: false, error: topic.kind === "pick" ? "Pick a team from the list, and a season like 2009 if you like." : "Choose an answer." } };
  if (!await consumeLimit(db, `debate-vote:${opaqueKey(owner.ownerId)}`, 3600000, 300)
      || !await consumeLimit(db, `debate-vote-ip:${opaqueKey(requestIp(req))}`, 3600000, 1200)) {
    return { status: 429, payload: { ok: false, error: "That's a lot of answers for one hour. Take a break and come back." } };
  }
  await ensureProfile(db, owner.ownerId, owner.handle);
  if (topic.unsaved) await saveGameTopic(db, topic);
  const before = (await db.query("SELECT side FROM debate_stances WHERE topic_id=$1 AND owner_id=$2", [topic.id, owner.ownerId])).rows[0];
  const now = Date.now();
  await db.query(
    `INSERT INTO debate_stances(topic_id, owner_id, side, changes, updated_at) VALUES($1,$2,$3,0,$4)
     ON CONFLICT(topic_id, owner_id) DO UPDATE SET side=EXCLUDED.side, updated_at=EXCLUDED.updated_at,
       changes=debate_stances.changes + CASE WHEN debate_stances.side <> EXCLUDED.side THEN 1 ELSE 0 END`,
    [topic.id, owner.ownerId, side, now]
  );
  // Changing your mind can credit the take that did it.
  const credit = String(body?.creditTake || "");
  if (before && before.side !== side && isTopicId(credit)) {
    const take = (await db.query(
      "SELECT owner_id, side FROM debate_takes WHERE id=$1 AND topic_id=$2 AND status='live'", [credit, topic.id]
    )).rows[0];
    if (take && take.owner_id !== owner.ownerId && take.side === side) {
      await db.query(
        "INSERT INTO debate_marks(take_id, owner_id, kind, created_at) VALUES($1,$2,'changed',$3) ON CONFLICT DO NOTHING",
        [credit, owner.ownerId, now]
      );
    }
  }
  if (body?.light) {
    const { split, fanbases } = await topicCounts(db, topic, owner.ownerId);
    return { status: 200, payload: { ok: true, topicId: topic.id, side, split, fanbases } };
  }
  return topicView(db, body);
}

// Swearing goes out starred, with the original beside it only when they differ:
// a page shows the original only to a reader who turned the censor off.
const censored = (key, text) => { const safe = maskSwears(text); return safe === text ? { [key]: text } : { [key]: safe, [`${key}Raw`]: text }; };

async function postTake(db, body, req) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  const founder = !!profile && roleFor(profile.public_id) === "founder";
  const ipKey = opaqueKey(requestIp(req)), fpKey = fingerprintKey(body);
  if (!founder && (profile?.debate_blocked || await connectionStopped(db, ipKey, fpKey))) return { status: 403, payload: { ok: false, stopped: true, error: STOPPED } };
  const topic = await loadTopic(db, String(body?.topicId || ""));
  if (!topic || topic.status !== "live") return { status: 404, payload: { ok: false, error: "That topic is not open." } };
  const parentId = body?.parentId ? String(body.parentId) : "";
  let parent = null;
  if (parentId) {
    parent = isTopicId(parentId) ? (await db.query(
      "SELECT id FROM debate_takes WHERE id=$1 AND topic_id=$2 AND parent_id IS NULL AND status='live'", [parentId, topic.id]
    )).rows[0] : null;
    if (!parent) return { status: 404, payload: { ok: false, error: "That take is gone." } };
  }
  const stance = (await db.query("SELECT side FROM debate_stances WHERE topic_id=$1 AND owner_id=$2", [topic.id, owner.ownerId])).rows[0];
  if (!parent && !stance && topic.kind !== "open") return { status: 409, payload: { ok: false, error: "Answer first, then make your case." } };
  const checked = checkText(body?.body, { min: parent ? 2 : 10, max: parent ? REPLY_MAX : TAKE_MAX, what: parent ? "Your reply" : "Your take", swearing: true });
  if (!checked.ok) {
    const strike = founder ? null : await recordStrike(db, owner.ownerId, checked.severity, parent ? "reply" : "take", ipKey, fpKey);
    return { status: 400, payload: { ok: false, field: "body", error: strikeMessage(strike, checked.reason), stopped: !!strike?.stopped } };
  }
  const ev = parent ? { ok: true, evidence: null } : parseEvidence(body?.evidence);
  if (!ev.ok) return { status: 400, payload: { ok: false, field: "evidence", error: ev.reason } };
  const daily = parent ? 40 : 10;
  if (!await consumeLimit(db, `debate-${parent ? "reply" : "take"}:${opaqueKey(owner.ownerId)}`, 86400000, daily)
      || !await consumeLimit(db, `debate-write-ip:${opaqueKey(requestIp(req))}`, 86400000, 80)) {
    return { status: 429, payload: { ok: false, error: `That's ${daily} ${parent ? "replies" : "takes"} today. Come back tomorrow.` } };
  }
  const now = Date.now(), takeId = newId();
  await db.query(
    `INSERT INTO debate_takes(id, topic_id, parent_id, owner_id, side, body, evidence, status, created_at)
     VALUES($1,$2,$3,$4,$5,$6,$7,'live',$8)`,
    [takeId, topic.id, parent ? parent.id : null, owner.ownerId, stance ? stance.side : null, checked.text,
      ev.evidence ? JSON.stringify(ev.evidence) : null, now]
  );
  await db.query("UPDATE debate_takes SET ip_key=$2, fp_key=$3 WHERE id=$1", [takeId, ipKey, fpKey]
  );
  await db.query("UPDATE debate_topics SET activity_at=$2 WHERE id=$1", [topic.id, now]);
  return topicView(db, body);
}

async function markTake(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const kind = String(body?.kind || "");
  const takeId = String(body?.takeId || "");
  if (!MARKS.includes(kind) || !isTopicId(takeId)) return { status: 400, payload: { ok: false, error: "invalid mark" } };
  const take = (await db.query("SELECT id, topic_id, owner_id, status FROM debate_takes WHERE id=$1", [takeId])).rows[0];
  if (!take || take.status !== "live") return { status: 404, payload: { ok: false, error: "That take is gone." } };
  if (take.owner_id === owner.ownerId) return { status: 409, payload: { ok: false, error: "That's your own take." } };
  await ensureProfile(db, owner.ownerId, owner.handle);
  const now = Date.now();
  if (kind === "report") {
    // Reports cannot be taken back. Enough different fans, or the founder,
    // hide the take until it is reviewed.
    await db.query(
      "INSERT INTO debate_marks(take_id, owner_id, kind, created_at) VALUES($1,$2,'report',$3) ON CONFLICT DO NOTHING",
      [take.id, owner.ownerId, now]
    );
    const reports = Number((await db.query(
      "SELECT COUNT(*)::int AS n FROM debate_marks WHERE take_id=$1 AND kind='report'", [take.id]
    )).rows[0]?.n || 0);
    if (reports >= REPORTS_TO_HIDE || await isFounder(db, owner)) {
      await db.query("UPDATE debate_takes SET status='hidden' WHERE id=$1 AND status='live'", [take.id]);
    }
  } else if (body?.on === false) {
    await db.query("DELETE FROM debate_marks WHERE take_id=$1 AND owner_id=$2 AND kind=$3", [take.id, owner.ownerId, kind]);
  } else {
    await db.query(
      "INSERT INTO debate_marks(take_id, owner_id, kind, created_at) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
      [take.id, owner.ownerId, kind, now]
    );
  }
  return topicView(db, { ...body, topicId: take.topic_id });
}

async function saveTopic(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const topic = await loadTopic(db, String(body?.topicId || ""));
  if (!topic || topic.status !== "live") return { status: 404, payload: { ok: false, error: "That topic is not open." } };
  if (body?.on === false) {
    await db.query("DELETE FROM debate_saves WHERE topic_id=$1 AND owner_id=$2", [topic.id, owner.ownerId]);
  } else {
    const count = Number((await db.query("SELECT COUNT(*)::int AS n FROM debate_saves WHERE owner_id=$1", [owner.ownerId])).rows[0]?.n || 0);
    if (count >= 200) return { status: 409, payload: { ok: false, error: "You have 200 saved topics. Remove one first." } };
    await ensureProfile(db, owner.ownerId, owner.handle);
    await db.query(
      "INSERT INTO debate_saves(topic_id, owner_id, created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
      [topic.id, owner.ownerId, Date.now()]
    );
  }
  return { status: 200, payload: { ok: true, topicId: topic.id, saved: body?.on !== false } };
}

// The founder's review: topics waiting to go up and takes hidden by reports.
async function debateQueue(db) {
  const topics = (await db.query(
    "SELECT * FROM debate_topics WHERE status='pending' ORDER BY created_at ASC LIMIT 50"
  )).rows;
  const takes = (await db.query(
    `SELECT k.id, k.body, k.owner_id, k.created_at, t.question, t.id AS topic_id,
            (SELECT COUNT(*) FROM debate_marks m WHERE m.take_id = k.id AND m.kind='report')::int AS reports
     FROM debate_takes k JOIN debate_topics t ON t.id = k.topic_id WHERE k.status='hidden'
     ORDER BY k.created_at DESC LIMIT 50`
  )).rows;
  const stopped = (await db.query(
    `SELECT p.owner_id, p.public_id,
            (SELECT COUNT(*) FROM debate_strikes s WHERE s.owner_id = p.owner_id)::int AS strikes,
            (SELECT COUNT(*) FROM debate_strikes s WHERE s.owner_id = p.owner_id AND s.severity='severe')::int AS severe,
            (SELECT MAX(created_at) FROM debate_strikes s WHERE s.owner_id = p.owner_id) AS last_at
     FROM profiles p WHERE p.debate_blocked ORDER BY last_at DESC NULLS LAST LIMIT 50`
  )).rows;
  const chat = await chatQueue(db);
  const people = await debatePeople(db, [...topics, ...takes, ...stopped, ...chat].map(r => r.owner_id));
  return {
    stopped: stopped.map(r => ({ pid: r.public_id, who: people.get(r.owner_id) || someone, strikes: r.strikes, severe: r.severe > 0,
      at: r.last_at ? Number(r.last_at) : null })),
    topics: topics.map(r => ({ ...topicFields(r), starter: people.get(r.owner_id) || someone })),
    takes: takes.map(r => ({ id: r.id, topicId: r.topic_id, question: r.question, body: r.body, reports: r.reports,
      author: people.get(r.owner_id) || someone, createdAt: Number(r.created_at) })),
    chat: chat.map(r => ({ id: r.id, room: r.room, body: r.body, reports: r.reports, author: people.get(r.owner_id) || someone, createdAt: Number(r.created_at) })),
  };
}

async function moderateDebate(db, body, listOnly) {
  if (!await founderOwner(db, body)) return { status: 403, payload: { ok: false, error: "not allowed" } };
  if (!listOnly) {
    const act = String(body?.act || ""), id = String(body?.id || "");
    const topicActs = { "approve-topic": "live", "remove-topic": "removed" };
    const takeActs = { "hide-take": "hidden", "restore-take": "live", "remove-take": "removed" };
    if (topicActs[act] && isTopicId(id)) {
      await db.query("UPDATE debate_topics SET status=$2, activity_at=GREATEST(activity_at,$3) WHERE id=$1", [id, topicActs[act], Date.now()]);
    } else if (takeActs[act] && isTopicId(id)) {
      const was = (await db.query("SELECT owner_id, status FROM debate_takes WHERE id=$1", [id])).rows[0];
      await db.query("UPDATE debate_takes SET status=$2 WHERE id=$1", [id, takeActs[act]]);
      // A take the founder removes is a strike for its writer.
      if (act === "remove-take" && was && was.status !== "removed") await recordStrike(db, was.owner_id, "minor", "removed");
    } else if ((act === "remove-chat" || act === "restore-chat") && isTopicId(id)) {
      await judgeMessage(db, id, act === "remove-chat");
    } else if ((act === "block-writer" || act === "unblock-writer") && PUBLIC_ID_RE.test(id)) {
      const who = (await db.query("SELECT owner_id FROM profiles WHERE public_id=$1", [id])).rows[0];
      // Lifting a stop starts the writer again from zero strikes.
      if (who) await (act === "block-writer" ? stopWriter(db, who.owner_id, null) : liftStop(db, who.owner_id));
    } else {
      return { status: 400, payload: { ok: false, error: "unknown act" } };
    }
  }
  return { status: 200, payload: { ok: true, ...await debateQueue(db) } };
}

// What is new, for "Happening now": takes, replies and new topics in the last
// week, by name. A changed mind names only the take's author: who gave a
// reaction is never sent (legal.html promises it).
async function debateFeed(db, comp) {
  if (!ALLOWED_COMPS.has(comp)) return { ok: false, error: "invalid competition" };
  const since = Date.now() - 7 * 86400000;
  const takes = (await db.query(
    `SELECT k.id, k.parent_id, k.owner_id, k.side, k.body, k.created_at, t.id AS topic_id, t.question, t.kind, t.sides
     FROM debate_takes k JOIN debate_topics t ON t.id = k.topic_id
     WHERE t.comp=$1 AND t.status='live' AND k.status='live' AND k.created_at >= $2
     ORDER BY k.created_at DESC LIMIT 25`, [comp, since]
  )).rows;
  const changed = (await db.query(
    `SELECT m.created_at, k.owner_id AS author_id, t.id AS topic_id, t.question
     FROM debate_marks m JOIN debate_takes k ON k.id = m.take_id JOIN debate_topics t ON t.id = k.topic_id
     WHERE m.kind='changed' AND t.comp=$1 AND t.status='live' AND k.status='live' AND m.created_at >= $2
     ORDER BY m.created_at DESC LIMIT 10`, [comp, since]
  )).rows;
  const topics = (await db.query(
    `SELECT id, owner_id, question, created_at FROM debate_topics
     WHERE comp=$1 AND status='live' AND created_at >= $2 AND owner_id IS NOT NULL ORDER BY created_at DESC LIMIT 10`, [comp, since]
  )).rows;
  const people = await debatePeople(db, [...takes.map(r => r.owner_id), ...topics.map(r => r.owner_id),
    ...changed.map(r => r.author_id)]);
  const who = id => people.get(id) || someone;
  const items = [
    ...takes.map(r => ({ kind: r.parent_id ? "reply" : "take", topicId: r.topic_id, question: r.question,
      side: r.side, sides: parseList(r.sides), topicKind: r.kind,
      ...censored("excerpt", r.body.length > 140 ? `${r.body.slice(0, 137)}...` : r.body), ...who(r.owner_id), at: Number(r.created_at) })),
    ...changed.map(r => ({ kind: "changed", topicId: r.topic_id, question: r.question,
      by: who(r.author_id), at: Number(r.created_at) })),
    ...topics.map(r => ({ kind: "topic", topicId: r.id, question: r.question, ...who(r.owner_id), at: Number(r.created_at) })),
  ].sort((x, y) => y.at - x.at).slice(0, 30);
  return { ok: true, comp, items };
}

// ---- Workshop ideas (Build 1232H) ---------------------------------------------
// See _ideas.js. Votes only ever leave as counts.
async function myIdeas(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  // Looks the fan up without making them a profile: reading is not joining.
  const profile = (await db.query("SELECT public_id FROM profiles WHERE owner_id=$1", [owner.ownerId])).rows[0];
  const founder = !!profile && roleFor(profile.public_id) === "founder";
  return { status: 200, payload: {
    ok: true, ideas: await listIdeas(db), votes: await votesOf(db, owner.ownerId),
    ...(founder ? { founder, waiting: await waitingIdeas(db) } : {}),
  } };
}

async function castIdeaVote(db, body, req) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  if (!await consumeLimit(db, `idea-vote:${opaqueKey(owner.ownerId)}`, 3600000, 120)
      || !await consumeLimit(db, `idea-vote-ip:${opaqueKey(requestIp(req))}`, 86400000, 400)) {
    return { status: 429, payload: { ok: false, error: "That's a lot of votes. Take a break and come back." } };
  }
  await ensureProfile(db, owner.ownerId, owner.handle);
  const { status, ...rest } = await voteIdea(db, owner.ownerId, String(body?.id || ""), body?.on !== false);
  return { status, payload: { ok: status === 200, ...rest } };
}

async function postIdea(db, body, req) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  const founder = !!profile && roleFor(profile.public_id) === "founder";
  const ipKey = opaqueKey(requestIp(req)), fpKey = fingerprintKey(body);
  if (!founder && (profile?.debate_blocked || await connectionStopped(db, ipKey, fpKey))) return { status: 403, payload: { ok: false, stopped: true, error: IDEAS_STOPPED } };
  const idea = parseIdea(body);
  if (!idea.ok) {
    const strike = founder ? null : await recordStrike(db, owner.ownerId, idea.severity, "idea", ipKey, fpKey);
    return { status: 400, payload: { ok: false, field: idea.field, error: strikeMessage(strike, idea.reason), stopped: !!strike?.stopped } };
  }
  if (await ideaTaken(db, idea.title)) return { status: 409, payload: { ok: false, field: "title", error: "That idea is already here. Vote for it instead." } };
  if (!founder && (!await consumeLimit(db, `idea-post:${opaqueKey(owner.ownerId)}`, 86400000, 3)
      || !await consumeLimit(db, `idea-post-ip:${ipKey}`, 86400000, 6))) {
    return { status: 429, payload: { ok: false, error: "That's three ideas today. Post another tomorrow." } };
  }
  await addIdea(db, owner.ownerId, idea, ipKey, fpKey);
  return { status: 200, payload: { ok: true, flash: "Thanks. Your idea goes up once it has been reviewed." } };
}

async function moderateIdeas(db, body) {
  if (!await founderOwner(db, body)) return { status: 403, payload: { ok: false, error: "not allowed" } };
  const error = await judgeIdea(db, body);
  return error ? { status: 400, payload: { ok: false, error } } : myIdeas(db, body);
}

// ---- CFP bracket challenge ------------------------------------------------
// The field (seeds, lock time, the model's frozen bracket) is a committed,
// public file; results come from the published bowl slate (CollegeFootballData
// public facts) the CFP tab reads. Neither is ever taken from the browser.
async function publicJson(path) {
  try {
    const response = await fetch(`${PUBLIC_DATA_ORIGIN}/${path}`, {
      headers: { Accept: "application/json" }, redirect: "error",
    });
    return response.ok ? await response.json() : null;
  } catch (_) {
    return null;
  }
}

async function loadCfpField() {
  const field = await publicJson("cfp_field_ncaaf.json");
  const season = Number(field?.season), lockAt = Date.parse(field?.lock_at || "");
  const seedOf = new Map(Object.entries(field?.seeds || {}).map(([seed, name]) => [String(name), Number(seed)]));
  if (!Number.isInteger(season) || !Number.isFinite(lockAt) || seedOf.size !== 12) return null;
  return { field, season, lockAt, seedOf };
}

// What a profile is worked out from besides its own rows: the playoff field and
// the finished games the trophy rules read.
async function profileContext() {
  return Promise.all([loadCfpField(), loadGames(PUBLIC_DATA_ORIGIN)]);
}

async function cfpResults(cfp) {
  const board = await publicJson("bowls_ncaaf.json");
  const games = Number(board?.season) === cfp.season ? (board?.games || []).filter(game => game?.playoff_round) : [];
  return slotWinners(games, cfp.seedOf);
}

async function saveBracket(db, body) {
  const owner = await resolveOwner(db, body);
  const cfp = await loadCfpField();
  if (!cfp) return { status: 503, payload: { ok: false, error: "the playoff field is not set yet" } };
  const picks = parseBracket(body?.picks), tiebreak = parseTiebreak(body?.tiebreak);
  if (!owner || !picks || tiebreak == null) {
    return { status: 400, payload: { ok: false, error: "fill every game and the tiebreaker" } };
  }
  const now = Date.now();
  if (now >= cfp.lockAt - 30000) return { status: 409, payload: { ok: false, error: "brackets are locked" } };
  // The lock is repeated in the write itself, so a request that started
  // before kickoff cannot land after it.
  await db.query(
    `INSERT INTO cfp_brackets(device_id,season,handle,picks,tiebreak,created_at,updated_at)
     VALUES($1,$2,$3,$4,$5,$6,$6)
     ON CONFLICT(device_id,season) DO UPDATE
       SET picks=EXCLUDED.picks, tiebreak=EXCLUDED.tiebreak, handle=EXCLUDED.handle, updated_at=EXCLUDED.updated_at
       WHERE $7 > EXCLUDED.updated_at + 30000`,
    [owner.ownerId, cfp.season, owner.handle, picks.join(","), tiebreak, now, cfp.lockAt]
  );
  await renameGuestRows(db, owner);
  return { status: 200, payload: { ok: true, handle: owner.handle, season: cfp.season, picks, tiebreak, savedAt: now, ...await profileFields(db, owner.ownerId, owner.handle) } };
}

async function myBracket(db, body) {
  const owner = await resolveOwner(db, body);
  const cfp = await loadCfpField();
  if (!owner || !cfp) return { status: 200, payload: { ok: true, bracket: null } };
  const row = (await db.query(
    "SELECT picks,tiebreak,updated_at FROM cfp_brackets WHERE device_id=$1 AND season=$2",
    [owner.ownerId, cfp.season]
  )).rows[0];
  return {
    status: 200,
    payload: {
      ok: true, season: cfp.season,
      bracket: row ? { picks: row.picks.split(",").map(Number), tiebreak: row.tiebreak, savedAt: Number(row.updated_at) } : null,
    },
  };
}

// Everyone's standing. Before the lock only champions are shown, so nobody
// can copy a bracket; after it, every bracket is public.
async function bracketBoard(db) {
  const cfp = await loadCfpField();
  if (!cfp) return { ok: true, season: null, entries: [] };
  const { winners, losers, titleTotal } = await cfpResults(cfp);
  const locked = Date.now() >= cfp.lockAt;
  const rows = await db.query(
    `SELECT COALESCE(a.handle, b.handle) AS handle, p.display_name, p.public_id AS pid,
            b.picks, b.tiebreak, b.updated_at, (a.owner_key IS NOT NULL) AS verified
     FROM cfp_brackets b LEFT JOIN accounts a ON a.owner_key = b.device_id
     LEFT JOIN profiles p ON p.owner_id = b.device_id
     WHERE b.season=$1 LIMIT 5000`,
    [cfp.season]
  );
  const entries = rows.rows.map(row => {
    const picks = row.picks.split(",").map(Number);
    const score = scoreBracket(picks, winners, losers);
    return {
      handle: collegeHandle(row.handle), name: row.display_name || null, pid: row.pid || null,
      verified: !!row.verified, champion: picks[10],
      ...score, tiebreak: locked ? row.tiebreak : null,
      off: titleTotal == null ? null : Math.abs(row.tiebreak - titleTotal),
      picks: locked ? picks : null, savedAt: Number(row.updated_at),
    };
  });
  entries.sort((x, y) => y.points - x.points || (x.off ?? 0) - (y.off ?? 0) || y.max - x.max || x.savedAt - y.savedAt);
  const champions = {};
  for (const entry of entries) champions[entry.champion] = (champions[entry.champion] || 0) + 1;
  return {
    ok: true, season: cfp.season, locked, lockAt: cfp.lockAt, count: entries.length,
    winners, losers, titleTotal, champions,
    entries: entries.slice(0, 100).map(({ savedAt, ...entry }) => entry),
  };
}

// ---- Profiles (Build 1211N) ------------------------------------------------
async function ownProfile(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  const stats = await profileStats(db, profile, ...(await profileContext()));
  // Only the owner learns whether a recovery code exists, and only when it
  // was made: the code itself is stored as a hash and cannot be shown again.
  const recoveryAt = await recoveryMadeAt(db, owner.ownerId);
  return { status: 200, payload: { ok: true, ...await ownProfileView(db, profile, owner.handle, stats), recoveryAt,
    pinnable: await pinnablePicks(db, owner.ownerId) } };
}

// The owner's own picks, newest first, for the Pick of the week menu. Read
// from the server so a pick made in another browser, or brought back with a
// recovery code, can be pinned too (1216ZE: the menu read this browser only).
async function pinnablePicks(db, ownerId) {
  try {
    const rows = (await db.query(
      `SELECT comp, match_id, home, away, kickoff, result FROM verified_picks
        WHERE device_id=$1 AND home IS NOT NULL AND away IS NOT NULL
        ORDER BY kickoff DESC LIMIT 40`, [ownerId])).rows;
    // `graded` lets Games I'll never forget offer finished picks only.
    return rows.map((r) => ({ value: `${r.comp}:${r.match_id}`, label: `${r.away} at ${r.home}`, kickoff: Number(r.kickoff) || 0, graded: r.result != null }));
  } catch (error) {
    console.error("pinnable picks skipped", error?.code || error);
    return [];
  }
}

// The owner's own view: a picture still waiting for approval comes inline,
// since the public picture address serves approved pictures only. The founder
// also learns how many pictures wait for review.
async function ownProfileView(db, profile, handle, stats) {
  const picture = await pictureRow(db, profile.public_id);
  const photo = await photoRow(db, profile.public_id);
  const view = publicProfile(profile, handle, stats, picture, true, photo);
  if (FAN_UPLOADS.open && picture && picture.status !== "approved") {
    const bytes = (await db.query("SELECT jpeg FROM profile_pictures WHERE public_id=$1", [profile.public_id])).rows[0];
    if (bytes) view.pictureData = `data:image/jpeg;base64,${Buffer.from(bytes.jpeg).toString("base64")}`;
  }
  // Only a photo others can see has an address; its owner gets any other one here.
  if (FAN_UPLOADS.open && photo && (photo.status !== "approved" || profile.is_private || view.spot !== "photo")) {
    const bytes = (await db.query("SELECT jpeg FROM profile_photos WHERE public_id=$1", [profile.public_id])).rows[0];
    if (bytes) view.photo.data = `data:image/jpeg;base64,${Buffer.from(bytes.jpeg).toString("base64")}`;
  }
  const extra = {};
  if (roleFor(profile.public_id) === "founder") {
    extra.picturesWaiting = Number((await db.query(
      `SELECT (SELECT COUNT(*) FROM profile_pictures WHERE status='pending')::int
            + (SELECT COUNT(*) FROM profile_photos WHERE status='pending' OR reported_at > 0)::int AS n`
    )).rows[0]?.n || 0);
  }
  return { profile: view, ...extra };
}

// ---- Pictures and moderation (Build 1216J) -----------------------------------
const PICTURE_DATA_RE = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/;

async function uploadPicture(db, body, req) {
  if (!FAN_UPLOADS.open) return { status: 403, payload: { ok: false, field: "picture", error: UPLOADS_OFF } };
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  if (!profile) return { status: 409, payload: { ok: false, error: "Profile not found." } };
  if (profile.picture_blocked) {
    return { status: 403, payload: { ok: false, field: "picture", error: "Picture uploads are off for this profile." } };
  }
  const match = PICTURE_DATA_RE.exec(String(body?.image || ""));
  const jpeg = match ? cleanJpeg(Buffer.from(match[1], "base64")) : null;
  if (!jpeg) return { status: 400, payload: { ok: false, field: "picture", error: "That picture couldn't be read. Try another." } };
  if (!await consumeLimit(db, `picture:${opaqueKey(owner.ownerId)}`, 86400000, 3)
      || !await consumeLimit(db, `picture-ip:${opaqueKey(requestIp(req))}`, 86400000, 8)) {
    return { status: 429, payload: { ok: false, field: "picture", error: "That's a lot of pictures today. Try again tomorrow." } };
  }
  // The founder's own picture needs no approval; everyone else's waits.
  const status = roleFor(profile.public_id) === "founder" ? "approved" : "pending";
  const now = Date.now();
  await db.query(
    `INSERT INTO profile_pictures(public_id, jpeg, status, version, uploaded_at, reviewed_at)
     VALUES($1,$2,$3,$4,$4,NULL)
     ON CONFLICT(public_id) DO UPDATE SET jpeg=$2, status=$3, version=$4, uploaded_at=$4, reviewed_at=NULL`,
    [profile.public_id, jpeg, status, now]
  );
  const saved = (await db.query("UPDATE profiles SET avatar='photo', updated_at=$2 WHERE owner_id=$1 RETURNING *", [owner.ownerId, now])).rows[0];
  const stats = await profileStats(db, saved, ...(await profileContext()));
  return { status: 200, payload: { ok: true, ...await ownProfileView(db, saved, owner.handle, stats) } };
}

async function dropPicture(db, publicId) {
  await db.query("DELETE FROM profile_pictures WHERE public_id=$1", [publicId]);
  await db.query("UPDATE profiles SET avatar='mono-lime' WHERE public_id=$1 AND avatar='photo'", [publicId]);
}

async function removeOwnPicture(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  if (!profile) return { status: 409, payload: { ok: false, error: "Profile not found." } };
  await dropPicture(db, profile.public_id);
  const saved = (await db.query("SELECT * FROM profiles WHERE owner_id=$1", [owner.ownerId])).rows[0];
  const stats = await profileStats(db, saved, ...(await profileContext()));
  return { status: 200, payload: { ok: true, ...await ownProfileView(db, saved, owner.handle, stats) } };
}

// ---- The big spot's photo (Build 1229Z) ---------------------------------------
// A new photo is stored as waiting, then the server looks at it (Build 1230A):
// one that looks clean goes live, anything else stays on the founder's list.
// Without an image only the caption changes, which has its own word check.
async function uploadPhoto(db, body, req) {
  if (!FAN_UPLOADS.open) return { status: 403, payload: { ok: false, field: "photo", error: UPLOADS_OFF } };
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  if (!profile) return { status: 409, payload: { ok: false, error: "Profile not found." } };
  const no = (status, error) => ({ status, payload: { ok: false, field: "photo", error } });
  if (profile.picture_blocked) return no(403, "Picture uploads are off for this profile.");
  const words = checkCaption(body?.caption);
  if (!words.ok) return no(400, words.reason);
  const status = roleFor(profile.public_id) === "founder" ? "approved" : "pending";
  const now = Date.now();
  if (body?.image === undefined) {
    if (!await consumeLimit(db, `photo-words:${opaqueKey(owner.ownerId)}`, 86400000, 10)) return no(429, "That's a lot of new captions today. Try again tomorrow.");
    const changed = await db.query(
      `UPDATE profile_photos SET caption=$2, version=$3, uploaded_at=$3,
         auto_ok=(auto_ok OR (status='approved' AND $4::boolean)),
         reported_at=CASE WHEN status='approved' THEN NULL ELSE reported_at END
       WHERE public_id=$1 AND caption<>$2`, [profile.public_id, words.caption, now, status === "pending"]);
    if (!changed.rowCount && !await photoRow(db, profile.public_id)) return no(409, "Add a photo first.");
  } else {
    const match = PICTURE_DATA_RE.exec(String(body.image || ""));
    const jpeg = match ? cleanPhoto(Buffer.from(match[1], "base64")) : null;
    if (!jpeg) return no(400, "That photo couldn't be read. Try another.");
    if (!await consumeLimit(db, `photo:${opaqueKey(owner.ownerId)}`, 86400000, 3)
        || !await consumeLimit(db, `photo-ip:${opaqueKey(requestIp(req))}`, 86400000, 8)) {
      return no(429, "That's a lot of photos today. Try again tomorrow.");
    }
    await db.query(
      `INSERT INTO profile_photos(public_id, jpeg, caption, status, version, uploaded_at)
       VALUES($1,$2,$3,$4,$5,$5)
       ON CONFLICT(public_id) DO UPDATE SET jpeg=$2, caption=$3, status=$4, version=$5, uploaded_at=$5, reviewed_at=NULL, auto_ok=false,
         reported_at=CASE WHEN profile_photos.status='pending' AND profile_photos.reported_at > 0 THEN profile_photos.reported_at END`,
      [profile.public_id, jpeg, words.caption, status, now]
    );
    // A photo put in place of a reported one is for the founder, not the check.
    // Loaded only here: the filter is 5 MB that no other request needs.
    if (status === "pending" && await (await import("./_review.js")).photoLooksClean(jpeg)) {
      await db.query(
        `UPDATE profile_photos SET status='approved', auto_ok=true, reviewed_at=$3
         WHERE public_id=$1 AND version=$2 AND status='pending' AND reported_at IS NULL`, [profile.public_id, now, Date.now()]);
    }
  }
  const saved = (await db.query("UPDATE profiles SET extras=$2, updated_at=$3 WHERE owner_id=$1 RETURNING *",
    [owner.ownerId, packExtras({ ...unpackExtras(profile.extras), spot: "photo" }), now])).rows[0];
  const stats = await profileStats(db, saved, ...(await profileContext()));
  return { status: 200, payload: { ok: true, ...await ownProfileView(db, saved, owner.handle, stats) } };
}

async function dropPhoto(db, publicId) {
  await db.query("DELETE FROM profile_photos WHERE public_id=$1", [publicId]);
  await db.query("UPDATE profiles SET extras=left(extras, -6) WHERE public_id=$1 AND extras LIKE '%|photo'", [publicId]);
}

async function removeOwnPhoto(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  if (!profile) return { status: 409, payload: { ok: false, error: "Profile not found." } };
  await dropPhoto(db, profile.public_id);
  const saved = (await db.query("SELECT * FROM profiles WHERE owner_id=$1", [owner.ownerId])).rows[0];
  const stats = await profileStats(db, saved, ...(await profileContext()));
  return { status: 200, payload: { ok: true, ...await ownProfileView(db, saved, owner.handle, stats) } };
}

// A report puts a photo on the founder's list, once: after the founder keeps
// it, more reports of the same photo change nothing. One that only the
// automatic check has seen is also hidden until the founder looks.
async function reportPhoto(db, body, req) {
  const owner = await resolveOwner(db, body);
  const pid = String(body?.pid || "");
  if (!owner || !PUBLIC_ID_RE.test(pid)) return { status: 400, payload: { ok: false, error: "bad request" } };
  if (!await consumeLimit(db, `photo-report:${opaqueKey(owner.ownerId)}`, 86400000, 10)
      || !await consumeLimit(db, `photo-report-ip:${opaqueKey(requestIp(req))}`, 86400000, 20)) {
    return { status: 429, payload: { ok: false, error: "daily limit reached" } };
  }
  await db.query("UPDATE profile_photos SET reported_at=$2, status=CASE WHEN auto_ok THEN 'pending' ELSE status END WHERE public_id=$1 AND status='approved' AND reported_at IS NULL", [pid, Date.now()]);
  return { status: 200, payload: { ok: true } };
}

// Only the founder moderates, checked on the server against ROLES.
async function founderOwner(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return null;
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  return profile && roleFor(profile.public_id) === "founder" ? owner : null;
}

async function pictureQueue(db) {
  const rows = await db.query(
    `SELECT pp.public_id, pp.jpeg, pp.uploaded_at, pp.version, p.display_name, p.handle
     FROM profile_pictures pp JOIN profiles p ON p.public_id = pp.public_id
     WHERE pp.status='pending' ORDER BY pp.uploaded_at ASC LIMIT 30`
  );
  // Reported photos first: others can see those.
  const photos = await db.query(
    `SELECT ph.public_id, ph.jpeg, ph.uploaded_at, ph.version, ph.caption, (COALESCE(ph.reported_at, 0) > 0) AS reported, p.display_name, p.handle
     FROM profile_photos ph JOIN profiles p ON p.public_id = ph.public_id
     WHERE ph.status='pending' OR ph.reported_at > 0
     ORDER BY (COALESCE(ph.reported_at, 0) > 0) DESC, ph.uploaded_at ASC LIMIT 12`
  );
  const item = (r, kind) => ({
    kind, pid: r.public_id, name: r.display_name || collegeHandle(r.handle), uploadedAt: Number(r.uploaded_at), version: Number(r.version),
    ...(kind === "photo" ? { caption: r.caption, reported: r.reported } : {}),
    image: `data:image/jpeg;base64,${Buffer.from(r.jpeg).toString("base64")}`,
  });
  return [...photos.rows.map(r => item(r, "photo")), ...rows.rows.map(r => item(r, "picture"))];
}

async function moderate(db, body, listOnly) {
  if (!await founderOwner(db, body)) return { status: 403, payload: { ok: false, error: "not allowed" } };
  if (!listOnly) {
    const pid = String(body?.pid || "");
    if (!PUBLIC_ID_RE.test(pid)) return { status: 400, payload: { ok: false, error: "bad profile id" } };
    const act = String(body?.act || "");
    const photo = body?.kind === "photo";
    // Approve what was looked at: one swapped in since keeps waiting.
    const version = Number.isSafeInteger(body?.version) ? body.version : null;
    if (act === "approve" && photo) {
      await db.query(
        `UPDATE profile_photos SET status='approved', auto_ok=false, reviewed_at=$2, reported_at=CASE WHEN reported_at IS NULL THEN NULL ELSE 0 END
         WHERE public_id=$1 AND version=$3`, [pid, Date.now(), version]);
    } else if (act === "approve") {
      await db.query("UPDATE profile_pictures SET status='approved', reviewed_at=$2 WHERE public_id=$1 AND ($3::bigint IS NULL OR version=$3)", [pid, Date.now(), version]);
    } else if (act === "remove") {
      await (photo ? dropPhoto : dropPicture)(db, pid);
    } else if (act === "block") {
      await dropPicture(db, pid);
      await dropPhoto(db, pid);
      await db.query("UPDATE profiles SET picture_blocked=true WHERE public_id=$1", [pid]);
    } else if (act === "clear-bio") {
      await db.query("UPDATE profiles SET bio=NULL, card_line=NULL WHERE public_id=$1", [pid]);
      const page = readPage((await db.query("SELECT page FROM profiles WHERE public_id=$1", [pid])).rows[0]?.page);
      if (page) await db.query("UPDATE profiles SET page=$2 WHERE public_id=$1", [pid, JSON.stringify({ ...page, own: null, notes: {} })]);
    } else {
      return { status: 400, payload: { ok: false, error: "unknown act" } };
    }
  }
  return { status: 200, payload: { ok: true, queue: await pictureQueue(db) } };
}

// Approved pictures only, by public id; the version in the address changes
// with every upload, so the picture can be cached for good.
async function servePicture(db, req, res) {
  if (!FAN_UPLOADS.open) return res.status(404).json({ ok: false, error: "no picture" });
  if (!await consumeLimit(db, `ip:${opaqueKey(requestIp(req))}:pic`, 60000, 600)) {
    return res.status(429).json({ ok: false, error: "slow down" });
  }
  const pid = String(req.query.id || "");
  const row = PUBLIC_ID_RE.test(pid) ? (await db.query(
    "SELECT jpeg, version FROM profile_pictures WHERE public_id=$1 AND status='approved'", [pid]
  )).rows[0] : null;
  if (!row) return res.status(404).json({ ok: false, error: "no picture" });
  const versioned = String(req.query.v || "") === String(row.version);
  res.setHeader("Content-Type", "image/jpeg");
  res.setHeader("Cache-Control", versioned ? "public, max-age=31536000, immutable" : "public, max-age=300");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  return res.status(200).send(Buffer.from(row.jpeg));
}

// The same for the big spot's photo, never on a private profile. It is not
// kept by shared caches, so one that is removed is gone.
async function servePhoto(db, req, res) {
  if (!FAN_UPLOADS.open) return res.status(404).json({ ok: false, error: "no photo" });
  if (!await consumeLimit(db, `ip:${opaqueKey(requestIp(req))}:photo`, 60000, 60)) {
    return res.status(429).json({ ok: false, error: "slow down" });
  }
  const pid = String(req.query.id || "");
  const row = PUBLIC_ID_RE.test(pid) ? (await db.query(
    `SELECT ph.jpeg FROM profile_photos ph JOIN profiles p ON p.public_id = ph.public_id
     WHERE ph.public_id=$1 AND ph.status='approved' AND NOT p.is_private AND p.extras LIKE '%|photo'`, [pid]
  )).rows[0] : null;
  if (!row) return res.status(404).json({ ok: false, error: "no photo" });
  res.setHeader("Content-Type", "image/jpeg");
  res.setHeader("Cache-Control", "private, max-age=86400");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  return res.status(200).send(Buffer.from(row.jpeg));
}

// ---- Recovery codes (Build 1212B) -------------------------------------------
async function makeRecoveryCode(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  if (!await consumeLimit(db, `recovery:${opaqueKey(owner.ownerId)}`, 86400000, 5)) {
    return { status: 429, payload: { ok: false, error: "That's a lot of new codes today. Try again tomorrow." } };
  }
  await ensureProfile(db, owner.ownerId, owner.handle);
  const code = await setRecoveryCode(db, owner.ownerId);
  return { status: 200, payload: { ok: true, code, recoveryAt: Date.now() } };
}

// Picks still open on the restored record, so the Pick 'Em tab on the new
// device shows them as made rather than inviting a second pick.
// The bell's own group. Finished picks are graded first, so last week's record
// does not wait for the fan to open Pick 'Em.
async function myAlerts(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const due = (await db.query(
    "SELECT device_id,comp,match_id FROM verified_picks WHERE device_id=$1 AND result IS NULL AND kickoff < $2 LIMIT 500",
    [owner.ownerId, Date.now() - 2 * 3600000]
  )).rows;
  if (due.length) {
    try { await gradeRows(db, due); }
    catch (error) { console.error("alerts grading skipped", error?.message); }
  }
  return { status: 200, payload: { ok: true, ...await alertsFor(db, owner.ownerId) } };
}

async function openPicksFor(db, ownerId) {
  const rows = await db.query(
    "SELECT comp, match_id, pick FROM verified_picks WHERE device_id=$1 AND result IS NULL AND kickoff > $2 LIMIT 300",
    [ownerId, Date.now()]
  );
  return rows.rows.map(r => ({ comp: r.comp, matchId: r.match_id, pick: String(r.pick).trim() }));
}

async function redeemRecoveryCode(db, body, req) {
  // Checked before the lookup, so every guess counts against the limit.
  if (!await consumeLimit(db, `restore:${opaqueKey(requestIp(req))}`, 3600000, 10)) {
    return { status: 429, payload: { ok: false, error: "Too many tries. Wait an hour and try again." } };
  }
  const restored = await recoveryOwner(db, body?.code);
  if (!restored) return { status: 404, payload: { ok: false, error: "No profile has that code. Check it and try again." } };
  const here = String(body?.deviceId || "");
  const account = await accountForToken(db, body?.token);

  // The code belongs to an account: sign this browser in to it.
  if (OWNER_RE.test(restored)) {
    const row = (await db.query("SELECT * FROM accounts WHERE owner_key=$1", [restored])).rows[0];
    if (!row) return { status: 404, payload: { ok: false, error: "No profile has that code. Check it and try again." } };
    const handle = collegeHandle(row.handle);
    if (!account && DEVICE_RE.test(here)) await claimDevicePicks(db, restored, here, row.handle);
    const token = await createSession(db, restored);
    const stats = await gradeAndCount(db, { ownerId: restored });
    return {
      status: 200,
      payload: {
        ok: true, restored: "account", token, handle, signedIn: true, canReshuffle: true,
        expiresAt: Date.now() + SESSION_TTL_MS, ...stats,
        ...await profileFields(db, restored, handle), openPicks: await openPicksFor(db, restored),
      },
    };
  }
  if (!DEVICE_RE.test(restored)) return { status: 404, payload: { ok: false, error: "No profile has that code. Check it and try again." } };

  const profile = (await db.query("SELECT handle FROM profiles WHERE owner_id=$1", [restored])).rows[0];
  const handle = poolHandle(profile?.handle) || serverHandle(restored);
  // Signed in already: the guest record joins the account.
  if (account) {
    await claimDevicePicks(db, account.owner_key, restored, account.handle);
    const accountHandle = collegeHandle(account.handle);
    const stats = await gradeAndCount(db, { ownerId: account.owner_key });
    return {
      status: 200,
      payload: {
        ok: true, restored: "merged", handle: accountHandle, signedIn: true, canReshuffle: true, ...stats,
        ...await profileFields(db, account.owner_key, accountHandle), openPicks: await openPicksFor(db, account.owner_key),
      },
    };
  }
  // A guest: this browser takes the restored device id, bringing along
  // anything it played under its own.
  if (DEVICE_RE.test(here)) await mergeGuestDevice(db, restored, here, handle);
  const stats = await gradeAndCount(db, { ownerId: restored });
  return {
    status: 200,
    payload: {
      ok: true, restored: "guest", deviceId: restored, handle, signedIn: false, canReshuffle: true, ...stats,
      ...await profileFields(db, restored, handle), openPicks: await openPicksFor(db, restored),
    },
  };
}

async function editProfile(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const parsed = parseProfileEdit(body);
  if (!parsed.ok) return { status: 400, payload: parsed };
  const current = await ensureProfile(db, owner.ownerId, owner.handle);
  // Names are the one typed thing, so changing one is rationed: five a day.
  if ((parsed.fields.name_key || null) !== (current.name_key || null)
      && !await consumeLimit(db, `rename:${opaqueKey(owner.ownerId)}`, 86400000, 5)) {
    return { status: 429, payload: { ok: false, field: "name", error: "That's a lot of new names today. Try again tomorrow." } };
  }
  if (parsed.fields.bio !== undefined && (parsed.fields.bio || null) !== (current.bio || null)
      && !await consumeLimit(db, `bio:${opaqueKey(owner.ownerId)}`, 86400000, 10)) {
    return { status: 429, payload: { ok: false, field: "bio", error: "That's a lot of new descriptions today. Try again tomorrow." } };
  }
  if (parsed.fields.card_line !== undefined && (parsed.fields.card_line || null) !== (current.card_line || null)
      && !await consumeLimit(db, `cardline:${opaqueKey(owner.ownerId)}`, 86400000, 10)) {
    return { status: 429, payload: { ok: false, field: "cardLine", error: "That's a lot of new card lines today. Try again tomorrow." } };
  }
  if (parsed.fields.page !== undefined && pageWords(readPage(parsed.fields.page)) !== pageWords(readPage(current.page))
      && !await consumeLimit(db, `page-words:${opaqueKey(owner.ownerId)}`, 86400000, 20)) {
    return { status: 429, payload: { ok: false, field: "own", error: "That's a lot of new words today. Try again tomorrow." } };
  }
  parsed.fields.extras = keepSpot(parsed.fields.extras, current.extras, body?.spot !== undefined || body?.page !== undefined);
  // A locked reward cannot be chosen; one already worn stays (it was earned
  // or chosen before the rule existed).
  if (parsed.fields.frame !== undefined || parsed.fields.backdrop !== undefined || parsed.fields.extras !== undefined) {
    const now = await profileStats(db, current, ...(await profileContext()));
    const had = unlockKeys(current.frame, current.backdrop, current.extras);
    const want = unlockKeys(parsed.fields.frame ?? current.frame, parsed.fields.backdrop ?? current.backdrop, parsed.fields.extras ?? current.extras);
    for (const [i, key] of want.entries()) {
      const why = key !== had[i] && lockedReason(key, now);
      if (why) return { status: 403, payload: { ok: false, field: ["frame", "backdrop", "aura", "ink"][i], error: why } };
    }
    const spot = parsed.fields.extras !== undefined && spotLocked(parsed.fields.extras, current.extras, now.badges);
    if (spot) return { status: 403, payload: { ok: false, field: "spot", error: spot } };
  }
  const saved = await saveProfile(db, owner.ownerId, parsed.fields);
  if (!saved.ok) return { status: 409, payload: saved };
  const stats = await profileStats(db, saved.profile, ...(await profileContext()));
  return { status: 200, payload: { ok: true, ...await ownProfileView(db, saved.profile, owner.handle, stats) } };
}

// The teams a fan follows (Build 1229F): the page sends what changed on this
// device and gets the whole list back.
async function editFollows(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  if (!await consumeLimit(db, `follows:${opaqueKey(owner.ownerId)}`, 86400000, 300)) {
    return { status: 429, payload: { ok: false, error: "daily limit reached" } };
  }
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  return { status: 200, payload: { ok: true, pid: profile.public_id, follows: await saveFollows(db, owner.ownerId, profile.follow_teams, body) } };
}

async function viewProfile(db, pid) {
  if (!PUBLIC_ID_RE.test(pid)) return { status: 400, payload: { ok: false, error: "bad profile id" } };
  const row = (await db.query(
    `SELECT p.*, a.handle AS account_handle FROM profiles p
     LEFT JOIN accounts a ON a.owner_key = p.owner_id WHERE p.public_id=$1`,
    [pid]
  )).rows[0];
  if (!row) return { status: 404, payload: { ok: false, error: "profile not found" } };
  if (row.is_private) return { status: 200, payload: { ok: true, profile: privateProfile(row, collegeHandle(row.account_handle || row.handle), await pictureRow(db, pid)) } };
  const stats = await profileStats(db, row, ...(await profileContext()));
  return { status: 200, payload: { ok: true, profile: publicProfile(row, collegeHandle(row.account_handle || row.handle), stats, await pictureRow(db, pid), false, await photoRow(db, pid)) } };
}

// The Lounge (Build 1222A). Opening it reads; only joining, saving a look or
// changing the setting writes.
async function loungeMine(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  const stats = await profileStats(db, profile, ...(await profileContext()));
  return { status: 200, payload: { ok: true, ...loungeMe(profile, stats) } };
}
async function loungeSave(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  if (body?.look !== undefined) {
    const look = cleanLook(body.look);
    if (!look) return { status: 400, payload: { ok: false, field: "look", error: "Pick your look from the lists." } };
    const stats = await profileStats(db, profile, ...(await profileContext()));
    const locked = lookLocked(look, unpackLook(profile.lounge_look), stats);
    if (locked) return { status: 403, payload: { ok: false, ...locked } };
    profile.lounge_look = packLook(look);
    await db.query("UPDATE profiles SET lounge_look=$2 WHERE owner_id=$1", [owner.ownerId, profile.lounge_look]);
  }
  if (typeof body?.hidden === "boolean") {
    profile.lounge_hidden = body.hidden;
    await db.query("UPDATE profiles SET lounge_hidden=$2 WHERE owner_id=$1", [owner.ownerId, body.hidden]);
  }
  return { status: 200, payload: { ok: true, look: unpackLook(profile.lounge_look), hidden: !!profile.lounge_hidden } };
}

async function loungePresent(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  const out = await loungeHere(db, owner.ownerId, body);
  if (out.payload.ok) out.payload.pid = profile.public_id;
  return out;
}

// Lounge chat (Build 1223X): see _lounge_chat.js.
async function loungeSay(db, body, req) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  return sayIn(db, {
    owner, profile, founder: !!profile && roleFor(profile.public_id) === "founder", body,
    ipKey: opaqueKey(requestIp(req)), fpKey: fingerprintKey(body), people: debatePeople,
    allowed: () => consumeLimit(db, `lounge-say:${opaqueKey(owner.ownerId)}`, 86400000, SAY_A_DAY),
  });
}
async function loungeReport(db, body) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  return reportMessage(db, { owner, founder: await isFounder(db, owner), id: String(body?.id || "") });
}

// High fives and Pop-a-shot challenges: see _lounge_play.js.
async function loungePlay(db, body, req) {
  const owner = await resolveOwner(db, body);
  if (!owner) return { status: 400, payload: { ok: false, error: "invalid device" } };
  const profile = await ensureProfile(db, owner.ownerId, owner.handle);
  return playIn(db, {
    owner, profile, founder: !!profile && roleFor(profile.public_id) === "founder", body, people: debatePeople,
    ipKey: opaqueKey(requestIp(req)),
    allowed: () => consumeLimit(db, `lounge-play:${opaqueKey(owner.ownerId).slice(0, 60)}`, 86400000, PLAY_A_DAY),
  });
}

// Community: everyone who has played or named themselves, busiest first.
async function players(db) {
  const rows = await db.query(
    `SELECT p.public_id, p.display_name, p.handle, a.handle AS account_handle, p.avatar, p.frame, pp.version AS picture_version,
            p.favorite_team, p.created_at, p.last_seen_at,
            COALESCE(s.picks,0)::int AS picks, COALESCE(s.graded,0)::int AS graded, COALESCE(s.hits,0)::int AS hits,
            COALESCE(s.cfb_graded,0)::int AS cfb_graded, COALESCE(s.cfb_hits,0)::int AS cfb_hits, COALESCE(s.runs,'') AS runs
     FROM profiles p
     LEFT JOIN accounts a ON a.owner_key = p.owner_id
     LEFT JOIN profile_pictures pp ON pp.public_id = p.public_id AND pp.status = 'approved'
     LEFT JOIN (
       SELECT device_id, COUNT(*) AS picks,
              COUNT(*) FILTER (WHERE result IS NOT NULL) AS graded,
              COUNT(*) FILTER (WHERE result=pick) AS hits,
              COUNT(*) FILTER (WHERE comp='ncaaf' AND result IS NOT NULL) AS cfb_graded,
              COUNT(*) FILTER (WHERE comp='ncaaf' AND result=pick) AS cfb_hits,
              STRING_AGG(CASE WHEN result=pick THEN '1' ELSE '0' END, '' ORDER BY kickoff, match_id)
                FILTER (WHERE result IS NOT NULL) AS runs
       FROM verified_picks WHERE comp IN ('ncaaf','ncaam') GROUP BY device_id
     ) s ON s.device_id = p.owner_id
     WHERE (COALESCE(s.picks,0) > 0 OR p.display_name IS NOT NULL) AND NOT p.is_private
     ORDER BY COALESCE(s.picks,0)*10 + COALESCE(s.hits,0)*20 DESC, p.created_at ASC
     LIMIT 200`
  );
  return {
    ok: true,
    players: rows.rows.map(row => ({
      pid: row.public_id,
      role: roleFor(row.public_id),
      name: row.display_name || collegeHandle(row.account_handle || row.handle),
      chosenName: !!row.display_name,
      avatar: shownAvatar(row.avatar, shownPicture(row.picture_version)), frame: row.frame,
      picture: shownPicture(row.picture_version), team: row.favorite_team || null,
      picks: row.picks, graded: row.graded, hits: row.hits,
      // The card's other numbers, all already on the player's public profile.
      bySport: {
        ncaaf: { graded: row.cfb_graded, hits: row.cfb_hits },
        ncaam: { graded: row.graded - row.cfb_graded, hits: row.hits - row.cfb_hits },
      },
      bestRun: longestRun([...row.runs].map(mark => mark === "1")),
      form: [...row.runs.slice(-5)].map(mark => mark === "1"),
      level: levelFor(row.picks * 10 + row.hits * 20).level,
      memberSince: Number(row.created_at), lastSeen: Number(row.last_seen_at),
    })),
  };
}

// POST actions that only read the caller's own data (see the rate limits).
export const OWN_READS = new Set(["profile-mine", "session", "bracket-mine", "debate-topic", "debate-queue", "debate-mine", "lounge-mine", "alerts-mine", "visits", "workshop-mine"]);

export default async function handler(req, res) {
  setHeaders(req, res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (!["GET", "POST"].includes(req.method)) return res.status(405).json({ ok: false, error: "method not allowed" });
  // Uploads are the only larger requests (a JPEG as base64).
  const bodyCap = { "picture-upload": 90000, "photo-upload": 205000, "profile-save": 8192 }[String(req.query?.action || "")] || 4096;
  if (Number(req.headers["content-length"] || 0) > bodyCap) return res.status(413).json({ ok: false, error: "request too large" });
  if (req.method === "POST" && !String(req.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
    return res.status(415).json({ ok: false, error: "JSON required" });
  }

  if (String(req.query.action || "") === "providers" && req.method === "GET") {
    // Asked by every page load, and the answer is only settings: no database,
    // and one shared copy at the edge ("*" as for consensus below).
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "public, s-maxage=300");
    return res.status(200).json({
      ok: true,
      providers: Object.keys(PROVIDERS).filter(providerConfigured),
      // Until SIGNIN_OPEN=1 is set in Vercel, only a browser that opened
      // the site with ?signin=test shows the sign-in button.
      open: process.env.SIGNIN_OPEN === "1",
    });
  }
  const visit = String(req.query.action || "") === "visit" && req.method === "POST";
  if (visit && !countable(req)) return res.status(200).json({ ok: true });
  const db = newClient();
  try {
    await db.connect();
    await ensureSchema(db);
    await recordAwake(db);
    if (visit) {
      await countVisit(db, req);
      return res.status(200).json({ ok: true });
    }
    // Pictures have their own allowance: a Players page loads many at once.
    if (String(req.query.action || "") === "picture" && req.method === "GET") return await servePicture(db, req, res);
    if (String(req.query.action || "") === "photo" && req.method === "GET") return await servePhoto(db, req, res);
    if (String(req.query.action || "") === "photo-check" && req.method === "GET") {
      if (!await consumeLimit(db, "photo-check", 3600000, 4)) return res.status(429).json({ ok: false, error: "slow down" });
      return res.status(200).json(await (await import("./_review.js")).reviewWorks());
    }
    // So does Lounge chat: a page in a room asks every few seconds. The edge
    // answers most of them, so one address has to be many rooms to meet this.
    if (String(req.query.action || "") === "lounge-chat" && req.method === "GET") {
      if (!await consumeLimit(db, `ip:${opaqueKey(requestIp(req))}:chat-read`, 60000, 120)) return res.status(429).json({ ok: false, error: "slow down" });
      const payload = await readRoom(db, String(req.query.room ?? ""), debatePeople);
      // What the room is playing rides along; chat still loads if it cannot.
      if (payload.ok) payload.play = await readPlay(db, payload.room, debatePeople).catch(error => { console.error("lounge play", error?.message); return null; });
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", payload.ok ? "public, s-maxage=3, stale-while-revalidate=3" : "no-store");
      return res.status(payload.ok ? 200 : 400).json(payload);
    }
    // Reads and writes are counted separately. They used to share one bucket
    // with a lower ceiling for writes, so the page's own background reads
    // (consensus, activity and the leaderboard, every minute) used up the
    // budget and every pick after that was refused with "daily limit reached".
    // Reading your own profile, session or bracket is a POST only because it
    // carries the device id; it changes nothing, so it counts as a read. As a
    // write it spent the connection's 500-a-day allowance and the owner's own
    // profile showed "daily limit reached" (2026-12-17).
    const reads = req.method === "GET" || OWN_READS.has(String(req.query.action || ""));
    // Chatting has its own daily allowance, so a talkative night never costs a pick.
    const chatting = String(req.query.action || "") === "lounge-say";
    // So does being in the Lounge, which is said once a minute.
    const present = String(req.query.action || "") === "lounge-here";
    // And so does playing together, so a night of Pop-a-shot never costs a pick.
    const playing = String(req.query.action || "") === "lounge-play";
    const ipKey = `ip:${opaqueKey(requestIp(req))}:${reads ? "read" : chatting ? "chat" : present ? "here" : playing ? "play" : "write"}`;
    // A dorm, a campus or a phone network shares one address, so these stop a
    // flood, not a crowd (2026-12-22: 30 and 500 writes would have refused a
    // busy dorm). Each device and account keeps its own tighter limit below,
    // and uploads, topics, takes and recovery codes keep their strict ones.
    if (!await consumeLimit(db, ipKey, 60000, reads ? 600 : 120)) {
      return res.status(429).json({ ok: false, error: "slow down" });
    }
    if (!await consumeLimit(db, `${ipKey}:day`, 86400000, reads || present || playing ? 20000 : 3000)) {
      return res.status(429).json({ ok: false, error: "daily limit reached" });
    }
    // The retention sweep rides on the same durable counter the rate limiter
    // uses, so exactly one request a day performs it and the rest skip. A
    // failed sweep must never fail the request that happened to trigger it --
    // the visitor asked for a leaderboard, not for housekeeping.
    if (await consumeLimit(db, "retention:daily", 86400000, 1)) {
      try { await purgeDormantAccounts(db); }
      catch (error) { console.error("retention sweep failed", error); }
    }
    const action = String(req.query.action || "");
    if (action === "usage" && req.method === "GET") {
      // Read by pipeline/uptime_check.py: how much of the month's database
      // hours are gone. Totals only, nothing about anyone.
      return res.status(200).json(await usageReport(db));
    }
    if (action === "leaderboard" && req.method === "GET") {
      return res.status(200).json(await leaderboard(db, String(req.query.period || "all")));
    }
    if ((action === "consensus" || action === "activity") && req.method === "GET") {
      const comp = String(req.query.comp || "").toLowerCase();
      const payload = action === "consensus" ? await consensus(db, comp) : await activity(db, comp);
      // These two reads are edge-cached and carry no credentials, so the cached
      // copy must be identical for every origin. Vercel's edge cache does not
      // key on Vary: Origin -- with an echoed origin, the first caller's origin
      // (once http://localhost:8749) was served to every production visitor and
      // every browser call failed CORS for the cache's lifetime. "*" is safe:
      // the payload is public and the site never sends credentials here.
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
      return res.status(payload.ok ? 200 : 400).json(payload);
    }
    if ((action === "debate-topics" || action === "debate-feed") && req.method === "GET") {
      const comp = String(req.query.comp || "").toLowerCase();
      const payload = action === "debate-topics" ? await debateTopics(db, comp) : await debateFeed(db, comp);
      // Public counts and names, edge-cached like consensus (see there for "*").
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=60");
      return res.status(payload.ok ? 200 : 400).json(payload);
    }
    if (action === "team-fans" && req.method === "GET") {
      // Totals only. They move slowly, so one database read serves a quarter hour.
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=3600");
      return res.status(200).json(await teamFans(db));
    }
    if (action === "workshop-ideas" && req.method === "GET") {
      // The page shows its own ideas first, so a slow, shared copy is enough.
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=3600");
      return res.status(200).json({ ok: true, ideas: await listIdeas(db) });
    }
    if (action === "bracket-board" && req.method === "GET") {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
      return res.status(200).json(await bracketBoard(db));
    }
    if (action === "lounge" && req.method === "GET") {
      // Public names and looks of the fans in the rooms now, so cached briefly.
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, s-maxage=10, stale-while-revalidate=10");
      return res.status(200).json(await loungeRegulars(db, collegeHandle));
    }
    if ((action === "profile" || action === "players") && req.method === "GET") {
      // Public, credential-free and edge-cached like the board.
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=60");
      if (action === "players") return res.status(200).json(await players(db));
      const result = await viewProfile(db, String(req.query.id || ""));
      return res.status(result.status).json(result.payload);
    }
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    // Per-identity throttles, on whichever identity the caller presented.
    // Each pick is its own request, so these must fit a full Saturday slate:
    // at ten a minute the eleventh pick of a submit was refused, and a hundred
    // a day ended it with over a hundred games open (2026-12-23). Topics,
    // takes, uploads and codes keep their own far tighter limits.
    const deviceId = String(body.deviceId || "");
    if (DEVICE_RE.test(deviceId) && !await consumeLimit(db, `device:${opaqueKey(deviceId)}`, 60000, PERSON_A_MINUTE)) {
      return res.status(429).json({ ok: false, error: "slow down" });
    }
    // Reading your own profile or session never spends the daily allowance:
    // a busy day of edits used it up and the owner's profile then refused to
    // load until the next day (2026-12-16). The per-minute guard above stays.
    const readOnly = OWN_READS.has(action);
    if (DEVICE_RE.test(deviceId) && !readOnly && !chatting && !present && !playing && !await consumeLimit(db, `device:${opaqueKey(deviceId)}:day`, 86400000, PERSON_A_DAY)) {
      return res.status(429).json({ ok: false, error: "daily limit reached" });
    }
    const token = String(body.token || "");
    if (token && !await consumeLimit(db, `session:${opaqueKey(token)}`, 60000, PERSON_A_MINUTE)) {
      return res.status(429).json({ ok: false, error: "slow down" });
    }
    if (token && !readOnly && !chatting && !present && !playing && !await consumeLimit(db, `session:${opaqueKey(token)}:day`, 86400000, PERSON_A_DAY)) {
      return res.status(429).json({ ok: false, error: "daily limit reached" });
    }
    if (action === "signout" && req.method === "POST") {
      await destroySession(db, token);
      return res.status(200).json({ ok: true, signedIn: false });
    }
    const result = action === "pick" && req.method === "POST" ? await lockPick(db, body)
      : action === "sync" && req.method === "POST" ? await syncOwner(db, body)
      : action === "bracket" && req.method === "POST" ? await saveBracket(db, body)
      : action === "debate-topic" && req.method === "POST" ? await topicView(db, body)
      : action === "debate-start" && req.method === "POST" ? await startTopic(db, body, req)
      : action === "debate-stance" && req.method === "POST" ? await setStance(db, body, req)
      : action === "debate-mine" && req.method === "POST" ? await debateMine(db, body)
      : action === "debate-save" && req.method === "POST" ? await saveTopic(db, body)
      : action === "debate-take" && req.method === "POST" ? await postTake(db, body, req)
      : action === "debate-mark" && req.method === "POST" ? await markTake(db, body)
      : action === "debate-queue" && req.method === "POST" ? await moderateDebate(db, body, true)
      : action === "debate-moderate" && req.method === "POST" ? await moderateDebate(db, body, false)
      : action === "workshop-mine" && req.method === "POST" ? await myIdeas(db, body)
      : action === "workshop-vote" && req.method === "POST" ? await castIdeaVote(db, body, req)
      : action === "workshop-idea" && req.method === "POST" ? await postIdea(db, body, req)
      : action === "workshop-moderate" && req.method === "POST" ? await moderateIdeas(db, body)
      : action === "bracket-mine" && req.method === "POST" ? await myBracket(db, body)
      : action === "session-exchange" && req.method === "POST" ? await exchangeSignin(db, body)
      : action === "session" && req.method === "POST" ? await sessionState(db, body)
      : action === "reshuffle" && req.method === "POST" ? await reshuffle(db, body)
      : action === "delete-account" && req.method === "POST" ? await removeAccount(db, body)
      : action === "alerts-mine" && req.method === "POST" ? await myAlerts(db, body)
      : action === "profile-mine" && req.method === "POST" ? await ownProfile(db, body)
      : action === "profile-save" && req.method === "POST" ? await editProfile(db, body)
      : action === "profile-follows" && req.method === "POST" ? await editFollows(db, body)
      : action === "lounge-mine" && req.method === "POST" ? await loungeMine(db, body)
      : action === "lounge-save" && req.method === "POST" ? await loungeSave(db, body)
      : action === "lounge-here" && req.method === "POST" ? await loungePresent(db, body)
      : action === "lounge-say" && req.method === "POST" ? await loungeSay(db, body, req)
      : action === "lounge-report" && req.method === "POST" ? await loungeReport(db, body)
      : action === "lounge-play" && req.method === "POST" ? await loungePlay(db, body, req)
      : action === "recovery-create" && req.method === "POST" ? await makeRecoveryCode(db, body)
      : action === "recovery-redeem" && req.method === "POST" ? await redeemRecoveryCode(db, body, req)
      : action === "picture-upload" && req.method === "POST" ? await uploadPicture(db, body, req)
      : action === "picture-remove" && req.method === "POST" ? await removeOwnPicture(db, body)
      : action === "photo-upload" && req.method === "POST" ? await uploadPhoto(db, body, req)
      : action === "photo-remove" && req.method === "POST" ? await removeOwnPhoto(db, body)
      : action === "photo-report" && req.method === "POST" ? await reportPhoto(db, body, req)
      : action === "visits" && req.method === "POST" ? await founderVisits(db, body)
      : action === "picture-queue" && req.method === "POST" ? await moderate(db, body, true)
      : action === "moderate" && req.method === "POST" ? await moderate(db, body, false)
      : { status: 404, payload: { ok: false, error: "unknown action" } };
    return res.status(result.status).json(result.payload);
  } catch (error) {
    console.error("leaderboard request failed", error);
    return res.status(500).json({ ok: false, error: "service unavailable" });
  } finally {
    try { await db.end(); } catch (_) {}
  }
}
