import csv,sys
for sp in ("college-football","college-basketball"):
    rows=list(csv.DictReader(open(f"site_teams/{sp}/data/record.csv",encoding="utf-8")))
    seen=set();keep=[]
    for r in rows:
        if r["result"] not in("win","loss") or not r["matchday_win_chance_pct"]:continue
        k=(r["date"],frozenset((r["home"],r["away"])))
        if k in seen:continue
        seen.add(k);keep.append(r)
    p=[float(r["matchday_win_chance_pct"])/100 for r in keep];y=[r["result"]=="win" for r in keep]
    n=len(p);brier=sum((a-b)**2 for a,b in zip(p,y))/n
    print(sp,n,"hit",round(sum(y)/n*100,1),"exp",round(sum(p)/n*100,1),"brier",round(brier,4), min(r["date"] for r in keep),max(r["date"] for r in keep))
    for lo in (50,60,70,80,90):
        idx=[i for i in range(n) if lo<=p[i]*100<(lo+10 if lo<90 else 101)]
        if idx: print(f"  {lo}-{lo+10}: n={len(idx)} pred={sum(p[i] for i in idx)/len(idx)*100:.1f} won={sum(y[i] for i in idx)/len(idx)*100:.1f}")
