/* The bar itself: 11 by 9 metres, brick and oak, with the street and campus around it. */
const BARKEY=new URLSearchParams(location.search).get('bar'),T=THEMES[BARKEY]||THEMES.main,ART=/[?&]art=1/.test(location.search);
const RX=11,RY=9,WZ=4.12,fl=Math.floor;
/* The room has no ceiling, so nothing may hang from one. Every piece is noted here as it is drawn,
   and check_floating.py follows each one down to the floor, a table or a wall. */
const REC=[],NAMES=[''];let PART=0;const part=n=>{NAMES.push(n);PID=PART=NAMES.length-1},own=(n,f)=>(...q)=>{const was=PART;part(n);f(...q);PID=PART=was},note=(a,b,c,d,e,f,rd=0)=>REC.push({n:NAMES[PART],g:PART,rd,b:[a,b,c,d,e,f]});
{const B=box,O=obox,C=cyl,A=ball,S=screen;box=(...q)=>{note(...q);B(...q)};obox=(x,y,a,b,w,d,...q)=>{const r=Math.max(w,d);note(x-r,y-r,a,x+r,y+r,b,1);O(x,y,a,b,w,d,...q)};cyl=(x,y,a,b,r0,r1,...q)=>{const r=Math.max(r0,r1);note(x-r,y-r,a,x+r,y+r,b,1);C(x,y,a,b,r0,r1,...q)};ball=(x,y,z,a,b,c,m)=>{note(x-a,y-b,z-c,x+a,y+b,z+c,1);A(x,y,z,a,b,c,m)};screen=(f,a,z,b,c,at)=>{f?note(a,at-.02,z,b,at,c):note(at-.02,a,z,at,b,c);return S(f,a,z,b,c,at)}}
const OAK='#8a5a34',DARK='#4a2d1c',WALN=T.floor,BRICK=T.brick,IRON='#33353f',BRASS='#c79a4b',CREAM='#e8dcc0',GREENL=T.rug,LEATH=T.leath,SLATE='#5d6370',GRND=T.ground,ROOF=T.snow?T.ground:'#565760',CARTOP=T.snow?T.ground:T.car,SNOW=T.ground;
const SEATS=[],BLOCK=[],LAMPS=[];
const blk=(a,b,c,d)=>BLOCK.push([a,b,c,d]);
function wood(along,w=.26,len=1.7,am=.55){return(x,y,z,nx,ny,nz)=>{const a=along?y:x,b=along?x:y,row=fl(b/w),f=b/w-row,sh=hsh(row,3)*len,seg=fl((a+sh)/len),g=(a+sh)/len-seg;OF=(hsh(row,seg)-.5)*am*2+(hsh(fl(a*9),fl(b*24),row)-.5)*.35;if(nz>.5&&(f<.13||g<.022))OF-=.95}}
function grain(x,y,z,nx,ny,nz){OF=(hsh(fl((x+y)*5),fl(z*24))-.5)*.4}
function brick(x,y,z,nx){const a=fl((nx>.5?-y:x)*UX+400),r=fl(z*UZ/4),o=(r&1)*4,c=fl((a+o)/8);const q=hsh(r,c,7);OF=(q-.5)*1.1;if(T.brick==='#8f4a3a'){if(q>.93)RM=ramp('#6d3a33');else if(q<.07)RM=ramp('#a8604a')};if(fl(z*UZ)%4===0||(a+o)%8===0){RM=ramp('#7d6a60');OF=-1.5}}
function brickW(face){return(x,y,z,nx,ny,nz)=>{if(nz>.5){RM=ramp(DARK);return}
  if(z<1.02){RM=ramp(T.wains);const a=face?x:y,k=(a*2)%1;OF=(hsh(fl(a*2),9)-.5)*.5;if(k<.07||k>.93)OF-=.7;else if(k<.14||z>.92)OF+=.5;if(z>.98){RM=ramp(OAK);OF=.3}if(z<.12)OF-=.5;return}if(T.wall==='brick')brick(x,y,z,nx);else{RM=ramp(T.wc);WALLS[T.wall](x,y,z,nx)}}}
function sign(face,a0,z0,a1,z1,at,draw,mats){face?note(a0,at-.05,z0,a1,at,z1):note(at-.05,a0,z0,at,a1,z1);const w=Math.round((a1-a0)*UX),hh=Math.round((z1-z0)*UZ),p=new Int32Array(w*hh);draw(p,w,hh);const ms=mats.map(m=>m&&[ramp(m[0]),m[1]||0,m[2]||0]);
  const m={r:0,e:0,t(x,y,z){const a=face?x:y,u=fl(face?(a-a0)*UX:(a1-a)*UX),v=fl((z1-z)*UZ);if(u<0||v<0||u>=w||v>=hh)return false;const k=ms[p[v*w+u]];if(!k)return false;RM=k[0];OF=k[1];EM=k[2]}};
  const G0=[a0,z0,a1,z1],c=face?corners(a0,at-.02,z0,a1,at,z1):corners(at-.02,a0,z0,at,a1,z1),[a,b,e,d]=bounds(c);
  for(let py=b;py<=d;py++)for(let px=a;px<=e;px++){const u=(px+.5-OX)/UX,v=(py+.5-OY)/UY,bx=(u+v)/2,by=(v-u)/2,s=at-(face?by:bx),x=bx+s,y=by+s,z=s*K,q=face?x:y;if(q<a0||q>=a1||z<z0||z>=z1)continue;put(py*W+px,s,face?0:1,face?1:0,0,m,x,y,z)}}
const rect=(p,w,hh,x,y,rw,rh,c)=>{for(let j=Math.max(0,y);j<Math.min(hh,y+rh);j++)for(let i=Math.max(0,x);i<Math.min(w,x+rw);i++)p[j*w+i]=c};

/* Lights that stand on something or are fixed to a wall. */
const GLOW='#ffe2a0',lampTop=(x,y,z,c,r=.17,hh=.2)=>{cyl(x,y,z,z+hh,r,r*.55,M(c,(X,Y,Z)=>{EM=0;if(Z<z+.05){RM=ramp(GLOW);EM=.92}}),0);LAMPS.push([x,y,z])};
tableLamp=own('table lamp',tableLamp);function tableLamp(x,y,z,c='#1f6a4c'){cyl(x,y,z,z+.03,.085,.075,M(BRASS),0);cyl(x,y,z+.03,z+.26,.018,.018,M(BRASS,()=>{OF=.5}),0);lampTop(x,y,z+.24,c,.155,.17)}
candle=own('candle',(x,y,z)=>{cyl(x,y,z,z+.13,.06,.07,M(GLOW,(X,Y,Z)=>{EM=Z>z+.09?.95:.72}),0);LAMPS.push([x,y,z+.1])});floorLamp=own('floor lamp',floorLamp);function floorLamp(x,y,c=CREAM){cyl(x,y,0,.05,.17,.15,M(IRON),0);cyl(x,y,.05,1.5,.024,.024,M(BRASS),0);cyl(x,y,1.46,1.82,.25,.15,M(c,(X,Y,Z)=>{RM=ramp('#ffd89a');EM=Z<1.52?.95:.8-(Z-1.52)*.5}),0);LAMPS.push([x,y,1.5]);blk(x-.12,y-.12,x+.12,y+.12)}
gooseneck=own('wall light',gooseneck);function gooseneck(y,c=T.shade){box(0,y-.07,3.2,.04,y+.07,3.4,M(BRASS),0);box(.02,y-.018,3.29,.46,y+.018,3.325,M(BRASS,()=>{OF=.4}),0);lampTop(.46,y,3.09,c,.19,.22)}
chair=own('stool',chair);function chair(x,y,zh,a,id,at){cyl(x,y,.0,.03,.17,.17,M(IRON),0);cyl(x,y,.03,zh-.06,.035,.035,M('#6b6f7a'),0);cyl(x,y,zh-.06,zh,.19,.2,M(LEATH,(X,Y,Z,nx,ny,nz)=>{if(nz>.5)OF=.35}));SEATS.push({id,x,y,z:zh,a,at,high:zh>.6});blk(x-.16,y-.16,x+.16,y+.16)}
mug=own('mug',mug);function mug(x,y,z,full=.8){cyl(x,y,z,z+.14,.045,.05,M('#d08a28',(X,Y,Z)=>{if(Z>z+.105){RM=ramp('#f4ead2');OF=.6}}),0)}
plate=own('plate',plate);function plate(x,y,z,c='#b5552f'){cyl(x,y,z,z+.02,.12,.12,M(CREAM),0);ball(x,y,z+.03,.08,.07,.05,M(c))}
function booth(x){ // two benches facing across a table, under the big screen
  const L=(X0,X1,bk)=>{box(X0,.75,0,X1,2.35,.44,M('#3a2216',grain));box(X0+.02,.77,.44,X1-.02,2.33,.52,M(LEATH,(x,y,z,nx,ny,nz)=>{OF=nz>.5?.35:0;if(((y-.77)*2.55)%1<.07)OF-=.8}));box(bk,.72,0,bk+.14,2.38,1.12,M(LEATH,(x,y,z,nx,ny,nz)=>{if(z<.45||nx<.5&&ny>.5&&z<.95){RM=ramp('#3a2216')}else if(z>1.05){RM=ramp(OAK);OF=.3}else{const q=((y-.72)*3.6)%1;OF=q<.12?-.8:q<.3?.3:0}}))};
  L(x,x+.58,x-.1);L(x+1.62,x+2.2,x+2.12);
  box(x+.72,.85,.7,x+1.48,2.25,.76,M(OAK,(X,Y,Z,nx,ny,nz)=>{wood(1,.2,1.4,.3)(X,Y,Z,nx,ny,nz);if(nz<.5)OF-=.4}));box(x+1.02,1.4,0,x+1.18,1.6,.7,M(IRON));
  blk(x-.12,.7,x+2.28,2.4);
  SEATS.push({id:'b'+x+'a',x:x+.34,y:1.95,z:.52,a:.0,at:[x+.7,2.65],soft:1},{id:'b'+x+'b',x:x+1.86,y:1.95,z:.52,a:Math.PI,at:[x+1.5,2.65],soft:1},{id:'b'+x+'c',x:x+.34,y:1.2,z:.52,a:0,at:[x+.7,2.65],soft:1},{id:'b'+x+'d',x:x+1.86,y:1.2,z:.52,a:Math.PI,at:[x+1.5,2.65],soft:1})}

