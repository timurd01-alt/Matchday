"""Play-by-play metrics the model does not use, tested against what the locked
2026 football forecasts missed. Walk-forward: each pick sees only earlier games."""
import csv, json, math, random, collections, datetime as dt, statistics as st
games={str(g["id"]):g for g in json.load(open("cfbd_games_2026.json")) if g["completed"]}
for g in games.values(): g["t"]=dt.datetime.fromisoformat(g["startDate"].replace("Z","+00:00"))
RUSH={"Rush","Rushing Touchdown"}; PASS={"Pass Reception","Pass Incompletion","Passing Touchdown","Sack","Interception","Pass Interception Return","Interception Return Touchdown"}
def num(x):
    try: return float(x)
    except: return None
agg=collections.defaultdict(lambda: collections.defaultdict(float))   # (game,team) -> stat
drives=collections.defaultdict(list)
for r in csv.DictReader(open("plays_2026.csv",encoding="utf-8")):
    g=r["game"]; off,de=r["off"],r["def"]; typ=r["type"]; ppa=num(r["ppa"])
    per=int(r["period"] or 0); margin=abs((num(r["offscore"]) or 0)-(num(r["defscore"]) or 0))
    garbage=(per==2 and margin>38) or (per==3 and margin>28) or (per==4 and margin>22)
    drives[(g,r["drive"])].append(r)
    if typ in ("Fumble Recovery (Own)",): agg[(g,off)]["fum_kept"]+=1
    if typ in ("Fumble Recovery (Opponent)","Fumble Return Touchdown"): agg[(g,off)]["fum_lost"]+=1
    if typ in ("Field Goal Good",): agg[(g,off)]["fg_good"]+=1
    if typ in ("Field Goal Missed","Blocked Field Goal","Blocked Field Goal Touchdown"): agg[(g,off)]["fg_miss"]+=1
    if typ not in RUSH|PASS or ppa is None or garbage: continue
    down=int(num(r["down"]) or 0); dist=num(r["dist"]) or 10; gain=num(r["gain"]) or 0
    succ=(down==1 and gain>=.5*dist) or (down==2 and gain>=.7*dist) or (down>=3 and gain>=dist) or "Touchdown" in typ
    pd=(down==2 and dist>=8) or (down in (3,4) and dist>=5)
    kind="rush" if typ in RUSH else "pass"
    havoc=typ in ("Sack","Interception","Pass Interception Return","Interception Return Touchdown") or (kind=="rush" and gain<0) or r["broken"]=="1"
    for team,side in ((off,"o"),(de,"d")):
        a=agg[(g,team)]
        a[side+"plays"]+=1; a[side+kind+"n"]+=1; a[side+kind+"ppa"]+=ppa
        a[side+("pd" if pd else "sd")+"n"]+=1; a[side+("pd" if pd else "sd")+"s"]+=succ
        if succ: a[side+"expl_n"]+=1; a[side+"expl"]+=ppa
        a[side+"havoc"]+=havoc
# finishing drives: points per trip inside the 40
for (g,_),ps in drives.items():
    ytg=[num(p["ytg"]) for p in ps if p["type"] not in ("Kickoff","Timeout","End Period","End of Half","End of Game")]
    ytg=[y for y in ytg if y is not None]
    if not ytg or min(ytg)>40: continue
    off=ps[0]["off"]; types={p["type"] for p in ps}
    pts=7 if types&{"Rushing Touchdown","Passing Touchdown"} else 3 if "Field Goal Good" in types else 0
    agg[(g,off)]["trips"]+=1; agg[(g,off)]["trip_pts"]+=pts
    de=ps[0]["def"]; agg[(g,de)]["dtrips"]+=1; agg[(g,de)]["dtrip_pts"]+=pts
