# Stream overlays: what people want (market research, 2026-12-08)

Owner asked: "do some market research to see what people want from the sports
overlays", then keep developing. Widgets & Overlays is product 3 of the
2026-12-06 product map; it is a future product, built and kept off the live
site (see `2026-12-07-embed-widgets.md`).

Sources were web searches on 2026-12-08: OBS forum threads and resources,
vendor pages and comparison posts (KeepTheScore, ScoreBird, BoxCast, Dacast,
Switcher Studio, Capterra), sports-media coverage of TV scorebugs (Awful
Announcing, SI), and TikTok's newsroom. No Reddit thread surfaced. Most
sources are vendors, so claims about their own products are marketing; what
counts below is what they all agree users ask for, and what none of them does.

## Who streams sports, and what they can show

1. **People filming their own game** (high school, youth, club, small
   college). The crowded market. Every tool here (KeepTheScore, ScoreLayer,
   Overlays.uno, Score Freedom, ScoreBird, BoxCast, Swish Live) is a manual
   scoreboard: someone taps the score on a phone and the overlay follows.
   Prices run from free with a watermark to about $2,500 a year per venue.
2. **Fans who talk over games they cannot show**: watch-alongs, live sports
   podcasts, TikTok LIVE and YouTube co-hosts. Restreaming the broadcast draws
   copyright strikes (YouTube's Content ID flags live footage within minutes),
   so the stream is a camera, commentary and graphics. A KeepTheScore guide
   recommends exactly that: "your camera, your commentary, and a live score
   bug", because people joining mid-game ask the score first.

Matchday fits group 2. It has no camera at the game and does not need one: it
has the live score feed (LegacyBoard via the legacy-board relay, `api/live.js`) and
its own pregame read for every game.

## What users ask for (repeated across sources)

- **Setup is one URL.** Paste a link into an OBS browser source, transparent
  background, no custom CSS or plugins. An OBS forum user: struggling "to find
  a scoreboard that doesn't require a ton of custom CSS or external plugins".
- **Change it mid-stream without touching OBS.** Users value being able to
  switch what is shown from a phone or another window while live.
- **Scores that update themselves.** Repeated requests on the OBS forum, from
  a 2016 "live sports score ticker (updates automatically)" thread to the 2025
  Live Sports Tracker. KeepTheScore's ticker is still manual ("automatic feed
  ingestion is on the roadmap").
- **A ticker of other games**, for scores that do not fit in a score bug.
- **A clean screen.** Fans pushed back on constant scrolling tickers; LegacyFeed
  dropped the bottom ticker from college football broadcasts. Scorebug designs
  are graded publicly every season. Less on screen, larger and readable.
- **Basketball fields**: score, period, clock (shot clock and team fouls come
  from scoreboard hardware, which a fan stream does not have).
- **TikTok LIVE works through TikTok LIVE Studio** with an OBS-style browser
  source; TikTok is investing in sports (GamePlan, Dec 2025; Footy Corner,
  Jan 2026). Vertical layouts are a later step.

## The gap

Nothing found does all of: automatic **college** scores, no typing, free, and
something to talk about beyond the score. Live Sports Tracker (open source)
added NCAA football through LegacyFeed's site API. Matchday stopped reading LegacyFeed on
2026-12-03 and its terms bar that use, so that route is closed to us anyway.
Matchday's difference is the **pregame read next to the live score**
("Matchday before tip: Oklahoma 95%") and, after the game, whether the read
was right. That gives a talk stream a talking point no scoreboard has.

## What this means for the build

| Want | Build |
|---|---|
| One URL, transparent, no CSS | Each overlay is a 1920x1080 page with a transparent background. A studio page builds the URL and shows a preview. |
| Switch mid-stream | A local control server (`overlays/serve.py`): the studio sends the chosen game and the overlays already in OBS follow it within two seconds. |
| Automatic scores | Live scores from the existing relay every 30 s, finals from the site's data. Nothing is typed. |
| Ticker, but clean | It pages through games a few at a time instead of a constant scroll, ranked games by default, and hides itself when there is nothing to show. |
| Talking point | Score bug, ticker and final card carry Matchday's pregame read, and the final card says whether it was right. |
| Pick the game for me | `game=auto` follows the biggest live game (the featured game, else the best-ranked game in progress) and moves to the next featured game when none is live. |

Not built yet: vertical 1080x1920 layouts for TikTok/phone streams, an
in-game win chance (needs a tested live model), team colours, and sponsor or
custom branding. Per the owner, products are not for sale yet, so pricing
and watermarks are out of scope.

## Built (2026-12-08)

`overlays/` (see its README): score bug, ticker, matchup lower third and final
card, a studio page, and `serve.py`; data from `build_overlay_data.py`. Checked
with a stand-in live feed at 1920x1080 (live, halftime, double overtime,
final), mid-stream switching from the studio (game change and show/hide reach
OBS in about 3 s), and the server's refusals (other sites, other host names,
`.py` and repo files, oversized or non-JSON requests). Studio columns end level
at 1700 and 1150 px; no sideways scroll on a phone. Not published.

## Sources

- KeepTheScore: OBS scoreboard guides, stream ticker, World Cup watch party
  guide, 2026 software comparison (keepthescore.com/blog, /stream-ticker/)
- OBS forum: Live Sports Tracker (resources/live-sports-tracker.2139),
  Scoreboard Overlay thread (threads/scoreboard-overlay.183989), Live Sports
  Score Ticker (updates automatically) (threads/live-sports-score-ticker-updates-automatically.57756),
  HTML scorebug with automated ticker (resources/...2293), ScoreLeader (resources/...2184)
- ScoreBird: adding live scores to OBS; OBS vs vMix vs Boxcast for schools
- BoxCast: adding a scoreboard to a sports live stream
- Capterra: ScoreLayer listing
- Awful Announcing: college football scorebug roundups and "get rid of the ticker"
- SI: LegacyFeed's new college football scorebug (2025)
- TikTok newsroom: GamePlan (2025-12-29), Footy Corner (2026-01-13)
- Apple App Store: Live Score Overlay, Swish Live
