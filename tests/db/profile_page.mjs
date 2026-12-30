// The page a fan sets up, end to end, against a throwaway Postgres (Build
// 1230H). Run by .github/workflows/accounts-db.yml. Never point DATABASE_URL at
// the live database: it refuses any host but local.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import pg from "pg";

const HOST = new URL(process.env.DATABASE_URL).hostname;
if (!["localhost", "127.0.0.1"].includes(HOST)) throw new Error("throwaway local database only");
globalThis.fetch = async () => new Response("", { status: 404 });
const board = (await import("../../api/leaderboard.js")).default;
const { ensureSchema } = await import("../../api/_accounts.js");
const { ROLES } = await import("../../api/_profiles.js");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await ensureSchema(db);

let ip = 0;
async function call(method, query, body) {
  const headers = { "x-forwarded-for": `10.9.0.${ip++ & 255}`, origin: "https://matchdayterminal.com", "content-type": "application/json" };
  const out = { status: 200 };
  const res = { setHeader() {}, status: c => { out.status = c; return res; }, json: v => { out.body = v; return res; }, end: () => res, send: () => res };
  await board({ method, query, body, headers, socket: {} }, res);
  return out;
}
const post = (action, deviceId, more = {}) => call("POST", { action }, { deviceId, ...more });
const device = () => `mdx-${crypto.randomBytes(12).toString("hex")}`;
const seen = async pid => (await call("GET", { action: "profile", id: pid })).body.profile;

const fan = device(), boss = device();
const pid = (await post("profile-mine", fan)).body.profile.pid;
const bossPid = (await post("profile-mine", boss)).body.profile.pid;
ROLES[bossPid] = "founder";

// Never set up: no page of its own, for anyone.
assert.equal((await seen(pid)).page, null);

const own = { a: "Kansas", b: "Memphis", as: "75", bs: "68", when: "Apr 2008", comp: "ncaam", why: "Watched it with my dad" };
const page = { blocks: ["badges", "fav", "diary", "ring", "dna"], side: "weeks", small: ["team", "run"], own, notes: {} };
const base = { aura: "none", ink: "none" };
let got = await post("profile-save", fan, { ...base, page });
assert.equal(got.status, 200, JSON.stringify(got.body));
let p = (await seen(pid)).page;
// A section still locked at this level is kept for its owner and shown to nobody.
assert.deepEqual(p.blocks, ["badges", "fav", "diary", "dna"]);
assert.equal(p.side, "weeks"); assert.deepEqual(p.small, ["team", "run"]);
assert.equal(p.own.as, 75); assert.equal(p.own.why, own.why);
// A typed game counts for nothing.
assert.equal((await seen(pid)).stats.picks, 0);

// Bad words and links are refused, and what was there stays.
for (const bad of [{ ...own, why: "visit spam.com" }, { ...own, b: "" }, { ...own, bs: "" }]) {
  got = await post("profile-save", fan, { ...base, page: { ...page, own: bad } });
  assert.equal(got.status, 400); assert.equal(got.body.field, "own", JSON.stringify(got.body));
}
assert.equal((await seen(pid)).page.own.why, own.why);

// A save from an older page, which sends no `page`, leaves it alone.
assert.equal((await post("profile-save", fan, { ...base, bio: "Rock Chalk" })).status, 200);
assert.equal((await seen(pid)).page.side, "weeks");

// Taken off the page, the typed game is not sent to others.
await post("profile-save", fan, { ...base, page: { ...page, blocks: ["badges"] } });
p = await seen(pid);
assert.equal(JSON.stringify(p).includes("Memphis"), false);
assert.equal((await post("profile-mine", fan)).body.profile.page.own.b, "Memphis");

// The founder clearing a fan's words clears the typed ones too.
await post("profile-save", fan, { ...base, page });
assert.equal((await post("moderate", fan, { pid, act: "clear-bio" })).status, 403);
assert.equal((await post("moderate", boss, { pid, act: "clear-bio" })).status, 200);
p = (await seen(pid)).page;
assert.equal(p.own, null); assert.deepEqual(p.blocks, ["badges", "fav", "diary", "dna"]);

// Words are rationed.
let last;
for (let i = 0; i < 24; i++) last = await post("profile-save", fan, { ...base, page: { ...page, own: { ...own, why: `Take ${i}` } } });
assert.equal(last.status, 429);
await db.end();
console.log("profile page: every step holds");
