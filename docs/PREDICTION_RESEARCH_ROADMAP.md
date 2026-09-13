# Matchday prediction research roadmap

> **Retired sports (2026-09-13).** Matchday now covers college football and men's
> college basketball only. Entries below about soccer, NFL, NBA, MLB and NHL -- and the
> football-data.org, API-Football, BALLDONTLIE, Sportmonks, Big Balls and nflverse
> providers -- are kept as the historical compliance record; none of those providers is
> called any more.

Status: active research contract

Date: 2026-07-29

Objective: produce the most accurate, calibrated, transparent sports forecasts Matchday can
support with lawfully acquired data, while making no promise that forecasts will beat a market
or prevent financial loss.

## Product claim

Matchday estimates event probabilities and explains their evidence. It does not know the future,
guarantee profit, provide personalized financial advice, or make a wager safe. "Beat the market"
is a research hypothesis that must remain unclaimed unless a frozen prospective evaluation shows
sustained out-of-sample skill after fees and uncertainty.

The safest public wording is:

> Matchday provides probabilistic sports analysis, uncertainty, and an auditable record. If you
> choose to wager, you can lose the entire amount. No forecast makes gambling safe.

## Current-state finding

`fetch_data.py::predict()` is a documented heuristic baseline. It hand-weights record, margin,
form, class/talent, rank, SRS, Elo, rest, injuries, H2H, weather, and anomalies. When odds are
available it normally blends roughly 30-60% consensus market probability into the displayed
forecast. This is useful as a conservative production baseline, but it creates two distinct models
that must never be conflated:

- **Independent Matchday:** call the predictor without markets; eligible to test whether Matchday
  adds information beyond a market.
- **Market-informed Matchday:** blend model and consensus; potentially better calibrated, but not
  evidence that Matchday independently beat public opinion.

The existing MFTI protocol, immutable pick locks, Brier/log-loss tooling, and market audit are the
right foundations. The next step is a point-in-time training corpus and a separate learned challenger.

## Forecast data contract

For every event, append an immutable forecast receipt before lock containing:

- canonical event, competition, season, participants, venue, start time, and outcome definition;
- `observed_at`, `forecast_at`, `lock_at`, provider timestamps, and feature freshness;
- raw authorized input references or hashes plus the exact derived feature vector;
- source/license identifiers, missingness flags, and data-quality status;
- independent probability, market-informed probability, and model/version identifiers;
- opening and latest-prelock no-vig market snapshots when licensed, never a post-lock substitute;
- predicted outcomes, uncertainty interval, scenario probabilities, and explanation contributions;
- final result and grading rule, appended later without rewriting the forecast.

No training row may use a value first known after `forecast_at`. Historical backfills must reproduce
what was knowable then; otherwise the field is marked unavailable rather than filled from hindsight.

## Baselines every model must face

Evaluate all baselines on exactly the same eligible events:

1. League/base-rate plus home advantage.
2. Elo-only, trained chronologically.
3. Current independent Matchday heuristic.
4. Opening no-vig consensus.
5. Latest licensed prelock no-vig consensus.
6. Current market-informed Matchday heuristic.
7. Learned Matchday challenger, independent and market-informed variants reported separately.

The closing/prelock consensus is the primary forecasting benchmark. Accuracy alone is not enough:
a model that says 99% too often can pick more winners while being dangerously worse.

## Evaluation protocol

- Split chronologically by season/week. Never random-shuffle games across time.
- Use rolling-origin training: train on the past, predict the next untouched block, then advance.
- Tune features/hyperparameters only inside each training window. Keep a final confirmatory period
  untouched until the design is frozen.
- Evaluate sports and competitions separately before considering any pooled model. Outcome and
  scoring processes differ too much for one unexplained universal weighting system.
- Report multiclass Brier score, log loss, ranked probability score for ordered outcomes where
  appropriate, calibration intercept/slope, reliability plots, sharpness, and interval coverage.
- Report favorite accuracy only as a descriptive metric. Report ROI only as a fragile downstream
  simulation including timestamped executable price, vig/fees, liquidity, limits, voids, and slippage.
- Use paired block bootstrap confidence intervals by event/date and report sample sizes. Do not
  promote a feature because one season or competition was favorable.
- Segment results by sport, competition, horizon, probability band, season phase, favorite/underdog,
  data quality, and lineup/availability certainty.
- Check drift and recalibrate prospectively. Calibration fitted on the evaluation period is leakage.

## Feature research loop

For each candidate family in `OPEN_METRICS_SOURCE_REGISTRY.md`:

1. Write the hypothesis and expected direction before looking at final test results.
2. Verify license, provenance, historical depth, timestamp integrity, and live availability.
3. Implement the simplest reproducible formulation and a missingness indicator.
4. Compare univariate stability and redundancy only within training data.
5. Add it to a regularized logistic/multinomial baseline before trying a more flexible model.
6. Run rolling ablation: learned model with and without the family on identical events.
7. Inspect calibration, permutation importance on held-out folds, and failure segments.
8. Retain it only if improvement is stable, explainable, and available before lock.

