// What a profile is made of (Build 1230H, owner: "from scratch ... that also
// includes badges, backdrops and everything"): glowing backdrops, level
// badges and trophies. Nothing moves.
(()=>{

// ---- Backdrops: a color that glows from both sides, a second one drifting in
// below, and edges that fade to black. -----------------------------------------
const GROUNDS={terminal:['#3d464e','#262d36'],frost:['#74879a','#3c4a63'],night:['#2747a0','#3b2a86'],alpine:['#1f7fd0','#1b4fa8'],playbook:['#13948a','#175f8c'],gridiron:['#23894a','#0f6a5c'],hardwood:['#a0683a','#6b2f22'],sunset:['#e0742a','#a92d4a'],finallap:['#c22a3c','#6d1f5c'],flowstate:['#7a3fd6','#c0378f'],
  gold:['#d9a514','#8a5a10'],pink:['#e8479b','#8f2a7a'],lime:['#93b81f','#3d7a2a'],maroon:['#7d1730','#4a1020'],aqua:['#17b3cf','#1a6fa0'],white:['#c9d3dc','#7f8d9b'],
  orangeblue:['#f0701e','#1f55c8',1],purplegold:['#6a2fc0','#e0a818',1],greengold:['#1c8a48','#e0b21c',1],redblack:['#d81f33','#4a545f',1],crimsoncream:['#a5182f','#d9cdb0',1],navyred:['#2348a8','#cf2436',1],team:[]};
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function ground(id,team){
  const own=/^#[0-9a-f]{6}$/i,bg=own.test(team?.bg||'')?team.bg:'#3a4650',fg=own.test(team?.fg||'')?team.fg:bg;
  // A team in black or white still needs a color to glow.
  const [a,b,two]=id==='team'?[mix(bg,'#ffffff',.16),mix(mix(bg,fg,.35),'#000000',.2)]:GROUNDS[id]||GROUNDS.terminal,glow=(c,size,at)=>`radial-gradient(${size} at ${at},${c},${c}00)`;
  // Two-color backdrops keep one color to a side.
  if(two)return `<i class="gdBase" style="background:linear-gradient(#05080a00 60%,#05080ab3),${glow(a,'48% 78%','2% 40%')},${glow(b,'48% 78%','98% 40%')},#080c10"></i>`;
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

// ---- Pictures, borders and glows (2026-12-30) --------------------------------------
// Nothing moves. --t1 and --t2 are the fan's team colors.
let artNo=0;
const uid=()=>'pa'+(++artNo),range=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const rect=(x,y,w,h,f,more='')=>`<rect x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" width="${+w.toFixed(2)}" height="${+h.toFixed(2)}" fill="${f}"${more}/>`;
const line=(d,c,w,more='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${more}/>`;
const SEG={0:'abcdef',7:'abc',2:'abged'};
function digit(n,x,y,w,h,on,off){
  const t=w*.2,m=y+h/2-t/2,at={a:[x+t*.6,y,w-t*1.2,t],g:[x+t*.6,m,w-t*1.2,t],d:[x+t*.6,y+h-t,w-t*1.2,t],f:[x,y+t*.6,t,h/2-t*.8],b:[x+w-t,y+t*.6,t,h/2-t*.8],e:[x,y+h/2+t*.2,t,h/2-t*.8],c:[x+w-t,y+h/2+t*.2,t,h/2-t*.8]};
  return Object.entries(at).map(([k,r])=>rect(...r,SEG[n].includes(k)?on:off,' rx="1"')).join('');
}
const PICTURES={
  laces:()=>{const id=uid();return `<defs><radialGradient id="${id}" cx=".45" cy=".3" r=".85"><stop stop-color="#b5673a"/><stop offset=".55" stop-color="#8a4524"/><stop offset="1" stop-color="#4c2210"/></radialGradient></defs>${rect(0,0,100,100,`url(#${id})`)}<g transform="rotate(-24 50 50)">${line('M-20 50H120','#4c2210',1.6)}${line('M-4 -20Q16 50 -4 120M104 -20Q84 50 104 120','#f4eee2',9)}${line('M25 50H75','#f4eee2',5,' stroke-linecap="round"')}${range(6,i=>line(`M${29+i*8.4} 38V62`,'#f4eee2',4.6,' stroke-linecap="round"'))}</g>`},
  roundball:()=>{const id=uid();return `<defs><radialGradient id="${id}" cx=".35" cy=".28" r=".95"><stop stop-color="#ffa556"/><stop offset=".5" stop-color="#e4742a"/><stop offset="1" stop-color="#96400f"/></radialGradient></defs>${rect(0,0,100,100,`url(#${id})`)}<g transform="rotate(-22 50 50)">${line('M50 -30V130M-30 50H130M8 -30Q46 50 8 130M92 -30Q54 50 92 130','#20120a',4)}</g>`},
  midfield:()=>`${range(4,i=>rect(i*25,0,25,100,i%2?'#23813f':'#2c9449'))}${line('M50 0V100','#fff',3)}${line('M6 0V100M94 0V100','#fff',2)}${range(3,i=>range(2,j=>line(`M${17+i*11+(j?44:0)} 8v7M${17+i*11+(j?44:0)} 85v7`,'#fff',1.8)))}<g fill="#fff" font-family="var(--display)" font-weight="800" font-size="50"><text x="46" y="67" text-anchor="end">5</text><text x="54" y="67">0</text></g>`,
  centercourt:()=>`${range(10,i=>rect(0,i*10,100,10,['#d9a262','#cf9654','#dca869','#c98f4e'][i%4]))}${range(10,i=>line(`M${(i*37)%90+5} ${i*10}v10M${(i*37+48)%100} ${i*10}v10`,'#a8733a',.8))}${line('M50 0V100','#fff',3.5)}<circle cx="50" cy="50" r="33" fill="var(--t1)" stroke="#fff" stroke-width="3.5"/><circle cx="50" cy="50" r="13" fill="var(--t2)" stroke="#fff" stroke-width="3"/>`,
  swish:()=>`${rect(0,0,100,100,'#12305e')}${rect(12,-6,76,58,'#eef3f7',' rx="2"')}${line('M36 48V22H64V48','#d8352a',4)}${line('M31 60L38 94M69 60L62 94M31 60L56 94M69 60L44 94M41 60L62 88M59 60L38 88M50 60L41 74M50 60L59 74M36 80H64','#fff',2.2,' stroke-linejoin="round"')}${rect(45,48,10,9,'#a3411a')}<ellipse cx="50" cy="59" rx="21" ry="4.6" fill="none" stroke="#ff7a2b" stroke-width="4.5"/>`,
  uprights:()=>`${['#2a1a55','#6b2468','#b93a5c','#ea6a3f','#f6a63e'].map((c,i)=>rect(0,i*17,100,18,c)).join('')}<circle cx="50" cy="72" r="21" fill="#ffe08a"/>${rect(0,82,100,18,'#0d2a1c')}${line('M50 90V58M25 58H75M25 60V8M75 60V8','#141018',5)}${line('M50 90V58M25 58H75M25 60V8M75 60V8','#ffd21f',3)}`,
  gameclock:()=>`${rect(0,0,100,100,'#0c0f12')}${rect(5,5,90,90,'none',' rx="4" stroke="#39424b" stroke-width="3"')}${digit(0,11,36,20,38,'#ffb52e','#2a2010')}<circle cx="37" cy="47" r="3" fill="#ffb52e"/><circle cx="37" cy="63" r="3" fill="#ffb52e"/>${digit(0,43,36,20,38,'#ffb52e','#2a2010')}${digit(2,68,36,20,38,'#ffb52e','#2a2010')}${range(4,i=>`<circle cx="${32+i*12}" cy="20" r="3.6" fill="#ff4a3d"/>`)}${rect(13,83,75,3,'#39424b')}`,
  floodlights:()=>{const id=uid();return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff6c9" stop-opacity=".75"/><stop offset="1" stop-color="#fff6c9" stop-opacity="0"/></linearGradient></defs>${rect(0,0,100,100,'#111c48')}${line('M50 48V100','#050914',7)}<path d="M12 48H88L124 100H-24Z" fill="url(#${id})"/>${rect(10,10,80,42,'#050914',' rx="3"')}${range(3,y=>range(5,x=>`<circle cx="${19+x*15.5}" cy="${18.5+y*12.5}" r="5.2" fill="#fffbe0"/>`))}`},
  helmet:()=>`${rect(0,0,100,100,'#e9edf0')}<path d="M60 58L96 57M62 71H93M96 57Q97 74 89 84L60 80M78 58V83" fill="none" stroke="#39434c" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 56C6 28 27 9 51 9C74 9 89 24 90 46L88 50Q74 48 66 52Q61 56 62 66L63 80Q50 88 36 84Q28 81 24 75Q11 71 9 56Z" fill="var(--t1)" stroke="#11161b" stroke-width="3"/><path d="M12 45C16 22 34 12 53 12C71 12 84 23 87 38" fill="none" stroke="var(--t2)" stroke-width="7"/><circle cx="47" cy="61" r="6.5" fill="#11161b"/><circle cx="47" cy="61" r="2.6" fill="var(--t2)"/>`,
  jersey:()=>`${rect(0,0,100,100,'var(--t1)')}<path d="M0 0H30L50 22L70 0H100V6L74 8L50 34L26 8L0 6Z" fill="var(--t2)"/><path d="M34 0L50 17L66 0Z" fill="#0c1013"/><path d="M0 26L14 22V36L0 40ZM100 26L86 22V36L100 40Z" fill="var(--t2)"/><text x="52" y="88" text-anchor="middle" letter-spacing="4" font-family="var(--display)" font-weight="800" font-size="56" fill="var(--t2)" stroke="#0c1013" stroke-width="5" paint-order="stroke" stroke-linejoin="round">26</text>`,
  referee:()=>`${range(5,i=>rect(i*20,0,20,100,i%2?'#f7f8f8':'#15181b')).replace(/$/,'')}${line('M22 -4Q30 40 44 52M96 -4Q92 30 70 50','#d8352a',4)}<g stroke="#15181b" stroke-width="3.4" stroke-linejoin="round"><path d="M38 52H92V66H68Q70 90 48 90Q28 90 28 71Q28 56 38 52Z" fill="#ffc928"/><circle cx="48" cy="71" r="8.5" fill="#15181b" stroke="none"/><path d="M72 52V60H82V52" fill="#15181b"/></g>`,
  playcall:()=>`${rect(0,0,100,100,'#17352c')}${rect(3,3,94,94,'none',' stroke="#b98a52" stroke-width="6"')}<g fill="none" stroke="#f3f6f2" stroke-width="4" stroke-linecap="round"><circle cx="26" cy="72" r="7"/><circle cx="50" cy="72" r="7"/><circle cx="74" cy="72" r="7"/><path d="M20 22l11 11M31 22l-11 11M45 34l11 11M56 34l-11 11"/></g><path d="M74 62V44Q74 27 84 20M77 19H85V28M50 62V53" fill="none" stroke="#ffd21f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
};
function picture(id){return PICTURES[id]?`<svg class="profAvPic" viewBox="0 0 100 100" aria-hidden="true">${PICTURES[id]()}</svg>`:''}

// Borders fill a band ten units deep around a 150 square; the picture covers the middle.
// `side` draws the top edge and is turned for the other three.
const turn=body=>[0,90,180,270].map(d=>`<g transform="rotate(${d} 75 75)">${body}</g>`).join('');
const band=(f,rx=6)=>`<path fill-rule="evenodd" fill="${f}" d="M${rx} 0H${150-rx}Q150 0 150 ${rx}V${150-rx}Q150 150 ${150-rx} 150H${rx}Q0 150 0 ${150-rx}V${rx}Q0 0 ${rx} 0ZM10 10V140H140V10Z"/>`;
const BORDERS={
  corners:()=>turn('<path d="M0 44V0H44V7H7V44Z" fill="#fff"/>'),
  stripes:()=>rect(1.5,1.5,147,147,'none',' rx="5" stroke="#2f6bff" stroke-width="3.4"')+rect(5,5,140,140,'none',' rx="3" stroke="#fff" stroke-width="3.6"')+rect(8.6,8.6,132.8,132.8,'none',' stroke="#e5283a" stroke-width="3.6"'),
  hashmarks:()=>band('#1f8a42')+turn(range(13,i=>rect(14.1+i*10,i%3===0?0:3,1.8,i%3===0?10:4.5,'#fff'))),
  pennants:()=>turn(range(10,i=>`<path d="M${10+i*13} 10L${16.5+i*13} 0L${23+i*13} 10Z" fill="${i%2?'var(--t2)':'var(--t1)'}" stroke="#fff" stroke-width=".9"/>`)),
  letterman:()=>band('#a01c30',3)+turn(line('M14 5H136','#f3e6c4',2.4,' stroke-dasharray="7 4.1"')+rect(0,0,10,10,'#f3e6c4')),
  marquee:()=>band('#8e0f1c',4)+turn(range(11,i=>`<circle cx="${5+i*14}" cy="5" r="3.7" fill="${i%2?'#fff3c4':'#ffc23a'}"/>`)),
  whistle:()=>band('#fff',2)+turn(range(8,i=>`<path d="M${i*19} 0H${i*19+9.5}L${i*19+6} 10H${i*19-3.5}Z" fill="#0b0d0f"/>`))+rect(.6,.6,148.8,148.8,'none',' stroke="#fff" stroke-width="1.2"'),
  checkers:()=>band('#fff',0)+turn(range(28,i=>rect(i*5,i%2?0:5,5,5,'var(--t1)'))),
  net:()=>turn(range(10,i=>line(`M${10+i*13} 2L${23+i*13} 10M${23+i*13} 2L${10+i*13} 10`,'#fff',1.7)))+rect(1.6,1.6,146.8,146.8,'none',' rx="4" stroke="#ff6f1f" stroke-width="3.2"'),
  rope:()=>rect(5,5,140,140,'none',' rx="4" stroke="#6e4a10" stroke-width="8.5"')+turn(range(16,i=>`<ellipse cx="${7+i*9}" cy="5" rx="6.2" ry="3" transform="rotate(-38 ${7+i*9} 5)" fill="${i%2?'#f2c75a':'#ffe39a'}"/>`)),
  steel:()=>`<path fill-rule="evenodd" fill="#7f95ab" d="M16 0H134L150 16V134L134 150H16L0 134V16ZM10 10V140H140V10Z"/>`+turn('<path d="M16 0H134L130 3.4H20Z" fill="#dfe9f2"/><path d="M10 10L0 16L16 0Z" fill="#54677a"/><circle cx="75" cy="6.4" r="2.2" fill="#2c3743"/><circle cx="35" cy="6.4" r="2.2" fill="#2c3743"/><circle cx="115" cy="6.4" r="2.2" fill="#2c3743"/>'),
};
function border(id){return BORDERS[id]?`<svg class="bdArt" viewBox="0 0 150 150" aria-hidden="true">${BORDERS[id]()}</svg>`:''}

// Glows stand behind the picture and reach twenty units past it.
const blur=(b,body)=>{const id=uid();return `<defs><filter id="${id}" x="-20" y="-20" width="190" height="190" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="${b}"/></filter></defs><g filter="url(#${id})">${body}</g>`};
const GLOWS={
  sunburst:()=>range(40,i=>{const a=i*9*Math.PI/180,w=2.6*Math.PI/180,s=t=>1/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t))),r=(i%2?84:91)*s(a),at=(q,t)=>`${(75+q*Math.cos(t)).toFixed(1)} ${(75+q*Math.sin(t)).toFixed(1)}`;return `<path d="M${at(70*s(a-w),a-w)}L${at(r,a)}L${at(70*s(a+w),a+w)}Z" fill="${i%2?'#ff8a1f':'#ffd21f'}"/>`}),
  halftone:()=>[[-4.5,3],[-11.5,2.3],[-17.5,1.5]].map(([o,r],k)=>{const n=16+k*2,L=150-2*o;return turn(range(n,i=>`<circle cx="${(o+(i+.0)*L/n).toFixed(1)}" cy="${o}" r="${r}" fill="#ff4fa3"/>`))}).join(''),
  echo:()=>[4,10.5,17].map((o,i)=>rect(-o,-o,150+2*o,150+2*o,'none',` rx="${8+o}" stroke="#35c6ff" stroke-width="3.2" opacity="${[1,.62,.3][i]}"`)).join(''),
  homeaway:()=>blur(5,rect(-10,-10,85,170,'#ff2338')+rect(75,-10,85,170,'#2464ff')),
  aurora:()=>{const id=uid();return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2bff9a"/><stop offset=".45" stop-color="#1fd0ff"/><stop offset=".75" stop-color="#9a4dff"/><stop offset="1" stop-color="#ff4fd8"/></linearGradient></defs>`+blur(5,rect(-10,-10,170,170,`url(#${id})`,' rx="10"'))},
  pixels:()=>turn(range(17,i=>{const h=[2,1,3,1,2,1,1,3,2,1,2,3,1,2,1,3,1][i];return range(h,j=>rect(-5+i*9.4,-6.4-j*6.2,5.4,5.4,['#3dff9e','#1fbf74','#14804e'][j]))})),
  confetti:()=>{const c=['#ff3d5a','#ffd21f','#35c6ff','#3ddc84','#ff8ad0','#fff'];return range(100,i=>{const s=i%4,t=((i>>2)*7.6)-15,o=[5,14,9,17,4,12][(i>>2)%6],x=[t,150+o,t,-o][s],y=[-o,t,150+o,t][s];return `<rect x="${x-3.2}" y="${y-2}" width="6.4" height="4" fill="${c[(i*5+(i>>2))%6]}" transform="rotate(${i*53%180} ${x} ${y})"/>`})},
};
function glowArt(id){return GLOWS[id]?`<svg class="auArt" viewBox="-20 -20 190 190" aria-hidden="true">${GLOWS[id]()}</svg>`:''}

window.PROFILE_ART={picture,pictures:Object.keys(PICTURES),border,borders:Object.keys(BORDERS),glow:glowArt,glows:Object.keys(GLOWS),grounds:Object.keys(GROUNDS),ground,ring,ringColor,ranks:Object.keys(RINGS)};
})();
