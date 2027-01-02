# NCAAM contender zone: rating × road form (2026-12-01)

Owner request: "our own version of trapezoid of excellence … our own method that
makes sense through testing", for the basketball Research view, which had few
graphs.

**Short answer.** The chart plots Matchday's power rating against a new measure,
*road form* (how well a team plays away from home, adjusted for the opponent).
The contender zone is **the top 5% on both**. Over the last five tournaments
(2022–2026) every champion was inside it on Selection Sunday. So were 15 of 20
Final Four teams and 27 of 40 Elite Eight teams, at about 14 teams a season.
Fitted on four seasons and scored on the fifth, it caught all 5 champions,
13 of 20 Final Four teams and 24 of 40 Elite Eight teams.

**But the second axis adds almost nothing that has been proven.** A zone of the
same size drawn from the rating alone caught 26 Elite Eight teams (vs 27),
14 Final Four teams (vs 15) and all 5 champions. Road form beat the rating alone
in every comparison I ran, but by one or two teams. Most bootstrap intervals
include zero, and with five tournaments nothing could be called significant.
The chart is therefore labelled **descriptive**. Under the
significant-or-research rule this feeds no model and no pick.

## How this differs from Sperber's Trapezoid of Excellence

His chart plots adjusted tempo against adjusted efficiency margin from another
rating system, and draws the region past champions fall in. Ours:
- uses only Matchday's own numbers: the power rating, plus Matchday's opponent
  adjustments applied to final scores;
- puts road form on the second axis, not tempo. Tempo was tested (below) and did
  worse than the rating alone;
- sets the zone from five held-out seasons and publishes the hit rates,
  including the comparison that shows the zone's weakness.

## Data

| What | Source | Notes |
|---|---|---|
| Tournament fields, seeds, round reached, 2022–2026 | engine DB `hoops_tournament_field` (read-only) | 68 teams × 5 seasons, `reached` from R64 to champion |
| Scores, home/away listing, neutral flag | engine DB `hoops_games` | 6,250–6,400 games a season |
| Box scores (possessions) | engine DB `hoops_team_box` | full for 2025–26; **Nov–Dec missing for 2022–24** (61–74% of games) |
| D1 membership | engine DB `hoops_team_conferences` | used to drop non-D1 games, as the engine does |

`archive/games/ncaam/` holds only 2025-26 and 2026-27, and `archive/box/` is
empty, so the history came from the engine database. One read-only extract
(52k box rows, 38k games) was taken, and everything after that ran on the
extract. `ncaam_advanced_metrics.py` (`MAPPING_VERIFIED = False`) was not used.

## Method

1. **Ratings as of Selection Sunday.** For each season I ran the engine's own
   solver (`matchday_engine.hoops.ratings.rate_efficiency`, NCAAM half-life, no prior) on
   D1-vs-D1 games played before Selection Sunday. Nothing from the tournament,
   and nothing after the bracket was set, enters the fit.
2. **Missing box scores.** With November–December boxes missing in 2022–24, the
   conferences were not connected, and Vermont came out #1 in 2022. Score-only
   games got synthetic possessions (the mean of both teams' own possessions per
   game). Validation: I blanked every 2025-26 box before January 1, refilled
   them this way, and compared. Rating r = 0.9997 (mean absolute difference
   0.2 per 100), offense and defense r = 0.99, tempo r = 0.98.
3. **Candidate second axes**, each paired with the rating: offense × defense
   percentiles, weaker side, results against top-50 opponents, away/neutral form,
   last-10 form, consistency (game-to-game SD), three-point rate (high and low),
   tempo (Sperber-style, as a reference), and seed alone (the committee's view,
   as a reference).
4. **Zone shape**: a rectangle, at or above a cut on each axis. Cuts were chosen
   by grid search to maximise F1 for reaching the Elite Eight, among the 68
   tournament teams.
5. **Out-of-sample tests**: leave-one-season-out (fit on 4, score the 5th; five
   folds) and forward-only (fit on earlier seasons, score 2024, 2025 and 2026).
   A paired bootstrap over teams compared each candidate with the rating alone.

### First pass (Elite Eight target, held-out F1)

| Pair | Leave-one-out F1 | Forward F1 |
|---|---|---|
| Rating × away/neutral form | **0.482** | **0.543** |
| Rating × vs top-50 | 0.467 | 0.500 |
| Rating alone (baseline) | 0.458 | 0.482 |
| Rating × weaker side | 0.458 | 0.444 |
| Rating × last-10 form | 0.433 | 0.474 |
| Rating × tempo (Sperber-style) | 0.430 | 0.395 |
| Seed alone | 0.420 | 0.500 |
| Rating × consistency | 0.415 | 0.407 |
| Offense × defense | 0.390 | 0.500 |

Away/neutral form ranked first in both schemes and also led for the Final Four.
Choosing the best of ten candidates is itself a selection effect, so its lead
over the baseline should be read as smaller than it looks.

