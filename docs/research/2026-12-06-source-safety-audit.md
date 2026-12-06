# Source safety audit (2026-12-06, Build 1205R)

Owner asked: "make sure that all sources we use have no malware or any bad stuff".

## What was checked

**What a visitor's browser loads.** On the live site (every tab, a match window, the share card):
only matchdayterminal.com itself, Google Fonts (CSS + font files) and Matchday's own Vercel API
(`matchday-lake-omega.vercel.app`). No third-party script, no iframe, no outside image: team logos and
icons are self-hosted. Data sources are never contacted by the browser; the hourly build and the Vercel
relay read them, and the page gets JSON.

**Sources the build and the relay read.** CollegeFootballData, CollegeBasketballData, The Odds API,
SportsGameOdds, NCAA.com through the ncaa-api relay (`ncaa-api.henrygd.me`, MIT, open source), Open-Meteo,
Wikipedia, RSS headlines (NCAA.com, CBS Sports, Yahoo Sports, Google News search). All are JSON, CSV or
RSS: data, never code. A source can only do harm by sending text that the page treats as HTML or a link.

**Escaping.** Provider text reaches the page through `esc()` everywhere traced (team names, news
headlines, box-score names, alerts, home stakes lines, the match window). The relay (`api/live.js`)
returns scores and stats as numbers and caps every string's length.

**Pinning.** Every GitHub Actions step is pinned to a commit SHA (all five workflows, now tested for all
of them, not just deploy.yml). The data pipeline uses only Python's standard library. The social workflows
pin exact pip versions.

**Reputation.** Google's Safe Browsing site-status page answered the automated check with a robot check;
it was not bypassed. The owner can paste the domains above into
https://transparencyreport.google.com/safe-browsing/search to confirm by hand.

## Gaps found and fixed

1. **News links had no scheme check.** A feed item whose link was `javascript:...` would have been
   escaped but still run when clicked. Fixed twice: `fetch_data._web_link` keeps only `http(s)://`
   links when reading RSS, and the page's new `safeHref()` refuses anything else (news cards, the home
   news list, the weather credit).
2. **The main site had no Content-Security-Policy.** GitHub Pages cannot send headers, so `index.html`
   now carries a meta policy: scripts only from the site (inline allowed, no `eval`), network calls only
   to the site and the Vercel API, images only from the site, no frames or plugins. Tested locally with
   real data: every tab, a match window with its box score, and the share card produce no violation.
3. **Live scores were inserted as HTML.** The relay already makes them numbers; the page now also
   refuses anything that is not a finite number.
4. **The Vercel API's one package (`pg` 8.23.1) had no lockfile**, so its 13 dependencies (pg-pool,
   pg-protocol, pg-types, ...) floated to whatever was newest at each Vercel build. `package-lock.json`
   now pins all 14 packages with npm's sha512 integrity hashes, generated from the npm registry metadata
   (no Node on the build PC); Vercel's install verifies them.

## Not changed

- `'unsafe-inline'` stays in the policy: the app uses inline `onclick` handlers throughout. Removing it
  would mean rewriting every handler; the policy still blocks outside scripts, `eval`, and any network
  call or image to an unknown host.
- The social workflows' pip installs pin versions but not hashes (Playwright wheels differ per platform).
