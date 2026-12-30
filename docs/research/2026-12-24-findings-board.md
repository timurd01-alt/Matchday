# Findings board and five new articles (2026-12-24)

**Shipped:** Build 1227X. The owner picked the "pick on the left, read on the right" design over chart cards.
Words, charts and facts sit in each article's `board` in `learn-findings.json`; `app-learn.js` draws them.
The charts for our 70% and for the market read the live Scorecard; the article tables are dated.

| New article | Source |
|---|---|
| Playing fast doesn't win games | `2026-12-21-football-tempo.md` |
| Wind doesn't change who wins | `2026-12-21-tier2-metrics.md` (M1, M2) |
| The first games are the hardest | `2026-12-09-ncaam-confidence/live_rows.py`, rerun (below) |
| Our 70% really means 70% | Scorecard `by_confidence`, football, 800 picks |
| The market wins our disagreements | Scorecard `versus_market`, football: 526-183 and 20-37 |

## Early-season rerun
`live_rows.py` on the 2026-12-24 handoff and the private game archive, cut at 2026-12-12 because the
archive copy ends there and games played would be undercounted after it. n = 1,680.

| Fewer games played by either team | Games | Average miss | Standard error |
|---|---|---|---|
| 0-2 | 501 | 13.12 | 0.49 |
| 3-5 | 378 | 10.80 | 0.43 |
| 6-8 | 504 | 10.25 | 0.34 |
| 9+ | 297 | 9.21 | 0.42 |

The margin is implied from the win chance, so games above 99.5% are left out. Early mismatches widen the
miss without changing who wins; the article says so.

## Not written up
Notes that rest on box scores or rankings we may not use (heat index, contender zone, three-point luck,
bracketology against the NET), and notes about the site itself.
