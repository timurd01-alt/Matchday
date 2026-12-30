import json
def load(p='ratings_ss.json'):
    D=json.load(open(p))
    for s,v in D.items():
        T=list(v['teams'].values())
        for key,rk,rev in (('adj_em','rk',True),('adj_o','ro',True),('adj_d','rd',False),('adj_t','rt',True)):
            for i,t in enumerate(sorted(T,key=lambda t:t[key],reverse=rev)):t[rk]=i+1
    return D
DEEP={'E8':4,'F4':5,'F':6,'champion':7}
