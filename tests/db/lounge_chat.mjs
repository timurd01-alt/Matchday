// Lounge chat, end to end, against a throwaway Postgres (Build 1223X).
// Run by .github/workflows/accounts-db.yml. Never point DATABASE_URL at the
// live database: it refuses any host but local.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import pg from "pg";

const HOST = new URL(process.env.DATABASE_URL).hostname;
if (!["localhost", "127.0.0.1"].includes(HOST)) throw new Error("throwaway local database only");
const board = (await import("../../api/leaderboard.js")).default;
const { ensureSchema, deleteAccount, purgeDormantAccounts } = await import("../../api/_accounts.js");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await ensureSchema(db);

let ip = 0;
async function call(method, query, body, from) {
  const headers = { "x-forwarded-for": from || `10.9.${ip >> 8}.${ip++ & 255}`, origin: "https://matchdayterminal.com", "content-type": "application/json" };
  const out = { status: 200, headers: {} };
  const res = {
    setHeader: (k, v) => { out.headers[k] = v; }, status: c => { out.status = c; return res; },
    json: v => { out.body = v; return res; }, end: () => res, send: v => { out.body = v; return res; },
  };
  await board({ method, query, body, headers, socket: {} }, res);
  return out;
}
const device = () => `mdx-${crypto.randomBytes(12).toString("hex")}`;
const say = (deviceId, body, room = "SEC", from) => call("POST", { action: "lounge-say" }, { deviceId, room, body }, from);
const read = async (room = "SEC") => (await call("GET", { action: "lounge-chat", room })).body.messages;
const report = (deviceId, id) => call("POST", { action: "lounge-report" }, { deviceId, id });
const strikes = async owner => Number((await db.query("SELECT COUNT(*) n FROM debate_strikes WHERE owner_id=$1", [owner])).rows[0].n);

