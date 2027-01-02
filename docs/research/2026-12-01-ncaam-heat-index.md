# NCAAM heat index: does a hot streak last? (2026-12-01)

Owner request: "Can we make a heat index chart too?" (for the basketball
Research view, after the contender zone). Read as: which teams are playing above
or below their level right now.

**Short answer.** Heat is real but small. A team's heat is its last five games,
each adjusted for the opponent, minus its own rating. About **8%** of it shows up
in the team's next two weeks beyond what the rating predicts. That held in all
five seasons tested (2022–26). It cut out-of-sample squared error by only
**0.17%**, and mean absolute error by an amount inside the noise. The rating
already captures nearly all of a streak, so the chart is labelled
**descriptive** and feeds no pick.

## Definition (what the site computes)

For every finished game this season, from `MATCHDAY_TEAM_FORM` (the game
archive) and Matchday's NCAAM profiles (`adj_o`, `adj_d`, `tempo`):

    est. possessions = home tempo + away tempo − league mean tempo
    game score (home) = 100 × (home − away) / possessions + away net rating − 3.5
    game score (away) = 100 × (away − home) / possessions + home net rating + 3.5
    heat = mean of the team's last 5 game scores − its own net rating

All values are per 100 possessions. As with the contender zone, the site has no
neutral-site flag, so the listed home side gets the home edge (1.75 per side,
the engine default). Teams with fewer than five D1 games are not shown.

## Test

Data: the same read-only engine DB extract as the contender zone
(`docs/research/2026-12-01-ncaam-contender-zone.md`), seasons 2022–2026, D1
games only, with missing November–December boxes filled the same way.

Walk-forward inside each season:
1. Snapshot dates every 14 days from December 15 to Selection Sunday, 30 in all.
2. At each snapshot, rate every team with the engine's own solver
   (`rate_efficiency`, NCAAM half-life, no prior) on games **before** the
   snapshot only.
3. Compute each team's heat as defined above, from those ratings.
4. Score every game played before the next snapshot. The residual is the actual
   margin per 100 minus the rating's predicted margin (net difference plus home
   edge). Regress the residual on the home team's heat minus the away team's.

That gives 19,864 games with heat for both teams.

| Window | Slope (share of heat gap that carries) | 95% CI (game-date bootstrap) | Per-season slopes |
|---|---|---|---|
| Last 3 games | 0.061 | 0.040 to 0.082 | 0.07 / 0.06 / 0.06 / 0.05 / 0.06 |
| **Last 5 (shipped)** | **0.087** | **0.057 to 0.120** | 0.10 / 0.09 / 0.08 / 0.08 / 0.09 |
| Last 10 | 0.167 | 0.112 to 0.222 | 0.17 / 0.18 / 0.15 / 0.17 / 0.16 |

The five-game window was chosen before testing, as the plain-language
"last five". The longer window carries more because it is partly a second,
more recent rating, not a streak.

**Does it improve predictions?** Leave-one-season-out, with the slope and
intercept fitted on four seasons and applied to the fifth:

| Metric | Rating only | Rating + heat | Difference | 95% CI |
|---|---|---|---|---|
| Mean squared error (per 100²) | 274.12 | 273.64 | −0.48 (−0.17%) | −0.85 to −0.10 |
| Mean absolute error | 13.018 | 13.012 | −0.006 | −0.019 to +0.006 |

**Size in plain terms.** Games where the home team was 15.7 points hotter than
the away team (the top tenth) beat the rating by 1.5 per 100 on average. Games
where it was 14.7 colder (the bottom tenth) fell short by 0.7. With
possessions near 68, that is about one point a game for the hottest gaps.

## Caveats

- The mean residual was +0.78 per 100: home teams beat the rating slightly.
  The listed-home edge of 3.5 per 100 looks a little low, or some neutral-site
  games are being treated as home games. The intercept absorbs this in the
  test. On the site it pushes heat slightly up for teams that have played
  mostly at home, which is common for top teams in November and December.
- Early season (December 1), most teams have 6–9 D1 games, so "last five" is
  most of the season and the ratings are still noisy.
- Five seasons, within-season only. Tournament games were not scored.

## Conclusions

- **Ship as a descriptive chart**, with the tested numbers on the page: 8%
  carries on, it held in 5 of 5 seasons, and it cuts error by 0.2%.
- **For the engine (not done here; separate repo):** a recency effect that is
  significant in squared error suggests the NCAAM half-life might be slightly
  too long. Under the significant-or-research rule, the MSE interval excludes
  zero but the MAE interval does not. Any half-life change should be its own
  walk-forward test in Matchday Terminal Engine, not inferred from this chart.

## Reproduce

Scripts are in `docs/research/2026-12-01-ncaam-heat-index/`. `heat_test.py`
builds the walk-forward rows from the engine DB extract (see the contender-zone
note). `heat_eval.py` gives the slopes, bootstrap and leave-one-season-out
error. `heat_mse.py` gives the intercept, squared-error and decile figures.
