# Player availability (injury) data for the football model: who provides it, and what their terms allow

2026-12-09. Owner's question: can a third-party site supply injury data so that Matchday is not the one taking on the liability? Owner's clarification: injuries would never be published. They would only feed the model.

## Why this matters

The 2026 season review and the 2023-26 follow-up (`2026-12-08-cfb-2026-season-review.md` and `2026-12-09-cfb-weakness-followup.md`) found the model trails the market most in September and on the large disagreements. The missing input is roster and availability news, and the clearest single piece is the quarterback. A missing established starter is worth about 5 points (`2026-10-18-quarterback-changes.md`).

## Where the data really comes from

Every complete college football availability list traces back to the same official source. These are the conference reports, run by one vendor, **HD Intelligence (HDI)**, which also runs the NCAA's basketball tournament reports.

| Report | Platform | 2026 archive (player-game rows) | Earlier seasons |
|---|---|---|---|
| Big Ten | HDI viewer embedded on bigten.org | 1,851 | 2025, game-day status only (2,042 rows) |
| SEC | HDI | 1,142 | not checked |
| ACC | HDI | 1,998 | not checked |
| Big 12 | HDI | 1,211 | not checked |
| CFP (playoff games only) | HDI viewer embedded on collegefootballplayoff.com | reports start 3 days before each playoff game | 2025-26 archive |

- **What each row holds:** team, date, opponent, jersey number, player, and status (initial report, update 1, update 2, game day).
- **What's missing:** there is no position column, so a quarterback has to be matched through a roster.
- **Which games are covered:** conference games only, plus CFP games. There are no reports for non-conference games, Group of Five conferences outside HDI, or bowls outside the CFP.

Third-party injury pages (Covers, Action Network, College Football Network, TheRX, CBS weekly articles) restate these reports along with beat reporting. They are a copy of the same facts, not an independent source.

## Does a third party remove the liability? No.

The restriction is on **collecting** the data, not only on publishing it. So keeping injuries off the site does not resolve it. Terms were read live today (TheRX was read by a fetch helper) and on 2026-11-23 (`docs/PROVIDER_COMPLIANCE.md`):

| Source | What the terms say | Fit |
|---|---|---|
| SEC report (Disney Terms of Use) | No access, copying or extracting by "robot, spider, script, or other automated means", including data mining | Automated collection barred |
| Big Ten report (bigten.org terms) | Personal, non-commercial use only; no use of "any information" for commercial or public purposes without written approval | Barred for a public forecast |
| ACC, Big 12, CFP pages (SIDEARM terms) | Personal, non-commercial use; storing content for other than personal use prohibited. No scraping clause, and availability facts aren't named as "content" | Unclear |
| HD Intelligence (the vendor) | No terms of use and no robots.txt published. Conference terms govern their own reports; calling the vendor directly is no way around them | Not a separate permission |
| Covers.com | "Non-commercial entertainment"; no republishing or "otherwise use" of any content; deep linking prohibited. Its list also has not updated since about Oct 21 | Ruled out (terms and stale) |
| TheRX | Personal and informational use; no "systematically extract substantial" content. robots.txt blocks AI crawlers and marks content reference-only | Ruled out |
| Action Network, College Football Network | Refused automated reads (HTTP 403); terms not readable that way | Not verifiable; aggregator terms are usually stricter |
| API-Sports American Football (free 100 calls/day) | Behind a Cloudflare bot check; NCAA injury coverage, free-plan seasons and terms could not be confirmed | Unverified |
| SportsDataIO, Sportradar, OpticOdds | Licensed injury feeds | Paid, ruled out ($0 budget) |
| BallDontLie NCAAF, CFBD, ESPN | BallDontLie and CFBD list no college injury endpoint; ESPN's feed holds about 3 teams, and Disney's terms bar ML use | No usable data |

Going through an aggregator moves the problem rather than removing it. The aggregator's own terms apply on top, usually more strictly, and the facts still originate in the conference reports.

## The owner's standing decision

On 2026-11-23 the owner ruled on exactly this question, whether these facts could feed the QB-injury shadow: **"we can't use them."** The compliance record says the reports "must not be collected, stored, displayed or used as a forecast or shadow input unless a conference grants written permission". `qb_availability.py` was removed in Build 1123D, and TRDLab's `scripts/qb_report_collector.py` task was disabled.

The 12-09 clarification ("we are not publishing injuries, the model only needs to know") does not change the terms above. The SEC clause bars automated collection whatever the use, and the Big Ten clause covers any use for a public purpose.

## Options, cheapest risk first

1. **Ask for written permission (free).**
   - **Who:** the four Power Four conferences, the CFP, and HD Intelligence.
   - **What:** permission to read the public availability report automatically, once or twice a day, as a private forecasting input, with nothing republished.
   - **Why it's clean:** the reports exist so the public has the same information. A free, non-commercial research site asking for model-input-only use is a modest request, and one written yes per conference ends the question.
   - **Where to start:** ACC and Big 12 (unclear terms) and the CFP (the playoff is next).
2. **Keep using the owned signal.**
   - The engine's `qb_change` flag, from who actually played quarterback last game (licensed CFBD data), already captures a change once it has happened.
   - It misses the first game of an absence. That is the gap the reports would close.
