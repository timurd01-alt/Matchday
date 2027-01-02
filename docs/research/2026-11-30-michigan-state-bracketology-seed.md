# Why Michigan State is an 8 seed (bracketology, 2026-11-30 build)

Owner question: "Why is MSU so low on bracketology?"

## Data sources
- Live `bracketology_ncaam.json` on origin/main (build `ncaam-2026-27-2026-11-30-f96eacdc`),
  plus the three previous committed builds of that file (git history).
- LegacyFeed public schedule for team 127 (Michigan State), used to check that the
  engine has every game. It has all seven: 6-1, nothing missing.
- Engine code: `MatchdayEngine/matchday_engine/hoops/bracketology.py` (field order),
  `committee.py` (résumé features), `simulate.py` (`blended_power`).

## MSU across builds

| build | record | power rank (rating) | résumé rank | SOS rank | make field | seed (overall) |
|---|---|---|---|---|---|---|
| 11-16 | 4-0 | 5 (27.5) | 3 | 68 | 99.9% | 2 (6) |
| 11-24 | 5-1 | 10 (25.1) | 22 | 89 | 97.2% | 4 (14) |
| 11-30 | 6-1 | 20 (23.0) | 36 | 194 | 77.5% | 8 (31) |

Games: W Quinnipiac 96-59, W Toledo 91-61, W Duke 79-73 (neutral), W N. Iowa 106-72,
L at Tennessee 46-61, W Detroit Mercy 91-70, W Arkansas 70-67 (neutral).

## Findings
1. **Not a data bug.** The record, quadrants and opponents match LegacyFeed.
2. **The power rating is coming off its preseason prior.** `blended_power` solves this
   season's box scores against the preseason prior, and the prior fades as games are
   played. MSU's prior was top 5. Since then: a 15-point loss at Tennessee (now #21),
   a 3-point neutral win over Arkansas (#39) when the ratings expected about 6, and
   blowouts of teams ranked 178-357 that count for little once adjusted for the
   opponent. Result: 27.5 → 23.0, rank 5 → 20.
3. **The résumé is thin.** SOS is 194th: four of seven games came against teams
   ranked 178th or worse. That leaves one Q1 win (Duke), one Q2 win (Arkansas) and
   four Q4 wins. The committee model's features (WAB, résumé rating, Q1/Q1+Q2 wins,
   SOS, non-conference SOS) all read that as middling.
4. **The seed is an average over simulated seasons.** The field is ordered by mean
   simulated seed (`bracketology.build`). The rest of the season is played at a #20
   power rating against a full Big Ten slate. MSU makes the field in 77.5% of
   simulations, and its seed distribution is flat: about 11% each at 7, 8 and 9, with
   a real tail to 4-5 and to 10-11. "8" is the middle of a wide spread, not a firm
   placement.
5. **Consistent with its neighbours.** Tennessee (power #21, 7-1, beat MSU) is a 7
   seed. Teams with power ranks 19-24 sit on the 5-8 lines.

## Caveats
- Early-season phase (`phase: early`, `calibrated: false`): seeds move a lot week
  to week. The Dec 10 game at Maryland and the Dec 19 Gonzaga game will move it.
- No model change is suggested. Under the significant-or-research rule, the blend
  was chosen on walk-forward Brier (see `docs/research/2026-11-11-bracketology-review.md`).
