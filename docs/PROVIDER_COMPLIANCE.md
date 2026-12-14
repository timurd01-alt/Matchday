# Matchday provider compliance notes

Reviewed: 2026-12-13 (Build 1213B). Only the scheduled checks for confirmed finals of existing college fixtures are enabled. CFBD and CBBD share quota. Use the existing adapters and saved receipts, never a new bootstrap. Match a provider ID and both team names, keep the settled record intact, and publish only the final score within the analysis. No raw API export. See https://collegefootballdata.com/terms sections 3–6. The old refresh, relay, news, social publishing and desktop poller remain paused. Preserve historical records and sourcing notes for review.

Reviewed: 2026-12-13 (Build 1213A). Collection hold supersedes prior exceptions for automated reads. LegacyFeed broadcasts, schedules, rankings and statistics, NCAA relay traffic, scraped history and bowls, and publisher feeds are paused. Keep refresh and social posting disabled pending permission review. Before resuming, verify API plans and public redistribution rights separately, including historical downloads, logos and the external TRDLab handoff. Existing records remain in place. This hold makes no determination of infringement.

Reviewed: 2026-12-12 (Build 1212A, display only, owner decision: shared images no longer carry the line "Independent · not affiliated with any team or league", and the bracket share cards drop the "Projection · not the official bracket" legend; their titles already say "Projected" where the field is projected. Every image still names matchdayterminal.com and the date. No provider term requires either line, so this supersedes only the 2026-12-01 note that every image carries it. No new provider, endpoint or request.)

