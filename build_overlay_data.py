"""Builds the data the stream overlays read (`overlays/data/<sport>.json`).

The overlays under `overlays/` are OBS browser sources for fans who stream
commentary over college games (watch-alongs, live podcasts, TikTok LIVE). They
are a product in development and are not published on matchdayterminal.com;
they run from `overlays/serve.py` on the streamer's own machine.

Each game joins three things the site already has:
  - Matchday's pregame read (win chance, projected score) from the TRDLab
    handoff, the same picks the site shows. Never the market's chance.
  - The fixture from the site's public `data_<sport>.json`: LegacyBoard's game id
    (`live_id`, which the live-score relay is keyed by) and the final score.
  - Ranks, records, short names and logos from the published ratings and the
    site's logo table (build_embed_data.Logos).
Picks are matched to fixtures with the site's own rule (trdlab_handoff.find):
same day, both names compatible, exactly one candidate.

    python build_overlay_data.py [out dir] [--handoff PATH] [--fixtures DIR]
"""

from __future__ import annotations

import argparse
import json
import pathlib
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

import build_cfb_snapshot
import trdlab_handoff
from build_embed_data import SPORTS, Logos, _featured, _parse

ROOT = pathlib.Path(__file__).resolve().parent
SITE = "https://matchdayterminal.com/"
HANDOFF_URL = "https://raw.githubusercontent.com/timurd01-alt/Matchday/main/trdlab_picks.json"
BEHIND = timedelta(hours=36)   # finished games stay for the ticker and the final card
AHEAD = timedelta(days=8)
USER_AGENT = "MatchdayOverlays/1.0 (+https://matchdayterminal.com)"


def _fetch_json(url: str, timeout: float = 30) -> object:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:  # noqa: S310 (fixed https URLs)
        return json.loads(response.read().decode("utf-8"))


def load_handoff(path: str | None = None) -> dict | None:
    """The TRDLab handoff on main (the local checkout goes stale), or a given file."""
    if path:
        return trdlab_handoff.load(path)
    try:
        document = _fetch_json(HANDOFF_URL, timeout=60)
    except (OSError, ValueError):
        return trdlab_handoff.load()
    return document if isinstance(document, dict) else None


def load_fixtures(sport: str, folder: str | None = None) -> list[dict]:
    """The fixtures production is serving right now (live ids, finals)."""
    try:
        if folder:
            payload = json.loads((pathlib.Path(folder) / f"data_{sport}.json").read_text(encoding="utf-8"))
        else:
            payload = _fetch_json(f"{SITE}data_{sport}.json")
    except (OSError, ValueError):
        return []
    return list((payload or {}).get("matches") or [])


def _team(name: str, table: dict, logos: Logos) -> dict:
    row = table.get(name) or {}
    return {"name": name, "short": logos.short(name), "logo": logos.file(name),
            "rank": row.get("rank"), "record": row.get("record") or ""}


def build_sport(document: dict, fixtures: list[dict], sport: str, logos: Logos, now: datetime) -> dict:
    entry = trdlab_handoff.rankings(document, sport)
    rows = build_cfb_snapshot._dedupe(build_cfb_snapshot._rows(entry), entry)
    table = {r["name"]: r for r in rows if r.get("name")}
    ratings = {r["name"]: r["rating"] for r in rows if isinstance(r.get("rating"), (int, float))}

    picks = [p for p in document.get("picks") or []
             if p.get("sport") == sport and not p.get("official_pick")
             and str(p.get("basis") or "") == trdlab_handoff.LIVE_BASIS]
    buckets = trdlab_handoff.index({"picks": picks})
    fixture_of: dict[int, dict] = {}
    for fx in fixtures:
        pick = trdlab_handoff.find(buckets, fx.get("home"), fx.get("away"), fx.get("kickoff"))
        if pick is not None:
            fixture_of[id(pick)] = fx

    games = []
    for p in picks:
        try:
            kickoff = _parse(p["kickoff"])
            home_pct = next(float(s["model_pct"]) for s in p.get("sides") or [] if s.get("is_home"))
        except (KeyError, ValueError, StopIteration, TypeError):
            continue
        if not now - BEHIND <= kickoff <= now + AHEAD:
            continue
        fx = fixture_of.get(id(p)) or {}
        # The fixture may name the sides the other way round (neutral sites).
        swap = bool(fx) and trdlab_handoff._compatible(
            trdlab_handoff._pick_team(p, "home"), trdlab_handoff._normalize(fx.get("away")))
        score = fx.get("score") or {}
        final = None
        if fx.get("status") == "FINISHED" and isinstance(score.get("home"), (int, float)):
            final = {"a": score["home"] if swap else score["away"], "h": score["away"] if swap else score["home"]}
        proj = p.get("projected_score") or {}
        games.append({
            "id": str(p.get("event_id") or "").split(":")[-1],
            "live_id": str(fx.get("live_id") or "") or None,
            # The relay reports LegacyBoard's home and away; flip them onto this card's sides.
            "flip": bool(fx.get("live_flip")) != swap,
            "kickoff": kickoff.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "away": _team(p.get("away"), table, logos), "home": _team(p.get("home"), table, logos),
            "pct_away": round(100 - home_pct, 1), "pct_home": round(home_pct, 1),
            "proj_away": proj.get("away"), "proj_home": proj.get("home"),
            "final": final,
        })
    games.sort(key=lambda g: g["kickoff"])
    upcoming = [g for g in games if _parse(g["kickoff"]) >= now]
    return {"sport": sport, "label": SPORTS[sport], "published_on": entry.get("published_on"),
            "handoff_generated_at": document.get("generated_at"),
            "built_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "games": games, "featured": _featured(upcoming, ratings, now)}


def build(out_dir: pathlib.Path, document: dict | None = None, fixtures: dict | None = None,
          now: datetime | None = None) -> list[pathlib.Path]:
    document = load_handoff() if document is None else document
    if not document:
        raise SystemExit("no TRDLab handoff could be read")
    now = now or datetime.now(timezone.utc)
    out_dir.mkdir(parents=True, exist_ok=True)
    logos = Logos()
    written = []
    for sport in SPORTS:
        rows = (fixtures or {}).get(sport) if fixtures is not None else load_fixtures(sport)
        payload = build_sport(document, rows or [], sport, logos, now)
        path = out_dir / f"{sport}.json"
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
        tmp.replace(path)  # the overlays poll this file; never let them read half of it
        written.append(path)
    return written


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("out", nargs="?", default=str(ROOT / "overlays" / "data"))
    parser.add_argument("--handoff", help="read this trdlab_picks.json instead of main's")
    parser.add_argument("--fixtures", help="folder with data_<sport>.json instead of production's")
    args = parser.parse_args(argv)
    document = load_handoff(args.handoff)
    fixtures = None
    if args.fixtures:
        fixtures = {s: load_fixtures(s, args.fixtures) for s in SPORTS}
    for path in build(pathlib.Path(args.out), document=document, fixtures=fixtures):
        data = json.loads(path.read_text(encoding="utf-8"))
        linked = sum(1 for g in data["games"] if g["live_id"])
        print(f"{path}: {len(data['games'])} games ({linked} with a live id), featured {data['featured'] or '-'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
