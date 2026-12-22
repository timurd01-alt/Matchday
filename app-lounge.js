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
 'SEC':land_("lush","moss",GREEN,"grove","cornhole","GENERAL|BBQ|SWEET TEA|BISCUITS|PEACHES|PRALINES",[...RED,"#d9cdb4"],["#c8322f","#335ea8","#e6a21f"],"#4a2a17","#4a2e1c","smoker","barrels","fern"),
 'BIG TEN':land_("snow","pine",GREEN,"farm","snowman","SKATES|SUPPER CLUB|COCOA|CHEESE|BRATS|HARDWARE",RED,["#335ea8","#2f7d4a","#e6a21f","#c8322f"],"#2e1d15","#4a2e1c","stove","logs","fir"),
 'BIG 12':land_("wheat","scrub",GREEN,"ranch","hay","FEED|STEAKS|BOOTS|CHILI|SADDLES|KOLACHES",TIMBER,["#c8322f","#e6a21f","#8a5a34"],"#5a3a20","#5c3a22","saddle","hay","cactus"),
 'ACC':land_("green","oak",BLOOM,"chapel","cornhole","BOOKS|BARBECUE|SODA|HUSH PUPPIES|RECORDS|PIES",[...PALE,"#a8543f"],["#335ea8","#7fb2d9","#c8322f"],"#6b4526","#d8d2c4","rockers","books","fern"),
 'PAC-12':land_("green","fir",GREEN,"mountains","logs","OUTFITTER|SALMON|ESPRESSO|TACOS|VINYL|CEDAR CO",TIMBER,["#2f7d4a","#e6a21f","#24808a"],"#6b4a30","#54402c","canoe","logs","fir"),
 'BIG EAST':land_("green","oak",FALL,"skyline","hydrant","NEWS|BAGELS|DELI|PIZZA|ARCADE|CANNOLI",[...GREY,"#a8543f"],["#c8322f","#2f7d4a","#335ea8"],"#33302f","#6e3428","arcade","crates","fern",{tile:["#d8d4ca","#2c3038"],walk:"#9a9da6"}),
 'AMERICAN':land_("lush","moss",GREEN,"riverboat","cornhole","BLUES|BEIGNETS|JAZZ|RIBS|CIGARS|PO BOYS",["#b9654a","#d9b48c","#8a6a7c","#7f9a8c"],["#7b3f98","#2f7d4a","#e6a21f"],"#3a2030","#46243a","piano","barrels","fern"),
 'MOUNTAIN WEST':land_("desert","cactus",GREEN,"mesa","agave","CHILES|TAMALES|TURQUOISE|TACOS|RODEO|POTTERY",CLAY,["#24a0a8","#c8322f","#e6a21f"],"#8a5a3c","#b06a42","chile","pots","cactus",{walk:"#c9a888"}),
 'SUN BELT':land_("marsh","moss",GREEN,"bayou","traps","BAIT|GUMBO|ICE HOUSE|CATFISH|FIDDLES|PECANS",["#7f9a8c","#c9b48c","#a8705a"],["#e6a21f","#2f7d4a","#335ea8"],"#54402c","#3f5a52","boil","crates","palm"),
 'MAC':land_("leaves","oak",FALL,"mill","pumpkins","UNION HALL|PIEROGIES|COFFEE|WINGS|BOWLING|DONUTS",RED,["#2f7d4a","#e6a21f","#335ea8"],"#5a4030","#3f4650","bowl","kegs","fern"),
 'CUSA':land_("lush","oak",GREEN,"paddock","hay","TACK|FRIED PIES|FIDDLES|HOT BROWN|BLUEGRASS|SMOKEHOUSE",[...RED,"#d9cdb4"],["#335ea8","#c8322f","#2f7d4a"],"#5a3018","#4a2e1c","saddle","barrels","fern"),
 'A-10':land_("green","oak",BLOOM,"rowhouses","hydrant","CHEESE STEAKS|WATER ICE|COFFEE|PRETZELS|RECORDS|HOAGIES",["#9c4a3c","#b0604a","#7d3f35"],["#c8322f","#335ea8","#2f7d4a"],"#4a3022","#5a2a24","oven","books","fern",{walk:"#a88a7c"}),
 'AMERICA EAST':land_("leaves","birch",FALL,"covered","pumpkins","MAPLE|CHOWDER|CIDER|FLANNEL|CREAMERY|SYRUP",["#e6e0d0","#a84a3c","#8fa0ac"],["#c8322f","#2f7d4a","#335ea8"],"#6b4526","#3c5046","lobster","logs","fir"),
 'ASUN':land_("lush","palm",GREEN,"springs","crates","CITRUS|GATOR TOURS|SMOOTHIE|CUBANOS|SHELLS|KEY LIME",PASTEL,["#f08a2a","#24a0a8","#e65c7a"],"#a07c52","#3f8a86","juice","crates","palm"),
 'BIG SKY':land_("snow","pine",GREEN,"mountains","logs","FLY SHOP|HUCKLEBERRY|SKI RENTAL|ELK CHILI|HATS|TRADING CO",TIMBER,["#335ea8","#c8322f","#2f7d4a"],"#5c3d26","#6b4a30","skis","logs","fir",{cabin:1}),
 'BIG SOUTH':land_("lush","oak",BLOOM,"orchard","crates","PEACHES|FURNITURE|SWEET TEA|BOILED PEANUTS|PIES|QUILTS",[...PALE,"#b9654a"],["#f08a2a","#2f7d4a","#e65c7a"],"#7a5230","#8a9a7c","rockers","crates","fern"),
 'BIG WEST':land_("sand","palm",GREEN,"pier","surfsign","BOARDS|FISH TACOS|SKATE|BURRITOS|SHADES|ACAI",PASTEL,["#e65c7a","#e6a21f","#335ea8"],"#a8865e","#c9764a","cruiser","boards","palm"),
 'CAA':land_("green","oak",GREEN,"lighthouse","traps","OYSTERS|SAILS|COFFEE|CRAB CAKES|MARINA|TAFFY",["#e2e6ea","#8fa8bc","#b9654a"],["#2c6abb","#c8322f","#e7edf4"],"#7d6a52","#2c4a6b","rowboat","crates","fern"),
 'HORIZON':land_("snow","birch",FALL,"lighthouse","snowman","FERRY|FRIES|CUSTARD|CONEYS|MOTORS|KIELBASA",GREY,["#335ea8","#e6a21f","#c8322f"],"#3c3430","#37506b","hockey","kegs","fir",{freighter:1}),
 'IVY LEAGUE':land_("leaves","oak",FALL,"ivy","leafpile","RARE BOOKS|TAILOR|TEA ROOM|CHESS|PRINTS|TWEED",["#8c4438","#9a8f7c","#7a3f35"],["#01563f","#8c2a28","#1a2f55"],"#40231a","#3a2018","oars","books","fern"),
 'MAAC':land_("leaves","oak",FALL,"bridge","pumpkins","PIZZA|FERRY|BAGELS|DINER|CIDER|GELATO",[...RED,"#8a8f9a"],["#c8322f","#2f7d4a","#335ea8"],"#33302f","#2f4a6b","oven","kegs","fern",{tile:["#d9cbb0","#8c332a"]}),
 'MEAC':land_("green","oak",BLOOM,"monument","","HALF SMOKES|JAZZ|CRAB|BOOKS|SOUL FOOD|GO-GO",["#a8604a","#c9b48c","#7a6a8c"],["#e6a21f","#7b3f98","#c8322f"],"#4a2a22","#3a2a5a","drums","books","fern"),
 'MVC':land_("wheat","oak",GREEN,"arch","corn","TOASTED RAVIOLI|CUSTARD|BLUES|POPCORN|HARDWARE|PORK STEAKS",RED,["#c8322f","#335ea8","#e6a21f"],"#6b4526","#3f4a6b","popcorn","kegs","fern"),
 'NEC':land_("snow","oak",["#c8d4e0","#a9b8c8","#dfe8f0"],"skyline","snowman","CHOWDER|COFFEE|SLICES|HARDWARE|BAKERY|CLAMS",[...RED,"#747b88"],["#335ea8","#2f7d4a","#c8322f"],"#4a3428","#2f5a78","hockey","books","fir"),
 'OVC':land_("leaves","oak",FALL,"riverboat","hay","HONKY TONK|HOT CHICKEN|GUITARS|CATFISH|BOOTS|BANJOS",[...RED,"#8a6a4c"],["#e6a21f","#c8322f","#335ea8"],"#5a3018","#6b2a34","guitars","barrels","fern"),
 'PATRIOT':land_("green","oak",FALL,"parade","cannon","TAVERN|MAPS|CHOWDER|CLOCKS|PRINTERS|BAKERY",["#a8543f","#e2d6bf","#8c4a3c"],["#c8322f","#1a2f55","#e7edf4"],"#5a3a24","#2c3f66","oars","barrels","fern",{walk:"#a88a7c"}),
 'SOCON':land_("leaves","fir",GREEN,"ridges","logs","CIDER|TROUT|BANJOS|MOONPIES|QUILTS|HONEY",TIMBER,["#c8322f","#2f7d4a","#e6a21f"],"#5c3d26","#6b4a30","guitars","rockers","fir"),
 'SOUTHLAND':land_("sand","palm",GREEN,"shrimpers","traps","CRAWFISH|BAIT|ZYDECO|SHRIMP|KOLACHES|SNOBALLS",["#8fb0a8","#e2c79a","#c97a5a"],["#e6a21f","#24808a","#c8322f"],"#6b5038","#2f5a58","boil","kegs","palm"),
 'SUMMIT':land_("snow","pine",GREEN,"ice","snowman","HOTDISH|SKATES|COCOA|WALLEYE|MITTENS|LEFSE",TIMBER,["#335ea8","#c8322f","#e6a21f"],"#4f3a2a","#3a5068","hockey","skis","fir"),
 'SWAC':land_("lush","moss",GREEN,"band","cornhole","SOUL FOOD|TURKEY LEGS|RECORDS|FISH FRY|BRASS|TEA CAKES",["#b9654a","#d9b48c","#8c4a3c"],["#e6a21f","#7b3f98","#2f7d4a","#c8322f"],"#4a2a17","#5a3420","drums","speakers","fern"),
 'UAC':land_("desert","scrub",GREEN,"oilfield","agave","CAFE|BRISKET|BOOTS|QUESO|DIESEL|PIE",CLAY,["#335ea8","#c8322f","#e6a21f"],"#6b4526","#8a5a3a","saddle","barrels","cactus"),
 'WCC':land_("sand","palm",GREEN,"beach","surfsign","SURF|SMOOTHIE|COFFEE|TACOS|RECORDS|POKE",PASTEL,["#24cad2","#e6a21f","#e65c7a","#335ea8"],"#7d6750","#2f6f74","boards","crates","palm")};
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
/* the corner by the hoop: table football at home, something local elsewhere */
const still_=()=>{};
const guitar=(g,x,y,z,c)=>{const[a,b]=iso(x,y,z);g.fillStyle=mix(c,-.35);[[0,-8,9],[0,-19,7]].forEach(([i,j,r])=>{g.beginPath();g.arc(a+i+1.4,b+j+.6,r,0,7);g.fill()});g.fillStyle=c;[[0,-8,9],[0,-19,7]].forEach(([i,j,r])=>{g.beginPath();g.arc(a+i,b+j,r,0,7);g.fill()});g.fillStyle="#1d1512";g.beginPath();g.arc(a,b-15,3,0,7);g.fill();limb(g,a,b-20,a,b-47,3.2,"#3a2112");g.fillStyle="#5c3a20";g.fillRect(a-3,b-53,6,7);limb(g,a,b-7,a,b-47,.8,"#f4efe0")};
const drum=(g,x,y,z,r,h,c)=>{const[a,b]=iso(x,y,z);g.fillStyle=mix(c,-.25);g.beginPath();g.ellipse(a,b,r,r*.5,0,0,7);g.fill();g.fillStyle=c;g.fillRect(a-r,b-h,r*2,h);g.fillStyle=mix(c,-.28);g.fillRect(a+r*.35,b-h,r*.65,h);for(let i=-2;i<=2;i++)limb(g,a+i*r*.42,b-h+2,a+i*r*.42+r*.2,b+r*.3,1,"#f4f6ee");g.fillStyle="#e0b13a";g.beginPath();g.ellipse(a,b-h,r+1,r*.5+1,0,0,7);g.fill();g.fillStyle="#f6f3ea";g.beginPath();g.ellipse(a,b-h-1,r-1,r*.5-1,0,0,7);g.fill()};
const CORNERS={
 piano:[(g,b)=>{ob(g,b.x,b.y,b.w,.42,0,42,"#2a1a16");ob(g,b.x,b.y+.42,b.w,.3,20,5,"#3a241c");[0,b.w-.1].forEach(i=>ob(g,b.x+i,b.y+.55,.1,.12,0,20,"#2a1a16"));poly(g,[iso(b.x+.08,b.y+.46,25.4),iso(b.x+b.w-.08,b.y+.46,25.4),iso(b.x+b.w-.08,b.y+.7,25.4),iso(b.x+.08,b.y+.7,25.4)],"#f6f3ea");for(let i=0;i<14;i++)if(i%7!==2&&i%7!==6)poly(g,[iso(b.x+.18+i*.115,b.y+.46,25.8),iso(b.x+.24+i*.115,b.y+.46,25.8),iso(b.x+.24+i*.115,b.y+.6,25.8),iso(b.x+.18+i*.115,b.y+.6,25.8)],"#15100d");const Y=b.y+.42;poly(g,[iso(b.x+.55,Y,40),iso(b.x+1.25,Y,40),iso(b.x+1.25,Y,29),iso(b.x+.55,Y,29)],"#efe6d2");ob(g,b.x+.6,b.y+.86,.7,.3,0,12,"#8c2a3a");mug(g,b.x+1.5,b.y+.2,42)},
  (g,b,now)=>{const[a,c]=iso(b.x+.25,b.y+.2,50);glow(g,a,c,34,"255,190,110",.5);if(calm)return;[0,1,2].forEach(i=>{const k=((now/2600)+i/3)%1;g.globalAlpha=1-k;txt(g,i%2?"\u266a":"\u266b",a+26+Math.sin(k*6+i)*8,c-k*30,S(13),"#ffe9a8","center")});g.globalAlpha=1}],
 boil:[(g,b)=>{[[.15,.1],[.75,.1],[.15,.65],[.75,.65]].forEach(([i,j])=>ob(g,b.x+i,b.y+j,.09,.09,0,12,"#1d2027"));const[a,c]=iso(b.x+.5,b.y+.42,12);g.fillStyle="#8a93a0";g.fillRect(a-17,c-24,34,24);g.beginPath();g.ellipse(a,c,17,8,0,0,7);g.fill();g.fillStyle="#aab4c2";g.fillRect(a-13,c-24,6,30);g.fillStyle="#c9ced6";g.beginPath();g.ellipse(a,c-24,18,8.6,0,0,7);g.fill();g.fillStyle="#b8401f";g.beginPath();g.ellipse(a,c-24,15,6.6,0,0,7);g.fill();[[-8,-25,"#e6c14a"],[3,-27,"#e6c14a"],[7,-23,"#ff6a3a"],[-3,-22,"#ff6a3a"]].forEach(([i,j,k])=>{g.fillStyle=k;g.fillRect(a+i,c+j,5,3)});ob(g,b.x+1.05,b.y+.1,.7,.7,0,16,"#a07850");flat(g,{x:b.x+1.05,y:b.y+.1,w:.7,d:.7},16.4,"#efe6d2",.04);[[1.2,.25],[1.45,.4],[1.25,.58],[1.55,.62]].forEach(([i,j],n)=>disc(g,b.x+i,b.y+j,18,4,n%2?"#e6c14a":"#e0452a",.7))},
  (g,b,now)=>{const[a,c]=iso(b.x+.5,b.y+.42,38);for(let i=0;i<4;i++){const k=calm?i/4:((now/2800)+i/4)%1;g.globalAlpha=(1-k)*.3;g.fillStyle="#e7edf4";g.beginPath();g.arc(a+Math.sin(k*5+i*2)*8,c-k*34,4+k*7,0,7);g.fill()}g.globalAlpha=1;const[u,v]=iso(b.x+.5,b.y+.5,4);glow(g,u,v,30,"90,150,255",.5)}],
 chile:[(g,b)=>{[[.1,.1],[1.15,.1],[.1,.75],[1.15,.75]].forEach(([i,j])=>rod(g,[b.x+i,b.y+j,0],[b.x+i,b.y+j,30],2.6,"#2a2e37"));const[a,c]=iso(b.x+.65,b.y+.45,26);g.fillStyle="#23272f";g.beginPath();g.ellipse(a,c,24,14,.46,0,7);g.fill();for(let i=0;i<16;i++){g.fillStyle=["#4f8a2f","#6fa83f","#c8322f","#3f7a2a"][i%4];g.fillRect(a-16+(i*7)%31,c-8+(i*5)%15,6,3)}g.strokeStyle="#7a808e";g.lineWidth=1.2;for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(a+i*6.6,c-12+i*1.8);g.lineTo(a+i*6.6,c+12+i*1.8);g.stroke()}rod(g,[b.x+1.5,b.y+.2,0],[b.x+1.5,b.y+.2,58],2.6,"#6b4226");for(let i=0;i<13;i++){const p=iso(b.x+1.5,b.y+.2,54-i*3.2);limb(g,p[0],p[1],p[0]+(i%2?6:-6),p[1]+6,3.4,i%3?"#c8322f":"#8c1f1a")}},
  (g,b,now)=>{const[a,c]=iso(b.x+.65,b.y+.5,10);glow(g,a,c,40,"255,140,50",calm?.5:.45+Math.sin(now/130)*.1);for(let i=0;i<4;i++){const h=calm?7:6+Math.abs(Math.sin(now/120+i*2))*7;poly(g,[[a-13+i*8,c+2+i],[a-7+i*8,c+2+i],[a-10+i*8,c-h+i]],i%2?"#ffe08a":"#ff7a2a")}}],
 saddle:[(g,b)=>{[[.2,.1],[1.5,.1],[.2,.75],[1.5,.75]].forEach(([i,j])=>rod(g,[b.x+i,b.y+j,0],[b.x+(i<1?.4:1.3),b.y+.42,28],4,"#8a5a34"));ob(g,b.x+.1,b.y+.32,b.w-.3,.22,26,5,"#a07850");const[a,c]=iso(b.x+.8,b.y+.42,31);g.fillStyle="#5c2f18";g.beginPath();g.moveTo(a-24,c-10);g.quadraticCurveTo(a-8,c+2,a+16,c+2);g.quadraticCurveTo(a+28,c-4,a+25,c+8);g.quadraticCurveTo(a+20,c+16,a+12,c+13);g.lineTo(a+8,c+28);g.lineTo(a-9,c+22);g.lineTo(a-12,c+3);g.quadraticCurveTo(a-26,c+2,a-24,c-10);g.fill();g.fillStyle="#8a4a26";g.beginPath();g.ellipse(a,c+2,17,6.4,.42,0,7);g.fill();limb(g,a+20,c+2,a+22,c-9,5,"#8a4a26");g.strokeStyle="#c9ced6";g.lineWidth=2.4;g.strokeRect(a-5,c+27,10,7);g.strokeStyle="#d8b35a";g.lineWidth=2.6;[9,6].forEach(r=>{const p=iso(b.x+1.45,b.y+.7,22);g.beginPath();g.ellipse(p[0],p[1],r,r*1.3,0,0,7);g.stroke()})},still_],
 bowl:[(g,b)=>{ob(g,b.x,b.y,b.w,b.d,0,9,"#7a4e2d");flat(g,b,9.4,"#d8a868",.06);[.2,.4,.6].forEach(j=>rod(g,[b.x+.1,b.y+j+.05,9.6],[b.x+b.w-.1,b.y+j+.05,9.6],.8,"#a87844"));ob(g,b.x-.02,b.y,.1,b.d,9,24,"#2c4a78");[[.35,.45],[.5,.3],[.5,.6],[.65,.15],[.65,.45],[.65,.75]].reverse().sort((p,q)=>p[0]+p[1]-q[0]-q[1]).forEach(([i,j])=>{const[a,c]=iso(b.x+.75-i,b.y+j,9.5);g.fillStyle="#f6f3ea";g.beginPath();g.ellipse(a,c-5,3.4,5.4,0,0,7);g.fill();g.fillRect(a-1.5,c-15,3,7);g.beginPath();g.arc(a,c-15.5,2.4,0,7);g.fill();g.fillStyle="#c8322f";g.fillRect(a-1.6,c-12.4,3.2,1.8)});[["#335ea8",1.2,.25],["#c8322f",1.5,.5],["#1d2027",1.25,.68]].forEach(([c,i,j])=>{disc(g,b.x+i,b.y+j,16,6.6,c);const p=iso(b.x+i,b.y+j,18);g.fillStyle="#ffffff99";g.fillRect(p[0]-3,p[1]-2,2,2)})},still_],
 oven:[(g,b)=>{const c="#a8543f";ob(g,b.x,b.y,1.5,b.d,0,20,c);const[a,q]=iso(b.x+.75,b.y+.45,20);g.fillStyle=mix(c,.05);g.beginPath();g.ellipse(a,q,34,30,0,Math.PI,7);g.fill();g.beginPath();g.ellipse(a,q,34,14,0,0,Math.PI);g.fill();g.fillStyle=mix(c,-.24);g.beginPath();g.moveTo(a+8,q-29);g.quadraticCurveTo(a+34,q-20,a+34,q);g.lineTo(a+10,q+13);g.fill();for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle="#ffffff14";g.fillRect(a-24+j*12+(i%2)*5,q-20+i*7,8,1.6)}g.fillStyle="#1d1512";g.beginPath();g.ellipse(a-7,q+3,15,14,.2,Math.PI,7);g.fill();g.fillStyle="#ff8a2a";g.beginPath();g.ellipse(a-7,q+3,11,9,.2,Math.PI,7);g.fill();ob(g,b.x+.6,b.y+.1,.24,.24,46,26,"#5b5f6b");rod(g,[b.x+1.7,b.y+.75,0],[b.x+1.62,b.y+.4,52],2.2,"#c9a27a");const p=iso(b.x+1.62,b.y+.4,54);g.fillStyle="#d8b080";g.beginPath();g.ellipse(p[0],p[1]-6,8,10,0,0,7);g.fill()},
  (g,b,now)=>{const[a,c]=iso(b.x+.6,b.y+.7,24);glow(g,a,c,48,"255,150,60",calm?.45:.42+Math.sin(now/150)*.08)}],
 popcorn:[(g,b)=>{[.2,1.15].forEach(i=>{const[a,c]=iso(b.x+i,b.y+.85,7);g.strokeStyle="#e0b13a";g.lineWidth=2.4;g.beginPath();g.arc(a,c,8,0,7);g.stroke();limb(g,a-7,c,a+7,c,1.2,"#e0b13a");limb(g,a,c-7,a,c+7,1.2,"#e0b13a")});ob(g,b.x,b.y,1.4,.8,10,14,"#c8322f");box(g,b.x+.08,b.y+.08,1.24,.64,24,24,"#ffe9a8","#ffe08a","#f0c860");for(let i=0;i<34;i++){const f=i%2,p=f?iso(b.x+.14+(i*.17)%1.1,b.y+.72,26+(i*5)%11):iso(b.x+1.32,b.y+.12+(i*.13)%.54,26+(i*5)%11);g.fillStyle=i%3?"#fffdf2":"#ffe9a8";g.fillRect(p[0]-2,p[1]-2,4.4,4.4)}ob(g,b.x-.04,b.y-.04,1.48,.88,48,7,"#c8322f");const[a,c]=iso(b.x+.7,b.y+.84,49.5);g.save();g.transform(1,.5,0,1,a,c);txt(g,"POPCORN",0,3,D(9),"#fff6dc","center");g.restore()},
  (g,b,now)=>{const[a,c]=iso(b.x+.7,b.y+.4,42);glow(g,a,c,44,"255,215,130",.42);if(calm)return;for(let i=0;i<3;i++){const k=(now/700+i/3)%1;g.fillStyle="#fffdf2";g.fillRect(a-10+i*9,c+4-Math.sin(k*Math.PI)*12,3.6,3.6)}}],
 guitars:[(g,b)=>{ob(g,b.x,b.y+.1,b.w,.7,0,6,"#6b4226");ob(g,b.x+1.15,b.y+.15,.55,.5,6,26,"#23262d");const Y=b.y+.65;poly(g,[iso(b.x+1.2,Y,27),iso(b.x+1.65,Y,27),iso(b.x+1.65,Y,10),iso(b.x+1.2,Y,10)],"#8a7a5c");[["#c97a2f",.22],["#8c2a28",.55],["#e0b96a",.88]].forEach(([c,i])=>guitar(g,b.x+i,b.y+.55,7,c));const p=iso(b.x+1.8,b.y+.8,0);limb(g,p[0],p[1],p[0],p[1]-50,1.8,"#7a808e");limb(g,p[0],p[1]-50,p[0]-8,p[1]-54,1.8,"#7a808e");g.fillStyle="#c9ced6";g.fillRect(p[0]-12,p[1]-57,6,6)},(g,b)=>{const p=iso(b.x+1.42,b.y+.68,29);g.fillStyle="#ff5a4d";g.fillRect(p[0]-1,p[1]-1,2.6,2.6);glow(g,p[0],p[1],9,"255,90,80",.7)}],
 drums:[(g,b)=>{const c=mix(ROOM.key,.06);drum(g,b.x+.5,b.y+.35,0,19,30,c);drum(g,b.x+1.45,b.y+.35,8,12,14,"#c8322f");[[1.3,.2],[1.6,.2],[1.45,.6]].forEach(([i,j])=>rod(g,[b.x+i,b.y+j,0],[b.x+1.45,b.y+.35,9],1.8,"#c9ced6"));const p=iso(b.x+1,b.y+.05,0);limb(g,p[0],p[1],p[0],p[1]-52,1.8,"#7a808e");[["#e6b83a",-52],["#c9942a",-48]].forEach(([k,j])=>{g.fillStyle=k;g.beginPath();g.ellipse(p[0],p[1]+j,15,4.4,.2,0,7);g.fill()});limb(g,...iso(b.x+1.3,b.y+.35,25),...iso(b.x+1.75,b.y+.55,29),2,"#d8b080");limb(g,...iso(b.x+1.35,b.y+.5,25),...iso(b.x+1.6,b.y+.8,29),2,"#d8b080")},still_],
 oars:[(g,b)=>{[.25,1.45].forEach(i=>{rod(g,[b.x+i,b.y+.1,0],[b.x+i,b.y+.75,24],3,"#5c3a20");rod(g,[b.x+i,b.y+.75,0],[b.x+i,b.y+.1,24],3,"#5c3a20")});const P=(i,j,z)=>iso(b.x+i,b.y+j,z);poly(g,[P(-.35,.42,24),P(.3,.68,18),P(1.6,.68,18),P(2.2,.42,24),P(1.6,.66,26),P(.3,.66,26)],"#8a4a26");poly(g,[P(-.35,.42,25),P(.3,.2,26),P(1.6,.2,26),P(2.2,.42,25),P(1.6,.66,26),P(.3,.66,26)],"#c98a4a");poly(g,[P(.35,.42,26.3),P(.6,.3,26.3),P(1.35,.3,26.3),P(1.6,.42,26.3),P(1.35,.56,26.3),P(.6,.56,26.3)],"#4a2816");[["#c8322f",.1],["#f4f6ee",.32]].forEach(([c,i])=>{rod(g,[b.x+i,b.y+.08,0],[b.x+i,b.y+.08,54],2.2,"#d8b080");const p=P(i,.08,56);g.fillStyle=c;g.fillRect(p[0]-4,p[1]-11,8,15)})},still_],
 skis:[(g,b)=>{ob(g,b.x,b.y+.3,b.w,.18,0,5,"#6b4a30");[0,b.w-.1].forEach(i=>ob(g,b.x+i,b.y+.32,.1,.14,5,34,"#6b4a30"));ob(g,b.x,b.y+.34,b.w,.1,30,4,"#8a6440");["#c8322f","#335ea8","#e6a21f","#2f7d4a"].forEach((c,i)=>[0,.13].forEach(o=>{const p=iso(b.x+.25+i*.38+o,b.y+.52,5);g.fillStyle=c;g.fillRect(p[0]-1.8,p[1]-54,3.6,54);g.beginPath();g.arc(p[0],p[1]-54,1.8,0,7);g.fill();g.fillStyle="#ffffffaa";g.fillRect(p[0]-1.8,p[1]-34,3.6,4)}));[[.4,"#c8322f"],[1.1,"#335ea8"]].forEach(([i,c])=>[0,.22].forEach(o=>{ob(g,b.x+i+o,b.y+.62,.16,.28,0,4,"#23262d");ob(g,b.x+i+o,b.y+.62,.16,.15,4,8,c)}))},still_],
 hockey:[(g,b)=>{[[.1,.1],[b.w-.2,.1],[.1,b.d-.2],[b.w-.2,b.d-.2]].forEach(([i,j])=>ob(g,b.x+i,b.y+j,.12,.12,0,17,"#23262d"));ob(g,b.x,b.y,b.w,b.d,15,11,ROOM.key==="#010101"?"#335ea8":mix(ROOM.key,-.1));flat(g,b,26.4,"#eaf3fb",.08);const F=(x0,x1,c)=>poly(g,[iso(b.x+x0,b.y+.08,26.7),iso(b.x+x1,b.y+.08,26.7),iso(b.x+x1,b.y+b.d-.08,26.7),iso(b.x+x0,b.y+b.d-.08,26.7)],c);F(.88,.93,"#c8322f");F(.6,.65,"#335ea8");F(1.16,1.21,"#335ea8")},
  (g,b,now)=>{const t=calm?1:now/420;[["#c8322f",.35],["#335ea8",1.45]].forEach(([c,x],i)=>{const o=Math.sin(t*1.3+i*2)*.22;disc(g,b.x+x,b.y+.45+o,30,5.4,c,.62);disc(g,b.x+x,b.y+.45+o,34,2.8,mix(c,.3),.7)});disc(g,b.x+.9+Math.sin(t)*.42,b.y+.45+Math.sin(t*1.7)*.24,28,3,"#1d2027",.6);const[a,c]=iso(b.x+.9,b.y+.45,58);g.globalAlpha=.16;poly(g,[iso(b.x,b.y+b.d,52),iso(b.x+b.w,b.y+b.d,52),iso(b.x+b.w,b.y+b.d,26),iso(b.x,b.y+b.d,26)],"#dff0ff");g.globalAlpha=1;glow(g,a,c+28,34,"200,225,255",.25)}],
 lobster:[(g,b)=>{ob(g,b.x,b.y,1.5,b.d,0,16,"#6b4226");box(g,b.x+.05,b.y+.05,1.4,b.d-.1,16,24,"#8fd0e6cc","#3f9fc0","#2f7f9c");const P=(i,z)=>iso(b.x+i,b.y+b.d-.05,z);[[.35,21],[.95,24],[.6,31]].forEach(([i,z])=>{const[a,c]=P(i,z);g.fillStyle="#e0452a";g.fillRect(a-5,c-2,10,4);g.fillRect(a-10,c-5,5,4);g.fillRect(a-10,c+1,5,4);g.fillRect(a+5,c-1,4,3)});[[.2,34],[.8,18],[1.2,32]].forEach(([i,z])=>{const[a,c]=P(i,z);g.fillStyle="#ffffff88";g.fillRect(a,c,2.4,2.4)});ob(g,b.x,b.y,1.5,b.d,40,3,"#8a5a34");[0,10].forEach(z=>{ob(g,b.x+1.55,b.y+.2,.42,.6,z,9,"#b98a5a");rod(g,[b.x+1.76,b.y+.8,z],[b.x+1.76,b.y+.8,z+9],1.2,"#5a4028")})},
  (g,b,now)=>{if(!calm)for(let i=0;i<4;i++){const k=(now/2200+i/4)%1,[a,c]=iso(b.x+.25+i*.32,b.y+b.d-.05,18+k*20);g.fillStyle="#ffffffaa";g.fillRect(a,c,2.2,2.2)}const[a,c]=iso(b.x+.75,b.y+.6,26);glow(g,a,c,46,"110,210,255",.28)}],
 rockers:[(g,b)=>{const R=(i,c)=>{[0,.46].forEach(o=>{const p=iso(b.x+i+o,b.y+.1,2),q=iso(b.x+i+o,b.y+.9,2);g.strokeStyle=mix(c,-.3);g.lineWidth=2.6;g.beginPath();g.moveTo(p[0],p[1]-2);g.quadraticCurveTo((p[0]+q[0])/2,(p[1]+q[1])/2+5,q[0],q[1]-2);g.stroke()});ob(g,b.x+i,b.y+.2,.52,.5,12,3,c);[0,.17,.34].forEach(o=>ob(g,b.x+i+o+.03,b.y+.16,.1,.06,15,28,c));ob(g,b.x+i,b.y+.14,.52,.08,42,4,c);[0,.44].forEach(o=>{ob(g,b.x+i+o,b.y+.6,.08,.08,3,22,c);ob(g,b.x+i+o,b.y+.2,.1,.5,24,2.4,c)})};R(0,"#f0ece2");barrel(g,b.x+.92,b.y+.5,0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)poly(g,[iso(b.x+.76+i*.08,b.y+.34+j*.08,23),iso(b.x+.84+i*.08,b.y+.34+j*.08,23),iso(b.x+.84+i*.08,b.y+.42+j*.08,23),iso(b.x+.76+i*.08,b.y+.42+j*.08,23)],(i+j)%2?"#c8322f":"#1d1512");R(1.28,"#f0ece2")},still_],
 juice:[(g,b)=>{ob(g,b.x,b.y+.1,1.6,.65,0,24,"#f4f1e6");for(let i=0;i<8;i++)if(i%2)poly(g,[iso(b.x+i*.2,b.y+.75,24),iso(b.x+i*.2+.2,b.y+.75,24),iso(b.x+i*.2+.2,b.y+.75,0),iso(b.x+i*.2,b.y+.75,0)],"#f08a2a");[[.2,.3],[.4,.45],[.25,.55],[.32,.4]].forEach(([i,j],n)=>disc(g,b.x+i,b.y+j,27+(n===3?6:0),5.4,"#f59a2f"));const[a,c]=iso(b.x+1,b.y+.4,25);g.fillStyle="#ffb84a";g.fillRect(a-7,c-22,14,20);g.fillStyle="#ffffff55";g.fillRect(a-7,c-22,4,20);g.fillStyle="#dfe6ee";g.fillRect(a-8,c-26,16,4);[0,1].forEach(k=>rod(g,[b.x+k*1.55,b.y+.12,24],[b.x+k*1.55,b.y+.12,50],2,"#c9a27a"));for(let i=0;i<8;i++)poly(g,[iso(b.x+i*.2,b.y,54),iso(b.x+i*.2+.2,b.y,54),iso(b.x+i*.2+.2,b.y+.7,46),iso(b.x+i*.2,b.y+.7,46)],i%2?"#f4f1e6":"#f08a2a")},still_],
 cruiser:[(g,b)=>{const Y=b.y+.5,w=[.35,1.45].map(i=>iso(b.x+i,Y,12)),P=(i,z)=>iso(b.x+i,Y,z);w.forEach(([a,c])=>{g.save();g.transform(1,.5,0,1,a,c);g.strokeStyle="#1d2027";g.lineWidth=3.4;g.beginPath();g.arc(0,0,12,0,7);g.stroke();g.strokeStyle="#f4f1e6";g.lineWidth=1.6;g.beginPath();g.arc(0,0,10,0,7);g.stroke();for(let i=0;i<4;i++){const t=i*Math.PI/4;limb(g,-Math.cos(t)*9,-Math.sin(t)*9,Math.cos(t)*9,Math.sin(t)*9,.8,"#c9ced6")}g.restore()});const L1=(p,q,k=3.6,c="#e65c7a")=>limb(g,...P(...p),...P(...q),k,c);L1([.35,12],[.7,28]);L1([.35,12],[.85,11]);L1([.7,28],[.85,11]);L1([.7,28],[1.25,30]);L1([.85,11],[1.25,30]);L1([1.45,12],[1.2,38]);L1([.7,28],[.66,34],3,"#c9ced6");L1([.55,35],[.8,35],6,"#8a5a34");L1([1.2,38],[1.05,42],2.6,"#c9ced6");L1([1.05,42],[.96,41],4,"#8a5a34");ob(g,b.x+1.3,Y-.12,.34,.3,30,10,"#c9a27a");const p=P(1.46,42);[["#ffd046",-4],["#e65c7a",2],["#24cad2",7]].forEach(([c,i])=>{g.fillStyle=c;g.fillRect(p[0]+i-2,p[1]-4,5,5)})},still_],
 rowboat:[(g,b)=>{const P=(i,j,z)=>iso(b.x+i,b.y+j,z);[.3,1.4].forEach(i=>ob(g,b.x+i,b.y+.15,.12,.6,0,7,"#5c3a20"));poly(g,[P(-.1,.72,24),P(1.5,.72,24),P(2,.42,28),P(1.4,.62,7),P(.1,.62,7)],"#2c6abb");poly(g,[P(-.1,.72,25),P(1.5,.72,25),P(2,.42,28),P(1.5,.1,25),P(-.1,.1,25)],"#f4f1e6");poly(g,[P(0,.65,25.4),P(1.45,.65,25.4),P(1.85,.42,27),P(1.45,.17,25.4),P(0,.17,25.4)],"#dff0fa");[[.2,.3],[.5,.5],[.8,.28],[1.05,.52],[1.35,.38],[.35,.42],[.7,.55],[1.2,.25]].forEach(([i,j],n)=>{disc(g,b.x+i,b.y+j,27,5,"#8a93a0",.62);disc(g,b.x+i,b.y+j,28,3,"#f6f3ea",.6);if(n%3===0)disc(g,b.x+i+.14,b.y+j,29,3.4,"#ffe04a",.7)});rod(g,[b.x+.1,b.y+.05,0],[b.x+.1,b.y+.05,52],2.4,"#c9a27a");const p=P(.1,.05,54);g.fillStyle="#c9a27a";g.fillRect(p[0]-4,p[1]-10,8,14)},still_],
 canoe:[(g,b)=>{const P=(i,j,z)=>iso(b.x+i,b.y+j,z);[.35,1.4].forEach(i=>{rod(g,[b.x+i,b.y+.1,0],[b.x+i,b.y+.7,20],3,"#5c3a20");rod(g,[b.x+i,b.y+.7,0],[b.x+i,b.y+.1,20],3,"#5c3a20")});const c="#2f7d4a";poly(g,[P(-.3,.42,34),P(.2,.72,24),P(1.6,.72,24),P(2.1,.42,34),P(1.7,.6,13),P(.1,.6,13)],c);poly(g,[P(-.3,.42,34),P(.2,.72,24),P(1.6,.72,24),P(2.1,.42,34),P(1.6,.14,25),P(.2,.14,25)],"#c9a27a");poly(g,[P(-.05,.42,29),P(.25,.62,24.6),P(1.55,.62,24.6),P(1.85,.42,29),P(1.55,.24,24.6),P(.25,.24,24.6)],"#6b4226");[.5,1.25].forEach(i=>poly(g,[P(i,.2,26),P(i+.14,.2,26),P(i+.14,.66,26),P(i,.66,26)],"#e0c08a"));limb(g,...P(.4,.3,27),...P(1.5,.6,32),2.4,"#e0b13a");const p=P(1.55,.62,33);g.fillStyle="#c8322f";g.beginPath();g.ellipse(p[0],p[1],8,4,.5,0,7);g.fill()},still_],
 arcade:[(g,b)=>{[["#7b3f98","#24cad2"],["#c8322f","#ffd046"]].forEach(([c,k],i)=>{const x=b.x+i*.92,w=.8;ob(g,x,b.y+.05,w,.75,0,24,c);ob(g,x,b.y+.05,w,.38,24,34,c);const Y=b.y+.43;poly(g,[iso(x+.08,Y,46),iso(x+w-.08,Y,46),iso(x+w-.08,Y,28),iso(x+.08,Y,28)],"#0c1118");poly(g,[iso(x+.02,Y,57),iso(x+w-.02,Y,57),iso(x+w-.02,Y,49),iso(x+.02,Y,49)],k);[[.2,.55,"#ff5a4d"],[.42,.6,"#ffe08a"],[.6,.55,"#5fe08a"]].forEach(([u,v,q])=>disc(g,x+u,b.y+v,26,2.4,q,.6));poly(g,[iso(x+.3,b.y+.8,15),iso(x+.5,b.y+.8,15),iso(x+.5,b.y+.8,8),iso(x+.3,b.y+.8,8)],"#e0b13a")})},
  (g,b,now)=>{[["#24cad2",0],["#ffd046",1]].forEach(([c,i])=>{const x=b.x+i*.92,Y=b.y+.43,t=calm?0:Math.floor(now/260);for(let k=0;k<5;k++){const p=iso(x+.16+((k*.23+t*.05*(k%2?1:-1)+9)%.5),Y,31+(k*5)%13);g.fillStyle=k%2?c:"#ff5a9a";g.fillRect(p[0]-1.6,p[1]-1.6,3.6,3.6)}const p=iso(x+.4,Y+.2,40);glow(g,p[0],p[1],28,rgbOf(c).join(","),.3)})}],
 foos:[(g,b)=>foos(g,b),(g,b,n)=>foosLive(g,b,n)],
 smoker:[(g,b)=>{[[.2,.15],[1.5,.15],[.2,.7],[1.5,.7]].forEach(([i,j])=>box(g,b.x+i,b.y+j,.1,.1,0,12,"#0c0d10","#0c0d10","#07080a"));box(g,b.x,b.y+.1,b.w-.45,b.d-.2,11,18,"#3a3f49","#23272f","#171a20");flat(g,{x:b.x,y:b.y+.1,w:b.w-.45,d:b.d-.2},29.2,"#4a505c",.14);box(g,b.x+b.w-.45,b.y+.2,.45,b.d-.4,7,15,"#3a3f49","#23272f","#171a20");
   const Y=b.y+b.d-.1;poly(g,[iso(b.x+.3,Y,25),iso(b.x+1.05,Y,25),iso(b.x+1.05,Y,22),iso(b.x+.3,Y,22)],"#c9ced6");const X=b.x+b.w;poly(g,[iso(X,b.y+.65,18),iso(X,b.y+.3,18),iso(X,b.y+.3,10),iso(X,b.y+.65,10)],"#ff9a3c");box(g,b.x+.12,b.y+.25,.2,.2,29,24,"#1a1d23","#2a2e37","#171a20");
   box(g,b.x+.5,b.y+.3,.75,.35,29,3,"#c9a27a","#8a5a34","#6b4226");[0,.25,.5].forEach(i=>box(g,b.x+.55+i,b.y+.33,.18,.28,32,4,"#a8402a","#7a2a1a","#5c1e12"))},
  (g,b,now)=>{const[a,c]=iso(b.x+.22,b.y+.35,54),[u,v]=iso(b.x+b.w,b.y+.48,14);glow(g,u,v,26,"255,140,50",calm?.4:.36+Math.sin(now/160)*.08);for(let i=0;i<4;i++){const k=calm?i/4:((now/3200)+i/4)%1;g.globalAlpha=(1-k)*.35;g.fillStyle="#cfd6de";g.beginPath();g.arc(a+Math.sin(k*5+i)*5,c-k*42,3+k*7,0,7);g.fill()}g.globalAlpha=1}],
 stove:[(g,b)=>{box(g,b.x-.1,b.y-.05,b.w+.1,b.d+.1,0,4,"#7a7f8a","#5b5f6b","#454955");[[.35,.12],[1.25,.12],[.35,.68],[1.25,.68]].forEach(([i,j])=>box(g,b.x+i,b.y+j,.1,.1,4,7,"#0c0d10","#0c0d10","#07080a"));box(g,b.x+.3,b.y+.08,1.1,.74,10,26,"#2f333c","#1d2027","#14161b");box(g,b.x+.24,b.y+.02,1.22,.86,36,3,"#454a55","#2a2e37","#1d2027");box(g,b.x+.75,b.y+.3,.2,.2,39,58,"#23262d","#343943","#1a1d23");
   const Y=b.y+.82;poly(g,[iso(b.x+.45,Y,30),iso(b.x+1.25,Y,30),iso(b.x+1.25,Y,15),iso(b.x+.45,Y,15)],"#ff8a2a");[0,.2,.4].forEach(i=>box(g,b.x+1.5,b.y+.1+i,.28,.18,4,6,"#a06d42","#8a5a34","#c29a6a"));[0,.2].forEach(i=>box(g,b.x+1.5,b.y+.2+i,.28,.18,10,6,"#a06d42","#8a5a34","#c29a6a"))},
  (g,b,now)=>{const Y=b.y+.82,f=i=>calm?0:Math.sin(now/110+i*2.1)*2.6;for(let i=0;i<5;i++){const[a,c]=iso(b.x+.54+i*.155,Y,16);g.fillStyle=i%2?"#ffe08a":"#ff5a2a";g.beginPath();g.moveTo(a-3,c);g.lineTo(a+3,c+1.5);g.lineTo(a+f(i)*.4,c-9-f(i));g.fill()}const[u,v]=iso(b.x+.85,Y+.5,12);glow(g,u,v,70,"255,150,60",calm?.4:.38+Math.sin(now/190)*.05,.7)}],
 boards:[(g,b)=>{box(g,b.x,b.y+.3,b.w,.14,0,8,"#c9a27a","#a8804e","#8a6538");box(g,b.x,b.y+.3,.1,.14,8,30,"#c9a27a","#a8804e","#8a6538");box(g,b.x+b.w-.1,b.y+.3,.1,.14,8,30,"#c9a27a","#a8804e","#8a6538");
   [["#e65c7a","#fff8e8",56],["#fff8e8","#24cad2",64],["#e6a21f","#c8322f",58],["#24cad2","#fff8e8",50]].forEach(([c,k,h],i)=>{const[a,d]=iso(b.x+.3+i*.4,b.y+.5,3);g.fillStyle="#0004";g.beginPath();g.ellipse(a+1.5,d-h/2+1,6.4,h/2,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(a,d-h/2,6.2,h/2,0,0,7);g.fill();g.fillStyle=k;g.fillRect(a-1,d-h+4,2,h-8);g.fillRect(a-5.6,d-h*.45,11.2,3)});box(g,b.x,b.y+.24,b.w,.08,30,4,"#c9a27a","#a8804e","#8a6538")},()=>{}]};
