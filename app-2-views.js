function btmGrade(){ // fold finished results into the record
  const db=btmLoad();db.picks=db.picks||{};let changed=false;
  (DATA.matches||[]).forEach(m=>{const p=db.picks[m.id];
    if(p&&!p.result&&m.status==='FINISHED'&&m.score){
      const side=x=>x?.home>x?.away?'h':x?.home<x?.away?'a':'d';
      // Community and model picks follow the team that ultimately advanced;
      // the market benchmark continues to use its regulation settlement.
      const res=['h','a','d'].includes(m.score.winner)?m.score.winner:side(m.score);
      const marketRes=side((m.score.reg&&m.score.reg.home!=null)?m.score.reg:m.score);
      p.result=res;p.you_hit=(p.pick===res);
      p.model_hit=(p.modelPick===res);p.market_hit=(p.marketPick===marketRes);changed=true;}});
  // The board only holds the current slate, so a pick whose game has rolled
  // off it was never graded. Settle those from the season's results by team
  // names, taking the first finished meeting on or after the day of the pick.
  const results=(typeof MATCHDAY_TRDLAB_RESULTS!=='undefined'&&MATCHDAY_TRDLAB_RESULTS)||[];
  const same=(a,b)=>typeof bbNameMatches==='function'?bbNameMatches(a||'',b||''):String(a)===String(b);
  if(results.length)Object.values(db.picks).forEach(p=>{
    if(p.result||!p.home||!p.away)return;
    const since=p.ts?new Date(p.ts-864e5).toISOString().slice(0,10):'';
    const game=results.filter(r=>String(r.played_on||'')>=since&&r.home_score!=null&&r.away_score!=null
      &&((same(r.home,p.home)&&same(r.away,p.away))||(same(r.home,p.away)&&same(r.away,p.home))))
      .sort((a,b)=>String(a.played_on).localeCompare(String(b.played_on)))[0];
    if(!game||Number(game.home_score)===Number(game.away_score))return;
    const winner=Number(game.home_score)>Number(game.away_score)?game.home:game.away;
    const res=same(winner,p.home)?'h':same(winner,p.away)?'a':null;if(!res)return;
    p.result=res;p.you_hit=(p.pick===res);p.model_hit=(p.modelPick===res);p.market_hit=(p.marketPick===res);changed=true;
  });
  if(changed){btmSave(db);pushScore();}return db;
}
function btmStats(db){
  const g=Object.values(db.picks||{}).filter(p=>p.result);
  const paired=g.filter(p=>p.modelPick);
  const you=g.filter(p=>p.you_hit).length, model=paired.filter(p=>p.model_hit).length;
  const beat=paired.filter(p=>p.you_hit&&!p.model_hit).length; // you right, model wrong
  // current streak (most recent graded backwards)
  const chron=g.slice().sort((a,b)=>b.ts-a.ts);let streak=0;
  for(const p of chron){if(p.you_hit)streak++;else break;}
  return {n:g.length,you,model,modelN:paired.length,beat,streak,
    pending:Object.values(db.picks||{}).filter(p=>!p.result).length};
}
function communityModelPctLabel(v){const n=Number(v);return v==null||!Number.isFinite(n)?'—':Math.max(0,Math.min(99.9,n)).toFixed(1)+'%'}
function communityPickProbs(m){
  const read=typeof trdlabReadFor==='function'?trdlabReadFor(m):m.trdlab_pick;
  const sides=read?.sides||[];
  // Match by team identity first: the fixture can be shown in the reverse
  // orientation from the model handoff, making is_home misleading here.
  const home=sides.find(s=>bbNameMatches(s.selection,m.home?.name))||sides.find(s=>s.is_home===true);
  const away=sides.find(s=>bbNameMatches(s.selection,m.away?.name))||sides.find(s=>s.is_home===false);
  if(home?.model_pct!=null&&away?.model_pct!=null)return {h:+home.model_pct,d:0,a:+away.model_pct,source:'trdlab',read};
  // Some picks carry no per-side breakdown, only the pick and its chance; the
  // other side is the remainder, so the row still shows the model's call.
  const pct=Number(read?.model_pct);
  if(read&&Number.isFinite(pct)&&read.pick_name){
    const homePick=bbNameMatches(read.pick_name,m.home?.name);
    return {h:homePick?pct:100-pct,d:0,a:homePick?100-pct:pct,source:'trdlab',read};
  }
  return {h:null,d:null,a:null,source:'none',read:null};
}
function btmAnalytics(db){
  const g=Object.values(db.picks||{}).filter(p=>p.result);
  if(g.length<3)return null;
  const rate=a=>a.length?Math.round(a.filter(p=>p.you_hit).length/a.length*100):null;
  // favorites vs underdogs (was your pick the market underdog?)
  const dog=g.filter(p=>p.marketPick&&p.pick!==p.marketPick);
  const fav=g.filter(p=>p.marketPick&&p.pick===p.marketPick);
  // when you disagreed with the model
  const split=g.filter(p=>p.modelPick&&p.pick!==p.modelPick);
  const withm=g.filter(p=>p.modelPick&&p.pick===p.modelPick);
  // by competition
  const byComp={};g.forEach(p=>{const c=p.comp||'—';(byComp[c]=byComp[c]||[]).push(p);});
  const comps=Object.entries(byComp).filter(([c,a])=>a.length>=3)
    .map(([c,a])=>({comp:c,n:a.length,pct:rate(a)})).sort((x,y)=>y.pct-x.pct);
  return {favPct:rate(fav),favN:fav.length,dogPct:rate(dog),dogN:dog.length,
    splitPct:rate(split),splitN:split.length,withPct:rate(withm),withN:withm.length,comps};
}
function btmSeason(db){
  // 4-week rolling seasons since first pick; returns {label, record} for current season + archive
  const g=Object.values(db.picks||{}).filter(p=>p.result).sort((a,b)=>a.ts-b.ts);
  if(!g.length)return null;
  const WEEK=6048e5, LEN=4*WEEK, start=g[0].ts;
  const seasons={};
  g.forEach(p=>{const idx=Math.floor((p.ts-start)/LEN);(seasons[idx]=seasons[idx]||[]).push(p);});
  const now=Math.floor((Date.now()-start)/LEN);
  const rows=Object.entries(seasons).map(([i,a])=>({n:+i,you:a.filter(p=>p.you_hit).length,
    model:a.filter(p=>p.model_hit).length,total:a.length,current:+i===now}));
  return rows.sort((a,b)=>b.n-a.n);
}
// Signed out, a handle belongs to one browser and dies with its storage.
// Signed in, it belongs to an account, so the record follows the person to a
// new browser or a second device.
function renderAccountRow(){
  const providerLabel={google:'Google',github:'GitHub'};
  // Signing out and deleting live in Edit profile and the person-icon menu
  // (owner, 2026-12-22), so a signed-in player sees nothing here.
  if(ACCOUNT.signedIn)return '';
  const buttons=(AUTH_PROVIDERS.length?AUTH_PROVIDERS:[]).map(p=>
    `<button class="btmbtn" onclick="signIn('${esc(p)}')">Continue with ${esc(providerLabel[p]||p)}</button>`).join('');
  const note=SIGNIN_ERROR?`<span class="acctErr">${esc(SIGNIN_ERROR)}</span>`:'';
  if(!buttons)return note?`<div class="acctRow">${note}</div>`:'';
  return `<div class="acctRow"><span class="acctState">Playing as a guest — clearing this browser loses your record. To recover scores on another device or after clearing your browser, sign in with Google, then use that same account to return.</span>
    <span class="acctBtns">${buttons}</span>${note}</div>`;
}
// Community answers one question: what are other Matchday users picking?
// Model performance lives on Scorecard, rankings on Rankings, analysis on
// Games -- so this page is three light sections and no dashboards:
//   1. Community picks  -- the week's games, the community split beside the
//      model, and your own pick. Picks are a draft until "Submit picks".
//   2. Leaderboard      -- This week | Season, W-L only.
//   3. Recent activity  -- who picked what, and yesterday's records.
let COMM_ALL=false,COMM_FLASH='',COMM_OPEN='',COMM_CONSENSUS={},COMM_ACTIVITY=null,COMM_FETCHED='',COMM_FRESH=false;
function btmDraft(){try{return JSON.parse(localStorage.getItem('matchday.btmDraft')||'{}')||{}}catch(e){return {}}}
function btmDraftSave(d){try{localStorage.setItem('matchday.btmDraft',JSON.stringify(d))}catch(e){}}
// Tapping the team you already submitted is not a change: it clears any
// pending switch instead of drafting a no-op that Submit then refuses.
function draftPick(id,side){
  const d=btmDraft(),saved=(typeof btmLoad==='function'?btmLoad():{}).picks?.[id]?.pick;
  if(d[id]===side||saved===side){delete d[id];if(saved===side)COMM_FLASH='';}
  else d[id]=side;
  btmDraftSave(d);renderCommunity();
}
function pickBtm(id,side){draftPick(id,side)}
function clearDraft(){btmDraftSave({});renderCommunity()}
function toggleCommGame(id){COMM_OPEN=COMM_OPEN===id?'':id;renderCommunity()}
let COMM_SUBMITTING=false;
// One pick at a time, and a pick only counts once the server has it. A pick
// the server did not take goes back to the draft (and the local copy back to
// what it was), so it can be submitted again rather than shown as locked.
/* Pick 'Em and the bracket challenge are for fans 13 and older (legal.html
   #community). Asked once per browser before the first pick or bracket is
   sent; closing the window without answering sends nothing. */
function ageConfirmed(){try{return localStorage.getItem('matchday.age13')==='1'}catch(e){return false}}
function confirmAge13(){
  if(ageConfirmed())return Promise.resolve(true);
  return new Promise(resolve=>{
    let settled=false;const done=ok=>{if(settled)return;settled=true;obs.disconnect();resolve(ok)};
    const wrap=document.createElement('div');wrap.className='ageGate';
    wrap.innerHTML=`<p>Pick 'Em is a free fan game for people <b>13 or older</b>. There is no entry fee and no prize.</p>`
      +`<p>By continuing you confirm you are 13 or older and agree to the <a href="legal.html#community" target="_blank" rel="noopener">terms of use</a>.</p>`
      +`<div class="ageGateBtns"><button type="button" class="btmbtn ageYes">I'm 13 or older</button><button type="button" class="btmbtn ageNo">Not now</button></div>`;
    wrap.querySelector('.ageYes').onclick=()=>{try{localStorage.setItem('matchday.age13','1')}catch(e){}done(true);rsCloseAll()};
    wrap.querySelector('.ageNo').onclick=()=>{done(false);rsCloseAll()};
    rsShowDialog('Before your first pick',[wrap],document.activeElement);
    const dlg=document.getElementById('rsAllDialog');
    const obs=new MutationObserver(()=>{if(dlg.hidden)done(false)});
    obs.observe(dlg,{attributes:true,attributeFilter:['hidden']});
  });
}
/* What signing in means, said before Google opens: what is saved, what is
   public, how to leave (legal.html#google). Asked once per browser; agreeing
   also answers the age question above. Closing it signs nobody in. */
function confirmSignIn(provider){
  try{if(localStorage.getItem('matchday.signinAgreed')==='1')return Promise.resolve(true)}catch(e){}
  const label=provider==='github'?'GitHub':'Google';
  return new Promise(resolve=>{
    let settled=false;const done=ok=>{if(settled)return;settled=true;obs.disconnect();resolve(ok)};
    const wrap=document.createElement('div');wrap.className='ageGate';
    wrap.innerHTML=`<p>A free account keeps your profile and picks on any device you sign in to.</p>`
      +`<ul><li><b>What we get from ${label}:</b> an ID number. Not your name, email, contacts or password.</li>`
      +`<li><b>What we save:</b> your profile, picks, bracket, and what you do in Talk and the Lounge.</li>`
      +`<li><b>What others see:</b> your display name, profile, picks, takes and chat messages.</li>`
      +`<li><b>Leaving:</b> delete your account any time from the person icon.</li></ul>`
      +`<p>By continuing you confirm you are <b>13 or older</b> and agree to the <a href="legal.html#terms" target="_blank" rel="noopener">terms of use</a> and <a href="legal.html#google" target="_blank" rel="noopener">privacy notice</a>.</p>`
      +`<div class="ageGateBtns"><button type="button" class="btmbtn ageYes">Agree and continue</button><button type="button" class="btmbtn ageNo">Not now</button></div>`;
    wrap.querySelector('.ageYes').onclick=()=>{try{localStorage.setItem('matchday.signinAgreed','1');localStorage.setItem('matchday.age13','1')}catch(e){}done(true);rsCloseAll()};
    wrap.querySelector('.ageNo').onclick=()=>{done(false);rsCloseAll()};
    rsShowDialog('Before you sign in',[wrap],document.activeElement);
    const dlg=document.getElementById('rsAllDialog');
    const obs=new MutationObserver(()=>{if(dlg.hidden)done(false)});
    obs.observe(dlg,{attributes:true,attributeFilter:['hidden']});
  });
}
/* Pick a winner inside the game window (1226D): the same pick as Pick 'Em,
   sent on the tap. The other team can be tapped until kickoff. Fan counts show
   only once this browser has a pick, so they cannot steer it, and are read only
   then: a visitor who came to read never wakes the database. */
let GAME_PICK_SENDING='',GAME_PICK_ERROR='';
function gamePickMatch(id){return BYID[id]||(DATA.matches||[]).find(x=>String(x.id)===String(id))}
function gamePickButtons(m){
  const id=String(m.id),open=isCommunityPickOpen(m),pick=(btmLoad().picks||{})[id]?.pick;
  if(!open&&!pick)return '';
  const sending=GAME_PICK_SENDING===id,count=COMM_CONSENSUS[id],known=!sending&&pick&&count&&count[pick]>0;
  const letters=[teamLetters(m.home.name),teamLetters(m.away.name)],same=letters[0]===letters[1];
  const btn=(side,name,short)=>{
    const on=pick===side,n=known?Number(count[side])||0:null,fans=n==null?'':`${n} fan${n===1?'':'s'}`,lead=on?'✓ ':pick?'':'Pick ';
    const label=`${on?'Your pick: ':'Pick '}${name}${fans?`, ${fans}`:''}`;
    return `<button type="button" class="gamePickBtn${on?' on':''}" data-side="${side}" aria-pressed="${on}" aria-label="${esc(label)}"${open?'':' disabled'} onclick="pickInGame('${esc(id)}','${side}')"><span class="gamePickFull">${lead}${esc(name)}</span><span class="gamePickShort">${lead}${esc(same?name:short)}</span>${fans?`<small>${fans}</small>`:''}</button>`;
  };
  return btn('h',m.home.name,letters[0])+btn('a',m.away.name,letters[1])+`<p class="gamePickNote" role="status">${GAME_PICK_ERROR===id?'Your pick was not saved. Tap a team to try again.':''}</p>`;
}
function gamePickHTML(m){
  if(!m||m.status!=='UPCOMING')return '';
  const buttons=gamePickButtons(m);if(!buttons)return '';
  if((btmLoad().picks||{})[m.id])setTimeout(()=>gamePickCounts(m),0);
  return `<div class="gamePick" data-game="${esc(String(m.id))}" role="group" aria-label="Your pick">${buttons}</div>`;
}
/* Ways out of the game window (Build 1227Y, the owner's pick B): each team's
   page, what decides the game in one tap, and the home conference's room.
   Nothing here asks the server until the fan taps: an answer already given is
   remembered in this browser. The answers match GAME_SIDES in api/_debates.js. */
