"""Does box-score luck (wins minus CFBD postgame win probability) explain
what the locked forecasts missed next? 2026 football, walk-forward."""
import csv, json, math, random, collections, datetime as dt, statistics as st
games=[g for g in json.load(open("cfbd_games_2026.json")) if g["completed"] and g["homePostgameWinProbability"] is not None]
for g in games: g["t"]=dt.datetime.fromisoformat(g["startDate"].replace("Z","+00:00"))
games.sort(key=lambda g:g["t"])
schools={g["homeTeam"] for g in games}|{g["awayTeam"] for g in games}
def school(full):
    c=[s for s in schools if full==s or full.startswith(s+" ")]
    return max(c,key=len) if c else None
# locked picks, dropping swapped duplicates
seen=set(); picks=[]
for r in csv.DictReader(open("college-football_record.csv",encoding="utf-8")):
    k=(r["date"],frozenset((r["home"],r["away"])))
    if k in seen: continue
    seen.add(k)
    h,a=school(r["home"]),school(r["away"])
    if not h or not a: continue
    p=float(r["matchday_win_chance_pct"])/100; ph=p if r["pick"]==r["home"] else 1-p
    hw=int(r["home_score"])>int(r["away_score"])
    picks.append(dict(date=dt.date.fromisoformat(r["date"]),h=h,a=a,ph=ph,hw=hw))
print("picks mapped:",len(picks))
def state_before(day):
    luck=collections.defaultdict(list); wp=collections.defaultdict(list)
    for g in games:
        if (g["t"]-dt.timedelta(hours=8)).date()>=day: break
        for team,opp,pts,opts,pw in ((g["homeTeam"],g["awayTeam"],g["homePoints"],g["awayPoints"],g["homePostgameWinProbability"]),
                                     (g["awayTeam"],g["homeTeam"],g["awayPoints"],g["homePoints"],g["awayPostgameWinProbability"])):
            luck[team].append((pts>opts)-pw); wp[team].append(pw)
    return luck,wp
cache={}
rows=[]
for p in picks:
    if p["date"] not in cache: cache[p["date"]]=state_before(p["date"])
    luck,wp=cache[p["date"]]
    if len(luck[p["h"]])<3 or len(luck[p["a"]])<3: continue
    lx=sum(luck[p["h"]])-sum(luck[p["a"]])        # season luck, in wins
    lr=st.mean(luck[p["h"]][-4:])-st.mean(luck[p["a"]][-4:])
    rows.append(dict(p, luck=lx, recent=lr, resid=p["hw"]-p["ph"]))
print("graded games with 3+ prior games each:",len(rows))
for f in ("luck","recent"):
    print(f, "corr with forecast miss:", round(st.correlation([r[f] for r in rows],[r["resid"] for r in rows]),4))
L=lambda p:math.log(p/(1-p)); S=lambda z:1/(1+math.exp(-z))
def brier(rs,b,f): return [ (r["hw"]-S(L(min(max(r["ph"],1e-4),1-1e-4))+b*r[f]))**2 for r in rs]
def fit(rs,f):
    best=min((sum(brier(rs,b/100,f)),b/100) for b in range(-150,151)); return best[1]
cut=dt.date(2026,10,20)
train=[r for r in rows if r["date"]<cut]; test=[r for r in rows if r["date"]>=cut]
for f in ("luck","recent"):
    b=fit(train,f); base=brier(test,0,f); new=brier(test,b,f)
    d=[n-o for n,o in zip(new,base)]
    wk=collections.defaultdict(list)
    for r,x in zip(test,d): wk[r["date"].isocalendar()[1]].append(x)
    blocks=list(wk.values()); boots=[]
    random.seed(1)
    for _ in range(4000):
        s=[x for _ in blocks for x in random.choice(blocks)]; boots.append(sum(s)/len(s))
    boots.sort()
    print(f"{f}: fitted b={b:+.2f} on {len(train)} games before Oct 20; test {len(test)} games: "
          f"Brier {st.mean(base):.4f} -> {st.mean(new):.4f}  diff {st.mean(d):+.5f}  95% CI [{boots[100]:+.5f}, {boots[3900]:+.5f}]")
# describe: luckiest teams now
luck,wp=state_before(dt.date(2026,12,31))
fbs={g["homeTeam"] for g in games if g["homeClassification"]=="fbs"}|{g["awayTeam"] for g in games if g["awayClassification"]=="fbs"}
tab=sorted(((sum(v),t,sum(1 for x in v if x+0>0 or True),sum(wp[t])) for t,v in luck.items() if t in fbs),reverse=True)
print("luckiest:",[(t,round(l,1),round(w,1)) for l,t,_,w in tab[:6]])
print("unluckiest:",[(t,round(l,1),round(w,1)) for l,t,_,w in tab[-6:]])
