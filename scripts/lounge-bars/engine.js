/* A small pixel-art renderer. Every pixel of the room knows where it is in the world,
   so light, shadow and overlap are real, then snapped to short hand-tuned color ramps.
   One tile is a metre: 24 px across, 12 px down, 29 px up. People are 51 px tall. */
const UX=24,UY=12,UZ=29,K=UX/UZ,W=1040,H=720,OX=460,OY=250,N=W*H;
const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const LV=9,RAMPS=[],rampKey=new Map();
/* Shadows lean blue-violet, highlights lean warm: that is what keeps it from looking flat. */
function ramp(c){if(typeof c==='number')return c;if(rampKey.has(c))return rampKey.get(c);const b=hex(c),r=new Float32Array(LV*3);
  for(let i=0;i<LV;i++){const t=i/(LV-1);let k;if(t<.6){const q=t/.6;k=mix([b[0]*.10+7,b[1]*.09+6,b[2]*.16+15],b,Math.pow(q,1.12))}else k=mix(b,[Math.min(255,b[0]*1.25+38),Math.min(255,b[1]*1.2+30),Math.min(255,b[2]*1.08+14)],(t-.6)/.4);r.set(k,i*3)}
  RAMPS.push(r);rampKey.set(c,RAMPS.length-1);return RAMPS.length-1}
const hsh=(a,b=0,c=0)=>{let n=(a*374761393+b*668265263+c*1274126177)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16-.47);
const iso=(x,y,z=0)=>[OX+(x-y)*UX,OY+(x+y)*UY-z*UZ];
/* G-buffer of the still room */
const G={s:new Float32Array(N).fill(-1e9),n:new Int8Array(N*3),r:new Uint16Array(N),o:new Float32Array(N),e:new Float32Array(N),scr:new Int8Array(N).fill(-1),su:new Float32Array(N),sv:new Float32Array(N)};
let RM=0,OF=0,EM=0; // a texture may change ramp, shade offset, glow
const OCC=[]; // boxes that cast shadows
/* who owns each pixel, and who covers whom: read by check_floating.py */
const WHO=new Uint16Array(N),HID=new Map(),DREW=[];let PID=0;const hides=(a,b)=>{const k=a*4096+b;HID.set(k,(HID.get(k)||0)+1)};
function put(i,s,nx,ny,nz,m,x,y,z){DREW[PID]=(DREW[PID]||0)+1;if(s<=G.s[i]){if(WHO[i]!==PID)hides(PID,WHO[i]);return}const was=WHO[i];RM=m.r;OF=0;EM=m.e||0;if(m.t&&m.t(x,y,z,nx,ny,nz)===false)return;if(was&&was!==PID)hides(was,PID);WHO[i]=PID;G.s[i]=s;const j=i*3;G.n[j]=nx*127;G.n[j+1]=ny*127;G.n[j+2]=nz*127;G.r[i]=RM;G.o[i]=OF;G.e[i]=EM;G.scr[i]=-1}
const M=(c,t,e)=>({r:ramp(c),t,e});
function bounds(pts){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of pts){const q=iso(...p);a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1])}return[Math.max(0,Math.floor(a)),Math.max(0,Math.floor(b)),Math.min(W-1,Math.ceil(c)),Math.min(H-1,Math.ceil(d))]}
const corners=(x0,y0,z0,x1,y1,z1)=>[[x0,y0,z0],[x1,y0,z0],[x0,y1,z0],[x1,y1,z0],[x0,y0,z1],[x1,y0,z1],[x0,y1,z1],[x1,y1,z1]];
function box(x0,y0,z0,x1,y1,z1,m,sh=1){const[a,b,c,d]=bounds(corners(x0,y0,z0,x1,y1,z1));if(sh&&z1>.05)OCC.push([x0,y0,z0,x1,y1,z1]);
  for(let py=b;py<=d;py++)for(let px=a;px<=c;px++){const u=(px+.5-OX)/UX,v=(py+.5-OY)/UY,bx=(u+v)/2,by=(v-u)/2;
    const sx=x1-bx,sy=y1-by,sz=z1/K;let s=sx,f=0;if(sy<s){s=sy;f=1}if(sz<s){s=sz;f=2}
    const x=bx+s,y=by+s,z=s*K;if(x<x0-1e-6||y<y0-1e-6||z<z0-1e-6)continue;put(py*W+px,s,f===0?1:0,f===1?1:0,f===2?1:0,m,x,y,z)}}