const GAME_ASK_SIDES={ncaaf:['Quarterback play','Run game','Turnovers','Defense'],ncaam:['Shooting','Rebounds','Turnovers','Defense']};
let GAME_ASK={id:'',busy:false,error:'',split:null};
function gameAskMine(){try{return JSON.parse(localStorage.getItem('matchday.gameAsk')||'{}')||{}}catch(e){return {}}}
function gameAskKeep(id,topic,side){
  try{const all=Object.entries({...gameAskMine(),[id]:[topic,side]}).slice(-80);localStorage.setItem('matchday.gameAsk',JSON.stringify(Object.fromEntries(all)))}catch(e){}
}
function gameRoomGroup(m){return [m.home,m.away].map(t=>String(t?.group||'')).find(g=>g&&!/^(none|fbs|fcs)$|independent/i.test(g))||''}
function gameTeamsKnown(m){return [m.home,m.away].every(t=>t?.name&&!/^(tbd|tba|winner|loser)\b/i.test(t.name))}
// The game's own page with its fans: while it is on, and the day before it.
function gameWatchOpen(m){const at=kickMs(m)-Date.now(),s=liveScore(m);return !!window.MATCHDAY_LOUNGE_ENABLED&&!!watchSport(String(m?.id))&&(s?!s.final:m?.status==='UPCOMING'&&at>0&&at<864e5&&gameTeamsKnown(m))}
function gameWatchGo(id){closeMatchModal();setWatchGame(id);setView('watch')}
function gameLinksHTML(m){
  const live=!!liveScore(m)&&!liveScore(m).final,soon=m?.status==='UPCOMING'&&kickMs(m)>Date.now()&&gameTeamsKnown(m);
  const room=!!window.MATCHDAY_LOUNGE_ENABLED&&(live||soon);
  if(!room&&!soon)return '';
  return `<section class="gameLinks" data-game="${esc(String(m.id))}" aria-label="Fans of this game">${gameLinksInner(m,soon,room)}</section>`;
}
function gameLinksInner(m,ask,room){
  const id=String(m.id),comp=String(m._comp||DATA.comp_key||'').toLowerCase(),sides=GAME_ASK_SIDES[comp]||[],mine=gameAskMine()[id],open=GAME_ASK.id===id;
  const group=gameRoomGroup(m),go='<span aria-hidden="true">\u2192</span>';
  const watch=gameWatchOpen(m);
  let h='';
  if(ask)h+=`<button type="button" class="gameLink" aria-expanded="${open}" onclick="gameAskToggle('${esc(id)}')"><i class="gameLinkAsk" aria-hidden="true">?</i><span><b>What decides this game?</b><small>${mine?`You said ${esc(sides[mine[1]]||'')}`:'One tap, then see what fans said'}</small></span><em>${open?'Close':`${mine?'Results':'Answer'} ${go}`}</em></button>`;
  if(watch)h+=`<button type="button" class="gameLink" onclick="gameWatchGo('${esc(id)}')"><i class="gameLinkWatch" aria-hidden="true">\u25b6</i><span><b>Watch Party</b><small>Follow this game with other fans</small></span><em>Open ${go}</em></button>`;
  if(room&&!(watch&&ask))h+=`<button type="button" class="gameLink" onclick="gameRoomGo('${esc(id)}')"><i class="gameLinkRoom" aria-hidden="true"></i><span><b>Meet in the ${group?`${esc(group)} room`:'Lounge'}</b><small>Hang out with ${group?`${esc(group)} fans`:'other fans'}</small></span><em>Go ${go}</em></button>`;
  if(ask&&open){
    const s=GAME_ASK.split,err=GAME_ASK.error?`<p class="gameAskErr" role="alert">${esc(GAME_ASK.error)}</p>`:'';
    h+=`<div class="gameAsk">`+(mine?(s?`${talkBarsHTML(sides,s.counts||[],s.n||0,mine[1])}<div class="gameAskFoot"><span role="status">${s.n} fan${s.n===1?'':'s'} answered</span><button type="button" class="gamesTextLink" onclick="gameAskOpen('${esc(id)}')">Add your take ${go}</button></div>`:GAME_ASK.error?'':'<p class="gameAskWait" role="status">Loading\u2026</p>')
      :`<div class="gameAskOpts" role="group" aria-label="What decides this game?">${sides.map((x,i)=>`<button type="button" class="gamePickBtn"${GAME_ASK.busy?' disabled':''} onclick="gameAskVote('${esc(id)}',${i})">${esc(x)}</button>`).join('')}</div>`)+err+`</div>`;
  }
  return h;
}
function paintGameLinks(id,focus){
  const box=[...document.querySelectorAll('#matchModal.show .gameLinks')].find(x=>x.dataset.game===String(id)),m=gamePickMatch(id);if(!box||!m)return;
  const next=document.createElement('div');next.innerHTML=gameLinksHTML(m);box.replaceWith(...next.children);
  if(focus)document.querySelector(`#matchModal.show .gameLinks ${focus}`)?.focus({preventScroll:true});
}
async function gameAskToggle(id){
  const mine=gameAskMine()[id];
  if(GAME_ASK.id===id){GAME_ASK.id='';return paintGameLinks(id,'.gameLink')}
  GAME_ASK={id,busy:false,error:'',split:null};paintGameLinks(id,'.gameLink');
  if(!mine)return;
  const d=await lbPost('debate-topic',{deviceId:deviceId(),handle:guestHandle(),topicId:mine[0]});
  if(GAME_ASK.id!==id)return;
  if(d?.ok&&d.split)GAME_ASK.split=d.split;else GAME_ASK.error='The answers could not load. Try again in a moment.';
  paintGameLinks(id);
}
async function gameAskVote(id,side){
  const m=gamePickMatch(id);if(!m||GAME_ASK.busy)return;
  GAME_ASK.busy=true;GAME_ASK.error='';paintGameLinks(id);
  const d=await lbPost('debate-stance',{deviceId:deviceId(),handle:guestHandle(),comp:String(m._comp||DATA.comp_key||'').toLowerCase(),matchId:id,side:String(side),light:true});
  if(d?.ok){gameAskKeep(id,d.topicId,side);if(typeof TALK_TOPICS_AT!=='undefined'){TALK_TOPICS_AT={};TALK_MINE_AT={}}}
  if(GAME_ASK.id!==id)return;
  GAME_ASK.busy=false;
  if(d?.ok)GAME_ASK.split=d.split;else GAME_ASK.error='Your answer was not saved. Tap one to try again.';
  paintGameLinks(id,d?.ok?'.gameAskFoot button':'.gameAskOpts button');
}
function gameAskOpen(id){const mine=gameAskMine()[id];if(!mine)return;closeMatchModal();talkOpen(mine[0])}
function gameTeamLinkHTML(team){return team?.name&&typeof teamsRated==='function'&&teamsRated(team.name)?`<button type="button" class="gameTeamLink" data-team="${esc(team.name)}" aria-label="${esc(team.name)} team page" onclick="closeMatchModal();openTeamPage(this.dataset.team)">Team page <span aria-hidden="true">\u2192</span></button>`:''}
// The Lounge keeps its room under this key and settles the conference's name.
function gameRoomGo(id){
  const m=gamePickMatch(id);if(!m)return;
  try{localStorage.setItem('matchday.lounge.room',gameRoomGroup(m))}catch(e){}
  closeMatchModal();window.MatchdayLounge?.go();setView('lounge');
}
// A game named somewhere else opens its window while the site still has it.
function gameNamed(x){
  if(!x?.home||!x?.away||x.comp&&String(x.comp).toLowerCase()!==String(DATA?.comp_key||'').toLowerCase())return null;
  const at=new Date(x.kickoff);return Number.isFinite(+at)?homeFindMatch({event_id:x.id,home:x.home,away:x.away,kickoff:at.toISOString()}):null;
}
function gameOpenHTML(x){
  const m=gameNamed(x);
  return m?`<button type="button" class="gameOpen" aria-label="${esc(`Open ${x.away} at ${x.home}`)}" onclick="openMatchModal('${esc(String(m.id))}')"></button>`:'';
}
function paintGamePick(id){
  homePickPaint(id);
  const box=[...document.querySelectorAll('#matchModal.show .gamePick')].find(x=>x.dataset.game===String(id)),m=gamePickMatch(id);if(!box||!m)return;
  const side=box.contains(document.activeElement)?document.activeElement.dataset.side:'';
  box.innerHTML=gamePickButtons(m);box.setAttribute('aria-busy',String(GAME_PICK_SENDING===String(id)));
  if(side)box.querySelector(`[data-side="${side}"]`)?.focus({preventScroll:true});
}
async function gamePickCounts(m,fresh=false){
  const c=await commFetch('consensus',String(m._comp||DATA.comp_key||'').toLowerCase(),fresh);if(!c)return;
  COMM_CONSENSUS=c.games||{};if(GAME_PICK_SENDING||COMM_SUBMITTING)return;
  commForgetStalePicks(COMM_CONSENSUS);paintGamePick(m.id);
}
async function pickInGame(id,side){
  id=String(id);const m=gamePickMatch(id);
  if(!m||GAME_PICK_SENDING||COMM_SUBMITTING||(btmLoad().picks||{})[id]?.pick===side)return;
  if(!await confirmAge13())return;
  if(GAME_PICK_SENDING||COMM_SUBMITTING)return;
  const before=btmLoad().picks?.[id]||null;GAME_PICK_ERROR='';
  // Kickoff can pass while the window is open: the buttons lock instead.
  if(!submitPick(id,side,false,false)){paintGamePick(id);return}
  GAME_PICK_SENDING=id;paintGamePick(id);
  let ok=false;
  try{ok=await lockGlobalPick(id,side,btmLoad().picks[id].comp)}catch(e){}finally{GAME_PICK_SENDING=''}
  if(ok){
    const d=btmDraft();if(d[id]){delete d[id];btmDraftSave(d)}
    COMM_FRESH=true;COMM_FETCHED='';if(typeof expireViews==='function')expireViews('community');
    if(VIEW==='community')renderCommunity(true);
  }else{
    const db=btmLoad();db.picks=db.picks||{};if(before)db.picks[id]=before;else delete db.picks[id];btmSave(db);GAME_PICK_ERROR=id;
  }
  paintGamePick(id);
  if(ok)gamePickCounts(m,true);
}
async function submitDraft(){
  const d=btmDraft(),ids=Object.keys(d);if(!ids.length||COMM_SUBMITTING)return;
  if(!await confirmAge13())return;
  if(!confirm(`Submit ${ids.length} pick${ids.length===1?'':'s'}? You can change a pick until kickoff; after that it is locked and graded.`))return;
  COMM_SUBMITTING=true;COMM_FLASH=`Submitting ${ids.length} pick${ids.length===1?'':'s'}…`;renderCommunity();
  let done=0,failed=0;const left={};
  try{
    for(const id of ids){
      const before=btmLoad().picks?.[id]||null;
      if(!submitPick(id,d[id],false,false)){
        const m=(DATA.matches||[]).find(x=>String(x.id)===String(id));
        if(m&&isCommunityPickOpen(m)&&btmLoad().picks?.[id]?.pick!==d[id])left[id]=d[id];
        continue;
      }
      const picked=btmLoad().picks[id];
      if(await lockGlobalPick(id,d[id],picked.comp)){done++;continue}
      failed++;left[id]=d[id];
      const db=btmLoad();if(before)db.picks[id]=before;else delete db.picks[id];btmSave(db);
    }
  }finally{COMM_SUBMITTING=false}
  btmDraftSave(left);
  // The feed and the split are edge-cached for up to three minutes, and the
  // redraw at the start of a submit fetched them mid-way: eight picks went
  // in and Recent activity kept showing the first three (2026-11-14). The
  // read after a submit goes past the cache.
  if(done)COMM_FRESH=true;
  COMM_FLASH=failed?`${done} of ${done+failed} picks submitted. ${failed===1?'1 did not go through; it is':`${failed} did not go through; they are`} still in your draft, so submit again.`
    :done?`${done} pick${done===1?'':'s'} submitted.`:'Nothing was submitted: those games have started or were already picked.';
  COMM_FETCHED='';renderCommunity();
}
async function commFetch(action,comp,fresh=false){
  if(!LEADERBOARD_URL)return null;
  // c=2: browsers that cached these URLs while the edge echoed a localhost
  // origin keep that copy for good -- Vercel's 304 carries no Allow-Origin, so
  // revalidation never replaces it. A new URL is a new cache entry.
  try{const r=await fetch(`${LEADERBOARD_URL}?action=${action}&comp=${encodeURIComponent(comp)}&c=2${fresh?`&t=${Date.now()}`:''}`,fresh?{cache:'no-store'}:undefined);const d=await r.json();return d.ok?d:null}catch(e){return null}
}
function commLoad(comp){
  if(COMM_SUBMITTING)return; // read once the picks are in, not half-way through
  // Startup draws this view on every page. Reading the community data there
  // woke the database for each visitor who only came to read (2026-12-22).
  if(VIEW!=='community')return;
  const stamp=comp+':'+Math.floor(Date.now()/60000);if(COMM_FETCHED===stamp&&!COMM_FRESH)return;COMM_FETCHED=stamp;
  const fresh=COMM_FRESH;COMM_FRESH=false;
  // A guest's picks used to reach the server's grader only when the browser
  // graded one itself, so a pick the browser settled earlier never counted on
  // the board. Sync on opening Pick 'Em (at most every ten minutes) first.
  // A browser with no account, profile or pick has nothing to sync.
  const known=authToken()||(typeof myProfileId==='function'&&myProfileId())||Object.keys(btmLoad().picks||{}).length;
  const synced=!known||COMM_SYNCED&&Date.now()-COMM_SYNCED<6e5?Promise.resolve():(COMM_SYNCED=Date.now(),pushScore().catch(()=>{}));
  synced.then(()=>Promise.all([commFetch('consensus',comp,fresh),commFetch('activity',comp,fresh),fetchLeaderboard(lbPeriod())])).then(([c,a,board])=>{
    COMM_CONSENSUS=c?.games||{};COMM_ACTIVITY=a?.items||[];COMM_BOARD=board;
    if(c&&c.ok)commForgetStalePicks(COMM_CONSENSUS);
    // A Pick 'Em view built before these arrived is out of date even if the
    // visitor has moved on, so it must not be reused on the way back.
    if(typeof expireViews==='function')expireViews('community');
    if(VIEW==='community')renderCommunity(true);
  });
}
let COMM_BOARD=null,COMM_SYNCED=0;
/* The browser keeps its own copy of each submitted pick. If the server has no
   pick on that side for a still-open game, the local copy is stale (the pick
   never reached the server, or the server's picks were cleared) and it is
   forgotten, so the game can be picked again. Only after a successful server
   reply, and never for a pick under five minutes old: the server's counts are
   cached briefly and a fresh pick may not be in them yet. */
function commForgetStalePicks(games){
  const db=btmLoad();if(!db.picks)return;
  let changed=false;const cutoff=Date.now()-5*60000;
  Object.entries(db.picks).forEach(([id,p])=>{
    if(!p||p.result||!(Number(p.ts)<cutoff))return;
    const m=(DATA.matches||[]).find(x=>String(x.id)===String(id));
    if(!m||!isCommunityPickOpen(m))return;
    if(!((games[id]||{})[p.pick]>0)){delete db.picks[id];changed=true;}
  });
  if(changed)btmSave(db);
}
function commSplit(m,picks){
  const c={...(COMM_CONSENSUS[m.id]||{h:0,d:0,a:0})},mine=picks[m.id];
  const n=(c.h||0)+(c.d||0)+(c.a||0);return {h:c.h||0,d:c.d||0,a:c.a||0,n,mine};
}
// Never 100%: a pick is a forecast, and a unanimous split is still not certain.
function commPct(v){const n=Number(v)||0;return (n>=99.95?99.9:n<=0.05&&n>0?0.1:n).toFixed(1).replace(/\.0$/,'')+'%'}
// Team names, not codes: the feed's codes are bare initials, so Colorado,
// Clemson and Canisius all read "C" (2026-12-05).
function commShort(m,side){return side==='h'?m.home.name:side==='a'?m.away.name:t('Draw')}
function commAgo(ms){const s=Math.max(0,(Date.now()-ms)/1000);return s<3600?`${Math.max(1,Math.round(s/60))}m ago`:s<86400?`${Math.round(s/3600)}h ago`:`${Math.round(s/86400)}d ago`}
let COMM_FLASH_SHOWN=false;
function renderCommunity(fromFetch){if(!fromFetch&&COMM_FLASH_SHOWN){COMM_FLASH='';COMM_FLASH_SHOWN=false}ensureHandle();const host=$('#view-community');const db=btmScoped(btmGrade());const s=btmStats(db);
  const comp=String(DATA.comp_key||(/ncaam/.test(String(DATA_FILE||''))?'ncaam':'ncaaf')).toLowerCase();
  if(!fromFetch)commLoad(comp);
  const eligible=(DATA.matches||[]).filter(m=>isCommunityPickOpen(m)).sort((a,b)=>(a.kickoff||'').localeCompare(b.kickoff||''));
  // The whole week is open: isCommunityPickOpen already limits picks to games
  // kicking off in the next seven days (football's postseason excepted), so a
  // full basketball week (~300 games) is listed rather than cut at 40.
  const open=eligible;
  const postseason=open.some(m=>kickMs(m)-Date.now()>7*864e5);
  const picks=db.picks||{};
  const draft=btmDraft();Object.keys(draft).forEach(id=>{if(picks[id]?.pick===draft[id]||!open.some(m=>String(m.id)===String(id)))delete draft[id]});
  const nDraft=Object.keys(draft).length;
  let h=`<div class="vhead">Pick 'Em</div>`;
  // A background refresh re-renders right after a submit; it must not wipe the
  // message that says which picks went through.
  if(COMM_FLASH){h+=`<div class="commFlash" role="status">${esc(COMM_FLASH)}</div>`;if(!fromFetch&&!COMM_SUBMITTING)COMM_FLASH_SHOWN=true;}
  if(typeof cfpxPromoHTML==='function')h+=cfpxPromoHTML();
  h+=`<div class="commLayout"><section class="commMain" aria-labelledby="commPicksTitle"><div class="commHead"><h2 id="commPicksTitle">Everyone's picks</h2><span>${postseason?'Bowls & playoff':'This week'}</span></div>`;
  if(!open.length)h+=`<div class="empty">No games are open for picks yet.<br><span class="faintline">Games open seven days before kickoff.</span></div>`;
  else{
    h+=`<div class="commTable" role="table"><div class="commRow commCols" role="row"><span role="columnheader">Game</span><span role="columnheader">Players</span><span role="columnheader">Live model</span><span role="columnheader">Your pick</span></div>`;
    // Twelve rows answer 'what is the community picking'; the rest of the
    // week is one tap away instead of a long scroll.
    const shown=COMM_ALL?open:open.slice(0,12);
    shown.forEach(m=>{
      const x=communityPickProbs(m),read=x.read,sp=commSplit(m,picks),p=picks[m.id],dr=draft[m.id];
      const lead=sp.n?(['h','a','d'].reduce((a,b)=>sp[b]>sp[a]?b:a,'h')):null;
      const community=sp.n?`${commPct(sp[lead]/sp.n*100)} ${esc(commShort(m,lead))}`:'<i>no picks yet</i>';
      const model=read?`${communityModelPctLabel(read.model_pct)} ${esc(bbNameMatches(read.pick_name,m.home.name)?commShort(m,'h'):commShort(m,'a'))}`:'<i title="Model probabilities pending">—</i>';
      const mine=dr?`<b class="commMine">${esc(commShort(m,dr))}${p?' (change)':''}</b>`:p?`<b class="commMine locked">${esc(commShort(m,p.pick))} ✓</b>`:'<span class="commMine none">Pick</span>';
      const isOpen=COMM_OPEN===String(m.id);
      h+=`<button type="button" class="commRow commGame${isOpen?' open':''}" role="row" aria-expanded="${isOpen}" onclick="toggleCommGame('${esc(String(m.id))}')"><span role="cell" class="commGameName"><span class="commTeams"><span class="commTeam"><i class="commAt"></i>${teamMark(m.away.name)}<b>${esc(m.away.name)}</b></span><span class="commTeam"><i class="commAt">@</i>${teamMark(m.home.name)}<b>${esc(m.home.name)}</b></span></span><small>${esc(kickIn(m.kickoff))}</small></span><span role="cell">${community}</span><span role="cell">${model}</span><span role="cell">${mine}</span></button>`;
      if(isOpen){
        const bar=(side,label)=>{const pct=sp.n?sp[side]/sp.n*100:0;return `<div class="commBar"><span>${esc(label)}</span><i><em style="width:${pct}%"></em></i><b>${commPct(pct)}</b></div>`};
        const btn=(side,label)=>{const chosen=dr?dr===side:p?.pick===side;const saved=!dr&&p?.pick===side;return `<button type="button" class="btmbtn${saved?' locked':''}${dr===side?' drafted':''}" aria-pressed="${chosen}" onclick="pickBtm('${esc(String(m.id))}','${side}')">${esc(label)}</button>`};
        h+=`<div class="commDetail" role="row"><div role="cell"><div class="commBars">${bar('a',m.away.name)}${bar('h',m.home.name)}<small>${sp.n} pick${sp.n===1?'':'s'} from the community</small></div>
          <div class="btmrow">${btn('a',m.away.name)}${btn('h',m.home.name)}</div>
          <small class="commNote">${p?(dr?`Changing to ${esc(dr==='h'?m.home.name:m.away.name)}: press Submit picks to confirm, or tap ${esc(p.pick==='h'?m.home.name:m.away.name)} to keep it.`:`Your pick: ${esc(p.pick==='h'?m.home.name:m.away.name)}. Tap the other team to change it until kickoff.`):'Tap a team, then Submit picks.'} <button type="button" class="gamesTextLink" onclick="openMatchModal('${esc(String(m.id))}')">Game analysis →</button></small></div></div>`;
      }
    });
    h+=`</div>`;
    if(open.length>12)h+=`<button type="button" class="gamesTextLink commMore" onclick="COMM_ALL=!COMM_ALL;renderCommunity(true)">${COMM_ALL?'Show fewer games':`Show all ${open.length} games`}</button>`;
    h+=`<div class="commSubmitBar${nDraft?' ready':''}"><span>${nDraft?`<b>${nDraft}</b> pick${nDraft===1?'':'s'} ready to submit`:'Open a game to make a pick'}</span>${nDraft?`<button type="button" class="commClear" onclick="clearDraft()">Clear</button>`:''}<button type="button" class="commSubmit" ${nDraft?'':'disabled'} onclick="submitDraft()">Submit picks</button></div>`;
  }
  h+=`</section><aside class="commSide">`;
  // Leaderboard: This week | Season, W-L only.
  const period=lbPeriod()==='week'?'week':'all';
  h+=`<section class="commBox" aria-labelledby="commBoardTitle"><div class="commHead"><h2 id="commBoardTitle">Leaderboard</h2><div class="lbTabs"><button class="lbTab ${period==='week'?'on':''}" onclick="setLbPeriod('week')">This week</button><button class="lbTab ${period==='all'?'on':''}" onclick="setLbPeriod('all')">Season</button></div></div>`;
  if(!LEADERBOARD_URL)h+=`<div class="empty">Coming soon.</div>`;
  else if(COMM_BOARD===null)h+=`<div class="empty">Loading…</div>`;
  else if(!COMM_BOARD.length)h+=`<div class="empty">${period==='week'?'No graded picks this week yet.':'No graded picks yet this season.'}</div>`;
  else{
    // Players under the minimum are listed, unranked, below those past it: a
    // Season board that hid them read as broken to a player with ten picks in
    // and five still to be played (2026-11-15). Older servers send no
    // `qualified`; everything they send already met the minimum.
    const need=period==='week'?3:10,me=myHandle(),myPid=typeof myProfileId==='function'?myProfileId():'',ranked=COMM_BOARD.filter(r=>r.qualified!==false);
    // A profile id identifies a player exactly; the handle is the fallback for
    // a server that predates profiles.
    const isMe=r=>myPid&&r.pid?r.pid===myPid:r.handle===me;
    const waiting=COMM_BOARD.filter(r=>r.qualified===false);
    const rows=[...ranked.slice(0,10),...waiting.slice(0,Math.max(0,10-ranked.length))];
    const mine=waiting.find(isMe);if(mine&&!rows.includes(mine))rows.push(mine);
    const nameOf=r=>typeof profileNameLink==='function'?profileNameLink(r.name||r.handle,r.pid):`<b>${esc(r.name||r.handle)}</b>`;
    const row=r=>{const rank=ranked.indexOf(r);return `<li class="${[isMe(r)?'me':'',rank<0?'provisional':''].filter(Boolean).join(' ')}"${rank<0?` title="${need-r.graded} more graded pick${need-r.graded===1?'':'s'} to be ranked"`:''}><span>${rank<0?'–':rank+1}</span>${nameOf(r)}<em>${r.hits}–${Math.max(0,r.graded-r.hits)}</em></li>`};
    h+=`<ol class="commBoard">${rows.map(row).join('')}</ol>`;
    if(rows.some(r=>r.qualified===false))h+=`<p class="commBoardNote">Ranked from ${need} graded picks${period==='week'?' this week':''}; players marked – are still qualifying.</p>`;
  }
  // Your name and record live on your profile; the line under the board
  // that repeated them was removed (owner, 2026-12-12).
  h+=`${renderAccountRow()}</section>`;
  // Recent activity.
  const byId=new Map((DATA.matches||[]).map(m=>[String(m.id),m]));
  const items=(COMM_ACTIVITY||[]).map(it=>{
    const who=typeof profileNameLink==='function'?profileNameLink(it.name||it.handle,it.pid):`<b>${esc(it.name||it.handle)}</b>`;
    if(it.kind==='day')return `<li>${who} went ${it.wins}–${it.losses} yesterday<small>${commAgo(it.at)}</small></li>`;
    // A finished game has left the slate; the server sends its teams.
    const m=byId.get(String(it.matchId)),home=m?.home?.name||it.home,away=m?.away?.name||it.away;if(!home||!away)return '';
    const team=it.pick==='h'?home:it.pick==='a'?away:'a draw',other=it.pick==='h'?away:home;
    return `<li>${who} picked ${esc(team)} over ${esc(other)}<small>${commAgo(it.at)}</small></li>`;
  }).filter(Boolean);
  h+=`<section class="commBox" aria-labelledby="commActTitle"><div class="commHead"><h2 id="commActTitle">Recent activity</h2></div>${COMM_ACTIVITY===null?'<div class="empty">Loading…</div>':items.length?`<ul class="commFeed">${items.slice(0,12).join('')}</ul>`:'<div class="empty">No picks yet this week. Be the first.</div>'}</section>`;
  h+=`</aside></div>`;
  host.innerHTML=h;
  // Re-renders from a fetch or the show-all toggle bypass renderCurrent(), which
  // is what adds the page tag, so the header lost it until the next tab switch.
  if(VIEW==='community'&&typeof tagPageHead==='function')tagPageHead();
}

