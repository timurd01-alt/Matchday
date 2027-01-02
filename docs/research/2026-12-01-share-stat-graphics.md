# Share-this-stat graphics on Research: can we, and what

Date: 2026-12-01. Question from the owner: can Research visitors turn a stat
into a graphic they share? Short answer: yes, technically and on the terms we
hold, with three rules on what goes into the image.

## Technical feasibility

- Research panels all render through one header helper (`rsTop` in
  `app-2-views.js`), so a Share button can be added once for every panel.
- The internal social studio (`social/studio/collections.js`) already draws
  branded PNGs on `<canvas>` and shares via `navigator.share({files})` with a
  Download fallback. Same approach works on the public site; no library, no
  server, $0.
- School marks are served from our own origin (`team-logos/`), so drawing them
  onto a canvas does not taint it and the PNG exports.
- Support: native share sheet with an image file works on iOS Safari, Android
  Chrome, and desktop Chrome/Edge; desktop Firefox falls back to Download.
  Copy-image (`ClipboardItem` PNG) works in Chrome, Edge, Safari and recent
  Firefox.
- Not possible on a static host: a per-stat *link* with its own preview image
  (Open Graph). That needs a server rendering images. The image itself is the
  shareable thing; the link stays the normal site link.

## Terms check

| Source | What reaches the image | Verdict |
|---|---|---|
| Matchday's own engine (power rating, SoS, probabilities, graded picks) | Everything in parts 01–04 except the two below | Ours. Fine. |
| The Odds API (terms last updated 2026-08-31, read 2026-12-01) | One aggregate no-vig market % and the gap | Permitted as a *derived value* ("Calculating and displaying values you derive from our data"). Prohibited: repackaging data as a standalone product/feed or "downloadable files" meant as a raw-data source. Images/social not addressed. One derived number next to our own is on the permitted side. Attribution not required. |
| LegacyFeed public facts | Final scores (Longshots card) | Public fact under the 2026-09-23 owner rule. Fine. |
| Matchday Terminal Engine figures derived from LegacyFeed play-by-play | Efficiency scatter, Defense (EPA, success/stop rate) | Allowed on Matchday by the 2026-09-23 owner decision (derived figures only, no bulk). A shareable image spreads them further than the site, still derived, still not bulk. Owner's call; flagged, not blocked. |
| School marks (`klunn91/team-logos`) | Logos on cards | Already used in our editorial social graphics; identification only, schools own them, no endorsement implied. Fine at identification size. |

Rules for every card, from the above:
1. Market % only as the single aggregate no-vig figure, labelled "market".
   Never a bookmaker name, a quoted price, or a list of lines.
2. Never a bulk export: a card shows one finding or a short list (top 3–10),
   never a whole table or CSV.
3. The card states its kind (Live / Season to date / Graded), the date, the
   site address, and "Independent · not affiliated" small in the footer.
   Model–market cards keep "to watch and grade, not a bet".

## Panel-by-panel

| Panel | Card | Data | OK? |
|---|---|---|---|
| Featured read | Matchday % vs market % and gap, both marks | own + derived market | Yes |
| Model–market watch | Top disagreement, or top 3, plus how disagreement has graded | own + derived market | Yes |
| Longshots that won (NCAAF) | Top 1–3: pregame %, final score | own + public scores | Yes |
| Risers & fallers | Biggest riser path, top 3 up / down this week | own rating | Yes |
| Toughest schedules | Top 10 list | own SoS | Yes |
| Conference landscape | Ranked conferences, strongest / most balanced | own rating | Yes |
| Rating vs schedule scatter | Chart redrawn on canvas, three labelled teams | own | Yes (chart card) |
| Efficiency scatter | Chart card | Matchday Terminal Engine from LegacyFeed pbp | Owner's call |
| Defense against a real zero | Best/worst 8 bars | Matchday Terminal Engine from LegacyFeed pbp | Owner's call |
| Track record | W–L, split with/against Matchday, form strip | owner's picks + results | Yes |

NCAAM shows fewer panels (no Longshots, no profiles yet); the same cards apply
to whichever panels render.

## What shipped (Build 1201F)

The owner chose the charts only ("focus on the cool charts"), including the two
built from play-by-play figures. `research-share.js` adds Share to:

- Rating vs schedule, Efficiency, Contender zone: re-drawn with the page's own
  `rsZoomDraw()` at the card's shape and painted with the page's computed
  styles, so the image is whatever zoom the visitor is on.
- Defense against a real zero, Heat index: drawn from `rsDefenceData()` /
  `rsHeatData()` as two ranked lists (8 and 10 a side).

Wide 1200×675 and Square 1080×1080, exported at 2×. The Featured read,
Model–market watch, Longshots, Risers and Track record cards were not built.
`tests/test_research_share.py` holds the image rules: no market field, the
address and the independence line always drawn.

Build 1201G (owner request): zoomed cards draw logos only. Gray dots for
teams past the 40-logo cut are left out, the axes fit the teams shown, and
the subtitle says "top 40 of N teams by power rating".
