// Real sign-in, end to end, against a throwaway Postgres (Build 1223O).
// Run by .github/workflows/accounts-db.yml. Google is the only thing faked.
// Never point DATABASE_URL at the live database: it refuses any host but local.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import pg from "pg";

const HOST = new URL(process.env.DATABASE_URL).hostname;
if (!["localhost", "127.0.0.1"].includes(HOST)) throw new Error("throwaway local database only");
process.env.GOOGLE_CLIENT_ID = "test-id";
process.env.GOOGLE_CLIENT_SECRET = "test-secret";
let subject = "";
globalThis.fetch = async url => {
  if (String(url) === "https://oauth2.googleapis.com/token") {
    const claims = Buffer.from(JSON.stringify({ sub: subject })).toString("base64url");
    return new Response(JSON.stringify({ id_token: `x.${claims}.x` }), { status: 200 });
  }
  return new Response("{}", { status: 404 });
};

const auth = (await import("../../api/auth.js")).default;
const callback = (await import("../../api/auth-callback.js")).default;
const board = (await import("../../api/leaderboard.js")).default;
const { ensureSchema } = await import("../../api/_accounts.js");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
await ensureSchema(db);

let ip = 0;
async function call(handler, method, query, body) {
  const headers = { "x-forwarded-for": `10.0.${ip >> 8}.${ip++ & 255}`, origin: "https://matchdayterminal.com", "content-type": "application/json" };
  const out = { status: 200, headers: {} };
  const res = {
    setHeader: (k, v) => { out.headers[k] = v; }, status: c => { out.status = c; return res; },
    json: v => { out.body = v; return res; }, end: () => res, send: v => { out.body = v; return res; },
  };
  await handler({ method, query, body, headers, socket: {} }, res);
  return out;
}
const api = (action, body) => call(board, "POST", { action }, body);
const device = () => `mdx-${crypto.randomBytes(12).toString("hex")}`;
const one = async (sql, args) => (await db.query(sql, args)).rows[0];
const count = async (sql, args) => Number((await one(sql, args)).n);

async function start(deviceId, sub) {
  subject = sub;
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("hex");
  const go = await call(auth, "GET", { provider: "google", return: "https://matchdayterminal.com", deviceId, challenge });
  assert.equal(go.status, 302);
  const to = new URL(go.headers.Location);
  assert.equal(to.searchParams.get("scope"), "openid");
  assert.equal(to.searchParams.get("redirect_uri"), "https://matchday-lake-omega.vercel.app/api/auth-callback");
  const back = await call(callback, "GET", { state: to.searchParams.get("state"), code: "abc" });
  assert.equal(back.status, 302);
  return { code: decodeURIComponent(back.headers.Location.split("mdsignin=")[1]), verifier, deviceId };
}
async function signIn(deviceId, sub) {
  const done = await api("session-exchange", await start(deviceId, sub));
  assert.equal(done.status, 200, JSON.stringify(done.body));
  return done.body;
}
let nextMatch = 1, nextFan = 1;
async function guest({ own = true, pid = null, badges = [], matches = [`m${nextMatch++}`] } = {}) {
  const id = device();
  assert.equal((await api("sync", { deviceId: id })).status, 200);
  if (pid) await db.query("UPDATE profiles SET public_id=$1 WHERE owner_id=$2", [pid, id]);
  if (own) await db.query("UPDATE profiles SET display_name=$1,name_key=$1,card_line='GO TEAM',bio='hello' WHERE owner_id=$2", [`fan${nextFan++}`, id]);
  const p = await one("SELECT * FROM profiles WHERE owner_id=$1", [id]);
  for (const b of badges) await db.query("INSERT INTO profile_badges VALUES($1,$2,1)", [p.public_id, b]);
  for (const m of matches) {
    await db.query("INSERT INTO verified_picks(device_id,comp,match_id,handle,pick,kickoff,created_at) VALUES($1,'ncaaf',$2,'x','h',$3,1)",
      [id, m, Date.now() + 86400000]);
  }
  return { id, pid: p.public_id };
}
const ownerOf = async sub => (await one("SELECT owner_key FROM account_identities WHERE subject=$1", [sub]))?.owner_key;
const profileOf = async sub => one("SELECT * FROM profiles WHERE owner_id=$1", [await ownerOf(sub)]);
const picksOf = async owner => count("SELECT COUNT(*) n FROM verified_picks WHERE device_id=$1", [owner]);
const badgesOf = async pid => (await db.query("SELECT badge FROM profile_badges WHERE public_id=$1 ORDER BY badge", [pid])).rows.map(r => r.badge);

