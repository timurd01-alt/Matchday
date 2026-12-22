// The Lounge (Build 1222A): a pixel sports bar you walk around in.
// Loaded only when its tab is opened (renderLounge in app-3-panels.js), so no
// other page carries it. Nobody here is invented: the fans are real people who
// pressed Join Lounge and have not left, and Sully, Dot, Blitz and the walkers outside are
// scenery that never speaks for a fan. The game, topics, leaders and team
// flags come from the same data the rest of the site shows.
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
// The league of each side of a game. The fixture's own record comes first: a
// short name alone can match the wrong school ("Southern" is also the start of
// Southern Illinois).
function sidesOf(x,m=matchFor(x.home,x.away,x.at)){
  const side=(t,n)=>LEAGUE_OF.get(String(t?.group||t?.conference||leagueRows().find(x=>x[1].some(r=>r===school(n)))?.[0]||g_(()=>gameConference({name:n}))||'').toLowerCase())||'';
  return [side(m?.home,x.home),side(m?.away,x.away)];
}
/* ---------- the rooms: the Matchday bar, and one for every conference ---------- */
// HALL is the room you are in; '' is the Matchday bar. A conference that does
// not play the sport on the page has no room there.
let HALL='',REGS=[];
const halls=()=>leagueRows().map(x=>x[0]).sort((a,b)=>a.localeCompare(b));
const hallNow=()=>{const h=store.get('room')||'';return h&&halls().includes(h)?h:''};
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
function car(g,x,y,long,c){const w=long?2.5:1.15,d=long?1.15:2.5,z=-9;poly(g,[iso(x-.1,y-.1,-14),iso(x+w+.2,y-.1,-14),iso(x+w+.2,y+d+.2,-14),iso(x-.1,y+d+.2,-14)],"#0007");
 box(g,x,y,w,d,z,11,mix(c,.12),mix(c,-.25),mix(c,-.45));const a=long?[x+.55,y+.1,1.25,.95]:[x+.1,y+.55,.95,1.25];box(g,...a,z+11,9,mix(c,.2),"#5f7f9c","#3f586f");
 const fx=long?[[x+w,y+.15],[x+w,y+d-.15]]:[[x+.15,y+d],[x+w-.15,y+d]];fx.forEach(p=>{const q=iso(p[0],p[1],z+6);g.fillStyle="#ffe9b0";g.fillRect(q[0]-2,q[1]-2,4,3)});
 const wh=long?[[x+.5,y+d],[x+2,y+d]]:[[x+w,y+.5],[x+w,y+2]];wh.forEach(p=>{const q=iso(p[0],p[1],-11);g.fillStyle="#07090c";g.beginPath();g.ellipse(q[0],q[1],5,6,0,0,7);g.fill();g.fillStyle="#7e8a9a";g.beginPath();g.ellipse(q[0],q[1],2,2.6,0,0,7);g.fill()})}
/* ---------- where each conference lives ----------
   Every league gets its own region, outside and in: the ground, trees, shops,
   landmark and yard outside; the floor, panelling, corner piece, wall piece
   and plants inside. Places and pastimes only, never a school's own mark. */
const FALL=["#c8502e","#d98a3a","#e0b13a"],GREEN=["#4f9a52","#5fa655","#3f8a4c"],BLOOM=["#e8a5bd","#f3dfe6","#d98aa8"];
const GROUND={green:["#4f8a4c",["#e8d56a","#3f7540","#6ba35c"]],lush:["#5b9147",["#fff3f0","#4a7d3a","#7bad5c"]],leaves:["#6f8a45",["#d9702e","#c79a35","#59763a"]],wheat:["#b8a04e",["#e8d083","#94803a","#cdb562"]],
 snow:["#cfdcea",["#ffffff","#b9c9dc","#ffffff"]],sand:["#d9bf8c",["#f6ead0","#c9ac78","#efdcb0"]],desert:["#c98f5e",["#8a9a5a","#a87044","#e0b083"]],marsh:["#66803f",["#a9b45a","#4a6632","#8a9a4c"]]};
const land_=(ground,tree,leaf,mark,yard,shops,brick,awn,floor,panel,corner,side,pot,o)=>({ground:GROUND[ground],snow:ground==="snow",tree,leaf,mark,yard,floor,panel,corner,side,pot,
 shops:shops.split("|").map((n,i)=>[brick[i%brick.length],awn[i%awn.length],n]),...o});
const HOME=land_("green","oak",["#4f9a52","#d98a3a","#c9a23a"],"campus","","BOOKS|DINER|COFFEE|PIZZA|RECORDS|TACOS",["#a8604a","#b98a5a","#8c4a3c","#c29a6a","#9c5442","#b07a52"],["#2f7d4a","#c8322f","#335ea8","#c8322f","#7b3f98","#2f7d4a"],"#3b2619","#4a2e1c","foos","books","fern");
const RED=["#a8543f","#8c4a3c","#b9654a"],PALE=["#d9cdb4","#c9b48c","#e2d6bf"],TIMBER=["#7d5a40","#6b4a34","#8a6a4c"],PASTEL=["#e8c9b0","#bfe0dc","#f2d0a0","#e9b8a8"],CLAY=["#c98a5e","#d9a273","#b87548"],GREY=["#8a8f9a","#9c6a58","#747b88"];
const LANDS={
 'SEC':land_("lush","moss",GREEN,"grove","cornhole","GENERAL|BBQ|SWEET TEA|BISCUITS|PEACHES|PRALINES",[...RED,"#d9cdb4"],["#c8322f","#335ea8","#e6a21f"],"#4a2a17","#4a2e1c","cowbell","barrels","fern"),
 'BIG TEN':land_("snow","pine",GREEN,"farm","snowman","SKATES|SUPPER CLUB|COCOA|CHEESE|BRATS|HARDWARE",RED,["#335ea8","#2f7d4a","#e6a21f","#c8322f"],"#2e1d15","#4a2e1c","axe","helmets","fir"),
 'BIG 12':land_("wheat","scrub",GREEN,"ranch","hay","FEED|STEAKS|BOOTS|CHILI|SADDLES|KOLACHES",TIMBER,["#c8322f","#e6a21f","#8a5a34"],"#5a3a20","#5c3a22","saddle","helmets","cactus"),
 'ACC':land_("green","oak",BLOOM,"chapel","cornhole","BOOKS|BARBECUE|SODA|HUSH PUPPIES|RECORDS|PIES",[...PALE,"#a8543f"],["#335ea8","#7fb2d9","#c8322f"],"#6b4526","#d8d2c4","rockers","books","fern"),
 'PAC-12':land_("green","fir",GREEN,"mountains","logs","OUTFITTER|SALMON|ESPRESSO|TACOS|VINYL|CEDAR CO",TIMBER,["#2f7d4a","#e6a21f","#24808a"],"#6b4a30","#54402c","canoe","jerseys","fir"),
 'BIG EAST':land_("green","oak",FALL,"skyline","hydrant","NEWS|BAGELS|DELI|PIZZA|ARCADE|CANNOLI",[...GREY,"#a8543f"],["#c8322f","#2f7d4a","#335ea8"],"#33302f","#6e3428","arcade","gameballs","fern",{tile:["#d8d4ca","#2c3038"],walk:"#9a9da6"}),
 'AMERICAN':land_("lush","moss",GREEN,"riverboat","cornhole","BLUES|BEIGNETS|JAZZ|RIBS|CIGARS|PO BOYS",["#b9654a","#d9b48c","#8a6a7c","#7f9a8c"],["#7b3f98","#2f7d4a","#e6a21f"],"#3a2030","#46243a","piano","barrels","fern"),
 'MOUNTAIN WEST':land_("desert","cactus",GREEN,"mesa","agave","CHILES|TAMALES|TURQUOISE|TACOS|RODEO|POTTERY",CLAY,["#24a0a8","#c8322f","#e6a21f"],"#8a5a3c","#b06a42","cannon","jerseys","cactus",{walk:"#c9a888"}),
 'SUN BELT':land_("marsh","moss",GREEN,"bayou","traps","BAIT|GUMBO|ICE HOUSE|CATFISH|FIDDLES|PECANS",["#7f9a8c","#c9b48c","#a8705a"],["#e6a21f","#2f7d4a","#335ea8"],"#54402c","#3f5a52","sousa","helmets","palm"),
 'MAC':land_("leaves","oak",FALL,"mill","pumpkins","UNION HALL|PIEROGIES|COFFEE|WINGS|BOWLING|DONUTS",RED,["#2f7d4a","#e6a21f","#335ea8"],"#5a4030","#3f4650","bowl","kegs","fern"),
 'CUSA':land_("lush","oak",GREEN,"paddock","hay","TACK|FRIED PIES|FIDDLES|HOT BROWN|BLUEGRASS|SMOKEHOUSE",[...RED,"#d9cdb4"],["#335ea8","#c8322f","#2f7d4a"],"#5a3018","#4a2e1c","saddle","barrels","fern"),
 'A-10':land_("green","oak",BLOOM,"rowhouses","hydrant","CHEESE STEAKS|WATER ICE|COFFEE|PRETZELS|RECORDS|HOAGIES",["#9c4a3c","#b0604a","#7d3f35"],["#c8322f","#335ea8","#2f7d4a"],"#4a3022","#5a2a24","nets","books","fern",{walk:"#a88a7c"}),
 'AMERICA EAST':land_("leaves","birch",FALL,"covered","pumpkins","MAPLE|CHOWDER|CIDER|FLANNEL|CREAMERY|SYRUP",["#e6e0d0","#a84a3c","#8fa0ac"],["#c8322f","#2f7d4a","#335ea8"],"#6b4526","#3c5046","bell","gameballs","fir"),
 'ASUN':land_("lush","palm",GREEN,"springs","crates","CITRUS|GATOR TOURS|SMOOTHIE|CUBANOS|SHELLS|KEY LIME",PASTEL,["#f08a2a","#24a0a8","#e65c7a"],"#a07c52","#3f8a86","nets","gameballs","palm"),
 'BIG SKY':land_("snow","pine",GREEN,"mountains","logs","FLY SHOP|HUCKLEBERRY|SKI RENTAL|ELK CHILI|HATS|TRADING CO",TIMBER,["#335ea8","#c8322f","#2f7d4a"],"#5c3d26","#6b4a30","skis","jerseys","fir",{cabin:1}),
 'BIG SOUTH':land_("lush","oak",BLOOM,"orchard","crates","PEACHES|FURNITURE|SWEET TEA|BOILED PEANUTS|PIES|QUILTS",[...PALE,"#b9654a"],["#f08a2a","#2f7d4a","#e65c7a"],"#7a5230","#8a9a7c","rockers","gameballs","fern"),
 'BIG WEST':land_("sand","palm",GREEN,"pier","surfsign","BOARDS|FISH TACOS|SKATE|BURRITOS|SHADES|ACAI",PASTEL,["#e65c7a","#e6a21f","#335ea8"],"#a8865e","#c9764a","cruiser","boards","palm"),
 'CAA':land_("green","oak",GREEN,"lighthouse","traps","OYSTERS|SAILS|COFFEE|CRAB CAKES|MARINA|TAFFY",["#e2e6ea","#8fa8bc","#b9654a"],["#2c6abb","#c8322f","#e7edf4"],"#7d6a52","#2c4a6b","rowboat","jerseys","fern"),
 'HORIZON':land_("snow","birch",FALL,"lighthouse","snowman","FERRY|FRIES|CUSTARD|CONEYS|MOTORS|KIELBASA",GREY,["#335ea8","#e6a21f","#c8322f"],"#3c3430","#37506b","hockey","kegs","fir",{freighter:1}),
 'IVY LEAGUE':land_("leaves","oak",FALL,"ivy","leafpile","RARE BOOKS|TAILOR|TEA ROOM|CHESS|PRINTS|TWEED",["#8c4438","#9a8f7c","#7a3f35"],["#01563f","#8c2a28","#1a2f55"],"#40231a","#3a2018","oars","books","fern"),
 'MAAC':land_("leaves","oak",FALL,"bridge","pumpkins","PIZZA|FERRY|BAGELS|DINER|CIDER|GELATO",[...RED,"#8a8f9a"],["#c8322f","#2f7d4a","#335ea8"],"#33302f","#2f4a6b","scorer","kegs","fern",{tile:["#d9cbb0","#8c332a"]}),
 'MEAC':land_("green","oak",BLOOM,"monument","","HALF SMOKES|JAZZ|CRAB|BOOKS|SOUL FOOD|GO-GO",["#a8604a","#c9b48c","#7a6a8c"],["#e6a21f","#7b3f98","#c8322f"],"#4a2a22","#3a2a5a","drums","books","fern"),
 'MVC':land_("wheat","oak",GREEN,"arch","corn","TOASTED RAVIOLI|CUSTARD|BLUES|POPCORN|HARDWARE|PORK STEAKS",RED,["#c8322f","#335ea8","#e6a21f"],"#6b4526","#3f4a6b","hardwood","kegs","fern"),
 'NEC':land_("snow","oak",["#c8d4e0","#a9b8c8","#dfe8f0"],"skyline","snowman","CHOWDER|COFFEE|SLICES|HARDWARE|BAKERY|CLAMS",[...RED,"#747b88"],["#335ea8","#2f7d4a","#c8322f"],"#4a3428","#2f5a78","hockey","books","fir"),
 'OVC':land_("leaves","oak",FALL,"riverboat","hay","HONKY TONK|HOT CHICKEN|GUITARS|CATFISH|BOOTS|BANJOS",[...RED,"#8a6a4c"],["#e6a21f","#c8322f","#335ea8"],"#5a3018","#6b2a34","guitars","barrels","fern"),
 'PATRIOT':land_("green","oak",FALL,"parade","cannon","TAVERN|MAPS|CHOWDER|CLOCKS|PRINTERS|BAKERY",["#a8543f","#e2d6bf","#8c4a3c"],["#c8322f","#1a2f55","#e7edf4"],"#5a3a24","#2c3f66","oars","barrels","fern",{walk:"#a88a7c"}),
 'SOCON':land_("leaves","fir",GREEN,"ridges","logs","CIDER|TROUT|BANJOS|MOONPIES|QUILTS|HONEY",TIMBER,["#c8322f","#2f7d4a","#e6a21f"],"#5c3d26","#6b4a30","guitars","rockers","fir"),
 'SOUTHLAND':land_("sand","palm",GREEN,"shrimpers","traps","CRAWFISH|BAIT|ZYDECO|SHRIMP|KOLACHES|SNOBALLS",["#8fb0a8","#e2c79a","#c97a5a"],["#e6a21f","#24808a","#c8322f"],"#6b5038","#2f5a58","lockers","kegs","palm"),
 'SUMMIT':land_("snow","pine",GREEN,"ice","snowman","HOTDISH|SKATES|COCOA|WALLEYE|MITTENS|LEFSE",TIMBER,["#335ea8","#c8322f","#e6a21f"],"#4f3a2a","#3a5068","hockey","skis","fir"),
 'SWAC':land_("lush","moss",GREEN,"band","cornhole","SOUL FOOD|TURKEY LEGS|RECORDS|FISH FRY|BRASS|TEA CAKES",["#b9654a","#d9b48c","#8c4a3c"],["#e6a21f","#7b3f98","#2f7d4a","#c8322f"],"#4a2a17","#5a3420","drums","speakers","fern"),
 'UAC':land_("desert","scrub",GREEN,"oilfield","agave","CAFE|BRISKET|BOOTS|QUESO|DIESEL|PIE",CLAY,["#335ea8","#c8322f","#e6a21f"],"#6b4526","#8a5a3a","saddle","barrels","cactus"),
 'WCC':land_("sand","palm",GREEN,"beach","surfsign","SURF|SMOOTHIE|COFFEE|TACOS|RECORDS|POKE",PASTEL,["#24cad2","#e6a21f","#e65c7a","#335ea8"],"#7d6750","#2f6f74","boards","gameballs","palm")};
const land=()=>LANDS[ROOM.name]||HOME;
/* The inside: a floor plan, then the wall finish, bar, tables, seats, sofa, rug
   and the light behind the bottles. Drawn from what bars in each region really
   have: docs/research/2026-12-21-lounge-regional-interiors.md. */
const room_=(plan,wall,bar,table,seat,sofa,rug,light)=>({plan,wall,bar,table,seat,sofa,rug,light});
const INSIDE={
 '':room_(0,"paint","wood","plank","stool","sofa","round","amber"),
 'SEC':room_(4,"ship","wood","cloth","chair","settle","braid","amber"),
 'BIG TEN':room_(1,"pine","wood","slab","chair","booth","hide","amber"),
 'BIG 12':room_(2,"tin","tin","barrel","keg","settle","serape","amber"),
 'ACC':room_(3,"ship","wood","plank","chair","sofa","braid","gold"),
 'PAC-12':room_(5,"logs","log","slab","bench","settle","plaid","amber"),
 'BIG EAST':room_(1,"brick","marble","round","stool","booth","round","rose"),
 'AMERICAN':room_(3,"paint","brick","round","chair","sofa","dance","rose"),
 'MOUNTAIN WEST':room_(2,"adobe","tile","mosaic","chair","settle","serape","amber"),
 'SUN BELT':room_(5,"tin","wood","news","crate","settle","braid","teal"),
 'MAC':room_(4,"brick","wood","plank","stool","booth","plaid","amber"),
 'CUSA':room_(0,"pine","wood","barrel","chair","settle","plaid","gold"),
 'A-10':room_(2,"tile","marble","round","chair","booth","round","gold"),
 'AMERICA EAST':room_(3,"stone","wood","slab","chair","settle","braid","amber"),
 'ASUN':room_(5,"ship","bamboo","round","rattan","rattan","round","teal"),
 'BIG SKY':room_(2,"logs","log","barrel","keg","settle","hide","amber"),
 'BIG SOUTH':room_(1,"ship","brick","cloth","chair","sofa","braid","gold"),
 'BIG WEST':room_(3,"bamboo","bamboo","round","rattan","rattan","serape","rose"),
 'CAA':room_(5,"ship","tin","plank","crate","settle","round","blue"),
 'HORIZON':room_(4,"brick","chrome","plank","stool","booth","dance","blue"),
 'IVY LEAGUE':room_(0,"panel","marble","slab","chair","sofa","round","gold"),
 'MAAC':room_(2,"brick","tile","cloth","chair","booth","round","amber"),
 'MEAC':room_(1,"paint","brick","round","chair","booth","dance","rose"),
 'MVC':room_(3,"brick","wood","plank","bench","sofa","plaid","amber"),
 'NEC':room_(0,"tile","marble","round","stool","booth","braid","blue"),
 'OVC':room_(5,"pine","wood","barrel","keg","settle","dance","rose"),
 'PATRIOT':room_(1,"panel","wood","slab","chair","settle","braid","gold"),
 'SOCON':room_(3,"logs","log","plank","bench","settle","braid","amber"),
 'SOUTHLAND':room_(4,"tin","tin","news","crate","settle","serape","teal"),
 'SUMMIT':room_(2,"pine","log","slab","bench","booth","plaid","blue"),
 'SWAC':room_(5,"paint","chrome","cloth","chair","booth","dance","gold"),
 'UAC':room_(0,"adobe","tin","barrel","keg","settle","hide","amber"),
 'WCC':room_(1,"bamboo","tile","mosaic","rattan","rattan","round","teal")};
const inside=()=>INSIDE[ROOM.name]||INSIDE[''];
// Where things stand. bar is the left end of the counter: 8.7 puts it at the
// far right with the screens on the left, .9 swaps the two.
const PLANS=[
 {bar:8.7,t:[[3.2,3.4],[8.3,5.6],[3.8,7.6],[9.6,9.2]],couch:[11.95,5.4],corner:[5.4,10.2]},
 {bar:8.7,t:[[9,5.2],[12.7,5.2],[5.2,7.6],[9.6,8.4]],couch:[3.2,3.2],corner:[12.9,8.1]},
 {bar:.9,t:[[9,3.2],[12.6,3.2],[2.6,6.6],[6.6,6.6]],couch:[11.9,5.9],corner:[5.6,10]},
 {bar:.9,t:[[8.8,3.4],[12.4,3.4],[6.8,7],[10.8,7]],couch:[2,5.2],corner:[5.6,10.2]},
 {bar:8.7,t:[[2.6,3.8],[5,3.8],[2.6,7],[5,7]],couch:[11.95,5.4],corner:[8.6,9.6]},
 {bar:.9,t:[[9.2,3.4],[11.6,3.4],[9.2,6.6],[11.6,6.6]],couch:[2.4,5.4],corner:[6.2,9.8]}];
