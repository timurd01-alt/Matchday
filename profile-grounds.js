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
// Shading for the pictures. Each picture is its own idea and its own drawing: no
// two share an object, and none may look like a trophy (owner, 2026-12-31).
const stops=a=>a.map(([c,at,o])=>`<stop offset="${at}" stop-color="${c}"${o===undefined?'':` stop-opacity="${o}"`}/>`).join('');
const linear=(id,...a)=>{const flat=a[a.length-1]===1&&a.pop();return `<linearGradient id="${id}" x1="0" y1="0" ${flat?'x2="1" y2="0"':'x2="0" y2="1"'}>${stops(a)}</linearGradient>`};
const radial=(id,cx,cy,r,...a)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(a)}</radialGradient>`;
const clip=(id,d)=>`<clipPath id="${id}"><path d="${d}"/></clipPath>`;
const polar=(cx,cy,r,deg)=>`${(cx+r*Math.sin(deg*Math.PI/180)).toFixed(1)} ${(cy-r*Math.cos(deg*Math.PI/180)).toFixed(1)}`;
// Retired 2027-01-01: no longer offered, still drawn for the fans who wear one.
const PICTURES={
  // Popcorn from the stand.
  centercourt:()=>{const id=uid(),pop=(x,y,s,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-7 2Q-10 -4 -5 -6Q-3 -11 2 -8Q8 -9 8 -3Q12 2 6 5Q3 10 -2 7Q-8 8 -7 2Z" fill="#fff6d8" stroke="#6b3d08" stroke-width="1.3"/><path d="M-3 -2Q0 -5 3 -2M-2 3Q2 5 5 1" fill="none" stroke="#e8b23c" stroke-width="1.9" stroke-linecap="round"/></g>`;return `<defs>${radial(id+'b','.5','.35','.8',['#e8486a',0],['#8a1238',.6],['#4a0620',1])}${linear(id+'s',['#000',0,.3],['#fff',.3,.1],['#000',1,.35],1)}${clip(id+'k','M20 45H80L71 98H29Z')}</defs>${rect(0,0,100,100,`url(#${id}b)`)}${[[14,16,.75,20],[86,22,.8,-30],[60,8,.7,50],[33,9,.6,-15],[90,50,.55,10],[10,46,.55,70]].map(a=>pop(...a)).join('')}${[[34,30,1,10],[50,24,1.1,-20],[66,31,1,40],[25,40,1,-30],[42,38,1.1,60],[58,38,1.1,0],[75,41,1,25],[33,47,1,15],[50,48,1.1,-50],[67,48,1,80]].map(a=>pop(...a)).join('')}<g clip-path="url(#${id}k)">${rect(18,45,64,55,'#fff')}${[[20,29.5,29,33],[39,49,41,47],[58.5,68,55,60],[77,87,68,74]].map(([a,b,c,d])=>`<path d="M${a} 45H${b}L${d} 98H${c}Z" fill="var(--t1)"/>`).join('')}${rect(18,45,64,55,`url(#${id}s)`)}</g><path d="M20 45Q24 51 28.6 45Q33 51 37.2 45Q41.5 51 45.8 45Q50 51 54.2 45Q58.5 51 62.8 45Q67 51 71.4 45Q76 51 80 45L71 98H29Z" fill="none" stroke="#2a0412" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="50" cy="73" rx="17" ry="11" fill="var(--t2)" stroke="#2a0412" stroke-width="1.8"/><ellipse cx="50" cy="73" rx="12.5" ry="7" fill="none" stroke="var(--t1)" stroke-width="2"/>`},
  // Snow day: the snowman who never leaves early.
  uprights:()=>{const id=uid();return `<defs>${linear(id+'b',['#23407c',0],['#7fb0dd',1])}${radial(id+'w','.36','.3','.8',['#fff',0],['#e6f1fa',.55],['#9fbfdb',1])}${clip(id+'k','M22 30Q22 5 50 5Q78 5 78 30Z')}</defs>${rect(0,0,100,100,`url(#${id}b)`)}<path d="M0 84Q26 74 50 82T100 80V101H0Z" fill="#dcebf7"/>${line('M22 84L6 66M11 71.5L4 74M78 84L94 64M89 70L97 71','#4a2f1a',3,' stroke-linecap="round"')}<circle cx="50" cy="100" r="33" fill="url(#${id}w)" stroke="#1d3558" stroke-width="2"/><circle cx="50" cy="47" r="28" fill="url(#${id}w)" stroke="#1d3558" stroke-width="2"/><circle cx="50" cy="88" r="2.6" fill="#1b2028"/><path d="M60 70L74 73L76 97L64 98Z" fill="var(--t1)" stroke="#1d1a20" stroke-width="2" stroke-linejoin="round"/>${line('M65.5 82L75 81M65.5 89L75.5 88','var(--t2)',3)}<path d="M25 63Q50 80 75 63L78 72Q50 89 22 72Z" fill="var(--t1)" stroke="#1d1a20" stroke-width="2" stroke-linejoin="round"/>${line('M34 69L32 77M50 72.5V81M66 69L68 77','var(--t2)',4)}<g clip-path="url(#${id}k)">${rect(20,0,60,32,'var(--t1)')}${line('M36 0L33 32M50 0V32M64 0L67 32','#000',1.6,' opacity=".25"')}</g><path d="M22 30Q22 7 50 7Q78 7 78 30" fill="none" stroke="#1d1a20" stroke-width="2"/>${rect(18,25,64,10,'var(--t2)',' rx="5" stroke="#1d1a20" stroke-width="2"')}<circle cx="50" cy="6" r="6.5" fill="var(--t2)" stroke="#1d1a20" stroke-width="2"/><circle cx="39" cy="44" r="3.6" fill="#1b2028"/><circle cx="61" cy="44" r="3.6" fill="#1b2028"/><circle cx="40.2" cy="42.8" r="1.1" fill="#fff"/><circle cx="62.2" cy="42.8" r="1.1" fill="#fff"/><path d="M48 48Q54 47 73 55Q56 58 49 55Q45 51 48 48Z" fill="#ff8a2b" stroke="#7a3306" stroke-width="1.6" stroke-linejoin="round"/><g fill="#1b2028"><circle cx="35" cy="56" r="1.9"/><circle cx="39.5" cy="60.5" r="1.9"/><circle cx="46" cy="63" r="1.9"/><circle cx="53" cy="63.5" r="1.9"/></g><g fill="#fff">${[[9,14,2],[20,40,1.5],[90,18,2.2],[84,44,1.5],[8,52,1.8],[93,54,1.3],[28,4,1.3],[72,3,1.5],[14,28,1.2],[88,86,2]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`},
  // Out of the tunnel and into the lights.
  floodlights:()=>{const id=uid(),arch=(x,y)=>`M${x} 101V${y+22}Q${x} ${y} 50 ${y}Q${100-x} ${y} ${100-x} ${y+22}V101Z`;return `<defs>${radial(id+'l','.5','.42','.62',['#fff',0],['#fffbe2',.35],['#ffe08a',.7],['#e9a23b',1])}${linear(id+'f',['#ffe9ae',0],['#5a3d18',.5],['#0c0a0b',1])}${linear(id+'d',['#1b1d24',0],['#050608',1])}</defs>${rect(0,0,100,100,'#0b0c10')}<path d="${arch(5,-6)}" fill="#191b22"/><path d="${arch(12,1)}" fill="#2c2a2c"/><path d="${arch(12,1)}" fill="none" stroke="var(--t1)" stroke-width="3.4"/><path d="${arch(19,8)}" fill="#6b5535"/><path d="${arch(25,14)}" fill="url(#${id}l)"/><path d="M25 76H75L104 101H-4Z" fill="url(#${id}f)"/><path d="M41 80H59L78 101H22Z" fill="#050608" opacity=".75"/><g fill="#fff" opacity=".5"><path d="M50 40L20 8L27 4ZM50 40L80 8L73 4ZM50 40L46 0H54Z"/></g><path d="M42 34Q42 24 50 24Q58 24 58 34Q58 41 55 43H45Q42 41 42 34Z" fill="url(#${id}d)"/><path d="M29 60Q28 47 40 44L46 42H54L60 44Q72 47 71 60L73 72Q71 76 67 73L63 60L61 68L62 88H53L50 72L47 88H38L39 68L37 60L33 73Q29 76 27 72Z" fill="url(#${id}d)"/>${line('M50 24.5V42','var(--t2)',2.4)}${line('M29 58Q29 48 40 44.6M71 58Q71 48 60 44.6M42.6 33Q43 25 50 24.6Q57 25 57.4 33','#fff3c4',1.1,' stroke-linecap="round"')}`},
  // Road trip: the team bus, headlights on.
  helmet:()=>{const id=uid(),light=x=>`<circle cx="${x}" cy="69" r="17" fill="url(#${id}l)"/><circle cx="${x}" cy="69" r="5.6" fill="#fffbe0" stroke="#15131c" stroke-width="1.8"/>`;return `<defs>${linear(id+'s',['#1b1140',0],['#7a2f7c',.45],['#ff8f6b',.75])}${linear(id+'g',['#0e2436',0],['#5fa6c9',1])}${linear(id+'d',['#fff',0,.28],['#fff',.25,0],['#000',1,.35],1)}${radial(id+'l','.5','.5','.5',['#fff6c0',0,.95],['#ffe27a',.4,.4],['#ffe27a',1,0])}</defs>${rect(0,0,100,100,`url(#${id}s)`)}<path d="M0 60L14 52L24 58L78 56L90 50L100 57V101H0Z" fill="#2a1840"/><path d="M34 60H66L118 101H-18Z" fill="#26262f"/>${line('M8 101L36 60M92 101L64 60','#ffd23f',2)}<ellipse cx="50" cy="90" rx="40" ry="6" fill="#000" opacity=".55"/>${rect(22,78,13,14,'#0e0d12',' rx="3"')}${rect(65,78,13,14,'#0e0d12',' rx="3"')}${line('M18 30H9V42M82 30H91V42','#15131c',2.6)}${rect(5,36,8,14,'#15131c',' rx="2"')}${rect(87,36,8,14,'#15131c',' rx="2"')}${rect(16,8,68,76,'var(--t1)',' rx="8"')}${rect(16,8,68,76,`url(#${id}d)`,' rx="8" stroke="#15131c" stroke-width="2.4"')}${rect(24,12,52,11,'#15131c',' rx="2"')}<text x="50" y="21" text-anchor="middle" font-family="var(--display)" font-weight="800" font-size="10" letter-spacing=".8" fill="#ffb52e">AWAY GAME</text>${rect(21,27,58,28,`url(#${id}g)`,' rx="4" stroke="#15131c" stroke-width="2.2"')}<path d="M28 28H44L32 54H22V42Z" fill="#fff" opacity=".28"/>${line('M50 27V55','#15131c',2)}${line('M28 54L42 46M56 54L70 46','#15131c',1.6,' stroke-linecap="round"')}${rect(16,58.5,68,4,'var(--t2)')}${rect(39,65,22,9,'#15131c',' rx="2"')}${line('M41 68H59M41 71H59','#8d96a3',1.3)}${rect(13,77,74,7,'#c3ccd6',' rx="3" stroke="#15131c" stroke-width="2"')}${rect(43,77.5,14,6,'#fff',' stroke="#15131c" stroke-width="1"')}${light(26)}${light(74)}`},
  // The blimp at golden hour.
  jersey:()=>{const id=uid(),hull='M6 44Q14 20 50 19Q82 19 94 42Q82 66 50 67Q14 67 6 44Z';return `<defs>${linear(id+'s',['#3f7fd6',0],['#f7a8b8',.6],['#ffd9a0',1])}${linear(id+'h',['#fff',0,.5],['#fff',.35,.05],['#000',1,.45])}${clip(id+'k',hull)}</defs>${rect(0,0,100,100,`url(#${id}s)`)}<circle cx="80" cy="84" r="13" fill="#fff3cf"/><g fill="#fff"><path d="M-4 24Q0 15 9 18Q14 9 23 15Q31 14 31 22Q31 26 26 26H-4Z" opacity=".75"/><path d="M52 90Q54 81 63 84Q69 75 79 82Q89 79 91 88Q104 86 104 101H50Q44 93 52 90Z" opacity=".95"/><path d="M-4 86Q6 76 17 84Q28 78 33 89Q44 90 42 101H-4Z" opacity=".95"/></g><g transform="rotate(-8 50 44)"><path d="M75 30L97 14V34L88 42ZM75 57L97 72V54L88 45Z" fill="var(--t2)" stroke="#1a2238" stroke-width="2.2" stroke-linejoin="round"/><path d="M36 64H62L58 77H41Z" fill="#e9edf1" stroke="#1a2238" stroke-width="2.2" stroke-linejoin="round"/>${rect(42,68,5,4.5,'#1a2238')}${rect(49,68,5,4.5,'#1a2238')}<path d="${hull}" fill="var(--t1)"/><g clip-path="url(#${id}k)"><path d="M0 37Q50 28 100 37V51Q50 60 0 51Z" fill="var(--t2)"/>${line('M22 14Q12 44 22 72M78 14Q90 44 78 72M50 14V72','#000',1.1,' opacity=".28"')}${rect(0,14,100,58,`url(#${id}h)`)}</g><path d="${hull}" fill="none" stroke="#1a2238" stroke-width="2.4"/><path d="M80 42.5L99 44" stroke="#1a2238" stroke-width="3.4" stroke-linecap="round"/><path d="M20 32Q30 24 46 23.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/></g>`},
  // The coach's headset on a call sheet.
  playcall:()=>{const id=uid(),C=['#ffd84a','#7fd6a0','#ff9a8a','#8cc4ff','#e9edf1'],cup=(x,f)=>`${rect(x+(f>0?13:-5),47,12,34,'#14171b',' rx="5"')}${rect(x,44,20,40,'var(--t1)',' rx="8" stroke="#14171b" stroke-width="2.6"')}${rect(x+2.6,46.6,6,34,'#fff',' rx="3" opacity=".22"')}<circle cx="${x+10}" cy="64" r="6" fill="var(--t2)" stroke="#14171b" stroke-width="1.8"/>`;return `<defs>${linear(id+'b',['#4a5562',0],['#14171b',1])}${radial(id+'v','.5','.5','.75',['#0a1420',.45,0],['#0a1420',1,.6])}</defs>${rect(0,0,100,100,'#fbfcfd')}<g transform="rotate(-9 50 50)">${range(11,r=>range(3,c=>rect(-14+c*44,-14+r*12,42,10.5,C[(r*2+c*3)%5])+line(`M${-10+c*44} ${-8.6+r*12}h${[24,30,18,27][(r+c)%4]}`,'#1d2733',2.2,' opacity=".55"')))}</g>${rect(0,0,100,100,`url(#${id}v)`)}<g transform="translate(2 3)" opacity=".35">${line('M20 54C18 4 82 4 80 54','#000',12)}${rect(8,44,22,42,'#000',' rx="8"')}${rect(70,44,22,42,'#000',' rx="8"')}</g>${line('M20 54C18 4 82 4 80 54','#14171b',12.5)}${line('M20 54C18 4 82 4 80 54',`url(#${id}b)`,8.5)}${line('M29 25Q50 8 71 25','var(--t1)',8.5)}${line('M30 22.5Q50 7 70 22.5','#fff',1.3,' opacity=".6"')}${line('M20 78Q22 95 46 92','#14171b',6,' stroke-linecap="round"')}${line('M20 78Q22 95 46 92','#8593a1',2.4,' stroke-linecap="round"')}${cup(9,1)}${cup(71,-1)}${rect(43,85,19,12,'#14171b',' rx="6"')}${line('M48 88.5V93.5M52.5 88V94M57 88.5V93.5','#5b6773',1.6,' stroke-linecap="round"')}`},
};
// The pictures on offer (owner, 2027-01-01), each a file in assets/pictures.
const PICTURE_FILES={laces:'drumline',roundball:'tailgate',midfield:'foam-finger',swish:'cowbell',gameclock:'the-40',referee:'on-camera',
  blackout:'blackout',streetball:'streetball',yardline:'on-the-line',megaphone:'megaphone',cooler:'sideline-cooler'};
function picture(id){return PICTURE_FILES[id]?`<img class="profAvPic" src="/assets/pictures/${PICTURE_FILES[id]}.webp" width="320" height="320" alt="" decoding="async">`:PICTURES[id]?`<svg class="profAvPic" viewBox="0 0 100 100" aria-hidden="true">${PICTURES[id]()}</svg>`:''}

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

window.PROFILE_ART={picture,pictures:[...Object.keys(PICTURE_FILES),...Object.keys(PICTURES)],border,borders:Object.keys(BORDERS),glow:glowArt,glows:Object.keys(GLOWS),grounds:Object.keys(GROUNDS),ground,ring,ringColor,ranks:Object.keys(RINGS)};
})();
