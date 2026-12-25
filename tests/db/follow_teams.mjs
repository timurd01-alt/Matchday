// Followed teams saved with the profile, end to end, against a throwaway
// Postgres (Build 1229F). Run by .github/workflows/accounts-db.yml. Never
// point DATABASE_URL at the live database: it refuses any host but local.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import pg from "pg";

const HOST = new URL(process.env.DATABASE_URL).hostname;
if (!["localhost", "127.0.0.1"].includes(HOST)) throw new Error("throwaway local database only");
globalThis.fetch = async () => new Response("", { status: 404 });
const board = (await import("../../api/leaderboard.js")).default;
const { ensureSchema } = await import("../../api/_accounts.js");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await ensureSchema(db);

let ip = 0;
async function call(method, query, body) {
  const headers = { "x-forwarded-for": `10.9.0.${ip++ & 255}`, origin: "https://matchdayterminal.com", "content-type": "application/json" };
  const out = { status: 200 };
  const res = { setHeader() {}, status: c => { out.status = c; return res; }, json: v => { out.body = v; return res; }, end: () => res, send: v => { out.body = v; return res; } };
  await board({ method, query, body, headers, socket: {} }, res);
  return out;
}
const device = () => `mdx-${crypto.randomBytes(12).toString("hex")}`;
const mine = async id => (await call("POST", { action: "profile-mine" }, { deviceId: id })).body.profile;
const follow = (deviceId, add, remove = []) => call("POST", { action: "profile-follows" }, { deviceId, add, remove });
const seen = async pid => (await call("GET", { action: "profile", id: pid })).body.profile;

const a = device(), first = await mine(a);
assert.equal(first.follows, null, "a profile that never saved a list says so");
const saved = await follow(a, ["Duke Blue Devils", "Texas A&M Aggies", "San Jos\u00e9 State Spartans", "<b>x</b>", 7]);
assert.equal(saved.status, 200, JSON.stringify(saved.body));
assert.deepEqual([saved.body.pid, saved.body.follows], [first.pid, ["Duke Blue Devils", "Texas A&M Aggies", "San Jos\u00e9 State Spartans"]]);
// A second device sends only its own change.
assert.deepEqual((await follow(a, ["Gonzaga Bulldogs"], ["Texas A&M Aggies"])).body.follows, ["Duke Blue Devils", "San Jos\u00e9 State Spartans", "Gonzaga Bulldogs"]);
assert.equal((await mine(a)).follows.length, 3);

// Others see nothing until the section is on, and never on a private profile.
assert.equal("follows" in await seen(first.pid), false);
const save = extra => call("POST", { action: "profile-save" }, { deviceId: a, name: "", ...extra });
const all = ["record", "form", "badges", "bracket", "team", "top5", "potw", "calls", "next", "dna", "diary", "debates", "follows"];
const on = await save({ showcases: all });
assert.equal(on.status, 200, "every open section at once fits the column: " + JSON.stringify(on.body));
assert.deepEqual((await seen(first.pid)).follows, ["Duke Blue Devils", "San Jos\u00e9 State Spartans", "Gonzaga Bulldogs"]);
await save({ showcases: all, private: true });
assert.ok(!JSON.stringify(await seen(first.pid)).includes("Gonzaga"));

// A recovery code brings the list to a new device.
const { code } = (await call("POST", { action: "recovery-create" }, { deviceId: a })).body;
const back = (await call("POST", { action: "recovery-redeem" }, { deviceId: device(), code })).body;
assert.equal((await mine(back.deviceId)).follows.length, 3);
assert.deepEqual((await follow(a, [], (await mine(a)).follows)).body.follows, []);
assert.deepEqual((await mine(a)).follows, [], "an emptied list is not a list never saved");

// Fan totals: once per fan, private profiles left out, nothing below ten.
const fans = async () => (await call("GET", { action: "team-fans" })).body.teams;
for (let i = 0; i < 10; i += 1) {
  const id = device();
  await follow(id, i % 2 ? ["Iowa Hawkeyes"] : ["Iowa Hawkeyes", "Drake Bulldogs"]);
  await call("POST", { action: "profile-save" }, { deviceId: id, name: "", team: i < 3 ? "Iowa Hawkeyes" : "", private: i === 9 });
  if (i === 9) assert.deepEqual(await fans(), {}, "nine public fans show nothing");
}
await call("POST", { action: "profile-save" }, { deviceId: device(), name: "", team: "Iowa Hawkeyes" });
assert.deepEqual(await fans(), { "iowa hawkeyes": 10 });

await db.end();
console.log("followed teams ok");
process.exit(0);
