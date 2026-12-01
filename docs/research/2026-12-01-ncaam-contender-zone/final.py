import zone_test as Z, random, json, statistics as st
from live_feature import road_listed
random.seed(11)
for s in Z.SEASONS:
    f = road_listed(Z.D, s)
    rows = Z.ALL[s]
    for r in rows: r["road_live"] = f.get(r["tid"])
    have = sorted([r for r in rows if r["road_live"] is not None], key=lambda r: -r["road_live"])
    n = len(have)
    for i, r in enumerate(have): r["road_pct"] = 100 * (1 - i / (n - 1))
    for r in rows:
        r.setdefault("road_pct", None)
        r["em_pct"] = 100 * (1 - (r["rk"] - 1) / (len(rows) - 1))
Z.PAIRS = {
 "AdjEM only": ("em", None, 1),
 "AdjEM pct only": ("em_pct", None, 1),
 "AdjEM x road (points)": ("em", "road_live", 1),
 "AdjEM pct x road pct": ("em_pct", "road_pct", 1),
}
def flags(name, target, scheme):
    y,x,sign=Z.PAIRS[name]; out=[]
    tests=Z.SEASONS if scheme=="loso" else Z.SEASONS[2:]
    for s in tests:
        tr=[t for t in Z.SEASONS if t!=s] if scheme=="loso" else [t for t in Z.SEASONS if t<s]
        z=Z.fit([r for t in tr for r in Z.FIELD[t]],y,x,sign,target,1.0)
        out+=[(Z.inzone(r,z),r[target]) for r in Z.FIELD[s]]
    return out
def f1(rows):
    tp=sum(1 for z,t in rows if z and t);fp=sum(1 for z,t in rows if z and not t);fn=sum(1 for z,t in rows if not z and t)
    return Z.f_beta(tp,fp,fn),tp,fp,fn
for target in ("deep","f4"):
  for scheme in ("loso","forward"):
    res=Z.evaluate(target,1.0,scheme)
    for n,m in res.items():
        print(f"{target:4} {scheme:7} {n:24} F1 {m['f']:.3f} hit {m['tp']}/{m['tp']+m['fn']} flagged {m['tp']+m['fp']} prec {m['precision']:.0%} nonfield {m['non_field']} zones {[(round(z[3],1), None if z[4] is None else round(z[4],1)) for z in m['zones']]}")
    for cand, base in (("AdjEM x road (points)","AdjEM only"),("AdjEM pct x road pct","AdjEM pct only")):
        c=flags(cand,target,scheme); b=flags(base,target,scheme); n=len(c); d=[]
        for _ in range(4000):
            idx=[random.randrange(n) for _ in range(n)]
            d.append(f1([c[i] for i in idx])[0]-f1([b[i] for i in idx])[0])
        d.sort(); print(f"     {cand} vs {base}: dF1 {f1(c)[0]-f1(b)[0]:+.3f} CI {d[100]:+.3f}..{d[3899]:+.3f}")
