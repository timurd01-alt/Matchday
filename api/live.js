// Live scores for games in play: score, period and clock, from CFBD and CBBD.
// With `game=`, that game's team stats instead (_stats.js), read at most every
// two minutes and only while someone has the game open, and the scores it has
// been through, kept from the board reads (live_trail).
//
// Not a public feed. It answers Matchday's own pages only, returns only what a
// score line shows, and keeps the provider key on the server
// (docs/PROVIDER_COMPLIANCE.md). Every visitor shares one stored board per
// sport; at most one request every twenty seconds refreshes it. Without CFBD_API_KEY in
// the Vercel project it answers ok:false and the site shows no live scores.
import { isTrustedOrigin, newClient, recordAwake, setHeaders } from "./_accounts.js";
import { boardHolds, LIVE_SOURCES, mayCall, picksHold, refreshAfter, shapeBoard, shapePicks, TRAIL_KEEP_MS, trailRows } from "./_live.js";
import { mayReadStats, shapeStats, STATS_EVERY, statsUrl } from "./_stats.js";

let tableReady;
function ensureLiveTable(db) {
  if (!tableReady) {
    tableReady = db.query(`CREATE TABLE IF NOT EXISTS live_board(
      sport VARCHAR(8) PRIMARY KEY,
      board JSONB,
      board_at BIGINT NOT NULL DEFAULT 0,
      claimed_at BIGINT NOT NULL DEFAULT 0,
      day CHAR(10) NOT NULL DEFAULT '',
      spent INT NOT NULL DEFAULT 0,
      remaining INT
    )`).catch(error => { tableReady = undefined; throw error; });
  }
  return tableReady;
}

// The scores a game has been through, for the Watch Party's chart. Nothing here
// may ever cost a page its live score, so a failure is only logged.
let trailReady;
function ensureTrailTable(db) {
  if (!trailReady) {
    trailReady = db.query(`CREATE TABLE IF NOT EXISTS live_trail(
      game VARCHAR(24) NOT NULL,
      p VARCHAR(5) NOT NULL,
      c VARCHAR(5) NOT NULL,
      h INT NOT NULL,
      a INT NOT NULL,
      at BIGINT NOT NULL,
      PRIMARY KEY(game, p, h, a)
    )`).catch(error => { trailReady = undefined; throw error; });
  }
  return trailReady;
}
async function keepTrail(db, board, now) {
  const rows = trailRows(board);
  if (!rows.length) return;
  try {
    await ensureTrailTable(db);
    const all = key => rows.map(row => row[key]);
    const added = await db.query(
      `INSERT INTO live_trail(game, p, c, h, a, at)
       SELECT t.game, t.p, t.c, t.h, t.a, $6::bigint FROM unnest($1::text[], $2::text[], $3::text[], $4::int[], $5::int[]) AS t(game, p, c, h, a)
       ON CONFLICT DO NOTHING`,
      [all("game"), all("p"), all("c"), all("h"), all("a"), now]
    );
    if (added.rowCount) await db.query("DELETE FROM live_trail WHERE at < $1", [now - TRAIL_KEEP_MS]);
  } catch (error) {
    console.error("live trail", error?.message);
  }
}
// One game's scores in order, as [period, clock, home, away].
async function readTrail(db, game) {
  try {
    await ensureTrailTable(db);
    const rows = (await db.query("SELECT p, c, h, a FROM live_trail WHERE game=$1 ORDER BY at, h + a LIMIT 300", [game])).rows;
    return rows.map(row => [row.p, row.c, row.h, row.a]);
  } catch (error) {
    console.error("live trail", error?.message);
    return [];
  }
}

