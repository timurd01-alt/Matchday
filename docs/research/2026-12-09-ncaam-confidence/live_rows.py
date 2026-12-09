"""Build one row per graded 2026-27 NCAAM scorecard card: implied projected margin,
actual margin, lock-time market home probability, games each team had played."""
import json, csv, re, sys, collections
from statistics import NormalDist
N = NormalDist(); SIGMA = 11.5
picks, archive, out = sys.argv[1], sys.argv[2], sys.argv[3]
sc = json.load(open(picks, encoding="utf-8"))["scorecard"]["sports"]["ncaam"]["recent"]
games = list(csv.DictReader(open(archive, encoding="utf-8")))
games.sort(key=lambda g: g["date_utc"])
def norm(s): return re.sub(r"[^a-z0-9 ]", "", s.lower().replace("state", "st")).strip()
arch_names = {norm(g[k]) for g in games for k in ("home_name", "away_name")}
def to_arch(full):
    n = norm(full); words = n.split()
    for k in range(len(words), 0, -1):
        cand = " ".join(words[:k])
        if cand in arch_names: return cand
    return None
played = collections.defaultdict(list)          # team -> sorted dates
for g in games:
    if g["status"] != "FINISHED": continue
    for k in ("home_name", "away_name"): played[norm(g[k])].append(g["date_utc"])
def gp(team, when):
    return sum(1 for t in played.get(team, []) if t < when) if team else None
rows = []
for x in sc:
    if x["result"] not in ("win", "loss") or not x.get("score"): continue
    away, home = [s.strip() for s in x["event_name"].split(" at ", 1)]
    nums = re.findall(r"\d+", x["score"])
    if len(nums) != 2: continue
    hs, as_ = int(nums[0]), int(nums[1])
    sel_home = x["selection"].strip() == home
    p = x["probability_pct"] / 100; ph = p if sel_home else 1 - p
    mk = x.get("market_probability_pct"); mh = None if mk is None else (mk/100 if sel_home else 1 - mk/100)
    # orientation check: result must agree with the score read home-first
    won_home = hs > as_
    if (x["result"] == "win") != (won_home == sel_home): continue
    phc = min(max(ph, 0.0005), 0.9995)
    rows.append({"date": x["starts_at"][:10], "starts_at": x["starts_at"], "home": home, "away": away,
                 "p_home": ph, "m": SIGMA * N.inv_cdf(phc), "exact_m": 0.005 < ph < 0.995,
                 "actual": hs - as_, "home_won": int(won_home), "mkt_home": mh, "pick_home": int(sel_home),
                 "home_gp": gp(to_arch(home), x["starts_at"]), "away_gp": gp(to_arch(away), x["starts_at"])})
json.dump(rows, open(out, "w"), indent=0)
print(len(rows), "rows;", sum(r["home_gp"] is None or r["away_gp"] is None for r in rows), "without games-played match")
