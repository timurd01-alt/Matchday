import csv, collections, datetime as dt, statistics as st, math, json, sys
ROOT = sys.argv[1]
def load(s):
    seen=set(); out=[]
    for r in csv.DictReader(open(f"{s}_record.csv",encoding="utf-8")):
        key=(r["date"],frozenset((r["home"],r["away"])))
        if key in seen: continue          # drop the swapped duplicate copies
        seen.add(key); r["p"]=float(r["matchday_win_chance_pct"])/100; r["w"]=r["result"]=="win"; out.append(r)
    return out
for s in ("college-football","college-basketball"):
    rows=load(s); wk=collections.defaultdict(list)
    for r in rows:
        d=dt.date.fromisoformat(r["date"]); wk[d-dt.timedelta(days=(d.weekday()-1)%7)].append(r)  # Tue-Mon weeks
    print("=====",s,len(rows),"unique graded picks")
    zs=[]
    for k in sorted(wk):
        v=wk[k]; n=len(v); exp=sum(r["p"] for r in v); act=sum(r["w"] for r in v)
        var=sum(r["p"]*(1-r["p"]) for r in v); z=(act-exp)/math.sqrt(var) if var else 0; zs.append(z)
        big=sum(1 for r in v if not r["w"] and r["p"]>=0.8); bigexp=sum(1-r["p"] for r in v if r["p"]>=0.8)
        print(f"  week of {k}: n={n:3d} favourites won {act:3d} vs {exp:6.1f} expected  z={z:+.2f}  80%+ upsets {big} vs {bigexp:.1f} exp")
    print("  sd of weekly z (1.0 = calibrated noise):", round(st.pstdev(zs),2))
# football: talent tier vs rating
tiers=json.load(open(ROOT+"/roster_talent.json",encoding="utf-8"))["tiers"]
rat={r["team"]:r for r in csv.DictReader(open("college-football_ratings.csv",encoding="utf-8"))}
by=collections.defaultdict(list)
for t,tier in tiers.items():
    if t in rat: by[tier].append((float(rat[t]["rating"]),t))
order=["Elite","Strong","Average","Below average","Weak"]
print("===== football talent tier vs rating")
for tier in order:
    v=sorted(by.get(tier,[]),reverse=True)
    if v: print(f"  {tier:14s} n={len(v):3d} mean rating {st.mean(x for x,_ in v):+6.1f}  best {v[0][1]} {v[0][0]:+.1f}  worst {v[-1][1]} {v[-1][0]:+.1f}")
# conference strength both sports
for s in ("college-football","college-basketball"):
    c=collections.defaultdict(list)
    for r in csv.DictReader(open(f"{s}_ratings.csv",encoding="utf-8")): c[r["conference"]].append(float(r["rating"]))
    top=sorted(((st.mean(v),k,len(v),sorted(v)[len(v)//2]) for k,v in c.items() if len(v)>=6),reverse=True)
    print("=====",s,"conference mean rating (top 6, bottom 2)")
    for m,k,n,med in top[:6]+top[-2:]: print(f"  {k:32s} n={n:2d} mean {m:+6.1f} median {med:+6.1f}")
