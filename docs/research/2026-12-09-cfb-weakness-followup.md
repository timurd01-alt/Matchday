# College football: digging into the 2026 weaknesses over four seasons

Written 2026-12-09. This follows `2026-12-08-cfb-2026-season-review.md`. It
asks whether the weaknesses found there are real and recurring, and tests
fixes for each over 2023-26.

## Summary for the owner

- **No model change shipped.** No candidate fix improved the forecast over all
  games with an interval that excludes zero. That is your rule for changing
  live picks. Nothing about the bowl or CFP picks changes, and nothing locked
  was touched.
- **One shadow experiment started, `ncaaf-margin-terms-v1`.** It is sealed
  now and scores itself from the locked forecasts, beginning with the bowls.
  It bundles three small changes that each moved the forecast toward the
  closing line and helped on the games where we disagreed with the market:
  - a half-size quarterback-quality term;
  - half a point less for the home side;
  - a discount on points piled up against FCS teams.
  Over four replayed seasons, the bundle cut the error on big-disagreement
  games by a clear margin, but the change over all games was too small to
  prove. The verdict comes at 600 locked games, around the middle of the 2027
  season.
- **Ruled out:**
  - the "lucky scoreline" idea from the season review: it did not repeat in
    2023-25;
  - a wider spread for one-sided games: the 90%+ miss was a 2026 fluke, and
    over four seasons the extremes are well calibrated;
  - per-conference corrections;
  - a late-season home correction;
  - rescaling the P4-vs-G5 term;
  - recent-form momentum.
- **What the four seasons say about the weaknesses:**
  - September is a real, recurring gap. Today's procedure is only slightly
    better than what ran live in 2026.
  - Every season the model gives the home side 1-2 points more than the
    market does, and results side with the market. That is the "home picks
    against the market" problem, not away picks.
  - The November slide happened in 2025 and 2026, but not in 2023 or 2024.
  - Most of each large disagreement comes from the team ratings themselves.
    The P4-vs-G5 and quarterback terms add to it.

## Method

- **Replay** (`2026-12-09-cfb-weakness-followup/replay.py`). Today's
  procedure is run week by week over 2023-26. Every Monday,
  `poll.ncaaf_rating_set` is solved from earlier results and the week's
  FBS-vs-FBS games are projected. The margin is the calibrated rating margin
  plus the production tier and QB terms, through sigma 17. This is the
  2026-11-10 replay extended to every week and four seasons.
  - **Games:** 3,180, including conference title games and bowls.
  - **Closing spreads:** 2,519 games have one, the median of the stored books
    in `hoops_market_lines` and `hoops_market_lines_cfbd`. 2024-25 coverage is
    thinner (468 and 503 games).
  - **Database access:** the engine database was opened read-only through a
    subclass that cannot write.
  - **Caveats, as for earlier replays:** today's published tiers are used for
    every season, and the half-life and carry settings were tuned on these
    seasons.
- **Market as a probability:** the closing spread through a normal with sigma
  13.75, fitted once on all lined games. This is only a benchmark.
