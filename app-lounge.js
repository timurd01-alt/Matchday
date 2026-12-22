// The Lounge (Build 1222A): a pixel sports bar you walk around in.
// Loaded only when its tab is opened (renderLounge in app-3-panels.js), so no
// other page carries it. Nobody here is invented: seated fans are real people
// who sat down lately, and Sully, Dot, Blitz and the walkers outside are
// scenery that never speaks for a fan. The game, topics, leaders and team
// flags come from the same data the rest of the site shows.
(()=>{
'use strict';
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOUSE=['#24301a','#defa10'];
const teamCols=t=>{const c=t&&typeof teamColors==='function'?teamColors(t):null;return c?[c.bg,c.fg]:null};
// "Arizona State Sun Devils" -> "Arizona State": the longest start of the name
// that is itself a school.
const _school=new Map();
function school(name){
  const full=String(name||'');if(_school.has(full))return _school.get(full);
  const w=full.split(' ');let out=full;
  for(let n=w.length-1;n>0;n--){const s=w.slice(0,n).join(' ');if((window.TEAM_COLORS||{})[teamKey(s)]){out=s;break}}
  _school.set(full,out);return out;
}
const store={get(k){try{return localStorage.getItem('matchday.lounge.'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem('matchday.lounge.'+k,v)}catch(e){}}};
const active=()=>typeof VIEW!=='undefined'&&VIEW==='lounge'&&!document.hidden&&!!root&&MODE==='room';
let root=null,MODE='room';
const $$=k=>root.querySelector('[data-lg="'+k+'"]');
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const btn=(cls,text,fn)=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b};

/* ---------- room ---------- */
const RW=16,RD=12,TW=32,TH=16,WALL=160,OX=RD*TW+30,OY=190,W=(RW+RD)*TW+60,H=OY+(RW+RD)*TH+44;
const iso=(x,y,z=0)=>[OX+(x-y)*TW,OY+(x+y)*TH-z];
const TABLES=[
 {id:"t1",n:1,x:3.2,y:3.4},{id:"t2",n:2,x:8.3,y:5.6},
 {id:"t3",n:3,x:3.8,y:7.6},{id:"t4",n:4,x:9.6,y:9.2}];
const TWID=2.4,TDEP=1.1;
const SEATS=[];
TABLES.forEach(t=>[.35,1.2,2.05].forEach(o=>{SEATS.push({z:t.id,x:t.x+o,y:t.y-.55,dir:1});SEATS.push({z:t.id,x:t.x+o,y:t.y+TDEP+.55,dir:3})}));
[9.4,10.6,11.8,13,14.2].forEach(x=>SEATS.push({z:"bar",x,y:3.65,dir:3,bar:1}));
[12.65,13.5,14.35].forEach(x=>SEATS.push({z:"couch",x,y:6,dir:1,sofa:1,ax:x,ay:6.75}));
const COUNTER={x:8.7,y:2.2,w:6.3,d:.8,h:36};
const JUKE={x:.15,y:6.9,w:.8,d:1.2,h:62},HOOP={x:.1,y:9.5,w:2,d:1.5,h:24};
const mix=(h,k)=>"#"+[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16);return Math.round(k<0?v*(1+k):v+(255-v)*k).toString(16).padStart(2,"0")}).join("");
// "t2:4" is the fifth seat at table 2: the name the server stores.
{const n={};SEATS.forEach(s=>{n[s.z]=n[s.z]||0;s.id=s.z+":"+n[s.z]++})}
/* ---------- the conference on the big screen dresses the bar ---------- */
// Primary and accent colours from Wikipedia's Module:College color/data
// (CC BY-SA 4.0, each entry citing the league's own brand guide). Names and
// colours only, never a mark. A league with no entry there keeps house colours.
const LEAGUES={
 'SEC':['#004b8d','#ffd046','Southeastern Conference'],'BIG TEN':['#0088ce','#ffffff','Big Ten Conference'],'BIG 12':['#ff4438','#c1c5c8','Big 12 Conference'],
 'ACC':['#013ca6','#a5a9ab','Atlantic Coast Conference'],'PAC-12':['#000000','#cccfce','Pac-12 Conference'],'BIG EAST':['#1a427d','#e41c39','Big East Conference'],
 'AMERICAN':['#041e41','#e2231a','American Conference','American Athletic','American Athletic Conference'],'MOUNTAIN WEST':['#4f2d7f','#afafaf','Mountain West Conference'],
 'SUN BELT':['#0a2240','#f6a800','Sun Belt Conference'],'MAC':['#0c2950','#00a363','Mid-American','Mid-American Conference'],'CUSA':['#00263a','#e40046','Conference USA'],
 'A-10':['#cc092f','#ffffff','Atlantic 10 Conference'],'AMERICA EAST':['#201646','#ff4438','Am. East','America East Conference'],'ASUN':['#424449','#f3e500','Atlantic Sun Conference'],
 'BIG SKY':['#005daa','#70cde3','Big Sky Conference'],'BIG SOUTH':['#0082ca','#ef7521','Big South Conference'],'BIG WEST':['#010101','#a2aaad','Big West Conference'],
 'CAA':['#002263','#2c6abb','Coastal Athletic Association'],'HORIZON':[null,null,'Horizon League'],'IVY LEAGUE':['#01563f','#ffffff','Ivy'],
 'MAAC':['#004fa3','#e03a3e','Metro','Metro Conference','Metro Atlantic Athletic Conference'],'MEAC':['#342a7a','#fdbf57','Mid-Eastern Athletic Conference'],
 'MVC':['#003976','#c8102e','Missouri Valley Conference'],'NEC':['#006ba3','#ffffff','Northeast Conference'],'OVC':['#9c243f','#d0a675','Ohio Valley Conference'],
 'PATRIOT':['#15366f','#ed192d','Patriot League'],'SOCON':['#001489','#da291c','Southern Conference'],'SOUTHLAND':['#000000','#c2a553','Southland Conference'],
 'SUMMIT':['#003494','#7e868c','Summit League'],'SWAC':[null,null,'Southwestern Athletic Conference'],'UAC':['#001f5f','#e40032','United Athletic Conference'],'WCC':['#24cad2','#000000','West Coast Conference']};
