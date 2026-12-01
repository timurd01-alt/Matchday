import random
from zone_test import *
random.seed(7)
def heldout_flags(name, target, scheme):
    y,x,sign=PAIRS[name]; out=[]
    tests=SEASONS if scheme=="loso" else SEASONS[2:]
    for s in tests:
        tr=[t for t in SEASONS if t!=s] if scheme=="loso" else [t for t in SEASONS if t<s]
        z=fit([r for t in tr for r in FIELD[t]],y,x,sign,target,1.0)
        out+= [(r["season"],r["tid"],inzone(r,z),r[target]) for r in FIELD[s]]
    return out
def f1(rows):
    tp=sum(1 for _,_,z,t in rows if z and t);fp=sum(1 for _,_,z,t in rows if z and not t);fn=sum(1 for _,_,z,t in rows if not z and t)
    return f_beta(tp,fp,fn)
for target in ("deep","f4"):
  for scheme in ("loso","forward"):
    base=heldout_flags("AdjEM only (baseline)",target,scheme)
    for cand in ("AdjEM x away/neutral form","AdjEM x vs top-50 opponents","Offense pct x Defense pct","Seed only (committee, reference)"):
        c=heldout_flags(cand,target,scheme); n=len(c); diffs=[]
        for _ in range(4000):
            idx=[random.randrange(n) for _ in range(n)]
            diffs.append(f1([c[i] for i in idx])-f1([base[i] for i in idx]))
        diffs.sort()
        print(f"{target:4} {scheme:7} {cand:36} dF1 {f1(c)-f1(base):+.3f}  95% CI {diffs[100]:+.3f}..{diffs[3899]:+.3f}")
