"""next_sources.py -- the post-LegacyFeed sources, behind MATCHDAY_SOURCES=next.

From 2026-12-02 the owner's rule is that data comes from CollegeFootballData /
CollegeBasketballData, with other sources only where those two have nothing.
Every module here produces exactly what its LegacyFeed counterpart produced, in the
same shape, so the site's own parsers and renderers stay untouched:

- `scoreboard(url)` answers the LegacyFeed scoreboard URLs `score_fallback` and
  `schedule_fallback` ask for, from LegacyBoard's scoreboard through the free
  hosted legacy-board service, in LegacyFeed's response shape.
- `rankings(sport)` / `cfp_rankings()` build LegacyFeed's rankings payload from
  CFBD/CBBD `/rankings`, with team names from their team lists, previous rank
  from the poll's prior week, and records from Matchday's own game archive as
  of the poll date.
- `news_feeds(comp)` lists LegacyBoard's RSS feeds in place of LegacyFeed's.

Nothing here runs unless MATCHDAY_SOURCES=next. The default stays LegacyFeed until
the parity check shows every tab is a one-to-one copy; then the switch makes
this the only path and the LegacyFeed code is deleted.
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
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
NCAA_API = "https://legacy-board"
USER_AGENT = "MatchdayTerminalBot/1.0 (https://matchdayterminal.com) python-urllib"
NEWS = {
    "NCAAF": [("LegacyBoard College Football", "https://www.legacyboard/news/football/fbs/rss.xml")],
    "NCAAM": [("LegacyBoard Men's Basketball", "https://www.legacyboard/news/basketball-men/d1/rss.xml")],
}
SCORE_LABEL = "LegacyBoard scoreboard via legacy-board (final score only)"
SCHEDULE_LABEL = "LegacyBoard scoreboard via legacy-board (schedule facts only)"
ABBREVIATIONS = {"St.": "State", "Ill.": "Illinois", "Ky.": "Kentucky", "Mich.": "Michigan", "Fla.": "Florida",
                 "Ga.": "Georgia", "Ariz.": "Arizona", "Ala.": "Alabama", "Tenn.": "Tennessee",
                 "Miss.": "Mississippi", "Colo.": "Colorado", "So.": "Southern", "Caro.": "Carolina",
                 "Mo.": "Missouri", "Ark.": "Arkansas", "La.": "Louisiana", "Tex.": "Texas",
                 "Wash.": "Washington", "Ind.": "Indiana", "Conn.": "Connecticut", "Va.": "Virginia",
                 "N.C.": "North Carolina"}

# LegacyBoard short names that are not Matchday's name for the school and that the
# abbreviation table cannot reach (a parenthetical, an acronym). Exact names
# only, each read off the 2026-12-05 boards: "Miami (FL)" left the Miami v Wake
# Forest final unsettled and failed the freshness alarm. "Miami (OH)" is
# deliberately absent -- it is Matchday's name too.
OUR_NAMES = {"Miami (FL)": "Miami", "St. John's (NY)": "St. John's", "Saint Mary's (CA)": "Saint Mary's",
             "St. Thomas (MN)": "St. Thomas-Minnesota", "Queens (NC)": "Queens University",
             "Southern California": "USC", "FIU": "Florida International", "UTRGV": "UT Rio Grande Valley",
             "UIW": "Incarnate Word", "Penn": "Pennsylvania", "UMES": "Maryland Eastern Shore",
             "ETSU": "East Tennessee State", "NIU": "Northern Illinois", "FGCU": "Florida Gulf Coast",
             "IU Indy": "IU Indianapolis"}


def enabled() -> bool:
    return os.environ.get("MATCHDAY_SOURCES", "").strip().lower() == "next"


def expand(name: str) -> str:
    name = str(name or "")
    for short, full in ABBREVIATIONS.items():
        name = name.replace(short, full)
    return re.sub(r"\s+", " ", name).strip()


# -- scoreboard: legacy-board in LegacyFeed's shape ---------------------------------------------

def _ncaa_get(path: str) -> dict:
    request = urllib.request.Request(NCAA_API + path, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def _legacyfeed_event(game: dict) -> dict:
    state = {"final": "post", "live": "in"}.get(str(game.get("gameState") or "").lower(), "pre")
    start = int(game.get("startTimeEpoch") or 0)
    when = dt.datetime.fromtimestamp(start, dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ") if start else None

    def side(key: str, home_away: str) -> dict:
        team = game.get(key) or {}
        names = team.get("names") or {}
        full = expand(names.get("full") or names.get("short"))
        short = names.get("short")
        return {"homeAway": home_away, "score": str(team.get("score") or "") or None,
                "team": {"location": OUR_NAMES.get(short) or expand(short), "displayName": full,
                         "shortDisplayName": expand(names.get("short"))}}

    return {"id": f"ncaa-{game.get('gameID')}", "date": when,
            "competitions": [{"date": when, "timeValid": str(game.get("startTime") or "").upper() not in {"TBA", "TBD", ""},
                              "status": {"type": {"state": state, "completed": state == "post"}},
                              "competitors": [side("home", "home"), side("away", "away")],
                              "notes": [], "venue": {}}]}


def scoreboard(url: str, fetch=_ncaa_get) -> dict:
    """An LegacyFeed scoreboard URL answered from LegacyBoard's scoreboard."""
    query = urllib.parse.parse_qs(urllib.parse.urlparse(url).query)
    day = (query.get("dates") or [""])[0]
    if "basketball" in url:
        path = f"/scoreboard/basketball-men/d1/{day[:4]}/{day[4:6]}/{day[6:8]}" if len(day) == 8 \
            else "/scoreboard/basketball-men/d1"
    else:
        # LegacyBoard's football board is by week; its current week covers the
        # fallback's useful window (the games of the last few days).
        path = "/scoreboard/football/fbs"
    data = fetch(path)
    events = [_legacyfeed_event(item["game"]) for item in data.get("games") or [] if item.get("game")]
    if len(day) == 8:
        events = [e for e in events if (e["date"] or "")[:10].replace("-", "") == day
                  or _eastern(e["date"]) == day]
    return {"events": events}


def _eastern(when: str | None) -> str:
    if not when:
        return ""
    moment = dt.datetime.fromisoformat(when.replace("Z", "+00:00")) - dt.timedelta(hours=5)
    return moment.strftime("%Y%m%d")


# -- rankings: CFBD / CBBD in LegacyFeed's shape -----------------------------------------------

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


def _legacyfeed_poll(kind: str, ranks: list[dict], previous: dict, names: dict, records: dict, *,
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
    """The AP poll in LegacyFeed's rankings shape (what ap_poll.extract_poll reads)."""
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
        return _legacyfeed_poll("ap", current, prior, names, records,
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
    return _legacyfeed_poll("ap", current["ranks"], {r["school"]: r["rank"] for r in prior["ranks"]}, names, records,
                      season={"year": season}, occurrence=None, date=None)


def cfp_rankings(today: dt.date | None = None, get=None) -> dict:
    """The CFP committee ranking in LegacyFeed's shape (what cfp_poll reads)."""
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
    payload = _legacyfeed_poll("cfp", poll["ranks"], previous, names, records, season={"year": season},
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


def news_feeds(comp: str) -> list[tuple[str, str]]:
    return NEWS.get(comp, [])


# -- call cadence ------------------------------------------------------------------------
# LegacyFeed's rankings were free to ask for every hour. CFBD and CBBD share one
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