- **Fixes** (`followup.py`, `followup_extra.py`): each has one parameter, fitted
  leave-one-season-out. Each season is scored with the value fitted on the
  other three, so for 2026 the fit uses only earlier seasons. Three measures
  are reported, pooled over the four held-out seasons:
  - Brier change over all games (the owner's rule);
  - Brier change on the games where production sat 6+ points from the close;
  - the change in distance to the closing spread.
  Intervals are 95%, from 2,000 bootstrap draws of (season, game-date) blocks.
- **Outputs:** the per-game rows and full outputs carry market prices. They are
  kept in `C:\MatchdayEngineData\research\2026-12-08-cfb-season-review\`.

## 1. Are the 2026 weaknesses recurring?

Model minus market Brier, by part of the season:

| Weeks | 2023 | 2024 | 2025 | 2026 | Pooled |
|---|---|---|---|---|---|
| 1-3 | +0.020 | −0.001 | +0.022 | +0.014 | **+0.0147 (+0.0052 to +0.0232)** |
| 4-5 | +0.017 | −0.006 | +0.004 | +0.015 | +0.0116 (+0.0018 to +0.0188) |
| 6-9 | +0.001 | +0.010 | +0.008 | +0.005 | +0.0050 (−0.0000 to +0.0098) |
| 10-12 | −0.002 | −0.005 | +0.014 | +0.016 | +0.0062 (−0.0006 to +0.0130) |
| 13+ | +0.003 | +0.016 | +0.013 | +0.012 | +0.0108 (+0.0029 to +0.0193) |

Per-season samples are 42-229 games per cell.

- **September recurs every season except 2024.** Today's procedure would not
  have closed it in 2026 either. On the 563 live 2026 locks matched to the
  replay (`live_vs_replay.py`), weeks 1-3 were 0.068 behind the market live
  and 0.058 behind replayed. The improvement is −0.0096 (−0.0189 to +0.0034).
  The engine's 11-11 September note had already tested the preseason inputs
  (talent, recruiting, returning production, QB, programme history) and
  update speed. Nothing new from results or rosters is left to test. The gap
  is information the ratings do not have.
- **The November slide is not a fixed pattern.** Weeks 10-12 were level with
  the market in 2023-24 and behind in 2025-26. Conference title games and
  bowls (weeks 13+) were behind in three of four seasons.

### The home side

Mean of actual margin minus model margin, home side, non-neutral games:

| | n | vs model | vs closing line |
|---|---|---|---|
| Weeks 1-9 | 1,266 | **−1.24 (−1.98 to −0.38)** | −0.07 (−0.72 to +0.62) |
| Weeks 10+ | 1,064 | **−1.00 (−2.05 to −0.05)** | +0.40 (−0.64 to +1.31) |
| Neutral site | 189 | −1.74 (−3.84 to +0.38) | +0.41 (−1.47 to +2.51) |

- The model sits 1.1, 1.4, 1.8 and 1.4 points above the market on the home
  side in weeks 10+ of 2023-26, and the market is the unbiased one.
- The solver's fitted intercept grew from 1.24 to 1.91 between 2023 and 2026,
  while its slope fell from 1.08 to 0.85.
- **"Away picks" was the wrong label.** Over four seasons, home and away picks
  trail the market equally: +0.0079 (+0.0041 to +0.0116) on 1,509 games and
  +0.0090 (+0.0040 to +0.0134) on 821. What does fail is the model backing
  the home side against the market's favourite: those picks won 34.3% of 143
  games. Backing the away side against the market won 44.8% of 87.

### Where the 6+ point disagreements come from

- **How many:** 497 of 2,519 lined games: 204, 87, 83 and 123 by season.
- **Who was right:** the result landed on the market's number on average. The
  share of the gap that went the market's way was 1.00 (0.85 to 1.15).
- **What makes up the gap** (mean 8.8 points):
  - the rating difference: 5.2 points;
  - the tier term: 1.8 points in the gap's direction, against 0.5 on an
    average game;
  - the QB term: 1.8 points, against 0.8 on an average game, almost all of it
    the QBR part.
- **P4-vs-G5 games** are 14% of games but 30% of the big gaps (150 of 342).
- **FCS opponents are not the main cause.** The model favoured the side with
  more FCS games in 45% of the big gaps where the counts differed, against
  50% overall. The points scored in those games do matter a little (fix 4
  below).

### Calibration at the extremes

The 2026 overconfidence at 90%+ (87% actual on 69 games) does not recur in the
pooled replay:

| Band | n | Expected | Actual |
|---|---|---|---|
| 90-95% | 218 | 92.6% | 93.6% |
| 95%+ | 233 | 97.5% | 97.0% |

The spread of the error barely changes with the size of the margin (residual
sd 15.1-16.5 across margin bands). So there is no case for a wider sigma at
the extremes (fix 3).

### P4 vs G5, and conferences

- **P4 v G5.** The P4 side fell short of the model by 5.3, 2.7 and 4.1 points
  in 2023-25, and the market was 6.1, 5.1 and 2.8 points less P4-friendly
  than the model. In 2026 the residual was +0.9 and the model sat level with
  the market (−0.45). The registered tier-offset shadow already covers this
  term.
- **Conferences.** Conference residuals in cross-conference games swing widely
  each season: SEC −3.6 in 2023, +8.2 in 2026; MAC +4.0 in 2023, −5.5 in 2026.
  They correlate only r = +0.29 from one season to the next (33 pairs).

## 2. Candidate fixes, leave-one-season-out over 2023-26

| Fix | Value chosen (2023/24/25/26) | Brier, all 3,180 games | Brier, 497 games 6+ pts off | Distance to close (pts) |
|---|---|---|---|---|
| QBR term scaled | 0.5 / 0.75 / 0.5 / 0.75 | −0.0001 (−0.0005 to +0.0003) | **−0.0014 (−0.0026 to −0.0003)** | **−0.24 (−0.29 to −0.18)** |
| QB-change term scaled | 1.5 / 1.5 / 1.5 / 1.0 | +0.0000 | +0.0000 | +0.03 |
| Sigma widens past 14 pts | 0 / 0 / 0.1 / 0 | +0.0000 | −0.0000 | 0 |
| Sigma flat | 17 / 17 / 18 / 18 | +0.0001 (−0.0001 to +0.0003) | −0.0005 (−0.0010 to −0.0000) | 0 |
| Late-season home term (weeks 10+) | −1 / −1 / 0 / −1 | +0.0000 (−0.0004 to +0.0004) | −0.0004 | −0.05 |
| All-season home term | −0.5 every season | −0.0001 (−0.0004 to +0.0002) | **−0.0008 (−0.0014 to −0.0002)** | **−0.09 (−0.11 to −0.07)** |
| P4-vs-G5 term scaled | 1 / 1 / 1 / 0.75 | +0.0001 (+0.0000 to +0.0003) | +0.0002 | +0.01 |
| Conference offset, in-season, shrunk | K=40 / 40 / 40 / off | +0.0000 (−0.0006 to +0.0007) | −0.0014 (−0.0033 to +0.0004) | +0.03 |
| Points vs FCS this season (per 10) | −0.25 every season | −0.0003 (−0.0007 to +0.0001) | **−0.0010 (−0.0021 to −0.0001)** | **−0.07 (−0.09 to −0.04)** |
| Scoreboard luck, last 3 games (per 10) | 0 / 0 / 0 / +1 | +0.0002 (−0.0001 to +0.0007) | −0.0000 | +0.04 (worse) |
| Recent-form momentum, last 3 (per 10) | +1 every season | −0.0005 (−0.0012 to +0.0002) | −0.0012 (−0.0028 to +0.0005) | +0.05 (worse) |

The same fixes at fixed values (the value most seasons chose), every season
2023-26:

| Fix | Brier, all | Log loss, all | Brier, 6+ pt gaps |
|---|---|---|---|
| QBR term ×0.5 | −0.0002 (−0.0008 to +0.0003) | −0.0006 (−0.0020 to +0.0009) | −0.0022 (−0.0040 to −0.0007) |
| Home −0.5 | −0.0001 (−0.0004 to +0.0002) | −0.0001 (−0.0009 to +0.0006) | −0.0008 (−0.0014 to −0.0002) |
| FCS points −0.25 per 10 | −0.0003 (−0.0007 to +0.0001) | −0.0007 (−0.0017 to +0.0003) | −0.0010 (−0.0020 to −0.0002) |
| All three (chosen after seeing the above) | −0.0005 (−0.0013 to +0.0002) | −0.0011 (−0.0031 to +0.0008) | **−0.0039 (−0.0064 to −0.0018)** |

By season, the bundle's Brier change was +0.0003, −0.0006, −0.0005 and −0.0013.

**Applied: none.** No fix clears the owner's rule on the primary measure,
which is Brier or log loss over all games.

**Registered: `ncaaf-margin-terms-v1`** (engine commit 9d4913d,
`scripts/ncaaf_margin_terms_experiment.py`, copied into `Desktop\MatchdayEngine`).
QBR, home and FCS each improve the big-disagreement games, move the forecast
toward the closing line in every held-out season, and are mildly better
overall. The terms are:

| Term | Value |
|---|---|
| Sealed | 2026-12-09 |
| Terms hash | `589801f2…a37a` |
| Cohort | locked FBS-vs-FBS forecasts generated after 2026-12-09T22:00Z: bowls, CFP, then the 2027 season to 2028-02-01 |
| Primary arm | the bundle |
| Primary metric | paired Brier of the model-only probability |
| Decision | at 600 games, "ready for manual review" only if the upper end of the interval is below zero |
| Single arms | reported, never a verdict |

It reads only the immutable locks, so no ledger or scheduled task is needed.
Status: `python -m scripts.ncaaf_margin_terms_experiment --db C:\MatchdayEngineData\matchday_engine.sqlite3 --out C:\MatchdayEngineData\ncaaf-margin-terms-experiment`.

The exploratory score on the 197 clean 2026 locks since 10-27 (the first locks
that record the QB inputs) is bundle Brier −0.0039 (−0.0078 to −0.0011). Those
are the games that suggested the idea, so this is not evidence.

**Superseded from the 12-08 note:**

- `qbr-half-v1` is folded into the bundle as its QBR arm.
- `ncaaf-scoreboard-luck-v1` is **dropped**. Leave-one-season-out chose a
  zero coefficient in 2023, 2024 and 2025, so the 2026 effect did not repeat.

**Dropped:**

- QB-change scaling.
- A wider sigma at the extremes, or a flat sigma change. The flat change
  helps big gaps marginally but does nothing overall, and 17 was already
  settled.
- A late-season home term (no better than the all-season one).
- Rescaling the P4-vs-G5 term: slightly worse, and the tier-offset shadow owns
  it.
- In-season conference offsets: unstable from season to season.
- Scoreboard luck.
- Recent-form momentum: the distance to the close got worse and the half-life
  is already tuned.

## What is left

- September and the big-disagreement games are still information gaps.
  Football availability (injuries, depth charts) is the input that would
  address them. It was ruled out on 2026-12-02 for want of a free, full-FBS
  source, and nothing here changes that.
- The growing solver intercept, 1.2 to 1.9 over four seasons, deserves a
  separate look. The 11-10 test of dropping it was done on 2022-25 results
  alone. The home arm of the shadow will show whether 0.5 points of it is
  noise.
