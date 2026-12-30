// ---- The Watch Party ---------------------------------------------------------
// One game, followed with the other fans who opened it: ?view=watch&game=<id>.
// Loaded by renderWatch() on the first visit, with watch.css, and by no other page.
//
// Every number here has a source the site already uses:
//   score, clock     LIVE_SCORES (api/live.js), then the game's final
//   the chart        the scores that board has shown (live_trail, api/live.js)
//   team stats       api/live.js?game=, the same read as the game window
//   season numbers   the published team profiles
//   the model        the locked pick, else the last forecast before the start
//   fans' picks      Pick 'Em; the pick made here is a Pick 'Em pick
//   people, chat     the Lounge's presence and chat, in a room named by the game
// What has no source is not shown. There is no live win chance, by rule.
// A tab opened before Build 1234B loads this file with the names used until then.
// Removable a week after that build is live.
if(typeof MATCHDAY_ENGINE_GENERATED_AT==='undefined'&&typeof MATCHDAY_PLATFORM26_GENERATED_AT!=='undefined')Object.assign(window,{engineReadFor:platform26ReadFor,engineForecastNumbers:platform26ForecastNumbers,MATCHDAY_ENGINE_GENERATED_AT:MATCHDAY_PLATFORM26_GENERATED_AT,MATCHDAY_ENGINE_NCAAM_PROFILES:MATCHDAY_PLATFORM26_NCAAM_PROFILES,MATCHDAY_ENGINE_TEAM_PROFILES:MATCHDAY_PLATFORM26_TEAM_PROFILES});
(()=>{
'use strict';
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null&&text!=='')e.textContent=text;return e};
const btn=(cls,text,fn)=>{const b=el('button',cls,text);b.type='button';if(fn)b.onclick=fn;return b};
const kids=(node,list)=>{node.replaceChildren(...list.filter(Boolean))};
const calm=()=>prefersReducedMotion(),phone=()=>innerWidth<=860;
const num=v=>v!=null&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
const many=(n,one)=>`${n} ${n===1?one:one+'s'}`;

let root=null,E={},GAME='',S=null,KEYS={},TAB='talk',TAB_MINE='',NOW=0;
let TRAIL=[],SEEN=[],STATS=null,statsAt=0,statsBusy=false,fansAt=0;
let onScreen=false,touched=Date.now(),hiddenAt=0;

