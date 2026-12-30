import csv, math, sys
from collections import defaultdict

# 1. Read final scores: one row per game, home team listed first.
games = []
with open(sys.argv[1], encoding="utf-8") as f:
    for g in csv.DictReader(f):
        if g["home_score"] and g["away_score"]:
            margin = int(g["home_score"]) - int(g["away_score"])
            games.append((g["home_name"], g["away_name"], margin))

# 2. Keep teams with a real schedule (drops one-off lower-division visitors).
played = defaultdict(int)
for h, a, _ in games:
    played[h] += 1; played[a] += 1
games = [(h, a, m) for h, a, m in games if played[h] >= 10 and played[a] >= 10]
teams = {t for h, a, _ in games for t in (h, a)}

# 3. Solve: every game says  home rating - away rating + home edge = margin.
rating, home_edge = dict.fromkeys(teams, 0.0), 0.0
for _ in range(500):
    home_edge = sum(m - (rating[h] - rating[a]) for h, a, m in games) / len(games)
    total, count = defaultdict(float), defaultdict(int)
    for h, a, m in games:
        total[h] += rating[a] + (m - home_edge); count[h] += 1
        total[a] += rating[h] - (m - home_edge); count[a] += 1
    new = {t: total[t] / count[t] for t in teams}
    mean = sum(new.values()) / len(new)
    rating = {t: 0.5 * rating[t] + 0.5 * (new[t] - mean) for t in teams}

# 4. How far off is a typical game?  That spread turns ratings into chances.
misses = [m - (rating[h] - rating[a] + home_edge) for h, a, m in games]
sd = math.sqrt(sum(x * x for x in misses) / len(misses))
print(f"{len(teams)} teams, {len(games)} games, home edge {home_edge:.2f}, typical miss {sd:.2f}")
for t in sorted(teams, key=rating.get, reverse=True)[:10]:
    print(f"{rating[t]:+6.1f}  {t}")
