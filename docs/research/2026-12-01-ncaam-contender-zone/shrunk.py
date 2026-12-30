import live_feature as L, statistics as st
from collections import defaultdict
def road_shrunk(D, season, k=2.0):
    v=D[season]; T=v["teams"]; ss=v["selection_sunday"]; mt=st.mean(t["adj_t"] for t in T.values())
    out=defaultdict(list)
    for g in L.X["games"]:
        if g["season"]!=int(season) or g["played_on"]>=ss or g["status"]!="post" or g["home_score"] is None: continue
        h,a=str(g["home_id"]),str(g["away_id"])
        if h not in T or a not in T: continue
        poss=T[h]["adj_t"]+T[a]["adj_t"]-mt
        out[a].append(-100*(g["home_score"]-g["away_score"])/poss + T[h]["adj_em"] + 2*L.HOME_EDGE)
    return {tid:(sum(x)+k*T[tid]["adj_em"])/(len(x)+k) for tid,x in out.items()}
L.road_listed=lambda D,s,**kw: road_shrunk(D,s)
