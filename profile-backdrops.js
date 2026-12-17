/* Profile backdrops drawn as SVG scenes (Build 1216ZH, owner approved all
   eight on 2026-12-16). Every shape is generated here from a fixed seed, so
   there is no artwork to license. The page keeps its own shell, header and
   cards on top; a scene sits behind them: a field pattern over the whole
   profile and a drawing across the top, cropped to the profile's width. */
(function(){
let seed=24
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const path=(d,c,ext='')=>'<path d="'+d+'" fill="'+c+'" '+ext+'/>'
const line=(d,c,w=2,ext='')=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" '+ext)
const circ=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const g=(t,s)=>'<g transform="'+t+'">'+s+'</g>'
const sky=(a,b)=>'<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs><rect x="-1100" width="3200" height="240" fill="url(#sky)"/>'
const stars=(n)=>rep(n,()=>circ(~~(3200*rnd()-1100),~~(155*rnd()),rnd()*1.3+.4,'#ffffff99'))
const lights=(x,y,z,c)=>g('translate('+x+' '+y+') scale('+z+') rotate(-7)',path('M-4 0H4L8 255H-8Z M-51-25H51V25H-51Z',c)+line('M-45 20L0 62 45 20M-43 31H43',c,4)+rep(24,i=>circ(i%8*12-42,Math.floor(i/8)*13-13,4.7,'#fff9da'))+circ(0,0,74,'#ffffe414')+circ(0,0,54,'#ffffe415'))
const palm=(x,y,z)=>g('translate('+x+' '+y+') scale('+z+')',path('M0 0Q35 90 23 220H6Q26 95 -4 0Z','#211737')+rep(9,i=>g('rotate('+(i*29-110)+')',path('M0 0Q50 -49 98 23Q73 6 58 7L53 -4 54 6 40 5 32 -6 35 5Q14 2 0 6Z','#211737'))))
const stadium=(c,a)=>path('M-1100 50Q500 350 2100 50V240H-1100Z',c)+rep(8,i=>line('M-1100 '+(60+14*i)+'Q500 '+(360+14*i)+' 2100 '+(60+14*i),a,4,'stroke-dasharray="6 4"'))+lights(-450,70,.8,c)+lights(1470,70,.8,c)
const sun=sky('#9e3567','#ff9561')+circ(616,135,99,'#ffda75')+rep(5,i=>path('M511 '+(139+13*i)+'h211v'+(3+i)+'H511Z','#f97a55'))+rep(24,()=>path('M'+~~(rnd()*1000)+' '+~~(rnd()*137)+'l'+~~(rnd()*150)+' -3 -20 4Z','#ffd18466'))+rep(200,i=>path('M'+(i*16-1100)+' 234v-'+~~(42+68*rnd())+'h19V240Z','#632750'))+lights(258,96,.85,'#371b43')+lights(745,119,.57,'#371b43')+stadium('#201833','#813954')+palm(88,83,1.05)+palm(174,132,.56)+palm(912,88,1.04)+palm(830,132,.5)
const chalk='#ecfff4',mint='#72f4ad'
const boardBase=sky('#114e49','#092c30')+rep(65,i=>line('M'+(50*i-1100)+' 0v240','#ffffff14',1))+rep(6,i=>line('M-1100 '+i*50+'h3200','#ffffff14',1))+line('M-1100 143H2100','#dbf8ee70',2,'stroke-dasharray="9 10"')+g('rotate(-4 480 136)',rep(5,i=>line('M'+(350+i*52)+' 170a15 14 0 1 0 .1 0',chalk,4))+rep(7,i=>g('translate('+[72,307,393,475,548,649,908][i]+' '+[99,110,91,123,85,112,82][i]+')',line('M-12 -12L12 12M-12 12L12 -12',chalk,5)))+rep(4,i=>line('M'+[160,249,722,835][i]+' 165a15 14 0 1 0 .1 0',mint,4))+line('M161 153V45H352m-21 -15 22 15-22 15 M721 157V66L609 3m228 155V60m-14 19 14-20 14 20 M250 150Q250 56 514 50m-20-13 22 13-21 14',mint,5,'stroke-linecap="round" stroke-linejoin="round"')+line('M450 225Q568 238 672 131T790 53',chalk,3,'stroke-dasharray="8 10"'))
const board=boardBase+[-1050,1050].map(x=>g('translate('+x+' 0)',boardBase.slice(boardBase.indexOf('<g transform')))).join('')
const hoops=sky('#1f1739','#403067')+rep(65,i=>line('M'+(i*52-1100)+' 0l-200 240','#9182da22',1))+rep(3,i=>line('M-1100 '+(-16+i*46)+'L2100 '+(241+i*46),'#c6baff55',3))+g('translate(359 144) rotate(-13)',circ(0,0,177,'#ff6934')+path('M-160 74Q-32 169 157 -81A177 177 0 0 1-160 74','#df402b')+line('M-175 0H175M0 -176V176M-117 -133C-31 -58 -31 60 -117 133M117 -133C31 -58 31 60 117 133','#251834',10))+g('translate(689 45) rotate(9)',rep(11,i=>[1,-1].map(dir=>line('M'+(i*25-125)+' 22'+rep(6,j=>'L'+((i-5)*Math.max(14,24-2*j)+dir*(j%2===0?14:-7))+' '+(61+38*j)),'#ffefdc',3.8)).join(''))+path('M-148 0H148V24H-148Z','#ff4c28')+path('M-148 0H148V7H-148Z','#ffae4a'))
const edgeCourt=[-425,1425].map(x=>line('M'+x+' -40v320m0 -255a95 95 0 1 0 1 0','#fff4',6)).join('')
const vintage=sky('#132531','#132531')+rep(6,i=>line('M-1100 '+(90+26*i)+'H370 C500 '+(90+26*i)+' 548 '+(-58+26*i)+' 698 '+(-58+26*i)+'H2100',['#f7dfae','#fbb448','#ef633c','#bd343e','#277880','#6ccaba'][i],27))+rep(3,i=>g('translate('+(126+i*55)+' 44)',path('M0 -17L5 -5 18 -5 8 4 11 17 0 9 -11 17 -8 4 -18 -5 -5 -5Z','#f8e6c5')))+rep(76,i=>line('M'+(667+20*i)+' 240l78 -105','#fcd79733',3))
const alpine=sky('#103258','#82d8df')+stars(124)+circ(696,71,48,'#ffefd6')+rep(3,k=>path('M-1100 240'+rep(129,i=>'L'+(i*25-1100)+' '+~~(68+k*46+rnd()*72))+'V240Z',['#5999bf','#2b6091','#183858'][k]))+path('M110 222L318 26 395 99 467 54 642 220Z','#31577f')+path('M218 121L318 26 395 99 467 54 547 130 468 93 439 119 450 91 393 138 322 67 298 113 304 80Z','#c9edf3')+rep(200,i=>g('translate('+(i*16-1100)+' 222) scale('+(rnd()*.74+.18)+')',path('M0 -121L-24 -63 -11 -68 -33 -21 -18 -25 -42 20H42L18 -25 33 -21 11 -68 24 -63Z','#102339')))+lights(75,51,.96,'#081f33')+lights(860,67,.88,'#081f33')+stadium('#071d32','#366489')+stars(60)
const flag=sky('#401329','#170f22')+rep(14,i=>path('M'+i*80+' 0l-140 240h34l140 -240Z','#ffffff06'))+rep(25,i=>g('translate('+(i*135-1126)+' '+(-58+24*Math.cos(i*1.5))+')',path('M0 0H118V243L59 210 0 243Z',['#a62b41','#eab657','#265975','#ede3c8'][i%4])+line('M8 0V228L59 200 110 228V0M7 79H111M7 88H111',i%4===3?'#963444':'#fff1cd',4)+g('translate(59 144)',path('M0 -33L9 -10 35 -10 14 6 22 31 0 16 -22 31 -14 6 -35 -10 -9 -10Z',i%4===3?'#963444':'#fff1cd'))))
const turf=sky('#155744','#07342e')+g('rotate(-15 500 120)',rep(36,i=>path('M'+(i*100-1200)+' -600h100V850h-100Z',i%2?'#84ce671c':'#0000')+line('M'+(i*100-1200)+' -600V850','#eaffdb80',3))+rep(160,i=>line('M'+(i*20-1100)+' 3v17m0 168v17','#eeffeeb0',4))+'<text x="500" y="162" text-anchor="middle" fill="#f6f3db" stroke="#f6f3db" stroke-width="5" font-size="131" font-family="Georgia" font-weight="bold" letter-spacing="13">50</text>'+path('M332 107l27 -14v28Z M649 107l-27 -14v28Z','#fff4db')+path('M780 -210h53V480h-53Z','#f9f3d7')+path('M794 -210h26V480h-26Z','#f88733'))
const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
function digit(n,x){return g('translate('+x+' 37) skewX(-5)',rep(7,i=>g(['translate(0 0)','translate(86 0) rotate(90)','translate(86 81) rotate(90)','translate(0 162)','translate(0 81) rotate(90)','rotate(90)','translate(0 81)'][i],path('M4 0L13 -9H72L81 0 72 9H13Z',digits[n].includes('abcdefg'[i])?'#ff5534':'#3d2026'))))}
const buzzer=sky('#121421','#090b12')+rep(2,i=>g('translate('+(i?1000:0)+' 0) scale('+(i?-1:1)+' 1)',rep(34,j=>path('M'+(j*38-1106)+' 0l95 120 -95 120h18l95 -120 -95 -120Z',j%2?'#df302c':'#6e2433'))))+path('M238 9H762V231H238Z','#080a11')+line('M238 9H762V231H238Z','#e94232',5)+digit(0,275)+digit(0,390)+circ(500,80,11,'#ff5534')+circ(495,150,11,'#ff5534')+digit(0,533)+digit(1,646)+rep(100,i=>line('M'+(i*10)+' 0v240','#0003',1.6))+rep(48,i=>line('M-1100 '+i*5+'h3200','#0004',1))
const data=[['Sunset Bowl',sun,'#632750'],['Playbook',board,'#114e49'],['Above the Net',hoops+edgeCourt,'#403067'],['Varsity',vintage,'#995132'],['Alpine Kickoff',alpine,'#245278'],['Rafters',flag,'#7f2739'],['Midfield',turf,'#155744'],['Last Second',buzzer,'#7c252c']]

const fields=[
['#171131','repeating-radial-gradient(ellipse 135% 650px at 50% -210px,transparent 0 42px,#ffbb9950 43px 45px,transparent 46px 56px),linear-gradient(#883254,#321630 66%,#100f1f)'],
['#0c4338','repeating-linear-gradient(0deg,#d0ffea14 0 1px,transparent 1px 58px),repeating-linear-gradient(90deg,#d0ffea14 0 1px,transparent 1px 58px),linear-gradient(#155e50,#05262c)'],
['#2a1753','repeating-linear-gradient(53deg,#ffcfda25 0 2px,transparent 2px 72px),repeating-linear-gradient(-53deg,#ffcfda25 0 2px,transparent 2px 72px),linear-gradient(#443064,#1a1128)'],
['#132531','linear-gradient(128deg,transparent 0 44%,#f1c48a 44% 47%,#ee983c 47% 50%,#cd5130 50% 53%,#982c3d 53% 56%,#22626a 56% 59%,#62b4a2 59% 62%,transparent 62%)'],
['#0c2339','repeating-linear-gradient(125deg,transparent 0 75px,#83bcdb16 76px 78px),linear-gradient(#265684,#142d4d 60%,#071625)'],
['#431329','repeating-linear-gradient(90deg,#511832 0 115px,#d4a75d 115px 119px,#182c40 119px 234px,#d4a75d 234px 238px)'],
['#155744','repeating-linear-gradient(75deg,#174932 0 108px,#d9f0c366 109px 112px,#113e29 113px 220px,#d9f0c366 221px 224px)'],
['#170d15','radial-gradient(#fb66502e 1.25px,transparent 1.6px) 0 0/7px 7px,linear-gradient(100deg,#600d1a,#170e18 26% 74%,#600d1a)']]

const IDS=['sunset','playbook','abovenet','varsity','alpine','rafters','midfield','lastsecond'];
// Volume 4 (owner approved all eight, 2026-12-16): Fifty Yard, Center Court,
// The Diamond, Final Lap, Flow State, Net Ripple, Red Stitch and Topspin. Kept
// in its own block so its helpers cannot collide with the first volume's. Its
// midfield artwork is "fiftyyard" here: "midfield" was already taken.
{
const at=(x,y,s)=>g('translate('+x+' '+y+')',s)
const mirror=s=>s+g('translate(1000 0) scale(-1 1)',s)
const ring=(x,y,r,c,w)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>'
const ink='#fff1cb', mint='#b9ffdb',white='#fff'
const field=sky('#078265','#064936')+at(500,0,rep(27,i=>at((i-13)*92,0,path('M0 0H92V240H0Z',i%2?'#001e261f':'#65ffad14')+line('M0 0V240','#ffffff99',2)+rep(5,k=>line('M'+(18.4*k)+' 33v11m0 116v11',white,2))))+line('M0 0V240',white,4)+g('translate(-62 68) skewX(-9)',path('M4 0H56V13H18V26H48L56 34V64L48 72H10L2 64V52H18V59H40V39H4Z M80 0H118L126 8V64L118 72H80L72 64V8Z M88 13V59H110V13Z',white,'fill-rule="evenodd"')))+line('M-1100 16H2100M-1100 190H2100',mint,4)
const court=sky('#e09c50','#b95822')+rep(16,i=>at(-1100,i*16,rep(24,j=>at(j*149+rnd()*65,0,path('M0 0H148V15H0Z',rnd()<.5?'#fff79d33':'#672d131f')))))+mirror(path('M-1100 0H87V240H-1100Z','#6f2432')+path('M87 49H234V163H87Z','#8e2735')+line('M87 0V240M87 49H234V163H87M87 -66H169A180 180 0 0 1 169 278H87',ink,4)+ring(234,106,57,ink,3)+line('M116 78V134',white,5)+ring(130,106,10,white,3))+circ(500,106,84,'#69203a')+ring(500,106,84,ink,4)+ring(500,106,73,'#ed935a',3)+line('M500 0V240',ink,3)+g('translate(500 106) rotate(25)',circ(0,0,50,'#ff9428')+line('M-50 0H50M0 -50V50M-34 -36Q-4 0 -34 36M34 -36Q4 0 34 36','#69203a',5))
const diamond=sky('#227746','#063832')+rep(23,i=>g('rotate('+(i*8-88)+' 500 211)',path('M500 211L463 -380H537Z',i%2?'#95d34240':'#12402921')))+path('M500 201L363 64Q500 -64 637 64Z','#da7840')+g('translate(500 108) rotate(45)',path('M-68 -68H68V68H-68Z','#d37d46')+path('M-53 -53H53V53H-53Z','#278352')+rep(4,i=>g('rotate('+90*i+')',path('M-72 -72H-59V-59H-72Z',white))))+circ(500,108,14,'#ed9452')+line('M494 108H506',white,4)+line('M240 -59L500 201 760 -59',white,3)+mirror(line('M-900 171Q-50 225 328 4','#ffca62',7))
const track=sky('#621832','#241434')+rep(24,i=>at(0,32*i-323,path('M-1100 144H263C540 144 454 -129 772 -129H2100V-96H772C454 -96 540 177 263 177H-1100Z',['#9c2452','#cc3458','#ee504a','#ff8856','#febb71','#602056'][i%6])+line('M-1100 144H263C540 144 454 -129 772 -129H2100','#ffede2',2)))
const flow=sky('#172166','#050e33')+rep(42,i=>line('M-1100 100Q-80 '+(i*21-380)+' 239 '+(i*10-96)+'C430 '+(i*11-225)+' 574 '+(420-i*10)+' 771 '+(i*8-77)+'S1220 '+(i*16-240)+' 2100 109',['#3ca6ff','#51dfff','#7c77ff','#ae6cff'][Math.floor(i/11)],3))
const net=sky('#092144','#007e91')+rep(2,j=>g(j?'translate(1000 0) scale(-1 1)':'',rep(58,i=>line('M'+(i*40-650)+' -10q'+(180*Math.sin(i*.12))+' 105 102 270','#73ffe7',2))))+rep(9,i=>line('M-1100 '+(i*35)+'Q500 '+(i*35-55)+' 2100 '+(i*35),'#94ffff96',1.5))
const seams=sky('#731438','#281239')+mirror(rep(13,i=>line('M'+(435-i*53)+' -15q-127 121 0 270',i===0?'#ffdfab':'#f04473',i===0?6:2))+rep(14,i=>{let t=i/14;return g('translate('+(435-254*t*(1-t))+' '+(-15+242*t+28*t*t)+') rotate('+(45-90*t)+')',line('M-22 -7L0 3 22 -7','#ffca99',6))}))
const spin=sky('#10383c','#062126')+rep(30,i=>g('translate(500 104) rotate('+(i*6)+')', '<ellipse rx="'+(49+i*4)+'" ry="'+(40+i*1.6)+'" fill="none" stroke="'+(i%3?'#c7fa50':'#56edb9')+'" stroke-width="2.5"/>'))+mirror(rep(19,i=>ring(-106,117,50+i*16,'#7bffbd88',3)))
const data4=[['Fifty Yard',field],['Center Court',court],['The Diamond',diamond],['Final Lap',track],['Flow State',flow],['Net Ripple',net],['Red Stitch',seams],['Topspin',spin]]
const fields4=[
['#062b22','repeating-linear-gradient(90deg,#107856 0 90px,#95e8b9 90px 92px,#116849 92px 182px,#95e8b9 182px 184px)'],
['#491b25','repeating-linear-gradient(#ac4b2933 0 18px,#641b2255 18px 20px),linear-gradient(90deg,#842532 4%,#eca95f 4% 96%,#842532 96%)'],
['#042e24','repeating-conic-gradient(from -4deg at 50% 0,#156338 0 8deg,#208143 8deg 16deg)'],
['#51173c','repeating-linear-gradient(150deg,#a72449 0 30px,#ffdba7 30px 32px,#dc4659 32px 62px,#ffdba7 62px 64px)'],
['#071035','repeating-radial-gradient(ellipse at center,#615cdc 0 2px,#192467 3px 12px)'],
['#07334b','repeating-linear-gradient(60deg,#6bede780 0 2px,transparent 2px 40px),repeating-linear-gradient(-60deg,#6bede780 0 2px,transparent 2px 40px),linear-gradient(#026373,#021b43)'],
['#260e24','repeating-radial-gradient(ellipse at center,#de3760 0 2px,#521032 3px 32px)'],
['#102a26','repeating-radial-gradient(ellipse at 50% 0,#99ff95 0 2px,#0a3230 3px 18px)']]
const IDS4=['fiftyyard','centercourt','thediamond','finallap','flowstate','netripple','redstitch','topspin']
data.push(...data4);fields.push(...fields4);IDS.push(...IDS4);
}
let uid=0;
const observers=new WeakMap();
function sceneHTML(i){
  const n=++uid;
  const art=data[i][1].replace(/id="sky"/g,'id="bdSky'+n+'"').replace(/url\(#sky\)/g,'url(#bdSky'+n+')');
  return '<div class="bdPattern" style="background:'+fields[i][1]+'"></div><div class="bdSkyline"><svg viewBox="0 0 1000 240" preserveAspectRatio="xMidYMid meet" focusable="false">'+art+'</svg></div>';
}
function fit(host){
  const svg=host.querySelector(':scope>.bdScene svg'),sky=host.querySelector(':scope>.bdScene .bdSkyline');
  if(!svg||!sky)return;
  const h=sky.clientHeight||240,w=Math.max(1,host.clientWidth)*240/h;
  svg.setAttribute('viewBox',(500-w/2)+' 0 '+w+' 240');
}
// Puts the scene for `id` behind `host`'s content, or removes it for any
// other backdrop. Safe to call again after the host re-renders.
function mount(host,id){
  if(!host)return;
  const old=host.querySelector(':scope>.bdScene');
  const i=IDS.indexOf(id);
  if(i<0){if(old)old.remove();return}
  if(old&&old.dataset.bd===id){fit(host);return}
  if(old)old.remove();
  const el=document.createElement('div');
  el.className='bdScene';el.dataset.bd=id;el.setAttribute('aria-hidden','true');
  el.style.setProperty('--base',fields[i][0]);
  el.innerHTML=sceneHTML(i);
  host.prepend(el);
  fit(host);
  if(typeof ResizeObserver==='function'&&!observers.has(host)){
    const ro=new ResizeObserver(()=>fit(host));ro.observe(host);observers.set(host,ro);
  }
}
window.MatchdayBackdrops={ids:IDS,names:data.map(d=>d[0]),base:i=>fields[i][0],mount};
})();
