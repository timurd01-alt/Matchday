# Launch checklist review (2026-12-19)

The owner shared a 45-item "before you launch" checklist posted on X and asked
for Matchday to be checked against it. The review read the code on `origin/main`
and tested the live site. Matchday takes no money and has no AI endpoint.

## Holds up
- No keys in the frontend or the repository. `.env` and `config_keys.py` are gitignored and were never committed.
- CORS: an unknown origin gets no `Access-Control-Allow-Origin` (tested live). `*` is used only on public, credential-free reads.
- Your own data is resolved from your session or device, never from an id in the URL. Private profiles stay private.
- Moderation (pictures, Talk) checks the founder role on the server.
- Sessions expire (180 days) and sign-out deletes them. Recovery codes are hashed, capped at 10 guesses an hour, and sign-in codes work once.
- Rate limits per IP, device and session, per minute and per day, with extra caps on names, bios, pictures and new topics.
- Picture uploads: size capped, real JPEG structure checked, every picture approved by the founder.
- Every query is parameterised. Errors return "service unavailable" only.
- Account deletion needs the session, and dormant accounts are purged after 18 months.
- Title, description, og tags, privacy and terms pages, and contact (X) exist.

## Gaps, fixed in Build 1219A
- Nothing backed up the community Postgres → `scripts/backup_accounts_db.py` plus a daily PC task.
- Nothing alerted when the site went down → `.github/workflows/uptime.yml` plus `pipeline/uptime_check.py`, dispatched hourly by the PC.

## Smaller notes, not changed
- The share image is the 512px square logo (`summary` card). A 1200×630 image would preview better on X.
- API errors go to Vercel's logs only.
- Rollback = revert + redeploy: Vercel takes seconds, GitHub Pages a few minutes.
- Not checked: double-submit, real-device Android/Safari, index coverage beyond the 8 the API creates.
- A restore drill into a second database has not been run.
