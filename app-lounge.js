// The Lounge (Build 1222A): a pixel sports bar you walk around in.
// Loaded only when its tab is opened (renderLounge in app-3-panels.js), so no
// other page carries it. Nobody here is invented: the fans are real people who
// pressed Join Lounge and have not left, and Sully, Dot, Blitz and the walkers outside are
// scenery that never speaks for a fan. The game, topics, leaders and team
// flags come from the same data the rest of the site shows.
// A tab opened before Build 1234B loads this file with the names used until then.
// Removable a week after that build is live.
if(typeof MATCHDAY_ENGINE_PICKS==='undefined'&&typeof MATCHDAY_PLATFORM26_PICKS!=='undefined')Object.assign(window,{MATCHDAY_ENGINE_PICKS:MATCHDAY_PLATFORM26_PICKS,MATCHDAY_ENGINE_FIXTURES:MATCHDAY_PLATFORM26_FIXTURES,MATCHDAY_ENGINE_RESULTS:MATCHDAY_PLATFORM26_RESULTS,MATCHDAY_ENGINE_SCORECARD:MATCHDAY_PLATFORM26_SCORECARD,MATCHDAY_ENGINE_GAME_OF_THE_WEEK:MATCHDAY_PLATFORM26_GAME_OF_THE_WEEK,MATCHDAY_ENGINE_NCAAM_PROFILES:MATCHDAY_PLATFORM26_NCAAM_PROFILES,MATCHDAY_ENGINE_TEAM_PROFILES:MATCHDAY_PLATFORM26_TEAM_PROFILES});
(()=>{
'use strict';
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOUSE=['#24301a','#defa10'];
const teamCols=t=>{const c=t&&typeof teamColors==='function'?teamColors(t):null;return c?[c.bg,c.fg]:null};
// "Arizona State Sun Devils" -> "Arizona State": the longest start of the name
// that is itself a school.
const _school=new Map(),OWNERS=new Map();
function school(name){
  const full=String(name||'');if(_school.has(full))return _school.get(full);
  const w=full.split(' ');let out=full;
  for(let n=w.length-1;n>0;n--){const s=w.slice(0,n).join(' ');if((window.TEAM_COLORS||{})[teamKey(s)]){out=s;break}}
  // "Virginia Lynchburg Dragons" starts with a school too, but not its own. When
  // the rated team of that name is somebody else, only the mascot comes off.
  if(!OWNERS.size)[g_(()=>MATCHDAY_CFB_RANKINGS),g_(()=>MATCHDAY_NCAAM_RANKINGS)].forEach(t=>(t?.rankings||[]).forEach(r=>{for(let n=1;n<r.name.split(' ').length;n++){const s=r.name.split(' ').slice(0,n).join(' '),had=OWNERS.get(s);if(!had||r.name.split(' ').length<had.split(' ').length)OWNERS.set(s,r.name)}}));
  const own=OWNERS.get(out),plain=x=>x.toLowerCase().replace(/[^a-z]/g,'');
  if(out!==full&&own&&plain(own)!==plain(full)&&w.length>own.split(' ').length)out=w.slice(0,-1).join(' ');
  _school.set(full,out);return out;
}
const store={get(k){try{return localStorage.getItem('matchday.lounge.'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem('matchday.lounge.'+k,v)}catch(e){}}};
const active=()=>typeof VIEW!=='undefined'&&VIEW==='lounge'&&!document.hidden&&!!root&&MODE==='room';
let root=null,MODE='room';
const $$=k=>root.querySelector('[data-lg="'+k+'"]');
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const btn=(cls,text,fn)=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b};

/* ---------- room ---------- */
let BAR=null;
const TW=32,TH=16,WALL=160,OLD_SIZE=[16,12,12*TW+30,190,28*TW+60,190+28*TH+44];let[RW,RD,OX,OY,W,H]=OLD_SIZE;
const iso=(x,y,z=0)=>[OX+(x-y)*TW,OY+(x+y)*TH-z];
// Six seats to a group; arrange() puts them where the room's plan has them.
let TABLES=[];
const SEATS=[];
['t1','t2','t3','t4'].forEach(z=>{for(let i=0;i<6;i++)SEATS.push({z,x:0,y:0,dir:1})});
[9.4,10.6,11.8,13,14.2].forEach(x=>SEATS.push({z:"bar",x,y:3.65,dir:3,bar:1}));
[12.65,13.5,14.35].forEach(x=>SEATS.push({z:"couch",x,y:6,dir:1,sofa:1,ax:x,ay:6.75}));
const COUNTER={x:8.7,y:2.2,w:6.3,d:.8,h:36};
const JUKE={x:.15,y:6.9,w:.8,d:1.2,h:62},HOOP={x:.1,y:9.5,w:2,d:1.5,h:24},CAB={x:.15,y:8.4,w:.8,d:.86,h:70};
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
 'SUMMIT':['#003494','#7e868c','Summit League'],'SWAC':['#8c2434','#f0b63c','Southwestern Athletic Conference'],'UAC':['#001f5f','#e40032','United Athletic Conference'],'WCC':['#24cad2','#000000','West Coast Conference']};
const LEAGUE_OF=new Map();for(const [k,v] of Object.entries(LEAGUES))[k,...v.slice(2)].forEach(n=>LEAGUE_OF.set(n.toLowerCase(),k));
const rgbOf=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const bright=c=>{const[r,g,b]=rgbOf(c);return(.3*r+.59*g+.11*b)/255},tone=c=>{const v=rgbOf(c);return Math.max(...v)-Math.min(...v)};
// Who plays in which conference this season: the site's own standings, which
// list all of them. The rankings can still carry last season's conferences.
// Looking up a school or a fixture reads the whole season, and a bar asks for
// hundreds at once. The answers are kept until the site loads new data.
const KEPT={from:[],kick:null,rows:null,match:new Map(),sides:new Map()};
function kept(){
  const now=[g_(()=>DATA.matches),g_(()=>DATA.matches.length),g_(()=>DATA.standings),g_(()=>MATCHDAY_NCAAM_RANKINGS),g_(()=>MATCHDAY_CFB_RANKINGS)];
  if(now.some((v,i)=>v!==KEPT.from[i])){KEPT.from=now;KEPT.kick=KEPT.rows=null;KEPT.match.clear();KEPT.sides.clear()}return KEPT}
const leagueRows=()=>{const K=kept();return K.rows||(K.rows=leagueRowsNow())};
const leagueRowsNow=()=>(g_(()=>DATA.standings)||[]).map(x=>[LEAGUE_OF.get(String(x?.group||'').toLowerCase()),(x?.teams||[]).map(t=>t.name).filter(Boolean)]).filter(x=>x[0]&&x[1].length);
// The league of each side of a game. The fixture's own record comes first: a
// short name alone can match the wrong school ("Southern" is also the start of
// Southern Illinois).
function sidesOf(x,m=matchFor(x.home,x.away,x.at)){
  const K=kept(),k=[x.home,x.away,m?.id??''].join('|'),was=K.sides.get(k);if(was)return was;const out=sidesNow(x,m);K.sides.set(k,out);return out}
function sidesNow(x,m){
  const side=(t,n)=>LEAGUE_OF.get(String(t?.group||t?.conference||leagueRows().find(x=>x[1].some(r=>r===school(n)))?.[0]||g_(()=>gameConference({name:n}))||'').toLowerCase())||'';
  return [side(m?.home,x.home),side(m?.away,x.away)];
}
/* ---------- the rooms: the Matchday bar, and one for every conference ---------- */
// HALL is the room you are in; '' is the Matchday bar. A conference that does
// not play the sport on the page has no room there.
let HALL='',REGS=[];
const halls=()=>leagueRows().map(x=>x[0]).sort((a,b)=>a.localeCompare(b));
// A game's window leaves the conference as the fixtures spell it (1227Y).
const hallNow=()=>{const h=LEAGUE_OF.get((store.get('room')||'').toLowerCase())||'';return h&&halls().includes(h)?h:''};
const hallName=h=>!h?'Matchday':h==='SOCON'?'SoCon':h==='PAC-12'?'Pac-12':h.split(' ').length>1||/^(AMERICAN|HORIZON|PATRIOT|SOUTHLAND|SUMMIT)$/.test(h)?h.toLowerCase().replace(/(^| )\w/g,c=>c.toUpperCase()):h;
const inHall=(x,m)=>HALL?sidesOf(x,m).filter(k=>k===HALL).length:2;
const PLAIN={name:'',wall:['#17211f','#111917'],glow:'#defa10',core:'#f3ff8a',seat:'#8c332a',key:'#9c3b2a',rug:['#23372c','#d9c9a0','#2f5b45','#d9c9a0','#264a38'],mat:['#1c2417','#2c381c'],bulbs:null};
function dress(name){
  const v=LEAGUES[name];if(!v)return PLAIN;if(!v[0])return {...PLAIN,name};
  // The sign needs a colour that reads as light: the accent if it is a real
  // colour, else the primary, lifted until it glows.
  let glow=tone(v[1])>50?v[1]:tone(v[0])>50?v[0]:v[1];for(let i=0;i<16&&bright(glow)<.6;i++)glow=mix(glow,.12);
  const base=bright(v[0])<.06?'#2a2d33':v[0],k=bright(base)>.3?-.74:-.6,trim=bright(v[1])<.2?'#f4f6ee':v[1];
  return {name,wall:[mix(base,k),mix(base,k-.1)],glow,core:mix(glow,.45),seat:mix(base,-.1),key:base,sofa:base,rug:[mix(base,-.55),trim,mix(base,-.2),trim,mix(base,-.4)],mat:[mix(base,-.6),mix(base,-.35)],bulbs:[glow,'#ffe9c2']};
}
let ROOM=PLAIN;
let flown='';
function redress(){if(HALL!==ROOM.name){ROOM=dress(HALL);dirty=true}const f=wallTeams().join();if(f!==flown){flown=f;dirty=true}}
/* ---------- backdrop ---------- */
let MX=0,MY=0;
function glow(g,x,y,r,rgb,a,sq=1){g.save();g.globalCompositeOperation="lighter";g.translate(x,y);g.scale(1,sq);const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${rgb},${a})`);q.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()}
function car(g,x,y,long,c){const w=long?3.3:1.5,d=long?1.5:3.3,z=-8,F=(a,b,u,v,k)=>long?poly(g,[iso(x+a,y+d-.14,v),iso(x+b,y+d-.14,v),iso(x+b,y+d-.14,u),iso(x+a,y+d-.14,u)],k):poly(g,[iso(x+w-.14,y+b,v),iso(x+w-.14,y+a,v),iso(x+w-.14,y+a,u),iso(x+w-.14,y+b,u)],k);
 poly(g,[iso(x-.1,y-.1,-14),iso(x+w+.2,y-.1,-14),iso(x+w+.2,y+d+.2,-14),iso(x-.1,y+d+.2,-14)],"#0007");
 box(g,x,y,w,d,z,18,mix(c,.12),mix(c,-.25),mix(c,-.45));const a=long?[x+.75,y+.14,1.65,1.22]:[x+.14,y+.75,1.22,1.65];box(g,...a,z+18,17,mix(c,.2),mix(c,-.2),mix(c,-.4));
 F(.87,1.5,12,24,"#5f7f9c");F(1.6,2.28,12,24,"#5f7f9c");if(long)poly(g,[iso(x+2.4,y+1.24,24),iso(x+2.4,y+.26,24),iso(x+2.4,y+.26,12),iso(x+2.4,y+1.24,12)],"#3f586f");else poly(g,[iso(x+.26,y+2.4,24),iso(x+1.24,y+2.4,24),iso(x+1.24,y+2.4,12),iso(x+.26,y+2.4,12)],"#3f586f");
 const fx=long?[[x+w,y+.2],[x+w,y+d-.2]]:[[x+.2,y+d],[x+w-.2,y+d]];fx.forEach(p=>{const q=iso(p[0],p[1],z+10);g.fillStyle="#ffe9b0";g.fillRect(q[0]-3,q[1]-2.5,6,5)});
 const wh=long?[[x+.65,y+d],[x+2.65,y+d]]:[[x+w,y+.65],[x+w,y+2.65]];wh.forEach(p=>{const q=iso(p[0],p[1],-7);g.fillStyle="#07090c";g.beginPath();g.ellipse(q[0],q[1],6.6,8,0,0,7);g.fill();g.fillStyle="#7e8a9a";g.beginPath();g.ellipse(q[0],q[1],2.7,3.5,0,0,7);g.fill()})}
/* ---------- where each conference lives ----------
   Every league gets its own region, outside and in: the ground, trees, shops,
   landmark and yard outside; the floor, panelling, corner piece, wall piece
   and plants inside. Places and pastimes only, never a school's own mark. */
const FALL=["#c8502e","#d98a3a","#e0b13a"],GREEN=["#4f9a52","#5fa655","#3f8a4c"],BLOOM=["#e8a5bd","#f3dfe6","#d98aa8"];
const GROUND={green:["#4f8a4c",["#e8d56a","#3f7540","#6ba35c"]],lush:["#5b9147",["#fff3f0","#4a7d3a","#7bad5c"]],leaves:["#6f8a45",["#d9702e","#c79a35","#59763a"]],wheat:["#b8a04e",["#e8d083","#94803a","#cdb562"]],
 snow:["#cfdcea",["#ffffff","#b9c9dc","#ffffff"]],sand:["#d9bf8c",["#f6ead0","#c9ac78","#efdcb0"]],desert:["#c98f5e",["#8a9a5a","#a87044","#e0b083"]],marsh:["#66803f",["#a9b45a","#4a6632","#8a9a4c"]]};
const land_=(ground,tree,leaf,mark,yard,shops,brick,awn,floor,panel,pot,o)=>({ground:GROUND[ground],snow:ground==="snow",tree,leaf,mark,yard,floor,panel,pot,
 shops:shops.split("|").map((n,i)=>[brick[i%brick.length],awn[i%awn.length],n]),...o});
const HOME=land_("green","oak",["#4f9a52","#d98a3a","#c9a23a"],"campus","","BOOKS|DINER|COFFEE|PIZZA|RECORDS|TACOS",["#a8604a","#b98a5a","#8c4a3c","#c29a6a","#9c5442","#b07a52"],["#2f7d4a","#c8322f","#335ea8","#c8322f","#7b3f98","#2f7d4a"],"#3b2619","#4a2e1c","fern");
const RED=["#a8543f","#8c4a3c","#b9654a"],PALE=["#d9cdb4","#c9b48c","#e2d6bf"],TIMBER=["#7d5a40","#6b4a34","#8a6a4c"],PASTEL=["#e8c9b0","#bfe0dc","#f2d0a0","#e9b8a8"],CLAY=["#c98a5e","#d9a273","#b87548"],GREY=["#8a8f9a","#9c6a58","#747b88"];
const LANDS={
 'SEC':land_("lush","moss",GREEN,"grove","cornhole","GENERAL|BBQ|SWEET TEA|BISCUITS|PEACHES|PRALINES",[...RED,"#d9cdb4"],["#c8322f","#335ea8","#e6a21f"],"#4a2a17","#4a2e1c","fern"),
 'BIG TEN':land_("snow","pine",GREEN,"farm","snowman","SKATES|SUPPER CLUB|COCOA|CHEESE|BRATS|HARDWARE",RED,["#335ea8","#2f7d4a","#e6a21f","#c8322f"],"#2e1d15","#4a2e1c","fir"),
 'BIG 12':land_("wheat","scrub",GREEN,"ranch","hay","FEED|STEAKS|BOOTS|CHILI|SADDLES|KOLACHES",TIMBER,["#c8322f","#e6a21f","#8a5a34"],"#5a3a20","#5c3a22","cactus"),
 'ACC':land_("green","oak",BLOOM,"chapel","cornhole","BOOKS|BARBECUE|SODA|HUSH PUPPIES|RECORDS|PIES",[...PALE,"#a8543f"],["#335ea8","#7fb2d9","#c8322f"],"#6b4526","#d8d2c4","fern"),
 'PAC-12':land_("green","fir",GREEN,"mountains","logs","OUTFITTER|SALMON|ESPRESSO|TACOS|VINYL|CEDAR CO",TIMBER,["#2f7d4a","#e6a21f","#24808a"],"#6b4a30","#54402c","fir"),
 'BIG EAST':land_("green","oak",FALL,"skyline","hydrant","NEWS|BAGELS|DELI|PIZZA|ARCADE|CANNOLI",[...GREY,"#a8543f"],["#c8322f","#2f7d4a","#335ea8"],"#33302f","#6e3428","fern",{tile:["#d8d4ca","#2c3038"],walk:"#9a9da6"}),
 'AMERICAN':land_("lush","moss",GREEN,"riverboat","cornhole","BLUES|BEIGNETS|JAZZ|RIBS|CIGARS|PO BOYS",["#b9654a","#d9b48c","#8a6a7c","#7f9a8c"],["#7b3f98","#2f7d4a","#e6a21f"],"#3a2030","#46243a","fern"),
 'MOUNTAIN WEST':land_("desert","cactus",GREEN,"mesa","agave","CHILES|TAMALES|TURQUOISE|TACOS|RODEO|POTTERY",CLAY,["#24a0a8","#c8322f","#e6a21f"],"#8a5a3c","#b06a42","cactus",{walk:"#c9a888"}),
 'SUN BELT':land_("marsh","moss",GREEN,"bayou","traps","BAIT|GUMBO|ICE HOUSE|CATFISH|FIDDLES|PECANS",["#7f9a8c","#c9b48c","#a8705a"],["#e6a21f","#2f7d4a","#335ea8"],"#54402c","#3f5a52","palm"),
 'MAC':land_("leaves","oak",FALL,"mill","pumpkins","UNION HALL|PIEROGIES|COFFEE|WINGS|BOWLING|DONUTS",RED,["#2f7d4a","#e6a21f","#335ea8"],"#5a4030","#3f4650","fern"),
 'CUSA':land_("lush","oak",GREEN,"paddock","hay","TACK|FRIED PIES|FIDDLES|HOT BROWN|BLUEGRASS|SMOKEHOUSE",[...RED,"#d9cdb4"],["#335ea8","#c8322f","#2f7d4a"],"#5a3018","#4a2e1c","fern"),
 'A-10':land_("green","oak",BLOOM,"rowhouses","hydrant","CHEESE STEAKS|WATER ICE|COFFEE|PRETZELS|RECORDS|HOAGIES",["#9c4a3c","#b0604a","#7d3f35"],["#c8322f","#335ea8","#2f7d4a"],"#4a3022","#5a2a24","fern",{walk:"#a88a7c"}),
 'AMERICA EAST':land_("leaves","birch",FALL,"covered","pumpkins","MAPLE|CHOWDER|CIDER|FLANNEL|CREAMERY|SYRUP",["#e6e0d0","#a84a3c","#8fa0ac"],["#c8322f","#2f7d4a","#335ea8"],"#6b4526","#3c5046","fir"),
 'ASUN':land_("lush","palm",GREEN,"springs","crates","CITRUS|GATOR TOURS|SMOOTHIE|CUBANOS|SHELLS|KEY LIME",PASTEL,["#f08a2a","#24a0a8","#e65c7a"],"#a07c52","#3f8a86","palm"),
 'BIG SKY':land_("snow","pine",GREEN,"mountains","logs","FLY SHOP|HUCKLEBERRY|SKI RENTAL|ELK CHILI|HATS|TRADING CO",TIMBER,["#335ea8","#c8322f","#2f7d4a"],"#5c3d26","#6b4a30","fir",{cabin:1}),
 'BIG SOUTH':land_("lush","oak",BLOOM,"orchard","crates","PEACHES|FURNITURE|SWEET TEA|BOILED PEANUTS|PIES|QUILTS",[...PALE,"#b9654a"],["#f08a2a","#2f7d4a","#e65c7a"],"#7a5230","#8a9a7c","fern"),
 'BIG WEST':land_("sand","palm",GREEN,"pier","surfsign","BOARDS|FISH TACOS|SKATE|BURRITOS|SHADES|ACAI",PASTEL,["#e65c7a","#e6a21f","#335ea8"],"#a8865e","#c9764a","palm"),
 'CAA':land_("green","oak",GREEN,"lighthouse","traps","OYSTERS|SAILS|COFFEE|CRAB CAKES|MARINA|TAFFY",["#e2e6ea","#8fa8bc","#b9654a"],["#2c6abb","#c8322f","#e7edf4"],"#7d6a52","#2c4a6b","fern"),
 'HORIZON':land_("snow","birch",FALL,"lighthouse","snowman","FERRY|FRIES|CUSTARD|CONEYS|MOTORS|KIELBASA",GREY,["#335ea8","#e6a21f","#c8322f"],"#3c3430","#37506b","fir",{freighter:1}),
 'IVY LEAGUE':land_("leaves","oak",FALL,"ivy","leafpile","RARE BOOKS|TAILOR|TEA ROOM|CHESS|PRINTS|TWEED",["#8c4438","#9a8f7c","#7a3f35"],["#01563f","#8c2a28","#1a2f55"],"#40231a","#3a2018","fern"),
 'MAAC':land_("leaves","oak",FALL,"bridge","pumpkins","PIZZA|FERRY|BAGELS|DINER|CIDER|GELATO",[...RED,"#8a8f9a"],["#c8322f","#2f7d4a","#335ea8"],"#33302f","#2f4a6b","fern",{tile:["#d9cbb0","#8c332a"]}),
 'MEAC':land_("green","oak",BLOOM,"monument","","HALF SMOKES|JAZZ|CRAB|BOOKS|SOUL FOOD|GO-GO",["#a8604a","#c9b48c","#7a6a8c"],["#e6a21f","#7b3f98","#c8322f"],"#4a2a22","#3a2a5a","fern"),
 'MVC':land_("wheat","oak",GREEN,"arch","corn","TOASTED RAVIOLI|CUSTARD|BLUES|POPCORN|HARDWARE|PORK STEAKS",RED,["#c8322f","#335ea8","#e6a21f"],"#6b4526","#3f4a6b","fern"),
 'NEC':land_("snow","oak",["#c8d4e0","#a9b8c8","#dfe8f0"],"skyline","snowman","CHOWDER|COFFEE|SLICES|HARDWARE|BAKERY|CLAMS",[...RED,"#747b88"],["#335ea8","#2f7d4a","#c8322f"],"#4a3428","#2f5a78","fir"),
 'OVC':land_("leaves","oak",FALL,"riverboat","hay","HONKY TONK|HOT CHICKEN|GUITARS|CATFISH|BOOTS|BANJOS",[...RED,"#8a6a4c"],["#e6a21f","#c8322f","#335ea8"],"#5a3018","#6b2a34","fern"),
 'PATRIOT':land_("green","oak",FALL,"parade","cannon","TAVERN|MAPS|CHOWDER|CLOCKS|PRINTERS|BAKERY",["#a8543f","#e2d6bf","#8c4a3c"],["#c8322f","#1a2f55","#e7edf4"],"#5a3a24","#2c3f66","fern",{walk:"#a88a7c"}),
 'SOCON':land_("leaves","fir",GREEN,"ridges","logs","CIDER|TROUT|BANJOS|MOONPIES|QUILTS|HONEY",TIMBER,["#c8322f","#2f7d4a","#e6a21f"],"#5c3d26","#6b4a30","fir"),
 'SOUTHLAND':land_("sand","palm",GREEN,"shrimpers","traps","CRAWFISH|BAIT|ZYDECO|SHRIMP|KOLACHES|SNOBALLS",["#8fb0a8","#e2c79a","#c97a5a"],["#e6a21f","#24808a","#c8322f"],"#6b5038","#2f5a58","palm"),
 'SUMMIT':land_("snow","pine",GREEN,"ice","snowman","HOTDISH|SKATES|COCOA|WALLEYE|MITTENS|LEFSE",TIMBER,["#335ea8","#c8322f","#e6a21f"],"#4f3a2a","#3a5068","fir"),
 'SWAC':land_("lush","moss",GREEN,"band","cornhole","SOUL FOOD|TURKEY LEGS|RECORDS|FISH FRY|BRASS|TEA CAKES",["#b9654a","#d9b48c","#8c4a3c"],["#e6a21f","#7b3f98","#2f7d4a","#c8322f"],"#4a2a17","#5a3420","fern"),
 'UAC':land_("desert","scrub",GREEN,"oilfield","agave","CAFE|BRISKET|BOOTS|QUESO|DIESEL|PIE",CLAY,["#335ea8","#c8322f","#e6a21f"],"#6b4526","#8a5a3a","cactus"),
 'WCC':land_("sand","palm",GREEN,"beach","surfsign","SURF|SMOOTHIE|COFFEE|TACOS|RECORDS|POKE",PASTEL,["#24cad2","#e6a21f","#e65c7a","#335ea8"],"#7d6750","#2f6f74","palm")};
const land=()=>LANDS[ROOM.name]||HOME;
/* The inside: the wall finish, bar, tables, seats, sofa, rug
   and the light behind the bottles. Drawn from what bars in each region really
   have: docs/research/2026-12-21-lounge-regional-interiors.md. */
const room_=(wall,bar,table,seat,sofa,rug,light)=>({wall,bar,table,seat,sofa,rug,light});
const INSIDE={
 '':room_("paint","wood","plank","stool","sofa","round","amber"),
 'SEC':room_("ship","wood","cloth","chair","settle","braid","amber"),
 'BIG TEN':room_("pine","wood","slab","chair","booth","hide","amber"),
 'BIG 12':room_("tin","tin","barrel","keg","settle","serape","amber"),
 'ACC':room_("ship","wood","plank","chair","sofa","braid","gold"),
 'PAC-12':room_("logs","log","slab","bench","settle","plaid","amber"),
 'BIG EAST':room_("brick","marble","round","stool","booth","round","rose"),
 'AMERICAN':room_("paint","brick","round","chair","sofa","dance","rose"),
 'MOUNTAIN WEST':room_("adobe","tile","mosaic","chair","settle","serape","amber"),
 'SUN BELT':room_("tin","wood","news","crate","settle","braid","teal"),
 'MAC':room_("brick","wood","plank","stool","booth","plaid","amber"),
 'CUSA':room_("pine","wood","barrel","chair","settle","plaid","gold"),
 'A-10':room_("tile","marble","round","chair","booth","round","gold"),
 'AMERICA EAST':room_("stone","wood","slab","chair","settle","braid","amber"),
 'ASUN':room_("ship","bamboo","round","rattan","rattan","round","teal"),
 'BIG SKY':room_("logs","log","barrel","keg","settle","hide","amber"),
 'BIG SOUTH':room_("ship","brick","cloth","chair","sofa","braid","gold"),
 'BIG WEST':room_("bamboo","bamboo","round","rattan","rattan","serape","rose"),
 'CAA':room_("ship","tin","plank","crate","settle","round","blue"),
 'HORIZON':room_("brick","chrome","plank","stool","booth","dance","blue"),
 'IVY LEAGUE':room_("panel","marble","slab","chair","sofa","round","gold"),
 'MAAC':room_("brick","tile","cloth","chair","booth","round","amber"),
 'MEAC':room_("paint","brick","round","chair","booth","dance","rose"),
 'MVC':room_("brick","wood","plank","bench","sofa","plaid","amber"),
 'NEC':room_("tile","marble","round","stool","booth","braid","blue"),
 'OVC':room_("pine","wood","barrel","keg","settle","dance","rose"),
 'PATRIOT':room_("panel","wood","slab","chair","settle","braid","gold"),
 'SOCON':room_("logs","log","plank","bench","settle","braid","amber"),
 'SOUTHLAND':room_("tin","tin","news","crate","settle","serape","teal"),
 'SUMMIT':room_("pine","log","slab","bench","booth","plaid","blue"),
 'SWAC':room_("paint","chrome","drum","stool","booth","dance","gold"),
 'UAC':room_("adobe","tin","barrel","keg","settle","hide","amber"),
 'WCC':room_("bamboo","tile","mosaic","rattan","rattan","round","teal")};
const inside=()=>INSIDE[ROOM.name]||INSIDE[''],extras=()=>EXTRAS[ROOM.name]||EXTRAS[''];
/* ---------- floor plans ----------
   Every room is laid out its own way. Four groups of six seats each, t1 to t4,
   so a seat keeps its id whatever it sits at: [kind, x, y]. Seats are
   [x, y, dir] from the table's corner. After the tables: the sofa and the game
   or keepsake in the games corner. Laid out the way real sports bars are:
   the door and the walkways from it to the bar and the games stay open, booths
   and sofas have a wall behind them, dining tables stand in rows facing the
   screens, small tables go by the bar, and the games keep to one corner.
   docs/research/2026-12-22-lounge-floor-plans.md */
const row=(xs,a,b)=>xs.flatMap(x=>[[x,a,1],[x,b,3]]),turn=s=>s.map(([x,y,d])=>[y,x,{1:0,3:2}[d]]);
const KIND={
 long:{w:2.4,d:1.1,s:row([.35,1.2,2.05],-.55,1.65)},tall:{w:1.1,d:2.4,s:turn(row([.35,1.2,2.05],-.55,1.65))},
 feast:{w:4.4,d:1.1,s:row([.75,2.2,3.65],-.55,1.65)},spine:{w:1.1,d:4.4,s:turn(row([.75,2.2,3.65],-.55,1.65))},
 card:{w:1.5,d:1.5,round:1,s:[[.35,-.5,1],[.35,2,3],[1.15,-.5,1],[1.15,2,3],[-.5,.75,0],[2,.75,2]]},
 booth:{w:2.5,d:.95,booth:1,s:row([.4,1.25,2.1],-.42,1.37)},stall:{w:.95,d:2.5,booth:1,s:turn(row([.4,1.25,2.1],-.42,1.37))},
 rail:{w:4.5,d:.5,s:[.4,1.14,1.88,2.62,3.36,4.1].map(x=>[x,-.45,1])},ledge:{w:.5,d:4.5,s:[.4,1.14,1.88,2.62,3.36,4.1].map(y=>[-.45,y,0])},
 duo:{w:.95,d:.95,s:[[.475,-.5,1],[.475,1.45,3],[-.5,.475,0]]},duo2:{w:.95,d:.95,s:[[.475,-.5,1],[.475,1.45,3],[1.45,.475,2]]}};
// The tables of a plan and the six seats of each group.
function setTables(groups){
  const pieces=[],seats={};groups.forEach(([kind,x,y,x2,y2],i)=>{const id='t'+(i+1);seats[id]=[];
    (kind==='duo'?[['duo',x,y],['duo2',x2,y2]]:[[kind,x,y]]).forEach(([k,px,py])=>{const K=KIND[k],t={id,kind:k,x:px,y:py,w:K.w,d:K.d,round:K.round,booth:K.booth};pieces.push(t);K.s.forEach(([sx,sy,dir])=>seats[id].push({x:px+sx,y:py+sy,dir,on:t}))})});
  return{pieces,seats}}
const FLOORS={
 '':['R',[['stall',1.3,0.3],['card',4.2,6.2],['card',8.6,6.2],['ledge',15.2,4.8]],[3.9,0.3,1],[5.2,10.7]],
 'SEC':['R',[['tall',4.1,5.4],['tall',7.7,5.4],['tall',11.2,5.4],['rail',6.8,11.2]],[3.9,0.3,1],[3.1,10.6]],
 'BIG TEN':['R',[['spine',3.7,4.6],['spine',7.1,4.6],['spine',10.5,4.6],['ledge',15.2,4.8]],[3.9,0.3,1],[4,10.8]],
 'BIG EAST':['R',[['stall',5.6,0.3],['card',5.4,5.9],['card',9.4,5.9],['booth',13.1,6.4]],[0.3,0.6,0],[4.8,10.6]],
 'AMERICAN':['R',[['duo',3.6,6.6,6.7,6.6],['duo',9.8,6.6,12.9,6.6],['stall',6.1,0.3],['rail',6.6,11.2]],[0.8,0.3,1],[3.7,10.4]],
 'CUSA':['R',[['long',4.8,1.2],['long',4,6.2],['long',8.4,6.2],['ledge',15.2,4.8]],[0.3,0.5,0],[4,10.6]],
 'BIG SKY':['R',[['stall',5.6,0.3],['card',2.9,6.1],['spine',7,4.6],['tall',10.8,5.6]],[0.3,0.5,0],[4.4,10.6]],
 'BIG SOUTH':['R',[['long',4.6,1.1],['tall',5.5,5.8],['tall',9,5.8],['booth',13.1,6.4]],[0.3,6.7,0],[6,10.6]],
 'HORIZON':['R',[['stall',5.6,0.3],['long',4.4,6.3],['long',9,6.3],['ledge',15.2,4.8]],[0.3,0.5,0],[5,10.6]],
 'IVY LEAGUE':['R',[['tall',2.6,6.8],['spine',10.4,4.6],['ledge',15.2,4.8],['rail',7,11.2]],[3.9,0.3,1],[4.2,10.5]],
 'MEAC':['R',[['stall',5.8,0.3],['duo',5.4,6.2,9.2,6.2],['booth',13.1,6.4],['rail',7,11.2]],[0.5,0.3,1],[3.4,10.6]],
 'NEC':['R',[['card',4.4,6],['card',8.7,6],['ledge',15.2,4.8],['rail',7,11.2]],[3.9,0.3,1],[3.9,10.5]],
 'PATRIOT':['R',[['stall',4.4,0.3],['feast',5.4,6.3],['booth',13.1,6.4],['rail',6.4,11.2]],[0.3,6.1,0],[3.2,10.9]],
 'SOUTHLAND':['R',[['stall',1.3,0.3],['feast',2.6,6.2],['feast',7,6.2],['rail',7.4,11.2]],[3.9,0.3,1],[3.4,10.6]],
 'UAC':['R',[['card',4.6,1.2],['tall',5.4,5.6],['card',9.2,6.05],['ledge',15.2,4.8]],[0.3,6.7,0],[6,10.6]],
 'WCC':['R',[['stall',2,0.3],['stall',5.6,0.3],['duo',5.8,6.3,10,6.3],['rail',6.6,11.2]],[0.3,5.9,0],[3.2,10.7]],
 'BIG 12':['R',[['card',2.7,7],['card',10,6],['booth',13.1,6.4],['rail',6.9,11.2]],[3.9,0.3,1],[4.3,10.7]],
 'MAC':['L',[['booth',13.1,5],['booth',13.1,7.55],['feast',5.9,6.2],['rail',5.9,11.2]],[8.6,0.3,1],[2.6,10.4]],
 'ACC':['L',[['feast',4.6,6.2],['tall',11.2,5.6],['stall',13.9,0.3],['rail',7,11.2]],[8.6,0.3,1],[4.2,10.6]],
 'PAC-12':['L',[['stall',9.2,0.3],['spine',5.3,4.6],['spine',9.6,4.6],['ledge',15.2,4.8]],[12,0.3,1],[4.4,10.7]],
 'MOUNTAIN WEST':['L',[['card',1.7,7.1],['long',5.9,6],['long',9.6,6],['booth',13.1,7.1]],[8.8,0.3,1],[4.3,10.6]],
 'SUN BELT':['L',[['feast',2.4,6.4],['feast',6.8,6.4],['booth',13.1,6.9],['rail',7.4,11.2]],[8.8,0.3,1],[3.9,10.6]],
 'A-10':['L',[['stall',9.2,0.3],['stall',13.4,0.3],['card',10.2,6],['booth',13.1,6.9]],[0.3,5.8,0],[4.2,10.6]],
 'AMERICA EAST':['L',[['long',9.4,1.1],['feast',5.6,6.1],['booth',13.1,6.9],['rail',7,11.2]],[0.3,5.9,0],[3.7,10.7]],
 'ASUN':['L',[['card',3.2,6.2],['card',10.6,6],['stall',13.9,0.3],['rail',6.6,11.2]],[8.6,0.3,1],[3.2,10.5]],
 'BIG WEST':['L',[['stall',9.2,0.3],['spine',5.2,4.6],['card',9.6,6],['rail',7.4,11.2]],[12.2,0.3,1],[3.7,10.6]],
 'CAA':['L',[['stall',14,0.3],['spine',4.5,4.6],['spine',8.9,4.6],['booth',13.1,6.9]],[8.7,0.3,1],[4.3,10.6]],
 'MAAC':['L',[['stall',9.2,0.3],['stall',13.4,0.3],['tall',10,5.6],['ledge',15.2,4.8]],[0.3,6,0],[4.5,10.8]],
 'MVC':['L',[['long',8.9,1.1],['long',13.1,1.1],['tall',10.2,5.6],['booth',13.1,6.9]],[0.3,6.1,0],[4.2,10.9]],
 'OVC':['R',[['tall',2.4,6.8],['tall',9.9,5.6],['ledge',15.2,4.8],['rail',7.1,11.2]],[3.9,0.3,1],[4.4,10.6]],
 'SOCON':['L',[['long',8.6,1.2],['spine',4.4,4.6],['long',8,6.2],['long',11.7,6.2]],[12.4,0.3,1],[5,10.6]],
 'SUMMIT':['L',[['long',8.7,1.2],['long',12.7,1.2],['feast',5.9,6.2],['rail',6.6,11.2]],[0.3,5.9,0],[3.2,10.7]],
 'SWAC':['L',[['card',9.4,1.2],['card',5,5.7],['card',9.7,6.6],['ledge',15.2,4.8]],[12.4,0.3,1],[4.9,10.5]]
};
// Beside the flags, the screens and the leaders board, a room only has what suits
// it: one big thing that no other room has, then a keepsake, a piece for the
// left wall ('' for none) and where along that wall the restroom door is.
const EXTRAS={
 '':['games','foos','',4.5],'SEC':['porch','cowbell','',4.5,.25],'BIG TEN':['tractor','axe','helmets',2.1],'BIG 12':['bull','boots','jerseys',2.1,5.8,6.2],'ACC':['hoop','rockers','',4.5],
 'PAC-12':['climb','canoe','',4.5],'BIG EAST':['cabs','arcade','',4.5],'AMERICAN':['stage','piano','barrels',2.1],'MOUNTAIN WEST':['mine','cannon','',4.5,1.3,13.7],'SUN BELT':['airboat','sousa','',4.5,0.4,13.7],
 'MAC':['lanes','balls','',4],'CUSA':['shoes','haybale','',4.5],'A-10':['ring','nets','',4,5.6,6.4],'AMERICA EAST':['sleigh','bell','',4,0.4,13.7],'ASUN':['tank','kayak','',4.5,5.2,7.6],
 'BIG SKY':['gondola','skis','',4.5,5.4,14],'BIG SOUTH':['race','tires','',4.5,.25],'BIG WEST':['pipe','cruiser','',4.5],'CAA':['deck','lighthouse','',4.5],'HORIZON':['pinball','hockey','',4.5],
 'IVY LEAGUE':['chess','oars','books',2.1,5.7,6.2],'MAAC':['billiards','scorer','',4,5.6,5.6],'MEAC':['dj','drums','',4.5],'MVC':['trains','luggage','',4,5.3,6.2],'NEC':['skee','papers','books',2.1],
 'OVC':['records','guitars','barrels',2.1,5.7,6.4],'PATRIOT':['shuffle','snare','',4.5,.25],'SOCON':['falls','banjo','',4.5],'SOUTHLAND':['parade','lockers','',4.5,4.9,13.8],'SUMMIT':['zam','stones','',4,4.9,13.8],
 'SWAC':['risers','bassdrum','',4.5],'UAC':['pumps','wagon','',4.5,.25],'WCC':['van','boards','',4,4.9,13.8]};
const SIZE={porch:[1.9,3.8],tractor:[1.9,3.4],bull:[2,2.4],climb:[1.6,3.8],stage:[1.9,3.8],mine:[1.95,3.7],airboat:[1.8,3.7],lanes:[1.95,4.5],shoes:[1.9,3.8],ring:[2,2.7],sleigh:[1.9,3.4],tank:[.9,3.8],gondola:[1.5,2.4],race:[1.9,3.9],pipe:[1.9,3.9],
 deck:[1.9,3.8],pinball:[1.4,3.7],chess:[1.95,2.6],billiards:[1.35,2.6],dj:[1.6,3.6],trains:[1.9,3.6],skee:[1.9,3.7],records:[1.4,2.6],shuffle:[1.35,3.8],falls:[1.9,3.8],parade:[1.8,3.9],zam:[1.85,3.7],risers:[1.95,3.8],pumps:[1.75,3.7],van:[1.8,3.9]};
// Where those things stand: [name, x, y, w, d] for each.
function setExtras([big,,side,door,at,ax=.15]){const o=[],S=SIZE[big];if(S)o.push([big,ax,at??(door>8?9.5-S[1]:11.05-S[1]),...S]);if(big==='games')o.push(['juke',.15,6.9,.8,1.2]);if(big==='games'||big==='cabs')o.push(['cab',.15,8.4,.8,.86]);if(/games|cabs|hoop/.test(big))o.push(['hoop',.1,9.5,2,1.5]);if(side)o.push(['side',.12,4.35,.6,1.95]);return o}
/* ---------- end of floor plans ---------- */
const LIGHT={amber:["#ffcf87","#a8622a","255,176,92"],gold:["#ffe6a0","#b98a2a","255,205,120"],rose:["#ffb0b8","#8c2a4a","255,140,130"],teal:["#a8f0e4","#24747c","190,225,170"],blue:["#b8dcff","#2f5a94","200,200,190"]};
// small builders shared by the scenery and the furniture
const lit=(i,j)=>(i*7+j*13)%5<3?"#ffd27a":nt("#2a3550",.1);
const ob=(g,x,y,w,d,z,h,c)=>box(g,x,y,w,d,z,h,mix(c,.16),c,mix(c,-.26));
const rod=(g,a,b,w,c)=>{const p=iso(...a),q=iso(...b);limb(g,p[0],p[1],q[0],q[1],w,c)};
const disc=(g,x,y,z,r,c,k=1)=>{const p=iso(x,y,z);g.fillStyle=c;g.beginPath();g.ellipse(p[0],p[1],r,r*k,0,0,7);g.fill()};
const barrel=(g,x,y,z,c="#8a5a34")=>{const[a,b]=iso(x,y,z);if(!z){g.fillStyle="#0005";g.beginPath();g.ellipse(a+2,b+1.5,12,5.6,0,0,7);g.fill()}
 // Staves from the lit side round to the dark one, then hoops that follow the curve.
 const R=t=>8+2.4*Math.sin(t*Math.PI),N=7;for(let i=0;i<N;i++){const p=-Math.cos(i/N*Math.PI),q=-Math.cos((i+1)/N*Math.PI),o=[];for(let k=0;k<=6;k++)o.push([a+p*R(k/6),b-22*k/6+Math.sqrt(1-p*p)*4]);for(let k=6;k>=0;k--)o.push([a+q*R(k/6),b-22*k/6+Math.sqrt(1-q*q)*4]);poly(g,o,mix(c,[.06,.24,.12,.02,-.14,-.3,-.44][i]))}
 [.14,.34,.76].forEach(t=>{const r=R(t)-.4;[["#23272e",2,0],["#8a93a3",.8,-.6]].forEach(([k,w,u])=>{g.strokeStyle=k;g.lineWidth=w;g.beginPath();g.ellipse(a,b-22*t+u,r,4,0,u?Math.PI*.45:0,u?Math.PI*.92:Math.PI);g.stroke()})});
 g.fillStyle=mix(c,-.35);g.beginPath();g.ellipse(a,b-22,8.2,4.1,0,0,7);g.fill();g.fillStyle=mix(c,.22);g.beginPath();g.ellipse(a,b-22,7,3.3,0,0,7);g.fill()};
// a building with lit windows on both faces, and a gabled one with its ridge running back to front
const block=(g,x,y,w,d,h,c,step=20,top)=>{const X=x+w,Y=y+d;box(g,x,y,w,d,GZ,h,nt(top||"#5b5f6b"),c,mix(c,-.24));for(let v=10,j=0;v<h-14;v+=step,j++){for(let i=0,n=Math.floor(d/.62);i<n;i++){const a=y+.18+i*(d-.2)/n;poly(g,[iso(X,a+.32,GZ+v+9),iso(X,a,GZ+v+9),iso(X,a,GZ+v),iso(X,a+.32,GZ+v)],lit(i,j+w))}for(let i=0,n=Math.floor(w/.62);i<n;i++){const a=x+.18+i*(w-.2)/n;poly(g,[iso(a,Y,GZ+v+9),iso(a+.32,Y,GZ+v+9),iso(a+.32,Y,GZ+v),iso(a,Y,GZ+v)],lit(i+3,j))}}};
const gable=(g,x,y,w,d,h,rise,c,roof,z0=GZ)=>{const X=x+w,Y=y+d,m=x+w/2,z=z0+h;box(g,x,y,w,d,z0,h,c,c,mix(c,-.22));poly(g,[iso(x,Y,z),iso(X,Y,z),iso(m,Y,z+rise)],mix(c,.08));poly(g,[iso(X+.2,y-.12,z-3),iso(X+.2,Y+.2,z-3),iso(m,Y+.2,z+rise+2),iso(m,y-.12,z+rise+2)],roof)};
const peak=(g,x,y,h,w,c,snow)=>{const[a,b]=iso(x,y,GZ);poly(g,[[a-w,b],[a,b-h],[a+w*.2,b+10]],c);poly(g,[[a,b-h],[a+w,b],[a+w*.2,b+10]],mix(c,-.26));if(snow){const t=h*.36,e=w*.36;poly(g,[[a-e,b-h+t],[a,b-h],[a+e*.2,b-h+t*1.05],[a-e*.15,b-h+t*.72],[a-e*.45,b-h+t*1.15]],"#eef4fa");poly(g,[[a,b-h],[a+e,b-h+t],[a+e*.6,b-h+t*.85],[a+e*.2,b-h+t*1.05]],"#b9c9dc")}};
const water=(slab,x,c="#2f8fb0")=>{slab(-40,-1.6,x,RD,nt(c,.3));slab(-40,-1.6,x-3.2,RD,nt(mix(c,-.24),.34));slab(x-.4,-1.6,x,RD,nt("#e4f1f6",.12));for(let i=0;i<34;i++){const a=x-1.2-((i*5.3)%13),y=-1+((i*3.7)%12.4);slab(a,y,a+.14,y+.9+(i%3)*.4,nt("#d8f0f8",.25))}};
// A boat's hull: a square stern, a pointed bow at +y, a rail and a sunken deck.
const hull=(g,x,y,w,d,h,c)=>{const R=(k,z)=>[[0,0],[1,0],[1,.66],[.86,.86],[.5,1],[.14,.86],[0,.66]].map(([a,b])=>iso(x+w/2+(a-.5)*w*k,y+d/2+(b-.5)*d*k,GZ+z)),T=R(1,h),B=R(.8,0),cx=T.reduce((a,p)=>a+p[0],0)/7;
 g.fillStyle="#0003";g.beginPath();B.forEach((p,i)=>g[i?"lineTo":"moveTo"](p[0]+2,p[1]+3));g.fill();
 const f=[[1,2,-.3],[2,3,-.2],[3,4,-.08],[4,5,.06],[5,6,.12]].filter(([a,b])=>(T[b][0]-T[a][0])<0);f.forEach(([a,b,m])=>{poly(g,[T[a],T[b],B[b],B[a]],mix(c,m));poly(g,[T[a],T[b],[T[b][0],T[b][1]+2.4],[T[a][0],T[a][1]+2.4]],nt("#f4f1e6",.15))});
 poly(g,T,nt("#8a6238",.2));poly(g,R(.84,h),nt("#5a3a24",.2));poly(g,R(.84,h-2.4).map((p,i)=>[p[0],Math.max(p[1],R(.84,h)[i][1])]),nt("#c9a27a",.2))};
// A leafy crown: clumps from the dark back to the lit front, with leaf flecks.
const crown=(g,x,y,k,c)=>{[[10,3,9.5,-.36],[-10,4,9.5,-.24],[0,6,10,-.3],[13,-5,8.5,-.24],[-13,-5,9,-.06],[4,-6,12,-.12],[-5,-9,11.5,.02],[5,-15,8.5,.02],[-6,-16,8,.14]].forEach(([i,j,r,m],n)=>{const X=x+i*k,Y=y+j*k,q=mix(c,m);g.fillStyle=q;g.beginPath();for(let a=0;a<9;a++){const t=a*.698+n,R=r*k*.82;g.moveTo(X+Math.cos(t)*R+r*k*.26,Y+Math.sin(t)*R);g.arc(X+Math.cos(t)*R,Y+Math.sin(t)*R,r*k*.26,0,7)}g.arc(X,Y,r*k*.9,0,7);g.fill();g.fillStyle=mix(c,m+.17);for(let a=0;a<5;a++){const t=2.6+a*.5+n*.3,R=r*k*(.35+(a%2)*.35);g.fillRect(X+Math.cos(t)*R,Y+Math.sin(t)*R,2.4*k,1.6*k)}})};
const TREES={
 fir(g,a,b){const c=nt("#2f6b4c",.22);g.fillStyle="#0004";g.beginPath();g.ellipse(a+3,b+1,16,7,0,0,7);g.fill();g.fillStyle=nt("#5a3a24");g.fillRect(a-2.5,b-9,5,10);[[17,-8,23],[14,-21,21],[10,-34,20]].forEach(([w,y,h],i)=>cone(g,a,b+y,w,h,mix(c,i*.08-.04)))},
 birch(g,a,b,c){g.fillStyle="#0003";g.beginPath();g.ellipse(a+3,b+1,13,6,0,0,7);g.fill();[[-5,-34],[5,-40]].forEach(([i,h])=>{g.fillStyle=nt("#e9e6de",.15);g.fillRect(a+i-1.8,b+h,3.6,-h);g.fillStyle=nt("#3a3a40");[6,14,22].forEach(k=>g.fillRect(a+i-1.8,b-k-(i>0?3:0),2.2,1.4))});[[-7,-32,10,-.2],[6,-36,11,-.1],[-2,-42,10,.08],[7,-47,7,.2],[-6,-45,4,.34]].forEach(([i,j,r,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.arc(a+i,b+j,r,0,7);g.fill()})},
 scrub(g,a,b){const c=nt("#7d8f4a",.22),t=nt("#5a4028");g.fillStyle="#0003";g.beginPath();g.ellipse(a+3,b+1,19,8,0,0,7);g.fill();limb(g,a,b,a-6,b-15,3,t);limb(g,a,b,a+7,b-17,3,t);[[-10,-18,10,-.25],[9,-20,11,-.2],[-1,-25,11,-.02],[-8,-25,6,.16],[8,-28,6,.2]].forEach(([i,j,r,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.ellipse(a+i,b+j,r*1.25,r*.8,0,0,7);g.fill()})},
 cactus(g,a,b){const c=nt("#4f8a55",.18),d=mix(c,-.25),l=mix(c,.2);g.fillStyle="#0003";g.beginPath();g.ellipse(a+3,b+1,12,5,0,0,7);g.fill();const arm=(x,y,h)=>{limb(g,a,b+y,a+x,b+y,6,d);limb(g,a+x,b+y,a+x,b+y-h,6,c);limb(g,a+x-1.5,b+y-1,a+x-1.5,b+y-h,1.4,l)};arm(-12,-19,12);arm(11,-14,16);limb(g,a,b-2,a,b-42,9,c);limb(g,a+2.6,b-2,a+2.6,b-41,3,d);limb(g,a-2,b-3,a-2,b-42,1.8,l)},
 oak(g,a,b,c){g.fillStyle="#0004";g.beginPath();g.ellipse(a+3,b+1,17,8,0,0,7);g.fill();column(g,a,b,16,6,nt("#6b4226"));limb(g,a,b-12,a-8,b-20,3,nt("#5a3620"));limb(g,a,b-12,a+8,b-20,3,nt("#4a2c1a"));crown(g,a,b-28,1,c)},
 moss(g,a,b){const c=nt("#3f7a45",.22);g.fillStyle="#0004";g.beginPath();g.ellipse(a+3,b+1,27,11,0,0,7);g.fill();const t=nt("#5a3a24");limb(g,a,b,a-1,b-20,8,t);limb(g,a-1,b-16,a-17,b-29,4,t);limb(g,a,b-16,a+17,b-30,4,t);
  [[-16,-31,13,-.3],[16,-32,13,-.3],[0,-35,18,-.18],[-13,-37,11,.05],[12,-39,11,.05],[-2,-44,12,.18],[-7,-47,5,.34]].forEach(([i,j,r,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.arc(a+i,b+j,r,0,7);g.fill()});
  g.fillStyle=nt("#a9b99a",.15);[[-24,-24,12],[-17,-20,15],[-9,-21,11],[8,-20,14],[17,-22,11],[24,-26,13]].forEach(([i,j,h])=>{g.fillRect(a+i,b+j,2.6,h);g.fillRect(a+i+2.6,b+j,1.8,h*.6)})},
 pine(g,a,b){const c=nt("#2f6b4c",.22);g.fillStyle="#0003";g.beginPath();g.ellipse(a+3,b+1,16,7,0,0,7);g.fill();g.fillStyle=nt("#5a3a24");g.fillRect(a-2.5,b-9,5,10);
  [[17,-8,21],[14,-20,19],[10,-32,18]].forEach(([w,y,h],i)=>{cone(g,a,b+y,w,h,mix(c,i*.06-.04));poly(g,[[a-w,b+y],[a-w*.35,b+y-h*.62],[a-w*.15,b+y-h*.35],[a-w*.5,b+y-1]],"#eaf2fa");poly(g,[[a-3.4,b+y-h*.72],[a+3.4,b+y-h*.72],[a,b+y-h]],"#f6fafe")})},
 palm(g,a,b,c,x,y){const lean=((x*7+y*3)%2>1?1:-1)*7,t=nt("#9a7048",.2);g.fillStyle="#0003";g.beginPath();g.ellipse(a+3,b+1,13,6,0,0,7);g.fill();let px=a,py=b;for(let i=1;i<=6;i++){const nx=a+lean*(i/6)**2,ny=b-i*9;limb(g,px,py,nx,ny,5-i*.35,i%2?t:mix(t,-.16));px=nx;py=ny}
  [[-25,2],[-21,-11],[-9,-18],[9,-18],[21,-11],[25,2],[-14,11],[14,11]].forEach(([i,j],n)=>{frond(g,px,py,i,j+5,6,nt(n%2?"#3f9a5c":"#2f8050",.2))});g.fillStyle=nt("#7a4e2d");g.beginPath();g.arc(px-2,py+3,2.6,0,7);g.arc(px+3,py+3,2.6,0,7);g.fill()}};
const walker=(g,x,y,c,hat)=>{const[a,b]=iso(x,y,GZ);g.fillStyle="#0004";g.fillRect(a-5,b-1.5,11,3);g.fillStyle="#26314a";g.fillRect(a-3,b-6,6,6);g.fillStyle=c;g.fillRect(a-4,b-15,8,9);g.fillStyle=["#f3c9a5","#7a4a2c","#a86f45"][(x*3+y*5+90|0)%3];g.fillRect(a-3.4,b-22,6.8,7);g.fillStyle=hat||"#3a2a24";g.fillRect(a-3.8,b-24,7.6,3.4);if(hat)g.fillRect(a-1.4,b-29,2.8,5)};
const beast=(g,x,y,c,h)=>{[[.05,.1],[.35,.1],[.05,1.2],[.35,1.2]].forEach(([i,j])=>ob(g,x+i,y+j,.14,.14,GZ,h,mix(c,-.3)));ob(g,x,y,.55,1.45,GZ+h,12,c)};
const steer=(g,x,y,c)=>{beast(g,x,y,c,8);ob(g,x+.08,y+1.4,.4,.45,GZ+13,9,c);const p=iso(x+.28,y+1.6,GZ+23);limb(g,p[0],p[1],p[0]-13,p[1]-4,2.2,"#f4efe0");limb(g,p[0],p[1],p[0]+13,p[1]-4,2.2,"#f4efe0")};
const horse=(g,x,y,c)=>{beast(g,x,y,c,13);ob(g,x+.12,y+1.3,.3,.35,GZ+22,13,c);ob(g,x+.1,y+1.5,.34,.6,GZ+31,7,c);rod(g,[x+.27,y+1.25,GZ+27],[x+.27,y+1.35,GZ+39],3,mix(c,-.5));rod(g,[x+.27,y,GZ+24],[x+.27,y-.2,GZ+10],3,mix(c,-.5))};
const fruit=(g,x,y,k)=>{const[a,b]=iso(x,y,GZ),c=nt("#3f8a4c",.2);g.fillStyle="#0003";g.beginPath();g.ellipse(a+2,b+1,13,6,0,0,7);g.fill();g.fillStyle=nt("#6b4226");g.fillRect(a-2,b-10,4,11);crown(g,a,b-18,.72,c);[[-7,-20],[3,-26],[7,-17],[-2,-13],[-4,-28]].forEach(([i,j])=>orb3(g,a+i,b+j,2.2,nt(k,.05)))};
const gothic=(g,add,stone,slate,ivy)=>{const c=nt(stone,.22),r=nt(slate,.2),T=nt("#e2d8c2",.14);
 add(-7,3,()=>{const x=-10.4,y=-1,w=3,d=5.4,h=44,X=x+w;gable(g,x,y,w,d,h,36,c,r);for(let i=0;i<5;i++){const a=y+.35+i*1.02;poly(g,[iso(X,a+.55,GZ+28),iso(X,a+.27,GZ+37),iso(X,a,GZ+28),iso(X,a,GZ+9),iso(X,a+.55,GZ+9)],"#ffd27a");ob(g,X,a+.68,.18,.16,GZ,40,T);if(ivy)[[0,0,9],[.2,9,8],[.05,19,6],[.4,4,8]].forEach(([k,z,q],n)=>(i+n)%2&&disc(g,X+.05,a+.6+k*.6,GZ+z+6,q,nt(n%2?"#3f7a45":"#4f8f4a",.2),.9))}});
 add(-6,8,()=>{const x=-8.4,y=5.4,w=2,h=98;block(g,x,y,w,w,h,c,26);const X=x+w,Y=y+w;[[x-.1,Y-.25],[X-.25,Y-.25],[X-.25,y-.1],[x-.1,y-.1]].forEach(([i,j])=>{ob(g,i,j,.38,.38,GZ,h+10,c);const p=iso(i+.19,j+.19,GZ+h+10);poly(g,[[p[0]-6.5,p[1]+2],[p[0]+6.5,p[1]+2],[p[0],p[1]-17]],T)});if(ivy)for(let i=0;i<13;i++)disc(g,X+.02,y+.35+(i*.37)%1.3,GZ+4+i*4.4,8.5-i*.42,nt(i%2?"#3f7a45":"#4f8f4a",.2),.9);const p=iso(x+1,Y,GZ+72);glow(g,p[0],p[1],50,"255,225,150",.3)})};
const domed=(g,add,stone,cap)=>add(-7,4,()=>{const x=-11,y=-.6,c=nt(stone,.12),d=6,X=x+2.6,m=y+d/2;ob(g,x,y,2.6,d,GZ,32,c);for(let i=0;i<8;i++){const a=y+.25+i*.72;poly(g,[iso(X,a+.36,GZ+25),iso(X,a,GZ+25),iso(X,a,GZ+8),iso(X,a+.36,GZ+8)],"#ffd27a")}ob(g,X,m-1.2,.8,2.4,GZ,3,c);for(let i=0;i<5;i++)ob(g,X+.55,m-1.15+i*.52,.18,.18,GZ+3,26,mix(c,.1));poly(g,[iso(X+.8,m+1.3,GZ+29),iso(X+.8,m-1.3,GZ+29),iso(X+.8,m,GZ+43)],mix(c,.06));
 const[a,b]=iso(x+1.3,m,GZ+32);g.fillStyle=mix(c,-.08);g.fillRect(a-22,b-24,44,24);g.beginPath();g.ellipse(a,b,22,8,0,0,7);g.fill();for(let i=0;i<6;i++){g.fillStyle="#ffd27a";g.fillRect(a-18+i*7,b-18,3,12)}const q=nt(cap,.1);g.fillStyle=q;g.beginPath();g.ellipse(a,b-24,24,28,0,Math.PI,7);g.fill();g.fillStyle=mix(q,-.2);g.beginPath();g.ellipse(a,b-24,24,28,0,-Math.PI/2.6,0);g.lineTo(a,b-24);g.fill();g.fillStyle=mix(c,.1);g.fillRect(a-4,b-62,8,12);limb(g,a,b-62,a,b-74,2,cap);glow(g,a,b-30,70,"255,225,170",.28)});
/* small things on the lawns in front */
const YARDS={
 cornhole(g,x,y,i){const c=nt(["#c8322f","#335ea8","#e6a21f"][i%3],.12);poly(g,[iso(x,y,GZ+10),iso(x+1,y,GZ+10),iso(x+1,y+2,GZ+2),iso(x,y+2,GZ+2)],c);poly(g,[iso(x,y+2,GZ+2),iso(x+1,y+2,GZ+2),iso(x+1,y+2,GZ),iso(x,y+2,GZ)],mix(c,-.4));disc(g,x+.5,y+.5,GZ+8,5,"#14202c",.6)},
 snowman(g,x,y){const[a,b]=iso(x,y,GZ);[[0,-9,12],[0,-25,9],[0,-38,7]].forEach(([i,j,r])=>{g.fillStyle="#eef4fa";g.beginPath();g.arc(a+i,b+j,r,0,7);g.fill();g.fillStyle="#b9c9dc";g.beginPath();g.arc(a+i+r*.4,b+j+1,r*.62,-1,1.6);g.fill()});g.fillStyle="#1d2027";g.fillRect(a-7,b-46,14,3);g.fillRect(a-4.6,b-55,9.2,9);g.fillRect(a-3.6,b-40,2.2,2.2);g.fillRect(a+1.4,b-40,2.2,2.2);g.fillStyle="#f08a2a";g.fillRect(a-1,b-37,6,2.4);g.fillStyle="#c8322f";g.fillRect(a-8,b-33,16,3.6)},
 hay(g,x,y){[[0,0,0],[1.1,0,0],[.5,0,12]].forEach(([i,j,z])=>{ob(g,x+i,y+j,1,.8,GZ+z,12,nt("#d8b35a",.16));[4,8].forEach(k=>rod(g,[x+i,y+j+.8,GZ+z+k],[x+i+1,y+j+.8,GZ+z+k],1,nt("#94743a")))})},
 agave(g,x,y){const[a,b]=iso(x,y,GZ),c=nt("#7fa08a",.2);for(let i=0;i<9;i++){const t=-Math.PI*(i+.5)/9;poly(g,[[a-3,b],[a+3,b],[a+Math.cos(t)*21,b+Math.sin(t)*17]],i%2?c:mix(c,-.22))}disc(g,x+1.4,y+.4,GZ+3,9,nt("#a87858"),.6)},
 logs(g,x,y){[[0,0],[.5,0],[1,0],[.25,9],[.75,9],[.5,18]].forEach(([i,z])=>{ob(g,x+i,y,.46,1.6,GZ+z,8,nt("#7a5033"));disc(g,x+i+.23,y+1.6,GZ+z+4,4.4,nt("#d8b080"),.95)})},
 traps(g,x,y,i){[[0,0,0],[.9,.1,0],[.4,0,11]].forEach(([u,v,z])=>{ob(g,x+u,y+v,.8,.8,GZ+z,10,nt("#a8865e"));[.27,.54].forEach(k=>rod(g,[x+u+k,y+v+.8,GZ+z],[x+u+k,y+v+.8,GZ+z+10],1.3,nt("#5a4028")))});const p=iso(x+1.9,y+.8,GZ);g.fillStyle=nt(i%2?"#c8322f":"#e6a21f",.08);g.beginPath();g.ellipse(p[0],p[1]-6,5,8,0,0,7);g.fill();g.fillStyle="#f4f6ee";g.fillRect(p[0]-5,p[1]-8,10,3)},
 pumpkins(g,x,y){[[0,0,9],[.8,.3,7],[.2,.9,6]].forEach(([i,j,r])=>{const[a,b]=iso(x+i,y+j,GZ);g.fillStyle=nt("#e6782a",.1);g.beginPath();g.ellipse(a,b-r*.7,r,r*.8,0,0,7);g.fill();g.fillStyle=nt("#b85a1c",.1);g.fillRect(a-1,b-r*1.4,1.6,r*1.3);g.fillRect(a+r*.45,b-r*1.2,1.4,r);g.fillStyle=nt("#4f7a3f");g.fillRect(a-1.4,b-r*1.9,3,4)})},
 crates(g,x,y){[[0,0],[1,.1]].forEach(([i,j])=>{ob(g,x+i,y+j,.85,.85,GZ,10,nt("#b98a5a",.18));[[.2,.2],[.55,.25],[.3,.55],[.62,.6]].forEach(([u,v])=>disc(g,x+i+u,y+j+v,GZ+12,4.2,nt("#f08a2a",.05)))})},
 hydrant(g,x,y){const[a,b]=iso(x,y,GZ),c=nt("#d9402f",.08);g.fillStyle="#0004";g.fillRect(a-7,b-2,15,4);g.fillStyle=c;g.fillRect(a-5,b-18,10,18);g.fillRect(a-8,b-13,16,5);g.fillRect(a-3.4,b-23,6.8,6);g.fillStyle=mix(c,-.3);g.fillRect(a+2,b-18,3,18);g.fillStyle="#f4f6ee";g.fillRect(a-5,b-19,10,2)},
 surfsign(g,x,y,i){const[a,b]=iso(x,y,GZ);limb(g,a,b,a,b-34,3,nt("#8a6538"));[["#24cad2",-34,1],["#e65c7a",-24,-1]].forEach(([c,j,s])=>poly(g,[[a-13*s,b+j],[a+11*s,b+j],[a+17*s,b+j+4],[a+11*s,b+j+8],[a-13*s,b+j+8]],nt(c,.08)))},
 corn(g,x,y){for(let i=0;i<3;i++)for(let j=0;j<3;j++){const[a,b]=iso(x+i*.55,y+j*.6,GZ),c=nt("#6f9a3f",.2);limb(g,a,b,a,b-28,2.4,c);[[-8,-14],[8,-18],[-7,-24]].forEach(([u,v])=>limb(g,a,b+v+6,a+u,b+v,2.2,mix(c,.1)));g.fillStyle=nt("#e6c14a",.05);g.fillRect(a+1.4,b-21,3.4,7)}},
 leafpile(g,x,y){for(let i=0;i<22;i++){const[a,b]=iso(x+(i*.37)%1.5,y+(i*.53)%1.2,GZ+(i%4)*2.6);g.fillStyle=nt(FALL[i%3],.12);g.fillRect(a-3,b-3,6,4)}rod(g,[x+1.8,y,GZ],[x+1.6,y+.4,GZ+36],2.2,nt("#a07850"))},
 cannon(g,x,y){rod(g,[x+.2,y+.4,GZ+9],[x+.2,y+1.9,GZ+17],7,"#2a2e37");rod(g,[x+.2,y+.4,GZ+9],[x+.2,y-.6,GZ],4,nt("#6b4226"));[x-.25,x+.65].forEach(i=>{const[a,b]=iso(i,y+.7,GZ+9);g.strokeStyle=nt("#8a5a34",.1);g.lineWidth=2.6;g.beginPath();g.ellipse(a,b,8,10,0,0,7);g.stroke();for(let k=0;k<4;k++){const t=k*Math.PI/4;limb(g,a-Math.cos(t)*7,b-Math.sin(t)*9,a+Math.cos(t)*7,b+Math.sin(t)*9,1.4,nt("#8a5a34",.1))}})}};
/* a landmark stands where the campus hall and clock tower are at home */
const MARKS={
 skyline(g,add){[[-12,1.5,1.7,1.7,92,"#5f6b86"],[-9.6,.6,1.9,1.6,70,"#8c5a4c"],[-10.4,3.6,1.8,1.8,128,"#4f5f80"],[-7.6,2.6,1.7,1.7,84,"#a06a52"],[-8.6,5.8,1.9,1.9,160,"#6a7690"],[-11.2,7,2,2,138,"#7a5a56"],[-6,5.4,1.7,1.7,104,"#8a5044"],[-6.4,8.4,1.9,2,136,"#566788"],[-9.2,9.8,2,1.8,110,"#9a6a50"]].forEach(([x,y,w,d,h,c],i)=>add(x+w-1,y+d-1,()=>{block(g,x,y,w,d,h,nt(c,.36),17);if(i===4){ob(g,x+.45,y+.45,1,1,GZ+h,20,nt(c,.3));const p=iso(x+.95,y+.95,GZ+h+20);limb(g,p[0],p[1],p[0],p[1]-26,2.4,"#c9ced6");g.fillStyle="#ff5a4d";g.fillRect(p[0]-1.6,p[1]-29,3.2,3.2)}if(i%3===2){// a rooftop water tank
   ob(g,x+.5,y+.5,.7,.7,GZ+h+5,12,nt("#7a4e2d"));const p=iso(x+.85,y+.85,GZ+h+17);poly(g,[[p[0]-15,p[1]],[p[0]+15,p[1]],[p[0],p[1]-10]],nt("#5c3a20"))}}))},
 rowhouses(g,add){["#9c4a3c","#d6c7a8","#7d5a68","#b0604a","#7f95a0","#a8543f","#c9a86a"].forEach((c,i)=>{const y=-1.2+i*1.75,x=-7.6,w=2.6,d=1.72,h=66+(i*11)%16,k=nt(c,.24),X=x+w;add(x+w-1,y+d-.6,()=>{box(g,x,y,w,d,GZ,h,nt("#4a4f5c"),k,mix(k,-.16));const F=(a,b,u,v,q)=>poly(g,[iso(X,y+b,GZ+v),iso(X,y+a,GZ+v),iso(X,y+a,GZ+u),iso(X,y+b,GZ+u)],q);F(0,d,h-6,h+2,nt("#efe6d2"));[30,49].forEach((v,j)=>[.25,1].forEach((a,n)=>{F(a-.06,a+.52,v-2,v+13,nt("#efe6d2"));F(a,a+.46,v,v+11,lit(i+n,j))}));F(1,1.5,0,20,nt(["#c8322f","#2f7d4a","#335ea8"][i%3],.1));F(.2,.75,6,19,"#ffd27a");box(g,X,y+1,.4,.5,GZ,4,nt("#d6d0c4"),nt("#b8b2a6"),nt("#9a948a"))})})},
 mountains(g,add,slab,L){const c=nt(L.snow?"#7f93ad":"#6f8296",.3);[[-10.5,1,96,120],[-8,-.6,66,95],[-12,5.4,150,125],[-8.6,4,118,105]].forEach(a=>peak(g,...a,c,1));[[-9.5,9,46,90],[-7,2.6,34,70]].forEach(a=>peak(g,...a,nt("#3f6b54",.3)));
  add(-4.6,8.4,()=>{const x=-6.6,y=6.6,b=nt("#8a5a34",.2),r=L.snow?"#e6eef7":nt("#3f6b54",.2);gable(g,x,y,2.6,3,26,24,b,r);for(let i=1;i<6;i++)rod(g,[x,y+3,GZ+i*4.6],[x+2.6,y+3,GZ+i*4.6],1,mix(b,-.3));[.5,1.8].forEach((a,i)=>poly(g,[iso(x+2.6,y+a+.7,GZ+19),iso(x+2.6,y+a,GZ+19),iso(x+2.6,y+a,GZ+7),iso(x+2.6,y+a+.7,GZ+7)],"#ffd27a"));poly(g,[iso(x+.9,y+3,GZ+20),iso(x+1.7,y+3,GZ+20),iso(x+1.7,y+3,GZ),iso(x+.9,y+3,GZ)],"#ffc766");ob(g,x+.3,y+.6,.4,.4,GZ+30,26,nt("#8a8f9a"))})},
 ridges(g,add){const c=["#5d7a9c","#557a80","#4c7560"];[[-11,1,84,170],[-8,-1,58,150],[-12,6,116,170],[-8.6,4.6,84,140],[-10,10,64,150]].forEach(([x,y,h,w],i)=>{const[a,b]=iso(x,y,GZ);g.fillStyle=nt(c[i%3],.32);g.beginPath();g.moveTo(a-w,b+8);g.quadraticCurveTo(a-w*.4,b-h*1.1,a,b-h);g.quadraticCurveTo(a+w*.4,b-h*.9,a+w,b+8);g.fill()});[[-9,5],[-7.6,4],[-10,8]].forEach(([x,y])=>{const p=iso(x,y,GZ+26);g.fillStyle="#cfdcea22";g.beginPath();g.ellipse(p[0],p[1],90,8,0,0,7);g.fill()});
  add(-4.4,8,()=>{const x=-6.8,y=6,b=nt("#7d5336",.2);gable(g,x,y,2.4,3,24,22,b,nt("#8c4a3c",.2));ob(g,x+2.4,y,.9,3,GZ,4,nt("#a07850"));[0,1.4,2.8].forEach(a=>ob(g,x+3.1,y+a,.12,.12,GZ+4,18,nt("#c9a27a")));poly(g,[iso(x+3.4,y-.1,GZ+20),iso(x+3.4,y+3.1,GZ+20),iso(x+2.3,y+3.1,GZ+28),iso(x+2.3,y-.1,GZ+28)],nt("#74392e",.2));poly(g,[iso(x+.8,y+3,GZ+17),iso(x+1.6,y+3,GZ+17),iso(x+1.6,y+3,GZ+6),iso(x+.8,y+3,GZ+6)],"#ffd27a");ob(g,x-.4,y+1.6,.5,.7,GZ,50,nt("#8a8f9a"))})},
 mesa(g,add){[[-11,2,72,80],[-8,.4,52,56],[-11.4,8,104,74]].forEach(([x,y,h,w])=>{const[a,b]=iso(x,y,GZ),c=nt("#b8643c",.26);poly(g,[[a-w,b],[a-w*.6,b-h],[a+w*.2,b-h],[a+w*.24,b+8]],c);poly(g,[[a+w*.2,b-h],[a+w*.55,b-h],[a+w,b],[a+w*.24,b+8]],mix(c,-.26));[.3,.55,.78].forEach((k,i)=>poly(g,[[a-w*(1-.4*k),b-h*k],[a+w*.2,b-h*k+3],[a+w*.2,b-h*k-3],[a-w*(.97-.4*k),b-h*k-5]],mix(c,i%2?.16:-.16)))});
  add(-4.4,7.1,()=>{const x=-7,y=5.4,c=nt("#d9a273",.18);ob(g,x,y,2.8,3.4,GZ,34,c);ob(g,x+.4,y+.3,1.6,1.8,GZ+34,20,c);for(let i=0;i<6;i++)ob(g,x+2.8,y+.3+i*.52,.22,.12,GZ+27,3,nt("#5a3a24"));const X=x+2.8;[[.4,1],[2.2,2.8]].forEach(([a,b])=>poly(g,[iso(X,y+b,GZ+21),iso(X,y+a,GZ+21),iso(X,y+a,GZ+10),iso(X,y+b,GZ+10)],"#ffd27a"));poly(g,[iso(X,y+1.95,GZ+22),iso(X,y+1.3,GZ+22),iso(X,y+1.3,GZ),iso(X,y+1.95,GZ)],nt("#24a0a8",.1));for(let i=0;i<4;i++)rod(g,[X+.1,y+1.05+i*.05,GZ+24-i*4],[X+.1,y+1.05+i*.05,GZ+20-i*4],4,"#c8322f")})},
 ranch(g,add){add(-7,3,()=>{const x=-10,y=.4;gable(g,x,y,3,4,34,28,nt("#a03a2e",.2),nt("#8a8f9a",.25));poly(g,[iso(x+3,y+2.7,GZ+26),iso(x+3,y+1.3,GZ+26),iso(x+3,y+1.3,GZ),iso(x+3,y+2.7,GZ)],nt("#f0e6d2",.1))});
  add(-6,8.4,()=>{const x=-6.6,y=8,h=104,c="#aab4c2",T=[x+.5,y+.5,GZ+h];[[0,0],[1,0],[1,1],[0,1]].forEach(([i,j])=>rod(g,[x+i,y+j,GZ],T,2,c));[.25,.5,.75].forEach(k=>rod(g,[x+k*.5,y+1-k*.5,GZ+h*k],[x+1-k*.5,y+1-k*.5,GZ+h*k],1.4,c));const[a,b]=iso(...T);for(let i=0;i<12;i++){g.save();g.translate(a,b);g.rotate(i*Math.PI/6);g.fillStyle=i%2?"#dfe6ee":"#b9c3cf";g.beginPath();g.moveTo(-1,-5);g.lineTo(1,-5);g.lineTo(4.4,-22);g.lineTo(-3.4,-22);g.fill();g.restore()}g.fillStyle="#c8322f";g.beginPath();g.arc(a,b,4,0,7);g.fill();poly(g,[[a+4,b],[a+30,b-6],[a+30,b+9],[a+4,b+2]],"#c8322f")});
  for(let i=0;i<7;i++)add(-3.8,1.5+i*1.5,()=>{const y=1+i*1.5;ob(g,-3.8,y,.12,.12,GZ,15,nt("#8a5a34"));[6,12].forEach(z=>rod(g,[-3.74,y,GZ+z],[-3.74,y+1.5,GZ+z],2,nt("#a07850")))});
  [[-6.6,3.6,"#a86a40"],[-5.2,5.2,"#d9cdb4"]].forEach(([x,y,c])=>add(x,y+1,()=>steer(g,x,y,nt(c,.2))))},
 oilfield(g,add){[[-8,2.2,.9],[-6.6,7.4,1.2]].forEach(([x,y,k])=>add(x+1,y+2,()=>{const c=nt("#c8322f",.15),z=GZ+34*k;ob(g,x-.2,y-.2,1,3*k,GZ,4,nt("#8a8f9a"));rod(g,[x,y+1.2*k,GZ],[x+.3,y+1.4*k,z],4,c);rod(g,[x+.6,y+1.7*k,GZ],[x+.3,y+1.4*k,z],4,c);rod(g,[x+.3,y-.2,z-8*k],[x+.3,y+3*k,z+9*k],6,c);const p=iso(x+.3,y+3*k,z+6*k);limb(g,p[0],p[1]-4,p[0]-2,p[1]+10,8,mix(c,-.2));rod(g,[x+.3,y+3*k,z],[x+.3,y+3*k,GZ],1.4,"#c9ced6");disc(g,x+.3,y+.1,GZ+12*k,8*k,mix(c,-.35))}));
  add(-7.6,10,()=>{const x=-9,y=9;[[0,0],[1.6,0],[0,1.6],[1.6,1.6]].forEach(([i,j])=>rod(g,[x+i,y+j,GZ],[x+.8+(i-.8)*.6,y+.8+(j-.8)*.6,GZ+74],2.4,"#aab4c2"));const[a,b]=iso(x+.8,y+.8,GZ+74);g.fillStyle=nt("#dfe6ee",.15);g.fillRect(a-24,b-28,48,28);g.fillStyle=nt("#aab4c2",.15);g.fillRect(a+8,b-28,16,28);g.fillStyle=nt("#dfe6ee",.15);g.beginPath();g.ellipse(a,b,24,8,0,0,7);g.fill();poly(g,[[a-26,b-28],[a+26,b-28],[a,b-46]],nt("#c8322f",.15));txt(g,"WATER",a-2,b-9,D(14),"#33415f","center")});
  [[-9.6,5],[-10.6,.6]].forEach(([x,y])=>add(x,y,()=>{const[a,b]=iso(x,y,GZ);poly(g,[[a-11,b],[a-9,b],[a,b-84],[a-1,b-86]],"#7a808e");poly(g,[[a+11,b],[a+9,b],[a,b-84],[a+1,b-86]],"#7a808e");[14,30,46,62].forEach(z=>limb(g,a-10+z*.11,b-z,a+10-z*.11,b-z,1.4,"#7a808e"));glow(g,a,b-88,24,"255,150,60",.5)}))},
 paddock(g,add){add(-7,-.6,()=>{const x=-10.4,y=-.4,w=nt("#f0ece2",.12);gable(g,x,y,3,5,30,24,w,nt("#2f5a48",.2));ob(g,x+1.1,y+2,.8,.8,GZ+46,16,w);const p=iso(x+1.5,y+2.4,GZ+62);poly(g,[[p[0]-16,p[1]],[p[0]+16,p[1]],[p[0],p[1]-14]],nt("#2f5a48",.2));for(let i=0;i<4;i++)poly(g,[iso(x+3,y+.95+i*1.15,GZ+20),iso(x+3,y+.3+i*1.15,GZ+20),iso(x+3,y+.3+i*1.15,GZ+4),iso(x+3,y+.95+i*1.15,GZ+4)],i%2?"#ffd27a":nt("#2f5a48",.1))});
  [-3.8,-7.2].forEach(x=>{for(let i=0;i<8;i++)add(x,i*1.4,()=>{const y=i*1.4,c=nt("#f4f1e6",.1);ob(g,x,y,.12,.12,GZ,17,c);[5,10,15].forEach(z=>rod(g,[x+.06,y,GZ+z],[x+.06,y+1.4,GZ+z],2,c))})});[[-6.2,4.8,"#7a4428"],[-6.7,7.2,"#3a2a24"],[-5.4,8.4,"#b98a5a"]].forEach(([x,y,c])=>add(x,y+1,()=>horse(g,x,y,nt(c,.18))))},
 riverboat(g,add,slab){water(slab,-4.4,"#4a7f94");add(-5,7,()=>{const x=-8,y=3,w=nt("#f4f1e6",.1),r=nt("#c8322f",.12);hull(g,x,y,2.4,6.4,10,nt("#8c332a",.15));[[.2,.5,2,5,16],[.4,.9,1.6,4.2,14],[.7,1.4,1,1.8,12]].reduce((z,[i,j,a,d,h])=>{ob(g,x+i,y+j,a,d,z,h,w);for(let k=0;k<d-.5;k+=.7)poly(g,[iso(x+i+a,y+j+k+.5,z+h-4),iso(x+i+a,y+j+k+.15,z+h-4),iso(x+i+a,y+j+k+.15,z+3),iso(x+i+a,y+j+k+.5,z+3)],"#ffd27a");ob(g,x+i-.12,y+j-.12,a+.24,d+.24,z+h,2.5,r);return z+h+2.5},GZ+10);[.7,1.5].forEach(a=>{rod(g,[x+a,y+4.6,GZ+40],[x+a,y+4.6,GZ+92],6,"#23262d");const p=iso(x+a,y+4.6,GZ+94);g.fillStyle="#e6a21f";g.fillRect(p[0]-5,p[1]-3,10,4)});
   const[a,b]=iso(x+1.2,y+6.8,GZ+14);g.fillStyle=mix(r,-.3);g.beginPath();g.arc(a,b,21,0,7);g.fill();for(let i=0;i<8;i++){const t=i*Math.PI/4;limb(g,a,b,a+Math.cos(t)*20,b+Math.sin(t)*20,3,r)}g.strokeStyle=r;g.lineWidth=3.4;g.beginPath();g.arc(a,b,20,0,7);g.stroke()})},
 bayou(g,add,slab){water(slab,-4,"#4a7a5c");[[-10,1],[-11,6],[-8.6,9.6],[-7.6,1.4]].forEach(([x,y])=>add(x,y,()=>TREES.moss(g,...iso(x,y,GZ))));add(-5,7,()=>{const x=-8,y=4,c=nt("#8a6a4c",.2);for(let i=0;i<4;i++)[0,2.4].forEach(j=>ob(g,x+j,y+i*1.15,.16,.16,GZ-4,18,nt("#5a4028")));ob(g,x-.2,y-.3,3.4,4.2,GZ+13,4,nt("#a07850"));gable(g,x,y,2.2,3.4,22,20,c,nt("#7a8a90",.2),GZ+17);[.5,2].forEach(a=>poly(g,[iso(x+2.2,y+a+.8,GZ+34),iso(x+2.2,y+a,GZ+34),iso(x+2.2,y+a,GZ+22),iso(x+2.2,y+a+.8,GZ+22)],"#ffd27a"));for(let i=0;i<5;i++)rod(g,[x+3.1,y-.2+i*.95,GZ+17],[x+3.1,y-.2+i*.95,GZ+27],1.8,nt("#c9a27a"));rod(g,[x+3.1,y-.2,GZ+27],[x+3.1,y+3.7,GZ+27],2,nt("#c9a27a"));const p=iso(x+3.2,y+3.4,GZ+34);glow(g,p[0],p[1],34,"255,205,130",.6)});add(-4.5,2.4,()=>{hull(g,-5.8,1.2,.9,2.4,7,nt("#2f7d4a",.2))})},
 shrimpers(g,add,slab){water(slab,-4.2,"#3a8a94");slab(-9,5.6,-3.6,6.4,nt("#a07850"));[[-8.4,1.6,"#2c6abb"],[-7.4,7.4,"#c8322f"]].forEach(([x,y,c])=>add(x+2,y+2.6,()=>{const w=nt("#f4f1e6",.1);hull(g,x,y,1.7,3.6,13,nt(c,.15));ob(g,x+.35,y+.5,1,1.2,GZ+13,18,w);poly(g,[iso(x+1.35,y+1.55,GZ+27),iso(x+1.35,y+.65,GZ+27),iso(x+1.35,y+.65,GZ+18),iso(x+1.35,y+1.55,GZ+18)],"#ffd27a");const m=[x+.85,y+2,GZ+82];rod(g,[x+.85,y+2,GZ+13],m,2.6,nt("#c9a27a"));[[-1.7,2],[3.4,2]].forEach(([i,j])=>{const e=[x+i,y+j,GZ+64];rod(g,[x+.85,y+2,GZ+20],e,2,nt("#c9a27a"));rod(g,m,e,1,"#c9ced6");const p=iso(...e);poly(g,[p,iso(x+.85,y+2,GZ+34),[p[0],p[1]+40]],"#5fb0a044")});const p=iso(...m);glow(g,p[0],p[1],22,"255,225,150",.7)}))},
 lighthouse(g,add,slab,L){water(slab,-4.4,L.freighter?"#5a86a8":"#2f7fa8");add(-6,7.6,()=>{const[a,b]=iso(-7,7.4,GZ),c=nt("#f4f1e6",.08),r=nt("#c8322f",.1);[[0,0,34],[-16,4,16],[18,3,18]].forEach(([i,j,q])=>{g.fillStyle=nt("#6b7280",.2);g.beginPath();g.ellipse(a+i,b+j,q,q*.42,0,0,7);g.fill()});const n=6,h=108;for(let i=0;i<n;i++){const u=17-i*1.5,v=17-(i+1)*1.5,y=b-i*h/n,z=b-(i+1)*h/n;poly(g,[[a-u,y],[a+u,y],[a+v,z],[a-v,z]],i%2?r:c);poly(g,[[a+u*.4,y],[a+u,y],[a+v,z],[a+v*.4,z]],mix(i%2?r:c,-.24))}g.fillStyle="#1d2027";g.fillRect(a-12,b-h-3,24,4);g.fillStyle="#ffe9a8";g.fillRect(a-6,b-h-16,12,13);poly(g,[[a-9,b-h-16],[a+9,b-h-16],[a,b-h-28]],r);g.save();g.globalCompositeOperation="lighter";poly(g,[[a,b-h-10],[a+190,b-h-46],[a+190,b-h+8]],"#ffe9a81c");poly(g,[[a,b-h-10],[a-160,b-h-30],[a-160,b-h+14]],"#ffe9a81c");g.restore();glow(g,a,b-h-10,50,"255,233,168",.8)});
  if(L.freighter)add(-9,3,()=>{hull(g,-11,-.6,1.8,6.6,15,nt("#8c332a",.2));ob(g,-10.8,-.3,1.4,1,GZ+15,24,nt("#f4f1e6",.12));for(let i=0;i<4;i++)ob(g,-10.7,1.1+i*1.1,1.2,.8,GZ+15,7,nt("#7a808e"))});else[[-9.4,2.4,"#f4f1e6"],[-6.6,3.2,"#ffd9c2"],[-10.4,6,"#dfe9f2"]].forEach(([x,y,c])=>add(x+.6,y+1.4,()=>{hull(g,x,y,.8,2,7,nt("#e7edf4",.15));const p=iso(x+.4,y+1,GZ+7);limb(g,p[0],p[1],p[0],p[1]-58,1.8,"#c9a27a");poly(g,[[p[0]+2,p[1]-56],[p[0]+2,p[1]-7],[p[0]+27,p[1]-7]],nt(c,.12));poly(g,[[p[0]-2,p[1]-48],[p[0]-2,p[1]-7],[p[0]-15,p[1]-7]],nt(c,.24))}))},
 pier(g,add,slab){water(slab,-5.6);slab(-13,4.8,-4.4,7.6,nt("#a8865e",.2));for(let i=0;i<14;i++)slab(-13+i*.62,4.8,-12.94+i*.62,7.6,nt("#7d6040"));for(let i=0;i<7;i++)add(-12.6+i*1.3,7.6,()=>ob(g,-12.6+i*1.3,7.6,.14,.14,GZ-16,16,nt("#6b4f34")));
  add(-7.6,6.2,()=>{const[a,b]=iso(-8.6,6.2,GZ+68),R=56,C=["#ff5a4d","#ffd27a","#24cad2","#e65c9a"];limb(g,a,b,a-26,b+70,4,"#dfe6ee");limb(g,a,b,a+26,b+70,4,"#dfe6ee");for(let i=0;i<12;i++){const t=i*Math.PI/6;limb(g,a,b,a+Math.cos(t)*R,b+Math.sin(t)*R,1.3,"#8fa0b8")}[R,R-8].forEach(r=>{g.strokeStyle="#c9d4e2";g.lineWidth=2;g.beginPath();g.arc(a,b,r,0,7);g.stroke()});for(let i=0;i<12;i++){const t=i*Math.PI/6,x=a+Math.cos(t)*R,y=b+Math.sin(t)*R;g.fillStyle=C[i%4];g.fillRect(x-5,y,10,9);glow(g,x,y,12,"255,220,150",.5)}g.fillStyle="#ffd27a";g.beginPath();g.arc(a,b,6,0,7);g.fill();glow(g,a,b,90,"255,190,120",.22)});
  add(-4.8,6.8,()=>{ob(g,-6,5,1.3,1.6,GZ,20,nt("#e65c7a",.15));poly(g,[iso(-4.7,6.4,GZ+16),iso(-4.7,5.2,GZ+16),iso(-4.7,5.2,GZ+7),iso(-4.7,6.4,GZ+7)],"#ffd98c")})},
 mill(g,add){add(-7,4,()=>{const x=-11,y=0,d=6.4,h=36,c=nt("#8c4a3c",.26);block(g,x,y,3.6,d,h,c,17);for(let i=0;i<4;i++){const a=y+i*1.6;poly(g,[iso(x+3.6,a,GZ+h),iso(x+3.6,a+1.6,GZ+h),iso(x+3.6,a+1.6,GZ+h+15)],mix(c,-.2));poly(g,[iso(x,a,GZ+h),iso(x+3.6,a,GZ+h),iso(x+3.6,a+1.6,GZ+h+15),iso(x,a+1.6,GZ+h+15)],nt("#5b6472"))}});
  [[-9,7.4,118],[-7.4,8.8,142],[-10.6,9,104]].forEach(([x,y,h])=>add(x,y,()=>{const[a,b]=iso(x,y,GZ),c=nt("#a8604a",.24);poly(g,[[a-10,b],[a+10,b],[a+7,b-h],[a-7,b-h]],c);poly(g,[[a+3,b],[a+10,b],[a+7,b-h],[a+2,b-h]],mix(c,-.26));g.fillStyle=nt("#efe6d2",.15);g.fillRect(a-7.6,b-h+8,15.2,6);g.fillRect(a-7.8,b-h+20,15.6,4);[[4,-10,8],[14,-22,11],[28,-32,14],[46,-40,16]].forEach(([i,j,r])=>{g.fillStyle="#aab4c238";g.beginPath();g.arc(a+i,b-h+j,r,0,7);g.fill()})}));add(-4.6,7,()=>{ob(g,-6.4,5.4,1.6,2.6,GZ,22,nt("#6b7280",.2));const p=iso(-4.8,6.6,GZ+12);glow(g,p[0],p[1],44,"255,140,50",.6);poly(g,[iso(-4.8,7.4,GZ+16),iso(-4.8,6,GZ+16),iso(-4.8,6,GZ),iso(-4.8,7.4,GZ)],"#ff9a3c")})},
 ice(g,add,slab){slab(-14,-.4,-4,10.6,nt("#eaf3fb",.12));slab(-13.6,0,-4.4,10.2,nt("#a9d0e6",.22));for(let i=0;i<16;i++){const x=-13+((i*3.7)%8),y=.4+((i*2.9)%9);slab(x,y,x+.07,y+1.1,nt("#e4f3fb",.12))}slab(-9.1,0,-8.95,10.2,nt("#c8322f",.15));
  add(-6.6,9,()=>{const c="#c8322f",x=-7.4,y=9.2;[[x,y],[x+1.4,y]].forEach(([i,j])=>rod(g,[i,j,GZ],[i,j,GZ+20],2.8,c));rod(g,[x,y,GZ+20],[x+1.4,y,GZ+20],2.8,c);poly(g,[iso(x,y,GZ+19),iso(x+1.4,y,GZ+19),iso(x+1.4,y-.6,GZ),iso(x,y-.6,GZ)],"#ffffff44")});
  [[-11,2,"#c8322f"],[-7,2.6,"#335ea8"],[-10.6,6.6,"#2f7d4a"]].forEach(([x,y,c])=>add(x+1.4,y+1.4,()=>{gable(g,x,y,1.4,1.6,22,12,nt(c,.16),"#eef4fa");poly(g,[iso(x+1.4,y+1.2,GZ+16),iso(x+1.4,y+.5,GZ+16),iso(x+1.4,y+.5,GZ+7),iso(x+1.4,y+1.2,GZ+7)],"#ffd27a");disc(g,x+2.1,y+1.2,GZ,6,nt("#1f5f80"),.5);const p=iso(x+1.2,y+.4,GZ+30);limb(g,p[0],p[1],p[0],p[1]-13,3,"#2a2e37")}));[[-6,6,"#e6a21f"],[-8.4,5.4,"#c8322f"],[-5,4.4,"#2f7d4a"]].forEach(([x,y,c])=>add(x,y,()=>walker(g,x,y,nt(c,.1))))},
 covered(g,add,slab){slab(-40,5.2,-1.6,8,nt("#3f7f98",.3));for(let i=0;i<12;i++)slab(-13+i*1,5.6+(i*.7)%1.8,-12.4+i*1,5.72+(i*.7)%1.8,nt("#d8f0f8",.25));add(-6,8,()=>{const x=-8.2,y=3.6,c=nt("#a8382c",.18);[0,4.4].forEach(j=>ob(g,x-.1,y+j+.2,2.4,1,GZ-8,10,nt("#8a8f9a")));gable(g,x,y,2.2,5.8,30,18,c,nt("#5b5f6b",.2),GZ+2);const X=x+2.2,Y=y+5.8;for(let i=0;i<5;i++)poly(g,[iso(X,y+.95+i*1.1,GZ+26),iso(X,y+.45+i*1.1,GZ+26),iso(X,y+.45+i*1.1,GZ+19),iso(X,y+.95+i*1.1,GZ+19)],nt("#1d1512",.1));poly(g,[iso(x+.35,Y,GZ+25),iso(X-.35,Y,GZ+25),iso(X-.35,Y,GZ+2),iso(x+.35,Y,GZ+2)],"#1d1512");const p=iso(x+1.1,Y,GZ+18);glow(g,p[0],p[1],28,"255,205,130",.6)});
  add(-9,2,()=>{const x=-11.6,y=-.6,w=nt("#f4f1e6",.1);gable(g,x,y,2.4,3,34,24,w,nt("#4a4f5c",.2));ob(g,x+.7,y+2.2,1,1,GZ+34,40,w);const p=iso(x+1.2,y+2.7,GZ+74);poly(g,[[p[0]-22,p[1]+4],[p[0]+22,p[1]+4],[p[0],p[1]-36]],nt("#4a4f5c",.2));poly(g,[iso(x+2.4,y+1.4,GZ+26),iso(x+2.4,y+.8,GZ+26),iso(x+2.4,y+.8,GZ+8),iso(x+2.4,y+1.4,GZ+8)],"#ffd27a")})},
 chapel(g,add){gothic(g,add,"#b8b0a0","#5b6b7a",0)},
 ivy(g,add){gothic(g,add,"#8c4a3c","#4a4f5c",1)},
 parade(g,add,slab){slab(-13,0,-4,10.6,nt("#6fa35c"));domed(g,add,"#e6e0d0","#e0b13a");add(-5.6,9,()=>{const[a,b]=iso(-6,8.6,GZ);limb(g,a,b,a,b-104,2.6,"#dfe6ee");["#c8322f","#f4f6ee","#c8322f","#f4f6ee","#c8322f","#f4f6ee"].forEach((c,i)=>poly(g,[[a+2,b-102+i*4.4],[a+42,b-98+i*4.4],[a+42,b-93.6+i*4.4],[a+2,b-97.6+i*4.4]],c));poly(g,[[a+2,b-102],[a+19,b-100.3],[a+19,b-87],[a+2,b-88.8]],"#1a2f55");glow(g,a+18,b-86,44,"255,225,170",.3)});for(let i=0;i<4;i++)add(-7.6+i*.1,3.6+i*1.1,()=>walker(g,-5.4,2.6+i*1.1,nt("#1a2f55",.1),"#f4f6ee"))},
 monument(g,add,slab){slab(-13,5.6,-4.4,7,nt("#e2dccd"));slab(-12.8,5.8,-4.6,6.8,nt("#3f7f98",.3));domed(g,add,"#e8e4da","#e8e4da");add(-7,9.4,()=>{const[a,b]=iso(-7.6,9.2,GZ),c=nt("#efe9dc",.1);poly(g,[[a-10,b+5],[a,b+10],[a,b-136],[a-6.6,b-132]],c);poly(g,[[a+10,b+5],[a,b+10],[a,b-136],[a+6.6,b-132]],mix(c,-.22));poly(g,[[a-6.6,b-132],[a,b-136],[a,b-150]],c);poly(g,[[a+6.6,b-132],[a,b-136],[a,b-150]],mix(c,-.3));glow(g,a,b-20,70,"255,225,170",.3)})},
 arch(g,add,slab){water(slab,-7.6,"#5a7f94");add(-6,6,()=>{const[a,b]=iso(-6.6,6,GZ),W2=64,H2=150;[["#7f8ea0",11],["#dfe6ee",7]].forEach(([c,w],k)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap="butt";g.beginPath();for(let i=-20;i<=20;i++){const t=i/20,y=(Math.cosh(2.4*t)-1)/(Math.cosh(2.4)-1);g[i===-20?"moveTo":"lineTo"](a+t*W2-(k?1.6:0),b-H2*(1-y)+t*18)}g.stroke()});glow(g,a,b-H2,60,"200,220,255",.2)});
  add(-9,3,()=>{const x=-9.6,y=1,w=nt("#f4f1e6",.12);hull(g,x,y,1.4,3.6,8,nt("#335ea8",.2));ob(g,x+.2,y+.5,1,2.4,GZ+8,13,w)});for(let i=0;i<3;i++)add(-5+i*.5,9.6,()=>block(g,-7.4+i*1.1,8.8-i*.2,1,1.2,36+i*14,nt(["#8c4a3c","#6a7690","#a8604a"][i],.3),15))},
 bridge(g,add,slab){water(slab,-4.4,"#4a7a98");add(-6.5,6,()=>{const y=5,D0=GZ+30,A=[-14,y,0],c=nt("#7f93a8",.18),T=[-11.4,-6.4];poly(g,[iso(-16,y,D0),iso(-3,y,D0),iso(-3,y+1,D0),iso(-16,y+1,D0)],nt("#5b6472"));poly(g,[iso(-16,y+1,D0),iso(-3,y+1,D0),iso(-3,y+1,D0-6),iso(-16,y+1,D0-6)],mix(c,-.2));T.forEach(x=>{[y,y+1].forEach(j=>ob(g,x,j-.08,.34,.2,GZ-6,124,c));[60,92,114].forEach(z=>rod(g,[x+.2,y,GZ+z],[x+.2,y+1,GZ+z],4,c));const p=iso(x+.2,y+1,GZ+120);glow(g,p[0],p[1],20,"255,90,80",.7)});
   const cable=(x0,z0,x1,z1,sag)=>{let q=null;for(let i=0;i<=12;i++){const t=i/12,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t-Math.sin(t*Math.PI)*sag,p=iso(x,y+1,z);if(q)limb(g,q[0],q[1],p[0],p[1],2.4,"#c9d4e2");const r=iso(x,y+1,D0);limb(g,p[0],p[1],r[0],r[1],.9,"#8fa0b8");if(i%2)glow(g,p[0],p[1],8,"255,230,170",.8);q=p}};cable(-16,GZ+60,-11.2,GZ+116,14);cable(-11.2,GZ+116,-6.2,GZ+116,66);cable(-6.2,GZ+116,-3,D0,18)});add(-5,10,()=>{hull(g,-7,8.6,1.2,2.6,9,nt("#f08a2a",.12));ob(g,-6.8,9,.8,1.6,GZ+9,12,nt("#f4f1e6",.12))})},
 band(g,add,slab){slab(-13,0,-3.6,10.8,nt("#3f8a4c"));for(let i=0;i<9;i++){slab(-13,.4+i*1.25,-3.6,.48+i*1.25,nt("#f4f6ee",.15));if(i%2)slab(-13,.4+i*1.25,-3.6,1.65+i*1.25,"#ffffff0c")}add(-12,3,()=>{for(let i=0;i<5;i++){ob(g,-13.6+i*.5,.2,.5,9,GZ,30-i*6,nt("#8a8f9a"));for(let k=0;k<13;k++){const p=iso(-13.3+i*.5,.6+k*.68,GZ+32-i*6);g.fillStyle=nt(["#e6a21f","#c8322f","#7b3f98","#f4f6ee","#2f7d4a"][(k*3+i)%5],.1);g.fillRect(p[0]-2.5,p[1]-6,5,6)}}});
  for(let i=0;i<4;i++)for(let j=0;j<7;j++){const x=-9.6+i*1.35,y=1.2+j*1.3;add(x,y,()=>{walker(g,x,y,nt("#7b3f98",.06),"#ffd046");const p=iso(x,y,GZ);if(i===3){g.fillStyle="#f4f6ee";g.fillRect(p[0]-1,p[1]-11,8,6);g.fillStyle="#c8322f";g.fillRect(p[0]-1,p[1]-11,8,1.6)}else if(i<2){g.fillStyle="#f0bd3e";g.beginPath();g.arc(p[0]+3,p[1]-22,4.6,0,7);g.fill();g.fillStyle="#9c6a14";g.beginPath();g.arc(p[0]+3,p[1]-22,2.2,0,7);g.fill()}else limb(g,p[0]+1,p[1]-14,p[0]+10,p[1]-15,2.2,"#f0bd3e")})}[[-11.6,9.8],[-10.7,.2]].forEach(([x,y])=>add(x,y,()=>{const[a,b]=iso(x,y,GZ);limb(g,a,b,a,b-104,2.6,"#7a808e");for(let i=0;i<6;i++){g.fillStyle="#fff6dc";g.fillRect(a-14+(i%3)*10,b-118+(i/3|0)*9,8,7)}glow(g,a,b-110,60,"255,245,210",.5)}))},
 springs(g,add,slab){const c=nt("#2fb5b0",.18);[[5.4,1],[4.6,.86]].forEach(([r,k],n)=>{const[a,b]=iso(-7.4,3.4,GZ);g.fillStyle=n?c:nt("#e2d6a8",.2);g.beginPath();g.ellipse(a,b,r*24,r*11,0,0,7);g.fill()});{const[a,b]=iso(-7.6,3.4,GZ);g.fillStyle=nt("#7fe6de",.12);g.beginPath();g.ellipse(a,b,44,16,0,0,7);g.fill()}
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){const x=-9.4+i*1.9,y=7+j*1.6;add(x,y,()=>fruit(g,x,y,"#f08a2a"))}add(-6.4,2.6,()=>{const[a,b]=iso(-7,2.8,GZ+2);g.fillStyle=nt("#4f7a3f");g.beginPath();g.ellipse(a,b,26,5,.12,0,7);g.fill();g.fillRect(a+18,b,19,4.4);[-14,-6,2,10].forEach(i=>g.fillRect(a+i,b-7,3.4,4));g.fillStyle="#ffe9a8";g.fillRect(a+20,b-3,3,3)});add(-8.4,.6,()=>{hull(g,-9.6,-.6,.8,2.2,6,nt("#e65c7a",.12))})},
 orchard(g,add,slab){for(let i=0;i<4;i++)slab(-13,.4+i*2.6,-4,1.3+i*2.6,nt("#a8704a"));for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=-11+i*1.9,y=.8+j*2.6;if(i===3&&j===3)continue;add(x,y,()=>fruit(g,x,y,"#ffab6b"))}add(-4,9,()=>{const x=-5.8,y=7.4,w=nt("#f4f1e6",.1);ob(g,x,y,1.5,2.6,GZ,12,nt("#8a5a34"));[0,.45,.9].forEach((i,k)=>[.1,.95,1.8].forEach(j=>ob(g,x+i,y+j,.4,.7,GZ+12,4,nt(["#ffab6b","#c8322f","#e0b13a"][(k+j*2|0)%3],.08))));[[0,0],[1.4,0],[0,2.5],[1.4,2.5]].forEach(([i,j])=>rod(g,[x+i,y+j,GZ+12],[x+i,y+j,GZ+38],2.2,w));for(let i=0;i<8;i++)poly(g,[iso(x+1.8,y-.1+(i+1)*.35,GZ+34),iso(x+1.8,y-.1+i*.35,GZ+34),iso(x,y-.1+i*.35,GZ+46),iso(x,y-.1+(i+1)*.35,GZ+46)],i%2?w:nt("#f08a2a",.06));const p=iso(x+1.6,y+1.3,GZ+22);glow(g,p[0],p[1],44,"255,205,130",.5)})},
 grove(g,add){const w=nt("#efe6d2",.12);
  add(-9,2,()=>{const x=-13.4,y=-4.4,W=4.8,dd=7,h=58,X=x+W,Y=y+dd,b=nt("#a8543f");box(g,x,y,W,dd,GZ,h,b,b,mix(b,-.2));for(let i=0;i<7;i++){const a=y+.35+i*.96;poly(g,[iso(X,a+.4,GZ+44),iso(X,a,GZ+44),iso(X,a,GZ+10),iso(X,a+.4,GZ+10)],"#ffd27a")}
   box(g,X,y,1.1,dd,GZ,4,w,w,mix(w,-.15));for(let i=0;i<7;i++)box(g,X+.75,y+.12+i*1.1,.24,.24,GZ+4,h-6,w,w,mix(w,-.22));box(g,X-.1,y-.15,1.35,dd+.3,GZ+h-2,8,w,mix(w,-.05),mix(w,-.14));const z=GZ+h+6,R=X+1.25;poly(g,[iso(R,y+dd*.24,z),iso(R,y+dd*.76,z),iso(R,y+dd/2,z+30)],w);poly(g,[iso(R,y+dd*.33,z+3),iso(R,y+dd*.67,z+3),iso(R,y+dd/2,z+23)],mix(w,-.2))});
  // tailgate tents
  [[-6.4,4.4,"#c8322f"],[-6.4,7.6,"#335ea8"],[-9.4,6.4,"#e6a21f"],[-9.4,9.6,"#7b3f98"]].forEach(([x,y,c])=>add(x+1,y+1,()=>{const k=nt(c,.15),d=1.9;[[0,0],[d,0],[0,d],[d,d]].forEach(([i,j])=>box(g,x+i-.04,y+j-.04,.08,.08,GZ,30,"#e7edf4","#c9ced6","#9aa1b0"));box(g,x+.3,y+.6,1.3,.6,GZ,10,nt("#f4f1e6"),nt("#c9c2ae"),nt("#a59e8a"));{const q=iso(x+.9,y+.9,GZ+14);glow(g,q[0],q[1],42,"255,205,130",.4);g.fillStyle="#c8322f";g.fillRect(q[0]-6,q[1]-4,5,5);g.fillStyle="#ffe9a8";g.fillRect(q[0]+2,q[1]-3,5,4)}
   const z=GZ+30,t=iso(x+d/2,y+d/2,z+20),e=.12;poly(g,[iso(x-e,y-e,z),iso(x+d+e,y-e,z),t],mix(k,.2));poly(g,[iso(x-e,y-e,z),iso(x-e,y+d+e,z),t],mix(k,.1));poly(g,[iso(x-e,y+d+e,z),iso(x+d+e,y+d+e,z),t],k);poly(g,[iso(x+d+e,y+d+e,z),iso(x+d+e,y-e,z),t],mix(k,-.22));poly(g,[iso(x-e,y+d+e,z),iso(x+d+e,y+d+e,z),iso(x+d+e,y+d+e,z-5),iso(x-e,y+d+e,z-5)],"#f4f1e6");poly(g,[iso(x+d+e,y+d+e,z),iso(x+d+e,y-e,z),iso(x+d+e,y-e,z-5),iso(x+d+e,y+d+e,z-5)],"#d9d3c2")}))},
 farm(g,add){
  add(-9,3,()=>{const x=-13,y=-3.4,W=4.6,d=6,h=46,X=x+W,Y=y+d,b=nt("#b03a2e",.18),t=nt("#f4f1e6",.1),m=x+W/2;box(g,x,y,W,d,GZ,h,b,b,mix(b,-.22));const z=GZ+h;poly(g,[iso(x,Y,z),iso(X,Y,z),iso(X-.7,Y,z+24),iso(m,Y,z+38),iso(x+.7,Y,z+24)],mix(b,.06));
   poly(g,[iso(X+.15,y-.1,z-2),iso(X+.15,Y+.2,z-2),iso(X-.65,Y+.2,z+25),iso(X-.65,y-.1,z+25)],nt("#e6eef7",.1));poly(g,[iso(X-.65,y-.1,z+25),iso(X-.65,Y+.2,z+25),iso(m,Y+.2,z+40),iso(m,y-.1,z+40)],"#eef4fa");
   const F=(a,c,u,v,k)=>poly(g,[iso(X,c,GZ+v),iso(X,a,GZ+v),iso(X,a,GZ+u),iso(X,c,GZ+u)],k);F(y+1.9,y+4.1,0,36,t);F(y+2.05,y+3.95,2,34,mix(b,-.12));const q=(a,b1,c,d1)=>{const u=iso(X,a,GZ+b1),v=iso(X,c,GZ+d1);limb(g,u[0],u[1],v[0],v[1],2.4,t)};q(y+2.05,2,y+3.95,34);q(y+3.95,2,y+2.05,34);[.5,4.8].forEach(a=>{F(y+a,y+a+.7,16,32,t);F(y+a+.1,y+a+.6,18,30,"#ffd27a")});const o=iso(X+.6,y+3,GZ);glow(g,o[0],o[1],50,"255,205,130",.3,.5)});
  add(-7.5,8.4,()=>{const[a,b]=iso(-8,8,GZ),c=nt("#aab4c2",.15),h=112;g.fillStyle=c;g.fillRect(a-19,b-h,38,h);g.fillStyle=mix(c,-.22);g.fillRect(a+5,b-h,14,h);g.fillStyle=mix(c,.25);g.fillRect(a-15,b-h,5,h);g.fillStyle=c;g.beginPath();g.ellipse(a,b,19,8,0,0,7);g.fill();g.fillStyle=mix(c,-.3);for(let i=1;i<7;i++)g.fillRect(a-19,b-h+i*16,38,1.8);g.fillStyle="#eef4fa";g.beginPath();g.ellipse(a,b-h,20,19,0,Math.PI,7);g.fill();g.beginPath();g.ellipse(a,b-h,20,7,0,0,7);g.fill()});
  // hay bales under snow
  [[-5.6,5.6],[-5.4,9.4]].forEach(([x,y])=>add(x+.5,y+.5,()=>{box(g,x,y,1.2,.8,GZ,13,"#eef4fa",nt("#d8b35a",.2),nt("#b08d3f",.2))}))},
 beach(g,add,slab){
  slab(-40,-1.6,-6.4,RD,nt("#2f8fb0",.3));slab(-40,-1.6,-9.5,RD,nt("#1f6f98",.34));slab(-6.9,-1.6,-6.4,RD,nt("#f4fbff",.1));slab(-6.4,-1.6,-5.9,RD,nt("#bfa672",.25));
  for(let i=0;i<34;i++){const x=-7.6-((i*5.3)%13),y=-1+((i*3.7)%12.4);slab(x,y,x+.14,y+.9+(i%3)*.4,nt("#d8f0f8",.25))}
  add(-4.4,4.6,()=>{const x=-5.4,y=3.6,c=nt("#e6e0d0",.12);[[0,0],[1.3,0],[0,1.5],[1.3,1.5]].forEach(([i,j])=>box(g,x+i,y+j,.14,.14,GZ,30,c,c,mix(c,-.25)));box(g,x-.2,y-.2,1.9,2.1,GZ+30,4,c,mix(c,-.1),mix(c,-.28));box(g,x,y,1.4,1.6,GZ+34,26,nt("#24cad2",.15),nt("#24cad2",.2),nt("#168a92",.2));const X=x+1.4;poly(g,[iso(X,y+1.35,GZ+54),iso(X,y+.25,GZ+54),iso(X,y+.25,GZ+40),iso(X,y+1.35,GZ+40)],"#ffd98c");box(g,x-.25,y-.25,2,2.2,GZ+60,4,nt("#e65c7a",.1),nt("#e65c7a",.15),nt("#a83f56",.15))});
  [["#e6a21f",-4.2,7.2],["#e65c7a",-3.8,7.7],["#24cad2",-3.4,8.2]].forEach(([c,x,y])=>add(x,y,()=>{const[a,b]=iso(x,y,GZ);g.fillStyle=nt(c,.12);g.beginPath();g.ellipse(a,b-19,5.4,21,.08,0,7);g.fill();g.fillStyle="#fff8e8";g.fillRect(a-1,b-38,2,37)}));
  [[-4.7,.2,"#c8322f"],[-4.9,10.2,"#335ea8"]].forEach(([x,y,c])=>add(x,y,()=>{const[a,b]=iso(x,y,GZ);limb(g,a,b,a,b-32,2,"#e7edf4");for(let i=0;i<4;i++){g.fillStyle=i%2?"#fff8e8":nt(c,.1);g.beginPath();g.moveTo(a,b-42);g.quadraticCurveTo(a-22+i*11,b-41,a-22+i*11,b-28);g.lineTo(a-11+i*11,b-28);g.quadraticCurveTo(a-11+i*11,b-41,a,b-42);g.fill()}}))}};
/* the college town: painted at pixel size, then enlarged so it matches the fans */
const GZ=-14,nt=(c,k=.34)=>"#"+[1,3,5].map((i,n)=>Math.round(parseInt(c.slice(i,i+2),16)*(1-k)+[14,22,56][n]*k).toString(16).padStart(2,"0")).join("");
/* ---------- how each town is laid out ----------
   The landmark stands to the left of the bar. TOWNS says what lies on the other
   three sides: behind it, in front of it, and along its right side. No two
   towns share all three. */
const TOWNS={
 '':['main','road','road'],'SEC':['stadium','tailgate','road'],'BIG TEN':['fields','road','rink'],'BIG 12':['main','rail','dirt'],'ACC':['homes','court','quad'],
 'PAC-12':['woods','creek','road'],'BIG EAST':['el','market','road'],'AMERICAN':['main','quay','plaza'],'MOUNTAIN WEST':['square','desert','market'],'SUN BELT':['woods','quay','dirt'],
 'MAC':['homes','rail','road'],'CUSA':['fields','dirt','park'],'A-10':['square','tram','park'],'AMERICA EAST':['homes','park','dirt'],'ASUN':['harbor','park','beach'],
 'BIG SKY':['woods','dirt','creek'],'BIG SOUTH':['homes','market','park'],'BIG WEST':['main','boardwalk','court'],'CAA':['harbor','quay','plaza'],'HORIZON':['main','quay','rail'],
 'IVY LEAGUE':['square','quad','tram'],'MAAC':['el','quay','market'],'MEAC':['square','plaza','road'],'MVC':['main','plaza','rail'],'NEC':['homes','rink','tram'],
 'OVC':['stadium','quay','road'],'PATRIOT':['square','park','market'],'SOCON':['woods','creek','dirt'],'SOUTHLAND':['harbor','quay','market'],'SUMMIT':['woods','rink','dirt'],
 'SWAC':['main','parade','tailgate'],'UAC':['main','desert','rail'],'WCC':['homes','beach','court']};
// A canopy on four posts, a parasol, a fountain, a low wall lamp and a rail car.
// People stand about 75 high. Whatever shares their side of the street is drawn to
// that measure: grow() enlarges a piece about the spot (x, y) it stands on.
const grow=(x,y,k,f)=>()=>{const G=T_,[a,b]=iso(x,y,GZ);G.save();G.translate(a,b);G.scale(k,k);G.translate(-a,-b);f();G.restore()};
const canopy=(g,x,y,w,d,h,c)=>{const z=GZ+h,X=x+w,Y=y+d,t=iso(x+w/2,y+d/2,z+15);[[x,y],[X,y],[x,Y],[X,Y]].forEach(([a,b])=>rod(g,[a,b,GZ],[a,b,z],1.8,"#c9ced6"));poly(g,[iso(x,y,z),iso(X,y,z),t],mix(c,-.3));poly(g,[iso(x,y,z),iso(x,Y,z),t],mix(c,-.2));poly(g,[iso(x,Y,z),iso(X,Y,z),t],mix(c,.12));poly(g,[iso(X,Y,z),iso(X,y,z),t],mix(c,-.18));for(let i=0;i<4;i+=2)poly(g,[iso(x+w*i/4,Y,z),iso(x+w*(i+1)/4,Y,z),t],nt("#efe6d2",.1))};
// A tailgate table on four legs, set with a cooler, cups and a bowl.
const tailTable=(x,y,w,d)=>{[[.06,.06],[w-.12,.06],[.06,d-.12],[w-.12,d-.12]].forEach(([a,b])=>rod(T_,[x+a,y+b,GZ],[x+a,y+b,GZ+22],2.6,nt("#4a3626")));ob(T_,x,y,w,d,GZ+22,4,nt("#a06d42",.12));const l=w>d,at=k=>l?[x+w*k,y+d*.3]:[x+w*.3,y+d*k];const[a,b]=at(.12);ob(T_,a,b,.42,.34,GZ+26,11,nt("#c8322f",.08));ob(T_,a-.03,b-.03,.48,.4,GZ+37,3,nt("#f4f6ee",.08));[.58,.7].forEach(k=>disc(T_,...at(k),GZ+30,3.4,"#e0394a"));disc(T_,...at(.88),GZ+28,6,nt("#e6b84a",.05),.6)};
const parasol=(g,x,y,c)=>{const[a,b]=iso(x,y,GZ);g.fillStyle="#0003";g.beginPath();g.ellipse(a,b,17,7,0,0,7);g.fill();limb(g,a,b,a,b-34,2,"#e7edf4");for(let i=0;i<6;i++){g.fillStyle=i%2?nt("#f4f1e6",.08):c;g.beginPath();g.moveTo(a,b-43);g.lineTo(a-21+i*7,b-29+Math.sin((i+.0)/6*Math.PI)*5);g.lineTo(a-14+i*7,b-29+Math.sin((i+1)/6*Math.PI)*5);g.fill()}};
const fountain=(g,x,y)=>{const[a,b]=iso(x,y,GZ),s=nt("#c9c2b2",.12);[[0,34,17,s],[-5,34,17,mix(s,.14)],[-5,29,14,nt("#4fa3c4",.14)]].forEach(([j,r,k,c])=>{g.fillStyle=c;g.beginPath();g.ellipse(a,b+j,r,k,0,0,7);g.fill()});g.fillStyle=s;g.fillRect(a-4,b-30,8,26);g.fillStyle=mix(s,.14);g.beginPath();g.ellipse(a,b-30,15,6,0,0,7);g.fill();[-14,-7,0,7,14].forEach(i=>limb(g,a+i*.3,b-36,a+i*1.3,b-12,1.6,"#d8f0f8b0"));limb(g,a,b-30,a,b-46,2.4,"#e4f6fb");glow(g,a,b-14,44,"190,225,245",.25)};
const railCar=(g,x,y,w,d,h,c,win,z=GZ+5)=>{ob(g,x,y,w,d,z,h,c);const X=x+w,Y=y+d,F=(a,b,u,v,k)=>w>d?poly(g,[iso(a,Y,z+v),iso(b,Y,z+v),iso(b,Y,z+u),iso(a,Y,z+u)],k):poly(g,[iso(X,b,z+v),iso(X,a,z+v),iso(X,a,z+u),iso(X,b,z+u)],k),s=w>d?x:y,n=Math.floor(Math.max(w,d)/.75);
 if(win)for(let i=0;i<n;i++)F(s+.2+i*.75,s+.72+i*.75,h*.45,h*.82,"#ffd98c");else for(let i=1;i<n;i++)F(s+i*.75,s+.05+i*.75,2,h-2,mix(c,-.3));F(s,s+Math.max(w,d),0,3,"#1d2027")};
const lawnRow=(g,x,y,k)=>{const[a,b]=iso(x,y,GZ);g.fillStyle=mix(k,-.15);g.beginPath();g.ellipse(a,b-4,9,6,0,0,7);g.fill();g.fillStyle=mix(k,.12);g.beginPath();g.ellipse(a-2,b-7,6,4,0,0,7);g.fill()};
/* the front and the right side. u runs along the wall and t away from it */
const EDGES={
 parade(e){const{s}=e;s(-40,1.7,50,5,e.road);for(let i=-30;i<40;i++)s(i,5,i+.06,6.6,e.joint);s(-40,5,50,6.6,nt("#a9a39a"));for(let i=-14;i<22;i++)s(i,5,i+.06,6.6,e.joint);[1.95,4.7].forEach(t=>s(-40,t,50,t+.08,nt("#f0ece2",.15)));for(let i=-30;i<40;i+=1.6)s(i,3.3,i+.8,3.42,nt("#e8d9a0",.2));
  const C=[ROOM.key,ROOM.glow,"#f4f6ee","#7b3f98"];for(let i=0;i<150;i++){const u=-13+(i*4.73)%30,t=1.85+(i*1.37)%3;s(u,t,u+.13,t+.1,nt(C[i%4],.05))}
  // team-coloured banners on poles along the far side
  for(let u=-9,i=0;u<17;u+=2.9,i++)e.put(u,5.5,grow(...e.at(u,5.5),1.6,()=>{const[x,y]=e.at(u,5.5),p=iso(x,y,GZ);limb(T_,p[0],p[1],p[0],p[1]-66,3,"#2a2e37");T_.fillStyle="#e0b13a";T_.beginPath();T_.arc(p[0],p[1]-68,3.4,0,7);T_.fill();const c=nt(C[i%2],.06);poly(T_,[[p[0]+2,p[1]-62],[p[0]+20,p[1]-53],[p[0]+20,p[1]-20],[p[0]+11,p[1]-31],[p[0]+2,p[1]-29]],c);poly(T_,[[p[0]+6,p[1]-52],[p[0]+16,p[1]-47],[p[0]+16,p[1]-43],[p[0]+6,p[1]-48]],nt(C[(i+1)%2],.06))}));
  [[3.2,6],[7.6,5.9]].forEach(([u,t],i)=>e.put(u,t,()=>local(...e.at(u,t),nt(i?"#f0b63c":"#7b3f98",.08))));[-7,-2,3,8,13].forEach((u,i)=>e.tree(u,8+i%2,i));[-5,1,6].forEach(u=>e.lamp(u,6.4))},
 road(e){const{s,L}=e;s(-40,1.7,50,5,e.road);for(let i=-30;i<40;i++)[[1.7,1.76],[5,5.06]].forEach(([a])=>s(i,a===1.7?0:5,i+.06,a===1.7?1.7:6.6,e.joint));for(let i=-30;i<40;i+=1.6)if(i<e.cross-1||i>e.cross+1.7)s(i,3.28,i+.8,3.42,nt("#e8d9a0",.2));for(let i=0;i<6;i++)s(e.cross,1.9+i*.52,e.cross+1.6,2.16+i*.52,nt("#f0ece2",.15));
  const c=e.front?["#c8322f","#e6a21f","#e7edf4"]:["#335ea8","#2f7d4a"];(e.front?[3.4,8.2,-3.6]:e.truck?[-1.2]:[-1.2,5.2]).forEach((u,i)=>e.put(u+1.4,4.2,()=>car(T_,...e.at(u,3.45),e.front,nt(c[i],.2))));[-3.8,2.8,9.8].forEach(u=>e.lamp(u,5.6));[-6,-2.6,.8,4.8,8.2,11.8].forEach((u,i)=>e.tree(u,7.6+i%2,i))},
 dirt(e){const{s}=e,c=nt(e.L.snow?"#a99c8c":"#a8845c",.22);s(-40,1.9,50,4.9,c);[2.5,3.9].forEach(t=>s(-40,t,50,t+.34,mix(c,-.2)));for(let i=0;i<40;i++)s(-14+(i*1.7)%34,2+(i*.83)%2.7,-13.8+(i*1.7)%34,2.15+(i*.83)%2.7,mix(c,i%2?.16:-.14));e.fence(-12,18,5.5);
  const k=e.L.snow?"#e4ecf5":mix(e.L.ground[0],-.16);for(let t=6.4;t<13;t+=1.1){s(-40,t,50,t+.5,nt(k,.2));if(!e.L.snow)for(let u=-9;u<15;u+=.95)if(t>8.5||u<8.7||u>11.6)e.put(u,t+.3,()=>lawnRow(T_,...e.at(u,t+.3),nt("#6f9a3f",.2)))}if(!e.front)e.put(3,3.4,()=>car(T_,...e.at(e.front?1.2:4,2.7),e.front,nt("#8a5a34",.12)));e.put(9.9,6.6,()=>YARDS.hay(T_,...e.at(9.2,6.2)))},
 rail(e){const{s}=e;s(-40,1.9,50,5.6,nt("#6b655e",.3));for(let i=-30;i<40;i+=.55)s(i,2.5,i+.24,4.9,nt("#4a3626",.2));[2.9,4.3].forEach(t=>s(-40,t,50,t+.12,nt("#c9ced6",.12)));const c=["#a8382c","#3f5f7a","#8a6a34","#4f6a4a"];[-9.4,-5,-.6,3.8].forEach((u,i)=>e.put(u+3,4.7,()=>railCar(T_,...e.box(u,2.8,4.1,1.5),i===3?66:58,nt(c[i],.18),i===3)));
  e.put(11.4,5.2,()=>{const p=iso(...e.at(11.4,5.4),GZ);limb(T_,p[0],p[1],p[0],p[1]-92,4,"#e7edf4");[-1,1].forEach(k=>limb(T_,p[0]-20,p[1]-82-k*9,p[0]+20,p[1]-82+k*9,6,"#f4f6ee"));T_.fillStyle="#ff5a4d";T_.fillRect(p[0]-15,p[1]-62,9,9);T_.fillRect(p[0]+6,p[1]-62,9,9)});[-7,-2,3,8].forEach((u,i)=>e.tree(u,7.4+(i%2)*1.6,i));[-4,6].forEach(u=>e.lamp(u,6.3))},
 tram(e){const{s}=e;e.pave(1.7,7,"#8f8a84");[3,4.2].forEach(t=>s(-40,t,50,t+.1,nt("#d6dbe2",.1)));e.put(e.front?3:3.4,4.6,()=>{railCar(T_,...e.box(e.front?-1.4:.4,2.9,5.4,1.5),64,nt("#c8322f",.12),true);const[x,y,w,d]=e.box(e.front?-1.4:.4,2.9,5.4,1.5);ob(T_,x+.2,y+.2,w-.4,d-.4,GZ+69,6,nt("#efe6d2",.12))});
  [-9,-3,3,7.4].forEach(u=>e.put(u,5.4,()=>{const p=iso(...e.at(u,5.6),GZ);limb(T_,p[0],p[1],p[0],p[1]-112,3.4,"#2a2e37");limb(T_,p[0],p[1]-106,p[0]+(e.front?30:-30),p[1]-122,2.6,"#2a2e37")}));e.put(9.6,6.6,()=>{const[x,y,w,d]=e.box(8.6,5.9,2.4,.9);ob(T_,x,y,w,d,GZ,15,nt("#7a4e2d"));[[0,0],[w,d],[0,d],[w,0]].forEach(([a,b])=>rod(T_,[x+a,y+b,GZ],[x+a,y+b,GZ+80],2.6,"#2a2e37"));ob(T_,x-.15,y-.15,w+.3,d+.3,GZ+80,6,nt("#2f7d4a",.1))});[-7,-1,5.6,12].forEach((u,i)=>e.tree(u,8+i%2,i))},
 quay(e){const{s}=e,c=e.sea;s(-40,1.7,50,60,nt(c,.28));s(-40,1.7,50,2.7,nt("#a07850",.16));for(let i=-14;i<20;i+=.6)s(i,1.7,i+.06,2.7,nt("#6b4f34",.2));s(-40,2.7,50,2.95,nt(mix(c,-.35),.3));for(let i=0;i<40;i++){const u=-13+(i*3.7)%29,t=3.4+(i*2.3)%9;s(u,t,u+1,t+.12,nt("#d8f0f8",.25))}
  for(let u=-9;u<16;u+=2.4)e.put(u,2.6,()=>{const[x,y]=e.at(u,2.5);ob(T_,x,y,.2,.2,GZ,11,nt("#5a4028"))});[-6,0,6,12].forEach(u=>e.lamp(u,2.2));
  [[-7.4,"#2f7d4a"],[-1.6,"#c8322f"],[4.4,"#335ea8"],[10,"#e6a21f"]].forEach(([u,k],i)=>e.put(u+1.4,5,grow(...e.at(u+1.35,4.1+(i%2)*1.5),1.4,()=>{const[x,y,w,d]=e.box(u,3.6+(i%2)*1.5,2.7,1);hull(T_,x,y,w,d,9,nt(k,.12));const p=iso(x+w/2,y+d/2,GZ+9);if(i%2){ob(T_,x+w*.3,y+d*.3,w*.35,d*.4,GZ+9,12,nt("#f4f1e6",.1))}else{limb(T_,p[0],p[1],p[0],p[1]-62,2,"#c9a27a");poly(T_,[[p[0]+2,p[1]-60],[p[0]+2,p[1]-8],[p[0]+27,p[1]-8]],nt("#f4f1e6",.1));poly(T_,[[p[0]-2,p[1]-50],[p[0]-2,p[1]-8],[p[0]-16,p[1]-8]],nt("#dfe9f2",.22))}})))},
 beach(e){const{s}=e,d=nt("#e2c897",.18);s(-40,1.7,50,6.4,d);s(-40,5.6,50,6.4,mix(d,-.14));s(-40,6.4,50,60,nt("#2f9ab0",.26));s(-40,6.4,50,6.75,nt("#eef8fb",.08));s(-40,7.6,50,7.75,nt("#d8f0f8",.2));for(let i=0;i<50;i++)s(-13+(i*2.7)%30,1.9+(i*.77)%3.5,-12.86+(i*2.7)%30,2+(i*.77)%3.5,mix(d,i%2?.2:-.14));
  [[-7,3.2,"#e65c7a"],[-2,4.4,"#24cad2"],[3,3.2,"#e6a21f"],[8,4.5,"#c8322f"],[12.4,3.2,"#335ea8"]].forEach(([u,t,c],i)=>{s(u+.4,t-.1,u+1.8,t+.6,nt(mix(c,.3),.1));e.put(u,t,grow(...e.at(u,t),1.85,()=>parasol(T_,...e.at(u,t),nt(c,.06))))});[-4.6,5.4].forEach((u,i)=>e.tree(u,2.5,i));e.put(.4,5,()=>{const[x,y]=e.at(.4,4.9);[0,.5,1].forEach((k,i)=>rod(T_,[x+k,y,GZ],[x+k+.1,y,GZ+72],9,nt(["#e65c7a","#24cad2","#f0bd3e"][i],.06)))});[[9.8,6],[-8.6,5.6],[5.6,5.2]].forEach(([u,t],i)=>e.put(u,t,()=>local(...e.at(u,t),nt(["#e6a21f","#24808a","#c8322f"][i],.1))))},
 boardwalk(e){const{s}=e,c=nt("#b08a5c",.16);s(-40,1.7,50,5.4,c);for(let i=-30;i<40;i+=.5)s(i,1.7,i+.07,5.4,mix(c,-.3));s(-40,5.4,50,7.6,nt("#e2c897",.18));s(-40,7.6,50,60,nt("#2f9ab0",.26));s(-40,7.6,50,7.9,nt("#eef8fb",.08));for(let u=-10;u<16;u+=1.3)e.put(u,5.4,()=>{const a=e.at(u,5.4),b=e.at(u+1.3,5.4);rod(T_,[...a,GZ],[...a,GZ+27],2.4,nt("#efe6d2",.1));[12,25].forEach(z=>rod(T_,[...a,GZ+z],[...b,GZ+z],1.6,nt("#efe6d2",.1)))});
  [[-6.6,"#e65c7a","#efe6d2"],[-.6,"#24a0a8"],[5.6,"#e6a21f"]].forEach(([u,k])=>e.put(u+1.6,4.4,()=>{const[x,y,w,d]=e.box(u,3.2,1.9,1.1);ob(T_,x,y,w,d,GZ,28,nt("#efe6d2",.12));canopy(T_,x-.1,y-.1,w+.2,d+.2,72,nt(k,.08))}));[-8.6,2.6,9.4].forEach((u,i)=>e.tree(u,6.4,i));[-3.4,3.2,10.8].forEach(u=>e.lamp(u,4.9));e.put(8.8,4,()=>local(...e.at(8.8,3.8),nt("#c8322f",.1)))},
 plaza(e){e.pave(1.7,9.4,"#b9ad98",1);e.put(1.6,5.2,grow(...e.at(1.6,5),1.9,()=>fountain(T_,...e.at(1.6,5))));[[-5.4,3.4,"#c8322f"],[-3,6.4,"#2f7d4a"],[6.4,3.4,"#e6a21f"],[8.6,6,"#335ea8"],[-8,6,"#7b3f98"]].forEach(([u,t,c])=>e.put(u,t,()=>{const[x,y]=e.at(u,t);[[-.6,.1],[.6,-.1],[0,.7]].forEach(([a,b])=>{const m=x+a*1.3,n=y+b*1.3;rod(T_,[m,n,GZ],[m,n,GZ+13],4,nt("#5a4028"));disc(T_,m,n,GZ+13,11,nt("#6b4a30",.2),.5);disc(T_,m,n,GZ+15,11,nt(c,.1),.5)});disc(T_,x,y,GZ+20,21,nt("#8a6a4c",.2),.5);disc(T_,x,y,GZ+23,21,nt("#d8c8a8",.12),.5);grow(x,y,1.85,()=>parasol(T_,x,y,nt(c,.08)))()}));[-6.6,4.4,11].forEach(u=>e.lamp(u,2.5));[[4,6.8],[3.3,3.3],[10.8,4.4]].forEach(([u,t],i)=>e.put(u,t,()=>local(...e.at(u,t),nt(["#335ea8","#e65c7a","#e6a21f"][i],.1))));[-10,-6,-1.4,4,9].forEach((u,i)=>e.tree(u,10,i))},
 park(e){const{s}=e,p=nt(e.L.snow?"#c3cdd9":"#c9b08a",.2);s(-40,1.7,50,60,nt(mix(e.L.ground[0],.04)));for(let i=-14;i<20;i++)s(i,4.4+Math.sin(i*.55)*.9,i+1.05,5.4+Math.sin(i*.55)*.9,p);const[a,b]=iso(...e.at(2.4,8),GZ);[[62,27,"#8a9a7c"],[56,23,"#3f8fae"],[34,11,"#5fb0c8"]].forEach(([w,h,c],i)=>{T_.fillStyle=nt(c,.22);T_.beginPath();T_.ellipse(a+(i===2?-10:0),b-(i===2?5:0),w,h,0,0,7);T_.fill()});[[-14,2],[10,-4],[22,6]].forEach(([i,j])=>{T_.fillStyle="#f4f6ee";T_.fillRect(a+i,b+j,8,4);T_.fillRect(a+i+6,b+j-4,3,5);T_.fillStyle="#f08a2a";T_.fillRect(a+i+9,b+j-3,3,2)});
  [[-9,2.8],[-6.4,7.4],[-4.2,2.7],[-2.2,8.4],[-.4,2.6],[5.6,2.6],[7.4,8],[8.6,3],[11.4,6.8],[13.2,2.8]].forEach(([u,t],i)=>e.tree(u,t,i));[-7,1.4,10].forEach((u,i)=>e.lamp(u,3.6));[-2,6.8].forEach(u=>e.put(u,6.2,()=>{const[x,y,w,d]=e.box(u,6.2,1.1,.35);ob(T_,x,y,w,d,GZ,15,nt("#a06d42"));}));[[-3.4,5],[4.4,4.6]].forEach(([u,t],i)=>e.put(u,t,()=>local(...e.at(u,t),nt(i?"#c8322f":"#335ea8",.1))))},
 quad(e){const{s}=e,p=nt("#b59a86",.2);s(-40,1.7,50,60,nt(mix(e.L.ground[0],.05)));s(-40,2.6,50,3.5,p);s(-40,8.4,50,9.3,p);[-8,1.6,11].forEach(u=>s(u,1.7,u+1,60,p));const q=(u0,t0,u1,t1)=>{const a=e.at(u0,t0),b=e.at(u1,t1),f=e.front;poly(T_,[iso(...a,GZ),iso(a[0]+(f?1:0),a[1]+(f?0:1),GZ),iso(b[0]+(f?1:0),b[1]+(f?0:1),GZ),iso(...b,GZ)],p)};q(-7,3.5,1.6,8.4);q(1.6,3.5,-7,8.4);q(2.6,3.5,11,8.4);q(11,3.5,2.6,8.4);
  [-2.5,7].forEach(u=>e.put(u,6,grow(...e.at(u,5.7),1.55,()=>{const[x,y]=e.at(u,5.7);ob(T_,x-.6,y-.6,1.2,1.2,GZ,9,nt("#c9c2b2",.12));ob(T_,x-.3,y-.3,.6,.6,GZ+9,16,nt("#b8b0a0",.12));const b=iso(x,y,GZ+25);T_.fillStyle=nt("#5f8a7a",.1);T_.fillRect(b[0]-5,b[1]-22,10,20);T_.beginPath();T_.arc(b[0],b[1]-26,5,0,7);T_.fill()})));for(let u=-11;u<16;u+=1)if(![-8,2,11,1].includes(u))e.put(u,2.4,()=>{const[x,y,w,d]=e.box(u,2,.9,.45);ob(T_,x,y,w,d,GZ,20,nt("#3f7a45",.2))});[-5,4.6,9].forEach((u,i)=>{e.tree(u,4.4,i);e.tree(u-.4,7.6,i+1)});[-1,8].forEach(u=>e.lamp(u,3.8));[[-4,3],[6,3.1]].forEach(([u,t],i)=>e.put(u,t,()=>local(...e.at(u,t),nt(i?"#e6a21f":"#8c332a",.1))))},
 market(e){e.pave(1.7,60,"#a08f80");const c=["#c8322f","#2f7d4a","#e6a21f","#335ea8","#7b3f98","#e65c7a"];[[-8.6,3],[-4.8,3],[-1,3],[2.8,3],[6.6,3],[10.4,3],[-6.6,6.8],[-2.4,6.8],[1.8,6.8],[6,6.8],[10.2,6.8]].forEach(([u,t],i)=>e.put(u+2,t+1.1,()=>{const[x,y,w,d]=e.box(u,t,2.3,1.2);ob(T_,x+.1,y+.1,w-.2,d-.2,GZ,26,nt("#8a6a4c",.16));for(let k=0;k<10;k++)disc(T_,x+.35+((k*.47)%(w-.6)),y+.3+((k*.31)%(d-.5)),GZ+28,4.6,nt(["#e6782a","#c8322f","#6f9a3f","#f0bd3e"][(k+i)%4],.06));canopy(T_,x,y,w,d,72,nt(c[i%6],.1));const p=iso(x+w/2,y+d/2,GZ+46);glow(T_,p[0],p[1],44,"255,205,130",.28)}));[[-6,5.4],[.8,5.6],[5.2,5.3],[9.4,5.7],[-2,5.4]].forEach(([u,t],i)=>e.put(u,t,()=>local(...e.at(u,t),nt(c[i],.12))))},
 tailgate(e){const{s,L}=e;s(-40,1.7,50,60,nt(mix(L.ground[0],-.06)));for(let u=-12;u<18;u+=2.6)s(u,2,u+.08,5.4,nt("#e9f3ea",.2));const c=[...new Set([ROOM.key,ROOM.glow,"#c8322f","#f0bd3e"])];[-9,-3.8,1.4,6.6,11.8].forEach((u,i)=>{e.put(u+1.6,i%2?5:4.6,()=>{if(i%2)return car(T_,...e.at(u,2.8),e.front,nt(["#335ea8","#e7edf4"][i>>1],.16));const[x,y,w,d]=e.box(u,2.7,2.6,2);tailTable(x+.5,y+.6,w-1,d-1.2);canopy(T_,x,y,w,d,74,nt(c[i%c.length],.08))});e.put(u+2.4,8.8,()=>{const[x,y,w,d]=e.box(u+.6,6.8,2.6,2);tailTable(x+.5,y+.6,w-1,d-1.2);canopy(T_,x,y,w,d,74,nt(c[(i+1)%c.length],.08))})});
  [[-5.6,5.9],[0,6],[4.8,5.8],[10.4,6]].forEach(([u,t],i)=>e.put(u,t,()=>i%2?local(...e.at(u,t),nt(c[i%c.length],.1)):YARDS.cornhole(T_,...e.at(u,t),i)));[-6.6,4.4,13.6].forEach((u,i)=>e.tree(u,10,i))},
 court(e){const{s}=e,c=nt("#3f6f9a",.24),k=nt("#b8643c",.2),w=nt("#f4f6ee",.08);s(-40,1.7,50,60,nt(mix(e.L.ground[0],.03)));s(-6,2.2,10.6,9.4,nt("#59627a",.3));s(-5.4,2.6,10,9,c);[[-5.4,-2.4],[7,10]].forEach(([a,b])=>s(a,4.5,b,7.1,k));const l=(a,b,d,f)=>s(a,b,d,f,w);l(-5.4,2.6,10,2.7);l(-5.4,8.9,10,9);l(-5.4,2.6,-5.3,9);l(9.9,2.6,10,9);l(2.25,2.6,2.35,9);[[-2.45,-2.35],[6.95,7.05]].forEach(([a,b])=>l(a,4.5,b,7.1));const o=iso(...e.at(2.3,5.8),GZ);T_.strokeStyle=w;T_.lineWidth=2;T_.beginPath();T_.ellipse(o[0],o[1],32,16,0,0,7);T_.stroke();
  [[-5.9,1],[10.5,-1]].forEach(([u,k])=>e.put(u,5.8,()=>{const a=e.at(u,5.8),b=e.at(u+k*1.1,5.8);rod(T_,[...a,GZ],[...a,GZ+118],5,"#59627a");rod(T_,[...a,GZ+116],[...b,GZ+116],4,"#59627a");const m=e.at(u+k*1.1,5.2),n=e.at(u+k*1.1,6.4);poly(T_,[iso(...m,GZ+140),iso(...n,GZ+140),iso(...n,GZ+104),iso(...m,GZ+104)],nt("#f4f6ee",.06));disc(T_,...e.at(u+k*1.4,5.8),GZ+108,9,"#ff7a2e",.4)}));[[.4,4.6,"#c8322f"],[4.4,6.6,"#f0bd3e"],[-3.4,6.4,"#e7edf4"],[7.4,4.4,"#c8322f"]].forEach(([u,t,c],i)=>e.put(u,t,()=>local(...e.at(u,t),nt(c,.06))));[-8.6,12.4].forEach((u,i)=>{e.tree(u,3,i);e.tree(u,8,i+1)});[-6.8,11.4].forEach(u=>e.lamp(u,2.6))},
 gridiron(e){const{s,L}=e,w=nt("#f4f6ee",.12);s(-40,1.7,50,60,nt(mix(L.ground[0],.02)));for(let i=0;i<10;i++)s(-9+i*2.2,2.3,-6.8+i*2.2,10,nt(i%2?"#3f8a4c":"#479556",.2));[[-9,-6.8],[10.8,13]].forEach(([a,b])=>s(a,2.3,b,10,nt(ROOM.key,.1)));for(let i=0;i<9;i++)s(-6.84+i*2.2,2.3,-6.74+i*2.2,10,w);s(-9,2.3,13,2.42,w);s(-9,9.9,13,10,w);for(let u=-6.6;u<10.8;u+=.44)[4.6,7.6].forEach(t=>s(u,t,u+.07,t+.24,w));
  [-9.2,13.2].forEach(u=>e.put(u,6.2,()=>{const c="#f0c93e",a=e.at(u,6.15),m=e.at(u,4.9),n=e.at(u,7.4);rod(T_,[...a,GZ],[...a,GZ+22],4,c);rod(T_,[...m,GZ+22],[...n,GZ+22],3,c);[m,n].forEach(q=>rod(T_,[...q,GZ+22],[...q,GZ+66],3,c))}));[[5,5.4],[8.2,3.6]].forEach(([u,t],i)=>e.put(u,t,()=>local(...e.at(u,t),nt(i%2?"#e7edf4":ROOM.glow,.08),nt(i%2?"#c8322f":ROOM.key,.06))));[-10.6,1.8,14.4].forEach(u=>e.lamp(u,2))},
 rink(e){const{s}=e;s(-40,1.7,50,60,nt("#dbe6f1",.24));s(-6.6,2.3,11.2,9,nt("#f4f8fc",.12));s(-6.3,2.6,10.9,8.7,nt("#b4d8ec",.2));for(let i=0;i<22;i++){const u=-6+(i*3.1)%15.6,t=2.9+(i*1.7)%5.4;s(u,t,u+1.1,t+.06,nt("#eef7fc",.1))}s(2.2,2.6,2.36,8.7,nt("#c8322f",.12));[-2.6,7].forEach(u=>s(u,2.6,u+.14,8.7,nt("#335ea8",.12)));const o=iso(...e.at(2.3,5.6),GZ);T_.strokeStyle=nt("#c8322f",.12);T_.lineWidth=2;T_.beginPath();T_.ellipse(o[0],o[1],30,15,0,0,7);T_.stroke();
  [[-5.8,1],[10.2,-1]].forEach(([u])=>e.put(u,5.8,()=>{const[x,y,w,d]=e.box(u,5.1,.6,1.2);[[0,0],[w,d],[0,d],[w,0]].forEach(([a,b])=>rod(T_,[x+a,y+b,GZ],[x+a,y+b,GZ+34],3,"#c8322f"));rod(T_,[x,y+d,GZ+34],[x+w,y+d,GZ+34],3,"#c8322f");rod(T_,[x+w,y,GZ+34],[x+w,y+d,GZ+34],3,"#c8322f")}));["#c8322f","#335ea8","#2f7d4a","#e6a21f","#e65c7a","#24808a"].forEach((c,i)=>{const u=-4.4+i*2.6,t=3.4+(i*1.9)%4.6;e.put(u,t,()=>local(...e.at(u,t),nt(c,.08),nt(i%2?"#f4f6ee":c,.1)))});[-8,.6,9.4].forEach(u=>e.lamp(u,2));[-9,-5,0,5,9.6,13].forEach((u,i)=>e.tree(u,10+(i%2),i))},
 creek(e){const{s,L}=e,c=L.snow?"#8fbcd2":"#3f8fa8";s(-40,1.7,50,60,nt(mix(L.ground[0],.02)));for(let i=-16;i<22;i+=.5){const t=4.6+Math.sin(i*.45)*1.1;s(i,t-.25,i+.52,t+2.25,nt("#8a8578",.24));s(i,t,i+.52,t+2,nt(c,.22));if(i%2===0)s(i,t+.6+(i%3)*.2,i+.7,t+.7+(i%3)*.2,nt("#e4f3f8",.2))}[[-7.6,4],[-3.4,6.6],[-1.2,3.6],[6.4,6.9],[8,4.2],[12,6.6]].forEach(([u,t],i)=>e.put(u,t,()=>{const[a,b]=iso(...e.at(u,t),GZ),k=nt(i%2?"#8a8f9a":"#767b86",.16);T_.fillStyle=k;T_.beginPath();T_.ellipse(a,b-4,13+i%3*3,9,0,0,7);T_.fill();T_.fillStyle=mix(k,.2);T_.beginPath();T_.ellipse(a-3,b-8,8,4,0,0,7);T_.fill()}));
  e.put(3,7,()=>{for(let i=0;i<8;i++){const[x,y,w,d]=e.box(2,3+i*.62,1.7,.5);ob(T_,x,y,w,d,GZ+3+Math.sin((i+.5)/8*Math.PI)*12,3,nt("#a07850",.14))}[2,3.7].forEach(u=>{for(let i=0;i<7;i++){const z=k=>GZ+17+Math.sin((k+.5)/8*Math.PI)*12;rod(T_,[...e.at(u,3.2+i*.62),z(i)],[...e.at(u,3.82+i*.62),z(i+1)],2.4,nt("#7a5033",.1))}})});[[-9,2.6],[-6,7.8],[-4.6,2.4],[-1,8.4],[1,2.5],[5.4,2.6],[5.8,8.6],[9.6,2.6],[10.4,8.2],[13,3]].forEach(([u,t],i)=>e.tree(u,t,i));[-2.6,7.4].forEach(u=>e.lamp(u,2.4))},
 desert(e){const{s,L}=e,d=nt(L.ground[0],.3);s(-40,1.7,50,60,d);for(let i=-16;i<22;i+=.5){const t=4+Math.sin(i*.4)*.8;s(i,t,i+.52,t+1.2,mix(d,.13))}for(let i=0;i<60;i++)s(-13+(i*2.9)%31,2+(i*1.13)%9,-12.8+(i*2.9)%31,2.12+(i*1.13)%9,mix(d,i%3?-.2:.2));[[-8.4,3],[-5.6,7],[-2,2.7],[1.6,7.4],[4.6,2.9],[7.6,6.6],[10.6,3],[13,7]].forEach(([u,t],i)=>e.put(u,t,()=>grow(...e.at(u,t),i%2?1.4:1.7,()=>i%2?YARDS.agave(T_,...e.at(u,t)):TREES.cactus(T_,...iso(...e.at(u,t),GZ)))()));
  [[-4,5.6],[3.4,5.4],[9,8.4]].forEach(([u,t],i)=>e.put(u,t,()=>{const[a,b]=iso(...e.at(u,t),GZ),k=nt("#b8643c",.22);poly(T_,[[a-24,b],[a-15,b-15],[a+3,b-19],[a+14,b-8],[a+22,b+2],[a,b+8]],k);poly(T_,[[a+3,b-19],[a+14,b-8],[a+22,b+2],[a,b+8]],mix(k,-.25))}));e.put(.6,3.4,grow(...e.at(.7,3.1),1.5,()=>{const[x,y,w,d]=e.box(-.4,2.6,2.3,1);ob(T_,x,y,w,d,GZ+8,9,nt("#8a5a34",.14));[[.2,d],[w-.2,d]].forEach(([a,b])=>{const p=iso(x+a,y+b,GZ+8);T_.strokeStyle=nt("#5a3a20",.1);T_.lineWidth=2.6;T_.beginPath();T_.ellipse(p[0],p[1],8,9,0,0,7);T_.stroke()})}));e.fence(5.4,14,2.4);[-6.6,9.15].forEach(u=>e.lamp(u,1.95))}};
/* behind the bar. The back wall hides everything nearer than y -5.4 */
const BEHINDS={
 main(t){t.slab(-40,-6.6,50,-3.2,t.road);[[-9,4,112],[-4.8,3.6,96],[-1,4.2,124],[3.4,3.8,100],[7.4,4.4,118],[12,4,98]].forEach((a,i)=>t.shop(...a,i));[-6,-1.4,3,7.2,11.6,15.2].forEach((x,i)=>i%2?t.lamp(x,-7.5):t.tree(x,-7.6,i))},
 el(t){t.slab(-40,-8.6,50,-3.2,t.road);[[-9,4,132],[-4.8,3.6,116],[-1,4.2,150],[3.4,3.8,128],[7.4,4.4,146],[12,4,120],[16.4,4,140]].forEach((a,i)=>t.shop(...a,i%6));for(let x=-9;x<24;x+=3)t.add(x+3,-6.4,()=>{const c="#3f4a5c",z=GZ+56;[-7.9,-6.5].forEach(y=>{ob(T_,x+1.4,y,.22,.22,GZ,56,c);});rod(T_,[x+1.5,-6.4,GZ+34],[x+2.9,-6.4,z],2.4,c);rod(T_,[x+1.5,-6.4,GZ+34],[x+.1,-6.4,z],2.4,c);ob(T_,x,-8.1,3,2,z,6,c);if(x>1&&x<13)railCar(T_,x+.06,-7.8,2.88,1.3,24,nt("#aab4c2",.14),true,z+6);else[-7.6,-6.8].forEach(y=>rod(T_,[x,y,z+7],[x+3,y,z+7],1.6,"#c9ced6"))})},
 homes(t){const L=t.L,w=["#e6dcc6","#8fa8bc","#d9b48c","#b9654a","#a9b59a","#e2e6ea"],r=L.snow?"#eef4fa":"#5b5f6b";t.slab(-40,-5.8,50,-3.2,t.walk);[-10,-5,0,5,10,15,20].forEach((x,i)=>{const y=-13+(i%2)*.9,c=nt(w[i%6],.18),h=34+(i%3)*8;t.slab(x+1.2,y+3.4,x+1.9,-5.6,nt("#b9ad98",.24));t.add(x+3,y+3.4,()=>{gable(T_,x,y,3.1,3.4,h,26,c,nt(i%2&&!L.snow?"#7a4438":r,.2));const Y=y+3.4,F=(a,b,u,v,k)=>poly(T_,[iso(x+a,Y,GZ+v),iso(x+b,Y,GZ+v),iso(x+b,Y,GZ+u),iso(x+a,Y,GZ+u)],k);F(1.2,1.9,0,22,nt(["#c8322f","#2f7d4a","#335ea8"][i%3],.1));[[.3,.95],[2.15,2.8]].forEach(([a,b])=>{F(a-.06,b+.06,9,25,nt("#f4f1e6",.1));F(a,b,11,23,"#ffd27a")});F(1.2,1.9,h+2,h+13,"#ffd27a");for(let k=0;k<2;k++)poly(T_,[iso(x+3.1,y+1.1+k*1.4,GZ+25),iso(x+3.1,y+.5+k*1.4,GZ+25),iso(x+3.1,y+.5+k*1.4,GZ+11),iso(x+3.1,y+1.1+k*1.4,GZ+11)],"#ffd27a");ob(T_,x+.3,Y,2.5,.8,GZ,4,nt("#a07850",.16));[.35,2.65].forEach(a=>rod(T_,[x+a,Y+.75,GZ+4],[x+a,Y+.75,GZ+27],2.2,nt("#f4f1e6",.1)));poly(T_,[iso(x+.1,Y,GZ+33),iso(x+3,Y,GZ+33),iso(x+3,Y+.95,GZ+26),iso(x+.1,Y+.95,GZ+26)],nt(r,.2));ob(T_,x+2.3,y+1,.4,.4,GZ+h+8,18,nt("#8c4a3c",.2))});t.tree(x+4,y+2.4,i);if(i%2)t.tree(x-.4,-6.9,i+1)});t.fence(-12,24,-6)},
 woods(t){const L=t.L;t.slab(-40,-7.2,50,-6,nt(L.snow?"#c3cdd9":"#a8845c",.24));for(let i=0;i<58;i++){const x=-9+(i*5.3)%33,y=-8-(i*3.1)%10;if((x<4.4||x>9)&&(x<14||x>18)||y<-12.6)t.tree(x,y,i)}[[5,-11.6,"#8a5a34"],[14.6,-11.8,"#7d5336"]].forEach(([x,y,c])=>t.add(x+2.8,y+3,()=>{const b=nt(c,.2);gable(T_,x,y,2.8,3,28,24,b,L.snow?"#e6eef7":nt("#4a5a48",.2));for(let i=1;i<6;i++)rod(T_,[x,y+3,GZ+i*4.6],[x+2.8,y+3,GZ+i*4.6],1,mix(b,-.3));const F=(a,d,u,v,k)=>poly(T_,[iso(x+a,y+3,GZ+v),iso(x+d,y+3,GZ+v),iso(x+d,y+3,GZ+u),iso(x+a,y+3,GZ+u)],k);F(1.7,2.3,0,20,"#ffc766");F(.4,1.2,8,20,"#ffd27a");ob(T_,x+.4,y+.6,.45,.45,GZ+34,24,nt("#8a8f9a",.14));const p=iso(x+.6,y+.8,GZ+64);[[0,0,6],[5,-10,8],[13,-21,10]].forEach(([i,j,r])=>{T_.fillStyle="#c9d2de30";T_.beginPath();T_.arc(p[0]+i,p[1]+j,r,0,7);T_.fill()})}));[1,11.6].forEach(x=>t.lamp(x,-6.6))},
 fields(t){const L=t.L,k=L.snow?"#e4ecf5":"#c9ad58";t.slab(-40,-7.4,50,-5.8,nt(L.snow?"#c3cdd9":"#a8845c",.24));for(let y=-7.8;y>-24;y-=.9)t.slab(-40,y-.45,50,y,nt(mix(k,-.16),.24));t.add(8.4,-10,()=>{const x=4.6,y=-14,c=nt("#a8382c",.18);gable(T_,x,y,4,4,42,34,c,L.snow?"#eef4fa":nt("#5b5f6b",.2));const F=(a,b,u,v,q)=>poly(T_,[iso(x+a,y+4,GZ+v),iso(x+b,y+4,GZ+v),iso(x+b,y+4,GZ+u),iso(x+a,y+4,GZ+u)],q);F(1.1,2.9,0,28,nt("#f0e6d2",.1));F(1.25,2.75,0,26,mix(c,-.15));rod(T_,[x+1.25,y+4,GZ],[x+2.75,y+4,GZ+26],2,nt("#f0e6d2",.1));rod(T_,[x+2.75,y+4,GZ],[x+1.25,y+4,GZ+26],2,nt("#f0e6d2",.1));F(1.6,2.4,44,58,"#ffd27a")});
  [[10.4,-11.6,86],[11.9,-12.2,70]].forEach(([x,y,h])=>t.add(x+1,y+1,()=>{const[a,b]=iso(x,y,GZ),c=nt("#c3cad4",.16);T_.fillStyle=c;T_.fillRect(a-17,b-h,34,h);T_.fillStyle=mix(c,-.22);T_.fillRect(a+4,b-h,13,h);T_.beginPath();T_.ellipse(a,b,17,8,0,0,Math.PI);T_.fill();for(let z=12;z<h;z+=14){T_.fillStyle="#0002";T_.fillRect(a-17,b-z,34,1.6)}T_.fillStyle=nt("#8c332a",.1);T_.beginPath();T_.ellipse(a,b-h,18,17,0,Math.PI,7);T_.fill()}));
  t.add(17,-9,()=>{const x=15,y=-12,w=nt("#f4f1e6",.12);gable(T_,x,y,2.8,3,34,24,w,L.snow?"#eef4fa":nt("#4a5a48",.2));[.4,1.8].forEach(a=>poly(T_,[iso(x+a,y+3,GZ+24),iso(x+a+.6,y+3,GZ+24),iso(x+a+.6,y+3,GZ+10),iso(x+a,y+3,GZ+10)],"#ffd27a"))});[[-5.8,-10.8],[-3,-9.2],[-.4,-11],[9.2,-9.4]].forEach(([x,y])=>t.add(x+1,y+.4,()=>YARDS.hay(T_,x,y)));t.fence(-12,24,-7.6);[2.6,13.6,19.4].forEach((x,i)=>t.tree(x,-9,i))},
 harbor(t){const c=t.sea;t.slab(-40,-50,50,-6.4,nt(c,.28));t.slab(-40,-6.4,50,-4.4,nt("#a07850",.16));for(let i=0;i<46;i++){const x=-12+(i*4.3)%36,y=-7-(i*2.7)%14;t.slab(x,y,x+1,y+.12,nt("#d8f0f8",.25))}[-3,5,13,21].forEach((x,i)=>{t.slab(x,-14.5,x+.9,-6.4,nt("#a88a60",.16));for(let k=0;k<13;k++)t.slab(x,-14.4+k*.62,x+.9,-14.33+k*.62,nt("#6b4f34",.2));[[-1.7,-9.6],[1.5,-9.2],[-1.7,-13],[1.5,-12.8]].forEach(([a,y],n)=>t.add(x+a+1,y+2.4,()=>{const X=x+a,k=["#e7edf4","#335ea8","#c8322f","#2f7d4a","#e6a21f"][(i*2+n)%5];hull(T_,X,y,1,2.4,9,nt(k,.12));const p=iso(X+.5,y+1.2,GZ+9);if((i+n)%2){limb(T_,p[0],p[1],p[0],p[1]-74,2,"#c9a27a");poly(T_,[[p[0]+2,p[1]-70],[p[0]+2,p[1]-8],[p[0]+26,p[1]-8]],nt("#f4f1e6",.1))}else ob(T_,X+.2,y+.5,.6,.9,GZ+9,14,nt("#f4f1e6",.1))}))});
  [[8.2,"#c8322f"],[15.8,"#335ea8"]].forEach(([x,k])=>t.add(x+2.6,-6.2,()=>{const c=nt(k,.2);ob(T_,x-.1,-9.4,2.9,3,GZ-2,8,nt("#6b4f34",.2));gable(T_,x,-9.2,2.7,2.7,30,22,c,nt("#5b5f6b",.2),GZ+6);[.4,1.6].forEach(a=>poly(T_,[iso(x+a,-6.5,GZ+30),iso(x+a+.6,-6.5,GZ+30),iso(x+a+.6,-6.5,GZ+17),iso(x+a,-6.5,GZ+17)],"#ffd27a"))}));[1,11.6].forEach(x=>t.lamp(x,-5.9))},
 stadium(t){const c1=ROOM.key,c2=ROOM.glow;t.slab(-40,-10.4,50,-5.8,nt("#3f8a4c",.2));for(let i=0;i<14;i++)if(i%2)t.slab(-6+i*2,-10.2,-4+i*2,-6,nt("#479556",.2));for(let x=-6;x<24;x+=2)t.slab(x,-10.2,x+.1,-6,nt("#f4f6ee",.12));t.slab(-8,-6.1,24,-6,nt("#f4f6ee",.12));
  t.add(14,-10.6,()=>{for(let i=6;i>=0;i--){const y=-11.4-i*.8,h=20+i*15;ob(T_,-2,y,21,.8,GZ,h,nt("#8a8f9a",.3));for(let k=0;k<86;k++){const[a,b]=iso(-1.8+k*.24,y+.5,GZ+h);T_.fillStyle=nt([c1,c2,"#f4f6ee",c1,"#a86f45"][(k*7+i*5+k*i)%5],.16);T_.fillRect(a-2.4,b-7,5,7)}}[[2,-15.8],[17,-15.8]].forEach(([x,y])=>{rod(T_,[x,y,GZ+90],[x,y,GZ+178],4,"#8a93a3");const p=iso(x,y,GZ+178);T_.fillStyle="#2a2e37";T_.fillRect(p[0]-25,p[1]-22,50,24);for(let i=0;i<4;i++)for(let j=0;j<2;j++){T_.fillStyle="#fff6d8";T_.fillRect(p[0]-21+i*11.4,p[1]-19+j*10,8,7)}glow(T_,p[0],p[1]-10,96,"255,244,210",.5)})});
  [18.2].forEach(x=>t.add(x,-7,()=>{const c="#f0c93e";rod(T_,[x,-8,GZ],[x,-8,GZ+22],4,c);rod(T_,[x,-9.2,GZ+22],[x,-6.8,GZ+22],3,c);[-9.2,-6.8].forEach(y=>rod(T_,[x,y,GZ+22],[x,y,GZ+70],3,c))}));[[4,-8],[6,-7.4],[8,-8.6],[8.8,-7.2],[11,-8]].forEach(([x,y],i)=>t.add(x,y,()=>walker(T_,x,y,nt(i%2?c1:"#e7edf4",.06),nt(i%2?c2:"#c8322f",.06))))},
 square(t){const L=t.L,cl=L.tree==="cactus";t.slab(-40,-12,50,-5.6,nt(cl?"#c9a888":mix(L.ground[0],.05),.3));[-2,6.6,15].forEach(x=>t.slab(x,-12,x+1.2,-5.6,nt("#b9ad98",.22)));t.slab(-40,-13,50,-12,t.walk);
  t.shop(-7,4,104,0,-17.4);t.shop(-2.6,4.4,92,1,-17.4);t.shop(12.4,4.2,96,2,-17.4);t.shop(17,4.2,110,3,-17.4);t.add(8,-14.4,()=>{const x=3.2,y=-17,w=8,d=3.6,Y=y+d,c=nt(cl?"#d9a273":"#d9cdb4",.16),F=(a,b,u,v,k)=>poly(T_,[iso(x+a,Y,GZ+v),iso(x+b,Y,GZ+v),iso(x+b,Y,GZ+u),iso(x+a,Y,GZ+u)],k);ob(T_,x,y,w,d,GZ,58,c);for(let i=0;i<8;i++)if(i<3||i>4)[8,33].forEach(z=>F(.3+i,.8+i,z,z+16,"#ffd27a"));ob(T_,x+2.6,Y,2.8,.8,GZ,5,mix(c,.1));for(let i=0;i<4;i++)ob(T_,x+2.7+i*.8,Y+.5,.22,.22,GZ+5,40,mix(c,.14));poly(T_,[iso(x+2.4,Y+.8,GZ+46),iso(x+5.6,Y+.8,GZ+46),iso(x+4,Y+.8,GZ+66)],mix(c,.12));F(3.6,4.4,5,30,nt("#5a3a24"));ob(T_,x+3.2,y+1,1.6,1.6,GZ+58,34,mix(c,.06));const p=iso(x+4,y+1.8,GZ+92);T_.fillStyle=nt(cl?"#24a0a8":"#c9a24a",.1);T_.beginPath();T_.ellipse(p[0],p[1],27,25,0,Math.PI,7);T_.fill();limb(T_,p[0],p[1]-24,p[0],p[1]-44,2,"#e7edf4");poly(T_,[[p[0],p[1]-44],[p[0]+15,p[1]-40],[p[0],p[1]-35]],"#c8322f");const q=iso(x+4,y+2.6,GZ+76);T_.fillStyle="#fff1cf";T_.beginPath();T_.arc(q[0]-6,q[1],8,0,7);T_.fill();limb(T_,q[0]-6,q[1],q[0]-6,q[1]-6,1.6,"#241c2c")});
  t.add(10,-8,()=>{const x=9.4,y=-9.6;ob(T_,x,y,2,2,GZ,6,nt("#e7edf4",.14));[[0,0],[1.85,0],[0,1.85],[1.85,1.85]].forEach(([a,b])=>ob(T_,x+a,y+b,.15,.15,GZ+6,28,nt("#f4f1e6",.08)));const p=iso(x+1,y+1,GZ+34);glow(T_,p[0],p[1]+18,40,"255,215,150",.4);poly(T_,[iso(x-.2,y+2.2,GZ+34),iso(x+2.2,y+2.2,GZ+34),iso(x+1,y+1,GZ+58)],nt("#8c332a",.12));poly(T_,[iso(x+2.2,y+2.2,GZ+34),iso(x+2.2,y-.2,GZ+34),iso(x+1,y+1,GZ+58)],nt("#6b2620",.14))});[-4,.6,3.6,13.2,17.4].forEach((x,i)=>t.tree(x,-8+(i%2)*-2,i));[-1,5.6,14].forEach(x=>t.lamp(x,-6.6))}};
let OVER=[];
// The town is painted at the room's own resolution, so both are equally sharp.
function outside(g){const k=sc*dpr,lay=()=>{const c=document.createElement("canvas");c.width=bg.width;c.height=bg.height;const q=c.getContext("2d");q.setTransform(k,0,0,k,MX*k,MY*k);return[c,q]},a=lay(),b=lay();town(g,a[1],b[1]);OVER=[a[0],b[0]]}
const over=(g,c)=>{g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,Math.round((cx-MX*sc)*dpr),Math.round((cy-MY*sc)*dpr));g.restore()};
let T_=null;
function town(g,mid,fore){T_=g;LOCALS=[];const L=land(),[behind,ahead,beside]=TOWNS[ROOM.name]||TOWNS[''];let s=23;const rn=()=>(s=(s*16807)%2147483647)/2147483647;
 const slab=(a,b,c,d,k,z=GZ)=>poly(g,[iso(a,b,z),iso(c,b,z),iso(c,d,z),iso(a,d,z)],k);
 // lawns and mown stripes
 g.fillStyle=nt(L.ground[0]);g.fillRect(-MX-4,-MY-4,W+2*MX+8,H+2*MY+8);
 for(let i=-40;i<40;i+=2)slab(i,-40,i+1,50,nt(mix(L.ground[0],.05)));
 for(let i=0;i<520;i++){const p=iso(-24+rn()*60,-24+rn()*60,GZ);g.fillStyle=nt(L.ground[1][rn()<.12?0:rn()<.5?1:2]);g.fillRect(p[0],p[1],3.2,1.7)}
 // streets on every side of the bar
 const wk=L.walk||(L.snow?"#c3cdd9":"#a9a39a"),walk=nt(wk),joint=nt(mix(wk,-.18)),road=nt("#4a4f5a",.42);
 // campus paths
 const path=nt("#c9a27a");if(L.mark==="campus"||L.mark==="farm"||L.mark==="grove"){slab(-14,3.2,-1.6,4.3,path);slab(-7.2,-1.6,-6.2,RD,path)}
 const it=[];let tier=0;const add=(x,y,f)=>it.push([x+y,f,tier]),near=(t,f)=>{tier=t<5.7?1:2;f();tier=0};
 const treeAt=(x,y,k)=>()=>{const[a,b]=iso(x,y,GZ);TREES[L.tree](T_,a,b,nt(L.leaf[["#4f9a52","#d98a3a","#c9a23a"].indexOf(k)]||k,.22),x,y)},tree=(x,y,k)=>add(x,y,treeAt(x,y,k));
 const lampAt=(x,y)=>()=>{const[a,b]=iso(x,y,GZ);glow(T_,a,b,80,"255,205,130",.38,.5);T_.fillStyle="#141822";T_.fillRect(a-1.6,b-52,3.2,52);T_.fillRect(a-4,b-3,8,3.2);T_.fillStyle="#defa10";T_.fillRect(a+2,b-42,9,15);T_.fillStyle="#10140a";T_.fillRect(a+4.5,b-37,4,5);T_.fillStyle="#fff1cf";T_.fillRect(a-5,b-61,10,9);T_.fillStyle="#141822";T_.fillRect(a-6.5,b-64,13,3.2);glow(T_,a,b-56,34,"255,205,130",.6)},lamp1=(x,y)=>add(x,y,lampAt(x,y));
 const bench=(x,y)=>add(x,y,()=>{box(g,x,y,1.1,.35,GZ,7,nt("#a06d42"),nt("#6b4226"),nt("#4f311c"));box(g,x,y,1.1,.1,GZ+7,8,nt("#b27c4d"),nt("#7a4e2d"),nt("#5c3a20"))});
 // a shop: brick front, lit windows, striped awning and a sign
 const shop=(x,w,h,n,y=-13)=>add(x+w-9,y+4,()=>{const[brick,aw,name]=L.shops[n],d=4.2,Y=y+d,b=nt(brick);box(g,x,y,w,d,GZ,h,nt(L.snow?"#dfe8f2":"#5b5f6b"),b,mix(b,-.3));flat(g,{x,y,w,d},GZ+h,nt(L.snow?"#f1f6fb":"#454955"),.22);box(g,x+.6,y+1,1,.9,GZ+h,12,nt("#9aa1b0"),nt("#7a808e"),nt("#5b5f6b"));
  const F=(a,b1,z,t,c)=>poly(g,[iso(x+a,Y,GZ+t),iso(x+b1,Y,GZ+t),iso(x+b1,Y,GZ+z),iso(x+a,Y,GZ+z)],c);
  F(0,w,h-5,h,mix(b,.25));F(.15,w-.15,48,66,nt("#1d2230",.1));onRight(g,0,0,()=>{});{const[a,c]=iso(x+w/2,Y,GZ+51);g.save();g.transform(1,.5,0,1,a,c);fit(g,name,0,0,w*TW-16,20,"#ffe9b0","center");g.restore()}
  F(.25,w*.62,6,34,"#ffd98c");F(w*.3,w*.34,6,34,mix(b,-.3));F(w*.7,w-.35,0,34,nt("#3a2112"));F(w*.75,w-.52,14,30,"#ffc766");
  for(let i=0,n=Math.floor(w/1.15);i<n;i++){const a=.35+i*(w-.4)/n;for(let z=74;z<h-18;z+=28){F(a-.06,a+.66,z-3,z,mix(b,.35));F(a,a+.6,z,z+18,rn()<.6?"#ffd27a":nt("#2a3550",.1));F(a+.27,a+.33,z,z+18,mix(b,-.2))}}
  for(let i=0,n=Math.round(w*2);i<n;i++){const a=i*w/n,e=(i+1)*w/n;poly(g,[iso(x+a,Y,GZ+46),iso(x+e,Y,GZ+46),iso(x+e,Y+.75,GZ+36),iso(x+a,Y+.75,GZ+36)],i%2?"#efe6d2":aw)}
  const[p,q]=iso(x+w*.4,Y+1.2,GZ);glow(g,p,q,60,"255,200,110",.3,.5)});
 // the three sides: ground first, back to front, then what stands on it
 const HUE=["#4f9a52","#d98a3a","#c9a23a"],sea=L.mark==="bayou"?"#4a7a5c":L.mark==="riverboat"?"#4a7f94":L.tree==="palm"?"#2f9ab0":"#2f7fa8";
 const fenceAt=(at,u0,u1,t)=>{const c=nt(L.snow||L.mark==="paddock"||behind==="homes"?"#f4f1e6":"#a07850",.12);for(let u=u0;u<u1;u+=1.5)add(...at(u,t),()=>{const p=at(u,t),q=at(u+1.5,t);rod(T_,[...p,GZ],[...p,GZ+28],3,c);[12,23].forEach(z=>rod(T_,[...p,GZ+z],[...q,GZ+z],2,c))})};
 const truck=ahead==="road"&&beside==="road"||ROOM.name==='BIG EAST';
 const edge=front=>{const at=(u,t)=>front?[u,RD+t]:[RW+t,u];return{front,at,L,sea,road,joint,truck,cross:front?12.6:8.4,s:(a,b,c,d,k)=>front?slab(a,RD+b,Math.min(c,front&&beside==="road"&&ahead!=="road"?RW+1.7:50),RD+d,k):slab(RW+b,Math.max(a,beside==="road"&&(behind==="main"||behind==="el")?-40:-1.6),RW+d,c,k),box:(u,t,w,d)=>front?[u,RD+t,w,d]:[RW+t,u,d,w],
  put:(u,t,f)=>{if(front||u>-1.3)near(t,()=>add(...at(u,t),f))},tree(u,t,i){this.put(u,t,grow(...at(u,t),1.6,treeAt(...at(u,t),HUE[i%3])))},lamp(u,t){t=Math.max(t,2.45);this.put(u,t,grow(...at(u,t),1.5,lampAt(...at(u,t))))},fence:(a,b,t)=>near(t,()=>fenceAt(at,front?a:Math.max(a,-1.2),b,t)),
  pave(a,b,c,two){const e=this,k=nt(c,.2);e.s(-40,a,50,b,k);for(let i=-14;i<22;i++)for(let j=0;j<Math.min(b-a,9);j++)if((i+j)%2)e.s(i,a+j,i+1,Math.min(b,a+j+1),mix(k,two?.1:-.07))}}};
 slab(-40,-8.3,50,-1.6,walk);BEHINDS[behind]({slab,add,L,sea,road,walk,shop,lamp:lamp1,tree:(x,y,i)=>tree(x,y,HUE[i%3]),fence:(a,b,y)=>fenceAt((u,t)=>[u,t],a,b,y)});
 // a street runs on through the corner; water, sand and grass do not
 const wet=/quay|beach|boardwalk/.test(ahead),sides=[()=>{if(ahead==="road")slab(-40,RD,50,RD+6.6,walk);EDGES[ahead](edge(true))},()=>{if(beside==="road")slab(RW,-8.3,RW+6.6,50,walk);EDGES[beside](edge(false))}];(wet||beside!=="road"?sides.reverse():sides).forEach(f=>f());
 if(ahead==="road"&&beside==="road")slab(RW-1,RD+1.7,RW+7,RD+5,road);if(beside==="road"&&(behind==="main"||behind==="el"))slab(RW-1,-6.6,RW+7,-3.2,road);
 slab(-1.6,-1.6,RW+1.7,RD+1.7,walk);for(let i=-1;i<RW+2;i++)slab(i,RD,i+.06,RD+1.7,joint);for(let i=-1;i<RD+2;i++)slab(RW,i,RW+1.7,i+.06,joint);
 // campus hall and clock tower, or the conference's own landmark
 if(MARKS[L.mark])MARKS[L.mark](g,add,slab,L);else{
 add(-9,2,()=>{const x=-13,y=-4,w=4.6,d=6.4,h=62,b=nt("#a8543f"),X=x+w,Y=y+d;box(g,x,y,w,d,GZ,h,b,b,mix(b,-.22));const m=x+w/2,z=GZ+h;poly(g,[iso(x,Y,z),iso(X,Y,z),iso(m,Y,z+38)],mix(b,.1));poly(g,[iso(X+.2,y-.1,z-3),iso(X+.2,Y+.2,z-3),iso(m,Y+.2,z+40),iso(m,y-.1,z+40)],nt("#4f6a7d"));
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){const a=y+.4+i*1.02,q=GZ+8+j*26;poly(g,[iso(X,a+.62,q+17),iso(X,a,q+17),iso(X,a,q),iso(X,a+.62,q)],rn()<.6?"#ffd27a":nt("#2a3550",.1))}});
 add(-6.6,7.6,()=>{const x=-9.2,y=5.2,w=1.8,h=112,b=nt("#a8543f"),X=x+w,Y=y+w;box(g,x-.25,y-.25,w+.5,w+.5,GZ,16,nt("#d6c7a8"),nt("#c2b290"),nt("#988a6d"));box(g,x,y,w,w,GZ+16,h,b,mix(b,.05),mix(b,-.25));box(g,x-.12,y-.12,w+.24,w+.24,GZ+16+h,6,nt("#d6c7a8"),nt("#d6c7a8"),nt("#a89878"));
  const z=GZ+22+h,t=iso(x+w/2,y+w/2,z+44);poly(g,[iso(x-.12,Y+.12,z),iso(X+.12,Y+.12,z),t],nt("#5f8294"));poly(g,[iso(X+.12,Y+.12,z),iso(X+.12,y-.12,z),t],nt("#3f5b6b"));
  [[1,x+w/2,Y,.5],[0,X,y+w/2,-.5]].forEach(([k,i,j,sk])=>{const p=iso(i,j,GZ+h-6);g.save();g.transform(1,sk,0,1,p[0],p[1]);g.fillStyle="#3a2112";g.beginPath();g.arc(0,0,15,0,7);g.fill();g.fillStyle="#fff1cf";g.beginPath();g.arc(0,0,12.5,0,7);g.fill();limb(g,0,0,0,-9,2.4,"#241c2c");limb(g,0,0,6,3,2.4,"#241c2c");g.restore();for(let v=0;v<2;v++){const a=k?iso(i,j,GZ+30+v*28):iso(i,j,GZ+30+v*28);g.fillStyle="#ffd27a";g.fillRect(a[0]-3,a[1]-14,6,14)}});const c=iso(X,Y,GZ+h-6);glow(g,c[0],c[1],60,"255,225,150",.3)})}
 // trees, lamps and benches
 [[-3.2,-.6,"#4f9a52"],[-3,2.2,"#d98a3a"],[-3.1,6,"#4f9a52"],[-3.4,9.4,"#c9a23a"],[-5,-1.6,"#c9a23a"],[-5.2,5.6,"#4f9a52"],[-5.4,9.3,"#d98a3a"],[-10.5,9.5,"#4f9a52"],[-13,7,"#d98a3a"],[-8.2,10,"#c9a23a"],[-12,10.8,"#4f9a52"]].filter(a=>L.mark==="campus"||a[0]>-3.3&&a[1]<(L.mark==="bridge"?5:8)).forEach(a=>tree(...a));lamp1(-4.4,2.7);lamp1(-3.2,7.6);
 if(YARDS[L.yard]&&!/dirt|market|court|plaza|gridiron|rink/.test(ahead)&&!wet)[[/rail|park/.test(ahead)?-5.2:-3,ahead==="road"?9.4:9.2],[ahead==="rail"?4.6:6.4,ahead==="road"?9.6:9.4]].forEach(([u,t],i)=>near(t,()=>add(u+.5,RD+t+.5,grow(u+.5,RD+t+.5,{snowman:1.35,corn:1.8,surfsign:2,hydrant:1.4,cannon:1.5,agave:1.4,leafpile:1.4}[L.yard]||1,()=>YARDS[L.yard](T_,u,RD+t,i)))));
 if(truck)near(4,()=>add(RW+4,1,()=>{const x=RW+3.5,y=3.4;box(T_,x,y,1.35,3.1,-8,62,nt("#f4f1e6",.15),nt("#e6dfcb",.2),nt("#bfb79f",.2));box(T_,x+.08,y+3.1,1.2,.8,-8,38,nt("#c8322f",.15),nt("#8fb3d0",.3),nt("#8c2a28",.2));const X=x+1.35;poly(T_,[iso(X,y+2.6,38),iso(X,y+.5,38),iso(X,y+.5,16),iso(X,y+2.6,16)],"#ffd98c");for(let i=0;i<6;i++)poly(T_,[iso(X,y+.45+(i+1)*.37,46),iso(X,y+.45+i*.37,46),iso(X+.55,y+.45+i*.37,37),iso(X+.55,y+.45+(i+1)*.37,37)],i%2?"#efe6d2":"#c8322f");[[x+.7,y+3.9],[x+1.35,y+.6],[x+1.35,y+2.9]].forEach(p=>{const q=iso(p[0],p[1],-7);T_.fillStyle="#07090c";T_.beginPath();T_.ellipse(q[0],q[1],6.6,8,0,0,7);T_.fill()})}));
 // the sidewalk keeps going past the bar, and streets have a marked place to cross
 slab(-40,RD,-1.5,RD+1.7,walk);for(let i=-40;i<-1;i++)slab(i,RD,i+.06,RD+1.7,joint);
 if(beside==="road"&&(behind==="main"||behind==="el"))for(let i=0;i<6;i++)slab(RW+1.9+i*.52,-3.1,RW+2.16+i*.52,-1.7,nt("#f0ece2",.15));
 const tiers=[g,mid,fore];it.sort((a,b)=>a[0]-b[0]).forEach(i=>{T_=tiers[i[2]];i[1]()});T_=g;
 tiers.forEach((q,i)=>{q.save();if(i)q.globalCompositeOperation="source-atop";q.fillStyle="#0b123030";q.fillRect(-MX-4,-MY-4,W+2*MX+8,H+2*MY+8);q.restore()})}
/* People outside talk in little pictures. They are scenery, so it stays small:
   one emote at a time, never a word. */
const BEAT=1900,TALK=[["dots","laugh"],["question","dots","bulb"],["note","note","heart"],["laugh","laugh"],["burger","heart"],["question","burger","laugh"],["wow","dots","laugh"],["heart","blush"],["zzz","coffee"],["coffee","heart"],["sad","heart","blush"],["bulb","wow"],["paw","heart"],["question","note","laugh"],["moon","zzz"],["dots","question","dots","laugh"]];
const HERE={parade:["note","wow"],road:["car","wow"],dirt:["car","dots"],rail:["train","wow"],tram:["train","coffee"],quay:["fish","laugh"],beach:["wave","heart"],boardwalk:["wave","burger"],plaza:["coffee","heart"],park:["paw","heart"],quad:["bulb","zzz"],market:["burger","heart"],tailgate:["football","burger"],court:["ball","wow"],gridiron:["football","wow"],rink:["snow","laugh"],creek:["fish","dots"],desert:["moon","wow"]};
const ALONE={parade:["note","wow","heart"],beach:["wave","heart"],boardwalk:["burger","note"],plaza:["coffee","note"],park:["paw","note"],quad:["dots","bulb"],market:["burger","heart"],tailgate:["football","burger","laugh"],court:["ball","wow"],gridiron:["football","wow"],rink:["snow","wow","laugh"]};
function smallTalk(S){const near=[HERE[S.ahead],HERE[S.beside]].filter(Boolean),b=(S.chats=(S.chats??S.seed)+1)%2&&near.length?near:TALK;return b[(S.chats>>1)%b.length]}
function murmur(S,p,mote,now){S.talker=p;S.mote={k:mote,t:now}}
const MOTE={
 face(g,c="#ffcf4a"){E(g,0,0,6.4,6.4,"#7a4a12");E(g,0,0,5.5,5.5,c)},
 eyes(g){E(g,-2,-1.2,.9,1.3,"#2a1a10");E(g,2,-1.2,.9,1.3,"#2a1a10")},
 line(g,d,c="#2a1a10",w=1.2){g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin="round";g.stroke(new Path2D(d))},
 fill(g,d,c){g.fillStyle=c;g.fill(new Path2D(d))},
 laugh(g){MOTE.face(g);MOTE.line(g,"M-3.4 -1L-2.2 -2.2L-1 -1M1 -1L2.2 -2.2L3.4 -1");MOTE.fill(g,"M-3 .8H3C2.8 4.6 -2.8 4.6 -3 .8Z","#7a1f1a")},
 blush(g){MOTE.face(g);MOTE.eyes(g);E(g,-3.6,1.2,1.2,.8,"#f0866a");E(g,3.6,1.2,1.2,.8,"#f0866a");MOTE.line(g,"M-1.8 2Q0 3.6 1.8 2")},
 wow(g){MOTE.face(g);MOTE.eyes(g);E(g,0,2.6,1.4,1.8,"#7a1f1a")},
 sad(g){MOTE.face(g,"#8fc4f2");MOTE.eyes(g);MOTE.line(g,"M-1.8 3.4Q0 1.6 1.8 3.4")},
 heart(g){MOTE.fill(g,"M0 5.6C-9 -.4 -5.4 -6.6 0 -2.8C5.4 -6.6 9 -.4 0 5.6Z","#e0394a");E(g,-2.6,-2.2,1.1,.8,"#ff9aa2",-.6)},
 note(g){E(g,-2.6,3.6,2.4,1.8,"#3d5bd9",-.3);E(g,3.4,2.4,2.4,1.8,"#3d5bd9",-.3);MOTE.line(g,"M-.6 3.4V-4.4L5.4 -5.6V2.2","#3d5bd9",1.6);MOTE.fill(g,"M-.6 -5L5.4 -6.2V-3.6L-.6 -2.4Z","#3d5bd9")},
 dots(g){[-4,0,4].forEach(x=>E(g,x,.5,1.4,1.4,"#3c4658"))},
 question(g){MOTE.line(g,"M-2.6 -2.6C-2.6 -6.6 3 -6.4 2.8 -2.8C2.6 -.8 0 -.8 0 1.6","#2f7fc4",2.1);E(g,0,5,1.2,1.2,"#2f7fc4")},
 bulb(g){E(g,0,-1.6,4.4,4.4,"#f2b72c");E(g,-1.4,-3,1.2,1,"#fff3c0");g.fillStyle="#7d8794";g.fillRect(-1.9,2.6,3.8,3.2)},
 zzz(g){MOTE.line(g,"M-5 .4H-1.4L-5 4.8H-1.4","#6a5bd0",1.5);MOTE.line(g,"M.6 -5H5L.6 .2H5","#6a5bd0",1.7)},
 coffee(g){MOTE.line(g,"M3.4 -.4C7 -1 7 3.6 3 3.4","#a8562c",1.4);MOTE.fill(g,"M-4.4 -1.6H3.6L3 5.4H-3.8Z","#c8693a");g.fillStyle="#fff3df";g.fillRect(-4.4,-2.2,8,1.5);MOTE.line(g,"M-1.8 -3.8Q-3 -5 -1.8 -6.2M1.2 -3.8Q0 -5 1.2 -6.2","#8b95a3",1)},
 burger(g){MOTE.fill(g,"M-5.8 -.8C-5.6 -7 5.6 -7 5.8 -.8Z","#d98a3a");g.fillStyle="#4c9a3f";g.fillRect(-6.2,-.6,12.4,1.6);g.fillStyle="#6b3519";g.fillRect(-5.6,1,11.2,2);MOTE.fill(g,"M-5.6 3.2H5.6C5.4 6 -5.4 6 -5.6 3.2Z","#d98a3a");[[-2.4,-3.6],[.4,-4.4],[2.8,-3]].forEach(([x,y])=>E(g,x,y,.6,.45,"#fff0cc"))},
 paw(g){E(g,0,2.4,3.2,2.6,"#8a5a34");[[-4.2,-.6],[-1.6,-3.4],[1.6,-3.4],[4.2,-.6]].forEach(([x,y])=>E(g,x,y,1.3,1.7,"#8a5a34"))},
 football(g){E(g,0,0,7,4.2,"#5a2c14",-.5);E(g,0,0,6.2,3.4,"#a4552a",-.5);MOTE.line(g,"M-2.6 1.4L2.6 -1.4M-1.6 -.4L-.6 1.4M-.4 -1L.6 .8M.8 -1.7L1.8 .1","#fff",.9)},
 ball(g){E(g,0,0,6,6,"#7a3510");E(g,0,0,5.3,5.3,"#e07a2c");MOTE.line(g,"M-5 0H5M0 -5V5M-3.6 -3.8Q-.6 0 -3.6 3.8M3.6 -3.8Q.6 0 3.6 3.8","#4a2008",.9)},
 car(g){MOTE.fill(g,"M-6.6 3V-.2L-3.8 -.8L-2 -4H2.6L4.6 -.8L6.6 0V3Z","#d9433c");MOTE.fill(g,"M-2.4 -.9L-1.4 -3H2.2L3.2 -.9Z","#cfe6f2");[-3.6,3.6].forEach(x=>{E(g,x,3.2,1.8,1.8,"#1d2230");E(g,x,3.2,.7,.7,"#e9edf2")})},
 train(g){rr(g,-4.6,-6,9.2,10,2,"#2f7a5a");g.fillStyle="#cfe6f2";g.fillRect(-3.2,-4.2,6.4,3.4);E(g,-2.4,1.8,.9,.9,"#ffe08a");E(g,2.4,1.8,.9,.9,"#ffe08a");MOTE.line(g,"M-3 4.4L-4.6 6.4M3 4.4L4.6 6.4","#3c4658",1.3)},
 fish(g){MOTE.fill(g,"M2.6 0L6.8 -3.4V3.4Z","#e08a2c");E(g,-1.2,0,5,3.3,"#f2a13c");E(g,-3.8,-.8,.8,.8,"#2a1a10");MOTE.line(g,"M-1.8 -2Q-.6 0 -1.8 2","#c46f1c",1)},
 wave(g){MOTE.fill(g,"M-6.6 5C-6 -5 2.4 -7.4 5 -2.4C2 -3.6 .4 -1.6 1.4 .6C2.6 3 5 3 6.6 2.4V5Z","#2f8fc4");MOTE.line(g,"M-5 1C-3.4 -4.4 1.6 -6 4.4 -3","#e8f6ff",1.1)},
 snow(g){MOTE.line(g,"M0 -6V6M-5.2 -3L5.2 3M-5.2 3L5.2 -3M-1.6 -5L0 -3.4L1.6 -5M-1.6 5L0 3.4L1.6 5","#3f9bd6",1.3)},
 moon(g){MOTE.fill(g,"M2.4 -5.8C-7.6 -6.4 -8 6 2.6 5.6C-2 3 -2.2 -3 2.4 -5.8Z","#e0a92c");E(g,4,-1.4,.9,.9,"#e0a92c")}};
function moteBubble(g,p,m,now){const age=now-m.t;if(age>1700||!MOTE[m.k])return;const b=bodyBox(p),k=Math.max(1,.95/sc)*Math.min(1,.5+age/160),x=b.x+b.w/2,y=b.y-12*k;
 g.save();g.translate(x,y);g.scale(k,k);g.globalAlpha=Math.min(1,(1700-age)/250);rr(g,-10.5,-10.5,21,20,7,"#12160d");poly(g,[[-3.4,8.5],[3.4,8.5],[0,13.5]],"#12160d");rr(g,-9.5,-9.5,19,18,6,"#f8f8f0");poly(g,[[-2.2,8],[2.2,8],[0,11.6]],"#f8f8f0");MOTE[m.k](g);g.restore()}
/* ---------- life on the street ----------
   Nobody here is a real fan. They keep to the sidewalk, cross only at a crosswalk
   and wait for the car, which waits for them. */
let LOCALS=[],STREET=null;
const local=(x,y,c,hat)=>LOCALS.push({x,y,c,hat});
const legsOf=pts=>{let n=0;return pts.slice(1).map((b,i)=>{const a=pts[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),o={a,b,d,at:n};n+=d;return o})};
// Where a route is after k tiles, and which way it faces there.
function along(R,k){const l=R.find(l=>k<=l.at+l.d)||R[R.length-1],t=(k-l.at)/l.d,dx=l.b[0]-l.a[0],dy=l.b[1]-l.a[1];return{x:l.a[0]+dx*t,y:l.a[1]+dy*t,dir:Math.abs(dx)>Math.abs(dy)?dx>0?0:2:dy>0?1:3,nx:-dy/l.d,ny:dx/l.d}}
/* How many people a town has out. ROOMY is how many tiles of sidewalk each
   person gets beside each kind of place, so a city block is busier than a creek.
   A street takes the middle of its two sides and divides its sidewalk by that,
   which also means a phone, seeing less sidewalk, sees fewer people. STAY is the
   most who hang about in one place. */
const ROOMY={parade:16,market:8,road:9,plaza:9,boardwalk:9,tailgate:9,tram:10,court:11,quad:11,park:11,rink:11,beach:12,gridiron:12,quay:12,rail:13,dirt:15,creek:17,desert:17},STAY={rink:3};
const headcount=(a,b,len)=>Math.max(3,Math.min(7,Math.round(len/((ROOMY[a]+ROOMY[b])/2))));
function thin(l){const o=[];[1,0].forEach(front=>{const kind=STREET[front?'ahead':'beside'],q=l.filter(o=>(o.y>RD+1.6?1:0)===front).sort((a,b)=>front?a.x-b.x:a.y-b.y),n=Math.min(q.length,STAY[kind]||2),k=[...Array(n)].map((_,i)=>q[n>1?Math.round(i*(q.length-1)/(n-1)):0]);k.forEach((q,m)=>{q.n=m;o.push(q)})});o.thin=1;return o}
function newStreet(){
 const[behind,ahead,beside]=TOWNS[ROOM.name]||TOWNS[''],seed=ROOM.name||'home',n=[...seed].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7);
 const way=(L,b)=>[[-13,RD+L],[RW+L,RD+L],[RW+L,b],[30,b]],out=()=>legsOf(way(1.3,-2.1)),back=()=>legsOf(way(.65,-2.75).reverse());
 const overFront=[[-13,RD+6.1],[13.4,RD+6.1],[13.4,RD+1.3],[RW+1.3,RD+1.3],[RW+1.3,-2.1],[30,-2.1]],overSide=[[30,-2.75],[RW+5.9,-2.75],[RW+5.9,9.2],[RW+.65,9.2],[RW+.65,RD+.65],[-13,RD+.65]];
 const COAT_=["#5b6577 #8a94a6","#6d5a4a #a08a74","#4d5f58 #7f948b","#645a72 #968ba6","#7a4a48 #b0827c","#4a6272 #88a4b4","#76683f #b0a070","#565e4a #909a80"];
 let who=0;const one=(o={})=>{const i=who++;return{...mk(seed+' local '+i,null),cl:COAT_[(n+i*3)%8].split(' '),path:[],...o}};
 const run=one();run.look={...run.look,kit:'tank',legs:'gym',shoes:'sneakers',hat:'none',back:'none',beard:'none'};
 // who, how far apart, the route, where they start, their pace, where they stop and what for
 const party=n=>[...Array(n)].map(()=>one()),kinds=[
  ()=>({in:party(2),gap:.8,R:out(),v:.7,stop:[14.2,0,'chat']}),
  ()=>({in:party(1),dog:1,gap:1,R:back(),v:.9,stop:[37,4,'dog']}),
  ()=>({in:party(1),gap:1,R:back(),v:.86}),
  ()=>({in:party(2),gap:.8,R:out(),v:.8,stop:[18.5,6,'look']}),
  ()=>({in:[run],gap:1,R:back(),v:2.3}),
  ()=>({in:party(3),gap:.85,R:back(),v:.72,stop:[24,0,'chat']})],turn=n%kinds.length;
 const groups=[],size=[2,1,1,2,1,3],total=headcount(ahead,beside,57);let left=total;const add=(q,m)=>{groups.push(q);left-=m};
 if(ahead==='road')add({in:party(2),gap:.8,R:legsOf(overFront),v:.85,zebra:'x'},2);if(beside==='road'&&left>1)add({in:party(1),gap:.8,R:legsOf(overSide),v:.95,zebra:'y'},1);
 for(let i=0;i<kinds.length&&left>0;i++){const k=(turn+i)%kinds.length;if(size[k]<=left)add(kinds[k](),size[k])}
 groups.forEach((q,i)=>{const l=q.R[q.R.length-1];q.len=l.at+l.d;q.k=((i+.5)/groups.length+n%17/170)%1*q.len;const z=q.zebra==='x'?q.R[1]:q.zebra==='y'?q.R[2]:null;if(z)q.z=[z.at,z.at+z.d]});
 const lanes=[];if(ahead==='road'||ahead==='dirt')lanes.push({ax:'x',at:RD+(ahead==='road'?1.8:2.7),v:ahead==='road'?5:3.4,z:ahead==='road'?[12.6,14.2]:null,c:ahead==='road'?null:'#8a5a34'});
 if(beside==='road'&&(behind==='main'||behind==='el'))lanes.push({ax:'y',at:RW+1.8,v:4.6,z:[8.4,10]});
 lanes.forEach((l,i)=>{l.p=-16-i*14;l.s=l.v;l.n=n+i});
 // The band: a drum major out front, then brass, sousaphones and drums, two by two.
 const band=ahead==='parade'?['major','horn','horn','sousa','sousa','snare','snare'].map((k,i)=>({...mk('band '+i,null),band:k,cl:[ROOM.key,ROOM.glow],path:[],ph:0,dir:0,row:i?(i+1>>1)*1.95+.2:0,side:i?i%2?2.5:4.1:3.3})):[];band.forEach((p,i)=>p.look={...p.look,skin:String(4+i%3),kit:'plain',legs:'track',shoes:'sneakers',hat:'none',style:'short',hair:'black',back:'none',neck:'none',eyew:'none',beard:'none'});
 return{name:ROOM.name,seed:n%90,groups,band,at:5,lanes,ahead,beside,t:0,locals:new Map()}}
const onZebra=(q,l)=>q.zebra===l.ax&&q.k>q.z[0]-.35&&q.k-q.gap*(q.in.length-1)<q.z[1]+.2;
function streetMoves(S,dt,now){
 S.lanes.forEach(l=>{const nose=l.p+3.3,want=l.z&&nose<l.z[0]-.3&&nose>l.z[0]-4.5&&S.groups.some(q=>onZebra(q,l))?Math.max(0,(l.z[0]-.6-nose)*1.8):l.v;l.s+=(want-l.s)*Math.min(1,dt*(want<l.s?9:1.6));l.p+=l.s*dt;if(l.p>44){l.p=-24-(l.n*7%30);l.n++}});
 S.groups.forEach(q=>{q.wait=0;if(q.z){const l=S.lanes.find(l=>l.ax===q.zebra);if(q.k>q.z[0]-.3&&q.k<q.z[0]+.1&&l&&l.s>.25&&l.p<l.z[1]+.3&&l.p+3.3>l.z[0]-7){q.wait=1;return}}
  if(q.stop&&!q.done&&q.k>=q.stop[0]){q.done=1;q.talk=q.stop[2]==='chat'?smallTalk(S):null;q.said=-1;q.from=now;q.till=now+(q.talk?q.talk.length*BEAT+600:q.stop[1]*1000)}
  if(q.till>now){q.wait=2;return}
  q.k+=q.v*dt;if(q.k-q.gap*q.in.length>q.len){q.k=0;q.done=0}})}
function street(g,now){
 if(!STREET||STREET.name!==ROOM.name)STREET=newStreet();if(!LOCALS.thin)LOCALS=thin(LOCALS);const S=STREET,dt=calm?0:Math.min(.12,(now-(S.t||now))/1000);S.t=now;if(dt)streetMoves(S,dt,now);
 const near=[],far=[],put=(x,y,f)=>(Math.max(x-RW,y-RD)<5.2&&(x<RW+5.2)?near:far).push([x+y,f]);
 S.groups.forEach((q,gi)=>q.in.forEach((p,i)=>{const k=q.k-i*q.gap;if(k<0||k>q.len)return;const a=along(q.R,k),side=q.in.length>1?(i%2?.24:-.1):0;p.x=a.x+a.nx*side;p.y=a.y+a.ny*side;p.dir=a.dir;p.path=q.wait||calm?[]:[1];p.act=q.wait===2&&q.stop[2]==='look'?'Peek':S.talker===p&&S.mote&&now-S.mote.t<1700?'Talk':q.dog&&!i?'Leash':q.v>2&&!q.wait?'Jog':'';
   if(q.wait===2){const w=q.stop[2];if(w==='look')p.dir=3;if(w==='chat'){if(!i)p.dir=(a.dir+2)%4;if(q.talk&&!i){const m=(now-q.from)/BEAT|0;if(m!==q.said&&q.talk[m]){q.said=m;murmur(S,q.in[m%q.in.length],q.talk[m],now)}}}}
   put(p.x,p.y,()=>person(g,p,now));
   if(q.dog){const d=q.pal=q.pal||{dog:1,coat:['brown','husky','spotted'][gi%3],path:[],ph:2},b=along(q.R,Math.min(q.len,k+.95));d.x=b.x;d.y=b.y;d.dir=b.dir;d.path=p.path;if(q.wait)d.love=now;put(d.x,d.y,()=>{const u=iso(p.x,p.y),v=iso(d.x,d.y);g.strokeStyle="#e0394a";g.lineWidth=1.4;g.beginPath();g.moveTo(u[0]+(v[0]>u[0]?6:-6),u[1]-24);g.quadraticCurveTo((u[0]+v[0])/2,Math.max(u[1],v[1])-10,v[0],v[1]-13);g.stroke();drawDog(g,now,d)})}}));
 S.at+=dt*.95;if(S.at>30)S.at=-13;S.band.forEach(p=>{const k=S.at-p.row;p.x=k;p.y=RD+p.side;p.path=calm?[]:[1];p.act='March';if(k>-13&&k<24)put(p.x,p.y,()=>person(g,p,now))});
 if(!calm)S.lanes.forEach(l=>{const x=l.ax==='x',c=l.c||["#335ea8","#c8322f","#e7edf4","#2f7d4a","#e6a21f"][l.n%5];near.push([l.p+1.65+l.at+.75,()=>{g.save();g.translate(0,-14);car(g,x?l.p:l.at,x?l.at:l.p,x,nt(c,.2));g.restore()}])});
 // skaters circle, players run, everyone else hangs about
 LOCALS.forEach((o,i)=>{let p=S.locals.get(i);if(!p){p={...mk((S.name||'home')+' out '+i,null),path:[],dir:i%4===3?2:i%2};S.locals.set(i,p)}p.cl=[o.c,o.hat||mix(o.c,.35)];const front=o.y>RD+1.6,kind=front?S.ahead:S.beside;let x=o.x,y=o.y;
  if(!calm&&kind==='rink'){const a=now/1000*.34+i*1.05,u=2.3+Math.cos(a)*(5.4+i%3*.7),t=5.65+Math.sin(a)*(1.6+i%3*.45),du=-Math.sin(a)*5.4,dt_=Math.cos(a)*1.6;x=front?u:RW+t;y=front?RD+t:u;const dx=front?du:dt_,dy=front?dt_:du;p.dir=Math.abs(dx)>Math.abs(dy)?dx>0?0:2:dy>0?1:3;p.path=[];p.skates=1;p.act='Skate';const[u0,v0]=iso(x-dx*.13,y-dy*.13),[u1,v1]=iso(x,y);g.strokeStyle='#ffffff55';g.lineWidth=1.2;[-3,3].forEach(o=>{g.beginPath();g.moveTo(u0,v0+14+o);g.lineTo(u1,v1+14+o);g.stroke()})}
  else if(!calm&&kind==='court'){
   // Dribble up, shoot at the nearest hoop, fetch it, dribble back.
   const w=(now/1000+i*2.3)%9,run=w<2?w/2:w<5.2?1:w<7.2?1-(w-5.2)/2:0,o0=front?o.x:o.y,h=o0<2.2?-4.5:9.1,v=h+(h<o0?1:-1)*(4.6-run*1.8),back=w>=5.2&&w<7.2,on=w<2||back;if(front)x=v;else y=v;p.path=on?[1]:[];p.act=on||w>=7.2||w>4.6?'Dribble':'';
   const to=(h<o0)!==back;p.dir=front?to?2:0:to?3:1;if(w>=2&&w<2.6&&!(p.em&&now-p.em.t<1500))p.em={k:'Shoot',t:now-(w-2)*1000};
   const at=p.em&&p.em.k==='Shoot'?(now-p.em.t-300)/800:9,hoop=front?iso(h,RD+5.8,104):iso(RW+5.8,h,104),me_=iso(x,y);
   if(at>=0&&at<1.45&&w<5)far.push([x+y+.4,()=>{const a=[me_[0],me_[1]-84];if(at<1)ball(g,a[0]+(hoop[0]-a[0])*at,a[1]+(hoop[1]-a[1])*at-Math.sin(at*Math.PI)*34);else ball(g,hoop[0],hoop[1]+Math.min(108,(at-1)*(at-1)*560))}]);
   else if(at>=1.45&&w<=4.6&&w>2){const k=Math.min(1,(w-3.45)/1.1);far.push([x+y+.4,()=>ball(g,hoop[0]+(me_[0]+14-hoop[0])*k,hoop[1]+108+(me_[1]-5-hoop[1]-108)*k-Math.abs(Math.sin(k*9.4))*14*(1-k))])}
   else if(p.act)far.push([x+y+(p.dir>1?-.01:.01),()=>ball(g,me_[0]+(p.dir===1||p.dir===2?-14:14),me_[1]-5-Math.abs(Math.cos((now+p.ph*310)/380*Math.PI))*22)])}
  else if(!calm&&kind==='gridiron'){
   // Two by two: one runs out, the other throws; then the ball comes back.
   const j=o.n^1,q=LOCALS.find(z=>z!==o&&z.n===j&&(z.y>RD+1.6)===front)||null,w=(now/1000+(o.n>>1)*2.1)%8,odd=o.n%2,ease=w<1.4?w/1.4:w<4.8?1:w<6.2?1-(w-4.8)/1.4:0,run=(odd||!q)&&(w<1.4||w>=4.8&&w<6.2);
   if(odd||!q){const k=ease*2;if(front)x+=k;else y+=k}p.path=run?[1]:[];p.act=run?'Jog':'';
   if(run)p.dir=front?w<2?0:2:w<2?1:3;else if(q){const a=front?q.x+(j%2?ease*2:0)-x:q.x-x,b=front?q.y-y:q.y+(j%2?ease*2:0)-y;p.dir=Math.abs(a)>=Math.abs(b)?a>0?0:2:b>0?1:3}
   if(q){const cue=(k,t0)=>{if(w>=t0&&w<t0+.5&&!(p.em&&now-p.em.t<600))p.em={k,t:now-(w-t0)*1000}};cue(odd?'Catch':'Throw',odd?2.5:1.6);cue(odd?'Throw':'Catch',odd?3.5:4.4);
    const f=w>=1.95&&w<2.75?(w-1.95)/.8:w>=3.85&&w<4.65?(w-3.85)/.8:-1;if(!odd&&f>=0){const a=iso(x,y),b=iso(q.x+(front?ease*2:0),q.y+(front?0:ease*2)),[m,n]=w<3?[a,b]:[b,a];far.push([x+y+1.2,()=>{g.save();g.translate(m[0]+(n[0]-m[0])*f,m[1]-64+(n[1]-m[1])*f-Math.sin(f*Math.PI)*30);g.rotate((n[0]<m[0]?1:-1)*(.5-f)*1.1);E(g,0,0,6.4,3.7,"#4a2310");E(g,0,0,5.4,2.8,"#a4552a");g.fillStyle="#fff";g.fillRect(-2,-.6,4,1.2);g.restore()}])}}}
  else if(!calm&&(now/1000+i*4.3)%17<.1&&!(p.em&&now-p.em.t<2000))p.em={k:['Wave','Drink','Cheer','Eat'][i%4],t:now};
  if(kind!=='rink'&&kind!=='court'&&kind!=='gridiron')p.act=S.talker===p&&S.mote&&now-S.mote.t<1700?'Talk':'';
  p.x=x;p.y=y;p.o=o;p.kind=kind;far.push([x+y,()=>person(g,p,now)])});
 if(!calm&&LOCALS.length&&now>(S.next||(S.next=now+2500))){S.next=now+6000;const seen=LOCALS.map((o,i)=>S.locals.get(i)).filter(p=>{const[x,y]=iso(p.x,p.y),X=x*sc+cx,Y=(y+14)*sc+cy;return X>70&&X<vw-70&&Y>150&&Y<vh-8});if(seen.length&&!S.groups.some(q=>q.wait===2&&q.talk)){const p=seen[S.turn=((S.turn||0)+1)%seen.length],l=ALONE[p.kind];if(l)murmur(S,p,l[(S.turn*3+(S.alone=(S.alone||0)+1))%l.length],now)}}
 const paint=l=>{g.save();g.translate(0,14);l.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());g.restore()};
 paint(near);if(OVER.length)over(g,OVER[0]);paint(far);if(OVER.length)over(g,OVER[1]);
 const T=S.talker;if(T&&S.mote)moteBubble(g,T,S.mote,now)}
/* ---------- extra furniture ---------- */
const flat=(g,b,z,c,m=.08)=>poly(g,[iso(b.x+m,b.y+m,z),iso(b.x+b.w-m,b.y+m,z),iso(b.x+b.w-m,b.y+b.d-m,z),iso(b.x+m,b.y+b.d-m,z)],c);
const shade=(g,b,k=.28)=>poly(g,[iso(b.x-.06,b.y-.06),iso(b.x+b.w+k,b.y-.06),iso(b.x+b.w+k,b.y+b.d+k),iso(b.x-.06,b.y+b.d+k)],"#0005");
// Sofas: a high-backed settle, a tufted booth, or rattan; the rest get the couch.
const SOFAS={
 settle(g,b){const c="#6b4427";ob(g,b.x,b.y,b.w,.2,0,50,c);for(let i=0;i<7;i++){const x=b.x+.12+i*.42;poly(g,[iso(x,b.y+.2,46),iso(x+.34,b.y+.2,46),iso(x+.34,b.y+.2,18),iso(x,b.y+.2,18)],"#5a3820")}ob(g,b.x,b.y+.2,b.w,b.d-.2,0,12,c);quad(g,b.x+.15,b.y+.24,b.w-.3,b.d-.3,12.6,ROOM.sofa||"#3d7a55");[0,b.w-.16].forEach(i=>ob(g,b.x+i,b.y,.16,b.d,0,26,mix(c,.08)))},
 booth(g,b){const c=mix(ROOM.sofa||"#8c332a",-.08);ob(g,b.x,b.y,b.w,.28,0,42,c);for(let i=0;i<9;i++){const x=b.x+.08+i*.335;poly(g,[iso(x,b.y+.28,40),iso(x+.29,b.y+.28,40),iso(x+.29,b.y+.28,15),iso(x,b.y+.28,15)],mix(c,.12));disc(g,x+.145,b.y+.28,28,1.4,"#f0d8a0")}ob(g,b.x,b.y,b.w,.3,42,2.4,"#c9a25a");ob(g,b.x,b.y+.28,b.w,b.d-.28,0,13,c);quad(g,b.x+.06,b.y+.32,b.w-.12,b.d-.38,13.6,mix(c,.2))},
 rattan(g,b){const c="#b8925a";ob(g,b.x,b.y,b.w,.12,4,34,c);for(let i=0;i<16;i++)rod(g,[b.x+.1+i*.19,b.y+.13,6],[b.x+.1+i*.19,b.y+.13,36],1.2,"#8a6a38");ob(g,b.x,b.y+.12,b.w,b.d-.12,0,9,c);[0,1,2].forEach(i=>{ob(g,b.x+.14+i*.96,b.y+.18,.9,b.d-.24,9,5,"#f0e6d2");ob(g,b.x+.16+i*.96,b.y+.14,.86,.14,14,16,i%2?"#f0e6d2":ROOM.sofa||"#3d7a55");[[.2,.4],[.6,.5],[.4,.3]].forEach(([u,v])=>disc(g,b.x+.14+i*.96+u,b.y+.1+v,14.6,3,ROOM.glow,.6))});[0,b.w-.12].forEach(i=>ob(g,b.x+i,b.y,.12,b.d,0,22,c))}};
// Against the left wall, facing into the room.
function sideSofa(g,b){const k=inside().sofa,wood=k==='settle'?"#6b4427":k==='rattan'?"#b8925a":0,c=mix(ROOM.sofa||"#3d7a55",-.15),f=wood||c,H=k==='settle'?48:k==='booth'?42:30;
 ob(g,b.x,b.y,.24,b.d,0,H,f);for(let i=0;i<7;i++){const y=b.y+.1+i*.42;poly(g,[iso(b.x+.24,y+.36,H-3),iso(b.x+.24,y,H-3),iso(b.x+.24,y,16),iso(b.x+.24,y+.36,16)],mix(f,wood?-.2:.14))}
 ob(g,b.x+.24,b.y,b.w-.24,b.d,0,wood?11:13,f);for(let i=0;i<3;i++)quad(g,b.x+.28,b.y+.26+i*.87,b.w-.34,.82,wood?12:13.6,mix(c,.16));[0,b.d-.2].forEach(j=>ob(g,b.x,b.y+j,b.w,.2,0,22,mix(f,.06)))}
function couch(g,b){if(b.d>b.w)return sideSofa(g,b);const f=SOFAS[inside().sofa];if(f)return f(g,b);const q=ROOM.sofa,[A,Bk,C,T,P]=q?[mix(q,-.2),mix(q,-.45),mix(q,-.58),mix(q,-.06),mix(q,-.12)]:["#3d7a55","#28543a","#1f422e","#4c9067","#478c62"];box(g,b.x,b.y,b.w,.28,0,30,T,Bk,C);box(g,b.x,b.y+.28,b.w,b.d-.28,0,13,A,Bk,C);for(let i=0;i<3;i++)flat(g,{x:b.x+.3+i*.84,y:b.y+.3,w:.82,d:b.d-.3},13.6,P,.05);box(g,b.x,b.y,.28,b.d,0,20,T,Bk,C);box(g,b.x+b.w-.28,b.y,.28,b.d,0,20,T,Bk,C);
 [[b.x+.5,"#c8322f"],[b.x+b.w-.75,"#e6a21f"]].forEach(([x,c])=>box(g,x,b.y+.3,.4,.16,13,9,mix(c,.2),c,mix(c,-.3)))}
function coffee(g,b){box(g,b.x+.15,b.y+.12,b.w-.3,b.d-.24,0,10,"#2a190f","#2a190f","#1c110a");box(g,b.x,b.y,b.w,b.d,10,4,"#8a5a34","#5c3a20","#472b17");flat(g,b,14.3,"#9c6a43",.06);mug(g,b.x+.35,b.y+.36,14);
 const[x,y]=iso(b.x+(b.w>b.d?1:.36),b.y+(b.w>b.d?.35:1),14);poly(g,[[x-9,y-9],[x+9,y-9],[x+6,y+3],[x-6,y+3]],"#e7edf4");for(let i=0;i<3;i++)poly(g,[[x-7+i*5,y-9],[x-4+i*5,y-9],[x-3+i*4,y+3],[x-5+i*4,y+3]],"#c8322f");g.fillStyle="#ffe9a8";[-7,-3,1,5].forEach((a,i)=>{g.beginPath();g.arc(x+a+1,y-10-(i%2)*2,3.2,0,7);g.fill()})}
function foos(g,b){[[.08,.08],[b.w-.2,.08],[.08,b.d-.2],[b.w-.2,b.d-.2]].forEach(([i,j])=>box(g,b.x+i,b.y+j,.12,.12,0,18,"#15100d","#15100d","#0c0907"));box(g,b.x,b.y,b.w,b.d,16,13,"#6b4226","#7a4e2d","#5a381f");flat(g,b,29.2,"#2f7d4a",.12);const m=(a,z)=>iso(b.x+a,b.y+b.d/2,z);g.strokeStyle="#ffffff99";g.lineWidth=1;const[a,c]=m(b.w/2,29.4);g.beginPath();g.ellipse(a,c,8,4,0,0,7);g.stroke()}
function foosLive(g,b,now){for(let i=0;i<5;i++){const x=b.x+.3+i*.3,o=calm?0:Math.sin(now/210+i*1.9)*.13,p=iso(x,b.y-.02+o*.3,33),q=iso(x,b.y+b.d+.02+o*.3,33);limb(g,p[0],p[1],q[0],q[1],1.6,"#c9ced6");for(let j=0;j<3;j++){const r=iso(x,b.y+.25+j*.22+o,33);g.fillStyle=i%2?"#4c8dff":"#ff5a4d";g.fillRect(r[0]-1.8,r[1]-3,3.6,7)}}
 const t=calm?0:now/500,r=iso(b.x+.9+Math.sin(t*1.7)*.6,b.y+.45+Math.sin(t*2.9)*.25,31);g.fillStyle="#fff";g.fillRect(r[0]-1.5,r[1]-1.5,3,3)}
/* pieces the memorabilia is made of */
// The colours of schools in this room, so the shirts and helmets are theirs.
const shirts=()=>{const l=(g_(()=>wallTeams())||[]).map(t=>teamCols(t?.name||t)).filter(Boolean);return l.length>4?l:[["#c8322f","#ffffff"],["#335ea8","#ffffff"],["#2f7d4a","#ffffff"],["#e6a21f","#12160d"],["#7b3f98","#ffffff"]]};
function helm(g,x,y,c,k){g.fillStyle=mix(c,-.3);g.beginPath();g.arc(x,y,9,Math.PI*.9,Math.PI*2.06);g.lineTo(x+4,y+7);g.lineTo(x-7,y+7);g.closePath();g.fill();g.fillStyle=c;g.beginPath();g.arc(x-.6,y-.8,8,Math.PI*.9,Math.PI*2.02);g.lineTo(x+3,y+4.6);g.lineTo(x-6.4,y+4.6);g.closePath();g.fill();g.strokeStyle=k;g.lineWidth=2.4;g.beginPath();g.arc(x-.6,y-.8,7,-2.4,-.7);g.stroke();g.strokeStyle="#d5dae2";g.lineWidth=1.5;g.beginPath();g.moveTo(x+4,y);g.lineTo(x+11,y+2);g.lineTo(x+10,y+7);g.lineTo(x+3,y+6);g.moveTo(x+4,y+3);g.lineTo(x+10.5,y+4.6);g.stroke()}
function pigskin(g,x,y){g.save();g.translate(x,y);g.rotate(-.25);g.fillStyle="#7a4226";g.beginPath();g.moveTo(-11,0);g.quadraticCurveTo(0,-11,11,0);g.quadraticCurveTo(0,11,-11,0);g.fill();g.fillStyle="#f4f6ee";g.fillRect(-4,-3.4,8,1.4);[-3,0,3].forEach(i=>g.fillRect(i-.5,-4.8,1.1,4));g.restore()}
function wheel(g,x,y,r,c){const[a,q]=iso(x,y,r);g.save();g.transform(1,.5,0,1,a,q);g.strokeStyle=c;g.lineWidth=3.4;g.beginPath();g.arc(0,0,r-2,0,7);g.stroke();for(let i=0;i<4;i++){const k=i*Math.PI/4;limb(g,-Math.cos(k)*(r-3),-Math.sin(k)*(r-3),Math.cos(k)*(r-3),Math.sin(k)*(r-3),1.8,c)}g.fillStyle="#d9b25a";g.beginPath();g.arc(0,0,3.2,0,7);g.fill();g.restore()}
// A glass case: the plinth and back first, then what is in it, then the glass.
function display(g,b,i){ob(g,b.x,b.y,b.w,b.d,0,22,"#4a2e1c");flat(g,b,22.4,mix(ROOM.key==="#010101"?"#3a3f49":ROOM.key,-.1));const Y=b.y+b.d;poly(g,[iso(b.x+.55,Y,15),iso(b.x+1.25,Y,15),iso(b.x+1.25,Y,8),iso(b.x+.55,Y,8)],"#d9b25a");return iso(b.x+i,b.y+.45,24)}
function caseFront(g,b){const X=b.x+b.w,Y=b.y+b.d,z=22,t=60,P=iso;poly(g,[P(b.x,Y,t),P(X,Y,t),P(X,Y,z),P(b.x,Y,z)],"#cfe8f02e");poly(g,[P(X,Y,t),P(X,b.y,t),P(X,b.y,z),P(X,Y,z)],"#9cc4d43a");poly(g,[P(b.x,b.y,t),P(X,b.y,t),P(X,Y,t),P(b.x,Y,t)],"#e6f6fb40");poly(g,[P(b.x+.25,Y,t-3),P(b.x+.5,Y,t-3),P(b.x+.2,Y,z+3),P(b.x-.02+.02,Y,z+3)],"#ffffff2e");[[[b.x,Y,z],[b.x,Y,t]],[[X,Y,z],[X,Y,t]],[[X,b.y,z],[X,b.y,t]],[[b.x,Y,t],[X,Y,t]],[[X,Y,t],[X,b.y,t]],[[b.x,b.y,t],[X,b.y,t]],[[b.x,b.y,t],[b.x,Y,t]]].forEach(([a,c])=>rod(g,a,c,1.3,"#c9ced6"))}
/* the corner by the hoop: table football at home, something local elsewhere */
const still_=()=>{};
const guitar=(g,x,y,z,c)=>{const[a,b]=iso(x,y,z);g.fillStyle=mix(c,-.35);[[0,-8,9],[0,-19,7]].forEach(([i,j,r])=>{g.beginPath();g.arc(a+i+1.4,b+j+.6,r,0,7);g.fill()});g.fillStyle=c;[[0,-8,9],[0,-19,7]].forEach(([i,j,r])=>{g.beginPath();g.arc(a+i,b+j,r,0,7);g.fill()});g.fillStyle="#1d1512";g.beginPath();g.arc(a,b-15,3,0,7);g.fill();limb(g,a,b-20,a,b-47,3.2,"#3a2112");g.fillStyle="#5c3a20";g.fillRect(a-3,b-53,6,7);limb(g,a,b-7,a,b-47,.8,"#f4efe0")};
const drum=(g,x,y,z,r,h,c)=>{const[a,b]=iso(x,y,z);g.fillStyle=mix(c,-.25);g.beginPath();g.ellipse(a,b,r,r*.5,0,0,7);g.fill();g.fillStyle=c;g.fillRect(a-r,b-h,r*2,h);g.fillStyle=mix(c,-.28);g.fillRect(a+r*.35,b-h,r*.65,h);for(let i=-2;i<=2;i++)limb(g,a+i*r*.42,b-h+2,a+i*r*.42+r*.2,b+r*.3,1,"#f4f6ee");g.fillStyle="#e0b13a";g.beginPath();g.ellipse(a,b-h,r+1,r*.5+1,0,0,7);g.fill();g.fillStyle="#f6f3ea";g.beginPath();g.ellipse(a,b-h-1,r-1,r*.5-1,0,0,7);g.fill()};
const CORNERS={
 // Memorabilia: what the region's fans would keep, not what they would cook on.
 cowbell:[(g,b)=>{const[a,c]=display(g,b,.95);poly(g,[[a-6,c-24],[a+7,c-24],[a+12,c],[a-11,c]],"#c9ced6");poly(g,[[a+3,c-24],[a+7,c-24],[a+12,c],[a+5,c]],"#9aa3ae");g.strokeStyle="#7a4226";g.lineWidth=3;g.beginPath();g.arc(a,c-27,5,Math.PI,0);g.stroke();g.fillStyle=ROOM.mat[1];g.fillRect(a-8,c-10,15,4);const[u,v]=iso(b.x+.35,b.y+.45,24);pigskin(g,u,v-3);const[s,t]=iso(b.x+1.5,b.y+.45,24);helm(g,s,t-6,"#8a5230","#5c341c");caseFront(g,b)},()=>{}],
 boots:[(g,b)=>{const{x,y,w,d}=b;[0,1].forEach(r=>{ob(g,x,y+r*.42,w,.4,0,r?6:20,"#6b4630");["#7a4226","#c98a4a","#2a2c36","#8c2a28"].forEach((c,i)=>{const[a,q]=iso(x+.28+i*.42,y+r*.42+.22,r?6:20);poly(g,[[a-4,q-19],[a+4,q-17],[a+4,q-6],[a+10,q-2],[a+10,q+1],[a-4,q-3]],r?mix(c,.12):c);poly(g,[[a-4,q-3],[a,q-1],[a,q+2],[a-4,q]],"#1d1512");g.fillStyle="#e6c88a";g.fillRect(a-2,q-14,4,1.6)})})},()=>{}],
 kayak:[(g,b)=>{const{x,y,w,d}=b;[.35,1.3].forEach(i=>{ob(g,x+i,y+.1,.12,.7,0,12,"#5c3a24");ob(g,x+i,y+.1,.12,.7,24,3,"#5c3a24");ob(g,x+i,y+.05,.12,.1,0,30,"#5c3a24")});[[12,"#e8812c"],[27,"#24a0a8"]].forEach(([z,c])=>{const P=(u,v,k=0)=>iso(x+.05+(u+.15)*.8,y+.05+(v+.12)*.65,z+k),h=(k,q)=>{g.fillStyle=q;g.beginPath();g.moveTo(...P(-.15,.45,k));g.quadraticCurveTo(...P(.9,-.12,k),...P(1.95,.45,k));g.quadraticCurveTo(...P(.9,1.02,k),...P(-.15,.45,k));g.fill()};h(0,mix(c,-.4));h(5,c);const[a,q]=P(.9,.45,6);g.save();g.translate(a,q);g.rotate(.46);g.fillStyle=mix(c,-.6);g.beginPath();g.ellipse(0,0,11,4.4,0,0,7);g.fill();g.restore()})},()=>{}],
 tires:[(g,b)=>{const t=(i,j,z)=>{disc(g,b.x+i,b.y+j,z,17,"#15171c",.52);disc(g,b.x+i,b.y+j,z+7,17,"#2c3038",.52);disc(g,b.x+i,b.y+j,z+7.4,9,"#0d0e11",.52)};[0,9,18,27].forEach(z=>t(.5,.45,z));disc(g,b.x+.5,b.y+.45,34.6,13.5,"#d9b23a",.52);disc(g,b.x+.5,b.y+.45,34.8,12,"#2c3038",.52);disc(g,b.x+.5,b.y+.45,35,9,"#0d0e11",.52);[0,9].forEach(z=>t(1.35,.5,z));const[a,q]=iso(b.x+1.35,b.y+.5,20);helm(g,a,q-3,"#c8322f","#f4f6ee")},()=>{}],
 papers:[(g,b)=>{[["#c8322f",.02],["#2f62a8",.62],["#e6a21f",1.22]].forEach(([c,i],k)=>{const x=b.x+i,Y=b.y+.72;ob(g,x+.05,b.y+.2,.42,.45,0,8,"#2a2c36");ob(g,x,b.y+.12,.52,.6,8,34,c);Yf(g,x+.07,x+.45,Y+.005,24,38,"#eef2f3");for(let j=0;j<3;j++)Yf(g,x+.11,x+.41,Y+.01,27+j*3.4,28.4+j*3.4,"#5b6577");Yf(g,x+.14,x+.38,Y+.005,13,17,mix(c,-.5))})},()=>{}],
 snare:[(g,b)=>{[[.45,.45,24,"#24508f"],[1.35,.5,18,"#8c2a28"]].forEach(([i,j,h,c])=>{const[a,q]=iso(b.x+i,b.y+j,0),r=15;g.fillStyle=c;g.beginPath();g.ellipse(a,q-2,r,r*.5,0,0,Math.PI);g.lineTo(a-r,q-h);g.lineTo(a+r,q-h);g.lineTo(a+r,q-2);g.fill();g.strokeStyle="#e9e4d6";g.lineWidth=1.3;for(let k=-2;k<3;k++){g.beginPath();g.moveTo(a+k*6-3,q-h+5);g.lineTo(a+k*6,q+3);g.lineTo(a+k*6+3,q-h+5);g.stroke()}[[0,"#d9b25a"],[-h,"#d9b25a"]].forEach(([z,k])=>{g.strokeStyle=k;g.lineWidth=3;g.beginPath();g.ellipse(a,q-2+z,r,r*.5,0,0,Math.PI);g.stroke()});g.fillStyle="#efe6d2";g.beginPath();g.ellipse(a,q-h-2,r,r*.5,0,0,7);g.fill();g.strokeStyle="#d9b25a";g.lineWidth=1.6;g.stroke();limb(g,a-9,q-h-3,a+5,q-h-9,2,"#7a4a2c");limb(g,a+9,q-h-1,a-4,q-h-9,2,"#7a4a2c")})},()=>{}],
 banjo:[(g,b)=>{ob(g,b.x,b.y+.1,b.w,.75,0,7,"#5c3a24");[[.45,"#efe6d2","#8a5a34"],[1.35,"#c98a4a","#5c341c"]].forEach(([i,c,k],n)=>{const[a,q]=iso(b.x+i,b.y+.5,7);limb(g,a,q-20,a+7,q-52,4,k);limb(g,a+7,q-52,a+9,q-59,6.4,mix(k,-.3));if(n){g.fillStyle=k;g.beginPath();g.ellipse(a,q-10,12,10,0,0,7);g.ellipse(a+2,q-23,8.5,7.5,0,0,7);g.fill()}g.fillStyle=k;g.beginPath();g.arc(a,q-13,n?0:13,0,7);g.fill();g.fillStyle=c;g.beginPath();if(n){g.ellipse(a-1,q-10,10,8.4,0,0,7);g.ellipse(a+1,q-22,6.8,6,0,0,7)}else g.arc(a,q-13,10.4,0,7);g.fill();if(n){g.fillStyle="#2a1a10";g.beginPath();g.arc(a,q-17,3,0,7);g.fill()}[-1.4,1.4].forEach(o=>limb(g,a+o,q-5,a+7+o,q-52,.7,"#2a1a10"))})},()=>{}],
 stones:[(g,b)=>{quad(g,b.x,b.y,b.w,b.d,.6,"#dfeaf2");disc(g,b.x+.9,b.y+.45,.9,25,"#8fb4d8",.5);disc(g,b.x+.9,b.y+.45,1,15,"#f4f6ee",.5);disc(g,b.x+.9,b.y+.45,1.1,6,"#c8322f",.5);[[.3,.3,"#c8322f"],[1.5,.35,"#e6a21f"],[1,.72,"#c8322f"]].forEach(([i,j,c])=>{disc(g,b.x+i,b.y+j,3,12,"#4a505c",.55);disc(g,b.x+i,b.y+j,9,12,"#8a93a3",.55);disc(g,b.x+i,b.y+j,11,8,c,.55);const[a,q]=iso(b.x+i,b.y+j,13);limb(g,a-4,q,a-4,q-6,2.4,c);limb(g,a-4,q-6,a+5,q-6,3.4,c)})},()=>{}],
 megaphone:[(g,b)=>{ob(g,b.x,b.y+.1,b.w,.7,0,9,"#4a2e1c");Yf(g,b.x+.1,b.x+b.w-.1,b.y+.805,2,7,"#e0b13a");const c="#c8322f",[a,q]=iso(b.x+.75,b.y+.45,9);
 g.save();g.translate(a,q-17);g.rotate(.2);const l=g.createLinearGradient(0,-17,0,17);l.addColorStop(0,mix(c,.3));l.addColorStop(.45,c);l.addColorStop(1,mix(c,-.45));g.fillStyle=l;g.beginPath();g.moveTo(-27,-4.5);g.lineTo(17,-17);g.lineTo(17,17);g.lineTo(-27,4.5);g.closePath();g.fill();g.fillStyle="#f4f1e6";g.beginPath();g.moveTo(-10,-9.3);g.lineTo(-1,-11.9);g.lineTo(-1,11.9);g.lineTo(-10,9.3);g.fill();g.fillStyle="#f4f1e6";rr(g,-32,-5.4,6,10.8,2,"#f4f1e6");g.strokeStyle="#2a1a10";g.lineWidth=2.6;g.beginPath();g.arc(4,-15,6,Math.PI*1.02,Math.PI*1.9);g.stroke();g.fillStyle="#f4f1e6";g.beginPath();g.ellipse(17,0,8.6,17.6,0,0,7);g.fill();g.fillStyle="#6b1512";g.beginPath();g.ellipse(17.6,0,6.8,15,0,0,7);g.fill();g.fillStyle="#2c0a08";g.beginPath();g.ellipse(15.4,0,3.4,8,0,0,7);g.fill();g.restore();
 [[.2,.95,"#e0b13a"],[1.62,.62,"#6b3f98"]].forEach(([i,j,k])=>{const[u,v]=iso(b.x+i,b.y+j,i<1?0:9);for(let n=0;n<44;n++){const t=n*2.4,r=4+(n*7)%10;limb(g,u,v-10,u+Math.cos(t)*r*1.15,v-10+Math.sin(t)*r*.9,2.2,mix(k,[-.35,0,.3,-.15][n%4]))}})},()=>{}],
 bassdrum:[(g,b)=>{const c=ROOM.key,G="#e0b13a",R=31;ob(g,b.x,b.y,b.w,b.d,0,5,"#3a2418");[.35,1.45].forEach(i=>{rod(g,[b.x+i,b.y+.1,5],[b.x+i,b.y+.85,5],4,"#2a2e37");rod(g,[b.x+i,b.y+.45,5],[b.x+.9,b.y+.45,16],4,"#2a2e37")});
  // the shell, back to front, then the head the band plays on
  for(let i=0;i<=16;i++){const[a,q]=iso(b.x+.9,b.y+.05+i*.05,41);g.save();g.translate(a,q);g.transform(1,.5,0,1,0,0);g.fillStyle=i<3||i>13?(i>13?G:mix(G,-.3)):mix(c,-.12);g.beginPath();g.arc(0,0,R,0,7);g.fill();g.restore()}
  const[a,q]=iso(b.x+.9,b.y+.86,41);g.save();g.translate(a,q);g.transform(1,.5,0,1,0,0);[[R,mix(G,.15)],[R-3,"#8a6414"],[R-4.5,"#f6f1e2"]].forEach(([n,k])=>{g.fillStyle=k;g.beginPath();g.arc(0,0,n,0,7);g.fill()});g.strokeStyle=c;g.lineWidth=2;g.beginPath();g.arc(0,0,R-9,0,7);g.stroke();fit(g,"SWAC",0,1,40,17,c,"center");g.restore();
  const[u,v]=iso(b.x+1.75,b.y+.7,5);limb(g,u-3,v,u+7,v-30,2.6,"#c9a27a");disc(g,b.x+1.75,b.y+.7,5,0,c);g.fillStyle="#f4f1e6";g.beginPath();g.arc(u+8,v-33,6,0,7);g.fill();g.fillStyle="#d6cfba";g.beginPath();g.arc(u+9.5,v-31.5,3.6,0,7);g.fill()},()=>{}],
 wagon:[(g,b)=>{ob(g,b.x+.1,b.y+.35,1.6,.5,0,8,"#5c3a24");const c="#9a6a3c";wheel(g,b.x+.95,b.y+.42,24,mix(c,-.35));wheel(g,b.x+.95,b.y+.52,24,c);const[a,q]=iso(b.x+.25,b.y+.8,8);limb(g,a,q,a,q-20,5,"#3f8a4a");limb(g,a,q-9,a-7,q-10,4,"#3f8a4a");limb(g,a-7,q-10,a-7,q-16,4,"#3f8a4a")},()=>{}],
 boards:[(g,b)=>{ob(g,b.x,b.y+.25,b.w,.3,0,7,"#7a5230");ob(g,b.x,b.y+.12,b.w,.08,30,3,"#7a5230");[0,1.7].forEach(i=>ob(g,b.x+i,b.y+.12,.1,.1,0,33,"#7a5230"));[["#f0bd3e","#e65c7a"],["#24a0a8","#f4f6ee"],["#e65c7a","#f0bd3e"],["#f4f6ee","#335ea8"]].forEach(([c,k],i)=>{const[a,q]=iso(b.x+.25+i*.43,b.y+.4,5);g.save();g.translate(a,q-27);g.rotate(.08);g.fillStyle=mix(c,-.35);g.beginPath();g.ellipse(1.6,.8,6.4,28,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(0,0,6.2,28,0,0,7);g.fill();g.fillStyle=k;g.fillRect(-5.4,-8,10.8,4);g.fillRect(-5.6,-1,11.2,2.4);g.fillStyle="#0004";g.fillRect(-.5,-26,1,52);g.restore()})},()=>{}],
 balls:[(g,b)=>{const{x,y,w,d}=b,K=['#c8322f','#335ea8','#e6a21f','#2f7d4a','#7b3f98','#24808a','#e8812c','#2a2c36'];[.02,w-.12].forEach(i=>ob(g,x+i,y+.1,.1,d-.2,0,46,'#3a2a20'));[6,29].forEach((z,r)=>{ob(g,x+.1,y+.15,w-.2,d-.3,z,3,'#8a5a34');for(let i=0;i<4;i++){const[a,q]=iso(x+.35+i*.37,y+d/2,z+3),c=K[r*4+i];g.fillStyle=mix(c,-.35);g.beginPath();g.arc(a+1,q-6,7,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(a,q-7,6.3,0,7);g.fill();g.fillStyle='#fff9';g.fillRect(a-4,q-11,3,2);g.fillStyle='#0009';g.fillRect(a+1,q-10,1.6,1.6);g.fillRect(a+3.4,q-9,1.6,1.6)}})},()=>{}],
 axe:[(g,b)=>{ob(g,b.x,b.y,b.w,b.d,0,8,"#4a2e1c");[.2,1.5].forEach(i=>{ob(g,b.x+i,b.y+.35,.12,.2,8,24,"#6b4226")});rod(g,[b.x+.05,b.y+.45,33],[b.x+1.75,b.y+.45,33],4.6,"#b98a5a");const[a,c]=iso(b.x+.3,b.y+.45,33);g.fillStyle="#c9ced6";g.beginPath();g.moveTo(a-5,c-6);g.lineTo(a+7,c-1);g.lineTo(a+12,c+15);g.quadraticCurveTo(a-1,c+18,a-14,c+9);g.closePath();g.fill();g.strokeStyle="#f4f6ee";g.lineWidth=1.6;g.beginPath();g.moveTo(a+12,c+15);g.quadraticCurveTo(a-1,c+18,a-14,c+9);g.stroke();
   const[u,v]=iso(b.x+1.1,b.y+.62,8);g.fillStyle="#7d4a30";g.beginPath();g.ellipse(u,v-9,9,10,0,0,7);g.fill();g.fillStyle="#d8c8a8";g.fillRect(u-9,v-12,18,6);g.fillStyle="#5c341c";g.fillRect(u-3,v-23,6,6);g.strokeStyle="#7d4a30";g.lineWidth=2;g.beginPath();g.arc(u+6,v-17,4,-1.5,1.6);g.stroke()},()=>{}],
 cannon:[(g,b)=>{const c=mix(ROOM.key==="#010101"?"#3a4a8a":ROOM.key,.12);wheel(g,b.x+.95,b.y+.12,15,c);rod(g,[b.x+.6,b.y+.45,16],[b.x+1.85,b.y+.45,4],5,mix(c,-.2));const[a,q]=iso(b.x-.1,b.y+.45,34),[u,v]=iso(b.x+1.25,b.y+.45,22);limb(g,a,q,u,v,13,"#2a2e37");limb(g,a+1,q-3,u,v-3,4,"#555c68");g.fillStyle="#2a2e37";g.beginPath();g.ellipse(a-3,q-1,5,8,-.5,0,7);g.fill();g.fillStyle="#0c0d10";g.beginPath();g.ellipse(a-4,q-1.5,3,5,-.5,0,7);g.fill();wheel(g,b.x+.95,b.y+.82,15,c)},()=>{}],
 sousa:[(g,b)=>{ob(g,b.x+.3,b.y+.1,1.2,.7,0,9,"#4a2e1c");const[a,c]=iso(b.x+.9,b.y+.45,9),G="#d9a92e",Dk="#9c7414";g.lineCap="round";[[7.5,Dk],[5,G],[1.4,"#fff0b0"]].forEach(([w,k])=>{g.strokeStyle=k;g.lineWidth=w;g.beginPath();g.ellipse(a,c-18,17,15,0,.5,Math.PI*2.05);g.quadraticCurveTo(a+20,c-34,a+9,c-42);g.stroke()});g.fillStyle=Dk;g.beginPath();g.ellipse(a+3,c-47,17,13,-.35,0,7);g.fill();g.fillStyle=G;g.beginPath();g.ellipse(a+2,c-48,15.5,11.5,-.35,0,7);g.fill();g.fillStyle="#7a5a10";g.beginPath();g.ellipse(a+3,c-47,6,4.5,-.35,0,7);g.fill();[-3,2,7].forEach(i=>{g.fillStyle="#f4f6ee";g.fillRect(a+i-2,c-20,3,8)})},()=>{}],
 bell:[(g,b)=>{const c="#6b4226";[.1,1.5].forEach(i=>{ob(g,b.x+i,b.y+.1,.16,.7,0,6,c);ob(g,b.x+i,b.y+.36,.16,.18,6,42,c)});ob(g,b.x,b.y+.36,b.w-.04,.18,46,6,mix(c,.08));const[a,q]=iso(b.x+.88,b.y+.45,46),B="#c9942a";g.fillStyle=mix(B,-.25);g.beginPath();g.ellipse(a,q+31,16,6,0,0,7);g.fill();g.fillStyle=B;g.beginPath();g.moveTo(a-6,q+4);g.quadraticCurveTo(a-9,q+22,a-16,q+30);g.lineTo(a+16,q+30);g.quadraticCurveTo(a+9,q+22,a+6,q+4);g.closePath();g.fill();g.fillStyle=mix(B,.4);g.fillRect(a-6,q+7,3,15);g.fillStyle=ROOM.mat[1];g.fillRect(a-12,q+23,24,3.4);disc(g,b.x+.88,b.y+.45,10,3.4,"#3a2a12")},()=>{}],
 nets:[(g,b)=>{const[a,c]=display(g,b,.45),[u,v]=iso(b.x+1.35,b.y+.45,24);ball(g,a,c-7);g.fillStyle="#d98e2e";g.beginPath();g.ellipse(u,v-22,12,5,0,0,7);g.fill();g.fillStyle="#2a1d16";g.beginPath();g.ellipse(u,v-22,9.5,3.6,0,0,7);g.fill();g.strokeStyle="#f4f6ee";g.lineWidth=1.2;for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(u+i*3.4,v-19);g.lineTo(u+i*1.6+2.4,v-9);g.lineTo(u+i*2-1,v-1);g.stroke();g.beginPath();g.moveTo(u+i*3.4,v-19);g.lineTo(u+i*1.6-2.4,v-9);g.lineTo(u+i*2+1,v-1);g.stroke()}caseFront(g,b)},()=>{}],
 luggage:[(g,b)=>{const{x,y,w,d}=b,G="#d9b25a";[[.2,.1],[.2,.72],[1.5,.1],[1.5,.72]].forEach(([i,j])=>{const[a,q]=iso(x+i+.08,y+j+.08,4);g.fillStyle="#15171c";g.beginPath();g.arc(a,q,4,0,7);g.fill()});ob(g,x,y,w,d,7,4,"#8c2a28");rod(g,[x+.08,y+.1,11],[x+.08,y+.1,54],3,G);
 const bag=(i,j,W,D,z,h,c)=>{ob(g,x+i,y+j,W,D,z,h,c);const Y=y+j+D+.005;[.16,W-.24].forEach(k=>Yf(g,x+i+k,x+i+k+.08,Y,z,z+h,mix(c,-.5)));const[a,q]=iso(x+i+W/2,Y,z+h-3);g.strokeStyle="#2a1a10";g.lineWidth=2;g.beginPath();g.ellipse(a,q+1,5,3.6,.46,0,Math.PI);g.stroke();[[.02,1],[W-.08,1],[.02,h-4],[W-.08,h-4]].forEach(([k,v])=>Yf(g,x+i+k,x+i+k+.06,Y,z+v,z+v+3,G))};
 bag(.2,.12,1.45,.68,11,15,"#8a5a34");bag(.3,.16,1.15,.6,26,12,"#2f6b58");bag(.42,.2,.8,.5,38,10,"#c98a4a");rod(g,[x+w-.1,y+.1,11],[x+w-.1,y+.1,54],3,G);rod(g,[x+.08,y+.8,11],[x+.08,y+.8,54],3,G);rod(g,[x+w-.1,y+.8,11],[x+w-.1,y+.8,54],3,G);[[.08,.1,.08,.8],[w-.1,.1,w-.1,.8],[.08,.1,w-.1,.1],[.08,.8,w-.1,.8]].forEach(([i,j,k,l])=>rod(g,[x+i,y+j,54],[x+k,y+l,54],3,G))},()=>{}],
 lockers:[(g,b)=>{[["#6b3f98","#f0bd3e"],["#2f7d4a","#f4f1e6"],["#e0a92e","#5a2a80"]].forEach(([c,k],i)=>{const x=b.x+i*.6;ob(g,x,b.y+.1,.58,.7,0,58,"#5a6472");const Y=b.y+.8,P=(o,z)=>iso(x+o,Y,z);poly(g,[P(.06,54),P(.52,54),P(.52,4),P(.06,4)],"#b9c2cf");poly(g,[P(.06,54),P(.52,54),P(.52,51),P(.06,51)],"#6d7786");poly(g,[P(.12,46),P(.22,50),P(.36,50),P(.46,46),P(.44,38),P(.4,40),P(.4,20),P(.18,20),P(.18,40),P(.14,38)],c);const[p,q]=P(.29,30);g.fillStyle=k;g.fillRect(p-3.5,q-4,3,9);g.fillRect(p+1.5,q-1.5,3,9);const[u,v]=P(.29,8);g.fillStyle="#f4f6ee";g.fillRect(u-6,v-1,5,4);g.fillRect(u+1,v+2,5,4)})},()=>{}],
 scorer:[(g,b)=>{[.1,1.55].forEach(i=>rod(g,[b.x+i,b.y+.45,0],[b.x+i,b.y+.45,26],4,"#4a2e1c"));ob(g,b.x-.02,b.y+.34,b.w+.02,.2,20,42,"#1f4a36");const Y=b.y+.54,P=(i,z)=>iso(b.x+i,Y,z),face=(i,z,s,n,c)=>{const[a,q]=P(i,z);g.save();g.transform(1,.5,0,1,a,q);txt(g,s,0,0,D(n),c,"center");g.restore()};face(.5,51,"HOME",9,"#f4f6ee");face(1.32,51,"AWAY",9,"#f4f6ee");[[.2,7],[.52,1],[1.02,6],[1.34,8]].forEach(([i,n])=>{poly(g,[P(i,47),P(i+.28,47),P(i+.28,27),P(i,27)],"#f1ead6");face(i+.14,31,String(n),16,"#1d2027")});poly(g,[P(.02,62),P(1.78,62),P(1.78,60),P(.02,60)],"#d9b25a")},()=>{}],
 piano:[(g,b)=>{ob(g,b.x,b.y,b.w,.42,0,42,"#2a1a16");ob(g,b.x,b.y+.42,b.w,.3,20,5,"#3a241c");[0,b.w-.1].forEach(i=>ob(g,b.x+i,b.y+.55,.1,.12,0,20,"#2a1a16"));poly(g,[iso(b.x+.08,b.y+.46,25.4),iso(b.x+b.w-.08,b.y+.46,25.4),iso(b.x+b.w-.08,b.y+.7,25.4),iso(b.x+.08,b.y+.7,25.4)],"#f6f3ea");for(let i=0;i<14;i++)if(i%7!==2&&i%7!==6)poly(g,[iso(b.x+.18+i*.115,b.y+.46,25.8),iso(b.x+.24+i*.115,b.y+.46,25.8),iso(b.x+.24+i*.115,b.y+.6,25.8),iso(b.x+.18+i*.115,b.y+.6,25.8)],"#15100d");const Y=b.y+.42;poly(g,[iso(b.x+.55,Y,40),iso(b.x+1.25,Y,40),iso(b.x+1.25,Y,29),iso(b.x+.55,Y,29)],"#efe6d2");ob(g,b.x+.6,b.y+.62,.7,.28,0,12,"#8c2a3a");mug(g,b.x+1.5,b.y+.2,42)},
  (g,b,now)=>{const[a,c]=iso(b.x+.25,b.y+.2,50);glow(g,a,c,34,"255,190,110",.5);if(calm)return;[0,1,2].forEach(i=>{const k=((now/2600)+i/3)%1;g.globalAlpha=1-k;txt(g,i%2?"\u266a":"\u266b",a+26+Math.sin(k*6+i)*8,c-k*30,S(13),"#ffe9a8","center")});g.globalAlpha=1}],
 haybale:[(g,b)=>{const{x,y}=b,bale=(i,j,z)=>{const c="#d8b35a";ob(g,x+i,y+j,.98,.8,z,16,c);for(let k=0;k<9;k++)Yf(g,x+i+.05+k*.1,x+i+.08+k*.1,y+j+.805,z+2+k*5%7,z+7+k*5%7,mix(c,k%2?-.3:.3));[.26,.68].forEach(k=>{Yf(g,x+i+k,x+i+k+.05,y+j+.81,z,z+16,"#8c2a28");quad(g,x+i+k,y+j,.05,.8,z+16.2,"#8c2a28")})};bale(0,.05,0);bale(.98,.05,0);bale(.42,.05,16);
 const[a,q]=iso(x+.92,y+.45,33),h="#8a5a34";g.fillStyle="#0004";g.beginPath();g.ellipse(a+2,q+2,19,8,0,0,7);g.fill();g.fillStyle=mix(h,-.25);g.beginPath();g.ellipse(a,q,19,7.6,0,0,7);g.fill();g.fillStyle=h;g.beginPath();g.ellipse(a,q-1.8,18.6,7,0,0,7);g.fill();g.fillStyle=mix(h,.12);g.beginPath();g.moveTo(a-10,q-2);g.quadraticCurveTo(a-10,q-17,a-4,q-17);g.quadraticCurveTo(a,q-13,a+4,q-17);g.quadraticCurveTo(a+10,q-17,a+10,q-2);g.quadraticCurveTo(a,q+3,a-10,q-2);g.fill();g.strokeStyle="#2a1a10";g.lineWidth=3;g.beginPath();g.moveTo(a-10,q-4);g.quadraticCurveTo(a,q+1,a+10,q-4);g.stroke()},()=>{}],
 bowl:[(g,b)=>{ob(g,b.x,b.y,b.w,b.d,0,9,"#7a4e2d");flat(g,b,9.4,"#d8a868",.06);[.2,.4,.6].forEach(j=>rod(g,[b.x+.1,b.y+j+.05,9.6],[b.x+b.w-.1,b.y+j+.05,9.6],.8,"#a87844"));ob(g,b.x-.02,b.y,.1,b.d,9,24,"#2c4a78");[[.35,.45],[.5,.3],[.5,.6],[.65,.15],[.65,.45],[.65,.75]].reverse().sort((p,q)=>p[0]+p[1]-q[0]-q[1]).forEach(([i,j])=>{const[a,c]=iso(b.x+.75-i,b.y+j,9.5);g.fillStyle="#f6f3ea";g.beginPath();g.ellipse(a,c-5,3.4,5.4,0,0,7);g.fill();g.fillRect(a-1.5,c-15,3,7);g.beginPath();g.arc(a,c-15.5,2.4,0,7);g.fill();g.fillStyle="#c8322f";g.fillRect(a-1.6,c-12.4,3.2,1.8)});[["#335ea8",1.2,.25],["#c8322f",1.5,.5],["#1d2027",1.25,.68]].forEach(([c,i,j])=>{disc(g,b.x+i,b.y+j,16,6.6,c);const p=iso(b.x+i,b.y+j,18);g.fillStyle="#ffffff99";g.fillRect(p[0]-3,p[1]-2,2,2)})},still_],
 guitars:[(g,b)=>{ob(g,b.x,b.y+.1,b.w,.7,0,6,"#6b4226");ob(g,b.x+1.15,b.y+.15,.55,.5,6,26,"#23262d");const Y=b.y+.65;poly(g,[iso(b.x+1.2,Y,27),iso(b.x+1.65,Y,27),iso(b.x+1.65,Y,10),iso(b.x+1.2,Y,10)],"#8a7a5c");[["#c97a2f",.22],["#8c2a28",.55],["#e0b96a",.88]].forEach(([c,i])=>guitar(g,b.x+i,b.y+.55,7,c));const p=iso(b.x+1.8,b.y+.8,0);limb(g,p[0],p[1],p[0],p[1]-50,1.8,"#7a808e");limb(g,p[0],p[1]-50,p[0]-8,p[1]-54,1.8,"#7a808e");g.fillStyle="#c9ced6";g.fillRect(p[0]-12,p[1]-57,6,6)},(g,b)=>{const p=iso(b.x+1.42,b.y+.68,29);g.fillStyle="#ff5a4d";g.fillRect(p[0]-1,p[1]-1,2.6,2.6);glow(g,p[0],p[1],9,"255,90,80",.7)}],
 drums:[(g,b)=>{const c=mix(ROOM.key,.06);drum(g,b.x+.5,b.y+.35,0,19,30,c);drum(g,b.x+1.45,b.y+.35,8,12,14,"#c8322f");[[1.3,.2],[1.6,.2],[1.45,.6]].forEach(([i,j])=>rod(g,[b.x+i,b.y+j,0],[b.x+1.45,b.y+.35,9],1.8,"#c9ced6"));const p=iso(b.x+1,b.y+.05,0);limb(g,p[0],p[1],p[0],p[1]-52,1.8,"#7a808e");[["#e6b83a",-52],["#c9942a",-48]].forEach(([k,j])=>{g.fillStyle=k;g.beginPath();g.ellipse(p[0],p[1]+j,15,4.4,.2,0,7);g.fill()});limb(g,...iso(b.x+1.3,b.y+.35,25),...iso(b.x+1.75,b.y+.55,29),2,"#d8b080");limb(g,...iso(b.x+1.35,b.y+.5,25),...iso(b.x+1.6,b.y+.8,29),2,"#d8b080")},still_],
 oars:[(g,b)=>{[.25,1.45].forEach(i=>{rod(g,[b.x+i,b.y+.1,0],[b.x+i,b.y+.75,24],3,"#5c3a20");rod(g,[b.x+i,b.y+.75,0],[b.x+i,b.y+.1,24],3,"#5c3a20")});const P=(i,j,z)=>iso(b.x+.02+(i+.35)*.69,b.y+j,z);poly(g,[P(-.35,.42,24),P(.3,.68,18),P(1.6,.68,18),P(2.2,.42,24),P(1.6,.66,26),P(.3,.66,26)],"#8a4a26");poly(g,[P(-.35,.42,25),P(.3,.2,26),P(1.6,.2,26),P(2.2,.42,25),P(1.6,.66,26),P(.3,.66,26)],"#c98a4a");poly(g,[P(.35,.42,26.3),P(.6,.3,26.3),P(1.35,.3,26.3),P(1.6,.42,26.3),P(1.35,.56,26.3),P(.6,.56,26.3)],"#4a2816");[["#c8322f",.1],["#f4f6ee",.32]].forEach(([c,i])=>{rod(g,[b.x+i,b.y+.08,0],[b.x+i,b.y+.08,54],2.2,"#d8b080");const p=P(i,.08,56);g.fillStyle=c;g.fillRect(p[0]-4,p[1]-11,8,15)})},still_],
 skis:[(g,b)=>{ob(g,b.x,b.y+.3,b.w,.18,0,5,"#6b4a30");[0,b.w-.1].forEach(i=>ob(g,b.x+i,b.y+.32,.1,.14,5,34,"#6b4a30"));ob(g,b.x,b.y+.34,b.w,.1,30,4,"#8a6440");["#c8322f","#335ea8","#e6a21f","#2f7d4a"].forEach((c,i)=>[0,.13].forEach(o=>{const p=iso(b.x+.25+i*.38+o,b.y+.52,5);g.fillStyle=c;g.fillRect(p[0]-1.8,p[1]-54,3.6,54);g.beginPath();g.arc(p[0],p[1]-54,1.8,0,7);g.fill();g.fillStyle="#ffffffaa";g.fillRect(p[0]-1.8,p[1]-34,3.6,4)}));[[.4,"#c8322f"],[1.1,"#335ea8"]].forEach(([i,c])=>[0,.22].forEach(o=>{ob(g,b.x+i+o,b.y+.62,.16,.28,0,4,"#23262d");ob(g,b.x+i+o,b.y+.62,.16,.15,4,8,c)}))},still_],
 hockey:[(g,b)=>{[[.1,.1],[b.w-.2,.1],[.1,b.d-.2],[b.w-.2,b.d-.2]].forEach(([i,j])=>ob(g,b.x+i,b.y+j,.12,.12,0,17,"#23262d"));ob(g,b.x,b.y,b.w,b.d,15,11,ROOM.key==="#010101"?"#335ea8":mix(ROOM.key,-.1));flat(g,b,26.4,"#eaf3fb",.08);const F=(x0,x1,c)=>poly(g,[iso(b.x+x0,b.y+.08,26.7),iso(b.x+x1,b.y+.08,26.7),iso(b.x+x1,b.y+b.d-.08,26.7),iso(b.x+x0,b.y+b.d-.08,26.7)],c);F(.88,.93,"#c8322f");F(.6,.65,"#335ea8");F(1.16,1.21,"#335ea8")},
  (g,b,now)=>{const t=calm?1:now/420;[["#c8322f",.35],["#335ea8",1.45]].forEach(([c,x],i)=>{const o=Math.sin(t*1.3+i*2)*.22;disc(g,b.x+x,b.y+.45+o,30,5.4,c,.62);disc(g,b.x+x,b.y+.45+o,34,2.8,mix(c,.3),.7)});disc(g,b.x+.9+Math.sin(t)*.42,b.y+.45+Math.sin(t*1.7)*.24,28,3,"#1d2027",.6);const[a,c]=iso(b.x+.9,b.y+.45,58);g.globalAlpha=.16;poly(g,[iso(b.x,b.y+b.d,52),iso(b.x+b.w,b.y+b.d,52),iso(b.x+b.w,b.y+b.d,26),iso(b.x,b.y+b.d,26)],"#dff0ff");g.globalAlpha=1;glow(g,a,c+28,34,"200,225,255",.25)}],
 rockers:[(g,b)=>{
  // Two rocking chairs on either side of the checkers, facing each other.
  const Y=b.y+.18,R=(i,k,c)=>{const X=b.x+i;[0,.48].forEach(o=>{const p=iso(X-.1,Y+o,2),q=iso(X+.62,Y+o,2);g.strokeStyle=mix(c,-.3);g.lineWidth=2.6;g.beginPath();g.moveTo(p[0],p[1]-2);g.quadraticCurveTo((p[0]+q[0])/2,(p[1]+q[1])/2+5,q[0],q[1]-2);g.stroke()});
   const back=()=>{const u=X+(k>0?0:.44);[0,.15,.3,.45].forEach(o=>ob(g,u,Y+o,.07,.08,15,27,c));ob(g,u,Y,.07,.54,41,5,c)},side=o=>{[.03,.43].forEach(e=>ob(g,X+e,Y+o,.06,.06,3,e>.2===k>0?21:10,c));ob(g,X,Y+o,.5,.08,24,2.4,c)};
   if(k>0)back();side(0);ob(g,X,Y,.5,.54,12,3,c);side(.46);if(k<0)back()};
  R(0,1,"#f0ece2");barrel(g,b.x+.92,b.y+.5,0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)poly(g,[iso(b.x+.76+i*.08,b.y+.34+j*.08,23),iso(b.x+.84+i*.08,b.y+.34+j*.08,23),iso(b.x+.84+i*.08,b.y+.42+j*.08,23),iso(b.x+.76+i*.08,b.y+.42+j*.08,23)],(i+j)%2?"#c8322f":"#1d1512");R(1.32,-1,"#f0ece2")},still_],
 cruiser:[(g,b)=>{const Y=b.y+.5,w=[.35,1.45].map(i=>iso(b.x+i,Y,12)),P=(i,z)=>iso(b.x+i,Y,z);w.forEach(([a,c])=>{g.save();g.transform(1,.5,0,1,a,c);g.strokeStyle="#1d2027";g.lineWidth=3.4;g.beginPath();g.arc(0,0,12,0,7);g.stroke();g.strokeStyle="#f4f1e6";g.lineWidth=1.6;g.beginPath();g.arc(0,0,10,0,7);g.stroke();for(let i=0;i<4;i++){const t=i*Math.PI/4;limb(g,-Math.cos(t)*9,-Math.sin(t)*9,Math.cos(t)*9,Math.sin(t)*9,.8,"#c9ced6")}g.restore()});const L1=(p,q,k=3.6,c="#e65c7a")=>limb(g,...P(...p),...P(...q),k,c);L1([.35,12],[.7,28]);L1([.35,12],[.85,11]);L1([.7,28],[.85,11]);L1([.7,28],[1.25,30]);L1([.85,11],[1.25,30]);L1([1.45,12],[1.2,38]);L1([.7,28],[.66,34],3,"#c9ced6");L1([.55,35],[.8,35],6,"#8a5a34");L1([1.2,38],[1.05,42],2.6,"#c9ced6");L1([1.05,42],[.96,41],4,"#8a5a34");ob(g,b.x+1.3,Y-.12,.34,.3,30,10,"#c9a27a");const p=P(1.46,42);[["#ffd046",-4],["#e65c7a",2],["#24cad2",7]].forEach(([c,i])=>{g.fillStyle=c;g.fillRect(p[0]+i-2,p[1]-4,5,5)})},still_],
 lighthouse:[(g,b)=>{const cx=b.x+.9,cy=b.y+.45;[[.5,.62],[1.35,.6],[.55,.2],[1.3,.2],[.9,.75]].forEach(([i,j],k)=>{disc(g,b.x+i,b.y+j,3,13-k%2*2,"#5b6470",.6);disc(g,b.x+i-.04,b.y+j-.04,6,9,"#828c99",.6)});const[a,q]=iso(cx,cy,6),R=z=>13-z*.1;
 for(let i=0;i<5;i++){const z=i*10,u=R(z),v=R(z+10),c=i%2?"#f4f1e6":"#c8322f",l=g.createLinearGradient(a-u,0,a+u,0);l.addColorStop(0,mix(c,.12));l.addColorStop(.45,c);l.addColorStop(1,mix(c,-.45));g.fillStyle=l;g.beginPath();g.moveTo(a-u,q-z);g.ellipse(a,q-z,u,u*.42,0,Math.PI,0,true);g.lineTo(a+v,q-z-10);g.ellipse(a,q-z-10,v,v*.42,0,0,Math.PI);g.fill()}
 g.fillStyle="#2a2c36";g.fillRect(a-2.6,q-1,5.2,9);g.fillStyle="#ffd27a";g.fillRect(a-1.6,q-27,3.4,5);g.fillStyle="#2a2c36";g.beginPath();g.ellipse(a,q-50,11.5,4.6,0,0,7);g.fill();g.fillStyle="#ffe9a8";g.fillRect(a-5.5,q-63,11,12);g.strokeStyle="#2a2c36";g.lineWidth=1.3;[-5.5,-1.8,1.8,5.5].forEach(k=>{g.beginPath();g.moveTo(a+k,q-51);g.lineTo(a+k,q-63);g.stroke()});poly(g,[[a-8,q-62],[a+8,q-62],[a,q-71]],"#c8322f");glow(g,a,q-57,46,"255,225,150",.6)},()=>{}],
 canoe:[(g,b)=>{const P=(i,j,z)=>iso(b.x+.02+(i+.3)*.73,b.y+j,z);[.35,1.4].forEach(i=>{rod(g,[b.x+i,b.y+.1,0],[b.x+i,b.y+.7,20],3,"#5c3a20");rod(g,[b.x+i,b.y+.7,0],[b.x+i,b.y+.1,20],3,"#5c3a20")});const c="#2f7d4a";poly(g,[P(-.3,.42,34),P(.2,.72,24),P(1.6,.72,24),P(2.1,.42,34),P(1.7,.6,13),P(.1,.6,13)],c);poly(g,[P(-.3,.42,34),P(.2,.72,24),P(1.6,.72,24),P(2.1,.42,34),P(1.6,.14,25),P(.2,.14,25)],"#c9a27a");poly(g,[P(-.05,.42,29),P(.25,.62,24.6),P(1.55,.62,24.6),P(1.85,.42,29),P(1.55,.24,24.6),P(.25,.24,24.6)],"#6b4226");[.5,1.25].forEach(i=>poly(g,[P(i,.2,26),P(i+.14,.2,26),P(i+.14,.66,26),P(i,.66,26)],"#e0c08a"));limb(g,...P(.4,.3,27),...P(1.5,.6,32),2.4,"#e0b13a");const p=P(1.55,.62,33);g.fillStyle="#c8322f";g.beginPath();g.ellipse(p[0],p[1],8,4,.5,0,7);g.fill()},still_],
 arcade:[(g,b)=>{[["#7b3f98","#24cad2"],["#c8322f","#ffd046"]].forEach(([c,k],i)=>{const x=b.x+i*.92,w=.8;ob(g,x,b.y+.05,w,.75,0,24,c);ob(g,x,b.y+.05,w,.38,24,34,c);const Y=b.y+.43;poly(g,[iso(x+.08,Y,46),iso(x+w-.08,Y,46),iso(x+w-.08,Y,28),iso(x+.08,Y,28)],"#0c1118");poly(g,[iso(x+.02,Y,57),iso(x+w-.02,Y,57),iso(x+w-.02,Y,49),iso(x+.02,Y,49)],k);[[.2,.55,"#ff5a4d"],[.42,.6,"#ffe08a"],[.6,.55,"#5fe08a"]].forEach(([u,v,q])=>disc(g,x+u,b.y+v,26,2.4,q,.6));poly(g,[iso(x+.3,b.y+.8,15),iso(x+.5,b.y+.8,15),iso(x+.5,b.y+.8,8),iso(x+.3,b.y+.8,8)],"#e0b13a")})},
  (g,b,now)=>{[0,1].forEach(i=>{const x=b.x+i*.92+.08,Y=b.y+.435,n=.64;attract((a,z,w,h,c)=>{const e=Math.min(1,a+w),f=Math.min(1,z+h);a=Math.max(0,a);z=Math.max(0,z);if(e>a&&f>z)Yf(g,x+a*n,x+e*n,Y,28+z*18,28+f*18,c)},now,i+1)})}],
 foos:[(g,b)=>foos(g,b),(g,b,n)=>foosLive(g,b,n)],
 boards:[(g,b)=>{box(g,b.x,b.y+.3,b.w,.14,0,8,"#c9a27a","#a8804e","#8a6538");box(g,b.x,b.y+.3,.1,.14,8,30,"#c9a27a","#a8804e","#8a6538");box(g,b.x+b.w-.1,b.y+.3,.1,.14,8,30,"#c9a27a","#a8804e","#8a6538");
   [["#e65c7a","#fff8e8",56],["#fff8e8","#24cad2",64],["#e6a21f","#c8322f",58],["#24cad2","#fff8e8",50]].forEach(([c,k,h],i)=>{const[a,d]=iso(b.x+.3+i*.4,b.y+.5,3);g.fillStyle="#0004";g.beginPath();g.ellipse(a+1.5,d-h/2+1,6.4,h/2,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(a,d-h/2,6.2,h/2,0,0,7);g.fill();g.fillStyle=k;g.fillRect(a-1,d-h+4,2,h-8);g.fillRect(a-5.6,d-h*.45,11.2,3)});box(g,b.x,b.y+.24,b.w,.08,30,4,"#c9a27a","#a8804e","#8a6538")},()=>{}]};
/* what hangs on the free wall, a set of its own for each room; drawn under the
   flags and screens so it never covers them */
const pin=(g,x,y,k)=>{g.save();g.translate(x,y);g.scale(k,k);g.beginPath();g.moveTo(-4,0);g.bezierCurveTo(-12,-16,-9,-26,-4,-34);g.bezierCurveTo(-8,-44,-5,-50,0,-50);g.bezierCurveTo(5,-50,8,-44,4,-34);g.bezierCurveTo(9,-26,12,-16,4,0);g.closePath();g.restore()};
const photo=(g,x,y,w,h,f)=>{g.save();slab3(g,x,y,w,h,1,"#6b4630",4);photoIn(g,x,y,w,h,f);gleam(g,x,y,w,h,1);g.restore()},photoIn=(g,x,y,w,h,f)=>{rr(g,x,y,w,h,1,"#2a1a10");rr(g,x+2,y+2,w-4,h-4,0,"#d9cfb8");f(x+4,y+4,w-8,h-8)};
// Things on the wall are solid: a shadow on the wall, a side as deep as the piece
// is thick (d is 1 on the left wall, -1 on the back wall) and light from above.
const solid=(g,a,c,t,ln=1.1)=>{g.lineJoin=g.lineCap="round";g.save();g.translate(t+2.5,t+4);g.fillStyle="#0005";g.fill(a);g.restore();
 for(let k=0;k<t;k+=.5){g.save();g.translate(k,k);g.fillStyle=g.strokeStyle=mix(c,-.62+.2*k/t);g.lineWidth=.8;g.fill(a);g.stroke(a);g.restore()}
 g.save();g.translate(t,t);const q=g.createLinearGradient(2,0,22,24);q.addColorStop(0,mix(c,.34));q.addColorStop(.45,c);q.addColorStop(1,mix(c,-.36));g.fillStyle=q;g.fill(a);g.save();g.clip(a);g.translate(1,1);g.strokeStyle="#ffffff8c";g.lineWidth=1.5;g.stroke(a);g.translate(-1.5,-1.5);g.strokeStyle=mix(c,-.6);g.lineWidth=ln;g.stroke(a);g.restore();g.strokeStyle=mix(c,-.66);g.lineWidth=.9;g.stroke(a);g.restore()};
const slab3=(g,x,y,w,h,q,c,t,d=1)=>{rr(g,x+d*(t+2),y+t+3,w,h,q,"#0005");for(let k=0;k<t;k+=.5)rr(g,x+d*k,y+k,w,h,q,mix(c,-.6+.18*k/t));g.translate(d*t,t)};
const gleam=(g,x,y,w,h,q)=>{const l=g.createLinearGradient(x,y,x+w*.6,y+h);l.addColorStop(0,"#ffffff38");l.addColorStop(.4,"#ffffff00");l.addColorStop(1,"#00000038");rr(g,x,y,w,h,q,l);g.fillStyle="#ffffff59";g.fillRect(x+q,y,w-2*q,.9)};
const HUNG={
 'MAC'(g){
  onLeft(g,11.75,132,g=>{slab3(g,0,0,66,78,5,"#39424f",5);rr(g,0,0,66,78,5,"#0c1118");gleam(g,0,0,66,78,5);g.save();g.shadowBlur=9;g.lineWidth=2.4;[["#ff6a5c",22,60,1],["#ff6a5c",44,60,1]].forEach(([c,x,y,k])=>{g.shadowColor=c;g.strokeStyle=c;pin(g,x,y-4,k*.82);g.stroke()});g.shadowColor="#4fd1ff";g.strokeStyle="#8fe3ff";g.beginPath();g.arc(33,48,10.5,0,7);g.stroke();g.shadowColor=ROOM.glow;txt(g,"LANES OPEN",33,72,D(12),ROOM.glow,"center");g.restore()});
  onLeft(g,9.35,66,g=>[0,1,2].forEach(i=>photo(g,i*33,0,29,24,(x,y,w,h)=>{g.fillStyle="#8d8676";g.fillRect(x,y,w,h);g.fillStyle="#4e493f";if(i===1){g.fillRect(x,y+8,w,h-8);[3,9,15].forEach(k=>g.fillRect(x+k,y+1,2.4,9))}else for(let k=0;k<5;k++){g.beginPath();g.arc(x+2.6+k*4,y+6,1.9,0,7);g.fill();g.fillRect(x+.8+k*4,y+8.4,3.6,h-8.4)}})));}};
/* Each room's own set: a sign for the front of the left wall (outline, words,
   look, color), three pieces under the flags (shape, colors) and six
   keepsakes for the shelf under the screens. No set is used twice. */
const DECOR={
 '':[0,['M2 7H26V11A2 2 0 0 0 26 15V19H2V15A2 2 0 0 0 2 11ZM9 9V17',['#efe6d2','#e6a21f','#c8322f']],['hoop','mug','foot','cup','helm','hoop'],1],
 'SEC':[['M20 34C6 34 4 14 20 13C36 14 34 34 20 34ZM20 13C19 9 21 6 25 5M20 13C26 13 30 10 31 6C26 5 21 7 20 13M20 14C16 20 16 28 20 33','PEACHES','tin','#e8812c'],['M3 3L27 11L3 19Z',['#9e1b32','#e6a21f','#24508f']],['foot','bell','helm','mug','foot','cup'],1],
 'BIG TEN':[['M20 4C27 10 28 24 20 35C12 24 13 10 20 4ZM15 13H25M14 18H26M14 23H26M20 5V34M13 22C7 22 6 30 20 35C34 30 33 22 27 22','SWEET CORN','tin','#e6a21f'],['M1 12C6 3 22 3 27 12C22 21 6 21 1 12ZM8.6 12H19.4M10.5 9.6V14.4M14 9.6V14.4M17.5 9.6V14.4M5 7.6C6.6 10 6.6 14 5 16.4M23 7.6C21.4 10 21.4 14 23 16.4',['#8a4a26','#9a5a2e','#8a4a26']],['helm','jug','foot','mug','hoop','lamp'],1],
 'BIG 12':[['M12 5H24V22L34 27V32H12ZM12 28H34M12 10H24M15 15L18 18L21 15','BOOT TOWN','neon','#ff8a4c'],['M2 5C4 12 10 12 12 9H16C18 12 24 12 26 5C27 13 21 15 18 15L16 23H12L10 15C7 15 1 13 2 5Z',['#efe6d2','#d8c8a8','#efe6d2']],['boot','foot','bell','pot','boot','helm'],1],
 'ACC':[0,['M14 3A9 9 0 1 0 14.1 3ZM5 12H23M14 3V21M8 5C12 9 12 15 8 19M20 5C16 9 16 15 20 19',['#d8702a','#c8602a','#e08a3c']],['hoop','cup','hoop','jug','foot','book'],1],
 'PAC-12':[['M20 3L28 14H24L31 23H26L34 32H6L14 23H9L16 14H12ZM20 32V37','TIMBER','wood','#f0e2c0'],['M8 3C2 8 5 17 8 23C11 17 14 8 8 3ZM20 3C14 8 17 17 20 23C23 17 26 8 20 3ZM5 9H11M5 14H11M17 9H23M17 14H23',['#c9a878','#b98a5a','#c9a878']],['lamp','book','foot','log','helm','mug'],1],
 'BIG EAST':[0,['M14 2A10 10 0 1 0 14.1 2ZM10 8H18V11H13V17H10Z',['#c8322f','#2f62a8','#2f7d4a']],['hoop','cup','hoop','mug','book','hoop'],1],
 'AMERICAN':[['M14 29A5 4 0 1 1 13.9 29M18 29V7L31 4V25M31 25A5 4 0 1 1 30.9 25M18 12L31 9','LIVE JAZZ','neon','#c98aff'],['M2 11H18L26 5V19L18 13H2ZM7 13V18H15V13M8 11V7M11 11V7M14 11V7',['#d9a92e','#e8c060','#c9912a']],['drum','horn','foot','disc','drum','mug'],1],
 'MOUNTAIN WEST':[['M4 32H36M7 32V22H14V32M17 32V17H25V32M28 32V24H34V32M12 11A6 6 0 1 1 24 11','HIGH DESERT','tin','#24808a'],['M14 0L16.4 5.2L21.6 2.6L20.8 8.2L26.6 8.8L22.6 13L26.6 17.2L20.8 17.8L21.6 23.4L16.4 20.8L14 26L11.6 20.8L6.4 23.4L7.2 17.8L1.4 17.2L5.4 13L1.4 8.8L7.2 8.2L6.4 2.6L11.6 5.2ZM14 7.6A5.4 5.4 0 1 0 14.1 7.6',['#e0703c','#e6a21f','#24808a']],['pot','foot','boot','lamp','helm','pot'],1],
 'SUN BELT':[['M10 8A15 15 0 1 0 32 26A12 12 0 0 1 10 8ZM26 8L28 12L32 13L28 15L26 19L24 15L20 13L24 12Z','BAYOU','neon','#ffc23c'],['M13 4C19 4 21.4 8 21.6 10C23 8.6 27 9 27 12.4C27 15.6 23 16 21.6 14.6C21.4 17 19 20.6 13 20.6C11.6 20.6 10 20.4 9 20L6 23.4L3.4 21.6L5.6 17.6C4.4 16 4 14 4 12.4L1 12L4.2 10.6C4.4 9 4.8 8 5.6 7L3.4 3L6 1.4L9 4.6C10 4.2 11.6 4 13 4ZM17.6 5L19 1.6L22 3L20.4 7M17.6 19.6L19 23L22 21.6L20.4 17.8M9 8L16 8L18.4 12.3L16 16.6H9L6.6 12.3ZM16 8L17.4 5.4M9 8L7.6 6M16 16.6L17.4 19.2M9 16.6L7.6 18.8',['#5a8a44','#8a7a3c','#5a8a44']],['foot','lamp','duck','jug','helm','mug'],1],
 'MAC':[0,0,['cup','hoop','mug','foot','cup','book'],1],
 'CUSA':[['M11 6C2 20 8 35 20 35C32 35 38 20 29 6L24 8C30 20 27 29 20 29C13 29 10 20 16 8Z','RINGERS','wood','#e8c878'],['M14 2L17 10H26L19 15L21 23L14 18L7 23L9 15L2 10H11Z',['#c8322f','#efe6d2','#335ea8']],['bell','foot','cup','hoop','boot','jug'],1],
 'A-10':[['M11 22V12C11 5 29 4 30 14C31 20 28 24 27 26H12C9 26 5 23 6 18C7 15 11 16 14 19M12 26V34H27V26M12 30H27','FIGHT NIGHT','poster','#c8322f'],['M1 9H9A6 6 0 0 1 19 9H27V15H19A6 6 0 0 1 9 15H1ZM14 8V16M10 12H18',['#d9a92e','#c9ced6','#d9a92e']],['bell','cup','hoop','glove','bell','cup'],1],
 'AMERICA EAST':[['M20 4V36M6 12L34 28M6 28L34 12M20 10L16 6M20 10L24 6M20 30L16 34M20 30L24 34M11 15L6 17M11 25L6 23M29 15L34 17M29 25L34 23','SNOW DAY','neon','#8fe3ff'],['M7 21V11C7 3 16 2 17 9V12C20 8 25 11 22 15L17 21ZM7 17H18',['#c8322f','#2f7d4a','#335ea8']],['mug','hoop','lamp','book','mug','log'],1],
 'ASUN':[['M20 36C19 28 20 20 23 13M23 13C16 8 10 10 7 16C13 13 18 13 23 13C28 9 34 11 36 17C31 14 27 13 23 13C20 7 24 3 30 4C26 7 24 9 23 13M12 36H30','GULF SIDE','neon','#4fe0c0'],['M2 12C7 4 17 4 21 11L27 6V18L21 13C17 20 7 20 2 12ZM7 10V11',['#3f9ac0','#e8812c','#2f7d4a']],['duck','hoop','shell','pot','foot','shell'],1],
 'BIG SKY':[['M3 33L15 11L21 21L26 14L37 33ZM11 18L15 21L19 18M24 18L26 20L29 18','FRESH POWDER','poster','#335ea8'],['M14 11C19 11 23 16 21.5 20C20 23.6 17 21.6 14 21.6C11 21.6 8 23.6 6.5 20C5 16 9 11 14 11ZM5 7A2.6 3.4 0 1 0 5.1 7ZM11 2A2.7 3.6 0 1 0 11.1 2ZM17 2A2.7 3.6 0 1 0 17.1 2ZM23 7A2.6 3.4 0 1 0 23.1 7Z',['#8a5a34','#c9ced6','#8a5a34']],['log','foot','mug','helm','lamp','log'],1],
 'BIG SOUTH':[['M7 5V37M7 6H34V25H7M14 6V25M21 6V25M27 6V25M7 12H34M7 19H34','FULL SPEED','tin','#c8322f'],['M14 2A10 10 0 1 0 14.1 2ZM14 7A5 5 0 1 0 14.1 7ZM14 2V7M14 17V22M4 12H9M19 12H24',['#c9ced6','#aab2be','#c9ced6']],['cup','helm','cup','foot','wheel','cup'],1],
 'BIG WEST':[['M4 31C8 31 10 24 12 18C16 8 28 6 33 15C27 12 22 16 24 21C26 27 32 28 37 28M4 35H36M17 20C18 26 21 30 25 31','SURF REPORT','neon','#ff8fc0'],['M1 7C4 7 5 9.4 7.5 10H20.5C23 9.4 24 7 27 7V10.4C24.6 11 23.6 14 20.5 14H7.5C4.4 14 3.4 11 1 10.4ZM8.5 14.6A2.9 2.9 0 1 0 8.6 14.6ZM19.5 14.6A2.9 2.9 0 1 0 19.6 14.6Z',['#e65c7a','#24a0a8','#f0bd3e']],['shell','hoop','pot','shell','duck','hoop'],1],
 'CAA':[['M20 13V36M20 13A4 4 0 1 0 19.9 13M12 18H28M6 25C7 33 14 36 20 36C26 36 33 33 34 25M6 25L4 30M6 25L11 28M34 25L36 30M34 25L29 28','SAFE HARBOR','wood','#e7edf4'],['M14 2A10 10 0 1 0 14.1 2ZM14 7A5 5 0 1 0 14.1 7ZM5 7L10 10M23 7L18 10M5 17L10 14M23 17L18 14',['#f4f6ee','#c8322f','#f4f6ee']],['boat','lamp','hoop','boat','foot','bell'],1],
 'HORIZON':[['M20 3L25 15L37 16L28 24L31 36L20 29L9 36L12 24L3 16L15 15ZM20 16A4 4 0 1 0 20.1 16','HIGH SCORE','neon','#e4ff4a'],['M12 2H16L17 5L20 4L23 7L21 10L25 11V14L21 15L23 18L20 21L17 20L16 23H12L11 20L8 21L5 18L7 15L3 14V11L7 10L5 7L8 4L11 5ZM14 9A3.4 3.4 0 1 0 14.1 9Z',['#aab2be','#c98a4a','#8a93a3']],['disc','hoop','cup','mug','disc','duck'],1],
 'IVY LEAGUE':[['M20 11C14 6 7 6 3 8V31C8 29 15 29 20 34C25 29 32 29 37 31V8C33 6 26 6 20 11ZM20 11V34M7 14L15 16M7 20L15 22M33 14L25 16M33 20L25 22','READING ROOM','wood','#d9c08a'],['M4 3H24V12C24 18 18 21 14 23C10 21 4 18 4 12ZM14 3V23M4 11H24',['#7a1f2b','#24508f','#2f6b45']],['book','cup','book','foot','lamp','book'],1],
 'MAAC':[['M20 4A16 16 0 1 0 20.1 4ZM20 11A8 8 0 1 0 20.1 11ZM20 14A2.4 2.4 0 1 0 20.1 14ZM20 19A3 3 0 1 0 20.1 19Z','RACK EM UP','neon','#6fd0ff'],['M14 2A10 10 0 1 0 14.1 2ZM14 6V12L18 15',['#efe6d2','#efe6d2','#efe6d2']],['hoop','mug','mug','cup','hoop','disc'],1],
 'MEAC':[['M20 4A16 16 0 1 0 20.1 4ZM20 9A11 11 0 1 0 20.1 9ZM20 15A5 5 0 1 0 20.1 15ZM36 6L38 18L28 25','DJ TONIGHT','neon','#ffc23c'],['M14 2A10 10 0 1 0 14.1 2ZM14 8A4 4 0 1 0 14.1 8Z',['#e0b13a','#c9ced6','#e0b13a']],['disc','drum','foot','disc','horn','cup'],1],
 'MVC':[['M6 25V13H20V8H34V25H6ZM24 12H30V18H24ZM9 13V7H14V13M11 25A5 5 0 1 0 11.1 25ZM28 25A5 5 0 1 0 28.1 25ZM4 25L2 32','ALL ABOARD','tin','#2f7d4a'],['M1 16H4V9H5V4H9V9H14V6H13V3H26V6H25V18H1ZM17 7H22V12H17ZM4 12H14M6 16A3.4 3.4 0 1 0 6.1 16ZM13 16A3.4 3.4 0 1 0 13.1 16ZM21 15A4 4 0 1 0 21.1 15Z',['#c8322f','#e6a21f','#2f7d4a']],['lamp','hoop','bell','wheel','mug','foot'],1],
 'NEC':[['M6 12H34V18A3 3 0 0 0 34 24V30H6V24A3 3 0 0 0 6 18ZM14 12V30M20 17L22 21L26 21L23 24L24 28L20 25','TICKETS','tin','#335ea8'],['M3 3H25V21H3ZM5 18L10 12L15 14L23 5M5 7H11L18 18H23',['#d9e4ea','#e7dcc0','#d9e4ea']],['hoop','mug','book','boat','hoop','cup'],1],
 'OVC':[['M29 4L33 8L24 17C27 21 25 25 21 26C21 34 11 37 7 32C3 28 6 20 13 19C14 15 18 13 22 15ZM14 27A2.5 2.5 0 1 0 14.1 27','OPEN MIC','neon','#ff7a6c'],['M11 0H17V6H15.6V15.5C18.5 15 21 16.6 20.4 19.8C20 21.6 19.4 22.2 21 24.6C23.6 29.4 19.4 33.6 14 33.6C8.6 33.6 4.4 29.4 7 24.6C8.6 22.2 8 21.6 7.6 19.8C7 16.6 9.5 15 12.4 15.5V6H11ZM14 21.4A2.8 2.8 0 1 0 14.1 21.4M10.4 29.6H17.6M13.2 4V29M14.8 4V29',['#d08a3c','#a83a2c','#e0b13a']],['disc','jug','foot','horn','mug','disc'],1],
 'PATRIOT':[['M14 13H26L29 32H11ZM13 32H27V36H13ZM15 13C15 6 25 6 25 13M20 6V3M20 30C15 26 18 22 20 18C22 22 25 26 20 30','THE LANTERN','wood','#ffc87a'],['M10 6H18L20 20H8ZM9 20H19V23H9ZM11 6C11 1 17 1 17 6M14 18C11 15 13 13 14 10C15 13 17 15 14 18Z',['#c9a04a','#4a505c','#c9a04a']],['book','bell','foot','lamp','cup','book'],1],
 'SOCON':[['M8 37V8M6 9H30L35 14L30 19H6ZM9 23H27M27 23H8L4 27L8 31H27Z','TRAIL HEAD','wood','#a8d080'],['M3 2H25V22H3ZM14 2L25 12L14 22L3 12ZM14 7L19 12L14 17L9 12Z',['#c8322f','#335ea8','#e6a21f']],['log','jug','foot','boot','lamp','mug'],1],
 'SOUTHLAND':[['M20 3C25 9 26 14 23 19C30 11 37 17 33 23C31 26 28 24 28 21M20 3C15 9 14 14 17 19C10 11 3 17 7 23C9 26 12 24 12 21M10 23H30M20 23V36M20 26C24 28 25 32 29 33M20 26C16 28 15 32 11 33','PARADE DAY','neon','#d08aff'],['M2 8C8 3 12 6 14 8C16 6 20 3 26 8C26 16 18 20 14 14C10 20 2 16 2 8ZM7 10H10M18 10H21',['#7b3f98','#2f7d4a','#e0b13a']],['horn','drum','foot','shell','drum','duck'],1],
 'SUMMIT':[['M10 5H21V19L31 23C34 24 34 28 34 28H10ZM8 34H36M14 28V34M29 28V34M14 11H21M14 16H21','OPEN SKATE','neon','#8fd0ff'],['M4 1L8 0L19 17H27V21.6H16.6ZM24 1L20 0L9 17H1V21.6H11.4ZM10.5 22.6H17.5V26H10.5Z',['#c98a4a','#d8b070','#c98a4a']],['mug','hoop','boot','foot','log','cup'],1],
 'SWAC':[['M7 14C7 8 33 8 33 14V29C33 35 7 35 7 29ZM7 14C7 20 33 20 33 14M9 18L15 32L20 19L25 32L31 18M4 5L15 12M36 5L25 12','HALFTIME','neon','#ffd23c'],['M12 23C4 14 8 4 18 2C24 8 22 18 16 23ZM14 22L16 8',['#c8322f','#e6a21f','#f4f6ee']],['drum','horn','helm','drum','foot','horn'],1],
 'UAC':[['M9 36V7H23V36ZM12 11H20V18H12ZM6 36H26M23 14L29 17V28C29 32 33 32 33 28V14L28 9','FILL ER UP','tin','#c8322f'],['M5 3H23V22H5ZM5 8H23M5 17H23M14 9.5L15.4 12H18L16 14L17 16L14 14.6L11 16L12 14L10 12H12.6Z',['#c8322f','#24808a','#e6a21f']],['wheel','foot','jug','bell','wheel','boot'],1],
 'WCC':[['M4 25H36M8 25A12 12 0 0 1 32 25M20 4V9M6 10L10 14M34 10L30 14M7 30H33M12 35H28','SUNSET','poster','#e8703c'],['M14 1C20 7 20 17 14 24C8 17 8 7 14 1ZM14 1V24',['#e65c7a','#24a0a8','#f0bd3e']],['hoop','shell','book','hoop','pot','boat'],1]};
const signs=(g,p,k,c,w)=>{g.save();g.translate(33-20*1.12,8);g.scale(1.12,1.12);g.lineWidth=w;g.lineJoin=g.lineCap="round";g.strokeStyle=c;const a=new Path2D(p);if(k)
 {g.fillStyle=k;g.fill(a)}g.stroke(a);g.restore()};
function decor(g){
 const o=DECOR[ROOM.name||''],[sign,trio,row]=o;HUNG[ROOM.name]?.(g);
 if(sign){const[p,words,kind,c]=sign;onLeft(g,11.75,/pinball|climb|stage|skee|dj|risers|falls/.test(extras()[0])?148:132,g=>{const R={neon:5,tin:4,wood:3}[kind]||1;slab3(g,0,0,66,78,R,kind==="neon"?"#39424f":kind==="tin"?c:"#6b4630",kind==="tin"?3:5);
   if(kind==="neon"){rr(g,0,0,66,78,5,"#0c1118");gleam(g,0,0,66,78,5);g.save();g.shadowBlur=9;g.shadowColor=c;signs(g,p,null,c,1.9);fit(g,words,33,71,58,12,c,"center");g.restore()}
   else if(kind==="tin"){rr(g,0,0,66,78,4,mix(c,-.45));rr(g,2,2,62,74,3,c);rr(g,5,5,56,68,2,"#f1e8d2");signs(g,p,mix(c,.35),mix(c,-.45),1.6);rr(g,5,58,56,15,0,c);fit(g,words,33,70,52,12,"#fdf8ea","center")}
   else if(kind==="wood"){rr(g,0,0,66,78,3,"#3a2415");for(let i=0;i<4;i++)rr(g,2,2+i*18.6,62,17.8,1,i%2?"#7a5030":"#855a37");signs(g,p,null,c,2);fit(g,words,33,71,58,12,c,"center")}
   else{rr(g,0,0,66,78,1,"#2a1a10");rr(g,3,3,60,72,0,"#eadfc4");rr(g,3,3,60,51,0,mix(c,.62));signs(g,p,mix(c,.1),mix(c,-.5),1.5);fit(g,words,33,69,54,13,mix(c,-.35),"center")}if(kind!=="neon")gleam(g,0,0,66,78,R)})}
 const[shape,cs]=trio||["",[]],a=new Path2D(shape);if(!/pinball|climb|falls|skee|risers|cabs|games|stage|dj/.test(extras()[0]))onLeft(g,9.35,67,g=>cs.forEach((c,i)=>{g.save();g.translate(i*34-2,-2);solid(g,a,c,5);g.restore()}));
 // One long shelf under the screens, with six solid keepsakes standing on it.
 ob(g,SCREEN_X+.2,.02,7.1,.2,35,3,"#7a4e2d");row.forEach((t,i)=>{const[x,y]=iso(SCREEN_X+.75+i*1.2,.13,38);g.fillStyle="#0005";g.beginPath();g.ellipse(x+1,y,7,2.6,.46,0,7);g.fill();ONSHELF[t](g,x,y,i%2?houseCol():"#c8912a")})}
// Everything here stands on (x, y), is lit from the left and is about 14 tall.
const pot3=(g,x,y,w,h,c)=>{g.fillStyle=mix(c,-.3);g.fillRect(x-w,y-h,w*2,h);g.beginPath();g.ellipse(x,y,w,w*.4,0,0,7);g.fill();g.fillStyle=c;g.fillRect(x-w,y-h,w*1.35,h);g.fillStyle=mix(c,.35);g.fillRect(x-w*.72,y-h,w*.4,h)},lid=(g,x,y,w,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,w*.4,0,0,7);g.fill()};
const ONSHELF={
 hoop(g,x,y){orb3(g,x,y-6.4,6.4,"#d8702a");g.strokeStyle="#4a200c";g.lineWidth=.8;g.beginPath();g.moveTo(x-6.2,y-7.4);g.quadraticCurveTo(x,y-4,x+6.2,y-7.4);g.moveTo(x-1.4,y-12.6);g.quadraticCurveTo(x+2.4,y-6,x-.6,y-.2);g.stroke()},
 foot(g,x,y){pot3(g,x,y,3,3,"#2a2d34");[[0,"#6b3416"],[-.7,"#9a5428"],[-1.6,"#bd7440"]].forEach(([o,c],i)=>{const w=[8,7,4][i],h=[5,4,1.6][i];g.fillStyle=c;g.beginPath();g.moveTo(x-w+o,y-7+o);g.quadraticCurveTo(x+o,y-7-h*1.9+o,x+w+o,y-7+o);g.quadraticCurveTo(x+o,y-7+h*1.9+o,x-w+o,y-7+o);g.fill()});g.fillStyle="#f4f1e6";g.fillRect(x-3,y-9,5,1);[-2.4,-.8,.8].forEach(i=>g.fillRect(x+i,y-10.2,.8,3.2))},
 helm(g,x,y,c){orb3(g,x-.6,y-7,6.6,c);g.fillStyle=mix(c,-.5);g.fillRect(x+1,y-5,5,4.6);g.strokeStyle="#e9edf2";g.lineWidth=1.2;g.beginPath();g.moveTo(x+2,y-4.6);g.lineTo(x+8,y-4);g.lineTo(x+7.4,y-.8);g.lineTo(x+2,y-1.4);g.moveTo(x+5,y-4.4);g.lineTo(x+5,y-1);g.stroke();limb(g,x-2,y-13,x+3,y-11.4,1.4,"#f4f1e6")},
 cup(g,x,y){pot3(g,x,y,4,3,"#3a2415");pot3(g,x,y-3,1.3,3,"#c9982c");g.strokeStyle="#e0b13a";g.lineWidth=1.3;[-1,1].forEach(k=>{g.beginPath();g.arc(x+k*4.6,y-10.4,2.3,0,7);g.stroke()});poly(g,[[x-5,y-14],[x+5,y-14],[x+2,y-6],[x-2,y-6]],"#b8841e");poly(g,[[x-5,y-14],[x+1.6,y-14],[x+.4,y-6],[x-2,y-6]],"#f0c23e");lid(g,x,y-14,5,"#7a5410")},
 mug(g,x,y,c){g.strokeStyle=mix(c,-.2);g.lineWidth=2;g.beginPath();g.arc(x+5.4,y-5.6,2.7,0,7);g.stroke();pot3(g,x,y,4.8,11,c);lid(g,x,y-11,4.8,"#f8f3e2")},
 jug(g,x,y){orb3(g,x,y-5.4,5.6,"#b98a5a");pot3(g,x,y-10,1.9,3.4,"#8a5a34");g.strokeStyle="#8a5a34";g.lineWidth=1.5;g.beginPath();g.arc(x+3,y-10.6,2.2,-1.6,1.6);g.stroke();lid(g,x,y-13.4,1.9,"#e6d2a8")},
 bell(g,x,y){poly(g,[[x-3.6,y-11],[x+3.4,y-11],[x+6,y],[x-6,y]],"#7a5a1c");poly(g,[[x-3.6,y-11],[x+1.4,y-11],[x+2.4,y],[x-6,y]],"#c9982c");poly(g,[[x-2.8,y-11],[x-1.4,y-11],[x-2.4,y],[x-4.6,y]],"#f0d070");g.strokeStyle="#4a505c";g.lineWidth=1.7;g.beginPath();g.arc(x,y-11.6,2.8,Math.PI,0);g.stroke();lid(g,x,y,6,"#5c4415")},
 boot(g,x,y){const c="#9a5a2e";poly(g,[[x-4,y-14],[x+2,y-14],[x+2,y-6],[x+8,y-3.4],[x+8,y],[x-4,y]],mix(c,-.3));poly(g,[[x-4,y-14],[x,y-14],[x,y-5],[x+6,y-3],[x+6,y-1],[x-4,y-1]],c);limb(g,x-2.8,y-13,x-2.8,y-4,1.3,mix(c,.4));lid(g,x-1,y-14,3.1,"#3a2010");g.fillStyle="#2a180c";g.fillRect(x-4,y-1.2,4,2);g.fillRect(x+1.4,y-.6,6.8,1.2);limb(g,x-1.4,y-10,x+.6,y-8,1,"#efe6d2")},
 lamp(g,x,y){pot3(g,x,y,4.4,2.6,"#4a505c");g.fillStyle="#ffb84a";g.fillRect(x-3.4,y-10,6.8,7.6);g.fillStyle="#fff0b8";g.fillRect(x-1.4,y-8,2.8,5);[-3.6,3.4].forEach(i=>limb(g,x+i,y-2.6,x+i,y-10.4,1.1,"#2a2d34"));cone(g,x,y-9.6,5.2,4,"#59626f",10);g.strokeStyle="#59626f";g.lineWidth=1;g.beginPath();g.arc(x,y-14,1.8,0,7);g.stroke()},
 book(g,x,y){[["#7a1f2b",-6,3.6,13],["#24508f",-2.4,3.2,11],["#2f6b45",.8,3.8,12.4],["#c8912a",4.6,2.8,10]].forEach(([c,i,w,h])=>{poly(g,[[x+i,y-h],[x+i+1.6,y-h-1.4],[x+i+w+1.6,y-h-1.4],[x+i+w,y-h]],"#efe6d2");g.fillStyle=mix(c,-.35);g.fillRect(x+i,y-h,w,h);g.fillStyle=c;g.fillRect(x+i,y-h,w*.7,h);g.fillStyle="#efe6d2";g.fillRect(x+i+.5,y-h+2,w*.6,1)})},
 log(g,x,y){[[-3.4,-3],[3.4,-3],[0,-8.6]].forEach(([i,j])=>{limb(g,x+i+2.4,y+j-1.2,x+i,y+j,6.2,"#5a3820");orb3(g,x+i,y+j,3.2,"#8a5a34");lid(g,x+i,y+j,2.4,"#d8b07a");lid(g,x+i,y+j,1.1,"#a87848")})},
 drum(g,x,y,c){pot3(g,x,y-1,7,10,c);[[-6,-10,-3,-1],[-3,-1,0,-9],[0,-9,3,-1],[3,-1,6,-10]].forEach(([a,b,i,j])=>limb(g,x+a,y+b,x+i,y+j,1,"#f4f1e6"));lid(g,x,y-11,7,"#d8d2c0");lid(g,x-.4,y-11.4,6.2,"#fbf7ea");limb(g,x-5,y-12,x+4,y-13.6,1.2,"#c98a4a")},
 horn(g,x,y){pot3(g,x,y,3,2,"#3a2415");limb(g,x,y-2,x,y-7,1.4,"#59626f");limb(g,x-7,y-7,x+2,y-9,2.4,"#b8841e");limb(g,x-7,y-7.6,x+2,y-9.6,1,"#f0d070");poly(g,[[x+1,y-10.4],[x+7,y-14],[x+7,y-5.4],[x+1,y-7.6]],"#d9a92e");g.fillStyle="#7a5410";g.beginPath();g.ellipse(x+7,y-9.7,1.7,4.4,0,0,7);g.fill();g.strokeStyle="#d9a92e";g.lineWidth=1.2;g.strokeRect(x-4,y-7,5,3.4)},
 disc(g,x,y,c){pot3(g,x,y,5,2,"#3a2415");[[1.4,"#05070a"],[0,"#1b1e24"]].forEach(([o,k])=>{g.fillStyle=k;g.beginPath();g.ellipse(x+o,y-8,6,6.8,0,0,7);g.fill()});g.strokeStyle="#4a505c";g.lineWidth=.7;[4.6,3.4].forEach(r=>{g.beginPath();g.ellipse(x,y-8,r,r*1.13,0,0,7);g.stroke()});lid(g,x,y-8,2.3,c);g.fillStyle="#fff";g.fillRect(x-.5,y-8.5,1,1)},
 duck(g,x,y){orb3(g,x-1,y-4.4,5.2,"#8a5a34");lid(g,x-3,y-4.6,3.4,"#5a3820");orb3(g,x+3.4,y-10,3.3,"#2f7d4a");g.fillStyle="#f4f1e6";g.fillRect(x+1,y-7.4,4.6,1.2);limb(g,x+6,y-9.6,x+8.4,y-9.2,2,"#e6a21f");g.fillStyle="#0c1118";g.fillRect(x+4.2,y-11.2,1.1,1.1)},
 shell(g,x,y){for(let i=-3;i<4;i++){const a=i*.36;limb(g,x,y-1.6,x+Math.sin(a)*8,y-2-Math.cos(a)*10,3.4,mix("#f0a890",-.1*Math.abs(i)-(i>0?.16:0)));limb(g,x-.4,y-2,x+Math.sin(a)*7-.6,y-2-Math.cos(a)*9,.9,"#ffe0d2")}pot3(g,x,y,3,2.4,"#d98a7a")},
 boat(g,x,y){limb(g,x,y-4,x,y-15,1.2,"#6b4427");poly(g,[[x-1,y-14.6],[x-1,y-5],[x-7,y-5]],"#f8f5ea");poly(g,[[x+1,y-13],[x+1,y-5],[x+6,y-5]],"#cfcabc");poly(g,[[x-8,y-4],[x+8,y-4],[x+5,y],[x-5,y]],"#8c2a28");poly(g,[[x-8,y-4],[x+2,y-4],[x+1,y],[x-5,y]],"#c8322f")},
 pot(g,x,y){pot3(g,x,y,4,5,"#b85f35");limb(g,x,y-5,x,y-13,4.6,"#2f6b3f");limb(g,x-.8,y-5,x-.8,y-13,2.6,"#4f9a5c");limb(g,x+3.8,y-8.6,x+3.8,y-11,2.2,"#2f6b3f");orb3(g,x,y-14.4,1.8,"#e65c7a")},
 glove(g,x,y){pot3(g,x,y,4,4,"#f4f1e6");orb3(g,x-.4,y-8,5.4,"#c8322f");orb3(g,x+4.2,y-7,2.7,"#c8322f")},
 wheel(g,x,y){[[1.6,"#0c0e12"],[0,"#23272e"]].forEach(([o,c])=>{g.fillStyle=c;g.beginPath();g.ellipse(x+o,y-7,6,7,0,0,7);g.fill()});g.fillStyle="#c9ced6";g.beginPath();g.ellipse(x,y-7,3.6,4.2,0,0,7);g.fill();for(let i=0;i<5;i++){const a=i*1.257;limb(g,x,y-7,x+Math.cos(a)*3,y-7+Math.sin(a)*3.5,1.1,"#59626f")}orb3(g,x,y-7,1.2,"#8a93a3")}};
/* ---------- the one big thing in each room ----------
   FEATURES draws what EXTRAS names. Every piece stands along the left wall,
   under the flags, and is low enough there to leave them clear. */
const Xf=(g,x,a,b,z,t,c)=>poly(g,[iso(x,b,t),iso(x,a,t),iso(x,a,z),iso(x,b,z)],c),Yf=(g,a,b,y,z,t,c)=>poly(g,[iso(a,y,t),iso(b,y,t),iso(b,y,z),iso(a,y,z)],c);
const flatText=(g,x,y,z,s,f,c)=>{const[a,b]=iso(x,y,z);g.save();g.transform(1,-.5,0,1,a,b);txt(g,s,0,0,f,c,"center");g.restore()};
const ropeRow=(g,b,z,c)=>{const X=b.x+b.w,Y=b.y+b.d;return[[[b.x,b.y,z],[X,b.y,z]],[[b.x,b.y,z],[b.x,Y,z]],[[X,b.y,z],[X,Y,z]],[[b.x,Y,z],[X,Y,z]]].map(([p,q])=>()=>rod(g,p,q,2.2,c))};
const houseCol=()=>ROOM.key==="#010101"||!ROOM.key?"#335ea8":ROOM.key;
const tyre=(g,x,y,r=9)=>{const[a,b]=iso(x,y,r);g.save();g.transform(1,-.5,0,1,a,b);g.fillStyle="#14161b";g.beginPath();g.arc(0,0,r,0,7);g.fill();g.fillStyle="#c9ced6";g.beginPath();g.arc(0,0,r*.5,0,7);g.fill();g.fillStyle="#59626f";g.beginPath();g.arc(0,0,r*.2,0,7);g.fill();g.restore()};
// A skateboard with a curved deck, trucks and four wheels, lying along y.
const skateboard=(g,x,y)=>{const n=8,L=1.24,W_=.36,z=t=>9+Math.pow(Math.abs(t-.5)*2,3)*5,A=(t,s)=>iso(x+(s-.5)*W_*(t<.12||t>.88?.62:1),y+t*L,z(t)),T=[...Array(n+1)].map((_,i)=>i/n),o=iso(x,y+L/2,3);
 g.fillStyle="#0005";g.beginPath();g.ellipse(o[0],o[1]+1,20,9,-.46,0,7);g.fill();[.24,.76].forEach(t=>[0,1].forEach(s=>{const q=iso(x+(s-.5)*W_*.95,y+t*L,5.4);g.fillStyle="#1d2230";g.beginPath();g.ellipse(q[0],q[1],3.4,3.6,0,0,7);g.fill();g.fillStyle="#f4f6ee";g.beginPath();g.ellipse(q[0]+.6,q[1],2,2.2,0,0,7);g.fill()}));
 const low=T.map(t=>{const q=A(t,1);return[q[0],q[1]+3]}),end=A(1,0);poly(g,[...T.map(t=>A(t,1)),[end[0],end[1]],[end[0],end[1]+3],...low.reverse()],"#8c2130");poly(g,[...T.map(t=>A(t,0)),...T.map(t=>A(t,1)).reverse()],"#e0394a");const c=(t,s)=>A(t,s);poly(g,[c(.42,0),c(.58,0),c(.58,1),c(.42,1)],"#ffd046")};
const FEATURES={
 porch:[(g,b)=>{const{x,y,w,d}=b,W="#f4f1e6";ob(g,x,y,w,d,0,7,"#a07850");for(let i=1;i<12;i++)rod(g,[x,y+i*d/12,7.2],[x+w,y+i*d/12,7.2],1,"#7a5636");[y+.05,y+d-.2].forEach(j=>ob(g,x+.05,j,.15,.15,7,63,W));
  for(let i=0;i<12;i++)ob(g,x+.05,y+.3+i*.29,.05,.07,7,20,W);ob(g,x+.03,y+.1,.09,d-.2,27,3,W);const m=y+d/2;[m-1.25,m+1.13].forEach(j=>{rod(g,[x+.35,j,7],[x+.75,j,58],4,"#6b4427");rod(g,[x+1.2,j,7],[x+.75,j,58],4,"#6b4427")});
  ob(g,x+.55,m-.9,.1,1.8,20,24,W);for(let i=1;i<9;i++)Xf(g,x+.651,m-.9+i*.2-.02,m-.9+i*.2+.02,22,42,"#c9c2b2");ob(g,x+.55,m-.9,.62,1.8,17,4,W);ob(g,x+.66,m-.75,.46,.6,21,4,"#c8322f");ob(g,x+.66,m+.12,.46,.6,21,4,"#335ea8");[m-.88,m+.8].forEach(j=>{ob(g,x+.55,j,.6,.08,30,3,W);rod(g,[x+.66,j+.04,33],[x+.75,j+.04,58],1.6,"#c9ced6");rod(g,[x+1.1,j+.04,33],[x+.75,j+.04,58],1.6,"#c9ced6")});rod(g,[x+.75,m-1.25,59],[x+.75,m+1.25,59],5,"#7a4e2d");ob(g,x+w-.42,y+d-.5,.34,.34,7,9,"#a8522c");disc(g,x+w-.25,y+d-.33,24,11,"#3f9a5c",.8);disc(g,x+w-.3,y+d-.36,28,7,"#5fb36a",.8)}],
 tractor:[(g,b)=>{const{x,y,w,d}=b,R="#c23a2a",Y1=y+.78,Y2=y+d-.55,tire=(X,j,r,n)=>{for(let i=5;i>=0;i--){const[a,q]=iso(X-i*n/5,j,r);g.save();g.transform(1,-.5,0,1,a,q);g.fillStyle=i?"#1b1e24":"#262a32";g.beginPath();g.arc(0,0,r,0,7);g.fill();if(!i){for(let k=0;k<16;k++){const t=k*Math.PI/8;limb(g,Math.cos(t)*r*.8,Math.sin(t)*r*.8,Math.cos(t+.16)*r*.97,Math.sin(t+.16)*r*.97,1.6,"#0e1014")}[[.62,"#a8842a"],[.56,"#f0c23e"],[.3,"#c9982c"],[.13,"#5c4415"]].forEach(([k,c])=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r*k,0,7);g.fill()})}g.restore()}};
  quad(g,x+.1,y+.1,w-.15,d-.2,.4,"#0004");tire(x+.42,Y1,20,.3);tire(x+.55,Y2,11,.2);
  ob(g,x+.5,y+.35,.85,1.05,14,10,mix(R,-.25));ob(g,x+.62,y+1.4,.62,1.72,15,8,"#3a3f49");ob(g,x+.58,y+1.35,.7,1.8,23,17,R);Xf(g,x+1.29,y+1.45,y+3.05,30,33,"#f4f1e6");for(let i=0;i<4;i++)Xf(g,x+1.29,y+1.55+i*.16,y+1.63+i*.16,25,29,"#6b1c14");
  const F=y+3.16;Yf(g,x+.64,x+1.22,F,17,38,"#23262d");for(let i=0;i<4;i++)Yf(g,x+.69+i*.13,x+.74+i*.13,F+.01,19,36,"#c9ced6");[.62,1.24].forEach(i=>{const p=iso(x+i,F+.02,34);g.fillStyle="#fff3c4";g.beginPath();g.arc(p[0],p[1],3.4,0,7);g.fill();g.strokeStyle="#8a93a3";g.lineWidth=1.3;g.stroke()});
  rod(g,[x+.93,y+2.2,40],[x+.93,y+2.2,64],3.6,"#3a3f49");rod(g,[x+.93,y+2.2,63],[x+.93,y+2.32,67],3,"#3a3f49");
  ob(g,x+.66,y+.42,.56,.12,24,18,"#23262d");ob(g,x+.66,y+.5,.56,.48,24,5,"#2f333d");rod(g,[x+.94,y+1.45,38],[x+.94,y+1.16,46],2.2,"#8a93a3");{const[a,q]=iso(x+.94,y+1.12,47);g.strokeStyle="#14161b";g.lineWidth=2.8;g.beginPath();g.ellipse(a,q,8.5,4.6,0,0,7);g.stroke()}
  rod(g,[x+.9,Y2,11],[x+w-.25,Y2,11],4,"#3a3f49");tire(x+w-.22,Y2,11,.24);tire(x+w-.05,Y1,20,.4);ob(g,x+w-.5,y+.22,.45,1.12,40,3,R)}],
 bull:[(g,b)=>{const{x,y,w,d}=b,c="#c8523c";ob(g,x,y,w,d,0,8,"#e6b84a");quad(g,x+.18,y+.18,w-.36,d-.36,8.4,c);quad(g,x+.5,y+.5,w-1,d-1,8.8,mix(c,.14));const m=iso(x+w/2,y+d/2,9);g.fillStyle="#2a2e37";g.beginPath();g.ellipse(m[0],m[1],17,9,0,0,7);g.fill();g.fillRect(m[0]-5,m[1]-22,10,22)},
  (g,b,now)=>{const[a,q]=iso(b.x+b.w/2,b.y+b.d/2,34),t=calm?.4:now/1100,h="#7a4526",k="#54301a",E=(x,y,u,v,r,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,u,v,r,0,7);g.fill()};g.save();g.translate(a,q);g.rotate(Math.sin(t)*.13-.06);
   const F=(d,c,w=2)=>{const q=new Path2D(d);g.lineJoin=g.lineCap="round";g.strokeStyle="#2a1610";g.lineWidth=w*2;g.stroke(q);g.fillStyle=c;g.fill(q)},L=(d,c)=>{g.fillStyle=c;g.fill(new Path2D(d))};
   // tail, a smooth barrel of a body, the saddle, then the head
   g.lineCap="round";[["#2a1610",7],[h,3.4]].forEach(([c,w])=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(31,-16);g.quadraticCurveTo(43,-15,41,0);g.stroke()});F("M37.5 -1H44.5L43 11H39Z","#3a2016",1.4);
   F("M-26 -29C-14 -34 -6 -27 6 -27H18C30 -27 35 -20 35 -10C35 2 27 9 14 9H-8C-22 9 -31 0 -32 -10Z",h);L("M-24 -28C-14 -32 -6 -25.6 6 -25.6H18C28 -25.6 32 -20 33 -15C20 -20 -8 -20 -26 -20Z","#96603a");L("M-28 0C-22 7 -16 9 -8 9H14C24 9 31 4 34 -4C24 2 -12 3 -28 0Z",k);
   F("M-5 -28H19L21 -3C14 2 0 2 -7 -3Z","#c8322f",1.4);L("M-6.6 -7C0 -2.6 14 -2.6 20.8 -7L21 -3C14 2 0 2 -7 -3Z","#f0bd3e");F("M-4 -28C-5 -35 1 -35 2 -31H13C14 -36 20 -36 19 -28C14 -25 0 -25 -4 -28Z","#5c2f18",1.4);
   F("M-46 -33C-56 -32 -61 -40 -58 -50C-55 -43 -50 -41 -43 -41Z","#f4f1e6",1.4);F("M-26 -33C-16 -32 -11 -40 -14 -50C-17 -43 -22 -41 -29 -41Z","#f4f1e6",1.4);F("M-46 -30L-55 -27L-47 -23Z",k,1.4);F("M-26 -30L-17 -27L-25 -23Z",k,1.4);
   F("M-47 -36C-43 -42 -29 -42 -25 -36L-27 -16C-28 -7 -44 -7 -45 -16Z",h);L("M-42 -39C-38 -41 -34 -41 -30 -39L-34 -27H-38Z","#96603a");F("M-45.5 -15C-45 -21 -27 -21 -26.5 -15C-26 -5 -46 -5 -45.5 -15Z","#e2c9a6",1.2);[-40,-32].forEach(x=>{E(x,-13,1.7,2.2,0,"#3a2016");E(x+(x<-36?-1.6:1.6),-26,2.1,2.7,0,"#17100d")});g.restore()}],
 climb:[(g,b)=>{const{x,y,w,d}=b;ob(g,x,y,w,d,0,9,"#335ea8");[1,2].forEach(i=>rod(g,[x,y+i*d/3,9.3],[x+w,y+i*d/3,9.3],1.4,"#213f70"));ob(g,x,y,.4,d,9,63,"#8a8f9a");const F=(a,p,q,r,s,c)=>poly(g,[iso(x+.4,y+a,p),iso(x+.4,y+q,r),iso(x+.4,y+s[0],s[1])],c);for(let i=0;i<6;i++){const a=i*d/6,e=(i+1)*d/6;F(a,9,e,9,[e,40],"#7a7f8a");F(a,9,a,72,[e,40],i%2?"#9aa0ac":"#858b97");F(a,72,e,72,[e,40],i%2?"#6f7580":"#a4aab5")}
  const C=["#e65c7a","#ffd046","#24cad2","#5fe08a","#ff7a2e","#b07be0"];for(let i=0;i<26;i++){const j=.2+(i*1.37)%(d-.4),z=16+(i*17)%50,[a,q]=iso(x+.42,y+j,z);g.fillStyle="#0004";g.beginPath();g.ellipse(a+1,q+2,4.4,3.4,0,0,7);g.fill();g.fillStyle=C[i%6];g.beginPath();g.ellipse(a,q,4.2,3.2,i,0,7);g.fill()}[1,2.7].forEach(j=>{rod(g,[x+.42,y+j,71],[x+.9,y+j+.1,10],1.8,"#f4f1e6")})}],
 stage:[(g,b)=>{const{x,y,w,d}=b,G="#d9b25a";ob(g,x,y,w,d,0,11,"#4a2030");quad(g,x+.05,y+.05,w-.1,d-.1,11.4,"#8a5a34");for(let i=0;i<14;i++)Xf(g,x+.12,y+i*d/14,y+(i+1)*d/14,11,70,i%2?"#7b2a4a":"#611d38");Xf(g,x+.13,y,y+d,66,71,G);drum(g,x+.75,y+1,24,9,10,"#c8322f");drum(g,x+.75,y+1.7,24,9,10,"#c8322f");drum(g,x+1,y+1.35,12,17,22,"#c8322f");[.5,2.1].forEach((j,i)=>{const p=iso(x+.7,y+j,11);limb(g,p[0],p[1],p[0],p[1]-42,1.8,"#7a808e");g.fillStyle=i?"#e6b83a":"#c9942a";g.beginPath();g.ellipse(p[0],p[1]-42,12,4,.15,0,7);g.fill()});
  const[u,v]=iso(x+.8,y+3.05,11),c="#a85a2a";[[0,-13,12],[0,-30,9]].forEach(([i,j,r])=>{g.fillStyle=mix(c,-.35);g.beginPath();g.arc(u+i+2,v+j+1,r,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(u+i,v+j,r,0,7);g.fill()});limb(g,u,v-34,u,v-62,3.4,"#1d1512");limb(g,u,v-8,u,v-58,1,"#f0e6d2");const m=iso(x+1.55,y+2.35,11);limb(g,m[0],m[1],m[0],m[1]-46,2,"#c9ced6");g.fillStyle="#c9ced6";g.beginPath();g.ellipse(m[0],m[1],8,4,0,0,7);g.fill();rr(g,m[0]-4,m[1]-55,8,11,4,"#e7edf4");for(let i=0;i<13;i++)disc(g,x+w+.01,y+.15+i*(d-.3)/12,6,2.2,"#ffe9b0",1)},
  (g,b)=>{const[a,q]=iso(b.x+1.3,b.y+2,14);glow(g,a,q,80,"255,170,120",.24,.5)}],
 mine:[(g,b)=>{const{x,y,w,d}=b;for(let i=0;i<9;i++)ob(g,x+.25,y+.1+i*d/9,1.4,.18,0,3,"#6b4a30");[.5,1.3].forEach(i=>ob(g,x+i,y,.09,d,3,3,"#8a93a3"));[y,y+1.5].forEach(Y=>{[.12,1.6].forEach(i=>ob(g,x+i,Y,.2,.2,0,62,"#7a5033"));ob(g,x,Y-.02,1.95,.24,62,8,"#8a5a34")});const Y=y+2.15,P=(i,j,z)=>iso(x+i,Y+j,z);[.2,.95].forEach(j=>tyre(g,x+1.45,Y+j,7));poly(g,[P(.4,1.2,14),P(1.4,1.2,14),P(1.6,1.3,36),P(.2,1.3,36)],"#59626f");poly(g,[P(1.4,1.2,14),P(1.4,0,14),P(1.6,-.1,36),P(1.6,1.3,36)],"#434b57");poly(g,[P(.2,1.3,36),P(1.6,1.3,36),P(1.6,-.1,36),P(.2,-.1,36)],"#2a2e37");for(let i=0;i<14;i++)disc(g,x+.45+(i*.37)%.95,Y+.12+(i*.29)%.95,37+(i%3)*4,7,i%3?"#24a0a8":"#7fe0dc",.8);const l=iso(x+1.8,y+.1,52);g.fillStyle="#ffd27a";g.fillRect(l[0]-3,l[1]-4,7,10);glow(g,l[0],l[1],34,"255,190,110",.5)}],
 airboat:[(g,b)=>{const{x,y,w,d}=b,P=(i,j,z)=>iso(x+i,y+j,z),c="#8fa0ac";[.8,2.8].forEach(j=>ob(g,x+.2,y+j,1.3,.16,0,8,"#6b4a30"));poly(g,[P(.1,d-.1,24),P(1.7,d-.1,24),P(1.6,d-.7,8),P(.2,d-.7,8)],mix(c,-.1));poly(g,[P(1.7,d-.1,24),P(1.7,.1,20),P(1.6,.2,8),P(1.6,d-.7,8)],mix(c,-.3));poly(g,[P(.1,.1,20),P(1.7,.1,20),P(1.7,d-.1,24),P(.1,d-.1,24)],mix(c,.2));poly(g,[P(.25,.25,18),P(1.55,.25,18),P(1.55,d-.4,20),P(.25,d-.4,20)],"#5f6d78");const[a,q]=P(.9,.75,46);g.strokeStyle="#c9ced6";g.lineWidth=2.4;g.beginPath();g.ellipse(a,q,24,25,0,0,7);g.stroke();g.lineWidth=.9;[8,16].forEach(r=>{g.beginPath();g.ellipse(a,q,r,r+1,0,0,7);g.stroke()});ob(g,x+.65,y+.8,.5,.5,20,18,"#2a2e37");
  ob(g,x+.55,y+1.6,.7,.6,20,18,"#59626f");ob(g,x+.5,y+1.55,.8,.12,38,22,"#c8322f");ob(g,x+.5,y+1.6,.8,.62,38,4,"#c8322f");rod(g,[x+1.45,y+1.8,22],[x+1.45,y+1.95,52],2.4,"#e7edf4");flatText(g,x+1.68,y+2.5,13.5,"SWAMP TOURS",D(11),"#f4f1e6")},
  (g,b,now)=>{const[a,q]=iso(b.x+.9,b.y+.75,46),t=calm?.6:now/420;[0,Math.PI/2].forEach(k=>limb(g,a-Math.cos(t+k)*20,q-Math.sin(t+k)*21,a+Math.cos(t+k)*20,q+Math.sin(t+k)*21,4,"#e6b84a"));g.fillStyle="#2a2e37";g.beginPath();g.arc(a,q,4,0,7);g.fill()}],
 lanes:[(g,b)=>{const{x,y,w,d}=b;ob(g,x,y,w,d,0,8,"#5a3a24");[.12,1.04].forEach(i=>{quad(g,x+i,y+.1,.78,d-.2,8.4,"#d8a868");for(let k=1;k<5;k++)rod(g,[x+i+k*.156,y+.1,8.6],[x+i+k*.156,y+d-.1,8.6],.8,"#b98a50");[.3,.39,.48].forEach((u,k)=>disc(g,x+i+u,y+d-1.9-Math.abs(k-1)*.12,8.8,1.6,"#8c332a",.6));quad(g,x+i,y+d-1.05,.78,.05,8.8,"#2a1d16");quad(g,x+i,y+.12,.78,.8,8.7,"#c8955a")});ob(g,x,y,w,.12,8,56,"#8c2a28");Yf(g,x+.1,x+w-.1,y+.125,38,58,"#efe6d2");{const[a,q]=iso(x+w/2,y+.13,43);g.save();g.transform(1,.5,0,1,a,q);txt(g,"STRIKE",0,0,D(15),"#c8322f","center");g.restore()}
  [.12,1.04].forEach(i=>[[0,.3],[.2,.3],[.4,.3],[.6,.3],[.1,.45],[.3,.45],[.5,.45],[.2,.6],[.4,.6],[.3,.75]].forEach(([u,j])=>{const[a,q]=iso(x+i+.08+u,y+j,8.6);g.fillStyle="#f6f3ea";g.beginPath();g.ellipse(a,q-6,3,6,0,0,7);g.fill();g.beginPath();g.arc(a,q-14,2.1,0,7);g.fill();g.fillStyle="#c8322f";g.fillRect(a-1.7,q-12.4,3.4,1.3)}));[["#335ea8",.5,d-.55],["#e6a21f",1.4,d-2.4]].forEach(([c,i,j])=>{const[a,q]=iso(x+i,y+j,9);g.fillStyle=mix(c,-.3);g.beginPath();g.arc(a+1,q-6,7,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(a,q-7,6.4,0,7);g.fill();g.fillStyle="#fff8";g.fillRect(a-4,q-11,3,2)})}],
 shoes:[(g,b)=>{const{x,y,w,d}=b;[y,y+d-1.5].forEach((Y,k)=>{ob(g,x,Y,w,1.5,0,9,"#7a5033");quad(g,x+.14,Y+.14,w-.28,1.22,9.4,"#d9bf8c");for(let i=0;i<20;i++)disc(g,x+.25+(i*.41)%(w-.5),Y+.25+(i*.27)%1,9.6,1.3,i%2?"#c4a873":"#ecd9b0",.6);ob(g,x+w/2-.05,Y+.7,.1,.1,9,26,"#c9ced6");[[.55,.9,.4],[1.05,1.05,2],[1.4,.5,3.6]].slice(0,k?3:2).forEach(([i,j,r])=>{const[a,q]=iso(x+i,Y+j,10);g.save();g.translate(a,q);g.scale(1,.6);g.rotate(r);g.strokeStyle="#4a505c";g.lineWidth=3.6;g.beginPath();g.arc(0,0,7,.5,5.8);g.stroke();g.restore()})});quad(g,x+.2,y+1.5,w-.4,d-3,.5,"#6f9a3f");for(let i=0;i<14;i++){const[a,q]=iso(x+.35+(i*.43)%(w-.7),y+1.6+(i*.19)%.6,1);limb(g,a,q,a+1,q-5,1.4,i%2?"#8abf52":"#4f7a2f")}}],
 ring:[(g,b)=>{const{x,y,w,d}=b,k=houseCol(),X=x+w,Y=y+d,R=[34,43,52].map((z,i)=>ropeRow(g,{x:x+.1,y:y+.1,w:w-.2,d:d-.2},z,["#e7edf4","#c8322f","#335ea8"][i]));ob(g,x,y,w,d,0,18,"#1d2027");Xf(g,X,y,Y,2,16,k);Yf(g,x,X,Y,2,16,mix(k,-.2));flatText(g,X+.01,y+d/2,5,"MAIN EVENT",D(13),"#ffffff");quad(g,x+.05,y+.05,w-.1,d-.1,18.4,"#e2e6ea");const m=iso(x+w/2,y+d/2,18.6);g.strokeStyle=k;g.lineWidth=3;g.beginPath();g.ellipse(m[0],m[1],20,10,0,0,7);g.stroke();const post=(i,j,c)=>ob(g,i,j,.13,.13,18,40,c);R.forEach(r=>{r[0]();r[1]()});post(x+.04,y+.04,"#c8322f");post(X-.17,y+.04,"#e7edf4");post(x+.04,Y-.17,"#e7edf4");ob(g,x+.3,y+.3,.35,.35,18,10,"#c8322f");R.forEach(r=>{r[2]();r[3]()});post(X-.17,Y-.17,"#335ea8");[[0,0],[.16,.07]].forEach(([i,j])=>{const[a,q]=iso(X+.02,Y-.35-i*1.4,38-j*40);g.fillStyle="#c8322f";g.beginPath();g.ellipse(a,q,5.4,7,.2,0,7);g.fill();g.fillStyle="#f4f6ee";g.fillRect(a-4,q-9,8,3)})}],
 sleigh:[(g,b)=>{const{x,y,w,d}=b,P=(i,j,z)=>iso(x+i,y+j,z),c="#b3262c";quad(g,x,y,w,d,.4,"#e7edf4");[.35,1.45].forEach(i=>{rod(g,[x+i,y+.3,4],[x+i,y+d-.5,4],3.4,"#e0b13a");const[a,q]=P(i,d-.5,4);g.strokeStyle="#e0b13a";g.lineWidth=3.4;g.beginPath();g.arc(a-2,q-9,9,1.4,4.3);g.stroke();[.7,2.2].forEach(j=>rod(g,[x+i,y+j,4],[x+i,y+j,15],2.6,"#8a6a34"))});poly(g,[P(.2,.2,46),P(1.6,.2,46),P(1.6,.9,14),P(.2,.9,14)],mix(c,-.35));poly(g,[P(.2,2.9,40),P(.2,2.5,14),P(1.6,2.5,14),P(1.6,2.9,40)],mix(c,.12));poly(g,[P(1.6,.2,46),P(1.6,.75,32),P(1.6,1.9,28),P(1.6,2.9,40),P(1.6,2.5,14),P(1.6,.7,14)],c);poly(g,[P(1.6,.2,48),P(1.6,.75,34),P(1.6,1.9,30),P(1.6,2.9,42),P(1.6,2.9,39),P(1.6,1.9,27),P(1.6,.75,31),P(1.6,.2,45)],"#e0b13a");
  ob(g,x+.3,y+.75,1.2,.6,26,6,"#2f5a48");ob(g,x+.3,y+.55,1.2,.16,30,18,"#2f5a48");for(let i=0;i<3;i++)Yf(g,x+.35+i*.4,x+.55+i*.4,y+.712,30,46,"#e0d2b0");const l=P(1.62,2.8,50);g.fillStyle="#ffd27a";g.fillRect(l[0]-4,l[1]-6,8,11);g.strokeStyle="#2a2e37";g.lineWidth=1.6;g.strokeRect(l[0]-4,l[1]-6,8,11);glow(g,l[0],l[1],36,"255,200,120",.5);[1,1.35,1.7,2.05].forEach(j=>disc(g,x+1.62,y+j,21,2.6,"#f0d060",1))}],
 tank:[(g,b)=>{const{x,y,w,d}=b;ob(g,x,y,w,d,0,20,"#5c4630");for(let i=1;i<5;i++)Xf(g,x+w+.01,y+i*d/5-.02,y+i*d/5+.02,2,18,"#3a2a1c");ob(g,x,y,w,d,20,46,"#1f7f96");const X=x+w+.01,Y=y+d+.01;Xf(g,X,y+.05,Y-.05,22,64,"#2a9fb8");Yf(g,x+.05,X-.05,Y,22,64,"#1c86a0");Xf(g,X,y+.05,Y-.05,22,28,"#e2c897");Yf(g,x+.05,X-.05,Y,22,28,"#c9ac78");["#e65c7a","#ff9a3c","#b07be0","#e65c7a","#5fe08a"].forEach((c,i)=>{const[a,q]=iso(X,y+.4+i*.72,28);for(let k=-2;k<3;k++)limb(g,a,q,a+k*4,q-9-(2-Math.abs(k))*4,3,c)});ob(g,x-.02,y-.02,w+.06,d+.04,66,4,"#3a2a1c")},
  (g,b,now)=>{const X=b.x+b.w+.02,t=calm?2:now/1000,n=b.d-.5;["#ff9a3c","#ffd046","#e65c7a","#7fe0dc","#ff7a2e","#f4f6ee"].forEach((c,i)=>{const v=.12+i*.025,k=(t*v+i*.31)%2,f=k>1,j=.25+(f?2-k:k)*n,[a,q]=iso(X,b.y+j,36+(i*11)%24+Math.sin(t*1.4+i)*2),s=f?1:-1;g.save();g.translate(a,q);g.transform(1,-.5,0,1,0,0);g.scale(s,1);g.fillStyle=c;g.beginPath();g.ellipse(0,0,6,3.6,0,0,7);g.fill();poly(g,[[-5,0],[-10,-4],[-10,4]],c);g.fillStyle="#12100e";g.fillRect(2.4,-1.6,1.6,1.6);g.restore()});for(let i=0;i<5;i++){const k=(t*.3+i*.2)%1,[a,q]=iso(X,b.y+b.d-.5,28+k*34);g.fillStyle="#e4f6fb90";g.beginPath();g.arc(a+Math.sin(i+k*6)*3,q,1.6,0,7);g.fill()}const[a,q]=iso(X+.3,b.y+b.d/2,30);glow(g,a,q,96,"70,190,220",.2)}],
 gondola:[(g,b)=>{const{x,y,w,d}=b,X=x+w,Y=y+d,c="#c8322f";quad(g,x-.05,y-.05,w+.15,d+.15,.4,"#0004");ob(g,x+.1,y+.1,w-.2,d-.2,0,4,"#2a2e37");Xf(g,x+.1,y+.1,Y-.1,4,64,"#6b2220");Yf(g,x+.1,X-.1,y+.1,4,64,"#7d2a26");quad(g,x+.1,y+.1,w-.2,d-.2,4.4,"#59626f");ob(g,x+.15,y+.2,.45,d-.4,4,14,"#8a5a34");ob(g,x+.15,y+.2,.5,d-.4,18,3,"#335ea8");ob(g,X-.1,y,.1,d,4,20,c);ob(g,x,Y-.1,w,.1,4,20,c);[[X-.1,y],[X-.1,Y-.1],[x,Y-.1],[X-.1,y+d/2-.05]].forEach(([i,j])=>ob(g,i,j,.1,.1,24,34,c));Xf(g,X,y+.1,Y-.1,24,58,"#cfe8f038");Yf(g,x+.1,X-.1,Y,24,58,"#cfe8f048");ob(g,x-.04,y-.04,w+.08,d+.08,58,7,c);flatText(g,X+.02,y+d/2,9,"SUMMIT",D(14),"#fff6e2");Yf(g,x+.1,X-.1,Y+.01,10,14,"#fff6e2");ob(g,x+w/2-.1,y+d/2-.1,.2,.2,65,5,"#59626f")},
  (g,b)=>{const[a,q]=iso(b.x+.8,b.y+b.d/2,34);glow(g,a,q,50,"255,205,130",.3)}],
 race:[(g,b)=>{const{x,y,w,d}=b,c="#2c6abb",X=x+w-.15,P=(i,j,z)=>iso(x+i,y+j,z);for(let i=0;i<7;i++)for(let j=0;j<13;j++)quad(g,x+i*w/7,y+j*d/13,w/7,d/13,.4,(i+j)%2?"#e7edf4":"#23262d");const S=x+.15;[.75,d-.75].forEach(j=>tyre(g,S+.1,y+j));ob(g,S,y+.15,X-S,d-.3,6,15,c);poly(g,[iso(S,y+d-.15,21),iso(X,y+d-.15,21),iso(X,y+d-.15,14),iso(S,y+d-.15,14)],"#f0bd3e");[y+.75,y+d-.75].forEach(j=>tyre(g,X+.02,j,9.4));
  poly(g,[P(.32,2.75,21),P(1.6,2.75,21),P(1.48,2.25,35),P(.44,2.25,35)],"#1d2a38");poly(g,[iso(X,y+2.75,21),iso(X,y+.85,21),iso(X-.14,y+1.15,35),iso(X-.14,y+2.25,35)],"#16202b");poly(g,[iso(S+.17,y+1.15,35),iso(X-.14,y+1.15,35),iso(X-.14,y+2.25,35),iso(S+.17,y+2.25,35)],mix(c,.14));rod(g,[X-.05,y+1.75,21],[X-.14,y+1.75,35],2,c);{const[a,q]=iso(x+w/2,y+1.7,35.5);g.save();g.transform(1,.5,-1,.5,a,q);g.rotate(Math.PI/2);txt(g,"28",0,8,D(24),"#fff6e2","center");g.restore()}flatText(g,X+.02,y+1.75,9,"28",D(15),"#f0bd3e");quad(g,x+.6,y+2.8,.3,d-3,21.4,"#f0bd3e");quad(g,x+1,y+2.8,.3,d-3,21.4,"#f0bd3e");[.4,1.3].forEach(i=>Yf(g,x+i,x+i+.25,y+d-.148,15,19,"#fff6d8"));ob(g,S,y+.12,X-S,.16,28,3,"#f0bd3e");[S+.1,X-.2].forEach(i=>ob(g,i,y+.14,.08,.1,21,7,"#59626f"))}],
 pipe:[(g,b)=>{const{x,y,w,d}=b,X=x+w,R=1.45,H=46,n=10,z=t=>H*(1-Math.sqrt(Math.max(0,1-(1-t)**2))),prof=[];for(let i=0;i<=n;i++)prof.push([i/n*R,z(i/n)+3]);for(let i=n;i>=0;i--)prof.push([d-i/n*R,z(i/n)+3]);prof.slice(1).forEach(([j,k],i)=>{const[p,q]=prof[i];poly(g,[iso(x,y+p,q),iso(X,y+p,q),iso(X,y+j,k),iso(x,y+j,k)],j<d/2?mix("#d8a868",-.28+i*.018):mix("#d8a868",.22-(i-n)*.02));if(i%2)rod(g,[x,y+j,k],[X,y+j,k],.8,"#a87c4c")});poly(g,[...prof.map(([j,k])=>iso(X,y+j,k)),iso(X,y+d,0),iso(X,y,0)],"#8a5a34");poly(g,[iso(x,y+d,49),iso(X,y+d,49),iso(X,y+d,0),iso(x,y+d,0)],"#7a4e2d");["#e65c7a","#24cad2","#ffd046"].forEach((c,i)=>Yf(g,x+.15+i*.6,x+.6+i*.6,y+d+.01,12+i*5,30+i*5,c));[0,d].forEach(j=>rod(g,[x,y+j,49],[X,y+j,49],3.4,"#c9ced6"));skateboard(g,x+w*.5,y+d/2-.62)},
  ()=>{}],
 deck:[(g,b)=>{const{x,y,w,d}=b,X=x+w,P=(i,j,z)=>iso(x+i,y+j,z);ob(g,x,y,w,d,0,12,"#2c4a6b");Xf(g,X+.01,y,y+d,8,10,"#f4f1e6");quad(g,x+.05,y+.05,w-.1,d-.1,12.4,"#b98a5a");for(let i=1;i<8;i++)rod(g,[x+i*w/8,y+.05,12.6],[x+i*w/8,y+d-.05,12.6],.9,"#8a6238");const m=y+.7;[[-.5,0],[.7,0]].forEach(([j])=>{for(let k=0;k<2;k++)rod(g,[x+.15+k*.7,m+j,13],[x+.5,m,68],1.4,"#d9c9a0")});for(let i=1;i<5;i++)rod(g,[x+.5,m-.5+i*.1,13+i*11],[x+.5,m+.7-i*.14,13+i*11],1.2,"#d9c9a0");ob(g,x+.43,m-.07,.15,.15,12,60,"#7a5033");ob(g,x+.95,y+2.05,.3,.3,12,24,"#7a4e2d");const[a,q]=P(1.28,2.2,44);g.save();g.transform(1,-.5,0,1,a,q);g.strokeStyle="#8a4a26";g.lineWidth=4;g.beginPath();g.arc(0,0,12,0,7);g.stroke();for(let i=0;i<8;i++){const t=i*Math.PI/4;limb(g,0,0,Math.cos(t)*18,Math.sin(t)*18,2.6,"#a8622a")}g.fillStyle="#d9b25a";g.beginPath();g.arc(0,0,4,0,7);g.fill();g.restore();barrel(g,x+.45,y+3.2,12);const l=P(1.5,3.35,12);for(let i=0;i<4;i++){g.strokeStyle=i%2?"#c9b48c":"#a8905c";g.lineWidth=3;g.beginPath();g.ellipse(l[0],l[1]-i*3,13-i,6.5-i*.5,0,0,7);g.stroke()}}],
 pinball:[(g,b)=>{const{x,y,w,d}=b;[["#c8322f","#ffd046"],["#335ea8","#24cad2"],["#7b3f98","#ff5a9a"],["#2f7d4a","#f0bd3e"]].forEach(([c,k],i)=>{const Y=y+i*.93,n=.78,X=x+w,P=(u,j,z)=>iso(x+u,Y+j,z);[[.35,.02],[w-.1,.02],[.35,n-.1],[w-.1,n-.1]].forEach(([u,j])=>ob(g,x+u,Y+j,.08,.08,0,16,"#c9ced6"));poly(g,[P(w,n,16),P(w,0,16),P(w,0,26),P(w,n,26)],mix(c,-.1));poly(g,[P(.35,n,16),P(w,n,16),P(w,n,26),P(.35,n,33)],mix(c,-.3));poly(g,[P(.35,0,33),P(w,0,26),P(w,n,26),P(.35,n,33)],"#c9ced6");poly(g,[P(.4,.06,33.4),P(w-.05,.06,26.6),P(w-.05,n-.06,26.6),P(.4,n-.06,33.4)],mix(c,-.45));[[.55,.25,"#ffd046"],[.75,.5,"#ff5a4d"],[.95,.25,"#5fe08a"],[1.05,.55,"#24cad2"]].forEach(([u,j,q])=>disc(g,x+u,Y+j,33-(u-.35)*7/(w-.35),3.2,q,.6));ob(g,x,Y,.35,n,16,52,c);Xf(g,x+.36,Y+.07,Y+n-.07,40,65,k);Xf(g,x+.365,Y+.14,Y+n-.14,54,61,"#12100e");const s=iso(x+.37,Y+n/2,46);g.fillStyle=c;g.beginPath();g.arc(s[0],s[1],4,0,7);g.fill()})},
  (g,b,now)=>{for(let i=0;i<4;i++){const t=calm?1:Math.floor(now/300+i*2),u=.5+((t*7+i*3)%6)*.12,j=.18+((t*5+i)%4)*.13,[a,q]=iso(b.x+u,b.y+i*.93+j,34-(u-.35)*7/(b.w-.35));g.fillStyle="#fff";g.beginPath();g.arc(a,q,1.8,0,7);g.fill();for(let k=0;k<3;k++)Xf(g,b.x+.37,b.y+i*.93+.18+k*.15,b.y+i*.93+.27+k*.15,55.5,59.5,(t+k)%3?"#ff7a2e":"#5a2410");const p=iso(b.x+.6,b.y+i*.93+.4,50);glow(g,p[0],p[1],30,["255,208,70","36,202,210","255,90,154","240,189,62"][i],.22)}}],
 chess:[(g,b)=>{const{x,y,w,d}=b,n=8,s=w/n,A="#f0e6d2",K="#2f3a34";ob(g,x-.02,y-.02,w+.04,d+.04,0,5,"#5a3420");for(let i=0;i<n;i++)for(let j=0;j<n;j++)quad(g,x+i*s,y+j*d/n,s,d/n,5.3,(i+j)%2?"#6b4a30":"#e0c9a0");const L=[];[["r",0,0],["b",2,0],["q",3,0],["k",4,0],["b",5,1],["p",0,1],["p",2,1],["p",4,2],["p",6,1],["r",7,0]].forEach(([t,i,j])=>L.push([t,i,j,K]));[["r",0,7],["n",1,5],["q",3,6],["k",5,7],["b",4,4],["p",0,6],["p",2,5],["p",5,6],["p",7,5],["r",7,7]].forEach(([t,i,j])=>L.push([t,i,j,A]));L.sort((p,q)=>p[1]+p[2]-q[1]-q[2]).forEach(([t,i,j,c])=>{const[a,q]=iso(x+(i+.5)*s,y+(j+.5)*d/n,5.5),h={p:13,r:17,n:19,b:21,q:26,k:28}[t],D_=mix(c,c===A?-.28:-.4);g.fillStyle="#0004";g.beginPath();g.ellipse(a+2,q+1,7,3.4,0,0,7);g.fill();g.fillStyle=D_;g.beginPath();g.ellipse(a,q,6,3,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.moveTo(a-6,q-2);g.quadraticCurveTo(a-2,q-h*.4,a-2.6,q-h);g.lineTo(a+2.6,q-h);g.quadraticCurveTo(a+2,q-h*.4,a+6,q-2);g.fill();g.fillStyle=D_;g.fillRect(a+1,q-h,1.6,h-2);g.fillStyle=c;if(t==="r"){g.fillRect(a-5,q-h-5,10,6);g.fillStyle=D_;g.fillRect(a-2.4,q-h-5,1.4,2);g.fillRect(a+1.2,q-h-5,1.4,2)}else if(t==="n"){poly(g,[[a-3,q-h+2],[a-7,q-h-3],[a,q-h-10],[a+5,q-h-4],[a+3,q-h+2]],c)}else{g.beginPath();g.arc(a,q-h-2,t==="p"?3.6:4.2,0,7);g.fill();if(t==="k"){g.fillRect(a-1,q-h-13,2,8);g.fillRect(a-3.4,q-h-11,6.8,2)}if(t==="q")[-4,0,4].forEach(o=>{g.beginPath();g.arc(a+o,q-h-7,1.7,0,7);g.fill()})}})}],
 billiards:[(g,b)=>{const{x,y,w,d}=b,X=x+w;[[.12,.12],[w-.32,.12],[.12,d-.32],[w-.32,d-.32]].forEach(([i,j])=>ob(g,x+i,y+j,.2,.2,0,16,"#3a2114"));ob(g,x,y,w,d,14,14,"#6b3a20");quad(g,x+.14,y+.14,w-.28,d-.28,28.4,"#1f7a5a");quad(g,x+.14,y+.14,w-.28,.05,28.6,"#175c44");[[.14,.14],[w-.14,.14],[.14,d/2],[w-.14,d/2],[.14,d-.14],[w-.14,d-.14]].forEach(([i,j])=>disc(g,x+i,y+j,28.8,4,"#0c0d10",.6));const C=["#f0bd3e","#335ea8","#c8322f","#7b3f98","#ff7a2e","#2f7d4a","#8c2a28","#1d2027","#f0bd3e","#335ea8"];let n=0;for(let r=0;r<4;r++)for(let i=0;i<=r;i++){const[a,q]=iso(x+w/2+(i-r/2)*.17,y+1.1-r*.15,32);g.fillStyle=C[n++];g.beginPath();g.arc(a,q,3.4,0,7);g.fill();g.fillStyle="#fff9";g.fillRect(a-1.8,q-2,1.4,1.4)}const[u,v]=iso(x+w/2+.1,y+d-.9,32);g.fillStyle="#f6f3ea";g.beginPath();g.arc(u,v,3.6,0,7);g.fill();rod(g,[x+.3,y+d-.7,31],[x+w-.25,y+d-.3,31],2.6,"#d8a868");rod(g,[x+w-.5,y+d-.41,31],[x+w-.25,y+d-.3,31],3.2,"#3a2114")}],
 dj:[(g,b)=>{const{x,y,w,d}=b;ob(g,x,y,w,d,0,7,"#23262d");[y+.05,y+d-.75].forEach(Y=>{ob(g,x+.1,Y,.7,.7,7,58,"#2f333d");[[22,11],[46,8]].forEach(([z,r])=>{const[a,q]=iso(x+.81,Y+.35,7+z);g.save();g.transform(1,-.5,0,1,a,q);[[r,"#4a505c"],[r*.72,"#0c0d10"],[r*.25,"#8a93a0"]].forEach(([k,c])=>{g.fillStyle=c;g.beginPath();g.arc(0,0,k,0,7);g.fill()});g.restore()})});const Y=y+.95,n=d-1.9;ob(g,x+.55,Y,.95,n,7,28,"#171a21");quad(g,x+.6,Y+.05,.85,n-.1,35.4,"#3a3f4b");[.45,n-.45].forEach(j=>{disc(g,x+1.02,Y+j,36,12.5,"#0c0d10",.5);disc(g,x+1.02,Y+j,36,8,"#23262d",.5);disc(g,x+1.02,Y+j,36,3.6,"#c8322f",.5);rod(g,[x+.75,Y+j+.35,38],[x+1,Y+j+.12,37],1.8,"#c9ced6")});for(let i=0;i<3;i++)for(let j=0;j<2;j++)disc(g,x+.8+i*.22,Y+n/2-.08+j*.16,36.4,1.8,["#5fe08a","#ffd046","#ff5a9a"][i],.7);const h=iso(x+1.35,Y+n/2,44);g.strokeStyle="#e7edf4";g.lineWidth=2.4;g.beginPath();g.arc(h[0],h[1],6,3.3,6.1);g.stroke();g.fillRect(h[0]-8,h[1]-2,4,7);g.fillRect(h[0]+4,h[1]-2,4,7)},
  (g,b,now)=>{const n=b.d-2,X=b.x+1.51,t=calm?3:now/160;for(let i=0;i<14;i++){const h=Math.floor(1+Math.abs(Math.sin(t*(.5+i%4*.13)+i*1.7))*5);for(let k=0;k<h;k++)Xf(g,X,b.y+1+i*n/14,b.y+1+(i+.75)*n/14,10+k*4.4,13.4+k*4.4,k>3?"#ff5a9a":k>2?"#ffd046":"#b07be0")}const p=iso(X,b.y+b.d/2,20);glow(g,p[0],p[1],70,"176,123,224",.3)}],
 trains:[(g,b)=>{const{x,y,w,d}=b;[[.05,.05],[w-.2,.05],[.05,d-.2],[w-.2,d-.2]].forEach(([i,j])=>ob(g,x+i,y+j,.15,.15,0,16,"#5a3a24"));ob(g,x,y,w,d,16,7,"#7a4e2d");quad(g,x+.06,y+.06,w-.12,d-.12,23.4,"#6f9a4a");quad(g,x+.7,y+1.5,.6,.9,23.7,"#4f9ac0");g.save();[[4.6,"#8a8578"],[2.4,"#4a3626"]].forEach(([k,c])=>{g.strokeStyle=c;g.lineWidth=k;g.beginPath();for(let i=0;i<=40;i++){const t=i*Math.PI/20,p=iso(x+w/2+Math.cos(t)*(w/2-.25),y+d/2+Math.sin(t)*(d/2-.3),24);i?g.lineTo(...p):g.moveTo(...p)}g.stroke()});g.restore();[[.75,.75,14],[1.05,.95,10]].forEach(([i,j,h])=>{const[a,q]=iso(x+i,y+j,24);poly(g,[[a-14,q],[a,q-h],[a+14,q],[a,q+6]],"#5a7f3c");poly(g,[[a,q-h],[a+14,q],[a,q+6]],"#46662e")});gable(g,x+.75,y+2.6,.4,.4,8,6,"#c8322f","#4a4f5a",24);[[.6,2.45],[1.25,2.75],[1.3,1.2],[.55,1.35]].forEach(([i,j])=>{const[a,q]=iso(x+i,y+j,24);poly(g,[[a-4,q],[a+4,q],[a,q-11]],"#2f7d4a")})},
  (g,b,now)=>{const t=calm?1:now/2400,L=[];for(let i=0;i<5;i++){const a=t-i*.3;L.push([b.x+b.w/2+Math.cos(a)*(b.w/2-.25),b.y+b.d/2+Math.sin(a)*(b.d/2-.3),i])}L.sort((p,q)=>p[0]+p[1]-q[0]-q[1]).forEach(([x,y,i])=>{ob(g,x-.11,y-.11,.22,.22,25,i?6:8,["#1d2027","#c8322f","#335ea8","#e6a21f","#c8322f"][i]);if(!i){const[a,q]=iso(x,y,34);g.fillStyle="#c9ced6";g.fillRect(a-1.5,q-5,3,5)}})}],
 skee:[(g,b)=>{const{x,y,w,d}=b,X=x+w;for(let i=0;i<4;i++){const Y=y+i*d/4,n=d/4-.06,c=["#c8322f","#335ea8","#e6a21f","#2f7d4a"][i],P=(u,j,z)=>iso(x+u,Y+j,z);ob(g,x,Y,.5,n,0,68,c);Xf(g,x+.51,Y+.06,Y+n-.06,24,56,"#efe6d2");[[31,10],[41,7],[50,4.6]].forEach(([z,r])=>{const[a,q]=iso(x+.52,Y+n/2,z);g.save();g.transform(1,-.5,0,1,a,q);g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.fillStyle="#12100e";g.beginPath();g.arc(0,0,r*.55,0,7);g.fill();g.restore()});flatText(g,x+.51,Y+n/2,58.5,["100","50","100","50"][i],D(9),"#fff6e2");poly(g,[P(.5,n,0),P(w,n,0),P(w,n,15),P(.5,n,22)],mix(c,-.4));poly(g,[P(w,n,0),P(w,0,0),P(w,0,15),P(w,n,15)],mix(c,-.2));poly(g,[P(.5,0,22),P(w,0,15),P(w,n,15),P(.5,n,22)],mix(c,-.1));poly(g,[P(.5,.1,22.4),P(w-.06,.1,15.4),P(w-.06,n-.1,15.4),P(.5,n-.1,22.4)],"#d8a868");const[a,q]=P(w-.3,n/2,17);g.fillStyle="#7a3f22";g.beginPath();g.arc(a,q-3,4,0,7);g.fill()}},
  (g,b,now)=>{const t=calm?1:Math.floor(now/260);for(let i=0;i<4;i++)for(let k=0;k<4;k++)disc(g,b.x+.52,b.y+i*b.d/4+.14+k*.21,66,1.7,(t+k+i)%4?"#7a5a20":"#fff1b0",1)}],
 records:[(g,b)=>{const{x,y,w,d}=b,C=["#c8322f","#e6a21f","#24808a","#f0e6d2","#7b3f98","#2f7d4a","#e65c7a","#335ea8"];ob(g,x,y,.14,d,0,68,"#5a3420");for(let i=0;i<Math.floor(d/.62);i++)for(let r=0;r<2;r++){const Y=y+.1+i*.62,z=36+r*17;Xf(g,x+.15,Y,Y+.45,z,z+14,C[(i*3+r*5)%8]);const[a,q]=iso(x+.16,Y+.225,z+7);g.save();g.transform(1,-.5,0,1,a,q);g.fillStyle=C[(i*5+r+3)%8];g.beginPath();g.arc(0,0,4.4,0,7);g.fill();g.restore()}for(let i=0;i<Math.floor(d/.95);i++){const Y=y+.05+i*.95;ob(g,x+.45,Y,.95,.85,0,18,"#8a5a34");quad(g,x+.52,Y+.06,.81,.73,18.3,"#2a190f");for(let k=0;k<6;k++)ob(g,x+.55+k*.12,Y+.1,.06,.65,14,14,C[(k+i*3)%8])}}],
 shuffle:[(g,b)=>{const{x,y,w,d}=b;[.3,d-.7].forEach(j=>{ob(g,x+.15,y+j,w-.3,.4,0,18,"#4a2e1c")});ob(g,x,y,w,d,18,10,"#6b4226");quad(g,x+.12,y+.12,w-.24,d-.24,28.4,"#3a2114");quad(g,x+.2,y+.16,w-.4,d-.32,29,"#dcb377");for(let i=1;i<4;i++)rod(g,[x+.2+i*(w-.4)/4,y+.16,29.2],[x+.2+i*(w-.4)/4,y+d-.16,29.2],.8,"#c29555");[.45,.8,1.15,d-.45,d-.8,d-1.15].forEach(j=>quad(g,x+.2,y+j,w-.4,.03,29.4,"#5a3420"));[[.4,.62,"#c8322f"],[.75,.95,"#335ea8"],[.55,1.35,"#c8322f"],[.85,1.7,"#335ea8"],[.45,d-.6,"#c8322f"],[.8,d-.7,"#335ea8"]].forEach(([i,j,c])=>{disc(g,x+i,y+j,30,5,"#8a93a3",.55);disc(g,x+i,y+j,32,4,c,.55)})}],
 falls:[(g,b)=>{const{x,y,w,d}=b,X=x+w,R=(i,j,z,r,c)=>{const[a,q]=iso(x+i,y+j,z);g.fillStyle=mix(c,-.25);g.beginPath();g.ellipse(a+1.5,q+2,r,r*.72,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(a,q,r,r*.7,0,0,7);g.fill();g.fillStyle=mix(c,.18);g.beginPath();g.ellipse(a-r*.25,q-r*.25,r*.55,r*.3,-.2,0,7);g.fill()};ob(g,x,y,w,d,0,6,"#6f746c");quad(g,x+.15,y+.15,w-.3,d-.3,6.4,"#2f7f94");quad(g,x+.4,y+.7,w-.75,d-1.2,6.8,"#3f98ac");ob(g,x,y+.6,.5,2.4,6,38,"#6b7068");ob(g,x,y+1,.35,1.6,44,18,"#767b72");[[.2,.7,20,13],[.3,.8,40,12],[.2,1.1,60,10],[.2,2.6,60,11],[.3,2.85,40,12],[.3,3,20,14],[.5,.6,10,12],[.55,3.1,9,12]].forEach(([i,j,z,r],k)=>R(i,j,z,r,k%2?"#878c82":"#7a8078"));[[.3,.5,52],[.3,3.1,50],[.6,3.3,14]].forEach(([i,j,z])=>{const[a,q]=iso(x+i,y+j,z);for(let k=-3;k<4;k++)limb(g,a,q,a+k*4,q-10+Math.abs(k)*3,2.2,k%2?"#3f8a4c":"#5fa655")});for(let i=0;i<9;i++)R(w-.08,.2+i*.43,7,6+i%3,i%2?"#8a8f84":"#767b72");for(let i=0;i<4;i++)R(.35+i*.42,d-.06,7,6+i%2*2,i%2?"#878c82":"#7a8078")},
  (g,b,now)=>{const t=calm?0:now/500,x=b.x+.52,y=b.y+1.25;Xf(g,x,y,y+1.1,8,58,"#a8dcea");for(let i=0;i<7;i++){const k=(t*.8+i*.37)%1,j=y+.08+i*.15;Xf(g,x+.01,j,j+.05,54-k*44,62-k*44<58?62-k*44:58,"#f2fbfd")}for(let i=0;i<5;i++)disc(g,x+.15+(i%2)*.1,y+.1+i*.22,8,4+Math.sin(t*3+i)*1.2,"#eef9fccc",.6);const a=t*.35,[u,v]=iso(b.x+1.15+Math.cos(a)*.3,b.y+2.1+Math.sin(a)*.9,7);g.save();g.translate(u,v);g.rotate(a+2);g.fillStyle="#c97a4a";g.beginPath();g.ellipse(0,0,7,2.6,0,0,7);g.fill();poly(g,[[-6,0],[-11,-3],[-11,3]],"#a85a34");g.restore()}],
 parade:[(g,b)=>{const{x,y,w,d}=b,X=x+w,Y=y+d,V="#6b2f8a",N="#2f8a4c",G="#f0bd3e";[.8,d-.8].forEach(j=>tyre(g,X-.02,y+j,8));ob(g,x,y,w,d,8,14,V);for(let i=0;i<10;i++){const a=y+i*d/10,e=a+d/10;Xf(g,X+.01,a,e,6,20,[V,N,G][i%3]);const p=iso(X+.02,a+d/20,6);g.fillStyle=[V,N,G][i%3];g.beginPath();g.arc(p[0],p[1],5.6,0,7);g.fill()}for(let i=0;i<5;i++)Yf(g,x+i*w/5,x+(i+1)*w/5,Y+.01,6,20,[mix(G,-.2),mix(V,-.2),mix(N,-.2)][i%3]);quad(g,x+.05,y+.05,w-.1,d-.1,22.4,"#8a4aa8");
  const[a,q]=iso(x+.8,y+1.2,22);g.fillStyle=G;g.beginPath();g.ellipse(a,q-2,25,10,0,0,7);g.fill();for(let i=0;i<5;i++)poly(g,[[a-24+i*9.6,q-4],[a-22+i*11,q-38-(i===2?8:i%2?4:0)],[a-13+i*9.4,q-4]],i%2?"#ffd96a":G);g.fillStyle=mix(G,-.15);g.fillRect(a-24,q-8,48,8);[[-16,V],[0,N],[16,"#c8322f"]].forEach(([i,c])=>{g.fillStyle=c;g.beginPath();g.arc(a+i,q-4,3.6,0,7);g.fill()});for(let i=0;i<5;i++){g.fillStyle=[V,N,G,N,V][i];g.beginPath();g.arc(a-22+i*11,q-41-(i===2?8:i%2?4:0),3.4,0,7);g.fill()}
  const[u,v]=iso(x+.95,y+2.75,22);g.fillStyle="#f4f1e6";g.beginPath();g.ellipse(u,v-15,12,14,0,0,7);g.fill();g.fillStyle=V;g.beginPath();g.ellipse(u,v-19,13,6,0,0,7);g.fill();g.fillStyle="#12100e";[-5,5].forEach(i=>{g.beginPath();g.ellipse(u+i,v-19,2.8,2.2,0,0,7);g.fill()});g.strokeStyle="#c8322f";g.lineWidth=2;g.beginPath();g.arc(u,v-12,5,.3,2.8);g.stroke();[[-20,-40,N],[0,-48,G],[20,-40,V]].forEach(([i,j,c])=>{poly(g,[[u-9+i*.3,v-26],[u+9+i*.3,v-26],[u+i,v+j]],c);g.fillStyle="#ffd96a";g.beginPath();g.arc(u+i,v+j,3,0,7);g.fill()});[[V,.3],[G,.9],[N,1.5]].forEach(([c,j])=>{for(let k=0;k<7;k++)disc(g,X+.03,y+j*2+k*.12,18-Math.sin(k/6*Math.PI)*8,1.8,mix(c,.35),1)})}],
 zam:[(g,b)=>{const{x,y,w,d}=b,X=x+w-.1,S=x+.1,c="#2c6abb";quad(g,x,y,w,d,.4,"#dcecf6");for(let i=0;i<7;i++)quad(g,x+.1+(i*.53)%(w-.7),y+.2+i*d/7.5,.7,.03,.6,"#ffffff");[.75,d-.8].forEach(j=>tyre(g,S+.1,y+j,10));ob(g,S,y+.2,X-S,d-.4,7,16,c);ob(g,S+.05,y+1.7,X-S-.1,d-2,23,24,"#e7edf4");Xf(g,X-.04,y+1.8,y+d-.4,27,43,c);flatText(g,X-.03,y+(d+1.4)/2,31,"FRESH ICE",D(12),"#ffffff");ob(g,S+.3,y+.9,.8,.55,23,8,"#23262d");ob(g,S+.3,y+.75,.8,.15,23,24,"#23262d");rod(g,[S+.7,y+1.65,23],[S+.7,y+1.5,42],2.4,"#c9ced6");{const[a,q]=iso(S+.7,y+1.48,43);g.strokeStyle="#12100e";g.lineWidth=2.6;g.beginPath();g.ellipse(a,q,8,4.4,0,0,7);g.stroke()}ob(g,x,y,w,.3,3,14,"#c8322f");[y+.75,y+d-.8].forEach(j=>tyre(g,X+.02,j,10));Yf(g,S+.1,X-.1,y+d-.198,10,20,"#f0bd3e");[.3,1.4].forEach(i=>{const p=iso(x+i,y+d-.19,25);g.fillStyle="#fff6d8";g.beginPath();g.arc(p[0],p[1],3.4,0,7);g.fill()});disc(g,S+.8,y+2.4,51,4,"#ff9a3c",1)}],
 risers:[(g,b)=>{const{x,y,w,d}=b,k=houseCol();[[0,.65,34],[.65,.65,22],[1.3,w-1.3,10]].forEach(([i,n,h])=>{ob(g,x+i,y,n,d,0,h,"#4a2e1c");Xf(g,x+i+n+.01,y,y+d,h-4,h,"#e0b13a")});const horn=(i,j,z)=>{const[a,c]=iso(x+i,y+j,z),G="#d9a92e";[[6,"#9c7414"],[4,G]].forEach(([n,q])=>{g.strokeStyle=q;g.lineWidth=n;g.beginPath();g.ellipse(a,c-11,10,9,0,.5,6.4);g.stroke()});g.fillStyle="#9c7414";g.beginPath();g.ellipse(a+2,c-26,12,9,-.3,0,7);g.fill();g.fillStyle=G;g.beginPath();g.ellipse(a+1,c-27,10,7,-.3,0,7);g.fill();g.fillStyle="#6b4a10";g.beginPath();g.ellipse(a+1,c-27,4,3,-.3,0,7);g.fill()};[.45,1.4,2.4,3.35].forEach(j=>horn(.33,j,34));[.5,1.5,2.5,3.4].forEach((j,i)=>drum(g,x+.98,y+j,22,11,14,i%2?"#e0b13a":k));drum(g,x+1.6,y+.7,10,14,20,"#f4f1e6");[1.7,2.4,3.1].forEach(j=>{const[a,c]=iso(x+1.6,y+j,10);g.fillStyle=k;g.fillRect(a-6,c-15,12,14);g.fillStyle="#12100e";g.fillRect(a-7,c-4,14,3);g.fillStyle="#e0b13a";g.fillRect(a-3,c-12,6,5);[-3,0,3].forEach(o=>limb(g,a,c-15,a+o,c-28,2.6,"#f4f6ee"))})}],
 pumps:[(g,b)=>{const{x,y,w,d}=b;ob(g,x,y,w,d,0,7,"#9aa0a8");Xf(g,x+w+.01,y,y+d,2,6,"#e6b84a");for(let i=0;i<6;i+=2)Xf(g,x+w+.02,y+i*d/6,y+(i+1)*d/6,2,6,"#23262d");[[.55,"#c8322f","GAS"],[2.45,"#24808a","OIL"]].forEach(([j,c,s])=>{const Y=y+j,X=x+1.1;ob(g,x+.35,Y,.75,.85,7,46,c);Xf(g,X+.01,Y+.1,Y+.75,32,48,"#f4f1e6");flatText(g,X+.02,Y+.43,36,s,D(11),c);Xf(g,X+.01,Y+.16,Y+.7,14,26,mix(c,-.35));ob(g,x+.3,Y-.05,.85,.95,53,3,"#e7edf4");const[a,q]=iso(x+.72,Y+.42,64);g.fillStyle="#fff6e2";g.beginPath();g.arc(a,q,10,0,7);g.fill();g.strokeStyle=c;g.lineWidth=2.6;g.stroke();poly(g,[[a,q-6],[a+2,q-1.6],[a+6,q-1.6],[a+3,q+1.4],[a+4,q+6],[a,q+3],[a-4,q+6],[a-3,q+1.4],[a-6,q-1.6],[a-2,q-1.6]],c);glow(g,a,q,34,"255,225,170",.45);const p=iso(X,Y+.85,40),h=iso(X+.25,Y+.95,14);g.strokeStyle="#12100e";g.lineWidth=2.6;g.beginPath();g.moveTo(...p);g.quadraticCurveTo(p[0]-4,h[1]+16,h[0],h[1]);g.stroke()});[[1.5,1.6,"#e6a21f"],[1.5,2,"#c8322f"],[1.2,1.8,"#335ea8"]].sort((p,q)=>p[0]+p[1]-q[0]-q[1]).forEach(([i,j,c])=>{const[a,q]=iso(x+i,y+j,7);g.fillStyle=c;g.fillRect(a-6,q-16,12,16);g.fillStyle="#fff8";g.fillRect(a-6,q-11,12,4);g.fillStyle=mix(c,.3);g.beginPath();g.ellipse(a,q-16,6,3,0,0,7);g.fill()});ob(g,x+1.35,y+.3,.4,.5,7,14,"#8a5a34")}],
 van:[(g,b)=>{const{x,y,w,d}=b,X=x+w-.1,S=x+.1,c="#24a0a8",W="#f4f1e6";quad(g,x,y,w,d,.4,"#0003");[.8,d-.8].forEach(j=>tyre(g,S+.1,y+j));ob(g,S,y+.1,X-S,d-.2,7,20,c);ob(g,S+.03,y+.14,X-S-.06,d-.28,27,24,W);Xf(g,X,y+.1,y+d-.1,24,27,"#e6a21f");for(let i=0;i<4;i++)Xf(g,X-.02,y+.3+i*.82,y+.98+i*.82,31,45,i%2?"#2f4a5c":"#ffd27a");Yf(g,S+.15,X-.18,y+d-.13,31,46,"#2f4a5c");[S+.3,X-.4].forEach(i=>{const p=iso(i+.05,y+d-.09,18);g.fillStyle="#fff6d8";g.beginPath();g.arc(p[0],p[1],4.4,0,7);g.fill();g.strokeStyle="#c9ced6";g.lineWidth=1.4;g.stroke()});Yf(g,S,X,y+d-.09,8,12,"#c9ced6");[y+.8,y+d-.8].forEach(j=>tyre(g,X+.02,j,9.4));[y+.7,y+d-.8].forEach(j=>ob(g,S+.1,j,X-S-.2,.1,51,4,"#59626f"));[["#e65c7a",.55],["#ffd046",1.15]].forEach(([k,i])=>{const p=[];for(let t=0;t<=20;t++){const a=t*Math.PI/10;p.push(iso(x+i+Math.cos(a)*.24,y+d/2+Math.sin(a)*1.5,57))}poly(g,p.map(([a,q])=>[a,q+3]),mix(k,-.35));poly(g,p,k);rod(g,[x+i,y+d/2-1.4,57.3],[x+i,y+d/2+1.4,57.3],1.6,"#fff8e8")})}]};
/* the restroom: a doorway in the left wall with the tiled room behind it */
const WC={y:2,w:1.25,h:57},STAND={},PLAYS={pinball:'arcade',skee:'arcade',dj:'juke',records:'juke'};
function restroom(g){const y0=WC.y,y1=y0+WC.w,h=WC.h,D_=1.15,P=iso,c=mix(ROOM.sofa||houseCol(),.1),t="#b9c8cc";
 g.save();g.beginPath();[P(0,y1,h),P(0,y0,h),P(0,y0,0),P(0,y1,0)].forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip();
 Xf(g,-D_,y0-1,y1,0,h+50,t);for(let i=0;i<9;i++)for(let j=0;j<8;j++)if((i+j)%2)Xf(g,-D_,y0-.9+i*.26,y0-.9+(i+1)*.26,j*11,j*11+11,mix(t,-.07));Xf(g,-D_,y0-1,y1,26,30,c);Yf(g,-D_,0,y0,0,h+20,mix(t,-.16));Yf(g,-D_,0,y0,26,30,mix(c,-.2));for(let i=0;i<5;i++)for(let j=0;j<6;j++)quad(g,-D_+i*.25,y0+j*.25,.25,.25,0,(i+j)%2?"#39424c":"#eef2f3");
 ob(g,-.72,y0,.18,.16,4,17,"#dfe6ea");ob(g,-.95,y0,.64,.36,20,6,"#ffffff");disc(g,-.63,y0+.18,26.6,6,"#a9c4cf",.55);rod(g,[-.63,y0+.03,27],[-.63,y0+.03,33],2,"#8a93a3");Yf(g,-.94,-.32,y0+.01,36,57,"#8a93a3");Yf(g,-.9,-.36,y0+.02,38,55,"#d3eef6");Yf(g,-.84,-.72,y0+.03,41,52,"#f4fbfd");const l=P(-.6,y0+.2,50);glow(g,l[0],l[1],46,"255,244,214",.12);g.restore();
 const F="#5d3c25";Xf(g,.01,y0-.1,y0,0,h,F);Xf(g,.01,y1,y1+.1,0,h,F);Xf(g,.01,y0-.1,y1+.1,h,h+11,"#0c1118");flatText(g,.02,y0+WC.w/2,h+2.6,"RESTROOM",D(9.5),"#e7edf4");const q=P(.4,y0+WC.w/2,2);glow(g,q[0],q[1],34,"255,244,214",.22,.5)}
const wcShut=g=>{const c=mix(ROOM.sofa||houseCol(),-.1);Xf(g,.01,WC.y,WC.y+WC.w,0,WC.h,c);[[8,27],[32,51]].forEach(([a,b])=>Xf(g,.02,WC.y+.18,WC.y+WC.w-.18,a,b,mix(c,-.22)));disc(g,.03,WC.y+.16,31,2.2,"#d9b25a",1);flatText(g,.03,WC.y+WC.w/2,39,"IN USE",D(9),"#f4f6ee")};
/* the piece against the left wall, under the flags */
const SIDES={
 helmets(g,b){ob(g,b.x,b.y,.1,b.d,0,64,"#4a2e1c");ob(g,b.x,b.y,.6,.06,0,64,"#5c3a24");[2,22,42].forEach((z,r)=>{ob(g,b.x+.1,b.y+.06,.5,b.d-.12,z,3,"#6b4630");const l=shirts();[.42,.98,1.54].forEach((j,i)=>{const[c,k]=l[(r*3+i)%l.length],[a,q]=iso(b.x+.32,b.y+j,z+3);g.fillStyle="#0005";g.beginPath();g.ellipse(a,q+.5,6.5,2.8,0,0,7);g.fill();g.save();g.translate(a-1.4,q-4.6);g.scale(.72,.72);helm(g,0,0,c,k);g.restore()})});ob(g,b.x,b.y+b.d-.06,.6,.06,0,64,"#5c3a24");ob(g,b.x,b.y,.6,b.d,62,3,"#6b4630")},
 jerseys(g,b){ob(g,b.x,b.y,.1,b.d,0,8,"#4a2e1c");shirts().slice(0,3).forEach(([c,k],i)=>{const y=b.y+.04+i*.65,X=b.x+.12,P=(o,z)=>iso(X,y+o,z);ob(g,b.x,y,.1,.6,8,54,"#5c3a24");poly(g,[P(.55,59),P(.05,59),P(.05,11),P(.55,11)],"#e9e4d6");poly(g,[P(.5,50),P(.38,54),P(.22,54),P(.1,50),P(.13,41),P(.18,43),P(.18,20),P(.42,20),P(.42,43),P(.47,41)],c);const[a,q]=P(.3,30);g.save();g.transform(1,-.5,0,1,a,q);txt(g,["12","7","34"][i],0,0,D(13),k,"center");g.restore()})},
 books(g,b){ob(g,b.x,b.y,.45,b.d,0,58,"#5c3a20");const X=b.x+.45,C=["#8c2a28","#2f5a48","#1a2f55","#c9942a","#6b3f7a","#b98a5a"];[6,23,40].forEach((z,r)=>{poly(g,[iso(X,b.y+b.d-.08,z+14),iso(X,b.y+.08,z+14),iso(X,b.y+.08,z),iso(X,b.y+b.d-.08,z)],"#1d1209");for(let i=0;i<15;i++){const a=b.y+.12+i*.118,h=9+(i*5+r*3)%5;if((i+r*4)%8===6)continue;poly(g,[iso(X,a+.1,z+h),iso(X,a,z+h),iso(X,a,z),iso(X,a+.1,z)],C[(i*5+r*2)%6])}})},
 barrels(g,b){[[.3,.35,0],[.3,.95,0],[.3,1.55,0],[.3,.65,23],[.3,1.25,23]].forEach(([i,j,z])=>barrel(g,b.x+i,b.y+j,z,"#94592c"))},
 boards(g,b){ob(g,b.x,b.y-.05,.44,b.d+.1,0,5,"#a8804e");rod(g,[b.x+.04,b.y,34],[b.x+.04,b.y+b.d,34],3,"#c9a27a");[["#e65c7a","#fff8e8",.25,58],["#ffd046","#335ea8",.68,64],["#24cad2","#fff8e8",1.1,54],["#fff8e8","#c8322f",1.52,60]].forEach(([c,k,j,h])=>{const[a,q]=iso(b.x+.25,b.y+j,4);g.fillStyle="#0005";g.beginPath();g.ellipse(a+2,q-h/2,6.6,h/2,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(a,q-h/2,6.4,h/2,0,0,7);g.fill();g.fillStyle=k;g.fillRect(a-1,q-h+4,2,h-8);g.fillRect(a-5.8,q-h*.38,11.6,3.4)})},
 skis(g,b){ob(g,b.x,b.y-.05,.44,b.d+.1,0,5,"#6b4a30");ob(g,b.x,b.y,.12,b.d,30,4,"#8a6440");["#c8322f","#335ea8","#e6a21f","#2f7d4a","#f4f6ee"].forEach((c,i)=>[0,.12].forEach(o=>{const[a,q]=iso(b.x+.25,b.y+.2+i*.36+o,4);g.fillStyle=c;g.fillRect(a-1.8,q-56,3.6,56);g.fillStyle="#0003";g.fillRect(a-1.8,q-30,3.6,4)}))},
 speakers(g,b){[[0,0,34],[1,0,34],[.5,34,22]].forEach(([j,z,h])=>{ob(g,b.x,b.y+j,.5,.9,z,h,"#23262d");const s=(k,r)=>{const[a,q]=iso(b.x+.5,b.y+j+.45,z+k);g.save();g.transform(1,-.5,0,1,a,q);g.fillStyle="#4a505c";g.beginPath();g.arc(0,0,r,0,7);g.fill();g.fillStyle="#0c0d10";g.beginPath();g.arc(0,0,r*.72,0,7);g.fill();g.fillStyle="#8a93a0";g.beginPath();g.arc(0,0,r*.25,0,7);g.fill();g.restore()};s(h*.38,h>30?11:8);if(h>30)s(h*.8,4.6)})},
 rockers(g,b){[.15,1.15].forEach(j=>{const c="#a8703f";ob(g,b.x,b.y+j,.06,.6,13,30,c);ob(g,b.x,b.y+j,.52,.6,11,3,c);[0,.52].forEach(o=>{ob(g,b.x+.44,b.y+j+o,.08,.08,2,22,c);ob(g,b.x,b.y+j+o,.52,.08,23,2.4,c)});rod(g,[b.x-.05,b.y+j+.62,1],[b.x+.7,b.y+j+.62,1],2.6,mix(c,-.3))})}};
// A cone that reads as solid: lit on the left, dark on the right, with a ragged
// hem and its own shadow on what is below. (x, y) is the middle of its base.
function cone(g,x,y,r,h,c,n=16){const at=i=>{const a=i/n*Math.PI*2,k=i%2?1:.82;return[x+Math.cos(a)*r*k,y+Math.sin(a)*r*.46*k+(i%2?1.6:-.6)]};g.fillStyle=mix(c,-.55);g.beginPath();g.ellipse(x,y+.6,r*.9,r*.4,0,0,7);g.fill();
 for(let i=0;i<n;i++){const a=(i+.5)/n*Math.PI*2;if(Math.sin(a)<-.35)continue;const l=-Math.cos(a)*.3+Math.sin(a)*.04-.04;poly(g,[at(i),at(i+1),[x,y-h]],mix(c,l))}
 for(let i=1;i<n/2;i++){const[a,b]=at(i);limb(g,a,b-.5,x+(a-x)*.62,y-h*.34+(b-y)*.4,1,mix(c,i%2?.24:-.3))}}
// A ball of leaves, or a bauble: shade, body, light.
const orb3=(g,x,y,r,c)=>{[[0,0,1,-.34],[-.12,-.12,.84,0],[-.28,-.3,.5,.2],[-.38,-.42,.2,.5]].forEach(([i,j,k,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.arc(x+i*r,y+j*r,r*k,0,7);g.fill()})};
// A leaf that arches out of (x, y): a bright upper half, a dark lower one and a rib.
const frond=(g,x,y,i,j,w,c)=>{const mx=x+i*.5,my=y+j-w*.9,ex=x+i,ey=y+j;[[-w,.14],[w*.8,-.26]].forEach(([o,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx,my+o,ex,ey);g.quadraticCurveTo(mx,my,x,y);g.fill()});g.strokeStyle=mix(c,.4);g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx,my,ex,ey);g.stroke()};
const column=(g,x,y,h,w,c)=>{limb(g,x,y,x,y-h,w,mix(c,-.3));limb(g,x-w*.12,y,x-w*.12,y-h,w*.7,c);limb(g,x-w*.24,y-1,x-w*.24,y-h,w*.24,mix(c,.32))};
const POTS={
 fir(g,x,y){column(g,x,y+1,8,5,"#6b4226");[[17,-4,21],[13.5,-15,19],[9.5,-26,18]].forEach(([r,j,h],t)=>{cone(g,x,y+j,r,h,["#256a3d","#2c7a47","#358a52"][t]);const B=[["#ffd27a","#ff5a4d","#7fd0ff"],["#ff5a4d","#ffd27a","#e69cff"],["#7fd0ff","#ff5a4d"]][t];B.forEach((c,n)=>{const a=(.2+n*(1/(B.length-.4)))*Math.PI*.86+.1,k=.8;orb3(g,x+Math.cos(a)*r*k,y+j-h*.16+Math.sin(a)*r*.4*k,2.5,c)})});
  for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*.4,b=a+Math.PI*.2,c=a-Math.PI*.2,q=[x,y-45];poly(g,[q,[x+Math.cos(a)*5.4,y-45+Math.sin(a)*5.4],[x+Math.cos(b)*2.3,y-45+Math.sin(b)*2.3]],"#e0a020");poly(g,[q,[x+Math.cos(a)*5.4,y-45+Math.sin(a)*5.4],[x+Math.cos(c)*2.3,y-45+Math.sin(c)*2.3]],"#ffe28a")}},
 cactus(g,x,y){const c="#4f9a5c";limb(g,x-1,y-13,x-10,y-13,6.4,mix(c,-.3));column(g,x-10,y-13,10,6.4,c);limb(g,x+1,y-17,x+10,y-17,6.4,mix(c,-.36));column(g,x+10,y-17,11,6.4,mix(c,-.08));column(g,x,y,33,12,c);for(let i=0;i<8;i++)[-3.5,.6,4.2].forEach(k=>{g.fillStyle="#e9f2cc";g.fillRect(x+k,y-4-i*4,1.1,1.1)});[[-3,-1],[3,-1],[0,-4],[0,1]].forEach(([i,j])=>orb3(g,x+i,y-39+j,2.6,"#e65c7a"));orb3(g,x,y-39,1.6,"#ffd046")},
 palm(g,x,y){for(let i=0;i<8;i++){const w=7-i*.4;g.fillStyle=mix("#9a7048",-.3);g.fillRect(x-w/2+i*.15,y-3-i*3.2,w,3.6);g.fillStyle=mix("#9a7048",i%2?.12:0);g.fillRect(x-w/2+i*.15,y-3-i*3.2,w*.62,2.8)}[[-13,-10],[13,-10],[0,-14],[-22,0],[22,0],[-15,9],[15,9],[0,12]].forEach(([i,j],n)=>frond(g,x+1,y-26,i,j,n<3?6:7,n%2?"#3f9a5c":"#338a50"));[[-2,-25],[3,-24.5]].forEach(([i,j])=>orb3(g,x+i,y+j,2.8,"#7a4e2d"))}};
function plant(g,b){box(g,b.x,b.y,b.w,b.d,0,13,"#c97a4a","#a8522c","#7e3b1f");box(g,b.x-.03,b.y-.03,b.w+.06,b.d+.06,12,4,"#d08a5a","#b85f35","#8c4524");quad(g,b.x+.05,b.y+.05,b.w-.1,b.d-.1,16.2,"#2a180f");const[x,y]=iso(b.x+b.w/2,b.y+b.d/2,16),k=POTS[land().pot];if(k)return k(g,x,y);[[-8,-27],[9,-26],[0,-33],[-16,-17],[16,-16],[-12,-6],[13,-5],[1,-13]].forEach(([i,j],n)=>frond(g,x,y,i,j,7,["#2f7d4a","#3f9a5c","#379052"][n%3]))}
const COUCH={top:58,x:11.95,y:5.4,w:3.1,d:.85,h:34,draw:couch},COFFEE={x:12.6,y:7.3,w:1.7,d:.7,h:34,draw:coffee},FOOS={x:5.4,y:10.2,w:1.8,d:.9,h:62,draw:(g,b)=>CORNERS[extras()[1]][0](g,b),live:(g,b,n)=>CORNERS[extras()[1]][1](g,b,n)},SIDE={x:.12,y:4.35,w:.6,d:1.95,h:64,draw:(g,b)=>SIDES[extras()[2]](g,b)},BIG={x:-60,y:0,w:1,d:1,h:60,top:76,draw:(g,b)=>FEATURES[extras()[0]][0](g,b),live:(g,b,n)=>FEATURES[extras()[0]][1]?.(g,b,n)};
const PLANTS=[[15.3,4.4],[7.85,.35],[.25,11.3],[15.35,8.6]].map(([x,y])=>({x,y,w:.45,d:.45,h:58,draw:plant}));
COUNTER.top=66;COUNTER.draw=g=>{counter(g);footRail(g);barTop(g)};JUKE.draw=g=>juke(g);JUKE.live=(g,b,n)=>jukeLive(g,b,n);HOOP.draw=g=>hoops(g);HOOP.top=130;CAB.draw=(g,b)=>cabinet(g,b);CAB.live=(g,b,n)=>cabinetLive(g,b,n);
const FIXED=[COUNTER,JUKE,CAB,HOOP,COUCH,COFFEE,FOOS,BIG,SIDE,...PLANTS],SOLID=[...FIXED];
const BEHIND={x:8.2,y:0,w:7.8,d:2.4},BLOCK=[...SOLID,BEHIND];
const blocked=(x,y)=>BAR?barShut(x,y):x<.45||y<.45||x>RW-.35||y>RD-.35||BLOCK.some(b=>x>b.x-.28&&x<b.x+b.w+.28&&y>b.y-.28&&y<b.y+b.d+.28);
/* ---------- people ---------- */
const SK={1:'#fbdcc0',2:'#f3c9a5',3:'#d9a06f',4:'#a86f45',5:'#8a5535',6:'#6b4129',7:'#7fc46a',8:'#6fa8e6',9:'#a987d8',10:'#fde9da',11:'#e8b88f',12:'#c4895a',13:'#966039',14:'#7a4a2d',15:'#5a3423'};
const HR={black:'#3a3550',brown:'#6e4226',auburn:'#ad5a2c',blond:'#e4b954',silver:'#9aa1b0',red:'#c8322f',blue:'#3f7fd0',white:'#e9ecf2',green:'#3f9a55',pink:'#e077a8',purple:'#7d52b8',orange:'#e8812c',dark:'#3d2a22',sandy:'#b98a55',ash:'#77706c',copper:'#c96a34'};
const EY={dark:'#2a2230',brown:'#5a3420',blue:'#2f62a8',green:'#2f7a4c',gray:'#5c6678',violet:'#6a3fa0',amber:'#b06a14',teal:'#1f8a8a',red:'#a8262c',pink:'#c8508a',hazel:'#7d6a34',honey:'#c4862a',ice:'#7fb6dc',navy:'#26346b'};
const PAL={red:'#c8322f',orange:'#e8812c',gold:'#f0bd3e',green:'#2f7d4a',teal:'#24808a',sky:'#6fb4e6',blue:'#335ea8',navy:'#24304f',purple:'#6b3f98',pink:'#e077a8',white:'#eceae2',gray:'#8a92a0',black:'#2a2c36',brown:'#6e4526',tan:'#c9a878',maroon:'#6d1f33',crimson:'#9e1b32',forest:'#1f4a33',olive:'#6e6f42',cream:'#ebe2cd',charcoal:'#4a4e58',royal:'#2347b0',copper:'#b8622e'};
// Every choice, in the order the locker shows it. The server holds the same
// lists (api/_lounge.js) and refuses anything else. A saved look stores each
// choice by its place in the list, so only ever add to the end.
const LOOKS={
 style:{bald:'Bald',buzz:'Buzz cut',short:'Short',spiky:'Spiky',curls:'Curls',afro:'Afro',long:'Long',bob:'Bob',pony:'Ponytail',bun:'Bun',mohawk:'Mohawk',locs:'Locs',fade:'High top fade',pomp:'Pompadour',part:'Side part',slick:'Slicked back',topknot:'Top knot',mullet:'Mullet',shag:'Shaggy',bowl:'Bowl cut',receding:'Receding',cornrows:'Cornrows',puffs:'Two puffs',pigtails:'Pigtails',braids:'Two braids',bangs:'Long with bangs',wavy:'Long waves',ringlets:'Long curls',crew:'Crew cut',temples:'Gray temples',waves:'Waves',twists:'Short twists',pixie:'Pixie',shoulder:'Shoulder length',lowbun:'Low bun',lowpony:'Low ponytail'},
 hair:{black:'Black',brown:'Brown',auburn:'Auburn',blond:'Blond',silver:'Silver',red:'Red',blue:'Blue',white:'White',green:'Green',pink:'Pink',purple:'Purple',orange:'Orange',dark:'Dark brown',sandy:'Sandy',ash:'Ash gray',copper:'Copper'},
 skin:{1:'Tone 1',2:'Tone 2',3:'Tone 3',4:'Tone 4',5:'Tone 5',6:'Tone 6',7:'Green',8:'Blue',9:'Purple',10:'Tone 7',11:'Tone 8',12:'Tone 9',13:'Tone 10',14:'Tone 11',15:'Tone 12'},
 eyec:{dark:'Dark',brown:'Brown',blue:'Blue',green:'Green',gray:'Gray',violet:'Violet',amber:'Amber',teal:'Teal',red:'Red',pink:'Pink',hazel:'Hazel',honey:'Honey',ice:'Ice blue',navy:'Navy'},
 beard:{none:'Clean shaven',stubble:'Stubble',mustache:'Mustache',goatee:'Goatee',beard:'Beard',big:'Big beard',trimmed:'Trimmed beard',salt:'Salt and pepper',handlebar:'Handlebar',strap:'Chin strap',burns:'Sideburns',soul:'Soul patch'},
 beardc:{auto:'Same as hair',black:'Black',brown:'Brown',auburn:'Auburn',blond:'Blond',silver:'Silver',red:'Red',blue:'Blue',white:'White',green:'Green',pink:'Pink',purple:'Purple',orange:'Orange',dark:'Dark brown',sandy:'Sandy',ash:'Ash gray',copper:'Copper'},
 hat:{none:'No hat',cap:'Team cap',backwards:'Backwards cap',beanie:'Beanie',headband:'Headband',visor:'Visor',bucket:'Bucket hat',cowboy:'Cowboy hat',hardhat:'Hard hat',tophat:'Top hat',helmet:'Football helmet',crown:'Crown',classic:'Classic cap',trucker:'Trucker cap',cuffed:'Cuffed beanie',striped:'Striped beanie',flat:'Flat cap',trapper:'Trapper hat',camo:'Camo cap',script:'Two-tone cap',rally:'Rally cap',dome:'Patterned beanie',durag:'Durag',fedora:'Fedora',batting:'Batting helmet',leather:'Leather helmet',foamball:'Football hat',foamhoop:'Basketball hat',straw:'Straw hat',earband:'Winter headband'},
 hatc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 eyew:{none:'No glasses',glasses:'Glasses',round:'Round glasses',shades:'Shades',aviators:'Aviators',wrap:'Speed shades',half:'Half rims',retro:'Tinted frames',clear:'Clear frames',goggles:'Sports goggles',shield:'Dark visor',square:'Square glasses'},
 paint:{none:'No paint',stripes:'Cheek stripes',halves:'Half and half',band:'Eye band',black:'Eye black',dots:'Cheek dots',full:'Full face',tiger:'Tiger stripes',whiskers:'Whiskers',bars:'War paint',freckles:'Freckles',rosy:'Rosy cheeks'},
 ears:{none:'Bare ears',hoops:'Gold hoops',phones:'Headphones',studs:'Studs',buds:'Earbuds',headset:'Coach headset'},
 neck:{none:'Nothing',chain:'Gold chain',scarf:'Team scarf',medal:'Medal',beads:'Game day beads',lanyard:'Press pass',bandana:'Bandana',whistle:'Whistle',net:'Cut-down net',towel:'Towel',bigchain:'Giant chain',tags:'Dog tags'},
 back:{none:'Nothing',pack:'Backpack',cape:'Team cape',wings:'Wings',sling:'Sling bag',flag:'Team flag',batbag:'Bat bag',ballbag:'Bag of balls'},
 kit:{plain:'Tee',stripe:'Stripe',number:'Number',sleeves:'Long sleeves',sash:'Sash',hoops:'Hoops',varsity:'Varsity jacket',tux:'Tuxedo',gold:'Gold jersey',tank:'Tank top',hoodie:'Hoodie',flannel:'Flannel',college:'College hoodie',crew:'Team crewneck',football:'Football jersey',basketball:'Basketball jersey',satin:'Vintage jacket',windbreaker:'Retro windbreaker',raglan:'Baseball tee',zip:'Quarter zip',polo:'Polo',denim:'Denim jacket',overshirt:'Open shirt',vest:'Puffer vest',bomber:'Bomber jacket',puffer:'Puffer jacket',blazer:'Coach blazer',henley:'Henley',ringer:'Practice tee',baseball:'Baseball jersey',hockey:'Hockey sweater',ref:'Referee shirt',shooting:'Shooting shirt',warmup:'Warm-up jacket',pads:'Practice pads',rugby:'Rugby shirt'},
 topc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 trimc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 legs:{jeans:'Jeans',slacks:'Slacks',track:'Track pants',shorts:'Shorts',gym:'Gym shorts',skirt:'Skirt',joggers:'Joggers',cargo:'Cargo pants',ripped:'Ripped jeans',cords:'Corduroys',camo:'Camo pants',wide:'Wide pants',sweatshorts:'Sweat shorts',board:'Striped shorts',football:'Football pants',knickers:'Baseball pants',tearaway:'Tearaway pants',leggings:'Leggings'},
 legc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 shoes:{sneakers:'Sneakers',hightops:'High tops',slides:'Slides',boots:'Work boots',western:'Cowboy boots',runners:'Running shoes',retro:'Retro sneakers',canvas:'Canvas sneakers',skate:'Skate shoes',cleats:'Cleats',slidesocks:'Slides and socks',chelsea:'Chelsea boots'},
 shoec:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 pet:{none:'No pet',brown:'Bulldog',gray:'Wolf',golden:'Lion',black:'Black bear',spotted:'Hound',husky:'Husky',ginger:'Tiger',midnight:'Panther',smoke:'Wildcat',siamese:'Cougar',snowbun:'Ram',hazelbun:'Mustang',fox:'Grizzly',arctic:'Elephant',raccoon:'Badger',panda:'Wolverine',piglet:'Razorback',spotpig:'Buffalo',duckling:'Cardinal',mallard:'Duck',penguin:'Eagle',icepenguin:'Owl',turtle:'Terrapin',tortoise:'Beaver',goat:'Longhorn',darkgoat:'Hawk',gator:'Gator',whitegator:'White tiger'},
 eyesh:{classic:'Classic',round:'Round',tall:'Tall',wide:'Wide',sleepy:'Sleepy',sharp:'Sharp',lashes:'Lashes',dots:'Dots',almond:'Almond',hooded:'Hooded',upturned:'Upturned',downturned:'Downturned',narrow:'Narrow',bright:'Bright',tired:'Tired',focused:'Locked in'},
 browsh:{classic:'Classic',straight:'Straight',arched:'Arched',angry:'Fierce',worried:'Worried',none:'No brows',bushy:'Bushy',thin:'Thin',slanted:'Slanted',notched:'Notched',joined:'Joined',raised:'One raised'},
 browc:{auto:'Same as hair',black:'Black',brown:'Brown',auburn:'Auburn',blond:'Blond',silver:'Silver',red:'Red',blue:'Blue',white:'White',green:'Green',pink:'Pink',purple:'Purple',orange:'Orange',dark:'Dark brown',sandy:'Sandy',ash:'Ash gray',copper:'Copper'},
 nosesh:{classic:'Classic',button:'Button',straight:'Long',wide:'Broad',pointed:'Pointed',none:'No nose',broken:'Bumped',flat:'Flat',upturned:'Upturned',strong:'Strong',long:'Slim',round:'Rounded'},
 mouthsh:{smirk:'Smirk',smile:'Smile',grin:'Grin',flat:'Straight',frown:'Frown',open:'Open',tongue:'Tongue out',lips:'Full lips',guard:'Mouthguard',gum:'Bubble gum',half:'Half smile',pout:'Pout',yell:'Yelling',teeth:'Gritted teeth',toothpick:'Toothpick',wide:'Big smile'},
 mouthc:{auto:'Natural',red:'Red',pink:'Pink',purple:'Purple',orange:'Orange',blue:'Blue',brown:'Brown',black:'Black'},
 eyewc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 paintc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 earsc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 neckc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 backc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 cardbg:{plain:'Plain',stripes:'Team stripes',stadium:'Stadium',court:'Hardwood',sunset:'Sunset',night:'Night sky',lockers:'Lockers',pennants:'Pennants'},
 cardc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan',maroon:'Maroon',crimson:'Crimson',forest:'Forest',olive:'Olive',cream:'Cream',charcoal:'Charcoal',royal:'Royal',copper:'Copper'},
 pose:{stand:'Standing',cheer:'Cheering',wave:'Waving',toast:'Toasting',five:'High five',groan:'Groaning'},
 headsh:{classic:'Classic',round:'Round',oval:'Oval',square:'Square',long:'Long',heart:'Heart',diamond:'Diamond',pear:'Full cheeks',chisel:'Strong jaw',slender:'Slender',broad:'Broad',vline:'Narrow chin',soft:'Soft',angular:'Angular',blocky:'Linebacker'},
 hold:{none:'Empty hands',football:'Football',basketball:'Basketball',finger:'Foam finger',poms:'Pom-poms',towel:'Rally towel',pennant:'Pennant',cup:'Stadium cup',helmet:'Helmet',glove:'Ball glove',megaphone:'Megaphone',clipboard:'Clipboard',trophy:'Trophy',popcorn:'Popcorn',sign:'Fan sign',cowbell:'Cowbell'}};
const LOUNGE_UNLOCKS={
  "hat:cap": { level: 1 }, "hat:beanie": { level: 2 }, "hat:headband": { level: 3 }, "hat:backwards": { level: 3 },
  "hat:visor": { level: 4 }, "hat:bucket": { level: 5 }, "hat:cowboy": { level: 8 }, "hat:hardhat": { level: 9 },
  "hat:helmet": { level: 12 }, "hat:tophat": { level: 20 }, "hat:crown": { level: 30 },
  "kit:sleeves": { level: 1 }, "kit:sash": { level: 2 }, "kit:hoodie": { level: 3 }, "kit:hoops": { level: 4 },
  "kit:flannel": { level: 6 }, "kit:varsity": { level: 7 }, "kit:tux": { level: 15 }, "kit:gold": { level: 30 },
  "eyew:shades": { level: 2 }, "eyew:aviators": { level: 6 }, "eyew:wrap": { level: 9 },
  "ears:phones": { level: 6 }, "neck:scarf": { level: 4 }, "neck:chain": { level: 10 }, "neck:medal": { level: 16 },
  "back:pack": { level: 5 }, "back:cape": { level: 19 }, "back:wings": { level: 25 },
  "shoes:hightops": { level: 2 }, "shoes:boots": { level: 4 }, "shoes:western": { level: 8 },
  "pet:brown": { level: 23 }, "pet:gray": { level: 37 }, "pet:golden": { level: 95 },
  "pet:black": { level: 21 }, "pet:spotted": { level: 52 }, "pet:husky": { level: 67 }, "pet:ginger": { level: 15 },
  "pet:midnight": { level: 28 }, "pet:smoke": { level: 46 }, "pet:siamese": { level: 74 }, "pet:snowbun": { level: 19 },
  "pet:hazelbun": { level: 49 }, "pet:fox": { level: 40 }, "pet:arctic": { level: 78 }, "pet:raccoon": { level: 55 },
  "pet:panda": { level: 86 }, "pet:piglet": { level: 31 }, "pet:spotpig": { level: 61 }, "pet:duckling": { level: 17 },
  "pet:mallard": { level: 34 }, "pet:penguin": { level: 64 }, "pet:icepenguin": { level: 90 }, "pet:turtle": { level: 25 },
  "pet:tortoise": { level: 58 }, "pet:goat": { level: 43 }, "pet:darkgoat": { level: 70 }, "pet:gator": { level: 82 },
  "pet:whitegator": { level: 100 },
  "hat:cuffed": { level: 2 }, "hat:trucker": { level: 3 }, "hat:striped": { level: 4 }, "hat:flat": { level: 6 }, "hat:trapper": { level: 10 },
  "kit:denim": { level: 3 }, "kit:vest": { level: 4 }, "kit:windbreaker": { level: 5 }, "kit:satin": { level: 8 },
  "shoes:retro": { level: 3 },
  "hat:script": { level: 2 }, "hat:rally": { level: 5 }, "hat:dome": { level: 5 }, "hat:camo": { level: 4 }, "hat:fedora": { level: 9 },
  "kit:bomber": { level: 6 }, "kit:puffer": { level: 5 }, "kit:blazer": { level: 9 }, "kit:ref": { level: 4 }, "kit:hockey": { level: 7 }, "kit:pads": { level: 12 },
  "neck:beads": { level: 2 }, "neck:whistle": { level: 5 }, "neck:lanyard": { level: 7 },
  "back:sling": { level: 3 }, "back:flag": { level: 8 }, "shoes:chelsea": { level: 3 },
  "hat:batting": { level: 6 }, "hat:leather": { level: 11 }, "hat:foamball": { level: 7 }, "hat:foamhoop": { level: 7 },
  "eyew:shield": { level: 10 }, "ears:headset": { level: 9 }, "neck:net": { level: 18 }, "neck:bigchain": { level: 14 },
  "back:batbag": { level: 6 }, "back:ballbag": { level: 7 },
  "hold:finger": { level: 1 }, "hold:poms": { level: 2 }, "hold:pennant": { level: 2 }, "hold:sign": { level: 3 }, "hold:glove": { level: 4 },
  "hold:megaphone": { level: 5 }, "hold:cowbell": { level: 6 }, "hold:clipboard": { level: 7 }, "hold:helmet": { level: 10 }, "hold:trophy": { level: 24 },
};
const NUMBERS_OFF=[69,88];
const LOOK_KEYS=Object.keys(LOOKS);
// The sliders: eleven steps each, stored as one character, five in the middle.
const SHAPE_KEYS=["tall","muscle","weight","shoulder","arms","legs","hsize","hwide","hlong","jaw","neck","ears","eyes","gap","eyey","brow","nose","mouth"];
const SHAPE0='5'.repeat(SHAPE_KEYS.length),SHAPE_RE=/^[0-9a]{18}$/;
// What a fan's card shows, one 1 or 0 each: description, team, picks, fan
// since, last visit, badges.
const SHOW_KEYS=['bio','team','picks','since','seen','badges'],SHOW0='111111',SHOW_RE=/^[01]{6}$/;
const BASE={style:'short',hair:'brown',skin:'2',eyec:'dark',beard:'none',beardc:'auto',hat:'none',hatc:'auto',eyew:'none',paint:'none',ears:'none',neck:'none',back:'none',kit:'plain',topc:'auto',trimc:'auto',legs:'jeans',legc:'auto',shoes:'sneakers',shoec:'auto',pet:'none',eyesh:'classic',browsh:'classic',browc:'auto',nosesh:'classic',mouthsh:'smirk',mouthc:'auto',eyewc:'auto',paintc:'auto',earsc:'auto',neckc:'auto',backc:'auto',cardbg:'plain',cardc:'auto',pose:'stand',headsh:'classic',hold:'none',num:12,shape:SHAPE0,show:SHOW0};
// A look saved before the character creator had six parts, with hats among the
// hair and one extra. It turns into the same outfit here and on the server.
const OLD_EXTRA={glasses:['eyew','glasses'],shades:['eyew','shades'],paint:['paint','stripes'],beard:['beard','beard'],scarf:['neck','scarf'],chain:['neck','chain'],headphones:['ears','phones'],cape:['back','cape']};
function fromOld(l){const {style,extra,...rest}=l,o={...BASE,...rest};if(LOOKS.style[style])o.style=style;else if(LOOKS.hat[style]){o.hat=style;o.style='short'}else return null;const x=OLD_EXTRA[extra];if(x)o[x[0]]=x[1];else if(extra!=='none')return null;return o}
// A face of its own for everyone who has not made one: eyes, brows, nose, mouth
// and the sliders around them, steady for the same name or id.
function faceFor(seedText){
  let h=11;for(const c of String(seedText||'fan'))h=(h*33+c.charCodeAt(0))>>>0;h=h%2147483646+1;
  const roll=()=>(h=h*16807%2147483647),pick=list=>list[Math.floor(roll()/2147483647*list.length)],shape=[...SHAPE0];
  [['eyes','34567'],['gap','4567'],['eyey','456'],['brow','4567'],['nose','34567'],['mouth','34678'],['jaw','34567'],['hwide','4567'],['hlong','456']].forEach(([k,v])=>{shape[SHAPE_KEYS.indexOf(k)]=pick([...v])});
  return{eyec:pick(['dark','dark','dark','brown','brown','brown','blue','green']),eyesh:pick(['classic','round','tall','wide','sleepy','sharp','lashes','dots']),browsh:pick(['classic','straight','arched','angry','worried']),nosesh:pick(Object.keys(LOOKS.nosesh).slice(0,5)),mouthsh:pick(['smirk','smile','grin','flat','open','lips']),shape:shape.join(''),headsh:pick(Object.keys(LOOKS.headsh).slice(0,9))}}
// A fan who has not picked a look yet gets a steady one from their id, made of
// open items only.
function looksFor(seedText){
  let h=7;for(const c of String(seedText||'fan'))h=(h*31+c.charCodeAt(0))>>>0;
  const pick=list=>{h=(h*16807+11)%2147483647;return list[h%list.length]};
  return {...BASE,style:pick(['short','spiky','curls','long','buzz','bun','pony','afro','bob','locs']),hair:pick(['black','brown','auburn','blond']),skin:pick(['1','2','3','4','5','6']),kit:pick(['plain','stripe','number']),legs:pick(['jeans','slacks','shorts']),num:1+h%68,...faceFor(seedText)};
}
function cleanLook(raw){
  const l=raw&&raw.shape===undefined&&raw.extra!==undefined?fromOld(raw):raw;
  // Looks saved before head shapes or things to hold existed have the plain one.
  if(l&&(l.headsh===undefined||l.hold===undefined))return cleanLook({...l,headsh:l.headsh??'classic',hold:l.hold??'none'});
  return l&&LOOK_KEYS.every(k=>LOOKS[k][l[k]]!=null)&&SHAPE_RE.test(l.shape)&&SHOW_RE.test(l.show)&&Number.isInteger(Number(l.num))&&l.num>=0&&l.num<=99&&!NUMBERS_OFF.includes(Number(l.num))?{...Object.fromEntries(LOOK_KEYS.map(k=>[k,String(l[k])])),num:Number(l.num),shape:l.shape,show:l.show}:null}
const mk=(name,team,o={})=>({name,team,look:looksFor(name),x:0,y:0,dir:0,path:[],seat:null,ph:(name.length*1.7)%9,...o});
const sully=mk('Sully',null,{x:11.2,y:1.35,dir:1,staff:1,look:{...BASE,style:'spiky',hair:'silver',beard:'mustache',legs:'slacks',legc:'black',shoec:'black',num:1}});
const dot=mk('Dot',null,{x:7.4,y:7.2,dir:0,staff:1,look:{...BASE,...faceFor('Dot'),mouthsh:'smile',style:'pony',hair:'auburn',skin:'3',legc:'black',num:2}});
const me=mk('You',null,{x:14.4,y:10.5,dir:1,me:1});
let regulars=[],people=[sully,dot];
const cols=p=>p.staff?p.cl||['#1c2417','#defa10']:p.cl||teamCols(p.team)||HOUSE;
let zone='';
const zoneOf=p=>p.staff?'':p.seat?p.seat.z:'';

/* ---------- the bartenders: one for every room, each a homer for the league ----------
   They are characters, part of the room like Dot and Blitz. What they say here
   is opinion and small talk; every fact and quiz question they give comes from
   the site's own program history (team_history_<sport>.json), never from here.
   name, look, house plate [name, picture], house drink [name, color], hello, why
   this league, what they think of the others. */
const KEEPS={
 '':['Sully',{style:'spiky',hair:'silver',beard:'mustache'},['Matchday melt','sandwich'],['House root beer','#7a3b1c'],
  ["Hey, there you are. Sit anywhere, I'm not the boss of you.","Every league drinks here. I just referee.","You look like somebody with an opinion."],
  ["I love all of it. Tuesday nights, noon kicks, gyms that smell like popcorn.","My league is whichever one is on. Try beating that.","You want a homer? Walk through that door. Every room has one."],
  ["They all come in saying their league is best. One of them has to be wrong, and it's usually the loud one.","I've poured for fans of every school there is. Losing sounds the same in all of them."]],
 'SEC':['Miss Loralee',{style:'bob',hair:'auburn',skin:'2',mouthsh:'grin'},['Pulled pork plate','bbq'],['Sweet tea','#b5651d'],
  ["Well hey, sugar. Wipe your feet, this is a church on Saturdays.","Come on in, honey. We're only talking football, so I hope you ate.","Bless your heart, you walked right in like you had a bye week."],
  ["Honey, it just means more. I'd explain it, but you'd need to be raised in it.","We lose to each other. That's the only fair fight we can find.","We hold weddings around the schedule, not the other way around. Ask any preacher.","Our spring game would sell out your homecoming."],
  ["The Big Ten? Sweet folks. Lovely parkas.","Some leagues have a big game. We have a Saturday."]],
 'BIG TEN':['Gus Halvorsen',{style:'buzz',hair:'blond',beard:'big',skin:'1'},['Beer cheese brat','hotdog'],['Cherry cola','#6b1426'],
  ["Close the door, you're letting the warm in.","Hey there. Snowing yet? Good. That's football weather.","Ope, didn't see you. Pull up a stool."],
  ["We play in sleeves optional weather and nobody opts for sleeves.","A punt is a football play. A good one is art. I will not be taking questions.","Give me third and one, a fullback and a frozen field. That's the whole religion.","We stretch from one ocean to the other now, and the breakfast is still at five."],
  ["The SEC talks. We shovel the driveway first, then we talk.","Speed's nice. Ever tried it in mud?"]],
 'BIG 12':['Cody Rae Tillman',{style:'pony',hair:'brown',hat:'cowboy',skin:'3'},['Brisket plate','bbq'],['Prickly pear lemonade','#d9487a'],
  ["Howdy! Buckle up, nobody leaves here before the fourth quarter.","Get in here. We're down seventeen, so we've got them right where we want them.","Howdy, partner. Hat stays on, that's the rule."],
  ["Anybody can beat anybody here, and by about ten at night, everybody has.","No lead is safe in this league. I've stopped reheating my dinner during the third.","You come for the football and stay for the basketball. In winter these gyms are a bear pit.","Other leagues have a favorite. We have a weather system."],
  ["The big two got the money. We got the good games.","They can keep their blue bloods. I'll take chaos and a side of beans."]],
 'ACC':['Beau Whitlock',{style:'short',hair:'silver',skin:'1',eyew:'glasses'},['Carolina barbecue plate','bbq'],['Cherry soda','#8f1230'],
  ["Good evening. I trust you've done the reading.","Welcome in. Mind the argument at table two, it started in a basketball game years ago.","Ah, company. Sit, sit. We were just discussing shot selection."],
  ["Basketball was a sport before us. We made it a personality.","You haven't seen a rivalry until both families live on the same road.","From the mountains to the beach, and a grudge in every county.","We do football too, and we do it with better tailgates and longer grudges."],
  ["The Big East plays rough. We play it properly and then we play it rough.","Other leagues have a conference tournament. We have a family reunion with elbows."]],
 'PAC-12':['Wren Castellano',{style:'long',hair:'black',skin:'3',hat:'beanie'},['Fish tacos','taco'],['Cold brew','#2d1a10'],
  ["Hey hey. You're up late. Good, so are we.","Welcome back to the after-dark league.","Oh nice, a night owl. Kickoff's basically tomorrow."],
  ["They wrote our obituary. We framed it and hung it in the bathroom.","A new Pac, same stupid hour. It's not a real Saturday until we've ruined somebody's sleep.","If it's past midnight back east and something impossible is happening, that's us.","We know what it's like to lose everything. Good luck scaring us with a third and long."],
  ["The leagues that took our friends? We send them a postcard. It has our kickoff time on it.","Easterners go to bed at halftime and then vote. Write that down."]],
 'BIG EAST':['Frankie Donato',{style:'short',hair:'black',skin:'2',beard:'stubble',neck:'chain'},['Chicken parm hero','sandwich'],['Egg cream','#8a5a34'],
  ["Ayy, look who it is. Sit down, you're blocking the game.","You hungry? You look hungry. Sit.","What, no hello? Kidding, kidding. Sit."],
  ["We play basketball the way my grandmother drives: fast, loud, and nobody's getting past.","No football to hide behind. You lose here in January, you live with it.","You want an open lane? Take the highway.","Smallest league with the biggest mouth, and I say that with love."],
  ["The ACC wears a sport coat to a knife fight.","The big football leagues use basketball to pass the time. For us it's the time."]],
 'AMERICAN':['Marcus Bell',{style:'buzz',hair:'black',skin:'5',beard:'goatee'},['Loaded nachos','fries'],['Peach tea','#d98a3c'],
  ["What's good? You came to the right room.","Welcome, welcome. Chip on the shoulder is complimentary.","Hey now. Somebody finally found the good bar."],
  ["We're where big jobs come shopping for coaches. You're welcome, everybody.","Put us on a neutral field and watch how fast the phone stops ringing.","Every one of our schools has been told no by somebody. Beautiful fuel.","Big city, big stage, small budget. We cook."],
  ["The power leagues won't schedule us. I wonder why. No I don't.","They keep taking our schools and we keep making more."]],
 'MOUNTAIN WEST':['Dakota Reyes',{style:'locs',hair:'brown',skin:'4',eyew:'shades'},['Green chile burger','burger'],['Horchata','#e8d8b8'],
  ["Hey! Drink some water first. Altitude's real.","Welcome up. Breathe slow, talk fast.","Oh good, another sea-level lung."],
  ["The air's thin and so's our patience.","Come play us in November. Bring a sweater, an oxygen tank and a lawyer.","Best sunsets in the sport, and we'll beat you before you finish the photo.","We raise them tough, and we raise them uphill."],
  ["Big leagues fly over us. They wave, we wave. Then the bracket comes out.","Try our travel schedule once. You'd ask for your mom."]],
 'SUN BELT':['Clementine Fontaine',{style:'curls',hair:'black',skin:'5',ears:'hoops'},['Crawfish boil','bowl'],['Satsuma soda','#f28a1c'],
  ["Hey, baby! Come in, it's loud and it's supposed to be.","Pull up, cher. We've got a Tuesday game and no plans tomorrow.","There's my favorite customer. Don't tell the others."],
  ["We take the payday game and then we take the game.","Weeknight football under the lights. If you know, you called in sick.","This is the league where a Thursday can ruin a giant's whole season.","Little towns, big bands, no manners between the whistles."],
  ["The big boys schedule us for a warm-up. We warm up fast.","They call us a cupcake? Check the frosting. It's hot sauce."]],
 'MAC':['Big Stan Kowalczyk',{style:'bald',beard:'mustache',skin:'1',hat:'cap'},['Pierogi plate','pie'],['Orange cream soda','#f2a24a'],
  ["It's midweek somewhere. Sit down.","Hey pal. Snow on the field, chili on the stove. Perfect.","You got work in the morning? Not anymore."],
  ["November. Tuesday. Nineteen degrees. Two hundred of the best fans alive. That's MACtion.","No plan survives the third quarter in this league.","We're a cradle of coaches. The baby's loud and it runs the option.","Everybody talks about parity. We live in it, rent-free."],
  ["The Big Ten's our neighbor. We borrow the ladder and sometimes we keep the win.","You sleep on Tuesdays. That's fine. We're awake."]],
 'CUSA':['Loretta Vance',{style:'bun',hair:'silver',skin:'2',eyew:'glasses'},['Chicken fried steak','steak'],['Loretta\'s cola','#5a2018'],
  ["Well, look what the bus dragged in.","Sit down, hon. New here? So's half the league.","Evening. Coffee's hot, opinions are hotter."],
  ["Nobody has moved more furniture than this league, and we still know where everything is.","We've got new neighbors every fall and we beat them all in the same kitchen.","Weeknights in October belong to us. I didn't ask, I just took them.","We've been counted out so often I framed the math."],
  ["Folks leave us for the big time, then call at Christmas.","The American took some of my best plates. I bought better ones."]],
 'A-10':['Professor Eddie Quill',{style:'curls',hair:'silver',skin:'4',eyew:'round',kit:'staff'},['Cheesesteak','sandwich'],['Birch beer','#c43a2a'],
  ["Ah, a student of the game. Sit.","Welcome to the finest gyms you've never been to.","You're just in time for office hours."],
  ["Give me a packed little gym over a half-empty arena every night of the week.","We don't have one great team. We have eight good ones who all hate Wednesdays.","Every March somebody asks, who are these guys? These guys are ours.","Guard play. I could end the lecture there."],
  ["The power leagues get seven bids for finishing ninth. I've graded kinder papers.","Big East refugees and proud originals. It's a good seminar."]],
 'AMERICA EAST':['Hollis Pike',{style:'short',hair:'auburn',skin:'1',beard:'beard',hat:'beanie'},['Clam chowder','bowl'],['Maple cream soda','#c98a4a'],
  ["Boots on the mat, please.","Come in, come in. There's chowder.","Evening. Roads all right?"],
  ["Our road trips have moose warnings. Toughens a point guard right up.","One bid, no excuses. You win it in March or you ski.","Small gyms, long winters, very good memories.","We don't recruit you. We tell you about the snow and see who stays."],
  ["Some leagues charter flights. Our bus has a name.","The big schools want no part of us in the first round. They'd say so if they were honest."]],
 'ASUN':['Coral Jimenez',{style:'pony',hair:'blond',skin:'3',hat:'visor'},['Cuban sandwich','sandwich'],['Orange juice fizz','#ffa42e'],
  ["Hiii! You're overdressed. It's always warm in here.","Come in, shoes optional, defense not.","Hey sunshine. Grab a stool by the breeze."],
  ["Run, gun, dunk, sunscreen. In that order.","We've been somebody's worst Thursday in March and we'd love to do it again.","You can guard us or you can enjoy the weather. Not both.","Nobody has more fun per possession."],
  ["Blue bloods burn easy. I've seen it.","The SEC's next door. We return their mail and their upsets."]],
 'BIG SKY':['Tuck Lindqvist',{style:'long',hair:'blond',beard:'big',skin:'2',hat:'cowboy'},['Bison burger','burger'],['Huckleberry soda','#5b3f98'],
  ["Howdy. Long drive? They're all long drives.","Shut the gate behind you.","Evening. Bear's out back, don't feed him."],
  ["Our away games need a map, a thermos and a will.","Playoff football in the snow, outdoors, at a campus. That's how it was meant to be.","You can hear a cowbell from two valleys over. That's a home crowd.","We don't have traffic. We have elk and an unbeaten attitude."],
  ["The Missouri Valley's good. I'd tell them, but it's a nine hour drive.","Big leagues have bowls named after snacks. We have a playoff."]],
 'BIG SOUTH':['Delphine Moore',{style:'afro',hair:'black',skin:'5',ears:'hoops'},['Shrimp and grits','bowl'],['Blackberry lemonade','#5a2352'],
  ["Hey, love. Come on in out the heat.","Look at you. Sit, I'll fix you something.","Evening, darling. We saved your stool."],
  ["Small schools, big hearts, full court press.","There isn't one gym in this league where you can hide.","We're one hot week from being America's favorite team. Any year now.","Everybody knows everybody here. That's why nobody calls a soft foul."],
  ["The ACC's right up the road, and they never want to come visit. Funny.","People say, Big what? Then we press them."]],
 'BIG WEST':['Kai Nakoa',{style:'long',hair:'black',skin:'4',neck:'medal'},['Loco moco','plate'],['Guava cooler','#ff7f8e'],
  ["Aloha, come sit. No rush, tip-off's late.","Hey, sandy feet are fine.","You made it. How was the ocean?"],
  ["Beach in the morning, defense at night. That's a lifestyle, not a scouting report.","Try staying focused on our road trips. Nobody ever has.","We play loose because the view's better.","Nobody packs a coat, everybody packs a jumper."],
  ["The West Coast Conference has the famous names. We've got the waves.","Those cold-weather leagues are just jealous of our parking lots."]],
 'CAA':['Captain Ro Whitaker',{style:'short',hair:'silver',beard:'beard',skin:'5',hat:'cap'},['Crab cake sandwich','sandwich'],['Ginger beer','#d9a441'],
  ["Welcome aboard. Mind the tide.","Ahoy. Sit starboard, the game's on.","You're late. The boat's already rocking."],
  ["Ports up and down the coast, and every one has a mean little gym.","We've sent a team or two on a very long March voyage. Ask me for a fact, I keep the log.","We don't fear the deep end. We dock there.","Salt in the air, elbows in the lane."],
  ["Big leagues sail in calm water. No scars on them.","The A-10? Good neighbors. Terrible parkers."]],
 'HORIZON':['Lena Brandt',{style:'mohawk',hair:'blue',skin:'1',ears:'hoops'},['Coney dog','hotdog'],['Blue raspberry fizz','#2f8fe0'],
  ["Hey. Jukebox works if you kick it.","Come in, the chrome's fresh.","Oh good, a live one."],
  ["Lunch pail, ladder, box out. That's our whole playbook and it's plenty.","Commuter schools, night classes, and we'll still beat you on the glass.","We've been the team nobody wanted to draw. It suits us.","City gyms, factory hours, no days off."],
  ["The Big Ten's got the skyline. We've got the engine room.","They call us mid-major. Mid what? Come say it at the free throw line."]],
 'IVY LEAGUE':['Theodora Finch',{style:'bob',hair:'brown',skin:'2',eyew:'round',neck:'scarf'},['Club sandwich','sandwich'],['Earl Grey','#a8662c'],
  ["Good evening. Do you have a reservation, or merely opinions?","Welcome. We were doing the crossword. In pen.","Ah. Do sit. Mind the first editions."],
  ["We invented half of this sport's rules and have been politely disappointed ever since.","Back-to-back weekend games and then a chemistry exam. Do try it.","No athletic scholarships. They're simply showing off.","A backdoor cut is a thesis statement."],
  ["The power conferences have better facilities. We have better footnotes.","Yes, we do say we're the Ancient Eight. No, we don't stop."]],
 'MAAC':['Mickey Doyle',{style:'short',hair:'red',skin:'1',beard:'stubble'},['Buffalo wings','wings'],['Lime rickey','#8fd16a'],
  ["How are ya? Sit, before somebody's cousin does.","Come in. Everybody here went to school with everybody.","There he is, there she is, whoever you are, sit."],
  ["Eleven o'clock mass, two o'clock tip. We're home for dinner and still arguing.","You can drive to nearly every gym in this league and get lost at each one.","We've had a March that made the whole country learn a new school's name. And we'd do it again.","Small gyms where the front row can untie your shoes."],
  ["The Big East is our rich uncle. Loud, too.","You've never been scared until you've been a high seed looking at our champion."]],
 'MEAC':['Otis Grant',{style:'buzz',hair:'silver',skin:'6',beard:'mustache'},['Half-smoke','hotdog'],['Mint iced tea','#b5722a'],
  ["Good to see you. The band's warming up, so talk loud.","Come on in, family.","Good evening! Homecoming's every night in this room."],
  ["Nobody leaves at halftime. Halftime's when it starts.","History walked through our gates before it was on anybody's television.","You haven't been to homecoming until you've been to ours. Bring good shoes.","Our alumni don't cheer. They testify."],
  ["The SWAC? That's my cousin. We love them, and we want to beat them by thirty.","The big leagues have marching bands. That's sweet."]],
 'MVC':['Earl Dobbins',{style:'bald',skin:'2',beard:'mustache',eyew:'glasses',hat:'cap'},['Pork tenderloin sandwich','sandwich'],['Sarsaparilla','#4a2413'],
  ["Evening. Corn's in, ball's up.","Take a seat, neighbor.","Hey there. You here for Arch Madness or just the pie?"],
  ["We guard. That's it. That's the speech.","First one to sixty wins and it might take a while. Beautiful.","Farm-strong and film-smart. We've been ruining brackets for generations.","You'll get one good look in the last eight minutes. Better like it."],
  ["The Big Ten's down the road. They don't return calls about a home-and-home.","We don't dislike flash. We just foul it."]],
 'NEC':['Tasha Grillo',{style:'bun',hair:'brown',skin:'3',ears:'hoops'},['Everything bagel sandwich','sandwich'],['Black cherry seltzer','#4b1530'],
  ["You walkin' in or you waitin' for an invite?","Hey. Train running? No? Classic.","Come in, come in. Watch the step, everybody trips."],
  ["Bus league, baby. Two hours, four tolls, one parking spot.","We've had to win our way in through the side door, and we've still knocked over furniture inside.","Nobody gives us a nickel, so we play like we want a refund.","Little gym, low ceiling, loud as a subway."],
  ["The Big East's across town with better lighting.","Go on, take us lightly. It's our favorite."]],
 'OVC':['Hattie Rose Crane',{style:'long',hair:'auburn',skin:'2',hat:'cowboy'},['Hot brown','plate'],['River lemonade','#f4d03f'],
  ["Hey y'all. It's just you? Hey you, then.","Come sit by the river, darlin'.","Well hey! Jukebox is yours after this song."],
  ["We send shooters down that river every spring, and somebody always gets baptized.","Little towns with a ball goal on every barn.","We've had players the big schools never returned a call to. They've got the league's phone number now.","Friday night fish, Saturday night hoops, Sunday you apologize."],
  ["The SEC's in the next county. They wave from the interstate.","Big programs hate a small gym. We've only got small gyms."]],
 'PATRIOT':['Colonel Amos Reed',{style:'buzz',hair:'silver',skin:'2',beard:'none',neck:'medal'},['Pot roast','steak'],['Spiced cider','#b5562a'],
  ["At ease. Take a stool.","Punctual. Good.","Welcome. Posture's free, the cider isn't."],
  ["Discipline travels. So do we, at oh six hundred.","No shortcuts, no excuses, no untucked shirts.","The kid guarding you has a physics lab in the morning and a commission after that.","We execute the same play eleven times until you agree with it."],
  ["The Ivy has the library. We have the library and a curfew.","Flashy leagues burn out. We rotate the watch."]],
 'SOCON':['Jeb Stallard',{style:'long',hair:'brown',beard:'big',skin:'1'},['Biscuits and gravy','bowl'],['Apple cider','#c9762b'],
  ["Come on up, the porch light's on.","Hey now. Mind the banjo.","Evening. Fog's in, so's the good stuff."],
  ["These hills are steep and so's the learning curve.","We've been doing this so long, half the other leagues are our kids. Look it up.","The triple option, a mountain crowd and a cold fog. Good luck, friend.","We've been a David so many times Goliath asks for our schedule."],
  ["The ACC and SEC both grew out of our yard. Never write, never call.","Big stadium's just more empty seats when it goes wrong."]],
 'SOUTHLAND':['Remy Thibodeaux',{style:'short',hair:'black',skin:'4',beard:'goatee',hat:'bucket'},['Gumbo','bowl'],['Cane cola','#4a1f12'],
  ["Hey, come see! Pot's on.","Sit down, podna, watch the gator. Joke. Mostly.","How's your mama? Good. Sit."],
  ["Hot gym, cold drink, somebody's uncle on the drums.","We play through humidity you could butter bread with.","Everybody down here can shoot. It's too hot to drive to the rim.","Small league, big pot. There's always room for one more upset."],
  ["Sun Belt left with some of our chairs. We're standing, we're fine, we're faster.","Texas and Louisiana in one league. The referees get a hazard pie."]],
 'SUMMIT':['Ingrid Soleng',{style:'bun',hair:'blond',skin:'1',neck:'scarf'},['Tater tot hotdish','plate'],['Hot chocolate','#6a3b22'],
  ["Oh, hi there! Coat hook's on the left.","Come in, come in, you'll catch your death.","You betcha we're open. We're always open."],
  ["Wind chill's forty below and the gym's full. Tell me who loves it more.","We shoot threes because it's too cold to touch anybody.","Nice people. Terrible to play in February.","You'll get a hug, a hotdish and a double-digit loss."],
  ["The Big Ten calls that cold? That's a nice fall day.","Folks forget we're up here. Then March comes, and oh, sorry about that."]],
 'SWAC':['Big Lou Batiste',{style:'curls',hair:'black',skin:'6',beard:'beard',eyew:'shades'},['Smoked turkey leg','bbq'],['Ginger ale','#d9b45a'],
  ["Heyyy! Get in here, the band's about to turn around!","What's happening, family? You hungry? You're hungry.","Welcome to the loudest room in the building. Say it louder!"],
  ["Fifth quarter, baby. The game ends and THEN we settle it.","The tailgate starts Thursday. The food hits before kickoff. The band hits after.","There are leagues with fans and there's us. We've got a congregation.","Pro halls of fame have a whole lot of us in them. We raised those men."],
  ["The MEAC's family. I'd still beat them by thirty.","Your halftime show was a dog catching a frisbee. Bless you for trying."]],
 'UAC':['Wyatt Sandoval',{style:'mohawk',hair:'brown',skin:'3',beard:'stubble',eyew:'aviators'},['Fry sauce burger','burger'],['Dirty soda','#a8693f'],
  ["Hey! We just unpacked. Sit on a crate.","New sign, same grudge. Come in.","You found us! Most maps haven't."],
  ["New name on the door, old dirt on the boots.","We're the young league. We hit like it, too.","Nobody's got a tradition of beating us yet. Let's keep that going.","Give us ten years and you'll pretend you were here tonight."],
  ["Old leagues have banners. We have wall space and a stud finder.","The Big Sky's a fine neighbor. We'd like the fence moved."]],
 'WCC':['Tom Kealoha',{style:'short',hair:'silver',skin:'4',eyew:'glasses',beard:'beard'},['Garlic crab fries','fries'],['Sparkling grape','#6d2a5e'],
  ["Welcome, welcome. You're just in time for the late tip.","Easy now. Set your bracket down and breathe.","Come in. Nobody here has slept since November."],
  ["Small Catholic gyms where the opponents do the praying.","People used to call us a one-team league. Then they played a road game here.","Passing, patience and a perfect back screen. I tear up a little.","We've played good basketball by the ocean since before it was fashionable."],
  ["The big leagues borrow our coaches and forget to say thank you.","Pride is a sin. So I'll just gesture at the banners."]]};
/* ---------- walking ---------- */
let G=.5,GW=RW/G,GD=RD/G;
// Chairs are in the way too, except the ones at either end of the walk.
let CHAIRS_IN=[],SQUEEZE=1;const chairR=s=>(s.on?.booth?.42:.36)*SQUEEZE,inChair=(x,y)=>!BAR&&CHAIRS_IN.some(s=>Math.hypot(s.x-x,s.y-y)<chairR(s)),shut=(x,y)=>blocked(x,y)||inChair(x,y);
const bump=(p,x,y)=>SEATS.some(s=>{if(s.sofa)return false;const d=Math.hypot(s.x-x,s.y-y);return d<.33&&d<Math.hypot(s.x-p.x,s.y-p.y)});
function clear(a,b){const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.12);for(let i=1;i<n;i++)if(shut(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true}
// Where the chairs stand close together, turn sideways before giving up on them.
function route(a,b){const far=(s,p)=>Math.hypot(s.x-p.x,s.y-p.y)>=chairR(s);let w=[];for(const k of[1,.78,.6,0]){SQUEEZE=k;CHAIRS_IN=k?SEATS.filter(s=>!s.sofa&&far(s,a)&&far(s,b)):[];w=way(a,b);if(w.length)break}SQUEEZE=1;CHAIRS_IN=[];return w}
function way(a,b){
 if(clear(a,b))return[b];
 const id=(i,j)=>j*GW+i,ctr=(i,j)=>({x:(i+.5)*G,y:(j+.5)*G}),cl=(v,m)=>Math.max(0,Math.min(m-1,v|0));
 const near=q=>{let best=null,bd=1e9;for(let j=0;j<GD;j++)for(let i=0;i<GW;i++){const c=ctr(i,j),d=Math.hypot(c.x-q.x,c.y-q.y);if(d<bd&&!shut(c.x,c.y)&&(d>2||clear(q,c))){bd=d;best=[i,j]}}return best};
 const s=near(a),e=near(b);if(!s||!e)return[];
 const dist={[id(...s)]:0},prev={},open=[[0,...s]],done={};
 while(open.length){let k=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[k][0])k=i;const[,i,j]=open.splice(k,1)[0],me0=id(i,j);if(done[me0])continue;done[me0]=1;if(i===e[0]&&j===e[1])break;
  for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++){if(!dx&&!dy)continue;const u=i+dx,v=j+dy;if(u<0||v<0||u>=GW||v>=GD||done[id(u,v)])continue;const c=ctr(u,v);if(shut(c.x,c.y)||!clear(ctr(i,j),c))continue;const nd=dist[me0]+Math.hypot(dx,dy),q=id(u,v);if(!(q in dist)||nd<dist[q]){dist[q]=nd;prev[q]=[i,j];open.push([nd+Math.hypot(u-e[0],v-e[1]),u,v])}}}
 let c=e,pts=[b,ctr(...e)];while(prev[id(...c)]){c=prev[id(...c)];pts.push(ctr(...c))}pts.reverse();
 const out=[];let at=a,i=0;while(i<pts.length){let k=i;for(let n=pts.length-1;n>i;n--)if(clear(at,pts[n])){k=n;break}out.push(pts[k]);at=pts[k];i=k+1}return out}
// Getting on or off a seat: walk round the chair to its front, then lower
// yourself, and the other way about. HOP is how long that takes.
const HOP=620,hopping=(p,now=performance.now())=>!calm&&p.hop&&now-p.hop.t<HOP;
const seatLift=s=>s.lift||(s.bar?15:s.sofa?6:7),kindOf=s=>s.bar?3:s.sofa?2:1;
function easeTo(p,s,down){p.hop={t:performance.now(),s,down}}
// Where someone is on that way right now, and whether they are sitting yet.
function hopNow(p,now){if(!p.hop)return null;let q=(now-p.hop.t)/HOP;if(calm||q>=1){p.hop=null;return null}q=Math.max(0,q);const{s,down}=p.hop,k=down?q:1-q,w=Math.min(1,k/.6),v=1-w,on=k>.6;
 return{x:v*v*s.ax+2*v*w*s.cx+w*w*s.x,y:v*v*s.ay+2*v*w*s.cy+w*w*s.y,sit:on,up:on?(1-(k-.6)/.4)*9:0,step:on?0:21+(w*STEPS*.7|0)%STEPS,s}}
function stand(p){if(p.seat){easeTo(p,p.seat,false);if(p===me)clearSeat();p.seat.by=null;p.x=p.seat.ax;p.y=p.seat.ay;p.seat=null;if(p===me)setZone()}}
function walk(p,x,y,then){stand(p);p.path=route(p,{x,y});p.then=then||null;kick()}
function sitAt(p,s){if(s.by===p)return;walk(p,s.ax,s.ay,()=>{if(s.by)return;easeTo(p,s,true);s.by=p;p.seat=s;p.x=s.x;p.y=s.y;p.dir=s.dir;if(p===me){setZone();tookSeat(s)}})}
function face(p,dx,dy){p.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?0:2):(dy>0?1:3)}
const keys={};
function move(dt){
 let kx=0,ky=0;if(keys.ArrowUp){kx--;ky--}if(keys.ArrowDown){kx++;ky++}if(keys.ArrowLeft){kx--;ky++}if(keys.ArrowRight){kx++;ky--}
 me.keyed=false;me.run=!!keys.Shift&&!!(kx||ky);
 if(kx||ky)stand(me);if((kx||ky)&&!hopping(me)){me.path=[];me.then=null;const m=Math.hypot(kx,ky),v=keys.Shift?3.1:2.1,nx=me.x+kx/m*v*dt,ny=me.y+ky/m*v*dt;face(me,kx,ky||kx);if(!blocked(nx,me.y)&&!bump(me,nx,me.y))me.x=nx;if(!blocked(me.x,ny)&&!bump(me,me.x,ny))me.y=ny;me.keyed=true}
 (pup?[...people,cook,dog,pup]:[...people,cook,dog]).forEach(p=>{if(!p.path.length||hopping(p))return;if(p===me)me.run=farOff(me);let left=(p===me?me.run?3.1:2.1:1.7)*dt;while(left>0&&p.path.length){const q=p.path[0],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>.02)face(p,dx,dy);if(d<=left){p.x=q.x;p.y=q.y;p.path.shift();left-=d}else{p.x+=dx/d*left;p.y+=dy/d*left;left=0}}
  if(!p.path.length&&p.then){const f=p.then;p.then=null;f()}})}
// You walk, and break into a run only when the way there is long, easing back to
// a walk for the last few steps.
function farOff(p){let n=0,x=p.x,y=p.y;for(const q of p.path){n+=Math.hypot(q.x-x,q.y-y);x=q.x;y=q.y}if(p.way!==p.path){p.way=p.path;p.far=n>8}return p.far&&n>1.6}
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
// The room's own light, unless the jukebox set another mood.
const tint=()=>mood==="Game night"?LIGHT[inside().light][2]:MOODS[mood];
function pool(g,x,y,r,a,rgb){if(rgb){const q=iso(x,y);return glow(g,q[0],q[1],r,rgb,a,.5)}const[sx,sy]=iso(x,y);g.save();g.globalCompositeOperation="lighter";g.translate(sx,sy);g.scale(1,.5);const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${tint()},${a})`);q.addColorStop(1,`rgba(${tint()},0)`);g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()}
/* ---------- the still part of the room, drawn once ---------- */
function still(g){
 outside(g);
 // floor planks
 const L=land(),wood=[L.floor,mix(L.floor,.05),mix(L.floor,-.06)+"99",mix(L.floor,.09)],pn=[L.panel,mix(L.panel,-.22),mix(L.panel,.1),mix(L.panel,-.1)];
 poly(g,[iso(0,0),iso(RW,0),iso(RW,RD),iso(0,RD)],mix(L.floor,-.05));
 for(let y=0;y<RD*2;y++){let x=-(y*1.7%3);let k=y;while(x<RW){const a=Math.max(0,x),b=Math.min(RW,x+3);if(b>a)poly(g,[iso(a,y/2+.02),iso(b-.03,y/2+.02),iso(b-.03,y/2+.48),iso(a,y/2+.48)],wood[(k*7+(x|0)+9)%4]);x+=3;k++}}
 if(L.tile)for(let x=0;x<RW;x++)for(let y=0;y<RD;y++)poly(g,[iso(x,y),iso(x+1,y),iso(x+1,y+1),iso(x,y+1)],mix(L.tile[(x+y)%2],-.42));
 // floor edge
 poly(g,[iso(0,RD),iso(RW,RD),iso(RW,RD,-14),iso(0,RD,-14)],"#21140d");poly(g,[iso(RW,RD),iso(RW,0),iso(RW,0,-14),iso(RW,RD,-14)],"#190f0a");
 // shade where the floor meets the walls
 [.9,.5,.25].forEach(k=>{poly(g,[iso(0,0),iso(RW,0),iso(RW,k),iso(0,k)],"#0003");poly(g,[iso(0,0),iso(k,0),iso(k,RD),iso(0,RD)],"#0003")});
 // painted key by the hoop, round rug by the couch
 const onFloor=(x,y,fn)=>{const[a,b]=iso(x,y);g.save();g.transform(1,.5,-1,.5,a,b);fn();g.restore()};
 if(HOOP.x>0)onFloor(2.1,9.5,()=>{g.fillStyle=ROOM.key+"99";g.fillRect(0,0,84,48);g.strokeStyle="#ffffffaa";g.lineWidth=2;g.strokeRect(0,0,84,48);g.beginPath();g.arc(84,24,20,-Math.PI/2,Math.PI/2);g.stroke()});
 // the rug ends where the sofa and its table do, so nothing else stands on it
 onFloor(COUCH.x+(COUCH.w>1?1.55:2.1),COUCH.y+(COUCH.w>1?2.1:1.55),()=>{const k=inside().rug;if(COUCH.w<1)g.rotate(Math.PI/2);g.scale(.66,64/{round:148,braid:108,serape:92,hide:84,plaid:96,dance:109}[k]);RUGS[k](g)});
 // rug at the door
 poly(g,[iso(13.2,9.7),iso(15.6,9.7),iso(15.6,11.5),iso(13.2,11.5)],ROOM.mat[0]);poly(g,[iso(13.35,9.85),iso(15.45,9.85),iso(15.45,11.35),iso(13.35,11.35)],ROOM.mat[1]);
 {const[a,b]=iso(14.4,10.6);g.save();g.transform(1,.5,-1,.5,a,b);fit(g,ROOM.name||"MATCHDAY",0,6,66,17,ROOM.glow,"center");g.restore()}
 // walls
 poly(g,[iso(0,0,WALL),iso(RW,0,WALL),iso(RW,0),iso(0,0)],ROOM.wall[0]);poly(g,[iso(0,RD,WALL),iso(0,0,WALL),iso(0,0),iso(0,RD)],ROOM.wall[1]);
 finish(g,inside().wall);
 poly(g,[iso(0,0,34),iso(RW,0,34),iso(RW,0),iso(0,0)],pn[0]);poly(g,[iso(0,RD,34),iso(0,0,34),iso(0,0),iso(0,RD)],pn[1]);
 for(let i=0;i<RW;i++)poly(g,[iso(i+.12,0,29),iso(i+.88,0,29),iso(i+.88,0,6),iso(i+.12,0,6)],pn[2]);
 for(let i=0;i<RD;i++)poly(g,[iso(0,i+.88,29),iso(0,i+.12,29),iso(0,i+.12,6),iso(0,i+.88,6)],pn[3]);
 poly(g,[iso(0,0,WALL+6),iso(RW,0,WALL+6),iso(RW,0,WALL),iso(0,0,WALL)],"#5d3c25");poly(g,[iso(0,RD,WALL+6),iso(0,0,WALL+6),iso(0,0,WALL),iso(0,RD,WALL)],"#472c18");
 if(ROOM.name)[[0,0,RW,0],[0,RD,0,0]].forEach(([a,b,c,d])=>poly(g,[iso(a,b,38),iso(c,d,38),iso(c,d,34),iso(a,b,34)],ROOM.glow));
 backBar(g);
 onRight(g,COUNTER.x,150,g=>{g.save();if(inside().wall!=="paint")rr(g,-3,-7,212,40,4,"#0c1118e6");const sign=(ROOM.name||"MATCHDAY")+" LOUNGE";g.shadowColor=ROOM.glow;g.shadowBlur=16;fit(g,sign,103,24,204,31,ROOM.core,"center");fit(g,sign,103,24,204,31,ROOM.glow,"center");g.restore()});
 // leaders board
 decor(g);restroom(g);
 onLeft(g,4.15,150,g=>{g.scale(.8,.8);rr(g,0,0,112,92,3,"#5d3c25");rr(g,4,4,104,84,2,"#0c1118");txt(g,"PICK 'EM LEADERS",56,19,D(14),"#b4d62c","center");if(!LEADERS.length)txt(g,"Season starts here",56,54,S(10),"#94a0b0","center");LEADERS.slice(0,4).forEach((r,i)=>{const rec=profileRecord(r);g.font=M(10);const room=88-g.measureText(rec).width;let n=r.name;g.font=S(10);while(n.length>3&&g.measureText(n).width>room)n=n.slice(0,-1);txt(g,n,10,36+i*15,S(10),"#e7edf4");txt(g,rec,102,36+i*15,M(10),"#2bb366","right")})});
 // flags: they fill the wall between the hoop and the leaders board
 {const T=wallTeams(),cols=T.length>12?4:T.length>8?3:2,rows=Math.ceil(T.length/cols)||1,gap=3,fw=(146-gap*(cols-1))/cols,fh=Math.min(28,(80-gap*(rows-1))/rows);
  onLeft(g,9.2,157,g=>T.forEach((t,i)=>{const c=flagCols(t),r=i/cols|0,left=T.length-r*cols,x=(i%cols)*(fw+gap)+(left<cols?(cols-left)*(fw+gap)/2:0),y=r*(fh+gap);
   poly(g,[[x,y],[x+fw,y+fh*.08],[x+fw,y+fh*.92],[x,y+fh]],c[0]);g.globalAlpha=.4;g.strokeStyle=c[1];g.lineWidth=.7;g.stroke();g.globalAlpha=1;g.fillStyle=c[1];g.fillRect(x,y,2.5,fh);
   let n=school(t).toUpperCase();const z=Math.min(15,fh*.72),room=fw-8;g.font=D(Math.min(cols>2?11:9,z));if(cols>3||g.measureText(n).width>room)n=teamColors(t)?.abbr||n;fit(g,n,x+2.5+(fw-2.5)/2,y+fh/2+z*.36,room,z,c[1],"center")}))}
 // hoop board
 if(HOOP.x>0)onLeft(g,11.2,146,g=>{rr(g,0,0,62,56,3,"#e7edf4");g.strokeStyle="#c8322f";g.lineWidth=2.5;g.strokeRect(20,20,22,18);g.strokeRect(3,3,56,50)});
 // light from the screen and the sign
 pool(g,SCREEN_X+2.5,1.3,130,.3,"60,110,190");pool(g,SCREEN_X+5.7,1.3,130,.32,"230,110,20");{const[a,b]=iso(COUNTER.x+3.2,0,150);glow(g,a,b,170,ROOM.name?rgbOf(ROOM.glow).join(","):"190,220,20",.2,.7)}{const[a,b]=iso(0,2.7,150);glow(g,a,b,90,"255,200,120",.22)}
 pool(g,COUCH.x+1.5,COUCH.y+1.6,130,.3);if(extras()[1])pool(g,FOOS.x+.9,FOOS.y+.4,100,.24);
 // light on the floor
 TABLES.forEach(t=>pool(g,t.x+t.w/2,t.y+t.d/2,t.w*t.d>2?120:78,t.w*t.d>2?.34:.26));pool(g,COUNTER.x+3.1,3.6,170,.26);pool(g,SCREEN_X+4,1.2,150,.16);pool(g,2,10.4,90,.2);pool(g,14.4,10.6,80,.14);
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
function matchFor(home,away,at){
  const K=kept(),k=[home,away,at].join('|');if(K.match.has(k))return K.match.get(k);const all=g_(()=>DATA.matches)||[],kick=K.kick||(K.kick=all.map(kickMs));
  const m=all.find((m,i)=>Math.abs(kick[i]-at)<18*3600e3&&bbNameMatches(m.home?.name,home)&&bbNameMatches(m.away?.name,away));K.match.set(k,m);return m}
function liveFor(home,away,at){
  const m=matchFor(home,away,at);
  return m?liveScore(m):null;
}
// The next big game of the sport the site is on. A game in progress stays up;
// a graded result shows for two days when nothing is close.
function bigGame(now=Date.now()){
  const sport=currentSportKey()==='ncaam'?'ncaam':'ncaaf',rank=ranksOf(sport),r=n=>rank.get(n)||200;
  const at=x=>Date.parse(x.kickoff||x.starts_at);
  const picks=(g_(()=>MATCHDAY_ENGINE_PICKS)||[]).filter(p=>p.sport===sport&&at(p)>now-4*3600e3&&at(p)<now+8*86400e3&&p.model_pct!=null)
    .map(p=>HALL?{...p,k:inHall({home:p.home,away:p.away,at:at(p)})}:p).filter(p=>!HALL||p.k);
  const week=g_(()=>MATCHDAY_ENGINE_GAME_OF_THE_WEEK),gw=week?.available?week.game:null;
  const best=l=>l.slice().sort((a,b)=>(b.k||0)-(a.k||0)||r(a.home)+r(a.away)-r(b.home)-r(b.away)||at(a)-at(b))[0];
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
  const live=(g_(()=>DATA.matches)||[]).map(m=>({m,L:liveScore(m)})).filter(x=>x.L&&!x.L.final).map(x=>({...x,k:inHall({home:x.m.home.name,away:x.m.away.name},x.m)})).filter(x=>x.k)
    .map(x=>({...x,w:place(x.m.home.name)+place(x.m.away.name)})).sort((a,b)=>b.k-a.k||a.w-b.w||kickMs(a.m)-kickMs(b.m))[0];
  // Fixture names carry no nickname, so "Michigan State" is not cut to "Michigan".
  if(live)[live.m.home.name,live.m.away.name].forEach(n=>_school.set(n,n));
  if(live)return {sport,state:'LIVE',home:live.m.home.name,away:live.m.away.name,at:kickMs(live.m),hs:Number(live.L.home),as:Number(live.L.away),clock:live.L.label};
  const next=soon.find(p=>p===named)||best(soon)||named||best(picks);
  const graded=(g_(()=>MATCHDAY_ENGINE_SCORECARD)?.sports?.[sport]?.recent||[]).filter(x=>x.score&&/ at | vs\.? /.test(x.event_name||'')).map(x=>{
    const[away,home]=x.event_name.split(/ at | vs\.? /),[hs,as]=String(x.score).split(/[–-]/).map(Number);
    return {home,away,hs,as,at:at(x),pick:x.selection,pct:x.probability_pct,market:x.market_probability_pct,hit:x.result==='win'}}).filter(x=>inHall(x));
  const fresh=graded.filter(x=>x.at>now-48*3600e3).sort((a,b)=>r(a.home)+r(a.away)-r(b.home)-r(b.away))[0];
  if(next&&(!fresh||at(next)<now+12*3600e3))return asGame(next);
  // A room whose games carry no pick still shows its next one.
  if(HALL&&!next){const m=(g_(()=>DATA.matches)||[]).filter(m=>kickMs(m)>now-3*3600e3&&kickMs(m)<now+8*86400e3&&!hasFinalScore(m)&&inHall({home:m.home?.name,away:m.away?.name},m)).sort((a,b)=>kickMs(a)-kickMs(b))[0];
    if(m){[m.home.name,m.away.name].forEach(n=>_school.set(n,n));return {sport,state:kickMs(m)<now?'IN PLAY':'NEXT UP',home:m.home.name,away:m.away.name,at:kickMs(m)}}}
  const done=fresh||(next?null:graded.sort((a,b)=>b.at-a.at)[0]);
  if(done)return {sport,state:'FINAL',...done};
  return next?asGame(next):null;
}
const gameWhen=x=>x.state==='LIVE'?String(x.clock||'Live'):x.state==='FINAL'?spotDay(new Date(x.at).toISOString()):x.state==='IN PLAY'?'Started '+spotWhen(new Date(x.at).toISOString()).replace(/^\w+,? /,''):spotWhen(new Date(x.at).toISOString());
function screen(g){
 onRight(g,SCREEN_X,146,g=>{g.scale(.84,.84);rr(g,-4,-4,226,112,4,"#05070a");rr(g,0,0,218,104,2,"#0c1118");
  if(!GAME){txt(g,"MATCHDAY",109,54,D(34),"#defa10","center");txt(g,"The next slate goes up here",109,76,S(11),"#94a0b0","center");return}
  const x=GAME,over=x.state==='FINAL',num=x.hs!=null,a=teamCols(x.away)||HOUSE,h=teamCols(x.home)||HOUSE;
  g.fillStyle=a[0];g.fillRect(0,18,109,56);g.fillStyle=h[0];g.fillRect(109,18,109,56);g.fillStyle="#0c1118";g.fillRect(108.2,18,1.6,56);
  txt(g,x.state,8,13,M(9),over?"#94a0b0":x.state==="LIVE"?"#ff4d5e":"#defa10");txt(g,gameWhen(x).toUpperCase(),210,13,M(9),"#e7edf4","right");
  fit(g,school(x.away).toUpperCase(),54,num?37:53,98,num?17:22,a[1],"center");fit(g,school(x.home).toUpperCase(),163,num?37:53,98,num?17:22,h[1],"center");
  if(num){txt(g,String(x.as),54,67,D(30),a[1],"center");txt(g,String(x.hs),163,67,D(30),h[1],"center")}
  if(!x.pick){txt(g,x.state==="NEXT UP"?"COMING UP":"IN PLAY NOW",8,93,D(15),"#e7edf4");return}
  fit(g,over?(x.hit?"THE MODEL CALLED IT":"THE MODEL MISSED"):"MODEL: "+school(x.pick).toUpperCase(),8,93,150,15,over?(x.hit?"#2bb366":"#94a0b0"):"#e7edf4");txt(g,Math.round(x.pct)+"%",210,94,D(18),"#2bb366","right")})}

/* the small TV beside it: past results, one at a time */
const TV={x:6.42,z:134,w:68,h:62};
let PAST=[],PANE='game';
// Finals of the sport the site is on: the newest day first, ranked teams first.
function pastResults(){
  const day=x=>new Date(x.at).toDateString(),poll=n=>g_(()=>gamePollRank(n))?1:0;
  const all=(g_(()=>DATA.matches)||[]).map(m=>{const L=liveScore(m);
    return L?.final?{m,at:kickMs(m),hs:Number(L.home),as:Number(L.away)}:hasFinalScore(m)?{m,at:kickMs(m),hs:Number(m.score.home),as:Number(m.score.away)}:null}).filter(x=>x&&inHall({home:x.m.home.name,away:x.m.away.name},x.m)).sort((a,b)=>b.at-a.at).slice(0,60);
  return all.map(x=>({...x,home:x.m.home.name,away:x.m.away.name,w:poll(x.m.home.name)+poll(x.m.away.name)}))
    .sort((a,b)=>day(a)===day(b)?b.w-a.w||b.at-a.at:b.at-a.at).slice(0,8).map(({m,w,...x})=>x);
}
// A school without a short form gets its initials, so a name never runs into the score.
const tvName=n=>n.length<9?n.toUpperCase():n.split(/[\s-]+/).filter(w=>!/^(of|the|and|at)$/i.test(w)).map(w=>w[0]).join('').toUpperCase().slice(0,5);
function smallTv(g,now){
 onRight(g,TV.x,TV.z,g=>{rr(g,-3,-3,TV.w+6,TV.h+6,3,"#05070a");rr(g,0,0,TV.w,TV.h,2,"#0c1118");
  const x=PAST[calm?0:Math.floor(now/5000)%(PAST.length||1)];txt(g,x?"FINAL":"RESULTS",5,11,M(8),"#94a0b0");if(!x)return;
  [[x.away,x.as],[x.home,x.hs]].forEach(([n,s],i)=>{const y=16+i*22,c=teamCols(n)||HOUSE;g.fillStyle=c[0];g.fillRect(0,y,TV.w,21);
   fit(g,teamColors(n)?.abbr||tvName(n),5,y+15.5,30,14,c[1]);txt(g,String(s),TV.w-5,y+16,D(17),c[1],"right")})})}
/* ---------- things with depth ---------- */
const stool=(g,s)=>{const[x,y]=iso(s.x,s.y),h=s.bar?22:14;g.fillStyle="#0005";g.beginPath();g.ellipse(x,y+1,11,5.5,0,0,7);g.fill();g.fillStyle="#15100d";g.fillRect(x-2,y-h,4,h);g.fillStyle=mix(ROOM.seat,-.35);g.beginPath();g.ellipse(x,y-h+2,11,5.5,0,0,7);g.fill();g.fillStyle=hover===s&&!s.by?"#defa10":ROOM.seat;g.beginPath();g.ellipse(x,y-h,11,5.5,0,0,7);g.fill()};
// A piece of wall: side 0 runs along the screens, side 1 along the flags.
const wall_=(g,k,a,b,z,h,c)=>poly(g,k?[iso(0,b,z+h),iso(0,a,z+h),iso(0,a,z),iso(0,b,z)]:[iso(a,0,z+h),iso(b,0,z+h),iso(b,0,z),iso(a,0,z)],k?mix(c,-.2):c);
function finish(g,kind){
  if(kind==="paint")return;
  const both=f=>[RW,RD].forEach((n,k)=>f((a,b,z,h,c)=>wall_(g,k,a,b,z,h,c),n,k));
  both((w,n)=>{
    if(kind==="pine"){w(0,n,34,126,"#6e4526");for(let i=0;i<n*2;i++){w(i/2,i/2+.5,34,126,["#70472a","#7a4e2d","#69421f"][i*7%3]);w(i/2,i/2+.04,34,126,"#3f2614");for(let j=0;j<2;j++)w(i/2+.18,i/2+.3,48+(i*37+j*61)%104,3.4,"#4a2c16")}}
    if(kind==="logs")for(let j=0;j<9;j++){const z=34+j*14,c=["#6b4427","#74492a","#63401f"][j%3];w(0,n,z,14,c);w(0,n,z+9,3,mix(c,.14));w(0,n,z,2.6,"#2c1a0e");for(let i=0;i<4;i++)w((i*4.3+j*1.7)%(n-1),(i*4.3+j*1.7)%(n-1)+.8,z+5,1,mix(c,-.22))}
    if(kind==="ship"){const c=mix(land().panel,-.3);w(0,n,34,126,c);for(let j=0;j<10;j++){w(0,n,34+j*12.6,1.5,mix(c,-.35));if(j%2)w(0,n,35.5+j*12.6,11,mix(c,.05))}}
    if(kind==="brick"){w(0,n,34,126,"#3a211c");for(let j=0;j<14;j++)for(let i=-1;i<n*1.45;i++){const a=Math.max(0,i*.7+(j%2)*.35),b=Math.min(n,i*.7+.64+(j%2)*.35);if(b>a)w(a,b,35+j*9,7.8,["#6e3528","#7a3c2d","#643024","#74402f"][(i*5+j*3+20)%4])}}
    if(kind==="tin"){w(0,n,34,126,"#5b6670");for(let i=0;i<n*4;i++)w(i/4,i/4+.12,34,126,i%8===5?"#7a5a48":"#6b7782");[76,118].forEach(z=>w(0,n,z,1.6,"#3f4850"));for(let i=0;i<n;i++)w(i+.4,i+.47,78,2,"#2f363d")}
    if(kind==="adobe"){w(0,n,34,126,"#9c623e");for(let i=0;i<n*2;i++)w((i*2.3)%(n-.9),(i*2.3)%(n-.9)+.9,44+(i*29)%90,8,i%2?"#a3683f":"#955c3a");for(let i=0;i<n*2;i++){w(i/2,i/2+.5,34,10,i%2?"#1f6f78":"#d9c9a0");w(i/2+.16,i/2+.34,37,4,i%2?"#e6b84a":"#c8523c")}for(let i=0;i<n;i+=1.6)w(i+.5,i+.82,146,8,"#4a2c16")}
    if(kind==="tile"){w(0,n,34,126,mix(ROOM.key,-.62));for(let j=0;j<5;j++)for(let i=-1;i<n*2;i++){const a=Math.max(0,i*.5+(j%2)*.25),b=Math.min(n,i*.5+.46+(j%2)*.25);if(b>a)w(a,b,34.6+j*7,6.2,(i+j)%5?"#b8b6ac":"#c8c6bc")}w(0,n,69,2.4,"#2c3038");w(0,n,148,12,"#7a808e");for(let i=0;i<n*2;i++)w(i/2+.1,i/2+.4,150.5,7,"#949aa6")}
    if(kind==="bamboo"){for(let i=0;i<n*4;i++){const c=["#a8894a","#b89855","#9a7c42"][i%3];w(i/4,i/4+.25,34,126,mix(c,-.3));w(i/4+.05,i/4+.1,34,126,mix(c,-.1));[58,88,120].forEach(z=>w(i/4,i/4+.25,z+(i*7)%13,1.6,"#5c4722"))}for(let i=0;i<n*5;i++)w(i/5,i/5+.17,146+(i*5)%6,14,i%2?"#c9a85c":"#b0904a")}
    if(kind==="stone"){w(0,n,34,126,"#3c3f45");for(let j=0;j<9;j++){let a=(j%2)*-.3,i=0;while(a<n){const q=.7+((i*5+j*3)%4)*.22,b=Math.min(n,a+q-.06);if(b>Math.max(0,a))w(Math.max(0,a),b,35+j*14,12.4,["#6b6d70","#5e6168","#77756f","#666058"][(i*3+j*5)%4]);a+=q;i++}}}
    if(kind==="panel"){const c="#4a2816";w(0,n,34,126,c);for(let i=0;i<n;i++)[[44,42],[94,56]].forEach(([z,h])=>{w(i+.1,i+.9,z,h,mix(c,-.3));w(i+.16,i+.84,z+2.5,h-5,mix(c,.1))})}});
  // Shade up the wall, so the finish sits behind the screens and flags.
  poly(g,[iso(0,0,WALL),iso(RW,0,WALL),iso(RW,0),iso(0,0)],"#0b101a5c");poly(g,[iso(0,RD,WALL),iso(0,0,WALL),iso(0,0),iso(0,RD)],"#0b101a5c")}
const RUGS={
 round(g){[74,68,63,44,40].forEach((r,i)=>{g.fillStyle=ROOM.rug[i];g.beginPath();g.arc(0,0,r,0,7);g.fill()})},
 braid(g){for(let i=0;i<9;i++){g.fillStyle=[ROOM.rug[0],"#c9b48c",ROOM.rug[2],"#8a5a34"][i%4];g.beginPath();g.ellipse(0,0,78-i*8,54-i*6,0,0,7);g.fill()}},
 serape(g){const C=[ROOM.rug[2],"#e6b84a","#c8523c","#efe6d2","#1f6f78","#c8523c","#e6b84a"];for(let i=0;i<14;i++){g.fillStyle=C[i%7];g.fillRect(-70+i*10,-46,10.4,92)}g.fillStyle="#efe6d2";for(let i=0;i<12;i++){g.fillRect(-74,-45+i*7.8,4,2.4);g.fillRect(70,-45+i*7.8,4,2.4)}for(let i=-1;i<2;i++){g.fillStyle="#1d1512";g.beginPath();g.moveTo(i*40-13,0);g.lineTo(i*40,-20);g.lineTo(i*40+13,0);g.lineTo(i*40,20);g.fill()}},
 hide(g){g.fillStyle="#e2d6c2";g.beginPath();g.moveTo(-66,-42);g.quadraticCurveTo(-40,-26,0,-36);g.quadraticCurveTo(40,-26,66,-44);g.quadraticCurveTo(52,0,68,42);g.quadraticCurveTo(36,28,0,38);g.quadraticCurveTo(-36,28,-68,42);g.quadraticCurveTo(-52,0,-66,-42);g.fill();g.fillStyle="#6b3f24";[[-30,-14,17,11],[14,-18,20,10],[34,12,14,13],[-14,18,22,9],[-48,16,8,10],[50,-26,8,6]].forEach(([x,y,a,b])=>{g.beginPath();g.ellipse(x,y,a,b,.3,0,7);g.fill()})},
 plaid(g){const c=ROOM.rug[2];g.fillStyle=mix(c,-.35);g.fillRect(-72,-48,144,96);for(let i=0;i<6;i++){g.fillStyle="#0000004d";g.fillRect(-72+i*24,-48,12,96);if(i<4)g.fillRect(-72,-48+i*24,144,12);g.fillStyle=mix(ROOM.rug[1],-.1)+"aa";g.fillRect(-55+i*24,-48,2,96);if(i<4)g.fillRect(-72,-31+i*24,144,2)}},
 dance(g){for(let i=0;i<8;i++)for(let j=0;j<6;j++){g.fillStyle=(i+j)%2?mix(ROOM.glow,-.45):mix(ROOM.glow,-.78);g.fillRect(-72+i*18,-54+j*18,17,17)}g.strokeStyle="#c9ced6";g.lineWidth=2.4;g.strokeRect(-73,-55,145,109)}};
// Tables: the plain planks are the house's own; the rest change the top and legs.
const quad=(g,x,y,w,d,z,c)=>poly(g,[iso(x,y,z),iso(x+w,y,z),iso(x+w,y+d,z),iso(x,y+d,z)],c);
// Four legs out at the corners with a rail between them, so a table stands on
// the floor. The far pair goes first; the top then covers what it should.
function trestle(g,t,c,r=.15){
  const x0=t.x+.08,x1=t.x+t.w-.08-r,y0=t.y+.08,y1=t.y+t.d-.08-r;[[x0,y0],[x1,y0],[x0,y1]].forEach(([x,y])=>ob(g,x,y,r,r,0,23,c));
  ob(g,x0+r,y1+.03,x1-x0-r,.08,16,7,mix(c,-.12));ob(g,x1+.03,y0+r,.08,y1-y0-r,16,7,mix(c,-.12));ob(g,x1,y1,r,r,0,23,c)}
// A top with a thick edge that catches the light, so it reads against the floor.
function board(g,t,c,rows=4){
  box(g,t.x,t.y,t.w,t.d,22,5,c,mix(c,-.42),mix(c,-.58));const h=t.d/rows;
  for(let j=0;j<rows;j++){quad(g,t.x,t.y+j*h,t.w,h,27,mix(c,[.05,-.05,.1,-.02][j%4]));if(j)rod(g,[t.x+.03,t.y+j*h,27],[t.x+t.w-.03,t.y+j*h,27],1,mix(c,-.4))}
  rod(g,[t.x,t.y+t.d,27],[t.x+t.w,t.y+t.d,27],1.3,mix(c,.42));rod(g,[t.x+t.w,t.y,27],[t.x+t.w,t.y+t.d,27],1.3,mix(c,.3))}
// One long table with round ends.
function oval(t,z,k=0){const m=Math.min(t.w,t.d)/2,r=m-k,L=Math.abs(t.w-t.d)/2,X=t.x+t.w/2,Y=t.y+t.d/2,u=t.w>=t.d,o=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2,c=Math.cos(a),q=Math.sin(a);o.push(iso(X+c*r+(u?Math.sign(c)*L:0),Y+q*r+(u?0:Math.sign(q)*L),z))}return o}
const TOPS={
 drum(g,t){const f=oval(t,0),X=f.map(q=>q[0]),a=Math.min(...X),b=Math.max(...X),[c,y]=iso(t.x+t.w/2,t.y+t.d/2,0),w=(b-a)/2,l=g.createLinearGradient(a,0,b,0),k=ROOM.key,G="#e0b13a",ring=(z,h,q)=>{g.fillStyle=q;g.beginPath();g.ellipse(c,y-z,w+1.5,w/2+.8,0,0,Math.PI);g.lineTo(c-w-1.5,y-z-h);g.ellipse(c,y-z-h,w+1.5,w/2+.8,0,Math.PI,0,true);g.closePath();g.fill()};
  [[0,mix(k,-.2)],[.3,mix(k,.22)],[.62,k],[1,mix(k,-.45)]].forEach(q=>l.addColorStop(...q));g.fillStyle=l;g.beginPath();g.ellipse(c,y,w,w/2,0,0,Math.PI);g.lineTo(a,y-26);g.lineTo(b,y-26);g.closePath();g.fill();
  for(let i=1;i<8;i++){const u=i/8*Math.PI,x=c-Math.cos(u)*w,v=y+Math.sin(u)*w/2;limb(g,x,v-4,x,v-22,1.6,"#f0d489")}ring(0,4,mix(G,-.2));ring(21,5,G);g.fillStyle=mix(G,.2);g.beginPath();g.ellipse(c,y-27,w+1.5,w/2+.8,0,0,7);g.fill();g.fillStyle="#f6f1e2";g.beginPath();g.ellipse(c,y-27.4,w-2,w/2-1.2,0,0,7);g.fill()},
 cloth(g,t){trestle(g,t,"#5a3a24");box(g,t.x,t.y,t.w,t.d,19,8,"#f4efe4","#e2dccd","#bdb7a8");const n=Math.round(t.w/.2),m=Math.round(t.d/.18),u=t.w/n;for(let i=0;i<n;i++)for(let j=0;j<m;j++)if((i+j)%2)quad(g,t.x+i*u,t.y+j*t.d/m,u,t.d/m,27.2,mix(ROOM.key,.08)+"d9");for(let i=0;i<n;i+=2)poly(g,[iso(t.x+i*u,t.y+t.d,27),iso(t.x+i*u+u,t.y+t.d,27),iso(t.x+i*u+u,t.y+t.d,19),iso(t.x+i*u,t.y+t.d,19)],mix(ROOM.key,-.1)+"b0")},
 slab(g,t){trestle(g,t,"#3a2316",.2);board(g,t,"#7a4a2c",3);for(let i=0;i<9;i++){const x=t.x+.12+(i*.71)%(t.w-.3),y=t.y+.12+(i*.37)%(t.d-.25);rod(g,[x,y,27.4],[x+.12,y+.05*(i%3),27.4],1,"#3b2114")}},
 round(g,t){const d=mix(ROOM.key,-.35);(t.w>1.8?[[.62,t.d/2],[t.w-.62,t.d/2]]:t.d>1.8?[[t.w/2,.62],[t.w/2,t.d-.62]]:[[t.w/2,t.d/2]]).forEach(([i,j])=>{const[a,b]=iso(t.x+i,t.y+j,0);g.fillStyle="#2a2e37";g.beginPath();g.ellipse(a,b,14,7,0,0,7);g.fill();g.fillStyle="#454b57";g.beginPath();g.ellipse(a,b-2,11,5.4,0,0,7);g.fill();g.fillStyle="#2a2e37";g.fillRect(a-3,b-24,6,22);g.fillStyle="#6b7480";g.fillRect(a-3,b-24,2,22)});
  for(let z=21;z<27;z++)poly(g,oval(t,z),z<23?mix(d,-.35):d);poly(g,oval(t,27),mix(ROOM.key,.12));poly(g,oval(t,27.2,.07),"#c2925e");poly(g,oval(t,27.3,.2),"#cc9e6a")},
 barrel(g,t){(t.d>1.8?[[t.w-.45,.6],[t.w-.45,t.d-.5]]:t.w>1.3?[[.55,t.d-.28],[t.w-.55,t.d-.28]]:[[t.w/2+.05,t.d/2+.05]]).forEach(([i,j])=>{const[a,b]=iso(t.x+i,t.y+j,0);g.save();g.translate(a,b);g.scale(1.45,1.12);g.translate(-a,-b);barrel(g,t.x+i,t.y+j,0,"#b87a44");g.restore()});board(g,t,"#d0a060",4);[.3,t.w-.38].forEach(i=>quad(g,t.x+i,t.y,.07,t.d,27.2,"#4a505c"))},
 news(g,t){[[.15,.12],[t.w-.27,.12],[.15,t.d-.24],[t.w-.27,t.d-.24]].forEach(([i,j])=>ob(g,t.x+i,t.y+j,.12,.12,0,22,"#7a8a90"));box(g,t.x,t.y,t.w,t.d,22,5,"#d9d4c6","#8a8f86","#6b7068");const u=Math.max(1,Math.round(t.w/.8)),v=Math.max(1,Math.round(t.d/1)),pw=t.w/u,pd=t.d/v;for(let i=0;i<u;i++)for(let j=0;j<v;j++){quad(g,t.x+i*pw+.04,t.y+j*pd+.05,pw-.08,pd-.1,27.3,"#eeeadd");for(let k=0;k<5&&.12+k*.15<pd-.1;k++)rod(g,[t.x+i*pw+.12,t.y+j*pd+.14+k*.15,27.5],[t.x+(i+1)*pw-.12,t.y+j*pd+.14+k*.15,27.5],1,"#a8a598")}for(let i=0;i<(t.w*t.d>2?15:6);i++){const q=iso(t.x+t.w/2-.37+(i*.23)%.75,t.y+t.d/2-.23+(i*.31)%.5,28+(i%4)*2.4);g.fillStyle=i%5===4?"#e6c14a":i%2?"#d9402f":"#b8301f";g.fillRect(q[0]-3,q[1]-2,6,4)}},
 mosaic(g,t){trestle(g,t,"#4a505c",.12);box(g,t.x,t.y,t.w,t.d,22,5,"#5c3a20","#4a2c18","#38200f");const C=["#1f8a94","#efe6d2","#e6b84a","#c8523c"];for(let i=0;.1+i*.2<t.w-.15;i++)for(let j=0;.06+j*.2<t.d-.12;j++)quad(g,t.x+.1+i*.2,t.y+.06+j*.2,.18,.18,27.3,C[(i*i+j*3)%4])}};
function bareTable(g,t){const f=TOPS[t.round&&inside().table!=='drum'?'round':t.kind==='rail'||t.kind==='ledge'?'':inside().table];if(f)return f(g,t);const thin=t.w<.6||t.d<.6;trestle(g,t,"#5a3a24",thin?.1:.15);if(thin){box(g,t.x,t.y,t.w,t.d,22,5,"#bd8a54",mix("#bd8a54",-.42),mix("#bd8a54",-.58));rod(g,[t.x,t.y+t.d,27],[t.x+t.w,t.y+t.d,27],1.3,"#ddb98f");rod(g,[t.x+t.w,t.y,27],[t.x+t.w,t.y+t.d,27],1.3,"#ddb98f")}else board(g,t,"#bd8a54",Math.max(3,Math.round(t.d/.3)))}
// What is out on a table: a plate and mugs for every stretch of it.
function squad(g,t){bareTable(g,t);const tall=t.d>t.w,L=Math.max(t.w,t.d),n=Math.max(1,Math.round(L/2.3)),paper=inside().table==="news"&&!t.round,small=L<1.2,at=(u,v)=>{const a=u*L,b=v*Math.min(t.w,t.d);return tall?[t.x+b,t.y+a]:[t.x+a,t.y+b]};
 for(let i=0;i<n;i++){const P=(u,v)=>at((i+u)/n,v),m=(small?[[.3,.3]]:t.round?[[.3,.3],[.72,.68]]:[[.19,.3],[.5,.3],[.79,.7]]).map(q=>P(...q)).sort((a,b)=>a[0]+a[1]-b[0]-b[1]);m.forEach(q=>mug(g,...q,27));
  if(paper||small)continue;const[x,y]=iso(...P(t.round?.36:.48,t.round?.66:.6),27);g.fillStyle="#e7edf4";g.beginPath();g.ellipse(x,y,11,5.5,0,0,7);g.fill();["#e6a21f","#f0bd3e","#d98a1b","#c8322f"].forEach((c,k)=>poly(g,[[x-7+k*3.5,y+1],[x-3+k*3.5,y+1],[x-5+k*3.5,y-6]],c))}}
function mug(g,x,y,z){const[a,b]=iso(x,y,z);g.strokeStyle="#fff6e2";g.lineWidth=1.5;g.beginPath();g.arc(a+4,b-5,2.8,-1.5,1.5);g.stroke();tumbler(g,a,b,8,10,"#c9772c",1)}
/* ---------- the back bar and the kitchen ----------
   The back bar stands out from the wall: a cabinet, three shelves and two rows
   of bottles on each. Right of it the wall opens into the kitchen, a real room
   behind the wall, drawn through the opening. */
// Upright glass, lit from the left. s: 0 long neck, 1 round, 2 tall and square.
function bottle(g,a,b,w,h,c,s=0){
  const l=a-w/2,q=g.createLinearGradient(l,0,l+w,0);q.addColorStop(0,mix(c,-.42));q.addColorStop(.26,mix(c,.42));q.addColorStop(.52,c);q.addColorStop(1,mix(c,-.55));
  const n=w*(s===1?.16:.19),sh=h*(s===0?.56:s===1?.52:.7),e=w*.2;
  g.fillStyle="#0000004d";g.beginPath();g.ellipse(a+1.6,b+.4,w*.62,w*.26,0,0,7);g.fill();
  g.fillStyle=q;g.beginPath();g.moveTo(l,b-e);g.quadraticCurveTo(l,b+e*.6,a,b+e*.6);g.quadraticCurveTo(l+w,b+e*.6,l+w,b-e);
  g.lineTo(l+w,b-sh);g.bezierCurveTo(l+w,b-sh-h*.17,a+n,b-sh-h*.1,a+n,b-sh-h*.24);g.lineTo(a+n,b-h);g.lineTo(a-n,b-h);g.lineTo(a-n,b-sh-h*.24);g.bezierCurveTo(a-n,b-sh-h*.1,l,b-sh-h*.17,l,b-sh);g.closePath();g.fill();
  const p=g.createLinearGradient(l,0,l+w,0);p.addColorStop(0,"#cfc4a8");p.addColorStop(.3,"#fffaf0");p.addColorStop(1,"#a89c82");g.fillStyle=p;
  g.beginPath();g.moveTo(l,b-sh*.66);g.quadraticCurveTo(a,b-sh*.66+e,l+w,b-sh*.66);g.lineTo(l+w,b-sh*.36);g.quadraticCurveTo(a,b-sh*.36+e,l,b-sh*.36);g.fill();
  g.fillStyle="#ffffffb0";g.fillRect(l+w*.2,b-sh-h*.02,Math.max(.8,w*.11),sh*.26);g.fillRect(a-n*.7,b-h*.93,.8,h*.14);
  g.fillStyle="#e6c25a";g.beginPath();g.ellipse(a,b-h,n+.7,1.1,0,0,7);g.fill();g.fillRect(a-n-.4,b-h,n*2+.8,1.8)}
// A straight glass: k is what is in it, foam a pale head on top.
function tumbler(g,a,b,w,h,k,foam){
  g.fillStyle="#00000040";g.beginPath();g.ellipse(a+1.4,b+.3,w*.6,w*.24,0,0,7);g.fill();
  const l=a-w/2,q=g.createLinearGradient(l,0,l+w,0),c=k||"#cfe0ea";q.addColorStop(0,mix(c,-.3));q.addColorStop(.3,mix(c,.34));q.addColorStop(1,mix(c,-.42));
  const e=w*.24;g.fillStyle="#eaf4fa55";g.fillRect(l,b-h,w,h);g.fillStyle=q;const t=k?h*.86:h;g.beginPath();g.moveTo(l,b-t);g.lineTo(l+.5,b-e*.4);g.quadraticCurveTo(a,b+e,l+w-.5,b-e*.4);g.lineTo(l+w,b-t);g.fill();
  g.fillStyle=k?mix(c,.3):"#f2f8fb";g.beginPath();g.ellipse(a,b-t,w/2,e,0,0,7);g.fill();
  if(foam){g.fillStyle="#fff6e2";g.beginPath();g.ellipse(a,b-t-1.4,w/2+.4,e+1.4,0,0,7);g.fill()}
  g.strokeStyle="#ffffff9c";g.lineWidth=.8;g.beginPath();g.ellipse(a,b-h,w/2,e,0,0,7);g.stroke();g.fillStyle="#ffffff8c";g.fillRect(l+w*.18,b-h*.8,.9,h*.55)}
const PASS={x:3.35,w:3,z:38,h:66,d:1.6};
const kitX=()=>COUNTER.x+PASS.x;
function backBar(g){
  const x=COUNTER.x,L=LIGHT[inside().light],f=BARS[inside().bar][0],wood=mix(f,-.12),top=BARS[inside().bar][1],C=["#c8322f","#2f7d4a","#e6a21f","#335ea8","#dcd2b8","#7b3f98","#d9662a","#1f8a94"];
  // the lit wall behind the shelves
  {const p=(a,z)=>iso(x+a,0,z),A=p(0,112),B=p(0,40),q=g.createLinearGradient(0,A[1],0,B[1]);q.addColorStop(0,L[0]);q.addColorStop(1,mix(L[1],.1));poly(g,[p(.3,112),p(3.15,112),p(3.15,38),p(.3,38)],q)}
  kitchen(g);
  // cabinet under it all: glass-door coolers, then steel under the pass
  ob(g,x-.05,0,6.5,.55,0,35,wood);const Y=.55,F=(a,b,z,h,c)=>poly(g,[iso(x+a,Y,z+h),iso(x+b,Y,z+h),iso(x+b,Y,z),iso(x+a,Y,z)],c);
  [0,1,2].forEach(i=>{const a=.08+i*1.05;F(a,a+.97,4,28,"#c9ced6");F(a+.06,a+.91,6,24,"#17303c");F(a+.06,a+.91,18,1,"#7f96a2");for(let r=0;r<2;r++)for(let k=0;k<5;k++){const[u,v]=iso(x+a+.17+k*.16,Y,6.6+r*12);const c=C[(k*3+r*5+i)%8];g.fillStyle=mix(c,-.3);g.fillRect(u-2,v-8.4,4.2,8.6);g.fillStyle=c;g.fillRect(u-2,v-8.4,2.6,8.6);g.fillStyle="#ffffff90";g.fillRect(u-1.4,v-7.6,.8,6)}poly(g,[iso(x+a+.1,Y,30),iso(x+a+.36,Y,30),iso(x+a+.2,Y,6),iso(x+a+.06,Y,6)],"#ffffff22")});
  [0,1].forEach(i=>{const a=3.36+i*1.52;F(a,a+1.44,3,30,"#8d97a3");F(a+.05,a+1.39,5,26,"#a9b3be");F(a+.05,a+1.39,17,1.4,"#6d7783");[27,14].forEach(z=>F(a+.5,a+.94,z,1.8,"#e7edf2"))});
  box(g,x-.1,0,6.6,.64,35,3,top,mix(top,-.28),mix(top,-.42));
  // posts, shelves and what stands on them
  [.3,3.09].forEach(a=>ob(g,x+a,0,.1,.36,38,76,wood));
  const V=(a,y,z)=>iso(x+a,y,z);
  [38,62,86].forEach((z,s)=>{
    if(s)box(g,x+.4,0,2.69,.38,z-2.6,2.6,mix(top,.12),mix(top,-.2),mix(top,-.4));
    // glow on the shelf, then the back row, then the front row
    poly(g,[V(.4,0,z+.2),V(3.09,0,z+.2),V(3.09,.2,z+.2),V(.4,.2,z+.2)],"#fff2c855");
    for(let i=0;i<8;i++){const[a,b]=V(.58+i*.325,.1,z);bottle(g,a,b,6.4,17+(i*s+i)%3,C[(i*5+s*3+2)%8],(i+s)%3)}
    for(let i=0;i<7;i++){const[a,b]=V(.74+i*.345,.29,z);if((i+s)%4===2)tumbler(g,a,b,7,9.4,"");else bottle(g,a,b,7.6,16+(i*3+s)%5,C[(i*3+s*5)%8],(i*2+s)%3)}
    poly(g,[V(.4,.38,z),V(3.09,.38,z),V(3.09,.38,z-1),V(.4,.38,z-1)],"#ffe9b8aa")});
  box(g,x+.24,0,3.02,.44,112,4,mix(top,.06),mix(wood,.12),mix(wood,-.2));
}
// Through the pass: white tile, a cold room, a range under its hood and a prep table.
const cutPass=g=>{const a=kitX(),b=a+PASS.w,t=PASS.z+PASS.h;g.beginPath();[iso(a,0,t),iso(b,0,t),iso(b,0,PASS.z),iso(a,0,PASS.z)].forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip()};
function kitchen(g){
  const a=kitX(),dp=PASS.d,x0=a-dp-.2,x1=a+PASS.w,y0=-dp,top=PASS.z+PASS.h;
  g.save();cutPass(g);
  poly(g,[iso(x0,y0),iso(x1,y0),iso(x1,0),iso(x0,0)],"#8a4a3a");for(let i=0;i<14;i++)for(let j=0;j<4;j++)if((i+j)%2)quad(g,x0+i*.4,y0+j*.4,.4,.4,0,"#a05a46");
  poly(g,[iso(x0,y0,90),iso(x1,y0,90),iso(x1,y0),iso(x0,y0)],"#dfe7e6");
  for(let r=0;r<13;r++)for(let i=-1;i<16;i++){const u=x0+i*.36+(r%2)*.18;poly(g,[iso(u+.015,y0,r*7+6.4),iso(u+.345,y0,r*7+6.4),iso(u+.345,y0,r*7+.4),iso(u+.015,y0,r*7+.4)],(i*3+r*5)%7===0?"#cfdad9":"#f0f5f3")}
  poly(g,[iso(x0,y0,40),iso(x1,y0,40),iso(x1,y0,36),iso(x0,y0,36)],ROOM.glow);
  const k=x0+.1;
  // cold room door
  ob(g,k,y0,.86,.5,0,56,"#b4bec8");{const Y=y0+.5;poly(g,[iso(k+.06,Y,53),iso(k+.8,Y,53),iso(k+.8,Y,3),iso(k+.06,Y,3)],"#cfd8df");poly(g,[iso(k+.1,Y,51),iso(k+.3,Y,51),iso(k+.2,Y,6),iso(k+.1,Y,6)],"#ffffff70");poly(g,[iso(k+.66,Y,36),iso(k+.72,Y,36),iso(k+.72,Y,20),iso(k+.66,Y,20)],"#5d6874")}
  // range, pots and the hood
  ob(g,k+1,y0,1.05,.56,0,25,"#59636e");{const Y=y0+.56;poly(g,[iso(k+1.1,Y,18),iso(k+1.95,Y,18),iso(k+1.95,Y,5),iso(k+1.1,Y,5)],"#20262d");poly(g,[iso(k+1.18,Y,16),iso(k+1.87,Y,16),iso(k+1.87,Y,8),iso(k+1.18,Y,8)],"#ff9a3c");for(let i=0;i<4;i++)disc(g,k+1.2+i*.22,Y,21.5,1.5,"#e7edf2",1)}
  [[1.28,"#8a93a0"],[1.76,"#b8562f"]].forEach(([i,c])=>pot(g,k+i,y0+.3,25,c));
  ob(g,k+.95,y0,1.15,.42,57,16,"#aab4be");
  // prep table, a board and greens
  ob(g,k+2.15,y0,1.15,.56,0,25,"#a9b3be");box(g,k+2.25,y0+.14,.5,.34,25,2,"#d8b080","#a8804e","#8a6538");[["#5fae48",2.36],["#e0452a",2.5],["#f0bd3e",2.63]].forEach(([c,i])=>{const[u,v]=iso(k+i,y0+.32,27);g.fillStyle=mix(c,-.3);g.beginPath();g.arc(u+.7,v-2,3,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(u,v-2.6,2.7,0,7);g.fill()});
  [[2.95,"#e9eef0"],[2.95,"#cdd6da"],[2.95,"#f4f7f8"]].forEach(([i,c],n)=>{const[u,v]=iso(k+i,y0+.3,25+n*2);g.fillStyle=c;g.beginPath();g.ellipse(u,v,8,4,0,0,7);g.fill()});
  // pans on a rail
  rod(g,[k+2.1,y0+.04,56],[k+3.4,y0+.04,56],1.4,"#5d6874");[2.3,2.62,2.94].forEach((i,n)=>{const[u,v]=iso(k+i,y0+.05,56);limb(g,u,v,u,v+8,1.4,"#2a2e37");g.fillStyle="#1d2027";g.beginPath();g.ellipse(u,v+12,5.4-n*.6,5.8-n*.6,0,0,7);g.fill();g.fillStyle=n===1?"#b8562f":"#4a505c";g.beginPath();g.ellipse(u-.8,v+11.4,4-n*.5,4.4-n*.5,0,0,7);g.fill()});
  g.restore();
  // the opening itself: the cut edge of the wall, then a frame around it
  const b=a+PASS.w,T=mix(BARS[inside().bar][1],-.08);poly(g,[iso(a,-.16,top),iso(a,0,top),iso(a,0,PASS.z),iso(a,-.16,PASS.z)],mix(T,-.4));
  poly(g,[iso(a,-.16,PASS.z),iso(b,-.16,PASS.z),iso(b,0,PASS.z),iso(a,0,PASS.z)],"#c4cdd5");
  ob(g,a-.1,0,.1,.12,PASS.z,PASS.h,T);ob(g,a-.1,0,PASS.w+.2,.14,top,8,T);ob(g,b,0,.1,.12,PASS.z,PASS.h,T);
  poly(g,[iso(a,.02,top),iso(b,.02,top),iso(b,.02,top-2.6),iso(a,.02,top-2.6)],"#ffd9a0");
}
function pot(g,x,y,z,c){const[a,b]=iso(x,y,z),q=g.createLinearGradient(a-7,0,a+7,0);q.addColorStop(0,mix(c,-.2));q.addColorStop(.3,mix(c,.4));q.addColorStop(1,mix(c,-.4));g.fillStyle=q;g.beginPath();g.moveTo(a-7,b-9);g.lineTo(a-7,b-1);g.quadraticCurveTo(a,b+4,a+7,b-1);g.lineTo(a+7,b-9);g.fill();g.fillStyle="#3a2418";g.beginPath();g.ellipse(a,b-9,7,3,0,0,7);g.fill();g.strokeStyle=mix(c,.3);g.lineWidth=1;g.stroke();limb(g,a+7,b-7,a+12,b-5,1.8,"#2a2e37")}
/* the cook: in the kitchen, seen through the pass */
const cook=mk('Cook',null,{x:0,y:-.72,dir:0,staff:1,cl:["#f2f4f0","#c8322f"],look:{...BASE,...faceFor('Cook'),style:'short',hair:'black',skin:'4',beard:'mustache',hat:'beanie',hatc:'white',legs:'slacks',legc:'black',num:3}});
function kitchenLive(g,now){
  const a=kitX(),y0=-PASS.d,k=a-PASS.d-.1;g.save();cutPass(g);
  if(!calm)for(let i=0;i<5;i++){const[u,v]=iso(k+1.2+i*.17,y0+.34,25.4),h=3+Math.abs(Math.sin(now/110+i*2))*4;poly(g,[[u-2,v],[u+2,v],[u,v-h]],i%2?"#ffe08a":"#ff7a2a")}
  // He is behind the wall, so its cut edge and the sill cover him.
  g.beginPath();[[a,-.16,PASS.z+PASS.h],[a+PASS.w,0,PASS.z+PASS.h],[a+PASS.w,0,PASS.z+3.4],[a,-.16,PASS.z]].forEach((p,i)=>{const[u,v]=iso(...p);i?g.lineTo(u,v):g.moveTo(u,v)});g.closePath();g.clip();
  person(g,cook,now);
  if(!calm)for(let i=0;i<4;i++){const q=((now/2400)+i/4)%1,[u,v]=iso(k+(i%2?1.76:1.28),y0+.3,34);g.globalAlpha=(1-q)*.42;g.fillStyle="#ffffff";g.beginPath();g.arc(u+Math.sin(q*5+i*2)*4,v-q*26,2.6+q*5,0,7);g.fill()}g.globalAlpha=1;
  g.restore();
  // light off the pass, and whatever is waiting on it
  const[u,v]=iso(a+PASS.w/2,.3,PASS.z+14);glow(g,u,v,64,"255,196,120",.2,.6);
  ORDERS.filter(o=>!o.drink&&(o.state==='pass'||o.state==='fetch')).forEach((o,i)=>{const[c,d]=iso(a+.8+i*.8,.34,PASS.z);dish(g,o,c,d)});
}
/* ---------- what stands on the counter ---------- */
function barTop(g){const x=COUNTER.x,z=40;
  // soda taps: a chrome arm on two posts, four handles
  const P=(i,j,h)=>iso(x+i,j,z+h),pipe=(p,q,w)=>{limb(g,...p,...q,w,"#6d7783");limb(g,p[0]-w*.12,p[1]-w*.12,q[0]-w*.12,q[1]-w*.12,w*.62,"#c9d2da");limb(g,p[0]-w*.2,p[1]-w*.26,q[0]-w*.2,q[1]-w*.26,w*.2,"#ffffff")};
  [2.55,3.35].forEach(i=>{disc(g,x+i,2.42,z+.4,4.6,"#7f8a95");pipe(P(i,2.42,1),P(i,2.42,15),4)});pipe(P(2.4,2.42,16),P(3.5,2.42,16),6);
  ["#c8322f","#e6a21f","#2f7d4a","#335ea8"].forEach((c,i)=>{const[a,b]=P(2.5+i*.3,2.46,17);limb(g,a,b+2,a+1,b+8,2,"#8d97a3");limb(g,a,b-2,a,b-5,1.6,"#8d97a3");const q=g.createLinearGradient(a-2.4,0,a+2.4,0);q.addColorStop(0,mix(c,.35));q.addColorStop(1,mix(c,-.35));g.fillStyle=q;g.beginPath();g.roundRect(a-2.2,b-15,4.4,11,2);g.fill()});
  // pie under glass
  {const[a,b]=P(.55,2.52,0);g.fillStyle="#0003";g.beginPath();g.ellipse(a+2,b+1,13,6,0,0,7);g.fill();g.fillStyle="#b9c3cc";g.fillRect(a-1.6,b-5,3.2,5);g.fillStyle="#dfe6ec";g.beginPath();g.ellipse(a,b-5,12,5.4,0,0,7);g.fill();g.fillStyle="#a8602a";g.beginPath();g.ellipse(a,b-7,9,4.2,0,0,7);g.fill();g.fillStyle="#e0a050";g.beginPath();g.ellipse(a,b-9.4,9,4.2,0,0,7);g.fill();g.fillStyle="#b83a2a";[[-4,-9.6],[0,-8.2],[4,-9.8],[0,-11.2]].forEach(([i,j])=>{g.beginPath();g.ellipse(a+i,b+j,1.6,.9,0,0,7);g.fill()});
   g.fillStyle="#e6f2fa3d";g.beginPath();g.moveTo(a-11,b-5);g.bezierCurveTo(a-11,b-25,a+11,b-25,a+11,b-5);g.ellipse(a,b-5,11,4.8,0,0,Math.PI);g.fill();g.strokeStyle="#ffffff80";g.lineWidth=.9;g.stroke();limb(g,a-7,b-10,a-5,b-16,1.6,"#ffffffb0");g.fillStyle="#e6c25a";g.beginPath();g.arc(a,b-21,2,0,7);g.fill()}
  // clean glasses and a napkin box by the register
  [[4.35,2.36],[4.6,2.36],[4.47,2.52]].forEach(([i,j])=>{const[a,b]=P(i,j,0);tumbler(g,a,b,6.6,10,"")});
  ob(g,x+5.3,2.3,.62,.34,z,9,"#3d454f");box(g,x+5.36,2.3,.5,.12,z+9,9,"#59636e","#1c2b26","#2a3138");{const Y=2.42;poly(g,[iso(x+5.41,Y,z+16.5),iso(x+5.81,Y,z+16.5),iso(x+5.81,Y,z+11),iso(x+5.41,Y,z+11)],"#8fe08a")}
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)quad(g,x+5.4+i*.15,2.46+j*.08,.1,.05,z+9.3,"#dfe6ec")}
// A brass rail to rest your feet on.
function footRail(g){const c=COUNTER,Y=c.y+c.d+.2;for(let i=0;i<4;i++){const a=c.x+.4+i*1.83;rod(g,[a,c.y+c.d,9],[a,Y,8],2,"#8a6420")}rod(g,[c.x+.05,Y,7],[c.x+c.w-.05,Y,7],3.6,"#8a6420");rod(g,[c.x+.05,Y,7.7],[c.x+c.w-.05,Y,7.7],2.2,"#e0b13a");rod(g,[c.x+.05,Y,8.3],[c.x+c.w-.05,Y,8.3],.8,"#fff0b8")}
/* ---------- food and drink ----------
   Just for fun: nothing costs anything. It is ordered from the bartender,
   cooked, carried to your seat and eaten a bite at a time. */
const MENU=[['Cheeseburger','burger'],['Wings','wings'],['Loaded fries','fries'],['Pizza slice','pizza'],['Hot dog','hotdog'],['Soft pretzel','pretzel']];
const DRINKS=[['Cola','#4a1f12'],['Lemonade','#f2dc5a'],['Orange soda','#f28a1c'],['Ice water','#cfe6f2'],['Coffee','#3a2012']];
const BITES=5;let ORDERS=[];
// One plate or glass standing at (a,b) on the screen; what has been eaten is gone.
function dish(g,o,a,b){
  const left=o.bites==null?1:o.bites/BITES;
  if(o.drink){const cup=o.name==='Coffee';if(cup){g.fillStyle="#0003";g.beginPath();g.ellipse(a+1.4,b+.6,7.4,3.4,0,0,7);g.fill();g.fillStyle="#f4f6f2";g.beginPath();g.ellipse(a,b,7,3.2,0,0,7);g.fill();g.strokeStyle="#e4e8e2";g.lineWidth=1.5;g.beginPath();g.arc(a+5,b-5,2.6,-1.5,1.5);g.stroke();tumbler(g,a,b-1,8.4,8,"#f4f6f2");g.fillStyle=left>.1?o.c:"#d8ddd6";g.beginPath();g.ellipse(a,b-8,3.4,1.5,0,0,7);g.fill();return}
    tumbler(g,a,b,8,15,"");if(left>0){g.save();g.beginPath();g.rect(a-5,b-13*left-2,10,20);g.clip();tumbler(g,a,b,7.4,15,o.c);g.restore();g.fillStyle=mix(o.c,.32);g.beginPath();g.ellipse(a,b-13*left,3.6,1.6,0,0,7);g.fill()}
    limb(g,a+1,b-5,a+4,b-20,1.4,"#f4f6f2");limb(g,a+1.7,b-9,a+2.7,b-13,1.4,"#e0452a");return}
  g.fillStyle="#0004";g.beginPath();g.ellipse(a+2,b+1.4,14,6.8,0,0,7);g.fill();g.fillStyle="#c3cbd2";g.beginPath();g.ellipse(a,b+.8,13.4,6.6,0,0,7);g.fill();g.fillStyle="#f6f8f8";g.beginPath();g.ellipse(a,b-.4,13.4,6.4,0,0,7);g.fill();g.fillStyle="#dfe5e8";g.beginPath();g.ellipse(a,b-.4,9.4,4.3,0,0,7);g.fill();
  if(left<=0)return;g.save();g.beginPath();g.rect(a-14,b-26,28*left,34);g.clip();(FOOD[o.kind]||FOOD.plate)(g,a,b-1);g.restore()}
const E=(g,x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,r,0,7);g.fill()};
const fryPile=(g,a,b,n,c="#f0c04a")=>{for(let i=0;i<n;i++){const x=a+(i*37%17-8)*.62,y=b-(i*13%5)*.7,t=(i*29%13-6)*.55;limb(g,x,y+1,x+t,y-5.4,2.4,mix(c,-.3));limb(g,x-.3,y+.7,x+t-.3,y-5.6,1.5,i%3?c:mix(c,.3))}};
const FOOD={
 burger(g,a,b){fryPile(g,a+7,b,7);E(g,a-3,b-1.6,7.4,3.6,"#a8642a");E(g,a-3,b-3.6,7.8,3.2,"#4a2414");E(g,a-3,b-4.8,8.2,3,"#f2b632");E(g,a-3,b-5.8,8,2.8,"#5fae48");E(g,a-3,b-6.8,7.2,2.6,"#d6402c");g.fillStyle="#c97a34";g.beginPath();g.ellipse(a-3,b-7.6,7.6,6.6,0,Math.PI,7);g.fill();E(g,a-3,b-7.6,7.6,2.5,"#b06828");E(g,a-5.4,b-11,3,1.7,"#e8a860",-.4);[[-1,-12],[1,-10.4],[-4,-12.8],[2.6,-9]].forEach(([i,j])=>E(g,a+i,b+j,.8,.5,"#fff2d0"))},
 sandwich(g,a,b){fryPile(g,a+8,b,6);[[-6,0],[2,1.4]].forEach(([i,j])=>{const x=a+i,y=b+j;poly(g,[[x-5,y],[x+5,y+1.4],[x+1,y-10]],"#8a5524");[["#e8b468",0],["#5fae48",2.2],["#f2b632",3.4],["#d6402c",4.6],["#e8b468",6]].forEach(([c,k])=>poly(g,[[x-5+k*.6,y-k],[x+5-k*.5,y+1.4-k],[x+1,y-10-k*.2]],c));poly(g,[[x-1.6,y-6],[x+2.2,y-5.4],[x+1,y-11.4]],"#c9853c");limb(g,x+.8,y-8,x+.8,y-15,.9,"#d8b080");E(g,x+.8,y-14.6,1.4,1.4,"#7a9a3a")})},
 hotdog(g,a,b){g.save();g.translate(a,b-3);g.rotate(.22);E(g,0,2,11,4,"#b06c2c");E(g,0,0,10.6,3,"#7a2a1a");E(g,-1,-1.2,9.6,2.4,"#c8472e");E(g,-3,-2,5.4,.8,"#ef8a6c");E(g,0,3,11,3.2,"#e0a050");E(g,-2,2.3,7,1,"#f4c884");g.strokeStyle="#f8d23a";g.lineWidth=1.4;g.beginPath();for(let i=-8;i<=8;i++)g.lineTo(i,-1.4+(i%2?1:-1));g.stroke();g.restore()},
 taco(g,a,b){[-6,1,8].forEach((i,n)=>{const x=a+i,y=b-1+n*.7;g.fillStyle="#b8792a";g.beginPath();g.ellipse(x+1.2,y,6.2,8.6,0,Math.PI,7);g.fill();["#5fae48","#e0452a","#f6f1e2","#5fae48"].forEach((c,j)=>E(g,x-3+j*2.1,y-7.4+Math.abs(j-1.5)*1.3,1.9,1.7,c));g.fillStyle="#f0c25a";g.beginPath();g.ellipse(x,y+.4,6.2,7.4,0,Math.PI,7);g.fill();E(g,x-2,y-3.6,1.6,1.4,"#f9dc90")})},
 bbq(g,a,b){[0,1,2,3].forEach(i=>{const x=a-8+i*3.8,y=b-1+i*.9;g.fillStyle="#3a1810";g.beginPath();g.roundRect(x-2.4,y-8,6.6,8.6,2.4);g.fill();g.fillStyle="#7a3220";g.beginPath();g.roundRect(x-2.4,y-9,5.4,8.4,2.2);g.fill();g.fillStyle="#b8583a";g.fillRect(x-1.4,y-8,1.4,5)});E(g,a+8.4,b,4.4,3.4,"#e9eef0");E(g,a+8.4,b-1.2,3.6,2.4,"#b8562f");[[7,-1.4],[9,-2],[10,-.6]].forEach(([i,j])=>E(g,a+i,b+j,.9,.7,"#e08a4a"))},
 bowl(g,a,b){E(g,a+1,b,10,4.6,"#0003");g.fillStyle="#b9c3cc";g.beginPath();g.moveTo(a-10,b-7);g.quadraticCurveTo(a-8,b+2.6,a,b+2.6);g.quadraticCurveTo(a+8,b+2.6,a+10,b-7);g.fill();g.fillStyle="#f6f8f8";g.beginPath();g.moveTo(a-10,b-7);g.quadraticCurveTo(a-8,b+2.6,a-1,b+2.6);g.quadraticCurveTo(a+2,b,a+3,b-7);g.fill();E(g,a,b-7,10,4.4,"#eef2f3");E(g,a,b-7,8.6,3.5,"#a8481f");[["#f2d08a",-4,-7],["#e0452a",1,-8.4],["#5fae48",3.6,-6.4],["#f6f1e2",-1,-5.8],["#e0452a",-5.6,-8],["#5fae48",0,-7]].forEach(([c,i,j])=>E(g,a+i,b+j,1.9,1.2,c))},
 pie(g,a,b){[[-6,-1],[1,.8],[7,-1],[-2,-3.6],[4,-3.4]].forEach(([i,j])=>{E(g,a+i+.8,b+j+.8,5,3,"#b98a4a",-.2);E(g,a+i,b+j,5,3,"#f0d090",-.2);E(g,a+i-1,b+j-1,2.6,1,"#fff0c8",-.2);g.strokeStyle="#c99a54";g.lineWidth=.8;g.beginPath();g.arc(a+i,b+j-1,4.4,.5,2.6);g.stroke()});[[-3,-5],[2,-4],[5,-5]].forEach(([i,j])=>E(g,a+i,b+j,1,.6,"#4f9a3f"))},
 steak(g,a,b){E(g,a-2.4,b-.6,9,4.4,"#3a1a10",.1);E(g,a-2.8,b-2.6,9,4.4,"#8a4a2a",.1);E(g,a-4.4,b-3.6,5,2,"#b06c40",.1);for(let i=0;i<4;i++)limb(g,a-8+i*3.6,b-1.4,a-5+i*3.6,b-5,1,"#4a2414");E(g,a-2,b-4,2.2,1.4,"#ffe58a");[[7,-1],[9,-2.6],[6,-3.4]].forEach(([i,j])=>{E(g,a+i,b+j,2.6,2,"#3f8a38");E(g,a+i-.6,b+j-.8,1.4,1,"#7ac060")})},
 plate(g,a,b){E(g,a-4,b-1,7,3.6,"#a86a30");E(g,a-4,b-2.8,7,3.4,"#c98a44");E(g,a-5.4,b-3.8,3.6,1.5,"#e8b878");E(g,a+5,b-1.4,5,3.4,"#e4dcc4");E(g,a+5,b-2.8,4.6,2.8,"#fdf8e8");E(g,a-3,b-5.2,4.6,2,"#fdfdf6");E(g,a-3,b-5.8,1.9,1.3,"#f5b52a");[[6,-4.6],[3.6,-4]].forEach(([i,j])=>E(g,a+i,b+j,1,.7,"#4f9a3f"))},
 wings(g,a,b){[[-7,-.4],[-1,1],[5.6,.2],[-4,-3.6],[2.4,-3.2],[-.6,-6.4]].forEach(([i,j],n)=>{const x=a+i,y=b+j;E(g,x+.8,y+.6,4.4,2.8,"#7a2a10",n*.5);E(g,x,y,4.2,2.6,"#c8551c",n*.5);E(g,x-1,y-1,1.8,.8,"#f4a458",n*.5)});E(g,a+9.4,b-1,3.4,2.4,"#dfe5e8");E(g,a+9.4,b-1.8,2.7,1.7,"#fffdf2")},
 fries(g,a,b){fryPile(g,a-3,b,14);fryPile(g,a+4,b-1.4,12);fryPile(g,a,b-4.4,10);[[-5,-5],[1,-8],[5,-5],[-1,-4]].forEach(([i,j])=>E(g,a+i,b+j,2.6,1.2,"#ffb92e",.3));[[-3,-6],[3,-7],[6,-4]].forEach(([i,j])=>E(g,a+i,b+j,1.2,.8,"#4f9a3f"))},
 pizza(g,a,b){poly(g,[[a-10,b-4],[a+3,b-8],[a+9,b+2.4]],"#9a5a24");poly(g,[[a-10,b-5.4],[a+3,b-9.6],[a+9,b+.8]],"#f4b93c");g.strokeStyle="#c98238";g.lineWidth=3.4;g.lineCap="round";g.beginPath();g.moveTo(a+3,b-9.6);g.quadraticCurveTo(a+9,b-6,a+9,b+.6);g.stroke();g.strokeStyle="#eab468";g.lineWidth=1.2;g.beginPath();g.moveTo(a+3,b-10.4);g.quadraticCurveTo(a+9,b-7,a+9,b-.6);g.stroke();[[-3,-5.6],[2,-6.8],[4,-2.8]].forEach(([i,j])=>{E(g,a+i,b+j,2,1.3,"#8a2418");E(g,a+i,b+j-.5,1.8,1.1,"#d6402c")});E(g,a-.4,b-4,1,.6,"#4f9a3f")},
 pretzel(g,a,b){const loop=(w,c,o)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap="round";g.beginPath();g.moveTo(a-5,b+.6+o);g.bezierCurveTo(a+9,b-7+o,a+10,b-12+o,a+4,b-10+o);g.bezierCurveTo(a,b-9+o,a,b-9+o,a-4,b-10+o);g.bezierCurveTo(a-10,b-12+o,a-9,b-7+o,a+5,b+.6+o);g.stroke()};loop(4.4,"#5c2c10",1);loop(3.6,"#a85c22",0);loop(1.1,"#dc9a50",-1);[[-6,-9],[-1,-6],[4,-9.4],[2,-3],[-3,-2.6],[7,-7]].forEach(([i,j])=>{g.fillStyle="#fff";g.fillRect(a+i,b+j,1.3,1.3)});E(g,a+10,b,3,2,"#dfe5e8");E(g,a+10,b-.6,2.4,1.4,"#f2c230")}};
FOOD.fish=FOOD.plate;
// Where a plate or a glass goes for a seat: beside you, never behind you.
function setting(s,drink){
  if(BAR)return barSetting(s,drink);
  if(s.bar)return{x:s.x+(drink?.76:.4),y:2.78,z:40,on:COUNTER};
  if(s.sofa)return{x:COFFEE.x+COFFEE.w*(drink?.8:.6),y:COFFEE.y+COFFEE.d*(drink?.3:.6),z:14.4,on:COFFEE};
  const t=s.on,[u,v]=[[1,0],[0,1],[-1,0],[0,-1]][s.dir],reach=Math.min(.86,(u?t.w:t.d)*.35+.5),lim=(k,a,n)=>Math.max(a+Math.min(.2,n/2),Math.min(a+n-Math.min(.2,n/2),k));
  return{x:lim(s.x+u*reach+(v&&drink?.36:0),t.x,t.w),y:lim(s.y+v*reach+(u&&drink?.36:0),t.y,t.d),z:27.5,on:t}}
// The counter. Every style is a front, a top and the trim along its edge.
const BARS={wood:["#4f311c","#a06d42"],brick:["#6e3528","#7a4e2d"],tin:["#6b7782","#8a5a34"],tile:["#d9d4c6","#7a4e2d"],bamboo:["#a8894a","#c9a868"],log:["#6b4427","#b0804e"],marble:["#3a2018","#dfe3e8"],chrome:["#8c2a28","#c9ced6"]};
function counter(g){const c=COUNTER,k=inside().bar,[f,top]=BARS[k],Y=c.y+c.d,F=(a,b,z,h,q)=>poly(g,[iso(c.x+a,Y,z+h),iso(c.x+b,Y,z+h),iso(c.x+b,Y,z),iso(c.x+a,Y,z)],q);box(g,c.x,c.y,c.w,c.d,0,c.h,mix(f,.2),f,mix(f,-.26));
 if(k==="wood")for(let i=0;i<6;i++)F(.12+i*1.04,.98+i*1.04,6,24,"#613d24");
 if(k==="marble")for(let i=0;i<6;i++){F(.1+i*1.04,1+i*1.04,5,26,"#28140e");F(.18+i*1.04,.92+i*1.04,8,20,"#4a2a1e");F(.02+i*1.04,.08+i*1.04,0,34,"#c98a1b")}
 if(k==="brick")for(let j=0;j<4;j++)for(let i=-1;i<13;i++){const a=Math.max(0,i*.5+(j%2)*.25),b=Math.min(c.w,i*.5+.46+(j%2)*.25);if(b>a)F(a,b,1+j*8.6,7.4,["#7f3f2f","#8a4634","#74382a"][(i*5+j*2+10)%3])}
 if(k==="tin")for(let i=0;i<25;i++)F(i/4+.02,i/4+.13,0,34,i%7===3?"#8a6450":"#8a96a1");
 if(k==="tile")for(let j=0;j<4;j++)for(let i=0;i<15;i++){const C=["#1f8a94","#efe6d2","#2c5a8c","#e6b84a"];F(i*.42+.02,i*.42+.4,1+j*8.6,7.8,C[(i+j*2)%4]);F(i*.42+.14,i*.42+.28,3.4+j*8.6,3,C[(i+j*2+2)%4])}
 if(k==="bamboo"){for(let i=0;i<25;i++){F(i/4+.02,i/4+.22,0,34,i%2?"#b89855":"#a08246");F(i/4+.02,i/4+.22,10+(i*7)%14,1.6,"#6b5428")}for(let i=0;i<32;i++)F(i*.196,i*.196+.15,24+(i*5)%5,12,i%2?"#d9b866":"#c4a254")}
 if(k==="log")for(let j=0;j<3;j++){F(0,c.w,j*12,11,["#74492a","#7f5230","#6b4427"][j]);F(0,c.w,j*12+7,2.4,"#94643c");for(let i=0;i<4;i++)F(.6+i*1.5+j*.3,1.2+i*1.5+j*.3,j*12+3,1,"#4a2c16")}
 if(k==="chrome"){[6,14,22].forEach(z=>F(0,c.w,z,2.4,"#dfe6ee"));for(let i=0;i<7;i++)F(i+.1,i+.16,0,34,"#6b1f1e")}
 box(g,c.x-.1,c.y-.05,c.w+.2,c.d+.15,c.h,4,top,mix(top,-.28),mix(top,-.42));poly(g,[iso(c.x-.1,3.1,38),iso(c.x+c.w+.1,3.1,38),iso(c.x+c.w+.1,3.1,36.6),iso(c.x-.1,3.1,36.6)],ROOM.glow);
 [2.05,3.95].forEach(i=>mug(g,c.x+i,2.86,40))}
// Seats at the tables. The bar keeps its stools.
// The back of a chair on the near side stands between you and whoever is in it.
const backOf=(g,s,z,h,c,slats)=>{const e=s.dir===2?s.x+.2:s.dir===3?s.y+.2:s.dir===0?s.x-.27:s.y-.26,side=s.dir%2===0;if(slats)[0,.17,.34,.51].forEach(i=>side?ob(g,e,s.y-.3+i,.06,.07,z,h,c):ob(g,s.x-.3+i,e,.07,.06,z,h,c));side?ob(g,e,s.y-.3,.07,.6,z+h-1,4,c):ob(g,s.x-.3,e,.6,.07,z+h-1,4,c)};
const BACKS={chair:(g,s)=>backOf(g,s,13,13,"#8a5a34",1)};
// One place on a booth bench. The backs are high; the near one hides your lap.
const pew=(g,s,back)=>{const c=mix(ROOM.sofa||"#8c332a",-.08),side=s.dir%2===0,near=s.dir>1,l=.425,t=s.end||0,H=near?17:30,tuft=(a,b)=>disc(g,a,b,13+H*.55,1.3,"#f0d8a0");
 if(!back){side?ob(g,s.x-.24,s.y-l,.5,2*l,0,13,c):ob(g,s.x-l,s.y-.24,2*l,.5,0,13,c);side?quad(g,s.x-.2,s.y-l+.03,.42,2*l-.06,13.5,mix(c,.2)):quad(g,s.x-l+.03,s.y-.2,2*l-.06,.42,13.5,mix(c,.2));if(near)return}
 else if(!near)return;
 const e=near?.24:-.42;side?ob(g,s.x+e,s.y-l,.18,2*l,0,13+H,c):ob(g,s.x-l,s.y+e,2*l,.18,0,13+H,c);side?ob(g,s.x+e-.01,s.y-l,.2,2*l,13+H,2,"#c9a25a"):ob(g,s.x-l,s.y+e-.01,2*l,.2,13+H,2,"#c9a25a");side?tuft(s.x+e+.18,s.y):tuft(s.x,s.y+e+.18)};
const CHAIRS={
 chair(g,s){const c="#8a5a34",x=s.x-.3,y=s.y-.26;[[0,0],[.5,0],[0,.44],[.5,.44]].forEach(([i,j])=>ob(g,x+i,y+j,.08,.08,0,13,mix(c,-.3)));ob(g,x,y,.6,.52,12,3,ROOM.seat);if(s.dir<2)backOf(g,s,15,18,c,1)},
 keg(g,s){const[a,b]=iso(s.x,s.y,0);g.fillStyle="#6b7480";g.beginPath();g.ellipse(a,b,10,5,0,0,7);g.fill();g.fillStyle="#a4adb9";g.fillRect(a-10,b-13,20,13);g.fillStyle="#6b7480";g.fillRect(a+3,b-13,7,13);g.fillRect(a-10,b-5,20,1.6);g.fillStyle=ROOM.seat;g.beginPath();g.ellipse(a,b-14,10.5,5.4,0,0,7);g.fill();g.fillStyle=mix(ROOM.seat,.18);g.beginPath();g.ellipse(a-1,b-15,7.6,3.6,0,0,7);g.fill()},
 crate(g,s){const x=s.x-.32,y=s.y-.3;ob(g,x,y,.64,.6,0,14,"#a87c4c");[4,9].forEach(z=>{rod(g,[x,y+.6,z],[x+.64,y+.6,z],1.2,"#6b4a28");rod(g,[x+.64,y,z],[x+.64,y+.6,z],1.2,"#5c3e20")});quad(g,x+.06,y+.06,.52,.48,14.4,ROOM.seat)},
 bench(g,s){if(s.dir%2){const x=s.x-.43,y=s.y-.22;ob(g,x+.36,y+.08,.12,.28,0,11,"#3b2414");ob(g,x,y,.86,.44,11,3.4,"#94643c")}else{const x=s.x-.22,y=s.y-.43;ob(g,x+.08,y+.36,.28,.12,0,11,"#3b2414");ob(g,x,y,.44,.86,11,3.4,"#94643c")}},
 rattan(g,s){const[a,b]=iso(s.x,s.y,0);g.fillStyle="#7a5a30";g.beginPath();g.ellipse(a,b,9,4.6,0,0,7);g.fill();for(let i=0;i<6;i++)limb(g,a-8+i*3.2,b,a-9+i*3.6,b-13,1.6,i%2?"#c9a868":"#a8874a");if(s.dir<2){g.strokeStyle="#c9a868";g.lineWidth=3;g.beginPath();g.arc(a,b-20,11,Math.PI,0);g.stroke();g.lineWidth=1.2;for(let i=-2;i<3;i++)limb(g,a+i*4,b-14,a+i*4.4,b-29+Math.abs(i)*2,1.2,"#a8874a")}g.fillStyle=ROOM.seat;g.beginPath();g.ellipse(a,b-14,10.5,5.4,0,0,7);g.fill()}};
function juke(g){const j=JUKE;box(g,j.x,j.y,j.w,j.d,0,j.h,"#8c332a","#5a1f1a","#74281f");const X=j.x+j.w;const q=(a,b,z,h,c)=>poly(g,[iso(X,b,z+h),iso(X,a,z+h),iso(X,a,z),iso(X,b,z)],c);
 q(j.y+.1,j.y+1.1,32,25,`rgb(${MOODS[mood]})`);q(j.y+.2,j.y+1,36,17,"#1b1512");q(j.y+.1,j.y+1.1,6,20,"#e6a21f");for(let i=0;i<4;i++)q(j.y+.2+i*.22,j.y+.32+i*.22,8,16,"#5a1f1a")}
// The arcade cabinet stands with its back to the wall, screen to the room.
const cabFace=(g,x,a,b,z,h,c)=>poly(g,[iso(x,b,z+h),iso(x,a,z+h),iso(x,a,z),iso(x,b,z)],c);
function cabinet(g,b){const{x,y,w,d}=b,c="#4b2f86",k=ROOM.key,X=x+w,S=x+.46;
 ob(g,x,y,w,d,0,26,c);cabFace(g,X,y+.08,y+d-.08,3,18,mix(c,-.45));cabFace(g,X,y+.16,y+d-.16,14,3,k);cabFace(g,X,y+.3,y+.42,5,7,"#e0b13a");cabFace(g,X,y+.48,y+.6,5,7,"#e0b13a");
 ob(g,x,y,S-x,d,26,b.h-26,c);[[y,y+.07],[y+d-.07,y+d]].forEach(([a,q])=>{cabFace(g,S,a,q,26,b.h-26,k);cabFace(g,X,a,q,0,26,k)});
 cabFace(g,S,y+.09,y+d-.09,30,26,"#0c1118");cabFace(g,S,y+.05,y+d-.05,b.h-12,10,ROOM.glow);cabFace(g,S,y+.16,y+d-.16,b.h-9,4,"#1b1512");
 quad(g,S+.03,y+.07,X-S-.06,d-.14,26.3,"#23262d");disc(g,x+.62,y+.28,26.6,2.6,"#0c0d10",.6);rod(g,[x+.62,y+.28,26],[x+.62,y+.28,33],1.6,"#cfd6de");disc(g,x+.62,y+.28,34,2.5,"#e0394a");[[.52,"#ffd046"],[.68,"#5fe08a"]].forEach(([j,q])=>disc(g,x+.64,y+j,26.8,2.4,q,.6))}
// Little scenes that take turns on an arcade screen. q(a, z, w, h, colour) fills
// part of the screen, 0 to 1 from the left and from the bottom.
const REEL=[
 (q,t)=>{q(0,0,1,1,"#0a0d26");for(let i=0;i<9;i++)q((i*.37)%1*.96,1-(t*.5*(1+i%3*.5)+i*.23)%1,.04,.03,i%3?"#8fa0d8":"#fff");const m=Math.sin(t*2.2)*.12;for(let r=0;r<2;r++)for(let i=0;i<4;i++){const dead=(t*1.5|0)%8===r*4+i;q(.14+i*.2+m,.8-r*.15,dead?.18:.12,dead?.12:.08,dead?((t*12|0)%2?"#ffd046":"#ff7a2e"):r?"#ff5a9a":"#5fe08a")}const x=.44+Math.sin(t*1.7)*.32;q(x,.05,.16,.07,"#24cad2");q(x+.06,.12,.04,.05,"#fff");for(let i=0;i<3;i++)q(x+.065-Math.cos(t*1.7)*.05*i,.18+(t*1.8+i/3)%1*.66,.035,.07,"#ffd046")},
 (q,t)=>{q(0,.58,1,.42,"#ff9a5a");q(0,.72,1,.28,"#7b3f98");q(.4,.56,.2,.16,"#ffe08a");q(0,0,1,.58,"#2f7d4a");for(let i=0;i<9;i++){const z=i*.065,w=.92-z*1.45,c=.5+Math.sin(t*.9+z*3)*z*.5,k=(t*5+1/(.12+z)*.5|0)%2;q(c-w/2-.04,z,w+.08,.066,k?"#f4f6ee":"#c8322f");q(c-w/2,z,w,.066,"#3a3f4b");if(k)q(c-.02,z,.04,.066,"#f4f6ee")}for(let i=0;i<2;i++){const k=(t*.55+i*.5)%1,z=.52*(1-k),w=.07+k*.2;q(.5+(i?.17:-.22)*(.2+k)-w/2,z,w,w*.6,i?"#ffd046":"#335ea8")}const x=.5+Math.sin(t*2.4)*.17;q(x-.14,.05,.28,.09,"#e0394a");q(x-.09,.13,.18,.06,"#8fd0ff");q(x-.14,.02,.07,.05,"#111");q(x+.07,.02,.07,.05,"#111")},
 (q,t)=>{q(0,0,1,1,"#2f8a4c");for(let i=0;i<5;i++)q(0,1-(t*.45+i*.2)%1,1,.018,"#dff2e4");q(0,0,.06,1,"#f4f6ee");q(.94,0,.06,1,"#f4f6ee");for(let i=0;i<3;i++){const k=(t*.45+i/3)%1,x=.2+(i*.31+(t*.15+i/3|0)*.27)%.6;q(x,1-k,.13,.1,"#c8322f");q(x+.03,1.08-k<1?1.08-k:.9,.07,.05,"#fff")}const x=.44+Math.sin(t*2.1)*.27,s=(t*8|0)%2;q(x,.16,.14,.11,"#335ea8");q(x+.03,.27,.08,.06,"#ffd046");q(x+(s?0:.09),.1,.05,.07,"#fff");q(x+.13,.19,.06,.05,"#7a3f22")},
 (q,t)=>{const k=t%1.8/1.8,up=Math.sin(Math.min(1,k/.7)*Math.PI),x=.08+Math.min(1,k/.45)*.44,b=k>.42;q(0,0,1,1,"#1b2a4a");for(let i=0;i<12;i++)q((i*.19)%.96,.72+i%3*.08,.05,.05,(t*4+i|0)%5?"#3a4a70":"#ffd27a");q(0,0,1,.12,"#c98a4a");q(.9,.12,.05,.7,"#8a93a3");q(.82,.5,.05,.3,"#f4f6ee");q(.62,.53,.2,.035,"#ff7a2e");q(.65,.4,.14,.12,"#ffffff66");q(x,.14+up*.24,.14,.2,"#e0394a");q(x+.03,.34+up*.24,.09,.09,"#a86f45");q(x,.06+up*.2,.05,.09,"#a86f45");q(x+.09,.08+up*.24,.05,.09,"#a86f45");b?q(.68,.5-Math.min(1,(k-.42)*3.4)*.4,.09,.075,"#ff9a3c"):q(x+.12,.44+up*.22,.09,.075,"#ff9a3c");if(b&&k<.62)q(.55,.62,.34,.05,(t*16|0)%2?"#ffd046":"#fff")},
 (q,t)=>{["#e0394a","#ff9a3c","#ffd046","#5fe08a","#24cad2","#7b5fe0"].forEach((c,i)=>q(0,((i/6+t*.35)%1)*.9,1,.16,c));q(.1,.3,.8,.4,"#0c1118");const on=(t*3|0)%2,c=on?"#fff6e2":"#ffd046";[[.17,.4,.05,.2],[.22,.54,.08,.06],[.22,.48,.08,.05],[.28,.5,.04,.08],[.37,.4,.05,.2],[.42,.4,.08,.05],[.55,.4,.05,.16],[.6,.55,.06,.05],[.65,.4,.05,.16],[.6,.47,.06,.04],[.74,.5,.04,.1],[.84,.5,.04,.1],[.78,.4,.06,.13]].forEach(b=>q(...b,c))}];
function attract(q,now,i=0){if(calm)return REEL[i%5](q,1.1);const t=now/1000+i*7,n=t/3.4|0,u=t%3.4;REEL[n%5](q,u+.2);if(u<.12)q(0,0,1,1,"#ffffffcc");q(0,1-(t*.7)%1*.98-.02,1,.02,"#ffffff30")}
const GLARE=["80,110,255","255,140,110","110,230,140","110,150,255","255,220,120"];
function cabinetLive(g,b,now){const X=b.x+.47,y0=b.y+.12,n=b.d-.24;attract((a,z,w,h,c)=>{const e=Math.min(1,a+w),f=Math.min(1,z+h);a=Math.max(0,a);z=Math.max(0,z);if(e>a&&f>z)cabFace(g,X,y0+(1-e)*n,y0+(1-a)*n,31+z*24,(f-z)*24,c)},now);
 for(let i=0;i<7;i++){const on=calm||(i+(now/130|0))%7<3;cabFace(g,X-.005,b.y+.13+i*(b.d-.3)/7,b.y+.19+i*(b.d-.3)/7,b.h-3.6,2,on?"#fff6e2":"#6b5320")}
 if(!calm){const p=iso(b.x+b.w+.35,b.y+b.d/2);glow(g,p[0],p[1],34,GLARE[(now/3400|0)%5],.2+Math.sin(now/90)*.02,.5)}}
function hoops(g){const h=HOOP;box(g,h.x,h.y,h.w,h.d,0,h.h,"#23456b","#1b2b45","#16233a");poly(g,[iso(h.x+.1,h.y+.15,h.h+.5),iso(h.x+h.w-.1,h.y+.15,h.h+.5),iso(h.x+h.w-.1,h.y+h.d-.15,h.h+.5),iso(h.x+.1,h.y+h.d-.15,h.h+.5)],"#2f5d8f");
 const[a,b]=iso(.55,10.25,102);g.strokeStyle="#ffffffaa";g.lineWidth=1;for(let i=-3;i<4;i++){g.beginPath();g.moveTo(a+i*4,b+3);g.lineTo(a+i*2.6,b+19);g.stroke()}g.strokeStyle="#ff7a2e";g.lineWidth=3;g.beginPath();g.ellipse(a,b,14,7,0,0,7);g.stroke();
 const R="#2f5d8f";ob(g,h.x,h.y,h.w,.08,h.h,12,R);ob(g,h.x,h.y,.08,h.d,h.h,12,R);[[1.55,9.95],[1.7,10.45],[1.2,10.55]].forEach(p=>ball(g,...iso(p[0],p[1],h.h+5)));ob(g,h.x+h.w-.08,h.y,.08,h.d,h.h,8,R);ob(g,h.x,h.y+h.d-.08,h.w,.08,h.h,8,R)}
function limb(g,x1,y1,x2,y2,w,c){g.strokeStyle=c;g.lineWidth=w;g.lineCap="round";g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
const ball=(g,x,y)=>{g.fillStyle="#e07a2c";g.beginPath();g.arc(x,y,5.5,0,7);g.fill();g.strokeStyle="#5c2a10";g.lineWidth=1;g.beginPath();g.moveTo(x-5.5,y);g.lineTo(x+5.5,y);g.moveTo(x,y-5.5);g.lineTo(x,y+5.5);g.stroke()};
/* Fans are original pixel characters: painted on a small grid, outlined, then kept as a ready picture per pose. */
const LOW=[".SssssssssssssS.",".SssssssssssssS.","..SssssssssssS..","...SSssssssSS..."];
// Put the furniture where the room's plan has it, seats included. A seat keeps
// its id, so the server's list never changes.
let SCREEN_X=.32;
function arrange(){
  const[side,groups,[sx,sy,face],[gx,gy]]=FLOORS[ROOM.name]||FLOORS[''],right=side==='R',T=setTables(groups);
  TABLES=T.pieces.map(t=>Object.assign(t,{draw:(g,b)=>squad(g,b),live:(g,b,n)=>candle(g,b,n)}));COUNTER.x=right?8.7:.9;BEHIND.x=COUNTER.x-.5;
  Object.assign(COUCH,{x:sx,y:sy,w:face?3.1:.85,d:face?.85:3.1});Object.assign(COFFEE,face?{x:sx+.65,y:sy+1.9,w:1.7,d:.7}:{x:sx+1.9,y:sy+.65,w:.7,d:1.7});const X=extras(),at=Object.fromEntries(setExtras(X).map(([n,...p])=>[SIZE[n]?'big':n,p]));FOOS.x=X[1]?gx:-60;FOOS.y=gy;WC.y=X[3];me.away=0;
  [[BIG,'big'],[JUKE,'juke'],[CAB,'cab'],[HOOP,'hoop'],[SIDE,'side']].forEach(([b,n])=>{[b.x,b.y,b.w,b.d]=at[n]||[-60,0,1,1]});
  // what can be played or picked here, and where a fan stands to do it
  for(const k in STAND)delete STAND[k];if(at.hoop)STAND.hoops=[2.7,9.6];if(at.cab)STAND.arcade=[1.6,8.75];if(at.juke)STAND.juke=[1.7,7.5];const does=PLAYS[X[0]];if(does)STAND[does]=[BIG.x+BIG.w+.45,BIG.y+BIG.d/2];
  SCREEN_X=right?.32:7.7;TV.x=SCREEN_X+6.1;
  const n={};SEATS.forEach(s=>{const i=n[s.z]=(n[s.z]??-1)+1;if(s.bar)s.x=COUNTER.x+.7+i*1.2;
    else if(s.sofa){const a=.7+i*.85;s.dir=face;if(face){s.x=s.ax=sx+a;s.y=sy+.6;s.ay=sy+1.35}else{s.y=s.ay=sy+a;s.x=sx+.6;s.ax=sx+1.35}}else Object.assign(s,T.seats[s.z][i])});
  SOLID.length=0;SOLID.push(...TABLES,...FIXED.filter(b=>b.x>-50||PLANTS.includes(b)));
  // Plants fill corners that are free: never a walkway, the door or a seat.
  const free=[[15.35,.35],[7.75,.35],[.25,11.35],[15.35,8.9],[15.35,3.9],[12.05,11.35],[15.35,5.6],[8.35,.35]].filter(([x,y])=>!(x>sx-.5&&x<sx+3.4&&y>sy-.1&&y<sy+4.2)&&!(BIG.x>10&&x>BIG.x-.6&&y>BIG.y-.5&&y<BIG.y+BIG.d+1.5)&&![...SOLID,BEHIND].some(b=>!PLANTS.includes(b)&&x<b.x+b.w+.1&&x+.45>b.x-.1&&y<b.y+b.d+.1&&y+.45>b.y-.1)&&!(x<1.6&&y>WC.y-.5&&y<WC.y+WC.w)&&!SEATS.some(s=>Math.hypot(s.x-x-.22,s.y-y-.22)<.75));
  PLANTS.forEach((p,i)=>{[p.x,p.y]=free[i]||[-60,-60]});BLOCK.length=0;BLOCK.push(...SOLID,BEHIND);
  // Where to stand before sitting: beside the chair if there is room, else at
  // its back corner; along the bench for a booth. (cx, cy) is the way round.
  const taken=(s,x,y)=>blocked(x,y)||SEATS.some(o=>o!==s&&!o.sofa&&Math.hypot(o.x-x,o.y-y)<chairR(o)+.02),reached=m=>{const u=.1,ok=(i,j)=>!blocked(i*u,j*u)&&!SEATS.some(o=>!o.sofa&&Math.hypot(o.x-i*u,o.y-j*u)<m),seen=new Set([144e3+105]),todo=[[144,105]];while(todo.length){const[i,j]=todo.pop();[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{const k=(i+a)*1e3+j+b;if(!seen.has(k)&&ok(i+a,j+b)){seen.add(k);todo.push([i+a,j+b])}})}return(x,y)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(seen.has((Math.round(x/u)+i)*1e3+Math.round(y/u)+j))return true;return false}},reach=reached(.36),tight=reached(.21);
  SEATS.forEach(s=>{if(s.sofa){s.cx=s.ax;s.cy=s.ay;return}const[fx,fy]=[[1,0],[0,1],[-1,0],[0,-1]][s.dir],o=[];
   if(s.on?.booth)[.75,1,1.3,1.6,1.9,2.2,2.6].forEach(k=>[1,-1].forEach(i=>o.push([i*k,.1,i*k*.5,.12],[i*k,-.3,i*k*.6,.1])));
   if(!s.bar)[.6,-.6].forEach(i=>o.push([i,0,i*.5,.16],[i,-.3,i*.7,.1]));[.45,-.45].forEach(i=>o.push([i,-.5,i*1.1,0]));[.3,-.3,.05].forEach(i=>o.push([i,-.62,(i<0?-1:1)*.55,-.1]));
   const at=([i,k])=>[s.x+fy*i+fx*k,s.y+fx*i+fy*k],q=o.find(v=>{const[x,y]=at(v);return!taken(s,x,y)&&reach(x,y)})||[.9,1.2,1.5,1.8,2.2,2.6,3].flatMap(k=>[[k,0,k*.5,-.12],[-k,0,-k*.5,-.12]]).find(v=>{const[x,y]=at(v);return!taken(s,x,y)&&reach(x,y)})||o.find(v=>{const[x,y]=at(v);return!blocked(x,y)&&!SEATS.some(c=>c!==s&&!c.sofa&&Math.hypot(c.x-x,c.y-y)<.24)&&tight(x,y)})||o.find(v=>!blocked(...at(v)))||[0,0,0,0];[s.ax,s.ay]=at(q);[s.cx,s.cy]=at([q[2],q[3]])});
  // Whoever tends this room's bar, in the league's colours.
  const K=KEEPS[ROOM.name]||KEEPS[''],LC=LEAGUES[ROOM.name];sully.name=K[0];sully.look={...BASE,...faceFor(K[0]),legs:'slacks',legc:'black',shoec:'black',num:1,...K[1]};delete sully.look.kit;sully.look.kit='plain';sully.cl=LC&&LC[0]?[LC[0],LC[1]]:null;
  cook.x=COUNTER.x+PASS.x+.6;cook.y=-.72;cook.path=[];
  sully.x=COUNTER.x+2.5;sully.y=1.35;sully.path=[];dot.load=sully.load='';dot.wipe=0;[[dot,10.6,9.65],[dog,8,8.6]].forEach(([p,x,y])=>{p.path=[];p.x=x;p.y=y;for(let i=0;i<60&&(blocked(p.x,p.y)||SEATS.some(s=>Math.hypot(s.x-p.x,s.y-p.y)<.6));i++){p.x=2.5+(i*2.7)%12;p.y=4.2+(i*1.3)%6.8}});
}
/* ---------- drawing a fan ----------
   Built from measurements, not a fixed picture: the shape sliders set the head
   and body, and hair, hats, glasses and clothes are drawn around whatever they
   come out as. Cells are finer than the furniture's so a face has room. */
const DIG=["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001010010010","111101111101111","111101111001111"];
const LET={A:"010101111101101",B:"110101110101110",C:"011100100100011",D:"110101101101110",E:"111100110100111",F:"111100110100100",G:"011100101101011",H:"101101111101101",I:"11111",J:"001001001101010",K:"101101110101101",L:"100100100100111",M:"1000111011101011000110001",N:"110101101101101",O:"111101101101111",P:"110101110100100",Q:"111101101111001",R:"110101110101101",S:"011100010001110",T:"111010010010010",U:"101101101101111",V:"101101101101010",W:"1000110001101011101110001",X:"101101010101101",Y:"101101010010010",Z:"111001010100111"};
// The team's short name in plain letters, as the score boards show it. Never a logo.
const abbrOf=p=>{const c=!p.staff&&p.team&&typeof teamColors==='function'?teamColors(p.team):null;return String(c?.abbr||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4)};
const SP=new Map(),CELL=2,FULL=.95,FW=144,FH=200,FY=194,INK="#1a1218";
const TINT=new Map();
// Shade a colour: shadows lean violet and lights lean warm, so nothing goes grey.
function sh(k,n){if(!n)return k;let m=TINT.get(k);if(!m)TINT.set(k,m=new Map());let v=m.get(n);if(v)return v;const t=n<0?[27,18,52]:[255,244,214],q=Math.abs(n);
 v="#"+[1,3,5].map((i,j)=>Math.round(parseInt(k.slice(i,i+2),16)*(1-q)+t[j]*q).toString(16).padStart(2,"0")).join("");m.set(n,v);return v}
// How well one colour shows on another, from 1 (not at all) to 21.
const readsOn=(a,b)=>{const[x,y]=[a,b].map(c=>[.2126,.7152,.0722].reduce((n,w,i)=>n+w*Math.pow(parseInt(c.slice(1+i*2,3+i*2),16)/255,2.2),.05));return Math.max(x,y)/Math.min(x,y)};
const blend=(a,b,q)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-q)+parseInt(b.slice(i,i+2),16)*q).toString(16).padStart(2,"0")).join("");
// Four flat steps of light, brightest at the upper left.
const tone4=(k,l,s=1)=>l>.5?sh(k,.15*s):l>-.26?k:l>-.62?sh(k,-.15*s):sh(k,-.3*s);
// What makes each head its own: width, height, how square the crown is, how wide
// the chin is and how late the jaw turns in, fuller cheeks, a narrower brow.
const HEADS={classic:{w:1,h:1,top:2.4,chin:0,turn:0,cheek:0,brow:0},round:{w:1.06,h:.99,top:2.05,chin:.1,turn:.5,cheek:.03,brow:0},oval:{w:.94,h:1.07,top:2.05,chin:-.06,turn:-.7,cheek:0,brow:0},square:{w:1.03,h:.98,top:4,chin:.36,turn:2.6,cheek:0,brow:0},long:{w:.88,h:1.17,top:2.7,chin:.12,turn:.6,cheek:0,brow:0},heart:{w:1.07,h:1.02,top:2.8,chin:-.24,turn:-1,cheek:0,brow:0},diamond:{w:1.02,h:1.07,top:2.05,chin:-.18,turn:-.8,cheek:.03,brow:.05},pear:{w:.97,h:1.02,top:2.4,chin:.3,turn:2.2,cheek:.09,brow:.02},chisel:{w:1,h:1.05,top:2.9,chin:.2,turn:3.2,cheek:0,brow:0},slender:{w:.86,h:1.05,top:2.3,chin:-.02,turn:.4,cheek:0,brow:0},broad:{w:1.12,h:1,top:2.9,chin:.24,turn:1.6,cheek:0,brow:0},vline:{w:.98,h:1.06,top:2.3,chin:-.2,turn:.9,cheek:0,brow:0},soft:{w:1.02,h:1,top:2.2,chin:.16,turn:1.2,cheek:.06,brow:.02},angular:{w:.95,h:1.09,top:3.2,chin:.06,turn:2.4,cheek:-.02,brow:0},blocky:{w:1.08,h:1.04,top:3.6,chin:.42,turn:4,cheek:0,brow:0}};
const shapeOf=t=>Object.fromEntries(SHAPE_KEYS.map((k,i)=>[k,parseInt((t||SHAPE0)[i],11)-5]));
const PLAIN_HAT={flat:"#6a6258",trapper:"#8a3330",camo:"#66704a",fedora:"#5a4a3c",leather:"#8a5a34",foamball:"#8a4a26",foamhoop:"#d9762c",straw:"#d8b878",cowboy:"#b0783f",tophat:"#2c2f3d",hardhat:"#f2c230",crown:"#f0bd3e"},PLAIN_TOP={tux:"#23273a",gold:"#e8b030",denim:"#4a668f",blazer:"#2b3350"},PLAIN_LEGS={jeans:"#3b5480",slacks:"#b99a6b",track:"#2a2f40",joggers:"#70747e",cargo:"#6e6a4e",ripped:"#5d7ba6",cords:"#7a4f30",camo:"#66704a",sweatshorts:"#7a7e88",wide:"#2f3440",football:"#ddd6c4",knickers:"#e2dccc",leggings:"#2a2c36"},PLAIN_SHOES={sneakers:"#eceae2",boots:"#a8703f",western:"#7a4526",runners:"#434a5a",retro:"#eceae2",canvas:"#2c2f38",skate:"#2b2e36",cleats:"#1f222a",chelsea:"#4a3226"};
// How a body really moves, as joint angles in degrees through one full cycle of
// the right leg, starting when that foot lands: the hip (forward is plus), the
// knee (how far it folds), and for the arms how far the upper arm swings and how
// bent the elbow stays. The left side is half a cycle later, and an arm swings
// with the opposite leg. Walking folds the knee to about 60, running to about 90.
const GAITS={
 walk:{hip:[[0,24],[.12,19],[.3,2],[.5,-13],[.6,-7],[.74,16],[.87,26]],knee:[[0,4],[.13,16],[.32,6],[.46,6],[.6,34],[.73,58],[.87,22],[.96,4]],arm:19,mid:-3,elbow:[14,28],air:0,bow:.015},
 run:{hip:[[0,27],[.14,16],[.28,-4],[.38,-15],[.5,0],[.63,25],[.77,38],[.9,33]],knee:[[0,14],[.13,34],[.27,24],[.38,12],[.5,52],[.62,86],[.74,76],[.88,30]],arm:27,mid:-13,elbow:[92,116],air:2.6,bow:.07},
 skate:{hip:[[0,14],[.3,17],[.5,14],[.62,0],[.76,-21],[.86,-14],[.95,8]],knee:[[0,20],[.3,29],[.5,27],[.63,18],[.76,5],[.87,42],[.95,34]],arm:23,mid:-2,elbow:[26,44],air:0,bow:.12}};
const STEPS=12,onCurve=(k,q)=>{q=(q%1+1)%1;let i=k.length-1;while(i&&k[i][0]>q)i--;const a=k[i],b=k[(i+1)%k.length],w=(b[0]-a[0]+1)%1,u=(1-Math.cos(Math.min(1,(q-a[0])/w)*Math.PI))/2;return a[1]+(b[1]-a[1])*u};
// Which picture of an action to show t milliseconds in; -1 is when it is over.
const MOVES={Wave:t=>(t/70|0)%8,Cheer:t=>(t/85|0)%4,'High five':t=>t<170?0:1,'Raise a glass':t=>t<650?0:t<740?1:t<830?2:t<1450?3:t<1540?2:1,Groan:t=>(t/260|0)%2,Shoot:t=>t<170?0:t<300?1:t<1100?2:-1,
 Eat:t=>[0,1,2,3,3,3,3,2,1,0,0,0,1,2,3,3,2,1,0][Math.min(18,t/90|0)],Drink:t=>t<90?0:t<180?1:t<270?2:t<1260?3:t<1350?2:t<1440?1:0,Throw:t=>t<330?0:t<480?1:t<800?2:-1,Catch:t=>t<650?0:-1,Serve:t=>t<300?0:t<700?1:-1,Carry:()=>0,Pickup:t=>t<380?0:1,Note:t=>(t/140|0)%2,Wipe:t=>(t/170|0)%4,Pet:t=>t<130||t>2450?4:[0,1,2,3,2,1][(t/120|0)%6],
 Talk:t=>[0,1,0,2,1,0,2,0][(t/210|0)%8],Pour:t=>Math.min(4,(t/420|0)%9),Polish:t=>(t/230|0)%4,Cook:t=>(t/170|0)%4,Play:t=>(t/150|0)%2,Skate:t=>(t/140|0)%12,Dribble:t=>(t/95|0)%4,March:t=>(t/240|0)%2,Peek:()=>0,Leash:()=>0,Jog:()=>0};
// How far the back bends forward from the hips, how far the knees sink (as a part
// of the leg), and actions that last longer than the rest.
const BOW={Serve:.12,Pickup:.05,Wipe:.13,Pet:.34,Dribble:.06},SINK={Pet:.44},LASTS={Pet:2600};
// A crowd in motion needs many new pictures at once. Past PAINT milliseconds of
// painting in one frame, whoever is left keeps their last picture (old) for a
// moment, so the game never stutters to catch up.
const PAINT=4;let spent=0;
function sprite(p,back,flip,sit,step,e,blink,old){
 if(back)blink=false;
 const [c1,c2]=cols(p),L=p.look,key=[c1,c2,LOOK_KEYS.map(k=>L[k]).join(),L.num,L.shape,abbrOf(p),p.load||'',!!p.staff,!!p.skates,p.band||'',back,flip,sit,step,e,blink].join("|");let out=SP.get(key);if(out){SP.delete(key);SP.set(key,out);return out}
 if(old&&spent>PAINT)return old;const began=performance.now();
 // "Wave:2" is the third picture of a wave; a bare name is its best-looking one.
 let fr={Shoot:1,'High five':1}[e]||0;if(e.includes(":")){const q=e.split(":");e=q[0];fr=+q[1]}if(e==="Raise a glass"&&fr)e="Drink";
 const a=new Array(FW*FH).fill(null),r=Math.round,cl=(v,x,y)=>Math.max(x,Math.min(y,v)),C=FW/2,Z=shapeOf(L.shape);
 const P=(x,y,k)=>{x=r(x);y=r(y);if(x>=0&&y>=0&&x<FW&&y<FH&&k)a[y*FW+x]=k},at=(x,y)=>a[r(y)*FW+r(x)];
 const box=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,typeof k==="function"?k(i,j):k)};
 // One row of a rounded form: half-width h about c, lit from the left.
 const span=(y,h,k,c=C,o=0,s=1)=>{const x0=r(c-h),x1=r(c+h)-1;for(let x=x0;x<=x1;x++){const n=(x+.5-c)/Math.max(h,1),q=typeof k==="function"?k(x-c+.5,n):k;if(q)P(x,y,tone4(q,-n*.62+o,s))}};
 const pick=(k,auto)=>k==="auto"?auto:k==="team"?c1:k==="trim"?c2:PAL[k]||auto;
 const sk=SK[L.skin],hr=HR[L.hair],bh=L.beardc==="auto"?hr:HR[L.beardc]||hr,hat=L.hat,kit=p.staff?"staff":L.kit;
 const B1=kit==="gold"?PLAIN_TOP.gold:pick(L.topc,PLAIN_TOP[kit]||c1),B2=kit==="gold"?"#fff3b0":pick(L.trimc,c2);
 const H1=pick(L.hatc,PLAIN_HAT[hat]||c1),H2=L.hatc==="trim"?c1:c2;
 const G1=pick(L.legc,PLAIN_LEGS[L.legs]||c1),G2=pick(L.trimc,c2),F1=pick(L.shoec,PLAIN_SHOES[L.shoes]||c1);
 const W1=pick(L.paintc,c1),W2=c2,A1=pick(L.earsc,c1),N1=pick(L.neckc,c1),N2=L.neckc==="trim"?c1:c2,K1=pick(L.backc,["sling","batbag"].includes(L.back)?"#343843":L.back==="ballbag"?"#b9b3a4":c2),K2=K1===c2?c1:c2;
 /* measurements */
 const M=Z.muscle,W=Z.weight,rad=Math.PI/180;
 // step is which twelfth of a stride this is, plus 20 when starting or stopping
 // (half the swing) and 40 when running.
 const G0=e==="Skate"?GAITS.skate:e==="Jog"||step>40?GAITS.run:step?GAITS.walk:null,ph=e==="Skate"?fr/STEPS:((step-1)%20)/STEPS,amp=step%40>20?.5:1;
 const jointOf=q=>[onCurve(G0.hip,q)*amp*rad,onCurve(G0.knee,q)*amp*rad],JR=G0&&jointOf(ph),JL=G0&&jointOf(ph+.5);
 const LL=r(cl(36+Z.legs*1.2+Z.tall*1.4,25,47)),TL=r(cl(23+Z.tall*.6+M*.2,18,27)),sink=sit?0:r((SINK[e]||0)*LL*(e==="Pet"&&fr===4?.5:1)),SEG=(LL-6)/2,reachOf=([h,k])=>SEG*(Math.cos(h)+Math.cos(h-k)),fly=G0?.air?Math.max(0,Math.sin(((ph*2)%1-.76)/.24*Math.PI))*((ph*2)%1>.76?1:0)*G0.air*amp:0,HIP=G0?r(FY-6-Math.max(reachOf(JR),reachOf(JL))-fly):FY-LL+sink,SY=HIP-TL;
 const chest=cl(8.3+Z.shoulder*.5+M*.45+W*.36+Z.tall*.08,6.4,14.5),waist=cl(6.4+W*.9+M*.1+Z.tall*.06,5,14.5),hips=cl(6.9+W*.62+M*.1+Z.tall*.06,5.4,12.5);
 const mixn=(x,y,t)=>x+(y-x)*cl(t,0,1),half=t=>t<.14?chest*(.66+.34*Math.sqrt(t/.14)):t<.48?mixn(chest,(chest+waist)/2,(t-.1)/.38):t<.76?mixn((chest+waist)/2,waist,(t-.48)/.28):mixn(waist,hips,(t-.76)/.24);
 const bare=kit==="tank",AW=cl((4.3+M*.32+W*.18)*(bare?.9:1),3.6,7.2),AL=r(cl(26+Z.arms*.8+Z.tall*.8,19,34)),LW=cl(6.5+W*.5+M*.25,5,10.5);
 const NL=r(cl(3+Z.neck*.6,0,6)),NW=cl(3.1+M*.25+W*.18,2.4,5.4);
 const HD=HEADS[L.headsh]||HEADS.classic,rx=cl((7.4*(1+Z.hsize*.035)+Z.hwide*.32)*HD.w,6,10.5),HH=r(cl((16*(1+Z.hsize*.035)+Z.hlong*.5)*HD.h,13,21)),k=rx/11,chin=SY-NL-1,top=chin-HH+1,mid=top+HH/2,fs=back?0:Math.max(1,r(rx*.1));
 const nyOf=y=>(y-top+.5)/HH*2-1,se=n=>Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(n)),HD.top)),1/HD.top),chinW=cl(.52+Z.jaw*.085+HD.chin,.12,1);
 const skull=y=>{const n=nyOf(y);if(n<-1||n>1)return 0;if(n<0)return rx*se(n)*(1-HD.brow*Math.min(1,-n*2));let f=1-(1-chinW)*Math.pow(n,Math.max(1.2,2.7+Z.jaw*.25+HD.turn))+HD.cheek*Math.sin(Math.min(1,n*1.25)*Math.PI)+Math.max(0,Z.jaw)*.03*Math.sin(n*Math.PI);if(n>.84)f*=1-Math.pow((n-.84)/.16,2)*.24;return rx*f};
 const ew=cl(2+r(Z.eyes*.3),1,4),eh=cl(3+r(Z.eyes*.4),1,5),ey=r(top+HH*(.51-Z.eyey*.028)),gap=cl(rx*(.4+Z.gap*.045),ew/2+1.1,Math.max(ew/2+1.1,rx-ew/2-1));
 const ex0=r(C+fs-gap-ew/2),ex1=Math.max(ex0+ew+1,r(C+fs+gap*.88-ew/2)),by=Math.min(r(top+HH*.33),ey-3),mw=cl(4+r(Z.mouth*.6),1,7),my=Math.min(chin-2,Math.max(ey+eh+2,r(top+HH*.83)));
 const covers=["cap","backwards","beanie","bucket","cowboy","hardhat","tophat","helmet","classic","trucker","cuffed","striped","flat","trapper","camo","fedora","dome","script","rally","durag","batting","leather","foamball","foamhoop","straw"].includes(hat);
 /* clothes */
 const SLV={plain:.46,stripe:.46,number:.46,sleeves:.96,sash:.46,hoops:.46,varsity:.9,tux:.92,gold:.46,tank:0,hoodie:.9,flannel:.9,staff:.6,college:.92,crew:.92,football:.5,basketball:.4,satin:.92,windbreaker:.93,zip:.92,polo:.42,denim:.92,overshirt:.66,vest:.92,raglan:.72,bomber:.92,puffer:.92,henley:.92,blazer:.92,ringer:.46,baseball:.56,hockey:.93,ref:.46,shooting:.92,warmup:.93,pads:.3,rugby:.93}[kit],CREAM="#ebe2cd",sleeve=kit==="varsity"?CREAM:kit==="basketball"?sh(B1,-.42):kit==="vest"?"#8d9096":B1;
 const plaid=(x,y,k)=>{const v=((x%6)+6)%6<2,h=((y%6)+6)%6<2;return v&&h?sh(B2,-.1):v||h?blend(k,B2,.5):k};
 const cuff=(q,y,x)=>{if(kit==="flannel")return plaid(x,y,B1);if(kit==="football")return q>.2&&q<.27||q>.34&&q<.41?B2:B1;if(kit==="windbreaker")return q>.86?sh(B1,-.3):q>.4&&q<.5?CREAM:q>=.5?B2:B1;if(kit==="satin"&&q>SLV-.12)return r(q*AL)%2?B2:sh(B2,-.25);if(["crew","college","zip","vest","denim"].includes(kit)&&q>SLV-.09)return sh(sleeve,-.17);if(kit==="overshirt"&&q>SLV-.07)return sh(B1,.16);if(kit==="polo"&&q>SLV-.07)return B2;if(kit==="puffer")return r(q*AL)%5===4?sh(B1,-.3):r(q*AL)%5===0?sh(B1,.14):B1;if(kit==="hockey")return q>.5&&q<.76?q>.56&&q<.7?B2:CREAM:q>.86?sh(B1,-.2):B1;if(kit==="ref")return r(x*0+q*AL)%4<2?"#1d1c22":"#eee9dd";if(kit==="shooting")return q>.12&&q<.2||q>.26&&q<.34?B2:B1;if(kit==="warmup")return q>.86?sh(B1,-.2):q<.14?B2:B1;if(kit==="rugby")return q>.86?CREAM:r(q*AL)%10<5?B1:B2;if(kit==="pads")return CREAM;if(kit==="baseball"&&q>SLV-.1)return B2;if(["bomber","henley"].includes(kit)&&q>SLV-.09)return sh(B1,-.2);if(kit==="ringer"&&q>SLV-.12)return B2;if(["basketball","raglan"].includes(kit))return sleeve;if(kit==="sleeves"&&(q>.3&&q<.38||q>.46&&q<.54))return B2;if((kit==="varsity"||kit==="hoodie")&&q>SLV-.1)return kit==="hoodie"?sh(B1,-.14):B2;if(["number","stripe","hoops","sash","gold","plain"].includes(kit)&&q>SLV-.1)return B2;if(kit==="tux"&&q>SLV-.06)return"#f4f6ee";return sleeve};
 const limb=(y,c,h,q,hand)=>span(y,h,x=>q<SLV?cuff(q,y,x):hand?sh(sk,.04):sk,c,0,1);
 const armX=(s,j)=>C+s*(-Math.max(0,5-j)*.5+Math.max(chest,half(cl(j/TL,0,.8))+.4)+AW/2-(bare?1.5:.6));
 // Half the width of a tank top: straps near the shoulder, cut in for the arm, full by the ribs.
 const tankW=j=>kit==="basketball"?chest*Math.min(.98,.84+Math.max(0,j-5)*.05):j<6?chest*(.74-j*.012):chest*(.68+(j-5)*.085);
 // An arm hanging down; w swings it forward and back.
 const down=(s,w,ink)=>{const HX=armX(s,AL)+s*1.1+w*6,HY=SY+AL;held(HX,HY,s,"under");for(let j=0;j<AL;j++){const q=j/AL,h=AW/2*(j<1?.4:j<2?.66:j<3?.84:q<.36?1+Math.max(0,M)*.035:q<.82?1.2-q*.58:.8),c=armX(s,j)+s*Math.sin(Math.min(1,q*1.25)*Math.PI/2)*1.1+w*Math.pow(q,1.2)*6.4,y=SY+2+j;limb(y,c,h,q,q>.82);
   if(ink&&j>(bare?5:7))P(s<0?r(c+h):r(c-h)-1,y,INK)}held(HX,HY,s)};
 // An arm in the air: out from the shoulder to the elbow, then up to the hand.
 const up=(s,to,x)=>{const X=C+s*x,x0=armX(s,4),y0=SY+3+AW/2,ex=x0+s*AL*.24,ey=y0-AL*.12;tube([[x0,y0],[ex,ey],[X,to]],q=>AW/2*(q>.88?.94:1.04-.3*q),q=>q<SLV?cuff(q,r(y0+q*AL),r(x0)):q>.86?sh(sk,.06):sk,0,true);return[r(X),r(to)]};
 /* legs and shoes */
 const SOCK=["sneakers","hightops","runners","retro","canvas","skate","cleats","slidesocks"].includes(L.shoes);
 // The colour of a leg q of the way down, u across it (minus one to one).
 const legCol=(q,u,s=0)=>{const t=L.legs;if(q>=LEND)return t==="football"?q>.8?"#e4dfd2":sk:t==="knickers"?q>.8&&q<.86?CREAM:c1:t==="gym"&&q>.7&&SOCK?q<.76?G2:"#e4dfd2":q>.84&&SOCK?"#dcd6c8":sk;if(t==="football")return Math.abs(u-s*.6)<.22?G2:q>.7?sh(G1,-.2):G1;if(t==="tearaway")return u*(s||1)>.45&&u*(s||1)<.8?r(q*LL)%4===0?"#f4f6ee":G2:G1;if(t==="leggings")return q>.4&&q<.44?sh(G1,.2):G1;if(t==="knickers")return q>.68?sh(G1,-.2):Math.abs(u-s*.6)<.16?G2:G1;if(t==="track"&&Math.abs(u-s*.6)<.2)return G2;if(LEND<1&&q>LEND-.06)return G2;
  if(t==="jeans")return q>.965?sh(G1,.22):q>.1&&q<.62&&u>-.55&&u<.05?sh(G1,.07):q>.86&&q<.89?sh(G1,-.14):G1;if(t==="ripped"){if(q>.44&&q<.5&&u>-.5&&u<.5)return r(q*LL)%2?sk:sh(G1,.4);return q>.965?sh(G1,.25):G1}if(t==="cords")return((r(u*4)%2)+2)%2?sh(G1,-.12):G1;if(t==="camo"){const n=(Math.sin(q*21+u*2.2)+Math.sin(q*9-u*3+s*2));return n>.8?sh(G1,-.35):n<-.7?sh(G1,.2):G1}if(t==="board"&&Math.abs(q-.3)<.05)return G2;if(t==="slacks"&&Math.abs(u)<.16)return sh(G1,.1);
  if(t==="joggers")return q>.92?sh(G1,-.2):q>.8&&q<.83?sh(G1,-.1):G1;if(t==="cargo"&&q>.4&&q<.6&&(s?u*s>.05:u<.2))return q<.44?sh(G1,-.34):q>.57?sh(G1,-.24):sh(G1,-.08);return G1};
 const LEND={jeans:1,slacks:1,track:1,joggers:1,cargo:1,ripped:1,cords:1,camo:1,sweatshorts:.44,board:.52,wide:1,football:.74,knickers:.72,tearaway:1,leggings:1,shorts:.46,gym:.56,skirt:.02}[L.legs],leg0=Math.max(LW/2+.4,hips-LW/2);
 const shoe=(x,y,far)=>{if(p.skates){const h=Math.max(3.6,LW*.46),x0=r(x-h),w=r(h*2),K=far?"#c9ced8":"#f4f6ee";for(let j=0;j<8;j++)span(y-6+j,j>5?h+.6:h*.92,j===0?c1:K,x);if(!back)for(let j=0;j<4;j+=2)box(r(x),y-4+j,2,1,"#5b6478");box(x0+1,y+2,2,2,"#8f98a8");box(x0+w-3,y+2,2,2,"#8f98a8");box(x0-1,y+4,w+3,1,"#dfe6ee");return}
  const h=Math.max(3.2,LW*.47),dim=q=>far?sh(q,-.16):q,F=dim(F1),t=L.shoes,toe=back?0:2,x0=r(x-h),w=r(h*2)+toe,SOLE=dim("#d8d1c0");
  const upper=(rows,q=F)=>{for(let j=0;j<rows;j++)span(y-rows+j+1,h*(j<rows-1?.84:.94),q,x)};
  if(t==="hightops"){upper(4);if(!back)for(let j=1;j<5;j+=2)box(r(x),y-3+j,2,1,"#f4f6ee")}if(t==="boots"){upper(4);span(y-3,h*.84,sh(F,.2),x);if(!back)for(let j=0;j<4;j+=2)box(r(x),y-2+j,2,1,sh(F,-.45))}if(t==="western"){upper(6);if(!back){P(x,y-5,sh(F,-.4));box(r(x)-1,y-3,2,2,sh(F,.28))}}
  if(t==="slides"||t==="slidesocks"){const S_=t==="slides"?sk:"#e4dfd2";box(x0,y+1,w,2,(i)=>i>w-3?sh(S_,.08):S_);if(t==="slidesocks")upper(4,dim(S_));box(x0+1,y,w-3,2,F);box(x0-1,y+3,w+1,1,sh(F,-.35));return}
  // The body of the shoe: lit on top, darker toward the toe, over its sole.
  box(x0,y,w-(toe?2:0),1,sh(F,.12));box(x0,y+1,w,2,(i,j)=>j===0&&toe&&i===w-1?null:tone4(F,(w/2-i)/w*1.1-(j?.15:0)));
  if(t==="sneakers"){box(x0,y+3,w+(toe?1:0),1,SOLE);if(!back){box(r(x)-1,y+1,3,1,dim(c1));P(x0+w-1,y+2,sh(F,.4));P(r(x),y,sh(F,-.3))}else box(x0+1,y+1,2,1,dim(c1))}
  else if(t==="hightops")box(x0,y+2,w+(toe?1:0),2,(i,j)=>j?SOLE:"#f4f6ee");
  else if(t==="runners"){box(x0,y+2,w+(toe?1:0),2,(i,j)=>j?dim(sh(c1,-.1)):"#eee9dc");box(x0,y+1,2,1,dim(c1));if(!back){P(r(x),y+1,"#f4f6ee");P(r(x)+1,y,"#f4f6ee")}}
  else if(t==="retro"){box(x0,y,2,3,dim(c1));if(!back){box(x0+w-3,y+1,3,2,(i,j)=>!j&&i===2?null:dim(c1));P(r(x),y+1,dim(sh(c1,-.1)));P(r(x)-1,y+2,dim(sh(c1,-.1)))}box(x0,y+3,w+(toe?1:0),1,SOLE)}
  else if(t==="canvas"){if(!back){box(x0+w-2,y+1,2,2,(i,j)=>!j&&i?null:"#eee9dc");P(r(x),y,"#eee9dc");P(r(x)+1,y+1,"#eee9dc")}box(x0,y+3,w+(toe?1:0),1,"#eee9dc")}
  else if(t==="skate"){box(x0,y+2,w+(toe?1:0),2,(i,j)=>j?SOLE:"#eee9dc");if(!back)for(let i=0;i<3;i++)P(x0+2+i,y+(i<2?1:0),"#f4f6ee")}
  else if(t==="cleats"){box(x0,y+2,w+(toe?1:0),1,sh(F,.3));for(let i=0;i<w;i+=2)P(x0+i,y+3,"#1d1b20");if(!back)box(r(x)-1,y+1,3,1,dim(c1))}
  else if(t==="chelsea"){upper(3);if(!back)box(r(x),y-2,1,3,"#2a2422");box(x0,y+3,w,1,sh(F,-.6))}
  else{box(x0,y+3,w,1,sh(F,-.55));if(t==="western")box(x0+3,y+3,2,1,null)}};
 const leg=(s,fwd,lift,far)=>{const x0=C+s*leg0,fx=x0+fwd*7,fy=FY-4+r((back?-2:2)*fwd)-r(5*lift),n=fy-HIP;
  for(let j=0;j<n;j++){const q=j/n,x=x0+(fx-x0)*q+lift*3.4*Math.sin(q*Math.PI),cloth=q<LEND,h=LW/2*(1.08-.47*Math.min(1,q*1.08)+(L.legs==="wide"?.3*q:L.legs==="leggings"?-.12:0))*(cloth?1:.82)+(cloth&&LEND<1?.7+q*1.6:0);
   span(HIP+j,L.legs==="joggers"&&q>.9?h*.86:h,(dx,u)=>legCol(q,u,s),x,far?-.2:0)}
  shoe(fx,fy,far)};
 // A leg with a knee: both bones keep their length and the knee points forward.
 const bent=(s,fx,up,far,kx,ky)=>{const x0=C+s*leg0*.72,y0=HIP+2,x1=x0+fx,y1=FY-4-up,n=LL*.53,D=Math.hypot(x1-x0,y1-y0)||1,m=Math.min(D,n*1.98),o=Math.sqrt(Math.max(0,n*n-m*m/4)),X=kx??(x0+x1)/2+(y1-y0)/D*o,Y=ky??(y0+y1)/2-(x1-x0)/D*o,end=LEND;
  tube([[x0,y0],[X,Y],[x1,y1]],q=>q<end?LW/2*(1.04-.2*q)+(end<1?.4+q:0):LW/2*(.92-.2*q),(q,u)=>legCol(q,u,1),far?-.26:0,!far);shoe(x1,r(y1),far)};
 const stride=(far,a,b,c)=>{const end=LEND;tube([a,b,c],q=>q<end?LW/2*(1.04-.2*q)+(end<1?.4+q:0):LW/2*(.92-.2*q),(q,u)=>legCol(q,u,1),far?-.26:0,!far);shoe(c[0],r(c[1]),far)};
 const legs=()=>{for(let j=0;j<4;j++)span(HIP+j,hips,G1);
  const pair=(A,B)=>{if(back){B();A()}else{A();B()}};
  if(G0){const go=(s,[h,k])=>()=>{const x0=C+s*leg0*.72,y0=HIP+2,W=.78,D=(back?-1:1)*.3,kx=Math.sin(h)*SEG*W,fx=kx+Math.sin(h-k)*SEG*W,out=e==="Skate"&&h<0?-h*s*(s>0?34:14):0,up=s>0?out*.4:0;
    stride(s>0,[x0,y0],[x0+kx+out*.5,y0+Math.cos(h)*SEG+kx*D],[x0+fx+out,y0+(Math.cos(h)+Math.cos(h-k))*SEG+fx*D-up])};pair(go(1,JR),go(-1,JL))}
  else if(e==="Pet"&&fr<4){const x=C-leg0*.72;pair(()=>bent(1,7,0,true),()=>bent(-1,-12,-1,false,x+3,FY-4-LW*.2))}
  else if(sink)pair(()=>bent(1,3,0,true),()=>bent(-1,-3,0,false));
  else   {leg(1,back?0:.2,0,true);leg(-1,-.12,0,false);for(let j=4;j<LL-4;j++){const x=r(C)-(j%1);if(leg0-LW/2<1)P(x,HIP+j,sh(j/LL<LEND?G1:sk,-.42))}}
  if(L.legs==="skirt"){const n=r(LL*.42);for(let j=0;j<n;j++)span(HIP+j,hips+1+j*.42,(dx)=>j>n-3?G2:((r(dx)%4)+4)%4===0?sh(G1,-.22):G1)}};
 /* Sitting: thighs reach the way the fan faces, shins drop from the knee to the
    floor (or hang, on a bar stool) and the arms bend into the lap. sit is 1 on a
    chair, 2 on the couch, 3 at the bar; SEATED is how far the floor is below the hip. */
 const SEATED=[0,18,17,27][sit||0],fwdY=back?-.42:.42;
 // A bent round limb: each cell takes its shade from the nearest point of the line.
 const tube=(pts,hw,col,o=0,rim)=>{const seg=[];let len=0;for(let i=1;i<pts.length;i++){const[x0,y0]=pts[i-1],[x1,y1]=pts[i],n=Math.max(.01,Math.hypot(x1-x0,y1-y0));seg.push([x0,y0,x1-x0,y1-y0,n,len]);len+=n}
  let wide=0;for(let i=0;i<=40;i++)wide=Math.max(wide,hw(i/40));
  const m=LW+4,xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),far=(wide+2.5)**2,X0=r(Math.min(...xs)-m),X1=Math.max(...xs)+m,Y1=Math.max(...ys)+m;
  for(let y=r(Math.min(...ys)-m);y<=Y1;y++)for(let x=X0;x<=X1;x++){let d=far,q=0,dx=0,dy=0;
   for(let i=0;i<seg.length;i++){const S=seg[i],ax=x+.5-S[0],ay=y+.5-S[1];let t=(ax*S[2]+ay*S[3])/S[4]/S[4];t=t<0?0:t>1?1:t;const ex=ax-S[2]*t,ey=ay-S[3]*t,e=ex*ex+ey*ey;if(e<d){d=e;q=(S[5]+t*S[4])/len;dx=ex;dy=ey}}
   if(d===far)continue;d=Math.sqrt(d);
   const h=hw(q);if(d<=h){const k=col(q,dx/h,dy/h);if(k)P(x,y,tone4(k,-(dx*.5+dy*.75)/h+o))}else if(rim&&d<=h+1&&at(x,y))P(x,y,sh(at(x,y),-.45))}};
 const lapO=Math.min(leg0,hips*.62)*.86,TH=cl(LL*.4,8,15);
 const knee=s=>[C+s*lapO+TH*.84,HIP-1-(back?-1:1)*s*lapO*.42+TH*fwdY];
 const satLeg=(s,far)=>{const x0=C+s*lapO,y0=HIP-1-(back?-1:1)*s*lapO*.42,[kx,ky]=knee(s),n=Math.max(4,Math.min(LL*.5,SEATED-4)),fy=ky+n,end=L.legs==="skirt"?.4:LEND;
  // From behind, the shins are under the table or the bar.
  if(back){tube([[x0,y0],[mixn(x0,kx,.72),mixn(y0,ky,.72)]],()=>LW/2,()=>end>.3?G1:sk,far?-.3:0,!far);return}
  tube([[x0,y0],[kx,ky],[kx+1,fy]],q=>q<end?LW/2*(1.06-.24*q)+(end<1?.5+q:0):LW/2*(1-.3*q),(q,u)=>q<end&&end!==LEND?G1:legCol(q,u,1),far?-.3:0,!far);
  shoe(kx+1,fy,far)};
 const lap=()=>{const far=back?-1:1;satLeg(far,true);if(L.legs==="skirt"){const[ax,ay]=knee(-1),[bx,by1]=knee(1);tube([[C,HIP-1],[(ax+bx)/2-1,(ay+by1)/2]],()=>lapO+LW/2-.5,(q)=>q>.93?G2:(r(q*14)%4)===0?sh(G1,-.2):G1)}satLeg(-far,false);
  if(back)for(let j=0;j<5;j++)span(HIP-1+j,hips+1.4-j*j*.12,G1)};
 // Shoulder, elbow, then the hand on the thigh.
 const satArm=(s,part)=>{const x0=armX(s,5),y0=SY+3+AW/2,n=AL*.5,ex=x0+s*(back?.4:1.2),ey=y0+n-AW/2,[kx,ky]=knee(s),hx=back?ex+AL*.34:mixn(C+s*lapO,kx,.62),hy=back?ey-AL*.12:mixn(HIP,ky,.62)-LW/2-.5-(HAS&&s===iH?{football:6,basketball:9,helmet:8,megaphone:8,cowbell:7}[L.hold]||0:0);
  tube(part?[[x0,y0],[ex,ey]]:[[x0,y0],[ex,ey],[hx,hy]],q=>AW/2*(q>.86&&!part?.94:1.04-.3*q),(q)=>{const v=part?q*.5:q;return v<SLV?cuff(v,r(y0+v*AL),r(x0)):v>.84?sh(sk,.06):sk},0,true);if(!part&&!back)held(hx,hy,s,"sit",[.9,.55])};
 /* the top */
 const HOOD=kit==="hoodie"||kit==="college",OPEN=["overshirt","denim"].includes(kit),TEE="#dcd6c8";
 const torso=()=>{
  for(let j=0;j<TL+(kit==="tux"?0:1);j++){const t=Math.min(.999,j/TL),h=half(t),y=SY+j;if(kit==="tank"||kit==="basketball"){span(y,h,kit==="tank"?sk:sleeve);span(y,Math.min(h,tankW(j)),(dx,u)=>kit==="basketball"&&j>8&&Math.abs(u)>.86?sh(B1,-.3):B1)}
   else span(y,h,(dx,u)=>{
    if(kit==="stripe"&&!back&&j>=TL*.34&&j<TL*.56)return j<TL*.38||j>=TL*.52?sh(B2,-.12):B2;
    if(kit==="hoops"&&j>3&&(j-4)%6<3)return B2;
    if(kit==="sash"&&!back&&Math.abs(dx-(j-TL*.5)*.8)<3)return B2;if(kit==="sash"&&back&&Math.abs(dx+(j-TL*.5)*.8)<3)return B2;
    if(kit==="flannel")return plaid(dx+50,j,B1);
    if(["varsity","satin"].includes(kit)&&j>TL-4)return j%2?B2:sh(B2,-.25);if(["hoodie","college","crew"].includes(kit)&&j>TL-3)return sh(B1,-.17);
    if(kit==="football")return j<3&&Math.abs(u)>.62?B2:Math.abs(u)>.86&&j>TL*.4?sh(B1,-.3):B1;
    if(kit==="satin")return j<TL*.3?B2:j<TL*.36?CREAM:B1;
    if(kit==="windbreaker"){const v=j-Math.abs(dx)*.55;return j>TL-2?sh(B1,-.3):v<TL*.2?B1:v<TL*.32?CREAM:v<TL*.56?B2:sh(B1,-.08)}
    if(kit==="puffer")return j>TL-2?sh(B1,-.35):j%5===4?sh(B1,-.3):j%5===0?sh(B1,.14):B1;if(kit==="bomber"&&j>TL-4)return j%2?sh(B1,-.3):sh(B1,-.16);
    if(kit==="ref")return j>TL-3?"#1d1c22":((r(dx+40)%4)+4)%4<2?"#1d1c22":"#eee9dd";
    if(kit==="baseball")return j>TL-2?sh(CREAM,-.14):!back&&Math.abs(Math.abs(dx-.5)-1)<.6?B2:((r(dx)%4)+4)%4===0?blend(CREAM,B1,.45):CREAM;
    if(kit==="hockey")return j<4?B2:j>TL*.7&&j<TL*.92?j<TL*.75||j>TL*.87?CREAM:B2:B1;
    if(kit==="shooting")return Math.abs(u)>.8?B2:j>TL-3?B2:B1;if(kit==="warmup")return Math.abs(u)>.84?B2:j<TL*.2?B2:j<TL*.26?CREAM:j>TL-3?sh(B1,-.2):B1;
    if(kit==="rugby")return j%10<5?B1:B2;if(kit==="pads")return j<TL*.46?j===r(TL*.46)-1?sh(CREAM,-.35):!back&&Math.abs(dx-.5)<1?sh(CREAM,-.4):CREAM:j>TL-2?sh(B1,-.2):B1;
    if(kit==="blazer"&&!back){const w=j<TL*.55?4.2*(1-j/(TL*.62)):0;if(Math.abs(dx-.5)<w)return Math.abs(dx-.5)<1?B2:"#e9e6dd";if(Math.abs(dx-.5)<w+1.4&&w)return sh(B1,.14)}
    if(kit==="raglan")return Math.abs(u)>.94-j*.1&&j<8?B1:j>TL-2?sh(CREAM,-.12):CREAM;
    if(kit==="vest")return j>TL-2?sh(B1,-.35):j%5===4?sh(B1,-.3):j%5===0?sh(B1,.14):B1;
    if(kit==="zip"&&j<5)return sh(B1,-.1);if(kit==="denim"&&(j===TL-2||j===r(TL*.24)))return sh(B1,-.22);
    if(OPEN&&!back&&Math.abs(dx-.5)<(kit==="denim"?2:3.4)-(j<5?0:.4))return TEE;
    if(!["tux","staff","flannel","denim","overshirt","polo","zip","bomber","puffer","henley","blazer","ref","baseball","hockey","shooting","warmup","pads","rugby"].includes(kit)&&j>TL-2)return B2;return B1})}
  // Folds, so cloth never reads as a flat block.
  [[-.5,.62,3],[.42,.7,4],[.1,.86,3]].forEach(([u,t,n])=>{for(let i=0;i<n;i++){const x=C+u*half(t)+i,y=SY+r(TL*t)-(i>>1),q=at(x,y);if(q)P(x,y,sh(q,-.13))}});
  if(M>1&&!HOOD&&!["tux","vest","satin","windbreaker","varsity"].includes(kit))for(let i=0;i<chest*.7;i++){const y=SY+r(TL*.34)+(i<2?1:0);[-1,1].forEach(s=>{const x=C+s*(1.5+i),q=at(x,y);if(q)P(x,y,sh(q,-.16))})}
  if(back){if(HOOD){for(let j=0;j<9;j++)span(SY-1+j,(7-Math.abs(j-2)*.7)*Math.max(.8,NW/3.6),sh(B1,j>6?-.3:-.08))}else for(let i=-4;i<4;i++)P(C+i,SY,["plain","varsity","satin","staff","flannel","raglan","football"].includes(kit)?B2:sh(B1,-.15));if(kit==="denim")for(let j=6;j<TL-2;j++)[-1,1].forEach(s=>P(C+s*(chest*.45-j*.05),SY+j,sh(B1,-.2)));return}
  const V=(n,h,rim)=>{for(let j=0;j<n;j++){const w=h*(1-j/n);for(let x=r(C-w);x<r(C+w);x++)P(x,SY+j,j<2?sh(sk,-.2):sk);if(rim){P(r(C-w)-1,SY+j,rim);P(r(C+w),SY+j,rim)}}if(rim)box(C-1,SY+n,2,1,rim)};
  const nw=Math.max(4,NW+.6);
  if(["number","stripe","hoops","sash","gold","sleeves"].includes(kit))V(5,nw);if(kit==="football")V(5,nw,B2);
  if(kit==="tank"||kit==="basketball"){V(kit==="tank"?6:5,nw);if(kit==="basketball")for(let x=r(C-nw+1);x<r(C+nw-1);x++)P(x,SY,sleeve);for(let j=1;j<9;j++){const h=Math.min(half(j/TL),tankW(j));P(r(C-h),SY+j,B2);P(r(C+h)-1,SY+j,B2)}}
  if(kit==="plain"){for(let j=0;j<3;j++)for(let x=r(C-nw+j);x<r(C+nw-j);x++)P(x,SY+j,j<2?sh(sk,-.2):B2)}
  if(kit==="flannel"){V(7,nw,sh(B1,.2));for(let j=8;j<TL;j++)P(C,SY+j,sh(B1,-.4));for(let j=10;j<TL;j+=4)P(C+1,SY+j,"#f4f6ee")}
  if(kit==="crew"||kit==="raglan")for(let j=0;j<3;j++){const h=nw-j*.7;for(let x=r(C-h);x<r(C+h);x++)P(x,SY+j,j<1?sh(sk,-.2):kit==="raglan"?B1:sh(B1,-.2))}
  if(HOOD){for(let j=-2;j<4;j++)span(SY+j,Math.min(chest*.8,nw+2.6-Math.abs(j)*.6),sh(B1,-.1));for(let j=-2;j<2;j++)span(SY+j,nw-1-Math.max(0,j),sh(B1,-.45));[-2,1].forEach(x=>{for(let j=3;j<(kit==="college"?6:9);j++)P(C+x,SY+j,"#e9e4d8")});const pw=r(waist*.62),py=SY+r(TL*.64);for(let j=0;j<TL*.24;j++){P(C-pw+Math.max(0,3-j),py+j,sh(B1,-.32));P(C+pw-1-Math.max(0,3-j),py+j,sh(B1,-.32))}box(C-pw+3,py,pw*2-6,1,sh(B1,-.32))}
  if(kit==="varsity"||kit==="satin"){for(let j=0;j<4;j++){span(SY+j-1,nw+1.5-j*.4,j%2?B2:sh(B2,-.25));span(SY+j-1,nw-1-j,j<2?sh(sk,-.2):TEE)}for(let j=3;j<TL-3;j++)P(C,SY+j,sh(B1,-.45));for(let j=5;j<TL-3;j+=4)P(C+1,SY+j,CREAM);[-1,1].forEach(s=>{for(let i=0;i<3;i++)P(C+s*(waist*.52+i*.4),SY+r(TL*.62)+i,sh(B1,-.4))})}
  if(kit==="windbreaker"||kit==="vest"||kit==="zip"){const n=kit==="zip"?9:TL;if(kit==="vest"){V(4,nw,sh(B1,-.2));box(C-2,SY,4,3,(i,j)=>j?"#8d9096":sh(sk,-.2))}for(let j=-2;j<3;j++){span(SY+j,nw+.8-Math.max(0,j)*.7,kit==="windbreaker"?B1:sh(B1,-.08));if(j<1||kit==="zip")for(let x=r(C-(2-j*.4));x<C+(2-j*.4);x++)P(x,SY+j,j<0?sh(sk,-.25):TEE)}for(let j=2;j<n;j++)P(C,SY+j,sh(B1,-.45));P(C,SY+(kit==="zip"?9:4),CREAM)}
  if(kit==="ringer"||kit==="henley"||kit==="shooting"){const q=kit==="ringer"?B2:sh(B1,-.2);for(let j=0;j<3;j++){const h=nw-j*.7;for(let x=r(C-h);x<r(C+h);x++)P(x,SY+j,j<1?sh(sk,-.2):q)}if(kit==="henley"){for(let j=3;j<9;j++)P(C,SY+j,sh(B1,-.25));P(C,SY+4,CREAM);P(C,SY+7,CREAM)}}
  if(kit==="baseball"){V(4,nw-.4);for(let j=5;j<TL-2;j+=4)P(C,SY+j,sh(CREAM,-.45))}if(kit==="hockey"){V(5,nw-.4,CREAM);box(C-1,SY+4,2,1,CREAM);P(C-1,SY+6,CREAM);P(C+1,SY+7,CREAM)}
  if(kit==="ref"||kit==="rugby"){V(4,nw-.4);[-1,1].forEach(s=>{for(let j=0;j<4;j++)box(C+s*(nw-.6-j*.7)-1,SY-1+j,2,1,kit==="ref"?"#1d1c22":CREAM)});if(kit==="ref")box(C-chest*.66,SY+r(TL*.34),3,4,(i,j)=>j?"#eee9dd":"#1d1c22")}
  if(kit==="warmup"){for(let j=-2;j<3;j++){span(SY+j,nw+.8-Math.max(0,j)*.7,sh(B2,-.08));if(j<1)for(let x=r(C-2);x<C+2;x++)P(x,SY+j,j<0?sh(sk,-.25):TEE)}for(let j=2;j<TL;j++)P(C,SY+j,CREAM)}
  if(kit==="pads"){V(4,nw,sh(CREAM,-.3));[-1,1].forEach(s=>{box(C+s*chest*.55-1,SY+5,2,2,sh(CREAM,-.3))})}
  if(kit==="blazer"){for(let j=r(TL*.55);j<TL;j++)P(C,SY+j,sh(B1,-.4));P(C+1,SY+r(TL*.62),"#c9a24a");box(C-chest*.7,SY+r(TL*.34),3,1,CREAM);[-1,1].forEach(s=>box(C+s*waist*.55-1,SY+r(TL*.72),3,1,sh(B1,-.3)))}
  if(kit==="bomber"||kit==="puffer"){V(4,nw,sh(B1,-.2));box(C-2,SY+1,4,2,TEE);if(kit!=="bomber")[-1,1].forEach(s=>{for(let j=0;j<4;j++)box(C+s*(nw-j*.5)-1,SY-2+j,2,1,kit==="puffer"?sh(B1,.08):sh(B1,-.15))});else for(let j=0;j<2;j++){span(SY-1+j,nw+1,sh(B1,-.25));span(SY-1+j,nw-1,sh(sk,-.2))}for(let j=4;j<TL-1;j++)P(C,SY+j,kit==="bomber"?"#c9a24a":sh(B1,-.45))}
  if(kit==="polo"){V(5,nw-.4);[-1,1].forEach(s=>{for(let j=0;j<4;j++)box(C+s*(nw-.6-j*.7)-1,SY-1+j,2,1,B2)});for(let j=5;j<9;j++)P(C,SY+j,sh(B1,-.35));P(C,SY+6,CREAM)}
  if(OPEN){V(3,nw-.6);[-1,1].forEach(s=>{for(let j=0;j<TL;j++)P(C+(s<0?-1:0)+s*((kit==="denim"?2:3.2)),SY+j,sh(B1,-.35));for(let j=0;j<5;j++)box(C+s*(nw-j*.35)-1,SY-1+j,2,1,sh(B1,.12));if(kit==="denim"){box(C+s*chest*.6-2,SY+r(TL*.3),4,4,(i,j)=>j===0?sh(B1,-.3):j===1&&i===1?"#c9a24a":sh(B1,-.06))}else box(C+s*chest*.62-1,SY+r(TL*.34),3,1,sh(B1,-.3))})}
  if(kit==="tux"){for(let j=0;j<TL*.72;j++){const w=5.4*(1-j/(TL*.8));for(let x=r(C-w);x<r(C+w);x++)P(x,SY+j,x<C-w+1?"#d9dce4":"#f7f8fb");P(r(C-w)-1,SY+j,sh(B1,.16));P(r(C-w)-2,SY+j,sh(B1,.1));P(r(C+w),SY+j,sh(B1,.16));P(r(C+w)+1,SY+j,sh(B1,.1))}box(C-4,SY+1,3,4,B2);box(C+1,SY+1,3,4,sh(B2,-.15));box(C-1,SY+2,2,2,sh(B2,-.3));for(let j=8;j<TL*.6;j+=3)P(C,SY+j,"#23273a");box(C-chest*.7,SY+r(TL*.3),3,2,c1);for(let j=r(TL*.72);j<TL;j++)P(C,SY+j,sh(B1,-.5))}
  if(kit==="staff"){for(let j=0;j<4;j++)span(SY+j,nw-j,sh(sk,-.12));for(let j=5;j<TL+1;j++)span(SY+j,chest*.62+(j>9?1.5:0),c2);[-1,1].forEach(s=>{for(let j=0;j<6;j++)P(C+s*(chest*.62-1),SY+j,sh(c2,-.15))});box(C-4,SY+r(TL*.6),8,5,(i,j)=>j===0||i===0||i===7||j===4?sh(c2,-.35):null)}};
 // Numbers are drawn for the eye, so they are never mirrored.
 // A jacket or a college hoodie carries the team's short name, a varsity jacket its first letter.
 const word=abbrOf(p),says=!word?"":!back?({college:word,varsity:word[0],crew:word,ringer:word,hockey:word[0],warmup:word[0]})[kit]||"":["satin","varsity"].includes(kit)?word:"";
 const clear=(q,on)=>readsOn(q,on)>=3.2?q:readsOn(CREAM,on)>readsOn("#1d1b20",on)?"#f1ece0":"#1d1b20";
 const digits=()=>{if(!back&&(["medal","lanyard","bigchain"].includes(L.neck)&&says||sit&&["sign","pennant","basketball","trophy","helmet","megaphone"].includes(L.hold)))return;const numbered=["number","gold","tank","football","basketball",...(back?["plain","stripe","hoops","sash","baseball","hockey"]:["hockey","shooting"])].includes(kit);if(p.staff||back&&["pack","batbag","ballbag","flag"].includes(L.back)||!says&&!numbered)return;const s=says&&says.length>1&&[...says].reduce((n,q)=>n+(LET[q]||LET.X).length/5+1,-1)>chest*2-2.5?says[0]:says||String(L.num),one=says&&(kit==="varsity"||kit==="warmup")&&!back,z=says?s.length===1&&!one?2:1:TL>=18&&half(.5)*2>=(s.length>1?14:8)?2:1,wide=q=>says?(LET[q]||LET.X).length/5:3,w=([...s].reduce((n,q)=>n+wide(q)+1,-1))*z,at0=one?C-chest*.52:C,y=SY+r(TL*(says?(one?.26:back?.42:.36):back?.28:.34)),k=kit==="gold"?"#7a5200":clear(B2,kit==="baseball"?CREAM:B1),cells=[];let px=0;[...s].forEach(ch=>{const b=says?LET[ch]||LET.X:DIG[+ch],n=wide(ch);[...b].forEach((q,i)=>{if(q==="1")for(let j=0;j<z*z;j++)cells.push([r(at0-w/2)+(px+i%n)*z+j%z,y+(i/n|0)*z+(j/z|0)])});px+=n+1});
  const mir=x=>flip?FW-1-x:x;if(z>1)cells.forEach(([x,yy])=>P(mir(x+1),yy+1,sh(B1,-.45)));cells.forEach(([x,yy])=>P(mir(x),yy,k))};
 /* what goes on the back */
 const cape=()=>{const n=FY-SY-(sit?18:9),w=chest+AW*.75;for(let j=0;j<n;j++){const t=j/n;span(SY+1+j,back?mixn(chest*.8,w+3,t*2.4):w+1+t*4,(dx)=>{const f=((r(dx+t*3)%7)+7)%7;return j>n-3?K2:f===0?sh(K1,-.28):f===1?sh(K1,-.14):K1},C,back?0:-.4)}if(back)box(C-5,SY,10,2,K2)};
 const wings=()=>{[-1,1].forEach(s=>{for(let f=0;f<5;f++){const n=17-f*2.4;for(let i=0;i<n;i++){const x=C+s*(chest*.4+i*1.15+3),y=SY+3+f*4-Math.sin(i/n*2.2)*9+(i>n-3?2:0);box(x,y,2,5-(f>3?1:0),(a1,j)=>L.backc!=="auto"?(j>3?sh(K1,-.25):j===0?sh(K1,.3):K1):j>3?"#b9c3d8":j===0?"#ffffff":"#eef2f9")}}})};
 const sling=()=>{for(let j=0;j<TL;j++){const u=(j/TL-.42)*2*(back?-1:1);box(C+u*chest*.86-1,SY+j,2,1,i=>i?sh(K1,-.35):sh(K1,-.12))}if(back&&L.back==="sling")for(let j=0;j<8;j++)span(SY+r(TL*.45)+j,j<1||j>6?4:5,j===3?sh(K1,-.35):K1)};
 // A team flag worn over the shoulders: two bands and a knot in front.
 const flag=()=>{const n=TL+10;if(back){for(let j=0;j<n;j++)span(SY+1+j,chest+AW*.6-(j<2?2:0)-(j>n-3?1:0),dx=>j>n*.36&&j<n*.64?K2:((r(dx)%7)+7)%7===0?sh(K1,-.2):K1)}else{for(let j=0;j<7;j++)[-1,1].forEach(s=>box(C+s*(chest*.9-j*1.05)-1,SY+j,3,2,(q,n)=>n?sh(K1,-.3):K1));box(C-2,SY+6,4,3,sh(K1,-.12))}};
 const pack=()=>{if(back){const w=r(cl(chest*.82,6,13)),h=r(TL*.86);for(let j=0;j<h;j++)span(SY+2+j,j<2||j>h-2?w-1.5:w,K1);for(let j=0;j<h*.36;j++)span(SY+2+r(h*.54)+j,w*.68,sh(K1,-.16));box(C-w*.68,SY+2+r(h*.54),r(w*1.36),1,K2);box(C-w+1,SY+2+r(h*.3),w*2-2,1,sh(K1,-.35));box(C-2,SY,4,2,sh(K1,-.35))}else[-1,1].forEach(s=>{for(let j=0;j<TL*.7;j++)box(C+s*(chest*.62)-1,SY+j,2,1,(i)=>i?sh(K1,-.35):sh(K1,-.1))})};
 /* hair */
// Each cut: how far it stands off the sides and the top, where the hairline sits,
 // how far down the sides it goes and how wide the face opening is.
 const S=L.style,long=["long","locs","bangs","wavy","ringlets"].includes(S)||S==="mullet"&&back||S==="shoulder",curly=["curls","afro","ringlets","fade","puffs","twists"].includes(S),shorn=["buzz","mohawk","fade","topknot"].includes(S);
 const HS={buzz:[0,0,-.4,.02,.86],short:[1,2,-.32,.14,.83],spiky:[1.4,2,-.3,.16,.83],curls:[2.6,3.4,-.24,.22,.8],afro:[7,8,-.32,.42,.88],long:[1.8,2,-.4,9,.78],bob:[2.6,2,-.2,.92,.76],pony:[.8,1,-.42,.08,.86],bun:[.8,1,-.42,.08,.86],mohawk:[0,0,-.42,.02,.88],locs:[2.2,2.4,-.3,9,.78],
  fade:[0,0,-.4,.04,.88],pomp:[.4,1,-.44,.12,.85],part:[1.2,2.6,-.36,.14,.83],slick:[.8,1.6,-.44,.12,.85],topknot:[0,.6,-.44,.04,.88],mullet:[1.4,2.2,-.3,.2,.82],shag:[2.6,2.8,-.18,.5,.76],bowl:[2.2,2.2,-.12,.16,.95],receding:[.8,.2,-.84,.24,.8],cornrows:[.2,.6,-.46,.06,.88],puffs:[.3,.6,-.46,.06,.88],pigtails:[1,1.4,-.4,.1,.86],braids:[1,1.4,-.42,.1,.84],bangs:[2,2,-.1,9,.84],wavy:[3,2.4,-.4,9,.78],ringlets:[4,3.4,-.3,9,.78],crew:[0,1.3,-.4,.1,.87],temples:[.7,1.7,-.36,.2,.84],waves:[0,.5,-.42,.06,.9],twists:[.6,2.6,-.32,.08,.86],pixie:[1.2,1.8,-.2,.3,.8],shoulder:[1.9,1.9,-.36,9,.8],lowbun:[.7,.9,-.4,.3,.85],lowpony:[.7,.9,-.4,.3,.85]}[S];
 const gloss=(u,v,q,x,y)=>{let l=-(u*.62+v*.6);
  if(curly){const t=(x*5+y*3+((x*y)>>2))%7;l+=t===0?-.5:t===3?.32:0}
  else if(S==="locs"){if(((x%4)+4)%4===0)l-=.6;else if(y%5===0)l-=.22}
  else if(S==="cornrows"){const m=(((r(back?x-C:x-C-fs+(y-top)*.25))%4)+4)%4;if(m===0)return blend(sk,q,.35);l+=m===2&&y%2?.3:-.1}
  else if(S==="slick"||S==="pomp"){if((x+(y>>1))%4===0)l-=.32;if(v<-.5&&v>-.78&&u<.3)l+=.35}
  else if(S==="waves"){if((r(Math.hypot(x-C,(y-top)*1.1))+99)%3===0)l-=.45}
  else if(S==="twists"){if((x+(y>>1))%3===0)l-=.6;else if(y%3===0)l+=.25}
  else if(S==="wavy"){const m=(x+Math.round(Math.sin(y*.55)*1.6)+99)%5;l+=m===0?-.4:m===2?.18:0}
  else{if((x*7+(y>>3)*5)%9===0)l-=.3;if(v>-.72&&v<-.5&&u<.35&&u>-.75)l+=.3}
  if((S==="braids"||S==="pigtails")&&v<-.3&&Math.abs(x+.5-C-(back?0:fs))<.7)l-=.7;if(S==="part"&&!back&&v<-.4&&Math.abs(u+.42)<.05)return blend(sk,q,.4);
  if(S==="temples"&&v>-.34&&Math.abs(u)>.5)q=blend(q,"#c9ccd2",.62);return tone4(q,l,1.35)};
 // A ball of hair: buns and puffs.
 const ball=(X,Y,R0)=>{for(let y=-r(R0);y<=r(R0);y++)for(let x=-r(R0);x<=r(R0);x++)if(x*x+y*y<=R0*R0+1&&!(curly&&x*x+y*y>R0*R0-R0&&(x*3+y*5)%4===0))P(X+x,Y+y,tone4(hr,-(x*.6+y*.6)/R0+((curly?(x*5+y*3+((x*y)>>2))%5:(x+y)%4)===0?-.3:0),1.3))};
 const hairAt=()=>{if(!HS)return;let[xx,yy,line,side,sw]=HS;const big=["afro","curls","ringlets"].includes(S);xx*=k;yy*=k;if(covers){yy=0;xx=big?xx*.7:Math.min(xx,1)}
  const q=shorn?blend(hr,sk,.3):hr,end=long?chin+r(HH*({shoulder:.2,long:.42,bangs:.42,wavy:.5,ringlets:.4,mullet:.34}[S]||.3)):top+r((back?Math.max(side,.7):side)*HH/2+HH/2),y0=r(top-yy);
  for(let y=y0;y<=end;y++){const v=nyOf(y),n=(y-mid)/(mid-y0),H=(n<0?(rx+xx)*(S==="afro"?Math.sqrt(Math.max(0,1-n*n)):Math.max(se(n),skull(y)/(rx+xx))):long||S==="bob"||S==="shag"||big?(rx+xx)*(long?1-.1*Math.max(0,n)/(1+HH*.012)-(y>end-5?(y-end+5)*.035:0):1)*(big&&!long?Math.sqrt(Math.max(0,1-n*n*.55)):1):Math.min(rx,skull(y)+.6)+xx*.6)+(S==="wavy"&&n>0?Math.sin(y*.6)*1.1:S==="ringlets"&&n>0?(y>>1)%2:0);
   if(covers&&y<by-1)continue;
   for(let x=r(C-H);x<=r(C+H)-1;x++){const u=(x+.5-C-fs)/rx,uu=(x+.5-C)/rx;
    if(!back){let ln=line;if(S==="short"||S==="mullet")ln-=.2*Math.cos((u+.35)*2.4)-.1;if(S==="pixie")ln+=.3*(u+.5);if(S==="shoulder")ln+=Math.abs(u+.3)*.5-.16;if(S==="lowbun"||S==="lowpony")ln+=Math.abs(u+.25)*.42-.12;if(S==="temples")ln-=.14*Math.cos((u+.4)*2)-.06;if(S==="spiky")ln+=[0,.12,.22,.1][((x%4)+4)%4]-.06;if(S==="long"||S==="wavy"||S==="ringlets")ln+=Math.abs(u+.12)*.5-.18;if(["pony","bun","pigtails","topknot","puffs"].includes(S))ln+=u*u*.3-.08;if(S==="curls")ln+=((x>>1)%2)*.1;
     if(S==="part")ln+=u<-.42?-.06:.26-(u+.42)*.34;if(S==="slick"||S==="receding")ln+=.12-Math.abs(u)*(S==="slick"?.34:.1);if(S==="shag")ln+=[.02,.16,.24,.1,-.04][((x%5)+5)%5];if(S==="braids")ln+=Math.abs(u)*.42-.16;
     const edge=sw+(v>0?.04:0);if(v>ln&&u>-edge&&u<edge-.06)continue}
    if(!long&&S!=="bob"&&S!=="shag"&&v>side&&!back)continue;
    if(S==="shag"&&y>end-3&&(x*3)%5<y-end+3)continue;
    if((big||S==="shag")&&(x===r(C-H)||x===r(C+H)-1)&&y%3===0)continue;
    P(x,y,shorn&&S!=="buzz"&&v>-.2?blend(gloss(uu,Math.min(1,v),q,x,y),sk,cl((v+.2)*1.2,0,.5)):gloss(uu,Math.min(1,v),q,x,y))}}
  if(S==="pigtails"||S==="braids")[-1,1].forEach(s=>lock(s,S==="braids"));if(S==="cornrows")[-1.5,-.5,.5,1.5].forEach(s=>back&&lock(s,true));
  if(covers)return S==="pony"?tail():S==="lowpony"?back?tailAt(top+HH*.62,C):tailAt(top+HH*.7,C-rx*.95):S==="lowbun"?back?ball(C,top+HH*.78,3*k+.6):ball(C-rx*.98,top+HH*.74,3*k):0;
  if(S==="spiky")for(let x=r(C-rx*.92);x<C+rx*.92;x++){const u=(x-C)/rx,h=[1,3,5,6,4,2][(((x-r(C))%6)+6)%6]*k*(1-u*u*.6),b=r(mid-(mid-y0)*se(0)*Math.pow(1-Math.pow(Math.abs(u)*rx/(rx+xx),2.4),1/2.4));for(let j=0;j<h;j++)P(x-(j>2?1:0),b-j,tone4(hr,j>h-2?.7:-u*.6+.1,1.3))}
  if(S==="mohawk"){const h=r(9*k);for(let y=r(top-h);y<(back?mid+HH*.2:top+HH*.3);y++)for(let x=r(C+fs-rx*.2);x<r(C+fs+rx*.2);x++){if(y<top-h+2&&(x+y)%3===0)continue;P(x,y,tone4(hr,-(x-C-fs)/(rx*.3)*.6+(y%4===0?-.3:0),1.3))}}
  // A flat-topped block, a rolled-up front, and hair tied up on the crown.
  if(S==="fade"){const h=r(6.4*k),b=r(top+HH*.24);for(let y=r(top)-h;y<b;y++){const e=y-r(top)+h,w=rx*(e<1?.82:e<2?.9:.94);for(let x=r(C-w);x<=r(C+w)-1;x++){P(x,y,gloss((x-C)/rx,e/(h+6)*1.3-.75,hr,x,y))}}}
  if(S==="pomp"){const h=6.5*k;for(let x=r(C-rx*.88);x<C+rx*.96;x++){const u=(x+.5-C)/rx,H=h*Math.pow(Math.max(0,Math.sin((u+1.02)/2.06*Math.PI)),.75)*(.84+u*.3),b=r(top+HH*(.24+u*u*.05));for(let y=r(top-H);y<(back?r(top+HH*.42):b);y++){const v=(y-top+H)/(b-top+H);P(x,y,tone4(hr,v<.2?.7:v>.82?-.7:-(u*.5+(v-.4)*.6)+((x+r(y*.7))%4===0?-.3:0),1.3))}}}
  if(S==="topknot"){for(let y=r(top-1.6*k);y<top+HH*.24;y++){const w=(y<top?rx*.55+(y-top+1.6*k)*2:Math.min(skull(y),rx*.84));for(let x=r(C-w);x<C+w;x++)P(x,y,tone4(hr,-(x-C)/rx*.6+((x+y)%4===0?-.3:.1),1.3))}ball(C-(back?0:1),top-4.6*k,3.9*k);box(C-2.4*k,top-1.6*k,r(4.6*k),1,c2)}
  if(S==="lowbun"){const R0=r(3.6*k+.6);if(back)ball(C,top+HH*.78,R0);else ball(C-rx*.98,top+HH*.74,R0*.8)}if(S==="twists")for(let x=r(C-rx*.86);x<C+rx*.86;x+=2){const u=(x-C)/rx,b=r(top-yy+u*u*3);P(x,b-1,tone4(hr,-u*.6,1.3));if(x%4===0)P(x,b-2,tone4(hr,.2-u*.6,1.3))}
  if(S==="lowpony")(back?tailAt(top+HH*.62,C):tailAt(top+HH*.7,C-rx*.95));
  if(S==="bun"){const R0=r(5*k);ball(C,top-R0*.55,R0);if(!back)box(C-R0*.7,top+R0*.4,r(R0*1.4),1,sh(hr,-.35))}
  if(S==="puffs")[-1,1].forEach(s=>{ball(C+s*rx*.86,top+HH*.04,6.2*k);box(C+s*rx*.6-1,top+HH*.18,3,2,c2)});
  if(S==="pony")tail()};
 // One gathered lock hanging beside the head, loose or braided, tied in your colour.
 const lock=(s,braid)=>{const n=r(HH*(Math.abs(s)!==1?.5:braid?1.02:.8)),X=C+s*(Math.abs(s)===1?rx+(braid?-.4:1.6*k):rx*.5),y0=r(top+HH*(Math.abs(s)===1?.5:.72));for(let j=0;j<n;j++){const t=j/n,h=braid?(1.9+(j%4<2?.5:-.2))*k*(1-t*.2):(1.4+Math.sin(t*2.7)*2.6)*k,x=X+(braid?0:s*Math.sin(t*2)*1.6*k);for(let i=r(x-h);i<x+h;i++)P(i,y0+j,tone4(hr,-(i-x)/h*.6+(braid?(j%4===3||j%4===1&&i<x?-.45:.1):i%3===0?-.25:0),1.3))}box(X-1.6*k,braid?y0+n-3:y0,r(3.2*k),2,c2)};
 const tailAt=(y0,x0)=>{const n=r(HH*.8);for(let j=0;j<n;j++){const h=(1.3+Math.sin(j/n*2.6)*1.5)*k+.5,x=x0-(back?0:Math.sin(j/n*2)*1.2);for(let i=r(x-h);i<x+h;i++)if(back||!at(i,y0+j))P(i,y0+j,tone4(hr,-(i-x)/h*.7+(i%3===0?-.25:0),1.3))}box(x0-1.4,y0,3,1,c2)};
 const tail=()=>{const n=r(HH*.95);for(let j=0;j<n;j++){const t=j/n,h=(1.6+Math.sin(t*2.6)*2.4)*k,x=back?C+Math.sin(t*3)*1.5:C-rx-1.5*k-Math.sin(t*2)*2*k,y=r(top+HH*.3)+j;for(let i=r(x-h);i<x+h;i++)if(back||!at(i,y))P(i,y,tone4(hr,-(i-x)/h*.7+(i%3===0?-.25:0),1.3))}box(back?C-2*k:C-rx-2*k,r(top+HH*.3),r(3.4*k),2,c2)};
 /* the head */
 // The head is a solid form lit from the upper left: a bright forehead and near
 // cheek, a far side that turns away, a hollow under each cheekbone, a dark jaw.
 const skin=(x,y)=>{const u=(x+.5-C)/Math.max(1,skull(y)),v=nyOf(y),near=(a,b,p,q)=>((u-a)/p)**2+((v-b)/q)**2<1;let l=u>.84?-.27:u>.58-Math.max(0,v)*.16?-.15:0;
  if(back){l+=v>.62?-.12:0;if(near(-.35,-.3,.4,.4))l+=.1;return l?sh(sk,l):sk}
  if(near(-.34,-.34,.42,.26))l+=.13;if(near(-.58,.3,.24,.17))l+=.13;else if(near(.42,.3,.18,.14))l+=.07;
  if(v>.42&&v<.8&&Math.abs(u)>1.12-v*(L.headsh==="chisel"?.95:.7))l-=.1;if(v>.84)l-=.13;if(L.headsh==="chisel"&&v>.8&&v<.95&&Math.abs(x+.5-C-fs)<.6)l-=.14;
  return l?sh(sk,Math.max(-.32,Math.round(l*50)/50)):sk};
 // Hair and hats throw a shadow on the face below them.
 const cast=(was,n)=>{if(back)return;for(let x=r(C-rx);x<C+rx;x++)for(let y=Math.max(1,r(top)-2);y<ey+1;y++){const i=y*FW+x;if(a[i-FW]!==was[i-FW]&&a[i]===was[i]&&a[i]){for(let j=0;j<n&&a[i+j*FW]===was[i+j*FW];j++)if(a[i+j*FW])a[i+j*FW]=sh(a[i+j*FW],j?-.1:-.2);break}}};
 const head=()=>{
  const eH=cl(4+r(Z.ears*.7),0,8),eW=cl(1.4+Z.ears*.4,0,4),ear=s=>{if(eH<2||hat==="helmet"||long||["bob","afro","shag","shoulder"].includes(S))return;const near=back||s<0;for(let j=0;j<eH;j++){const w=eW*(j===0||j===eH-1?.6:1)*(near?1:.6);for(let i=0;i<w+1.5;i++){const x=C+s*(skull(ey+j)-1.5+i);P(x,ey-1+j,i>w*.6||j>eH-3?sh(sk,-.14):sk)}if(near&&!back&&j>1&&j<eH-2)P(C+s*(skull(ey+j)-.5),ey-1+j,sh(sk,-.32))}
   if(L.ears==="studs"||L.ears==="buds"){const X=C+s*(skull(ey+eH-1)+(L.ears==="buds"?0:.6)),Y=ey-1+eH-(L.ears==="buds"?2:1),q=L.earsc==="auto"?"#f2f5fa":A1;P(X,Y,q);if(L.ears==="buds")P(X,Y+1,q)}
   if(L.ears==="hoops")[[0,0],[-1,1],[1,1],[-1,2],[1,2],[0,3]].forEach(([x,y])=>P(C+s*(skull(ey+eH)+.6)+x,ey-1+eH+y,L.earsc==="auto"?"#f5c744":A1))};
  ear(1);
  for(let y=top;y<=chin;y++){const h=skull(y);for(let x=r(C-h);x<=r(C+h)-1;x++){let q=skin(x,y);const u=(x+.5-C-fs)/rx;
   if(!back&&L.paint==="halves")q=tone4(u<0?W1:W2,-((x+.5-C)/rx*.62+nyOf(y)*.5));if(!back&&L.paint==="full")q=tone4(Math.abs(u)<.16?W2:W1,-((x+.5-C)/rx*.62+nyOf(y)*.5));if(!back&&L.paint==="band"&&y>=ey-1&&y<=ey+eh)q=tone4(y===ey-1||y===ey+eh?W2:W1,-(u*.6));
   P(x,y,q)}}
  ear(-1);if(back)ear(1);
  if(!back)face();
  let was=a.slice();hairAt();cast(was,2);if(!back)glasses();was=a.slice();hats();cast(was,2);phones()};
 const face=()=>{
  const eye=EY[L.eyec],brow=L.browc==="auto"?sh(hr,-.38):HR[L.browc],happy=e==="Cheer"||e==="Wave"||e==="Shoot",shut=blink||e==="Groan",und=q=>L.paint==="halves"?sh(q,-.3):sh(sk,-.24);
  // beard, under the mouth and nose
  const F=(x,y)=>{const h=skull(y);return x>=r(C-h)&&x<=r(C+h)-1&&y<=chin},hairy=(x,y,q)=>{if(F(x,y))P(x,y,tone4(q,-((x-C)/rx*.5+nyOf(y)*.25)+((x*3+y*5)%7===0?-.35:0),1.1))},m=L.beard;
  const at_=(x,y,q)=>{if(F(x,y))P(x,y,tone4(q,-((x-C)/rx*.5+nyOf(y)*.25),1.1))};
  if(["trimmed","strap","burns","salt"].includes(m))for(let y=ey;y<=chin;y++)for(let x=r(C-rx);x<C+rx;x++){const u=Math.abs((x+.5-C-fs*.5)/rx),v=nyOf(y),h=skull(y),edge=h-Math.abs(x+.5-C);
   if(m==="burns"){if(u>.66&&v<.52&&edge<2.6)at_(x,y,bh)}
   else if(m==="strap"){if(edge<1.7&&u>.4||v>.86)at_(x,y,bh)}
   else if(v>.6-.5*cl((u-.5)/.4,0,1)&&!(u<.34&&v<.84)){if(m==="salt")at_(x,y,(x*5+y*3)%7<2?bh:blend(bh,"#c9ccd2",.6));else at_(x,y,blend(bh,sk,.12))}}
  if(m==="soul"){box(C+fs-1,my+1,2,2,bh)}
  if(m!=="none")for(let y=ey;y<=chin;y++)for(let x=r(C-rx);x<C+rx;x++){const u=Math.abs((x+.5-C-fs*.5)/rx),v=nyOf(y),full=v>.52-.62*cl((u-.42)/.42,0,1);
   if(m==="stubble"&&full&&F(x,y))P(x,y,blend(at(x,y)||sk,bh,.3));if((m==="beard"||m==="big")&&full)hairy(x,y,bh);if(m==="goatee"&&u<.34&&y>=my-1)hairy(x,y,bh)}
  if(["mustache","goatee","beard","big","trimmed","salt","handlebar"].includes(m)){const n=r(mw/2+1)+(m==="handlebar"?1:0);if(m==="handlebar")[-1,1].forEach(s=>{const x=C+fs+(s<0?-n-1:n);P(x,my-1,bh);P(x,my-2,bh)});for(let i=-n;i<n;i++)P(C+fs+i,my-1+(i===-n||i===n-1?1:0),sh(bh,i<0?.06:-.14))}
  if(m==="big"){const n=r(HH*.42);for(let j=0;j<n;j++)span(chin+1+j,skull(chin-1)*(1.05-j/n*.8),dx=>((r(dx)%3)+3)%3===0?sh(bh,-.2):bh)}
  if(L.paint==="stripes")[ex0,ex1].forEach(x=>{box(x-1,ey+eh+1,ew+2,1,W1);box(x-1,ey+eh+2,ew+2,1,W2)});
  if(L.paint==="tiger")[-1,1].forEach(s=>[2,4,6].forEach((j,n)=>{for(let i=0;i<3-n%2;i++)P(C+s*(skull(ey+j)-1-i)-(s<0?0:1),ey+j+(i>1?1:0),W1)}));
  if(L.paint==="whiskers"){[-1,1].forEach(s=>[0,2].forEach(j=>{for(let i=0;i<3;i++)P(C+fs+s*(3.4+i)-(s<0?0:1),my-2+j-(j?0:i>1?1:0)+(j&&i>1?1:0),W1)}));P(C+fs-1,my-2,W1);P(C+fs,my-2,W1)}
  if(L.paint==="bars"){[ex0,ex1].forEach(x=>{for(let j=0;j<4;j++)P(x+(ew>>1),ey+eh+j,j%2?W2:W1)});box(C+fs-1,r(top+HH*.2),2,2,W1)}
  if(L.paint==="freckles")[[ex0-1,1],[ex0+1,1],[ex0,2],[ex1,2],[ex1+1,1],[ex1+3,1]].forEach(([x,j])=>P(x,ey+eh+j,L.paintc==="auto"?sh(sk,-.24):W1));
  if(L.paint==="rosy")[ex0-1,ex1+1].forEach(x=>box(x,ey+eh+1,2,1,L.paintc==="auto"?blend(sk,"#d8505a",.35):blend(sk,W1,.5)));
  if(L.paint==="black")[ex0,ex1].forEach(x=>box(x-1,ey+eh+1,ew+1,1,L.paintc==="auto"?"#1c1a20":W1));if(L.paint==="dots")[ex0-1,ex1+ew].forEach(x=>{P(x,ey+eh+1,W1);P(x+1,ey+eh+2,W2)});
  // nose
  const ns=L.nosesh,nh=cl(2+r(Z.nose*.3)+(ns==="button"?-1:ns==="straight"||ns==="pointed"||ns==="strong"||ns==="long"?1:ns==="flat"?-1:0),1,4),nw=cl(2+r(Z.nose*.25)+(ns==="wide"||ns==="flat"||ns==="strong"?1:ns==="long"?-1:0),1,4),nx=C+fs+(nw>2?-1:0)-(nw>4?1:0),ny=ey+Math.max(1,eh-2)+(ns==="button"?1:0);
  if(ns!=="none"){for(let j=0;j<nh;j++){const w=ns==="wide"&&j<nh-2?2:nw,o=ns==="wide"&&j<nh-2?1:0;P(nx-1+o,ny+j,L.paint==="halves"?sh(W1,.12):sh(sk,.12));P(nx+o+w-1,ny+j,und(W2))}for(let i=0;i<nw;i++)P(nx+i,ny+nh,und(W2));if(nw>3)P(nx-1,ny+nh,und(W1));if(ns==="round"){P(nx-1,ny+nh-1,und(W1));P(nx+nw,ny+nh-1,und(W2));P(nx,ny+nh-1,sh(sk,.16))}if(ns==="broken")P(nx+nw,ny,und(W2));if(ns==="upturned"){P(nx+nw-1,ny+nh,sh(sk,.12));P(nx,ny+nh,sh(sk,-.42))}if(ns==="pointed"){P(nx+nw,ny+nh-1,und(W2));P(nx+nw,ny+nh-2,L.paint==="halves"?W2:sh(sk,.12))}}
  // eyes: a soft white, an iris that is darker at the top, and a lid in a deep skin tone
  const es=L.eyesh,LID=blend(sh(sk,-.72),INK,.55),half=L.paint==="halves",WH=blend("#ffffff",sk,.2),WS=blend("#c9ccd8",sk,.35);
  [ex0,ex1].forEach((x0,n)=>{const out=n?1:-1;
   if(happy){for(let i=-1;i<=ew;i++)P(x0+i,ey+(i<0||i===ew?2:1),LID);return}
   if(shut){box(x0-(n?0:1),ey+r(eh/2),ew+1,1,LID);if(e==="Groan")P(x0+(n?-1:ew),ey+r(eh/2)-1,LID);return}
   // width, rows of eye under the lid, and how far the lid sits below the usual line
   const[dw,h,dy]={classic:[1,eh-1,0],round:[1,eh,-1],tall:[0,eh+1,-1],wide:[2,eh-2,1],sleepy:[1,Math.max(2,Math.ceil(eh/2)-(eh>5?1:0)),1],sharp:[1,eh-2,1],lashes:[1,eh-1,0],dots:[-1,eh-1,0],almond:[2,eh-1,0],hooded:[1,eh-1,0],upturned:[1,eh-1,0],downturned:[1,eh-1,0],narrow:[1,1,1],bright:[2,eh,-1],tired:[1,eh-2,1],focused:[2,1,1]}[es],w=Math.max(1,ew+dw),H=Math.max(1,h),x=n?x0:x0+ew-w,y=ey+dy,X=n?x+w-1:x,I=n?x:x+w-1;
   if(es==="dots"){box(x,y,w,H,blend(sh(eye,-.55),INK,.5));if(w>1&&H>1)P(x,y,WS);return}
   const iw=w<3?w:w<5?2:w<7?3:4,ix=x+Math.ceil((w-iw)/2),top0=sh(eye,-.5),low=sh(eye,.1);
   for(let j=0;j<H;j++)for(let i=0;i<w;i++){const c=x+i,iris=c>=ix&&c<ix+iw,end=i===0||i===w-1;
    if(end&&!iris&&j===H-1&&H>2&&(es!=="sharp"||c===X))continue;
    P(c,y+1+j,iris?(j===0||j===1&&H>4||iw>2&&c===ix+(iw>>1)&&j<H-1?top0:j===H-1&&H>2?low:eye):j===0?WS:WH)}
   if(H>3&&iw>1)P(ix,y+1,"#ffffff");
   // the lid, then what makes each shape its own
   if(es==="round"){box(x+1,y,Math.max(1,w-2),1,LID);P(x,y+1,LID);P(x+w-1,y+1,LID);return}
   box(x,y,w,1,LID);
   if(es==="sleepy"&&!half)box(x,y-1,w,1,sh(sk,-.2));
   if(es==="wide")P(X+out,y+1,LID);
   if(es==="almond"){P(X,y+H,sk);P(I,y+H,sk);P(X,y,sk);P(X,y+1,LID)}
   if(es==="hooded"){box(x,y-1,w,1,sh(sk,-.3));P(X+out,y,sh(sk,-.3))}
   if(es==="upturned"){P(X+out,y-1,LID);P(X,y,LID)}
   if(es==="downturned"){P(X,y,sk);P(X,y+1,LID);P(X+out,y+2,LID)}
   if(es==="bright")P(ix,y+1,"#ffffff");
   if(es==="tired"){box(x,y-1,w,1,sh(sk,-.2));box(x,y+H+2,w,1,sh(sk,-.2))}
   if(es==="focused"){P(I,y-1,sh(sk,-.24));P(X+out,y,LID);box(x,y+H+1,w,1,sh(sk,-.16))}
   if(es==="sharp"){P(X+out,y-1,LID);P(I,y,half?null:sk);P(I,y+1,LID)}
   if(es==="lashes"){P(X+out,y,LID);P(X+out*2,y-1,LID);P(X,y+1,LID)}});
  const bs=L.browsh,bt=bs==="none"||Z.brow<=-4?0:(Z.brow<=1?1:Z.brow<=3?2:3)+(bs==="bushy"?1:0);if(bs==="joined")box(ex0+ew,ey-2,Math.max(1,ex1-ex0-ew),1,brow);for(let t=0;t<bt;t++)[ex0,ex1].forEach((x,n)=>{for(let i=-1;i<=ew;i++){const q=(n?i+1:ew-i)/(ew+1);if(bs==="notched"&&n&&i===ew-1)continue;const d=e==="Groan"||bs==="worried"?(q<.34?-1:q>.7?1:0):bs==="angry"?(q<.34?1:q>.7?-1:0):bs==="raised"?(n?-1:0):bs==="slanted"?(q>.5?-1:0):bs==="arched"?(q>.3&&q<.8?-1:0):bs==="classic"?(q>.9?1:0):0;P(x+i,ey-2-t+d-(happy?1:0),bs==="thin"?blend(brow,sk,.45):brow)}});
  // mouth
  const ms=L.mouthsh,own=L.mouthc!=="auto",lip=own?PAL[L.mouthc]:L.paint==="halves"?INK:sh(sk,-.5),mx=r(C+fs-mw/2),line=(x,y,w,q=lip)=>box(x,y,w,1,q);
  const teeth=()=>{line(mx-1,my-1,mw+2,"#f3ece2");line(mx-1,my,mw+2,"#7a2029");line(mx,my+1,mw,own?lip:"#b9525a");if(own)line(mx-1,my-2,mw+2)};
  if(e==="Talk"&&fr%2){box(mx,my-1,Math.max(4,mw),3,(i,j)=>j===2?"#c8505a":"#6b1a24")}else if(happy||ms==="open"&&e!=="Groan")teeth();else if(e==="Groan"||ms==="frown"){const q=own||ms==="frown"?lip:"#5a2028";line(mx,my,mw,q);P(mx-1,my+1,q);P(mx+mw,my+1,q)}
  else if(ms==="smile"||ms==="tongue"){line(mx,my,mw);P(mx-1,my-1,lip);P(mx+mw,my-1,lip);if(ms==="tongue")box(mx+(mw>>1),my+1,2,2,(i,j)=>j?"#e8687e":"#b83a52")}
  else if(ms==="guard"){box(mx-1,my-1,mw+2,3,(i,j)=>j===1?own?sh(lip,i%2?.2:0):i%2?c1:sh(c1,.2):lip);if(own)line(mx-1,my-1,mw+2,sh(sk,-.5))}
  else if(ms==="gum"){line(mx,my,2);for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)if(x*x+y*y<6)P(mx+mw-1+x,my+y,x<0&&y<0?"#ffd0de":x+y>1?"#c8607e":"#ee8aa6")}
  else if(ms==="half"){line(mx,my,mw);P(mx+mw,my-1,lip);P(mx+mw+1,my-2,sh(sk,-.24))}
  else if(ms==="pout"){box(mx+1,my-1,Math.max(2,mw-2),1,lip);box(mx+1,my,Math.max(2,mw-2),1,own?sh(lip,.15):blend(sk,"#a83248",.4))}
  else if(ms==="yell"){box(mx,my-2,mw,4,(i,j)=>j===0?"#f3ece2":j===3?"#b9525a":"#5e161f")}
  else if(ms==="teeth"){line(mx-1,my-1,mw+2);box(mx-1,my,mw+2,1,i=>i%2?"#cfc8bc":"#f3ece2");line(mx-1,my+1,mw+2)}
  else if(ms==="toothpick"){line(mx,my,mw);for(let i=0;i<5;i++)P(mx+mw-1+i,my-(i>>1),"#e2c48a")}
  else if(ms==="wide"){line(mx-1,my-1,mw+2,"#f3ece2");line(mx,my,mw,"#f3ece2");P(mx-2,my-2,lip);P(mx+mw+1,my-2,lip);line(mx,my+1,mw)}
  else if(ms==="grin"){line(mx-1,my-1,mw+2);box(mx-1,my,mw+2,1,i=>i===0||i===mw+1?lip:"#f3ece2");line(mx,my+1,mw)}
  else if(ms==="lips"){const q=own?lip:blend(sk,"#a83248",.55);line(mx+1,my-1,Math.max(1,mw-2),sh(q,-.12));line(mx,my,mw,sh(q,-.45));line(mx,my+1,mw,q)}
  else{line(mx,my,mw);if(ms==="smirk"&&mw>2)P(mx+mw,my-1,own?lip:sh(sk,-.42));if(m==="none"&&L.paint!=="halves")line(mx+1,my+1,Math.max(1,mw-2),sh(sk,-.13))}};
 const glasses=()=>{const t=L.eyew;if(t==="none")return;const y=ey-1,h=Math.max(5,eh+2),w=ew+3;let xa=ex0-2,xb=ex1-1;if(xb<xa+w+1){const d=xa+w+1-xb;xa-=Math.ceil(d/2);xb+=Math.floor(d/2)}
  const FR=L.eyewc!=="auto"?pick(L.eyewc):t==="aviators"?"#d9a934":t==="clear"?"#c9d3da":t==="goggles"?sh(c1,.1):t==="square"?"#3a2a24":t==="retro"?"#5a2f22":t==="round"?"#8a5a2c":"#1d2029",GC=L.eyewc==="auto"?null:pick(L.eyewc),R0=r(C+skull(y+1)),side=(a,b)=>{for(let x=a;x<b;x++)if(at(x,y+1)&&at(x,y)){P(x,y+1,FR);if(at(x,y+2))P(x,y+2,sh(FR,-.35))}};
  // An arm on each side, from the lens back to the ear.
  side(Math.min(r(C-skull(y+1)),xa-1),xa);side(xb+w,Math.max(R0,xb+w+1));
  if(t==="shield"){const x0=r(C-skull(y+1)-.5),x1=r(C+skull(y+1)+.5);for(let j=0;j<h;j++)for(let x=x0;x<x1;x++)P(x,y+j,j===0?FR:(x-x0+j)%9<2?sh(GC||"#39415a",.35):GC?sh(GC,-.45):"#232a40");return}
  if(t==="wrap"){const x1=xb+w;for(let j=0;j<h;j++)for(let x=xa;x<x1;x++){if((j===h-1)&&(x<xa+2||x>x1-3||Math.abs(x-(xa+x1)/2)<2))continue;const g=j/h;P(x,y+j,j===0?"#1d2029":(x-j)%11===3?"#ffe9a8":GC?sh(GC,g<.35?.2:g<.7?-.1:-.4):g<.35?"#ff8a3c":g<.7?"#c8456a":"#8a3458")}return}
  [xa,xb].forEach(x=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){const cor=(i===0||i===w-1)&&(j===0||j===h-1),edge=i===0||i===w-1||j===0||j===h-1;
    if(t==="round"&&cor||t==="aviators"&&(j===h-1&&(i<2||i>w-3)||cor&&j)||t==="shades"&&cor&&j)continue;
    if(t==="shades"){P(x+i,y+j,GC?(j===0?GC:edge?sh(GC,-.3):i+j===3||i+j===4?sh(GC,.4):sh(GC,-.62)):j===0?"#2c303c":edge?"#0e1016":i+j===3||i+j===4?"#6f84b8":j<3?"#232838":"#161923");continue}
    if(t==="aviators"){P(x+i,y+j,edge||(j===h-2&&(i<1||i>w-2))?FR:i+j===3?"#f0d9a0":j<h*.45?"#3a3224":"#8a6430");continue}
    if(t==="goggles"&&(j===0||j===h-1)&&edge){P(x+i,y+j,FR);continue}if(t==="square"&&j===h-1&&cor)continue;
    if(t==="half"&&j>1){const q=at(x+i,y+j);if(q&&i+j===4)P(x+i,y+j,blend(q,"#ffffff",.5));continue}if(t==="retro"&&!edge){P(x+i,y+j,blend(at(x+i,y+j)||sk,"#e0902c",.5));continue}
    if(edge)P(x+i,y+j,FR);else{const q=at(x+i,y+j);if(q&&i+j===3)P(x+i,y+j,blend(q,"#ffffff",.6));else if(q)P(x+i,y+j,blend(q,"#dcecff",.18))}}});
  for(let x=xa+w;x<xb;x++)P(x,y+1,FR);if(t==="goggles")for(let x=r(C-rx);x<xa;x++)P(x,y+2,FR)};
 /* hats */
 const dome=(K,ext,ey2,y1,f)=>{const y0=r(top-ey2);for(let y=y0;y<=y1;y++){const n=(y-mid)/(mid-y0),H=(rx+ext)*se(n);for(let x=r(C-H);x<=r(C+H)-1;x++){const u=(x+.5-C)/rx,q=f?f(x,y,u):K;if(q)P(x,y,tone4(q,-(u*.62+(y-mid)/(mid-y0)*.62)-.16,1.15))}}return y0};
 const bill=(K)=>{const n=2,R=C+rx;for(let j=0;j<n;j++){const x0=C-rx*(j?.3:.5),x1=R+(j?3.4:2.4)*k;for(let x=r(x0);x<x1;x++)P(x,by+j,j?sh(K,-.4):x>R-1?K:sh(K,.12))}};
 // The team's first letter on the front panel, or a plain patch with no team.
 const crest=(q,on=H1)=>{q=clear(q,on);const ch=abbrOf(p)[0],n=ch?LET[ch].length/5:0,x=r(C+rx*.3-1),y=by-5;if(ch&&n<4){[...LET[ch]].forEach((b,i)=>{if(b==="1"){const w=i%n;P(flip?x+n-1-w:x+w,y+(i/n|0),q)}})}else if(ch)[...LET[ch]].forEach((b,i)=>{if(b==="1"){const w=i%n;P(flip?x+n-2-w:x-1+w,y+(i/n|0),q)}});else box(x,y+1,3,3,q)};
 const hats=()=>{const t=hat;if(t==="none")return;const seam=sh(H1,-.24);
  if(t==="cap"){const y0=dome(H1,1.2*k,2*k,by,(x,y,u)=>{const v=(y-top)/(by-top);return Math.abs(u-(back?0:.2)*(.4+v))<.05||Math.abs(u+(.62*v+.1))<.045?seam:H1});box(C-1.5*k+fs*.4,y0-1,r(3*k),1,sh(H1,-.2));
   if(back){const w=r(4.4*k);for(let j=0;j<4*k;j++)for(let i=-w;i<w;i++)if(j>Math.abs(i)*.8-1)P(C+i,by-r(4*k)+j,L.style==="none"||L.style==="bald"?sk:hr);box(C-w,by,w*2,1,H2)}
   else{crest(H2);bill(H2)}}
  if(t==="backwards"){dome(H1,1.2*k,2*k,by,(x,y,u)=>Math.abs(Math.abs(u)-.5*(y-top)/(by-top)-.06)<.045?seam:H1);
   if(back){const n=r(6*k);for(let j=0;j<n;j++)span(by-1+j,rx*(.86-.03*j*j/k/3),j===n-1?sh(H2,-.4):H2,C,j<2?.5:0)}
   else{const w=4.6*k;for(let j=0;j<=5*k;j++){const h=w*Math.sqrt(Math.max(0,1-Math.pow(1-j/(5*k),2)));for(let x=r(C+fs-h);x<C+fs+h;x++)P(x,by-r(5*k)+j,HS?gloss((x-C)/rx,-.4,hr,x,by):sh(sk,-.08))}box(C+fs-w-1,by-1,r(w*2)+2,2,(i,j)=>j?sh(H2,-.25):H2);for(let j=0;j<3*k;j++)for(let i=0;i<5*k-j;i++){const x=C-rx-i-.5;if(!at(x,by+j))P(x,by+j,j>1.6*k?sh(H2,-.4):H2)}}}
  if(t==="beanie"){const y0=dome(H1,1.6*k,3*k,by,(x)=>((x%3)+3)%3===0?sh(H1,-.18):H1);for(let y=r(by-4*k);y<=by+1;y++)span(y,Math.max(skull(y),rx*.96)+2*k,dx=>((r(dx)%3)+3)%3===0?sh(H2,-.25):H2);const R0=3*k;for(let y=-R0;y<=R0;y++)for(let x=-R0;x<=R0;x++)if(x*x+y*y<R0*R0+.5)P(C+x,y0-R0*.6+y,tone4(H2,-(x+y)/R0*.6+((r(x)*3+r(y)*5)%4===0?-.4:0),1.2))}
  if(t==="classic"||t==="trucker"){const tr_=t==="trucker",y0=dome(H1,.9*k,(tr_?1.7:1.2)*k,by,(x,y,u)=>tr_&&(back||u<-.12)?(x+y)%2?sh(CREAM,-.2):CREAM:!tr_&&(y+r(u*2))%7===0?sh(H1,.08):Math.abs(u-(back?0:.2))<.05?seam:H1);if(!tr_)P(C,y0-1,sh(H1,-.2));
   if(back){box(C-3,by-3,6,3,(i,j)=>j===0&&(i===0||i===5)?null:HS?hr:sk);box(C-3,by,6,1,tr_?H1:H2)}else{if(tr_)box(C+rx*.3-2,by-5,5,4,(i,j)=>(i===0||i===4)&&(j===0||j===3)?null:H2);else crest(H2);bill(tr_?H1:sh(H1,-.1))}}
  if(t==="cuffed"||t==="striped"){dome(H1,1.1*k,2.2*k,by,(x,y)=>t==="striped"&&((y-r(top))%5+5)%5<2?H2:((x%2)+2)%2?H1:sh(H1,-.1));for(let y=by-2;y<=by+1;y++)span(y,Math.max(skull(y),rx*.96)+1.3*k,dx=>((r(dx)%2)+2)%2?sh(H1,-.12):sh(H1,.06),C,y===by+1?-.3:0);if(!back&&t==="cuffed")box(C+rx*.3-1,by-1,3,2,H2)}
  if(t==="camo"||t==="script"){dome(H1,1*k,1.6*k,by,(x,y,u)=>t==="camo"?(n=>n>.7?sh(H1,-.35):n<-.6?sh(H1,.2):H1)(Math.sin(x*.9+y*.5)+Math.sin(y*1.3-x*.4)):!back&&u>-.32?H2:H1);if(back){box(C-3,by-3,6,3,HS?hr:sk);box(C-3,by,6,1,H1)}else{crest(t==="script"?H1:H2,t==="script"?H2:H1);bill(H1)}}
  if(t==="rally"){dome(H1,1*k,1.6*k,by,(x,y,u)=>Math.abs(u-.2)<.05?seam:H1);box(C+rx*.1,by-5,4,3,sh(H1,-.2));for(let j=0;j<4;j++)for(let x=r(C-rx*.3+j*.8);x<C+rx+.5-j*1.1;x++)if(!back)P(x,by-1-j,j===3?sh(H2,.2):j?H2:sh(H2,-.35))}
  if(t==="durag"){dome(H1,.6*k,1*k,by,(x,y,u)=>(x+y*2)%5===0?sh(H1,-.14):H1);box(C-rx,by,rx*2,1,sh(H1,-.25));if(back)for(let j=0;j<9;j++)[-1,1].forEach(s=>box(C+s*(1+j*.25)-1,by+j,2,1,sh(H1,s<0?0:-.15)))}
  if(t==="fedora"){const y0=r(top-4*k),y1=by-1;for(let y=y0;y<y1;y++){const q=(y-y0)/(y1-y0);span(y,rx*(.72+.24*Math.min(1,q*1.5)),(dx,u)=>y>=y1-3?sh(H1,-.45):q<.2&&Math.abs(u)<.3?sh(H1,-.25):H1)}for(let x=r(C-rx-3);x<C+rx+4;x++){P(x,y1,tone4(H1,x<C?.6:0));P(x,y1+1,sh(H1,-.42))}}
  if(t==="dome"){dome(H1,1.6*k,2.6*k,by,(x,y,u)=>{const v=(y-top)/(by-top);return v<.18?H2:Math.abs(((u*3+v*2+9)%2)-1)<.32?H2:H1});for(let y=by-2;y<=by+1;y++)span(y,rx*.96+1.4*k,H2)}
  if(t==="batting"){dome(H1,1.8*k,2.6*k,by,(x,y,u)=>u<-.2&&u>-.5&&y<top+3?sh(H1,.35):H1);if(!back){crest(H2);bill(H1);for(let y=by;y<ey+eh+3;y++)box(C+rx*-.96-1.6,y,4,1,i=>i===0?sh(H1,.12):i>2?sh(H1,-.25):H1);P(C-rx*.96+.4,ey+1,INK)}else box(C-rx-1,by,rx*2+2,3,sh(H1,-.12))}
  if(t==="leather"){dome(H1,1.4*k,2*k,by,(x,y,u)=>Math.abs(Math.abs(u-(back?0:.12))-.36)<.07||Math.abs(u-(back?0:.12))<.05?sh(H1,-.28):H1);for(let x=r(C-rx-1);x<C+rx+1;x++)P(x,by,sh(H1,-.35));[-1,1].forEach(s=>{for(let y=by+1;y<=my;y++)for(let i=0;i<3;i++)P(C+s*(skull(Math.min(y,my-2))-1+i)-(s<0?1:0),y,i===2?sh(H1,-.25):H1)})}
  if(t==="foamball"||t==="foamhoop"){const ball_=t==="foamhoop",cx=C,cy=by-(ball_?3.6:3.4),A=ball_?rx+.9:rx+3.2,Bh=ball_?rx*.92:4.8;for(let y=r(cy-Bh);y<=by;y++)for(let x=r(cx-A);x<cx+A;x++){const u=(x+.5-cx)/A,v=(y+.5-cy)/Bh;if(u*u+v*v>1&&!(y>cy&&Math.abs(u)<.9&&ball_))continue;if(!ball_&&Math.abs(u)>1-Math.abs(v)*.5)continue;const line=ball_?Math.abs(u)<.07||Math.abs(v)<.09||Math.abs(Math.abs(u)-.62-.18*(1-v*v))<.06:Math.abs(Math.abs(u)-.68)<.06,lace=!ball_&&Math.abs(u)<.36&&(Math.abs(v+.25)<.1||Math.abs(v+.25)<.3&&r(x)%2===0);P(x,y,lace||line&&!ball_?"#f4f1e6":line?"#3a1f14":tone4(H1,-(u*.6+v*.5),1.2))}}
  if(t==="straw"){const y0=r(top-3*k),y1=by-1;for(let y=y0;y<y1;y++)span(y,rx*(.78+.18*(y-y0)/(y1-y0)),dx=>y>=y1-3?H2:(r(dx)+y)%2?sh(H1,-.1):H1);for(let j=0;j<3;j++)for(let x=r(C-rx-5+(j>1?2:0));x<C+rx+5-(j>1?2:0);x++)P(x,y1+j,j>1?sh(H1,-.42):(x+j)%2?sh(H1,-.1):sh(H1,.08))}
  if(t==="earband"){for(let y=by-1;y<ey+3;y++)for(let x=r(C-rx-1);x<=C+rx;x++){const u=(x+.5-C)/rx,mid_=by-1+Math.abs(u)*3;if(Math.abs(y-mid_)<1.6+Math.abs(u)*.6)P(x,y,tone4((x%2)?H1:sh(H1,-.1),-u*.6));}if(!back)box(C+rx*.2,by-1,2,1,H2)}
  if(t==="flat"){for(let y=r(top-1.2*k);y<by;y++){const q=(y-top+1.2*k)/(by-top+1.2*k);span(y,(rx+1.4*k)*Math.sqrt(Math.min(1,.42+q*.9)),(dx,u)=>((r(dx)+y)%4===0)?sh(H1,-.13):H1,C+(back?0:.6),.1-q*.3)}if(!back)for(let x=r(C-rx*.6);x<C+rx+2;x++){P(x,by,sh(H1,.06));P(x,by+1,sh(H1,-.42))}else box(C-rx,by,rx*2,1,sh(H1,-.3))}
  if(t==="trapper"){dome(H1,1.4*k,2.4*k,by-2,(x,y,u)=>Math.abs(u-.2)<.05?seam:H1);const fur=(x,y)=>(x*3+y*5)%4===0?sh(CREAM,-.24):CREAM;for(let y=by-3;y<=by;y++)for(let x=r(C-rx-1.6);x<=C+rx+.6;x++)P(x,y,fur(x,y));[-1,1].forEach(s=>{for(let y=by;y<my+1;y++)for(let i=0;i<3;i++){const x=r(C+s*(skull(Math.min(y,my-2))+.4))-(s<0?i-1:1-i);P(x,y,y>my-2?fur(x,y):sh(H1,-.1))}})}
  if(t==="headband"){for(let j=0;j<Math.max(3,4*k);j++){const y=by-r(3*k)+j;span(y,skull(y)+(L.style==="afro"?1:1.4),j===r(2*k)-1?H2:H1)}if(back){box(C-2,by-2,4,4,H2);for(let j=0;j<7*k;j++){P(C-2-j*.3,by+2+j,H1);P(C+2+j*.3,by+2+j,H1);P(C-1-j*.3,by+2+j,H1);P(C+1+j*.3,by+2+j,sh(H1,-.2))}}}
  if(t==="visor"){for(let j=0;j<Math.max(3,4*k);j++){const y=by-r(3*k)+j;span(y,skull(y)+1.4,H1)}if(!back)bill(H2);else box(C-3*k,by-r(2*k),r(6*k),2,H2)}
  if(t==="bucket"){const y0=r(top-3*k);for(let y=y0;y<by-1;y++){const q=(y-y0)/(by-y0);span(y,rx*(y===y0?.7:.84+.2*q),y>by-r(5*k)&&y<by-r(2*k)?H2:H1,C,.12-q*.2)}const n=Math.max(4,r(5*k));for(let j=0;j<n;j++)span(by-2+j,rx+(1.6+j*1.05)*k,dx=>j===n-1?sh(H1,-.42):j===1&&(r(dx)&1)?sh(H1,-.2):H1,C,j<2?.3:-.05)}
  if(t==="cowboy"){const y0=r(top-6*k),y1=by-r(2*k),Wb=rx+7.5*k;for(let y=y0;y<y1;y++){const q=(y-y0)/(y1-y0);span(y,rx*(.62+.3*Math.min(1,q*1.6)),(dx,u)=>q<.24&&Math.abs(u)<.34-q?null:y>=y1-r(3.4*k)?(H1===c2?c1:PLAIN_HAT.cowboy===H1?"#5a3218":H2):Math.abs(u+.05)<.1&&q<.6?sh(H1,-.22):Math.abs(Math.abs(u)-.6)<.07&&q<.7?sh(H1,-.14):H1)}
   for(let x=r(C-Wb);x<C+Wb;x++){const u=Math.abs(x+.5-C)/Wb,lift=Math.pow(u,2.6)*6*k,n=Math.max(2,r((1-u*.55)*4*k));for(let j=0;j<n;j++)P(x,y1-lift+j,j===n-1?sh(H1,-.45):tone4(H1,j===0?.7:-(x-C)/Wb*.5-.08))}}
  if(t==="hardhat"){const y0=dome(H1,2*k,3.4*k,by-1,(x,y,u)=>Math.abs(Math.abs(u-(back?0:.12))-.42)<.05?sh(H1,-.2):H1);for(let y=y0-1;y<by-2;y++)box(C-1.5*k+(back?0:fs),y,r(3*k),1,i=>i===0?sh(H1,.35):i>2*k?sh(H1,-.16):sh(H1,.12));const R=rx+3.4*k;for(let j=0;j<Math.max(2,r(2.6*k));j++)for(let x=r(C-R);x<C+R+(back?0:3*k);x++)P(x,by-1+j,j?sh(H1,-.4):sh(H1,.18));if(!back)box(C+rx*.3,by-r(6*k),r(4*k),r(4*k),c1)}
  if(t==="tophat"){const y0=r(top-9*k),y1=by-r(2*k);for(let y=y0;y<y1;y++){const q=(y-y0)/(y1-y0);span(y,rx*(.86-.1*Math.sin(q*Math.PI)),(dx,u)=>y>y1-r(5*k)?(H1===c1?c2:c1):Math.abs(u+.55)<.08?sh(H1,.22):H1)}const R=rx+6*k;for(let x=r(C-R);x<C+R;x++){const u=Math.abs(x+.5-C)/R,l=r(Math.pow(u,5)*2*k);for(let j=0;j<Math.max(2,r(3*k));j++)P(x,y1+j-l,j===0?sh(H1,.2):j>1.6*k?sh(H1,-.4):H1)}}
  if(t==="crown"){const y1=by-r(1*k),y0=y1-r(5*k),R=y=>Math.max(skull(y),rx*.9)+1;for(let y=y0;y<=y1;y++)span(y,R(y1),y===y1||y===y0?sh(H1,-.22):H1,C,.05,1.3);const w=R(y1);for(let i=-1;i<=1;i++){const x=C+i*w*.64,h=r((i?6.5:9)*k),b=w*.36;for(let j=0;j<h;j++){const n=(1-j/h)*b;for(let q=-n;q<n;q++)P(x+q,y0-j,tone4(H1,-(x+q-C)/w*.7,1.3))}box(x-1.5*k,y0-h-1.5*k,r(3*k),r(2.6*k),i?"#3f8fe0":"#e0394a")}for(let i=-1;i<=1;i++)box(C+fs+i*w*.5-1,y0+r(2*k),r(2.6*k),r(2.4*k),i?"#3f8fe0":"#e0394a")}
  if(t==="helmet"){const y0=r(top-3*k),y1=back?r(top+HH*.9):r(top+HH*.8);for(let y=y0;y<=y1;y++){const n=(y-mid)/(mid-y0),H=(rx+3*k)*(n<0?se(n):1-Math.pow(n/1.3,4)*.3);for(let x=r(C-H);x<=r(C+H)-1;x++){const u=(x+.5-C-fs)/rx;if(!back&&y>by-1&&u>-.66+(y>my-3?.1:0)&&u<.96)continue;P(x,y,tone4(Math.abs(x+.5-C-fs*.8)<1.8*k&&(back||y<by)?H2:H1,-((x-C)/rx*.6+n*.55)+.02,1.3))}}
   if(!back){box(C-rx*.86,ey+1,r(2.4*k),r(3*k),sh(H1,-.55));for(let x=r(C+fs-rx*.7);x<C+fs+rx*.98;x++)P(x,by-1,sh(H1,-.4));const g1="#e6eaf0",g2="#8f98a8",xa=C-rx*.7,xb=C+rx+2*k,ya=Math.max(ey+eh+1,my-r(3*k)),yb=Math.max(ya+r(4*k),chin-r(1.5*k)),bow=x=>r(Math.sin((x-xa)/(xb-xa)*Math.PI)*1.6*k);[ya,yb].forEach(y=>{for(let x=r(xa);x<xb;x++){P(x,y+bow(x),x<xa+(xb-xa)*.6?g1:g2)}});[.28,.66].forEach(t=>{const x=r(xa+(xb-xa)*t);for(let y=ya;y<yb;y++){P(x,y+bow(x),g1)}});for(let y=ya;y<=yb;y++){P(xb-1,y,g1);P(xb,y,g2)}}}};
 const phones=()=>{if(L.ears!=="phones"&&L.ears!=="headset")return;const set=L.ears==="headset";const D="#2f3442",hi="#5b6478";
  if(covers&&hat!=="cap"&&hat!=="beanie"&&hat!=="backwards"||hat==="crown"){for(let i=-1;i<=1;i+=2)for(let j=0;j<6;j++)span(SY+j,2.6,j>1&&j<4?c2:A1,C+i*(NW+4));for(let i=-NW-3;i<NW+3;i++)box(C+i,SY-2+Math.abs(i)*.2,1,2,D);return}
  const cy=ey+2,ty=top-(HS&&!covers?HS[1]*k+(S==="spiky"?3*k:0):hat==="beanie"?3.5*k:2.2*k)-1,wx=Math.max(rx,skull(cy))+(HS&&!covers&&["afro","curls","bob"].includes(L.style)?HS[0]*k:1)+.3;
  for(let d=0;d<=180;d+=1){const q=d*Math.PI/180,x=C-Math.cos(q)*wx,y=cy-Math.pow(Math.sin(q),.72)*(cy-ty);P(x,y,d<110?hi:D);P(x,y-1,D)}
  [-1,1].forEach(s=>{const h=set?s<0||back?5:0:Math.max(8,r(10*k)),w=s>0&&!back?3.4*k:5*k;for(let j=0;j<h;j++){const cut=j===0||j===h-1?1:0;for(let i=cut;i<w-cut;i++)P(C+s*(wx-2.4*k+i),cy-h*.45+j,i<1.4*k?D:tone4(j>h*.3&&j<h*.7&&i>w*.45?c2:A1,s<0?.2:-.35))}});if(set&&!back){const x0=C-wx+1.5,y0=cy+2;for(let i=0;i<=7;i++)P(x0+i*.95,y0+Math.min(i*.9,my-y0+1),D);box(x0+7,Math.min(y0+6,my+1),2,2,"#14161c")}};
 /* around the neck */
 const neckwear=()=>{const t=L.neck,sees=(q,o)=>q!==B1&&!(p.staff&&q===c2)?q:o!==B1&&!(p.staff&&o===c2)?o:CREAM,N0=N1;{const N1=sees(N0,N2);p.staff&&t==="scarf"?worn(t,"#7d2f3a",CREAM):worn(t,N1,t==="scarf"&&N2===N1?B1:N2)}};
 const worn=(t,N1,N2)=>{const G0=L.neckc==="auto"?"#e6b030":N1,R=Math.max(NW+2.5,6);
  if(t==="chain"){if(back){box(C-R*.7,SY,r(R*1.4),1,G0);return}for(let i=-R;i<=R;i+=.5){const y=SY+1+4*Math.sqrt(Math.max(0,1-(i/R)*(i/R)));P(C+i,y+1,sh(B1,-.42));P(C+i,y,(r(i*2)&1)?sh(G0,.35):sh(G0,-.12))}box(C-1,SY+5,3,3,(i,j)=>(i!==1&&j===2)?null:i+j<2?sh(G0,.5):G0)}
  if(t==="medal"){if(back){box(C-R*.7,SY,r(R*1.4),2,N1);return}const n=r(TL*.5);for(let j=0;j<n;j++)[-1,1].forEach(s=>{const x=C+s*R*.8*(1-j/n);box(x-1,SY+j,3,1,i=>i===1?N2:N1)});for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++)if(x*x+y*y<18)P(C+x,SY+n+2+y,x*x+y*y>10?"#c98a1b":tone4("#f5c744",-(x+y)/6,1.4))}
  if(t==="beads"&&!back)for(let i=0;i<=14;i++){const q=i/14*Math.PI,y=SY+r(TL*.24*Math.sin(q));box(C-Math.cos(q)*R-1,y,2,2,i%2?N2:sh(N2===B1?CREAM:N2,-.25))}
  if((t==="lanyard"||t==="whistle")&&!back){const n=r(TL*(t==="lanyard"?.46:.2));for(let j=0;j<n;j++)[-1,1].forEach(s=>P(C+s*R*.7*(1-j/n),SY+j,N1));if(t==="lanyard")box(C-2,SY+n,5,6,(i,j)=>j===0?N2:j===2&&i>0&&i<4||j===4&&i>0&&i<3?"#7b8290":"#f4f1e6");else{box(C-1,SY+n,4,2,"#dfe3ea");box(C-1,SY+n+2,2,1,"#9aa3b2")}}
  if((t==="beads"||t==="lanyard"||t==="whistle")&&back)box(C-R*.6,SY,r(R*1.2),1,N1);
  if(t==="net"){for(let j=0;j<(back?3:7);j++){const h=R+1.5-j*.5;for(let x=r(C-h);x<C+h;x++)if((x+j)%3===0||(x-j+60)%3===0&&j%3!==1)P(x,SY+j,j%3===2?"#cfc8b8":"#f1ece0")}}
  if(t==="towel"){for(let j=0;j<4;j++)span(SY-2+j,NW+2.6,sh("#eee9dc",j>2?-.15:0));if(!back)[-1,1].forEach(s=>{for(let j=0;j<TL*.3;j++)box(C+s*R*.92-2,SY+1+j,4,1,i=>j>TL*.3-3&&j<TL*.3-1?N1:i===3?"#cfc9ba":"#eee9dc")})}
  if(t==="bigchain"){if(back)box(C-R*.8,SY,r(R*1.6),2,G0);else{for(let i=0;i<=26;i++){const q=i/26*Math.PI,y=SY+TL*.55*Math.pow(Math.sin(q),1.2);box(C-Math.cos(q)*R-1,y,2,2,i%2?sh(G0,.3):sh(G0,-.2))}const y=SY+r(TL*.55);for(let j=0;j<7;j++)for(let i=0;i<7;i++)if(Math.abs(i-3)+Math.abs(j-3)<5)P(C-3.5+i,y+j,Math.abs(i-3)+Math.abs(j-3)>3?sh(G0,.25):c1===B1?sh(G0,-.25):c1)}}
  if(t==="tags"){if(!back){for(let j=0;j<4;j++)[-1,1].forEach(s=>P(C+s*R*.62*(1-j/4),SY+j,"#aab2be"));box(C-1,SY+4,3,3,(i,j)=>j===0&&i===0?null:i===2?"#8f98a8":"#d4dae2")}}
  if(t==="bandana"){const q=N1===B1?N2:N1,z=q===N1?N2:N1;for(let j=0;j<3;j++)span(SY-1+j,NW+1.8,q);if(!back)for(let j=0;j<6;j++)span(SY+2+j,(6-j)*.95,dx=>j===2&&Math.abs(Math.abs(dx)-1.5)<.6||j===4&&Math.abs(dx)<.6?z:q)}
  if(t==="scarf"){const h=5,y0=Math.max(SY-3,chin+1),w=Math.min(chest*.8,Math.max(NW+2.6,6.5)),st=(x,y)=>{const q=(((r(x+y*.6)%8)+8)%8)<4?N1:N2;return q===B1?sh(q,.16):q},was=a.slice();for(let j=0;j<h;j++)span(y0+j,w-(j===0||j===h-1?1.4:0),dx=>j===4&&dx<w*.4?sh(st(dx,j),-.3):st(dx,j),C,j<2?.25:j>4?-.25:0);if(!back){const n=p.staff?5:9;for(let j=0;j<n;j++)for(let i=0;i<5;i++){const z=(j>>1)%2?N1:N2,q=z===B1?sh(z,.16):z;if(j>n-2){if(i%2===0)P(C-w*.72+i,y0+h-1+j,q);continue}P(C-w*.72+i,y0+h-1+j,i===4?sh(q,-.3):i===0?sh(q,.14):q)}}
   // A dark edge under it, so a scarf in the shirt's color is still a scarf.
   const on=(x,y)=>a[y*FW+x]!==was[y*FW+x],edge=[];for(let y=r(y0);y<y0+h+10;y++)for(let x=1;x<FW-1;x++)if(!on(x,y)&&at(x,y)&&(on(x,y-1)||on(x-1,y)||on(x+1,y)))edge.push([x,y]);edge.forEach(([x,y])=>P(x,y,sh(at(x,y),-.45)))}};
 /* What a free hand carries, held the way a person holds it. (x, y) is the hand,
    d the way the forearm points and how the arm is: "hang" by the side, "sit" on
    the thigh, "up" in the air, "bent" at the waist. "under" is drawn before the arm. */
 const HAS=L.hold!=="none"&&!p.staff&&!p.band&&!p.load,BENT=HAS&&["football","basketball","cup","popcorn","trophy"].includes(L.hold);
 const held=(x,y,s,how="hang",d=[s*.06,1])=>{if(!HAS||s!==iH&&L.hold!=="poms")return;const n=Math.hypot(d[0],d[1])||1,was=a.slice();heldIn(r(x),r(y),s,how,[d[0]/n,d[1]/n]);const X=r(x),Y=r(y),new_=(i,j)=>a[j*FW+i]!==was[j*FW+i],rim_=[];
  for(let j=Math.max(1,Y-30);j<Math.min(FH-1,Y+26);j++)for(let i=Math.max(1,X-32);i<Math.min(FW-1,X+32);i++)if(!new_(i,j)&&was[j*FW+i]&&(new_(i-1,j)||new_(i+1,j)||new_(i,j-1)||new_(i,j+1)))rim_.push([i,j]);
  rim_.forEach(([i,j])=>P(i,j,sh(at(i,j),-.45)))};
 // Paint a shape that turns with the arm: u runs along d, v along w.
 const turn=(x,y,d,w,R,f)=>{const k=d[0]*w[1]-d[1]*w[0];for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const q=f((i*w[1]-j*w[0])/k,(d[0]*j-d[1]*i)/k);if(q)P(x+i,y+j,q)}};
 const foam=(x,y,d,s)=>turn(x,y,d,[-d[1]*s,d[0]*s],20,(u,v)=>{const w=Math.abs(v);if(u<-2||u>17)return null;if(u<.5)return w<3?c1:null;if(u<8.5)return w<3.9-(u>7.5?.8:0)?(w<.6&&u>2&&u<7?sh(c1,-.1):tone4(c2,-v/6)):v<0&&v>-6&&u>2&&u<5.5?sh(c2,-.12):null;return w<1.9-(u>16?.8:0)?tone4(c2,-v/4):null});
 const heldIn=(x,y,s,how,d)=>{const t=L.hold,UP=how==="up",SIT=how==="sit",Q=(a1,b1,w,h,q)=>box(x+a1,y+b1,w,h,q),w=[-d[1]*s,d[0]*s],grips=()=>{for(let j=0;j<2;j++)span(y+j,2,sh(sk,.06),x+.5)};
  if(how==="under"){if(t!=="clipboard")return;
   // Tucked on its side against the hip, the fingers under its long edge.
   turn(x,y,d,w,15,(u,v)=>{if(u>1||u<-9||v<-6.5||v>7.5)return null;if(v>5.5&&u<-2&&u>-6)return"#aab2be";return u>0||u<-8||v<-5.5||v>6.5?"#7a5232":v<4&&v>-4&&((r(v)%3)+3)%3===0&&u<-1.5&&u>-7?"#8a919e":"#f4f1e6"});return}
  if(t==="clipboard"){if(SIT){for(let j=0;j<7;j++)span(y-3+j,6.5,dx=>{const e=j===0||j===6||Math.abs(dx)>5.4;return e?"#7a5232":j%2===0&&Math.abs(dx)<4?"#8a919e":"#f4f1e6"},x+3+j*.4);Q(-4,-1,2,3,"#aab2be")}grips();return}
  if(t==="finger")return foam(x,y,d,s);
  if(t==="football"){const q=UP?[1,-.25]:SIT?[1,.15]:[1,-s*.3],cy=UP?y-4:SIT?y+3:y,cx=x;return turn(cx,cy,q,[-q[1],q[0]],9,(u,v)=>{const h=3.9*(1-(u*u)/50);return Math.abs(u)>6.8||Math.abs(v)>h?null:Math.abs(Math.abs(u)-4.3)<.6||Math.abs(v+1)<.6&&Math.abs(u)<2.4?"#eee9dc":tone4("#8a4a26",-v/5)})}
  if(t==="basketball"){const cy=UP?y-6:SIT?y+5:y;for(let j=-5;j<=5;j++)span(cy+j,5.4*Math.sqrt(Math.max(0,1-j*j/28)),(dx)=>Math.abs(dx-.5)<.6||j===0||Math.abs(Math.abs(dx)-4.4+Math.abs(j)*.5)<.4&&j%2?"#6b3010":"#d9762c",x);if(SIT)grips();return}
  if(t==="poms"){const cx=r(x+d[0]*3),cy=r(y+d[1]*3);for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)if(i*i+j*j<25-((i*7+j*5)&3)*3)P(cx+i,cy+j,tone4(((i*7+j*11+(i*j&3)*5+400)%5)<2?c2:c1,-(i+j)/9));return}
  // A towel hangs from the fist, lies over the knee, or whirls overhead.
  if(t==="towel"){if(UP)turn(x,y,[s,[-.45,-.1,.2,-.1][fr]],[0,1],16,(u,v)=>{const m=v+2+Math.sin(u*.6+fr*1.6)*1.2;return u<-1||u>14||Math.abs(m)>2.4?null:u>2&&u<3.2||u>10.5&&u<12?c2:m>1.4?sh(c1,-.25):c1});
   else for(let j=0;j<(SIT?8:13);j++)Q(-2+r(Math.sin(j*.5)+d[0]*j*.7),j,4,1,i=>j===2||j===(SIT?6:10)?c2:i===3?sh(c1,-.25):c1);return grips()}
  // A pennant dips with the arm, its cloth falling toward the floor.
  if(t==="pennant"){const e=UP||SIT?[s*(UP?.12:-.3),-1]:[d[0]+s*.28,d[1]],n=Math.hypot(e[0],e[1]),D=[e[0]/n,e[1]/n],W=UP?[s,[.1,-.12,-.2,-.05][fr]]:SIT?[-s,.15]:[s*.95,.3];turn(x,y,D,W,24,(u,v)=>{if(u<-3||u>17)return null;if(Math.abs(v)<.7)return"#b98a52";const q=4.6*(1-v/14);return v>0&&v<14&&Math.abs(u-12)<q?v<3?c2:c1:null});return grips()}
  if(t==="cup"){Q(-3,-7,6,10,(i,j)=>j===0?"#f4f1e6":(i===0||i===5)&&j>7?null:j>2&&j<5?c2:tone4(c1,(3-i)/4));return grips()}
  if(t==="popcorn"){Q(-3,-5,7,9,(i,j)=>i%2?"#f4f1e6":"#c8322f");[[-3,-7],[-1,-8],[1,-7],[3,-8],[-2,-6],[0,-6],[2,-6]].forEach(([i,j])=>{P(x+i,y+j,"#fff3cf");P(x+i,y+j+1,"#e8cf8a")});return grips()}
  if(t==="trophy"){Q(-3,-12,7,6,(i,j)=>j>3&&(i===0||i===6)||j>4&&(i===1||i===5)?null:tone4("#e6b030",(3-i)/4,1.4));[-4,4].forEach(i=>{P(x+i,y-10,"#d9a42a");P(x+i,y-9,"#d9a42a")});Q(-1,-6,3,6,(i)=>i?"#b98618":"#e6b030");Q(-3,2,7,3,"#4a2e1c");return grips()}
  // A helmet hangs crown down from its face mask, or sits on the knee under a palm.
  if(t==="helmet"){if(SIT){for(let j=0;j<10;j++)span(y+j,Math.min(6.5,6.6*Math.sqrt(1-Math.pow((7-Math.min(7,j))/8.2,2))),(dx)=>j>4&&dx>3?j%2?"#dfe3ea":"#23202a":Math.abs(dx)<1&&j<6?c2:tone4(c1,-dx/8),x+2);return grips()}
   turn(x,y,d,w,17,(u,v)=>{const m=Math.abs(v);if(u<-.5||u>15)return null;if(u<5)return m<4.4&&(u<1||u>=2.5&&u<3.5||m>3.4||m<.6)?"#cfd5de":null;const h=6.6*Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,u-8)/7.2,2)));return m>h?null:u<6.2&&m<5?"#23202a":m<1?c2:m>3.2&&m<4.6&&u>7&&u<8.4?"#23202a":tone4(c1,-v/7)});return grips()}
  if(t==="glove"){turn(x,y,d,w,13,(u,v)=>{const h=u<-1.5||u>9?0:u<1?3.2:4.9*Math.sqrt(Math.max(0,1-Math.pow((u-3.8)/5.8,2)));if(v<-3.2&&v>-6&&u>0&&u<4.5)return"#8a5226";return Math.abs(v)>h?null:u<0?"#c98a4a":u>5&&((r(v)%3)+3)%3===0||u>2&&u<5&&Math.abs(v)<1.8?"#6b3a1e":"#a0622e"});if(UP)Q(-1,-5,3,3,(i,j)=>i===1&&j===1?"#c8322f":"#f4f1e6");return}
  // A megaphone hangs bell down, stands on the knee, or goes to the mouth.
  if(t==="megaphone"){const D=SIT?[0,1]:d;turn(x,y,D,[-D[1]*s,D[0]*s],16,(u,v)=>(UP&&(u+=5),u<(UP?0:-2))||u>(SIT?9:UP?14:12)||Math.abs(v)>1.6+Math.max(0,u)*.4?null:u>(SIT?7:10)?c2:u>3.5&&u<5?c2:tone4(c1,-v/6));return grips()}
  if(t==="cowbell"){const D=SIT?[0,1]:d;turn(x,y,D,[-D[1]*s,D[0]*s],13,(u,v)=>{const m=Math.abs(v);if(u<-1||u>(SIT?8:9))return null;if(u<2)return m<1.6?"#3a3f4c":null;return m<2.2+(u-2)*.36?u>(SIT?7:8)?sh("#c9962a",-.4):tone4("#d9a834",-v/5):null});return grips()}
  // A poster hangs from its top edge, stands on the lap, or goes up in both hands.
  if(t==="sign"){const w_=abbrOf(p),g_=w_&&!back?[...w_].map(q=>LET[q]):[],n=g_.reduce((a1,b1)=>a1+b1.length/5+1,-1),W_=UP?Math.max(r(sx*2+1),n+6):Math.max(13,n+4),H_=UP?13:11,X0=UP?r(C-W_/2):SIT?x-1:x-r(W_*.62),Y0=UP?y-H_+2:SIT?y-H_+3:y;
   box(X0,Y0,W_,H_,(i,j)=>i===0||j===0||i===W_-1||j===H_-1?c1:back?"#d8d2c2":"#f4f1e6");let q0=0;g_.forEach(b=>{const m=b.length/5;[...b].forEach((v,i)=>{if(v==="1"){const k=q0+i%m;P(X0+r((W_-n)/2)+(flip?n-1-k:k),Y0+r((H_-5)/2)+(i/m|0),sh(clear(c1,"#f4f1e6"),-.1))}});q0+=m+1});
   if(UP)[-1,1].forEach(i=>{for(let j=0;j<3;j++)span(y+j,2,sh(sk,.06),C+i*(W_/2-2))});else grips()}};
 // Carried at the waist: a ball tucked in the elbow or on the hip, a drink or a trophy upright.
 const carry=s=>{const t=L.hold,x0=armX(s,4),y0=SY+3+AW/2,k=moving?Math.sin(ph*Math.PI*4)*.8:0,arm=(E,H)=>tube([[x0,y0],E,H],q=>AW/2*(q>.86?.94:1.04-.3*q),q=>q<SLV?cuff(q,r(y0+q*AL),r(x0)):q>.84?sh(sk,.06):sk,0,true);
  if(t==="football"){const H=[C+s*chest*.72,y0+AL*.72+k];held(C+s*(chest+.5),y0+AL*.46+k,s,"bent");arm([x0+s*3.6,y0+AL*.46],H);return}
  if(t==="basketball"){const X=C+s*(Math.max(chest,hips)+4),Y=y0+AL*.5+k;held(X,Y,s,"bent");arm([X+s*5,y0+AL*.36],[X+s*.5,Y+5]);return}
  const H=[C+s*(chest+.5),y0+AL*(t==="trophy"?.8:.74)+k];arm([x0+s*3.4,y0+AL*.46],H);held(H[0],H[1],s,"bent")};
 /* put it together */
 const both=e==="Cheer"||e==="Shoot"&&fr>0,one=e==="Wave"||e==="High five"||e==="Raise a glass"||e==="Throw"&&!fr,far=back?-1:1,sx=Math.max(chest+3,(chin>SY-AL*.6?rx+2.5*k:0))+AW/2,moving=!!G0;
 // The same hand has it from behind, and a drink or a clipboard is never thrown in the air.
 const iH=back&&!one?1:-1,keep=HAS&&(e==="Groan"||e==="Cheer"&&["cup","popcorn","clipboard"].includes(L.hold))&&!(back&&sit),rest=s=>{if(sit)satArm(s,back);else if(s===iH&&BENT){if(!back)carry(s)}else down(s,0,true)};
 // Where the hands go for everything done in front of the body: [left, right],
 // null for an arm that just hangs. Points are on the picture, y down.
 // An arm in stride: it swings from the shoulder with the opposite leg and the
 // elbow keeps its bend, folding a little more in front than behind.
 const swingArm=s=>{const w=Math.sin((ph+(s>0?0:.5))*Math.PI*2-Math.PI/2)*amp,b=(G0.mid*amp+w*G0.arm)*rad,f=(w+1)/2,el=(G0.elbow[0]+(G0.elbow[1]-G0.elbow[0])*f)*(amp<1?.8:1)*rad,U=AL*.47,F=AL*.45,W=.6,D=(back?-1:1)*.2,x0=armX(s,4),y0=SY+3+AW/2,ex=x0+Math.sin(b)*U*W+s*.8,ey=y0+Math.cos(b)*U,hx=ex+Math.sin(b+el)*F*W,hy=ey+Math.cos(b+el)*F+(hx-x0)*D;held(hx,hy+1,s,"under",[hx-ex,hy-ey]);
  tube([[x0,y0],[ex,ey],[hx,hy]],q=>AW/2*(q>.86?.94:1.04-.3*q),q=>q<SLV?cuff(q,r(y0+q*AL),r(x0)):q>.84?sh(sk,.06):sk,s===far?-.2:0,true);held(hx,hy+1,s,"hang",[hx-ex,hy-ey])};
 const low=SY+AL*.64,by_=my+3,lift=(x,y)=>{const u=fr/3,X=C+chest+3;return[null,[X+(x-X)*u,low+(y-low)*u,1]]},grip=({Eat:()=>lift(C+fs+6,by_+3),Drink:()=>lift(C+fs+8,my+5),
  Polish:()=>{const x=C-2+[0,1,1,0][fr],y=low+[0,0,-1,-1][fr];return[[x,y],[x+6+[0,1,0,-1][fr],y-3+[0,1,2,1][fr]]]},Pour:()=>[[C-2,low+2],[C+chest+4,SY+AL*.24+(fr?3:0)]],Cook:()=>[[C-5,low+1],[C+8+[3,0,-3,0][fr],low-1+[0,2,0,-2][fr]]],
  Talk:()=>[fr===2&&!HAS?[C-chest-3,low-2]:null,[C+chest+[4,6,5][fr],low-[0,6,2][fr]]],
  Play:()=>[[C-chest*.5,low-fr*2],[C+chest*.8,low-2+fr*2]],Pet:()=>fr===4?[null,[C+chest+4,HIP+2]]:[[C+chest*.2,HIP+1],[C+chest+9+fr*3,(back?FY-25:FY-13)-(fr%3?1:0)]],Peek:()=>[null,[C+rx*.72,ey-3,1]],Leash:()=>[null,[C+chest+4,low+2]],
  Dribble:()=>[[C-chest-1,low-3],[C+chest+5,low+[0,3,6,3][fr]]],
  March:()=>p.band==='major'?[[C-chest*.8,low+1],[C+chest+8,SY+AL*.3-fr*7]]:p.band==='horn'?[[C+1,my+5],[C+7,my+5]]:p.band==='sousa'?[[C-4,low],[C+5,low-3]]:[[C-7,low+fr*4],[C+8,low+4-fr*4]],
  Catch:()=>[[C+3,SY+7],[C+chest+3,SY+6]],Serve:()=>[[C+chest*.2,low-1+fr*4],[C+chest+7,low-1+fr*5]],
  // Waiting tables: a plate held level in both hands, a glass in one with the
  // other under it, reaching into the kitchen window, writing, wiping down.
  Carry:()=>p.load==='drink'?[[C+3,low+1],[C+6,low-4]]:[[C-chest*.55,low-2],[C+chest*.75,low-2]],Pickup:()=>fr?[[C-chest*.4,low-6],[C+chest*.8,low-6]]:[[C+chest*.5,SY+5],[C+chest+11,SY+3]],
  Note:()=>[[C-3,low-3],[C+5+fr*2,low-6+fr]],Wipe:()=>[null,[C+chest+[2,6,9,5][fr],low+[4,6,4,3][fr]]]})[e]?.()||(e==="Shoot"&&!fr?[[C+2,low-4],[C+chest*.8,low-4]]:e==="Throw"&&fr?[null,fr===1?[C+chest+16,SY+7]:[C+chest*.6,low+2]]:null);
 // The upper arm hangs from the shoulder and the forearm goes to the hand, the
 // way an arm folds; only a long reach pulls the elbow off the side.
 const bend=(s,[hx,hy])=>{const x0=armX(s,4),y0=SY+3+AW/2,F=AL*.56,E=[x0+s*AW*.45,y0+AL*(hy<SY?.36:.42)],d=Math.hypot(hx-E[0],hy-E[1]);
  if(d>F){const k=1-F/d;E[0]+=(hx-E[0])*k;E[1]+=(hy-E[1])*k}const u=Math.hypot(E[0]-x0,E[1]-y0),m=AL*.56;if(u>m){const k=m/u,ax=E[0],ay=E[1];E[0]=x0+(ax-x0)*k;E[1]=y0+(ay-y0)*k;hx+=E[0]-ax;hy+=E[1]-ay}
  tube([[x0,y0],E,[hx,hy]],q=>AW/2*(q>.86?.94:1.04-.3*q),q=>q<SLV?cuff(q,r(y0+q*AL),r(x0)):q>.84?sh(sk,.06):sk,0,true);return[r(hx),r(hy)]};
 // A glass tipped up to the lips: the rim at (x, y), the base out and level.
 const tilt=(x,y)=>{for(let u=0;u<11;u+=.5)for(let v=-4;v<=4;v+=.5)P(x+u*.9-v*.42,y-1+u*.42+v*.9,u>10?"#fff1d0":Math.abs(v)>3.4?"#fff1d0":u<3?"#f7e6c0":v>1.5?"#a85c1c":v<-1?"#f2b04a":"#d98a2c")},knuckles=q=>{for(let j=-2;j<=2;j++)span(q[1]+j,j===-2||j===2?2:3,sh(sk,.06),q[0])};
 const cup=(x,y)=>{box(x-4,y-9,8,10,(i,j)=>j<3?(i+j)%4===0?"#e9dfc4":"#fff8e6":i===0?"#f2b04a":i>5?"#a85c1c":"#d98a2c");box(x+4,y-6,3,6,(i,j)=>i===2||j===0||j===5?"#fff1d0":null)},orb=(x,y,R,c)=>{for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++)if(i*i+j*j<=R*R+1)P(x+i,y+j,i===0||j===0?"#5c2a10":tone4(c,-(i+j)/R*.6))},egg=(x,y)=>{for(let j=-3;j<=3;j++)span(y+j,5.5*Math.sqrt(1-j*j/12),j===0?"#f4f6ee":"#8f4822",x)},plate=(x,y)=>{for(let j=0;j<3;j++)span(y-2+j,j===1?10:8.5,j===0?"#e4e8ee":"#9aa3b2",x);box(x-7,y-10,5,8,(i,j)=>j<2?"#fff8e6":i>3?"#a85c1c":"#d98a2c");box(x+1,y-5,8,3,(i,j)=>j===0?(i%3?"#e6b84a":"#c8322f"):"#f4f6ee")};
 if(L.back==="wings")wings();if(L.back==="cape"&&!back)cape();
 if(back&&grip)grip.forEach((q,i)=>q&&bend(i?1:-1,q));
 if(back&&BENT&&!sit&&!grip&&(keep||!both&&e!=="Groan"))carry(iH);
 if(!both&&!one&&!grip&&e!=="Groan"&&moving)swingArm(far);
 if(!sit)legs();else if(back){lap();if(!both&&!one&&!grip&&e!=="Groan")satArm(-1,false)}
 if((long||S==="mullet")&&!back)for(let y=r(mid);y<chin+HH*(S==="locs"?.28:S==="mullet"?.3:.4);y++)span(y,rx*(S==="mullet"?.84:.96),sh(hr,-.3));
 for(let y=Math.min(chin-3,SY-1);y<SY+3;y++)span(y,NW,sh(sk,y<chin+3?-.34:-.18));
 if(M>1&&!HOOD&&kit!=="tux")for(let i=1;i<=Math.min(4,M);i++)span(SY-i,chest*.72-i*1.5,kit==="tank"?sk:B1);
 torso();if(!p.band)digits();else if(!back){const h=HIP-SY-4;for(let j=0;j<h;j++){const q=(j/h-.5)*chest*1.5;box(C+q-2,SY+3+j,4,1,"#f4f6ee");box(C-q-2,SY+3+j,4,1,"#f4f6ee")}[0,1,2].forEach(j=>box(C-1,SY+5+j*7,2,2,"#e0b13a"));[-1,1].forEach(i=>box(C+i*(chest-2)-4,SY+1,8,3,"#e0b13a"))}if(!back&&L.back==="pack")pack();if(!back&&(L.back==="sling"||L.back==="batbag"||L.back==="ballbag"))sling();if(!back&&L.back==="batbag")for(let j=0;j<6;j++)box(C+chest*.85+j*.3,SY-j,3,1,j>3?"#c9975a":K1);if(!back&&L.back==="flag")flag();if(sit&&!back)lap();
 if(grip){if(!back)[-1,1].forEach((s,i)=>{if(!grip[i]&&!(i&&one)){rest(s)}})}else if(!both&&e!=="Groan"){if(sit){if(!one&&HAS&&!back)satArm(1,false);satArm(-1,back);if(!one&&(!HAS||back))satArm(1,false)}else if(one)rest(-1);else if(moving){if(BENT&&-far===iH)rest(iH);else swingArm(-far)}else{rest(-1);rest(1)}}
 if(back&&L.back==="cape")cape();if(back&&L.back==="pack")pack();if(back&&L.back==="sling")sling();if(back&&L.back==="flag")flag();if(back&&L.back==="batbag"){for(let j=0;j<TL+8;j++){const x=r(C-chest*.55+j*.36),h=j<2||j>TL+5?2:3;for(let i=-h;i<h;i++)P(x+i,SY-3+j,j%9===4?K2:tone4(K1,-i/h*.6))}for(let j=0;j<5;j++)box(C-chest*.5-2,SY-8+j,3,1,"#c9975a")}if(back&&L.back==="ballbag"){for(let y=-9;y<=9;y++)for(let x=-8;x<=8;x++)if(x*x*1.2+y*y<82){const g_=((x+y*3)%6+6)%6;P(C+x,SY+TL*.5+y,(x+y+40)%5===0||(x-y+40)%5===0?K1:g_<2?"#d9762c":g_<4?"#b85a1e":"#8a4a26")}}
 if(L.neck!=="scarf")neckwear();
 head();if(L.neck==="scarf")neckwear();
 // A tall band hat with a plume, and what each one plays.
 if(p.band){const b=r(ey-8*k),h=r(17*k),w=rx*.8;for(let j=0;j<h;j++)span(b-j,w*(1+j/h*.12),j<4?"#e0b13a":j>h-3?"#f4f6ee":c1);box(C-3,b-h*.62,6,6,(i,j)=>(i===0||i===5)&&(j===0||j===5)?null:"#e0b13a");for(let j=0;j<4;j++)span(b+1+j*.8,w*(1.05-j*.12),"#14161c");for(let j=0;j<13;j++)span(b-h-j,3.6*Math.sin((j+2)/15*Math.PI)+1,j<3?c2:"#f4f6ee");
  if(!back&&p.band==='sousa'){const G="#e0b13a";for(let q=0;q<64;q++){const u=q/64*6.283,X=C+Math.cos(u)*(chest+6),Y=SY+15+Math.sin(u)*21;if(Y<SY+1&&X<C)continue;box(X-2,Y-2,5,5,(i,j)=>i===0||j===0?"#ffe08a":i>3||j>3?"#8a6414":G)}const X=C+chest+3,Y=SY-19;box(X-3,Y+6,7,14,(i)=>i<2?"#ffe08a":i>4?"#8a6414":G);for(let j=-13;j<=13;j++)span(Y+j,16*Math.sqrt(1-j*j/180),Math.abs(j)>10?"#ffe08a":G,X);for(let j=-8;j<=8;j++)span(Y+j,10*Math.sqrt(1-j*j/70),"#9c7414",X);for(let j=-4;j<=4;j++)span(Y+j,5*Math.sqrt(1-j*j/20),"#5a3e0c",X)}
  if(!back&&p.band==='snare'){const y=r(low+3),w=13;for(let j=0;j<15;j++)span(y+j,w,j<3||j>12?"#f4f6ee":j%4===1?"#b98a2a":"#e0b13a");for(let j=-3;j<=3;j++)span(y+j,w*Math.sqrt(1-j*j/14),"#f6f1e2")}}
 const reach=SY-r(AL*.8);let hand=null;const lifted=[];if(both){const n=e==="Cheer"?[0,4,7,4][fr]:0;const set=e==="Shoot"&&fr===1;[-1,1].forEach(s=>{if(keep&&s===iH)return rest(s);if(HAS&&!back&&L.hold==="megaphone"&&s===iH&&e==="Cheer"){const q=bend(s,[C-rx*.4-5,my+3]);return held(q[0],q[1]-2,s,"up",[-1,.12])}const q=up(s,set?mid-3:reach+n-(s>0&&e==="Shoot"?4:0),set?6:sx);if(s>0)hand=q;if(e==="Cheer"&&!(L.hold==="sign"&&s<0))lifted.push([q,s])});lifted.forEach(([q,s])=>held(q[0],q[1],L.hold==="sign"?iH:s,"up",[s*[.05,.2,.3,.2][fr],-1]))}else if(one)hand=up(1,e==="High five"&&!fr?reach+11:e==="Throw"?reach+4:reach,sx+(e==="Wave"?2+Math.sin(fr/8*Math.PI*2)*5:0));else if(e==="Groan"){[-1,1].forEach(s=>{if(keep&&s===iH)rest(s);else up(s,ey+1+fr*3,rx+AW*.3)})}
 if(grip&&!back){const h=grip.map((q,i)=>q&&!(i&&one)?bend(i?1:-1,q):null),[a,b]=h;
  if(p.band==='snare')h.forEach((q,i)=>{if(q)for(let j=0;j<9;j++)P(q[0]+(i?-j:j)*.7,q[1]-3+j*.7,"#f0d9a8")});
  if(p.band==='horn'){const y=my+1;box(C-1,y,20,3,(i,j)=>j===0?"#ffe08a":"#e0b13a");box(C+4,y+3,8,4,(i,j)=>j===3||i===0||i===7?"#e0b13a":null);for(let i=0;i<8;i++)box(C+18+i,y+1-i*.9,1,2+i*1.8,i>5?"#ffe08a":"#c99a2a")}
  if(p.band==='major'&&b){for(let j=-20;j<34;j++)box(b[0]-1,b[1]+j,3,1,j%6<2?c2:"#f4f6ee");for(let j=-6;j<=6;j++)span(b[1]-25+j,6*Math.sqrt(1-j*j/40),"#e0b13a",b[0]+.5)}
  if(e==="Drink"){if(fr===3)tilt(C+fs+1,my);else cup(b[0]+1,b[1]+2);knuckles(b)}if(e==="Eat"){box(b[0]-1,b[1]-5,8,2,"#d98a3a");box(b[0]-2,b[1]-3,10,1,"#4c9a3f");box(b[0]-1,b[1]-2,8,2,"#6b3519");box(b[0]-1,b[1],8,1,"#d98a3a")}
  if(e==="Polish"){const[x,y]=a;box(x-1,y-8,6,10,(i,j)=>i===0||i===5||j===9?"#e8f4ff":i===2?"#ffffff":"#a9c6da");for(let j=0;j<4;j++)box(x-3,y-2+j,j%3?4:3,1,sh(sk,j===3?-.12:.06));
   box(b[0]-3,b[1]-3,6,6,(i,j)=>(i===0||i===5)&&(j===0||j===5)?null:(i+j*2)%7===0?"#c9ced8":"#f4f6ee");for(let j=0;j<4;j++)box(b[0]+(j%3?1:2),b[1]-1+j,j%3?4:3,1,sh(sk,j===3?-.12:.06))}
  if(e==="Pour"){box(a[0]-3,a[1]-9,8,10,(i,j)=>i===0||i===7||j===9?"#e8f4ff":j<8-fr*2?"#a9c6da":j<9-fr*2?"#fff8e6":"#d98a2c");for(let j=0;j<4;j++)box(a[0]-4,a[1]-4+j,j%3?4:3,1,sh(sk,j===3?-.12:.06))}
  if(e==="Cook"){for(let j=0;j<11;j++)P(b[0]+2+j*.3,b[1]-2+j,"#9aa3b2");box(b[0]+4,b[1]+8,5,3,"#c9ced8")}
  if(e==="Serve"){if(p.load==='drink'){cup(b[0]-1,b[1]+2);knuckles(b)}else plate((a[0]+b[0])/2+1,b[1])}
  if(e==="Carry"||e==="Pickup"&&fr){if(p.load==='drink'){cup(b[0]-1,b[1]+2);knuckles(b)}else plate((a[0]+b[0])/2,b[1]-1)}
  if(e==="Note"){box(a[0]-3,a[1]-8,8,10,(i,j)=>j===0?"#c8322f":j%3===2&&i>0&&i<7?"#9aa3b2":"#fff8e6");for(let j=0;j<6;j++)P(b[0]-1+j*.4,b[1]-2-j,"#e6b84a")}
  if(e==="Wipe"){box(b[0]-4,b[1]+1,9,4,(i,j)=>(i+j)%4===0?"#8fc4d8":"#f4f6ee");for(let j=0;j<3;j++)span(b[1]+j,j===2?2:3,sh(sk,.06),b[0])}
  if(e==="Shoot")orb((a[0]+b[0])/2+2,b[1]-5,5,"#e07a2c")}
 if(hand&&!back){if(e==="Shoot"&&fr===1)orb(C,hand[1]-4,5,"#e07a2c");if(e==="Throw")egg(hand[0]+2,hand[1]-3)}
 if(hand){const[x,y]=hand;
  if(e==="Raise a glass")cup(x,y);
  if(e==="Cheer"&&L.hold==="none"&&L.num%2)foam(x,y,[.1,-1],1)}
 // The back bends from the hips; the legs stay where the feet are.
 const bow=sit?0:(G0?G0.bow*amp:BOW[e]||0)*(e==="Pet"&&fr===4?.5:1);if(bow)for(let y=0;y<HIP;y++){const n=r((HIP-Math.max(y,SY-2))*bow);if(n)for(let x=FW-1;x>=0;x--)a[y*FW+x]=x>=n?a[y*FW+x-n]:null}
 const over=bow*(HIP-SY+2);out=bake(a,FW,FH,C,sit?HIP+11:FY,flip);out.head=[C-rx+over,top,C+rx+over,chin];out.hip=HIP;out.sy=SY;
 while(SP.size>700)SP.delete(SP.keys().next().value);SP.set(key,out);spent+=performance.now()-began;return out}
// Outline the cells in a dark shade of what they border, trim, and note where
// the feet are (fx, fy) so every fan stands on the same spot.
const RGBA=new Map(),rgba=k=>{let v=RGBA.get(k);if(v===undefined){const n=k.length===4?[1,2,3].map(i=>parseInt(k[i]+k[i],16)):[1,3,5].map(i=>parseInt(k.slice(i,i+2),16));RGBA.set(k,v=(255<<24|n[2]<<16|n[1]<<8|n[0])>>>0)}return v};
const RIMS=[new Map(),new Map()],rim=(n,lit)=>{if(n===INK)return INK;const m=RIMS[lit?1:0];let v=m.get(n);if(!v)m.set(n,v=blend(n,"#140d12",lit?.66:.82));return v};
function bake(a,w,h,fx,fy,flip){
 const o=a.slice();let x0=w,y0=h,x1=0,y1=0,u0=w,v0=h,u1=0,v1=0;for(let i=0,y=0;y<h;y++)for(let x=0;x<w;x++,i++)if(a[i]){if(x<u0)u0=x;if(x>u1)u1=x;if(y<v0)v0=y;if(y>v1)v1=y}
 for(let y=Math.max(0,v0-1);y<=Math.min(h-1,v1+1);y++)for(let x=Math.max(0,u0-1);x<=Math.min(w-1,u1+1);x++){const i=y*w+x;if(!a[i]){const n=(y<h-1&&a[i+w])||(x&&a[i-1])||(x<w-1&&a[i+1])||(y&&a[i-w]);if(n)o[i]=w===FW?rim(n,!a[i-1]&&(a[i+1]||y<h-1&&a[i+w])):INK}if(o[i]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
 const c=document.createElement("canvas");c.cw=x1-x0+1;c.ch=y1-y0+1;c.width=c.cw*CELL;c.height=c.ch*CELL;const q=c.getContext("2d");
 const im=q.createImageData(c.width,c.height),px=new Uint32Array(im.data.buffer),row=c.width;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=o[y*w+x];if(k){const v=rgba(k),i=(y-y0)*CELL*row+(flip?x1-x:x-x0)*CELL;for(let j=0;j<CELL;j++)for(let n=0;n<CELL;n++)px[i+j*row+n]=v}}
 q.putImageData(im,0,0);
 c.x0=x0;c.y0=y0;c.fx=flip?x1+1-fx:fx-x0;c.fy=fy-y0;return c}
// Draw a baked figure with its feet at (x, y), s pixels to a cell.
const blit=(g,c,x,y,s)=>g.drawImage(c,x-c.fx*s,y-c.fy*s,c.cw*s,c.ch*s);
// Fit part of a figure, given in its own cells, into a square canvas.
function framed(cv,c,X0,Y0,X1,Y1){const n=cv.width,s=Math.max(1,Math.floor(n/Math.max(X1-X0,Y1-Y0)*2)/2),q=cv.getContext("2d");q.imageSmoothingEnabled=false;q.clearRect(0,0,n,cv.height);q.drawImage(c,Math.round(n/2-(X0+X1)/2*s+c.x0*s),Math.round(n/2-(Y0+Y1)/2*s+c.y0*s),c.cw*s,c.ch*s)}
// How far someone has walked, in tiles. Steps follow it, so feet never slide.
function gait(p){const d=p.gx==null?0:Math.hypot(p.x-p.gx,p.y-p.gy);if(d<.6)p.gait=(p.gait||0)+d;p.gx=p.x;p.gy=p.y;return p.gait||0}
function person(g,p,now){
 let[sx,sy]=iso(p.x,p.y);const H=hopNow(p,now),dir=H&&(H.sit||p.hop.down)?H.s.dir:p.dir,on=H?H.sit&&H.s:p.seat,going=!H&&(p.path.length||p.keyed),back=dir>1,flip=dir===1||dir===2,sit=on?kindOf(on):0,PQ=BAR?BAR.cell:FULL;if(H)[sx,sy]=iso(H.x,H.y);
 const long=LASTS[p.em?.k]||1700,lively=p.em&&now-p.em.t>=0&&now-p.em.t<long&&!H,t=lively?now-p.em.t:now+p.ph*310,name=lively?p.em.k:!calm&&p.act||"",f=name?calm?-2:(MOVES[name]||(()=>-2))(t):-1,e=f===-1?"":f===-2?name:name+":"+f,k=lively?t/long:0;
 const lift=on?seatLift(on)+(H?H.up:0):0,slow=gait(p);
 const hop=calm?0:name==="Cheer"&&e?Math.abs(Math.sin(k*9.4))*8:name==="Shoot"&&e&&t<520?Math.sin(t/520*Math.PI)*9:0;
 // Getting under way and coming to a stop pass through half a stride.
 const runs=name==="Jog"||p===me&&!!me.run&&!H,off=!sit&&name!=="Skate",dt=Math.min(80,now-(p.paceAt||now));p.paceAt=now;p.pace=H||!off?0:clamp((p.pace||0)+(going?dt/150:-dt/130),0,1);
 const pose=1+(slow*STEPS/(runs?1.85:1.15)|0)%STEPS,step=calm?0:H?H.step:off&&p.pace>.05?pose+(p.pace<.7?20:0)+(runs?40:0):0;
 if(sit!==2){g.fillStyle="#0006";g.beginPath();g.ellipse(sx,sy,14-hop*.4,7-hop*.2,0,0,7);g.fill()}
 if(p===me){g.strokeStyle="#defa10";g.lineWidth=2;g.beginPath();g.ellipse(sx,sy,17,8.5,0,0,7);g.stroke()}
 const c=p.pic=sprite(p,back,flip,sit,step,e,!lively&&!step&&(now+p.ph*900)%4200<170,p===me?null:p.pic);
 p.fig=[c.cw*PQ,c.fy*PQ];blit(g,c,sx,sy-lift-hop,PQ);if(BAR)inFront(g,p,H||p,sx-c.fx*PQ,sy-lift-hop-c.fy*PQ,c.cw*PQ,c.ch*PQ+lift+hop+8,on&&on.h)}
// The room has no ceiling, so its light comes from a candle on each table.
const SHINE=new Map();
function shine(){let c=SHINE.get(mood);if(!c){c=document.createElement("canvas");c.width=c.height=104;const q=c.getContext("2d");q.scale(2,2);glow(q,26,26,26,MOODS[mood],.5);SHINE.set(mood,c)}return c}
function candle(g,t,now){if(t.kind==='rail'||t.kind==='ledge')return;const tall=t.d>t.w,L=Math.max(t.w,t.d),n=Math.max(1,Math.round(L/2.3));for(let i=0;i<n;i++){const a=(i+(L<1.2?.68:.67))/n*L,b=Math.min(t.w,t.d)*(L<1.2?.62:.3);flame(g,t,now,tall?t.x+b:t.x+a,tall?t.y+a:t.y+b)}}
function flame(g,t,now,X,Y){const[x,y]=iso(X,Y,27),f=calm?0:Math.sin(now/170+t.x*9)*.5;g.globalCompositeOperation="lighter";g.drawImage(shine(),x-26,y-33,52,52);g.globalCompositeOperation="source-over";rr(g,x-3.5,y-9,7,9,1.5,"#f6dfb3aa");rr(g,x-2,y-5,4,5,1,"#fff3d6");g.fillStyle="#ffb64a";g.beginPath();g.ellipse(x,y-8+f*.4,1.6,3+f*.5,0,0,7);g.fill()}
/* ---------- Blitz, the house dog ---------- */
const DK={b:"#c98a4b",d:"#7a4a26",w:"#f6ead6",e:"#241c2c",n:"#241c2c",r:"#defa10"};
// Each pet is a mascot animal. The keys are what fans' saved looks hold, so they
// stay as they were. b coat, d darker, s markings, w light parts, i inside, m mask
// or mane, k horn or hoof, o beak and feet, h head, e eye, n nose, t teeth.
const COAT={ginger:{is:"cat",b:"#e8872e",s:"#33272a",w:"#fff1dc",e:"#c8d64a"},duckling:{is:"cardinal",b:"#cf2a32",d:"#94202c",o:"#f0a030",w:"#e8636a"},snowbun:{is:"ram",b:"#f3efe4",s:"#d3cbba",m:"#c9ad8c",k:"#a98a58"},black:{is:"bear",b:"#3b3440",d:"#241f28",w:"#b98d5e",i:"#6a5868"},
 brown:{is:"bulldog",b:"#f4eee2",s:"#b9773f",w:"#ffffff"},turtle:{is:"turtle",b:"#8fb35c",s:"#6d7a3a",k:"#454f26",d:"#d8b95a",w:"#ecdfa8"},midnight:{is:"cat",b:"#332f3e",s:"#241f2c",w:"#4a4458",e:"#f0c93a"},piglet:{is:"boar",b:"#8a4a34",d:"#4d2a22",i:"#c98a78",k:"#33262a",n:"#4a2620"},
 mallard:{is:"duck",b:"#a49a88",d:"#6f6656",h:"#1f7a4c",w:"#f4f6ee",o:"#f0b030"},gray:{b:"#8590a3",d:"#4d5668",w:"#e6eaf0",e:"#e0b030"},fox:{is:"bear",b:"#8a5a36",d:"#4d3222",w:"#d9b184",i:"#c08a62"},goat:{is:"bull",b:"#c0683a",m:"#3a2a28",w:"#fbf1e2",k:"#efe4c8"},
 smoke:{is:"cat",b:"#b5936b",s:"#6d5238",w:"#f6ead6",e:"#7fae3a"},hazelbun:{is:"horse",b:"#9a5530",m:"#33262a",w:"#fbf3e6",k:"#3a2e2c"},spotted:{b:"#dfe4ec",s:"#34313f",d:"#24212c",w:"#c98a4b"},raccoon:{is:"low",b:"#8d8f98",m:"#2b2832",w:"#f4f2ec"},
 tortoise:{is:"low",b:"#8f5a34",m:"#4a3a34",s:"#6b4226",w:"#d9ad7c"},spotpig:{is:"bull",b:"#8a5c3c",m:"#4a3026",w:"#c98a5a",k:"#e6dabc"},penguin:{is:"eagle",b:"#5a3f2e",d:"#3d2a20",h:"#fbfaf5",w:"#fbfaf5",o:"#f3b62c"},husky:{b:"#5b6780",d:"#3c465c",w:"#f4f7fb",e:"#4aa3e0"},
 darkgoat:{is:"eagle",b:"#8a5a38",d:"#54351f",w:"#f0dcb8",o:"#e8b040"},siamese:{is:"cat",b:"#cf9a60",s:"#a8703c",w:"#fbeedb",e:"#4a9a8a"},arctic:{is:"elephant",b:"#98a0ae",d:"#6a7280",i:"#d3a8a6"},gator:{is:"gator",b:"#5c8a48",s:"#3f6a34",w:"#dfe0a8",t:"#ffffff"},
 panda:{is:"low",b:"#5a3c2c",m:"#38261f",s:"#c99a62",w:"#c99a62"},icepenguin:{is:"owl",b:"#8f6a48",d:"#5f4430",w:"#f4e4c4",o:"#e8a83a",e:"#f5b428"},golden:{is:"cat",b:"#e3ae58",s:"#c48a3c",m:"#8a4a24",w:"#fbeccb",e:"#a86a1c"},whitegator:{is:"cat",b:"#f4f5f7",s:"#3a3a48",w:"#ffffff",e:"#3f9be0"}};
/* Animals are built like the fans: round parts lit from the upper left, in the
   same small cells and with the same soft edge. All of them face right and stand
   on y = 0. Picture 0 stands, 1 to 8 walk, 9 moves the tail, 10 blinks. */
const DOGS={gray:{ear:"prick",tail:"brush"},husky:{ear:"prick",tail:"curl"}};
const STRIDE={bulldog:16,cat:20,bear:17,low:16,boar:16,ram:18,bull:17,horse:22,elephant:14,eagle:10,cardinal:10,owl:10,duck:10,turtle:9,gator:15};
let pup=null;
const dog={name:"Blitz",dog:1,x:7.2,y:4.3,dir:0,path:[],seat:null,ph:3};
function dogPic(f,flip,coat,kit=HOUSE){
 const key="dog"+f+flip+(coat||"")+kit;let out=SP.get(key);if(out)return out;const began=performance.now();
 const K={j:kit,e:"#241c2c",n:"#241c2c",...(COAT[coat]||DK)},kind=K.is||"dog",ph=f>0&&f<9?(f-1)/8:null,go=ph!==null,wag=f===9?1:0,blink=f===10;
 const a=new Array(FW*FH).fill(null),C=FW/2,cl=(v,x,y)=>Math.max(x,Math.min(y,v)),wave=(k=1,o=0)=>go?Math.sin((ph*k+o)*Math.PI*2):0,far=k=>sh(k,-.24);
 let bx=0,by=0,tilt=0;
 const P=(x,y,k)=>{x=Math.round(C+x+bx-y*tilt);y=Math.round(FY-1+y+by);if(k&&x>=0&&y>=0&&x<FW&&y<FH)a[y*FW+x]=k},box=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,typeof k==="function"?k(i,j):k)};
 // A rounded form through the points [x, y, radius]. k may ask where it is: along, across, down.
 const tube=(pts,k,o=0)=>{let x0=99,x1=-99,y0=99,y1=-99;for(const[x,y,r]of pts){x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);y0=Math.min(y0,y-r);y1=Math.max(y1,y+r)}
  for(let y=Math.floor(y0);y<=y1;y++)for(let x=Math.floor(x0);x<=x1;x++){let best=0,T=0,nx=0,ny=0;for(let i=0;i<Math.max(1,pts.length-1);i++){const p=pts[i],q=pts[i+1]||p,dx=q[0]-p[0],dy=q[1]-p[1],L=dx*dx+dy*dy,t=L?cl(((x-p[0])*dx+(y-p[1])*dy)/L,0,1):0,r=p[2]+(q[2]-p[2])*t,u=(x-p[0]-dx*t)/r,v=(y-p[1]-dy*t)/r,m=1-Math.hypot(u,v);if(m>best){best=m;T=(i+t)/Math.max(1,pts.length-1);nx=u;ny=v}}
   if(best>0){const q=typeof k==="function"?k(x,y,T,nx,ny):k;if(q)P(x,y,tone4(q,-ny*.74-nx*.36+o))}}};
 const ball=(x,y,rx,ry,k,o=0)=>{for(let j=Math.floor(y-ry);j<=y+ry;j++)for(let i=Math.floor(x-rx);i<=x+rx;i++){const u=(i-x)/rx,v=(j-y)/ry;if(u*u+v*v<1){const q=typeof k==="function"?k(i,j,u,v):k;if(q)P(i,j,tone4(q,-v*.74-u*.36+o))}}};
 const tri=(x,y,w,h,lean,k,inn)=>{for(let j=0;j<h;j++){const c=x+lean*(j/h),s=w*(1-j/h)/2;for(let i=Math.round(c-s);i<=Math.round(c+s);i++)P(i,y-j,inn&&Math.abs(i-c)<s-1&&j<h-2?inn:k)}};
 const eye=(x,y,plain)=>{if(blink)return box(x,y+1,2,1,"#241c2c");box(x,y,2,3,"#241c2c");if(K.e!=="#241c2c"&&!plain){P(x,y+1,K.e);P(x,y+2,K.e)}if(!plain)P(x,y,"#fbf7ee")};
 // A leg from the hip to the ground: it swings forward through the air and
 // pushes back along the floor, and the joint folds as the foot comes up.
 const leg=(hx,hy,o,r0,r1,k,{hind=false,A=5,lift=3.5,toe=1.4,back=false}={})=>{let fx=0,fy=0;if(go){const u=((ph+o)%1+1)%1;if(u<.55)fx=A*(1-2*u/.55);else{const v=(u-.55)/.45;fx=-A+2*A*v;fy=-lift*Math.sin(v*Math.PI)}}
  const X=hx+fx+(hind?-.6:.2),Y=-r1+fy-by,l=(-r1-by-hy)*.53,dx=X-hx,dy=Y-hy,d=Math.hypot(dx,dy)||1,h=Math.sqrt(Math.max(.4,l*l-d*d/4))*(hind?-.8:.45),kx=(hx+X)/2+dy/d*h,ky=(hy+Y)/2-dx/d*h,q=typeof k==="function"?(x,y)=>back?far(k(x,y-by)):k(x,y-by):back?far(k):k;
  // The near leg throws a thin shade on the one behind it, so two legs read as two.
  if(!back){const edge=(x,y)=>{const c=a[Math.round(FY-1+y+by)*FW+Math.round(C+x+bx)];return y>-9&&c&&!c.startsWith("#241")?sh(c,-.5):null};for(const[p,q]of[[[hx,hy,r0+1],[kx,ky,(r0+r1)/2+1.1]],[[kx,ky,(r0+r1)/2+1.1],[X,Y,r1+1]]])tube([p,q],(x,y,T,nx)=>nx>0?edge(x,y):null,.2)}
  tube([[hx,hy,r0],[kx,ky,(r0+r1)/2+.1],[X,Y,r1]],q);tube([[X,Y,r1],[X+toe,Y+.1,r1]],q)};
 const nod=go?Math.round(wave(2)*.6):0,bird=["eagle","cardinal","owl","duck"].includes(kind);if(go&&!bird&&kind!=="turtle")by=-Math.abs(wave(1,.1))*1.1;
 // The jersey: team color with a stripe at each end. Everything outside it is coat.
 const J=K.j,jer=(k,x0,x1)=>(x,y,T,nx,ny)=>x<x0||x>x1?typeof k==="function"?k(x,y,T,nx,ny):k:x<x0+1.7||x>x1-1.7?J[1]:J[0],
  sleeve=(k,top)=>(x,y)=>y<top-1?J[0]:y<top+.4?J[1]:typeof k==="function"?k(x,y):k,
  legs=(F,H,k,o={},top)=>{const s=top==null?k:sleeve(k,top);return{far(){leg(H[0]+(go?2.6:4.6),H[1]-.4,0,H[2]*.9,H[3],k,{...o,hind:true,back:true});leg(F[0]+(go?2.6:4.4),F[1]-.4,.5,F[2]*.9,F[3],s,{...o,back:true})},near(){leg(H[0],H[1],.5,H[2],H[3],k,{...o,hind:true});leg(F[0],F[1],0,F[2],F[3],s,o)}}},
  nose=(x,y,w=2,h=2)=>{box(x,y,w,h,K.n);P(x,y,"#6c6275")},line=(x,y,n,k="#241c2c")=>{for(let i=0;i<n;i++)P(x+i,y,k)};
 if(kind==="dog"){
  const D=DOGS[coat]||{ear:"flop",tail:"up"},husky=coat==="husky",wolf=coat==="gray",hound=coat==="spotted",b=K.b,
   spot=(x,y)=>hound&&[[-10,-17,2.6],[-6,-11,1.7],[-12,-11,1.6],[10,-13,1.5]].some(([u,v,r])=>Math.hypot(x-u,y-v)<r),
   coatAt=(x,y,T,nx,ny)=>spot(x,y)?K.s:(husky||wolf)&&ny>.2?K.w:ny>.62?K.w:b,L=legs([8,-11,3,1.6],[-9.5,-11.5,3.9,1.6],(x,y)=>spot(x,y)?K.s:husky?y>-9?K.w:b:wolf?y>-6?K.w:b:hound?y>-6?K.w:b:y>-3.2?K.w:b,{toe:1.5},-8);
  if(D.tail==="curl")tube([[-12,-16.5,2.2],[-16.5,-20,2.6],[-15.5,-25-wag,2.7],[-10.5,-25-wag,2.1]],(x,y,T,nx,ny)=>T>.45&&(ny>0||T>.85)?K.w:b);
  else if(D.tail==="brush")tube([[-12,-15,1.9],[-16.5,-13.5-wag*2,3],[-20,-10-wag*4,2.8],[-22,-6-wag*6,1.2]],(x,y,T,nx,ny)=>T>.75?K.d:nx>.2?K.w:b);
  else tube([[-12,-16.5,1.9],[-16,-19-wag,1.6],[-18.5-wag*2,-23.5,1.4],[-18.5-wag*3,-27,.95]],(x,y,T)=>T>.82?K.w:b);
  L.far();tube([[-9.6,-14.6,5],[-2,-14.2,4.7],[7,-14.6,5.6]],jer(coatAt,-5,14));L.near();
  by+=nod*.5;tube([[9,-18,4],[12,-22,3.9]],(x,y,T,nx)=>y>-18.6?J[1]:nx>.25?K.w:hound?K.s:b);
  if(D.ear==="prick"){tri(17,-27.5,4.4,6,.6,far(b))}else tube([[16.5,-28,1.3],[18.3,-25.5,1.5]],far(K.d));
  ball(13.6,-24.6,6,5.4,(x,y,u,v)=>husky?v>-.05&&u>-.45||Math.abs(x-16)<1.2&&v>-.5?K.w:b:wolf&&v>.15&&u>-.6?K.w:hound&&u<.45&&v<.35?K.s:b);
  if(husky||hound)box(14,-28,2,1,K.w);
  tube([[17,-22.6,3],[22,-21.8,2]],(x,y,T,nx,ny)=>hound?K.w:ny>(husky?-2:.05)?K.w:b);nose(22,-24);line(18,-20.4,4,sh(K.w,-.5));eye(13,-26);eye(17,-26);
  if(D.ear==="prick")tri(10.4,-27.8,5.4,7,-.8,b,"#e2b7a6");else tube([[10.2,-28,1.6],[8.6,-25,2.4],[8.2,hound?-19:-21.2,2.1]],hound?K.s:K.d);
 }else if(kind==="bulldog"){
  const b=K.b,patch=(x,y)=>Math.hypot(x+10,y+13)<4.2,L=legs([7.5,-8,3.6,2.1],[-8.5,-8.4,3.8,2],(x,y)=>patch(x,y)?K.s:b,{toe:1.4,A:4,lift:2.6},-5.4);
  tube([[-13,-14,1.6],[-15.4,-15-wag,1.1]],K.s);L.far();tube([[-9,-11.6,5.2],[0,-11.6,5.4],[7.4,-12.2,6.8]],jer((x,y)=>patch(x,y)?K.s:b,-4.6,15));L.near();
  by+=nod*.4;tri(18.4,-24.6,4,3,1.6,far(K.s));ball(13.4,-20.4,7.8,6.6,(x,y,u,v)=>u<-.12||u>.62&&v<0?K.s:b);tri(8,-25,5,3.6,-2,K.s);
  ball(12,-15.6,3.5,3.4,K.w);ball(18.4,-15.6,3.3,3.4,K.w);line(10,-12.8,10,sh(b,-.55));box(12,-14,1,1,"#fffdf4");P(12,-15,"#fffdf4");P(18,-14,"#fffdf4");P(18,-15,"#fffdf4");
  box(14,-19.6,3,2,K.n);P(14,-19.6,"#6c6275");P(15,-17.6,sh(b,-.5));P(15,-16.6,sh(b,-.5));eye(11,-22.6);eye(18,-22.6);line(10,-24,3,sh(K.s,-.4));line(18,-24,3,sh(b,-.4));
 }else if(kind==="cat"){
  const b=K.b,tiger=coat==="ginger"||coat==="whitegator",lion=coat==="golden",wild=coat==="smoke",str=(x,y)=>tiger&&((Math.round(x+Math.abs(y+13)*.5)%5)+5)%5<2,
   dot=(x,y)=>wild&&((Math.round(x)*3+Math.round(y)*5)%11+11)%11<2,at=(x,y,T,nx,ny)=>ny>.6&&K.w!==b?K.w:str(x,y)||dot(x,y)?K.s:b,L=legs([8,-10.5,3.2,1.9],[-9,-11,4,1.9],(x,y)=>tiger&&y<-3&&Math.round(y)%4===0?K.s:y>-2.8&&!lion?K.w:b,{toe:1.5},-7.6);
  if(wild)tube([[-12,-16,2],[-15.6,-18.4-wag*2,2]],(x,y,T)=>T>.6?K.s:b);
  else{tube([[-11.6,-15,1.7],[-16.6,-13.4,1.6],[-20-wag,-17,1.6],[-20-wag*2,-22.5,1.5],[-17.6-wag*3,-25,1.4]],(x,y,T)=>tiger&&(T*11|0)%2?K.s:T>.9&&tiger?K.s:b);if(lion)ball(-17-wag*3,-26,2.8,2.8,K.m)}
  L.far();tube([[-9,-13.8,4.9],[-1,-13.8,4.7],[7,-14.2,5.5]],jer(at,-4.8,14));L.near();by+=nod*.4;
  if(lion){for(let i=0;i<14;i++){const q=i/14*Math.PI*2;ball(12.4+Math.cos(q)*7.6,-21.4+Math.sin(q)*7.2,3.1,3.1,i%2?K.m:sh(K.m,.1))}ball(12.4,-21.4,8,7.8,K.m)}
  else{tube([[9,-17,4.2],[11,-20,4]],(x,y)=>y>-17?J[1]:b)}
  if(wild){tri(17.6,-26,4.6,6.4,1,far(b));tube([[7,-19,2.2],[7.6,-15.6,1.6]],K.w);tube([[19,-19,1.8],[19,-16,1.3]],far(K.w))}else ball(18,-27,2.3,2.4,far(b));
  ball(13,-22,6.8,5.9,(x,y,u,v)=>tiger&&(v<-.35&&Math.round(x)%3===0||Math.abs(u)>.6&&Math.round(y)%3===0)?K.s:!lion&&coat!=="midnight"&&(v>.3||v<-.1&&v>-.55&&(Math.abs(u+.25)<.17||Math.abs(u-.6)<.17))&&tiger?K.w:v>.35?K.w:b);
  if(wild)tri(8.8,-26,5,7,-1.2,b,"#d9a59a"),P(7.4,-33,K.s),P(18.4,-32.4,K.s);else ball(8.4,-27,2.6,2.6,(x,y,u,v)=>Math.hypot(u,v)<.5?coat==="midnight"?"#6a5868":"#d9a59a":b);
  ball(13.4,-18.4,2.5,2.1,K.w);ball(17,-18.4,2.4,2.1,K.w);box(14,-21,3,1,K.n==="#241c2c"&&coat!=="midnight"?"#b8606a":K.n);P(15,-20,K.n);line(13,-16.8,5,sh(K.w,-.5));eye(10.6,-24);eye(16.8,-24);
 }else if(kind==="bear"){
  const b=K.b,L=legs([8,-9,4,2.6],[-8.5,-9.4,4.6,2.6],(x,y)=>y>-1.4?K.d:b,{toe:1.4,A:4.4,lift:2.8},-6);ball(-14.4,-16,2,2,b);L.far();
  tube([[-8.4,-14,6.8],[0,-14.4,6.4],[6.6,-15.2,7]],jer(b,-4.6,15));L.near();by+=nod*.4;tube([[9,-19,5],[12,-22,4.6]],(x,y)=>y>-18.4?J[1]:b);
  ball(19,-29,2.3,2.4,far(b));ball(14,-23.4,7.2,6.3,b);ball(8.8,-29,2.7,2.7,(x,y,u,v)=>Math.hypot(u,v)<.5?K.i:b);ball(17.4,-20.6,4,3.2,K.w);nose(18,-23,3,2);P(19,-20.6,K.n);line(17,-19.4,4,sh(K.w,-.5));eye(12,-25.4);eye(17.4,-26);
 }else if(kind==="low"){
  // Badger, wolverine and beaver: long, low and strong.
  const b=K.b,bad=coat==="raccoon",beav=coat==="tortoise",L=legs([7.4,-7.4,3.2,1.9],[-8.4,-7.6,4,1.9],beav?b:K.m,{toe:1.7,A:4,lift:2.4},-5);
  if(beav){for(let y=-8;y<=-1;y++)for(let x=-27;x<=-11;x++){const u=(x+19.4)/7.6,v=(y+4.6-(x+19)*-.12)/3.3;if(u*u+v*v<1)P(x,y-wag*2,tone4((x+y)%3===0||(x-y+90)%3===0?sh(K.m,-.3):K.m,-v*.7))}}
  else tube([[-12,-12,2.2],[-16.6,-12.6-wag,3],[-21,-14-wag*2,bad?2:3.2],[-24-wag,-16-wag*3,1]],bad?(x,y,T)=>T>.75?K.w:b:K.m);
  L.far();tube([[-8.4,-11.4,beav?6.4:5.6],[0,-11.8,5.4],[6.6,-12,5.8]],jer((x,y,T,nx,ny)=>!bad&&!beav&&ny>-.35&&ny<.25?K.s:ny>.6?K.m:b,-4.4,14));L.near();by+=nod*.4;
  tube([[8,-14.6,4.4],[11,-17.4,4.2]],(x,y)=>y>-14.8?J[1]:beav?b:K.m);ball(17.4,-24,1.9,1.9,far(beav?b:K.m));
  ball(13,-19,6.8,5.5,(x,y,u,v)=>{const m=Math.abs(u-.25);return bad?m<.16||v>.45||u<-.62?K.w:m<.62&&m>.2?K.m:K.w:beav?v>.45?K.w:b:v<-.25&&v>-.72&&m>.16?K.s:v>.5?K.m:K.m});
  ball(8,-23.6,2.2,2.2,beav?b:K.m);if(bad)P(7,-25,K.w),P(8,-25,K.w);
  tube([[16.6,-17.4,3],[20,-16.8,2]],beav?K.w:bad?K.w:sh(K.m,.12));nose(20,-19);line(16,-15,5,bad||beav?sh(K.w,-.5):"#120e14");
  if(beav){box(18,-15,2,3,"#fffbe8");P(19,-14,"#d8cfae")}else if(!bad){P(17,-14.8,"#fffdf4");P(20,-14.8,"#fffdf4")}
  [[12,-21],[16.4,-21]].forEach(([x,y])=>{if(!blink&&!beav)box(x-.4,y-.4,3,3,bad?"#33313d":K.s);eye(x,y)});
 }else if(kind==="boar"){
  const b=K.b,L=legs([7,-7.6,3.2,1.7],[-8,-7.8,3.8,1.7],(x,y)=>y>-2.4?K.k:b,{toe:.8,A:4,lift:2.6},-5.4);
  tube([[-14,-14,.8],[-17,-16-wag,.7],[-18-wag,-13,.7]],K.d);L.far();tube([[-8,-12.4,6],[0,-13,6.2],[6.4,-13.6,7]],jer(b,-4.4,14));
  for(let x=-14;x<=9;x++){const q=x<0?-18.6-(x+12)*.13:-20.4-x*.12,h=2+((x*7)%3+3)%3;box(x,q-h+1,1,h,x%2?K.d:sh(K.d,-.2))}L.near();by+=nod*.4;
  tri(18,-22,3.6,5,1.4,far(b));tube([[10,-17,6.2],[15.6,-14.6,4.6],[20.6,-12.6,3]],b);tri(11,-21.6,4.6,6,-2,K.d,K.i);for(let i=0;i<5;i++)box(11+i,-24+i*.7,1,2,K.d);
  ball(22,-12.4,1.9,3,K.i);P(22,-13.4,K.n);P(22,-11.4,K.n);line(14,-9.8,7,sh(b,-.55));tube([[18,-10.4,1.1],[20.4,-12.4,1],[20.6,-15.4,.7]],"#fff8e0");tube([[14.4,-10.6,.9],[15.6,-13.4,.7]],"#fff8e0");eye(14,-18.4);line(13,-19.8,4,K.d);
 }else if(kind==="ram"){
  const b=K.b,wool=(x,y,T,nx,ny)=>((Math.round(x+(Math.round(y/3)%2)*2)%4)+4)%4===0&&Math.round(y)%3===0?K.s:b,L=legs([7,-10.5,3,1.6],[-8.4,-11,3.4,1.6],(x,y)=>y>-2.4?K.k:y>-7.6?K.m:b,{toe:.8,A:4.6},-8);
  ball(-14,-16,2.4,2.2,b);L.far();tube([[-8.4,-15,6.2],[0,-15.2,6],[6.6,-15.6,6.2]],jer(wool,-4.6,14));for(let x=-13;x<-5;x+=3)ball(x,-20.6,2,1.7,b);L.near();by+=nod*.5;
  tube([[9,-19,5],[11.6,-23,4.6]],(x,y)=>y>-18.8?J[1]:b);tube([[13,-26,4.6],[17.6,-23,3.4],[20,-21.6,2.5]],K.m);ball(12,-29.6,4,2.2,b);nose(21,-23,1,2);line(17,-20,4,sh(K.m,-.5));eye(15.4,-27);
  // The horn: a thick curl beside the face, ridged like the real thing.
  const curl=[[13.4,-30.4,2],[8,-32.4,2.3],[2.4,-29.6,2.2],[.8,-24,2.1],[4,-19,2],[9,-18.6,1.6],[11.6,-21.6,.9]];ball(7,-25.4,4.2,4.8,b);tube(curl.map(([x,y,r])=>[x,y,r+.9]),sh(K.k,-.62));tube(curl,(x,y,T)=>(T*24|0)%4===0?sh(K.k,-.22):sh(K.k,.14));
 }else if(kind==="bull"){
  // Buffalo and longhorn.
  const b=K.b,buf=coat==="spotpig",patch=(x,y)=>!buf&&(Math.hypot(x+11,y+17)<4||Math.hypot(x+7,y+10)<2.4),L=legs([7.6,-9.5,3.6,1.9],[-9,-10,3.8,1.8],(x,y)=>y>-2.4?K.k:buf&&x>0?K.m:patch(x,y)?K.w:b,{toe:.9,A:4.4},-7);
  tube([[-14,-18,1.1],[-16.6-wag*2,-13,.9],[-16.6-wag*3,-8,1.5]],(x,y,T)=>T>.7?K.m:b);L.far();
  tube(buf?[[-9,-14,5.6],[-1,-16,6.8],[6,-18.4,8.6]]:[[-9,-15,5.8],[0,-15,5.6],[7,-15.4,6]],jer((x,y)=>patch(x,y)?K.w:buf&&x>3?K.m:b,-4.6,buf?10:14));L.near();by+=nod*.4;
  if(buf){ball(12.6,-19,7.2,7.4,(x,y)=>((x*3+y*5)%7+7)%7===0?sh(K.m,.16):K.m);tube([[14.6,-13,3.4],[15.4,-8,1.6]],K.m);tube([[15.6,-17.4,4],[18.6,-14.6,3]],sh(K.m,.2));tube([[7.6,-23.4,1.7],[4.6,-25.6,1.5],[4.8,-29,.8]],K.k);tube([[18.6,-23.6,1.5],[21.6,-25.8,1.3],[21.4,-29,.7]],far(K.k));ball(13,-25,5,2.6,K.m);eye(12,-20.4);eye(17.4,-20.6);nose(18,-16.4,3,2);line(16,-12.6,4,"#120e14")}
  else{tube([[9,-18,4.6],[11.6,-21,4.2]],(x,y)=>y>-18.6?J[1]:b);tube([[10,-27,2],[2,-27.4,1.8],[-5,-29.6,1.5],[-8.4,-34,.8]],(x,y,T)=>T>.8?K.m:K.k);tube([[17,-27,1.9],[23,-27.6,1.6],[27,-30,1.3],[28.4,-33.6,.7]],(x,y,T)=>T>.8?K.m:K.k);tube([[9,-24,1.7],[5,-22.8,1.4]],b);tube([[18.6,-24,1.5],[21.6,-23,1.2]],far(b));tube([[13.6,-24.6,4.8],[15,-19.8,3.8],[15.6,-17.6,3.4]],(x,y,T)=>Math.abs(x-14.6)<1.5&&y<-19||y>-18.6?K.w:b);P(14,-18.4,"#8a5a56");P(17,-18.4,"#8a5a56");line(14,-15.6,4,sh(K.w,-.5));eye(11,-24);eye(16.6,-24)}
 }else if(kind==="horse"){
  const b=K.b,L=legs([7.4,-13,3,1.6],[-9,-13.4,4,1.6],(x,y)=>y>-2.4?K.k:y>-6?K.w:b,{toe:.9,A:5.4,lift:4},-10.4);
  tube([[-13,-20,2],[-17-wag,-19,2.6],[-19-wag*2,-13,2.6],[-18-wag*3,-7,1]],K.m);L.far();tube([[-9,-17,5.4],[0,-16.8,5],[7,-17.4,5.6]],jer(b,-4.6,14));L.near();by+=nod*.6;
  tube([[8.4,-20.6,4.6],[11.4,-26,3.7],[13.4,-30,3.2]],(x,y)=>y>-20.6?J[1]:b);tri(15.4,-33,2.6,4,.4,far(b));tube([[13.4,-30.6,3.6],[18.4,-26.6,2.7],[21.4,-24.4,2.3]],(x,y,T,nx,ny)=>Math.abs(x-y-46.4)<1.3||T>.84&&ny<.2?K.w:b);tri(12.6,-33,3,4.6,-.4,b);
  tube([[12.6,-34,1.7],[8.6,-30,2.3],[6.4,-25,2.3],[4.4,-20.6,1.4]],K.m);tube([[14,-34,1.5],[16.6,-31.6,1]],K.m);P(22,-25,K.n);P(22,-24,K.n);line(19,-22.4,3,sh(b,-.5));eye(16,-31);
 }else if(kind==="elephant"){
  const b=K.b,L=legs([7,-9.6,3.7,2.7],[-8.6,-9.8,4.2,2.7],b,{toe:.4,A:3.6,lift:2.2},-6.6);tube([[-14.6,-17,.9],[-16.6-wag,-11,.8],[-16.8-wag*2,-9,1.2]],K.d);L.far();
  tube([[-8,-15.4,7.2],[0,-16,7.2],[6.4,-16,7]],jer(b,-4.4,14));L.near();by+=nod*.4;
  const s=wave(1)*1.4+wag*2;ball(14.4,-23.6,6.8,6.6,b);tube([[18.4,-21.6,3.6],[21.6,-15.6,2.6],[22+s*.5,-9.6,2],[24.4+s,-6,1.7],[27+s,-7,1.4]],(x,y,T)=>(T*16|0)%3===0?sh(b,-.13):b);
  tube([[16.6,-17.6,1.3],[19,-14.6,1.1],[21.4,-14.4,.7]],"#fff8e0");tube([[7.6,-28,3.4],[4.6,-23,4.8],[6.6,-17.6,2.8]],(x,y,T,nx,ny)=>Math.hypot(nx,ny)<.62&&T>.1&&T<.9?K.i:b);eye(16,-25.6);
 }else if(bird){
  // Birds stand tall like a mascot, chest out, with the jersey on.
  tilt=go?wave(1)*.05:0;const b=K.b,owl=kind==="owl",card=kind==="cardinal",duck=kind==="duck",hawk=coat==="darkgoat",
   foot=(x,o,k)=>{const u=go?Math.max(0,wave(1,o)):0,z=u*2.4,q=go?wave(1,o+.25)*1.6:0;tube([[x,-5,1.3],[x+q*.6,-1.8-z,1]],k);box(x+q-1,-1-z,duck?5:4,1,k);box(x+q+(duck?0:2),-z,duck?4:2,1,k);if(!duck)P(x+q-2,-z,k)};
  foot(3.4,.5,far(K.o));tube([[-5,-9,2.8],[-10,-5-wag*2,2.4],[-13,-3-wag*3,1.5]],(x,y,T)=>hawk?T>.85?K.w:"#b5532c":coat==="penguin"?K.w:T>.7?K.d:b);foot(-1.6,0,K.o);
  tube([[7.6,-17,1.6],[9.6+wag*2,-12,1.6],[8.6+wag*3,-8,.9]],far(b));
  tube([[.2,-9,6.4],[1,-15.4,6.2],[1.6,-19,4]],(x,y,T,nx,ny)=>y>-6.6?hawk||owl?K.w:b:y>-8.4?J[1]:y>-20?J[0]:J[1]);
  tube([[-3.4,-17.4,2.8],[-6-wag*2,-12.4,3.2],[-6.6-wag*3,-7,1.8]],(x,y,T,nx,ny)=>((Math.round(y)%3)+3)%3===0&&T>.35?K.d:b);by+=nod*.5;
  if(owl){ball(2.6,-25.6,7.2,6.2,(x,y,u,v)=>Math.abs(u)<.12&&v<.1?b:Math.hypot(u+.38,v-.06)<.46||Math.hypot(u-.42,v-.06)<.46?K.w:b);tri(-2.8,-30,4,4.6,-1.6,b);tri(8,-30,4,4.6,1.6,b);[[-1.6,-27],[4.6,-27]].forEach(([x,y])=>{if(blink)return box(x,y+1,3,1,K.d);box(x-.6,y-.6,4,4,K.e);box(x+.4,y+.4,2,2,"#241c2c");P(x+.4,y+.4,"#fff")});tube([[3,-23.6,1.3],[3.2,-21.4,.8]],K.o)}
  else{const h=K.h||b;if(card){tube([[3,-28,4],[.6,-31.6,2.4],[-2.4,-34,.9]],h)}tube([[2,-21,4.4],[3,-25.4,5.2]],h);ball(3.4,-25.8,5.8,5,hawk?(x,y,u,v)=>v>.25&&u>-.5?K.w:v<-.35?K.d:h:h);
   if(coat==="penguin")for(let x=-3;x<8;x+=2)P(x,-20.4,K.h);if(card){ball(8,-24,2.6,3,"#2a1c22")}
   if(duck){tube([[8,-24.6,2],[12.4,-24,1.5]],K.o);line(9,-23.6,5,sh(K.o,-.35));line(-1,-21,8,"#f4f6ee")}
   else if(card)tube([[8.6,-25,2],[11.4,-24,1]],K.o);
   else{tube(hawk?[[8,-25.4,1.8],[10.4,-24.8,1.4],[11,-23,.8]]:[[8,-26,2.1],[11.6,-25,1.7],[12.4,-22.8,.9]],K.o);line(8,-23.8,3,sh(K.o,-.4));P(9,-26.4,sh(K.o,-.5))}
   eye(4.6,-28);if(!duck&&!card&&!blink)line(3.6,-29.2,5,hawk?K.d:"#8d8a86")}
 }else if(kind==="turtle"){
  const b=K.b,L=legs([6.5,-4.4,2.4,1.6],[-7.5,-4.4,2.4,1.6],(x,y)=>((x*3+y*5)%7+7)%7===0?K.k:b,{toe:1.3,A:2.6,lift:1.4});by=go?-Math.abs(wave(1))*.5:0;
  tube([[-10,-4.2,1.5],[-13.6,-3-wag,.8]],b);L.far();tube([[7,-7,2.8],[11.5,-12+nod*.5,2.8]],(x,y,T,nx,ny)=>((x*3+y*5)%7+7)%7===0?K.k:nx>.3?K.w:b);ball(0,-5.6,11.4,2.9,K.w);
  for(let y=-17;y<=-5;y++)for(let x=-12;x<=11;x++){const u=(x+.4)/11.4,v=(y+5)/12;if(u*u+v*v<1){const rim=y>-7,row=Math.round((y+6)/3.6),q=(((x+(row%2?2.6:0))%5.2)+5.2)%5.2,seam=q<1||Math.abs(y+6-row*3.6+1.8)<.6;P(x,y,tone4(rim?((x%4)+4)%4===0?sh(K.d,-.25):K.d:seam?K.k:K.s,-v*.9-u*.4-.42))}}
  L.near();ball(14,-15+nod*.5,4.6,4,(x,y,u,v)=>v>.4?K.w:u<-.2&&((x+y)%3+3)%3===0?K.k:b);eye(12.6,-17.4+nod*.5);eye(16,-17.4+nod*.5);line(14,-12.8,4,sh(b,-.5));
  tube([[7.4,-9.6,1.5],[13.4,-10,1.5]],(x,y,T,nx,ny)=>ny>.2?J[1]:J[0]);tri(10.6,-9,5,-1,0,J[0]);for(let j=0;j<4;j++)box(9+j*.6,-9+j,5-j*1.3,1,j===3?J[1]:J[0]);
 }else{
  // gator
  const b=K.b,L=legs([5.6,-6,2.6,1.6],[-6.5,-6,3,1.6],b,{toe:1.8,A:3.6,lift:1.8}),sw=wave(1)*1.2+wag*1.5;
  tube([[-8,-7.6,4.2],[-15,-6,2.9],[-21,-4+sw*.3,1.7],[-25,-4.4+sw,.8]],(x,y,T,nx,ny)=>ny>.5?K.w:((x%5)+5)%5<1.6?K.s:b);
  L.far();tube([[-7.4,-8,4.7],[0,-8.4,5],[7,-9,4.5]],jer((x,y,T,nx,ny)=>ny>.42?K.w:((x%5)+5)%5<1.6&&ny<.1?K.s:b,-4.6,8));
  for(let x=-22;x<=-6;x+=4){const y=x<-9?-9+(-9-x)*.3:-12.6;P(x,y-.6,K.s);P(x+1,y-.6,K.s);P(x,y-1.6,K.s)}L.near();by+=nod*.3;
  tube([[9.6,-7.6,2.8],[16,-6.4,2],[22,-6,1.6]],K.w);tube([[9,-12,4.2],[14,-10.8,2.9],[20,-9.6,2.1],[23,-9.8,2.2]],b);line(12,-7.4,12,"#5e2f34");for(let x=12;x<=23;x+=2){P(x,-7.4,K.t);P(x,-6.6,K.t)}
  ball(10,-15.6,2.5,2.2,b,.1);ball(13.4,-15,1.9,1.9,far(b));eye(10,-17);P(23,-11.4,K.s);P(22,-11.4,sh(b,-.45));
 }
 out=bake(a,FW,FH,C,FY,flip);SP.set(key,out);spent+=performance.now()-began;return out}
// One stride covers the ground the feet cover, so paws do not slide.
function drawDog(g,now,dog){const[sx,sy]=iso(dog.x,dog.y),go=dog.path.length,Q=BAR?BAR.cell:FULL,kind=COAT[dog.coat]?.is,far=gait(dog)*Math.hypot(TW,TH)/((STRIDE[kind]||19)*Q),loved=!go&&dog.love&&now-dog.love<2600&&!calm,f=go&&!calm?1+(far*8|0)%8:loved?(now/110|0)%2*9:!calm&&(now+(dog.ph||0)*900)%4100<150?10:0,c=dogPic(f,dog.dir===1||dog.dir===2,dog.coat,teamCols(dog===pup?me.team:dog.team)||HOUSE);
 g.fillStyle="#0006";g.beginPath();g.ellipse(sx,sy,["eagle","cardinal","owl","duck"].includes(kind)?9:15,4.6,0,0,7);g.fill();blit(g,c,sx,sy,Q);if(BAR)inFront(g,dog,dog,sx-c.fx*Q,sy-c.fy*Q,c.cw*Q,c.ch*Q+8)}
/* ---------- little picture bubbles over heads ---------- */
const ICON={heart:[".rr.rr.","rrrrrrr","rrrrrrr",".rrrrr.","..rrr..","...r..."],bang:["..rr...","..rr...","..rr...","..rr...",".......","..rr..."],note:["..kkkk.","..k..k.","..k..k.",".kk.kk.",".kk.kk.","......."],drop:["...b...","..bbb..","..bbb..",".bbbbb.",".bbbbb.","..bbb.."],star:["...y...","..yyy..","yyyyyyy",".yyyyy.",".yy.yy.","y.....y"]};
const IK={r:"#e0394a",k:"#241c2c",b:"#3f8fe0",y:"#e6a21f"},EI={Cheer:"bang",Groan:"drop",Wave:"note","High five":"star","Raise a glass":"heart"};
function icon(g,x,y,k){rr(g,x-10,y-20,20,18,4,"#1a1218");rr(g,x-8.6,y-18.6,17.2,15.2,3,"#f8f8f0");poly(g,[[x-4,y-3.5],[x+4,y-3.5],[x,y+2]],"#f8f8f0");ICON[k].forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=="."){g.fillStyle=IK[c];g.fillRect(x-6.3+i*1.8,y-16.6+j*1.8,1.9,1.9)}}))}
/* string lights along the walls */
const BULB=["#ffd27a","#ff7a6b","#8fd0ff","#c9f06a"];
function bulbs(g,now){for(let side=0;side<2;side++){const n=side?RD:RW;for(let i=0;i<n*1.5;i++){const t=(i+.5)/1.5,sag=Math.abs(Math.sin(t*Math.PI/4))*4,[x,y]=side?iso(0,t,167-sag):iso(t,0,167-sag),on=calm||((now/600|0)+i)%4!==0;g.globalAlpha=on?1:.45;g.fillStyle=ROOM.bulbs?ROOM.bulbs[i%2]:BULB[i%4];g.fillRect(x-1.8,y,3.6,4.6);if(on){g.globalAlpha=.22;g.fillRect(x-4.5,y-2.5,9,9.6)}}}g.globalAlpha=1}
let shot=-9e9;
function flying(g,now){if(BAR)return;const k=(now-shot-250)/750;if(k<0||k>1.5)return;const a=iso(me.x,me.y,56),b=iso(.55,10.25,104);if(k<=1)ball(g,a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k-Math.sin(Math.PI*k)*46);else ball(g,b[0],b[1]+(k-1)*110)}
function jukeLive(g,b,now){const X=b.x+b.w;for(let i=0;i<6;i++){const h=3+(calm?6:Math.abs(Math.sin(now/170+i*1.3))*12),y=b.y+.26+i*.12;poly(g,[iso(X,y+.08,38+h),iso(X,y,38+h),iso(X,y,38),iso(X,y+.08,38)],BULB[i%4])}
 if(!calm)for(let i=0;i<2;i++){const k=((now/2600)+i*.5)%1,[x,y]=iso(.6,7.5,70+k*46);g.globalAlpha=1-k;const a=x+Math.sin(k*8+i)*7;g.fillStyle="#f3ff8a";g.fillRect(a,y,2,9);g.fillRect(a,y,6,2);g.fillRect(a-3,y+7,5,4);g.globalAlpha=1}}
/* ---------- names over heads ---------- */
// A name never covers another fan or another name: it sits over the head, or
// under the feet or to a side when that spot is taken. Your fan and your name
// always win; a name in your way fades until you have passed.
let placed=[];
const hits=(a,b)=>a.x<b.x+b.w+3&&a.x+a.w+3>b.x&&a.y<b.y+b.h+3&&a.y+a.h+3>b.y;
const bodyBox=p=>{const[x,y]=iso(p.x,p.y),up=p.seat?seatLift(p.seat):0,[w,h]=p.fig||[30,66];return {x:x-w/2,y:y-up-h,w,h}};
function nameTag(g,p,mine){
 const k=Math.max(1,.9/sc),b=bodyBox(p),f=S(11*k,600);
 g.font=f;const w=g.measureText(p.name).width+12*k,h=16*k,cx=b.x+b.w/2,at=(x,y)=>({x:Math.max(4,Math.min(W-w-4,x)),y,w,h}),over=at(cx-w/2,b.y-h-2);
 const t=p===me?over:[over,at(cx-w/2,b.y+b.h+12),at(b.x+b.w+6,b.y+4),at(b.x-w-6,b.y+4)].find(t=>!placed.some(q=>hits(t,q))&&!regulars.some(q=>q!==p&&hits(t,bodyBox(q))));
 p.tag=t||null;if(!t)return null;placed.push(t);if(mine&&mine.some(q=>q&&hits(t,q)))g.globalAlpha=.25;
 rr(g,t.x,t.y,w,h,4,"#070a0fd9");txt(g,p.name,t.x+w/2,t.y+12*k,f,p===me||p===fanUp?"#defa10":"#e7edf4","center");g.globalAlpha=1;return t}
/* ---------- the drawn bars ----------
   A room in BAKED is a set of pictures made by scripts/lounge-bars/bake.py: one
   for each mood, all lamps lit, and one ("near") that says how close to you every
   piece of furniture is, so a fan can walk behind a table. The live parts, the
   screens, the lettering and the people, are drawn on top. Positions are in tiles
   and heights in tile heights; one picture dot is 4/3 of a world unit. */
const PXD=4/3,TALL=29*PXD;
const BAKED={'':{file:'main',snow:true,size:[1040,720],at:[460,250],room:[11,9],cell:.889,door:[9.8,8.2],keep:1.02,pickup:[2.62,5.98],
 // id, where it is, seat height, way it faces, kind, where to stand first
 seats:[["t1:0",3.49,1.95,0.52,0,"booth",3.85,2.65],["t1:1",5.01,1.95,0.52,2,"booth",4.65,2.65],["t1:2",3.49,1.2,0.52,0,"booth",3.85,2.65],["t1:3",5.01,1.2,0.52,2,"booth",4.65,2.65],["t2:0",6.09,1.95,0.52,0,"booth",6.45,2.65],["t2:1",7.61,1.95,0.52,2,"booth",7.25,2.65],["t2:2",6.09,1.2,0.52,0,"booth",6.45,2.65],["t2:3",7.61,1.2,0.52,2,"booth",7.25,2.65],["t3:0",9.709,3.991,0.76,1,"high",10.07,3.63],["t3:1",8.691,5.009,0.76,0,"high",8.33,5.37],["t3:2",8.691,3.991,0.76,1,"high",8.33,3.63],["t4:0",4.209,7.091,0.76,1,"high",4.57,6.73],["t4:1",3.191,8.109,0.76,0,"high",2.83,8.47],["t4:2",3.191,7.091,0.76,1,"high",2.83,6.73],["bar:0",2.62,1.5,0.76,2,"stool",2.8,1.98],["bar:1",2.62,2.45,0.76,2,"stool",2.9,2.85],["bar:2",2.62,3.4,0.76,2,"stool",3.05,3.4],["bar:3",2.62,4.35,0.76,2,"stool",3.05,4.35],["bar:4",2.62,5.3,0.76,2,"stool",3.05,5.3],["couch:0",4.95,4.85,0.5,3,"couch",4.95,4.29],["couch:1",5.65,4.85,0.5,3,"couch",5.65,4.29],["couch:2",6.35,4.85,0.5,3,"couch",6.35,4.29]],
 block:[[0,0.7,2.2,6.3],[2.46,1.34,2.78,1.66],[2.46,2.29,2.78,2.61],[2.46,3.24,2.78,3.56],[2.46,4.19,2.78,4.51],[2.46,5.14,2.78,5.46],[3.03,0.7,5.43,2.4],[5.63,0.7,8.03,2.4],[4.2,4.45,7.1,5.4],[4.95,3.45,6.35,4.1],[8.85,4.15,9.55,4.85],[9.549,3.831,9.869,4.151],[8.531,4.849,8.851,5.169],[8.531,3.831,8.851,4.151],[3.35,7.25,4.05,7.95],[4.049,6.931,4.369,7.251],[3.031,7.949,3.351,8.269],[3.031,6.931,3.351,7.251],[6,6.5,8.7,8.2],[9.37,0,10.77,2.7],[8.05,0,8.85,0.7],[0,6.32,0.95,7],[0.23,8.5,0.67,8.94],[4.38,6.23,4.62,6.47],[9.08,6.63,9.32,6.87]],
 // narrow gaps a fan can turn sideways through
 lanes:[[2.78,1.75,2.99,2.87],[2.36,1.82,2.99,2.13],[4.3,4.2,7,4.37]],
 lamps:[[4.05,1.36,1],[6.65,1.36,1],[4.5,6.35,1.5],[9.2,6.75,1.5],[0.46,0.7,3.09],[0.46,6.78,3.09],[1.72,1.25,1.34],[1.72,5.45,1.34],[9.2,4.5,1.17],[3.7,7.6,1.17]],
 // lettering on the walls: side, start, top, width, height, words, color
 words:[[0,7.428,3.4,26,13.05,"B1G","#e8dcc0"],[0,7.833,4,24,10.4,"ILL","#fff"],[0,6.738,4,24,10.4,"IND","#fff"],[0,5.643,4,24,10.4,"IOWA","#ffcd00"],[0,4.548,4,24,10.4,"MD","#ffd84a"],[0,3.453,4,24,10.4,"MICH","#ffcb05"],[0,2.358,4,24,10.4,"MSU","#fff"],[0,1.263,4,24,10.4,"MINN","#ffcc33"],[0,0.167,4,24,10.4,"NEB","#fff"],[1,0.158,4,24,10.4,"NW","#fff"],[1,1.234,4,24,10.4,"OSU","#e6e8ea"],[1,2.31,4,24,10.4,"ORE","#ffe94a"],[1,3.386,4,24,10.4,"PSU","#fff"],[1,4.462,4,24,10.4,"PUR","#d9bd84"],[1,5.538,4,24,10.4,"RUT","#fff"],[1,6.614,4,24,10.4,"UCLA","#ffd84a"],[1,7.69,4,24,10.4,"USC","#ffcc33"],[1,8.766,4,24,10.4,"WASH","#e8d8a4"],[1,9.842,4,24,10.4,"WIS","#fff"]],
 big:{side:1,a:3.2,b:7.8,z:3.36,h:59.7,off:.115},tvs:[{side:0,a:1.2,b:2.9,z:2.94,h:21.5,off:.115},{side:0,a:4.1,b:5.8,z:2.94,h:21.5,off:.115}],
 stand:{hoops:[10.05,3.05],juke:[8.45,1.05],arcade:[1.17,6.67]},look:{hoops:3,juke:3,arcade:2},hoop:[10.07,.52,1.74],
 things:[['hoops',9.37,0,10.77,2.7,.95],['hoops',9.5,0,10.7,.3,2.5],['juke',8.05,0,8.85,.7,1.5],['arcade',.05,6.4,.95,6.95,1.62],['arcade',6,6.5,8.7,8.2,.85]],
 tables:[[8.85,4.15,.7,.7],[3.35,7.25,.7,.7]],
 // where a plate goes for a seat: its spot, and the glass beside it
 put:s=>s.kind==='stool'?[[1.98,s.y,1.09],[1.98,s.y+.3,1.09]]:s.kind==='couch'?[[Math.min(6.1,Math.max(5.2,s.x)),3.9,.36],[Math.min(6.2,Math.max(5.1,s.x+.28)),3.7,.36]]
  :s.kind==='booth'?(l=>[[s.x+l*.55,s.y,.76],[s.x+l*.5,s.y-.28,.76]])(s.dir?-1:1):(c=>[[c[0]+(s.x-c[0])*.42,c[1]+(s.y-c[1])*.42,1.07],[c[0]+(s.x-c[0])*.42+.16,c[1]+(s.y-c[1])*.42-.16,1.07]])(s.z==='t3'?[9.2,4.5]:[3.7,7.6]),
 serve:s=>s.kind==='couch'?[s.x<5.6?4.75:6.6,3.95]:s.kind==='high'?[s.ax,s.ay]:[s.ax,s.ay]}};
// The conference bars: the same room and furniture, with their own walls, view and
// flags, and one thing in the corner where the main bar has its plant.
const SCHOOL_BARS={
 'BIG TEN':['big-ten',true,[0,7.428,3.4,26,13.05,'B1G','#e8ede8'],'ILL #fff,IND #fff,IOWA #ffcd00,MD #ffd84a,MICH #ffcb05,MSU #fff,MINN #ffcc33,NEB #fff,NW #fff,OSU #e6e8ea,ORE #ffe94a,PSU #fff,PUR #d9bd84,RUT #fff,UCLA #ffd84a,USC #ffcc33,WASH #e8d8a4,WIS #fff'],
 'SEC':['sec',false,[0,7.387,3.4,28,13.05,'SEC','#f3c541'],'BAMA #fff,ARK #fff,AUB #ff9a4a,FLA #ff9a5a,UGA #fff,UK #fff,LSU #fdd023,MISS #fff,MSST #fff,MIZZ #f3b92f,OU #fbeed8,SC #fff,TENN #fff,TEX #fff,TAMU #fff,VAN #d9bd84'],
 'ACC':['acc',false,[0,7.387,3.4,28,13.05,'ACC','#ffffff'],'BC #e8cf94,CAL #ffc62e,CLEM #fff,DUKE #fff,FSU #e6d3a0,GT #e0c878,LOU #fff,MIA #ff9a5a,UNC #fff,NCST #fff,ND #e0bc62,PITT #ffc62e,SMU #fff,STAN #fff,SYR #fff,UVA #ff9152,VT #ff9a5a,WAKE #d9bd84'],
 'BIG 12':['big-12',false,[0,7.428,3.4,26,13.05,'B12','#f0e2c8'],'ARIZ #fff,ASU #ffc62e,BAY #ffc62e,BYU #fff,CIN #ff6a5e,COLO #d9bd84,HOU #fff,ISU #f3c541,KU #fff,KSU #fff,OKST #fff,TCU #fff,TTU #ff6a5e,UCF #e6c25a,UTAH #fff,WVU #f0b52a'],
 'BIG EAST':['big-east',false,[0,7.303,3.4,32,13.05,'BIGE','#ffffff'],'BUT #fff,CONN #fff,CREI #fff,DEP #fff,GTWN #c3ccd6,MARQ #ffcc33,PROV #fff,SJU #fff,HALL #fff,NOVA #a9d2f2,XAV #c3ccd6'],
 'PAC-12':['pac-12',false,[0,7.428,3.4,26,13.05,'P12','#f0ece2'],'BSU #fff,CSU #c8c372,FRES #fff,GONZ #fff,ORST #000000,SDSU #fff,TXST #fff,USU #fff,WSU #fff'],
 'AMERICAN':['american',false,[0,7.262,3.4,34,13.05,'AMER','#f4d88a'],'ARMY #d3bc8d,CLT #fff,ECU #fdc82f,FAU #fff,MEM #fff,NAVY #b5a67c,UNT #fff,RICE #c1c6c8,USF #fff,TEM #fff,TULN #fff,TLSA #d0b787,UAB #fdb913,UTSA #f15a22,WICH #fff'],
 'MOUNTAIN WEST':['mountain-west',false,[0,7.512,3.4,22,13.05,'MW','#f0dcc0'],'AF #fff,GCU #fff,HAW #fff,NEV #8a8d8f,UNM #fff,NDSU #ffc425,NIU #fff,SJSU #fff,UCD #c3c4c6,UNLV #fff,UTEP #041e42,WYO #ffc425'],
 'SUN BELT':['sun-belt',false,[0,7.387,3.4,28,13.05,'SUN','#fff0c8'],'APP #ffcd00,ARST #fff,CCU #fff,GASO #fff,GAST #fff,JMU #cbb677,UL #fff,LTU #fff,MRSH #000000,ODU #98c5ea,USA #fff,USM #231f20,TROY #fff,ULM #fdb913'],
 'MAC':['mac',false,[0,7.387,3.4,28,13.05,'MAC','#f0ece2'],'AKR #a89968,BALL #fff,BGSU #16181f,BUF #fff,CMU #ffc82e,EMU #fff,KENT #eaab00,MASS #fff,MOH #fff,OHIO #fff,SAC #fff,TOL #ffcd00,WMU #f1c500'],
 'CUSA':['cusa',false,[0,7.262,3.4,34,13.05,'CUSA','#f0ece2'],'DEL #ffd200,FIU #c3993f,JXST #fff,KENN #0b1315,LIB #fff,MTSU #fff,MOST #fff,NMSU #fff,SHSU #16181f,WKU #fff'],
 'A-10':['a-10',false,[0,7.428,3.4,26,13.05,'A10','#ffffff'],'DAV #fff,DAY #fff,DUQ #fff,FOR #fff,GMU #fff,GW #fff,LAS #fff,LUC #fff,URI #5ab3e8,RICH #fff,SJU #fff,SLU #fff,SBU #fff,VCU #fff'],
 'AMERICA EAST':['america-east',false,[0,7.512,3.4,22,13.05,'AE','#ffffff'],'BING #fff,BRY #9f8343,ME #fff,UNH #c3c4c6,NJIT #fff,UALB #fff,UML #fff,UMBC #fff,UVM #fff'],
 'ASUN':['asun',false,[0,7.262,3.4,34,13.05,'ASUN','#ffffff'],'BELL #fff,FGCU #fff,JAX #fff,LIPS #fff,UNF #fff,QU #fff,STET #fff,UWF #fff'],
 'BIG SKY':['big-sky',true,[0,7.387,3.4,28,13.05,'SKY','#ffffff'],'EWU #fff,IDA #fff,IDST #111111,MONT #fff,MTST #bc955c,NAU #fff,UNCO #ffc533,PSU #ebebeb,SUU #fff,UTU #fff,WEB #ebebeb'],
 'BIG SOUTH':['big-south',false,[0,7.387,3.4,28,13.05,'BSO','#fff0dc'],'CHSO #ded090,GWU #fff,HP #fff,LONG #fff,PRES #fff,RAD #fff,USCU #fff,UNCA #fff,WINT #fff'],
 'BIG WEST':['big-west',false,[0,7.512,3.4,22,13.05,'BW','#ffd98a'],'POLY #eed897,CSUB #fff,CSUF #fff,CSUN #fff,CBU #fff,LBSU #fff,SAC #fff,UCI #fff,UCR #fff,UCSD #fff,UCSB #fff,UVU #fff'],
 'CAA':['caa',false,[0,7.387,3.4,28,13.05,'CAA','#ffffff'],'CAMP #fff,CHAR #fff,DREX #fff,ELON #b59a57,HAMP #fff,HOF #f6c934,MONM #fff,NCAT #fff,NEU #fff,STBK #fff,TOW #111111,UNCW #fff,WM #f0b323'],
 'HORIZON':['horizon',true,[0,7.387,3.4,28,13.05,'HOR','#ffe0a0'],'CSU #fff,UDM #fff,GB #fff,IUI #fff,MILW #fff,NIU #fff,NKU #fff,OAKL #fff,PFW #fff,RMU #fff,WSU #fff,YSU #fff'],
 'IVY LEAGUE':['ivy',false,[0,7.428,3.4,26,13.05,'IVY','#f0e6d2'],'BRWN #949300,COLU #183863,COR #fff,DART #fff,HARV #dbdbdb,PENN #fff,PRIN #ff6000,YALE #fff'],
 'MAAC':['maac',false,[0,7.137,3.4,40,13.05,'METRO','#ffffff'],'CANI #fff,FAIR #fff,IONA #fff,MANH #fff,MRST #fff,MRMK #fff,MSM #fff,NIAG #fff,QUIN #fff,RID #fff,SHU #fff,SPU #fff,SIEN #fff'],
 'MEAC':['meac',false,[0,7.262,3.4,34,13.05,'MEAC','#ffd08a'],'COPP #fff,DSU #111111,HOW #fff,UMES #fff,MORG #fff,NORF #fff,NCCU #c2c3c0,SCST #fff'],
 'MVC':['mvc',false,[0,7.387,3.4,28,13.05,'MVC','#ffffff'],'BELM #fff,BRAD #fff,DRKE #fff,EVAN #fff,ILST #fff,INST #f0f0f0,MUR #fff,UNI #fff,SIU #c2c3c0,UIC #fff,VALP #fff'],
 'NEC':['nec',true,[0,7.387,3.4,28,13.05,'NEC','#ffffff'],'CCSU #d1d5d8,CSU #fff,FDU #fff,LEM #fff,LIU #000000,MERC #fff,NEWH #ffc425,STON #fff,WAG #fff'],
 'OVC':['ovc',false,[0,7.387,3.4,28,13.05,'OVC','#ffe0a0'],'EIU #bebab9,LIND #fff,MORE #fed91a,SIUE #fff,SEMO #fff,USI #fff,TNST #f0f0f0,UTM #102a5c,WIU #ffc90a'],
 'PATRIOT':['patriot',false,[0,7.387,3.4,28,13.05,'PAT','#ffffff'],'AU #fff,ARMY #d3bc8d,BU #fff,BUCK #fff,COLG #fff,HC #fff,LAF #fff,LEH #fff,LOY #fff,NAVY #b5a67c'],
 'SOCON':['socon',false,[0,7.137,3.4,40,13.05,'SOCON','#ffffff'],'UTC #dca71d,ETSU #ffc423,FUR #fff,MERC #080808,SAM #fff,TTU #ffde00,CIT #002856,UNCG #fff,VMI #ffd619,WCU #fff,WOF #f0f0f0'],
 'SOUTHLAND':['southland',false,[0,7.387,3.4,28,13.05,'SLC','#e6c878'],'ETAM #fff,HCU #fff,UIW #fff,LAM #ebebeb,MCN #fff,UNO #fff,NICH #f0f0f0,NWST #fff,SELA #ffc72c,SFA #bec0c2,AMCC #fff,RGV #fff'],
 'SUMMIT':['summit',true,[0,7.387,3.4,28,13.05,'SUM','#ffffff'],'KC #fff,UND #111111,NDSU #ffc425,OMAH #fff,ORU #fff,USD #f0f0f0,SDST #ffd100,UST #fff'],
 'SWAC':['swac',false,[0,7.262,3.4,34,13.05,'SWAC','#ffd060'],'AAMU #fff,ALST #0a0a0a,ALCN #fff,UAPB #111111,BCU #e9aa12,FAMU #111111,GRAM #111111,JKST #b5b7ba,MVSU #fff,PVAM #eaaa00,SOU #ffc82d,TXSO #fff'],
 'UAC':['uac',false,[0,7.387,3.4,28,13.05,'UAC','#ffffff'],'ACU #b1b3b3,APSU #fff,UCA #111111,EKU #f0f0f0,LR #fff,UNA #fff,TAR #fff,UTA #fff,UWG #fff'],
 'WCC':['wcc',false,[0,7.387,3.4,28,13.05,'WCC','#ffffff'],'DENV #fff,LMU #fff,PAC #fff,PEPP #fff,PORT #fff,SMC #fff,USD #111111,USF #fff,SCU #fff,SU #fff'],
};
for(const[hall,[file,snow,sign,flags]]of Object.entries(SCHOOL_BARS)){
  const all=flags.split(',').map(f=>f.split(' ')),left=Math.round(all.length*9/20);
  BAKED[hall]={...BAKED[''],file,snow,block:[...BAKED[''].block.filter(b=>b[0]!==.23),[.1,8,1,8.95]],
    words:[sign,...all.map(([t,c],i)=>{const side=i<left?0:1,n=side?all.length-left:left,k=side?i-left:left-1-i;return[side,.12+((side?11:9)-.24)*(k+.5)/n-.5,4,24,10.4,t,c]})]}}
const ALL=[...SEATS],PICS=new Map();
// The pictures of the room you are in, at the light the game calls for.
const STAGE={key:'',cv:null,px:null,near:null,at:0};
const barPic=n=>{let q=PICS.get(n);if(q)return q;q={img:new Image()};PICS.set(n,q);const f='assets/lounge/'+n+'.webp';
  q.img.onload=()=>{q.ok=true;kick()};q.img.onerror=()=>{setTimeout(()=>{PICS.delete(n);if(BAR&&n.startsWith(BAR.file+'-')){barPic(n);kick()}},4000)};
  q.img.src=typeof matchdayAsset==='function'?matchdayAsset(f):f;return q};
// Bright by day when nothing is on, warm before a game, dimmer as it gets close.
function barMood(){
  const x=GAME,hour=new Date().getHours(),day=hour>=8&&hour<17;if(!x)return day?'quiet':'final';
  if(x.state==='NEXT UP')return x.at-Date.now()<12*3600e3?'pre':day?'quiet':'final';if(x.state==='FINAL')return Date.now()-x.at<12*3600e3?'final':day?'quiet':'final';
  if(x.state!=='LIVE')return 'live';const c=String(x.clock||'');if(/half/i.test(c)&&!/\d:/.test(c))return 'half';
  const late=/OT|^Q4|4th|2nd half|^2H|H2/i.test(c),left=c.match(/(\d+):\d\d/);
  return late&&Math.abs(x.hs-x.as)<=8&&(/OT/i.test(c)||left&&Number(left[1])<8)?'close':'live'}
function barReady(){
  const near=barPic(BAR.file+'-near'),m=barMood(),q=barPic(BAR.file+'-'+m),key=BAR.file+m+mood;
  if(!q.ok||STAGE.key===key&&(STAGE.near||!near.ok))return !!STAGE.cv&&STAGE.file===BAR.file;
  const[w,h]=BAR.size,c=STAGE.cv||(STAGE.cv=el('canvas'));c.width=w;c.height=h;const p=c.getContext('2d');p.drawImage(q.img,0,0);
  // The jukebox moods wash the room in their color.
  if(mood!=='Game night'){p.globalCompositeOperation='soft-light';p.fillStyle=`rgba(${MOODS[mood]},.42)`;p.fillRect(0,0,w,h);p.globalCompositeOperation='source-over'}
  const r=el('canvas');r.width=w;r.height=h;const R=r.getContext('2d',{willReadFrequently:true});R.drawImage(c,0,0);STAGE.px=R.getImageData(0,0,w,h).data;STAGE.key=key;STAGE.file=BAR.file;STAGE.at++;
  if(near.ok&&!STAGE.near){const t=el('canvas');t.width=w;t.height=h;const u=t.getContext('2d',{willReadFrequently:true});u.drawImage(near.img,0,0);const d=u.getImageData(0,0,w,h).data,n=new Uint8Array(w*h);let odd=0;for(let i=0;i<n.length;i++){n[i]=d[i*4];if(d[i*4]!==d[i*4+1]||d[i*4]!==d[i*4+2])odd++}
   // Some private browsers scramble pictures that are read back. Then nothing hides.
   STAGE.near=odd>n.length*.001?new Uint8Array(w*h):n}
  return true}
function setBar(){const b=BAKED[HALL]||BAKED[''];if(b!==BAR){STAGE.cv=STAGE.px=STAGE.near=null;STAGE.key=''}BAR=b;
  [RW,RD,OX,OY,W,H]=b?[...b.room,b.at[0]*PXD,b.at[1]*PXD,b.size[0]*PXD,b.size[1]*PXD]:OLD_SIZE;G=b?.2:.5;GW=Math.round(RW/G);GD=Math.round(RD/G);
  SEATS.length=0;ALL.forEach(s=>{s.by=null});if(!b)SEATS.push(...ALL);if(root)size();if(b){barPic(b.file+'-near');barPic(b.file+'-'+barMood())}}
function setUpBar(){
  const b=BAR;SEATS.push(...b.seats.map(([id,x,y,h,dir,kind,ax,ay])=>({id,z:id.split(':')[0],x,y,h,dir,kind,ax,ay,cx:kind==='booth'?x*.75+ax*.25:(x+ax)/2,cy:kind==='booth'?2.3:(y+ay)/2,bar:kind==='stool'?1:0,sofa:kind==='couch'||kind==='booth'?1:0,on:null,top:h*TALL,lift:Math.round(h*TALL-(kind==='couch'||kind==='booth'?7:8))})));
  TABLES=b.tables.map(([x,y,w,d])=>({x,y,w,d}));for(const k in STAND)delete STAND[k];Object.assign(STAND,b.stand);[BIG,JUKE,CAB,HOOP,SIDE,FOOS,...PLANTS].forEach(q=>{q.x=-60;q.y=0});me.away=0;
  const K=KEEPS[ROOM.name]||KEEPS[''];sully.name=K[0];sully.look={...BASE,...faceFor(K[0]),legs:'slacks',legc:'black',shoec:'black',num:1,...K[1]};sully.look.kit='plain';sully.cl=null;
  sully.x=b.keep;sully.y=3.2;sully.dir=0;sully.path=[];dot.load=sully.load='';dot.wipe=0;dot.path=[];dog.path=[];[dot.x,dot.y]=[2.75,6.2];dot.dir=1;[dog.x,dog.y]=[9.9,6.1];dog.dir=1}
function barShut(x,y){return x<.25||y<.25||x>RW-.25||y>RD-.25||BAR.block.some(([a,b,c,d])=>x>a-.17&&x<c+.17&&y>b-.17&&y<d+.17)&&!BAR.lanes.some(([a,b,c,d])=>x>a&&x<c&&y>b&&y<d)}
// A picture dot always covers a whole number of screen dots, so nothing blurs.
function barSize(){
  dpr=Math.min(window.devicePixelRatio||1,Math.sqrt(5e6/(vw*vh)));cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);
  const want=Math.max(1.4,Math.min(3,vw/500,vh/375));let n=Math.max(1,Math.floor(want*dpr+.4));while(n/dpr*BAR.size[0]<vw||n/dpr*BAR.size[1]<vh)n++;
  sc=n/dpr/PXD;MX=MY=0;dirty=true}
// The whole bar is the usual view. It slides only when your fan nears an edge.
function barCamera(){
  const c=iso(5.4,4.6,1.75*TALL),m=JOINED?iso(me.x,me.y,30):c,ex=Math.min(150,vw*.24),ey=Math.min(84,vh*.22);let x=vw/2-c[0]*sc,y=vh/2-c[1]*sc;
  if(!JOINED)y=Math.max(y,14-(BAR.at[1]-128)*PXD*sc);
  x+=Math.max(0,ex-(m[0]*sc+x))-Math.max(0,m[0]*sc+x-(vw-ex));y+=Math.max(0,ey-(m[1]*sc+y))-Math.max(0,m[1]*sc+y-(vh-ey));
  cx=Math.round(Math.max(vw-W*sc,Math.min(0,x))*dpr)/dpr;cy=Math.round(Math.max(vh-H*sc,Math.min(0,y))*dpr)/dpr}
// Put back whatever stands nearer to you than this fan. q is where they are, and
// for someone sitting, h is the seat's height: their own seat never covers them.
function inFront(g,p,q,x,y,w,hh,h){
  const N=STAGE.near;if(!N||!STAGE.px)return;const[PW,PH]=BAR.size,a=Math.max(0,Math.floor(x/PXD)),b=Math.max(0,Math.floor(y/PXD)),cw=Math.min(PW,Math.ceil((x+w)/PXD))-a,ch=Math.min(PH,Math.ceil((y+hh)/PXD))-b;if(cw<1||ch<1)return;
  const key=[a,b,cw,ch,q.x.toFixed(2),q.y.toFixed(2),h||0,STAGE.at].join();let c=p.cut;
  if(!c||c.key!==key){c=p.cut=c||{cv:el('canvas')};c.key=key;const s=STAGE.px,k=q.x+q.y;let t,im,d;c.any=false;
   for(let j=0;j<ch;j++){const v=(b+j+.5-BAR.at[1])/12;for(let i=0;i<cw;i++){const o=(b+j)*PW+a+i,f=N[o]/12;if(!f)continue;const lim=h&&(f-v)*.414<h+.06?.62:h?.24:.16;if(f>k+lim){if(!t){if(c.cv.width<cw||c.cv.height<ch){c.cv.width=cw+8;c.cv.height=ch+8}t=c.cv.getContext('2d');im=t.createImageData(cw,ch);d=im.data}const e=(j*cw+i)*4,r=o*4;d[e]=s[r];d[e+1]=s[r+1];d[e+2]=s[r+2];d[e+3]=255;c.any=true}}}
   if(t)t.putImageData(im,0,0)}
  if(c.any){const was=g.imageSmoothingEnabled;g.imageSmoothingEnabled=false;g.drawImage(c.cv,0,0,cw,ch,a*PXD,b*PXD,cw*PXD,ch*PXD);g.imageSmoothingEnabled=was}}
// Draw flat on a wall, measured in picture dots from the top left of a panel.
function onWall(g,side,a,b,z,off,fn){const[x,y]=side?iso(a,off,z*TALL):iso(off,b,z*TALL);g.save();g.transform(PXD,side?PXD/2:-PXD/2,0,PXD,x,y);fn(g,(b-a)*24);g.restore()}
const wallText=(g,t,x,y,cap,c,al='center',max)=>{let n=cap/.7;g.font=D(n);while(max&&n>5&&g.measureText(t).width>max)g.font=D(n-=.5);g.fillStyle=c;g.textAlign=al;g.fillText(t,x,y)};
const shortOf=n=>teamColors(n)?.abbr||tvName(n);
function barBig(g,now){const b=BAR.big;onWall(g,b.side,b.a,b.b,b.z,b.off,(g,w)=>{
  const h=b.h,x=GAME,m=w/2;g.fillStyle='#0a0f16';g.fillRect(0,0,w,h);
  if(!x){wallText(g,'MATCHDAY',m,31,13,'#defa10');wallText(g,'THE NEXT SLATE GOES UP HERE',m,44,5.6,'#aab6c6');return}
  const num=x.hs!=null,cols=[teamCols(x.away)||HOUSE,teamCols(x.home)||HOUSE],T=[[x.away,x.as],[x.home,x.hs]];
  T.forEach(([n,v],i)=>{const u=i*m,c=cols[i],pick=!num&&x.pick;g.fillStyle=c[0];g.fillRect(u,0,m,46);const q=u+m/2,first=x.pick===n;
   wallText(g,num||pick?shortOf(n):school(n).toUpperCase(),q,num||pick?12.4:27,num||pick?8:10,c[1],'center',m-6);
   if(num)wallText(g,String(v),q,42,25,c[1],'center',m-6);else if(pick)wallText(g,chanceWhole(first?x.pct:100-x.pct)+'%',q,38,18,c[1],'center',m-6)});
  g.fillStyle='#0a0f16';g.fillRect(m-.5,0,1,46);g.fillRect(0,46,w,h-46);
  const live=x.state==='LIVE',on=!live||calm||now%1600<1050,say=x.state==='FINAL'?'FINAL':live?String(x.clock||'LIVE').toUpperCase():x.state==='NEXT UP'?gameWhen(x).toUpperCase():'IN PLAY';
  if(live&&on){g.fillStyle='#ff4d5e';g.beginPath();g.arc(6,53.2,2.2,0,7);g.fill()}wallText(g,say,m,57.1,7.4,x.state==='FINAL'?'#c3ccd8':'#ffffff','center',w-22)})}
// The two small screens go through past results, a pair at a time.
function barTv(g,b,i,now){onWall(g,b.side,b.a,b.b,b.z,b.off,(g,w)=>{
  const h=b.h,n=PAST.length,x=n&&PAST[((calm?0:Math.floor(now/6000)*2)+i)%n];g.fillStyle='#0a0f16';g.fillRect(0,0,w,h);if(!x||n===1&&i)return wallText(g,'MATCHDAY',w/2,h/2+2.6,6.4,'#defa10','center',w-4);
  [[x.away,x.as],[x.home,x.hs]].forEach(([t,v],k)=>{const c=teamCols(t)||HOUSE,y=k*h/2;g.fillStyle=c[0];g.fillRect(0,y,w,h/2-.4);wallText(g,shortOf(t),2.6,y+9,7,c[1],'left',23);wallText(g,String(v),w-2.4,y+9,7,c[1],'right',14)})})}
// Snow outside the walls, a few flakes only.
const FLAKES=Array.from({length:90},(_,i)=>({x:(i*397)%1040,y:(i*211)%720,v:9+(i*7)%11,s:i%4?1:1.5,p:i}));
const underRoof=(u,v)=>{const x=u-BAR.at[0],y=v-BAR.at[1];return x>-RD*24-6&&x<RW*24+6&&y>Math.abs(x)*.5-128&&y<(x<(RW-RD)*24?RD*24+x*.5:RW*24-x*.5)+12};
function snowfall(g,now){if(calm||!BAR.snow||STAGE.key.includes('quiet'))return;g.fillStyle='#dfe8ff';FLAKES.forEach(f=>{const v=(f.y+now/1000*f.v)%BAR.size[1],u=(f.x+Math.sin(now/1500+f.p)*5+v*.12)%BAR.size[0];if(underRoof(u,v))return;g.globalAlpha=.3+.4*((f.p*13)%10)/10;g.fillRect(Math.round(u)*PXD,Math.round(v)*PXD,f.s*PXD,f.s*PXD)});g.globalAlpha=1}
// The room, its flags and its screens change only now and then, so they are kept
// as one picture. While the view slides they are painted straight onto the page.
// The kept canvas sits on the page, hidden, so its numbers take the page's style.
const WALLS={cv:null,key:'',want:''};
function paintWalls(g,now){
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#0c1020';g.fillRect(0,0,cv.width,cv.height);g.setTransform(sc*dpr,0,0,sc*dpr,cx*dpr,cy*dpr);g.imageSmoothingEnabled=false;
  const u0=Math.max(0,Math.floor(-cx/sc/PXD)),v0=Math.max(0,Math.floor(-cy/sc/PXD)),u1=Math.min(BAR.size[0],Math.ceil((vw-cx)/sc/PXD)),v1=Math.min(BAR.size[1],Math.ceil((vh-cy)/sc/PXD));g.drawImage(STAGE.cv,u0,v0,u1-u0,v1-v0,u0*PXD,v0*PXD,(u1-u0)*PXD,(v1-v0)*PXD);g.imageSmoothingEnabled=true;
  BAR.words.forEach(([side,a,z,w,h,t,c])=>onWall(g,side,a,a+w/24,z,.08,g=>wallText(g,t,w/2,h/2+3.6,7.6,c)));barBig(g,now);BAR.tvs.forEach((b,i)=>barTv(g,b,i,now))}
function drawBar(now){
  camera();if(!barReady()){g.setTransform(1,0,0,1,0,0);g.fillStyle='#0c1020';g.fillRect(0,0,cv.width,cv.height);g.setTransform(sc*dpr,0,0,sc*dpr,cx*dpr,cy*dpr);return}
  const key=[STAGE.at,cx,cy,sc,dpr,cv.width,cv.height,BAR.file,GAME&&JSON.stringify(GAME),PAST.map(x=>x.home+x.at+x.hs+x.as).join(),calm?0:Math.floor(now/6000),calm||now%1600<1050,document.fonts?.status].join();
  if(WALLS.key!==key&&WALLS.want===key){const c=WALLS.cv||(WALLS.cv=el('canvas'));if(!c.isConnected){c.hidden=true;c.style.display='none';cv.after(c)}if(c.width!==cv.width||c.height!==cv.height){c.width=cv.width;c.height=cv.height}paintWalls(c.getContext('2d'),now);WALLS.key=key}WALLS.want=key;
  if(WALLS.key===key){g.setTransform(1,0,0,1,0,0);g.drawImage(WALLS.cv,0,0)}else paintWalls(g,now);
  g.setTransform(sc*dpr,0,0,sc*dpr,cx*dpr,cy*dpr);g.imageSmoothingEnabled=true;
  // Lamps breathe a little, and the big screen's light moves on the wall below it.
  if(!calm&&!STAGE.key.includes('quiet')){g.globalCompositeOperation='lighter';BAR.lamps.forEach(([x,y,z],i)=>{const[a,b]=iso(x,y,z*TALL);g.globalAlpha=.24+Math.sin(now/310+i*2.1)*.05+Math.sin(now/97+i)*.03;g.drawImage(shine(),a-34,b-34,68,68)});g.globalAlpha=1;g.globalCompositeOperation='source-over'}
  const o=[];[dog,...pets()].forEach(d=>o.push([depth(d),()=>drawDog(g,now,d)]));people.forEach(p=>o.push([depth(p),()=>person(g,p,now)]));
  if(hover&&!hover.by){const[a,b]=iso(hover.x,hover.y,hover.top);o.push([hover.x+hover.y,()=>{g.strokeStyle='#defa10';g.lineWidth=2;g.beginPath();g.ellipse(a,b,11,5.5,0,0,7);g.stroke()}])}
  let n=0;ORDERS.forEach(d=>{if(/^(ready|pass|fetch)$/.test(d.state)){const y=5.95-n++*.3;o.push([1.9+y,()=>dish(g,d,...iso(1.85,y,1.09*TALL))])}else if(d.state==='here'&&me.seat){const q=barSetting(me.seat,d.drink);o.push([q.x+q.y+(d.drink?.002:0),()=>dish(g,d,...iso(q.x,q.y,q.z))])}});
  o.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
  const k=(now-shot-250)/750;if(k>=0&&k<1.5){const a=iso(me.x,me.y,56),b=iso(BAR.hoop[0],BAR.hoop[1],BAR.hoop[2]*TALL);if(k<=1)ball(g,a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k-Math.sin(Math.PI*k)*46);else ball(g,b[0],b[1]+(k-1)*70)}
  snowfall(g,now);overHeads(g,now)}
function barSetting(s,drink){const q=BAR.put(s)[drink?1:0];return{x:q[0],y:q[1],z:q[2]*TALL}}
// What is under the pointer: a screen, or one of the things to play.
const onPanel=(p,b)=>{const[x,y]=b.side?iso(b.a,b.off,b.z*TALL):iso(b.off,b.b,b.z*TALL),u=(p.sx-x)/PXD,v=(p.sy-y)/PXD+(b.side?-.5:.5)*u;return u>-2&&u<(b.b-b.a)*24+2&&v>-2&&v<b.h+2};
const onBarTv=p=>BAR.tvs.some(b=>onPanel(p,b));
function onThing(p,[,a,b,c,d,h]){const q=[iso(a,d),iso(c,d),iso(c,b),iso(c,b,h*TALL),iso(a,b,h*TALL),iso(a,d,h*TALL)];return q.every((u,i)=>{const w=q[(i+1)%6];return(w[0]-u[0])*(p.sy-u[1])-(w[1]-u[1])*(p.sx-u[0])<=0})}
function barClick(p){
  if(onPanel(p,BAR.big)&&screenMatch())return openScreen();const t=[...BAR.things].sort((a,b)=>b[3]+b[4]-a[3]-a[4]).find(t=>onThing(p,t));if(t)return go(t[0]);
  show(null);if(!blocked(p.x,p.y))walk(me,p.x,p.y)}
/* ---------- frame ---------- */
let cv,g,bg,sc=1,dpr=1,vw=0,vh=0,cx=0,cy=0,hover=null,dirty=true;
function size(){const r=$$('stage').getBoundingClientRect();if(!r.width||!r.height)return;vw=r.width;vh=r.height;if(BAR)return barSize();dpr=Math.min(window.devicePixelRatio||1,1.25);cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);
 sc=Math.min(1.7,Math.max(Math.min(vw/W,vh/H),.8));MX=Math.max(0,(vw/sc-W)/2)+4;MY=Math.max(0,(vh/sc-H)/2)+4;dirty=true}
// From the door you look at the big screen, so all of it is in view.
function camera(){if(BAR)return barCamera();const p=JOINED?iso(me.x,me.y):iso(RW/2,RD/2),w=W*sc,h=H*sc;cx=w<=vw?(vw-w)/2:Math.max(vw-w,Math.min(0,vw/2-p[0]*sc));cy=h<=vh?(vh-h)/2:Math.max(vh-h,Math.min(0,Math.max(vh/2-p[1]*sc,JOINED?-1e9:30-iso(SCREEN_X,0,146)[1]*sc)));cx=Math.round(cx*dpr)/dpr;cy=Math.round(cy*dpr)/dpr}
// Whoever stands nearer to you is drawn in front, everywhere in the room: past
// a piece's right or front edge is in front of it, otherwise behind it.
const ahead=(p,b)=>{const x=p.x>=b.x+b.w,y=p.y>=b.y+b.d;return x&&p.y<b.y||y&&p.x<b.x?0:x||y?1:-1};
function depth(p){
  if(BAR){const h=p.hop&&hopNow(p,performance.now())||p;return h.x+h.y}
  if(p.seat&&p.seat.sofa)return COUCH.x+COUCH.y+(COUCH.w+COUCH.d)/2+.02+(p.x+p.y)*.0001;
  if(p.hop){const h=hopNow(p,performance.now());if(h)p=h}
  const k=p.x+p.y;let lo=-99,hi=99;SOLID.forEach(b=>{const s=ahead(p,b),c=b.x+b.y+(b.w+b.d)/2;if(s>0)lo=Math.max(lo,c);if(s<0)hi=Math.min(hi,c)});
  return k<=lo?lo+.001+k*.0002:k>=hi?hi-.01+k*.0002:k}
const PC=new Map();
/* each piece of furniture is painted once and reused, so a frame stays cheap */
function furn(g,b,now){let c=PC.get(b);const k=sc*dpr;if(!c){const l=Math.floor((iso(b.x,b.y+b.d)[0]-22)*k)/k,t=Math.floor((iso(b.x,b.y,b.top||b.h||30)[1]-26)*k)/k,rt=iso(b.x+b.w,b.y)[0]+22,bt=iso(b.x+b.w,b.y+b.d)[1]+20,v=document.createElement("canvas");v.width=Math.ceil((rt-l)*k);v.height=Math.ceil((bt-t)*k);const q=v.getContext("2d");q.setTransform(k,0,0,k,-l*k,-t*k);shade(q,b);b.draw(q,b);c={v,l,t,w:v.width/k,h:v.height/k};PC.set(b,c)}g.drawImage(c.v,c.l,c.t,c.w,c.h);if(b.live)b.live(g,b,now)}
const pets=()=>[...regulars.filter(p=>p.pal).map(p=>p.pal),...(pup&&JOINED?[pup]:[])];
// What people inside are busy with when nothing else is going on.
function habits(now){
 const open=k=>root&&!$$(k).hidden,talk=open('talk');sully.act=talk&&WHO==='keep'?'Talk':ORDERS.some(o=>o.state==='pour')?'Pour':!sully.path.length&&(now/5200|0)%3?'Polish':'';[dot,sully].forEach(p=>{if(p.load)p.act='Carry'});dot.act=dot.load?'Carry':talk&&WHO==='dot'?'Talk':!dot.path.length&&now<(dot.wipe||0)?'Wipe':'';cook.act=cook.path.length?'':'Cook';me.act=open('arcade')||open('juke')?'Play':'';
 [me,...regulars].forEach(p=>{const d=LoungePlay.doing(p===me?MYPID:p.pid);if(d==='High five')p.em={k:d,t:now-300};else if(d==='Shoot'&&p!==me&&!calm&&!(p.em&&now-p.em.t<1700))p.em={k:d,t:now}});
 if(!calm)regulars.forEach((p,i)=>{if(p.seat&&!p.seat.sofa&&(now+i*5300)%23000<40&&!(p.em&&now-p.em.t<2500))p.em={k:'Drink',t:now}})}
function draw(now){spent=0;habits(now);if(BAR)return drawBar(now);
 if(dirty){dirty=false;PC.clear();const k=sc*dpr;bg.width=Math.ceil((W+2*MX)*k);bg.height=Math.ceil((H+2*MY)*k);const b=bg.getContext("2d");b.setTransform(k,0,0,k,MX*k,MY*k);still(b)}
 camera();g.setTransform(1,0,0,1,0,0);g.fillStyle="#070a0f";g.fillRect(0,0,cv.width,cv.height);g.drawImage(bg,Math.round((cx-MX*sc)*dpr),Math.round((cy-MY*sc)*dpr));g.setTransform(sc*dpr,0,0,sc*dpr,cx*dpr,cy*dpr);
 kitchenLive(g,now);screen(g);smallTv(g,now);bulbs(g,now);
 const o=[];SOLID.forEach(b=>o.push([b.x+b.y+(b.w+b.d)/2,()=>furn(g,b,now)]));[dog,...pets()].forEach(d=>o.push([depth(d),()=>drawDog(g,now,d)]));
 // Just under whoever sits on it, but still over the bar or table it stands in front of.
 const seatAs=s=>s.on?.booth?pew:s.bar||s.on&&(s.on.kind==='rail'||s.on.kind==='ledge')?stool:CHAIRS[inside().seat]||stool,backAs=s=>s.on?.booth?(g,s)=>pew(g,s,1):seatAs(s)===CHAIRS.chair?BACKS.chair:null;
 SEATS.forEach(s=>{if(s.sofa)return;const f=seatAs(s),k=depth(s),b=s.dir>1&&!s.bar&&backAs(s);o.push([k-.0001,()=>f(g,s)]);if(b)o.push([k+.0001,()=>b(g,s)])});people.forEach(p=>{if(!p.away)o.push([depth(p),()=>person(g,p,now)])});if(me.away)wcShut(g);ORDERS.forEach((d,i)=>{if(d.drink&&(d.state==='ready'||d.state==='fetch'))o.push([COUNTER.x+COUNTER.y+(COUNTER.w+COUNTER.d)/2+.0006,()=>dish(g,d,...iso(COUNTER.x+5.95,COUNTER.y+.4,COUNTER.h))])});if(me.seat)ORDERS.forEach(d=>{if(d.state!=='here')return;const q=setting(me.seat,d.drink),b=q.on;o.push([b.x+b.y+(b.w+b.d)/2+(d.drink?.0006:.0004),()=>dish(g,d,...iso(q.x,q.y,q.z))])});o.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
 flying(g,now);street(g,now);
 overHeads(g,now)}
// Names, speech and the emote ring, over everything else.
function overHeads(g,now){
 placed=[];const mb=bodyBox(me),mk=Math.max(1,.9/sc);g.font=S(11*mk,600);const mw=g.measureText(me.name).width+12*mk,mine=JOINED&&[mb,{x:mb.x+11-mw/2,y:mb.y-16*mk-2,w:mw,h:16*mk}];
 regulars.forEach(p=>nameTag(g,p,mine));if(JOINED&&!me.away)nameTag(g,me);const said=[];[...(JOINED?[me]:[]),...regulars].forEach(p=>sayBubble(g,p,now,said));
 LoungePlay.paint(g,pid=>{const p=playFan(pid);if(!p||p===me&&!JOINED)return null;const b=bodyBox(p);return{x:b.x+b.w/2,y:Math.min(b.y,p.tag?p.tag.y:b.y)}},now,sc);
 if(dog.love&&now-dog.love<2600){const q=iso(dog.x,dog.y);icon(g,q[0],q[1]-32,"heart")}
 if(ring&&!ring.hidden)placeRing();if(fanUp)placeFan()}
let last=0,ran=0,looping=false;
function busy(now){return LoungePlay.moving(now)||me.path.length||me.em&&now-me.em.t<1800||now-shot<1500||Object.values(keys).some(Boolean)}
// Your own steps, drawn ahead of time, one now and then in a frame with nothing else to do.
const AHEAD={key:'',at:0,turn:0,list:[0,20,40].flatMap(n=>[[false,false],[false,true],[true,true],[true,false]].flatMap(d=>Array.from({length:STEPS},(_,i)=>[...d,n+i+1])))};
function drawAhead(){
  if(calm||!JOINED||++AHEAD.turn%3)return;const key=JSON.stringify([me.team,me.look,me.load||'']);if(key!==AHEAD.key){AHEAD.key=key;AHEAD.at=0}
  const q=AHEAD.list[AHEAD.at];if(q){AHEAD.at++;sprite(me,q[0],q[1],0,q[2],'',false,null)}}
/* 60 frames a second while you move, 30 otherwise, and none at all while
   another page, the locker room or another browser tab is in front */
function loop(now){if(!active()){looping=false;return}requestAnimationFrame(loop);if(now-ran<(busy(now)?14:31))return;const dt=Math.min(.13,(now-last)/1000);last=ran=now;move(dt);draw(now);if(!spent&&!busy(now))drawAhead()}
const kick=()=>{ran=0};
function wake(){if(root&&!looping&&active()){looping=true;ran=0;last=performance.now();requestAnimationFrame(loop)}}
/* ---------- emotes: a small ring around your fan, or keys 1 to 5 ---------- */
function act(k,p=me,delay=0){p.em={k,t:performance.now()+delay};kick()}
const near=(p,d)=>[sully,dot].filter(q=>Math.hypot(q.x-p.x,q.y-p.y)<d);
const EMOTES=[['Cheer','Cheer'],['Wave','Wave'],['High five','High five'],['Raise a glass','Toast'],['Groan','Groan']];
let ring=null;
const playFan=pid=>pid&&(pid===MYPID||pid===g_(()=>myProfileId()))?me:regulars.find(p=>p.pid===pid)||null;
function emote(k){if(k==='High five'){const f=regulars.map(p=>[Math.hypot(p.x-me.x,p.y-me.y),p]).sort((a,b)=>a[0]-b[0])[0];if(f&&f[0]<4)return LoungePlay.five(f[1].pid)}act(k);if(k==='High five'||k==='Raise a glass')near(me,4).forEach((q,i)=>act(k,q,200+i*150));tell(EMOTES.find(e=>e[0]===k)[1])}
function placeRing(){const p=iso(me.x,me.y,34),half=112,x=Math.max(half,Math.min(vw-half,p[0]*sc+cx)),y=Math.max(half,Math.min(vh-half-48,p[1]*sc+cy));ring.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`}
function showRing(on,focus){if(!on===ring.hidden)return;ring.hidden=!on;$$('emote').setAttribute('aria-expanded',String(on));if(on){[...ring.children].forEach((b,i)=>{const c=b.querySelector('canvas'),q=c.getContext('2d');q.clearRect(0,0,c.width,c.height);q.imageSmoothingEnabled=false;const f=sprite(me,false,false,false,0,EMOTES[i][0],false),m=f.fx+f.x0;framed(c,f,m-24,Math.min(f.head[1]-8,f.sy-26),m+24,f.sy+16)});placeRing();if(focus)ring.firstChild.focus()}else if(focus)$$('emote').focus()}
/* ---------- the side panel ---------- */
const zoneName=z=>!z?'The room':z==='bar'?'The bar':z==='couch'?'The couch':'Your table';
function tell(t){const s=$$('status');if(s)s.textContent=t}
const label=t=>el('h3','lgLabel',t);
function avatar(p){const c=el('canvas','lgFace'),f=sprite(p,false,false,false,0,'',false),[x0,y0,x1,y1]=f.head;c.width=c.height=80;c.setAttribute('aria-hidden','true');framed(c,f,x0-3,y0-5,x1+3,y1+5);return c}
function fanRow(p){const r=el('li','lgFan');r.append(avatar(p));const n=p.pid?btn('lgName',p.name,()=>openProfile(p.pid)):el('b','lgName',p.name);r.append(n,el('small','',p.me?'You':''));return r}
function showPane(k){if(root.classList.contains('noSide'))setSide(true);PANE=k;setDesk('room');root.querySelector(`[data-pane="${k}"]`)?.focus()}
function pastCard(box){
  if(!PAST.length){box.append(el('p','lgText','No results yet.'));return box}
  const list=el('ul','lgPast');PAST.forEach(x=>{const r=el('li');r.append(el('small','',spotDay(new Date(x.at).toISOString())));
    [[x.away,x.as,x.hs],[x.home,x.hs,x.as]].forEach(([n,s,o])=>{const t=el('div','lgPastRow'+(s<o?' lost':''));t.append(el('b','',n),el('span','',String(s)));r.append(t)});list.append(r)});
  box.append(list,btn('lgBtn wide','All results',()=>setView('results')));return box}
function teamRow(x,name,score){const ranks=ranksOf(x.sport);const r=el('div','lgTeam');const c=teamCols(name)||HOUSE,d=el('i','lgChip',teamColors(name)?.abbr||school(name).slice(0,3).toUpperCase());d.style.background=c[0];d.style.color=c[1];const b=el('b','',(ranks.get(name)<=25?'#'+ranks.get(name)+' ':'')+school(name));r.append(d,b,el('span','',score!=null?String(score):name===x.pick?Math.round(x.pct)+'%':''));return r}
// The game on the big screen, in its own window over the room, so nobody loses
// their seat or the chat by looking.
const screenMatch=()=>GAME?matchFor(GAME.home,GAME.away,GAME.at):null;
const pickable=m=>!!m&&GAME?.state==='NEXT UP'&&!g_(()=>(btmLoad().picks||{})[m.id])&&!!g_(()=>gamePickButtons(m));
function openScreen(){const m=screenMatch();if(!m)return;const pick=pickable(m);openMatchModal(m.id);if(pick)setTimeout(()=>document.querySelector('#matchModal.show .gamePick button')?.focus(),60)}
function gameCard(){
  const box=el('section','lgBlock'),tabs=el('div','lgPanes');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','What the TVs show');
  [['game',GAME?.state==='LIVE'?'Live score':'Big screen'],['past','Past results']].forEach(([k,n])=>{const b=btn('lgPane',n,()=>showPane(k));b.dataset.pane=k;b.setAttribute('aria-pressed',String(PANE===k));tabs.append(b)});
  box.append(tabs);if(PANE==='past')return pastCard(box);
  if(!GAME){box.append(el('p','lgText','The next slate goes up here.'));return box}
  const x=GAME,over=x.state==='FINAL',row=(name,score)=>teamRow(x,name,score);
  const head=el('p','lgWhen',over?'Final, '+gameWhen(x):x.state==='LIVE'?'Live, '+gameWhen(x):gameWhen(x));
  if(ROOM.name)head.append(el('b','lgLeague',ROOM.name+' game'));
  const line=!x.pick?'':over?(x.hit?`The model had ${school(x.pick)} at ${Math.round(x.pct)}% and got it right.`:`The model had ${school(x.pick)} at ${Math.round(x.pct)}% and missed.`)
    :`The model gives ${school(x.pick)} a ${Math.round(x.pct)}% chance.`+(x.market!=null?` The market's chance is ${Math.round(x.market)}%.`:'');
  const sm=screenMatch(),party=sm&&g_(()=>gameWatchOpen(sm))?[btn('lgBtn main wide','Open the Watch Party',()=>gameWatchGo(sm.id))]:[];
  box.append(head,row(x.away,x.as),row(x.home,x.hs),...party,...(x.pick?[el('p','lgText',line)]:[]),screenMatch()?btn('lgBtn wide',pickable(screenMatch())?'Make your pick':'See the matchup',openScreen):btn('lgBtn wide',over?'See results':x.state==='LIVE'?'See live scores':'See the games',()=>setView(over?'results':x.state==='LIVE'?'pending':'matches')));return box}
function leadersCard(){
  const box=el('section','lgBlock');box.append(label("Pick 'Em leaders"));
  if(!LEADERS.length)box.append(el('p','lgText',"No one is ranked yet this season."));
  else{const o=el('ol','lgLeaders');LEADERS.slice(0,8).forEach(r=>{const li=el('li');li.append(r.pid?btn('lgName',r.name,()=>openProfile(r.pid)):el('b','lgName',r.name),el('span','',profileRecord(r)));o.append(li)});box.append(o)}
  box.append(btn('lgBtn wide',"Play Pick 'Em",()=>setView('community')));return box}
function crowdCard(z){
  const here=(z?regulars.filter(p=>zoneOf(p)===z):regulars),box=el('section','lgBlock');box.append(label(z?'Sitting here':'In the room'));
  const l=el('ul','lgFans');if(z)l.append(fanRow({...me,name:myName(),me:1}));here.forEach(p=>l.append(fanRow(p)));
  if(l.children.length)box.append(l);else box.append(el('p','lgText',REG_STATE==='loading'?'Loading…':REG_STATE==='failed'?'The fans in this room could not load.':'Nobody else is here right now.'));return box}
// The side panel can be put away so the bar fills the page; the choice is kept.
function setSide(on,focus){root.classList.toggle('noSide',!on);$$('sideShow').hidden=on;store.set('side',on?'on':'off');size();kick();if(focus)$$(on?'sideHide':'sideShow').focus({preventScroll:true})}
function drawSide(){
  if(!root||!JOINED)return;const p=$$('panel'),had=p.contains(document.activeElement);p.textContent='';
  $$('zone').textContent=zoneName(zone);$$('stand').hidden=!me.seat;
  if(!zone)p.append(gameCard(),barCard(),crowdCard(''));
  else if(zone==='bar')p.append(barCard(),leadersCard(),crowdCard(zone),gameCard());
  else if(zone==='couch')p.append(gameCard(),barCard(),crowdCard(zone));
  else p.append(barCard(),crowdCard(zone),gameCard());
  p.prepend(LoungePlay.card());
  if(had&&!p.contains(document.activeElement))$$('zone').focus();
  const h=$$('show');h.checked=!HIDDEN&&!PRIVATE;h.disabled=PRIVATE||!LEADERBOARD_URL;$$('showText').textContent=PRIVATE?'Your profile is private, so you are never shown':'Show me to other fans'}
function setZone(){const z=me.seat?me.seat.z:'';if(z!==zone||!root)zone=z;drawSide()}
/* ---------- chat: what is said in this room ---------- */
// The page asks for new messages every few seconds, less often as the room goes
// quiet, and stops while you are away; any touch starts it again. What someone
// says shows over their head as well as in the panel.
const SAY_MAX=200,CHAT_REST=600000;
let DESK='chat',MSGS=[],MSGS_STATE='loading',MSGS_DRAWN='',MYPID='',MSG_OPEN='',UNREAD=0,chatAt=0,chatBusy=false,touchedAt=Date.now(),wordAt=0,sending=false;
const muted=()=>new Set(g_(()=>JSON.parse(store.get('muted')||'[]'))||[]);
const mute=pid=>{const s=muted();pid?s.add(pid):s.clear();store.set('muted',JSON.stringify([...s].slice(-200)));MSG_OPEN='';drawChat()};
const words=m=>SETTINGS.censor===false&&m.bodyRaw||m.body;
const mineToo=m=>!!m.pid&&(m.pid===MYPID||m.pid===g_(()=>myProfileId()));
const chatWait=()=>{if(LoungePlay.busy())return 4000;const quiet=Date.now()-wordAt;return quiet<120000?4000:quiet<600000?8000:12000};
function chatTick(){if(!JOINED||!LEADERBOARD_URL||chatBusy||Date.now()-chatAt<chatWait()||Date.now()-touchedAt>CHAT_REST)return;chatLoad()}
async function chatLoad(){
  const room=HALL;chatBusy=true;chatAt=Date.now();let d=null;
  try{d=await(await fetch(LEADERBOARD_URL+'?action=lounge-chat&room='+encodeURIComponent(room))).json()}catch(e){}
  chatBusy=false;if(room!==HALL){chatAt=0;return}
  if(d?.ok){hear(d.messages||[]);LoungePlay.hear(d.play)}else if(MSGS_STATE==='loading'){MSGS_STATE='failed';drawChat()}}
// The list is the room as the server has it, a few seconds old: what you just
// said stays until it turns up there.
function hear(list){
  const first=MSGS_STATE!=='ok',had=new Set(MSGS.map(m=>m.id)),ids=new Set(list.map(m=>m.id)),off=muted();MSGS_STATE='ok';
  MSGS=[...list,...MSGS.filter(m=>!ids.has(m.id)&&mineToo(m)&&Date.now()-m.at<15000)].sort((a,b)=>a.at-b.at);
  const fresh=MSGS.filter(m=>!had.has(m.id)&&!mineToo(m)&&!off.has(m.pid)&&(!first||Date.now()-m.at<20000));
  newVoices();fresh.forEach(speak);
  if(fresh.length&&!first)wordAt=Date.now();
  if(fresh.length&&!first&&(DESK!=='chat'||root?.classList.contains('noSide')))UNREAD+=fresh.length;
  drawChat()}
// A voice from someone not seen yet: look again at who is in the room.
function newVoices(){if(MSGS.some(m=>m.seen&&m.pid&&!mineToo(m)&&Date.now()-m.at<60000&&!regulars.some(p=>p.pid===m.pid)))regsAt=Math.min(regsAt,Date.now()-20000)}
function speak(m){const p=mineToo(m)?me:regulars.find(p=>p.pid===m.pid);if(p){p.say={text:words(m),t:performance.now()};kick()}}
function foldText(g,text,w){
  const out=[];let line='';
  text.split(' ').forEach(word=>{while(g.measureText(word).width>w){let n=word.length;while(n>1&&g.measureText(word.slice(0,n)).width>w)n--;if(line){out.push(line);line=''}out.push(word.slice(0,n));word=word.slice(n)}
    const next=line?line+' '+word:word;if(line&&g.measureText(next).width>w){out.push(line);line=word}else line=next});
  if(line)out.push(line);if(out.length>4){out.length=4;out[3]=out[3].replace(/.{0,2}$/,'')+'...'}return out}
function sayBubble(g,p,now,others){
  const s=p.say;if(!s)return;if(now-s.t>4500+s.text.length*55){p.say=null;return}
  const k=Math.max(1,.95/sc),f=S(12*k,600);g.font=f;if(s.k!==k){s.k=k;s.lines=foldText(g,s.text,170*k);s.w=Math.max(...s.lines.map(l=>g.measureText(l).width))+16*k}
  const b=bodyBox(p),mid=b.x+b.w/2,w=s.w,h=s.lines.length*15*k+9*k,L=-cx/sc+6,R=(vw-cx)/sc-6,top=-cy/sc+6;
  let y=(p.tag&&p.tag.y<b.y?p.tag.y:b.y)-h-8*k;const x=Math.max(L,Math.min(R-w,mid-w/2)),own=y;
  for(let i=0;i<6;i++){const q=others.find(q=>hits({x,y,w,h},q));if(!q)break;y=q.y-h-5}
  y=Math.max(top,y);others.push({x,y,w,h});const tone=p===me?'#defa10':'#f8f8f0',tip=Math.max(x+10*k,Math.min(x+w-10*k,mid));
  rr(g,x-1.5,y-1.5,w+3,h+3,6*k,'#12160d');rr(g,x,y,w,h,5*k,tone);if(y===own)poly(g,[[tip-5*k,y+h-1],[tip+5*k,y+h-1],[tip,y+h+6*k]],tone);
  s.lines.forEach((l,i)=>txt(g,l,x+8*k,y+(16+i*15)*k,f,'#12160d','left'))}
const clock=at=>new Date(at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const OPENERS=['Who is here tonight?','What game is everyone watching?','Best win of the season so far?','Which team is better than its record?','Who has the loudest building in the league?'];
function setDesk(k,focus){
  DESK=k;$$('chat').hidden=k!=='chat';$$('panel').hidden=k!=='room';root.querySelectorAll('[data-desk]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.desk===k)));
  if(k==='chat'){UNREAD=0;drawChat();$$('log').scrollTop=1e9}else drawSide();if(focus&&k==='chat')$$('word').focus()}
async function reportWord(m){
  if(!confirm('Report this message? Three reports hide it until it is reviewed.'))return;
  const d=await lbPost('lounge-report',{...who(),id:m.id});MSG_OPEN='';if(d?.hidden)MSGS=MSGS.filter(x=>x.id!==m.id);chatNote(d?.ok?'':d?.error||'That did not send. Try again.');tell(d?.ok?'Reported. Thank you.':'');drawChat()}
function chatNote(t){const e=$$('sayErr');e.textContent=t;e.hidden=!t}
function drawChat(){
  if(!root)return;const log=$$('log'),off=muted(),list=MSGS.filter(m=>!off.has(m.pid)),n=$$('unread');n.hidden=!UNREAD;n.textContent=UNREAD>99?'99+':UNREAD;
  const key=JSON.stringify([MSGS_STATE,HALL,MSG_OPEN,SETTINGS.censor,off.size,MYPID,list.map(m=>m.id)]);if(key===MSGS_DRAWN)return;MSGS_DRAWN=key;
  const low=log.scrollHeight-log.scrollTop-log.clientHeight<60,at=log.scrollTop;log.textContent='';log.classList.toggle('quiet',!list.length);
  if(off.size){const r=el('li','lgMuted',`${off.size} ${off.size===1?'fan':'fans'} muted`);r.append(btn('lgLink','Unmute',()=>mute('')));log.append(r)}
  if(!list.length){const r=el('li','lgQuiet');
    if(MSGS_STATE==='ok'){r.append(el('b','','Quiet in here. Start something.'));OPENERS.forEach(t=>r.append(btn('lgBtn',t,()=>{$$('word').value=t;$$('word').focus()})))}
    else r.append(el('b','',MSGS_STATE==='failed'||!LEADERBOARD_URL?'Chat could not load. Trying again.':'Loading…'));
    log.append(r);return}
  let was=null;list.forEach(m=>{
    const own=mineToo(m),same=was&&was.pid===m.pid&&was.name===m.name&&m.at-was.at<300000;was=m;const r=el('li','lgMsg'+(own?' own':'')+(same?' same':''));
    if(!same){const p=own?{...me,name:m.name}:regulars.find(p=>p.pid===m.pid)||mk(m.name,m.team,{look:cleanLook(m.look)||looksFor(m.pid||m.name)}),h=el('div','lgBy');h.append(avatar(p),m.pid?btn('lgName',m.name,()=>openProfile(m.pid)):el('b','lgName',m.name),el('time','',clock(m.at)));r.append(h)}
    const line=el('div','lgLine');line.append(el('p','',words(m)));
    if(!own){const open=MSG_OPEN===m.id,b=btn('lgDots','⋯',()=>{MSG_OPEN=open?'':m.id;drawChat();log.querySelector(`[data-id="${m.id}"]`)?.focus()});b.dataset.id=m.id;b.setAttribute('aria-label','Report or mute '+m.name);b.setAttribute('aria-expanded',String(open));line.append(b)}
    r.append(line);if(MSG_OPEN===m.id){const two=el('div','lgRow');two.append(btn('lgBtn','Report',()=>reportWord(m)),btn('lgBtn','Mute this fan',()=>mute(m.pid)));r.append(two)}
    log.append(r)});
  log.scrollTop=low?1e9:at}
async function sendWord(){
  const box=$$('word'),text=box.value.replace(/\s+/g,' ').trim();if(!text||sending)return;if(!LEADERBOARD_URL)return chatNote('Chat is unavailable right now.');
  const room=HALL;sending=true;$$('send').disabled=true;const d=await lbPost('lounge-say',{...await talkWriter(),room,body:text});sending=false;$$('send').disabled=false;
  if(!d?.ok){chatNote(d?.error||'That did not send. Try again.');if(d?.stopped)box.disabled=$$('send').disabled=true;return}
  chatNote('');if(box.value.replace(/\s+/g,' ').trim()===text)box.value='';wordAt=touchedAt=Date.now();MYPID=d.message.pid||MYPID;if(room!==HALL)return;
  if(!MSGS.some(m=>m.id===d.message.id))MSGS.push(d.message);speak(d.message);drawChat();$$('log').scrollTop=1e9}
/* ---------- you, saved ---------- */
let HIDDEN=false,PRIVATE=false,PACKED=new Set(),walking=false,LEVEL=null,REG_STATE='loading',SAVED=null,seatTimer=0;
const myName=()=>g_(()=>myShownName())||'You';
const who=()=>({deviceId:deviceId(),handle:guestHandle()});
// You are in a room only after pressing Join Lounge, and only until you leave:
// the button, another page of the site, closing the tab, or half an hour
// without a touch (ten minutes with the tab in the background). While you are
// in, the page says so once a minute; the server forgets anyone who stops.
let JOINED=false,hereAt=0,regsAt=0,regsBusy=false;
const crowd=()=>[sully,dot,...regulars,...(JOINED?[me]:[])];
function here(left){if(!LEADERBOARD_URL||!left&&!JOINED)return;hereAt=Date.now();const room=HALL;lbPost('lounge-here',left?{...who(),left:true}:{...who(),room,seat:me.seat?.id||''}).then(d=>{if(d?.pid)MYPID=d.pid;
  // Away long enough to lose the place, and the bar has filled up since.
  if(d?.full&&JOINED&&room===HALL){PACKED.add(room);leave()}})}
// A bar holds 20 fans. The server is asked before anyone walks in; when it
// cannot be reached the door stays open, since nobody else can see you then.
async function holdPlace(h){
  if(!LEADERBOARD_URL)return true;walking=true;const d=await lbPost('lounge-here',{...who(),room:h,seat:''});walking=false;if(d?.pid)MYPID=d.pid;
  if(!d?.full){PACKED.delete(h);hereAt=Date.now();return true}PACKED.add(h);return false}
// The bar to offer instead: the busiest one with room, your own first when all are quiet.
const otherBar=()=>{const fans=new Map();REGS.forEach(r=>{if(r)fans.set(r.room||'',(fans.get(r.room||'')||0)+1)});return roomOrder(['',...halls()].filter(h=>!PACKED.has(h)),fans,new Set(),myHall())[0]};
const myHall=()=>LEAGUE_OF.get(String(g_(()=>gameConference({name:me.team}))||'').toLowerCase());
// To another bar, if it has room. True once you are there.
async function walkTo(h){
  if(walking)return false;if(JOINED&&!await holdPlace(h)){if($$('rooms').hidden)show('rooms');else drawRooms();const say=`The ${hallName(h)} bar is full right now.`;$$('roomsNote').textContent=say;store.set('room',HALL);return false}
  store.set('room',h);show(null);if(h!==HALL)enter(h,true);return true}
function tookSeat(s){tell('You sat down. '+zoneName(s.z)+'.');clearTimeout(seatTimer);seatTimer=setTimeout(()=>{if(me.seat===s)here()},2000)}
async function join(){
  if(JOINED||walking)return;const go=$$('joinGo');
  if(PACKED.has(HALL)){const h=otherBar();if(h==null)return show('rooms');store.set('room',h);enter(h)}
  go.disabled=true;const room=await holdPlace(HALL);go.disabled=false;if(!room)return drawJoin();
  JOINED=true;LoungePlay.enter(HALL);touchedAt=Date.now();root.classList.remove('out');$$('join').hidden=true;people=crowd();chatAt=0;setSide(store.get('side')!=='off');drawSide();drawChat();wake();cv.focus({preventScroll:true});tell(`You joined the ${hallName(HALL)} Lounge.`)}
function leave(){
  if(!JOINED)return;here(true);JOINED=false;LoungePlay.enter(null);if(MODE==='locker')openLocker(false);showFan(null);showRing(false);enter(HALL);root.classList.add('out');$$('join').hidden=false;drawJoin();size();kick();if(active())$$('joinGo').focus({preventScroll:true})}
const an=n=>/^(8\d?|11|18)$/.test(String(n))?'an':'a';
// The question at the door, about whatever the big screen shows.
function doorLine(x){
  const over=x.state==='FINAL',soon=x.state==='NEXT UP',by=Math.abs(x.hs-x.as),n=Math.round(x.pct);
  return [x.pick?`The model ${soon?'gives':'gave'} ${school(x.pick)} ${an(n)} ${n}% chance.`:'',
    !over?(soon?'Who do you have?':'How do you see it ending?'):x.pick&&!x.hit||!by?'Did you see that coming?':`Did you see ${an(by)} ${by}\u2011point win coming?`].filter(Boolean)}
// What else is on, as many as the panel has room for: finals first after a game,
// the next games first before one, and the other kind under them.
function doorMore(){
  const x=GAME,same=(h,a)=>x&&bbNameMatches(h,x.home)&&bbNameMatches(a,x.away),now=Date.now();
  const past=()=>PAST.filter(p=>!same(p.home,p.away)).map(p=>[[p.away,p.as,p.hs],[p.home,p.hs,p.as]].sort((a,b)=>b[1]-a[1]).map(([n,v,o])=>[n,String(v),v<o]));
  const next=()=>(g_(()=>MATCHDAY_ENGINE_PICKS)||[]).filter(p=>p.sport===(currentSportKey()==='ncaam'?'ncaam':'ncaaf')&&Date.parse(p.kickoff)>now&&!same(p.home,p.away)&&(!HALL||inHall({home:p.home,away:p.away,at:Date.parse(p.kickoff)})))
    .sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff)).slice(0,10).map(p=>{const[day,...at]=spotWhen(p.kickoff).split(' ');return[[p.away,day,false],[p.home,at.slice(0,2).join(' '),false]]});
  const a=['More finals',past],b=['Coming up',next];
  return (x&&x.state!=='FINAL'?[b,a]:[a,b]).map(([name,list])=>[name,list()]).filter(([,l])=>l.length)}
let DOOR='';
function drawJoin(){
  if(!root||JOINED)return;
  const n=regulars.length,at=HALL?`in the ${hallName(HALL)} room`:'inside';
  const full=PACKED.has(HALL),other=full?otherBar():null;$$('joinGo').textContent=!full?'Join Lounge':other==null?'Pick a bar':`Go to ${hallName(other)}`;
  $$('joinWho').textContent=full?(other==null&&halls().length?'Every bar is full right now. Try again soon.':`The ${hallName(HALL)} bar is full right now.`):(REG_STATE==='ok'?(n?`${n} ${n===1?'fan':'fans'} ${at}. `:`Nobody ${at} yet. `):'')+(HIDDEN||PRIVATE?'Other fans cannot see you.':'Fans see you once you join.');
  const x=GAME,m=screenMatch(),over=x?.state==='FINAL',num=x&&x.hs!=null,home=num&&x.hs>=x.as,more=doorMore(),high=$$('joinMore').clientHeight-32;
  const see=$$('joinSee');see.hidden=!m;see.textContent=pickable(m)?'Make your pick':'See the matchup';
  const key=JSON.stringify([x,more,high]);if(key===DOOR)return;DOOR=key;
  const top=$$('joinGame'),list=$$('joinList');top.textContent='';list.textContent='';
  if(!x)top.append(el('p','lgText','The next slate goes up here.'));
  else{
    const when=(over?'Final, ':x.state==='LIVE'?'Live, ':'')+gameWhen(x),line=el('div','lgJoinLine');
    line.append(el('b','',num?(home?[[x.home,x.hs],[x.away,x.as]]:[[x.away,x.as],[x.home,x.hs]]).map(([t,v])=>`${school(t)} ${v}`).join(', '):`${school(x.away)} at ${school(x.home)}`),el('span','',over?'Final':gameWhen(x)));
    const rows=[[x.away,x.as,x.hs],[x.home,x.hs,x.as]].map(([t,v,o])=>{const r=teamRow(x,t,v);if(over&&v<o)r.classList.add('lost');return r});
    const ask=el('p','lgText');doorLine(x).forEach((t,i)=>{if(i)ask.append(el('br'));ask.append(t)});
    top.append(line,el('p','lgWhen',when),...rows,ask)}
  // Each game takes 64 pixels of height and a heading 30; stop when the panel is full.
  let left=high;
  more.forEach(([name,games])=>{if(left<30+64)return;left-=30;list.append(el('li','lgLabel',name));
    games.slice(0,Math.floor(left/64)).forEach(rows=>{left-=64;const li=el('li','lgDoorGame');
      rows.forEach(([t,v,low])=>{const c=teamCols(t)||HOUSE,r=el('div','lgDoorRow'+(low?' lost':'')+(/^\d+$/.test(v)?'':' when')),d=el('i','lgChip',teamColors(t)?.abbr||school(t).slice(0,3).toUpperCase());d.style.background=c[0];d.style.color=c[1];r.append(d,el('b','',school(t)),el('span','',v));li.append(r)});list.append(li)})});
  $$('joinMore').classList.toggle('none',!list.children.length)}
function presence(){
  if(!JOINED){if(active()&&Date.now()-regsAt>30000&&Date.now()-touchedAt<120000)loadRegs();return}
  if(VIEW!=='lounge'||Date.now()-touchedAt>(document.hidden?600000:1800000))return leave();
  if(Date.now()-hereAt>60000)here();if(active()&&Date.now()-regsAt>30000)loadRegs()}
function loadRegs(){
  if(!LEADERBOARD_URL||regsBusy)return;regsBusy=true;regsAt=Date.now();
  fetch(LEADERBOARD_URL+'?action=lounge').then(r=>r.json()).then(d=>{if(!d?.ok)throw 0;const was=REG_STATE;REG_STATE='ok';REGS=d.regulars||[];PACKED=new Set(d.full||[]);if(syncRegulars()||was!=='ok'){drawSide();kick()}}).catch(()=>{if(REG_STATE!=='ok'){REG_STATE='failed';drawSide()}}).finally(()=>{regsBusy=false;drawJoin()})}
function wear(look){me.look={...look};pup=look.pet!=='none'?{...(pup||{x:me.x+.7,y:me.y+.3,dir:0,path:[],seat:null,ph:2}),coat:look.pet}:null;if(pup&&blocked(pup.x,pup.y)){pup.x=me.x;pup.y=me.y}}
function seatRegulars(){regulars.forEach(p=>{if(p.seat)p.seat.by=null});regulars=[];syncRegulars()}
// Bring the room in step with the list: out with whoever left or moved, in with
// whoever is new. Everyone else stays exactly as they are.
function syncRegulars(){
  const mine=g_(()=>myProfileId()),want=REGS.filter(r=>r&&r.pid!==mine&&r.pid!==MYPID&&(r.room||'')===HALL).slice(0,20),had=regulars.length;let changed=0;
  regulars=regulars.filter(p=>{const r=want.find(r=>r.pid===p.pid);if(r&&(!r.seat||r.seat===p.at))return true;if(p.seat)p.seat.by=null;changed++;return false});
  want.forEach(r=>{if(!regulars.some(p=>p.pid===r.pid)&&seatOne(r))changed++});people=crowd();return changed>0||had!==regulars.length}
function seatOne(r){
  const s=SEATS.find(s=>s.id===r.seat&&!s.by)||SEATS.find(s=>s.z===String(r.seat).split(':')[0]&&!s.by)||SEATS.find(s=>!s.by&&s.z!==me.seat?.z)||SEATS.find(s=>!s.by);if(!s)return null;
  const p=mk(r.name,r.team,{pid:r.pid,at:r.seat,look:cleanLook(r.look)||looksFor(r.pid)});s.by=p;p.seat=s;p.x=s.x;p.y=s.y;p.dir=s.dir;
  if(p.look.pet!=='none'){const q=[[.62,.1],[-.62,.1],[.1,.62],[.1,-.62]].find(o=>!blocked(s.x+o[0],s.y+o[1]));if(q)p.pal={x:s.x+q[0],y:s.y+q[1],dir:0,path:[],coat:p.look.pet,team:p.team,ph:p.ph}}
  regulars.push(p);return p}
// Walk into another room: its own look, screen, results, flags and fans.
function enter(h,say){
  HALL=h;if(me.seat){me.seat.by=null;me.seat=null}clearTimeout(seatTimer);me.path=[];me.then=null;setBar();[me.x,me.y]=BAR?BAR.door:[14.4,10.5];me.dir=1;if(pup){pup.x=me.x;pup.y=me.y;pup.path=[]}
  MSGS=[];MSGS_STATE='loading';chatAt=0;wordAt=Date.now();UNREAD=0;MSG_OPEN='';me.say=null;ORDERS=[];if(root){fed();show(null);chatNote('');drawChat()}zone='';PANE='game';GAME=bigGame();PAST=pastResults();redress();if(BAR)setUpBar();else arrange();seatRegulars();dirty=true;if(!root)return;
  showFan(null);$$('door').textContent='Room: '+hallName(h);drawSide();kick();drawJoin();if(JOINED){here();LoungePlay.enter(HALL)}if(say&&JOINED)tell(`You walked into the ${hallName(h)} Lounge.`)}
// Rooms with fans in them come first, the fullest at the top, then your own
// conference, then rooms with a game on. You are not counted in your own room.
const roomOrder=(list,fans,live,home)=>[...list].sort((a,b)=>(fans.get(b)||0)-(fans.get(a)||0)||(b===home)-(a===home)||live.has(b)-live.has(a));
const roomNote=(here,live,n)=>[here&&'You are here',live&&'Live game',n&&`${n} ${here?'other ':''}${n===1?'fan':'fans'}`].filter(Boolean).join(' \u00b7 ');
function drawRooms(){
  const box=$$('roomList'),fans=new Map(),on=new Set(),mine=g_(()=>myProfileId()),home=myHall();box.textContent='';$$('roomsNote').textContent='';
  REGS.forEach(r=>{if(r&&r.pid!==mine&&r.pid!==MYPID)fans.set(r.room||'',(fans.get(r.room||'')||0)+1)});
  (g_(()=>DATA.matches)||[]).forEach(m=>{const L=liveScore(m);if(L&&!L.final){on.add('');sidesOf({home:m.home?.name,away:m.away?.name},m).forEach(k=>on.add(k))}});
  box.style.setProperty('--across',halls().length%4?5:4); // whole rows: 10 football bars, 32 in basketball
  ['',...roomOrder(halls(),fans,on,home)].forEach(h=>{const n=fans.get(h)||0,here=h===HALL&&JOINED,full=PACKED.has(h)&&!here,b=btn('lgRoom'+(full?' full':''),'',()=>{if(full)$$('roomsNote').textContent=`The ${hallName(h)} bar is full right now.`;else if(here)show(null);else walkTo(h)});if(full)b.setAttribute('aria-disabled','true');
    const pic=el('img'),f=box.children.length?'assets/lounge/'+(BAKED[h]||BAKED['']).file+'-tile.webp':'assets/welcome/lounge-room.webp';pic.alt='';pic.loading='lazy';pic.src=typeof matchdayAsset==='function'?matchdayAsset(f):f;b.setAttribute('aria-pressed',String(h===HALL));const cap=el('div');cap.append(el('b','',hallName(h)),el('span','',full?'Full':roomNote(here,on.has(h),n)));b.append(pic,cap);if(on.has(h)||n)b.classList.add('live');box.append(b)})}
let loadedAt=0;
// Called on a timer, and by paintLiveScores() whenever the live board changes.
function refreshGame(){const h=hallNow();if(!JOINED&&h!==HALL)return enter(h);if(!JOINED&&PACKED.has(h))drawJoin();const p=pastResults();if(JSON.stringify(p)!==JSON.stringify(PAST)){PAST=p;kick();if(root&&PANE==='past'&&$$('panel').querySelector('.lgPast'))drawSide()}
  const x=bigGame(),was=GAME;if(JSON.stringify(x)===JSON.stringify(was))return;GAME=x;redress();kick();if(!root)return;drawSide();drawJoin();if(x&&was&&x.home===was.home&&x.hs!=null&&(x.hs!==was.hs||x.as!==was.as))act('Cheer',sully)}
async function load(){
  if(!JOINED)enter(hallNow());
  if(!LEADERBOARD_URL||Date.now()-loadedAt<60000){drawSide();return}loadedAt=Date.now();
  const again=()=>{dirty=true;drawSide();kick()};
  loadRegs();
  // The server ranks the fans; this keeps its order.
  fetchLeaderboard('all').then(b=>{LEADERS=(b||[]).filter(r=>r.qualified).slice(0,8).map(r=>({name:r.name||r.handle,pid:r.pid,hits:r.hits,graded:r.graded}));again()});
  loadPlayers().then(()=>{const n=new Map();(PLAYERS||[]).forEach(p=>{if(p.team)n.set(p.team,(n.get(p.team)||0)+1)});PENNANTS=[...n].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,4).map(x=>x[0]);again()});
  const d=await lbPost('lounge-mine',who());
  if(d?.ok){HIDDEN=!!d.hidden;PRIVATE=!!d.private;LEVEL=d.level||null;me.team=d.team;const l=cleanLook(d.look);if(l){SAVED=l;wear(l);store.set('look',JSON.stringify(l))}if(MODE==='locker')drawLocker();again()}}
/* ---------- the locker room ---------- */
const level=()=>Number(LEVEL?.level)||0;
const lockOf=(k,v)=>{const r=LOUNGE_UNLOCKS[k+':'+v];return r&&r.level>level()&&!(SAVED&&SAVED[k]===v)?r.level:0};
// What each tab holds, top to bottom: s: a group of sliders, c: colours, t: tiles.
const TABS=[['body','Body',['presets','s:body','c:skin'],0],['head','Head',['t:headsh','s:head'],0],['eyes','Eyes',['c:eyec','t:eyesh','s:eyes'],0],['brows','Brows',['c:browc','t:browsh'],0],['nose','Nose',['t:nosesh','s:nose'],0],['mouth','Mouth',['c:mouthc','t:mouthsh','s:mouth'],0],['hair','Hair',['c:hair','t:style'],0],['beard','Beard',['c:beardc','t:beard'],0],
 ['top','Tops',['num','c:topc','c:trimc','t:kit'],1],['legs','Bottoms',['c:legc','t:legs'],1],['shoes','Shoes',['c:shoec','t:shoes'],1],['hat','Hats',['c:hatc','t:hat'],1],
 ['hold','In hand',['t:hold'],2],['paint','Face paint',['c:paintc','t:paint'],2],['neck','Neck',['c:neckc','t:neck'],2],['back','Back',['c:backc','t:back'],2],['eyew','Glasses',['c:eyewc','t:eyew'],2],['ears','Ears',['c:earsc','t:ears'],2],
 ['pet','Pets',['t:pet'],3],['card','Fan card',['card'],3]];
const GROUPS=['You','Clothes','Game day gear','Pets and card'];
// The tab each group was last on, so going back finds your place.
const LAST=['body','top','hold','pet'];
// A colour row waits until there is something to colour.
const COLOURS={eyewc:'eyew',paintc:'paint',earsc:'ears',neckc:'neck',backc:'back',hatc:'hat',beardc:'beard',browc:'browsh'};
const NAMES={hold:'In your hand',style:'Haircut',hat:'Hat',kit:'Top',headsh:'Head shape',skin:'Skin',eyec:'Eye color',hair:'Hair color',beard:'Facial hair',beardc:'Beard color',eyesh:'Eye shape',browsh:'Eyebrows',browc:'Eyebrow color',nosesh:'Nose',mouthsh:'Mouth shape',mouthc:'Lip color',eyewc:'Glasses color',paintc:'Paint color',earsc:'Ear color',neckc:'Neck color',backc:'Back color',cardbg:'Background',cardc:'Card color',pose:'Pose',hatc:'Hat color',topc:'Main color',trimc:'Trim color',legc:'Color',legs:'Bottoms',shoec:'Shoe color',shoes:'Shoes',eyew:'Glasses',paint:'Face paint',ears:'Ears',neck:'Neck',back:'Back'};
const SLIDERS={
 body:[['tall','Height','Short','Tall'],['weight','Weight','Slim','Heavy'],['muscle','Muscle','Lean','Buff'],['shoulder','Shoulders','Narrow','Broad'],['arms','Arms','Short','Long'],['legs','Legs','Short','Long']],
 head:[['hsize','Head size','Tiny','Huge'],['hwide','Width','Narrow','Wide'],['hlong','Length','Short','Long'],['jaw','Jaw and cheeks','Pointed','Full'],['neck','Head position','Low','High'],['ears','Ears','Small','Big']],
 eyes:[['eyes','Eye size','Small','Big'],['gap','Eye spacing','Close','Apart'],['eyey','Eye position','Low','High'],['brow','Eyebrows','Thin','Thick']],
 mouth:[['mouth','Mouth size','Small','Wide']],nose:[['nose','Nose size','Small','Big']]};
// Body and head together, in slider order; the face keeps its own settings.
const PRESETS=[['Regular','555555555555'],['Slim','534455455455'],['Athletic','676755555555'],['Buff','695855565555'],['Stocky','367644566655'],['Big','669655566755'],['Tall','945566455555'],['Short','254544555555']];
let TRY=null,TAB='body',TURN=0,SAVING=false;
const picOf=(look,back=false,em='')=>sprite({...me,look,seat:null},back,false,false,0,em,false);
function paintBig(){
  const c=$$('big'),cw=c.clientWidth,ch=c.clientHeight;if(!cw||!ch)return;
  // Painted at the shape it is shown in. The scale only changes for a figure too
  // big for the frame, so Height reads as height.
  const has=TRY.pet!=='none',p=picOf(TRY,TURN===1),d=has&&dogPic(0,true,TRY.pet,teamCols(me.team)||HOUSE),u=Math.max(2,Math.floor(Math.min(ch/Math.max(92,p.ch+12),cw/Math.max(has?88:62,p.cw+(has?d.cw+10:8)))*2)),w=c.width=Math.round(cw*2),h=c.height=Math.round(ch*2),q=c.getContext('2d');q.imageSmoothingEnabled=false;
  const U=w/u,V=h/u,R=(x,y,a,b,k)=>{q.fillStyle=k;q.fillRect(Math.round(x*u),Math.round(y*u),Math.ceil(a*u),Math.ceil(b*u))},n=Math.max(2,Math.round(U/22)),L=U/n;
  R(0,0,U,V,'#2a1c14');for(let i=0;i<n;i++){const x=i*L;R(x+.7,4,L-1.4,V-22,'#6a4a34');R(x+.7,4,L-1.4,1,'#8a6446');R(x+.7,4,1,V-22,'#7a563c');R(x+L-1.6,4,1,V-22,'#3d2a1e');[10,13,16].forEach(y=>R(x+L/2-5,y,10,1,'#3d2a1e'));R(x+L-5,V/2,2,6,'#d9a834')}
  R(0,V-18,U,18,'#4a2e1c');R(0,V-18,U,1,'#6b4226');for(let i=0;i<n;i++)R((i+.5)*L,V-17,1,17,'#38220f');
  const x=Math.round(U/2-(has?(d.cw+3)/2:0)),s=Math.min(17,p.cw/2);R(x-s,V-8,s*2,2,'#2c1a10');blit(q,p,x*u,(V-6)*u,u);
  if(has){const X=x+p.cw-p.fx+3;R(X+4,V-7,d.cw-8,2,'#2c1a10');blit(q,d,(X+d.fx)*u,(V-5)*u,u)}}
let painting=0;const repaint=()=>{if(!painting)painting=requestAnimationFrame(()=>{painting=0;if(TRY)paintBig()})};
function tile(k,v){
  const lock=lockOf(k,v),b=btn('lgTile','',()=>{TRY={...TRY,[k]:v};TURN=k==='back'&&v!=='none'?1:0;drawLocker()});b.dataset.key=k+':'+v;b.setAttribute('aria-pressed',String(TRY[k]===v));if(lock)b.classList.add('locked');
  const c=el('canvas');c.width=c.height=168;c.setAttribute('aria-hidden','true');const q=c.getContext('2d');
  // Each tile frames the part it changes.
  if(k==='cardbg'){const w=cardStrip({...me,look:{...TRY,cardbg:v}});c.width=w.width;c.height=w.height;c.classList.add('strip');q.drawImage(w,0,0)}
  else if(k==='pose'){const p=picOf({...TRY,pet:'none',shape:TRY.shape},false,POSES[v]),m=p.fx+p.x0;framed(c,p,m-27,Math.min(p.head[1]-6,p.sy-28),m+27,p.sy+20)}
  else if(k==='pet'){if(v!=='none'){const d=dogPic(0,false,v,teamCols(me.team)||HOUSE);q.imageSmoothingEnabled=false;const n=Math.min(3,Math.floor(164/Math.max(d.cw,d.ch)));blit(q,d,84+(d.fx-d.cw/2)*n,84+(d.fy-d.ch/2)*n,n)}else{q.fillStyle='#3c4a24';q.fillRect(68,82,32,5)}}
  else{const p=picOf({...TRY,...(k==='legs'||k==='shoes'?{}:{pet:'none'}),[k]:v},k==='back'),[x0,y0,x1,y1]=p.head,m=p.fx+p.x0,f=p.fy+p.y0;
   if(k==='legs')framed(c,p,m-20,p.hip-6,m+20,f+2);else if(k==='shoes')framed(c,p,m-13,f-20,m+13,f+2);else if(['eyesh','browsh','mouthsh','nosesh'].includes(k))framed(c,p,(x0+x1)/2-8.5,y1-13.5,(x0+x1)/2+8.5,y1+3);
   else if(k==='hold')framed(c,p,m-32,p.sy-2,m+20,p.hip+28);
   else if(['kit','neck','back'].includes(k))framed(c,p,m-24,p.sy-2,m+18,p.hip+16);
   else{const t=Math.min(y0,k==='hat'||k==='style'?p.y0:y0);framed(c,p,Math.min(x0,m-9)-3,t-2,Math.max(x1,m+9)+3,y1+5)}}
  b.append(c,el('b','',LOOKS[k][v]),el('small','',lock?'Level '+lock:TRY[k]===v?'Wearing':''));if(lock)b.setAttribute('aria-label',`${LOOKS[k][v]}, unlocks at level ${lock}. Try it on.`);return b}
function tiles(k){const f=el('section','lgGroup');if(NAMES[k])f.append(el('h4','lgLabel',NAMES[k]));const g=el('div','lgTiles'),l=Object.keys(LOOKS[k]);l.sort((a,b)=>(LOUNGE_UNLOCKS[k+':'+a]?.level||0)-(LOUNGE_UNLOCKS[k+':'+b]?.level||0));const n=l.length;g.style.setProperty('--n',[6,5,4,3].find(c=>n%c===0)||6);g.style.setProperty('--p',[3,4].find(c=>n%c===0)||3);g.dataset.n=n;l.forEach(v=>g.append(tile(k,v)));f.append(g);return f}
function swatches(k){
  const f=el('fieldset','lgSwatches'),[c1,c2]=cols(me),auto={hatc:PLAIN_HAT[TRY.hat]||c1,topc:PLAIN_TOP[TRY.kit]||c1,trimc:c2,legc:PLAIN_LEGS[TRY.legs]||c1,shoec:PLAIN_SHOES[TRY.shoes]||c1,beardc:HR[TRY.hair],browc:sh(HR[TRY.hair],-.38),mouthc:sh(SK[TRY.skin],-.5),eyewc:'#1d2029',paintc:c1,earsc:TRY.ears==='hoops'?'#f5c744':c1,neckc:TRY.neck==='chain'?'#e6b030':c1,backc:TRY.back==='wings'?'#eef2f9':c2,cardc:c1}[k];f.append(el('legend','lgLabel',NAMES[k]));
  const TONES=[10,1,2,11,3,12,13,4,5,14,6,15,7,8,9];(k==='skin'?TONES.map(String):Object.keys(LOOKS[k])).forEach(v=>{const b=btn('lgSwatch','',()=>{TRY={...TRY,[k]:v};drawLocker()});b.dataset.key=k+':'+v;b.style.setProperty('--c',v==='auto'?auto:v==='team'?c1:v==='trim'?c2:({hair:HR,beardc:HR,browc:HR,skin:SK,eyec:EY}[k]||PAL)[v]);if(v==='auto')b.classList.add('auto');b.setAttribute('aria-label',LOOKS[k][v]);b.title=LOOKS[k][v];b.setAttribute('aria-pressed',String(TRY[k]===v));f.append(b)});return f}
const setShape=(i,n)=>{TRY={...TRY,shape:TRY.shape.slice(0,i)+n.toString(11)+TRY.shape.slice(i+1)}};
function sliders(k){
  const f=el('div','lgSliders');SLIDERS[k].forEach(([id,name,lo,hi])=>{const i=SHAPE_KEYS.indexOf(id),l=el('label','lgSlider'),r=el('input'),e=el('span','lgEnds');r.type='range';r.min=0;r.max=10;r.step=1;r.value=parseInt(TRY.shape[i],11);r.dataset.key='shape:'+id;
   const say=()=>{const n=r.value-5;r.setAttribute('aria-valuetext',n?`${n<0?lo:hi} ${Math.abs(n)}`:'Middle');r.style.setProperty('--at',r.value*10+'%')};say();r.addEventListener('input',()=>{setShape(i,Number(r.value));say();repaint();saveState();markPreset()});
   e.append(el('span','',lo),el('span','',hi));l.append(el('b','',name),r,e);f.append(l)});return f}
const markPreset=()=>root.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(TRY.shape.startsWith(b.dataset.preset))));
function presets(){const f=el('div','lgPresets');PRESETS.forEach(([n,s])=>{const b=btn('lgBtn',n,()=>{TRY={...TRY,shape:s+TRY.shape.slice(12)};drawLocker()});b.dataset.preset=s;b.dataset.key='preset:'+n;b.setAttribute('aria-pressed',String(TRY.shape.startsWith(s)));f.append(b)});return f}
function numberRow(){const r=el('label','lgNum','Number'),i=el('input');i.type='number';i.min=0;i.max=99;i.value=TRY.num;i.dataset.key='num';i.addEventListener('input',()=>{const n=Number(i.value);const ok=i.value!==''&&Number.isInteger(n)&&n>=0&&n<=99&&!NUMBERS_OFF.includes(n);i.setAttribute('aria-invalid',String(!ok));if(ok){TRY={...TRY,num:n};paintBig();$$('lbox').querySelectorAll('.lgTile').forEach(b=>b.replaceWith(tile(...b.dataset.key.split(':'))));saveState()}else saveState('Pick another number from 0 to 99.')});r.append(i);const line=el('div','lgNumRow');line.append(r,btn('lgLink','Change your team',()=>openMyProfile()));return line}
// Anything you own, in any shape. Extras stay rare so most rolls look like a fan.
function shuffleLook(){
  const any=l=>l[Math.random()*l.length|0],own=k=>Object.keys(LOOKS[k]).filter(v=>!lockOf(k,v)),o={...TRY};LOOK_KEYS.forEach(k=>{const l=own(k);if(k==='pet'||/^card|^pose/.test(k))return;o[k]=k==='skin'?any(l.filter(v=>v<7||v>9)):['eyew','paint','ears','neck','back','beard'].includes(k)&&Math.random()<.65?'none':/c$/.test(k)&&k!=='eyec'&&Math.random()<.5?'auto':any(l)});
  o.shape=SHAPE_KEYS.map(()=>Math.max(0,Math.min(10,Math.round(5+(Math.random()+Math.random()-1)*5))).toString(11)).join('');TRY=o;TURN=0;drawLocker()}
function drawLocker(){
  const focus=document.activeElement?.dataset?.key,box=$$('lbox'),kept=box.dataset.tab===TAB?box.scrollTop:0;
  paintBig();$$('lname').textContent=myName();$$('lteam').textContent=me.team||'No team picked';
  $$('llevel').textContent='Level '+level();
  const nextAt=Math.min(...Object.values(LOUNGE_UNLOCKS).map(r=>r.level).filter(n=>n>level()));
  $$('lnext').textContent=Number.isFinite(nextAt)?`Level ${nextAt}: `+Object.keys(LOUNGE_UNLOCKS).filter(k=>LOUNGE_UNLOCKS[k].level===nextAt).map(k=>{const[a,b]=k.split(':');return LOOKS[a][b]}).join(', '):'Everything is unlocked';
  const G=TABS.find(t=>t[0]===TAB)[3];LAST[G]=TAB;$$('ltabs').querySelectorAll('.lgTab').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.key==='tab:'+TAB));b.hidden=Number(b.dataset.group)!==G});$$('lgroups').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===G)));
  box.dataset.tab=TAB;box.replaceChildren(...TABS.find(t=>t[0]===TAB)[2].map(x=>{const[a,b]=x.split(':');return a==='s'?sliders(b):a==='c'?(COLOURS[b]&&TRY[COLOURS[b]]==='none'?'':swatches(b)):a==='card'?cardEditor():a==='t'?tiles(b):a==='num'?numberRow():presets()}).filter(Boolean));box.scrollTop=kept;
  saveState();if(focus)root.querySelector(`[data-key="${focus}"]`)?.focus({preventScroll:true})}
/* the card other fans see: a picture strip, a colour and what it tells */
const POSES={stand:'',cheer:'Cheer',wave:'Wave',toast:'Raise a glass',five:'High five',groan:'Groan'},SHOWN=[['bio','Description'],['team','Team'],['picks',"Pick 'Em"],['since','Fan since'],['seen',''],['badges','Badges']];
const shows=(look,k)=>look.show[SHOW_KEYS.indexOf(k)]==='1';
const cardColour=f=>{const[c1,c2]=cols(f),k=f.look.cardc;return k==='auto'||k==='team'?c1:k==='trim'?c2:PAL[k]};
function cardStrip(f){
  const c=el('canvas','lgStrip'),w=c.width=504,h=c.height=208,q=c.getContext('2d'),[c1,c2]=cols(f),k=cardColour(f),t=f.look.cardbg,s=4,R=(x,y,a,b,z)=>{q.fillStyle=z;q.fillRect(Math.round(x)*s,Math.round(y)*s,Math.ceil(a)*s,Math.ceil(b)*s)},W=w/s,H=h/s;c.setAttribute('aria-hidden','true');q.imageSmoothingEnabled=false;
  R(0,0,W,H,k);
  if(t==='plain'){R(0,0,W,H,sh(k,-.2));R(0,H-6,W,6,sh(k,-.45))}
  if(t==='stripes')for(let y=0;y<H;y++)for(let x=0;x<W;x++){const n=((x+y)%24+24)%24;R(x,y,1,1,n<12?sh(k,-.15):n<16?(k===c2?c1:c2):sh(k,-.35))}
  if(t==='stadium'){R(0,0,W,H,sh(k,-.6));for(let y=8;y<34;y+=3)for(let x=(y%2)*2;x<W;x+=4)R(x,y,2,2,[c1,c2,'#eceae2',sh(k,-.3)][(x*7+y*5)%4]);[[10,2],[W-22,2]].forEach(([x,y])=>{R(x,y,12,4,'#fff6d8');R(x+5,y+4,2,5,'#2a2c36')});R(0,34,W,2,'#eceae2');R(0,36,W,H,'#2f7d4a');for(let x=0;x<W;x+=14)R(x,36,7,H,'#35894f');for(let x=6;x<W;x+=14)R(x,44,1,H,'#d8e8d8')}
  if(t==='court'){for(let y=0;y<H;y++)R(0,y,W,1,y<30?sh(k,-.55):(y%5===0?'#b07a42':'#c98f52'));for(let x=0;x<W;x+=18)R(x+(x%4),30,1,H,'#b07a42');R(0,29,W,2,sh(k,-.1));R(W/2-13,3,26,16,'#eceae2');R(W/2-12,4,24,14,sh(k,-.4));R(W/2-5,9,10,8,'#eceae2');R(W/2-4,10,8,6,sh(k,-.4));R(W/2-5,18,10,2,'#e8812c')}
  if(t==='sunset'){['#3b2a5c','#6b3a72','#a84a72','#d9645c','#f08a4b','#f7b55a'].forEach((z,i)=>R(0,i*6,W,7,z));for(let y=-9;y<=9;y++){const n=Math.sqrt(81-y*y);R(W*.76-n,28+y,n*2,1,'#ffe39a')}R(0,36,W,H,sh(k,-.5));for(let x=0;x<W;x+=9)R(x,36-[3,6,4,8,5][x/9%5],7,10,sh(k,-.62))}
  if(t==='night'){for(let y=0;y<H;y++)R(0,y,W,1,sh(k,-.78+y/H*.3));for(let i=0;i<60;i++)R((i*37)%W,(i*23)%38,1,1,i%4?'#c9d3ee':'#ffffff');for(let y=-6;y<=6;y++){const n=Math.sqrt(36-y*y);R(18-n,12+y,n*2,1,'#f4efd8')}for(let y=-5;y<=5;y++){const n=Math.sqrt(25-y*y);R(21-n,10+y,n*2,1,sh(k,-.74))}R(0,44,W,H,sh(k,-.85))}
  if(t==='lockers')for(let x=0;x<W;x+=18){R(x,0,18,H,sh(k,-.5));R(x+1,2,16,H-8,sh(k,-.25));R(x+1,2,16,1,k);[8,11,14].forEach(y=>R(x+5,y,8,1,sh(k,-.55)));R(x+13,26,2,5,'#eceae2');R(0,H-6,W,6,'#4a2e1c')}
  if(t==='pennants'){R(0,0,W,H,sh(k,-.45));for(let y=0;y<H;y+=8)R(0,y,W,1,sh(k,-.55));[4,22].forEach((y,n)=>{R(0,y,W,1,'#eceae2');for(let x=2+n*8,i=0;x<W;x+=16,i++)for(let j=0;j<11;j++)R(x+j*.55,y+1+j,12-j*1.1,1,(i%2?c1:c2))})}
  const p=sprite({...f,seat:null},false,false,false,0,POSES[f.look.pose],false),[x0,y0,x1]=p.head,u=Math.max(1.5,Math.min(3,Math.floor(h/Math.max(62,p.sy-p.y0+14)*2)/2)),m=p.fx+p.x0;blit(q,p,w/2,(p.fy+4)*u,u);return c}
// The card's contents, the same for a fan in the room and for the preview.
function cardParts(f,p){
  const st=p?.stats,lvl=st?.level?.level,L=f.look,top=el('div','lgFanTop'),who=el('div'),out=[cardStrip(f),top];top.innerHTML=profileAvatarHTML(p||{name:f.name,pid:f.pid},'md');
  who.append(el('b','lgFanName',p?.name||f.name));if(lvl!=null)who.append(el('small','',`${profileClassYear(lvl).name}, level ${lvl}`));top.append(who);
  const facts=el('dl','lgFacts'),fact=(k,v)=>{const r=el('div');r.append(el('dt','',k),el('dd','',v));facts.append(r)};
  if(shows(L,'team')&&(p?.team||f.team))fact('Team',homeShort(p?.team||f.team));
  if(shows(L,'picks')&&st)fact("Pick 'Em",st.graded?`${st.hits} of ${st.graded} right`:'No graded picks yet');
  if(shows(L,'since')&&p?.fanSince)fact('Fan since',String(p.fanSince));
  if(shows(L,'bio')&&p?.bio)out.push(el('p','lgFanBio',p.bio));if(facts.children.length)out.push(facts);
  const on=shows(L,'badges')&&p&&!p.badgesOff&&st?profileShownBadges(st).slice(0,5):[];
  if(on.length){const l=el('div','lgBadges');l.innerHTML=on.map(id=>profileBadgeImg(id,PROFILE_BADGES[id].name)).join('');out.push(l)}
  return out}
let MINE=null,mineAsked=false;
function cardEditor(){
  const g=el('div','lgCardEdit'),pre=el('div','lgFanCard still'),side=el('div','lgCardOpts');if(!mineAsked){mineAsked=true;lbPost('profile-mine',who()).then(d=>{MINE=d?.profile||null;if(TAB==='card'&&MODE==='locker')drawLocker()})}
  pre.style.setProperty('--k',cardColour({...me,look:TRY}));pre.append(...cardParts({...me,look:TRY,name:myName()},MINE||{name:myName(),team:me.team,stats:null}));
  const f=el('fieldset','lgShows');f.append(el('legend','lgLabel','Show on my card'));SHOWN.forEach(([k,n],i)=>{if(!n)return;const l=el('label','lgShow'),c=el('input');c.type='checkbox';c.checked=TRY.show[i]==='1';c.dataset.key='show:'+k;c.addEventListener('change',()=>{TRY={...TRY,show:TRY.show.slice(0,i)+(c.checked?1:0)+TRY.show.slice(i+1)};drawLocker()});l.append(c,el('span','',n));f.append(l)});
  side.append(swatches('cardc'),tiles('cardbg'),tiles('pose'),f);g.append(pre,side);return g}
function saveState(err){
  const need=LOOK_KEYS.map(k=>[k,lockOf(k,TRY[k])]).filter(x=>x[1]),b=$$('lsave');
  b.disabled=!!err||!!need.length||SAVING||!LEADERBOARD_URL;b.textContent=SAVING?'Saving…':'Save look';
  $$('lnote').textContent=err||(need.length?need.map(([k,n])=>`${LOOKS[k][TRY[k]]} unlocks at level ${n}`).join('. ')+'.':'')}
async function saveLook(){
  SAVING=true;saveState();const look={...TRY},d=await lbPost('lounge-save',{...who(),look});SAVING=false;
  if(d?.ok){SAVED=look;wear(look);store.set('look',JSON.stringify(look));openLocker(false);tell('Look saved.')}else saveState(d?.error||'That did not save. Try again.')}
function openLocker(on){MODE=on?'locker':'room';root.classList.toggle('inLocker',on);$$('locker').hidden=!on;if(on){showRing(false);TRY={...me.look};TURN=0;drawLocker();$$('ltabs').querySelector('[aria-pressed=true]').focus({preventScroll:true})}else{drawSide();size();wake();$$(JOINED?'openLocker':'joinLocker').focus()}}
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
  const box=$$('fan'),p=FANS.get(f.pid)?.p;box.style.setProperty('--k',cardColour(f));box.replaceChildren(...cardParts(f,p));
  if(!p)box.append(el('p','lgFanBio',failed?'The rest of this profile could not load.':'Loading…'));
  const two=el('div','lgRow');two.append(btn('lgBtn main',LoungePlay.waiting(f.pid)?'High five back':'High five',()=>{showFan(null);LoungePlay.five(f.pid)}),btn('lgBtn main','Pop-a-shot',()=>{showFan(null);LoungePlay.challenge(f.pid)}));
  box.append(two,btn('lgBtn wide','View full profile',()=>openProfile(f.pid)));placeFan()}
function placeFan(){
  if(!regulars.includes(fanUp))return showFan(null);
  const box=$$('fan'),b=bodyBox(fanUp),l=b.x*sc+cx,r=(b.x+b.w)*sc+cx,w=box.offsetWidth,h=box.offsetHeight;
  const x=r+10+w<=vw-8?r+10:l-10-w>=8?l-10-w:Math.max(8,Math.min(vw-w-8,(l+r-w)/2)),y=Math.max(8,Math.min(vh-h-8,b.y*sc+cy-20));
  box.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`}
// How each one answers when you agree, and the two ways they push back.
const RETORT={
 '':["Finally, a reasonable customer.","I've heard that from every stool in here. The stool's still wrong.","Fine. Loser washes the mugs."],
 'SEC':["See, I knew your people raised you right.","Oh, sugar. That's a brave thing to say out loud in this room.","I'll let that slide, because you're new and I'm a lady."],
 'BIG TEN':["You betcha. Have a brat.","Well, that's different. Different means wrong, by the way.","I'd argue, but there's wood to chop. After that I'll argue."],
 'BIG 12':["That's what I'm talking about! Hat tip.","Partner, I've seen leads safer than that opinion, and I've seen them all blown.","Say it again in overtime."],
 'ACC':["A person of taste, at last.","An interesting view. I shall ignore it.","I'd ask you to step outside, but it's raining and I've ironed this."],
 'PAC-12':["Right? See you at one in the morning.","You'd know better if you stayed up for it.","That's fine. We're used to being underrated. It's basically our logo."],
 'BIG EAST':["Now you're talkin'! Eat something.","Get outta here. No, sit down. But get outta here.","My cousin said that once. We don't talk about my cousin."],
 'AMERICAN':["I like you. First refill's on me. They're all on me.","Keep talking. I'm writing it on the wall for the locker room.","That's what they all say, right up to kickoff."],
 'MOUNTAIN WEST':["Exactly. Now breathe.","That's the altitude talking.","Come say that at seven thousand feet."],
 'SUN BELT':["Amen, baby. Dance with me.","Ooh, you're spicy and you're wrong.","We'll see you Thursday night, then. Wear comfortable shoes."],
 'MAC':["That's right, pal. MACtion forever.","You got a better plan for a Tuesday? Didn't think so.","Go on, doubt us. It's worked great for everybody else."],
 'CUSA':["Hon, you can stay.","I've been told I'm wrong by better, and they've since changed conferences.","Bless you. Drink your coffee."],
 'A-10':["Full marks.","Show your work.","A bold thesis, poorly supported. See me after class."],
 'AMERICA EAST':["Knew you had sense. More chowder?","You'll think different after a winter here.","Say that to the bus driver."],
 'ASUN':["Yesss! Sunscreen high five.","You're so wrong you're getting a tan line from it.","I'd be mad, but look at that weather."],
 'BIG SKY':["Good. You can help with the fence.","Long way to come to be wrong.","The bear agrees with you, and he lost to us too."],
 'BIG SOUTH':["That's my baby. Eat up.","Mm. Your mouth says that, your bracket's going to say something else.","I'll forgive you by dessert."],
 'BIG WEST':["Yeah you get it. Shaka.","No stress. Wrong, but no stress.","Go look at the ocean and try again."],
 'CAA':["Welcome to the crew.","That'll get you put ashore.","I've sailed through worse takes than that one."],
 'HORIZON':["That's it. You're hired.","Tell it to the glass. We'll be up there getting the rebound.","Cute. Next."],
 'IVY LEAGUE':["Quite. I shall cite you.","That isn't an argument, it's a mood.","I have a rebuttal in three volumes. You'll want a sandwich."],
 'MAAC':["There ya go. You're family, unfortunately.","I'm telling your mother you said that.","You kiss a rosary with that mouth?"],
 'MEAC':["Say it again for the folks in the back.","I'm going to let the band answer that.","You're young. You'll learn at homecoming."],
 'MVC':["Yep.","Nope.","That's a lot of words for a turnover."],
 'NEC':["Look at you, being right on a weekday.","You hear yourself? The whole borough heard you.","Okay, big shot. Bus leaves at six. Come see."],
 'OVC':["Well ain't you the sweetest.","Honey, the river's right there. Go think about it.","I'll put that in a song. A sad one."],
 'PATRIOT':["Correct. Carry on.","Negative.","Noted, logged, and rejected."],
 'SOCON':["Pull that chair closer, friend.","The mountain heard you. It laughed.","I've got a grandfather who'd fight you over that, and he'd win."],
 'SOUTHLAND':["That's it, podna. More gumbo.","Cher, no.","You say that now. Wait till the second half in this humidity."],
 'SUMMIT':["Oh, for nice. Thank you.","Oh, that's not very kind. Or right.","We'll just let you sit outside a minute and reconsider."],
 'SWAC':["THAT'S what I'm talking about! Somebody hit the drums!","Boooo! See, even the tubas are booing.","You're lucky I already plated your food."],
 'UAC':["You're a founding member now. Grab a hammer.","Put it on the wall. We've got room.","We'll remember that in ten years."],
 'WCC':["Bless you, that's a sound basketball mind.","I'll hope for you. And for your jump shot.","Patience. You'll see it on film."]};
/* ---------- talking to the bartender ---------- */
const keeper=()=>KEEPS[ROOM.name]||KEEPS[''],keeperName=()=>keeper()[0];
const retort=()=>RETORT[ROOM.name]||RETORT[''];
const league=()=>ROOM.name?hallName(ROOM.name):'league';
// Lines come off a shuffled pile, so nothing repeats until all have been said.
const PILES=new Map();
function draw1(id,list){id=ROOM.name+'|'+id;let p=PILES.get(id);if(!p||!p.length){const last=PILES.get(id+'!');p=list.map((_,i)=>i).sort(()=>Math.random()-.5);if(p.length>1&&p[p.length-1]===last)p.reverse();PILES.set(id,p)}const i=p.pop();PILES.set(id+'!',i);return list[i]}
// Real program history: the same files the team pages show.
let LORE=null,loreAsk=null;
// The two files can spell one school two ways; the football spelling stands for both.
function oneName(f,b){const by=new Map(Object.keys(f).map(n=>[school(n),n])),o={};for(const[n,v]of Object.entries(b)){const k=f[n]?n:by.get(school(n));o[k&&!b[k]?k:n]=v}return{f,b:o}}
const lore=()=>LORE?Promise.resolve(LORE):loreAsk||(loreAsk=Promise.all(['ncaaf','ncaam'].map(k=>fetch(`team_history_${k}.json`,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null))).then(([f,b])=>{loreAsk=null;if(!f?.teams&&!b?.teams)return null;return LORE=oneName(f?.teams||{},b?.teams||{})}));
// The schools a bartender claims: this room's league, or everybody in the Matchday bar.
function ours(){const all=[...new Set([...Object.keys(LORE.f),...Object.keys(LORE.b)])];if(!HALL)return all;const t=new Set(leagueRows().find(x=>x[0]===HALL)?.[1]||[]);return all.filter(n=>t.has(n)||t.has(school(n)))}
const plus=n=>n.length<2?n.join(''):n.slice(0,-1).join(', ')+' and '+n[n.length-1];
const some=(l,n)=>[...l].sort(()=>Math.random()-.5).slice(0,n);
const POSN={QB:'quarterback',RB:'running back',HB:'halfback',FB:'fullback',WR:'wide receiver',TE:'tight end',CB:'cornerback',DB:'defensive back',E:'end',LB:'linebacker',T:'tackle'};
const score=g=>String(g.score||'').replace(/\s/g,'').replace(/-/g,'\u2013');
// Everything the files know about one school, as things a person would say.
function factsOf(n){
  const s=school(n),f=LORE.f[n]||{},b=LORE.b[n]||{},o=[];
  (f.heisman||[]).forEach(h=>o.push({n,t:`${h.year}. ${h.name}, ${s}, Heisman Trophy.${POSN[h.position]?` A ${POSN[h.position]}.`:''} I can still see it.`}));
  const ti=(f.poll_titles||[]).map(x=>x.year);
  if(ti.length)o.push({n,t:ti.length===1?`${s}, national champions in football, ${ti[0]}. One is one more than most.`:`${s} football: ${ti.length} national titles in the polls, the last one in ${Math.max(...ti)}. The first of those was ${Math.min(...ti)}.`});
  if(f.playoff?.apps)o.push({n,t:`${s} in the playoff: ${f.playoff.apps} ${f.playoff.apps===1?'trip':'trips'}, ${f.playoff.wins} ${f.playoff.wins===1?'win':'wins'}, ${f.playoff.losses} ${f.playoff.losses===1?'loss':'losses'}${f.playoff.titles?`, and ${f.playoff.titles===1?'a title':f.playoff.titles+' titles'}`:''}.`});
  if(f.bowls?.last_win&&f.bowls.wins>4)o.push({n,t:`${s} has won ${f.bowls.wins} bowl games${f.bowls.last_season?`, counting through the ${f.bowls.last_season} season`:''}. Try finding shelf space for that.`});
  (b.title_games||[]).forEach(g=>o.push({n,t:g.won?`${g.year}, the national final. ${s} ${score(g)} over ${school(g.opponent)}. Cut the nets down.`:`${g.year}, national final, ${s} and ${school(g.opponent)}. It ended ${score(g)}, the wrong way. I'm fine. I said I'm fine.`}));
  const f4=b.final4_years||[];
  if(f4.length)o.push({n,t:f4.length===1?`${s} made the Final Four in ${f4[0]}. I had the week off and I still didn't sleep.`:`${s} has been to ${f4.length} Final Fours. Last one was ${Math.max(...f4)}.`});
  if(b.tourney?.first_bid)o.push({n,t:b.tourney.bids===1?`${s} has danced once: ${b.tourney.first_bid}. You never forget your first.`:`${s} first made the NCAA tournament in ${b.tourney.first_bid}. ${b.tourney.bids} trips since the start, and I remember the shoes.`});
  return o}
// Totals for the whole room, counted from the same files.
function boasts(){
  if(!HALL)return[];const T=ours(),k=(f)=>T.reduce((a,n)=>a+f(LORE.f[n]||{},LORE.b[n]||{}),0),o=[],w=`The schools in the ${league()} today`;
  const h=k(f=>(f.heisman||[]).length),ff=k((f,b)=>(b.final4_years||[]).length),bt=k((f,b)=>(b.title_years||[]).length),bw=k(f=>f.bowls?.wins||0),nb=k((f,b)=>b.tourney?.bids||0);
  if(h>1)o.push({t:`${w} have ${h} Heisman winners between them. Go on, count the flags and do the math.`});
  if(ff>1)o.push({t:`${w} have been to ${ff} Final Fours. I've got a stool for each one.`});
  if(bt>1)o.push({t:`${bt} men's basketball national titles between the schools on that wall. That's not a wall, that's a museum.`});
  if(bw>20)o.push({t:`${w} have won ${bw} bowl games. That's a lot of oranges.`});
  if(nb>10)o.push({t:`Add up the schools on that wall and you get ${nb} NCAA tournament trips. I packed for all of them.`});return o}
// A question with one right answer, every choice taken from the record.
function question(){
  const T=ours(),pool=[],allH=[],opp=new Set();
  Object.values(LORE.f).forEach(x=>(x.heisman||[]).forEach(h=>allH.push(h)));Object.values(LORE.b).forEach(x=>(x.title_games||[]).forEach(g=>opp.add(school(g.opponent))));
  const years=(good,lo,hi)=>{const c=[];for(let y=lo;y<=hi;y++)if(!good.includes(y))c.push(y);return some(c,2).map(String)};
  T.forEach(n=>{const s=school(n),f=LORE.f[n]||{},b=LORE.b[n]||{};
    (f.heisman||[]).forEach(h=>{const x=some(allH.filter(o=>o.name!==h.name&&Math.abs(o.year-h.year)<25&&!(f.heisman||[]).some(m=>m.name===o.name)),2);if(x.length===2)pool.push({k:'h',q:`Who won the Heisman for ${s} in ${h.year}?`,a:h.name,x:x.map(o=>o.name)})});
    (b.title_games||[]).forEach(g=>{const w=school(g.opponent),x=some([...opp].filter(o=>o!==w&&o!==s),2);if(x.length===2)pool.push({k:'g',q:`${s} played for the national title in ${g.year}. Who was on the other bench?`,a:w,x})});
    const f4=b.final4_years||[];if(f4.length){const y=some(f4,1)[0];pool.push({k:'4',q:`Which of these years was ${s} in the Final Four?`,a:String(y),x:years([...f4,...(b.title_games||[]).map(g=>g.year)],Math.max(1939,y-12),Math.min(2025,y+12))})}
    const fb=b.tourney?.first_bid;if(fb&&b.tourney.bids>1)pool.push({k:'b',q:`When did ${s} first make the NCAA tournament?`,a:String(fb),x:years([fb],Math.max(1939,fb-14),Math.min(2025,fb+14))})});
  ['ncaaf','ncaam'].forEach(k=>{const l=rowsHere(k).filter(r=>HALL||r.rank<=40);if(l.length<4)return;const one=l=>l[Math.random()*l.length|0];
    for(let i=0;i<6;i++){const st=one(Object.values(STATS[k])),c=some(l,3).map(r=>[school(r.name),place(k,st[0],st[2],r.name)]).filter(x=>x[1]).sort((a,b)=>a[1][0]-b[1][0]);if(c.length===3&&c[1][1][0]-c[0][1][0]>15)pool.push({k:'s'+k,q:`This season, ${SPORT[k]}. Which of these is best at ${st[3]}?`,a:c[0][0],x:[c[1][0],c[2][0]],more:`${nth(c[0][1][0])} in the country. The others: ${nth(c[1][1][0])} and ${nth(c[2][1][0])}.`})}
    const r=one(l),o=[...new Set(l.map(x=>dash(x.record)).filter(x=>x!==dash(r.record)))];if(o.length>1)pool.push({k:'r'+k,q:`What is ${school(r.name)}'s ${SPORT[k]} record right now?`,a:dash(r.record),x:some(o,2)})});
  if(!pool.length)return null;const kinds=[...new Set(pool.map(p=>p.k))],k=draw1('kind'+kinds.join(''),kinds),c=pool.filter(p=>p.k===k&&!ASKED.has(p.q)),p=some(c.length?c:pool,1)[0];ASKED.add(p.q);return{...p,o:some([p.a,...p.x],3)}}
const ASKED=new Set();let streak=0;
const RIGHT=["That's it. You've done the reading.","Correct. I'm a little scared of you.","Right. Sit closer to the good stools.","Yes! Somebody raised you on box scores.","On the nose.","Correct. Don't tell anyone, but I'd have needed a second."],WRONG=["Nope.","Oh, no. No, no.","Not even close, friend.","I'm going to pretend I didn't hear that.","Wrong, but you said it with confidence."],
 PRAISE=["One of ours. Best people you'll ever meet.","Ah, now we're talking about family.","Don't get me started. Too late.","You see that flag? I dust it myself."],TEASE=["Not one of ours, but I read about everybody.","Them? All right, I'm a professional.","I'll say something nice, and then I'm wiping my mouth.","Wrong room, good school. Here's what I know."];
// The first lines of the school's own story, whole sentences only.
function tale(n,at=0){const s=String(LORE.b[n]?.story&&(!LORE.f[n]?.story||talkComp()==='ncaam')?LORE.b[n].story:LORE.f[n]?.story||'').replace(/\s+/g,' ').match(/[^.!?]+[.!?]+["\u201d]?\s*/g)||[];let o='',i=at;while(i<s.length&&(o+s[i]).length<250){o+=s[i];i++}if(!o&&s[i]){o=s[i];i++}return{t:o.trim(),next:i<s.length?i:0}}
let CHAT=null;
// One turn of the conversation: what they say, then what you can say back.
function say(t,choices,cls=''){CHAT={t,choices};const b=$$('talk');
 // Never on top of you: near the bottom of the picture it moves up out of the way.
 if(cv){const p=iso(me.x,me.y);b.classList.toggle('up',p[1]*sc+cy>vh*.58&&p[0]*sc+cx<430)}
 $$('line').textContent=t;const c=$$('said');c.className='lgSaid '+cls;c.replaceChildren(...choices.map(([n,f,o])=>{const x=btn('lgBtn'+(o?.main?' main':''),n,f);if(o?.pic)x.prepend(o.pic);return x}));if(!b.hidden)c.querySelector('button')?.focus({preventScroll:true})}
const topicsMenu=()=>WHO==='dot'?dotMenu():[['Order something',menu,{main:1}],["Let's talk",deep],['Talk ball',()=>say(draw1('ball',["Now you're talking. What about it?","My favorite subject. Go on.","Pull that stool closer."]),ballMenu())],['Tell me a story',()=>story()],['See you',()=>show(null)]];
const ballMenu=()=>{const l=[];if(GAME)l.push(['Who wins this one?',bigCall]);if(me.team)l.push([`What about ${school(me.team)}?`,()=>about(me.team)]);l.push([HALL?'State of the league':'State of the season',()=>state()],['Break down a team',()=>pickSchool()],['Settle an argument',()=>compare(null)],['Give me a take',()=>take()],['Quiz me',()=>quiz()],[ROOM.name?`Why the ${league()}?`:'Which league is best?',()=>brag()],['The other leagues',()=>others()],back);return l};
const back=['Something else',()=>say(WHO==='dot'?draw1('dback',["Shoot.","Make it quick, table two's staring.","I've got a minute.","Talk while I stack these."]):draw1('back',["Go ahead.","What else you got?","I'm listening.","I've got all night."]),topicsMenu())];
const need=f=>(...a)=>{if(LORE)return f(...a);say("Give me a second, I'm thinking.",[back]);const at=CHAT;lore().then(l=>{if($$('talk').hidden||CHAT!==at)return;if(l)f(...a);else say("My memory's gone foggy. Ask me again in a minute.",[back])})};
function greet(){const r=recall();if(r)return say(r,topicsMenu());const mine=me.team&&HALL&&LORE&&ours().includes(me.team);const n=myName(),hi=draw1('hi',keeper()[4]);say(mine?`${hi} And a ${school(me.team)} fan. That's family in here.`:n!=='You'&&Math.random()<.35?`${n}! ${hi}`:hi,topicsMenu())}
function brag(){say(draw1('why',keeper()[5]),[["You're right",()=>{act('Raise a glass');say(retort()[0],[['Go on',brag],back])}],["I'm not buying it",()=>say(draw1('no',retort().slice(1)),[['Prove it',()=>tellFact(true)],['Fine, go on',brag],back])],back])}
function others(){say(draw1('them',keeper()[6]),[['Ha, true',()=>say(retort()[0],[['Who else?',others],back])],["That's cold",()=>say(draw1('no',retort().slice(1)),[['Who else?',others],back])],back])}
const tellFact=need(proof=>{const T=ours(),l=[];if(proof||Math.random()<.25)l.push(...boasts());if(!l.length)some(T,40).forEach(n=>{const f=factsOf(n);if(f.length)l.push(...some(f,2))});
  const fresh=l.filter(f=>!ASKED.has(f.t)),f=some(fresh.length?fresh:l,1)[0];if(!f)return say(draw1('why',keeper()[5]),[back]);ASKED.add(f.t);
  say(f.t,[['Another one',()=>tellFact()],...(f.n?[[`More on ${school(f.n)}`,()=>about(f.n)]]:[]),['Quiz me',()=>quiz()],back])});
// History files and ratings can spell a school two ways.
const shelf=n=>LORE.f[n]||LORE.b[n]?n:[...Object.keys(LORE.f),...Object.keys(LORE.b)].find(x=>school(x)===school(n))||n;
const past=need((n0,at=0)=>{const n=shelf(n0);const mine=!HALL||ours().includes(n),t=tale(n,at),f=factsOf(n).filter(f=>!ASKED.has(f.t));if(!t.t&&!f.length)return say(`${school(n)}? I'd have to look that one up, and I hate that.`,[back]);
  const line=t.t||f[0].t;say(at?line:`${draw1(mine?'praise':'tease',mine?PRAISE:TEASE)} ${line}`,[...(t.next?[['Keep going',()=>past(n,t.next)]]:[]),...(f.length?[['Give me a fact',()=>{const x=some(f,1)[0];ASKED.add(x.t);say(x.t,[...(f.length>1?[['Another one',()=>oneOf(n)]]:[]),['Quiz me',()=>quiz()],back])}]]:[]),...(rowOf(nowSport(),n)||rowOf(otherSport(nowSport()),n)?[['This season',()=>about(n)]]:[]),back],'')});
const oneOf=n=>{const f=factsOf(n).filter(f=>!ASKED.has(f.t));if(!f.length)return say(`That's my whole shelf on ${school(n)}.`,[['Another school',()=>pickSchool()],back]);const x=some(f,1)[0];ASKED.add(x.t);say(x.t,[...(f.length>1?[['Another one',()=>oneOf(n)]]:[]),['Another school',()=>pickSchool()],back])};
const quiz=need(()=>{const q=question();if(!q)return say("I'm all out of questions tonight.",[back]);
  say(q.q,q.o.map(o=>[o,()=>{const ok=o===q.a,best=Number(store.get('quiz'))||0;streak=ok?streak+1:0;if(streak>best)store.set('quiz',streak);act(ok?'Cheer':'Groan');
    say(ok?`${draw1('yes',RIGHT)}${streak>1?` That's ${streak} in a row${streak>best&&best?', your best yet':''}.`:''}`:`${draw1('wrong',WRONG)} It was ${q.a}.${q.more?' '+q.more:''}`,[['Next question',()=>quiz()],back])}]))});
function bigCall(){const x=GAME;if(!x)return greet();const L=sidesOf(x),h=HALL?L.map((k,i)=>k===HALL?[x.away,x.home][L.length===2&&i===0?1:0]:'').filter(Boolean):[],mine=h.length===1?h[0]:'';
  if(x.state==='FINAL')return say(`${school(x.hs>x.as?x.home:x.away)} already took care of it, ${Math.max(x.hs,x.as)}\u2013${Math.min(x.hs,x.as)}. You're late.`,[back]);
  const num=x.pick?`The board says ${school(x.pick)}, ${Math.round(x.pct)}%.`:'';
  say(mine?(mine===x.pick?`${num} The board's being modest. ${school(mine)}, and I'm not nervous. Stop looking at my hands.`:`${num} The board doesn't sit in this room. I've got ${school(mine)}, and I'll hear nothing else.`):h.length===2?`${num} Two of ours. I love both my children and one of them's about to cry.`:num?`${num} I've got no family in it, so I'll take the numbers.`:"Too close for me. I'll watch with one eye.",[["I'm with you",()=>{act('High five');say(retort()[0],[back])}],['What decides it?',()=>say(keyTo(x),[back])],['No chance',()=>say(draw1('no',retort().slice(1)),[back])],back])}
// Where the two teams on the big screen are furthest apart.
function keyTo(x){const k=x.sport==='ncaam'?'ncaam':'ncaaf',a=rowOf(k,x.away)?.name,b=rowOf(k,x.home)?.name;return[edge(a,b,k),edge(b,a,k).replace('Watch this: ','The other way, ')].filter(Boolean).join(' ')||'I went down the whole sheet and they cancel out. Whoever blinks.'}
/* ---------- what the bartender knows about this season ---------- */
// Every number here is read from the site's own ratings, results and picks.
// He ranks, compares and explains; he never makes a forecast of his own.
// The stats he talks in: where it lives, which side of the ball, whether more
// is better, what it is called, and how the number is said out loud.
const pc=v=>Math.round(v*100)+'%';
const STATS={
 ncaaf:{run:['style.rush_epa_adj','o',1,'running the ball'],pass:['style.pass_epa_adj','o',1,'throwing the ball'],big:['style.explosive_rate','o',1,'hitting big plays',v=>`${pc(v)} of their snaps go for a big gain`],stay:['success_rate_adj','o',1,'staying on schedule',v=>`${pc(v)} of their snaps do the job`],clean:['style.sack_rate','o',0,'keeping the quarterback upright',v=>`he goes down on ${pc(v)} of his drops`],
  drun:['style.def_rush_epa_adj','d',0,'stopping the run'],dpass:['style.def_pass_epa_adj','d',0,'stopping the pass'],dbig:['style.def_explosive_rate','d',0,'taking away the big play',v=>`only ${pc(v)} of snaps against them go big`],dstay:['def_success_rate_allowed_adj','d',0,'knocking offenses off schedule',v=>`offenses win ${pc(v)} of snaps against them`],rush:['style.def_sack_rate','d',1,'getting to the quarterback',v=>`they sack him on ${pc(v)} of his drops`]},
 ncaam:{shoot:['efg','o',1,'shooting it',v=>`${pc(v)} from the floor once you count threes fairly`],care:['tov_rate','o',0,'taking care of the ball',v=>`they lose it on ${pc(v)} of their trips`],glass:['orb_rate','o',1,'crashing the offensive glass',v=>`they get back ${pc(v)} of their misses`],line:['ft_rate','o',1,'getting to the line',v=>`${Math.round(v*100)} free throws for every 100 shots`],
  dshoot:['def_efg','d',0,'making people miss',v=>`teams shoot ${pc(v)} on them, threes counted fairly`],steal:['def_tov_rate','d',1,'forcing turnovers',v=>`they take it away on ${pc(v)} of trips`],dglass:['def_orb_rate','d',0,'finishing a stop with a rebound',v=>`they give up only ${pc(v)} of misses`],dline:['def_ft_rate','d',0,'defending without fouling',v=>`${Math.round(v*100)} free throws against for every 100 shots`]}};
const VERSUS={ncaaf:[['run','drun'],['pass','dpass'],['big','dbig'],['stay','dstay'],['clean','rush']],ncaam:[['shoot','dshoot'],['care','steal'],['glass','dglass'],['line','dline']]};
const SPORT={ncaaf:'football',ncaam:'basketball'},otherSport=k=>k==='ncaaf'?'ncaam':'ncaaf',nowSport=()=>talkComp()==='ncaam'?'ncaam':'ncaaf';
const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const KNOW={},COUNT=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'];
// One sport, indexed once: the ratings rows, the stats and each team's games.
function know(k){
  if(KNOW[k])return KNOW[k];
  const t=k==='ncaam'?g_(()=>MATCHDAY_NCAAM_RANKINGS):g_(()=>MATCHDAY_CFB_RANKINGS),rows=t?.available===false?[]:t?.rankings||[],prof=(k==='ncaam'?g_(()=>MATCHDAY_ENGINE_NCAAM_PROFILES):g_(()=>MATCHDAY_ENGINE_TEAM_PROFILES))?.teams||{};
  const by=new Map(rows.map(r=>[r.name,r])),short=new Map(rows.map(r=>[school(r.name),r])),games=new Map(),all=(g_(()=>MATCHDAY_ENGINE_RESULTS)||[]).filter(r=>r.sport===k&&r.home_score!=null).sort((a,b)=>String(b.kickoff).localeCompare(String(a.kickoff)));
  all.forEach(r=>[r.home,r.away].forEach(n=>{if(!games.has(n))games.set(n,[]);games.get(n).push(r)}));
  const o={k,rows,prof,by,short,games,since:all.length?all[all.length-1].played_on:'',places:new Map()};if(rows.length)KNOW[k]=o;return o}
const rowOf=(k,n)=>{const K=know(k);return K.by.get(n)||K.short.get(school(n))||null};
const numOf=(k,n,path)=>{const K=know(k),r=K.by.get(n),v=/^(adj_o|adj_d|sos|rating)$/.test(path)?r?.[path]:path.split('.').reduce((o,p)=>o?.[p],K.prof[n]);return Number.isFinite(v)?v:null};
// Where a team stands in the country at one thing: [place, out of].
function place(k,path,more,n){
  const K=know(k);let m=K.places.get(path);if(!m){const l=K.rows.map(r=>[r.name,numOf(k,r.name,path)]).filter(x=>x[1]!=null).sort((a,b)=>more?b[1]-a[1]:a[1]-b[1]);m=new Map(l.map((x,i)=>[x[0],[i+1,l.length]]));K.places.set(path,m)}
  return m.get(n)||null}
const standing=([i,of])=>i===1?'best in the country':i===of?'dead last in the country':i<=30?nth(i)+' in the country':`${nth(i)} of ${of}`;
// Every stat of a team on one side of the ball (or both), best first.
const skills=(k,n,side)=>Object.entries(STATS[k]).filter(([,s])=>!side||s[1]===side).map(([id,s])=>({id,s,p:place(k,s[0],s[2],n),v:numOf(k,n,s[0])})).filter(x=>x.p).sort((a,b)=>a.p[0]-b.p[0]);
const aloud=x=>`${standing(x.p)} at ${x.s[3]}`,detail=x=>x.s[4]?` (${x.s[4](x.v)})`:'';
const dayOf=d=>new Date(String(d).slice(0,10)+'T12:00:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',timeZone:'UTC'});
const dash=s=>String(s||'').replace(/-/g,'\u2013');
const gameOf=(g,n)=>{const h=g.home===n,us=h?g.home_score:g.away_score,them=h?g.away_score:g.home_score;return{h,us,them,won:us>them,foe:h?g.away:g.home,by:Math.abs(us-them)}};
const inLeague=(k,r)=>{if(!HALL)return true;const now=k===nowSport()&&leagueRows().find(x=>x[0]===HALL)?.[1];return now?now.includes(r.name)||now.includes(school(r.name)):LEAGUE_OF.get(String(r.conference||'').toLowerCase())===HALL};
const rowsHere=k=>know(k).rows.filter(r=>inLeague(k,r));
const sportFor=()=>[nowSport(),otherSport(nowSport())].find(k=>rowsHere(k).length>2)||nowSport();
// How they sound: two lines for something good, two for something bad, and the
// one thing each of them watches in football and in basketball.
const VOICE={
 '':[["That'll play in any gym in America.","I'd buy a ticket for that."],["That's how you lose a Tuesday.","I've seen that movie. Bring tissues."],'stay','shoot'],
 'SEC':[["Now that is good raising.","Lord, that's pretty."],["We don't discuss that at the table, sugar.","Somebody's going to have to pray on that."],'drun','glass'],
 'BIG TEN':[["That's honest work.","You could set a fence post by that."],["That's a cold garage in January.","Oh, for crying out loud."],'run','dglass'],
 'BIG 12':[["Shoot, that'll win you a barn dance.","That's a horse I'd ride."],["That's a gate left open, partner.","That dog won't hunt."],'big','steal'],
 'ACC':[["Quite handsome, really.","That is properly coached."],["One simply does not do that in public.","I've written a letter about it."],'pass','shoot'],
 'PAC-12':[["And everybody back east slept through it.","That's one for the night shift."],["That one keeps me up, and I'm already up.","Yeah. We don't show that tape."],'pass','dshoot'],
 'BIG EAST':[["Beautiful. I'd frame it.","That's a team that eats."],["Get that outta my face.","My grandmother boxes out better, and she's ninety."],'rush','dshoot'],
 'AMERICAN':[["Put some respect on it.","That's what hungry looks like."],["That's homework. Do it.","We fix that or we go home early."],'big','steal'],
 'MOUNTAIN WEST':[["That travels, even downhill.","Clean air, clean football. Mostly."],["That's thin, and I don't mean the air.","That'll roll all the way down the hill."],'drun','care'],
 'SUN BELT':[["Ooh, put that on a plate!","Now we're cooking, baby."],["That needs more salt and more sleep.","Cher, no. Just no."],'rush','steal'],
 'MAC':[["That's a union job, done right.","I'd shovel out a parking spot for that."],["That's a flat tire on a Wednesday.","My knee hurts just hearing it."],'run','glass'],
 'CUSA':[["Well, I'll be. That's worth a slice.","That's tidy. I like tidy."],["Hon, that's a leaky sink.","I'd send that back to the kitchen."],'pass','line'],
 'A-10':[["Full marks.","I'd put that on the syllabus."],["See me after class.","That's an incomplete, and I'm being kind."],'dpass','care'],
 'AMERICA EAST':[["That'll keep the pipes warm.","Solid. Like a good pair of boots."],["That's black ice.","That won't last the winter."],'dstay','shoot'],
 'ASUN':[["Yes! Sunglasses on!","That's a dunk contest waiting to happen."],["That's a sunburn.","Cloudy. Very cloudy."],'big','shoot'],
 'BIG SKY':[["That'll hold in a blizzard.","Good fence, that."],["That's a long walk home.","The bear could do better, and he's asleep."],'run','dglass'],
 'BIG SOUTH':[["Now that's love.","I'd set the good table for that."],["Baby, that's burnt.","We'll talk about that when company leaves."],'dbig','steal'],
 'BIG WEST':[["Smooth. Like glass out there.","That's a good set, right there."],["That's a wipeout.","Low tide, my friend."],'pass','dshoot'],
 'CAA':[["Steady as she goes.","That'll float in any weather."],["She's taking on water.","That's a hole below the line."],'dstay','glass'],
 'HORIZON':[["That's built right. Hear it hum.","Good welds on that."],["That's a check engine light.","Somebody skipped a shift."],'drun','dglass'],
 'IVY LEAGUE':[["Elegant. I shall cite it.","A very sound argument."],["The committee has concerns.","Regrettable. In several languages."],'stay','care'],
 'MAAC':[["God love 'em.","My mother would light a candle for that."],["Jesus, Mary and Joseph.","That's a confession, that is."],'dpass','line'],
 'MEAC':[["Let the band play!","That's a testimony."],["Somebody call the elders.","We'll take that to the Lord."],'rush','glass'],
 'MVC':[["That's a straight furrow.","Yep. That's how you do it."],["That's a wet field.","Nope."],'dstay','dshoot'],
 'NEC':[["Look at that! And no parking.","That's a win on two hours' sleep."],["That's the last train, gone.","Fuhgeddaboudit."],'clean','care'],
 'OVC':[["Well butter my biscuit.","That'd make a song."],["That'd make a sad song.","Oh, honey. The river took that one."],'pass','shoot'],
 'PATRIOT':[["Squared away.","That passes inspection."],["Drop and give me twenty.","That's a gap in the line."],'run','dline'],
 'SOCON':[["That's older than the hills and still good.","Fine pickin', that."],["That bridge is out.","That's a fog you don't drive in."],'run','shoot'],
 'SOUTHLAND':[["That got some pepper on it!","Mais yeah, that's good."],["That roux is burnt.","Poo-yai. That's bad."],'big','shoot'],
 'SUMMIT':[["Oh, that's real nice, then.","That'll warm you right up."],["Oh, that's not so good, no.","That's a car in the ditch."],'dbig','shoot'],
 'SWAC':[["Drum major, bring it in!","That's a high step right there!"],["Turn the band around, I can't look.","That needs a new arrangement."],'pass','steal'],
 'UAC':[["Hang it on the wall. We've got room.","New league, old-school. Love it."],["That's still in the box, unassembled.","Missing a few screws, that one."],'dbig','dshoot'],
 'WCC':[["That's a hymn.","Patience. You see what patience does?"],["We'll need a longer prayer.","That one's between them and the rim."],'pass','shoot']};
const voice=()=>VOICE[ROOM.name]||VOICE[''],nod=ok=>draw1(ok?'v+':'v-',voice()[ok?0:1]);
const mood3=p=>p[0]<=p[1]*.25?' '+nod(true):p[0]>p[1]*.7?' '+nod(false):'';

/* ---------- breaking down one team ---------- */
function report(n,k){
  const r=rowOf(k,n);if(!r)return'';const s=school(r.name),l=skills(k,r.name),up=(r.preseason_rank||r.rank)-r.rank,a=l[0],b=l[1],z=l[l.length-1];
  let t=`${s} ${SPORT[k]}: ${dash(r.record)}, ${nth(r.rank)} in our ratings${Math.abs(up)>4?`, ${up>0?'up':'down'} from ${nth(r.preseason_rank)} before the season`:''}.`;
  if(a)t+=a.p[0]>a.p[1]*.5?` Nothing they do is in the top half of the country. The closest is ${a.s[3]}, ${nth(a.p[0])} of ${a.p[1]}.`:` What they do: ${aloud(a)}${b&&b.p[0]<=b.p[1]*.5?`, and ${standing(b.p)} at ${b.s[3]}`:''}.`;
  if(z&&z!==a&&a.p[0]<=a.p[1]*.5)t+=z.p[0]>z.p[1]*.45?` Where you get them: ${z.s[3]}, ${standing(z.p)}.`:` I went looking for the hole. The worst thing on the sheet is ${z.s[3]}, and they're still ${standing(z.p)}.`;
  return t}
function sideOf(n,k,side){
  const r=rowOf(k,n),l=skills(k,r.name,side),all=place(k,side==='o'?'adj_o':'adj_d',side==='o',r.name),a=l[0],z=l[l.length-1];if(!all||!a)return'';
  return `${side==='o'?'Offense':'Defense'}, all in and adjusted for who they played: ${standing(all)}. Best part is ${a.s[3]}, ${standing(a.p)}${detail(a)}.`+(z!==a?` Worst part is ${z.s[3]}, ${standing(z.p)}${detail(z)}.`:'')+mood3(all)}
// What decided a game, from its own box score or play by play.
function whyWon(g,k,win){
  const A=win?'home':'away',B=win?'away':'home',W=school(g[A]);
  if(k==='ncaaf'){const a=g.play_metrics?.[A],b=g.play_metrics?.[B];if(!a||!b||a.success_rate==null||b.success_rate==null)return'';const d=a.success_rate-b.success_rate;return d>.03?` ${W} got what they needed on ${pc(a.success_rate)} of their snaps. The other side, ${pc(b.success_rate)}.`:d<-.03?` Funny thing: snap for snap ${W} got beat, ${pc(b.success_rate)} to ${pc(a.success_rate)}. A few big plays covered for it.`:` Snap for snap it was even, ${pc(a.success_rate)} to ${pc(b.success_rate)}. A handful of plays decided it.`}
  const a=g.box_rates?.[A],b=g.box_rates?.[B];if(!a||!b)return'';
  const f=[[.4*(a.efg-b.efg),()=>`the shooting: ${pc(a.efg)} to ${pc(b.efg)}, threes counted fairly`],[.25*(b.tov_rate-a.tov_rate),()=>`turnovers: ${W} gave it up on ${pc(a.tov_rate)} of trips, the other side on ${pc(b.tov_rate)}`],[.2*(a.orb_rate-b.orb_rate),()=>`second chances: ${W} got back ${pc(a.orb_rate)} of its misses, the other side ${pc(b.orb_rate)}`],[.15*(a.ft_rate-b.ft_rate),()=>`the foul line: ${Math.round(a.ft_rate*100)} free throws per 100 shots against ${Math.round(b.ft_rate*100)}`]].filter(x=>Number.isFinite(x[0])).sort((x,y)=>y[0]-x[0])[0];
  return f&&f[0]>0?` It came down to ${f[1]()}.`:''}
function lastOut(n,k){
  const r=rowOf(k,n),g=know(k).games.get(r.name)?.[0];if(!g)return'';const x=gameOf(g,r.name),f=rowOf(k,x.foe);
  return `${dayOf(g.played_on)}: ${school(r.name)} ${x.won?'beat':'lost to'} ${f&&f.rank<=60?`${school(x.foe)}, ${nth(f.rank)} in our ratings,`:school(x.foe)} ${Math.max(x.us,x.them)}\u2013${Math.min(x.us,x.them)}${g.neutral?' on a neutral site':x.h?' at home':' on the road'}.${whyWon(g,k,g.home_score>g.away_score)}`}
function nextUp(n,k){
  const r=rowOf(k,n),now=Date.now(),has=x=>x.sport===k&&(x.home===r.name||x.away===r.name)&&Date.parse(x.kickoff)>now,first=l=>(l||[]).filter(has).sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff))[0],a=first(g_(()=>MATCHDAY_ENGINE_FIXTURES)),b=first(g_(()=>MATCHDAY_ENGINE_PICKS)),g=a&&b?(Date.parse(b.kickoff)<=Date.parse(a.kickoff)?b:a):a||b;if(!g)return'';
  const p=(g_(()=>MATCHDAY_ENGINE_PICKS)||[]).find(x=>x.event_id===g.event_id||x.home===g.home&&x.away===g.away&&x.kickoff.slice(0,10)===g.kickoff.slice(0,10)),foe=g.home===r.name?g.away:g.home,f=rowOf(k,foe),mine=p?.sides?.find(s=>s.selection===r.name)?.model_pct;
  const d=new Date(g.kickoff).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',timeZone:'America/New_York'}),e=edge(r.name,f?.name,k);
  return `Next is ${school(foe)}${g.home===r.name?'':' away'}, ${d}.${f?` They're ${dash(f.record)}, ${nth(f.rank)} in our ratings.`:''}${mine!=null?` The model gives ${school(r.name)} ${Math.round(mine)}%.`:''}${e?' '+e:''}`}
// The biggest mismatch when one team has the ball against another.
function edge(a,b,k){
  if(!a||!b)return'';const l=VERSUS[k].map(([o,d])=>{const O=STATS[k][o],D=STATS[k][d],p=place(k,O[0],O[2],a),q=place(k,D[0],D[2],b);return p&&q?{O,D,p,q,gap:q[0]/q[1]-p[0]/p[1]}:null}).filter(Boolean).sort((x,y)=>y.gap-x.gap)[0];
  return l&&l.gap>.2?`Watch this: ${school(a)} is ${standing(l.p)} at ${l.O[3]}, and ${school(b)} is ${standing(l.q)} at ${l.D[3]}.`:''}
const winsOf=r=>r.wins/Math.max(1,r.wins+r.losses);
function verdict(n,k){
  const r=rowOf(k,n),K=know(k),s=school(r.name),of=K.rows.length,sos=place(k,'sos',true,r.name),w=winsOf(r),near=k==='ncaaf'?8:5,G=(K.games.get(r.name)||[]).map(g=>gameOf(g,r.name)),c=G.filter(g=>g.by<=near),cw=c.filter(g=>g.won).length;
  const best=G.filter(g=>g.won).map(g=>[rowOf(k,g.foe)?.rank||999,g]).sort((a,b)=>a[0]-b[0])[0],worst=G.filter(g=>!g.won).map(g=>[rowOf(k,g.foe)?.rank||999,g]).sort((a,b)=>b[0]-a[0])[0];
  const sched=sos?`the schedule is ${nth(sos[0])} toughest of ${sos[1]}`:'';let t;
  if(w>=.7&&r.rank>of*.35)t=`Careful with ${s}. ${dash(r.record)} looks lovely, but ${sched}, and our ratings have them ${nth(r.rank)}.`;
  else if(w<.62&&r.rank<of*.3)t=`${s} is better than ${dash(r.record)}. ${sched.replace(/^t/,'T')}, and they're still ${nth(r.rank)} in our ratings.`;
  else if(r.rank<=of*.08)t=`Real. ${nth(r.rank)} in our ratings${sched?`, and ${sched}`:''}.`;
  else if(r.rank>of*.7)t=`No. I love you, but no. ${dash(r.record)}, ${nth(r.rank)} of ${of} in our ratings${sched?`, and ${sched}`:''}.`;
  else t=`${s} is what the numbers say: ${dash(r.record)}, ${nth(r.rank)} of ${of} in our ratings${sched?`, and ${sched}`:''}.`;
  const since=` since ${dayOf(K.since)}`;
  if(best&&best[0]<=of*.4)t+=` Best win I've got${since}: ${school(best[1].foe)}, ${nth(best[0])}, ${best[1].us}\u2013${best[1].them}.`;else if(worst&&worst[0]>r.rank+of*.25&&worst[0]<999)t+=` And I can't forget ${school(worst[1].foe)}, ${nth(worst[0])}, ${worst[1].them}\u2013${worst[1].us} the wrong way.`;
  if(c.length>1)t+=` In games decided by ${near} or fewer${best&&best[0]<=of*.4?'':since}, they're ${cw}\u2013${c.length-cw}.`;return t}
const about=need((n,k0)=>{
  const k=[k0,nowSport(),otherSport(nowSport())].find(k=>k&&rowOf(k,n));if(!k)return past(n);
  const mine=!HALL||ours().includes(n);say(`${k0?'':draw1(mine?'praise':'tease',mine?PRAISE:TEASE)+' '}${report(n,k)}`,teamMenu(n,k))});
function teamMenu(n,k,not){
  const o=otherSport(k),go=(name,f)=>[name,()=>{const t=f(n,k);say(t||`I've got nothing written down for that one.`,teamMenu(n,k,name))}];
  return [go('The offense',(n,k)=>sideOf(n,k,'o')),go('The defense',(n,k)=>sideOf(n,k,'d')),go('Last game',lastOut),go('Who is next?',nextUp),go('Are they for real?',verdict),['The history',()=>past(n)],...(rowOf(o,n)?[[`Their ${SPORT[o]}`,()=>about(n,o)]]:[]),['Another team',()=>pickSchool()],back].filter(x=>x[0]!==not)}

/* ---------- the league, comparisons and takes ---------- */
function leagueRank(k){
  const m=new Map();know(k).rows.forEach(r=>{const c=k===nowSport()&&HALL&&inLeague(k,r)?HALL:LEAGUE_OF.get(String(r.conference||'').toLowerCase());if(c){if(!m.has(c))m.set(c,[]);m.get(c).push(r.rating)}});
  const l=[...m].filter(x=>x[1].length>4).map(([c,v])=>[c,v.reduce((a,b)=>a+b,0)/v.length]).sort((a,b)=>b[1]-a[1]),i=l.findIndex(x=>x[0]===HALL);return{i:i+1,of:l.length,l}}
const placed3=l=>plus(l.map(r=>`${school(r.name)} (${nth(r.rank)})`));
function state(k=sportFor()){
  const T=rowsHere(k).sort((a,b)=>a.rank-b.rank),o=otherSport(k);if(T.length<3)return say("Season's too young to talk about. Ask me when they've played.",[back]);
  let t;if(HALL){const L=leagueRank(k),n=T.filter(r=>r.rank<=25).length;t=`${league()} ${SPORT[k]}. Top of the pile in our ratings: ${placed3(T.slice(0,3))}. ${n?`${n===1?'One of ours is':`${COUNT[n]||n} of ours are`} in the top 25.`:`Nobody in the top 25, and I've stopped checking the mail.`}`+(L.i?` Average it out and we're ${L.i===1?'the best league in the country':`${nth(L.i)} of ${L.of} leagues`}.`+mood3([L.i,L.of]):'')}
  else{const L=leagueRank(k).l.slice(0,3).map(x=>hallName(x[0]));t=`${SPORT[k][0].toUpperCase()+SPORT[k].slice(1)}, the whole country. Our top three: ${placed3(T.slice(0,3))}. Best leagues top to bottom: ${plus(L)}. Don't shoot the bartender.`}
  say(t,stateMenu(k,''))}
function stateMenu(k,not){
  const T=rowsHere(k),o=otherSport(k),go=(name,f)=>[name,()=>{const r=f(T,k);say(r.t,[...(r.n||[]).map(n=>[`More on ${school(n)}`,()=>about(n,k)]),...stateMenu(k,name)])}];
  return [go('Who does it best?',bestAt),go('Who is rising?',movers),go('Biggest win lately',bigWin),...(rowsHere(o).length>2?[[`Now ${SPORT[o]}`,()=>state(o)]]:[]),back].filter(x=>x[0]!==not)}
function bestAt(T,k){
  const top=(path,more)=>T.map(r=>[r.name,place(k,path,more,r.name)]).filter(x=>x[1]).sort((a,b)=>a[1][0]-b[1][0])[0],o=top('adj_o',true),d=top('adj_d',false),e=STATS[k][voice()[k==='ncaaf'?2:3]],w=top(e[0],e[2]);if(!o||!d||!w)return{t:'The sheet is blank on that one.'};
  return{t:`Best offense is ${school(o[0])}, ${standing(o[1])}. Best defense is ${o[0]===d[0]?'them again':school(d[0])}, ${standing(d[1])}. What I watch is ${e[3]}, and nobody here is better at it than ${school(w[0])}, ${standing(w[1])}.`,n:[...new Set([o[0],d[0],w[0]])].slice(0,2)}}
function movers(T,k){
  const l=T.filter(r=>r.preseason_rank).map(r=>[r,r.preseason_rank-r.rank]).sort((a,b)=>b[1]-a[1]),u=l[0],d=l[l.length-1];if(!u||u===d)return{t:'Everybody is right where they started.'};
  return{t:`${school(u[0].name)} was ${nth(u[0].preseason_rank)} before the season and is ${nth(u[0].rank)} now, at ${dash(u[0].record)}. ${nod(true)}${d[1]<0?` Going the other way, ${school(d[0].name)}: ${nth(d[0].preseason_rank)} to ${nth(d[0].rank)}.`:''}`,n:[u[0].name,...(d[1]<0?[d[0].name]:[])]}}
function bigWin(T,k){
  const K=know(k),names=new Set(T.map(r=>r.name)),l=[];T.forEach(r=>(K.games.get(r.name)||[]).forEach(g=>{const x=gameOf(g,r.name),f=rowOf(k,x.foe);if(x.won&&f&&(!HALL||!names.has(f.name)))l.push([r.rank-f.rank,f.rank,r,g,x])}));
  const b=l.filter(x=>x[1]<=know(k).rows.length*.4).sort((a,b)=>(a[1]-a[0]*.3)-(b[1]-b[0]*.3))[0];if(!b)return{t:`Nothing worth framing since ${dayOf(K.since)}. I keep a hook on the wall anyway.`};
  const[, ,r,g,x]=b;return{t:`${dayOf(g.played_on)}. ${school(r.name)} over ${school(x.foe)}, ${x.us}\u2013${x.them}${g.neutral?'':x.h?' at home':' on the road'}. ${school(x.foe)} is ${nth(b[1])} in our ratings, ${school(r.name)} is ${nth(r.rank)}.${whyWon(g,k,g.home_score>g.away_score)}`,n:[r.name]}}
const teamsHere=k=>{const T=rowsHere(k);return (HALL?T:T.filter(r=>r.rank<=17)).map(r=>r.name).sort((a,b)=>school(a).localeCompare(school(b)))};
const pickSchool=need(()=>{const k=sportFor(),l=teamsHere(k),names=l.length>2?l:ours().filter(n=>factsOf(n).length>3).slice(0,17);say(HALL?'Any of them. Pick a flag.':"Here's the top of the board. Who do you want?",[...names.map(n=>[school(n),()=>about(n,k)]),back],'many')});
function compare(a,k=sportFor()){
  const l=teamsHere(k).filter(n=>n!==a);if(l.length<2)return say("I need two teams for an argument.",[back]);
  if(!a)return say('Good, an argument. Who is in the first corner?',[...l.map(n=>[school(n),()=>compare(n,k)]),back],'many');
  say(`${school(a)}. And who are they up against?`,[...l.map(n=>[school(n),()=>settle(a,n,k)]),back],'many')}
function settle(a,b,k){
  const A=rowOf(k,a),B=rowOf(k,b),n=Object.values(STATS[k]).map(s=>[s,place(k,s[0],s[2],A.name),place(k,s[0],s[2],B.name)]).filter(x=>x[1]&&x[2]),aw=n.filter(x=>x[1][0]<x[2][0]),bw=n.filter(x=>x[2][0]<x[1][0]),up=A.rank<B.rank,[W,L,ww,lw]=up?[A,B,aw,bw]:[B,A,bw,aw],far=l=>l.sort((x,y)=>Math.abs(y[1][0]-y[2][0])-Math.abs(x[1][0]-x[2][0]))[0],i=up?1:2,j=up?2:1,f=far(ww),h=far(lw);
  const met=(know(k).games.get(A.name)||[]).find(g=>g.home===B.name||g.away===B.name),m=met&&gameOf(met,A.name);
  say(`${school(W.name)}. ${nth(W.rank)} in our ratings to ${nth(L.rank)}, ${ww.length>n.length/2?'and':'though only'} better at ${ww.length} of the ${n.length} things I track.${f?` The big one is ${f[0][3]}: ${nth(f[i][0])} against ${nth(f[j][0])}.`:''}${h?` ${school(L.name)} has the edge at ${h[0][3]}, ${nth(h[j][0])} to ${nth(h[i][0])}.`:''}${m?` And they've met: ${school(m.won?A.name:B.name)} won it ${Math.max(m.us,m.them)}\u2013${Math.min(m.us,m.them)}.`:''}`,
    [['I disagree',()=>say(`${draw1('no',retort().slice(1))} ${edge(L.name,W.name,k)||`${school(L.name)} is ${dash(L.record)}. I'd need more than that.`}`,[['Another pair',()=>compare(null,k)],back])],[`More on ${school(W.name)}`,()=>about(W.name,k)],[`More on ${school(L.name)}`,()=>about(L.name,k)],['Another pair',()=>compare(null,k)],back])}
// Opinions with the receipts behind them. Each has a case for and a case against.
function takes(k){
  const T=rowsHere(k),K=know(k),of=K.rows.length,o=[],add=(id,n,t,why,but)=>o.push({id:id+n+k,n,t,why,but});
  T.forEach(r=>{const s=school(r.name),sos=place(k,'sos',true,r.name),w=winsOf(r),O=place(k,'adj_o',true,r.name),D=place(k,'adj_d',false,r.name),l=skills(k,r.name),a=l[0],z=l[l.length-1];if(!sos||!O||!D||!a)return;
    if(w<.65&&r.rank<of*.28)add('up',r.name,`${s} is the best ${dash(r.record)} team you're ignoring.`,`Our ratings have them ${nth(r.rank)}. The schedule is ${nth(sos[0])} toughest in the country. Put them on somebody else's schedule and you'd be buying the shirt.`,`They do keep losing. ${z.s[3][0].toUpperCase()+z.s[3].slice(1)}: ${standing(z.p)}. That'll cost you.`);
    if(w>=.75&&r.rank>of*.3)add('soft',r.name,`Don't fall for ${dash(r.record)}. ${s} hasn't been hit yet.`,`The schedule ranks ${nth(sos[0])} of ${sos[1]}, and our ratings have them ${nth(r.rank)}. The record is wearing a borrowed suit.`,`All right, they're ${standing(a.p)} at ${a.s[3]}. That part is no accident.`);
    if(D[0]<=of*.15&&O[0]>of*.45)add('d',r.name,`${s} could win a game six to four and I'd call it art.`,`Defense, ${standing(D)}. Offense, ${standing(O)}. They're not trying to outscore you. They're trying to make you quit.`,`Fair, you do have to score eventually. ${nth(O[0])} on offense gets found out.`);
    if(O[0]<=of*.15&&D[0]>of*.45)add('o',r.name,`Nobody should ever leave a ${s} game early.`,`Offense, ${standing(O)}. Defense, ${standing(D)}. No lead is safe, theirs or yours.`,`You're right, that defense is a screen door. ${nth(D[0])}.`);
    if(a.p[0]<=5)add('one',r.name,`I'll put ${s} at ${a.s[3]} up against anybody alive.`,`${standing(a.p)[0].toUpperCase()+standing(a.p).slice(1)}${detail(a)}. That's not my heart talking, that's the sheet.`,`One great thing isn't a whole team. They're ${nth(z.p[0])} at ${z.s[3]}. I know. I know.`);
    if(r.preseason_rank-r.rank>of*.15&&r.rank<of*.35)add('rise',r.name,`Best coaching job in this room belongs to ${s}.`,`${nth(r.preseason_rank)} before the season, ${nth(r.rank)} now, ${dash(r.record)}. Somebody's been working.`,`Could be a hot stretch. But being ${standing(a.p)} at ${a.s[3]} travels.`)});
  return o}
const take=need(()=>{
  const all=[...takes(sportFor()),...takes(otherSport(sportFor()))],fresh=all.filter(x=>!ASKED.has(x.id)),kinds=[...new Set((fresh.length?fresh:all).map(x=>x.id.match(/^[a-z]+/)[0]))],kind=some(kinds,1)[0],x=some((fresh.length?fresh:all).filter(x=>x.id.startsWith(kind)),1)[0];
  if(!x)return brag();ASKED.add(x.id);const k=x.id.slice(-5)==='ncaam'?'ncaam':'ncaaf',more=[['Another take',()=>take()],[`More on ${school(x.n)}`,()=>about(x.n,k)],back];
  say(x.t,[['Prove it',()=>say(x.why,[["You win",()=>{act('Raise a glass');say(retort()[0],more)}],["Still no",()=>say(x.but,more)],back])],["You're wrong",()=>say(`${draw1('no',retort().slice(1))} ${x.why}`,[['Still wrong',()=>say(x.but,more)],['Fine',()=>say(retort()[0],more)],back])],["I'm with you",()=>{act('High five');say(retort()[0],more)}],back])});
/* stories: every one a real game or a real name, told their way */
function story(at){
  const l=STORIES[ROOM.name]||STORIES[''];if(at==null)return say(draw1('tell',["Pull that stool in. Which one?","I was hoping you'd ask.","I've told these a thousand times. Pick one."]),[...l.map((s,i)=>[s[0],()=>story(i)]),back]);
  const s=l[at],rest=l.map((x,i)=>[x[0],()=>story(i)]).filter((x,i)=>i!==at);say(s[1],[['And then?',()=>say(s[2],[...rest,back])],...rest,back])}
const STORIES={
 '':[['The band on the field',"November 20, 1982. Cal's down a point to Stanford with four seconds left. They lateral it five times on the kickoff and Kevin Moen runs through the Stanford band into the end zone. 25\u201320.","He finished the run by flattening a trombone player. Stanford had John Elway, who'd driven them to the go-ahead kick and called time with eight seconds showing. If he waits four more, there's no kickoff and nobody ever learns that trombone player's name."],
  ['Boise and the Statue',"The 2007 Fiesta Bowl. Boise State ties Oklahoma on a hook and lateral with seven seconds left, then in overtime a receiver throws for the touchdown, and they go for two to win. Statue of Liberty, Ian Johnson walks in. 43\u201342.","Johnson handed the ball to somebody in the stands, went down on one knee and asked his girlfriend, a Boise State cheerleader, to marry him on television. She said yes. I've had worse nights, and I've had none better."],
  ['The heave in Ann Arbor',"September 1994. Colorado's down 26\u201321 at Michigan, six seconds left, and Kordell Stewart throws it from his own side of the field. It gets tipped, and Michael Westbrook comes down with it. 27\u201326.","Sixty-four yards on the books, more than seventy in the air. It got tipped by another Colorado receiver, Blake Anderson, right into Westbrook. A hundred thousand people and you could hear one bench."]],
 'SEC':[['The second they put back',"Iron Bowl, 2013, tied at 28. The clock ran out, and Alabama asked for one second back, and honey, they got it. They tried a 57-yard field goal. Chris Davis caught it at the back of the end zone and ran it all the way home. Auburn, 34\u201328.","And that was the second miracle in a month. Two weeks before, Auburn threw one up on fourth down against Georgia, two Bulldogs tipped it, and Ricardo Louis caught it on the run for 73 yards. That stadium should be a church."],
  ['Herschel in the Sugar Bowl',"New Year's Day, 1981. Freshman Herschel Walker hurts his shoulder early against Notre Dame and carries it all day anyway. 150 yards, both touchdowns, 17\u201310, and Georgia finishes 12\u20130.","The shoulder was dislocated. They popped it back in and he kept going. On the same day the whole Georgia passing game completed one ball. One. So everybody in the building knew who was getting it."],
  ['Joe Burrow, 2019',"Fifteen wins, no losses. Joe Burrow threw 60 touchdown passes for LSU, won the Heisman, and beat Clemson 42\u201325 in New Orleans for the title. Just down the road from home.","He'd been a backup at Ohio State. Couldn't get on the field. The year before that title he threw 16 touchdowns, and then he came back and threw 60. That's what a second chance and some red beans will do."]],
 'BIG TEN':[['The Snow Bowl',"1950, Columbus, a blizzard. Michigan beats Ohio State 9\u20133 without making a single first down. Not one. Didn't complete a pass either. They blocked punts and went home.","The two teams punted 45 times. Some of those on first down, on purpose, because having the ball was the dangerous part. Michigan went to the Rose Bowl off that and won it. I cried a little."],
  ['Nile Kinnick',"Iowa, 1939. Small squad, played so many full games they called them the Ironmen. Kinnick ran it, threw it, kicked it, and won the Heisman.","He joined the Navy and died in a training flight in 1943, twenty-four years old. The stadium in Iowa City has his name on it. His face is on the coin they flip before every Big Ten game."],
  ['The last perfect team',"Indiana, 1976. Thirty-two and nothing. Bob Knight, Quinn Buckner, Scott May, Kent Benson. Beat Michigan 86\u201368 for the title. Two Big Ten teams in the final.","The part people forget: the year before, they were unbeaten too until Scott May broke his arm, and they lost to Kentucky by two in the regional final. They came back and left no doubt at all. Good chore, finished."]],
 'BIG 12':[['Harrell to Crabtree',"Lubbock, 2008. Top-ranked Texas is up a point. Eight seconds left. Graham Harrell throws it to the sideline, Michael Crabtree catches it, shakes a man and tiptoes in. Texas Tech, 39\u201333.","There was one second on the clock when he scored. And right before it, a Texas defender had a pick in his hands and dropped it. That year three teams tied for the South at seven and one, and folks still fight about who should have gone. In here. Weekly."],
  ["Mario's three","2008 title game. Kansas is down nine to Memphis with about two minutes left. Mario Chalmers ties it from three with 2.1 seconds to go. Kansas wins in overtime, 75\u201368.","Memphis had been one of the worst free throw teams in the country all season, and their coach kept saying it wouldn't matter. In the last minute and change they missed four of five. It mattered."],
  ['Sixty-one to fifty-eight',"Waco, 2014. Baylor is down 21 to TCU in the fourth quarter. They score 24 straight and kick it at the gun. 61\u201358, and I never sat down.","They finished with the same league record, the league wouldn't name just one of them champion, and the first four-team playoff left them both home and took Ohio State. Who won the whole thing. We are not over it, partner."]],
 'ACC':[['Survive and advance',"NC State, 1983. Houston had Olajuwon and Drexler. Dereck Whittenburg threw up a prayer from thirty feet, short, and Lorenzo Charles caught it and dunked it at the horn. 54\u201352.","They had ten losses. They needed to win the ACC tournament merely to be invited, and beat Carolina and Virginia to do it. Then Jim Valvano ran about the floor looking for somebody to hug. Everyone was taken."],
  ['Laettner, ten for ten',"1992, Duke and Kentucky, overtime. 2.1 seconds left. Grant Hill throws it the length of the floor, Christian Laettner takes one dribble, turns, and there it is. 104\u2013103.","He took ten shots from the floor and made ten. He took ten free throws and made ten. Nobody guarded the man throwing the pass, which I regard as a lapse in manners."],
  ['Renfrow, one second',"January 2017. Clemson trails Alabama by three. Deshaun Watson rolls right and finds Hunter Renfrow in the corner with one second left. 35\u201331.","Renfrow had walked on. No scholarship when he arrived, and hardly any bigger than you. He'd caught two touchdowns against Alabama in the final the year before as well. They were warned."]],
 'PAC-12':[["Stanford at the Coliseum","October 2007. USC had won 35 straight at home. Stanford had won one game the whole year before. Tavita Pritchard, making his first start, hits Mark Bradford on fourth and goal. 24\u201323.","Pritchard only played because the starter had a seizure the week before. First-year coach on that sideline was Jim Harbaugh. That's the old league, sure. The after-dark part, we kept."],
  ["Butler's jumper","2023 Final Four. San Diego State's down 14 to Florida Atlantic in the second half. Last seconds, down one, no timeout, Lamont Butler drives, gets cut off, steps back, and it drops at the horn. 72\u201371.","First Final Four game ever won at the buzzer by a team that was behind. They ran into UConn in the final. That team ran into everybody. Doesn't touch the jumper."],
  ['Suggs off the glass',"2021 Final Four, overtime, Gonzaga and UCLA tied at 90. Three seconds left. Jalen Suggs takes it just past half court and banks it. 93\u201390.","They walked into the final at 31 and nothing, and Baylor took them apart, 86\u201370. A night that good and then a night that bad, two days apart. That's the sport. That's also my dating life."]],
 'BIG EAST':[['Villanova, 1985',"Eight seed. Playing Georgetown and Patrick Ewing for the title. Villanova shoots 22 for 28. You heard me. Twenty-two for twenty-eight. 66\u201364.","In the second half they missed one shot. One! No shot clock that year, so they passed it around till everybody in the building got hungry. And three of the four teams at that Final Four came outta this league. Three!"],
  ['Six overtimes',"The Garden, 2009. Syracuse and UConn start on a Thursday night and finish after one in the morning. Six overtimes. 127\u2013117, Syracuse.","Syracuse didn't lead for one second in the first five overtimes. Jonny Flynn played 67 minutes. Eight guys fouled out. And the next night Syracuse had to play again, and that one went to overtime too."],
  ['Jenkins at the horn',"2016 final. Carolina's Marcus Paige ties it with a double-clutch three that shouldn't be legal. 4.7 seconds left. Arcidiacono brings it up, flips it back, Kris Jenkins. Bang. 77\u201374.","And who's sittin' there watchin'? Nate Britt, plays for Carolina. Jenkins' brother. Britt's family took Jenkins in when he was a kid. You imagine that Thanksgiving?"]],
 'AMERICAN':[['Tulane and the Cotton Bowl',"January 2023. Tulane's down 15 to USC with under five minutes left. Touchdown, safety, touchdown with nine seconds on the clock. 46\u201345.","The year before that they were two and ten. A hurricane had moved the whole team to Birmingham for a month. From two wins to twelve, the biggest turnaround anybody had seen. That's this league in one sentence."],
  ["UCF's perfect year","2017. Thirteen and nothing. Beat Auburn 34\u201327 in the Peach Bowl, and Auburn had beaten both teams that played for the title. So UCF threw itself a parade.","Two years before, they were 0 and 12. Zero! Shaquem Griffin was all over that Peach Bowl, playing linebacker with one hand. They hung the banner, and I say leave it up."],
  ['Cincinnati kicks the door',"2021. Thirteen and nothing, with a win at Notre Dame, 24\u201313. First team from outside the big leagues to make the four-team playoff.","Alabama got them, 27\u20136. But look at the draft that spring. Nine Bearcats picked, and Sauce Gardner went fourth. He never gave up a touchdown in college. Not one. That's who was guarding you."]],
 'MOUNTAIN WEST':[['Utah in New Orleans',"January 2009. Utah's 12 and 0 and nobody thinks they belong with Alabama. They go up 21\u20130 in the first quarter. Finished 31\u201317. Thirteen and nothing.","Second time, too. 2004, Urban Meyer and Alex Smith, twelve and nothing, took apart Pittsburgh 35\u20137 in the Fiesta Bowl. First team from a league like ours to crash those bowls. The big league finally got tired of losing to them and let them in."],
  ["Tank Carder's hands","2011 Rose Bowl. TCU's up 21\u201319, Wisconsin goes for two and the tie. Linebacker Tank Carder reads it, turns around and swats it down. Thirteen and nothing.","He was a BMX world champion as a kid. Then he got thrown from a car at thirteen, broke his back, and was told he might not walk. So no, a two-point play didn't make him nervous."],
  ['The jump shot',"Laramie, 1943. Kenny Sailors of Wyoming jumps before he shoots, which hardly anybody did. Wyoming beats Georgetown 46\u201334 for the national title.","He learned it on a farm, trying to get a shot over his older brother, who was six foot five. After the title they beat the NIT champ, St. John's, in the Garden too, in overtime. So they won it twice. At altitude, that's a cardio day."]],
 'SUN BELT':[['App State at Michigan',"2007. Michigan's fifth in the country with a hundred and nine thousand in the seats. App State, a level down back then, wins 34\u201332. Corey Lynch blocks the kick at the end.","He picked it up and ran it most of the way back. First time a team from that level ever beat a ranked team from the top one. Back home they carried a goalpost to the chancellor's yard, baby."],
  ['The Boone miracle',"2022. App State wins at Texas A&M, and the big TV show comes to Boone the next week. Down two to Troy, last play, Chase Brice throws it 53 yards. It gets tipped, and Christan Horn takes it down the sideline. 32\u201328.","Troy took it so personal they won everything after and took the league. So one bounce made a miracle and a monster. That's a regular Saturday over here, cher."],
  ['Monroe goes to Tuscaloosa',"November 2007. Nick Saban's first year at Alabama. UL Monroe goes in there and wins 21\u201314.","Alabama turned it over four times. Didn't score a point after halftime. In their own house! Little school up on the bayou, and the richest program in the sport went home hungry. People say it couldn't happen again. Watch!"]],
 'MAC':[['Huskies in Miami',"2012. Northern Illinois goes 12 and 1 and gets into the Orange Bowl. First team from this league ever in one of the big-money bowls. The TV fellas about had a stroke.","Lost to Florida State, 31\u201310, and it was 17\u201310 in the third. Jordan Lynch, quarterback, ran for over 1,800 yards that year. Next year he was a Heisman finalist. A MAC guy, in the suit, in New York."],
  ['The cradle of coaches',"One school. Miami of Ohio. Paul Brown went there. Weeb Ewbank. Ara Parseghian. Bo Schembechler. Woody Hayes coached there before Ohio State.","Then Bo coached there, too, went to Michigan and spent ten years fighting Woody. The whole thing, the ten-year war, that's two guys who had the same office in Oxford, Ohio. We should've charged rent."],
  ['Antonio Gates, forward',"Kent State, 2002. Ten seed. Beats Oklahoma State, then Alabama, then Pitt in overtime. Within a game of the Final Four. The big kid inside is Antonio Gates.","Never played a down of college football. Went to the pros anyway and caught more touchdowns than any tight end ever. Six-four, everybody said too short for basketball. OK, pal. Pro football's Hall of Fame, that's where he ended up."]],
 'CUSA':[["Florida Atlantic's ride","2023. Florida Atlantic wins 35 games and goes to the Final Four as a nine seed. Before that March they'd never won a tournament game. Not one.","They played in a gym that holds about three thousand. Beat Kansas State 79\u201376 in the Garden to get there, and lost on a buzzer. Then they left us for the American. They always do call at Christmas."],
  ['Sixty-seven to sixty-six',"2014. Marshall's 11 and 0. Western Kentucky ties it at 59, gets to overtime, scores, and goes for two instead of the tie. 67\u201366. In regulation it had been 49 all at the half.","At the half, hon. Brandon Doughty threw eight touchdowns. That one play kept Marshall out of the big bowls. I had a pie in the oven and I let it burn."],
  ["Zappe's numbers","2021, Western Kentucky. Bailey Zappe throws 62 touchdowns and 5,967 yards. Both of them the most anybody ever had in one season.","He'd come up from Houston Baptist, and he brought his play caller and his favorite receivers with him, like a covered dish. Jerreth Sterns caught 150 balls. We do things as a family."]],
 'A-10':[["Saint Joe's, 27 and 0","2004. Jameer Nelson and Delonte West. Saint Joseph's goes through the whole regular season without a loss. Twenty-seven. A gymnasium on Hawk Hill that held about three thousand.","Then Xavier beat them by twenty in the first league tournament game. A useful correction. They recovered, reached the regional final, and lost to Oklahoma State 64\u201362 on a three with seven seconds left. Discuss."],
  ['Dayton, 2020',"Twenty-nine and two. Obi Toppin, player of the year, dunking on the just and the unjust. Dayton had not lost a game in regulation. Both losses, overtime.","And then March was cancelled. No bracket was ever drawn. It's the great unfinished paper of this league, and nobody can tell me how it ends. I have opinions. I have several drafts."],
  ["Camby's Minutemen","1996. John Calipari, Marcus Camby, and UMass beats Kentucky early in the season, 92\u201382. They went to the Final Four at 35 and 1.","Kentucky won the rematch there, 81\u201374, and then the title. The NCAA later struck that run from the record over Camby and an agent. So the book says it didn't happen. I was watching. It happened."]],
 'AMERICA EAST':[['From the parking lot',"2005. Vermont and Syracuse, overtime. T.J. Sorrentine waves off his coach, pulls up from way, way out, and it goes in. 60\u201357. The announcer said he hit it from the parking lot.","Coach was Tom Brennan, last season before he retired, did a morning radio show on the side. The Catamounts had never won a tournament game before. I was plowing. I pulled over."],
  ['The first sixteen',"2018. Sixteen seeds had played one seeds 135 times and lost 135 times. UMBC beats Virginia. Not by one. By twenty. 74\u201354.","It was tied at the half. Jairus Lyles scored 28. They'd only got in on his three in the last second of our final at Vermont. And Virginia, to their credit, came back and won the whole thing the next year. That's how you take a fall."],
  ["Warney's forty-three","2016. Stony Brook had lost the league final four times in five years. Then Jameel Warney scores 43 against Vermont, and they finally go. 80\u201374.","Shot 18 for 22. Forty-three points and barely a jump shot, just hands and feet. Some folks wait their whole lives for one good night. He had it on the right one."]],
 'ASUN':[['Dunk City',"2013. Florida Gulf Coast, fifteen seed, a school that didn't have a student till 1997. Beats Georgetown 78\u201368, then San Diego State 81\u201371. First fifteen ever to win two.","They were throwing lobs off the backboard with a lead! In March! Brett Comer had 14 assists in the second one. The school got so many calls about applying they thought the phones broke."],
  ["Mercer's dance","2014. Fourteen seed Mercer, full of seniors, against Duke and Jabari Parker. 78\u201371. And then Kevin Canevari does a dance I still do at weddings.","The year before, they'd lost our final to, guess who, Florida Gulf Coast. So they waited a year, went through them to get in, and then took it out on Duke. That's not luck. That's a plan with sunscreen on."],
  ['Belmont, one point short',"2008. Belmont, fifteen seed, has Duke by one with the ball late. Gerald Henderson goes the length of the floor with about twelve seconds left. Duke, 71\u201370.","They missed twice after that. The coach, Rick Byrd, won more than 800 games and never got that one March win. Nicest man in the sport. If the ocean were fair, it'd be flat."]],
 'BIG SKY':[['The Show',"1999. Weber State, fourteen seed, against North Carolina. Harold Arceneaux, they call him The Show, scores 36 and picks off the last pass. 76\u201374.","Carolina had been to the Final Four the two years before and hadn't lost a first game in nearly twenty years. Two nights on he scored 32 more and they took Florida to overtime. Then he went home. Quiet fella."],
  ["The red field's first year","2010. Eastern Washington puts down bright red turf in Cheney. Same season, they're down 19\u20130 to Delaware in the title game, late third quarter. They win it 20\u201319.","Bo Levi Mitchell threw three touchdowns in the last quarter and a bit, after transferring in from SMU. The first year of the ugliest field in the country, and it's never been anything but holy since."],
  ['Dickenson and the drive',"1995. Montana against Marshall for the title, in Marshall's own town. Dave Dickenson takes them down the field late and they kick it with 39 seconds to go. 22\u201320.","Next year they went back for a rematch, and Marshall had picked up a receiver named Randy Moss. 49\u201329. So we only get the one. But he's a Great Falls boy, and you'll not find a bar in Missoula that'll let him pay."]],
 'BIG SOUTH':[["Winthrop's turn","2007. Winthrop, eleven seed, beats Notre Dame 74\u201364. First tournament win this league ever had from the main bracket.","The year before, they had Tennessee tied until Chris Lofton hit one falling out of bounds with half a second left. So they went home, sat with it a whole year, and came back. That's not revenge, love. That's patience."],
  ['Asheville scares Syracuse',"2012. UNC Asheville, sixteen seed, leading Syracuse at the half and right there with a minute left. Lost 72\u201365. The whole building was yelling for them.","There was a lane violation and an out-of-bounds call in the last minute that folks in Asheville can still draw for you on a napkin. Six years before it finally happened to somebody. It nearly happened for us."],
  ["The other Curry","2009. Liberty has a freshman nobody else wanted. Averages twenty a night, most of any freshman in the country. Name's Seth Curry.","Big schools said too small. They'd said it about his brother, too, a few years before, and the brother went up the road to Davidson. Seth left us for Duke after that one season. But we had him first, darling. Write that down."]],
 'BIG WEST':[['The biggest final ever',"1990. UNLV was ours, you know. Beat Duke for the title 103\u201373. Thirty points. Nobody has ever won a final by more.","Next year they came in at 34 and 0, same guys, and Duke got them in the semifinal, 79\u201377. Larry Johnson, Stacey Augmon, Greg Anthony. Best team I ever saw not win it. The ocean gives, the ocean takes."],
  ["Hawai'i gets one","2016. Hawai'i, thirteen seed, beats California 77\u201366. First tournament win the islands ever had.","Longest trip of anybody in the field, every time. They were already banned from the next year's tournament when they won it, and they knew. So they played like it was the last wave of the day."],
  ['Irvine breaks through',"2019. UC Irvine, thirteen seed, 31 wins, beats Kansas State 70\u201364. First one ever for the Anteaters.","Coach Russell Turner told them all year they were the better team, seed or no seed, and he wasn't being cute. And yes, the chant is zot. An anteater's tongue goes zot. I don't make the rules, I just love them."]],
 'CAA':[["George Mason's voyage","2006. Eleven seed that plenty of folks said shouldn't be in. They beat Michigan State, North Carolina, Wichita State, then UConn in overtime, 86\u201384. Final Four.","Starting front line was undersized and out-rebounded everyone. Coach Jim Larra\u00f1aga told them the CAA stood for Connecticut Assassins Association before that last one. Florida sank them in the semifinal. Nobody's ever called that a wreck."],
  ['From the First Four',"2011. VCU gets in as one of the last teams, fourth in our league that year. Has to play an extra game just to start. Wins five straight, the last over top-seeded Kansas, 71\u201361.","Shaka Smart had them watch the TV fellas say they didn't belong. They beat teams from five of the biggest leagues in a row. First team ever to go from the First Four to the Final Four. I keep that page of the log laminated."],
  ['The Admiral',"1986. Navy, with David Robinson in the middle, beats Syracuse on Syracuse's own floor and gets to the regional final.","He came to the Academy at six-seven, never a star. He kept growing, and they had to figure out if a man that tall could serve on a ship. That's a CAA team, one game from the Final Four, crewed by actual sailors. Beat that."]],
 'HORIZON':[["Hayward's half-courter","2010 final, Indianapolis, six miles from Butler's gym. Down two to Duke, Gordon Hayward lets it go from half court at the horn. Glass, rim, out. 61\u201359.","Three inches, maybe. Then Hayward went pro, everybody said that was that, and they went back to the final the very next year. Shot 19 percent and lost to UConn, 53\u201341. Two finals in a row, out of this league. Bolt that to the wall."],
  ['Gohlke, 2024',"Oakland, fourteen seed. Jack Gohlke comes off the bench and hits ten threes against Kentucky. Ten. 80\u201376.","He took 335 shots that year and eight of them were from inside the line. Eight. He'd come up from Hillsdale, Division Two. The Kentucky kids were headed for the pros. Gohlke had a green light."],
  ["Milwaukee, twelve seed","2005. Milwaukee beats Alabama, then Boston College, and goes to the Sweet Sixteen. Full-court press the whole way.","Bruce Pearl's team, last year before the big schools came with the truck. They ran into Illinois, who were one loss all year. Twelve seed, commuter school, and they had grown men throwing it out of bounds. Good shift."]],
 'IVY LEAGUE':[['Forty-three to forty-one',"1996. Princeton, thirteen seed, against UCLA, the defending champions. Tied late. Steve Goodrich holds it high, Gabe Lewullis cuts backdoor, layup. 43\u201341.","Pete Carril had announced he was retiring a few days earlier. On the blackboard he'd written it to his players: he was retiring, and he was very happy. UCLA didn't score in the last six minutes. It's the most beautiful thing I own, and I don't own it."],
  ['Harvard beats Yale, 29\u201329',"1968. Both teams unbeaten. Harvard is down 29\u201313 with 42 seconds left and scores sixteen. It ends a tie. The Crimson ran the headline: Harvard Beats Yale, 29\u201329.","Yale's quarterback, Brian Dowling, became B.D. in Doonesbury. Calvin Hill was in that backfield. And on Harvard's line, a young man named Tommy Lee Jones, who later went into another trade."],
  ['Penn goes to the Final Four',"1979. Penn, a nine seed, beats North Carolina in Raleigh, by one, 72\u201371, then Syracuse, then St. John's.","Then they met Magic Johnson, who was up 50\u201317 at the half. One doesn't dwell. An Ivy team played on the same weekend as Magic and Larry Bird, and returned to class on Tuesday."]],
 'MAAC':[["Saint Peter's, God love them","2022. Fifteen seed out of Jersey City. Beats Kentucky 85\u201379 in overtime, then Murray State, then Purdue. First fifteen ever to play for the Final Four.","The gym's called Run Baby Run Arena, and I'm not making that up. Doug Edert, the lad with the mustache, got a chicken wing deal out of it. Kentucky's coach made more in a year than the whole program cost, several times over. Slainte."],
  ['Onions, double order',"2009. Siena and Ohio State, two overtimes, in Dayton, practically Ohio State's kitchen. Ronald Moore ties it at the end of the first, then wins it with four seconds left in the second. 74\u201372.","Same shot, same fella, twice. Bill Raftery on the call: onions, double order! The year before that, they took Vanderbilt by 21. They weren't sneaking up on anybody."],
  ['Flores and Florida',"2004. Manhattan, twelve seed, against Florida. Luis Flores gets 26 and it was never a game. 75\u201360.","Coach was a young Bobby Gonzalez, wound tighter than a watch. The next round they lost to Wake Forest and Chris Paul by four. By four! That's a commuter train school from the Bronx. My uncle still has the ticket. He wasn't there, but he has the ticket."]],
 'MEAC':[['Norfolk State shocks Missouri',"2012. Fifteen seed. Missouri had thirty wins. Kyle O'Quinn goes for 26 points and 14 rebounds and Norfolk State wins 86\u201384.","He looked in the camera after and said we messed up some brackets. Said it messed up his own! One college offered him a scholarship out of high school. One. He played eight years in the league after. Testify."],
  ['Hampton lifts its coach',"2001. Hampton, fifteen seed, against Iowa State. Tarvis Williams drops one in with 6.9 seconds left. 58\u201357.","They were down eleven with eight minutes to go. And when it ended, a player named David Johnson picked coach Steve Merfeld up off the floor with his legs kicking in the air. You've seen that picture. That's our picture."],
  ['Coppin State opens the door',"1997. Coppin State, fifteen seed, beats South Carolina by thirteen. 78\u201365. Then takes Texas down to the last shot and loses by one.","So that's Coppin, Hampton and Norfolk State. For a long time there'd only been a handful of fifteens that ever won, and three of them walked out of our little league. Look at the list and tell me who's got the best aim in March."]],
 'MVC':[['Bird, 33 and 0',"1979. Indiana State's unbeaten and Larry Bird's averaging near thirty. Lost the final to Magic and Michigan State, 75\u201364.","More folks watched that game than any college game before or since. Bird had left Indiana, the big one, after a few weeks and gone home to drive a garbage truck. Then he tried the smaller school. Worked out."],
  ["Farokhmanesh pulls up","2010. Northern Iowa's up one on top-ranked Kansas with 35 seconds left. All he has to do is hold it. Ali Farokhmanesh shoots the three. 69\u201367 final.","Wrong shot. Any coach'd tell you. Went in, though. His dad played volleyball for Iran in the Olympics. Coach Ben Jacobson never said a word about shot selection. Neither will I."],
  ['Sister Jean and Loyola',"2018. Loyola Chicago, eleven seed, first tournament in 33 years. Won the first three games by a total of four points. Ended up in the Final Four.","Then they beat Kansas State by sixteen, so you can't call it luck. Sister Jean was 98, and she did the scouting reports. Had them losing in the Sweet Sixteen on her own bracket. They let her hear about it."]],
 'NEC':[['Fairleigh Dickinson and the giant',"2023. Shortest team in the country against Purdue and a guy who's seven-four. Sixteen seed. 63\u201358, FDU. Second time ever.","They didn't even win our tournament! Merrimack did, and Merrimack wasn't eligible yet, so FDU got the bid. Four wins the year before. And coach Tobin Anderson said on camera, before the game, we can beat Purdue. You believe that? He did."],
  ['Kentucky comes to Moon Township',"2013. Kentucky's the defending champ, misses the big tournament, and has to play an NIT game at Robert Morris. Our gym. Holds about three thousand. 59\u201357, Robert Morris.","Their own arena was booked for the big tournament, so they had to get on the bus. The coach was from Moon Township. John Calipari, hometown boy! Lost right there. You can't write it."],
  ["The Blackbirds","LIU, Brooklyn. Won our tournament three straight years, 2011, '12 and '13. Ran everybody outta the gym.","And they were huge way back, too. Clair Bee's teams won the NIT in 1939 and '41, when that was the big one. 1939, they never lost. The man helped think up the three-second rule. Brooklyn, baby. We don't brag. Yes we do."]],
 'OVC':[['Danero Thomas at the horn',"2010. Murray State, thirteen seed, down one to Vanderbilt, four seconds left. Danero Thomas catches it at the elbow and lets go. 66\u201365.","And two days on they had Butler beat until the last few seconds. Butler went to the final that year. So y'all think on that. A step this way or that, and it's a Racer in the last game."],
  ["Ja's triple-double","2019. Murray State and Marquette. Ja Morant has 17 points, 11 rebounds and 16 assists. 83\u201364, and it felt like more.","A Murray coach found him by accident at a camp, playing three on three in a back gym, on the way to get something to eat. No big school had ever called. Number two pick in the whole country. All for a snack, darlin'."],
  ['Morehead gets Louisville',"2011. Morehead State, thirteen seed, down two. Demonte Harper steps back from three with four seconds left. 62\u201361. Then Kenneth Faried blocks the last shot.","Faried took down more rebounds than anybody in the modern books, over sixteen hundred. Louisville's two hours up the road from us, and we had to go to Denver to beat them."]],
 'PATRIOT':[['Bucknell and Kansas',"2005. Bucknell, fourteen seed, against Kansas. Chris McNaughton banks in a hook with ten seconds left. 64\u201363. First tournament win in the history of this league.","The program had only just begun giving scholarships again. McNaughton was an engineering student from Germany. The next year they won another one. Once is an accident. Twice is a procedure."],
  ['McCollum and Duke',"2012. Lehigh, fifteen seed. C.J. McCollum scores 30 and Duke goes home in Greensboro. In North Carolina, soldier. 75\u201370.","He was a journalism major. He came back for his senior year when he could have gone pro. He weighed barely over a hundred pounds when high school started. Report filed, clean copy, on time."],
  ['Holy Cross, 1947',"National champions. Beat Oklahoma 58\u201347. They had no gymnasium on campus. George Kaftan was the best player there, and a freshman named Bob Cousy came off the bench.","They practiced in a barn. That's the record, not a figure of speech. Came through a tournament that had eight teams in it. No gym, no excuses. I've never raised my voice telling this one. I don't need to."]],
 'SOCON':[["Curry's March","2008. Davidson, ten seed. Stephen Curry gets 40 on Gonzaga, 30 on Georgetown, 33 on Wisconsin. Then loses to Kansas by two, 59\u201357, for the Final Four.","They'd won 25 straight before that one. Virginia Tech, where his daddy played, asked him to walk on. Walk on! The trustees paid for buses and tickets so the students could go. I've had that team on this wall since."],
  ["Selvy's hundred","1954. Frank Selvy of Furman scores one hundred points against Newberry. A hundred. First game ever shown live on TV in South Carolina.","Final was 149\u201395. His mama and a few hundred folks had come over from Kentucky to see him. The last two came at the horn from about half court. You couldn't put that in a song, nobody'd believe it."],
  ['Pegues picks a pocket',"2023. Furman's down two to Virginia. A fifth-year senior gets trapped and throws it away, Garrett Hien finds JP Pegues, and it's good from three with 2.2 left. 68\u201367.","First one Furman had won in the tournament since 1974. And the year before that they'd lost our final to Chattanooga on a shot from near half court at the horn. This old hill keeps its accounts. It just takes its time."]],
 'SOUTHLAND':[["Wallace from the corner","2006. Northwestern State, fourteen seed, down seventeen to Iowa with eight and a half minutes left. Jermaine Wallace falls out of bounds in the corner and lets it go. 64\u201363.","Half a second on the clock. He got his own team's miss and just turned and threw it. Coach Mike McConathy used to sub five fellas at a time, like changing a tire. Iowa got tired, podna. You could see it."],
  ['Lumberjacks at Cameron',"2019. Duke's first in the country and hasn't lost at home to a team from outside its own league in nearly twenty years. Stephen F. Austin steals it in overtime, Nathan Bain goes the whole way. 85\u201383.","A hurricane had wrecked his family's church and home in the Bahamas that fall. After that layup, folks gave his fund more than a hundred thousand dollars in a couple of days. That's a layup with some weight on it."],
  ["McNeese and the boombox","2025. McNeese, twelve seed, beats Clemson 69\u201367. And the most famous man on the team is the manager, walking them in with a boombox round his neck.","They were up 31\u201313 at the half and hung on by their nails. First tournament win that school ever had. The manager, Amir Khan, had a pile of endorsement deals. A manager! Down here everybody eats."]],
 'SUMMIT':[["Bryce Drew's shot","1998. Valparaiso, thirteen seed, down two to Ole Miss. 2.5 seconds left. Long pass, a tip, Bryce Drew from three. 70\u201369. His dad was the coach.","The play was called Pacer, and they'd practiced it all year. Jamie Sykes threw it, a baseball player. Bryce had missed the look right before that one. Oh, and that was this league, just with an older name on the door."],
  ['Oral Roberts, fifteen seed',"2021. Beats Ohio State 75\u201372 in overtime, then Florida 81\u201378. Max Abmas led the whole country in scoring.","They finished fourth in our league that year! Fourth. Then lost to Arkansas by two on a last look that rimmed out, or it's a regional final. So there you go. That's what fourth place looks like up here."],
  ["North Dakota State and Oklahoma","2014. North Dakota State, twelve seed, ties it late and beats Oklahoma in overtime, 80\u201375. Lawrence Alexander hit the three.","Half of Fargo had driven to Spokane, and that's no short drive. The coach, Saul Phillips, danced in the locker room. Taylor Braun and those fellas shot better than anybody in the country that year. It was cold out. It's always cold out."]],
 'SWAC':[['Coach Rob',"Eddie Robinson. Grambling. 408 wins, 1941 to 1997. One school, one wife, one job. More than two hundred of his players went pro.","When he started he lined the field, taped the ankles and wrote the game stories for the paper himself. Went unbeaten and unscored on in 1942. Nobody scored! James Harris, Doug Williams, Willie Davis. That's one man's roll call."],
  ['Rice and the Satellite',"Mississippi Valley State, 1984. Willie Totten throwing, Jerry Rice catching, over sixty points a game. Coach Archie Cooley wore a cowboy hat and they called him the Gunslinger.","No huddle, whole field, five wide, before anybody on TV had a name for it. Totten threw nine touchdowns in one game. They named the stadium after the both of them. Itta Bena, Mississippi. Best receiver who ever lived, and that's his address."],
  ['Air McNair',"Alcorn State, 1994. Steve McNair finishes third for the Heisman out of the SWAC. Folks drove across three states and stood on trucks to see him.","Florida State wanted him, but as a defensive back. He said no, I'm a quarterback, and went to Lorman, Mississippi. Third pick in the draft. Shared MVP of the whole pro league in 2003. Told you. We raise them."]],
 'UAC':[['Pleasant at the line',"2021. Abilene Christian, fourteen seed, down one to Texas. Joe Pleasant, who misses four free throws outta every ten, gets fouled with 1.2 seconds left. Makes both. 53\u201352.","They shot thirty percent and won, because Texas gave them the ball more than twenty times. They'd been in Division One for eight years. The other guys have buildings older than that. Heck, they have trees."],
  ["Scottie from Hamburg","Central Arkansas. Shows up in 1983 about six-one, no scholarship, helping out as team manager. Leaves at six-eight and goes fifth in the draft. Scottie Pippen.","Six rings. Not a single big school ever looked at him. The team wasn't even in Division One then. So when somebody says our league has no history, I point at Conway, Arkansas and I go get more fry sauce."],
  ["North Alabama's three straight","1993, 1994, 1995. North Alabama wins the Division Two title three years running. Nobody had ever done that in the NCAA with a playoff.","They've kept live lions on campus, too, in a habitat with a waterfall. Won 41 games and lost once over those three seasons. New league, sure. They've been old money for a while."]],
 'WCC':[['Hank and Bo',"1990. Loyola Marymount scores 122 a game, most ever. Hank Gathers dies on the floor in our tournament. Two weeks later his friend Bo Kimble shoots his first free throw left-handed, for him. It goes in.","They beat Michigan, the defending champions, 149\u2013115. Reached the regional final. Kimble shot his first one lefty in every game of it, and they kept going in. I don't tell this story fast. I don't tell it every night."],
  ['Nash and Santa Clara',"1993. Santa Clara, fifteen seed, beats Arizona 64\u201361. A skinny freshman from Canada makes six free throws in the last minute. Steve Nash.","He'd written to dozens of schools and one wrote back. One. Arizona scored 25 in a row in that game and still lost. Think about that. Then he went and won most valuable player in the pros, twice. Write people back."],
  ["Russell's Dons","San Francisco, 1955 and '56. Back-to-back titles. Bill Russell and K.C. Jones. Sixty wins in a row.","They had no gym of their own, so they called themselves the homeless Dons. One school offered Russell a scholarship. After him they widened the lane and wrote a rule about touching a shot on its way down. They changed the game to slow down one of ours."]]};
/* ---------- real conversations ----------
   Branching talk about everyday life, written here and picked from by the fan.
   "@who id" starts one, "name: text" is what they say, "> label = name" is an
   answer, and "#key.value" remembers it. "? key.value: text" is how they bring
   it up the next time. What a fan answered stays on their own device. */
const SCRIPT=`
@dot laundry
start: I live over a laundromat. Every night at eleven somebody runs one single towel. One. I've started timing my life by it.
> Have you gone down to look? = look
> Maybe it's a really good towel = towel
> Doesn't the noise bother you? = noise
look: Once. Older fella, suit and tie, reading the paper. He nodded at me like we were both at the office. I went back upstairs and I've thought about him ever since.
> What do you think his story is? = story
> You should've said hello = hello
towel: That's what I said! My sister thinks he's lonely. I think he's found the one warm thing in his day and he's protecting it.
> I've got something like that = mine
> Your sister might be right = hello
noise: It did for a month. Then I went to stay at my cousin's, dead quiet, and I couldn't sleep. You don't notice what's holding you up till it stops.
> That's kind of beautiful = story
> Buy a noise machine = machine
machine: I did. It has a setting called Dryer. I felt so seen I nearly cried in the shop.
story: I decided he's retired and never told anybody. Leaves the house at eight, comes home at six. The towel's his overtime. Don't take that from me, I'm attached to it.
hello: I know. I had the words and everything. Then the dryer buzzed and he folded that towel like it was a flag. You don't interrupt a man doing that.
mine: Yeah? Go on, what is it?
> Coffee before anyone's awake = coffee #warm.coffee
> A long drive with no reason = drive #warm.drive
> One show I've seen ten times = show #warm.show
coffee: That's the best hour there is. The day hasn't asked you for anything yet.
drive: Windows down, no map? I respect it. That's thinking with your hands full.
show: Because you know nobody gets hurt who wasn't hurt the last time. That's not lazy. That's rest.
? warm.coffee: Did you get your quiet coffee this morning, or did somebody wake up?
? warm.drive: Been on any of those drives to nowhere lately?
? warm.show: Still on your eleventh time through that show?

@dot locks
start: I'm taking a night class. Locksmithing. Don't laugh. I got locked out in the rain in October and swore never again.
> Can you pick one yet? = pick
> Why not just hide a key? = key
> I'd love to take a class = class
pick: A padlock. Took me forty minutes. Then I sat there with it open in my hand and nobody to show, so I locked it and did it again.
> I'd have wanted to see it = see
> What does it feel like? = feel
key: I did hide a key. I hid it so well that I took a class.
> That's fair = feel
> Where was it? = where
where: In the rain boots. Which were inside.
feel: You push one little pin at a time and every one of them lies to you. Then the last one gives, and it's like somebody finally telling you the truth.
> Sounds like people = people
> Sounds stressful = stress
people: That's what the teacher says! Except he says it about his ex-wife, and then we all look at our locks.
stress: It's the only two hours a week nobody can ask me for ketchup. I'd do it with my eyes shut. That's week nine, actually.
see: Next time I'll bring it in. You'll have to act amazed, though. I need the full forty minutes of amazed.
class: In what?
> Cooking = cook #class.cooking
> A language = lang #class.language
> Something with my hands = hands #class.workshop
cook: Good one. You get to eat your homework. Just don't start with bread. Bread knows when you're new.
lang: Pick the one your favorite food comes from. You'll have a reason to get the words right.
hands: Wood, clay, engines, doesn't matter. There's nothing like pointing at a thing and saying that wasn't there this morning.
? class.cooking: Did you ever look into that cooking class?
? class.language: So how do you say 'more fries' in your new language?
? class.workshop: Have you made anything yet? I want to see something lopsided.

@dot speech
start: You're good with words, right? My little brother's getting married and I have to give a speech. I've got one line and it's his name.
> Start with something funny = funny #speech.funny
> Start with something true = true #speech.true
> Keep it under a minute = short #speech.short
funny: I've got funny. When he was six he ran away from home. He made it to the porch. He took a lamp.
> Use the lamp = lamp
> Why a lamp? = why
true: The true thing is he used to wait up for me. I'd come home from a double shift and he'd be asleep on the stairs with his shoes on, in case I needed something.
> Say exactly that = exactly
> You'll cry = cry
short: A minute! I like you. My uncle spoke at my cousin's wedding for so long the cake had a birthday.
> What would you say in a minute? = exactly
> What did he talk about? = uncle
uncle: Drainage. I wish I was joking. There was a diagram.
why: I asked him that. He said, 'So you could see me leaving.' Six years old. I've never recovered.
> That's your opening line = lamp
> That's your closing line = exactly
lamp: Oh, that's good. And then I hand them a lamp. That's the gift. That's the whole speech. I've got to write this down.
exactly: Just say it plain? Yeah. Every time I dress it up it starts to sound like somebody else's brother.
cry: I'll cry at the parking. I've made my peace with it. I'm wearing the cheap mascara so it at least looks like a decision.
? speech.funny: I opened with the lamp. The whole room lost it, and then he lost it. Thank you for that.
? speech.true: I told them about the stairs. Plain, like you said. You could hear the ice in the glasses.
? speech.short: Fifty-two seconds, that speech. My uncle asked if I was unwell.

@dot ruth
start: Some man keeps leaving messages on my phone for a Ruth. He tells her about his garden. I'm not Ruth.
> Did you tell him? = tell
> What does he say? = says
> Block the number = block
tell: I tried. He's got one of those machines that picks up. So now I've left a message telling him he's leaving messages. We're basically pen pals.
> What did he say back? = back
> Is he all right? = right
says: The beans are up. The neighbor's cat is a criminal. Then he always says, 'Well, that's all from here.' It gets me every time.
> Keep the messages = keep
> Who do you think Ruth is? = who
block: I had my thumb on it. Then he said the tomatoes finally came in, and I'd been worried about those tomatoes.
> So you're Ruth now = who
> That's sweet, honestly = keep
back: He said, 'Well, whoever you are, you've got a kind voice, and the beans are up.' He still calls on Sundays.
right: I wondered. So I called at a time he'd be in. He's fine. He said he knew it was the wrong number by the second week. He just liked that somebody was listening.
who: His sister, I think. He talks to her like somebody who knew him when he was small. You can hear it. The voice gets younger.
keep: I have. All eleven. On a bad day I play the one about the scarecrow. It has his good hat on, and he's furious about how well it wears it.

@dot nine
start: Quick one, and don't think about it. When you were nine, what were you going to be?
> An astronaut = space #nine.astronaut
> Something with animals = vet #nine.vet
> Famous = famous #nine.famous
> I never knew = never #nine.never
space: And when did you stop looking up?
> I didn't = still
> When the bills started = bills
vet: Everybody loves the puppies. Nobody at nine thinks about the goat.
> I'd have been great with the goat = still
> I thought about the goat = bills
famous: For what?
> Singing = still
> I hadn't got that far = bills
never: Me neither. Teacher made us draw it. I drew a big blank window and she wrote 'very imaginative.' It was a blank window.
> What would you draw now? = window
> I like the window = window
still: Good. Hold on to a bit of that. The nine-year-old's usually the one who had the right idea and the wrong shoes.
bills: Yeah. That's how it goes. But you know, nobody's checked on that kid in a while. You could let them pick what you do on Saturday.
window: Honestly? The same window. But there'd be somebody waving in it. That's about all I ever wanted, turns out.
? nine.astronaut: Clear sky tonight, astronaut. I looked up on the way in and thought of you.
? nine.vet: Blitz limped at me for a whole shift. You're the nearly-vet. It was for a fry, wasn't it?
? nine.famous: There you are, superstar. I told the kitchen somebody famous was coming.
? nine.never: I drew it, you know. The window. I put somebody waving in it. It's on my fridge.

@dot plant
start: I've got a plant named Gerald. He's dying, but he's been dying for four years, so at this point it's a personality.
> How often do you water him? = water
> Why Gerald? = why
> Maybe let Gerald go = go
water: When he looks sad. But he always looks sad, so I was drowning him. Now I water him when I look sad.
> Is that working? = working
> Who waters you? = who
why: He came with the name. There was a little card. Somebody left him on the bus with a note: 'His name is Gerald. I'm sorry.'
> Sorry for what? = sorry
> You had to take him = working
sorry: That's what I've been trying to find out for four years.
go: I tried. I put him out by the bins. I got to the corner, went back, and apologized to a plant out loud, in front of a jogger.
> The jogger gets it = working
> You're a good person = who
working: He put out a leaf on Tuesday. One leaf. I called my mother. She said, 'That's nice, are you seeing anybody?'
who: Huh. You just come in here for fries and say a thing like that? I'd better go check on table four before I answer you.

@dot box
start: Want to know what's in the lost and found? One glove, a trophy for third place in something, and a wedding ring.
> A wedding ring? = ring
> Third place in what? = third
> One glove. Always one glove = glove
ring: Eight months now. I polish it. I figure somebody either lost it and is heartbroken, or left it and isn't. I can't tell which from the ring.
> Which do you hope? = hope
> Is there writing inside it? = inside
inside: 'Took you long enough.' That's all. No names. I laughed for a day and then I got a bit quiet.
> I love them already = hope
> They'll come back for it = hope
hope: I hope they're old, and they've got the same argument about it every night, and one of them knows exactly where it is and is waiting to be asked.
third: It doesn't say! Just 'Third Place, 1' and then it's snapped off. So it's one of something. I tell the new kids it's mine.
> What do you say you won it for? = won
> Third's respectable = won
won: Changes every time. Last week it was ballroom. The week before, it was pie. Nobody's ever asked a follow-up question. You'd be the first.
glove: Where do the other ones go? I think there's a person out there with two hundred left hands' worth of gloves, living well.

@dot road
start: I nearly left once, you know. Packed the car, drove till the radio stations changed, and pulled in for pie.
> And then? = then
> What were you leaving? = leaving
> What kind of pie? = pie
pie: Rhubarb. And see, you asked the right question, because the pie's what did it.
> The pie turned you around? = then
then: The woman pouring coffee looked at me and said, 'Running to or running from?' And I didn't have an answer, so I had another slice.
> Which was it? = which
> She sounds wise = wise
leaving: Nothing bad. That was the trouble. If it had been bad I'd have had a direction.
> So what brought you back? = then
> I know that feeling = feeling
which: From, I think. You can tell because you check the mirror more than the road.
wise: She'd had practice. It's on a highway. Everybody who sits at that counter's in the middle of something. That's when I thought, I could do that. I could be the counter.
feeling: Do you? Are you staying or going?
> Staying = stay #road.staying
> Going, I think = going #road.going
> Ask me tomorrow = tomorrow #road.deciding
stay: Then stay on purpose. It's a whole different thing from just not leaving.
going: Then eat first. Nobody ever made a good decision on an empty tank or an empty stomach.
tomorrow: That's the most honest thing anybody's said to me all week. Come sit when you know.
? road.staying: Still here, I see. On purpose?
? road.going: Hey, I half thought you'd be three states away. Did you go, or are you still packing?
? road.deciding: You said to ask you tomorrow. It's tomorrow. Staying or going?

@bar day
start: You sat down like somebody putting down groceries. Long day?
> The longest = long #day.long
> Good one, actually = good #day.good
> It was just a day = plain
long: Do you want to talk about it, or do you want me to talk about something else until it goes away?
> Talk about it = work
> Something else, please = else
work: Work, people, or your own head?
> Work = job
> People = people
> My own head = head
job: Here's what I've learned from this side of the counter. Nobody ever sits down and says, 'I wish I'd answered that email faster.'
people: People are ninety percent tired and ten percent whatever they said to you. It doesn't make it right. It makes it smaller.
head: That's the worst neighborhood to be in after dark. Stay where the lights are on for a while. No charge for the lights.
else: All right. A man came in once and ordered a glass of milk and a map. Studied the map, finished the milk, said, 'Well, that explains it,' and walked out. I think about him weekly.
> Explains what? = map
> What was the map of? = map
map: Ohio! Just Ohio! I've been over it with a magnifying glass.
good: Then tell me the best minute of it. Not the day. The minute.
> Somebody laughed at my joke = laugh
> I finished something = finish
> It was quiet = quiet
laugh: That'll carry you a week. I've lived on worse.
finish: And did you stop and look at it? Go on, look at it now. I'll wait. That's the bit everybody skips.
quiet: Now that's rich living. People save up all year for one of those.
plain: I like those. Nobody writes songs about them, but add them up and that's your life. How'd you spend it?
> Mostly at a screen = screen
> Mostly outside = outside
screen: Then look at something far away for a minute. That neon over there's yours. Take your time.
outside: I can tell. You've got weather on you. It suits you.
? day.long: You had a long one last time you were in. Did it let up?
? day.good: Last time you'd had a good day. I've been hoping you'd have another.

@bar sleep
start: Do you sleep? I've been asking everybody. I'm up at three every night like I've got an appointment.
> Same here = same #sleep.badly
> Like a stone = stone #sleep.well
> What do you do at three? = three
same: So that's you, me, the baker, and whoever that is with the light on across the street. We should have a newsletter.
> What would be in it? = letter
> What do you think about? = three
letter: Page one, everything you said wrong in second grade. Page two, is that noise the fridge. Back page, a puzzle.
stone: Don't say that so loud. There are people in here who'd follow you home to learn how.
> No secret, just tired = tired
> I leave my phone in the kitchen = phone
tired: Good tired or worn-out tired? There's a difference. One of them you earn and one of them gets charged to you.
phone: In the kitchen! Like an animal that isn't allowed on the bed. That's genius. I'm doing that tonight.
three: I reorganize the spice rack in my head. By cumin I'm usually gone. Paprika, if I'm worried.
> What are you worried about? = worried
> I count backward = count
worried: The usual. If I've been a decent friend. If I left the back light on. They weigh exactly the same at three in the morning, have you noticed that?
> Go check the light = light
> You're a decent friend = friend
light: It's always off. It's never once been on. And I've never once regretted checking.
friend: You've known me ten minutes. But I'll take it. I'll have that one with the paprika.
count: From what? Because I tried a thousand once and got to one, and then I was awake and proud of myself.
? sleep.badly: Any better at three in the morning? I got as far as oregano.
? sleep.well: Here's the good sleeper. Don't look so rested, you'll start something.

@bar friend
start: Here's one that's been following me around. Is there somebody you used to talk to every day, and now you don't, and nothing even happened?
> Yeah. One in particular = one #friend.call
> Everybody, honestly = every
> We picked it back up = back
one: And whose turn is it?
> Mine = mine
> Theirs = theirs
> We both think it's the other = both
mine: Then you've got the easy half. You don't need a reason. 'I saw a dog that looked like you' has worked since the telephone.
theirs: Maybe. Or they're sitting in some other bar saying it's yours. I've poured for both sides of that one on the same night.
both: That's how you lose ten years, politely. One of you has to be rude enough to say hello.
every: It's not you. Nobody tells you that friends take the same work as a garden, and by the time you find out you're looking at a lot of weeds.
> So where do I start? = start2
> Some of them were weeds = weeds
start2: One. Not the whole garden. One, on a Tuesday, with no occasion. Occasions scare people.
weeds: Ha! Fair. Then you've got more room than you thought.
back: Did you? How'd that go?
> Like no time had passed = time
> Awkward, then good = awkward
time: That's how you know. It's like finding money in a coat, except the money's glad to see you, too.
awkward: Awkward's just the door sticking. You push, and then you're in the kitchen again.
? friend.call: So, did you ever call them? The one you told me about?

@bar dish
start: Everybody can cook one thing. I don't care how helpless they are. What's yours?
> Eggs. Only eggs = eggs #dish.eggs
> Something my family makes = family #dish.family
> I can burn water = burn
eggs: Then you'll never go hungry and you'll always have breakfast company. How do you do them?
> Low and slow = slow
> Fast and loud = fast
slow: Patience in a pan. You'd make a good bartender.
fast: Crispy edges? Good. An egg should know something happened to it.
family: And did they write it down, or was it 'until it looks right'?
> Until it looks right = right
> There's a card somewhere = card
right: That's not a recipe, that's a haunting. You make it for years and one day it tastes like the kitchen you grew up in, and you have to go stand outside for a minute.
card: Find that card. Take a picture of it. The stains are half the recipe.
> I should make it this week = week
> Nobody makes it like they did = nobody
week: Do. And make too much. That's the rule with those. It isn't the same dish if there's none left over.
nobody: No. They don't. But somebody's going to say that about yours one day, and you won't even have known you were doing it.
burn: I had a roommate who set fire to a salad. I still don't know. He didn't either. We just both looked at it.
> How is that possible? = salad
> I feel better now = salad
salad: Croutons. It's always the croutons. Point is, he's got a restaurant now. There's hope for you.
? dish.eggs: Had any good eggs lately? I tried it with the crispy edges. I'm a changed person.
? dish.family: Did you make it? The family one? Tell me there was too much.

@bar chess
start: Those two that used to sit at the end there. Every Thursday for years, a chessboard, hardly a word between them. One week one of them says, 'Sorry, I've never asked. What's your name?'
> No! After all that time? = years
> What did the other one say? = say
> What happened to them? = happened
years: Years! They knew how the other one took his coffee. They knew he hummed when he was losing. They'd just gone past the point where you can ask.
> I've done that with a neighbor = neighbor
> So what did he say? = say
say: He said, 'I was hoping you wouldn't. I've forgotten yours, too.' And they'd never told each other to begin with. They laughed so hard they knocked the board over.
> Who was winning? = win
> And then? = happened
win: Nobody knows! It's the great unsolved case of this establishment. They both say they had it.
neighbor: How long?
> Two years = neighbor2
> I've got them saved as 'Dog Guy' = dog
neighbor2: That's nothing. Bring over something baked and say, 'I'm terrible with names.' Everybody's terrible with names. It's the one thing we all are.
dog: And he's got you down as something, too. You'd better find out what. For all you know, you're 'Recycling.'
happened: One of them moved to be near his daughter. They play by mail now. The other one still comes in Thursdays, sets up the board, and opens the envelope right there at the counter.
> That's friendship = end
> Does he still hum? = hum
hum: Louder. I think it's so the other one can hear.
end: I think so, too. No fuss, no speeches. Just, 'Knight to f3,' and a stamp.

@bar advice
start: I collect bad advice. Somebody told me once, 'Never fix a roof when it isn't raining.' What's the worst you've ever been given?
> Just be yourself = self
> Follow your passion = passion
> Sleep on it = sleep
self: Which one, though? There's the one that sings in the car and the one that says 'no worries' when there are several worries.
> The car one = car
> The several worries one = several
car: Then more people should ride with you.
several: I know that one. Pours a lot of drinks, that one. You're allowed to put a worry on the counter in here, you know. We've got coasters.
passion: Mine was the accordion. If I'd followed it, I'd be alone on a hill, and everybody would be glad of the hill.
> Do you still play? = play
> What should people follow? = follow
play: Once a year. The neighbors get a card in advance.
follow: Whatever you do when you're supposed to be doing something else. Nobody has to tell you to do that one. It's just sitting there, being obvious.
sleep: I've slept on things. You wake up, and it's the same thing with a crease in it.
> What works better? = walk
> Sometimes it helps = helps
walk: Say it out loud to somebody who won't fix it. Halfway through you hear yourself, and there's your answer. That's what this counter's for. I don't do a thing.
helps: It does. Sometimes what you had was a big problem, and sometimes what you had was no dinner.

@bar song
start: Do you have a song you can't hear in public? One comes on in a shop and suddenly you're very interested in the soup?
> Oh, absolutely = yes
> I'm the soup person = yes
> Not one. I'm solid = solid
yes: Who's in it? You don't have to say the name. Just who.
> Somebody I miss = miss
> An old version of me = old
> A summer, more than a person = summer
miss: Then let it play one time, all the way through, at home with the lights on. It's not a trap. It's just the only way they've got of knocking.
old: Were you happier, or just younger? People mix those up. I did for about ten years.
> Younger = younger
> Happier, I think = happier
younger: Right. You had better knees and worse ideas. Keep the song. Let the haircut go.
happier: Then something in there's worth going back for. Not all of it. One thing. What did you do then that you don't do now?
> Saw people more = more
> Made things = made
more: Well, look at you. You came out tonight. That's a start, and I'll swear to it.
made: Then make a bad one this week. A really poor one. You've got to run the rust out of the tap first.
summer: Those are the worst. You can call a person. You can't call a July.
solid: Everybody says that. And then they're in a dentist's waiting room and the oboe comes in. I'll be here.

@bar dinner
start: Slow-night question. One dinner, one empty chair, anybody at all. Who sits down?
> Someone I've lost = lost
> A complete stranger = stranger
> Me, twenty years from now = future
lost: Yeah. Mine too. I wouldn't even ask them anything big. I'd just want to hear them complain about the parking.
> What would you cook? = cook
> I'd ask the big things = big
big: Would you? I think I'd get as far as 'Pass the salt' and that would be the best sentence of my life.
cook: Whatever they always sent back. I'd finally get it right, and they'd say it needed salt, and I'd be so happy.
stranger: Oh, brave. You could get anybody. You could get a tax man.
> I'd take my chances = chances
> A tax man has stories = tax
chances: That's my whole job, you know. Every night the door opens and I get another one. I've only been disappointed twice, and one of those was a magician.
tax: You're not wrong. A man like that knows who bought the boat.
future: What's the first thing you'd look at?
> If I look happy = happy
> My hair = hair
> Who I came with = who
happy: I'd put a pie on it that you do. You don't strike me as somebody who stops halfway.
hair: Honest. I'd have looked at mine first, too, and then asked for the window seat.
who: That's the one, isn't it? Everything else on the menu's a side dish.

@bar small
start: I'm keeping a list of small wins. This week, the good scissors were where they're supposed to be. What have you got?
> I hit every green light = green
> I said no to something = no #win.no
> I've got nothing = nothing
green: All of them? That's not a small win. That's the universe holding the door.
no: Out loud? To their face?
> By text = text
> To their face = face
text: Still counts. Did you add three excuses?
> Only two = two
> None = none
two: That's progress. Next time, one. I'm working up to just 'No, thank you,' like some kind of duke.
none: None! Put that at the top of the list. I'm underlining it.
face: And did the sky fall in?
> Not even a little = none
> A bit, yes = bit
bit: It does that for about a day. Then it turns out to be the right size for a sky again.
nothing: Did you eat today? Did you make it here? Did you hold a door?
> I held a door = door
> I made it here = here
door: Then somebody else has you on their list. That's how it works. It's a pyramid scheme, but for nice.
here: Well, then. That's one. I'll write it down next to the scissors.
? win.no: Said no to anybody lately? I told a man 'No, thank you' on Monday. Like a duke.
`;
const SCENES={},RECALL={};
SCRIPT.trim().split('\n\n').forEach(b=>{const[h,...l]=b.split('\n'),[,who,id]=h.match(/^@(\w+) (\w+)$/),N={};let n=null;l.forEach(x=>{let m;if(m=x.match(/^> (.+?) = (\w+)(?: #(\S+))?$/))n.go.push([m[1],m[2],m[3]||'']);else if(m=x.match(/^\? (\S+): (.+)$/))RECALL[m[1]]=m[2];else{m=x.match(/^(\w+): (.+)$/);n=N[m[1]]={t:m[2],go:[]}}});(SCENES[who]=SCENES[who]||{})[id]=N});
// What this fan told each of them, and which talks they have had. It never leaves the device.
const minds=(()=>{try{const v=JSON.parse(store.get('talks'));return v&&typeof v==='object'?v:{}}catch(e){return{}}})();
const mindOf=()=>{const k=WHO==='dot'?'dot':'bar:'+ROOM.name,v=minds[k];return minds[k]=v&&Array.isArray(v.had)&&v.told&&typeof v.told==='object'?v:{had:[],told:{}}};
const keepMind=()=>store.set('talks',JSON.stringify(minds));
function deep(){const L=SCENES[WHO==='dot'?'dot':'bar'],m=mindOf();let l=Object.keys(L).filter(k=>!m.had.includes(k));if(!l.length){const last=m.had[m.had.length-1];m.had=[last];l=Object.keys(L).filter(k=>k!==last)}const id=some(l,1)[0];m.had.push(id);keepMind();step(L[id],'start')}
function step(N,at){const n=N[at];say(n.t,[...n.go.map(([t,to,note])=>[t,()=>{if(note){const[k,v]=note.split('.');mindOf().told[k]={v,at:Date.now()};keepMind()}step(N,to)}]),...(n.go.length?[]:[["Keep talking",deep]]),back])}
// Something you said last time comes up again, once, on a later visit.
function recall(){const T=mindOf().told,k=Object.keys(T).find(k=>!T[k].used&&Date.now()-T[k].at>6e5&&RECALL[k+'.'+T[k].v]);if(!k)return'';T[k].used=1;keepMind();return RECALL[k+'.'+T[k].v]}
/* ---------- Dot, who waits tables in every room ----------
   The bartender argues; Dot notices things. She is a character, so what she says
   is small talk, and the only facts she gives are the ones on the screens. */
const DOT={
 hi:["Hey, you. Hungry, or just holding up my floor?","Careful, hot plates. What do you need?","There you are. I had you down as a corner-table person.","If you want an argument, that's the bar. If you want fries, that's me.","Two seconds. Okay, one second. Hi."],
 gossip:[["The cook sings when he thinks the fan's on.","Is he good?",["He's loud. That's most of it.","He only knows one song, and he only knows half of it."],"What does he sing?",["The fight song of whoever's losing. He's soft.","Something about onions. I think he wrote it."]],
  ["Blitz has a favorite table and it isn't the one you'd think.","Which one?",["Whoever drops things. He's not sentimental.","The one with the smallest kid. Pure strategy."],"It's me, isn't it?",["You dropped a fry once. He remembers.","Don't tell the others."]],
  ["Somebody's been winning at the games and won't leave a name.","Was it you?",["I have never once been on break.","I plead the apron."],"I'll find out",["Check who's got butter on their thumbs.","Good. Then tell me, I want a rematch."]],
  ["Two people came in wearing rival jerseys and left sharing a pie.","That's sweet",["It was pecan. Anybody would.","They still argued. Just with their mouths full."],"That's wrong",["The bartender said the same. Had to sit down.","Take it up with the pie."]],
  ["There's one stool that wobbles. I'm not saying which.","Tell me",["It's the one everybody fights over.","Where's the fun in that?"],"Fix it",["It's got character. And a folded coaster.","It's on the list. The list wobbles, too."]]],
 rather:[["Know how every movie ends, or never finish another one?","Know the end","You'd still cry. Knowing never helped anybody.","Never finish","So everyone's still alive in there somewhere. I like you."],
  ["A house by the sea with bad plumbing, or a perfect one by a highway?","The sea","Bring a bucket and a good attitude.","The highway","You can call the traffic an ocean. I've done it."],
  ["Talk to animals, or speak every language?","Animals","Blitz would never shut up. I've seen his face.","Languages","You'd find out what the cook says about us."],
  ["Always ten minutes late, or always an hour early?","Late","But you'd have the best excuses in town.","Early","An hour's a whole book chapter. You win."],
  ["Give up cheese, or give up music?","Cheese","A moment of silence for the nachos.","Music","That's the coldest thing anybody's said at my table."],
  ["One wish now, or three wishes when you're seventy?","One now","Go on, then. Don't tell me. It's all over your face.","Three later","You'd spend one on your knees. Trust me."],
  ["Be the funniest person in the room, or the kindest?","Funniest","Then you'd better be kind about it.","Kindest","They're the ones people save a seat for."],
  ["Read minds, or never be misheard again?","Read minds","You'd learn about a lot of songs stuck in heads.","Never misheard","I once brought a man a wrench. He'd said ranch."],
  ["Snow every winter, or summer all year?","Snow","For the first hour. Then it's just a wet chore with good lighting.","Summer","You'd miss sweaters. Everybody misses sweaters."],
  ["Lose your keys every day, or your place in every book?","Keys","Come see me. I'm nearly a locksmith.","My place","So every book's a surprise twice. That's not even bad."]]};
const pair=k=>{const i=draw1('d'+k,DOT[k].map((_,i)=>i));return DOT[k][i]};
// She says something, you pick a comeback, she gets the last word.
function chat(k){const[t,a,A,b,B]=pair(k),on=l=>()=>say(draw1('d'+t+l[0],l),[['Go on',()=>chat(k)],back]);say(t,[[a,on(A)],[b,on(B)],back])}
function rather(){const[q,a,A,b,B]=pair('rather'),on=(t,e)=>()=>{act(e,dot);say(t,[['Ask me another',rather],back])};say(q,[[a,on(A,'High five')],[b,on(B,'Raise a glass')],back])}
// She guesses your order; right or wrong, you can have it.
function guess(n=0){const l=[...foods().map(([name,kind])=>({name,kind})),...drinks().map(([name,c])=>({name,c,drink:1}))],i=draw1('dguess',l.map((_,i)=>i)),o=l[i],nm=[...MENU,...DRINKS].some(m=>m[0]===o.name)?o.name.toLowerCase():o.name;
  say(n>2?`You're hard to read. Last try. Is it ${nm}?`:draw1('dg',[`Don't tell me. I'm hearing ${nm}.`,`Let me see. You want ${nm}. Final answer.`,`You've got a face that says ${nm}.`]),[["That's it",()=>{act('Cheer',dot);order(o)},{main:1}],n>2?['Not even close',()=>say("Then you're ordering off the menu like everybody else.",[['Show me the menu',menu],back])]:['Nope',()=>guess(n+1)],back])}
function dotGame(){const x=GAME;if(!x)return say("Nothing on the big screen this minute. Best time to order, honestly.",[['Order something',menu],back]);const a=school(x.away),h=school(x.home);
  say(x.hs==null?`${a} at ${h} is next up. Get your food in before it starts, or you'll be waving at me all night.`:x.state==='FINAL'?`That one's done. ${x.hs>x.as?h:a}, ${Math.max(x.hs,x.as)}\u2013${Math.min(x.hs,x.as)}. I was carrying plates for most of it.`:x.hs===x.as?`Tied at ${x.hs}, ${a} and ${h}. Nobody's ordered in ten minutes.`:`${x.hs>x.as?h:a} up ${Math.max(x.hs,x.as)}\u2013${Math.min(x.hs,x.as)} last I walked past.`,[[`I'm for ${a}`,()=>{act('High five');say(draw1('dfor',["I'll put you near the friendly tables.","Noted. I'll bring extra napkins.","Loud or quiet about it? I seat by volume."]),[back])}],[`I'm for ${h}`,()=>{act('High five');say(draw1('dfor',["I'll put you near the friendly tables.","Noted. I'll bring extra napkins.","Loud or quiet about it? I seat by volume."]),[back])}],back])}
function dotGood(){const f=foods()[0],d=drinks()[0],go=(name,o)=>[name,()=>order(o),{pic:picture(o)}];say(draw1('dgood',[`The ${f[0]}. I've watched people go quiet over it.`,`${f[0]} and a ${d[0]}. That's what I'd have, if I ever sat down.`,`Everybody asks. It's the ${f[0]}. It's always the ${f[0]}.`]),[go(f[0],{name:f[0],kind:f[1]}),go(d[0],{name:d[0],c:d[1],drink:1}),['The whole menu',menu],back],'food')}
function dotCrowd(){const n=regulars.length;say(n?`${n===1?'One other fan':`${n} other fans`} in here right now. ${draw1('dcrowd',["Go say hi, they don't bite. The wings are for that.","Good ones, too. Nobody's stacked a glass on the dog.","Pull up a chair. That's what the chairs are for."])}`:draw1('dnone',["Just you, me and the bartender. Best service you'll ever get.","It's quiet. I like it, but don't tell the owner.","Nobody yet. You get to pick the good seat."]),[back])}
function dotKeeper(){const k=keeperName();say(draw1('dkeep',[`${k}? All bark. Tips me in pretzels.`,`Ask ${k} one question about the ${HALL?league():'old days'} and you'll need a second drink.`,`${k} polishes that same glass when the game's close. Watch.`,`${k} says I never watch the games. I watch the tables. The tables are better.`]),[['Should I go ask?',()=>say("Go. I'll bring your food over there. It'll be cold by the end of the story.",[[`Talk to ${k}`,()=>openTalk()],back])],back])}
const dotMenu=()=>[['Order something',menu,{main:1}],["Let's talk",deep],['Any gossip?',()=>chat('gossip')],['Ask her something',()=>say(draw1('dask',["Go on, I've got one free hand.","Ask away. Walk with me.","If it's about the wifi, no."]),dotMore())],['See you',()=>show(null)]];
const dotMore=()=>[["What's good here?",dotGood],['Guess my order',()=>guess()],["What's the score?",dotGame],['Would you rather',rather],["Who's in tonight?",dotCrowd],[`What's ${keeperName()} like?`,dotKeeper],back];
// Walk up to her; if you are sitting down, she comes to you.
function openDot(){
  show(null);showRing(false);const beside=p=>[[1.05,0,0],[-1.05,0,2],[0,1.05,3],[0,-1.05,1]].filter(o=>!blocked(p.x+o[0],p.y+o[1])).sort((a,b)=>{const f=p===me?dot:me,D=o=>Math.hypot(p.x+o[0]-f.x,p.y+o[1]-f.y);return D(a)-D(b)})[0];
  const open=()=>{talkFace('dot','Dot',dot);say(recall()||draw1('dhi',DOT.hi),dotMenu())};
  if(me.seat){const q=beside(me);if(q&&!calm&&Math.hypot(dot.x-me.x,dot.y-me.y)>1.5&&!onJob(dot))walk(dot,me.x+q[0],me.y+q[1],()=>{dot.dir=q[2];kick()});return open()}
  if(dot.y<2.6)return open();dot.path=[];dot.then=null;const q=beside(dot);if(!q)return open();walk(me,dot.x+q[0],dot.y+q[1],()=>{me.dir=q[2];dot.dir=(q[2]+2)%4;open()})}
/* ---------- ordering ---------- */
const picture=o=>{const c=el('canvas','lgDish');c.width=c.height=72;c.setAttribute('aria-hidden','true');const q=c.getContext('2d');q.scale(2,2);dish(q,o,18,o.drink?28:25);return c};
const foods=()=>[[keeper()[2][0],keeper()[2][1]],...MENU],drinks=()=>[keeper()[3],...DRINKS];
function menu(){say(draw1('menu',["Kitchen's open. What'll it be?","Pick something. It's all on the house.","The first one's what we're known for.","You look hungry. What sounds good?"]),
  [...foods().map(([name,kind])=>{const o={name,kind};return[name,()=>order(o),{pic:picture(o)}]}),...drinks().map(([name,c])=>{const o={name,c,drink:1};return[name,()=>order(o),{pic:picture(o)}]}),back],'many food')}
function order(o){
  if(!me.seat){const s=(WHO==='dot'&&SEATS.find(s=>!s.bar&&!s.sofa&&!s.by))||SEATS.find(s=>s.bar&&!s.by)||SEATS.find(s=>!s.by);if(!s)return say('Every seat is taken. Grab one when it opens and I\'ll feed you.',[back]);sitAt(me,s)}
  ORDERS=ORDERS.filter(x=>!x.drink!==!o.drink);ORDERS.push({...o,bites:BITES,state:o.drink?'pour':'kitchen',at:performance.now()});tell(`You ordered: ${o.name}.`);fed();if(WHO==='dot')act('Note',dot);
  say(WHO==='dot'?draw1('dorder',[`${o.name}. Got it. I don't write things down, I just worry.`,`One ${o.name}. Don't move, I'll find you.`,`${o.name}, good. That plate's lighter than the wings.`,`${o.name}. Sit tight and guard the napkins.`]):o.drink?draw1('pour',[`One ${o.name}, coming up.`,`${o.name}. Good call.`,`${o.name}, nice and full.`]):draw1('cook',[`${o.name}! You heard it, kitchen!`,`One ${o.name}. Won't be long.`,`${o.name}. That's the right answer.`]),[[o.drink?'And some food':'And a drink',menu],back,['Thanks',()=>show(null)]])}
const ORDER_SAYS={pour:'Being poured',ready:'Ready at the bar',kitchen:'In the kitchen',pass:'Ready at the kitchen',fetch:'Being picked up',lift:'Being picked up',carry:'On its way to you',serve:'On its way to you',here:'In front of you'};
const served=()=>ORDERS.find(o=>o.state==='here'&&o.bites>0);
// Food is cooked and waits in the kitchen window, a drink is poured and waits at
// the end of the bar. Dot goes and gets it, carries it over and sets it down; at
// the bar the bartender does. One thing at a time each.
const onJob=p=>ORDERS.some(o=>o.by===p&&/fetch|lift|carry|serve/.test(o.state)),barEnd=()=>COUNTER.x+6.72;
const leaveBar=()=>!BAR&&dot.y<2.6?[{x:barEnd(),y:1.2},{x:barEnd(),y:3.45}]:[];
function dotTo(x,y,then){const out=leaveBar(),from=out[1]||dot;dot.path=[...out,...route(from,{x,y})];dot.then=then;kick()}
function fetchIt(o){
  const p=o.by=me.seat.bar?sully:dot,pick=d=>()=>{p.dir=d;p.load=o.drink?'drink':'food';o.state='lift';o.at=performance.now();act('Pickup',p);fed()};
  if(BAR){if(calm)return pick(p===sully?0:2)();if(p===dot)return dotTo(...BAR.pickup,pick(2));sully.path=[{x:BAR.keep,y:BAR.pickup[1]}];sully.then=pick(0);return}
  if(calm)return pick(3)();const win={x:kitX()+PASS.w-.7,y:1.1};
  if(p===sully){if(o.drink)return pick(1)();sully.path=[win];sully.then=pick(3);return}
  if(o.drink)return dotTo(barEnd(),3.45,pick(2));if(!sully.path.length)sully.path=[{x:COUNTER.x+1.4,y:1.35}];
  dotTo(barEnd(),3.45,()=>{dot.path=[{x:barEnd(),y:1.2},win];dot.then=pick(3)})}
function bringIt(o){
  const p=o.by,s=me.seat,set=()=>{p.dir=s.bar?BAR?0:1:Math.abs(s.x-p.x)>Math.abs(s.y-p.y)?s.x>p.x?0:2:s.y>p.y?1:3;o.state='serve';o.at=performance.now();act('Serve',p);fed()};
  if(calm)return set();if(p===sully){sully.path=[BAR?{x:BAR.keep,y:s.y}:{x:s.x,y:1.35}];sully.then=set;return}
  if(BAR)return dotTo(...BAR.serve(s),set);
  const q=[[0,.9],[.9,0],[-.9,0],[0,-.9],[1.3,.6],[-1.3,.6],[.6,1.3],[-.6,1.3]].map(([i,j])=>({x:s.x+i,y:s.y+j})).find(q=>!blocked(q.x,q.y)&&!SEATS.some(o=>o!==s&&!o.sofa&&Math.hypot(o.x-q.x,o.y-q.y)<.4))||{x:s.ax,y:s.ay};dotTo(q.x,q.y,set)}
function kitchenTick(){
  const now=performance.now();if(!cook.path.length&&Math.random()<.12){const a=kitX();cook.path=[{x:a+.15+Math.random()*1.4,y:-.72}];cook.then=()=>{cook.dir=Math.random()<.6?3:1}}
  let ch=false;ORDERS.forEach(o=>{const t=now-o.at,put=s=>{o.state=s;o.at=now;ch=true};
    const sat=me.seat&&!me.path.length&&!hopping(me);
    if(o.state==='pour'&&t>1800)put('ready');
    else if(o.state==='kitchen'&&t>6500){put('pass');tell(`${o.name} is up.`)}
    else if((o.state==='pass'||o.state==='ready')&&t>500&&sat&&!onJob(me.seat.bar?sully:dot)){put('fetch');fetchIt(o)}
    else if(o.state==='lift'&&t>(calm?200:800)&&sat){put('carry');bringIt(o)}
    else if((o.state==='fetch'||o.state==='carry')&&t>16000){o.by.load='';put('here')}
    else if(o.state==='serve'&&t>650){o.by.load='';o.by.em=null;put('here');tell(`${o.name}, served.`)}});
  if(ch)fed()}
function bite(){const o=served();if(!o)return;o.bites--;act(o.drink?'Drink':'Eat');tell(o.bites?`${o.drink?'A sip of':'A bite of'} ${o.name}.`:`You finished the ${o.name}.`);if(!o.bites){const x=o;setTimeout(()=>{ORDERS=ORDERS.filter(k=>k!==x);fed()},2200)}fed()}
// The table is cleared when you get up; what is still cooking waits for you.
function clearSeat(){const n=ORDERS.length;ORDERS=ORDERS.filter(o=>o.state!=='here');ORDERS.forEach(o=>{if(!/fetch|lift|carry|serve/.test(o.state))return;o.state=o.drink?'ready':'pass';o.at=performance.now();o.by.load='';o.by.then=null;o.by.path=o.by===dot?leaveBar():[]});if(n!==ORDERS.length)fed()}
function fed(){if(!root)return;const o=served(),b=$$('bite');b.hidden=!o;if(o)b.textContent=o.drink?'Take a sip':'Take a bite';const c=$$('panel').querySelector('.lgOrders');if(c){c.parentNode.hidden=!ORDERS.length;c.replaceWith(orderList())}kick()}
function orderList(){const l=el('ul','lgOrders');l.hidden=!ORDERS.length;ORDERS.forEach(o=>{const r=el('li');r.append(picture(o),el('b','',o.name),el('span','',o.bites?ORDER_SAYS[o.state]:'All gone'));l.append(r)});return l}
// What you have ordered. Gus and Dot take orders in the room itself: tap them.
function barCard(){const box=el('section','lgBlock lgFood');box.append(orderList());box.hidden=!ORDERS.length;return box}
let WHO='keep';
function talkFace(who,name,p){WHO=who;show('talk');$$('talk').setAttribute('aria-label',`Talking to ${name}`);$$('who').textContent=name;const c=$$('face'),f=sprite({...p,load:''},false,false,0,0,'',false),[x0,y0,x1,y1]=f.head;c.width=c.height=144;framed(c,f,x0-4,y0-7,x1+4,y1+9)}
function openTalk(food){
  const start=()=>{talkFace('keep',keeperName(),sully);food?menu():greet()};
  lore();showRing(false);if(me.seat||food)return start();const s=SEATS.find(s=>s.bar&&!s.by);if(!s)return start();sitAt(me,s);start()}
/* ---------- things to do ---------- */
let popped=null;const POPS=['arcade','juke','rooms','talk'];
function show(id){if(id==='hoops'){show(null);return LoungePlay.shoot()}const pop=false;if(pop)id='arcade';POPS.forEach(k=>$$(k).hidden=k!==id);PLAY=null;if(id==='arcade')drawArcade();if(id==='rooms')drawRooms();if(id==='juke')drawMoods();if(id){popped=document.activeElement;($$(id).querySelector('[aria-pressed=true]')||$$(id).querySelector(id==='talk'?'.lgSaid button':id==='arcade'?'.lgGame':'button'))?.focus()}else if(popped){popped=null;cv.focus({preventScroll:true})};if(pop){startGame('pop');$$('arcBack').hidden=true}}
function pet(){show(null);dog.path=[];const q=[[.7,0,2],[-.7,0,0],[0,.7,3],[0,-.7,1]].find(o=>!blocked(dog.x+o[0],dog.y+o[1]));if(q)walk(me,dog.x+q[0],dog.y+q[1],()=>{me.dir=q[2];dog.path=[];dog.dir=(q[2]+2)%4;dog.love=performance.now();act('Pet');tell('Blitz wags his tail.');kick()})}
function standUp(){if(!me.seat)return;const s=me.seat;walk(me,s.ax,s.ay)}

function go(z,at=STAND[z],dir=BAR?BAR.look[z]:2){show(null);showRing(false);return walk(me,...at,()=>{me.dir=dir;show(z)})}
// The restroom: walk in, the door shuts behind you, and you are back shortly.
const toWc=()=>{show(null);showRing(false);walk(me,.8,WC.y+.62,()=>{const y=WC.y+.62;me.away=1;tell('You step into the restroom.');kick();setTimeout(()=>{if(!me.away)return;me.away=0;me.x=.8;me.y=y;me.dir=0;tell('Hands washed. Back to the game.');kick()},2600)})};
const inWc=p=>{const[a,b]=iso(0,WC.y+WC.w/2,WC.h/2),x=p.sx-a;return Math.abs(x)<WC.w*16+3&&Math.abs(p.sy-b+x*.5)<WC.h/2+8};
// The two old machines in the BIG EAST corner play the same games.
const oldCabs=()=>extras()[1]==='arcade';
// Enter, for a keyboard: go to the nearest seat or thing.
function useNear(){
  if(me.away)return;if(me.seat){if(served())return bite();return me.seat.bar?openTalk():standUp()}
  const d=(x,y)=>Math.hypot(me.x-x,me.y-y),near=[...Object.keys(STAND).map(k=>[d(...STAND[k]),()=>go(k)]),[d(dog.x,dog.y),pet],[d(dot.x,dot.y),openDot],[d(.8,WC.y+.62),toWc],...SEATS.filter(s=>!s.by).map(s=>[d(s.x,s.y),()=>sitAt(me,s)])].filter(q=>!BAR||q[1]!==toWc).sort((a,b)=>a[0]-b[0])[0];
  near[1]()}
function drawMoods(){$$('moods').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===mood)))}
/* ---------- the arcade ----------
   Eight quick games on one cabinet: two football, two basketball and four that
   have nothing to do with sports. All of them get harder as the level shown in
   the corner goes up, and none of them can be lost without a mistake. Each one is a small machine: start() makes the state, step() moves it on by dt seconds,
   draw() paints it on a 240 by 150 screen. in.x is where a mouse or finger
   points, in.dir is -1, 0 or 1 from the keys. Best scores stay in this browser. */
const STILL=typeof calm!=='undefined'&&calm;
const AW=240,AH=150,pix=(c,x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)};
const AT=(c,t,x,y,n,k,a='left')=>{c.font=`700 ${n}px "Barlow Condensed","Arial Narrow",sans-serif`;c.textAlign=a;c.textBaseline='alphabetic';c.fillStyle=k;c.fillText(t,x,y)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),near0=(v,t,s)=>v<t?Math.min(t,v+s):Math.max(t,v-s);
const BODY=["...HHH...","..HHHHH..","..HHHHH..",".JJJJJJJ.","JJJJNJJJJ","SJJJNJJJS","S.JJJJJ.S","..PPPPP.."],REACH=["S..HHH..S","S.HHHHH.S","S.HHHHH.S","JJJJJJJJJ",".JJJNJJJ.","..JJNJJ..","..JJJJJ..","..PPPPP.."];
const LEGS=[["..PP.PP..","..P...P..","..K...K.."],["..PP.PP..","..P...K..","..K......"],["..PP.PP..","..K...P..","......K.."]];
function man(c,x,y,K,leg=0,top=BODY,s=2){[...top,...LEGS[leg]].forEach((r,j)=>[...r].forEach((q,i)=>{if(q!=='.')pix(c,x+(i-4.5)*s,y+(j-11)*s,s,s,K[q])}))}
const kitOf=([a,b],hoop)=>hoop?{H:'#3a2a22',J:a,N:b,S:'#a86f45',P:a,K:'#f4f6ee'}:{H:a,J:a,N:b,S:'#a86f45',P:b,K:'#1d2029'};
const nut=(c,x,y,r)=>{c.fillStyle='#e07a2c';c.beginPath();c.arc(x,y,r,0,7);c.fill();c.strokeStyle='#5c2a10';c.lineWidth=.8;c.stroke();c.beginPath();c.moveTo(x-r,y);c.lineTo(x+r,y);c.moveTo(x,y-r);c.lineTo(x,y+r);c.stroke()};
const egg=(c,x,y,r,a=0)=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#8a4a26';c.beginPath();c.ellipse(0,0,r*.62,r,0,0,7);c.fill();c.fillStyle='#f4f6ee';c.fillRect(-r*.1,-r*.5,r*.2,r);c.restore()};
const strip=c=>pix(c,0,0,AW,22,'#0c1118');
const lives=(c,s)=>{for(let i=0;i<3;i++)pix(c,8+i*9,8,6,6,i<3-s.miss?'#c9f06a':'#59627a')};
function crowdRows(c,h,a,b){pix(c,0,0,AW,h,'#141a28');for(let j=0;j<h/6-1;j++)for(let i=0;i<48;i++){const n=(i*7+j*13+i*j)%5;if(n<4)pix(c,i*5+(j%2)*2,3+j*6,3,3,[a,b,'#3a4256','#59627a'][n])}}
const R=()=>Math.random();
// Points that float up from where they were won.
const won=(s,x,y,n,k='#c9f06a')=>(s.pops||(s.pops=[])).push({x:clamp(x,24,216),y,n,k,t:s.t});
function pops(c,s){if(!s.pops)return;s.pops=s.pops.filter(p=>s.t-p.t<.9);s.pops.forEach(p=>{const e=(s.t-p.t)/.9;c.globalAlpha=e>.6?(1-e)*2.5:1;AT(c,p.n,p.x,p.y-(STILL?6:e*16),14,p.k,'center');c.globalAlpha=1})}
const halo=(c,x,y,r,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
const gem=(c,x,y,r,k,a=0)=>{c.fillStyle=k;c.beginPath();for(let i=0;i<10;i++){const v=i%2?r*.45:r,u=a+i*.6283-1.571;c.lineTo(x+Math.cos(u)*v,y+Math.sin(u)*v)}c.fill()};
const GAMES={
 kick:{name:'Field goal',sport:'Football',unit:'points',how:'Stop the arrow, then stop the bar in the green. Beat the play clock. Dead center is worth one more.',keys:['Kick'],
  level:s=>1+Math.floor(s.score/9),zone:s=>Math.max(.08,.19-.015*GAMES.kick.level(s)),
  start:()=>GAMES.kick.next({score:0,miss:0,yards:20,t:0,note:''}),
  next(s){const L=this.level(s);s.stage='aim';s.at=s.t;s.wind0=(R()*2-1)*Math.min(20,7+s.score*.7);s.gust=L>1?Math.min(8,1+L*1.4):0;s.clock=s.t+Math.max(5,8.4-L*.4);s.need=.42+(s.yards-20)*.0095;return s},
  wind:s=>s.stage==='aim'||s.stage==='power'?s.wind0+Math.sin(s.t*1.5)*s.gust:s.blew,
  gap:s=>66-(s.yards-20)*.7,
  aim:s=>Math.sin((s.t-s.at)*Math.min(4,1.95+s.score*.04)),bar:s=>{const k=((s.t-s.at)*Math.min(1.7,.9+s.score*.014))%2;return k>1?2-k:k},
  press(s){if(s.stage==='aim'){s.a=this.aim(s);s.stage='power';s.at=s.t}
   else if(s.stage==='power'){s.p=this.bar(s);s.blew=this.wind(s);s.stage='fly';s.at=s.t;const wild=Math.max(0,s.p-s.need-this.zone(s))*150;s.x=s.a*62+s.blew*1.15+(s.a<0?-wild:wild);s.short=s.p<s.need;s.good=!s.short&&Math.abs(s.x)<this.gap(s)/2;s.dead=s.good&&Math.abs(s.x)<this.gap(s)*.11}},
  step(s,dt){s.t+=dt;if((s.stage==='aim'||s.stage==='power')&&s.t>=s.clock){s.blew=this.wind(s);s.stage='call';s.at=s.t;s.late=true;s.good=s.dead=false;s.x=0;s.miss++;s.note='Too slow'}
   if(s.stage==='fly'&&s.t-s.at>.95){s.stage='call';s.at=s.t;if(s.good){s.score+=s.dead?4:3;s.note=s.dead?'Dead center!':'Good!';won(s,120,44,s.dead?'+4':'+3',s.dead?'#ffd046':'#c9f06a')}else{s.miss++;s.note=s.short?'Short':s.x<0?'Wide left':'Wide right'}}
   if(s.stage==='call'&&s.t-s.at>.9){if(s.miss>=3)s.over=true;else{if(s.good)s.yards=Math.min(60,s.yards+5);s.late=s.short=false;this.next(s)}}},
  draw(c,s,k){const w=this.gap(s),y0=62;crowdRows(c,50,k[0],k[1]);pix(c,0,50,AW,100,'#2f7d4a');
   for(let i=0;i<7;i++){const a=50+i*i*2.1;pix(c,0,a,AW,i+1.6,i%2?'#2a7043':'#358a53')}
   const lit=s.stage==='call'&&s.dead?(STILL||(s.t*12|0)%2?'#fff':'#c9f06a'):'#f0c93e';
   [120-w/2,120+w/2].forEach(x=>pix(c,x-1.5,y0-42,3,30,lit));pix(c,120-w/2-1.5,y0-13,w+3,3,lit);pix(c,118.5,y0-12,3,14,'#d0a62a');
   // the flag on each post stands out as far as the wind blows
   const n=this.wind(s),u=n/20;[120-w/2,120+w/2].forEach(x=>poly(c,[[x,y0-38],[x+u*18,y0-34+(1-Math.min(1,Math.abs(u)))*6+(STILL?0:Math.sin(s.t*9)*1.2)],[x,y0-30]],'#ff5a4d'));
   AT(c,`${s.yards} yards`,8,143,13,'#fff');const m=Math.round(n);AT(c,m?`Wind ${Math.abs(m)} ${m<0?'left':'right'}`:'No wind',232,143,13,'#fff','right');
   const f=s.stage==='fly'?Math.min(1,(s.t-s.at)/.95):s.stage==='call'&&!s.late?1:0,g=s.short?.72:1,bx=120+(s.x||0)*f*g,by=128-(128-(y0-24))*f*g-Math.sin(Math.PI*Math.min(1,f*g))*26+(s.short&&s.stage==='call'?18:0);
   if(!f)man(c,96,140,kitOf(k));if(s.stage==='aim'){const a=this.aim(s);for(let i=1;i<9;i++)pix(c,120+a*i*7.2-1.5,124-i*7.4,3,3,'#fff');}
   egg(c,bx,by,7-3.6*f,f*22);
   if(s.stage==='power'){pix(c,222,60,10,70,'#0c1118');const q=v=>130-v*70;const z=this.zone(s);pix(c,222,q(Math.min(1,s.need+z)),10,z*70,'#3fb56a');pix(c,220,q(this.bar(s))-1,14,3,'#fff')}
   if(s.stage==='aim'||s.stage==='power'){const left=Math.max(0,s.clock-s.t),hot=left<3,z=hot&&!STILL&&left%1>.7?2:0;pix(c,8-z,28-z,20+z*2,17+z*2,hot?'#a8261f':'#0c1118');AT(c,String(Math.ceil(left)),18,42,15,hot?'#fff':'#ffd046','center')}
   if(s.stage==='call')AT(c,s.note,120,92,26,s.dead?'#ffd046':s.good?'#c9f06a':'#fff','center');pops(c,s);
   strip(c);lives(c,s)}},
 run:{name:'Breakaway',sport:'Football',unit:'yards',move:1,how:'Dodge left and right. Spin to slip one tackle. Slide past a defender up close for five more yards.',keys:['Left','Spin','Right'],
  start:()=>({score:0,extra:0,t:0,x:120,far:0,men:[],wait:.5,rows:0,gap:120,spin:-9,note:'',noteAt:-9}),
  level:s=>1+Math.floor(s.t/8),speed:s=>84+Math.min(120,s.t*2.7),
  press(s){if(s.t-s.spin>3)s.spin=s.t},
  // A wall of three always leaves a gap, and one you can run to in time.
  send(s,v){const rush=8+R()*Math.min(32,8+s.t*.7);if(s.t>7&&s.rows%3===2){const g=Math.max(50,64-s.t*.35),x=clamp(s.x+(R()*2-1)*70,48,192),side=x<120?1:-1;[-g/2*side,g/2*side,(g/2+34)*side].forEach(d=>s.men.push({x:x+d,y:-14,h:4}));return 104}
   const a=20+R()*200;s.men.push({x:a,y:-14,h:rush});if(s.t>9&&R()<.5)s.men.push({x:a<120?a+72+R()*30:a-72-R()*30,y:-14,h:8});return 80-Math.min(20,s.t*.5)},
  step(s,dt,i){s.t+=dt;const v=this.speed(s);s.far+=v*dt;const y=Math.floor(s.far/9)+s.extra;if(Math.floor(y/100)>Math.floor(s.score/100)){s.note='Touchdown!';s.noteAt=s.t}s.score=y;
   s.x=clamp(i.dir?s.x+i.dir*155*dt:i.x!=null?near0(s.x,i.x,155*dt):s.x,14,226);
   s.wait-=dt*v;if(s.wait<=0){s.wait=this.send(s,v);s.rows++}
   const safe=s.t-s.spin<.55;s.men.forEach(m=>{m.y+=v*dt*1.12;const d=Math.abs(m.x-s.x);if(m.y<112)m.x=near0(m.x,s.x,m.h*dt);else if(m.y<137)m.near=Math.min(m.near??99,safe?99:d);else if(!m.past){m.past=true;if(m.near<23&&s.t-(s.closeAt??-9)>.25){s.closeAt=s.t;s.extra+=5;s.side=m.x<s.x?1:-1;won(s,s.x+s.side*26,112,'Close! +5','#ffd046')}}});
   if(!safe&&s.men.some(m=>Math.abs(m.x-s.x)<13&&Math.abs(m.y-124)<13))s.over=true;s.men=s.men.filter(m=>m.y<175)},
  draw(c,s,k){pix(c,0,0,AW,AH,'#2f7d4a');const o=s.far%45;for(let i=-1;i<5;i++){const y=i*45+o;pix(c,0,y,AW,22,'#358a53');pix(c,6,y,AW-12,1.4,'#e9f3ea');pix(c,84,y+22,5,1.4,'#e9f3ea');pix(c,151,y+22,5,1.4,'#e9f3ea')}pix(c,4,0,2,AH,'#fff');pix(c,234,0,2,AH,'#fff');
   if(s.t-s.noteAt<1.3)AT(c,s.note,120,66,26,'#fff','center');const l=(s.t*9|0)%4,L=[0,1,0,2][l],foe={H:'#1d2029',J:'#1d2029',N:'#f4f6ee',S:'#d9a06f',P:'#8a92a0',K:'#0c0d10'};s.men.forEach(m=>man(c,m.x,m.y+11,foe,L));
   const spin=s.t-s.spin<.55,cut=!spin&&!STILL&&s.t-(s.closeAt??-9)<.3?s.side*.35:0;c.save();if(spin){c.translate(s.x,0);c.scale(Math.cos((s.t-s.spin)*23)||.1,1);c.translate(-s.x,0)}else if(cut){c.translate(s.x,135);c.rotate(cut);c.translate(-s.x,-135);for(let i=1;i<5;i++)pix(c,s.x-s.side*(12+i*3),110+i*5,9,1.4,'#ffffff90')}man(c,s.x,135,kitOf(k),L);egg(c,s.x+9,122,4,.5);c.restore();
   pops(c,s);strip(c);pix(c,8,140,44,4,'#0c1118');pix(c,8,140,44*clamp((s.t-s.spin)/3,0,1),4,s.t-s.spin>3?'#c9f06a':'#8a92a0')}},
 buzz:{name:'Buzzer beater',sport:'Basketball',unit:'points',how:'Hold to load, let go to shoot. Three in a row heats you up for double points. Four buckets add three seconds.',keys:['Shoot'],
  level:s=>1+Math.floor(s.made/4),start:()=>({score:0,made:0,run:0,end:24,t:0,x:120,ball:null,hold:null,note:'',noteAt:-9}),
  dots:s=>Math.max(2,7-GAMES.buzz.level(s)),
  // From level 3 a defender's hand goes up and down in front of you.
  hand:s=>74+Math.sin(s.t*(2.1+.12*GAMES.buzz.level(s)))*25,
  RIM:{x:200,y:62,w:11},LINE:82,
  pow:s=>{const k=((s.t-s.hold)/Math.max(.58,1.2-.1*GAMES.buzz.level(s)))%2;return k>1?2-k:k},
  shotOf(s,p){const v=175+p*135;return{x:s.x+8,y:100,vx:v*Math.cos(1.08),vy:-v*Math.sin(1.08),from:s.x}},
  press(s){if(!s.ball&&s.hold==null&&s.t<s.end)s.hold=s.t},
  release(s){if(s.hold==null)return;s.ball=this.shotOf(s,this.pow(s));s.hold=null},
  fly(b,dt){const o=b.y;b.x+=b.vx*dt;b.vy+=320*dt;b.y+=b.vy*dt;const r=this.RIM;
   if(b.vx>0&&b.x>213&&b.x<222&&b.y>24&&b.y<68){b.x=213;b.vx*=-.45}
   if(!b.in&&b.vy>0&&o<=r.y&&b.y>r.y){const d=b.x-r.x;if(Math.abs(d)<r.w-1.5){b.in=true;b.vx=0;b.x=r.x+d*.3;b.vy=70}else if(Math.abs(d)<r.w+5){b.y=r.y-1;b.vy*=-.42;b.vx=d<0?-46:-26}}},
  step(s,dt){s.t+=dt;if(s.hold!=null&&s.t>=s.end)this.release(s);const b=s.ball;if(b){const wx=b.from+34,was=b.x;this.fly(b,dt);if(this.level(s)>2&&!b.hit&&was<wx&&b.x>=wx&&b.y>this.hand(s)-3){b.hit=true;b.vx=-60;b.vy=50;s.swat=s.t;s.note='Blocked';s.noteAt=s.t}
    if(b.in&&!b.told){b.told=true;const hot=s.run>=3,n=(b.from<this.LINE?3:2)*(hot?2:1);s.score+=n;won(s,this.RIM.x-4,50,'+'+n,hot?'#ff9a3c':'#c9f06a');if(++s.run===3)s.hotAt=s.t;s.note=s.t>=s.end?'At the buzzer!':s.run===3?'Heating up!':b.from<this.LINE?'For three!':'Bucket!';if(++s.made%4===0&&s.t<s.end){s.end+=3;s.note='Three more seconds'};s.noteAt=s.t}
    if(b.y>150||b.x>260||b.x<-20){if(!b.in)s.run=0;s.ball=null;const was=s.x;do s.x=26+R()*120;while(Math.abs(s.x-was)<18)}}
   else if(s.t>=s.end)s.over=true},
  draw(c,s,k){crowdRows(c,64,k[0],k[1]);pix(c,0,64,AW,86,'#1b2230');pix(c,0,132,AW,18,'#8f5f38');pix(c,0,132,AW,2,'#d3a06a');pix(c,this.LINE,132,3,18,'#fff');
   const r=this.RIM;pix(c,226,30,5,102,'#59627a');pix(c,216,46,12,4,'#59627a');pix(c,214,28,4,40,'#f4f6ee');pix(c,r.x-r.w,r.y,r.w*2+3,3,'#ff7a2e');c.strokeStyle='#ffffffb0';c.lineWidth=1;for(let i=0;i<4;i++){c.beginPath();c.moveTo(r.x-10+i*6.6,r.y+3);c.lineTo(r.x-6+i*4,r.y+18);c.stroke()}
   const hot=s.run>=3,flame=(x,y)=>{if(!hot)return;halo(c,x,y,9,'#ff7a2e55');for(let i=0;i<4;i++)pix(c,x-5+i*3,y-9-(STILL?i%2*2:(s.t*22+i*3|0)%5),2.4,6,i%2?'#ffd046':'#ff7a2e')};
   if(hot){pix(c,0,64,AW,2,'#ff7a2e');pix(c,0,130,AW,2,'#ff7a2e')}
   if(this.level(s)>2&&s.t<s.end){const x=s.x+34,y=this.hand(s)-(s.t-(s.swat??-9)<.2?6:0);man(c,x+7,137,{H:'#1d2029',J:'#8a92a0',N:'#1d2029',S:'#a86f45',P:'#59627a',K:'#0c0d10'},0,BODY,3);pix(c,x-2,y+4,5,Math.max(4,112-y),'#a86f45');pix(c,x-5,y,11,6,'#a86f45');for(let i=0;i<4;i++)pix(c,x-5+i*3,y-4+(i%3?0:1.5),2,5,'#a86f45')}
   man(c,s.x,137,kitOf(k,1),0,s.ball||s.hold!=null?REACH:BODY,3);
   if(s.hold!=null){const p=this.pow(s),b=this.shotOf(s,p);flame(s.x+8,99);nut(c,s.x+8,99,5);pix(c,s.x-14,140,28,5,'#0c1118');pix(c,s.x-14,140,28*p,5,'#c9f06a');for(let i=0;i<this.dots(s);i++){for(let j=0;j<4;j++)this.fly(b,.014);pix(c,b.x-1,b.y-1,2,2,'#ffffffc0')}}
   else if(s.ball){flame(s.ball.x,s.ball.y);nut(c,s.ball.x,s.ball.y,5)}else{flame(s.x+14,120);nut(c,s.x+14,120,5)}pops(c,s);
   strip(c);const left=Math.max(0,s.end-s.t);AT(c,left<10?left.toFixed(1):String(Math.ceil(left)),232,16,16,left<10?'#ff7a6b':'#c9f06a','right');if(hot)AT(c,'x2',62,16,16,'#ff9a3c');if(s.t-s.noteAt<1)AT(c,s.note,106,88,24,s.note==='Heating up!'?'#ff9a3c':'#fff','center')}},
 board:{name:'Rebound',sport:'Basketball',unit:'points',move:1,how:'Get under every ball. Gold ones are worth three. Three on the floor and you are done.',keys:['Left','Right'],
  level:s=>1+Math.floor(s.score/10),start:()=>({score:0,miss:0,t:0,x:120,balls:[],sent:0,wait:.4,land:120,due:0,note:'',noteAt:-9}),
  press(){},
  // Every ball can be reached from where the last one came down: it lands later
  // than that one did, by as long as the run takes. None goes up out of sight.
  send(s){const L=this.level(s),long=L>1&&R()<Math.min(.4,.12+L*.03),gap=Math.max(.3,.78-L*.035),least=Math.max(s.t+(long?1.6:1.1)+R()*.35,s.due+gap);if(least>s.t+2.05)return;const room=Math.min(172,146+L*2)*(least-Math.max(s.due,s.t)),to=long?(s.land<120?1:-1)*(150+R()*70):(R()*2-1)*150,x=clamp(s.land+clamp(to,-room,room),16,224),air=least-s.t;
   s.balls.push({x:120,y:56,vx:(x-120)/air,vy:54/air-75*air,gold:++s.sent%6===0,long});s.land=x;s.due=least;s.clang=s.t},
  step(s,dt,i){s.t+=dt;s.x=clamp(i.dir?s.x+i.dir*180*dt:i.x!=null?near0(s.x,i.x,180*dt):s.x,14,226);s.wait-=dt;if(s.wait<=0){const L=this.level(s);this.send(s);if(L>2&&R()<.5)this.send(s);if(L>5&&R()<.4)this.send(s);s.wait=Math.max(.45,1.3-L*.07)}
   s.balls=s.balls.filter(b=>{b.x+=b.vx*dt;b.vy+=150*dt;b.y+=b.vy*dt;if(b.y>104&&b.y<120&&Math.abs(b.x-s.x)<14){const n=b.gold?3:1;s.score+=n;s.got=s.t;won(s,b.x,92,'+'+n,b.gold?'#ffd046':'#c9f06a');return false}if(b.y>134){s.miss++;s.note='Loose ball';s.noteAt=s.t;if(s.miss>=3)s.over=true;return false}return true})},
  draw(c,s,k){const j=!STILL&&s.t-(s.clang??-9)<.2?Math.sin(s.t*70)*1.5:0;crowdRows(c,64,k[0],k[1]);pix(c,0,64,AW,86,'#1b2230');pix(c,0,130,AW,20,'#8f5f38');pix(c,0,130,AW,2,'#d3a06a');pix(c,96,26,48,30,'#f4f6ee');pix(c,99,29,42,24,'#2b3448');pix(c,111,37,18,13,'#f4f6ee');pix(c,113,39,14,9,'#2b3448');pix(c,108,56+j,24,3,'#ff7a2e');c.strokeStyle='#ffffffb0';c.lineWidth=1;for(let i=0;i<5;i++){c.beginPath();c.moveTo(109+i*5.5,59+j);c.lineTo(112+i*4,72);c.stroke()}
   man(c,s.x,140,kitOf(k,1),s.t-(s.got??-9)<.2?0:[0,1,0,2][(s.t*7|0)%4],REACH,3);if(s.t-s.noteAt<.8&&!s.over)AT(c,s.note,120,88,22,'#fff','center');s.balls.forEach(b=>{if(b.long&&!STILL)for(let i=1;i<4;i++)halo(c,b.x-b.vx*i*.035,b.y-b.vy*i*.035,4-i,'#ffffff30');if(b.gold)halo(c,b.x,b.y,STILL?8:8+Math.sin(s.t*12)*1.5,'#ffd04666');nut(c,b.x,b.y,5);if(b.gold)halo(c,b.x,b.y,4.4,'#ffd046b0')});pops(c,s);strip(c);lives(c,s)}},
 stars:{name:'Star patrol',sport:'Arcade',unit:'hits',move:1,how:'Line up under the rocks. Big ones split in two. Catch the green light to fire double. Three get by and you are done.',keys:['Left','Right'],
  level:s=>1+Math.floor(s.score/10),
  start:()=>({score:0,miss:0,t:0,x:120,rocks:[],shots:[],puffs:[],lights:[],wait:.3,fire:0,last:120,two:0,due:14}),press(){},
  step(s,dt,i){const L=this.level(s);s.t+=dt;s.x=clamp(i.dir?s.x+i.dir*190*dt:i.x!=null?near0(s.x,i.x,190*dt):s.x,10,230);
   s.fire-=dt;if(s.fire<=0){s.fire=.26;(s.t<s.two?[-8,8]:[0]).forEach(d=>s.shots.push({x:s.x+d,y:122}))}
   // The next rock is never further than the ship can fly before it is due.
   s.wait-=dt;if(s.wait<=0){const next=Math.max(.4,1.12-L*.08),far=Math.min(100,150*next),big=L>1&&R()<Math.min(.3,.12+L*.025);s.last=clamp(s.last+(R()*2-1)*far,24,216);s.rocks.push({x:s.last,home:s.last,y:14,big,r:big?14:6.5+R()*4,v:(big?.8:1)*(36+Math.min(56,L*6)+R()*8),pop:0,sway:L>2&&!big?R()*Math.min(24,L*4):0,t:R()*6});s.wait=big?next*1.7:next}
   s.shots.forEach(b=>b.y-=230*dt);s.puffs=s.puffs.filter(f=>s.t-f.at<.35);const more=[];
   s.rocks=s.rocks.filter(k=>{k.t+=dt;k.pop=Math.max(0,k.pop-70*dt);k.y+=(k.v-k.pop)*dt;if(k.out){k.home=clamp(k.home+k.out*dt,12,228);k.out*=1-2*dt}k.x=clamp(k.home+Math.sin(k.t*1.8)*k.sway,10,230);const b=s.shots.findIndex(b=>Math.abs(b.x-k.x)<k.r+1&&Math.abs(b.y-k.y)<k.r+3);
    if(b>=0){s.shots.splice(b,1);s.score++;s.puffs.push({x:k.x,y:k.y,at:s.t,big:k.big});if(k.big)[-1,1].forEach(d=>more.push({x:k.x+d*6,home:k.x+d*6,y:k.y,r:7,v:k.v,pop:95,out:d*34,sway:0,t:R()*6}));else if(s.score>=s.due){s.due=s.score+30;s.lights.push({x:k.x,y:k.y})}return false}
    if(k.y>134){if(++s.miss>=3)s.over=true;return false}return true});s.rocks.push(...more);s.shots=s.shots.filter(b=>b.y>20);
   s.lights=s.lights.filter(l=>{l.y+=38*dt;if(l.y>114&&l.y<142&&Math.abs(l.x-s.x)<15){s.two=s.t+6;won(s,s.x,108,'Double fire');return false}return l.y<152})},
  draw(c,s,k){pix(c,0,0,AW,AH,'#0a0d1c');for(let i=0;i<46;i++){const z=1+i%3;pix(c,(i*53)%AW,(i*37+s.t*z*9)%AH,z>2?2:1,z>2?2:1,['#59627a','#8a92a0','#fff'][z-1])}
   s.rocks.forEach(q=>{const r=q.r;c.fillStyle='#6d6276';c.beginPath();for(let a=0;a<8;a++){const v=r*(a%2?.86:1.08),u=a*.785+q.t*.5;c.lineTo(q.x+Math.cos(u)*v,q.y+Math.sin(u)*v)}c.fill();pix(c,q.x-r*.4,q.y-r*.5,r*.6,r*.5,'#9a8fa6');pix(c,q.x+r*.1,q.y+r*.15,2,2,'#453c50');if(q.big){c.strokeStyle='#2a2233';c.lineWidth=1.6;c.beginPath();c.moveTo(q.x-1,q.y-r);c.lineTo(q.x+3,q.y-r*.3);c.lineTo(q.x-3,q.y+r*.2);c.lineTo(q.x+1,q.y+r);c.stroke()}});
   s.lights.forEach(l=>{halo(c,l.x,l.y,STILL?8:8+Math.sin(s.t*10)*2,'#c9f06a44');pix(c,l.x-5,l.y-4,3,8,'#c9f06a');pix(c,l.x+2,l.y-4,3,8,'#c9f06a')});
   s.shots.forEach(b=>pix(c,b.x-1,b.y-4,2,7,'#c9f06a'));s.puffs.forEach(f=>{const u=(s.t-f.at)*(f.big?80:42);for(let a=0;a<8;a++)pix(c,f.x+Math.cos(a*.785)*u-1,f.y+Math.sin(a*.785)*u-1,3,3,a%2?'#ffc04d':'#ff7a2e')});
   ['....W....','....W....','...WCW...','...WCW...','..JWWWJ..','.JJWWWJJ.','JJJWWWJJJ','J.JNNNJ.J'].forEach((r,j)=>[...r].forEach((q,i)=>{if(q!=='.')pix(c,s.x+(i-4.5)*2,122+j*2,2,2,{W:'#e7edf4',C:'#4cc3ff',J:k[0],N:k[1]}[q])}));pix(c,s.x-2,138,4,3+(s.t*20|0)%2*3,'#ff9a3d');if(s.t<s.two){[-9,7].forEach(d=>pix(c,s.x+d,120,2,8,'#c9f06a'));pix(c,s.x-10,146,20*(s.two-s.t)/6,2,'#c9f06a')}pops(c,s);strip(c);lives(c,s)}},
 brick:{name:'Brick breaker',sport:'Arcade',unit:'bricks',move:1,how:'Keep the ball up. It speeds up as you go. Steel bricks take two hits. Catch the falling ball to play two at once.',keys:['Left','Right'],
  level:s=>s.wall,wide:s=>Math.max(24,46-s.wall*4),speed:s=>Math.min(250,122+s.wall*20+Math.min(70,s.hits*1.5)),
  start(){const s={score:0,miss:0,t:0,x:120,wall:1,drops:[],bits:[],due:9};return this.serve(this.lay(s))},press(){},
  lay(s){s.bricks=[];const rows=Math.min(6,3+s.wall),steel=Math.min(3,s.wall);for(let j=0;j<rows;j++)for(let i=0;i<8;i++)s.bricks.push({x:7+i*28.4,y:30+j*9,j,hp:j<steel&&(i+j)%2===0?2:1});return s},
  serve(s){s.go=s.t+.8;s.hits=0;s.drops=[];s.balls=[{x:s.x,y:104,vx:(R()<.5?-1:1)*(.3+R()*.3),vy:1}];return s},
  move(s,b,v,dt){const n=Math.hypot(b.vx,b.vy),w=this.wide(s)/2+3;b.vx/=n;b.vy/=n;b.x+=b.vx*v*dt;b.y+=b.vy*v*dt;
   if(b.x<4){b.x=4;b.vx=Math.abs(b.vx)}if(b.x>236){b.x=236;b.vx=-Math.abs(b.vx)}if(b.y<26){b.y=26;b.vy=Math.abs(b.vy)}
   if(b.vy>0&&b.y>131&&b.y<139&&Math.abs(b.x-s.x)<w){const a=clamp((b.x-s.x)/w,-1,1)*1.05;b.vx=Math.sin(a);b.vy=-Math.cos(a);b.y=131;s.hits++}
   const h=s.bricks.findIndex(q=>b.x>q.x-3&&b.x<q.x+30&&b.y>q.y-3&&b.y<q.y+11);if(h<0)return;const q=s.bricks[h],up=Math.min(Math.abs(b.y-q.y),Math.abs(b.y-q.y-8)),sd=Math.min(Math.abs(b.x-q.x),Math.abs(b.x-q.x-27));if(up<=sd)b.vy=b.y<q.y+4?-Math.abs(b.vy):Math.abs(b.vy);else b.vx=b.x<q.x+13?-Math.abs(b.vx):Math.abs(b.vx);
   if(s.t-(q.at??-9)<.06)return;q.at=s.t;if(--q.hp>0)return;s.bricks.splice(h,1);s.score++;for(let i=0;i<5;i++)s.bits.push({x:q.x+3+i*5,y:q.y+4,vx:(i-2)*16,t:s.t,j:q.j});if(s.score>=s.due){s.due=s.score+16;s.drops.push({x:q.x+13,y:q.y+4})}},
  step(s,dt,i){s.t+=dt;s.x=clamp(i.dir?s.x+i.dir*235*dt:i.x!=null?near0(s.x,i.x,245*dt):s.x,12,228);if(s.t<s.go)return;
   const v=this.speed(s);s.balls.forEach(b=>this.move(s,b,v,dt));s.balls=s.balls.filter(b=>b.y<=154);s.bits=s.bits.filter(b=>s.t-b.t<.4);
   s.drops=s.drops.filter(d=>{d.y+=46*dt;if(d.y>129&&d.y<143&&Math.abs(d.x-s.x)<this.wide(s)/2+6){s.balls.push({x:s.x,y:128,vx:(R()*2-1)*.5,vy:-1});won(s,s.x,122,'Extra ball','#ffd046');return false}return d.y<152});
   if(!s.bricks.length){s.wall++;this.serve(this.lay(s))}else if(!s.balls.length){if(++s.miss>=3)s.over=true;else this.serve(s)}},
  draw(c,s){pix(c,0,0,AW,AH,'#10162a');for(let i=0;i<12;i++)pix(c,i*20,22,1,128,'#18203a');const H=['#ff5a4d','#ff9a3d','#f0c93e','#3fb56a','#4c8dff','#a06be0'];s.bricks.forEach(q=>{const steel=q.hp>1,x=q.x+(!STILL&&s.t-(q.at??-9)<.15?Math.sin(s.t*80)*1.5:0);pix(c,x,q.y,27,8,steel?'#aeb8c6':H[q.j]);pix(c,x,q.y,27,2,steel?'#fff':'#ffffff50');pix(c,x,q.y+7,27,1,'#0005');if(steel){pix(c,x+3,q.y+3,2,2,'#59627a');pix(c,x+22,q.y+3,2,2,'#59627a')}else if(q.at!=null){c.strokeStyle='#10162a';c.lineWidth=1.2;c.beginPath();c.moveTo(x+8,q.y);c.lineTo(x+13,q.y+4);c.lineTo(x+10,q.y+8);c.moveTo(x+13,q.y+4);c.lineTo(x+20,q.y+6);c.stroke()}});
   s.bits.forEach(b=>{const u=s.t-b.t;pix(c,b.x+b.vx*u,b.y+u*u*260,3,3,H[b.j])});s.drops.forEach(d=>{halo(c,d.x,d.y,STILL?7:7+Math.sin(s.t*10)*1.6,'#ffd04655');halo(c,d.x,d.y,3.6,'#ffd046')});
   const w=this.wide(s);pix(c,s.x-w/2,135,w,5,'#e7edf4');pix(c,s.x-w/2,135,5,5,'#c9f06a');pix(c,s.x+w/2-5,135,5,5,'#c9f06a');const fast=clamp(s.hits/40,0,1);s.balls.forEach(b=>{if(!STILL&&s.t>=s.go)for(let i=1;i<4;i++)halo(c,b.x-b.vx*i*4*(.5+fast),b.y-b.vy*i*4*(.5+fast),3-i*.7,fast>.5?'#ff9a3d50':'#ffffff30');halo(c,b.x,b.y,3,'#fff')});pops(c,s);strip(c);lives(c,s)}},
 burger:{name:'Burger stack',sport:'Arcade',unit:'layers',how:'Drop each layer on the pile. What hangs over falls off. Three perfect drops in a row win some width back.',keys:['Drop'],
  level:s=>1+Math.floor(s.score/6),FILL:[['#6b3d22','#8a5230'],['#f0bd3e','#ffd873'],['#d8402f','#f0705c'],['#4f9a3a','#78c45c'],['#e8dcc4','#fff6e2']],
  WIDE:80,rate:s=>.68+Math.min(1.3,GAMES.burger.level(s)*.14),
  start:()=>({score:0,row:0,t:0,pile:[{x:80,w:80,c:-1},{x:80,w:80,c:3},{x:80,w:80,c:0}],off:[],from:R()*2,cam:0,note:'',noteAt:-9}),
  at(s){const w=s.pile[s.pile.length-1].w,k=(s.from+s.t*this.rate(s))%2;return 4+(k>1?2-k:k)*(232-w)},
  press(s){const top=s.pile[s.pile.length-1],x=this.at(s),d=x-top.x,c=(s.score+1)%5;if(Math.abs(d)>=top.w-1){s.off.push({x,w:top.w,c,at:s.t,n:s.pile.length});s.done=s.t;return}
   if(s.done!=null)return;if(Math.abs(d)<2.6){const more=++s.row%3===0?Math.min(12,this.WIDE-top.w):0;s.pile.push({x:clamp(top.x-more/2,4,236-top.w-more),w:top.w+more,c,grew:more>0?s.t:null,by:more});s.note=more>0?'Wider!':'Perfect';s.noteAt=s.t}
   else{s.row=0;const nx=Math.max(x,top.x),w=top.w-Math.abs(d);s.pile.push({x:nx,w,c});s.off.push({x:d>0?top.x+top.w:x,w:Math.abs(d),c,at:s.t,n:s.pile.length-1})}s.score++;const v=this.rate(s);s.from=(R()<.5?0:1)-s.t*v;s.from=((s.from%2)+2)%2},
  step(s,dt){s.t+=dt;s.cam=near0(s.cam,Math.max(0,s.pile.length-7)*9,60*dt);s.off=s.off.filter(o=>s.t-o.at<1.2);if(s.done!=null&&s.t-s.done>.7)s.over=true},
  slab(c,x,y,w,n){const[a,b]=n<0?['#c9823c','#e6a55c']:this.FILL[n];pix(c,x,y,w,9,a);pix(c,x,y,w,3,b);if(n===3)for(let i=2;i<w-3;i+=8)pix(c,x+i,y+8,4,2,b)},
  draw(c,s){pix(c,0,0,AW,AH,'#2a1b2e');for(let i=0;i<12;i++)for(let j=0;j<7;j++)if((i+j)%2)pix(c,i*20,22+j*20+(s.cam%40),20,20,'#322038');const y=n=>126-n*9+s.cam;pix(c,0,135+s.cam,AW,40,'#8f5f38');pix(c,52,133+s.cam,136,4,'#e7edf4');
   s.pile.forEach((q,n)=>{if(y(n)<150){const e=q.grew!=null&&!STILL?1-Math.min(1,(s.t-q.grew)/.3):0;this.slab(c,q.x+(q.by||0)*e/2,y(n),q.w-(q.by||0)*e,q.c);if(q.grew!=null&&s.t-q.grew<.6){pix(c,q.x-2,y(n),2,9,'#fff');pix(c,q.x+q.w,y(n),2,9,'#fff')}}});s.off.forEach(o=>{const u=s.t-o.at;this.slab(c,o.x,y(o.n)+u*u*230,o.w,o.c)});if(s.done==null)this.slab(c,this.at(s),y(s.pile.length)-8,s.pile[s.pile.length-1].w,(s.score+1)%5);
   strip(c);if(s.t-s.noteAt<.6&&!s.over)AT(c,s.note,120,42,20,s.note==='Wider!'?'#ffd046':'#c9f06a','center');for(let i=0;i<3;i++)gem(c,18+i*13,34,5,i<(s.row%3||(s.row&&s.t-s.noteAt<.6?3:0))?'#ffd046':'#ffffff26')}},
 plane:{name:'Paper plane',sport:'Arcade',unit:'points',how:'Tap to lift. Fly between the buildings. Stars are worth two.',keys:['Lift'],
  level:s=>1+Math.floor(s.score/6),speed:s=>62+Math.min(66,GAMES.plane.level(s)*7),
  start(){const s={score:0,t:0,y:70,vy:-40,far:0,mid:82,built:0,gates:[]};this.gate(s,190);this.gate(s,300);return s},
  gate(s,x){const L=this.level(s),g=Math.max(40,62-L*3),sway=L>2?Math.min(13,L*2.6):0;s.mid=clamp(s.mid+(R()*2-1)*40,46+g/2+sway-20,126-g/2-sway);const m={x,mid:s.mid,g,sway,ph:R()*6,h:R()*4|0,star:++s.built%3===0?(R()<.5?-1:1):0};s.gates.push(this.slide(s,m))},
  slide(s,m){const y=m.mid+Math.sin(s.t*1.5+m.ph)*m.sway;m.a=y-m.g/2;m.b=y+m.g/2;return m},
  press(s){s.vy=-118;s.up=s.t},
  starY:g=>g.star<0?g.a+11:g.b-11,
  step(s,dt){s.t+=dt;if(s.up==null){s.y=74+Math.sin(s.t*3)*4;return}const v=this.speed(s);s.far+=v*dt;s.vy=Math.min(170,s.vy+330*dt);s.y+=s.vy*dt;if(s.y<27){s.y=27;s.vy=0}s.gates.forEach(g=>{g.x-=v*dt;this.slide(s,g);if(g.star&&Math.abs(g.x+13-58)<11&&Math.abs(this.starY(g)-s.y)<10){g.star=0;s.score+=2;won(s,78,s.y-8,'+2','#ffd046')}if(!g.done&&g.x+26<54){g.done=true;s.score++}if(g.x<64&&g.x+26>50&&(s.y-3<g.a||s.y+3>g.b))s.over=true});if(s.gates[0].x<-30){s.gates.shift();this.gate(s,s.gates[s.gates.length-1].x+110)}if(s.y>140)s.over=true},
  draw(c,s,k){pix(c,0,0,AW,AH,'#1b2346');pix(c,0,90,AW,60,'#2c2f5c');c.fillStyle='#f4eec8';c.beginPath();c.arc(196,44,10,0,7);c.fill();for(let i=0;i<9;i++){const x=((i*34-s.far*.3)%306+306)%306-34;pix(c,x,86+(i*29)%26,26,70,'#232650')}
   s.gates.forEach(g=>{const col=['#8c4a3c','#5d6a86','#7a5a44','#4d6f6a'][g.h];[[22,g.a-22],[g.b,150-g.b]].forEach(([y,h],n)=>{pix(c,g.x,y,26,h,col);pix(c,g.x,y,3,h,'#ffffff22');for(let j=6;j<h-7;j+=11)for(let i=5;i<22;i+=8)pix(c,g.x+i,y+j,4,5,(i+j+g.h)%3?'#ffd98a':'#1c2140');pix(c,g.x-2,n?y:y+h-3,30,3,g.sway?'#ffd046':'#e7edf4')});if(g.star){const y=this.starY(g);halo(c,g.x+13,y,8,'#ffd04633');gem(c,g.x+13,y,6,'#ffd046',STILL?0:Math.sin(s.t*4)*.5)}});pix(c,0,143,AW,7,'#141830');
   c.save();c.translate(58,s.y);c.rotate(clamp(s.vy/260,-.5,.6));c.fillStyle='#fff';c.beginPath();c.moveTo(12,0);c.lineTo(-10,-7);c.lineTo(-5,0);c.fill();c.fillStyle='#c3cede';c.beginPath();c.moveTo(12,0);c.lineTo(-5,0);c.lineTo(-9,6);c.fill();c.fillStyle=k[0];c.fillRect(-7,-1,7,2);c.restore();pops(c,s);strip(c)}}};
/* ---------- the cabinet's screen ---------- */
let PLAY=null,plays=null,aRun=false,aLast=0,overAt=0;const pad={dir:0,x:null,keys:{}};
// Bests from the easier games ("arcade.") are left alone and never shown.
const bestAtGame=k=>Number(store.get('arcade2.'+k))||0,tally=(n,k)=>`${n} ${n===1?GAMES[k].unit.slice(0,-1):GAMES[k].unit}`,saidBest=k=>bestAtGame(k)?`Best: ${tally(bestAtGame(k),k)}`:'No score yet';
function aScreen(c){const w=c.clientWidth||160,k=Math.max(1,Math.min(4,Math.ceil(w*dpr/AW)));c.width=Math.round(AW*k);c.height=Math.round(AH*k);const q=c.getContext('2d');q.setTransform(k,0,0,k,0,0);return q}
function drawArcade(){
  PLAY=plays=null;$$('arcGames').hidden=false;$$('arcPlay').hidden=true;$$('arcName').textContent='Arcade';$$('arcBack').hidden=true;const box=$$('arcGames');box.textContent='';
  for(const k in GAMES){if(GAMES[k].alone)continue;const b=btn('lgGame','',()=>startGame(k)),c=el('canvas');c.setAttribute('aria-hidden','true');b.append(c,el('b','',GAMES[k].name),el('span','',saidBest(k)));box.append(b);const s=GAMES[k].start();for(let i=0;i<(GAMES[k].move?95:20);i++)GAMES[k].step(s,.02,{dir:0,x:null});GAMES[k].draw(aScreen(c),s,cols(me))}}
function startGame(k){
  PLAY=k;const G=GAMES[k];plays=G.start();pad.dir=0;pad.x=null;pad.keys={};$$('arcGames').hidden=true;$$('arcPlay').hidden=false;$$('arcBack').hidden=!!G.alone;$$('arcName').textContent=G.name;$$('arcSay').textContent=G.how;
  const r=$$('arcKeys');r.textContent='';G.keys.forEach(n=>{const b=el('button','lgBtn'+(n==='Left'||n==='Right'?'':' main'),n);b.type='button';const d=n==='Left'?-1:n==='Right'?1:0;
    if(d){const set=v=>{pad.keys[n]=v;steerPad()};b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);set(true)});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>set(false)))}
    else{b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);aPress()});['pointerup','pointercancel'].forEach(t=>b.addEventListener(t,aRelease));b.addEventListener('click',e=>{if(e.detail===0)plays?.hold!=null?aRelease():aPress()})}
    r.append(b)});
  $$('arcAgain').hidden=true;r.hidden=false;const c=$$('arcScreen');c.setAttribute('aria-label',G.name+'. '+G.how);c.focus({preventScroll:true});aLast=performance.now();if(!aRun){aRun=true;requestAnimationFrame(arcLoop)}}
const steerPad=()=>{pad.dir=(pad.keys.Right?1:0)-(pad.keys.Left?1:0);if(pad.dir)pad.x=null};
function aPress(){if(!plays)return;if(plays.over)return performance.now()-overAt>500&&startGame(PLAY);GAMES[PLAY].press(plays)}
function aRelease(){if(!plays||plays.over)return;const n=plays.thrown;GAMES[PLAY].release?.(plays);if(plays.thrown>n&&(HOOP.x>0||BAR)){shot=performance.now();act('Shoot')}}
function arcLoop(now){
  if(!PLAY||$$('arcade').hidden||!active()){aRun=false;return}requestAnimationFrame(arcLoop);
  const G=GAMES[PLAY],s=plays,was=s.over;let left=Math.min(.1,(now-aLast)/1000);aLast=now;while(left>0&&!s.over){const dt=Math.min(1/60,left);G.step(s,dt,pad);left-=dt}
  if(s.over)s.note='';const c=aScreen($$('arcScreen'));G.draw(c,s,cols(me));const L=G.level(s);if(L!==s.lv){if(s.lv)s.lvAt=s.t;s.lv=L}if(!s.over){const buzz=s.end!=null;AT(c,tally(s.score,PLAY),120,16,16,'#fff','center');AT(c,`Level ${L}`,buzz?8:232,16,14,s.t-(s.lvAt??-9)<1.5?'#c9f06a':'#a9b3c6',buzz?'left':'right')}
  if(s.over){pix(c,0,0,AW,AH,'#070a0fb8');AT(c,tally(s.score,PLAY),120,78,36,'#fff','center');AT(c,s.best?'New best':'Game over',120,102,18,'#c9f06a','center')}
  if(s.over&&!was)aOver(s)}
function aOver(s){overAt=performance.now();const old=bestAtGame(PLAY);if(s.score>old){store.set('arcade2.'+PLAY,s.score);s.best=true}$$('arcSay').textContent=`${tally(s.score,PLAY)}. ${s.best?'A new best.':saidBest(PLAY)+'.'}`;$$('arcKeys').hidden=true;$$('arcAgain').hidden=false;if(root.contains(document.activeElement)&&$$('arcKeys').contains(document.activeElement))$$('arcAgain').focus()}
function arcadeKeys(){
  const sec=$$('arcade'),c=$$('arcScreen'),side={ArrowLeft:'Left',a:'Left',A:'Left',ArrowRight:'Right',d:'Right',D:'Right'},at=e=>{const r=c.getBoundingClientRect();return(e.clientX-r.left)/r.width*AW};
  sec.addEventListener('keydown',e=>{if(!PLAY||e.ctrlKey||e.metaKey||e.altKey)return;if(side[e.key]){pad.keys[side[e.key]]=true;steerPad();e.preventDefault()}else if(e.target===c&&(e.key===' '||e.key==='Enter'||e.key==='ArrowUp')){e.preventDefault();if(!e.repeat)aPress()}});
  addEventListener('keyup',e=>{if(!PLAY)return;if(side[e.key]){pad.keys[side[e.key]]=false;steerPad()}else if(e.key===' '||e.key==='Enter'||e.key==='ArrowUp'){if(document.activeElement===c)aRelease()}});addEventListener('blur',()=>{pad.keys={};pad.dir=0});
  c.addEventListener('pointerdown',e=>{if(!PLAY)return;if(plays.over)return aPress();c.setPointerCapture(e.pointerId);const move=GAMES[PLAY].move;if(move)pad.x=at(e);if(!move||e.pointerType==='mouse')aPress()});
  c.addEventListener('pointermove',e=>{if(PLAY&&GAMES[PLAY].move&&(e.pointerType==='mouse'||e.buttons))pad.x=at(e)});['pointerup','pointercancel'].forEach(t=>c.addEventListener(t,aRelease));
  $$('arcAgain').addEventListener('click',()=>startGame(PLAY));$$('arcBack').addEventListener('click',()=>{drawArcade();$$('arcGames').querySelector('button').focus()})}
/* ---------- pointer and keys ---------- */
function spot(e){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left-cx)/sc,y=(e.clientY-r.top-cy)/sc;let s=null,bd=17;SEATS.forEach(q=>{const[a,b]=iso(q.x,q.y,q.top||(q.bar?22:14)),d=Math.hypot(a-x,b-y);if(d<bd){bd=d;s=q}});const u=(x-OX)/TW,v=(y-OY)/TH;return{s,sx:x,sy:y,x:(u+v)/2,y:(v-u)/2}}
const inBig=p=>{const[a]=iso(BIG.x,BIG.y+BIG.d),[c]=iso(BIG.x+BIG.w,BIG.y),[,t]=iso(BIG.x,BIG.y+BIG.d/2,50),[,u]=iso(BIG.x+BIG.w,BIG.y+BIG.d/2);return p.sx>a&&p.sx<c&&p.sy>t&&p.sy<u};
const inBox=(p,b,h)=>{const[a,c]=iso(b.x+b.w/2,b.y+b.d/2,h/2);return Math.abs(p.sx-a)<34&&Math.abs(p.sy-c)<h/2+16};
const onTv=p=>{const[a,b]=iso(TV.x,0,TV.z),x=p.sx-a,y=p.sy-b-x*.5;return x>-3&&x<TV.w+3&&y>-3&&y<TV.h+3};
const inPass=p=>{const[a,b]=iso(kitX(),0,PASS.z+PASS.h),x=p.sx-a,y=p.sy-b-x*.5;return x>0&&x<PASS.w*TW&&y>0&&y<PASS.h};
const onDot=p=>{const b=bodyBox(dot),m=touch?10/sc:2;return p.sx>b.x-m&&p.sx<b.x+b.w+m&&p.sy>b.y-m&&p.sy<b.y+b.h+m};
const onGus=p=>Math.hypot(p.sx-iso(sully.x,sully.y)[0],(p.sy-iso(sully.x,sully.y,30)[1])*.6)<18;
// Fans often sit in front of the staff: a tap goes to whoever's head and chest it is closer to.
const closer=(p,a,b)=>{const far=q=>{const o=bodyBox(q);return Math.hypot(p.sx-o.x-o.w/2,p.sy-o.y-o.h*.3)};return far(a)<far(b)};
function click(e){if(!JOINED||me.away)return;if(!ring.hidden)return showRing(false);const p=spot(e),f=fanAt(p);if(f&&LoungePlay.waiting(f.pid))return LoungePlay.five(f.pid);if(f&&onDot(p)&&closer(p,dot,f))return openDot();if(f&&onGus(p)&&closer(p,sully,f))return openTalk();if(f)return touch?showFan(f===fanUp?null:f):openProfile(f.pid);if(touch&&fanUp)return showFan(null);if(onDot(p))return openDot();if(p.s&&!p.s.by)return show(null),sitAt(me,p.s);if(Math.hypot(p.sx-iso(dog.x,dog.y)[0],p.sy-iso(dog.x,dog.y)[1]+9)<17)return pet();if(BAR?onBarTv(p):onTv(p))return showPane('past');if(!p.s&&onGus(p))return openTalk();if(BAR)return barClick(p);if(!p.s&&inPass(p))return openTalk(1);if(inWc(p))return toWc();if(PLAYS[extras()[0]]&&BIG.x<p.x+1&&inBig(p))return go(PLAYS[extras()[0]]);const t=[[JUKE,62,'juke'],[CAB,70,'arcade'],[HOOP,70,'hoops']].filter(([b,h])=>b.x>0&&inBox(p,b,h)).map(([b,,k])=>[Math.abs(p.sx-iso(b.x+b.w/2,b.y+b.d/2)[0]),k]).sort((a,b)=>a[0]-b[0])[0];if(t)return go(t[1]);if(oldCabs()&&inBox(p,FOOS,58))return go('arcade',[FOOS.x+.9,FOOS.y+1.3],3);show(null);if(!blocked(p.x,p.y))walk(me,p.x,p.y)}
function build(host){
  host.innerHTML=`<div class="lgPage out"><h2 class="srOnly">Lounge</h2>
<div class="lgStage" data-lg="stage"><canvas data-lg="c" tabindex="0" role="application" aria-label="The Lounge. Arrow keys walk. Enter goes to the nearest seat or thing. Keys 1 to 5 are emotes. T writes in the chat."></canvas>
 <div class="lgRing" data-lg="ring" role="group" aria-label="Emotes" hidden></div>
 <button type="button" class="lgBtn lgDoor" data-lg="door" aria-haspopup="true">Room: Matchday</button>
 <section class="lgTalk" data-lg="talk" aria-label="At the bar" hidden><canvas data-lg="face" aria-hidden="true"></canvas><div class="lgSay"><h3 data-lg="who"></h3><p data-lg="line" role="status"></p></div><button type="button" class="lgBtn lgX" data-close aria-label="Close">\u00d7</button><div class="lgSaid" data-lg="said"></div></section>
 <div class="lgCorner"><button type="button" class="lgBtn main" data-lg="bite" hidden>Take a bite</button><button type="button" class="lgBtn" data-lg="emote" aria-expanded="false">Emote</button><button type="button" class="lgBtn" data-lg="openLocker">Locker room</button><button type="button" class="lgBtn" data-lg="sideShow" hidden>Show panel</button></div>
 <section class="lgFanCard" data-lg="fan" aria-label="Fan card" hidden></section>
 <section class="lgPop lgArcade" data-lg="arcade" aria-label="Arcade" hidden><div class="lgRoomsHead"><h3 data-lg="arcName">Arcade</h3><div class="lgHeadBtns"><button type="button" class="lgBtn" data-lg="arcBack" hidden>All games</button><button type="button" class="lgBtn" data-close>Leave</button></div></div><div class="lgGames" data-lg="arcGames"></div><div class="lgPlay" data-lg="arcPlay" hidden><canvas data-lg="arcScreen" tabindex="0" role="application"></canvas><p data-lg="arcSay" role="status"></p><div class="lgRow" data-lg="arcKeys"></div><button type="button" class="lgBtn main wide" data-lg="arcAgain" hidden>Play again</button></div></section>
 <section class="lgPop" data-lg="juke" aria-label="Jukebox" hidden><h3>Set the mood</h3><div class="lgRow" data-lg="moods"></div><div class="lgRow"><button type="button" class="lgBtn" data-close>Leave</button></div></section>
 <section class="lgPop lgRooms" data-lg="rooms" aria-label="Rooms" hidden><div class="lgRoomsHead"><h3>Pick a bar</h3><p data-lg="roomsNote" role="status"></p><button type="button" class="lgBtn" data-close>Close</button></div><div class="lgRoomList" data-lg="roomList"></div></section></div>
<section class="lgJoin" data-lg="join" aria-label="Join the Lounge"><div class="lgJoinTop"><div class="lgJoinGame" data-lg="joinGame"></div><button type="button" class="lgBtn" data-lg="joinSee" hidden>See the matchup</button></div>
 <div class="lgJoinMore" data-lg="joinMore"><ul data-lg="joinList" aria-label="Other games"></ul></div>
 <div class="lgJoinGo"><p data-lg="joinWho" role="status"></p><button type="button" class="lgBtn main" data-lg="joinGo">Join Lounge</button><button type="button" class="lgBtn" data-lg="joinRooms">Change room</button><button type="button" class="lgBtn" data-lg="joinLocker">Locker room</button></div></section>
<aside class="lgSide" aria-label="Lounge panel"><header class="lgHead"><h3 data-lg="zone" tabindex="-1"></h3><div class="lgHeadBtns"><button type="button" class="lgBtn" data-lg="stand">Stand up</button><button type="button" class="lgBtn" data-lg="sideHide">Hide</button></div></header>
 <div class="lgPanes lgDesk" role="group" aria-label="What the panel shows"><button type="button" class="lgPane" data-desk="chat" aria-pressed="true">Chat<b data-lg="unread" hidden></b></button><button type="button" class="lgPane" data-desk="room" aria-pressed="false">What's on</button></div>
 <section class="lgChat" data-lg="chat" aria-label="Room chat"><ul class="lgLog" data-lg="log" role="log" tabindex="0" aria-label="Messages"></ul><form class="lgSend" data-lg="sendForm"><p class="lgErr" data-lg="sayErr" role="alert" hidden></p><div class="lgRow"><input data-lg="word" type="text" maxlength="200" autocomplete="off" enterkeyhint="send" aria-label="Your message" placeholder="Say something"><button type="submit" class="lgBtn main" data-lg="send">Send</button></div></form></section>
 <div class="lgPanel" data-lg="panel" hidden></div>
 <footer class="lgFoot"><label class="lgShow"><input type="checkbox" data-lg="show"><span data-lg="showText">Show me to other fans</span></label><button type="button" class="lgBtn" data-lg="leave">Leave</button></footer></aside>
<section class="lgLocker" data-lg="locker" aria-label="Locker room" hidden><div class="lgFit"><canvas data-lg="big" role="img" aria-label="Your fan"></canvas><div class="lgCard"><div><h3 data-lg="lname"></h3><p data-lg="lteam"></p></div><button type="button" class="lgBtn" data-lg="lturn">Turn around</button></div><dl class="lgLevel"><dt data-lg="llevel"></dt><dd data-lg="lnext"></dd></dl></div>
 <div class="lgWardrobe"><header class="lgHead"><h3>Locker room</h3><div class="lgHeadBtns"><button type="button" class="lgBtn" data-lg="lshuffle">Shuffle</button><button type="button" class="lgBtn" data-lg="lundo">Undo changes</button></div></header><div class="lgGroups" data-lg="lgroups" role="group" aria-label="Part of your look"></div><div class="lgTabs" data-lg="ltabs" role="group" aria-label="What to change"></div><div class="lgBox" data-lg="lbox"></div><footer class="lgSave"><p data-lg="lnote" role="status"></p><button type="button" class="lgBtn" data-lg="lback">Cancel</button><button type="button" class="lgBtn main" data-lg="lsave">Save look</button></footer></div></section>
<p class="srOnly" data-lg="status" role="status"></p></div>`;
  root=host.firstElementChild;cv=$$('c');g=cv.getContext('2d');bg=document.createElement('canvas');ring=$$('ring');
  LoungePlay.start({mount:$$('stage'),post:(a,b)=>lbPost(a,{...who(),...b}),me:()=>MYPID||g_(()=>myProfileId())||'',name:myName,muted,tell,
    cols:pid=>{const p=playFan(pid);return p&&cols(p)},face:pid=>{const p=playFan(pid);return p&&avatar(p)},act:(pid,k)=>{const p=playFan(pid);if(p)act(k,p)},fan:(g,pid,x,y,u,pose)=>{const p=playFan(pid);if(p)blit(g,sprite({...p,seat:null},false,false,false,0,pose||'',false),x,y,u)},
    refresh:()=>{chatAt=0},look:()=>{regsAt=0},touch:()=>{touchedAt=Date.now()},changed:()=>{if(DESK==='room')drawSide();kick()}});
  EMOTES.forEach(([k,n],i)=>{const b=btn('','',()=>{emote(k);showRing(false);cv.focus({preventScroll:true})}),c=el('canvas');c.width=c.height=136;c.setAttribute('aria-hidden','true');const a=-Math.PI/2+i*Math.PI*2/5;b.style.left=Math.round(Math.cos(a)*78)+'px';b.style.top=Math.round(Math.sin(a)*78)+'px';b.append(c,el('span','',n));ring.append(b)});
  GROUPS.forEach((n,i)=>{const b=btn('lgPane',n,()=>{TAB=LAST[i];drawLocker()});b.dataset.key='group:'+i;$$('lgroups').append(b)});TABS.forEach(([k,n,,group])=>{const b=btn('lgTab',n,()=>{TAB=k;drawLocker()});b.dataset.key='tab:'+k;b.dataset.group=group;$$('ltabs').append(b)});
  Object.keys(MOODS).forEach(m=>$$('moods').append(btn('lgBtn',m,()=>{mood=m;STAGE.key='';store.set('mood',m);dirty=true;drawMoods();kick()})));
  root.querySelectorAll('[data-desk]').forEach(b=>b.addEventListener('click',()=>setDesk(b.dataset.desk)));$$('sendForm').addEventListener('submit',e=>{e.preventDefault();sendWord()});$$('word').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cv.focus({preventScroll:true})}});
  ['pointermove','pointerdown','keydown'].forEach(t=>root.addEventListener(t,()=>{touchedAt=Date.now()},{passive:true}));
  root.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>show(null)));
  $$('emote').addEventListener('click',()=>showRing(ring.hidden,true));$$('door').addEventListener('click',()=>{showRing(false);show($$('rooms').hidden?'rooms':null)});$$('openLocker').addEventListener('click',()=>openLocker(true));$$('lback').addEventListener('click',()=>openLocker(false)/* the draft is dropped: the saved look was never touched */);$$('lsave').addEventListener('click',saveLook);$$('lshuffle').addEventListener('click',shuffleLook);$$('lundo').addEventListener('click',()=>{TRY={...me.look};TURN=0;drawLocker()});$$('lturn').addEventListener('click',()=>{TURN=1-TURN;paintBig()});arcadeKeys();$$('bite').addEventListener('click',bite);$$('stand').addEventListener('click',standUp);$$('joinGo').addEventListener('click',join);$$('joinSee').addEventListener('click',openScreen);$$('leave').addEventListener('click',leave);$$('joinRooms').addEventListener('click',()=>show('rooms'));$$('joinLocker').addEventListener('click',()=>openLocker(true));$$('sideHide').addEventListener('click',()=>setSide(false,true));$$('sideShow').addEventListener('click',()=>setSide(true,true));
  $$('show').addEventListener('change',async e=>{const hidden=!e.target.checked;HIDDEN=hidden;const d=await lbPost('lounge-save',{...who(),hidden});if(!d?.ok){HIDDEN=!hidden;tell('That did not save. Try again.')}else {tell(hidden?'Other fans cannot see you.':'Other fans can see you.');here()}drawSide()});
  cv.addEventListener('pointerdown',e=>{touch=e.pointerType!=='mouse'});$$('stage').addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')overFan(null)});$$('fan').addEventListener('pointerenter',()=>clearTimeout(fanTimer));
  cv.addEventListener('pointermove',e=>{if(!JOINED)return;const q=spot(e),f=fanAt(q),h=f?null:q.s;if(e.pointerType==='mouse'){overFan(f);cv.style.cursor='pointer'}if(h!==hover){hover=h;kick()}});cv.addEventListener('click',click);
  cv.addEventListener('keydown',e=>{if(!JOINED||e.ctrlKey||e.metaKey||e.altKey)return;keys.Shift=e.shiftKey;if(e.key.startsWith('Arrow')){keys[e.key]=true;if(!e.repeat)move(.07);e.preventDefault();kick()}else if(e.key.toLowerCase()==='t'){setSide(true);setDesk('chat',true);e.preventDefault()}else if(e.key==='Enter'){useNear();e.preventDefault()}else if(/^[1-5]$/.test(e.key)){emote(EMOTES[e.key-1][0]);e.preventDefault()}});
  root.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!ring.hidden)showRing(false,true);else if(POPS.some(k=>!$$(k).hidden))show(null);else if(MODE==='locker')openLocker(false)});
  addEventListener('keyup',e=>{keys[e.key]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});document.addEventListener('visibilitychange',wake);
  new ResizeObserver(()=>{if(MODE==='room'&&VIEW==='lounge'){size();drawJoin();kick()}}).observe($$('stage'));
  new ResizeObserver(()=>{if(MODE==='locker'&&VIEW==='lounge')paintBig()}).observe($$('big').parentElement);
  if(document.fonts){document.fonts.ready.then(()=>{dirty=true;kick()});document.fonts.addEventListener?.('loadingdone',()=>{WALLS.key=WALLS.want='';kick()})}
  const pickSpot=()=>{for(let i=0;i<20;i++){const x=1+Math.random()*14,y=3+Math.random()*8;if(!blocked(x,y)&&!SEATS.some(s=>Math.hypot(s.x-x,s.y-y)<.8)&&!PLANTS.some(p=>Math.hypot(p.x+.22-x,p.y+.22-y)<1.3))return[x,y]}},every=(ms,f)=>setInterval(()=>{if(active())f()},ms);
  if(!calm){
  every(7000,()=>{if(dot.path.length||onJob(dot)||!$$('talk').hidden&&WHO==='dot')return;const t=TABLES[Math.random()*TABLES.length|0],w=Math.random()<.55&&t&&[[t.x+t.w/2,t.y+t.d+.5,3],[t.x+t.w+.5,t.y+t.d/2,2],[t.x+t.w*.2,t.y+t.d+.5,3],[t.x+t.w+.5,t.y+t.d*.2,2],[t.x-.5,t.y+t.d/2,0]].find(([x,y])=>!blocked(x,y)&&!SEATS.some(s=>Math.hypot(s.x-x,s.y-y)<.5));if(w)return walk(dot,w[0],w[1],()=>{dot.dir=w[2];dot.wipe=performance.now()+3600});const q=pickSpot();if(q)walk(dot,...q)});
  every(11000,()=>{const q=pickSpot();if(q&&!dog.path.length&&!me.then&&!(dog.love&&performance.now()-dog.love<4000))dog.path=route(dog,{x:q[0],y:q[1]})});
  every(6500,()=>{if(!$$('talk').hidden||onJob(sully))return;if(BAR){sully.path=[{x:BAR.keep,y:1.3+Math.random()*4.2}];sully.then=()=>{sully.dir=0};return}if(dot.y<2.6)return;sully.path=[{x:COUNTER.x+.7+Math.random()*5,y:1.35}];sully.then=()=>{sully.dir=1}})}
  every(500,()=>{if(pup&&Math.hypot(pup.x-me.x,pup.y-me.y)>1.25){const q=[[.75,.2],[-.75,.2],[.2,.75],[.2,-.75]].map(o=>({x:me.x+o[0],y:me.y+o[1]})).find(q=>!blocked(q.x,q.y));if(q)pup.path=route(pup,q)}});
  setInterval(presence,1000);addEventListener('pageshow',e=>{if(e.persisted)leave()});addEventListener('pagehide',()=>{if(JOINED)navigator.sendBeacon?.(LEADERBOARD_URL+'?action=lounge-here',new Blob([JSON.stringify({token:g_(()=>authToken())||undefined,...who(),left:true})],{type:'application/json'}))});every(400,kitchenTick);every(1000,chatTick);every(30000,refreshGame);
  wear(cleanLook(g_(()=>JSON.parse(store.get('look')||'null')))||looksFor(g_(()=>deviceId())));}
window.MatchdayLounge={
  open(host){if(!root||!host.contains(root)){me.name=myName();build(host);size()}me.name=myName();load();wake()},
  live(){if(root&&VIEW==='lounge')refreshGame()},
  // The way in from a game: walk over if the Lounge is already open.
  go(){const h=hallNow();if(root&&h!==HALL)walkTo(h)},
  wake(){if(root){if(MODE==='room')size();wake()}},
  censor(){if(root)drawChat()},
  ask:{squad:(h,k)=>{HALL=h;return rowsHere(k).map(r=>r.name)},team:(n,k)=>[report(n,k),sideOf(n,k,'o'),sideOf(n,k,'d'),lastOut(n,k),nextUp(n,k),verdict(n,k)],room:k=>[bestAt,movers,bigWin].map(f=>f(rowsHere(k),k).t),takes,school,stories:STORIES,voices:VOICE},
};
})();
