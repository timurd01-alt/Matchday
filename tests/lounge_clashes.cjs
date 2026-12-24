// Runs the real Lounge drawing code with a recorder in place of the canvas and
// reports anything that stands inside something else, is painted in the wrong
// order, sticks out of its own footprint, or a seat nobody can walk up to.
// node tests/lounge_clashes.cjs app-lounge.js [towns|rooms]
const fs=require('fs'),vm=require('vm');let src=fs.readFileSync(process.argv[2],'utf8');
const rep=(a,b)=>{if(!src.includes(a))throw Error('missing '+a);src=src.replace(a,b)};
rep('const iso=(x,y,z=0)=>[','const iso=(x,y,z=0)=>(REC.pt(x,y,z),0)||[');
rep('function box(g,x,y,w,d,z,h,top,l,r){','function box(g,x,y,w,d,z,h,top,l,r){REC.box(x,y,w,d,z,h);');
rep('function glow(g,x,y,r,rgb,a,sq=1){','function glow(g,x,y,r,rgb,a,sq=1){return;');
rep('G.translate(-a,-b);f();G.restore()','G.translate(-a,-b);REC.grow=[x,y,k];f();REC.grow=null;G.restore()');
rep('window.MatchdayLounge={','window.__ev=s=>eval(s);window.MatchdayLounge={');
rep('.forEach(i=>{T_=tiers[i[2]];i[1]()});T_=g;','.forEach((i,n)=>{T_=tiers[i[2]];REC.open(n,i[0],i[2],String(i[1]).slice(4,46));i[1]();REC.close()});T_=g;');
let cur=null;const items=[];
const REC={grow:null,to(x,y,z){const s=REC.grow;return s?[s[0]+(x-s[0])*s[2],s[1]+(y-s[1])*s[2],(z+14)*s[2]-14]:[x,y,z]},pt(x,y,z){cur&&cur.p.push(REC.to(x,y,z))},box(x,y,w,d,z,h){if(!cur)return;const[a,b,c]=REC.to(x,y,z),k=REC.grow?REC.grow[2]:1;cur.b.push({x:a,y:b,z:c,w:w*k,d:d*k,h:h*k})},open(n,k,t,name){T=[1,0,0,1,0,0];cur={n,k,t,name,p:[],b:[],e:[1e9,1e9,-1e9,-1e9],tr:null};items.push(cur)},close(){cur=null},ink(x,y){if(!cur)return;const e=cur.e;e[0]=Math.min(e[0],x);e[1]=Math.min(e[1],y);e[2]=Math.max(e[2],x);e[3]=Math.max(e[3],y)}};
let T=[1,0,0,1,0,0],st=[];const ink=(x,y)=>REC.ink(T[0]*x+T[2]*y+T[4],T[1]*x+T[3]*y+T[5]);
const mul=(a,b,c,d,e,f)=>{const t=T;T=[t[0]*a+t[2]*b,t[1]*a+t[3]*b,t[0]*c+t[2]*d,t[1]*c+t[3]*d,t[0]*e+t[2]*f+t[4],t[1]*e+t[3]*f+t[5]]};
const M={save(){st.push(T)},restore(){T=st.pop()||[1,0,0,1,0,0]},transform:mul,translate(x,y){mul(1,0,0,1,x,y)},scale(x,y){mul(x,0,0,y,0,0)},rotate(r){const c=Math.cos(r),s=Math.sin(r);mul(c,s,-s,c,0,0)},setTransform(){T=[1,0,0,1,0,0]},
 moveTo:ink,lineTo:ink,fillRect(x,y,w,h){ink(x,y);ink(x+w,y+h)},roundRect(x,y,w,h){ink(x,y);ink(x+w,y+h)},arc(x,y,r){ink(x-r,y-r);ink(x+r,y+r)},ellipse(x,y,a,b){ink(x-a,y-b);ink(x+a,y+b)},quadraticCurveTo(a,b,c,d){ink(c,d)},measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})};