/* the piece against the left wall, under the flags */
const SIDES={
 books(g,b){ob(g,b.x,b.y,.45,b.d,0,58,"#5c3a20");const X=b.x+.45,C=["#8c2a28","#2f5a48","#1a2f55","#c9942a","#6b3f7a","#b98a5a"];[6,23,40].forEach((z,r)=>{poly(g,[iso(X,b.y+b.d-.08,z+14),iso(X,b.y+.08,z+14),iso(X,b.y+.08,z),iso(X,b.y+b.d-.08,z)],"#1d1209");for(let i=0;i<15;i++){const a=b.y+.12+i*.118,h=9+(i*5+r*3)%5;if((i+r*4)%8===6)continue;poly(g,[iso(X,a+.1,z+h),iso(X,a,z+h),iso(X,a,z),iso(X,a+.1,z)],C[(i*5+r*2)%6])}})},
 barrels(g,b){[[.3,.35,0],[.3,.95,0],[.3,1.55,0],[.3,.65,23],[.3,1.25,23]].forEach(([i,j,z])=>barrel(g,b.x+i,b.y+j,z,"#94592c"))},
 kegs(g,b){[[.35,0],[.95,0],[1.55,0],[.65,23],[1.25,23]].forEach(([j,z])=>barrel(g,b.x+.3,b.y+j,z,"#a4adb9"))},
 logs(g,b){[0,b.d-.1].forEach(j=>ob(g,b.x,b.y+j,.5,.1,0,52,"#5c3a20"));for(let r=0;r<5;r++)for(let i=0;i<7-(r%2);i++){const y=b.y+.22+i*.26+(r%2)*.13;disc(g,b.x+.5,y,6+r*9,4.8,"#7a5033",1.05);disc(g,b.x+.5,y,6+r*9,3.5,["#d8b080","#c99a68","#e2c096"][(i+r)%3],1.05)}},
 crates(g,b){const C=["#f08a2a","#6fa83f","#ffd046","#c8322f","#f59a2f"];[[.1,0,0],[1.02,0,1],[.55,20,2]].forEach(([j,z,n])=>{ob(g,b.x,b.y+j,.5,.86,z,14,"#b98a5a");[5,10].forEach(k=>rod(g,[b.x+.5,b.y+j,z+k],[b.x+.5,b.y+j+.86,z+k],1,"#7a5630"));for(let i=0;i<6;i++)disc(g,b.x+.14+(i%2)*.22,b.y+j+.16+(i>>1)*.26,z+16,4.6,C[(n*2+(i%3===2))%5])})},
 hay(g,b){[[.05,0],[1,0],[.5,17]].forEach(([j,z])=>{ob(g,b.x,b.y+j,.55,.9,z,16,"#d8b35a");[5,11].forEach(k=>rod(g,[b.x+.55,b.y+j,z+k],[b.x+.55,b.y+j+.9,z+k],1.1,"#94743a"))});const p=iso(b.x+.5,b.y+1,40);g.fillStyle="#8a5a34";g.beginPath();g.ellipse(p[0],p[1],15,6,.1,0,7);g.fill();g.fillRect(p[0]-7,p[1]-11,14,10);g.fillStyle="#c8322f";g.fillRect(p[0]-7,p[1]-4,14,2.4)},
 pots(g,b){[["#c8663c",.3,13,22],["#24808a",.95,10,16],["#d9a273",1.5,12,26]].forEach(([c,j,r,h])=>{const[a,q]=iso(b.x+.3,b.y+j,0);g.fillStyle=c;g.beginPath();g.ellipse(a,q-h*.45,r,h*.52,0,0,7);g.fill();g.fillStyle=mix(c,-.26);g.beginPath();g.ellipse(a+r*.35,q-h*.45,r*.6,h*.5,0,0,7);g.fill();g.fillStyle=mix(c,-.1);g.fillRect(a-r*.5,q-h-3,r,6);g.fillStyle="#f4e6c8";g.fillRect(a-r*.9,q-h*.5,r*1.8,2.2);for(let i=-2;i<3;i++)g.fillRect(a+i*r*.36,q-h*.5+4,2.6,2.6)})},
 boards(g,b){[["#e65c7a","#fff8e8",.25,58],["#ffd046","#335ea8",.68,64],["#24cad2","#fff8e8",1.1,54],["#fff8e8","#c8322f",1.52,60]].forEach(([c,k,j,h])=>{const[a,q]=iso(b.x+.25,b.y+j,0);g.fillStyle="#0005";g.beginPath();g.ellipse(a+2,q-h/2,6.6,h/2,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(a,q-h/2,6.4,h/2,0,0,7);g.fill();g.fillStyle=k;g.fillRect(a-1,q-h+4,2,h-8);g.fillRect(a-5.8,q-h*.38,11.6,3.4)})},
 skis(g,b){ob(g,b.x,b.y,.12,b.d,30,4,"#8a6440");["#c8322f","#335ea8","#e6a21f","#2f7d4a","#f4f6ee"].forEach((c,i)=>[0,.12].forEach(o=>{const[a,q]=iso(b.x+.25,b.y+.2+i*.36+o,0);g.fillStyle=c;g.fillRect(a-1.8,q-56,3.6,56);g.fillStyle="#0003";g.fillRect(a-1.8,q-30,3.6,4)}))},
 speakers(g,b){[[0,0,34],[1,0,34],[.5,34,22]].forEach(([j,z,h])=>{ob(g,b.x,b.y+j,.5,.9,z,h,"#23262d");const s=(k,r)=>{const[a,q]=iso(b.x+.5,b.y+j+.45,z+k);g.save();g.transform(1,-.5,0,1,a,q);g.fillStyle="#4a505c";g.beginPath();g.arc(0,0,r,0,7);g.fill();g.fillStyle="#0c0d10";g.beginPath();g.arc(0,0,r*.72,0,7);g.fill();g.fillStyle="#8a93a0";g.beginPath();g.arc(0,0,r*.25,0,7);g.fill();g.restore()};s(h*.38,h>30?11:8);if(h>30)s(h*.8,4.6)})},
 rockers(g,b){[.15,1.15].forEach(j=>{const c="#a8703f";ob(g,b.x,b.y+j,.06,.6,13,30,c);ob(g,b.x,b.y+j,.52,.6,11,3,c);[0,.52].forEach(o=>{ob(g,b.x+.44,b.y+j+o,.08,.08,2,22,c);ob(g,b.x,b.y+j+o,.52,.08,23,2.4,c)});rod(g,[b.x-.05,b.y+j+.62,1],[b.x+.7,b.y+j+.62,1],2.6,mix(c,-.3))})}};
const POTS={
 fir(g,x,y){[[15,-3,20],[12,-16,18],[8,-28,17]].forEach(([w,j,h],i)=>{poly(g,[[x-w,y+j],[x+w,y+j],[x,y+j-h]],["#256a3d","#2f7d4a","#3f9a5c"][i]);["#ffd27a","#ff5a4d","#7fd0ff"].forEach((c,n)=>{g.fillStyle=c;g.fillRect(x-w*.5+n*w*.42,y+j-3-(n%2)*5,2.6,2.6)})})},
 cactus(g,x,y){const c="#4f8a55",d="#35683d";limb(g,x,y,x,y-30,10,c);limb(g,x+3,y-1,x+3,y-30,3,d);limb(g,x,y-12,x-10,y-12,5,d);limb(g,x-10,y-12,x-10,y-21,5,c);limb(g,x,y-16,x+10,y-16,5,d);limb(g,x+10,y-16,x+10,y-27,5,c);g.fillStyle="#e65c7a";g.fillRect(x-3,y-38,6,4)},
 palm(g,x,y){limb(g,x,y,x+1,y-24,4,"#9a7048");[[-20,2],[-16,-9],[-6,-15],[7,-15],[17,-9],[21,2]].forEach(([i,j],n)=>{g.fillStyle=n%2?"#3f9a5c":"#2f7d4a";g.beginPath();g.moveTo(x+1,y-24);g.quadraticCurveTo(x+i*.5,y-32+j,x+i,y-20+j);g.quadraticCurveTo(x+i*.5,y-25+j,x+1,y-21);g.fill()})}};
function plant(g,b){box(g,b.x,b.y,b.w,b.d,0,15,"#3a2112","#a8522c","#7e3b1f");const[x,y]=iso(b.x+b.w/2,b.y+b.d/2,15),k=POTS[land().pot];if(k)return k(g,x,y);[[-15,-17],[-9,-29],[0,-35],[9,-28],[15,-16],[-5,-15],[6,-14]].forEach(([a,c],i)=>{g.fillStyle=["#2f7d4a","#3f9a5c","#256a3d"][i%3];g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+a*.25-5,y+c*.7,x+a,y+c);g.quadraticCurveTo(x+a*.7+5,y+c*.4,x,y);g.fill()})}
function trophies(g,b){box(g,b.x,b.y,b.w,b.d,0,42,"#5d3c25","#3b2414","#4a2e1c");const X=b.x+b.w,q=(a,c,z,h,k)=>poly(g,[iso(X,c,z+h),iso(X,a,z+h),iso(X,a,z),iso(X,c,z)],k);q(b.y+.12,b.y+b.d-.12,10,28,"#ffcf87");q(b.y+.12,b.y+b.d-.12,6,4,"#2a190f");
 for(let i=0;i<5;i++){const[x,y]=iso(X,b.y+b.d-.38-i*.46,11);const c=i%2?"#cfd6de":"#e6a21f",k=mix(c,-.3);g.fillStyle=k;g.fillRect(x-4,y-3,8,3);g.fillRect(x-1.2,y-8,2.4,5);g.fillStyle=c;g.fillRect(x-4,y-17,8,8);g.fillRect(x-6.5,y-16,2.5,4);g.fillRect(x+4,y-16,2.5,4);g.fillStyle="#ffffffaa";g.fillRect(x-2.5,y-16,1.8,5)}}
