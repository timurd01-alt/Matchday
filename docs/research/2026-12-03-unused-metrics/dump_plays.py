import sqlite3,json,csv,time
t=time.time()
c=sqlite3.connect("file:C:/MatchdayEngineData/matchday_engine.sqlite3?mode=ro",uri=True,timeout=5)
w=csv.writer(open("plays_2026.csv","w",newline="",encoding="utf-8"))
w.writerow(["game","drive","n","off","def","home","period","offscore","defscore","ytg","down","dist","gain","type","ppa","scoring","broken"])
n=0
for (p,) in c.execute("select payload_json from plays_cfbd"):
    d=json.loads(p); txt=(d.get("playText") or "").lower()
    w.writerow([d["gameId"],d.get("driveId"),d.get("playNumber"),d.get("offense"),d.get("defense"),d.get("home"),d.get("period"),
                d.get("offenseScore"),d.get("defenseScore"),d.get("yardsToGoal"),d.get("down"),d.get("distance"),d.get("yardsGained"),
                d.get("playType"),d.get("ppa"),int(bool(d.get("scoring"))),int("broken up" in txt or "pass breakup" in txt or "defended by" in txt)])
    n+=1
print(n,"plays",round(time.time()-t,1),"s")
