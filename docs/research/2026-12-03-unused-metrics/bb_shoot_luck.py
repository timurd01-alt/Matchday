"""Is three-point (and free-throw) shooting luck in basketball, so that a margin
rating mis-rates teams that got lucky? Five seasons, first half -> second half."""
import csv, collections, statistics as st, random, datetime as dt
rows=list(csv.DictReader(open("hoops_box_hist.csv",encoding="utf-8")))
F=lambda x: float(x) if x not in ("",None) else 0.0
games=collections.defaultdict(dict)
for r in rows:
    if r["season"]=="2027": continue
    games[(r["season"],r["game_id"])][r["team_id"]]=r
out=[]
for season in ("2022","2023","2024","2025","2026"):
    gs=[]
    for (s,gid),two in games.items():
        if s!=season or len(two)!=2: continue
        a,b=two.values()
        h,aw=(a,b) if a["is_home"]=="1" else (b,a)
        gs.append(dict(d=h["played_on"],h=h["team_id"],a=aw["team_id"],m=F(h["points"])-F(aw["points"]),neu=h["neutral"]=="1",H=h,A=aw))
    gs.sort(key=lambda g:g["d"]); mid=gs[len(gs)//2]["d"]
    first=[g for g in gs if g["d"]<mid]; second=[g for g in gs if g["d"]>=mid]
    teams={g["h"] for g in gs}|{g["a"] for g in gs}
    R={t:0.0 for t in teams}; hca=3.0
    for _ in range(200):
        acc=collections.defaultdict(list)
        for g in first:
            m=g["m"]-(0 if g["neu"] else hca); acc[g["h"]].append(m+R[g["a"]]); acc[g["a"]].append(-m+R[g["h"]])
        R={t:(st.mean(acc[t]) if acc[t] else 0) for t in teams}; mu=st.mean(R.values()); R={t:v-mu for t,v in R.items()}
        nn=[g for g in first if not g["neu"]]; hca=st.mean(g["m"]-(R[g["h"]]-R[g["a"]]) for g in nn)
    sh=collections.defaultdict(lambda: collections.defaultdict(float))
    for g in first:
        for me,op,t in ((g["H"],g["A"],g["h"]),(g["A"],g["H"],g["a"])):
            s=sh[t]
            for k,src in (("o3m",me),("o3a",me),("d3m",op),("d3a",op),("oftm",me),("ofta",me),("dftm",op),("dfta",op)):
                s[k]+=F(src["fg3m" if k[1:]=="3m" else "fg3a" if k[1:]=="3a" else "ftm" if k[1:]=="ftm" else "fta"])
    L3=st.mean(F(r["fg3m"]) for g in first for r in (g["H"],g["A"]))/st.mean(F(r["fg3a"]) for g in first for r in (g["H"],g["A"]))
    def feat(t):
        s=sh[t]
        # points gained or lost to shooting above/below the league rate, per game played
        n=sum(1 for g in first if t in (g["h"],g["a"])) or 1
        return dict(def3=-(s["d3m"]-L3*s["d3a"])*3/n,   # + : opponents shot cold (defense got lucky)
                    off3=(s["o3m"]-L3*s["o3a"])*3/n,
                    ft=((s["oftm"]/s["ofta"] if s["ofta"] else .7)-(s["dftm"]/s["dfta"] if s["dfta"] else .7)))
    fe={t:feat(t) for t in teams}
    for g in second:
        pred=R[g["h"]]-R[g["a"]]+(0 if g["neu"] else hca)
        out.append(dict(season=season,d=g["d"],res=g["m"]-pred,**{k:fe[g["h"]][k]-fe[g["a"]][k] for k in ("def3","off3","ft")}))
print("second-half games scored:",len(out))
for k in ("def3","off3","ft"):
    per={s:round(st.correlation([o[k] for o in out if o["season"]==s],[o["res"] for o in out if o["season"]==s]),3) for s in ("2022","2023","2024","2025","2026")}
    tr=[o for o in out if o["season"]<"2025"]; te=[o for o in out if o["season"]>="2025"]
    # least-squares slope on training seasons: points of second-half margin per point of first-half shooting luck
    b=sum(o[k]*o["res"] for o in tr)/sum(o[k]**2 for o in tr)
    d=[(o["res"]-b*o[k])**2-o["res"]**2 for o in te]
    days=collections.defaultdict(list)
    for o,x in zip(te,d): days[o["d"]].append(x)
    bl=list(days.values()); random.seed(5)
    bs=sorted(sum(sum(random.choice(bl)) for _ in bl)/sum(map(len,bl)) for _ in range(2000))
    print(f"{k:5s} corr by season {per}  slope {b:+.3f}  test MSE change {st.mean(d):+.3f} pts^2 [95% CI {bs[50]:+.3f}, {bs[1950]:+.3f}]  (base MSE {st.mean(o['res']**2 for o in te):.1f})")
