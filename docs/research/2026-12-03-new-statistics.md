# New statistics: which ones hold up (2026-12-03)

**Status:** research only, nothing on the site changed.
**Question:** which statistics could the site add that it does not show yet, and which of them carry real signal rather than noise?

## Sources
| Source | What it gave |
|---|---|
| `archive/games/ncaam/2025-26.csv` | 5,752 games between 365 Division I teams, a full season |
| Live `/college-football/data/record.csv` and `/college-basketball/data/record.csv` | 792 football and 1,607 basketball graded picks with the locked win chance (the swapped-duplicate copies dropped by date and teams) |
| Live `ratings.csv` for both sports, 2026-11-30 / 2026-12-01 editions | Rating and conference for every team |
| `roster_talent.json` | The derived football talent tier per FBS team (2025 composite), already shown on roster cards |
| `app-*.js` on `origin/main` @ `2dfab14` | What the site already shows |

## What the site already covers
Strength of schedule, strength of record (bracketology), quadrants, tempo and four factors with ranks, upsets lists, the heat index, the contender zone, head-to-head, streaks, calibration and the market split. No statistic below appears anywhere in the app today (checked by text search of the bundles).

## Tests and results

Method for the basketball season tests: a margin rating (least squares with a fitted home edge, 2.68 points) on 2025-26. A game is neutral when it is not at the home team's usual venue (12.9% of games). The residual SD is 10.5 points. Each candidate team trait is measured on two halves of the season, or on alternate games. A trait that is real shows up in both halves; noise does not.

| Candidate | Reliability across halves | Verdict |
|---|---|---|
| Close-game record (games within 5, wins over .500) | r = 0.03, 358 teams | Noise. A good close-game record does not repeat. |
| Consistency (spread of a team's results around its rating) | r = 0.08 halves, 0.12 alternate games | Mostly noise. Don't publish "most consistent teams". |
| Team-specific home court (home residual minus road residual) | r = 0.075, 273 teams | Noise. "Toughest place to play" rankings would be invented. |
| Rest days (0–1 vs 2+ days) | Largest effect +0.85 ± 0.63 pts | No measurable effect. |

Weekly upset counts against the forecasts (locked chances):

- Football: 14 weeks. Every week is within ±1.12 standard errors of what the forecasts expected, and the spread of weekly z-scores is 0.60.
- Basketball: 6 weeks, spread 0.72. Favourites fell short in 5 of 6 weeks, the worst being z = −1.49 in the week of Nov 17. This is the known early-season calibration gap, not a weekly signal.

"Record against the forecasts" (wins minus the sum of locked pregame chances):

| Football | | Basketball | |
|---|---|---|---|
| Buffalo 8-2 vs 4.3 expected | +3.7 | Pittsburgh 9-0 vs 5.5 | +3.5 |
| UCLA 10-2 vs 6.7 | +3.3 | Air Force 7-3 vs 3.6 | +3.4 |
| Texas A&M 4-8 vs 7.1 | −3.1 | Brown 3-7 vs 6.2 | −3.2 |

This mixes two things: teams the forecasts misread early, and luck. The close-game test above is what separates them.

Conference strength (mean rating):

- Football: SEC +28.4, Big Ten +24.9, Big 12 +23.5, ACC +20.6.
- Basketball: SEC +22.1, Big Ten +21.1, Big 12 +20.3, ACC +19.4, Big East +18.2. The SWAC is last at −18.3.

Football talent tier against rating:

- Mean rating by tier: Elite +31.6, Strong +23.3, Average +14.7, Below average +0.1, Weak −0.1.
- Biggest outliers: Wake Forest (Average tier, +38.2), James Madison (Weak tier, +19.1), Michigan (Elite tier, +20.3, the lowest of the Elite group).

## Conclusions
Worth building, in order:
1. **Conference strength.** Nothing like it exists. It is the main argument in both the CFP debate and basketball's conference season. All data is on hand.
2. **Record against the forecasts**, shown with the close-game record and the finding that close-game records don't repeat. Only Matchday can show this, because it needs forecasts that were locked in public.
3. **Talent against results** (football). It uses only the tier labels already shown, which is allowed under the 2026-09-27 compliance entry.
4. **Weekly upset count against expectation**, as one line in the Last week recap. It answers "was it a crazy week?" honestly; so far the answer is always "no".

Not worth building as team rankings: consistency, home-court strength and rest. All three are noise. Their findings could become one Learn lesson ("three things that don't repeat").

## Caveats
- The basketball reliability tests use last season's in-sample margin ratings, not TRDLab's ratings.
- The neutral-site detection is a heuristic.
- The football talent tiers come from the 2025 composite.

## Reproduce
`docs/research/2026-12-03-new-statistics/` holds the three scripts:

- `probe.py <repo>` runs the season tests.
- `probe2.py <repo>` runs the weekly upset, talent and conference tests. It needs both sports' `record.csv` and `ratings.csv` from the live `/data/` pages in the working directory.
- `probe3.py` computes the record against the forecasts.