function juiceBits(g){const[x,y]=iso(COUNTER.x+4.6,2.6,40);[0,1,2].forEach(i=>{const a=x-10+i*9,b=y-4+i*4.5;g.fillStyle="#c9ced6";g.fillRect(a,b-15,3,15);g.fillRect(a-1,b-15,6,3);g.fillStyle=["#c8322f","#e6a21f","#2f7d4a"][i];g.fillRect(a-.5,b-23,4,9)})}
const COUCH={top:58,x:11.95,y:5.4,w:3.1,d:.85,h:34,draw:couch},COFFEE={x:12.6,y:7.3,w:1.7,d:.7,h:34,draw:coffee},FOOS={x:5.4,y:10.2,w:1.8,d:.9,h:62,draw:(g,b)=>CORNERS[land().corner][0](g,b),live:(g,b,n)=>CORNERS[land().corner][1](g,b,n)},SIDE={x:.12,y:4.35,w:.6,d:1.95,h:64,draw:(g,b)=>SIDES[land().side](g,b)},CASE={x:.12,y:1.2,w:.5,d:2.5,h:46,draw:trophies};
const PLANTS=[[15.3,4.4],[7.85,.35],[.25,11.3],[15.35,8.6]].map(([x,y])=>({x,y,w:.45,d:.45,h:58,draw:plant}));
TABLES.forEach(t=>Object.assign(t,{w:TWID,d:TDEP,draw:(g,b)=>table(g,b),live:(g,b,n)=>candle(g,b,n)}));COUNTER.draw=g=>{counter(g);juiceBits(g)};JUKE.draw=g=>juke(g);JUKE.live=(g,b,n)=>jukeLive(g,b,n);HOOP.draw=g=>hoops(g);HOOP.top=130;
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
 // back bar: lit shelves of soda and mugs
 onRight(g,COUNTER.x,112,g=>{rr(g,0,0,206,82,3,"#2a190f");const q=g.createLinearGradient(0,0,0,82);q.addColorStop(0,LIGHT[inside().light][0]);q.addColorStop(1,LIGHT[inside().light][1]);rr(g,5,5,196,72,2,q);
  const C=["#c8322f","#2f7d4a","#e6a21f","#335ea8","#f2ead8","#7b3f98"];for(let s=0;s<3;s++){const by=27+s*24;for(let i=0;i<15;i++){const x=10+i*12.8;if((i+s)%4===3){rr(g,x,by-10,8,10,1,"#fff6e2");g.strokeStyle="#fff6e2";g.lineWidth=1.4;g.beginPath();g.arc(x+9,by-5,2.6,-1.5,1.5);g.stroke()}else{const c=C[(i*5+s*2)%6];rr(g,x,by-12,7,12,1.5,c);rr(g,x+2,by-17,3,6,1,c);rr(g,x,by-8,7,3,0,"#ffffffaa")}}g.fillStyle="#3a2112";g.fillRect(5,by,196,3)}});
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
const TOPS={
 cloth(g,t){ob(g,t.x+.3,t.y+.3,TWID-.6,.5,0,20,"#3a2416");box(g,t.x,t.y,TWID,TDEP,19,8,"#f4efe4","#e2dccd","#bdb7a8");for(let i=0;i<12;i++)for(let j=0;j<6;j++)if((i+j)%2)quad(g,t.x+i*.2,t.y+j*TDEP/6,.2,TDEP/6,27.2,mix(ROOM.key,.08)+"d9");for(let i=0;i<12;i+=2)poly(g,[iso(t.x+i*.2,t.y+TDEP,27),iso(t.x+i*.2+.2,t.y+TDEP,27),iso(t.x+i*.2+.2,t.y+TDEP,19),iso(t.x+i*.2,t.y+TDEP,19)],mix(ROOM.key,-.1)+"b0")},
 slab(g,t){[.2,TWID-.4].forEach(i=>ob(g,t.x+i,t.y+.15,.2,TDEP-.3,0,21,"#2a180e"));box(g,t.x,t.y,TWID,TDEP,20,7,"#5a3420","#3b2114","#2c180e");quad(g,t.x+.06,t.y+.06,TWID-.12,TDEP-.12,27.2,"#633a24");for(let i=0;i<9;i++){const x=t.x+.25+(i*.71)%1.9,y=t.y+.18+(i*.37)%.7;rod(g,[x,y,27.4],[x+.12,y+.05*(i%3),27.4],1,"#3b2114")}},
 round(g,t){[.6,1.8].forEach(i=>{const[a,b]=iso(t.x+i,t.y+TDEP/2,0);g.fillStyle="#14161b";g.beginPath();g.ellipse(a,b,13,6.4,0,0,7);g.fill();g.fillRect(a-2.4,b-24,4.8,24);g.fillStyle="#2a180e";g.beginPath();g.ellipse(a,b-22,30,15,0,0,7);g.fill();g.fillStyle=mix(ROOM.key,-.25);g.beginPath();g.ellipse(a,b-26,30,15,0,0,7);g.fill();g.fillStyle="#b98a5a";g.beginPath();g.ellipse(a,b-27,27,13,0,0,7);g.fill()})},
 barrel(g,t){[.5,1.9].forEach(i=>barrel(g,t.x+i,t.y+.6,0,"#94592c"));box(g,t.x,t.y,TWID,TDEP,22,5,"#a8733f","#74492a","#57361e");[.27,.55,.82].forEach(j=>rod(g,[t.x+.04,t.y+j,27.3],[t.x+TWID-.04,t.y+j,27.3],1,"#74492a"))},
 news(g,t){[[.15,.12],[TWID-.27,.12],[.15,TDEP-.24],[TWID-.27,TDEP-.24]].forEach(([i,j])=>ob(g,t.x+i,t.y+j,.12,.12,0,22,"#7a8a90"));box(g,t.x,t.y,TWID,TDEP,22,5,"#d9d4c6","#8a8f86","#6b7068");[[.08,.1],[.86,.04],[1.6,.14]].forEach(([i,j])=>{quad(g,t.x+i,t.y+j,.74,.88,27.3,"#eeeadd");for(let k=0;k<5;k++)rod(g,[t.x+i+.08,t.y+j+.16+k*.15,27.5],[t.x+i+.64,t.y+j+.16+k*.15,27.5],1,"#a8a598")});for(let i=0;i<15;i++){const q=iso(t.x+.85+(i*.23)%.75,t.y+.32+(i*.31)%.5,28+(i%4)*2.4);g.fillStyle=i%5===4?"#e6c14a":i%2?"#d9402f":"#b8301f";g.fillRect(q[0]-3,q[1]-2,6,4)}},
 mosaic(g,t){[.25,TWID-.45].forEach(i=>ob(g,t.x+i,t.y+.3,.2,.5,0,22,"#23262d"));box(g,t.x,t.y,TWID,TDEP,22,5,"#5c3a20","#4a2c18","#38200f");const C=["#1f8a94","#efe6d2","#e6b84a","#c8523c"];for(let i=0;i<11;i++)for(let j=0;j<5;j++)quad(g,t.x+.1+i*.2,t.y+.06+j*.2,.18,.18,27.3,C[(i*i+j*3)%4])}};