const tests = {
  async "a message reaches its own room and no other"() {
    const a = device(), done = await say(a, "  Roll   Tide ");
    assert.equal(done.status, 200, JSON.stringify(done.body));
    assert.equal(done.body.message.body, "Roll Tide");
    assert.deepEqual((await read()).map(m => m.body), ["Roll Tide"]);
    assert.deepEqual(await read("ACC"), []);
    assert.equal((await call("GET", { action: "lounge-chat", room: "NFL" })).status, 400);
    assert.equal((await say(a, "hello", "NFL")).status, 400);
  },
  async "twenty five fans at once: twenty get in"() {
    const come = () => call("POST", { action: "lounge-here" }, { deviceId: device(), room: "MAAC", seat: "" });
    const all = await Promise.all(Array.from({ length: 25 }, come));
    assert.equal(all.filter(r => r.body.ok).length, 20, JSON.stringify(all.map(r => r.status)));
    assert.ok(all.filter(r => !r.body.ok).every(r => r.status === 409 && r.body.full));
    const lounge = (await call("GET", { action: "lounge" })).body;
    assert.deepEqual(lounge.full, ["MAAC"]);
    assert.equal(lounge.regulars.filter(r => r.room === "MAAC").length, 20);
    await db.query("UPDATE profiles SET lounge_at=NULL WHERE lounge_room='MAAC'");
  },
  async "a fan is in a room only after joining, and gone after leaving"() {
    const a = device(), here = body => call("POST", { action: "lounge-here" }, { deviceId: a, ...body });
    const inside = async () => (await call("GET", { action: "lounge" })).body.regulars;
    await call("POST", { action: "lounge-mine" }, { deviceId: a });
    assert.equal((await inside()).length, 0, "opening the page shows nobody");
    const joined = await here({ room: "SEC", seat: "" });
    assert.equal(joined.status, 200, JSON.stringify(joined.body));
    assert.deepEqual((await inside()).map(r => [r.pid, r.room, r.seat]), [[joined.body.pid, "SEC", ""]]);
    await here({ room: "SEC", seat: "t1:0" });
    assert.equal((await inside())[0].seat, "t1:0");
    await call("POST", { action: "lounge-save" }, { deviceId: a, hidden: true });
    assert.equal((await inside()).length, 0, "hidden fans are not listed");
    await call("POST", { action: "lounge-save" }, { deviceId: a, hidden: false });
    assert.equal((await inside()).length, 1);
    await here({ left: true });
    assert.equal((await inside()).length, 0);
    await here({ room: "SEC", seat: "" });
    await db.query("UPDATE profiles SET lounge_at=$2 WHERE owner_id=$1", [a, Date.now() - 200000]);
    assert.equal((await inside()).length, 0, "a page that went quiet is gone");
    assert.equal((await here({ room: "NFL" })).status, 400);
  },
  async "nothing the page gets names the device"() {
    assert.ok(!JSON.stringify(await read()).includes("mdx-"));
  },
  async "swearing goes out starred, with the words beside it"() {
    await say(device(), "What a shit call");
    const m = (await read()).at(-1);
    assert.deepEqual([m.body, m.bodyRaw], ["What a s*** call", "What a shit call"]);
  },
  async "links, repeats and long messages are refused without a strike"() {
    const a = device();
    for (const text of ["go to example.com now", "mail me@you", "x".repeat(201), "   "]) assert.equal((await say(a, text)).status, 400, text);
    assert.equal((await say(a, "War Eagle")).status, 200);
    assert.equal((await say(a, "War Eagle")).status, 409);
    assert.equal(await strikes(a), 0);
  },
  async "a slur stops the writer at once, in Talk too, and is never shown"() {
    const a = device(), before = (await read()).length;
    const done = await say(a, "white power", "SEC", "10.77.0.1");
    assert.deepEqual([done.status, done.body.stopped], [400, true]);
    assert.equal((await say(a, "sorry", "SEC")).status, 403);
    assert.equal((await say(device(), "me again", "SEC", "10.77.0.1")).status, 403);
    assert.equal((await read()).length, before);
    assert.equal((await db.query("SELECT debate_blocked b FROM profiles WHERE owner_id=$1", [a])).rows[0].b, true);
  },
  async "three reports hide a message, once each, never your own"() {
    const a = device(), { message } = (await say(a, "Refs were great")).body, b = device();
    assert.equal((await report(a, message.id)).status, 409);
    for (const who of [b, b, device()]) assert.equal((await report(who, message.id)).body.hidden, false);
    assert.equal((await report(device(), message.id)).body.hidden, true);
    assert.ok(!(await read()).some(m => m.id === message.id));
    assert.equal((await report(device(), message.id)).status, 404);
  },
  async "a hidden or private fan is a name only"() {
    const a = device();
    await say(a, "Quiet one here");
    await db.query("UPDATE profiles SET is_private=TRUE, favorite_team='Alabama Crimson Tide' WHERE owner_id=$1", [a]);
    const m = (await read()).find(m => m.body === "Quiet one here");
    assert.deepEqual([m.team, m.look, m.seen], [null, null, false]);
  },
  async "messages last a day, reported ones wait for review"() {
    const old = Date.now() - 86400000 - 1000;
    await db.query("UPDATE lounge_chat SET created_at=$1", [old]);
    assert.deepEqual(await read(), []);
    await say(device(), "New day");
    const left = (await db.query("SELECT status, created_at FROM lounge_chat ORDER BY created_at")).rows;
    assert.deepEqual(left.map(r => r.status), ["hidden", "live"]);
    await db.query("UPDATE lounge_chat SET created_at=$1", [Date.now() - 31 * 86400000]);
    await purgeDormantAccounts(db);
    assert.equal((await db.query("SELECT 1 FROM lounge_chat")).rows.length, 0);
    assert.equal((await db.query("SELECT 1 FROM lounge_chat_reports")).rows.length, 0);
  },
  async "deleting an account deletes its messages"() {
    const owner = `acct-${crypto.randomBytes(12).toString("hex")}`, a = device();
    await say(a, "Hook em");
    await db.query("UPDATE lounge_chat SET owner_id=$1 WHERE owner_id=$2", [owner, a]);
    await deleteAccount(db, owner);
    assert.equal((await db.query("SELECT 1 FROM lounge_chat WHERE owner_id=$1", [owner])).rows.length, 0);
  },
  async "a chatty night has its own allowance"() {
    const a = device();
    await say(a, "one");
    const keys = (await db.query("SELECT bucket_key k FROM rate_limits WHERE bucket_key LIKE 'lounge-say:%'")).rows;
    assert.ok(keys.length);
  },
};
let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { await run(); console.log("ok   ", name); }
  catch (error) { failed += 1; console.log("FAIL ", name, "\n", error.stack); }
}
await db.end();
process.exit(failed ? 1 : 0);
