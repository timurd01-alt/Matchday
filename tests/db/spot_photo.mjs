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
const { ROLES, FAN_UPLOADS } = await import("../../api/_profiles.js");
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

// Uploads are off (Build 1234C): refused for everyone, the founder too, and
// nothing is stored. The rest of this file is how it works when they are on.
assert.equal(FAN_UPLOADS.open, false);
for (const who of [fan, boss]) for (const [action, more] of [["picture-upload", { image: image(7) }], ["photo-upload", { image: image(7), caption: "" }], ["photo-upload", { caption: "Hi" }]]) {
  const no = await post(action, who, more);
  assert.equal(no.status, 403); assert.equal(no.body.error, "Picture and photo uploads are off right now.");
}
assert.equal((await db.query("SELECT 1 FROM profile_photos WHERE public_id=ANY($1)", [[pid, bossPid]])).rowCount, 0);
FAN_UPLOADS.open = true;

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

// New words pass their own check and leave the photo up; a private profile serves nothing but its owner still sees it.
await new Promise(r => setTimeout(r, 5));
assert.equal((await post("photo-upload", fan, { caption: "First game" })).body.profile.photo.status, "approved");
assert.equal((await seen(pid)).photo.caption, "First game"); assert.equal((await file(pid)).status, 200);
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

// The automatic check (Build 1230A): a clean photo goes live by itself, and a
// report hides it until the founder has looked. What it replaces then waits.
const { encode } = (await import("jpeg-js")).default;
const field = Buffer.alloc(1200 * 516 * 4, 255);
for (let y = 0; y < 516; y++) for (let x = 0; x < 1200; x++) {
  const k = (y * 1200 + x) * 4, line = y > 170 && x % 120 < 5, sky = y <= 170;
  field[k] = line ? 235 : sky ? 90 + y / 3 : 50 + (x % 240 < 120 ? 12 : 0); field[k + 1] = line ? 235 : sky ? 130 + y / 3 : 120 + (x % 240 < 120 ? 14 : 0); field[k + 2] = line ? 235 : sky ? 190 : 55;
}
const clean = "data:image/jpeg;base64," + encode({ data: field, width: 1200, height: 516 }, 60).data.toString("base64");
assert.equal((await call("GET", { action: "photo-check" })).body.ok, true);
const second = device(), pid2 = (await post("profile-mine", second)).body.profile.pid;
const list2 = async () => (await post("picture-queue", boss)).body.queue.filter(x => x.pid === pid2);
const live = await post("photo-upload", second, { image: clean, caption: "Kickoff" });
assert.equal(live.body.profile.photo.status, "approved", "a clean photo goes live by itself");
assert.equal((await file(pid2)).status, 200); assert.equal((await list2()).length, 0);
await post("photo-report", device(), { pid: pid2 });
assert.equal((await file(pid2)).status, 404); assert.equal((await list2())[0].reported, true);
assert.equal((await post("photo-upload", second, { image: clean, caption: "Again" })).body.profile.photo.status, "pending");
const [again] = await list2();
await post("moderate", boss, { pid: pid2, act: "approve", kind: "photo", version: again.version });
assert.equal((await file(pid2)).status, 200);
await post("photo-report", device(), { pid: pid2 });
assert.equal((await file(pid2)).status, 200, "kept by the founder: a report no longer hides it");

// The founder's own needs no approval, and one stays for the backup drill.
const own = await post("photo-upload", boss, { image: image(5), caption: "Home opener" });
assert.equal(own.body.profile.photo.status, "approved"); assert.equal((await file(founder)).status, 200);

// Turned off again, what was public is kept but shown to nobody; its owner can
// still delete it, and the founder's list still works.
FAN_UPLOADS.open = false;
assert.equal((await file(founder)).status, 404); assert.equal((await file(pid2)).status, 404);
const hid = await seen(pid2);
assert.equal(hid.spot, ""); assert.equal("photo" in hid, false); assert.equal("stored" in hid, false);
assert.equal((await db.query("SELECT 1 FROM profile_photos WHERE public_id=$1", [pid2])).rowCount, 1);
assert.deepEqual((await post("profile-mine", second)).body.profile.stored, { picture: false, photo: true });
assert.equal((await post("picture-queue", boss)).status, 200);
assert.equal("stored" in (await post("photo-remove", second)).body.profile, false);
assert.equal((await db.query("SELECT 1 FROM profile_photos WHERE public_id=$1", [pid2])).rowCount, 0);
await db.end();
console.log("big spot photo: every step holds");