const LIGHT={amber:["#ffcf87","#a8622a","255,176,92"],gold:["#ffe6a0","#b98a2a","255,205,120"],rose:["#ffb0b8","#8c2a4a","255,140,130"],teal:["#a8f0e4","#24747c","190,225,170"],blue:["#b8dcff","#2f5a94","200,200,190"]};
// small builders shared by the scenery and the furniture
const lit=(i,j)=>(i*7+j*13)%5<3?"#ffd27a":nt("#2a3550",.1);
const ob=(g,x,y,w,d,z,h,c)=>box(g,x,y,w,d,z,h,mix(c,.16),c,mix(c,-.26));
const rod=(g,a,b,w,c)=>{const p=iso(...a),q=iso(...b);limb(g,p[0],p[1],q[0],q[1],w,c)};
const disc=(g,x,y,z,r,c,k=1)=>{const p=iso(x,y,z);g.fillStyle=c;g.beginPath();g.ellipse(p[0],p[1],r,r*k,0,0,7);g.fill()};
const barrel=(g,x,y,z,c="#8a5a34")=>{const[a,b]=iso(x,y,z);g.fillStyle=mix(c,-.2);g.beginPath();g.ellipse(a,b,8,4,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.moveTo(a-8,b);g.quadraticCurveTo(a-11,b-11,a-8,b-22);g.lineTo(a+8,b-22);g.quadraticCurveTo(a+11,b-11,a+8,b);g.fill();g.fillStyle=mix(c,-.3);g.fillRect(a+3,b-21,5.5,21);g.fillStyle="#2a2e37";g.fillRect(a-9.4,b-7,18.8,2);g.fillRect(a-9.4,b-17,18.8,2);g.fillStyle=mix(c,.25);g.beginPath();g.ellipse(a,b-22,8,4,0,0,7);g.fill()};
// a building with lit windows on both faces, and a gabled one with its ridge running back to front
const block=(g,x,y,w,d,h,c,step=20,top)=>{const X=x+w,Y=y+d;box(g,x,y,w,d,GZ,h,nt(top||"#5b5f6b"),c,mix(c,-.24));for(let v=10,j=0;v<h-14;v+=step,j++){for(let i=0,n=Math.floor(d/.62);i<n;i++){const a=y+.18+i*(d-.2)/n;poly(g,[iso(X,a+.32,GZ+v+9),iso(X,a,GZ+v+9),iso(X,a,GZ+v),iso(X,a+.32,GZ+v)],lit(i,j+w))}for(let i=0,n=Math.floor(w/.62);i<n;i++){const a=x+.18+i*(w-.2)/n;poly(g,[iso(a,Y,GZ+v+9),iso(a+.32,Y,GZ+v+9),iso(a+.32,Y,GZ+v),iso(a,Y,GZ+v)],lit(i+3,j))}}};
const gable=(g,x,y,w,d,h,rise,c,roof,z0=GZ)=>{const X=x+w,Y=y+d,m=x+w/2,z=z0+h;box(g,x,y,w,d,z0,h,c,c,mix(c,-.22));poly(g,[iso(x,Y,z),iso(X,Y,z),iso(m,Y,z+rise)],mix(c,.08));poly(g,[iso(X+.2,y-.12,z-3),iso(X+.2,Y+.2,z-3),iso(m,Y+.2,z+rise+2),iso(m,y-.12,z+rise+2)],roof)};
const peak=(g,x,y,h,w,c,snow)=>{const[a,b]=iso(x,y,GZ);poly(g,[[a-w,b],[a,b-h],[a+w*.2,b+10]],c);poly(g,[[a,b-h],[a+w,b],[a+w*.2,b+10]],mix(c,-.26));if(snow){const t=h*.36,e=w*.36;poly(g,[[a-e,b-h+t],[a,b-h],[a+e*.2,b-h+t*1.05],[a-e*.15,b-h+t*.72],[a-e*.45,b-h+t*1.15]],"#eef4fa");poly(g,[[a,b-h],[a+e,b-h+t],[a+e*.6,b-h+t*.85],[a+e*.2,b-h+t*1.05]],"#b9c9dc")}};
const water=(slab,x,c="#2f8fb0")=>{slab(-40,-1.6,x,RD,nt(c,.3));slab(-40,-1.6,x-3.2,RD,nt(mix(c,-.24),.34));slab(x-.4,-1.6,x,RD,nt("#e4f1f6",.12));for(let i=0;i<34;i++){const a=x-1.2-((i*5.3)%13),y=-1+((i*3.7)%12.4);slab(a,y,a+.14,y+.9+(i%3)*.4,nt("#d8f0f8",.25))}};
const hull=(g,x,y,w,d,h,c)=>{const X=x+w,Y=y+d;poly(g,[iso(x+.2,Y-.3,GZ),iso(X-.2,Y-.3,GZ),iso(X,Y,GZ+h),iso(x,Y,GZ+h)],c);poly(g,[iso(X-.2,Y-.3,GZ),iso(X-.2,y+.3,GZ),iso(X,y,GZ+h),iso(X,Y,GZ+h)],mix(c,-.26));poly(g,[iso(x,y,GZ+h),iso(X,y,GZ+h),iso(X,Y,GZ+h),iso(x,Y,GZ+h)],nt("#c9a27a",.2))};
const TREES={
 fir(g,a,b){const c=nt("#2f6b4c",.22);g.fillStyle="#0004";g.beginPath();g.ellipse(a+3,b+1,16,7,0,0,7);g.fill();g.fillStyle=nt("#5a3a24");g.fillRect(a-2.5,b-9,5,10);[[17,-7,22],[14,-21,20],[10,-34,19]].forEach(([w,y,h],i)=>{poly(g,[[a-w,b+y],[a+w,b+y],[a,b+y-h]],mix(c,i*.1-.14));poly(g,[[a-w,b+y],[a-w*.2,b+y],[a,b+y-h]],mix(c,i*.1+.02))})},
 birch(g,a,b,c){g.fillStyle="#0003";g.beginPath();g.ellipse(a+3,b+1,13,6,0,0,7);g.fill();[[-5,-34],[5,-40]].forEach(([i,h])=>{g.fillStyle=nt("#e9e6de",.15);g.fillRect(a+i-1.8,b+h,3.6,-h);g.fillStyle=nt("#3a3a40");[6,14,22].forEach(k=>g.fillRect(a+i-1.8,b-k-(i>0?3:0),2.2,1.4))});[[-7,-32,10,-.2],[6,-36,11,-.1],[-2,-42,10,.08],[7,-47,7,.2],[-6,-45,4,.34]].forEach(([i,j,r,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.arc(a+i,b+j,r,0,7);g.fill()})},
 scrub(g,a,b){const c=nt("#7d8f4a",.22),t=nt("#5a4028");g.fillStyle="#0003";g.beginPath();g.ellipse(a+3,b+1,19,8,0,0,7);g.fill();limb(g,a,b,a-6,b-15,3,t);limb(g,a,b,a+7,b-17,3,t);[[-10,-18,10,-.25],[9,-20,11,-.2],[-1,-25,11,-.02],[-8,-25,6,.16],[8,-28,6,.2]].forEach(([i,j,r,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.ellipse(a+i,b+j,r*1.25,r*.8,0,0,7);g.fill()})},
 cactus(g,a,b){const c=nt("#4f8a55",.18),d=mix(c,-.25),l=mix(c,.2);g.fillStyle="#0003";g.beginPath();g.ellipse(a+3,b+1,12,5,0,0,7);g.fill();const arm=(x,y,h)=>{limb(g,a,b+y,a+x,b+y,6,d);limb(g,a+x,b+y,a+x,b+y-h,6,c);limb(g,a+x-1.5,b+y-1,a+x-1.5,b+y-h,1.4,l)};arm(-12,-19,12);arm(11,-14,16);limb(g,a,b-2,a,b-42,9,c);limb(g,a+2.6,b-2,a+2.6,b-41,3,d);limb(g,a-2,b-3,a-2,b-42,1.8,l)},
 oak(g,a,b,c){g.fillStyle="#0004";g.beginPath();g.ellipse(a+3,b+1,17,8,0,0,7);g.fill();g.fillStyle=nt("#6b4226");g.fillRect(a-3,b-14,6,15);[[0,-24,17,-.32],[-1,-27,15.5,0],[-3,-33,10,.18],[-6,-36,4.5,.38]].forEach(([i,j,r,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.arc(a+i,b+j,r,0,7);g.fill()})},
 moss(g,a,b){const c=nt("#3f7a45",.22);g.fillStyle="#0004";g.beginPath();g.ellipse(a+3,b+1,27,11,0,0,7);g.fill();const t=nt("#5a3a24");limb(g,a,b,a-1,b-20,8,t);limb(g,a-1,b-16,a-17,b-29,4,t);limb(g,a,b-16,a+17,b-30,4,t);
  [[-16,-31,13,-.3],[16,-32,13,-.3],[0,-35,18,-.18],[-13,-37,11,.05],[12,-39,11,.05],[-2,-44,12,.18],[-7,-47,5,.34]].forEach(([i,j,r,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.arc(a+i,b+j,r,0,7);g.fill()});
  g.fillStyle=nt("#a9b99a",.15);[[-24,-24,12],[-17,-20,15],[-9,-21,11],[8,-20,14],[17,-22,11],[24,-26,13]].forEach(([i,j,h])=>{g.fillRect(a+i,b+j,2.6,h);g.fillRect(a+i+2.6,b+j,1.8,h*.6)})},
 pine(g,a,b){const c=nt("#2f6b4c",.22);g.fillStyle="#0003";g.beginPath();g.ellipse(a+3,b+1,16,7,0,0,7);g.fill();g.fillStyle=nt("#5a3a24");g.fillRect(a-2.5,b-9,5,10);
  [[17,-7,20],[14,-20,18],[10,-32,17]].forEach(([w,y,h],i)=>{poly(g,[[a-w,b+y],[a+w,b+y],[a,b+y-h]],mix(c,i*.08-.12));poly(g,[[a-w,b+y],[a-w*.35,b+y-h*.62],[a-w*.15,b+y-h*.35],[a-w*.5,b+y-1]],"#eaf2fa");poly(g,[[a-3.4,b+y-h*.72],[a+3.4,b+y-h*.72],[a,b+y-h]],"#f6fafe")})},
 palm(g,a,b,c,x,y){const lean=((x*7+y*3)%2>1?1:-1)*7,t=nt("#9a7048",.2);g.fillStyle="#0003";g.beginPath();g.ellipse(a+3,b+1,13,6,0,0,7);g.fill();let px=a,py=b;for(let i=1;i<=6;i++){const nx=a+lean*(i/6)**2,ny=b-i*9;limb(g,px,py,nx,ny,5-i*.35,i%2?t:mix(t,-.16));px=nx;py=ny}
  [[-25,2],[-21,-11],[-9,-18],[9,-18],[21,-11],[25,2],[-14,11],[14,11]].forEach(([i,j],n)=>{g.fillStyle=nt(n%2?"#3f9a5c":"#2f8050",.2);g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+i*.55,py+j-9,px+i,py+j+5);g.quadraticCurveTo(px+i*.5,py+j-1,px,py+3);g.fill()});g.fillStyle=nt("#7a4e2d");g.beginPath();g.arc(px-2,py+3,2.6,0,7);g.arc(px+3,py+3,2.6,0,7);g.fill()}};
const walker=(g,x,y,c,hat)=>{const[a,b]=iso(x,y,GZ);g.fillStyle="#0004";g.fillRect(a-5,b-1.5,11,3);g.fillStyle="#26314a";g.fillRect(a-3,b-6,6,6);g.fillStyle=c;g.fillRect(a-4,b-15,8,9);g.fillStyle=["#f3c9a5","#7a4a2c","#a86f45"][(x*3+y*5+90|0)%3];g.fillRect(a-3.4,b-22,6.8,7);g.fillStyle=hat||"#3a2a24";g.fillRect(a-3.8,b-24,7.6,3.4);if(hat)g.fillRect(a-1.4,b-29,2.8,5)};
const beast=(g,x,y,c,h)=>{[[.05,.1],[.35,.1],[.05,1.2],[.35,1.2]].forEach(([i,j])=>ob(g,x+i,y+j,.14,.14,GZ,h,mix(c,-.3)));ob(g,x,y,.55,1.45,GZ+h,12,c)};
const steer=(g,x,y,c)=>{beast(g,x,y,c,8);ob(g,x+.08,y+1.4,.4,.45,GZ+13,9,c);const p=iso(x+.28,y+1.6,GZ+23);limb(g,p[0],p[1],p[0]-13,p[1]-4,2.2,"#f4efe0");limb(g,p[0],p[1],p[0]+13,p[1]-4,2.2,"#f4efe0")};
const horse=(g,x,y,c)=>{beast(g,x,y,c,13);ob(g,x+.12,y+1.3,.3,.35,GZ+22,13,c);ob(g,x+.1,y+1.5,.34,.6,GZ+31,7,c);rod(g,[x+.27,y+1.25,GZ+27],[x+.27,y+1.35,GZ+39],3,mix(c,-.5));rod(g,[x+.27,y,GZ+24],[x+.27,y-.2,GZ+10],3,mix(c,-.5))};
const fruit=(g,x,y,k)=>{const[a,b]=iso(x,y,GZ),c=nt("#3f8a4c",.2);g.fillStyle="#0003";g.beginPath();g.ellipse(a+2,b+1,13,6,0,0,7);g.fill();g.fillStyle=nt("#6b4226");g.fillRect(a-2,b-10,4,11);[[0,-18,13,-.2],[-2,-22,10,.06]].forEach(([i,j,r,m])=>{g.fillStyle=mix(c,m);g.beginPath();g.arc(a+i,b+j,r,0,7);g.fill()});g.fillStyle=nt(k,.05);[[-7,-20],[3,-26],[7,-17],[-2,-13],[-4,-28]].forEach(([i,j])=>g.fillRect(a+i,b+j,3.6,3.6))};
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
  add(-4.4,8.6,()=>{const x=-7,y=5.4,c=nt("#d9a273",.18);ob(g,x,y,2.8,3.4,GZ,34,c);ob(g,x+.4,y+.3,1.6,1.8,GZ+34,20,c);for(let i=0;i<6;i++)ob(g,x+2.8,y+.3+i*.52,.22,.12,GZ+27,3,nt("#5a3a24"));const X=x+2.8;[[.4,1],[2.2,2.8]].forEach(([a,b])=>poly(g,[iso(X,y+b,GZ+21),iso(X,y+a,GZ+21),iso(X,y+a,GZ+10),iso(X,y+b,GZ+10)],"#ffd27a"));poly(g,[iso(X,y+1.95,GZ+22),iso(X,y+1.3,GZ+22),iso(X,y+1.3,GZ),iso(X,y+1.95,GZ)],nt("#24a0a8",.1));for(let i=0;i<4;i++)rod(g,[X+.1,y+1.05+i*.05,GZ+24-i*4],[X+.1,y+1.05+i*.05,GZ+20-i*4],4,"#c8322f")})},
 ranch(g,add){add(-7,3,()=>{const x=-10,y=.4;gable(g,x,y,3,4,34,28,nt("#a03a2e",.2),nt("#8a8f9a",.25));poly(g,[iso(x+3,y+2.7,GZ+26),iso(x+3,y+1.3,GZ+26),iso(x+3,y+1.3,GZ),iso(x+3,y+2.7,GZ)],nt("#f0e6d2",.1))});
  add(-6,8.4,()=>{const x=-6.6,y=8,h=104,c="#aab4c2",T=[x+.5,y+.5,GZ+h];[[0,0],[1,0],[1,1],[0,1]].forEach(([i,j])=>rod(g,[x+i,y+j,GZ],T,2,c));[.25,.5,.75].forEach(k=>rod(g,[x+k*.5,y+1-k*.5,GZ+h*k],[x+1-k*.5,y+1-k*.5,GZ+h*k],1.4,c));const[a,b]=iso(...T);for(let i=0;i<12;i++){g.save();g.translate(a,b);g.rotate(i*Math.PI/6);g.fillStyle=i%2?"#dfe6ee":"#b9c3cf";g.beginPath();g.moveTo(-1,-5);g.lineTo(1,-5);g.lineTo(4.4,-22);g.lineTo(-3.4,-22);g.fill();g.restore()}g.fillStyle="#c8322f";g.beginPath();g.arc(a,b,4,0,7);g.fill();poly(g,[[a+4,b],[a+30,b-6],[a+30,b+9],[a+4,b+2]],"#c8322f")});
  for(let i=0;i<7;i++)add(-3.8,1.5+i*1.5,()=>{const y=1+i*1.5;ob(g,-3.8,y,.12,.12,GZ,15,nt("#8a5a34"));[6,12].forEach(z=>rod(g,[-3.74,y,GZ+z],[-3.74,y+1.5,GZ+z],2,nt("#a07850")))});
  [[-6.4,4.6,"#a86a40"],[-5.6,6.2,"#d9cdb4"]].forEach(([x,y,c])=>add(x,y+1,()=>steer(g,x,y,nt(c,.2))))},
 oilfield(g,add){[[-8,2.2,.9],[-6.6,7.4,1.2]].forEach(([x,y,k])=>add(x+1,y+2,()=>{const c=nt("#c8322f",.15),z=GZ+34*k;ob(g,x-.2,y-.2,1,3*k,GZ,4,nt("#8a8f9a"));rod(g,[x,y+1.2*k,GZ],[x+.3,y+1.4*k,z],4,c);rod(g,[x+.6,y+1.7*k,GZ],[x+.3,y+1.4*k,z],4,c);rod(g,[x+.3,y-.2,z-8*k],[x+.3,y+3*k,z+9*k],6,c);const p=iso(x+.3,y+3*k,z+6*k);limb(g,p[0],p[1]-4,p[0]-2,p[1]+10,8,mix(c,-.2));rod(g,[x+.3,y+3*k,z],[x+.3,y+3*k,GZ],1.4,"#c9ced6");disc(g,x+.3,y+.1,GZ+12*k,8*k,mix(c,-.35))}));
  add(-7.6,10,()=>{const x=-9,y=9;[[0,0],[1.6,0],[0,1.6],[1.6,1.6]].forEach(([i,j])=>rod(g,[x+i,y+j,GZ],[x+.8+(i-.8)*.6,y+.8+(j-.8)*.6,GZ+74],2.4,"#aab4c2"));const[a,b]=iso(x+.8,y+.8,GZ+74);g.fillStyle=nt("#dfe6ee",.15);g.fillRect(a-24,b-28,48,28);g.fillStyle=nt("#aab4c2",.15);g.fillRect(a+8,b-28,16,28);g.fillStyle=nt("#dfe6ee",.15);g.beginPath();g.ellipse(a,b,24,8,0,0,7);g.fill();poly(g,[[a-26,b-28],[a+26,b-28],[a,b-46]],nt("#c8322f",.15));txt(g,"WATER",a-2,b-9,D(14),"#33415f","center")});
  [[-9.6,5],[-10.6,.6]].forEach(([x,y])=>add(x,y,()=>{const[a,b]=iso(x,y,GZ);poly(g,[[a-11,b],[a-9,b],[a,b-84],[a-1,b-86]],"#7a808e");poly(g,[[a+11,b],[a+9,b],[a,b-84],[a+1,b-86]],"#7a808e");[14,30,46,62].forEach(z=>limb(g,a-10+z*.11,b-z,a+10-z*.11,b-z,1.4,"#7a808e"));glow(g,a,b-88,24,"255,150,60",.5)}))},
 paddock(g,add){add(-7,3,()=>{const x=-10.4,y=-.4,w=nt("#f0ece2",.12);gable(g,x,y,3,5,30,24,w,nt("#2f5a48",.2));ob(g,x+1.1,y+2,.8,.8,GZ+46,16,w);const p=iso(x+1.5,y+2.4,GZ+62);poly(g,[[p[0]-16,p[1]],[p[0]+16,p[1]],[p[0],p[1]-14]],nt("#2f5a48",.2));for(let i=0;i<4;i++)poly(g,[iso(x+3,y+.95+i*1.15,GZ+20),iso(x+3,y+.3+i*1.15,GZ+20),iso(x+3,y+.3+i*1.15,GZ+4),iso(x+3,y+.95+i*1.15,GZ+4)],i%2?"#ffd27a":nt("#2f5a48",.1))});
  [-3.6,-9.2].forEach(x=>{for(let i=0;i<8;i++)add(x,i*1.4+1,()=>{const y=i*1.4,c=nt("#f4f1e6",.1);ob(g,x,y,.12,.12,GZ,17,c);[5,10,15].forEach(z=>rod(g,[x+.06,y,GZ+z],[x+.06,y+1.4,GZ+z],2,c))})});[[-6.2,4.8,"#7a4428"],[-7.4,7.2,"#3a2a24"],[-5.4,8.4,"#b98a5a"]].forEach(([x,y,c])=>add(x,y+1,()=>horse(g,x,y,nt(c,.18))))},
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
  [[-11,2,"#c8322f"],[-7,2.6,"#335ea8"],[-10.6,6.6,"#2f7d4a"]].forEach(([x,y,c])=>add(x+1.4,y+1.4,()=>{gable(g,x,y,1.4,1.6,22,12,nt(c,.16),"#eef4fa");poly(g,[iso(x+1.4,y+1.2,GZ+16),iso(x+1.4,y+.5,GZ+16),iso(x+1.4,y+.5,GZ+7),iso(x+1.4,y+1.2,GZ+7)],"#ffd27a");disc(g,x+2.1,y+1.2,GZ,6,nt("#1f5f80"),.5);const p=iso(x+1.2,y+.4,GZ+30);limb(g,p[0],p[1],p[0],p[1]-13,3,"#2a2e37")}));[[-6,6,"#e6a21f"],[-8.4,5.4,"#c8322f"],[-5.4,4.2,"#2f7d4a"]].forEach(([x,y,c])=>add(x,y,()=>walker(g,x,y,nt(c,.1))))},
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
  for(let i=0;i<4;i++)for(let j=0;j<7;j++){const x=-9.6+i*1.35,y=1.2+j*1.3;add(x,y,()=>{walker(g,x,y,nt("#7b3f98",.06),"#ffd046");const p=iso(x,y,GZ);if(i===3){g.fillStyle="#f4f6ee";g.fillRect(p[0]-1,p[1]-11,8,6);g.fillStyle="#c8322f";g.fillRect(p[0]-1,p[1]-11,8,1.6)}else if(i<2){g.fillStyle="#f0bd3e";g.beginPath();g.arc(p[0]+3,p[1]-22,4.6,0,7);g.fill();g.fillStyle="#9c6a14";g.beginPath();g.arc(p[0]+3,p[1]-22,2.2,0,7);g.fill()}else limb(g,p[0]+1,p[1]-14,p[0]+10,p[1]-15,2.2,"#f0bd3e")})}[[-11.6,9.8],[-11,.2]].forEach(([x,y])=>add(x,y,()=>{const[a,b]=iso(x,y,GZ);limb(g,a,b,a,b-104,2.6,"#7a808e");for(let i=0;i<6;i++){g.fillStyle="#fff6dc";g.fillRect(a-14+(i%3)*10,b-118+(i/3|0)*9,8,7)}glow(g,a,b-110,60,"255,245,210",.5)}))},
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
function outside(g){const c=document.createElement("canvas"),w=W+2*MX+4,h=H+2*MY+4;c.width=Math.ceil(w/PX);c.height=Math.ceil(h/PX);const q=c.getContext("2d");q.setTransform(1/PX,0,0,1/PX,(MX+2)/PX,(MY+2)/PX);town(q);g.save();g.imageSmoothingEnabled=false;g.drawImage(c,-MX-2,-MY-2,c.width*PX,c.height*PX);g.restore()}
function town(g){const L=land();let s=23;const rn=()=>(s=(s*16807)%2147483647)/2147483647;
 const slab=(a,b,c,d,k,z=GZ)=>poly(g,[iso(a,b,z),iso(c,b,z),iso(c,d,z),iso(a,d,z)],k);
 // lawns and mown stripes
 g.fillStyle=nt(L.ground[0]);g.fillRect(-MX-4,-MY-4,W+2*MX+8,H+2*MY+8);
 for(let i=-40;i<40;i+=2)slab(i,-40,i+1,50,nt(mix(L.ground[0],.05)));
 for(let i=0;i<520;i++){const p=iso(-24+rn()*60,-24+rn()*60,GZ);g.fillStyle=nt(L.ground[1][rn()<.12?0:rn()<.5?1:2]);g.fillRect(p[0],p[1],3.2,1.7)}
 // streets on every side of the bar
 const wk=L.walk||(L.snow?"#c3cdd9":"#a9a39a"),walk=nt(wk),joint=nt(mix(wk,-.18)),road=nt("#4a4f5a",.42),line=nt("#e8d9a0",.2);
 slab(-40,-8.3,50,-1.6,walk);slab(-40,-6.6,50,-3.2,road);
 slab(-40,RD,50,RD+6.6,walk);slab(-40,RD+1.7,50,RD+5,road);slab(RW,-8.3,RW+6.6,50,walk);slab(RW+1.7,-40,RW+5,50,road);slab(-40,RD+1.7,50,RD+5,road);slab(RW+1.6,-6.6,RW+5.1,-3.2,road);
 slab(-1.6,-1.6,RW+1.7,RD+1.7,walk);
 for(let i=-30;i<40;i++){if(i<RW+1.5||i>RW+5)[[RD,RD+1.7],[RD+5,RD+6.6]].forEach(([a,b])=>slab(i,a,i+.06,b,joint));if(i<RD+1.5||i>RD+5)[[RW,RW+1.7],[RW+5,RW+6.6]].forEach(([a,b])=>slab(a,i,b,i+.06,joint))}
 for(let i=-30;i<40;i+=1.6){if((i<RW+1||i>RW+5)&&(i<11.7||i>14.3))slab(i,RD+3.28,i+.8,RD+3.42,line);if((i<RD+1||i>RD+5)&&(i<7.5||i>10.1))slab(RW+3.28,i,RW+3.42,i+.8,line)}
 for(let i=0;i<6;i++){slab(12.6,RD+1.9+i*.52,14.2,RD+2.16+i*.52,nt("#f0ece2",.15));slab(RW+1.9+i*.52,8.4,RW+2.16+i*.52,10,nt("#f0ece2",.15))}
 // campus paths
 const path=nt("#c9a27a");if(L.mark==="campus"||L.mark==="farm"||L.mark==="grove"){slab(-14,3.2,-1.6,4.3,path);slab(-7.2,-12,-6.2,16,path)}slab(2.2,RD+6.6,3.3,40,path);slab(RW+6.6,1.4,40,2.4,path);
 const it=[],add=(x,y,f)=>it.push([x+y,f]);
 const tree=(x,y,k)=>add(x,y,()=>{const[a,b]=iso(x,y,GZ);TREES[L.tree](g,a,b,nt(L.leaf[["#4f9a52","#d98a3a","#c9a23a"].indexOf(k)]||k,.22),x,y)});
 const lamp1=(x,y)=>add(x,y,()=>{const[a,b]=iso(x,y,GZ);glow(g,a,b,80,"255,205,130",.38,.5);g.fillStyle="#141822";g.fillRect(a-1.6,b-52,3.2,52);g.fillRect(a-4,b-3,8,3.2);g.fillStyle="#defa10";g.fillRect(a+2,b-42,9,15);g.fillStyle="#10140a";g.fillRect(a+4.5,b-37,4,5);g.fillStyle="#fff1cf";g.fillRect(a-5,b-61,10,9);g.fillStyle="#141822";g.fillRect(a-6.5,b-64,13,3.2);glow(g,a,b-56,34,"255,205,130",.6)});
 const bench=(x,y)=>add(x,y,()=>{box(g,x,y,1.1,.35,GZ,7,nt("#a06d42"),nt("#6b4226"),nt("#4f311c"));box(g,x,y,1.1,.1,GZ+7,8,nt("#b27c4d"),nt("#7a4e2d"),nt("#5c3a20"))});
 // a shop: brick front, lit windows, striped awning and a sign
 const shop=(x,w,h,brick,aw,name)=>add(x+w-9,-9,()=>{const y=-13,d=4.2,Y=y+d,b=nt(brick);box(g,x,y,w,d,GZ,h,nt(L.snow?"#dfe8f2":"#5b5f6b"),b,mix(b,-.3));flat(g,{x,y,w,d},GZ+h,nt(L.snow?"#f1f6fb":"#454955"),.22);box(g,x+.6,y+1,1,.9,GZ+h,12,nt("#9aa1b0"),nt("#7a808e"),nt("#5b5f6b"));
  const F=(a,b1,z,t,c)=>poly(g,[iso(x+a,Y,GZ+t),iso(x+b1,Y,GZ+t),iso(x+b1,Y,GZ+z),iso(x+a,Y,GZ+z)],c);
  F(0,w,h-5,h,mix(b,.25));F(.15,w-.15,48,66,nt("#1d2230",.1));onRight(g,0,0,()=>{});{const[a,c]=iso(x+w/2,Y,GZ+51);g.save();g.transform(1,.5,0,1,a,c);fit(g,name,0,0,w*TW-16,20,"#ffe9b0","center");g.restore()}
  F(.25,w*.62,6,34,"#ffd98c");F(w*.3,w*.34,6,34,mix(b,-.3));F(w*.7,w-.35,0,34,nt("#3a2112"));F(w*.75,w-.52,14,30,"#ffc766");
  for(let i=0,n=Math.floor(w/1.15);i<n;i++){const a=.35+i*(w-.4)/n;for(let z=74;z<h-18;z+=28){F(a-.06,a+.66,z-3,z,mix(b,.35));F(a,a+.6,z,z+18,rn()<.6?"#ffd27a":nt("#2a3550",.1));F(a+.27,a+.33,z,z+18,mix(b,-.2))}}
  for(let i=0,n=Math.round(w*2);i<n;i++){const a=i*w/n,e=(i+1)*w/n;poly(g,[iso(x+a,Y,GZ+46),iso(x+e,Y,GZ+46),iso(x+e,Y+.75,GZ+36),iso(x+a,Y+.75,GZ+36)],i%2?"#efe6d2":aw)}
  const[p,q]=iso(x+w*.4,Y+1.2,GZ);glow(g,p,q,60,"255,200,110",.3,.5)});
 [[-9,4,112],[-4.8,3.6,96],[-1,4.2,124],[3.4,3.8,100],[7.4,4.4,118],[12,4,98]].forEach((a,i)=>shop(...a,...L.shops[i]));
 [-6,-1.4,3,7.2,11.6,15.2].forEach((x,i)=>i%2?lamp1(x,-7.5):tree(x,-7.6,["#4f9a52","#d98a3a","#c9a23a"][i%3]));
 // campus hall and clock tower, or the conference's own landmark
 if(MARKS[L.mark])MARKS[L.mark](g,add,slab,L);else{
 add(-9,2,()=>{const x=-13,y=-4,w=4.6,d=6.4,h=62,b=nt("#a8543f"),X=x+w,Y=y+d;box(g,x,y,w,d,GZ,h,b,b,mix(b,-.22));const m=x+w/2,z=GZ+h;poly(g,[iso(x,Y,z),iso(X,Y,z),iso(m,Y,z+38)],mix(b,.1));poly(g,[iso(X+.2,y-.1,z-3),iso(X+.2,Y+.2,z-3),iso(m,Y+.2,z+40),iso(m,y-.1,z+40)],nt("#4f6a7d"));
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){const a=y+.4+i*1.02,q=GZ+8+j*26;poly(g,[iso(X,a+.62,q+17),iso(X,a,q+17),iso(X,a,q),iso(X,a+.62,q)],rn()<.6?"#ffd27a":nt("#2a3550",.1))}});
 add(-6.6,7.6,()=>{const x=-9.2,y=5.2,w=1.8,h=112,b=nt("#a8543f"),X=x+w,Y=y+w;box(g,x-.25,y-.25,w+.5,w+.5,GZ,16,nt("#d6c7a8"),nt("#c2b290"),nt("#988a6d"));box(g,x,y,w,w,GZ+16,h,b,mix(b,.05),mix(b,-.25));box(g,x-.12,y-.12,w+.24,w+.24,GZ+16+h,6,nt("#d6c7a8"),nt("#d6c7a8"),nt("#a89878"));
  const z=GZ+22+h,t=iso(x+w/2,y+w/2,z+44);poly(g,[iso(x-.12,Y+.12,z),iso(X+.12,Y+.12,z),t],nt("#5f8294"));poly(g,[iso(X+.12,Y+.12,z),iso(X+.12,y-.12,z),t],nt("#3f5b6b"));
  [[1,x+w/2,Y,.5],[0,X,y+w/2,-.5]].forEach(([k,i,j,sk])=>{const p=iso(i,j,GZ+h-6);g.save();g.transform(1,sk,0,1,p[0],p[1]);g.fillStyle="#3a2112";g.beginPath();g.arc(0,0,15,0,7);g.fill();g.fillStyle="#fff1cf";g.beginPath();g.arc(0,0,12.5,0,7);g.fill();limb(g,0,0,0,-9,2.4,"#241c2c");limb(g,0,0,6,3,2.4,"#241c2c");g.restore();for(let v=0;v<2;v++){const a=k?iso(i,j,GZ+30+v*28):iso(i,j,GZ+30+v*28);g.fillStyle="#ffd27a";g.fillRect(a[0]-3,a[1]-14,6,14)}});const c=iso(X,Y,GZ+h-6);glow(g,c[0],c[1],60,"255,225,150",.3)})}
 // trees, lamps and benches
 [[-3.2,-.6,"#4f9a52"],[-3,2.2,"#d98a3a"],[-3.1,6,"#4f9a52"],[-3.4,9.4,"#c9a23a"],[-5,-1.6,"#c9a23a"],[-5.2,5.6,"#4f9a52"],[-5.4,9.3,"#d98a3a"],[-10.5,9.5,"#4f9a52"],[-13,7,"#d98a3a"],[-8.2,10,"#c9a23a"],[-12,12,"#4f9a52"]].filter(a=>L.mark==="campus"||a[0]>-3.3&&a[1]<8).forEach(a=>tree(...a));lamp1(-4.4,2.7);lamp1(-4.6,7.6);
 const py=RD+7.5,px=RW+7.5;[[-6,"#4f9a52"],[-2.6,"#d98a3a"],[.8,"#4f9a52"],[4.8,"#c9a23a"],[8.2,"#4f9a52"],[11.8,"#d98a3a"]].forEach(([x,c])=>{tree(x,py,c);tree(x+1.6,py+2.6,"#4f9a52")});[[-5.5,"#c9a23a"],[-1.5,"#4f9a52"],[3.6,"#d98a3a"],[7.4,"#4f9a52"],[11,"#c9a23a"]].forEach(([y,c])=>{tree(px,y,c);tree(px+2.6,y+1.6,"#4f9a52")});
 [-3.8,2.8,9.8].forEach(x=>lamp1(x,RD+5.6));[-3,2,9.2].forEach(y=>lamp1(RW+5.6,y));bench(5.8,RD+5.9);bench(-1.6,RD+5.9);
 if(YARDS[L.yard])[[-4.2,RD+8.2],[2.6,RD+8.2],[6.4,RD+8.6],[RW+8.4,1],[RW+8.2,5.4],[RW+8.4,9.2]].forEach(([x,y],i)=>add(x+.5,y+.5,()=>YARDS[L.yard](g,x,y,i)));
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
// Sofas: a high-backed settle, a tufted booth, or rattan; the rest get the couch.
const SOFAS={
 settle(g,b){const c="#6b4427";ob(g,b.x,b.y,b.w,.2,0,50,c);for(let i=0;i<7;i++){const x=b.x+.12+i*.42;poly(g,[iso(x,b.y+.2,46),iso(x+.34,b.y+.2,46),iso(x+.34,b.y+.2,18),iso(x,b.y+.2,18)],"#5a3820")}ob(g,b.x,b.y+.2,b.w,b.d-.2,0,12,c);quad(g,b.x+.15,b.y+.24,b.w-.3,b.d-.3,12.6,ROOM.sofa||"#3d7a55");[0,b.w-.16].forEach(i=>ob(g,b.x+i,b.y,.16,b.d,0,26,mix(c,.08)))},
 booth(g,b){const c=mix(ROOM.sofa||"#8c332a",-.08);ob(g,b.x,b.y,b.w,.28,0,42,c);for(let i=0;i<9;i++){const x=b.x+.08+i*.335;poly(g,[iso(x,b.y+.28,40),iso(x+.29,b.y+.28,40),iso(x+.29,b.y+.28,15),iso(x,b.y+.28,15)],mix(c,.12));disc(g,x+.145,b.y+.28,28,1.4,"#f0d8a0")}ob(g,b.x,b.y,b.w,.3,42,2.4,"#c9a25a");ob(g,b.x,b.y+.28,b.w,b.d-.28,0,13,c);quad(g,b.x+.06,b.y+.32,b.w-.12,b.d-.38,13.6,mix(c,.2))},
 rattan(g,b){const c="#b8925a";ob(g,b.x,b.y,b.w,.12,4,34,c);for(let i=0;i<16;i++)rod(g,[b.x+.1+i*.19,b.y+.13,6],[b.x+.1+i*.19,b.y+.13,36],1.2,"#8a6a38");ob(g,b.x,b.y+.12,b.w,b.d-.12,0,9,c);[0,1,2].forEach(i=>{ob(g,b.x+.14+i*.96,b.y+.18,.9,b.d-.24,9,5,"#f0e6d2");ob(g,b.x+.16+i*.96,b.y+.14,.86,.14,14,16,i%2?"#f0e6d2":ROOM.sofa||"#3d7a55");[[.2,.4],[.6,.5],[.4,.3]].forEach(([u,v])=>disc(g,b.x+.14+i*.96+u,b.y+.1+v,14.6,3,ROOM.glow,.6))});[0,b.w-.12].forEach(i=>ob(g,b.x+i,b.y,.12,b.d,0,22,c))}};
function couch(g,b){const f=SOFAS[inside().sofa];if(f)return f(g,b);const q=ROOM.sofa,[A,Bk,C,T,P]=q?[mix(q,-.2),mix(q,-.45),mix(q,-.58),mix(q,-.06),mix(q,-.12)]:["#3d7a55","#28543a","#1f422e","#4c9067","#478c62"];box(g,b.x,b.y,b.w,.28,0,30,T,Bk,C);box(g,b.x,b.y+.28,b.w,b.d-.28,0,13,A,Bk,C);for(let i=0;i<3;i++)flat(g,{x:b.x+.3+i*.84,y:b.y+.3,w:.82,d:b.d-.3},13.6,P,.05);box(g,b.x,b.y,.28,b.d,0,20,T,Bk,C);box(g,b.x+b.w-.28,b.y,.28,b.d,0,20,T,Bk,C);
 [[b.x+.5,"#c8322f"],[b.x+b.w-.75,"#e6a21f"]].forEach(([x,c])=>box(g,x,b.y+.3,.4,.16,13,9,mix(c,.2),c,mix(c,-.3)))}
function coffee(g,b){box(g,b.x+.15,b.y+.12,b.w-.3,b.d-.24,0,10,"#2a190f","#2a190f","#1c110a");box(g,b.x,b.y,b.w,b.d,10,4,"#8a5a34","#5c3a20","#472b17");flat(g,b,14.3,"#9c6a43",.06);mug(g,b.x+.35,b.y+.4,14);
 const[x,y]=iso(b.x+1,b.y+.35,14);poly(g,[[x-9,y-9],[x+9,y-9],[x+6,y+3],[x-6,y+3]],"#e7edf4");for(let i=0;i<3;i++)poly(g,[[x-7+i*5,y-9],[x-4+i*5,y-9],[x-3+i*4,y+3],[x-5+i*4,y+3]],"#c8322f");g.fillStyle="#ffe9a8";[-7,-3,1,5].forEach((a,i)=>{g.beginPath();g.arc(x+a+1,y-10-(i%2)*2,3.2,0,7);g.fill()})}
function foos(g,b){[[.08,.08],[b.w-.2,.08],[.08,b.d-.2],[b.w-.2,b.d-.2]].forEach(([i,j])=>box(g,b.x+i,b.y+j,.12,.12,0,18,"#15100d","#15100d","#0c0907"));box(g,b.x,b.y,b.w,b.d,16,13,"#6b4226","#7a4e2d","#5a381f");flat(g,b,29.2,"#2f7d4a",.12);const m=(a,z)=>iso(b.x+a,b.y+b.d/2,z);g.strokeStyle="#ffffff99";g.lineWidth=1;const[a,c]=m(b.w/2,29.4);g.beginPath();g.ellipse(a,c,8,4,0,0,7);g.stroke()}
function foosLive(g,b,now){for(let i=0;i<5;i++){const x=b.x+.3+i*.3,o=calm?0:Math.sin(now/210+i*1.9)*.13,p=iso(x,b.y-.18+o,33),q=iso(x,b.y+b.d+.18+o,33);limb(g,p[0],p[1],q[0],q[1],1.6,"#c9ced6");for(let j=0;j<3;j++){const r=iso(x,b.y+.25+j*.22+o,33);g.fillStyle=i%2?"#4c8dff":"#ff5a4d";g.fillRect(r[0]-1.8,r[1]-3,3.6,7)}}
 const t=calm?0:now/500,r=iso(b.x+.9+Math.sin(t*1.7)*.6,b.y+.45+Math.sin(t*2.9)*.25,31);g.fillStyle="#fff";g.fillRect(r[0]-1.5,r[1]-1.5,3,3)}
/* pieces the memorabilia is made of */
// Leagues that do not play football keep no footballs.
const HOOPS_ONLY=new Set(['BIG EAST','WCC','AMERICA EAST','A-10','MAAC']);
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
 axe:[(g,b)=>{ob(g,b.x,b.y,b.w,b.d,0,8,"#4a2e1c");[.2,1.5].forEach(i=>{ob(g,b.x+i,b.y+.35,.12,.2,8,24,"#6b4226")});rod(g,[b.x+.05,b.y+.45,33],[b.x+1.75,b.y+.45,33],4.6,"#b98a5a");const[a,c]=iso(b.x+.3,b.y+.45,33);g.fillStyle="#c9ced6";g.beginPath();g.moveTo(a-5,c-6);g.lineTo(a+7,c-1);g.lineTo(a+12,c+15);g.quadraticCurveTo(a-1,c+18,a-14,c+9);g.closePath();g.fill();g.strokeStyle="#f4f6ee";g.lineWidth=1.6;g.beginPath();g.moveTo(a+12,c+15);g.quadraticCurveTo(a-1,c+18,a-14,c+9);g.stroke();
   const[u,v]=iso(b.x+1.1,b.y+.62,8);g.fillStyle="#7d4a30";g.beginPath();g.ellipse(u,v-9,9,10,0,0,7);g.fill();g.fillStyle="#d8c8a8";g.fillRect(u-9,v-12,18,6);g.fillStyle="#5c341c";g.fillRect(u-3,v-23,6,6);g.strokeStyle="#7d4a30";g.lineWidth=2;g.beginPath();g.arc(u+6,v-17,4,-1.5,1.6);g.stroke()},()=>{}],
 cannon:[(g,b)=>{const c=mix(ROOM.key==="#010101"?"#3a4a8a":ROOM.key,.12);wheel(g,b.x+.95,b.y+.12,15,c);rod(g,[b.x+.6,b.y+.45,16],[b.x+1.85,b.y+.45,4],5,mix(c,-.2));const[a,q]=iso(b.x-.1,b.y+.45,34),[u,v]=iso(b.x+1.25,b.y+.45,22);limb(g,a,q,u,v,13,"#2a2e37");limb(g,a+1,q-3,u,v-3,4,"#555c68");g.fillStyle="#2a2e37";g.beginPath();g.ellipse(a-3,q-1,5,8,-.5,0,7);g.fill();g.fillStyle="#0c0d10";g.beginPath();g.ellipse(a-4,q-1.5,3,5,-.5,0,7);g.fill();wheel(g,b.x+.95,b.y+.82,15,c)},()=>{}],
 sousa:[(g,b)=>{ob(g,b.x+.3,b.y+.1,1.2,.7,0,9,"#4a2e1c");const[a,c]=iso(b.x+.9,b.y+.45,9),G="#d9a92e",Dk="#9c7414";g.lineCap="round";[[7.5,Dk],[5,G],[1.4,"#fff0b0"]].forEach(([w,k])=>{g.strokeStyle=k;g.lineWidth=w;g.beginPath();g.ellipse(a,c-18,17,15,0,.5,Math.PI*2.05);g.quadraticCurveTo(a+20,c-34,a+9,c-42);g.stroke()});g.fillStyle=Dk;g.beginPath();g.ellipse(a+3,c-47,17,13,-.35,0,7);g.fill();g.fillStyle=G;g.beginPath();g.ellipse(a+2,c-48,15.5,11.5,-.35,0,7);g.fill();g.fillStyle="#7a5a10";g.beginPath();g.ellipse(a+3,c-47,6,4.5,-.35,0,7);g.fill();[-3,2,7].forEach(i=>{g.fillStyle="#f4f6ee";g.fillRect(a+i-2,c-20,3,8)})},()=>{}],
 bell:[(g,b)=>{const c="#6b4226";[.1,1.5].forEach(i=>{ob(g,b.x+i,b.y+.1,.16,.7,0,6,c);ob(g,b.x+i,b.y+.36,.16,.18,6,42,c)});ob(g,b.x,b.y+.36,b.w-.04,.18,46,6,mix(c,.08));const[a,q]=iso(b.x+.88,b.y+.45,46),B="#c9942a";g.fillStyle=mix(B,-.25);g.beginPath();g.ellipse(a,q+31,16,6,0,0,7);g.fill();g.fillStyle=B;g.beginPath();g.moveTo(a-6,q+4);g.quadraticCurveTo(a-9,q+22,a-16,q+30);g.lineTo(a+16,q+30);g.quadraticCurveTo(a+9,q+22,a+6,q+4);g.closePath();g.fill();g.fillStyle=mix(B,.4);g.fillRect(a-6,q+7,3,15);g.fillStyle=ROOM.mat[1];g.fillRect(a-12,q+23,24,3.4);disc(g,b.x+.88,b.y+.45,10,3.4,"#3a2a12")},()=>{}],
 nets:[(g,b)=>{const[a,c]=display(g,b,.45),[u,v]=iso(b.x+1.35,b.y+.45,24);ball(g,a,c-7);g.fillStyle="#d98e2e";g.beginPath();g.ellipse(u,v-22,12,5,0,0,7);g.fill();g.fillStyle="#2a1d16";g.beginPath();g.ellipse(u,v-22,9.5,3.6,0,0,7);g.fill();g.strokeStyle="#f4f6ee";g.lineWidth=1.2;for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(u+i*3.4,v-19);g.lineTo(u+i*1.6+2.4,v-9);g.lineTo(u+i*2-1,v-1);g.stroke();g.beginPath();g.moveTo(u+i*3.4,v-19);g.lineTo(u+i*1.6-2.4,v-9);g.lineTo(u+i*2+1,v-1);g.stroke()}caseFront(g,b)},()=>{}],
 hardwood:[(g,b)=>{const P=(i,z)=>iso(b.x+i,b.y+.35+(z/60)*-.2,z);[.25,1.5].forEach(i=>rod(g,[b.x+i,b.y+.05,0],[b.x+i,b.y+.28,50],3,"#4a2e1c"));poly(g,[P(-.06,59),P(1.86,59),P(1.86,7),P(-.06,7)],"#3a2417");for(let i=0;i<6;i++)poly(g,[P(i*.3,56),P(i*.3+.29,56),P(i*.3+.29,10),P(i*.3,10)],i%2?"#d9a565":"#cf9854");const m=P(.9,33);g.save();g.transform(1,.5,0,1,m[0],m[1]);g.strokeStyle="#ffffffd0";g.lineWidth=2;g.beginPath();g.arc(0,0,15,0,7);g.stroke();g.fillStyle=mix(ROOM.key,-.05);g.beginPath();g.arc(0,0,10,0,7);g.fill();g.restore();[[.2,17],[1.25,18],[1.2,48]].forEach(([i,z])=>{const[p,q]=P(i,z);g.strokeStyle="#23262d";g.lineWidth=1.1;g.beginPath();g.moveTo(p,q);g.quadraticCurveTo(p+3,q-5,p+5,q+1);g.quadraticCurveTo(p+8,q-3,p+12,q+5);g.stroke()});const[u,v]=iso(b.x+1.55,b.y+.8,0);ball(g,u,v-7)},()=>{}],
 lockers:[(g,b)=>{shirts().slice(0,3).forEach(([c,k],i)=>{const x=b.x+i*.6;ob(g,x,b.y+.1,.58,.7,0,58,"#5a6472");const Y=b.y+.8,P=(o,z)=>iso(x+o,Y,z);poly(g,[P(.06,54),P(.52,54),P(.52,4),P(.06,4)],"#1d222b");poly(g,[P(.12,46),P(.22,50),P(.36,50),P(.46,46),P(.44,38),P(.4,40),P(.4,20),P(.18,20),P(.18,40),P(.14,38)],c);const[p,q]=P(.29,30);g.fillStyle=k;g.fillRect(p-3.5,q-4,3,9);g.fillRect(p+1.5,q-1.5,3,9);const[u,v]=P(.29,8);g.fillStyle="#f4f6ee";g.fillRect(u-6,v-1,5,4);g.fillRect(u+1,v+2,5,4)})},()=>{}],
 scorer:[(g,b)=>{[.1,1.55].forEach(i=>rod(g,[b.x+i,b.y+.45,0],[b.x+i,b.y+.45,26],4,"#4a2e1c"));ob(g,b.x-.02,b.y+.34,b.w+.02,.2,20,42,"#1f4a36");const Y=b.y+.54,P=(i,z)=>iso(b.x+i,Y,z),face=(i,z,s,n,c)=>{const[a,q]=P(i,z);g.save();g.transform(1,.5,0,1,a,q);txt(g,s,0,0,D(n),c,"center");g.restore()};face(.5,51,"HOME",9,"#f4f6ee");face(1.32,51,"AWAY",9,"#f4f6ee");[[.2,7],[.52,1],[1.02,6],[1.34,8]].forEach(([i,n])=>{poly(g,[P(i,47),P(i+.28,47),P(i+.28,27),P(i,27)],"#f1ead6");face(i+.14,31,String(n),16,"#1d2027")});poly(g,[P(.02,62),P(1.78,62),P(1.78,60),P(.02,60)],"#d9b25a")},()=>{}],
 piano:[(g,b)=>{ob(g,b.x,b.y,b.w,.42,0,42,"#2a1a16");ob(g,b.x,b.y+.42,b.w,.3,20,5,"#3a241c");[0,b.w-.1].forEach(i=>ob(g,b.x+i,b.y+.55,.1,.12,0,20,"#2a1a16"));poly(g,[iso(b.x+.08,b.y+.46,25.4),iso(b.x+b.w-.08,b.y+.46,25.4),iso(b.x+b.w-.08,b.y+.7,25.4),iso(b.x+.08,b.y+.7,25.4)],"#f6f3ea");for(let i=0;i<14;i++)if(i%7!==2&&i%7!==6)poly(g,[iso(b.x+.18+i*.115,b.y+.46,25.8),iso(b.x+.24+i*.115,b.y+.46,25.8),iso(b.x+.24+i*.115,b.y+.6,25.8),iso(b.x+.18+i*.115,b.y+.6,25.8)],"#15100d");const Y=b.y+.42;poly(g,[iso(b.x+.55,Y,40),iso(b.x+1.25,Y,40),iso(b.x+1.25,Y,29),iso(b.x+.55,Y,29)],"#efe6d2");ob(g,b.x+.6,b.y+.86,.7,.3,0,12,"#8c2a3a");mug(g,b.x+1.5,b.y+.2,42)},
  (g,b,now)=>{const[a,c]=iso(b.x+.25,b.y+.2,50);glow(g,a,c,34,"255,190,110",.5);if(calm)return;[0,1,2].forEach(i=>{const k=((now/2600)+i/3)%1;g.globalAlpha=1-k;txt(g,i%2?"\u266a":"\u266b",a+26+Math.sin(k*6+i)*8,c-k*30,S(13),"#ffe9a8","center")});g.globalAlpha=1}],
 saddle:[(g,b)=>{[[.2,.1],[1.5,.1],[.2,.75],[1.5,.75]].forEach(([i,j])=>rod(g,[b.x+i,b.y+j,0],[b.x+(i<1?.4:1.3),b.y+.42,28],4,"#8a5a34"));ob(g,b.x+.1,b.y+.32,b.w-.3,.22,26,5,"#a07850");const[a,c]=iso(b.x+.8,b.y+.42,31);g.fillStyle="#5c2f18";g.beginPath();g.moveTo(a-24,c-10);g.quadraticCurveTo(a-8,c+2,a+16,c+2);g.quadraticCurveTo(a+28,c-4,a+25,c+8);g.quadraticCurveTo(a+20,c+16,a+12,c+13);g.lineTo(a+8,c+28);g.lineTo(a-9,c+22);g.lineTo(a-12,c+3);g.quadraticCurveTo(a-26,c+2,a-24,c-10);g.fill();g.fillStyle="#8a4a26";g.beginPath();g.ellipse(a,c+2,17,6.4,.42,0,7);g.fill();limb(g,a+20,c+2,a+22,c-9,5,"#8a4a26");g.strokeStyle="#c9ced6";g.lineWidth=2.4;g.strokeRect(a-5,c+27,10,7);g.strokeStyle="#d8b35a";g.lineWidth=2.6;[9,6].forEach(r=>{const p=iso(b.x+1.45,b.y+.7,22);g.beginPath();g.ellipse(p[0],p[1],r,r*1.3,0,0,7);g.stroke()})},still_],
 bowl:[(g,b)=>{ob(g,b.x,b.y,b.w,b.d,0,9,"#7a4e2d");flat(g,b,9.4,"#d8a868",.06);[.2,.4,.6].forEach(j=>rod(g,[b.x+.1,b.y+j+.05,9.6],[b.x+b.w-.1,b.y+j+.05,9.6],.8,"#a87844"));ob(g,b.x-.02,b.y,.1,b.d,9,24,"#2c4a78");[[.35,.45],[.5,.3],[.5,.6],[.65,.15],[.65,.45],[.65,.75]].reverse().sort((p,q)=>p[0]+p[1]-q[0]-q[1]).forEach(([i,j])=>{const[a,c]=iso(b.x+.75-i,b.y+j,9.5);g.fillStyle="#f6f3ea";g.beginPath();g.ellipse(a,c-5,3.4,5.4,0,0,7);g.fill();g.fillRect(a-1.5,c-15,3,7);g.beginPath();g.arc(a,c-15.5,2.4,0,7);g.fill();g.fillStyle="#c8322f";g.fillRect(a-1.6,c-12.4,3.2,1.8)});[["#335ea8",1.2,.25],["#c8322f",1.5,.5],["#1d2027",1.25,.68]].forEach(([c,i,j])=>{disc(g,b.x+i,b.y+j,16,6.6,c);const p=iso(b.x+i,b.y+j,18);g.fillStyle="#ffffff99";g.fillRect(p[0]-3,p[1]-2,2,2)})},still_],
 guitars:[(g,b)=>{ob(g,b.x,b.y+.1,b.w,.7,0,6,"#6b4226");ob(g,b.x+1.15,b.y+.15,.55,.5,6,26,"#23262d");const Y=b.y+.65;poly(g,[iso(b.x+1.2,Y,27),iso(b.x+1.65,Y,27),iso(b.x+1.65,Y,10),iso(b.x+1.2,Y,10)],"#8a7a5c");[["#c97a2f",.22],["#8c2a28",.55],["#e0b96a",.88]].forEach(([c,i])=>guitar(g,b.x+i,b.y+.55,7,c));const p=iso(b.x+1.8,b.y+.8,0);limb(g,p[0],p[1],p[0],p[1]-50,1.8,"#7a808e");limb(g,p[0],p[1]-50,p[0]-8,p[1]-54,1.8,"#7a808e");g.fillStyle="#c9ced6";g.fillRect(p[0]-12,p[1]-57,6,6)},(g,b)=>{const p=iso(b.x+1.42,b.y+.68,29);g.fillStyle="#ff5a4d";g.fillRect(p[0]-1,p[1]-1,2.6,2.6);glow(g,p[0],p[1],9,"255,90,80",.7)}],
 drums:[(g,b)=>{const c=mix(ROOM.key,.06);drum(g,b.x+.5,b.y+.35,0,19,30,c);drum(g,b.x+1.45,b.y+.35,8,12,14,"#c8322f");[[1.3,.2],[1.6,.2],[1.45,.6]].forEach(([i,j])=>rod(g,[b.x+i,b.y+j,0],[b.x+1.45,b.y+.35,9],1.8,"#c9ced6"));const p=iso(b.x+1,b.y+.05,0);limb(g,p[0],p[1],p[0],p[1]-52,1.8,"#7a808e");[["#e6b83a",-52],["#c9942a",-48]].forEach(([k,j])=>{g.fillStyle=k;g.beginPath();g.ellipse(p[0],p[1]+j,15,4.4,.2,0,7);g.fill()});limb(g,...iso(b.x+1.3,b.y+.35,25),...iso(b.x+1.75,b.y+.55,29),2,"#d8b080");limb(g,...iso(b.x+1.35,b.y+.5,25),...iso(b.x+1.6,b.y+.8,29),2,"#d8b080")},still_],
 oars:[(g,b)=>{[.25,1.45].forEach(i=>{rod(g,[b.x+i,b.y+.1,0],[b.x+i,b.y+.75,24],3,"#5c3a20");rod(g,[b.x+i,b.y+.75,0],[b.x+i,b.y+.1,24],3,"#5c3a20")});const P=(i,j,z)=>iso(b.x+i,b.y+j,z);poly(g,[P(-.35,.42,24),P(.3,.68,18),P(1.6,.68,18),P(2.2,.42,24),P(1.6,.66,26),P(.3,.66,26)],"#8a4a26");poly(g,[P(-.35,.42,25),P(.3,.2,26),P(1.6,.2,26),P(2.2,.42,25),P(1.6,.66,26),P(.3,.66,26)],"#c98a4a");poly(g,[P(.35,.42,26.3),P(.6,.3,26.3),P(1.35,.3,26.3),P(1.6,.42,26.3),P(1.35,.56,26.3),P(.6,.56,26.3)],"#4a2816");[["#c8322f",.1],["#f4f6ee",.32]].forEach(([c,i])=>{rod(g,[b.x+i,b.y+.08,0],[b.x+i,b.y+.08,54],2.2,"#d8b080");const p=P(i,.08,56);g.fillStyle=c;g.fillRect(p[0]-4,p[1]-11,8,15)})},still_],
 skis:[(g,b)=>{ob(g,b.x,b.y+.3,b.w,.18,0,5,"#6b4a30");[0,b.w-.1].forEach(i=>ob(g,b.x+i,b.y+.32,.1,.14,5,34,"#6b4a30"));ob(g,b.x,b.y+.34,b.w,.1,30,4,"#8a6440");["#c8322f","#335ea8","#e6a21f","#2f7d4a"].forEach((c,i)=>[0,.13].forEach(o=>{const p=iso(b.x+.25+i*.38+o,b.y+.52,5);g.fillStyle=c;g.fillRect(p[0]-1.8,p[1]-54,3.6,54);g.beginPath();g.arc(p[0],p[1]-54,1.8,0,7);g.fill();g.fillStyle="#ffffffaa";g.fillRect(p[0]-1.8,p[1]-34,3.6,4)}));[[.4,"#c8322f"],[1.1,"#335ea8"]].forEach(([i,c])=>[0,.22].forEach(o=>{ob(g,b.x+i+o,b.y+.62,.16,.28,0,4,"#23262d");ob(g,b.x+i+o,b.y+.62,.16,.15,4,8,c)}))},still_],
 hockey:[(g,b)=>{[[.1,.1],[b.w-.2,.1],[.1,b.d-.2],[b.w-.2,b.d-.2]].forEach(([i,j])=>ob(g,b.x+i,b.y+j,.12,.12,0,17,"#23262d"));ob(g,b.x,b.y,b.w,b.d,15,11,ROOM.key==="#010101"?"#335ea8":mix(ROOM.key,-.1));flat(g,b,26.4,"#eaf3fb",.08);const F=(x0,x1,c)=>poly(g,[iso(b.x+x0,b.y+.08,26.7),iso(b.x+x1,b.y+.08,26.7),iso(b.x+x1,b.y+b.d-.08,26.7),iso(b.x+x0,b.y+b.d-.08,26.7)],c);F(.88,.93,"#c8322f");F(.6,.65,"#335ea8");F(1.16,1.21,"#335ea8")},
  (g,b,now)=>{const t=calm?1:now/420;[["#c8322f",.35],["#335ea8",1.45]].forEach(([c,x],i)=>{const o=Math.sin(t*1.3+i*2)*.22;disc(g,b.x+x,b.y+.45+o,30,5.4,c,.62);disc(g,b.x+x,b.y+.45+o,34,2.8,mix(c,.3),.7)});disc(g,b.x+.9+Math.sin(t)*.42,b.y+.45+Math.sin(t*1.7)*.24,28,3,"#1d2027",.6);const[a,c]=iso(b.x+.9,b.y+.45,58);g.globalAlpha=.16;poly(g,[iso(b.x,b.y+b.d,52),iso(b.x+b.w,b.y+b.d,52),iso(b.x+b.w,b.y+b.d,26),iso(b.x,b.y+b.d,26)],"#dff0ff");g.globalAlpha=1;glow(g,a,c+28,34,"200,225,255",.25)}],
 rockers:[(g,b)=>{const R=(i,c)=>{[0,.46].forEach(o=>{const p=iso(b.x+i+o,b.y+.1,2),q=iso(b.x+i+o,b.y+.9,2);g.strokeStyle=mix(c,-.3);g.lineWidth=2.6;g.beginPath();g.moveTo(p[0],p[1]-2);g.quadraticCurveTo((p[0]+q[0])/2,(p[1]+q[1])/2+5,q[0],q[1]-2);g.stroke()});ob(g,b.x+i,b.y+.2,.52,.5,12,3,c);[0,.17,.34].forEach(o=>ob(g,b.x+i+o+.03,b.y+.16,.1,.06,15,28,c));ob(g,b.x+i,b.y+.14,.52,.08,42,4,c);[0,.44].forEach(o=>{ob(g,b.x+i+o,b.y+.6,.08,.08,3,22,c);ob(g,b.x+i+o,b.y+.2,.1,.5,24,2.4,c)})};R(0,"#f0ece2");barrel(g,b.x+.92,b.y+.5,0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)poly(g,[iso(b.x+.76+i*.08,b.y+.34+j*.08,23),iso(b.x+.84+i*.08,b.y+.34+j*.08,23),iso(b.x+.84+i*.08,b.y+.42+j*.08,23),iso(b.x+.76+i*.08,b.y+.42+j*.08,23)],(i+j)%2?"#c8322f":"#1d1512");R(1.28,"#f0ece2")},still_],
 cruiser:[(g,b)=>{const Y=b.y+.5,w=[.35,1.45].map(i=>iso(b.x+i,Y,12)),P=(i,z)=>iso(b.x+i,Y,z);w.forEach(([a,c])=>{g.save();g.transform(1,.5,0,1,a,c);g.strokeStyle="#1d2027";g.lineWidth=3.4;g.beginPath();g.arc(0,0,12,0,7);g.stroke();g.strokeStyle="#f4f1e6";g.lineWidth=1.6;g.beginPath();g.arc(0,0,10,0,7);g.stroke();for(let i=0;i<4;i++){const t=i*Math.PI/4;limb(g,-Math.cos(t)*9,-Math.sin(t)*9,Math.cos(t)*9,Math.sin(t)*9,.8,"#c9ced6")}g.restore()});const L1=(p,q,k=3.6,c="#e65c7a")=>limb(g,...P(...p),...P(...q),k,c);L1([.35,12],[.7,28]);L1([.35,12],[.85,11]);L1([.7,28],[.85,11]);L1([.7,28],[1.25,30]);L1([.85,11],[1.25,30]);L1([1.45,12],[1.2,38]);L1([.7,28],[.66,34],3,"#c9ced6");L1([.55,35],[.8,35],6,"#8a5a34");L1([1.2,38],[1.05,42],2.6,"#c9ced6");L1([1.05,42],[.96,41],4,"#8a5a34");ob(g,b.x+1.3,Y-.12,.34,.3,30,10,"#c9a27a");const p=P(1.46,42);[["#ffd046",-4],["#e65c7a",2],["#24cad2",7]].forEach(([c,i])=>{g.fillStyle=c;g.fillRect(p[0]+i-2,p[1]-4,5,5)})},still_],
 rowboat:[(g,b)=>{const P=(i,j,z)=>iso(b.x+i,b.y+j,z);[.3,1.4].forEach(i=>ob(g,b.x+i,b.y+.15,.12,.6,0,7,"#5c3a20"));poly(g,[P(-.1,.72,24),P(1.5,.72,24),P(2,.42,28),P(1.4,.62,7),P(.1,.62,7)],"#2c6abb");poly(g,[P(-.1,.72,25),P(1.5,.72,25),P(2,.42,28),P(1.5,.1,25),P(-.1,.1,25)],"#f4f1e6");poly(g,[P(0,.65,25.4),P(1.45,.65,25.4),P(1.85,.42,27),P(1.45,.17,25.4),P(0,.17,25.4)],"#dff0fa");[[.2,.3],[.5,.5],[.8,.28],[1.05,.52],[1.35,.38],[.35,.42],[.7,.55],[1.2,.25]].forEach(([i,j],n)=>{disc(g,b.x+i,b.y+j,27,5,"#8a93a0",.62);disc(g,b.x+i,b.y+j,28,3,"#f6f3ea",.6);if(n%3===0)disc(g,b.x+i+.14,b.y+j,29,3.4,"#ffe04a",.7)});rod(g,[b.x+.1,b.y+.05,0],[b.x+.1,b.y+.05,52],2.4,"#c9a27a");const p=P(.1,.05,54);g.fillStyle="#c9a27a";g.fillRect(p[0]-4,p[1]-10,8,14)},still_],
 canoe:[(g,b)=>{const P=(i,j,z)=>iso(b.x+i,b.y+j,z);[.35,1.4].forEach(i=>{rod(g,[b.x+i,b.y+.1,0],[b.x+i,b.y+.7,20],3,"#5c3a20");rod(g,[b.x+i,b.y+.7,0],[b.x+i,b.y+.1,20],3,"#5c3a20")});const c="#2f7d4a";poly(g,[P(-.3,.42,34),P(.2,.72,24),P(1.6,.72,24),P(2.1,.42,34),P(1.7,.6,13),P(.1,.6,13)],c);poly(g,[P(-.3,.42,34),P(.2,.72,24),P(1.6,.72,24),P(2.1,.42,34),P(1.6,.14,25),P(.2,.14,25)],"#c9a27a");poly(g,[P(-.05,.42,29),P(.25,.62,24.6),P(1.55,.62,24.6),P(1.85,.42,29),P(1.55,.24,24.6),P(.25,.24,24.6)],"#6b4226");[.5,1.25].forEach(i=>poly(g,[P(i,.2,26),P(i+.14,.2,26),P(i+.14,.66,26),P(i,.66,26)],"#e0c08a"));limb(g,...P(.4,.3,27),...P(1.5,.6,32),2.4,"#e0b13a");const p=P(1.55,.62,33);g.fillStyle="#c8322f";g.beginPath();g.ellipse(p[0],p[1],8,4,.5,0,7);g.fill()},still_],
 arcade:[(g,b)=>{[["#7b3f98","#24cad2"],["#c8322f","#ffd046"]].forEach(([c,k],i)=>{const x=b.x+i*.92,w=.8;ob(g,x,b.y+.05,w,.75,0,24,c);ob(g,x,b.y+.05,w,.38,24,34,c);const Y=b.y+.43;poly(g,[iso(x+.08,Y,46),iso(x+w-.08,Y,46),iso(x+w-.08,Y,28),iso(x+.08,Y,28)],"#0c1118");poly(g,[iso(x+.02,Y,57),iso(x+w-.02,Y,57),iso(x+w-.02,Y,49),iso(x+.02,Y,49)],k);[[.2,.55,"#ff5a4d"],[.42,.6,"#ffe08a"],[.6,.55,"#5fe08a"]].forEach(([u,v,q])=>disc(g,x+u,b.y+v,26,2.4,q,.6));poly(g,[iso(x+.3,b.y+.8,15),iso(x+.5,b.y+.8,15),iso(x+.5,b.y+.8,8),iso(x+.3,b.y+.8,8)],"#e0b13a")})},
  (g,b,now)=>{[["#24cad2",0],["#ffd046",1]].forEach(([c,i])=>{const x=b.x+i*.92,Y=b.y+.43,t=calm?0:Math.floor(now/260);for(let k=0;k<5;k++){const p=iso(x+.16+((k*.23+t*.05*(k%2?1:-1)+9)%.5),Y,31+(k*5)%13);g.fillStyle=k%2?c:"#ff5a9a";g.fillRect(p[0]-1.6,p[1]-1.6,3.6,3.6)}const p=iso(x+.4,Y+.2,40);glow(g,p[0],p[1],28,rgbOf(c).join(","),.3)})}],
 foos:[(g,b)=>foos(g,b),(g,b,n)=>foosLive(g,b,n)],
 boards:[(g,b)=>{box(g,b.x,b.y+.3,b.w,.14,0,8,"#c9a27a","#a8804e","#8a6538");box(g,b.x,b.y+.3,.1,.14,8,30,"#c9a27a","#a8804e","#8a6538");box(g,b.x+b.w-.1,b.y+.3,.1,.14,8,30,"#c9a27a","#a8804e","#8a6538");
   [["#e65c7a","#fff8e8",56],["#fff8e8","#24cad2",64],["#e6a21f","#c8322f",58],["#24cad2","#fff8e8",50]].forEach(([c,k,h],i)=>{const[a,d]=iso(b.x+.3+i*.4,b.y+.5,3);g.fillStyle="#0004";g.beginPath();g.ellipse(a+1.5,d-h/2+1,6.4,h/2,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(a,d-h/2,6.2,h/2,0,0,7);g.fill();g.fillStyle=k;g.fillRect(a-1,d-h+4,2,h-8);g.fillRect(a-5.6,d-h*.45,11.2,3)});box(g,b.x,b.y+.24,b.w,.08,30,4,"#c9a27a","#a8804e","#8a6538")},()=>{}]};
