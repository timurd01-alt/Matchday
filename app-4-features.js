function _insightFocusHTML(focus){
  let h=`<div class="seclbl">In focus</div>`;
  if(focus){
    h+=`<div class="ins-match">${esc(focus.home?.name||'Home')} <span class="evs">v</span> ${esc(focus.away?.name||'Away')}</div><div class="ins-sub">${focus.status==='LIVE'?'Awaiting final':focus.status==='FINISHED'?`Final · ${esc(scorePlainText(focus))}`:`${esc(focus.stage||'')} · ${kickIn(focus.kickoff)}`}</div>`;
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
  const newsHTML=n.length?`<div class="seclbl" style="margin-top:18px">Latest from multiple sources</div>`+n.map(a=>`<a class="ins-news" href="${esc(a.link||a.url||'#')}" target="_blank" rel="noopener"><span class="insSource">${esc(sourceName(a))}</span><br>${esc(a.headline||a.title||'Untitled')}</a>`).join(''):'';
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
    const m=BYID[key]||(DATA.matches||[]).find(x=>String(x.id)===key);
    if(!m){console.warn('Match not found for expanded view:',id);return;}
    let modal=document.getElementById('matchModal');
    if(!modal){
      modal=document.createElement('div');
      modal.id='matchModal';
      modal.className='matchModal';
      modal.addEventListener('click',e=>{if(e.target===modal)window.closeMatchModal()});
      document.body.appendChild(modal);
    }
    const hmeta=t=>esc(teamStandingsMeta(t,m._comp,{form:true,hideStaleRecord:_v15CompetitionKey(m)==='NCAAF'}).join(' · '));
    const rawScore=scorePlainText(m).trim()||'TBD';
    const body=safeMatchDetails(m);
    modal.innerHTML=`<section class="matchSheet modernMatchSheet" role="dialog" aria-modal="true" aria-label="Expanded matchup analysis"><div class="modalHero"><button class="modalClose" onclick="closeMatchModal()" aria-label="Close">×</button><div class="modalStage"><span>${esc(m.stage||'Matchup')}</span><b>${esc(m.status==='LIVE'?'LIVE':m.status||'UPCOMING')}</b></div><div class="modalFixture"><div class="modalTeam"><div class="modalName">${teamMarkHTML(m.home)}<span>${esc(m.home?.name||'Home')}</span></div><div class="modalMeta">${hmeta(m.home)}</div></div><div class="modalScore"><div class="bigScore">${esc(rawScore)}</div><div class="modalStatus">${m.status==='LIVE'?'Final score pending':kickIn(m.kickoff)}</div></div><div class="modalTeam away"><div class="modalName"><span>${esc(m.away?.name||'Away')}</span>${teamMarkHTML(m.away,'away')}</div><div class="modalMeta">${hmeta(m.away)}</div></div></div></div><div class="modalBody">${body}</div></section>`;
    modal.dataset.matchId=key;
    modal.classList.add('show');
    document.body.classList.add('modalOpen');
  }catch(err){
    console.error('openMatchModal failed:',err);
    alert('Expanded view failed to open. Check the browser console for details.');
  }
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')window.closeMatchModal()});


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
// opens onto cannot name different sides. It used to read m.trdlab_pick
// alone, which only a scheduled build writes -- on a push deploy the card
// therefore carried no pick at all while the expanded view still showed one.
/* How much the model expects the pick to win by, in whole points: "by 5".
   Plain words, not a spread, and only when the margin agrees with the pick. */
function pickMarginHTML(p){
  // Same number as the projected score in the match window; the model's own
  // margin only when there is no projected score.
  const ps=p?.projected_score,h=Number(ps?.home),a=Number(ps?.away);
  const mg=Number.isFinite(h)&&Number.isFinite(a)?h-a:Number(p?.model_line?.home_margin);
  if(!Number.isFinite(mg))return '';
  const by=Math.round(p.pick==='a'?-mg:mg);
  return by>=1?`<span class="pmargin">by ${by}</span>`:'';
}
function matchdayLivePickHTML(m){
  const p=trdlabReadFor(m);
  const basketball=String(m._comp||DATA.comp_key||currentSportKey()).toLowerCase()==='ncaam';
  const pastTip=basketball&&m.status==='UPCOMING'&&!kickoffTimeTbd(m)&&kickMs(m)>0&&kickMs(m)<=Date.now();
  if(!p){
    if(!basketball||m.status!=='UPCOMING')return '';
    const graceOpener=m.away?.name==='Grace University'&&['2026-11-05','2026-11-06'].includes(String(m.kickoff).slice(0,10));
    const note=graceOpener?'Grace (CA) entered the season without prior varsity results.':pastTip?'Tip time has passed. No archived pregame forecast on this card.':'No published pregame forecast';
    return '<div class="pick"><span class="pl">Model</span><span>'+note+'</span></div>';
  }
  const model=Number(p.model_pct);
  return `<div class="pick matchdayLivePick"><span class="pl">Model</span><span class="pn">${esc(p.pick_name||'No pick')}</span><span class="pc">${modelPctLabel(model)}</span>${pickMarginHTML(p)}<span class="pnote">${p.graded===false?`<span title="${esc(p.grading_note||'')}">Not graded · FBS vs FCS</span>`:pastTip?'Pregame prediction':p.model_name==='NCAAM school-results margin model'?'Based on opponent-adjusted school results':'Live prediction · updates until kickoff'}</span></div>`;
}
// Game cards give each name about 83px at their narrowest (a 360px card).
// These schools have one word wider than that, so the card uses a short form
// the school itself goes by instead of splitting the word ("Tennesse / e").
// Audited 2026-09-25 against every NCAAF and NCAAM fixture name; hyphenated
// names are left alone because they break cleanly at the hyphen.
const CARD_SHORT_NAMES={
  'Northwestern':'NU','Massachusetts':'UMass','Pennsylvania':'Penn',
  'Florida International':'FIU','Columbia International':'CIU','Northeastern':'NEU',
  'Northwestern State':'NW State','Jacksonville State':'Jax State','Jacksonville':'JU',
  'Youngstown State':'YSU','SIU Edwardsville':'SIUE','St. Bonaventure':'St. Bona',
  'Presbyterian':'PC','Misericordia':'MU'
};
function cardTeamName(name){return CARD_SHORT_NAMES[String(name||'').trim()]||name}
function cardHTML(m,opts){
  opts=opts||{};
  const pending=m.status==='LIVE',stale=isStaleUpcoming(m);
  const tipPassed=m.status==='UPCOMING'&&String(m._comp||DATA.comp_key||'').toLowerCase()==='ncaam'&&!kickoffTimeTbd(m)&&kickMs(m)>0&&kickMs(m)<=Date.now();
  const displayStatus=stale?'PAST / REFRESH':pending?'AWAITING FINAL':tipPassed?'TIP TIME PASSED':m.status;
  const statusClass=stale?'PAST_REFRESH':pending?'RESULT_PENDING':m.status;
  const x=(m.markets&&m.markets['1x2'])||{};const hfl=teamFlagHTML(m.home),afl=teamFlagHTML(m.away,true);
  const probTop=x.home_pct!=null?`<div class="prob"><div class="problbl"><span>${esc(m.home.code||m.home.name)}</span><span>Market read</span><span>${esc(m.away.code||m.away.name)}</span></div>${bar1x2(x.home_pct,_isTwoWay(m)?null:x.draw_pct,x.away_pct)}</div>`:`<div class="prob"><div class="nomk">${esc(oddsEtaLabel(m)||'No market snapshot yet')}</div></div>`;
  // One pick per card, and it is the model's. The card used to stack two rows
  // from two different prediction systems: the TRDLab model out of
  // trdlab_picks.json, and `m.prediction` out of the data payload. They are
  // not the same model and they disagree -- Florida State v SMU read "Florida
  // State 60.4%" above "SMU 53%" on the same card -- so a reader had no way to
  // know which one the site actually stands behind. `m.prediction` is no longer
  // rendered anywhere: the card, the rail and the expanded view all read the
  // engine, and a fixture it has not modeled says so instead.
  const livePick=opts.hidePick?'':matchdayLivePickHTML(m);
  const pick=livePick;
  const probChanged=!!probabilityMovement(m);
  const timing=pending?'score after final':m.status==='FINISHED'?'postgame':stale?'past kickoff':tipPassed?'awaiting update':kickIn(m.kickoff);
  return `<article class="card${SETTINGS.showDetails?'':' compactCard'}${probChanged?' probChanged':''}" data-id="${esc(m.id)}"><div class="head" onclick="openMatchModal(this.closest('article').dataset.id)"><div class="metarow"><span class="stage">${esc(m.stage||'Fixture')}</span>${m._comp&&!DATA_FILE?`<span class="compTag">${esc(m._comp)}</span>`:''}<span class="wstar ${wlHas(m.home.name)||wlHas(m.away.name)?'on':''}" onclick="event.stopPropagation();wlToggle('${esc(m.home.name)}')" title="Watch">&#9733;</span>${m.weather?`<a class="wxchip" href="${esc(m.weather.source_url||'https://open-meteo.com/')}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" title="Weather data by Open-Meteo"><b>${Math.round(m.weather.temp_c*9/5+32)}&deg;F</b>${m.weather.wind_kph>=20?` ${Math.round(m.weather.wind_kph*0.621371)} mph`:''}${m.weather.rain_pct>=40?` &#9730;${m.weather.rain_pct}%`:''}<small> Open-Meteo</small></a>`:''}<span class="spacer"></span><span class="pill ${esc(statusClass)}">${esc(displayStatus)}</span></div><div class="fixture"><div class="side"><div class="tname">${teamMarkHTML(m.home)}<span class="teamNameText" title="${esc(m.home.name)}">${hfl}${esc(cardTeamName(m.home.name))}</span></div><div class="tsub"><span>${esc(m.home.code)}</span>${teamStandingsMeta(m.home,m._comp).map(p=>`<span>${esc(p)}</span>`).join('')}</div></div><div class="center"><div class="score">${scoreText(m)}</div><div class="kick">${timing}</div></div><div class="side away"><div class="tname"><span class="teamNameText" title="${esc(m.away.name)}">${esc(cardTeamName(m.away.name))}${afl}</span>${teamMarkHTML(m.away,'away')}</div><div class="tsub"><span>${esc(m.away.code)}</span>${teamStandingsMeta(m.away,m._comp).map(p=>`<span>${esc(p)}</span>`).join('')}</div></div></div>${probTop}${pick}<div class="expander"></div></div></article>`;
}
// The panel details() falls back to if it throws. It carried its own copy of the
// prediction-driven "Model read" card; it now shows the same engine read the
// real expanded view does, so a render error cannot resurrect the other model.
function simpleMatchFallbackPanel(m){
  const bb=typeof trdlabReadFor==='function'?trdlabReadFor(m):null;
  const played=(typeof howItPlayedPanel==='function'?howItPlayedPanel(m):'')||(typeof finalSummaryPanel==='function'?finalSummaryPanel(m):'');
  const read=bb?trdlabModelRead(m,bb):(played||trdlabNoReadPanel());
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
  (Array.isArray(DATA.bracket)?DATA.bracket:[]).forEach(r=>{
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
function _cfpLogoFallback(img){
  const rest=(img.getAttribute('data-fallback')||'').split('|').filter(Boolean);
  if(rest.length){img.setAttribute('data-fallback',rest.slice(1).join('|'));img.setAttribute('href','team-logos/'+rest[0])}
  else{img.style.display='none';img.nextElementSibling.style.display='block'}
}
function _cfpSvgCard(n){
  const final=n.id==='final',status=String(n.m?.status||'').toUpperCase();
  const score=side=>status==='FINISHED'?n.m?.score?.[side]:null;
  const h=score('home'),a=score('away');
  const settled=h!=null&&a!=null&&h!==''&&a!==''&&Number.isFinite(Number(h))&&Number.isFinite(Number(a));
  const rows=n.teams.map((t,i)=>{
    const path=_cfpPlaceholder(t),y=28+i*44,sc=score(i?'away':'home');
    const won=settled&&(i?Number(a)>Number(h):Number(h)>Number(a));
    const logos=!path&&typeof teamLogoCandidates==='function'?teamLogoCandidates(t.name):[];
    const file=logos.shift();
    const initials=t.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('');
    const mark=path?`<text x="42" y="${y+27}" class="cfpSvgSlot">—</text>`:`<rect x="29" y="${y+7}" width="30" height="30" rx="5" class="cfpLogoTile"/>${file?`<image href="team-logos/${esc(file)}" data-fallback="${esc(logos.join('|'))}" x="32" y="${y+10}" width="24" height="24" onerror="_cfpLogoFallback(this)"/>`:''}<text x="44" y="${y+26}" text-anchor="middle" class="cfpMonogram" ${file?'style="display:none"':''}>${esc(initials)}</text>`;
    const limit=sc!=null?11:14,width=sc!=null?74:88;
    const words=t.name.split(/\s+/),lines=[''];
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
let _cfpWhatIf=null;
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
// field is incomplete or any team lacks a rating. `swap` = {in,out} puts
// `in` into `out`'s slot and seed; it never touches the bracket drawing.
function _cfpOdds(nodes,swap){
  if(!Array.isArray(nodes)||nodes.length!==11)return null;
  const rename=name=>swap&&name===swap.out?swap.in:name;
  const seedOf=new Map();
  nodes.forEach(n=>n.teams.forEach(t=>{if(!_cfpPlaceholder(t)&&t.seed>=1&&t.seed<=12)seedOf.set(rename(t.name),t.seed)}));
  if(seedOf.size!==12||new Set(seedOf.values()).size!==12)return null;
  const rating=new Map();
  for(const name of seedOf.keys()){const r=_cfpRatingOf(name);if(r==null)return null;rating.set(name,r)}
  const memo=new Map();
  const solve=n=>{
    if(memo.has(n.id))return memo.get(n.id);
    const kids=nodes.filter(k=>k.next===n.id).map(solve);
    if(kids.some(k=>!k))return null;
    const fed=new Set(kids.flatMap(k=>[...k.win.keys()]));
    const fixed=n.teams.filter(t=>!_cfpPlaceholder(t)).map(t=>rename(t.name)).filter(name=>!fed.has(name)&&rating.has(name));
    const slots=[...kids.map(k=>k.win),...fixed.map(name=>new Map([[name,1]]))];
    if(slots.length!==2)return null;
    const win=new Map();
    const done=_cfpWinner(n.m,n.label),settled=!_cfpPlaceholder(done)&&slots.some(s=>s.has(rename(done.name)));
    if(settled)win.set(rename(done.name),1);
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
function _cfpWhatIfChange(){
  const box=document.querySelector('.cfpWhatIf');if(!box)return;
  const add=box.querySelector('[data-cfp-in]')?.value||'',out=box.querySelector('[data-cfp-out]')?.value||'';
  const focus=document.activeElement?.getAttribute?.('data-cfp-in')!=null?'[data-cfp-in]':document.activeElement?.getAttribute?.('data-cfp-out')!=null?'[data-cfp-out]':null;
  _cfpWhatIf={in:add,out};
  _cfpRefreshOdds(focus);
}
function _cfpWhatIfReset(){_cfpWhatIf=null;_cfpRefreshOdds('[data-cfp-in]')}
function _cfpRefreshOdds(focus){
  const old=document.querySelector('.cfpOdds');if(!old)return;
  const official=old.getAttribute('data-official')==='1';
  const open=old.querySelector('details')?.open;
  old.outerHTML=_cfpOddsBlock(_cfpBracketTree(),official);
  const now=document.querySelector('.cfpOdds');
  if(now&&open)now.querySelector('details').open=true;
  if(now&&focus)now.querySelector(focus)?.focus();
}
function _cfpOddsBlock(nodes,official){
  const outTeams=official?[]:_cfpFirstFourOut(nodes).filter(t=>_cfpRatingOf(t.name)!=null);
  const base=_cfpOdds(nodes,null);if(!base)return '';
  const field=base.teams.slice().sort((a,b)=>b.seed-a.seed);
  const want=_cfpWhatIf||{in:'',out:''};
  const valid=want.in&&want.out&&outTeams.some(t=>t.name===want.in)&&field.some(t=>t.name===want.out);
  const odds=valid?_cfpOdds(nodes,{in:want.in,out:want.out}):base;
  if(!odds)return '';
  const opt=(v,label,sel)=>`<option value="${esc(v)}"${sel?' selected':''}>${esc(label)}</option>`;
  const short=n=>typeof homeShort==='function'?homeShort(n):n;
  const whatIf=outTeams.length?`<div class="cfpWhatIf"><span>What if</span><select data-cfp-in aria-label="Team to put in the field" onchange="_cfpWhatIfChange()">${opt('','First four out',!want.in)}${outTeams.map(t=>opt(t.name,short(t.name),t.name===want.in)).join('')}</select><span>replaces</span><select data-cfp-out aria-label="Team it replaces" onchange="_cfpWhatIfChange()">${opt('','A team in the field',!want.out)}${field.map(t=>opt(t.name,t.seed+' · '+short(t.name),t.name===want.out)).join('')}</select>${valid?'<button type="button" onclick="_cfpWhatIfReset()">Reset</button>':''}</div>`:'';
  const asOf=typeof MATCHDAY_CFB_RANKINGS!=='undefined'&&MATCHDAY_CFB_RANKINGS?.published_on?MATCHDAY_CFB_RANKINGS.published_on:'';
  const rounds=t=>[['QF',t.qf],['Semi',t.sf],['Final',t.final]].map(([k,p])=>`<div><dt>${k}</dt><dd>${_cfpPct(p)}</dd></div>`).join('');
  const cards=odds.teams.map(t=>{
    const swapped=valid&&t.name===want.in;
    return `<article class="cfpOddsTeam${swapped?' isSwapped':''}">${teamMark(t.name)}<div class="cfpOddsName"><b>${esc(t.name)}</b><span>${swapped?'In for '+esc(short(want.out))+' · ':''}Seed ${t.seed} · Rating ${t.rating.toFixed(1)}</span></div><strong class="cfpOddsTitle" aria-label="${esc(_cfpPct(t.title))} percent to win the title">${esc(_cfpPct(t.title))}<small>%</small></strong><dl class="cfpOddsRounds" aria-label="Chance to reach each round, percent">${rounds(t)}</dl></article>`;
  }).join('');
  return `<section class="cfpOdds" data-official="${official?1:0}" aria-labelledby="cfp-odds-title"><div class="cfpOddsHead"><h3 id="cfp-odds-title">Title odds${valid?' · what if':''}</h3>${whatIf}</div><div class="cfpOddsGrid">${cards}</div><details class="scMethod cfpOddsMethod"><summary>How these odds work <span aria-hidden="true">ⓘ</span></summary><div><p>Each game is decided by the gap between the two teams' Matchday power ratings${asOf?' (as of '+esc(asOf)+')':''}. It is the same rule as the model's game forecasts: a rating gap becomes a projected margin, and real margins land about 17 points either side of it, so a team rated 7 points better wins about 64% of the time on a neutral field.</p><p>First-round games are on the higher seed's campus, worth about 3 points to the host. Quarterfinals, semifinals and the title game are at neutral sites.</p><p>The odds are worked out exactly over every path through the bracket above, not sampled, so they only move when the ratings or the field do. A finished game counts as settled. Big percentage is the title; QF, Semi and Final are the chance to reach that round.</p>${official?'':'<p>Until the committee announces the field, it is a projection, and conference championship games can still change it.</p>'}</div></details></section>`;
}
// Matchup: any two rated teams, at either's home or on a neutral field, by
// MATCHUP_RULES. Sits at the top of the Rankings tab. Reads only the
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
  const side=(r,p,cls)=>`<div class="matchupSide ${cls}">${teamMark(r.name)}${select(cls==='isA'?'a':'b',r)}<strong class="matchupPct" aria-label="${esc(short(r.name))} ${esc(pct(p))} percent to win">${esc(pct(p))}<small>%</small></strong><span class="matchupMeta">Rating ${Number(r.rating).toFixed(1)} · #${r.rank}</span></div>`;
  const siteBtn=(v,label)=>`<button type="button" data-mu-site="${v}" aria-pressed="${site===v}" onclick="_matchupSite(${v})">${esc(label)}</button>`;
  const fav=Math.abs(margin)<0.05?'Even':`${esc(short(margin>0?a.name:b.name))} by ${Math.abs(margin).toFixed(1)}`;
  return `<section class="matchup" aria-labelledby="matchup-title"><div class="seclbl" id="matchup-title">Matchup</div><div class="matchupCard">${side(a,pa,'isA')}<div class="matchupMid"><div class="matchupSite" role="group" aria-label="Where the game is played">${siteBtn(1,'At '+short(a.name))}${siteBtn(0,'Neutral')}${siteBtn(-1,'At '+short(b.name))}</div><div class="matchupLine"><span>Projected margin</span><b>${fav}</b></div><div class="matchupBar" aria-hidden="true"><i style="width:${(pa*100).toFixed(1)}%"></i></div></div>${side(b,1-pa,'isB')}</div><details class="scMethod matchupMethod"><summary>How this works <span aria-hidden="true">ⓘ</span></summary><div><p>${t.key==='ncaaf'?`It uses the same rule as the model's game forecasts. The rating gap becomes a projected margin at 0.85 points per rating point, and home field adds about 3 points. Real margins land about 17 points either side of the projection.`:`It uses the same rule as Bracketology. The rating gap is the projected margin, and home court adds 3.2 points. Real margins land about 11 points either side of the projection.`}</p><p>It uses the power rating only, so injuries, rest and travel are not in it. The game forecasts on the Games tab can add those, so a game there can read differently.</p><p><a class="tpPageLink" href="/${t.key==='ncaaf'?'college-football':'college-basketball'}/data/">Every rating as CSV <span aria-hidden="true">→</span></a></p></div></details></section>`;
}
function _matchupRender(focus){
  const old=document.querySelector('#view-groups .matchup');if(!old)return;
  const open=old.querySelector('details')?.open;
  old.outerHTML=matchupBlockHTML();
  const now=document.querySelector('#view-groups .matchup');
  if(now&&open)now.querySelector('details').open=true;
  if(now&&focus)now.querySelector(focus)?.focus();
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
  return Array.isArray(DATA.bracket)&&DATA.bracket.some(r=>
    !/project(?:ed|ion)/i.test(String(r.round||r.stage||r.name||''))
    &&(r.matches||[]).some(m=>!['PROJECTED','TBD'].includes(String(m.status||'').toUpperCase())));
}
/* Share card (research-share.js draws it): the field by seed, each team's
   chance to win the title from Matchday's power rating, as on this tab. Seeds
   are public (the poll the projection follows); the chances are Matchday's own. */
function cfpShareSpec(){
  const base=_cfpOdds(_cfpBracketTree(),null);if(!base)return null;
  const official=_cfpOfficial();
  const field=base.teams.slice().sort((a,b)=>a.seed-b.seed),top=Math.max(...field.map(t=>t.title))||1;
  const row=t=>({name:t.name,rank:t.seed,frac:t.title/top,good:true,value:_cfpPct(t.title)+'%',meta:t.seed<=4?'Bye':`Rating ${t.rating.toFixed(1)}`});
  const source=typeof MATCHDAY_CFB_BRACKET_SOURCE!=='undefined'&&MATCHDAY_CFB_BRACKET_SOURCE?MATCHDAY_CFB_BRACKET_SOURCE:'the AP Poll';
  return {title:official?'Playoff field':'Projected playoff field',
    sub:official?`Chance to win the title, from Matchday's power rating`:`Seeded from ${source} · chance to win the title, from Matchday's power rating`,
    lists:[{label:'Seeds 1–6',rows:field.slice(0,6).map(row)},{label:'Seeds 7–12',rows:field.slice(6).map(row)}],
    legend:[{text:official?'Title chance by seed':'Projection · not the official bracket'}]};
}
function _renderCFPBracket(host){
  const official=_cfpOfficial();
  const nodes=_cfpBracketTree();
  if(!nodes.length){host.innerHTML='<div class="vhead">CFP Playoff</div><div class="empty">The playoff bracket is waiting for complete seed information.</div>';return}
  const trophy=`<g class="cfpTrophy" transform="translate(720 151)" aria-hidden="true"><path d="M 0 -39 C -34 -13 -26 12 0 28 C 26 12 34 -13 0 -39 Z M 0 -29 V 17 M -8 -12 H 8 M -8 -3 H 8 M -8 6 H 8 M -13 23 L -9 47 H 9 L 13 23 M -20 49 H 20"/><path d="M -26 56 H 26"/></g>`;
  host.innerHTML=`<section class="cfpShell"><header class="cfpHero"><div><span class="cfpEyebrow">College Football Playoff</span><h2>The Road to a Champion</h2></div><span class="cfpHeroSide"><span class="cfpBadge">${official?'Playoff bracket':'Projected field'}</span>${typeof rsShareBtn==='function'&&_cfpOdds(nodes,null)?rsShareBtn('cfp'):''}</span></header>${official?'':`<p class="hint">Projected from ${typeof MATCHDAY_CFB_BRACKET_SOURCE!=='undefined'?esc(MATCHDAY_CFB_BRACKET_SOURCE):'the AP Poll'}. Conference champions remain projected; this is not the official CFP bracket.</p>`}${_cfpResponsiveBracket(nodes,trophy)}<div class="cfpCanvas"><svg class="cfpDiagram" viewBox="17 96 1406 432" role="img" aria-labelledby="cfp-title cfp-description"><title id="cfp-title">Connected College Football Playoff bracket</title><desc id="cfp-description">${official?'Official matchups and unresolved paths.':`Projected from ${typeof MATCHDAY_CFB_BRACKET_SOURCE!=='undefined'?esc(MATCHDAY_CFB_BRACKET_SOURCE):'the current AP Poll'}. Not the official CFP bracket.`} Seeds 1–4 enter in the quarterfinals. First-round games on the outside feed quarterfinals, then semifinals, and the championship in the center. ${esc(nodes.map(n=>n.label+': '+n.teams.map(t=>(t.seed?'seed '+t.seed+' ':'')+t.name).join(' versus ')).join('. '))}</desc>${trophy}<text x="720" y="238" text-anchor="middle" class="cfpChampLabel">NATIONAL CHAMPIONSHIP</text>${nodes.map(n=>_cfpSvgConnector(n,nodes)).join('')}${nodes.map(_cfpSvgCard).join('')}<text x="720" y="418" text-anchor="middle" class="cfpCenterNote">TWO SIDES. ONE CHAMPION.</text><text x="720" y="440" text-anchor="middle" class="cfpCenterSub">Follow the lines to the title.</text></svg></div><footer class="cfpFoot"><span><i aria-hidden="true"></i> Winner advances along the connected path</span><span>12 teams · 4 rounds · No reseeding</span></footer>${_cfpOddsBlock(nodes,official)}${_cfpOutRow(nodes,official)}</section>`;
  _bowlSlateMount(host);

}

/* Bowl season. Every FBS bowl from LegacyBoard's postseason board
   (bowl_slate.py writes /bowls_ncaaf.json at deploy, no provider quota).
   Playoff games are left to the bracket above. Each game shows the model's
   own forecast when the engine has published one, otherwise the rating rule
   the Matchup tool uses on a neutral field, labelled as such. Before the
   pairings exist the file is empty and nothing is drawn. */
let BOWL_SLATE=null,BOWL_SLATE_ALL=false;
function _bowlSlateMount(host){
  if(BOWL_SLATE){_bowlSlateRender(host);return}
  if(BOWL_SLATE===false)return;
  fetch('/bowls_ncaaf.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{
    BOWL_SLATE=d&&Array.isArray(d.games)?d:false;
    if(BOWL_SLATE&&DATA.comp_key==='NCAAF')_bowlSlateRender(document.getElementById('view-bracket'));
  });
}
function _bowlForecast(g){
  const picks=typeof MATCHDAY_TRDLAB_PICKS!=='undefined'&&Array.isArray(MATCHDAY_TRDLAB_PICKS)?MATCHDAY_TRDLAB_PICKS:[];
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
  const card=typeof MATCHDAY_TRDLAB_SCORECARD!=='undefined'?MATCHDAY_TRDLAB_SCORECARD?.sports?.ncaaf?.recent||[]:[];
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
  return `<article class="bowlCard${done?' isDone':''}"><div class="bowlTop"><span>${esc(day)}</span><span class="bowlTag${f?.kind==='model'&&!done?' isModel':''}">${tag}</span></div>`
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
  const html=`<section class="bowlSlate" aria-labelledby="bowl-title"><div class="bowlHead"><h3 id="bowl-title">Bowl season</h3><span>${games.length} bowls${done.length?` · ${done.length} played`:''}</span></div>`
    +`<div class="bowlGrid">${shown.map(_bowlCard).join('')}</div>`
    +(ordered.length>shown.length||BOWL_SLATE_ALL&&ordered.length>12?`<button type="button" class="bowlMore" onclick="BOWL_SLATE_ALL=!BOWL_SLATE_ALL;_bowlSlateRender(document.getElementById('view-bracket'))">${BOWL_SLATE_ALL?'Show fewer':`View all ${ordered.length} bowls`}</button>`:'')
    +`<details class="scMethod bowlMethod"><summary>How these work <span aria-hidden="true">ⓘ</span></summary><div><p><b>Model forecast</b> is the model's own read of the game, the same number as on the Games tab. Bowls further out show a <b>Rating estimate</b> until the model publishes one: the gap between the two Matchday power ratings on a neutral field, the rule the Matchup tool and the playoff odds use.</p><p>Neither knows which players sit out a bowl for the draft or the transfer portal, so bowl games are harder to call than the regular season. The playoff games are in the bracket above.</p><p>Once a bowl is played, its card shows the pick that was locked an hour before kickoff, never a number worked out after the result.</p><p>Matchups and scores come from LegacyBoard's public scoreboard.${rated<games.length?` ${games.length-rated} game${games.length-rated===1?' has':'s have'} a team without a Matchday rating, so no chance is shown.`:''}</p></div></details></section>`;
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
const startupParams=new URLSearchParams(window.location.search);
const requestedView=startupParams.get('view');
const requestedSport=String(startupParams.get('sport')||'').toLowerCase();
const requestedMatch=startupParams.get('match');
if(startupParams.get('team')&&typeof setTeamSlug==='function')setTeamSlug(startupParams.get('team'));
if(Object.prototype.hasOwnProperty.call(SPORT_LABELS,requestedSport)){
  DATA_FILE=`data_${requestedSport}.json`;
  try{localStorage.setItem('matchday.sport',DATA_FILE)}catch(e){}
}
// Insights left the sidebar (it duplicates the Content hub); it stays reachable
// by ?view=insights, but a stale saved default should no longer land there.
const savedView=safeView(SETTINGS.defaultView||'matches');
const requestedSafeView=requestedView?safeView(requestedView):'';
const initialView=requestedSafeView&&document.getElementById('view-'+requestedSafeView)?requestedSafeView:savedView;
applySettings();applySportNav();setView(initialView,{history:false});
bootAccount(); // resolves a returning sign-in redirect, or restores an existing session
load().then(()=>{
  if(requestedSafeView&&document.getElementById('view-'+requestedSafeView))setView(requestedSafeView,{history:false});
  if(requestedMatch&&BYID[requestedMatch])openMatchModal(requestedMatch);
});
window.addEventListener('popstate',()=>{
  const params=new URLSearchParams(window.location.search),target=safeView(params.get('view')||'matches');
  const sport=String(params.get('sport')||'').toLowerCase();
  if(Object.prototype.hasOwnProperty.call(SPORT_LABELS,sport)&&currentSportKey()!==sport){
    DATA_FILE=`data_${sport}.json`;MATCH_VISIBLE=FIXTURE_PAGE_SIZE;RESULT_VISIBLE=FIXTURE_PAGE_SIZE;
    try{localStorage.setItem('matchday.sport',DATA_FILE)}catch(e){}
    applySportNav();showMatchLoading();clearCompetitionViewsForLoad();
    if(target==='teams'&&typeof setTeamSlug==='function')setTeamSlug(params.get('team')||'');
    load(true).then(()=>{setView(target,{history:false});window.restoreViewScroll?.()});
  }else{
    if(target==='teams'&&typeof setTeamSlug==='function')setTeamSlug(params.get('team')||'');
    setView(target,{history:false});window.restoreViewScroll?.();
  }
});

// Previous / next game in the expanded view. Steps through the same games in
// the same order as the board (live, then upcoming, then finished; by kickoff),
// staying within finished or not-finished so a final never follows a preview.
// Left/right arrow keys do the same while the sheet is open.
(function(){
  const open=window.openMatchModal;
  const siblings=m=>{const done=typeof isCompleteOrPast==='function'&&isCompleteOrPast(m);
    return (DATA.matches||[]).filter(x=>(typeof isCompleteOrPast==='function'&&isCompleteOrPast(x))===done)
      .slice().sort(typeof fixtureSort==='function'?fixtureSort:(a,b)=>kickMs(a)-kickMs(b));};
  window.stepMatchModal=function(delta){
    const modal=document.getElementById('matchModal'),key=modal?.dataset.matchId;
    const m=key&&(BYID[key]||(DATA.matches||[]).find(x=>String(x.id)===String(key)));if(!m)return;
    const list=siblings(m),i=list.findIndex(x=>String(x.id)===String(m.id)),next=list[i+delta];
    if(next)window.openMatchModal(next.id);
  };
  window.openMatchModal=function(id){
    open(id);
    const modal=document.getElementById('matchModal'),hero=modal?.querySelector('.modalHero'),key=modal?.dataset.matchId;
    const m=key&&(BYID[key]||(DATA.matches||[]).find(x=>String(x.id)===String(key)));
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
    if(!document.querySelector('#matchModal.show'))return;
    if(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
    if(e.key==='ArrowLeft'){e.preventDefault();window.stepMatchModal(-1)}
    else if(e.key==='ArrowRight'){e.preventDefault();window.stepMatchModal(1)}
  });
})();
