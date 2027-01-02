# Highlightly: what it provides and the daily quota budget (2026-12-05)

**Outcome (2026-12-05): not used.** The owner wanted Highlightly box scores in the public game archive.
Its terms bar that (see the compliance section below), so the owner dropped it and the `HIGHLIGHTLY_KEY` was
deleted from `config_keys.py`. It was never wired into code, `deploy.yml` or `PROVIDER_SPECS`.
The findings below are kept as the record.

## Sources

- Docs: https://highlightly.net/nfl-api/documentation/ , https://highlightly.net/basketball-api/documentation/
  (auth, pagination, matches pages), product/pricing pages https://highlightly.net/nfl-api/ ,
  https://highlightly.net/basketball-api/ , terms https://highlightly.net/terms/ (updated 2026-11-03).
- 7 live calls made today (4 basketball, 3 football) to verify headers and payloads.
  Raw responses were kept in the session scratchpad only, not in the repo.
- Schedule volume: `archive/games/ncaam/2025-26.csv`, `ncaam/2026-27.csv`, `ncaaf/2026-27.csv`
  read from `origin/main`.

## Verified live (not just from docs)

| Fact | Evidence |
|---|---|
| Auth header `x-rapidapi-key` only (direct hosts, no `x-rapidapi-host`) | all calls 200 |
| Quota headers `x-ratelimit-requests-limit: 100`, `x-ratelimit-requests-remaining` | every response |
| **Separate 100/day quota per sport host** | first call on each host read 99 remaining; they then counted down independently |
| No reset header | absent; terms §4.2 say midnight UTC (**not yet observed**) |
| Envelope `{data, pagination{totalCount,offset,limit}, plan{tier,message}}`; plan `BASIC`, "All data available with current plan." | list endpoints |
| NCAAM = basketball `leagueId=99500` ("NCAA"); women's is 360757, NIT 12698, CBI 13549 | `/leagues?countryCode=US` |
| CFB = football `league=NCAA` (it also returned FCS playoff games, e.g. Tarleton St v Montana) | `/matches?date=2026-12-05` (29 games) |
| NCAAM coverage matches ours: 2026-12-04 ET, Highlightly 21 games = our archive 21 | `/matches?...&timezone=America/New_York` |
| Saturday slate 2026-12-05: 107 NCAAM games, so 2 pages at the 100/page cap | `totalCount` |

## What each sport gives us

**Basketball `/statistics/{matchId}`: team box per side.** It has FGM/FGA, 3PM/3PA, FTM/FTA, ORB, DRB, AST,
STL, BLK, TO, PF, plus paint, fast-break and second-chance points. That is everything possessions need
(`FGA - ORB + TO + 0.475*FTA`), so it fills the empty `archive/box/` that AGENTS.md names as the open task.
There are no player stats and no play-by-play for basketball.

**Basketball `/matches`**: the live slate for a whole date in one call (≤100 games). It carries state
("First quarter", "Finished"…), the clock and quarter scores, so **live scores for every game cost
1–2 calls per refresh**, not 1 per game.

**Football `/matches/{id}`**: venue, weather, injuries, every drive with play text, **team stats**
(`matchStatistics`: passes, first downs, 4th-down, penalties, …) and Highlightly's own live win
probabilities. `/box-score/{id}` is player-level (passing/rushing/receiving per player).
Also `/lineups`, `/standings`, `/players/{id}/statistics`.

**Not available on free:** odds (and geo-restriction checks). Highlights may be restricted.

## Budget math

Constraints: 100 calls per UTC day **per sport**, minus a reserve of 10, leaves **90 usable calls a day for
basketball and 90 for football**. Each page is a call (matches max 100/page). A finished box score never
changes, so it costs exactly 1 call per game, once.

Daily equation (per sport): `refreshes × pages + box_scores ≤ 90`

**The quota day runs midnight UTC to midnight UTC, which is 7 pm to 7 pm ET.** The reset lands in the middle of the
evening basketball slate, so a scheduler must count by UTC day, not ET day.