/* the piece against the left wall, under the flags */
const SIDES={
 helmets(g,b){ob(g,b.x,b.y,.12,b.d,0,62,"#4a2e1c");[2,22,42].forEach((z,r)=>{ob(g,b.x,b.y,.5,b.d,z,3,"#6b4630");const l=shirts();[1.6,1,.4].reverse().forEach((j,i)=>{const[c,k]=l[(r*3+i)%l.length],[a,q]=iso(b.x+.3,b.y+j,z+3);helm(g,a,q-7,c,k)})});[0,b.d-.06].forEach(j=>ob(g,b.x,b.y+j,.5,.06,0,62,"#5c3a24"))},
 jerseys(g,b){ob(g,b.x,b.y,.1,b.d,0,8,"#4a2e1c");shirts().slice(0,3).forEach(([c,k],i)=>{const y=b.y+.04+i*.65,X=b.x+.12,P=(o,z)=>iso(X,y+o,z);ob(g,b.x,y,.1,.6,8,54,"#5c3a24");poly(g,[P(.55,59),P(.05,59),P(.05,11),P(.55,11)],"#e9e4d6");poly(g,[P(.5,50),P(.38,54),P(.22,54),P(.1,50),P(.13,41),P(.18,43),P(.18,20),P(.42,20),P(.42,43),P(.47,41)],c);const[a,q]=P(.3,30);g.save();g.transform(1,-.5,0,1,a,q);txt(g,["12","7","34"][i],0,0,D(13),k,"center");g.restore()})},
 gameballs(g,b){ob(g,b.x,b.y,.12,b.d,0,62,"#4a2e1c");[2,22,42].forEach((z,r)=>{ob(g,b.x,b.y,.5,b.d,z,3,"#6b4630");[.35,.98,1.6].forEach((j,i)=>{const[a,q]=iso(b.x+.3,b.y+j,z+3);g.fillStyle="#d9b25a";g.fillRect(a-5,q-2,10,3);(r+i)%2&&!HOOPS_ONLY.has(ROOM.name)?pigskin(g,a,q-8):ball(g,a,q-8)})});[0,b.d-.06].forEach(j=>ob(g,b.x,b.y+j,.5,.06,0,62,"#5c3a24"))},
 books(g,b){ob(g,b.x,b.y,.45,b.d,0,58,"#5c3a20");const X=b.x+.45,C=["#8c2a28","#2f5a48","#1a2f55","#c9942a","#6b3f7a","#b98a5a"];[6,23,40].forEach((z,r)=>{poly(g,[iso(X,b.y+b.d-.08,z+14),iso(X,b.y+.08,z+14),iso(X,b.y+.08,z),iso(X,b.y+b.d-.08,z)],"#1d1209");for(let i=0;i<15;i++){const a=b.y+.12+i*.118,h=9+(i*5+r*3)%5;if((i+r*4)%8===6)continue;poly(g,[iso(X,a+.1,z+h),iso(X,a,z+h),iso(X,a,z),iso(X,a+.1,z)],C[(i*5+r*2)%6])}})},
 barrels(g,b){[[.3,.35,0],[.3,.95,0],[.3,1.55,0],[.3,.65,23],[.3,1.25,23]].forEach(([i,j,z])=>barrel(g,b.x+i,b.y+j,z,"#94592c"))},
 kegs(g,b){[[.35,0],[.95,0],[1.55,0],[.65,23],[1.25,23]].forEach(([j,z])=>barrel(g,b.x+.3,b.y+j,z,"#a4adb9"))},
 boards(g,b){ob(g,b.x,b.y-.05,.44,b.d+.1,0,5,"#a8804e");rod(g,[b.x+.04,b.y,34],[b.x+.04,b.y+b.d,34],3,"#c9a27a");[["#e65c7a","#fff8e8",.25,58],["#ffd046","#335ea8",.68,64],["#24cad2","#fff8e8",1.1,54],["#fff8e8","#c8322f",1.52,60]].forEach(([c,k,j,h])=>{const[a,q]=iso(b.x+.25,b.y+j,4);g.fillStyle="#0005";g.beginPath();g.ellipse(a+2,q-h/2,6.6,h/2,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(a,q-h/2,6.4,h/2,0,0,7);g.fill();g.fillStyle=k;g.fillRect(a-1,q-h+4,2,h-8);g.fillRect(a-5.8,q-h*.38,11.6,3.4)})},
 skis(g,b){ob(g,b.x,b.y-.05,.44,b.d+.1,0,5,"#6b4a30");ob(g,b.x,b.y,.12,b.d,30,4,"#8a6440");["#c8322f","#335ea8","#e6a21f","#2f7d4a","#f4f6ee"].forEach((c,i)=>[0,.12].forEach(o=>{const[a,q]=iso(b.x+.25,b.y+.2+i*.36+o,4);g.fillStyle=c;g.fillRect(a-1.8,q-56,3.6,56);g.fillStyle="#0003";g.fillRect(a-1.8,q-30,3.6,4)}))},
 speakers(g,b){[[0,0,34],[1,0,34],[.5,34,22]].forEach(([j,z,h])=>{ob(g,b.x,b.y+j,.5,.9,z,h,"#23262d");const s=(k,r)=>{const[a,q]=iso(b.x+.5,b.y+j+.45,z+k);g.save();g.transform(1,-.5,0,1,a,q);g.fillStyle="#4a505c";g.beginPath();g.arc(0,0,r,0,7);g.fill();g.fillStyle="#0c0d10";g.beginPath();g.arc(0,0,r*.72,0,7);g.fill();g.fillStyle="#8a93a0";g.beginPath();g.arc(0,0,r*.25,0,7);g.fill();g.restore()};s(h*.38,h>30?11:8);if(h>30)s(h*.8,4.6)})},
 rockers(g,b){[.15,1.15].forEach(j=>{const c="#a8703f";ob(g,b.x,b.y+j,.06,.6,13,30,c);ob(g,b.x,b.y+j,.52,.6,11,3,c);[0,.52].forEach(o=>{ob(g,b.x+.44,b.y+j+o,.08,.08,2,22,c);ob(g,b.x,b.y+j+o,.52,.08,23,2.4,c)});rod(g,[b.x-.05,b.y+j+.62,1],[b.x+.7,b.y+j+.62,1],2.6,mix(c,-.3))})}};
const POTS={
 fir(g,x,y){[[15,-3,20],[12,-16,18],[8,-28,17]].forEach(([w,j,h],i)=>{poly(g,[[x-w,y+j],[x+w,y+j],[x,y+j-h]],["#256a3d","#2f7d4a","#3f9a5c"][i]);["#ffd27a","#ff5a4d","#7fd0ff"].forEach((c,n)=>{g.fillStyle=c;g.fillRect(x-w*.5+n*w*.42,y+j-3-(n%2)*5,2.6,2.6)})})},
 cactus(g,x,y){const c="#4f8a55",d="#35683d";limb(g,x,y,x,y-30,10,c);limb(g,x+3,y-1,x+3,y-30,3,d);limb(g,x,y-12,x-10,y-12,5,d);limb(g,x-10,y-12,x-10,y-21,5,c);limb(g,x,y-16,x+10,y-16,5,d);limb(g,x+10,y-16,x+10,y-27,5,c);g.fillStyle="#e65c7a";g.fillRect(x-3,y-38,6,4)},
 palm(g,x,y){limb(g,x,y,x+1,y-24,4,"#9a7048");[[-20,2],[-16,-9],[-6,-15],[7,-15],[17,-9],[21,2]].forEach(([i,j],n)=>{g.fillStyle=n%2?"#3f9a5c":"#2f7d4a";g.beginPath();g.moveTo(x+1,y-24);g.quadraticCurveTo(x+i*.5,y-32+j,x+i,y-20+j);g.quadraticCurveTo(x+i*.5,y-25+j,x+1,y-21);g.fill()})}};
function plant(g,b){box(g,b.x,b.y,b.w,b.d,0,15,"#3a2112","#a8522c","#7e3b1f");const[x,y]=iso(b.x+b.w/2,b.y+b.d/2,15),k=POTS[land().pot];if(k)return k(g,x,y);[[-15,-17],[-9,-29],[0,-35],[9,-28],[15,-16],[-5,-15],[6,-14]].forEach(([a,c],i)=>{g.fillStyle=["#2f7d4a","#3f9a5c","#256a3d"][i%3];g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+a*.25-5,y+c*.7,x+a,y+c);g.quadraticCurveTo(x+a*.7+5,y+c*.4,x,y);g.fill()})}
function trophies(g,b){const X=b.x+b.w,y0=b.y+.1,y1=b.y+b.d-.1,z=8,h=30,P=(x,y,k)=>iso(x,y,k),B=X-.42;box(g,b.x,b.y,b.w,b.d,0,42,"#6b4630","#3b2414","#4a2e1c");
 // the case is hollow: back, floor and end wall first, then the cups on the floor
 g.save();g.beginPath();[P(X,y1,z+h),P(X,y0,z+h),P(X,y0,z),P(X,y1,z)].forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip();
 const p=P(B,y0,z+h),r=P(B,y0,z),q=g.createLinearGradient(0,p[1],0,r[1]);q.addColorStop(0,"#ffe2a6");q.addColorStop(1,"#c98a44");poly(g,[P(B,y1,z+h+20),P(B,y0-.6,z+h+20),P(B,y0-.6,z),P(B,y1,z)],q);
 poly(g,[P(B,y0,z+h),P(X,y0,z+h),P(X,y0,z),P(B,y0,z)],"#a8703a");poly(g,[P(B,y0,z),P(X,y0,z),P(X,y1,z),P(B,y1,z)],"#6b4226");
 for(let i=0;i<5;i++){const[x,y]=P(X-.2,y0+.24+i*.46,z),c=i%2?"#cfd6de":"#e6a21f";cup(g,x,y,c,i%2?.86:1)}g.restore();
 poly(g,[P(X,y0+.5,z+h),P(X,y0+.24,z+h),P(X,y0+.5,z),P(X,y0+.76,z)],"#ffffff1c");[[z+h,2],[z-2,2]].forEach(([k,n])=>poly(g,[P(X,b.y+b.d,k+n),P(X,b.y,k+n),P(X,b.y,k),P(X,b.y+b.d,k)],"#c9a25a"))}
