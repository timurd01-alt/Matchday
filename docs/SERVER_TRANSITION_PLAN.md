# Server transition plan

Written 2026-12-06. Nothing here has started. Two separate moves, in this
order:

1. **The engine moves off the owner's PC.** Urgent: the PC's SSD is failing.
2. **The website moves to a host that allows commercial use.** Only needed
   before Matchday earns any money.

Both stay at $0. Every limit and term quoted below is from memory and must be
checked on the provider's own page on the day the work starts.

## What runs where today

| Piece | Where it runs | What it holds |
|---|---|---|
| Website pages | GitHub Pages, published by `deploy.yml` (hourly cron, in practice about 3 runs a day) | `matchdayterminal.com`: the app, static pages, data JSON |
| Data jobs | GitHub Actions: `deploy.yml`, `weekly-slate.yml`, social workflows | Fixtures, scores, market prices, game archive, generated files |
| Small API | Vercel, free Hobby plan (`api/`): `live.js`, `leaderboard.js`, `auth.js`, `auth-callback.js` | Live scores relay, community picks, sign-in |
| Accounts database | Postgres reached through `DATABASE_URL` from the Vercel functions | Community picks and accounts |
| Engine (TRDLab) | The owner's Windows PC | SQLite database (about 86 GB file, about 28 GB of real data), the 5-minute poller, the weekly ships, the daily scorecard, ballots |

The engine reaches the site only by pushing `trdlab_picks.json` (weekly ship)
and the graded scorecard (daily) to `main`. Everything else on the site is
built in GitHub Actions.

## Part 1: move the engine off the PC (do first)

**Why.** The PC has crashed under disk load since 2026-11-14. On 2026-12-06 a
crash zeroed a file Git was writing. The engine's database sits on the same
drive. While the engine lives there, picks, ratings and grading update only
when the PC is healthy, and a bad crash could corrupt the database.

**Target.** A free, always-on Linux server. Oracle Cloud's Always Free tier is
the candidate: as remembered, a small ARM server with around 200 GB of block
storage. Check before signing up: the current CPU, memory and storage limits,
and the rule that idle Always Free servers can be reclaimed. The poller runs
every 5 minutes, so the server should never count as idle; confirm that.

**Prerequisite.** All engine scheduled tasks on the PC are disabled
(2026-12-06) and stay disabled until the move is finished. Keep heavy jobs on
the PC to what is unavoidable.

### Steps

1. **Fresh backup, off the PC.** Make a verified backup of the database
   (the compacted copy, restorable with `scripts/exact_database_backup.py`),
   the engine's code as it runs on the PC, and its `.env`. The database and
   code go to the owner's cloud storage. The `.env` holds API keys: keep it in
   a password manager or encrypted, never in git. Check: the backup restores
   and passes `PRAGMA quick_check`.
2. **Commit the engine's real state.** The engine copy on the PC differs from
   the engine repository's `main` (untracked files, local fixes). Commit the
   PC's state to a branch of the engine repository first, so the server is
   built from exactly what runs today. Check: a fresh clone of that branch
   matches the PC's files.
3. **Create the server account.** The owner does this; the sign-up, payment
   verification and passwords are the owner's to enter.
4. **Set up the server.** Ubuntu, Python 3.12, git, SQLite. Sign-in by SSH key
   only, no open ports besides SSH. Clone the engine branch from step 2 and
   install its requirements. Copy the `.env` over SSH.
5. **Restore the database.** Upload the compacted backup, restore it, run
   `PRAGMA quick_check`, and compare row counts per table with the PC's copy.
6. **Port the scheduled jobs.** Windows Task Scheduler becomes systemd timers:
   - the poller (`python -m trdlab once`, every 5 minutes)
   - the daily basketball scorecard
   - the weekly ships (`automation/sunday_ship.ps1`: run it under PowerShell
     for Linux, or port it to a shell script; decide at the time)
   - rest-of-season forecasts

   Pushing to `main` needs a GitHub credential with write access to this
   repository only (a deploy key or a fine-grained token), stored on the server.
7. **Shadow week.** For one week the server runs every job but does not push.
   Its exports are compared with the PC's, the same way the LegacyFeed switch was
   checked: every pick, rating, scorecard row, ballot and Top 25 identical. The
   PC runs its jobs by hand during this week, only if the SSD allows.
8. **Cut over.** The server starts pushing. The PC's tasks stay disabled. From
   here the server's database is the copy of record.
9. **Replace the desktop buttons.** "Update Matchday" and "Edit My Ballot"
   become commands run on the server over SSH, or ballots move into a small
   git repository the server reads.

**Rollback.** Until step 8, nothing changes for the site. After step 8, turning
the PC's tasks back on works only if its database is brought up to date from
the server first.

**Cost.** $0, if the free tier fits. If it doesn't, stop and decide; don't
switch to a paid plan.

## Part 2: move the website (only before earning money)

**Trigger.** Before any ad, tip or donation link, subscription or paid service
appears on `matchdayterminal.com`. GitHub Pages' terms bar running a business
on it, and Vercel's Hobby plan is for non-commercial use only; both need
re-reading at the time, including whether a tip link alone counts.

**Target.** Cloudflare Pages for the pages and Cloudflare Workers for `api/`.
Check that their free tiers allow commercial use on the day.

### Steps

1. **Keep GitHub Actions as the builder.** Only the publish step of
   `deploy.yml` changes: deploy `_site` to Cloudflare Pages (needs a Cloudflare
   API token as a repository secret) in place of the GitHub Pages upload.
2. **Port the API.** Each `api/*.js` handler changes from Vercel's
   `(req, res)` form to a Worker's `fetch` handler. Things to carry over:
   - the environment variables: `DATABASE_URL`, `ALLOWED_ORIGINS`, `API_ORIGIN`,
     `PUBLIC_SITE_ORIGIN`, `PUBLIC_DATA_ORIGIN`, `RATE_LIMIT_SECRET`,
     `OAUTH_REDIRECT_URI`, `LIVE_UPSTREAM`
   - the Postgres connection through `pg`: confirm it works on Workers
   - the sign-in redirect address, updated at each sign-in provider
   - the security headers in `vercel.json`, moved to a `_headers` file, with
     `connect-src` pointing at the new API address
3. **Run both side by side.** Serve the new copy at Cloudflare's preview
   address. Compare every page and every API response with the live site.
4. **Move the domain.** Lower the DNS TTL a day ahead, point
   `matchdayterminal.com` at Cloudflare, and keep GitHub Pages and Vercel
   running until the new host is confirmed. Then switch them off.
5. **Check the accounts database.** Confirm its free tier allows commercial
   use too.

**Rollback.** Point the domain back. Nothing is deleted until the new host has
run cleanly for a week.

**Data rules before money.** Moving hosts is not enough on its own. Before
earning anything, re-check `docs/PROVIDER_COMPLIANCE.md`: the free
CollegeFootballData and CollegeBasketballData keys, The Odds API terms,
switching off or replacing Open-Meteo weather (non-commercial), and the
"no paid tier or LegacyFeed-derived data product" condition on LegacyFeed-sourced data the
engine still stores.

## Part 3: new products

Any paid service (game-day graphics, recruiting pages and the like) starts on
a host that allows commercial use from day one, under its own name and
repository, and uses none of Matchday's provider data. Nothing to move later.

## Decisions for the owner

- When to start Part 1, and whether Oracle Cloud's free tier is acceptable.
- Whether the weekly ship stays PowerShell on Linux or is ported to a shell
  script.
- When, if ever, Matchday itself earns money (starts Part 2).
