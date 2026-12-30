// The Watch Party's server side against a throwaway Postgres: a game's scores
// are kept in order, and a game is a room of its own. Run by accounts-db.yml;
// it refuses any host but local, and the provider here is a stand-in.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import pg from "pg";

const HOST = new URL(process.env.DATABASE_URL).hostname;
if (!["localhost", "127.0.0.1"].includes(HOST)) throw new Error("throwaway local database only");
process.env.CFBD_API_KEY = "stand-in";
const live = (await import("../../api/live.js")).default;
const board = (await import("../../api/leaderboard.js")).default;
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

let slate = [];
globalThis.fetch = async url => new Response(JSON.stringify(String(url).includes("scoreboard") ? slate : []), { status: 200, headers: { "content-type": "application/json", "x-calllimit-remaining": "20000" } });
let ip = 0;
async function call(handler, method, query, body) {
  const headers = { "x-forwarded-for": `10.9.0.${ip++ & 255}`, origin: "https://matchdayterminal.com", "content-type": "application/json" };
  const out = { status: 200 };
  const res = { setHeader() {}, status: c => { out.status = c; return res; }, json: v => { out.body = v; return res; }, end: () => res, send: v => { out.body = v; return res; } };
  await handler({ method, query, body, headers, socket: {} }, res);
  return out;
}
const game = (status, h, a, period, clock) => [{ id: 7, status, startDate: new Date(Date.now() - 3600e3).toISOString(), period, clock, homeTeam: { points: h }, awayTeam: { points: a } }];
async function seen(...args) {
  slate = game(...args);
  await db.query("UPDATE live_board SET claimed_at=0").catch(() => {});
  const { status, body } = await call(live, "GET", { sport: "ncaam", game: "cbbd-7" });
  assert.equal(status, 200, JSON.stringify(body));
  return body.trail;
}

const tests = {
  async "each new score is kept once, in order, to the final"() {
    await seen("in_progress", 2, 0, 1, "19:20");
    await seen("in_progress", 2, 0, 1, "19:01");
    await seen("in_progress", 2, 3, 1, "18:40");
    const trail = await seen("final", 70, 68, 2, "0:00");
    assert.deepEqual(trail, [["1st", "19:20", 2, 0], ["1st", "18:40", 2, 3], ["FINAL", "", 70, 68]]);
  },
  async "a game is a room with its own chat"() {
    const deviceId = `mdx-${crypto.randomBytes(12).toString("hex")}`, room = "cbbd-7";
    const here = await call(board, "POST", { action: "lounge-here" }, { deviceId, room, seat: "" });
    assert.equal(here.status, 200, JSON.stringify(here.body));
    const said = await call(board, "POST", { action: "lounge-say" }, { deviceId, room, body: "What a start" });
    assert.ok(said.body.ok, JSON.stringify(said.body));
    const read = async r => (await call(board, "GET", { action: "lounge-chat", room: r })).body;
    assert.equal((await read(room)).messages.length, 1);
    assert.equal((await read("cbbd-8")).messages.length, 0);
    assert.equal((await read("anything")).ok, false);
  },
  async "a fan's own picture shows only once it is approved"() {
    const deviceId = `mdx-${crypto.randomBytes(12).toString("hex")}`, room = "cbbd-7";
    const { pid } = (await call(board, "POST", { action: "lounge-here" }, { deviceId, room, seat: "" })).body;
    const seenAs = async () => { const f = (await call(board, "GET", { action: "lounge" })).body.regulars.find(r => r.pid === pid); return [f.avatar, f.picture]; };
    await db.query("UPDATE profiles SET avatar='photo' WHERE public_id=$1", [pid]);
    assert.deepEqual(await seenAs(), ["mono-lime", null]);
    await db.query("INSERT INTO profile_pictures(public_id,jpeg,status,version,uploaded_at) VALUES($1,$2,'pending',3,1)", [pid, Buffer.from([255, 216, 1])]);
    assert.deepEqual(await seenAs(), ["mono-lime", null], "a picture waiting for approval is not shown");
    await db.query("UPDATE profile_pictures SET status='approved' WHERE public_id=$1", [pid]);
    assert.deepEqual(await seenAs(), ["mono-lime", null], "nor is an approved one while uploads are off");
    const { FAN_UPLOADS } = await import("../../api/_profiles.js");
    FAN_UPLOADS.open = true;
    assert.deepEqual(await seenAs(), ["photo", 3]);
    FAN_UPLOADS.open = false;
  },
};
let bad = 0;
for (const [name, run] of Object.entries(tests)) {
  try { await run(); console.log("ok  ", name); } catch (error) { bad++; console.error("FAIL", name, error); }
}
await db.end();
process.exit(bad ? 1 : 0);
