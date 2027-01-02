# Matchday Security — the plain-English version

You don't code, so this explains what matters in normal words. There are only a
few real risks, and the app now protects you from most of them automatically.

## The one habit that matters most
**Never paste an API key into a chat, email, or any file except `config_keys.py`.**
Your keys are like house keys. `config_keys.py` is the only place they belong, it
never leaves your computer, and it's excluded from everything the app shares.

## Before you ever put this online or send the folder to anyone
Double-click **`scripts/check_security.bat`** and read the report.
- Green "All clear" = safe to share.
- "[STOP]" = it found something unsafe and tells you exactly what and how to fix it.
Run it every single time before publishing. It changes nothing — it only checks.

## What's already protected for you
- **Your keys** live only in `config_keys.py`. Every file the app packages up for
  sharing leaves that file out.
- **`.gitignore`** stops credentials, private odds snapshots, and provider caches
  from being uploaded. The public model pick ledger is intentionally versioned
  and contains no community device identifiers.
- **The code masks every configured provider key** in diagnostics, including
  credentials carried in provider URLs.
- **The public leaderboard never trusts browser-supplied totals.** Picks are
  locked by the server before kickoff and graded there from published finals.

## The three real risks, ranked
1. **A key leaking.** Handled: keys stay in `config_keys.py`; the security check
   catches accidents. Your one job: if a key ever appears anywhere else, treat it
   as compromised and regenerate it (see ROTATE_KEYS.md — takes 10 minutes).
2. **Publishing secrets by accident.** Handled by `.gitignore` + the security check.
   Just run the check before publishing.
3. **The online leaderboard being abused.** The server locks individual picks,
   derives totals itself, validates identifiers and request sizes, and applies a
   PostgreSQL-backed limit shared across serverless instances.

## Backups and the down-site alert (2026-12-19)
- **Community accounts database.** Everything fans make (accounts, profiles,
  pictures, picks, brackets, debates) lives in the Vercel API's Postgres.
  `python scripts/backup_accounts_db.py` copies it to
  `Desktop\MatchdayEngine\data\accounts-backups` (newest 30 kept, never in git: it is
  fans' personal data). It needs `DATABASE_URL` in `config_keys.py`, copied from
  the Vercel project's environment variables, and `pip install pg8000`. The
  "Matchday Accounts Backup" scheduled task runs it daily.
  `... verify FILE` checks a backup reads back whole; `... restore FILE --target URL`
  restores into a new, empty database and refuses the live one. Point the API
  at the restored database once and it recreates its indexes itself.
- **Is the site up?** `.github/workflows/uptime.yml` checks the website, the
  picks data and the community API (and with it the database) with
  `pipeline/uptime_check.py`. A failure opens one "Site check failed" issue,
  which GitHub emails you; the next passing check closes it. The PC's hourly
  refresh dispatches it each hour, because GitHub's own schedule is unreliable.

## What you do NOT need to worry about right now
- Password storage: Matchday keeps no passwords. Sign-in goes through a third-party provider or a one-time recovery code, stored only as a hash.
- Raw device identifiers appearing on the public board: only assigned handles
  and derived records are returned.
- Viruses in the app: it's your own code plus public sports data.

## If something ever feels wrong
Regenerating keys is free and takes minutes — when in doubt, rotate (ROTATE_KEYS.md).
That single action fixes almost any key-related scare.