function cup(g,x,y,c,k){const d=mix(c,-.42),q=g.createLinearGradient(x-5*k,0,x+5*k,0);q.addColorStop(0,mix(c,-.2));q.addColorStop(.3,mix(c,.55));q.addColorStop(1,d);
 g.fillStyle="#0004";g.beginPath();g.ellipse(x+1.4,y+.4,6*k,2.6*k,0,0,7);g.fill();g.fillStyle="#2a1a12";g.fillRect(x-4.4*k,y-4*k,8.8*k,4*k);g.beginPath();g.ellipse(x,y,4.4*k,1.8*k,0,0,7);g.fill();g.fillStyle="#4a3020";g.beginPath();g.ellipse(x,y-4*k,4.4*k,1.8*k,0,0,7);g.fill();
 g.strokeStyle=c;g.lineWidth=1.3;[-1,1].forEach(s=>{g.beginPath();g.ellipse(x+s*4.8*k,y-14*k,2.3*k,3*k,0,0,7);g.stroke()});g.fillStyle=q;g.fillRect(x-1.1*k,y-9*k,2.2*k,5*k);g.beginPath();g.moveTo(x-5*k,y-18*k);g.lineTo(x+5*k,y-18*k);g.quadraticCurveTo(x+4.4*k,y-8.6*k,x,y-8*k);g.quadraticCurveTo(x-4.4*k,y-8.6*k,x-5*k,y-18*k);g.fill();g.fillStyle=d;g.beginPath();g.ellipse(x,y-18*k,5*k,1.9*k,0,0,7);g.fill();g.strokeStyle=mix(c,.4);g.lineWidth=.8;g.stroke()}
const COUCH={top:58,x:11.95,y:5.4,w:3.1,d:.85,h:34,draw:couch},COFFEE={x:12.6,y:7.3,w:1.7,d:.7,h:34,draw:coffee},FOOS={x:5.4,y:10.2,w:1.8,d:.9,h:62,draw:(g,b)=>CORNERS[land().corner][0](g,b),live:(g,b,n)=>CORNERS[land().corner][1](g,b,n)},SIDE={x:.12,y:4.35,w:.6,d:1.95,h:64,draw:(g,b)=>SIDES[land().side](g,b)},CASE={x:.12,y:1.2,w:.5,d:2.5,h:46,draw:trophies};
const PLANTS=[[15.3,4.4],[7.85,.35],[.25,11.3],[15.35,8.6]].map(([x,y])=>({x,y,w:.45,d:.45,h:58,draw:plant}));
TABLES.forEach(t=>Object.assign(t,{w:TWID,d:TDEP,draw:(g,b)=>squad(g,b),live:(g,b,n)=>candle(g,b,n)}));COUNTER.top=66;COUNTER.draw=g=>{counter(g);footRail(g);barTop(g)};JUKE.draw=g=>juke(g);JUKE.live=(g,b,n)=>jukeLive(g,b,n);HOOP.draw=g=>hoops(g);HOOP.top=130;
const SOLID=[...TABLES,COUNTER,JUKE,HOOP,COUCH,COFFEE,FOOS,CASE,SIDE,...PLANTS];
const BEHIND={x:8.2,y:0,w:7.8,d:2.4},BLOCK=[...SOLID,BEHIND];
const blocked=(x,y)=>x<.45||y<.45||x>RW-.35||y>RD-.35||BLOCK.some(b=>x>b.x-.28&&x<b.x+b.w+.28&&y>b.y-.28&&y<b.y+b.d+.28);
/* ---------- people ---------- */
const SK={1:'#fbdcc0',2:'#f3c9a5',3:'#d9a06f',4:'#a86f45',5:'#8a5535',6:'#6b4129',7:'#7fc46a',8:'#6fa8e6',9:'#a987d8'};
const HR={black:'#3a3550',brown:'#6e4226',auburn:'#ad5a2c',blond:'#e4b954',silver:'#9aa1b0',red:'#c8322f',blue:'#3f7fd0',white:'#e9ecf2',green:'#3f9a55',pink:'#e077a8',purple:'#7d52b8',orange:'#e8812c'};
const EY={dark:'#2a2230',brown:'#5a3420',blue:'#2f62a8',green:'#2f7a4c',gray:'#5c6678',violet:'#6a3fa0',amber:'#b06a14',teal:'#1f8a8a',red:'#a8262c',pink:'#c8508a'};
const PAL={red:'#c8322f',orange:'#e8812c',gold:'#f0bd3e',green:'#2f7d4a',teal:'#24808a',sky:'#6fb4e6',blue:'#335ea8',navy:'#24304f',purple:'#6b3f98',pink:'#e077a8',white:'#eceae2',gray:'#8a92a0',black:'#2a2c36',brown:'#6e4526',tan:'#c9a878'};
// Every choice, in the order the locker shows it. The server holds the same
// lists (api/_lounge.js) and refuses anything else. A saved look stores each
// choice by its place in the list, so only ever add to the end.
const LOOKS={
 style:{bald:'Bald',buzz:'Buzz cut',short:'Short',spiky:'Spiky',curls:'Curls',afro:'Afro',long:'Long',bob:'Bob',pony:'Ponytail',bun:'Bun',mohawk:'Mohawk',locs:'Locs'},
 hair:{black:'Black',brown:'Brown',auburn:'Auburn',blond:'Blond',silver:'Silver',red:'Red',blue:'Blue',white:'White',green:'Green',pink:'Pink',purple:'Purple',orange:'Orange'},
 skin:{1:'Tone 1',2:'Tone 2',3:'Tone 3',4:'Tone 4',5:'Tone 5',6:'Tone 6',7:'Green',8:'Blue',9:'Purple'},
 eyec:{dark:'Dark',brown:'Brown',blue:'Blue',green:'Green',gray:'Gray',violet:'Violet',amber:'Amber',teal:'Teal',red:'Red',pink:'Pink'},
 beard:{none:'Clean shaven',stubble:'Stubble',mustache:'Mustache',goatee:'Goatee',beard:'Beard',big:'Big beard'},
 beardc:{auto:'Same as hair',black:'Black',brown:'Brown',auburn:'Auburn',blond:'Blond',silver:'Silver',red:'Red',blue:'Blue',white:'White',green:'Green',pink:'Pink',purple:'Purple',orange:'Orange'},
 hat:{none:'No hat',cap:'Team cap',backwards:'Backwards cap',beanie:'Beanie',headband:'Headband',visor:'Visor',bucket:'Bucket hat',cowboy:'Cowboy hat',hardhat:'Hard hat',tophat:'Top hat',helmet:'Football helmet',crown:'Crown'},
 hatc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 eyew:{none:'No glasses',glasses:'Glasses',round:'Round glasses',shades:'Shades',aviators:'Aviators',wrap:'Speed shades'},
 paint:{none:'No paint',stripes:'Cheek stripes',halves:'Half and half',band:'Eye band'},
 ears:{none:'Bare ears',hoops:'Gold hoops',phones:'Headphones'},
 neck:{none:'Nothing',chain:'Gold chain',scarf:'Team scarf',medal:'Medal'},
 back:{none:'Nothing',pack:'Backpack',cape:'Team cape',wings:'Wings'},
 kit:{plain:'Tee',stripe:'Stripe',number:'Number',sleeves:'Long sleeves',sash:'Sash',hoops:'Hoops',varsity:'Varsity jacket',tux:'Tuxedo',gold:'Gold jersey',tank:'Tank top',hoodie:'Hoodie',flannel:'Flannel'},
 topc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 trimc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 legs:{jeans:'Jeans',slacks:'Slacks',track:'Track pants',shorts:'Shorts',gym:'Gym shorts',skirt:'Skirt'},
 legc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 shoes:{sneakers:'Sneakers',hightops:'High tops',slides:'Slides',boots:'Work boots',western:'Cowboy boots'},
 shoec:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 pet:{none:'No pup',brown:'Brown pup',gray:'Gray pup',golden:'Golden pup'},
 eyesh:{classic:'Classic',round:'Round',tall:'Tall',wide:'Wide',sleepy:'Sleepy',sharp:'Sharp',lashes:'Lashes',dots:'Dots'},
 browsh:{classic:'Classic',straight:'Straight',arched:'Arched',angry:'Fierce',worried:'Worried',none:'No brows'},
 browc:{auto:'Same as hair',black:'Black',brown:'Brown',auburn:'Auburn',blond:'Blond',silver:'Silver',red:'Red',blue:'Blue',white:'White',green:'Green',pink:'Pink',purple:'Purple',orange:'Orange'},
 nosesh:{classic:'Classic',button:'Button',straight:'Long',wide:'Broad',pointed:'Pointed',none:'No nose'},
 mouthsh:{smirk:'Smirk',smile:'Smile',grin:'Grin',flat:'Straight',frown:'Frown',open:'Open',tongue:'Tongue out',lips:'Full lips'},
 mouthc:{auto:'Natural',red:'Red',pink:'Pink',purple:'Purple',orange:'Orange',blue:'Blue',brown:'Brown',black:'Black'},
 eyewc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 paintc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 earsc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 neckc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 backc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 cardbg:{plain:'Plain',stripes:'Team stripes',stadium:'Stadium',court:'Hardwood',sunset:'Sunset',night:'Night sky',lockers:'Lockers',pennants:'Pennants'},
 cardc:{auto:'Original',team:'Team color',trim:'Team trim',red:'Red',orange:'Orange',gold:'Gold',green:'Green',teal:'Teal',sky:'Sky',blue:'Blue',navy:'Navy',purple:'Purple',pink:'Pink',white:'White',gray:'Gray',black:'Black',brown:'Brown',tan:'Tan'},
 pose:{stand:'Standing',cheer:'Cheering',wave:'Waving',toast:'Toasting',five:'High five',groan:'Groaning'}};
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
  "pet:brown": { level: 5 }, "pet:gray": { level: 10 }, "pet:golden": { level: 30 },
};
const NUMBERS_OFF=[69,88];
const LOOK_KEYS=Object.keys(LOOKS);
// The sliders: eleven steps each, stored as one character, five in the middle.
const SHAPE_KEYS=["tall","muscle","weight","shoulder","arms","legs","hsize","hwide","hlong","jaw","neck","ears","eyes","gap","eyey","brow","nose","mouth"];
const SHAPE0='5'.repeat(SHAPE_KEYS.length),SHAPE_RE=/^[0-9a]{18}$/;
// What a fan's card shows, one 1 or 0 each: description, team, picks, fan
// since, last visit, badges.
const SHOW_KEYS=['bio','team','picks','since','seen','badges'],SHOW0='111111',SHOW_RE=/^[01]{6}$/;
const BASE={style:'short',hair:'brown',skin:'2',eyec:'dark',beard:'none',beardc:'auto',hat:'none',hatc:'auto',eyew:'none',paint:'none',ears:'none',neck:'none',back:'none',kit:'plain',topc:'auto',trimc:'auto',legs:'jeans',legc:'auto',shoes:'sneakers',shoec:'auto',pet:'none',eyesh:'classic',browsh:'classic',browc:'auto',nosesh:'classic',mouthsh:'smirk',mouthc:'auto',eyewc:'auto',paintc:'auto',earsc:'auto',neckc:'auto',backc:'auto',cardbg:'plain',cardc:'auto',pose:'stand',num:12,shape:SHAPE0,show:SHOW0};
// A look saved before the character creator had six parts, with hats among the
// hair and one extra. It turns into the same outfit here and on the server.
const OLD_EXTRA={glasses:['eyew','glasses'],shades:['eyew','shades'],paint:['paint','stripes'],beard:['beard','beard'],scarf:['neck','scarf'],chain:['neck','chain'],headphones:['ears','phones'],cape:['back','cape']};
function fromOld(l){const {style,extra,...rest}=l,o={...BASE,...rest};if(LOOKS.style[style])o.style=style;else if(LOOKS.hat[style]){o.hat=style;o.style='short'}else return null;const x=OLD_EXTRA[extra];if(x)o[x[0]]=x[1];else if(extra!=='none')return null;return o}
// A fan who has not picked a look yet gets a steady one from their id, made of
// open items only.
function looksFor(seedText){
  let h=7;for(const c of String(seedText||'fan'))h=(h*31+c.charCodeAt(0))>>>0;
  const pick=list=>{h=(h*16807+11)%2147483647;return list[h%list.length]};
  return {...BASE,style:pick(['short','spiky','curls','long','buzz','bun','pony','afro','bob','locs']),hair:pick(['black','brown','auburn','blond']),skin:pick(['1','2','3','4','5','6']),kit:pick(['plain','stripe','number']),legs:pick(['jeans','slacks','shorts']),num:1+h%68};
}
function cleanLook(raw){
  const l=raw&&raw.shape===undefined&&raw.extra!==undefined?fromOld(raw):raw;
  return l&&LOOK_KEYS.every(k=>LOOKS[k][l[k]]!=null)&&SHAPE_RE.test(l.shape)&&SHOW_RE.test(l.show)&&Number.isInteger(Number(l.num))&&l.num>=0&&l.num<=99&&!NUMBERS_OFF.includes(Number(l.num))?{...Object.fromEntries(LOOK_KEYS.map(k=>[k,String(l[k])])),num:Number(l.num),shape:l.shape,show:l.show}:null}
