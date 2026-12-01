"""The road axis exactly as the browser can compute it: final scores, listed
home/away (no neutral flag), and Matchday's Selection Sunday ratings."""
import json, statistics as st
from collections import defaultdict
X = json.load(open("extract.json"))
HOME_EDGE = 1.75  # engine default, points per 100 per side

def road_listed(D, season, min_games=5, include_home_neutral=False):
    v = D[season]; T = v["teams"]; ss = v["selection_sunday"]
    mt = st.mean(t["adj_t"] for t in T.values())
    out = defaultdict(list)
    for g in X["games"]:
        if g["season"] != int(season) or g["played_on"] >= ss or g["status"] != "post" or g["home_score"] is None:
            continue
        h, a = str(g["home_id"]), str(g["away_id"])
        if h not in T or a not in T: continue
        poss = T[h]["adj_t"] + T[a]["adj_t"] - mt
        m = 100 * (g["home_score"] - g["away_score"]) / poss
        # away team's game score: its margin, minus what the ratings expected
        exp_away = T[a]["adj_em"] - T[h]["adj_em"] - 2 * HOME_EDGE
        out[a].append(-m - exp_away + T[a]["adj_em"])
    return {tid: (st.mean(x) if len(x) >= min_games else None) for tid, x in out.items()}
