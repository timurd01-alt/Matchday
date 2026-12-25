// A game's own debate, end to end, against a throwaway Postgres (Build 1227Y).
// Run by .github/workflows/accounts-db.yml. Never point DATABASE_URL at the
// live database: it refuses any host but local.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import pg from "pg";

const HOST = new URL(process.env.DATABASE_URL).hostname;
if (!["localhost", "127.0.0.1"].includes(HOST)) throw new Error("throwaway local database only");
const soon = new Date(Date.now() + 86400000).toISOString(), past = new Date(Date.now() - 3600000).toISOString();
const game = (id, status, kickoff, home = "Virginia Tech") => ({ id, status, kickoff, home: { name: home, group: "ACC" }, away: { name: "Louisville", group: "ACC" } });
const matches = [game("cbbd-1", "UPCOMING", soon), game("cbbd-2", "FINISHED", past), game("cbbd-3", "UPCOMING", soon, "TBD")];
// The published fixtures, without the network.
globalThis.fetch = async url => String(url).includes("/data_ncaam.json")
  ? new Response(JSON.stringify({ matches }), { status: 200 }) : new Response("", { status: 404 });
const board = (await import("../../api/leaderboard.js")).default;
const { ensureSchema } = await import("../../api/_accounts.js");
const { gameTopicId, eraseDebateOwner } = await import("../../api/_debates.js");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await ensureSchema(db);

let ip = 0;
async function call(method, query, body) {
  const headers = { "x-forwarded-for": `10.8.0.${ip++ & 255}`, origin: "https://matchdayterminal.com", "content-type": "application/json" };
  const out = { status: 200 };
  const res = { setHeader() {}, status: c => { out.status = c; return res; }, json: v => { out.body = v; return res; }, end: () => res, send: v => { out.body = v; return res; } };
  await board({ method, query, body, headers, socket: {} }, res);
  return out;
}
const device = () => `mdx-${crypto.randomBytes(12).toString("hex")}`;
const answer = (deviceId, matchId, side, comp = "ncaam") => call("POST", { action: "debate-stance" }, { deviceId, comp, matchId, side, light: true });
const rows = async () => (await db.query("SELECT * FROM debate_topics WHERE game_id IS NOT NULL")).rows;

for (const [id, side, comp] of [["cbbd-2", "0"], ["cbbd-3", "0"], ["cbbd-9", "0"], ["cbbd-1", "7"], ["cbbd-1", ""], ["cbbd-1", "0", "nfl"]]) {
  assert.notEqual((await answer(device(), id, side, comp)).status, 200, `${id} ${side} ${comp}`);
}
assert.equal((await rows()).length, 0, "nothing refused leaves a topic behind");

const [a, b] = [device(), device()];
const both = await Promise.all([answer(a, "cbbd-1", "0"), answer(b, "cbbd-1", "2")]);
for (const done of both) assert.equal(done.status, 200, JSON.stringify(done.body));
const id = gameTopicId("ncaam", "cbbd-1");
assert.deepEqual((await rows()).map(r => [r.id, r.game_id, r.owner_id, r.question]), [[id, "cbbd-1", null, "What decides Louisville at Virginia Tech?"]]);
const changed = await answer(b, "cbbd-1", "1");
assert.deepEqual([changed.body.topicId, changed.body.split], [id, { n: 2, counts: [1, 1, 0, 0] }]);

const page = (await call("POST", { action: "debate-topic" }, { deviceId: a, topicId: id })).body;
assert.deepEqual([page.topic.game, page.topic.board, page.stance.side, page.split.n], ["cbbd-1", "games", "0", 2]);
const listed = (await call("GET", { action: "debate-topics", comp: "ncaam" })).body.topics.find(t => t.id === id);
assert.deepEqual([listed.game, listed.fans, listed.starter], ["cbbd-1", 2, null]);
const take = await call("POST", { action: "debate-take" }, { deviceId: a, topicId: id, body: "Whoever hits from the corner wins it." });
assert.equal(take.status, 200, JSON.stringify(take.body));

// Once it starts the debate stays open, and no second one appears.
matches[0].status = "LIVE";
assert.equal((await answer(device(), "cbbd-1", "3")).body.split.n, 3);
assert.equal((await rows()).length, 1);
await eraseDebateOwner(db, a);
assert.equal((await rows()).length, 1, "the debate outlives a fan who leaves");
assert.equal(Number((await db.query("SELECT COUNT(*) n FROM debate_stances WHERE topic_id=$1", [id])).rows[0].n), 2);
await db.query("DELETE FROM debate_stances WHERE topic_id=$1", [id]);
await db.query("DELETE FROM debate_topics WHERE id=$1", [id]);

// The Talk badges: what other fans thought, and only fans who play count.
const { talkFacts } = await import("../../api/_debates.js");
const mine = device(), others = Array.from({ length: 6 }, device), empty = Array.from({ length: 6 }, device), now = Date.now();
await db.query("INSERT INTO debate_topics(id,comp,board,kind,question,owner_id,status,created_at,activity_at) VALUES('badgetopic01','ncaam','general','sides','Badge test?',$1,'live',$2,$2)", [mine, now]);
await db.query("INSERT INTO debate_takes(id,topic_id,owner_id,body,status,created_at) VALUES('badgetake001','badgetopic01',$1,'A take.','live',$2)", [mine, now]);
const badges = async () => (await call("POST", { action: "profile-mine" }, { deviceId: mine })).body.profile.stats.badges.filter(b => ["on-the-air", "head-coach", "rally-cry"].includes(b));
const mark = (who, kind) => db.query("INSERT INTO debate_marks(take_id,owner_id,kind,created_at) VALUES('badgetake001',$1,$2,$3)", [who, kind, now]);
const side = who => db.query("INSERT INTO debate_stances(topic_id,owner_id,side,updated_at) VALUES('badgetopic01',$1,'0',$2)", [who, now]);
for (const who of empty) { await mark(who, "fair"); await mark(who, "changed"); await side(who); }
await side(mine);
assert.deepEqual(await talkFacts(db, mine), { heardBy: 0, changedMinds: 0, mostAnswers: 0 }, "empty profiles hand out nothing");
assert.deepEqual(await badges(), []);
for (const who of others) await db.query("INSERT INTO verified_picks(device_id,handle,match_id,comp,pick,kickoff,created_at) VALUES($1,'Hail Mary #1',$2,'ncaaf','h',$3,$3)", [who, `ncaaf-badge-${who}`.slice(0, 60), now + 86400000]);
for (const who of others.slice(0, 2)) { await mark(who, "fair"); await mark(who, "learned"); }
for (const who of others.slice(0, 4)) await side(who);
assert.deepEqual(await badges(), [], "two fans and four answers are not enough");
await mark(others[2], "learned"); await mark(others[3], "changed"); await side(others[4]);
assert.deepEqual(await badges(), ["on-the-air", "head-coach", "rally-cry"]);
await db.query("UPDATE debate_takes SET status='removed' WHERE id='badgetake001'");
assert.equal((await badges()).length, 3, "kept once earned");
await db.query("DELETE FROM verified_picks WHERE match_id LIKE 'ncaaf-badge-%'");
await db.end();
console.log("game debate: all checks passed");
process.exit(0);
