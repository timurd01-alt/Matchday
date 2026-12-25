# The Watch Party page (2026-12-24)

One page for one game: `/?view=watch&game=<game id>` (`app-watch.js`, `watch.css`,
loaded on the first visit). Built from the approved prototype. Not linked from
any other page yet.

## Where each part comes from

| Part | Source |
|---|---|
| Score, clock, "updated" time | the live board (`LIVE_SCORES`), then the final |
| Chart of the lead | scores kept from board reads (`live_trail`) and scores seen while the page is open; a stretch nobody saw is a gap |
| Points since a clock time | the same scores, five to ten minutes of play back |
| Team stats in the game | `api/live?sport&game` |
| Season stats | the published team profiles |
| The model's chance | the pick or forecast from before the game, always labeled so |
| Your pick, fans' picks | Pick 'Em (the fans' line needs two or more picks) |
| The market's chance, predicted score | the locked pick or the forecast from before the game; left out when missing |
| Last 10 games, points a game | this season's finals before this game (`team-form-history.js`) |
| Fans and chat | the Lounge's own presence and chat, with the game as the room |

Left out, no real source: halftime vote, moment-of-the-night vote, cheer marks on
the chart, longest run and lead changes, fans' pick records, a live win chance.

## Layout (owner, 2026-12-24: the first version "blends too many things")

The score on top, one panel about the game, and the chat beside it (basketball on
the right, football on the left). The panel shows one thing at a time:

| State | Opens on |
|---|---|
| Before, waiting | Picks |
| In play, close | Score (the chart; the score grows when it is close) |
| Halftime | Stats |
| Final | Result |

On a phone the chat is one of the tabs, and the one that opens in play. The chart
ends at the current moment and is a thin flowing line, never solid blocks; picks
are numbers over a slim line, five to a panel at most (four after a final). Fans show as their own profile pictures (approved
ones only) or the avatar they chose. Stats are four rows. Until someone speaks, the fans
fill the room. Dropped: power ranking, last five, projected score, venue, the
season/game switch, Talk questions, the matchup link, the second cheer.

## For the next pieces

`#watchTogether` is an empty place in the picks card before the game, at halftime
and after the final. The page sends a `matchday:watch` event when the state
changes; `MatchdayWatch.state()` answers the same thing at any time.

## Before publishing

The API part must be live first (game rooms in `_lounge.js` and `_lounge_chat.js`,
`live_trail` in `live.js`). Until then the page says the chat could not load.
A release note is still to be added.
