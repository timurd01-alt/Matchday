# Followed teams on the profile (Build 1229F)

Owner picked design B on 2026-12-24: a half-width row of round badges beside the CFP bracket.

- `profiles.follow_teams` (TEXT, `|`-separated, NULL = never saved). `POST profile-follows` takes `{add, remove}` and returns the whole list; at most 60 teams.
- The browser stays the working copy (`matchday.settings` → `favoriteTeams`). `matchday.followsSaved` holds the list as last saved for this public id. The difference is what changed here, so two devices never undo each other. A first visit joins both lists.
- A name the server refuses stays followed in that browser.
- Others receive `follows` only while the `follows` section is on; a private profile sends nothing. The fan's own reply always has it.
- The section leaves out the favorite team, shows six and opens the rest with "See all". A team rated only in the other sport opens there.
- `profiles.showcases` was VARCHAR(60), which ten sections already overflowed, so the save failed. It is VARCHAR(200) now.

Tests: `tests/test_followed_teams.py`, `tests/db/follow_teams.mjs`.

## Follow button and fan count on team pages (Build 1229J)

Owner picked design B: the row above the banner.

- `GET team-fans` returns `{min, teams: {"duke blue devils": 128}}`: distinct public profiles that follow a team or have it as their favorite, teams with ten or more only, cached 15 minutes. One number for the school in both sports.
- Follow lists hold the rated full name (`followName`), so "Duke" from a game card and "Duke Blue Devils" are one team. Older short names are replaced on the next visit. All 134 rated football teams are in the 365-team basketball table under the same name.