function bareTable(g,t){const f=TOPS[inside().table];if(f)return f(g,t);box(g,t.x+.95,t.y+.35,.5,.4,0,22,"#1a120d","#1a120d","#120c08");box(g,t.x,t.y,TWID,TDEP,22,5,"#8a5a34","#5c3a20","#472b17");
 poly(g,[iso(t.x+.08,t.y+.08,27),iso(t.x+TWID-.08,t.y+.08,27),iso(t.x+TWID-.08,t.y+TDEP-.08,27),iso(t.x+.08,t.y+TDEP-.08,27)],"#966540")}
function table(g,t){bareTable(g,t);const paper=inside().table==="news";
 mug(g,t.x+.45,t.y+.3,27);mug(g,t.x+1.9,t.y+.8,27);mug(g,t.x+1.2,t.y+.25,27);
 {const[a,b]=iso(t.x+2.05,t.y+.35,27);rr(g,a-6.5,b-15,13,15,1.5,"#f4f6ee");txt(g,String(t.n),a,b-3.5,D(13),"#12160d","center")}
 if(paper)return;const[x,y]=iso(t.x+1.15,t.y+.6,27);g.fillStyle="#e7edf4";g.beginPath();g.ellipse(x,y,11,5.5,0,0,7);g.fill();["#e6a21f","#f0bd3e","#d98a1b","#c8322f"].forEach((c,i)=>poly(g,[[x-7+i*3.5,y+1],[x-3+i*3.5,y+1],[x-5+i*3.5,y-6]],c))}