function tournamentPlayerKey(name){return String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function officialTournamentSelection(){
  const selections=globalThis.MATCHDAY_OFFICIAL_SELECTIONS||{};
  return Object.values(selections).find(selection=>{
    if(selection.competition!==currentSportKey())return false;
    return (selection.signature||[]).every(expected=>(DATA.scorers||[]).some(s=>tournamentPlayerKey(s.name)===tournamentPlayerKey(expected.name)&&Number(s.goals)===Number(expected.goals)));
  })||null;
}
function tournamentViewData(){
  const official=officialTournamentSelection();if(!official)return DATA.team_of_tournament;
  const scorers=new Map((DATA.scorers||[]).map(p=>[tournamentPlayerKey(p.name),p]));
  return {...official,kind:'official',v:3,xi:official.xi.map(player=>{
    const stats=scorers.get(tournamentPlayerKey(player.name));
    return {...player,goals:Number(stats?.goals)||0,assists:Number(stats?.assists)||0,played:Number(stats?.played)||0,statsAvailable:!!stats};
  })};
}
function renderTOTT(){const host=$('#view-tott');const t=tournamentViewData();
  if(!t||!t.xi||!t.xi.length){host.innerHTML=`<div class="vhead">${esc(tottTitle())}</div><div class="empty">Builds once qualifying player stats are logged. Check back after more matches.</div>`;return;}
  if(t.v!==2&&t.v!==3){host.innerHTML=`<div class="vhead">${esc(tottTitle())}</div><div class="banner"><b>Positions need a rebuild.</b> This XI was generated before the real-position fix — run one fetch and players will group by their actual positions (no more strikers in goal).</div>`;return;}
  const byRole=r=>t.xi.filter(p=>p.role===r),official=t.kind==='official';
  const complete=t.xi.length===11&&byRole('FWD').length>0&&byRole('MID').length>0&&byRole('DEF').length>0&&byRole('GK').length===1;
  const stat=p=>official&&!p.statsAvailable?'Official XI':`${Number(p.goals)||0}G ${Number(p.assists)||0}A`;
  const line=(label,arr)=>arr.length?`<div class="tottLine"><div class="tottLbl">${label}</div><div class="tottRow">${arr.map(p=>`<div class="tottCard ${official?'official':''}"><div class="tottName">${esc(p.name||'')}</div><div class="tottTeam">${esc(p.code||p.team||'')}</div><div class="tottStat">${esc(stat(p))}</div></div>`).join('')}</div></div>`:'';
  const source=official?`<a class="tottSource" href="${safeHref(t.sourceUrl)}" target="_blank" rel="noopener noreferrer">View UEFA source <span aria-hidden="true">↗</span></a>`:'';
  const intro=official
    ?`<div class="banner tottBanner"><span><b>Official ${esc(t.season)} selection.</b> Chosen by the ${esc(t.sourceName)}. Scoring figures are shown only where they exist in Matchday's licensed scorer feed.</span>${source}</div>`
    :complete
      ?`<div class="banner"><b>Model-built XI.</b> ${esc(t.note||'')}</div>`
      :`<div class="banner warn"><b>Model attacking leaders — not a complete XI.</b> ${esc(t.note||'')} Empty positions are hidden until real lineup data supports them.</div>`;
  host.innerHTML=`<div class="vhead">${esc(tottTitle())}</div>${intro}
    <div class="tottPitch ${official?'official':''}">${line('Forwards',byRole('FWD'))}${line('Midfield',byRole('MID'))}${line('Defence',byRole('DEF'))}${line('Goalkeeper',byRole('GK'))}</div>`;}
let POSTS_CACHE=null;
function loadPosts(){
  if(POSTS_CACHE)return Promise.resolve(POSTS_CACHE);
  return fetch('posts.json').then(r=>r.json()).catch(()=>[]).then(list=>{POSTS_CACHE=Array.isArray(list)?list:[];return POSTS_CACHE});
}
let RESEARCH_POSTS_CACHE=null;
function loadResearchPosts(){
  if(RESEARCH_POSTS_CACHE)return Promise.resolve(RESEARCH_POSTS_CACHE);
  return fetch('research_posts.json').then(r=>r.json()).catch(()=>[]).then(list=>{RESEARCH_POSTS_CACHE=Array.isArray(list)?list:[];return RESEARCH_POSTS_CACHE});
}
const INSIGHT_FEATURE_TYPES=new Set(['availability','ranking','simulation','market-audit','methodology']);
function isWeeklyRecapPost(post){return !INSIGHT_FEATURE_TYPES.has(post?.type)}
function insightFeatureLabel(post){return post?.type==='availability'?'Availability':post?.type==='ranking'?'Rankings':post?.type==='simulation'?'Simulation':post?.type==='market-audit'?'Market audit':post?.type==='methodology'?'Methodology':'Feature'}
function newestPostFirst(a,b){return String(b?.date||'').localeCompare(String(a?.date||''))}
function renderInsights(){
  const host=$('#view-insights');
  host.innerHTML=`<div class="vhead">Insights</div><div class="seclbl" style="margin-top:16px">Research</div><div class="hint" style="margin-bottom:8px">How the model itself performs: methodology notes and measured results.</div><div id="researchList" class="insightsList"><div class="empty">Loading…</div></div><div class="seclbl" style="margin-top:20px">Weekly recaps</div><div class="hint" style="margin-bottom:8px">Completed scorecards built from verified, locked picks.</div><div id="insightsList" class="insightsList"><div class="empty">Loading…</div></div><div class="seclbl" style="margin-top:20px">Analysis &amp; features</div><div class="hint" style="margin-bottom:8px">Opening boards, availability desks, simulations, and methodology notes.</div><div id="featuresList" class="insightsList"><div class="empty">Loading…</div></div>`;
  loadResearchPosts().then(posts=>{
    const list=$('#researchList');if(!list)return;
    if(!posts.length){list.innerHTML='<div class="empty">No research posts published yet.</div>';return;}
    list.innerHTML=posts.map(p=>`<a class="insightCard" href="posts/${esc(p.slug)}.html" target="_blank" rel="noopener"><b>${esc(p.title)}</b><span>${esc(p.summary||'')}</span><small>${esc(p.date||'')} · Research</small></a>`).join('');
  });
  loadPosts().then(posts=>{
    const recapList=$('#insightsList'),featuresList=$('#featuresList');if(!recapList||!featuresList)return;
    const recaps=posts.filter(isWeeklyRecapPost).sort(newestPostFirst),features=posts.filter(p=>!isWeeklyRecapPost(p)).sort(newestPostFirst);
    recapList.innerHTML=recaps.length?recaps.slice(0,40).map(p=>`<a class="insightCard" href="posts/${esc(p.slug)}.html" target="_blank" rel="noopener"><b>${esc(p.title)}</b><span>${esc(p.summary||'')}</span><small>${esc(p.date||'')} · ${esc(p.comp_label||'')}</small></a>`).join(''):'<div class="empty">No recaps published yet — check back once this week\'s games are graded.</div>';
    featuresList.innerHTML=features.length?features.slice(0,40).map(p=>`<a class="insightCard" href="posts/${esc(p.slug)}.html" target="_blank" rel="noopener"><b>${esc(p.title)}</b><span>${esc(p.summary||'')}</span><small>${esc(p.date||'')} · ${esc(insightFeatureLabel(p))}</small></a>`).join(''):'<div class="empty">No analysis features published yet.</div>';
  });
}
function renderCustomize(){const host=$('#view-customize');host.innerHTML=`<div class="vhead">Customize</div><div class="settings-grid"><div class="setcard"><label>Accent color</label><select onchange="updateSetting('accent',this.value)">${opt('lime','Matchday lime',SETTINGS.accent)}${opt('orange','Orange',SETTINGS.accent)}${opt('blue','Electric blue',SETTINGS.accent)}${opt('green','Pitch green',SETTINGS.accent)}${opt('red','Signal red',SETTINGS.accent)}${opt('purple','Night purple',SETTINGS.accent)}</select><div class="hint">Changes highlights, buttons and the brand dot.</div></div><div class="setcard"><label>Language</label><select onchange="setLang(this.value)">${lopt('','English',LANG)}${lopt('es','Español',LANG)}${lopt('fr','Français',LANG)}${lopt('de','Deutsch',LANG)}${lopt('pt','Português',LANG)}${lopt('ru','Русский',LANG)}</select><div class="hint">Translates the interface. Match data stays as provided by sources.</div></div><div class="setcard"><label>Card density</label><select onchange="updateSetting('density',this.value)">${opt('compact','Compact',SETTINGS.density)}${opt('normal','Normal',SETTINGS.density)}${opt('spacious','Spacious',SETTINGS.density)}</select><div class="hint">Compact fits more matches on screen; spacious gives each card more room.</div></div><div class="setcard"><label>Panel style</label><select onchange="updateSetting('panel',this.value)">${opt('glass','Soft glass',SETTINGS.panel)}${opt('flat','Flat dark',SETTINGS.panel)}</select><div class="hint">Flat mode is lighter on older laptops.</div></div><div class="setcard"><label>Default tab</label><select onchange="updateSetting('defaultView',this.value)">${['matches','groups','bracket','third','news','status','updates'].map(v=>opt(v,v[0].toUpperCase()+v.slice(1),SETTINGS.defaultView)).join('')}</select><div class="hint">Selected when the page starts.</div></div><div class="setcard"><label>Refresh rate</label><select onchange="updateSetting('refresh',this.value)">${opt(900,'Every 15 minutes',SETTINGS.refresh)}${opt(1800,'Every 30 minutes',SETTINGS.refresh)}${opt(3600,'Every 60 minutes',SETTINGS.refresh)}</select><div class="hint">Reloads published analysis; provider refreshes run hourly.</div></div><div class="setcard"><label>Display</label><div class="switchrow"><span>Right insight panel</span><input type="checkbox" ${checked(SETTINGS.showInsight)} onchange="updateSetting('showInsight',this.checked)"></div><div class="switchrow" style="margin-top:10px"><span>Match detail panels</span><input type="checkbox" ${checked(SETTINGS.showDetails)} onchange="updateSetting('showDetails',this.checked)"></div></div></div><div class="btnline"><button class="actionbtn" onclick="resetSettings()">Reset settings</button><button class="actionbtn" onclick="setView('status')">Check app status</button><button class="actionbtn" onclick="startTour()">Replay tour</button></div>`}
// Favorite-team personalization is injected after the base settings renderer so
// it stays independent from the rest of the settings layout.
const _renderCustomizeBase=renderCustomize;
renderCustomize=function(){
  _renderCustomizeBase();
  const grid=document.querySelector('#view-customize .settings-grid');
  if(!grid)return;
  const refreshCard=[...grid.querySelectorAll('.setcard')].find(item=>item.querySelector('label')?.textContent.trim()==='Refresh rate');
  refreshCard?.remove();
  const language=[...grid.querySelectorAll('.setcard')].find(item=>item.querySelector('label')?.textContent.trim()==='Language');
  // Rebuilt on every render, not just created once: following or unfollowing a
  // team has to show up in the chips immediately, and the card is cheap.
  const favMarkup=`<label>${t('My teams')}</label>${favoriteTeamsControl()}<div class="hint">${t('Your teams move to the front of matches, news, tables and the insight panel.')}</div>`;
  const existingFav=grid.querySelector('.favoriteTeamSetting');
  if(existingFav){existingFav.innerHTML=favMarkup}
  else{
    const card=document.createElement('div');
    card.className='setcard favoriteTeamSetting';
    card.innerHTML=favMarkup;
    if(language)language.insertAdjacentElement('afterend',card);else grid.prepend(card);
  }
};

/* ---- College board modules -------------------------------------------------
   Four cards above the fixture board. Everything numeric here is read from the
   TRDLab handoff baked into matchday-cfb-snapshot.js by
   build_cfb_snapshot.py; nothing on this page recomputes a rating.

   Two rules shape what these may say:
   * edge_points is reported, never ranked on. On graded college samples a wider
     model-market gap predicted WORSE results. The featured pick favors a
     competitive matchup between poll teams, not the largest percentage or gap.
   * A poll for a season that has not started is not a poll about this season.
     season_in_progress drives the caveat, and the engine's own `note` is
     rendered rather than paraphrased.
---------------------------------------------------------------------------- */
function collegeRankingTable(){
  const key=(typeof currentSportKey==='function'?currentSportKey():'')||'';
  if(key==='ncaam')return typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null;
  return typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null;
}

// One board, two sports, one handoff.
//
// The ranking cards already switch on collegeRankingTable(), but the four cards
// fed straight from the handoff globals did not, and those globals hold every
// sport at once. The basketball board therefore led with a football upset of the
// week, a football top pick, football finals under "Top scores" and a football
// betting record -- Oklahoma State at Tulsa, sitting above a Top 25 of
// basketball teams.
//
// Every section of the handoff stamps `sport` on each row, so this filters on it
// rather than guessing. A row that carries no sport is dropped on a sport's own
// board: if the engine ever stops stamping it, a card goes missing, which is the
// safer of the two failures.
// DATA.matches grouped by kickoff date, in list order, built once per payload:
// basketballMarketPick() runs for every handoff row on a Research render and
// used to scan the whole fixture list each time.
const MATCHES_BY_DATE=new WeakMap();
function matchesOnDate(day){
  const list=DATA.matches||[];
  const index=listCache(MATCHES_BY_DATE,list,()=>{const byDay=new Map();list.forEach(m=>{const d=String(m.kickoff).slice(0,10);if(!byDay.has(d))byDay.set(d,[]);byDay.get(d).push(m)});return byDay});
  return index.get(day)||[];
}
// Research runs the same handoff rows through this from five sections; the
// result depends only on the row and the fixture list, so it is kept per list.
const MARKET_PICK_CACHE=new WeakMap();
function basketballMarketPick(p,match){
  if(!p||currentSportKey()!=='ncaam'||!p.pick_name)return p;
  if(match||typeof p!=='object')return basketballMarketPickUncached(p,match);
  const list=DATA.matches||[];
  const cache=listCache(MARKET_PICK_CACHE,list,()=>new WeakMap());
  if(!cache.has(p))cache.set(p,basketballMarketPickUncached(p));
  return cache.get(p);
}
function basketballMarketPickUncached(p,match){
  const m=match||matchesOnDate(String(p.kickoff).slice(0,10)).find(m=>bbNameMatches(m.home?.name,p.home)&&bbNameMatches(m.away?.name,p.away));
  const price=m?.markets?.['1x2'];
  const value=bbNameMatches(p.pick_name,m?.home?.name)?price?.home_pct:bbNameMatches(p.pick_name,m?.away?.name)?price?.away_pct:null;
  if(value==null||!Number.isFinite(Number(value))||value<=0||value>=100)return p;
  return {...p,market_pct:Number(value),edge_points:Number(p.model_pct)-Number(value),market_source:price.source,market_observed_at:price.observed_at};
}
function bbSportRows(rows){
  const key=(typeof currentSportKey==='function'?currentSportKey():'')||'';
  // The mixed board makes no claim about which sport it is showing, so there is
  // nothing there for a row to be wrong about.
  if(!key)return rows||[];
  return (rows||[]).filter(r=>String(r?.sport||'').toLowerCase()===key).map(r=>key==='ncaam'?basketballMarketPick(r):r);
}
function formPips(form){
  const chars=String(form||'').slice(-6).split('');
  if(!chars.length)return '';
  return `<span class="pips">`+chars.map(c=>{
    const cls=c==='W'?'pw':c==='L'?'pl':'pd';
    return `<i class="${cls}" title="${c}"></i>`;
  }).join('')+`</span>`;
}
// Two fields, two questions, never merged:
//   movement                 = churn since last week's edition
//   movement_since_preseason = distance from where the ratings opened a team
// A team can be flat week to week and still sit twenty places off its preseason
// mark, so falling back from one to the other would answer a question nobody
// asked and label it as this week's move.
//
// Season 2026's NCAAF poll has been published once. Every row therefore has
// movement=null and previous_rank=null, and there is no week-over-week movement
// to draw. An unranked-before row is marked "new"; everything else shows
// nothing at all rather than an arrow it has not earned.
function movementTag(row){
  const m=Number(row?.movement);
  if(Number.isFinite(m)){
    if(m===0)return '<i class="mvFlat" title="unchanged since last edition">—</i>';
    return m>0
      ?`<i class="mvUp" title="up ${m} since last edition">▲${m}</i>`
      :`<i class="mvDown" title="down ${Math.abs(m)} since last edition">▼${Math.abs(m)}</i>`;
  }
  if(row?.previous_rank==null)return '<i class="mvNew" title="first edition of this power rating">new</i>';
  return '';
}
function modTop25(){
  const table=collegeRankingTable();
  const rows=(table?.top25||[]).slice(0,25);
  if(!rows.length)return '';
  const stale=table.season_in_progress===false;
  const caption='';
  // Only when a previous edition exists. In a first poll this is false and
  // the column is absent, rather than a row of dashes standing in for it.
  const anyMovement=!stale&&rows.some(r=>Number.isFinite(Number(r.movement)));
  const ratings=rows.map(r=>Number(r.rating)).filter(Number.isFinite);
  const hi=Math.max(...ratings,0),lo=Math.min(...ratings,0);
  const span=(hi-lo)||1;
  const body=rows.map(r=>{
    const v=Number(r.rating);
    const pct=Number.isFinite(v)?Math.max(4,Math.round(((v-lo)/span)*100)):0;
    return `<li class="${r.rank<=4?'seedTop':''}"><b>${r.rank}</b>`
      +`<span class="modTeam">${esc(r.name)}${formPips(r.recent_form)}</span>`
      +`<span class="ratingCell"><i class="ratingBar" style="width:${pct}%"></i>`
      +`<span class="modNum">${Number.isFinite(v)?v.toFixed(2):'—'}</span></span>`
      +`<span class="modSos">${Number.isFinite(Number(r.sos))?'SoS '+Number(r.sos).toFixed(2):''}</span>`
      +(anyMovement?movementTag(r):'')+`</li>`;
  }).join('');
  return `<section class="boardMod modTop25"><header><h3>Power rating</h3>`
    +`<span>${esc(table.basis?.label||'Model rating')}</span></header>${caption}`
    +`<ol class="modList">${body}</ol>`
    +`<p class="modNote">${esc(String(table.note||'').replace(/\.\./g,'.'))}</p>`+`</section>`;
}
/* My Top 25: the owner's ballot, beside the power rating rather than instead of
   it. The order is a person's call; what travels with each team is the résumé
   it was judged on (record, strength of record, best win, power rating rank),
   so a reader can see why and argue with it. The owner's first hand-published
   ballot remains the fallback until the richer data-backed ballot exists. */
const MATCHDAY_PERSONAL_CFB_BALLOT={
  available:true,source:'personal',published_on:'2026-09-20',
  note:'My first personal ranking after watching three weeks of college football.',
  rankings:['Texas Longhorns','Georgia Bulldogs','Miami Hurricanes','Ole Miss Rebels','Ohio State Buckeyes','Notre Dame Fighting Irish','Indiana Hoosiers','Alabama Crimson Tide','BYU Cougars','USC Trojans','Texas Tech Red Raiders','LSU Tigers','Utah Utes','Louisville Cardinals','Iowa Hawkeyes','Penn State Nittany Lions','Tennessee Volunteers','Florida Gators','Missouri Tigers','Mississippi State Bulldogs','Kentucky Wildcats','Houston Cougars','SMU Mustangs','Michigan Wolverines','Duke Blue Devils'].map((team_name,index)=>({rank:index+1,team_name,first_ballot:true,resume:{}}))
};
function collegeBallot(){
  const comp=String(DATA.comp_key||'').toUpperCase();
  // Basketball has its own ballot and no hand-published fallback: none published, none shown.
  if(comp==='NCAAM'){
    const m=typeof MATCHDAY_TRDLAB_BALLOT_NCAAM!=='undefined'?MATCHDAY_TRDLAB_BALLOT_NCAAM:null;
    return m?.available&&(m.rankings||[]).length?m:null;
  }
  const b=typeof MATCHDAY_TRDLAB_BALLOT!=='undefined'?MATCHDAY_TRDLAB_BALLOT:null;
  if(comp!=='NCAAF')return null;
  if(b?.available&&(b.rankings||[]).length)return b;
  return MATCHDAY_PERSONAL_CFB_BALLOT;
}
function ballotWin(g){
  if(!g)return '';
  const where=g.site==='away'?'at':g.site==='neutral'?'n':'vs';
  return `${where} ${g.opponent_rank?'#'+Number(g.opponent_rank)+' ':''}${esc(g.opponent)}`;
}
function ballotMove(r){
  if(r.first_ballot)return '';
  const m=Number(r.movement);
  if(r.movement==null)return '<i class="mvNew" title="not on last week\'s ballot">new</i>';
  if(!m)return '<i class="mvSame" title="unchanged">–</i>';
  return m>0?`<i class="mvUp" title="up ${m}">▲${m}</i>`:`<i class="mvDown" title="down ${-m}">▼${-m}</i>`;
}
function modBallot(){
  const b=collegeBallot();
  if(!b)return '';
  const body=b.rankings.map(r=>{
    const s=r.resume||{};
    return `<li class="${r.rank<=4?'seedTop':''}"><b>${Number(r.rank)}</b>`
      +`<span class="modTeam" title="${esc(r.note||'')}">${esc(r.team_name)}<small class="ballotSub">${esc(s.record||'')}${s.best_win?' · best win '+ballotWin(s.best_win):''}</small></span>`
      +`<span class="modSos">${s.power_rank?'PR #'+Number(s.power_rank):''}</span>`
      +ballotMove(r)+`</li>`;
  }).join('');
  return `<section class="boardMod modBallot"><header><h3>Matchday Terminal Poll</h3><span>a person's ranking, not the model · ${esc(b.published_on||'')}</span></header>`
    +`<ol class="modList">${body}</ol>`
    +`<p class="modNote">${esc(b.note||'My own ranking of who has earned it: record and strength of record, quality wins and bad losses, head-to-head and conference titles, with the power rating as the eye test.')} Full résumés on the Rankings tab.</p></section>`;
}
/* Upsets: the season's results the price said should not have happened.
   Recent finals on their own say nothing about which results mattered, so the
   card ranks wins by the winner's pregame chance (closing no-vig moneyline, or
   the closing spread when no moneyline was captured). Ranks are the ones
   published before kickoff. Falls back to recent finals only when the handoff
   carries no upset board. */
function modUpsets(){
  const board=(typeof MATCHDAY_TRDLAB_UPSETS!=='undefined'&&MATCHDAY_TRDLAB_UPSETS)||{};
  const rows=(board.upsets||[]).slice(0,8);
  if(String(DATA.comp_key||'').toUpperCase()!=='NCAAF'||!rows.length)return modTopScores();
  const ranked=(rank,name)=>`${rank?`<i class="upRank">${Number(rank)}</i>`:''}<span class="upName" title="${esc(name)}">${esc(name)}</span>`;
  const body=rows.map(u=>{
    const pct=Number(u.winner_pregame_pct),line=Number(u.winner_spread);
    const odds=Number.isFinite(line)&&line>0?`+${line%1?line.toFixed(1):line.toFixed(0)}`:'';
    const when=String(u.played_on||'').slice(5).replace('-','/');
    return `<li class="upRow" title="${esc(`${u.winner} had a ${pct.toFixed(1)}% pregame chance${odds?` (${odds} underdog)`:''} · ${when}`)}">`
      +`<span class="modTeam won">${ranked(u.winner_rank,u.winner)}</span><b class="upScore">${Number(u.winner_score)}</b>`
      +`<i class="upOdds">${Number.isFinite(pct)?Math.round(pct)+'%':''}<small>${esc(odds||'chance')}</small></i>`
      +`<span class="modTeam upLoser">${ranked(u.loser_rank,u.loser)}</span><b class="upScore upLoserScore">${Number(u.loser_score)}</b></li>`;
  }).join('');
  return `<section class="boardMod modScores modUpsets"><header><h3>Upsets</h3><span>biggest underdogs to win · pregame chance</span></header><ul class="modList">${body}</ul>`
    +`</section>`;
}
function modTopScores(){
  let done=(DATA.matches||[]).filter(m=>m.status==='FINISHED'
    &&Number.isFinite(Number(m.score?.home))&&Number.isFinite(Number(m.score?.away)));
  // If the fixture feed carries no finals -- which it does not while the
  // provider quota is spent -- read the handoff's own results instead.
  if(!done.length&&typeof MATCHDAY_TRDLAB_RESULTS!=='undefined'){
    done=bbSportRows(MATCHDAY_TRDLAB_RESULTS).slice()
      .sort((a,b)=>String(b.played_on||'').localeCompare(String(a.played_on||'')))
      .map(r=>({home:{name:r.home},away:{name:r.away},kickoff:r.kickoff||r.played_on,
                status:'FINISHED',score:{home:Number(r.home_score),away:Number(r.away_score)}}));
  }
  if(!done.length)return '';
  // Most recent first; the margin is shown because a 3-point game and a
  // 40-point game are not the same result and the score alone buries that.
  const rows=done.sort((a,b)=>(b.kickoff||'').localeCompare(a.kickoff||'')).slice(0,6).map(m=>{
    const h=Number(m.score.home),a=Number(m.score.away);
    const homeWon=h>a;
    return `<li><span class="modTeam ${homeWon?'won':''}">${esc(m.home?.name||m.home||'')}</span>`
      +`<span class="modScore">${h}–${a}</span>`
      +`<span class="modTeam ${homeWon?'':'won'}">${esc(m.away?.name||m.away||'')}</span>`
      +`<i class="modMargin">${Math.abs(h-a)}</i></li>`;
  }).join('');
  return `<section class="boardMod modScores"><header><h3>Top scores</h3><span>most recent finals</span></header><ul class="modList">${rows}</ul></section>`;
}
/* The week's featured live read: the most competitive game between ranked
   teams, never ranked on the uncalibrated edge. Shared by the Home card and
   the Research lead. */
function featuredPick(preferPriced=false){
  // Two sources on purpose. A scheduled build attaches the pick to the fixture;
  // a push build does not run the fetch that does so. The handoff is committed,
  // so fall back to it rather than let the card blink out of existence
  // depending on which kind of deploy shipped last.
  const now=new Date(),weekStart=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7));
  const weekEnd=new Date(weekStart);weekEnd.setDate(weekEnd.getDate()+7);
  // A game stays featured until it is final: Research dropped the game of the
  // week at kickoff and featured another while Home still showed it in play.
  const thisWeek=kickoff=>{const date=new Date(kickoff);return date>now-4*3600e3&&date<weekEnd};
  const attached=(DATA.matches||[]).filter(m=>m.status!=='FINISHED'&&!isCompleteOrPast(m)&&m.trdlab_pick&&thisWeek(m.kickoff))
    .map(m=>({m,p:basketballMarketPick(m.trdlab_pick,m)}));
  const baked=attached.length&&!preferPriced?[]:bbSportRows(typeof MATCHDAY_TRDLAB_PICKS!=='undefined'?MATCHDAY_TRDLAB_PICKS:[])
    .filter(p=>thisWeek(p.kickoff))
    .map(p=>({m:{home:{name:p.home},away:{name:p.away}},p}));
  const poll=currentSportKey()==='ncaaf'
    ?(typeof MATCHDAY_CFB_AP_POLL!=='undefined'?MATCHDAY_CFB_AP_POLL.rankings:[])
    :(collegeRankingTable()?.top25||collegeRankingTable()?.rankings||[]);
  const pollRank=name=>poll.find(r=>bbNameMatches(r.name||r.team_name,name))?.rank||99;
  const available=attached.concat(baked).filter(x=>Number.isFinite(Number(x.p.model_pct)));
  // One featured game for the whole site (Build 1111D). Home features the
  // engine's game of the week; this used its own ranking and the two tabs named
  // different games (LSU-Texas on Home, USC-Indiana on Research). The engine's
  // choice wins whenever it is among this week's picks; the ranking below is
  // the fallback.
  const gotw=(typeof MATCHDAY_TRDLAB_GAME_OF_THE_WEEK!=='undefined'&&MATCHDAY_TRDLAB_GAME_OF_THE_WEEK.available)?MATCHDAY_TRDLAB_GAME_OF_THE_WEEK.game:null;
  if(gotw){
    const same=x=>{const h=x.m.home?.name||x.m.home,a=x.m.away?.name||x.m.away;
      return (bbNameMatches(h,gotw.home?.team)&&bbNameMatches(a,gotw.away?.team))||(bbNameMatches(h,gotw.away?.team)&&bbNameMatches(a,gotw.home?.team))};
    const chosen=available.find(same);
    if(chosen)return chosen;
  }
  const competitive=available.filter(x=>Number(x.p.model_pct)<90);
  const picks=(competitive.length?competitive:available)
    .map(x=>({...x,homeRank:pollRank(x.m.home?.name||x.m.home),awayRank:pollRank(x.m.away?.name||x.m.away)}))
    .filter(x=>Number(x.p.model_pct)<90)
    // A real contest with two strong teams is more useful to feature than a
    // near-certain FBS/FCS mismatch. Never rank on the uncalibrated edge.
    .sort((a,b)=>(preferPriced?(Number(b.p.market_pct>0&&b.p.market_pct<100)-Number(a.p.market_pct>0&&a.p.market_pct<100)):0)||((b.homeRank<=25)+(b.awayRank<=25))-((a.homeRank<=25)+(a.awayRank<=25))
      ||Math.max(a.homeRank,a.awayRank)-Math.max(b.homeRank,b.awayRank)
      ||Math.abs(Number(a.p.model_pct)-60)-Math.abs(Number(b.p.model_pct)-60));
  return picks[0]||null;
}
function modTopPick(){
  const fp=featuredPick();
  if(!fp)return '';
  const {m,p}=fp;
  const gap=Number(p.edge_points);
  return `<section class="boardMod modPick"><header><h3>Featured pick this week</h3><span>live model read</span></header>`
    +`<div class="modPickTeam">${esc(p.pick_name||'')}</div>`
    +`<div class="modPickGame">${esc(m.home?.name||m.home||'')} v ${esc(m.away?.name||m.away||'')}</div>`
    +`<div class="modPickBar"><i style="width:${Math.max(0,Math.min(100,Number(p.model_pct)))}%"></i></div>`
    +`<div class="modPickNums"><b>${communityModelPctLabel(p.model_pct)}</b> model`
    +(Number.isFinite(Number(p.market_pct))?` · <b>${Number(p.market_pct).toFixed(1)}%</b> market`:'')
    +(Number.isFinite(gap)?` · gap ${gap>0?'+':''}${gap.toFixed(1)}`:'')+`</div>`
    +`<p class="modNote">Not an official pick: a live read, not graded.</p></section>`;
}
function modStatOfWeek(){
  const table=collegeRankingTable();
  const rows=(table?.rankings||[]).filter(r=>Number.isFinite(Number(r.movement_since_preseason)));
  if(!rows.length)return '';
  const riser=rows.slice().sort((a,b)=>Number(b.movement_since_preseason)-Number(a.movement_since_preseason))[0];
  const faller=rows.slice().sort((a,b)=>Number(a.movement_since_preseason)-Number(b.movement_since_preseason))[0];
  // Before anything has moved, movement is not a statistic. The toughest
  // schedule is, and it is the number the ingest fix exists to make readable.
  if(!riser||Number(riser.movement_since_preseason)<=0){
    const sos=(table?.rankings||[]).filter(r=>Number.isFinite(Number(r.sos)));
    if(!sos.length)return '';
    const ranked=sos.filter(r=>(r.rank||999)<=25);
    const hardest=(ranked.length?ranked:sos).slice().sort((a,b)=>Number(b.sos)-Number(a.sos))[0];
    return `<section class="boardMod modStat"><header><h3>Statistic of the week</h3><span>where teams start</span></header>`
      +`<div class="modStatBig">${esc(hardest.name)}</div>`
      +`<div class="modStatSub">strength of schedule <b>${Number(hardest.sos).toFixed(2)}</b>, rated ${Number(hardest.rating).toFixed(2)} at #${hardest.rank}</div>`
      +`<div class="modStatFoot">This is the preseason edition: the poll has been published once, so there is no week-over-week movement to report yet.</div></section>`;
  }
  return `<section class="boardMod modStat"><header><h3>Statistic of the week</h3><span>since the preseason edition</span></header>`
    +`<div class="modStatBig">${esc(riser.name)}</div>`
    +`<div class="modStatSub">up <b>${Number(riser.movement_since_preseason)}</b> places to #${riser.rank}, rating ${Number(riser.rating).toFixed(2)}</div>`
    +(faller&&Number(faller.movement_since_preseason)<0
      ?`<div class="modStatFoot">Biggest fall: ${esc(faller.name)}, down ${Math.abs(Number(faller.movement_since_preseason))} to #${faller.rank}</div>`:'')
    +`</section>`;
}

