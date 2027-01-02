import sqlite3,json
c=sqlite3.connect("file:C:/MatchdayEngineData/matchday_engine.sqlite3?mode=ro",uri=True,timeout=5)
p=c.execute("select payload_json from raw_snapshots where id=85901").fetchone()[0]
d=json.loads(p); data=d.get("data",d) if isinstance(d,dict) else d
if isinstance(data,dict): data=next(v for v in data.values() if isinstance(v,list))
print(type(d).__name__, list(d)[:8] if isinstance(d,dict) else "", len(data))
keep=[{k:g.get(k) for k in ("id","week","seasonType","startDate","neutralSite","conferenceGame","homeTeam","awayTeam","homeClassification","awayClassification","homePoints","awayPoints","homePostgameWinProbability","awayPostgameWinProbability","excitementIndex","completed")} for g in data]
json.dump(keep,open("cfbd_games_2026.json","w"),indent=0)
done=[g for g in keep if g["completed"] and g["homePostgameWinProbability"] is not None]
print("completed with postgame WP:",len(done)); print(done[0])