3. **Not recommended:** any scraper, whether on the official viewer, the vendor endpoint, or an aggregator. Scraping is the activity the SEC and Big Ten terms name, and it is what the owner already ruled out.

## If permission arrives: what to test first

Under the owner's rule nothing goes into the model on faith.

1. Pull 2025-26 conference-game QB statuses (game-day status from the archive, with QBs matched by roster jersey).
2. Replay the locked forecasts with and without a starter-out term.
3. Score on the replay set's disagreement games against the closing line, with game-date block bootstrap CIs, as in `2026-12-09-cfb-weakness-followup.md`.
4. Apply only if the out-of-sample CI excludes 0; otherwise seal a shadow.

## Sources

- Official viewers (read in a browser, 2026-12-09): bigten.org/sports/2026/9/10/FB_Availability_Reports.aspx; collegefootballplayoff.com/sports/2025/11/12/reports.aspx; app.hdintelligence.com archive views for B10, SEC, ACC and B12.
- HD Intelligence about page (hdintelligence.com/about). NCAA 2025-10-30 release naming HDI the tournament availability provider.
- Terms: covers.com/terms; sidearmsports.com/terms-of-service; therx.com/terms-of-use; SEC/Disney and Big Ten as recorded in docs/PROVIDER_COMPLIANCE.md (2026-11-23).

## Update 2026-12-10: wider search

The owner asked to keep looking. Every source below was read live in a browser.

| Source | What it offers | Why it doesn't work |
|---|---|---|
| RotoWire college football RSS | Live player news, e.g. today "Weigman (shoulder) hoping to play in the Alamo Bowl". The RSS page says feeds are "for blogs and personal websites" | Terms (effective 2026-09-19) ban access "by any automated means" and using its content to "generate, derive, or compile statistics, projections, rankings, or analysis" outside personal use. Free text, only the latest 5 items |
| RotoBaller player news | XML/JSON partner feed | Licensed product (paid); site terms bar redistribution |
| hv-injury-feed (GitHub) | Free JSON feed of key college injuries | No license; built by scraping RotoWire, RotoBaller, ESPN and Covers, so it inherits their terms |
| SportsDataIO Discovery Lab | College injuries feed | In the $499 season pass; the free tier is last season only, for personal use |
| API-Sports (NFL & NCAA) | Injuries endpoint, free 100 calls/day | Docs behind a bot check. Its injuries endpoint keeps no history. API-Sports' free soccer plan (see this repo's compliance notes) reached only older seasons, so the free plan very likely gets no current injuries |
| BallDontLie NCAAF | Games, stats, odds, props | No injuries endpoint |
| Highlightly | NFL/NCAA highlight clips | "Injuries" means video clips, not availability |
| CollegeFootballData | Rosters, player usage, transfer portal | No injury or availability family (data-availability page, verified 2026-09-03) |
| TeamRankings injury pages | Per-matchup injuries | No storing or exploiting content without written consent |
| FOX Sports player news | Player news | Bars scraping and use of its content to train any "machine learning model" |

**Conclusion unchanged:** no free third party supplies availability data under terms that allow automated use for a public forecast. Every option is an official report (needs written permission), a paid licence, or an aggregator whose terms are stricter than the source's.

### One owned signal worth testing now: the transfer portal for bowls

CFBD, which Matchday already uses under its free licence, publishes the transfer portal from 2021 on, with entry dates. Before a bowl, the biggest availability question is opt-outs, and a starter who has entered the portal almost never plays the bowl.

- **What to test:** "the team's main QB (by CFBD player usage) entered the portal before the bowl" as a term for bowl games.
- **How:** backtest on the 2021-25 bowls, out of sample, against the closing line, under the same rule as every other model change.
- **Cost:** about ten CFBD calls (one portal call per season plus the player-usage pulls).
- **What it adds:** it needs no new provider. It covers the portal half of the opt-out problem; NFL Draft declarations are not in CFBD.

### Manual entry (owner's call)

A person reading public news and typing a handful of QB statuses into the engine is not automated collection, which is the conduct the SEC and RotoWire terms name. It is what the October QB-injury experiment did by hand (`C:\TRDLabData\qb-injury-experiment\source-research.jsonl`).

The 11-23 ruling names the conference reports specifically, so the source of each fact matters. A coach's press conference or a player's own announcement is general news; the conference report is not. Whether to allow this is the owner's risk decision, not a research finding.

Sources added: rotowire.com/rss and rotowire.com/termsandconditions.php; rotoballer.com/terms-of-use; github.com/stefanodixon-ux/hv-injury-feed; discoverylab.sportsdata.io/personal-use-apis/ncaa-football; ncaaf.balldontlie.io; highlightly.net; api.collegefootballdata.com/data-availability.md; teamrankings.com/terms-of-service; foxsports.com/terms-of-use.

**Update 2026-12-10:** the backtest has run (`2026-12-10-bowl-qb-availability.md`). The portal proxy is obsolete: the January window puts formal entry after the bowls. Knowing the bowl QB is worth about 8.4 points per missing starter, but only December news can supply it.