const mk=(name,team,o={})=>({name,team,look:looksFor(name),x:0,y:0,dir:0,path:[],seat:null,ph:(name.length*1.7)%9,...o});
const sully=mk('Sully',null,{x:11.2,y:1.35,dir:1,staff:1,look:{...BASE,style:'spiky',hair:'silver',beard:'mustache',legs:'slacks',legc:'black',shoec:'black',num:1}});
const dot=mk('Dot',null,{x:7.4,y:7.2,dir:0,staff:1,tray:1,look:{...BASE,style:'pony',hair:'auburn',skin:'3',legc:'black',num:2}});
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
function stand(p){if(p.seat){if(p===me)clearSeat();p.seat.by=null;if(p.seat.sofa){p.x=p.seat.ax;p.y=p.seat.ay}p.seat=null;if(p===me)setZone()}}
function walk(p,x,y,then){stand(p);p.path=route(p,{x,y});p.then=then||null;kick()}
function sitAt(p,s){if(s.by===p)return;walk(p,s.ax||s.x,s.ay||s.y,()=>{if(s.by)return;s.by=p;p.seat=s;p.x=s.x;p.y=s.y;p.dir=s.dir;if(p===me){setZone();tookSeat(s)}})}
function face(p,dx,dy){p.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?0:2):(dy>0?1:3)}
const keys={};
function move(dt){
 let kx=0,ky=0;if(keys.ArrowUp){kx--;ky--}if(keys.ArrowDown){kx++;ky++}if(keys.ArrowLeft){kx--;ky++}if(keys.ArrowRight){kx++;ky--}
 me.keyed=false;
 if(kx||ky){stand(me);me.path=[];me.then=null;const m=Math.hypot(kx,ky),nx=me.x+kx/m*3.4*dt,ny=me.y+ky/m*3.4*dt;face(me,kx,ky||kx);if(!blocked(nx,me.y))me.x=nx;if(!blocked(me.x,ny))me.y=ny;me.keyed=true}
 (pup?[...people,cook,dog,pup]:[...people,cook,dog]).forEach(p=>{if(!p.path.length)return;let left=(p===me?3.4:1.7)*dt;while(left>0&&p.path.length){const q=p.path[0],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>.02)face(p,dx,dy);if(d<=left){p.x=q.x;p.y=q.y;p.path.shift();left-=d}else{p.x+=dx/d*left;p.y+=dy/d*left;left=0}}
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
 onFloor(2.1,9.5,()=>{g.fillStyle=ROOM.key+"99";g.fillRect(0,0,84,48);g.strokeStyle="#ffffffaa";g.lineWidth=2;g.strokeRect(0,0,84,48);g.beginPath();g.arc(84,24,20,-Math.PI/2,Math.PI/2);g.stroke()});
 onFloor(COUCH.x+1.5,COUCH.y+1.75,()=>RUGS[inside().rug](g));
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
 onLeft(g,4.5,140,g=>{rr(g,0,0,112,92,3,"#5d3c25");rr(g,4,4,104,84,2,"#0c1118");txt(g,"PICK 'EM LEADERS",56,19,D(14),"#b4d62c","center");if(!LEADERS.length)txt(g,"Season starts here",56,54,S(10),"#94a0b0","center");LEADERS.slice(0,4).forEach((r,i)=>{let n=r.name;g.font=S(10);while(n.length>3&&g.measureText(n).width>66)n=n.slice(0,-1);txt(g,n,10,36+i*15,S(10),"#e7edf4");txt(g,String(r.points),102,36+i*15,M(10),"#2bb366","right")})});
 // flags: they fill the wall between the hoop and the leaders board
 {const T=wallTeams(),cols=T.length>12?4:T.length>8?3:2,rows=Math.ceil(T.length/cols)||1,gap=3,fw=(146-gap*(cols-1))/cols,fh=Math.min(28,(80-gap*(rows-1))/rows);
  onLeft(g,9.2,157,g=>T.forEach((t,i)=>{const c=flagCols(t),r=i/cols|0,left=T.length-r*cols,x=(i%cols)*(fw+gap)+(left<cols?(cols-left)*(fw+gap)/2:0),y=r*(fh+gap);
   poly(g,[[x,y],[x+fw,y+fh*.08],[x+fw,y+fh*.92],[x,y+fh]],c[0]);g.globalAlpha=.4;g.strokeStyle=c[1];g.lineWidth=.7;g.stroke();g.globalAlpha=1;g.fillStyle=c[1];g.fillRect(x,y,2.5,fh);
   let n=school(t).toUpperCase();const z=Math.min(15,fh*.72),room=fw-8;g.font=D(Math.min(cols>2?11:9,z));if(cols>3||g.measureText(n).width>room)n=teamColors(t)?.abbr||n;fit(g,n,x+2.5+(fw-2.5)/2,y+fh/2+z*.36,room,z,c[1],"center")}))}
 // hoop board
 onLeft(g,11.2,146,g=>{rr(g,0,0,62,56,3,"#e7edf4");g.strokeStyle="#c8322f";g.lineWidth=2.5;g.strokeRect(20,20,22,18);g.strokeRect(3,3,56,50)});
 // light from the screen and the sign
 pool(g,SCREEN_X+2.5,1.3,130,.3,"60,110,190");pool(g,SCREEN_X+5.7,1.3,130,.32,"230,110,20");{const[a,b]=iso(COUNTER.x+3.2,0,150);glow(g,a,b,170,ROOM.name?rgbOf(ROOM.glow).join(","):"190,220,20",.2,.7)}{const[a,b]=iso(0,2.7,150);glow(g,a,b,90,"255,200,120",.22)}
 pool(g,COUCH.x+1.5,COUCH.y+1.5,130,.3);pool(g,FOOS.x+.9,FOOS.y+.4,100,.24);
 // light on the floor
 TABLES.forEach(t=>pool(g,t.x+TWID/2,t.y+TDEP/2,120,.34));pool(g,COUNTER.x+3.1,3.6,170,.26);pool(g,SCREEN_X+4,1.2,150,.16);pool(g,2,10.4,90,.2);pool(g,14.4,10.6,80,.14);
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
  const picks=(g_(()=>MATCHDAY_TRDLAB_PICKS)||[]).filter(p=>p.sport===sport&&at(p)>now-4*3600e3&&at(p)<now+8*86400e3&&p.model_pct!=null)
    .map(p=>HALL?{...p,k:inHall({home:p.home,away:p.away,at:at(p)})}:p).filter(p=>!HALL||p.k);
  const week=g_(()=>MATCHDAY_TRDLAB_GAME_OF_THE_WEEK),gw=week?.available?week.game:null;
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
  const graded=(g_(()=>MATCHDAY_TRDLAB_SCORECARD)?.sports?.[sport]?.recent||[]).filter(x=>x.score&&/ at | vs\.? /.test(x.event_name||'')).map(x=>{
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
function smallTv(g,now){
 onRight(g,TV.x,TV.z,g=>{rr(g,-3,-3,TV.w+6,TV.h+6,3,"#05070a");rr(g,0,0,TV.w,TV.h,2,"#0c1118");
  const x=PAST[calm?0:Math.floor(now/5000)%(PAST.length||1)];txt(g,x?"FINAL":"RESULTS",5,11,M(8),"#94a0b0");if(!x)return;
  [[x.away,x.as],[x.home,x.hs]].forEach(([n,s],i)=>{const y=16+i*22,c=teamCols(n)||HOUSE;g.fillStyle=c[0];g.fillRect(0,y,TV.w,21);
   fit(g,teamColors(n)?.abbr||n.toUpperCase(),5,y+15.5,30,14,c[1]);txt(g,String(s),TV.w-5,y+16,D(17),c[1],"right")})})}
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
  const x0=t.x+.08,x1=t.x+TWID-.08-r,y0=t.y+.08,y1=t.y+TDEP-.08-r;[[x0,y0],[x1,y0],[x0,y1]].forEach(([x,y])=>ob(g,x,y,r,r,0,23,c));
  ob(g,x0+r,y1+.03,x1-x0-r,.08,16,7,mix(c,-.12));ob(g,x1+.03,y0+r,.08,y1-y0-r,16,7,mix(c,-.12));ob(g,x1,y1,r,r,0,23,c)}
// A top with a thick edge that catches the light, so it reads against the floor.
function board(g,t,c,rows=4){
  box(g,t.x,t.y,TWID,TDEP,22,5,c,mix(c,-.42),mix(c,-.58));const h=TDEP/rows;
  for(let j=0;j<rows;j++){quad(g,t.x,t.y+j*h,TWID,h,27,mix(c,[.05,-.05,.1,-.02][j%4]));if(j)rod(g,[t.x+.03,t.y+j*h,27],[t.x+TWID-.03,t.y+j*h,27],1,mix(c,-.4))}
  rod(g,[t.x,t.y+TDEP,27],[t.x+TWID,t.y+TDEP,27],1.3,mix(c,.42));rod(g,[t.x+TWID,t.y,27],[t.x+TWID,t.y+TDEP,27],1.3,mix(c,.3))}
// One long table with round ends.
function oval(t,z,k=0){const r=TDEP/2-k,o=[];for(let i=0;i<=24;i++){const a=-Math.PI/2+i/24*Math.PI;o.push(iso(t.x+TWID-TDEP/2+Math.cos(a)*r,t.y+TDEP/2+Math.sin(a)*r,z))}for(let i=0;i<=24;i++){const a=Math.PI/2+i/24*Math.PI;o.push(iso(t.x+TDEP/2+Math.cos(a)*r,t.y+TDEP/2+Math.sin(a)*r,z))}return o}
const TOPS={
 cloth(g,t){trestle(g,t,"#5a3a24");box(g,t.x,t.y,TWID,TDEP,19,8,"#f4efe4","#e2dccd","#bdb7a8");for(let i=0;i<12;i++)for(let j=0;j<6;j++)if((i+j)%2)quad(g,t.x+i*.2,t.y+j*TDEP/6,.2,TDEP/6,27.2,mix(ROOM.key,.08)+"d9");for(let i=0;i<12;i+=2)poly(g,[iso(t.x+i*.2,t.y+TDEP,27),iso(t.x+i*.2+.2,t.y+TDEP,27),iso(t.x+i*.2+.2,t.y+TDEP,19),iso(t.x+i*.2,t.y+TDEP,19)],mix(ROOM.key,-.1)+"b0")},
 slab(g,t){trestle(g,t,"#3a2316",.2);board(g,t,"#7a4a2c",3);for(let i=0;i<9;i++){const x=t.x+.25+(i*.71)%1.9,y=t.y+.18+(i*.37)%.7;rod(g,[x,y,27.4],[x+.12,y+.05*(i%3),27.4],1,"#3b2114")}},
 round(g,t){const d=mix(ROOM.key,-.35);[.62,TWID-.62].forEach(i=>{const[a,b]=iso(t.x+i,t.y+TDEP/2,0);g.fillStyle="#2a2e37";g.beginPath();g.ellipse(a,b,14,7,0,0,7);g.fill();g.fillStyle="#454b57";g.beginPath();g.ellipse(a,b-2,11,5.4,0,0,7);g.fill();g.fillStyle="#2a2e37";g.fillRect(a-3,b-24,6,22);g.fillStyle="#6b7480";g.fillRect(a-3,b-24,2,22)});
  for(let z=21;z<27;z++)poly(g,oval(t,z),z<23?mix(d,-.35):d);poly(g,oval(t,27),mix(ROOM.key,.12));poly(g,oval(t,27.2,.07),"#c2925e");poly(g,oval(t,27.3,.2),"#cc9e6a")},
 barrel(g,t){[.55,1.85].forEach(i=>{const[a,b]=iso(t.x+i,t.y+.82,0);g.save();g.translate(a,b);g.scale(1.45,1.12);g.translate(-a,-b);barrel(g,t.x+i,t.y+.82,0,"#a8622e");g.restore()});board(g,t,"#d0a060",4);[.3,TWID-.38].forEach(i=>quad(g,t.x+i,t.y,.07,TDEP,27.2,"#4a505c"))},
 news(g,t){[[.15,.12],[TWID-.27,.12],[.15,TDEP-.24],[TWID-.27,TDEP-.24]].forEach(([i,j])=>ob(g,t.x+i,t.y+j,.12,.12,0,22,"#7a8a90"));box(g,t.x,t.y,TWID,TDEP,22,5,"#d9d4c6","#8a8f86","#6b7068");[[.08,.1],[.86,.04],[1.6,.14]].forEach(([i,j])=>{quad(g,t.x+i,t.y+j,.74,.88,27.3,"#eeeadd");for(let k=0;k<5;k++)rod(g,[t.x+i+.08,t.y+j+.16+k*.15,27.5],[t.x+i+.64,t.y+j+.16+k*.15,27.5],1,"#a8a598")});for(let i=0;i<15;i++){const q=iso(t.x+.85+(i*.23)%.75,t.y+.32+(i*.31)%.5,28+(i%4)*2.4);g.fillStyle=i%5===4?"#e6c14a":i%2?"#d9402f":"#b8301f";g.fillRect(q[0]-3,q[1]-2,6,4)}},
 mosaic(g,t){trestle(g,t,"#4a505c",.12);box(g,t.x,t.y,TWID,TDEP,22,5,"#5c3a20","#4a2c18","#38200f");const C=["#1f8a94","#efe6d2","#e6b84a","#c8523c"];for(let i=0;i<11;i++)for(let j=0;j<5;j++)quad(g,t.x+.1+i*.2,t.y+.06+j*.2,.18,.18,27.3,C[(i*i+j*3)%4])}};
function bareTable(g,t){const f=TOPS[inside().table];if(f)return f(g,t);trestle(g,t,"#5a3a24");board(g,t,"#bd8a54")}
function squad(g,t){bareTable(g,t);const paper=inside().table==="news";
 mug(g,t.x+.45,t.y+.3,27);mug(g,t.x+1.9,t.y+.8,27);mug(g,t.x+1.2,t.y+.25,27);
 if(paper)return;const[x,y]=iso(t.x+1.15,t.y+.6,27);g.fillStyle="#e7edf4";g.beginPath();g.ellipse(x,y,11,5.5,0,0,7);g.fill();["#e6a21f","#f0bd3e","#d98a1b","#c8322f"].forEach((c,i)=>poly(g,[[x-7+i*3.5,y+1],[x-3+i*3.5,y+1],[x-5+i*3.5,y-6]],c))}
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
const cook=mk('Cook',null,{x:0,y:-.72,dir:0,staff:1,cl:["#f2f4f0","#c8322f"],look:{...BASE,style:'short',hair:'black',skin:'4',beard:'mustache',hat:'beanie',hatc:'white',legs:'slacks',legc:'black',num:3}});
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
  ORDERS.filter(o=>o.state==='pass').forEach((o,i)=>{const[c,d]=iso(a+.8+i*.8,.34,PASS.z);dish(g,o,c,d)});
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
  if(s.bar)return{x:s.x+(drink?.76:.4),y:2.78,z:40,on:COUNTER};
  if(s.sofa)return{x:COFFEE.x+(drink?1.42:1.1),y:COFFEE.y+(drink?.2:.4),z:14.4,on:COFFEE};
  const t=TABLES.find(t=>t.id===s.z),near=s.y>t.y;return{x:Math.min(t.x+TWID-.2,s.x+(drink?.44:.05)),y:t.y+(near?.74:.36)+(drink?.06:0),z:27.5,on:t}}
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
const BACKS={chair(g,s){const c="#8a5a34",x=s.x-.3,y=s.y+.2;[0,.17,.34,.51].forEach(i=>ob(g,x+i,y,.07,.06,13,13,c));ob(g,x,y,.6,.07,24,4,c)}};
const CHAIRS={
 chair(g,s){const c="#8a5a34",x=s.x-.3,y=s.y-.26;[[0,0],[.5,0],[0,.44],[.5,.44]].forEach(([i,j])=>ob(g,x+i,y+j,.08,.08,0,13,mix(c,-.3)));ob(g,x,y,.6,.52,12,3,ROOM.seat);if(s.dir===1){[0,.17,.34,.51].forEach(i=>ob(g,x+i,y,.07,.06,15,18,c));ob(g,x,y,.6,.07,32,4,c)}},
 keg(g,s){const[a,b]=iso(s.x,s.y,0);g.fillStyle="#6b7480";g.beginPath();g.ellipse(a,b,10,5,0,0,7);g.fill();g.fillStyle="#a4adb9";g.fillRect(a-10,b-13,20,13);g.fillStyle="#6b7480";g.fillRect(a+3,b-13,7,13);g.fillRect(a-10,b-5,20,1.6);g.fillStyle=ROOM.seat;g.beginPath();g.ellipse(a,b-14,10.5,5.4,0,0,7);g.fill();g.fillStyle=mix(ROOM.seat,.18);g.beginPath();g.ellipse(a-1,b-15,7.6,3.6,0,0,7);g.fill()},
 crate(g,s){const x=s.x-.32,y=s.y-.3;ob(g,x,y,.64,.6,0,14,"#a87c4c");[4,9].forEach(z=>{rod(g,[x,y+.6,z],[x+.64,y+.6,z],1.2,"#6b4a28");rod(g,[x+.64,y,z],[x+.64,y+.6,z],1.2,"#5c3e20")});quad(g,x+.06,y+.06,.52,.48,14.4,ROOM.seat)},
 bench(g,s){const x=s.x-.43,y=s.y-.22;ob(g,x+.36,y+.08,.12,.28,0,11,"#3b2414");ob(g,x,y,.86,.44,11,3.4,"#94643c")},
 rattan(g,s){const[a,b]=iso(s.x,s.y,0);g.fillStyle="#7a5a30";g.beginPath();g.ellipse(a,b,9,4.6,0,0,7);g.fill();for(let i=0;i<6;i++)limb(g,a-8+i*3.2,b,a-9+i*3.6,b-13,1.6,i%2?"#c9a868":"#a8874a");if(s.dir===1){g.strokeStyle="#c9a868";g.lineWidth=3;g.beginPath();g.arc(a,b-20,11,Math.PI,0);g.stroke();g.lineWidth=1.2;for(let i=-2;i<3;i++)limb(g,a+i*4,b-14,a+i*4.4,b-29+Math.abs(i)*2,1.2,"#a8874a")}g.fillStyle=ROOM.seat;g.beginPath();g.ellipse(a,b-14,10.5,5.4,0,0,7);g.fill()}};
function juke(g){const j=JUKE;box(g,j.x,j.y,j.w,j.d,0,j.h,"#8c332a","#5a1f1a","#74281f");const X=j.x+j.w;const q=(a,b,z,h,c)=>poly(g,[iso(X,b,z+h),iso(X,a,z+h),iso(X,a,z),iso(X,b,z)],c);
 q(j.y+.1,j.y+1.1,32,25,`rgb(${MOODS[mood]})`);q(j.y+.2,j.y+1,36,17,"#1b1512");q(j.y+.1,j.y+1.1,6,20,"#e6a21f");for(let i=0;i<4;i++)q(j.y+.2+i*.22,j.y+.32+i*.22,8,16,"#5a1f1a")}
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
  const P=PLANS[inside().plan],right=P.bar>5;
  TABLES.forEach((t,i)=>{[t.x,t.y]=P.t[i]});COUNTER.x=P.bar;[COUCH.x,COUCH.y]=P.couch;COFFEE.x=COUCH.x+.65;COFFEE.y=COUCH.y+1.9;[FOOS.x,FOOS.y]=P.corner;
  BEHIND.x=P.bar-.5;SCREEN_X=right?.32:7.7;TV.x=SCREEN_X+6.1;CASE.x=right?.12:-60;
  [[15.3,right?4.4:.5],right?[7.85,.35]:[15.35,5.2],[.25,11.3],[15.35,8.6]].forEach(([x,y],i)=>{PLANTS[i].x=x;PLANTS[i].y=y});
  const n={};SEATS.forEach(s=>{const i=n[s.z]=(n[s.z]??-1)+1,t=TABLES.find(t=>t.id===s.z);
    if(t){s.x=t.x+[.35,1.2,2.05][i>>1];s.y=i%2?t.y+TDEP+.55:t.y-.55}else if(s.bar)s.x=COUNTER.x+.7+i*1.2;else{s.x=s.ax=COUCH.x+.7+i*.85;s.y=COUCH.y+.6;s.ay=COUCH.y+1.35}});
  // Whoever tends this room's bar, in the league's colours.
  const K=KEEPS[ROOM.name]||KEEPS[''],LC=LEAGUES[ROOM.name];sully.name=K[0];sully.look={...BASE,legs:'slacks',legc:'black',shoec:'black',num:1,...K[1]};delete sully.look.kit;sully.look.kit='plain';sully.cl=LC&&LC[0]?[LC[0],LC[1]]:null;
  cook.x=COUNTER.x+PASS.x+.6;cook.y=-.72;cook.path=[];
  sully.x=COUNTER.x+2.5;sully.y=1.35;sully.path=[];[[dot,11,8.9],[dog,8,8.6]].forEach(([p,x,y])=>{p.path=[];p.x=x;p.y=y;for(let i=0;i<60&&(blocked(p.x,p.y)||SEATS.some(s=>Math.hypot(s.x-p.x,s.y-p.y)<.6));i++){p.x=2.5+(i*2.7)%12;p.y=4.2+(i*1.3)%6.8}});
}
/* ---------- drawing a fan ----------
   Built from measurements, not a fixed picture: the shape sliders set the head
   and body, and hair, hats, glasses and clothes are drawn around whatever they
   come out as. Cells are finer than the furniture's so a face has room. */
const DIG=["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001010010010","111101111101111","111101111001111"];
const SP=new Map(),SW=36,SH=58,CELL=2,PX=1.6,PQ=.95,FW=144,FH=200,FY=194,INK="#1a1218";
const TINT=new Map();
// Shade a colour: shadows lean violet and lights lean warm, so nothing goes grey.
function sh(k,n){if(!n)return k;const id=k+n;let v=TINT.get(id);if(v)return v;const t=n<0?[27,18,52]:[255,244,214],q=Math.abs(n);
 v="#"+[1,3,5].map((i,j)=>Math.round(parseInt(k.slice(i,i+2),16)*(1-q)+t[j]*q).toString(16).padStart(2,"0")).join("");TINT.set(id,v);return v}
const blend=(a,b,q)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-q)+parseInt(b.slice(i,i+2),16)*q).toString(16).padStart(2,"0")).join("");
// Four flat steps of light, brightest at the upper left.
const tone4=(k,l,s=1)=>l>.5?sh(k,.15*s):l>-.26?k:l>-.62?sh(k,-.15*s):sh(k,-.3*s);
const shapeOf=t=>Object.fromEntries(SHAPE_KEYS.map((k,i)=>[k,parseInt((t||SHAPE0)[i],11)-5]));
const PLAIN_HAT={cowboy:"#b0783f",tophat:"#2c2f3d",hardhat:"#f2c230",crown:"#f0bd3e"},PLAIN_LEGS={jeans:"#3b5480",slacks:"#b99a6b",track:"#2a2f40"},PLAIN_SHOES={sneakers:"#eceae2",boots:"#a8703f",western:"#7a4526"};
function sprite(p,back,flip,sit,step,e,blink){
 const [c1,c2]=cols(p),L=p.look,key=[c1,c2,LOOK_KEYS.map(k=>L[k]).join(),L.num,L.shape,!!p.tray,!!p.staff,back,flip,sit,step,e,blink].join("|");let out=SP.get(key);if(out)return out;
 const a=new Array(FW*FH).fill(null),r=Math.round,cl=(v,x,y)=>Math.max(x,Math.min(y,v)),C=FW/2,Z=shapeOf(L.shape);
 const P=(x,y,k)=>{x=r(x);y=r(y);if(x>=0&&y>=0&&x<FW&&y<FH&&k)a[y*FW+x]=k},at=(x,y)=>a[r(y)*FW+r(x)];
 const box=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,typeof k==="function"?k(i,j):k)};
 // One row of a rounded form: half-width h about c, lit from the left.
 const span=(y,h,k,c=C,o=0,s=1)=>{const x0=r(c-h),x1=r(c+h)-1;for(let x=x0;x<=x1;x++){const n=(x+.5-c)/Math.max(h,1),q=typeof k==="function"?k(x-c+.5,n):k;if(q)P(x,y,tone4(q,-n*.62+o,s))}};
 const pick=(k,auto)=>k==="auto"?auto:k==="team"?c1:k==="trim"?c2:PAL[k]||auto;
 const sk=SK[L.skin],hr=HR[L.hair],bh=L.beardc==="auto"?hr:HR[L.beardc]||hr,hat=L.hat,kit=p.staff?"staff":L.kit;
 const B1=kit==="tux"?pick(L.topc,"#23273a"):kit==="gold"?"#e8b030":pick(L.topc,c1),B2=kit==="gold"?"#fff3b0":pick(L.trimc,c2);
 const H1=pick(L.hatc,PLAIN_HAT[hat]||c1),H2=L.hatc==="trim"?c1:c2;
 const G1=pick(L.legc,PLAIN_LEGS[L.legs]||c1),G2=pick(L.trimc,c2),F1=pick(L.shoec,PLAIN_SHOES[L.shoes]||c1);
 const W1=pick(L.paintc,c1),W2=c2,A1=pick(L.earsc,c1),N1=pick(L.neckc,c1),N2=L.neckc==="trim"?c1:c2,K1=pick(L.backc,c2),K2=K1===c2?c1:c2;
 /* measurements */
 const M=Z.muscle,W=Z.weight,th=(step-1)/8*Math.PI*2,rise=step&&Math.abs(Math.cos(th))<.4?1:0;
 const LL=r(cl(30+Z.legs*1.1+Z.tall*1.3,20,43)),TL=r(cl(22+Z.tall*.7+M*.2,17,27)),HIP=FY-LL-rise,SY=HIP-TL;
 const chest=cl(10+Z.shoulder*.5+M*.45+W*.35+Z.tall*.1,7,15.5),waist=cl(8.8+W*.8+M*.15+Z.tall*.08,6,14.5),hips=cl(8.6+W*.6+M*.12+Z.tall*.08,6,13);
 const mixn=(x,y,t)=>x+(y-x)*cl(t,0,1),half=t=>t<.14?chest*(.66+.34*Math.sqrt(t/.14)):t<.48?mixn(chest,(chest+waist)/2,(t-.1)/.38):t<.76?mixn((chest+waist)/2,waist,(t-.48)/.28):mixn(waist,hips,(t-.76)/.24);
 const AW=cl(5+M*.32+W*.18,3.6,7.6),AL=r(cl(22+Z.arms*.8+Z.tall*.75,16,31)),LW=cl(7.4+W*.5+M*.25,5.4,11);
 const NL=r(cl(2+Z.neck*.7,-1,6)),NW=cl(3.7+M*.25+W*.18,2.8,6);
 const rx=cl(11*(1+Z.hsize*.04)+Z.hwide*.5,8,15.5),HH=r(cl(20*(1+Z.hsize*.04)+Z.hlong*.7,15,28)),k=rx/12,chin=SY-NL-1,top=chin-HH+1,mid=top+HH/2,fs=back?0:Math.max(1,r(rx*.1));
 const nyOf=y=>(y-top+.5)/HH*2-1,se=n=>Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(n)),2.4)),1/2.4),chinW=cl(.52+Z.jaw*.085,.12,.98);
 const skull=y=>{const n=nyOf(y);if(n<-1||n>1)return 0;if(n<0)return rx*se(n);let f=1-(1-chinW)*Math.pow(n,2.7+Z.jaw*.25)+Math.max(0,Z.jaw)*.03*Math.sin(n*Math.PI);if(n>.84)f*=1-Math.pow((n-.84)/.16,2)*.24;return rx*f};
 const ew=cl(3+r(Z.eyes*.45),1,6),eh=cl(4+r(Z.eyes*.55),1,8),ey=r(top+HH*(.55-Z.eyey*.028)),gap=cl(rx*(.4+Z.gap*.045),ew/2+.9,Math.max(ew/2+.9,rx-ew/2-1.5));
 const ex0=r(C+fs-gap-ew/2),ex1=Math.max(ex0+ew+1,r(C+fs+gap*.88-ew/2)),by=Math.min(r(top+HH*.34),ey-4),mw=cl(5+Z.mouth,1,13),my=Math.min(chin-2,Math.max(ey+eh+2,r(top+HH*.83)));
 const covers=["cap","backwards","beanie","bucket","cowboy","hardhat","tophat","helmet"].includes(hat);
 /* clothes */
 const SLV={plain:.46,stripe:.46,number:.46,sleeves:.96,sash:.46,hoops:.46,varsity:.9,tux:.92,gold:.46,tank:0,hoodie:.9,flannel:.9,staff:.6}[kit],sleeve=kit==="varsity"?"#efe6d2":B1;
 const plaid=(x,y,k)=>{const v=((x%6)+6)%6<2,h=((y%6)+6)%6<2;return v&&h?sh(B2,-.1):v||h?blend(k,B2,.5):k};
 const cuff=(q,y,x)=>{if(kit==="flannel")return plaid(x,y,B1);if(kit==="sleeves"&&(q>.3&&q<.38||q>.46&&q<.54))return B2;if((kit==="varsity"||kit==="hoodie")&&q>SLV-.1)return kit==="hoodie"?sh(B1,-.14):B2;if(["number","stripe","hoops","sash","gold","plain"].includes(kit)&&q>SLV-.1)return B2;if(kit==="tux"&&q>SLV-.06)return"#f4f6ee";return sleeve};
 const limb=(y,c,h,q,hand)=>span(y,h,x=>q<SLV?cuff(q,y,x):hand?sh(sk,.04):sk,c,0,1);
 const armX=(s,j)=>C+s*(-Math.max(0,5-j)*.5+Math.max(chest,half(cl(j/TL,0,.8))+.4)+AW/2-.6);
 // An arm hanging down; w swings it forward and back.
 const down=(s,w,ink)=>{for(let j=0;j<AL;j++){const q=j/AL,h=AW/2*(j<1?.4:j<2?.66:j<3?.84:q<.5?1+Math.max(0,M)*.035:q<.8?.9:q>.84?.98:.8),c=armX(s,j)+w*Math.pow(q,1.2)*6.4,y=SY+2+j;limb(y,c,h,q,q>.82);
   if(ink&&j>7)P(s<0?r(c+h):r(c-h)-1,y,INK)}};
 const up=(s,to,x)=>{const X=C+s*x,out=Math.abs(X-(C+s*(chest-2))),y0=SY+3-r(out*.4),n=y0+AW-to;
  for(let i=0;i<=out;i++){const c=C+s*(chest-2+i);for(let j=0;j<AW;j++)P(c,SY+3-r(i*.4)+j,tone4(cuff(.1,y0+j,i),j<1?.6:j>AW-3?-.5:0))}
  for(let j=0;j<n;j++){const q=.25+j/n*.75;limb(r(y0+AW-1-j),X,AW/2*(q>.86?1:.92),q,q>.84)}return[X,to]};
 /* legs and shoes */
 const LEND={jeans:1,slacks:1,track:1,shorts:.45,gym:.6,skirt:.02}[L.legs],leg0=Math.max(LW/2+.4,hips-LW/2);
 const shoe=(x,y,far)=>{const h=Math.max(3.6,LW*.46),F=far?sh(F1,-.16):F1,t=L.shoes,toe=back?0:2,x0=r(x-h),w=r(h*2)+toe;
  const upper=(rows)=>{for(let j=0;j<rows;j++)span(y-rows+j+1,h*.94,F,x)};
  if(t==="hightops"){upper(5);if(!back)for(let j=0;j<5;j+=2)box(r(x),y-3+j,2,1,"#f4f6ee")}if(t==="boots"){upper(7);box(x0,y-6,r(h*2),1,sh(F,.2))}if(t==="western"){upper(10);if(!back){P(x,y-9,sh(F,-.4));box(r(x)-1,y-6,2,3,sh(F,.28))}}
  if(t==="slides"){box(x0,y+1,w,2,(i)=>i>w-3?sh(sk,.08):sk);box(x0+1,y,w-3,2,F);box(x0-1,y+3,w+1,1,sh(F,-.35));return}
  box(x0,y,w-(toe?1:0),1,F);box(x0,y+1,w,2,(i,j)=>tone4(F,(w/2-i)/w*1.1));
  if(t==="sneakers"){box(x0,y+3,w+(toe?1:0),1,"#cfcabc");if(!back){box(r(x)-1,y+1,3,1,sh(c1,0));P(x0+w-1,y+2,"#ffffff")}}else if(t==="hightops")box(x0,y+2,w+(toe?1:0),2,(i,j)=>j?"#cfcabc":"#f4f6ee");else{box(x0,y+3,w,1,sh(F,-.55));if(t==="western")box(x0+3,y+3,2,1,null)}};
 const leg=(s,fwd,lift,far)=>{const x0=C+s*leg0*(step?.72:1),fx=x0+fwd*7,fy=FY-4+r((back?-2:2)*fwd)-r(5*lift),n=fy-HIP;
  for(let j=0;j<n;j++){const q=j/n,x=x0+(fx-x0)*q+lift*3.4*Math.sin(q*Math.PI),cloth=q<LEND,h=LW/2*(1-.2*q)*(cloth?1:.82)+(cloth&&LEND<1?.7+q*1.6:0);
   const K=cloth?G1:q>.8&&(L.shoes==="sneakers"||L.shoes==="hightops")?"#eceae2":sk;
   span(HIP+j,h,(dx,u)=>L.legs==="track"&&Math.abs(u-s*.62)<.2?G2:cloth&&LEND<1&&q>LEND-.07?G2:L.legs==="slacks"&&Math.abs(dx)<.6?sh(K,.1):L.legs==="jeans"&&q>.96?sh(K,.25):K,x,far?-.22:0)}
  shoe(fx,fy,far)};
 const legs=()=>{for(let j=0;j<4;j++)span(HIP+j,hips,G1);
  if(step){const ln=(s,t,far)=>leg(s,Math.cos(t),Math.max(0,-Math.sin(t)),far);const A=()=>ln(1,th+Math.PI,true),B=()=>ln(-1,th,false);if(back){B();A()}else{A();B()}}else{leg(1,0,0,true);leg(-1,0,0,false);for(let j=4;j<LL-4;j++){const x=r(C)-(j%1);if(leg0-LW/2<1)P(x,HIP+j,sh(j/LL<LEND?G1:sk,-.42))}}
  if(L.legs==="skirt"){const n=r(LL*.42);for(let j=0;j<n;j++)span(HIP+j,hips+1+j*.42,(dx)=>j>n-3?G2:((r(dx)%4)+4)%4===0?sh(G1,-.22):G1)}};
 /* Sitting: thighs reach the way the fan faces, shins drop from the knee to the
    floor (or hang, on a bar stool) and the arms bend into the lap. sit is 1 on a
    chair, 2 on the couch, 3 at the bar; SEATED is how far the floor is below the hip. */
 const SEATED=[0,18,17,27][sit||0],fwdY=back?-.42:.42;
 // A bent round limb: each cell takes its shade from the nearest point of the line.
 const tube=(pts,hw,col,o=0,rim)=>{const seg=[];let len=0;for(let i=1;i<pts.length;i++){const[x0,y0]=pts[i-1],[x1,y1]=pts[i],n=Math.max(.01,Math.hypot(x1-x0,y1-y0));seg.push([x0,y0,x1-x0,y1-y0,n,len]);len+=n}
  const m=LW+4,xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]);
  for(let y=r(Math.min(...ys)-m);y<=Math.max(...ys)+m;y++)for(let x=r(Math.min(...xs)-m);x<=Math.max(...xs)+m;x++){let d=1e9,q=0,dx=0,dy=0;
   for(const[x0,y0,vx,vy,n,l]of seg){const t=cl(((x+.5-x0)*vx+(y+.5-y0)*vy)/n/n,0,1),ex=x+.5-x0-vx*t,ey=y+.5-y0-vy*t,e=Math.hypot(ex,ey);if(e<d){d=e;q=(l+t*n)/len;dx=ex;dy=ey}}
   const h=hw(q);if(d<=h){const k=col(q,dx/h,dy/h);if(k)P(x,y,tone4(k,-(dx*.5+dy*.75)/h+o))}else if(rim&&d<=h+1&&at(x,y))P(x,y,sh(at(x,y),-.45))}};
 const lapO=Math.min(leg0,hips*.62)*.86,TH=cl(LL*.46,7,17);
 const knee=s=>[C+s*lapO+TH*.84,HIP-1-(back?-1:1)*s*lapO*.42+TH*fwdY];
 const satLeg=(s,far)=>{const x0=C+s*lapO,y0=HIP-1-(back?-1:1)*s*lapO*.42,[kx,ky]=knee(s),n=Math.max(4,Math.min(LL*.5,SEATED-4)),fy=ky+n,end=L.legs==="skirt"?.4:LEND;
  // From behind, the shins are under the table or the bar.
  if(back){tube([[x0,y0],[mixn(x0,kx,.72),mixn(y0,ky,.72)]],()=>LW/2,()=>end>.3?G1:sk,far?-.3:0,!far);return}
  tube([[x0,y0],[kx,ky],[kx+1,fy]],q=>q<end?LW/2*(1.06-.24*q)+(end<1?.5+q:0):LW/2*(1-.3*q),(q,u)=>{const cloth=q<end;return L.legs==="track"&&Math.abs(u-.5)<.2?G2:cloth&&end<1&&q>end-.05?G2:cloth?(L.legs==="jeans"&&q>.95?sh(G1,.25):G1):q>.84&&(L.shoes==="sneakers"||L.shoes==="hightops")?"#eceae2":sk},far?-.3:0,!far);
  shoe(kx+1,fy,far)};
 const lap=()=>{const far=back?-1:1;satLeg(far,true);if(L.legs==="skirt"){const[ax,ay]=knee(-1),[bx,by1]=knee(1);tube([[C,HIP-1],[(ax+bx)/2-1,(ay+by1)/2]],()=>lapO+LW/2-.5,(q)=>q>.93?G2:(r(q*14)%4)===0?sh(G1,-.2):G1)}satLeg(-far,false);
  if(back)for(let j=0;j<5;j++)span(HIP-1+j,hips+1.4-j*j*.12,G1)};
 // Shoulder, elbow, then the hand on the thigh.
 const satArm=(s,part)=>{const x0=armX(s,5),y0=SY+3+AW/2,n=AL*.5,ex=x0+s*(back?.4:1.2),ey=y0+n-AW/2,[kx,ky]=knee(s),hx=back?ex+AL*.34:mixn(C+s*lapO,kx,.62),hy=back?ey-AL*.12:mixn(HIP,ky,.62)-LW/2-.5;
  tube(part?[[x0,y0],[ex,ey]]:[[x0,y0],[ex,ey],[hx,hy]],q=>AW/2*(q>.86&&!part?1.02:1-.12*q),(q)=>{const v=part?q*.5:q;return v<SLV?cuff(v,r(y0+v*AL),r(x0)):v>.84?sh(sk,.06):sk},0,true)};
 /* the top */
 const torso=()=>{
  for(let j=0;j<TL+(kit==="tux"?0:1);j++){const t=Math.min(.999,j/TL),h=half(t),y=SY+j;if(kit==="tank"){span(y,h,sk);span(y,j<7?Math.min(h,chest*(.5+.02*j)):Math.min(h,chest*(.62+(j-7)*.09)),B1)}
   else span(y,h,(dx,u)=>{
    if(kit==="stripe"&&!back&&j>=TL*.34&&j<TL*.56)return j<TL*.38||j>=TL*.52?sh(B2,-.12):B2;
    if(kit==="hoops"&&j>3&&(j-4)%6<3)return B2;
    if(kit==="sash"&&!back&&Math.abs(dx-(j-TL*.5)*.8)<3)return B2;if(kit==="sash"&&back&&Math.abs(dx+(j-TL*.5)*.8)<3)return B2;
    if(kit==="flannel")return plaid(dx+50,j,B1);
    if(kit==="varsity"&&j>TL-3)return j%2?B2:sh(B2,-.2);if(kit==="hoodie"&&j>TL-3)return sh(B1,-.16);
    if(kit!=="tux"&&kit!=="staff"&&kit!=="flannel"&&j>TL-2)return B2;return B1})}
  // Folds, so cloth never reads as a flat block.
  [[-.5,.62,3],[.42,.7,4],[.1,.86,3]].forEach(([u,t,n])=>{for(let i=0;i<n;i++){const x=C+u*half(t)+i,y=SY+r(TL*t)-(i>>1),q=at(x,y);if(q)P(x,y,sh(q,-.13))}});
  if(M>1&&kit!=="hoodie"&&kit!=="tux")for(let i=0;i<chest*.7;i++){const y=SY+r(TL*.34)+(i<2?1:0);[-1,1].forEach(s=>{const x=C+s*(1.5+i),q=at(x,y);if(q)P(x,y,sh(q,-.16))})}
  if(back){if(kit==="hoodie"){for(let j=0;j<9;j++)span(SY-1+j,(7-Math.abs(j-2)*.7)*Math.max(.8,NW/3.6),sh(B1,j>6?-.3:-.08))}else for(let i=-4;i<4;i++)P(C+i,SY,kit==="tank"||kit==="tux"?B1:B2);return}
  const V=(n,h,rim)=>{for(let j=0;j<n;j++){const w=h*(1-j/n);for(let x=r(C-w);x<r(C+w);x++)P(x,SY+j,j<2?sh(sk,-.2):sk);if(rim){P(r(C-w)-1,SY+j,rim);P(r(C+w),SY+j,rim)}}if(rim)box(C-1,SY+n,2,1,rim)};
  const nw=Math.max(4,NW+.6);
  if(["number","stripe","hoops","sash","gold","sleeves"].includes(kit))V(6,nw,B2);
  if(kit==="tank"){V(6,nw,B2);for(let j=0;j<8;j++){const h=chest*(.5+.02*j);P(r(C-h)-1,SY+j,B2);P(r(C+h),SY+j,B2)}}
  if(kit==="plain"){for(let j=0;j<3;j++)for(let x=r(C-nw+j);x<r(C+nw-j);x++)P(x,SY+j,j<2?sh(sk,-.2):B2)}
  if(kit==="flannel"){V(7,nw,sh(B1,.2));for(let j=8;j<TL;j++)P(C,SY+j,sh(B1,-.4));for(let j=10;j<TL;j+=4)P(C+1,SY+j,"#f4f6ee")}
  if(kit==="hoodie"){for(let j=-3;j<5;j++)span(SY+j,Math.min(chest*.8,nw+4-Math.abs(j)*.6),sh(B1,-.1));for(let j=-3;j<3;j++)span(SY+j,nw-1-Math.max(0,j),sh(B1,-.45));[-3,3].forEach(x=>{for(let j=4;j<11;j++)P(C+x,SY+j,j>9?B2:"#f4f6ee")});const pw=r(waist*.62),py=SY+r(TL*.62);for(let j=0;j<TL*.26;j++){P(C-pw+Math.max(0,3-j),py+j,sh(B1,-.35));P(C+pw-1-Math.max(0,3-j),py+j,sh(B1,-.35))}box(C-pw+3,py,pw*2-6,1,sh(B1,-.35))}
  if(kit==="varsity"){for(let j=0;j<4;j++){span(SY+j-1,nw+1.5-j*.4,j%2?B2:sh(B2,-.2));span(SY+j-1,nw-1-j,sh(sk,-.2))}for(let j=4;j<TL-2;j++)P(C,SY+j,sh(B1,-.45));for(let j=6;j<TL-3;j+=4)P(C+1,SY+j,"#f4f6ee");const x=r(C-chest*.72),y=SY+r(TL*.28);box(x,y,5,6,(i,j)=>j===0||j===5||i===0?B2:null)}
  if(kit==="tux"){for(let j=0;j<TL*.72;j++){const w=5.4*(1-j/(TL*.8));for(let x=r(C-w);x<r(C+w);x++)P(x,SY+j,x<C-w+1?"#d9dce4":"#f7f8fb");P(r(C-w)-1,SY+j,sh(B1,.16));P(r(C-w)-2,SY+j,sh(B1,.1));P(r(C+w),SY+j,sh(B1,.16));P(r(C+w)+1,SY+j,sh(B1,.1))}box(C-4,SY+1,3,4,B2);box(C+1,SY+1,3,4,sh(B2,-.15));box(C-1,SY+2,2,2,sh(B2,-.3));for(let j=8;j<TL*.6;j+=3)P(C,SY+j,"#23273a");box(C-chest*.7,SY+r(TL*.3),3,2,c1);for(let j=r(TL*.72);j<TL;j++)P(C,SY+j,sh(B1,-.5))}
  if(kit==="staff"){for(let j=0;j<4;j++)span(SY+j,nw-j,sh(sk,-.12));for(let j=5;j<TL+1;j++)span(SY+j,chest*.62+(j>9?1.5:0),c2);[-1,1].forEach(s=>{for(let j=0;j<6;j++)P(C+s*(chest*.62-1),SY+j,sh(c2,-.15))});box(C-4,SY+r(TL*.6),8,5,(i,j)=>j===0||i===0||i===7||j===4?sh(c2,-.35):null)}};
 // Numbers are drawn for the eye, so they are never mirrored.
 const digits=()=>{if(p.staff||["tux","hoodie","flannel"].includes(kit)||!back&&!["number","gold","tank"].includes(kit)||back&&L.back==="pack")return;const s=String(L.num),z=TL>=18&&half(.5)*2>=(s.length>1?16:9)?2:1,w=(s.length*4-1)*z,y=SY+r(TL*(back?.3:.38)),k=kit==="gold"?"#7a5200":B2,cells=[];[...s].forEach((ch,n)=>[...DIG[+ch]].forEach((b,i)=>{if(b==="1")for(let j=0;j<z*z;j++)cells.push([r(C-w/2)+(n*4+i%3)*z+j%z,y+(i/3|0)*z+(j/z|0)])}));
  const mir=x=>flip?FW-1-x:x;if(z>1)cells.forEach(([x,yy])=>P(mir(x+1),yy+1,sh(B1,-.45)));cells.forEach(([x,yy])=>P(mir(x),yy,k))};
 /* what goes on the back */
 const cape=()=>{const n=FY-SY-(sit?18:9),w=chest+AW*.75;for(let j=0;j<n;j++){const t=j/n;span(SY+1+j,back?mixn(chest*.8,w+3,t*2.4):w+1+t*4,(dx)=>{const f=((r(dx+t*3)%7)+7)%7;return j>n-3?K2:f===0?sh(K1,-.28):f===1?sh(K1,-.14):K1},C,back?0:-.4)}if(back)box(C-5,SY,10,2,K2)};
 const wings=()=>{[-1,1].forEach(s=>{for(let f=0;f<5;f++){const n=17-f*2.4;for(let i=0;i<n;i++){const x=C+s*(chest*.4+i*1.15+3),y=SY+3+f*4-Math.sin(i/n*2.2)*9+(i>n-3?2:0);box(x,y,2,5-(f>3?1:0),(a1,j)=>L.backc!=="auto"?(j>3?sh(K1,-.25):j===0?sh(K1,.3):K1):j>3?"#b9c3d8":j===0?"#ffffff":"#eef2f9")}}})};
 const pack=()=>{if(back){const w=r(cl(chest*.82,6,13)),h=r(TL*.86);for(let j=0;j<h;j++)span(SY+2+j,j<2||j>h-2?w-1.5:w,K1);for(let j=0;j<h*.36;j++)span(SY+2+r(h*.54)+j,w*.68,sh(K1,-.16));box(C-w*.68,SY+2+r(h*.54),r(w*1.36),1,K2);box(C-w+1,SY+2+r(h*.3),w*2-2,1,sh(K1,-.35));box(C-2,SY,4,2,sh(K1,-.35))}else[-1,1].forEach(s=>{for(let j=0;j<TL*.7;j++)box(C+s*(chest*.62)-1,SY+j,2,1,(i)=>i?sh(K1,-.35):sh(K1,-.1))})};
 /* hair */
 const long=L.style==="long"||L.style==="locs",HS={buzz:[0,0,-.4,.02,.86],short:[1,2,-.32,.14,.83],spiky:[1.4,2,-.3,.16,.83],curls:[2.6,3.4,-.24,.22,.8],afro:[7,8,-.32,.42,.88],long:[1.8,2,-.4,9,.78],bob:[2.6,2,-.2,.92,.76],pony:[.8,1,-.42,.08,.86],bun:[.8,1,-.42,.08,.86],mohawk:[0,0,-.42,.02,.88],locs:[2.2,2.4,-.3,9,.78]}[L.style];
 const gloss=(u,v,q,x,y)=>{let l=-(u*.62+v*.6);if(L.style==="curls"||L.style==="afro"){const t=(x*5+y*3+((x*y)>>2))%7;l+=t===0?-.5:t===3?.32:0}else if(L.style==="locs"){if(((x%4)+4)%4===0)l-=.6;else if(y%5===0)l-=.22}else{if((x*7+(y>>3)*5)%9===0)l-=.3;if(v>-.72&&v<-.5&&u<.35&&u>-.75)l+=.3}return tone4(q,l,1.35)};
 const hairAt=()=>{if(!HS)return;let[xx,yy,line,side,sw]=HS;const big=L.style==="afro"||L.style==="curls";xx*=k;yy*=k;if(covers){yy=0;xx=big?xx*.7:Math.min(xx,1)}
  const q=L.style==="buzz"||L.style==="mohawk"?blend(hr,sk,.3):hr,end=long?chin+r(HH*(L.style==="long"?.42:.3)):top+r((back?Math.max(side,.7):side)*HH/2+HH/2),y0=r(top-yy);
  for(let y=y0;y<=end;y++){const v=nyOf(y),n=(y-mid)/(mid-y0),H=(n<0?(rx+xx)*(L.style==="afro"?Math.sqrt(Math.max(0,1-n*n)):Math.max(se(n),skull(y)/(rx+xx))):long||L.style==="bob"||big?(rx+xx)*(long?1-.1*Math.max(0,n)/(1+HH*.012)-(y>end-5?(y-end+5)*.035:0):1)*(big?Math.sqrt(Math.max(0,1-n*n*.55)):1):Math.min(rx,skull(y)+.6)+xx*.6);
   if(covers&&y<by-1)continue;
   for(let x=r(C-H);x<=r(C+H)-1;x++){const u=(x+.5-C-fs)/rx,uu=(x+.5-C)/rx;
    if(!back){let ln=line;if(L.style==="short")ln-=.2*Math.cos((u+.35)*2.4)-.1;if(L.style==="spiky")ln+=[0,.12,.22,.1][((x%4)+4)%4]-.06;if(L.style==="long")ln+=Math.abs(u+.12)*.5-.18;if(L.style==="pony"||L.style==="bun")ln+=u*u*.3-.08;if(L.style==="curls")ln+=((x>>1)%2)*.1;
     const edge=sw+(v>0?.04:0);if(v>ln&&u>-edge&&u<edge-.06)continue}
    if(!long&&L.style!=="bob"&&v>side&&!back)continue;
    if((L.style==="curls"||L.style==="afro")&&(x===r(C-H)||x===r(C+H)-1)&&y%3===0)continue;
    P(x,y,gloss(uu,Math.min(1,v),q,x,y))}}
  if(covers)return L.style==="pony"?tail():0;
  if(L.style==="spiky")for(let x=r(C-rx*.92);x<C+rx*.92;x++){const u=(x-C)/rx,h=[1,3,5,6,4,2][(((x-r(C))%6)+6)%6]*k*(1-u*u*.6),b=r(mid-(mid-y0)*se(0)*Math.pow(1-Math.pow(Math.abs(u)*rx/(rx+xx),2.4),1/2.4));for(let j=0;j<h;j++)P(x-(j>2?1:0),b-j,tone4(hr,j>h-2?.7:-u*.6+.1,1.3))}
  if(L.style==="mohawk"){const h=r(9*k);for(let y=r(top-h);y<(back?mid+HH*.2:top+HH*.3);y++)for(let x=r(C+fs-rx*.2);x<r(C+fs+rx*.2);x++){if(y<top-h+2&&(x+y)%3===0)continue;P(x,y,tone4(hr,-(x-C-fs)/(rx*.3)*.6+(y%4===0?-.3:0),1.3))}}
  if(L.style==="bun"){const R0=r(5*k);for(let y=-R0;y<=R0;y++)for(let x=-R0;x<=R0;x++)if(x*x+y*y<=R0*R0+1)P(C+x,top-R0*.55+y,tone4(hr,-(x*.6+y*.6)/R0+((x+y)%4===0?-.25:0),1.3));if(!back)box(C-R0*.7,top+R0*.4,r(R0*1.4),1,sh(hr,-.35))}
  if(L.style==="pony")tail()};
 const tail=()=>{const n=r(HH*.95);for(let j=0;j<n;j++){const t=j/n,h=(1.6+Math.sin(t*2.6)*2.4)*k,x=back?C+Math.sin(t*3)*1.5:C-rx-1.5*k-Math.sin(t*2)*2*k,y=r(top+HH*.3)+j;for(let i=r(x-h);i<x+h;i++)if(back||!at(i,y))P(i,y,tone4(hr,-(i-x)/h*.7+(i%3===0?-.25:0),1.3))}box(back?C-2*k:C-rx-2*k,r(top+HH*.3),r(3.4*k),2,c2)};
 /* the head */
 const skin=(x,y)=>{const u=(x+.5-C)/Math.max(1,skull(y)),v=nyOf(y);return u>.8?sh(sk,-.2):u>.6&&v>-.2?sh(sk,-.1):v>.86?sh(sk,-.12):u<-.45&&v<.1?sh(sk,.1):sk};
 const head=()=>{
  const eH=cl(6+r(Z.ears*1.1),0,13),eW=cl(2.4+Z.ears*.55,0,6),ear=s=>{if(eH<2||hat==="helmet"||long||L.style==="bob"||L.style==="afro")return;const near=back||s<0;for(let j=0;j<eH;j++){const w=eW*(j===0||j===eH-1?.6:1)*(near?1:.6);for(let i=0;i<w+1.5;i++){const x=C+s*(skull(ey+j)-1.5+i);P(x,ey-1+j,i>w*.6||j>eH-3?sh(sk,-.14):sk)}if(near&&!back&&j>1&&j<eH-2)P(C+s*(skull(ey+j)-.5),ey-1+j,sh(sk,-.32))}
   if(L.ears==="hoops")[[0,0],[-1,1],[1,1],[-1,2],[1,2],[0,3]].forEach(([x,y])=>P(C+s*(skull(ey+eH)+.6)+x,ey-1+eH+y,L.earsc==="auto"?"#f5c744":A1))};
  ear(1);
  for(let y=top;y<=chin;y++){const h=skull(y);for(let x=r(C-h);x<=r(C+h)-1;x++){let q=skin(x,y);const u=(x+.5-C-fs)/rx;
   if(!back&&L.paint==="halves")q=tone4(u<0?W1:W2,-((x+.5-C)/rx*.62+nyOf(y)*.5));if(!back&&L.paint==="band"&&y>=ey-1&&y<=ey+eh)q=tone4(y===ey-1||y===ey+eh?W2:W1,-(u*.6));
   P(x,y,q)}}
  ear(-1);if(back)ear(1);
  if(!back)face();
  hairAt();if(!back)glasses();hats();phones()};
 const face=()=>{
  const eye=EY[L.eyec],brow=L.browc==="auto"?sh(hr,-.38):HR[L.browc],happy=e==="Cheer"||e==="Wave"||e==="Shoot",shut=blink||e==="Groan",und=q=>L.paint==="halves"?sh(q,-.3):sh(sk,-.24);
  // soft cheek and socket shade
  if(L.paint!=="halves"){[ex0,ex1].forEach(x=>{for(let i=0;i<ew;i++)P(x+i,ey+eh,sh(sk,-.09))})}
  // beard, under the mouth and nose
  const F=(x,y)=>{const h=skull(y);return x>=r(C-h)&&x<=r(C+h)-1&&y<=chin},hairy=(x,y,q)=>{if(F(x,y))P(x,y,tone4(q,-((x-C)/rx*.5+nyOf(y)*.25)+((x*3+y*5)%7===0?-.35:0),1.1))},m=L.beard;
  if(m!=="none")for(let y=ey;y<=chin;y++)for(let x=r(C-rx);x<C+rx;x++){const u=Math.abs((x+.5-C-fs*.5)/rx),v=nyOf(y),full=v>.52-.62*cl((u-.42)/.42,0,1);
   if(m==="stubble"&&full&&F(x,y))P(x,y,blend(at(x,y)||sk,bh,.3));if((m==="beard"||m==="big")&&full)hairy(x,y,bh);if(m==="goatee"&&u<.34&&y>=my-1)hairy(x,y,bh)}
  if(["mustache","goatee","beard","big"].includes(m)){const n=mw/2+2;for(let i=-n;i<n;i++){const d=Math.abs(i)>n-2?1:0;P(C+fs+i,my-2+d,sh(bh,.06));P(C+fs+i,my-1+d,sh(bh,-.18))}}
  if(m==="big"){const n=r(HH*.42);for(let j=0;j<n;j++)span(chin+1+j,skull(chin-1)*(1.05-j/n*.8),dx=>((r(dx)%3)+3)%3===0?sh(bh,-.2):bh)}
  if(L.paint==="stripes")[ex0,ex1].forEach(x=>{box(x-1,ey+eh+1,ew+2,2,W1);box(x-1,ey+eh+3,ew+2,1,W2)});
  // nose
  const ns=L.nosesh,nh=cl(3+r(Z.nose*.6)+(ns==="button"?-2:ns==="straight"||ns==="pointed"?1:0),1,8),nw=cl(2+r(Z.nose*.4)+(ns==="wide"?2:0),1,7),nx=C+fs+(nw>2?-1:0)-(nw>4?1:0),ny=ey+Math.max(1,eh-2)+(ns==="button"?1:0);
  if(ns!=="none"){for(let j=0;j<nh;j++){const w=ns==="wide"&&j<nh-2?2:nw,o=ns==="wide"&&j<nh-2?1:0;P(nx-1+o,ny+j,L.paint==="halves"?sh(W1,.12):sh(sk,.12));P(nx+o+w-1,ny+j,und(W2))}for(let i=0;i<nw;i++)P(nx+i,ny+nh,und(W2));if(nw>3)P(nx-1,ny+nh,und(W1));if(ns==="pointed"){P(nx+nw,ny+nh-1,und(W2));P(nx+nw,ny+nh-2,L.paint==="halves"?W2:sh(sk,.12))}}
  // eyes: one solid colour under a dark lid, in the chosen shape
  const es=L.eyesh;[ex0,ex1].forEach((x0,n)=>{const out=n?1:-1;let w=ew,h=eh,x=x0,y=ey;
   if(happy){for(let i=-1;i<=ew;i++)P(x+i,ey+(i<0||i===ew?2:1),INK);return}
   if(shut){box(x,ey+r(eh/2),ew,1,INK);if(e==="Groan")P(x+(n?-1:ew),ey+r(eh/2)-1,INK);return}
   if(es==="tall"){w=Math.max(2,ew-1);h=eh+2;y--}if(es==="wide"){w=ew+2;h=Math.max(2,eh-1);if(!n)x-=2;y++}if(es==="round"){w=ew+1;h=eh+1;if(!n)x--}if(es==="sleepy"){h=Math.max(2,Math.ceil(eh*.55));y+=eh-h}if(es==="dots"){w=Math.max(2,ew-1);h=Math.max(2,eh-2);y++}
   const X=n?x+w-1:x,I=n?x:x+w-1;
   box(x,y,w,h,(i,j)=>es==="dots"?sh(eye,-.25):es==="round"&&(i===0||i===w-1)&&(j===0||j===h-1)?null:j===0?INK:j>h-2?sh(eye,.12):eye);
   if(es==="dots"||es==="tall"&&w<3)return;
   if(es==="round"){for(let i=1;i<w-1;i++)P(x+i,y,INK);return}
   if(es==="sleepy"){box(x-1,y,w+2,1,INK);box(x,y-1,w,1,L.paint==="halves"?null:sh(sk,-.2));return}
   if(es==="sharp"){P(X+out,y-1,INK);P(X,y-1,INK);P(X+out,y,INK);P(I,y,L.paint==="halves"?W1:sk);P(I,y+1,INK);P(X,y+h-1,L.paint==="halves"?null:sk);return}
   P(X+out,y,INK);if(es==="lashes"){P(X+out*2,y-1,INK);P(X+out,y+2,INK);P(X,y-1,INK);P(X+out,y-2,INK)}});
  const bs=L.browsh,bt=bs==="none"||Z.brow<=-4?0:Z.brow<=1?1:Z.brow<=3?2:3;for(let t=0;t<bt;t++)[ex0,ex1].forEach((x,n)=>{for(let i=-1;i<=ew;i++){const q=(n?i+1:ew-i)/(ew+1),d=e==="Groan"||bs==="worried"?(q<.34?-1:q>.7?1:0):bs==="angry"?(q<.34?1:q>.7?-1:0):bs==="arched"?(q>.3&&q<.8?-1:0):bs==="classic"?(q>.9?1:0):0;P(x+i,ey-3-t+d-(happy?1:0),brow)}});
  // mouth
  const ms=L.mouthsh,own=L.mouthc!=="auto",lip=own?PAL[L.mouthc]:L.paint==="halves"?INK:sh(sk,-.5),mx=r(C+fs-mw/2),line=(x,y,w,q=lip)=>box(x,y,w,1,q);
  const teeth=()=>{line(mx-1,my-1,mw+2,"#ffffff");box(mx-1,my,mw+2,2,"#8f2430");line(mx,my+2,mw,"#c8505a");if(own){line(mx-1,my-2,mw+2);line(mx,my+3,mw)}};
  if(happy||ms==="open"&&e!=="Groan")teeth();else if(e==="Groan"||ms==="frown"){const q=own||ms==="frown"?lip:"#5a2028";line(mx,my,mw,q);P(mx-1,my+1,q);P(mx+mw,my+1,q)}
  else if(ms==="smile"||ms==="tongue"){line(mx,my,mw);P(mx-1,my-1,lip);P(mx+mw,my-1,lip);if(ms==="tongue")box(mx+(mw>>1),my+1,Math.max(2,mw>>1),3,(i,j)=>j===2&&i===0?null:j===0?"#b83a52":"#e8687e")}
  else if(ms==="grin"){line(mx-1,my-1,mw+2);box(mx-1,my,mw+2,2,(i,j)=>i===0||i===mw+1?lip:j&&i%2?"#d9dce4":"#ffffff");line(mx,my+2,mw)}
  else if(ms==="lips"){const q=own?lip:blend(sk,"#a83248",.55);line(mx+1,my-1,Math.max(1,mw-2),sh(q,-.12));line(mx,my,mw,sh(q,-.45));line(mx,my+1,mw,q);if(mw>3)line(mx+1,my+2,mw-2,sh(q,.1))}
  else{line(mx,my,mw);if(ms==="smirk"&&mw>2)P(mx+mw,my-1,own?lip:sh(sk,-.42));if(m==="none"&&L.paint!=="halves")line(mx+1,my+1,Math.max(1,mw-2),sh(sk,-.13))}};
 const glasses=()=>{const t=L.eyew;if(t==="none")return;const y=ey-1,h=Math.max(5,eh+2),w=ew+4;let xa=ex0-2,xb=ex1-2;if(xb<xa+w+1){const d=xa+w+1-xb;xa-=Math.ceil(d/2);xb+=Math.floor(d/2)}
  const FR=L.eyewc!=="auto"?pick(L.eyewc):t==="aviators"?"#d9a934":t==="round"?"#8a5a2c":"#1d2029",GC=L.eyewc==="auto"?null:pick(L.eyewc),arm=()=>{for(let x=r(C-skull(y+1));x<xa;x++)P(x,y+1,FR)};arm();
  if(t==="wrap"){const x1=xb+w;for(let j=0;j<h;j++)for(let x=xa;x<x1;x++){if((j===h-1)&&(x<xa+2||x>x1-3||Math.abs(x-(xa+x1)/2)<2))continue;const g=j/h;P(x,y+j,j===0?"#f4f6ee":(x-j)%11===3?"#ffe9a8":GC?sh(GC,g<.35?.2:g<.7?-.1:-.4):g<.35?"#ff8a3c":g<.7?"#e0407a":"#7a2fa0")}return}
  [xa,xb].forEach(x=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){const cor=(i===0||i===w-1)&&(j===0||j===h-1),edge=i===0||i===w-1||j===0||j===h-1;
    if(t==="round"&&cor||t==="aviators"&&(j===h-1&&(i<2||i>w-3)||cor&&j)||t==="shades"&&cor&&j)continue;
    if(t==="shades"){P(x+i,y+j,GC?(j===0?GC:edge?sh(GC,-.3):i+j===3||i+j===4?sh(GC,.4):sh(GC,-.62)):j===0?"#2c303c":edge?"#0e1016":i+j===3||i+j===4?"#6f84b8":j<3?"#232838":"#161923");continue}
    if(t==="aviators"){P(x+i,y+j,edge||(j===h-2&&(i<1||i>w-2))?FR:i+j===3?"#f0d9a0":j<h*.45?"#3a3224":"#8a6430");continue}
    if(edge)P(x+i,y+j,FR);else{const q=at(x+i,y+j);if(q&&i+j===3)P(x+i,y+j,blend(q,"#ffffff",.6));else if(q)P(x+i,y+j,blend(q,"#dcecff",.18))}}});
  for(let x=xa+w;x<xb;x++)P(x,y+1,FR)};
 /* hats */
 const dome=(K,ext,ey2,y1,f)=>{const y0=r(top-ey2);for(let y=y0;y<=y1;y++){const n=(y-mid)/(mid-y0),H=(rx+ext)*se(n);for(let x=r(C-H);x<=r(C+H)-1;x++){const u=(x+.5-C)/rx,q=f?f(x,y,u):K;if(q)P(x,y,tone4(q,-(u*.62+(y-mid)/(mid-y0)*.62)-.16,1.15))}}return y0};
 const bill=(K)=>{const n=Math.max(3,r(4*k)),R=C+rx;for(let j=0;j<n;j++){const x0=C-rx*(.42-.12*j/n*2),x1=R+(j===0?2:j<n-1?6:4)*k;for(let x=r(x0);x<x1;x++)P(x,by-1+j,j===n-1?sh(K,-.45):tone4(K,j===0?.7:(R-x)/rx*.3-.1))}};
 const hats=()=>{const t=hat;if(t==="none")return;const seam=sh(H1,-.24);
  if(t==="cap"){const y0=dome(H1,1.2*k,2*k,by,(x,y,u)=>{const v=(y-top)/(by-top);return Math.abs(u-(back?0:.2)*(.4+v))<.05||Math.abs(u+(.62*v+.1))<.045?seam:H1});box(C-1.5*k+fs*.4,y0-1,r(3*k),1,H2);
   if(back){const w=r(4.4*k);for(let j=0;j<4*k;j++)for(let i=-w;i<w;i++)if(j>Math.abs(i)*.8-1)P(C+i,by-r(4*k)+j,L.style==="none"||L.style==="bald"?sk:hr);box(C-w,by,w*2,1,H2)}
   else{const w=r(5*k),h=r(5*k),x=r(C+rx*.26-w/2+1),y=by-h-1;box(x,y,w,h,(i,j)=>(i===0||i===w-1)&&(j===0||j===h-1)?null:i>0&&i<w-1&&j>0&&j<h-1&&(i+j)%2===0?sh(H2,-.12):H2);bill(H2)}}
  if(t==="backwards"){dome(H1,1.2*k,2*k,by,(x,y,u)=>Math.abs(Math.abs(u)-.5*(y-top)/(by-top)-.06)<.045?seam:H1);
   if(back){const n=r(6*k);for(let j=0;j<n;j++)span(by-1+j,rx*(.86-.03*j*j/k/3),j===n-1?sh(H2,-.4):H2,C,j<2?.5:0)}
   else{const w=4.6*k;for(let j=0;j<=5*k;j++){const h=w*Math.sqrt(Math.max(0,1-Math.pow(1-j/(5*k),2)));for(let x=r(C+fs-h);x<C+fs+h;x++)P(x,by-r(5*k)+j,HS?gloss((x-C)/rx,-.4,hr,x,by):sh(sk,-.08))}box(C+fs-w-1,by-1,r(w*2)+2,2,(i,j)=>j?sh(H2,-.25):H2);for(let j=0;j<3*k;j++)for(let i=0;i<5*k-j;i++){const x=C-rx-i-.5;if(!at(x,by+j))P(x,by+j,j>1.6*k?sh(H2,-.4):H2)}}}
  if(t==="beanie"){const y0=dome(H1,1.6*k,3*k,by,(x)=>((x%3)+3)%3===0?sh(H1,-.18):H1);for(let y=r(by-4*k);y<=by+1;y++)span(y,Math.max(skull(y),rx*.96)+2*k,dx=>((r(dx)%3)+3)%3===0?sh(H2,-.25):H2);const R0=3.8*k;for(let y=-R0;y<=R0;y++)for(let x=-R0;x<=R0;x++)if(x*x+y*y<R0*R0+.5)P(C+x,y0-R0*.6+y,tone4(H2,-(x+y)/R0*.6+((r(x)*3+r(y)*5)%4===0?-.4:0),1.2))}
  if(t==="headband"){for(let j=0;j<Math.max(3,4*k);j++){const y=by-r(3*k)+j;span(y,skull(y)+(L.style==="afro"?1:1.4),j===r(2*k)-1?H2:H1)}if(back){box(C-2,by-2,4,4,H2);for(let j=0;j<7*k;j++){P(C-2-j*.3,by+2+j,H1);P(C+2+j*.3,by+2+j,H1);P(C-1-j*.3,by+2+j,H1);P(C+1+j*.3,by+2+j,sh(H1,-.2))}}}
  if(t==="visor"){for(let j=0;j<Math.max(3,4*k);j++){const y=by-r(3*k)+j;span(y,skull(y)+1.4,H1)}if(!back)bill(H2);else box(C-3*k,by-r(2*k),r(6*k),2,H2)}
  if(t==="bucket"){const y0=r(top-3*k);for(let y=y0;y<by-1;y++){const q=(y-y0)/(by-y0);span(y,rx*(y===y0?.7:.84+.2*q),y>by-r(5*k)&&y<by-r(2*k)?H2:H1,C,.12-q*.2)}const n=Math.max(4,r(5*k));for(let j=0;j<n;j++)span(by-2+j,rx+(1.6+j*1.05)*k,dx=>j===n-1?sh(H1,-.42):j===1&&(r(dx)&1)?sh(H1,-.2):H1,C,j<2?.3:-.05)}
  if(t==="cowboy"){const y0=r(top-8*k),y1=by-r(2*k),Wb=rx+10*k;for(let y=y0;y<y1;y++){const q=(y-y0)/(y1-y0);span(y,rx*(.62+.3*Math.min(1,q*1.6)),(dx,u)=>q<.24&&Math.abs(u)<.34-q?null:y>=y1-r(3.4*k)?(H1===c2?c1:PLAIN_HAT.cowboy===H1?"#5a3218":H2):Math.abs(u+.05)<.1&&q<.6?sh(H1,-.22):Math.abs(Math.abs(u)-.6)<.07&&q<.7?sh(H1,-.14):H1)}
   for(let x=r(C-Wb);x<C+Wb;x++){const u=Math.abs(x+.5-C)/Wb,lift=Math.pow(u,2.6)*6*k,n=Math.max(2,r((1-u*.55)*4*k));for(let j=0;j<n;j++)P(x,y1-lift+j,j===n-1?sh(H1,-.45):tone4(H1,j===0?.7:-(x-C)/Wb*.5-.08))}}
  if(t==="hardhat"){const y0=dome(H1,2*k,3.4*k,by-1,(x,y,u)=>Math.abs(Math.abs(u-(back?0:.12))-.42)<.05?sh(H1,-.2):H1);for(let y=y0-1;y<by-2;y++)box(C-1.5*k+(back?0:fs),y,r(3*k),1,i=>i===0?sh(H1,.35):i>2*k?sh(H1,-.16):sh(H1,.12));const R=rx+3.4*k;for(let j=0;j<Math.max(2,r(2.6*k));j++)for(let x=r(C-R);x<C+R+(back?0:3*k);x++)P(x,by-1+j,j?sh(H1,-.4):sh(H1,.18));if(!back)box(C+rx*.3,by-r(6*k),r(4*k),r(4*k),c1)}
  if(t==="tophat"){const y0=r(top-15*k),y1=by-r(2*k);for(let y=y0;y<y1;y++){const q=(y-y0)/(y1-y0);span(y,rx*(.86-.1*Math.sin(q*Math.PI)),(dx,u)=>y>y1-r(5*k)?(H1===c1?c2:c1):Math.abs(u+.55)<.08?sh(H1,.22):H1)}const R=rx+6*k;for(let x=r(C-R);x<C+R;x++){const u=Math.abs(x+.5-C)/R,l=r(Math.pow(u,5)*2*k);for(let j=0;j<Math.max(2,r(3*k));j++)P(x,y1+j-l,j===0?sh(H1,.2):j>1.6*k?sh(H1,-.4):H1)}}
  if(t==="crown"){const y1=by-r(1*k),y0=y1-r(5*k),R=y=>Math.max(skull(y),rx*.9)+1;for(let y=y0;y<=y1;y++)span(y,R(y1),y===y1||y===y0?sh(H1,-.22):H1,C,.05,1.3);const w=R(y1);for(let i=-1;i<=1;i++){const x=C+i*w*.64,h=r((i?6.5:9)*k),b=w*.36;for(let j=0;j<h;j++){const n=(1-j/h)*b;for(let q=-n;q<n;q++)P(x+q,y0-j,tone4(H1,-(x+q-C)/w*.7,1.3))}box(x-1.5*k,y0-h-1.5*k,r(3*k),r(2.6*k),i?"#3f8fe0":"#e0394a")}for(let i=-1;i<=1;i++)box(C+fs+i*w*.5-1,y0+r(2*k),r(2.6*k),r(2.4*k),i?"#3f8fe0":"#e0394a")}
  if(t==="helmet"){const y0=r(top-3*k),y1=back?r(top+HH*.9):r(top+HH*.8);for(let y=y0;y<=y1;y++){const n=(y-mid)/(mid-y0),H=(rx+3*k)*(n<0?se(n):1-Math.pow(n/1.3,4)*.3);for(let x=r(C-H);x<=r(C+H)-1;x++){const u=(x+.5-C-fs)/rx;if(!back&&y>by-1&&u>-.66+(y>my-3?.1:0)&&u<.96)continue;P(x,y,tone4(Math.abs(x+.5-C-fs*.8)<1.8*k&&(back||y<by)?H2:H1,-((x-C)/rx*.6+n*.55)+.02,1.3))}}
   if(!back){box(C-rx*.86,ey+1,r(2.4*k),r(3*k),sh(H1,-.55));for(let x=r(C+fs-rx*.7);x<C+fs+rx*.98;x++)P(x,by-1,sh(H1,-.4));const g1="#e6eaf0",g2="#8f98a8",xa=C-rx*.7,xb=C+rx+2*k,ya=Math.max(ey+eh+1,my-r(3*k)),yb=Math.max(ya+r(4*k),chin-r(1.5*k)),bow=x=>r(Math.sin((x-xa)/(xb-xa)*Math.PI)*1.6*k);[ya,yb].forEach(y=>{for(let x=r(xa);x<xb;x++){P(x,y+bow(x),g1);P(x,y+1+bow(x),g2)}});[.28,.66].forEach(t=>{const x=r(xa+(xb-xa)*t);for(let y=ya;y<yb;y++){P(x,y+bow(x),g1);P(x+1,y+bow(x),g2)}});for(let y=ya;y<=yb+1;y++){P(xb-1,y,g1);P(xb,y,g2)}}}};
 const phones=()=>{if(L.ears!=="phones")return;const D="#2f3442",hi="#5b6478";
  if(covers&&hat!=="cap"&&hat!=="beanie"&&hat!=="backwards"||hat==="crown"){for(let i=-1;i<=1;i+=2)for(let j=0;j<6;j++)span(SY+j,2.6,j>1&&j<4?c2:A1,C+i*(NW+4));for(let i=-NW-3;i<NW+3;i++)box(C+i,SY-2+Math.abs(i)*.2,1,2,D);return}
  const cy=ey+2,ty=top-(HS&&!covers?HS[1]*k+(L.style==="spiky"?3*k:0):hat==="beanie"?3.5*k:3*k)-1,wx=Math.max(rx,skull(cy))+(HS&&!covers&&["afro","curls","bob"].includes(L.style)?HS[0]*k:1.6)+.5;
  for(let d=0;d<=180;d+=1){const q=d*Math.PI/180,x=C-Math.cos(q)*wx,y=cy-Math.pow(Math.sin(q),.72)*(cy-ty);P(x,y,d<110?hi:D);P(x,y-1,D)}
  [-1,1].forEach(s=>{const h=Math.max(8,r(10*k)),w=s>0&&!back?3.4*k:5*k;for(let j=0;j<h;j++){const cut=j===0||j===h-1?1:0;for(let i=cut;i<w-cut;i++)P(C+s*(wx-1.6*k+i),cy-h*.45+j,i<1.4*k?D:tone4(j>h*.3&&j<h*.7&&i>w*.45?c2:A1,s<0?.2:-.35))}})};
 /* around the neck */
 const neckwear=()=>{const t=L.neck,G0=L.neckc==="auto"?"#e6b030":N1,R=Math.max(NW+2.5,6);
  if(t==="chain"){if(back){box(C-R*.7,SY,r(R*1.4),1,G0);return}for(let i=-R;i<=R;i+=.5){const y=SY+1+8*Math.sqrt(Math.max(0,1-(i/R)*(i/R)));P(C+i,y+1,sh(B1,-.42));P(C+i,y,(r(i*2)&1)?sh(G0,.35):sh(G0,-.12))}box(C-3,SY+9,6,5,(i,j)=>(i===0||i===5)&&j>2?null:sh(B1,-.42));box(C-2,SY+9,4,4,(i,j)=>(i===0||i===3)&&(j===0||j===3)?null:i+j<3?sh(G0,.5):G0)}
  if(t==="medal"){if(back){box(C-R*.7,SY,r(R*1.4),2,N1);return}const n=r(TL*.5);for(let j=0;j<n;j++)[-1,1].forEach(s=>{const x=C+s*R*.8*(1-j/n);box(x-1,SY+j,3,1,i=>i===1?N2:N1)});for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++)if(x*x+y*y<18)P(C+x,SY+n+2+y,x*x+y*y>10?"#c98a1b":tone4("#f5c744",-(x+y)/6,1.4))}
  if(t==="scarf"){const h=7,y0=Math.min(SY-2,chin-1),w=Math.min(chest+1,Math.max(NW+4.5,8)),st=(x,y)=>(((r(x+y*.6)%8)+8)%8)<4?N1:N2;for(let j=0;j<h;j++)span(y0+j,w-(j===0||j===h-1?1.4:0),dx=>j===4&&dx<w*.4?sh(st(dx,j),-.3):st(dx,j),C,j<2?.25:j>4?-.25:0);if(!back){const n=r(TL*.62);for(let j=0;j<n;j++)for(let i=0;i<7;i++){const q=(j>>2)%2?N1:N2;if(j>n-3){if(i%2===0)P(C-w*.62+i,y0+h+j,N2);continue}P(C-w*.62+i,y0+h-1+j,i===6?sh(q,-.3):i===0?sh(q,.14):q)}for(let j=0;j<n;j++)P(C-w*.62+7,y0+h-1+j,sh(B1,-.4))}}};
 /* put it together */
 const both=e==="Cheer"||e==="Wave"||e==="Shoot",one=e==="High five"||e==="Raise a glass"||p.tray,sw=step?Math.cos(th):0,far=back?-1:1,sx=Math.max(chest+3,(chin>SY-AL*.6?rx+2.5*k:0))+AW/2;
 if(L.back==="wings")wings();if(L.back==="cape"&&!back)cape();
 if(!both&&!one&&e!=="Groan"&&step)down(far,back?-sw:sw,false);
 if(!sit)legs();else if(back){lap();if(!both&&!one&&e!=="Groan")satArm(-1,false)}
 if(long&&!back)for(let y=r(mid);y<chin+HH*(L.style==="long"?.4:.28);y++)span(y,rx*.96,sh(hr,-.3));
 for(let y=Math.min(chin-3,SY-1);y<SY+3;y++)span(y,NW,sh(sk,y<chin+3?-.34:-.18));
 if(M>1&&!["hoodie","tux"].includes(kit))for(let i=1;i<=Math.min(4,M);i++)span(SY-i,chest*.72-i*1.5,kit==="tank"?sk:B1);
 torso();digits();if(!back&&L.back==="pack")pack();if(sit&&!back)lap();
 if(!both&&e!=="Groan"){if(sit){satArm(-1,back);if(!one)satArm(1,false)}else if(one)down(-1,0,true);else if(step)down(-far,back?sw:-sw,true);else{down(-1,0,true);down(1,0,true)}}
 if(back&&L.back==="cape")cape();if(back&&L.back==="pack")pack();
 if(L.neck!=="scarf")neckwear();
 head();if(L.neck==="scarf")neckwear();
 const reach=SY-r(AL*.62);let hand=null;if(both){up(-1,reach,sx);hand=up(1,reach,sx)}else if(one)hand=up(1,p.tray?SY-r(AL*.3):reach,sx);else if(e==="Groan"){up(-1,ey+1,rx+AW*.3);up(1,ey+1,rx+AW*.3)}
 if(hand){const[x,y]=hand;
  if(e==="Raise a glass"){box(x-4,y-9,8,10,(i,j)=>j<3?(i+j)%4===0?"#e9dfc4":"#fff8e6":i===0?"#f2b04a":i>5?"#a85c1c":"#d98a2c");box(x+4,y-6,3,6,(i,j)=>i===2||j===0||j===5?"#fff1d0":null)}
  if(e==="Cheer"&&L.num%2){box(x-5,y-8,11,11,(i,j)=>(i===0||i===10)&&(j===0||j===10)?null:tone4(c1,(5-i)/7-.05));box(x-3,y-18,5,11,(i,j)=>j===0&&(i===0||i===4)?null:tone4(c1,(2-i)/3));box(x-2,y-5,6,5,(i,j)=>j===0||j===4||i===0?c2:null)}
  if(p.tray){for(let j=0;j<3;j++)span(y-2+j,j===1?10:8.5,j===0?"#e4e8ee":"#9aa3b2",x);box(x-7,y-10,5,8,(i,j)=>j<2?"#fff8e6":i>3?"#a85c1c":"#d98a2c");box(x+1,y-5,8,3,(i,j)=>j===0?(i%3?"#e6b84a":"#c8322f"):"#f4f6ee")}}
 out=bake(a,FW,FH,C,sit?HIP+11:FY,flip);out.head=[C-rx,top,C+rx,chin];out.hip=HIP;out.sy=SY;
 if(SP.size>400)SP.clear();SP.set(key,out);return out}