/* ---------- the game ---------- */
const RULES={ncaaf:{n:4,len:900,start:'kickoff',close:8,jump:8},ncaam:{n:2,len:1200,start:'tipoff',close:6,jump:12}};
const ORD=['1st','2nd','3rd','4th'];
// Seconds of play gone at a period and clock, or null if the board gave none.
function gone(sport,p,c){
  const R=RULES[sport];if(p==='HALF')return R.n/2*R.len;
  const reg=ORD.indexOf(p),ot=/^(\d*)OT$/.exec(p||'');if(reg<0&&!ot)return null;
  const i=reg>=0?reg:R.n+(Number(ot[1])||1)-1,len=i<R.n?R.len:300,base=i<R.n?i*R.len:R.n*R.len+(i-R.n)*300;
  const t=/^(\d{1,2}):(\d{2})$/.exec(c||'');
  // College football overtime has no clock, so its scores sit mid-period.
  return t?base+len-Math.min(len,t[1]*60+Number(t[2])):i<R.n?null:base+150;
}
function periodName(sport,p){
  const i=ORD.indexOf(p),ot=/^(\d*)OT$/.exec(p||'');
  return i>=0?`${p} ${sport==='ncaaf'?'quarter':'half'}`:ot?(Number(ot[1])>1?`Overtime ${ot[1]}`:'Overtime'):'';
}
const cleanClock=c=>String(c||'').trim().replace(/^0(\d:)/,'$1');
function phaseOf(sport,m,x,now=Date.now()){
  if(m.status==='FINISHED'||x?.s==='final')return 'final';
  if(!x)return kickMs(m)>now||!kickMs(m)?'pre':'wait';
  if(x.p==='HALF')return 'half';
  const R=RULES[sport],t=gone(sport,x.p,cleanClock(x.c));
  return Math.abs(x.h-x.a)<=R.close&&(/OT$/.test(x.p||'')||t!=null&&t>=R.n*R.len-300)?'close':'live';
}
// A color lightened until it stands out from the page this much.
function lighter(c,want){
  const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  for(let k=0;k<=.8;k+=.05){const hex='#'+v.map(x=>Math.round(x+(255-x)*k).toString(16).padStart(2,'0')).join('');if(_contrast(hex,'#111821')>=want)return hex}
  return '#c9d1d8';
}
// Two school colors that read apart on a dark page.
function paints(home,away){
  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),far=(a,b)=>{const x=rgb(a),y=rgb(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
  const lift=c=>lighter(c,2.6);
  const first=n=>lift(teamRowColour(n)),second=n=>{const c=teamColors(n)?.fg;return /^#[0-9a-f]{6}$/i.test(c||'')?lift(c):''};
  const a=first(home);let b=first(away);
  for(const c of [second(away),'#c9d1d8'])if(far(a,b)<110&&c&&far(a,c)>=110)b=c;
  return [a,b];
}
function team(m,k){
  const name=m[k].name,bg=teamRowColour(name),own=teamColors(name)?.fg;
  return {k:k==='home'?'h':'a',name,short:homeShort(name),letters:teamLetters(name),record:m[k].record||'',bg,ink:own&&_contrast(own,bg)>=4.5?own:'#ffffff'};
}
function modelChance(m){
  const locked=bbLockedPickFor(m),side=locked&&(bbNameMatches(locked.selection,m.home.name)?'h':bbNameMatches(locked.selection,m.away.name)?'a':'');
  let h=null,graded=false;const p=num(locked?.probability_pct);
  if(side&&p!=null){h=side==='h'?p:100-p;graded=true}
  if(h==null){const read=engineReadFor(m),q=num(read?.model_pct);if(q!=null&&(read.pick==='h'||read.pick==='a'))h=read.pick==='h'?q:100-q}
  if(h==null)h=num(m.pick_pct?.h);
  return h==null?null:{h:chanceWhole(h),a:chanceWhole(100-h),pick:side||(h>=50?'h':'a'),graded};
}
// The market's chance for the home side and the model's score, before the game.
function otherReads(m){
  const locked=bbLockedPickFor(m),read=engineReadFor(m),n=read&&engineForecastNumbers(m,read),p=num(locked?.market_probability_pct);
  const home=locked&&p!=null?(bbNameMatches(locked.selection,m.home.name)?p:bbNameMatches(locked.selection,m.away.name)?100-p:null):locked?null:num(n?.hm);
  return {market:home>0&&home<100?chanceWhole(home):null,points:n?.pts?[Math.round(n.pts.home),Math.round(n.pts.away)]:null};
}
function readGame(){
  const m=BYID[GAME],sport=watchSport(GAME);if(!m||!m.home?.name||!m.away?.name)return null;
  const raw=LIVE_SCORES[liveKey(m)],x=raw&&Number.isFinite(raw.h)&&Number.isFinite(raw.a)?raw:null,flip=!!m.live_flip;
  const phase=phaseOf(sport,m,x),done=m.status==='FINISHED';
  let s=done?[num(m.score?.home),num(m.score?.away)]:x?(flip?[x.a,x.h]:[x.h,x.a]):null;if(s&&s.includes(null))s=null;
  const pick=(btmLoad().picks||{})[m.id]?.pick||'',c=COMM_CONSENSUS[m.id];
  return {m,sport,flip,phase,s,p:x?.p||'',c:cleanClock(x?.c),at:x?.at||0,H:team(m,'home'),A:team(m,'away'),col:paints(m.home.name,m.away.name),
    model:modelChance(m),...otherReads(m),pick:pick==='h'||pick==='a'?pick:'',open:isCommunityPickOpen(m)&&phase==='pre',
    // Fan counts wait for your own pick, so they never steer it.
    fans:c&&(pick||phase!=='pre')&&(c.h||c.a)?[Number(c.h)||0,Number(c.a)||0]:null};
}
const playing=()=>S&&['live','half','close'].includes(S.phase);
const side=k=>k==='h'?S.H:S.A;
const ahead=()=>!S.s||S.s[0]===S.s[1]?null:S.s[0]>S.s[1]?S.H:S.A;

/* ---------- the scoreboard ---------- */
const COURT='<svg viewBox="0 0 940 500" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#fff" stroke-width="3"><path d="M470 0v500M0 170h190v160H0M940 170H750v160h190M0 44h60C300 60 300 440 60 456H0M940 44h-60C640 60 640 440 880 456h60"/><circle cx="470" cy="250" r="62"/><circle cx="190" cy="250" r="62"/><circle cx="750" cy="250" r="62"/></g></svg>';
const FIELD=(()=>{let d='';for(let x=70;x<=870;x+=80)d+=`M${x} 0v500`;for(let x=86;x<870;x+=16)d+=`M${x} 178v16M${x} 306v16`;return `<svg viewBox="0 0 940 500" preserveAspectRatio="xMidYMid slice"><path fill="none" stroke="#fff" stroke-width="3" d="${d}"/></svg>`})();
function middle(){
  const p=S.phase;
  if(p==='final')return ['Final',S.s?`by ${Math.abs(S.s[0]-S.s[1])}`:''];
  if(p==='half')return ['Half',S.sport==='ncaaf'?'3rd quarter next':'2nd half next'];
  if(p==='wait')return [spotClock(),'Score on its way'];
  if(p==='pre'){const k=kickMs(S.m);if(!k||kickoffTimeTbd(S.m))return ['TBA',k?dayName(k):''];return [spotClock(),`${spotHalf()} ${S.sport==='ncaaf'?'kickoff':'tipoff'}${dayName(k)==='Today'?'':', '+dayName(k).replace('Tomorrow','tomorrow')}`]}
  const name=periodName(S.sport,S.p);
  if(!S.c)return [/OT$/.test(S.p)?'OT':'Live',/^\d+OT$/.test(S.p)?name:''];
  return S.c==='0:00'?['End',name]:[S.c,name];
}
const startParts=()=>new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZoneName:'short'}).formatToParts(new Date(kickMs(S.m)));
const spotClock=()=>startParts().filter(p=>/hour|minute|literal/.test(p.type)).map(p=>p.value).join('').trim();
const spotHalf=()=>['dayPeriod','timeZoneName'].map(t=>startParts().find(p=>p.type===t)?.value||'').join(' ');
function dayName(ms){
  const d=new Date(ms),day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(),n=Math.round((day(d)-day(new Date()))/864e5);
  return n===0?'Today':n===1?'Tomorrow':d.toLocaleDateString('en-US',n>1&&n<7?{weekday:'long'}:{weekday:'short',month:'short',day:'numeric'});
}
function scoreline(){return S.s?`${S.H.short} ${S.s[0]}, ${S.A.short} ${S.s[1]}`:`${S.H.short} vs. ${S.A.short}`}
function under(k){
  const bits=[];if(S.phase==='pre'&&side(k).record)bits.push(side(k).record);if(S.pick===k)bits.push('Your pick');return bits.join(' \u00b7 ');
}
function drawScore(was){
  const p=S.phase,[big,small]=middle();
  const key=JSON.stringify([S.m.id,p,S.s,big,small,under('h'),under('a')]);if(key===KEYS.score)return;KEYS.score=key;
  const half=(T,i)=>{
    const box=el('div','wpSide '+(i?'b':'a')),name=el('div','wpName');
    name.append(el('span','wpFull',T.short));if(T.short.length>12){name.classList.add('long');name.append(el('span','wpAbbr',T.letters))}
    const sub=under(T.k);if(sub)name.append(el('small','',sub));
    const v=S.s&&el('strong','',String(S.s[i]));
    box.style.color=T.ink;kids(box,i?[v,name]:[name,v]);if(!v)box.classList.add('bare');
    if(p==='final'&&S.s&&S.s[i]<S.s[1-i])box.classList.add('lose');
    if(was?.s&&S.s&&was.m.id===S.m.id&&S.s[i]>was.s[i]&&!calm())box.classList.add('hit');
    return box};
  const mid=el('div','wpMid');mid.append(el('div','wpClock',big),el('small','',small));
  const lines=el('div','wpLines');lines.setAttribute('aria-hidden','true');lines.innerHTML=S.sport==='ncaaf'?FIELD:COURT;
  E.score.style.setProperty('--ha',S.H.bg);E.score.style.setProperty('--hb',S.A.bg);
  kids(E.score,[lines,half(S.H,0),mid,half(S.A,1),E.band]);
  E.score.setAttribute('aria-label',`${scoreline()}. ${[big,small].filter(Boolean).join(', ')}`);
}
let bandTimer=0;
function announce(text){
  E.say.textContent=text;E.band.textContent=text;E.band.classList.add('on');clearTimeout(bandTimer);bandTimer=setTimeout(()=>E.band.classList.remove('on'),4000);
}
// The board is read about once a minute, so a step can hold more than one score.
function moment(was){
  if(!was||was.m.id!==S.m.id||!S.s)return;
  if(S.phase==='final'){if(was.phase!=='final')announce(`Final. ${scoreline()}`);return}
  if(!was.s)return;
  if(S.phase==='half'&&was.phase!=='half')return announce(`Halftime. ${scoreline()}`);
  if(S.s[0]===was.s[0]&&S.s[1]===was.s[1])return;
  const now=ahead(),lead=x=>Math.sign(x[0]-x[1]);
  announce(!now?`Tied at ${S.s[0]}`:lead(S.s)!==lead(was.s)&&was.s[0]+was.s[1]>0?`${now.short} takes the lead. ${scoreline()}`:scoreline());
}
function freshness(){
  let text='',old=false;
  if(playing()&&S.at){
    const s=Math.max(0,Math.round((Date.now()-S.at)/1000)),min=Math.floor(s/60);old=s>240;
    text=old?(phone()?`${min} min late`:`Score is delayed. Last update ${min} minutes ago`):s<10?(phone()?'Just now':'Score just updated'):s<90?(phone()?`${s} s ago`:`Score updated ${s} seconds ago`):(phone()?`${min} min ago`:`Score updated ${many(min,'minute')} ago`);
  }
  if(E.fresh.textContent!==text)E.fresh.textContent=text;E.fresh.classList.toggle('old',old);
}

