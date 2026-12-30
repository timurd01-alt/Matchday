// Workshop ideas and votes, end to end, against a throwaway Postgres (Build
// 1232H). Run by .github/workflows/accounts-db.yml. Never point DATABASE_URL
// at the live database: it refuses any host but local.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import pg from "pg";

const HOST = new URL(process.env.DATABASE_URL).hostname;
if (!["localhost", "127.0.0.1"].includes(HOST)) throw new Error("throwaway local database only");
globalThis.fetch = async () => new Response("", { status: 404 });
const board = (await import("../../api/leaderboard.js")).default;
const { ensureSchema, mergeGuestDevice } = await import("../../api/_accounts.js");
const { SEED_IDEAS, eraseIdeasOwner } = await import("../../api/_ideas.js");
const { alertsFor } = await import("../../api/_alerts.js");
const { debateRecordFor, talkFacts } = await import("../../api/_debates.js");
const { ROLES } = await import("../../api/_profiles.js");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await ensureSchema(db);

let ip = 0;
async function call(method, action, body = {}, address) {
  const headers = { "x-forwarded-for": address || `10.9.${ip >> 8}.${ip++ & 255}`, origin: "https://matchdayterminal.com", "content-type": "application/json" };
  const out = { status: 200 };
  const res = { setHeader() {}, status: c => { out.status = c; return res; }, json: v => { out.body = v; return res; }, end: () => res, send: v => { out.body = v; return res; } };
  await board({ method, query: { action }, body, headers, socket: {} }, res);
  return out;
}
const device = () => `mdx-${crypto.randomBytes(12).toString("hex")}`;
const listed = async () => (await call("GET", "workshop-ideas")).body.ideas;
const votes = async id => (await listed()).find(i => i.id === id)?.votes;
const vote = (deviceId, id, on = true) => call("POST", "workshop-vote", { deviceId, id, on });
const post = (deviceId, title, why = "Every fan would open it on Saturday.") => call("POST", "workshop-idea", { deviceId, title, why });

// The page's own ideas are there from the start, with no votes.
assert.deepEqual((await listed()).map(i => [i.id, i.votes, i.answer]).sort(), SEED_IDEAS.map(([id]) => [id, 0, "open"]).sort());

// One vote each, however often it is tapped, and it can be taken back.
const [a, b, c] = [device(), device(), device()], [theme, top] = SEED_IDEAS.map(s => s[0]);
await Promise.all([vote(a, theme), vote(a, theme), vote(b, theme)]);
assert.equal(await votes(theme), 2);
assert.deepEqual((await vote(a, theme, false)).body, { ok: true, id: theme, on: false, votes: 1 });
await vote(a, theme); await vote(a, top);
const mine = (await call("POST", "workshop-mine", { deviceId: a })).body;
assert.deepEqual([mine.votes.sort(), mine.founder], [[theme, top].sort(), undefined]);
assert.equal((await vote(a, "nosuchidea")).status, 404);
assert.equal((await vote("nonsense", theme)).status, 400);
// Reading makes nobody a profile, and nothing public says who voted.
const reader = device();
await call("POST", "workshop-mine", { deviceId: reader });
assert.equal((await db.query("SELECT 1 FROM profiles WHERE owner_id=$1", [reader])).rows.length, 0);
assert.ok(!JSON.stringify([await listed(), mine]).includes("mdx-"));
// A vote here is not a debate answer: no Talk count and no trophy.
assert.equal((await debateRecordFor(db, a)).votes, 0);
assert.equal((await talkFacts(db, a)).mostAnswers, 0);

// Every idea waits, and only its text is judged.
assert.equal((await post(c, "color THEMES")).status, 409);
assert.equal((await post(c, "Hi")).body.field, "title");
assert.equal((await post(c, "A page for every rivalry", "short")).body.field, "why");
assert.equal((await post(c, "Go to www.example.com now")).status, 400);
assert.equal((await post(c, "A page for every rivalry")).status, 200);
assert.equal((await post(c, "Rivalry pages please")).status, 200);
assert.equal((await post(c, "Something nobody needs")).status, 200);
assert.equal((await post(c, "One more for today")).status, 429, "three a day");
assert.equal((await listed()).length, SEED_IDEAS.length);
const pending = Object.fromEntries((await db.query("SELECT id, title FROM workshop_ideas WHERE status='pending'")).rows.map(r => [r.title, r.id]));
const [rivalry, repeat, unwanted] = ["A page for every rivalry", "Rivalry pages please", "Something nobody needs"].map(t => pending[t]);
assert.equal((await vote(a, rivalry)).status, 404, "not before it is up");