const tests = {
  async "everything a guest has moves to the new account"() {
    const g = await guest({ badges: ["a", "b"], matches: ["c1", "c2"] });
    await db.query("INSERT INTO profile_pictures(public_id,jpeg,status,version,uploaded_at) VALUES($1,$2,'approved',1,1)", [g.pid, Buffer.from([255, 216, 1])]);
    await db.query("INSERT INTO debate_stances(topic_id,owner_id,side,updated_at) VALUES('t1',$1,'yes',1)", [g.id]);
    await db.query("INSERT INTO debate_takes(id,topic_id,owner_id,body,status,created_at) VALUES('k1','t1',$1,'take','live',1)", [g.id]);
    await db.query("UPDATE profiles SET lounge_look='look' WHERE owner_id=$1", [g.id]);
    const code = (await api("recovery-create", { deviceId: g.id })).body.code;
    const d = await signIn(g.id, "s1");
    assert.equal(d.pid, g.pid); assert.equal(d.claimed, 2); assert.equal(d.openPicks.length, 2);
    const p = await profileOf("s1");
    assert.equal(p.card_line, "GO TEAM"); assert.equal(p.bio, "hello"); assert.equal(p.lounge_look, "look");
    for (const table of ["debate_stances", "debate_takes"]) {
      assert.equal((await one(`SELECT owner_id FROM ${table} WHERE topic_id='t1'`)).owner_id, await ownerOf("s1"), table);
    }
    assert.deepEqual(await badgesOf(g.pid), ["a", "b"]);
    assert.equal(await count("SELECT COUNT(*) n FROM profile_pictures WHERE public_id=$1", [g.pid]), 1);
    assert.equal(await picksOf(g.id), 0);
    // The recovery code still leads to the same profile.
    const back = await api("recovery-redeem", { code, deviceId: device() });
    assert.equal(back.body.pid, g.pid);
  },
  async "phone first, then the computer with the real profile"() {
    await signIn((await guest({ own: false, badges: ["x"] })).id, "s2");
    const real = await guest({ badges: ["y"] });
    const d = await signIn(real.id, "s2");
    assert.equal(d.pid, real.pid);
    assert.equal((await profileOf("s2")).card_line, "GO TEAM");
    assert.deepEqual(await badgesOf(real.pid), ["x", "y"]);
    assert.equal(await picksOf(await ownerOf("s2")), 2);
  },
  async "an account's own profile is not replaced by a second one"() {
    const first = await guest({ matches: ["same", "s3a"] });
    await signIn(first.id, "s3");
    const second = await guest({ badges: ["z"], matches: ["same", "s3b"] });
    const d = await signIn(second.id, "s3");
    assert.equal(d.pid, first.pid);
    assert.deepEqual(await badgesOf(first.pid), ["z"]);
    assert.equal(await picksOf(await ownerOf("s3")), 3);
    assert.equal(await count("SELECT COUNT(*) n FROM profiles WHERE public_id=$1", [second.pid]), 0);
  },
  async "a rare backdrop cannot be saved until every condition is met"() {
    const g = await guest({ matches: [] });
    const grade = (comp, from, n) => db.query(`INSERT INTO verified_picks(device_id,comp,match_id,handle,pick,result,kickoff,created_at)
      SELECT $1,$2::varchar,$2::text||'-rare-'||i,'x','h','h',i,1 FROM generate_series($3::int,$4::int) i`, [g.id, comp, from, from + n - 1]);
    const wear = () => api("profile-save", { deviceId: g.id, name: "", backdrop: "grudge" });
    const worn = async () => (await one("SELECT backdrop FROM profiles WHERE owner_id=$1", [g.id])).backdrop;
    await grade("ncaaf", 1, 200); await grade("ncaam", 1, 199);
    const no = await wear();
    assert.equal(no.status, 403, JSON.stringify(no.body)); assert.equal(no.body.field, "backdrop"); assert.equal(await worn(), "terminal");
    await grade("ncaam", 200, 1);
    const yes = await wear();
    assert.equal(yes.status, 200, JSON.stringify(yes.body)); assert.equal(await worn(), "grudge");
  },
  async "a glow or name style is refused until it is earned"() {
    const g = await guest({ matches: [] });
    const grade = (from, n) => db.query(`INSERT INTO verified_picks(device_id,comp,match_id,handle,pick,result,kickoff,created_at)
      SELECT $1,'ncaaf','ink-'||i,'x','h','h',i,1 FROM generate_series($2::int,$3::int) i`, [g.id, from, from + n - 1]);
    const wear = extra => api("profile-save", { deviceId: g.id, name: "", ...extra });
    const worn = async () => (await one("SELECT extras FROM profiles WHERE owner_id=$1", [g.id])).extras;
    await grade(1, 99);
    const no = await wear({ aura: "none", ink: "ice" });
    assert.equal(no.status, 403, JSON.stringify(no.body)); assert.equal(no.body.field, "ink"); assert.equal(await worn(), null);
    await grade(100, 1);
    const yes = await wear({ aura: "none", ink: "ice", frame: "football" });
    assert.equal(yes.status, 200, JSON.stringify(yes.body)); assert.equal(await worn(), "none|ice"); assert.equal(yes.body.profile.ink, "ice");
    assert.equal((await wear({})).status, 200); assert.equal(await worn(), "none|ice", "an older page leaves them alone");
  },
  async "the founder's profile always stays"() {
    await signIn((await guest()).id, "s4");
    const founder = await guest({ own: false, pid: "2ecb38c76b" });
    assert.equal((await signIn(founder.id, "s4")).pid, "2ecb38c76b");
  },
  async "a blocked writer stays blocked"() {
    const g = await guest();
    await db.query("UPDATE profiles SET debate_blocked=TRUE, picture_blocked=TRUE WHERE owner_id=$1", [g.id]);
    await signIn((await guest()).id, "s5"); await signIn(g.id, "s5");
    const p = await profileOf("s5");
    assert.ok(p.debate_blocked && p.picture_blocked);
  },
  async "a sign-in link only works once, in the browser that started it"() {
    const s = await start(device(), "s6");
    assert.equal((await api("session-exchange", { ...s, verifier: crypto.randomBytes(32).toString("base64url") })).status, 400);
    assert.equal((await api("session-exchange", s)).status, 400);
    const t = await start(device(), "s6");
    assert.equal((await api("session-exchange", t)).status, 200);
    assert.equal((await api("session-exchange", t)).status, 400);
  },
  async "sign out ends one device only, delete account removes everything"() {
    const g = await guest({ badges: ["q"] });
    const a = await signIn(g.id, "s7"), b = await signIn(device(), "s7");
    assert.equal(b.pid, g.pid);
    await api("signout", { token: a.token });
    assert.equal((await api("session", { token: a.token })).body.signedIn, false);
    assert.equal((await api("session", { token: b.token })).body.signedIn, true);
    const owner = await ownerOf("s7");
    assert.equal((await api("delete-account", { token: b.token })).status, 200);
    assert.equal(await ownerOf("s7"), undefined);
    assert.equal(await picksOf(owner), 0);
    assert.deepEqual(await badgesOf(g.pid), []);
    assert.equal(await count("SELECT COUNT(*) n FROM profiles WHERE owner_id=$1", [owner]), 0);
    assert.equal((await api("session", { token: b.token })).body.signedIn, false);
  },
  async "database hours add up, and a quiet gap counts as five minutes"() {
    const { recordAwake, usageReport } = await import("../../api/_accounts.js");
    await db.query("DELETE FROM usage_meter");
    const t = Date.UTC(2030, 0, 5, 12), min = 60000;
    for (const at of [0, 2, 2.1, 60, 61]) await recordAwake(db, t + at * min); // 5 first, +2, skipped, +5, +1
    assert.equal(Number((await one("SELECT awake_ms FROM usage_meter WHERE month='2030-01'")).awake_ms), 13 * min);
    assert.equal((await usageReport(db, t)).awakeHours, 0.2);
    assert.equal((await usageReport(db, Date.UTC(2030, 1, 1))).awakeHours, 0);
    const seen = (await call(board, "GET", { action: "usage" })).body;
    assert.equal(seen.ok, true);
    assert.deepEqual(Object.keys(seen).sort(), ["awakeHours", "freeHours", "freeMb", "ok", "storedMb"]);
  },
  async "one busy address is not refused, a flood is"() {
    const from = async n => { ip = 64000; return (await call(board, "POST", { action: "sync" }, { deviceId: device() })).status; };
    const seen = [];
    for (let i = 0; i < 125; i++) seen.push(await from(i));
    assert.ok(seen.slice(0, 60).every(s => s === 200), String(seen.slice(0, 60)));
    assert.ok(seen.includes(429) || new Date().getSeconds() < 5);
  },
  async "spent counters are cleared"() {
    const { purgeDormantAccounts } = await import("../../api/_accounts.js");
    await db.query("INSERT INTO rate_limits(bucket_key,bucket_start,request_count) VALUES('old',$1,1),('new',$2,1)", [Date.now() - 3 * 864e5, Date.now()]);
    await purgeDormantAccounts(db);
    assert.deepEqual((await db.query("SELECT bucket_key FROM rate_limits WHERE bucket_key IN ('old','new')")).rows, [{ bucket_key: "new" }]);
  },
  async "the Players list carries each player's records, best run and last five"() {
    const g = await guest({ matches: [] });
    // Football W W W L, then basketball W W; one pick is still open.
    const rows = [["ncaaf", "h"], ["ncaaf", "h"], ["ncaaf", "h"], ["ncaaf", "a"], ["ncaam", "h"], ["ncaam", "h"], ["ncaam", null]];
    for (const [i, [comp, result]] of rows.entries()) {
      await db.query("INSERT INTO verified_picks(device_id,comp,match_id,handle,pick,kickoff,created_at,result) VALUES($1,$2,$3,'x','h',$4,1,$5)",
        [g.id, comp, `list${i}`, 1000 + i, result]);
    }
    const list = await call(board, "GET", { action: "players" });
    assert.equal(list.status, 200, JSON.stringify(list.body));
    const row = list.body.players.find(p => p.pid === g.pid);
    assert.deepEqual([row.picks, row.graded, row.hits, row.bestRun], [7, 6, 5, 3]);
    assert.deepEqual(row.bySport, { ncaaf: { graded: 4, hits: 3 }, ncaam: { graded: 2, hits: 2 } });
    assert.deepEqual(row.form, [true, true, false, true, true]);
    assert.ok(!JSON.stringify(list.body).includes(g.id));
    const quiet = await guest({ matches: [] });
    const none = (await call(board, "GET", { action: "players" })).body.players.find(p => p.pid === quiet.pid);
    assert.deepEqual([none.bestRun, none.form], [0, []]);
  },
  async "the button stays hidden until sign-in is opened"() {
    const ask = async () => (await call(board, "GET", { action: "providers" })).body;
    assert.deepEqual([(await ask()).providers, (await ask()).open], [["google"], false]);
    process.env.SIGNIN_OPEN = "1";
    assert.equal((await ask()).open, true);
  },
};
let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { await run(); console.log("ok   ", name); }
  catch (error) { failed += 1; console.log("FAIL ", name, "\n", error.stack); }
}
await db.end();
process.exit(failed ? 1 : 0);