// Outline the cells in a dark shade of what they border, trim, and note where
// the feet are (fx, fy) so every fan stands on the same spot.
function bake(a,w,h,fx,fy,flip){
 const o=a.slice();let x0=w,y0=h,x1=0,y1=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!a[i]){const n=(y<h-1&&a[i+w])||(x&&a[i-1])||(x<w-1&&a[i+1])||(y&&a[i-w]);if(n)o[i]=w===FW?(n===INK?INK:sh(n,-.8)):INK}if(o[i]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
 const c=document.createElement("canvas");c.cw=x1-x0+1;c.ch=y1-y0+1;c.width=c.cw*CELL;c.height=c.ch*CELL;const q=c.getContext("2d");
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=o[y*w+x];if(k){q.fillStyle=k;q.fillRect((flip?x1-x:x-x0)*CELL,(y-y0)*CELL,CELL,CELL)}}
 c.x0=x0;c.y0=y0;c.fx=flip?x1+1-fx:fx-x0;c.fy=fy-y0;return c}
// Draw a baked figure with its feet at (x, y), s pixels to a cell.
const blit=(g,c,x,y,s)=>g.drawImage(c,x-c.fx*s,y-c.fy*s,c.cw*s,c.ch*s);
// Fit part of a figure, given in its own cells, into a square canvas.
function framed(cv,c,X0,Y0,X1,Y1){const n=cv.width,s=Math.max(1,Math.floor(n/Math.max(X1-X0,Y1-Y0)*2)/2),q=cv.getContext("2d");q.imageSmoothingEnabled=false;q.clearRect(0,0,n,cv.height);q.drawImage(c,Math.round(n/2-(X0+X1)/2*s+c.x0*s),Math.round(n/2-(Y0+Y1)/2*s+c.y0*s),c.cw*s,c.ch*s)}
// How far someone has walked, in tiles. Steps follow it, so feet never slide.
function gait(p){const d=p.gx==null?0:Math.hypot(p.x-p.gx,p.y-p.gy);if(d<.6)p.gait=(p.gait||0)+d;p.gx=p.x;p.gy=p.y;return p.gait||0}
function person(g,p,now){
 const[sx,sy]=iso(p.x,p.y),going=p.path.length||p.keyed,back=p.dir>1,flip=p.dir===1||p.dir===2,sit=p.seat?p.seat.bar?3:p.seat.sofa?2:1:0;
 const e=p.em&&now-p.em.t>=0&&now-p.em.t<1700?p.em.k:"",k=e?(now-p.em.t)/1700:0;
 const lift=sit?(p.seat.bar?15:p.seat.sofa?6:7):0,hop=e==="Cheer"&&!calm?Math.abs(Math.sin(k*9.4))*8:0,step=going&&!sit?1+(gait(p)*8/1.35|0)%8:0;gait(p);
 if(!(sit&&p.seat.sofa)){g.fillStyle="#0006";g.beginPath();g.ellipse(sx,sy,14,7,0,0,7);g.fill()}
 if(p===me){g.strokeStyle="#defa10";g.lineWidth=2;g.beginPath();g.ellipse(sx,sy,17,8.5,0,0,7);g.stroke()}
 const c=sprite(p,back,flip,sit,step,e,!e&&(now+p.ph*900)%4200<170);
 p.fig=[c.cw*PQ,c.fy*PQ];blit(g,c,sx,sy-lift-hop,PQ)}
