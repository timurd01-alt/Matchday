// What fans do together in the Lounge: high fives, Pop-a-shot against another
// fan with a weekly room record, and trivia rounds. The server side, and the
// rules about who can take part, are in api/_lounge_play.js.
//
// The Lounge owns the room, the fans and the requests; this file owns the rest.
// It never makes anybody up: every fan it shows came from the server.
//
//   LoungePlay.start(host)     once, when the page is built
//   LoungePlay.enter(room)     joined or changed rooms; enter(null) on leaving
//   LoungePlay.hear(play)      `play` from every lounge-chat answer
//   LoungePlay.busy()          true: ask for the chat every 4 seconds
//   LoungePlay.five(pid), .challenge(pid), .shoot(), .trivia(sport)
//   LoungePlay.waiting(pid)    that fan has a hand up for you
//   LoungePlay.doing(pid)      'High five', 'Shoot', 'Think' or ''
//   LoungePlay.card()          the side panel's block
//   LoungePlay.paint(g, spot, now, scale)   over the fans, every frame
//   LoungePlay.moving(now)     true while paint has something in motion
//   LoungePlay.close()         shuts its window; true if one was open
(()=>{
'use strict';
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const btn=(cls,text,fn)=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),easeOut=k=>1-(1-k)**3;
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;

// ---- Pop-a-shot rules: the same lines as api/_lounge_play.js ------------------
/* shot rules start */
const SHOT = { rules: 2, first: 2100, more: 180, most: 5400, last: 600, x0: 16, x1: 224, speed: 400 / 60, fly: 36 };
const shotLevel = s => 1 + Math.floor(s.made / 4);
const shotTimes = s => s.run >= 10 ? 4 : s.run >= 6 ? 3 : s.run >= 3 ? 2 : 1;
const shotBand = s => Math.max(.085, .19 - .015 * shotLevel(s));
// Where the green sits on the power bar: higher for a hoop that has rolled away.
const shotMid = s => .7 + .12 * s.far;
const shotLate = s => s.end - s.t <= SHOT.last;
const shotPower = s => { const k = (s.t - s.hold) / 60 * Math.min(1.5, .85 + .07 * shotLevel(s)) % 2; return k > 1 ? 2 - k : k; };
const shotHand = s => 120 + Math.sin(s.t / 60 * (1.1 + .09 * shotLevel(s)) + 1 + s.seed % 97 / 15) * 78;
const shotEase = (v, to, by) => v + Math.max(-by, Math.min(by, to - v));
const shotStart = seed => ({ seed, t: 0, end: SHOT.first, score: 0, made: 0, run: 0, thrown: 0, ph: seed % 628 / 100, wide: 32, far: 0, hx: 120, hold: null, balls: [], log: [], news: [], over: false });
function shotPress(s) { if (s.over || s.hold != null || s.t >= s.end || s.balls.some(b => b.k < .35)) return false; s.hold = s.t; return true; }
function shotRelease(s, at) {
  if (s.hold == null) return false;
  const x = Math.round(Math.max(SHOT.x0, Math.min(SHOT.x1, at)) * 10) / 10, power = shotPower(s);
  s.log.push([s.hold, s.t, x]); s.hold = null; s.thrown++;
  s.balls.push({ x, k: 0, off: (power - shotMid(s)) / shotBand(s), gold: s.thrown % 5 === 0 });
  return true;
}
function shotLand(s, b) {
  const d = b.x - s.hx, a = Math.abs(d), o = Math.abs(b.off), bank = a < 6 && b.off > 1 && b.off < 1.9, rattle = a >= 7.5 || o > .8;
  if (a < 11 && o <= 1 || bank) {
    const clean = a < 4.5 && o < .55, late = shotLate(s); s.run++; s.made++;
    const times = shotTimes(s), n = (clean ? 3 : 2) * (b.gold ? 2 : 1) * times + (late ? 1 : 0), longer = s.run % 5 === 0 && s.t < s.end && s.end < SHOT.most;
    s.score += n; if (longer) s.end = Math.min(SHOT.most, s.end + SHOT.more);
    s.news.push({ what: bank ? 'bank' : clean ? 'swish' : rattle ? 'rattle' : 'good', ball: b, n, times, longer, late });
  } else { s.run = 0; s.news.push({ what: b.off < -1 ? 'short' : b.off > 1 && a < 18 ? 'strong' : a < 18 ? 'rim' : 'wide', ball: b, d }); }
}
function shotStep(s) {
  if (s.over) return;
  s.t++; const t = s.t / 60, L = shotLevel(s);
  s.ph += Math.min(1.35, .5 + L * .12) * (L > 4 && Math.sin(t * 1.3) > .55 ? .15 : 1) / 60;
  s.wide = shotEase(s.wide, Math.min(72, 22 + L * 10), .15);
  // From level 4 the hoop also rolls away and back.
  s.far = shotEase(s.far, L > 3 ? Math.sin(t * .8 + s.seed % 89) * Math.min(1, .55 + (L - 4) * .15) : 0, .012);
  s.hx = 120 + Math.sin(s.ph) * s.wide;
  s.balls = s.balls.filter(b => {
    const was = b.k; b.k += 1 / SHOT.fly;
    if (L > 2 && was < .3 && b.k >= .3 && Math.abs(shotHand(s) - b.x) < 11) { s.run = 0; s.news.push({ what: 'block', ball: b, d: b.x - shotHand(s) }); return false; }
    if (b.k < 1) return true;
    shotLand(s, b); return false;
  });
  if (s.t >= s.end && !s.balls.length && s.hold == null) s.over = true;
}
/* shot rules end */

// ---- state ------------------------------------------------------------------
// The host the Lounge passes to start():
//   mount             the element windows open over
//   post(action,body) sends to the API as this fan; me() their public id; name()
//   muted()           a Set of public ids whose fans are never shown here
//   cols(pid), face(pid)   a fan's two colours, and a small picture of them
//   act(pid,name)     plays one of the room's own movements
//   tell(text)        the screen reader's line
//   look()            asks who is in the room now
//   refresh()         asks for the chat now; touch() counts as being here
//   changed()         the side panel's block is different
let H=null,ROOM=null,ITEMS=[],BOARD=null,SKEW=0,FX=[],WIN=null,asked=new Set(),quietAt=0;
const SEEN=new Map();
const now=()=>Date.now()+SKEW,me=()=>H.me()||'';
const mine=p=>!!p&&p.pid===me();
const inIt=x=>x.kind==='quiz'?x.players.some(mine):mine(x.by)||mine(x.to);
const rival=x=>mine(x.by)?x.to:x.by,mySide=x=>mine(x.by)?x.by:x.to;
const send=async body=>{const d=await H.post('lounge-play',{room:ROOM,...body});if(d?.now)SKEW=d.now-Date.now();if(d?.item)hearItem(d.item);return d};
const oops=d=>{H.tell(d?.error||'That did not send. Try again.');note(d?.error||'That did not send. Try again.')};
function put(x){const i=ITEMS.findIndex(o=>o.id===x.id);if(i<0)ITEMS.push(x);else ITEMS[i]=x}

// ---- news from the room -------------------------------------------------------
// The list is a few seconds old when it arrives, so an answer to your own
// request is kept until the list has caught up with it.
const KEPT=new Map();
const newer=(a,b)=>{const n=x=>x.kind==='five'?(x.back?1:0):x.kind==='quiz'?x.players.reduce((t,p)=>t+p.marks.replace(/\./g,'').length+1,0):(x.state==='done'?9:0)+['by','to'].reduce((t,s)=>t+({ready:0,playing:1,played:2}[x[s]?.run]||0),0);return n(a)>=n(b)?a:b};
function hearItem(x){KEPT.set(x.id,{x,until:Date.now()+9000});put(x);meet(x);redraw()}
function hear(play){
  if(!H||!play||ROOM==null)return;const off=H.muted(),gone=ITEMS;
  ITEMS=play.items.filter(x=>x.kind==='quiz'||!off.has(x.by.pid)&&!off.has(x.to?.pid)).map(x=>x.kind==='quiz'?{...x,players:x.players.filter(p=>!off.has(p.pid))}:x).filter(x=>x.kind!=='quiz'||x.players.length);
  KEPT.forEach((k,id)=>{if(k.until<Date.now())return KEPT.delete(id);const had=ITEMS.find(x=>x.id===id);put(had?newer(had,k.x):k.x)});
  if(play.board)BOARD=play.board;ITEMS.sort((a,b)=>a.at-b.at);ITEMS.forEach(meet);strangers();
  // A challenge of yours that closed before it was played.
  gone.forEach(x=>{if(x.kind==='shot'&&x.to&&mine(x.by)&&x.state!=='done'&&!ITEMS.some(o=>o.id===x.id)){note(`${x.to.name} can't play right now.`,x.to.pid);if(WIN?.kind==='shot'&&WIN.id===x.id)WIN.closed()}});
  redraw()}
// Somebody is playing who the room has not drawn yet: look again at who is here.
let lookedAt=0;
function strangers(){if(Date.now()-lookedAt>8000&&ITEMS.some(x=>[x.by,x.to,...(x.players||[])].some(p=>p&&!mine(p)&&!H.face(p.pid)))){lookedAt=Date.now();H.look?.()}}
// Something seen for the first time, or that moved on, gets its animation once.
function meet(x){
  const was=SEEN.get(x.id),t=performance.now(),fresh=now()-x.at<20000;
  const stage=x.kind==='five'?(x.back?'back':'up'):x.kind==='quiz'?'on':x.state==='done'?'done':'on';SEEN.set(x.id,stage);if(SEEN.size>300)SEEN.delete(SEEN.keys().next().value);
  if(was===stage)return;
  if(x.kind==='five'){
    if(stage==='back'&&now()-x.back<20000){FX.push({k:'clap',a:x.by.pid,b:x.to.pid,t});H.act?.(x.by.pid,'High five');H.act?.(x.to.pid,'High five');if(inIt(x))H.tell(`High five with ${rival(x).name}.`)}
    else if(stage==='up'&&mine(x.to)&&now()-x.at<60000)H.tell(`${x.by.name} has a hand up for you.`)}
  if(x.kind==='shot'&&x.to&&!was&&fresh)FX.push({k:'toss',a:x.by.pid,b:x.to.pid,t});
  if(x.kind==='shot'&&stage==='done'&&was&&x.to)FX.push({k:'win',a:(x.by.score>=x.to.score?x.by:x.to).pid,t});
  if(x.kind==='quiz'&&!was&&fresh)FX.push({k:'cards',a:x.by.pid,t});
  if(stage==='done'&&x.to&&inIt(x)&&WIN?.kind==='shot'&&WIN.id===x.id)WIN.settled(x);
  else if(stage==='done'&&was&&x.to&&inIt(x))note(resultLine(x),rival(x).pid,['See it',()=>openMatch(x)])}
const resultLine=x=>{const a=mySide(x),b=rival(x);return a.score===b.score?`You and ${b.name} tied at ${a.score}.`:a.score>b.score?`You beat ${b.name}, ${a.score} to ${b.score}.`:`${b.name} beat you, ${b.score} to ${a.score}.`};
let SHOWN='';
// The side panel is drawn again only when something on it is different.
function redraw(){prompts();WIN?.news?.();const k=JSON.stringify([ITEMS,BOARD,!!roundOn()]);if(k!==SHOWN){SHOWN=k;H.changed()}}
const live=kind=>ITEMS.filter(x=>x.kind===kind);
const roundOn=()=>live('quiz').find(x=>x.open[x.open.length-1]+12000>now()&&x.players.some(p=>p.marks.includes('.')));
const handUp=(from,to)=>live('five').find(x=>!x.back&&x.by.pid===from&&(!to||x.to.pid===to)&&now()-x.at<60000);
function busy(){return !!WIN||now()-quietAt<30000||ITEMS.some(x=>inIt(x)&&(x.kind==='five'?!x.back:x.state!=='done'))||!!roundOn()}

// ---- prompts: what another fan is asking of you --------------------------------
let NOTE=null,noteTimer=0;
function note(text,pid,go){NOTE={text,pid,go,key:'note:'+Date.now()};clearTimeout(noteTimer);noteTimer=setTimeout(()=>{NOTE=null;prompts()},6500);prompts()}
function prompts(){
  if(!H?.asks)return;const list=[];
  if(ROOM!=null&&!WIN){
    live('five').filter(x=>!x.back&&mine(x.to)&&now()-x.at<60000).slice(-1).forEach(x=>list.push({key:x.id,pid:x.by.pid,text:'wants a high five',name:x.by.name,yes:['High five back',()=>five(x.by.pid)],hand:1}));
    live('shot').filter(x=>x.to&&mine(x.to)&&x.to.run==='ready'&&x.state!=='done').slice(-1).forEach(x=>list.push({key:x.id,pid:x.by.pid,name:x.by.name,text:'wants to play you at Pop\u2011a\u2011shot',yes:['Play',()=>answerTo(x)],no:['Not now',()=>{asked.add(x.id);ITEMS=ITEMS.filter(o=>o!==x);send({do:'no',id:x.id});redraw()}]}));
    const r=roundOn();if(r&&!r.players.some(mine))list.push({key:r.id,pid:r.by.pid,name:r.by.name,text:'started a trivia round',yes:['Join',()=>trivia()]})}
  const open=list.filter(p=>!asked.has(p.key)).slice(0,2);if(NOTE)open.push({key:NOTE.key,pid:NOTE.pid,text:NOTE.text,yes:NOTE.go});
  const box=H.asks,key=open.map(p=>p.key).join();
  // A face that loads late slips in beside the words: the buttons stay put, so no tap is lost.
  if(box.dataset.key===key){open.forEach((p,i)=>{const r=box.children[i],gap=r?.querySelector('.lgpBlank'),f=gap&&H.face(p.pid);if(f)gap.replaceWith(f)});return}const had=box.contains(document.activeElement),was=(box.dataset.key||'').split(',');box.dataset.key=key;
  box.replaceChildren(...open.map(p=>{
    const r=el('div','lgpAsk'+(was.includes(p.key)?'':' new'));if(p.pid)r.append(face(p.pid));
    const t=el('p');if(p.name)t.append(el('b','',p.name));t.append(p.name?' '+p.text:p.text);r.append(t);const row=el('div','lgpRow');
    if(p.yes)row.append(btn('lgBtn main',p.yes[0],()=>{if(p.key===NOTE?.key)NOTE=null;p.yes[1]();prompts()}));if(p.no)row.append(btn('lgBtn',p.no[0],p.no[1]));
    else if(!p.key.startsWith('note:'))row.append(btn('lgBtn','Not now',()=>{asked.add(p.key);prompts()}));if(row.children.length)r.append(row);return r}));
  if(had)(box.querySelector('button')||H.mount.querySelector('canvas'))?.focus({preventScroll:true})}

// ---- high fives ---------------------------------------------------------------
// Their request goes away on the tap, not when the server answers. It comes back
// if the return was not saved.
async function five(pid){
  quietAt=now();const up=handUp(pid,me());if(up){asked.add(up.id);prompts()}
  const d=await send({do:'five',to:pid});if(!d?.ok){if(up){asked.delete(up.id);prompts()}return oops(d)}H.refresh();if(!d.item?.back){H.act?.(me(),'High five');H.tell(`Your hand is up for ${d.item?.to.name||'them'}.`)}}

// ---- sound: made here, no files ------------------------------------------------
let AC=null,LOUD=true;try{LOUD=localStorage.getItem('matchday.loungeSound')!=='off'}catch{}
function audio(){if(!LOUD||!(window.AudioContext||window.webkitAudioContext))return null;AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}
function tone(f,to,len,vol,type='sine',wait=0){const c=audio();if(!c)return;const t=c.currentTime+wait,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(c.destination);o.start(t);o.stop(t+len)}
let HISS=null;
function hiss(f,to,len,vol,wait=0){const c=audio();if(!c)return;if(!HISS){HISS=c.createBuffer(1,c.sampleRate/2,c.sampleRate);const d=HISS.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}const t=c.currentTime+wait,n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=HISS;b.type='bandpass';b.Q.value=.9;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+len);n.connect(b).connect(g).connect(c.destination);n.start(t);n.stop(t+len)}
const clank=(w=0,v=.09)=>{tone(620,560,.16,v,'triangle',w);tone(1490,1400,.09,v*.5,'sine',w)},net=(w=0)=>hiss(4200,1500,.26,.3,w);
const SFX={swish:()=>net(),good:()=>{clank(0,.04);net(.03)},rattle:()=>{clank();clank(.24,.06);net(RATTLE)},bank:()=>{tone(210,120,.12,.2,'triangle');net(.09)},rim:()=>clank(),strong:()=>{tone(210,120,.12,.2,'triangle')},short:()=>clank(0,.05),wide:()=>tone(110,70,.14,.16),block:()=>{hiss(1300,500,.11,.4);tone(150,80,.12,.2)},
  up:n=>[0,.07].forEach((w,i)=>tone([0,440,587,740,988][n]*(1+i*.5),[0,440,587,740,988][n]*(1+i*.5),.16,.08,'triangle',w)),beat:()=>tone(520,500,.09,.08,'triangle'),late:()=>[0,.13,.26].forEach(w=>tone(740,730,.1,.09,'square',w)),go:()=>tone(1040,1000,.24,.09,'triangle'),tick:()=>tone(880,860,.05,.05),buzzer:()=>{tone(196,190,.7,.07,'sawtooth');tone(247,240,.7,.05,'square')},
  step:n=>tone(392*1.122**(n*2),392*1.122**(n*2),.2,.1,'triangle'),right:()=>{tone(660,660,.13,.1,'triangle');tone(990,990,.26,.1,'triangle',.1)},wrong:()=>{tone(230,150,.28,.12,'triangle')},won:()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,.26,.09,'triangle',i*.1))};
