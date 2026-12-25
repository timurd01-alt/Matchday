"""Look for mistakes in a Lounge room, inside and outside.

    python scripts/lounge-bars/check.py [main]

Finds: pieces that touch nothing under or beside them, pieces of two objects in
the same space, lights with no lamp, furniture overlaps, outdoor things standing in
the road or on a crossing, and outdoor things that cover the room.
Exits 1 if anything is wrong. A lamp hung in the air is added first, to prove the
floating check can fail.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

JS = """()=>{const e=.021,out={};
const touch=(a,b)=>[0,1,2].every(k=>a[k]<=b[k+3]+e&&b[k]<=a[k+3]+e);
const floating=()=>{const n=REC.length,ok=new Uint8Array(n),q=[];REC.forEach((r,i)=>{if(r.b[2]<=-.255||r.n==='floor'){ok[i]=1;q.push(i)}});
  while(q.length){const i=q.pop();for(let j=0;j<n;j++)if(!ok[j]&&touch(REC[i].b,REC[j].b)){ok[j]=1;q.push(j)}}return REC.filter((r,i)=>!ok[i]).map(r=>r.n+' '+r.b.map(v=>v.toFixed(2)))};
REC.push({n:'TEST lamp in the air',g:-1,b:[5,5,2.6,5.3,5.3,2.9]});out.selftest=floating().some(t=>t.startsWith('TEST'))?[]:['the floating check no longer works'];REC.pop();
out.floating=floating();
const sh=r=>{const b=[...r.b];if(r.rd)for(const k of[0,1]){const c=(b[k+3]-b[k])*.13;b[k]+=c;b[k+3]-=c}return b},A=REC.map(sh),skip=new Set(['ground','floor','campus','shops']),poke={};
for(let i=0;i<REC.length;i++)for(let j=0;j<i;j++){const a=REC[i],b=REC[j];if(a.g===b.g||a.n==='backboard'&&b.n==='Pop-a-shot'||skip.has(a.n)&&skip.has(b.n)||a.n==='ground'||b.n==='ground'||a.n==='floor'||b.n==='floor')continue;
  const d=[0,1,2].map(k=>Math.min(A[i][k+3],A[j][k+3])-Math.max(A[i][k],A[j][k]));if(Math.min(...d)>.025)poke[a.n+' x '+b.n]=d.map(v=>v.toFixed(2)).join()+' at '+A[i].slice(0,3).map(v=>v.toFixed(1))}
out.sharingSpace=Object.entries(poke).map(p=>p.join(': '));
const src=LAMPS.concat(REC.filter(r=>/street lamp|path light|Pop-a-shot/.test(r.n)).map(r=>[(r.b[0]+r.b[3])/2,(r.b[1]+r.b[4])/2,r.b[5]]));
out.lightsWithoutLamp=LIGHTS.filter(l=>!l.from&&!src.some(s=>Math.hypot(s[0]-(l.at?l.at[0]:l.x),s[1]-(l.at?l.at[1]:l.y),s[2]-l.z)<.8)).map(l=>l.k+' '+[l.x,l.y,l.z]);
const lit=REC.filter(r=>r.n==='path light'&&r.b[2]>1.1);out.lampsWithoutLight=lit.filter(r=>!LIGHTS.some(l=>Math.hypot(l.x-(r.b[0]+r.b[3])/2,l.y-(r.b[1]+r.b[4])/2)<.3)).map(r=>r.n+' '+r.b);
out.furniture=[];BLOCK.forEach((a,i)=>BLOCK.slice(0,i).forEach(b=>{if(Math.min(a[2],b[2])-Math.max(a[0],b[0])>.06&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>.06)out.furniture.push(a+' | '+b)}));
const over=(b,r)=>Math.min(b[3],r[2])-Math.max(b[0],r[0])>.03&&Math.min(b[4],r[3])-Math.max(b[1],r[1])>.03,hit=(p,q)=>over([p[0],p[1],0,p[2],p[3]],q),show=r=>r.n+' '+r.b.map(v=>v.toFixed(1));
const street=REC.filter(r=>r.n!=='ground'&&r.n!=='car'&&r.b[2]<.5);
out.inTheRoad=street.filter(r=>ROADS.some(q=>over(r.b,q))).map(show);
out.buildingOverRoad=REC.filter(r=>/campus|shops/.test(r.n)&&ROADS.some(q=>over(r.b,q))).map(show);
/* a building in the water: the ground under every big block with a wall must be dry, unless it is a boat, a pier or on posts */
const wet=(x,y)=>{const b=PARK[T.land]&&PARK[T.land].back;RM=null;if(!b||!b(x,y,.2)||RM===null)return false;const m=Math.floor(.6*(LV-1))*3;return RAMPS[RM][m+2]>RAMPS[RM][m]+18};
out.buildingInTheWater=REC.filter(r=>r.n==='campus'&&r.rd!==1&&r.b[2]<=-.255&&r.b[5]>.75&&r.b[3]-r.b[0]>1&&r.b[4]-r.b[1]>1).filter(r=>[.2,.5,.8].filter(k=>wet(r.b[0]+(r.b[3]-r.b[0])*k,(r.b[1]+r.b[4])/2)).length>1).map(show);
/* no street may run into water: the ground beside each one has to be dry on both sides, all the way along */
const pool=(x,y)=>[0,.13].every(d=>pool1(x-d,y+d)),pool1=(x,y)=>{RM=null;const p=x<-4.3?PARK[T.land]&&PARK[T.land].back:x>-3&&x<12&&y>17.6&&y<30?PARK[T.land]&&PARK[T.land].ground:null;if(!p||!p(x,y,.2)||RM===null)return false;const m=Math.floor(.6*(LV-1))*3;return RAMPS[RM][m+2]>RAMPS[RM][m]+18};
out.waterAtTheStreet=[];for(let x=-16;x<12;x+=.5)for(const y of[-5.5,-5.3,-1.8,-1.5,10.9,10.6,16.8,17.7])if(pool(x,y))out.waterAtTheStreet.push(x+','+y);for(let y=17.7;y<37-11.9;y+=.4)if(pool(11.9,y))out.waterAtTheStreet.push('11.9,'+y.toFixed(1));
const cars=REC.filter(r=>r.n==='car');out.carOnCrossing=cars.filter(r=>[...CROSS,...MEET].some(q=>over(r.b,q))).map(show);
out.carOffTheRoad=cars.filter(r=>!ROADS.some(q=>r.b[0]>q[0]&&r.b[3]<q[2]&&r.b[1]>q[1]&&r.b[4]<q[3])).map(show);
out.paintWhereStreetsMeet=[...LANES,...STOPS].filter(l=>[...MEET,...CROSS].some(q=>hit(l,q))).map(String);
out.paintOffTheRoad=[...LANES,...STOPS,...CROSS].filter(l=>!ROADS.some(q=>l[0]>=q[0]&&l[1]>=q[1]&&l[2]<=q[2]&&l[3]<=q[3])).map(String);
const paved=(x,y)=>x>-1.7&&x<12.9&&y>-1.7&&y<10.9||CORNERS.some(r=>inside(x,y,...r));
out.crossingToNowhere=CROSS.flatMap(([a,b,c,d,k])=>(k?[[(a+c)/2,b-.35],[(a+c)/2,d+.35]]:[[a-.35,(b+d)/2],[c+.35,(b+d)/2]])).filter(q=>!paved(...q)).map(String);
out.crossingBlocked=CROSS.flatMap(([a,b,c,d,k])=>k?[[a,b-.7,c,b],[a,d,c,d+.7]]:[[a-.7,b,a,d],[c,b,c+.7,d]]).flatMap(q=>street.filter(r=>over(r.b,q)).map(show));
const outdoor=/car|street|tree|bench|path light|hedge|fence|trash|statue|bike|mailbox|hydrant|newspaper|bus|snowman|fountain|park |hay bales|milk|sundial|wagon|rocks|campus|shops|left-out/,cover={};
for(let i=0;i<N;i++){const n=NAMES[WHO[i]];if(!n||!outdoor.test(n))continue;const u=(i%W+.5-OX)/UX,v=((i/W|0)+.5-OY)/UY,x=(u+v)/2,y=(v-u)/2;if(x>0&&x<RX&&y>0&&y<RY)cover[n]=(cover[n]||0)+1}
out.coversTheRoom=Object.entries(cover).map(p=>p.join(' '));
const hid={};HID.forEach((n,k)=>{const a=k>>12,b=k&4095,A=NAMES[a],B=NAMES[b];if(!A||!B||A===B||!outdoor.test(A)||!outdoor.test(B)||/campus|shops/.test(B)&&/campus|shops/.test(A))return;const f=n/DREW[a];if(f>.12)hid[A+' behind '+B]=Math.round(f*100)+'%'});
out.mostlyHidden=Object.entries(hid).filter(p=>parseInt(p[1])>45).map(p=>p.join(' '));out.partlyHidden_info=Object.entries(hid).map(p=>p.join(' '));
out.pieces_info=[REC.length+' pieces, '+REC.filter(r=>r.b[0]<-.3||r.b[1]<-.3||r.b[3]>11.3||r.b[4]>9.3).length+' outside'];return out}"""


def main():
    here, bad = Path(__file__).resolve().parent, False
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge")
        for room in sys.argv[1:] or ["main"]:
            page = browser.new_page()
            page.goto((here / "bake.html").as_uri() + "?bar=" + room)
            print("==", room)
            for name, found in page.evaluate(JS).items():
                info = name.endswith("_info")
                bad = bad or (bool(found) and not info)
                print(("     " if info else "BAD  " if found else "ok   ") + name.replace("_info", ""), *found[:14], sep="\n       " if found else "")
            page.close()
        browser.close()
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
