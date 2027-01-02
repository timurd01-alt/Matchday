"""Refresh confirmed finals and the next eight days of games through CFBD and CBBD.

The same `/games` read adds the provider's upcoming games (add_upcoming), and re-identifies any fixture an earlier edition listed
from an unlicensed source (licensed_sources.relink) and saves CFBD's postseason
rows privately for the bowl slate (bowl_slate.py). Nothing is fetched from any
other provider."""
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path

from provider_adapters import CollegeBasketballDataAdapter, CollegeFootballDataAdapter, ensure_quota, normalized_score
import licensed_sources
import provider_quota

UTC = timezone.utc


def start(game):
    try:
        return datetime.fromisoformat(game["kickoff"].replace("Z", "+00:00")).astimezone(UTC)
    except (KeyError, AttributeError, ValueError):
        return None


def pending(game, now):
    t = start(game)
    return (game.get("status") in ("UPCOMING", "LIVE") and t is not None
            and now - timedelta(days=10) <= t <= now - timedelta(hours=2))


def merge_finals(games, rows, sport, now):
    prefix = "cfbd" if sport == "ncaaf" else "cbbd"
    by_id = {f"{prefix}-{r['id']}": r for r in rows if isinstance(r, dict) and r.get("id")}
    count = 0
    for game in games:
        if not pending(game, now):
            continue
        row = by_id.get(game.get("id"))
        if not row:
            continue
        final = row.get("completed") is True if sport == "ncaaf" else str(row.get("status")).lower() == "final"
        if not final:
            continue
        # An exact fixture ID plus both team names prevents a recycled or
        # corrected ID from silently attaching another game's score.
        if any(not row.get(side + "Team") or row[side + "Team"] !=
               (game.get(side) or {}).get("name") for side in ("home", "away")):
            continue
        h, a = row.get("homePoints"), row.get("awayPoints")
        if any(type(v) is not int or v < 0 for v in (h, a)) or h == a:
            continue
        game.update(status="FINISHED", score=normalized_score(h, a, True))
        count += 1
    return count


POSTSEASON = Path("cfbd_postseason.json")


def postseason_due(now, path=POSTSEASON):
    """Bowl season (December-January) needs CFBD's postseason rows once a day."""
    if now.month not in (12, 1):
        return False
    try:
        saved = json.loads(path.read_text(encoding="utf-8"))
        read = datetime.fromisoformat(saved["read_at"])
    except (OSError, ValueError, KeyError, TypeError):
        return True
    return now - read > timedelta(hours=20)


AHEAD = timedelta(days=8)
FURTHEST = timedelta(days=15)
PICKS = Path("engine_picks.json")


def last_pick(sport, path=None):
    """Kickoff of the furthest published pick for a sport, None without one."""
    try:
        picks = json.loads((path or PICKS).read_text(encoding="utf-8"))["picks"]
    except (OSError, ValueError, KeyError, TypeError):
        return None
    times = [start(p) for p in picks if isinstance(p, dict) and p.get("sport") == sport]
    return max((t for t in times if t is not None), default=None)


def horizon(sport, now):
    """Last kickoff the published schedule lists.

    The schedule reaches as far as the published picks (at most 15 days), and
    never less than the usual window below."""
    usual, last = _usual_horizon(sport, now), last_pick(sport)
    return usual if last is None else max(usual, min(last, now + FURTHEST))


def _usual_horizon(sport, now):
    """Basketball picks are normally made once a week for the Monday-Sunday
    slate, so the schedule stops at the end of that week (Monday 08:00 UTC,
    after the last Pacific tip-off on Sunday): a later game would show with no
    prediction until the next Monday run. Football's picks cover the bowls."""
    if sport != "ncaam":
        return now + AHEAD
    end = now.replace(hour=8, minute=0, second=0, microsecond=0) + timedelta(days=(7 - now.weekday()) % 7)
    if end <= now:
        end += timedelta(days=7)
    return min(end, now + AHEAD)


def trim_to_horizon(data, sport, now):
    """Drop upcoming games past the horizon; they return with their picks."""
    end = horizon(sport, now)
    before = len(data["matches"])
    data["matches"] = [m for m in data["matches"]
                       if not (m.get("status") == "UPCOMING" and start(m) and start(m) > end)]
    return before - len(data["matches"])


def schedule_short(data, now, sport="ncaam"):
    """The published schedule ends more than a day before its horizon."""
    times = [start(m) for m in data["matches"] if m.get("status") == "UPCOMING"]
    times = [t for t in times if t is not None]
    end = horizon(sport, now)
    return end - now > timedelta(days=1) and (not times or max(times) < end - timedelta(days=1))


def _team(name, games):
    """The newest published block for this team (record, conference), else just the name."""
    for game in reversed(games):
        for side in ("home", "away"):
            block = game.get(side) or {}
            if block.get("name") == name:
                return {k: v for k, v in block.items() if k not in ("rest_days",)}
    return {"name": name}