const sfx=(k,...a)=>{try{SFX[k]?.(...a)}catch{}},buzz=n=>{if(!calm)try{navigator.vibrate?.(n)}catch{}};
const soundBtn=()=>{const b=btn('lgBtn lgpSound','',()=>{LOUD=!LOUD;try{localStorage.setItem('matchday.loungeSound',LOUD?'on':'off')}catch{}name();sfx('tick')}),name=()=>{b.textContent=LOUD?'Sound on':'Sound off';b.setAttribute('aria-pressed',LOUD)};name();return b};

// ---- the window ---------------------------------------------------------------
function openWin(kind,title,more={}){
  shut(true);const box=el('section','lgpWin '+kind);box.setAttribute('role','dialog');box.setAttribute('aria-label',title);
  const head=el('header','lgpHead'),h=el('h3','',title),x=btn('lgBtn','Leave',()=>shut());head.append(h,soundBtn(),x);const body=el('div','lgpBody');box.append(head,body);
  // Keys typed in here are not steps in the room behind it.
  box.addEventListener('keydown',e=>{H.touch?.();if(e.key==='Escape'){e.stopPropagation();shut()}else if(e.key!=='Tab')e.stopPropagation()});
  H.mount.append(box);WIN={kind,box,body,title:t=>{h.textContent=t;box.setAttribute('aria-label',t)},leave:x,...more};prompts();return WIN}
function shut(quiet){if(!WIN)return false;const w=WIN;WIN=null;w.stop?.();w.box.remove();if(!quiet){H.mount.querySelector('canvas')?.focus({preventScroll:true});redraw()}return true}
const face=(pid,cls='lgpFace')=>{const f=H.face(pid)||el('span','lgpBlank');f.classList.add(cls);return f};

// ---- trivia -------------------------------------------------------------------
async function trivia(sport){
  const w=openWin('quiz','Trivia');w.body.append(el('p','lgpWait','Loading\u2026'));
  const d=await send({do:'quiz',sport:sport||''});if(WIN!==w)return;
  if(!d?.ok){w.body.replaceChildren(el('p','lgpWait',d?.error||'Trivia could not load. Try again.'),btn('lgBtn main','Try again',()=>trivia(sport)));return}
  asked.add(d.id);H.refresh();quietAt=now();
  Object.assign(w,{id:d.id,open:d.open,qs:d.qs,marks:d.marks,score:d.score,answerMs:d.answerMs,revealMs:d.revealMs,at:-2,pick:{},right:{},sending:false,sport});
  w.players=el('ul','lgpPlayers');w.stageBox=el('div','lgpStage');w.body.replaceChildren(w.stageBox,w.players);w.news=()=>{const o=ITEMS.find(x=>x.id===w.id)?.open;if(o)w.open=w.open.map((t,i)=>Math.min(t,o[i]??t));drawPlayers(w)};
  w.keys=e=>{const n='1234'.indexOf(e.key)>=0?'1234'.indexOf(e.key):'abcd'.indexOf(e.key.toLowerCase());if(n>=0&&!e.repeat&&w.tiles?.[n]&&!w.tiles[n].disabled)w.tiles[n].click()};w.box.addEventListener('keydown',w.keys);
  const tick=()=>{if(WIN!==w)return;quizTick(w);w.timer=setTimeout(tick,100)};w.stop=()=>clearTimeout(w.timer);drawPlayers(w);tick()}