/* ---------- the run of the game ---------- */
const cx=()=>E.chart.getContext('2d');let scrub=null;
function points(){
  const R=RULES[S.sport],seen=new Map();
  [...TRAIL,...SEEN].forEach(([p,c,h,a])=>{if(p==='FINAL')return;const t=gone(S.sport,p,cleanClock(c));if(t==null)return;const k=h+'-'+a,o=seen.get(k);if(!o||t<o.t)seen.set(k,{t,p,c:cleanClock(c),s:S.flip?[a,h]:[h,a]})});
  const list=[...seen.values()].sort((x,y)=>x.t-y.t||x.s[0]+x.s[1]-y.s[0]-y.s[1]);
  if(list.length&&list[0].s[0]+list[0].s[1]<=R.jump&&list[0].t>0)list.unshift({t:0,p:'1st',c:'',s:[0,0]});
  return list;
}
function span(list){
  const R=RULES[S.sport],full=R.n*R.len;if(S.phase==='half')return full/2;
  // In play the chart ends now, so no part of it waits empty.
  if(playing())return Math.max(120,gone(S.sport,S.p,S.c)??list.at(-1)?.t??0);
  const over=[...list.map(q=>q.p),S.p].map(p=>/^(\d*)OT$/.exec(p||'')).filter(Boolean).map(x=>Number(x[1])||1);
  return full+Math.max(0,...over)*300;
}
const lastSpot=(list,end)=>S.phase==='final'?end:gone(S.sport,S.p,S.c)??list.at(-1)?.t??0;
const hasRun=()=>S.phase!=='pre'&&S.phase!=='wait'&&(playing()||!!S.s&&points().length>3);
function drawRun(){
  if(TAB!=='run'||!hasRun())return;const list=S.s?points():[];
  const lead=ahead(),by=S.s?Math.abs(S.s[0]-S.s[1]):0,name=periodName(S.sport,S.p).toLowerCase();
  E.runHead.textContent=S.phase==='final'?`${lead?lead.short:'Nobody'} won it by ${by}`:!lead?'All even':S.phase==='half'?`${lead.short} led by ${by} at the half`:S.phase==='close'&&S.c?`${lead.short} by ${by} with ${S.c} left${/OT$/.test(S.p)?' in '+name:''}`:`${lead.short} leads by ${by}`;
  const half=TRAIL.concat(SEEN).find(q=>q[0]==='HALF');
  const l=playing()&&S.phase!=='half'?lately():null;
  E.runSub.textContent=l?`Since ${l.since}: ${S.H.letters} ${l.pts[0]}, ${S.A.letters} ${l.pts[1]}`:half&&S.phase!=='half'?`Halftime: ${S.H.letters} ${half[S.flip?3:2]}, ${S.A.letters} ${half[S.flip?2:3]}`:'';
  const w=E.chart.clientWidth,hh=E.chart.clientHeight,d=Math.min(2,devicePixelRatio||1),end=span(list),now=lastSpot(list,end);
  E.runWait.hidden=list.length>1;E.runWait.textContent='The chart fills in as the score changes';
  if(!w)return;
  const g=cx();if(E.chart.width!==Math.round(w*d)||E.chart.height!==Math.round(hh*d)){E.chart.width=Math.round(w*d);E.chart.height=Math.round(hh*d)}
  g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,hh);
  const pad=4,edge=34,X=t=>pad+t/end*(w-pad*2-6),gap=k=>Math.max(0,...[...list.map(q=>q.s),S.s].map(s=>k*(s[0]-s[1])))+1,
    unit=(hh-edge*2)/(gap(1)+gap(-1)),mid=edge+gap(1)*unit,Y=v=>mid-v*unit;
  const R=RULES[S.sport];
  g.fillStyle='#2b3440';g.fillRect(pad,mid-.5,w-pad*2,1);
  for(let i=1;i<R.n&&i*R.len<end;i++)g.fillRect(X(i*R.len)-.5,i*2===R.n?22:mid-6,1,i*2===R.n?hh-26:12);
  // A jump too big for one read means part of the game went by unseen: a gap.
  const runs=[];let run=null;
  list.forEach((q,i)=>{
    const next=list[i+1],y=Y(q.s[0]-q.s[1]),x=X(q.t);if(run)run.push([x,y]);else runs.push(run=[[x,y]]);
    if(next&&next.s[0]+next.s[1]-q.s[0]-q.s[1]>R.jump){run=null;return}
    run.push([X(next?next.t:Math.max(q.t,now)),y]);
  });
  // The lead is one flowing line, level while the score stands, over a light fade
  // of the leader's color. Level at zero is nobody's, so it is gray.
  const trace=r=>{g.moveTo(...r[0]);let at=r[0][0];for(let i=1;i<r.length-1;i+=2){const [x,y]=r[i],to=r[i+1][1],end=(r[i+2]||r[i+1])[0],a=Math.min(26,(x-r[i-1][0])/2),b=Math.min(26,(end-x)/2);g.lineTo(x-a,y);g.bezierCurveTo(x+(b-a)/2,y,x+(b-a)/2,to,x+b,to);at=x+b}if(r.at(-1)[0]>at)g.lineTo(...r.at(-1))};
  g.lineWidth=phone()?2.5:3;g.lineJoin=g.lineCap='round';
  runs.forEach(r=>{g.beginPath();trace(r);g.strokeStyle='#8f99a3';g.stroke()});
  [[0,mid-1.5,0],[mid+1.5,hh,1]].forEach(([top,foot,k])=>{
    const c=lighter(S.col[k],4),far=Y(k?-gap(-1):gap(1)),fade=g.createLinearGradient(0,far,0,mid);fade.addColorStop(0,c+'4d');fade.addColorStop(1,c+'00');
    g.save();g.beginPath();g.rect(0,top,w,foot-top);g.clip();
    runs.forEach(r=>{g.beginPath();trace(r);g.lineTo(r.at(-1)[0],mid);g.lineTo(r[0][0],mid);g.closePath();g.fillStyle=fade;g.fill();g.beginPath();trace(r);g.strokeStyle=c;g.stroke()});g.restore();
  });
  g.font='600 14px Inter,sans-serif';
  {g.fillStyle='#e2e7eb';g.textAlign='left';g.fillText(`${S.H.short} ahead`,pad,14);g.fillText(`${S.A.short} ahead`,pad,hh-4);
    g.fillStyle='#b9c2ca';if(S.phase==='final'){g.textAlign='right';g.fillText('End',w-pad,14)}
    if(X(R.n*R.len/2)<w-60){g.textAlign='center';g.fillText('Half',X(R.n*R.len/2),14)}}
  if(S.s){const v=S.s[0]-S.s[1],x=Math.min(X(now),w-10);g.beginPath();g.arc(x,Y(v),6,0,7);g.fillStyle=v?lighter(S.col[v>0?0:1],4):'#fff';g.fill();g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke()}
  const tip=E.tip;tip.classList.toggle('on',scrub!=null&&list.length>1);
  if(scrub!=null&&list.length>1){
    const t=Math.max(0,Math.min(now,scrub)),q=[...list].reverse().find(q=>q.t<=t)||list[0],x=X(t);g.fillStyle='#fff';g.fillRect(x-.5,0,1,hh);
    tip.textContent=`${q.c?q.c+' ':''}${q.p==='HALF'?'Half':q.p}: ${S.H.letters} ${q.s[0]}, ${S.A.letters} ${q.s[1]}`;tip.style.left=Math.max(82,Math.min(w-82,x))+'px';
  }
  E.chart.setAttribute('aria-label',`The run of the game. ${E.runHead.textContent}. ${E.runSub.textContent}`);
}
function scrubBy(e){const r=E.chart.getBoundingClientRect(),pad=4;scrub=(e.clientX-r.left-pad)/(r.width-pad*2)*span(points());drawRun()}
function scrubKey(e){
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();const list=points(),end=span(list),now=lastSpot(list,end);
  scrub=Math.max(0,Math.min(now,(scrub??now)+(e.key==='ArrowLeft'?-end/40:end/40)));drawRun();E.say.textContent=E.tip.textContent;
}
// Points since a kept score from five to ten minutes of play ago.
function lately(){
  const list=points(),now=gone(S.sport,S.p,S.c);if(now==null)return null;
  const from=[...list].reverse().find(q=>q.t<=now-300&&q.t>=now-600&&q.c);if(!from)return null;
  const pts=[0,1].map(i=>S.s[i]-from.s[i]);return pts[0]<0||pts[1]<0||!(pts[0]+pts[1])?null:{pts,since:`${from.c}${from.p===S.p?'':', '+periodName(S.sport,from.p)}`};
}

/* ---------- team stats ---------- */
const share=v=>Array.isArray(v)?(v[1]?Math.round(v[0]/v[1]*100):0):v;
const signed=v=>(v>0?'+':v<0?'\u2212':'')+Math.abs(v).toFixed(2);
// key, name, how it reads, lower is better, the gap worth a headline, the headline now and after
const LIVE={
  ncaam:[['ppp','Points per possession',v=>v.toFixed(2),0,.04,'is scoring more per possession','scored more per possession'],
    ['fg','Shots made',v=>share(v)+'%',0,5,'is shooting better','shot better'],['reb','Rebounds',String,0,4,'is winning the boards','owned the boards'],['to','Turnovers',String,1,3,'is taking better care of the ball','took better care of the ball']],
  ncaaf:[['epa','EPA per play',signed,0,.08,'is better per play','was better per play'],['success','Success rate',v=>Math.round(v)+'%',0,6,'is staying on schedule','stayed on schedule'],
    ['pass','EPA per pass',signed,0,.15,'is throwing it better','threw it better'],['rush','EPA per rush',signed,0,.12,'is running it better','ran it better']]};
