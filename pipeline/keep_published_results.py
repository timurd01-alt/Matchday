"""Keep the final scores already on the site when a deploy builds from older data.

Two workflows publish the site. publish-snapshot.yml adds confirmed finals to
the published copy; deploy.yml builds from its own cached fetch, which can be
hours older. Without this step every push put the older copy back, and 66
finished basketball games lost their results on 2026-12-22.

It reads only Matchday's own published files: no provider call, no quota. If
the site cannot be read, the local copy is left as it was.
"""
import datetime
import json
import os
from pathlib import Path
import urllib.request

from confirmed_finals import pending
from recover_published_data import MAX_DOWNLOAD_BYTES, PUBLIC_DATA_ORIGIN, valid_payload

SPORTS = ("ncaaf", "ncaam")


def _when(value):
    try:
        parsed = datetime.datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=datetime.timezone.utc)


def _names(game):
    return [(game.get(side) or {}).get("name") for side in ("home", "away")]


def _final(game):
    score = game.get("score") or {}
    points = [score.get("home"), score.get("away")]
    return (game.get("status") == "FINISHED"
            and all(type(p) is int and p >= 0 for p in points) and points[0] != points[1])


def merge(local, live, now):
    """(payload, finals kept). The published copy wins whole when it is built
    from the same fetch or a newer one; otherwise only its finals carry over,
    onto the same fixture id with the same two teams."""
    ours, theirs = _when(local.get("updated")), _when(live.get("updated"))
    waiting = [m for m in local["matches"] if pending(m, now)]
    finals = {str(m.get("id")): m for m in live["matches"] if m.get("id") and _final(m)}
    kept = [(m, finals[str(m.get("id"))]) for m in waiting
            if str(m.get("id")) in finals and _names(m) == _names(finals[str(m.get("id"))])]
    if ours and theirs and theirs >= ours:
        return live, len(kept)
    for game, final in kept:
        game.update(status="FINISHED", score=final["score"])
    if kept and live.get("results_updated"):
        local["results_updated"] = live["results_updated"]
    return local, len(kept)


def keep(root=".", sports=SPORTS, opener=urllib.request.urlopen, now=None):
    now = now or datetime.datetime.now(datetime.timezone.utc)
    for sport in sports:
        path = Path(root) / f"data_{sport}.json"
        try:
            local = json.loads(path.read_text(encoding="utf-8"))
            request = urllib.request.Request(
                f"{PUBLIC_DATA_ORIGIN}/{path.name}?t={int(now.timestamp())}",
                headers={"User-Agent": "Matchday-CI-Keep-Results/1.0"})
            with opener(request, timeout=30) as response:
                raw = response.read(MAX_DOWNLOAD_BYTES + 1)
            if len(raw) > MAX_DOWNLOAD_BYTES:
                raise ValueError("published copy exceeds the size limit")
            live = json.loads(raw.decode("utf-8"))
            if not valid_payload(live, sport) or not live["matches"]:
                raise ValueError("published copy failed validation")
            merged, count = merge(local, live, now)
            temporary = path.with_suffix(".json.keep.tmp")
            temporary.write_text(json.dumps(merged, ensure_ascii=False), encoding="utf-8")
            os.replace(temporary, path)
            print(f"{sport}: {count} published final(s) kept"
                  + (" with the newer published copy" if merged is live else ""))
        except Exception as exc:
            print(f"::warning::{sport}: published results not read ({type(exc).__name__}: {str(exc)[:200]}); local copy unchanged")


if __name__ == "__main__":
    keep()