// Which question is up: -1 before the first, 5 once the last answer has been read.
function quizAt(w){const t=now();if(t<w.open[0])return -1;let i=0;while(i<w.open.length-1&&t>=w.open[i+1])i++;return i===w.open.length-1&&t>w.open[i]+w.answerMs+w.revealMs||i===w.open.length-1&&w.right[i]!=null&&t>w.doneAt+w.revealMs?w.open.length:i}
function quizTick(w){
  const i=quizAt(w),t=now();if(i!==w.at){w.at=i;i<0?drawLobby(w):i<w.qs.length?drawQuestion(w,i):drawStandings(w)}
  if(i<0){const n=Math.max(1,Math.ceil((w.open[0]-t)/1000));if(w.count.textContent!==String(n)){w.count.textContent=n;if(n<=3)sfx('beat');if(!calm){w.count.classList.remove('beat');void w.count.offsetWidth;w.count.classList.add('beat')}}return}
  if(i>=w.qs.length)return;
  const left=clamp((w.open[i]+w.answerMs-t)/w.answerMs,0,1),done=w.right[i]!=null;
  if(!done){w.bar.style.transform=`scaleX(${left})`;const s=String(Math.ceil(left*w.answerMs/1000));if(w.clock.textContent!==s)w.clock.textContent=s;if(left<.34&&w.ticked!==s){w.ticked=s;sfx('tick')}w.box.classList.toggle('hurry',left<.34);
    if(left<=0&&w.pick[i]==null&&!w.sending)answer(w,i,-1)}
  else{// Yours is in: the clock now runs to the next question, so there is never a dead one.
    const next=i<w.qs.length-1?w.open[i+1]:w.doneAt+w.revealMs,all=Math.max(1,next-w.doneAt),to=Math.max(0,next-t);const slow=roundPlayers(w).filter(p=>!p.me&&p.marks[i]==='.'&&(!i||p.marks[i-1]!=='.')),line=i===w.qs.length-1?'':t<w.open[i]+w.answerMs&&slow.length&&to>7500?`Waiting for ${slow.length===1?slow[0].name:slow.length+' fans'}`:'Next question';if(w.nextSay.textContent!==line)w.nextSay.textContent=line;
    const held=line.startsWith('W'),s=held?'':String(Math.ceil(to/1000));w.bar.style.transform=`scaleX(${held?0:clamp(to/Math.min(all,7000),0,1)})`;if(w.clock.textContent!==s)w.clock.textContent=s}}
function drawLobby(w){
  const n=el('div','lgpLobby');w.count=el('b','lgpCount','');w.count.setAttribute('aria-hidden','true');n.append(el('p','lgpKicker',`${w.qs.length} questions`),w.count);w.stageBox.replaceChildren(n);w.leave.focus({preventScroll:true})}
// A team's own colours on its answer, where the answer is a team.
const chip=name=>{const c=typeof teamColors==='function'?teamColors(name):null;return c&&c.bg?c:null};
function drawQuestion(w,i){
  const q=w.qs[i],box=el('div','lgpQ'),top=el('div','lgpClock');w.clock=el('b','','15');w.bar=el('i');const track=el('span','lgpTrack');track.append(w.bar);top.setAttribute('aria-hidden','true');top.append(w.clock,track);
  const h=el('h4','',q.q);h.tabIndex=-1;const grid=el('div','lgpAnswers');w.box.classList.remove('hurry');
  w.tiles=q.a.map((a,n)=>{const b=btn('lgpAnswer','',()=>answer(w,i,n)),c=chip(a);if(c){b.style.setProperty('--c',c.bg);b.style.setProperty('--on',c.fg||'#fff')}else b.classList.add('plain');b.append(el('span','lgpKey',c?(c.abbr||'ABCD'[n]):'ABCD'[n]),el('span','lgpText',a));b.style.setProperty('--i',n);grid.append(b);return b});
  w.nextSay=el('span','lgpNext');w.say=el('p','lgpSay');w.say.setAttribute('role','status');box.append(el('p','lgpKicker',`${q.sport==='ncaaf'?'Football':'Basketball'}, question ${i+1} of ${w.qs.length}`),h,top,grid,w.say,w.nextSay);w.stageBox.replaceChildren(box);
  if(w.marks[i]!=='.'&&w.right[i]==null){w.tiles.forEach(b=>b.disabled=true);w.say.textContent='The next question is coming up.';w.pick[i]=-2}else h.focus({preventScroll:true})}
async function answer(w,i,n){
  if(w.pick[i]!=null||w.sending)return;w.pick[i]=n;w.sending=true;w.tiles.forEach((b,k)=>{b.disabled=true;b.classList.toggle('mine',k===n)});quietAt=now();
  let d=await send({do:'answer',id:w.id,q:i,pick:n});if(!d&&WIN===w)d=await send({do:'answer',id:w.id,q:i,pick:n});w.sending=false;if(WIN!==w)return;
  if(!d?.ok){w.right[i]=-1;w.doneAt=now();w.say.textContent=d?.error||'That did not send.';return}
  w.right[i]=d.right;w.marks=d.marks;w.score=d.score;w.open=d.open;w.doneAt=now();
  if(w.at===i){w.box.classList.remove('hurry');w.box.querySelector('.lgpClock')?.classList.add('after');sfx(d.got?'right':'wrong');if(d.got)buzz(18);w.tiles.forEach((b,k)=>{b.classList.add(k===d.right?'right':k===n?'wrong':'dim');if(k===d.right)b.append(el('span','lgpTick','\u2713'))});w.say.textContent=d.got?'Correct.':n<0?`Time. It was ${w.qs[i].a[d.right]}.`:`It was ${w.qs[i].a[d.right]}.`;w.say.className='lgpSay '+(d.got?'yes':'no')}
  drawPlayers(w)}
const roundPlayers=w=>{const x=ITEMS.find(o=>o.id===w.id),list=(x?.players||[]).filter(p=>!mine(p));return [{pid:me(),name:H.name(),marks:w.marks,score:w.score,me:1},...list].sort((a,b)=>b.score-a.score||(b.me||0)-(a.me||0))};
function pips(marks,had){const s=el('span','lgpPips');s.setAttribute('aria-hidden','true');[...marks].forEach((m,i)=>{const p=el('i',m==='o'?'yes':m==='x'?'no':m==='-'?'out':'');if(had&&had[i]!==m)p.classList.add('pop');s.append(p)});return s}
function drawPlayers(w){
  const list=roundPlayers(w),key=JSON.stringify([list,list.map(p=>!!H.face(p.pid))]);if(w.drawn===key)return;w.drawn=key;const was=w.had||{};w.had=Object.fromEntries(list.map(p=>[p.pid,p.marks]));
  w.players.replaceChildren(...list.slice(0,8).map(p=>{const r=el('li',p.me?'me':'');r.append(face(p.pid),el('b','',p.me?'You':p.name),pips(p.marks,was[p.pid]),el('strong','',String(p.score)));return r}));}
// The finish: everyone on their own block, which climbs with each right answer.
const CLIMB=[.5,.42],isUp=(t,i)=>t>CLIMB[0]+i*CLIMB[1];
function drawStandings(w){
  if(w.ended)return;w.ended=true;
  const box=el('div','lgpEnd lgpFinish'),cv=el('canvas','lgpTV'),lead=el('p','lgpWon'),left=el('div','lgpShow'),table=el('div','lgpLine'),list=el('ol','lgpRecap'),row=el('div','lgpRow'),played=w.marks.replace(/-/g,'').length;
  cv.setAttribute('role','img');cv.setAttribute('aria-label',`You got ${w.score} of ${played}`);lead.setAttribute('role','status');left.append(cv,lead);
  w.qs.forEach((q,i)=>{const got=w.marks[i]==='o',late=w.marks[i]==='-',right=q.a[w.right[i]],li=el('li',late?'late':got?'yes':'no'),t=el('div');li.style.setProperty('--i',i);t.append(el('span','',q.q),el('b','',late?'Before you joined':right||'No answer'));if(!got&&!late&&q.a[w.pick[i]]&&right)t.lastChild.append(el('s','',q.a[w.pick[i]]));li.append(el('i','',got?'\u2713':late?'\u2013':'\u2715'),t);list.append(li)});
  row.append(btn('lgBtn main','Play another round',()=>trivia(w.sport)),btn('lgBtn','Back to the room',()=>shut()));box.append(left,table,list,row);w.stageBox.replaceChildren(box);w.players.hidden=roundPlayers(w).length<=3;w.box.classList.remove('hurry');w.box.classList.add('finish');row.firstChild.focus({preventScroll:true});H.refresh();
  const closes=w.open[w.open.length-1]+w.answerMs+3000,S={at:calm?99:0,cheer:0,heard:-1};let raf=0,was=0;
  const frame=T=>{if(WIN!==w)return;raf=requestAnimationFrame(frame);const dt=was?Math.min(.05,(T-was)/1000):0;was=T;S.at+=dt;
    const all=roundPlayers(w),mineP=all.find(p=>p.me),show=[mineP,...all.filter(p=>!p.me).slice(0,2)],line=show.length===3?[show[1],show[0],show[2]]:show,t=S.at,wait=all.filter(p=>!p.me&&p.marks.endsWith('.')),over=isUp(t,w.qs.length)&&(!wait.length||now()>closes),best=Math.max(...all.map(p=>p.score)),alone=all.length===1,wins=p=>alone?w.score===played&&played>0:best>0&&p.score===best,won=wins(mineP);
    if(!calm)for(let i=0;i<w.qs.length;i++)if(isUp(t,i)&&S.heard<i){S.heard=i;const m=w.marks[i];if(m==='o')sfx('step',[...w.marks.slice(0,i+1)].filter(x=>x==='o').length);else if(m==='x')sfx('short')}
    if(over&&!S.done){S.done=true;S.cheer=t;w.players.hidden=all.length<=3;const tops=all.filter(wins);lead.className='lgpWon in';lead.textContent=alone?(won?'Perfect round':w.score*2>=played?'Good round':'Tough one'):!best?'Nobody got one that time':won?(tops.length>1?'You tied for the win':'You won the round'):`${tops.map(p=>p.name).join(' and ')} won the round`;
      if(won){sfx('won');buzz(60)}}
    if(!S.done&&isUp(t,w.qs.length)&&wait.length){const say=`Waiting for ${wait.length===1?wait[0].name:wait.length+' fans'}`;if(lead.textContent!==say){lead.textContent=say;lead.className='lgpWon wait'}}
    lineScore(table,show,w,S,wins);final(cv,line,w,S,wins)};
  raf=requestAnimationFrame(frame);const stop=w.stop;w.stop=()=>{stop?.();cancelAnimationFrame(raf)}}
