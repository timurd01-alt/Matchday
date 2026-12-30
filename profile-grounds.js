// What a profile is made of (Build 1230H, owner: "from scratch ... that also
// includes badges, backdrops and everything"): glowing backdrops, level
// badges and trophies. Nothing moves.
(()=>{

// ---- Backdrops: a color that glows from both sides, a second one drifting in
// below, and edges that fade to black. -----------------------------------------
const GROUNDS={terminal:['#3d464e','#262d36'],frost:['#74879a','#3c4a63'],night:['#2747a0','#3b2a86'],alpine:['#1f7fd0','#1b4fa8'],playbook:['#13948a','#175f8c'],gridiron:['#23894a','#0f6a5c'],hardwood:['#a0683a','#6b2f22'],sunset:['#e0742a','#a92d4a'],finallap:['#c22a3c','#6d1f5c'],flowstate:['#7a3fd6','#c0378f'],team:[]};
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function ground(id,team){
  const own=/^#[0-9a-f]{6}$/i,bg=own.test(team?.bg||'')?team.bg:'#3a4650',fg=own.test(team?.fg||'')?team.fg:bg;
  // A team in black or white still needs a color to glow.
  const [a,b]=id==='team'?[mix(bg,'#ffffff',.16),mix(mix(bg,fg,.35),'#000000',.2)]:GROUNDS[id]||GROUNDS.terminal,glow=(c,size,at)=>`radial-gradient(${size} at ${at},${c},${c}00)`;
  return `<i class="gdBase" style="background:linear-gradient(90deg,#05080a,#05080a00 7%,#05080a00 93%,#05080a),linear-gradient(#05080a00 55%,#05080acc),${glow(a,'34% 46%','7% 24%')},${glow(a,'30% 40%','95% 34%')},${glow(b,'36% 38%','96% 72%')},${glow(b,'30% 36%','4% 78%')},${mix(a,'#05080a',.78)}"></i>`;
}

// ---- Level badges ----------------------------------------------------------------
// Every rank is a shape of its own (owner, 2026-12-26: "different geometrical
// shapes ... don't just stick with gold"). The band around it fills toward the
// next level, and from 100 a second outline stands around it; no shape is used twice. The colors change every ten levels.
const P=(r,deg)=>[r*Math.cos((deg-90)*Math.PI/180),r*Math.sin((deg-90)*Math.PI/180)];
const poly=(n,turn=0)=>Array.from({length:n},(_,i)=>P(1,turn+i*360/n));
const star=(n,dip,turn=0)=>Array.from({length:n*2},(_,i)=>P(i%2?dip:1,turn+i*180/n));
const petals=(n,dip)=>Array.from({length:n*12},(_,i)=>P(1-dip*(1-Math.abs(Math.cos(i*Math.PI/12)))*1.5,i*30/n));
const SHAPES={
  circle:poly(72),square:poly(4,45).map(([x,y])=>[x*1.22,y*1.22]),diamond:poly(4).map(([x,y])=>[x*1.12,y*1.12]),pentagon:poly(5).map(([x,y])=>[x*1.08,y*1.08+.07]),
  hexagon:poly(6),octagon:poly(8,22.5),star12:star(12,.84),star8:star(8,.78),star5:star(5,.62).map(([x,y])=>[x*1.06,y*1.06+.05]),
  flower8:petals(8,.1),
  gem:[[-.6,-.84],[.6,-.84],[1.04,-.28],[0,1.06],[-1.04,-.28]],
  crown:[[-1,-.72],[-.5,-.42],[0,-1.02],[.5,-.42],[1,-.72],[.84,.84],[-.84,.84]],
  shield:[[-.88,-.82],[0,-1],[.88,-.82],[.88,.2],[.62,.64],[0,1.04],[-.62,.64],[-.88,.2]],
  notched:[[-.6,-.9],[.6,-.9],[.6,-.6],[.9,-.6],[.9,.6],[.6,.6],[.6,.9],[-.6,.9],[-.6,.6],[-.9,.6],[-.9,-.6],[-.6,-.6]],
};
const shape=(id,r)=>`M${SHAPES[id].map(([x,y])=>`${(50+x*r).toFixed(1)} ${(50+y*r).toFixed(1)}`).join('L')}Z`;
// [shape, the shape behind it, how large the number may be, its drop]
const RINGS={walkon:['circle'],freshman:['square'],sophomore:['pentagon'],junior:['hexagon'],senior:['octagon'],varsity:['shield'],starter:['diamond'],allconference:['notched'],champion:['flower8'],allamerican:['star5',,.78,3],
  ringseason:['star12','star12',.95],captain:['star8','star8',.95],prestige:['gem','gem',.86,-5],collector:['crown','crown',.86,6]};
const HUES=['#f2c94c','#45c79a','#58aef0','#f0667a','#b48cf5','#f29a56','#5fd6e8','#f27fc0','#b8dc4a','#dfe6ea'];
const EARLY=['#9aa5ad','#c98a58','#6fc27c','#5db4e6','#e2e8ec','#b4d62c','#f0925a','#e5687a','#a98af0','#e8b93f'];
const hueAt=n=>(Math.floor(n/10)+Math.floor(n/100)*3)%10;
function ringColor(n){return n>=100?HUES[hueAt(n)]:EARLY[Math.floor(n/10)]}
function ring(rank,n,fill=null){
  const [inner,outer,fit=1,drop=0]=RINGS[rank.id]||RINGS.walkon;
  const c=ringColor(n),back=HUES[(hueAt(n)+4)%10],r=outer?31:39,part=fill==null?100:Math.max(2,Math.min(100,fill*100)),d=shape(inner,r);
  const size=[44,42,34,27][Math.min(3,String(n).length-1)]*fit*(outer?.86:1),line=`fill="none" stroke-width="5" stroke-linejoin="round"`;
  return `<svg class="lvRing" viewBox="0 0 100 100" aria-hidden="true">${outer?`<path d="${d}" fill="none" stroke="${back}" stroke-width="22" stroke-miterlimit="6"/><path d="${d}" fill="none" stroke="#0b0f0d" stroke-width="16.5" stroke-miterlimit="6"/>`:''}<path d="${d}" fill="#0b0f0d" stroke="#0b0f0d" stroke-width="10" stroke-linejoin="round"/><path d="${d}" ${line} stroke="${c}" stroke-opacity=".28"/><path d="${d}" ${line} stroke="${c}" pathLength="100"${part<100?` stroke-dasharray="${part.toFixed(1)} 100"`:''}/><text x="50" y="${(50+size*.35+drop).toFixed(1)}" text-anchor="middle" font-size="${size.toFixed(1)}" fill="#fff">${n}</text></svg>`;
}

window.PROFILE_ART={grounds:Object.keys(GROUNDS),ground,ring,ringColor,ranks:Object.keys(RINGS)};
})();