const YEAR={
  ncaam:[['adj_o','Points scored',1,0,'scores more'],['adj_d','Points allowed',1,1,'defends better'],['orb_rate','Own misses rebounded',100,0,'rebounds better','%'],['ft_rate','Free throws per 100 shots',100,0,'gets to the line more']],
  ncaaf:[['adj_o','Points scored',1,0,'scores more'],['adj_d','Points allowed',1,1,'defends better'],['success_rate_adj','Success rate',100,0,'stays on schedule','%'],['def_success_rate_allowed_adj','Success rate allowed',100,1,'gets more early stops','%']]};
function seasonOf(){
  const doc=S.sport==='ncaaf'?(typeof MATCHDAY_ENGINE_TEAM_PROFILES!=='undefined'?MATCHDAY_ENGINE_TEAM_PROFILES:null):(typeof MATCHDAY_ENGINE_NCAAM_PROFILES!=='undefined'?MATCHDAY_ENGINE_NCAAM_PROFILES:null);
  // Last season's rates would describe other players.
  if(!doc?.teams||doc.factors_season!=null&&doc.factors_season!==doc.season)return null;
  const flat=t=>({...t,...(t.style||{})}),keys=Object.keys(doc.teams),find=n=>{const k=doc.teams[n]?n:keys.find(k=>bbNameMatches(k,n));return k?flat(doc.teams[k]):null};
  return {H:find(S.H.name),A:find(S.A.name),all:keys.map(k=>flat(doc.teams[k]))};
}
let SEASON=null,seasonFor='';
function season(){const key=S.m.id+S.H.name+(typeof MATCHDAY_ENGINE_GENERATED_AT!=='undefined'?MATCHDAY_ENGINE_GENERATED_AT:'');if(key!==seasonFor){seasonFor=key;SEASON=seasonOf()}return SEASON}
function yearRows(){
  const y=season();if(!y?.H||!y.A)return [];
  return YEAR[S.sport].map(([k,name,by,low,says,unit])=>{
    const v=[num(y.H[k]),num(y.A[k])];if(v.includes(null))return null;
    const all=y.all.map(t=>num(t[k])).filter(x=>x!=null),mean=all.reduce((a,b)=>a+b,0)/all.length,sd=Math.sqrt(all.reduce((a,b)=>a+(b-mean)**2,0)/all.length)||1;
    return {name,v:v.map(x=>x*by),text:x=>x.toFixed(1)+(unit||''),low:!!low,says,gap:(v[0]-v[1])/sd*(low===1?-1:1)}}).filter(Boolean);
}
function yearHead(rows){
  if(!rows.length)return 'This season';
  const best=k=>rows.filter(r=>k?r.gap<-.25:r.gap>.25).sort((a,b)=>Math.abs(b.gap)-Math.abs(a.gap));
  const a=best(0),b=best(1),T=[S.H.short,S.A.short];
  if(a[0]&&b[0])return `${T[0]} ${a[0].says}. ${T[1]} ${b[0].says}.`;
  const k=a.length?0:1,own=a.length?a:b;if(!own.length)return 'Very little between them this season';
  return own[1]?`${T[k]} ${own[0].says} and ${own[1].says}`:`${T[k]} ${own[0].says}`;
}
function gameRows(){
  const d=STATS;if(!d)return [];
  return LIVE[S.sport].map(([k,name,text,low,gap,now,after])=>{
    const p=d[k];if(!Array.isArray(p)||p[0]==null||p[1]==null)return null;const v=S.flip?[p[1],p[0]]:p;
    return {name,v:v.map(share),text:(x,i)=>text(v[i]),small:k==='fg'?i=>`${v[i][0]} of ${v[i][1]}`:null,low:!!low,signed:/^EPA/.test(name),gap,now,after}}).filter(Boolean);
}
function gameHead(rows){
  let best=null;rows.forEach(r=>{if(!r.gap)return;const d=r.v[0]-r.v[1],size=Math.abs(d)/r.gap;if(size>=1&&(!best||size>best.size+.5))best={size,r,k:(d>0)!==r.low?0:1}});
  return best?`${best.k?S.A.short:S.H.short} ${S.phase==='final'?best.r.after:best.r.now}`:'Very little between them';
}
function statRow(r){
  const e=el('div','wpStat'),d=r.v[0]-r.v[1],up=!d?-1:(d>0)!==r.low?0:1,top=Math.max(...r.v,0)*1.04||1;
  const wide=x=>r.signed?Math.max(4,Math.min(100,50+x*50)):Math.max(0,x/top*100);e.setAttribute('role','row');
  const cell=i=>{const b=el('b',up===i?'up':'',r.text(r.v[i],i));b.setAttribute('role','cell');if(r.small)b.append(el('small','',r.small(i)));return b};
  const bar=i=>{const t=el('div','wpBar '+(i?'b':'a')),f=el('i',up===1-i?'dim':'');t.setAttribute('aria-hidden','true');f.style.width=wide(r.v[i])+'%';f.style.background=S.col[i];t.append(f);return t};
  const name=el('span','',r.name);name.setAttribute('role','rowheader');e.append(cell(0),name,cell(1),bar(0),bar(1));return e;
}
function drawStats(){
  const past=S.phase!=='pre'&&S.phase!=='wait',game=past?gameRows():[],year=yearRows(),tab=game.length?'game':'year',rows=tab==='game'?game:year;
  const key=JSON.stringify([S.m.id,tab,S.phase==='final',rows.map(r=>r.v)]);if(key===KEYS.stats)return;KEYS.stats=key;
  const open=!!E.stats.querySelector('.readHelp')?.open;
  const head=el('div','wpHead');head.append(el('h2','',tab==='game'?(rows.length?gameHead(rows):'Team stats'):yearHead(rows)));
  if(rows.length){const more=el('details','readHelp'),q=el('summary','','?');q.setAttribute('aria-label','About these stats');
    more.append(q,el('p','',tab==='game'?LIVE_STAT_HELP[S.sport]:`Season averages. Points and success rates are adjusted for the opponents each team has played${S.sport==='ncaam'?', per 100 possessions':''}. Data provided by ${S.sport==='ncaam'?'CollegeBasketballData.com':'CollegeFootballData.com'}.`));more.open=open;head.append(more)}
  const names=el('div','wpWho');const mid=el('span','',tab==='game'?'This game':'This season');
  const n=[S.H,S.A].map((T,i)=>{const b=el('b','',T.short);b.style.color=lighter(S.col[i],6);return b});names.append(n[0],mid,n[1]);
  const grid=el('div','wpGrid');grid.setAttribute('role','table');grid.setAttribute('aria-label',`${S.H.short} on the left, ${S.A.short} on the right`);
  if(rows.length)rows.forEach(r=>grid.append(statRow(r)));
  else{grid.removeAttribute('role');grid.classList.add('none');const y=season(),gap=[y?.H?'':S.H.short,y?.A?'':S.A.short].filter(Boolean);
    grid.append(el('p','wpBig',`No season numbers for ${gap.join(' or ')||'these teams'}`))}
  kids(E.stats,[head,names,grid]);
}
async function loadStats(){
  if(statsBusy||!LIVE_URL||!S||S.phase==='pre')return;const id=GAME;statsBusy=true;statsAt=Date.now();
  try{const r=await fetch(`${LIVE_URL}?sport=${S.sport}&game=${encodeURIComponent(id)}`);if(r.ok){const d=await r.json();if(id===GAME){
    if(d?.stats)STATS=d.stats;if(Array.isArray(d?.trail)&&d.trail.length)TRAIL=d.trail.filter(q=>Array.isArray(q)&&q.length===4);refresh()}}}catch(e){}
  statsBusy=false;
}