function obox(cx,cy,z0,z1,hw,hd,yaw,m,sh=1){const c=Math.cos(yaw),n=Math.sin(yaw),R=Math.hypot(hw,hd);if(sh)OCC.push([cx-hw*.8,cy-hw*.8,z0,cx+hw*.8,cy+hw*.8,z1]);const[a,b,e,d]=bounds(corners(cx-R,cy-R,z0,cx+R,cy+R,z1)),dx=c+n,dy=c-n;
  for(let py=b;py<=d;py++)for(let px=a;px<=e;px++){const u=(px+.5-OX)/UX,v=(py+.5-OY)/UY,bx=(u+v)/2-cx,by=(v-u)/2-cy,lx=bx*c+by*n,ly=by*c-bx*n;
    const s1=((dx>0?hw:-hw)-lx)/dx,s2=((dy>0?hd:-hd)-ly)/dy,s3=z1/K;let s=s1,f=0;if(s2<s){s=s2;f=1}if(s3<s){s=s3;f=2}
    const X=lx+s*dx,Y=ly+s*dy,z=s*K;if(Math.abs(X)>hw+1e-6||Math.abs(Y)>hd+1e-6||z<z0||z>z1+1e-6)continue;
    const nl=f===0?[Math.sign(dx),0]:f===1?[0,Math.sign(dy)]:[0,0];put(py*W+px,s,nl[0]*c-nl[1]*n,nl[0]*n+nl[1]*c,f===2?1:0,m,X,Y,z)}}
function cyl(cx,cy,z0,z1,r0,r1,m,sh=1){const R=Math.max(r0,r1),[a,b,e,d]=bounds(corners(cx-R,cy-R,z0,cx+R,cy+R,z1)),k=(r1-r0)/(z1-z0);if(sh)OCC.push([cx-R*.75,cy-R*.75,z0,cx+R*.75,cy+R*.75,z1]);
  for(let py=b;py<=d;py++)for(let px=a;px<=e;px++){const u=(px+.5-OX)/UX,v=(py+.5-OY)/UY,bx=(u+v)/2-cx,by=(v-u)/2-cy;let s=z1/K,x=bx+s,y=by+s;
    if(x*x+y*y<=r1*r1){put(py*W+px,s,0,0,1,m,x+cx,y+cy,z1);continue}
    const g=r0-k*z0,A=2-k*k*K*K,B=bx+by-k*K*g,C=bx*bx+by*by-g*g,D=B*B-A*C;if(D<0)continue;s=(-B+Math.sqrt(D))/A;const z=s*K;if(z<z0||z>z1)continue;x=bx+s;y=by+s;const l=Math.hypot(x,y)||1;put(py*W+px,s,x/l,y/l,-k*.7,m,x+cx,y+cy,z)}}
function ball(cx,cy,cz,rx,ry,rz,m){const[a,b,e,d]=bounds(corners(cx-rx,cy-ry,cz-rz,cx+rx,cy+ry,cz+rz));
  for(let py=b;py<=d;py++)for(let px=a;px<=e;px++){const u=(px+.5-OX)/UX,v=(py+.5-OY)/UY,bx=((u+v)/2-cx)/rx,by=((v-u)/2-cy)/ry,bz=-cz/rz,dx=1/rx,dy=1/ry,dz=K/rz,A=dx*dx+dy*dy+dz*dz,B=bx*dx+by*dy+bz*dz,C=bx*bx+by*by+bz*bz-1,D=B*B-A*C;if(D<0)continue;const s=(-B+Math.sqrt(D))/A;let x=(bx+s*dx)/rx,y=(by+s*dy)/ry,z=(bz+s*dz)/rz;const l=Math.hypot(x,y,z);put(py*W+px,s,x/l,y/l,z/l,m,(bx+s*dx)*rx+cx,(by+s*dy)*ry+cy,(bz+s*dz)*rz+cz)}}
