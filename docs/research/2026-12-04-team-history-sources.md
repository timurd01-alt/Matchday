# Team history: sources and matching (2026-12-04)

Owner request: "historical context for every team ... what they have done in their history and other cool significant moments."

## What ships (Build 1204L)

`build_team_history.py` writes `team_history_ncaam.json` and `team_history_ncaaf.json`; the deploy copies both to `_site/`, and `app-teams.js` shows a Program history part on each team page (tiles, then milestones newest first, twelve shown and the rest behind a disclosure).

| Sport | Facts | Source page (Wikipedia) |
|---|---|---|
| NCAAM | tournament bids, first/last bid, last win, Sweet 16, Elite Eight, Final Four, finals, titles | NCAA Division I men's basketball tournament bids by school |
| NCAAM | title years, runner-up years, title-game opponent and score | List of NCAA Division I men's basketball champions |
| NCAAM | Final Four years | List of ... Final Four participants |
| NCAAF | poll-era national titles (since 1936) and the poll | College football national championships in NCAA Division I FBS |
| NCAAF | Heisman winners: year, name, position | List of Heisman Trophy winners |
| NCAAF | bowl W-L-T, games, last bowl season/game, last bowl win | List of NCAA Division I FBS football bowl records |
| NCAAF | CFP appearances, titles, W-L | College Football Playoff |

## Matching

Schools are matched to the ratings table's names (the names the team pages key on), not the profile names: the two differ for App State and Massachusetts. A school matches a team only as "school + mascot"; a following word such as State, Tech, A&M or Lowell makes it another school (Florida is never Florida State; UMass is never UMass Lowell). ALIASES and EXTRA cover the lists' other spellings (Texas Western = UTEP, Connecticut = UConn, Albany = UAlbany).

Coverage on 2026-12-04: 319 of 364 rated basketball teams (the other 45 have never made the NCAA tournament, e.g. William & Mary, Denver, UC Riverside, or are new to Division I) and 133 of 134 rated football teams (Massachusetts has no bowl game, title or Heisman). Unmatched list rows are printed on every run: CCNY, NYU (basketball); Chicago, Princeton, Yale, plus Delaware, Missouri State, North Dakota State and Sacramento State, which are not in the FBS ratings table (football).

## Known caveats

- The bids table can lag the per-year lists: Kansas shows 15 Final Fours in the bids table and 16 years in the Final Four list. The page counts the years list when present.
- Vacated Final Fours (Massachusetts 1996, for example) remain in the Final Four list; the collapsed explanation says so.
- Football national titles are the poll era only, as Wikipedia's list credits them; pre-1936 claims are not counted.
- "Last bowl win" is the bowl-records table's own column; College Football Playoff games outside bowls count as that table counts them.

## Re-running

    python build_team_history.py --fetch   # after a season ends
    python build_team_history.py

Check the printed unmatched list, then spot-check a few title teams before committing.

## Next (owner, 2026-12-04)

The owner asked for words as well as trophies: a short written history per program (achievements, why the program matters, its culture and identity), written by Matchday from credible public sources. That follows this build.
