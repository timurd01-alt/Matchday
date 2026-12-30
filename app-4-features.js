function _insightFocusHTML(focus){
  let h=`<div class="seclbl">In focus</div>`;
  if(focus){
    h+=`<div class="ins-match">${esc(focus.home?.name||'Home')} <span class="evs">v</span> ${esc(focus.away?.name||'Away')}</div><div class="ins-sub">${liveScore(focus)?`${esc(liveScore(focus).label)} · ${esc(scorePlainText(focus))}`:focus.status==='LIVE'?'Awaiting final':focus.status==='FINISHED'?`Final · ${esc(scorePlainText(focus))}`:`${esc(focus.stage||'')} · ${kickIn(focus.kickoff)}`}</div>`;
    h+=insightModelBlock(focus);
    const x=(focus.markets||{})['1x2']||{};
    if(x.home_pct!=null){const twoWay=_isTwoWay(focus);h+=`<div class="prob insightProb"><div class="problbl"><span>${esc(focus.home?.code||'H')}</span>${twoWay?'':'<span>draw</span>'}<span>${esc(focus.away?.code||'A')}</span></div>${bar1x2(x.home_pct,twoWay?null:x.draw_pct,x.away_pct)}</div>`;}
  }else{
    h+=`<div class="faintline">No match in focus yet.</div>`;
  }
  return h;
}
function _insightFocusPool(M){
  const eligible=M;
  const primary=eligible.filter(m=>isFavoriteMatch(m)&&isVisibleUpcoming(m)).sort(fixtureSort)[0]||eligible.filter(isVisibleUpcoming).sort(fixtureSort)[0]||eligible.find(m=>isFavoriteMatch(m)&&m.status==='FINISHED')||eligible.find(m=>m.status==='FINISHED')||eligible.find(m=>m.status==='LIVE')||eligible[0];
  if(!primary)return [];
  // rotate the primary focus alongside a few other upcoming games within a
  // near-term window so a months-away fixture can't outrank this week's games
  const candidates=eligible.filter(m=>isVisibleUpcoming(m)&&m.id!==primary.id);
  const others=nearTermPool(candidates,4).slice(0,4);
  return [primary,...others];
}
function renderInsight(){
  const host=$('#insight');
  if(!host)return;
  const M=DATA.matches||[];
  const pool=_insightFocusPool(M);
  const n=diverseNews(6);
  const newsHTML=n.length?`<div class="seclbl" style="margin-top:18px">Latest from multiple sources</div>`+n.map(a=>`<a class="ins-news" href="${safeHref(a.link||a.url)}" target="_blank" rel="noopener"><span class="insSource">${esc(sourceName(a))}</span><br>${esc(a.headline||a.title||'Untitled')}</a>`).join(''):'';
  host.innerHTML=`<div id="insightFocus">${_insightFocusHTML(pool[0]||null)}</div>${newsHTML}`;
  runCarousel('insight',pool,$('#insightFocus'),_insightFocusHTML,6000);
}





/* ===== V9 PATCH: restore missing match stats helpers =====
   V8 accidentally removed the statsPanel/statMetric helpers that the expanded
   match view uses. This restores them safely so the modal can render again. */
function fmtStat(v){return (v===undefined||v===null||v==='')?'-':String(v)}
function statMetric(label,h,a){
  const hn=statNum(h),an=statNum(a),tot=Math.max(1,hn+an);
  const hw=hn||an?Math.max(4,hn/tot*100):50;
  const aw=hn||an?Math.max(4,an/tot*100):50;
  return `<div class="statMetric"><div class="val home">${esc(fmtStat(h))}</div><div class="mid"><div class="lab"><span>${esc(label)}</span><span>${hn>an?esc(window.DATA_HNAME||'Home'):an>hn?esc(window.DATA_ANAME||'Away'):'even'}</span></div><div class="metricBar"><i style="width:${hw}%"></i><i style="width:${aw}%"></i></div></div><div class="val away">${esc(fmtStat(a))}</div></div>`;
}
function statsPanel(m){
  window.DATA_HNAME=m?.home?.code||'Home';
  window.DATA_ANAME=m?.away?.code||'Away';
  const sx=m?.stats_extra,hs=sx?.home||{},as=sx?.away||{};
  const ph=sx?pressure(sx,'home'):0,pa=sx?pressure(sx,'away'):0;
  const leader=!sx?'Waiting':ph===pa?'Balanced':ph>pa?(m?.home?.code||m?.home?.name):(m?.away?.code||m?.away?.name);
  let html=`<div class="statsBoard"><div class="seclbl">Match read</div><div class="matchRead">${teamSnap(m?.home||{},'home',m?._comp)}<div class="snapMid"><span>${esc(m?.status||'')}</span><b>${esc(scorePlainText(m||{}))}</b><span>${esc(m?.stage||'')}</span></div>${teamSnap(m?.away||{},'away',m?._comp)}</div>`;
  if(sx){
    html+=`<div class="statHero"><div class="pressureChip"><div class="label">Pressure index</div><div class="value">${Math.round(ph)}–${Math.round(pa)}</div><div class="sub">${esc(leader)} ${leader==='Balanced'?'match':'lean'} · not xG</div></div><div class="pressureChip"><div class="label">Best public signal</div><div class="value">${esc(leader)}</div><div class="sub">based on shots, SOT, possession, corners and cards</div></div></div><div class="statMetrics">${statMetric('Shots',hs.shots,as.shots)}${statMetric('Shots on target',hs.shots_on_target,as.shots_on_target)}${statMetric('Possession',hs.possession,as.possession)}${statMetric('Corners',hs.corners,as.corners)}${statMetric('Fouls',hs.fouls,as.fouls)}${statMetric('Offsides',hs.offsides,as.offsides)}${statMetric('Saves',hs.saves,as.saves)}${statMetric('Cards',`${hs.yellow_cards||0}Y ${hs.red_cards||0}R`,`${as.yellow_cards||0}Y ${as.red_cards||0}R`)}</div>`;
  }else{
    html+=`<div class="emptyStats"><b>${m.status==='FINISHED'?'Box score unavailable':m.status==='LIVE'?'Postgame stats pending':'Box score not yet available'}</b><span>${m.status==='UPCOMING'?'Stats appear in the postgame review.':'This source has not released final team stats for this fixture. The pregame model used form, odds, standings, ratings and market movement instead.'}</span></div>`;
  }
  return html+`</div>`;
}

/* ===== EXPANDED MATCH VIEW FIX — v8 =====
   Restores reliable card expansion by overriding the modal opener with a safe,
   global version. It keeps Forecast/Model/In Focus work, but prevents one bad
   panel from blocking the whole match window. */
/* dedup */
function safeMatchDetails(m){
  try{
    const html=details(m);
    if(html&&String(html).trim())return html;
  }catch(err){
    console.error('Match details failed; using fallback panel:',err);
  }
  try{return simpleMatchFallbackPanel(m)}
  catch(err2){
    console.error('Fallback details also failed:',err2);
    return `<div class="emptyStats">Expanded match view could not render this fixture. Open the browser console for details.</div>`;
  }
}
window.closeMatchModal=function(){
  const modal=document.getElementById('matchModal');
  if(modal)modal.classList.remove('show');
  document.body.classList.remove('modalOpen');
};
window.openMatchModal=function(id){
  try{
    if(id&&typeof id==='object'&&id.closest){
      const art=id.closest('article.card,[data-id]');
      id=art?art.dataset.id:id;
    }
    const key=String(id??'');
    const m=BYID[key]||(DATA.matches||[]).find(x=>String(x.id)===key)||gameById(key);
    if(!m){console.warn('Match not found for expanded view:',id);return;}
    let modal=document.getElementById('matchModal');
    if(!modal){
      modal=document.createElement('div');
      modal.id='matchModal';
      modal.className='matchModal';
      modal.addEventListener('click',e=>{if(e.target===modal)window.closeMatchModal()});
      document.body.appendChild(modal);
    }
    const hmeta=t=>esc(teamStandingsMeta(m.status==='UPCOMING'?{...t,record:upcomingTeamRecord(t,m._comp)}:t,m._comp,{form:true,hideStaleRecord:_v15CompetitionKey(m)==='NCAAF'}).join(' · '));
    const rawScore=scorePlainText(m).trim()||'TBD';
    const body=safeMatchDetails(m);
    modal.innerHTML=`<section class="matchSheet modernMatchSheet" role="dialog" aria-modal="true" aria-label="Expanded matchup analysis"><div class="modalHero" style="--h:${teamRowColour(m.home?.name)};--a:${teamRowColour(m.away?.name)}"><button class="modalClose" onclick="closeMatchModal()" aria-label="Close">×</button><div class="modalStage"><span>${[m.stage||'Matchup',m.neutral===true?'Neutral site':'',typeof m.venue==='string'?m.venue:''].filter(Boolean).map(esc).join(' · ')}</span><b>${esc(liveScore(m)?(liveScore(m).final?'FINAL':'LIVE'):m.status==='LIVE'?'LIVE':m.status||'UPCOMING')}</b></div><div class="modalFixture"><div class="modalTeam"><div class="modalName">${teamMarkHTML(m.home)}<span>${esc(m.home?.name||'Home')}</span></div><div class="modalMeta">${hmeta(m.home)}</div>${gameTeamLinkHTML(m.home)}</div><div class="modalScore"><div class="bigScore${/\d:\d/.test(rawScore)?' isTime':''}">${esc(rawScore)}</div><div class="modalStatus">${liveScore(m)?esc(liveScore(m).label):m.status==='LIVE'?'Final score pending':m.status==='FINISHED'?new Date(m.kickoff).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}):kickIn(m.kickoff)}${liveScore(m)?.final||m.status==='FINISHED'||!watchOf(m).length?'':` · Watch on ${esc(watchOf(m).join(', '))}`}</div></div><div class="modalTeam away"><div class="modalName"><span>${esc(m.away?.name||'Away')}</span>${teamMarkHTML(m.away,'away')}</div><div class="modalMeta">${hmeta(m.away)}</div>${gameTeamLinkHTML(m.away)}</div></div></div><div class="modalBody">${body}</div></section>`;
    modal.dataset.matchId=String(m.id);
    modal.classList.add('show');
    document.body.classList.add('modalOpen');
  }catch(err){
    console.error('openMatchModal failed:',err);
    alert('Expanded view failed to open. Check the browser console for details.');
  }
};
// A dialog opened over the game window (Share, the age question) has the keys.
const dialogOverMatch=()=>{const d=document.getElementById('rsAllDialog');return !!d&&!d.hidden};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialogOverMatch())window.closeMatchModal()});


/* ===== OFFICIAL PICK / UPSET WATCH SEPARATION — v10 =====
   UI-side safety gate: an upset candidate can be shown as dangerous without
   replacing the official pick when the market gap is too large. */
function _isTwoWay(m){return TWO_WAY_COMPETITIONS.has(String(m?._comp||DATA.comp_key||'').toLowerCase());}
const US_SCORE_TERM={ncaaf:'points',ncaam:'points'};
function _totalsUnit(m){return US_SCORE_TERM[String(m?._comp||DATA.comp_key||'').toLowerCase()]||'goals';}
/* dedup */
// The rail shows the engine's read or it shows nothing. Matchday's own
// `prediction` used to sit beneath it under "Locked model pick" -- a second
// model under the same word, and on a college fixture with no market it printed
// a confidence beside "no market to compare against" for a number this site
// does not stand behind.
function insightModelBlock(m){
  return matchdayLivePickHTML(m)
    ||'<div class="seclbl">Model read</div><div class="nomk">No model read on this fixture yet.</div>';
}
// Same lookup the expanded view uses, so the row on the card and the panel it
// opens onto cannot name different sides. It used to read m.engine_pick
// alone, which only a scheduled build writes -- on a push deploy the card
// therefore carried no pick at all while the expanded view still showed one.
/* How much the model expects the pick to win by, in whole points: "by 5".
   Plain words, not a spread, and only when the margin agrees with the pick. */