### Basketball (NCAAM), simulated on real tip times

| Policy | Live refreshes/day | Box latency | Worst backlog |
|---|---|---|---|
| Box only + 1 slate sweep/day | 1 | 92% same UTC day, 100% ≤1 day | 64 games |
| Fixed hourly slate refresh | ~25 | 63% same day, 91% ≤1 day, worst 3 days | 129 |
| Fixed every 30 min | ~49 | **backlog grows to 1,272; boxes up to 28 days late** | fails |
| Every 15–20 min | 73–97 | backlog never clears | fails |

Average: **42 box scores per game day in 2025-26** (52 so far in 2026-27). Peaks: 169–182 on opening night,
~150 on big Saturdays.

**Adaptive policy (recommended):** pay for the day's box scores first, then spread the remaining calls across
the live window (first tip to last tip + 2.5 h):
- 2025-26 season: live refresh every **28 min at the median**, 6 min on light days, 52 min at p90.
- 14 days a season have more games than the budget can box. Those boxes spill into the next (quiet) day.
- **Live per-game box scores** (refreshing `/statistics` during play) cost 1 call per game per refresh. That
  only works for one featured game: e.g. every 5 min for ~2 h ≈ 24 calls.
- A historical box backfill of last season (~6,300 games) does not fit: at ~40 spare calls on quiet days it
  would take months. Collect forward only.

### Football (CFB)

- Rest of season: ~45 bowl + CFP games, at most ~8 a day. That is 8 boxes plus ~80 refreshes, so a live
  refresh **every 2–5 min** on bowl days. Plenty.
- Next fall: Saturdays have ~70–80 FBS games, which split across two UTC days. Adaptive sim of the 2026 season:
  median refresh every **5 min**, p90 35 min, and boxes never exceeded the budget. Simpler alternative: Saturday
  all refreshes, Sunday all boxes.

## Rules that apply when we build it

- **Own ratings only:** never use Highlightly's `predictions` / live win probabilities as a model input
  or show them as ours.
- **Terms §6.1/§6.2, compliance review done 2026-12-05** (`docs/PROVIDER_COMPLIANCE.md`): storing
  privately and displaying on our pages is allowed. Supplying the data "raw or transformed" through a file
  export, download or dataset is not, and **the repo is PUBLIC**. So Highlightly box rows go to private
  storage (Matchday Terminal Engine's database or a gitignored path), **never `archive/box/` in git**. Downloads and CSVs
  carry no Highlightly per-game fields, and page payloads stay sized to what a page shows.
- One account and one key only: a second free account to double the quota counts as circumventing limits (§7).
- Keep raw payloads out of GitHub Actions logs (public on this repo).
- The free plan can be withdrawn without notice (§4.1, §12), so it is never the only grading source.
- **Terms §7** bars using the data to "operate, facilitate, or support" gambling. Matchday is a forecasting
  site with no betting framing, but record this in the compliance review.
- Logos: Highlightly says it does not own them (§6.3–6.4). Keep our own logo sources.
- No attribution requirement was found.
- Quota wiring: add **two** `PROVIDER_SPECS` entries (`highlightly_basketball`, `highlightly_football`) with
  `remaining_header: x-ratelimit-requests-remaining`, `limit_header: x-ratelimit-requests-limit`,
  `window: calendar_day`, `reserve: 10`. Pass `url=` so per-endpoint spend is recorded. `deploy.yml` needs
  `HIGHLIGHTLY_KEY` added as a repository secret and a line in the `config_keys.py` heredoc.

## Open / unverified

- Reset time: confirm by reading `remaining` just before and after 00:00 UTC.
- Whether a 429 is returned at zero (the docs only say requests "fail").
- Whether box stats appear on a basketball game while it is in progress (only a finished game was probed).
- How far back basketball box stats go (league seasons listed: 2022, 2024, 2025).