/* ---------- what matters right now ---------- */
// A line between the two schools, with their numbers on it. says: the numbers as shown.
function split(title,a,b,says=String){
  const w=el('div','wpSplit'),bar=el('div','wpSplitBar'),n=(T,v,i)=>{const x=el('b','',says(v,i));x.append(el('small','',T.letters));return x};
  [a,b].forEach((v,i)=>{const p=el('i');p.style.cssText=`flex-grow:${v};background:${S.col[i]}`;if(v)bar.append(p)});
  w.append(n(S.H,a,0),el('span','',title),n(S.A,b,1),bar);w.setAttribute('role','img');w.setAttribute('aria-label',`${title}: ${S.H.short} ${says(a,0)}, ${S.A.short} ${says(b,1)}`);return w;
}
const start=()=>RULES[S.sport].start;
// This season's finals before this game, newest first, from the site's own list.
let FORM=null,formFor='';
function form(){
  const all=window.MATCHDAY_TEAM_FORM?.[S.sport]||[],key=S.m.id+all.length;if(key===formFor)return FORM;formFor=key;
  const from=competitionSeasonCutoff(DATA.comp_key).getTime(),kick=kickMs(S.m)||Date.now();
  const of=name=>all.filter(g=>g.status==='FINISHED'&&g.id!==S.m.id&&(g.home?.name===name||g.away?.name===name)&&num(g.score?.home)!=null&&num(g.score?.away)!=null&&Date.parse(g.kickoff)>=from&&Date.parse(g.kickoff)<kick)
    .sort((a,b)=>Date.parse(b.kickoff)-Date.parse(a.kickoff)).map(g=>g.home.name===name?[g.score.home,g.score.away]:[g.score.away,g.score.home]);
  const both=[of(S.m.home.name),of(S.m.away.name)],n=Math.min(10,both[0].length,both[1].length);
  return FORM=n<3?null:{n,won:both.map(l=>l.slice(0,n).filter(g=>g[0]>g[1]).length),scored:both.map(l=>l.reduce((t,g)=>t+g[0],0)/l.length)};
}
// The picks first, then as many of the season's numbers as the panel holds.
function lines(){
  const f=form(),pct=v=>v+'%',M=S.model,K=S.market,out=[],p=S.points;
  if(M)out.push(['The model, before '+start(),M.h,M.a,pct]);
  if(K)out.push(['The market, before '+start(),K,chanceWhole(100-K),pct]);
  // A score that disagrees with the pick above it was made at another time.
  if(p&&(!M||(p[0]-p[1])*(M.h-M.a)>=0))out.push(['Predicted score',...p]);
  const fans=S.fans&&S.fans[0]+S.fans[1]>1?['Fans\u2019 picks',...S.fans]:null,room=(S.phase==='final'?4:5)-(fans?1:0);
  if(f)out.push([`Last ${f.n} games`,...f.won,v=>`${v}-${f.n-v}`],['Points a game',...f.scored,v=>v.toFixed(1)]);
  out.splice(room);if(fans)out.push(fans);return out;
}
function pickLine(){
  const T=S.pick&&side(S.pick);if(S.phase==='final')return T&&S.s?`You picked ${T.short}.`:'You had no pick on this one.';
  return T?`You picked ${T.short}.`:'You had no pick on this one.';
}
function facts(list){const d=el('dl','wpFacts');list.filter(x=>x&&x[1]).forEach(([k,v,c])=>{const r=el('div',c||'');r.append(el('dt','',k),el('dd','',v));d.append(r)});return d.children.length?d:null}
function nextUp(T){
  const now=Date.now(),g=(DATA.matches||[]).filter(m=>m.id!==S.m.id&&m.status==='UPCOMING'&&kickMs(m)>now&&(m.home?.name===T.name||m.away?.name===T.name)).sort((a,b)=>kickMs(a)-kickMs(b))[0];
  if(!g)return null;const home=g.home.name===T.name,at=g.neutral?'vs.':home?'vs.':'at';
  return [`${T.short} next`,`${at} ${homeShort(home?g.away.name:g.home.name)}, ${kickoffTimeTbd(g)?dayName(kickMs(g)):new Date(kickMs(g)).toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'})}`];
}
function pickButtons(){
  const d=el('div','wpPick');d.setAttribute('role','group');d.setAttribute('aria-label','Your pick');
  [S.H,S.A].forEach(T=>{const on=S.pick===T.k,b=btn('wpOpt',T.short,()=>pickInGame(S.m.id,T.k).then(refresh));b.dataset.tab='pick'+T.k;b.setAttribute('aria-pressed',String(on));b.disabled=GAME_PICK_SENDING===String(S.m.id);d.append(b)});return d;
}
function nowHead(){
  const p=S.phase,by=S.s?Math.abs(S.s[0]-S.s[1]):0,won=ahead();
  if(p==='pre')return S.pick?'Your pick is in':S.open?'Who do you have?':'Coming up';
  if(p==='half')return S.pick&&won?(won.k===S.pick?`Your pick is up ${by}`:`Your pick is down ${by}`):'Halftime';
  if(p==='final')return S.pick&&won?(won.k===S.pick?'Your pick won':'Your pick lost'):won?`${won.short} by ${by}`:'Final';
  return S.pick?`You picked ${side(S.pick).short}`:'The picks';
}
function drawNow(){
  const p=S.phase,failed=GAME_PICK_ERROR===String(S.m.id),sending=GAME_PICK_SENDING===String(S.m.id);
  const next=p==='final'?[nextUp(S.H),nextUp(S.A)]:[],rows=lines();
  const key=JSON.stringify([S.m.id,p,nowHead(),S.model,rows,S.pick,S.open,failed,sending,next,p==='final'||p==='close'||p==='half'?S.s:0]);if(key===KEYS.now)return;KEYS.now=key;
  const had=E.now.contains(document.activeElement)?document.activeElement.dataset.tab:'';
  let list=[];const h=el('div','wpLead'),line=el('p','',p==='pre'?(S.open?(failed?'Your pick was not saved. Tap a team to try again.':S.pick?`You can change it until ${start()}.`:''):''):p==='half'||p==='final'?pickLine():'');if(failed)line.setAttribute('role','alert');
  h.append(el('h2','',nowHead()));if(line.textContent)h.append(line);
  const right=p==='final'&&S.model?.graded&&ahead()?S.model.pick===ahead().k:null;
  list=[h,p==='pre'&&S.open?pickButtons():null,...rows.map(x=>split(...x)),p==='final'?facts([right==null?null:['The model\u2019s pick',`${side(S.model.pick).short}, ${right?'right':'wrong'}`,right?'win':''],...next]):null,['pre','half','final'].includes(p)?E.slot:null];
  kids(E.now,list);if(had)E.now.querySelector(`[data-tab="${had}"]`)?.focus();
}
async function loadFans(force){
  if(!S||!S.pick&&S.phase==='pre'||!force&&Date.now()-fansAt<600000)return;fansAt=Date.now();
  const c=await commFetch('consensus',S.sport);if(c?.games){COMM_CONSENSUS=c.games;refresh()}
}

