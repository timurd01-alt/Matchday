// The bell's "You" group (Build 1227F): a fan's own Pick 'Em week, replies to
// their takes and new badges. Reads only the asking fan's rows, and never says
// who replied: that is on the topic itself.
import { orderBadges } from "./_profiles.js";
import { maskSwears } from "./_names.js";

const DAY = 86400000;
export const ALERT_DAYS = 14;
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" });

// The Monday that starts a kickoff's week, on the site's Central calendar.
export function weekOf(ms) {
  const day = new Date(`${dayFormat.format(new Date(Number(ms)))}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  return day.toISOString().slice(0, 10);
}

// The newest finished week. One still waiting on a final is held back for two
// days, so a postponed game cannot hold it forever.
export function pickWeek(rows, now = Date.now()) {
  const current = weekOf(now), settled = weekOf(now - 2 * DAY), weeks = new Map();
  for (const row of rows) {
    const key = weekOf(row.kickoff);
    if (key >= current) continue;
    const week = weeks.get(key) || { week: key, graded: 0, hits: 0, open: 0, at: 0 };
    if (row.result) {
      week.graded += 1;
      if (row.result === row.pick) week.hits += 1;
      week.at = Math.max(week.at, Number(row.graded_at) || 0);
    } else week.open += 1;
    weeks.set(key, week);
  }
  const newest = [...weeks.values()].sort((a, b) => b.week.localeCompare(a.week))
    .find(week => week.graded && (!week.open || week.week < settled));
  if (!newest) return null;
  const { open, ...shown } = newest;
  return shown;
}

export async function alertsFor(db, ownerId, now = Date.now()) {
  const since = now - ALERT_DAYS * DAY;
  const picks = (await db.query(
    `SELECT kickoff, pick, result, graded_at FROM verified_picks
      WHERE device_id=$1 AND kickoff >= $2 AND kickoff < $3 AND comp IN ('ncaaf','ncaam') LIMIT 1000`,
    [ownerId, since, now]
  )).rows;
  const replies = (await db.query(
    `SELECT mine.id AS take_id, mine.topic_id, mine.body, COUNT(*)::int AS n, MAX(r.created_at) AS latest
       FROM debate_takes r
       JOIN debate_takes mine ON mine.id = r.parent_id
       JOIN debate_topics t ON t.id = mine.topic_id
      WHERE mine.owner_id=$1 AND r.owner_id<>$1 AND r.created_at >= $2
        AND r.status='live' AND mine.status='live' AND t.status='live'
      GROUP BY mine.id, mine.topic_id, mine.body ORDER BY latest DESC LIMIT 5`,
    [ownerId, since]
  )).rows;
  const badges = (await db.query(
    `SELECT b.badge, b.earned_at FROM profile_badges b JOIN profiles p ON p.public_id = b.public_id
      WHERE p.owner_id=$1 AND b.earned_at >= $2 ORDER BY b.earned_at DESC LIMIT 12`,
    [ownerId, since]
  )).rows;
  // Everyone gets Welcome for joining, so it is not news.
  const earned = orderBadges(badges, null).badges.filter(id => id !== "welcome");
  const text = body => { const s = maskSwears(String(body || "").replace(/\s+/g, " ").trim()); return s.length > 80 ? `${s.slice(0, 79).trim()}…` : s; };
  return {
    picks: pickWeek(picks, now),
    replies: replies.map(r => ({ topicId: r.topic_id, takeId: r.take_id, n: r.n, at: Number(r.latest), text: text(r.body) })),
    badges: earned.map(id => ({ id, at: Math.max(...badges.filter(b => orderBadges([b], null).badges[0] === id).map(b => Number(b.earned_at))) })),
  };
}
