"""Builds the small data files the embeddable widgets read (`/embed/data/<sport>.json`).

The widgets under `embed/` are pages other sites put in an iframe: a ratings
table and a game card. They cannot load the app's 3 MB snapshot, so the deploy
writes one small file per sport (plus the logo table, `logos.json`) from the same TRDLab handoff the site reads,
through `trdlab_handoff` (the only place Matchday trusts that engine) and the
same row cleaning as `build_cfb_snapshot.py`.

What goes in is only what the site already publishes: Matchday's own power
rating (top 25) and its live win chances and projected scores for the next
eight days. The market's chance is deliberately left out, as in the CSV
downloads: The Odds API's terms bar republishing it as a data file.

    python build_embed_data.py <output dir>
"""

from __future__ import annotations

import json
import pathlib
import re
import sys
from datetime import datetime, timedelta, timezone

import build_cfb_snapshot
import trdlab_handoff

ROOT = pathlib.Path(__file__).resolve().parent
SPORTS = {"ncaam": "Men's basketball", "ncaaf": "College football"}
TOP = 25
HORIZON_DAYS = 8
FEATURED_MAX_PCT = 85.0  # the site's game-of-the-week rule: a contest, not a lock

# ---------------------------------------------------------------- team logos
# The site resolves a team's logo in app-1-core.js (teamLogoCandidates). The
# widgets get the answer precomputed here, from the same name table and the
# same longest-school-name-first rule, so a widget never guesses a file.
_PAIR = re.compile(r"""(?:'([^']+)'|"([^"]+)"|([A-Za-z][A-Za-z0-9]*))\s*:\s*'([^']+\.png)'""")
_DISTINCT = {"state", "tech", "university", "college", "international", "christian", "baptist", "a&m", "a"}


def _logo_table(core: pathlib.Path = ROOT / "app-1-core.js") -> dict[str, str]:
    text = core.read_text(encoding="utf-8")
    start = text.index("const TEAM_LOGO_FILES={")
    stop = text.index("});", text.index("Object.assign(TEAM_LOGO_FILES,", start)) + 3
    return {(a or b or c): f for a, b, c, f in _PAIR.findall(text[start:stop])}


def _available(logos: pathlib.Path = ROOT / "social" / "logos-web") -> set[str]:
    return {p.name for p in logos.glob("*.png")}


def _words(label: str) -> list[str]:
    return [w for w in re.sub(r"[^A-Za-z0-9]+", " ", label.replace("&", " and ")).split() if w]


def _inferred(label: str) -> str:
    w = _words(label)
    return (w[0].lower() + "".join(x[0].upper() + x[1:] for x in w[1:]) + ".png") if w else ""


class Logos:
    def __init__(self, table: dict[str, str] | None = None, available: set[str] | None = None):
        self.table = _logo_table() if table is None else table
        self.available = _available() if available is None else available
        self.entries = sorted(self.table.items(), key=lambda kv: -len(kv[0]))

    def _safe(self, rest: str) -> bool:
        return rest.lower() not in _DISTINCT

    def file(self, name: str) -> str:
        """First served logo for a team name, or '' (the widget then shows initials)."""
        label = str(name or "").strip()
        words = _words(label)
        ranked = []
        for end in range(len(words), 0, -1):
            nxt = words[end] if end < len(words) else ""
            if self._safe(nxt):
                prefix = " ".join(words[:end])
                ranked.append((len(prefix), 1, _inferred(prefix)))
        for school, f in self.entries:
            if label.startswith(school + " "):
                rest = label[len(school):].split()
                if self._safe(rest[0] if rest else ""):
                    ranked.append((len(school), 0, f))
        ranked.sort(key=lambda r: (-r[0], r[1]))
        for f in [self.table.get(label), *[r[2] for r in ranked]]:
            if f and f in self.available:
                return f
        return ""

    def short(self, name: str) -> str:
        """The school part of a team name ("Illinois" for "Illinois Fighting Illini").

        It is the longest leading part of the name that maps to the same logo;
        a team without a logo keeps its full name.
        """
        label = str(name or "").strip()
        target = self.file(label)
        tokens = label.split()
        if not target:
            return label
        for k in range(len(tokens) - 1, 0, -1):
            prefix = " ".join(tokens[:k])
            if prefix.endswith((",", "-")):
                continue
            if self.table.get(prefix) == target or (_inferred(prefix) == target):
                return prefix
        return label


# ---------------------------------------------------------------- payload
def _team(name: str, by_name: dict, logos: Logos) -> dict:
    row = by_name.get(name) or {}
    return {"name": name, "short": logos.short(name), "logo": logos.file(name),
            "rank": row.get("rank"), "record": row.get("record") or ""}