function pickMarginHTML(p){
  // The margin the win chance rests on. The projected score is written from
  // the same line (engine_handoff.py), so the match window agrees.
  const mg=Number(p?.model_line?.home_margin??NaN);
  if(!Number.isFinite(mg))return '';
  const by=Math.round(p.pick==='a'?-mg:mg);
  return by>=1?`<span class="pmargin">by ${by}</span>`:'';
}
function matchdayLivePickHTML(m){
  const p=engineReadFor(m);
  const basketball=String(m._comp||DATA.comp_key||currentSportKey()).toLowerCase()==='ncaam';
  const pastTip=basketball&&m.status==='UPCOMING'&&!kickoffTimeTbd(m)&&kickMs(m)>0&&kickMs(m)<=Date.now();
  if(!p){
    if(!basketball||m.status!=='UPCOMING')return '';
    const graceOpener=m.away?.name==='Grace University'&&['2026-11-05','2026-11-06'].includes(String(m.kickoff).slice(0,10));
    const note=graceOpener?'Grace (CA) entered the season without prior varsity results.':pastTip?'Tip time has passed. No archived pregame forecast on this card.':'No published pregame forecast';
    return '<div class="pick"><span class="pl">Model</span><span>'+note+'</span></div>';
  }
  const model=Number(p.model_pct);
  const locked=m.status!=='FINISHED'&&!kickoffTimeTbd(m)&&pickLocked(p);
  if(!locked)awaitLock(p);
  return `<div class="pick matchdayLivePick"><span class="pl">Model${locked?' · Locked':''}</span><span class="pn">${p.pick_name?powerName(p.pick_name):'No pick'}</span><span class="pc">${modelPctLabel(model)}</span>${pickMarginHTML(p)}<span class="pnote">${p.graded===false?`<span title="${esc(p.grading_note||'')}">Not graded · FBS vs FCS</span>`:pastTip?'Pregame prediction':p.model_name==='NCAAM school-results margin model'?'Based on opponent-adjusted school results':locked?'Final since an hour before kickoff':'Updates until an hour before kickoff'}</span></div>`;
}
// Game cards give each name about 83px at their narrowest (a 360px card).
// These schools have one word wider than that, so the card uses a short form
// the school itself goes by instead of splitting the word ("Tennesse / e").
// Audited 2026-09-25 against every NCAAF and NCAAM fixture name; hyphenated
// names are left alone because they break cleanly at the hyphen.
const CARD_SHORT_NAMES={
  'Northwestern':'NU','Massachusetts':'UMass','Massachusetts-Boston':'UMass Boston','Pennsylvania':'Penn',
  'Florida International':'FIU','Columbia International':'CIU','Northeastern':'NEU',
  'Northwestern State':'NW State','Jacksonville State':'Jax State','Jacksonville':'JU',
  'Youngstown State':'YSU','SIU Edwardsville':'SIUE','St. Bonaventure':'St. Bona',
  'Presbyterian':'PC','Misericordia':'MU'
};
function cardTeamName(name){return CARD_SHORT_NAMES[String(name||'').trim()]||name}
function cardHTML(m,opts){
  opts=opts||{};
  const pending=awaitingResult(m);
  const L=liveScore(m);
  const displayStatus=L?(L.final?'FINAL':'IN PLAY'):pending?'AWAITING RESULT':m.status;
  const statusClass=L?(L.final?'FINISHED':'LIVE'):pending?'RESULT_PENDING':m.status;
  const x=(m.markets&&m.markets['1x2'])||{};const hfl=teamFlagHTML(m.home),afl=teamFlagHTML(m.away,true);
  const probTop=!pending&&x.home_pct!=null&&x.away_pct!=null?`<div class="prob"><div class="problbl"><span>${esc(m.home.code||m.home.name)}</span><span>Market read</span><span>${esc(m.away.code||m.away.name)}</span></div>${bar1x2(x.home_pct,_isTwoWay(m)?null:x.draw_pct,x.away_pct)}</div>`:'';
  // One pick per card, and it is the model's. The card used to stack two rows
  // from two different prediction systems: the engine's model out of
  // engine_picks.json, and `m.prediction` out of the data payload. They are
  // not the same model and they disagree -- Florida State v SMU read "Florida
  // State 60.4%" above "SMU 53%" on the same card -- so a reader had no way to
  // know which one the site actually stands behind. `m.prediction` is no longer
  // rendered anywhere: the card, the rail and the expanded view all read the
  // engine, and a fixture it has not modeled says so instead.
  const livePick=opts.hidePick||pending?'':matchdayLivePickHTML(m);
  const pick=livePick;
  const probChanged=!!probabilityMovement(m);
  const timing=L?esc(L.label):pending?'score after final':m.status==='FINISHED'?'postgame':kickIn(m.kickoff);
  const timingWatch=!pending&&m.status!=='FINISHED'?esc(watchTag(m)):'';
  // An upcoming game is laid out like a finished one in Results: the visitor
  // over the home team, a thin line in each team's colour, with the time up
  // top (owner's pick, 2026-12-26). Each team's record sits where the score goes.
  const split=statusClass==='UPCOMING';
  const cardName=t=>esc(cardTeamName(t.name));
  const row=(t,where)=>`<div class="gameRow" style="--line-c:${teamLineColour(t.name)}" title="${esc(t.name)}"><span>${where?`<em>${where}</em> `:''}${esc(t.name)}</span><b>${esc(upcomingTeamRecord(t,m._comp))}</b></div>`;
  const rows=split?`<div class="gameRows">${row(m.away,'')}${row(m.home,m.neutral===true?'vs':'at')}</div>`:'';
  // Open-Meteo's licence asks for its credit in words beside the data.
  const wxCredit=Number.isFinite(m.weather?.temp_c)?`<a class="wxCredit" href="${safeHref(m.weather.source_url,'https://open-meteo.com/')}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">Weather data by Open-Meteo.com</a>`:'';
  return `<article class="card${split?' gameSplit':''}${SETTINGS.showDetails?'':' compactCard'}${probChanged?' probChanged':''}${isFavoriteMatch(m)?' favCard':''}" data-id="${esc(m.id)}"><div class="head" onclick="openMatchModal(this.closest('article').dataset.id)"><div class="metarow"><span class="stage">${esc(m.stage||'Fixture')}${timingWatch}</span>${m._comp&&!DATA_FILE?`<span class="compTag">${esc(m._comp)}</span>`:''}<button type="button" class="wstar${isFavoriteMatch(m)?' on':''}" onclick="event.stopPropagation();gameStarMenu(this,this.closest('article').dataset.id)" aria-label="Follow a team in this game" title="Follow a team">&#9733;</button>${Number.isFinite(m.weather?.temp_c)?`<span class="wxchip"><b>${Math.round(m.weather.temp_c*9/5+32)}&deg;F</b>${m.weather.wind_kph>=20?` ${Math.round(m.weather.wind_kph*0.621371)} mph`:''}${m.weather.rain_pct>=40?` &#9730;${m.weather.rain_pct}%`:''}</span>`:''}<span class="spacer"></span>${split?`<span class="gameTime">${scoreText(m)}</span>`:`<span class="pill ${esc(statusClass)}">${esc(displayStatus)}</span>`}</div>${wxCredit}${split?rows:`<div class="fixture"><div class="side"><div class="tname">${teamMarkHTML(m.home)}<span class="teamNameText" title="${esc(m.home.name)}">${hfl}${cardName(m.home)}</span></div><div class="tsub"><span>${esc(m.home.code)}</span>${teamStandingsMeta(m.home,m._comp).map(p=>`<span>${esc(p)}</span>`).join('')}</div></div><div class="center"><div class="score">${scoreText(m)}</div><div class="kick">${timing}</div></div><div class="side away"><div class="tname"><span class="teamNameText" title="${esc(m.away.name)}">${cardName(m.away)}${afl}</span>${teamMarkHTML(m.away,'away')}</div><div class="tsub"><span>${esc(m.away.code)}</span>${teamStandingsMeta(m.away,m._comp).map(p=>`<span>${esc(p)}</span>`).join('')}</div></div></div>`}${probTop}${pick}</div></article>`;
}
// The panel details() falls back to if it throws. It carried its own copy of the
// prediction-driven "Model read" card; it now shows the same engine read the
// real expanded view does, so a render error cannot resurrect the other model.
function simpleMatchFallbackPanel(m){
  const bb=typeof engineReadFor==='function'?engineReadFor(m):null;
  const played=(typeof howItPlayedPanel==='function'?howItPlayedPanel(m):'')||(typeof finalSummaryPanel==='function'?finalSummaryPanel(m):'');
  const read=bb?engineModelRead(m,bb):(played||engineNoReadPanel());
  return `<div class="detailGrid v8Fallback"><div class="readCard modelReadCard">${read}</div><div class="readCard">${marketPanel(m)}</div>${rosterPanel(m)}</div>`;
}