const LEAGUE_OF=new Map();for(const [k,v] of Object.entries(LEAGUES))[k,...v.slice(2)].forEach(n=>LEAGUE_OF.set(n.toLowerCase(),k));
const rgbOf=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const bright=c=>{const[r,g,b]=rgbOf(c);return(.3*r+.59*g+.11*b)/255},tone=c=>{const v=rgbOf(c);return Math.max(...v)-Math.min(...v)};
// Who plays in which conference this season: the site's own standings, which
// list all of them. The rankings can still carry last season's conferences.
const leagueRows=()=>(g_(()=>DATA.standings)||[]).map(x=>[LEAGUE_OF.get(String(x?.group||'').toLowerCase()),(x?.teams||[]).map(t=>t.name).filter(Boolean)]).filter(x=>x[0]&&x[1].length);
// The league both teams belong to, or '' for a non-conference game. The
// fixture's own record comes first: a short name alone can match the wrong
// school ("Southern" is also the start of Southern Illinois).
function leagueOf(x){
  if(!x)return '';const m=matchFor(x.home,x.away,x.at);
  const side=(t,n)=>LEAGUE_OF.get(String(t?.group||t?.conference||leagueRows().find(x=>x[1].some(r=>r===school(n)))?.[0]||g_(()=>gameConference({name:n}))||'').toLowerCase())||'';
  const h=side(m?.home,x.home);return h&&h===side(m?.away,x.away)?h:'';
}
const PLAIN={name:'',wall:['#17211f','#111917'],glow:'#defa10',core:'#f3ff8a',seat:'#8c332a',key:'#9c3b2a',rug:['#23372c','#d9c9a0','#2f5b45','#d9c9a0','#264a38'],mat:['#1c2417','#2c381c'],bulbs:null};
function dress(name){
  const v=LEAGUES[name];if(!v)return PLAIN;if(!v[0])return {...PLAIN,name};
  // The sign needs a colour that reads as light: the accent if it is a real
  // colour, else the primary, lifted until it glows.
  let glow=tone(v[1])>50?v[1]:tone(v[0])>50?v[0]:v[1];for(let i=0;i<12&&bright(glow)<.5;i++)glow=mix(glow,.12);
  const base=bright(v[0])<.06?'#2a2d33':v[0],k=bright(base)>.3?-.74:-.6,trim=bright(v[1])<.2?'#f4f6ee':v[1];
  return {name,wall:[mix(base,k),mix(base,k-.1)],glow,core:mix(glow,.45),seat:mix(base,-.1),key:base,sofa:base,rug:[mix(base,-.55),trim,mix(base,-.2),trim,mix(base,-.4)],mat:[mix(base,-.6),mix(base,-.35)],bulbs:[glow,'#ffe9c2']};
}
let ROOM=PLAIN;
let flown='';
function redress(){const n=leagueOf(GAME);if(n!==ROOM.name){ROOM=dress(n);dirty=true}const f=wallTeams().join();if(f!==flown){flown=f;dirty=true}}
/* ---------- backdrop ---------- */
let MX=0,MY=0;
function glow(g,x,y,r,rgb,a,sq=1){g.save();g.globalCompositeOperation="lighter";g.translate(x,y);g.scale(1,sq);const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${rgb},${a})`);q.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()}
function car(g,x,y,long,c){const w=long?2.5:1.15,d=long?1.15:2.5,z=-9;poly(g,[iso(x-.1,y-.1,-14),iso(x+w+.2,y-.1,-14),iso(x+w+.2,y+d+.2,-14),iso(x-.1,y+d+.2,-14)],"#0007");
 box(g,x,y,w,d,z,11,mix(c,.12),mix(c,-.25),mix(c,-.45));const a=long?[x+.55,y+.1,1.25,.95]:[x+.1,y+.55,.95,1.25];box(g,...a,z+11,9,mix(c,.2),"#5f7f9c","#3f586f");
 const fx=long?[[x+w,y+.15],[x+w,y+d-.15]]:[[x+.15,y+d],[x+w-.15,y+d]];fx.forEach(p=>{const q=iso(p[0],p[1],z+6);g.fillStyle="#ffe9b0";g.fillRect(q[0]-2,q[1]-2,4,3)});
 const wh=long?[[x+.5,y+d],[x+2,y+d]]:[[x+w,y+.5],[x+w,y+2]];wh.forEach(p=>{const q=iso(p[0],p[1],-11);g.fillStyle="#07090c";g.beginPath();g.ellipse(q[0],q[1],5,6,0,0,7);g.fill();g.fillStyle="#7e8a9a";g.beginPath();g.ellipse(q[0],q[1],2,2.6,0,0,7);g.fill()})}
/* the college town: painted at pixel size, then enlarged so it matches the fans */
const GZ=-14,nt=(c,k=.34)=>"#"+[1,3,5].map((i,n)=>Math.round(parseInt(c.slice(i,i+2),16)*(1-k)+[14,22,56][n]*k).toString(16).padStart(2,"0")).join("");
function outside(g){const c=document.createElement("canvas"),w=W+2*MX+4,h=H+2*MY+4;c.width=Math.ceil(w/PX);c.height=Math.ceil(h/PX);const q=c.getContext("2d");q.setTransform(1/PX,0,0,1/PX,(MX+2)/PX,(MY+2)/PX);town(q);g.save();g.imageSmoothingEnabled=false;g.drawImage(c,-MX-2,-MY-2,c.width*PX,c.height*PX);g.restore()}
function town(g){let s=23;const rn=()=>(s=(s*16807)%2147483647)/2147483647;
 const slab=(a,b,c,d,k,z=GZ)=>poly(g,[iso(a,b,z),iso(c,b,z),iso(c,d,z),iso(a,d,z)],k);
 // lawns and mown stripes
 g.fillStyle=nt("#4f8a4c");g.fillRect(-MX-4,-MY-4,W+2*MX+8,H+2*MY+8);
 for(let i=-40;i<40;i+=2)slab(i,-40,i+1,50,nt("#578f50"));
 for(let i=0;i<520;i++){const p=iso(-24+rn()*60,-24+rn()*60,GZ);g.fillStyle=nt(rn()<.12?"#e8d56a":rn()<.5?"#3f7540":"#6ba35c");g.fillRect(p[0],p[1],3.2,1.7)}
 // streets on every side of the bar
 const walk=nt("#a9a39a"),joint=nt("#8a857d"),road=nt("#4a4f5a",.42),line=nt("#e8d9a0",.2);
 slab(-40,-8.3,50,-1.6,walk);slab(-40,-6.6,50,-3.2,road);
 slab(-40,RD,50,RD+6.6,walk);slab(-40,RD+1.7,50,RD+5,road);slab(RW,-8.3,RW+6.6,50,walk);slab(RW+1.7,-40,RW+5,50,road);slab(-40,RD+1.7,50,RD+5,road);slab(RW+1.6,-6.6,RW+5.1,-3.2,road);
 slab(-1.6,-1.6,RW+1.7,RD+1.7,walk);
 for(let i=-30;i<40;i++){if(i<RW+1.5||i>RW+5)[[RD,RD+1.7],[RD+5,RD+6.6]].forEach(([a,b])=>slab(i,a,i+.06,b,joint));if(i<RD+1.5||i>RD+5)[[RW,RW+1.7],[RW+5,RW+6.6]].forEach(([a,b])=>slab(a,i,b,i+.06,joint))}
 for(let i=-30;i<40;i+=1.6){if((i<RW+1||i>RW+5)&&(i<11.7||i>14.3))slab(i,RD+3.28,i+.8,RD+3.42,line);if((i<RD+1||i>RD+5)&&(i<7.5||i>10.1))slab(RW+3.28,i,RW+3.42,i+.8,line)}
 for(let i=0;i<6;i++){slab(12.6,RD+1.9+i*.52,14.2,RD+2.16+i*.52,nt("#f0ece2",.15));slab(RW+1.9+i*.52,8.4,RW+2.16+i*.52,10,nt("#f0ece2",.15))}
 // campus paths
 const path=nt("#c9a27a");slab(-14,3.2,-1.6,4.3,path);slab(-7.2,-12,-6.2,16,path);slab(2.2,RD+6.6,3.3,40,path);slab(RW+6.6,1.4,40,2.4,path);
 const it=[],add=(x,y,f)=>it.push([x+y,f]);
 const tree=(x,y,k)=>add(x,y,()=>{const[a,b]=iso(x,y,GZ),c=nt(k,.22);g.fillStyle="#0004";g.beginPath();g.ellipse(a+3,b+1,17,8,0,0,7);g.fill();g.fillStyle=nt("#6b4226");g.fillRect(a-3,b-14,6,15);[[0,-24,17,-.32],[-1,-27,15.5,0],[-3,-33,10,.18],[-6,-36,4.5,.38]].forEach(([i,j,r,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.arc(a+i,b+j,r,0,7);g.fill()})});
 const lamp1=(x,y)=>add(x,y,()=>{const[a,b]=iso(x,y,GZ);glow(g,a,b,80,"255,205,130",.38,.5);g.fillStyle="#141822";g.fillRect(a-1.6,b-52,3.2,52);g.fillRect(a-4,b-3,8,3.2);g.fillStyle="#defa10";g.fillRect(a+2,b-42,9,15);g.fillStyle="#10140a";g.fillRect(a+4.5,b-37,4,5);g.fillStyle="#fff1cf";g.fillRect(a-5,b-61,10,9);g.fillStyle="#141822";g.fillRect(a-6.5,b-64,13,3.2);glow(g,a,b-56,34,"255,205,130",.6)});
 const bench=(x,y)=>add(x,y,()=>{box(g,x,y,1.1,.35,GZ,7,nt("#a06d42"),nt("#6b4226"),nt("#4f311c"));box(g,x,y,1.1,.1,GZ+7,8,nt("#b27c4d"),nt("#7a4e2d"),nt("#5c3a20"))});
 // a shop: brick front, lit windows, striped awning and a sign
 const shop=(x,w,h,brick,aw,name)=>add(x+w-9,-9,()=>{const y=-13,d=4.2,Y=y+d,b=nt(brick);box(g,x,y,w,d,GZ,h,nt("#5b5f6b"),b,mix(b,-.3));flat(g,{x,y,w,d},GZ+h,nt("#454955"),.22);box(g,x+.6,y+1,1,.9,GZ+h,12,nt("#9aa1b0"),nt("#7a808e"),nt("#5b5f6b"));
  const F=(a,b1,z,t,c)=>poly(g,[iso(x+a,Y,GZ+t),iso(x+b1,Y,GZ+t),iso(x+b1,Y,GZ+z),iso(x+a,Y,GZ+z)],c);
  F(0,w,h-5,h,mix(b,.25));F(.15,w-.15,48,66,nt("#1d2230",.1));onRight(g,0,0,()=>{});{const[a,c]=iso(x+w/2,Y,GZ+51);g.save();g.transform(1,.5,0,1,a,c);txt(g,name,0,0,D(20),"#ffe9b0","center");g.restore()}
  F(.25,w*.62,6,34,"#ffd98c");F(w*.3,w*.34,6,34,mix(b,-.3));F(w*.7,w-.35,0,34,nt("#3a2112"));F(w*.75,w-.52,14,30,"#ffc766");
  for(let i=0,n=Math.floor(w/1.15);i<n;i++){const a=.35+i*(w-.4)/n;for(let z=74;z<h-18;z+=28){F(a-.06,a+.66,z-3,z,mix(b,.35));F(a,a+.6,z,z+18,rn()<.6?"#ffd27a":nt("#2a3550",.1));F(a+.27,a+.33,z,z+18,mix(b,-.2))}}
  for(let i=0,n=Math.round(w*2);i<n;i++){const a=i*w/n,e=(i+1)*w/n;poly(g,[iso(x+a,Y,GZ+46),iso(x+e,Y,GZ+46),iso(x+e,Y+.75,GZ+36),iso(x+a,Y+.75,GZ+36)],i%2?"#efe6d2":aw)}
  const[p,q]=iso(x+w*.4,Y+1.2,GZ);glow(g,p,q,60,"255,200,110",.3,.5)});
 [[-9,4,112,"#a8604a","#2f7d4a","BOOKS"],[-4.8,3.6,96,"#b98a5a","#c8322f","DINER"],[-1,4.2,124,"#8c4a3c","#335ea8","COFFEE"],[3.4,3.8,100,"#c29a6a","#c8322f","PIZZA"],[7.4,4.4,118,"#9c5442","#7b3f98","RECORDS"],[12,4,98,"#b07a52","#2f7d4a","TACOS"]].forEach(a=>shop(...a));
 [-6,-1.4,3,7.2,11.6,15.2].forEach((x,i)=>i%2?lamp1(x,-7.5):tree(x,-7.6,["#4f9a52","#d98a3a","#c9a23a"][i%3]));
 // campus hall and clock tower
 add(-9,2,()=>{const x=-13,y=-4,w=4.6,d=6.4,h=62,b=nt("#a8543f"),X=x+w,Y=y+d;box(g,x,y,w,d,GZ,h,b,b,mix(b,-.22));const m=x+w/2,z=GZ+h;poly(g,[iso(x,Y,z),iso(X,Y,z),iso(m,Y,z+38)],mix(b,.1));poly(g,[iso(X+.2,y-.1,z-3),iso(X+.2,Y+.2,z-3),iso(m,Y+.2,z+40),iso(m,y-.1,z+40)],nt("#4f6a7d"));
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){const a=y+.4+i*1.02,q=GZ+8+j*26;poly(g,[iso(X,a+.62,q+17),iso(X,a,q+17),iso(X,a,q),iso(X,a+.62,q)],rn()<.6?"#ffd27a":nt("#2a3550",.1))}});
 add(-6.6,7.6,()=>{const x=-9.2,y=5.2,w=1.8,h=112,b=nt("#a8543f"),X=x+w,Y=y+w;box(g,x-.25,y-.25,w+.5,w+.5,GZ,16,nt("#d6c7a8"),nt("#c2b290"),nt("#988a6d"));box(g,x,y,w,w,GZ+16,h,b,mix(b,.05),mix(b,-.25));box(g,x-.12,y-.12,w+.24,w+.24,GZ+16+h,6,nt("#d6c7a8"),nt("#d6c7a8"),nt("#a89878"));
  const z=GZ+22+h,t=iso(x+w/2,y+w/2,z+44);poly(g,[iso(x-.12,Y+.12,z),iso(X+.12,Y+.12,z),t],nt("#5f8294"));poly(g,[iso(X+.12,Y+.12,z),iso(X+.12,y-.12,z),t],nt("#3f5b6b"));
  [[1,x+w/2,Y,.5],[0,X,y+w/2,-.5]].forEach(([k,i,j,sk])=>{const p=iso(i,j,GZ+h-6);g.save();g.transform(1,sk,0,1,p[0],p[1]);g.fillStyle="#3a2112";g.beginPath();g.arc(0,0,15,0,7);g.fill();g.fillStyle="#fff1cf";g.beginPath();g.arc(0,0,12.5,0,7);g.fill();limb(g,0,0,0,-9,2.4,"#241c2c");limb(g,0,0,6,3,2.4,"#241c2c");g.restore();for(let v=0;v<2;v++){const a=k?iso(i,j,GZ+30+v*28):iso(i,j,GZ+30+v*28);g.fillStyle="#ffd27a";g.fillRect(a[0]-3,a[1]-14,6,14)}});const c=iso(X,Y,GZ+h-6);glow(g,c[0],c[1],60,"255,225,150",.3)});
 // trees, lamps and benches
 [[-3.2,-.6,"#4f9a52"],[-3,2.2,"#d98a3a"],[-3.1,6,"#4f9a52"],[-3.4,9.4,"#c9a23a"],[-5,-1.6,"#c9a23a"],[-5.2,5.6,"#4f9a52"],[-5.4,9.3,"#d98a3a"],[-10.5,9.5,"#4f9a52"],[-13,7,"#d98a3a"],[-8.2,10,"#c9a23a"],[-12,12,"#4f9a52"]].forEach(a=>tree(...a));lamp1(-4.4,2.7);lamp1(-4.6,7.6);
 const py=RD+7.5,px=RW+7.5;[[-6,"#4f9a52"],[-2.6,"#d98a3a"],[.8,"#4f9a52"],[4.8,"#c9a23a"],[8.2,"#4f9a52"],[11.8,"#d98a3a"]].forEach(([x,c])=>{tree(x,py,c);tree(x+1.6,py+2.6,"#4f9a52")});[[-5.5,"#c9a23a"],[-1.5,"#4f9a52"],[3.6,"#d98a3a"],[7.4,"#4f9a52"],[11,"#c9a23a"]].forEach(([y,c])=>{tree(px,y,c);tree(px+2.6,y+1.6,"#4f9a52")});
 [-3.8,2.8,9.8].forEach(x=>lamp1(x,RD+5.6));[-3,2,9.2].forEach(y=>lamp1(RW+5.6,y));bench(5.8,RD+5.9);bench(-1.6,RD+5.9);
 // parked cars and a food truck
 add(4,RD+4,()=>car(g,3.4,RD+3.6,true,nt("#c8322f",.2)));add(9,RD+4,()=>car(g,8.2,RD+3.6,true,nt("#e6a21f",.2)));add(-4,RD+4,()=>car(g,-3.6,RD+3.6,true,nt("#e7edf4",.25)));
 add(RW+4,1,()=>{const x=RW+3.5,y=3.4;box(g,x,y,1.35,3.1,-9,34,nt("#f4f1e6",.15),nt("#e6dfcb",.2),nt("#bfb79f",.2));box(g,x+.08,y+3.1,1.2,.8,-9,20,nt("#c8322f",.15),nt("#8fb3d0",.3),nt("#8c2a28",.2));const X=x+1.35;poly(g,[iso(X,y+2.6,18),iso(X,y+.5,18),iso(X,y+.5,3),iso(X,y+2.6,3)],"#ffd98c");for(let i=0;i<6;i++)poly(g,[iso(X,y+.45+(i+1)*.37,23),iso(X,y+.45+i*.37,23),iso(X+.5,y+.45+i*.37,17),iso(X+.5,y+.45+(i+1)*.37,17)],i%2?"#efe6d2":"#c8322f");[[x+.7,y+3.9],[x+1.35,y+.6],[x+1.35,y+2.9]].forEach(p=>{const q=iso(p[0],p[1],-11);g.fillStyle="#07090c";g.beginPath();g.ellipse(q[0],q[1],5,6,0,0,7);g.fill()})});
 add(RW+4,10,()=>car(g,RW+3.6,11,false,nt("#335ea8",.15)));
 it.sort((a,b)=>a[0]-b[0]).forEach(i=>i[1]());
 g.fillStyle="#0b123055";g.fillRect(-MX-4,-MY-4,W+2*MX+8,H+2*MY+8)}
/* neighbors strolling past on the sidewalk */
let passers=null;
function stroll(g,now){if(calm)return;if(!passers)passers=[[["#5b6577","#8a94a6"],0,1],[["#6d5a4a","#a08a74"],9,-1],[["#4d5f58","#7f948b"],16,1],[["#645a72","#968ba6"],5,-1]].map(([cl,o,v],i)=>({...mk("walker"+i,null),cl,o,v,side:i>1}));
 g.save();g.translate(0,14);passers.forEach(p=>{let k=(now/1000*.8+p.o)%30;if(p.v<0)k=30-k;k-=8;const q=.55+(p.v>0?.5:0);p.path=[1];if(p.side){p.x=RW+q;p.y=k;p.dir=p.v>0?1:3}else{p.x=k;p.y=RD+q;p.dir=p.v>0?0:2}});passers.sort((a,b)=>a.x+a.y-b.x-b.y).forEach(p=>person(g,p,now));g.restore()}
/* ---------- extra furniture ---------- */
const flat=(g,b,z,c,m=.08)=>poly(g,[iso(b.x+m,b.y+m,z),iso(b.x+b.w-m,b.y+m,z),iso(b.x+b.w-m,b.y+b.d-m,z),iso(b.x+m,b.y+b.d-m,z)],c);
const shade=(g,b,k=.28)=>poly(g,[iso(b.x-.06,b.y-.06),iso(b.x+b.w+k,b.y-.06),iso(b.x+b.w+k,b.y+b.d+k),iso(b.x-.06,b.y+b.d+k)],"#0005");
function couch(g,b){const q=ROOM.sofa,[A,Bk,C,T,P]=q?[mix(q,-.2),mix(q,-.45),mix(q,-.58),mix(q,-.06),mix(q,-.12)]:["#3d7a55","#28543a","#1f422e","#4c9067","#478c62"];box(g,b.x,b.y,b.w,.28,0,30,T,Bk,C);box(g,b.x,b.y+.28,b.w,b.d-.28,0,13,A,Bk,C);for(let i=0;i<3;i++)flat(g,{x:b.x+.3+i*.84,y:b.y+.3,w:.82,d:b.d-.3},13.6,P,.05);box(g,b.x,b.y,.28,b.d,0,20,T,Bk,C);box(g,b.x+b.w-.28,b.y,.28,b.d,0,20,T,Bk,C);
 [[b.x+.5,"#c8322f"],[b.x+b.w-.75,"#e6a21f"]].forEach(([x,c])=>box(g,x,b.y+.3,.4,.16,13,9,mix(c,.2),c,mix(c,-.3)))}
function coffee(g,b){box(g,b.x+.15,b.y+.12,b.w-.3,b.d-.24,0,10,"#2a190f","#2a190f","#1c110a");box(g,b.x,b.y,b.w,b.d,10,4,"#8a5a34","#5c3a20","#472b17");flat(g,b,14.3,"#9c6a43",.06);mug(g,b.x+.35,b.y+.4,14);
 const[x,y]=iso(b.x+1,b.y+.35,14);poly(g,[[x-9,y-9],[x+9,y-9],[x+6,y+3],[x-6,y+3]],"#e7edf4");for(let i=0;i<3;i++)poly(g,[[x-7+i*5,y-9],[x-4+i*5,y-9],[x-3+i*4,y+3],[x-5+i*4,y+3]],"#c8322f");g.fillStyle="#ffe9a8";[-7,-3,1,5].forEach((a,i)=>{g.beginPath();g.arc(x+a+1,y-10-(i%2)*2,3.2,0,7);g.fill()})}
function foos(g,b){[[.08,.08],[b.w-.2,.08],[.08,b.d-.2],[b.w-.2,b.d-.2]].forEach(([i,j])=>box(g,b.x+i,b.y+j,.12,.12,0,18,"#15100d","#15100d","#0c0907"));box(g,b.x,b.y,b.w,b.d,16,13,"#6b4226","#7a4e2d","#5a381f");flat(g,b,29.2,"#2f7d4a",.12);const m=(a,z)=>iso(b.x+a,b.y+b.d/2,z);g.strokeStyle="#ffffff99";g.lineWidth=1;const[a,c]=m(b.w/2,29.4);g.beginPath();g.ellipse(a,c,8,4,0,0,7);g.stroke()}
function foosLive(g,b,now){for(let i=0;i<5;i++){const x=b.x+.3+i*.3,o=calm?0:Math.sin(now/210+i*1.9)*.13,p=iso(x,b.y-.18+o,33),q=iso(x,b.y+b.d+.18+o,33);limb(g,p[0],p[1],q[0],q[1],1.6,"#c9ced6");for(let j=0;j<3;j++){const r=iso(x,b.y+.25+j*.22+o,33);g.fillStyle=i%2?"#4c8dff":"#ff5a4d";g.fillRect(r[0]-1.8,r[1]-3,3.6,7)}}
 const t=calm?0:now/500,r=iso(b.x+.9+Math.sin(t*1.7)*.6,b.y+.45+Math.sin(t*2.9)*.25,31);g.fillStyle="#fff";g.fillRect(r[0]-1.5,r[1]-1.5,3,3)}
function plant(g,b){box(g,b.x,b.y,b.w,b.d,0,15,"#3a2112","#a8522c","#7e3b1f");const[x,y]=iso(b.x+b.w/2,b.y+b.d/2,15);[[-15,-17],[-9,-29],[0,-35],[9,-28],[15,-16],[-5,-15],[6,-14]].forEach(([a,c],i)=>{g.fillStyle=["#2f7d4a","#3f9a5c","#256a3d"][i%3];g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+a*.25-5,y+c*.7,x+a,y+c);g.quadraticCurveTo(x+a*.7+5,y+c*.4,x,y);g.fill()})}
function trophies(g,b){box(g,b.x,b.y,b.w,b.d,0,42,"#5d3c25","#3b2414","#4a2e1c");const X=b.x+b.w,q=(a,c,z,h,k)=>poly(g,[iso(X,c,z+h),iso(X,a,z+h),iso(X,a,z),iso(X,c,z)],k);q(b.y+.12,b.y+b.d-.12,10,28,"#ffcf87");q(b.y+.12,b.y+b.d-.12,6,4,"#2a190f");
 for(let i=0;i<5;i++){const[x,y]=iso(X,b.y+b.d-.38-i*.46,11);const c=i%2?"#cfd6de":"#e6a21f",k=mix(c,-.3);g.fillStyle=k;g.fillRect(x-4,y-3,8,3);g.fillRect(x-1.2,y-8,2.4,5);g.fillStyle=c;g.fillRect(x-4,y-17,8,8);g.fillRect(x-6.5,y-16,2.5,4);g.fillRect(x+4,y-16,2.5,4);g.fillStyle="#ffffffaa";g.fillRect(x-2.5,y-16,1.8,5)}}
function juiceBits(g){const[x,y]=iso(13.3,2.6,40);[0,1,2].forEach(i=>{const a=x-10+i*9,b=y-4+i*4.5;g.fillStyle="#c9ced6";g.fillRect(a,b-15,3,15);g.fillRect(a-1,b-15,6,3);g.fillStyle=["#c8322f","#e6a21f","#2f7d4a"][i];g.fillRect(a-.5,b-23,4,9)})}
const COUCH={x:11.95,y:5.4,w:3.1,d:.85,h:34,draw:couch},COFFEE={x:12.6,y:7.3,w:1.7,d:.7,h:34,draw:coffee},FOOS={x:5.4,y:10.2,w:1.8,d:.9,h:34,draw:foos,live:foosLive},CASE={x:.12,y:1.2,w:.5,d:2.5,h:46,draw:trophies};
const PLANTS=[[15.3,4.4],[7.85,.35],[.25,11.3],[15.35,8.6]].map(([x,y])=>({x,y,w:.45,d:.45,h:58,draw:plant}));
TABLES.forEach(t=>Object.assign(t,{w:TWID,d:TDEP,draw:(g,b)=>table(g,b),live:(g,b,n)=>candle(g,b,n)}));COUNTER.draw=g=>{counter(g);juiceBits(g)};JUKE.draw=g=>juke(g);JUKE.live=(g,b,n)=>jukeLive(g,b,n);HOOP.draw=g=>hoops(g);HOOP.top=130;
const SOLID=[...TABLES,COUNTER,JUKE,HOOP,COUCH,COFFEE,FOOS,CASE,...PLANTS];
const BLOCK=[...SOLID,{x:8.2,y:0,w:7.8,d:2.4}];
const blocked=(x,y)=>x<.45||y<.45||x>RW-.35||y>RD-.35||BLOCK.some(b=>x>b.x-.28&&x<b.x+b.w+.28&&y>b.y-.28&&y<b.y+b.d+.28);
/* ---------- people ---------- */
const SK={1:'#fbdcc0',2:'#f3c9a5',3:'#d9a06f',4:'#a86f45',5:'#7a4a2c',6:'#573320'};
const HR={black:'#3f3950',brown:'#6e4226',auburn:'#ad5a2c',blond:'#e4b954',silver:'#9aa1b0',red:'#c8322f',blue:'#3f7fd0'};
// Every choice, in the order the locker shows it. The server holds the same
// lists (api/_lounge.js) and refuses anything else.
const LOOKS={
 style:{spiky:'Spiky',curls:'Curls',long:'Long',buzz:'Buzz cut',bun:'Bun',cap:'Team cap',beanie:'Beanie',headband:'Headband',bucket:'Bucket hat',cowboy:'Cowboy hat',helmet:'Football helmet',crown:'Crown'},
 kit:{plain:'Plain',stripe:'Stripe',number:'Number',sleeves:'Sleeves',sash:'Sash',hoops:'Hoops',varsity:'Varsity jacket',tux:'Tuxedo',gold:'Gold jersey'},
 extra:{none:'Nothing',glasses:'Glasses',paint:'Face paint',beard:'Beard',shades:'Shades',scarf:'Team scarf',headphones:'Headphones',chain:'Gold chain',cape:'Team cape'},
 pet:{none:'No pup',brown:'Brown pup',gray:'Gray pup',golden:'Golden pup'},
 hair:{black:'Black',brown:'Brown',auburn:'Auburn',blond:'Blond',silver:'Silver',red:'Red',blue:'Blue'},
 skin:{1:'Tone 1',2:'Tone 2',3:'Tone 3',4:'Tone 4',5:'Tone 5',6:'Tone 6'}};
const LOUNGE_UNLOCKS={
  "style:cap": { level: 1 }, "style:beanie": { level: 2 }, "style:headband": { level: 3 },
  "style:bucket": { level: 5 }, "style:cowboy": { level: 8 }, "style:helmet": { level: 12 }, "style:crown": { level: 30 },
  "kit:sleeves": { level: 1 }, "kit:sash": { level: 2 }, "kit:hoops": { level: 4 },
  "kit:varsity": { level: 7 }, "kit:tux": { level: 15 }, "kit:gold": { level: 30 },
  "extra:shades": { level: 2 }, "extra:scarf": { level: 4 }, "extra:headphones": { level: 6 },
  "extra:chain": { level: 10 }, "extra:cape": { level: 19 },
  "pet:brown": { level: 5 }, "pet:gray": { level: 10 }, "pet:golden": { level: 30 },
};
const NUMBERS_OFF=[69,88];
const LOOK_KEYS=['style','hair','skin','extra','kit','pet'];
// A fan who has not picked a look yet gets a steady one from their id, made of
// open items only.
function looksFor(seedText){
  let h=7;for(const c of String(seedText||'fan'))h=(h*31+c.charCodeAt(0))>>>0;
  const pick=list=>{h=(h*16807+11)%2147483647;return list[h%list.length]};
  return {style:pick(['spiky','curls','long','buzz','bun']),hair:pick(['black','brown','auburn','blond']),skin:pick(['1','2','3','4','5','6']),extra:'none',kit:pick(['plain','stripe','number']),pet:'none',num:1+h%68};
}
const cleanLook=l=>l&&LOOK_KEYS.every(k=>LOOKS[k][l[k]]!=null)&&Number.isInteger(Number(l.num))&&l.num>=0&&l.num<=99&&!NUMBERS_OFF.includes(Number(l.num))?{...Object.fromEntries(LOOK_KEYS.map(k=>[k,String(l[k])])),num:Number(l.num)}:null;
const mk=(name,team,o={})=>({name,team,look:looksFor(name),x:0,y:0,dir:0,path:[],seat:null,ph:(name.length*1.7)%9,...o});
const sully=mk('Sully',null,{x:11.2,y:1.35,dir:1,staff:1,look:{style:'spiky',hair:'silver',skin:'2',extra:'none',kit:'plain',pet:'none',num:1}});
const dot=mk('Dot',null,{x:7.4,y:7.2,dir:0,staff:1,tray:1,look:{style:'long',hair:'auburn',skin:'3',extra:'none',kit:'plain',pet:'none',num:2}});
const me=mk('You',null,{x:14.4,y:10.5,dir:1,me:1});
let regulars=[],people=[sully,dot,me];
const cols=p=>p.staff?['#1c2417','#defa10']:p.cl||teamCols(p.team)||HOUSE;
let zone='';
const zoneOf=p=>p.staff?'':p.seat?p.seat.z:'';

/* ---------- walking ---------- */
const G=.5,GW=RW/G,GD=RD/G;
function clear(a,b){const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.12);for(let i=1;i<n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true}
function route(a,b){
 if(clear(a,b))return[b];
 const id=(i,j)=>j*GW+i,ctr=(i,j)=>({x:(i+.5)*G,y:(j+.5)*G}),cl=(v,m)=>Math.max(0,Math.min(m-1,v|0));
 const near=q=>{let best=null,bd=1e9;for(let j=0;j<GD;j++)for(let i=0;i<GW;i++){const c=ctr(i,j),d=Math.hypot(c.x-q.x,c.y-q.y);if(d<bd&&!blocked(c.x,c.y)&&(d>2||clear(q,c))){bd=d;best=[i,j]}}return best};
 const s=near(a),e=near(b);if(!s||!e)return[];
 const dist={[id(...s)]:0},prev={},open=[[0,...s]],done={};
 while(open.length){let k=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[k][0])k=i;const[,i,j]=open.splice(k,1)[0],me0=id(i,j);if(done[me0])continue;done[me0]=1;if(i===e[0]&&j===e[1])break;
  for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++){if(!dx&&!dy)continue;const u=i+dx,v=j+dy;if(u<0||v<0||u>=GW||v>=GD)continue;const c=ctr(u,v);if(blocked(c.x,c.y)||!clear(ctr(i,j),c))continue;const nd=dist[me0]+Math.hypot(dx,dy),q=id(u,v);if(!(q in dist)||nd<dist[q]){dist[q]=nd;prev[q]=[i,j];open.push([nd+Math.hypot(u-e[0],v-e[1]),u,v])}}}
 let c=e,pts=[b,ctr(...e)];while(prev[id(...c)]){c=prev[id(...c)];pts.push(ctr(...c))}pts.reverse();
 const out=[];let at=a,i=0;while(i<pts.length){let k=i;for(let n=pts.length-1;n>i;n--)if(clear(at,pts[n])){k=n;break}out.push(pts[k]);at=pts[k];i=k+1}return out}
function stand(p){if(p.seat){p.seat.by=null;if(p.seat.sofa){p.x=p.seat.ax;p.y=p.seat.ay}p.seat=null;if(p===me)setZone()}}
function walk(p,x,y,then){stand(p);p.path=route(p,{x,y});p.then=then||null;kick()}
function sitAt(p,s){if(s.by===p)return;walk(p,s.ax||s.x,s.ay||s.y,()=>{if(s.by)return;s.by=p;p.seat=s;p.x=s.x;p.y=s.y;p.dir=s.dir;if(p===me){setZone();tookSeat(s)}})}
function face(p,dx,dy){p.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?0:2):(dy>0?1:3)}
const keys={};
function move(dt){
 let kx=0,ky=0;if(keys.ArrowUp){kx--;ky--}if(keys.ArrowDown){kx++;ky++}if(keys.ArrowLeft){kx--;ky++}if(keys.ArrowRight){kx++;ky--}
 me.keyed=false;
 if(kx||ky){stand(me);me.path=[];me.then=null;const m=Math.hypot(kx,ky),nx=me.x+kx/m*3.4*dt,ny=me.y+ky/m*3.4*dt;face(me,kx,ky||kx);if(!blocked(nx,me.y))me.x=nx;if(!blocked(me.x,ny))me.y=ny;me.keyed=true}
 (pup?[...people,dog,pup]:[...people,dog]).forEach(p=>{if(!p.path.length)return;let left=(p===me?3.4:1.7)*dt;while(left>0&&p.path.length){const q=p.path[0],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>.02)face(p,dx,dy);if(d<=left){p.x=q.x;p.y=q.y;p.path.shift();left-=d}else{p.x+=dx/d*left;p.y+=dy/d*left;left=0}}
  if(!p.path.length&&p.then){const f=p.then;p.then=null;f()}})}
/* ---------- drawing helpers ---------- */
function poly(g,pts,fill){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=fill;g.fill()}
function box(g,x,y,w,d,z,h,top,l,r){const X=x+w,Y=y+d,Z=z+h;
 poly(g,[iso(x,Y,Z),iso(X,Y,Z),iso(X,Y,z),iso(x,Y,z)],l);poly(g,[iso(X,Y,Z),iso(X,y,Z),iso(X,y,z),iso(X,Y,z)],r);poly(g,[iso(x,y,Z),iso(X,y,Z),iso(X,Y,Z),iso(x,Y,Z)],top)}
/* draw flat art on a wall: right wall runs along x, left wall runs along y */
function onRight(g,x,z,fn){const[a,b]=iso(x,0,z);g.save();g.transform(1,.5,0,1,a,b);fn(g);g.restore()}
function onLeft(g,y,z,fn){const[a,b]=iso(0,y,z);g.save();g.transform(1,-.5,0,1,a,b);fn(g);g.restore()}
const rr=(g,x,y,w,h,r,f)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=f;g.fill()};
const txt=(g,s,x,y,f,c,al="left")=>{g.font=f;g.fillStyle=c;g.textAlign=al;g.fillText(s,x,y)};
const D=(n,w=700)=>`${w} ${n}px "Barlow Condensed","Arial Narrow",sans-serif`,M=n=>`600 ${n}px "JetBrains Mono",monospace`,S=(n,w=500)=>`${w} ${n}px Inter,system-ui,sans-serif`;
const MOODS={"Game night":"255,176,92","Rivalry":"255,96,84","Late night":"96,150,255"};let mood=MOODS[store.get("mood")]?store.get("mood"):"Game night";
/* text that must fit a width: the size steps down until it does */
const fit=(g,s,x,y,w,n,c,al)=>{while(n>8&&(g.font=D(n),g.measureText(s).width>w))n--;txt(g,s,x,y,D(n),c,al)};
function pool(g,x,y,r,a,rgb){if(rgb){const q=iso(x,y);return glow(g,q[0],q[1],r,rgb,a,.5)}const[sx,sy]=iso(x,y);g.save();g.globalCompositeOperation="lighter";g.translate(sx,sy);g.scale(1,.5);const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${MOODS[mood]},${a})`);q.addColorStop(1,`rgba(${MOODS[mood]},0)`);g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()}
/* ---------- the still part of the room, drawn once ---------- */
function still(g){
 outside(g);
 // floor planks
 const wood=["#3b2619","#422b1c","#36221699","#472f1f"];
 poly(g,[iso(0,0),iso(RW,0),iso(RW,RD),iso(0,RD)],"#38241a");
 for(let y=0;y<RD*2;y++){let x=-(y*1.7%3);let k=y;while(x<RW){const a=Math.max(0,x),b=Math.min(RW,x+3);if(b>a)poly(g,[iso(a,y/2+.02),iso(b-.03,y/2+.02),iso(b-.03,y/2+.48),iso(a,y/2+.48)],wood[(k*7+(x|0)+9)%4]);x+=3;k++}}
 // floor edge
 poly(g,[iso(0,RD),iso(RW,RD),iso(RW,RD,-14),iso(0,RD,-14)],"#21140d");poly(g,[iso(RW,RD),iso(RW,0),iso(RW,0,-14),iso(RW,RD,-14)],"#190f0a");
 // shade where the floor meets the walls
 [.9,.5,.25].forEach(k=>{poly(g,[iso(0,0),iso(RW,0),iso(RW,k),iso(0,k)],"#0003");poly(g,[iso(0,0),iso(k,0),iso(k,RD),iso(0,RD)],"#0003")});
 // painted key by the hoop, round rug by the couch
 const onFloor=(x,y,fn)=>{const[a,b]=iso(x,y);g.save();g.transform(1,.5,-1,.5,a,b);fn();g.restore()};
 onFloor(2.1,9.5,()=>{g.fillStyle=ROOM.key+"99";g.fillRect(0,0,84,48);g.strokeStyle="#ffffffaa";g.lineWidth=2;g.strokeRect(0,0,84,48);g.beginPath();g.arc(84,24,20,-Math.PI/2,Math.PI/2);g.stroke()});
 onFloor(13.45,7.15,()=>{[74,68,63,44,40].forEach((r,i)=>{g.fillStyle=ROOM.rug[i];g.beginPath();g.arc(0,0,r,0,7);g.fill()})});
 // rug at the door
 poly(g,[iso(13.2,9.7),iso(15.6,9.7),iso(15.6,11.5),iso(13.2,11.5)],ROOM.mat[0]);poly(g,[iso(13.35,9.85),iso(15.45,9.85),iso(15.45,11.35),iso(13.35,11.35)],ROOM.mat[1]);
 {const[a,b]=iso(14.4,10.6);g.save();g.transform(1,.5,-1,.5,a,b);fit(g,ROOM.name||"MATCHDAY",0,6,66,17,ROOM.glow,"center");g.restore()}
 // walls
 poly(g,[iso(0,0,WALL),iso(RW,0,WALL),iso(RW,0),iso(0,0)],ROOM.wall[0]);poly(g,[iso(0,RD,WALL),iso(0,0,WALL),iso(0,0),iso(0,RD)],ROOM.wall[1]);
 poly(g,[iso(0,0,34),iso(RW,0,34),iso(RW,0),iso(0,0)],"#4a2e1c");poly(g,[iso(0,RD,34),iso(0,0,34),iso(0,0),iso(0,RD)],"#38220f");
 for(let i=0;i<RW;i++)poly(g,[iso(i+.12,0,29),iso(i+.88,0,29),iso(i+.88,0,6),iso(i+.12,0,6)],"#583822");
 for(let i=0;i<RD;i++)poly(g,[iso(0,i+.88,29),iso(0,i+.12,29),iso(0,i+.12,6),iso(0,i+.88,6)],"#432a16");
 poly(g,[iso(0,0,WALL+6),iso(RW,0,WALL+6),iso(RW,0,WALL),iso(0,0,WALL)],"#5d3c25");poly(g,[iso(0,RD,WALL+6),iso(0,0,WALL+6),iso(0,0,WALL),iso(0,RD,WALL)],"#472c18");
 if(ROOM.name)[[0,0,RW,0],[0,RD,0,0]].forEach(([a,b,c,d])=>poly(g,[iso(a,b,38),iso(c,d,38),iso(c,d,34),iso(a,b,34)],ROOM.glow));
 // back bar: lit shelves of soda and mugs
 onRight(g,8.7,112,g=>{rr(g,0,0,206,82,3,"#2a190f");const q=g.createLinearGradient(0,0,0,82);q.addColorStop(0,"#ffcf87");q.addColorStop(1,"#a8622a");rr(g,5,5,196,72,2,q);
  const C=["#c8322f","#2f7d4a","#e6a21f","#335ea8","#f2ead8","#7b3f98"];for(let s=0;s<3;s++){const by=27+s*24;for(let i=0;i<15;i++){const x=10+i*12.8;if((i+s)%4===3){rr(g,x,by-10,8,10,1,"#fff6e2");g.strokeStyle="#fff6e2";g.lineWidth=1.4;g.beginPath();g.arc(x+9,by-5,2.6,-1.5,1.5);g.stroke()}else{const c=C[(i*5+s*2)%6];rr(g,x,by-12,7,12,1.5,c);rr(g,x+2,by-17,3,6,1,c);rr(g,x,by-8,7,3,0,"#ffffffaa")}}g.fillStyle="#3a2112";g.fillRect(5,by,196,3)}});
 onRight(g,8.7,150,g=>{g.save();const sign=(ROOM.name||"MATCHDAY")+" LOUNGE";g.shadowColor=ROOM.glow;g.shadowBlur=16;fit(g,sign,103,24,204,31,ROOM.core,"center");fit(g,sign,103,24,204,31,ROOM.glow,"center");g.restore()});
 // leaders board
 onLeft(g,4.5,140,g=>{rr(g,0,0,112,92,3,"#5d3c25");rr(g,4,4,104,84,2,"#0c1118");txt(g,"PICK 'EM LEADERS",56,19,D(14),"#b4d62c","center");if(!LEADERS.length)txt(g,"Season starts here",56,54,S(10),"#94a0b0","center");LEADERS.slice(0,4).forEach((r,i)=>{let n=r.name;g.font=S(10);while(n.length>3&&g.measureText(n).width>66)n=n.slice(0,-1);txt(g,n,10,36+i*15,S(10),"#e7edf4");txt(g,String(r.points),102,36+i*15,M(10),"#2bb366","right")})});
 // flags: they fill the wall between the hoop and the leaders board
 {const T=wallTeams(),cols=T.length>12?4:T.length>8?3:2,rows=Math.ceil(T.length/cols)||1,gap=3,fw=(146-gap*(cols-1))/cols,fh=Math.min(28,(80-gap*(rows-1))/rows);
  onLeft(g,9.2,157,g=>T.forEach((t,i)=>{const c=flagCols(t),r=i/cols|0,left=T.length-r*cols,x=(i%cols)*(fw+gap)+(left<cols?(cols-left)*(fw+gap)/2:0),y=r*(fh+gap);
   poly(g,[[x,y],[x+fw,y+fh*.08],[x+fw,y+fh*.92],[x,y+fh]],c[0]);g.globalAlpha=.4;g.strokeStyle=c[1];g.lineWidth=.7;g.stroke();g.globalAlpha=1;g.fillStyle=c[1];g.fillRect(x,y,2.5,fh);
   let n=school(t).toUpperCase();const z=Math.min(15,fh*.72),room=fw-8;g.font=D(Math.min(cols>2?11:9,z));if(cols>3||g.measureText(n).width>room)n=teamColors(t)?.abbr||n;fit(g,n,x+2.5+(fw-2.5)/2,y+fh/2+z*.36,room,z,c[1],"center")}))}
 // hoop board
 onLeft(g,11.2,146,g=>{rr(g,0,0,62,56,3,"#e7edf4");g.strokeStyle="#c8322f";g.lineWidth=2.5;g.strokeRect(20,20,22,18);g.strokeRect(3,3,56,50)});
 // light from the screen and the sign
 pool(g,2.8,1.3,130,.3,"60,110,190");pool(g,6,1.3,130,.32,"230,110,20");{const[a,b]=iso(11.9,0,150);glow(g,a,b,170,ROOM.name?rgbOf(ROOM.glow).join(","):"190,220,20",.2,.7)}{const[a,b]=iso(0,2.7,150);glow(g,a,b,90,"255,200,120",.22)}
 pool(g,13.5,6.9,130,.3);pool(g,6.3,10.6,100,.24);
 // light on the floor
 TABLES.forEach(t=>pool(g,t.x+TWID/2,t.y+TDEP/2,120,.34));pool(g,11.8,3.6,170,.26);pool(g,4.4,1.2,150,.16);pool(g,2,10.4,90,.2);pool(g,14.4,10.6,80,.14);
}
/* ---------- what the room shows, read from the site's own data ---------- */
let LEADERS=[],PENNANTS=[],GAME=null;
const g_=(n)=>{try{return n()}catch(e){return undefined}};
// The flags: every team in the conference on the big screen. The regular bar
// flies the teams fans here picked, then the top of the rankings.
// A flag's name is read from across the room, so two close shades swap the
// lettering for plain white or black.
const lum=c=>rgbOf(c).reduce((a,v,i)=>{v/=255;return a+[.2126,.7152,.0722][i]*(v<=.03928?v/12.92:((v+.055)/1.055)**2.4)},0),contrast=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function flagCols(t){const c=teamCols(t)||HOUSE;if(!c.every(x=>/^#[0-9a-f]{6}$/i.test(x))||contrast(c[0],c[1])>=4.5)return c;return [c[0],contrast(c[0],'#ffffff')>=contrast(c[0],'#101418')?'#ffffff':'#101418']}
function wallTeams(){
  const t=currentSportKey()==='ncaam'?g_(()=>MATCHDAY_NCAAM_RANKINGS):g_(()=>MATCHDAY_CFB_RANKINGS),rows=t?.rankings||t?.top25||[];
  const now=ROOM.name&&leagueRows().find(x=>x[0]===ROOM.name);if(now)now[1].forEach(n=>_school.set(n,n));if(now)return [...new Set(now[1])].sort((a,b)=>a.localeCompare(b)).slice(0,20);
  const home=ROOM.name?rows.filter(r=>LEAGUE_OF.get(String(r.conference||'').toLowerCase())===ROOM.name).map(r=>r.name):[];
  return home.length?home.sort((a,b)=>a.localeCompare(b)).slice(0,20):[...new Set([...PENNANTS,...rows.map(r=>r.name)])].slice(0,12);
}
function ranksOf(sport){
  const t=sport==='ncaam'?g_(()=>MATCHDAY_NCAAM_RANKINGS):g_(()=>MATCHDAY_CFB_RANKINGS),m=new Map();
  (t?.rankings||t?.top25||[]).forEach(r=>m.set(r.name,Number(r.rank)));return m;
}
// The live score of a game, or null. It reads the site's own live board
// (liveScore in app-1-core.js), so it follows the same scores as the game cards.
const matchFor=(home,away,at)=>(g_(()=>DATA.matches)||[]).find(m=>Math.abs(kickMs(m)-at)<18*3600e3&&bbNameMatches(m.home?.name,home)&&bbNameMatches(m.away?.name,away));
function liveFor(home,away,at){
  const m=matchFor(home,away,at);
  return m?liveScore(m):null;
}
// The next big game of the sport the site is on. A game in progress stays up;
// a graded result shows for two days when nothing is close.
function bigGame(now=Date.now()){
  const sport=currentSportKey()==='ncaam'?'ncaam':'ncaaf',rank=ranksOf(sport),r=n=>rank.get(n)||200;
  const at=x=>Date.parse(x.kickoff||x.starts_at);
  const picks=(g_(()=>MATCHDAY_TRDLAB_PICKS)||[]).filter(p=>p.sport===sport&&at(p)>now-4*3600e3&&at(p)<now+8*86400e3&&p.model_pct!=null);
  const week=g_(()=>MATCHDAY_TRDLAB_GAME_OF_THE_WEEK),gw=week?.available?week.game:null;
  const best=l=>l.slice().sort((a,b)=>r(a.home)+r(a.away)-r(b.home)-r(b.away)||at(a)-at(b))[0];
  const named=gw&&picks.find(p=>p.home===gw.home?.team&&p.away===gw.away?.team);
  // In March and bowl season the top matchup can be a week off: tonight's best
  // game is worth more on a bar screen than one six days away.
  const soon=picks.filter(p=>at(p)<now+36*3600e3);
  const asGame=p=>{const L=liveFor(p.home,p.away,at(p)),x={sport,state:at(p)<now?'IN PLAY':'NEXT UP',home:p.home,away:p.away,at:at(p),pick:p.pick_name,pct:p.model_pct,market:p.market_pct};
    if(L){x.hs=Number(L.home);x.as=Number(L.away);x.state=L.final?'FINAL':'LIVE';x.clock=L.label;x.hit=(x.pick===x.home)===(x.hs>x.as)}return x};
  const playing=best(soon.filter(p=>{const L=liveFor(p.home,p.away,at(p));return L&&!L.final}));if(playing)return asGame(playing);
  // A game under way when the picks are refreshed drops off that list, but it
  // is still on: a live game always beats an old final.
  const place=n=>{for(const [k,v] of rank)if(bbNameMatches(n,k))return v;return 200};
  const live=(g_(()=>DATA.matches)||[]).map(m=>({m,L:liveScore(m)})).filter(x=>x.L&&!x.L.final)
    .map(x=>({...x,w:place(x.m.home.name)+place(x.m.away.name)})).sort((a,b)=>a.w-b.w||kickMs(a.m)-kickMs(b.m))[0];
  // Fixture names carry no nickname, so "Michigan State" is not cut to "Michigan".
  if(live)[live.m.home.name,live.m.away.name].forEach(n=>_school.set(n,n));
  if(live)return {sport,state:'LIVE',home:live.m.home.name,away:live.m.away.name,at:kickMs(live.m),hs:Number(live.L.home),as:Number(live.L.away),clock:live.L.label};
  const next=soon.find(p=>p===named)||best(soon)||named||best(picks);
  const graded=(g_(()=>MATCHDAY_TRDLAB_SCORECARD)?.sports?.[sport]?.recent||[]).filter(x=>x.score&&/ at | vs\.? /.test(x.event_name||'')).map(x=>{
    const[away,home]=x.event_name.split(/ at | vs\.? /),[hs,as]=String(x.score).split(/[–-]/).map(Number);
    return {home,away,hs,as,at:at(x),pick:x.selection,pct:x.probability_pct,market:x.market_probability_pct,hit:x.result==='win'}});
  const fresh=graded.filter(x=>x.at>now-48*3600e3).sort((a,b)=>r(a.home)+r(a.away)-r(b.home)-r(b.away))[0];
  if(next&&(!fresh||at(next)<now+12*3600e3))return asGame(next);
  const done=fresh||(next?null:graded.sort((a,b)=>b.at-a.at)[0]);
  if(done)return {sport,state:'FINAL',...done};
  return next?asGame(next):null;
}
const gameWhen=x=>x.state==='LIVE'?String(x.clock||'Live'):x.state==='FINAL'?spotDay(new Date(x.at).toISOString()):x.state==='IN PLAY'?'Started '+spotWhen(new Date(x.at).toISOString()).replace(/^\w+,? /,''):spotWhen(new Date(x.at).toISOString());
function screen(g){
 onRight(g,.32,146,g=>{g.scale(.84,.84);rr(g,-4,-4,226,112,4,"#05070a");rr(g,0,0,218,104,2,"#0c1118");
  if(!GAME){txt(g,"MATCHDAY",109,54,D(34),"#defa10","center");txt(g,"The next slate goes up here",109,76,S(11),"#94a0b0","center");return}
  const x=GAME,over=x.state==='FINAL',num=x.hs!=null,a=teamCols(x.away)||HOUSE,h=teamCols(x.home)||HOUSE;
  g.fillStyle=a[0];g.fillRect(0,18,109,56);g.fillStyle=h[0];g.fillRect(109,18,109,56);g.fillStyle="#0c1118";g.fillRect(108.2,18,1.6,56);
  txt(g,x.state,8,13,M(9),over?"#94a0b0":x.state==="LIVE"?"#ff4d5e":"#defa10");txt(g,gameWhen(x).toUpperCase(),210,13,M(9),"#e7edf4","right");
  fit(g,school(x.away).toUpperCase(),54,num?37:53,98,num?17:22,a[1],"center");fit(g,school(x.home).toUpperCase(),163,num?37:53,98,num?17:22,h[1],"center");
  if(num){txt(g,String(x.as),54,67,D(30),a[1],"center");txt(g,String(x.hs),163,67,D(30),h[1],"center")}
  if(!x.pick){txt(g,"IN PLAY NOW",8,93,D(15),"#e7edf4");return}
  fit(g,over?(x.hit?"THE MODEL CALLED IT":"THE MODEL MISSED"):"MODEL: "+school(x.pick).toUpperCase(),8,93,150,15,over?(x.hit?"#2bb366":"#94a0b0"):"#e7edf4");txt(g,Math.round(x.pct)+"%",210,94,D(18),"#2bb366","right")})}

/* the small TV beside it: past results, one at a time */
const TV={x:6.42,z:134,w:68,h:62};
let PAST=[],PANE='game';
// Finals of the sport the site is on: the newest day first, ranked teams first.
function pastResults(){
  const day=x=>new Date(x.at).toDateString(),poll=n=>g_(()=>gamePollRank(n))?1:0;
  const all=(g_(()=>DATA.matches)||[]).map(m=>{const L=liveScore(m);
    return L?.final?{m,at:kickMs(m),hs:Number(L.home),as:Number(L.away)}:hasFinalScore(m)?{m,at:kickMs(m),hs:Number(m.score.home),as:Number(m.score.away)}:null}).filter(Boolean).sort((a,b)=>b.at-a.at).slice(0,60);
  return all.map(x=>({...x,home:x.m.home.name,away:x.m.away.name,w:poll(x.m.home.name)+poll(x.m.away.name)}))
    .sort((a,b)=>day(a)===day(b)?b.w-a.w||b.at-a.at:b.at-a.at).slice(0,8).map(({m,w,...x})=>x);
}
function smallTv(g,now){
 onRight(g,TV.x,TV.z,g=>{rr(g,-3,-3,TV.w+6,TV.h+6,3,"#05070a");rr(g,0,0,TV.w,TV.h,2,"#0c1118");
  const x=PAST[calm?0:Math.floor(now/5000)%(PAST.length||1)];txt(g,x?"FINAL":"RESULTS",5,11,M(8),"#94a0b0");if(!x)return;
  [[x.away,x.as],[x.home,x.hs]].forEach(([n,s],i)=>{const y=16+i*22,c=teamCols(n)||HOUSE;g.fillStyle=c[0];g.fillRect(0,y,TV.w,21);
   fit(g,teamColors(n)?.abbr||n.toUpperCase(),5,y+15.5,30,14,c[1]);txt(g,String(s),TV.w-5,y+16,D(17),c[1],"right")})})}
/* ---------- things with depth ---------- */
const stool=(g,s)=>{const[x,y]=iso(s.x,s.y),h=s.bar?22:14;g.fillStyle="#0005";g.beginPath();g.ellipse(x,y+1,11,5.5,0,0,7);g.fill();g.fillStyle="#15100d";g.fillRect(x-2,y-h,4,h);g.fillStyle=mix(ROOM.seat,-.35);g.beginPath();g.ellipse(x,y-h+2,11,5.5,0,0,7);g.fill();g.fillStyle=hover===s&&!s.by?"#defa10":ROOM.seat;g.beginPath();g.ellipse(x,y-h,11,5.5,0,0,7);g.fill()};
function table(g,t){box(g,t.x+.95,t.y+.35,.5,.4,0,22,"#1a120d","#1a120d","#120c08");box(g,t.x,t.y,TWID,TDEP,22,5,"#8a5a34","#5c3a20","#472b17");
 poly(g,[iso(t.x+.08,t.y+.08,27),iso(t.x+TWID-.08,t.y+.08,27),iso(t.x+TWID-.08,t.y+TDEP-.08,27),iso(t.x+.08,t.y+TDEP-.08,27)],"#966540");
 mug(g,t.x+.45,t.y+.3,27);mug(g,t.x+1.9,t.y+.8,27);mug(g,t.x+1.2,t.y+.25,27);
 {const[a,b]=iso(t.x+2.05,t.y+.35,27);rr(g,a-6.5,b-15,13,15,1.5,"#f4f6ee");txt(g,String(t.n),a,b-3.5,D(13),"#12160d","center")}
 const[x,y]=iso(t.x+1.15,t.y+.6,27);g.fillStyle="#e7edf4";g.beginPath();g.ellipse(x,y,11,5.5,0,0,7);g.fill();["#e6a21f","#f0bd3e","#d98a1b","#c8322f"].forEach((c,i)=>poly(g,[[x-7+i*3.5,y+1],[x-3+i*3.5,y+1],[x-5+i*3.5,y-6]],c))}
function mug(g,x,y,z){const[a,b]=iso(x,y,z);rr(g,a-3.5,b-9,7,9,1.5,"#c9772c");rr(g,a-3.5,b-10,7,3,1.5,"#fff6e2");g.strokeStyle="#fff6e2";g.lineWidth=1.3;g.beginPath();g.arc(a+4,b-5,2.6,-1.5,1.5);g.stroke()}
function counter(g){const c=COUNTER;box(g,c.x,c.y,c.w,c.d,0,c.h,"#7a4e2d","#4f311c","#3b2414");for(let i=0;i<6;i++){const x=c.x+.12+i*1.04;poly(g,[iso(x,3,30),iso(x+.86,3,30),iso(x+.86,3,6),iso(x,3,6)],"#613d24")}
 box(g,c.x-.1,c.y-.05,c.w+.2,c.d+.15,c.h,4,"#a06d42","#74492a","#5c3a20");poly(g,[iso(c.x-.1,3.1,38),iso(c.x+c.w+.1,3.1,38),iso(c.x+c.w+.1,3.1,36.6),iso(c.x-.1,3.1,36.6)],"#defa10");
 [9.3,10.5,12.3,14.1].forEach(x=>mug(g,x,2.7,40))}
function juke(g){const j=JUKE;box(g,j.x,j.y,j.w,j.d,0,j.h,"#8c332a","#5a1f1a","#74281f");const X=j.x+j.w;const q=(a,b,z,h,c)=>poly(g,[iso(X,b,z+h),iso(X,a,z+h),iso(X,a,z),iso(X,b,z)],c);
 q(j.y+.1,j.y+1.1,32,25,`rgb(${MOODS[mood]})`);q(j.y+.2,j.y+1,36,17,"#1b1512");q(j.y+.1,j.y+1.1,6,20,"#e6a21f");for(let i=0;i<4;i++)q(j.y+.2+i*.22,j.y+.32+i*.22,8,16,"#5a1f1a")}
function hoops(g){const h=HOOP;box(g,h.x,h.y,h.w,h.d,0,h.h,"#23456b","#1b2b45","#16233a");poly(g,[iso(h.x+.1,h.y+.15,h.h+.5),iso(h.x+h.w-.1,h.y+.15,h.h+.5),iso(h.x+h.w-.1,h.y+h.d-.15,h.h+.5),iso(h.x+.1,h.y+h.d-.15,h.h+.5)],"#2f5d8f");
 const[a,b]=iso(.55,10.25,102);g.strokeStyle="#ffffffaa";g.lineWidth=1;for(let i=-3;i<4;i++){g.beginPath();g.moveTo(a+i*4,b+3);g.lineTo(a+i*2.6,b+19);g.stroke()}g.strokeStyle="#ff7a2e";g.lineWidth=3;g.beginPath();g.ellipse(a,b,14,7,0,0,7);g.stroke();
 [[1.6,9.9],[1.75,10.4],[1.3,10.6]].forEach(p=>ball(g,...iso(p[0],p[1],h.h+5)))}
function limb(g,x1,y1,x2,y2,w,c){g.strokeStyle=c;g.lineWidth=w;g.lineCap="round";g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
const ball=(g,x,y)=>{g.fillStyle="#e07a2c";g.beginPath();g.arc(x,y,5.5,0,7);g.fill();g.strokeStyle="#5c2a10";g.lineWidth=1;g.beginPath();g.moveTo(x-5.5,y);g.lineTo(x+5.5,y);g.moveTo(x,y-5.5);g.lineTo(x,y+5.5);g.stroke()};
/* Fans are original pixel characters: painted on a small grid, outlined, then kept as a ready picture per pose. */
const LOW=[".SssssssssssssS.",".SssssssssssssS.","..SssssssssssS..","...SSssssssSS..."];
const HEADS={
 buzz:["................","................","....hhhhhhhh....","..hhhHHHhhhhhh..",".hhhHHhhhhhhhhh.","hhhhhhhhhhhhhhhh","hhhhhhhhhhhhhhhd","dhsssssssssssshd",".dsssssssssssss.",...LOW],
 bun:["......hHHh......",".....hHHhhh.....",".....hhhhhh.....","...dhhhhhhhhd...",".hhhhHHHhhhhhhh.","hhhhHHhhhhhhhhhh","hhhhhhhhhhhhhhhd","hhhhsssssssshhhd",".dsssssssssssss.",...LOW],
 headband:[".....h...hh.....","..h.hhH.hHhh.h..","..hhhHHHHHhhhh..",".hhhHHHHHhhhhhh.","hhhhhhhhhhhhhhhh","vvvvvvvvvvvvvvvv","ccccccccccccccCC","dhhsshhsssshsssd",".dsssssssssssss.",...LOW],
 bucket:["................","....cccccccc....","...ccccccccCC...","..ccccccccccCC..","..vvvvvvvvvvvv..",".ccccccccccccCC.","cccccccccccccccC","CCCCCCCCCCCCCCCC","hhsssssssssssshh",...LOW],
 cowboy:["................","....ttt..ttt....","....tttttttTT...","...ttttttttTTT..","...ttttttttTTT..","...vvvvvvvvvvv..","tttttttttttttttt","TTTTTTTTTTTTTTTT","hhsssssssssssshh",...LOW],
 helmet:["....cccvvccc....","..cccccvvccccC..",".ccccccvvccccCC.","cccccccvvcccccCC","cccccccvvcccccCC","ccccccccccccccCC","cccccccccccccCCC","ccCssssssssssCCC","cCssssssssssssCC","cCssssssssssssCC","cCssssssssssssCC",".CSssssssssssSC.","...SSssssssSS..."],
 crown:["..g....gg....g..","..gg..gggg..gg..","..gggggggggggg..","..gGggrggrggGg..","..GGGGGGGGGGGG..","hhhhhhhhhhhhhhhh","hhhhhhhhhhhhhhhd","dhhsshhsssshsssd",".dsssssssssssss.",...LOW],
 spiky:[".....h...hh.....","..h.hhH.hHhh.h..","..hhhHHHHHhhhh..",".hhhHHHHHhhhhhh.","hhhhhhhhhhhhhhhh","hhhhhhhhhhhhhhhd","dhhhshhhsshhshhd","dhhsshhsssshsssd",".dsssssssssssss.",...LOW],
 long:["................","....hhhhhhhh....","..hhhHHHHhhhhh..",".hhhHHHHHhhhhhh.","hhhhhhhhhhhhhhhh","hhhhhhhhhhhhhhhh","hhhhshhhhhshhhhh","hhhsshhhssssshhh","hhsssssssssssshh","hhsssssssssssshh","hhsssssssssssshh","hhhssssssssssdhh","dhhdSSssssSSddhh","dhh..........hhd","ddh..........hdd",".d............d."],
 curls:["...hhh.hhh.hh...",".hhhHhhHHhhhhhh.","hhhHHHhHHHhhhhhh","hhhhHhhhHhhhhhhh","hhhhhhhhhhhhhhhh","hhdhhhdhhhdhhhdh","hhhdhhhshhhdshhh","dhhsshsssshssshd","dhssssssssssssd.",...LOW],
 beanie:["......vvvv......","....ccvvvvcc....","..ccccccccccCC..",".ccccccccccccCC.",".cccccccccccccC.","vvvvvvvvvvvvvvvv","vvvvvvvvvvvvvvvv","dhhsshhsssshhssd",".dsssssssssssss.",...LOW],
 cap:["................","....cccccccc....","..cccccvvccccC..",".ccccccvvvcccCC.",".cccccccvvccccC.","cccccccccccccccC","hhvvvvvvvvvvvvvvvv","hhhSSSSSSSSSvvvvvv","dhsssssssssssss.",...LOW]};
const DIG=["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001010010010","111101111101111","111101111001111"];
const SP=new Map(),SW=36,SH=44,CELL=4,PX=1.6;
function sprite(p,back,flip,sit,step,e,blink){
 const [c1,c2]=cols(p),L=p.look,style=L.style,sk=SK[L.skin],hr=HR[L.hair],kit=p.staff?'staff':L.kit,ex=L.extra,num=L.num,iris=['#6f7fb0','#7a5230','#4f8a5a'][num%3];
 const key=[c1,c2,Object.values(L).join(),!!p.tray,!!p.staff,back,flip,sit,step,e,blink].join();let c=SP.get(key);if(c)return c;
 const a=new Array(SW*SH).fill(null),put=(x,y,k)=>{if(x>=0&&y>=0&&x<SW&&y<SH&&k)a[y*SW+x]=k};
 const R=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=x+i;put(flip?SW-1-u:u,y+j,k)}};
 const c1d=mix(c1,-.28),skd=mix(sk,-.2),PN="#33415f",PD="#26314a",SHOE="#e9e4d8";
 const y0=10;                                    // head rows 10-22, body 23-33, feet end at 41
 if(ex==='cape'&&!back){R(8,24,20,15,c2);R(8,38,20,1,mix(c2,-.3));R(10,26,1,12,mix(c2,-.2));R(25,26,1,12,mix(c2,-.2))}
 // legs
 if(!sit){const l=step===1?2:0,r=step===3?2:0;R(13,34,4,5-l,PN);R(19,34,4,5-r,PD);R(13,39-l,5,2,SHOE);R(19,39-r,5,2,SHOE)}
 else if(!back){R(13,33,4,4,PN);R(19,33,4,4,PD);R(13,37,5,2,SHOE);R(19,37,5,2,SHOE)}
 // body: b1 cloth, b2 trim, b3 sleeves
 const tux=kit==='tux',gold=kit==='gold',vars_=kit==='varsity',b1=tux?'#1d202b':gold?'#e0a526':c1,b1d=mix(b1,-.28),b2=tux?'#11131b':gold?'#fff3b0':c2,b3=vars_?'#efe6d2':b1,b3d=mix(b3,-.2);
 const digits=(y,k)=>{const s=String(num),w=s.length*4-1;let x=18-(w>>1);for(const ch of s){[...DIG[+ch]].forEach((b,i)=>{if(b==="1"){const u=x+i%3;put(u,y+(i/3|0),k)}});x+=4}};
 R(13,23,10,1,b1);R(12,24,12,10,b1);R(21,24,3,10,b1d);R(12,33,12,1,b2);
 if(kit==='stripe'&&!p.staff)R(12,28,12,2,b2);
 if(kit==='hoops')[25,28,31].forEach(y=>R(12,y,12,1,b2));
 if(back){if(!p.staff&&!tux)digits(26,gold?'#7a5200':b2);if(ex==='cape'){R(10,23,16,15,c2);R(10,37,16,1,mix(c2,-.3));R(12,23,12,1,c1)}}
 else if(p.staff){R(14,25,8,9,"#defa10");R(14,29,8,1,"#a8bb18")}
 else if(tux){R(16,23,4,9,"#f4f6ee");R(16,24,4,2,c1);R(17,28,1,1,"#1d202b");R(17,30,1,1,"#1d202b")}
 else{R(16,23,4,1,sk);R(16,24,4,1,b2);R(17,25,2,1,b2);
  if(kit==='sash')for(let i=0;i<8;i++)R(13+i,25+i,3,1,b2);
  else if(kit==='number'||gold)digits(27,gold?'#7a5200':b2);
  if(ex==='cape')R(12,23,12,1,c2);
  if(vars_){R(18,26,1,7,mix(b1,-.35));R(14,27,3,1,b2);R(14,28,1,3,b2);R(14,31,3,1,b2)}}
 // arms: down, one up, or both up
 const down=(x,d)=>{R(x,24+d,3,6,x>18?b3d:b3);if(kit==='sleeves'||vars_)R(x,vars_?29+d:27+d,3,vars_?1:2,b2);R(x,30+d,3,2,sk)},up=x=>{R(x,17,3,8,x>18?b3d:b3);R(x,13,3,4,sk)};
 const both=e==="Cheer"||e==="Wave"||e==="Shoot",one=e==="High five"||e==="Raise a glass"||p.tray,sw=step===1?-1:step===3?1:0;
 if(both){up(6);up(27)}else if(one){down(9,0);up(27)}else if(e!=="Groan"){down(9,sw);down(24,-sw)}
 // head
 HEADS[style].forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch===".")return;
  if(back){if(i>15)return;if(style==="cap"&&ch==="v")ch=j<6?"c":"h";const hide=style==="helmet";if(ch==="s")ch=hide?"c":"h";if(ch==="S")ch=hide?"C":"d"}
  const k={h:hr,H:mix(hr,.28),d:mix(hr,-.28),s:sk,S:skd,c:c1,C:c1d,v:c2,t:"#a8703f",T:"#7d5029",g:"#f0bd3e",G:"#c98a1b",r:"#c8322f"}[ch];R(10+i,y0+j,1,1,k)}));
 if(style==='cowboy'){R(6,16,24,1,"#a8703f");R(6,17,24,1,"#7d5029");R(5,15,3,2,"#a8703f");R(28,15,3,2,"#a8703f")}
 // face: tall eyes, no nose or mouth unless the fan is cheering
 if(!back){const E="#241c2c",ey=y0+8;[15,21].forEach(x=>{
   if(both){R(x-1,ey+2,1,1,E);R(x,ey+1,2,1,E);R(x+2,ey+2,1,1,E)}
   else if(e==="Groan"||blink){R(x,ey+2,2,1,E)}
   else{R(x,ey,2,3,E);R(x,ey,1,1,"#ffffff");R(x,ey+2,1,1,iris)}});
  if(both)R(18,ey+3,2,1,"#a83a3a");const bl=mix(sk,-.1);R(13,ey+3,1,1,bl);R(24,ey+3,1,1,bl);
  if(ex==="glasses"){const k="#101018";[14,20].forEach(x=>{R(x,ey-1,4,1,k);R(x,ey+3,4,1,k);R(x-1,ey,1,3,k);R(x+4,ey,1,3,k)});R(11,ey,2,1,k)}
  if(ex==="paint"){[14,21].forEach(x=>{R(x,ey+3,3,1,c1);R(x,ey+4,3,1,c2)})}
  if(ex==="beard"){R(12,ey+3,2,1,hr);R(23,ey+3,1,1,hr);R(13,ey+4,10,1,hr);R(13,ey+5,10,1,mix(hr,-.2));R(17,ey+4,3,1,sk)}}
 if(!back&&ex==='shades'){const y=y0+8;R(13,y,5,3,"#12131c");R(20,y,5,3,"#12131c");R(18,y,2,1,"#12131c");R(11,y,2,1,"#12131c");R(14,y,1,1,"#6f7fb0");R(21,y,1,1,"#6f7fb0")}
 if(!back&&style==='helmet'){[20,22].forEach(y=>R(12,y,13,1,"#c9ced6"));R(18,20,1,3,"#c9ced6")}
 if(ex==='scarf'){for(let i=0;i<12;i++)R(12+i,23,1,2,(i>>1)%2?c1:c2);R(20,25,3,6,c2);R(20,27,3,1,c1);R(20,29,3,1,c1);R(12,25,12,1,"#1a1218")}
 if(!back&&ex==='chain'){[[14,24],[15,25],[16,26],[17,27],[18,27],[19,26],[20,25],[21,24]].forEach(([x,y])=>R(x,y,1,1,"#ffd35a"));R(17,28,2,2,"#f0bd3e")}
 if(ex==='headphones'){R(12,9,12,1,"#e7edf4");R(10,10,2,2,"#e7edf4");R(24,10,2,2,"#e7edf4");R(9,16,3,5,c1);R(24,16,3,5,c1);R(9,17,1,3,c2);R(26,17,1,3,c2);R(9,12,1,4,"#e7edf4");R(26,12,1,4,"#e7edf4")}
 if(e==="Groan"){R(8,17,3,8,b3);R(25,17,3,8,b3d);R(9,14,3,3,sk);R(24,14,3,3,sk)}
 if(e==="Raise a glass"){R(26,7,5,6,"#c9772c");R(26,6,5,2,"#fff6e2");R(31,9,1,3,"#fff6e2")}
 if(e==="Cheer"&&num%2){R(26,5,5,9,c2);R(27,1,2,4,c2);R(31,9,2,3,c2);R(27,8,3,3,c1)}
 if(p.tray){R(23,12,12,1,"#c9ced6");R(25,8,3,4,"#c9772c");R(25,7,3,1,"#fff6e2");R(30,10,4,2,"#e6a21f");R(31,9,2,1,"#c8322f")}
 c=bake(a);if(SP.size>400)SP.clear();SP.set(key,c);return c}
