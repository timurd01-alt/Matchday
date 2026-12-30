// ---- Talk (Build 1217Q) ------------------------------------------------------
// One page for community debates, answered in one tap. Categories on the left,
// topics in the middle (vote right in the list; the split shows once you
// have), what's happening on the right. Quick fire deals ten unanswered
// topics one at a time. Writing a take is optional, on a topic's own page.
// Rules: api/_debates.js; plan: docs/research/2026-12-17-matchday-debates.md.
const TALK_BOARD_LABELS={general:'General',sport:'',games:'Games',rankings:'Rankings & Analytics',teams:'Teams & Conferences',recruiting:'Recruiting & Roster Moves',coaching:'Coaching',history:'History & Culture',matchday:'Matchday',offtopic:'Off-Topic'};
const TALK_FORMATS={poll:'Pick your side',h2h:'Head to head',agree:'Agree or disagree',grade:'Grade it',bhs:'Buy, hold or sell',rated:'Overrated or underrated',contender:'Contender or pretender',fact:'Fact or fiction',expect:'Expectation check',keep:'Keep or change',pick:'Name your pick',open:'Discussion'};
const TALK_PRESETS={agree:['Agree','Disagree'],grade:['A','B','C','D','F'],bhs:['Buy','Hold','Sell'],rated:['Overrated','About right','Underrated'],contender:['Contender','Pretender'],fact:['Fact','Fiction'],expect:['Above','Meeting','Below'],keep:['Keep','Change']};
const TALK_TAKE_MAX=600,TALK_REPLY_MAX=300,TALK_QUESTION_MAX=120,TALK_SIDE_MAX=40,TALK_FANBASE_MIN=10;
let TALK_TOPICS={},TALK_TOPICS_AT={},TALK_BOARDS={},TALK_FEED={},TALK_FEED_AT={};
let TALK_MINE={},TALK_MINE_AT={},TALK_SPLITS={},TALK_FANS={};
let TALK_BOARD='all',TALK_TAG='',TALK_SORT='active',TALK_TOPIC='',TALK_T=null,TALK_LOADING='',TALK_ERR='',TALK_FLASH='',TALK_BUSY=false,TALK_VOTING='';
let TALK_TAKE_SORT='best',TALK_TAKE_SIDE='all',TALK_REPLY='',TALK_STARTING=false,TALK_QUEUE=null,TALK_QUICK=null,TALK_ALL=null;
let TALK_DRAFT={body:'',teams:['',''],game:'',attach:'',reply:'',team:'',season:'',start:{board:'history',format:'agree',question:'',sides:['',''],tags:[]}};
function talkComp(){return String(DATA?.comp_key||(/ncaam/.test(String(DATA_FILE||''))?'ncaam':'ncaaf')).toLowerCase()}
function talkBoardLabel(b){return b==='sport'?(talkComp()==='ncaam'?'College Basketball':'College Football'):(TALK_BOARD_LABELS[b]||'')}
function talkWho(p){if(!p)return '<b>Matchday</b>';return typeof profileNameLink==='function'?profileNameLink(p.name,p.pid):`<b>${esc(p.name)}</b>`}
function talkAgo(ms){return typeof commAgo==='function'?commAgo(ms):''}
// The server stars out swearing; the original is shown only with the censor off.
function talkSaid(t,k='body'){return SETTINGS.censor===false&&t[k+'Raw']||t[k]}
function talkBody(text){return esc(text).replace(/\n/g,'<br>')}
function talkSideLabel(topic,side){
  if(side==null||side==='')return '';
  if(topic?.kind==='sides')return String((topic.sides||[])[Number(side)]??'');
  const [team,season]=String(side).split('|');return season?`${team} ${season}`:team;
}
function talkTeamList(){const names=typeof teamFindNames==='function'?teamFindNames():[];return `<datalist id="talkTeams">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`}
function talkMe(){return {deviceId:deviceId(),handle:guestHandle()}}
// Device fingerprint (Build 1218A): a hash of this device's traits, sent only
// when writing in Talk so a stopped writer cannot start over by switching
// connection or clearing the browser. Only the hash leaves the device, and the
// server keeps only a keyed hash of that. Version numbers are left out so a
// browser update does not change it.
let TALK_FP=null;
async function talkFingerprint(){
  if(TALK_FP!==null)return TALK_FP;
  try{
    const n=navigator,sc=screen;
    let canvas='',gpu='';
    try{const c=document.createElement('canvas');c.width=240;c.height=40;const x=c.getContext('2d');x.textBaseline='top';x.font="16px 'Arial'";x.fillStyle='#f60';x.fillRect(100,1,62,20);x.fillStyle='#069';x.fillText('Matchday Talk, 1-0 ✓',2,15);x.fillStyle='rgba(102,204,0,.7)';x.fillText('Matchday Talk, 1-0 ✓',4,17);canvas=c.toDataURL()}catch(e){}
    try{const g=document.createElement('canvas').getContext('webgl');const d=g&&g.getExtension('WEBGL_debug_renderer_info');if(d)gpu=g.getParameter(d.UNMASKED_VENDOR_WEBGL)+'|'+g.getParameter(d.UNMASKED_RENDERER_WEBGL)}catch(e){}
    const traits=[String(n.userAgent||'').replace(/[\d._]+/g,''),n.platform,(n.languages||[n.language]).join(','),Intl.DateTimeFormat().resolvedOptions().timeZone,
      [sc.width,sc.height].sort((a,b)=>a-b).join('x'),sc.colorDepth,window.devicePixelRatio,n.hardwareConcurrency,n.deviceMemory,n.maxTouchPoints,gpu,canvas].join('~');
    const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(traits));
    TALK_FP=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
  }catch(e){TALK_FP=''}
  return TALK_FP;
}
async function talkWriter(){return {...talkMe(),fp:await talkFingerprint()}}
function talkIsFounder(){return !!(TALK_T?.me?.founder||(typeof PROFILE_ME!=='undefined'&&PROFILE_ME?.role==='founder'))}
function talkStamp(){if(typeof expireViews==='function')expireViews('talk')}
function talkMine(){return TALK_MINE[talkComp()]||null}
function talkBoardSet(k){TALK_BOARD=k;TALK_TAG='';TALK_TOPIC='';TALK_T=null;TALK_QUICK=null;talkRedraw();linkView()}
function talkSortSet(k){TALK_SORT=k;talkRedraw();linkView()}
function talkRedraw(){if(VIEW==='talk')renderTalk(true)}