async function readBoard(db, sport) {
  await ensureLiveTable(db);
  await db.query("INSERT INTO live_board(sport) VALUES($1) ON CONFLICT DO NOTHING", [sport]);
  const now = Date.now(), today = new Date(now).toISOString().slice(0, 10);
  let row = (await db.query("SELECT * FROM live_board WHERE sport=$1", [sport])).rows[0];
  const pool = (await db.query("SELECT remaining FROM live_board WHERE day=$1 AND remaining IS NOT NULL ORDER BY claimed_at DESC LIMIT 1", [today])).rows[0];
  const spent = row.day === today ? row.spent : 0;
  const wait = refreshAfter(sport, row.board, spent, now);
  if (!mayCall(pool?.remaining) || now - Number(row.claimed_at) < wait) return row;
  // One request wins the claim; the rest serve the stored board.
  const claim = await db.query(
    "UPDATE live_board SET claimed_at=$2, day=$3, spent=$4 WHERE sport=$1 AND claimed_at=$5 RETURNING sport",
    [sport, now, today, spent + 1, row.claimed_at]
  );
  if (!claim.rowCount) return row;
  try {
    const response = await fetch(LIVE_SOURCES[sport].url, {
      headers: { Authorization: `Bearer ${process.env.CFBD_API_KEY}`, Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
    });
    const left = Number.parseInt(response.headers.get("x-calllimit-remaining"), 10);
    if (Number.isInteger(left)) await db.query("UPDATE live_board SET remaining=$2 WHERE sport=$1", [sport, left]);
    if (!response.ok) throw new Error(`scoreboard ${response.status}`);
    const board = shapeBoard(sport, await response.json(), now);
    await db.query("UPDATE live_board SET board=$2, board_at=$3 WHERE sport=$1", [sport, JSON.stringify(board), now]);
    row = { ...row, board, board_at: now };
    await keepTrail(db, board, now);
  } catch (error) {
    // The stored board stands; the page drops it once it is too old to be live.
    console.error("live board", sport, error?.message);
  }
  return row;
}

let statsReady;
function ensureStatsTable(db) {
  if (!statsReady) {
    statsReady = db.query(`CREATE TABLE IF NOT EXISTS live_stats(
      slot VARCHAR(24) PRIMARY KEY,
      sport VARCHAR(8) NOT NULL,
      games JSONB,
      stats_at BIGINT NOT NULL DEFAULT 0,
      note VARCHAR(40) NOT NULL DEFAULT '',
      claimed_at BIGINT NOT NULL DEFAULT 0,
      day CHAR(10) NOT NULL DEFAULT '',
      spent INT NOT NULL DEFAULT 0
    )`).then(() => db.query("ALTER TABLE live_stats ADD COLUMN IF NOT EXISTS note VARCHAR(40) NOT NULL DEFAULT ''"))
      .catch(error => { statsReady = undefined; throw error; });
  }
  return statsReady;
}

// One game's stats, or null. Only a game the stored board has in play is ever
// read, so a made-up number costs nothing.
async function readStats(db, sport, game) {
  const board = (await readBoard(db, sport)).board;
  await ensureStatsTable(db);
  const slot = sport === "ncaaf" ? game : sport;
  const now = Date.now(), today = new Date(now).toISOString().slice(0, 10);
  let row = (await db.query("SELECT * FROM live_stats WHERE slot=$1", [slot])).rows[0];
  const stored = () => ({ at: Number(row?.stats_at || 0), stats: row?.games?.[game] || null, note: row?.note || "" });
  if (board?.games?.[game]?.s !== "live" || now - Number(row?.claimed_at || 0) < STATS_EVERY) return stored();
  const spent = (await db.query("SELECT COALESCE(SUM(spent),0)::int AS n FROM live_stats WHERE sport=$1 AND day=$2", [sport, today])).rows[0].n;
  const pool = (await db.query("SELECT remaining FROM live_board WHERE day=$1 AND remaining IS NOT NULL ORDER BY claimed_at DESC LIMIT 1", [today])).rows[0];
  if (!mayReadStats(sport, pool?.remaining, spent, now)) return stored();
  if (!row) await db.query("INSERT INTO live_stats(slot,sport) VALUES($1,$2) ON CONFLICT DO NOTHING", [slot, sport]);
  // One request wins the claim; the rest serve what is stored.
  const claim = await db.query(
    "UPDATE live_stats SET claimed_at=$2, spent=CASE WHEN day=$3 THEN spent+1 ELSE 1 END, day=$3 WHERE slot=$1 AND claimed_at=$4 RETURNING slot",
    [slot, now, today, row?.claimed_at || 0]
  );
  if (!claim.rowCount) return stored();
  let note = "";
  try {
    const response = await fetch(statsUrl(sport, game, board.starts || {}, now), {
      headers: { Authorization: `Bearer ${process.env.CFBD_API_KEY}`, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`stats ${response.status}`);
    const data = await response.json(), games = shapeStats(sport, data);
    // How the last read went, so "no stats" can be told from "no answer".
    note = `${Array.isArray(data) ? data.length : 1} rows, ${Object.keys(games).length} games`;
    if (Object.keys(games).length) {
      await db.query("UPDATE live_stats SET games=$2, stats_at=$3 WHERE slot=$1", [slot, JSON.stringify(games), now]);
      row = { games, stats_at: now };
    }
  } catch (error) {
    console.error("live stats", sport, error?.message);
    note = `failed: ${String(error?.name === "TimeoutError" ? "timeout" : /^stats \d+$/.test(error?.message) ? error.message : "read")}`;
  }
  await db.query("UPDATE live_stats SET note=$2 WHERE slot=$1", [slot, note]);
  row = { ...row, note };
  return stored();
}

// The engine's fresh win chances. Its table is made by the engine; until then, none.
async function readPicks(db) {
  try {
    const row = (await db.query("SELECT body, at FROM live_picks WHERE id=1")).rows[0];
    return { ok: !!row, at: Number(row?.at || 0), picks: shapePicks(row?.body) };
  } catch (error) {
    if (error?.code !== "42P01") throw error; // no such table yet
    return { ok: false, at: 0, picks: [] };
  }
}

const memory = new Map();
function answer(res, row, until) {
  const seconds = Math.max(1, Math.round((until - Date.now()) / 1000));
  res.setHeader("Cache-Control", `public, s-maxage=${seconds}`);
  return res.status(200).json({ ok: !!row.board, at: Number(row.board_at), games: row.board?.games || {} });
}

export default async function handler(req, res) {
  setHeaders(req, res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ ok: false });
  if (!isTrustedOrigin(String(req.headers.origin || ""))) return res.status(403).json({ ok: false });
  if (req.query?.picks === "1") return answerPicks(res);
  const sport = String(req.query?.sport || "");
  if (!Object.hasOwn(LIVE_SOURCES, sport)) return res.status(400).json({ ok: false });
  const game = String(req.query?.game || "");
  if (game && !new RegExp(`^${LIVE_SOURCES[sport].prefix}-\\d{1,12}$`).test(game)) return res.status(400).json({ ok: false });
  if (!process.env.CFBD_API_KEY) return res.status(200).json({ ok: false });
  // This server's own copy first: between refreshes nothing in the database
  // has changed, and asking it anyway is what keeps it awake.
  const kept = !game && memory.get(sport);
  if (kept && Date.now() < kept.until) return answer(res, kept.row, kept.until);
  const db = newClient();
  try {
    await db.connect();
    await recordAwake(db);
    if (game) {
      const { at, stats, note } = await readStats(db, sport, game);
      const trail = await readTrail(db, game);
      res.setHeader("Cache-Control", "public, s-maxage=30");
      return res.status(200).json({ ok: !!stats, at, stats, note, trail });
    }
    const row = await readBoard(db, sport);
    const until = Date.now() + boardHolds(row.board, Number(row.board_at));
    memory.set(sport, { row, until });
    return answer(res, row, until);
  } catch (error) {
    console.error("live", error?.message);
    return res.status(503).json({ ok: false });
  } finally {
    await db.end().catch(() => {});
  }
}

// From memory until the engine could have sent something new (picksHold): asking the
// database more often only keeps it awake.
function sendPicks(res, { body, until }) {
  res.setHeader("Cache-Control", `public, s-maxage=${Math.max(1, Math.round((until - Date.now()) / 1000))}`);
  return res.status(200).json(body);
}
async function answerPicks(res) {
  const kept = memory.get("picks");
  if (kept && Date.now() < kept.until) return sendPicks(res, kept);
  const db = newClient();
  try {
    await db.connect();
    await recordAwake(db);
    const body = await readPicks(db);
    const fresh = { body, until: Date.now() + picksHold(body.picks, body.at) };
    memory.set("picks", fresh);
    return sendPicks(res, fresh);
  } catch (error) {
    console.error("live picks", error?.message);
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).json({ ok: false });
  } finally {
    await db.end().catch(() => {});
  }
}
