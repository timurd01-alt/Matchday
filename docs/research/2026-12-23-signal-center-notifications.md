# Signal center: what is wrong and how to make alerts worth having

2026-12-23. Read from `origin/main` (de857a6f) and the live site. Build 1227B repaired the main fault, the
upset picks, the links to games and late finals (and the same blocked lookup in Learn). Build 1227F built the three groups
below with game tiles (the owner's pick). Phone notifications are still open.

## Main finding: the weekly alerts have been blocked since 2026-12-05

`_alertGlobal()` (`app-1-core.js:2795`) reads the snapshot through `Function('return ...')()`.
Build 1205R added a Content-Security-Policy without `unsafe-eval`, so the browser
blocks that call, the `catch` returns null, and every weekly alert is dropped:
upset picks and results, game of the week, ratings, AP poll, ballot.

Checked live: page code gets 0 football alerts and a `script-src eval` violation
at line 2795. The same function run from the browser console, where the policy
does not apply, returns 4. A fan with no followed teams sees "All quiet".

Fix: read each name directly with `typeof NAME!=='undefined'?NAME:null`, as
`app-1-core.js:846` already does. Do not loosen the policy. No test covers the
bell; add one that fails on `Function(` or `eval(` in shipped scripts.

## Other faults (the first two appear once the main one is fixed)

- Upset picks stay listed as upcoming after the game. On 12-23 all three
  basketball picks had finished the night before and had no result attached.
- Weekly alerts never open their game: the snapshot says "Evansville Purple
  Aces", the board says "Evansville", and `_alertMatchId` needs an exact match.
- Only the sport on screen is checked, so a followed team in the other sport is silent.
- Finals wait for the hourly data file. The live board knows sooner, but
  `paintLiveScores` never refreshes the bell.
- Opening the bell marks everything read.
- "Model moved" compares with the previous load, so it vanishes on the next one.
- The alert switches are on the Customize page, which no longer opens.
- Nothing about the fan: Pick 'Em results, replies in Talk, badges, brackets.

## Recommended alerts

| Group | Alerts |
|---|---|
| Your teams | Game today (once), final with whether the model had it, moved in the rankings |
| You | Pick 'Em graded, reply to your take, badge earned, bracket about to lock |
| This week | One combined item: new ratings, AP poll and picks |

Drop model vs market, model moved, stale data and the ballot as separate alerts.
Both sports always. Each alert opens the exact thing it names. Unread until
tapped or "Mark all read".

## Order

1. Repair the bell (no new design).
2. Regroup it as above, with a picture approved first. "Your teams" and "This
   week" need no server. "You" needs one small API read.
3. Phone notifications, opt-in, for followed teams only: game day and final.

## Phone notifications: what they take

- A service worker, a table of subscriptions, a signing key in Vercel and a sender.
  No paid service is needed.
- On iPhone they work only after adding the site to the Home Screen.
- Timing is the hard part. `api/live.js` refreshes only when a visitor asks, and
  GitHub's schedule is unreliable, so the dependable clock today is the PC's hourly
  refresh. Finals could arrive up to about an hour late, later if the PC is off.
- Before building: check provider terms for sending scores by push, and update
  `qa.html`, which says there are no phone notifications, and the privacy page.
