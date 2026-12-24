# Matchday

Sports-prediction analytics site covering college football and men's college
basketball only. **Every pick, probability, power rating and scorecard comes from
the TRDLab engine** (Python package `trdlab`) through
`trdlab_picks.json` (see below); Matchday
itself no longer forecasts. Soccer, NFL, NBA, MLB and NHL were removed
entirely on 2026-09-13; do not reintroduce them (the owner listed women's basketball and soccer as future sports on the Roadmap on 2026-12-16: a new sport is the owner's call, built fresh). Static JS/HTML/CSS
frontend on GitHub Pages, a small Vercel API (`api/`) for community picks, and
provider data cached to JSON by the hourly workflow.

## Repository layout

- `pipeline/` — every Python module (fetching, building, checks). Run them
  from the repository root, e.g. `python pipeline/build_updates.py`: they read
  and write data files relative to the root, and `config_keys.py` (local,
  gitignored) stays at the root. A module name in prose below means
  `pipeline/<name>.py`.
- `tests/` — the suite; `tests/__init__.py` puts `pipeline/` on the import path.
- `automation/` — the local Windows ship and refresh scripts.
- `scripts/` — one-off maintenance helpers. `docs/` — setup, compliance,
  security, recovery notes and `docs/research/`.
- The site's HTML, CSS and JS stay at the root; `deploy.yml`'s "Assemble
  public site" step copies an allowlist of them into the published site.

## Production delivery

Every requested repository change is a production-delivery request unless the
owner explicitly says not to publish it. Completion means the verified work is
merged into `main`, pushed to `origin/main`, and the production deployment is
checked. Do not stop after editing, testing, committing, or pushing only a
feature branch.
Before merging, update from the current remote `main` and preserve its bot-owned
generated files. Never force-push production.

## Picks come from TRDLab, and only from TRDLab

Matchday's own in-house model (`predict()`, Elo/H2H ratings, the pick lock,
`picks_log_*.json`, the forecast ledgers, the old scorecard, recaps, promotion
gates, challengers, the NCAAM pre-registration and the X bot) was removed on
2026-09-25. TRDLab never read any of it. Do not reintroduce a second
forecast: the site previously showed two prediction systems that disagreed on
the same fixture.

The pipeline is one-way. The TRDLab engine writes `trdlab_picks.json`;
`trdlab_handoff.py` validates it and attaches each pick to its fixture as
`match["trdlab_pick"]`; `build_cfb_snapshot.py` builds the picks, scorecard,
ratings and results the browser shows (`matchday-cfb-snapshot.js`).
`fetch_data.py` still owns everything that is not a forecast: fixtures, scores,
market odds, weather, injuries, news, standings and the game archive.

`trdlab_handoff.load()` changes two things as it reads. The projected score is
rewritten from the pick's own `model_line`, so a card's "by N" and its win
chance agree. A pick graded on a wrong final is regraded from
`scorecard_corrections.json`, which names the game, the verified final and its
source, and does nothing once the engine regrades it. Locks are never changed.

### Where this season's data actually lives (read before any research)

| Need | Source |
|---|---|
| Graded pick record (what the Scorecard page shows) | `trdlab_picks.json` → `scorecard.sports.<sport>.recent` (also in `matchday-cfb-snapshot.js` as `MATCHDAY_TRDLAB_SCORECARD`) |
| The last 1,200 finals, with EPA/success rate | `trdlab_picks.json` → `results`, **encrypted in the committed file**: read it with `trdlab_handoff.load()` (or `sealed_results.unseal()`), never raw `json.load` |
| Upcoming picks | `trdlab_picks.json` → `picks` (upcoming only) |
| Raw game record across seasons | `archive/games/<comp>/<season>.csv` |
| What production is serving right now | `https://matchdayterminal.com/data_<comp>.json` and `/matchday-cfb-snapshot.js` |

