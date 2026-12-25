// The fan's own photo in the big spot, end to end, against a throwaway
// Postgres (Build 1229Z). Run by .github/workflows/accounts-db.yml. Never
// point DATABASE_URL at the live database: it refuses any host but local.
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
  const headers = { "x-forwarded-for": `10.8.0.${ip++ & 255}`, origin: "https://matchdayterminal.com", "content-type": "application/json" };
  const out = { status: 200, headers: {} };
  const res = { setHeader(k, v) { out.headers[k] = v; }, status: c => { out.status = c; return res; }, json: v => { out.body = v; return res; }, end: () => res, send: v => { out.body = v; return res; } };
  await board({ method, query, body, headers, socket: {} }, res);
  return out;
}
const post = (action, deviceId, more = {}) => call("POST", { action }, { deviceId, ...more });
const device = () => `mdx-${crypto.randomBytes(12).toString("hex")}`;
const seen = async pid => (await call("GET", { action: "profile", id: pid })).body.profile;
const file = pid => call("GET", { action: "photo", id: pid, v: "1" });
const seg = (m, body) => Buffer.concat([Buffer.from([0xff, m, (body.length + 2) >> 8, (body.length + 2) & 255]), body]);
const image = fill => "data:image/jpeg;base64," + Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe1, Buffer.from("GPS secret place")),
  seg(0xc0, Buffer.from([8, 516 >> 8, 516 & 255, 1200 >> 8, 1200 & 255, 1, 1, 0x11, 0])), seg(0xda, Buffer.from([1, 1, 0, 0, 63, 0])),
  Buffer.alloc(300, fill), Buffer.from([0xff, 0xd9])]).toString("base64");

const fan = device(), boss = device();
const pid = (await post("profile-mine", fan)).body.profile.pid;
const bossPid = (await post("profile-mine", boss)).body.profile.pid;
const founder = bossPid;
ROLES[founder] = "founder";
const queue = async () => (await post("picture-queue", boss)).body.queue.filter(x => x.pid === pid);
const judge = (act, version, kind = "photo") => post("moderate", boss, { pid, act, kind, version });

// A bad caption and a wrong size are refused; nothing is stored.
assert.equal((await post("photo-upload", fan, { image: image(7), caption: "visit spam.com" })).status, 400);
assert.equal((await post("photo-upload", fan, { image: "data:image/jpeg;base64,AAAA", caption: "" })).status, 400);
assert.equal((await post("photo-upload", fan, { caption: "No photo yet" })).status, 409);

// It waits: the owner sees it, nobody else is told.
let mine = await post("photo-upload", fan, { image: image(7), caption: "Senior night" });
assert.equal(mine.status, 200, JSON.stringify(mine.body));
assert.equal(mine.body.profile.spot, "photo"); assert.equal(mine.body.profile.photo.status, "pending");
assert.ok(!Buffer.from(mine.body.profile.photo.data.split(",")[1], "base64").includes("secret place"));
let other = await seen(pid);
assert.equal(other.spot, ""); assert.equal("photo" in other, false); assert.equal((await file(pid)).status, 404);

// Only the founder approves, and only the version on the list.
let [wait] = await queue();
assert.equal(wait.caption, "Senior night"); assert.equal(wait.reported, false);
assert.equal((await post("moderate", fan, { pid, act: "approve", kind: "photo", version: wait.version })).status, 403);
await judge("approve", wait.version - 1);
assert.equal((await file(pid)).status, 404);
await judge("approve", wait.version);
other = await seen(pid);
assert.equal(other.spot, "photo"); assert.deepEqual(other.photo, { version: wait.version, caption: "Senior night" });
const got = await file(pid);
assert.equal(got.status, 200); assert.equal(got.headers["Content-Type"], "image/jpeg"); assert.match(got.headers["Cache-Control"], /private/);

// A report puts it on the list once; kept, it does not come back.
assert.equal((await queue()).length, 0);
await post("photo-report", device(), { pid });
assert.equal((await queue())[0].reported, true); assert.equal((await file(pid)).status, 200);
await judge("approve", wait.version);
await post("photo-report", device(), { pid });
assert.equal((await queue()).length, 0);

// New words wait again; a private profile serves nothing but its owner still sees it.
await new Promise(r => setTimeout(r, 5));
assert.equal((await post("photo-upload", fan, { caption: "First game" })).body.profile.photo.status, "pending");
assert.equal((await file(pid)).status, 404);
[wait] = await queue(); await judge("approve", wait.version); assert.equal((await file(pid)).status, 200);
await db.query("UPDATE profiles SET is_private=true WHERE public_id=$1", [pid]);
assert.equal((await file(pid)).status, 404); assert.equal("photo" in await seen(pid), false);
assert.ok((await post("profile-mine", fan)).body.profile.photo.data);
await db.query("UPDATE profiles SET is_private=false WHERE public_id=$1", [pid]);

// Something else in the spot: the photo is kept for its owner and served to nobody.
assert.equal((await post("profile-save", fan, { aura: "none", ink: "none", spot: "teams" })).status, 200);
assert.equal((await file(pid)).status, 404);
assert.ok((await post("profile-mine", fan)).body.profile.photo.data);
assert.equal((await post("profile-save", fan, { aura: "none", ink: "none", spot: "photo" })).body.profile.spot, "photo");

// Removing deletes it and frees the spot; blocking stops the next one.
mine = await post("photo-remove", fan);
assert.equal(mine.body.profile.spot, ""); assert.equal("photo" in mine.body.profile, false);
assert.equal((await db.query("SELECT 1 FROM profile_photos WHERE public_id=$1", [pid])).rowCount, 0);
assert.equal((await post("photo-upload", fan, { image: image(8), caption: "" })).status, 200);
await judge("block");
assert.equal((await post("photo-upload", fan, { image: image(9), caption: "" })).status, 403);
assert.equal((await seen(pid)).spot, "");

// The founder's own needs no approval, and one stays for the backup drill.
const own = await post("photo-upload", boss, { image: image(5), caption: "Home opener" });
assert.equal(own.body.profile.photo.status, "approved"); assert.equal((await file(founder)).status, 200);
await db.end();
console.log("big spot photo: every step holds");
