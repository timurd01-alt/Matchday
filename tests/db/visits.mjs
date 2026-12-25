// The visitor count against a throwaway Postgres (Build 1229R): daily totals,
// bots left out, nothing about anyone stored, and the report for the founder only.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import pg from "pg";

const HOST = new URL(process.env.DATABASE_URL).hostname;
if (!["localhost", "127.0.0.1"].includes(HOST)) throw new Error("throwaway local database only");
globalThis.fetch = async () => new Response("", { status: 404 });
const board = (await import("../../api/leaderboard.js")).default;
const { ensureSchema } = await import("../../api/_accounts.js");
const { ROLES } = await import("../../api/_profiles.js");
const { visitReport } = await import("../../api/_visits.js");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await ensureSchema(db);
await db.query("DELETE FROM site_visits");

const PERSON = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36";
async function call(action, body, over = {}) {
  const headers = { "x-forwarded-for": "10.9.0.1", origin: "https://matchdayterminal.com", "content-type": "application/json", "user-agent": PERSON, ...over };
  const out = { status: 200 };
  const res = { setHeader() {}, status: c => { out.status = c; return res; }, json: v => { out.body = v; return res; }, end: () => res };
  await board({ method: "POST", query: { action }, body, headers, socket: {} }, res);
  return out;
}
await call("visit", {});
await call("visit", { back: true, deviceId: "mdx-should-not-be-kept" });
await call("visit", { back: true });
await call("visit", {}, { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" });
await call("visit", {}, { "user-agent": "" });
await call("visit", {}, { origin: "https://example.com" });
const rows = (await db.query("SELECT * FROM site_visits")).rows;
assert.equal(rows.length, 1);
assert.deepEqual([rows[0].first_time, rows[0].came_back], [1, 2]);
assert.deepEqual(Object.keys(rows[0]).sort(), ["came_back", "day", "first_time"], "totals only");

// One address cannot run the count up.
for (let i = 0; i < 3; i += 1) await db.query("UPDATE rate_limits SET request_count = 1000 WHERE bucket_key LIKE '%:visit'");
await call("visit", {});
assert.equal((await db.query("SELECT first_time FROM site_visits")).rows[0].first_time, 1);

const report = await visitReport(db);
assert.equal(report.days.length, 30);
assert.deepEqual(report.days.at(-1), { day: rows[0].day, firstTime: 1, cameBack: 2 });
assert.ok(report.days.every((d, i) => !i || d.day > report.days[i - 1].day));
assert.equal(report.since, rows[0].day);
assert.equal(report.paused, false);

const deviceId = `mdx-${crypto.randomBytes(12).toString("hex")}`;
const { pid } = (await call("profile-mine", { deviceId })).body.profile;
assert.equal((await call("visits", { deviceId })).status, 403);
assert.equal((await call("visits", {})).status, 403);
ROLES[pid] = "founder";
const own = await call("visits", { deviceId });
assert.equal(own.status, 200);
assert.equal(own.body.days.at(-1).cameBack, 2);
await db.end();
console.log("visitor count ok");