// ---- loading
function talkLoad(force){
  if(!LEADERBOARD_URL)return;
  const comp=talkComp(),now=Date.now();
  if(force||!TALK_TOPICS_AT[comp]||now-TALK_TOPICS_AT[comp]>60000){
    TALK_TOPICS_AT[comp]=now;
    commFetch('debate-topics',comp,!!force).then(d=>{
      if(d){TALK_TOPICS[comp]=d.topics||[];TALK_BOARDS[comp]=d.boards||[]}else if(!TALK_TOPICS[comp])TALK_TOPICS[comp]=false;
      talkStamp();if(!TALK_TOPIC)talkRedraw();
    });
  }
  if(force||!TALK_FEED_AT[comp]||now-TALK_FEED_AT[comp]>60000){
    TALK_FEED_AT[comp]=now;
    // Talk only: Pick 'Em activity has its own page (owner, 2026-12-17).
    commFetch('debate-feed',comp,!!force).then(f=>{
      TALK_FEED[comp]=f?f.items||[]:false;talkStamp();if(!TALK_TOPIC)talkRedraw();
    });
  }
  if(force||!TALK_MINE_AT[comp]||now-TALK_MINE_AT[comp]>60000){
    TALK_MINE_AT[comp]=now;
    lbPost('debate-mine',{...talkMe(),comp}).then(d=>{
      if(d&&d.ok){TALK_MINE[comp]={stances:d.stances||{},saved:new Set(d.saved||[])};Object.assign(TALK_SPLITS,d.splits||{})}
      else if(!TALK_MINE[comp])TALK_MINE[comp]={stances:{},saved:new Set()};
      talkStamp();if(!TALK_TOPIC)talkRedraw();
    });
  }
  if(talkIsFounder()&&TALK_QUEUE===null)talkLoadQueue();
}
async function talkLoadQueue(){TALK_QUEUE=false;const d=await lbPost('debate-queue',talkMe());TALK_QUEUE=d&&d.ok?d:false;if(!TALK_TOPIC)talkRedraw()}
function talkAfter(d,keepDraft){
  TALK_BUSY=false;
  if(d&&d.ok){TALK_T=d;TALK_TOPIC=d.topic.id;TALK_ERR='';TALK_FLASH=d.flash||'';
    try{localStorage.setItem('matchday.talked','1')}catch(e){} // the bell asks for replies only if you have joined in
    if(!keepDraft){TALK_DRAFT.body='';TALK_DRAFT.teams=['',''];TALK_DRAFT.game='';TALK_DRAFT.attach='';TALK_DRAFT.reply='';TALK_REPLY=''}
    const mine=talkMine();if(mine&&d.stance){mine.stances[d.topic.id]=d.stance.side;if(d.split)TALK_SPLITS[d.topic.id]=d.split}
    if(mine)d.saved?mine.saved.add(d.topic.id):mine.saved.delete(d.topic.id);
    TALK_TOPICS_AT[talkComp()]=0;}
  else TALK_ERR=d?.error||'That did not go through. Try again.';
  talkStamp();talkRedraw();
}
async function talkOpen(id){
  TALK_TOPIC=String(id);TALK_T=null;TALK_ERR='';TALK_FLASH='';TALK_TAKE_SIDE='all';TALK_REPLY='';TALK_STARTING=false;TALK_QUICK=null;
  TALK_DRAFT.team='';TALK_DRAFT.season='';
  if(VIEW!=='talk')setView('talk');else renderTalk(true);
  TALK_LOADING=TALK_TOPIC;
  const d=await lbPost('debate-topic',{...talkMe(),topicId:TALK_TOPIC});
  TALK_LOADING='';
  if(TALK_TOPIC!==String(id))return;
  if(d&&d.ok)TALK_T=d;else TALK_ERR=d?.error||'That topic could not load.';
  talkRedraw();document.querySelector('.content')?.scrollTo?.(0,0);
}
function talkBack(){TALK_TOPIC='';TALK_T=null;TALK_ERR='';TALK_FLASH='';talkLoad(true);renderTalk(true)}

// ---- one tap
async function talkVote(topicId,side){
  if(TALK_VOTING)return;TALK_VOTING=topicId;talkRedraw();
  const d=await lbPost('debate-stance',{...talkMe(),topicId,side:String(side),light:true});
  TALK_VOTING='';
  if(d&&d.ok){const mine=talkMine()||(TALK_MINE[talkComp()]={stances:{},saved:new Set()});mine.stances[topicId]=d.side;TALK_SPLITS[topicId]=d.split;TALK_FANS[topicId]=d.fanbases;
    const t=(TALK_TOPICS[talkComp()]||[]).find(x=>x.id===topicId);if(t&&d.split)t.fans=d.split.n;TALK_ERR=''}
  else TALK_ERR=d?.error||'That did not go through. Try again.';
  if(TALK_QUICK&&TALK_QUICK.current===topicId)TALK_QUICK.answered=topicId;
  talkStamp();talkRedraw();
}
async function talkSave(topicId,on){
  const d=await lbPost('debate-save',{...talkMe(),topicId,on});
  const mine=talkMine();
  if(d&&d.ok&&mine){on?mine.saved.add(topicId):mine.saved.delete(topicId);if(TALK_T&&TALK_T.topic.id===topicId)TALK_T.saved=on}
  else if(!d?.ok)TALK_ERR=d?.error||'That did not go through.';
  talkRedraw();
}
async function talkStance(side,credit){
  if(TALK_BUSY||!TALK_T)return;TALK_BUSY=true;talkRedraw();
  const body={...talkMe(),topicId:TALK_T.topic.id,side:String(side)};if(credit)body.creditTake=credit;
  talkAfter(await lbPost('debate-stance',body),true);
}
async function talkPick(){
  if(TALK_BUSY||!TALK_T)return;
  const [t0,s0]=String(TALK_T.stance?.side||'').split('|');
  const team=String(TALK_DRAFT.team||t0||'').trim(),season=String(TALK_DRAFT.season||s0||'').trim();
  if(!team){TALK_ERR='Name a team first.';talkRedraw();return}
  TALK_BUSY=true;talkRedraw();
  talkAfter(await lbPost('debate-stance',{...talkMe(),topicId:TALK_T.topic.id,team,season}),true);
}
async function talkPostTake(){
  if(TALK_BUSY||!TALK_T)return;
  const text=TALK_DRAFT.body.trim();if(text.length<10){TALK_ERR='Say a little more: a take needs at least 10 characters.';talkRedraw();return}
  let evidence;
  if(TALK_DRAFT.attach==='teams'){const teams=TALK_DRAFT.teams.map(x=>String(x||'').trim()).filter(Boolean);if(teams.length)evidence={teams}}
  else if(TALK_DRAFT.attach==='game'&&TALK_DRAFT.game)evidence={game:TALK_DRAFT.game};
  TALK_BUSY=true;talkRedraw();
  talkAfter(await lbPost('debate-take',{...await talkWriter(),topicId:TALK_T.topic.id,body:text,evidence}));
}
async function talkPostReply(parentId){
  if(TALK_BUSY||!TALK_T)return;
  const text=TALK_DRAFT.reply.trim();if(text.length<2){TALK_ERR='Write your reply first.';talkRedraw();return}
  TALK_BUSY=true;talkRedraw();
  talkAfter(await lbPost('debate-take',{...await talkWriter(),topicId:TALK_T.topic.id,parentId,body:text}));
}
async function talkMark(takeId,kind,on){
  if(TALK_BUSY||!TALK_T)return;
  if(kind==='report'&&!confirm('Report this take? Three reports hide it until it is reviewed.'))return;
  TALK_BUSY=true;talkRedraw();
  talkAfter(await lbPost('debate-mark',{...talkMe(),takeId,kind,on}),true);
}
async function talkModerate(act,id){
  const d=await lbPost('debate-moderate',{...talkMe(),act,id});
  if(d&&d.ok)TALK_QUEUE=d;else TALK_ERR=d?.error||'That did not go through.';
  if(TALK_TOPIC)await talkOpen(TALK_TOPIC);else{talkLoad(true);renderTalk(true)}
}
async function talkStart(){
  if(TALK_BUSY)return;const f=TALK_DRAFT.start;
  TALK_BUSY=true;TALK_ERR='';talkRedraw();
  const sides=f.format==='poll'||f.format==='h2h'?f.sides:undefined;
  const d=await lbPost('debate-start',{...await talkWriter(),comp:talkComp(),board:f.board,format:f.format,question:f.question,sides,tags:f.tags});
  if(d&&d.ok){TALK_STARTING=false;TALK_DRAFT.start={board:'history',format:'agree',question:'',sides:['',''],tags:[]}}
  talkAfter(d,true);
}
let TALK_START_FOCUS=false;
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&TALK_STARTING&&VIEW==='talk')talkStartOpen(false)});
function talkStartOpen(on){TALK_START_FOCUS=!!on&&!TALK_STARTING;if(!on&&TALK_STARTING)setTimeout(()=>document.querySelector('.talkStartBar .talkBtn')?.focus(),0);TALK_STARTING=on;TALK_ERR='';TALK_TOPIC='';TALK_T=null;TALK_QUICK=null;if(VIEW!=='talk')setView('talk');else renderTalk(true)}
function talkInput(path,value,counter,max){
  const parts=path.split('.');let o=TALK_DRAFT;for(let i=0;i<parts.length-1;i++)o=o[parts[i]];o[parts.at(-1)]=value;
  if(counter){const el=document.getElementById(counter);if(el)el.textContent=`${String(value).length} / ${max}`}
}
function talkStartFormat(fmt){const f=TALK_DRAFT.start;f.format=fmt;if(fmt==='h2h')f.sides=['',''];else if(fmt==='poll'&&f.sides.length<2)f.sides=['',''];talkRedraw()}
function talkStartBoard(b){TALK_DRAFT.start.board=b;TALK_DRAFT.start.tags=[];talkRedraw()}
function talkStartTag(tag){const tags=TALK_DRAFT.start.tags;const i=tags.indexOf(tag);if(i>=0)tags.splice(i,1);else if(tags.length<3)tags.push(tag);talkRedraw()}