function mug(g,x,y,z){const[a,b]=iso(x,y,z);rr(g,a-3.5,b-9,7,9,1.5,"#c9772c");rr(g,a-3.5,b-10,7,3,1.5,"#fff6e2");g.strokeStyle="#fff6e2";g.lineWidth=1.3;g.beginPath();g.arc(a+4,b-5,2.6,-1.5,1.5);g.stroke()}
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
 [.6,1.8,3.6,5.4].forEach(i=>mug(g,c.x+i,2.7,40))}
// Seats at the tables. The bar keeps its stools.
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
 [[1.6,9.9],[1.75,10.4],[1.3,10.6]].forEach(p=>ball(g,...iso(p[0],p[1],h.h+5)))}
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
const dayName=day=>{const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date());if(day===today)return 'today';
  const d=new Date(day+'T12:00:00Z'),ago=(Date.parse(today+'T12:00:00Z')-d)/86400e3;return ago<=1?'yesterday':ago<7?d.toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'}):d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})};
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
 SEATS.forEach(s=>s.sofa||o.push([depth(s)-.005,()=>(!s.bar&&CHAIRS[inside().seat]||stool)(g,s)]));people.forEach(p=>o.push([depth(p),()=>person(g,p,now)]));o.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());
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
function showRing(on,focus){if(!on===ring.hidden)return;ring.hidden=!on;$$('emote').setAttribute('aria-expanded',String(on));if(on){[...ring.children].forEach((b,i)=>{const c=b.querySelector('canvas'),q=c.getContext('2d');q.clearRect(0,0,c.width,c.height);q.imageSmoothingEnabled=false;const f=sprite(me,false,false,false,0,EMOTES[i][0],false),m=f.fx+f.x0;framed(c,f,m-24,Math.min(f.head[1]-8,f.sy-26),m+24,f.sy+16)});placeRing();if(focus)ring.firstChild.focus()}else if(focus)$$('emote').focus()}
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
function avatar(p){const c=el('canvas','lgFace'),f=sprite(p,false,false,false,0,'',false),[x0,y0,x1,y1]=f.head;c.width=c.height=80;c.setAttribute('aria-hidden','true');framed(c,f,x0-3,y0-5,x1+3,y1+5);return c}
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
function tookSeat(s){tell('You sat down. '+zoneName(s.z)+'.');clearTimeout(seatTimer);seatTimer=setTimeout(()=>{if(me.seat!==s||HIDDEN||PRIVATE||seatSent===HALL+s.id)return;const room=HALL;lbPost('lounge-save',{...who(),seat:s.id,room}).then(d=>{if(d?.ok)seatSent=room+s.id})},4000)}
function wear(look){me.look={...look};pup=look.pet!=='none'?{...(pup||{x:me.x+.7,y:me.y+.3,dir:0,path:[],seat:null,ph:2}),coat:look.pet}:null;if(pup&&blocked(pup.x,pup.y)){pup.x=me.x;pup.y=me.y}}
function seatRegulars(){
  regulars.forEach(p=>{if(p.seat)p.seat.by=null});const mine=g_(()=>myProfileId());regulars=[];
  REGS.filter(r=>r&&r.pid!==mine&&(r.room||'')===HALL).slice(0,20).forEach(r=>{
    const s=SEATS.find(s=>s.id===r.seat&&!s.by)||SEATS.find(s=>s.z===String(r.seat).split(':')[0]&&!s.by)||SEATS.find(s=>!s.by&&s.z!==me.seat?.z);if(!s)return;
    const p=mk(r.name,r.team,{pid:r.pid,day:r.day,look:cleanLook(r.look)||looksFor(r.pid)});s.by=p;p.seat=s;p.x=s.x;p.y=s.y;p.dir=s.dir;
    if(p.look.pet!=='none'){const q=[[.62,.1],[-.62,.1],[.1,.62],[.1,-.62]].find(o=>!blocked(s.x+o[0],s.y+o[1]));if(q)p.pal={x:s.x+q[0],y:s.y+q[1],dir:0,path:[],coat:p.look.pet,ph:p.ph}}
    regulars.push(p)});
  people=[sully,dot,...regulars,me]}