// The room has no ceiling, so its light comes from a candle on each table.
const SHINE=new Map();
function shine(){let c=SHINE.get(mood);if(!c){c=document.createElement("canvas");c.width=c.height=104;const q=c.getContext("2d");q.scale(2,2);glow(q,26,26,26,MOODS[mood],.5);SHINE.set(mood,c)}return c}
function candle(g,t,now){const[x,y]=iso(t.x+1.62,t.y+.3,27),f=calm?0:Math.sin(now/170+t.x*9)*.5;g.globalCompositeOperation="lighter";g.drawImage(shine(),x-26,y-33,52,52);g.globalCompositeOperation="source-over";rr(g,x-3.5,y-9,7,9,1.5,"#f6dfb3aa");rr(g,x-2,y-5,4,5,1,"#fff3d6");g.fillStyle="#ffb64a";g.beginPath();g.ellipse(x,y-8+f*.4,1.6,3+f*.5,0,0,7);g.fill()}
/* ---------- Blitz, the house dog ---------- */
const DOGTOP=["............dd....","...........dbbbb..","b..........dbebbb.","bb.........dbbbbwn",".b.........rbwww..",".bbbbbbbbbbbrw....","..bbbbbbbbbbbw....","..bbbbbbbbbbww....","..bbwwwwwwbbb....."],DOGLEG=[["..bb......bb......","..bb......bb......","..ww......ww......"],["...bb....bb.......","....bb..bb........","....ww..ww........"],[".bb.......bb......",".bb........bb.....","ww..........ww...."]];
const DK={b:"#c98a4b",d:"#7a4a26",w:"#f6ead6",e:"#241c2c",n:"#241c2c",r:"#defa10"};
/* a pup you unlock keeps you company; the coat is the only difference */
const COAT={brown:{b:"#7a4a2c",d:"#4d2c1a",w:"#d9b48a"},gray:{b:"#8a94a6",d:"#535c6d",w:"#eef1f5"},golden:{b:"#f0bd3e",d:"#c98a1b",w:"#fff3c9"}};
let pup=null;
const dog={name:"Blitz",dog:1,x:7.2,y:4.3,dir:0,path:[],seat:null,ph:3};
function dogPic(f,flip,coat){const k="dog"+f+flip+(coat||"");const K=coat?{...DK,...COAT[coat],r:"#b4d62c"}:DK;let c=SP.get(k);if(c)return c;const a=new Array(SW*SH).fill(null);[...DOGTOP,...DOGLEG[f]].forEach((r,j)=>[...r].forEach((ch,i)=>{if(ch!=="."){const x=9+i;a[(30+j)*SW+(flip?SW-1-x:x)]=K[ch]}}));c=bake(a,SW,SH,18,42,false);SP.set(k,c);return c}
function drawDog(g,now,dog){const[sx,sy]=iso(dog.x,dog.y),go=dog.path.length,f=[0,1,0,2][go?(gait(dog)*4/.9|0)%4:0],wag=!go&&dog.love&&now-dog.love<2600&&!calm?Math.abs(Math.sin(now/90))*3:0;g.fillStyle="#0006";g.beginPath();g.ellipse(sx,sy,13,5.5,0,0,7);g.fill();blit(g,dogPic(f,dog.dir===1||dog.dir===2,dog.coat),sx,sy-wag-(f?1.2:0),PX)}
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
// A name never covers another fan or another name: it sits over the head, or
// under the feet or to a side when that spot is taken. Your fan and your name
// always win; a name in your way fades until you have passed.
let placed=[];
const hits=(a,b)=>a.x<b.x+b.w+3&&a.x+a.w+3>b.x&&a.y<b.y+b.h+3&&a.y+a.h+3>b.y;
const bodyBox=p=>{const[x,y]=iso(p.x,p.y),up=p.seat?(p.seat.bar?15:p.seat.sofa?6:7):0,[w,h]=p.fig||[30,66];return {x:x-w/2,y:y-up-h,w,h}};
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
function camera(){const p=JOINED?iso(me.x,me.y):iso(RW/2,RD/2),w=W*sc,h=H*sc;cx=w<=vw?(vw-w)/2:Math.max(vw-w,Math.min(0,vw/2-p[0]*sc));cy=h<=vh?(vh-h)/2:Math.max(vh-h,Math.min(0,vh/2-p[1]*sc));cx=Math.round(cx*dpr)/dpr;cy=Math.round(cy*dpr)/dpr}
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
const pets=()=>[...regulars.filter(p=>p.pal).map(p=>p.pal),...(pup&&JOINED?[pup]:[])];
function draw(now){
 if(dirty){dirty=false;PC.clear();const k=sc*dpr;bg.width=Math.ceil((W+2*MX)*k);bg.height=Math.ceil((H+2*MY)*k);const b=bg.getContext("2d");b.setTransform(k,0,0,k,MX*k,MY*k);still(b)}
 camera();g.setTransform(1,0,0,1,0,0);g.fillStyle="#070a0f";g.fillRect(0,0,cv.width,cv.height);g.drawImage(bg,Math.round((cx-MX*sc)*dpr),Math.round((cy-MY*sc)*dpr));g.setTransform(sc*dpr,0,0,sc*dpr,cx*dpr,cy*dpr);
 kitchenLive(g,now);screen(g);smallTv(g,now);bulbs(g,now);
 const o=[];SOLID.forEach(b=>o.push([b.x+b.y+(b.w+b.d)/2,()=>furn(g,b,now)]));[dog,...pets()].forEach(d=>o.push([depth(d),()=>drawDog(g,now,d)]));
 // Just under whoever sits on it, but still over the bar or table it stands in front of.
 SEATS.forEach(s=>s.sofa||o.push([depth(s)-.0001,()=>(!s.bar&&CHAIRS[inside().seat]||stool)(g,s)]));if(BACKS[inside().seat])SEATS.forEach(s=>s.z!=='bar'&&!s.sofa&&s.dir===3&&o.push([depth(s)+.0001,()=>BACKS[inside().seat](g,s)]));people.forEach(p=>o.push([depth(p),()=>person(g,p,now)]));if(me.seat)ORDERS.forEach(d=>{if(d.state!=='here')return;const q=setting(me.seat,d.drink),b=q.on;o.push([b.x+b.y+(b.w+b.d)/2+(d.drink?.0006:.0004),()=>dish(g,d,...iso(q.x,q.y,q.z))])});o.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
 flying(g,now);stroll(g,now);
 placed=[];const mb=bodyBox(me),mk=Math.max(1,.9/sc);g.font=S(11*mk,600);const mw=g.measureText(me.name).width+12*mk,mine=JOINED&&[mb,{x:mb.x+11-mw/2,y:mb.y-16*mk-2,w:mw,h:16*mk}];
 regulars.forEach(p=>nameTag(g,p,mine));if(JOINED)nameTag(g,me);const said=[];[...(JOINED?[me]:[]),...regulars].forEach(p=>sayBubble(g,p,now,said));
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
function leadersCard(){
  const box=el('section','lgBlock');box.append(label("Pick 'Em leaders"));
  if(!LEADERS.length)box.append(el('p','lgText',"No graded picks yet this season."));
  else{const o=el('ol','lgLeaders');LEADERS.slice(0,8).forEach(r=>{const li=el('li');li.append(r.pid?btn('lgName',r.name,()=>openProfile(r.pid)):el('b','lgName',r.name),el('span','',String(r.points)));o.append(li)});box.append(o)}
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
const chatWait=()=>{const quiet=Date.now()-wordAt;return quiet<120000?4000:quiet<600000?8000:12000};
function chatTick(){if(!JOINED||!LEADERBOARD_URL||chatBusy||Date.now()-chatAt<chatWait()||Date.now()-touchedAt>CHAT_REST)return;chatLoad()}
async function chatLoad(){
  const room=HALL;chatBusy=true;chatAt=Date.now();let d=null;
  try{d=await(await fetch(LEADERBOARD_URL+'?action=lounge-chat&room='+encodeURIComponent(room))).json()}catch(e){}
  chatBusy=false;if(room!==HALL){chatAt=0;return}
  if(d?.ok)hear(d.messages||[]);else if(MSGS_STATE==='loading'){MSGS_STATE='failed';drawChat()}}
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
async function report(m){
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
    r.append(line);if(MSG_OPEN===m.id){const two=el('div','lgRow');two.append(btn('lgBtn','Report',()=>report(m)),btn('lgBtn','Mute this fan',()=>mute(m.pid)));r.append(two)}
    log.append(r)});
  log.scrollTop=low?1e9:at}
async function sendWord(){
  const box=$$('word'),text=box.value.replace(/\s+/g,' ').trim();if(!text||sending)return;if(!LEADERBOARD_URL)return chatNote('Chat is unavailable right now.');
  const room=HALL;sending=true;$$('send').disabled=true;const d=await lbPost('lounge-say',{...await talkWriter(),room,body:text});sending=false;$$('send').disabled=false;
  if(!d?.ok){chatNote(d?.error||'That did not send. Try again.');if(d?.stopped)box.disabled=$$('send').disabled=true;return}
  chatNote('');if(box.value.replace(/\s+/g,' ').trim()===text)box.value='';wordAt=touchedAt=Date.now();MYPID=d.message.pid||MYPID;if(room!==HALL)return;
  if(!MSGS.some(m=>m.id===d.message.id))MSGS.push(d.message);speak(d.message);drawChat();$$('log').scrollTop=1e9}
/* ---------- you, saved ---------- */
let HIDDEN=false,PRIVATE=false,LEVEL=null,REG_STATE='loading',SAVED=null,seatTimer=0;
const myName=()=>g_(()=>myShownName())||'You';
const who=()=>({deviceId:deviceId(),handle:guestHandle()});
// You are in a room only after pressing Join Lounge, and only until you leave:
// the button, another page of the site, closing the tab, or half an hour
// without a touch (ten minutes with the tab in the background). While you are
// in, the page says so once a minute; the server forgets anyone who stops.
let JOINED=false,hereAt=0,regsAt=0,regsBusy=false;
const crowd=()=>[sully,dot,...regulars,...(JOINED?[me]:[])];
function here(left){if(!LEADERBOARD_URL||!left&&(!JOINED||HIDDEN||PRIVATE))return;hereAt=Date.now();lbPost('lounge-here',left?{...who(),left:true}:{...who(),room:HALL,seat:me.seat?.id||''}).then(d=>{if(d?.pid)MYPID=d.pid})}
function tookSeat(s){tell('You sat down. '+zoneName(s.z)+'.');clearTimeout(seatTimer);seatTimer=setTimeout(()=>{if(me.seat===s)here()},2000)}
function join(){
  JOINED=true;touchedAt=Date.now();root.classList.remove('out');$$('join').hidden=true;people=crowd();chatAt=0;here();setSide(store.get('side')!=='off');drawSide();drawChat();wake();cv.focus({preventScroll:true});tell(`You joined the ${hallName(HALL)} Lounge.`)}
function leave(){
  if(!JOINED)return;here(true);JOINED=false;if(MODE==='locker')openLocker(false);showFan(null);showRing(false);enter(HALL);root.classList.add('out');$$('join').hidden=false;drawJoin();size();kick();if(active())$$('joinGo').focus({preventScroll:true})}
function drawJoin(){if(!root||JOINED)return;const n=regulars.length;$$('joinRoom').textContent=hallName(HALL)+' Lounge';$$('joinWho').textContent=REG_STATE==='ok'?(n?`${n} ${n===1?'fan':'fans'} inside`:'Nobody inside yet'):''}
function presence(){
  if(!JOINED){if(active()&&Date.now()-regsAt>30000&&Date.now()-touchedAt<120000)loadRegs();return}
  if(VIEW!=='lounge'||Date.now()-touchedAt>(document.hidden?600000:1800000))return leave();
  if(Date.now()-hereAt>60000)here();if(active()&&Date.now()-regsAt>30000)loadRegs()}
function loadRegs(){
  if(!LEADERBOARD_URL||regsBusy)return;regsBusy=true;regsAt=Date.now();
  fetch(LEADERBOARD_URL+'?action=lounge').then(r=>r.json()).then(d=>{if(!d?.ok)throw 0;const was=REG_STATE;REG_STATE='ok';REGS=d.regulars||[];if(syncRegulars()||was!=='ok'){drawSide();kick()}}).catch(()=>{if(REG_STATE!=='ok'){REG_STATE='failed';drawSide()}}).finally(()=>{regsBusy=false;drawJoin()})}
function wear(look){me.look={...look};pup=look.pet!=='none'?{...(pup||{x:me.x+.7,y:me.y+.3,dir:0,path:[],seat:null,ph:2}),coat:look.pet}:null;if(pup&&blocked(pup.x,pup.y)){pup.x=me.x;pup.y=me.y}}
function seatRegulars(){regulars.forEach(p=>{if(p.seat)p.seat.by=null});regulars=[];syncRegulars()}
// Bring the room in step with the list: out with whoever left or moved, in with
// whoever is new. Everyone else stays exactly as they are.
function syncRegulars(){
  const mine=g_(()=>myProfileId()),want=REGS.filter(r=>r&&r.pid!==mine&&r.pid!==MYPID&&(r.room||'')===HALL).slice(0,20),had=regulars.length;let changed=0;
  regulars=regulars.filter(p=>{const r=want.find(r=>r.pid===p.pid);if(r&&(!r.seat||r.seat===p.at))return true;if(p.seat)p.seat.by=null;changed++;return false});
  want.forEach(r=>{if(!regulars.some(p=>p.pid===r.pid)&&seatOne(r))changed++});people=crowd();return changed>0||had!==regulars.length}
function seatOne(r){
  const s=SEATS.find(s=>s.id===r.seat&&!s.by)||SEATS.find(s=>s.z===String(r.seat).split(':')[0]&&!s.by)||SEATS.find(s=>!s.by&&s.z!==me.seat?.z);if(!s)return null;
  const p=mk(r.name,r.team,{pid:r.pid,at:r.seat,look:cleanLook(r.look)||looksFor(r.pid)});s.by=p;p.seat=s;p.x=s.x;p.y=s.y;p.dir=s.dir;
  if(p.look.pet!=='none'){const q=[[.62,.1],[-.62,.1],[.1,.62],[.1,-.62]].find(o=>!blocked(s.x+o[0],s.y+o[1]));if(q)p.pal={x:s.x+q[0],y:s.y+q[1],dir:0,path:[],coat:p.look.pet,ph:p.ph}}
  regulars.push(p);return p}
// Walk into another room: its own look, screen, results, flags and fans.
function enter(h,say){
  HALL=h;if(me.seat){me.seat.by=null;me.seat=null}clearTimeout(seatTimer);me.path=[];me.then=null;me.x=14.4;me.y=10.5;me.dir=1;if(pup){pup.x=me.x;pup.y=me.y;pup.path=[]}
  MSGS=[];MSGS_STATE='loading';chatAt=0;wordAt=Date.now();UNREAD=0;MSG_OPEN='';me.say=null;ORDERS=[];if(root){fed();show(null);chatNote('');drawChat()}zone='';PANE='game';GAME=bigGame();PAST=pastResults();redress();arrange();seatRegulars();dirty=true;if(!root)return;
  showFan(null);$$('door').textContent='Room: '+hallName(h);drawSide();kick();drawJoin();if(JOINED)here();if(say&&JOINED)tell(`You walked into the ${hallName(h)} Lounge.`)}
function drawRooms(){
  const box=$$('roomList'),here=new Map(),on=new Set(),home=LEAGUE_OF.get(String(g_(()=>gameConference({name:me.team}))||'').toLowerCase());box.textContent='';
  REGS.forEach(r=>here.set(r.room||'',(here.get(r.room||'')||0)+1));(g_(()=>DATA.matches)||[]).forEach(m=>{const L=liveScore(m);if(L&&!L.final)sidesOf({home:m.home?.name,away:m.away?.name},m).forEach(k=>on.add(k))});
  ['',...halls().sort((a,b)=>(b===home)-(a===home))].forEach(h=>{const b=btn('lgRoom','',()=>{store.set('room',h);show(null);if(h!==HALL)enter(h,true)}),n=here.get(h)||0,look=dress(h);
    b.style.setProperty('--c',look.glow);b.setAttribute('aria-pressed',String(h===HALL));b.append(el('b','',hallName(h)),el('span','',h===HALL&&JOINED?'You are here':on.has(h)?'Live game':n?`${n} ${n===1?'fan':'fans'}`:''));if(on.has(h)&&h!==HALL)b.classList.add('live');box.append(b)})}
let loadedAt=0;
// Called on a timer, and by paintLiveScores() whenever the live board changes.
function refreshGame(){const h=hallNow();if(!JOINED&&h!==HALL)return enter(h);const p=pastResults();if(JSON.stringify(p)!==JSON.stringify(PAST)){PAST=p;kick();if(root&&PANE==='past'&&$$('panel').querySelector('.lgPast'))drawSide()}
  const x=bigGame(),was=GAME;if(JSON.stringify(x)===JSON.stringify(was))return;GAME=x;redress();kick();if(!root)return;drawSide();if(x&&was&&x.home===was.home&&x.hs!=null&&(x.hs!==was.hs||x.as!==was.as))act('Cheer',sully)}
async function load(){
  if(!JOINED)enter(hallNow());
  if(!LEADERBOARD_URL||Date.now()-loadedAt<60000){drawSide();return}loadedAt=Date.now();
  const again=()=>{dirty=true;drawSide();kick()};
  loadRegs();
  fetchLeaderboard('all').then(b=>{LEADERS=(b||[]).filter(r=>Number(r.points)>0).sort((x,y)=>y.points-x.points).slice(0,8).map(r=>({name:r.name||r.handle,pid:r.pid,points:r.points}));again()});
  loadPlayers().then(()=>{const n=new Map();(PLAYERS||[]).forEach(p=>{if(p.team)n.set(p.team,(n.get(p.team)||0)+1)});PENNANTS=[...n].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,4).map(x=>x[0]);again()});
  const d=await lbPost('lounge-mine',who());
  if(d?.ok){HIDDEN=!!d.hidden;PRIVATE=!!d.private;LEVEL=d.level||null;me.team=d.team;const l=cleanLook(d.look);if(l){SAVED=l;wear(l);store.set('look',JSON.stringify(l))}if(MODE==='locker')drawLocker();again()}}
/* ---------- the locker room ---------- */
const level=()=>Number(LEVEL?.level)||0;
const lockOf=(k,v)=>{const r=LOUNGE_UNLOCKS[k+':'+v];return r&&r.level>level()&&!(SAVED&&SAVED[k]===v)?r.level:0};
// What each tab holds, top to bottom: s: a group of sliders, c: colours, t: tiles.
const TABS=[['body','Body',['presets','s:body','c:skin']],['head','Head',['s:head']],['eyes','Eyes',['s:eyes','c:eyec','t:eyesh','t:browsh','c:browc']],['mouth','Mouth',['s:mouth','t:mouthsh','c:mouthc','t:nosesh']],['hair','Hair',['c:hair','t:style']],['beard','Beard',['c:beardc','t:beard']],['hat','Hats',['c:hatc','t:hat']],['top','Top',['num','c:topc','c:trimc','t:kit']],['legs','Bottoms',['c:legc','t:legs','c:shoec','t:shoes']],['extra','Extras',['t:eyew','c:eyewc','t:paint','c:paintc','t:ears','c:earsc','t:neck','c:neckc','t:back','c:backc']],['pet','Pup',['t:pet']],['card','Card',['card']]];
// A colour row waits until there is something to colour.
const COLOURS={eyewc:'eyew',paintc:'paint',earsc:'ears',neckc:'neck',backc:'back',hatc:'hat',beardc:'beard',browc:'browsh'};
const NAMES={skin:'Skin',eyec:'Eye color',hair:'Hair color',beard:'Facial hair',beardc:'Beard color',eyesh:'Eye shape',browsh:'Eyebrows',browc:'Eyebrow color',nosesh:'Nose',mouthsh:'Mouth shape',mouthc:'Lip color',eyewc:'Glasses color',paintc:'Paint color',earsc:'Ear color',neckc:'Neck color',backc:'Back color',cardbg:'Background',cardc:'Card color',pose:'Pose',hatc:'Hat color',topc:'Main color',trimc:'Trim color',legc:'Color',legs:'Bottoms',shoec:'Shoe color',shoes:'Shoes',eyew:'Glasses',paint:'Face paint',ears:'Ears',neck:'Neck',back:'Back'};
const SLIDERS={
 body:[['tall','Height','Short','Tall'],['weight','Weight','Slim','Heavy'],['muscle','Muscle','Lean','Buff'],['shoulder','Shoulders','Narrow','Broad'],['arms','Arms','Short','Long'],['legs','Legs','Short','Long']],
 head:[['hsize','Head size','Tiny','Huge'],['hwide','Width','Narrow','Wide'],['hlong','Length','Short','Long'],['jaw','Jaw and cheeks','Pointed','Full'],['neck','Head position','Low','High'],['ears','Ears','Small','Big']],
 eyes:[['eyes','Eye size','Small','Big'],['gap','Eye spacing','Close','Apart'],['eyey','Eye position','Low','High'],['brow','Eyebrows','Thin','Thick']],
 mouth:[['mouth','Mouth size','Small','Wide'],['nose','Nose size','Small','Big']]};
// Body and head together, in slider order; the face keeps its own settings.
const PRESETS=[['Regular','555555555555'],['Slim','534455455455'],['Athletic','676755555555'],['Buff','695855565555'],['Stocky','367644566655'],['Big','669655566755'],['Tall','945566455555'],['Short','254544555555']];
let TRY=null,TAB='body',TURN=0,SAVING=false;
const picOf=(look,back=false,em='')=>sprite({...me,look,seat:null},back,false,false,0,em,false);
function paintBig(){
  const c=$$('big'),cw=c.clientWidth,ch=c.clientHeight;if(!cw||!ch)return;
  // Painted at the shape it is shown in. The scale only changes for a figure too
  // big for the frame, so Height reads as height.
  const has=TRY.pet!=='none',p=picOf(TRY,TURN===1),u=Math.max(2,Math.floor(Math.min(ch/Math.max(92,p.ch+12),cw/Math.max(has?88:62,p.cw+(has?34:8)))*2)),w=c.width=Math.round(cw*2),h=c.height=Math.round(ch*2),q=c.getContext('2d');q.imageSmoothingEnabled=false;
  const U=w/u,V=h/u,R=(x,y,a,b,k)=>{q.fillStyle=k;q.fillRect(Math.round(x*u),Math.round(y*u),Math.ceil(a*u),Math.ceil(b*u))},n=Math.max(2,Math.round(U/22)),L=U/n;
  R(0,0,U,V,'#17211f');for(let i=0;i<n;i++){const x=i*L;R(x+.7,4,L-1.4,V-22,'#223029');R(x+.7,4,L-1.4,1,'#31443a');R(x+.7,4,1,V-22,'#2a3b32');R(x+L-1.6,4,1,V-22,'#141c19');[10,13,16].forEach(y=>R(x+L/2-5,y,10,1,'#141c19'));R(x+L-5,V/2,2,6,'#b4d62c')}
  R(0,V-18,U,18,'#4a2e1c');R(0,V-18,U,1,'#6b4226');for(let i=0;i<n;i++)R((i+.5)*L,V-17,1,17,'#38220f');
  const x=Math.round(U/2-(has?14:0)),s=Math.min(17,p.cw/2);R(x-s,V-8,s*2,2,'#2c1a10');blit(q,p,x*u,(V-6)*u,u);
  if(has){R(x+p.cw/2+5,V-7,22,2,'#2c1a10');blit(q,dogPic(0,true,TRY.pet),(x+p.cw/2+16)*u,(V-5)*u,u*1.6)}}