/* A flat screen on a wall that is redrawn while the room runs. face 1 = back right wall, 0 = back left */
const SCREENS=[];
function screen(face,a0,z0,a1,z1,at){const w=Math.round((a1-a0)*UX),hh=Math.round((z1-z0)*UZ),k=SCREENS.length;SCREENS.push({w,h:hh,px:new Uint32Array(w*hh),list:[]});
  const m={r:0,t(x,y,z){const a=face?x:y;const u=face?(a-a0)/(a1-a0):(a1-a)/(a1-a0),v=(z1-z)/(z1-z0);m.u=Math.min(w-1,Math.max(0,u*w|0));m.v=Math.min(hh-1,Math.max(0,v*hh|0))}};
  const c=face?corners(a0,at-.02,z0,a1,at,z1):corners(at-.02,a0,z0,at,a1,z1),[a,b,e,d]=bounds(c);
  for(let py=b;py<=d;py++)for(let px=a;px<=e;px++){const u=(px+.5-OX)/UX,v=(py+.5-OY)/UY,bx=(u+v)/2,by=(v-u)/2,s=at-(face?by:bx),x=bx+s,y=by+s,z=s*K,q=face?x:y;if(q<a0||q>=a1||z<z0||z>=z1)continue;const i=py*W+px;if(s<=G.s[i])continue;put(i,s,face?0:1,face?1:0,0,m,x,y,z);G.scr[i]=k;SCREENS[k].list.push(i,m.v*w+m.u)}return SCREENS[k]}

/* Lights: {x,y,z,c,i (strength),r (reach),dn (shines down),nx,ny (a screen's facing)} */
let LIGHTS=[],CON=[];
function shadowed(x,y,z,l){const dx=l.x-x,dy=l.y-y,dz=l.z-z;for(let q=0;q<OCC.length;q++){const o=OCC[q];let a=.03,b=.93;
    if(Math.abs(dx)<1e-6){if(x<o[0]||x>o[3])continue}else{let p=(o[0]-x)/dx,r=(o[3]-x)/dx;if(p>r){const t=p;p=r;r=t}if(p>a)a=p;if(r<b)b=r;if(a>b)continue}
    if(Math.abs(dy)<1e-6){if(y<o[1]||y>o[4])continue}else{let p=(o[1]-y)/dy,r=(o[4]-y)/dy;if(p>r){const t=p;p=r;r=t}if(p>a)a=p;if(r<b)b=r;if(a>b)continue}
    if(Math.abs(dz)<1e-6){if(z<o[2]||z>o[5])continue}else{let p=(o[2]-z)/dz,r=(o[5]-z)/dz;if(p>r){const t=p;p=r;r=t}if(p>a)a=p;if(r<b)b=r;if(a>b)continue}
    return true}return false}