def _event_id(value: object) -> str:
    return str(value or "").split(":")[-1]


def _featured(games: list[dict], ratings: dict[str, float], now: datetime) -> str:
    """The best matchup on the board, by the site's game-of-the-week rule.

    Highest mean rating minus the rating gap, among games in the next seven
    days where both teams are rated and the model is under 85%. It is chosen
    for how strong and close the teams are, never for the model's read.
    """
    week = now + timedelta(days=7)
    best, best_score = "", None
    for g in games:
        ra, rh = ratings.get(g["away"]["name"]), ratings.get(g["home"]["name"])
        if ra is None or rh is None or max(g["pct_away"], g["pct_home"]) >= FEATURED_MAX_PCT:
            continue
        if _parse(g["kickoff"]) > week:
            continue
        score = (ra + rh) / 2 - abs(ra - rh)
        if best_score is None or score > best_score:
            best, best_score = g["id"], score
    return best or (games[0]["id"] if games else "")


def _parse(stamp: str) -> datetime:
    return datetime.fromisoformat(str(stamp).replace("Z", "+00:00"))


def build_sport(document: dict, sport: str, logos: Logos, now: datetime) -> dict:
    entry = trdlab_handoff.rankings(document, sport)
    rows = build_cfb_snapshot._dedupe(build_cfb_snapshot._rows(entry), entry)
    by_name = {r["name"]: r for r in rows if r.get("name")}
    ratings = {r["name"]: r["rating"] for r in rows if isinstance(r.get("rating"), (int, float))}
    rankings = [{"rank": r["rank"], "name": r["name"], "short": logos.short(r["name"]), "logo": logos.file(r["name"]),
                 "record": r.get("record") or "", "rating": round(float(r["rating"]), 2),
                 "movement": r.get("movement") or 0}
                for r in rows if isinstance(r.get("rank"), int) and r["rank"] <= TOP
                and isinstance(r.get("rating"), (int, float))]
    rankings.sort(key=lambda r: r["rank"])

    games = []
    horizon = now + timedelta(days=HORIZON_DAYS)
    for p in document.get("picks") or []:
        if (p.get("sport") != sport or p.get("official_pick")
                or str(p.get("basis") or "") != trdlab_handoff.LIVE_BASIS):
            continue
        try:
            kickoff = _parse(p["kickoff"])
            home_pct = next(float(s["model_pct"]) for s in p.get("sides") or [] if s.get("is_home"))
        except (KeyError, ValueError, StopIteration, TypeError):
            continue
        if not now <= kickoff <= horizon:
            continue
        proj = p.get("projected_score") or {}
        games.append({"id": _event_id(p.get("event_id")), "kickoff": kickoff.strftime("%Y-%m-%dT%H:%M:%SZ"),
                      "away": _team(p.get("away"), by_name, logos), "home": _team(p.get("home"), by_name, logos),
                      "pct_away": round(100 - home_pct, 1), "pct_home": round(home_pct, 1),
                      "proj_away": proj.get("away"), "proj_home": proj.get("home")})
    games.sort(key=lambda g: g["kickoff"])
    return {"sport": sport, "label": SPORTS[sport], "available": bool(rankings),
            "published_on": entry.get("published_on"), "generated_at": document.get("generated_at"),
            "built_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "rankings": rankings, "games": games, "featured": _featured(games, ratings, now)}


def build(out_dir: pathlib.Path, document: dict | None = None, now: datetime | None = None) -> list[pathlib.Path]:
    document = trdlab_handoff.load() if document is None else document
    now = now or datetime.now(timezone.utc)
    out_dir.mkdir(parents=True, exist_ok=True)
    logos = Logos()
    written = []
    for sport in SPORTS:
        payload = build_sport(document or {}, sport, logos, now)
        path = out_dir / f"{sport}.json"
        path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
        written.append(path)
    # Widgets showing someone else's data match its team names to logos in the
    # browser with the same rule, so they need the table and the served files.
    path = out_dir / "logos.json"
    path.write_text(json.dumps({"files": sorted(logos.available), "table": logos.table}, ensure_ascii=False,
                               separators=(",", ":")), encoding="utf-8", newline="\n")
    written.append(path)
    return written


if __name__ == "__main__":
    out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "_site/embed/data")
    for path in build(out):
        data = json.loads(path.read_text(encoding="utf-8"))
        if path.name == "logos.json":
            print(f"{path}: {len(data['files'])} logos")
            continue
        print(f"{path}: {len(data['rankings'])} ranked, {len(data['games'])} games, featured {data['featured'] or '-'}")