const ctx=new Proxy({},{get:(o,k)=>k in M?M[k]:k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)});
const elm=()=>new Proxy(function(){},{get:(o,k)=>k==='getContext'?()=>ctx:k===Symbol.toPrimitive?()=>'':k in o&&typeof o[k]!=='function'?o[k]:(k==='width'||k==='height')?10:elm(),set:()=>true,apply:()=>elm()});
const win={};const sb={__ctx:ctx,REC,window:win,document:{createElement:()=>elm(),addEventListener(){},hidden:false,querySelector:()=>null},matchMedia:()=>({matches:false,addEventListener(){}}),localStorage:{getItem:()=>null,setItem(){}},addEventListener(){},performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},console,Path2D:class{},devicePixelRatio:1,DATA:{},currentSportKey:()=>'ncaaf',Intl,navigator:{}};
vm.createContext(sb);vm.runInContext(src,sb);const ev=win.__ev;module.exports={ev,items,REC,ctx};
if(process.argv[3]==='rooms'){const bad=[];
 for(const n of ev('Object.keys(FLOORS)')){items.length=0;ev(`HALL=${JSON.stringify(n)};redress();arrange()`);
  ev('SOLID').forEach((b,i)=>{if(b.x<-20)return;REC.open(i,0,0,'');b.draw(ctx,b);REC.close();const p=items[items.length-1].p;
   const o=[Math.max(...p.map(q=>b.x-q[0])),Math.max(...p.map(q=>b.y-q[1])),Math.max(...p.map(q=>q[0]-b.x-b.w)),Math.max(...p.map(q=>q[1]-b.y-b.d))];if(p.length&&Math.max(...o)>.36)bad.push([n||'HOME','piece '+i+' sticks out',...o.map(v=>v.toFixed(2))].join(' '))});
  bad.push(...ev(`(()=>{const o=[],seen={};SEATS.forEach(s=>{const d=Math.hypot(s.ax-s.x,s.ay-s.y),w=ROOM.name+' '+s.z+' seat '+s.x.toFixed(1)+','+s.y.toFixed(1);if(!s.sofa&&(d<.3||d>3.1||blocked(s.ax,s.ay)))o.push(w+' has nowhere to stand');if(!seen[s.z]){seen[s.z]=1;if(!route({x:14.4,y:10.6},{x:s.ax,y:s.ay}).length)o.push(w+' cannot be reached')}});if(blocked(barEnd(),3.45)||!route({x:barEnd(),y:3.45},{x:14.4,y:10.6}).length)o.push(ROOM.name+' the waitress cannot leave the bar');return o})()`))}
 bad.forEach(b=>console.log(b));console.log('TOTAL',bad.length);return}