Start with regularized generalized linear models and well-constrained gradient-boosted trees. Avoid
neural networks until the corpus is large enough to justify their variance and reduced transparency.
The model must support probability calibration and feature-attribution receipts.

## Promotion gate

A challenger is not user-facing until a versioned research specification is frozen and it:

- improves proper-score loss over the current independent baseline on prospective data;
- does not materially worsen calibration or any major competition/data-quality segment;
- survives feature ablation and plausible timestamp/leakage audits;
- has confidence intervals and a sample size defined prospectively by power analysis;
- continues to operate honestly when lineups, injuries, weather, or market data are missing;
- is reviewed for source compliance, grading correctness, and reproducibility.

Beating the licensed prelock consensus is a higher, separately reported bar. Failure to beat it is
not hidden. A market-informed model may be promoted for accuracy while being explicitly labeled as
market-informed.

## Transparency shown with every prediction

- exact event and outcome definition;
- independent versus market-informed label;
- probability distribution, not only a pick;
- calibration band such as "historically, forecasts in this band occurred X% of the time," with N;
- uncertainty/scenario range and the most important missing information;
- data freshness, sample depth, model version, and lock time;
- top evidence for and against the selected outcome;
- market disagreement without terms like "lock," "safe bet," or "guaranteed edge";
- permanent post-event grade and accessible historical scorecard.

MFTI should remain a forecast-trust/readiness measure unless prospective validation proves that it
adds information. It must not be presented as another probability or quietly alter a pick.

## Responsible-use section

Prefer **Risk & Market Context** or **Responsible Play** over "Sports Money." The section should
educate without creating an impression that Matchday can protect a person from loss.

Ship only after product/legal review, with these principles:

- The default action is **no wager**; abstention is a valid outcome when uncertainty swallows an edge.
- Explain implied probability, vig, fees, variance, liquidity, and why a good forecast can still lose.
- Do not provide personalized stake sizes, credit, deposits, bet execution, affiliate urgency, loss-
  chasing prompts, streak celebrations, or promises of income.
- If offering a voluntary planning tool, let the user set a hard entertainment-loss limit and time
  limit before viewing market context. Keep it local/private where possible; never raise the limit
  in response to losses.
- Include pause/cooling-off and self-exclusion guidance; never encourage borrowing or chasing.
- Prominently link US users to the National Problem Gambling Helpline, currently call/text
  **1-800-MY-RESET**, with 24/7 resources: https://www.ncpgambling.org/help-treatment/about-the-national-problem-gambling-helpline/
- State that only money remaining after living expenses and savings needs is risk capital. The CFTC
  gives the same core warning for event contracts: https://www.cftc.gov/LearnandProtect/PredictionMarkets
- Treat age, jurisdiction, accessibility, privacy, and vulnerable-user review as release blockers.

## Delivery order

### Phase 0 — integrity first

Build the append-only point-in-time feature/forecast schema, stable event identities, grading rules,
source metadata, and missingness/freshness tracking. Freeze the evaluation protocol.

### Phase 1 — honest baseline scorecard

Run league prior, Elo, current independent heuristic, current hybrid, and licensed no-vig market on
identical locked events. Publish coverage and calibration before headline accuracy.

The frozen baseline evaluator is implemented. It adds raw and calibrated Elo separately, derives
the league prior only from grades known at each target lock, and reports pairwise scores on identical
fixtures with competition-week bootstrap intervals. It remains in evidence collection: most sports
do not have every candidate, and the all-model review threshold is 256 common games across 16 common
time blocks.

### Phase 2 — learned challengers by sport

Begin with NFL because nflverse supplies deep, explicitly licensed play-by-play; then use licensed
box-score-derived basketball features; college feeds; soccer with coverage-aware event features;
and MLB historical validation plus licensed live inputs. NHL is explicitly outside the current
expansion scope. Each included sport gets its own feature contract and model card.

The basketball box-score challenger contract is implemented. Complete paired boxes generate
point-in-time adjusted efficiency, shooting, possession, tempo, and context features, with each
date block sealed before history updates. Expanding out-of-sample tests compare the full model to
chronological Elo and to removal of every feature family. No authorized historical box export is
bundled, so it remains an unrun zero-weight research path until licensed NBA/NCAAM inputs are supplied.

The College Football challenger contract is implemented next. Authorized completed-game metadata,
paired advanced game rows, and availability-declared talent snapshots generate prior-week-only PPA,
success, explosiveness, opponent-adjusted, talent, and context features. Full season-week blocks are
sealed before updates and every family receives an out-of-sample ablation against chronological Elo.
No authorized multi-season advanced-game export is bundled, so there is no performance claim and
the path remains unrun with production weight zero.

