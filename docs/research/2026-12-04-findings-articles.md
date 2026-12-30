# Public Findings articles: sources and new numbers (2026-12-04)

**Status:** shipped as the "Matchday findings" section of the Learn tab
(`learn-findings.json`, read by `app-learn.js` and by `build_static_pages.py`
for `/learn/findings/<id>/`). No model, engine or data change.

**What it is:** six plain-language articles written from Matchday's own
research, for the public: build a rating, turn it into a win chance, test a
model honestly, metrics that matter, three things that don't repeat, and what
box-score splits add.

## Held back, and why
The heat-index and contender-zone studies (2026-12-01) and the five-season
three-point luck test (2026-12-03) all used the engine's `hoops_team_box`,
which is LegacyFeed box scores. LegacyFeed's terms bar using its data to test models, and
the owner decided on 2026-12-02 that all data comes from CFBD/CBBD. Those
articles wait for a CBBD rerun. Final scores are public facts and are used.

## New numbers computed for the articles
| Number | Source | Script |
|---|---|---|
| 2025-26 NCAAM margin rating: 366 teams, 5,762 games, home edge 2.28, typical miss 10.58; Michigan +31.7 first | `archive/games/ncaam/2025-26.csv` (final scores) | `rating_example.py` (the article's code) |
| 2026 FBS, non-neutral, 745 games: home edge 3.02, typical miss 12.67 | CFBD `games:2026` snapshot | `rating_example.py` on a CSV of FBS-v-FBS games |
| Calibration of locked picks (each game once): football 792 picks, Brier 0.181; basketball 1,607, Brier 0.134; per-10% bins | live `/college-*/data/record.csv` (2026-12-03) | `calib.py` |
| Season-to-date stat vs next margin, 604 FBS games from Sep 20: EPA/play r 0.505, point margin 0.480, yards/play 0.450, success rate 0.447, turnover margin 0.211 | CFBD plays in the engine DB (read-only) | `fb_predictors.py` |

Basketball calibration: the 70–80% bin won 68.2% against 75.2% stated
(n = 201, about 2.3 standard errors). The 50–60% and 60–70% bins were also
below stated. Football is within 3 points in every bin.

## Caveats
- The predictor test uses raw (not opponent-adjusted) averages and no home edge;
  it ranks the stats, it is not a model.
- The 10.6 / 12.7 spreads are in-sample and understate out-of-sample scatter;
  the article says so.
- Numbers from the 2026-12-03 notes (split-half tests, splits table) are quoted
  unchanged; see those notes for method.

## Reproduce
Scripts in `docs/research/2026-12-04-findings-articles/`. `calib.py` reads the
two `record.csv` files from `site_teams/<sport>/data/`. `fb_predictors.py`
needs `cfbd_games_2026.json` and `plays_2026.csv` from the 2026-12-03
`dump_*.py` scripts.
