# Games graded twice on the public scorecard (2026-12-03)

**Status:** installed 2026-12-03 (engine main `cf3c2d7`, copied into `Desktop\MatchdayEngine`;
the replaced file was identical to engine main `8c86fcc`). The public record
corrects at the next scorecard export. Release note 1203K.
**Found by:** the new `record.csv` download (Build 1203H), which lists every
graded pick on one line each, made the same game visible twice.

## What is wrong

The published graded record counts some games twice. The second copy is the
same game under another id, so both copies are graded and both enter the
record, the calibration bands and the agreement split.

| | Duplicate graded pairs | Extra cards' W–L | Published | Without the copies |
|---|---|---|---|---|
| Football | 6 | 2–4 | 575–222 (72.1%) | 573–218 (72.4%) |
| Basketball | 58 | 44–14 | 1303–359 (78.4%) | 1259–345 (78.5%) |

Measured on `engine_picks.json` → `scorecard.sports.*.recent` on origin/main,
2026-12-03. Every pair has the identical final score, so none is two real games.

In two football pairs the copies picked **opposite** teams
(Arizona State–Kansas and Virginia–West Virginia, both 2026-09-19), so the record
holds a win and a loss for the same game.

The effect on the headline numbers is small and in the model's favour once
removed, but the record is published as one locked card per game, and it is not.

## Why it happens

The engine already removes duplicate copies at counting time
(`matchday_engine/scorecard.py`, `one_card_per_game`, used by `performance()`), and
blocks a second lock before it is written (`_counted_twin`). Both rely on
`same_game`, which required:

1. home = home **and** away = away, and
2. kickoffs within **90 minutes**.

Two kinds of copy fail that test:

- **Home and away reversed.** For a neutral-site game the feeds disagree on who
  is at home: Notre Dame at Villanova (played in Italy) is also Villanova at
  Notre Dame. 13 of the 58 basketball pairs and 2 of the 6 football pairs.
  The price lookup (`_odds_twin_id`, fixed 2026-12-01) already accepted either
  order; the duplicate check did not.
- **A different kickoff.** A card made while the time was unannounced sits at
  midnight Eastern (05:00Z), 19–22 hours before the evening tip; most of the
  basketball pairs are this. Television moves do the same in football:
  Georgia Tech at Georgia 17:00 → 20:30Z, Oregon State at Fresno State 00:00 → 03:00Z.

## The fix (installed 2026-12-03)

Engine main, commit `cf3c2d7`. `same_game` now:

- accepts either home/away order;
- treats the same pairing within **36 hours** as one game (two teams never
  meet twice inside a day and a half);
- beyond the old 90 minutes, uses a strict name match: a prefix that continues
  with a school qualifier is refused, so "Virginia" never stands for
  "Virginia Tech Hokies" when both could face the same opponent in one
  holiday tournament.

Other callers of `_names_agree` (price matching, forecasts) are unchanged.

**Checks**

- Engine test suite: 937 tests pass, including six new ones built from the real
  cases (neutral-site reversal, the 05:00Z placeholder, a TV move, a rematch six
  days later staying separate, Virginia vs Virginia Tech staying separate).
- Read-only replay on the live `scorecard_locks` (5,558 rows): the new rule
  stops counting 8 football and 64 basketball duplicate events, adds none, and
  every dropped card has exactly one remaining twin with the same final score.
  (Slightly more than the 6 and 58 above because the replay also sees ungraded
  and FCS-filtered cards.)

**What it does not do:** no lock is rewritten. The copies stay stored; they stop
being counted. The kept copy is the existing choice (`_card_rank`): the
sportsbook card first, because it carries the market price.

## After install

1. Done 2026-12-03: pushed to engine main and copied into `Desktop\MatchdayEngine`. From
   the same locks the live folder now counts 903 NCAAF and 1,628 NCAAM events
   (was 911 and 1,692).
2. The public record corrects at the next scorecard export: the Sunday ship for
   football, the daily or Monday run for basketball. `record.csv` follows it
   automatically.
3. Release note 1203K explains the change to visitors.

## Caveats

- The kept copy's probability can differ from the dropped one's: a reversed
  neutral-site listing gave one side home-court credit (Villanova 85.5% vs
  63.1%). The kept card is the priced one, which is the listing the market used.
- Ungraded and pending cards are deduplicated the same way, so the count of
  locked cards on the Scorecard's sample line will also fall slightly.