// Question by question, the way a scoreboard keeps innings.
function lineScore(box,show,w,S,wins){
  const up=w.qs.filter((q,i)=>isUp(S.at,i)).length,key=[up,S.done,...show.map(p=>p.pid+p.marks)].join();if(box.dataset.key===key)return;box.dataset.key=key;
  const t=el('table'),head=el('tr');head.append(el('td'),...w.qs.map((q,i)=>el('th','',i+1)),el('th','','Total'));t.append(head);
  show.forEach(p=>{const r=el('tr',S.done&&!wins(p)&&show.length>1?'lost':''),n=el('th','',p.me?'You':p.name),got=[...p.marks].map((m,i)=>i<up?m:'.');n.scope='row';r.append(n,...got.map((m,i)=>el('td',(m==='o'?'yes':'no')+(i===up-1?' new':''),m==='o'?'1':m==='x'?'0':m==='-'?'\u2013':'')),el('td','sum',String(got.filter(m=>m==='o').length)));t.append(r)});
  box.replaceChildren(t)}
// The final: the fans up close in their colours, the score between them, and
// one light on whoever won.
function final(cv,line,w,S,wins){
  const Wd=cv.clientWidth||320,Ht=cv.clientHeight||150,k=Math.min(3,devicePixelRatio||1);if(cv.width!==Math.round(Wd*k)||cv.height!==Math.round(Ht*k)){cv.width=Math.round(Wd*k);cv.height=Math.round(Ht*k)}
  const g=cv.getContext('2d'),t=S.at,N=line.length,pw=Wd/N,small=Wd<520,since=S.done?t-S.cheer:0,flare=S.done?Math.min(1,since*2.2):0,seen=S.seen||(S.seen=new Map());g.setTransform(k,0,0,k,0,0);g.fillStyle='#05080d';g.fillRect(0,0,Wd,Ht);
  const u=Math.floor(Math.min(N>2?Ht/46:Ht/42,pw*(N>2?1:N>1?.56:.4)/34)*2)/2,top=small?12:24;
  line.forEach((p,i)=>{
    const x=i*pw,flip=N===2&&i===1,win=S.done&&wins(p),lost=S.done&&!win&&N>1,[c1,c2]=colsOf(p.pid),fx=N>2?x+pw/2:N<2?pw*(small?.24:.27):flip?Wd-u*18-(small?0:14):x+u*18+(small?0:14);
    const V=w.climb?.(p,t),n=V?V.n:[...p.marks].filter((m,j)=>m==='o'&&isUp(t,j)).length,was=seen.get(p.pid)||{n:0,t:-9};if(n!==was.n){was.n=n;was.t=t}seen.set(p.pid,was);const bump=calm||S.done?0:Math.max(0,1-(t-was.t)/.22);
    g.save();g.beginPath();g.rect(x,0,pw,Ht);g.clip();
    let q=N>2?g.createLinearGradient(0,0,0,Ht):g.createLinearGradient(flip?Wd:x,0,flip?Wd-pw:x+pw*(N>1?1:.7),0);q.addColorStop(0,c1);q.addColorStop(1,'#05080d');g.fillStyle=q;g.fillRect(x,0,pw,Ht);
    q=g.createRadialGradient(fx,Ht*.4,4,fx,Ht*.4,Math.max(90,Ht*.8));q.addColorStop(0,`rgba(214,228,246,${win?.16+.3*flare:.16})`);q.addColorStop(1,'rgba(214,228,246,0)');g.fillStyle=q;g.fillRect(x,0,pw,Ht);
    g.imageSmoothingEnabled=false;H.fan?.(g,p.pid,fx,top+73*u,u,win&&since<2.2?`Cheer:${calm?1:(t*8|0)%4}`:'');g.imageSmoothingEnabled=true;
    if(lost){g.fillStyle=`rgba(5,8,13,${.5*flare})`;g.fillRect(x,0,pw,Ht)}
    // the light passes over the winner once
    if(win&&!calm&&since<.9){const sx=x-60+(pw+120)*since/.9;q=g.createLinearGradient(sx-46,0,sx+46,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.26)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.beginPath();g.moveTo(sx-20,0);g.lineTo(sx+60,0);g.lineTo(sx+20,Ht);g.lineTo(sx-60,Ht);g.fill()}
    if(N>2){q=g.createLinearGradient(0,Ht*.42,0,Ht);q.addColorStop(0,'rgba(5,8,13,0)');q.addColorStop(.75,'rgba(5,8,13,.94)');g.fillStyle=q;g.fillRect(x,Ht*.42,pw,Ht)}
    g.fillStyle=c2;g.fillRect(x,Ht-3,pw,3);if(N>2&&i){g.fillStyle='#05080d';g.fillRect(x-1,0,2,Ht)}
    // the name
    const ns=small?15:18,cut_=(s,most)=>{g.font=`700 ${ns}px "Barlow Condensed","Arial Narrow",sans-serif`;while(s.length>3&&g.measureText(s).width>most)s=s.slice(0,-2)+'\u2026';return s},name=cut_(p.me?'You':p.name,N>2?pw-10:pw*.62),nw=g.measureText(name).width+(small?16:24),col=lost?'#aeb8c6':'#fff';
    if(N>2)text(g,name,x+pw/2,Ht-(small?11:14),ns,col,'center');
    else{const h=small?24:30,nx=flip?Wd-nw:x;g.fillStyle='rgba(5,8,13,.86)';g.fillRect(nx,Ht-3-h,nw,h);text(g,name,nx+nw/2,Ht-3-h/2+ns*.34,ns,col,'center')}
    // the score
    const z=N>2?(small?46:68):N>1?Math.min(116,(pw-u*36-(small?0:14))/1.3):Math.min(130,Ht*.6),sc=1+bump*.12,sy=N>2?Ht-(small?30:40):Ht*(small?.56:.6)+z*.2,tone_=lost?'#8a96a7':'#fff';
    const cx=N>2?x+pw/2:N>1?(flip?x+(small?10:24):x+pw-(small?10:24)):pw*.6,al=N===1||N>2?'center':flip?'left':'right';
    g.translate(cx,sy);g.scale(sc,sc);text(g,String(n),0,0,z,tone_,al);if(N===1){g.font=`700 ${z}px "Barlow Condensed","Arial Narrow",sans-serif`;const ww=g.measureText(String(n)).width/2;text(g,V?'points':`of ${w.marks.replace(/-/g,'').length}`,ww+10,0,small?22:32,'#aeb8c6')}
    g.restore()});
  if(N===2){const y=Ht*(small?.56:.6);g.fillStyle='#59627a';g.fillRect(Wd/2-(small?4:8),y-(small?6:12),small?8:16,small?3:4)}
  if(flare&&N<3){g.save();g.globalAlpha=flare;g.letterSpacing='3px';text(g,'FINAL',(N>1?Wd/2:Wd*.6)+1.5,small?20:36,small?13:16,'#aeb8c6','center');g.restore()}}