/* ===== BRACKET V11 — render readable round-by-round board ===== */
function _v11RoundLabel(name){
  const x=String(name||'');
  return {'Quarter-finals':'Quarterfinals','Semi-finals':'Semifinals','Third-place playoff':'Third place'}[x]||x;
}
function _v11TeamName(v){
  if(v&&typeof v==='object')return v.name||v.team||v.code||'TBD';
  return v||'TBD';
}
function _v11TeamCode(m,side){
  const obj=side==='h'?m?.home:m?.away;
  const direct=side==='h'?(m?.home_code||m?.homeCode):(m?.away_code||m?.awayCode);
  if(direct)return direct;
  if(obj&&typeof obj==='object'&&obj.code)return obj.code;
  const nm=_v11TeamName(obj);
  if(/^Winner\b|^Loser\b|^Seed\b|^TBD$/i.test(String(nm)))return '';
  try{return codeForTeam(nm,'')||''}catch(e){return ''}
}
function _v11TeamSlot(m,side){
  const obj=side==='h'?m?.home:m?.away;
  const direct=side==='h'?(m?.home_slot||m?.homeSlot):(m?.away_slot||m?.awaySlot);
  if(direct)return direct;
  if(obj&&typeof obj==='object')return obj.slot||obj.group||'';
  return '';
}
function _v11Score(m,side){
  if(String(m?.status||'').toUpperCase()!=='FINISHED')return null;
  const sc=m?.score||{};
  return side==='h'?sc.home:sc.away;
}
function _v11IsWin(m,side){
  const st=String(m?.status||'').toUpperCase();
  const hs=Number(_v11Score(m,'h')),as=Number(_v11Score(m,'a'));
  if(st!=='FINISHED'||!Number.isFinite(hs)||!Number.isFinite(as)||hs===as)return false;
  return side==='h'?hs>as:as>hs;
}
function _v11TeamRow(m,side){
  const nm=_v11TeamName(side==='h'?m?.home:m?.away);
  const code=_v11TeamCode(m,side);
  const slot=_v11TeamSlot(m,side);
  const score=_v11Score(m,side);
  const win=_v11IsWin(m,side);
  const isPath=/^(Winner|Loser|Seed)\b|^TBD$/i.test(String(nm));
  let fl='';
  try{fl=code?uiFlag(code):''}catch(e){fl=''}
  return `<div class="brWideTeam ${win?'win':''} ${isPath?'path':''}"><div class="brWideName">${slot?`<span class="brWideSlot">${esc(slot)}</span>`:''}${fl?`<span class="flag">${fl}</span>`:''}${code?`<span class="brWideCode">${esc(code)}</span>`:''}<span class="brWideText">${esc(nm)}</span></div><div class="brWideScore">${score!=null&&score!==''?esc(score):''}</div></div>`;
}
function _v11StatusText(m){
  const st=String(m?.status||'').toUpperCase();
  if(st==='LIVE')return 'AWAITING FINAL';
  if(st==='FINISHED')return 'FT';
  if(m?.kickoff){try{return dt(m.kickoff)}catch(e){return 'Scheduled'}}
  return st&&st!=='PROJECTED'?'TBD':'Path';
}
function _v11MatchCard(m,roundName){
  if(!m)return `<div class="brWideEmpty">Waiting for matchup</div>`;
  const st=String(m.status||'').toUpperCase();
  const cls=`brWideMatch ${st==='FINISHED'?'done':''} ${/Final/i.test(roundName)?'final':''} ${/Third/i.test(roundName)?'third':''}`;
  const label=m.stage||m.round||roundName||'Match';
  return `<article class="${cls}"><div class="brWideMeta"><span>${esc(label)}</span><span class="brWideStatus">${esc(_v11StatusText(m))}</span></div>${_v11TeamRow(m,'h')}${_v11TeamRow(m,'a')}</article>`;
}
function _v11RoundCol(rounds,name){
  const matches=roundMatches(rounds,name)||[];
  const safe=matches.length?matches:[null];
  return `<section class="brWideRound"><div class="brWideTitle"><b>${esc(_v11RoundLabel(name))}</b><span>${matches.length||0}</span></div><div class="brWideStack">${safe.map(m=>_v11MatchCard(m,name)).join('')}</div></section>`;
}
function _v14BubbleRows(rows){
  return (rows||[]).length?(rows||[]).map(t=>`<div class="bubbleTeam"><div><b>${esc(t.name||'')}</b><span>${esc(t.conference||'')} · ${esc(t.record||'')}</span></div><strong>${esc(t.model_score??'—')}</strong></div>`).join(''):'<div class="bracketologyEmpty">Not enough current-season data yet.</div>';
}
function _v14RenderBracketology(host,b){
  const firstFour=(b.first_four||[]).map(g=>`<article class="firstFourGame"><div class="firstFourMeta"><span>${esc(g.kind||'First Four')}</span><b>${esc(g.region||'')} · ${g.seed?`Seed ${esc(g.seed)}`:'seed pending'}</b></div>${(g.teams||[]).map(t=>`<div class="firstFourTeam"><div><strong>${esc(t.name||'')}</strong><span>${esc(t.conference||'')} · ${esc(t.record||'')}</span></div><b>${esc(t.model_score??'—')}</b></div>`).join('')}</article>`).join('');
  const regions=Object.entries(b.regions||{}).map(([name,teams])=>`<section class="regionCard"><div class="regionHead"><h3>${esc(name)}</h3><span>projected region</span></div><div class="regionSeeds">${(teams||[]).map(t=>`<div class="regionSeed ${t.bid==='First Four'?'playin':''}"><b>${esc(t.seed||'—')}</b><div><strong>${esc(t.name||'')}</strong><span>${esc(t.record||'')} · ${esc(t.bid||'At-large')}</span></div><em>${esc(t.model_score??'—')}</em></div>`).join('')}</div></section>`).join('');
  host.innerHTML=`<div class="bracketologyShell"><header class="bracketologyHero"><div><span class="bracketologyEyebrow">Matchday model · ${esc(b.version||'beta')}</span><h2>Bracketology</h2><p>${esc(b.source_note||'Independent field projection from raw team results.')}</p></div><div class="bracketologyKpis"><div><span>Projected field</span><b>${esc(b.field_size||'—')}</b></div><div><span>Automatic bids</span><b>${(b.first_four||[]).filter(g=>g.kind==='Automatic bids').length? 'conference leaders':'—'}</b></div></div></header><div class="methodStrip"><b>Current beta formula</b><span>${esc(b.methodology||'')}</span><em>Not yet historically calibrated</em></div><section class="firstFourSection"><div class="bracketologySectionHead"><h3>First Four</h3><span>lowest automatic and at-large lines</span></div><div class="firstFourGrid">${firstFour||'<div class="bracketologyEmpty">First Four projection unavailable.</div>'}</div></section><div class="bubbleGrid"><section><div class="bracketologySectionHead"><h3>Last Four Byes</h3><span>inside the field</span></div>${_v14BubbleRows(b.last_four_byes)}</section><section><div class="bracketologySectionHead"><h3>First Four Out</h3><span>first teams outside</span></div>${_v14BubbleRows(b.first_four_out)}</section><section><div class="bracketologySectionHead"><h3>Next Four Out</h3><span>bubble watch</span></div>${_v14BubbleRows(b.next_four_out)}</section></div><div class="regionGrid">${regions}</div><p class="bracketologyFoot">This is a Matchday projection, not the NCAA selection committee's bracket. Data providers supply raw records and scores; the selection and seeding shown here are calculated locally.</p></div>`;
}
function scrollBracket(direction){
  const shell=$('#view-bracket .bracketWideShell');
  if(!shell)return;
  const reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  shell.classList.remove('isGliding');void shell.offsetWidth;shell.classList.add('isGliding');
  clearTimeout(window.__bracketMotionTimer);window.__bracketMotionTimer=setTimeout(()=>shell.classList.remove('isGliding'),420);
  shell.scrollBy({left:direction*Math.max(300,shell.clientWidth*.72),behavior:reduceMotion?'auto':'smooth'});
}
function _bracketScrollControls(){
  return `<div class="bracketScrollTools"><span>Browse rounds</span><button type="button" class="bracketScrollBtn" onclick="scrollBracket(-1)" aria-label="Scroll bracket left">&larr;</button><button type="button" class="bracketScrollBtn" onclick="scrollBracket(1)" aria-label="Scroll bracket right">&rarr;</button></div>`;
}
// The CFP is a 12-team single-elimination bracket (4 first-round games,
// seeds 5-12; the top 4 seeds get byes straight to the quarterfinals) --
// nothing like a 32-team World Cup knockout stage. The generic bracket
// renderer below hardcodes exactly that WC shape (Round of 32 down to a
// third-place playoff) and silently drops any round whose name doesn't
// canonicalize to one of those soccer labels, which is every CFP round
// name the backend actually sends ("CFP First Round (model projection)"
// etc.) -- so NCAAF always fell back to a fake 32-team bracket built from
// group standings that don't apply to college football at all.
function _cfpRoundKey(name){
  const x=String(name||'').toLowerCase();
  if(/first round/.test(x))return'first';
  if(/quarter/.test(x))return'quarter';
  if(/semi/.test(x))return'semi';
  if(/national championship|championship|^final$/.test(x))return'final';
  return'';
}
// The tree follows fixed CFP seed paths, not the provider's array order.
// Left: 1 / (8,9) and 4 / (5,12). Right: 2 / (7,10) and 3 / (6,11).
function _cfpTeam(m,side){
  const obj=m?.[side],name=String(_v11TeamName(obj));
  const prefix=name.match(/^\((\d+)\)\s*/);
  const slot=m?.[side+'_slot']??m?.[side+'Slot']??m?.[side+'_seed']??obj?.seed;
  const seed=/^\d+$/.test(String(slot))?Number(slot):prefix?Number(prefix[1]):null;
  return {name:name.replace(/^\(\d+\)\s*/,''),seed};
}
function _cfpWinner(m,label){
  const h=m?.score?.home,a=m?.score?.away;
  if(String(m?.status||'').toUpperCase()==='FINISHED'&&h!=null&&a!=null&&h!==''&&a!==''&&Number.isFinite(Number(h))&&Number.isFinite(Number(a))&&Number(h)!==Number(a))return _cfpTeam(m,Number(h)>Number(a)?'home':'away');
  return {name:'Winner '+label,seed:null};
}
function _cfpPlaceholder(team){return /winner|^TBD$|^Seed\b/i.test(team.name)}
function _cfpBracketTree(){
  const rounds={first:[],quarter:[],semi:[],final:[]};
  // The committed official field outranks the feed's projection.
  const source=(typeof cfpxFieldRounds==='function'&&cfpxFieldRounds())||(Array.isArray(DATA.bracket)?DATA.bracket:[]);
  source.forEach(r=>{
    const key=_cfpRoundKey(r.round||r.stage||r.name);
    if(key)rounds[key].push(...(r.matches||[]));
  });
  if(!Object.values(rounds).some(r=>r.length))return [];
  const seeds=new Map();
  Object.values(rounds).flat().forEach(m=>['home','away'].forEach(side=>{const t=_cfpTeam(m,side);if(t.seed)seeds.set(t.name,t.seed)}));
  const hasSeed=(m,n)=>['home','away'].some(side=>{const t=_cfpTeam(m,side);return (t.seed||seeds.get(t.name))===n});
  const nodes=[];
  const make=(id,label,m,x,y,fallback)=>{
    const teams=['home','away'].map((side,i)=>{
      const t=_cfpTeam(m,side);
      // Replace only unknown slots; never overwrite a provider's named team.
      const selected=(!m||_cfpPlaceholder(t))&&fallback?.[i]?fallback[i]:t;
      return {...selected,seed:selected.seed||seeds.get(selected.name)||null};
    });
    const node={id,label,m,x,y,teams};nodes.push(node);return node;
  };
  const branches=[{seed:1,pair:[8,9],x:18,qx:222,y:128},{seed:4,pair:[5,12],x:18,qx:222,y:392},{seed:2,pair:[7,10],x:1242,qx:1038,y:128},{seed:3,pair:[6,11],x:1242,qx:1038,y:392}];
  const usedFirst=new Set(),usedQuarter=new Set();
  branches.forEach((b,i)=>{
    const first=rounds.first.find(m=>b.pair.some(n=>hasSeed(m,n))&&!usedFirst.has(m));
    if(first)usedFirst.add(first);
    const fr=make('fr'+b.seed,b.pair.join(' / '),first,b.x,b.y,b.pair.map(n=>({name:'Seed '+n,seed:n})));
    const quarter=rounds.quarter.find(m=>hasSeed(m,b.seed)&&!usedQuarter.has(m));
    if(quarter)usedQuarter.add(quarter);
    const incoming=_cfpWinner(first,b.pair.join(' / '));
    const away=_cfpTeam(quarter,'away'),byeAway=(away.seed||seeds.get(away.name))===b.seed;
    const bye={name:'Seed '+b.seed,seed:b.seed};
    make('qf'+b.seed,'QF '+(i+1),quarter,b.qx,b.y,byeAway?[incoming,bye]:[bye,incoming]);
    // Both endpoints belong to this branch; the line terminates at its winner slot.
    fr.next='qf'+b.seed;
    fr.nextRow=byeAway?0:1;
  });
  // Without seed identity an official game's position is unknown; never hide
  // a supplied game or invent its path from its array index.
  if(usedFirst.size!==rounds.first.length||usedQuarter.size!==rounds.quarter.length)return [];
  const usedSemi=new Set();
  [[1,4,5,8,9,12],[2,3,6,7,10,11]].forEach((side,i)=>{
    const semi=rounds.semi.find(m=>side.some(n=>hasSeed(m,n))&&!usedSemi.has(m))||rounds.semi.find(m=>!usedSemi.has(m)&&!Array.from({length:12},(_,j)=>j+1).some(seed=>hasSeed(m,seed)));
    if(semi)usedSemi.add(semi);
    const qfs=nodes.filter(n=>n.id.startsWith('qf')).slice(i*2,i*2+2);
    const n=make('sf'+(i+1),'Semifinal '+(i+1),semi,i?834:426,260,qfs.map(q=>_cfpWinner(q.m,q.label)));
    qfs.forEach((q,j)=>{q.next=n.id;const winner=_cfpWinner(q.m,q.label);const actual=n.teams.findIndex(t=>t.name===winner.name);q.nextRow=actual<0?j:actual});
    n.next='final';n.nextRow=i;
  });
  if(usedSemi.size!==rounds.semi.length||rounds.final.length>1)return [];
  const semis=nodes.filter(n=>n.id.startsWith('sf'));
  const title=make('final','National championship',rounds.final[0],630,260,semis.map(n=>_cfpWinner(n.m,n.label)));
  semis.forEach(n=>{const actual=title.teams.findIndex(t=>t.name===_cfpWinner(n.m,n.label).name);if(actual>=0)n.nextRow=actual});
  return nodes;
}
function _cfpSvgCard(n){
  const final=n.id==='final',status=String(n.m?.status||'').toUpperCase();
  const score=side=>status==='FINISHED'?n.m?.score?.[side]:null;
  const h=score('home'),a=score('away');
  const settled=h!=null&&a!=null&&h!==''&&a!==''&&Number.isFinite(Number(h))&&Number.isFinite(Number(a));
  const rows=n.teams.map((t,i)=>{
    const path=_cfpPlaceholder(t),y=28+i*44,sc=score(i?'away':'home');
    const won=settled&&(i?Number(a)>Number(h):Number(h)>Number(a));
    // The same coloured disc and letters as every other tab.
    const tc=teamColors(t.name),letters=teamLetters(t.name),short=path?t.name:homeShort(t.name);
    const mark=path?`<text x="42" y="${y+27}" class="cfpSvgSlot">—</text>`:`<circle cx="44" cy="${y+22}" r="15" class="cfpDisc"${tc?` style="fill:${tc.bg};stroke:${tc.ring}"`:''}/><text x="44" y="${y+22}" text-anchor="middle" dominant-baseline="central" class="cfpMonogram${letters.length>3?' l4':''}"${tc?` style="fill:${tc.fg}"`:''}>${esc(letters)}</text>`;
    const limit=sc!=null?11:14,width=sc!=null?74:88;
    const words=short.split(/\s+/),lines=[''];
    words.forEach(w=>{const last=lines.length-1;if((lines[last]+' '+w).trim().length>limit&&lines[last])lines.push(w);else lines[last]+=(lines[last]?' ':'')+w});
    const label=lines.length<=2?lines:[lines[0],lines.slice(1).join(' ')];
    return `<g class="cfpSvgTeam ${path?'cfpSvgPath':''} ${won?'cfpSvgWinner':''}"><title>${esc((t.seed?'Seed '+t.seed+': ':'')+t.name+(sc!=null?', score '+sc:'')+(won?', winner':''))}</title>${won?`<rect x="1" y="${y}" width="178" height="44" class="cfpWinFill"/>`:''}<text x="15" y="${y+27}" text-anchor="middle" class="cfpSvgSeed">${t.seed||'–'}</text>${mark}<text x="66" y="${y+(label.length>1?19:27)}" class="cfpSvgName">${label.map((line,j)=>`<tspan x="66" dy="${j?15:0}" ${line.length>limit?`textLength="${width}" lengthAdjust="spacingAndGlyphs"`:''}>${esc(line)}</tspan>`).join('')}</text>${sc!=null?`<text x="168" y="${y+27}" text-anchor="end" class="cfpSvgScore">${esc(sc)}</text>`:''}</g>`;
  }).join('');
  const description=n.teams.map(t=>(t.seed?'Seed '+t.seed+' ':'')+t.name).join(' versus ');
  const meta=final?'TITLE GAME':status==='FINISHED'?'FINAL':n.id.startsWith('fr')?'FIRST ROUND':n.label.toUpperCase();
  return `<g class="cfpSvgCard ${final?'cfpSvgFinal':''}" data-node="${n.id}" transform="translate(${n.x} ${n.y})"><title>${esc(n.label+': '+description)}</title><rect width="180" height="116" rx="7" class="cfpCardSurface"/><path d="M 0 28 H 180 M 0 72 H 180" class="cfpCardDivider"/><text x="12" y="18" class="cfpSvgMeta">${esc(meta)}</text>${n.id.startsWith('qf')?'<text x="168" y="18" text-anchor="end" class="cfpSvgBye">BYE 1–4</text>':''}${rows}</g>`;
}
function _cfpSvgConnector(n,nodes){
  const to=nodes.find(t=>t.id===n.next);if(!to)return '';
  const right=n.x>to.x;
  const x1=n.x+(right?0:180),x2=to.x+(right?180:0),y1=n.y+72;
  const row=n.nextRow??1,y2=to.y+50+row*44,mid=(x1+x2)/2;
  return `<path class="cfpConnector" data-from="${n.id}" data-to="${to.id}" d="M ${x1} ${y1} H ${mid} V ${y2} H ${x2}"/>`;
}
function _cfpFirstFourOut(nodes){
  const poll=(typeof MATCHDAY_CFB_CFP_POLL!=='undefined'&&MATCHDAY_CFB_CFP_POLL.rankings?.length===25)?MATCHDAY_CFB_CFP_POLL.rankings:(typeof MATCHDAY_CFB_AP_POLL!=='undefined'?MATCHDAY_CFB_AP_POLL.rankings:[]);
  if(!Array.isArray(poll))return [];
  const key=name=>typeof primaryTeamLogo==='function'?primaryTeamLogo(name):String(name).toLowerCase().trim();
  const field=new Map();
  nodes.flatMap(n=>n.teams).forEach(t=>{if(t.seed>=1&&t.seed<=12&&!_cfpPlaceholder(t))field.set(t.seed,key(t.name))});
  // An incomplete field cannot establish which teams missed it.
  if(field.size!==12)return [];
  const included=new Set(field.values()),seen=new Set();
  return poll.filter(t=>t.name&&Number.isInteger(Number(t.rank))&&Number(t.rank)>0)
    .slice().sort((a,b)=>Number(a.rank)-Number(b.rank)).filter(t=>{
      const identity=key(t.name);if(included.has(identity)||seen.has(identity))return false;
      seen.add(identity);return true;
    }).slice(0,4);
}
function _cfpOutRow(nodes,official){
  if(official)return '';
  const teams=_cfpFirstFourOut(nodes);if(!teams.length)return '';
  return `<section class="cfpOut" aria-labelledby="cfp-out-title"><h3 id="cfp-out-title">First four out</h3><div class="cfpOutGrid">${teams.map(t=>`<article class="cfpOutTeam">${teamMark(t.name)}<div><b>${esc(t.name)}</b><span>${typeof MATCHDAY_CFB_BRACKET_SOURCE!=='undefined'&&/CFP/.test(MATCHDAY_CFB_BRACKET_SOURCE)?'CFP':'AP'} #${esc(t.rank)}${t.record?' · '+esc(t.record):''}</span></div></article>`).join('')}</div></section>`;
}
// One game between two rated teams, by the engine's own rule for each
// published power rating. Shared by the CFP title odds and the Matchup tool.
// Football: the published rating is the engine's stored margin rating. Its
// fitted calibration (as of 2026-11-30) turns a rating gap into a projected
// margin at 0.85 points per rating point, and real margins scatter about 17
// points around that (the out-of-sample sigma; hoops/cli NCAAF_MARGIN_SIGMA).
// Home field is the fitted 1.22 rating points plus the 1.93-point intercept,
// about 3.0 points of margin. Basketball: the same rating Bracketology uses,
// with its matchup rule (hoops/resume.py): one point per point, 11 points of
// spread, 3.2 points of home court.
const MATCHUP_RULES={ncaaf:{slope:0.85,home:2.97,sigma:17},ncaam:{slope:1,home:3.2,sigma:11}};
// site: 1 = the first team is at home, 0 = neutral, -1 = the second team is.
function matchupMargin(sport,ra,rb,site){const r=MATCHUP_RULES[sport];return r.slope*(ra-rb)+(site||0)*r.home}
function matchupWinProb(sport,ra,rb,site){return _cfpNormCdf(matchupMargin(sport,ra,rb,site)/MATCHUP_RULES[sport].sigma)}
// Title odds. Every team's chance to reach each round of the 12-team field,
// worked out exactly over every path (not sampled) from the Matchday power
// rating, one game at a time by MATCHUP_RULES.ncaaf. The higher seed hosts
// the first round; quarterfinals onward are neutral. A finished game is settled.
function _cfpNormCdf(z){
  // erf by Abramowitz & Stegun 7.1.26 (error under 2e-7).
  const x=Math.abs(z)/Math.SQRT2,t=1/(1+0.3275911*x);
  const y=1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);
  return z<0?(1-y)/2:(1+y)/2;
}
function _cfpRatingOf(name){
  const rows=typeof MATCHDAY_CFB_RANKINGS!=='undefined'&&Array.isArray(MATCHDAY_CFB_RANKINGS?.rankings)?MATCHDAY_CFB_RANKINGS.rankings:[];
  const key=n=>{try{return typeof primaryTeamLogo==='function'?primaryTeamLogo(n)||'':''}catch(e){return ''}};
  let row=rows.find(r=>r.name===name);
  if(!row){const k=key(name);if(k)row=rows.find(r=>key(r.name)===k)}
  const v=Number(row?.rating);
  return row&&row.rating!=null&&Number.isFinite(v)?v:null;
}
// Returns {teams:[{name,seed,rating,qf,sf,final,title}]} or null when the
// field is incomplete or any team lacks a rating.
function _cfpOdds(nodes){
  if(!Array.isArray(nodes)||nodes.length!==11)return null;
  const seedOf=new Map();
  nodes.forEach(n=>n.teams.forEach(t=>{if(!_cfpPlaceholder(t)&&t.seed>=1&&t.seed<=12)seedOf.set(t.name,t.seed)}));
  if(seedOf.size!==12||new Set(seedOf.values()).size!==12)return null;
  const rating=new Map();
  for(const name of seedOf.keys()){const r=_cfpRatingOf(name);if(r==null)return null;rating.set(name,r)}
  const memo=new Map();
  const solve=n=>{
    if(memo.has(n.id))return memo.get(n.id);
    const kids=nodes.filter(k=>k.next===n.id).map(solve);
    if(kids.some(k=>!k))return null;
    const fed=new Set(kids.flatMap(k=>[...k.win.keys()]));
    const fixed=n.teams.filter(t=>!_cfpPlaceholder(t)).map(t=>t.name).filter(name=>!fed.has(name)&&rating.has(name));
    const slots=[...kids.map(k=>k.win),...fixed.map(name=>new Map([[name,1]]))];
    if(slots.length!==2)return null;
    const win=new Map();
    const done=_cfpWinner(n.m,n.label),settled=!_cfpPlaceholder(done)&&slots.some(s=>s.has(done.name));
    if(settled)win.set(done.name,1);
    else for(const [a,pa] of slots[0])for(const [b,pb] of slots[1]){
      const site=n.id.startsWith('fr')?(seedOf.get(a)<seedOf.get(b)?1:-1):0;
      const p=matchupWinProb('ncaaf',rating.get(a),rating.get(b),site);
      win.set(a,(win.get(a)||0)+pa*pb*p);win.set(b,(win.get(b)||0)+pa*pb*(1-p));
    }
    const out={slots,win};memo.set(n.id,out);return out;
  };
  const final=nodes.find(n=>n.id==='final');
  if(!final||!solve(final))return null;
  const reach=prefix=>{const m=new Map();nodes.filter(n=>n.id.startsWith(prefix)).forEach(n=>memo.get(n.id).slots.forEach(s=>s.forEach((p,name)=>m.set(name,(m.get(name)||0)+p))));return m};
  const qf=reach('qf'),sf=reach('sf'),fin=reach('final'),title=memo.get('final').win;
  const teams=[...seedOf].map(([name,seed])=>({name,seed,rating:rating.get(name),qf:qf.get(name)||0,sf:sf.get(name)||0,final:fin.get(name)||0,title:title.get(name)||0}));
  teams.sort((a,b)=>b.title-a.title||b.final-a.final||a.seed-b.seed);
  return {teams};
}
function _cfpPct(p){
  if(p>=1)return '100';if(p<=0)return '0';
  if(p>=.995)return '>99';if(p<.005)return '<1';
  return String(Math.round(p*100));
}
function _cfpOddsBlock(nodes,official){
  const odds=_cfpOdds(nodes);if(!odds)return '';
  const asOf=typeof MATCHDAY_CFB_RANKINGS!=='undefined'&&MATCHDAY_CFB_RANKINGS?.published_on?MATCHDAY_CFB_RANKINGS.published_on:'';
  const rounds=t=>[['QF',t.qf],['Semi',t.sf],['Final',t.final]].map(([k,p])=>`<div><dt>${k}</dt><dd>${_cfpPct(p)}</dd></div>`).join('');
  const cards=odds.teams.map(t=>{
    return `<article class="cfpOddsTeam">${teamMark(t.name)}<div class="cfpOddsName"><b>${esc(t.name)}</b><span>Seed ${t.seed} · Rating ${t.rating.toFixed(1)}</span></div><strong class="cfpOddsTitle" aria-label="${esc(_cfpPct(t.title))} percent to win the title">${esc(_cfpPct(t.title))}<small>%</small></strong><dl class="cfpOddsRounds" aria-label="Chance to reach each round, percent">${rounds(t)}</dl></article>`;
  }).join('');
  return `<section class="cfpOdds" data-official="${official?1:0}" aria-labelledby="cfp-odds-title"><div class="cfpOddsHead"><h3 id="cfp-odds-title">Title odds</h3></div><div class="cfpOddsGrid">${cards}</div><details class="scMethod cfpOddsMethod"><summary>Methodology <span aria-hidden="true">ⓘ</span></summary><div><p>Each game is decided by the gap between the two teams' Matchday power ratings${asOf?' (as of '+esc(asOf)+')':''}. It is the same rule as the model's game forecasts: a rating gap becomes a projected margin, and real margins land about 17 points either side of it, so a team rated 7 points better wins about 64% of the time on a neutral field.</p><p>First-round games are on the higher seed's campus, worth about 3 points to the host. Quarterfinals, semifinals and the title game are at neutral sites.</p><p>The odds are worked out exactly over every path through the bracket above, not sampled, so they only move when the ratings or the field do. A finished game counts as settled. Big percentage is the title; QF, Semi and Final are the chance to reach that round.</p>${official?'':'<p>Until the committee announces the field, it is a projection, and conference championship games can still change it.</p>'}</div></details></section>`;
}
// Matchup: any two rated teams, at either's home or on a neutral field, by
// MATCHUP_RULES. The first card of Compare in Research (app-compare.js adds
// the rest); it sat on Rankings until 1227E. Reads only the
// published power rating, so it can never disagree with the table below it.
const _matchupState={};
function _matchupTable(){
  const key=String(DATA.comp_key||'').toLowerCase();
  const t=key==='ncaam'?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null)
    :key==='ncaaf'?(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null):null;
  const num=v=>v!=null&&v!==''&&Number.isFinite(Number(v));
  const rows=(t?.rankings||[]).filter(r=>r.name&&num(r.rating)&&num(r.rank));
  return MATCHUP_RULES[key]&&rows.length>=2?{key,rows}:null;
}
function matchupBlockHTML(){
  const t=_matchupTable();if(!t)return '';
  const byName=new Map(t.rows.map(r=>[r.name,r]));
  const ranked=t.rows.slice().sort((a,b)=>a.rank-b.rank);
  const st=_matchupState[t.key]||{};
  const a=byName.get(st.a)||ranked[0],b=byName.get(st.b)&&st.b!==a.name?byName.get(st.b):ranked.find(r=>r.name!==a.name);
  const site=[1,0,-1].includes(st.site)?st.site:0;
  _matchupState[t.key]={a:a.name,b:b.name,site};
  const short=n=>typeof homeShort==='function'?homeShort(n):n;
  const pa=matchupWinProb(t.key,Number(a.rating),Number(b.rating),site),margin=matchupMargin(t.key,Number(a.rating),Number(b.rating),site);
  const pct=p=>p>=.995?'>99':p<.005?'<1':String(Math.round(p*100));
  const alpha=t.rows.slice().sort((x,y)=>short(x.name).localeCompare(short(y.name)));
  const select=(which,sel)=>`<select data-mu="${which}" aria-label="${which==='a'?'First':'Second'} team" onchange="_matchupChange(this)">${alpha.map(r=>`<option value="${esc(r.name)}"${r.name===sel.name?' selected':''}>${esc(short(r.name))} (#${r.rank})</option>`).join('')}</select>`;
  const letters=n=>typeof teamLetters==='function'?teamLetters(n):n;
  const side=(r,cls)=>`<div class="cmpSide ${cls}" style="--c:${teamRowColour(r.name)}"><strong aria-hidden="true">${esc(letters(r.name))}</strong>${select(cls==='isA'?'a':'b',r)}</div>`;
  const siteBtn=(v,label)=>`<button type="button" data-mu-site="${v}" aria-pressed="${site===v}" onclick="_matchupSite(${v})">${label}</button>`;
  // Phones show the school's letters: "At Florida International" has no room.
  const at=n=>`At <span class="cmpLong">${esc(short(n))}</span><span class="cmpAbbr" aria-hidden="true">${esc(letters(n))}</span>`,bar=n=>typeof compareBarColour==='function'?compareBarColour(n):teamRowColour(n);
  const fav=Math.abs(margin)<0.05?'Even':`${esc(short(margin>0?a.name:b.name))} by ${Math.abs(margin).toFixed(1)}`,first=pa>=.5;
  const more=(part)=>typeof compareMoreHTML==='function'?compareMoreHTML(part,t,a,b):'';
  return `<section class="matchup" aria-labelledby="matchup-title"><div class="matchupHead"><div class="seclbl" id="matchup-title">Compare two teams</div>${typeof rsShareBtn==='function'?rsShareBtn('matchup'):''}</div>`
    +`<div class="cmpCard"><div class="cmpTop">${side(a,'isA')}<div class="cmpMid"><span>${esc(short(first?a.name:b.name))} to win</span><strong>${esc(pct(first?pa:1-pa))}<small>%</small></strong><b>${fav}</b></div>${side(b,'isB')}</div>`
    +`<div class="cmpSplit" aria-hidden="true"><i style="--c:${bar(a.name)};width:${(pa*100).toFixed(1)}%"></i><i style="--c:${bar(b.name)}"></i></div>`
    +`<div class="cmpSite" role="group" aria-label="Where the game is played">${siteBtn(1,at(a.name))}${siteBtn(0,'Neutral')}${siteBtn(-1,at(b.name))}</div>${more('table')}</div>${more('rest')}`
    +`</section>`;
}
// The rating rows of a two-team share image, from the published rankings:
// [label, first, second, which is better]. Empty unless both teams are rated.
function shareStatRows(aName,bName){
  const t=_matchupTable(),find=n=>t?.rows.find(r=>r.name===n)||t?.rows.find(r=>rsShortName(r.name)===rsShortName(n)),a=find(aName),b=find(bName);if(!a||!b||typeof comparePlace!=='function')return [];
  return [['Rating','rating',1],['Points scored','adj_o',1],['Points allowed','adj_d',0],['Schedule','sos',1]].flatMap(([label,key,high])=>{
    const x=comparePlace(t.rows,key,high,a),y=comparePlace(t.rows,key,high,b);
    return x&&y?[[label,x.value.toFixed(1),y.value.toFixed(1),x.rank===y.rank?-1:x.rank<y.rank?0:1]]:[];
  });
}
// Share card (research-share.js 'matchup'): the pairing on screen, drawn by
// the game-forecast painter.
function matchupShareSpec(){
  const t=_matchupTable();if(!t)return null;
  const st=_matchupState[t.key]||{},byName=new Map(t.rows.map(r=>[r.name,r])),a=byName.get(st.a),b=byName.get(st.b);if(!a||!b)return null;
  const site=[1,0,-1].includes(st.site)?st.site:0,short=n=>typeof homeShort==='function'?homeShort(n):n;
  const pa=matchupWinProb(t.key,Number(a.rating),Number(b.rating),site),margin=matchupMargin(t.key,Number(a.rating),Number(b.rating),site);
  const by=Math.abs(margin).toFixed(1),won=margin>0?a:b,lost=margin>0?b:a,home=site===1?a:site===-1?b:null;
  const title=by==='0.0'?`${short(a.name)} and ${short(b.name)} are even`:`${short(won.name)} by ${by} ${home===won?'at home against':home?'at':'over'} ${short(lost.name)}`;
  const meta=r=>`#${r.rank}${r.record?' · '+r.record:''}`;
  return {title,name:`${short(a.name)} vs ${short(b.name)}`,rows:shareStatRows(a.name,b.name),sub:(site===1?`At ${short(a.name)}`:site===-1?`At ${short(b.name)}`:'Neutral site'),
    home:{name:a.name,meta:meta(a),pct:100*pa},away:{name:b.name,meta:meta(b),pct:100*(1-pa)}};
}
function _matchupRender(focus){
  homeRepaint('jtCompare',homeCompareTile());
  if(VIEW==='home'&&focus)document.querySelector('#view-home '+focus)?.focus({preventScroll:true});
  const old=document.querySelector('#view-news .matchup');if(!old)return;
  const open=old.querySelector('details')?.open;
  old.outerHTML=matchupBlockHTML();
  const now=document.querySelector('#view-news .matchup');
  if(now&&open)now.querySelector('details').open=true;
  if(now&&focus&&VIEW!=='home')now.querySelector(focus)?.focus();
}
function _matchupChange(sel){
  const t=_matchupTable();if(!t)return;
  const st=_matchupState[t.key]||{};const which=sel.getAttribute('data-mu');
  const other=which==='a'?st.b:st.a;
  // Picking the team already on the other side swaps the two.
  if(sel.value===other){_matchupState[t.key]={...st,a:st.b,b:st.a,site:-(st.site||0)}}
  else _matchupState[t.key]={...st,[which]:sel.value};
  _matchupRender(`[data-mu="${which}"]`);
}
function _matchupSite(v){
  const t=_matchupTable();if(!t)return;
  _matchupState[t.key]={...(_matchupState[t.key]||{}),site:v};
  _matchupRender(`[data-mu-site="${v}"]`);
}
function _cfpResponsiveBracket(nodes,trophy){
  const order=[1,4,2,3];
  const compact=nodes.map(n=>{
    const i=order.indexOf(Number(n.id.slice(2)));
    if(n.id.startsWith('fr'))return {...n,x:10,y:80+i*180};
    if(n.id.startsWith('qf'))return {...n,x:230,y:80+i*180};
    if(n.id.startsWith('sf'))return {...n,x:450,y:n.id==='sf1'?170:530};
    return {...n,x:670,y:350};
  });
  return `<div class="cfpCompact" role="region" tabindex="0" aria-label="Playoff bracket. Scroll horizontally to follow the rounds."><svg viewBox="0 60 860 700" role="img" aria-label="Playoff bracket advancing from left to right">${trophy.replace('translate(720 151)','translate(760 238)')}<text x="760" y="319" text-anchor="middle" class="cfpChampLabel">NATIONAL<tspan x="760" dy="14">CHAMPIONSHIP</tspan></text>${compact.map(n=>_cfpSvgConnector(n,compact)).join('')}${compact.map(_cfpSvgCard).join('')}</svg></div>`;
}
function _cfpOfficial(){
  if(typeof CFPX_FIELD!=='undefined'&&CFPX_FIELD)return true;
  return Array.isArray(DATA.bracket)&&DATA.bracket.some(r=>
    !/project(?:ed|ion)/i.test(String(r.round||r.stage||r.name||''))
    &&(r.matches||[]).some(m=>!['PROJECTED','TBD'].includes(String(m.status||'').toUpperCase())));
}
/* Share card (research-share.js draws it): the field by seed, each team's
   chance to win the title from Matchday's power rating, as on this tab. Seeds
   are public (the poll the projection follows); the chances are Matchday's own. */
function cfpShareSpec(){
  const base=_cfpOdds(_cfpBracketTree());if(!base)return null;
  const official=_cfpOfficial();
  const field=base.teams.slice().sort((a,b)=>a.seed-b.seed),top=Math.max(...field.map(t=>t.title))||1;
  const row=t=>({name:t.name,frac:t.title/top,value:_cfpPct(t.title)+'%'}),best=field.find(t=>t.title===top)||field[0];
  return {title:`${rsShortName(best.name)} is the title favorite`,lead:best.name,
    cap:official?'Title chance':'Title chance, projected field',lists:[{rows:field.sort((a,b)=>b.title-a.title||a.seed-b.seed).slice(0,8).map(row)}]};
}
function _renderCFPBracket(host){
  cfpxLoad();
  if(CFPX_FIELD&&CFPX_STATE&&CFPX_MODE==='pick'){
    host.innerHTML=`<section class="cfpShell"><header class="cfpHero"><div class="vhead">Bracket Challenge</div><span class="cfpHeroSide">${cfpxSwitchHTML()}</span></header>${cfpxHTML()}</section>`;
    requestAnimationFrame(cfpxLines);cfpxSync();_bowlSlateMount(host);return;
  }
  const official=_cfpOfficial();
  const nodes=_cfpBracketTree();
  if(!nodes.length){host.innerHTML='<div class="vhead">CFP Playoff</div><div class="empty">The playoff bracket is waiting for complete seed information.</div>';return}
  const trophy=`<g class="cfpTrophy" transform="translate(720 151)" aria-hidden="true"><path d="M 0 -39 C -34 -13 -26 12 0 28 C 26 12 34 -13 0 -39 Z M 0 -29 V 17 M -8 -12 H 8 M -8 -3 H 8 M -8 6 H 8 M -13 23 L -9 47 H 9 L 13 23 M -20 49 H 20"/><path d="M -26 56 H 26"/></g>`;
  host.innerHTML=`<section class="cfpShell"><header class="cfpHero"><div class="vhead">CFP Playoff</div><span class="cfpHeroSide">${CFPX_FIELD?cfpxSwitchHTML():`<span class="cfpBadge">${official?'Playoff bracket':'Projected field'}</span>`}${typeof rsShareBtn==='function'&&_cfpOdds(nodes,null)?rsShareBtn('cfp'):''}</span></header>${official?'':`<p class="hint">Projected from ${typeof MATCHDAY_CFB_BRACKET_SOURCE!=='undefined'?esc(MATCHDAY_CFB_BRACKET_SOURCE):'the AP Poll'}. Conference champions remain projected; this is not the official CFP bracket.</p>`}${_cfpResponsiveBracket(nodes,trophy)}<div class="cfpCanvas"><svg class="cfpDiagram" viewBox="17 96 1406 432" role="img" aria-labelledby="cfp-title cfp-description"><title id="cfp-title">Connected College Football Playoff bracket</title><desc id="cfp-description">${official?'Official matchups and unresolved paths.':`Projected from ${typeof MATCHDAY_CFB_BRACKET_SOURCE!=='undefined'?esc(MATCHDAY_CFB_BRACKET_SOURCE):'the current AP Poll'}. Not the official CFP bracket.`} Seeds 1–4 enter in the quarterfinals. First-round games on the outside feed quarterfinals, then semifinals, and the championship in the center. ${esc(nodes.map(n=>n.label+': '+n.teams.map(t=>(t.seed?'seed '+t.seed+' ':'')+t.name).join(' versus ')).join('. '))}</desc>${trophy}<text x="720" y="238" text-anchor="middle" class="cfpChampLabel">NATIONAL CHAMPIONSHIP</text>${nodes.map(n=>_cfpSvgConnector(n,nodes)).join('')}${nodes.map(_cfpSvgCard).join('')}<text x="720" y="418" text-anchor="middle" class="cfpCenterNote">TWO SIDES. ONE CHAMPION.</text><text x="720" y="440" text-anchor="middle" class="cfpCenterSub">Follow the lines to the title.</text></svg></div><footer class="cfpFoot"><span><i aria-hidden="true"></i> Winner advances along the connected path</span><span>12 teams · 4 rounds · No reseeding</span></footer>${_cfpOddsBlock(nodes,official)}${_cfpOutRow(nodes,official)}</section>`;
  _bowlSlateMount(host);

}

/* Bowl season. Every FBS bowl from LegacyBoard's postseason board
   (bowl_slate.py writes /bowls_ncaaf.json at deploy, no provider quota).
   Playoff games are left to the bracket above. Each game shows the model's
   own forecast when the engine has published one, otherwise the rating rule
   the Matchup tool uses on a neutral field, labelled as such. Before the
   pairings exist the file is empty and nothing is drawn. */
let BOWL_SLATE=null,BOWL_SLATE_ALL=false,_bowlLoading=false;
function _bowlSlateMount(host){
  if(BOWL_SLATE){_bowlSlateRender(host);return}
  if(BOWL_SLATE===false||_bowlLoading)return;
  _bowlLoading=true;
  fetch('/bowls_ncaaf.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{
    _bowlLoading=false;BOWL_SLATE=d&&Array.isArray(d.games)?d:false;
    if(BOWL_SLATE&&DATA.comp_key==='NCAAF'&&VIEW==='bracket')renderBracket();
  });
}
function _bowlForecast(g){
  const picks=typeof MATCHDAY_ENGINE_PICKS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_PICKS)?MATCHDAY_ENGINE_PICKS:[];
  const at=Date.parse(g.kickoff||'');
  const pick=picks.find(p=>p.sport==='ncaaf'&&new Set([p.home,p.away]).has(g.home)&&new Set([p.home,p.away]).has(g.away)
    &&(!Number.isFinite(at)||Math.abs(Date.parse(p.kickoff||'')-at)<36*3600000));
  if(pick){const side=n=>(pick.sides||[]).find(x=>x.selection===n)?.model_pct;const h=side(g.home),a=side(g.away);
    if(h!=null&&a!=null)return {home:h/100,away:a/100,kind:'model'}}
  const rows=typeof _matchupTable==='function'?(_matchupTable()?.rows||[]):[];
  const ra=rows.find(r=>r.name===g.home),rb=rows.find(r=>r.name===g.away);
  if(!ra||!rb||typeof matchupWinProb!=='function')return null;
  const p=matchupWinProb('ncaaf',Number(ra.rating),Number(rb.rating),0);
  return {home:p,away:1-p,kind:'rating',margin:matchupMargin('ncaaf',Number(ra.rating),Number(rb.rating),0)};
}
function _bowlLocked(g){
  const card=typeof MATCHDAY_ENGINE_SCORECARD!=='undefined'?MATCHDAY_ENGINE_SCORECARD?.sports?.ncaaf?.recent||[]:[];
  const at=Date.parse(g.kickoff||'');
  return card.find(r=>(r.event_name===`${g.away} at ${g.home}`||r.event_name===`${g.home} at ${g.away}`)
    &&r.probability_pct!=null&&(!Number.isFinite(at)||Math.abs(Date.parse(r.starts_at||'')-at)<36*3600000))||null;
}
function _bowlCard(g){
  const f=_bowlForecast(g),scored=g.state!=='pre'&&g.home_score!=null&&g.away_score!=null,done=scored&&g.state==='final';
  const hs=Number(g.home_score),as=Number(g.away_score);
  const when=Date.parse(g.kickoff||'');
  const day=Number.isFinite(when)?new Date(when).toLocaleDateString(uiLocale(),{weekday:'short',month:'short',day:'numeric',timeZone:'America/New_York'}):'Date to be set';
  const pct=p=>p>=.995?'>99':p<.005?'<1':String(Math.round(p*100));
  const row=(name,p,score,won)=>`<div class="bowlTeam${won?' isWin':''}">${teamMark(name)}<span class="bowlName">${esc(homeShort(name))}</span>`
    +(scored?`<b class="bowlScore">${esc(score)}</b>`:p!=null?`<b class="bowlPct">${pct(p)}<small>%</small></b>`:'<b class="bowlPct isNone">—</b>')+`</div>`;
  // A finished game shows only the pick locked before kickoff. Today's ratings
  // already contain the result, so a rating estimate after the fact is hindsight.
  const locked=done?_bowlLocked(g):null;
  const tag=done?(locked?`Locked ${esc(homeShort(locked.selection))} ${pct(Number(locked.probability_pct)/100)}%`:'Final')
    :g.state==='live'?'In progress':f?(f.kind==='model'?'Model forecast':'Rating estimate'):'Not rated';
  const tagHtml=`<span class="bowlTag${f?.kind==='model'&&!done?' isModel':''}">${tag}</span>`;
  const top=g.bowl?`<div class="bowlTitle"><b title="${esc([g.stadium,g.city].filter(Boolean).join(', '))}">${esc(g.bowl)}</b></div><div class="bowlTop"><span>${esc([day,g.city].filter(Boolean).join(' · '))}</span>${tagHtml}</div>`
    :`<div class="bowlTop"><span>${esc(day)}</span>${tagHtml}</div>`;
  return `<article class="bowlCard${done?' isDone':''}">${top}`
    +row(g.away,f?.away,g.away_score,done&&as>hs)+row(g.home,f?.home,g.home_score,done&&hs>as)+`</article>`;
}
function _bowlSlateRender(host){
  if(!host||!BOWL_SLATE)return;
  const games=BOWL_SLATE.games.filter(g=>!g.playoff_round);
  host.querySelector('.bowlSlate')?.remove();
  if(!games.length)return;
  // Unplayed games first, soonest first; finals after, latest first.
  const open=games.filter(g=>g.state!=='final'),done=games.filter(g=>g.state==='final').reverse();
  const ordered=[...open,...done],shown=BOWL_SLATE_ALL?ordered:ordered.slice(0,12);
  const rated=games.filter(g=>_bowlForecast(g)).length;
  let won=0,lost=0;
  for(const g of done){const pick=_bowlLocked(g),hs=Number(g.home_score),as=Number(g.away_score);
    if(!pick||hs===as)continue;const winner=hs>as?g.home:g.away;(pick.selection===winner?won++:lost++)}
  const html=`<section class="bowlSlate" aria-labelledby="bowl-title"><div class="bowlHead"><h3 id="bowl-title">Bowl season</h3><span>${games.length} bowls${done.length?` · ${done.length} played`:''}${won+lost?` · Model <b class="bowlRecord">${won}–${lost}</b>`:''}</span></div>`
    +`<div class="bowlGrid">${shown.map(_bowlCard).join('')}</div>`
    +(ordered.length>shown.length||BOWL_SLATE_ALL&&ordered.length>12?`<button type="button" class="bowlMore" onclick="BOWL_SLATE_ALL=!BOWL_SLATE_ALL;_bowlSlateRender(document.getElementById('view-bracket'))">${BOWL_SLATE_ALL?'Show fewer':`View all ${ordered.length} bowls`}</button>`:'')
    +`<details class="scMethod bowlMethod"><summary>Methodology <span aria-hidden="true">ⓘ</span></summary><div><p><b>Model forecast</b> is the model's own read of the game, the same number as on the Games tab. Bowls further out show a <b>Rating estimate</b> until the model publishes one: the gap between the two Matchday power ratings on a neutral field, the rule the Matchup tool and the playoff odds use.</p><p>Neither knows which players sit out a bowl for the draft or the transfer portal, so bowl games are harder to call than the regular season. The playoff games are in the bracket above.</p><p>Once a bowl is played, its card shows the pick that was locked an hour before kickoff, never a number worked out after the result.</p><p>Matchups, scores, bowl names and stadiums come from CollegeFootballData. The model's bowl record counts only picks locked before kickoff.${rated<games.length?` ${games.length-rated} game${games.length-rated===1?' has':'s have'} a team without a Matchday rating, so no chance is shown.`:''}</p></div></details></section>`;
  (host.querySelector('.cfpShell')||host).insertAdjacentHTML('beforeend',html);
}
function renderBracket(){
  const host=$('#view-bracket');
  if(!host)return;
  if(DATA.comp_key==='NCAAM'){MatchdayBracketology.render(host);return}
  if(DATA.comp_key==='NCAAF'){_renderCFPBracket(host);return}
  // Everything else fell through to a generic 32-team group-into-knockout
  // renderer -- a World Cup shape. Drawn over college conference standings it
  // produced a "Round of 32" seeded by conference, which no college postseason
  // has, and on the merged board it was reachable with no sport selected at
  // all. There is no bracket to show here, and saying so beats inventing one.
  host.innerHTML=`<div class="vhead">Bracket</div><div class="empty">Choose College Football or Men's College Basketball to see its bracket projection.</div>`;
}
function _v12Round(v){return Math.max(0,Math.min(100,Math.round(Number(v)||0)))}
function _v12ProbTile(label,pct,side,active){
  const cls=side==='h'?'home':side==='d'?'draw':'away';
  return `<div class="probTile ${cls} ${active?'pickSide':''}"><span class="probSide">${esc(label)}</span><b class="probPct">${_v12Round(pct)}%</b><span class="probMiniTrack"><i style="width:${Math.max(3,_v12Round(pct))}%"></i></span>${active?'<em class="probTag">pick</em>':''}</div>`;
}
function _v15Num(v){
  if(v===null||v===undefined||v==='')return null;
  const n=Number(v);return Number.isFinite(n)?n:null;
}
function _v15Record(team,m){
  if(_v15CompetitionKey(m)==='NCAAF'&&team?.season_stale)return null;
  const p=_v15Num(team?.pld),w=_v15Num(team?.w),d=_v15Num(team?.d),l=_v15Num(team?.l);
  if(!p||w==null||l==null)return null;
  const twoWay=TWO_WAY_COMPETITIONS.has(String(m?._comp||DATA.comp_key||'').toLowerCase());
  return (d==null||twoWay)?`${w}-${l}`:`${w}-${d}-${l}`;
}
function _v15Rate(team,key){
  const p=_v15Num(team?.pld),v=_v15Num(team?.[key]);
  return p&&v!=null&&v>0?Number(v/p).toFixed(1):null;
}
function _v15Form(team){
  const vals=String(team?.form||'').trim().split(/[\s,]+/).filter(v=>/^[WDL]$/i.test(v)).slice(-5);
  return vals.length?vals.map(v=>`<i class="profileFormDot ${v.toUpperCase()}">${v.toUpperCase()}</i>`).join(''):null;
}
function _v15CompareRow(label,home,away,html){
  if(home==null&&away==null)return '';
  const val=v=>v==null?'—':html?v:esc(v);
  return `<div class="profileCompareRow"><b>${val(home)}</b><span>${esc(label)}</span><b>${val(away)}</b></div>`;
}
function _v15CompetitionKey(m){
  return String(m?._comp||DATA.comp_key||'').toUpperCase();
}
function _v15PlacementLabel(m){
  const comp=_v15CompetitionKey(m);
  if(['NCAAF','NCAAM'].includes(comp))return 'Conference position';
  return 'Standings position';
}
function _v15Ordinal(value){
  const n=_v15Num(value);if(n==null)return null;
  const whole=Math.trunc(n),mod100=whole%100;
  const suffix=mod100>=11&&mod100<=13?'th':({1:'st',2:'nd',3:'rd'}[whole%10]||'th');
  return `${whole}${suffix}`;
}
function _v15Placement(team){
  const position=_v15Ordinal(team?.pos);if(!position)return null;
  const context=team?.group?` · ${team.group}`:'';
  const stale=team?.season_stale?' · prior season':'';
  return `${position}${context}${stale}`;
}
function _v15RankLabel(m){
  const sources=[m?.home?.rank_source,m?.away?.rank_source].filter(Boolean);
  if(sources.includes('model_projection'))return 'Model projection rank';
  if(sources.includes('poll'))return 'Poll rank';
  return ['NCAAF','NCAAM'].includes(_v15CompetitionKey(m))?'Poll / model rank':'Model rank';
}
/* The team comparison from the expanded view, restored without the model.

   This card used to sit inside modelBlock(), so deleting that panel took it out
   too -- and most of it had nothing to do with the forecast. Its four KPIs did:
   model separation, probability adjustment, the modelled expected total, and the
   sample the model had to work from. Those are gone with the model that
   produced them.

   Everything below them is the two teams' own record: results, placement,
   opponent-adjusted rating, scoring for and against, form, and who is listed
   out. That is worth reading whoever is forecasting the game, so it comes back
   on its own. */
