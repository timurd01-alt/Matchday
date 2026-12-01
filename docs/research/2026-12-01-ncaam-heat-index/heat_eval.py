import json, random, statistics as st
from collections import defaultdict
rows=json.load(open("heat_rows.json")); random.seed(5)
seasons=sorted({r["season"] for r in rows})
def slope(rs,k): 
    num=sum(r[k]*r["resid"] for r in rs); den=sum(r[k]**2 for r in rs); return num/den if den else 0
for n in (3,5,10):
    k=f"dh{n}"; rs=[r for r in rows if r[k] is not None]
    b=slope(rs,k)
    # block bootstrap by game date
    byday=defaultdict(list); [byday[r["day"]].append(r) for r in rs]; days=list(byday)
    bs=[]
    for _ in range(1000):
        samp=[r for d in random.choices(days,k=len(days)) for r in byday[d]]; bs.append(slope(samp,k))
    bs.sort()
    # leave-one-season-out: fit slope on 4 seasons, apply to the 5th, compare MAE and Brier-ish (win prob via sigma 11.5*~0.7?)
    tot_base=tot_heat=0; per=[]; diffs_by_day=defaultdict(float); cnt=0
    for s in seasons:
        tr=[r for r in rs if r["season"]!=s]; te=[r for r in rs if r["season"]==s]; bb=slope(tr,k)
        for r in te:
            e0=abs(r["resid"]); e1=abs(r["resid"]-bb*r[k]); tot_base+=e0; tot_heat+=e1; diffs_by_day[r["day"]]+=e1-e0; cnt+=1
        per.append((s,round(bb,3)))
    d=list(diffs_by_day.values()); boot=sorted(sum(random.choices(d,k=len(d)))/cnt for _ in range(1000))
    print(f"N={n:2} games {len(rs)} slope {b:+.3f} 95% CI {bs[25]:+.3f}..{bs[974]:+.3f} | LOSO MAE rating {tot_base/cnt:.3f} heat-adj {tot_heat/cnt:.3f} diff {(tot_heat-tot_base)/cnt:+.4f} CI {boot[25]:+.4f}..{boot[974]:+.4f} | per-season slopes {per}")
# descriptive: hottest decile vs coldest decile mean residual next 2 weeks (team-level using dh is game-level diff; use dh5 sign buckets)
rs=[r for r in rows if r["dh5"] is not None]
q=sorted(r["dh5"] for r in rs); lo,hi=q[len(q)//10],q[9*len(q)//10]
for name,sel in (("heat gap top 10% (home hotter)",[r for r in rs if r["dh5"]>=hi]),("bottom 10%",[r for r in rs if r["dh5"]<=lo])):
    print(name, len(sel), "mean heat gap", round(st.mean(r["dh5"] for r in sel),1), "mean residual vs rating", round(st.mean(r["resid"] for r in sel),2), "per 100")
print("resid sd", round(st.pstdev(r["resid"] for r in rs),1), "dh5 sd", round(st.pstdev(r["dh5"] for r in rs),1))
