# Live scores and live box scores: how to do it for $0 (2026-12-05)

**Built the same night as Build 1205N** (live score, period and clock on Games cards and the match
window): `live_ids.py` (build-time id linking, hooked into `fetch_data.build`), `api/live.js` (the cached
relay), and the poller in `app-1-core.js`. Live team box scores (phase 2 below) followed as Build 1205P: the match window leads with a box-score line
(one row per team) on wide screens and the head-to-head tape on phones. Build 1205Q added player lines
(a team switch; basketball starters first, football passing/rushing/receiving by yards) and box scores for finished
games: `live_ids.py season` reads each past scoreboard once and caches only NCAA.com ids in the gitignored
`ncaa_ids_cache.json`. First run: basketball 1,900 of 1,918 finals linked from 35 boards, football 895 of 898 from
17 weekly boards, about 39 s. Checked by score: all 895 football links agree; 1,892 basketball links agree and 8
differ by 1-2 points (NCAA.com's later stat corrections on the right games). Unlinked finals open without a box.
Linking tested on the real 2026-12-05 slate: 114/114 basketball and 4/4 football fixtures near kickoff linked,
21 of them through the one-certain-side rule (acronyms like UMES, FIU, UTRGV), each checked by hand.

**Answer: yes, for both sports, at no cost and no quota.** The free NCAA.com relay the site already reads
for final scores (ncaa-api, `https://ncaa-api.henrygd.me`) carries live state, period, clock and score for
every game, and a full live box score (team totals and player lines) mid-game. What stops the site showing
it today is not data: the site is a static GitHub Pages build that refreshes at most hourly, so a live score
would be stale. That is why match windows say "Score shown after final" (decided 2026-07-27,
commit 4638b9d). That was a staleness rule, not a compliance rule.

The fix is a small cached relay on the Vercel project the site already uses for the leaderboard
(`matchday-lake-omega.vercel.app`), polled by the browser only while a game on screen is live.

## Verified live tonight (Sat 2026-12-05, ~00:45 UTC Dec 6)

| Check | Result |
|---|---|
| `/scoreboard/basketball-men/d1` | 121 games: 87 final, **17 live**, 17 pre. Live rows carry `gameState: "live"`, `currentPeriod: "2nd"`, `contestClock: "01:29"`, both scores. |
| `/scoreboard/football/fbs` | 10 games incl. Texas @ Georgia **live**, `4TH`, `01:08`, 17-34. |
| `/game/6650000/boxscore` (Kennesaw St @ Austin Peay, in progress) | `status: "I"`, period `2ND HALF`, clock; per team `teamStats` (FGM/FGA, 3PM/3PA, FTM/FTA, ORB, REB, AST, TO, PF, STL, BLK, PTS) and every player's line. |
| `/game/6679618/boxscore` (Texas @ Georgia, in progress) | team totals: first downs, 3rd/4th down, plays, yards, passing, rushing, penalties, defense, returns; player lines. |
| `/game/6679618/scoring-summary`, `/play-by-play`, `/team-stats` | all 200 during the game. |
| Caching | `Cache-Control: public, max-age=60`; served from BunnyCDN (`CDN-Cache: HIT`). So the relay itself is ≤ ~60 s behind NCAA.com. |
| CORS | **none** (no `Access-Control-Allow-Origin`, OPTIONS 404). A browser on matchdayterminal.com cannot call it directly. A server-side relay is required. |
| Limits | README: public instance "limited to 3 requests per second per IP"; "Host your own if you need it to be reliable long term." MIT licensed, Docker image `henrygd/ncaa-api`, last pushed 2026-10-06. |

Raw responses stayed in the session scratchpad, not the repo.

## Recommended design

1. **Hourly build stamps the NCAA.com game id on each fixture.** `next_sources.scoreboard()` already reads
   these boards and maps NCAA.com names to ours for final scores. Add `ncaa_id` to today's and tomorrow's
   fixtures in `data_ncaam.json` / `data_ncaaf.json`, so the browser never has to match team names.
   Unmatched games simply get no live score (same as now).
2. **`api/live.js` on the existing Vercel project.** `GET /api/live?sport=ncaam|ncaaf` fetches the
   ncaa-api scoreboard once and returns only `{ncaa_id: {state, period, clock, home, away}}` for live and
   just-finished games, with `Cache-Control: s-maxage=30, stale-while-revalidate=30`. Vercel's edge cache
   then answers every visitor, so the upstream sees about 2 calls a minute per sport however many people
   are watching, far under 3/s. Allow only the two sports (fixed upstream paths, no user-supplied URL, so it
   cannot be used as an open proxy).
3. **Browser polls only when it matters.** Every 30 s, only while at least one fixture on screen is past
   kickoff and not final, and only while the tab is visible (`document.visibilityState`). It stops when the
   last game goes final. The cards show score + period/clock with the existing LIVE styling; the hourly
   build still decides finals and grading (the live feed never grades a pick).
4. **Live box score (phase 2): team totals in the match window.** `api/live.js?game=<ncaa_id>` relays
   `/game/{id}/boxscore` trimmed to the two `teamStats` blocks, `s-maxage=30`, fetched only while that
   window is open. Player lines are available too but are a larger step (see compliance).

Visitor cost on the Vercel free (Hobby) plan: one open page polling every 30 s for a 2.5 h game is ~300
requests. Edge-cache hits still count as edge requests; Hobby's allowance is around 1M a month (from memory,
not re-checked today), so roughly 3,000 such game-sessions a month before it matters. Pausing on hidden
tabs keeps real use well below that.

## Reliability and the fallback

- The hosted relay is one person's free demo and could go away. The fallback costs nothing: the code is MIT,
  and its scoreboard/boxscore logic can run inside our own Vercel function against NCAA.com directly, or the
  Docker image can be self-hosted. Build the Vercel function so the upstream base URL is one constant.
- If the relay is down, the site behaves exactly as today ("Score shown after final"). Nothing else depends
  on live data.

## Sources ruled out

| Source | Why not |
|---|---|
| ESPN scoreboard | Disney terms bar automated access; the engine and site left ESPN on 2026-12-03. |
| CFBD `/scoreboard`, CBBD games | Live-capable, but every call comes out of the shared 1,000/month pool that already runs at ~700/month. Polling would drain it in a day. |
| The Odds API `/scores` | Costs credits from the free odds allowance the market benchmark depends on. |
| Highlightly | Free 100 calls/day per sport; terms allow showing live scores on our pages, but the owner dropped it today (2026-12-05) and the budget would ration refreshes to ~every 28 min on busy basketball days. NCAA.com via ncaa-api has no quota at all. Keep it only as a second fallback. |
| Paid feeds (SportsDataIO, Sportradar, BallDontLie college tiers) | Zero budget. |

## Compliance

- Live score, period and clock are the same public facts already shown for finals from this relay
  (two teams, score, status), plus the game clock. Owner rule (2026-12-02): third-party sources that scrape
  are allowed, the liability is theirs.
- Team box totals are already in the published box file for the few finals CBBD lacked
  (`fill_from_ncaa`), so showing them live in a match window is the same footing.
- Player lines would be a new display (names + stats per player); record it in `docs/PROVIDER_COMPLIANCE.md`
  before shipping that piece. Never store live payloads in tracked files; the relay returns page-sized data only.
- No win probability or anything that is not ours is shown; Matchday's own pregame pick stays as is (the
  existing "live model" never updates in-game).

## Open

- Whether NCAA.com's clock is ever badly behind on smaller games (watch a few on a basketball night).
- Vercel Hobby exact limits: confirm in the project's Usage page after a busy Saturday.