function bake(a){
 const o=a.slice();for(let y=0;y<SH;y++)for(let x=0;x<SW;x++)if(!a[y*SW+x]&&((x&&a[y*SW+x-1])||(x<SW-1&&a[y*SW+x+1])||(y&&a[(y-1)*SW+x])||(y<SH-1&&a[(y+1)*SW+x])))o[y*SW+x]="#1a1218";
 const c=document.createElement("canvas");c.width=SW*CELL;c.height=SH*CELL;const q=c.getContext("2d");o.forEach((k,i)=>{if(k){q.fillStyle=k;q.fillRect(i%SW*CELL,(i/SW|0)*CELL,CELL,CELL)}});
 return c}
function person(g,p,now){
 const[sx,sy]=iso(p.x,p.y),going=p.path.length||p.keyed,back=p.dir>1,flip=p.dir===1||p.dir===2,sit=!!p.seat;
 const e=p.em&&now-p.em.t>=0&&now-p.em.t<1700?p.em.k:"",k=e?(now-p.em.t)/1700:0;
 const lift=sit?(p.seat.bar?15:p.seat.sofa?6:7):0,hop=e==="Cheer"&&!calm?Math.abs(Math.sin(k*9.4))*8:0,step=going?(now/130|0)%4:0;
 if(!(sit&&p.seat.sofa)){g.fillStyle="#0006";g.beginPath();g.ellipse(sx,sy,14,7,0,0,7);g.fill()}
 if(p===me){g.strokeStyle="#defa10";g.lineWidth=2;g.beginPath();g.ellipse(sx,sy,17,8.5,0,0,7);g.stroke()}
 const c=sprite(p,back,flip,sit,step,e,!e&&(now+p.ph*900)%4200<170);
 g.drawImage(c,sx-SW*PX/2,sy-lift-hop-(step%2?1.6:0)-41*PX,SW*PX,SH*PX)}
