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

## Status

Not on the live site. They went live for a few minutes on 2026-12-07 and the
owner took them off the same day: the widgets are a product for the future, not
for launch yet. The code stays here; the deploy does not copy `embed/` or run
`build_embed_data.py`, and a test keeps it that way. To launch, add to
`deploy.yml`'s assemble step:

    mkdir -p _site/embed/data
    cp embed/*.html embed/*.css embed/*.js embed/*.csv embed/*.png _site/embed/
    python build_embed_data.py _site/embed/data || echo "::warning::embed widget data was not built"

then change `test_the_widgets_are_not_published_yet`, re-run the compliance
review, and add a release note.

## What was built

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

## Review, 2026-12-07 (later)

Five faults found by rendering every option in Edge, all fixed:

- **Game card height moved with the matchup.** The embed code fixes the
  iframe height when it is copied, but "Featured game" changes daily. A long
  matchup wrapped onto more lines and was cut off: 335-473 px at 320 wide
  across 274 real games. The header now stacks with the title on one line
  (ellipsis, full title on hover) and the team sub-line always keeps its
  height: one height, 332 px, for all 274 games at 320, 360 and 420 wide.
- **The builder measured before the fonts loaded**, so it was about 3 px off.
  `data-ready` now waits for `document.fonts.ready`; the copied height equals
  the rendered height at 1700, 1150 and 375.
- **Embedder accents could be unreadable** (e.g. orange on the white light
  theme). The accent is now moved toward black or white until it reaches
  4.5:1 on the panel. Measured: 4.5-16.6 for six test colours in both themes.
- **Own-data chances were misread.** "1%" was shown as 100%, "0.6" with "70"
  showed 0.6% / 70%, and 140 was accepted. A % sign now means percent, both
  chances must be 0-100 and add up to 100 (±1), otherwise the widget says so.
- **An error credited the named source** ("Data: Matchday data" under the
  refusal). Errors now show only the "Matchday widget" link.
