# College football 2026 regular season: how the picks did, and what to test next

Written 2026-12-08, after the conference championship games. Research only: no
model code was changed.

**Update 2026-12-09:** see `2026-12-09-cfb-weakness-followup.md`. Over a
2023-26 replay, the QBR finding held up and is now one arm of the sealed shadow
`ncaaf-margin-terms-v1`. The scoreboard-luck finding did not repeat and is
dropped.

## Summary for the owner

- **The record looks good. Against the market, it is behind.** The public
  scorecard went 570-216 (72.5%). The market's favourite won 73.5% of the same
  games. By Brier score, the published forecast trailed the market's chance at
  the lock deadline, and the interval excludes zero. The model on its own,
  before it is blended with the market, trailed by twice as much.
- **Our disagreements with the market lost.** When the published pick went
  against the market's favourite, it went 20-35 (36%). The larger the gap
  between our number and the market's, the more often the market was right.
  Across the season, the gap carried no useful information. A best-fit
  combination would actually lean away from it.
- **The market did not come round to us.** It seemed to at first: from the
  first price we stored to kickoff, it moved slightly toward our number. Most
  of that was the first price settling down. Once that is removed, the
  movement is no longer distinguishable from zero.
- **Where we were level:** weeks 6-9 (October), and league games in the ACC,
  American, Big 12, Big Ten, Pac-12 and Sun Belt. **Where we lost most:** the
  first three weeks, P4-vs-G5 games before the blend, picks of away teams, and
  every game where we sat 6+ points from the market. The gap opened again in
  November.
- **Calibration is fine, except at the top.** When the model alone said 90% or
  more, the pick won 87% of the time (69 games), not 94%. The other bands are
  within noise.
- **Of 20 factors tested, two deserve a shadow experiment, and neither is
  proven:**
  1. **The quarterback-quality term looks about twice too large.** After the
     model's QBR adjustment, the team with the better quarterback did worse
     than projected. The market also gives that term about a point less per
     10 QBR. The term points the same way as 82% of our large disagreements
     where it was recorded.
  2. **"Lucky" scorelines.** Teams that outscored their play-by-play efficiency
     over their last three games did worse next time. The market missed this
     too. This differs from the brake the engine already rejected, but it is
     only borderline significant.
- **Everything else is a drop:** rest, byes, travel, altitude, rivalry and
  letdown or lookahead spots, talent, returning production, update speed, home
  field, first-year coaches and weather. Most are already priced by the market,
  had no effect on results, or rest on too few games. Weather could not be
  tested at all: no wind readings were stored.
- **What would move the needle:** September and the large disagreements. Both
  point to information the ratings lack, such as roster news. The data offers
  no shortcut to it.

## Sources and method

- **Record:** `platform26_picks.json` on origin/main (handoff generated
  2026-12-07T18:05Z), `scorecard.sports.ncaaf.recent`. It holds 786 graded
  picks (2 awaiting results are excluded). These are the cards the scorecard
  counts: duplicate cards and FBS-vs-FCS games are already removed. Every pick
  was matched to its locked forecast in the engine database, 786 of 786. The
  database was opened read-only.
- **Forecast columns** come from the engine's `scorecard_locks` payload.
  `predicted_margin` is the model's own home margin. The model-only
  probability is that margin read through sigma 17; locks from October onward
  store this directly, and it agrees with the margin to within 0.006 on
  average. The published probability is the model blended with the market in
  logit space at weight 0.6 (`forecasting.MODEL_WEIGHT`). The QB and tier terms
  are recorded from 2026-10-27 onward.
- **Market:** the no-vig price at the lock deadline, from the scorecard (752
  games). The closing line is from CFBD, the median of DraftKings and Bovada,
  spread and no-vig moneyline (761 games). Line movement uses
  `market_snapshot_ledger.jsonl`, matched by kickoff ±18 h and both team names.