// The room has no ceiling, so its light comes from a candle on each table.
const SHINE=new Map();
function shine(){let c=SHINE.get(mood);if(!c){c=document.createElement("canvas");c.width=c.height=104;const q=c.getContext("2d");q.scale(2,2);glow(q,26,26,26,MOODS[mood],.5);SHINE.set(mood,c)}return c}
function candle(g,t,now){const[x,y]=iso(t.x+1.62,t.y+.3,27),f=calm?0:Math.sin(now/170+t.x*9)*.5;g.globalCompositeOperation="lighter";g.drawImage(shine(),x-26,y-33,52,52);g.globalCompositeOperation="source-over";rr(g,x-3.5,y-9,7,9,1.5,"#f6dfb3aa");rr(g,x-2,y-5,4,5,1,"#fff3d6");g.fillStyle="#ffb64a";g.beginPath();g.ellipse(x,y-8+f*.4,1.6,3+f*.5,0,0,7);g.fill()}
/* ---------- Blitz, the house dog ---------- */
const DOGTOP=["............dd....","...........dbbbb..","b..........dbebbb.","bb.........dbbbbwn",".b.........rbwww..",".bbbbbbbbbbbrw....","..bbbbbbbbbbbw....","..bbbbbbbbbbww....","..bbwwwwwwbbb....."],DOGLEG=[["..bb......bb......","..bb......bb......","..ww......ww......"],["...bb....bb.......","....bb..bb........","....ww..ww........"]];
const DK={b:"#c98a4b",d:"#7a4a26",w:"#f6ead6",e:"#241c2c",n:"#241c2c",r:"#defa10"};
/* a pup you unlock keeps you company; the coat is the only difference */
const COAT={brown:{b:"#7a4a2c",d:"#4d2c1a",w:"#d9b48a"},gray:{b:"#8a94a6",d:"#535c6d",w:"#eef1f5"},golden:{b:"#f0bd3e",d:"#c98a1b",w:"#fff3c9"}};
let pup=null;
const dog={name:"Blitz",dog:1,x:7.2,y:4.3,dir:0,path:[],seat:null,ph:3};
function dogPic(f,flip,coat){const k="dog"+f+flip+(coat||"");const K=coat?{...DK,...COAT[coat],r:"#b4d62c"}:DK;let c=SP.get(k);if(c)return c;const a=new Array(SW*SH).fill(null);[...DOGTOP,...DOGLEG[f]].forEach((r,j)=>[...r].forEach((ch,i)=>{if(ch!=="."){const x=9+i;a[(30+j)*SW+(flip?SW-1-x:x)]=K[ch]}}));c=bake(a);SP.set(k,c);return c}
function drawDog(g,now,dog){const[sx,sy]=iso(dog.x,dog.y),go=dog.path.length,f=go?(now/140|0)%2:0,wag=!go&&dog.love&&now-dog.love<2600&&!calm?Math.abs(Math.sin(now/90))*3:0;g.fillStyle="#0006";g.beginPath();g.ellipse(sx,sy,13,5.5,0,0,7);g.fill();g.drawImage(dogPic(f,dog.dir===1||dog.dir===2,dog.coat),sx-SW*PX/2,sy-wag-42*PX,SW*PX,SH*PX)}
/* ---------- little picture bubbles over heads ---------- */
const ICON={heart:[".rr.rr.","rrrrrrr","rrrrrrr",".rrrrr.","..rrr..","...r..."],bang:["..rr...","..rr...","..rr...","..rr...",".......","..rr..."],note:["..kkkk.","..k..k.","..k..k.",".kk.kk.",".kk.kk.","......."],drop:["...b...","..bbb..","..bbb..",".bbbbb.",".bbbbb.","..bbb.."],star:["...y...","..yyy..","yyyyyyy",".yyyyy.",".yy.yy.","y.....y"]};
const IK={r:"#e0394a",k:"#241c2c",b:"#3f8fe0",y:"#e6a21f"},EI={Cheer:"bang",Groan:"drop",Wave:"note","High five":"star","Raise a glass":"heart"};
function icon(g,x,y,k){rr(g,x-10,y-20,20,18,4,"#1a1218");rr(g,x-8.6,y-18.6,17.2,15.2,3,"#f8f8f0");poly(g,[[x-4,y-3.5],[x+4,y-3.5],[x,y+2]],"#f8f8f0");ICON[k].forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=="."){g.fillStyle=IK[c];g.fillRect(x-6.3+i*1.8,y-16.6+j*1.8,1.9,1.9)}}))}
/* string lights along the walls */
const BULB=["#ffd27a","#ff7a6b","#8fd0ff","#c9f06a"];
function bulbs(g,now){for(let side=0;side<2;side++){const n=side?RD:RW;for(let i=0;i<n*1.5;i++){const t=(i+.5)/1.5,sag=Math.abs(Math.sin(t*Math.PI/4))*4,[x,y]=side?iso(0,t,167-sag):iso(t,0,167-sag),on=calm||((now/600|0)+i)%4!==0;g.globalAlpha=on?1:.45;g.fillStyle=ROOM.bulbs?ROOM.bulbs[i%2]:BULB[i%4];g.fillRect(x-1.8,y,3.6,4.6);if(on){g.globalAlpha=.22;g.fillRect(x-4.5,y-2.5,9,9.6)}}}g.globalAlpha=1}
let shot=-9e9;
function flying(g,now){const k=(now-shot-250)/750;if(k<0||k>1.5)return;const a=iso(me.x,me.y,56),b=iso(.55,10.25,104);if(k<=1)ball(g,a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k-Math.sin(Math.PI*k)*46);else ball(g,b[0],b[1]+(k-1)*110)}
function jukeLive(g,b,now){const X=b.x+b.w;for(let i=0;i<6;i++){const h=3+(calm?6:Math.abs(Math.sin(now/170+i*1.3))*12),y=b.y+.26+i*.12;poly(g,[iso(X,y+.08,38+h),iso(X,y,38+h),iso(X,y,38),iso(X,y+.08,38)],BULB[i%4])}
 if(!calm)for(let i=0;i<2;i++){const k=((now/2600)+i*.5)%1,[x,y]=iso(.6,7.5,70+k*46);g.globalAlpha=1-k;const a=x+Math.sin(k*8+i)*7;g.fillStyle="#f3ff8a";g.fillRect(a,y,2,9);g.fillRect(a,y,6,2);g.fillRect(a-3,y+7,5,4);g.globalAlpha=1}}
