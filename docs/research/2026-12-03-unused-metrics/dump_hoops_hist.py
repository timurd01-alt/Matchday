import sqlite3,csv
c=sqlite3.connect("file:C:/MatchdayEngineData/matchday_engine.sqlite3?mode=ro",uri=True,timeout=5)
print(c.execute("select season,count(*),min(played_on),max(played_on),count(distinct league) from hoops_team_box group by season").fetchall())
print(c.execute("select league,count(*) from hoops_team_box group by league").fetchall())
cols=["game_id","team_id","opponent_id","season","played_on","is_home","neutral","points","fgm","fga","fg3m","fg3a","ftm","fta","possessions","league"]
w=csv.writer(open("hoops_box_hist.csv","w",newline="",encoding="utf-8")); w.writerow(cols)
for r in c.execute(f"select {','.join(cols)} from hoops_team_box"): w.writerow(r)