function reach(l,x,y,z,nx,ny,nz){const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2);if(d>l.r)return 0;const ux=dx/d,uy=dy/d,uz=dz/d;const dot=ux*nx+uy*ny+uz*nz;if((l.k==='st'||l.k==='path')&&dot<=0)return 0;let k=Math.max(0,dot)*.86+.14;if(l.dn)k*=Math.pow(Math.max(0,uz),l.dn);if(l.nx||l.ny)k*=Math.pow(Math.max(0,-(ux*l.nx+uy*l.ny)),.7);const f=1-d/l.r;return k*f*f*(1+1.4*f)}
let AO=new Float32Array(N).fill(1);
function bake(){
  CON=LIGHTS.map(()=>new Uint8Array(N));
  for(let i=0;i<N;i++){const s=G.s[i];if(s<-1e8)continue;const px=i%W,py=i/W|0,u=(px+.5-OX)/UX,v=(py+.5-OY)/UY,x=(u+v)/2+s,y=(v-u)/2+s,z=s*K,j=i*3,nx=G.n[j]/127,ny=G.n[j+1]/127,nz=G.n[j+2]/127;
    for(let q=0;q<LIGHTS.length;q++){const l=LIGHTS[q];let c=reach(l,x,y,z,nx,ny,nz);if(c<.012)continue;if(!l.soft&&shadowed(x+nx*.03,y+ny*.03,z+nz*.03,l))c*=.12;CON[q][i]=Math.min(255,c*150)}}
  /* Contact shade: a pixel gets darker where something nearer stands right beside it. */
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const i=y*W+x,s=G.s[i];let a=0;for(const[dx,dy,w]of AOK){const t=G.s[i+dy*W+dx]-s;if(t>.06&&t<1.1)a+=w}AO[i]=1-Math.min(.42,a)}
}
const AOK=[[-1,0,.07],[1,0,.07],[0,-1,.05],[0,1,.10],[-2,0,.05],[2,0,.05],[0,2,.08],[-2,-1,.04],[2,-1,.04],[-2,1,.05],[2,1,.05],[0,-2,.03]];
/* A mood is one strength and color per light, plus the ambient. */
const STILL=new Uint32Array(N);let MOOD=null;
function light(mood){MOOD=mood;const am=mood.amb,L=LIGHTS.map((l,q)=>{const o=mood.l[l.k]||[0,'#ffffff'],c=hex(o[1]||l.c);return{q,i:o[0],c:[c[0]/255,c[1]/255,c[2]/255]}}).filter(o=>o.i>0);mood.L=L;mood.ac=hex(mood.ac0).map(v=>v/255);
  for(let i=0;i<N;i++){if(G.s[i]<-1e8){STILL[i]=0xff000000|(mood.sky[2]<<16)|(mood.sky[1]<<8)|mood.sky[0];continue}
    if(G.scr[i]>=0)continue;
    let r=am*mood.ac[0],g=am*mood.ac[1],b=am*mood.ac[2];const top=G.n[i*3+2]>60?1.08:G.n[i*3]>60?.92:.8;r*=top;g*=top;b*=top;
    for(const o of L){const c=CON[o.q][i]*o.i/150;if(c){r+=c*o.c[0];g+=c*o.c[1];b+=c*o.c[2]}}
    STILL[i]=tone(mood.map?.get(G.r[i])??G.r[i],r,g,b,G.o[i],G.e[i]*(mood.glow??1),AO[i],BAYER[(i%W&3)+((i/W&3)<<2)]*.36,edge(i))}}
function edge(i){const s=G.s[i];if(i<W)return 0;const a=G.s[i-W],l=G.s[i-1],r=G.s[i+1];return s-a>.35&&G.n[i*3+2]>60?.55:(s-l>.5||s-r>.5)&&G.n[i*3+2]<60?.25:0}
function tone(rm,r,g,b,of,em,ao,di,ed){let l=.299*r+.587*g+.114*b;const m=l>1e-4?1/l:1;const R=RAMPS[rm];let lv;
  if(em>0){lv=Math.min(LV-1,Math.round(em*(LV-1)+of));const k=lv*3;return 0xff000000|(R[k+2]<<16)|(R[k+1]<<8)|(R[k]|0)}
  l*=ao;lv=Math.pow(Math.min(1.25,l),.62)*(LV-1.6)+of+di+ed;lv=lv<0?0:lv>LV-1?LV-1:lv;const k=(lv+.5|0)*3,t=.62; // tint
  const tr=1+(Math.min(1.9,r*m)-1)*t,tg=1+(Math.min(1.6,g*m)-1)*t,tb=1+(Math.min(1.9,b*m)-1)*t;
  return 0xff000000|(Math.min(255,R[k+2]*tb)<<16)|(Math.min(255,R[k+1]*tg)<<8)|(Math.min(255,R[k]*tr)|0)}

/* ---- moving things, drawn over the still room with the same depth ---- */
const FR=new Uint32Array(N),DS=new Float32Array(N),ID=new Uint8Array(N);let cur={d:[],a:[0,0,0],id:1};
function begin(){FR.set(STILL);DS.set(G.s);ID.fill(0)}
/* The light where somebody stands, taken from the floor under them so they sit in the same shadows. */
function stand(x,y,z,id){const[sx,sy]=iso(x,y,z).map(Math.round),i=Math.max(0,Math.min(N-1,sy*W+sx)),m=MOOD;const out={id,a:m.ac.map(v=>v*m.amb*1.15),d:[],b:[1e9,1e9,-1e9,-1e9]};
  for(const o of m.L){const l=LIGHTS[o.q],dx=l.x-x,dy=l.y-y,dz=l.z-(z+1.1),d=Math.hypot(dx,dy,dz);if(d>l.r)continue;let c=reach(l,x,y,z+1.1,dx/d,dy/d,dz/d)*o.i;const f=CON[o.q][i]/150*o.i;c=c*.55+Math.min(c,f*1.8)*.45;if(c>.02)out.d.push([dx/d,dy/d,dz/d,c*o.c[0],c*o.c[1],c*o.c[2]])}cur=out;return out}
