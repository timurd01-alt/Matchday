/* Home's front page (1226G): what a fan can do here, one tile each, then this
   week's games to pick. Every tile is a small working copy of the page it opens
   (owner, 2026-12-23: "make it feel more like close to the actual thing"), so a
   debate is answered, two teams are compared and a winner is picked right here.
   Nothing on this page forecasts: chances come from the engine's picks, or from
   the Matchup tool's rule where the engine has none.
   Opening Home asks the community API for nothing. The debates arrive in
   welcome_feed.json at deploy and the fan card is a copy this browser kept. */
function homeTile(cls,title,go,body){
  return `<section class="jt ${cls}"><h3><button type="button" class="jtGo" onclick="${go}">${title}</button></h3>${body}</section>`;
}
function homeMark(name){
  const c=teamColors(name)||{bg:'#2f3b4c',fg:'#ffffff',ring:'#46536a'};
  return `<i class="jtMark" style="background:${c.bg};color:${c.fg}" aria-hidden="true">${esc(teamLetters(name))}</i>`;
}
function homeSport(){return currentSportKey()==='ncaam'?'ncaam':'ncaaf'}
function homeRepaint(cls,html){
  const old=document.querySelector(`#view-home .${cls}`);if(!old||!html)return;
  old.outerHTML=html;
}

// ---- The Lounge
function homeLoungeTile(){
  if(!viewOpen('lounge'))return '';
  return homeTile('jtLounge','Hang out in the Lounge',"navGo('lounge')",
    `<p>33 sports bars. Pull up a chair, chat and play.</p><span class="jtSeat" aria-hidden="true">Take a seat</span>`);
}