/* ---------- names over heads ---------- */
const dayName=day=>{const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date());if(day===today)return 'today';
  const d=new Date(day+'T12:00:00Z'),ago=(Date.parse(today+'T12:00:00Z')-d)/86400e3;return ago<=1?'yesterday':ago<7?d.toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'}):d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})};
// A name never covers another fan or another name: it sits over the head, or
// under the feet or to a side when that spot is taken. Your fan and your name
// always win; a name in your way fades until you have passed.
let placed=[];
const hits=(a,b)=>a.x<b.x+b.w+3&&a.x+a.w+3>b.x&&a.y<b.y+b.h+3&&a.y+a.h+3>b.y;
const bodyBox=p=>{const[x,y]=iso(p.x,p.y),up=p.seat?(p.seat.bar?15:p.seat.sofa?6:7):0;return {x:x-11,y:y-up-50,w:22,h:50}};
function nameTag(g,p,mine){
 const k=Math.max(1,.9/sc),b=bodyBox(p),f=S(11*k,600);
 g.font=f;const w=g.measureText(p.name).width+12*k,h=16*k,cx=b.x+b.w/2,at=(x,y)=>({x:Math.max(4,Math.min(W-w-4,x)),y,w,h}),over=at(cx-w/2,b.y-h-2);
 const t=p===me?over:[over,at(cx-w/2,b.y+b.h+12),at(b.x+b.w+6,b.y+4),at(b.x-w-6,b.y+4)].find(t=>!placed.some(q=>hits(t,q))&&!regulars.some(q=>q!==p&&hits(t,bodyBox(q))));
 p.tag=t||null;if(!t)return null;placed.push(t);if(mine&&mine.some(q=>q&&hits(t,q)))g.globalAlpha=.25;
 rr(g,t.x,t.y,w,h,4,"#070a0fd9");txt(g,p.name,t.x+w/2,t.y+12*k,f,p===me||p===fanUp?"#defa10":"#e7edf4","center");g.globalAlpha=1;return t}
