// ---- Workshop (1226F) ------------------------------------------------------
// Where a fan suggests something and votes, and the site's one short roadmap.
// List only what is live or really planned; how the site works is on qa.html.
(function(){
  const X='https://x.com/MatchdayTRM';
  const ROADMAP=[
    ['Live','Matchday Terminal',"Ratings, forecasts, research, Pick 'Em, Talk and the Lounge.",'on'],
    ['In testing','Sign in with Google','Your profile and picks on every device. <a href="qa.html#testers">Help test it</a>','on'],
    ['Planned','Automatic updates','New ratings and picks without anyone at a computer.','']];
  // Each theme: name, color, text on it, dark shade. A tap recolors the small
  // screen only; nothing is saved and the site itself never changes.
  const THEMES=[['Lime','#b4d62c','#0b0f06','#26330a'],['Blue','#4c9bff','#04101f','#0f2f5c'],['Red','#ff5a5f','#1c0405','#561318'],['Orange','#ff8f33','#1c0c00','#5a2a08'],['Purple','#a98bff','#0f0722','#34206e'],['Gold','#f0c040','#1a1200','#4f3b08']];
  let theme=0;
  const themeVars=()=>{const [,t,k,d]=THEMES[theme];return `--t:${t};--k:${k};--d:${d}`};
  window.workshopTheme=function(i){
    if(!THEMES[i])return;theme=i;
    document.querySelector('#view-workshop .wsMini').style.cssText=themeVars();
    document.querySelectorAll('#view-workshop .wsSw button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
  };
  // The sample order is our own top five for the sport on screen, not fan votes.
  function sampleTop(){
    const t=currentSportKey()==='ncaam'?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null):(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null);
    const names=(t?.rankings||[]).slice(0,5).map(r=>r.name);
    return names.length===5?names:[1,2,3,4,5].map(n=>`Your No. ${n}`);
  }
  // ---- Votes (Build 1232H). The server's side is api/_ideas.js, with the same
  // ids. The page draws from this file at once; counts, fans' own ideas and
  // our answers follow from a copy shared for 15 minutes, so opening the page
  // rarely wakes the database.
  // RETIRED ideas (1234A) stay stored on the server but are not shown.
  const CARDS=['ideathemes','ideatop25x'],RETIRED=['idearooms0','ideatools0'],SHOWN=8,CLOSED=['live','no'];
  const ANSWER={planned:'Planned',building:'Building now',live:'Live',later:'Not now',no:'No'};
  const DRAFT={title:'',why:''};
  let IDEAS=[],MINE=new Set(),FOUNDER=false,WAITING=[],AT=0,FRESH=false,BUSY=false,ALL=false,SAID='',WRONG='';
  const known=id=>IDEAS.find(i=>i.id===id);
  const me=()=>({deviceId:deviceId(),handle:guestHandle()});
  function voteHTML(id){
    const idea=known(id),n=idea?.votes||0,on=MINE.has(id),count=n?`<b>${n}<span class="srOnly"> ${n===1?'fan wants':'fans want'} this</span></b>`:'';
    if(CLOSED.includes(idea?.answer))return n?`<span class="vtDone">${n} ${n===1?'fan':'fans'} wanted this</span>`:'';
    return `<button type="button" class="vtBtn${on?' on':''}" aria-pressed="${on}" onclick="workshopVote('${id}')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5l7 8h-4.5v6h-5v-6H5z"/></svg>${on?'You want this':'I want this'}${count}</button>`;
  }
  const whyHTML=idea=>idea?.answer&&idea.answer!=='open'&&idea.note?`<p class="vtWhy"><b>Matchday's answer</b>${esc(idea.note)}</p>`:'';
  const cardTag=(id,start)=>`<span class="wsTag" data-tag="${id}" data-start="${start}">${start}</span>`;
  const cardVote=id=>`<div class="vtSlot" data-vote="${id}">${whyHTML(known(id))}${voteHTML(id)}</div>`;
  function listHTML(){
    const own=IDEAS.filter(i=>!CARDS.includes(i.id)).sort((a,b)=>CLOSED.includes(a.answer)-CLOSED.includes(b.answer)||b.votes-a.votes||b.createdAt-a.createdAt);
    const rows=own.slice(0,ALL?own.length:SHOWN).map(i=>`<li class="vtRow"><div><span class="vtSt${ANSWER[i.answer]?' yes':''}">${ANSWER[i.answer]||'Open'}</span><h3>${esc(i.title)}</h3><p>${esc(i.why)}</p>${whyHTML(i)}</div><div data-vote="${esc(i.id)}">${voteHTML(i.id)}</div></li>`).join('');
    return rows?`<ul class="vtList">${rows}${own.length>SHOWN&&!ALL?`<li class="vtMore"><button type="button" class="gamesTextLink" onclick="workshopAllIdeas()">Show all ${own.length} ideas</button></li>`:''}</ul>`:'';
  }
  const formHTML=()=>`<form class="vtForm" onsubmit="workshopPost(event)"><h3>Have an idea?</h3><label>Your idea<input class="vtIn" id="vtTitle" maxlength="80" required autocomplete="off" value="${esc(DRAFT.title)}" oninput="workshopDraft('title',this.value)"></label><label>Why fans would want it<textarea class="vtIn" id="vtWhy" rows="2" maxlength="200" required oninput="workshopDraft('why',this.value)">${esc(DRAFT.why)}</textarea></label><button type="submit" class="wsBtn">Post an idea</button><p class="vtSaid" role="status"></p></form>`;
  function reviewHTML(){
    if(!FOUNDER)return '';
    const opts=skip=>IDEAS.filter(i=>i.id!==skip).map(i=>`<option value="${esc(i.id)}">${esc(i.title)}</option>`).join('');
    const waiting=WAITING.map(i=>`<li><span><b>${esc(i.title)}</b><small>${esc(i.why)}</small></span><span class="talkActs"><button type="button" class="talkAct on" onclick="workshopJudge(this,'approve','${esc(i.id)}')">Approve</button><select class="talkInput" aria-label="Repeats this idea"><option value="">Repeats…</option>${opts(i.id)}</select><button type="button" class="talkAct" onclick="workshopJudge(this,'merge','${esc(i.id)}')">Join them</button><input class="talkInput" maxlength="200" aria-label="Reason, sent to the fan" placeholder="Reason (optional)"><button type="button" class="talkAct quiet" onclick="workshopJudge(this,'remove','${esc(i.id)}')">Remove</button></span></li>`).join('');
    return `<div class="vtMod${waiting?'':' none'}"><h3>Review ideas</h3>${waiting?`<ul class="talkQueue">${waiting}</ul>`:'<p>Nothing waiting.</p>'}
      <div class="talkActs"><select class="talkInput" data-k="id" aria-label="Idea to answer">${opts()}</select><select class="talkInput" data-k="answer" aria-label="Your answer">${Object.entries(ANSWER).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}<option value="open">Open again</option></select><input class="talkInput" data-k="note" maxlength="200" aria-label="The reason, shown to fans" placeholder="The reason, shown to fans"><button type="button" class="talkAct on" onclick="workshopJudge(this,'answer')">Answer</button></div></div>`;
  }
  // Only what changed is redrawn, so nobody loses what they are typing.
  function paint(judged){
    const host=document.getElementById('view-workshop');if(!host?.querySelector('.vtOwn'))return;
    const held=document.activeElement?.closest?.('[data-vote]')?.dataset.vote;
    host.querySelector('.vtOwn').innerHTML=listHTML();
    host.querySelectorAll('.vtSlot').forEach(el=>{el.innerHTML=whyHTML(known(el.dataset.vote))+voteHTML(el.dataset.vote)});
    host.querySelectorAll('[data-tag]').forEach(el=>{el.textContent=ANSWER[known(el.dataset.tag)?.answer]||el.dataset.start});
    if(judged||!host.querySelector('.vtMod'))host.querySelector('.vtReview').innerHTML=reviewHTML();
    const said=host.querySelector('.vtSaid');said.textContent=WRONG||SAID;said.classList.toggle('bad',!!WRONG);
    if(held)host.querySelector(`[data-vote="${held}"] button`)?.focus({preventScroll:true});
  }
  function take(d){IDEAS=(d.ideas||[]).filter(i=>!RETIRED.includes(i.id));if(d.votes){MINE=new Set(d.votes);FOUNDER=!!d.founder;WAITING=d.waiting||[];FRESH=true}}
  async function load(){
    if(!LEADERBOARD_URL||Date.now()-AT<60000)return;
    AT=Date.now();FRESH=false;
    let joined=false;try{joined=localStorage.getItem('matchday.talked')==='1'}catch(e){}
    // Only a fan who has taken part has votes to look up.
    if(joined||authToken()||(typeof myProfileId==='function'&&myProfileId()))lbPost('workshop-mine',me()).then(d=>{if(d?.ok&&!BUSY){take(d);paint(true)}});
    try{const r=await fetch(LEADERBOARD_URL+'?action=workshop-ideas');const d=r.ok?await r.json():null;if(d?.ok&&!FRESH&&!BUSY){take(d);paint()}}catch(e){}
  }
  window.workshopVote=async function(id){
    if(BUSY||!LEADERBOARD_URL)return;
    let idea=known(id);if(!idea)IDEAS.push(idea={id,title:'',why:'',votes:0,answer:'open',createdAt:0});
    const on=!MINE.has(id),was=idea.votes;
    // Shown at once, and put back if the server says no.
    const set=(yes,n)=>{yes?MINE.add(id):MINE.delete(id);const now=known(id);if(now)now.votes=n};
    BUSY=true;SAID=WRONG='';set(on,Math.max(0,was+(on?1:-1)));paint();
    const d=await lbPost('workshop-vote',{...me(),id,on});BUSY=false;
    if(d?.ok){set(d.on,d.votes);FRESH=true;try{localStorage.setItem('matchday.talked','1')}catch(e){}}
    else{set(!on,was);WRONG=d?.error||'Your vote did not go through. Try again.'}
    paint();
  };
  window.workshopAllIdeas=function(){ALL=true;paint()};
  window.workshopDraft=function(key,value){DRAFT[key]=value};
  window.workshopPost=async function(event){
    event.preventDefault();if(BUSY)return;
    const form=event.target,button=form.querySelector('button');
    BUSY=button.disabled=true;SAID=WRONG='';paint();
    const who=typeof talkWriter==='function'?await talkWriter():me();
    const d=await lbPost('workshop-idea',{...who,title:DRAFT.title,why:DRAFT.why});
    BUSY=button.disabled=false;
    if(d?.ok){SAID=d.flash;DRAFT.title=DRAFT.why='';form.reset();form.querySelectorAll('.vtIn').forEach(el=>{el.value=''});try{localStorage.setItem('matchday.talked','1')}catch(e){}}
    else{WRONG=d?.error||'That did not go through. Try again.';if(d?.field)document.getElementById(d.field==='why'?'vtWhy':'vtTitle')?.focus()}
    paint();
  };
  window.workshopJudge=async function(button,act,id){
    if(BUSY)return;const box=button.parentElement,pick=k=>box.querySelector(`[data-k="${k}"]`)?.value;
    const body=act==='answer'?{id:pick('id'),answer:pick('answer'),note:pick('note')}:{id,into:box.querySelector('select').value,note:act==='remove'?box.querySelector('input').value:''};
    BUSY=true;SAID=WRONG='';const d=await lbPost('workshop-moderate',{...me(),act,...body});BUSY=false;
    if(d?.ok)take(d);else WRONG=d?.error||'That did not go through.';
    paint(!!d?.ok);
  };
  function ideasHTML(){
    return `<section aria-labelledby="wsIdeas"><h2 class="wsH" id="wsIdeas">Vote on an idea</h2><div class="wsLab">
      <div class="wsLabTheme"><div class="wsLabText">${cardTag('ideathemes','Preview')}<h3>Color themes</h3><p>Tap a color to see it on Matchday. It's only a preview.</p>
        <div class="wsSw" role="group" aria-label="Preview a color">${THEMES.map(([name,c],i)=>`<button type="button" style="--c:${c}" aria-label="${name}" aria-pressed="${i===theme}" onclick="workshopTheme(${i})"></button>`).join('')}</div>${cardVote('ideathemes')}</div>
        <div class="wsMini" style="${themeVars()}" aria-hidden="true"><div><div class="wsMiniNav"><b>Home</b><span>Games</span><span>Explore</span><i></i></div><div class="wsMiniBody"><div class="wsMiniGame"><small>Big game</small><strong>Rivalry week</strong><span>Make your pick</span></div><div class="wsMiniRows"><small>Rankings</small><u style="--w:96%"></u><u style="--w:80%"></u><u style="--w:66%"></u><u style="--w:50%"></u></div></div></div></div></div>
      <div class="wsLabRank"><div class="wsLabPic" aria-hidden="true">${sampleTop().map((n,i)=>`<div class="wsPos${i===2?' up':''}"><em>${i+1}</em>${esc(n)}<i>&#8597;</i></div>`).join('')}</div><div class="wsLabText">${cardTag('ideatop25x','Idea')}<h3>Fan Top 25</h3><p>Put the teams in your order each week and see where fans disagree.</p>${cardVote('ideatop25x')}</div></div>
    </div><div class="vtOwn">${listHTML()}</div><div class="vtReview">${reviewHTML()}</div></section>`;
  }
  window.renderWorkshop=function(){
    const host=document.getElementById('view-workshop');if(!host)return;
    host.innerHTML=`<div class="vhead pageHead" role="heading" aria-level="1">Workshop</div>
      <section class="wvHero" aria-labelledby="wvName"><div class="wvSay"><h2 id="wvName">A free hobby project</h2>
        <p>Matchday Terminal covers college football and men's college basketball. One person runs it.</p>
        <p>The plan is to keep it running, and to add to it when fans ask for something. Post an idea here, or vote on one below.</p>
        <p>Every idea is read before it goes up. Votes never change a pick, rating or grade.</p>
        <div class="wvAct"><span class="wvAsk">Found a mistake?</span><a class="wsBtn" href="${X}" target="_blank" rel="noopener">Message on X</a></div></div>${formHTML()}</section>
      ${ideasHTML()}
      <section aria-labelledby="wvRoad"><h2 class="wsH" id="wvRoad">Where things stand</h2><div class="wvRoad">
        ${ROADMAP.map(([t,b,d,c])=>`<div class="wvStage ${c}"><span class="wsTag">${t}</span><h3>${b}</h3><p>${d}</p></div>`).join('')}</div></section>`;
    paint();load();
  };
})();
