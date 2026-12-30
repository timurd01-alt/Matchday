# Matchday provider compliance

Reviewed: 2026-12-30. Owner rule: Matchday and the Matchday Terminal Engine use only
providers whose published terms grant the right to show their data on a public
website. No scraping, no unofficial or reverse-engineered endpoints, no relays
of someone else's site, no RSS headlines, no photos, no broadcast listings, no
team logos. Re-check this file, and update the review date, before any change
to sourcing, data display or redistribution.

Earlier review notes (2026-07 to 2026-12-13) were retired on 2026-12-14 when
every source they covered was removed; they remain in git history.

## Allowed sources

Terms were read on 2026-12-14; CFBD, CBBD, The Odds API and Open-Meteo again
on 2026-12-23. The 2026-12-30 review checked what is published against this
table. Quotes are short; follow the links for the text.

| Provider | Used for | What the terms allow | Attribution | Limits that bind us |
|---|---|---|---|---|
| CollegeFootballData (`api.collegefootballdata.com`), [terms](https://collegefootballdata.com/terms) | NCAAF schedules, final scores, teams, venues, bowl names (`notes`), AP Top 25 and CFP rankings, game weather (eight games a list on Research; full rows stay in the private archive cache), 247Sports Team Talent Composite, engine inputs | Section 4: use in "free or paid websites"; display "reasonable portions of factual API Data"; derived models, predictions and rankings may be published | Not required (Section 6); we credit "Data provided by CollegeFootballData.com" | No standalone dataset, bulk download, raw feed or mirror; no raw responses given to others; key never in client code; never presented as official NCAA/conference/school data; Section 8 grants **no rights to names, logos or photos** |
| CollegeBasketballData (`api.collegebasketballdata.com`), [terms](https://collegebasketballdata.com/terms) | NCAAM schedules, final scores, teams, AP Top 25, engine inputs, pregame lines (one derived win chance per game on team pages where the lock holds none; `pipeline/market_lines.py`, raw lines never stored or published) | Same text as CFBD | Same; "Data provided by CollegeBasketballData.com" | Same. Shares CFBD's monthly call pool |
| The Odds API, [terms](https://the-odds-api.com/terms-and-conditions.html) | Bookmaker prices, shown only as "the market's chance"; no price, spread or bookmaker name is published | "Displaying our data in a UI, website, or mobile app" and "displaying values you derive from our data" | Not required | Never resell or redistribute as a standalone data product, API, feed or download; key private |
| Open-Meteo, [terms](https://open-meteo.com/en/terms), [licence](https://open-meteo.com/en/licence) | Game-day weather | Free API for non-commercial sites with no subscriptions or advertising (Matchday qualifies) | **Required**: "Weather data by Open-Meteo.com" linked to open-meteo.com next to the data, CC BY 4.0 | Under 10,000 calls a day; becomes paid if the site ever carries ads or subscriptions |
| Wikipedia / Wikimedia API | Program history facts (titles, tournament and bowl records, award winners) | Text under CC BY-SA 4.0 | **Required**: credit and licence link (Legal page) | Facts rewritten in our own words; API requests carry a descriptive User-Agent |

The AP Top 25 and the CFP rankings reach us as factual API data from CFBD/CBBD
and are shown as ranks and team names only, labeled as the polls they are.

## Not used

Anything not in the table above is not used by the Matchday pipeline, the
published site or the Matchday Terminal Engine. In particular: no scraped pages, no
unofficial endpoints or relays, no RSS headlines, no prediction markets, no
injury or availability reports, no depth charts, and no school logos or other
team marks (no licence; CFBD Section 8 grants none).

Team badges instead (1214U): each school drawn as a disc in its primary colour
with its abbreviation in its second colour. Colours and abbreviations are plain
facts from CFBD/CBBD `/teams`, read once by `pipeline/build_team_colors.py`
(raw responses stay in a gitignored cache; only the derived colour table ships
in `team-colors.js`). Basketball-only schools take their colours from
Wikipedia's Module:College color/data (CC BY-SA 4.0; each entry cites the
school's own brand guide), credited on the Legal page. The Lounge's conference
colours (2026-12-21) come from the same module; conferences are shown by name
and colour only, never a logo. The badge is a generic
shape, not a copy of any mark.

No provider data is kept in this public repository as a dataset (2026-12-15).
The game archive (`archive/`) was removed from the repository and its history,
because a season CSV of CFBD/CBBD games is the "standalone dataset ... or
mirror" their terms forbid. It now lives in the publisher's private Actions
cache, rebuilt from CFBD/CBBD by `pipeline/private_archive.py`; the site shows
only per-team results on team pages, which is display of reasonable portions.
The Odds API price ledger (`market_snapshot_ledger.jsonl`) was taken out of the
repository and its history the same day for the same reason; it is kept
privately on the owner's PC.

What that removal did not reach, as of 2026-12-30: the references GitHub keeps
for old pull requests, one fork, and older versions of the site's own snapshot
files in the history still held some of the removed data. They are outside the
published site.

Some football play data in the engine's private database still comes from a
source used before the 2026-12-14 rule. It is being replaced with
CollegeFootballData's; none of its rows are published.

## How it is enforced

- `pipeline/licensed_sources.py` runs on every publish (`confirmed_finals.py`):
  it removes anything an unlicensed source supplied to a published payload and
  refuses to write one whose provenance fields still name such a source.
- `publish-snapshot.yml` runs the same gate over every published JSON file.
- Raw bookmaker values (`best_price`, `book`, `winner_spread`) are dropped from
  every engine handoff when it is sealed, taken in and read
  (`sealed_results.drop_bookmaker_fields`, 2026-12-30), so neither this
  repository's current files nor the site's snapshot carries them.
- The downloadable pick record holds no final scores and no market values;
  season player leaders are left out of the public payloads
  (`build_public_payload.py`); the untrimmed `data.json` is no longer published.
- `TEAM_LOGO_AVAILABLE` in `app-1-core.js` is empty and
  `tests/test_cfb_snapshot.py` asserts it stays empty.
- Live scores (`api/live.js`, 2026-12-21) read only the CFBD and CBBD
  scoreboards, on the owner's Tier 2 plan. Section 5 bars operating a "raw feed"
  or "proxy", so the endpoint answers only Matchday's own pages and returns only
  score, period and clock, never the provider's response. Section 4 encourages
  server-side caching: one stored board per sport, refreshed at most every
  twenty seconds while games are on, with a daily cap and a 5,000-call reserve. The key lives only in the
  Vercel project's `CFBD_API_KEY`. `tests/test_live_scores.py` checks all of it.
- Live team stats (`api/_stats.js`, 2026-12-23) come from CFBD `/live/plays` and
  CBBD `/games/teams`: a "reasonable portion" of factual data plus rates worked
  out here, for one open game at a time. No player lines (Section 8 grants no
  rights to player names), and never CFBD's own win chance. Read at most every
  two minutes, with a daily cap, and only from what live scores leave over.
- The Watch Party's score chart (`live_trail` in `api/live.js`, 2026-12-24) keeps
  the scores those same board reads already brought in, for 36 hours, and answers
  with one game's scores to Matchday's own pages only. It makes no provider call.
- The engine's results are encrypted in the committed handoff and absent from
  the committed snapshot (`pipeline/sealed_results.py`, 2026-12-23); no public
  JSON lists the season's games. `tests/test_sealed_results.py` checks both.

## Before adding a source

1. Read its terms. It must allow public display of its data (or values derived
   from it) on a website. Record the URL, the date, the decisive phrases, the
   attribution wording and every limit in the table above.
2. It must be an official, documented API or a dataset published under an open
   licence. A page that is merely public is not licensed.
3. Check its provenance label does not match `licensed_sources.UNLICENSED`, and
   add any credit it requires to the Legal page.