The selective-coverage soccer challenger contract is also implemented. Official StatsBomb Open Data
match and event files generate regulation-only xG strength, shot quality, possession/territory,
pressure, set-piece, prior-lineup-continuity, and context features. A regularized three-way residual
model is evaluated chronologically against both a goal-rate Poisson baseline and three-way Elo, with
match-date-block ablations. Open Data coverage is not a live feed and no competition/season corpus is
bundled into the repository, so this remains an unrun, attribution-bound, zero-weight research path.

The MLB historical challenger is implemented and validated on official Retrosheet 2020–2025 event
and game-log archives. It produced 9,090 out-of-sample forecasts across 683 sealed date blocks. A
lean run-strength model using only Pythagorean strength and run differential per game improved log
loss from Elo's `0.686457` to `0.682207`, with a paired 95% interval of
`[-0.007292, -0.001244]`. Those inputs can be reconstructed from the licensed live standings totals,
so the frozen model now attaches a prospective MLB challenger probability to eligible fixtures.
Other tested historical families failed their ablation gates, while confirmed starters, lineups,
and bullpen availability lack an authorized timestamped live source. All therefore remain excluded;
the attached challenger has production weight zero until its prospective gate is reviewed.

The prospective bridge is now implemented rather than leaving that review as a paper requirement.
Each eligible MLB fixture attaches the frozen run-strength shadow before the official pregame lock;
the shadow probability, model version, training cutoff, and missing-personnel declaration are then
preserved in the append-only forecast ledger. `mlb_prospective_scorecard.py` grades the shadow and
official forecast on the same settled fixtures with deterministic game-date-block uncertainty.
Review remains disabled until at least 500 eligible games across 30 game-date blocks are available.

`mlb_model_promotion.py` is the controlled production boundary. The checked-in policy remains at
zero while evidence is collecting. A future non-zero policy must reference a hash-verified frozen
report, show lower prospective log loss and Brier score than the official model, have a paired
log-loss interval entirely below zero, and include a named timestamped manual review. Even then,
the first stage is capped at 10% weight and a three-percentage-point adjustment and cannot flip the
official winner. The raw shadow stays zero-weight in the research ledger so its evaluation remains
independent of the promoted blend.

Authorized research evidence is now delivered to the expanded matchup view instead of remaining
dormant in local artifacts. CI builds/restores the derived nflverse team profile before fixture
refreshes, NCAAF continues to use its configured CFBD tier, and a post-fetch local population step
updates even cached fixtures without another provider call. The panel exposes source, season/
freshness, coverage, team metrics, and available NFL/MLB shadow probabilities. It labels failed/
unvalidated challengers as zero-weight and does not alter the official forecast before promotion.

### Phase 3 — transparent shadow deployment

Generate learned predictions invisibly alongside production for a full prospective window. Capture
every forecast and revision. Do not cherry-pick examples into the public UI.

The first NFL challenger entered this phase on 2026-07-29 after a 2021–2025 expanding-window test.
It did not clear the promotion gate: its small log-loss difference from Elo was statistically
indistinguishable from zero and its Brier score was worse. It remains zero-weight shadow research;
this negative result is part of the permanent model record rather than a result to tune away.

A prior-only quarterback extension was evaluated next. It used the most recent observed primary
passer and only that player's earlier games, never the target game's actual starter. Its paired
ablation interval also included no improvement, so it remains an uncertainty/provenance receipt
rather than an accepted production feature. A future availability feed must provide timestamped
pregame status before actual starter changes can be tested honestly.

The availability intake contract is implemented, but no provider is assumed. It accepts only
explicitly authorized, source-referenced observations recorded before kickoff, rejects LegacyFeed-origin
and retrospective records, and preserves updates in a separate hash-chained ledger. Availability
is currently receipt-only with a zero probability adjustment. A licensed source and enough frozen
pregame history are still required before any QB, offensive-line, or injury effect can be trained.

Chronological Elo calibration was the first component to clear a research gate: it improved both
proper scores over raw Elo across 844 out-of-sample forecasts, and the paired week-block interval
for log-loss improvement excluded zero. It is eligible only for a prospective shadow window. The
advanced-feature residual model did not beat calibrated Elo and remains rejected for production.

The prospective protocol is now frozen before the 2026 evidence window. It evaluates only unique,
verified pregame locks from the tamper-evident ledger, uses the latest appended correction for a
settled result, excludes ties, and compares all three NFL probabilities on identical fixtures.
Formal review requires at least 256 eligible games across 16 kickoff-week blocks. The evaluator
reports exclusions and paired week-block intervals and cannot change production weights.

The market benchmark contract is also implemented. Authorized pregame snapshots are margin-removed,
hash-chained, and reconstructed as captured-opening, lock-time, and closing consensus using actual
recording cutoffs. Matchday and each market stage are scored on the same settled fixtures. No odds
provider is assumed or scraped: useful coverage begins only after an approved provider/export is
configured and snapshots are collected prospectively.

### Phase 4 — controlled promotion

Promote only the frozen winner, preserve the replaced model in the scorecard, and add drift alerts,
rollback, and scheduled recalibration. Add Responsible Play content separately from prediction
promotion so safety messaging is not contingent on model performance.
