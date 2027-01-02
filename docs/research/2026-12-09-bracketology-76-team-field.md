# Bracketology: the 76-team field and the 12-game Opening Round

**Date:** 2026-12-09
**Files:** `2026-12-09-bracketology-76-team-field/` (evaluation output, the 2026-12-07 field
under both formats). The evaluation script is in the engine repository at
`docs/research/2026-12-09-bracketology-76-team-field.py`.
**Decision:** the engine now builds a 76-team field for 2027 on, with the NCAA's Opening Round.
The committee model is unchanged: it was fitted on 68-team fields, and the evidence below says
its ranking still holds eight places further down. WAB stays measured against rank 45.

## What the NCAA announced

Source: NCAA release of 2026-05-07, "NCAA reveals new 76-team bracket for DI men's and women's
basketball championships" (ncaa.org).

- The men's field grows from 68 to 76 from the 2027 tournament: one automatic bid per conference
  plus at-large teams. The chair of the men's committee called it "eight new at-large bids".
- The First Four becomes the **March Madness Opening Round**: 12 games, three on each of two days
  in Dayton and three on each day in a second city (not yet named). The tournament starts the
  Tuesday after Selection Sunday: 2027-03-16, after Selection Sunday on 2027-03-14.
- Six games are between the **12 lowest-seeded automatic qualifiers** and six between the
  **12 lowest-seeded at-large teams**. Teams are paired with "the closest opponent next to them"
  on the overall seed list. The committee may change this to avoid a regular-season rematch, for
  geography, or to keep conference opponents apart.
- The release does **not** say which seed lines the games sit on, how many teams are on each line,
  or how winners slot into the round of 64.

32 conferences have an automatic bid in 2026-27 (the Pac-12 is back), so the field is
32 automatic qualifiers and 44 at-large teams.

## How the engine places the Opening Round

The NCAA leaves the seed lines open, so the engine uses the S-curve rule it already used for the
First Four. All 76 teams are ordered on one seed list. Each play-in pair takes one of the 64 bracket
slots, at the place of its lower team. Both teams get that slot's seed line. 64 slots make four teams
per line, plus the extra team of each pair. Teams are paired down the list only with their own kind,
at-large with at-large and automatic with automatic. The old code paired the next two play-in teams
whatever their kind. In a 76-team field that pairing could cross: in a noisy simulated season, a weak
champion can sit between two of the last at-large teams.

On the 2026-12-07 build this puts the six automatic-qualifier games on the 16 line (four) and
the 15 line (two). The six at-large games sit on the 11 line (four) and the 10 line (two):

| Region | Seed | Kind | Game |
|---|---|---|---|
| East | 10 | At-large | Michigan vs North Carolina |
| West | 10 | At-large | Alabama vs Missouri |
| East | 11 | At-large | DePaul vs Xavier |
| Midwest | 11 | At-large | Saint Louis vs San Diego State |
| South | 11 | At-large | Minnesota vs Notre Dame |
| West | 11 | At-large | Florida State vs Arkansas |
| Midwest | 15 | Auto bid | Colgate vs Howard |
| South | 15 | Auto bid | Siena vs Columbia |
| East | 16 | Auto bid | Fairleigh Dickinson vs Queens |
| Midwest | 16 | Auto bid | Montana State vs Tennessee State |
| South | 16 | Auto bid | Central Arkansas vs UMass Lowell |
| West | 16 | Auto bid | St. Thomas vs Bethune-Cookman |

Not modelled: the NCAA's exceptions for rematches, geography and conference opponents. The old
model left out the same exceptions for the First Four.

The field format depends on the season (`committee.field_format`): 68 with the First Four through
2026, 76 with the Opening Round from 2027. So every backtest on past seasons still uses the format
those seasons were played in.

## Does a committee model fitted on 68-team fields transfer?

The selection model is a logistic regression on résumé features, fitted on 2022-2026. Those seasons
were cut at 36-37 at-large teams, and the 2027 cut is 44. Only its ranking is used: the field is the
top `76 - automatic bids` scores. So the question is whether the ranking is still good eight places
below the cut it learned from. No 76-team field exists to test against. Three checks:

**1. Leave-one-season-out backtest, each season on its own 68-team format** (the
`hoops committee-backtest` test, re-run after the change):