def add_upcoming(data, rows, sport, now):
    """Add the provider's own upcoming games, as far ahead as the picks go.

    The same /games read that confirms finals lists them, so this costs no
    extra call. Ids and team names are the provider's, exactly as
    merge_finals later requires to settle each one."""
    prefix = "cfbd" if sport == "ncaaf" else "cbbd"
    source = "CollegeFootballData" if sport == "ncaaf" else "CollegeBasketballData"
    games = data["matches"]
    have = {g.get("id") for g in games}
    pairs = {(frozenset(((g.get("home") or {}).get("name"), (g.get("away") or {}).get("name"))), start(g))
             for g in games}
    added = 0
    for row in rows or []:
        if not isinstance(row, dict) or not row.get("id"):
            continue
        gid = f"{prefix}-{row['id']}"
        home, away = row.get("homeTeam"), row.get("awayTeam")
        try:
            kick = datetime.fromisoformat(str(row.get("startDate")).replace("Z", "+00:00")).astimezone(UTC)
        except ValueError:
            continue
        done = row.get("completed") is True if sport == "ncaaf" else str(row.get("status")).lower() == "final"
        if gid in have or not home or not away or done or not (now < kick <= horizon(sport, now)):
            continue
        if any(names == frozenset((home, away)) and t and abs(t - kick) < timedelta(hours=36)
               for names, t in pairs):
            continue
        games.append({
            "id": gid, "provider_id": row["id"],
            "stage": "Postseason" if row.get("seasonType") == "postseason" else "Regular",
            "venue": row.get("venue"), "neutral": bool(row.get("neutralSite")),
            "kickoff": kick.strftime("%Y-%m-%dT%H:%M:%SZ"), "status": "UPCOMING",
            "score": {"home": None, "away": None},
            "home": _team(home, games), "away": _team(away, games),
            "markets": {}, "lineups": None, "h2h": [], "injuries": {"home": [], "away": []},
            "data_source": source,
        })
        have.add(gid)
        added += 1
    if added:
        games.sort(key=lambda g: g.get("kickoff") or "")
    return added


def move_kickoffs(data, rows, sport, now):
    """Give a listed game the provider's new start time.

    Times came in with a game and never changed again: on 2027-01-02 the Rose Bowl
    still read Friday 7 PM after it had moved to Saturday 3 PM, so its pick looked
    locked and Pick 'Em closed a day early. Exact id and both names, as for finals."""
    prefix = "cfbd" if sport == "ncaaf" else "cbbd"
    by_id = {f"{prefix}-{r['id']}": r for r in rows or [] if isinstance(r, dict) and r.get("id")}
    moved = 0
    for game in data["matches"]:
        row, old = by_id.get(game.get("id")), start(game)
        if not row or not old or game.get("status") != "UPCOMING" or row.get("completed") is True:
            continue
        if str(row.get("status")).lower() == "final" or row.get("startTimeTBD") or row.get("startTimeTbd"):
            continue
        if any(not row.get(side + "Team") or row[side + "Team"] !=
               (game.get(side) or {}).get("name") for side in ("home", "away")):
            continue
        try:
            new = datetime.fromisoformat(str(row.get("startDate")).replace("Z", "+00:00")).astimezone(UTC)
        except ValueError:
            continue
        if new == old or new <= now:
            continue
        game["kickoff"] = new.strftime("%Y-%m-%dT%H:%M:%SZ")
        moved += 1
    if moved:
        data["matches"].sort(key=lambda g: g.get("kickoff") or "")
        print(f"{sport}: {moved} game(s) moved to a new start time")
    return moved


def add_bowl_finals(data, rows, now):
    """Add finished bowls the football file no longer lists.

    The full refresh rebuilds data_ncaaf.json from the regular-season schedule,
    so a bowl dropped out once it kicked off and its final had no game to land
    on: on 2026-12-21 eleven played bowls, four of them playoff games, sat under
    Awaiting Results while the CFP tab showed the winners."""
    games = data["matches"]
    have = {g.get("id") for g in games}
    added = 0
    for row in rows or []:
        if not isinstance(row, dict) or not row.get("id") or row.get("seasonType") != "postseason":
            continue
        gid, home, away = f"cfbd-{row['id']}", row.get("homeTeam"), row.get("awayTeam")
        h, a = row.get("homePoints"), row.get("awayPoints")
        if gid in have or not home or not away or row.get("completed") is not True:
            continue
        if any(row.get(k, "fbs") != "fbs" for k in ("homeClassification", "awayClassification")):
            continue
        if any(type(v) is not int or v < 0 for v in (h, a)) or h == a:
            continue
        try:
            kick = datetime.fromisoformat(str(row.get("startDate")).replace("Z", "+00:00")).astimezone(UTC)
        except ValueError:
            continue
        if kick > now:
            continue
        games.append({
            "id": gid, "provider_id": row["id"], "stage": "Postseason",
            "venue": row.get("venue"), "neutral": bool(row.get("neutralSite")),
            "kickoff": kick.strftime("%Y-%m-%dT%H:%M:%SZ"), "status": "FINISHED",
            "score": normalized_score(h, a, True),
            "home": _team(home, games), "away": _team(away, games),
            "markets": {}, "lineups": None, "h2h": [], "injuries": {"home": [], "away": []},
            "data_source": "CollegeFootballData",
        })
        have.add(gid)
        added += 1
    if added:
        games.sort(key=lambda g: g.get("kickoff") or "")
    return added