- **Game context:** neutral site, conference game and the full schedule come
  from `hoops_games_cfbd`. Our own Top 25 comes from `poll_rankings`, using the
  edition published before the game. Talent and returning production (PPA
  share) are CFBD snapshots. Travel uses Open-Meteo geocoding of the venue city
  (`hoops_venues`). Temperature comes from `event_context`. Play-by-play
  efficiency and success rate come from `results.play_metrics`: 576 games have
  them.
- **Intervals:** 95%, from a bootstrap of whole game dates (4,000 draws, 1-2,000
  for the factor tables, seed 20261208).
- **Factor tests** use the out-of-sample error of the locked forecast. The
  residual is the actual home margin minus the locked predicted margin. For
  each factor (home minus away) there are four columns:
  - the residual slope;
  - a walk-forward Brier change, where each game is adjusted only by the slope
    fitted on earlier dates, starting from the 151st game;
  - whether the market already prices the factor (closing spread minus our
    margin);
  - whether the market misses it (actual result minus closing spread).
- **Scripts:** `docs/research/2026-12-08-cfb-2026-season-review/`. Run
  `extract.py`, then `analyze.py`, then `supplement.py`, all from the repo
  root. The per-game rows and full outputs carry market prices, so they are
  written outside the public repo, to
  `C:\Platform26Data\research\2026-12-08-cfb-season-review\`.

## 1. Record against the market

| | Games | Hit rate | Brier |
|---|---|---|---|
| Published (blend) | 786 | 72.6% | 0.1861 |
| Model only | 786 | 69.0% | 0.1972 |
| Market at lock | 752 | 73.5% | 0.1774 |

Brier is on the 752 games with a lock price.

- Published minus market: **+0.0087 (+0.0039 to +0.0145)**. Behind.
- Model only minus market: **+0.0198 (+0.0110 to +0.0297)**. Behind.
- Closing price minus lock price: −0.0069 (−0.0145 to −0.0014). The close
  is better still, as expected.
- Margin error: the model missed by 12.56 points on average, the closing
  spread by 11.63 (784 games). Matches the 12-05 score review.

## 2. Agreeing vs disagreeing with the market

| | n | Hit | Expected | Brier vs market |
|---|---|---|---|---|
| Published, same favourite | 697 | 74.3% | 72.5% | +0.0045 (+0.0009 to +0.0082) |
| Published, other side | 55 | 36.4% | 57.9% | +0.0619 (+0.0044 to +0.1139) |
| Model only, same favourite | 659 | 74.4% | 72.0% | +0.0078 (+0.0024 to +0.0136) |
| Model only, other side | 93 | 32.3% | 58.7% | +0.1047 (+0.0521 to +0.1747) |

The public scorecard shows the disagreement split as 19-35 on 54 cards. It
counts selections slightly differently; the reading is the same.

**Does the model add anything on top of the price?** The test is a logistic
fit of the result on the market's logit plus the model's logit difference from
it. The coefficient on the model's difference is the weight results would give
it. Zero means the model adds nothing. The production blend gives the model
0.6.

| | n | Weight on the model's difference |
|---|---|---|
| Season | 752 | **−0.42 (−0.78 to −0.16)** |
| Weeks 1-5 | 208 | −0.54 (−1.23 to −0.19) |
| Weeks 6-9 | 214 | −0.07 (−1.06 to +0.63) |
| Weeks 10+ | 330 | −0.58 (−1.57 to +0.05) |

Negative means that where the model moved off the price, results moved the
other way. Under the owner's rule this is not a reason to give the market more
weight. It says the problem sits in the model, not in the blend.

By the size of the disagreement (model margin minus the lock price read as a
margin through sigma 17):

| Gap | n | Model lean realised, s·(y − market) | Model-only − market Brier |
|---|---|---|---|
| 0-3 pts | 369 | −0.017 (−0.061 to +0.028) | +0.0011 (−0.0018 to +0.0041) |
| 3-6 | 225 | −0.022 (−0.081 to +0.027) | +0.0101 (+0.0005 to +0.0206) |
| 6-10 | 116 | −0.054 (−0.102 to −0.007) | +0.0408 (+0.0243 to +0.0573) |
| 10+ | 42 | −0.084 (−0.183 to −0.029) | +0.1773 (+0.1117 to +0.2556) |

Within 3 points the model is level with the market. Beyond 6 points it loses
clearly. In the 158 games 6+ points apart, the final margin ended at 1.19
times the gap on the market's side of our number. On average, the market was
right and then some.

- **Where these games fall:** 86 were in weeks 1-5. 72 were P4 v P4, 58 G5 v
  G5 and 28 P4 v G5. In 105 the model was on the home side of the price.
- **Teams the model rated above the market most often:** North Texas (6),
  Illinois, Mississippi State (5), then Utah, Ohio, Rutgers, Arkansas and
  Kennesaw State (4).
- **Teams it rated below the market most often:** UCLA (7), then North Dakota
  State, Oklahoma State and LSU (6).

This is the programme-history pattern the engine's 2026-11-11 September note
already found.

## 3. Line movement after our number existed

The question is whether the market moves toward the model between the first
stored price (median 119 h before kickoff) and the last one before kickoff.
This covers 246-258 games with 3+ reads, the first at least 24 h out.

| Measure | Mean move toward the model (probability) |
|---|---|
| First read to last (as `line_movement.py` measures it) | +0.0090 (+0.0025 to +0.0206) |
| Direction from read 1, movement from read 2 to last | **+0.0036 (−0.0019 to +0.0108)** |
| Direction from read 1, movement from a read 12 h+ later to last | +0.0039 (−0.0011 to +0.0108) |
| Lock (60 min out, Odds API) to close (CFBD) | +0.0094 (+0.0044 to +0.0164), cross-source |

The naive figure overstates the movement. When the first read carries a
wobble that later washes out, the model's gap to that read is partly the
wobble itself. Any number independent of it then "sees" the market come
toward it. Measuring the movement from a later read removes this, and what
is left includes zero. The share of the model's gap the market closed (naive
regression) is 0.18 (0.09 to 0.32): an upper bound, not a finding.

The lock-to-close row compares two different feeds, so it carries the same
problem and should not be quoted. **Reading: no evidence the market follows
the model.** This agrees with the 12-04 note.

## 4. Splits

All on the 752 lock-priced games. Brier differences are minus the market, so
positive means the market was better.

| Split | Group | n | Published hit | Model only − market | Published − market |
|---|---|---|---|---|---|
| Week | 1-3 | 97 | 81.4% | +0.0652 (+0.0372 to +0.0992) | +0.0105 (+0.0020 to +0.0296) |
| | 4-5 | 111 | 75.7% | +0.0312 (+0.0154 to +0.0549) | +0.0280 (+0.0029 to +0.0579) |
| | 6-9 | 214 | 65.9% | **+0.0015 (−0.0074 to +0.0107)** | +0.0002 (−0.0054 to +0.0060) |
| | 10-12 | 185 | 67.0% | +0.0142 (+0.0080 to +0.0236) | +0.0071 (+0.0034 to +0.0136) |
| | 13-15 | 145 | 75.9% | +0.0146 (+0.0049 to +0.0288) | +0.0073 (+0.0012 to +0.0161) |
| Tier | P4 v P4 | 336 | 63.1% | +0.0127 (+0.0059 to +0.0209) | +0.0099 (+0.0034 to +0.0195) |
| | P4 v G5 | 71 | 95.8% | +0.0417 (+0.0040 to +0.0854) | +0.0046 (−0.0066 to +0.0206) |
| | G5 v G5 | 345 | 74.8% | +0.0221 (+0.0106 to +0.0367) | +0.0083 (+0.0013 to +0.0163) |
| Game type | Conference | 561 | 68.3% | +0.0124 (+0.0059 to +0.0196) | +0.0083 (+0.0028 to +0.0156) |
| | Non-conference | 191 | 81.2% | +0.0414 (+0.0171 to +0.0622) | +0.0098 (−0.0011 to +0.0177) |
| Market favourite's chance | 50-60% | 170 | 52.9% | +0.0141 (+0.0021 to +0.0276) | +0.0098 (−0.0004 to +0.0215) |
| | 60-75% | 267 | 66.7% | +0.0229 (+0.0136 to +0.0337) | +0.0111 (+0.0041 to +0.0189) |
| | 75-90% | 230 | 81.7% | +0.0144 (+0.0005 to +0.0290) | +0.0062 (−0.0022 to +0.0139) |
| | 90%+ | 85 | 96.5% | +0.0359 (+0.0049 to +0.0674) | +0.0056 (+0.0007 to +0.0102) |
| Our pick | Market favourite | 697 | 74.3% | +0.0163 (+0.0077 to +0.0274) | +0.0045 (+0.0010 to +0.0082) |
| | Market underdog | 55 | 36.4% | +0.0641 (+0.0092 to +0.1125) | +0.0619 (+0.0044 to +0.1140) |
| Venue | Home pick | 460 | 73.9% | +0.0092 (+0.0041 to +0.0151) | +0.0052 (+0.0009 to +0.0105) |
| | Away pick | 277 | 67.9% | +0.0391 (+0.0191 to +0.0628) | +0.0150 (+0.0037 to +0.0268) |
| | Neutral | 15 | 66.7% | −0.0128 (−0.0503 to +0.0237) | −0.0024 (−0.0278 to +0.0271) |
| Our Top 25 | Both ranked | 50 | 66.0% | +0.0195 (−0.0042 to +0.0475) | +0.0126 (−0.0073 to +0.0349) |
| | One ranked | 177 | 76.3% | +0.0157 (+0.0012 to +0.0334) | +0.0061 (−0.0005 to +0.0124) |
| | Neither | 517 | 70.4% | +0.0214 (+0.0131 to +0.0311) | +0.0092 (+0.0036 to +0.0165) |

League games only, model-only minus market Brier:

| League | Games | Model-only − market |
|---|---|---|
| ACC | 72 | +0.0001 |
| American | 54 | +0.0044 |
| Pac-12 | 28 | +0.0020 |
| Big Ten | 80 | +0.0067 |
| Big 12 | 70 | +0.0096 |
| Sun Belt East | 21 | +0.0112 |
| Sun Belt West | 21 | −0.0026 |
| Conference USA | 38 | +0.0066 |
| Mountain West | 40 | +0.0208 (+0.0041 to +0.0391) |
| Mid-American | 51 | +0.0287 (+0.0093 to +0.0550) |
| SEC | 72 | +0.0315 (+0.0042 to +0.0662) |

All intervals for the first eight leagues include zero.

Readings:

- **Early season is the largest loss.** The model alone was 0.065 behind in
  weeks 1-3. The blend hid most of it: the published hit rate was 81%.
- **October was level.** The gap reopened in November, so the "parity from
  October" seen in the 11-10 replay did not hold through the end of the season.
- **Home teams fell short late in the season.** Their mean residual in weeks
  10-12 was −3.1 points (descriptive). Over the season the home-field residual
  is −0.6 (−2.2 to +0.9), so no change follows (see factor 15).
- **Away picks and underdog picks** are where the published blend lost most.

## 5. Calibration

| Band (pick side) | Model only: n, expected → actual | Published | Market at lock |
|---|---|---|---|
| 50-60% | 207, 55.1 → 50.7 | 173, 54.9 → 54.3 | 170, 55.3 → 58.2 |
| 60-70% | 194, 65.2 → 67.5 | 210, 64.7 → 65.7 | 177, 65.0 → 64.4 |
| 70-80% | 160, 75.1 → 73.8 | 153, 75.1 → 75.2 | 172, 74.7 → 74.4 |
| 80-90% | 122, 85.1 → 86.9 | 132, 84.6 → 87.1 | 148, 84.3 → 87.8 |
| 90%+ | **69, 94.2 → 87.0** | 84, 94.6 → 90.5 | 85, 93.3 → 96.5 |

Calibration slopes (1 = right, below 1 = too confident):

| | Season | Weeks 1-5 | Weeks 6+ |
|---|---|---|---|
| Model only | 0.92 (0.75 to 1.10) | 0.80 (0.52 to 1.08) | 0.98 |
| Published | 0.98 | 0.92 | 1.01 |
| Market | 1.10 | **1.41 (1.10 to 1.75)** | 0.99 |

Actual margin on predicted margin: slope 0.93 (0.80 to 1.05).

Nothing here reaches significance for the model. The 90%+ band is the one to
watch. In September the market itself was *under*-confident; ours was not.
Sigma was already tested (17 is best, 11-10 note), so this is not a candidate.

## 6. Factor tests

Each factor is oriented home minus away. The slope is in points of home margin
per unit, fitted through the origin on the locked forecast's residual. "Market
has it" is closing spread minus our margin; "market misses it" is actual
minus closing spread.

| # | Factor | n (non-zero) | Residual slope | Walk-forward Brier | Market has it | Market misses it |
|---|---|---|---|---|---|---|
| 1 | QBR gap, per 10 QBR (in model at 1.26) | 312/313 | **−1.47 (−3.09 to −0.12)** | −0.0000 (−0.0139 to +0.0096), n=145 | −1.06 (−1.38 to −0.83) | −0.40 (−2.06 to +0.85) |
| 2 | Scoreboard luck: last-3 points beyond EPA, per 10 pts | 410 | **−2.28 (−4.80 to −0.10)** | −0.0004 (−0.0055 to +0.0047), n=224 | +0.03 (−0.44 to +0.67) | **−2.31 (−4.92 to −0.02)** |
| 3 | Letdown (beat our Top 25, now vs unranked) | 50 | −3.42 (−7.84 to +0.35) | −0.0008 (−0.0024 to +0.0006) | +0.13 (−0.96 to +1.32) | −3.55 (−7.73 to −0.21) |
| 4 | Off a bye (13+ days) | 90 | +3.67 (+0.32 to +8.23) | +0.0003 (−0.0009 to +0.0016) | +0.91 (+0.15 to +1.56) | +2.76 (−0.57 to +7.15) |
| 5 | Visitor at altitude (1,500 m+) | 21 | +7.40 (+2.30 to +13.35) | +0.0001 (−0.0032 to +0.0039) | +1.42 (−0.67 to +4.19) | +5.98 (+0.91 to +10.89) |
| 6 | Update speed: last-3 residual, per 10 pts | 601 | +1.01 (+0.00 to +1.92) | +0.0019 (−0.0008 to +0.0045) | +0.62 (+0.31 to +1.03) | +0.39 (−0.72 to +1.22) |
| 7 | Talent composite (z) | 725 | +1.16 (−0.33 to +2.63) | +0.0006 (−0.0014 to +0.0028) | +0.85 (+0.32 to +1.41) | +0.32 (−0.84 to +1.46) |
| 8 | Returning production (PPA share) | 706 | +0.56 (−2.36 to +3.49) | +0.0000 (−0.0007 to +0.0006) | +1.47 (+0.65 to +2.28) | −0.91 (−3.63 to +1.94) |
| 9 | Rest days (capped 7-14) | 208 | +0.32 (−0.20 to +0.95) | **+0.0010 (+0.0002 to +0.0022)** worse | +0.13 (+0.02 to +0.23) | +0.19 (−0.31 to +0.79) |
| 10 | Short week (≤5 days) | 4 | too few | | | |
| 11 | Travel, per 1,000 mi | 711 | −0.12 (−1.58 to +1.29) | +0.0006 (−0.0006 to +0.0019) | −0.87 (−1.38 to −0.32) | +0.75 (−0.54 to +2.06) |
| 12 | Rivalry week, toward the favourite | 60 | −0.40 (−10.36 to +2.87) | +0.0012 (+0.0000 to +0.0035) worse | −1.69 (−4.36 to −0.98) | +1.30 (−7.46 to +4.23) |
| 13 | Lookahead (our Top 25 opponent next) | 137 | −0.19 (−3.48 to +2.20) | +0.0001 | +0.17 | −0.36 |
| 14 | Lost last week | 346 | −0.35 (−1.76 to +1.11) | +0.0003 | −0.48 (−0.93 to −0.08) | +0.13 |
| 15 | Home field (non-neutral) | 769 | −0.59 (−2.24 to +0.94) | +0.0008 (−0.0003 to +0.0022) | −1.15 (−1.68 to −0.55) | +0.56 (−0.90 to +1.97) |
| 16 | Cross-tier (P4 minus G5) | 87 | +1.70 (−4.89 to +5.99) | −0.0001 (−0.0002 to −0.0000) | +1.00 (−2.05 to +3.06) | +0.71 (−3.36 to +3.25) |
| 17 | QB change flag (in model at −1.2) | 128 | +0.41 (−2.29 to +3.93) | +0.0011 (−0.0003 to +0.0056) | +0.07 | +0.34 |
| 18 | Predicted-margin scale, per 10 pts | 784 | −0.77 (−1.92 to +0.43) | −0.0000 | −0.88 (−1.31 to −0.39) | +0.12 |
| 19 | First-year head coach (CFBD hire date ≥ 2025-11-01; 34 programmes) | 280 | −1.15 (−3.84 to +1.36) | not run | | −0.56 (−3.03 to +1.79) |
| 20 | Heat (85°F+) / cold (<40°F) | 8 / 2 | too few | | | |

Additional cuts:

- **Talent by part of the season:** weeks 1-5 +2.24 (−0.38 to +4.42); weeks
  6-9 −0.47; weeks 10+ +0.77.
- **First-year coaches by part of the season:** weeks 1-5 +2.18 (−0.41 to
  +4.35), against the market +2.73 (+0.97 to +4.47). Weeks 6+ −2.68 (−5.99 to
  +0.80). This is the opposite of the engine's 11-11 lead in September, and
  the halves cancel.
- **QBR descriptive:** on the same 313 games, halving the QBR term changes
  Brier by −0.0025 (−0.0049 to −0.0001). Removing it changes Brier by −0.0041
  (−0.0089 to +0.0006). Both are in-sample with one parameter each, so neither
  is a test.

**Multiple testing.** About 20 factors were tested, so one interval excluding
zero is expected by chance. None of them improved walk-forward Brier with an
interval excluding zero. Two made it significantly worse: rest days and
rivalry week. Nothing qualifies for direct application under the owner's rule.

## Ranked shortlist

1. **Shrink the QBR term (half size). Pre-register a shadow experiment.**
   - **Evidence.** After the production QB adjustment, the residual runs −1.47
     points per 10 QBR (CI excludes zero, 313 games from 10-27). The implied
     total coefficient is about −0.2 (−1.9 to +1.1), against 1.26 in
     production. The market gives 1.06 points less per 10 QBR than we do.
     Where the term was recorded, it pointed the same way as 82% of the 39
     large disagreements.
   - **Why it is not applied.** The walk-forward has only 145 games and is
     flat. The term won its place on a 2023-26 leave-one-season-out test (Brier
     −0.0017), so the two pieces of evidence disagree.
   - **Next step.** Shadow `qbr-half-v1` in the engine: production margin minus
     0.063 × QBR gap, paired against production on every lock from week 1 of
     2027. Before sealing, re-run the engine's 2023-25 QB walk-forward against
     the closing line, not only results. Also confirm what supplies QBR after
     the LegacyFeed switch, since adjusted QBR is an LegacyFeed statistic.
2. **Scoreboard luck over the last three games. Pre-register a shadow
   experiment.**
   - **Evidence.** A team that beat its play-by-play efficiency by 10 points a
     game over its last three underperforms the projection by 2.3 next time
     (−4.80 to −0.10). The market does not price this (+0.03), and it misses
     the effect against the close (−2.31, −4.92 to −0.02).
   - **Why it is not applied.** The walk-forward is flat on 224 games, and
     both intervals barely clear zero.
   - **How it differs from the rejected brake.** The EPA brake
     (`football_epa.py`, 2024-25) pulled every game's margin inside the rating.
     It failed because FCS routs saturate EPA. This is a game-level term on top
     of the rating, measured on FBS-vs-FBS only.
   - **Next step.** First, a multi-season walk-forward on the stored plays and
     closing lines (the brake test already ran on 2024-25 plays). If that is promising,
     seal `ncaaf-scoreboard-luck-v1` before week 1. Score it on disagreement
     Brier and the closing line, not on hit rate.
3. **Letdown spot. Drop.** Results and the close both lean the hypothesised
   way, but on 50 games. The engine's 2021-26 test with a stricter definition
   (84 games) found −0.8 ±1.7, and the walk-forward is flat.
4. **Off a bye. Drop.** The residual interval just excludes zero, but the
   market already prices about a point of it. The walk-forward is flat, and the
   engine's 09-27 multi-season test of rest and byes found nothing.
5. **Visitor at altitude. Drop.** 21 games. The engine's 2021-26 test (175
   games) found −0.5 ±1.2.
6. **In-season update speed. Drop.** The model may under-react slightly
   (+1.0 per 10 points of recent residual). The market prices it, the
   walk-forward got worse, and the 120-day half-life was tuned across 2023-26.
7. **Talent composite. Drop.** No in-season residual. It is already in the
   preseason prior, and the market prices it. The September rework was tested
   and rejected on 11-11.
8. **Returning production. Drop.** No residual, and the market weights it more
   than results justify.
9. **Rest days and short weeks. Drop.** Walk-forward significantly worse;
   short weeks had 4 games.
10. **Travel and time zones. Drop.** No residual. The market shades it, and
    results do not.
11. **Rivalry week. Drop.** The market shades favourites by 1.7, results do
    not, and the walk-forward got worse.
12. **Lookahead, lost last week. Drop.**
13. **Home field. Drop** (no new term). The market gives home teams 1.15 points
    less than we do. Results sit in between and include both. This matches the
    11-10 and 12-05 notes.
14. **Cross-tier offset. Nothing new.** The registered tier-offset shadow
    already covers it.
15. **QB change flag. Drop** (keep the production term as it is).
16. **First-year head coach. Drop for now.** The 2026 halves point in opposite
    directions. A dated history is now cheap: CFBD `/coaches` with a year range
    is one call. Re-test it as a preseason input when that history is stored,
    not before.
17. **Weather. Drop for win probability.** No wind readings and 97 temperatures
    were stored, and the engine's 2021-26 test found nothing on margins. If
    totals become a goal, store Open-Meteo forecasts (free, keyless) at the lock
    deadline for a season first.
18. **Margin scale and sigma. Drop.** The 90%+ band ran hot on 69 games, but
    the slope is 0.93 (0.80 to 1.05), and sigma was settled on 11-10.

## What this does not answer

- The two largest losses are September and the games 6+ points off the
  market. The engine's 11-11 note and section 2 above put both down to
  information the ratings never see: camp, depth charts, injuries and staff.
  No factor in this database closes that gap. The one source that would
  (football availability) was ruled out on 2026-12-02, because no free, current,
  full-FBS feed exists.
- QB and tier terms were only recorded on locks from 10-27 onward. That
  limits factors 1 and 17 to the second half of the season.
- All of this is one season. Factors 1 and 2 need the multi-season check
  before sealing, because a single season of 750 games cannot separate a
  2-point effect from noise.