// Walk into another room: its own look, screen, results, flags and fans.
function enter(h,say){
  HALL=h;if(me.seat){me.seat.by=null;me.seat=null}clearTimeout(seatTimer);me.path=[];me.then=null;me.x=14.4;me.y=10.5;me.dir=1;if(pup){pup.x=me.x;pup.y=me.y;pup.path=[]}
  zone='';PANE='game';GAME=bigGame();PAST=pastResults();redress();arrange();seatRegulars();dirty=true;if(!root)return;
  showFan(null);$$('door').textContent='Room: '+hallName(h);drawSide();kick();if(say)tell(`You walked into the ${hallName(h)} Lounge.`)}
function drawRooms(){
  const box=$$('roomList'),here=new Map(),on=new Set(),home=LEAGUE_OF.get(String(g_(()=>gameConference({name:me.team}))||'').toLowerCase());box.textContent='';
  REGS.forEach(r=>here.set(r.room||'',(here.get(r.room||'')||0)+1));(g_(()=>DATA.matches)||[]).forEach(m=>{const L=liveScore(m);if(L&&!L.final)sidesOf({home:m.home?.name,away:m.away?.name},m).forEach(k=>on.add(k))});
  ['',...halls().sort((a,b)=>(b===home)-(a===home))].forEach(h=>{const b=btn('lgRoom','',()=>{store.set('room',h);show(null);if(h!==HALL)enter(h,true)}),n=here.get(h)||0,look=dress(h);
    b.style.setProperty('--c',look.glow);b.setAttribute('aria-pressed',String(h===HALL));b.append(el('b','',hallName(h)),el('span','',h===HALL?'You are here':on.has(h)?'Live game':n?`${n} ${n===1?'fan':'fans'}`:''));if(on.has(h)&&h!==HALL)b.classList.add('live');box.append(b)})}