// ---- Pop-a-shot ----------------------------------------------------------------
// Drawn on a 240 by 150 court at whatever size the window is.
const AW=240,AH=150;
const rect=(c,x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
const text=(c,t,x,y,n,k,a='left')=>{c.font=`700 ${n}px "Barlow Condensed","Arial Narrow",sans-serif`;c.textAlign=a;c.fillStyle=k;c.fillText(t,x,y)};
const shape=(c,p,k)=>{c.fillStyle=k;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
function basket(c,x,y,r,turn,gold,hot){
  if(hot||gold){const q=c.createRadialGradient(x,y,r*.6,x,y,r*2);q.addColorStop(0,gold?'#ffd04688':'#ff7a2e88');q.addColorStop(1,'#ff7a2e00');c.fillStyle=q;c.beginPath();c.arc(x,y,r*2,0,7);c.fill()}
  c.save();c.translate(x,y);c.rotate(turn);const q=c.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r*1.1);q.addColorStop(0,gold?'#ffe58a':'#f59a4c');q.addColorStop(.6,gold?'#e8b32c':'#d96f24');q.addColorStop(1,gold?'#a87712':'#8f3f12');c.fillStyle=q;c.beginPath();c.arc(0,0,r,0,7);c.fill();
  c.strokeStyle=gold?'#6b4a08':'#4a1f0a';c.lineWidth=r*.09;c.beginPath();c.moveTo(-r,0);c.lineTo(r,0);c.moveTo(0,-r);c.lineTo(0,r);c.stroke();c.beginPath();c.arc(-r*1.15,0,r*.85,-.8,.8);c.stroke();c.beginPath();c.arc(r*1.15,0,r*.85,Math.PI-.8,Math.PI+.8);c.stroke();c.restore()}
const CALL={swish:'Swish',good:'Good',bank:'Off the glass',short:'Short',strong:'Too strong',rattle:'Rattled in',rim:'Off the rim',wide:'Wide',block:'Blocked'};
// What a run looks like beyond its rules: loose balls, sparks, the net, the call.
// A ball that catches the rim sits up on it before it drops.
const RATTLE=.44;
const view=()=>({loose:[],bits:[],pops:[],hx:120,call:'',callAt:-9,shake:-9,net:-9,swat:-9,flash:-9,good:false,t:0,lv:1,lvAt:-9,lateAt:-9,late:false});
function follow(v,s,dt,quiet){
  v.t+=dt;const slid=s.hx-v.hx;v.hx=s.hx;v.loose.forEach(b=>{if(b.in)b.x+=slid});
  const L=shotLevel(s),late=shotLate(s)&&s.t<s.end;if(L>v.lv){v.lvAt=v.t;if(!quiet)sfx('up',Math.min(4,L-1))}v.lv=L;if(late&&!v.late){v.lateAt=v.t;if(!quiet){sfx('late');buzz(40)}}v.late=late;
  s.news.splice(0).forEach(e=>{const b=e.ball,hit=e.n!=null,late=e.what==='rattle'&&!calm?RATTLE:0;v.call=CALL[e.what];v.callAt=v.t+late;v.good=hit;if(!quiet){sfx(e.what);buzz(hit?22:0)}
    if(hit){const at=v.t+late;v.net=v.flash=at;v.pops.push({n:`+${e.n-(e.late?1:0)}`,late:e.late,t:at,gold:b.gold,times:e.times});if(!quiet&&e.times>(v.times||1))sfx('up',e.times);v.times=e.times;
      v.loose.push(late?{x:b.x,y:52,vx:(s.hx-b.x)*2.1,vy:-58,r:4.8,gold:b.gold,in:1}:{x:s.hx+(b.x-s.hx)*.3,y:58,vx:0,vy:62,r:4.8,gold:b.gold,in:1});for(let i=0;i<14&&!calm;i++)v.bits.push({x:s.hx,y:60,vx:(Math.random()-.5)*110,vy:-Math.random()*80,t:at,c:b.gold?'#ffd046':e.what==='swish'?'#defa10':'#f4f6ee'});if(e.longer){v.call='3 more seconds';v.longAt=v.t}}
    else if(e.what==='block'){v.times=1;v.swat=v.t;v.loose.push({x:b.x,y:88,vx:(e.d<0?-1:1)*130,vy:-24,r:7,gold:b.gold})}
    else{v.times=1;const near=Math.abs(e.d)<18;if(near)v.shake=v.t;v.loose.push({x:b.x,y:54,vx:near?(e.d<0?-1:1)*(26+Math.abs(e.d)*2):0,vy:near?-58:20,r:4.8,gold:b.gold})}});
  v.loose=v.loose.filter(b=>{b.vy+=260*dt;b.y+=b.vy*dt;b.x+=b.vx*dt;return b.y<165});v.pops=v.pops.filter(p=>v.t-p.t<.8);v.bits=v.bits.filter(b=>{if(v.t<b.t)return true;b.x+=b.vx*dt;b.vy+=190*dt;b.y+=b.vy*dt;return v.t-b.t<.7})}
function court(c,s,v,x,[c1,c2],aim){
  const t=s.t/60,fire=s.run>=6,L=shotLevel(s);let q=c.createLinearGradient(0,0,0,110);q.addColorStop(0,'#0b101a');q.addColorStop(1,'#1b2436');rect(c,0,0,AW,AH,'#0b101a');c.fillStyle=q;c.fillRect(0,18,AW,92);
  // the cage, its lights, and the ramp the balls roll back down
  c.strokeStyle='#ffffff10';c.lineWidth=.6;for(let i=-6;i<30;i++){c.beginPath();c.moveTo(i*10,20);c.lineTo(i*10+44,98);c.moveTo(i*10+44,20);c.lineTo(i*10,98);c.stroke()}
  for(let i=0;i<20;i++){const on=calm||(i+(t*(fire?14:5)|0))%(v.late?2:5);c.fillStyle=on?(v.late?'#ffd046':fire?'#ff8a3a':'#ffdf9a'):'#5a4526';c.beginPath();c.arc(6+i*12,22,1.5,0,7);c.fill()}
  q=c.createLinearGradient(0,96,0,AH);q.addColorStop(0,'#16294a');q.addColorStop(1,'#2c5590');shape(c,[[0,AH],[AW,AH],[AW-34,96],[34,96]],'#24467a');c.save();c.beginPath();c.moveTo(0,AH);c.lineTo(AW,AH);c.lineTo(AW-34,96);c.lineTo(34,96);c.clip();c.fillStyle=q;c.fillRect(0,96,AW,54);c.strokeStyle='#ffffff14';c.lineWidth=.8;for(let i=1;i<8;i++){c.beginPath();c.moveTo(34+i*21.5,96);c.lineTo(i*30,AH);c.stroke()}c.restore();
  shape(c,[[0,AH],[34,96],[30,90],[0,136]],'#aeb6c2');shape(c,[[AW,AH],[AW-34,96],[AW-30,90],[AW,136]],'#8d96a4');
  const j=v.t-v.shake<.3?Math.sin(v.t*70)*1.6:0,h=s.hx+(s.lag||0)+j,lit=v.t>=v.flash&&v.t-v.flash<.22;
  // The hoop is drawn smaller as it rolls away, larger as it comes back.
  const near=1-.17*s.far,sized=f=>{c.save();c.translate(h,60);c.scale(near,near);c.translate(-h,-60);f();c.restore()};
  sized(()=>{c.fillStyle='#00000055';c.beginPath();c.ellipse(h,99,20,3,0,0,7);c.fill();rect(c,h-1.8,60,3.6,38,'#4a5364');rect(c,h-1.8,60,1.2,38,'#79859a');
  rect(c,h-24,27.5,48,33,lit?'#defa10':c1);rect(c,h-22.5,29,45,30,'#eef2f6');q=c.createLinearGradient(h-22,29,h+22,59);q.addColorStop(0,'#ffffff');q.addColorStop(.5,'#dfe6ee');q.addColorStop(1,'#f4f7fa');c.fillStyle=q;c.fillRect(h-22.5,29,45,30);c.strokeStyle=c1;c.lineWidth=1.6;c.strokeRect(h-8.5,41,17,13);
  c.strokeStyle='#b8461a';c.lineWidth=2.4;c.beginPath();c.ellipse(h,60,11,3.6,0,Math.PI,7);c.stroke()});
  const drop=v.t>=v.net&&v.t-v.net<.32?Math.sin((v.t-v.net)/.32*Math.PI):0,one=b=>basket(c,b.x,b.y,b.r,b.turn||0,b.gold,fire);
  s.balls.forEach(b=>{const k=Math.min(1,b.k+(s.part||0)/SHOT.fly);b.y=126-74*k-Math.sin(k*Math.PI)*34;b.r=8-3.2*k;b.turn=-k*7});v.loose.forEach(b=>{b.turn=b.x*.12});
  v.loose.filter(b=>b.in&&b.y<78).forEach(one);s.balls.filter(b=>b.k>.86).forEach(one);
  sized(()=>{c.strokeStyle='#ffffffd0';c.lineWidth=.8;for(let i=0;i<7;i++){const a=-10+i*20/6,m=1+drop*.22;c.beginPath();c.moveTo(h+a,61);c.quadraticCurveTo(h+a*.8*m,68+drop*4,h+a*.5+(i%2?2:-2),77+drop*6);c.stroke()}for(let r=1;r<3;r++){c.beginPath();c.ellipse(h,60+r*5.6+drop*r*2,10.4-r*2+drop*2,2.6,0,0,Math.PI);c.stroke()}
  c.strokeStyle='#ff7a2e';c.lineWidth=2.6;c.beginPath();c.ellipse(h,60,11,3.6,0,0,Math.PI);c.stroke()});
  if(L>2){const a=shotHand(s),y=88-(v.t-v.swat<.25?9:0);rect(c,a-4.5,y+7,9,32,'#5e3018');shape(c,[[a-8,y-3],[a+8,y-3],[a+6.5,y+9],[a-6.5,y+9]],'#a86f45');for(let i=0;i<4;i++){c.fillStyle=i%3?'#b57c50':'#a86f45';c.beginPath();c.roundRect(a-8+i*4.2,y-13+(i%3?0:2.5),3.4,13,1.6);c.fill()}rect(c,a-5.5,y+18,11,4,c1);rect(c,a-5.5,y+20,11,1,c2)}
  v.loose.filter(b=>!b.in||b.y>=78).forEach(one);s.balls.filter(b=>b.k<=.86).forEach(one);
  v.bits.forEach(b=>{if(v.t>=b.t)rect(c,b.x,b.y,1.8,1.8,b.c)});
  v.pops.forEach(p=>{const e=(v.t-p.t)/.8;if(e<0)return;c.globalAlpha=e>.6?(1-e)*2.5:1;text(c,p.n,h+(h>170?-40:40),54-(calm?8:easeOut(e)*16),13+Math.min(4,p.times)*2.5,p.gold?'#ffd046':p.times>2?'#ff9a3c':'#defa10','center');if(p.late)text(c,'+1',h+(h>170?-62:62),54-(calm?8:easeOut(e)*16),14,'#ffd046','center');c.globalAlpha=1});
  // A new level, and the last ten seconds, are called across the ramp,
  // behind the ball and the power bar so they never hide either.
  const said=v.t-v.lateAt<1.7?[v.lateAt,'Last ten seconds','+1 every basket','#ffd046']:v.t-v.lvAt<1.3?[v.lvAt,`Level ${L}`,'','#defa10']:null;
  if(said){const e=v.t-said[0],k=calm?1:easeOut(Math.min(1,e/.22));c.globalAlpha=k;rect(c,120-104*k,106,208*k,said[2]?29:19,'#070a0fd0');rect(c,120-104*k,106,208*k,1.4,said[3]);text(c,said[1],120,120,15,said[3],'center');if(said[2])text(c,said[2],120,132,11,'#fff','center');c.globalAlpha=1}
  if(aim&&s.t<s.end){const next=(s.thrown+1)%5===0,y=s.hold!=null?131:128;c.fillStyle='#00000044';c.beginPath();c.ellipse(x,139,8,2.4,0,0,7);c.fill();basket(c,x,y,8,0,next,fire);c.fillStyle='#ffffff55';for(let i=1;i<8;i++){c.globalAlpha=1-i*.09;c.beginPath();c.arc(x,y-9-i*7.4,1.2,0,7);c.fill()}c.globalAlpha=1;
    // the power bar: let go in the green
    const m=x>194?x-32:x+16,p=s.hold!=null?shotPower(s):0,w=shotBand(s),g=shotMid(s),Y=k=>140-52*k;c.fillStyle='#070a0fd8';c.beginPath();c.roundRect(m-1,86,11,56,3);c.fill();rect(c,m+1,Y(Math.min(1,g+w)),7,Y(g-w)-Y(Math.min(1,g+w)),'#1f6b41');rect(c,m+1,Y(g+w*.5),7,Y(g-w*.5)-Y(g+w*.5),'#4fd98a');if(s.hold!=null){rect(c,m-2,Y(p)-1,13,2.4,'#fff')}}
  rect(c,0,0,AW,18,'#070a0f');if(v.late)text(c,'+1',206,14,13*(calm?1:1+.12*Math.sin(v.t*9)),'#ffd046','right');if(v.t>=v.callAt&&v.t-v.callAt<.9){const k=Math.min(1,(v.t-v.callAt)/.12);text(c,v.call,h+(h>170?-1:1)*(16+v.call.length*2.6),74,13*(calm?1:.7+.3*k),v.good?'#fff':'#ffb0a0','center')}
  const left=Math.max(0,(s.end-s.t)/60);text(c,left<10?left.toFixed(1):String(Math.ceil(left)),233,14,14,left<10?'#ff7a6b':v.t-(v.longAt??-9)<1?'#defa10':'#e7edf4','right');text(c,plural(s.score,'point'),120,14,14,'#fff','center');const n=shotTimes(s);text(c,n>1?`x${n}`:`Level ${L}`,7,14,n>1?14:12,n>1?(fire?'#ff9a3c':'#ffd046'):'#8a96a7')}
function screenOf(cv){const w=cv.clientWidth||320,k=Math.max(1,Math.min(6,w*(devicePixelRatio||1)/AW)),W=Math.round(AW*k),A=Math.round(AH*k);if(cv.width!==W||cv.height!==A){cv.width=W;cv.height=A}const c=cv.getContext('2d');c.setTransform(k,0,0,k,0,0);c.textBaseline='alphabetic';return c}
const colsOf=pid=>H.cols(pid)||['#24301a','#defa10'];

// The strip over a challenge: both fans, and where each of them is.
const RUN={ready:'Not played yet',playing:'Playing now',played:'Has played'};
function versus(x){
  const r=el('div','lgpVs');[x.by,x.to].forEach((p,i)=>{const d=el('div',mine(p)?'me':'');const[a,b]=colsOf(p.pid);d.style.setProperty('--c',a);d.style.setProperty('--on',b);const t=el('div');t.append(el('b','',mine(p)?'You':p.name),el('small','',p.score!=null?plural(p.score,'point'):RUN[p.run]));d.append(face(p.pid),t);r.append(d);if(!i)r.append(el('span','','vs'))});return r}
function shoot(opts={}){
  const w=openWin('shot','Pop-a-shot',{closed(){this.gone=true},settled(x){this.match=x;if(this.score!=null)drawScore(this)}});w.opts=opts;w.body.append(el('p','lgpWait','Loading\u2026'));
  send({do:'shoot',rules:SHOT.rules,...opts}).then(d=>{if(WIN!==w)return;if(d?.ok&&d.rules!==SHOT.rules)d={ok:false,error:'Pop-a-shot is being updated. Try again in a few minutes.'};if(!d?.ok){w.body.replaceChildren(el('p','lgpWait',d?.error||'That did not load. Try again.'),btn('lgBtn main','Back to the room',()=>shut()));return}
    if(d.id)asked.add(d.id);w.id=d.id;H.refresh();playRun(w,d)})}
const challenge=pid=>shoot({to:pid}),answerTo=x=>{asked.add(x.id);shoot({id:x.id})};
function playRun(w,d){
  const s=shotStart(d.seed),v=view(),cv=el('canvas','lgpCourt'),cols=colsOf(me()),pad={x:null,left:false,right:false};let x=120,lastX=120,lastAt=0,raf=0,began=0,was=0,ticks=0,was_=120,beat=-1,last=99,over=false;
  cv.tabIndex=0;cv.setAttribute('role','application');cv.setAttribute('aria-label','Pop-a-shot. Arrow keys move. Hold space to load, let go in the green.');
  w.body.replaceChildren();if(d.item?.to){w.vs=el('div');w.body.append(w.vs);w.news=()=>{const it=ITEMS.find(o=>o.id===w.id)||w.match;const key=JSON.stringify([it,it&&!!H.face(rival(it).pid)]);if(!it||w.vsKey===key)return;w.vsKey=key;w.vs.replaceChildren(versus(it))};w.news();if(!w.vsKey){w.vs.replaceChildren(versus(d.item))}w.title(`You vs ${rival(d.item).name}`)}
  const keys=el('div','lgpKeys'),down=()=>{pad.down=true;audio();shotPress(s)},up=()=>{pad.down=false;shotRelease(s,x);if(s.log.length)w.log=s.log;lastX=s.log.at(-1)?.[2]??120;lastAt=s.log.at(-1)?.[1]??0;H.act?.(me(),'Shoot')},let_=()=>{pad.down=false;if(s.hold!=null)up()};
  const hold=(b,on,off)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);on()});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,off));return b};
  const L=el('button','lgBtn','Left'),S=el('button','lgBtn main','Hold to shoot'),R=el('button','lgBtn','Right');[L,S,R].forEach(b=>b.type='button');hold(L,()=>{pad.left=true;pad.x=null},()=>{pad.left=false});hold(R,()=>{pad.right=true;pad.x=null},()=>{pad.right=false});hold(S,down,let_);keys.append(L,S,R);
  w.body.append(cv,keys);
  const spot=e=>{const r=cv.getBoundingClientRect();return clamp((e.clientX-r.left)/r.width*AW,SHOT.x0,SHOT.x1)};
  cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.focus({preventScroll:true});cv.setPointerCapture(e.pointerId);pad.x=spot(e);down()});cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)pad.x=spot(e)});cv.addEventListener('pointerup',e=>{if(pad.x!=null)pad.x=spot(e);let_()});cv.addEventListener('pointercancel',let_);
  const keyOf=k=>({ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'})[k];
  w.box.addEventListener('keydown',e=>{const k=keyOf(e.key);if(k){pad[k]=true;pad.x=null;e.preventDefault()}else if((e.key===' '||e.key==='ArrowUp')&&e.target.tagName!=='BUTTON'||(e.key===' '&&e.target===S)){e.preventDefault();if(!e.repeat)down()}});
  const keyUp=e=>{const k=keyOf(e.key);if(k)pad[k]=false;else if(e.key===' '||e.key==='ArrowUp')let_()};addEventListener('keyup',keyUp);
  const stop=()=>{cancelAnimationFrame(raf);removeEventListener('keyup',keyUp)};w.stop=stop;cv.focus({preventScroll:true});
  const step=()=>{
    const dir=(pad.right?1:0)-(pad.left?1:0),go=dir?x+dir*Math.min(4.2,1.8+(pad.held=(pad.held||0)+1)*.16):(pad.held=0,pad.x!=null)?x+clamp(pad.x-x,-SHOT.speed,SHOT.speed):x;x=clamp(go,SHOT.x0,SHOT.x1);
    // Never further from the last shot than the server will allow for.
    const far=(s.t+1-lastAt)*SHOT.speed;x=clamp(x,lastX-far,lastX+far);was_=s.hx;shotStep(s);v.dx=s.hx-was_;
    // Pressed a moment early: the next ball loads as soon as it is there.
    if(pad.down&&s.hold==null)shotPress(s);if(s.hold!=null&&s.t>=s.end)up()};
  const frame=t=>{raf=requestAnimationFrame(frame);if(!began){began=was=t}const dt=Math.min(.1,(t-was)/1000);was=t;
    // Three beats to get set, then the clock runs.
    const ready=(t-began)/600;if(ready<3){if(beat!==Math.floor(ready)){beat=Math.floor(ready);sfx('beat')}court(screenOf(cv),s,v,x,cols,true);const c=cv.getContext('2d');rect(c,0,18,AW,132,'#070a0f88');const k=calm?1:ready%1;text(c,String(3-Math.floor(ready)),120,96,54*(calm?1:1.35-.35*easeOut(k)),'#defa10','center');return}
    ticks+=dt*60;if(beat<3){beat=3;sfx('go')}while(ticks>=1&&!s.over){ticks--;step()}follow(v,s,dt);
    const sec=Math.ceil((s.end-s.t)/60);if(sec<=5&&sec>0&&sec<last)sfx('tick');last=sec;if(sec<=0&&!over){over=true;sfx('buzzer');buzz(120)}
    // Drawn between steps, so it glides on any screen.
    s.part=s.over?0:Math.min(1,ticks);s.lag=(v.dx||0)*(s.part-1);court(screenOf(cv),s,v,x,cols,true);
    if(s.over&&!v.loose.length){stop();finish(w,s,cv)}};raf=requestAnimationFrame(frame)}
async function finish(w,s,cv){
  w.score=s.score;w.seed=s.seed;w.log=s.log;const over=el('div','lgpOver');over.append(el('b','','Time'));cv.replaceWith(over);w.body.querySelector('.lgpKeys')?.remove();over.append(el('p','lgpWait','Counting\u2026'));
  const d=await send({do:'shot',id:w.id,log:s.log});if(d?.board)BOARD=d.board;H.refresh();quietAt=now();if(WIN!==w)return;w.done=d;if(d?.ok)w.score=d.score;w.match=d?.item?.to?d.item:w.match;drawScore(w)}
function countUp(e,n){if(calm||!n){e.textContent=n;return}const t0=performance.now(),f=t=>{const k=Math.min(1,(t-t0)/700);e.textContent=Math.round(n*easeOut(k));if(k<1&&e.isConnected)requestAnimationFrame(f)};e.textContent=0;requestAnimationFrame(f)}
// A finished run read back from its shots: the score as it grew, and what it was made of.
function readRun(seed,log){
  const s=shotStart(seed),at=[],o={swish:0,best:0};let i=0;
  while(!s.over){if(i<log.length&&s.t===log[i][0]&&s.hold==null)shotPress(s);if(s.hold!=null&&s.t>=log[i][1]){shotRelease(s,log[i][2]);i++;continue}shotStep(s);s.news.splice(0).forEach(e=>{if(e.what==='swish')o.swish++});o.best=Math.max(o.best,s.run);if(s.t%30===0)at.push(s.score)}
  return{...o,made:s.made,thrown:s.thrown,at:[...at,s.score]}}
// The end of a game: both scores climb the way they really grew.
const REPLAY=2.8;
function runChart(cv,line,t,long,tall,goal){
  const Wd=cv.clientWidth||320,Ht=cv.clientHeight||150,k=Math.min(3,devicePixelRatio||1);if(cv.width!==Math.round(Wd*k)||cv.height!==Math.round(Ht*k)){cv.width=Math.round(Wd*k);cv.height=Math.round(Ht*k)}
  const g=cv.getContext('2d'),R=Wd-46,B=Ht-6,at=clamp((t-CLIMB[0])/REPLAY,0,1)*(long-1),X=i=>i/Math.max(1,long-1)*R,Y=n=>B-n/Math.max(1,tall)*(B-20),ends=[];g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,Wd,Ht);
  g.fillStyle='#ffffff14';for(let i=0;i<4;i++)g.fillRect(0,Math.round(B-(B-20)*i/3),R,1);
  if(goal){g.strokeStyle='#8a96a7';g.lineWidth=1.5;g.setLineDash([5,5]);g.beginPath();g.moveTo(0,Y(goal));g.lineTo(R,Y(goal));g.stroke();g.setLineDash([]);text(g,"Room's best",0,Y(goal)-6,14,'#aeb8c6');ends.push([Y(goal),goal,'#aeb8c6'])}
  g.lineJoin='round';g.lineWidth=3;[...line].reverse().forEach(p=>{const q=p.read.at,n=j=>q[Math.min(j,q.length-1)],c=p.me?'#defa10':'#6fa8ff',m=Math.floor(at);g.strokeStyle=c;g.beginPath();g.moveTo(0,Y(n(0)));for(let j=1;j<=m;j++){g.lineTo(X(j),Y(n(j-1)));g.lineTo(X(j),Y(n(j)))}g.lineTo(X(at),Y(n(m)));g.stroke();ends.push([Y(n(m)),n(m),c,X(at)])});
  // two scores close together still read apart
  ends.sort((a,b)=>a[0]-b[0]);ends.forEach((e,i)=>{if(i&&e[0]-ends[i-1][0]<20)e[0]=ends[i-1][0]+20});const over=Math.max(0,(ends[ends.length-1]?.[0]||0)-B);ends.forEach(([y,n,c,x])=>text(g,String(n),(x??R)+7,y-over+7,20,c))}