/* Rating against strength of schedule.
   A rating without its schedule is misleading, and this is the chart that says
   so at a glance: high and to the right is earned, high and to the left is
   padded. Drawn as inline SVG because the page ships no chart library and one
   scatter does not justify adding one.

   Tier colour is not decoration. A measured offset put the Power Four and the
   Group of Five on one scale, and the shape of the two groups is the evidence
   for that correction being real rather than asserted. */
function modRatingScatter(){
  const table=collegeRankingTable();
  const rows=(table?.rankings||[]).filter(r=>Number.isFinite(Number(r.rating))&&Number.isFinite(Number(r.sos)));
  if(rows.length<12)return '';
  const W=320,H=210,PL=34,PR=10,PT=12,PB=26;
  const xs=rows.map(r=>Number(r.sos)),ys=rows.map(r=>Number(r.rating));
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const sx=v=>PL+((v-x0)/((x1-x0)||1))*(W-PL-PR);
  const sy=v=>H-PB-((v-y0)/((y1-y0)||1))*(H-PT-PB);
  const med=a=>{const b=a.slice().sort((m,n)=>m-n);return b[Math.floor(b.length/2)]};
  const mx=sx(med(xs)),my=sy(med(ys));
  const dots=rows.map(r=>{
    const power=String(r.tier||'')==='power';
    return `<circle cx="${sx(Number(r.sos)).toFixed(1)}" cy="${sy(Number(r.rating)).toFixed(1)}" r="${r.rank<=25?3.1:2.2}" class="${power?'dotP':'dotG'}"><title>${esc(r.name)} — rating ${Number(r.rating).toFixed(2)}, SoS ${Number(r.sos).toFixed(2)}${r.conference?' · '+esc(r.conference):''}</title></circle>`;
  }).join('');
  const labels=rows.slice(0,4).map(r=>
    `<text class="scLbl" x="${(sx(Number(r.sos))+5).toFixed(1)}" y="${(sy(Number(r.rating))+3).toFixed(1)}">${esc(String(r.name).split(' ')[0])}</text>`).join('');
  const anyG5=rows.some(r=>String(r.tier||'')&&String(r.tier)!=='power');
  return `<section class="boardMod modScatter"><header><h3>Rating vs schedule</h3><span>every rated team</span></header>
<svg viewBox="0 0 ${W} ${H}" class="scatter" role="img" aria-label="Scatter plot of team rating against strength of schedule">
  <line class="scAx" x1="${PL}" y1="${H-PB}" x2="${W-PR}" y2="${H-PB}"/>
  <line class="scAx" x1="${PL}" y1="${PT}" x2="${PL}" y2="${H-PB}"/>
  <line class="scMed" x1="${mx.toFixed(1)}" y1="${PT}" x2="${mx.toFixed(1)}" y2="${H-PB}"/>
  <line class="scMed" x1="${PL}" y1="${my.toFixed(1)}" x2="${W-PR}" y2="${my.toFixed(1)}"/>
  ${dots}${labels}
  <text class="scAxLbl" x="${(W/2).toFixed(0)}" y="${H-6}">strength of schedule →</text>
  <text class="scAxLbl" transform="rotate(-90 10 ${(H/2).toFixed(0)})" x="10" y="${(H/2).toFixed(0)}">rating →</text>
</svg>
<div class="scLegend"><span><i class="dotKeyP"></i>Power</span>${anyG5?'<span><i class="dotKeyG"></i>Group of Five</span>':''}<span class="scHint">lines are medians</span></div>
</section>`;
}

function modConferenceStrength(){
  const table=collegeRankingTable();
  const rows=(table?.rankings||[]).filter(r=>r.conference&&Number.isFinite(Number(r.rating)));
  if(rows.length<20)return '';
  const byConf={};
  rows.forEach(r=>{(byConf[r.conference]||=[]).push(Number(r.rating))});
  // Mean, not best team: one outlier should not make a conference look deep.
  const confs=Object.entries(byConf)
    .filter(([,v])=>v.length>=4)
    .map(([name,v])=>({name,mean:v.reduce((a,b)=>a+b,0)/v.length,n:v.length}))
    .sort((a,b)=>b.mean-a.mean).slice(0,5);
  if(confs.length<3)return '';
  const hi=Math.max(...confs.map(c=>c.mean)),lo=Math.min(...confs.map(c=>c.mean));
  const span=(hi-lo)||1;
  const bars=confs.map(c=>{
    const pct=Math.max(4,Math.round(((c.mean-lo)/span)*100));
    return `<li><span class="modTeam">${esc(c.name)}</span>`
      +`<span class="confBarWrap"><i class="confBar" style="width:${pct}%"></i></span>`
      +`<span class="modNum">${c.mean.toFixed(1)}</span><span class="modSos">${c.n}</span></li>`;
  }).join('');
  return `<section class="boardMod modConf"><header><h3>Conference strength</h3><span>mean rating</span></header>`
    +`<ul class="modList">${bars}</ul>`
    +`</section>`;
}
function modNotable(){
  const table=collegeRankingTable();
  const rows=(table?.rankings||[]).filter(r=>Number.isFinite(Number(r.rating)));
  if(!rows.length)return '';
  const best=(key,dir)=>rows.filter(r=>Number.isFinite(Number(r[key])))
    .slice().sort((a,b)=>dir*(Number(b[key])-Number(a[key])))[0];
  const off=best('adj_o',1),def=best('adj_d',-1);
  const nonPower=rows.filter(r=>r.tier&&String(r.tier)!=='power')
    .slice().sort((a,b)=>Number(b.rating)-Number(a.rating))[0];
  const withheld=(table?.withheld||[]).length;
  const items=[];
  if(off)items.push(['Best offence',`${off.name}`,`${Number(off.adj_o).toFixed(1)} adj. points scored`]);
  if(def)items.push(['Best defence',`${def.name}`,`${Number(def.adj_d).toFixed(1)} adj. points allowed`]);
  if(nonPower)items.push(['Best outside the power tier',`${nonPower.name}`,`rated ${Number(nonPower.rating).toFixed(2)} at #${nonPower.rank}`]);
  if(!items.length)return '';
  return `<section class="boardMod modNotable"><header><h3>Notable</h3><span>from the full table</span></header>`
    +`<ul class="notableList">${items.map(([k,v,d])=>`<li><span class="ntKey">${esc(k)}</span><b>${esc(v)}</b><span class="ntDetail">${esc(d)}</span></li>`).join('')}</ul>`
    +(withheld?`<p class="modNote">${withheld} team${withheld===1?' is':'s are'} held out of the power rating — ratings earned mostly against FCS opposition, which the table would otherwise flatter.</p>`:'')
    +`</section>`;
}


/* Trim the power rating card to fit, rather than to a number someone liked.
   The board is three CSS columns and a column is as tall as what is in it, so
   the power rating card -- the only one whose length is arbitrary -- is what
   decides whether the other columns end in mid-air. Rather than guess a row
   count, the other cards are measured after layout and the list is cut to the
   largest number of rows that still fits inside the tallest of them.

   Everything cut is still reachable: the full rated table is on the
   Conferences tab, and the card says so. */
function fitRankingCard(){
  const card=document.querySelector('.boardMods .modTop25');
  const list=card?.querySelector('.modList');
  if(!card||!list)return;
  const others=Array.from(document.querySelectorAll('.boardMods .boardMod'))
    .filter(el=>el!==card).map(el=>el.offsetHeight).filter(h=>h>0);
  if(!others.length)return;
  const items=Array.from(list.children);
  if(items.length<2)return;
  const rowHeight=items[1].offsetHeight||items[0].offsetHeight;
  if(!rowHeight)return;
  // Room the list may occupy = tallest other card, minus this card's own
  // header, caption and notes.
  const budget=Math.max(...others)-(card.offsetHeight-list.offsetHeight);
  const fits=Math.floor(budget/rowHeight);
  // The overview has room for a complete Top 25, not a teaser. Keeping all 25
  // also lets the card use its share of the common column height with data
  // instead of an empty flex tail.
  const keep=Math.max(25,Math.min(items.length,fits));
  if(keep>=items.length)return;
  items.slice(keep).forEach(el=>el.remove());
  // The card's notes live behind its ? now (collapseBoardNotes), so the count
  // goes there too, in place of the pointer it used to replace.
  const help=card.querySelector('header .boardHelp');
  const full='Full power rating of every rated team on the Conferences tab.';
  if(help)setBoardHelp(help,String(help.dataset.tip||'').replace(full,'')+` Top ${keep} shown. ${full}`);
}

/* Pack the overview into real columns, shortest column first. CSS multi-column
   flow cannot promise a shared bottom edge when cards have different heights;
   these measured columns can, and their final cards stretch by the few pixels
   needed to close the rectangle. */
function balanceBoardMods(target){
  const board=target?.classList?.contains('boardMods')?target:document.querySelector('#view-matches > .boardMods');
  if(!board)return;
  const cards=Array.from(board.children).filter(el=>el.classList?.contains('boardMod'));
  const count=window.innerWidth>1180?3:window.innerWidth>720?2:1;
  if(count===1||cards.length<count)return;
  const heights=cards.map(card=>({card,height:card.offsetHeight}));
  const columns=Array.from({length:count},()=>({height:0,cards:[]}));
  heights.forEach(item=>{
    const column=columns.reduce((best,next)=>next.height<best.height?next:best);
    column.cards.push(item.card);
    column.height+=item.height+11;
  });
  board.replaceChildren(...columns.map(column=>{
    const el=document.createElement('div');
    el.className='modsCol';
    el.append(...column.cards);
    return el;
  }));
  board.classList.add('balanced');
}

const _renderCustomizeFullWidth=renderCustomize;
renderCustomize=function(){
  _renderCustomizeFullWidth();
  document.querySelectorAll('#view-customize .switchrow').forEach(row=>{
    if(row.textContent.includes('Right insight panel'))row.remove();
  });
};

/* Card explanations behind a ?, not under every card.
   Each board card ends in one or more `.modNote` paragraphs saying how to read
   it. Useful once, noise every visit after: across the board they were most of
   the text on screen. They move into the site's existing metricHelp button
   beside the card title -- hover or focus on desktop, tap on a phone (the
   metricHelp handler in app-1-core.js shows the bottom popover there).

   Built on the live DOM with textContent, never by reparsing HTML, so nothing
   the notes quote from a feed is ever re-read as markup. `.modWarn` stays
   visible: "this is a projection" is not an explanation, it is a caveat. */
