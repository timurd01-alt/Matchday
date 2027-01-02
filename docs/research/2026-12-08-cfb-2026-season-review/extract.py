"""One row per graded 2026 college football scorecard pick, with everything the
season review tests.

The record itself is the public one: `engine_picks.json` on origin/main,
`scorecard.sports.ncaaf.recent` (run from the repo root of an origin/main
checkout). Every other column is joined to it from the engine database, opened
read-only:

- `scorecard_locks`  the locked forecast: model-only probability, predicted
                     margin, the quarterback and tier terms that were applied.
- `hoops_games_cfbd` neutral site, conference game, team ids, full schedule.
- `hoops_market_lines_cfbd`  closing spread and moneyline (DraftKings, Bovada).
- `event_context`    kickoff temperature, wind and city (newest pregame read).
- `hoops_venues`     city coordinates (Open-Meteo geocoding) for travel.
- `team_conferences`, `poll_rankings` (our own Top 25), and the CFBD talent and
  returning-production snapshots.

Writes rows.json to OUT (default C:/MatchdayEngineData/research/2026-12-08-cfb-season-review),
outside the public repository: the rows carry market prices.
"""
import json
import math
import os
import sqlite3
import statistics
import sys
from datetime import datetime, timedelta, date
from pathlib import Path

ENGINE = Path.home() / "Desktop" / "MatchdayEngine"
sys.path.insert(0, str(ENGINE))
from matchday_engine.scorecard import _names_agree  # noqa: E402
from matchday_engine.ncaaf_preseason import _matcher  # noqa: E402

OUT = Path(os.environ.get("OUT", r"C:/MatchdayEngineData/research/2026-12-08-cfb-season-review"))
OUT.mkdir(parents=True, exist_ok=True)
c = sqlite3.connect("file:C:/MatchdayEngineData/matchday_engine.sqlite3?mode=ro", uri=True)
c.row_factory = sqlite3.Row

pub = json.load(open("engine_picks.json", encoding="utf-8"))
recent = [r for r in pub["scorecard"]["sports"]["ncaaf"]["recent"] if r.get("result") in ("win", "loss")]
results = {str(r["event_id"]): r for r in pub["results"] if r.get("sport") == "ncaaf"}


def ts(s):
    return datetime.fromisoformat(str(s).replace("Z", "+00:00"))