/* ---------- frame ---------- */
let cv,g,bg,sc=1,dpr=1,vw=0,vh=0,cx=0,cy=0,hover=null,dirty=true;
function size(){const r=$$('stage').getBoundingClientRect();if(!r.width||!r.height)return;vw=r.width;vh=r.height;dpr=Math.min(window.devicePixelRatio||1,1.25);cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);
 sc=Math.min(1.7,Math.max(Math.min(vw/W,vh/H),.8));MX=Math.max(0,(vw/sc-W)/2)+4;MY=Math.max(0,(vh/sc-H)/2)+4;dirty=true}
function camera(){const p=iso(me.x,me.y),w=W*sc,h=H*sc;cx=w<=vw?(vw-w)/2:Math.max(vw-w,Math.min(0,vw/2-p[0]*sc));cy=h<=vh?(vh-h)/2:Math.max(vh-h,Math.min(0,vh/2-p[1]*sc));cx=Math.round(cx*dpr)/dpr;cy=Math.round(cy*dpr)/dpr}
// Whoever stands nearer to you is drawn in front, everywhere in the room: past
// a piece's right or front edge is in front of it, otherwise behind it.
const ahead=(p,b)=>{const x=p.x>=b.x+b.w,y=p.y>=b.y+b.d;return x&&p.y<b.y||y&&p.x<b.x?0:x||y?1:-1};
function depth(p){
  if(p.seat&&p.seat.sofa)return COUCH.x+COUCH.y+(COUCH.w+COUCH.d)/2+.02+p.x*.0001;
  const k=p.x+p.y;let lo=-99,hi=99;SOLID.forEach(b=>{const s=ahead(p,b),c=b.x+b.y+(b.w+b.d)/2;if(s>0)lo=Math.max(lo,c);if(s<0)hi=Math.min(hi,c)});
  return k<=lo?lo+.001+k*.0002:k>=hi?hi-.01+k*.0002:k}
const PC=new Map();
/* each piece of furniture is painted once and reused, so a frame stays cheap */
function furn(g,b,now){let c=PC.get(b);const k=sc*dpr;if(!c){const l=Math.floor((iso(b.x,b.y+b.d)[0]-22)*k)/k,t=Math.floor((iso(b.x,b.y,b.top||b.h||30)[1]-26)*k)/k,rt=iso(b.x+b.w,b.y)[0]+22,bt=iso(b.x+b.w,b.y+b.d)[1]+20,v=document.createElement("canvas");v.width=Math.ceil((rt-l)*k);v.height=Math.ceil((bt-t)*k);const q=v.getContext("2d");q.setTransform(k,0,0,k,-l*k,-t*k);shade(q,b);b.draw(q,b);c={v,l,t,w:v.width/k,h:v.height/k};PC.set(b,c)}g.drawImage(c.v,c.l,c.t,c.w,c.h);if(b.live)b.live(g,b,now)}
const pets=()=>[...regulars.filter(p=>p.pal).map(p=>p.pal),...(pup?[pup]:[])];
function draw(now){
 if(dirty){dirty=false;PC.clear();const k=sc*dpr;bg.width=Math.ceil((W+2*MX)*k);bg.height=Math.ceil((H+2*MY)*k);const b=bg.getContext("2d");b.setTransform(k,0,0,k,MX*k,MY*k);still(b)}
 camera();g.setTransform(1,0,0,1,0,0);g.fillStyle="#070a0f";g.fillRect(0,0,cv.width,cv.height);g.drawImage(bg,Math.round((cx-MX*sc)*dpr),Math.round((cy-MY*sc)*dpr));g.setTransform(sc*dpr,0,0,sc*dpr,cx*dpr,cy*dpr);
 screen(g);smallTv(g,now);bulbs(g,now);
 const o=[];SOLID.forEach(b=>o.push([b.x+b.y+(b.w+b.d)/2,()=>furn(g,b,now)]));[dog,...pets()].forEach(d=>o.push([depth(d),()=>drawDog(g,now,d)]));
 SEATS.forEach(s=>s.sofa||o.push([depth(s)-.005,()=>stool(g,s)]));people.forEach(p=>o.push([depth(p),()=>person(g,p,now)]));o.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
 flying(g,now);stroll(g,now);
 placed=[];const mb=bodyBox(me),mk=Math.max(1,.9/sc);g.font=S(11*mk,600);const mw=g.measureText(me.name).width+12*mk,mine=[mb,{x:mb.x+11-mw/2,y:mb.y-16*mk-2,w:mw,h:16*mk}];
 regulars.forEach(p=>nameTag(g,p,mine));nameTag(g,me);
 if(dog.love&&now-dog.love<2600){const q=iso(dog.x,dog.y);icon(g,q[0],q[1]-24,"heart")}
 if(ring&&!ring.hidden)placeRing();if(fanUp)placeFan()}
let last=0,ran=0,looping=false;
function busy(now){return me.path.length||me.em&&now-me.em.t<1800||now-shot<1500||Object.values(keys).some(Boolean)}
/* 60 frames a second while you move, 30 otherwise, and none at all while
   another page, the locker room or another browser tab is in front */
function loop(now){if(!active()){looping=false;return}requestAnimationFrame(loop);if(now-ran<(busy(now)?14:31))return;const dt=Math.min(.13,(now-last)/1000);last=ran=now;move(dt);draw(now)}
const kick=()=>{ran=0};
function wake(){if(root&&!looping&&active()){looping=true;ran=0;last=performance.now();requestAnimationFrame(loop)}}
/* ---------- emotes: a small ring around your fan, or keys 1 to 5 ---------- */
function act(k,p=me,delay=0){p.em={k,t:performance.now()+delay};kick()}
const near=(p,d)=>[sully,dot].filter(q=>Math.hypot(q.x-p.x,q.y-p.y)<d);
const EMOTES=[['Cheer','Cheer'],['Wave','Wave'],['High five','High five'],['Raise a glass','Toast'],['Groan','Groan']];
let ring=null;
function emote(k){act(k);if(k==='High five'||k==='Raise a glass')near(me,4).forEach((q,i)=>act(k,q,200+i*150));tell(EMOTES.find(e=>e[0]===k)[1])}
function placeRing(){const p=iso(me.x,me.y,34),half=112,x=Math.max(half,Math.min(vw-half,p[0]*sc+cx)),y=Math.max(half,Math.min(vh-half-48,p[1]*sc+cy));ring.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`}
function showRing(on,focus){if(!on===ring.hidden)return;ring.hidden=!on;$$('emote').setAttribute('aria-expanded',String(on));if(on){[...ring.children].forEach((b,i)=>{const c=b.querySelector('canvas'),q=c.getContext('2d');q.clearRect(0,0,c.width,c.height);q.imageSmoothingEnabled=false;q.drawImage(sprite(me,false,false,false,0,EMOTES[i][0],false),CELL,0,34*CELL,34*CELL,0,0,c.width,c.height)});placeRing();if(focus)ring.firstChild.focus()}else if(focus)$$('emote').focus()}
/* ---------- the side panel ---------- */
const topics=()=>{const c=talkComp(),l=TALK_TOPICS[c];return Array.isArray(l)?l.filter(t=>t.kind==='sides'&&(t.sides||[]).length<=5).slice(0,4):l===false?false:null};
let TABLE_TOPICS=null,TABLE_COMP='';
// A table keeps its topic while you are in the room, so an answer elsewhere
// never swaps the question in front of you.
function tableTopic(z){const c=talkComp(),l=topics();if(Array.isArray(l)&&(TABLE_COMP!==c||!TABLE_TOPICS)){TABLE_TOPICS=l.map(t=>t.id);TABLE_COMP=c}
  const id=TABLE_COMP===c&&TABLE_TOPICS?TABLE_TOPICS[+z[1]-1]:null;return id?(TALK_TOPICS[c]||[]).find(t=>t.id===id)||null:null}
const zoneName=z=>!z?'The room':z==='bar'?'The bar':z==='couch'?'The couch':'Table '+z[1];
function tell(t){const s=$$('status');if(s)s.textContent=t}
const label=t=>el('h3','lgLabel',t);
function avatar(p){const c=el('canvas','lgFace');c.width=c.height=80;c.setAttribute('aria-hidden','true');c.getContext('2d').drawImage(sprite(p,false,false,false,0,'',false),8*CELL,8*CELL,20*CELL,20*CELL,0,0,80,80);return c}
function fanRow(p){const r=el('li','lgFan');r.append(avatar(p));const n=p.pid?btn('lgName',p.name,()=>openProfile(p.pid)):el('b','lgName',p.name);r.append(n,el('small','',p.day?dayName(p.day).replace(/^./,c=>c.toUpperCase()):p.me?'You':''));return r}
function showPane(k){if(root.classList.contains('noSide'))setSide(true);PANE=k;drawSide();root.querySelector(`[data-pane="${k}"]`)?.focus()}
function pastCard(box){
  if(!PAST.length){box.append(el('p','lgText','No results yet.'));return box}
  const list=el('ul','lgPast');PAST.forEach(x=>{const r=el('li');r.append(el('small','',spotDay(new Date(x.at).toISOString())));
    [[x.away,x.as,x.hs],[x.home,x.hs,x.as]].forEach(([n,s,o])=>{const t=el('div','lgPastRow'+(s<o?' lost':''));t.append(el('b','',n),el('span','',String(s)));r.append(t)});list.append(r)});
  box.append(list,btn('lgBtn wide','All results',()=>setView('results')));return box}
function gameCard(){
  const box=el('section','lgBlock'),tabs=el('div','lgPanes');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','What the TVs show');
  [['game',GAME?.state==='LIVE'?'Live score':'Big screen'],['past','Past results']].forEach(([k,n])=>{const b=btn('lgPane',n,()=>showPane(k));b.dataset.pane=k;b.setAttribute('aria-pressed',String(PANE===k));tabs.append(b)});
  box.append(tabs);if(PANE==='past')return pastCard(box);
  if(!GAME){box.append(el('p','lgText','The next slate goes up here.'));return box}
  const x=GAME,over=x.state==='FINAL',ranks=ranksOf(x.sport),row=(name,score)=>{const r=el('div','lgTeam');const c=teamCols(name)||HOUSE,d=el('i','lgChip',teamColors(name)?.abbr||school(name).slice(0,3).toUpperCase());d.style.background=c[0];d.style.color=c[1];const b=el('b','',(ranks.get(name)<=25?'#'+ranks.get(name)+' ':'')+school(name));r.append(d,b,el('span','',score!=null?String(score):name===x.pick?Math.round(x.pct)+'%':''));return r};
  const head=el('p','lgWhen',over?'Final, '+gameWhen(x):x.state==='LIVE'?'Live, '+gameWhen(x):gameWhen(x));
  if(ROOM.name)head.append(el('b','lgLeague',ROOM.name+' game'));
  const line=!x.pick?'':over?(x.hit?`The model had ${school(x.pick)} at ${Math.round(x.pct)}% and got it right.`:`The model had ${school(x.pick)} at ${Math.round(x.pct)}% and missed.`)
    :`The model gives ${school(x.pick)} a ${Math.round(x.pct)}% chance.`+(x.market!=null?` The market's chance is ${Math.round(x.market)}%.`:'');
  box.append(head,row(x.away,x.as),row(x.home,x.hs),...(x.pick?[el('p','lgText',line)]:[]),btn('lgBtn wide',over?'See results':x.state==='LIVE'?'See live scores':'See the games',()=>setView(over?'results':x.state==='LIVE'?'pending':'matches')));return box}
