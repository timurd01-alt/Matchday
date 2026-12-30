"""next_sources.py -- AP Top 25 and CFP rankings from CollegeFootballData / CollegeBasketballData.

Owner rule (2026-12-02, made the only path 2026-12-14): rankings come from the
two licensed college APIs and nothing else.

- `rankings(sport)` / `cfp_rankings()` read CFBD/CBBD `/rankings`, with team
  names from their team lists, previous rank from the poll's prior week, and
  records from Matchday's own game archive as of the poll date, in the payload
  shape `ap_poll.extract_poll` reads.
- `cached()` rations those reads to each poll's release window, because CFBD
  and CBBD share one monthly allowance.
"""
from __future__ import annotations

import os as _rootos, sys as _rootsys
# config_keys.py (local, never committed) sits at the repository root, one
# level above pipeline/.
_REPO_ROOT = _rootos.path.dirname(_rootos.path.dirname(_rootos.path.abspath(__file__)))
if _REPO_ROOT not in _rootsys.path:
    _rootsys.path.append(_REPO_ROOT)
import csv
import datetime as dt
import functools
import glob
import json
import os
import pathlib
import re
import unicodedata
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent


def enabled() -> bool:
    """Always on: the licensed college APIs are the only ranking source."""
    return True


# -- rankings: CFBD / CBBD -----------------------------------------------

def _provider_get(provider: str, path: str, params: dict, tier: int | None = None) -> object:
    import provider_adapters
    base = {"cfbd": "https://api.collegefootballdata.com", "cbbd": "https://api.collegebasketballdata.com"}[provider]
    key = os.environ.get("CFBD_KEY" if provider == "cfbd" else "CBBD_KEY") or _config_key(provider)
    url = f"{base}{path}?{urllib.parse.urlencode(params)}"
    return provider_adapters._get_json(url, {"Authorization": f"Bearer {key}", "User-Agent": "Matchday/1.0"},
                                       provider=provider, tier=tier)


# The weekly AP poll read, rankings and its team names together, is tier 2 in
# the shared CFBD/CBBD budget (owner, 2026-12-12). At the endpoints' own tiers
# (3 and 4) the hourly game fetches used each day's allowance first and the
# basketball poll sat on Week 5 for two weeks. About two calls a week a sport.
POLL_TIER = 2


def _poll_get(provider: str, path: str, params: dict) -> object:
    return _provider_get(provider, path, params, tier=POLL_TIER)


def _config_key(provider: str) -> str | None:
    try:
        import config_keys
        return getattr(config_keys, "CFBD_KEY" if provider == "cfbd" else "CBBD_KEY", None)
    except ImportError:
        return None


@functools.lru_cache(maxsize=4)
def _team_names(provider: str, season: int, get=None) -> dict:
    get = get or _provider_get
    if provider == "cfbd":
        rows = get("cfbd", "/teams", {"year": season})
        return {str(t.get("school")): " ".join(x for x in (t.get("school"), t.get("mascot")) if x) for t in rows}
    rows = get("cbbd", "/teams", {"season": season})
    return {str(t.get("school")): t.get("displayName") or t.get("school") for t in rows}


def archive_records(comp: str, season_label: str, through: str | None = None) -> dict:
    """team name -> 'W-L' from Matchday's own game archive, games before `through`."""
    path = ROOT / "archive" / "games" / comp.lower() / f"{season_label}.csv"
    wins: dict = {}
    losses: dict = {}
    if not path.exists():
        return {}
    with path.open(encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))
    for row in rows:
        if row.get("status") != "FINISHED" or (through and row.get("date_utc", "")[:10] >= through):
            continue
        try:
            home, away = int(row["home_score"]), int(row["away_score"])
        except (TypeError, ValueError):
            continue
        winner, loser = (row["home_name"], row["away_name"]) if home > away else (row["away_name"], row["home_name"])
        wins[winner] = wins.get(winner, 0) + 1
        losses[loser] = losses.get(loser, 0) + 1
    return {team: f"{wins.get(team, 0)}-{losses.get(team, 0)}" for team in set(wins) | set(losses)}


def _record_for(display: str, school: str, records: dict) -> str | None:
    return records.get(display) or records.get(school) or next(
        (r for name, r in records.items() if display.startswith(name + " ")), None)