| | at-large correct | seed exact | seed within one |
|---|---|---|---|
| Before the change | 167 / 182 | 149 / 325 | 270 / 325 |
| After the change | 167 / 182 | 149 / 325 | 270 / 325 |

Identical. Splitting the pairs by kind changed no past field.

**2. The cut moved eight places, in the direction a backtest can check.** Fit on the real cut, ask
for a field eight at-large teams smaller, and score it against the committee's own seed lines. A team
seeded above the shifted cut's line must be picked; a team below it, or left out, must not be. The
boundary line is not scored, at either cut:

| Season | Wrong at the real cut | Wrong at the cut 8 places higher |
|---|---|---|
| 2022 | 5 of 36 | 2 of 28 |
| 2023 | 3 of 36 | 1 of 28 |
| 2024 | 4 of 36 | 5 of 28 |
| 2025 | 2 of 37 | 2 of 29 |
| 2026 | 1 of 37 | 2 of 29 |
| **Total** | **15 of 182** | **12 of 142** |

The error rate is the same at both distances: 8.2% and 8.5% of picks. The model did not learn the
cut line alone. It learned a ranking, and that ranking holds eight places away from where it was
fitted. The check runs upward because only that direction has ground truth. The 2027 cut is eight
places *lower*, among teams the committee never had to rank against each other. That part stays an
assumption, and the first real 76-team field (2027-03-14) is the test.

**3. WAB anchor.** WAB measures wins against a bubble team, the team at power rank 45, which is the
cut line of a 68-team field. Moving that bubble to rank 53, the 76-team cut, and refitting gives the
same at-large accuracy (167 / 182). Seeding gets worse: 139 exact against 149, and 266 within one
against 270. On the 2026-27 résumés as of 2026-12-09, the two anchors pick the same 44 at-large teams.
A weaker reference shifts every team's WAB by almost the same amount, so it does not change who is
picked. Changing it would only hand the model a feature measured differently from the one it was
fitted on. `resume.BUBBLE_RANK` stays 45, with the reason written beside it.

## What the change does to this week's projection

Builds of the 2026-12-07 field with this week's movement baseline, 10,000 simulated seasons each:

- **The field:** 76 teams, 75 bracket games. Eight more at-large teams: Xavier, DePaul,
  Arkansas, Florida State, Minnesota, Notre Dame, San Diego State and Saint Louis. All eight sat
  just outside the 68-team field, as First Four Out, Next Four Out and the next teams down. Each
  team's chance to make the field rose by up to 16 points around the old cut. The make-field odds
  sum to 76.0 instead of 68.0.
- **The bubble:** Last Four In went from North Carolina, Michigan, Missouri and Alabama to Minnesota,
  Notre Dame, Saint Louis and Arkansas. First Four Out is now Ohio State, Seton Hall, Kentucky and
  Memphis. Last Four Byes did not change.
- **Status counts:** "Bubble" grew from 45 teams to 50. "Locked" and "In" grew from 34 to 37.
- **The projected champions** of the Mountain West (New Mexico or Grand Canyon) and the Sun Belt
  (Marshall or Old Dominion) differ between the two builds. Simulation noise does that, not the
  format. Two identical 68-team builds also differ by up to 1.8 points of make-field odds. The leaders
  in those leagues were within one point of each other, and any rebuild can flip a near-tie.

## Site

The Bracketology tab's play-in view lists all twelve games. Each card says its region, seed line and
kind (at-large or auto bid), ordered by seed line, and names who the winner meets. The region button
and round label come from the data ("Opening Round"), so no label is hardcoded. The grid has 4
columns at 1700px, 3 between 1101 and 1400px, 2 on tablets and 1 on phones. Twelve cards fill every
row at each step, so no cell is empty. Measured in headless Edge at 1700, 1150 and 390px: no empty
cells, equal card heights, no clipped names, no sideways scroll. The Learn page's bracket guide and
glossary now describe the Opening Round. The preview fixture is a 76-team field.

## Reproduce

```
# engine repository, read-only database
python docs/research/2026-12-09-bracketology-76-team-field.py 2026-12-09
python -m matchday_engine hoops committee-backtest
python -m unittest tests.test_bracketology_76
```
