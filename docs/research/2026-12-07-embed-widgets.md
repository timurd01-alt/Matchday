# Embeddable widgets (2026-12-07)

Product 3 of the 2026-12-06 product map, first part: web widgets. Overlays for
OBS/streams come later.

## Decisions (owner, 2026-12-07)

- One look for web embeds: the "Instrument" structure, drawn with the site's own
  tokens (Barlow Condensed / JetBrains Mono / Inter by role, #121821 panels,
  lime labels and links, green percentages). The Scoreboard look is kept for
  stream overlays only; Varsity was dropped.
- Embedders can make a widget theirs: title, accent colour, light or dark,
  width, rows, and which columns show (logos, records, movement, projected
  score).
- Embedders with a preferred data provider can point a widget at their own
  CSV or JSON. It is always credited "Data: <source>" and never reads as
  Matchday's rating.

## What shipped

- `embed/ratings.html`, `embed/game.html`: the widgets. Options come from the
  URL (`sport`, `theme`, `n`, `game`, `title`, `accent`, `hide`, `src`,
  `source`, `source_url`).
- `embed/index.html` + `builder.js`: the Embed Matchday page (options, live
  preview, iframe code with the measured height, CSV templates).
- `build_embed_data.py`: `embed/data/<sport>.json` (top 25 + next eight days of
  live forecasts, no market figures) and `logos.json` (the logo table, so own
  data gets the same logos as the site).

## Own-data format

CSV with a header row, or JSON (an array of objects, or `{rows|teams|games|data: [...]}`).

- Ratings: `team` and `rating` required (aliases: name/school; value, score,
  points, net, elo, power). Optional `rank`, `record`, `move`. The rating
  column's own header is shown as the column label (e.g. "Elo").
- Game card: first row. `away`, `home`, and `away_chance` and/or
  `home_chance` (percent or 0-1). Optional `date`, `away_score`/`home_score`
  (shown as projected), `away_rank`, `home_rank`, `away_record`, `home_record`.

The link must be https and readable by other sites (CORS). A Google Sheet
published to the web as CSV works.

## Checks

- Interface audit (`ui_audit.py`) now covers the embed files: no findings.
  It caught the footer loading the 243 KB app icon for a 22 px mark; the
  widgets use a 6 KB `mark-64.png` instead.
- Layout measured at 1700, 1150 and 375 px: builder columns end level, no
  sideways scroll on phone.