def saved_postseason(path=POSTSEASON):
    """The postseason rows already read today; no provider call."""
    try:
        return json.loads(path.read_text(encoding="utf-8"))["rows"]
    except (OSError, ValueError, KeyError, TypeError):
        return []


def refresh(sport, data, now):
    due = [m for m in data["matches"] if pending(m, now)]
    flagged = [m for m in data["matches"] if m.get("_unlicensed")]
    bowls = sport == "ncaaf" and postseason_due(now)
    if not due and not flagged and not bowls and not schedule_short(data, now, sport):
        return 0
    provider = "cfbd" if sport == "ncaaf" else "cbbd"
    key = os.getenv(provider.upper() + "_KEY")
    if not key:
        print(f"{sport}: no API key, keeping published results")
        return 0
    # These accounts share a monthly allowance. Respect both ledgers, even
    # when only one sport has a final due. Never bootstrap a missing balance.
    ledger = provider_quota._load_state()
    for name in ("cfbd", "cbbd"):
        if type(ledger.get(name, {}).get("remaining")) is not int:
            print(f"{sport}: missing quota receipt, keeping published results")
            return 0
        # Tier 1, as the /games read below is (provider_adapters.ENDPOINT_TIERS).
        # Untiered, this counted as background data and the day's allowance
        # refused final scores (2026-12-21). The reserve still applies.
        # It reads the real balance, free, when a new month has hidden it.
        ensure_quota(name, {"Authorization": f"Bearer {key}", "User-Agent": "Matchday/1.0"}, tier=1)
    if sport == "ncaam":
        adapter = CollegeBasketballDataAdapter(key, today=now.date())
        params = {"season": adapter.season,
                  "startDateRange": (now - timedelta(days=11)).strftime("%Y-%m-%dT00:00:00Z"),
                  "endDateRange": max(now + AHEAD, horizon(sport, now)).strftime("%Y-%m-%dT%H:%M:%SZ")}
    else:
        adapter = CollegeFootballDataAdapter(key, today=now.date())
        year = now.year - int(now.month < 3)
        params = {"year": year, "seasonType": "both", "classification": "fbs"}
    rows = adapter._get("/games", params)
    if not isinstance(rows, list):
        raise ValueError("Unexpected games response")
    source = "CollegeFootballData" if sport == "ncaaf" else "CollegeBasketballData"
    linked = licensed_sources.relink(flagged, rows, "cfbd" if sport == "ncaaf" else "cbbd", source)
    if linked:
        print(f"{sport}: {linked} fixture(s) re-identified from {source}")
    if sport == "ncaaf":
        POSTSEASON.write_text(json.dumps({"season": year, "read_at": now.isoformat(),
                                          "rows": [r for r in rows if r.get("seasonType") == "postseason"]}),
                              encoding="utf-8")
    due = [m for m in data["matches"] if pending(m, now)]
    added = add_upcoming(data, rows, sport, now)
    if added:
        print(f"{sport}: {added} upcoming game(s) added from {source}")
    return merge_finals(due, rows, sport, now) + linked + added + move_kickoffs(data, rows, sport, now)


def main():
    now = datetime.now(UTC)
    for sport in ("ncaaf", "ncaam"):
        path = Path(f"data_{sport}.json")
        data = json.loads(path.read_text(encoding="utf-8"))
        cleaned = licensed_sources.sanitize(data)
        print(f"{sport}: licensed-sources pass {cleaned}")
        try:
            changed = refresh(sport, data, now)
        except Exception as exc:
            print(f"::warning::{sport}: {type(exc).__name__}: {str(exc)[:200] if isinstance(exc, provider_quota.QuotaExceededError) else ""}, keeping existing results")
            changed = 0
        print(f"{sport}: {changed} confirmed finals added")
        if sport == "ncaaf":
            rows = saved_postseason()
            settled = merge_finals(data["matches"], rows, sport, now) + add_bowl_finals(data, rows, now)
            if settled:
                print(f"{sport}: {settled} bowl final(s) added from the saved postseason rows")
            changed += settled + move_kickoffs(data, rows, sport, now)
        trimmed = trim_to_horizon(data, sport, now)
        if trimmed:
            print(f"{sport}: {trimmed} game(s) past this week's slate held back until their picks")
        dropped = licensed_sources.drop_unlicensed(data)
        if dropped:
            print(f"{sport}: {dropped} fixture(s) no licensed provider lists were removed")
        if changed:
            data["results_updated"] = now.isoformat()
        licensed_sources.assert_clean(data, f"data_{sport}.json")
        path.write_text(json.dumps(data), encoding="utf-8")


if __name__ == "__main__":
    main()