// Only the founder reviews and answers.
const judge = (deviceId, body) => call("POST", "workshop-moderate", { deviceId, ...body });
assert.equal((await judge(a, { act: "approve", id: rivalry })).status, 403);
const boss = device();
await call("POST", "workshop-vote", { deviceId: boss, id: theme, on: false });
ROLES[(await db.query("SELECT public_id FROM profiles WHERE owner_id=$1", [boss])).rows[0].public_id] = "founder";
const queue = (await call("POST", "workshop-mine", { deviceId: boss })).body;
assert.deepEqual([queue.founder, queue.waiting.length], [true, 3]);
assert.equal((await judge(boss, { act: "answer", id: rivalry, answer: "planned", note: "We like it." })).status, 400, "approve first");
const approved = await judge(boss, { act: "approve", id: rivalry });
assert.deepEqual([approved.status, approved.body.waiting.length], [200, 2]);
assert.equal(await votes(rivalry), 1, "the starter's own vote");

// Joining a repeat brings its votes once per fan.
await db.query("UPDATE workshop_ideas SET status='live' WHERE id=$1", [repeat]);
await vote(a, repeat); await vote(a, rivalry); await vote(b, repeat);
assert.equal((await judge(boss, { act: "merge", id: repeat, into: repeat })).status, 400);
assert.equal((await judge(boss, { act: "merge", id: repeat, into: rivalry })).status, 200);
assert.equal(await votes(rivalry), 3);
assert.equal(await votes(repeat), undefined);
assert.equal((await judge(boss, { act: "remove", id: unwanted, note: "We have no data source for it." })).status, 200);

// Every answer carries a reason, and a final one closes the vote.
assert.equal((await judge(boss, { act: "answer", id: rivalry, answer: "no" })).status, 400);
assert.equal((await judge(boss, { act: "answer", id: rivalry, answer: "maybe", note: "We like it." })).status, 400);
assert.equal((await judge(boss, { act: "answer", id: rivalry, answer: "planned", note: "Yes. After the season." })).status, 200);
const told = (await listed()).find(i => i.id === rivalry);
assert.deepEqual([told.answer, told.note], ["planned", "Yes. After the season."]);
const news = (await alertsFor(db, c)).ideas;
assert.deepEqual(news.map(n => [n.id, n.what]).sort(), [[rivalry, "planned"], [repeat, "merged"], [unwanted, "removed"]].sort());
assert.equal(news.find(n => n.id === repeat).kept, "A page for every rivalry");
assert.deepEqual((await alertsFor(db, a)).ideas, [], "nobody else hears");
await judge(boss, { act: "answer", id: rivalry, answer: "live", note: "It is on the site now." });
assert.equal((await vote(device(), rivalry)).status, 409);
await judge(boss, { act: "answer", id: rivalry, answer: "open" });
assert.equal((await listed()).find(i => i.id === rivalry).note, null);

// Signing in or restoring keeps one vote per fan; leaving takes them away.
const other = device();
await vote(other, theme); await vote(other, top);
const before = await votes(theme);
await mergeGuestDevice(db, a, other, "Hail Mary #1");
assert.equal(await votes(theme), before - 1);
await eraseIdeasOwner(db, a);
assert.equal(await votes(theme), before - 2);
await eraseIdeasOwner(db, c);
assert.deepEqual((await db.query("SELECT id FROM workshop_ideas WHERE id = ANY($1)", [[rivalry, repeat, unwanted]])).rows.map(r => r.id), [rivalry]);
assert.equal((await db.query("SELECT owner_id FROM workshop_ideas WHERE id=$1", [rivalry])).rows[0].owner_id, null);

// Crude words are a strike, and a stopped writer can still vote.
const crude = device();
for (let i = 0; i < 3; i++) await call("POST", "workshop-idea", { deviceId: crude, title: "Slut themes for all", why: "Every fan would open it on Saturday." }, "10.77.0.1");
assert.equal((await call("POST", "workshop-idea", { deviceId: crude, title: "A normal idea here", why: "Every fan would open it." }, "10.77.0.1")).status, 403);
assert.equal((await vote(crude, theme)).status, 200);

await db.query("DELETE FROM profiles WHERE owner_id=$1", [boss]);
await db.end();
console.log("workshop ideas: all checks passed");
process.exit(0);
