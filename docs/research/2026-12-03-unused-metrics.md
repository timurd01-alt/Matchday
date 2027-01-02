# Unused CFBD and CBBD metrics: do any improve the model? (2026-12-03)

**Status:** research only. No model, engine or site change.
**Question:** CFBD offers endpoints the engine never reads: game havoc, passing/rushing/punting splits, WEPA, season overviews, game previews, postgame win probability and the excitement index. Do any of them, or the basketball box fields the model ignores, improve the forecasts?

**Answer:** in football, no. In basketball, one looks promising: three-point shooting luck. It is consistent over five seasons and significant out of sample against a margin-rating baseline. It has not yet been tested against Matchday Terminal Engine's own rating.

**But the five seasons are LegacyFeed box scores** (the engine's `hoops_team_box`, ingested by `matchday_engine/hoops/backfill.py` from LegacyFeed's site API). LegacyFeed's Disney Terms of Use (§2.A) bar using its data to test or validate any model, and the owner decided on 2026-12-02 that all data comes from CFBD/CBBD. So the result is a lead only. It cannot back a model change or a public claim until it is reproduced on CBBD box scores.

## What CFBD offers that we don't use
Read from CFBD's public OpenAPI spec (`api-docs.json`):

- **Endpoints the engine never calls:**
  - `/stats/game/havoc` and `/stats/game/advanced`
  - `/passing|rushing|punting/{plays,players,teams}/{season,games}`
  - `/wepa/team/season` and `/wepa/players/*` (opponent-adjusted EPA, success, line yards)
  - `/teams/season/overview`
  - `/games/{id}/preview` and `/preview/adjusted`
  - `/metrics/wp`, `/metrics/fg/ep`, `/ppa/*`, `/drives` and `/records` (`expectedWins`)
- **Unread fields in `/games`, which the engine already downloads:** `homePostgameWinProbability` / `awayPostgameWinProbability` and `excitementIndex`.
- **Spent nothing:** no API calls were made for this note. Every football metric was rebuilt from what the engine already stores: 286,387 CFBD plays covering all 1,616 completed 2026 games, plus the `games:2026` snapshot. Basketball used the engine's `hoops_team_box` (52,334 rows, 2021-22 to 2025-26) and `hoops_team_box_cbbd` (2026-27). The engine database was opened read-only.

Rules respected: SP+, FPI, Elo and SRS are other power ratings, so they were not tested as inputs (own ratings only). Nothing here touches the market weight.

## Method
- **Against the published forecasts (2026 football; 2026-27 basketball):**
  - For each locked pick, each metric is the difference between the two teams' averages over games played before that pick.
  - It is tested against the forecast's miss (result minus locked chance).
  - The adjustment is fitted on early picks (football before Oct 20; basketball before Nov 20) and scored on later ones, by Brier score.
  - 95% intervals come from bootstrapping game weeks (football) or game dates (basketball).
- **Against a margin rating (basketball, five seasons):**
  - Each season is split at its median date. A least-squares margin rating with a home edge is fitted on the first half.
  - Each feature is the first half's shooting luck: points above or below the league three-point rate, per game.
  - It is scored against the second half's residual margin. The slope is fitted on 2022-2024 and tested on 2025-2026 by mean squared margin error, bootstrapped by date.

## Results

### Football (586 graded 2026 picks with 3+ prior games per team)
| Metric | r with forecast miss | Test Brier change [95% CI] |
|---|---|---|
| Postgame-WP luck (wins minus deserved wins) | +0.053 | +0.0033 [+0.0006, +0.0059] (worse) |
| Recent postgame WP ("deserved quality") | +0.010 | — |
| Rush EPA, net | +0.024 | −0.00004 [−0.0003, +0.0003] |
| Pass EPA, net | −0.007 | 0 |
| Standard-down success, net | +0.038 | +0.0002 [−0.0008, +0.0012] |
| Passing-down success, net | +0.004 | +0.0007 [−0.0005, +0.0017] |
| Explosiveness, net | +0.007 | +0.00004 |
| Havoc (made minus allowed) | +0.000 | +0.0002 [−0.0004, +0.0008] |
| Finishing drives (points per trip inside 40) | −0.070 | +0.0039 [+0.0003, +0.0072] (worse) |
| Fumble luck | −0.024 | +0.0039 [−0.0001, +0.0084] |
| Field-goal % | +0.017 | +0.00002 |

