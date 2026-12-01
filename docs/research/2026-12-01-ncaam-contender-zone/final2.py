import zone_test as Z, json
exec(open("final.py").read().split("Z.PAIRS = {")[0])
for s in Z.SEASONS:
    for r in Z.ALL[s]:
        r["sum_pct"] = None if r["road_pct"] is None else r["em_pct"] + r["road_pct"]
Z.PAIRS = {"AdjEM pct only": ("em_pct", None, 1), "sum of pcts (diagonal)": ("sum_pct", None, 1),
           "AdjEM pct x road pct": ("em_pct", "road_pct", 1)}
for target in ("deep",):
  for scheme in ("loso","forward"):
    res=Z.evaluate(target,1.0,scheme)
    for n,m in res.items(): print(f"{scheme:7} {n:24} F1 {m['f']:.3f} hit {m['tp']}/{m['tp']+m['fn']} flagged {m['tp']+m['fp']} prec {m['precision']:.0%}")
# Final zone on all five seasons, and per-season held-out detail (LOSO)
allrows=[r for s in Z.SEASONS for r in Z.FIELD[s]]
zf=Z.fit(allrows,"em_pct","road_pct",1,"deep",1.0); print("FINAL zone (all seasons):", zf)
tp,fp,fn=Z.score(allrows,zf,"deep"); print(" in-sample deep", tp, fp, fn)
for s in Z.SEASONS:
    n=len(Z.ALL[s]); 
    print(s, "D1 teams", n, "rating rank cut", sum(1 for r in Z.ALL[s] if r["em_pct"]>=zf[3]), "road rank cut", sum(1 for r in Z.ALL[s] if r["road_pct"] is not None and r["road_pct"]>=zf[4]))
detail={}
for s in Z.SEASONS:
    tr=[r for t in Z.SEASONS if t!=s for r in Z.FIELD[t]]
    z=Z.fit(tr,"em_pct","road_pct",1,"deep",1.0)
    inz=[r for r in Z.ALL[s] if Z.inzone(r,z)]
    detail[s]=dict(zone=z, inside=[(r["name"],r["seed"],r["reached"]) for r in sorted(inz,key=lambda r:r["rk"])],
                   missed=[(r["name"],r["seed"],r["reached"]) for r in Z.FIELD[s] if r["deep"] and not Z.inzone(r,z)])
    ch=[r for r in Z.FIELD[s] if r["champ"]][0]; f4=[r for r in Z.FIELD[s] if r["f4"]]
    print(f"\n{s} held-out zone em>={z[3]:.1f} road>={z[4]:.1f}: {len(inz)} inside; E8 caught {sum(1 for r in inz if r['deep'])}/8; F4 caught {sum(1 for r in f4 if Z.inzone(r,z))}/4; champion {ch['name']} {'IN' if Z.inzone(ch,z) else 'out'}")
    for r in sorted(inz,key=lambda r:r['rk']): print("   in ", r['name'][:24], 'seed', r['seed'], r['reached'], 'EM#',r['rk'], 'roadpct',round(r['road_pct'],1))
    for r in Z.FIELD[s]:
        if r['deep'] and not Z.inzone(r,z): print("   MISS", r['name'][:24], 'seed', r['seed'], r['reached'], 'EM#',r['rk'], 'roadpct', None if r['road_pct'] is None else round(r['road_pct'],1))
json.dump(dict(final=zf, detail=detail), open("final_zone.json","w"), indent=1, default=str)
