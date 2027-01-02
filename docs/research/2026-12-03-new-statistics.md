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

## What the site already covers (corrected after reading every tab)
The first draft of this note said none of the ideas below were on the site.
That was based on searching the code for keywords, and it was wrong. On
2026-12-03 every tab was read live in both sports.

| Idea | Already on the site |
|---|---|
| Conference strength | Research, Conference Landscape: mean rating per conference, plus strongest, most balanced and widest spread. Standings show each team's non-conference record. |
| Weekly upsets against expectation | Home, Last week: the model's week against its expected hit rate ("53–19, 74% · 70% expected"), its best call and worst miss. |
| Talent against results | Match window, Roster row: talent tier next to rating, offense and defense. |
| CFP what-if | CFP Playoff tab, Title odds: What if / Replaces. |
| Preseason influence | Learn has a Preseason ratings lesson. Team pages show preseason rank, the rating chart and the change since the start. Risers & Fallers shows the biggest move since the preseason. |
| Record against the forecasts | Per game only. Team pages list each game's locked chance, and Longshots That Won lists the biggest upsets. There is no per-team total. |

Also shown:

- Football: EPA and success rate (with groups), net points per success, defense EPA and stop rate, toughest schedules, risers and fallers.
- Basketball: four factors, pace, efficiency per 100, heat index, contender zone, shooting defense, defensive rebounding, and rebounds and assists per game in standings.
- The match window's research rows: CPOE, explosiveness, line yards, power success, stuff rate, drive score rate.
- Bracketology: seed list, bubble and tournament odds.

**Sent to the browser but never displayed:** the scorecard's `conviction.boldest_calls`, the 10 biggest model-against-market disagreements per sport with their results. For example, North Texas 83% against a market 42.9% (lost), and Cornell 81.7% against 40.3% (won).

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
Most of what this note first proposed is already built (see the table above). What is left that is new:

1. **Per-team record against the forecasts** on the team page, as one line ("beat its locked forecasts by 3.3 wins"). It comes with the tested caveat that a good close-game record does not repeat (r = 0.03).
2. **Boldest calls** on the Scorecard. The data already reaches the browser, and the list shows the model's biggest public disagreements with the market and how each one ended. That is accountability, not a betting signal.
3. **One Learn lesson, "Three things that don't repeat"**: team-specific home court (r = 0.075), consistency (r ≈ 0.1) and close-game record (r = 0.03), with this note's numbers.

Not worth building as team rankings: consistency, home-court strength and rest. All three are noise.

## Data problems found while reading the tabs (fixed in Build 1203N)
- The basketball Model–Market Watch printed "Kansas St vs Kansas State" for Seton Hall v Kansas State. The engine spells the side "Kansas St Wildcats", and the row compared names letter for letter.
- Team pages listed games twice, and on the wrong team. The name lookup read a short name as a prefix, so "Southern" became Southern Illinois and "Jackson State" became Jacksonville State. Wake Forest's 77-0 over Merrimack also appeared twice. Football team pages now list exactly each team's record (134 of 134). Basketball's remaining differences are games played after the Dec 1 ratings edition.
- LegacyFeed's "Alabama State 77-79 Georgia" (Nov 10) was Georgia College: Georgia was playing FGCU at home at that minute. The archive name was corrected with the evidence logged; the score was not changed.
- Still open, left as listed: CBBD has Pacific at Omaha's Las Vegas event and at UC Davis 90 minutes apart on Nov 27, and Bethesda at Southern Utah and at Pepperdine 30 minutes apart on Nov 8. One listing in each pair is wrong, and nothing on hand says which.

## Caveats
- The basketball reliability tests use last season's in-sample margin ratings, not Matchday Terminal Engine's ratings.
- The neutral-site detection is a heuristic.
- The football talent tiers come from the 2025 composite.

## Reproduce
`docs/research/2026-12-03-new-statistics/` holds the three scripts:

- `probe.py <repo>` runs the season tests.
- `probe2.py <repo>` runs the weekly upset, talent and conference tests. It needs both sports' `record.csv` and `ratings.csv` from the live `/data/` pages in the working directory.
- `probe3.py` computes the record against the forecasts.