let painting=0;const repaint=()=>{if(!painting)painting=requestAnimationFrame(()=>{painting=0;if(TRY)paintBig()})};
function tile(k,v){
  const lock=lockOf(k,v),b=btn('lgTile','',()=>{TRY={...TRY,[k]:v};TURN=k==='back'&&v!=='none'?1:0;drawLocker()});b.dataset.key=k+':'+v;b.setAttribute('aria-pressed',String(TRY[k]===v));if(lock)b.classList.add('locked');
  const c=el('canvas');c.width=c.height=168;c.setAttribute('aria-hidden','true');const q=c.getContext('2d');
  // Each tile frames the part it changes.
  if(k==='cardbg'){const w=cardStrip({...me,look:{...TRY,cardbg:v}});c.width=w.width;c.height=w.height;c.classList.add('strip');q.drawImage(w,0,0)}
  else if(k==='pose'){const p=picOf({...TRY,pet:'none',shape:TRY.shape},false,POSES[v]),m=p.fx+p.x0;framed(c,p,m-27,Math.min(p.head[1]-6,p.sy-28),m+27,p.sy+20)}
  else if(k==='pet'){if(v!=='none'){const d=dogPic(0,false,v);q.imageSmoothingEnabled=false;blit(q,d,84+(d.fx-d.cw/2)*6,120,6)}else{q.fillStyle='#3c4a24';q.fillRect(68,82,32,5)}}
  else{const p=picOf({...TRY,...(k==='legs'||k==='shoes'?{}:{pet:'none'}),[k]:v},k==='back'),[x0,y0,x1,y1]=p.head,m=p.fx+p.x0,f=p.fy+p.y0;
   if(k==='legs')framed(c,p,m-20,p.hip-6,m+20,f+2);else if(k==='shoes')framed(c,p,m-13,f-20,m+13,f+2);else if(['eyesh','browsh','mouthsh','nosesh'].includes(k))framed(c,p,(x0+x1)/2-11,y1-18,(x0+x1)/2+11,y1+3);
   else if(k==='kit'||k==='neck'||k==='back')framed(c,p,m-22,p.sy-9,m+22,p.hip+4);
   else{const t=Math.min(y0,k==='hat'||k==='style'?p.y0:y0);framed(c,p,Math.min(x0,m-14)-3,t-2,Math.max(x1,m+14)+3,y1+5)}}
  b.append(c,el('b','',LOOKS[k][v]),el('small','',lock?'Level '+lock:!Object.keys(LOUNGE_UNLOCKS).some(u=>u.startsWith(k+':'))?'':TRY[k]===v?'Wearing':'Yours'));if(lock)b.setAttribute('aria-label',`${LOOKS[k][v]}, unlocks at level ${lock}. Try it on.`);return b}
function tiles(k){const f=el('section','lgGroup');if(NAMES[k])f.append(el('h4','lgLabel',NAMES[k]));const g=el('div','lgTiles'),l=Object.keys(LOOKS[k]);g.dataset.n=l.length;l.forEach(v=>g.append(tile(k,v)));f.append(g);return f}
function swatches(k){
  const f=el('fieldset','lgSwatches'),[c1,c2]=cols(me),auto={hatc:PLAIN_HAT[TRY.hat]||c1,topc:TRY.kit==='tux'?'#23273a':TRY.kit==='gold'?'#e8b030':c1,trimc:c2,legc:PLAIN_LEGS[TRY.legs]||c1,shoec:PLAIN_SHOES[TRY.shoes]||c1,beardc:HR[TRY.hair],browc:sh(HR[TRY.hair],-.38),mouthc:sh(SK[TRY.skin],-.5),eyewc:'#1d2029',paintc:c1,earsc:TRY.ears==='hoops'?'#f5c744':c1,neckc:TRY.neck==='chain'?'#e6b030':c1,backc:TRY.back==='wings'?'#eef2f9':c2,cardc:c1}[k];f.append(el('legend','lgLabel',NAMES[k]));
  Object.keys(LOOKS[k]).forEach(v=>{const b=btn('lgSwatch','',()=>{TRY={...TRY,[k]:v};drawLocker()});b.dataset.key=k+':'+v;b.style.setProperty('--c',v==='auto'?auto:v==='team'?c1:v==='trim'?c2:({hair:HR,beardc:HR,browc:HR,skin:SK,eyec:EY}[k]||PAL)[v]);if(v==='auto')b.classList.add('auto');b.setAttribute('aria-label',LOOKS[k][v]);b.title=LOOKS[k][v];b.setAttribute('aria-pressed',String(TRY[k]===v));f.append(b)});return f}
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
  const any=l=>l[Math.random()*l.length|0],own=k=>Object.keys(LOOKS[k]).filter(v=>!lockOf(k,v)),o={...TRY};LOOK_KEYS.forEach(k=>{const l=own(k);if(k==='pet'||/^card|^pose/.test(k))return;o[k]=k==='skin'?any(l.filter(v=>v<7)):['eyew','paint','ears','neck','back','beard'].includes(k)&&Math.random()<.65?'none':/c$/.test(k)&&k!=='eyec'&&Math.random()<.5?'auto':any(l)});
  o.shape=SHAPE_KEYS.map(()=>Math.max(0,Math.min(10,Math.round(5+(Math.random()+Math.random()-1)*5))).toString(11)).join('');TRY=o;TURN=0;drawLocker()}
function drawLocker(){
  const focus=document.activeElement?.dataset?.key,box=$$('lbox'),kept=box.dataset.tab===TAB?box.scrollTop:0;
  paintBig();$$('lname').textContent=myName();$$('lteam').textContent=me.team||'No team picked';
  $$('llevel').textContent='Level '+level();
  const nextAt=Math.min(...Object.values(LOUNGE_UNLOCKS).map(r=>r.level).filter(n=>n>level()));
  $$('lnext').textContent=Number.isFinite(nextAt)?`Level ${nextAt}: `+Object.keys(LOUNGE_UNLOCKS).filter(k=>LOUNGE_UNLOCKS[k].level===nextAt).map(k=>{const[a,b]=k.split(':');return LOOKS[a][b]}).join(', '):'Everything is unlocked';
  $$('ltabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key==='tab:'+TAB)));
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
  if(on.length){const l=el('div','lgBadges');l.innerHTML=on.map(id=>profileBadgeImg(id,profileBadgeName(id,st))).join('');out.push(l)}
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
  box.append(btn('lgBtn wide','View full profile',()=>openProfile(f.pid)));placeFan()}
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
function say(t,choices,cls=''){CHAT={t,choices};const b=$$('talk');$$('line').textContent=t;const c=$$('said');c.className='lgSaid '+cls;c.replaceChildren(...choices.map(([n,f,o])=>{const x=btn('lgBtn'+(o?.main?' main':''),n,f);if(o?.pic)x.prepend(o.pic);return x}));if(!b.hidden)c.querySelector('button')?.focus({preventScroll:true})}
const topicsMenu=()=>{const l=[['Order something',menu,{main:1}],[HALL?'State of the league':'State of the season',()=>state()],['Break down a team',()=>pickSchool()],['Settle an argument',()=>compare(null)],['Give me a take',()=>take()],['Tell me a story',()=>story()],['Quiz me',()=>quiz()]];
  if(me.team)l.push([`What about ${school(me.team)}?`,()=>about(me.team)]);if(GAME)l.push(['Who wins this one?',bigCall]);l.push([ROOM.name?`Why the ${league()}?`:'Which league is best?',()=>brag()],['The other leagues',()=>others()],['See you',()=>show(null)]);return l};
const back=['Something else',()=>say(draw1('back',["Go ahead.","What else you got?","I'm listening.","I've got all night."]),topicsMenu())];
const need=f=>(...a)=>{if(LORE)return f(...a);say("Give me a second, I'm thinking.",[back]);const at=CHAT;lore().then(l=>{if($$('talk').hidden||CHAT!==at)return;if(l)f(...a);else say("My memory's gone foggy. Ask me again in a minute.",[back])})};
function greet(){const mine=me.team&&HALL&&LORE&&ours().includes(me.team);const n=myName(),hi=draw1('hi',keeper()[4]);say(mine?`${hi} And a ${school(me.team)} fan. That's family in here.`:n!=='You'&&Math.random()<.35?`${n}! ${hi}`:hi,topicsMenu())}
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
  const t=k==='ncaam'?g_(()=>MATCHDAY_NCAAM_RANKINGS):g_(()=>MATCHDAY_CFB_RANKINGS),rows=t?.available===false?[]:t?.rankings||[],prof=(k==='ncaam'?g_(()=>MATCHDAY_TRDLAB_NCAAM_PROFILES):g_(()=>MATCHDAY_TRDLAB_TEAM_PROFILES))?.teams||{};
  const by=new Map(rows.map(r=>[r.name,r])),short=new Map(rows.map(r=>[school(r.name),r])),games=new Map(),all=(g_(()=>MATCHDAY_TRDLAB_RESULTS)||[]).filter(r=>r.sport===k&&r.home_score!=null).sort((a,b)=>String(b.kickoff).localeCompare(String(a.kickoff)));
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
  const r=rowOf(k,n),now=Date.now(),has=x=>x.sport===k&&(x.home===r.name||x.away===r.name)&&Date.parse(x.kickoff)>now,first=l=>(l||[]).filter(has).sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff))[0],a=first(g_(()=>MATCHDAY_TRDLAB_FIXTURES)),b=first(g_(()=>MATCHDAY_TRDLAB_PICKS)),g=a&&b?(Date.parse(b.kickoff)<=Date.parse(a.kickoff)?b:a):a||b;if(!g)return'';
  const p=(g_(()=>MATCHDAY_TRDLAB_PICKS)||[]).find(x=>x.event_id===g.event_id||x.home===g.home&&x.away===g.away&&x.kickoff.slice(0,10)===g.kickoff.slice(0,10)),foe=g.home===r.name?g.away:g.home,f=rowOf(k,foe),mine=p?.sides?.find(s=>s.selection===r.name)?.model_pct;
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
/* ---------- ordering ---------- */
const picture=o=>{const c=el('canvas','lgDish');c.width=c.height=72;c.setAttribute('aria-hidden','true');const q=c.getContext('2d');q.scale(2,2);dish(q,o,18,o.drink?28:25);return c};
const foods=()=>[[keeper()[2][0],keeper()[2][1]],...MENU],drinks=()=>[keeper()[3],...DRINKS];
function menu(){say(draw1('menu',["Kitchen's open. What'll it be?","Pick something. It's all on the house.","The first one's what we're known for.","You look hungry. What sounds good?"]),
  [...foods().map(([name,kind])=>{const o={name,kind};return[name,()=>order(o),{pic:picture(o)}]}),...drinks().map(([name,c])=>{const o={name,c,drink:1};return[name,()=>order(o),{pic:picture(o)}]}),back],'many food')}
function order(o){
  if(!me.seat){const s=SEATS.find(s=>s.bar&&!s.by)||SEATS.find(s=>!s.by);if(!s)return say('Every seat is taken. Grab one when it opens and I\'ll feed you.',[back]);sitAt(me,s)}
  ORDERS=ORDERS.filter(x=>!x.drink!==!o.drink);ORDERS.push({...o,bites:BITES,state:o.drink?'pour':'kitchen',at:performance.now()});tell(`You ordered: ${o.name}.`);fed();
  say(o.drink?draw1('pour',[`One ${o.name}, coming up.`,`${o.name}. Good call.`,`${o.name}, nice and full.`]):draw1('cook',[`${o.name}! You heard it, kitchen!`,`One ${o.name}. Won't be long.`,`${o.name}. That's the right answer.`]),[[o.drink?'And some food':'And a drink',menu],back,['Thanks',()=>show(null)]])}
const ORDER_SAYS={pour:'Being poured',kitchen:'In the kitchen',pass:'Ready at the kitchen',carry:'On its way to you',here:'In front of you'};
const served=()=>ORDERS.find(o=>o.state==='here'&&o.bites>0);
// Drinks come straight from the bar. Food is cooked, waits on the pass, and Dot brings it over.
function kitchenTick(){
  const now=performance.now();if(!cook.path.length&&Math.random()<.12){const a=kitX();cook.path=[{x:a+.15+Math.random()*1.4,y:-.72}];cook.then=()=>{cook.dir=Math.random()<.6?3:1}}
  let ch=false;ORDERS.forEach(o=>{const t=now-o.at,put=s=>{o.state=s;o.at=now;ch=true};
    if(o.state==='pour'&&t>1800&&me.seat&&!me.path.length)put('here');
    else if(o.state==='kitchen'&&t>6500){put('pass');tell(`${o.name} is up.`)}
    else if(o.state==='pass'&&t>1200&&me.seat&&!me.path.length){put('carry');if(!me.seat.bar&&!calm){const s=me.seat,q=[[0,.9],[.9,0],[-.9,0],[0,-.9],[1.3,.6],[-1.3,.6]].map(([i,j])=>({x:s.x+i,y:s.y+j})).find(q=>!blocked(q.x,q.y));if(q)walk(dot,q.x,q.y)}}
    else if(o.state==='carry'&&me.seat&&!me.path.length&&(me.seat.bar?t>900:!dot.path.length&&t>900||t>12000)){put('here');act('Wave',me.seat.bar?sully:dot);tell(`${o.name}, served.`)}});
  if(ch)fed()}
function bite(){const o=served();if(!o)return;o.bites--;act('Raise a glass');tell(o.bites?`${o.drink?'A sip of':'A bite of'} ${o.name}.`:`You finished the ${o.name}.`);if(!o.bites){const x=o;setTimeout(()=>{ORDERS=ORDERS.filter(k=>k!==x);fed()},2200)}fed()}
// The table is cleared when you get up; what is still cooking waits for you.
function clearSeat(){const n=ORDERS.length;ORDERS=ORDERS.filter(o=>o.state!=='here');ORDERS.forEach(o=>{if(o.state==='carry')o.state='pass'});if(n!==ORDERS.length)fed()}
function fed(){if(!root)return;const o=served(),b=$$('bite');b.hidden=!o;if(o)b.textContent=o.drink?'Take a sip':'Take a bite';const c=$$('panel').querySelector('.lgOrders');if(c)c.replaceWith(orderList());kick()}
function orderList(){const l=el('ul','lgOrders');l.hidden=!ORDERS.length;ORDERS.forEach(o=>{const r=el('li');r.append(picture(o),el('b','',o.name),el('span','',o.bites?ORDER_SAYS[o.state]:'All gone'));l.append(r)});return l}
function barCard(){const box=el('section','lgBlock'),r=el('div','lgKeep'),t=el('div');t.append(el('b','lgName',keeperName()),el('span','','Behind the bar'));r.append(avatar(sully),t);const two=el('div','lgRow');two.append(btn('lgBtn','Talk',()=>openTalk()),btn('lgBtn','Order',()=>openTalk(1)));box.append(r,two,orderList());return box}
function openTalk(food){
  const start=()=>{show('talk');$$('who').textContent=keeperName();const c=$$('face'),f=sprite(sully,false,false,0,0,'',false),[x0,y0,x1,y1]=f.head;c.width=c.height=144;framed(c,f,x0-4,y0-7,x1+4,y1+9);food?menu():greet()};
  lore();showRing(false);if(me.seat||food)return start();const s=SEATS.find(s=>s.bar&&!s.by);if(!s)return start();sitAt(me,s);start()}
/* ---------- things to do ---------- */
let popped=null;
function show(id){if(!JOINED)$$('join').hidden=!!id;['hoops','juke','rooms','talk'].forEach(k=>$$(k).hidden=k!==id);if(id==='rooms')drawRooms();if(id==='hoops')newGame();if(id==='juke')drawMoods();if(id){popped=document.activeElement;($$(id).querySelector('[aria-pressed=true]')||$$(id).querySelector(id==='talk'?'.lgSaid button':'button'))?.focus()}else if(popped){popped=null;cv.focus({preventScroll:true})}}
function pet(){show(null);dog.path=[];const q=[[.7,0,2],[-.7,0,0],[0,.7,3],[0,-.7,1]].find(o=>!blocked(dog.x+o[0],dog.y+o[1]));if(q)walk(me,dog.x+q[0],dog.y+q[1],()=>{me.dir=q[2];dog.love=performance.now();tell('Blitz wags his tail.');kick()})}
function standUp(){if(!me.seat)return;const s=me.seat;walk(me,s.sofa?s.ax:s.x,s.sofa?s.ay+.2:s.dir===1?s.y-.5:s.y+.5)}
function go(z){show(null);showRing(false);return z==='hoops'?walk(me,2.7,9.6,()=>{me.dir=2;show('hoops')}):walk(me,1.7,7.5,()=>{me.dir=2;show('juke')})}
// Enter, for a keyboard: go to the nearest seat or thing.
function useNear(){
  if(me.seat){if(served())return bite();return me.seat.bar?openTalk():standUp()}
  const d=(x,y)=>Math.hypot(me.x-x,me.y-y),near=[[d(2.7,9.6),()=>go('hoops')],[d(1.7,7.5),()=>go('juke')],[d(dog.x,dog.y),pet],...SEATS.filter(s=>!s.by).map(s=>[d(s.x,s.y),()=>sitAt(me,s)])].sort((a,b)=>a[0]-b[0])[0];
  near[1]()}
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
const inPass=p=>{const[a,b]=iso(kitX(),0,PASS.z+PASS.h),x=p.sx-a,y=p.sy-b-x*.5;return x>0&&x<PASS.w*TW&&y>0&&y<PASS.h};
function click(e){if(!JOINED)return;if(!ring.hidden)return showRing(false);const p=spot(e),f=fanAt(p);if(f)return touch?showFan(f===fanUp?null:f):openProfile(f.pid);if(touch&&fanUp)return showFan(null);if(p.s&&!p.s.by)return show(null),sitAt(me,p.s);if(Math.hypot(p.sx-iso(dog.x,dog.y)[0],p.sy-iso(dog.x,dog.y)[1]+9)<17)return pet();if(onTv(p))return showPane('past');if(!p.s&&Math.hypot(p.sx-iso(sully.x,sully.y)[0],(p.sy-iso(sully.x,sully.y,30)[1])*.6)<18)return openTalk();if(!p.s&&inPass(p))return openTalk(1);if(inBox(p,JUKE,62))return go('juke');if(inBox(p,HOOP,70))return go('hoops');show(null);if(!blocked(p.x,p.y))walk(me,p.x,p.y)}
function build(host){
  host.innerHTML=`<div class="lg out"><h2 class="srOnly">Lounge</h2>
<div class="lgStage" data-lg="stage"><canvas data-lg="c" tabindex="0" role="application" aria-label="The Lounge. Arrow keys walk. Enter goes to the nearest seat or thing. Keys 1 to 5 are emotes. T writes in the chat."></canvas>
 <div class="lgRing" data-lg="ring" role="group" aria-label="Emotes" hidden></div>
 <button type="button" class="lgBtn lgDoor" data-lg="door" aria-haspopup="true">Room: Matchday</button>
 <section class="lgTalk" data-lg="talk" aria-label="At the bar" hidden><canvas data-lg="face" aria-hidden="true"></canvas><div class="lgSay"><h3 data-lg="who"></h3><p data-lg="line" role="status"></p></div><button type="button" class="lgBtn" data-close>Close</button><div class="lgSaid" data-lg="said"></div></section>
 <div class="lgCorner"><button type="button" class="lgBtn main" data-lg="bite" hidden>Take a bite</button><button type="button" class="lgBtn" data-lg="emote" aria-expanded="false">Emote</button><button type="button" class="lgBtn" data-lg="openLocker">Locker room</button><button type="button" class="lgBtn" data-lg="sideShow" hidden>Show panel</button></div>
 <section class="lgFanCard" data-lg="fan" aria-label="Fan card" hidden></section>
 <section class="lgPop" data-lg="hoops" aria-label="Pop-a-shot" hidden><h3>Pop-a-shot</h3><div class="lgMeter"><i></i><b data-lg="mk"></b></div><p data-lg="hs" role="status"></p><div class="lgRow"><button type="button" class="lgBtn main" data-lg="shoot">Shoot</button><button type="button" class="lgBtn" data-close>Leave</button></div></section>
 <section class="lgPop" data-lg="juke" aria-label="Jukebox" hidden><h3>Set the mood</h3><div class="lgRow" data-lg="moods"></div><div class="lgRow"><button type="button" class="lgBtn" data-close>Leave</button></div></section>
 <section class="lgPop lgRooms" data-lg="rooms" aria-label="Rooms" hidden><div class="lgRoomsHead"><h3>Pick a room</h3><button type="button" class="lgBtn" data-close>Close</button></div><div class="lgRoomList" data-lg="roomList"></div></section>
 <section class="lgPop lgJoin" data-lg="join" aria-label="Join the Lounge"><h3 data-lg="joinRoom"></h3><p data-lg="joinWho" role="status"></p><button type="button" class="lgBtn main" data-lg="joinGo">Join Lounge</button><div class="lgRow"><button type="button" class="lgBtn" data-lg="joinRooms">Change room</button><button type="button" class="lgBtn" data-lg="joinLocker">Locker room</button></div></section></div>
<aside class="lgSide" aria-label="Lounge panel"><header class="lgHead"><h3 data-lg="zone" tabindex="-1"></h3><div class="lgHeadBtns"><button type="button" class="lgBtn" data-lg="stand">Stand up</button><button type="button" class="lgBtn" data-lg="sideHide">Hide</button></div></header>
 <div class="lgPanes lgDesk" role="group" aria-label="What the panel shows"><button type="button" class="lgPane" data-desk="chat" aria-pressed="true">Chat<b data-lg="unread" hidden></b></button><button type="button" class="lgPane" data-desk="room" aria-pressed="false">What's on</button></div>
 <section class="lgChat" data-lg="chat" aria-label="Room chat"><ul class="lgLog" data-lg="log" role="log" tabindex="0" aria-label="Messages"></ul><form class="lgSend" data-lg="sendForm"><p class="lgErr" data-lg="sayErr" role="alert" hidden></p><div class="lgRow"><input data-lg="word" type="text" maxlength="200" autocomplete="off" enterkeyhint="send" aria-label="Your message" placeholder="Say something"><button type="submit" class="lgBtn main" data-lg="send">Send</button></div></form></section>
 <div class="lgPanel" data-lg="panel" hidden></div>
 <footer class="lgFoot"><label class="lgShow"><input type="checkbox" data-lg="show"><span data-lg="showText">Show me to other fans</span></label><button type="button" class="lgBtn" data-lg="leave">Leave</button></footer></aside>
<section class="lgLocker" data-lg="locker" aria-label="Locker room" hidden><div class="lgFit"><canvas data-lg="big" role="img" aria-label="Your fan"></canvas><div class="lgCard"><div><h3 data-lg="lname"></h3><p data-lg="lteam"></p></div><button type="button" class="lgBtn" data-lg="lturn">Turn around</button></div><dl class="lgLevel"><dt data-lg="llevel"></dt><dd data-lg="lnext"></dd></dl></div>
 <div class="lgWardrobe"><header class="lgHead"><h3>Locker room</h3><div class="lgHeadBtns"><button type="button" class="lgBtn" data-lg="lshuffle">Shuffle</button><button type="button" class="lgBtn" data-lg="lundo">Undo changes</button></div></header><div class="lgTabs" data-lg="ltabs" role="group" aria-label="What to change"></div><div class="lgBox" data-lg="lbox"></div><footer class="lgSave"><p data-lg="lnote" role="status"></p><button type="button" class="lgBtn" data-lg="lback">Cancel</button><button type="button" class="lgBtn main" data-lg="lsave">Save look</button></footer></div></section>
<p class="srOnly" data-lg="status" role="status"></p></div>`;
  root=host.firstElementChild;cv=$$('c');g=cv.getContext('2d');bg=document.createElement('canvas');ring=$$('ring');
  EMOTES.forEach(([k,n],i)=>{const b=btn('','',()=>{emote(k);showRing(false);cv.focus({preventScroll:true})}),c=el('canvas');c.width=c.height=136;c.setAttribute('aria-hidden','true');const a=-Math.PI/2+i*Math.PI*2/5;b.style.left=Math.round(Math.cos(a)*78)+'px';b.style.top=Math.round(Math.sin(a)*78)+'px';b.append(c,el('span','',n));ring.append(b)});
  TABS.forEach(([k,n])=>{const b=btn('lgTab',n,()=>{TAB=k;drawLocker()});b.dataset.key='tab:'+k;$$('ltabs').append(b)});
  Object.keys(MOODS).forEach(m=>$$('moods').append(btn('lgBtn',m,()=>{mood=m;store.set('mood',m);dirty=true;drawMoods();kick()})));
  root.querySelectorAll('[data-desk]').forEach(b=>b.addEventListener('click',()=>setDesk(b.dataset.desk)));$$('sendForm').addEventListener('submit',e=>{e.preventDefault();sendWord()});$$('word').addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cv.focus({preventScroll:true})}});
  ['pointermove','pointerdown','keydown'].forEach(t=>root.addEventListener(t,()=>{touchedAt=Date.now()},{passive:true}));
  root.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>show(null)));
  $$('emote').addEventListener('click',()=>showRing(ring.hidden,true));$$('door').addEventListener('click',()=>{showRing(false);show($$('rooms').hidden?'rooms':null)});$$('openLocker').addEventListener('click',()=>openLocker(true));$$('lback').addEventListener('click',()=>openLocker(false)/* the draft is dropped: the saved look was never touched */);$$('lsave').addEventListener('click',saveLook);$$('lshuffle').addEventListener('click',shuffleLook);$$('lundo').addEventListener('click',()=>{TRY={...me.look};TURN=0;drawLocker()});$$('lturn').addEventListener('click',()=>{TURN=1-TURN;paintBig()});$$('shoot').addEventListener('click',shoot);$$('bite').addEventListener('click',bite);$$('stand').addEventListener('click',standUp);$$('joinGo').addEventListener('click',join);$$('leave').addEventListener('click',leave);$$('joinRooms').addEventListener('click',()=>show('rooms'));$$('joinLocker').addEventListener('click',()=>openLocker(true));$$('sideHide').addEventListener('click',()=>setSide(false,true));$$('sideShow').addEventListener('click',()=>setSide(true,true));
  $$('show').addEventListener('change',async e=>{const hidden=!e.target.checked;HIDDEN=hidden;const d=await lbPost('lounge-save',{...who(),hidden});if(!d?.ok){HIDDEN=!hidden;tell('That did not save. Try again.')}else {tell(hidden?'Other fans cannot see you.':'Other fans can see you.');here()}drawSide()});
  cv.addEventListener('pointerdown',e=>{touch=e.pointerType!=='mouse'});$$('stage').addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')overFan(null)});$$('fan').addEventListener('pointerenter',()=>clearTimeout(fanTimer));
  cv.addEventListener('pointermove',e=>{if(!JOINED)return;const q=spot(e),f=fanAt(q),h=f?null:q.s;if(e.pointerType==='mouse'){overFan(f);cv.style.cursor='pointer'}if(h!==hover){hover=h;kick()}});cv.addEventListener('click',click);
  cv.addEventListener('keydown',e=>{if(!JOINED||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key.startsWith('Arrow')){keys[e.key]=true;if(!e.repeat)move(.07);e.preventDefault();kick()}else if(e.key.toLowerCase()==='t'){setSide(true);setDesk('chat',true);e.preventDefault()}else if(e.key==='Enter'){useNear();e.preventDefault()}else if(/^[1-5]$/.test(e.key)){emote(EMOTES[e.key-1][0]);e.preventDefault()}});
  root.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!ring.hidden)showRing(false,true);else if(!$$('hoops').hidden||!$$('juke').hidden||!$$('rooms').hidden||!$$('talk').hidden)show(null);else if(MODE==='locker')openLocker(false)});
  addEventListener('keyup',e=>{keys[e.key]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});document.addEventListener('visibilitychange',wake);
  new ResizeObserver(()=>{if(MODE==='room'&&VIEW==='lounge'){size();kick()}}).observe($$('stage'));
  new ResizeObserver(()=>{if(MODE==='locker'&&VIEW==='lounge')paintBig()}).observe($$('big').parentElement);
  if(document.fonts)document.fonts.ready.then(()=>{dirty=true;kick()});
  const pickSpot=()=>{for(let i=0;i<20;i++){const x=1+Math.random()*14,y=3+Math.random()*8;if(!blocked(x,y)&&!SEATS.some(s=>Math.hypot(s.x-x,s.y-y)<.8))return[x,y]}},every=(ms,f)=>setInterval(()=>{if(active())f()},ms);
  if(!calm){
  every(7000,()=>{const q=pickSpot();if(q&&!dot.path.length&&!ORDERS.some(o=>o.state==='carry'))walk(dot,...q)});
  every(11000,()=>{const q=pickSpot();if(q&&!dog.path.length&&!(dog.love&&performance.now()-dog.love<4000))dog.path=route(dog,{x:q[0],y:q[1]})});
  every(6500,()=>{if(!$$('talk').hidden)return;sully.path=[{x:COUNTER.x+.7+Math.random()*5,y:1.35}];sully.then=()=>{sully.dir=1}})}
  every(500,()=>{if(pup&&Math.hypot(pup.x-me.x,pup.y-me.y)>1.25){const q=[[.75,.2],[-.75,.2],[.2,.75],[.2,-.75]].map(o=>({x:me.x+o[0],y:me.y+o[1]})).find(q=>!blocked(q.x,q.y));if(q)pup.path=route(pup,q)}});
  setInterval(presence,1000);addEventListener('pageshow',e=>{if(e.persisted)leave()});addEventListener('pagehide',()=>{if(JOINED)navigator.sendBeacon?.(LEADERBOARD_URL+'?action=lounge-here',new Blob([JSON.stringify({token:g_(()=>authToken())||undefined,...who(),left:true})],{type:'application/json'}))});every(400,kitchenTick);every(1000,chatTick);every(30000,refreshGame);
  wear(cleanLook(g_(()=>JSON.parse(store.get('look')||'null')))||looksFor(g_(()=>deviceId())));}
window.MatchdayLounge={
  open(host){if(!root||!host.contains(root)){me.name=myName();build(host);size()}me.name=myName();load();wake()},
  live(){if(root&&VIEW==='lounge')refreshGame()},
  wake(){if(root){if(MODE==='room')size();wake()}},
  censor(){if(root)drawChat()},
  ask:{squad:(h,k)=>{HALL=h;return rowsHere(k).map(r=>r.name)},team:(n,k)=>[report(n,k),sideOf(n,k,'o'),sideOf(n,k,'d'),lastOut(n,k),nextUp(n,k),verdict(n,k)],room:k=>[bestAt,movers,bigWin].map(f=>f(rowsHere(k),k).t),takes,school,stories:STORIES,voices:VOICE},
};
})();
