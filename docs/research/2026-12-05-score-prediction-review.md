# How well the model predicts scores, and what improves it

Written 2026-12-05. Football 2026 season and basketball 2026-27 season to date.

## Sources and method

- **Forecasts:** every graded scorecard lock in the engine database
  (`scorecard_locks` + `scorecard_results`, opened read-only). The lock stores the
  forecast the model made at or before the deadline 60 minutes before the start.
  Its `predicted_margin` (home minus away) and `predicted_total` are the model's
  own score read, before anything is blended in. One row per real game: copies of
  one game under two feed ids are counted once.
- **Market:** the closing spread and total, the median over real books. Football
  comes from CFBD lines and basketball from CBBD and LegacyFeed lines. Projection
  services (TeamRankings, numberFire, AccuScore) are excluded. Locks were matched
  to these games by date (±1 day) and team names. That matched 882 of 883
  football games and 1,644 of 1,644 basketball games. Of those, 1,317 basketball
  games have a line.
- **Games:** 883 football (all FBS schedule) and 1,644 basketball. Of the
  basketball games, 263 involve a non-Division I school, identified by ids
  against the season's conference table.
- **Significance:** each correction was tested walk-forward. A game is corrected
  only from games on earlier dates, and is scored only once 150 earlier games
  exist. Differences are candidate minus production on the same games, with a
  95% interval from 2,000–4,000 bootstrap draws of whole game dates. Per the
  owner's rule, a change is applied only when the interval excludes zero.
  Anything else becomes a pre-registered experiment.
- **Scripts:** `docs/research/2026-12-05-score-prediction-review/`. Run them
  in this order: `extract.py` reads the engine database read-only and writes the
  per-game rows beside it, then `measure.py`, `wf.py` and `tot_nd1.py`. The
  engine-side change and the experiment are in the engine repository (see
  below).

## How accurate the scores are

The average miss is in points, and the market column is the closing line on the
same games. Margin and total misses are the absolute errors.

| | Games | Margin miss, model | Margin miss, market | Total miss, model | Total miss, market | Model total bias |
|---|---|---|---|---|---|---|
| Football | 882 | 12.7 | **11.7** | 13.2 | **12.2** | 2.6 too high |
| Basketball, D1 vs D1 | 1,317 | 10.2 | **9.7** | 14.4 | **13.4** | 3.9 too low |
| Basketball vs non-D1 | 263 | 20.5 | no line | 16.3 | no line | 3.7 too low |

- **Per team**, a projected score is off by about 9 points in either sport: 9.3
  in football and 8.9 in Division I basketball.
- **Football:** the margin names the winner 74.4% of the time, against 77.9%
  for the closing spread. The model is closer to the final margin than the market
  in 43.9% of games.
  - The gap to the market is widest in September: 2.0 points on the margin,
    interval 1.2 to 2.5. It then narrows to about 0.5 points in October and
    November.
  - Totals are the weakest part. The model's total correlates 0.26 with the real
    total, against 0.42 for the closing total.
- **Basketball, Division I against Division I:** the margin trails the market by
  0.6 points (interval 0.3 to 0.9), about the same each month. At spreads of 7.5
  to 14.5 it is level with the market. Real totals ran 3.9 points above the
  model's in every half-month.
- **Basketball against non-Division I schools** is where the model fails. It had
  the Division I team by 29.6 on average and the Division I team won by 43.1. It
  missed by 13.6 points in the same direction, every half-month. Because these
  games have no betting line, the comparisons with the market above never showed
  it.
- **Forecast age:** in football the median forecast was 33 hours old at the
  lock. Games locked from an older forecast scored no worse. Two locks used
  forecasts older than a week: Georgia Tech at Georgia was locked under its
  schedule id with a forecast from 2026-10-11, alongside a fresh copy under the
  odds id.

## Why non-Division I games miss

A non-Division I school has no rating in this season's fit, because
`tournament.division_one_only` leaves those games out (adopted 2026-11-09,
correctly, because it improves every D1 rating). The scorecard then falls back
to last season's fit for both teams. In that fit the same school had one or two
games, so the ridge pulled it toward an average Division I team.

## What was tested

Each row compares the walk-forward candidate with production on the same games.
Mean absolute error is in points, so negative means better.

| Candidate | Sport | Games | Change | 95% interval | Verdict |
|---|---|---|---|---|---|
| **Non-D1 games: shift the margin by the season's earlier mean miss** | Basketball | 222 | **−3.92** | −5.22 … −2.59 | **Significant: applied** |
| (same, as win probability: Brier) | Basketball | 123 | −0.0092 | −0.0145 … −0.0052 | significant |
| Non-D1 games: linear refit on earlier non-D1 games | Basketball | 222 | −5.48 | −7.00 … −3.86 | significant; not chosen (fitted slope 0.35 is unstable) |
| Non-D1 games: shift the total | Basketball | 222 | +0.28 | −0.28 … +0.79 | noise: not applied |
| Total: shift by the earlier mean miss, all games, last 400 | Basketball | 1,488 | −0.20 | −0.46 … +0.04 | noise: **pre-registered** |
| Total: linear refit, last 400 | Basketball | 1,488 | −0.27 | −0.63 … +0.04 | noise |
| Margin: linear refit | Basketball | 1,488 | −0.10 | −0.29 … +0.09 | noise |
| Margin: refit with a home-court term | Basketball | 1,488 | −0.12 | −0.35 … +0.11 | noise (the early-season experiment covers this) |
| Total: shift by the earlier mean miss | Football | 720 | −0.20 | −0.52 … +0.08 | noise |
| Total: linear refit | Football | 720 | −0.18 | −0.54 … +0.15 | noise |
| Margin: linear refit | Football | 720 | −0.03 | −0.17 … +0.11 | noise |
| Margin refit, as win probability: Brier | Football | 720 | +0.0008 | −0.0012 … +0.0029 | noise |

