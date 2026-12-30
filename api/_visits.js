// The visitor count (Build 1229R): one row a day with two totals, and nothing
// about anyone. The browser says only whether it has been here before; no
// device ID, session, page, address or browser name is stored with a visit.
import { consumeLimit, FREE_AWAKE_HOURS, isTrustedOrigin, opaqueKey, requestIp, usageReport } from "./_accounts.js";

// The day turns over in US Eastern time, like the schedule.
const dayOf = now => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
const NOT_A_PERSON = /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|curl|python/i;
// A visit wakes a sleeping database. Past this much of the month's free hours
// the count stops, so it can never cost anyone a pick or a profile.
export const PAUSE_AT_HOURS = FREE_AWAKE_HOURS * 0.75;
let pausedUntil = 0;

// Decided before the database is opened, so a bot or a paused count wakes nothing.
export function countable(req, now = Date.now()) {
  const agent = String(req.headers["user-agent"] || "");
  return now >= pausedUntil && isTrustedOrigin(String(req.headers.origin || "")) && !!agent && !NOT_A_PERSON.test(agent);
}

export async function countVisit(db, req, now = Date.now()) {
  if (!await consumeLimit(db, `ip:${opaqueKey(requestIp(req))}:visit`, 86400000, 1000)) return;
  if ((await usageReport(db, now)).awakeHours >= PAUSE_AT_HOURS) { pausedUntil = now + 6 * 3600000; return; }
  const back = req.body?.back === true;
  await db.query(
    `INSERT INTO site_visits(day, first_time, came_back) VALUES($1, $2, $3)
     ON CONFLICT(day) DO UPDATE SET first_time = site_visits.first_time + EXCLUDED.first_time,
                                    came_back = site_visits.came_back + EXCLUDED.came_back`,
    [dayOf(now), back ? 0 : 1, back ? 1 : 0]
  );
}

// The last 30 days, oldest first, quiet days included as zeros.
export async function visitReport(db, now = Date.now()) {
  const noon = Date.parse(`${dayOf(now)}T12:00:00Z`);
  const days = Array.from({ length: 30 }, (_, i) => new Date(noon - (29 - i) * 86400000).toISOString().slice(0, 10));
  const rows = (await db.query("SELECT day, first_time, came_back FROM site_visits WHERE day >= $1", [days[0]])).rows;
  const since = (await db.query("SELECT MIN(day) AS day FROM site_visits")).rows[0]?.day || null;
  const found = new Map(rows.map(row => [row.day, row]));
  return {
    since, paused: (await usageReport(db, now)).awakeHours >= PAUSE_AT_HOURS,
    days: days.map(day => ({ day, firstTime: Number(found.get(day)?.first_time || 0), cameBack: Number(found.get(day)?.came_back || 0) })),
  };
}