None helps. Finishing drives and fumble luck looked predictive before Oct 20, then reversed. The model's opponent-adjusted EPA already carries what these splits know.

### Basketball against the 2026-27 forecasts
- **Variance:** neither three-point reliance nor tempo (774 picks) changed calibration. Brier changed by +0.0002 and +0.00003.
- **Box fields:** with 401 picks matched, none of opponent/own 3P%, opponent/own FT%, steal, block, assist, three-point attempt or foul rates improved the forecasts out of sample. The three-point attempt rate made them worse.
- **Sample size:** one partial season is too small to settle the luck question, hence the five-season test.

### Basketball shooting luck, five seasons (12,432 second-half games)
| Feature | r by season, 2022 → 2026 | Slope | Test MSE change, 2025-26 [95% CI] |
|---|---|---|---|
| Defensive 3P luck (opponents' 3P% vs league) | −0.17, −0.14, −0.14, −0.11, −0.13 | −0.58 | −2.0 pts² [−2.9, −1.1] |
| Offensive 3P luck (own 3P% vs league) | −0.11, −0.10, −0.14, −0.12, −0.18 | −0.43 | −2.9 pts² [−3.9, −2.0] |
| Free-throw luck | −0.07, −0.11, −0.13, −0.02, −0.07 | — | −0.1 pts² [−0.7, +0.5] |

Base MSE is 137 pts². In every season, about half of the margin a team gained or lost through three-point percentage in the first half does not carry into the second half. This is the familiar finding that three-point percentage, and opponents' three-point percentage above all, is mostly luck. The model's adjusted efficiency is built on points per possession, so it inherits that luck.

## Conclusions
1. **Football:** no unused CFBD metric improves the model on 2026. Don't buy or fetch the new endpoints for modeling.
2. **Basketball, three-point luck:** significant and stable against a margin rating, **on LegacyFeed data**. First, reproduce it on CBBD team box scores for 2022-2026, which costs CBBD quota for one season-range of `/games/teams` per season (count the calls before spending them). If it holds, the next step is a walk-forward test inside Matchday Terminal Engine: recompute its efficiency ratings with three-point percentage regressed toward the league rate (slope about 0.5), and score the locks it would have made. Apply it only if the 95% interval against production excludes zero; otherwise register it as a shadow experiment.
3. **Football "deserved record"** (postgame win probability summed per team) predicts nothing the forecasts miss. It is still a good fan statistic: LSU is 7-5 with 8.9 deserved wins, and UTSA and Texas each have about 2 more wins than their box scores earned. As a descriptive stat it needs no extra calls, because the field is in the `/games` payload the engine already fetches.

## Caveats
- Football is one season, 586 picks. Effects smaller than about 0.003 Brier cannot be seen.
- The basketball five-season baseline is a simple margin rating, not Matchday Terminal Engine's rating, which has priors and efficiency adjustments of its own.
- The 2026-27 basketball box test matched only 401 picks, because of team naming.

## Reproduce
`docs/research/2026-12-03-unused-metrics/`:

1. The `dump_*.py` scripts read the engine DB read-only into CSV/JSON.
2. Then run `fb_luck.py`, `fb_pbp.py`, `bb_variance.py`, `bb_box.py` and `bb_shoot_luck.py`.

The football and basketball pick tests also need the live `/college-football/data/record.csv` and `/college-basketball/data/record.csv`.