function tableList(){
  const box=el('section','lgBlock');box.append(label(zone[0]==='t'?'Other tables':'On the tables'));const l=topics();
  if(!Array.isArray(l)){box.append(el('p','lgText',l===false||!LEADERBOARD_URL?'Table topics are unavailable right now.':'Loading…'));return box}
  const list=el('div','lgTables');TABLES.filter(t=>t.id!==zone).forEach(t=>{const q=tableTopic(t.id),b=btn('lgTableBtn','',()=>go(t.id));b.append(el('i','',String(t.n)),el('span','',q?q.question:'Open table'));if(q&&talkMine()?.stances?.[q.id]!=null)b.append(el('small','','Answered'));list.append(b)});box.append(list);return box}
function topicCard(z){
  const box=el('section','lgBlock'),t=tableTopic(z);
  if(!t){box.append(el('p','lgText',topics()===null&&LEADERBOARD_URL?'Loading…':'Nothing on this table yet.'),btn('lgBtn wide','Start a topic',()=>{setView('talk');talkStartOpen(true)}));return box}
  box.append(el('p','lgQ',t.question));
  if(talkMine()?.stances?.[t.id]!=null){const r=el('div','lgResult');r.innerHTML=talkResultHTML(t);box.append(r)}
  else{const v=el('div','lgVote');v.setAttribute('role','group');v.setAttribute('aria-label','Your answer');if(t.format==='grade')v.classList.add('grade');t.sides.forEach((s,i)=>{const b=btn('lgBtn',s,async()=>{v.querySelectorAll('button').forEach(b=>b.disabled=true);await talkVote(t.id,i);const err=TALK_ERR;drawSide();if(err)tell(err);else{act('Cheer');tell('Answer saved.')}$$('panel').querySelector('.lgMore')?.focus()});v.append(b)});box.append(v);if(TALK_ERR)box.append(el('p','lgErr',TALK_ERR))}
  const more=btn('lgBtn wide lgMore','Open in Talk',()=>talkOpen(t.id));box.append(more);return box}
function leadersCard(){
  const box=el('section','lgBlock');box.append(label("Pick 'Em leaders"));
  if(!LEADERS.length)box.append(el('p','lgText',"No graded picks yet this season."));
  else{const o=el('ol','lgLeaders');LEADERS.slice(0,8).forEach(r=>{const li=el('li');li.append(r.pid?btn('lgName',r.name,()=>openProfile(r.pid)):el('b','lgName',r.name),el('span','',String(r.points)));o.append(li)});box.append(o)}
  box.append(btn('lgBtn wide',"Play Pick 'Em",()=>setView('community')));return box}
function crowdCard(z){
  const here=(z?regulars.filter(p=>zoneOf(p)===z):regulars),box=el('section','lgBlock');box.append(label(z?'Sitting here':'Regulars'));
  const l=el('ul','lgFans');if(z)l.append(fanRow({...me,name:myName(),me:1}));here.forEach(p=>l.append(fanRow(p)));
  if(l.children.length)box.append(l);else box.append(el('p','lgText',REG_STATE==='loading'?'Loading…':REG_STATE==='failed'?'Regulars could not load.':'Nobody has sat down lately. Take a seat and you are the first regular.'));return box}
// The side panel can be put away so the bar fills the page; the choice is kept.
function setSide(on,focus){root.classList.toggle('noSide',!on);$$('sideShow').hidden=on;store.set('side',on?'on':'off');size();kick();if(focus)$$(on?'sideHide':'sideShow').focus({preventScroll:true})}
function drawSide(){
  if(!root)return;const p=$$('panel'),had=p.contains(document.activeElement);p.textContent='';
  $$('zone').textContent=zoneName(zone);$$('stand').hidden=!me.seat;
  if(!zone)p.append(gameCard(),tableList(),crowdCard(''));
  else if(zone==='bar')p.append(leadersCard(),crowdCard(zone),gameCard());
  else if(zone==='couch')p.append(gameCard(),crowdCard(zone),tableList());
  else p.append(topicCard(zone),crowdCard(zone),tableList());
  if(had&&!p.contains(document.activeElement))$$('zone').focus();
  root.querySelectorAll('[data-go]').forEach(b=>b.setAttribute('aria-pressed',String(!!zone&&b.dataset.go===zone)));
  const h=$$('show');h.checked=!HIDDEN&&!PRIVATE;h.disabled=PRIVATE||!LEADERBOARD_URL;$$('showText').textContent=PRIVATE?'Your profile is private, so you are never shown':'Show me as a regular'}
function setZone(){const z=me.seat?me.seat.z:'';if(z!==zone||!root)zone=z;TALK_ERR='';drawSide()}
/* ---------- you, saved ---------- */
let HIDDEN=false,PRIVATE=false,LEVEL=null,REG_STATE='loading',SAVED=null,seatSent='',seatTimer=0;
const myName=()=>g_(()=>myShownName())||'You';
const who=()=>({deviceId:deviceId(),handle:guestHandle()});
// Sitting down is what makes you a regular. The last seat you settle into is
// sent once, a few seconds later, so seat hopping is not a stream of writes.
function tookSeat(s){tell('You sat down. '+zoneName(s.z)+'.');clearTimeout(seatTimer);seatTimer=setTimeout(()=>{if(me.seat!==s||HIDDEN||PRIVATE||seatSent===s.id)return;lbPost('lounge-save',{...who(),seat:s.id}).then(d=>{if(d?.ok)seatSent=s.id})},4000)}
function wear(look){me.look={...look};pup=look.pet!=='none'?{...(pup||{x:me.x+.7,y:me.y+.3,dir:0,path:[],seat:null,ph:2}),coat:look.pet}:null;if(pup&&blocked(pup.x,pup.y)){pup.x=me.x;pup.y=me.y}}
function seatRegulars(list){
  regulars.forEach(p=>{if(p.seat)p.seat.by=null});const mine=g_(()=>myProfileId());regulars=[];
  list.filter(r=>r&&r.pid!==mine).forEach(r=>{
    const s=SEATS.find(s=>s.id===r.seat&&!s.by)||SEATS.find(s=>s.z===String(r.seat).split(':')[0]&&!s.by)||SEATS.find(s=>!s.by&&s.z!==me.seat?.z);if(!s)return;
    const p=mk(r.name,r.team,{pid:r.pid,day:r.day,look:cleanLook(r.look)||looksFor(r.pid)});s.by=p;p.seat=s;p.x=s.x;p.y=s.y;p.dir=s.dir;
    if(p.look.pet!=='none'){const q=[[.62,.1],[-.62,.1],[.1,.62],[.1,-.62]].find(o=>!blocked(s.x+o[0],s.y+o[1]));if(q)p.pal={x:s.x+q[0],y:s.y+q[1],dir:0,path:[],coat:p.look.pet,ph:p.ph}}
    regulars.push(p)});
  people=[sully,dot,...regulars,me]}
let loadedAt=0;
// Called on a timer, and by paintLiveScores() whenever the live board changes.
function refreshGame(){const p=pastResults();if(JSON.stringify(p)!==JSON.stringify(PAST)){PAST=p;kick();if(root&&PANE==='past'&&$$('panel').querySelector('.lgPast'))drawSide()}
  const x=bigGame(),was=GAME;if(JSON.stringify(x)===JSON.stringify(was))return;GAME=x;redress();kick();if(!root)return;if(!zone||zone==='couch'||zone==='bar')drawSide();if(x&&was&&x.home===was.home&&x.hs!=null&&(x.hs!==was.hs||x.as!==was.as))act('Cheer',sully)}
async function load(){
  GAME=bigGame();PAST=pastResults();redress();
  if(!LEADERBOARD_URL||Date.now()-loadedAt<60000){drawSide();return}loadedAt=Date.now();
  const again=()=>{dirty=true;drawSide();kick()};
  talkLoad();const t0=Date.now(),wait=setInterval(()=>{const c=talkComp();if((TALK_TOPICS[c]!==undefined&&TALK_TOPICS[c]!==null&&TALK_MINE[c])||Date.now()-t0>15000){clearInterval(wait);again()}},250);
  fetch(LEADERBOARD_URL+'?action=lounge').then(r=>r.json()).then(d=>{if(!d?.ok)throw 0;REG_STATE='ok';seatRegulars(d.regulars||[]);again()}).catch(()=>{if(!regulars.length)REG_STATE='failed';drawSide()});
  fetchLeaderboard('all').then(b=>{LEADERS=(b||[]).filter(r=>Number(r.points)>0).sort((x,y)=>y.points-x.points).slice(0,8).map(r=>({name:r.name||r.handle,pid:r.pid,points:r.points}));again()});
  loadPlayers().then(()=>{const n=new Map();(PLAYERS||[]).forEach(p=>{if(p.team)n.set(p.team,(n.get(p.team)||0)+1)});PENNANTS=[...n].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,4).map(x=>x[0]);again()});
  const d=await lbPost('lounge-mine',who());
  if(d?.ok){HIDDEN=!!d.hidden;PRIVATE=!!d.private;LEVEL=d.level||null;me.team=d.team;const l=cleanLook(d.look);if(l){SAVED=l;wear(l);store.set('look',JSON.stringify(l))}if(MODE==='locker')drawLocker();again()}}
/* ---------- the locker room ---------- */
const level=()=>Number(LEVEL?.level)||0;
const lockOf=(k,v)=>{const r=LOUNGE_UNLOCKS[k+':'+v];return r&&r.level>level()&&!(SAVED&&SAVED[k]===v)?r.level:0};
const TABS=[['style','Hair and hats'],['kit','Jersey'],['extra','Extras'],['pet','Pup']];
let TRY=null,TAB='style',TURN=0,SAVING=false;
const picOf=(look,back=false,em='')=>sprite({...me,look,seat:null},back,false,false,0,em,false);
function paintBig(){
  const c=$$('big'),box=c.parentElement.getBoundingClientRect(),cw=c.clientWidth,ch=c.clientHeight;if(!cw||!ch||!box.width)return;
  // Painted at the shape it is shown in, so nothing at the edges is cropped.
  const has=TRY.pet!=='none',u=Math.max(3,Math.floor(Math.min(ch/60,cw/(has?46:30))*2)),w=c.width=Math.round(cw*2),h=c.height=Math.round(ch*2),q=c.getContext('2d');q.imageSmoothingEnabled=false;
  // Lockers, drawn at the same pixel size as the fan standing before them.
  const U=w/u,V=h/u,R=(x,y,a,b,k)=>{q.fillStyle=k;q.fillRect(Math.round(x*u),Math.round(y*u),Math.ceil(a*u),Math.ceil(b*u))},n=Math.max(2,Math.round(U/14)),L=U/n;
  R(0,0,U,V,'#17211f');for(let i=0;i<n;i++){const x=i*L;R(x+.5,3,L-1,V-15,'#223029');R(x+.5,3,L-1,1,'#31443a');R(x+L-1,3,.6,V-15,'#141c19');[7,9,11].forEach(y=>R(x+L/2-3.5,y,7,.8,'#141c19'));R(x+L-3.4,V/2,1.4,4,'#b4d62c')}
  R(0,V-12,U,12,'#4a2e1c');R(0,V-12,U,1,'#6b4226');for(let i=0;i<n;i++)R((i+.5)*L,V-11,.6,11,'#38220f');
  // The fan covers columns 8 to 27 of its sprite and a pup 9 to 26 of its own.
  const left=(U-(has?41:20))/2,p=picOf(TRY,TURN===1);R(left+2,V-6,16,1.4,'#2c1a10');q.drawImage(p,Math.round(left-8)*u,h-47*u,SW*u,SH*u);
  if(has){R(left+25,V-5,13,1.2,'#2c1a10');q.drawImage(dogPic(0,true,TRY.pet),Math.round(left+23-9)*u,h-46*u,SW*u,SH*u)}}
function tile(k,v){
  const lock=lockOf(k,v),b=btn('lgTile','',()=>{TRY={...TRY,[k]:v};if(k!=='style')TURN=0;drawLocker()});b.dataset.key=k+':'+v;b.setAttribute('aria-pressed',String(TRY[k]===v));if(lock)b.classList.add('locked');
  // Each tile frames the part it changes: [first column, first row, size].
  const c=el('canvas'),[x,y,n]={style:[4,8,28],kit:[4,14,28],extra:[2,8,32],pet:[7,24,20]}[k];c.width=c.height=n*CELL;c.setAttribute('aria-hidden','true');const q=c.getContext('2d');
  if(k!=='pet')q.drawImage(picOf({...TRY,[k]:v}),-x*CELL,-y*CELL);else if(v!=='none')q.drawImage(dogPic(0,false,v),-x*CELL,-y*CELL);else{q.fillStyle='#3c4a24';q.fillRect(28,38,24,4)}
  b.append(c,el('b','',LOOKS[k][v]),el('small','',lock?'Level '+lock:TRY[k]===v?'Wearing':'Yours'));if(lock)b.setAttribute('aria-label',`${LOOKS[k][v]}, unlocks at level ${lock}. Try it on.`);return b}