// ---- Settle a debate: Matchday's own two-sided topics, answered in one tap.
// Open debates take turns; an answered one stays up until the visitor moves on.
let HOME_DEBATE='',HOME_DEBATE_BUSY=false,HOME_DEBATE_ERR='',HOME_DEBATE_TURN=0,HOME_DEBATE_TIMER=0;
function homeDebatesDone(){try{const a=JSON.parse(localStorage.getItem('matchday.homeDebates')||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
function homeDebatesOpen(){
  const done=homeDebatesDone(),mine=talkMine()?.stances||{};
  return (SPOT_FEED?.debates?.[homeSport()]||[]).filter(t=>!done.includes(t.id)&&mine[t.id]==null);
}
function homeDebateTopic(){
  const open=homeDebatesOpen();
  return (SPOT_FEED?.debates?.[homeSport()]||[]).find(t=>t.id===HOME_DEBATE)||open[HOME_DEBATE_TURN%open.length]||null;
}
// The next open debate every eight seconds, as the big game's slides do: never
// for reduced motion, and it waits while the tile is pointed at or in use.
function homeDebateHydrate(){
  clearInterval(HOME_DEBATE_TIMER);if(prefersReducedMotion())return;
  HOME_DEBATE_TIMER=setInterval(()=>{
    const tile=document.querySelector('#view-home .jtDebate');
    if(!tile||VIEW!=='home'||document.hidden||HOME_DEBATE||HOME_DEBATE_BUSY||homeDebatesOpen().length<2||tile.matches(':hover,:focus-within'))return;
    HOME_DEBATE_TURN++;homeRepaint('jtDebate',homeDebateTile());
  },8000);
}
function homeDebateTile(){
  const t=homeDebateTopic();
  if(!t)return homeTile('jtDebate','Settle a debate',"navGo('talk')",
    `<div class="jtDeck"><div class="jtCard"><strong>${SPOT_FEED?.debates?.[homeSport()]?"You've answered every debate here.":'Pick a side, then say why.'}</strong><p>Start one of your own, or see what fans are arguing about.</p></div></div>`);
  const split=t.id===HOME_DEBATE&&TALK_SPLITS[t.id],off=HOME_DEBATE_BUSY?' disabled':'';
  const body=split?talkResultHTML(t)+`<div class="jtAfter"><button type="button" onclick="talkOpen('${esc(t.id)}')">Say why</button><button type="button" onclick="homeDebateNext()">Next debate</button></div>`
    :`<div class="jtVote" role="group" aria-label="Your answer">${t.sides.map((s,i)=>`<button type="button"${off} onclick="homeDebateVote('${esc(t.id)}',${i})">${esc(s)}</button>`).join('')}</div>${HOME_DEBATE_ERR?`<p class="jtErr" role="status">${esc(HOME_DEBATE_ERR)}</p>`:''}`;
  return homeTile('jtDebate','Settle a debate',`talkOpen('${esc(t.id)}')`,
    `<div class="jtDeck"><div class="jtCard" aria-live="polite"><span class="jtCat">${esc(talkBoardLabel(t.board))}${t.tags?.[0]?` <i>${esc(t.tags[0])}</i>`:''}</span><strong>${esc(t.question)}</strong>${body}</div></div>`);
}
async function homeDebateVote(id,side){
  if(HOME_DEBATE_BUSY)return;
  HOME_DEBATE=id;HOME_DEBATE_BUSY=true;HOME_DEBATE_ERR='';homeRepaint('jtDebate',homeDebateTile());
  await talkVote(id,side);
  HOME_DEBATE_BUSY=false;
  if(TALK_SPLITS[id]){try{localStorage.setItem('matchday.homeDebates',JSON.stringify([...new Set([...homeDebatesDone(),id])].slice(-60)))}catch(e){}}
  else{HOME_DEBATE_ERR=TALK_ERR||'That did not go through. Try again.';TALK_ERR=''}
  homeRepaint('jtDebate',homeDebateTile());
  document.querySelector('#view-home .jtDebate :is(.jtAfter,.jtVote) button')?.focus({preventScroll:true});
}
function homeDebateNext(){HOME_DEBATE='';HOME_DEBATE_ERR='';homeRepaint('jtDebate',homeDebateTile());document.querySelector('#view-home .jtDebate .jtVote button,#view-home .jtDebate .jtGo')?.focus({preventScroll:true})}

// ---- See who's rising: Research's biggest climber since the preseason.
function homeRiserTile(){
  // The season's three biggest climbers in Matchday's rankings.
  const [top,...rest]=rsMoversData()?.climbers||[];if(!top)return '';
  const gain=r=>`<u aria-label="up ${Number(r.movement_since_preseason)} places">↑${Number(r.movement_since_preseason)}</u>`;
  const path=r=>`#${Number(r.preseason_rank)} <i aria-label="to">→</i> <em>#${Number(r.rank)}</em>`;
  return homeTile('jtRise',"See who's rising",'homeOpenRisers()',
    `<div class="jtRiser">${homeMark(top.name)}<span><b>${esc(homeShort(top.name))}</b><small>Preseason ${path(top)}</small></span>${gain(top)}</div>${rest.length?`<ul class="jtMore">${rest.map(r=>`<li>${homeMark(r.name)}<b>${esc(homeShort(r.name))}</b><small>${path(r)}</small>${gain(r)}</li>`).join('')}</ul>`:''}`)
    .replace('class="jt jtRise"',`class="jt jtRise" style="--c:${teamRowColour(top.name)}"`);
}
// The topic is put in place before Research shows. Expiring the page instead
// showed the old topic first and then built the whole page again (1227P).
function homeOpenTopic(topic){
  const same=RS_TOPIC===topic;RS_TOPIC=topic;
  if(!same&&VIEW_STAMPS.news&&!rsResearchRedraw())expireViews('news');
  navGo('news');
}
function homeOpenRisers(){homeOpenTopic('week')}
function homeOpenCompare(){homeOpenTopic('compare')}

// ---- Compare any two teams: Compare in Research, same state and rule.
function homeCompareTile(){
  const t=_matchupTable();if(!t)return '';
  const byName=new Map(t.rows.map(r=>[r.name,r])),ranked=t.rows.slice().sort((a,b)=>a.rank-b.rank),st=_matchupState[t.key]||{};
  const a=byName.get(st.a)||ranked[0],b=byName.get(st.b)&&st.b!==a.name?byName.get(st.b):ranked.find(r=>r.name!==a.name),site=[1,0,-1].includes(st.site)?st.site:0;
  _matchupState[t.key]={a:a.name,b:b.name,site};
  const pa=matchupWinProb(t.key,Number(a.rating),Number(b.rating),site),margin=matchupMargin(t.key,Number(a.rating),Number(b.rating),site);
  const pct=p=>p>=.995?'>99':p<.005?'<1':String(Math.round(p*100)),alpha=t.rows.slice().sort((x,y)=>homeShort(x.name).localeCompare(homeShort(y.name)));
  const row=(r,p,k)=>`<div style="--c:${teamRowColour(r.name)}"><strong aria-hidden="true">${esc(teamLetters(r.name))}</strong><select data-mu="${k}" aria-label="${k==='a'?'First':'Second'} team" onchange="_matchupChange(this)">${alpha.map(x=>`<option value="${esc(x.name)}"${x.name===r.name?' selected':''}>${esc(homeShort(x.name))} (#${x.rank})</option>`).join('')}</select><em>${esc(pct(p))}<small>%</small></em></div>`;
  const at=(v,label)=>`<button type="button" data-mu-site="${v}" aria-pressed="${site===v}" onclick="_matchupSite(${v})">${esc(label)}</button>`;
  return homeTile('jtCompare','Compare any two teams','homeOpenCompare()',
    `<div class="jtTeams">${row(a,pa,'a')}${row(b,1-pa,'b')}</div><div class="jtSite" role="group" aria-label="Where the game is played">${at(1,'At '+teamLetters(a.name))}${at(0,'Neutral')}${at(-1,'At '+teamLetters(b.name))}</div><p class="jtMargin">Projected margin <b>${Math.abs(margin)<.05?'Even':`${esc(homeShort(margin>0?a.name:b.name))} by ${Math.abs(margin).toFixed(1)}`}</b></p>`);
}

// ---- Follow the playoff / the bracket: two games that feed one, as the bracket draws them.
const HOME_TROPHIES={
  ncaaf:'<path d="M20 4c8 6 11 13 11 20s-4 14-11 18c-7-4-11-11-11-18S12 10 20 4zM20 13v20M15 18h10M15 24h10M15 30h10M12 42l3 12h10l3-12M9 56h22"/>',
  ncaam:'<circle cx="20" cy="18" r="13"/><path d="M7 18h26M20 5v26M11 9c5 5 5 13 0 18M29 9c-5 5-5 13 0 18M15 35h10l-2 6h-6zM17 41h6l3 13H14zM9 56h22"/>'
};
function homeBracketGames(){
  if(homeSport()==='ncaam'){
    const ff=SPOT_FEED?.bracketology?.final_four||[],rows=new Map((_matchupTable()?.rows||[]).map(r=>[r.name,Number(r.rating)]));
    return {next:'Title game',games:ff.map(two=>{
      const [ra,rb]=two.map(t=>rows.get(t.name)),p=ra!=null&&rb!=null?matchupWinProb('ncaam',ra,rb,0):null;
      return {label:`${two[0].region} v ${two[1].region}`,teams:two.map((t,i)=>({name:t.name,seed:t.seed,pct:p==null?null:i?1-p:p}))};
    })};
  }
  const nodes=_cfpBracketTree(),by=id=>nodes.find(n=>n.id===id),known=n=>n&&n.teams.every(t=>!_cfpPlaceholder(t)),over=n=>String(n?.m?.status||'').toUpperCase()==='FINISHED';
  if(!nodes.length)return {next:'',games:[]};
  // The round being played: the semifinals once all four teams are in, before
  // that the half whose quarterfinals still have a game to come.
  const halves=[['qf1','qf4'],['qf2','qf3']].map(h=>h.map(by));
  const half=halves.find(h=>h.every(known)&&!h.every(over))||halves.find(h=>h.every(known));
  const semis=[by('sf1'),by('sf2')];
  const [two,next,word]=semis.every(known)?[semis,'Title game','Semifinal']:half?[half,'Semifinal','Quarterfinal']:[[by('fr1'),by('fr4')],'Quarterfinal','First round'];
  return {next,games:two.filter(Boolean).map(n=>{
    const done=over(n),names=n.teams.map(t=>t.name),f=!done&&known(n)?_bowlForecast({home:names[0],away:names[1],kickoff:n.m?.kickoff}):null;
    const day=n.m?.kickoff?new Date(n.m.kickoff).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'';
    const score=[n.m?.score?.home,n.m?.score?.away];
    return {label:[word,done?'Final':day].filter(Boolean).join(' · '),teams:n.teams.map((t,i)=>({name:t.name,seed:t.seed,pct:f?(i?f.away:f.home):null,score:done?score[i]:null,won:done&&Number(score[i])>Number(score[1-i])}))};
  })};
}
function homeBracketTile(){
  const {next,games}=homeBracketGames(),sport=homeSport(),title=sport==='ncaam'?'Follow the bracket':'Follow the playoff';
  if(games.length<2)return homeTile('jtBracket',title,"navGo('bracket')",'<div class="jtCard"><strong>The bracket is on its way.</strong><p>See the field as it stands.</p></div>');
  const team=t=>`<div class="${t.won?'won':''}"><em>${t.seed??''}</em>${homeMark(t.name)}<b>${esc(homeShort(t.name))}</b><u>${t.score!=null?esc(t.score):t.pct==null?'':Math.round(t.pct*100)+'%'}</u></div>`;
  return homeTile('jtBracket',title,"navGo('bracket')",
    `<div class="jtTree"><div class="jtGames">${games.map(g=>`<div class="jtGame"><small>${esc(g.label)}</small>${g.teams.map(team).join('')}</div>`).join('')}</div><svg class="jtLines" viewBox="0 0 34 200" preserveAspectRatio="none" aria-hidden="true"><path d="M0 48H17V152H0M17 100H34"/></svg><div class="jtNext"><svg viewBox="0 0 40 60" aria-hidden="true">${HOME_TROPHIES[sport]}</svg><small>${esc(next)}</small></div></div>`);
}
// The official field and its results are two small files the CFP tab also reads.
function homeBracketHydrate(){
  if(homeSport()!=='ncaaf')return;
  const paint=()=>{if(VIEW==='home'&&homeSport()==='ncaaf')homeRepaint('jtBracket',homeBracketTile())};
  if(CFPX_FIELD===null)cfpxLoad();
  if(BOWL_SLATE===null)_bowlSlateMount(document.createElement('div'));
  if(CFPX_FIELD!==null&&BOWL_SLATE!==null)return;
  let tries=0;(function wait(){if(CFPX_FIELD!==null&&BOWL_SLATE!==null){paint();return}if(++tries<40)setTimeout(wait,200);else paint()})();
}

// ---- Build your fan card: yours if this browser has seen it, else a new fan's.
const HOME_FAN_KEY='matchday.fanCard';
function homeFanKeep(p){
  const st=p?.stats;if(!st)return;
  const {pid,name,team,avatar,frame,role,picture}=p;
  try{localStorage.setItem(HOME_FAN_KEY,JSON.stringify({at:Date.now(),pid,name,team,avatar,frame,role,picture,stats:{level:st.level,graded:st.graded,hits:st.hits,bestRun:st.bestRun,form:(st.form||[]).slice(0,5),bySport:st.bySport}}))}catch(e){}
  if(typeof expireViews==='function')expireViews('home');
}
function homeFanKept(){try{return JSON.parse(localStorage.getItem(HOME_FAN_KEY)||'null')}catch(e){return null}}
function homeFanTile(){
  ensureHandle();
  const p=homeFanKept()||{name:myShownName(),team:favoriteTeam(),stats:{}},st=p.stats||{},lvl=Number(st.level?.level)||0,form=(st.form||[]).slice(0,5);
  const team=p.team||favoriteTeam(),names=team?[]:teamFindNames().slice().sort((a,b)=>homeShort(a).localeCompare(homeShort(b)));
  const fan=team?`<small>${esc(homeShort(team))} Fan</small>`
    :`<select aria-label="Choose your team" onchange="homeFanTeam(this.value)"><option value="">Choose your team</option>${names.map(n=>`<option value="${esc(n)}">${esc(homeShort(n))}</option>`).join('')}</select>`;
  const c=team&&teamColors(team);
  const cell=(v,k,cls='')=>`<div${cls?` class="${cls}"`:''}><b>${v}</b><small>${k}</small></div>`;
  const dots=`<span class="jtForm" role="img" aria-label="${form.length?`Last ${form.length}: ${form.filter(Boolean).length} right`:'No graded picks yet'}">${Array.from({length:5},(_,i)=>`<i class="${i<form.length?form[i]?'w':'l':''}"></i>`).join('')}</span>`;
  return homeTile('jtFan','Build your fan card','openMyProfile()',
    `<div class="jtFanCard"${c?` style="--c:${c.bg}"`:''}><div class="jtWho">${profileAvatarHTML(p)}<span>${profileRoleTag(p)}<b>${esc(p.name||'New fan')}</b>${fan}</span><span class="jtLevel" role="img" aria-label="Level ${lvl}">${lvl}</span></div><div class="jtStats">${cell(profileRecord(st),'Record')}${cell(st.graded?profilePct(st.hits,st.graded):'—','Hit rate',st.graded?'good':'')}${cell(Number(st.bestRun)||0,'Best run')}${cell(profileRecord(st.bySport?.ncaaf),'Football')}${cell(profileRecord(st.bySport?.ncaam),'Basketball')}<div>${dots}<small>Last 5</small></div></div></div>`);
}
function homeFanTeam(name){if(name&&!isFollowingTeam(name))toggleFavoriteTeam(name)}
// Someone who already has a card gets it redrawn from the server once a day;
// a visitor who never made one never asks.
function homeFanHydrate(){
  const kept=homeFanKept();if(!kept&&!myProfileId())return;
  if(kept&&Date.now()-Number(kept.at||0)<864e5||PROFILE_LOADING)return;
  loadProfileQuietly().then(()=>{if(VIEW==='home')homeRepaint('jtFan',homeFanTile())});
}

function homeJumpHTML(){
  if(SPOT_FEED===undefined)return '';
  const rise=homeRiserTile();
  return `<section class="jp${rise?'':' noRise'}" aria-labelledby="jumpTitle"><h2 id="jumpTitle">Jump in</h2>${homeLoungeTile()}${homeDebateTile()}${rise}${homeCompareTile()}${homeBracketTile()}${homeFanTile()}</section>`;
}
function homeJumpHydrate(){if(SPOT_FEED===undefined)return;homeBracketHydrate();homeFanHydrate();homeDebateHydrate()}

/* ---- Your picks (1229K, the owner's pick A): the visitor's own games still to
   be played, under the big game. Read from the picks this browser keeps, for the
   sport on screen: a stored pick has no kickoff, so the schedule supplies it.
   Nobody without an open pick sees the row. */
function homeOpenPicks(){
  const picks=btmLoad().picks||{};
  return (DATA?.matches||[]).filter(m=>['h','a'].includes(picks[m.id]?.pick)&&isCommunityPickOpen(m)).sort((a,b)=>kickMs(a)-kickMs(b));
}
function homeMinePick(m){
  const read=(typeof trdlabReadFor==='function'?trdlabReadFor(m):null)||m.trdlab_pick||{},side=btmLoad().picks[m.id].pick;
  const full=k=>(read.sides||[]).find(s=>!!s.is_home===(k==='h'))?.selection||(k==='h'?m.home.name:m.away.name);
  const mine=full(side),other=full(side==='h'?'a':'h');
  const model=read.pick_name&&homeNum(read.model_pct)!=null?homeSame(read.pick_name,mine)?mine:other:'';
  return {id:String(m.id),mine,other,when:spotWhen(m.kickoff),model,pct:read.model_pct,agree:model===mine};
}
function homeMineCard(p){
  // Black and near-black schools get a slate, as on the big game's court.
  const colour=n=>{const c=spotColour({name:n});return whiteTextColour(Math.max(...[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)))<48?'#44505f':c)};
  const model=p.model?`<span class="hpkModel${p.agree?' agree':''}"><small>Model</small><i>${esc(teamLetters(p.model))}</i><b>${modelPctLabel(p.pct)}</b></span>`:'';
  return `<button type="button" class="hpkCard" data-pick="${esc(p.id)}" onclick="openMatchModal(this.dataset.pick)" aria-label="${esc(`Your pick: ${homeShort(p.mine)} over ${homeShort(p.other)}, ${p.when}. Open the game`)}"><span class="hpkField" style="--a:${colour(p.mine)};--b:${colour(p.other)}"><span class="hpkMine"><i>${esc(teamLetters(p.mine))}</i><b>${esc(homeShort(p.mine))}</b><em>✓</em></span><span class="hpkThem"><i>${esc(teamLetters(p.other))}</i><b>${esc(homeShort(p.other))}</b></span></span><span class="hpkFoot"><small>${esc(p.when)}</small>${model}</span></button>`;
}
function homeMineHTML(){
  if(SPOT_FEED===undefined)return '';
  const all=homeOpenPicks(),next=all.slice(0,3);if(!next.length)return '';
  return `<section class="hpk" aria-labelledby="homeMineTitle"><div class="hpkHead"><h2 id="homeMineTitle">Your picks</h2><button type="button" class="hpkAll" onclick="navGo('community')">${all.length>3?`All ${all.length} picks`:"Pick 'Em"} <span aria-hidden="true">→</span></button></div><div class="hpkGrid${next.length===1?' one':''}" style="--n:${next.length}">${next.map(m=>homeMineCard(homeMinePick(m))).join('')}</div></section>`;
}
// After a pick is saved, changed or undone on Home. What the visitor is looking
// at stays where it is, and a card that only changed keeps its focus.
function homeMinePaint(){
  const host=document.querySelector('#view-home');if(VIEW!=='home'||GAME_PICK_SENDING||!host)return;
  const old=host.querySelector('.hpk'),box=document.createElement('div');box.innerHTML=homeMineHTML();
  const now=box.firstElementChild,ids=s=>s?[...s.querySelectorAll('.hpkCard')].map(c=>c.dataset.pick).join():'';
  if(!old&&!now||old&&now&&old.outerHTML===now.outerHTML)return;
  if(old&&now&&ids(old)===ids(now)){
    old.querySelector('.hpkAll').innerHTML=now.querySelector('.hpkAll').innerHTML;
    const fresh=[...now.querySelectorAll('.hpkCard')];
    old.querySelectorAll('.hpkCard').forEach((c,i)=>{c.innerHTML=fresh[i].innerHTML;c.setAttribute('aria-label',fresh[i].getAttribute('aria-label'))});
    return;
  }
  const seen=[...host.children].find(e=>e!==old&&!e.classList.contains('srOnly')&&e.getBoundingClientRect().bottom>80);
  const draw=()=>{if(old&&now)old.replaceWith(now);else if(old)old.remove();else host.querySelector('.jp')?.before(now)};
  if(seen)homeHoldPlace(()=>seen,draw);else draw();
}

/* ---- Pick this week's games: the same pick as Pick 'Em and the game window.
   The feed ranks the games; a game that has started, or that this browser cannot
   match to the schedule, makes way for the next one. So does one already
   picked, the next time Home is drawn: it is in Your picks by then. */
function homePickGames(){
  const sport=homeSport(),f=SPOT_FEED,picks=btmLoad().picks||{};if(!f)return [];
  const big=spotlightSlides(f).map(s=>s.game).filter(Boolean),same=(a,b)=>a.kickoff===b.kickoff&&a.home.short===b.home.short;
  return (f.featured||[]).filter(g=>g.sport===sport&&!big.some(b=>same(b,g)))
    .map(g=>({g,m:spotMatch(spotGameKey(g))})).filter(x=>x.m&&isCommunityPickOpen(x.m)&&!picks[x.m.id]).slice(0,3);
}
function homePickButtons(m){
  const id=String(m.id),pick=(btmLoad().picks||{})[id]?.pick,busy=GAME_PICK_SENDING===id?' disabled':'';
  const btn=(side,name)=>{const on=pick===side;return `<button type="button" data-side="${side}" aria-pressed="${on}" aria-label="${esc(`${on?'Your pick: ':'Pick '}${name}`)}"${busy} onclick="pickInGame('${esc(id)}','${side}')">${on?'✓ ':''}${esc(homeShort(name))}</button>`};
  const full=side=>(m.trdlab_pick?.sides||[]).find(s=>!!s.is_home===(side==='h'))?.selection||(side==='h'?m.home.name:m.away.name);
  return btn('a',full('a'))+btn('h',full('h'))+(GAME_PICK_ERROR===id?'<p class="jtErr" role="status">Your pick was not saved. Tap a team to try again.</p>':'');
}
function homePickCount(){
  const box=document.querySelector('#view-home .homePickCount');if(!box)return;
  const cards=[...document.querySelectorAll('#view-home .homePickBtns')],picks=btmLoad().picks||{};
  box.textContent=`${cards.filter(c=>picks[c.dataset.game]).length} of ${cards.length} picked`;
}
function homePickPaint(id){
  homeMinePaint();
  const box=[...document.querySelectorAll('#view-home .homePickBtns')].find(x=>x.dataset.game===String(id)),m=gamePickMatch(id);if(!box||!m)return;
  const side=box.contains(document.activeElement)?document.activeElement.dataset.side:'';
  box.innerHTML=homePickButtons(m);homePickCount();
  if(side)box.querySelector(`[data-side="${side}"]`)?.focus({preventScroll:true});
}
function homePicksHTML(){
  const games=homePickGames();if(!games.length)return '';
  const picks=btmLoad().picks||{},title=g=>`${g.away.short} ${spotAt(g)} ${g.home.short}`;
  return `<section class="spotFeat" aria-labelledby="spotFeatTitle"><div class="spotFeatHead"><h2 id="spotFeatTitle">Pick this week's games</h2><small class="homePickCount" role="status">${games.filter(x=>picks[x.m.id]).length} of ${games.length} picked</small></div>
    <div class="spotFeatGrid" style="--n:${games.length}">${games.map(({g,m})=>`<article class="spotCard"><button type="button" class="spotCardOpen" ${spotGameAttrs(g)} onclick="spotlightOpenGame(this.dataset)" aria-label="${esc('Open '+title(g))}">${spotSplit(g.away,g.home)}</button>
    <div class="spotCardBody"><div class="homePickBtns" data-game="${esc(String(m.id))}" role="group" aria-label="${esc('Your pick, '+title(g))}">${homePickButtons(m)}</div><div class="spotCardFoot"><small>${esc(spotWhen(g.kickoff))}</small><span class="spotCardPick" title="Model's pick"><i>${esc(teamLetters(g.pick))}</i><b>${spotPct(g.model_pct)}</b></span></div></div></article>`).join('')}</div></section>`;
}
if(VIEW==='home'&&DATA?.comp_key&&document.querySelector('#view-home .spot'))renderHome();
