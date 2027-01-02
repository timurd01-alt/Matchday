# Do the CFBD Tier 2 metrics improve the picks? (2026-12-21)

The owner moved the CFBD/CBBD plan to Tier 2: 30,000 calls a month, one pool for
both sports (read from `/info` on 2026-12-21). It adds opponent-adjusted season
metrics (`/wepa/team/season`), weather (`/games/weather`), the live scoreboard and
football live play-by-play.

**Result: nothing passed, so no pick changed.** Script:
`MatchdayEngine/docs/research/2026-12-21-tier2-metrics.py`. The six tests were fixed before
any result was seen; each term was fitted on earlier seasons and scored on the next
(2023-26), with 95% intervals from resampling whole weeks. Negative = better.

| Test | Games | Change (95%) |
|---|---|---|
| Wind shrinks the margin | 3,138 | Brier -0.0001 (-0.0009 to +0.0007) |
| Rain or snow shrinks the margin | 3,138 | Brier +0.0000 (-0.0001 to +0.0001) |
| Last season's adjusted EPA, weeks 1-5 | 808 | Brier +0.0012 (-0.0015 to +0.0036) |
| Last season's adjusted success rate, weeks 1-5 | 808 | Brier +0.0016 (-0.0003 to +0.0032) |
| Weather on a scoring-average total | 4,678 | error +0.015 pts (-0.020 to +0.053) |
| Weather on the closing total | 4,551 | error +0.016 pts (-0.004 to +0.037) |

## Lead: wind and total points
The fitted wind effect was negative in every season: about -4 to -5 points per 10 mph
above 10 mph against a scoring-average total, and -1.6 to -2.8 against the closing
total. In games with 15+ mph wind the total's error fell 0.35 points (-0.79 to +0.05,
n=299), just short of significant. Heat was noise and hurt the bundle. A wind-only
term is chosen after seeing this, so it needs a pre-registered test on new games.

## Limits
- The weather is what was observed; a real pregame forecast would be a little worse.
- The total tested is a plain scoring average, not the engine's own total.
- `/wepa` has season totals only. Using them on earlier games of the same season
  would leak later results, so only last season's values were tested. The engine
  already computes its own opponent-adjusted EPA.
- CBBD `/ratings/adjusted` is another power rating, so it is not an input here.
- Basketball was not tested: the plan adds no new pregame input for it.