// ---- Quick fire: ten unanswered one-tap topics, one at a time
function talkQuickStart(){
  const mine=talkMine()?.stances||{};
  const pool=(TALK_TOPICS[talkComp()]||[]).filter(t=>t.kind==='sides'&&!mine[t.id]);
  // Busiest first, then a light shuffle so two visits don't deal the same ten.
  const deck=pool.sort((a,b)=>b.fans-a.fans).slice(0,30).sort(()=>Math.random()-.5).slice(0,10).map(t=>t.id);
  TALK_QUICK={deck,i:0,current:deck[0]||'',answered:'',done:[]};TALK_TOPIC='';TALK_T=null;TALK_STARTING=false;
  if(VIEW!=='talk')setView('talk');else renderTalk(true);
}
function talkQuickNext(){if(!TALK_QUICK)return;if(TALK_QUICK.answered)TALK_QUICK.done.push(TALK_QUICK.current);TALK_QUICK.i+=1;TALK_QUICK.current=TALK_QUICK.deck[TALK_QUICK.i]||'';TALK_QUICK.answered='';talkRedraw()}
function talkQuickHTML(){
  const q=TALK_QUICK,list=TALK_TOPICS[talkComp()]||[];
  const prog=`<div class="talkProg" aria-hidden="true">${q.deck.map((_,i)=>`<i class="${i<q.i||(i===q.i&&q.answered)?'d':''}"></i>`).join('')}</div>`;
  let h=`<div class="commHead"><h2>Quick fire</h2><button type="button" class="gamesTextLink" onclick="TALK_QUICK=null;talkLoad(true);renderTalk(true)">Done</button></div>${prog}`;
  if(!q.deck.length)return h+`<div class="empty">You've answered every one-tap topic here. Start one of your own.</div>`;
  if(!q.current){
    return h+`<div class="talkQuickCard"><b class="talkQuickQ">That's ${q.done.length} answered</b><p class="talkMeta">Your answers are on each topic, with how the room and each fanbase split.</p><button type="button" class="talkBtn" onclick="talkQuickStart()">Ten more</button></div>`;
  }
  const t=list.find(x=>x.id===q.current);if(!t){q.current='';return talkQuickHTML()}
  const answered=q.answered===t.id;
  return h+`<div class="talkQuickCard"><span class="talkCat">${esc(TALK_FORMATS[t.format]||'')} · ${esc(talkBoardLabel(t.board))}</span><b class="talkQuickQ">${esc(t.question)}</b>${answered?talkResultHTML(t)+talkFanbaseHTML(t.id):talkVoteHTML(t)}
    <div class="talkQuickBar"><span>${q.i+1} of ${q.deck.length}</span><button type="button" class="gamesTextLink" onclick="talkOpen('${esc(t.id)}')">Open the topic</button><button type="button" class="talkBtn"${TALK_VOTING?' disabled':''} onclick="talkQuickNext()">${answered?'Next':'Skip'}</button></div></div>`;
}