/* what grows outside */
const TREE={...TREE_MORE,
  pine:gz=>(x,y,k=1)=>{cyl(x,y,gz,gz+.4*k,.08,.07,M('#4b3a35'),0);for(let i=0;i<4;i++)cyl(x,y,gz+(.3+i*.42)*k,gz+(.95+i*.45)*k,(.62-i*.13)*k,.04,M('#2f5145',(X,Y,Z,nx,ny,nz)=>{OF=(hsh(fl(X*18),fl(Y*18),fl(Z*22))-.5)*1.1;if(T.snow&&hsh(fl(X*18),fl(Y*18),i)>.62){RM=ramp(SNOW);OF=-.3}}),0)},
  oak:gz=>(x,y,k=1)=>{cyl(x,y,gz,gz+1.1*k,.11,.07,M('#4b3a2c'),0);for(let i=0;i<11;i++){const a=i*2.4,r=.5*k*(.4+hsh(i,x*7|0)*.7);ball(x+Math.cos(a)*r,y+Math.sin(a)*r,gz+1.2*k+hsh(i,3)*.7*k,.38*k,.38*k,.3*k,M('#3f6b3a',(X,Y,Z)=>{OF=(hsh(fl(X*20),fl(Z*20))-.5)*1.5;if(hsh(fl(X*16),fl(Z*16),9)>.965)RM=ramp('#d98aa8')}))}},
  scrub:gz=>(x,y,k=1)=>{cyl(x,y,gz,gz+.75*k,.07,.05,M('#5a4030'),0);for(let i=0;i<8;i++){const a=i*2.4,r=.4*k*(.5+hsh(i,x*7|0)*.6);ball(x+Math.cos(a)*r,y+Math.sin(a)*r,gz+.8*k+hsh(i,3)*.35*k,.34*k,.34*k,.22*k,M('#7d7a3c',(X,Y,Z)=>{OF=(hsh(fl(X*20),fl(Z*20))-.5)*1.5}))}},
  bare:gz=>(x,y,k=1)=>{box(x-.35,y-.35,gz,x+.35,y+.35,gz+.05,M('#3a3038'),0);const b=(X,Y,Z,a,t,l,r)=>{if(l<.12)return;const n=Math.ceil(l/.035);let px=X,py=Y,pz=Z;for(let i=0;i<=n;i++){const f=i/n;px=X+Math.cos(a)*Math.sin(t)*l*f;py=Y+Math.sin(a)*Math.sin(t)*l*f;pz=Z+Math.cos(t)*l*f;ball(px,py,pz,r,r,r,M('#6b5648'))}b(px,py,pz,a+.9,t+.35,l*.64,r*.72);b(px,py,pz,a+3.6,t+.3,l*.66,r*.72);if(l>.5)b(px,py,pz,a+2.1,t*.3,l*.7,r*.75)};b(x,y,gz,1,.02,1.0*k,.06)}};
const PATHLIGHTS=[[-4.6,2.2],[-4.6,6.2],[-2.6,6.5],[18.95,-.8],[3.4,17.35],[10.3,17.35],[-.6,-5.95]];let BIG,TVA,TVB,CABTV;const WORDS=[];
/* The town around the Matchday bar. Flat things are part of the ground; everything else stands on it.
   Tall pieces stay behind the bar, so nothing outside ever covers the room. */
const inside=(x,y,a,b,c,d)=>x>a&&x<c&&y>b&&y<d;
/* Two streets cross at the corner of the bar; the back street ends the side street in a T.
   Lane lines and stop lines end before a crossing, and nothing is painted where streets meet. */
const ROADS=[[13.1,-5.2,18.4,40],[-24,11.1,40,16.6],[-24,-5.2,40,-2]],MEET=[[13.1,11.1,18.4,16.6],[13.1,-5.2,18.4,-2]];
const CROSS=[[11.2,11.1,12.8,16.6,1],[18.7,11.1,20.3,16.6,1],[13.1,9.2,18.4,10.8,0],[13.1,16.9,18.4,18.5,0]];
const STOPS=[[10.6,14,10.82,16.3],[20.7,11.4,20.92,13.7],[13.4,8.6,15.6,8.82],[15.9,18.9,18.1,19.12]];
const LANES=[[15.69,-1.2,15.81,7.9,0],[15.69,19.4,15.81,40,0],[-24,13.79,10.3,13.91,1],[21.2,13.79,40,13.91,1],[-24,-3.66,12,-3.54,1],[19.3,-3.66,40,-3.54,1]];
const CORNERS=[[18.4,8.8,20.7,11.1],[18.4,16.6,20.7,18.9],[10.8,16.6,13.1,18.9]];
const PATH=T.path||'#8b8f9b',cap=o=>{if(T.snow){RM=ramp(SNOW);OF=o}};
function TOWN(x,y,n){if(x<-4.3&&PARK[T.land]?.back?.(x,y,n))return 1;const ln=(c,w=.05)=>Math.abs(c)<w;
  if(inside(x,y,19.3,-1.6,24.7,5.6)){ // a neighborhood court, swept clear of snow
    const u=x-22,v=y-2,e=Math.min(x-19.3,24.7-x,y+1.6,5.6-y);RM=ramp(T.court?T.court[0]:'#6a4a46');OF=n*.5-.4;const hoop=Math.hypot(u,y+.7);if(Math.abs(u)<.95&&y<1){RM=ramp(T.court?T.court[1]:'#3d5a7d');OF=n*.4-.4}
    if(e<.3&&e>.22||ln(Math.abs(u)-.95)&&y<1.05&&e>.3||ln(y-1)&&Math.abs(u)<1||ln(hoop-3.1,.05)&&e>.3||ln(Math.hypot(u,y-1)-.75)&&y>1){RM=ramp(CREAM);OF=-.8}if(e<.22&&n>.18)cap(-.35);return 1}
  if(T.land!=='clock'){if(inside(x,y,-3,17.6,12,30)&&PARK[T.land].ground(x,y,n))return 1}else if(inside(x,y,-3,17.6,12,30)){ // the park across the street: a skating pond, a loop path and tracks in the snow
    const u=(x-6.6)/3.1,v=(y-20.4)/1.9,r=Math.hypot(u,v);if(r<1){RM=ramp('#8fb4d6');OF=n*.3-.1;const q=Math.sin(x*3.1+y*1.7)*.5+Math.sin(x*1.3-y*2.9);if(Math.abs(q)<.045)OF=.7;if(r>.93)OF-=.7;return 1}if(r<1.09){RM=ramp('#7a7f8d');OF=n-.7;return 1}
    if(r>1.32&&r<1.55||Math.abs(x-11.6)<.3&&y>18.8&&y<20.6){RM=ramp('#8b8f9b');OF=n*.6-.5;return 1}}
  if(Math.hypot(x-3.3,y+7.6)<1.05||Math.abs(x-3.3)<.28&&y<-5.6&&y>-7||Math.abs(y+7.6)<.25&&x>-.9&&x<3.3&&!(x<.7)){RM=ramp(PATH);OF=n*.6-.5;return 1}
  const quad=inside(x,y,-6.1,-1.4,-4.2,11)&&(Math.abs(y-7.1)<.3||Math.abs(y-1.4)<.3);if(quad){RM=ramp(PATH);OF=n*.6-.5;return 1}
  if(inside(x,y,18.4,6.4,19.7,8.8)){RM=ramp('#8b8f9b');OF=n*.6-.4;if(x<18.62){RM=ramp('#9aa0ae');OF=0}return 1}
  if(!T.snow){if(T.land==='city'){const lot=[[-24,-24,3.6,-8.9],[20.9,6.9,40,10.5],[20.9,19.2,40,40]].find(r=>inside(x,y,...r));if(lot){const e=Math.min(x-lot[0],lot[2]-x,y-lot[1],lot[3]-y);RM=ramp(e<.1?'#a3a6ad':'#78855a');OF=e<.1?.4:n*1.1-.4;if(e>=.1&&hsh(fl(x*8),fl(y*8),7)>.93)RM=ramp('#a8803f');return 1}OF=n*.5-.3;if((x*.62%1+1)%1<.03||(y*.62%1+1)%1<.03)OF-=.6;return 1}
    if(hsh(fl(x*7),fl(y*7),5)>.95){RM=ramp(T.tuft);OF=n-.3}return 1}
  const st=(a,b)=>{const t=Math.abs(((a*1.6)%1+1)%1-.5);return Math.abs(b-(((a*1.6|0)%2)?.09:-.09))<.05&&t<.22};if(inside(x,y,-6,8.4,-4.3,10.8)&&st(y,x+5.1)||inside(x,y,1,17,3.4,30)&&st(y,x-2.2-Math.sin(y)*.2)||inside(x,y,20.8,8.6,30,11)&&st(x,y-9.9-Math.sin(x)*.2)){OF-=1.1;return 1}
  /* snow pushed off the road, along every curb */
  const b=Math.min(...[[x,18.4,24],[y,16.6,22]].map(([v,a])=>v>a?v-a:9),y<-5.2?-5.2-y:9);if(b<.34){OF=.35+n*.9-b*1.6}return 1}
