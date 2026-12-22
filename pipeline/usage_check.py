"""Is a free plan filling up? Warns at half, while there is still time to act.

The community database (Neon, free plan) stops until the 1st once its monthly
hours are gone, taking profiles, Pick 'Em, Talk and sign-in with it, and
refuses new rows once its storage is full. `.github/workflows/uptime.yml` runs
this beside the site check and opens a "Free plan is filling up" issue, so the
owner hears it from GitHub. What to do then: docs/research/2026-12-22-growth-plan.md.

    python pipeline/usage_check.py            # exit 0 = fine, 1 = past half

The hours are the API's own estimate (api/_accounts.js, recordAwake). An API
that does not answer is the site check's business, so it is silent here.
"""
from __future__ import annotations

import json
import sys

from uptime_check import API, fetch

URL = f"{API}/api/leaderboard?action=usage"
WARN_AT = 0.5


def problems(report):
    out = []
    for label, used, free, unit in (("Database hours this month", "awakeHours", "freeHours", "hours"),
                                    ("Database storage", "storedMb", "freeMb", "MB")):
        have, cap = report.get(used), report.get(free)
        if isinstance(have, (int, float)) and cap and have / cap >= WARN_AT:
            out.append(f"{label}: about {have:g} of {cap:g} free {unit} used ({have / cap:.0%})")
    return out


def main(fetcher=fetch):
    try:
        report = json.loads(fetcher(URL)[1])
    except Exception as exc:  # the site check reports an API that is down
        print(f"Usage not read: {type(exc).__name__}")
        return 0
    found = problems(report)
    print("\n".join(["Past half of a free plan:", *(f"- {line}" for line in found)]) if found else "Free plans are fine")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
