// The fan board against a throwaway Postgres (Build 1229M): order, looks, and
// private profiles left off. Run by .github/workflows/accounts-db.yml.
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
  const headers = { "x-forwarded-for": `10.8.0.${ip++ & 255}`, origin: "https://matchdayterminal.com", "content-type": "application/json" };
  const out = { status: 200 };
  const res = { setHeader() {}, status: c => { out.status = c; return res; }, json: v => { out.body = v; return res; }, end: () => res, send: v => { out.body = v; return res; } };
  await board({ method, query, body, headers, socket: {} }, res);
  return out;
}
async function fan(graded, hits, save = {}, chance = 60) {
  const deviceId = `mdx-${crypto.randomBytes(12).toString("hex")}`;
  const { pid } = (await call("POST", { action: "profile-mine" }, { deviceId })).body.profile;
  const saved = await call("POST", { action: "profile-save" }, { deviceId, name: "", ...save });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const owner = (await db.query("SELECT owner_id FROM profiles WHERE public_id=$1", [pid])).rows[0].owner_id;
  for (let i = 0; i < graded; i += 1) {
    await db.query(
      `INSERT INTO verified_picks (device_id, handle, match_id, comp, pick, kickoff, created_at, result, graded_at, pick_chance)
       VALUES ($1,'Hail Mary #1',$2,'ncaaf','h',$3,$3,$4,$5,$6)`,
      [owner, `ncaaf-${pid}${i}`, Date.now() - 864e5, i < hits ? "h" : "a", Date.now() - 1000, chance]);
  }
  return pid;
}
// Safe: 11 of 12 on 95% favorites. Hot: 9 of 10 at 60%. Unrated: 14 of 15, no chance on record.
const steady = await fan(20, 12, { team: "Iowa Hawkeyes" }), hot = await fan(10, 9), fresh = await fan(2, 2);
const safe = await fan(12, 11, {}, 95), unrated = await fan(15, 14, {}, null);
const hidden = await fan(12, 12, { private: true });
const read = async period => (await call("GET", { action: "leaderboard", period })).body.board.filter(r => [steady, hot, fresh, hidden, safe, unrated].includes(r.pid));
const season = await read("all");
assert.deepEqual(season.map(r => [r.pid, r.qualified]), [[hot, true], [steady, true], [safe, true], [fresh, false], [unrated, false]], "rating after ten rated picks, private left off");
assert.deepEqual(season.map(r => r.rating), [55.5, 50, 49.1, null, null]);
assert.ok(!("expected" in season[0]) && !("luck" in season[0]));
assert.equal(season[1].team, "Iowa Hawkeyes");
assert.ok(season[1].avatar && season[1].picture === null && !("picture_version" in season[1]));
assert.ok(!JSON.stringify(season).includes(hidden));
assert.equal((await read("week")).length, 5);
await db.end();
console.log("fan board ok");