function shade(i,s,nx,ny,nz,rm,of){if(s<=DS[i])return;DS[i]=s;ID[i]=cur.id;let[r,g,b]=cur.a;const t=nz>.4?1.1:nx>.3?.98:.84;r*=t;g*=t;b*=t;for(const o of cur.d){const k=Math.max(0,o[0]*nx+o[1]*ny+o[2]*nz)*.8+.2;r+=k*o[3];g+=k*o[4];b+=k*o[5]}
  FR[i]=tone(rm,r,g,b,of||0,0,1,0,0);const x=i%W,y=i/W|0,q=cur.b;if(x<q[0])q[0]=x;if(y<q[1])q[1]=y;if(x>q[2])q[2]=x;if(y>q[3])q[3]=y}
function dcap(a,b,r0,r1,rm,t){ // a limb: a swept ball, thick end to thin end
  const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.ceil(L/.045));for(let k=0;k<=n;k++){const f=k/n;dball(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,r0+(r1-r0)*f,r0+(r1-r0)*f,r0+(r1-r0)*f,rm,t)}}
function dball(cx,cy,cz,rx,ry,rz,rm,t,yaw){ // yaw turns the ellipse with the body
  const R=Math.max(rx,ry),q=iso(cx,cy,cz),a=Math.max(0,Math.floor(q[0]-R*UX*1.5)),c=Math.min(W-1,Math.ceil(q[0]+R*UX*1.5)),e=Math.max(0,Math.floor(q[1]-R*UY*1.5-rz*UZ)),d=Math.min(H-1,Math.ceil(q[1]+R*UY*1.5+rz*UZ)),co=yaw==null?1:Math.cos(yaw),si=yaw==null?0:Math.sin(yaw),dx=(co+si)/rx,dy=(co-si)/ry,dz=K/rz,A=dx*dx+dy*dy+dz*dz;
  for(let py=e;py<=d;py++)for(let px=a;px<=c;px++){const u=(px+.5-OX)/UX,v=(py+.5-OY)/UY,X=(u+v)/2-cx,Y=(v-u)/2-cy,bx=(X*co+Y*si)/rx,by=(Y*co-X*si)/ry,bz=-cz/rz,B=bx*dx+by*dy+bz*dz,D=B*B-A*(bx*bx+by*by+bz*bz-1);if(D<0)continue;const s=(-B+Math.sqrt(D))/A,i=py*W+px;if(s<=DS[i])continue;
    const lx=bx+s*dx,ly=by+s*dy,lz=bz+s*dz;let n0=lx/rx,n1=ly/ry,n2=lz/rz;const l=Math.hypot(n0,n1,n2);n0/=l;n1/=l;n2/=l;let r=rm,of=0;if(t){const o=t(lx,ly,lz);if(o===false)continue;if(o){r=o[0];of=o[1]||0}}shade(i,s,n0*co-n1*si,n0*si+n1*co,n2,r,of)}}