function drawStand(w,people,d){
  if(w.ended)return;w.ended=true;w.news=null;w.box.classList.add('finish');
  const box=el('div','lgpEnd lgpFinish'),cv=el('canvas','lgpTV'),lead=el('p','lgpWon'),left=el('div','lgpShow'),side=el('div','lgpHow'),how=el('canvas','lgpRun'),stats=el('div','lgpStats'+(people.length>1?' two':'')),row=el('div','lgpRow three'),duel=people.length>1,[a,b]=people,most=Math.max(...people.map(p=>p.score)),long=Math.max(...people.map(p=>p.read.at.length)),top=mine(BOARD?.top?.[0]||{}),// Alone, the line to chase is the room's best this week.
    goal=duel?0:BOARD?.top?.[0]?.score||0,tall=Math.max(most,goal),won=duel?a.score>=most&&a.score>b.score:!!d.record;
  cv.setAttribute('role','img');cv.setAttribute('aria-label',people.map(p=>`${mine(p)?'You':p.name}: ${plural(p.score,'point')}`).join(', '));lead.setAttribute('role','status');left.append(cv,lead);
  if(duel){const h=el('div','lgpNames');h.append(el('b','me','You'),el('span'),el('b','them',b.name));stats.append(h)}
  [['Shots made',q=>`${q.made} of ${q.thrown}`],['Swishes',q=>q.swish],['Best run',q=>q.best]].forEach(([n,f])=>{const v=el('div',duel?'':'one');v.append(el('strong','',String(f(a.read))),el('span','',n));if(duel)v.append(el('strong','',String(f(b.read))));stats.append(v)});
  how.setAttribute('aria-hidden','true');side.append(how,stats);row.append(btn('lgBtn main','Play again',()=>duel?challenge(b.pid):shoot()));if(duel)row.append(btn('lgBtn','Watch both',()=>openMatch(w.match)));row.append(btn('lgBtn','Back to the room',()=>shut()));box.append(left,side,row);w.title('Pop\u2011a\u2011shot');w.body.replaceChildren(box);row.firstChild.focus({preventScroll:true});
  const line=people.map(p=>({...p,me:mine(p)}));w.climb=(p,t)=>{const q=p.read.at,i=Math.floor(clamp((t-CLIMB[0])/REPLAY,0,1)*(long-1)),n=q[Math.min(i,q.length-1)],was=q[Math.max(0,Math.min(i,q.length-1)-3)];return{n,k:n/Math.max(1,tall),fresh:!w.stood&&n>was?'o':''}};
  const S={at:calm?99:0,cheer:0};let raf=0,was=0,heard=0;
  const wins=p=>duel?p.score===most&&most>0&&a.score!==b.score:won;
  const frame=T=>{if(WIN!==w)return;raf=requestAnimationFrame(frame);const dt=was?Math.min(.05,(T-was)/1000):0;was=T;S.at+=dt;const t=S.at;
    if(!calm&&t<CLIMB[0]+REPLAY&&t-heard>.2){const v=w.climb(line[0],t);if(v.fresh){heard=t;sfx('step',1+Math.round(v.k*5))}}
    if(t>CLIMB[0]+REPLAY+.25&&!S.done){S.done=w.stood=true;S.cheer=t;lead.className='lgpWon in';lead.textContent=duel?(a.score===b.score?'A tie':won?'You win':`${b.name} wins`):d.record?'New room record':d.better?'Your best this week':`Your best this week is ${d.best}`;if(d.record&&duel&&top)lead.append(el('span','lgpRecord','New room record'));if(won){sfx('won');buzz(60)}}
    final(cv,line,w,S,wins);runChart(how,line,t,long,tall,goal>most?goal:0)};
  raf=requestAnimationFrame(frame);const stop=w.stop;w.stop=()=>{stop?.();cancelAnimationFrame(raf)}}