def week_of(d):
    """Week 1 = Tue 2026-08-25 .. Mon 2026-08-31; week 0 before it."""
    return max(0, (d - date(2026, 8, 25)).days // 7 + 1)


# ---- locks: (starts_at minute, selection) -> forecast payload ------------------
locks = {}
for L in c.execute("SELECT * FROM scorecard_locks WHERE sport='ncaaf'"):
    key = (ts(L["starts_at"]).strftime("%Y-%m-%dT%H:%M"), L["selection"])
    p = json.loads(L["payload_json"])
    f = p.get("forecast") or {}
    if f.get("predicted_margin") is None:
        continue
    locks.setdefault(key, (dict(L), f, p))

# ---- schedule and closing lines --------------------------------------------
games = [dict(r) for r in c.execute(
    "SELECT game_id, league, played_on, starts_at, home_id, home_name, away_id, away_name, "
    "home_score, away_score, neutral, conference_game, postseason, venue_name "
    "FROM hoops_games_cfbd WHERE league IN ('ncaaf','ncaaf-fcs') AND season=2026")]
byday = {}
for g in games:
    if g["league"] == "ncaaf":
        byday.setdefault(g["played_on"], []).append(g)
sched = {}
for g in games:
    if g["home_score"] is None:
        continue
    for side in ("home", "away"):
        sched.setdefault(g[f"{side}_id"], []).append(g)
for v in sched.values():
    v.sort(key=lambda g: g["starts_at"] or g["played_on"])


def devig(hml, aml):
    def imp(ml):
        return 100 / (ml + 100) if ml > 0 else -ml / (-ml + 100)
    if hml is None or aml is None:
        return None
    a, b = imp(hml), imp(aml)
    return a / (a + b)


close = {}
for r in c.execute("SELECT game_id, book, home_spread, home_moneyline, away_moneyline FROM hoops_market_lines_cfbd"):
    d = close.setdefault(r["game_id"], {"s": [], "p": []})
    if r["home_spread"] is not None:
        d["s"].append(-float(r["home_spread"]))
    p = devig(r["home_moneyline"], r["away_moneyline"])
    if p is not None:
        d["p"].append(p)

# ---- context: newest pregame read per LegacyFeed event ----------------------------
ctx = {}
for r in c.execute("SELECT provider_event_id, observed_at, city, state, indoor, temperature_f, wind_mph, condition "
                   "FROM event_context WHERE provider='legacyfeed' ORDER BY observed_at"):
    ctx.setdefault(r["provider_event_id"], []).append(dict(r))
geo = {r["place_key"]: (r["latitude"], r["longitude"], r["elevation_m"])
       for r in c.execute("SELECT * FROM hoops_venues WHERE latitude IS NOT NULL")}


def place(city, state):
    if not city or not state:
        return None
    return geo.get(f"{city.lower()}|{state.lower()}")


# Home town of each team: the city of most of its non-neutral home games.
home_town = {}
for tid, gs in sched.items():
    towns = []
    for g in gs:
        if g["home_id"] == tid and not g["neutral"]:
            rows = ctx.get(g["game_id"]) or []
            if rows and place(rows[-1]["city"], rows[-1]["state"]):
                towns.append((rows[-1]["city"], rows[-1]["state"]))
    if towns:
        home_town[tid] = max(set(towns), key=towns.count)


def miles(a, b):
    if not a or not b:
        return None
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 3958.8 * 2 * math.asin(math.sqrt(h))


# ---- team tables -------------------------------------------------------------
conf = {r["team_name"]: r["conference"] for r in c.execute(
    "SELECT team_name, conference FROM team_conferences WHERE league='ncaaf' AND season=2026")}
def conf_name(team):
    """The conference table's spelling of a feed name (odds feeds say "Auburn",
    "San Jose State"; the table says "Auburn Tigers", "San José State Spartans")."""
    if team in conf:
        return team
    hit = [n for n in conf if _names_agree(n, team, strict=True)]
    if len(hit) == 1:
        return hit[0]
    from matchday_engine.teams import fold
    f = fold(team)
    hit = [n for n in conf if fold(n) == f or fold(n).startswith(f + " ")]
    return hit[0] if len(hit) == 1 else None


P4 = {"Southeastern Conference", "Big Ten Conference", "Big 12 Conference", "Atlantic Coast Conference"}
polls = {}
for r in c.execute("SELECT published_on, team_name, rank FROM poll_rankings WHERE sport='ncaaf' AND season=2026"):
    polls.setdefault(r["published_on"], {})[r["team_name"]] = r["rank"]
editions = sorted(polls)


def rank_before(team, day):
    ed = [e for e in editions if e < day]
    return polls[ed[-1]].get(team) if ed else None


def snap(key):
    row = c.execute("SELECT payload_json FROM raw_snapshots WHERE endpoint_key=? AND length(payload_json)>10 "
                    "ORDER BY fetched_at DESC LIMIT 1", (key,)).fetchone()
    return json.loads(row[0]) if row else []


talent = {r["team"]: float(r["talent"]) for r in snap("talent:2026") if r.get("talent") is not None}
returning = {r["team"]: float(r["percentPPA"]) for r in snap("returning:production:2026") if r.get("percentPPA") is not None}
m_tal, m_ret = _matcher(list(talent)), _matcher(list(returning))

# ---- build rows -------------------------------------------------------------
rows, missing = [], 0
for pick in recent:
    key = (ts(pick["starts_at"]).strftime("%Y-%m-%dT%H:%M"), pick["selection"])
    hit = locks.get(key)
    if not hit:
        missing += 1
        continue
    L, f, p = hit
    home, away = L["home_name"], L["away_name"]
    pick_home = pick["selection"] == home
    start = ts(pick["starts_at"])
    # schedule match
    match, swapped = None, False
    for dd in (0, -1, 1):
        for g in byday.get(str((start + timedelta(days=dd)).date()), []):
            if _names_agree(g["home_name"], home) and _names_agree(g["away_name"], away):
                match = g
            elif _names_agree(g["home_name"], away) and _names_agree(g["away_name"], home):
                match, swapped = g, True
            if match:
                break
        if match:
            break
    s = settings = f.get("model_settings") or {}
    qb = s.get("qb_adjustment") or {}
    row = {
        "date": str(start.date()), "week": week_of(start.date()), "starts_at": pick["starts_at"],
        "home": home, "away": away, "selection": pick["selection"], "pick_home": pick_home,
        "y_pick": 1 if pick["result"] == "win" else 0,
        "pub_pick_p": pick["probability_pct"] / 100,
        "lock_mkt_pick_p": None if pick.get("market_probability_pct") is None else pick["market_probability_pct"] / 100,
        # Locks before October stored only the margin; the model-only
        # probability is that margin read through sigma 17, as it is today.
        "model_home_p": f.get("model_only_home_probability"),
        "model_home_p_from_margin": 0.5 * (1 + math.erf(float(f["predicted_margin"]) / 17 / math.sqrt(2))),
        "published_home_p": f.get("published_home_probability"),
        "blend_mkt_home_p": f.get("market_home_probability"),
        "pred_margin": f.get("predicted_margin"),
        "forecast_age_min": p.get("forecast_age_minutes"),
        "tier_adj": s.get("tier_adjustment"), "tier_basis": s.get("tier_basis"),
        "qb_adj": qb.get("adjustment"), "home_qbr": qb.get("home_qbr"), "away_qbr": qb.get("away_qbr"),
        "home_qb_change": qb.get("home_qb_change"), "away_qb_change": qb.get("away_qb_change"),
        "model_version": L["model_version"],
    }
    sc = [float(x) for x in str(pick.get("score", "")).replace("\u2013", "-").split("-") if x.strip()]
    if match:
        hs, as_ = match["home_score"], match["away_score"]
        if swapped:
            hs, as_ = as_, hs
        row.update({"legacyfeed": match["game_id"], "neutral": bool(match["neutral"]),
                    "conference_game": bool(match["conference_game"]),
                    "home_score": hs, "away_score": as_})
        cl = close.get(match["game_id"]) or {}
        cm = statistics.median(cl["s"]) if cl.get("s") else None
        cp = statistics.median(cl["p"]) if cl.get("p") else None
        if swapped:
            cm = None if cm is None else -cm
            cp = None if cp is None else 1 - cp
        row["close_mkt_margin"], row["close_mkt_home_p"] = cm, cp
        # context
        cx = [x for x in ctx.get(match["game_id"], []) if x["observed_at"] < pick["starts_at"]] or ctx.get(match["game_id"], [])
        if cx:
            x = cx[-1]
            row.update({"indoor": x["indoor"], "temp_f": x["temperature_f"], "wind_mph": x["wind_mph"],
                        "condition": x["condition"]})
            venue = place(x["city"], x["state"])
            ids = (match["away_id"], match["home_id"]) if swapped else (match["home_id"], match["away_id"])
            row["venue_elev_m"] = venue[2] if venue else None
            for side, tid in zip(("home", "away"), ids):
                ht = home_town.get(tid)
                row[f"{side}_travel_mi"] = miles(place(*ht) if ht else None, venue)
        # rest, previous and next opponent
        ids = (match["away_id"], match["home_id"]) if swapped else (match["home_id"], match["away_id"])
        for side, tid in zip(("home", "away"), ids):
            gs = sched.get(tid, [])
            idx = next((i for i, g in enumerate(gs) if g["game_id"] == match["game_id"]), None)
            if idx is None:
                continue
            prev = gs[idx - 1] if idx > 0 else None
            nxt = gs[idx + 1] if idx + 1 < len(gs) else None
            row[f"{side}_rest_days"] = (date.fromisoformat(match["played_on"]) - date.fromisoformat(prev["played_on"])).days if prev else None
            row[f"{side}_games_before"] = idx
            row[f"{side}_is_last_regular"] = nxt is None or bool(nxt.get("postseason"))
            if prev:
                won = (prev["home_score"] > prev["away_score"]) == (prev["home_id"] == tid)
                opp = prev["away_name"] if prev["home_id"] == tid else prev["home_name"]
                row[f"{side}_prev_won"] = won
                row[f"{side}_prev_opp_rank"] = rank_before(opp, prev["played_on"])
            if nxt:
                opp = nxt["away_name"] if nxt["home_id"] == tid else nxt["home_name"]
                row[f"{side}_next_opp_rank"] = rank_before(opp, match["played_on"])
    elif len(sc) == 2:
        missing += 0
    for side, team in (("home", home), ("away", away)):
        cname = conf_name(team)
        row[f"{side}_conf"] = conf.get(cname)
        row[f"{side}_p4"] = conf.get(cname) in P4 or team.startswith("Notre Dame")
        row[f"{side}_rank"] = rank_before(cname or team, row["date"])
        t = m_tal(team)
        row[f"{side}_talent"] = talent.get(t) if t else None
        t = m_ret(team)
        row[f"{side}_returning_ppa"] = returning.get(t) if t else None
    res = results.get(row.get("legacyfeed") or "")
    if res and res.get("play_metrics"):
        pm = res["play_metrics"]
        flip = res["home"] != row.get("home") and _names_agree(res["home"], row.get("away"))
        h, a = (pm["away"], pm["home"]) if flip else (pm["home"], pm["away"])
        row["home_epa_pp"], row["away_epa_pp"] = h.get("epa_per_play"), a.get("epa_per_play")
        row["home_sr"], row["away_sr"] = h.get("success_rate"), a.get("success_rate")
    rows.append(row)

(OUT / "rows.json").write_text(json.dumps(rows, indent=0))
print("public graded", len(recent), "rows", len(rows), "no lock", missing,
      "schedule-matched", sum(1 for r in rows if r.get("legacyfeed")),
      "closing line", sum(1 for r in rows if r.get("close_mkt_home_p") is not None),
      "lock market", sum(1 for r in rows if r.get("lock_mkt_pick_p") is not None),
      "weather", sum(1 for r in rows if r.get("temp_f") is not None),
      "wind", sum(1 for r in rows if r.get("wind_mph") is not None),
      "travel", sum(1 for r in rows if r.get("away_travel_mi") is not None),
      "talent", sum(1 for r in rows if r.get("home_talent") and r.get("away_talent")),
      "epa", sum(1 for r in rows if r.get("home_epa_pp") is not None))