let loadedAt=0;
// Called on a timer, and by paintLiveScores() whenever the live board changes.
function refreshGame(){const h=hallNow();if(h!==HALL)return enter(h);const p=pastResults();if(JSON.stringify(p)!==JSON.stringify(PAST)){PAST=p;kick();if(root&&PANE==='past'&&$$('panel').querySelector('.lgPast'))drawSide()}
  const x=bigGame(),was=GAME;if(JSON.stringify(x)===JSON.stringify(was))return;GAME=x;redress();kick();if(!root)return;if(!zone||zone==='couch'||zone==='bar')drawSide();if(x&&was&&x.home===was.home&&x.hs!=null&&(x.hs!==was.hs||x.as!==was.as))act('Cheer',sully)}
async function load(){
  enter(hallNow());
  if(!LEADERBOARD_URL||Date.now()-loadedAt<60000){drawSide();return}loadedAt=Date.now();
  const again=()=>{dirty=true;drawSide();kick()};
  talkLoad();const t0=Date.now(),wait=setInterval(()=>{const c=talkComp();if((TALK_TOPICS[c]!==undefined&&TALK_TOPICS[c]!==null&&TALK_MINE[c])||Date.now()-t0>15000){clearInterval(wait);again()}},250);
  fetch(LEADERBOARD_URL+'?action=lounge').then(r=>r.json()).then(d=>{if(!d?.ok)throw 0;REG_STATE='ok';REGS=d.regulars||[];seatRegulars();again()}).catch(()=>{if(!regulars.length)REG_STATE='failed';drawSide()});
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
const POSES={stand:'',cheer:'Cheer',wave:'Wave',toast:'Raise a glass',five:'High five',groan:'Groan'},SHOWN=[['bio','Description'],['team','Team'],['picks',"Pick 'Em"],['since','Fan since'],['seen','Last visit'],['badges','Badges']];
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
function cardParts(f,p,last){
  const st=p?.stats,lvl=st?.level?.level,L=f.look,top=el('div','lgFanTop'),who=el('div'),out=[cardStrip(f),top];top.innerHTML=profileAvatarHTML(p||{name:f.name,pid:f.pid},'md');
  who.append(el('b','lgFanName',p?.name||f.name));if(lvl!=null)who.append(el('small','',`${profileClassYear(lvl).name}, level ${lvl}`));top.append(who);
  const facts=el('dl','lgFacts'),fact=(k,v)=>{const r=el('div');r.append(el('dt','',k),el('dd','',v));facts.append(r)};
  if(shows(L,'team')&&(p?.team||f.team))fact('Team',homeShort(p?.team||f.team));
  if(shows(L,'picks')&&st)fact("Pick 'Em",st.graded?`${st.hits} of ${st.graded} right`:'No graded picks yet');
  if(shows(L,'since')&&p?.fanSince)fact('Fan since',String(p.fanSince));
  if(shows(L,'seen')&&last)fact('Last here',last.replace(/^./,c=>c.toUpperCase()));
  if(shows(L,'bio')&&p?.bio)out.push(el('p','lgFanBio',p.bio));if(facts.children.length)out.push(facts);
  const on=shows(L,'badges')&&p&&!p.badgesOff&&st?profileShownBadges(st).slice(0,5):[];
  if(on.length){const l=el('div','lgBadges');l.innerHTML=on.map(id=>profileBadgeImg(id,profileBadgeName(id,st))).join('');out.push(l)}
  return out}
let MINE=null,mineAsked=false;
function cardEditor(){
  const g=el('div','lgCardEdit'),pre=el('div','lgFanCard still'),side=el('div','lgCardOpts');if(!mineAsked){mineAsked=true;lbPost('profile-mine',who()).then(d=>{MINE=d?.profile||null;if(TAB==='card'&&MODE==='locker')drawLocker()})}
  pre.style.setProperty('--k',cardColour({...me,look:TRY}));pre.append(...cardParts({...me,look:TRY,name:myName()},MINE||{name:myName(),team:me.team,stats:null},'today'));
  const f=el('fieldset','lgShows');f.append(el('legend','lgLabel','Show on my card'));SHOWN.forEach(([k,n],i)=>{const l=el('label','lgShow'),c=el('input');c.type='checkbox';c.checked=TRY.show[i]==='1';c.dataset.key='show:'+k;c.addEventListener('change',()=>{TRY={...TRY,show:TRY.show.slice(0,i)+(c.checked?1:0)+TRY.show.slice(i+1)};drawLocker()});l.append(c,el('span','',n));f.append(l)});
  side.append(swatches('cardc'),tiles('cardbg'),tiles('pose'),f);g.append(pre,side);return g}
function saveState(err){
  const need=LOOK_KEYS.map(k=>[k,lockOf(k,TRY[k])]).filter(x=>x[1]),b=$$('lsave');
  b.disabled=!!err||!!need.length||SAVING||!LEADERBOARD_URL;b.textContent=SAVING?'Saving…':'Save look';
  $$('lnote').textContent=err||(need.length?need.map(([k,n])=>`${LOOKS[k][TRY[k]]} unlocks at level ${n}`).join('. ')+'.':'')}
async function saveLook(){
  SAVING=true;saveState();const look={...TRY},d=await lbPost('lounge-save',{...who(),look});SAVING=false;
  if(d?.ok){SAVED=look;wear(look);store.set('look',JSON.stringify(look));openLocker(false);tell('Look saved.')}else saveState(d?.error||'That did not save. Try again.')}
function openLocker(on){MODE=on?'locker':'room';root.classList.toggle('inLocker',on);$$('locker').hidden=!on;if(on){showRing(false);TRY={...me.look};TURN=0;drawLocker();$$('ltabs').querySelector('[aria-pressed=true]').focus({preventScroll:true})}else{drawSide();size();wake();$$('openLocker').focus()}}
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
  const box=$$('fan'),p=FANS.get(f.pid)?.p;box.style.setProperty('--k',cardColour(f));box.replaceChildren(...cardParts(f,p,dayName(f.day)));
  if(!p)box.append(el('p','lgFanBio',failed?'The rest of this profile could not load.':'Loading…'));
  box.append(btn('lgBtn wide','View full profile',()=>openProfile(f.pid)));placeFan()}