Recalibrating what the model already says does not close the gap to the market
in either sport. The market is not reading the same numbers more carefully; it
has information the ratings lack. The gap is largest in football's September,
when the model knows least about a team.

## Football totals are corrected twice

- The engine refits the total each week (`totals_calibration.py`, since
  2026-10-13) and stores the result as `predicted_total`. On the 447 games since
  then, that cut the total miss from 15.4 to 13.5 (−1.9, interval −2.7 to −1.1).
  It works.
- Matchday's projected score then applies `score_projection.calibrate_total`
  (slope 0.67) to that already-corrected total, with the season level read from
  the corrected totals too. The second pass changes the miss by −0.07 (interval
  −0.39 to +0.24), so it neither helps nor hurts on average.
- It does flatten the shown totals. The spread of projected totals is 2.8 points
  after both passes, against 4.2 after one and 17.3 in real games, so nearly
  every football score shown on the site adds up to about 52.
- The shown score is then blended 60/40 with the market total.
- The difference is inside the noise, so this was the owner's call rather than
  a model fix. The owner chose to remove the second pass the same day (engine
  ce18ce9, Build 1205G).
  - It now runs only on a total the engine left uncorrected, which happens early
    in the season before 60 graded games exist.
  - Picks, win probabilities and the Scorecard are unaffected.
  - On the 11 pending football games of 2026-12-05, the shown totals now range
    45–61 instead of 45–58, and their spread goes from 3.5 to 4.7 points. The
    gain is modest because the shown score still takes 40% from the market and
    simulated scores snap to typical football finals.

## Applied: the non-Division I correction (basketball)

New engine module `matchday_engine/hoops/non_d1_offset.py`, called from
`forecasting.ncaam_shadow_forecast`.

- For a game between a Division I team and a non-Division I school, the margin
  moves toward the Division I side. The amount is the mean miss of this season's
  earlier graded non-D1 games, needing at least 40 of them. On 2026-12-05 that
  is 13.5 points from 262 games.
- The total is kept, and the two scores are re-split around it. The win
  probability is re-read through the card's own sigma.
- The receipt stores `predicted_margin_raw` and the correction. Its own history
  reads the raw margin, so the correction never feeds on itself.
- Division I against Division I games are never touched. Membership uses the
  rating id, then the name. The history confirms each name-only call against the
  stored schedule's ids, because the odds feed spells St. Thomas and New Orleans
  its own way.
- Example: Georgia Southern against Johnson C. Smith moves from Georgia Southern
  by 12.8 (85%) to by 25.7 (98%).
- Effect on the published record: these are near-certain picks either way, so
  the hit rate does not move. The projected scores for about one basketball game
  in six in November stop being 13 points too close.

## Research: NCAAM total level (`ncaam-total-level-v1`)

The engine script `scripts/ncaam_total_level_experiment.py` was registered
2026-12-05 and its terms sealed by hash.

- **Candidate:** for Division I against Division I games, shift the locked total
  by the season's mean miss on earlier games.
- **Primary metric:** the paired absolute total error.
- **Decision:** at 600 games after registration. It is never auto-promoted.
- **Exploratory replay:** over the season's 685 eligible locks it scored −0.36
  (interval −0.60 to −0.11). That specification (D1 only, every earlier game) was
  chosen after the first test (all games, last 400) came out inside the noise.
  It therefore counts as a hypothesis, not evidence, which is why it is
  registered rather than applied.
- **Status today:** collecting, 0 games. It needs no scheduled task:
  `python -m scripts.ncaam_total_level_experiment --db C:/MatchdayEngineData/matchday_engine.sqlite3`.
- The existing `ncaam-early-season-calibration-v1` stands at 503 of 600 games,
  with Brier +0.0033 (interval −0.0016 to +0.0092). It is slightly worse than
  production so far.

## Where improvement would have to come from

Recalibration is exhausted. The remaining gap to the market is information the
model does not have:

- **Football September** (the 2-point gap): the September study of 2026-11-11
  already ruled out reweighting talent, recruiting, returning production and the
  QB, program history and faster updating. The open lead is first-year head
  coaches, which is blocked on a dated coach history.
- **Football totals** (correlation 0.26 against the market's 0.42): the model
  has no pace input. Plays per game from the model's own play-by-play (since
  1204N) is the obvious candidate, along with weather. It should be tested
  walk-forward on 2021–25 before any pre-registration.
- **Basketball totals** (3.9 points low): the experiment above tests the level.
  The likely cause is that the season-mean efficiency and tempo used in the
  projection lag a higher-scoring season. Refitting that mean each week is the
  structural version of the same fix.
