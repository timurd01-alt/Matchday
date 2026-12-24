# The game window leads somewhere (Build 1227Y)

Before: the window offered only close, share, the pick buttons and next/previous. The owner picked
drawing B (a slim row) on 2026-12-24.

- **Team pages**: a link under each rated team, on finished games too.
- **What decides this game?**: four fixed answers per sport (`GAME_SIDES` in `api/_debates.js`, the same
  list in `app-2-views.js`). The first answer creates the debate; its id is a hash of the sport and game id,
  so there is one per game and never an empty one. Nothing is requested before a tap, so reading a game
  does not wake the database. Upcoming games only.
- **Meet in the … room**: the home team's conference, else the away team's, else the Lounge. Upcoming and
  live games. It opens the room; joining is still a separate click. The text never says the game is on the
  room's screen, because each room picks its own big game.
- Debates, profile picks and the Scorecard's recent results open the game while the site still lists it
  (37 of 50 basketball and 48 of 50 football results on the day). Older games need stored pages, a later step.

Checked: both sports at desktop and phone sizes, Back from a team page returns to the game, and
`tests/db/game_debate.mjs` runs the server against a throwaway Postgres.
