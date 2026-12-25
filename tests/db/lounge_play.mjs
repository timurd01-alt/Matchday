// High fives, Pop-a-shot challenges and trivia in the Lounge, end to end,
// against a throwaway Postgres. Run by .github/workflows/accounts-db.yml. Never
// point DATABASE_URL at the live database: it refuses any host but local.
// tests/test_lounge_play.py checks the same rules in more detail, on SQLite.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";

const HOST = new URL(process.env.DATABASE_URL).hostname;
if (!["localhost", "127.0.0.1"].includes(HOST)) throw new Error("throwaway local database only");
const board = (await import("../../api/leaderboard.js")).default;
const { ensureSchema } = await import("../../api/_accounts.js");
const play = await import("../../api/_lounge_play.js");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await ensureSchema(db);
await play.ensurePlaySchema(db); // again: it must be safe on every start

// Trivia reads the site's own history files; here, the copies in the repository.
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const file = String(url?.url || url).match(/team_history_\w+\.json/)?.[0];
  return file ? new Response(await readFile(new URL(`../../${file}`, import.meta.url)), { status: 200, headers: { "content-type": "application/json" } }) : realFetch(url, init);
};

let ip = 0;
async function call(method, query, body) {
  const headers = { "x-forwarded-for": `10.8.${ip >> 8}.${ip++ & 255}`, origin: "https://matchdayterminal.com", "content-type": "application/json" };
  const out = { status: 200 };
  const res = { setHeader() {}, status: c => { out.status = c; return res; }, json: v => { out.body = v; return res; }, end: () => res, send: v => { out.body = v; return res; } };
  await board({ method, query, body, headers, socket: {} }, res);
  return out;
}
async function fan(room) {
  const deviceId = `mdx-${crypto.randomBytes(12).toString("hex")}`;
  const { body } = await call("POST", { action: "lounge-here" }, { deviceId, room, seat: "" });
  return { deviceId, room, pid: body.pid, do: async (what, more = {}) => (await call("POST", { action: "lounge-play" }, { deviceId, room, do: what, rules: 2, ...more })).body };
}
const holders = async (badge, fans) => (await db.query("SELECT public_id FROM profile_badges WHERE badge=$1 AND public_id = ANY($2) ORDER BY public_id COLLATE \"C\"", [badge, fans.map(f => f.pid)])).rows.map(r => r.public_id);
const read = async room => (await call("GET", { action: "lounge-chat", room })).body.play;
const earlier = (id, ms) => db.query("UPDATE lounge_play_fans SET started_at=started_at-$2 WHERE play_id=$1", [id, ms]);
function basket(seed) {
  for (let up = 30; up < 90; up++) for (let x = 60; x <= 180; x += 4) if (play.countShots(seed, [[0, up, x]])?.score) return [[0, up, x]];
  throw new Error("no basket");
}

