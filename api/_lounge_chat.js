// Lounge chat (Build 1223X): what fans say to each other in a room.
//
// It follows Talk's rules, not its own: the same word check, the same strikes
// and stops (a fan stopped in Talk is stopped here, and the other way round),
// three reports hide a message until the founder looks at it. What differs is
// how long it lasts: a message is chatter, so it is deleted a day after it was
// said. Only one that was reported and hidden waits longer, for its review.
//
// The page reads a room every few seconds, so the read is edge-cached: however
// many fans are in a room, the server answers it once every few seconds.
import { checkText, maskSwears } from "./_names.js";
import { REPORTS_TO_HIDE, connectionStopped, isTopicId, newId, recordStrike, strikeMessage } from "./_debates.js";
import { ROOMS, unpackLook } from "./_lounge.js";

export const SAY_MAX = 200, SHOWN_MAX = 60, SAY_A_DAY = 300;
export const KEEP_MS = 86400000, HIDDEN_KEEP_MS = 30 * 86400000;
const REPEAT_MS = 60000;

export async function ensureChatSchema(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS lounge_chat(
    id VARCHAR(12) PRIMARY KEY,
    room VARCHAR(16) NOT NULL,
    owner_id VARCHAR(64) NOT NULL,
    body TEXT NOT NULL,
    status VARCHAR(8) NOT NULL DEFAULT 'live',
    ip_key TEXT,
    fp_key TEXT,
    created_at BIGINT NOT NULL
  )`);
  await db.query("CREATE INDEX IF NOT EXISTS lounge_chat_room_idx ON lounge_chat(room, created_at DESC)");
  await db.query("CREATE INDEX IF NOT EXISTS lounge_chat_owner_idx ON lounge_chat(owner_id, created_at DESC)");
  await db.query(`CREATE TABLE IF NOT EXISTS lounge_chat_reports(
    message_id VARCHAR(12) NOT NULL REFERENCES lounge_chat(id) ON DELETE CASCADE,
    owner_id VARCHAR(64) NOT NULL,
    created_at BIGINT NOT NULL,
    PRIMARY KEY(message_id, owner_id)
  )`);
}

// Runs with every message, so nothing outlives its day by much in a used
// room, and once a day with the retention sweep for the rooms nobody is in.
export async function sweepChat(db, now = Date.now()) {
  await db.query("DELETE FROM lounge_chat WHERE created_at < $1 AND (status <> 'hidden' OR created_at < $2)",
    [now - KEEP_MS, now - HIDDEN_KEEP_MS]);
}
export async function eraseChatOwner(db, ownerId) {
  await db.query("DELETE FROM lounge_chat WHERE owner_id=$1", [ownerId]);
  await db.query("DELETE FROM lounge_chat_reports WHERE owner_id=$1", [ownerId]);
}
export async function moveChatOwner(db, toOwner, fromOwner) {
  await db.query("UPDATE lounge_chat SET owner_id=$1 WHERE owner_id=$2", [toOwner, fromOwner]);
  await db.query(
    `UPDATE lounge_chat_reports r SET owner_id=$1 WHERE r.owner_id=$2 AND NOT EXISTS (
       SELECT 1 FROM lounge_chat_reports o WHERE o.owner_id=$1 AND o.message_id=r.message_id)`, [toOwner, fromOwner]);
  await db.query("DELETE FROM lounge_chat_reports WHERE owner_id=$1", [fromOwner]);
}

// One message as the page sees it: a name and a public id, never an owner id.
// Swearing goes out starred, with the words as written beside it for a reader
// who turned the censor off. A private profile, or a fan who is not shown as a
// regular, is a name in the chat only: no team, no look, nobody in the room.
function shown(row, who) {
  const safe = maskSwears(row.body), out = !row.is_private && !row.lounge_hidden;
  return {
    id: row.id, at: Number(row.created_at), ...who, body: safe, ...(safe === row.body ? {} : { bodyRaw: row.body }),
    team: out ? row.favorite_team || null : null, look: out ? unpackLook(row.lounge_look) : null, seen: out,
  };
}
const SELECT = `SELECT c.id, c.body, c.created_at, c.owner_id, p.favorite_team, p.lounge_look, p.lounge_hidden, p.is_private
  FROM lounge_chat c JOIN profiles p ON p.owner_id = c.owner_id`;

export async function readRoom(db, room, people, now = Date.now()) {
  if (!ROOMS.has(room)) return { ok: false, error: "Pick a room from the list." };
  const rows = (await db.query(
    `${SELECT} WHERE c.room=$1 AND c.status='live' AND c.created_at > $2 ORDER BY c.created_at DESC LIMIT ${SHOWN_MAX}`,
    [room, now - KEEP_MS]
  )).rows.reverse();
  const names = await people(db, rows.map(row => row.owner_id));
  return { ok: true, room, messages: rows.filter(row => names.has(row.owner_id)).map(row => shown(row, names.get(row.owner_id))) };
}

export async function sayIn(db, { owner, profile, founder, body, ipKey, fpKey, people, allowed }) {
  const no = (status, error, more = {}) => ({ status, payload: { ok: false, error, ...more } });
  if (!founder && (profile?.debate_blocked || await connectionStopped(db, ipKey, fpKey))) {
    return no(403, "Chat is off for you: something you wrote broke the fan code.", { stopped: true });
  }
  const room = String(body?.room ?? "");
  if (!ROOMS.has(room)) return no(400, "Pick a room from the list.");
  const checked = checkText(String(body?.body ?? "").replace(/\s+/g, " "), { min: 1, max: SAY_MAX, what: "That", swearing: true });
  if (!checked.ok) {
    const strike = founder ? null : await recordStrike(db, owner.ownerId, checked.severity, "chat", ipKey, fpKey);
    return no(400, strikeMessage(strike, checked.reason), { stopped: !!strike?.stopped });
  }
  const now = Date.now();
  const last = (await db.query("SELECT body, created_at FROM lounge_chat WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 1", [owner.ownerId])).rows[0];
  if (last && last.body === checked.text && now - Number(last.created_at) < REPEAT_MS) return no(409, "You just said that.");
  if (!await allowed()) return no(429, `That's ${SAY_A_DAY} messages today. Come back tomorrow.`);
  await sweepChat(db, now);
  const id = newId();
  await db.query("INSERT INTO lounge_chat(id, room, owner_id, body, status, ip_key, fp_key, created_at) VALUES($1,$2,$3,$4,'live',$5,$6,$7)",
    [id, room, owner.ownerId, checked.text, ipKey, fpKey, now]);
  const row = (await db.query(`${SELECT} WHERE c.id=$1`, [id])).rows[0];
  return { status: 200, payload: { ok: true, message: shown(row, (await people(db, [owner.ownerId])).get(owner.ownerId)) } };
}

