"""Basketball box-score fields the model does not read, against what the locked
2026-27 forecasts missed. Walk-forward: each pick sees only earlier games."""
import csv, math, random, collections, datetime as dt, statistics as st
f=lambda x: float(x) if x not in ("",None) else None
box=list(csv.DictReader(open("hoops_box_2027.csv",encoding="utf-8")))
by_game=collections.defaultdict(list)
for r in box: by_game[r["game_id"]].append(r)
hist=collections.defaultdict(list)
for gid,two in by_game.items():
    if len(two)!=2: continue
    for me,op in ((two[0],two[1]),(two[1],two[0])):
        if not me["team"]: continue
        d=dt.date.fromisoformat(me["played_on"])
        g=lambda r,k: f(r[k]) or 0
        x={}
        x["opp_3p_pct"]=g(op,"fg3m")/g(op,"fg3a") if g(op,"fg3a") else None     # luck hypothesis: + means unlucky defense
        x["own_3p_pct"]=g(me,"fg3m")/g(me,"fg3a") if g(me,"fg3a") else None
        x["opp_ft_pct"]=g(op,"ftm")/g(op,"fta") if g(op,"fta") else None
        x["own_ft_pct"]=g(me,"ftm")/g(me,"fta") if g(me,"fta") else None
        poss=g(me,"possessions") or None
        x["steal_rate"]=(g(me,"stl")-g(op,"stl"))/poss if poss else None
        x["block_rate"]=(g(me,"blk")/g(op,"fga")-g(op,"blk")/g(me,"fga")) if g(op,"fga") and g(me,"fga") else None
        x["assist_rate"]=(g(me,"ast")/g(me,"fgm")-g(op,"ast")/g(op,"fgm")) if g(me,"fgm") and g(op,"fgm") else None
        x["three_rate"]=(g(me,"fg3a")/g(me,"fga")-g(op,"fg3a")/g(op,"fga")) if g(me,"fga") and g(op,"fga") else None
        x["foul_rate"]=(g(op,"pf")-g(me,"pf"))/poss if poss else None
        hist[me["team"]].append((d,x))
FE=list(next(iter(hist.values()))[0][1].keys())
seen=set(); rows=[]
for r in csv.DictReader(open("college-basketball_record.csv",encoding="utf-8")):
    k=(r["date"],frozenset((r["home"],r["away"])))
    if k in seen: continue
    seen.add(k); day=dt.date.fromisoformat(r["date"])
    ph_=[x for (d,x) in hist.get(r["home"],[]) if d<day]; pa_=[x for (d,x) in hist.get(r["away"],[]) if d<day]
    if len(ph_)<3 or len(pa_)<3: continue
    p=float(r["matchday_win_chance_pct"])/100; ph=p if r["pick"]==r["home"] else 1-p
    m=lambda xs,k: st.mean([x[k] for x in xs if x[k] is not None] or [0])
    row=dict(date=day,ph=ph,hw=int(r["home_score"])>int(r["away_score"]))
    for k in FE: row[k]=m(ph_,k)-m(pa_,k)
    row["resid"]=row["hw"]-ph; rows.append(row)
print("graded picks:",len(rows))
L=lambda p:math.log(p/(1-p)); S=lambda z:1/(1+math.exp(-z))
cut=dt.date(2026,11,20); tr=[r for r in rows if r["date"]<cut]; te=[r for r in rows if r["date"]>=cut]
print(f"train {len(tr)} before Nov 20, test {len(te)}")
print(f"{'metric':12s} {'corr':>7s} {'early':>7s} {'late':>7s}  test Brier diff [95% CI]")
for k in FE:
    sd=st.pstdev([r[k] for r in rows]) or 1
    br=lambda rs,b:[(r["hw"]-S(L(min(max(r["ph"],1e-4),1-1e-4))+b*r[k]/sd))**2 for r in rs]
    b=min((sum(br(tr,x/100)),x/100) for x in range(-100,101))[1]
    d=[n-o for n,o in zip(br(te,b),br(te,0))]
    days=collections.defaultdict(list)
    for r,x in zip(te,d): days[r["date"]].append(x)
    bl=list(days.values()); random.seed(4)
    bs=sorted(sum(sum(random.choice(bl)) for _ in bl)/sum(map(len,bl)) for _ in range(3000))
    c=lambda rs:st.correlation([r[k] for r in rs],[r["resid"] for r in rs])
    print(f"{k:12s} {c(rows):+7.3f} {c(tr):+7.3f} {c(te):+7.3f}  {st.mean(d):+.5f} [{bs[75]:+.5f}, {bs[2925]:+.5f}]  b={b:+.2f}")
