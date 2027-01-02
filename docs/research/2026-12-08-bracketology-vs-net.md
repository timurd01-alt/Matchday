# Is our bracketology independent of the NET? (2026-12-08)

Owner question: "Is my bracketology independent or just very similar to NET
rankings? They also have MSU as an 8 seed."

## Data sources
- `bracketology_ncaam.json` on origin/main, build `ncaam-2026-27-2026-12-07-28cd1a06`.
- NCAA NET, "Through Games Dec. 07 2026", read from LegacyBoard via the legacy-board relay.
  Used only for this comparison; nothing from it is stored or published.
- Engine code: `MatchdayEngine/matchday_engine/hoops/resume.py`, `committee.py`, `bracketology.py`.

## Is the NET an input?
No. Nothing in the engine reads the NET. The field is built from:
- our own **power rating** (box-score fit, recency weighted, preseason prior fading);
- our own **résumé rating** (whole-season, D1-only fit, every game equal weight) --
  it plays the NET's role on our team sheet;
- **quadrants on our own rank**, not NET rank ("power quadrants"), plus WAB, SOS,
  non-conference SOS, Q1/Q1+Q2 wins, Q3/Q4 losses, win %;
- a **committee model** fitted leave-one-season-out on the 2022-2026 real fields.

One indirect link: the committee that picked those 2022-2026 fields used the NET,
so the committee model learns how a NET-reading committee behaves. It copies the
committee's habits, not the NET's numbers.

## How similar are they anyway?
Spearman rank correlation, 306 teams matched by name:

| comparison | all D1 | NET top 100 |
|---|---|---|
| our power rank vs NET | 0.97 | 0.86 |
| our résumé rank vs NET | 0.93 | 0.72 |

High across all of D1 is expected: any decent rating puts Houston above Ark.-Pine
Bluff. Inside the top 100, where seeding is decided, they part ways noticeably.

Field-level differences (our overall seed vs NET rank):
- NET top 45 that miss our field: Minnesota (30), Texas St. (35), San Diego St. (39),
  Notre Dame (42), Mississippi St. (43), DePaul (44), Oregon St. (45).
- Higher on us: Creighton overall 30 (NET 54), Louisville 19 (34), Nebraska 18 (31),
  UConn 11 (24), Iowa St. 29 (40), Tennessee 27 (38).
- Lower on us: Indiana 22 (NET 8), Oklahoma St. 32 (16), Wichita St. 45 (27),
  Cincinnati 35 (23).
- Mean gap over our first 40: 7.2 places, about two seed lines.

## Michigan State
Our Dec 7 build: 9 seed, overall 34 (power #20, résumé #18). NET: #33. On a strict
S-curve 33-36 is the 9 line, so an 8 elsewhere is that bracketologist's call.
The agreement is partly coincidence: the NET is a snapshot of games played,
while our seed is the mean seed across 10,000 simulated rest-of-seasons. MSU's
résumé alone ranks 18th; the projection pulls it down because of a thin
non-conference schedule and a full Big Ten slate still to play at a #20 rating
(see `2026-11-30-michigan-state-bracketology-seed.md`).

## Caveats
- Early December: both lists are noisy, and ours is `phase: early`, uncalibrated.
- ~59 NET names were not matched (mostly abbreviations); none are in contention
  for the field, so the conclusions hold.
- No model change suggested.
