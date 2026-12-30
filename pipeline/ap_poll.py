"""AP Top 25 refresh from CollegeFootballData / CollegeBasketballData (next_sources).

Only the published rank, team name, record and previous rank are retained. The
raw response is never written, and an incomplete poll never replaces the last
complete snapshot.
"""

from __future__ import annotations

import datetime as dt
import json
import pathlib


SNAPSHOT = pathlib.Path("ap_poll_snapshot.json")
# Men's college basketball has its own AP poll: a preseason poll in October,
# weekly polls through Selection Sunday, and one final poll after the national
# championship, so the season is named across two years ("2025-26").
NCAAM_SNAPSHOT = pathlib.Path("ap_poll_ncaam_snapshot.json")


def _download_ncaam_rankings() -> dict:
    import next_sources
    return next_sources.cached("ap-ncaam", lambda: next_sources.rankings("ncaam"))


def poll_period(payload: dict) -> dict:
    """Which basketball poll this is: its season and preseason/week/final.

    The postseason poll is the AP's final poll, and this page calls it that."""
    polls = [r for r in (payload.get("rankings") or []) if r.get("type") == "ap"]
    if not polls:
        return {}
    poll = polls[0]
    season = poll.get("season") or {}
    final = (season.get("type") or {}).get("type") == 3
    label = str((poll.get("occurrence") or {}).get("displayValue") or "").strip()
    return {
        "season": str(season.get("displayName") or "").strip() or None,
        "period": "Final poll" if final else (label or None),
        "is_final": final,
        "published_on": str(poll.get("date") or "")[:10] or None,
    }


def _download_rankings() -> dict:
    import next_sources
    return next_sources.cached("ap-ncaaf", lambda: next_sources.rankings("ncaaf"))


def _team_name(team: dict) -> str:
    """LegacyFeed gives `location` and `name` here, not the `displayName` the
    scoreboard route returns. Joined so both routes emit the same spelling."""
    display = str(team.get("displayName") or "").strip()
    if display:
        return display
    parts = [str(team.get("location") or "").strip(),
             str(team.get("name") or team.get("nickname") or "").strip()]
    return " ".join(p for p in parts if p)


def is_complete(rows: list) -> bool:
    """A whole Top 25, ties included.

    AP uses competition ranks: a tie at 20 is followed by 22, and a tie at 25
    can put 26 teams in the Top 25. Missing rows must still fail closed; only a
    repeat of the preceding rank can explain a skipped slot. Reading a poll and
    loading the stored one share this check: when load() alone insisted on
    1, 2 ... 25, the tie at No. 8 in the 2026-12-21 basketball poll was stored
    correctly and then published as an empty poll for a week."""
    if len(rows) < 25 or len({r.get("name") for r in rows}) != len(rows):
        return False
    previous_rank = None
    for position, row in enumerate(rows, start=1):
        if row.get("rank") != position and (previous_rank is None or row.get("rank") != previous_rank):
            return False
        previous_rank = row["rank"]
    return previous_rank <= 25


def extract_poll(payload: dict) -> list[dict]:
    """The AP Top 25 from the rankings endpoint, or [] if it is not complete."""
    polls = [r for r in (payload.get("rankings") or []) if r.get("type") == "ap"]
    if not polls:
        return []
    rows = []
    for entry in polls[0].get("ranks") or []:
        try:
            rank = int(entry.get("current"))
        except (TypeError, ValueError):
            continue
        name = _team_name(entry.get("team") or {})
        if not 1 <= rank <= 25 or not name:
            continue
        previous = entry.get("previous")
        previous = previous if isinstance(previous, int) and previous > 0 else None
        rows.append({
            "rank": rank, "name": name,
            "previous_rank": previous,
            "movement": previous - rank if previous else None,
            "record": str(entry.get("recordSummary") or "") or None,
        })
    rows.sort(key=lambda r: r["rank"])
    return rows if is_complete(rows) else []


def _source_label(sport: str) -> str:
    return "CollegeBasketballData AP Top 25" if sport == "ncaam" else "CollegeFootballData AP Top 25"


def load(path: pathlib.Path = SNAPSHOT) -> dict:
    try:
        document = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return document if is_complete(document.get("rankings") or []) else {}


def refresh(path: pathlib.Path = SNAPSHOT, today: dt.date | None = None,
            fetch_rankings=_download_rankings,
            sport: str = "ncaaf") -> dict:
    today = today or dt.datetime.now(dt.timezone.utc).date()
    rows: list[dict] = []
    period: dict = {}
    try:
        payload = fetch_rankings()
        rows = extract_poll(payload)
        if sport == "ncaam":
            period = poll_period(payload)
    except (OSError, TimeoutError, ValueError, json.JSONDecodeError):
        rows = []
    if not rows:
        return load(path)
    previous = load(path)
    previous_rows = previous.get("rankings") or []
    current_signature = [(row["rank"], row["name"]) for row in rows]
    previous_signature = [(row.get("rank"), row.get("name")) for row in previous_rows]
    # Re-fetching the same weekly poll must not erase the movement captured
    # when that poll first replaced its predecessor.
    # A new week that changed nothing is still a new poll with its own date.
    if current_signature == previous_signature and all(previous.get(k) == v for k, v in period.items()):
        # The same poll confirmed by a different (licensed) source: keep the
        # movement, but record where it now comes from.
        if previous.get("source") != _source_label(sport):
            previous["source"] = _source_label(sport)
            path.write_text(json.dumps(previous, indent=2) + "\n", encoding="utf-8", newline="\n")
        return previous
    # The rankings endpoint publishes the previous rank itself, which is the
    # AP's own answer and survives a week where this file was never written.
    # Only fall back to diffing against the stored snapshot when it does not.
    previous_by_name = {row.get("name"): row.get("rank") for row in previous_rows}
    # A basketball poll is never compared with a different season's: the
    # preseason poll has no movement, whatever last April's final poll said.
    if sport == "ncaam" and previous.get("season") != period.get("season"):
        previous_by_name = {}
    for row in rows:
        if row.get("previous_rank") is not None:
            continue
        prior = previous_by_name.get(row["name"])
        row["previous_rank"] = prior
        row["movement"] = prior - row["rank"] if isinstance(prior, int) else None
    document = {
        "poll_name": "AP Top 25",
        "source": _source_label(sport),
        "fetched_on": today.isoformat(),
        **period,
        "rankings": rows,
    }
    path.write_text(json.dumps(document, indent=2) + "\n", encoding="utf-8", newline="\n")
    return document
