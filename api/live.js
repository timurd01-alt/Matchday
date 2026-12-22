// Live scores for games in play: score, period and clock, from CFBD and CBBD.
//
// Not a public feed. It answers Matchday's own pages only, returns only what a
// score line shows, and keeps the provider key on the server
// (docs/PROVIDER_COMPLIANCE.md). Every visitor shares one stored board per
// sport; at most one request a minute refreshes it. Without CFBD_API_KEY in
// the Vercel project it answers ok:false and the site shows no live scores.
import { isTrustedOrigin, newClient, recordAwake, setHeaders } from "./_accounts.js";
import { boardHolds, LIVE_SOURCES, mayCall, refreshAfter, shapeBoard } from "./_live.js";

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
  } catch (error) {
    // The stored board stands; the page drops it once it is too old to be live.
    console.error("live board", sport, error?.message);
  }
  return row;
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
  const sport = String(req.query?.sport || "");
  if (!Object.hasOwn(LIVE_SOURCES, sport)) return res.status(400).json({ ok: false });
  if (!process.env.CFBD_API_KEY) return res.status(200).json({ ok: false });
  // This server's own copy first: between refreshes nothing in the database
  // has changed, and asking it anyway is what keeps it awake.
  const kept = memory.get(sport);
  if (kept && Date.now() < kept.until) return answer(res, kept.row, kept.until);
  const db = newClient();
  try {
    await db.connect();
    await recordAwake(db);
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
