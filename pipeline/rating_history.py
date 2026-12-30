"""rating_history.py -- every weekly power-rating edition, per team.

The snapshot carries only the current edition of each sport's power rating
(`MATCHDAY_CFB_RANKINGS`, `MATCHDAY_NCAAM_RANKINGS`), so a team page could say
where a team stands but never how it got there. This keeps each edition, by
its `published_on` date, in `rating_history.json`:

    {"ncaaf": {"season": 2026, "basis": "adj_em",
               "editions": {"2026-08-31": {"Georgia Bulldogs": [38.21, 8], ...}, ...}}}

Each team maps to [rating, rank] in that edition.

    python rating_history.py              merge the current snapshot (hourly, deploy.yml)
    python rating_history.py --backfill   rebuild from every committed snapshot in git

It forecasts and fetches nothing. A re-published edition (same date) replaces
that date only; earlier weeks are never touched. Only the current season, and
only editions on the current rating basis, are kept: a line that mixed two
different rating scales would draw a jump nothing on the field caused.
"""

from __future__ import annotations

import argparse
import json
import pathlib
import subprocess

from build_static_pages import load_snapshot

ROOT = pathlib.Path(__file__).resolve().parent.parent
SNAPSHOT = ROOT / "matchday-cfb-snapshot.js"
HISTORY = ROOT / "rating_history.json"
SOURCES = {"ncaaf": "MATCHDAY_CFB_RANKINGS", "ncaam": "MATCHDAY_NCAAM_RANKINGS"}


def edition(snap: dict, sport: str) -> dict | None:
    """One sport's current edition from a parsed snapshot, or None."""
    table = snap.get(SOURCES[sport]) or {}
    date, rows = table.get("published_on"), table.get("rankings") or []
    if not table.get("available", True) or not date or not rows:
        return None
    teams = {}
    for row in rows:
        try:
            rating, rank = round(float(row["rating"]), 2), int(row["rank"])
        except (KeyError, TypeError, ValueError):
            continue
        if row.get("name"):
            teams[row["name"]] = [rating, rank]
    if not teams:
        return None
    return {"date": str(date)[:10], "season": table.get("season"),
            "basis": (table.get("basis") or {}).get("rating"), "teams": teams}


def merge(history: dict, snap: dict) -> dict:
    for sport in SOURCES:
        ed = edition(snap, sport)
        if not ed:
            continue
        cur = history.get(sport)
        if not cur or cur.get("season") != ed["season"] or cur.get("basis") != ed["basis"]:
            # A new season or a new rating scale starts a new line. Only move
            # forward: an older snapshot never replaces a newer season.
            if cur and cur.get("season") and ed["season"] and ed["season"] < cur["season"]:
                continue
            if cur and cur.get("season") == ed["season"] and cur.get("editions") \
                    and ed["date"] < max(cur["editions"]):
                continue
            cur = history[sport] = {"season": ed["season"], "basis": ed["basis"], "editions": {}}
        cur["editions"][ed["date"]] = ed["teams"]
    return history


def load(path: pathlib.Path = HISTORY) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def save(history: dict, path: pathlib.Path = HISTORY) -> None:
    # One edition per line keeps an hourly commit-back diff to the week that changed.
    lines = ["{"]
    sports = [s for s in SOURCES if s in history]
    for i, sport in enumerate(sports):
        cur = history[sport]
        head = json.dumps({"season": cur["season"], "basis": cur["basis"]}, ensure_ascii=False)[1:-1]
        lines.append(f'  "{sport}": {{{head}, "editions": {{')
        dates = sorted(cur["editions"])
        for j, date in enumerate(dates):
            body = json.dumps(dict(sorted(cur["editions"][date].items())), ensure_ascii=False, separators=(",", ":"))
            lines.append(f'    "{date}": {body}' + ("," if j < len(dates) - 1 else ""))
        lines.append("  }}" + ("," if i < len(sports) - 1 else ""))
    lines.append("}")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")


def _snapshot_text_to_dict(text: str) -> dict:
    tmp = ROOT / ".rating_history_snapshot.tmp"
    tmp.write_text(text, encoding="utf-8", newline="\n")
    try:
        return load_snapshot(tmp)
    finally:
        tmp.unlink(missing_ok=True)


def backfill(root: pathlib.Path = ROOT) -> dict:
    """Every committed snapshot, oldest first, then the working copy."""
    shas = subprocess.run(["git", "log", "--format=%H", "--reverse", "--", SNAPSHOT.name],
                          cwd=root, capture_output=True, text=True, check=True).stdout.split()
    history: dict = {}
    for sha in shas:
        shown = subprocess.run(["git", "show", f"{sha}:{SNAPSHOT.name}"], cwd=root,
                               capture_output=True, text=True, encoding="utf-8")
        if shown.returncode == 0:
            merge(history, _snapshot_text_to_dict(shown.stdout))
    return merge(history, load_snapshot(SNAPSHOT))


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--backfill", action="store_true", help="rebuild from git history")
    args = ap.parse_args()
    history = backfill() if args.backfill else merge(load(), load_snapshot(SNAPSHOT))
    save(history)
    for sport, cur in history.items():
        print(f"{sport}: season {cur['season']}, {len(cur['editions'])} editions "
              f"({min(cur['editions'])} to {max(cur['editions'])})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