export async function reportMessage(db, { owner, founder, id }) {
  if (!isTopicId(id)) return { status: 400, payload: { ok: false, error: "invalid message" } };
  const row = (await db.query("SELECT id, owner_id, status FROM lounge_chat WHERE id=$1", [id])).rows[0];
  if (!row || row.status !== "live") return { status: 404, payload: { ok: false, error: "That message is gone." } };
  if (row.owner_id === owner.ownerId) return { status: 409, payload: { ok: false, error: "That's your own message." } };
  await db.query("INSERT INTO lounge_chat_reports(message_id, owner_id, created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
    [id, owner.ownerId, Date.now()]);
  const reports = Number((await db.query("SELECT COUNT(*)::int AS n FROM lounge_chat_reports WHERE message_id=$1", [id])).rows[0]?.n || 0);
  const hidden = founder || reports >= REPORTS_TO_HIDE;
  if (hidden) await db.query("UPDATE lounge_chat SET status='hidden' WHERE id=$1 AND status='live'", [id]);
  return { status: 200, payload: { ok: true, hidden } };
}

// The founder's review list, shown with Talk's.
export async function chatQueue(db) {
  return (await db.query(
    `SELECT c.id, c.body, c.owner_id, c.room, c.created_at,
            (SELECT COUNT(*) FROM lounge_chat_reports r WHERE r.message_id = c.id)::int AS reports
     FROM lounge_chat c WHERE c.status='hidden' ORDER BY c.created_at DESC LIMIT 50`
  )).rows;
}
// Taking a message down is a strike for its writer, as with a take.
export async function judgeMessage(db, id, remove) {
  const was = (await db.query("SELECT owner_id, status FROM lounge_chat WHERE id=$1", [id])).rows[0];
  if (!was || was.status === "removed") return;
  await db.query("UPDATE lounge_chat SET status=$2 WHERE id=$1", [id, remove ? "removed" : "live"]);
  if (remove) await recordStrike(db, was.owner_id, "minor", "removed");
}
