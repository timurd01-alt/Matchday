# NCAAM: can the model close the gap to the market by being less confident?

**Date:** 2026-12-09
**Scripts:** `2026-12-09-ncaam-confidence/` (inputs and run order at the end)
**Decision:** no change applied and no new experiment registered. None of the four
candidates beats production on this season's games, so none qualifies for either.
The registered `ncaam-early-season-calibration-v1` has reached its sample and reads
`evidence_against`.

## Question

On the graded 2026-27 scorecard, the model is behind the lock-time market when it
disagrees with it. It went 30-34 when it picked the other side, at 58% claimed
confidence. It lost most where it sat 5 to 20 points above the market on its own pick:
142 games, about 49% hit against the market's 58% and the model's 68%. The owner
asked whether the model should be less confident.

The market may not be an input (the owner's beat-the-market rule), so every candidate
below uses only the model's own margin, the site and games played, and is fitted on
earlier seasons.

## How the number is made

The published NCAAM probability is `Phi(margin / 11.5)`, with no market blend
(`forecasting.ncaam_shadow_forecast`, `hoops.cli.NCAAM_INSEASON_MARGIN_SIGMA`).
I confirmed 11.5 on this week's picks: `home_margin / Phi^-1(p)` = 11.3-11.6.

## Data

- **Locks:** 941 NCAAM scorecard locks with their stored margin and neutral flag,
  2026-11-01 to 12-07, of which 401 are priced. They come from the registered
  experiment's own cohort query, widened to the whole season. Earlier locks lack the
  margin receipt.
- **Scorecard:** 1,753 graded cards from `engine_picks.json` on origin/main. The
  margin is implied from the probability (exact only between 0.5% and 99.5%).
  Games played come from `archive/games/ncaam/2026-27.csv`. 50 cards whose score
  orientation could not be confirmed were dropped, and 113 lack a games-played match.
- **History:** the 2026-11-10 walk-forward rows (`Matchday Terminal Engine docs/research/
  2026-11-10-hoops-home-sigma.rows.json`), 2024-25 and 2025-26. Roster adjustments
  are off in those rows; production has them on.

## Findings

**1. Against outcomes, the model is not overconfident.** It hit 77.5% against 79.0%
expected, and the 95% interval of 75.6-79.4 contains 79.0. Fitted on history, the
best constant spread is 11.0, slightly *tighter* than production.

**2. Misses are wide early, but that does not move win probability.**

| Fewer-games team has | History: residual SD | Live: residual SD | Brier-optimal sigma (history) |
|---|---|---|---|
| 0-2 games | 17.2 | 15.8 | 10.0 |
| 3-5 | 14.0 | 13.7 | 11.0 |
| 6-8 | 12.6 | 12.9 | 10.0 |
| 9+ | 11.2-12.2 | 11.1 | 11.25 |

The extra spread comes from blowouts (mean residual +9.9 at 0-2 games, mostly
non-Division I opponents) that do not change who wins.

**3. The four candidates, scored on 2026-27.** Each is fitted on history and scored
against production. The Brier difference is candidate minus production, with a 95%
interval from a game-date block bootstrap.

| Candidate (fitted on history) | Games | Brier difference |
|---|---|---|
| One wider/narrower sigma (11.0) | 941 locks | +0.0002 (-0.0001 to +0.0005) |
| Early-season home points 2.25 + sigma 11.25 | 941 locks | +0.0001 (-0.0026 to +0.0037) |
| Registered v1 (slope 1.264, home 2.83, sigma 14.25), formal check | 641 | +0.0021 (-0.0021 to +0.0074): **evidence_against** |
| Sigma by games played (10 / 11 / 10 / 11.25) | 1,506 cards | +0.0008 (+0.0002 to +0.0015): **worse** |

The 88 priced locks where production sits 5+ points above the market on its pick
are the games behind the complaint. Brier on them:

| | Brier |
|---|---|
| Production | 0.2508 |
| One sigma 11.0 | 0.2526 |
| Home points + sigma | 0.2649 |
| Registered v1 | 0.2647 |
| Market | 0.2292 |

None of the candidates narrows the gap; two widen it.

**4. Why a confidence fix cannot work: the disagreements carry no information.**
Regressing (outcome - market) on (model - market) over 618 priced games gives a slope
of **-0.22 ± 0.37**. A slope of 1 would mean the model's lean is fully right, and 0
means it adds nothing the price lacks. A uniform spread change cannot pick out the
wrong disagreements. Only the price can, and using it is ruled out.

| Slice | n | Information slope |
|---|---|---|
| Week 1 (Nov 2-8) | 90 | +0.42 ± 0.64 |
| **Week 2 (Nov 9-15)** | 188 | **-1.39 ± 0.60** |
| Week 3 | 49 | +0.50 ± 1.97 |
| Week 4 | 60 | -0.60 ± 1.74 |
| Week 5 (Nov 30-Dec 6) | 227 | +0.23 ± 0.76 |
| Model leans home | 248 | -0.01 ± 0.84 |
| Model leans away | 364 | +0.19 ± 0.66 |

Week 2 is the only slice where the model's lean was significantly the wrong way.
Week 5 is the closest week to the market (Brier gap +0.004).

**5. Stale ratings are not the cause.** Ratings were re-solved on 10 dates since
11-06, at most a week apart. Games the rating had not yet seen made no difference.
Even with none unseen, the model trails the market by +0.0108 Brier (+0.0016 to
+0.0194; 364 games).

**6. The early-season home effect is still there.** True home teams beat the
projection by +3.1 points (852 locks); history had +4.3. Correcting the margin for it
does not improve win probability (finding 3), because it moves mostly lopsided games.

## What this means

The gap is information, not confidence. This matches the 2026-12-05 score review,
where scores trail the closing line by about a point and recalibration stayed inside
the noise. Lowering the model's confidence would leave the record where it is, or make
it worse. The leads worth pursuing are what the market knows in the first weeks that
the ratings do not:

- roster changes, freshmen and transfers in the preseason prior;
- availability;
- why week 2 went the wrong way.

## Caveats

- The history rows have roster adjustments off.
- The scorecard-implied margins are exact only inside 0.5-99.5%.
- Priced coverage has a hole from 11-26 to 11-30, when the Odds API had no budget.
- Information-slope intervals are ±1.96 SE (OLS), not bootstrapped.

## Reproduce

1. `git show origin/main:engine_picks.json > picks.json`.
2. `git show origin/main:archive/games/ncaam/2026-27.csv > ncaam2627.csv`, one
   directory above the scripts.
3. `python live_rows.py picks.json ncaam2627.csv live_rows.json`.
4. From `Desktop\MatchdayEngine`: `python extract_locks.py lock_rows.json`.
5. `diag.py live_rows.json`.
6. `fit_test.py <history rows> lock_rows.json`.
7. `where.py <history rows>`.
8. `gp_sigma.py <history rows>`.
9. `stale.py`. Its rating stamps were read from `hoops_ratings`, season 2027,
   efficiency tier.

The registered experiment's own check:
`python -m scripts.ncaam_early_season_experiment --db C:/MatchdayEngineData/matchday_engine.sqlite3`
(run 2026-12-09T17:33Z).
