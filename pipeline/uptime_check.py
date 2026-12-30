"""Is the site up? Checks the three things a visitor needs.

Until 2026-12-19 nothing watched production: a dead site or API would have
been reported by a fan first. `.github/workflows/uptime.yml` runs this on a
schedule (and the PC's hourly refresh dispatches it), opens a "Site check
failed" issue when a check fails and closes it when everything passes again,
so the owner hears it from GitHub.

    python pipeline/uptime_check.py            # exit 0 = all up, 1 = something is down

Each check retries before it counts as down, so one slow response is not an
outage. A quiet run prints "All checks passed" and nothing else -- the silent
case is tested.
"""
from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request

SITE = "https://matchdayterminal.com"
API = "https://matchday-lake-omega.vercel.app"
TRIES = 3
WAIT_SECONDS = 20
TIMEOUT = 20


def _text_contains(*needles):
    """Any one of them: the last is the name served before Build 1234B's deploy."""
    return lambda body: any(needle in body for needle in needles)


def _api_ok(body):
    try:
        return json.loads(body).get("ok") is True
    except ValueError:
        return False


# (label, url, test on the body). The API check has to reach the database, and
# `usage` does; `providers` answers without it since 2026-12-22.
CHECKS = [
    ("Website", f"{SITE}/", _text_contains("Matchday")),
    ("Picks and ratings data", f"{SITE}/matchday-cfb-snapshot.js", _text_contains("MATCHDAY_ENGINE_SCORECARD", "MATCHDAY_PLATFORM26_SCORECARD")),
    ("Community API and database", f"{API}/api/leaderboard?action=usage", _api_ok),
]


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "matchday-uptime-check"})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
        return resp.status, resp.read().decode("utf-8", "replace")


def check_one(label, url, test, fetcher=fetch, sleep=time.sleep, tries=TRIES):
    """Returns None when the check passes, else a one-line reason."""
    reason = "not checked"
    for attempt in range(tries):
        if attempt:
            sleep(WAIT_SECONDS)
        try:
            status, body = fetcher(url)
        except urllib.error.HTTPError as exc:
            reason = f"HTTP {exc.code}"
            continue
        except Exception as exc:  # timeouts, DNS, TLS, refused
            reason = f"{type(exc).__name__}: {exc}"[:200]
            continue
        if status != 200:
            reason = f"HTTP {status}"
        elif not test(body):
            reason = "answered, but not with the expected content"
        else:
            return None
    return f"{label} ({url}): {reason}, {tries} tries"


def run(checks=CHECKS, **kw):
    return [r for r in (check_one(*c, **kw) for c in checks) if r]


def main():
    failures = run()
    if not failures:
        print("All checks passed")
        return 0
    print("Down:")
    for line in failures:
        print(f"- {line}")
    return 1


if __name__ == "__main__":
    sys.exit(main())
