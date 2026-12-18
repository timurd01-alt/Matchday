# Search results landing on old pages (2026-12-18)

Owner report: Google links led to "a site we don't show anymore" with "all the old things".

## Found

- `posts/matchday-10-college-football-2026-07-27.html` and `-08-10.html` were still published and
  listed in `sitemap.xml`. Both were "Matchday Model Recap" pages from the in-house model retired on
  2026-09-25 (injury notes, odds quota, old styling). Both deploy workflows copied them into `_site`.
- 25 post pages, 2 research write-ups and 7 root pages (`tactics-*.html`, `content.html`, `mini.html`)
  were published at some point (git history) and now 404. Search engines keep such URLs for a while.
- The app's `index.html` linked only to Roadmap, How it works, Terms and Contact. The hub links went
  with the welcome page in 1211C, so the crawlable pages were reachable only through the sitemap.
- Talk debates had no address a crawler could read.
- GitHub Pages "Enforce HTTPS" is off: `http://matchdayterminal.com/` answers 200 rather than
  redirecting. Canonical tags all name `https://`, which limits the damage. The owner approved turning
  it on (2026-12-18); it is on, and `http://` and `www` now answer 301 to `https://matchdayterminal.com/`.

## Changed (Build 1218E)

- `generate_posts.py publish _site` writes an instant-refresh forward (Google reads it as a permanent
  move) at every old post and root-page address, empty `posts.json` / `research_posts.json`, and the
  sitemap leaves posts out.
- `build_static_pages.py` writes `/talk/` and one page per live topic from the public
  `debate-topics` list (DiscussionForumPosting), and SportsEvent data on game pages.
- `index.html` carries a visually hidden "Browse Matchday" nav to the hubs, Talk and Learn.

## Owner steps (Google account only)

Search Console: resubmit `https://matchdayterminal.com/sitemap.xml`; URL Inspection → Request indexing
for the home page and the hubs; Removals for any old URL still shown after a few weeks.