function swatches(k,name){const f=el('fieldset','lgSwatches');f.append(el('legend','lgLabel',name));Object.keys(LOOKS[k]).forEach(v=>{const b=btn('lgSwatch','',()=>{TRY={...TRY,[k]:v};drawLocker()});b.dataset.key=k+':'+v;b.style.setProperty('--c',k==='hair'?HR[v]:SK[v]);b.setAttribute('aria-label',LOOKS[k][v]);b.title=LOOKS[k][v];b.setAttribute('aria-pressed',String(TRY[k]===v));f.append(b)});return f}
function drawLocker(){
  const focus=document.activeElement?.dataset?.key;
  paintBig();$$('lname').textContent=myName();$$('lteam').textContent=me.team||'No team picked';
  $$('llevel').textContent='Level '+level();
  const nextAt=Math.min(...Object.values(LOUNGE_UNLOCKS).map(r=>r.level).filter(n=>n>level()));
  $$('lnext').textContent=Number.isFinite(nextAt)?`Level ${nextAt}: `+Object.keys(LOUNGE_UNLOCKS).filter(k=>LOUNGE_UNLOCKS[k].level===nextAt).map(k=>{const[a,b]=k.split(':');return LOOKS[a][b]}).join(', '):'Everything is unlocked';
  $$('ltabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key==='tab:'+TAB)));
  const box=$$('lbox');box.textContent='';
  if(TAB==='style'){const r=el('div','lgSwatchRow');r.append(swatches('hair','Hair color'),swatches('skin','Skin'));box.append(r)}
  if(TAB==='kit'){const r=el('label','lgNum','Number'),i=el('input');i.type='number';i.min=0;i.max=99;i.value=TRY.num;i.dataset.key='num';i.addEventListener('input',()=>{const n=Number(i.value);const ok=i.value!==''&&Number.isInteger(n)&&n>=0&&n<=99&&!NUMBERS_OFF.includes(n);i.setAttribute('aria-invalid',String(!ok));if(ok){TRY={...TRY,num:n};paintBig();box.querySelectorAll('.lgTile').forEach(b=>b.replaceWith(tile(...b.dataset.key.split(':'))));saveState()}else saveState('Pick another number from 0 to 99.')});r.append(i);const line=el('div','lgNumRow');line.append(r,btn('lgLink','Change your team',()=>openMyProfile()));box.append(line)}
  const grid=el('div','lgTiles');grid.dataset.n=Object.keys(LOOKS[TAB]).length;Object.keys(LOOKS[TAB]).forEach(v=>grid.append(tile(TAB,v)));box.append(grid);
  saveState();if(focus)root.querySelector(`[data-key="${focus}"]`)?.focus()}
function saveState(err){
  const need=['style','kit','extra','pet'].map(k=>[k,lockOf(k,TRY[k])]).filter(x=>x[1]),b=$$('lsave');
  b.disabled=!!err||!!need.length||SAVING||!LEADERBOARD_URL;b.textContent=SAVING?'Saving…':'Save look';
  $$('lnote').textContent=err||(need.length?need.map(([k,n])=>`${LOOKS[k][TRY[k]]} unlocks at level ${n}`).join('. ')+'.':'')}
async function saveLook(){
  SAVING=true;saveState();const look={...TRY},d=await lbPost('lounge-save',{...who(),look});SAVING=false;
  if(d?.ok){SAVED=look;wear(look);store.set('look',JSON.stringify(look));openLocker(false);tell('Look saved.')}else saveState(d?.error||'That did not save. Try again.')}
function openLocker(on){MODE=on?'locker':'room';root.classList.toggle('inLocker',on);$$('locker').hidden=!on;if(on){showRing(false);TRY={...me.look};TURN=0;drawLocker();$$('lback').focus()}else{drawSide();size();wake();$$('openLocker').focus()}}
/* ---------- a fan's card: hover with a mouse, tap on a phone ---------- */
let fanUp=null,fanTimer=0,touch=false;
const FANS=new Map();
// The fan under the pointer, nearest first. A head or a name both count.
const fanAt=p=>[...regulars].sort((a,b)=>depth(b)-depth(a)).find(f=>[bodyBox(f),f.tag].some(b=>{const m=touch?12/sc:4;return b&&p.sx>b.x-m&&p.sx<b.x+b.w+m&&p.sy>b.y-m/2&&p.sy<b.y+b.h+m/2}))||null;
function overFan(f){clearTimeout(fanTimer);if(f===fanUp)return;fanTimer=setTimeout(()=>showFan(f),f?120:220)}
function showFan(f){
  clearTimeout(fanTimer);const box=$$('fan');fanUp=f;box.hidden=!f;kick();if(!f)return;
  drawFan(f);const had=FANS.get(f.pid);if(had&&Date.now()-had.at<300e3)return;
  profileGet(f.pid).then(d=>{if(d?.ok&&d.profile)FANS.set(f.pid,{at:Date.now(),p:d.profile});if(fanUp===f)drawFan(f,!d?.ok)})}
function drawFan(f,failed){
  const box=$$('fan'),p=FANS.get(f.pid)?.p,st=p?.stats,lvl=st?.level?.level;
  const top=el('div','lgFanTop'),who=el('div');top.innerHTML=profileAvatarHTML(p||{name:f.name,pid:f.pid},'md');
  who.append(el('b','lgFanName',p?.name||f.name));if(lvl!=null)who.append(el('small','',`${profileClassYear(lvl).name}, level ${lvl}`));top.append(who);
  const facts=el('dl','lgFacts'),fact=(k,v)=>{const r=el('div');r.append(el('dt','',k),el('dd','',v));facts.append(r)};
  if(p?.team||f.team)fact('Team',homeShort(p?.team||f.team));
  if(st)fact("Pick 'Em",st.graded?`${st.hits} of ${st.graded} right`:'No graded picks yet');
  if(p?.fanSince)fact('Fan since',String(p.fanSince));
  fact('Last here',dayName(f.day).replace(/^./,c=>c.toUpperCase()));
  box.replaceChildren(top);if(p?.bio)box.append(el('p','lgFanBio',p.bio));box.append(facts);
  const on=p&&!p.badgesOff&&st?profileShownBadges(st).slice(0,5):[];
  if(on.length){const l=el('div','lgBadges');l.innerHTML=on.map(id=>profileBadgeImg(id,profileBadgeName(id,st))).join('');box.append(l)}
  if(!p)box.append(el('p','lgFanBio',failed?'The rest of this profile could not load.':'Loading…'));
  box.append(btn('lgBtn wide','View full profile',()=>openProfile(f.pid)));placeFan()}
function placeFan(){
  if(!regulars.includes(fanUp))return showFan(null);
  const box=$$('fan'),b=bodyBox(fanUp),l=b.x*sc+cx,r=(b.x+b.w)*sc+cx,w=box.offsetWidth,h=box.offsetHeight;
  const x=r+10+w<=vw-8?r+10:l-10-w>=8?l-10-w:Math.max(8,Math.min(vw-w-8,(l+r-w)/2)),y=Math.max(8,Math.min(vh-h-8,b.y*sc+cy-20));
  box.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`}
/* ---------- things to do ---------- */
let popped=null;
function show(id){['hoops','juke'].forEach(k=>$$(k).hidden=k!==id);if(id==='hoops')newGame();if(id==='juke')drawMoods();if(id){popped=document.activeElement;$$(id).querySelector('button').focus()}else if(popped){popped=null;cv.focus({preventScroll:true})}}
function pet(){show(null);dog.path=[];const q=[[.7,0,2],[-.7,0,0],[0,.7,3],[0,-.7,1]].find(o=>!blocked(dog.x+o[0],dog.y+o[1]));if(q)walk(me,dog.x+q[0],dog.y+q[1],()=>{me.dir=q[2];dog.love=performance.now();tell('Blitz wags his tail.');kick()})}
function standUp(){if(!me.seat)return;const s=me.seat;walk(me,s.sofa?s.ax:s.x,s.sofa?s.ay+.2:s.dir===1?s.y-.5:s.y+.5)}
function go(z){show(null);showRing(false);if(z==='dog')return pet();if(z==='hoops')return walk(me,2.7,9.6,()=>{me.dir=2;show('hoops')});if(z==='juke')return walk(me,1.7,7.5,()=>{me.dir=2;show('juke')});if(me.seat&&me.seat.z===z)return;const s=SEATS.find(s=>s.z===z&&!s.by);if(s)sitAt(me,s);else tell('Every seat there is taken.')}
function drawMoods(){$$('moods').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===mood)))}
/* pop-a-shot: stop the marker in the green */
let shots=0,made=0,mt=0,live=false;
const bestHoops=()=>Number(store.get('hoops'))||0;
function newGame(){shots=made=0;live=true;$$('hs').textContent='10 shots.'+(bestHoops()?` Your best is ${bestHoops()}.`:'');$$('shoot').textContent='Shoot';mt=performance.now();requestAnimationFrame(meter)}
const mpos=now=>{const k=((now-mt)/1100)%2;return(k>1?2-k:k)*100};
function meter(now){if($$('hoops').hidden||!live||VIEW!=='lounge')return;$$('mk').style.left=Math.max(0,mpos(now)-1)+'%';requestAnimationFrame(meter)}
function shoot(){if(!live)return newGame();const x=mpos(performance.now()),hit=x>=61&&x<=78;shots++;shot=performance.now();act('Shoot');if(hit)made++;
  if(shots>=10){live=false;const best=made>bestHoops();if(best)store.set('hoops',made);$$('hs').textContent=`${made} of 10 made.${best?' A new best.':bestHoops()?` Your best is ${bestHoops()}.`:''}`;$$('shoot').textContent='Play again'}else $$('hs').textContent=`${hit?'Swish':'Off the rim'}. ${made} of ${shots}.`}
/* ---------- pointer and keys ---------- */
function spot(e){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left-cx)/sc,y=(e.clientY-r.top-cy)/sc;let s=null,bd=17;SEATS.forEach(q=>{const[a,b]=iso(q.x,q.y,q.bar?22:14),d=Math.hypot(a-x,b-y);if(d<bd){bd=d;s=q}});const u=(x-OX)/TW,v=(y-OY)/TH;return{s,sx:x,sy:y,x:(u+v)/2,y:(v-u)/2}}
const inBox=(p,b,h)=>{const[a,c]=iso(b.x+b.w/2,b.y+b.d/2,h/2);return Math.abs(p.sx-a)<34&&Math.abs(p.sy-c)<h/2+16};
const onTv=p=>{const[a,b]=iso(TV.x,0,TV.z),x=p.sx-a,y=p.sy-b-x*.5;return x>-3&&x<TV.w+3&&y>-3&&y<TV.h+3};
function click(e){if(!ring.hidden)return showRing(false);const p=spot(e),f=fanAt(p);if(f)return touch?showFan(f===fanUp?null:f):openProfile(f.pid);if(touch&&fanUp)return showFan(null);if(p.s&&!p.s.by)return show(null),sitAt(me,p.s);if(Math.hypot(p.sx-iso(dog.x,dog.y)[0],p.sy-iso(dog.x,dog.y)[1]+9)<17)return pet();if(onTv(p)){if(zone&&zone!=='couch'&&zone!=='bar')standUp();return showPane('past')}if(inBox(p,JUKE,62))return go('juke');if(inBox(p,HOOP,70))return go('hoops');show(null);if(!blocked(p.x,p.y))walk(me,p.x,p.y)}
function build(host){
  host.innerHTML=`<div class="lg"><h2 class="srOnly">Lounge</h2>
<div class="lgStage" data-lg="stage"><canvas data-lg="c" tabindex="0" role="application" aria-label="The Lounge. Arrow keys walk, keys 1 to 5 are emotes. Every spot is also a button in the side panel."></canvas>
 <div class="lgRing" data-lg="ring" role="group" aria-label="Emotes" hidden></div>
 <div class="lgCorner"><button type="button" class="lgBtn" data-lg="emote" aria-expanded="false">Emote</button><button type="button" class="lgBtn" data-lg="openLocker">Locker room</button><button type="button" class="lgBtn" data-lg="sideShow" hidden>Show panel</button></div>
 <section class="lgFanCard" data-lg="fan" aria-label="Fan card" hidden></section>
 <section class="lgPop" data-lg="hoops" aria-label="Pop-a-shot" hidden><h3>Pop-a-shot</h3><div class="lgMeter"><i></i><b data-lg="mk"></b></div><p data-lg="hs" role="status"></p><div class="lgRow"><button type="button" class="lgBtn main" data-lg="shoot">Shoot</button><button type="button" class="lgBtn" data-close>Leave</button></div></section>
 <section class="lgPop" data-lg="juke" aria-label="Jukebox" hidden><h3>Set the mood</h3><div class="lgRow" data-lg="moods"></div><div class="lgRow"><button type="button" class="lgBtn" data-close>Leave</button></div></section></div>
<aside class="lgSide" aria-label="Lounge panel"><header class="lgHead"><h3 data-lg="zone" tabindex="-1"></h3><div class="lgHeadBtns"><button type="button" class="lgBtn" data-lg="stand">Stand up</button><button type="button" class="lgBtn" data-lg="sideHide">Hide</button></div></header>
 <div class="lgPanel" data-lg="panel"></div>
 <footer class="lgFoot"><h3 class="lgLabel">Go to</h3><div class="lgGo" data-lg="go"></div><label class="lgShow"><input type="checkbox" data-lg="show"><span data-lg="showText">Show me as a regular</span></label></footer></aside>
<section class="lgLocker" data-lg="locker" aria-label="Locker room" hidden><div class="lgFit"><canvas data-lg="big" role="img" aria-label="Your fan"></canvas><div class="lgCard"><div><h3 data-lg="lname"></h3><p data-lg="lteam"></p></div><button type="button" class="lgBtn" data-lg="lturn">Turn around</button></div><dl class="lgLevel"><dt data-lg="llevel"></dt><dd data-lg="lnext"></dd></dl></div>
 <div class="lgWardrobe"><header class="lgHead"><h3>Locker room</h3><button type="button" class="lgBtn" data-lg="lback">Back to the bar</button></header><div class="lgTabs" data-lg="ltabs" role="group" aria-label="What to change"></div><div class="lgBox" data-lg="lbox"></div><footer class="lgSave"><p data-lg="lnote" role="status"></p><button type="button" class="lgBtn main" data-lg="lsave">Save look</button></footer></div></section>
<p class="srOnly" data-lg="status" role="status"></p></div>`;
  root=host.firstElementChild;cv=$$('c');g=cv.getContext('2d');bg=document.createElement('canvas');ring=$$('ring');
  EMOTES.forEach(([k,n],i)=>{const b=btn('','',()=>{emote(k);showRing(false);cv.focus({preventScroll:true})}),c=el('canvas');c.width=c.height=136;c.setAttribute('aria-hidden','true');const a=-Math.PI/2+i*Math.PI*2/5;b.style.left=Math.round(Math.cos(a)*78)+'px';b.style.top=Math.round(Math.sin(a)*78)+'px';b.append(c,el('span','',n));ring.append(b)});
  [['bar','Bar'],['couch','Couch'],['hoops','Pop-a-shot'],['juke','Jukebox'],['dog','Pet Blitz'],['t','Free table']].forEach(([z,n])=>{const b=btn('lgBtn',n,()=>go(z==='t'?(TABLES.find(t=>t.id!==zone&&SEATS.some(s=>s.z===t.id&&!s.by))||TABLES[0]).id:z));b.dataset.go=z;$$('go').append(b)});
  TABS.forEach(([k,n])=>{const b=btn('lgTab',n,()=>{TAB=k;drawLocker()});b.dataset.key='tab:'+k;$$('ltabs').append(b)});
  Object.keys(MOODS).forEach(m=>$$('moods').append(btn('lgBtn',m,()=>{mood=m;store.set('mood',m);dirty=true;drawMoods();kick()})));
  root.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>show(null)));
  $$('emote').addEventListener('click',()=>showRing(ring.hidden,true));$$('openLocker').addEventListener('click',()=>openLocker(true));$$('lback').addEventListener('click',()=>openLocker(false));$$('lsave').addEventListener('click',saveLook);$$('lturn').addEventListener('click',()=>{TURN=1-TURN;paintBig()});$$('shoot').addEventListener('click',shoot);$$('stand').addEventListener('click',standUp);$$('sideHide').addEventListener('click',()=>setSide(false,true));$$('sideShow').addEventListener('click',()=>setSide(true,true));if(store.get('side')==='off')setSide(false);
  $$('show').addEventListener('change',async e=>{const hidden=!e.target.checked;HIDDEN=hidden;const d=await lbPost('lounge-save',{...who(),hidden});if(!d?.ok){HIDDEN=!hidden;tell('That did not save. Try again.')}else tell(hidden?'You are hidden from the regulars.':'You can be seen as a regular.');seatSent='';drawSide()});
  cv.addEventListener('pointerdown',e=>{touch=e.pointerType!=='mouse'});$$('stage').addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')overFan(null)});$$('fan').addEventListener('pointerenter',()=>clearTimeout(fanTimer));
  cv.addEventListener('pointermove',e=>{const q=spot(e),f=fanAt(q),h=f?null:q.s;if(e.pointerType==='mouse'){overFan(f);cv.style.cursor='pointer'}if(h!==hover){hover=h;kick()}});cv.addEventListener('click',click);
  cv.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key.startsWith('Arrow')){keys[e.key]=true;if(!e.repeat)move(.07);e.preventDefault();kick()}else if(/^[1-5]$/.test(e.key)){emote(EMOTES[e.key-1][0]);e.preventDefault()}});
  root.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!ring.hidden)showRing(false,true);else if(!$$('hoops').hidden||!$$('juke').hidden)show(null);else if(MODE==='locker')openLocker(false)});
  addEventListener('keyup',e=>{keys[e.key]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});document.addEventListener('visibilitychange',wake);
  new ResizeObserver(()=>{if(MODE==='room'&&VIEW==='lounge'){size();kick()}}).observe($$('stage'));
  new ResizeObserver(()=>{if(MODE==='locker'&&VIEW==='lounge')paintBig()}).observe($$('big').parentElement);
  if(document.fonts)document.fonts.ready.then(()=>{dirty=true;kick()});
  const pickSpot=()=>{for(let i=0;i<20;i++){const x=1+Math.random()*14,y=3+Math.random()*8;if(!blocked(x,y)&&!SEATS.some(s=>Math.hypot(s.x-x,s.y-y)<.8))return[x,y]}},every=(ms,f)=>setInterval(()=>{if(active())f()},ms);
  if(!calm){
  every(7000,()=>{const q=pickSpot();if(q&&!dot.path.length)walk(dot,...q)});
  every(11000,()=>{const q=pickSpot();if(q&&!dog.path.length&&!(dog.love&&performance.now()-dog.love<4000))dog.path=route(dog,{x:q[0],y:q[1]})});
  every(6500,()=>{sully.path=[{x:9.4+Math.random()*5,y:1.35}];sully.then=()=>{sully.dir=1}})}
  every(500,()=>{if(pup&&Math.hypot(pup.x-me.x,pup.y-me.y)>1.25){const q=[[.75,.2],[-.75,.2],[.2,.75],[.2,-.75]].map(o=>({x:me.x+o[0],y:me.y+o[1]})).find(q=>!blocked(q.x,q.y));if(q)pup.path=route(pup,q)}});
  every(30000,refreshGame);
  wear(cleanLook(g_(()=>JSON.parse(store.get('look')||'null')))||looksFor(g_(()=>deviceId())));}
window.MatchdayLounge={
  open(host){if(!root||!host.contains(root)){me.name=myName();build(host);size()}me.name=myName();load();wake()},
  live(){if(root&&VIEW==='lounge')refreshGame()},
  wake(){if(root){if(MODE==='room')size();wake()}},
};
})();
