# Basketball box scores: where they can come from (2026-12-15)

**Question.** `archive/box/` has been empty since it was created. Is there a
free, licensed source of team box scores (FGA, ORB, TO, FTA, possessions)?

**Licensed sources (owner rule, 2026-12-14).** CFBD, CBBD, The Odds API,
Open-Meteo, Wikipedia. Of these only CBBD carries basketball box detail.

**Findings.**
- CBBD `/games/teams` returns both team box scores for up to 3,000 games in one
  call, so a whole season costs a handful of calls from the shared
  1,000-call CFBD/CBBD pool (344 left on 2026-12-15 per the free `/info` read).
- The engine already makes that call in every weekly run
  (`Desktop\MatchdayEngine\matchday_engine\hoops\cbbd_games.py`, `fetch()` and `parse_boxes()`),
  maps `fieldGoals.made/attempted`, `freeThrows`, `rebounds`, `turnovers.total`
  into `hoops_team_box`, and computes possessions. The basketball rating already
  solves on those possessions. The mapping is verified there (`compare()`
  checks it field by field against the previous source).
- CBBD's terms (docs/PROVIDER_COMPLIANCE.md) allow display of reasonable
  portions and publishing derived models, but forbid a "standalone dataset,
  bulk download, raw feed or mirror". A season CSV of box rows in this public
  repository is exactly that, so `archive/box/` cannot be filled here.

**Conclusion.** No new source is needed. Box data stays private in the engine;
the site publishes only derived numbers (ratings, tempo, efficiency). Nothing
was changed in the engine and no provider calls were spent for this note.

**Related finding (not acted on).** `archive/games/` in this public repository
holds 9,457 full-season game rows (NCAAF 2026-27, NCAAM 2025-26 and 2026-27).
About 6,700 carry ids from the retired pre-December source and the rest come from
CFBD/CBBD. The same "no standalone dataset" clause applies; it is the owner's call whether to
move the archive to a private location.