def _poll_payload(kind: str, ranks: list[dict], previous: dict, names: dict, records: dict, *,
               season: dict, occurrence: str | None, date: str | None) -> dict:
    rows = []
    for r in ranks:
        school = str(r.get("school") or r.get("team") or "")
        display = names.get(school, school)
        rank = r.get("rank") or r.get("ranking")
        rows.append({"current": rank, "previous": previous.get(school) or 0,
                     "team": {"displayName": display},
                     "recordSummary": _record_for(display, school, records)})
    return {"rankings": [{"type": kind, "ranks": rows, "season": season,
                          "occurrence": {"displayValue": occurrence}, "date": date}]}


def rankings(sport: str, today: dt.date | None = None, get=None) -> dict:
    """The AP poll in the rankings shape ap_poll.extract_poll reads."""
    today = today or dt.date.today()
    get = get or _poll_get
    if sport == "ncaam":
        season = today.year + 1 if today.month >= 7 else today.year
        rows = [r for r in get("cbbd", "/rankings", {"season": season, "pollType": "ap"}) if r.get("ranking")]
        if not rows:
            return {"rankings": []}
        latest = max((r["seasonType"] == "postseason", r["week"]) for r in rows)
        current = [r for r in rows if (r["seasonType"] == "postseason", r["week"]) == latest]
        prior = {r["team"]: r["ranking"] for r in rows
                 if (r["seasonType"] == "postseason", r["week"]) == (latest[0], latest[1] - 1)}
        date = str(current[0].get("pollDate") or "")[:10]
        names = _team_names("cbbd", season, get)
        records = archive_records("NCAAM", f"{season - 1}-{str(season)[2:]}", date or None)
        final = latest[0]
        week = f"Week {latest[1]}" if latest[1] else "Preseason"
        return _poll_payload("ap", current, prior, names, records,
                          season={"displayName": f"{season - 1}-{str(season)[2:]}", "type": {"type": 3 if final else 2}},
                          occurrence=week, date=date)
    season = today.year if today.month >= 2 else today.year - 1
    weeks = get("cfbd", "/rankings", {"year": season})
    polls = [(w["seasonType"] == "postseason", w["week"], p) for w in weeks for p in w.get("polls") or []
             if p.get("poll") == "AP Top 25"]
    if not polls:
        return {"rankings": []}
    polls.sort(key=lambda x: (x[0], x[1]))
    current, prior = polls[-1][2], (polls[-2][2] if len(polls) > 1 else {"ranks": []})
    names = _team_names("cfbd", season, get)
    records = archive_records("NCAAF", f"{season}-{str(season + 1)[2:]}")
    return _poll_payload("ap", current["ranks"], {r["school"]: r["rank"] for r in prior["ranks"]}, names, records,
                      season={"year": season}, occurrence=None, date=None)


def cfp_rankings(today: dt.date | None = None, get=None) -> dict:
    """The CFP committee ranking in the shape cfp_poll reads."""
    today = today or dt.date.today()
    get = get or _provider_get
    season = today.year if today.month >= 7 else today.year - 1
    weeks = [w for w in get("cfbd", "/rankings", {"year": season})
             if any(p.get("poll") == "Playoff Committee Rankings" for p in w.get("polls") or [])]
    if not weeks:
        return {"rankings": []}
    weeks.sort(key=lambda w: (w["seasonType"] == "postseason", w["week"]))
    latest, prior = weeks[-1], weeks[-2] if len(weeks) > 1 else None
    poll = next(p for p in latest["polls"] if p["poll"] == "Playoff Committee Rankings")
    previous = {r["school"]: r["rank"] for r in next(p for p in prior["polls"]
                                                       if p["poll"] == "Playoff Committee Rankings")["ranks"]} if prior else {}
    published = _cfp_release(get, season, latest)
    names = _team_names("cfbd", season, get)
    records = archive_records("NCAAF", f"{season}-{str(season + 1)[2:]}", published)
    payload = _poll_payload("cfp", poll["ranks"], previous, names, records, season={"year": season},
                         occurrence=None, date=published)
    return payload


def _cfp_release(get, season: int, week: dict) -> str | None:
    """The committee publishes on the Tuesday after that week's games."""
    calendar = get("cfbd", "/calendar", {"year": season})
    entry = next((c for c in calendar if c.get("week") == week.get("week")
                  and c.get("seasonType") == week.get("seasonType")), None)
    if not entry:
        return None
    last = dt.date.fromisoformat(str(entry.get("endDate") or entry.get("lastGameStart"))[:10])
    return (last + dt.timedelta(days=(1 - last.weekday()) % 7 or 7)).isoformat()