function setBoardHelp(button,text){
  const label=button.dataset.label||'About this card';
  const copy=String(text||'').replace(/\s+/g,' ').trim();
  button.dataset.tip=copy;
  button.setAttribute('aria-label',`${label}: ${copy}`);
}
function collapseBoardNotes(root){
  (root||document).querySelectorAll('.boardMods .boardMod').forEach(card=>{
    const notes=Array.from(card.querySelectorAll('.modNote'));
    const title=card.querySelector('header h3');
    if(!notes.length||!title)return;
    let button=title.querySelector('.boardHelp');
    if(!button){
      button=document.createElement('button');
      button.type='button';
      button.className='metricHelp boardHelp';
      button.textContent='?';
      button.dataset.label=`About ${title.textContent.trim()}`;
      button.setAttribute('aria-expanded','false');
      button.setAttribute('aria-controls','metricHelpPopover');
      title.appendChild(button);
    }
    setBoardHelp(button,notes.map(n=>n.textContent.trim()).filter(Boolean).join(' '));
    notes.forEach(n=>n.remove());
  });
}
// The card clips its overflow (rounded corners, the accent bar), so the CSS
// tooltip metricHelp normally draws would be cut off inside it. On desktop the
// text goes in one fixed box on <body> instead, placed beside the button.
function boardTip(){
  let tip=document.getElementById('boardTip');
  if(tip)return tip;
  tip=document.createElement('div');
  tip.id='boardTip';
  tip.className='boardTip';
  tip.setAttribute('role','tooltip');
  tip.hidden=true;
  document.body.appendChild(tip);
  return tip;
}
function showBoardTip(button){
  if(window.matchMedia('(max-width: 760px)').matches)return;
  const tip=boardTip(),box=button.getBoundingClientRect();
  tip.textContent=button.dataset.tip||'';
  tip.hidden=false;
  const width=Math.min(300,window.innerWidth-24);
  tip.style.width=width+'px';
  tip.style.left=Math.min(Math.max(12,box.left-12),window.innerWidth-width-12)+'px';
  const below=box.bottom+8,height=tip.offsetHeight;
  tip.style.top=(below+height>window.innerHeight-12?Math.max(12,box.top-height-8):below)+'px';
  button.setAttribute('aria-describedby','boardTip');
}
function hideBoardTip(){
  const tip=document.getElementById('boardTip');
  // Runs on every scroll tick anywhere on the page; with no tip showing there
  // is nothing to do, and the attribute sweep below would cost a full query.
  if(!tip||tip.hidden)return;
  tip.hidden=true;
  document.querySelectorAll('.boardHelp[aria-describedby="boardTip"]').forEach(b=>b.removeAttribute('aria-describedby'));
}
document.addEventListener('pointerover',e=>{const b=e.target.closest?.('.boardHelp');if(b)showBoardTip(b)});
document.addEventListener('pointerout',e=>{if(e.target.closest?.('.boardHelp'))hideBoardTip()});
document.addEventListener('focusin',e=>{const b=e.target.closest?.('.boardHelp');b?showBoardTip(b):hideBoardTip()});
document.addEventListener('focusout',e=>{if(e.target.closest?.('.boardHelp'))hideBoardTip()});
window.addEventListener('scroll',hideBoardTip,{capture:true,passive:true});

/* The week's upset call.
   Editorial, and labelled that way in the card rather than only in a tooltip.
   The engine ships a caveat with this pick saying disagreement of exactly this
   kind has historically predicted WORSE results on graded college samples, and
   that it must never be published as a recommended bet. That text is rendered
   as written -- paraphrasing a warning is how warnings get softened. */
function modUpsetOfWeek(){
  const u=(typeof MATCHDAY_TRDLAB_UPSET!=='undefined')?MATCHDAY_TRDLAB_UPSET:null;
  // Up to three calls a week since 2026-09-15. `picks` is the list; an older
  // handoff carries only `pick`, which still renders as one.
  const picks=u&&u.available?bbSportRows((u.picks&&u.picks.length)?u.picks:[u.pick].filter(Boolean)):[];
  if(!picks.length)return '';
  const one=p=>{
    const model=Number(p.model_pct),market=Number(p.market_pct),gap=Number(p.disagreement_points);
    const away=String(p.selection||'').toLowerCase()===String(p.away||'').toLowerCase();
    const status=typeof upsetStatusText==='function'?upsetStatusText(p,away):'';
    return `<div class="upsetPick">
<div class="modPickTeam">${esc(p.selection||'')}${Number.isFinite(gap)?`<em class="upsetGap">+${gap.toFixed(1)}</em>`:''}</div>
<div class="modPickGame">${esc(p.away||'')} at ${esc(p.home||'')}${status?` · ${esc(status)}`:''}</div>
<div class="upsetBars">
  <div><span>model</span><i style="width:${Math.max(2,Math.min(100,model))}%"></i><b>${communityModelPctLabel(model)}</b></div>
  <div class="mkt"><span>market</span><i style="width:${Math.max(2,Math.min(100,market))}%"></i><b>${Number.isFinite(market)?market.toFixed(1)+'%':'—'}</b></div>
</div></div>`;
  };
  return `<section class="boardMod modUpset"><header><h3>${picks.length>1?'Upsets of the week':'Upset of the week'}</h3><span>up to 3 a week</span></header>
${picks.map(one).join('')}
<p class="modNote">To watch and grade, not recommended bets.</p>
</section>`;
}

/* The owner's picks, against the model and the market.
   Three honesty constraints ship with this data and all three are obeyed:
   `reportable` false means the sample is too small to state a record as though
   it meant something; `excluded` counts picks recorded after kickoff, which are
   listed rather than dropped so nothing disappears silently; and `note` says
   these are predictions with no stake, price or balance attached. */
function modMyPicks(){
  const u=(typeof MATCHDAY_TRDLAB_USER_PICKS!=='undefined')?MATCHDAY_TRDLAB_USER_PICKS:null;
  // Every recorded pick is listed and every recorded pick counts. The engine
  // stamps recorded_at from when a pick reached it, which is not always when it
  // was made, so its own `record` field -- which totals only the rows it read as
  // pregame -- is not used here. The record below is computed from all of them.
  const picks=bbSportRows(u?.picks||[]);
  if(!picks.length)return '';
  const rec=u.record||{};
  const pct=v=>v!=null&&Number.isFinite(Number(v))?communityModelPctLabel(Number(v)*100):'—';
  // Newest first and capped. A record that keeps growing should not make this
  // card keep growing with it -- the older rows are still in the totals above.
  const MAX_ROWS=6;
  const ordered=picks.slice().sort((a,b)=>String(b.starts_at||'').localeCompare(String(a.starts_at||'')));
  const rows=ordered.slice(0,MAX_ROWS).map(p=>{
    const done=p.outcome===0||p.outcome===1;
    const won=p.outcome===1;
    return `<li><span class="modTeam">${esc(p.selection||'')}</span>`
      +`<span class="mpNum" title="my pick vs the model's frozen figure">${pct(p.model_probability)}</span>`
      +`<span class="mpNum mkt" title="market probability">${pct(p.market_probability)}</span>`
      +`<i class="mpFlag ${p.model_agreed?'agree':'differ'}" title="${p.model_agreed?'the model agreed':'the model disagreed'}">${p.model_agreed?'with':'vs'}</i>`
      +`<i class="mpOut ${done?(won?'won':'lost'):'wait'}">${done?(won?'W':'L'):'·'}</i></li>`;
  }).join('');
  const settled=picks.filter(p=>p.outcome===0||p.outcome===1);
  const wins=settled.filter(p=>p.outcome===1).length;
  const losses=settled.length-wins;
  const agreed=settled.filter(p=>p.model_agreed).length;
  const record=`<div class="modStatSub"><b>${wins}–${losses}</b> on settled picks · the model agreed on ${agreed}</div>`;
  return `<section class="boardMod modMine"><header><h3>Personal picks</h3><span>a person's calls vs model &amp; market</span></header>
${record}
<div class="mpHead"><span>pick</span><span>model</span><span>market</span></div>
<ul class="modList">${rows}</ul>
${ordered.length>MAX_ROWS?`<p class="modNote">Showing the ${MAX_ROWS} most recent of ${ordered.length}. The record above counts them all.</p>`:''}
<p class="modNote">${esc(u.note||'')}</p></section>`;
}

/* A useful table for the foot of a research column.
   Toughest schedules, because it is the one number this week's upstream work
   was about and the board otherwise only shows SoS as a value beside a rating,
   never ranked on its own. Ranked teams only: the hardest schedule in the
   country belongs to a team rated -5 at #115, which is true and tells a reader
   nothing. */
function modToughestSchedules(){
  const table=collegeRankingTable();
  const rows=(table?.rankings||[]).filter(r=>Number.isFinite(Number(r.sos)));
  if(rows.length<10)return '';
  const pool=rows.filter(r=>(r.rank||999)<=40);
  const top=(hoops?pool:pool.length>=10?pool:rows).slice().sort((a,b)=>Number(b.sos)-Number(a.sos)).slice(0,16);
  if(!top.length)return '';
  const body=top.map(r=>`<tr><td class="tsTeam" title="${esc(r.name)}"><span class="tsTeamName">${teamMark(r.name)}<span>${esc(r.name)}</span></span></td>`
    +`<td>#${r.rank}</td>`
    +`<td class="tsNum">${Number(r.sos).toFixed(2)}</td>`
    +`<td class="tsNum">${Number(r.rating).toFixed(2)}</td></tr>`).join('');
  return `<section class="boardMod modTough"><header><h3>Toughest schedules</h3><span>top 40 only</span></header>
<table class="tsTable"><thead><tr><th>Team</th><th>Rk</th><th>SoS</th><th>Rating</th></tr></thead><tbody>${body}</tbody></table>
</section>`;
}

function modConferenceTable(){
  const table=collegeRankingTable();
  const rows=(table?.rankings||[]).filter(r=>r.conference&&Number.isFinite(Number(r.rating)));
  if(rows.length<20)return '';
  const by={};
  rows.forEach(r=>{(by[r.conference]||=[]).push(r)});
  const conferences=Object.entries(by).filter(([,teams])=>teams.length>=4)
    .map(([name,teams])=>{
      const sorted=teams.slice().sort((a,b)=>Number(b.rating)-Number(a.rating));
      return {name,n:teams.length,mean:teams.reduce((sum,r)=>sum+Number(r.rating),0)/teams.length,
              best:Number(sorted[0].rating),leaders:sorted.slice(0,3).map(r=>r.name)};
    }).sort((a,b)=>b.mean-a.mean);
  if(conferences.length<4)return '';
  const body=conferences.map(c=>`<tr><td class="tsTeam">${esc(c.name)}<small class="confLeader" title="Top rated: ${esc(c.leaders.join(', '))}">Top: ${esc(c.leaders.join(' · '))}</small></td>`
    +`<td>${c.n}</td><td class="tsNum">${c.mean.toFixed(1)}</td>`
    +`<td class="tsNum">${c.best.toFixed(1)}</td></tr>`).join('');
  return `<section class="boardMod modTier"><header><h3>Conference table</h3><span>every rated league</span></header>
<table class="tsTable"><thead><tr><th>Conference</th><th>Teams</th><th>Mean</th><th>Best</th></tr></thead><tbody>${body}</tbody></table>
</section>`;
}


/* Conference parity.
   Conference strength already answers "which league is best" with a mean. This
   answers a question no other card asks: how far apart its own teams are. A
   league can be strong and lopsided (a couple of giants dragging the average up)
   or weaker and tightly packed, and the mean cannot tell those apart.

   Spread is the population standard deviation of the rated teams' ratings, with
   the best and worst in the same row so the number has something to stand on. */
function modConferenceParity(){
  const table=collegeRankingTable();
  const rows=(table?.rankings||[]).filter(r=>r.conference&&Number.isFinite(Number(r.rating)));
  if(rows.length<30)return '';
  const by={};
  rows.forEach(r=>{(by[r.conference]||=[]).push(r)});
  const stats=Object.entries(by).filter(([,v])=>v.length>=6).map(([name,v])=>{
    const mean=v.reduce((a,r)=>a+Number(r.rating),0)/v.length;
    const sd=Math.sqrt(v.reduce((a,r)=>a+(Number(r.rating)-mean)**2,0)/v.length);
    const sorted=v.slice().sort((a,b)=>Number(b.rating)-Number(a.rating));
    return {name,sd,top:Number(sorted[0].rating),bottom:Number(sorted[sorted.length-1].rating),
      topName:sorted[0].name,bottomName:sorted[sorted.length-1].name,n:v.length};
  }).sort((a,b)=>b.sd-a.sd);
  if(stats.length<3)return '';
  const body=stats.map(c=>
    `<tr><td class="tsTeam">${esc(c.name)}<small class="confLeader" title="Best: ${esc(c.topName)}; lowest: ${esc(c.bottomName)}">${esc(c.topName)} → ${esc(c.bottomName)}</small></td>`
    +`<td class="tsNum">${c.sd.toFixed(1)}</td>`
    +`<td>${c.top.toFixed(1)}</td><td>${c.bottom.toFixed(1)}</td></tr>`).join('');
  return `<section class="boardMod modParity"><header><h3>Conference parity</h3><span>every rated league</span></header>
<table class="tsTable"><thead><tr><th>Conference</th><th>Spread</th><th>Best</th><th>Worst</th></tr></thead><tbody>${body}</tbody></table>
</section>`;
}

function collegeModules(){
  // Upset of the week leads: CSS columns fill in source order, so first in this
  // array is the top of the left column.
  const cards=[modUpsetOfWeek(),modTopPick(),modMyPicks(),modStatOfWeek(),modNotable(),modRatingScatter(),modConferenceStrength(),modBallot(),modTop25(),modUpsets(),modToughestSchedules(),modConferenceTable(),modConferenceParity()].filter(Boolean);
  return cards.length?`<div class="boardMods">${cards.join('')}</div>`:'';
}

/* Research page layout.
   One reading order instead of eleven equal cards: featured read, then the
   week's opportunities beside a narrow rail, then the rating/schedule chart,
   then conference context, then reference data. Nothing is dropped -- longer
   lists sit behind "View all" and the conference views behind tabs. Colour
   carries meaning only: green for the model's signal, red for a miss. */
// One "View all" pattern everywhere: the extra rows live in the same list
// (so columns stay aligned) and a visible button toggles them.
function rsMoreBtn(total,label,title){
  return `<button type="button" class="rsMoreBtn" aria-haspopup="dialog" data-title="${esc(title)}" onclick="rsOpenAll(this)">${esc(label)} ${total} <span aria-hidden="true">→</span></button>`;
}
/* "View all" opens the complete list in its own window rather than growing
   the section in place. The list is cloned from the section, so the window
   shows exactly the same rows and columns, just all of them. */