function around(gz){
  const bench=own('bench',(x,y,al)=>{const B=(a,b,c,d,e,f,m)=>al?box(x+a,y+b,c,x+d,y+e,f,m,0):box(x+b,y+a,c,x+e,y+d,f,m,0);for(const a of[.08,.86])B(a,.05,gz,a+.06,.35,gz+.3,M(IRON));B(0,0,gz+.28,1,.4,gz+.34,M('#7a4e2d',(X,Y,Z,nx,ny,nz)=>{if(nz>.5&&hsh(fl(X*9),fl(Y*9))>.6){cap(-.2)}}));B(0,0,gz+.34,1,.06,gz+.66,M('#7a4e2d'))});
  const pole=own('path light',(x,y)=>{cyl(x,y,gz,gz+.12,.09,.07,M(IRON),0);cyl(x,y,gz+.12,1.25,.028,.025,M(IRON),0);ball(x,y,1.34,.11,.11,.12,M('#ffe0a0',null,.95))});
  const bush=own('hedge',(x0,y0,x1,y1,h=.34)=>box(x0,y0,gz,x1,y1,gz+h,M(T.leaf||'#2f5145',(X,Y,Z,nx,ny,nz)=>{const q=hsh(fl(X*18),fl(Y*18),fl(Z*20));OF=(q-.5)*1.3;if(nz>.5&&q>.3){cap((q-.6)*.6-.2)}}),0));
  const fence=own('fence',(x0,x1,y)=>{for(let x=x0;x<=x1+.01;x+=.9)box(x,y,gz,x+.07,y+.07,gz+.5,M('#6b4e3a'),0);for(const z of[.18,.38])box(x0,y+.015,gz+z,x1+.07,y+.055,gz+z+.06,M('#7d5c44',(X,Y,Z,nx,ny,nz)=>{if(nz>.5){cap(-.2)}}),0)});
  const can=own('trash can',(x,y)=>{cyl(x,y,gz,gz+.42,.13,.15,M('#2f4a3c',(X,Y,Z)=>{OF=(Z*22|0)%3?0:-.6}),0);cyl(x,y,gz+.42,gz+.47,.16,.12,M(IRON),0)});
  const tr=own('street tree',TREE[T.tree==='round'||T.tree==='bare'?'pine':T.tree](gz)),tb=own('bare tree',TREE[T.snow||T.land==='city'||T.land==='chapel'?'bare':T.tree](gz));
  const statue=own('founder statue',(sx,sy)=>{box(sx-.3,sy-.3,gz,sx+.3,sy+.3,gz+.5,M('#8b8f9b',(X,Y,Z,nx)=>{if(nx>.5&&Z>gz+.2&&Z<gz+.34&&Math.abs(Y-sy)<.18){RM=ramp(BRASS);OF=.3}}),0);cyl(sx,sy,gz+.5,gz+1.0,.12,.1,M('#5f7d70'),0);ball(sx,sy,gz+1.05,.16,.17,.17,M('#5f7d70'));ball(sx,sy,gz+1.33,.09,.09,.11,M('#5f7d70'))});
  PATHLIGHTS.forEach(p=>pole(...p));
  /* campus side */
  if(T.land==='clock'){tr(-5.3,-.6,1);tr(-5.2,3.6,.85);tb(-5.1,9.6,1.5);bench(-5.1,5.0,0);bench(-5.1,7.7,0);
  statue(-5.25,6.25);}else PARK[T.land].quad({gz,tr,tb,bench,bush,can,statue});
  part('bike rack');for(let i=0;i<4;i++){const y=7.3+i*.26;for(let k=0;k<=12;k++){const a=k/12*Math.PI;ball(-2.55+Math.cos(a)*.17,y,gz+.18+Math.sin(a)*.2,.022,.022,.022,M('#39415a'))}for(const s of[-.17,.17])cyl(-2.55+s,y,gz,gz+.19,.022,.022,M('#39415a'),0)}
  /* across the street from the shops */
  part('mailbox');box(12.0,-6.05,gz,12.34,-5.75,gz+.62,M('#2f5a96',(X,Y,Z,nx,ny,nz)=>{if(Z>gz+.44&&Z<gz+.5)RM=ramp(CREAM);if(nz>.5){cap(-.2)}}),0);
  can(8.2,-5.9);can(9.4,10.45);bench(6.4,-6.0,1);
  part('hydrant');cyl(12.55,5.95,gz,gz+.3,.09,.08,M('#c2402f'),0);ball(12.55,5.95,gz+.33,.085,.085,.08,M('#c2402f'));ball(12.64,5.95,gz+.2,.04,.05,.05,M('#c79a4b'));
  part('newspaper boxes');[['#c2402f',5.7],['#2f5a96',5.98]].forEach(([c,x])=>box(x,10.3,gz,x+.24,10.52,gz+.46,M(c,(X,Y,Z,nx,ny,nz)=>{if(ny>.5&&Z>gz+.2&&Z<gz+.38&&X>x+.04&&X<x+.2){RM=ramp('#e8dcc0');OF=-.6}if(nz>.5){cap(-.2)}}),0));
  bench(2.9,10.3,1);
  /* the little square behind the bar, seen over the right wall */
  tr(.3,-7.5,1.05);tr(1.9,-10.2,1.15);tb(-1.6,-8.3,1.2);tr(-3.2,-6.9,.9);bush(-2.6,-6.75,1.9,-6.42);bench(.9,-6.1,1);can(2.35,-5.95);
  part('fountain');cyl(3.3,-7.6,gz,gz+.3,.62,.62,M('#8b8f9b',(X,Y,Z,nx,ny,nz)=>{if(nz>.5){const r=Math.hypot(X-3.3,Y+7.6);RM=ramp(r<.5?'#8fb4d6':T.snow?SNOW:'#a5a8b0');OF=r<.5?-.1:-.2}}),0);cyl(3.3,-7.6,gz+.3,gz+.85,.1,.08,M('#8b8f9b'),0);cyl(3.3,-7.6,gz+.85,gz+.95,.28,.3,M('#8b8f9b',(X,Y,Z,nx,ny,nz)=>{if(nz>.5){cap(-.1)}}),0);
  /* the court */
  part('street hoop');cyl(22,-1.25,gz,1.85,.05,.045,M(IRON),0);box(21.97,-1.25,1.72,22.03,-.86,1.78,M(IRON),0);box(21.55,-.9,1.5,22.45,-.84,2.12,M('#dfe4ea',(x,y,z,nx,ny)=>{if(ny>.5&&(Math.min(x-21.55,22.45-x,z-1.5,2.12-z)<.05||Math.abs(Math.abs(x-22)-.2)<.03&&z<1.9&&z>1.62||Math.abs(z-1.88)<.03&&Math.abs(x-22)<.2))RM=ramp('#c2402f')}),0);for(let i=0;i<16;i++){const a=i/16*6.283;ball(22+Math.cos(a)*.17,-.64+Math.sin(a)*.17,1.62,.025,.025,.025,M('#e2672c'))}
  part('left-out basketball');ball(20.6,3.6,gz+.12,.12,.12,.12,M('#c96a2c',(X,Y,Z,nx,ny,nz)=>{if(Math.abs(nx-ny)<.14)OF=-1.2}));bench(19.0,1.2,0);fence(19.2,24.6,-1.95);bush(19.2,6.0,22.2,6.4);can(19.1,2.8);tr(23.6,7.6,.9);
  /* the bus stop, low glass walls so the street shows behind it */
  part('bus stop');for(const[x,y]of[[18.7,6.9],[19.35,6.9],[18.7,8.5],[19.35,8.5]])cyl(x,y,gz,1.0,.03,.03,M(IRON),0);box(18.6,6.8,1.0,19.45,8.6,1.08,M('#3a4256',(X,Y,Z,nx,ny,nz)=>{if(nz>.5){cap(-.15)}}),0);box(19.2,7.05,gz+.26,19.36,8.35,gz+.32,M('#7a4e2d'),0);for(const y of[7.15,8.2])box(19.24,y,gz,19.32,y+.05,gz+.26,M(IRON),0);
  /* the park */
  if(T.land!=='clock')return PARK[T.land].park({gz,tr,tb,bench,bush,fence,can});
  fence(-1.6,2.9,17.25);fence(3.9,9.4,17.25);bench(4.6,17.75,1);bench(7.6,17.75,1);tb(1.4,18.6,1.35);tr(-.6,19.6,.95);tr(-2.4,18.6,.85);
  part('snowman');ball(2.9,19.3,gz+.24,.27,.27,.25,M('#f3f0ea',()=>{OF=1.1}));ball(2.9,19.3,gz+.62,.2,.2,.19,M('#f3f0ea',()=>{OF=1.1}));ball(2.9,19.3,gz+.93,.15,.15,.15,M('#f3f0ea',(X,Y,Z,nx,ny,nz)=>{OF=1.1;if(nz<.3&&nz>.0&&Math.abs(Math.abs(nx-ny)-.35)<.12&&nx+ny>.9){RM=ramp('#16181f')}}));cyl(2.9,19.3,gz+1.04,gz+1.08,.17,.17,M('#1f5a46'),0);cyl(2.9,19.3,gz+1.08,gz+1.28,.11,.11,M('#1f5a46'),0);cyl(2.9,19.3,gz+.76,gz+.83,.17,.17,M('#c2402f'),0);ball(3.02,19.42,gz+.92,.06,.06,.025,M('#e2672c'))}