Reviewed: 2026-12-10 (sourcing change, owner decision 2026-12-10: where to watch. The site's deploy reads LegacyFeed's public scoreboard again for one fact only: the names of the channels or services carrying a college football or men's college basketball game (`schedule_fallback.refresh_broadcasts`, called from `fetch_data.py`), for games not yet finished within the next 7 days. Which channel airs a game is a public schedule fact, like the kickoff time the owner cleared on 2026-09-23. At most three outlet names are stored per game as plain text in `watch`; LegacyFeed's network logos, links, `geoBroadcasts` media objects and every other part of the payload are discarded, and nothing is redistributed beyond the name shown on the game. LegacyBoard's scoreboard was checked first and left its `network` field empty on all 275 games sampled, so it cannot supply this. The rest of the 2026-12-03 switch stands: scores, schedules, polls and news still come from the `next` sources, and TRDLab keeps `FROM_LegacyFeed = False`.)

Reviewed: 2026-12-10 (owner decision: the LegacyFeed rule is narrowed to Matchday's own requests to LegacyFeed. LegacyFeed's terms bind the party that accesses LegacyFeed. Matchday and TRDLab have made no LegacyFeed request since 2026-12-03, and the data they read from LegacyFeed before that keeps its conditions (Launch rules, below). Data Matchday gets from a third-party provider is governed by that provider's terms, even when the provider builds it from LegacyFeed; where a provider gets its data is the provider's responsibility. Prompted by CollegeBasketballData's shot locations (`/plays`, `shotInfo.location`), whose ids are LegacyFeed's: under this rule they are CBBD data on CBBD's terms (effective 2026-08-12): display of reasonable portions and charts, and publishing derived outputs, is allowed, commercial use too; publishing its data as a standalone dataset, bulk download or public mirror, giving access to stored raw responses, and putting the key in browser code are not. Attribution is optional ("Data provided by CollegeBasketballData.com" recommended). CBBD and CFBD share one free 1,000-call monthly pool (`/info`: `sharedPool: true`). No sourcing change on the site.)

Reviewed: 2026-12-10 (Build 1210B: CFP bracket challenge, no new provider and no new provider call. The 12-team field -- seeds and team names -- is a public fact from the CFP selection committee's 2026-12-06 announcement, typed into the committed `cfp_field_ncaaf.json` by hand, not scraped. Results come from the bowl board (`bowls_ncaaf.json`) the CFP tab already builds from LegacyBoard's scoreboard through the legacy-board relay, on the 2026-12-06 terms review above: two teams, final score, state. The model's bracket and the per-game chances are Matchday's own power rating. Players' brackets are stored in the existing Vercel Postgres under the assigned pseudonymous handles, no email or free-text name; they follow the account rules already in place (claimed on sign-in, deleted with the account, guest rows purged after 18 months). The challenge is free, awards no prize and uses no betting wording, so no contest or sweepstakes rule is engaged.)

Reviewed: 2026-12-10 (terms check, no sourcing change; widens the 2026-12-09 search. RotoWire's RSS page offers feeds "for blogs and personal websites", but its terms (effective 2026-09-19) ban automated access and deriving "statistics, projections, rankings, or analysis" from its content outside personal use. Also ruled out: RotoBaller (licensed feed), an unlicensed GitHub feed built from scraped sources, LegacyData (injuries in the paid tier), BallDontLie and CFBD (no injury data), TeamRankings (no storing without consent) and FOX Sports (no scraping or ML use). No source found permits automated availability data for a public forecast at no cost. CFBD's transfer-portal data, already under the existing CFBD licence, is the one owned signal identified for testing. Notes: docs/research/2026-12-09-injury-data-sources.md.)

Reviewed: 2026-12-09 (terms check, no sourcing change. Question: can a third-party site supply college football availability (injury) data as a model-only input, never published? Every complete list traces to the official conference and CFP reports on LegacyInjury's viewer, so an aggregator is a copy of the same facts with its own terms on top: Covers.com allows only "non-commercial entertainment" with no republishing or other use of any content, and its list had not updated since about Oct 21; TheRX allows only personal and informational use and bars systematic extraction; Action Network and College Football Network refuse automated reads; API-Sports' American Football docs sit behind a bot check and its NCAA injury coverage is unverified; licensed feeds are paid. LegacyInjury still publishes no terms or robots.txt. The 2026-11-23 decision stands unchanged: conference availability reports are not collected or used as a forecast or shadow input without a conference's written permission, and model-only use does not lift it, because the SEC terms bar automated collection and the Big Ten terms bar use for public purposes. Notes: docs/research/2026-12-09-injury-data-sources.md.)

Reviewed: 2026-12-08 (repository housekeeping, no sourcing change. The unpublished embed widgets (`embed/`) and stream overlays (`overlays/`) were removed from this public repository; the owner keeps them privately as future products. Neither was ever served by the site, so nothing a visitor sees changes. Re-run this review before either launches.)

Reviewed: 2026-12-07 (embeddable widgets in `embed/`, built but NOT published: the owner kept them as a future product the same day, so the deploy does not copy them and `tests/test_embed_widgets.py` keeps it that way. Re-run this review before they launch. As built: a ratings table and a game card that other sites put in an iframe, plus a page that builds their code. No sourcing change and no new provider call. What a widget shows is what the site already publishes: Matchday's own TRDLab power rating (top 25, rank, record, rating, weekly movement) and its live win chances and projected scores for the next eight days, written at deploy by `build_embed_data.py` from the same `trdlab_picks.json` the app reads. The market's chance is left out on purpose, as in the CSV downloads, because The Odds API's terms bar republishing its prices as a data file; `tests/test_embed_widgets.py` fails if the word "market" reaches an embed file. Team logos are the same files the site already serves from `team-logos/`. Records are public facts. Each widget links back to the matching Matchday view. Own-data mode: an embedder may point a widget at their own public CSV or JSON (https only) and must name the source; the widget then shows "Data: <their source>" instead of the Matchday mark, refuses a source named Matchday or TRDLab, and never labels the numbers as Matchday's rating. That data is fetched by the visitor's browser straight from the embedder's link, is not stored or republished by Matchday, and is the embedder's responsibility; only logos from Matchday's own set are drawn (img-src 'self'). The widgets are free. Any paid or commercial widget tier would need this checklist re-run first, including the stored LegacyFeed-sourced data condition below.)

Reviewed: 2026-12-06 (documentation only, no sourcing change. The Launch rules' LegacyFeed section still read as if LegacyFeed were a live source. It now records the 2026-12-03 switch: TRDLab runs with `FROM_LegacyFeed = False` and the deploy with `MATCHDAY_SOURCES: next`, so neither makes an LegacyFeed request; the 2026-09-23 rule is kept, marked historical. It also lists the LegacyFeed-sourced data still stored and in use -- TRDLab's past seasons and pre-switch football play-by-play, from which EPA figures are still computed, and this season's NCAAM preseason rosters -- and states that the "no paid tier or LegacyFeed-derived data product" condition still binds that data, so any commercial use needs a review of this section first.)

Reviewed: 2026-12-06 (terms check of Builds 1205N-1205Q, no sourcing change. LegacyBoard's Terms of Service (legacyboard/tos, last updated 2023-02-21; operated by Turner Sports Interactive for the NCAA) read live. Section 4 (Intellectual Property) lists "statistics, updated scores" among NCAA Content, owned or licensed by the operator, and bars reproducing, publishing or commercially exploiting it except as the terms allow; it also asks that infringing material be removed within 24 hours of a request. No clause on automated access, scraping or robots was found, and no dataset clause like Disney's. Linking: a non-commercial fan site may use a plain word link, never the NCAA logo. Findings: (1) scores and per-game statistics are facts, not copyrightable in the US (Feist, 1991), and real-time game scores and statistics specifically were held to be facts free to transmit in NBA v. Motorola (2d Cir. 1997). Section 4 therefore binds as a contract only on whoever accepts the terms by using LegacyBoard. Matchday never requests LegacyBoard: the legacy-board relay (legacy/legacy-board, MIT, public instance limited to 3 requests a second per IP, which Matchday's 30 s edge cache stays well inside) does, under the owner's 2026-12-02 rule that the liability of a third-party scraper is the scraper's. (2) Matchday shows its own selection and layout of the facts (named fields only, `trimTeamStats` / `trimPlayers`), never LegacyBoard's text, photos, video, logos or page arrangement, and stores no box or player row. (3) The site is free, carries no ads or betting links, and credits LegacyBoard in legal.html. (4) Takedown: setting `LIVE_UPSTREAM` in the Vercel project to an unreachable URL makes every live and box request fail closed (live scores and the box section simply stop showing) once the Vercel project is redeployed, which meets the 24-hour removal clause without a site release. Residual risk: the operator could still object by letter; the response is that switch, then a written reply. This is an engineering checklist, not legal advice.)

Reviewed: 2026-12-05 (Build 1205Q: player lines and finished games' box scores, through the same legacy-board relay and `api/live.js` `game=` route. The relay now also returns trimmed player lines: basketball name, number, position, starter flag, minutes, points, rebounds, assists, steals, blocks, turnovers, fouls and shooting; football passing, rushing and receiving lines (name plus attempts, yards, touchdowns, interceptions, longest). Every field is named in `trimPlayers`; LegacyBoard's player object is never passed through. Box scores are now shown for finished games as well as live ones, including this season's earlier results: `live_ids.py season` reads each past LegacyBoard scoreboard once per deploy (marked done once every game on it is final; about 52 boards the first time, a board or two a day after), and stores only LegacyBoard game ids, keyed by Matchday's game number, in `ncaa_ids_cache.json` (gitignored, CI-cached, never published). `build_team_form.py` stamps those ids onto the season finals the Results tab already shows. Box and player data are fetched on demand when a match window is opened, edge-cached an hour once final, and never stored in a tracked file, archived, offered as a download or fed to a forecast or a grade -- the repository is public, so no box or player row may be committed. Same public game facts as Build 1205P, now with player names and their game lines. legal.html's LegacyBoard row and roadmap.html are updated to say so.)

Reviewed: 2026-12-05 (Build 1205P: live team box scores in the match window, from LegacyBoard's box score through the same legacy-board relay and `api/live.js` (`game=` route, LegacyBoard game id validated as digits only). Team totals only -- shooting, rebounds, assists, turnovers, steals, blocks and fouls for basketball; yards, downs, turnovers, penalties and sacks for football. No player names or player lines are fetched into the page or shown. Shown only while a game is in progress, fetched on demand when its match window is open, edge-cached 30 s (an hour once final); nothing is stored in a tracked file, archived, offered as a download or fed to a forecast or a grade. Team box totals were already published for a few finals through `fill_from_ncaa`; this is the same footing, live.)

Reviewed: 2026-12-05 (Build 1205N: live scores. Games in progress show the current score, period and clock, read from LegacyBoard's public scoreboard through the same free legacy-board relay already used for final scores and the bowl list (no key, no quota; public instance limited to 3 requests a second per IP). The browser reads it through Matchday's own Vercel function `api/live.js`, which returns only game id, state, period, clock and the two scores for live and just-finished games, edge-cached 30 s so the relay sees about two reads a minute per sport. Fixed upstream paths only, so it is not an open proxy. The hourly build stores only LegacyBoard's game id on each near-kickoff fixture (`live_ids.py`); no live payload, statistic, box score, logo or image is stored in a tracked file or republished as a dataset, and nothing live feeds a forecast or a grade -- the graded final still comes from the hourly pipeline. Same public facts as the existing final-score scope (two teams, score, status) plus the game clock; LegacyBoard is read by a third-party relay, per the owner's 2026-12-02 rule on third-party sources. Research: docs/research/2026-12-05-live-scores.md.)

Reviewed: 2026-12-05 (terms check before integration, no sourcing change yet. Question: may Matchday use Highlightly (highlightly.net, free Basic plan, key `HIGHLIGHTLY_KEY`) for live scores and NCAAM/NCAAF box scores, and may those box scores go into the git-tracked `archive/box/`? Terms read live: `highlightly.net/terms/` (last updated 2026-11-03) and `highlightly.net/privacy/` (2026-08-08). §6.1 allows storing the data and displaying it to the end users of Matchday's own products, and bars supplying it to third parties "raw or transformed", including through Matchday's own API, feed, webhook, file export, download or dataset, or as a proxy or mirror. §6.2 bars systematically extracting or re-using a substantial part of the database (EU database right). §7 bars using the data to "operate, facilitate, or support" gambling or betting, circumventing usage limits, and building a competing database. §4.1: the free plan "is not subject to the same terms as paid plans"; §12: access may be ended without notice. No attribution, cache-duration or non-commercial clause was found; governing law is Slovenia and the EU. Findings: (1) **this repository is public**, so committing Highlightly rows to `archive/box/` or any other tracked file -- raw, or transformed per game such as possessions or per-game efficiency -- would publish them as a downloadable dataset. They stay in private storage (TRDLab's local database or a gitignored path); a mistaken commit stays in git history permanently. (2) Live scores, a game's box lines and Matchday's own ratings computed from them may be shown on Matchday's pages, in payloads sized to what a page shows, never a season-wide file. (3) The Build 1203H CSV downloads and any other download carry no Highlightly-derived per-game field. (4) Matchday's market comparison is a forecasting benchmark, not a betting service; with no sportsbook links, stakes, returns or betting wording (already the site rule) §7's gambling bar is not engaged. Odds are not on the free plan and are not used. (5) Highlightly's own `predictions` / live win probabilities are never used or shown (own-ratings rule). (6) Highlightly does not own the logos it serves (§6.3); its image URLs are not used. This is an engineering checklist, not legal advice; the §6.1/§6.2 reading would need a lawyer to be certain. Standing rules are under Provider-specific checks.)

Reviewed: 2026-12-04 (Build 1204Q: disclosure-only review of legal.html, roadmap.html and qa.html against the live sourcing. The Legal sources table now lists what the deploy reads since the 2026-12-03 switch -- CollegeFootballData (incl. AP/CFP rankings, the 247Sports talent composite and the DraftKings line used only when The Odds API has no price, shown only as a win chance), CollegeBasketballData, LegacyBoard's scoreboard via legacy-board, The Odds API, LegacyOdds, LegacyBoard/LegacyNews/LegacyNews headlines, Wikipedia (CC BY-SA, linked) and Open-Meteo -- and records that LegacyFeed was read for public facts until 2026-12-03 and is not read now. Privacy names GitHub Pages, Vercel and Google Fonts. No provider call, field or redistribution change.)

Reviewed: 2026-12-05 (Build 1205A: every team page's written program history in `team_stories_ncaaf.json` / `team_stories_ncaam.json` is rewritten to describe each program's identity and culture -- how it plays, its campus, town and region, its traditions, its self-image and what its rivalries mean -- instead of listing titles and awards, which stay in the tiles and milestones. The text is still Matchday's own, newly written from each program's Wikipedia article (CC BY-SA) and public school history, facts only, with no copied or sentence-by-sentence paraphrased prose; no current coaches, rosters or running totals. The collapsed "What these numbers mean" still names the sources. No provider, quota, data display or redistribution change.)

Reviewed: 2026-12-04 (Build 1204P: every rated team page adds a short written program history in Matchday's own words, stored in `team_stories_ncaam.json` / `team_stories_ncaaf.json` and merged into `team_history_<sport>.json` by `build_team_history.py`. The facts come from each program's Wikipedia article (CC BY-SA) and public school history; the text is newly written, not copied or paraphrased sentence by sentence, and carries facts only (titles, famous players and coaches, arenas, conference moves). No current coaches or running totals. The collapsed "What these numbers mean" names the sources. The basketball bids table now also matches "Southern", "Cal Baptist" and "IU Indy"; vacated appearances (Northern Colorado 2011, Stephen F. Austin 2015/2016/2018) stay out of the counts as the source lists them. No provider, quota or redistribution change.)

Reviewed: 2026-12-04 (Build 1204O: the CFP tab's Bowl season cards add each bowl's name, stadium and city, read by `bowl_slate.py` at deploy from Wikipedia's "<season>-<yy> NCAA football bowl games" page (REST HTML, its "Non-College Football Playoff games" table). Only facts are taken -- bowl name, date, kickoff, stadium, city, the two teams for matching -- into Matchday's own fields in `bowls_ncaaf.json`; no prose, layout, image or logo is copied. It is one request per deploy, made only while LegacyBoard's relay lists bowls (mid-December to January), with the site's descriptive client name; a failed read leaves the cards without names and never fails the deploy. CC BY-SA attribution is in the file's `source` field and the section's collapsed How these work. No provider call or quota is involved. Football team pages' new Play style block is Matchday's own derived numbers from the play-by-play the model already prices, the same scope as the published EPA per play; no play row is published.)

Reviewed: 2026-12-04 (Build 1204L: team pages add a Program history block built by `build_team_history.py` from seven Wikipedia list pages (NCAA tournament bids by school, the men's basketball champions and Final Four lists, FBS poll-era national championships, Heisman Trophy winners, FBS bowl records, College Football Playoff appearances). Only facts are taken -- counts, years, scores of title games, award winners' names and positions, bowl names -- and written into Matchday's own fields in `team_history_<sport>.json`; no prose, table layout, image or logo is copied, and the downloaded pages stay local (`.history_src/`, gitignored). Facts are not copyrightable; Wikipedia's CC BY-SA attribution is given in the team page's collapsed 'What these numbers mean' and in the file's `source` field. Wikipedia is fetched by hand with a generic client name, never on a schedule. No provider call, quota, market data or LegacyFeed content is involved.)

Reviewed: 2026-12-04 (Build 1204B: the Scorecard's 'Did the market come around?' block reads the existing `market_snapshot_ledger.jsonl` (The Odds API and LegacyOdds consensus no-vig probabilities, already collected hourly) for finished, graded games only. What is published is aggregate only: counts of games where the price moved toward or away from Matchday's number, the average move in percentage points with its 95% range, and the median hours tracked. No per-game price, odds format, bookmaker name, stake or return is shown or written to any file, so The Odds API's bar on raw or derived data files is kept; the summary sits in `matchday-cfb-snapshot.js` beside the existing derived market comparison. The block links the Legal page's not-gambling-advice section. The basketball rooting guide is Matchday's own bracketology simulation output, and the share cards' new X / Portrait / Story shapes change only the image size, under the 2026-12-01 card rules. No new provider calls, sources or fields.)

Reviewed: 2026-12-03 (Build 1203L: the app's new Teams view shows, for each rated team, what the static team pages already show -- Matchday's own ratings, ranks, rating history, locked picks and their graded results, final scores (public facts) from Matchday's own game archive, and bracketology odds -- plus the market's chance beside each pick as a derived value on a page, as the Scorecard already does. The deploy writes `team_extras_<sport>.json` for it, holding only Matchday's own derived values and archive final scores: no market price, so The Odds API's bar on data files is kept, and a test asserts it. No new provider calls.)

Reviewed: 2026-12-03 (Build 1203J: the CFP Playoff tab lists every FBS bowl from LegacyBoard's public postseason scoreboard through the same free legacy-board relay already used for scores -- two teams, kickoff, status and score only, no names of bowls, logos, statistics or raw payload republished beyond the derived `bowls_ncaaf.json` the tab reads. No CFBD call is added: CFBD carries bowl names but every call is from the shared monthly allowance. Each game shows Matchday's own forecast or its own rating rule; no market price. Basketball team pages add last season's record and postseason finals from Matchday's own game archive (public final scores) and Division I ranks for the four factors, which are Matchday's own derived values.)

Reviewed: 2026-12-03 (Build 1203H: each sport publishes two CSV downloads, `/<sport>/data/ratings.csv` and `/<sport>/data/record.csv`. They hold Matchday's own ratings, the locked picks with the model's own probability, the graded result and the final score (public facts). The market probability is deliberately left out: The Odds API terms bar raw or derived data as downloadable data files, and CBBD/CFBD DraftKings lines are never shown at all. No new provider calls, logos or payloads.)

Reviewed: 2026-12-03 (Build 1203G, owner decision 2026-12-02: everything from
CFBD/CBBD from now on, all stored data kept. TRDLab, the owner's private engine,
no longer makes any LegacyFeed request: its scoreboard, game summaries and
play-by-play, public odds, injuries and roster reads are switched off. Schedule,
results, box scores, football plays and pregame lines come from
CollegeFootballData and CollegeBasketballData on the existing keys and shared
monthly allowance (paced in TRDLab's `quota.py`); live state and final scores
from LegacyBoard's public scoreboard through the free legacy-board relay -- the same
public facts as the LegacyFeed final-score scope (two teams, score, status), no
statistics, logos, images or raw payload published. The free price behind a
pick's market percentage, when The Odds API has none, is now CBBD/CFBD's
DraftKings line instead of LegacyFeed's public odds; only the derived percentage is
shown, never the line, book or raw payload. LegacyFeed rows already stored are kept,
archived and private. The site's own LegacyFeed final-score and schedule fallbacks
are unchanged by this entry.)

Reviewed: 2026-12-01 (Build 1201F: Research charts can be saved or shared as a
PNG drawn in the visitor's browser. Each image shows one chart or a short
ranked list (at most ten rows a side) of Matchday-derived figures already on
the page: power rating, strength of schedule, contender zone, heat index, and
the TRDLab efficiency and defense figures computed from play-by-play under the
2026-09-23 owner decision. No market price, bookmaker name, raw payload or
whole table is drawn, so The Odds API terms (updated 2026-08-31: derived values
may be displayed; raw data may not be redistributed as a product or
downloadable data files) are not engaged. School marks are the existing local
`klunn91/team-logos` set, for identification only, and every image carries
"Independent - not affiliated with any team or league". No new provider,
endpoint, request or server.)

Reviewed: 2026-11-29 (owner decision: while CFBD is dark, `schedule_fallback.py`
may also **add** a game LegacyFeed's public scoreboard lists for the next ten days
that the frozen schedule lacks -- the conference championships. Same public
schedule facts already allowed: the two teams, the announced kickoff time, the
venue name and the game's published title. A game is added only when both teams
already exist on Matchday's schedule and LegacyFeed marks the time announced. No
statistics, odds, logos, images or raw payload are taken.)

Reviewed: 2026-11-29 (Build 1129B: the LegacyFeed final-score fallback can now match a Division I team's game against a non-Division I opponent whose name differs between feeds, when the Division I side matches exactly, is in only one game on that date's board, and the opponent names share a distinctive word. Same approved public-facts scope as the 2026-09-12 amendment: home score, away score and "finished" only, for fixtures already on Matchday's schedule. No new source, field, request or redistribution.)

Reviewed: 2026-11-28 (Build 1129A: the LegacyFeed final-score fallback now also settles fixtures whose schedule kickoff is the midnight-Eastern date-only placeholder, matched on that date's board by both team names, and reads the existing `trdlab_handoff` school-name alias table. Same approved public-facts scope as the 2026-09-12 amendment and Build 1118B: home score, away score and "finished" only, for fixtures already on Matchday's schedule whose kickoff has passed. No new source, field, request type or redistribution.)

Reviewed: 2026-11-23 (terms check, no sourcing change. Question: may the
conference QB availability facts collected by `qb_availability.py` since
2026-10-25 also feed TRDLab's QB-injury shadow experiment? Terms read live:
- **SEC** (`secsports.com/fbreports` footer → Disney Terms of Use,
  `disneytermsofuse.com/english/`, last updated 2024-05-24): bans accessing,
  copying or extracting Disney Products by "robot, spider, script, or other
  automated means", including for data mining, web scraping or "compiling...
  any collection of data". Explicit prohibition on automated collection.
- **Big Ten** (`bigten.org/sports/2026/7/22/terms-of-use.aspx`, no revision
  date): Content "only for Your personal and non-commercial use"; no copying,
  display, publishing or other use "for commercial or public purposes" of any
  Content "including... any information" without prior written approval;
  caching prohibited.
- **ACC, Big 12, Mountain West** (footers → SIDEARM Terms of Service,
  `sidearmsports.com/terms-of-service`, last updated 2023-04-11): personal,
  noncommercial use; "Copying or storing of any Content for other than personal
  use is expressly prohibited without prior written permission". No scraping
  or data-mining clause; "Content" is defined by example (articles,
  photographs, images, audio, video) and availability facts are not named. No
  Mountain West availability page was found.
- **LegacyInjury** (the vendor whose public endpoint the collector calls):
  no terms of use published (`/terms`, `/terms-of-service`, `/terms-of-use`
  all 404) and no robots.txt on `app.LegacyInjury.com`. The conferences'
  terms are treated as governing their own reports; calling the vendor
  directly is not a way around them.
Under the plain text, SEC and Big Ten do not permit automated collection or
public use without written permission; ACC and Big 12 are unclear (facts vs
"Content"). (The matchup display approved on 2026-10-25 was already removed
the same day, Build 1025F; only the hourly collector was still running.)
**Owner's decision, 2026-11-23: we can't use them.** Build 1123D removes
`qb_availability.py`, its hourly `deploy.yml` step and commit-back, its test,
and the stored facts (`archive/availability/ncaaf.jsonl`,
`qb_availability_snapshot.json`, `qb-availability.js`; recoverable from git
history only for audit). Conference availability reports must not be
collected, stored, displayed or used as a forecast or shadow input unless a
conference grants written permission. TRDLab's
`scripts/qb_report_collector.py` (same endpoint, plus American and MAC) is
covered by the same rule; its scheduled task is disabled.)

Reviewed: 2026-11-18 (Build 1118B: the LegacyFeed final-score fallback already used for football now also settles men's basketball games that CollegeBasketballData still lists as live or unplayed 2.5 hours after tip. Same approved public-facts scope as the 2026-09-12 amendment: home score, away score and "finished" only, for fixtures already on Matchday's schedule, from LegacyFeed's public Division I scoreboard. No statistics, odds, team data or raw payload is taken or stored, and the scoreboard never adds a fixture.)

Reviewed: 2026-11-12 (Build 1112T: football Results now also lists archived finals -- teams and final scores already held in Matchday's game archive from the pipeline and the TRDLab handoff's `results`. Fifteen archived team names corrected to the handoff's own names; one tiny archive guard. No new provider calls, fields, sources or redistribution.)

Reviewed: 2026-11-11 (daily scorecard publication reads only the engine’s existing frozen cards and grades. No new provider calls, raw odds, retained fields or redistribution. The existing derived market comparison and caveats are preserved.)

Reviewed: 2026-11-08 (social posting schedule: up to twelve scheduled runs a
week, at most one X post and one TikTok draft per run, at most three a day per
platform, plus Top 25 reply threads on X built from Matchday's own ratings. The
content rules above are unchanged; bracketology posts carry Matchday's own
projection, labeled as not the NCAA committee's, and only after its early
phase. Publishing remains off until SOCIAL_PUBLISHING is "on".)

Reviewed: 2026-11-08 (social publishing returns, opt-in and off by default.
social_publish.py posts to X through the official v2 API (OAuth 1.0a user
context) and uploads videos to TikTok as inbox drafts through the Content
Posting API (`video.upload` only; a person posts from the app). Every post is
built from content_engine items: Matchday's own ratings, ballot, live model
reads and graded record, plus one derived no-vig market percentage per game,
the same user-facing analytic the site already shows. No provider feed, raw
odds, LegacyFeed statistics or LegacyFeed content is posted. Team marks appear in graphics
for identification under social/logos/README.md. Upset posts carry
"Forecast, not betting advice". Publishing requires the SOCIAL_PUBLISHING
repository variable set to "on"; credentials live only in GitHub secrets or a
gitignored local token file. Re-check X's and TikTok's automation and
developer terms before enabling it, and whenever posting volume changes.)

Reviewed: 2026-11-06 (The Odds API game-odds fetch now requests the `us` bookmaker
region instead of `eu` for college football and basketball. Same provider, same
endpoint, same one credit per call; display and redistribution rules unchanged.)

Reviewed: 2026-11-06 (the basketball Home card displays team names and regions
from the existing validated Bracketology projection. The full view also uses
the handoff freshness dates to decide availability. No new provider sourcing.)

Reviewed: 2026-11-06 (matchup rank labels now use the same published Matchday
power-rating rows as Rankings for both college sports. No new provider calls,
retained fields or redistribution; official AP/CFP tables remain separately labeled.)

Reviewed: 2026-11-01 (CFP committee rankings use the existing LegacyFeed public
rankings endpoint under the owner-approved common-knowledge facts rule. Retain
only team names, published ranks, movement, records, season and publication
date. No raw payload, analysis, images or statistics are retained. Attribute
the committee; distinguish the bracket projection from official matchups.)

Reviewed: 2026-10-25 (official SEC, Big Ten, ACC and Big 12 football
availability facts from their publicly embedded LegacyInjury viewer,
`/api/get-publish-public`, with no authentication or staff endpoints. The
owner requested collection and display. Retain only QB names, jersey numbers,
reported status, teams, matchup date, report publication time, collection time
and official source link. Do not retain or redistribute report images, logos,
fonts, medical explanations, diagnoses, raw responses or full roster content.
Four bounded public reads per site refresh, failures preserve last-good facts.
Availability is public participation status, not proof of an injury or its
reason. No forecast input or change to the frozen TRDLab package.)

Reviewed: 2026-10-25 (AP refresh now preserves published tied ranks instead of
rejecting a complete tied Top 25. Same approved LegacyFeed public-facts endpoint;
only team names, ranks, records and movement are retained. No sourcing change
or raw provider payload redistribution.)

Reviewed: 2026-10-21 (cleanup only, no sourcing change. Review entries and
provider checks that applied only to retired sports or retired providers
(football-data.org, API-Football, BALLDONTLIE, Big Balls, nflverse,
OpenFootball) were removed; they remain in git history. Live providers are
unchanged: CFBD, CBBD, The Odds API, LegacyOdds (college fallback),
LegacyData (disabled), Open-Meteo, LegacyFeed public facts, News RSS.)

Reviewed: 2026-10-10 (the NCAAM preseason rating now uses each team's posted
2026-27 roster from LegacyFeed's public team-roster endpoint -- who is on a team is a
common-knowledge fact under the LegacyFeed rule -- in place of the transfer-portal
guess where a roster is posted. Only the derived per-team rating is published.
Also downloaded for research inside TRDLab, not used by the published model
and never displayed or redistributed: sportsdataverse's `ncaa_mbb_matchup_stints`
release (lineup stints built from stats.ncaa.org official play-by-play), from
which a lineup-based player impact was computed and backtested; it did not
improve the team forecast and is not live. The release's repository declares no
license (NOASSERTION); re-check its terms before any published use.)

Reviewed: 2026-10-09 (the FAQ and Legal pages now state the site is a
non-commercial hobby project: no ads, subscriptions, affiliate links, paid
placements or sponsorships, and no plans to add any. This is a statement of fact
about the site, not a license: as recorded below, no source is enabled because
the site is noncommercial, and every provider keeps its own review. Also
recorded: the NCAAM preseason rating (computed in TRDLab, published here as
team ratings only) now uses CBBD `/recruiting/portal`, `/recruiting/players`
(247Sports composite ratings, licensed through CBBD) and `/stats/player/season`
on the existing key, and LegacyFeed's public NBA draft board for which college players
were drafted. Only a derived per-team rating adjustment is published; no player
names, portal entries, recruit ratings, win shares or draft data are displayed
or redistributed. LegacyFeed draft selections are covered by the LegacyFeed rule as
settled by the owner on 2026-10-09: LegacyFeed may supply **any common-knowledge
public fact** (scores, schedules, kickoff times, AP Top 25, rosters, transfers,
draft picks, coaching hires, headlines); still excluded are LegacyFeed's statistics,
odds, analysis, written content, logos, images and raw payloads. Wikipedia roster pages
were tried and are now only a fallback; only facts (who left, who arrived) are
read from them, none of their text.)

Reviewed: 2026-09-27 (NCAAF roster tiers return to the expanded view's roster
card. Source: the 247Sports Team Talent Composite via the already-licensed
CollegeFootballData `/talent` endpoint, at most one request per season and none
once `roster_talent.json` holds the season. Only a derived tier label per FBS
team (Elite / Strong / Average / Below average / Weak, by rank among FBS teams)
is stored or displayed -- never the raw composite score. The first edition was
built from TRDLab's already-licensed 2025 composite snapshot (CFBD's monthly
quota was exhausted), so it made no request; the card cites the source and the
composite season.)

Reviewed: 2026-09-26 (NCAAM bracketology presentation consumes only the owner-
authorized TRDLab derived handoff. No new provider calls, raw statistics
feed, sportsbook content or new logos. Explicit local mock data is excluded
from the public site. Missing/stale handoffs never fall back to UI formulas.)

Reviewed: 2026-09-26 (CFP readability redesign reuses the existing local school
marks, AP projection, seeds and scores. Display names are shortened only in the
view; no provider, endpoint, new imagery or redistributed data is introduced.)

Reviewed: 2026-09-25 (the retired in-house model is removed. No provider,
endpoint or display is added. Three fetches stop: CFBD team talent, CBBD
recruiting ratings, and The Odds API championship outrights -- each existed
only to feed the removed model. The Matchday Terminal X publisher is removed,
so nothing is posted to X. Every pick, probability and rating on the site now
comes from the TRDLab handoff under its existing review; fixtures, scores,
game odds, weather, injuries, news and standings are fetched and displayed as
before.)

Reviewed: 2026-09-24 (the CFP first-four-out row compares the already-published
AP poll with the current projected field. It reuses existing school marks and
records; no new provider, endpoint, or raw payload is introduced.)

Reviewed: 2026-09-24 (connected CFP presentation uses the existing published
field, final scores, and existing local school-mark library. No new source,
endpoint, raw payload, or LegacyFeed imagery is introduced.)

Reviewed: 2026-09-23 (owner decision, later the same day: LegacyFeed's **public
knowledge is not off the books**. Schedule facts -- which teams play, the
date, and the announced kickoff time -- are public facts like a final score,
and Matchday may take them from LegacyFeed. `schedule_fallback.py` now refreshes the
kickoff time of fixtures already on Matchday's schedule from the public
scoreboard while CFBD is dark, and the site takes the same facts from the Bet
Better handoff's LegacyFeed-sourced `fixtures`. Still excluded: statistics, odds,
content, logos, images and raw payloads.)

Reviewed: 2026-09-23 (LegacyFeed sourcing rule rewritten: public facts only -- final
scores, AP Top 25 rank/team, news headline+link -- never LegacyFeed statistics or
content. TRDLab's private play-by-play use recorded as an owner decision:
only its derived figures reach the site.)

Reviewed: 2026-09-22 (the existing AP-poll and TRDLab display now applies
the CFP's published 2026-27 qualification and seeding rules, uses already-held
ratings only to project unranked conference champions, and resolves the
Massachusetts/UMass school alias. No new feed, endpoint, or raw redistribution.)

Reviewed: 2026-09-22 (the existing Odds API game-odds fetch begins within
24 hours of kickoff instead of three, without changing its endpoint, cache,
quota reserve, or output fields. The expanded view may also show the already-
published TRDLab market probability, labeled as a dated snapshot rather
than a live bookmaker quote. No raw provider feed is redistributed.)

Reviewed: 2026-09-22 (the expanded matchup removes a repetitive generated
"Why" claim and opens the existing opponent-adjusted comparison by default.
No new provider, endpoint, redistributed field, restricted payload, or LegacyFeed
content was added.)

Reviewed: 2026-09-22 (the Scorecard rearranges the existing public model,
market, calibration, and lock-policy fields without adding a provider,
endpoint, redistributed field, restricted payload, or LegacyFeed content.)

Reviewed: 2026-09-22 (the Pages artifact now omits duplicate scorecard evidence
snapshots and duplicate NCAAF TRDLab match attachments that the browser
does not read, while retaining the displayed summaries and shared handoff.
No provider, endpoint, visible data claim, license, or LegacyFeed content changed.)

Reviewed: 2026-09-22 (conference cards now explain already-published ratings
with top and bottom team names; the matchup "Why" panel summarizes existing
team metrics without introducing new data. Community chooses the latest
already-published TRDLab read. No new provider, endpoint, restricted
payload, redistribution field, or LegacyFeed content was added.)

Reviewed: 2026-09-21 (Community now displays the two model probabilities
already present in the TRDLab handoff and snapshots its pick when a user
locks theirs. Fixture alias deduplication and two corrected local school-logo
mappings add no provider, endpoint, raw payload, redistribution field, or LegacyFeed
content.)

Reviewed: 2026-09-21 (conference and power-rating records now reconcile
completed games already present in the published TRDLab handoff, including
non-conference results. This adds no provider, endpoint, raw payload, new
redistribution field, or LegacyFeed content.)

Reviewed: 2026-09-21 (existing local school marks are now shown in ranking
and community-pick views, with the same monogram fallback. No new marks,
provider, data source, redistribution field, or LegacyFeed material was added.)

Reviewed: 2026-09-21 (school-mark rendering and existing local filename
matching only. The marks still come from the previously reviewed local
`klunn91/team-logos` library; unavailable schools show a monogram rather than
another school's mark. No new asset source, sports-data endpoint, restricted
field, raw payload, quota policy, or LegacyFeed content was added.)

Reviewed: 2026-09-21 (TRDLab handoff v11 publishes only the selected
side's aggregate no-vig market probability and its model-minus-market
probability-point difference alongside the existing forecast. It adds no
provider, endpoint, raw bookmaker quote, price, book identity, credentials,
or private engine code to Matchday. The values are contextual comparisons,
not betting recommendations or official pick receipts.)

Reviewed: 2026-09-20 (interface and local school-mark expansion only. The
complete library supplied 254 school marks (plus one unused NCAA mark) from
the same public `klunn91/team-logos` source already documented in
`social/logos/README.md`; marks remain the
property of their schools and imply no sponsorship. No sports-data provider,
endpoint, restricted field, raw payload, quota policy, or LegacyFeed content was
added.)

Reviewed: 2026-09-18 (restore the existing college-football refresh after a
deleted cross-provider helper crashed full polls. The existing poll-based
bracket transformation now belongs to the CollegeFootballData adapter. Same
CFBD source, endpoints, attribution, and displayed fields; no new sourcing or
redistribution scope, LegacyData calls, or quota-policy changes.)

> **Retired sports (2026-09-13).** Matchday now covers college football and men's
> college basketball only. Entries below about soccer, NFL, NBA, MLB and NHL -- and the
> football-data.org, API-Football, BALLDONTLIE, Sportmonks, Big Balls and nflverse
> providers -- are kept as the historical compliance record; none of those providers is
> called any more.

Reviewed: 2026-08-30 (college standings presentation correction. The public
conference tables no longer expose Matchday's incomplete local power rating;
they show only the compact analytical rating already present in the imported
college snapshot, with uncovered teams explicitly unavailable. No raw payload,
provider-only field, new endpoint, article content, or LegacyFeed data was added.)

Reviewed: 2026-08-30 (college transition correction only. The existing news
surface still displays short headline metadata with direct publisher links;
three current LegacyBoard/AP links were included in the college snapshot to keep
the feed useful while the normal provider refresh is rate-limited. No article
body, restricted provider field, new endpoint, or LegacyFeed content was added.)

Reviewed: 2026-08-10 (CFBD quota reconciliation uses the provider's documented
`/info` endpoint, which the official CFBD guidance states does not count against
monthly limits. It is called only when the persisted ledger would otherwise
block a request, records the returned `X-CallLimit-Remaining`/`remainingCalls`
balance, and shares the persisted six-hour free-probe cooldown. The production
force-rebuild switch changes cadence only; it does not bypass provider quota
checks, safety reserves, source restrictions, or validation.)

Reviewed: 2026-08-10 (The Odds API quota reconciliation uses only the provider's
documented `/v4/sports` endpoint, whose official v4 guide states that it costs
zero usage credits and returns the standard remaining/used/last-cost headers.
It is called only after the private ledger would otherwise block a paid market
request, and its persisted six-hour claim prevents unbounded polling.)

Reviewed: 2026-08-07 (market-comparison hardening adds no provider or endpoint.
Authorized The Odds API consensus snapshots now retain exact competition, fixture,
kickoff, home/away orientation, source receipt, and observed/recorded timestamps in
the existing append-only research ledger. Legacy unordered pair-cache entries and
post-lock quotes are excluded from the official same-time benchmark. Closing quotes
remain a separately labeled diagnostic and cannot alter a locked forecast.)

Reviewed: 2026-07-28 (NCAAF roster-talent recovery uses one request to the already-licensed
CollegeFootballData talent endpoint before the broader build, then persists only Matchday's
derived rating fields; no raw provider payload is published or newly redistributed.)
Reviewed: 2026-07-27 (NCAAF and NCAAM's derived way-too-early projections now blend the
already-licensed CFBD/CBBD prior-postseason rankings feeds with their existing talent/recruiting
feeds; no new provider, endpoint family, raw-feed display, or redistribution behavior.)
## Launch rules

- Keep every API key in `config_keys.py` or server environment variables. Never
  expose a key in browser JavaScript, generated JSON, screenshots, or Git.
- **LegacyFeed is no longer read (since 2026-12-03), with one exception.** TRDLab makes
  no LegacyFeed request. The site reads LegacyFeed's public scoreboard only for the names of
  the channels carrying upcoming games (where to watch, owner decision
  2026-12-10; see that review entry); every other read below is unchanged. TRDLab runs with `engine.FROM_LegacyFeed = False` (Build
  1203G). The site's deploy runs with `MATCHDAY_SOURCES: next` in
  `deploy.yml`, which routes the score and schedule fallbacks (`score_fallback.py`,
  `schedule_fallback.py`) to LegacyBoard's scoreboard through the legacy-board relay,
  the AP and CFP polls (`ap_poll.py`, `cfp_poll.py`) to CFBD/CBBD `/rankings`,
  and the college news feeds in `fetch_data.py` to LegacyBoard's RSS
  (`next_sources.py`). The LegacyFeed code paths are still in the repository but run
  only if that line is removed (the test step sets it to `""` so the existing
  default-path tests keep passing); removing the line, or setting
  `FROM_LegacyFeed = True` in TRDLab, needs a new review here first.

  **Third-party providers are judged by their own terms (owner, 2026-12-10).**
  Everything in this LegacyFeed section is about requests Matchday or TRDLab make to
  LegacyFeed, because LegacyFeed's terms bind whoever accesses LegacyFeed. Data from a provider
  Matchday has its own access to -- CollegeBasketballData, CollegeFootballData,
  the legacy-board relay, or any other -- is governed by that provider's terms,
  even when the provider builds it from LegacyFeed (CBBD's plays and shot locations
  carry LegacyFeed game and play ids). Where a provider gets its data is the
  provider's responsibility. Check that provider's terms, not LegacyFeed's, and
  follow them; the provider-specific checks below record each one.

  **What LegacyFeed-sourced data remains, and where.** Data read from LegacyFeed before
  the switch was kept, not deleted, and some of it still feeds what Matchday
  publishes:
  - TRDLab's private database: past seasons' games and box stats (basketball
    up to 2025-26), and football play-by-play for every game LegacyFeed had before
    the switch -- football plays moved forward-only, so those games' EPA and
    success-rate figures are still computed from LegacyFeed's plays. This season's
    NCAAM preseason rosters and coaches also stay as read from LegacyFeed until the
    2027-28 preseason. The replaced rows are archived in `<table>_legacyfeed` tables.
    None of it leaves the owner's machine; Matchday shows only figures the
    engine computes.
  - The game archive holds final scores only (public facts). Checked
    2026-12-06: no partition has an `legacyfeed` source row left (the provisional
    2026-27 NCAAM rows were retired once CBBD's copies landed); football game
    ids are shared by LegacyFeed and CFBD.

  The conditions of the 2026-09-23 decision below still bind this stored
  data -- the data Matchday and TRDLab read from LegacyFeed themselves, not data a
  third-party provider supplies: no raw or bulk LegacyFeed data is published, and
  **Matchday adds no paid tier or data product built from it.** LegacyFeed's terms (Disney Terms of Use,
  §2.A personal non-commercial use and no ML training, §2.B.x no data sets)
  governed the reads when they happened. Before any commercial use -- ads,
  subscriptions, donations, paid analysis, licensing ratings or widgets --
  re-check this section: the play-derived football figures and the ratings
  that carry prior-season LegacyFeed inputs are the parts in question, not the final
  scores.

  The rule below is kept as the record of what was allowed while LegacyFeed was read.

- **LegacyFeed sourcing rule, historical (rewritten 2026-09-23 by the owner; replaces
  the 2026-08-31 and 2026-09-12 amendments; in force until 2026-12-03).**
  Matchday took only **public facts** from LegacyFeed, never LegacyFeed's statistics or
  content:

  | Allowed from LegacyFeed (public facts) | Fields kept |
  |---|---|
  | Final scores | home score, away score, finished status -- only for a fixture already on Matchday's own schedule whose kickoff has passed (`score_fallback.py`, and the TRDLab handoff's `results`) |
  | AP Top 25 | rank and team name only; the poll belongs to the AP, LegacyFeed is only the carrier (`ap_poll.py`) |
  | College news | headline and link only, LegacyFeed credited on every item (public RSS feeds) |
  | Fixture schedule | teams, date, announced kickoff time -- public knowledge, allowed by the owner's 2026-09-23 decision; used to fix kickoff times on, and add championship games missing from, Matchday's own schedule while CFBD is dark (`schedule_fallback.py`) and to fill fixtures from the TRDLab handoff's `fixtures` |

  Everything else stays excluded from LegacyFeed: statistics, box scores,
  play-by-play, odds (LegacyFeed BET quotes are dropped in `provider_adapters.py`),
  injuries, depth charts, team data, logos,
  images, video, article text, and any raw payload or bulk redistribution.
  Statistics and ratings inputs, and the primary schedule, come from CollegeFootballData
  (CFBD) and CollegeBasketballData (CBBD), and market prices from The Odds
  API -- see the provider checks below. The raw LegacyFeed response is never stored or published; only the
  fields in the table survive. Residual risk, taken knowingly: the scoreboard
  endpoint is undocumented and used without an agreement, so LegacyFeed's site terms
  still govern the request itself even though the facts it returns are not
  LegacyFeed's. Keep request volume minimal (a handful of scoreboard calls per run).

  **TRDLab play-by-play (owner decision 2026-09-23).** TRDLab is the
  owner's personal, non-commercial engine. It reads LegacyFeed game summaries
  privately as an input to its own calculations; nothing from them is sold,
  and the raw play-by-play never leaves the owner's machine. Matchday may show
  only what the engine *computes* from it -- opponent-adjusted ratings and
  EPA / success-rate figures in `team_profiles` and `play_metrics` -- never
  LegacyFeed's own box-score lines, stat tables or play text. Conditions that keep
  this acceptable: request volume stays low and cached (one summary per
  finished game), no raw or bulk LegacyFeed data is published, and Matchday adds no
  paid tier or LegacyFeed-derived data product. If any of those change, revisit.
  Use only documented provider API endpoints in general.
- Show provider data inside Matchday's user-facing analytics experience. Do not
  offer raw feeds, bulk downloads, a proxy API, or a standalone data product.
- Keep the analytics/not-betting-advice language and independent-provider
  notices on `legal.html`. Do not describe third-party data as official league
  data or imply endorsement.
- Keep refresh windows and caches bounded. Respect the configured plan's rate,
  monthly-call, endpoint, application, and domain limits.
- Elo, SRS, probabilities, bracketology, and upset flags are Matchday-derived
  outputs. Preserve that distinction in the UI and legal notice.

## Provider-specific checks

- **The Odds API:** user-facing analytics are permitted, but never redistribute
  the market data as a raw feed. Keep odds informational and verify plan quota.
  Outright/futures markets are a small, fixed catalog, not "every sport_key
  plus `_winner`" -- confirmed live against the account's own `/v4/sports/
  ?all=true` (2026-07-25; this endpoint is documented as free of usage-credit
  cost, so it was safe to call even with the monthly quota exhausted). The
  catalog held exactly 12 `has_outrights: true` sport_keys account-wide: the
  six US majors/college (`americanfootball_nfl_super_bowl_winner`,
  `basketball_nba_championship_winner`, `baseball_mlb_world_series_winner`,
  `icehockey_nhl_championship_winner`, `americanfootball_ncaaf_championship_winner`,
  `basketball_ncaab_championship_winner`), four golf majors, the US
  presidential election, and exactly one soccer entry --
  `soccer_fifa_world_cup_winner` (WC's own, currently `active: false` between
  cycles). `COMPETITIONS` in `fetch_data.py` had five domestic-league keys and
  one UCL key (`soccer_epl_winner`, `soccer_spain_la_liga_winner`,
  `soccer_italy_serie_a_winner`, `soccer_germany_bundesliga_winner`,
  `soccer_france_ligue_one_winner`, `soccer_uefa_champs_league_winner`) that do
  not exist in this catalog -- present since the initial commit, apparently
  guessed by analogy with the real American-sports keys rather than verified.
  Removed (set to `None`) on 2026-07-25; do not reintroduce any of them
  without re-checking the live catalog first, since this provider can add
  outright markets over time and the check is free to repeat.
- **LegacyOdds:** Version 3 Terms sections 30-41 allow Data to be shown to
  end users only as part of an application providing material independent
  value and prohibit standalone redistribution, bulk exports, resale, and a
  substitute data service. Keep the key server-side. The Amateur plan is
  currently marketed for testing/prototyping/initial development and provides
  2,500 objects/month, 10 requests/minute, eight leagues, and ten-minute
  updates; re-check the account and terms before treating the free offering as
  permanent production infrastructure. Use `/account/usage` before fetching,
  keep the 100-object reserve and 24-hour cache, and never expand the eight-
  event response cap without recalculating monthly consumption. Do not use
  provider-wide `fairOdds`/`bookOdds`/consensus fields because LegacyFeed BET is one
  of the free plan's nine books. Build consensus only from `byBookmaker` after
  excluding every LegacyFeed-labelled identifier. The event `players` map is tied
  to props and is not proof of a lineup, starter, injury, or availability.

- **API-Sports / LegacyData / Sportmonks:** use only products and endpoints
  included in the active subscription. Never resell the provider's raw data.
  API-FOOTBALL's `/fixtures/lineups` and box-score stats
  (`fetch_api_football_box_scores()` in `fetch_data.py`) were implemented but
  never called from `build()` or `main()` -- confirmed dead code since the
  initial commit by a 2026-07-25 audit. As of the same day this is now wired
  in: `build()` calls `fetch_api_football_box_scores(matches)` for soccer
  competitions right after the existing Sportmonks enrichment call, live-
  verified against a real in-progress fixture (Eliteserien, API-FOOTBALL
  fixture 1494712) to actually populate `m['stats_extra']` and `m['lineups']`
  on that run -- `box_score_edge` inside `_upset_adjustment()` (also
  previously dead, since it reads `stats_extra`) now computes a real nonzero
  value from real data too. A new `fetch_api_football_injuries()` (same file,
  called right after box scores/lineups) adds a first real injuries feed for
  soccer, via `/injuries?fixture={id}` -- feeding `predict()`'s existing
  injury-weighting nudge, which previously had no real soccer data to work
  with since every soccer adapter path left `m['injuries']` at its empty
  default. All three (lineups, box stats, injuries) share one API-FOOTBALL
  key and its 100/day free-plan quota, so injuries gets the smallest of the
  three caps (`API_FOOTBALL_MAX_INJURIES = 8`) and only targets LIVE and
  pre-kickoff UPCOMING fixtures (forward-looking team news has no value once
  a match is FINISHED, unlike stats/lineups which double as a post-match
  record) -- and reuses box scores' own `/fixtures`-by-date cache from the
  same run instead of paying for a second lookup. Confirmed live on
  2026-07-25 that API-FOOTBALL's `/injuries` response itself repeats every
  row verbatim (a provider-side duplicate, not a fetch bug); `_parse_af_injuries()`
  dedupes by player id before writing `m['injuries']`. Confirm current plan
  coverage against the actual dashboard before relying on any of this in
  production, same caution as CFBD/CBBD below.

- **CollegeFootballData / CollegeBasketballData:** the free key is suitable for
  testing and has a limited monthly allowance. Confirm the active tier permits
  the intended public-app traffic before production launch; do not assume that
  a technically accessible endpoint is included in the free plan. As of
  2026-07-25 this also covers `/stats/player/season` (season leaders,
  `CollegeFootballDataAdapter.leaders()` / `CollegeBasketballDataAdapter.leaders()`
  in `provider_adapters.py`): each pulls the whole league in one request rather
  than looping per team, so it stays call-count-cheap, but CFBD's full-league
  response alone is tens of megabytes -- it's cached for 24h
  (`COLLEGE_LEADERS_CACHE_MIN` in `fetch_data.py`), separately from the 8-hour
  schedule-bundle cache, specifically so it doesn't refetch every run. Only
  the top-3-per-category leaderboard is written to the public JSON payload;
  full per-player stat objects stay in-process, consistent with the
  no-bulk-download rule above.
  Terms re-read 2026-12-10 (effective 2026-08-12): commercial use is allowed;
  Matchday may display reasonable portions of the data and publish derived
  outputs (charts, analyses, models); it may not publish the data as a
  standalone dataset, bulk download or public mirror, give access to stored raw
  responses, or put the key in browser code. Attribution is optional. One free
  pool of 1,000 calls a month covers both CFBD and CBBD (`/info` reports
  `sharedPool: true`), so a basketball call spends football's budget too. Its
  plays and shot locations are built from LegacyFeed; under the 2026-12-10 rule that
  is CBBD's responsibility, and the data is used on CBBD's terms.
- **Highlightly (reviewed 2026-12-05; not used -- owner decision 2026-12-05,
  key deleted, because its box rows cannot go into the public game archive).
  The rules below apply if it is ever reconsidered:** free Basic plan,
  100 requests per UTC day on **each** sport host (`basketball.highlightly.net`,
  `american-football.highlightly.net`), key sent as `x-rapidapi-key`. One
  account and one key only: a second free account to multiply the quota would
  be circumventing usage limits (Terms §7). Allowed: server-side calls, private
  storage, display on Matchday's own pages, and use as an input to Matchday's
  own ratings. Not allowed (§6.1, §6.2): committing Highlightly rows, raw or
  transformed per game, to this public repository (including `archive/box/`),
  or serving them as a download, CSV column, season-wide JSON, feed or proxy;
  using its `predictions` or win probabilities; using its image URLs; showing
  its odds. Keep raw payloads out of GitHub Actions logs, which are public on
  this repository. The free plan can be withdrawn without notice (§4.1, §12),
  so it is never the only source a pick is graded from: final scores keep their
  LegacyBoard / CBBD / CFBD path and the archive's settled-score rule. When it is
  integrated, add it to the Legal sources table (its terms ask for no
  attribution, but Matchday lists what the deploy reads).
- **Open-Meteo:** the free API is non-commercial, rate-limited, and CC BY 4.0.
  Keep the visible Open-Meteo link next to weather. Upgrade or disable weather
  before adding ads, subscriptions, or another commercial use.
- **News RSS:** display only short headline metadata and link to the publisher.
  Do not copy article bodies or bypass publisher access controls.

## Recheck before release

Provider terms and tiers can change. Revisit the linked provider pages in
`legal.html`, confirm the dashboard's current providers against this list, and
record the review date here before each public release.

## Changelog

- **2026-07-26:** Evaluated five candidate sources raised for two open gaps -- multi-season
  historical results (the `data` agent's backfill work is hitting real free-tier depth limits on
  CFBD/CBBD/BALLDONTLIE/API-FOOTBALL, e.g. soccer can't reach back past 2022) and live scores
  (currently football-data.org/BALLDONTLIE/API-FOOTBALL/Sportmonks). Read each source's actual
  current terms live, not a summary or prior knowledge, matching this document's standing rule.
  **Not integrated anywhere** -- this is a report-back-only pass, same posture as the LegacyMarket
  entry below; no code was written for any of the five.

  - **Sports Reference family (Baseball-Reference / Pro-Football-Reference /
    Basketball-Reference / Hockey-Reference, sports-reference.com) -- REJECTED.** Read
    `sports-reference.com/termsofuse.html` (Effective Oct 1, 2004, Last Updated May 19, 2023) and
    `sports-reference.com/data_use.html` live. Section 5 (Permitted Use) bars, without a
    non-displayed/internal-use carve-out: "use any material or Content from the Site, including
    without limitation any statistics or data, (i) to create any database, archive, or other data
    store that competes with or constitutes a material substitute for the services or data stores
    offered on the Site or by the Site's Data Providers or (ii) to provide any service that
    competes with or constitutes a material substitute for the services or data stores offered on
    the Site" -- language matching SRL's own stated worry in the same section about "a bad apple...
    creat[ing] a competing statistical database." The same section separately and explicitly bars:
    "copy or use any material or Content from the Site... for purposes of training, fine-tuning,
    prompting, or instructing artificial intelligence models or technologies in any manner,
    including without limitation for purposes of... (ii) supporting machine learning methods used
    to predict, classify, label, or score inputs into the models" -- a direct textual match for
    what Matchday's Elo/SRS pipeline would do with backfilled historical results, not an inferred
    analogy. The data_use.html page states this plainly in its own words: "you should not create
    websites or tools based on data you scrape from Sports Reference or any of our sites... without
    our permission," and sets a **$5,000 minimum** for any custom-data request, well outside what a
    hobbyist/indie project can absorb. Automated access separately requires "express written
    permission" per Section 5, backed by real rate limits (10 req/min on FBref/Stathead, 20/min on
    other SR sites, per the linked bot-traffic page) and active IP blocking. Two independent,
    on-point clauses plus a $5,000 cost floor -- a clean rejection on the provider's own terms, not
    a close call. SRL's own data_use.html page points to free alternatives worth a separate look for
    baseball/hockey specifically (Lahman Baseball Database, Retrosheet.org, Hockey Summary
    Project) -- not evaluated here, since they weren't the sources asked about, but noted for
    whoever picks this back up.
  - **WorldFootball.net (weltfussball.de/at/com, voetbal.com, mondefootball.fr, livefutbol.com;
    operated by Heimspiel Medien GmbH & Co. KG) -- REJECTED.** Read
    `worldfootball.net/terms/content_terms/` live (General Terms and Conditions of Use). No
    automated-access/scraping clause is present in the text at all, but a separate clause is
    categorical on its own: "You may only use or exploit our platform or content thereof personally
    and not commercially or for business purposes. In addition, you may not use our platform for
    advertising purposes. Unless you have our express permission to do so." Matchday is a
    public-facing product, not personal use, so this clause alone blocks it regardless of the
    scraping question. No official API or data-licensing product was found (live search turned up
    none; third-party scraper packages like `worldfootballR` exist but scrape it without
    authorization, they aren't a sanctioned path). Secondary, non-decisive signal: the site's own
    `robots.txt` (confirmed live) explicitly disallows AI-training crawlers (ClaudeBot, GPTBot,
    Amazonbot, etc.) via Content-Signal directives, consistent with the ToS's non-commercial-only
    posture -- noted for completeness, not the controlling document.
  - **Flashscore (flashscore.com, operated by Livesport s.r.o.) -- REJECTED.** No official public
    API exists at all (confirmed by live search: only unofficial third-party scrapers/wrappers on
    Apify, RapidAPI, and GitHub). Read the actual governing terms live at
    `livesport.eu/terms-of-use/en` (effective 2023-04-01; `flashscore.com/terms-and-conditions/`
    itself 404s directly but resolves through `livesport.eu/terms/flashscore_com/` to this
    document). License is explicitly "personal, non-exclusive, non-transferable... solely for your
    personal use." Separately: "You may not burden our server on which the Application is run with
    automated requests, nor may you assist a third party in such activity... you may not use the
    content of the Application by embedding, aggregating, scraping, or re-creating it without our
    express consent." And on top of that, a database-specific right: "no extraction (copying) or
    utilization (making available to the public) of Database Content or of a qualitatively or
    quantitatively substantial part thereof is permitted without our explicit consent." No API, an
    explicit scraping ban, and a personal-use-only license together make this a clean rejection,
    exactly the "no official API + ToS prohibits automated access = clean rejection, not a maybe"
    case.
  - **Sofascore (sofascore.com, operated by Sofa IT d.o.o.) -- REJECTED.** Sofascore does have one
    live, keyed public API (`api.sofascore.com/api/docs/external`, confirmed live) -- but it is a
    one-way **Betting Odds** ingestion endpoint (`GET`/`POST`
    `/api/external/v1/betting-odds/{oddsType}/{event}`) for odds partners to push odds data *into*
    Sofascore's platform, not a scores/results/statistics consumption API. It does not serve
    Matchday's live-score use case at all, so this isn't really an "official API" exception to the
    scrape-ban question -- there is no legitimate access path for what Matchday would need either
    way. The actual Terms & Conditions (`sofascore.com/terms-and-conditions`, last updated
    2024-09-18) read almost identically to Flashscore's (same template family): "User's decision to
    use the Platform... is solely at his/her own risk for personal use only. The Platform is not to
    be utilized for any commercial endeavors," plus "Burdening Sofascore's server with automated
    requests or assisting others in doing so is strictly prohibited... Using website content
    through embedding, aggregating, scraping, or reproducing without explicit consent is
    prohibited," plus a database-extraction clause matching Flashscore's almost verbatim. Same
    clean-rejection reasoning as Flashscore.
  - **Kaggle (kaggle.com) -- NOT a single source; no blanket call is possible, and none was made.**
    Kaggle is a hosting platform for individually-licensed community datasets, not one data source
    with one ToS -- any specific dataset needs its own check when the user names one. Two separate
    things govern any Kaggle-sourced data, read live from `kaggle.com/terms` (effective June 22,
    2025):
    1. **The platform Terms of Use** govern use of kaggle.com/its API itself, separate from any
       dataset's own license: "You will only use the Services for your own internal, personal,
       non-commercial use, and not on behalf of or for the benefit of any third party." Whether
       pulling a dataset through Kaggle's API into a public product like Matchday counts as
       "internal, personal, non-commercial use" is a real question this checklist does not resolve
       -- flagging for an actual lawyer, not deciding it as an engineering judgment call, same
       treatment as the LegacyMarket Restricted-Territory ambiguity below. Separately, "Crawls,"
       scrapes," or "spiders" any page... of the Services or Content" is barred, but this targets
       unauthorized scraping of Kaggle's own site, not use of Kaggle's sanctioned dataset-download
       API/CLI -- it isn't a bar to downloading a dataset the normal, intended way.
    2. **The dataset's own license** (CC0, CC BY, CC BY-SA, CC BY-ND, CC BY-NC, etc., set by the
       uploader in the dataset's metadata) governs the actual data content, and is what most people
       mean by "is this dataset OK to use." Critically, Kaggle does not verify an uploader's right
       to publish -- the platform ToU puts the burden entirely on the uploader: "You are responsible
       for all Content you contribute to the Services, and you represent and warrant you have all
       rights necessary to do so." A CC0 tag is only as good as that warranty being true. If an
       uploader actually built their "CC0" dataset by scraping a site whose own terms forbade that
       -- Sports Reference (rejected above, today) or LegacyFeed (Matchday's standing exclusion) being the
       two examples directly on point for this project -- the CC0 tag does not cure the underlying
       provenance problem; it only means Kaggle disclaims responsibility and the risk lands on
       whoever ingests the data next.
    **Guidance for any specific dataset the user points to later** (not a platform-wide rule): (a)
    check the actual license tag in the dataset's metadata, not just its headline description; (b)
    check the dataset's own description/documentation for a stated original source -- a lineage
    claim of "scraped from Sports-Reference.com" or "scraped from LegacyFeed" is an automatic rejection
    here regardless of the license tag, per today's Sports Reference finding and the standing LegacyFeed
    rule; (c) prefer datasets with clear, checkable provenance (e.g., built from a source Matchday
    has already vetted, like nflverse-data) over ones with no stated lineage at all; (d) still
    resolve the platform-ToU commercial-use question above before any production use. No specific
    dataset was named or evaluated in this pass.
  - **Sportradar (sportradar.com) -- REJECTED for now, on accessibility, with a separate clause
    flagged for a lawyer if that ever changes.** Different in kind from the other four: a real,
    publicly-traded (NASDAQ: SRAD) official data vendor with direct league licensing agreements,
    not a scrape target -- the question here is accessibility and use-scope, not ToS legitimacy.
    Checked the actual developer portal live, not marketing pages: `developer.sportradar.com`
    states plainly "Sportradar's APIs are a B2B (Business-to-Business) service and are not intended
    to be called directly from a client application," and there is no published self-serve
    pricing anywhere in the portal -- access requires a sales conversation and a negotiated
    contract. A 30-day Free Trial does exist, but per the live Master Terms and Conditions
    (`developer.sportradar.com/sportradar-updates/page/terms-and-conditions`, effective July 14,
    2026; confirmed on two independent live fetches to guard against a summarization artifact) it
    is restricted to "Non-commercial internal evaluation only" -- explicitly not usable for display
    on a live public site. Production access requires the Fee-Based Service tier, which has no
    accessible entry point comparable to football-data.org/BALLDONTLIE/API-FOOTBALL/CFBD/CBBD's
    free tiers -- this is the practical blocker regardless of how clean Sportradar's licensing
    otherwise is. Separately, for if that ever changes: the same Master Terms bar, as a material
    breach, using the licensed data or service "for any prediction market, trading platform,
    financial product or similar offering without Company's prior written consent." Given Matchday
    is literally described as a sports-prediction analytics site, whether its own Elo/SRS/
    probability output falls inside or outside "similar offering" is a real, unresolved textual
    question -- flagging for an actual lawyer, not deciding it here, exactly like the LegacyMarket
    Restricted-Territory ambiguity below. Coverage itself is broad and real (dedicated soccer, NFL,
    NBA, MLB, NCAAF, NCAAB APIs per the live packaging page) and would be genuinely new
    historical-depth capability if ever accessible, not merely redundant with current providers --
    so this is worth revisiting if the site owner ever pursues a paid Sportradar relationship
    directly, at which point the prediction-market clause needs real legal review before use.

  This is an engineering read of each source's own posted terms and public developer-portal pages,
  not legal advice. The Kaggle platform-use question and the Sportradar prediction-market clause
  specifically should go to an actual lawyer if either is ever revisited, exactly as flagged above.

- **2026-07-26:** Added `backfill_history.py` -- a standalone, manually-run script (same
  run-when-needed posture as `update_ratings.py`, never part of the hourly `build()` loop or CI
  cron) that seeds the self-training Elo store (`ratings_elo.json`) with real past completed
  seasons, using only providers already licensed above -- no new provider, no new key. This is
  worth its own compliance note because a bulk historical pull (tens of thousands of games in one
  run for BALLDONTLIE's NBA/MLB coverage) is a meaningfully different usage pattern from the
  existing hourly incremental fetch that these same keys otherwise see, even though the
  request-per-call and rate-limit rules already documented above are unchanged and still apply.
  **Not run against production yet** -- built, tested, and dry-run validated only; the site owner
  decides when (if ever) to actually run it, since it permanently changes every live Elo-derived
  rating/prediction.

  Every provider-per-season assignment below was live-verified against the real endpoint on
  2026-07-26, not assumed from docs:
  - **WC (World Cup):** season 2022 only, via API-FOOTBALL (league id 1) -- confirmed live: 64
    fixtures, FT/AET/PEN, spanning the real Qatar 2022 opener (Qatar 0-2 Ecuador) through the
    third-place match (Croatia vs Morocco). football-data.org 403s on season 2022 and earlier for
    every competition, including this tournament, on the free plan -- so this is the only past
    World Cup reachable on either currently-integrated provider's free tier, not an arbitrary
    2-3-season choice. No earlier World Cup (2018, 2014, ...) is reachable this way.
  - **UCL, EPL, La Liga, Serie A, Bundesliga, Ligue 1:** season 2022 via API-FOOTBALL (league ids
    2/39/140/135/78/61 respectively, each confirmed live against a real completed-season fixture
    count -- e.g. EPL 380, UCL 203 including qualifying rounds, Bundesliga 308), seasons 2023-2025
    via football-data.org (confirmed live with `?season=YYYY`, e.g. EPL 2023 returned exactly 380
    matches with `resultSet.played: 380`). football-data.org and API-FOOTBALL's free plans both
    reach seasons 2023/2024 -- pulling both into Elo would double-count those two seasons, so this
    script always uses exactly one provider per (competition, season): API-FOOTBALL only for the
    one season football-data.org can't reach (2022), football-data.org for the rest. 2022-2025 (4
    seasons) is the real ceiling for these competitions on current free-tier access -- not 2000 as
    originally asked for elsewhere in this project -- because neither provider's free plan reaches
    further back (API-FOOTBALL: seasons 2021 and 2025 both fail; football-data.org: 2022 and
    earlier all 403). Reaching further back would need a different, likely paid, provider (see the
    Sportradar entry above).
  - **NCAAF, NCAAM:** seasons 2000 through the last fully-completed season, via CFBD/CBBD (same
    keys/endpoints already used for schedules/standings/talent/recruiting/leaders above) -- CFBD
    confirmed with no restriction found back to at least 1970 in an earlier investigation this
    session, CBBD the same pattern back to at least 2000; this script caps both at 2000 to match
    what was actually asked for, not because of any provider limit.
  - **NFL:** seasons 2002 through the last fully-completed season, via BALLDONTLIE. BALLDONTLIE has
    no NFL games before season 2002 on the free plan -- confirmed live with a full `per_page=100`
    request returning zero rows for both 2000 and 2001 (not a rate-limit artifact; the same request
    shape for 2002 returned real data). NFL therefore cannot reach the full 2000 floor the way
    NBA/MLB/NCAAF/NCAAM can.
  - **NBA, MLB:** seasons 2000 through the last fully-completed season, via BALLDONTLIE -- confirmed
    live at season 2000 for both (and NBA sampled all the way back to 1960 without emptying out, so
    2000 is nowhere near BALLDONTLIE's real floor for that sport).
  - **Team relocations/renames do not fragment Elo history:** confirmed live that both BALLDONTLIE
    and CFBD report historical games under each franchise's/program's *current* name, not the name
    actually in use at the time -- BALLDONTLIE's 2003 MLB season lists "Washington Nationals," not
    "Montreal Expos"; a 1980 NBA game lists "Oklahoma City Thunder," not "Seattle SuperSonics"; CFBD's
    2015 season lists "Louisiana," not the pre-2018 "Louisiana-Lafayette." So the sport-scoped Elo
    key (`_elo_key()`, `norm(name)` scoped by `COMP["sport"]`) never splits one program's real
    history across a relocation or rename the way it would if these providers used era-accurate
    names -- no alias table was needed to handle this.

  Request budget (see `backfill_history.py`'s own docstring for the full breakdown): soccer is
  cheap (~25 requests total across API-FOOTBALL and football-data.org, a few minutes); NCAAF/NCAAM
  are cheap (~26 and ~104 requests respectively, CFBD/CBBD's per-call limits being generous, a few
  minutes); NFL is moderate (~65 requests, ~15 minutes at BALLDONTLIE's existing 5 req/min pacing);
  NBA and MLB are the long pole (~340 and ~640 requests, ~75 and ~140 minutes respectively) because
  a 24-26-season backfill at 100 games/page is simply a lot of pages at that free-tier pace. A full
  run (every competition) is therefore a roughly 4-hour job, safely splittable across multiple
  sittings/days via `--comp` since `update_elo()` is already idempotent per match id and
  `ratings_elo.json` is written after every season, not batched to the end.

  Regression coverage: `BallDontLieAdapter.historical_season()` (pagination, retry-then-raise,
  preseason filtering) in `test_provider_adapters.py`; chronological-ordering, idempotency,
  provider-per-season assignment, and sport-scoped-Elo-keying tests in the new
  `test_backfill_history.py`. `python -m unittest test_model_inputs test_provider_adapters
  test_generate_posts` stays green.

- **2026-07-25:** Evaluated LegacyMarket (the prediction market) as a possible *internal-only*
  second calibration reference for `audit_model_vs_market.py` -- alongside cached Odds API
  snapshots and AP polls, purely to sanity-check whether Matchday's own model probabilities are in
  a reasonable range for NFL/MLB/domestic soccer leagues/NCAAF, where cached odds coverage is
  currently thin. Never intended to be displayed on the live site or used as a betting feature.
  **Rejected.** Read LegacyMarket's actual Terms of Use directly (the July 17, 2026 version linked
  live from `legacymarket.com/tos`, via the Google Doc it embeds -- not a third-party summary):
  - Section 4.2 (Prohibited Conduct) bars, with no purpose carve-out: "Use any data mining tools,
    robots, crawlers, or similar data gathering and extraction tools to scrape or otherwise remove
    data from the Site, any other Interface, or Features" and "Use any manual process to monitor
    or copy any of the material on the Site... for any other unauthorized purpose without our
    prior written consent." A scheduled script pulling the Gamma/CLOB API for internal comparison
    is exactly this kind of automated data-gathering tool -- the clause has no exception for
    non-displayed, non-commercial, or research/calibration use, so "internal only, never shown"
    does not cure it.
  - Section 1 lists the United States as a Restricted Territory and limits Restricted-Territory
    persons to "Content Features" (news/info) only, explicitly barring "Technology Features,
    including and in particular the Platform." This plausibly covers the CLOB/order-book API
    Matchday would need, and is broader than the narrower order-placement-only geoblock described
    in LegacyMarket's own API docs (`docs.legacymarket.com/api-reference/geoblock`, confirmed live to
    geoblock new orders/trading, not GET requests -- read-only market data endpoints are not
    mentioned as geoblocked there). Whether "Platform"/"Technology Features" in Section 1 reaches
    read-only Gamma/CLOB data calls is a real ambiguity this review does not resolve -- flagging
    for an actual lawyer, not deciding it as an engineering judgment call.
  - Attribution is not required (Section 5.1's license grant has no attribution clause), and
    LegacyMarket does have real per-game markets for every sport in scope -- confirmed live
    (`legacymarket.com/sports/nfl/games`, `/mlb/games`, `/epl/games`, `/bkcl/games` for Champions
    League) -- so neither of those was the blocker; the automated-access ban and the jurisdictional
    Technology-Features restriction are.
  - Confirmed the 2022 CFTC settlement/geoblock history (Restricted-Territory trading ban, VPN
    circumvention barred by Section 2.1.4) applies to the `legacymarket.com` entity reviewed here. A
    separate CFTC-approved "LegacyMarket US" entity (`legacymarket.us`, operated by QCX LLC) opened to
    US users in 2026 under its own Terms of Service (`legacymarket.us/tos`) -- not reviewed here since
    it wasn't the entity in question and would need its own separate ToS check before any use.
  - **Not integrated.** No code was written for this; `audit_model_vs_market.py` is unchanged.
  - The actual root cause of "thin" reference-odds coverage for NFL/MLB/domestic-soccer/NCAAF is
    not a missing market -- `fetch_data.py`'s existing `ODDS_URL`
    (`/v4/sports/{sport}/odds/?regions=eu&markets=h2h,totals`) already covers all of these sports
    via the already-reviewed The Odds API; the account's match-level-odds quota is simply exhausted
    right now (confirmed live: HTTP 401 `OUT_OF_USAGE_CREDITS`, per `audit_model_vs_market.py`'s
    own docstring). Restoring or upgrading that quota, not adding a new provider, is the
    straightforward fix. No other odds/prediction-market aggregator was live-verified as part of
    this review, so none is being recommended as a replacement -- any future candidate needs the
    same live-verification rigor before use, not a search-result summary.
  - This is an engineering read of LegacyMarket's own posted terms, not legal advice. The
    Restricted-Territory / Technology-Features ambiguity above specifically should go to an actual
    lawyer before this is ever reconsidered.

- **2026-07-25:** Added NCAAF/NCAAM season player-stat leaders
  (`CollegeFootballDataAdapter.leaders()` / `CollegeBasketballDataAdapter.leaders()`
  in `provider_adapters.py`, wired via the new `fetch_college_leaders()` cache
  helper in `fetch_data.py`). Uses the existing CFBD/CBBD keys and their
  `/stats/player/season` endpoint -- `team` is optional on both, so each pull
  covers the whole league in a single request instead of looping per team,
  matching `talent()`/`recruiting()`'s existing per-run request budget.
  Neither endpoint's own classification filter actually restricts the
  results (confirmed live: `/stats/player/season?classification=fbs` returns
  the same 289-team, all-division payload as no filter at all), so both
  adapters cross-check every player's team against a real FBS/D-I team list
  fetched separately (`/records?classification=fbs` filtered by each row's
  own `classification` field for CFBD; `/teams` for CBBD) before ranking --
  otherwise a small-school stat leader against weak competition could
  out-rank the real national leaders. CFBD's full-league response is tens of
  megabytes, so this data gets its own 24-hour cache
  (`COLLEGE_LEADERS_CACHE_MIN`), independent of the 8-hour schedule-bundle
  cache, rather than riding along with a shorter TTL. Only the derived
  top-3-per-category leaderboard is written into `data_ncaaf.json` /
  `data_ncaam.json`; the full per-player reshape stays in-process. Display
  only -- player stats are not read anywhere in `predict()` or any other
  model input; that remains a separate decision for the site owner.
  `python -m unittest test_model_inputs test_provider_adapters
  test_generate_posts` stays green (55 tests, 3 added for this change).

- **2026-07-25:** Live `"source":"LegacyFeed"` / `"feed":"LegacyFeed"` items (dated
  2026-07-17, pre-dating the LegacyFeed news exclusion added in `a96c50e` on
  2026-07-24) were found sitting in the checked-out `data_bundesliga.json`,
  `data_ligue1.json`, `data_mlb.json`, `data_ncaam.json`, `data_nhl.json`,
  and `data_ucl.json` news arrays, with one rendering live in the MLB news
  feed. Root-caused to two things in `fetch_data.py`:
  1. Those specific competitions simply hadn't been re-fetched since the
     carryover-path fix in `318fbc8` (2026-07-25 00:32) landed, so the
     already-tightened filter hadn't had a chance to scrub them yet -- a
     timing gap, not a logic gap, for those exact stale rows.
  2. A real, still-live logic gap: both LegacyFeed checks (`add_item()` on fresh
     RSS/Google-News intake and `_balanced_news()` on cached-headline
     carryover) rejected only an *exact* `label == "LegacyFeed"` match. Google
     News' `<source>` tag can attribute LegacyFeed-syndicated/regional content
     under other strings ("LegacyFeed.com", "LegacyFeed NFL Nation", "LegacyFeed Deportes",
     "LegacyFeed India", lowercase "legacyfeed", etc.) that `_source_label()` does not
     normalize to canonical "LegacyFeed" (it only special-cases "legacyfeed fc"), so
     those variants passed both checks uncaught.
  Fixed by adding `_is_legacyfeed()` in `fetch_data.py` -- a case-insensitive,
  whole-word `legacyfeed` match against the raw `source`/`feed` fields and the
  normalized label -- and using it at both rejection points instead of the
  exact-string check. Existing cached files were already hand-cleaned by an
  engineer before this review; this closes the code path so future fetch
  runs can't reintroduce LegacyFeed items through either intake or carryover.
  `python -m unittest test_model_inputs test_provider_adapters
  test_generate_posts` stays green (52 tests). No provider-terms
  interpretation changed here; this is an engineering checklist note, not
  legal advice.

- **2026-07-29:** Added a provider-neutral market snapshot and benchmarking
  contract. It performs no scraping and enables no provider. Inputs must carry
  an accepted authorization basis and source reference and must be recorded
  before kickoff. Decimal prices are converted to implied probabilities and
  normalized to remove overround. Opening, lock-time, and closing labels are
  reconstructed only from captured timestamps; the earliest captured price is
  explicitly an opening proxy unless provider coverage began at market open.
  Generated ledgers and reports remain local and gitignored.

- **2026-07-29:** Expanded basketball research using only normalized team-game
  boxes supplied by an already authorized source. The code fetches no new
  provider and does not infer permission. Incomplete or implausible boxes are
  rejected, point-in-time rows require dates and home/away identity, and the
  resulting challenger/report stay local, gitignored, and zero-weight. A
  provider export must be reviewed against its active plan before use.

- **2026-07-29:** Added a College Football advanced-metrics challenger that
  consumes only local exports obtained through the configured CFBD tier. It
  performs no scraping and makes no new provider request. Complete paired
  advanced-game rows are joined to completed `/games` metadata; an entire
  season-week is sealed before it can enter later features. Annual `/talent`
  rows are used only when their declared availability week precedes the target
  week. Generated rows/reports are gitignored, research-only, and zero-weight.
  Historical use still requires a tier/terms review and reproducible authorized
  exports; a season-end aggregate must never be relabeled as a pregame snapshot.

- **2026-07-29:** Closed the authorized-profile delivery gap. CI now builds a
  derived NFL team profile from official nflverse releases, keeps raw play-by-
  play only in the private Actions cache, and embeds matched derived fields in
  the existing public fixture JSON. NCAAF continues through the configured
  CFBD API tier. The expanded view displays source/license/season/coverage and
  an explicit zero-weight receipt. Historical-only StatsBomb and Retrosheet
  profiles remain `attach_live=false`; no selective dataset is represented as
  live coverage. This is reasoning transparency, not model promotion.

- **2026-09-18 (owner amendment):** Permitted a narrowly scoped AP Top 25
  refresh from LegacyFeed's public college-football scoreboard response. Matchday
  retains only each team's displayed name and `curatedRank.current`, requests
  a bounded seven-day game window, and accepts a refresh only when ranks 1â€“25
  are complete and unambiguous. Raw responses, scores, prices, commentary, and
  other fields are not stored or republished through this path. The UI credits
  the result as the AP Top 25 sourced from LegacyFeed; this permission does not
  authorize general LegacyFeed API ingestion.