# -- call cadence ------------------------------------------------------------------------
# CFBD and CBBD share one
# 1,000-call month with the engine, and a poll only changes on its release day
# (owner, 2026-12-03): AP football Sunday, AP basketball Monday, the CFP
# Tuesday night (US Eastern). Inside that window it is re-read every two hours;
# outside it the stored poll is used and no call is made. Only an empty store
# is ever filled outside the window.
CACHE = ROOT / "next_sources_cache.json"
RELEASE_WINDOWS = {  # key -> (weekday, start hour UTC, hours long)
    "ap-ncaaf": (6, 17, 13),   # Sunday 12:00 ET to 01:00 ET
    "ap-ncaam": (0, 16, 13),   # Monday 11:00 ET to 00:00 ET
    "cfp": (1, 23, 8),         # Tuesday 18:00 ET to 02:00 ET
}


def _in_window(key: str, now: dt.datetime) -> bool:
    weekday, hour, length = RELEASE_WINDOWS.get(key, (None, 0, 0))
    if weekday is None:
        return False
    start = (now - dt.timedelta(days=(now.weekday() - weekday) % 7)).replace(hour=hour, minute=0, second=0,
                                                                             microsecond=0)
    if start > now:
        start -= dt.timedelta(days=7)
    return start <= now < start + dt.timedelta(hours=length)


def _overdue(entry: dict, now: dt.datetime) -> bool:
    """A stored weekly poll a week or more old, last answered over a day ago.

    The release window alone left basketball on Week 5 for two weeks
    (2026-12-11): the one Monday read came before the provider had Week 6,
    and outside the window the stored poll was never read again. Dated by the
    poll itself where it carries a date, else by when it was stored; a final
    poll is never overdue, so the off-season costs nothing."""
    poll = ((entry.get("data") or {}).get("rankings") or [{}])[0]
    if ((poll.get("season") or {}).get("type") or {}).get("type") == 3:
        return False
    try:
        dated = (dt.datetime.fromisoformat(str(poll["date"])[:10]).replace(tzinfo=dt.timezone.utc)
                 if poll.get("date") else dt.datetime.fromisoformat(entry["at"]))
    except (KeyError, ValueError):
        return False
    if now - dated < dt.timedelta(days=7):
        return False
    answered = entry.get("answered")
    return not answered or now - dt.datetime.fromisoformat(answered) >= dt.timedelta(hours=24)


def cached(key: str, load, now: dt.datetime | None = None, path: pathlib.Path | None = None):
    now = now or dt.datetime.now(dt.timezone.utc)
    path = path or CACHE
    try:
        store = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        store = {}
    entry = store.get(key) or {}
    have = bool(entry.get("data", {}).get("rankings"))
    if have and not _in_window(key, now) and not _overdue(entry, now):
        poll = entry["data"]["rankings"][0]
        print(f"next_sources: {key} kept: {(poll.get('occurrence') or {}).get('displayValue')} "
              f"dated {poll.get('date')}, stored {entry.get('at')}, answered {entry.get('answered')}")
        return entry["data"]
    age = now - dt.datetime.fromisoformat(entry["at"]) if entry.get("at") else None
    if have and age is not None and age < dt.timedelta(hours=2):
        return entry["data"]
    try:
        data = load()
    except Exception as exc:  # noqa: BLE001 -- a refused (quota) or failed read keeps the last poll
        # Said out loud (1211P): a silent failure here kept basketball on a
        # two-week-old poll with nothing in the deploy log to say why.
        print(f"next_sources: {key} read failed, keeping the stored poll: {type(exc).__name__}: {exc}")
        return entry.get("data") or {}
    if not ((data or {}).get("rankings") and data["rankings"][0].get("ranks")):
        print(f"next_sources: {key} read returned no poll, keeping the stored one")
        if have:
            # Only a read the provider answered counts as the day's retry: a
            # run without keys or with a refused quota (a push deploy) must not
            # use it up for the scheduled run that can actually read (1211P).
            store[key] = {**entry, "answered": now.isoformat()}
            path.write_text(json.dumps(store), encoding="utf-8", newline="\n")
    if (data or {}).get("rankings") and (data["rankings"][0].get("ranks")):
        store[key] = {"at": now.isoformat(), "data": data, "answered": now.isoformat()}
        path.write_text(json.dumps(store), encoding="utf-8", newline="\n")
        return data
    return entry.get("data") or data