// The full-season lists (pace, efficiency, shooting defense) each built every
// team's row -- ~1,400 hidden rows and 740KB of the Research page's 1.4MB --
// only for "View all" to copy them. The rows past the preview are now kept as
// markup and only parsed when that window opens. rsDeferredList() returns the
// preview rows plus a data-rs-more key on the list that holds the rest. Given
// a render function, `rows` are plain records and the rest are not even turned
// into markup until they are asked for (rsDeferredHTML).
const RS_DEFERRED_ROWS=new Map();let RS_DEFERRED_SEQ=0;
function rsDeferredList(rows,shown,render=x=>x){
  if(rows.length<=shown)return {attr:'',html:rows.map((x,i)=>render(x,i)).join('')};
  const key='rs'+(++RS_DEFERRED_SEQ);RS_DEFERRED_ROWS.set(key,()=>rows.slice(shown).map((x,i)=>render(x,i+shown)).join(''));
  return {attr:` data-rs-more="${key}"`,html:rows.slice(0,shown).map((x,i)=>render(x,i)).join('')};
}
function rsDeferredHTML(key){return RS_DEFERRED_ROWS.get(key)?.()||''}
function rsOpenAll(btn){
  const box=btn.closest('.rsExpandable');if(!box)return;
  const title=btn.dataset.title||'All';
  const body=document.createElement('div');
  box.querySelectorAll(':scope > .rsSchedHead, :scope > .rsConfHead, :scope > .rsScrollX, :scope > ul, :scope > ol').forEach(el=>{
    const c=el.cloneNode(true);
    [c,...c.querySelectorAll('[data-rs-more]')].filter(list=>list.dataset?.rsMore).forEach(list=>{list.insertAdjacentHTML('beforeend',rsDeferredHTML(list.dataset.rsMore));list.removeAttribute('data-rs-more')});
    c.querySelectorAll('.rsExtra').forEach(x=>x.classList.remove('rsExtra'));body.appendChild(c);
  });
  rsShowDialog(title,[...body.childNodes],btn);
}
// The one "View all" window every Research list opens into.
function rsShowDialog(title,nodes,opener){
  let dlg=document.getElementById('rsAllDialog');
  if(!dlg){
    dlg=document.createElement('div');dlg.id='rsAllDialog';dlg.className='rsDialog';dlg.hidden=true;
    dlg.innerHTML=`<div class="rsDialogSheet" role="dialog" aria-modal="true" aria-labelledby="rsDialogTitle" tabindex="-1"><div class="rsDialogHead"><h2 id="rsDialogTitle" class="seclbl"></h2><button type="button" class="rsDialogClose" aria-label="Close">×</button></div><div class="rsDialogBody"></div></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.rsDialogClose'))rsCloseAll()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.hidden)rsCloseAll()});
  }
  dlg.querySelector('#rsDialogTitle').textContent=title;
  dlg.querySelector('.rsDialogBody').replaceChildren(...nodes);
  dlg._opener=opener;dlg.hidden=false;document.body.classList.add('modalOpen');
  dlg.querySelector('.rsDialogSheet').focus();
}
function rsCloseAll(){
  const dlg=document.getElementById('rsAllDialog');if(!dlg)return;
  dlg.hidden=true;document.body.classList.toggle('modalOpen',!!document.querySelector('.matchModal.show'));dlg._opener?.focus();
}
function rsHead(label,aside){
  return `<div class="rsHead"><h2 class="seclbl">${label}</h2>${aside?`<span class="rsAside">${aside}</span>`:''}</div>`;
}
// Word prefixes of every ranked team's full name: a name found here is
// already a school name with no mascot ("Kansas City", "Oral Roberts",
// "North Carolina Central"), so nothing is cut from it (2026-12-16: the
// finals file's names read "Kansas", "Oral" and "North Carolina").
const RS_SCHOOL_PREFIX={table:null,set:null,full:null};
function rsIsSchoolName(s){
  const table=typeof collegeRankingTable==='function'?collegeRankingTable():null;
  if(RS_SCHOOL_PREFIX.table!==table){
    RS_SCHOOL_PREFIX.table=table;const set=new Set(),full=new Set();
    for(const r of table?.rankings||[]){const w=String(r.name||'').split(' ');full.add(r.name);for(let i=1;i<w.length;i++)set.add(w.slice(0,i).join(' '))}
    RS_SCHOOL_PREFIX.set=set;RS_SCHOOL_PREFIX.full=full;
  }
  return RS_SCHOOL_PREFIX.set.has(s)&&!RS_SCHOOL_PREFIX.full.has(s);
}
function rsShortName(name){
  // "Texas A&M Aggies" -> "Texas A&M". Nicknames are the last word, or two
  // for the handful of two-word nicknames.
  const s=String(name||'');
  // Long Beach State's teams are "the Beach"; every other Beach is a place.
  if(s==='Long Beach State Beach')return 'Long Beach State';
  if(s.includes(' ')&&rsIsSchoolName(s))return s;
  const two=/(Crimson Tide|Delta Devils|Blue Devils|Tar Heels|Yellow Jackets|Red Raiders|Horned Frogs|Golden Gophers|Nittany Lions|Fighting Irish|Sun Devils|Demon Deacons|Mean Green|Black Knights|Golden Hurricane|Scarlet Knights|Ragin' Cajuns|Ragin Cajuns|Red Wolves|Golden Eagles|Golden Flashes|Blue Raiders|Green Wave|Rainbow Warriors|Blue Hens|Thundering Herd|Red Storm|Fighting Illini|Fighting Hawks|Fighting Camels|Golden Bears|Golden Griffins|Mountain Hawks|Screaming Eagles|Blue Hose|Golden Lions|Purple Eagles|Big Green|Big Red|River Hawks|Red Flash|Blue Demons|Golden Grizzlies|Great Danes|Purple Aces|Runnin' Bulldogs|Black Bears|Red Foxes|Wolf Pack|Fighting [A-Z][a-z]+|Battling Bishops|Crimson Wave|Crimson Pride|Blue Hawks|Blue Bears|Blue Jays|Red Dragons|Red Devils|Golden Bulls|Green Terror|War Hawks|Mighty Macs|Mighty Banyans|Soaring Eagles|Flying Fleet|Boll Weevils|Mountain Lions|Ramblin' Rams)$/;
  const m=s.match(two);
  if(m)return s.slice(0,-m[0].length).trim()||s;
  const parts=s.split(' ');
  // A name with no nickname ("Michigan State", "Texas Tech") keeps its last
  // word: it is part of the school's name, not a mascot.
  if(/^(State|St\.?|Tech|A&M|Southern|Christian|Atlantic|International|Carolina|Kentucky|Illinois|Michigan|Mississippi|Florida|Texas|Virginia|Dakota|Forest|Dominion|Dame|Miss|Force|Madison|Tennessee|Houston|College|Citadel|Monroe|Mexico|Alabama|Georgia|Utah|Arizona|Iowa|Ohio|Colorado|Indiana|Kansas|Louisiana|Oklahoma|Oregon|Washington|Wisconsin|Nevada|Idaho|Montana|Arkansas|Missouri|Maine|Island|Jersey|York|Orleans|Diego|Jose|Francisco|Antonio|Paso|Beach|Valley|Peay|Morris|Point|Lafayette|Crosse|Green|\(OH\)|\(FL\)|\(PA\))$/.test(parts[parts.length-1]))return s;
  // "St. Bonaventure" has no nickname to drop: cutting it leaves "St." (1211E).
  const cut=parts.slice(0,-1).join(' ');
  return parts.length>1&&!/\.$/.test(cut)?cut:s;
}
/* Every Research panel says what kind of number it holds. Live reads move
   until kickoff; "only" figures use this season's games; blended ones are
   power ratings with last season carried forward; graded
   figures are locked picks scored after the final. Mixing them up is the
   easiest way to misread the page, so the label is never left out. */
// What each Research section is built from, stated on its badge. Power
// ratings carry last season forward and are updated by this season's games;
// play-by-play sections use this season's games only.
// Research methodology: what a reader needs to read the page, closed by
// default. It explains the displays, not how the model or ratings are built.
function rsMethodology(football){
  const yr=String(collegeRankingTable()?.season||new Date().getFullYear());
  const col1=''
    +`<p><b>Power rating.</b> Points better than an average team against an average opponent, adjusted for who each team played. It starts from last season and updates with every ${yr} game, so early on it still leans on last year.</p>`
    +`<p><b>Strength of schedule.</b> The average rating of the opponents a team has faced.</p>`
    +`<p><b>Groups.</b> The four groups beside a chart compare each team with the middle team on both measures.</p>`
    +`<p><b>Luck.</b> Wins above or below what a team's points scored and allowed would normally give.</p>`
    +(RS_TOPIC==='compare'?`<p><b>Compare.</b> The rating gap becomes a projected margin, ${football?'at 0.85 points per rating point, and home field adds about 3 points. Real margins land about 17 points':'and home court adds 3.2 points. Real margins land about 11 points'} either side of it. It uses the rating only, so injuries, rest and travel are not in it, and a forecast on the Games tab can differ. <a class="tpPageLink" href="/${football?'college-football':'college-basketball'}/data/">Every rating as CSV <span aria-hidden="true">→</span></a></p>`:'');
  const col2=''
    +(football?`<p><b>Success rate.</b> The share of plays that gain enough to stay on schedule for a first down. <b>Net points per success</b> is how much a successful play is worth on average.</p>`
      +`<p><b>Stopped plays.</b> The share of plays a defense keeps short of success. Offense and defense numbers are adjusted for the opponents faced.</p>`
      :`<p><b>Contender zone.</b> Road form is a team's away-game results per 100 possessions, adjusted for each opponent's rating. The zone is the top 5% in both road form and rating. Over the 2022–26 tournaments it held every champion on Selection Sunday, but a zone drawn from the rating alone did almost as well, so it describes teams rather than predicts.</p>`
      +`<p><b>Heat index.</b> A team's last five games, each adjusted for the opponent, minus its own rating, in points per 100 possessions. Tested on 2022–26, about 8% of a team's heat carried into its next two weeks beyond the rating, so it shows who is playing above or below their level rather than predicting.</p>`);
  return `<details class="scMethod"><summary>Methodology <span aria-hidden="true">ⓘ</span></summary><div class="scMethodGrid"><div class="scMethodCol">${col1}</div><div class="scMethodCol">${col2}</div></div></details>`;
}
function rsChip(kind){
  const yr=String(collegeRankingTable()?.season||new Date().getFullYear());
  const t={live:['Live','Moves until kickoff'],season:['Season to date','Results so far this season'],
    current:['Season',`Built from ${yr} games only`],
    blend:['Rating',`Power rating: last season carried forward, updated by every ${yr} result`],
    graded:['Graded','Locked before kickoff, scored after the final']}[kind];
  return t?`<span class="rsChip rsChip-${kind}" title="${t[1]}">${t[0]}</span>`:'';
}
// Research titles capitalise every word except "vs". Only letters at the
// start of a word change, so HTML entities (&amp;) and numbers are untouched.
function rsTitleCase(t){return String(t).replace(/(^|[\s(/–-])([a-z])([a-z']*)/g,(m,pre,c,rest)=>(c+rest)==='vs'?m:pre+c.toUpperCase()+rest)}
// phoneTitle: shown instead of title on phones, where a group panel stands in
// for the chart it sits beside on desktop.
// share: a research-share.js card kind; the chart gets a Share button.
function rsTop(title,kind,aside,phoneTitle,share){
  const t=phoneTitle?`<span class="rsDeskTitle">${rsTitleCase(title)}</span><span class="rsPhoneTitle">${rsTitleCase(phoneTitle)}</span>`:rsTitleCase(title);
  return `<div class="rsTop"><h3 class="rsTitle">${t}</h3><span class="rsTopAside">${aside?`<span class="rsAside">${aside}</span>`:''}${share&&typeof rsShareBtn==='function'?rsShareBtn(share):''}</span></div>`;
}
// Under a Research filter the featured game is the next game of a filtered
// team (the biggest Matchday-market gap first), never a game outside it.
// How little a game with no market number is worth showing: two well-rated teams
// and an open result come first, a team outside the ratings last.
function rsGameDull(p){
  const a=rsTeamRowFor(p.home),b=rsTeamRowFor(p.away);
  return a&&b?Number(a.rank)+Number(b.rank)+4*Math.max(0,Math.abs(Number(p.model_pct)-50)-20):1e4;
}
function rsFeaturedFiltered(){
  const picks=typeof MATCHDAY_TRDLAB_PICKS!=='undefined'&&typeof bbSportRows==='function'?bbSportRows(MATCHDAY_TRDLAB_PICKS):[];
  const now=Date.now(),week=now+7*86400000;
  const cand=picks.filter(p=>{const t=Date.parse(p.kickoff);return t>now&&t<week&&p.model_pct!=null&&(rsTeamOK(p.home)||rsTeamOK(p.away))});
  if(!cand.length)return null;
  const gap=p=>p.edge_points==null?-1:Math.abs(Number(p.edge_points));
  cand.sort((a,b)=>gap(b)-gap(a)||rsGameDull(a)-rsGameDull(b)||Date.parse(a.kickoff)-Date.parse(b.kickoff));
  const p=cand[0];
  const m=(DATA?.matches||[]).find(x=>typeof bbNameMatches==='function'&&bbNameMatches(x.home?.name,p.home)&&bbNameMatches(x.away?.name,p.away))||{home:{name:p.home},away:{name:p.away},kickoff:p.kickoff};
  return {m,p};
}
// The featured game, or the week's widest gap with the market when there is none.
function rsFeaturedPair(){
  return (rsTeamFilterOn()?null:featuredPick(currentSportKey()==='ncaam'))||rsFeaturedFiltered();
}
/* Model–market watch: the week's largest disagreements with the price.
   Framed as research on purpose -- these are calls to watch and grade, and
   the engine's own caveat says disagreement of this kind has graded worse. */
// Power Four mix: the owner's rule for the Research lists (2026-11-06) --
// Power Four (SEC, Big Ten, Big 12, ACC) and everyone else alternate, so
// neither side crowds out the other. Football rankings mark them tier
// "power"; basketball rankings carry the conference name.
const RS_P4_CONFERENCE=/^(southeastern|atlantic coast|big 12|big ten)( conference)?$|^(sec|acc)$/i;
// Answers are kept per rankings table: Research asks about the same teams a
// few hundred times per render, each a scan of every ranked row.
const RS_P4_CACHE=new WeakMap();
function rsIsP4(name){
  const rows=(typeof collegeRankingTable==='function'?collegeRankingTable():null)?.rankings||[];
  const cache=listCache(RS_P4_CACHE,rows,()=>new Map());
  const label=String(name||'');if(cache.has(label))return cache.get(label);
  const key=teamKey(name);
  const row=rows.find(r=>teamKey(r.name)===key)||rows.find(r=>typeof bbNameMatches==='function'&&bbNameMatches(r.name,name));
  const answer=!!row&&(String(row.tier||'')==='power'||RS_P4_CONFERENCE.test(String(row.conference||'').trim()));
  cache.set(label,answer);return answer;
}
function rsHasP4(...names){return names.some(n=>n&&rsIsP4(n))}
// Alternate Power Four and other rows, each side keeping its own order; when
// one side runs out the other fills the rest.
function rsMixP4(list,isP4,n=Infinity){
  const a=list.filter(isP4),b=list.filter(x=>!isP4(x)),out=[];
  for(let i=0;out.length<n&&(i<a.length||i<b.length);i++){
    if(i<a.length)out.push(a[i]);
    if(out.length<n&&i<b.length)out.push(b[i]);
  }
  return out;
}
function rsWatchCalls(){
  const u=(typeof MATCHDAY_TRDLAB_UPSET!=='undefined')?MATCHDAY_TRDLAB_UPSET:null;
  // The featured read already covers its game, so that game never repeats here.
  const fp=rsFeaturedPair();
  const featured=fp?[fp.m?.home?.name||fp.p?.home,fp.m?.away?.name||fp.p?.away].filter(Boolean):[];
  const isFeatured=c=>featured.length===2&&featured.every(n=>bbNameMatches(n,c.home)||bbNameMatches(n,c.away));
  const calls=(u&&u.available?bbSportRows((u.picks&&u.picks.length)?u.picks:[u.pick].filter(Boolean)):[]).filter(c=>!isFeatured(c)&&Date.parse(c.kickoff)>Date.now()&&(rsTeamOK(c.home)||rsTeamOK(c.away)));
  // Always four: the engine's upset card can carry fewer, so the list is
  // filled from this week's picks with the same rule -- an underdog the model
  // rates above the market -- by the size of that gap.
  const WATCH=4;
  const gameP4=c=>rsHasP4(c.home,c.away);
  const mixed=()=>calls.some(gameP4)&&calls.some(c=>!gameP4(c));
  if(calls.length<WATCH||!mixed()){
    const picks=(typeof MATCHDAY_TRDLAB_PICKS!=='undefined'?bbSportRows(MATCHDAY_TRDLAB_PICKS):[])||[];
    const now=Date.now(),week=now+7*86400000,have=new Set(calls.map(c=>teamKey(c.selection)));
    const extra=picks.map(p=>{
      const mk=Number(p.market_pct),md=Number(p.model_pct),t=Date.parse(p.kickoff||'');
      // A missing price arrives as 0; a real contest has the underdog at 15% or more.
      if(!Number.isFinite(mk)||!Number.isFinite(md)||mk<=0||mk>=100||!(t>now&&t<week))return null;
      const pickIsDog=mk<50,other=(p.sides||[]).find(s=>s.selection&&!bbNameMatches(s.selection,p.pick_name))?.selection;
      const sel=pickIsDog?p.pick_name:other,model=pickIsDog?md:100-md,market=pickIsDog?mk:100-mk;
      if(!sel||!(model>market)||market>=50||market<15)return null;
      // The side's own spelling can differ from the game's ("Kansas St Wildcats"
      // against "Kansas State Wildcats"); the row names the game's team.
      const team=[p.home,p.away].find(n=>n&&bbNameMatches(n,sel))||sel;
      return {selection:team,home:p.home,away:p.away,kickoff:p.kickoff,model_pct:model,market_pct:market,disagreement_points:model-market};
    }).filter(c=>c&&!have.has(teamKey(c.selection))&&!isFeatured(c)&&(rsTeamOK(c.home)||rsTeamOK(c.away)))
      .sort((a,b)=>b.disagreement_points-a.disagreement_points);
    calls.push(...extra);
  }
  if(currentSportKey()==='ncaam'&&(calls.length<WATCH||!mixed())){
    const upcoming=bbSportRows(MATCHDAY_TRDLAB_PICKS).filter(p=>Date.parse(p.kickoff)>Date.now()&&p.model_pct!=null&&!isFeatured(p)&&(rsTeamOK(p.home)||rsTeamOK(p.away)));
    const key=p=>[teamKey(p.home),teamKey(p.away)].sort().join('|')+'|'+String(p.kickoff).slice(0,10);
    const seen=new Set(calls.map(key)),soon=p=>Date.parse(p.kickoff)<Date.now()+7*86400000;
    const candidates=upcoming.map(p=>{
      const priced=p.market_pct>0&&p.market_pct<100;
      const flip=priced&&p.model_pct<p.market_pct;
      const other=bbNameMatches(p.pick_name,p.home)?p.away:p.home;
      return {...p,selection:flip?other:p.pick_name,model_pct:flip?100-p.model_pct:p.model_pct,
        market_pct:priced?(flip?100-p.market_pct:p.market_pct):null,
        disagreement_points:priced?Math.abs(p.model_pct-p.market_pct):null};
    }).sort((a,b)=>Number(b.market_pct!=null)-Number(a.market_pct!=null)||Number(soon(b))-Number(soon(a))
      ||b.disagreement_points-a.disagreement_points||rsGameDull(a)-rsGameDull(b)||Date.parse(a.kickoff)-Date.parse(b.kickoff));
    for(const p of candidates){
      if(!seen.has(key(p))){calls.push(p);seen.add(key(p));}
    }
  }
  // Engine calls lead each side; Power Four and other games alternate.
  // Without the market's number a row is one bar tall, so a fifth game fits.
  const four=rsMixP4(calls,gameP4,WATCH);
  calls.splice(0,calls.length,...(four.some(c=>c.market_pct!=null)?four:rsMixP4(calls,gameP4,WATCH+1)));
  return calls;
}
// [label, record] for the graded picks that agreed and disagreed with the market.
function rsWatchRecord(){
  // How disagreement has actually graded, so the live list is read against
  // the record rather than as a tip sheet.
  const sc=typeof trdlabScorecard==='function'?trdlabScorecard():null;
  // Disagreeing with the market's pick is the same as backing its underdog in a
  // two-team game, so one row covers both; the whole record closes the list.
  const vm=sc?.versus_market||{};
  // Picks the market never had a number for sit in neither split; their own
  // row closes the gap so the three rows above add up to All picks.
  const rest=(()=>{const all=sc?.record,a=vm.agreed_with_market,d=vm.disagreed_with_market;if(!all||!a||!d)return null;
    const w=Number(all.wins)-Number(a.wins||0)-Number(d.wins||0),l=Number(all.losses)-Number(a.losses||0)-Number(d.losses||0);
    return w>=0&&l>=0&&w+l>0?{wins:w,losses:l,picks:w+l,hit_rate_pct:100*w/(w+l)}:null})();
  // Under a Research filter the record is recounted from the graded games of
  // the filtered teams only, so this side follows the filter too.
  let filtered=null;
  if(rsTeamFilterOn()&&sc){
    const rec=(sc.recent||[]).filter(r=>['win','loss'].includes(r.result)&&String(r.event_name||'').split(' at ').some(n=>n&&rsTeamOK(n.trim())));
    const tally=f=>{const g=rec.filter(f),w=g.filter(r=>r.result==='win').length;return {wins:w,losses:g.length-w,picks:g.length,hit_rate_pct:g.length?100*w/g.length:0}};
    const mk=r=>r.market_probability_pct==null?NaN:Number(r.market_probability_pct);
    filtered=[['Agreed with market',tally(r=>mk(r)>=50)],['Disagreed with market',tally(r=>mk(r)<50)],['No market to compare',tally(r=>!Number.isFinite(mk(r)))],['All picks',tally(()=>true)]];
  }
  return (filtered||[['Agreed with market',vm.agreed_with_market],['Disagreed with market',vm.disagreed_with_market],['No market to compare',rest],['All picks',sc?.record]])
    .filter(([,b])=>b&&b.picks);
}
// Every win by a team the market gave less than an even chance, longest odds first.
function rsUpsetsData(){
  const board=(typeof MATCHDAY_TRDLAB_UPSETS!=='undefined'&&MATCHDAY_TRDLAB_UPSETS)||{};
  let shots=String(DATA.comp_key||'').toUpperCase()==='NCAAF'?(board.upsets||[]).slice().sort((a,b)=>a.winner_pregame_pct-b.winner_pregame_pct):(trdlabScorecard()?.recent||[]).flatMap(r=>{
    if(!['win','loss'].includes(r.result)||r.market_probability_pct==null)return [];
    const [away,home]=String(r.event_name).split(' at ');
    const scores=String(r.score).split(/[\u2013-]/).map(Number);
    if(!home||scores.length!==2||!scores.every(Number.isFinite)||scores[0]===scores[1])return [];
    const chance=r.result==='win'?Number(r.market_probability_pct):100-Number(r.market_probability_pct);
    if(!(chance>0&&chance<=45))return [];
    const homeWon=scores[0]>scores[1];
    return [{winner:homeWon?home:away,loser:homeWon?away:home,winner_score:Math.max(...scores),loser_score:Math.min(...scores),winner_pregame_pct:chance,played_on:r.starts_at}];
  }).sort((a,b)=>a.winner_pregame_pct-b.winner_pregame_pct);
  return shots.filter(x=>rsTeamOK(x.winner)||rsTeamOK(x.loser));
}
/* One team filter for the whole Research page (1216P). It filters the data
   each panel and chart is built from, so the share images follow it too.
   Thresholds that keep a chart readable over the full field relax to four
   teams under a filter, and a panel left with too few teams shows a short
   placeholder instead of vanishing, so the grid keeps its shape. Medians and
   cuts that are defined over the whole field (the contender zone) stay so. */
let RS_TEAM_FILTER={sport:'',v:'all'};
const RS_TEAM_FILTER_CACHE={table:null,byName:null,find:null,looked:null};
function rsTeamFilterValue(){return RS_TEAM_FILTER.sport===currentSportKey()?RS_TEAM_FILTER.v:'all'}
function rsTeamFilterOn(){return rsTeamFilterValue()!=='all'}
// Under a filter any panel with at least one team shows it (FBS Independents
// has three teams; owner, 2026-12-17: "fix across all conferences").
function rsFilterMin(n){return rsTeamFilterOn()?Math.min(n,1):n}
function rsTeamRowFor(name){
  const table=collegeRankingTable(),rows=table?.rankings||[];
  if(RS_TEAM_FILTER_CACHE.table!==table){
    RS_TEAM_FILTER_CACHE.table=table;RS_TEAM_FILTER_CACHE.byName=new Map(rows.map(r=>[r.name,r]));
    RS_TEAM_FILTER_CACHE.find=bbNameFinder(rows,r=>r.name);RS_TEAM_FILTER_CACHE.looked=new Map();
  }
  const hit=RS_TEAM_FILTER_CACHE.byName.get(name);if(hit)return hit;
  // Each other spelling is worked out once: a filter asks for every team in
  // every final, and reading the whole table each time took 600ms (1227H).
  const looked=RS_TEAM_FILTER_CACHE.looked;
  if(!looked.has(name))looked.set(name,rsTeamRowLookup(rows,name));
  return looked.get(name);
}
function rsTeamRowLookup(rows,name){
  // Whole words first: "Jackson State" is Jackson State Tigers, never
  // Jacksonville State, and "Southern" is Southern Jaguars, not Southern
  // Illinois (the loose finder let both through the filter, 2026-12-16).
  const norm=x=>String(x||'').toLowerCase().replace(/[.'’]/g,'').replace(/&/g,'and').replace(/\s+/g,' ').trim();
  const n=norm(name);
  if(n){const c=rows.filter(r=>{const f=norm(r.name);return f===n||f.startsWith(n+' ')});
    if(c.length){c.sort((a,b)=>a.name.split(' ').length-b.name.split(' ').length);
      if(c.length===1||c[0].name.split(' ').length<c[1].name.split(' ').length)return c[0];}}
  return RS_TEAM_FILTER_CACHE.find(name);
}
function rsTeamOK(name){
  const v=rsTeamFilterValue();if(v==='all')return true;
  const r=rsTeamRowFor(name);if(!r)return false;
  if(v.startsWith('top:'))return Number(r.rank)<=Number(v.slice(4));
  if(v==='tier:power')return String(r.tier||'')==='power'||RS_P4_CONFERENCE.test(String(r.conference||'').trim());
  if(v==='tier:g5')return !(String(r.tier||'')==='power'||RS_P4_CONFERENCE.test(String(r.conference||'').trim()));
  if(v.startsWith('conf:'))return String(r.conference||'')===v.slice(5);
  return true;
}
function rsTeamFilterLabel(){
  const v=rsTeamFilterValue();if(v==='all')return '';
  if(v.startsWith('top:'))return `Power top ${v.slice(4)}`;
  if(v==='tier:power')return 'Power Four';
  if(v==='tier:g5')return 'Group of Five';
  return `${v.slice(5).replace(/ Conference$/,'')} only`;
}
// One menu for the whole filter, at the end of the topic bar.
function rsTeamFilterMenu(football,off){
  const v=rsTeamFilterValue(),opt=(val,label)=>`<option value="${esc(val)}"${v===val?' selected':''}>${esc(label)}</option>`;
  const confs=[...new Set((collegeRankingTable()?.rankings||[]).map(r=>r.conference).filter(Boolean))].sort();
  return `<select class="rsTeamFilter" aria-label="Filter teams across Research"${v==='all'||off?'':' data-on="1"'}${off?' disabled':''} onchange="rsTeamFilterSet(this.value)">${opt('all','All teams')}`
    +`<optgroup label="By rating">${opt('top:25','Top 25')}${opt('top:50','Top 50')}${football?'':opt('top:100','Top 100')}</optgroup>`
    +(football?`<optgroup label="By level">${opt('tier:power','Power Four')}${opt('tier:g5','Group of Five')}</optgroup>`:'')
    +(confs.length?`<optgroup label="By conference">${confs.map(c=>opt('conf:'+c,c)).join('')}</optgroup>`:'')+`</select>`;
}
function rsTeamFilterSet(v){
  RS_TEAM_FILTER={sport:currentSportKey(),v:v||'all'};
  if(!rsResearchRedraw())return;
  document.querySelector('#view-news .rsTeamFilter')?.focus({preventScroll:true});
}
/* Risers & fallers data, shared by the block and its share card. up/down are
   the full sorted lists; the block shows three of each, the card five, and
   rsMixP4 keeps the first three of five the same three. */
function rsMoversData(){
  const table=collegeRankingTable();
  const all=(table?.rankings||[]).filter(r=>rsTeamOK(r.name));
  const p4=r=>String(r.tier||'')==='power'||RS_P4_CONFERENCE.test(String(r.conference||'').trim());
  const rows=all.filter(r=>Number.isFinite(Number(r.movement_since_preseason)));
  const byMove=rows.slice().sort((a,b)=>Number(b.movement_since_preseason)-Number(a.movement_since_preseason));
  const riser=byMove[0];
  if(!riser||Number(riser.movement_since_preseason)<=0)return null;
  const path=[riser.preseason_rank!=null?`<span><em>Preseason</em>#${riser.preseason_rank}</span>`:'',
    riser.previous_rank!=null?`<span><em>Last week</em>#${riser.previous_rank}</span>`:'',
    `<span class="rsSignal"><em>Now</em>#${riser.rank}</span>`].filter(Boolean).join('<i aria-hidden="true">→</i>');
  // This week's moves: power rating places gained or lost since the previous
  // edition. Only drawn when a previous edition exists.
  // Weekly moves only once games are played; before that they are model changes.
  const played=all.some(r=>Number(r.season_games)>0||Number(r.wins)+Number(r.losses)>0);
  const weekly=played?all.filter(r=>Number.isFinite(Number(r.movement))&&Number(r.movement)!==0):[];
  const usePreseason=currentSportKey()==='ncaam'&&!weekly.length;
  const field=usePreseason?'movement_since_preseason':'movement';
  const moves=usePreseason?rows:weekly;
  const period=usePreseason?'Since preseason':'This week';
  const upAll=moves.filter(r=>Number(r[field])>0).sort((a,b)=>Number(b[field])-Number(a[field]));
  const downAll=moves.filter(r=>Number(r[field])<0).sort((a,b)=>Number(a[field])-Number(b[field]));
  const hasPrevious=all.some(r=>r.previous_rank!=null&&Number.isFinite(Number(r.previous_rank)));
  return {riser,climbers:byMove.filter(r=>Number(r.movement_since_preseason)>0&&r.preseason_rank!=null).slice(0,3),path,played,field,period,hasPrevious,
    up:n=>rsMixP4(upAll,p4,n),down:n=>rsMixP4(downAll,p4,n)};
}
// Small tick numbers on both chart axes: "nice" steps (1, 2 or 5 x 10^n)
// that land inside the data range, drawn faint so the dots stay the subject.
function rsNiceTicks(lo,hi,n=5){
  const span=(hi-lo)||1,raw=span/(n-1),mag=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/mag;
  const step=(f<1.5?1:f<3.5?2:f<7.5?5:10)*mag,out=[];
  for(let v=Math.ceil(lo/step)*step;v<=hi+step*1e-9;v+=step)out.push(+v.toFixed(10));
  return out;
}
function rsAxisTicks(sx,sy,x0,x1,y0,y1,W,H,PL,PB,fx,fy){
  return rsNiceTicks(x0,x1).map(v=>`<text class="scTick" x="${sx(v).toFixed(1)}" y="${H-PB+15}" text-anchor="middle">${fx(v)}</text>`).join('')
    +rsNiceTicks(y0,y1).map(v=>`<text class="scTick" x="${PL-6}" y="${(sy(v)+3.5).toFixed(1)}" text-anchor="end">${fy(v)}</text>`).join('');
}
/* Zoomable scatter charts. The full chart shows every team, the top ten in
   the power rating as logos; tapping one of the four median-split corners
   redraws the chart around just that group, every team as its own logo.
   Each chart supplies its points, medians, axis formats and corner names. */
const RS_ZOOM_CHARTS={
  hoopsDefense(){
    const pts=rsBasketballTeams().filter(t=>[t.def_efg,t.def_tov_rate,t.def_orb_rate].every(v=>v!=null)).map(t=>{
      const name=t.name,x=100*t.def_efg,y=100*t.def_tov_rate,drb=100*(1-t.def_orb_rate);
      return {name,row:{games:t.games,drb},x,y,
        data:`data-m1l="Opponent eFG%" data-m1="${x.toFixed(1)}%" data-m2l="Turnovers forced" data-m2="${y.toFixed(1)}%" data-m3l="Defensive rebound rate" data-m3="${drb.toFixed(1)}%" data-games="${t.games}"`};
    });
    if(!pts.length)return null;
    return {pts,mx:rsMedian(pts.map(p=>p.x)),my:rsMedian(pts.map(p=>p.y)),
      fx:v=>v.toFixed(0)+'%',fy:v=>v.toFixed(0)+'%',xl:'Opponent effective FG% (lower is better)',yl:'Turnovers forced per 100 possessions',
      groups:{e:'Pressure · more made',s:'Pressure · fewer made',t:'Less pressure · more made',u:'Less pressure · fewer made'}};
  },
  rating(){
    const rows=((typeof collegeRankingTable==='function'?collegeRankingTable():null)?.rankings||[])
      .filter(r=>Number.isFinite(Number(r.rating))&&Number.isFinite(Number(r.sos)));
    // Medians stay those of the whole field, so a filtered team keeps its corner.
    const kept=rows.filter(r=>rsTeamOK(r.name));
    if(rows.length<12||kept.length<rsFilterMin(12))return null;
    const pts=kept.map(r=>({name:r.name,row:r,x:Number(r.sos),y:Number(r.rating),
      data:`data-rating="${Number(r.rating).toFixed(2)}" data-sos="${Number(r.sos).toFixed(2)}"`}));
    return {pts,mx:rsMedian(rows.map(r=>Number(r.sos))),my:rsMedian(rows.map(r=>Number(r.rating))),
      fx:v=>v.toFixed(Number.isInteger(v)?0:1),fy:v=>v.toFixed(Number.isInteger(v)?0:1),
      xl:'strength of schedule →',yl:'rating →',
      groups:{e:'Earned it',s:'Soft schedule',t:'Tested, fell short',u:'Unproven'}};
  },
  efficiency(){
    const D=rsEfficiencyData();if(!D)return null;
    const pts=D.rows.map(r=>({name:r.name,row:r.row||{},x:r.x,y:r.y,
      data:`data-m1l="Success rate" data-m1="${(r.x*100).toFixed(1)}%" data-m2l="Net pts / success" data-m2="${rsSigned(r.y,2)}"`}));
    return {pts,mx:D.mx,my:D.my,
      fx:v=>Math.round(v*100)+'%',fy:v=>(v>0?'+':'')+v.toFixed(Math.abs(v)<1&&!Number.isInteger(v*10)?2:1),
      xl:'success rate →',yl:'net points per success →',
      groups:{e:'Efficient and nets a lot',s:'Scores in bursts',t:'Moves the chains',u:'Struggling'},
      // Phone corners have half the width; the full name stays in the zoomed header.
      short:{e:'Efficient',s:'Bursts',t:'Chain movers',u:'Struggling'}};
  },
  // Luck: how a team's points scored and allowed say it should win (x)
  // against wins above or below that (y). The flat line is zero luck, not a median.
  luckChart(){
    const D=typeof rsResumeData==='function'?rsResumeData():null;if(!D)return null;
    const pts=D.teams.map(t=>({name:t.name,row:t.row,x:t.expPct*100,y:t.luck,
      data:`data-m1l="Luck" data-m1="${rsSigned(t.luck,1)} wins" data-m2l="Record" data-m2="${esc(t.record)}" data-m3l="Points-based win %" data-m3="${Math.round(t.expPct*100)}%" data-games="${t.games}"`}));
    if(pts.length<rsFilterMin(12))return null;
    return {pts,mx:rsMedian(pts.map(p=>p.x)),my:0,
      fx:v=>Math.round(v)+'%',fy:v=>(v>0?'+':'')+v.toFixed(Math.abs(v)<10&&!Number.isInteger(v)?1:0),
      xl:'points-based win % →',yl:'luck, in wins →',
      groups:{e:'Good and lucky',s:'Lucky',t:'Good but unlucky',u:'Unlucky'},
      short:{e:'Good, lucky',s:'Lucky',t:'Unlucky, good',u:'Unlucky'}};
  },
  contender(){
    const D=rsContenderData();if(!D)return null;
    const pts=D.teams.filter(t=>rsTeamOK(t.name)).map(t=>({name:t.name,row:t.row,x:t.road,y:t.rating,zone:t.zone,
      data:`data-m1l="Rating" data-m1="${t.rating.toFixed(1)}" data-m2l="Road form" data-m2="${rsSigned(t.road,1)}" data-m3l="Road games" data-m3="${t.n}" data-games="${esc(t.row.season_games??'')}"`}));
    // The zone stands in for the median lines; mx/my keep the shared helpers safe.
    return {pts,mx:D.cutRoad,my:D.cutRating,zone:{x:D.cutRoad,y:D.cutRating,n:pts.filter(p=>p.zone).length},
      logoIf:p=>p.zone||Number(p.row?.rank)<=10,
      // Tapping the zone zooms to its neighbourhood: the top 12.5% on both
      // measures, so the teams just outside sit beside the ones inside.
      zoomSet:()=>pts.filter(p=>p.y>=D.wideRating&&p.x>=D.wideRoad),
      fx:v=>(v>0?'+':'')+v.toFixed(0),fy:v=>v.toFixed(0),
      xl:'road form, per 100 possessions →',yl:'rating →',groups:{z:'Around the contender zone'}};
  },
};
/* Contender zone (basketball). Matchday's power rating against road form:
   how a team plays away from home, adjusted for the opponent. The zone is the
   top 5% on both. Tested on the 2022-26 tournaments in
   docs/research/2026-12-01-ncaam-contender-zone.md: every champion started
   inside it, but a rating-only zone of the same size did almost as well, so
   the chart is descriptive and feeds no pick.
   Road game score = 100 x margin / estimated possessions + opponent's net
   rating + home edge; a team's road form shrinks toward its own net rating by
   two games, so two lucky December wins cannot top the chart. The research
   used exactly this formula: listed home/away only, no neutral-site flag. */
const RS_CONTENDER={pct:.05,shrink:2,homeEdge:1.75,
  // Selection Sunday 2022-26: inside the zone / all, and a rating-only zone of the same size.
  record:{champ:[5,5],f4:[15,20],e8:[27,40],ratingOnly:[5,14,26],seasons:'2022–26'}};
/* This season's basketball finals resolved to rated teams, shared by the
   contender zone and the heat index: each game once (some nights are
   archived by two providers), with an estimated possession count from both
   teams' tempo. Game scores built on it are opponent-adjusted, per 100
   possessions, from the listed home/away side (no neutral-site flag). */
let _rsHoopsFinalsCache=null;
function rsHoopsFinals(){
  if(currentSportKey()!=='ncaam')return null;
  const table=collegeRankingTable(),rows=(table?.rankings||[]).filter(r=>Number.isFinite(Number(r.rating)));
  const prof=(typeof MATCHDAY_TRDLAB_NCAAM_PROFILES!=='undefined'&&MATCHDAY_TRDLAB_NCAAM_PROFILES?.teams)||{};
  const archived=window.MATCHDAY_TEAM_FORM?.ncaam||[];
  if(_rsHoopsFinalsCache&&_rsHoopsFinalsCache.table===table&&_rsHoopsFinalsCache.archived===archived)return _rsHoopsFinalsCache.data;
  const net={},tempo={};
  rows.forEach(r=>{const p=prof[r.name];if(p&&[p.adj_o,p.adj_d,p.tempo].every(v=>Number.isFinite(Number(v)))){net[r.name]=p.adj_o-p.adj_d;tempo[r.name]=Number(p.tempo)}});
  const names=Object.keys(net);
  let data=null;
  if(names.length>=50&&archived.length){
    const meanT=names.reduce((a,n)=>a+tempo[n],0)/names.length,find=bbNameFinder(names,n=>n);
    const games=[],seen=new Map();
    archived.forEach(g=>{
      if(g.status!=='FINISHED')return;
      const hs=Number(g.score?.home),as=Number(g.score?.away);if(!Number.isFinite(hs)||!Number.isFinite(as))return;
      const h=find(g.home?.name),a=find(g.away?.name);if(!h||!a||h===a)return;
      const t=Date.parse(g.kickoff),key=h+'|'+a,prev=seen.get(key)||[];
      if(prev.some(x=>Math.abs(x-t)<18*3600000))return;prev.push(t);seen.set(key,prev);
      const poss=tempo[h]+tempo[a]-meanT;if(!(poss>40))return;
      games.push({h,a,t,hs,as,poss});
    });
    games.sort((x,y)=>x.t-y.t);
    data={rows:rows.filter(r=>r.name in net),net,games};
  }
  _rsHoopsFinalsCache={table,archived,data};
  return data;
}
let _rsContenderCache=null;
function rsContenderData(){
  const F=rsHoopsFinals();
  if(_rsContenderCache&&_rsContenderCache.F===F)return _rsContenderCache.data;
  let data=null;
  if(F){
    const {net}=F,road={};
    F.games.forEach(g=>{(road[g.a]||=[]).push(100*(g.as-g.hs)/g.poss+net[g.h]+2*RS_CONTENDER.homeEdge)});
    const teams=F.rows.map(r=>{const list=road[r.name]||[],k=RS_CONTENDER.shrink;
      return {name:r.name,row:r,rating:Number(r.rating),n:list.length,road:(list.reduce((a,v)=>a+v,0)+k*net[r.name])/(list.length+k)}});
    // Percentile cut, as in the research: the top 5% of D1 on each axis.
    const cut=(vals,pct)=>{const s=vals.slice().sort((a,b)=>b-a);return s[Math.max(0,Math.floor(pct*(s.length-1)))]};
    const ratings=teams.map(t=>t.rating),roads=teams.map(t=>t.road);
    const cutRating=cut(ratings,RS_CONTENDER.pct),cutRoad=cut(roads,RS_CONTENDER.pct);
    // "Just outside": top 10% on both, not in the zone. A watch list, not tested.
    const nearRating=cut(ratings,2*RS_CONTENDER.pct),nearRoad=cut(roads,2*RS_CONTENDER.pct);
    teams.forEach(t=>{t.zone=t.rating>=cutRating&&t.road>=cutRoad;t.near=!t.zone&&t.rating>=nearRating&&t.road>=nearRoad});
    const order=teams.slice().sort((a,b)=>b.road-a.road);order.forEach((t,i)=>{t.roadRank=i+1});
    const wideRating=cut(ratings,2.5*RS_CONTENDER.pct),wideRoad=cut(roads,2.5*RS_CONTENDER.pct);
    data={teams,cutRating,cutRoad,wideRating,wideRoad,roadGames:teams.map(t=>t.n).sort((a,b)=>a-b)[Math.floor(teams.length/2)]};
  }
  _rsContenderCache={F,data};
  return data;
}
/* Heat index (basketball). A team's last five games, each opponent-adjusted
   per 100 possessions, minus its own net rating: who is playing above or
   below their level right now. Tested walk-forward on 2022-26 in
   docs/research/2026-12-01-ncaam-heat-index.md: about 8% of a team's heat
   shows up in its next two weeks beyond what the rating expects, the same in
   all five seasons, and it cuts prediction error by only 0.2%. Descriptive. */
const RS_HEAT={games:5,homeEdge:1.75,show:10,
  record:{carry:'8%',seasons:'5/5',error:'0.2%',years:'2022–26'}};
let _rsHeatCache=null;
function rsHeatData(){
  const F=rsHoopsFinals();
  if(_rsHeatCache&&_rsHeatCache.F===F)return _rsHeatCache.data;
  let data=null;
  if(F){
    const {net}=F,log={},e=2*RS_HEAT.homeEdge;
    F.games.forEach(g=>{const m=100*(g.hs-g.as)/g.poss;
      (log[g.h]||=[]).push({v:m+net[g.a]-e,w:g.hs>g.as});
      (log[g.a]||=[]).push({v:-m+net[g.h]+e,w:g.as>g.hs})});
    const N=RS_HEAT.games;
    const teams=F.rows.filter(r=>(log[r.name]||[]).length>=N).map(r=>{const last=log[r.name].slice(-N),w=last.filter(x=>x.w).length;
      return {name:r.name,row:r,heat:last.reduce((a,x)=>a+x.v,0)/N-net[r.name],form:`${w}-${N-w}`}});
    if(teams.length>=40)data={teams:teams.sort((a,b)=>b.heat-a.heat)};
  }
  _rsHeatCache={F,data};
  return data;
}
const RS_TALL=matchMedia('(max-width:600px)');
// The full scatter, as a share image draws it (research-share.js).
function rsZoomDraw(c,key,W,H,PL,PR,PT,PB,cls){
  const inGroup=(p,g)=>{const hi=p.y>=c.my,right=p.x>=c.mx;
    return g==='e'?hi&&right:g==='s'?hi&&!right:g==='t'?!hi&&right:!hi&&!right};
  const zoom=key!=='all',set=zoom?(c.zoomSet?c.zoomSet(key):c.pts.filter(p=>inGroup(p,key))):c.pts;
  const xs=set.map(p=>p.x),ys=set.map(p=>p.y);
  let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const px=(x1-x0)*.06||1,py=(y1-y0)*.06||1;x0-=px;x1+=px;y0-=py;y1+=py;
  const sx=v=>PL+(v-x0)/((x1-x0)||1)*(W-PL-PR),sy=v=>H-PB-(v-y0)/((y1-y0)||1)*(H-PT-PB);
  // Every logo on the full chart: smaller marks, nudged apart like a crowded corner.
  const all=!zoom&&!!c.allLogos;
  const wide=W>500,L=zoom?(wide?30:24):all?(wide?18:13):(wide?24:17);
  // A basketball corner holds ~165 teams; every one as a logo was a solid
  // wall. Past ZOOM_LOGOS, the best-ranked keep logos and the rest are dots.
  const ZOOM_LOGOS=40,crowded=zoom&&set.length>ZOOM_LOGOS&&!c.allLogos,dense=(zoom&&set.length>ZOOM_LOGOS)||all;
  const logoCut=crowded?set.map(p=>Number(p.row?.rank)||999).sort((a,b)=>a-b)[ZOOM_LOGOS-1]:Infinity;
  let g=`<line class="scAx" x1="${PL}" y1="${H-PB}" x2="${W-PR}" y2="${H-PB}"/><line class="scAx" x1="${PL}" y1="${PT}" x2="${PL}" y2="${H-PB}"/>`
    +rsAxisTicks(sx,sy,x0,x1,y0,y1,W,H,PL,PB,c.fx,c.fy);
  if(c.zone){
    // A shaded zone instead of median quadrants: everything at or past both cuts.
    // Clipped to the plot, which a zoomed view can start inside of.
    const zx=Math.max(PL,sx(c.zone.x)),zy=Math.min(H-PB,sy(c.zone.y));
    g+=`<rect class="rsZone" x="${zx.toFixed(1)}" y="${PT}" width="${(W-PR-zx).toFixed(1)}" height="${(zy-PT).toFixed(1)}"/>`
      +`<line class="rsZoneEdge" x1="${zx.toFixed(1)}" y1="${PT}" x2="${zx.toFixed(1)}" y2="${zy.toFixed(1)}"/><line class="rsZoneEdge" x1="${zx.toFixed(1)}" y1="${zy.toFixed(1)}" x2="${W-PR}" y2="${zy.toFixed(1)}"/>`;
    if(!zoom)g+=`<rect class="rsZq" x="${zx.toFixed(1)}" y="${PT}" width="${(W-PR-zx).toFixed(1)}" height="${(zy-PT).toFixed(1)}"><title>Zoom into the contender zone</title></rect>`
      +`<text class="rsZqL" x="${(W-PR-6).toFixed(1)}" y="${PT-8}" text-anchor="end">Contender zone ${c.zone.n} ›</text>`;
  }else if(!zoom){
    const mx=sx(c.mx),my=sy(c.my);
    [['s',PL,PT,mx-PL,my-PT],['e',mx,PT,W-PR-mx,my-PT],['u',PL,my,mx-PL,H-PB-my],['t',mx,my,W-PR-mx,H-PB-my]].forEach(([k,x,y,w,h])=>{
      const right=k==='e'||k==='t',topRow=k==='e'||k==='s',n=c.pts.filter(p=>inGroup(p,k)).length;
      g+=`<rect class="rsZq" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"><title>Zoom into ${esc(c.groups[k])}</title></rect>`
        +`<text class="rsZqL" x="${(right?x+w-6:x+6).toFixed(1)}" y="${(topRow?PT-8:y+h-7).toFixed(1)}" text-anchor="${right?'end':'start'}">${esc((!wide&&c.short?c.short:c.groups)[k])} ${n} ›</text>`;
    });
    g+=`<line class="scMed" x1="${mx.toFixed(1)}" y1="${PT}" x2="${mx.toFixed(1)}" y2="${H-PB}"/><line class="scMed" x1="${PL}" y1="${my.toFixed(1)}" x2="${W-PR}" y2="${my.toFixed(1)}"/>`;
  }
  // Logos are nudged apart so overlapping teams stay visible; the nudge is a
  // few pixels, about one logo width at most.
  const rank=p=>Number(p.row?.rank)||999;
  const pts=set.map(p=>({p,x:sx(p.x),y:sy(p.y),logo:zoom?rank(p)<=logoCut:all||(c.logoIf?c.logoIf(p):rank(p)<=10)}));
  const logos=pts.filter(q=>q.logo),gap=L*(dense?1.02:.92);
  const clampX=v=>Math.max(PL+L/2,Math.min(W-PR-L/2,v)),clampY=v=>Math.max(PT+L/2,Math.min(H-PB-L/2,v));
  for(let it=0;it<(dense?90:40);it++){for(let a=0;a<logos.length;a++)for(let b=a+1;b<logos.length;b++){
    const p=logos[a],q=logos[b],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||.01;
    if(d<gap){const m=(gap-d)/2,ux=dx/d,uy=dy/d;p.x-=ux*m;p.y-=uy*m;q.x+=ux*m;q.y+=uy*m}
  }if(dense)logos.forEach(q=>{q.x=clampX(q.x);q.y=clampY(q.y)})}
  pts.sort((a,b)=>rank(b.p)-rank(a.p)).forEach(q=>{
    const p=q.p,data=`data-team="${esc(p.name)}" data-rank="${esc(p.row?.rank??'')}" data-conf="${esc(p.row?.conference||'')}" ${p.data}`;
    const cand=q.logo?teamLogoCandidates(p.name):[];
    if(cand.length){
      g+=`<image class="rsZLogo" href="team-logos/${esc(cand[0]||'')}" data-fb="${esc(cand.slice(1).join('|'))}" onerror="rsZoomLogoNext(this)" x="${(q.x-L/2).toFixed(1)}" y="${(q.y-L/2).toFixed(1)}" width="${L}" height="${L}"/>`
        +`<circle class="rsZHit" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${(L/2).toFixed(1)}" ${data}></circle>`;
    }else if(q.logo&&teamColors(p.name)){
      const tc=teamColors(p.name),r=L/2,txt=teamLetters(p.name);
      const fs=L*(txt.length>3?.28:.34);
      // Centre the capitals, not the em box: the baseline sits half a cap height
      // (JetBrains Mono caps are .73em) below the disc's centre.
      g+=`<circle class="rsZDisc" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${tc.bg}" style="stroke:${tc.ring}" ${data}></circle>`
        +`<text class="rsZDiscTxt" x="${q.x.toFixed(1)}" y="${(q.y+fs*.365).toFixed(1)}" text-anchor="middle" fill="${tc.fg}" font-size="${fs.toFixed(1)}">${esc(txt)}</text>`;
    }else{
      g+=`<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${wide?3.4:3.2}" class="${String(p.row?.tier||'')==='power'?'dotP':'dotG'}" ${data}></circle>`;
    }
  });
  g+=`<text class="scAxLbl" x="${((W+PL)/2).toFixed(0)}" y="${H-8}" text-anchor="middle">${c.xl}</text>`
    +`<text class="scAxLbl" transform="rotate(-90 12 ${(H/2).toFixed(0)})" x="12" y="${(H/2).toFixed(0)}" text-anchor="middle">${c.yl}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="rsScatter ${cls}" role="img" aria-label="${zoom?esc(c.groups[key])+': ':''}${c.yl.replace(' →','')} against ${c.xl.replace(' →','')}">${g}</svg>`;
}
function rsZoomLogoNext(img){
  const rest=String(img.dataset.fb||'').split('|').filter(Boolean);
  if(rest.length){img.dataset.fb=rest.slice(1).join('|');img.setAttribute('href','team-logos/'+rest[0]);return}
  // No logo on file: the team stays on the chart as a plain dot.
  const w=Number(img.getAttribute('width'))||0,dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
  dot.setAttribute('cx',(Number(img.getAttribute('x'))+w/2).toFixed(1));
  dot.setAttribute('cy',(Number(img.getAttribute('y'))+w/2).toFixed(1));
  dot.setAttribute('r','3.4');dot.setAttribute('class','dotG');
  img.replaceWith(dot);
}
function rsScatterTip(){
  let tip=document.getElementById('rsScatterTip');
  if(!tip){tip=document.createElement('div');tip.id='rsScatterTip';tip.className='rsScatterTip';tip.setAttribute('role','tooltip');tip.hidden=true;document.body.appendChild(tip)}
  return tip;
}
function rsScatterClear(svg){
  svg?.querySelectorAll('circle.rsActive').forEach(c=>c.classList.remove('rsActive'));
  const tip=document.getElementById('rsScatterTip');if(tip)tip.hidden=true;
}
function rsScatterPoint(e){
  const svg=e.target.closest?.('.rsScatter');
  if(!svg){document.querySelectorAll('.rsScatter').forEach(rsScatterClear);return}
  let best=null,bestD=18*18;
  svg.querySelectorAll('circle[data-team]:not(.rsFadeOut)').forEach(c=>{
    const b=c.getBoundingClientRect(),dx=b.left+b.width/2-e.clientX,dy=b.top+b.height/2-e.clientY,d=dx*dx+dy*dy;
    if(d<bestD){bestD=d;best=c}
  });
  svg.querySelectorAll('circle.rsActive').forEach(c=>{if(c!==best)c.classList.remove('rsActive')});
  const readout=svg.closest('.rrBox')?.querySelector('.rsReadout');
  const phone=readout&&matchMedia('(max-width:600px)').matches;
  const tip=rsScatterTip();
  if(!best){tip.hidden=true;return}
  best.classList.add('rsActive');
  const d=best.dataset;
  // Each chart names its own two measures on the dots; Rating/SoS is only
  // the default for the rating-vs-schedule chart.
  const m1l=d.m1l||'Rating',m1=d.m1??d.rating,m2l=d.m2l||'SoS',m2=d.m2??d.sos;
  const card=`<b>${esc(d.team)}</b>${d.conf?`<span>${esc(d.conf)}${d.rank?` · PR #${esc(d.rank)}`:''}</span>`:''}<dl><div><dt>${esc(m1l)}</dt><dd>${esc(m1)}</dd></div><div><dt>${esc(m2l)}</dt><dd>${esc(m2)}</dd></div>${d.m3l?`<div><dt>${esc(d.m3l)}</dt><dd>${esc(d.m3)}</dd></div><div><dt>Games</dt><dd>${esc(d.games)}</dd></div>`:''}</dl>`;
  // Phones: the card sits under the chart, where a thumb doesn't cover it.
  if(phone){tip.hidden=true;readout.innerHTML=card;readout.classList.add('on');return}
  tip.innerHTML=card;
  tip.hidden=false;
  const b=best.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
  let x=b.left+b.width/2+14,y=b.top-h/2;
  if(x+w>innerWidth-12)x=Math.max(12,b.left-w-14);
  y=Math.max(12,Math.min(innerHeight-h-12,y));
  tip.style.left=x+'px';tip.style.top=y+'px';
}
document.addEventListener('pointermove',rsScatterPoint);
// Touch has no hover: a tap reads out the nearest team instead.
document.addEventListener('pointerdown',rsScatterPoint);
function rsConferencesData(){
  const table=collegeRankingTable();
  // Under a Research filter the landscape is rebuilt from the filtered teams
  // only.
  const on=rsTeamFilterOn();
  const rows=(table?.rankings||[]).filter(r=>r.conference&&Number.isFinite(Number(r.rating))&&(!on||rsTeamOK(r.name)));
  if(rows.length<(on?1:20))return null;
  const by={};rows.forEach(r=>{(by[r.conference]||=[]).push(r)});
  if(on&&Object.keys(by).length===1)return {single:Object.keys(by)[0],teams:rows.slice().sort((a,b)=>Number(b.rating)-Number(a.rating))};
  // Independents are not a conference, and one filtered team says little about its league.
  const list=Object.entries(by).filter(([name])=>!/independent/i.test(name)),two=list.filter(([,v])=>v.length>1),least=two.length>2?2:1;
  const confs=list.filter(([,v])=>v.length>=(on?least:4)).map(([name,v])=>{
    const mean=v.reduce((a,r)=>a+Number(r.rating),0)/v.length;
    const sd=Math.sqrt(v.reduce((a,r)=>a+(Number(r.rating)-mean)**2,0)/v.length);
    return {name,n:v.length,mean,sd};
  }).sort((a,b)=>b.mean-a.mean);
  if(confs.length<(on?2:3))return null;
  // Spread is the standard deviation of a conference's own ratings: how far
  // apart its teams are, not how good it is. Six-team minimum so a tiny
  // league cannot win "most balanced" by having no one in it.
  const parity=confs.filter(c=>c.n>=(on?3:6)).slice().sort((a,b)=>a.sd-b.sd);
  return {confs,parity};
}
// Every team, hardest schedule first: the average rating of the teams it has faced.
function rsSchedulesData(){
  const rows=(collegeRankingTable()?.rankings||[]).filter(r=>r.sos!=null&&Number.isFinite(Number(r.sos)));
  const top=rows.filter(r=>rsTeamOK(r.name)).sort((a,b)=>Number(b.sos)-Number(a.sos));
  return rows.length<10||!top.length?null:{hoops:currentSportKey()==='ncaam',top,rows};
}
/* Results vs reality: five reads built only from this season's final scores
   (team-form-history.js, CFBD/CBBD) and the power rating already on the page.
   Nothing here is a forecast. A final's team names are the provider's short
   school names; each is matched to the rating table by whole-word prefix
   ("Texas" never claims "Texas Tech"), and a name two rated teams could both
   claim is left unmatched rather than guessed. */
// Provider short name -> rated row, for every name in `finals` one team can claim.
// Two teams' finals use a name no prefix reaches (as ARCHIVE_ALIASES in build_static_pages.py).
const RS_FINAL_ALIASES={'St. Thomas Tommies':'St. Thomas-Minnesota','LSU New Orleans Privateers':'New Orleans'};
function rsFinalNameMap(R,finals){
  const norm=s=>String(s).toLowerCase().replace(/[.'’]/g,'').replace(/&/g,'and').replace(/\s+/g,' ').trim();
  const shorts=[...new Set(finals.flatMap(g=>[g?.home?.name,g?.away?.name]).filter(Boolean))];
  // Each short name is cleaned once and looked up by whole-word prefix, longest
  // first. Cleaning every one again for every team was half of a topic switch
  // on a basketball board (1227H).
  const cand=new Map(),known=new Set(shorts),byNorm=new Map();
  for(const s of shorts){const n=norm(s);if(n&&!byNorm.has(n))byNorm.set(n,s)}
  for(const t of R){
    const alias=RS_FINAL_ALIASES[t.name];let best=known.has(alias)?alias:null;
    for(let n=norm(t.name);!best&&n;n=n.slice(0,Math.max(0,n.lastIndexOf(' '))))best=byNorm.get(n)||null;
    if(best){if(!cand.has(best))cand.set(best,[]);cand.get(best).push(t)}
  }
  const words=t=>t.name.split(' ').length;
  const map=new Map();
  for(const [s,ts] of cand){ts.sort((a,b)=>words(a)-words(b));if(ts.length===1||words(ts[0])<words(ts[1]))map.set(s,ts[0])}
  return map;
}
const RS_RESUME_CACHE=new Map();
function rsResumeData(){
  const D=rsResumeDataAll();if(!D||!rsTeamFilterOn())return D;
  return {...D,teams:D.teams.filter(t=>rsTeamOK(t.name)),gaps:D.gaps.filter(g=>rsTeamOK(g.name))};
}
function rsResumeDataAll(){
  const sport=currentSportKey();
  const table=collegeRankingTable();
  const R=(table?.rankings||[]).filter(r=>r?.name&&Number.isFinite(Number(r.rating)));
  const finals=typeof MATCHDAY_TEAM_FORM==='undefined'?[]:MATCHDAY_TEAM_FORM[sport]||[];
  if(R.length<20||finals.length<50)return null;
  const key=`${sport}|${finals.length}|${R.length}|${table?.published_on||''}`;
  if(RS_RESUME_CACHE.has(key))return RS_RESUME_CACHE.get(key);
  const hoops=sport==='ncaam';
  const map=rsFinalNameMap(R,finals);
  // Pythagorean exponents: ~11.5 for college basketball, ~2.37 for football.
  // Close: one possession-ish in basketball, one score in football.
  const K=hoops?11.5:2.37,CLOSE=hoops?5:8,HOME=hoops?3:2.5;
  const tierOf=rk=>hoops?(rk<=25?0:rk<=50?1:rk<=100?2:-1):(rk<=10?0:rk<=25?1:rk<=50?2:-1);
  const acc=new Map();
  for(const g of finals){
    const hs=Number(g?.score?.home),as=Number(g?.score?.away);
    if(!Number.isFinite(hs)||!Number.isFinite(as)||hs===as)continue;
    const h=map.get(g.home?.name),a=map.get(g.away?.name);
    for(const [me,op,ms,os,home] of [[h,a,hs,as,true],[a,h,as,hs,false]]){
      if(!me)continue;
      let x=acc.get(me.name);
      if(!x){x={team:me,g:0,w:0,pf:0,pa:0,cw:0,cl:0,res:[],tiers:[[0,0],[0,0],[0,0]]};acc.set(me.name,x)}
      x.g++;x.pf+=ms;x.pa+=os;if(ms>os)x.w++;
      if(ms-os<=CLOSE&&os-ms<=CLOSE){if(ms>os)x.cw++;else x.cl++}
      if(op){
        x.res.push((ms-os)-(Number(me.rating)-Number(op.rating)+(home?HOME:-HOME)));
        const tr=tierOf(Number(op.rank));if(tr>=0)x.tiers[tr][ms>os?0:1]++;
      }
    }
  }
  const teams=[...acc.values()].filter(x=>x.g>=4).map(x=>{
    const p=x.pf**K/(x.pf**K+x.pa**K);
    const m=x.res.length?x.res.reduce((s,v)=>s+v,0)/x.res.length:0;
    const swing=x.res.length>=4?Math.sqrt(x.res.reduce((s,v)=>s+(v-m)**2,0)/x.res.length):null;
    return {name:x.team.name,row:x.team,rank:Number(x.team.rank),games:x.g,record:`${x.w}-${x.g-x.w}`,
      expPct:p,pct:x.w/x.g,luck:x.w-x.g*p,cw:x.cw,cl:x.cl,swing,tiers:x.tiers};
  });
  const poll=(sport==='ncaaf'
    ?(typeof MATCHDAY_CFB_AP_POLL!=='undefined'?MATCHDAY_CFB_AP_POLL:null)
    :(typeof MATCHDAY_NCAAM_AP_POLL!=='undefined'?MATCHDAY_NCAAM_AP_POLL:null))?.rankings||[];
  const find=bbNameFinder(R,t=>t.name);
  const gaps=poll.map(p=>{const t=find(p.name||p.team||p.school);return t?{name:t.name,ap:Number(p.rank),pr:Number(t.rank),gap:Number(t.rank)-Number(p.rank)}:null}).filter(Boolean);
  const D={hoops,teams,gaps,tierLabels:hoops?['Top 25','26–50','51–100']:['Top 10','11–25','26–50'],close:CLOSE};
  RS_RESUME_CACHE.clear();RS_RESUME_CACHE.set(key,D);
  return D;
}
// Every rated team: all of Division I in basketball, all of FBS in football.
function rsResumePool(D){return D.teams}
/* Team play-by-play profiles (MATCHDAY_TRDLAB_TEAM_PROFILES), FBS only:
   a team must be in the power rating table, which is FBS-only and supplies
   tier, conference and rank. Two games minimum so one result is not a
   profile. */
function rsProfiles(){
  const P=typeof MATCHDAY_TRDLAB_TEAM_PROFILES!=='undefined'?MATCHDAY_TRDLAB_TEAM_PROFILES:null;
  if(!P||!P.teams)return [];
  const table=collegeRankingTable()?.rankings||[];
  const byName=new Map(table.map(r=>[r.name,r]));
  return Object.entries(P.teams).map(([name,v])=>({name,...v,row:byName.get(name)}))
    .filter(t=>t.row&&Number(t.games)>=2&&rsTeamOK(t.name));
}
const rsSigned=(v,d)=>{const n=Number(v),r=Number(n.toFixed(d));return r===0?(0).toFixed(d):(r>0?'+':'−')+Math.abs(r).toFixed(d)};
const rsMedian=a=>{const b=a.slice().sort((m,n)=>m-n);return b[Math.floor(b.length/2)]};
/* Efficiency vs net points per success.
   y is total EPA over successful plays: failed plays stay in the numerator, so
   it is NET points per success, not points when a play works. It is not
   explosiveness or IsoPPP, which need play-level EPA on successful snaps. */
function rsEfficiencyData(){
  // Opponent-adjusted when the engine supplies it: raw efficiency flatters a
  // team that has played weak defences, the same way raw defence flattered
  // New Mexico. Falls back to the raw numbers for an older export.
  const sr=t=>t.success_rate_adj??t.success_rate,pp=t=>t.ppa_adj??t.ppa;
  const rows=rsProfiles().filter(t=>rsTeamOK(t.name)&&Number.isFinite(Number(sr(t)))&&Number(sr(t))>=0.15&&Number.isFinite(Number(pp(t))))
    .map(t=>({...t,x:Number(sr(t)),y:Number(pp(t))/Number(sr(t))}));
  if(rows.length<rsFilterMin(12))return null;
  const mx=rsMedian(rows.map(r=>r.x)),my=rsMedian(rows.map(r=>r.y));
  const x0=Math.min(...rows.map(r=>r.x)),x1=Math.max(...rows.map(r=>r.x)),y0=Math.min(...rows.map(r=>r.y)),y1=Math.max(...rows.map(r=>r.y));
  // One label per quadrant: the team furthest into its own quadrant, measured
  // on both axes scaled to their range. Never "furthest from the median"
  // overall, which only ever picks the worst offences.
  const quads={tr:[1,1],tl:[-1,1],br:[1,-1],bl:[-1,-1]};
  const pick={};
  Object.entries(quads).forEach(([k,[sx,sy]])=>{
    const inQ=rows.filter(r=>Math.sign(r.x-mx)===sx&&Math.sign(r.y-my)===sy);
    pick[k]={n:inQ.length,team:inQ.slice().sort((a,b)=>(sx*(b.x-mx)/(x1-x0)+sy*(b.y-my)/(y1-y0))-(sx*(a.x-mx)/(x1-x0)+sy*(a.y-my)/(y1-y0)))[0]||null};
  });
  return {rows,mx,my,x0,x1,y0,y1,pick};
}
/* Defence against a real zero. Expected points allowed per play has a true
   zero -- the average snap against this defence gains nothing -- so the bars
   diverge from zero, not from a median, on one scale for both halves. Stop
   rate answers a different question from the bar: how often a defence wins
   the down, rather than how much it gives up. */
function rsDefenceData(){
  // Opponent-adjusted when available. Raw, New Mexico ranked 3rd in the country
  // after facing Central Michigan, Mercyhurst, New Mexico State and UTEP;
  // adjusted, 47th.
  const pa=t=>t.def_ppa_allowed_adj??t.def_ppa_allowed,sa=t=>t.def_success_rate_allowed_adj??t.def_success_rate_allowed;
  const rows=rsProfiles().filter(t=>rsTeamOK(t.name)&&Number.isFinite(Number(pa(t)))&&Number.isFinite(Number(sa(t))))
    .map(t=>({...t,v:Number(pa(t)),stop:1-Number(sa(t))}));
  if(rows.length<rsFilterMin(16))return null;
  const sorted=rows.slice().sort((a,b)=>a.v-b.v),k=Math.min(8,Math.ceil(sorted.length/2));
  return {rows,best:sorted.slice(0,k),worst:sorted.slice(-k).reverse(),k,below:rows.filter(r=>r.v<0).length};
}
function rsPart(num,label,body){
  return body?`<div class="rsPart"><h2 class="rsPartHead">${label}</h2>${body}</div>`:'';
}
/* Division I only (Build 1112W). Box scores include every game a D1 team
   played, so the other side of a D1-v-D3 or NAIA game got its own row: one
   game against Oregon made Willamette the fastest team in the country. The
   NCAAM power rating is the D1 field, so membership in it decides. Opponents
   still count inside the D1 teams' own totals; they just get no row. */
function rsBasketballD1(){
  const find=bbNameFinder(collegeRankingTable()?.rankings||[],team=>team.name||team.team_name);
  return name=>find(name)!==undefined;
}
/* This season's team rates from the model's own box-score profiles. Last
   season's (served until enough games are played) are never shown as current. */
function rsBasketballTeams(){
  const P=typeof MATCHDAY_TRDLAB_NCAAM_PROFILES!=='undefined'?MATCHDAY_TRDLAB_NCAAM_PROFILES:null;
  if(P?.season_role!=='current')return [];
  const d1=rsBasketballD1();
  return Object.entries(P.teams||{}).map(([name,t])=>({name,...t})).filter(t=>d1(t.name)&&rsTeamOK(t.name));
}
/* Research is read one topic at a time (1223Y). Only the open topic is built;
   the choice is kept while the visitor moves between sports and tabs. */
const RS_TOPICS=[['week','This week'],['compare','Compare'],['strength','Strength'],['style','Playing style'],['luck','Luck'],['fun','Just for fun']];
let RS_TOPIC='week';
function rsResearchRedraw(){
  // Scoped: the Scorecard carries the same class and sits first in the page, so
  // once it had been drawn the filter replaced it and left Research unfiltered (1223V).
  const el=document.querySelector('#view-news .collegeResearch');if(!el)return false;
  const y=scrollY;
  el.outerHTML=collegeResearchModules();
  scrollTo(0,y);
  return true;
}
function rsTopicSet(key){
  if(!RS_TOPICS.some(t=>t[0]===key))return;
  RS_TOPIC=key;
  if(rsResearchRedraw())document.querySelector('#view-news .rsTopics [aria-pressed="true"]')?.focus({preventScroll:true});
}
function collegeResearchModules(){
  if(!['NCAAF','NCAAM'].includes(String(DATA?.comp_key||'').toUpperCase()))return '';
  // A new Research page replaces the old one, and the stored rows with it.
  RS_DEFERRED_ROWS.clear();
  RR_ALL.clear();
  // Success rate, net points per success and EPA per play are football
  // play-by-play measures; basketball has no downs or snaps, so those panels
  // are football-only rather than showing football teams on the NCAAM page.
  const football=String(DATA?.comp_key||'').toUpperCase()==='NCAAF';
  const topics={week:()=>rrWeek(football),compare:()=>matchupBlockHTML(),strength:()=>rrStrength(football),style:()=>rrStyle(football),luck:()=>rrLuck(),fun:()=>rsGraphics('fun')};
  const label=RS_TOPICS.find(t=>t[0]===RS_TOPIC)[1];
  const body=topics[RS_TOPIC]()||rrRow([12,rrBox(label,'','<p class="rrNone">Nothing here yet. It fills in as games are played.</p>')]);
  // Compare picks its own two teams, so the filter waits there, switched off.
  const tabs=`<div class="rsTopBar"><div class="rsTopics" role="group" aria-label="Research topics">${RS_TOPICS.map(([key,name])=>`<button type="button" aria-pressed="${key===RS_TOPIC}" onclick="rsTopicSet('${key}')">${name}</button>`).join('')}</div>${rsTeamFilterMenu(football,RS_TOPIC==='compare')}</div>`;
  return `<section class="collegeResearch" aria-label="College research">`
    +`${rsMethodology(football)}${tabs}<div class="rsPart"><h2 class="srOnly">${label}</h2>${body}</div></section>`;
}
