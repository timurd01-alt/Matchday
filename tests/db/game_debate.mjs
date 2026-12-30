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

// A topic a fan started stays without their name or keys, and the feed says a
// mind was changed without saying whose (Build 1234C).
const [starter, reader] = [device(), device()];
const begun = await call("POST", { action: "debate-start" }, { deviceId: starter, comp: "ncaam", board: "sport", format: "agree", question: "The shot clock should be shorter.", tags: [], fp: "0123456789abcdef0123456789abcdef" });
assert.equal(begun.status, 200, JSON.stringify(begun.body));
const topicId = begun.body.topic.id;
const kept = async () => (await db.query("SELECT owner_id, ip_key, fp_key, question FROM debate_topics WHERE id=$1", [topicId])).rows[0];
assert.ok((await kept()).ip_key && (await kept()).fp_key, "both keys are stored with the topic");
await db.query("UPDATE debate_topics SET status='live' WHERE id=$1", [topicId]);
const choose = (deviceId, value, more = {}) => call("POST", { action: "debate-stance" }, { deviceId, topicId, side: value, ...more });
await choose(starter, "0"); await choose(reader, "1");
const made = (await call("POST", { action: "debate-take" }, { deviceId: starter, topicId, body: "Shorter possessions make better endings." })).body;
await choose(reader, "0", { creditTake: made.takes[0].id });
const feed = (await call("GET", { action: "debate-feed", comp: "ncaam" })).body.items.filter(i => i.kind === "changed");
assert.deepEqual(feed.map(i => Object.keys(i).sort()), [["at", "by", "kind", "question", "topicId"]]);
await eraseDebateOwner(db, starter);
assert.deepEqual(await kept(), { owner_id: null, ip_key: null, fp_key: null, question: "The shot clock should be shorter." });
assert.equal(Number((await db.query("SELECT COUNT(*) n FROM debate_stances WHERE topic_id=$1", [id])).rows[0].n), 2);
await db.query("DELETE FROM debate_stances WHERE topic_id=$1", [id]);
await db.query("DELETE FROM debate_topics WHERE id=$1", [id]);

// Talk opens the Crowd Pulse look: five answers, and only fans who play count.
const { talkFacts } = await import("../../api/_debates.js");
const mine = device(), others = Array.from({ length: 6 }, device), empty = Array.from({ length: 6 }, device), now = Date.now();
await db.query("INSERT INTO debate_topics(id,comp,board,kind,question,owner_id,status,created_at,activity_at) VALUES('badgetopic01','ncaam','general','sides','Badge test?',$1,'live',$2,$2)", [mine, now]);
await db.query("INSERT INTO debate_takes(id,topic_id,owner_id,body,status,created_at) VALUES('badgetake001','badgetopic01',$1,'A take.','live',$2)", [mine, now]);
const badges = async () => (await call("POST", { action: "profile-mine" }, { deviceId: mine })).body.profile.stats.feats;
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
assert.deepEqual(await badges(), ["rally-cry"]);
await db.query("UPDATE debate_topics SET status='removed' WHERE id='badgetopic01'");
assert.deepEqual(await badges(), ["rally-cry"], "kept once earned");
// Past picks are credited once, without anyone opening the profile (Build 1231A).
const { storeMissingBadges, CREDITED } = await import("../../api/_profiles.js");
const { joinGames } = await import("../../api/_trophies.js");
const { rows: [{ public_id: pid }] } = await db.query("SELECT public_id FROM profiles WHERE owner_id=$1", [mine]);
const won = Date.parse("2026-10-10T17:00:00Z");
await db.query("INSERT INTO verified_picks(device_id,handle,match_id,comp,pick,kickoff,created_at,result,graded_at,home,away) VALUES($1,'Hail Mary #1','ncaaf-77','ncaaf','h',$2,$2,'h',$2,'Texas','Rice')", [mine, won]);
await db.query("INSERT INTO profile_badges(public_id,badge,earned_at) VALUES($1,'welcome',5) ON CONFLICT DO NOTHING", [pid]);
const games = joinGames({ ncaaf: [{ id: "ncaaf-77", score: { home: 21, away: 20 } }] }, { ncaaf: { 77: [1] } });
const stored = async () => (await db.query("SELECT badge FROM profile_badges WHERE public_id=$1", [pid])).rows.map(r => r.badge);
assert.equal(await storeMissingBadges(db, null, games), 0, "not before the game facts are there");
games.ready = true;
assert.ok(await storeMissingBadges(db, null, games) >= 1);
for (const badge of ["by-one", "extra-session", "welcome", "rally-cry", CREDITED]) assert.ok((await stored()).includes(badge), badge);
assert.equal(await storeMissingBadges(db, null, games), 0, "each profile once");
await db.query("DELETE FROM verified_picks WHERE match_id='ncaaf-77'");
await db.query("DELETE FROM verified_picks WHERE match_id LIKE 'ncaaf-badge-%'");
await db.end();
console.log("game debate: all checks passed");
process.exit(0);