/* ---------- people ---------- */
let REGS=[],REGS_STATE='loading',regsAt=0,regsBusy=false,JOINED=false,ME=null,hereAt=0,MYPID='',joining=null;
const who=()=>({deviceId:deviceId(),handle:guestHandle()});
const mineToo=pid=>!!pid&&(pid===MYPID||pid===myProfileId());
const here=()=>REGS.filter(r=>r&&r.room===GAME&&!mineToo(r.pid)&&!muted().has(r.pid));
const muted=()=>{try{return new Set(JSON.parse(localStorage.getItem('matchday.lounge.muted')||'[]'))}catch(e){return new Set()}};
function mute(pid){const s=muted();pid?s.add(pid):s.clear();try{localStorage.setItem('matchday.lounge.muted',JSON.stringify([...s].slice(-200)))}catch(e){}MSG_OPEN='';drawChat();drawStands()}
// A fan is their own profile picture, or the avatar they chose; the site's own drawing of it.
const face=f=>profileAvatarHTML(f,'md');
const myself=()=>REGS.find(r=>r&&mineToo(r.pid))||(typeof PROFILE_ME!=='undefined'&&PROFILE_ME)||{name:guestHandle(),team:ME?.team};
const onSide=t=>!t||!S?1:bbNameMatches(t,S.H.name)?0:bbNameMatches(t,S.A.name)?2:1;
function drawStands(){
  const list=here().sort((a,b)=>onSide(a.team)-onSide(b.team)),room=phone()?99:list.length>13?12:13,off=muted().size;
  const key=JSON.stringify([GAME,phone(),JOINED,REGS_STATE,ME,off,[...list,JOINED?myself():{}].map(f=>[f.pid,f.name,f.team,f.avatar,f.frame,f.picture])]);if(key===KEYS.stands)return;KEYS.stands=key;
  const seat=(f,me)=>{const b=me?el('div','wpFan you'):btn('wpFan','',()=>fanCard(f));b.dataset.pid=me?'you':f.pid;b.innerHTML=face(f);b.append(el('span','',me?'You':f.name));if(!me)b.title=f.name;return b};
  const out=[JOINED?seat(myself(),true):null,...list.slice(0,room).map(f=>seat(f))];
  if(list.length>room)out.push(el('span','wpNone',`and ${list.length-room} more`));
  if(!list.length)out.push(el('p','wpNone',REGS_STATE==='ok'?(JOINED?'You are the first one here.':'Nobody else is here yet.'):REGS_STATE==='failed'?'Could not load who is here.':'Loading…'));
  kids(E.stands,out);
}
const raise=pid=>{const e=[...E.stands.children].find(x=>x.dataset?.pid===pid);if(e&&!calm()){e.classList.add('up');setTimeout(()=>e.classList.remove('up'),2300)}};
async function loadRegs(){
  if(!LEADERBOARD_URL||regsBusy)return;regsBusy=true;regsAt=Date.now();
  try{const d=await(await fetch(LEADERBOARD_URL+'?action=lounge')).json();if(!d?.ok)throw 0;REGS=d.regulars||[];REGS_STATE='ok'}catch(e){if(REGS_STATE!=='ok')REGS_STATE='failed'}
  regsBusy=false;if(onScreen)drawStands();
}
const shown=()=>ME&&!ME.hidden&&!ME.private;
function sayHere(){if(!JOINED||!shown())return;hereAt=Date.now();lbPost('lounge-here',{...who(),room:GAME,seat:''}).then(d=>{if(d?.pid&&d.pid!==MYPID){MYPID=d.pid;loadRegs()}})}
// You are in the room only after pressing Join in or saying something. Nothing
// is sent before the page knows whether you asked not to be shown.
function join(){
  if(JOINED)return Promise.resolve(true);if(joining)return joining;
  const id=GAME;joining=(async()=>{const d=await lbPost('lounge-mine',who());joining=null;if(id!==GAME||!onScreen)return false;
    if(!d?.ok){note('That did not go through. Try again.');return false}
    ME={hidden:!!d.hidden,private:!!d.private,look:d.look,team:d.team};JOINED=true;touched=Date.now();note('');sayHere();loadRegs();drawStands();drawFoot();return true})();
  return joining;
}
function leave(){if(!JOINED)return;JOINED=false;hereAt=0;if(shown())lbPost('lounge-here',{...who(),left:true})}
async function setShown(on){
  const d=await lbPost('lounge-save',{...who(),hidden:!on});if(!d?.ok)note('That was not saved. Try again.');else{ME.hidden=!!d.hidden;if(ME.hidden)lbPost('lounge-here',{...who(),left:true});else sayHere()}
  KEYS.foot='';drawFoot();
}

/* ---------- chat ---------- */
const SAY_MAX=200;let MSGS=[],MSGS_STATE='loading',chatAt=0,chatBusy=false,wordAt=0,MSG_OPEN='',sending=false,cheeredAt=0,stopped=false;
const words=m=>SETTINGS.censor===false&&m.bodyRaw||m.body;
function chatWait(){
  if(!JOINED||Date.now()-touched>600000)return 30000;const quiet=Date.now()-wordAt;return quiet<120000?4000:quiet<600000?8000:12000;
}
async function loadChat(){
  const id=GAME;chatBusy=true;chatAt=Date.now();let d=null;
  try{d=await(await fetch(LEADERBOARD_URL+'?action=lounge-chat&room='+encodeURIComponent(id))).json()}catch(e){}
  chatBusy=false;if(id!==GAME)return;
  if(!d?.ok){if(MSGS_STATE==='loading'){MSGS_STATE='failed';drawChat()}return}
  const first=MSGS_STATE!=='ok',had=new Set(MSGS.map(m=>m.id)),got=d.messages||[],ids=new Set(got.map(m=>m.id));MSGS_STATE='ok';
  // What you just said stays until the list, a few seconds old, has it.
  MSGS=[...got,...MSGS.filter(m=>!ids.has(m.id)&&mineToo(m.pid)&&Date.now()-m.at<15000)].sort((a,b)=>a.at-b.at);
  const fresh=first?[]:MSGS.filter(m=>!had.has(m.id)&&!mineToo(m.pid));
  if(fresh.length){wordAt=Date.now();if(fresh.some(m=>m.seen&&!REGS.some(r=>r.pid===m.pid)))regsAt=0;fresh.forEach(m=>raise(m.pid))}
  drawChat();
}
const clockAt=at=>new Date(at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
function drawChat(){
  const off=muted(),list=MSGS.filter(m=>!off.has(m.pid)),log=E.list;
  const key=JSON.stringify([GAME,MSGS_STATE,MSG_OPEN,SETTINGS.censor,off.size,MYPID,list.map(m=>m.id)]);if(key===KEYS.chat)return;KEYS.chat=key;
  const low=log.scrollHeight-log.scrollTop-log.clientHeight<60,at=log.scrollTop,out=[];let was=null;
  if(off.size){const r=el('li','wpMuted',`${many(off.size,'fan')} muted`);r.append(btn('wpLink','Unmute',()=>mute('')));out.push(r)}
  // Until someone speaks, the fans here fill the room.
  root.classList.toggle('quiet',!list.length);
  if(!list.length)out.push(el('li','wpBig'+(MSGS_STATE==='ok'?' hush':''),MSGS_STATE==='ok'?'Nobody has said anything yet':MSGS_STATE==='failed'?'Chat could not load. Trying again.':'Loading\u2026'));
  list.forEach(m=>{
    const own=mineToo(m.pid),same=was&&was.pid===m.pid&&was.name===m.name&&m.at-was.at<300000,r=el('li','wpMsg'+(own?' me':'')+(same?' same':'')),k=onSide(m.team);was=m;
    if(!own&&k!==1)r.style.setProperty('--tc',S.col[k/2]);
    if(!same){const by=el('div','wpBy');by.append(m.pid?btn('wpLinkName',own?'You':m.name,()=>own?openProfile(m.pid):fanCard(REGS.find(f=>f.pid===m.pid)||m)):el('b','',m.name),el('time','',clockAt(m.at)));r.append(by)}
    const line=el('div','wpLine');line.append(el('p','',words(m)));
    if(!own){const open=MSG_OPEN===m.id,b=btn('wpDots','\u22ef',()=>{MSG_OPEN=open?'':m.id;drawChat();E.list.querySelector(`[data-id="${CSS.escape(m.id)}"]`)?.focus()});b.dataset.id=m.id;b.setAttribute('aria-label',`Report or mute ${m.name}`);b.setAttribute('aria-expanded',String(open));line.append(b)}
    r.append(line);if(MSG_OPEN===m.id){const two=el('div','wpTwo');two.append(btn('wpOpt','Report',()=>report(m)),btn('wpOpt','Mute this fan',()=>mute(m.pid)));r.append(two)}
    out.push(r)});
  kids(log,out);log.scrollTop=list.length?(low?1e9:at):0;
}
function note(text){E.err.textContent=text;E.err.hidden=!text}
async function report(m){
  if(!confirm('Report this message? Three reports hide it until it is reviewed.'))return;
  const d=await lbPost('lounge-report',{...who(),id:m.id});MSG_OPEN='';if(d?.hidden)MSGS=MSGS.filter(x=>x.id!==m.id);
  note(d?.ok?'':d?.error||'That did not send. Try again.');if(d?.ok)E.say.textContent='Reported. Thank you.';drawChat();
}
async function say(text){
  text=String(text).replace(/\s+/g,' ').trim();if(!text||sending||stopped)return false;const id=GAME;sending=true;drawFoot();
  let d=null;if(await join())d=await lbPost('lounge-say',{...await talkWriter(),room:id,body:text});
  sending=false;if(id!==GAME)return false;
  if(!d?.ok){if(d||JOINED)note(d?.error||'That did not send. Try again.');if(d?.stopped)stopped=true;drawFoot();return false}
  note('');wordAt=touched=Date.now();MYPID=d.message.pid||MYPID;if(!MSGS.some(m=>m.id===d.message.id))MSGS.push(d.message);
  drawFoot();drawChat();E.list.scrollTop=1e9;raise('you');return true;
}
async function send(){const text=E.word.value;if(await say(text)&&E.word.value===text){E.word.value='';drawFoot()}}
// A cheer is a real message, so every fan in the room sees the same one.
async function cheer(text){if(await say(text)){cheeredAt=Date.now();drawFoot()}}
function cheerLine(){
  const k=onSide(ME?.team||SETTINGS.favoriteTeam),mine=S.pick||(k===0?'h':k===2?'a':'');
  return S.phase==='final'?'Good game.':mine?`Let's go, ${side(mine).short}!`:"Let's go!";
}
// One button: Join in, then Cheer while the box is empty, Send once it is not.
function drawFoot(){
  const cheering=!E.word.value.trim()&&Date.now()-cheeredAt>=60000,key=JSON.stringify([GAME,JOINED,ME,sending,stopped,cheering]);if(key===KEYS.foot)return;KEYS.foot=key;
  const had=document.activeElement===E.join;E.join.hidden=JOINED;E.form.hidden=!JOINED;if(had&&JOINED)(phone()?E.send:E.word).focus();
  E.send.textContent=cheering?'Cheer':'Send';E.send.type=cheering?'button':'submit';E.send.disabled=sending||stopped;E.word.disabled=stopped;
  if(JOINED){const l=el('label'),c=el('input');c.type='checkbox';c.checked=shown();c.disabled=ME.private;c.onchange=()=>setShown(c.checked);l.append(c,ME.private?'Your profile is private, so you are never shown':'Other fans can see you');kids(E.priv,[l])}
  else kids(E.priv,[el('span','','Fans see you once you join')]);
}

/* ---------- a fan's card ---------- */
let backTo=null;
function fanCard(f){
  if(!f?.pid)return;backTo=document.activeElement;const top=el('div','wpCardTop'),pic=el('div','wpFace');pic.innerHTML=face(REGS.find(r=>r?.pid===f.pid)||f);
  const t=el('div');t.append(el('h2','',f.name),f.team?el('p','',`${homeShort(f.team)} fan`):'');top.append(pic,t);
  const two=el('div','wpTwo');two.append(btn('wpGo','See profile',()=>{shut();openProfile(f.pid)}),btn('wpOpt','Mute this fan',()=>{shut();mute(f.pid)}));
  kids(E.card,[top,two,btn('wpOpt','Close',shut)]);E.card.setAttribute('aria-label',f.name);E.sheet.hidden=false;two.firstChild.focus();
}
function shut(){if(E.sheet.hidden)return;E.sheet.hidden=true;if(backTo?.isConnected)backTo.focus({preventScroll:true})}
function sheetKey(e){
  if(e.key==='Escape'){e.stopPropagation();return shut()}if(e.key!=='Tab')return;
  const b=[...E.card.querySelectorAll('button')],i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?b.length-1:1))%b.length].focus();
}

