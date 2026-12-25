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
const vintage=sky('#132531','#132531')+rep(6,i=>line('M-1100 '+(90+26*i)+'H370 C500 '+(90+26*i)+' 548 '+(-58+26*i)+' 698 '+(-58+26*i)+'H2100',['#f7dfae','#fbb448','#ef633c','#bd343e','#277880','#6ccaba'][i],27))+rep(3,i=>g('translate('+(126+i*55)+' 44)',path('M0 -17L5 -5 18 -5 8 4 11 17 0 9 -11 17 -8 4 -18 -5 -5 -5Z','#f8e6c5')))+rep(76,i=>line('M'+(667+20*i)+' 240l78 -105','#fcd79733',3))
const alpine=sky('#103258','#82d8df')+stars(124)+circ(696,71,48,'#ffefd6')+rep(3,k=>path('M-1100 240'+rep(129,i=>'L'+(i*25-1100)+' '+~~(68+k*46+rnd()*72))+'V240Z',['#5999bf','#2b6091','#183858'][k]))+path('M110 222L318 26 395 99 467 54 642 220Z','#31577f')+path('M218 121L318 26 395 99 467 54 547 130 468 93 439 119 450 91 393 138 322 67 298 113 304 80Z','#c9edf3')+rep(200,i=>g('translate('+(i*16-1100)+' 222) scale('+(rnd()*.74+.18)+')',path('M0 -121L-24 -63 -11 -68 -33 -21 -18 -25 -42 20H42L18 -25 33 -21 11 -68 24 -63Z','#102339')))+lights(75,51,.96,'#081f33')+lights(860,67,.88,'#081f33')+stadium('#071d32','#366489')+stars(60)
const flag=sky('#401329','#170f22')+rep(14,i=>path('M'+i*80+' 0l-140 240h34l140 -240Z','#ffffff06'))+rep(25,i=>g('translate('+(i*135-1126)+' '+(-58+24*Math.cos(i*1.5))+')',path('M0 0H118V243L59 210 0 243Z',['#a62b41','#eab657','#265975','#ede3c8'][i%4])+line('M8 0V228L59 200 110 228V0M7 79H111M7 88H111',i%4===3?'#963444':'#fff1cd',4)+g('translate(59 144)',path('M0 -33L9 -10 35 -10 14 6 22 31 0 16 -22 31 -14 6 -35 -10 -9 -10Z',i%4===3?'#963444':'#fff1cd'))))
const data=[['Sunset Bowl',sun,'#632750'],['Playbook',board,'#114e49'],['Varsity',vintage,'#995132'],['Alpine Kickoff',alpine,'#245278'],['Rafters',flag,'#7f2739']]

const fields=[
['#171131','repeating-radial-gradient(ellipse 135% 650px at 50% -210px,transparent 0 42px,#ffbb9950 43px 45px,transparent 46px 56px),linear-gradient(#883254,#321630 66%,#100f1f)'],
['#0c4338','repeating-linear-gradient(0deg,#d0ffea14 0 1px,transparent 1px 58px),repeating-linear-gradient(90deg,#d0ffea14 0 1px,transparent 1px 58px),linear-gradient(#155e50,#05262c)'],
['#132531','linear-gradient(128deg,transparent 0 44%,#f1c48a 44% 47%,#ee983c 47% 50%,#cd5130 50% 53%,#982c3d 53% 56%,#22626a 56% 59%,#62b4a2 59% 62%,transparent 62%)'],
['#0c2339','repeating-linear-gradient(125deg,transparent 0 75px,#83bcdb16 76px 78px),linear-gradient(#265684,#142d4d 60%,#071625)'],
['#431329','repeating-linear-gradient(90deg,#511832 0 115px,#d4a75d 115px 119px,#182c40 119px 234px,#d4a75d 234px 238px)']]

