# Line movement after the forecast, and games graded twice (2026-12-04)

## Did the market come around?

Question: after Matchday's locked forecast exists, does the market's price for
the picked side move toward Matchday's number more often than away from it?
This is a grading check on the model, not a betting record. It is published
on the Scorecard as "Did the market come around?", with the not-gambling-advice
link beside it.

Method (`line_movement.py`):

- Rows: graded scorecard picks (`engine_picks.json`) that carry
  `forecast_generated_at`. The engine exports it as of Matchday Terminal Engine commit 9055aac.
- Prices: moneyline no-vig probabilities from `market_snapshot_ledger.jsonl`.
- Matching: competition, kickoff within 18 hours, and both names compatible in
  either orientation. The match must be unique.
- Window: only snapshots in `forecast_generated_at <= observed < kickoff`,
  from one source per game (the source with the most snapshots in the window,
  ties broken by name). At least two snapshots are needed.
- Toward = (last − first) × sign(model − first), in probability points.
- CI: game-day block bootstrap, 2,000 draws, seed 20261204.
- The block is not shown below 30 games.

Results on 2026-12-04:

| Sport | Games | Toward | Away | Mean move | 95% range | 5+ pts apart |
|---|---|---|---|---|---|---|
| NCAAM | 360 | 35.0% | 35.6% | +0.06 pts | −0.2 to +0.3 | +0.1 pts (167 games) |
| NCAAF | 147 | 34.0% | 34.0% | +0.16 pts | 0.0 to +0.4 | +0.3 pts (65 games) |

Reading: no evidence either way yet. The market moves toward and away from
Matchday about equally. The football range touches zero, so it is not a
finding. Do not describe either sport as "the market follows Matchday".
Re-read it once each sport has several hundred more games. The basketball
sample grows fastest.

Why only post-forecast movement: a move before the forecast existed was public
information the model could have absorbed. Crediting it would reward copying
the market (see the beat-the-market rule).

## Games graded twice

Symptom: the same game appeared twice on the Scorecard and counted twice in
the record.

Causes found:

- Neutral-site games listed home/away reversed.
- 05:00Z date-only placeholder kickoffs next to the real tip time.
- TV time moves.
- Feed spellings that no prefix rule reaches: Hawai'i/Hawaii, Southern
  Miss/Southern Mississippi, App State/Appalachian State, Massachusetts/UMass,
  Oregon St, LIU/Long Island University.

Fix, in three layers:

1. Engine (`matchday_engine/scorecard.py`, Matchday Terminal Engine commit 376c864): `one_card_per_game`
   also joins two graded rows within 90 minutes when a name-compatible team
   scored the same points against an opponent who scored the same. A shared
   first word alone never joins rows: Florida and Florida Atlantic stay apart.
2. Engine lock: `_counted_twin` blocks a second lock (existing).
3. Site: `check_handoff_integrity.duplicate_games` runs in the Sunday ship and
   in the daily refresher (`refresh_engine_scorecard.merge_scorecard`). It
   refuses any scorecard with two graded rows of one game within 36 hours.
   A row is a duplicate when both teams are compatible, or when one team is
   compatible and the final is identical. The refresher's shrink guard allows
   exactly the number of duplicates the engine reports removing.

Effect: 70 cards were dropped from the published record, every one verified
as a twin. Football is now 562–214 (776 graded) and basketball 1270–355
(1,625 graded).
