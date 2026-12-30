# Football tempo as a model input (2026-12-21)

**Question:** would tempo make the football winner forecast better?
**Answer:** no. Not added. Tempo is shown on the site as a descriptive stat only.

**What already uses it:** the football model's projected total reads each side's plays over its last 10 games
(`plays_sum`). The margin and win chance do not. Basketball's ratings are per possession with tempo solved separately,
and tempo was already tested there and rejected (2026-12-01 contender zone, 2026-12-03 unused metrics).

## Method
`2026-12-21-football-tempo/tempo_test.py`, engine database opened read-only, no API calls. Two terms, fixed before running:
- **diff:** home tempo minus away tempo.
- **stretch:** combined tempo times forecast strength (more snaps should favour the better team).

Tempo is plays per game before the game being forecast (3+ games). It uses the stored per-game play count, which
includes kicks and penalties, rather than the snap count shown on the site.

## Results
| Test | Term | Change in error | 95% interval |
|---|---|---|---|
| 2026 locked picks: fit on 195 before Oct 20, scored on 349 after (Brier) | diff | -0.00005 | [-0.00144, +0.00176] |
| | stretch | +0.00111 | [-0.00019, +0.00239] |
| 2023-26, walk-forward on 1,473 second-half games (squared margin error) | diff | +2.07 (worse) | [+0.22, +4.08] |
| | stretch | +0.43 | [-0.40, +1.33] |

Positive means worse. No interval shows an improvement, and the tempo gap made margins significantly worse. Its fitted
slope also shrank as seasons were added (1.95 to 0.74 points per 10 plays).

## Caveats
- The season test uses a plain margin rating as its base, not the production model.
- Play-by-play coverage differs by season (533 to 952 games), so some half-season ratings are thin.
- Totals were not tested; tempo is already in that model.