function matchProfilePanel(m){
  const unit=_totalsUnit(m);
  const homeOut=Array.isArray(m?.injuries?.home)?m.injuries.home.length:0;
  const awayOut=Array.isArray(m?.injuries?.away)?m.injuries.away.length:0;
  const rows=[
    _v15CompareRow('Record',_v15Record(m?.home,m),_v15Record(m?.away,m)),
    _v15CompareRow(_v15PlacementLabel(m),_v15Placement(m?.home),_v15Placement(m?.away)),
    _v15CompareRow(_v15RankLabel(m),_v15Num(m?.home?.model_rank)!=null?`#${m.home.model_rank}`:null,_v15Num(m?.away?.model_rank)!=null?`#${m.away.model_rank}`:null),
    _v15CompareRow('Opponent-adjusted rating',_v15Num(m?.home?.srs)!=null?Number(m.home.srs).toFixed(1):null,_v15Num(m?.away?.srs)!=null?Number(m.away.srs).toFixed(1):null),
    _v15CompareRow(`Avg ${unit} scored`,_v15Rate(m?.home,'gf'),_v15Rate(m?.away,'gf')),
    _v15CompareRow(`Avg ${unit} allowed`,_v15Rate(m?.home,'ga'),_v15Rate(m?.away,'ga')),
    _v15CompareRow('Recent form',_v15Form(m?.home),_v15Form(m?.away),true),
    _v15CompareRow('Listed absences',String(homeOut),String(awayOut))
  ].filter(Boolean).join('');
  // Every row can be absent -- a team with no games played has no record, no
  // form and no rates -- and an empty card is worse than no card.
  if(!rows)return '';
  return `<div class="readCard matchProfileCard"><div class="readHead"><span>Profile</span><b>Team comparison</b></div><div class="profileCompareHead"><b>${esc(m?.home?.code||m?.home?.name||'Home')}</b><span>this season</span><b>${esc(m?.away?.code||m?.away?.name||'Away')}</b></div><div class="profileCompareRows">${rows}</div></div>`;
}
const startupParams=pageParams();
const requestedView=startupParams.get('view');
// A Watch Party's game says its own sport, whatever else the address says.
if(startupParams.get('view')==='watch')setWatchGame(startupParams.get('game'));
const requestedSport=watchSport(WATCH_GAME)||String(startupParams.get('sport')||'').toLowerCase();
const requestedMatch=startupParams.get('match');
if(startupParams.get('team')&&typeof setTeamSlug==='function')setTeamSlug(startupParams.get('team'));
if(startupParams.get('p')&&typeof setProfileId==='function')setProfileId(startupParams.get('p'));
if(Object.prototype.hasOwnProperty.call(SPORT_LABELS,requestedSport)){
  DATA_FILE=`data_${requestedSport}.json`;
  try{localStorage.setItem('matchday.sport',DATA_FILE)}catch(e){}
}
// Insights left the sidebar (it duplicates the Content hub); it stays reachable
// by ?view=insights, but a stale saved default should no longer land there.
const savedView=safeView(SETTINGS.defaultView||'matches');
const requestedSafeView=requestedView?safeView(requestedView):'';
const initialView=requestedSafeView&&document.getElementById('view-'+requestedSafeView)?requestedSafeView:savedView;
// The CSV download page is its own text; every other address opens its real page.
applyLinkState(initialView,startupParams);
applySettings();applySportNav();setView(initialView,{history:false,keep:initialView==='page'});
bootAccount(); // resolves a returning sign-in redirect, or restores an existing session
load().then(()=>{
  // A conference is only known once the games are in.
  if(startupParams.get('conf')&&VIEW===requestedSafeView)applyLinkState(VIEW,startupParams);
  if(requestedSafeView&&document.getElementById('view-'+requestedSafeView))setView(requestedSafeView,{history:false});
  if(requestedMatch&&gameById(requestedMatch))openMatchModal(requestedMatch);
  // A game's own address names its teams and start, not an id.
  const named=!requestedMatch&&startupParams.get('home')&&gameByTeams(startupParams.get('home'),startupParams.get('away'),startupParams.get('on'));
  if(named)openMatchModal(named.id);
  // A Talk topic's own page (/talk/...) links here with ?topic=<id> (1218E).
  const requestedTopic=String(startupParams.get('topic')||'');
  if(requestedSafeView==='talk'&&/^[a-z0-9]{4,32}$/.test(requestedTopic)&&typeof talkOpen==='function')talkOpen(requestedTopic);
});
window.addEventListener('popstate',()=>{
  if(window.matchWindowOnPop?.())return;
  const params=pageParams(),target=safeView(params.get('view')||'matches');
  if(target==='watch')setWatchGame(params.get('game'));
  const sport=(target==='watch'&&watchSport(WATCH_GAME))||String(params.get('sport')||'').toLowerCase();
  if(Object.prototype.hasOwnProperty.call(SPORT_LABELS,sport)&&currentSportKey()!==sport){
    DATA_FILE=`data_${sport}.json`;MATCH_VISIBLE=FIXTURE_PAGE_SIZE;RESULT_VISIBLE=FIXTURE_PAGE_SIZE;
    try{localStorage.setItem('matchday.sport',DATA_FILE)}catch(e){}
    applySportNav();showMatchLoading();clearCompetitionViewsForLoad();
    if(target==='teams'&&typeof setTeamSlug==='function')setTeamSlug(params.get('team')||'');
    load(true).then(()=>{applyLinkState(target,params);setView(target,{history:false});window.restoreViewScroll?.()});
  }else{
    if(target==='teams'&&typeof setTeamSlug==='function')setTeamSlug(params.get('team')||'');
    if(target==='profile'&&typeof setProfileId==='function')setProfileId(params.get('p')||'');
    applyLinkState(target,params);
    setView(target,{history:false});window.restoreViewScroll?.();
  }
});