function dbox(x0,y0,z0,x1,y1,z1,rm){const[a,b,c,d]=bounds(corners(x0,y0,z0,x1,y1,z1));for(let py=b;py<=d;py++)for(let px=a;px<=c;px++){const u=(px+.5-OX)/UX,v=(py+.5-OY)/UY,bx=(u+v)/2,by=(v-u)/2,sx=x1-bx,sy=y1-by,sz=z1/K;let s=sx,f=0;if(sy<s){s=sy;f=1}if(sz<s){s=sz;f=2}if(bx+s<x0||by+s<y0||s*K<z0)continue;shade(py*W+px,s,f===0?1:0,f===1?1:0,f===2?1:0,rm)}}
function dot(x,y,z,c,bias=.05){const q=iso(x,y,z),px=Math.floor(q[0]),py=Math.floor(q[1]);if(px<0||py<0||px>=W||py>=H)return;const i=py*W+px,s=z/K+bias;if(s>=DS[i]-.02){DS[i]=Math.max(DS[i],s);ID[i]=cur.id;FR[i]=c}}
function outline(o){const[a,b,c,d]=o.b;if(c<a)return;for(let y=Math.max(1,b-1);y<=Math.min(H-2,d+1);y++)for(let x=Math.max(1,a-1);x<=Math.min(W-2,c+1);x++){const i=y*W+x;if(ID[i]===o.id)continue;let s=-1e9;for(const j of[i-1,i+1,i-W,i+W])if(ID[j]===o.id&&DS[j]>s)s=DS[j];if(s>DS[i]+.02){const v=FR[i];FR[i]=0xff000000|((v>>16&255)*.42<<16)|((v>>8&255)*.38<<8)|((v&255)*.38|0)}}}
function blob(x,y,z,r,k=.55){const q=iso(x,y,z);for(let py=Math.floor(q[1]-r*UY*1.45);py<=q[1]+r*UY*1.45;py++)for(let px=Math.floor(q[0]-r*UX*1.45);px<=q[0]+r*UX*1.45;px++){if(px<0||py<0||px>=W||py>=H)continue;const u=(px+.5-q[0])/(r*UX*1.4),v=(py+.5-q[1])/(r*UY*1.4),e=u*u+v*v;if(e>1)continue;const i=py*W+px;if(Math.abs(DS[i]*K-z)>.06||ID[i])continue;const c=FR[i],f=e<.5?k:k+(1-k)*.55;FR[i]=0xff000000|((c>>16&255)*f<<16)|((c>>8&255)*f<<8)|((c&255)*f|0)}}

/* A 5x7 letter set, so words in the room are part of the drawing. */
const F5={A:'7E1111117E',B:'7F49494936',C:'3E41414122',D:'7F4141221C',E:'7F49494941',F:'7F09090901',G:'3E41495A3A',H:'7F0808087F',I:'00417F4100',J:'2040413F01',K:'7F08142241',L:'7F40404040',M:'7F020C027F',N:'7F0408107F',O:'3E4141413E',P:'7F09090906',Q:'3E4151215E',R:'7F09192946',S:'4649494931',T:'01017F0101',U:'3F4040403F',V:'1F2040201F',W:'3F4038403F',X:'6314081463',Y:'0708700807',Z:'6151494543',0:'3E5149453E',1:'00427F4000',2:'4261514946',3:'2141454B31',4:'1814127F10',5:'2745454539',6:'3C4A494930',7:'0171090503',8:'3649494936',9:'064949291E','.':'0060600000',':':'0036360000','-':'0808080808','%':'2313086462','&':'3649552250',"'":'0005030000',',':'0050300000','?':'0201510906','!':'00005F0000','/':'2010080402','#':'147F147F14','+':'08083E0808',' ':'0000000000'};
const F3={A:'757',B:0};
function text(p,w,hh,x,y,str,c,k=1,sp=1){str=String(str).toUpperCase();for(const ch of str){const g=F5[ch]||F5[' '];const nar=ch==='.'||ch===':'||ch==="'"||ch===','||ch==='!'||ch==='I'||ch==='1'?1:0;for(let a=nar;a<5-nar;a++){const col=parseInt(g.substr(a*2,2),16);for(let b=0;b<7;b++)if(col>>b&1)for(let i=0;i<k;i++)for(let j=0;j<k;j++){const X=x+(a-nar)*k+i,Y=y+b*k+j;if(X>=0&&Y>=0&&X<w&&Y<hh)p[Y*w+X]=c}}x+=(5-nar*2)*k+sp*k}return x}
const wide=(str,k=1)=>[...String(str).toUpperCase()].reduce((n,ch)=>n+((".:',!I1".includes(ch)?3:5)+1)*k,-k);
const rgb=c=>{const q=hex(c);return 0xff000000|(q[2]<<16)|(q[1]<<8)|q[0]};