function placeFan(){
  if(!regulars.includes(fanUp))return showFan(null);
  const box=$$('fan'),b=bodyBox(fanUp),l=b.x*sc+cx,r=(b.x+b.w)*sc+cx,w=box.offsetWidth,h=box.offsetHeight;
  const x=r+10+w<=vw-8?r+10:l-10-w>=8?l-10-w:Math.max(8,Math.min(vw-w-8,(l+r-w)/2)),y=Math.max(8,Math.min(vh-h-8,b.y*sc+cy-20));
  box.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`}
/* ---------- things to do ---------- */
let popped=null;
function show(id){['hoops','juke','rooms'].forEach(k=>$$(k).hidden=k!==id);if(id==='rooms')drawRooms();if(id==='hoops')newGame();if(id==='juke')drawMoods();if(id){popped=document.activeElement;($$(id).querySelector('[aria-pressed=true]')||$$(id).querySelector('button')).focus()}else if(popped){popped=null;cv.focus({preventScroll:true})}}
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
 <button type="button" class="lgBtn lgDoor" data-lg="door" aria-haspopup="true">Room: Matchday</button>
 <div class="lgCorner"><button type="button" class="lgBtn" data-lg="emote" aria-expanded="false">Emote</button><button type="button" class="lgBtn" data-lg="openLocker">Locker room</button><button type="button" class="lgBtn" data-lg="sideShow" hidden>Show panel</button></div>
 <section class="lgFanCard" data-lg="fan" aria-label="Fan card" hidden></section>
 <section class="lgPop" data-lg="hoops" aria-label="Pop-a-shot" hidden><h3>Pop-a-shot</h3><div class="lgMeter"><i></i><b data-lg="mk"></b></div><p data-lg="hs" role="status"></p><div class="lgRow"><button type="button" class="lgBtn main" data-lg="shoot">Shoot</button><button type="button" class="lgBtn" data-close>Leave</button></div></section>
 <section class="lgPop" data-lg="juke" aria-label="Jukebox" hidden><h3>Set the mood</h3><div class="lgRow" data-lg="moods"></div><div class="lgRow"><button type="button" class="lgBtn" data-close>Leave</button></div></section>
 <section class="lgPop lgRooms" data-lg="rooms" aria-label="Rooms" hidden><div class="lgRoomsHead"><h3>Pick a room</h3><button type="button" class="lgBtn" data-close>Close</button></div><div class="lgRoomList" data-lg="roomList"></div></section></div>
<aside class="lgSide" aria-label="Lounge panel"><header class="lgHead"><h3 data-lg="zone" tabindex="-1"></h3><div class="lgHeadBtns"><button type="button" class="lgBtn" data-lg="stand">Stand up</button><button type="button" class="lgBtn" data-lg="sideHide">Hide</button></div></header>
 <div class="lgPanel" data-lg="panel"></div>
 <footer class="lgFoot"><h3 class="lgLabel">Go to</h3><div class="lgGo" data-lg="go"></div><label class="lgShow"><input type="checkbox" data-lg="show"><span data-lg="showText">Show me as a regular</span></label></footer></aside>
<section class="lgLocker" data-lg="locker" aria-label="Locker room" hidden><div class="lgFit"><canvas data-lg="big" role="img" aria-label="Your fan"></canvas><div class="lgCard"><div><h3 data-lg="lname"></h3><p data-lg="lteam"></p></div><button type="button" class="lgBtn" data-lg="lturn">Turn around</button></div><dl class="lgLevel"><dt data-lg="llevel"></dt><dd data-lg="lnext"></dd></dl></div>
 <div class="lgWardrobe"><header class="lgHead"><h3>Locker room</h3><div class="lgHeadBtns"><button type="button" class="lgBtn" data-lg="lshuffle">Shuffle</button><button type="button" class="lgBtn" data-lg="lundo">Undo changes</button></div></header><div class="lgTabs" data-lg="ltabs" role="group" aria-label="What to change"></div><div class="lgBox" data-lg="lbox"></div><footer class="lgSave"><p data-lg="lnote" role="status"></p><button type="button" class="lgBtn" data-lg="lback">Cancel</button><button type="button" class="lgBtn main" data-lg="lsave">Save look</button></footer></div></section>
<p class="srOnly" data-lg="status" role="status"></p></div>`;
  root=host.firstElementChild;cv=$$('c');g=cv.getContext('2d');bg=document.createElement('canvas');ring=$$('ring');
  EMOTES.forEach(([k,n],i)=>{const b=btn('','',()=>{emote(k);showRing(false);cv.focus({preventScroll:true})}),c=el('canvas');c.width=c.height=136;c.setAttribute('aria-hidden','true');const a=-Math.PI/2+i*Math.PI*2/5;b.style.left=Math.round(Math.cos(a)*78)+'px';b.style.top=Math.round(Math.sin(a)*78)+'px';b.append(c,el('span','',n));ring.append(b)});
  [['bar','Bar'],['couch','Couch'],['hoops','Pop-a-shot'],['juke','Jukebox'],['dog','Pet Blitz'],['t','Free table']].forEach(([z,n])=>{const b=btn('lgBtn',n,()=>go(z==='t'?(TABLES.find(t=>t.id!==zone&&SEATS.some(s=>s.z===t.id&&!s.by))||TABLES[0]).id:z));b.dataset.go=z;$$('go').append(b)});
  TABS.forEach(([k,n])=>{const b=btn('lgTab',n,()=>{TAB=k;drawLocker()});b.dataset.key='tab:'+k;$$('ltabs').append(b)});
  Object.keys(MOODS).forEach(m=>$$('moods').append(btn('lgBtn',m,()=>{mood=m;store.set('mood',m);dirty=true;drawMoods();kick()})));
  root.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>show(null)));
  $$('emote').addEventListener('click',()=>showRing(ring.hidden,true));$$('door').addEventListener('click',()=>{showRing(false);show($$('rooms').hidden?'rooms':null)});$$('openLocker').addEventListener('click',()=>openLocker(true));$$('lback').addEventListener('click',()=>openLocker(false)/* the draft is dropped: the saved look was never touched */);$$('lsave').addEventListener('click',saveLook);$$('lshuffle').addEventListener('click',shuffleLook);$$('lundo').addEventListener('click',()=>{TRY={...me.look};TURN=0;drawLocker()});$$('lturn').addEventListener('click',()=>{TURN=1-TURN;paintBig()});$$('shoot').addEventListener('click',shoot);$$('stand').addEventListener('click',standUp);$$('sideHide').addEventListener('click',()=>setSide(false,true));$$('sideShow').addEventListener('click',()=>setSide(true,true));if(store.get('side')==='off')setSide(false);
  $$('show').addEventListener('change',async e=>{const hidden=!e.target.checked;HIDDEN=hidden;const d=await lbPost('lounge-save',{...who(),hidden});if(!d?.ok){HIDDEN=!hidden;tell('That did not save. Try again.')}else tell(hidden?'You are hidden from the regulars.':'You can be seen as a regular.');seatSent='';drawSide()});
  cv.addEventListener('pointerdown',e=>{touch=e.pointerType!=='mouse'});$$('stage').addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')overFan(null)});$$('fan').addEventListener('pointerenter',()=>clearTimeout(fanTimer));
  cv.addEventListener('pointermove',e=>{const q=spot(e),f=fanAt(q),h=f?null:q.s;if(e.pointerType==='mouse'){overFan(f);cv.style.cursor='pointer'}if(h!==hover){hover=h;kick()}});cv.addEventListener('click',click);
  cv.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key.startsWith('Arrow')){keys[e.key]=true;if(!e.repeat)move(.07);e.preventDefault();kick()}else if(/^[1-5]$/.test(e.key)){emote(EMOTES[e.key-1][0]);e.preventDefault()}});
  root.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!ring.hidden)showRing(false,true);else if(!$$('hoops').hidden||!$$('juke').hidden||!$$('rooms').hidden)show(null);else if(MODE==='locker')openLocker(false)});
  addEventListener('keyup',e=>{keys[e.key]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});document.addEventListener('visibilitychange',wake);
  new ResizeObserver(()=>{if(MODE==='room'&&VIEW==='lounge'){size();kick()}}).observe($$('stage'));
  new ResizeObserver(()=>{if(MODE==='locker'&&VIEW==='lounge')paintBig()}).observe($$('big').parentElement);
  if(document.fonts)document.fonts.ready.then(()=>{dirty=true;kick()});
  const pickSpot=()=>{for(let i=0;i<20;i++){const x=1+Math.random()*14,y=3+Math.random()*8;if(!blocked(x,y)&&!SEATS.some(s=>Math.hypot(s.x-x,s.y-y)<.8))return[x,y]}},every=(ms,f)=>setInterval(()=>{if(active())f()},ms);
  if(!calm){
  every(7000,()=>{const q=pickSpot();if(q&&!dot.path.length)walk(dot,...q)});
  every(11000,()=>{const q=pickSpot();if(q&&!dog.path.length&&!(dog.love&&performance.now()-dog.love<4000))dog.path=route(dog,{x:q[0],y:q[1]})});
  every(6500,()=>{sully.path=[{x:COUNTER.x+.7+Math.random()*5,y:1.35}];sully.then=()=>{sully.dir=1}})}
  every(500,()=>{if(pup&&Math.hypot(pup.x-me.x,pup.y-me.y)>1.25){const q=[[.75,.2],[-.75,.2],[.2,.75],[.2,-.75]].map(o=>({x:me.x+o[0],y:me.y+o[1]})).find(q=>!blocked(q.x,q.y));if(q)pup.path=route(pup,q)}});
  every(30000,refreshGame);
  wear(cleanLook(g_(()=>JSON.parse(store.get('look')||'null')))||looksFor(g_(()=>deviceId())));}
window.MatchdayLounge={
  open(host){if(!root||!host.contains(root)){me.name=myName();build(host);size()}me.name=myName();load();wake()},
  live(){if(root&&VIEW==='lounge')refreshGame()},
  wake(){if(root){if(MODE==='room')size();wake()}},
};
})();