function build(){
  /* outside: snow, street, sidewalk */
  const gz=-.28;
  part('ground');box(-24,-24,gz-.1,40,40,gz,M(SNOW,(x,y)=>{const n=hsh(fl(x*12),fl(y*12))*.45;OF=(Math.sin(x*.7+y*.3)+Math.sin(y*.8-x*.25))*.1+n*.55-.32;if(hsh(fl(x*5),fl(y*5),3)>.93&&n>.2)OF-=.45;
    const walk=(x>-1.7&&x<12.9&&y>-1.7&&y<10.9),road=ROADS.some(r=>inside(x,y,...r));
    if(road){RM=ramp('#3d4150');OF=n*.8-.5;if(CROSS.some(([a,b,c,d,k])=>inside(x,y,a+.12,b+.12,c-.12,d-.12)&&(((k?y-b:x-a)/.62)%1+1)%1<.52)){RM=ramp('#aeb4c2');OF=-.2}
      else if(STOPS.some(r=>inside(x,y,...r))){RM=ramp('#aeb4c2');OF=-.35}else if(LANES.some(([a,b,c,d,k])=>inside(x,y,a,b,c,d)&&(((k?x-a:y-b)*.55)%1+1)%1<.549)){RM=ramp("#c9b070");OF=0}}
    else if(CORNERS.some(r=>inside(x,y,...r))){RM=ramp('#8b8f9b');OF=n*.6-.4;if((x*1.25%1+1)%1<.06||(y*1.25%1+1)%1<.06)OF-=.7}
    else if(walk){RM=ramp('#7d818e');OF=n*.6-.5;if((x*1.25%1+1)%1<.06||(y*1.25%1+1)%1<.06)OF-=.8;if(x>12.6||y>10.6){RM=ramp('#9aa0ae');OF=0}if(T.snow&&n>.62&&(x>12||y>10)){RM=ramp(SNOW);OF=-.3}}
    else if(x<-3.2&&x>-4.2||y<-5.6&&y>-6.3){RM=ramp('#8b8f9b');OF=n*.5-.4;if((x*1.25%1+1)%1<.06||(y*1.25%1+1)%1<.06)OF-=.6}
    else if(!TOWN(x,y,n))return;}),0);
  around(gz);
  const rim=(a,b,c,d,z)=>{const m=M('#a39a94',(x,y,z,nx,ny,nz)=>{if(nz>.5){cap(.35)}else OF=-.3});box(a-.05,b-.05,z-.04,c+.05,b+.12,z+.16,m,0);box(a-.05,b+.12,z-.04,a+.12,d-.12,z+.16,m,0);box(c-.12,b+.12,z-.04,c+.05,d-.12,z+.16,m,0);box(a-.05,d-.12,z-.04,c+.05,d+.05,z+.16,m,0)};
  part('campus');/* the campus across the quad, and the clock tower */
  const win=(w,g)=>(x,y,z,nx,ny,nz)=>{if(nz>.5){RM=ramp(ROOF);OF=-.2;return}if(T.land!=='barn')brick(x,y,z,nx);const a=nx>.5?y:x,u=((a/w)%1+1)%1,v=((z+.28)/1.05)%1;if(u>.3&&u<.7&&v>.3&&v<.8){const on=hsh(fl(a/w),fl((z+.28)/1.05),g)>.45;RM=ramp(on?'#ffca72':'#2a3146');OF=0;EM=on?.72:0;if(u>.48&&u<.53)RM=ramp('#3a3038'),EM=0}else if(v>.24&&v<=.3&&u>.26&&u<.74)RM=ramp('#c9b79c')};
  if(T.land!=='clock')LAND[T.land](gz,win);else{
  box(-9.6,-1.5,gz,-6.2,4.2,2.6,M(BRICK,win(.9,1)),0);box(-9.6,7.2,gz,-6.4,10.4,1.7,M(BRICK,win(.95,2)),0);rim(-9.6,-1.5,-6.2,4.2,2.6);rim(-9.6,7.2,-6.4,10.4,1.7);box(-8.4,.6,2.6,-7.9,1.1,3.15,M(BRICK,(x,y,z,nx,ny,nz)=>{if(nz>.5)RM=ramp(DARK);else brick(x,y,z,nx)}),0);
  box(-6.9,4.9,gz,-5.5,6.3,4.3,M(BRICK,(x,y,z,nx,ny,nz)=>{if(nz>.5)return;brick(x,y,z,nx);const c=nx>.5?y-5.6:x+6.2,d=Math.hypot(c,z-3.5);if(d<.46){RM=ramp('#f3e6c4');EM=.86;if(d>.38){RM=ramp('#3a3038');EM=0}else if(Math.abs(c)<.03&&z>3.5&&z<3.82||Math.abs(z-3.5)<.03&&c<0&&c>-.24){RM=ramp('#2a2230');EM=.02}}else if(z>4.15||z<.1){RM=ramp('#c9b79c')}else if(Math.abs(c)<.16&&z>1&&z<2.2){RM=ramp('#ffca72');EM=.6}}),0);
  cyl(-6.2,5.6,4.3,5.4,.78,.04,M('#3f5e58'),0);
  }
  part('shops');/* shops across the street */
  (T.shops||[['#7d5a44','#a33b32','PIZZA'],['#6a5a66','#2f6e8f','RECORDS'],['#8a6b4a','#3c7a55','DINER']]).forEach(([c,aw,n],i)=>{const x0=4.6+i*4.1,x1=x0+3.9;
    box(x0,-9.8,gz,x1,-6.6,2.5-(i%2)*.4,M(c,(x,y,z,nx,ny,nz)=>{if(nz>.5){RM=ramp(ROOF);OF=-.2;return}brick(x,y,z,nx);RM=RM===ramp(BRICK)?ramp(c):RM;if(ny>.5&&z<.95&&z>-.1&&x>x0+.3&&x<x1-.3){RM=ramp('#ffcf7e');EM=.7;OF=(hsh(fl(x*6),fl(z*5))-.5)*1.2;if(((x-x0)*1.1)%1<.06){RM=ramp('#33283a');EM=0}}else if(ny>.5&&z>1.6&&((x-x0)*.9)%1>.35&&((x-x0)*.9)%1<.72&&z<2.1){RM=ramp(hsh(i,fl((x-x0)*.9))>.5?'#ffca72':'#2a3146');EM=hsh(i,fl((x-x0)*.9))>.5?.62:0}}),0);
    box(x0+.15,-6.6,.98,x1-.15,-6.05,1.2,M(aw,(x)=>{if(((x-x0)*2)%1<.5){RM=ramp(CREAM)}}),0);const top=2.5-(i%2)*.4;rim(x0+.06,-9.8,x1-.06,-6.66,top);box(x0+1.2+i*.5,-8.8,top,x0+1.75+i*.5,-8.3,top+.42,M('#8a919f',(x,y,z,nx,ny,nz)=>{if(nz>.5){cap(-.1)}else if((z*14|0)%2)OF-=.8}),0)});
  part('tree');/* trees and street lamps */
  let tree=(x,y,k=1)=>{cyl(x,y,gz,gz+1.1*k,.09,.05,M('#4b3a35'),0);for(let i=0;i<9;i++){const a=i*2.4,r=.42*k*(.5+hsh(i,x*7|0)*.6);ball(x+Math.cos(a)*r,y+Math.sin(a)*r,gz+1.15*k+hsh(i,3)*.75*k,.34*k,.34*k,.3*k,M('#3d5c50',(X,Y,Z,nx,ny,nz)=>{if(nz>.45&&hsh(fl(X*20),fl(Y*20))>.35){RM=ramp(SNOW);OF=-.1}else OF=(hsh(fl(X*20),fl(Z*20))-.5)*1}))}};
  TREE[T.tree]&&(tree=TREE[T.tree](gz));tree(-1.3,10.5,.95);tree(T.land==='clock'?12.55:12.3,-.9,T.land==='clock'?.95:.85);
  const lamp=(x,y)=>{cyl(x,y,gz,gz+.2,.1,.08,M(IRON),0);cyl(x,y,gz+.2,2.3,.035,.03,M(IRON),0);cyl(x,y,2.3,2.62,.1,.15,M('#ffe0a0',null,.95),0);cyl(x,y,2.62,2.78,.18,.02,M(IRON),0)};
  part('street lamp');lamp(1.15,10.35);lamp(3.2,-5.95);
  /* a car parked at the curb, clear of the crossing: wheels first, then body, glass and lights */
  const car=own('car',(CX,cy,CC,CR,away=1)=>{for(const y of[cy+.62,cy+2.5])for(const x of[CX+.07,CX+1.37])ball(x,y,gz+.25,.09,.27,.25,M('#1b1d25',(X,Y,Z)=>{if(Math.hypot(Y-y,Z-gz-.25)<.13){RM=ramp('#9aa0ae');OF=0}}));
  box(CX,cy,gz+.2,CX+1.4,cy+3.1,gz+.66,M(CC,(x,y,z,nx,ny,nz)=>{const v=y-cy;if(nz>.5){if(T.snow&&hsh(fl(x*7),fl(y*7))>.42){RM=ramp(SNOW);OF=-.2}return}if(nx>.5){for(const c of[.62,2.5])if(Math.hypot(v-c,z-gz-.25)<.33){RM=ramp('#1b1d25');OF=0;return}if(Math.abs(v-1.55)<.03||Math.abs(v-1.0)<.03&&z>gz+.3)OF=-1.2;if(z>gz+.6)OF=.6;if(z>gz+.5&&z<gz+.56&&(v>1.4&&v<1.52||v>1.9&&v<2.02)){RM=ramp('#9aa0ae')}}if(ny>.5){if(z>gz+.42&&z<gz+.58&&(x<CX+.3||x>CX+1.1)){RM=ramp(away?'#e0604c':'#ffe9b0');EM=.62}else if(z>gz+.3&&z<gz+.44&&x>CX+.47&&x<CX+.93){RM=ramp(CREAM)}else if(z<gz+.3){RM=ramp('#2a2d36')}}}),0);
  box(CX+.13,cy+.75,gz+.66,CX+1.27,cy+2.6,gz+1.12,M(CC,(x,y,z,nx,ny,nz)=>{if(nz>.5){RM=ramp(CR);OF=-.05;return}const v=y-cy-.75;if(z>gz+.72&&z<gz+1.05){if(nx>.5&&(v>.1&&v<.88||v>.98&&v<1.75)||ny>.5&&x>CX+.23&&x<CX+1.17){RM=ramp('#26304a');OF=(z-gz-.8)*2+(hsh(fl(y*3+z*5),2)>.7?.6:0)}}}),0);});{const[p,q]=T.cars||['#8a3a32','#c9b27a'];car(13.45,2.4,T.car,CARTOP,0);car(13.45,-1.8,p,T.snow?T.ground:p,0);car(16.75,.6,q,T.snow?T.ground:q)}
  part('floor');/* floor and walls */
  box(0,0,gz,RX,RY,0,M(WALN,(x,y,z,nx,ny,nz)=>{if(nz<.5){brick(x,y,z+1,nx);OF-=.5;if(z>-.07){RM=ramp(DARK);OF=.4}return}wood(0,.25,1.9,.5)(x,y,z,nx,ny,nz);
    if(x>10.88||y>8.88){RM=ramp(DARK);OF=.5;return}
    if(x>3.7&&x<7.5&&y>3.35&&y<5.75){const e=Math.min(x-3.7,7.5-x,y-3.35,5.75-y);RM=ramp(e<.1?CREAM:e<.2?T.rug2:GREENL);OF=e<.1?-.7:(hsh(fl(x*24),fl(y*24))-.5)*.5-.2;if(e>.32&&e<.38){RM=ramp(CREAM);OF=-1}}
    if(x>9.1&&x<10.7&&y>7.5&&y<8.7){RM=ramp('#2b2d35');OF=(hsh(fl(x*24),fl(y*24))-.5)*.4;const e=Math.min(x-9.1,10.7-x,y-7.5,8.7-y);if(e<.08)RM=ramp('#8b9a2a')}}),0);
  box(-.22,-.22,gz,RX,0,WZ,M(BRICK,brickW(1)));box(-.22,0,gz,0,RY,WZ,M(BRICK,brickW(0)));
  part('window');/* window on the back right wall */
  const pane=own('window',(face,a0,a1)=>{box(...(face?[a0-.08,0,1.08,a1+.08,.07,2.78]:[0,a0-.08,1.08,.07,a1+.08,2.78]),M('#3a2216',grain),0);
    sign(face,a0,1.16,a1,2.7,.09,(p,w,hh)=>{for(let j=0;j<hh;j++)for(let i=0;i<w;i++){let c=j<hh*.52?1:2;const far=T.g===null&&!/^(rowhouse|bridge|mill)$/.test(T.land)||T.land==='barn'||T.land==='water'||T.land==='columns'||T.land==='chapel',b=far?hh*(T.land==='water'?.66:.52)-hsh(fl(i/2),face*5+2)*(T.land==='water'?2:6):hsh(fl(i/9),face*5+2)*12+hh*.32;if(j>b&&j<hh*.72)c=3;if(!far&&c===3&&i%5<2&&j%6<3&&hsh(fl(i/5),fl(j/6),3)>.55)c=4;if(j>=hh*.72)c=5;if(hsh(i,j,face)>.985)c=5;if(i%fl(w/3)===0||j===fl(hh*.36))c=6;p[j*w+i]=c}},[null,['#33456b',0,.42],['#4b5b80',0,.45],['#262b40',0,.3],['#ffca72',0,.8],[T.snow?'#9fb0cc':T.ground,0,T.snow?.5:.3],['#3a2216',.2]])});
  pane(1,.55,2.35);pane(0,7.0,8.6);
  part('big screen');/* the big screen */
  box(3.1,0,1.22,7.9,.1,3.44,M('#17181d'),0);BIG=screen(1,3.2,1.3,7.8,3.36,.115);
  part('bar');/* the bar, on the left wall */
  box(0,.9,0,.42,6.1,.92,M('#3a2216',(x,y,z,nx,ny,nz)=>{grain(x,y,z);const k=(y*1.35)%1;if(k<.06)OF-=1;else if(nx>.5&&z>.12&&z<.8&&k>.14&&k<.9){RM=ramp('#20333c');OF=.2;if(hsh(fl(y*12),fl(z*4))>.4&&(z*4)%1>.25){RM=ramp(['#5d8a4b','#b98a3c','#8f3b2f','#c8c2b0'][fl(hsh(fl(y*12),fl(z*4),5)*4)]);OF=.1}}if(z>.88)RM=ramp(OAK)}));
  part('bottle shelves');for(const z of[1.2,1.62]){box(0,1.05,z,.3,5.95,z+.04,M(OAK),0)}
  for(let i=0;i<62;i++){const r=i%2,z=r?1.66:1.24,y=1.13+(i>>1)*.155,k=hsh(i,2),c=['#8c4a22','#c08a2e','#46704a','#d8cfb4','#2f5872','#7c2c2c','#a96b2c'][fl(k*7)],hh=.2+hsh(i,4)*.12;if(hsh(i,8)<.06)continue;cyl(.16,y,z,z+hh*.66,.045,.045,M(c,(X,Y,Z)=>{if(Z>z+.05&&Z<z+.13&&k>.4){RM=ramp(CREAM);OF=-.4}}),0);cyl(.16,y,z+hh*.66,z+hh,.018,.018,M(c),0)}
  box(0,1.0,2.02,.36,6,2.1,M(OAK),0);
  part('bar counter');box(1.5,.85,0,2.0,6.2,1.02,M('#4a2d1c',(x,y,z,nx,ny,nz)=>{grain(x,y,z);const k=(y*1.12)%1;if(nx>.5){if(k<.05||k>.95)OF-=.9;else if(k<.12||z>.88||z<.16)OF+=.45;if(z<.1)RM=ramp(IRON)}}));
  box(1.42,.78,1.02,2.16,6.28,1.1,M(OAK,(x,y,z,nx,ny,nz)=>{if(nz>.5)wood(1,.25,2.4,.25)(x,y,z,nx,ny,nz);else OF=.5}));
  for(const y of[1.0,2.7,4.4,6.08])box(1.98,y-.02,.2,2.13,y+.02,.24,M(BRASS),0);box(2.1,.9,.2,2.16,6.2,.25,M(BRASS,()=>{OF=.8}),0);
  part('beer taps');box(1.62,2.62,1.1,1.74,3.28,1.16,M(BRASS),0);for(let i=0;i<4;i++){cyl(1.68,2.71+i*.16,1.1,1.42,.022,.022,M(BRASS,()=>{OF=.6}),0);cyl(1.68,2.71+i*.16,1.42,1.6,.028,.035,M(['#8f2f2a','#1f5a46','#c79a4b','#24466e'][i]),0)}
  mug(1.9,2.2,1.1);mug(1.86,5.0,1.1);plate(1.86,4.08,1.1);
  blk(0,.7,2.2,6.3);[1.5,2.45,3.4,4.35,5.3].forEach((y,i)=>chair(2.62,y,.76,Math.PI,'s'+i,[3.05,y]));
  part('small screens');/* two smaller screens over the bottles, and the sign */
  box(0,1.15,2.16,.1,2.95,2.98,M('#17181d'),0);TVA=screen(0,1.2,2.2,2.9,2.94,.115);part('small screens');box(0,4.05,2.16,.1,5.85,2.98,M('#17181d'),0);TVB=screen(0,4.1,2.2,5.8,2.94,.115);
  part('round M sign');sign(0,2.98,2.3,4.02,2.88,.05,(p,w,hh)=>{for(let j=0;j<hh;j++)for(let i=0;i<w;i++){const d=Math.hypot(i-w/2+.5,j-hh/2+.5);p[j*w+i]=d<7.6?d>6.1?2:1:0}const M5=[[0,4],[0,3],[0,2],[0,1],[0,0],[1,1],[2,2],[3,1],[4,0],[4,1],[4,2],[4,3],[4,4]];M5.forEach(([a,b])=>{p[(b+fl(hh/2)-2)*w+a+fl(w/2)-2]=2})},[null,['#14181c'],['#c8e23a',0,.92]]);
  /* chalkboard with the night's special, and pennants */
  part('booth');/* booths, rail of framed pictures */
  booth(3.15);part('booth');booth(5.75);
  part('booth table');mug(3.98,1.78,.76);plate(4.3,1.95,.76,'#c9772f');mug(6.58,1.78,.76);plate(6.9,1.95,.76,'#8a5a2a');tableLamp(4.05,1.36,.76,T.shade);tableLamp(6.65,1.36,.76,T.shade);
  part('couch');/* couch, seen from behind, facing the game */
  box(4.35,4.55,.0,6.95,5.35,.4,M('#4a2414',(x,y,z)=>{if(z<.09)RM=ramp(DARK)}));box(4.5,4.5,.4,6.8,5.1,.5,M(LEATH,(x,y,z,nx,ny,nz)=>{OF=nz>.5?.4:0;if(((x-4.5)*1.305)%1<.04)OF-=.9}));
  box(4.35,5.08,0,6.95,5.36,.86,M(LEATH,(x,y,z,nx,ny,nz)=>{if(ny>.5){const u=((x-4.35)*3.1+((fl(z*7)&1)*.5))%1,v=(z*7)%1;OF=z<.1?-2:(u<.12&&v<.35)?-1:v>.8?.3:0}else if(nz>.5)OF=.6}));box(4.25,4.5,0,4.5,5.36,.64,M(LEATH,(x,y,z,nx,ny,nz)=>{if(nz>.5)OF=.5}));box(6.8,4.5,0,7.05,5.36,.64,M(LEATH,(x,y,z,nx,ny,nz)=>{if(nz>.5)OF=.5}));
  blk(4.2,4.45,7.1,5.4);[4.95,5.65,6.35].forEach((x,i)=>SEATS.push({id:'c'+i,x,y:4.85,z:.5,a:-Math.PI/2,at:[x,4.2],soft:1}));
  part('coffee table');box(5.0,3.5,.3,6.3,4.05,.36,M(OAK,wood(0,.2,1.5,.3)));for(const[a,b]of[[5.05,3.55],[6.2,3.55],[5.05,3.95],[6.2,3.95]])box(a,b,0,a+.06,b+.06,.3,M(IRON),0);mug(6.15,3.62,.36);plate(5.9,3.75,.36,'#d9a441');blk(4.95,3.45,6.35,4.1);
  part('high table');/* high table */
  const ht=(x,y,n)=>{cyl(x,y,0,.04,.28,.28,M(IRON),0);cyl(x,y,.04,1.02,.045,.045,M(IRON),0);cyl(x,y,1.02,1.07,.42,.42,M(OAK,(X,Y,Z,nx,ny,nz)=>{if(nz>.5)OF=(hsh(fl(Y*18),fl(X*4))-.5)*.5+.1}));blk(x-.35,y-.35,x+.35,y+.35);mug(x-.2,y+.2,1.07);mug(x+.25,y-.05,1.07);
    [0,1,2].forEach(i=>{const a=[-.785,2.356,-2.356][i];chair(x+Math.cos(a)*.72,y+Math.sin(a)*.72,.76,a+Math.PI,n+i,[x+Math.cos(a)*1.15,y+Math.sin(a)*1.15])})};
  ht(9.2,4.5,'h');part('high table');ht(3.7,7.6,'g');
  part('pool table');/* pool table */
  box(6.2,6.7,.0,8.5,8.0,.62,M('#3a2216',(x,y,z)=>{grain(x,y,z);if(z<.5&&!(x<6.5||x>8.2||y<6.95||y>7.75))OF-=1}));box(6.1,6.6,.62,8.6,8.1,.78,M(OAK,(x,y,z,nx,ny,nz)=>{if(nz>.5){const e=Math.min(x-6.1,8.6-x,y-6.6,8.1-y);if(e>.14){RM=ramp('#1f6a4c');OF=(hsh(fl(x*24),fl(y*24))-.5)*.25;const cx=Math.min(Math.abs(x-6.24),Math.abs(x-7.35),Math.abs(x-8.46)),cy=Math.min(Math.abs(y-6.74),Math.abs(y-7.96));if(Math.hypot(cx,cy)<.09){RM=ramp('#101014')}}else{OF=.3;if((x*2.4)%1<.08&&e>.05&&e<.09)RM=ramp(CREAM)}}}));
  [[6.9,7.2,'#e8dcc0'],[7.7,7.4,'#b5332c'],[7.95,7.1,'#d6a22e'],[7.5,7.7,'#24466e'],[8.1,7.6,'#1b1b20'],[7.2,6.95,'#6a2f5e']].forEach(([x,y,c])=>ball(x,y,.815,.045,.045,.045,M(c,(X,Y,Z,nx,ny,nz)=>{if(nz>.75)OF=1})));
  blk(6.0,6.5,8.7,8.2);
  part('Pop-a-shot');/* Pop-a-shot cage in the corner */
  box(9.47,.2,0,10.67,2.6,.62,M('#24304a',(x,y,z,nx,ny,nz)=>{if(nx>.5&&z>.18&&z<.5){RM=ramp('#b4d62c');OF=-1;if(z>.22&&z<.46)RM=ramp('#24304a')}if(ny>.5&&z>.5)RM=ramp('#b4d62c')}));
  box(9.52,.25,.62,10.62,2.55,.68,M('#6b4a34',(x,y)=>{OF=-.2+y*.15}),0);
  for(const x of[9.47,10.62])box(x,.25,.68,x+.05,2.55,.78,M('#8b91a0'),0);box(9.6,0,2.52,10.54,.16,2.6,M('#8b91a0',(x,y,z,nx,ny,nz)=>{if(ny>.5&&z<2.575){RM=ramp('#e6f0ff');EM=.9}}),0);box(9.98,.27,1.71,10.16,.4,1.77,M('#c2402f'),0);
  for(const x of[9.75,10.36])for(const z of[1.8,2.24])box(x,0,z,x+.05,.22,z+.05,M(IRON),0);part('backboard');box(9.55,.2,1.62,10.6,.28,2.42,M('#dfe4ea',(x,y,z,nx,ny)=>{const e=Math.min(x-9.55,10.6-x,z-1.62,2.42-z);if(e<.05||(Math.abs(Math.abs(x-10.07)-.22)<.03&&z<2.12&&z>1.76)||(Math.abs(z-2.1)<.03&&Math.abs(x-10.07)<.24)||(Math.abs(z-1.78)<.03&&Math.abs(x-10.07)<.24))RM=ramp('#c2402f')}),0);
  for(let i=0;i<20;i++){const a=i/20*6.283;ball(10.07+Math.cos(a)*.19,.52+Math.sin(a)*.19,1.74,.028,.028,.028,M('#e2672c'))}
  part('basketballs');[[9.8,1.8],[10.2,2.05],[10.4,1.7],[9.95,2.2]].forEach(([x,y])=>ball(x,y,.8,.11,.11,.11,M('#c96a2c',(X,Y,Z,nx,ny,nz)=>{if(Math.abs(nx-ny)<.14||Math.abs(nz-.1)<.1)OF=-1.2})));
  blk(9.37,0,10.77,2.7);
  part('arcade');/* the games cabinet, at the end of the bar */
  const arcade=(a,b)=>{box(.06,a,0,.7,b,1.62,M('#24304a',(x,y,z,nx,ny,nz)=>{if(ny>.5){const k=x+z*.55;if(k>.72&&k<.86){RM=ramp('#b4d62c');OF=-.6}else if(k>.9&&k<.98){RM=ramp('#c2402f')}if(x>.66||z<.1||z>1.58)OF-=.8}
      if(nx>.5){if(z>1.4&&z<1.57&&y>a+.04&&y<b-.04){RM=ramp('#ffd98a');EM=.85;OF=((y-a)*22|0)%4===0?-2.4:0}else if(z<.62&&z>.12&&y>a+.12&&y<b-.12){RM=ramp('#1a2238');if(z>.34&&z<.44&&Math.abs(y-(a+b)/2)<.1){RM=ramp('#e6a13a');EM=.6}}}}));
    box(.7,a+.02,.78,.9,b-.02,.86,M('#33405f',(x,y,z,nx,ny,nz)=>{if(nz>.5){const v=(y-a)/(b-a);if(Math.hypot((v-.25)*.55,x-.8)<.045){RM=ramp('#c2402f');OF=1}else if([.55,.7,.85].some(q=>Math.hypot((v-q)*.55,x-.8)<.03)){RM=ramp('#ffd98a');OF=.6}}}));
    CABTV=screen(0,a+.05,.92,b-.05,1.34,.715);blk(0,a-.08,.95,b+.05)};
  part('jukebox');/* jukebox by the window */
  box(8.1,.05,0,8.8,.6,1.35,M('#7c2c24',(x,y,z,nx,ny,nz)=>{if(ny>.5){const c=Math.abs(x-8.45);if(z>.85&&z<1.25&&c<.26){RM=ramp('#ffd98a');EM=.8;OF=(hsh(fl(x*20),fl(z*9))-.6)*1.6}else if(c>.28){RM=ramp('#e6a13a');EM=.7}else if(z>.2&&z<.75&&fl(z*24)%3===0)RM=ramp(BRASS)}}));blk(8.05,0,8.85,.7);
  part('plant');/* plants, a coat stand, the sandwich board at the door */
  const plant=own('plant',(x,y)=>{cyl(x,y,0,.36,.16,.21,M('#8a5138'));for(let i=0;i<12;i++){const a=i*2.4,r=.1+.2*hsh(i,x*9|0);ball(x+Math.cos(a)*r,y+Math.sin(a)*r,.5+hsh(i,6)*.5,.12,.12,.16,M('#3f7350',(X,Y,Z)=>{OF=(hsh(fl(X*22),fl(Z*26))-.5)*1.4}))}blk(x-.22,y-.22,x+.22,y+.22)});arcade(6.4,6.95);if(T.corner){part('corner piece');CORNER[T.corner](.55,8.45);blk(.1,8.0,1,8.95);part('plant')}else plant(.45,8.72);
  part('door');/* the step up from the sidewalk, and the board beside it */
  box(9.0,RY,gz,10.8,RY+.42,-.13,M('#8b8f9b',(x,y,z,nx,ny,nz)=>{OF=nz>.5?(x<9.08||x>10.72||y>RY+.36?1.6:.7):-.7}));
  part('street board');obox(8.0,10.15,gz,gz+.95,.27,.05,0,M(OAK,(X,Y,z,nx,ny)=>{const v=z-gz;if(ny>.5&&v>.14&&v<.88&&Math.abs(X)<.21){RM=ramp('#23302b');OF=(v>.62&&v<.68||v>.45&&v<.5||v>.3&&v<.34)&&Math.abs(X)<.15&&hsh(fl(X*24),fl(v*28))>.25?4:0}}));
  floorLamp(4.5,6.35);floorLamp(9.2,6.75);gooseneck(.7);gooseneck(6.78);tableLamp(1.72,1.25,1.1,T.shade2);tableLamp(1.72,5.45,1.1,T.shade2);candle(9.2,4.5,1.07);candle(3.7,7.6,1.07);part('wall');
  part('wall');/* frames, pennants, chalk */
  const frame=own('picture',(face,a,z,w,hh,k)=>sign(face,a,z,a+w,z+hh,.05,(p,W2,H2)=>{rect(p,W2,H2,0,0,W2,H2,1);rect(p,W2,H2,2,2,W2-4,H2-4,2);
      if(k===0){rect(p,W2,H2,2,fl(H2*.6),W2-4,H2-fl(H2*.6)-2,3);for(let i=3;i<W2-3;i++)if(hsh(i,1)>.3)p[(fl(H2*.55))*W2+i]=4;rect(p,W2,H2,fl(W2/2)-1,fl(H2*.36),2,6,5);p[fl(H2*.3)*W2+fl(W2/2)]=6;}
      if(k===1){for(let j=3;j<H2-3;j++)for(let i=3;i<W2-3;i++){const d=Math.hypot(i-W2/2,(j-H2/2));if(Math.abs(d-H2*.24)<1)p[j*W2+i]=5}rect(p,W2,H2,3,fl(H2/2),W2-6,1,5)}
      if(k===2){rect(p,W2,H2,3,4,W2-6,2,5);rect(p,W2,H2,3,8,W2-9,1,5);rect(p,W2,H2,3,11,W2-7,1,5);rect(p,W2,H2,3,H2-7,6,3,6)}},[null,['#2a1a12'],[k===2?'#d8c9a0':'#b9ab8c',-.3],['#7a5a3c'],['#4a4038'],['#4a2d1c'],['#a33b32']]));
  frame(1,8.15,1.6,.5,.62,0);frame(1,8.72,1.62,.42,.42,1);frame(1,8.2,2.36,.42,.46,2);frame(1,8.72,2.2,.46,.66,0);
  /* cloth banners: a rod on the wall, the cloth over it, the word whole */
  const ban=(face,a,c,c2,t)=>{const w0=(wide(t)+11)/UX,z0=2.95,z1=3.4;WORDS.push([face,()=>a,z1,w0*UX,(z1-z0)*UZ,t,c2]);a-=w0/2;if(face)a=Math.min(a,RX-.06-w0);part('banner '+t);box(...(face?[a-.05,0,z1-.03,a+w0+.05,.07,z1+.02]:[0,a-.05,z1-.03,.07,a+w0+.05,z1+.02]),M(BRASS),0);
    sign(face,a,z0,a+w0,z1,.075,(p,w,hh)=>{rect(p,w,hh,0,0,w,hh,1);rect(p,w,hh,0,hh-1,w,1,2)},[null,[c,0,.25],[c2,0,.4]])};
  const b=T.ban;ban(0,7.97,b[1],b[2],b[0]);
  /* the whole conference: one flag for each school on a line along the top of both walls, left to right */
  const all=FLAGS(T.conf),left=Math.round(all.length*RY/(RX+RY)),fw=1.0,z0=3.56,z1=4.0;part('flag line');box(0,.05,z1-.02,.05,RY-.05,z1+.02,M(BRASS),0);box(.05,0,z1-.02,RX-.05,.05,z1+.02,M(BRASS),0);
  all.forEach(([t,c,c2],i)=>{const f=i<left?0:1,n=f?all.length-left:left,L=f?RX:RY,k=(f?i-left:left-1-i),a=.12+(L-.24)*(k+.5)/n-fw/2;part('school flag '+t);WORDS.push([f,()=>a,z1,fw*UX,10.4,t,c2]);
    sign(f,a,z0,a+fw,z1,.075,(p,w,hh)=>{for(let y=0;y<hh;y++)for(let x=0;x<w;x++)if(Math.abs(x-w/2+.5)<w/2-Math.max(0,y-(hh-4))*2.6)p[y*w+x]=y===0?2:1},[null,[c,.5,.4],[c2,0,.45]])});part('wall');
  frame(0,6.36,1.72,.42,.5,1);
}
/* lights: position, color, reach, and how each is used by the moods */
LIGHTS=[
  {k:'pend',x:4.05,y:1.36,z:1.22,r:2.9,c:'#ffb765'},{k:'pend',x:6.65,y:1.36,z:1.22,r:2.9,c:'#ffb765'},{k:'pend',x:9.2,y:4.5,z:1.52,r:3.3,c:'#ffb765'},{k:'pool',x:9.2,y:6.75,z:1.7,r:5,dn:.3,c:'#ffd08a'},
  {k:'bar',x:.62,y:2.2,z:3.05,r:4.4,dn:.35,c:'#ffb35c',at:[.46,.7]},{k:'bar',x:.62,y:4.8,z:3.05,r:4.4,dn:.35,c:'#ffb35c',at:[.46,6.78]},{k:'bar',x:1.95,y:1.25,z:1.6,r:2.6,c:'#ffb35c'},{k:'bar',x:1.95,y:5.45,z:1.6,r:2.6,c:'#ffb35c'},{k:'pend',x:3.7,y:7.6,z:1.52,r:3.3,c:'#ffb765'},{k:'pend',x:4.5,y:6.35,z:1.7,r:3.8,c:'#ffc98a'},
  {k:'shelf',x:.75,y:3.5,z:2.0,r:3.2,c:'#ffc47a',from:'light strip'},{k:'tv',x:5.5,y:.35,z:2.3,r:8.5,ny:1,c:'#a9c8ff',from:'screen'},{k:'hoop',x:10.05,y:1.5,at:[10.07,.1],z:2.44,r:3.2,dn:.4,c:'#cfe0ff'},
  {k:'wl',x:4.3,y:.5,z:2.3,r:5.2,ny:1,c:'#2fbf8f',from:'screen'},{k:'wr',x:6.7,y:.5,z:2.3,r:5.2,ny:1,c:'#ffcb05',from:'screen'},{k:'win',x:.9,y:7.8,z:2.3,r:5.6,nx:1,c:'#cfe0ff',from:'window'},{k:'win',x:1.45,y:.6,z:2.3,r:4.4,ny:1,c:'#cfe0ff',from:'window'},
  {k:'st',x:1.15,y:10.35,z:2.4,r:5.4,c:'#ffc276'},{k:'st',x:3.2,y:-5.95,z:2.4,r:5.4,c:'#ffc276'},{k:'fill',x:6,y:5.6,z:3.6,r:8.5,c:'#ffcf9a',soft:1,from:'bounced light'},
  ...PATHLIGHTS.map(([x,y])=>({k:'path',x,y,z:1.36,r:2.6,c:'#ffcf8a',at:[x,y]})),
];
const NIGHT={amb:.17,ac0:'#a9b0ff',sky:[13,16,32],glow:1};
const mo=(o,l)=>({...NIGHT,...o,l});
const MOODS={
  quiet:mo({amb:.52,ac0:'#dfe8ff',sky:[92,112,146]},{pend:[.35],bar:[.55],shelf:[.5],tv:[.25],hoop:[.35],win:[1.35],fill:[.5,'#e8eeff'],pool:[.25]}),
  pre:mo({amb:.24,ac0:'#b9b6ff'},{pend:[1.25],pool:[1.1],bar:[1.15],shelf:[.9],tv:[.6],hoop:[.8],win:[.15],st:[1.2],path:[1.1],fill:[.5]}),
  live:mo({},{pend:[.95],pool:[.8],bar:[1],shelf:[.85],tv:[1],hoop:[.5],win:[.12],st:[1.15],path:[1.1],fill:[.32]}),
  half:mo({amb:.25,ac0:'#c2b8ff'},{pend:[1.3],pool:[1.3],bar:[1.3],shelf:[1],tv:[.6],hoop:[1.5],win:[.12],st:[1.15],path:[1.1],fill:[.6]}),
  close:mo({amb:.18,ac0:'#9aa6f0'},{pend:[.55],pool:[.25],bar:[.55],shelf:[.6],tv:[1.95],hoop:[.2],wl:[.35],wr:[.3],win:[.1],st:[1.05],path:[1.1],fill:[.14]}),
  won:mo({amb:.2,ac0:'#9fe0c4'},{pend:[.9],pool:[.7],bar:[1],shelf:[.9],tv:[1.3,'#8fe6c0'],hoop:[.5],wl:[1.7],wr:[1.5,'#2fbf8f'],win:[.1],st:[1.1],path:[1.1],fill:[.4,'#a8ffd9']}),
  final:mo({amb:.22,ac0:'#b4b2ff'},{pend:[1.15],pool:[1],bar:[1.25],shelf:[1],tv:[.7],hoop:[.6],wl:[.3],win:[.12],st:[1.1],path:[1.1],fill:[.45]}),
};

MOODS.quiet.map=new Map([['#33456b','#9fbbe0'],['#4b5b80','#c3d3ea'],['#262b40','#7d6a6a'],['#2a3146','#8fa6c6'],['#ffca72','#7f97bb'],['#ffe0a0','#c4ccd8']].map(([a,b])=>[ramp(a),ramp(b)]));
