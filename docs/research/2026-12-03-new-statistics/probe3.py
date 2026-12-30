import csv, collections
for s in ("college-football","college-basketball"):
    seen=set(); L=collections.defaultdict(lambda:[0,0.0,0,0])
    for r in csv.DictReader(open(f"{s}_record.csv",encoding="utf-8")):
        key=(r["date"],frozenset((r["home"],r["away"])))
        if key in seen: continue
        seen.add(key); p=float(r["matchday_win_chance_pct"])/100
        pick=r["pick"]; other=r["away"] if pick==r["home"] else r["home"]
        won_pick=r["result"]=="win"; margin=abs(int(r["home_score"])-int(r["away_score"]))
        for t,pw,w in ((pick,p,won_pick),(other,1-p,not won_pick)):
            e=L[t]; e[0]+=w; e[1]+=pw; e[2]+=1; e[3]+= (margin<= (8 if s=="college-football" else 5))
    v=sorted(((e[0]-e[1],t,e) for t,e in L.items() if e[2]>=6 if True),reverse=True)
    print("=====",s,"wins minus expected wins (locked pregame chances)")
    for d,t,e in v[:5]+v[-5:]: print(f"  {t:32s} {e[0]:2d}-{e[2]-e[0]:<2d} expected {e[1]:5.1f} wins  {d:+.1f}  close games {e[3]}")
