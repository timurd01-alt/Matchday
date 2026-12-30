// Workshop ideas (Build 1232H): what fans want built next, by one-tap vote.
//
// The owner's choice (2026-12-28): fans vote, the owner decides and answers
// with a reason. Kept apart from Talk so a vote here never counts as a debate
// answer, on a profile or toward a trophy.
//   - One vote per fan and idea, on as many ideas as they like, and it can be
//     taken back. Who voted is never sent to a page.
//   - Every idea waits for the founder, however many a fan has posted.
//   - The founder approves it, joins it to one that is already there, or takes
//     it down, and answers with a reason. The starter hears in the bell.
import { checkText } from "./_names.js";
import { newId, isTopicId } from "./_debates.js";

export const TITLE_MAX = 80, WHY_MAX = 200, NOTE_MAX = 200;
// "live" and "no" are final, so voting on them has closed.
export const ANSWERS = ["open", "planned", "building", "live", "later", "no"];
const CLOSED = ["live", "no"];

// The ideas the page itself shows as cards. The ids are fixed, and the same in
// app-workshop.js; adding one to both lists puts it up once.
export const SEED_IDEAS = [
  ["ideathemes", "Color themes", "Your team's colors across Matchday."],
  ["ideatop25x", "Fan Top 25", "Put the teams in your order each week and see where fans disagree."],
  ["idearooms0", "Fan-made rooms", "Your own version of the Lounge, with your colors on the wall."],
  ["ideatools0", "Fan-made tools", "Small extras built by fans, each one checked before anyone can use it."],
];