def r_(a,b): return a/b if b else None
def feats(a):
    f={}
    f["rush_epa"]=(r_(a["orushppa"],a["orushn"]) or 0)-(r_(a["drushppa"],a["drushn"]) or 0)
    f["pass_epa"]=(r_(a["opassppa"],a["opassn"]) or 0)-(r_(a["dpassppa"],a["dpassn"]) or 0)
    f["std_down_sr"]=(r_(a["osds"],a["osdn"]) or 0)-(r_(a["dsds"],a["dsdn"]) or 0)
    f["pass_down_sr"]=(r_(a["opds"],a["opdn"]) or 0)-(r_(a["dpds"],a["dpdn"]) or 0)
    f["explosiveness"]=(r_(a["oexpl"],a["oexpl_n"]) or 0)-(r_(a["dexpl"],a["dexpl_n"]) or 0)
    f["havoc"]=(r_(a["dhavoc"],a["dplays"]) or 0)-(r_(a["ohavoc"],a["oplays"]) or 0)
    f["finishing"]=(r_(a["trip_pts"],a["trips"]) or 0)-(r_(a["dtrip_pts"],a["dtrips"]) or 0)
    f["fumble_luck"]=a["fum_kept"]-a["fum_lost"]
    f["fg_pct"]=r_(a["fg_good"],a["fg_good"]+a["fg_miss"])
    return f
hist=collections.defaultdict(list)   # team -> [(t, feats)]
for (g,team),a in agg.items():
    if g in games and a["oplays"]>20: hist[team].append((games[g]["t"],feats(a),g))
for v in hist.values(): v.sort(key=lambda x:x[0])
# box-score luck from before, as the tenth
schools=set(hist)
def school(full):
    c=[s for s in schools if full==s or full.startswith(s+" ")]
    return max(c,key=len) if c else None
seen=set(); rows=[]
FE=["rush_epa","pass_epa","std_down_sr","pass_down_sr","explosiveness","havoc","finishing","fumble_luck","fg_pct"]
for r in csv.DictReader(open("college-football_record.csv",encoding="utf-8")):
    k=(r["date"],frozenset((r["home"],r["away"])))
    if k in seen: continue
    seen.add(k); h,a=school(r["home"]),school(r["away"])
    if not h or not a: continue
    day=dt.date.fromisoformat(r["date"]); p=float(r["matchday_win_chance_pct"])/100; ph=p if r["pick"]==r["home"] else 1-p
    prior=lambda t:[f for (tt,f,_) in hist[t] if (tt-dt.timedelta(hours=8)).date()<day]
    ah,aa=prior(h),prior(a)
    if len(ah)<3 or len(aa)<3: continue
    m=lambda fs,k:st.mean([f[k] for f in fs if f[k] is not None] or [0])
    row=dict(date=day,ph=ph,hw=int(r["home_score"])>int(r["away_score"]))
    for k in FE: row[k]=m(ah,k)-m(aa,k)
    row["resid"]=row["hw"]-ph; rows.append(row)
print("graded games:",len(rows))
L=lambda p:math.log(p/(1-p)); S=lambda z:1/(1+math.exp(-z))
cut=dt.date(2026,10,20); tr=[r for r in rows if r["date"]<cut]; te=[r for r in rows if r["date"]>=cut]
print(f"{'metric':15s} {'corr':>7s} {'corr<Oct20':>10s} {'corr>=Oct20':>11s}  test Brier diff [95% CI]")
for k in FE:
    sd=st.pstdev([r[k] for r in rows]) or 1
    br=lambda rs,b:[(r["hw"]-S(L(min(max(r["ph"],1e-4),1-1e-4))+b*r[k]/sd))**2 for r in rs]
    b=min((sum(br(tr,x/100)),x/100) for x in range(-100,101))[1]
    d=[n-o for n,o in zip(br(te,b),br(te,0))]
    wk=collections.defaultdict(list)
    for r,x in zip(te,d): wk[r["date"].isocalendar()[1]].append(x)
    bl=list(wk.values()); random.seed(3)
    bs=sorted(sum(sum(random.choice(bl)) for _ in bl)/sum(map(len,bl)) for _ in range(3000))
    c=lambda rs:st.correlation([r[k] for r in rs],[r["resid"] for r in rs])
    print(f"{k:15s} {c(rows):+7.3f} {c(tr):+10.3f} {c(te):+11.3f}  {st.mean(d):+.5f} [{bs[75]:+.5f}, {bs[2925]:+.5f}]  b={b:+.2f}")