const tests = {
  async "a high five is seen and returned"() {
    const a = await fan("SEC"), b = await fan("SEC");
    assert.ok((await a.do("five", { to: b.pid })).ok);
    assert.equal((await read("SEC")).items[0].by.pid, a.pid);
    assert.ok((await b.do("five", { to: a.pid })).item.back);
    assert.ok(!JSON.stringify(await read("SEC")).includes("mdx-"));
  },
  async "a challenge is played, counted and kept for the week"() {
    const a = await fan("ACC"), b = await fan("ACC"), game = await a.do("shoot", { to: b.pid });
    assert.ok(game.ok, JSON.stringify(game));
    assert.equal((await a.do("shot", { id: game.id, log: basket(game.seed) })).ok, false, "too soon");
    await earlier(game.id, 45000);
    const done = await a.do("shot", { id: game.id, log: basket(game.seed) });
    assert.ok(done.ok && done.score > 0 && done.record, JSON.stringify(done));
    await b.do("shoot", { id: game.id });
    await earlier(game.id, 45000);
    assert.equal((await b.do("shot", { id: game.id, log: [] })).item.state, "done");
    assert.deepEqual((await read("ACC")).board.top.map(r => [r.pid, r.score]), [[a.pid, done.score]]);
    await play.movePlayOwner(db, b.deviceId, a.deviceId);
    assert.deepEqual((await read("ACC")).board.top.map(r => r.pid), [b.pid]);
  },
  async "two fans who start at once share one round"() {
    const a = await fan("MAC"), b = await fan("MAC"), [x, y] = await Promise.all([a.do("quiz"), b.do("quiz")]);
    assert.ok(x.ok && y.ok, JSON.stringify([x, y]));
    assert.equal((await read("MAC")).items.filter(i => i.kind === "quiz").length, 1);
    assert.equal(x.id, y.id);
    const data = JSON.parse((await db.query("SELECT data FROM lounge_play WHERE id=$1", [x.id])).rows[0].data);
    data.open = data.open.map(t => t - 13000);
    await db.query("UPDATE lounge_play SET data=$2 WHERE id=$1", [x.id, JSON.stringify(data)]);
    const right = data.qs[0].right;
    const [p, q] = await Promise.all([a.do("answer", { id: x.id, q: 0, pick: right }), b.do("answer", { id: x.id, q: 0, pick: (right + 1) % 4 })]);
    assert.deepEqual([p.marks, p.score, q.marks, q.score, q.right], ["o....", 1, "x....", 0, right]);
    assert.equal((await a.do("answer", { id: x.id, q: 0, pick: right })).score, 1, "once each");
  },
  async "three fans swapped high fives with make a Sixth Man"() {
    const [a, b, c, d] = await Promise.all([1, 2, 3, 4].map(() => fan("WCC")));
    const swap = async (x, y) => { assert.ok((await x.do("five", { to: y.pid })).ok); assert.ok((await y.do("five", { to: x.pid })).ok); };
    await swap(a, b); await swap(c, a);
    await a.do("five", { to: d.pid });
    assert.deepEqual(await holders("sixth-man", [a, b, c, d]), [], "two swaps and one unreturned");
    assert.ok((await d.do("five", { to: a.pid })).ok);
    assert.deepEqual(await holders("sixth-man", [a, b, c, d]), [a.pid]);
  },
  async "a round finished by three fans earns Halftime Show"() {
    const [a, b, c, d] = await Promise.all([1, 2, 3, 4].map(() => fan("NEC"))), x = await a.do("quiz");
    for (const f of [b, c, d]) assert.equal((await f.do("quiz")).id, x.id);
    const data = JSON.parse((await db.query("SELECT data FROM lounge_play WHERE id=$1", [x.id])).rows[0].data);
    data.open = data.open.map((t, i) => Date.now() - (5 - i) * 100);
    await db.query("UPDATE lounge_play SET data=$2 WHERE id=$1", [x.id, JSON.stringify(data)]);
    // d never gets one right: sitting there is not enough.
    for (const f of [a, b, d]) for (let q = 0; q < 5; q += 1) assert.ok((await f.do("answer", { id: x.id, q, pick: (data.qs[q].right + (f === d ? 1 : 0)) % 4 })).ok);
    assert.deepEqual(await holders("halftime-show", [a, b, c, d]), [], "two is not enough");
    for (let q = 0; q < 5; q += 1) await c.do("answer", { id: x.id, q, pick: data.qs[q].right });
    assert.deepEqual(await holders("halftime-show", [a, b, c, d]), [a.pid, b.pid, c.pid].sort());
  },
  async "leaving takes everything"() {
    const a = await fan("CAA"), b = await fan("CAA");
    await a.do("five", { to: b.pid }); await a.do("shoot"); await a.do("quiz");
    await play.erasePlayOwner(db, a.deviceId);
    for (const sql of ["lounge_play WHERE owner_id=$1 OR to_id=$1", "lounge_play_fans WHERE owner_id=$1", "lounge_records WHERE owner_id=$1"]) assert.equal((await db.query(`SELECT 1 FROM ${sql}`, [a.deviceId])).rows.length, 0, sql);
  },
  async "what was played is gone after a day"() {
    await db.query("UPDATE lounge_play SET created_at=1");
    await play.sweepPlay(db);
    assert.equal((await db.query("SELECT 1 FROM lounge_play")).rows.length, 0);
    assert.equal((await db.query("SELECT 1 FROM lounge_play_fans")).rows.length, 0);
  },
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { await run(); console.log("ok  ", name); } catch (error) { failed++; console.error("FAIL", name, "\n", error); }
}
await db.end();
process.exit(failed ? 1 : 0);
