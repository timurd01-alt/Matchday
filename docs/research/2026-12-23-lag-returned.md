# The lag that kept coming back (2026-12-23, Build 1227H)

**Status:** fixed and guarded.
**Question:** why does the whole site feel slow again, after tab switches were fixed in 1121F, 1222W/Y and 1224ZE?

## Method
Headless Edge through Playwright on the live site, with changed files swapped in by `route`. Every tab (first visit and return), scroll, distinct button and window, plus the browser's own restyle count while the page is still. Desktop 1700px, and phone 390px at 4x CPU slowdown, both sports. Compare numbers only from a warmed browser: the first page in a fresh one shows a 300-600ms scroll hitch that is the graphics chip starting up, not the site.

## Findings
1. **A hidden animation ran for the rest of the visit.** Fans' glowing profile ring (`.pf-neon`) turns forever. Open a fan from the Fans page, leave, and the ring in the parked page made the browser restyle about 60 times a second on every tab until a reload: 8-14% of a desktop processor, about half of a phone-speed one, competing with every tap. With the fix: 0.
2. **The Bracketology team window used `showModal()`**, which makes the rest of the site inert and so restyles all of it: about 420ms to open in basketball. It is now a layer like the other windows: 23ms.
3. **Repeated name matching.** `rsFinalNameMap` 334ms to 6ms in basketball; the Research filter's `rsTeamRowFor` about 6.0s to 1.6-2.6s across 70 topic and filter pages; `teamsRated` and `tmDay` cached. Output identical on all 135 Research pages and 1,449 names.

## What stops it returning
- `tests/test_site_speed.py`: every endless animation must stop in a parked page, no `showModal()`, no `.viewParked *`, parked pages stay clipped.
- `pipeline/speed_check.py`, run by `deploy.yml` on every push: opens the built site in Chrome and stops the publish if a still page keeps working, or if parking or building ahead is off. It fails on the site as it was before this build.

It counts work, it does not time taps, so a tap that is merely slow can still get through.
