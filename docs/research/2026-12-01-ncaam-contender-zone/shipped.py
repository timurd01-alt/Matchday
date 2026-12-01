import zone_test as Z
exec(open("final.py").read().split("Z.PAIRS = {")[0])
P=95.0
tot=dict(n=0,e8=0,f4=0,ch=0,nf=0)
base=dict(e8=0,f4=0,ch=0); seed1=dict(e8=0,f4=0,ch=0,n=0)
for s in Z.SEASONS:
    z=[r for r in Z.ALL[s] if r["em_pct"]>=P and (r["road_pct"] or 0)>=P]
    k=len(z)
    top=sorted(Z.ALL[s],key=lambda r:r["rk"])[:k]  # rating-only zone of the same size
    s1=[r for r in Z.FIELD[s] if r["seed"]==1]
    for d,rows in ((tot,z),(base,top),(seed1,s1)):
        d["e8"]+=sum(r["deep"] for r in rows); d["f4"]+=sum(r["f4"] for r in rows); d["ch"]+=sum(r["champ"] for r in rows)
    tot["n"]+=k; tot["nf"]+=sum(1 for r in z if not r["seed"]); seed1["n"]+=len(s1)
    print(s, "zone", k, "E8", sum(r["deep"] for r in z), "F4", sum(r["f4"] for r in z), "champ", [r["name"] for r in z if r["champ"]],
          "| rating-only same size E8", sum(r["deep"] for r in top), "F4", sum(r["f4"] for r in top), "champ", sum(r["champ"] for r in top),
          "| not in field:", [r["name"] for r in z if not r["seed"]])
print("TOTAL zone", tot, "\nrating-only same size", base, "\nall 1-seeds", seed1)
# road games available on Selection Sunday
from live_feature import X