function drawScore(w){
  if(WIN!==w)return;const d=w.done;if(!d)return;const x=ITEMS.find(o=>o.id===w.id)||w.match,box=el('div','lgpEnd'),duel=!!(x&&x.to);w.news=null;
  if(!d.ok){box.append(el('p','lgpLead',d.error||'That score did not send.'),btn('lgBtn main','Play again',()=>shoot()));w.body.replaceChildren(box);return}
  const settled=duel&&x.state==='done';
  if(settled){w.match=x;return drawStand(w,[mySide(x),rival(x)].map(p=>({...p,read:readRun(x.seed,p.log)})),d)}
  if(!duel)return drawStand(w,[{pid:me(),name:H.name(),score:d.score,read:readRun(w.seed,w.log)}],d);
  const n=el('b','lgpBig');box.append(el('p','lgpKicker','Your score'),n);countUp(n,d.score);box.append(el('p','lgpLead',w.gone?`${rival(x).name} can't play right now. Your score still counts for the week.`:rival(x).run==='playing'?`${rival(x).name} is playing now.`:`Waiting for ${rival(x).name} to play.`));
  if(d.record&&mine(BOARD?.top?.[0]||{})){box.append(el('p','lgpRecord','New room record'));if(!w.cheered){w.cheered=true;sfx('won')}}
  const row=el('div','lgpRow');row.append(btn('lgBtn','Back to the room',()=>shut()));box.append(boardList(),row);w.body.replaceChildren(box);
  w.news=()=>{const o=ITEMS.find(o=>o.id===w.id);const k=JSON.stringify([o?.state,o&&rival(o).run,w.gone]);if(k!==w.waitKey){w.waitKey=k;drawScore(w)}};row.firstChild.focus({preventScroll:true})}

// Watching a finished game back: the same shots, played again.
function openMatch(x){
  const w=openWin('watch',x.to?`${mine(x.by)?'You':x.by.name} vs ${mine(x.to)?'you':x.to.name}`:`${mine(x.by)?'You':x.by.name} at the hoop`),row=el('div','lgpTwo'),runs=[x.by,x.to].filter(p=>p&&p.log).map(p=>{const d=el('div','lgpSee'),cv=el('canvas','lgpCourt'),h=el('p');cv.setAttribute('role','img');cv.setAttribute('aria-label',`${p.name}, ${plural(p.score,'point')}`);h.append(face(p.pid),el('b','',mine(p)?'You':p.name));d.append(h,cv);row.append(d);return{p,cv,s:shotStart(x.seed),v:view(),x:120,i:0}});
  const lead=el('p','lgpLead'),line=!x.to?plural(x.by.score,'point'):inIt(x)?resultLine(x):x.by.score===x.to.score?`${x.by.name} and ${x.to.name} tied at ${x.by.score}.`:(([a,b])=>`${a.name} beat ${b.name}, ${a.score} to ${b.score}.`)([x.by,x.to].sort((a,b)=>b.score-a.score));lead.setAttribute('role','status');
  const end=()=>{lead.textContent=line;skip.hidden=true},skip=btn('lgBtn','Skip to the end',()=>{runs.forEach(r=>{while(!r.s.over)turn(r);r.v=view()});paintAll(0);end()}),bar=el('div','lgpRow');bar.append(skip,btn('lgBtn','Back to the room',()=>shut()));w.body.append(row,lead,bar);
  const turn=r=>{const n=r.p.log[r.i],s=r.s;if(n){const far=n[1]-s.t;r.x=far>0?r.x+(n[2]-r.x)/far:n[2];if(s.t===n[0]&&s.hold==null)shotPress(s);if(s.t===n[1]&&s.hold!=null){shotRelease(s,n[2]);r.x=n[2];r.i++}}shotStep(s);if(n&&s.hold!=null&&s.t===n[1]&&s.t>=s.end){shotRelease(s,n[2]);r.i++}};
  const paintAll=dt=>runs.forEach(r=>{follow(r.v,r.s,dt,true);court(screenOf(r.cv),r.s,r.v,r.x,colsOf(r.p.pid),true)});
  let raf=0,was=0,ticks=0;const frame=t=>{raf=requestAnimationFrame(frame);const dt=was?Math.min(.1,(t-was)/1000):0;was=t;ticks+=dt*60*1.5;while(ticks>=1){ticks--;runs.forEach(r=>{if(!r.s.over)turn(r)})}paintAll(dt);if(runs.every(r=>r.s.over&&!r.v.loose.length)){cancelAnimationFrame(raf);end()}};
  w.stop=()=>cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);w.leave.focus({preventScroll:true})}

