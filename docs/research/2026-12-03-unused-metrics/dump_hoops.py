import sqlite3,csv
c=sqlite3.connect("file:C:/MatchdayEngineData/matchday_engine.sqlite3?mode=ro",uri=True,timeout=5)
names={}
for gid,hid,hn,aid,an in c.execute("select game_id,home_id,home_name,away_id,away_name from hoops_games_cfbd"):
    names[str(hid)]=hn; names[str(aid)]=an
cols=["game_id","team_id","opponent_id","season","played_on","is_home","neutral","points","fgm","fga","fg3m","fg3a","ftm","fta","orb","drb","trb","ast","stl","blk","tov","pf","points_in_paint","fast_break_points","points_off_turnovers","possessions"]
w=csv.writer(open("hoops_box_2027.csv","w",newline="",encoding="utf-8")); w.writerow(cols+["team","opponent"])
n=0
for r in c.execute(f"select {','.join(cols)} from hoops_team_box_cbbd"):
    w.writerow(list(r)+[names.get(str(r[1]),""),names.get(str(r[2]),"")]); n+=1
print(n, "rows; named", sum(1 for v in names.values() if v), "teams")
print(c.execute("select min(played_on),max(played_on),min(season),max(season) from hoops_team_box_cbbd").fetchone())