### The shipped formula (what the browser can compute)

The site has no neutral-site flag for the current season's archived games, so
the shipped measure uses only the listed home/away side, final scores and
Matchday's ratings:

    road game score = 100 × margin / est. possessions + opponent's net rating + 3.5
    est. possessions = own tempo + opponent tempo − league mean tempo
    road form = (sum of road game scores + 2 × own net rating) / (road games + 2)

The `+ 2 × own net rating` term shrinks a team with few road games toward its
own rating. Without it, a team with two lucky road wins would top the chart in
December. On Selection Sunday, teams have a median of 15–16 listed road games,
so the shrinkage barely moves anything. Correlation with the box-score,
true-neutral version: r = 0.96 over the 340 tournament teams. Its held-out
results match the box version's.

Axes are compared as **percentiles** within D1 that season, which keeps the zone
stable as ratings widen or narrow from season to season and early in a season.
The fitted cuts sat at the 95.3–96.1th rating percentile and the 95.9–96.9th
road percentile in every fold, so the shipped rule is rounded to **top 5% on
both**.

## Results

**Held out** (zone fitted without the season it is scored on; Elite Eight target):

| | Leave-one-season-out | Forward (2024–26) |
|---|---|---|
| Champions inside | 5 of 5 | 3 of 3 |
| Final Four inside | 13 of 20 | 9 of 12 |
| Elite Eight inside | 24 of 40 | 17 of 24 |
| Teams in the zone | 58 (11.6/season) | 34 |

**Shipped rule, top 5% on both, by season** (this rule is the rounded fitted
rule, so this table is close to in-sample):

| Season | In zone | Elite Eight | Final Four | Champion |
|---|---|---|---|---|
| 2022 | 14 | 4 | 3 | Kansas ✓ |
| 2023 | 13 | 4 | 2 | UConn ✓ |
| 2024 | 15 | 5 | 2 | UConn ✓ |
| 2025 | 17 | 8 | 4 | Florida ✓ |
| 2026 | 13 | 6 | 4 | Michigan ✓ |
| **Total** | **72** | **27 / 40** | **15 / 20** | **5 / 5** |

No team outside the tournament field fell in the zone in any season. The base
rate is 40 Elite Eight teams in 340 tournament teams (12%), against 27 of 72
(38%) inside the zone.

**Against simpler rules at the same size:**

| Rule | Teams | Elite Eight | Final Four | Champions |
|---|---|---|---|---|
| Zone (rating × road, top 5% on both) | 72 | 27 | 15 | 5 |
| Rating alone, same number of teams per season | 72 | 26 | 14 | 5 |
| All 1 seeds | 20 | 10 | 9 | 4 |

Bootstrap of held-out F1, zone minus rating alone (95% interval):

| Target, scheme | Difference | Interval |
|---|---|---|
| Elite Eight, leave-one-out | +0.07 | −0.02 to +0.16 |
| Elite Eight, forward | +0.03 | −0.08 to +0.13 |
| Final Four, leave-one-out | +0.10 | +0.01 to +0.21 |
| Final Four, forward | −0.04 | −0.14 to +0.08 |

## What the misses look like

Teams that made the Elite Eight from outside the zone were mostly low seeds rated
outside the top 30: Saint Peter's (15 seed, 2022), Miami (10 seed, 2022, and
5 seed, 2023), Kansas State (2023), NC State (11 seed, 2024), Clemson (2024) and
Iowa (9 seed, 2026). Others were good teams with weak road form: Alabama 2024,
Tennessee 2026 and UConn 2026, the runner-up, which sat just under the
road cut. No two-number zone catches those runs.

## Conclusions

- **Ship as a descriptive chart.** It shows who sits where on Matchday's own
  numbers. The zone has historically held every champion, but most of that comes
  from the rating; road form is a plausible, untested-at-scale refinement.
- The live chart in December is early: most teams have 1–5 road games, and the
  rating itself still carries the preseason prior. The chart says so.
- **Rejected**: tempo (Sperber's axis) did worse than the rating alone in both
  schemes. Consistency, last-10 form, and offense × defense balance did not beat
  the rating alone.
- **Worth revisiting** after the 2027 tournament adds a sixth season: whether
  road form still beats the rating alone, scored on that one untouched season.
  Pre-register before Selection Sunday if it is to become a claim.

## Reproduce

Scripts are in `docs/research/2026-12-01-ncaam-contender-zone/`. They read a
read-only extract of the engine DB (`extract.json`, not committed, 20 MB). The
extract query is in this note's Data section.
`rate_ss.py` builds the Selection Sunday ratings, `zone_test.py` the
ten-candidate comparison, `boot.py` the bootstrap, and `final.py`/`final2.py`
the percentile zone and per-season detail. `shrunk.py` swaps in the shipped
road formula, and `shipped.py` scores the top-5% rule.