// ---- the side panel's block ------------------------------------------------------
const heading=t=>el('h3','lgLabel',t);
function boardList(){
  const box=el('div','lgpBoard');box.append(heading("This week's best"));const b=BOARD;
  if(!b?.top.length)box.append(el('p','lgText','No score in this room yet this week.'));
  else{const o=el('ol');b.top.forEach((r,i)=>{const li=el('li',r.pid===me()?'me':'');li.append(el('i','',String(i+1)),face(r.pid),el('b','',r.pid===me()?'You':r.name),el('strong','',String(r.score)));o.append(li)});box.append(o)}
  if(b?.last)box.append(el('p','lgpLast',`Last week: ${b.last.pid===me()?'you':b.last.name}, ${b.last.score}`));return box}
function card(){
  const box=el('section','lgBlock lgpCard'),row=el('div','lgpRow'),r=roundOn(),on=live('shot').filter(x=>x.state==='done'||x.by.run==='playing'||x.to?.run==='playing').slice(-3).reverse();box.append(heading('Play'));
  row.append(btn('lgBtn main',r&&!r.players.some(mine)?'Join trivia':'Trivia',()=>trivia()),btn('lgBtn main','Pop-a-shot',()=>shoot()));box.append(row);
  if(r){const d=el('div','lgpNow');d.append(el('p','','Trivia round on now'));r.players.slice(0,6).forEach(p=>{const l=el('div');l.append(face(p.pid),el('b','',mine(p)?'You':p.name),pips(p.marks),el('strong','',String(p.score)));d.append(l)});box.append(d)}
  on.forEach(x=>{const d=el('div','lgpGame'),done=x.state==='done',a=mine(x.by)?'You':x.by.name,b=x.to&&(mine(x.to)?'you':x.to.name);d.append(el('p','',done?(x.to?`${a} ${x.by.score}, ${mine(x.to)?'You':x.to.name} ${x.to.score}`:`${a} scored ${x.by.score}`):x.to?`${a} vs ${b}, playing now`:`${a} ${mine(x.by)?'are':'is'} at the hoop`));if(done)d.append(btn('lgBtn','Watch',()=>openMatch(x)));box.append(d)});
  box.append(boardList());return box}

// ---- over the fans, in the room ----------------------------------------------------
// spot(pid) gives the point just above a fan's head in the drawing's own units,
// or null when they are not in the picture. One unit of `s` is one screen pixel.
const PALM=['...#.#....','.#.#.#.#..','.#.#.#.#..','.#.#.#.#..','.#######..','.#######.#','.########.','.#######..','..#####...','..#####...'];
function palm(g,x,y,k,color,flip,turn=0){g.save();g.translate(x,y);g.rotate(turn);if(flip)g.scale(-1,1);const o=[[-1,0],[1,0],[0,-1],[0,1]];[['#0b0f16',o],[color,[[0,0]]]].forEach(([c,at])=>{g.fillStyle=c;at.forEach(([dx,dy])=>PALM.forEach((r,j)=>[...r].forEach((q,i)=>{if(q==='#')g.fillRect((i-5+dx)*k,(j-5+dy)*k,k*1.04,k*1.04)})))});g.restore()}
function star(g,x,y,r,n,a,c){g.fillStyle=c;g.beginPath();for(let i=0;i<n*2;i++){const q=i%2?r*.42:r,t=a+i*Math.PI/n;g.lineTo(x+Math.cos(t)*q,y+Math.sin(t)*q)}g.closePath();g.fill()}
let faceAt=0;
const LONG={clap:1150,toss:900,win:1600,cards:1100};
function paint(g,spot,t,scale=1){
  if(!H)return;const u=1/scale,at=now();if(at-faceAt>400){faceAt=at;if(H.asks?.querySelector('.lgpBlank'))prompts()}g.save();g.imageSmoothingEnabled=false;
  // a hand held up, and how long it will stay up
  live('five').filter(x=>!x.back&&at-x.at<60000).forEach(x=>{const p=spot(x.by.pid);if(!p)return;const forMe=mine(x.to),k=1-(at-x.at)/60000,y=p.y-22*u-(calm?0:Math.abs(Math.sin(t/260))*3*u),r=17*u;
    g.fillStyle='#0c1118e8';g.beginPath();g.arc(p.x,y,r,0,7);g.fill();g.lineWidth=2.4*u;g.strokeStyle='#323e4f';g.beginPath();g.arc(p.x,y,r,0,7);g.stroke();g.strokeStyle=forMe?'#defa10':'#8a96a7';g.beginPath();g.arc(p.x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*k);g.stroke();palm(g,p.x,y,2*u,forMe?'#defa10':'#f4f6ee',false,calm?0:Math.sin(t/260)*.14)});
  // the score so far over everyone in the round
  const r=roundOn();if(r)r.players.forEach(p=>{const q=spot(p.pid);if(!q)return;const w=5*8+6,x=q.x-w*u/2,y=q.y-15*u;g.fillStyle='#0c1118e8';g.beginPath();g.roundRect(x,y,w*u,12*u,4*u);g.fill();[...p.marks].forEach((m,i)=>{const next=m==='.'&&!p.marks.slice(0,i).includes('.')&&at>=r.open[i];g.fillStyle=m==='o'?'#2bb366':m==='x'?'#ff5d6c':next?(calm||(t/350|0)%2?'#defa10':'#59627a'):'#3a4454';g.fillRect(x+(4+i*8)*u,y+3*u,6*u,6*u)})});
  // An animation waits a few seconds for both of its fans to be drawn.
  FX=FX.filter(f=>f.on?t-f.on<LONG[f.k]:t-f.t<9000);
  FX.forEach(f=>{let a=spot(f.a),b=f.b&&spot(f.b);if(!a||f.b&&!b)return;f.on??=t;const k=(t-f.on)/LONG[f.k],mineA=f.a===me(),mineB=f.b===me();
    if(f.k==='clap'){// Yours always lands over your own fan, wherever in the room the other one is.
      const o=mineA?a:mineB?b:null,m=o?{x:o.x,y:o.y-34*u}:{x:(a.x+b.x)/2,y:Math.min(a.y,b.y)-26*u},hit=.34,L=a.x<=b.x?a:b,R=L===a?b:a;
      if(k<hit&&!calm){const e=(k/hit)**2;[[L,-1],[R,1]].forEach(([p,s])=>{const x=p.x+(m.x+s*7*u-p.x)*e,y=p.y-14*u+(m.y-p.y+14*u)*e-Math.sin(e*Math.PI)*16*u;for(let i=1;i<4;i++){g.globalAlpha=.16*(4-i);palm(g,x+s*i*7*u,y+i*3*u,2.6*u,'#defa10',s>0,-s*.3)}g.globalAlpha=1;palm(g,x,y,2.8*u,'#f4f6ee',s>0,-s*(.5-.3*e))})}
      else{const e=calm?.25:(k-hit)/(1-hit),o=easeOut(e);g.globalAlpha=1-e;g.strokeStyle='#defa10';g.lineWidth=(5-4*e)*u;g.beginPath();g.arc(m.x,m.y,(12+44*o)*u,0,7);g.stroke();for(let i=0;i<10;i++){const q=i*Math.PI/5+.3;g.lineWidth=3*u;g.beginPath();g.moveTo(m.x+Math.cos(q)*(18+30*o)*u,m.y+Math.sin(q)*(18+30*o)*u);g.lineTo(m.x+Math.cos(q)*(26+42*o)*u,m.y+Math.sin(q)*(26+42*o)*u);g.stroke()}
        g.globalAlpha=Math.min(1,(1-e)*1.8);star(g,m.x,m.y,(30-6*e)*u,8,e*.5,'#ffd046');palm(g,m.x-6*u,m.y+e*4*u,2.8*u,'#f4f6ee',false,.12);palm(g,m.x+6*u,m.y+e*4*u,2.8*u,'#defa10',true,-.12);g.globalAlpha=1}}
    if(f.k==='toss'){const e=calm?1:Math.min(1,k*1.15),x=a.x+(b.x-a.x)*e,y=a.y+(b.y-a.y)*e-14*u-Math.sin(e*Math.PI)*(46*u+Math.abs(a.x-b.x)*.22);basket(g,x,y,9*u,e*14,false,false)}
    if(f.k==='win'){const e=easeOut(Math.min(1,k*3)),y=a.y-26*u-(calm?0:Math.sin(Math.min(1,k*2)*Math.PI)*10*u);g.globalAlpha=k>.8?(1-k)*5:1;star(g,a.x,y,20*e*u,5,-Math.PI/2+(calm?0:(1-e)*3),'#ffd046');star(g,a.x,y,11*e*u,5,-Math.PI/2,'#fff3c4');g.globalAlpha=1}
    if(f.k==='cards'){for(let i=0;i<5;i++){const e=calm?1:easeOut(clamp(k*2.2-i*.14,0,1)),x=a.x+(i-2)*15*u*e,y=a.y-(8+22*e)*u+Math.abs(i-2)*2*u;g.save();g.globalAlpha=k>.82?(1-k)*5.5:1;g.translate(x,y);g.rotate((i-2)*.12*e);g.fillStyle='#0b0f16';g.fillRect(-7*u,-10*u,14*u,20*u);g.fillStyle=i%2?'#f4f6ee':'#defa10';g.fillRect(-6*u,-9*u,12*u,18*u);g.fillStyle='#0b0f16';g.font=`700 ${13*u}px "Barlow Condensed",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('?',0,u);g.restore()}}});
  g.restore()}
const moving=()=>FX.length>0||!!roundOn()||live('five').some(x=>!x.back&&now()-x.at<60000);
function doing(pid){
  if(handUp(pid))return 'High five';if(live('shot').some(x=>[x.by,x.to].some(p=>p?.pid===pid&&p.run==='playing')&&x.state!=='done'))return 'Shoot';
  return roundOn()?.players.some(p=>p.pid===pid)?'Think':''}

window.LoungePlay={
  start(host){H=host;H.asks?.remove();H.asks=el('div','lgpAsks');H.asks.setAttribute('role','status');H.mount.append(H.asks)},
  enter(room){if(room===ROOM)return;shut(true);ROOM=room;ITEMS=[];KEPT.clear();BOARD=null;FX=[];NOTE=null;if(H){H.asks.dataset.key='';H.asks.replaceChildren();H.changed()}},
  hear,busy,five,challenge,shoot:()=>shoot(),trivia,card,paint,moving,doing,waiting:pid=>!!handUp(pid,me()),close:()=>shut(),isOpen:()=>!!WIN,
  rules:{shotStart,shotPress,shotRelease,shotStep,SHOT}};
})();