const IDS=['sunset','playbook','varsity','alpine','rafters'];
// Volume 4 (owner approved all eight, 2026-12-16): Fifty Yard, Center Court,
// Final Lap, Flow State, Net Ripple, Red Stitch and Topspin. Kept
// in its own block so its helpers cannot collide with the first volume's. Its
// midfield artwork is "fiftyyard" here. Midfield, Last Second, The Diamond
// and Above the Net were removed in Build 1224M (owner, 2026-12-22: "I dont like them").
{
const at=(x,y,s)=>g('translate('+x+' '+y+')',s)
const mirror=s=>s+g('translate(1000 0) scale(-1 1)',s)
const ring=(x,y,r,c,w)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>'
const ink='#fff1cb', mint='#b9ffdb',white='#fff'
const field=sky('#078265','#064936')+at(500,0,rep(27,i=>at((i-13)*92,0,path('M0 0H92V240H0Z',i%2?'#001e261f':'#65ffad14')+line('M0 0V240','#ffffff99',2)+rep(5,k=>line('M'+(18.4*k)+' 33v11m0 116v11',white,2))))+line('M0 0V240',white,4)+g('translate(-62 68) skewX(-9)',path('M4 0H56V13H18V26H48L56 34V64L48 72H10L2 64V52H18V59H40V39H4Z M80 0H118L126 8V64L118 72H80L72 64V8Z M88 13V59H110V13Z',white,'fill-rule="evenodd"')))+line('M-1100 16H2100M-1100 190H2100',mint,4)
const court=sky('#e09c50','#b95822')+rep(16,i=>at(-1100,i*16,rep(24,j=>at(j*149+rnd()*65,0,path('M0 0H148V15H0Z',rnd()<.5?'#fff79d33':'#672d131f')))))+mirror(path('M-1100 0H87V240H-1100Z','#6f2432')+path('M87 49H234V163H87Z','#8e2735')+line('M87 0V240M87 49H234V163H87M87 -66H169A180 180 0 0 1 169 278H87',ink,4)+ring(234,106,57,ink,3)+line('M116 78V134',white,5)+ring(130,106,10,white,3))+circ(500,106,84,'#69203a')+ring(500,106,84,ink,4)+ring(500,106,73,'#ed935a',3)+line('M500 0V240',ink,3)+g('translate(500 106) rotate(25)',circ(0,0,50,'#ff9428')+line('M-50 0H50M0 -50V50M-34 -36Q-4 0 -34 36M34 -36Q4 0 34 36','#69203a',5))
const track=sky('#621832','#241434')+rep(24,i=>at(0,32*i-323,path('M-1100 144H263C540 144 454 -129 772 -129H2100V-96H772C454 -96 540 177 263 177H-1100Z',['#9c2452','#cc3458','#ee504a','#ff8856','#febb71','#602056'][i%6])+line('M-1100 144H263C540 144 454 -129 772 -129H2100','#ffede2',2)))
const flow=sky('#172166','#050e33')+rep(42,i=>line('M-1100 100Q-80 '+(i*21-380)+' 239 '+(i*10-96)+'C430 '+(i*11-225)+' 574 '+(420-i*10)+' 771 '+(i*8-77)+'S1220 '+(i*16-240)+' 2100 109',['#3ca6ff','#51dfff','#7c77ff','#ae6cff'][Math.floor(i/11)],3))
const net=sky('#092144','#007e91')+rep(2,j=>g(j?'translate(1000 0) scale(-1 1)':'',rep(58,i=>line('M'+(i*40-650)+' -10q'+(180*Math.sin(i*.12))+' 105 102 270','#73ffe7',2))))+rep(9,i=>line('M-1100 '+(i*35)+'Q500 '+(i*35-55)+' 2100 '+(i*35),'#94ffff96',1.5))
const seams=sky('#731438','#281239')+mirror(rep(13,i=>line('M'+(435-i*53)+' -15q-127 121 0 270',i===0?'#ffdfab':'#f04473',i===0?6:2))+rep(14,i=>{let t=i/14;return g('translate('+(435-254*t*(1-t))+' '+(-15+242*t+28*t*t)+') rotate('+(45-90*t)+')',line('M-22 -7L0 3 22 -7','#ffca99',6))}))
const spin=sky('#10383c','#062126')+rep(30,i=>g('translate(500 104) rotate('+(i*6)+')', '<ellipse rx="'+(49+i*4)+'" ry="'+(40+i*1.6)+'" fill="none" stroke="'+(i%3?'#c7fa50':'#56edb9')+'" stroke-width="2.5"/>'))+mirror(rep(19,i=>ring(-106,117,50+i*16,'#7bffbd88',3)))
const data4=[['Fifty Yard',field],['Center Court',court],['Final Lap',track],['Flow State',flow],['Net Ripple',net],['Red Stitch',seams],['Topspin',spin]]
const fields4=[
['#062b22','repeating-linear-gradient(90deg,#107856 0 90px,#95e8b9 90px 92px,#116849 92px 182px,#95e8b9 182px 184px)'],
['#491b25','repeating-linear-gradient(#ac4b2933 0 18px,#641b2255 18px 20px),linear-gradient(90deg,#842532 4%,#eca95f 4% 96%,#842532 96%)'],
['#51173c','repeating-linear-gradient(150deg,#a72449 0 30px,#ffdba7 30px 32px,#dc4659 32px 62px,#ffdba7 62px 64px)'],
['#071035','repeating-radial-gradient(ellipse at center,#615cdc 0 2px,#192467 3px 12px)'],
['#07334b','repeating-linear-gradient(60deg,#6bede780 0 2px,transparent 2px 40px),repeating-linear-gradient(-60deg,#6bede780 0 2px,transparent 2px 40px),linear-gradient(#026373,#021b43)'],
['#260e24','repeating-radial-gradient(ellipse at center,#de3760 0 2px,#521032 3px 32px)'],
['#102a26','repeating-radial-gradient(ellipse at 50% 0,#99ff95 0 2px,#0a3230 3px 18px)']]
const IDS4=['fiftyyard','centercourt','finallap','flowstate','netripple','redstitch','topspin']
data.push(...data4);fields.push(...fields4);IDS.push(...IDS4);
}
// The approved six (owner, 2026-12-22): harder to earn, and far more detailed
// than the rest, so nothing is drawn until one is on screen. Each block draws
// from its own fixed seed; the artwork is the approved package's, unchanged.
const later=(defs,build)=>{let made=null;defs.forEach(([id,name,base,texture])=>{IDS.push(id);data.push([name,()=>(made||(made=build()))[id],base]);fields.push([base,texture])})}
later([['grudge','Rivalry Week','#161524','linear-gradient(90deg,#581425, #161524 50%,#0c354a)']],()=>{
const ink='#100f20',paper='#ffedc6',amber='#ffbc24'
const edge=(d,c,w)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"')
const seam='M568 -10L557 14L562 17L550 36L554 43L540 72L546 74L536 91L548 87L531 124L535 126L524 151L529 149L520 177L526 179L498 250'
const plate=path('M-1200 -10H2100V260H-1200Z','#9d1e27')+path(seam+'H2100V-10Z','#094f68')+edge(seam,paper,6)
const print=rep(2,k=>g('translate(540 95) scale('+(k?-1:1)+' 1)',rep(8,i=>path('M-1200 '+(-578+i*161)+'L-90 '+(-58+i*16)+'L-90 '+(-52+i*16)+'L-1200 '+(-516+i*161)+'Z',k?'#34b2b04d':'#fe5c334f'))+rep(14,j=>g('translate('+(-235-106*j)+' 0) skewX(-17)',path('M0 -120H8V180H0ZM14 -120H17V180H14Z','#ffecbd26')))))
const star=path('M0 -14L4 -4L15 -4L6 3L9 14L0 7L-9 14L-6 3L-15 -4L-4 -4Z',paper)
const marks=rep(2,k=>g('translate(540 100) scale('+(k?-1:1)+' 1)',rep(9,j=>g('translate('+(-174-j*50)+' '+(-71+j%2*6)+') scale(.56)',star))))
const wing=path('M-51 -20Q-10 -32 18 -8L9 2Q2 -6 -18 -7L-8 -2L-1 6L-26 1L-16 10L-9 13L-21 18L-36 8L-29 6L-42 -4L-33 -5Z',paper)+path('M-41 -18Q-10 -23 11 -9L-8 -14Z','#c4452a')
const bolt=path('M-35 -25H5L-12 -6H13L-34 29L-19 4H-38L-19 -16Z',amber,'stroke="#182034" stroke-width="3"')
const helmet=(b)=>{
 const shell=b?'#fff3d0':'#ee4428',mid=b?'#c7bca4':'#ae1521',rim=b?'#0e6175':'#fff3c4',bar=b?'#65d5da':'#fcb749'
 const mask='M-2 32Q30 61 76 57L79 25Q78 21 72 21H46M20 28Q46 42 77 39M44 38L47 53M65 23L62 56M23 47L29 60L68 68L76 57'
 return path('M-66 12Q-74 -55 -10 -62Q47 -66 59 -11L56 2L26 4L21 43L-5 60L-30 45L-57 39Z',ink,'stroke="#110f21" stroke-width="8"')+
 path('M-66 12C-73 -33 -43 -62 -5 -62Q46 -62 58 -9L28 -6L18 7L19 43L-4 57L-30 40L-59 34Z',mid)+
 path('M-65 6C-65 -37 -40 -60 -5 -60Q44 -60 57 -10L25 -8L16 4L12 31L-8 42L-23 30Q-51 26 -65 6',shell)+
 path('M-13 -61Q22 -59 39 -10L51 -9Q39 -55 3 -61Z',rim)+
 path('M-55 -19Q-42 -49 -11 -50L8 -45Q-36 -46 -55 -19','#ffffff85')+
 edge('M21 -1L58 -5',ink,8)+edge('M40 -3L57 -5',paper,6)+
 edge('M-39 -36L-33 -40M-21 -44L-14 -45',ink,3)+
 (b?bolt:wing)+
 circ(-12,25,6,ink)+circ(-12,25,3,'#4c4850')+
 edge('M-51 25L-23 33L-4 49L13 39','#00000044',3)+
 edge('M45 -2L50 19H76',ink,8)+edge('M45 -2L50 19H76',bar,4)+
 edge(mask,ink,8)+edge(mask,bar,3.8)+
 edge('M-1 33L13 40',paper,7)+circ(5,36,3,ink)+circ(5,36,1.4,'#aaa')
}
const art=plate+print+marks+g('translate(448 93) rotate(6) scale(.93)',helmet(false))+g('translate(631 93) scale(-.93 .93) rotate(6)',helmet(true))
return {grudge:art}
})
later([['lotnine','Lot Nine','#281c27','repeating-linear-gradient(78deg,#ffbb6a10 0 2px,transparent 2px 64px)']],()=>{
let n=72
const rnd3=()=> (n=n*16807%2147483647)/2147483647
const out={},scene=(id,name,art)=>{out[id]=art}
const box=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const ink='#151526',warm='#ffdf93',milk='#fff0c9',pine='#106457',red='#bd3929'
const halo=(x,y,r)=>rep(12,i=>circ(x,y,r*(12-i)/12,'#ffc74d14'))
const tree=(x,y,k,c)=>g('translate('+x+' '+y+') scale('+k+')',box(-3,-3,6,69,ink)+rep(19,j=>circ(rnd3()*44-22,rnd3()*28-14,8+rnd3()*10,c)))
const pole=(x,y,c)=>g('translate('+x+' '+y+')',line('M0 0V52',ink,3)+path('M1 0Q21 8 42 0L35 12L42 23Q24 30 1 22Z',c)+path('M1 8Q22 16 37 8L35 13Q20 19 1 13Z',milk))
const canopy=(x,y,c,d)=>g('translate('+x+' '+y+')',line('M-67 0V68M67 0V68M-47 0V52M47 0V52','#cfb698',3)+path('M-73 0L-16 -39H13L73 0V10H-73Z',c)+path('M-73 0L-16 -39L-38 0ZM73 0L13 -39L38 0Z',d)+box(-73,0,146,3,milk)+rep(10,i=>circ(-64+i*14,10,1.8,warm)))
const wheel=x=>circ(x,0,13,ink)+circ(x,0,7,'#c9a899')+circ(x,0,4,'#384055')
const van=g('translate(517 167)',box(-80,-71,145,65,milk,14)+path('M-81 -39H65L78 -20V-4H-81Z',pine)+box(-85,-9,167,6,'#b3a89a',2)+box(-69,-63,95,22,ink,3)+rep(3,i=>box(-67+i*32,-61,28,18,'#334350',2)+path('M'+(-66+i*32)+' -44l13 -16h7l-13 16Z','#748188'))+path('M36 -63H55L65 -42H36Z',ink)+path('M-80 -33L27 -31L52 -20L76 -19V-15H46L26 -27H-80Z',warm)+box(-6,-37,16,2,ink)+box(70,-27,7,7,milk,2)+box(-81,-31,5,11,red)+line('M-68 -73H43M-53 -73v-6H30V-73',ink,3)+box(-47,-90,43,12,red,2)+box(-47,-91,43,4,milk)+wheel(-51)+wheel(50))
const grill=g('translate(625 147)',line('M-5 4L-12 31M5 4L12 31M-9 22H10',ink,3)+circ(-11,30,4,ink)+path('M-19 -6Q-17 13 0 13Q17 13 19 -6Z',red,'stroke="#19152a" stroke-width="2"')+line('M-21 -6H21',ink,4)+rep(5,i=>box(-14+i*6,-10,4,3,'#ffad33'))+rep(3,i=>line('M'+(i*8-11)+' -16q-7 -9 0 -16t-2 -19','#fff5dc99',2)))
let lot=sky('#763653','#ffb15d')+circ(583,62,38,'#ffe6a1')+rep(52,i=>tree(i*34-350,65+rnd3()*30,.65+rnd3()*.7,['#993634','#c45225','#663244'][i%3]))+
path('M-1100 133L510 75L2100 133V240H-1100Z','#2f2631')+rep(85,i=>tree(i*19-300,96+rnd3()*19,.55,'#342335'))+box(-1100,140,3200,100,'#392a32')+
rep(25,i=>line('M'+(i*98-655)+' 144l'+((i-12)*14)+' 92','#ae755050',3))+
rep(160,i=>line('M'+(rnd3()*1200)+' '+(142+rnd3()*90)+'l4 -2',i%2?'#ec7134':'#e8a135',1.6))+
pole(351,34,red)+pole(469,34,pine)+pole(752,23,red)+rep(9,i=>i===6?'':canopy(249+(i-4)*166,91,i%2?'#822632':'#b78229','#482a3c'))+
canopy(351,109,pine,'#0b3739')+canopy(739,108,red,'#7f242d')+van+grill+
g('translate(656 163)',box(0,0,36,16,red,2)+box(-1,-3,38,5,milk,2)+box(13,3,10,3,milk))+
rep(6,i=>{let x=505+(i-3)*268;return line('M'+(x-134)+' 4q134 57 268 0',ink,2)+rep(13,j=>{let t=(j+.5)/13,a=x-134+268*t,b=8+114*t*(1-t);return halo(a,b,11)+circ(a,b,2.5,milk)})})
scene('lotnine','Lot Nine',lot,'#281c27','repeating-linear-gradient(78deg,#ffbb6a10 0 2px,transparent 2px 64px)')
return out
})
later([['flyover','Flyover','#091b2d','repeating-linear-gradient(77deg,#609bcb17 0 2px,transparent 2px 56px)'],
['pregame','Before Tipoff','#211329','repeating-linear-gradient(90deg,#a7613c19 0 2px,transparent 2px 112px)']],()=>{
let seed2=981
const rand2=()=> (seed2=seed2*16807%2147483647)/2147483647
const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const out={},add2=(id,title,art)=>{out[id]=art}
const deep='#071928',mint='#abffdf',ivory='#fff6d8'
const radius=(w,h,c)=>rect(-w/2,-h/2,w,h,c,h*.44)
const city2=g('translate(510 103) rotate(-13)',rep(20,i=>rep(5,j=>g('translate('+(i*134-1340)+' '+(j*108-250)+')',rect(0,0,123,99,'#132c41',8)+rep(4,k=>g('translate('+(k%2*57+6)+' '+(Math.floor(k/2)*44+6)+')',rect(0,0,53,40,'#071e32',3)+rep(4,t=>rect(3+t*12,4,9,32,['#103047','#183c53','#122738'][Math.floor(rand2()*3)])+rep(5,m=>rect(5+t*12,6+m*6,5,2,rand2()<.32?'#ffa44c':'#26415a')))))+rep(8,k=>circ(6+k*15,102,1.6,'#ffbd68'))))))
const pitch=rect(-71,-37,142,74,'#faffcd')+rect(-70,-36,140,72,'#163553')+rep(10,i=>rect(-58+i*11.6,-36,11.65,72,i%2?'#258456':'#319961'))+
rep(21,i=>line('M'+(-58+i*5.8)+' -36v72',i%2?'#caffdb88':ivory,.85))+
rep(2,i=>g('rotate('+(180*i)+')',rep(51,j=>line('M'+(-58+j*2.32)+' 5v2m0 24v2',ivory,.55))+rect(-69,-35,10,70,'#f57429')+rep(7,j=>path('M-68 '+(-33+j*10)+'l8 4v4l-8 -4Z',ivory))))+
path('M0 -10L3 -3L11 -3L5 2L7 10L0 5L-7 10L-5 2L-11 -3L-3 -3Z',ivory)
const bowl=g('translate(498 104) rotate(-13) scale(.84)',radius(308,214,'#102537')+radius(295,201,'#496070')+radius(291,197,'#233848')+radius(271,177,deep)+radius(255,161,'#487d94')+radius(250,156,deep)+
rep(8,k=>radius(241-k*9,150-k*8,k%2?'#34617e':'#173c61'))+
rep(1080,i=>{let t=rand2()*6.283,r=rand2(),x=(112-29*r)*Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),.6),y=(72-30*r)*Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),.6);return circ(x,y,1.1,['#ffd693','#f05e32','#b7d1f9','#4471c4'][i%4])})+
radius(161,87,deep)+pitch+rep(2,k=>g('rotate('+k*180+')',rep(4,j=>g('translate('+(j*43-65)+' -73)',rep(10,u=>circ(0,0,21-u*2,'#afffff15'))+rect(-12,-2,24,4,'white',2))))))
const river='M-900 191 C-120 26 71 -20 222 44 C312 90 253 279 486 278 S866 143 1810 150'
const water=line(river,'#062533',92)+line(river,'#58b9b4',78)+line(river,'#063356',75)+line(river,'#085078',58)+line(river,'#086692',39)+
rep(7,i=>g('translate(0 '+(i*7-22)+')',path(river,'none','stroke="#61deff55" stroke-width="1.6" stroke-dasharray="'+(9+i*3)+' '+(45+i*13)+'"')))+
rep(2,i=>g('translate(0 '+(i?39:-39)+')',path(river,'none','stroke="#ffdf87" stroke-width="3" stroke-dasharray="2 12"')))
const road=(d,w)=>line(d,'#010f1e',w+7)+line(d,'#f49449',w+3)+line(d,'#273446',w)+
line(d,'#100f22',2)+[-1,1].map(k=>g('translate(0 '+k*4+')',path(d,'none','stroke="'+(k>0?'#ff5f39':'#fff1b9')+'" stroke-width="2.4" stroke-dasharray="8 6 3 5 14 13 5 9"'))).join('')
const routes=road('M-970 218L33 209Q115 209 190 158L423 -20',15)+road('M620 320L666 130C682 86 780 86 901 86H1790',16)
const bridge=g('translate(267 99) rotate(-37)',rep(2,i=>g('translate('+(i*83-42)+' 0)',rect(-4,-17,8,34,'#eee1b4',2)+rect(-2,-12,4,24,'#ad7037')+circ(0,15,2,'#ff6a39')+circ(0,-15,2,'#ff6a39')))+line('M-80 -9L-41 -16Q0 -6 41 -16L80 -9M-80 9L-41 16Q0 6 41 16L80 9','#ffe09c',2))
const jet=(x,y,c)=>g('translate('+x+' '+y+') rotate(-4)',
rep(7,i=>path('M20 -2L950 -'+(6+i*2)+'V'+(6+i*2)+'L20 2Z',c+'1c'))+
path('M-34 0L-21 -4L-9 -5L14 -23H19L12 -5L22 -4L30 -10H33L31 0L33 10H30L22 4L12 5L19 23H14L-9 5L-21 4Z','#010b20','stroke="#081324" stroke-width="3"')+
path('M-34 0L-21 -4L-9 -5L14 -23H19L12 -5L22 -4L30 -10H33L31 0L33 10H30L22 4L12 5L19 23H14L-9 5L-21 4Z','#e7f4f5')+
path('M-33 0H31L33 10L22 4L12 5L19 23H14L-9 5Z','#6998b2')+
path('M-19 0Q-13 -5 -5 0Q-13 5 -19 0','#08203d')+line('M5 0H26',c,3)+line('M11 -20H19M11 20H19',c,3))
const formation=g('translate(692 38) scale(.59)',jet(81,-39,'#ff553a')+jet(81,39,'#42c9ff')+jet(0,0,'#ffffff'))
add2('flyover','Flyover',sky(deep,'#142437')+city2+water+routes+bridge+bowl+formation,'#091b2d','repeating-linear-gradient(77deg,#609bcb17 0 2px,transparent 2px 56px)')
const jersey=(n,c,trim)=>path('M-27 0L-12 -4Q0 14 12 -4L27 0Q20 21 33 31L31 91Q0 96 -31 91L-33 31Q-20 21 -27 0Z',c,'stroke="'+trim+'" stroke-width="3"')+
line('M-28 35L-26 87M28 35L26 87M-22 0Q-16 22 -30 32M22 0Q16 22 30 32',trim,1.5)+
path('M-24 89L-17 46L-13 91M7 91L18 42L14 91','#00000022')+
'<text x="0" y="56" text-anchor="middle" font-size="34" font-weight="bold" font-family="Impact,Arial" fill="'+trim+'">'+n+'</text>'+rect(-22,78,13,7,ivory)+rect(-20,80,9,2,'#221b2c')
const ball=circ(0,0,21,'#a54019')+circ(-2,-3,18,'#fa7329')+line('M-21 0H21M0 -21V21M-14 -15Q-1 0 -14 15M14 -15Q1 0 14 15','#402230',2)+line('M-13 -9Q-10 -15 -4 -16','#ffbd65',2)
const rooms=rep(19,i=>g('translate('+(509+(i-9)*112)+' 0)',rect(-56,0,112,200,'#4b2520')+rect(-51,7,102,160,'#1e1420')+rect(-46,12,92,151,'#392027')+
rect(-45,12,90,23,'#281620')+rect(-51,33,102,5,'#b06331')+rect(-39,38,78,3,'#fff4b5')+
rep(19,k=>rect(-43,41,86,3*k,'#ffae4510'))+
line('M-45 49H45','#ab7862',3)+line('M-27 71L0 57L27 71ZM0 57Q-9 47 0 46Q6 46 5 50',ivory,1.5)+
g('translate(0 65)',jersey(String([12,31,5,24,11,3,21][i%7]),i===9?'#feefda':'#562784',i===9?'#53277d':'#ffd35d'))+
rep(3,k=>rect(-19,17+5*k,38,2,'#110e19'))+rect(-55,164,110,10,'#a6562c')+rect(-55,174,110,22,'#281826')+rect(-55,174,110,2,'#f29f49')))
add2('pregame','Before Tipoff',sky('#2e1924','#080819')+rooms+g('translate(568 146) rotate(-29)',ball)+rep(5,i=>rect(401-i,158-i*5,41,5,i%2?'#baa4d9':'#fff1e2',2)),'#211329','repeating-linear-gradient(90deg,#a7613c19 0 2px,transparent 2px 112px)')
return out
})
later([['runout','Run Out','#1d0d16','repeating-linear-gradient(108deg,#f4502312 0 1px,transparent 1px 23px)'],
['raincheck','Rain Delay','#0c1232','repeating-linear-gradient(114deg,#56dfff10 0 1px,transparent 1px 14px)']],()=>{
let state=718
const R=()=>((state=state*16807%2147483647)/2147483647)
const out={},add=(key,title,art)=>{out[key]=art}
const dark='#0e0a17',fire='#ff6524',ice='#86ffff',blue='#070e29'
const shape=(x,y,w,h,c)=>path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',c)
const haze=(x,y,w,h,c)=>g('translate('+x+' '+y+') scale('+w+' '+h+')',rep(22,i=>circ(0,0,1-i/23,c)))
// Hip to ankle silhouettes, seen from behind. Left tackle, captain, right tackle.
const stride=n=>n==='84'?
'C22 101 20 113 19 124Q22 134 19 144L16 159L19 166Q17 169 8 168L7 160Q6 147 5 138L6 125Q2 113 0 104Q-2 116 -6 126Q-5 133 -8 141L-12 151L-11 156Q-17 160 -23 156L-22 149L-19 143Q-20 135 -21 127C-24 114 -21 97 -17 87':
n==='22'?
'C21 99 24 111 22 124L21 130Q24 139 23 151L27 157Q25 162 15 161L13 156Q8 144 8 133L7 125Q2 113 0 105Q-1 117 -5 128Q-4 137 -7 148L-9 162L-8 169Q-13 171 -21 169L-18 159Q-21 144 -19 132C-21 118 -23 103 -17 87':
'C21 98 22 111 20 123L19 130Q22 140 18 154L16 167L19 174Q15 177 6 175L6 166Q4 148 5 140L6 128Q2 115 0 104Q-2 114 -6 124L-6 131Q-4 137 -5 144L-8 154L-7 162Q-13 165 -20 162L-20 154L-18 149Q-23 138 -21 128C-24 112 -21 96 -17 87'
const boot=(x,y,d,lift)=>g('translate('+x+' '+y+') scale('+d+' 1)',
path(lift?'M-5 -3L5 -3L8 4Q10 12 5 14L-4 13Q-8 12 -6 5Z':'M-5 -3L5 -3Q7 1 10 3Q13 5 11 8L-6 8Z','#191324','stroke="#ffad56" stroke-width="1.4"')+
(lift?path('M-4 2Q0 -1 5 2L6 10Q1 13 -4 10Z','#aa4928')+rep(4,i=>circ(i%2?4:-2,3+Math.floor(i/2)*6,1.35,'#ffe6ac')):line('M-6 7H11','#ffe4a3',2)+line('M-3 9h3M6 9h3','#ffad56',2)+path('M-3 0L8 4L1 4Z','#df682d')))
const shoes=n=>n==='84'?boot(12,159,1,false)+boot(-17,149,-1,true):n==='22'?boot(-14,161,-1,false)+boot(18,151,1,true):boot(11,166,1,false)+boot(-13,153,-1,true)
const kit=n=>g('scale('+(n==='22'?-1:1)+' 1)',
path('M-17 90Q-22 106 -19 120L-16 119Q-18 107 -14 91ZM17 91Q20 108 18 122L15 122Q17 105 14 91Z','#bc492c')+
line('M-21 126Q-14 128 -6 126M6 128Q13 130 20 128','#6b3028',2)+
line('M-20 133L-6 134M6 135L20 134','#d87a43',2)+
line('M-20 137L-6 138M6 139L20 138','#a54a33',1.4))
const player=(x,y,z,n)=>g('translate('+x+' '+y+') scale('+z+')',
path('M-12 22C-21 1 -7 -5 5 -2Q20 1 13 22L9 25L10 28L29 33L36 50L32 55L36 72L34 100L28 106L26 97L28 77L20 58L17 88'+stride(n)+'L-17 87L-21 58L-27 78L-29 103L-35 101L-36 73L-31 54L-36 50L-29 33L-10 28L-9 24Z'.replace('L36 72L34 100L28 106L26 97L28 77',n==='84'?'L42 71L37 91L31 96L29 90L33 73':n==='22'?'L45 69L38 93L32 98L30 90L36 70':'L36 72L34 100L28 106L26 97L28 77').replace('L-27 78L-29 103L-35 101L-36 73',n==='22'?'L-31 72L-36 93L-43 94L-40 67':'L-27 78L-29 103L-35 101L-36 73'),dark,'stroke="#ffab4a" stroke-width="1.3"')+
kit(n)+shoes(n)+path('M-13 13Q-13 -5 5 0Q-7 0 -13 13M-30 34L-11 29L-27 37L-35 49ZM12 29L31 34L35 48L28 36Z','#ffb652')+
line('M-13 19Q0 22 13 19M-18 85H18','#533033',2)+shape(-5,18,10,3,'#deb598')+
path('M-2 -2H2V15H-2ZM-34 42L-22 45V48L-35 45ZM34 42L22 45V48L35 45Z','#a4402c')+
'<text text-anchor="middle" y="66" fill="#ffb570" font-family="Impact,Arial" font-weight="bold" font-size="30">'+n+'</text>'+line(n==='22'?'M-42 85H-34':n==='84'?'M-35 92H-28':'M-35 92H-28M27 88H35','#eb935d',4))
let tunnel=sky('#6a1522','#ff4c10')+haze(510,102,222,155,'#ffdc4824')+
rep(110,i=>{let x=330+R()*380,y=63+R()*96;return haze(x,y,12+R()*32,7+R()*23,i%3?'#ff8b1a0c':'#ffffae12')})+
shape(-1100,141,3200,120,'#371220')+rep(90,i=>shape(270+R()*430,142+R()*96,5+R()*60,R()*2,'#ff762865'))+
path('M-1100 0H2100V240H830L643 146V42H371V146L185 240H-1100Z','#160e19')+
rep(7,i=>line('M'+(332-i*69)+' 205V'+(31-i*12)+'H'+(682+i*69)+'V205','#57212a',6))+
[-1,1].map(d=>g('translate(507 0) scale('+d+' 1)',path('M136 41L900 -170V280L136 146Z','#210f1a')+rep(9,i=>line('M136 '+(44+12*i)+'L700 '+(-100+i*51),'#9a2a24',1.5))+rep(12,i=>{let x=140+i*i*3;return line('M'+x+' -30V240','#0d0b17',9)+line('M'+(x+5)+' 44V148',fire,1.7)})+line('M135 144L540 234',fire,5)+line('M137 54L510 -23','#ffbe6c',4)+haze(153,100,50,110,'#ff40180a'))).join('')+
rep(10,i=>shape(387+i*25,9,17,4,'#fff7c6')+haze(395+i*25,11,21,14,'#ff772715'))+
rep(100,i=>circ(373+R()*270,128+R()*18,1+R()*2,'#542634'))+
g('translate(0 0)',[ [446,174],[521,186],[575,177] ].map(([x,y])=>haze(x,y,26,3,'#06031227')).join(''))+player(437,41,.79,'84')+player(586,39,.81,'22')+player(511,26,.91,'7')+
rep(170,i=>{let x=R()*1060,y=R()*210;return line('M'+x+' '+y+'l3 -'+(R()*6),i%3?'#ff521a99':'#ffde83',R()*2)})
add('runout','Run Out',tunnel,'#1d0d16','repeating-linear-gradient(108deg,#f4502312 0 1px,transparent 1px 23px)')
const blocks=rep(62,i=>{let x=i*32-505,y=42+R()*85;return shape(x,y,34,160,blue)+shape(x+5,y-7,13,9,blue)+line('M'+(x+9)+' '+y+'v-21',blue,2)+rep(30,j=>R()<.44?shape(x+3+j%4*7,y+6+Math.floor(j/4)*8,4,4,['#13bdda','#dc69af','#957af3','#f19766'][Math.floor(R()*4)]):'')})
const mesh=rep(90,i=>line('M'+(i*16-200)+' 113l58 62M'+(i*16-200)+' 113l-58 62','#718dee47',.85))
const hoop=g('translate(538 35)',line('M32 30V146',blue,10)+line('M29 80V145','#18dbe6',2)+line('M-7 64L31 97',blue,6)+
path('M-70 12L51 0V68L-70 72Z','#101938eb','stroke="#050d26" stroke-width="6"')+
line('M-70 12L51 0V68L-70 72ZM-37 65V36L8 33V63Z',ice,2.6)+
path('M-70 14L-22 9L-63 70H-70ZM-10 8L2 7L-40 70H-52Z','#7fefff21')+
line('M-15 62L-25 66','#fa4129',5)+
rep(6,i=>line('M'+(-47+i*6)+' 66L'+(-31+i*3.4)+' 95M'+(-5-i*6)+' 66L'+(-21-i*3.4)+' 95','#ffecd5',1.2))+
line('M-47 66L-37 95H-14L-5 66','#fff9ea',1.6)+
'<ellipse cx="-26" cy="66" rx="22" ry="4" stroke="#ff502e" stroke-width="4" fill="none"/>')
let court=sky('#071c63','#eb418d')+haze(493,86,290,107,'#d12fa913')+blocks+
rep(12,i=>line('M'+(i*138-256)+' 112v65',blue,5))+mesh+line('M-1100 113H2100',blue,4)+shape(-1100,171,3200,80,'#0b1640')+
rep(260,i=>shape(R()*1150,172+R()*62,1+R()*28,R()*2,i%2?'#ff50a48c':'#3cecff78'))+
line('M418 171L251 238M639 171L820 238M367 191Q510 207 689 190','#6beaff',2)+
[-1,1].map(d=>g('translate(511 0) scale('+d+' 1)',line('M169 177V41H140',blue,6)+haze(144,42,74,61,'#58edff13')+shape(128,39,33,5,'white')+path('M128 44L49 171H180L161 44Z','#b8ffff14'))).join('')+
hoop+rep(340,i=>line('M'+(R()*1120)+' '+R()*225+'l-3 '+(3+R()*9),'#bbfdff42',.85))
add('raincheck','Rain Delay',court,'#0c1232','repeating-linear-gradient(114deg,#56dfff10 0 1px,transparent 1px 14px)')
return out
})
let uid=0;
// Volume 5 (Build 1229W): Fall Quad, Snow Bowl, Old Gym, Northern Lights, Road
// Trip and Bracket Night. Each is drawn as one picture, like the six above.
{
const R=s=>()=>(s=s*16807%2147483647)/2147483647
const gr=(id,stops,v=1)=>'<linearGradient id="'+id+'" '+(v?'x2="0" y2="1"':'x2="1"')+'>'+stops.map(([o,c,a=1])=>'<stop offset="'+o+'" stop-color="'+c+'" stop-opacity="'+a+'"/>').join('')+'</linearGradient>'
const box=(x,y,w,h,c,e='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" '+e+'/>'
const all=c=>box(-1100,0,3200,240,c)
const at=(x,y,s,k=1)=>g('translate('+x+' '+y+') scale('+k+')',s)
const f1=n=>n.toFixed(1)
const sides=s=>s+g('translate(1080 0) scale(-1 1)',s)
const star5=(x,y,r,c)=>path('M'+Array.from({length:10},(_,i)=>{const q=i%2?r*.42:r,a=Math.PI*i/5-Math.PI/2;return f1(x+q*Math.cos(a))+' '+f1(y+q*Math.sin(a))}).join('L')+'Z',c)
const ridge=(q,base,amp,step,c)=>path('M-1100 240L-1100 '+base+Array.from({length:3200/step+1},(_,i)=>'L'+(i*step-1100)+' '+f1(base-amp*q()*(.4+.6*Math.abs(Math.sin(i*.6))))).join('')+'L2100 240Z',c)

const quad=()=>{const q=R(77);
  const leaf=(x,y,s,c)=>g('translate('+f1(x)+' '+f1(y)+') rotate('+~~(q()*360)+') scale('+s+')',path('M0-6Q5-2 0 6Q-5-2 0-6Z',c))
  const tree=(x,y,k,p)=>at(x,y,path('M-4 0Q-2-30-3-52H4Q3-30 6 0Z','#4a2a22')+rep(34,i=>{const a=q()*6.28,r=Math.sqrt(q())*34;return circ(f1(r*Math.cos(a)*1.1),f1(-66+r*Math.sin(a)*.86),f1(9+q()*7),p[i<14?0:i<26?1:2])}),k)
  const reds=['#8e2f1f','#c9481f','#ee7a2b'],golds=['#a85a14','#df9420','#f8c545'],rust=['#6f2a22','#a83c25','#d8602c']
  const win=(x,y,w,h)=>path('M'+x+' '+(y+h)+'V'+(y+w/2)+'a'+w/2+' '+w/2+' 0 0 1 '+w+' 0V'+(y+h)+'Z','#ffdf8e')+line('M'+(x+w/2)+' '+y+'V'+(y+h)+'M'+x+' '+(y+h*.6)+'h'+w,'#7d3a2a',1.2)
  const hall=at(0,0,box(120,112,300,92,'#9c4a35')+path('M108 114L150 78H390L432 114Z','#4d3340')+rep(4,i=>path('M'+(158+i*64)+' 100l18-20 18 20Z','#7c3a2d')+box(170+i*64,90,12,12,'#ffdf8e'))+rep(9,i=>win(134+i*32,126,14,26)+win(134+i*32,164,14,30))+box(114,108,312,6,'#ead2ae')+box(114,202,312,6,'#d9bd97'))
  const tower=box(502,58,76,150,'#a85039')+box(502,58,14,150,'#8c3f2e')+box(496,54,88,7,'#f0dcba')+box(496,112,88,5,'#f0dcba')+path('M506 54V22H574V54Z','#b4583f')+box(500,18,80,6,'#f0dcba')+path('M504 18L540-34 576 18Z','#3f6f6a')+path('M540-34L576 18H540Z','#2f5653')+rep(3,i=>path('M'+(512+i*20)+' 54V34a8 8 0 0 1 16 0V54Z','#5b2c28'))+rep(3,i=>circ(520+i*20,45,4,'#f3b64a'))+circ(540,86,21,'#f0dcba')+circ(540,86,18,'#fff9ea')+rep(12,i=>line('M'+f1(540+14*Math.cos(i*.5236))+' '+f1(86+14*Math.sin(i*.5236))+'L'+f1(540+17*Math.cos(i*.5236))+' '+f1(86+17*Math.sin(i*.5236)),'#4d3340',1.6))+line('M540 86V73M540 86L550 91','#4d3340',2.4)+win(531,128,18,34)+path('M528 208V186a12 12 0 0 1 24 0V208Z','#4d2a28')
  return '<defs>'+gr('sky',[[0,'#e8893f'],[.45,'#f7bd6a'],[1,'#fde3a8']])+gr('gr5',[[0,'#8a8b35'],[1,'#4c5a28']])+'</defs>'+all('url(#sky)')
   +rep(14,i=>path('M'+~~(q()*3000-1100)+' '+~~(q()*70+10)+'q40-14 90-4t110 2q-60 12-110 8t-90-6Z','#fff1cf66'))
   +rep(60,i=>circ(i*54-1100,176-~~(q()*22),24,['#b8562b','#cf7a2c','#a84a2a'][i%3]))
   +rep(3,i=>g('translate('+(i*1080-1080)+' 0)',hall+g('translate(1080 0) scale(-1 1)',hall)))+tower
   +box(-1100,200,3200,40,'url(#gr5)')+path('M524 208H556L640 240H440Z','#e2c39a')
   +rep(34,i=>i%17>4&&i%17<8&&i<17?'':'')+[-960,-800,-650,-500,-330,-190,-60,60,1020,1140,1290,1440,1600,1760,1930].map((x,i)=>tree(x,222,1+.25*(i%3),[reds,golds,rust][i%3])).join('')
   +tree(438,216,.92,golds)+tree(652,216,.95,reds)+tree(372,226,1.3,rust)+tree(716,228,1.35,golds)
   +rep(170,()=>leaf(q()*3200-1100,204+q()*36,.5+q()*.4,['#e2632a','#f5b53c','#a83c25'][~~(q()*3)]))+rep(110,()=>leaf(q()*3200-1100,q()*190,.5+q()*.6,['#d94f22','#f9c94e','#b8401f'][~~(q()*3)]))}

const snowbowl=()=>{const q=R(31);
  const X=(u,y)=>540+(u)*(.18+(y-96)/144*1.35)
  const tower=x=>at(x,0,box(-3,34,6,90,'#22364d')+line('M-3 120L3 100-3 80 3 60-3 40','#3d5875',1.4)+box(-34,10,68,27,'#1b2c40')+rep(12,i=>circ(i%6*11-27.5,17+~~(i/6)*13,4.4,'#fffbe6'))+circ(0,23,60,'#fffbe614')+circ(0,23,38,'#fffbe626'))
  const crowd=rep(1100,()=>{const x=q()*3200-1100,y=78+q()*34;return Math.abs(x-540)<26?'':box(f1(x),f1(y),3.4,4.4,['#d7443e','#f0f4f8','#f0b93a','#2f7fc1','#49627c'][~~(q()*5)],'rx="1.5"')})
  const yard=rep(9,i=>{const y=100+Math.pow(i/8,1.7)*140;return line('M'+f1(X(-330,y))+' '+f1(y)+'L'+f1(X(330,y))+' '+f1(y),'#ffffff',f1(1+i*.5))+(i>1&&i<8?rep(12,k=>line('M'+f1(X(-300+k*55,y+3))+' '+f1(y+2+i*.5)+'l'+f1(6+i*3+q()*12)+' 0','#4f9a63',f1(1.6+i*.75),'stroke-linecap="round"')):'')})
  return '<defs>'+gr('sky',[[0,'#182b4a'],[.5,'#46648c'],[1,'#a9bfd6']])+gr('sn',[[0,'#c3d5e8'],[1,'#f3f8fd']])+'</defs>'+all('url(#sky)')
   +path('M-1100 70H440L470 118H-1100Z M2100 70H640L610 118H2100Z','#2a4059')+crowd+path('M-1100 66H446V72H-1100ZM2100 66H634V72H2100Z','#eaf2fa')+rep(40,i=>path('M'+(i*80-1100)+' 72q20 9 40 0t40 0v-4h-80Z','#eaf2fa'))
   +[-760,-420,-60,250,830,1140,1500,1840].map(tower).join('')
   +path('M-1100 112H2100V240H-1100Z','url(#sn)')+path('M'+f1(X(-330,100))+' 104H'+f1(X(330,100))+'L'+f1(X(330,240))+' 240H'+f1(X(-330,240))+'Z','#e3edf7')+yard
   +line('M540 118V92M506 92H574M506 92V28M574 92V28','#1d2b3a',9)+line('M540 118V92M506 92H574M506 92V28M574 92V28','#ffd02e',5.4)+path('M506 28l14 3-14 5ZM574 28l14 3-14 5Z','#e33b31')+path('M503 89q17-6 37-3t37 3v2h-74Z','#fff')
   +rep(14,i=>path('M'+(i*240-1160)+' 240q60-34 130-24t140 24Z','#fff'))
   +rep(520,()=>circ(f1(q()*3200-1100),f1(q()*236),f1(.8+Math.pow(q(),4)*4.4),q()<.5?'#ffffffe6':'#ffffff99'))}

const oldgym=()=>{const q=R(19);
  const pane=x=>at(x,30,box(-5,-5,82,62,'#5d3620')+box(0,0,72,52,'url(#wn)')+line('M24 0V52M48 0V52M0 17H72M0 35H72','#6e4327',3)+box(-9,56,90,6,'#7d4f2f'))
  const shaft=(x,w)=>path('M'+x+' 32H'+(x+72)+'L'+(x+72+w)+' 240H'+(x+w-70)+'Z','url(#sh)')
  const truss=x=>at(x,0,line('M0 26L160-16 320 26','#4b2a19',9)+line('M0 27H320','#5f3822',8)+line('M160 27V-14M80 27V6M240 27V6M80 27L160-10M240 27L160-10','#5f3822',5)+[0,80,160,240].map(k=>circ(k,27,3,'#2f1a10')).join(''))
  const lamp=x=>line('M'+x+' 0V52','#2b1a12',2)+path('M'+(x-17)+' 64Q'+x+' 38 '+(x+17)+' 64Z','#2f5c4a')+circ(x,66,6,'#fff3c4')+circ(x,68,24,'#fff3c422')
  const hoop=box(496,60,88,58,'#1a0f0a55','rx="3"')+box(492,56,88,58,'#fbf6ea','rx="3"')+'<rect x="495" y="59" width="82" height="52" rx="2" fill="none" stroke="#c23b28" stroke-width="3"/><rect x="520" y="80" width="32" height="24" fill="none" stroke="#c23b28" stroke-width="3"/>'+box(527,108,18,8,'#8c2b1b')+line('M520 121L528 148M552 121L544 148M528 121L522 134 530 148M544 121L550 134 542 148M536 121L528 134 538 148M536 121L544 134 534 148','#fff',2)+'<ellipse cx="536" cy="119" rx="18" ry="4" fill="none" stroke="#f0641f" stroke-width="4"/>'
  return '<defs>'+gr('sky',[[0,'#7a4527'],[1,'#a9683c']])+gr('wn',[[0,'#fff6cf'],[1,'#ffd27a']])+gr('sh',[[0,'#fff0b8',.5],[1,'#ffe39a',0]])+gr('fl',[[0,'#c98343'],[1,'#8c4f24']])+'</defs>'+all('url(#sky)')
   +rep(22,r=>rep(82,c=>box(c*40-1110+(r%2)*20,r*8,38,6.6,['#8d4d2c','#99552f','#84462a','#a05d36'][~~(q()*4)],'rx=".8"')))
   +[-1040,-900,-760,-620,-480,-340,-200,-60,80,220,350,640,770,910,1050,1190,1330,1470,1610,1750,1890].map(pane).join('')
   +box(-1100,146,3200,30,'#3f6f58')+box(-1100,144,3200,4,'#f3e3bd')+[-520,-100,250,690,1040,1500].map(x=>star5(x+50,161,9,'#f3e3bd')).join('')
   +path('M-1100 176H2100V240H-1100Z','url(#fl)')+rep(7,i=>line('M-1100 '+(178+i*i*1.35)+'H2100','#6e3a1a66',1.2))+rep(100,i=>line('M'+(i*32-1060)+' 176L'+(540+(i*32-1600)*1.7)+' 240','#6e3a1a59',1))
   +path('M478 176H594L650 240H422Z','#b23a28cc')+line('M478 176L422 240M594 176L650 240M478 177H594','#fff3dc',3)
   +hoop+[-1060,-740,-420,-100,220,540,860,1180,1500,1820].map(truss).join('')+[-340,-110,452,618,1170,1590].map(lamp).join('')
   +[-900,-480,-60,220,350,640,770,1190,1610].map((x,i)=>shaft(x,i%2?120:150)).join('')
   +g('translate(612 207)',circ(0,0,15,'#e8792c')+'<g fill="none" stroke="#51240d" stroke-width="1.7"><path d="M-15 0H15M0-15V15M-10-11Q2 0-10 11M10-11Q-2 0 10 11"/></g>'+'<ellipse cy="17" rx="17" ry="3" fill="#3c1c0c66"/>')
   +rep(120,()=>circ(f1(q()*3200-1100),f1(40+q()*170),f1(.6+q()*1.1),'#fff2c4b0'))}

const aurora=()=>{const q=R(53);
  const rib=(b,a,p,w,h,id)=>rep(800,i=>{const x=i*4-1100,y=b+a*Math.sin(x/w+p)+a*.45*Math.sin(x/(w*.37)+p*2),k=h*(.62+.38*Math.sin(x/41+p)*Math.sin(x/97))*(1+.12*q());return box(x,f1(y-k),4.4,f1(k),'url(#'+id+')','opacity="'+f1(.55+.45*Math.sin(x/23+p*3)*Math.sin(x/61))+'"')})
  const pine=(x,y,k,c)=>at(x,y,path('M0-46L7-32H4L11-20H6L15-6H2V0H-2V-6H-15L-6-20H-11L-4-32H-7Z',c),k)
  const stad=path('M436 176Q540 156 644 176L632 192Q540 206 448 192Z','#15293b')+path('M462 182Q540 168 618 182Q540 197 462 182Z','#45b86a')+rep(9,i=>line('M'+(484+i*14)+' 177l'+f1((i-4)*1.1)+' 11','#eafff0',1))+[446,634,474,606].map((x,i)=>line('M'+x+' '+(i>1?172:182)+'V'+(i>1?146:150),'#9fb6c8',2)+box(x-9,i>1?141:145,18,7,'#fffbe0','rx="1"')+circ(x,i>1?145:149,17,'#fff6c430')+circ(x,i>1?145:149,9,'#fff6c455')).join('')+path('M455 150L520 182H470ZM625 150L560 182H610Z','#fff6c41f')
  return '<defs>'+gr('sky',[[0,'#050b22'],[.6,'#0d2743'],[1,'#17445a']])+gr('a1',[[0,'#8d5cff',0],[.35,'#5a8cff',.28],[.8,'#41f5a0',.75],[1,'#c8ffd9',.15]])+gr('a2',[[0,'#ff5cc8',0],[.4,'#a45cff',.35],[.85,'#38e6b4',.6],[1,'#c8ffd9',0]])+'</defs>'+all('url(#sky)')
   +rep(420,()=>circ(f1(q()*3200-1100),f1(q()*150),f1(.4+q()*q()*1.5),'#ffffffcc'))
   +rib(112,20,.6,190,104,'a2')+rib(138,16,2.1,150,118,'a1')
   +ridge(q,172,46,52,'#10283c')+ridge(q,184,26,36,'#0b1e2f')+stad
   +path('M-1100 200H2100V240H-1100Z','#0e3244')+rep(150,()=>line('M'+~~(q()*3200-1100)+' '+f1(203+q()*34)+'h'+~~(12+q()*60),['#41f5a066','#5a8cff4d','#fff6c44d'][~~(q()*3)],1.3))
   +rep(96,i=>{const x=i*34-1100+q()*16;return x>420&&x<664?'':pine(f1(x),204,f1(.7+q()*.6),'#071624')})+rep(40,i=>{const x=i*82-1100+q()*30;return x>330&&x<750?'':pine(f1(x),244,f1(1.5+q()*.9),'#040d17')})}

const roadtrip=()=>{const q=R(91);
  const bus=at(478,118,'<ellipse cx="80" cy="66" rx="92" ry="6" fill="#1a0f2e77"/>'+path('M4 8Q4 0 12 0H146Q160 2 163 22L166 44V58H2V12Z','#fbf4e4')+path('M2 34H165L166 44V50H2Z','#d63f3a')+path('M2 30H164V34H2Z','#1f3b63')+rep(6,i=>box(11+i*20,7,16,18,'#26476b','rx="2"')+path('M'+(11+i*20)+' 25L'+(21+i*20)+' 7h4L'+(15+i*20)+' 25Z','#7fb2d8'))+box(132,7,10,42,'#26476b','rx="1.5"')+path('M147 7H152Q158 9 160 26H147Z','#7fb2d8')+circ(163,46,3.6,'#fff3b0')+box(-1,42,4,7,'#ff7a5a')+star5(66,42,6.4,'#fff')+rep(5,i=>line('M'+(82+i*9)+' 42h5','#fff',2.6))+[30,128].map(x=>circ(x,58,13,'#161320')+circ(x,58,6.5,'#c9ced6')+circ(x,58,2.4,'#161320')).join('')+path('M166 46L250 34V72L166 54Z','#fff3b033'))
  const sign=x=>line('M'+(x+8)+' 178V96M'+(x+74)+' 178V96','#6e7c85',4)+box(x,64,82,42,'#1c7a4c','rx="3"')+'<rect x="'+(x+2.5)+'" y="66.5" width="77" height="37" rx="2" fill="none" stroke="#fff" stroke-width="1.6"/>'+'<g fill="#fff" font-family="Arial,sans-serif" font-weight="700"><text x="'+(x+9)+'" y="83" font-size="11.5">Stadium</text><text x="'+(x+9)+'" y="97" font-size="9">EXIT 50</text></g>'+line('M'+(x+58)+' 98L'+(x+68)+' 88M'+(x+61)+' 88H'+(x+68)+'V95','#fff',2.2)
  return '<defs>'+gr('sky',[[0,'#3b2a6b'],[.4,'#c2527d'],[.72,'#ff9a5c'],[1,'#ffd98a']])+'</defs>'+all('url(#sky)')
   +circ(660,120,66,'#ffe7a044')+circ(660,120,46,'#fff0b8')
   +rep(26,()=>path('M'+~~(q()*3000-1100)+' '+~~(14+q()*70)+'h'+~~(60+q()*140)+'q-14 6-40 6h-'+~~(30+q()*60)+'Z','#ffc9a266'))
   +ridge(q,146,54,64,'#a34a77')+ridge(q,158,34,44,'#743a73')+ridge(q,170,18,30,'#4b2a62')
   +rep(9,i=>at(i*380-1040+(i%2)*60,170,path('M0 0L16-50H96L118 0Z','#8a3a52')+path('M16-50H96L100-41H13Z','#c25a56')))
   +path('M-1100 166H2100V240H-1100Z','#3a2450')+path('M-1100 178H2100V204H-1100Z','#2b2a3a')+line('M-1100 180H2100M-1100 202H2100','#ffe7b0',1.6)+line('M-1100 191H2100','#ffd34d',2.4,'stroke-dasharray="26 18"')
   +rep(66,i=>at(i*50-1100+q()*20,q()<.5?176:226,path('M0 0Q-3-9-9-10M0 0Q0-12 1-15M0 0Q3-9 10-9','none','stroke="#6d4a6a" stroke-width="2.2" stroke-linecap="round"')))
   +[-820,-260,352,1170,1640].map(sign).join('')+bus+rep(5,i=>path('M'+(462-i*17)+' '+(170-i*3)+'a'+(4+i*1.6)+' '+(4+i*1.6)+' 0 1 0 .1 0Z','#ffe9d455'))}

const bracketnight=()=>{const q=R(67);
  const col=['#ff4fa0','#ff8a3d','#ffd23f','#4de2c5','#4aa8ff'];
  let half='';for(let r=0;r<5;r++){const n=16>>r,h=232/n,x=20+r*82;for(let i=0;i<n;i++){const y=4+h*(i+.5);half+='M'+x+' '+f1(y)+'h82'+(i%2?'':'V'+f1(y+h))}half+='|'}
  const parts=half.split('|').slice(0,5),neon=g('translate(4 0)',parts.map((d,i)=>line(d,col[i],7,'opacity=".22"')+line(d,col[i],2.6)+line(d,'#ffffffb0',.9)).join(''))
  const trophy=at(540,0,circ(0,92,86,'#ffd34d12')+circ(0,92,58,'#ffd34d1f')+rep(18,i=>g('translate(0 92) rotate('+i*20+')',path('M-2.5-58L0-94 2.5-58Z','#ffd34d2e')))+path('M-30 190H30V204H-30Z','#3a2a14')+path('M-24 176H24V190H-24Z','#5a4220')+box(-13,180,26,6,'#ffd34d')+path('M-9 176Q-7 138-19 124H19Q7 138 9 176Z','url(#go)')+path('M-22 126Q-30 104-27 90L27 90Q30 104 22 126Z','url(#go)')+circ(0,70,31,'url(#go)')+'<g fill="none" stroke="#7a4d08" stroke-width="2.2"><path d="M-31 70H31M0 39V101M-22 48Q4 70-22 92M22 48Q-4 70 22 92"/></g><path d="M-19 55Q-12 44-2 43" fill="none" stroke="#fffbe0" stroke-width="4" stroke-linecap="round"/>')
  return '<defs>'+gr('sky',[[0,'#150b36'],[1,'#2a1250']])+gr('go',[[0,'#fff0a0'],[.5,'#f0b82c'],[1,'#a86a0c']],0)+'</defs>'+all('url(#sky)')
   +rep(65,i=>line('M'+(i*50-1100)+' 0V240','#ffffff0a',1))+rep(5,i=>line('M-1100 '+i*50+'H2100','#ffffff0a',1))
   +rep(3,i=>g('translate('+(i*1080-1080)+' 0)',neon+g('translate(1080 0) scale(-1 1)',neon)))+trophy+rep(90,()=>circ(f1(q()*3200-1100),f1(q()*240),f1(.5+q()*1.4),['#ff9acb','#ffe28a','#9fe9ff'][~~(q()*3)]))}

const base5=[['#4c5a28','linear-gradient(#c9702f,#7a4a26 40%,#3a3a1e)'],['#2a4059','repeating-linear-gradient(0deg,#ffffff26 0 2px,transparent 2px 72px),linear-gradient(#7d9cbd,#3a5878 55%,#1b2f49)'],
['#5f3822','repeating-linear-gradient(90deg,#00000026 0 1px,transparent 1px 38px),linear-gradient(#a9683c,#6e3f22 50%,#3a2013)'],['#071624','linear-gradient(#12574f,#0d2743 45%,#050d1a)'],
['#3a2450','linear-gradient(#c2527d,#5a2f66 45%,#22163a)'],['#1a0d3c','repeating-linear-gradient(90deg,#ffffff0d 0 1px,transparent 1px 50px),repeating-linear-gradient(0deg,#ffffff0d 0 1px,transparent 1px 50px),linear-gradient(#3a1a6a,#150b36)']]
data.push(['Fall Quad',quad],['Snow Bowl',snowbowl],['Old Gym',oldgym],['Northern Lights',aurora],['Road Trip',roadtrip],['Bracket Night',bracketnight])
fields.push(...base5);IDS.push('quad','snowbowl','oldgym','aurora','roadtrip','bracketnight')
}
const observers=new WeakMap();
const artOf=i=>typeof data[i][1]==='function'?data[i][1]():data[i][1];
// A detailed scene is one picture, made once and kept, instead of thousands of
// shapes redrawn with every edit. It covers the widest profile and is centred,
// so any width shows the same crop the live drawing would.
const pictures={};
function picture(i,x,w){
  const key=i+':'+x;
  return pictures[key]=pictures[key]||URL.createObjectURL(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="240" viewBox="'+x+' 0 '+w+' 240">'+artOf(i)+'</svg>'],{type:'image/svg+xml'}));
}
function sceneHTML(i,small){
  const detailed=typeof data[i][1]==='function';
  if(detailed&&small)return '<img class="bdThumb" alt="" decoding="sync" src="'+picture(i,298,404)+'">';
  if(detailed)return '<div class="bdPattern" style="background:'+fields[i][1]+'"></div><div class="bdSkyline"><img class="bdWide" alt="" decoding="sync" src="'+picture(i,-1100,3200)+'"></div>';
  const n=++uid;
  const art=artOf(i).replace(/id="sky"/g,'id="bdSky'+n+'"').replace(/url\(#sky\)/g,'url(#bdSky'+n+')');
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
  el.innerHTML=sceneHTML(i,host.classList.contains('profSwatch'));
  host.prepend(el);
  fit(host);
  if(typeof ResizeObserver==='function'&&!observers.has(host)){
    const ro=new ResizeObserver(()=>fit(host));ro.observe(host);observers.set(host,ro);
  }
}
window.MatchdayBackdrops={ids:IDS,names:data.map(d=>d[0]),base:i=>fields[i][0],mount};
})();