const names=ev('Object.keys(FLOORS)'),OX=ev('OX'),OY=ev('OY'),GZ=-14,out={};
const P=(x,y,z)=>[(x-y)*32,(x+y)*16-z];
const sil=b=>{const X=b.x+b.w,Y=b.y+b.d,Z=b.z+b.h;return[P(b.x,Y,b.z),P(X,Y,b.z),P(X,b.y,b.z),P(X,b.y,Z),P(b.x,b.y,Z),P(b.x,Y,Z)]};
const depthOf=(a,b)=>{let m=1e9;for(const o of[a,b])for(let i=0;i<6;i++){const p=o[i],q=o[(i+1)%6];let n=[q[1]-p[1],p[0]-q[0]];const l=Math.hypot(...n);if(l<1e-6)continue;n=n.map(v=>v/l);const f=v=>v.map(t=>t[0]*n[0]+t[1]*n[1]),u=f(a),w=f(b);m=Math.min(m,Math.min(Math.max(...u)-Math.min(...w),Math.max(...w)-Math.min(...u)))}return m};
for(const n of names){items.length=0;ev(`ROOM=${n?`dress(${JSON.stringify(n)})`:'PLAIN'};HALL=${JSON.stringify(n)};town(REC.ctx_,REC.ctx_,REC.ctx_)`.replace(/REC\.ctx_/g,'__ctx'));
 const [bh,ah,be]=ev(`TOWNS[${JSON.stringify(n)}]`),L=ev(`(()=>{const o=[];[1,0].forEach(f=>{const k=f?TOWNS[ROOM.name][1]:TOWNS[ROOM.name][2],q=LOCALS.filter(o=>(o.y>RD+1.6?1:0)===f).sort((a,b)=>f?a.x-b.x:a.y-b.y),n=Math.min(q.length,STAY[k]||2);[...Array(n)].forEach((_,i)=>o.push(q[n>1?Math.round(i*(q.length-1)/(n-1)):0]))});return o})()`);
 items.forEach(i=>{const g=i.p.filter(p=>Math.abs(p[2]-GZ)<.5),big=i.b.filter(b=>b.w>=.3&&b.d>=.3&&b.h>=3);const s=[i.e[0]-OX,i.e[1]-OY,i.e[2]-OX,i.e[3]-OY];
  if(i.b.length){const q=i.b;i.vol=q.slice();{const u=i.p.filter(p=>p[2]>GZ+1);if(u.length&&!i.name.includes('L.shops')){const mn=k=>Math.min(...u.map(p=>p[k])),mx=k=>Math.max(...u.map(p=>p[k]));i.air={x:mn(0),y:mn(1),z:mn(2),w:mx(0)-mn(0),d:mx(1)-mn(1),h:mx(2)-mn(2)};i.vol.push(i.air)}}const x=Math.min(...q.map(b=>b.x)),y=Math.min(...q.map(b=>b.y)),z=Math.min(...q.map(b=>b.z));i.bb={x,y,z,w:Math.max(...q.map(b=>b.x+b.w))-x,d:Math.max(...q.map(b=>b.y+b.d))-y,h:Math.max(...q.map(b=>b.z+b.h))-z}}
  else if(i.p.length){const p=g[0]||i.p[0],xs=g.length?g:[p];const x0=Math.min(...xs.map(p=>p[0])),x1=Math.max(...xs.map(p=>p[0])),y0=Math.min(...xs.map(p=>p[1])),y1=Math.max(...xs.map(p=>p[1]));const base=P((x0+x1)/2,(y0+y1)/2,GZ);const h=Math.max(4,base[1]-s[1]),r=x1-x0>.2||y1-y0>.2?.02:Math.min(.35,(s[2]-s[0])/2/45*.6);i.can=(s[2]-s[0])/2/45;i.blob=1;i.bb={x:x0-r,y:y0-r,z:GZ,w:x1-x0+2*r,d:y1-y0+2*r,h};i.vol=[i.bb]}});
 const list=items.filter(i=>i.bb);L.forEach((l,j)=>list.push({name:'person',k:l.x+l.y,t:1.5,n:1e3+j,bb:{x:l.x-.25,y:l.y-.25,z:GZ,w:.5,d:.5,h:75},blob:1,vol:[{x:l.x-.25,y:l.y-.25,z:GZ,w:.5,d:.5,h:75}]}));
 const f=v=>+v.toFixed(1),tag=i=>`<${i.name}>/t${i.t}(${f(i.bb.x)},${f(i.bb.y)} ${f(i.bb.w)}x${f(i.bb.d)}x${f(i.bb.h)}@${f(i.bb.z)})`;
 const bad=[];for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const a=list[i],b=list[j];let hit=0;
  for(const p of a.vol)for(const q of b.vol){const ox=Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x),oy=Math.min(p.y+p.d,q.y+q.d)-Math.max(p.y,q.y),oz=Math.min(p.z+p.h,q.z+q.h)-Math.max(p.z,q.z);if(ox>.03&&oy>.03&&oz>1)hit=Math.max(hit,Math.min(ox,oy))}
  if(hit){bad.push(['INSIDE',f(hit),tag(a),tag(b)].join(' '));continue}
  const A=a.bb,B=b.bb,fr=(u,v)=>u.x>=v.x+v.w-.02||u.y>=v.y+v.d-.02||u.z>=v.z+v.h-.5,af=fr(A,B),bf=fr(B,A);if(af===bf)continue;const dp=depthOf(sil(A),sil(B));if(dp<3)continue;
  const later=a.t!==b.t?a.t>b.t:a.k!==b.k?a.k>b.k:a.n>b.n;if(af!==later)bad.push(['ORDER',f(dp),tag(a),af?'should cover':'should be behind',tag(b)].join(' '))}
 out[n||'HOME']={town:[bh,ah,be,ev('land().mark'),ev('land().yard')].join(' '),bad}}
let tot=0;for(const[k,v]of Object.entries(out)){tot+=v.bad.length;console.log('\n## '+k+' | '+v.town+' | '+v.bad.length);v.bad.forEach(b=>console.log('  '+b))}console.log('TOTAL',tot);
