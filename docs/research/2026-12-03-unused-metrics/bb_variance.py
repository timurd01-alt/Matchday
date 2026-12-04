"""Are some basketball games more random than the locked forecasts assume?
Three-point reliance and tempo, from basketball_box_totals.json (CBBD), walk-forward."""
import csv, json, math, random, collections, datetime as dt, statistics as st, sys
box=json.load(open(sys.argv[1],encoding="utf-8"))
games=[]
for gid,(n,sides) in box["games"].items():
    pass
# box_totals: games[gid] = [?, [[name, pts, poss, {fgm,fga,threes,orb,drb,turnovers}], [...]]]
for gid,v in box["games"].items():
    sides=v[1]
    if len(sides)!=2: continue
    games.append((gid,sides))
# dates come from the archive (cbbd ids)
arch={r["game_id"].replace("ncaam-","cbbd-"):r for r in csv.DictReader(open(sys.argv[2],encoding="utf-8"))}
team_games=collections.defaultdict(list)
for gid,sides in games:
    a=arch.get(gid)
    if not a: continue
    t=dt.datetime.fromisoformat(a["date_utc"].replace("Z","+00:00"))
    for s in sides:
        f=s[3]
        if not f or not f.get("fga"): continue
        team_games[s[0]].append((t, f["threes"]/f["fga"], s[2]))
print("teams with box games:",len(team_games))
seen=set(); picks=[]
for r in csv.DictReader(open("college-basketball_record.csv",encoding="utf-8")):
    k=(r["date"],frozenset((r["home"],r["away"])))
    if k in seen: continue
    seen.add(k); p=float(r["matchday_win_chance_pct"])/100
    picks.append(dict(date=dt.date.fromisoformat(r["date"]),h=r["home"],a=r["away"],pf=max(p,1-p),fav_won=(r["result"]=="win")==(p>=.5)))
def prior(team,day,i):
    v=[x[i] for x in team_games.get(team,[]) if (x[0]-dt.timedelta(hours=8)).date()<day]
    return st.mean(v) if len(v)>=3 else None
rows=[]
for p in picks:
    th,ta=prior(p["h"],p["date"],1),prior(p["a"],p["date"],1)
    ph,pa=prior(p["h"],p["date"],2),prior(p["a"],p["date"],2)
    if None in (th,ta,ph,pa): continue
    rows.append(dict(p,three=(th+ta)/2,pace=(ph+pa)/2))
print("graded picks with 3+ prior box games for both:",len(rows))
for f in ("three","pace"):
    xs=[r[f] for r in rows]; q=sorted(xs); lo,hi=q[len(q)//3],q[2*len(q)//3]
    for name,sel in (("low third",[r for r in rows if r[f]<=lo]),("high third",[r for r in rows if r[f]>=hi])):
        print(f"  {f:5s} {name:10s} n={len(sel):4d} favourites won {st.mean(r['fav_won'] for r in sel):.3f} vs expected {st.mean(r['pf'] for r in sel):.3f}  gap {st.mean(r['fav_won']-r['pf'] for r in sel):+.3f}")
L=lambda p:math.log(p/(1-p)); S=lambda z:1/(1+math.exp(-z))
mu={f:st.mean(r[f] for r in rows) for f in ("three","pace")}; sd={f:st.pstdev([r[f] for r in rows]) for f in ("three","pace")}
def br(rs,b,f): return [(r["fav_won"]-S(L(min(r["pf"],.9999))*(1+b*(r[f]-mu[f])/sd[f])))**2 for r in rs]
cut=dt.date(2026,11,20)
tr=[r for r in rows if r["date"]<cut]; te=[r for r in rows if r["date"]>=cut]
for f in ("three","pace"):
    b=min((sum(br(tr,x/100,f)),x/100) for x in range(-40,41))[1]
    base,new=br(te,0,f),br(te,b,f); d=[n-o for n,o in zip(new,base)]
    days=collections.defaultdict(list)
    for r,x in zip(te,d): days[r["date"]].append(x)
    blocks=list(days.values()); random.seed(2); boots=sorted(sum(sum(random.choice(blocks)) for _ in blocks)/sum(len(bk) for bk in blocks) for _ in range(4000))
    print(f"{f}: b={b:+.2f} fit on {len(tr)} before Nov 20, test {len(te)}: Brier {st.mean(base):.4f} -> {st.mean(new):.4f} diff {st.mean(d):+.5f} CI~[{boots[100]:+.5f},{boots[3900]:+.5f}]")
