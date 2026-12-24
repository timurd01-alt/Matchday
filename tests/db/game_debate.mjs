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
await db.end();
console.log("game debate: all checks passed");
process.exit(0);
