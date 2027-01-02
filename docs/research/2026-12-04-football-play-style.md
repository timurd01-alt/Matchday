# Football play style on team pages (Build 1204N)

Owner asked for schemes and identity on team pages (2026-12-04). Named schemes
(zone/man, offensive systems) are in no free feed. What the engine's own
play-by-play does carry is play type, down, distance, yards gained and EPA, so
the page reads tendencies and run/pass efficiency instead.

## Definitions (engine `matchday_engine/football_style.py`)

- Garbage time excluded (28/24/21/16-point leads by quarter, the engine's flag).
- Early-down pass rate: passes (incl. sacks, interceptions) on 1st/2nd down,
  of runs + passes. Scrambles are filed as runs by the feed.
- Short-yardage run rate: runs on 3rd/4th and 2 or less.
- 4th-down go rate: 4th-down runs/passes, of those plus punts and field-goal
  tries. Punt rows are credited to the kicking team (checked on a live game).
- Explosive rate: runs 10+ and passes 20+, of runs + passes.
- EPA per run / per pass, opponent-adjusted with the same iterative solve as
  the profile's overall EPA. Teams need 4+ games.

## Cost

Counted inside `football_epa.refresh`'s existing GROUP BY scan, so the weekly
run reads the plays table no more than before. The first publication was a
one-off read-only pass (one game per query, no payload column): 902 events,
890 games used, 1 implausible game dropped, 138 FBS teams, 26 seconds.

## Sanity checks on 2026 data

- Lowest early-down pass rate: Air Force 12%, Army 17%, Navy 17%, Rice 22%
  (new option offense), West Virginia 25%. Highest: Hawai'i 62%.
- Highest 4th-down go rate: Florida Atlantic 43%, Notre Dame 42%, Air Force 42%.
  Lowest: Louisville 8%, Memphis 10%, Iowa 10%. Median 23%.
- Median early-down pass rate 46%.

Descriptive only: nothing here feeds a rating or a forecast.