/* ---------- the page ---------- */
// One thing at a time beside the chat. Each part of a game opens on the one that
// fits it, until a fan picks another; on a phone the chat is one of them.
const tabList=()=>[phone()?['talk','Talk']:null,hasRun()?['run','Score']:null,['stats','Stats'],['game',S.phase==='final'?'Result':'Picks']].filter(Boolean);
function chooseTab(){
  const all=tabList().map(t=>t[0]),fit={pre:'game',wait:'game',half:'stats',final:'game'}[S.phase]||'run';
  TAB=all.includes(TAB_MINE)?TAB_MINE:phone()&&['wait','live','close'].includes(S.phase)?'talk':all.includes(fit)?fit:'game';
}
function drawTabs(){
  const list=tabList(),key=JSON.stringify([TAB,list]);if(key===KEYS.tabs)return;KEYS.tabs=key;const had=E.tabs.contains(document.activeElement);
  kids(E.tabs,list.map(([k,t])=>{const b=btn('',t,()=>pickTab(k));b.dataset.tab=k;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(k===TAB));b.tabIndex=k===TAB?0:-1;return b}));
  if(had)E.tabs.querySelector('[aria-selected=true]').focus();
}
function pickTab(k){TAB_MINE=k;sizes();if(k==='talk')E.list.scrollTop=MSGS.length?1e9:0}
function tabKey(e){const all=tabList().map(t=>t[0]),n=all.length,i=all.indexOf(TAB),to=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i+n-1:-1;if(to<0)return;e.preventDefault();pickTab(all[to%n]);E.tabs.querySelector('[aria-selected=true]').focus()}
function paintClass(){['pre','wait','live','half','close','final'].forEach(p=>root.classList.toggle(p,S?.phase===p));root.classList.toggle('fb',S?.sport==='ncaaf');['talk','run','stats','game'].forEach(t=>root.classList.toggle('t-'+t,TAB===t))}
// On a phone the keyboard covers part of the page; the page takes what is left,
// so the score stays in view while typing.
function sizes(){
  if(!root||!onScreen)return;const v=window.visualViewport;
  if(phone()&&v&&v.scale<1.05){root.style.height=Math.round(v.height)+'px';root.style.top=Math.round(v.offsetTop)+'px'}else{root.style.height='';root.style.top=''}
  if(S){chooseTab();paintClass();drawTabs();drawRun();drawStands();drawChat();freshness()}
}
function build(host){
  root=el('div','wp');root.id='watchParty';KEYS={};
  const bar=el('header','wpTop'),logo=el('img');logo.src='icon-192.png';logo.alt='';logo.width=logo.height=24;E={};
  E.fresh=el('span','wpFresh');bar.append(logo,el('b','','Watch Party'),E.fresh);
  bar.append(btn('','Back to game',goBack));
  E.title=el('h1','srOnly');E.say=el('div','srOnly');E.say.setAttribute('role','status');
  E.score=el('section','wpScore');E.score.setAttribute('aria-label','Score');E.band=el('div','wpBand');E.band.setAttribute('aria-hidden','true');
  E.run=el('section','wpCard wpRun');const rh=el('div','wpHead');E.runHead=el('h2');E.runSub=el('p');rh.append(E.runHead,E.runSub);
  const box=el('div','wpChart');E.chart=el('canvas');E.chart.tabIndex=0;E.chart.setAttribute('role','img');E.tip=el('p','wpTip');E.runWait=el('p','wpRunWait');box.append(E.chart,E.tip,E.runWait);E.run.append(rh,box);
  E.chart.onpointermove=scrubBy;E.chart.onpointerdown=scrubBy;E.chart.onpointerleave=E.chart.onpointerup=E.chart.onpointercancel=E.chart.onblur=()=>{if(scrub!=null){scrub=null;drawRun()}};E.chart.onkeydown=scrubKey;
  E.tabs=el('div','wpTabs');E.tabs.setAttribute('role','tablist');E.tabs.setAttribute('aria-label','Watch Party');E.tabs.onkeydown=tabKey;
  E.stats=el('section','wpCard wpStats');E.stats.setAttribute('aria-label','Team stats');E.now=el('section','wpCard wpNow');E.now.setAttribute('aria-label','Picks');
  // High fives and challenges are built apart from this page.
  E.slot=el('div','wpSlot');E.slot.id='watchTogether';
  const room=el('section','wpCard wpRoom');room.setAttribute('aria-label','The room');E.stands=el('div','wpStands');E.stands.setAttribute('role','group');E.stands.setAttribute('aria-label','Fans here');
  E.list=el('ul','wpList');E.list.setAttribute('role','log');E.list.setAttribute('aria-label','Chat');E.list.tabIndex=0;room.append(E.stands,E.list);
  const foot=el('section','wpCard wpFoot');foot.setAttribute('aria-label','Join in');E.join=btn('wpGo','Join in',()=>join());
  const form=E.form=el('form','wpSay');E.word=el('input');E.word.maxLength=SAY_MAX;E.word.placeholder='Say something';E.word.setAttribute('aria-label','Say something');E.word.autocomplete='off';E.word.enterKeyHint='send';
  E.word.oninput=drawFoot;E.send=btn('wpGo','Send',()=>{if(E.send.type==='button')cheer(cheerLine())});form.append(E.word,E.send);form.onsubmit=e=>{e.preventDefault();send()};
  E.err=el('p','wpErr');E.err.setAttribute('role','alert');E.err.hidden=true;E.priv=el('div','wpPriv');foot.append(E.join,form,E.err,E.priv);
  E.word.onfocus=()=>{root.classList.add('typing');setTimeout(()=>{sizes();E.list.scrollTop=1e9},60)};E.word.onblur=()=>setTimeout(()=>{root.classList.remove('typing');sizes()},120);
  E.sheet=el('div','wpSheet');E.sheet.hidden=true;E.card=el('div','wpFanCard');E.card.setAttribute('role','dialog');E.card.setAttribute('aria-modal','true');E.sheet.append(E.card);E.sheet.onclick=e=>{if(e.target===E.sheet)shut()};E.sheet.onkeydown=sheetKey;
  E.none=el('section','wpCard wpNoGame');E.none.hidden=true;
  root.append(E.title,E.say,bar,E.score,E.run,E.tabs,E.stats,E.now,room,foot,E.none,E.sheet);
  root.addEventListener('pointerdown',()=>{touched=Date.now()});root.addEventListener('keydown',()=>{touched=Date.now()});
  host.replaceChildren(root);new ResizeObserver(()=>{if(S&&onScreen)drawRun()}).observe(box);
}
function goBack(){
  const m=S?.m;if(!m)return setView('matches');setView(S.phase==='final'?'results':S.phase==='pre'?'matches':'pending');openMatchModal(m.id);
}
// No game in the address, or one that is not on the board: the games there are.
function drawNone(){
  const ready=(DATA.matches||[]).length>0,wrong=!!GAME&&ready;
  const rank=m=>liveScore(m)&&!liveScore(m).final?0:1,list=(DATA.matches||[]).filter(m=>m.home?.name&&m.away?.name&&watchSport(m.id)&&(rank(m)===0||m.status==='UPCOMING'&&kickMs(m)>Date.now())).sort((a,b)=>rank(a)-rank(b)||kickMs(a)-kickMs(b)).slice(0,10);
  const key=JSON.stringify(['none',GAME,ready,currentSportKey(),list.map(m=>[m.id,scorePlainText(m)])]);if(key===KEYS.none)return;KEYS.none=key;
  const pills=el('div','wpPills');[['ncaaf','Football'],['ncaam','Basketball']].forEach(([k,t])=>{const b=btn('',t,()=>{setWatchGame('');GAME='';pickSport(k)});b.setAttribute('aria-pressed',String(currentSportKey()===k));pills.append(b)});
  const ul=el('ul','wpGames');list.forEach(m=>{const L=liveScore(m),li=el('li'),b=btn('','',()=>go(m.id));b.append(el('b','',`${homeShort(m.away.name)} ${m.neutral?'vs.':'at'} ${homeShort(m.home.name)}`),el('span',L?'on':'',L?`${L.away}\u2013${L.home}, ${L.label}`:kickoffTimeTbd(m)?dayName(kickMs(m)):`${dayName(kickMs(m))}, ${kickClock(m.kickoff)}`));li.append(b);ul.append(li)});
  kids(E.none,[el('h2','',!ready?'Loading the games…':wrong?'That game is not on the board. Pick another.':'Pick a game to follow'),pills,ready&&!list.length?el('p','wpBig','No games coming up'):ul]);
}
function go(id){setWatchGame(id);setView('watch')}
// Everything on the page, each part redrawn only when what it shows changed.
function refresh(){
  if(!root||!onScreen)return;const was=S;S=readGame();
  root.classList.toggle('nogame',!S);E.none.hidden=!!S;if(!S){paintClass();return drawNone()}
  if(playing()&&S.s){const x=[S.p,S.c,...(S.flip?[S.s[1],S.s[0]]:S.s)],l=SEEN.at(-1);if(!l||l[2]!==x[2]||l[3]!==x[3]||l[0]!==x[0])SEEN.push(x)}
  if(!was||was.m.id!==S.m.id){E.title.textContent=`${S.H.short} vs. ${S.A.short} Watch Party`;document.title=viewDocTitle('watch')}
  if(was&&was.phase!==S.phase){statsAt=0;fansAt=0}
  chooseTab();paintClass();drawScore(was);moment(was);drawTabs();drawRun();drawStats();drawNow();drawStands();drawChat();drawFoot();freshness();
  if(!was||was.phase!==S.phase)document.dispatchEvent(new CustomEvent('matchday:watch',{detail:state()}));
}
const state=()=>S&&{game:S.m.id,sport:S.sport,phase:S.phase,room:GAME,joined:JOINED,home:S.H.name,away:S.A.name,score:S.s,slot:E.slot};
function reset(){
  TAB_MINE='';leave();TRAIL=[];SEEN=[];STATS=null;statsAt=0;fansAt=0;MSGS=[];MSGS_STATE='loading';chatAt=0;MSG_OPEN='';S=null;KEYS={};cheeredAt=0;scrub=null;if(root){E.slot.replaceChildren();E.word.value='';note('');shut()}
}
function arrive(){onScreen=true;touched=Date.now();$('#app')?.classList.add('watching')}
function gone_(){onScreen=false;leave();shut()}
function tick(){
  if(VIEW!=='watch'){if(onScreen)gone_();return}
  if(!root?.isConnected)return;if(!onScreen||GAME!==WATCH_GAME)return open(root.parentNode);
  const now=Date.now();if(document.hidden){hiddenAt=hiddenAt||now}else hiddenAt=0;
  // Following a game with nothing pressed is what the page is for, so a visible
  // page stays in the room while the game is on.
  if(JOINED&&now-hereAt>60000&&(hiddenAt?now-hiddenAt<600000:playing()||now-touched<1800000))sayHere();
  if(document.hidden)return;
  refresh();if(!S)return;
  if(now-statsAt>120000&&(playing()||!statsAt))loadStats();
  loadFans();
  const awake=playing()||now-touched<600000;if(!LEADERBOARD_URL||!awake)return;
  if(now-regsAt>30000)loadRegs();if(!chatBusy&&now-chatAt>chatWait())loadChat();
}
function open(host){
  if(!host)return;if(!root||root.parentNode!==host)build(host);
  if(GAME!==WATCH_GAME){reset();GAME=WATCH_GAME}
  arrive();sizes();refresh();
}
window.MatchdayWatch={open,go,state,_test:{gone,phaseOf,periodName}};
setInterval(tick,1000);
addEventListener('resize',sizes);window.visualViewport?.addEventListener('resize',sizes);window.visualViewport?.addEventListener('scroll',sizes);
addEventListener('pagehide',()=>{if(JOINED&&shown())navigator.sendBeacon?.(LEADERBOARD_URL+'?action=lounge-here',new Blob([JSON.stringify({token:authToken()||undefined,...who(),left:true})],{type:'application/json'}))});
document.fonts?.ready.then(()=>{if(S&&onScreen)drawRun()});
})();