export async function ensureIdeasSchema(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS workshop_ideas(
    id VARCHAR(12) PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    why VARCHAR(240) NOT NULL,
    owner_id VARCHAR(64),
    status VARCHAR(10) NOT NULL,
    merged_into VARCHAR(12),
    reviewed_at BIGINT,
    answer VARCHAR(10) NOT NULL DEFAULT 'open',
    answer_note VARCHAR(240),
    answered_at BIGINT,
    created_at BIGINT NOT NULL,
    ip_key TEXT,
    fp_key TEXT
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS workshop_votes(
    idea_id VARCHAR(12) NOT NULL,
    owner_id VARCHAR(64) NOT NULL,
    created_at BIGINT NOT NULL,
    PRIMARY KEY(idea_id, owner_id)
  )`);
  await db.query("CREATE INDEX IF NOT EXISTS workshop_votes_owner_idx ON workshop_votes(owner_id)");
  await db.query("CREATE INDEX IF NOT EXISTS workshop_ideas_owner_idx ON workshop_ideas(owner_id)");
  for (const [id, title, why] of SEED_IDEAS) {
    await db.query(
      `INSERT INTO workshop_ideas(id,title,why,status,created_at) VALUES($1,$2,$3,'live',$4) ON CONFLICT DO NOTHING`,
      [id, title, why, Date.now()]);
  }
}

const line = checked => checked.ok ? { ...checked, text: checked.text.replace(/\s+/g, " ").trim() } : checked;
export function parseIdea(body) {
  const title = line(checkText(body?.title, { min: 6, max: TITLE_MAX, what: "Your idea" }));
  if (!title.ok) return { ok: false, field: "title", reason: title.reason, severity: title.severity };
  const why = line(checkText(body?.why, { min: 10, max: WHY_MAX, what: "Why fans would want it" }));
  if (!why.ok) return { ok: false, field: "why", reason: why.reason, severity: why.severity };
  return { ok: true, title: title.text, why: why.text };
}

const shown = row => ({
  id: row.id, title: row.title, why: row.why, votes: Number(row.votes) || 0, answer: row.answer,
  note: row.answer_note || null, createdAt: Number(row.created_at),
});
// Counts only: nothing here says who posted an idea or who voted.
export async function listIdeas(db) {
  const rows = (await db.query(
    `SELECT i.*, (SELECT COUNT(*) FROM workshop_votes v WHERE v.idea_id = i.id)::int AS votes
     FROM workshop_ideas i WHERE i.status='live' ORDER BY votes DESC, i.created_at DESC LIMIT 200`)).rows;
  return rows.map(shown);
}
export async function votesOf(db, ownerId) {
  return (await db.query("SELECT idea_id FROM workshop_votes WHERE owner_id=$1", [ownerId])).rows.map(row => row.idea_id);
}
export async function waitingIdeas(db) {
  return (await db.query(
    "SELECT id, title, why, created_at FROM workshop_ideas WHERE status='pending' ORDER BY created_at ASC LIMIT 50"
  )).rows.map(row => ({ id: row.id, title: row.title, why: row.why, createdAt: Number(row.created_at) }));
}

export async function ideaTaken(db, title) {
  return !!(await db.query(
    "SELECT 1 FROM workshop_ideas WHERE status='live' AND LOWER(title)=LOWER($1) LIMIT 1", [title])).rows[0];
}
// The starter wants their own idea, so it goes up with their vote.
export async function addIdea(db, ownerId, { title, why }, ipKey, fpKey) {
  const id = newId(), now = Date.now();
  await db.query(
    `INSERT INTO workshop_ideas(id,title,why,owner_id,status,created_at,ip_key,fp_key)
     VALUES($1,$2,$3,$4,'pending',$5,$6,$7)`, [id, title, why, ownerId, now, ipKey, fpKey]);
  await db.query("INSERT INTO workshop_votes(idea_id,owner_id,created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING", [id, ownerId, now]);
  return id;
}

export async function voteIdea(db, ownerId, id, on) {
  const idea = isTopicId(id) ? (await db.query("SELECT status, answer FROM workshop_ideas WHERE id=$1", [id])).rows[0] : null;
  if (!idea || idea.status !== "live") return { status: 404, error: "That idea is not here." };
  if (CLOSED.includes(idea.answer)) return { status: 409, error: "Voting on this one has closed." };
  if (on) await db.query("INSERT INTO workshop_votes(idea_id,owner_id,created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING", [id, ownerId, Date.now()]);
  else await db.query("DELETE FROM workshop_votes WHERE idea_id=$1 AND owner_id=$2", [id, ownerId]);
  const votes = Number((await db.query("SELECT COUNT(*)::int AS n FROM workshop_votes WHERE idea_id=$1", [id])).rows[0]?.n || 0);
  return { status: 200, id, on: !!on, votes };
}

// The founder's four moves. Returns an error to show, or null.
export async function judgeIdea(db, body) {
  const act = String(body?.act || ""), id = String(body?.id || ""), now = Date.now();
  const idea = isTopicId(id) ? (await db.query("SELECT id, status FROM workshop_ideas WHERE id=$1", [id])).rows[0] : null;
  if (!idea) return "That idea is not here.";
  const typed = String(body?.note ?? "").trim();
  const note = typed ? line(checkText(typed, { min: 4, max: NOTE_MAX, what: "Your answer" })) : null;
  if (note && !note.ok) return note.reason;
  if (act === "approve") {
    if (idea.status !== "pending") return "That one is already reviewed.";
    await db.query("UPDATE workshop_ideas SET status='live', reviewed_at=$2 WHERE id=$1", [id, now]);
  } else if (act === "remove") {
    await db.query("UPDATE workshop_ideas SET status='removed', reviewed_at=$2, answer_note=$3 WHERE id=$1", [id, now, note?.text || null]);
  } else if (act === "answer") {
    const answer = String(body?.answer || "");
    if (idea.status !== "live") return "Approve it first.";
    if (!ANSWERS.includes(answer)) return "Choose an answer.";
    if (answer !== "open" && !note) return "Fans get the reason with every answer. Write one.";
    await db.query("UPDATE workshop_ideas SET answer=$2, answer_note=$3, answered_at=$4 WHERE id=$1",
      [id, answer, answer === "open" ? null : note.text, answer === "open" ? null : now]);
  } else if (act === "merge") {
    const into = String(body?.into || "");
    const kept = isTopicId(into) && into !== id
      ? (await db.query("SELECT id FROM workshop_ideas WHERE id=$1 AND status='live'", [into])).rows[0] : null;
    if (!kept || !["pending", "live"].includes(idea.status)) return "Choose the idea it repeats.";
    // Its votes come along; a fan who voted for both still counts once.
    await db.query("UPDATE workshop_ideas SET status='merged', merged_into=$2, reviewed_at=$3 WHERE id=$1", [id, into, now]);
    await db.query("UPDATE workshop_ideas SET merged_into=$2 WHERE merged_into=$1", [id, into]);
    await db.query(
      `INSERT INTO workshop_votes(idea_id,owner_id,created_at)
       SELECT $2::varchar, owner_id, created_at FROM workshop_votes WHERE idea_id=$1 ON CONFLICT DO NOTHING`, [id, into]);
    await db.query("DELETE FROM workshop_votes WHERE idea_id=$1", [id]);
  } else return "unknown act";
  return null;
}

// The bell: what happened to this fan's own ideas since a moment.
export async function ideaNews(db, ownerId, since) {
  const rows = (await db.query(
    `SELECT i.id, i.title, i.status, i.answer, i.answer_note, i.reviewed_at, i.answered_at, k.title AS kept
     FROM workshop_ideas i LEFT JOIN workshop_ideas k ON k.id = i.merged_into
     WHERE i.owner_id=$1 AND i.status <> 'pending' AND GREATEST(COALESCE(i.reviewed_at,0), COALESCE(i.answered_at,0)) >= $2
     ORDER BY GREATEST(COALESCE(i.reviewed_at,0), COALESCE(i.answered_at,0)) DESC LIMIT 5`, [ownerId, since])).rows;
  return rows.map(row => ({
    id: row.id, title: row.title, kept: row.kept || null, note: row.answer_note || null,
    what: row.status !== "live" ? row.status : row.answered_at ? row.answer : "up",
    at: Math.max(Number(row.reviewed_at) || 0, Number(row.answered_at) || 0),
  }));
}

// With the account go its votes and any idea nobody else could vote on. One
// that is up stays for the fans who want it, with no starter kept.
export async function eraseIdeasOwner(db, ownerId) {
  await db.query("DELETE FROM workshop_votes WHERE owner_id=$1", [ownerId]);
  await db.query("DELETE FROM workshop_votes WHERE idea_id IN (SELECT id FROM workshop_ideas WHERE owner_id=$1 AND status <> 'live')", [ownerId]);
  await db.query("DELETE FROM workshop_ideas WHERE owner_id=$1 AND status <> 'live'", [ownerId]);
  await db.query("UPDATE workshop_ideas SET owner_id=NULL, ip_key=NULL, fp_key=NULL WHERE owner_id=$1", [ownerId]);
}
// A guest's votes and ideas follow them into an account; two votes stay one.
export async function moveIdeasOwner(db, toOwner, fromOwner) {
  await db.query("UPDATE workshop_ideas SET owner_id=$1 WHERE owner_id=$2", [toOwner, fromOwner]);
  await db.query(
    `INSERT INTO workshop_votes(idea_id,owner_id,created_at)
     SELECT idea_id, $1::varchar, created_at FROM workshop_votes WHERE owner_id=$2 ON CONFLICT DO NOTHING`, [toOwner, fromOwner]);
  await db.query("DELETE FROM workshop_votes WHERE owner_id=$1", [fromOwner]);
}
