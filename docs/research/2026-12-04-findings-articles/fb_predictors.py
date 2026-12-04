"""Which season-to-date football stat best predicts the next game? 2026, CFBD plays.
For every game from Sep 20 on, each team's average over its earlier games only."""
import csv, json, math, collections, datetime as dt
games={str(g["id"]):g for g in json.load(open("cfbd_games_2026.json")) if g["completed"]}
def num(x):
    try: return float(x)
    except: return None
RUSH={"Rush","Rushing Touchdown"}; PASS={"Pass Reception","Pass Incompletion","Passing Touchdown","Sack","Interception","Pass Interception Return","Interception Return Touchdown"}
TO={"Interception","Pass Interception Return","Interception Return Touchdown","Fumble Recovery (Opponent)","Fumble Return Touchdown"}
a=collections.defaultdict(lambda: collections.defaultdict(float))
for r in csv.DictReader(open("plays_2026.csv",encoding="utf-8")):
    g,off,de,typ=r["game"],r["off"],r["def"],r["type"]
    if typ in TO: a[(g,off)]["to"]+=1; a[(g,de)]["tak"]+=1
    ppa=num(r["ppa"])
    if typ not in RUSH|PASS or ppa is None: continue
    down=int(num(r["down"]) or 0); dist=num(r["dist"]) or 10; gain=num(r["gain"]) or 0
    succ=(down==1 and gain>=.5*dist) or (down==2 and gain>=.7*dist) or (down>=3 and gain>=dist) or "Touchdown" in typ
    for t,s in ((off,"o"),(de,"d")):
        x=a[(g,t)]; x[s+"n"]+=1; x[s+"epa"]+=ppa; x[s+"succ"]+=succ; x[s+"yds"]+=gain
per=collections.defaultdict(list)   # team -> [(time, stats)]
for gid,g in games.items():
    t=dt.datetime.fromisoformat(g["startDate"].replace("Z","+00:00"))
    for side,opp in (("home","away"),("away","home")):
        x=a.get((gid,g[side+"Team"]))
        if not x or not x["on"] or not x["dn"]: continue
        per[g[side+"Team"]].append((t,{"pts":g[side+"Points"]-g[opp+"Points"],
          "epa":x["oepa"]/x["on"]-x["depa"]/x["dn"],"succ":x["osucc"]/x["on"]-x["dsucc"]/x["dn"],
          "ypp":x["oyds"]/x["on"]-x["dyds"]/x["dn"],"to":x["tak"]-x["to"]}))
def prior(team,t):
    xs=[s for tt,s in per[team] if tt<t]
    return None if len(xs)<3 else {k:sum(s[k] for s in xs)/len(xs) for k in xs[0]}
rows=[]
for gid,g in games.items():
    t=dt.datetime.fromisoformat(g["startDate"].replace("Z","+00:00"))
    if t<dt.datetime(2026,9,20,tzinfo=dt.timezone.utc) or g.get("homeClassification")!="fbs" or g.get("awayClassification")!="fbs": continue
    h,w=prior(g["homeTeam"],t),prior(g["awayTeam"],t)
    if h and w: rows.append(({k:h[k]-w[k] for k in h},g["homePoints"]-g["awayPoints"]))
print(len(rows),"FBS v FBS games")
def corr(x,y):
    mx,my=sum(x)/len(x),sum(y)/len(y)
    return sum((a-mx)*(b-my) for a,b in zip(x,y))/math.sqrt(sum((a-mx)**2 for a in x)*sum((b-my)**2 for b in y))
y=[m for _,m in rows]
for k,lab in (("pts","Point margin per game"),("ypp","Yards per play, net"),("epa","EPA per play, net"),("succ","Success rate, net"),("to","Turnover margin per game")):
    x=[d[k] for d,_ in rows]
    hit=sum((xi>0)==(yi>0) for xi,yi in zip(x,y) if xi!=0 and yi!=0)/sum(1 for xi,yi in zip(x,y) if xi!=0 and yi!=0)
    print(f"{lab:28s} r={corr(x,y):.3f}  picks winner {hit*100:.1f}%")