// ---- pieces
function talkVoteHTML(t){
  const b=TALK_VOTING?' disabled':'';
  const grade=t.format==='grade';
  return `<div class="talkVote${grade?' grade':''}" role="group" aria-label="Your answer">${(t.sides||[]).map((s,i)=>`<button type="button" class="talkVoteBtn"${b} onclick="event.stopPropagation();talkVote('${esc(t.id)}',${i})">${esc(s)}</button>`).join('')}</div>`;
}
function talkBarsHTML(sides,counts,n,mine){
  return `<div class="talkBars">${sides.map((label,i)=>{const pct=n?Math.round((counts[i]||0)/n*100):0;return `<div class="talkBar${String(i)===String(mine)?' me':''}"><span>${esc(label)}${String(i)===String(mine)?' <small>you</small>':''}</span><i><em style="width:${pct}%"></em></i><b>${pct}%</b></div>`}).join('')}</div>`;
}
function talkResultHTML(t){
  const s=TALK_SPLITS[t.id],mine=talkMine()?.stances?.[t.id];
  if(!s)return `<p class="talkMeta">Answer saved.</p>`;
  if(t.kind==='pick')return `<ol class="talkTop">${(s.top||[]).slice(0,3).map(x=>`<li class="${x.side===mine?'me':''}"><span>${esc(talkSideLabel(t,x.side))}</span><b>${x.n}</b></li>`).join('')}</ol>`;
  let h=talkBarsHTML(t.sides||[],s.counts||[],s.n||0,mine);
  if(t.format==='grade'&&s.n){const avg=(s.counts||[]).reduce((a,c,i)=>a+c*(4-i),0)/s.n;const letter=['F','D','C','B','A'][Math.round(avg)];h+=`<p class="talkMeta">Fans grade it ${letter}</p>`}
  return h;
}
function talkFanbaseHTML(topicId){
  const f=TALK_FANS[topicId]||(TALK_T?.topic?.id===topicId?TALK_T.fanbases:null);
  const t=(TALK_TOPICS[talkComp()]||[]).find(x=>x.id===topicId)||TALK_T?.topic;
  if(!f||!t||t.kind!=='sides')return '';
  if(!f.groups?.length)return `<p class="talkMeta">How each conference's fans answered shows once ${f.min||TALK_FANBASE_MIN} fans of a conference have answered. Fans are grouped by the favourite team on their profile.</p>`;
  const sides=t.sides||[];
  return `<table class="talkFans"><caption>How each fanbase answered</caption><thead><tr><th scope="col">Fans of</th>${sides.map(s=>`<th scope="col">${esc(s)}</th>`).join('')}</tr></thead><tbody>${f.groups.map(g=>`<tr class="${g.group===f.mine?'me':''}"><th scope="row">${esc(g.group)}${g.group===f.mine?' <small>you</small>':''}</th>${g.counts.map(c=>`<td>${g.n?Math.round(c/g.n*100):0}%</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function talkTopicRow(t){
  const mine=talkMine(),answered=mine?.stances?.[t.id]!=null,saved=mine?.saved?.has(t.id);
  let body='';
  if(t.kind==='sides')body=answered?talkResultHTML(t):talkVoteHTML(t);
  else if(t.kind==='pick')body=answered?talkResultHTML(t):'';
  const tags=(t.tags||[]).map(x=>`<i>${esc(x)}</i>`).join('');
  // Unanswered: the answer buttons share a row with the count and links, so no half-empty row (owner, 2026-12-17).
  const compact=(!!body||t.kind==='pick')&&!(answered&&t.kind!=='open');
  return `<article class="talkTopic${compact?' compact':''}"><div class="talkTopicHead"><span class="talkCat">${esc(talkBoardLabel(t.board))}${tags}</span><span class="talkFormat">${esc(TALK_FORMATS[t.format]||'')}</span></div>
    <button type="button" class="talkQ" onclick="talkOpen('${esc(t.id)}')">${esc(t.question)}</button>${body}
    <div class="talkTopicFoot"><span>${t.fans?`${t.fans} answer${t.fans===1?'':'s'} · `:''}${t.takes} take${t.takes===1?'':'s'}${t.starter?` · by ${esc(t.starter.name)}`:''} · ${talkAgo(t.activityAt)}</span><button type="button" class="talkSaveBtn${saved?' on':''}" aria-pressed="${!!saved}" onclick="talkSave('${esc(t.id)}',${!saved})">${saved?'Saved':'Save'}</button><button type="button" class="gamesTextLink" onclick="talkOpen('${esc(t.id)}')">${t.kind==='open'?'Join in':answered?'Takes and fanbases':'Takes'}</button></div></article>`;
}
// `own` is a topic about this one game, whose question already names it.
function talkEvidenceHTML(ev,own){
  if(!ev)return '';
  if(ev.game){
    const m=gameById(ev.game);
    if(!m)return own?'':`<div class="talkGame"><span class="talkMeta">That game is no longer on the slate.</span></div>`;
    const p=typeof communityPickProbs==='function'?communityPickProbs(m):null;
    const x=m.markets?.['1x2']||{},mk=x.home_pct!=null&&x.away_pct!=null?{h:Math.round(+x.home_pct),a:Math.round(+x.away_pct)}:null;
    const final=m.status==='FINISHED'&&m.score?` · Final ${m.score.home}–${m.score.away}`:'';
    return `<div class="talkGame"><button type="button" class="talkGameOpen" onclick="openMatchModal('${esc(String(m.id))}')">${esc(m.away?.name||'')} at ${esc(m.home?.name||'')} <span aria-hidden="true">→</span></button><span class="talkMeta">${esc(m.stage||'')}${final}</span>${p&&p.h!=null?`<div class="talkGameRow"><span>Model</span><span>${esc(m.home?.name||'')} <em>${Math.round(p.h)}%</em></span><span>${esc(m.away?.name||'')} <em>${Math.round(p.a)}%</em></span></div>`:''}${mk?`<div class="talkGameRow"><span>Market's chance</span><span>${esc(m.home?.name||'')} <em>${mk.h}%</em></span><span>${esc(m.away?.name||'')} <em>${mk.a}%</em></span></div>`:''}</div>`;
  }
  const teams=ev.teams||[];if(!teams.length)return '';
  const rows=(typeof teamsTable==='function'&&teamsTable()?.rankings)||[];
  const find=n=>rows.find(r=>r.name===n)||rows.find(r=>String(r.name).toLowerCase()===String(n).toLowerCase());
  return `<div class="talkStats" aria-label="Stat card">${teams.map(n=>{const r=find(n);
    return `<div><b>${esc(n)}</b>${r?`<span>Rank <em>#${r.rank}</em></span><span>Record <em>${esc(r.record||`${r.wins}-${r.losses}`)}</em></span><span>Rating <em>${Number(r.rating).toFixed(1)}</em></span>${r.conference?`<span>${esc(r.conference)}</span>`:''}`:'<span>Not rated this season</span>'}</div>`}).join('')}</div>`;
}
function talkActionsHTML(t,isReply){
  const st=TALK_T?.stance,id=esc(t.id),b=TALK_BUSY?' disabled':'';
  const btn=(label,on,click,cls='')=>`<button type="button" class="talkAct${on?' on':''}${cls?' '+cls:''}" aria-pressed="${!!on}"${b} onclick="${click}">${label}</button>`;
  let h='';
  if(!t.mine){
    h+=btn(`Fair point${t.fair?` · ${t.fair}`:''}`,t.marked.fair,`talkMark('${id}','fair',${!t.marked.fair})`);
    h+=btn(`Learned something${t.learned?` · ${t.learned}`:''}`,t.marked.learned,`talkMark('${id}','learned',${!t.marked.learned})`);
    if(!isReply&&st&&t.side&&t.side!==st.side)h+=btn('You changed my mind','',`talkStance(this.dataset.s,'${id}')`,'cm').replace('<button ',`<button data-s="${esc(t.side)}" `);
  }else{
    if(t.fair)h+=`<span class="talkActNote">Fair point · ${t.fair}</span>`;
    if(t.learned)h+=`<span class="talkActNote">Learned something · ${t.learned}</span>`;
  }
  if(!isReply&&t.changed)h+=`<span class="talkActNote win">Changed ${t.changed} mind${t.changed===1?'':'s'}</span>`;
  if(!isReply)h+=btn('Reply',TALK_REPLY===t.id,`TALK_REPLY=TALK_REPLY==='${id}'?'':'${id}';TALK_DRAFT.reply='';talkRedraw()`);
  if(!t.mine&&!t.marked.report)h+=btn('Report','',`talkMark('${id}','report',true)`,'quiet');
  if(talkIsFounder()){
    h+=t.status==='live'?btn('Hide','',`talkModerate('hide-take','${id}')`,'quiet'):btn('Restore','',`talkModerate('restore-take','${id}')`,'quiet');
    if(t.author?.pid&&!t.mine)h+=btn('Stop writing','',`if(confirm('Stop this fan writing in Talk?'))talkModerate('block-writer','${esc(t.author.pid)}')`,'quiet');
  }
  return `<div class="talkActs">${h}</div>`;
}
function talkWhoLine(topic,t){
  const side=talkSideLabel(topic,t.side);
  return `<div class="talkWho">${talkWho(t.author)}${side?`<span class="talkSideTag">${esc(side)}</span>`:''}<small>${talkAgo(t.createdAt)}</small>${t.status!=='live'?'<span class="talkHiddenTag">Hidden while it is reviewed</span>':''}</div>`;
}
function talkTakeHTML(t){
  const topic=TALK_T.topic;
  const replies=(t.replies||[]).map(r=>`<div class="talkReply">${talkWhoLine(topic,r)}<p>${talkBody(talkSaid(r))}</p>${talkActionsHTML(r,true)}</div>`).join('');
  const replyBox=TALK_REPLY===t.id?`<div class="talkReply talkCompose"><textarea class="talkText" rows="2" maxlength="${TALK_REPLY_MAX}" aria-label="Your reply" placeholder="Reply to the point, not the person" oninput="talkInput('reply',this.value,'talkReplyCount',${TALK_REPLY_MAX})">${esc(TALK_DRAFT.reply)}</textarea><div class="talkComposeBar"><span id="talkReplyCount">${TALK_DRAFT.reply.length} / ${TALK_REPLY_MAX}</span><button type="button" class="talkBtn"${TALK_BUSY?' disabled':''} onclick="talkPostReply('${esc(t.id)}')">Reply</button></div></div>`:'';
  return `<article class="talkTake${t.mine?' mine':''}">${talkWhoLine(topic,t)}<p>${talkBody(talkSaid(t))}</p>${talkEvidenceHTML(t.evidence)}${talkActionsHTML(t,false)}${replies||replyBox?`<div class="talkReplies">${replies}${replyBox}</div>`:''}</article>`;
}
function talkStanceHTML(T){
  const topic=T.topic,st=T.stance,b=TALK_BUSY?' disabled':'';
  if(topic.kind==='open')return '';
  let h=`<section class="talkStance" aria-labelledby="talkStanceTitle"><div class="commHead"><h2 id="talkStanceTitle">Your answer</h2>${st?`<span>${st.changes?`Changed ${st.changes} time${st.changes===1?'':'s'}`:'Change it any time'}</span>`:''}</div>`;
  if(topic.kind==='sides'){
    h+=`<div class="talkVote${topic.format==='grade'?' grade':''}" role="group" aria-label="Your answer">${(topic.sides||[]).map((l,i)=>`<button type="button" class="talkVoteBtn${st?.side===String(i)?' on':''}" aria-pressed="${st?.side===String(i)}"${b} onclick="talkStance(${i})">${esc(l)}</button>`).join('')}</div>`;
  }else{
    const [team,season]=String(st?.side||'').split('|');
    h+=`<div class="talkPick"><label><span>Team</span><input class="talkInput" list="talkTeams" value="${esc(TALK_DRAFT.team||team||'')}" placeholder="Start typing a team" oninput="talkInput('team',this.value)"></label><label><span>Season (optional)</span><input class="talkInput short" inputmode="numeric" value="${esc(TALK_DRAFT.season||season||'')}" placeholder="2009" oninput="talkInput('season',this.value)"></label><button type="button" class="talkBtn"${b} onclick="talkPick()">${st?'Change my pick':'This is my pick'}</button></div>${talkTeamList()}`;
  }
  if(TALK_ERR)h+=`<p class="talkErr" role="alert">${esc(TALK_ERR)}</p>`;
  if(st||T.me?.founder){
    const s=T.split||{};
    if(topic.kind==='sides'){
      h+=talkBarsHTML(topic.sides||[],s.counts||[],s.n||0,st?.side)+`<p class="talkMeta">${s.n||0} answer${s.n===1?'':'s'}</p>`;
      if(st)h+=talkFanbaseHTML(topic.id);
    }else h+=`<ol class="talkTop">${(s.top||[]).map(x=>`<li class="${st?.side===x.side?'me':''}"><span>${esc(talkSideLabel(topic,x.side))}</span><b>${x.n}</b></li>`).join('')}</ol><p class="talkMeta">${s.n||0} fan${s.n===1?'':'s'}, ${s.answers||0} different answer${s.answers===1?'':'s'}</p>`;
  }else h+=`<p class="talkMeta">${T.split?.n||0} answer${T.split?.n===1?'':'s'} so far. You'll see how everyone answered once you do.</p>`;
  return h+`</section>`;
}
function talkGameOptions(){
  const ms=(DATA?.matches||[]).filter(m=>m.status!=='FINISHED').slice().sort((a,b)=>new Date(a.kickoff)-new Date(b.kickoff)).slice(0,60);
  return `<option value="">Choose a game</option>${ms.map(m=>`<option value="${esc(String(m.id))}"${TALK_DRAFT.game===String(m.id)?' selected':''}>${esc(m.away?.name||'')} at ${esc(m.home?.name||'')}</option>`).join('')}`;
}
function talkComposeHTML(T){
  const topic=T.topic,st=T.stance;
  if(!st&&topic.kind!=='open')return `<div class="talkLocked">Answer first, then make your case here if you want to.</div>`;
  // Before writing, the strongest point from somewhere else.
  const other=st?(T.takes||[]).filter(t=>t.side&&t.side!==st.side&&t.status==='live').sort((a,b)=>b.fairOther-a.fairOther||b.fair-a.fair)[0]:null;
  const steel=other?`<div class="talkSteel"><small>Best point from the other side</small><p>${talkBody(talkSaid(other).length>220?talkSaid(other).slice(0,217)+'...':talkSaid(other))}</p><span>${talkWho(other.author)} · ${esc(talkSideLabel(topic,other.side))}</span></div>`:'';
  const a=TALK_DRAFT.attach;
  const attach=`<div class="talkAttach"><span>Attach</span><button type="button" class="talkChip${a==='teams'?' on':''}" aria-pressed="${a==='teams'}" onclick="TALK_DRAFT.attach=TALK_DRAFT.attach==='teams'?'':'teams';talkRedraw()">Stat card</button><button type="button" class="talkChip${a==='game'?' on':''}" aria-pressed="${a==='game'}" onclick="TALK_DRAFT.attach=TALK_DRAFT.attach==='game'?'':'game';talkRedraw()">A game and the model's chance</button></div>
    ${a==='teams'?`<div class="talkAttachRow"><input class="talkInput" list="talkTeams" value="${esc(TALK_DRAFT.teams[0])}" placeholder="Team" aria-label="First team for the stat card" oninput="talkInput('teams.0',this.value)"><input class="talkInput" list="talkTeams" value="${esc(TALK_DRAFT.teams[1])}" placeholder="Compare with" aria-label="Second team for the stat card" oninput="talkInput('teams.1',this.value)">${talkTeamList()}</div>`:''}
    ${a==='game'?`<div class="talkAttachRow"><select class="talkInput" aria-label="Game to attach" onchange="TALK_DRAFT.game=this.value">${talkGameOptions()}</select></div>`:''}`;
  const label=topic.kind==='open'?'Your take':`Your case for <b>${esc(talkSideLabel(topic,st.side))}</b>`;
  return `${steel}<div class="talkCompose"><label class="talkComposeLabel" for="talkTakeBox">${label}</label>
    <textarea id="talkTakeBox" class="talkText" rows="4" maxlength="${TALK_TAKE_MAX}" placeholder="Argue the point, not the person." oninput="talkInput('body',this.value,'talkTakeCount',${TALK_TAKE_MAX})">${esc(TALK_DRAFT.body)}</textarea>${attach}
    <div class="talkComposeBar"><span id="talkTakeCount">${TALK_DRAFT.body.length} / ${TALK_TAKE_MAX}</span><button type="button" class="talkBtn"${TALK_BUSY?' disabled':''} onclick="talkPostTake()">${TALK_BUSY?'Posting…':'Post take'}</button></div></div>`;
}
function talkTopicHTML(){
  if(!TALK_T)return `<button type="button" class="gamesTextLink talkBack" onclick="talkBack()">← All topics</button>${TALK_ERR?`<div class="empty">${esc(TALK_ERR)}</div>`:'<div class="empty">Loading…</div>'}`;
  const T=TALK_T,topic=T.topic,all=T.takes||[];
  let takes=all.slice();
  if(TALK_TAKE_SIDE!=='all')takes=takes.filter(t=>t.side===TALK_TAKE_SIDE);
  takes.sort(TALK_TAKE_SORT==='new'?(a,b)=>b.createdAt-a.createdAt:(a,b)=>b.fairOther-a.fairOther||b.changed-a.changed||b.learned-a.learned||b.fair-a.fair||b.createdAt-a.createdAt);
  const sidesHere=[...new Set(all.map(t=>t.side).filter(Boolean))];
  const tab=(k,l)=>`<button type="button" class="lbTab${TALK_TAKE_SORT===k?' on':''}" aria-pressed="${TALK_TAKE_SORT===k}" onclick="TALK_TAKE_SORT='${k}';talkRedraw()">${l}</button>`;
  const sideChip=(k,l)=>`<button type="button" class="talkChip${TALK_TAKE_SIDE===k?' on':''}" aria-pressed="${TALK_TAKE_SIDE===k}" data-k="${esc(k)}" onclick="TALK_TAKE_SIDE=this.dataset.k;talkRedraw()">${esc(l)}</button>`;
  const founder=talkIsFounder(),tags=(topic.tags||[]).map(x=>`<i>${esc(x)}</i>`).join('');
  let h=`<button type="button" class="gamesTextLink talkBack" onclick="talkBack()">← All topics</button>`;
  h+=`<header class="talkTopicPage"><span class="talkCat">${esc(talkBoardLabel(topic.board))}${tags}</span><h3 class="talkTitle">${esc(topic.question)}</h3><div class="talkTopicFoot"><span>${esc(TALK_FORMATS[topic.format]||'')} · started by ${talkWho(topic.starter)} · ${all.length} take${all.length===1?'':'s'}${topic.status==='pending'?' · <b class="talkPendingTag">Waiting for review</b>':''}</span>${topic.status==='live'?`<button type="button" class="talkSaveBtn${T.saved?' on':''}" aria-pressed="${!!T.saved}" onclick="talkSave('${esc(topic.id)}',${!T.saved})">${T.saved?'Saved':'Save'}</button>`:''}</div>`;
  h+=`</header>`;
  if(topic.game)h+=talkEvidenceHTML({game:topic.game},true);
  // Moderation sits at the bottom of the page, apart from what fans use (owner, 2026-12-17).
  const mod=!founder?'':`<section class="talkMod" aria-label="Moderation"><span>Moderation</span><span class="talkActs">${topic.status==='pending'?`<button type="button" class="talkAct on" onclick="talkModerate('approve-topic','${esc(topic.id)}')">Approve</button><button type="button" class="talkAct quiet" onclick="talkModerate('remove-topic','${esc(topic.id)}')">Remove</button>`:`<button type="button" class="talkAct quiet" onclick="if(confirm('Remove this topic?'))talkModerate('remove-topic','${esc(topic.id)}')">Remove topic</button>`}</span></section>`;
  if(TALK_FLASH)h+=`<div class="commFlash" role="status">${esc(TALK_FLASH)}</div>`;
  if(topic.status!=='live')return h+mod;
  h+=talkStanceHTML(T);
  if(topic.kind==='open'&&TALK_ERR)h+=`<p class="talkErr" role="alert">${esc(TALK_ERR)}</p>`;
  h+=`<section class="talkTakesBox" aria-labelledby="talkTakesTitle"><div class="commHead"><h2 id="talkTakesTitle">Takes</h2>${all.length>1?`<div class="lbTabs">${tab('best','Best from every side')}${tab('new','Newest')}</div>`:''}</div>`;
  // Not answered and nothing written yet: one line instead of two empty boxes.
  const locked=topic.kind!=='open'&&!T.stance;
  if(locked&&!takes.length)return h+`<div class="talkEmpty">No takes yet. Answer above, then make the first case.</div></section>`+mod;
  h+=talkComposeHTML(T);
  if(sidesHere.length>1)h+=`<div class="talkChips">${sideChip('all','Every side')}${sidesHere.map(s=>sideChip(s,talkSideLabel(topic,s))).join('')}</div>`;
  h+=takes.length?`<div class="talkTakes">${takes.map(talkTakeHTML).join('')}</div>`:`<div class="talkEmpty">No takes yet. Make the first case.</div>`;
  return h+`</section>`+mod;
}
// Start a topic opens as its own large window (owner, 2026-12-17): the form on
// the left, the topic as fans will see it on the right.
const TALK_FORMAT_HINTS={pick:'Fans name a team and a season',open:'No vote, fans write takes',poll:'Two to four answers you write',h2h:'Two teams, fans pick one'};
function talkStartPreview(){
  const f=TALK_DRAFT.start,kind=f.format==='pick'?'pick':f.format==='open'?'open':'sides';
  const sides=f.format==='poll'||f.format==='h2h'?f.sides.map((v,i)=>v.trim()||(f.format==='h2h'?`Team ${i+1}`:`Answer ${i+1}`)):TALK_PRESETS[f.format]||null;
  const t={id:'preview',board:f.board,format:f.format,kind,question:f.question.trim()||'Your question shows here',sides,tags:f.tags,fans:0,takes:0,starter:{name:'You'},activityAt:Date.now()};
  return `<div class="talkPreviewCard" inert>${talkTopicRow(t)}</div>`;
}
function talkStartRefresh(){const el=document.getElementById('talkStartPreview');if(el)el.innerHTML=talkStartPreview()}
function talkStartHTML(){
  const f=TALK_DRAFT.start,b=TALK_BUSY?' disabled':'',comp=talkComp();
  const boards=(TALK_BOARDS[comp]||[]).length?TALK_BOARDS[comp]:Object.keys(TALK_BOARD_LABELS).map(board=>({board,tags:[]}));
  const tagsHere=(boards.find(x=>x.board===f.board)?.tags)||[];
  const hint=k=>TALK_PRESETS[k]?TALK_PRESETS[k].join(' · '):TALK_FORMAT_HINTS[k]||'';
  const fmt=k=>`<button type="button" class="talkFmtCard${f.format===k?' on':''}" aria-pressed="${f.format===k}" data-focus="fmt-${k}" onclick="talkStartFormat('${k}')"><b>${esc(TALK_FORMATS[k])}</b><small>${esc(hint(k))}</small></button>`;
  let answers='';
  if(f.format==='poll'){
    answers=`<div class="talkAttachRow">${f.sides.map((v,i)=>`<input class="talkInput" maxlength="${TALK_SIDE_MAX}" value="${esc(v)}" placeholder="Answer ${i+1}" aria-label="Answer ${i+1}" oninput="talkInput('start.sides.${i}',this.value);talkStartRefresh()">`).join('')}</div><div class="talkStartMore">${f.sides.length<4?`<button type="button" class="gamesTextLink" data-focus="add" onclick="TALK_DRAFT.start.sides.push('');talkRedraw()">Add an answer</button>`:''}${f.sides.length>2?`<button type="button" class="gamesTextLink" data-focus="drop" onclick="TALK_DRAFT.start.sides.pop();talkRedraw()">Remove the last answer</button>`:''}</div>`;
  }else if(f.format==='h2h'){
    answers=`<div class="talkAttachRow">${[0,1].map(i=>`<input class="talkInput" list="talkTeams" value="${esc(f.sides[i]||'')}" placeholder="Team ${i+1}" aria-label="Team ${i+1}" oninput="talkInput('start.sides.${i}',this.value);talkStartRefresh()">`).join('')}</div>${talkTeamList()}`;
  }
  const step=(n,title,body)=>`<section class="talkStep"><h3><span>${n}</span>${title}</h3>${body}</section>`;
  return `<div class="talkModalBack" onclick="if(event.target===this)talkStartOpen(false)"><section class="talkModal" role="dialog" aria-modal="true" aria-labelledby="talkStartTitle">
    <header class="talkModalHead"><h2 id="talkStartTitle">Start a topic</h2><button type="button" class="talkModalClose" aria-label="Close" onclick="talkStartOpen(false)">&times;</button></header>
    <div class="talkModalBody"><div class="talkModalForm">
      ${step(1,'Your question or statement',`<input id="talkStartQ" class="talkInput" maxlength="${TALK_QUESTION_MAX}" value="${esc(f.question)}" placeholder="The SEC gets preferential treatment in the playoff rankings." aria-label="Your question or statement" oninput="talkInput('start.question',this.value,'talkQCount',${TALK_QUESTION_MAX});talkStartRefresh()"><small id="talkQCount" class="talkCount">${f.question.length} / ${TALK_QUESTION_MAX}</small>`)}
      ${step(2,'How fans answer',`<div class="talkFmtGrid">${Object.keys(TALK_FORMATS).map(fmt).join('')}</div>${answers}`)}
      ${step(3,'Where it goes',`<select class="talkInput" aria-label="Category" onchange="talkStartBoard(this.value)">${boards.map(x=>`<option value="${x.board}"${f.board===x.board?' selected':''}>${esc(talkBoardLabel(x.board))}</option>`).join('')}</select>${tagsHere.length?`<p class="talkStepSub">Tags, up to three</p><div class="talkChips">${tagsHere.map(tag=>`<button type="button" class="talkChip${f.tags.includes(tag)?' on':''}" aria-pressed="${f.tags.includes(tag)}" data-t="${esc(tag)}" data-focus="tag-${esc(tag)}" onclick="talkStartTag(this.dataset.t)">${esc(tag)}</button>`).join('')}</div>`:''}`)}
    </div><aside class="talkModalPreview"><h3>How fans will see it</h3><div id="talkStartPreview">${talkStartPreview()}</div></aside></div>
    <footer class="talkModalFoot">${TALK_ERR?`<p class="talkErr" role="alert">${esc(TALK_ERR)}</p>`:'<span>Your first three topics are reviewed before they go up.</span>'}<span class="talkActs"><button type="button" class="talkAct quiet" onclick="talkStartOpen(false)">Cancel</button><button type="button" class="talkBtn"${b} onclick="talkStart()">${TALK_BUSY?'Sending…':'Start the topic'}</button></span></footer>
  </section></div>`;
}
function talkQueueHTML(){
  if(!talkIsFounder()||!TALK_QUEUE)return '';
  const q=TALK_QUEUE;
  const topics=(q.topics||[]).map(t=>`<li><span><b>${esc(t.question)}</b><small>${esc(TALK_FORMATS[t.format]||'')} · ${esc(t.comp==='ncaam'?'Basketball':'Football')} · ${(t.sides||[]).map(esc).join(' · ')} · by ${esc(t.starter?.name||'')}</small></span><span class="talkActs"><button type="button" class="talkAct on" onclick="talkModerate('approve-topic','${esc(t.id)}')">Approve</button><button type="button" class="talkAct quiet" onclick="talkModerate('remove-topic','${esc(t.id)}')">Remove</button></span></li>`).join('');
  const takes=(q.takes||[]).map(t=>`<li><span><b>${esc(t.body.length>120?t.body.slice(0,117)+'...':t.body)}</b><small>${esc(t.author?.name||'')} · ${t.reports} report${t.reports===1?'':'s'} · ${esc(t.question)}</small></span><span class="talkActs"><button type="button" class="talkAct on" onclick="talkModerate('restore-take','${esc(t.id)}')">Restore</button><button type="button" class="talkAct quiet" onclick="talkModerate('remove-take','${esc(t.id)}')">Remove</button></span></li>`).join('');
  const chat=(q.chat||[]).map(t=>`<li><span><b>${esc(t.body)}</b><small>${esc(t.author?.name||'')} · ${t.reports} report${t.reports===1?'':'s'} · Lounge chat</small></span><span class="talkActs"><button type="button" class="talkAct on" onclick="talkModerate('restore-chat','${esc(t.id)}')">Restore</button><button type="button" class="talkAct quiet" onclick="talkModerate('remove-chat','${esc(t.id)}')">Remove</button></span></li>`).join('');
  // Writers stopped by strikes or by hand; letting one write again clears their strikes.
  const stopped=(q.stopped||[]).map(w=>`<li><span><b>${esc(w.who?.name||'A fan')}</b><small>${w.severe?'Stopped at once: severe':`${w.strikes} strike${w.strikes===1?'':'s'}`}${w.at?` · ${talkAgo(w.at)}`:''}</small></span><span class="talkActs"><button type="button" class="talkAct" onclick="if(confirm('Let this fan write again? Their strikes reset.'))talkModerate('unblock-writer','${esc(w.pid)}')">Let them write</button></span></li>`).join('');
  return `<section class="commBox"><div class="commHead"><h2>Review</h2></div>${topics||takes||chat?`<ul class="talkQueue">${topics}${takes}${chat}</ul>`:'<div class="empty">Nothing waiting.</div>'}${stopped?`<p class="talkStepSub">Stopped writers</p><ul class="talkQueue">${stopped}</ul>`:''}</section>`;
}
function talkOpenAll(button){
  const body=document.createElement('div');body.innerHTML=TALK_ALL?.()||'';
  body.addEventListener('click',e=>{if(e.target.closest('button,a'))rsCloseAll()},true);
  rsShowDialog('Happening now',[body],button);
}
function talkNowHTML(){
  const comp=talkComp(),feed=TALK_FEED[comp];
  if(feed===undefined)return `<div class="empty">Loading…</div>`;
  const items=[
    ...(feed||[]).map(it=>{
      const open=`<button type="button" class="gamesTextLink" onclick="talkOpen('${esc(it.topicId)}')">${esc(it.question)}</button>`;
      if(it.kind==='topic')return {at:it.at,html:`<li><span>${talkWho(it)} started ${open}</span><small>${talkAgo(it.at)}</small></li>`};
      if(it.kind==='changed')return {at:it.at,html:`<li><span>A fan changed their mind on ${open} after a take by ${talkWho(it.by)}</span><small>${talkAgo(it.at)}</small></li>`};
      const side=talkSideLabel({kind:it.topicKind,sides:it.sides},it.side);
      return {at:it.at,html:`<li><span>${talkWho(it)} ${it.kind==='reply'?'replied in':side?`argued for <b>${esc(side)}</b> in`:'weighed in on'} ${open}<q>${esc(talkSaid(it,'excerpt'))}</q></span><small>${talkAgo(it.at)}</small></li>`};
    }),
  ].filter(Boolean).sort((a,b)=>b.at-a.at);
  // Ten here, thirty in the window: the page keeps its length (owner, 2026-12-27).
  const list=n=>`<ul class="talkNow">${items.slice(0,n).map(x=>x.html).join('')}</ul>`;
  TALK_ALL=()=>list(30);
  return items.length?`${list(10)}${items.length>10?`<button type="button" class="gamesTextLink" aria-haspopup="dialog" onclick="talkOpenAll(this)">Show more</button>`:''}`:`<div class="empty">Quiet so far this week.</div>`;
}
function talkFanCodeHTML(){
  return `<details class="scMethod talkHow"><summary>Fan code <span aria-hidden="true">ⓘ</span></summary><div><p>Argue the point, not the person. Rivalry is fun; hate is not.</p><p>No attacks on players' families or private lives, no links, no selling.</p><p>A Fair point counts toward ranking only when it comes from a fan who answered differently, so the best takes are the ones the other side respects.</p><p>How each fanbase answered is grouped by the favourite team on each profile and shows only once ${TALK_FANBASE_MIN} fans of a conference have answered.</p><p>Three reports hide a take until it is reviewed.</p><p>Swearing in takes and replies is starred out unless you turn the censor off in your account menu. Crude or sexual words are refused and count as a strike; three strikes and you can no longer write in Talk or the Lounge. Slurs, hate, extremist slogans, telling someone to harm themselves or anything sexual about children are always blocked and stop you at once. Stopped, you can still read and answer.</p></div></details>`;
}

// ---- the page
function renderTalk(fromFetch){
  const host=$('#view-talk');if(!host)return;
  const comp=talkComp();
  if(!fromFetch){talkLoad();if(TALK_TOPIC&&!TALK_T&&!TALK_LOADING)talkOpen(TALK_TOPIC)}
  const list=TALK_TOPICS[comp],mine=talkMine();
  const counts={};(list||[]).forEach(t=>{counts[t.board]=(counts[t.board]||0)+1});
  const railItem=(k,l,n)=>`<button type="button" class="talkRailBtn${TALK_BOARD===k?' on':''}" aria-pressed="${TALK_BOARD===k}" onclick="talkBoardSet('${k}')"><span>${esc(l)}</span><small>${n}</small></button>`;
  const savedN=mine?.saved?.size||0;
  const boards=[['all','Everything',(list||[]).length],...Object.keys(TALK_BOARD_LABELS).filter(k=>counts[k]||k===TALK_BOARD).map(k=>[k,talkBoardLabel(k),counts[k]||0]),...(savedN?[['saved','Saved',savedN]]:[])];
  // A phone picks from a menu: ten categories in a row ran off the screen (owner, 2026-12-28).
  const rail=`<nav class="talkRail" aria-label="Talk categories">${boards.map(b=>railItem(...b)).join('')}</nav><select class="talkInput talkRailPick" aria-label="Talk category" onchange="talkBoardSet(this.value)">${boards.map(([k,l,n])=>`<option value="${k}"${TALK_BOARD===k?' selected':''}>${esc(l)} (${n})</option>`).join('')}</select>`;
  let h=`<div class="vhead">Talk${typeof ACCOUNTS_BETA_TAG==='string'?ACCOUNTS_BETA_TAG:''}</div><div class="talkLayout">${rail}<section class="talkMain">`;
  if(!LEADERBOARD_URL)h+=`<div class="empty">Talk is unavailable right now.</div>`;
  else if(TALK_TOPIC)h+=talkTopicHTML();
  else if(TALK_QUICK)h+=talkQuickHTML();
  else{
    const tab=(k,l)=>`<button type="button" class="lbTab${TALK_SORT===k?' on':''}" aria-pressed="${TALK_SORT===k}" onclick="talkSortSet('${k}')">${l}</button>`;
    h+=`<div class="talkStartBar"><span>Got a debate? Start it. Most topics here come from fans.</span><button type="button" class="talkBtn" onclick="talkStartOpen(true)">Start a topic</button></div>`;
    h+=`<div class="commHead"><h2>Topics</h2><div class="lbTabs">${tab('active','Active')}${tab('popular','Popular')}${tab('new','New')}${tab('fans','From fans')}${tab('open','Unanswered')}</div></div>`;
    if(TALK_ERR&&!TALK_STARTING)h+=`<p class="talkErr" role="alert">${esc(TALK_ERR)}</p>`;
    if(list===undefined||list===null)h+=`<div class="empty">Loading…</div>`;
    else if(list===false)h+=`<div class="empty">Talk could not load.<br><button type="button" class="gamesTextLink" onclick="talkLoad(true)">Try again</button></div>`;
    else{
      let shown=list.filter(t=>TALK_BOARD==='all'||(TALK_BOARD==='saved'?mine?.saved?.has(t.id):t.board===TALK_BOARD));
      const tags=[...new Set(shown.flatMap(t=>t.tags||[]))].sort();
      if(TALK_TAG)shown=shown.filter(t=>(t.tags||[]).includes(TALK_TAG));
      if(TALK_SORT==='open')shown=shown.filter(t=>t.kind==='open'||mine?.stances?.[t.id]==null);
      if(TALK_SORT==='fans')shown=shown.filter(t=>t.starter);
      shown=shown.slice().sort(TALK_SORT==='new'?(a,b)=>b.createdAt-a.createdAt:TALK_SORT==='popular'?(a,b)=>(b.week||0)-(a.week||0)||(b.fans||0)-(a.fans||0)||b.activityAt-a.activityAt:(a,b)=>b.activityAt-a.activityAt);
      // One dropdown instead of a wall of tag chips (owner, 2026-12-17).
      if(tags.length>1)h+=`<label class="talkTagPick"><span>Tag</span><select class="talkInput" onchange="TALK_TAG=this.value;talkRedraw()"><option value="">All tags</option>${tags.map(x=>`<option value="${esc(x)}"${TALK_TAG===x?' selected':''}>${esc(x)}</option>`).join('')}</select>${TALK_TAG?`<button type="button" class="gamesTextLink" onclick="TALK_TAG='';talkRedraw()">Clear</button>`:''}</label>`;
      h+=shown.length?`<div class="talkList">${shown.map(talkTopicRow).join('')}</div>`:`<div class="empty">${TALK_SORT==='open'?"You've answered everything here.":TALK_SORT==='fans'?'No fan topics here yet. Be the first.':'Nothing here yet. Start a topic.'}</div>`;
    }
  }
  h+=`</section><aside class="talkSide">`;
  const left=(list||[]).filter(t=>t.kind==='sides'&&mine?.stances?.[t.id]==null).length;
  h+=`<section class="commBox"><div class="commHead"><h2>Quick fire</h2>${list?`<span>${left} to answer</span>`:''}</div><p class="talkSideText">Ten debates, one tap each. See how the room and every fanbase answered.</p><button type="button" class="talkBtn wide"${left?'':' disabled'} onclick="talkQuickStart()">Ten in two minutes</button></section>`;
  h+=`<section class="commBox"><div class="commHead"><h2>Happening now</h2><span>This week</span></div>${talkNowHTML()}</section>`;
  h+=`<section class="commBox"><div class="commHead"><h2>Your voice</h2></div><p class="talkSideText">Start a topic on anything in the sport: the best team, the best run, history, the playoff, a coach.</p>${talkFanCodeHTML()}</section>`;
  h+=talkQueueHTML();
  h+=`</aside></div>`;
  if(TALK_STARTING&&LEADERBOARD_URL)h+=talkStartHTML();
  // A redraw inside the window keeps its scroll and the control in use.
  const keep=host.querySelector('.talkModalBody')?.scrollTop||0,act=document.activeElement?.dataset?.focus||'';
  host.innerHTML=h;
  if(TALK_STARTING){
    const body=host.querySelector('.talkModalBody');if(body)body.scrollTop=keep;
    const el=(act&&[...host.querySelectorAll('.talkModal [data-focus]')].find(x=>x.dataset.focus===act))||(TALK_START_FOCUS?host.querySelector('#talkStartQ'):null);
    TALK_START_FOCUS=false;el?.focus({preventScroll:true});
  }
  if(VIEW==='talk'&&typeof tagPageHead==='function')tagPageHead();
}
// This bundle loads after the first view is painted (like Learn), so a visit
// that opens straight on Talk is drawn as soon as it arrives.
if(typeof VIEW!=='undefined'&&VIEW==='talk'){try{renderTalk();if(typeof renderViewChrome==='function')renderViewChrome()}catch(e){console.error('Talk failed to draw',e)}}
