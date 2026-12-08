# Matchday stream overlays

OBS browser sources for fans who stream commentary over college games:
watch-alongs, live podcasts, TikTok LIVE Studio. A product in development,
not published on matchdayterminal.com. Research behind it:
`docs/research/2026-12-08-overlay-market-research.md`.

## Run

    python overlays/serve.py

Open <http://127.0.0.1:8797/overlays/studio.html>. In OBS add a Browser source
for each overlay you want (Sources → + → Browser), paste its link from the
studio, and set 1920 × 1080. TikTok LIVE Studio takes the same links.

## What is on screen

| Overlay | Where | Shows |
|---|---|---|
| Score bug | top left | live score, period and clock; Matchday's read before tip; after the final, whether it was right |
| Ticker | bottom | other games a page at a time (live, then finals, then next 24 h), ranked games first; hides itself when there is nothing |
| Matchup | lower third | ranks, records, projected score, Matchday's win chance |
| Final card | centre | final score, Matchday's read with ✓ or ✗, projected score |

The studio's **On air** buttons show and hide each overlay, and its **Game**
list switches every overlay to another game. OBS follows within two seconds;
nobody touches OBS mid-stream. **Auto** follows the biggest game on: the
featured game if it is live, else the best-ranked game in progress, else the
next featured game.

## Where the numbers come from

- `serve.py` runs `build_overlay_data.py` every 30 minutes. It reads the TRDLab
  handoff on `main` and the site's public `data_<sport>.json`, and writes
  `overlays/data/` (gitignored). No provider quota is spent.
- Live scores come from Matchday's relay (`api/live.js`), polled every 30 s.
  The relay answers pages on `127.0.0.1`/`localhost` only, which is why the
  overlays run from `serve.py` and not from a file.
- No market figures, and no betting words.

## Safety

`serve.py` binds to 127.0.0.1, serves only `overlays/` and the team logos
(never `.py` files or anything else in the repository), refuses other host
names (DNS rebinding), and accepts state changes only as JSON from its own
studio page. `tests/test_stream_overlays.py` checks all of it.

## Testing without a live game

`?control=0&frame=1&live=http://127.0.0.1:8797/overlays/data/test-live.json`
draws one overlay on its own, over a stand-in background, with a local
score file in the relay's shape (`{"games": {"<live id>": {"s": "live",
"p": "2nd", "c": "14:59", "h": 50, "a": 28}}}`). Only a localhost feed is
accepted.