// Previous / next game in the expanded view. Steps through the same games in
// the same order as the board (live, then upcoming, then finished; by kickoff),
// staying within finished or not-finished so a final never follows a preview.
// Left/right arrow keys do the same while the sheet is open.
(function(){
  const open=window.openMatchModal;
  const siblings=m=>{
    if(isCompleteOrPast(m))return gameFinals();
    return (DATA.matches||[]).filter(x=>!isCompleteOrPast(x))
      .slice().sort(typeof fixtureSort==='function'?fixtureSort:(a,b)=>kickMs(a)-kickMs(b));};
  window.stepMatchModal=function(delta){
    const modal=document.getElementById('matchModal'),key=modal?.dataset.matchId;
    const m=key&&gameById(key);if(!m)return;
    const list=siblings(m),i=list.findIndex(x=>String(x.id)===String(m.id)),next=list[i+delta];
    if(next)window.openMatchModal(next.id);
  };
  // The window takes the keyboard with it: focus moves to its close button, Tab
  // stays inside, and closing goes back to whatever opened it.
  let opener=null;
  const close=window.closeMatchModal;
  const shut=()=>{
    const was=document.querySelector('#matchModal.show');
    close();
    if(was&&opener?.isConnected)opener.focus({preventScroll:true});
    if(was)opener=null;
    return !!was;
  };
  // An open game has an address (?match=), so it can be linked, and the phone's
  // Back button closes it. Back used to change the page underneath and leave
  // the window up (2026-12-23). `ours` is true while the top history entry is
  // the one the window added; `leaving` marks the Back that closing it sends.
  let ours=false,leaving=false;
  const gameUrl=key=>{const url=new URL(location.href);if(key)url.searchParams.set('match',key);else url.searchParams.delete('match');return url};
  const setAddress=key=>{
    if(!window.history?.pushState)return;
    const url=gameUrl(key),state=history.state||{};
    if(url.href===location.href)return;
    if(ours||new URLSearchParams(location.search).has('match')){history.replaceState(state,'',url);return}
    history.pushState({...state,i:(state.i||0)+1},'',url);ours=true;
  };
  window.closeMatchModal=function(){
    if(!shut())return;
    // A window closed on the way to another page leaves that page's address be.
    if(!new URLSearchParams(location.search).has('match')){ours=false;return}
    if(!ours){history.replaceState(history.state,'',gameUrl(''));return}
    ours=false;
    // A link in the window closes it and then opens another page. Only a plain
    // close steps back; otherwise Back from that page returns to the game.
    const page=()=>[VIEW,window.TEAM_SLUG||''].join('|'),from=page();
    setTimeout(()=>{
      if(page()!==from||document.querySelector('#matchModal.show')||!new URLSearchParams(location.search).has('match'))return;
      leaving=true;history.back();
    },0);
  };
  window.matchWindowOnPop=()=>{
    if(leaving){leaving=false;return true}
    const mine=ours,was=shut(),key=new URLSearchParams(location.search).get('match');
    ours=false;
    if(!key)return was&&mine;
    if(!gameById(key))return false;
    // Forward again: put the page back first, then the game over it.
    setTimeout(()=>window.openMatchModal(key),0);
    return false;
  };
  document.addEventListener('keydown',e=>{
    const modal=e.key==='Tab'&&!dialogOverMatch()&&document.querySelector('#matchModal.show');if(!modal)return;
    const stops=[...modal.querySelectorAll('button:not([disabled]),a[href],input,select,textarea,summary,[tabindex="0"]')].filter(x=>x.offsetParent);
    if(!stops.length)return;
    const first=stops[0],last=stops[stops.length-1],on=document.activeElement;
    if(!modal.contains(on)||(e.shiftKey?on===first:on===last)){e.preventDefault();(e.shiftKey?last:first).focus()}
  });
  window.openMatchModal=function(id){
    if(!document.querySelector('#matchModal.show'))opener=document.activeElement;
    open(id);
    const shown=document.querySelector('#matchModal.show');
    if(shown)setAddress(shown.dataset.matchId);
    document.querySelector('#matchModal.show .modalClose')?.focus({preventScroll:true});
    const modal=document.getElementById('matchModal'),hero=modal?.querySelector('.modalHero'),key=modal?.dataset.matchId;
    const m=key&&gameById(key);
    if(!hero||!m||hero.querySelector('.modalNav'))return;
    const list=siblings(m),i=list.findIndex(x=>String(x.id)===String(m.id));
    // Desktop: large arrows outside the sheet, left and right, like a gallery.
    // Phone: a Previous / Next row at the foot of the header, clear of the close.
    const side=(d,label,cls,glyph)=>`<button type="button" class="modalSideStep ${cls}" aria-label="${label}" ${list[i+d]?'':'disabled'} onclick="stepMatchModal(${d})">${glyph}</button>`;
    modal.querySelectorAll('.modalSideStep').forEach(b=>b.remove());
    modal.insertAdjacentHTML('beforeend',side(-1,'Previous game','prev','‹')+side(1,'Next game','next','›'));
    const row=(d,label,text)=>`<button type="button" class="modalRowStep" aria-label="${label}" ${list[i+d]?'':'disabled'} onclick="stepMatchModal(${d})">${text}</button>`;
    hero.insertAdjacentHTML('beforeend',`<div class="modalNav">${row(-1,'Previous game','‹ Previous')}${row(1,'Next game','Next ›')}</div>`);
  };
  document.addEventListener('keydown',e=>{
    if(!document.querySelector('#matchModal.show')||dialogOverMatch())return;
    if(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
    if(e.key==='ArrowLeft'){e.preventDefault();window.stepMatchModal(-1)}
    else if(e.key==='ArrowRight'){e.preventDefault();window.stepMatchModal(1)}
  });
})();

/* ---- CFP bracket challenge ----------------------------------------------
   Fill the 12-team tree, save it before the first kickoff, then follow your
   score against everyone's and against the model's own bracket, frozen
   before the field played. The field (seeds, lock time, model bracket) is the
   committed cfp_field_ncaaf.json; results come from the bowl board the CFP
   tab already reads. Slot order and points match api/_cfp_bracket.js
   (tests/test_cfp_challenge.py keeps them identical):
     0-3 first round 8/9, 5/12, 7/10, 6/11 · 4-7 quarterfinals for 1, 4, 2, 3
     8-9 semifinals · 10 national championship. */
const CFPX_FIRST_ROUND=[[8,9],[5,12],[7,10],[6,11]];
const CFPX_BYES=[1,4,2,3];
const CFPX_POINTS=[1,1,1,1,2,2,2,2,4,4,8];
const CFPX_ROUND=['First round','First round','First round','First round','Quarterfinal','Quarterfinal','Quarterfinal','Quarterfinal','Semifinal','Semifinal','Championship'];
// Grid areas of the mirrored tree: left half feeds semifinal 1, right half semifinal 2.
const CFPX_AREA=['fa','fb','fc','fd','qa','qb','qc','qd','sa','sb','fin'];
// One-sided layout (mid widths) lists the branches 1, 4, 2, 3 top to bottom, which is slot order already.
let CFPX_FIELD=null,CFPX_LOADING=false,CFPX_STATE=null,CFPX_BOARD=null,CFPX_BOARD_AT=0,CFPX_MINE_AT=0,CFPX_MSG='',CFPX_BUSY=false;
let CFPX_MODE=(()=>{try{return localStorage.getItem('matchday.cfpMode')==='view'?'view':'pick'}catch(e){return 'pick'}})();
function cfpxEntrants(picks,slot){
  if(slot<4)return CFPX_FIRST_ROUND[slot];
  if(slot<8)return [CFPX_BYES[slot-4],picks[slot-4]||0];
  if(slot<10)return [picks[4+(slot-8)*2]||0,picks[5+(slot-8)*2]||0];
  return [picks[8]||0,picks[9]||0];
}
function cfpxPath(seed){
  const first=CFPX_FIRST_ROUND.findIndex(p=>p.includes(seed));
  const quarter=first>=0?4+first:4+CFPX_BYES.indexOf(seed);
  if(quarter<4)return [];
  return [...(first>=0?[first]:[]),quarter,quarter<=5?8:9,10];
}
function cfpxMeet(a,b){const pb=new Set(cfpxPath(b));const s=cfpxPath(a).find(x=>pb.has(x));return s==null?-1:s}
function cfpxLoad(){
  if(CFPX_FIELD!==null||CFPX_LOADING)return;
  CFPX_LOADING=true;
  const field=fetch('cfp_field_ncaaf.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // Results arrive with the bowl board, which the CFP tab already fetches.
  field.then(f=>{
    CFPX_LOADING=false;
    const seeds={};Object.entries(f?.seeds||{}).forEach(([k,v])=>{seeds[Number(k)]=String(v)});
    const lockAt=Date.parse(f?.lock_at||''),model=f?.model_bracket?.picks;
    CFPX_FIELD=Object.keys(seeds).length===12&&Number.isFinite(lockAt)?{season:Number(f.season),lockAt,seeds,
      seedOf:new Map(Object.entries(seeds).map(([k,v])=>[v,Number(k)])),model:Array.isArray(model)&&model.length===11?model.map(Number):null,
      modelOn:f?.model_bracket?.frozen_on||''}:false;
    if(CFPX_FIELD)cfpxRestore();
    if(DATA?.comp_key==='NCAAF'&&typeof VIEW!=='undefined'){if(VIEW==='bracket')renderBracket();else if(VIEW==='community'&&typeof renderCommunity==='function')renderCommunity()}
  });
}
// Finished and scheduled playoff games from the bowl board, placed by seed.
function cfpxResults(){
  const out={winners:Array(11).fill(0),losers:new Set(),games:[],title:null};
  const f=CFPX_FIELD;if(!f||!BOWL_SLATE||Number(BOWL_SLATE.season)!==f.season)return out;
  for(const g of BOWL_SLATE.games||[]){
    if(!g.playoff_round)continue;
    const h=f.seedOf.get(g.home),a=f.seedOf.get(g.away);if(!h||!a)continue;
    const slot=cfpxMeet(h,a);if(slot<0)continue;
    out.games[slot]=g;
    const hs=Number(g.home_score),as=Number(g.away_score);
    if(g.state!=='final'||g.home_score==null||g.away_score==null||!Number.isFinite(hs)||!Number.isFinite(as)||hs===as)continue;
    out.winners[slot]=hs>as?h:a;out.losers.add(hs>as?a:h);
    if(slot===10)out.title=hs+as;
  }
  return out;
}
function cfpxScore(picks,r){
  let points=0,possible=0,correct=0;
  picks.forEach((seed,slot)=>{
    if(!seed)return;
    if(r.winners[slot]){if(r.winners[slot]===seed){points+=CFPX_POINTS[slot];correct++}}
    else if(!r.losers.has(seed))possible+=CFPX_POINTS[slot];
  });
  return {points,max:points+possible,correct};
}
// The official field replaces the projected one on the CFP tab's own tree
// as soon as it is published, with results filled in from the bowl board.
function cfpxFieldRounds(){
  const f=CFPX_FIELD;if(!f)return null;
  const r=cfpxResults(),w=r.winners,team=s=>`(${s}) ${f.seeds[s]}`;
  const game=(slot,a,b)=>{
    const g=r.games[slot],m={home:a?team(a):'First-round winner',away:b?team(b):'First-round winner',score:{home:null,away:null},status:'UPCOMING',kickoff:g?.kickoff||null};
    if(g&&w[slot]&&a&&b){const hs=Number(g.home_score),as=Number(g.away_score),flip=f.seedOf.get(g.home)!==a;
      m.score=flip?{home:as,away:hs}:{home:hs,away:as};m.status='FINISHED'}
    return m;
  };
  const rounds=[{round:'CFP First Round',matches:CFPX_FIRST_ROUND.map((p,i)=>game(i,p[0],p[1]))},
    {round:'CFP Quarterfinals',matches:CFPX_BYES.map((s,i)=>game(4+i,s,w[i]))}];
  const semis=[0,1].map(i=>w[4+i*2]&&w[5+i*2]?game(8+i,w[4+i*2],w[5+i*2]):null).filter(Boolean);
  if(semis.length)rounds.push({round:'CFP Semifinals',matches:semis});
  if(w[8]&&w[9])rounds.push({round:'CFP National Championship',matches:[game(10,w[8],w[9])]});
  return rounds;
}
function cfpxKey(){return 'matchday.cfpBracket.'+(CFPX_FIELD?.season||'')}
function cfpxRestore(){
  let s=null;try{s=JSON.parse(localStorage.getItem(cfpxKey())||'null')}catch(e){}
  const ok=a=>Array.isArray(a)&&a.length===11;
  CFPX_STATE={picks:ok(s?.picks)?s.picks.map(Number):Array(11).fill(0),tiebreak:s?.tiebreak??'',
    saved:ok(s?.saved)?s.saved.map(Number):null,savedTiebreak:s?.savedTiebreak??null,savedAt:s?.savedAt||0};
}
function cfpxStore(){try{localStorage.setItem(cfpxKey(),JSON.stringify(CFPX_STATE))}catch(e){}}
function cfpxLocked(){return !!CFPX_FIELD&&Date.now()>=CFPX_FIELD.lockAt}
function cfpxDirty(){const s=CFPX_STATE;return !s.saved||s.saved.join()!==s.picks.join()||String(s.savedTiebreak)!==String(s.tiebreak)}
function cfpxFilled(){return CFPX_STATE.picks.filter(Boolean).length}
function cfpxName(seed){return CFPX_FIELD.seeds[seed]||''}
function cfpxShort(seed){const n=cfpxName(seed);return typeof homeShort==='function'?homeShort(n):n}
function cfpxChance(slot,a,b){
  const ra=_cfpRatingOf(cfpxName(a)),rb=_cfpRatingOf(cfpxName(b));
  if(ra==null||rb==null)return null;
  return matchupWinProb('ncaaf',ra,rb,slot<4?(a<b?1:-1):0);
}
function cfpxPick(slot,seed){
  if(!CFPX_STATE||cfpxLocked())return;
  const p=CFPX_STATE.picks.slice();p[slot]=seed;
  // A changed winner takes its later picks with it, in slot order.
  for(let s=4;s<11;s++)if(p[s]&&!cfpxEntrants(p,s).includes(p[s]))p[s]=0;
  CFPX_STATE.picks=p;CFPX_MSG='';cfpxStore();cfpxRerender(`[data-pick="${slot}-${seed}"]`);
}
function cfpxUseModel(){if(!CFPX_FIELD?.model||cfpxLocked())return;CFPX_STATE.picks=CFPX_FIELD.model.slice();CFPX_MSG='';cfpxStore();cfpxRerender('[data-cfpx="model"]')}
function cfpxClear(){if(cfpxLocked())return;CFPX_STATE.picks=Array(11).fill(0);CFPX_MSG='';cfpxStore();cfpxRerender('[data-cfpx="clear"]')}
function cfpxTiebreak(el){CFPX_STATE.tiebreak=String(el.value||'').replace(/\D/g,'').slice(0,3);CFPX_MSG='';cfpxStore();const st=document.querySelector('.cfpxStatus');if(st)st.innerHTML=cfpxStatusText()}
async function cfpxSave(){
  if(!CFPX_STATE||cfpxLocked()||CFPX_BUSY)return;
  const tb=Number(CFPX_STATE.tiebreak);
  if(cfpxFilled()<11){CFPX_MSG='Pick all 11 games first.';cfpxRerender('[data-cfpx="save"]');return}
  if(CFPX_STATE.tiebreak===''||!Number.isInteger(tb)||tb>200){CFPX_MSG='Add the title game’s total points (0–200).';cfpxRerender('#cfpxTb');return}
  if(typeof confirmAge13==='function'&&!await confirmAge13())return;
  CFPX_BUSY=true;CFPX_MSG='';cfpxRerender('[data-cfpx="save"]');
  const d=await lbPost('bracket',{deviceId:deviceId(),handle:typeof guestHandle==='function'?guestHandle():undefined,picks:CFPX_STATE.picks,tiebreak:tb});
  CFPX_BUSY=false;
  if(d&&d.ok){CFPX_STATE.saved=d.picks.map(Number);CFPX_STATE.savedTiebreak=String(d.tiebreak);CFPX_STATE.tiebreak=String(d.tiebreak);CFPX_STATE.savedAt=d.savedAt;CFPX_BOARD_AT=0;cfpxStore()}
  else CFPX_MSG=d?.error?d.error.charAt(0).toUpperCase()+d.error.slice(1)+'.':'Could not save. Check your connection and try again.';
  cfpxRerender('[data-cfpx="save"]');
}
function cfpxSync(){
  const now=Date.now();
  if(typeof LEADERBOARD_URL==='undefined'||!LEADERBOARD_URL)return;
  if(now-CFPX_BOARD_AT>60000){CFPX_BOARD_AT=now;
    fetch(LEADERBOARD_URL+'?action=bracket-board').then(r=>r.json()).then(d=>{if(d?.ok){CFPX_BOARD=d;cfpxRerender()}}).catch(()=>{})}
  // The saved copy on the server wins over an untouched local draft, so a
  // signed-in player sees their bracket on any device.
  if(!CFPX_MINE_AT){CFPX_MINE_AT=now;
    lbPost('bracket-mine',{deviceId:deviceId(),handle:typeof guestHandle==='function'?guestHandle():undefined}).then(d=>{
      const b=d?.bracket;if(!b||!CFPX_STATE)return;
      const untouched=!cfpxFilled()||!cfpxDirty();
      CFPX_STATE.saved=b.picks;CFPX_STATE.savedTiebreak=String(b.tiebreak);CFPX_STATE.savedAt=b.savedAt;
      if(untouched){CFPX_STATE.picks=b.picks.slice();CFPX_STATE.tiebreak=String(b.tiebreak)}
      cfpxStore();cfpxRerender();
    });
  }
}
function cfpxRerender(focus){
  const host=document.querySelector('#view-bracket .cfpx');if(!host||!CFPX_FIELD)return;
  host.outerHTML=cfpxHTML();
  requestAnimationFrame(cfpxLines);
  if(focus)document.querySelector('#view-bracket .cfpx '+focus)?.focus({preventScroll:true});
}
function cfpxWhen(ms){
  return new Date(ms).toLocaleString(uiLocale(),{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET';
}
function cfpxDay(iso){
  const ms=Date.parse(iso||'');if(!Number.isFinite(ms))return '';
  return new Date(ms).toLocaleDateString(uiLocale(),{month:'short',day:'numeric',timeZone:'America/New_York'});
}
function cfpxPct(p){return p>=.995?'>99':p<.005?'<1':String(Math.round(p*100))}
function cfpxStatusText(){
  const s=CFPX_STATE;
  if(CFPX_MSG)return `<span class="isWarn">${esc(CFPX_MSG)}</span>`;
  if(CFPX_BUSY)return 'Saving…';
  if(cfpxFilled()<11)return `${11-cfpxFilled()} game${11-cfpxFilled()===1?'':'s'} left to pick`;
  if(s.tiebreak==='')return 'Add the tiebreaker to save';
  if(cfpxDirty())return s.saved?'Changes not saved yet':'Ready to save';
  return `<span class="isOk">Saved</span> · editable until the lock`;
}
function cfpxTeamRow(slot,seed,i,r,picks,locked,pct){
  if(!seed){
    const from=slot<8?`${CFPX_FIRST_ROUND[slot-4].join('/')} winner`:slot<10?'Quarterfinal winner':'Semifinal winner';
    return `<div class="cfpxTeam isTbd"><span class="cfpxSeed"></span><span class="cfpxBlank" aria-hidden="true"></span><span class="cfpxName">${esc(from)}</span></div>`;
  }
  const picked=picks[slot]===seed,won=r.winners[slot]===seed,lost=!!r.winners[slot]&&!won,dead=!r.winners[slot]&&r.losers.has(seed);
  const cls=['cfpxTeam',picked?'isPick':'',won?'isWon':'',lost?'isLost':'',dead?'isDead':''].filter(Boolean).join(' ');
  const mark=picked&&r.winners[slot]?(won?'<span class="cfpxMark isRight" aria-label="Correct">✓</span>':'<span class="cfpxMark isWrong" aria-label="Missed">✕</span>')
    :won?'<span class="cfpxMark isWin" aria-label="Won">W</span>':'';
  const inner=`<span class="cfpxSeed">${seed}</span>${teamMark(cfpxName(seed),'cfpxLogo')}<span class="cfpxName">${esc(cfpxShort(seed))}</span>${pct!=null&&!r.winners[slot]?`<span class="cfpxPct">${cfpxPct(pct)}<small>%</small></span>`:''}${mark}`;
  const label=`${CFPX_ROUND[slot]}: ${seed} seed ${cfpxName(seed)}${pct!=null?`, the model's chance ${cfpxPct(pct)}%`:''}${picked?', your pick':''}${won?', won':lost?', lost':''}`;
  if(locked)return `<div class="${cls}" aria-label="${esc(label)}">${inner}</div>`;
  return `<button type="button" class="${cls}" data-pick="${slot}-${seed}" aria-pressed="${picked}" aria-label="${esc(label)}" onclick="cfpxPick(${slot},${seed})">${inner}</button>`;
}
function cfpxGame(slot,r,picks,locked){
  const [a,b]=cfpxEntrants(picks,slot);
  // Once the earlier games are played, the real entrants replace the picks.
  const real=cfpxEntrants(r.winners,slot),ea=real[0]||a,eb=real[1]||b;
  const p=ea&&eb?cfpxChance(slot,ea,eb):null;
  const g=r.games[slot],day=g?.kickoff?cfpxDay(g.kickoff):'';
  const pts=picks[slot]&&r.winners[slot]?(r.winners[slot]===picks[slot]?`<b class="cfpxPts isRight">+${CFPX_POINTS[slot]}</b>`:`<b class="cfpxPts isWrong">0</b>`):`<span class="cfpxPts">${CFPX_POINTS[slot]} pt${CFPX_POINTS[slot]>1?'s':''}</span>`;
  const live=g&&g.state==='live'?'<span class="cfpxLive">Live</span>':'';
  return `<article class="cfpxGame${picks[slot]?' isPicked':''}${slot===10?' isTitle':''}" data-slot="${slot}" style="grid-area:${CFPX_AREA[slot]};order:${slot}">`
    +`<header><span>${CFPX_ROUND[slot]}${day?` · ${esc(day)}`:''}</span>${live||pts}</header>`
    +cfpxTeamRow(slot,ea,0,r,picks,locked,p)+cfpxTeamRow(slot,eb,1,r,picks,locked,p==null?null:1-p)
    // A pick knocked out before this game is still shown, crossed out.
    +(picks[slot]&&![ea,eb].includes(picks[slot])?`<div class="cfpxGone">Your pick: <s>${esc(cfpxShort(picks[slot]))}</s></div>`:'')+`</article>`;
}
function cfpxBoardHTML(r){
  const b=CFPX_BOARD,f=CFPX_FIELD,me=(ACCOUNT?.signedIn?ACCOUNT.handle:myHandle())||'';
  const rows=(b?.entries||[]).map(e=>({...e,kind:e.handle===me?'me':''}));
  if(f.model){const s=cfpxScore(f.model,r);rows.push({handle:'Matchday model',champion:f.model[10],...s,kind:'model'})}
  rows.sort((x,y)=>y.points-x.points||y.max-x.max||(x.kind==='model')-(y.kind==='model'));
  let rank=0;
  const list=rows.slice(0,12).map(e=>{if(e.kind!=='model')rank++;
    return `<li class="cfpxRow${e.kind?' is'+e.kind[0].toUpperCase()+e.kind.slice(1):''}"><span class="cfpxRank">${e.kind==='model'?'—':rank}</span><span class="cfpxWho">${e.kind!=='model'&&typeof profileNameLink==='function'?profileNameLink(e.name||e.handle,e.pid):esc(e.name||e.handle)}${e.kind==='me'?' <em>You</em>':''}</span><span class="cfpxChampPick" title="${esc(cfpxName(e.champion))}">${teamMark(cfpxName(e.champion),'cfpxLogo')}</span><b class="cfpxNum">${e.points}</b><span class="cfpxNum isMax">${e.max}</span></li>`}).join('');
  const count=b?.count||0,champs=b?.champions||{},total=Object.values(champs).reduce((x,y)=>x+y,0);
  const champList=Object.entries(champs).map(([s,n])=>[Number(s),n]).sort((x,y)=>y[1]-x[1]||x[0]-y[0]).slice(0,6);
  const top=champList.length?champList[0][1]:1;
  const bars=champList.map(([s,n])=>`<li>${teamMark(cfpxName(s),'cfpxLogo')}<span class="cfpxBarName">${esc(cfpxShort(s))}</span><span class="cfpxBarTrack"><i style="width:${Math.max(4,Math.round(n/top*100))}%"></i></span><b>${Math.round(n/total*100)}<small>%</small></b></li>`).join('');
  return `<div class="cfpxLower"><section class="cfpxStand" aria-labelledby="cfpx-stand"><div class="cfpxSecHead"><h3 class="seclbl" id="cfpx-stand">Standings</h3><span>${count} bracket${count===1?'':'s'}</span></div>`
    +`<ol class="cfpxTable"><li class="cfpxRow isHead" aria-hidden="true"><span>#</span><span>Player</span><span>Champ</span><span>Pts</span><span>Max</span></li>${list}</ol>`
    +(count?'':`<p class="cfpxEmpty">No brackets saved yet. Yours can be the first on the board.</p>`)
    +`<dl class="cfpxScale" aria-label="Points per correct pick">${[['First round',1],['Quarterfinal',2],['Semifinal',4],['Champion',8]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}<small> pt${v>1?'s':''}</small></dd></div>`).join('')}</dl></section>`
    +`<section class="cfpxChamps" aria-labelledby="cfpx-champs"><div class="cfpxSecHead"><h3 class="seclbl" id="cfpx-champs">${bars?'Champion picks':'Title chances'}</h3><span>${bars?`${total} bracket${total===1?'':'s'}`:'Model'}</span></div>`
    +(bars?`<ol class="cfpxBars">${bars}</ol>`
      // A short list leaves the panel half empty: the model's title chances fill it.
      +(champList.length<3?`<div class="cfpxSecHead cfpxSub"><h3 class="seclbl">Title chances</h3><span>Model</span></div>${cfpxOddsBars(4-champList.length)}`:''):cfpxOddsBars())
    +`</section></div>`;
}
// Until anyone has saved a bracket, the panel shows the model's own title
// chances instead of an empty list.
function cfpxOddsBars(n=5){
  const odds=(_cfpOdds(_cfpBracketTree())?.teams||[]).slice(0,n);
  if(!odds.length)return `<p class="cfpxEmpty">Champion picks show here once brackets are saved.</p>`;
  const top=odds[0].title||1;
  return `<ol class="cfpxBars">${odds.map(t=>`<li>${teamMark(t.name,'cfpxLogo')}<span class="cfpxBarName">${esc(homeShort(t.name))}</span><span class="cfpxBarTrack"><i style="width:${Math.max(4,Math.round(t.title/top*100))}%"></i></span><b>${cfpxPct(t.title)}<small>%</small></b></li>`).join('')}</ol>`;
}
function cfpxHTML(){
  const f=CFPX_FIELD,s=CFPX_STATE,r=cfpxResults(),locked=cfpxLocked();
  const picks=s.picks,filled=cfpxFilled(),champ=picks[10];
  const games=Array.from({length:11},(_,i)=>cfpxGame(i,r,picks,locked)).join('');
  const mine=locked&&s.saved?cfpxScore(s.saved,r):null;
  const champOdds=champ?(_cfpOdds(_cfpBracketTree())?.teams||[]).find(t=>t.name===cfpxName(champ)):null;
  const champBlock=`<div class="cfpxChamp${champ?' isSet':''}" style="grid-area:champ">`
    +`<svg class="cfpxTrophy" viewBox="-30 -42 60 102" aria-hidden="true"><path d="M 0 -39 C -34 -13 -26 12 0 28 C 26 12 34 -13 0 -39 Z M 0 -29 V 17 M -8 -12 H 8 M -8 -3 H 8 M -8 6 H 8 M -13 23 L -9 47 H 9 L 13 23 M -20 49 H 20"/><path d="M -26 56 H 26"/></svg>`
    +`<span class="cfpxChampLbl">Your champion</span>`
    +(champ?`${teamMark(cfpxName(champ),'cfpxChampLogo')}<b class="cfpxChampName">${esc(cfpxShort(champ))}</b><span class="cfpxChampMeta">${champ} seed${champOdds?` · model title chance ${cfpxPct(champOdds.title)}%`:''}</span>`
      :`<span class="cfpxChampEmpty" aria-hidden="true"></span><b class="cfpxChampName isEmpty">Pick the title game</b>`)+`</div>`;
  const save=locked?(mine?`<div class="cfpxScore" style="grid-area:save"><span>Your score</span><b>${mine.points}</b><small>of ${mine.max} still possible</small></div>`:`<div class="cfpxScore isNone" style="grid-area:save"><span>Brackets locked</span><small>You didn't save one this year</small></div>`)
    :`<div class="cfpxSave" style="grid-area:save"><label class="cfpxTb" for="cfpxTb"><span>Tiebreaker · title game total</span><input id="cfpxTb" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" placeholder="52" value="${esc(s.tiebreak)}" oninput="cfpxTiebreak(this)"></label>`
      +`<button type="button" class="cfpxSaveBtn" data-cfpx="save" onclick="cfpxSave()">${s.saved?'Update bracket':'Save bracket'}</button><span class="cfpxStatus" role="status">${cfpxStatusText()}</span></div>`;
  const bar=`<div class="cfpxBar"><div class="cfpxBarMain"><span class="cfpxProgress"><b>${filled}</b>/11 picked</span><span class="cfpxMeter" aria-hidden="true"><i style="width:${Math.round(filled/11*100)}%"></i></span></div>`
    +`<div class="cfpxBarSide"><span class="cfpxLock">${locked?'Locked':'Locks'} ${esc(cfpxWhen(f.lockAt))}</span>`
    +(locked?'':`${f.model?`<button type="button" class="cfpxGhost" data-cfpx="model" onclick="cfpxUseModel()">Use the model's picks</button>`:''}<button type="button" class="cfpxGhost" data-cfpx="clear" onclick="cfpxClear()">Clear</button>`)+`</div></div>`;
  return `<section class="cfpx${locked?' isLocked':''}" aria-label="CFP bracket challenge">${bar}<div class="cfpxTree"><svg class="cfpxLines" aria-hidden="true"></svg>${games}${champBlock}${save}</div>${cfpxBoardHTML(r)}</section>`;
}
// Connector lines, drawn from the laid-out cards so they follow any width.
// A line lights up once the pick that travels along it is made.
function cfpxLines(){
  const tree=document.querySelector('#view-bracket .cfpxTree'),svg=tree?.querySelector('.cfpxLines');if(!svg)return;
  // Redraw whenever the tree itself changes size (sidebar, fonts), not only
  // on window resize: the layout switches on the tree's own width.
  if(typeof ResizeObserver!=='undefined'&&cfpxLines.tree!==tree){
    cfpxLines.ro?.disconnect();cfpxLines.tree=tree;
    cfpxLines.ro=new ResizeObserver(()=>requestAnimationFrame(cfpxLines));cfpxLines.ro.observe(tree);
  }
  const box=tree.getBoundingClientRect();
  if(getComputedStyle(svg).display==='none'||!box.width){svg.innerHTML='';return}
  svg.setAttribute('viewBox',`0 0 ${box.width} ${box.height}`);
  const card=s=>tree.querySelector(`.cfpxGame[data-slot="${s}"]`);
  const next=s=>s<4?[4+s,1]:s<8?[s<6?8:9,(s-4)%2]:s<10?[10,s-8]:null;
  const picks=CFPX_STATE?.picks||[];
  let out='';
  for(let s=0;s<10;s++){
    const [n,row]=next(s),from=card(s),to=card(n);if(!from||!to)continue;
    const fb=from.getBoundingClientRect(),target=to.querySelectorAll('.cfpxTeam')[row];if(!target)continue;
    const tb=target.getBoundingClientRect(),cb=to.getBoundingClientRect();
    const rightward=fb.right<=cb.left+1;
    const x1=(rightward?fb.right:fb.left)-box.left,y1=fb.top+fb.height/2-box.top;
    const x2=(rightward?cb.left:cb.right)-box.left,y2=tb.top+tb.height/2-box.top;
    const mid=x1+(x2-x1)/2,rad=Math.min(8,Math.abs(y2-y1)/2,Math.abs(x2-x1)/4),dy=Math.sign(y2-y1),dx=Math.sign(x2-x1);
    const d=Math.abs(y2-y1)<1?`M${x1} ${y1}H${x2}`:`M${x1} ${y1}H${mid-dx*rad}Q${mid} ${y1} ${mid} ${y1+dy*rad}V${y2-dy*rad}Q${mid} ${y2} ${mid+dx*rad} ${y2}H${x2}`;
    out+=`<path class="${picks[s]?'isLit':''}" d="${d}"/>`;
  }
  svg.innerHTML=out;
}
if(typeof window!=='undefined'){
  let cfpxResize=0;
  window.addEventListener('resize',()=>{cancelAnimationFrame(cfpxResize);cfpxResize=requestAnimationFrame(cfpxLines)});
}
function cfpxSwitch(mode){
  CFPX_MODE=mode==='view'?'view':'pick';try{localStorage.setItem('matchday.cfpMode',CFPX_MODE)}catch(e){}
  renderBracket();document.querySelector(`#view-bracket [data-cfp-mode="${CFPX_MODE}"]`)?.focus({preventScroll:true});
}
function cfpxSwitchHTML(){
  const b=(m,label)=>`<button type="button" data-cfp-mode="${m}" aria-pressed="${CFPX_MODE===m}" onclick="cfpxSwitch('${m}')">${label}</button>`;
  return `<div class="cfpxSwitch" role="group" aria-label="CFP view">${b('pick','Bracket challenge')}${b('view','Bracket &amp; odds')}</div>`;
}
// The Pick 'Em tab points at the challenge while it is football's postseason.
function cfpxPromoHTML(){
  if(DATA?.comp_key!=='NCAAF')return '';
  cfpxLoad();
  if(!CFPX_FIELD||!CFPX_STATE)return '';
  const locked=cfpxLocked(),n=cfpxFilled(),saved=!!CFPX_STATE.saved;
  const champ=CFPX_STATE.picks[10];
  const line=locked?(saved&&BOWL_SLATE?(()=>{const s=cfpxScore(CFPX_STATE.saved,cfpxResults());return `Locked · your bracket has ${s.points} point${s.points===1?'':'s'}`})():saved?'Locked · follow your bracket':'Brackets are locked · see the standings')
    :saved&&!cfpxDirty()?`Saved · ${esc(cfpxShort(champ))} to win it all`:n?`${n} of 11 games picked · not saved yet`:`Pick all 11 playoff games before ${esc(cfpxWhen(CFPX_FIELD.lockAt))}`;
  return `<button type="button" class="cfpxPromo" onclick="CFPX_MODE='pick';try{localStorage.setItem('matchday.cfpMode','pick')}catch(e){};setView('bracket')">${champ?teamMark(cfpxName(champ),'cfpxLogo'):`<svg class="cfpxPromoIcon" viewBox="-30 -42 60 102" aria-hidden="true"><path d="M 0 -39 C -34 -13 -26 12 0 28 C 26 12 34 -13 0 -39 Z M -13 23 L -9 47 H 9 L 13 23 M -20 49 H 20"/></svg>`}<span><b>CFP bracket challenge</b><small>${line}</small></span><span class="cfpxPromoGo" aria-hidden="true">${locked?'Standings':'Fill bracket'} →</span></button>`;
}
