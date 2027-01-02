"""Extract every locked college forecast with its final and the closing line.

Read-only against the engine DB. Writes rows_<sport>.json next to this file.
"""
import json, sqlite3, sys, statistics
from datetime import date, datetime, timedelta
from pathlib import Path

ENGINE = Path.home() / "Desktop" / "MatchdayEngine"
sys.path.insert(0, str(ENGINE))
from matchday_engine.scorecard import _names_agree  # noqa: E402

OUT = Path(__file__).parent
c = sqlite3.connect("file:C:/MatchdayEngineData/matchday_engine.sqlite3?mode=ro", uri=True)
c.row_factory = sqlite3.Row

PROJECTIONS = {"teamrankings", "numberfire", "accuscore"}  # services, not books


def lines(sport):
    """LegacyFeed event id -> (home margin by the market, total), median over real books."""
    if sport == "ncaaf":
        tabs = ["hoops_market_lines_cfbd"]
        games = {r["game_id"]: dict(r) for r in c.execute(
            "SELECT game_id, played_on, home_name, away_name, home_score, away_score, neutral, league "
            "FROM hoops_games_cfbd WHERE season=2026")}
    else:
        tabs = ["hoops_market_lines_cbbd", "hoops_market_lines"]
        games = {r["game_id"]: dict(r) for r in c.execute(
            "SELECT game_id, played_on, home_name, away_name, home_score, away_score, neutral, league "
            "FROM hoops_games WHERE season=2027")}
    by = {}
    for t in tabs:
        for r in c.execute(f"SELECT game_id, book, home_spread, total FROM {t}"):
            if r["book"] in PROJECTIONS or r["game_id"] not in games:
                continue
            d = by.setdefault(r["game_id"], {"s": [], "t": []})
            if r["home_spread"] is not None:
                d["s"].append(-float(r["home_spread"]))
            if r["total"] is not None and r["total"] > 20:
                d["t"].append(float(r["total"]))
    for gid, g in games.items():
        d = by.get(gid, {"s": [], "t": []})
        g["mkt_margin"] = statistics.median(d["s"]) if d["s"] else None
        g["mkt_total"] = statistics.median(d["t"]) if d["t"] else None
    return games


def run(sport):
    games = lines(sport)
    byday = {}
    for g in games.values():
        byday.setdefault(g["played_on"], []).append(g)
    res = {(r["provider"], r["provider_event_id"]): r for r in c.execute(
        "SELECT provider, provider_event_id, home_score, away_score FROM scorecard_results "
        "WHERE home_score IS NOT NULL")}
    seen, rows = {}, []
    for L in c.execute("SELECT * FROM scorecard_locks WHERE sport=? ORDER BY locked_at", (sport,)):
        key = (L["provider"], L["provider_event_id"])
        if key in seen or key not in res:
            continue
        seen[key] = 1
        p = json.loads(L["payload_json"])
        f = p.get("forecast") or {}
        if f.get("predicted_margin") is None or f.get("predicted_total") is None:
            continue
        r = res[key]
        home, away = L["home_name"], L["away_name"]
        mkt_home_p = L["market_probability"] if L["selection"] == home else (
            None if L["market_probability"] is None else 1 - L["market_probability"])
        # Match to the LegacyFeed-keyed schedule within a day either side.
        day = datetime.fromisoformat(L["starts_at"].replace("Z", "+00:00"))
        match, swapped = None, False
        for dd in (-1, 0, 1):
            for g in byday.get(str((day + timedelta(days=dd)).date()), []):
                if _names_agree(g["home_name"], home) and _names_agree(g["away_name"], away):
                    match = g
                elif _names_agree(g["home_name"], away) and _names_agree(g["away_name"], home):
                    match, swapped = g, True
                if match:
                    break
            if match:
                break
        mm = mt = None
        if match:
            mm = match["mkt_margin"]
            mm = None if mm is None else (-mm if swapped else mm)
            mt = match["mkt_total"]
        gen = datetime.fromisoformat(L["forecast_generated_at"].replace("Z", "+00:00"))
        rows.append({
            "event": L["provider_event_id"], "legacyfeed": match["game_id"] if match else None,
            "starts_at": L["starts_at"], "date": str(day.date()),
            "home": home, "away": away,
            "neutral": bool(match and match["neutral"]), "league": match["league"] if match else None,
            "pred_margin": float(f["predicted_margin"]), "pred_total": float(f["predicted_total"]),
            "pred_total_raw": f.get("predicted_total_raw"),
            "model_home_p": f.get("model_only_home_probability"),
            "published_home_p": f.get("published_home_probability"),
            "lock_mkt_home_p": mkt_home_p,
            "home_score": r["home_score"], "away_score": r["away_score"],
            "mkt_margin": mm, "mkt_total": mt,
            "forecast_age_h": round((datetime.fromisoformat(L["lock_deadline"].replace("Z", "+00:00")) - gen).total_seconds() / 3600, 2),
            "model_version": L["model_version"], "model_name": L["model_name"],
            "settings": f.get("model_settings"),
        })
    # One row per real game: the same game under two feed ids is one game.
    out, keys = [], set()
    for r in rows:
        k = r["legacyfeed"] or (r["date"], tuple(sorted((r["home"], r["away"]))))
        if k in keys:
            continue
        keys.add(k)
        out.append(r)
    (OUT / f"rows_{sport}.json").write_text(json.dumps(out, indent=0))
    n = len(out)
    print(sport, "locked+graded events", len(rows), "unique games", n,
          "matched", sum(1 for r in out if r["legacyfeed"]), "with market margin", sum(1 for r in out if r["mkt_margin"] is not None),
          "with market total", sum(1 for r in out if r["mkt_total"] is not None))


for s in ("ncaaf", "ncaam"):
    run(s)