**No list of games in this public repository or as a public data file
(2026-12-23).** The providers' terms forbid a standalone dataset, so
`pipeline/sealed_results.py` encrypts the handoff's `results` with a key derived
from `CFBD_KEY`; `build_cfb_snapshot.py` seals a freshly shipped handoff and
writes an empty results block. Only the two publish workflows, which set
`MATCHDAY_SITE_BUILD=1`, put the finals into the site's snapshot, trimmed to the
fields pages read. `team-form-history.js` is packed for the pages and for
`api/_finals.js`; do not publish a JSON copy, and do not put games back into
`team_extras_<sport>.json`. `tests/test_sealed_results.py` holds the line.

Do **not** research from: `picks_log_*.json` or `ratings_elo*/ratings_h2h*`
(retired 2026-09-25; stale copies linger in old checkouts), local
`data_<comp>.json` (gitignored, only as fresh as your last local fetch, and
its team stats include the games you'd be testing), or `data/trdlab.sqlite3`
in this repo (empty — the engine's working DB lives with the engine). A
research pass that finds "too little data" has almost certainly read one of
these; check the table above first.

### The two chances on a team page (2026-12-23)

`pipeline/team_percentages.py` joins every final to its pick; the browser only
looks the answer up. A new spelling in the pick record goes in its `ALIASES`
(never loosen the matching). A game that missed the lock shows the last forecast
published before kickoff, kept in `pregame_picks.json`: each ship appends to it
and commits it, it holds no prices or scores, and it is never graded.
`picks_check.py` (hourly) opens an issue naming any team whose pages go blank,
or if the exported graded record is cut short. Never fill a dash with a forecast
made after the game, or with a neutral-site basketball line (30% are swapped).

## Departments

Specialist subagents are organized into de facto departments. Each agent's file
(`.claude/agents/<name>.md`) is authoritative for its exact scope — this table is a map, not a
replacement.

| Department | Agents | Owns |
|---|---|---|
| Data & Prediction Engine | `data`, `predictions`, `prediction-auditor`, `sports-rules` | Provider pipeline integrity → model logic & grading → independent audit → competition-format rules. `predictions` builds/grades; `prediction-auditor` checks it independently; `sports-rules` is the neutral rulebook both defer to. |
| Experience | `ui`, `accessibility`, `content` | Layout/interaction, inclusive access, editorial copy & SEO content. |
| Engineering & Ops | `development`, `devops`, `security`, `qa` | Implementation, deployment/reliability, defensive review, release verification. |
| Growth & Distribution | `seo-growth`, `social-media`, `analytics` | Discoverability, X/social publishing, measurement & reporting. |
| Trust & Legal | `compliance` | Provider terms, licensing, attribution, betting/legal disclosures. |
| Coordination | `product` | Resolves ownership overlaps between the above; turns goals into scoped requirements. |

**Handoff convention:** when a task crosses department boundaries or ownership is unclear,
route it to `product` rather than guessing. Domain agents report evidence and conclusions; they
don't edit files unless the parent (you, or the coordinating agent) explicitly assigns
implementation work.

## Release notes and the build label

Every pushed site change needs a release-note entry. Add a **new file**
`updates/<build>.json` — never edit an existing one — then regenerate:

```bash
python pipeline/build_updates.py
```

```json
{"rank": 115, "date": "Build 0731A", "tag": "Fix", "title": "…", "items": ["…"]}
```

`rank` orders the list (highest = newest); use the previous highest plus one.
The displayed build label in the top strip and on the Updates page is **derived
from the newest entry** — do not hardcode a build string anywhere.

`updates.js` is generated and committed only so a plain static file server works
locally. Never hand-edit it, and never resolve a conflict in it by hand —
regenerate instead. `test_release_notes.py` fails if it drifts out of sync.

This layout exists because a single shared `SYSTEM_UPDATES` array literal made
**every** pull request conflict with every other one: each change prepended to
the same lines. One file per build removes the shared line entirely.

## Generated files are bot-owned

`posts.json` and the
rendered `posts/*.html` are committed back to `main` by the hourly workflow. Do not hand-edit them on a
feature branch; change the code that writes them. If a branch already carries
such a change, resolve in favour of `main`'s copy.

## The game archive is the raw record; everything else is derived

`archive/games/<comp>/<season>.csv` is Matchday's own copy of every finished
game it has seen. **It is private** (2026-12-15): CFBD's and CBBD's terms forbid
a standalone dataset or mirror and this repository is public, so `archive/` is
gitignored. The publisher keeps it in its Actions cache and
`pipeline/private_archive.py` rebuilds any season the cache lacks from the
providers (a handful of quota-checked calls), then archives each run's finals
from `data_<comp>.json` at no cost. The PC copy is in
`Desktop\TRDLab\data\matchday-archive`. Never commit it back. It exists because nothing else here keeps one: `data_*.json`,
every `*_cache.json` and the nflverse play-by-play are all gitignored, and a
dark provider otherwise meant a dark sport (CFBD for three weeks).

Two tables, because a final score cannot produce an adjusted-efficiency rating:
`archive/games/` always, and `archive/box/` for team box detail wherever a
source provides it — possessions (`FGA - ORB + TO + 0.475*FTA`) are what tempo
and efficiency need. **`archive/box/` stays empty in this repository**: the only
licensed box source is CBBD, whose terms forbid a standalone dataset or mirror,
and this repository is public. The engine (TRDLab) already pulls CBBD's
`/games/teams` box scores each weekly run with a verified field mapping and
computes possessions privately; publish only what is derived from them
(ratings, tempo, efficiency). See `docs/research/2026-12-15-basketball-box-source.md`.
Highlightly's free plan carries the full team box (checked 2026-12-05), but its
terms bar publishing its rows as a dataset and this repository is public, so
it cannot fill `archive/box/`. The owner dropped it on 2026-12-05 for that
reason and removed the key; do not re-propose it for the archive -- see
`docs/PROVIDER_COMPLIANCE.md`.

Two writers, deliberately separate:

- **Forward, hourly.** `game_archive.record_build()` is called from
  `fetch_data.build()` just before `data_<comp>.json` is overwritten. It costs
  **zero provider calls** — it captures games the fetch already had and was
  about to discard — and it swallows its own errors, because the archive must
  never be able to fail a deploy. `deploy.yml`'s commit-back step stages
  `archive/games/` — until 2026-10-21 it did not, so every hourly capture was
  discarded with the runner and no 2026 CFB partition ever reached `main`.
- **Backward, occasional.** `archive_backfill.py` seeds history from sources
  that cost no quota (the CFBD/CBBD caches already on disk, the current
  `data_<comp>.json` payloads, and -- hourly in `deploy.yml` -- the TRDLab
  handoff's football `results`). Safe to re-run at any time. The handoff is
  football-only because its ids match CFBD's, never CBBD's,
  so its basketball rows put 523 second-provider rows in 2026-27 NCAAM until
  Build 1112T removed them. Its mascot names map to a pipeline name only on
  whole words not followed by a school qualifier ("Texas" never claims
  "Texas Southern Tigers").

`record_build()` archives the whole fetched season, not the display window:
the window holds only the 40 newest finals, and on a busy basketball night
that left most of the slate unrecorded under the pipeline's ids.
`python pipeline/game_archive.py validate` also reports any game stored twice under
two ids (same final, kickoffs within 36h, one side's name matching), which
labels alone cannot see. A row from a provider that does not own its season
is kept while it is the only record of its game (a provisional placeholder,
e.g. the 215 `legacyfeed` rows in 2026-27 NCAAM) and retired by `upsert_games` once
the owner's copy lands -- resolution may choose which copy of a game stands,
never whether the game is recorded (Build 1112T broke that and lost 215
finals for a day). One-off repairs to existing rows go through
`archive_repair.py`, which never touches a score and logs every change to
`archive/corrections.jsonl`.

Two rules the archive enforces, both learned the hard way:

- **A settled score is never rewritten.** A revision is refused and logged to
  `archive/conflicts.jsonl` with the original left standing, so a provider
  cannot retroactively rewrite a published result.
- **One provider per (competition, season).** Two sources describe the same
  game with different ids and different team naming — nflverse's
  `2021_01_ARI_TEN` between "TEN" and "ARI" versus BallDontLie's
  `bdl-nfl-423945` between full club names — so nothing downstream can tell
  they are one game. Before `resolve_overlaps()` existed, NFL collected 1,709
  rows for 1,424 real games. Resolution keys on the *provider*, not the source
  label: `"BALLDONTLIE"` and `"balldontlie"` are one id scheme, and treating
  them as rivals once discarded 1,698 MLB games in favour of 113. Live pipeline
  sources outrank bulk ones, because `record_build()` keeps collecting those
  competitions under *their* ids — seeding a season from a bulk source instead
  would make the hourly hook re-add every game under a second id forever.

Validate a local copy with `python pipeline/game_archive.py validate`.

## Line endings are pinned

`.gitattributes` pins `eol=lf` repository-wide (`.bat` keeps CRLF for
`cmd.exe`), so a Windows checkout and CI see the same bytes.

## Provider quota is enforced, not assumed

Confirmed live 2026-07-31: CFBD, CBBD, and The Odds API were all sitting at zero
remaining calls for their current billing period, with no code anywhere aware
of it — predictions and market data just quietly degraded to "no data" across
the live site. `provider_quota.py` reads the real rate-limit header(s) every
provider already returns on every response and persists them to
`provider_quota_state.json` (gitignored, CI-cached the same way as
`.ci_fetch_state.json` — see `deploy.yml`'s "Restore fetch state" step). A call
is refused **before** it fires once a provider's tracked remaining budget hits
its safety reserve, instead of firing blind and finding out via a 429.

**This is automatic for CFBD and CBBD** — any code that builds
`CollegeFootballDataAdapter` or `CollegeBasketballDataAdapter` (via
`provider_adapters.py`, which every fetch/refresh script already does) is
covered with zero extra work, because the enforcement lives in each adapter's
default HTTP getter, not in each call site. The Odds API routes through
`fetch_data.py`'s own separate `_get()` and is tagged per call site with
`provider="odds_api"`.

**Adding a new provider or a new call site**: pass `provider="<key>"` to
`_get_json`/`_get_csv_text` (or `fetch_data._get`) and add a `PROVIDER_SPECS`
entry in `provider_quota.py` describing its real header names — read them off
a live response first (`curl -i` or a one-off script), never assume a number.
CFBD's configured free tier is paced against its verified 1,000-call monthly
ceiling in addition to the response's real remaining count. CBBD still uses
reserve-only enforcement because no verified ceiling is configured. CFBD and
The Odds API fail closed if the private quota ledger is missing; only an
explicit `quota_bootstrap` workflow dispatch may seed a cold ledger. When a
stored CFBD or Odds balance would block a call, their documented zero-cost
status endpoints (`/info` and `/v4/sports`) may reconcile the real balance at
most once per six hours; never use a paid data endpoint as a quota probe.

## Quota is a budget, not just a floor

The reserve in `PROVIDER_SPECS` stops a provider reaching zero. It does not
ration the period, which is why cfbd spent its entire 1,000-call month by
2026-08-10 and went dark for three weeks with the reserve working exactly as
designed. Two pieces address that, and they were built in that order on
purpose.

**Accounting (`entry["spent"]`, `entry["by_endpoint"]`).** The ledger used to
record only what a provider *said was left*, never what Matchday *spent or on
what*, so every cache TTL in this codebase was a guess nobody could check and
an exhausted budget could not be traced to the call that drained it. Pass
`url=` to `record_response()` and the spend is attributed;
`provider_quota.usage_report()` returns per-period totals and the top
endpoints, and `next_task.py` attaches them to any quota task so it names the
call that spent the budget instead of asking someone to guess at a TTL.

**Budget (`quota_budget.json`).** A daily allowance derived from budget
remaining over days remaining, with four call tiers: 1 is a fixture inside its
lock window (a pick about to be frozen permanently), 4 is slow-moving
background data. Each tier may use a stated multiple of the day's allowance,
so pressure closes tiers from the bottom up and a lock-window call is the last
thing to be refused. Pass `tier=` to `check()`; omitted, it takes the policy
default.

**It ships advisory (`"enforce": false`).** The allowances are derived from a
ceiling and a calendar, not from measured behaviour -- enforcing them before a
period of accounting exists would ration real calls against a guess, which is
the mistake the fixed TTLs already make. While advisory, every refusal it
*would* have made is counted in `budget_would_decline`. Flip `enforce` once
`usage_report()` shows where the budget actually goes, not before.

Never relax an allowance or a reserve to make calls succeed. If the budget is
mis-shaped rather than overspent, propose the change with the spend data
attached.

## Self-development loops

Three loops keep the site improving. Every loop obeys the same rule: **report
findings, never opinions.** A loop that fires without something concrete to
point at makes the agent downstream invent work to justify the trigger. Each
one must be able to say nothing, and each has a test proving the silent case is
reachable.

**Loop B -- `ui_audit.py`** (hourly). Audits the shipped HTML/CSS against
published interface requirements -- WCAG 2.2 AA contrast, focus visibility,
tap-target size, heading order, `lang`, pinch-zoom, reduced motion -- plus the
CLS and render-blocking budgets stated in the module. Writes
`ui_audit_report.json`. Every finding names a file, a line and a rule.

It reports **violations only, never taste**. "Does this look modern?" is not a
checkable question and a loop that asks it hourly answers it hourly; judging
the design is the job of whoever picks the task up, arriving with evidence.
Two false-positive classes are already fixed and regression-tested: a
translucent background is unresolvable (not flattened to opaque), and a tap
target is the selector's *subject* (not any interactive ancestor). When adding
a rule, add its silent case too.

**Loop D -- `next_task.py`** (hourly). Ranks live signals from
`fetch_failure_*.json`, `provider_quota_state.json` and Loop B's report, then
emits **one** scoped task prompt plus the guardrails. A quiet repository
produces an explicit "no action needed, do not invent work". Adjust priorities
in `PRIORITY`. A broken data pipeline outranks a quota warning, which outranks
an interface defect.

**Loop E -- the scheduled agent.** Consumes Loop D's prompt, works on a branch,
opens a PR. CI is the verifier; a human merges. It never touches a quota
reserve or the bot-owned generated files.

(Loops A and C graded and fed the retired in-house model and were removed with
it; the letters are kept so older references still line up.)

## The market price ledger

**`market_snapshot_ledger.jsonl` is irreplaceable and private.** It holds raw
bookmaker prices from The Odds API, whose terms forbid redistributing them as a
download, so since 2026-12-15 it is gitignored and was purged from this public
repository's history. The kept copy is `Desktop\TRDLab\data\market_snapshot_ledger.jsonl`
(backup in `Desktop\Projects\matchday-private-archive-2026-12-15`). A closing
price cannot be recovered after its kickoff, so never delete it, and never
commit it back.

## Static pages: what a search engine can read

The app is one document. Every view is `/?view=...` and the HTML a crawler
receives is the welcome copy followed by "Loading...", so until Build 1116A
nothing on the site had an address: the sitemap listed five URLs.

`build_static_pages.py` writes an address for every rated team, every game
with a live forecast or a locked pick, and every field-guide lesson, under
`/college-football/`, `/college-basketball/` and `/learn/`. `deploy.yml` runs it
into `_site` after the sitemap is copied, because it appends its pages to that
sitemap. It warns instead of failing: these pages must never be able to take
the app down.

- **Every address is the app itself** (owner, 2026-12-23: no look-alike pages).
  `Shell` puts the page's title, description and text into `index.html`, so a
  search engine reads the text and a visitor lands in Matchday. The app reads
  `window.MATCHDAY_ENTRY` as if the address were its `?view=` (`pageParams()` in
  `app-1-core.js`); a page marked `live=True` opens that tab, any other shows its
  text in `#view-page`. The pages carry `<base href="/">`, so app code may use
  relative file names but never a bare `#hash` link.
- **A page's text stays short.** A slow phone lays it out while the app starts, so
  a games page holds the next 60 games and newest 60 picks; every pick is linked
  from its month's page (`/college-football/games/2026-11/`).
- **It forecasts nothing.** Every number is read from
  `matchday-cfb-snapshot.js`, the file the app renders, so a page cannot
  disagree with the app. Lesson and glossary copy is read from `app-learn.js`
  for the same reason. Edit the copy there, not in the generator.
- **A live forecast is never shown as a locked pick.** Forecast pages say
  which forecast is graded; `test_static_pages.py` enforces it. The "not locked
  yet" wording was removed site-wide (owner, 2026-12-22): don't bring it back.
- **A hit rate never appears without the expected rate beside it**, per the
  scorecard's own caveat.
- **Bowls and bracketology have a page each** (`season_pages.py`): `/college-football/bowls/`
  reads the same postseason rows as the app's Bowls section, `/college-basketball/bracketology/`
  reads `bracketology_ncaam.json`. A forecast that missed the lock shows "Not graded" and never
  counts. Both addresses stay up out of season.
- **Every live Talk topic has a page** under `/talk/`, read at deploy from the
  community API's public `debate-topics` list (the Talk tab's own read). An
  unreachable API builds the `/talk/` hub with an app link and no topics.
- **Old addresses forward.** Posts from the retired model, the research
  write-ups and the old root pages are published as instant forwards by
  `generate_posts.py publish _site` (Build 1218E); never publish an old article again.
- **A finished game has a page only if its pick was graded.** The results
  window in the snapshot slides (600 games a sport), so a page built from it
  would stop existing within days. The graded record does not slide.
- Styling is `pages.css`. Its sizes are the app's own, read off the live app
  (page title and tag, section labels, the rankings table, the Home
  stat strip, the Learn cards and lesson text), scoped to `.pgIn`
  and using the tokens in `styles.css`. A size that differs from
  the app is a bug: the owner asked for one set of sizes across the board
  (2026-11-16). `ui_audit.py` audits the file.
- **One name per thing, one link per place.** The lessons are "Learn"
  everywhere, as in the app's tab. The welcome footer is one short row (the two
  sport hubs, Learn, How it works, Workshop, Legal); the cards above it already
  open the app's views. A link that names a `?view=` skips the welcome page.

To look at the pages locally, build them and serve the folder:

```bash
python pipeline/build_static_pages.py _site
python -m http.server 8746 --directory _site
```

## Tests

Run before considering prediction/data/provider changes complete:

```bash
python -m unittest discover -p "test_*.py"
```

Tests live in `tests/` (a package, so this command still finds them from the
repository root). This is the exact command `deploy.yml` runs, and `test_next_task` asserts the two
stay identical — so what you run locally is what your PR is judged by. Don't
narrow it to a named subset: this section previously listed four suites while CI
ran thirty, and the thirty themselves left 26 modules on disk gating nothing.

The suites most worth knowing by name when something fails:

- `test_trdlab_handoff.py` — the TRDLab handoff: validation and attachment
- `test_cfb_snapshot.py` — the snapshot the browser shows picks, ratings and results from
- `test_provider_adapters.py` — provider normalization and adapters
- `test_generate_posts.py` — post pages and the sitemap
- `test_provider_quota.py` — persisted quota pacing, reset probes, and provider wiring

## Compliance

`docs/PROVIDER_COMPLIANCE.md` is the live checklist of provider terms, licensing, and attribution
requirements. Owner rule (2026-12-14): Matchday and TRDLab use only providers whose terms grant
public display rights -- CollegeFootballData, CollegeBasketballData, The Odds API, Open-Meteo,
Wikipedia. No scraping, no unofficial endpoints or relays, no RSS
headlines, no prediction markets, no injury-report collection, no team logos.
`pipeline/licensed_sources.py` gates every publish. Re-check it, and update its
review date, before any change to provider sourcing, data display, or redistribution. See also
`docs/SECURITY.md` and `docs/ROTATE_KEYS.md`.

## Local run

```bash
python -m http.server 8743
```

(matches `.claude/launch.json`'s `matchday-local` config)
