// One team-name matcher for everything the handoff feeds.
//
// The fixture feed calls a team "Virginia"; the engine calls it "Virginia
// Cavaliers". externalRating() already tolerated that with prefix matching, but
// the records map and the results settling keyed on an exact match and so
// silently matched nothing -- ratings appeared while every record stayed 0-0
// and no played game ever settled.
// Engine names for schools the fixture feed calls something else entirely,
// mapped to the feed's name. A copy of engine_handoff._BASKETBALL_SCHOOLS
// (a test keeps them identical): the server attaches picks with that table,
// but only on a scheduled fetch, and the page matched without it -- so St.
// Thomas Tommies never met St. Thomas-Minnesota and the game showed no pick
// (2026-12-05).
const _BB_SCHOOL_ALIASES={
  "Allen Yellow Jackets":"Allen University",
  "Northwestern (OK) Rangers":"Northwestern Oklahoma State",
  "St. Thomas Tommies":"St. Thomas-Minnesota",
  "Bryant & Stratton (OH) Bobcats":"Bryant & Stratton (Ohio)",
  "Midway Eagles":"Midway University",
  "Bridgewater Eagles":"Bridgewater College (VA)",
  "Lawrence Vikings":"Lawrence University",
  "IU Kokomo Cougars":"Indiana-Kokomo",
  "Crookston (MN) Golden Eagles":"Minnesota Crookston",
  "Maryville (MO) Saints":"Maryville University (MO)",
  "Jessup Warriors":"Jessup University",
  "Cal State San Marcos Cougars":"CSU San Marcos",
  "Cornell (IA) Rams":"Cornell College (IA)",
  "LSU New Orleans Privateers":"New Orleans",
  "Regis University REGIS UNIVERSITY":"Regis (CO)",
  "Bethesda Flames":"Bethesda University",
  "Randolph Wildcats":"Randolph College",
  "Saint Mary of the Woods Pomeroys":"Saint Mary of the Woods College",
  "King's Monarchs":"Kings (PA)",
  "Mount St Mary Knights":"Mount Saint Mary (NY)",
  "SUNY Old Westbury Panthers":"Old Westbury",
  "Centre Colonels":"Centre College",
  "East West Phantoms":"East-West University",
  "Central State Marauders":"Central State (OH)",
  "Calumet St. Joseph Crimson Wave":"Calumet College",
  "New College Mighty Banyans":"New College (FL)",
  "Mississippi U for Women Owls":"Mississippi University For Women",
  "Lincoln (CA) Oaklanders":"Lincoln University (CA)",
};
function bbCanonName(name){const label=String(name||'');return Object.prototype.hasOwnProperty.call(_BB_SCHOOL_ALIASES,label)?_BB_SCHOOL_ALIASES[label]:label}
const _BB_NAME_KEY_CACHE=new Map();
function bbNameKey(name){
  // CFBD calls the school Massachusetts; the engine and its poll use UMass.
  // Normalize that one established school alias before matching fixtures.
  const label=bbCanonName(name);
  const hit=_BB_NAME_KEY_CACHE.get(label);
  if(hit!==undefined)return hit;
  const key=teamKey(label).replace(/^umass(?= |$)/,'massachusetts');
  _BB_NAME_KEY_CACHE.set(label,key);
  return key;
}
// Both are split per word on every comparison; the merge compares the same few
// hundred names against each other, so the split is kept too.
const _BB_WORDS_CACHE=new Map();
function bbNameWords(name){
  const label=String(name||'');
  let words=_BB_WORDS_CACHE.get(label);
  if(words===undefined){words=bbNameKey(label).split(' ').filter(Boolean);_BB_WORDS_CACHE.set(label,words)}
  return words;
}
// A parenthetical is part of the identity, not decoration. "Miami" and
// "Miami (OH)" are two different schools that both play, and whole-string
// prefixing matched them to each other -- the fixture feed's "Miami" against the
// engine's "Miami (OH) RedHawks" -- which is how a result gets settled onto the
// wrong game.
const _BB_QUALIFIER_CACHE=new Map();
function bbNameQualifier(name){
  const label=bbCanonName(name);
  const hit=_BB_QUALIFIER_CACHE.get(label);
  if(hit!==undefined)return hit;
  const m=/\(([^)]*)\)/.exec(label);
  const qualifier=m?teamKey(m[1]):'';
  _BB_QUALIFIER_CACHE.set(label,qualifier);
  return qualifier;
}
// Matched word by word, with the shorter name's last word allowed to be an
// abbreviation of the longer's.
//
// Whole-string prefixing needed a space at the boundary, so the fixture feed's
// "Southern Miss" never reached the engine's "Southern Mississippi Golden
// Eagles" -- "southern mississippi..." does not start with "southern miss ".
// Same for "App State" against "Appalachian State Mountaineers". Comparing per
// word instead lets "miss" match "mississippi" and "app" match "appalachian",
// while still requiring every earlier word to line up.
//
// What it does NOT fix, and neither did the old one: "Ohio" still matches "Ohio
// State", because one school's whole name really is a prefix of the other's and
// nothing in the strings can separate them. Two things keep that from settling a
// score onto the wrong game -- both teams must match, and the kickoff has to be
// within a day -- but a name table is the only real answer if it ever bites.
// Words that make a different school when they follow another school's name.
const _BB_SCHOOL_SUFFIX=new Set(['state','tech','a','am','christian','monroe','international','atlantic','southern','poly','st','central']);
function bbNameMatches(a,b){
  const x=bbNameWords(a),y=bbNameWords(b);
  if(!x.length||!y.length)return false;
  // One first word has to start the other, so two names that open with
  // different letters never match. That settles most pairs in one comparison.
  if(x[0][0]!==y[0][0]||bbNameQualifier(a)!==bbNameQualifier(b))return false;
  const [short,long]=x.length<=y.length?[x,y]:[y,x];
  // "Texas" is not "Texas Tech Red Raiders": a word that makes another school
  // right after the shorter name rules the match out. Two lookups already did
  // this; the shared matcher did not, so Texas Tech's team page pulled in the
  // Longhorns' games and showed their WWWLL as its form at 6-0.
  if(short.length<long.length&&_BB_SCHOOL_SUFFIX.has(long[short.length]))return false;
  // Equal lengths have no shorter side, so either name may hold the abbreviation.
  return short.every((word,i)=>long[i].startsWith(word)||(x.length===y.length&&word.startsWith(long[i])));
}
// list.find(item=>bbNameMatches(nameOf(item),name)) for many names against one
// list, without comparing every pair. A match needs one name's first word to
// be a prefix of the other's, so both start with the same character: items
// are bucketed by it and each bucket keeps list order, so the first match
// found is the same item find() would return.
function bbNameFinder(list,nameOf){
  const buckets=new Map();
  (list||[]).forEach(item=>{const first=bbNameWords(nameOf(item))[0];if(!first)return;const c=first[0];if(!buckets.has(c))buckets.set(c,[]);buckets.get(c).push(item)});
  return name=>{const first=bbNameWords(name)[0];if(!first)return undefined;return (buckets.get(first[0])||[]).find(item=>bbNameMatches(nameOf(item),name))};
}
/* A poll is not a conference, and its order is not ours to re-derive.

   The provider's poll tables arrive in payload.standings beside the real
   conferences -- fetch_data.py stamps them table_type "official_poll" -- and
   this view rendered every group the same way under one "Conferences"
   heading. The AP Top 25 therefore sat at the top of the conference list, as
   though the twenty-five best teams in the country were a league that plays
   itself. The note under it already read "official national poll", which only
   made the placement look deliberate.

   Worse, the snapshot pass below re-sorted every group by record and rating
   and renumbered it. A poll re-sorted is no longer that poll: the published
   board had USC at 1 and Indiana at 2 under an "AP Top 25" heading, when the
   AP had Indiana first and USC eighteenth. These tables now keep the order
   they were published in, and get a section of their own. */
const POLL_TABLE_TYPES=new Set(['official_poll','matchday_top_25']);
function isPollTable(g){return POLL_TABLE_TYPES.has(String(g?.table_type||''));}
const AP_POLL_NAME='AP Top 25';
function isApPollName(name){return /^AP (?:Top 25|Poll)\b/i.test(String(name||'').trim())}
// Several places say "AP Top 25", so only the AP's own poll may stand there.
// With no AP poll stored, another national poll (the feed also carries the
// Coaches Poll) is left out rather than shown under the AP's name.
function withApPoll(standings,apTable){
  const rest=(standings||[]).filter(g=>!isPollTable(g)||(!apTable&&isApPollName(g.group)));
  return apTable?[apTable,...rest]:rest;
}
function apPollFor(sport){
  const poll=String(sport||'').toLowerCase()==='ncaam'
    ?(typeof MATCHDAY_NCAAM_AP_POLL!=='undefined'?MATCHDAY_NCAAM_AP_POLL:null)
    :(typeof MATCHDAY_CFB_AP_POLL!=='undefined'?MATCHDAY_CFB_AP_POLL:null);
  // A tie at No. 25 makes it 26 teams.
  return poll?.rankings?.length>=25?poll:null;
}
// The day the poll came out: its own date where the provider gives one
// (basketball), else the day a new poll was first read (football).
function apPollReleased(sport){
  const poll=apPollFor(sport);
  return poll&&!poll.is_final?String(poll.published_on||poll.fetched_on||''):'';
}
function pollTableNote(g){
  if(g?.waiting)return 'official national poll';
  if(g?.note)return g.note;
  return String(g?.table_type)==='matchday_top_25'
    ?'Matchday model \u00b7 separate from the poll'
    :'official national poll';
}
function pollSectionHTML(polls){
  if(!polls||!polls.length)return '';
  const movement=t=>{
    const move=Number(t.movement);
    if(t.movement!=null&&Number.isFinite(move)){
      if(move>0)return `<span class="pollMove up" title="Up ${move} place${move===1?'':'s'}">▲${move}</span>`;
      if(move<0)return `<span class="pollMove down" title="Down ${Math.abs(move)} place${move===-1?'':'s'}">▼${Math.abs(move)}</span>`;
      return '<span class="pollMove same" title="Unchanged">—</span>';
    }
    // Unranked last week while the rest of the poll carries a previous rank:
    // the team is new to the poll, not missing data.
    if(t._pollHasHistory)return '<span class="pollMove up" title="New to the poll">new</span>';
    return '<span class="pollMove unavailable" title="Previous AP rank unavailable">—</span>';
  };
  const rows=g=>{const hist=(g.teams||[]).some(t=>t.movement!=null);return (g.teams||[]).map((t,i)=>`<tr><td class="pollRank">${esc(t.pos??i+1)}</td><td class="pollMoveCell">${movement({...t,_pollHasHistory:hist})}</td>`
    +`<td><div class="gteam teamClickable" role="link" tabindex="0" data-team="${esc(t.name||'')}" onclick="openTeamModal(this.dataset.team)">`
    +`<span class="code">${esc(t.code||'')}</span>${esc(t.name||'')}</div></td></tr>`).join('')};
  return polls.map(g=>
    `<div class="tablewrap officialPoll"><div class="groupHead">${esc(g.group||'Ranking')}<span>${esc(pollTableNote(g))}</span></div>`
    +(g.waiting?`<p class="pollWaiting">Waiting for the AP's preseason rating.</p></div>`
    :`<table class="gtable officialPollTable"><thead><tr><th>#</th><th class="pollMoveCell">Move</th><th>Team</th></tr></thead>`
    +`<tbody>${rows(g)}</tbody></table></div>`)).join('');
}
const _BB_SHIFT_CACHE=new Map();
function _bbShiftDay(day,delta){
  const key=day+'|'+delta,hit=_BB_SHIFT_CACHE.get(key);if(hit!==undefined)return hit;
  const t=Date.parse(day+'T12:00:00Z'),out=Number.isFinite(t)?new Date(t+delta*86400000).toISOString().slice(0,10):day;
  _BB_SHIFT_CACHE.set(key,out);return out;
}
/* Merging the handoff used to compare every fixture against every other one.
   With 632 handoff fixtures folded into a 160-fixture board that is ~700,000
   sameCfbFixture() calls, and it locked the main thread for over two minutes
   before the page could paint.

   sameCfbFixture() can only match kickoffs within 36 hours of each other, or
   two fixtures whose kickoff strings give the same calendar day. So fixtures
   are bucketed by day here and each one is only compared against the two days
   either side -- a superset of everything that could have matched, at a few
   comparisons apiece instead of the whole board. */
function _cfbDayOf(fixture){return String(fixture?.kickoff||'').slice(0,10)}
function _cfbDayIsReal(day){return Number.isFinite(Date.parse(day+'T12:00:00Z'))}
function makeCfbFixtureIndex(){
  const byDay=new Map(),undated=[];let seq=0;
  return {
    add(fixture,value){
      const record={fixture,value:value===undefined?fixture:value,seq:seq++};
      const day=_cfbDayOf(fixture);
      if(_cfbDayIsReal(day)){let list=byDay.get(day);if(!list)byDay.set(day,list=[]);list.push(record)}
      else undated.push(record);
      return record;
    },
    // The first stored fixture that sameCfbFixture() accepts, in the order the
    // fixtures were added -- the linear scan this replaces took the first hit.
    match(probe){
      const day=_cfbDayOf(probe);
      let pool;
      if(_cfbDayIsReal(day)){
        pool=undated.slice();
        for(let delta=-2;delta<=2;delta++){const list=byDay.get(_bbShiftDay(day,delta));if(list)pool.push(...list)}
      }else{
        // No usable day to bucket on: compare against everything, as before.
        pool=undated.slice();for(const list of byDay.values())pool.push(...list);
      }
      pool.sort((a,b)=>a.seq-b.seq);
      return pool.find(record=>sameCfbFixture(record.fixture,probe))||null;
    }
  };
}
function bbFindByName(list,name){return (list||[]).find(r=>bbNameMatches(r.name||r.team_name,name))||null;}
// The snapshots are rebuilt only when a new engine handoff is taken in;
// data_*.json is refetched hourly. Stamping the snapshot's date over the
// payload's therefore reported the whole board as stale whenever the handoff
// was older than the last fetch -- on 2026-09-03 the strip read "data 4 days
// ago" while the fixtures and scores under it were two hours old, because the
// snapshot still carried 2026-08-31. The board is both sources, so the age it
// shows is the newer of the two, not whichever was written last. Compared as
// instants, not strings: these stamps arrive in mixed formats ("...Z" from the
// snapshot, "...+00:00" from the fetch) that do not sort lexicographically.
function _freshestUpdated(current,incoming){
  const a=Date.parse(current||''),b=Date.parse(incoming||'');
  if(!Number.isFinite(b))return current;
  if(!Number.isFinite(a))return incoming;
  return b>a?incoming:current;
}
function sameCfbSchool(a,b){
  if(bbNameMatches(a,b))return true;
  const x=primaryTeamLogo(a),y=primaryTeamLogo(b);
  return !!x&&x===y;
}
function sameCfbFixture(a,b){
  const ax=a.home?.name||a.home,bx=b.home?.name||b.home;
  const ay=a.away?.name||a.away,by=b.away?.name||b.away;
  const sameTeams=(sameCfbSchool(ax,bx)&&sameCfbSchool(ay,by))
    ||(sameCfbSchool(ax,by)&&sameCfbSchool(ay,bx));
  if(!sameTeams)return false;
  const ta=Date.parse(a.kickoff||''),tb=Date.parse(b.kickoff||'');
  return Number.isFinite(ta)&&Number.isFinite(tb)?Math.abs(ta-tb)<=36*3600e3
    :String(a.kickoff||'').slice(0,10)===String(b.kickoff||'').slice(0,10);
}
  /* Conference standings, ordered the way conferences order them.
     1. Conference win percentage -- only games between two members of this
        table count; non-conference games never move a team up or down here.
     2. Head-to-head among the tied teams (a mini-table if three or more are
        level); if that separates some of them, each still-level subgroup is
        re-run from step 2.
     3. Overall win percentage.
     4. Model rating, standing in for the computer/CFP rankings most
        conferences use as their late tiebreaker.
     Conference-specific steps (common opponents, rival divisions) are not
     modelled; the first three settle almost every real tie. */
function conferenceOrder(teams,gameLog,aliases){
    const idx=new Map();
    teams.forEach((t,i)=>{aliases(t).forEach(n=>{if(n)idx.set(teamKey(n),i)})});
    const confGames=gameLog.map(g=>({h:idx.get(g.home),a:idx.get(g.away),hs:g.hs,as:g.as}))
      .filter(g=>g.h!=null&&g.a!=null&&g.h!==g.a&&g.hs!==g.as);
    teams.forEach(t=>{t.cw=0;t.cl=0});
    confGames.forEach(g=>{const [w,l]=g.hs>g.as?[g.h,g.a]:[g.a,g.h];teams[w].cw++;teams[l].cl++;});
    teams.forEach(t=>{t.conf_record=`${t.cw}-${t.cl}`});
    const pct=(w,l)=>w+l?w/(w+l):0;
    const overall=t=>pct(Number(t.w)||0,Number(t.l)||0);
    const pos=new Map(teams.map((t,i)=>[t,i]));
    const h2h=group=>{
      const inG=new Set(group.map(t=>pos.get(t))),rec=new Map(group.map(t=>[t,{w:0,l:0}]));
      confGames.forEach(g=>{if(!inG.has(g.h)||!inG.has(g.a))return;
        const [w,l]=g.hs>g.as?[g.h,g.a]:[g.a,g.h];rec.get(teams[w]).w++;rec.get(teams[l]).l++;});
      return t=>{const r=rec.get(t);return r.w+r.l?pct(r.w,r.l):null};
    };
    const bucket=(list,key)=>{const out=[];list.forEach(t=>{const k=key(t),last=out[out.length-1];if(last&&last.k===k)last.items.push(t);else out.push({k,items:[t]})});return out.map(b=>b.items)};
    const fallback=(a,b)=>(overall(b)-overall(a))||((Number(b.rating)||0)-(Number(a.rating)||0))||a.name.localeCompare(b.name);
    const breakTie=group=>{
      if(group.length<2)return group;
      const score=h2h(group),scores=group.map(score);
      // Head-to-head only decides a tie when every tied team has played at
      // least one of the others; otherwise it rewards whoever happened to be
      // scheduled against the group.
      if(scores.some(v=>v==null)||new Set(scores).size===1)return [...group].sort(fallback);
      const ordered=[...group].sort((a,b)=>score(b)-score(a));
      return bucket(ordered,score).flatMap(g=>g.length===group.length?[...g].sort(fallback):breakTie(g));
    };
    // Equal percentage is the tie; more conference wins breaks 2-0 vs 1-0.
    const byConf=[...teams].sort((a,b)=>(pct(b.cw,b.cl)-pct(a.cw,a.cl))||(b.cw-a.cw));
    return bucket(byConf,t=>`${pct(t.cw,t.cl)}|${t.cw}`).flatMap(breakTie);
  }
function applyCurrentCfbSnapshot(payload){
  const comp=String(payload?.comp_key||'').toUpperCase();
  if(comp!=='NCAAF'||typeof MATCHDAY_CFB_SNAPSHOT==='undefined')return payload;
  payload.news=[...(MATCHDAY_CFB_SNAPSHOT.news||[]),...(payload.news||[])];
  payload.updated=_freshestUpdated(payload.updated,MATCHDAY_CFB_SNAPSHOT.updated);
  // Add fixtures the schedule feed has not caught up with.
  //
  // Matchday's own fixture provider has a monthly ceiling, and when it is spent
  // data_ncaaf.json simply stops changing -- the board then shows a schedule
  // that ends on whatever day the allowance ran out. The engine already holds
  // the same fixtures from an ingest that was paid for, so they are merged in
  // here: anything already present is left alone, and only genuinely missing
  // games are added.
  // The engine's list carries both sports; only football belongs on this board,
  // or basketball games appear among the football fixtures with no profile.
  const upcoming=(typeof MATCHDAY_ENGINE_FIXTURES!=='undefined'?MATCHDAY_ENGINE_FIXTURES:[]).filter(f=>String(f.sport||'ncaaf').toLowerCase()==='ncaaf');
  if(upcoming.length){
    const have=new Set((payload.matches||[]).map(m=>
      `${teamKey(m.home?.name)}|${teamKey(m.away?.name)}|${String(m.kickoff||'').slice(0,10)}`));
    const added=[];
    const known=makeCfbFixtureIndex();
    (payload.matches||[]).forEach(m=>known.add(m));
    upcoming.forEach(f=>{
      // A game both sources hold keeps the feed's row, but takes the engine's
      // kickoff once one is announced. The frozen feed still carries the
      // midnight-Eastern placeholder it had before times were set, so Saturday
      // games read "Time TBA" while the engine had noon and 3:30.
      const hit=known.match(f),held=hit&&hit.value;
      if(held&&held!==f&&held.home){
        if(held.status==='UPCOMING'&&f.kickoff&&kickoffTimeTbd(held)&&!kickoffTimeTbd(f)){
          held.kickoff=f.kickoff;held._kickoff_from='engine_fixtures';
        }
        return;
      }
      const day=String(f.kickoff||'').slice(0,10);
      const key=`${teamKey(f.home)}|${teamKey(f.away)}|${day}`;
      if(have.has(key))return;
      // sameCfbFixture() reads home/away off .name when present; the handoff
      // rows carry plain strings, which it already handles.
      if(known.match(f))return;
      have.add(key);
      known.add({kickoff:f.kickoff,home:{name:f.home},away:{name:f.away}});
      added.push({id:`bb-${f.event_id}`,_comp:'NCAAF',competition:f.competition||'NCAAF',
        kickoff:f.kickoff,status:'UPCOMING',
        home:{name:f.home},away:{name:f.away},score:{},_from:'engine_fixtures'});
    });
    if(added.length)payload.matches=(payload.matches||[]).concat(added);
  }

  // Settle finished games from the handoff.
  //
  // The fixture feed cannot do this right now: CFBD is at 0 calls for the month
  // so data_ncaaf.json is frozen at its 23 August snapshot, and every game
  // played since is still stamped UPCOMING with no score. The handoff carries
  // those results with scores, so they are applied here rather than leaving a
  // played game displayed as though it had not kicked off.
  //
  // Matched on both team names and the calendar day, and only ever applied to a
  // fixture that is not already FINISHED -- a settled score is never rewritten.
  const settled=(typeof MATCHDAY_ENGINE_RESULTS!=='undefined'?MATCHDAY_ENGINE_RESULTS:[]);
  if(settled.length){
    const byDay=new Map();
    settled.forEach(r=>{const d=String(r.played_on||'').slice(0,10);(byDay.get(d)||byDay.set(d,[]).get(d)).push(r)});
    (payload.matches||[]).forEach(m=>{
      if(m.status==='FINISHED')return;
      const day=String(m.kickoff||'').slice(0,10);
      // A day either side, because a late kickoff and its result can land on
      // opposite sides of midnight UTC.
      const near=[day,_bbShiftDay(day,-1),_bbShiftDay(day,1)].flatMap(d=>byDay.get(d)||[]);
      const hit=near.find(r=>bbNameMatches(r.home,m.home?.name)&&bbNameMatches(r.away,m.away?.name));
      if(!hit)return;
      m.status='FINISHED';
      m.score={...(m.score||{}),home:Number(hit.home_score),away:Number(hit.away_score)};
      m._settled_from='engine_results';
      hit._merged=true;
    });
    // Played games the fixture feed never carried at all.
    //
    // Settling above can only repair a game already on the board, and the feed
    // keeps a rolling window -- on 2026-09-15 it began on 12 September, so the
    // Results tab showed 40 of the 185 games played that season and the first
    // three weekends existed nowhere on the site. The handoff holds them, so
    // the missing ones are added as finished fixtures.
    //
    // Only games involving a rated team: the engine's results also carry the
    // FCS and Division II games its opponents' schedules drag in (Willamette at
    // Pacific), and the site covers neither.
    const ratedNames=((typeof MATCHDAY_CFB_RANKINGS!=='undefined'&&MATCHDAY_CFB_RANKINGS.rankings)||[])
      .map(r=>teamKey(r.name)).filter(Boolean);
    const rated=new Set(ratedNames);
    const isRated=name=>{
      const key=teamKey(name);
      if(!key)return false;
      if(rated.has(key))return true;
      return ratedNames.some(r=>r===key||r.startsWith(key+' ')||key.startsWith(r+' '));
    };
    if(rated.size){
      const present=new Set((payload.matches||[]).map(m=>
        `${teamKey(m.home?.name)}|${teamKey(m.away?.name)}|${String(m.kickoff||'').slice(0,10)}`));
      const recovered=[];
      // The board is only read by kickoff day below, so it is bucketed once
      // here rather than scanned in full for each of the handoff's results.
      const matchesByDay=new Map();
      (payload.matches||[]).forEach(m=>{
        const mday=String(m.kickoff||'').slice(0,10);
        let list=matchesByDay.get(mday);if(!list)matchesByDay.set(mday,list=[]);list.push(m);
      });
      settled.forEach(r=>{
        if(r._merged)return;
        if(String(r.sport||'ncaaf')!=='ncaaf')return;
        if(!isRated(r.home)&&!isRated(r.away))return;
        const day=String(r.played_on||'').slice(0,10);
        const key=`${teamKey(r.home)}|${teamKey(r.away)}|${day}`;
        if(present.has(key))return;
        const sameWindow=[day,_bbShiftDay(day,-1),_bbShiftDay(day,1)]
          .flatMap(d=>matchesByDay.get(d)||[]);
        if(sameWindow.some(m=>bbNameMatches(m.home?.name,r.home)&&bbNameMatches(m.away?.name,r.away)))return;
        present.add(key);
        recovered.push({id:`bb-result-${r.event_id||key}`,_comp:'NCAAF',competition:r.competition||'NCAAF',
          kickoff:r.kickoff||`${day}T00:00:00Z`,status:'FINISHED',
          home:{name:r.home},away:{name:r.away},
          score:{home:Number(r.home_score),away:Number(r.away_score)},_from:'engine_results'});
      });
      if(recovered.length)payload.matches=(payload.matches||[]).concat(recovered);
    }
  }
  // A provider may call one school FAU and another Florida Atlantic. Collapse
  // those same-kickoff aliases after both fixture and result recovery, while
  // preserving the provider row (and any final score) over a thin handoff row.
  const unique=[];
  const kept=makeCfbFixtureIndex();
  (payload.matches||[]).forEach(m=>{
    const hit=kept.match(m);
    if(!hit){const position=unique.push(m)-1;kept.add(m,position);return}
    if(m.status==='FINISHED'&&unique[hit.value].status!=='FINISHED'){
      unique[hit.value]=m;
      // The scan this replaces compared later fixtures against the row it had
      // just swapped in, so the index has to follow the swap. When the new row
      // sits on a different calendar day it is registered there too, pointing
      // at the same position.
      const previousDay=_cfbDayOf(hit.fixture);
      hit.fixture=m;
      if(_cfbDayOf(m)!==previousDay)kept.add(m,hit.value);
    }
  });
  payload.matches=unique;
  // This season's advanced profile on every fixture, from the engine's own
  // play-by-play. It replaces a previous-season CFBD file that stopped
  // refreshing, which is why the expanded view mostly said "unavailable".
  const profiles=(typeof MATCHDAY_ENGINE_TEAM_PROFILES!=='undefined'&&MATCHDAY_ENGINE_TEAM_PROFILES)||{};
  const profileTeams=profiles.teams||{};
  const profileNames=Object.keys(profileTeams);
  if(profileNames.length){
    const byKey=new Map(profileNames.map(n=>[teamKey(n),n]));
    // Only a miss walks the whole profile list, and the board asks about the
    // same few hundred schools twice a fixture, so the answer is kept.
    const profileCache=new Map();
    const profileFor=name=>{
      const label=String(name||'');
      if(profileCache.has(label))return profileCache.get(label);
      const found=(()=>{
        const exact=byKey.get(teamKey(label));if(exact)return profileTeams[exact];
        const words=n=>bbNameWords(n).length;
        // "Illinois" also prefixes "Illinois State Redbirds"; a word that names a
        // different school right after the label rules that candidate out, so
        // the flagship is not dropped as ambiguous.
        const own=bbNameWords(label);
        const hits=profileNames.filter(n=>bbNameMatches(n,label)&&!(bbNameWords(n).length>own.length&&_BB_SCHOOL_SUFFIX.has(bbNameWords(n)[own.length]))).sort((a,b)=>Math.abs(words(a)-words(label))-Math.abs(words(b)-words(label)));
        if(hits.length===1||(hits.length>1&&Math.abs(words(hits[0])-words(label))<Math.abs(words(hits[1])-words(label))))return profileTeams[hits[0]];
        return null;
      })();
      profileCache.set(label,found);
      return found;
    };
    (payload.matches||[]).forEach(m=>{
      const home=profileFor(m.home?.name),away=profileFor(m.away?.name);
      if(!home&&!away)return;
      m.advanced_metrics={...(home?{home}:{}),...(away?{away}:{})};
      // A fixed label rather than the handoff's own `source`, which names the
      // engine. The modelling engine is private and is not named on the site.
      m.advanced_metrics_meta={source:'Play-by-play (expected points added) and opponent-adjusted ratings',
        generated_at:profiles.generated_through||null,shadow_only:true,production_weight:0,
        coverage:{season:profiles.season,season_role:'current',teams:profileNames.length}};
    });
  }

  // Team records on every fixture, from the ranking rows.
  //
  // The fixture feed's standings are CFBD's, and while its quota is spent they
  // stay at their preseason 0-0, so the expanded view showed Ohio State 0-0 after
  // two games. The handoff's ranking rows carry each rated team's current
  // wins, losses, games and form, so they replace the feed's numbers here.
  const rankRows=((typeof MATCHDAY_CFB_RANKINGS!=='undefined'&&MATCHDAY_CFB_RANKINGS.rankings)||[]);
  const rankByKey=new Map(rankRows.map(r=>[teamKey(r.name),r]));
  const rankCache=new Map();
  const rankFor=name=>{
    const label=String(name||'');
    if(rankCache.has(label))return rankCache.get(label);
    const found=(()=>{
      const exact=rankByKey.get(teamKey(label));
      if(exact)return exact;
      const extra=r=>bbNameWords(r.name).length-bbNameWords(label).length;
      const hits=rankRows.filter(r=>bbNameMatches(r.name,label)).sort((a,b)=>Math.abs(extra(a))-Math.abs(extra(b)));
      // "Texas" matches Texas Longhorns and Texas Tech Red Raiders; take the
      // closest name only when it is unambiguous.
      if(hits.length===1||(hits.length>1&&Math.abs(extra(hits[0]))<Math.abs(extra(hits[1]))))return hits[0];
      return null;
    })();
    rankCache.set(label,found);
    return found;
  };
  // The published result ledger can be newer than the derived rating rows.
  // Count every completed game, including non-conference opponents, once.
  const resultRecords=new Map(),seenResults=new Set(),gameLog=[];
  (typeof MATCHDAY_ENGINE_RESULTS!=='undefined'?MATCHDAY_ENGINE_RESULTS:[])
    .filter(g=>String(g.sport||'').toLowerCase()==='ncaaf'&&Number(g.season)===Number(MATCHDAY_CFB_RANKINGS?.season))
    .sort((a,b)=>String(a.kickoff||a.played_on||'').localeCompare(String(b.kickoff||b.played_on||'')))
    .forEach(g=>{
      if(!g.home||!g.away||g.home_score==null||g.away_score==null)return;
      const key=String(g.event_id||`${g.played_on}|${g.home}|${g.away}`);
      if(seenResults.has(key))return;
      seenResults.add(key);
      gameLog.push({home:teamKey(g.home),away:teamKey(g.away),hs:Number(g.home_score),as:Number(g.away_score)});
      [['home','away'],['away','home']].forEach(([side,other])=>{
        const team=teamKey(g[side]),pf=Number(g[side+'_score']),pa=Number(g[other+'_score']);
        if(!team||!Number.isFinite(pf)||!Number.isFinite(pa))return;
        const rec=resultRecords.get(team)||{pld:0,w:0,d:0,l:0,gf:0,ga:0,form:''};
        rec.pld++;rec.gf+=pf;rec.ga+=pa;
        if(pf>pa){rec.w++;rec.form+='W'}else if(pf<pa){rec.l++;rec.form+='L'}else{rec.d++;rec.form+='D'}
        resultRecords.set(team,rec);
      });
    });
  /* Exact key first, then the same prefix matcher the ratings use.
     The fixture feed says "Sacramento State" while results are filed under
     "Sacramento State Hornets", so an exact-key lookup misses. For a ranked
     team that went unnoticed, because the ranking row carried a record to fall
     back on. For a team the poll withholds -- one whose rating was earned
     mostly against FCS opposition -- there is no ranking row, so the miss left
     a stale number on the page: North Dakota State read 1-0 at 4-0, and
     Sacramento State 0-1 at 1-3. Every wrong record on the site was a withheld
     team, which is what gave the cause away. */
  // The results key for a short name: "Delaware" is "delaware blue hens", never
  // "delaware state hornets" -- a word that names another school right after
  // the short name rules a candidate out, and an ambiguous name gets nothing.
  const resultKeyFor=name=>{
    const exact=teamKey(name);
    if(resultRecords.has(exact))return exact;
    const own=bbNameWords(name);
    const hits=[...resultRecords.keys()].filter(key=>bbNameMatches(key,name)
      &&!(bbNameWords(key).length>own.length&&_BB_SCHOOL_SUFFIX.has(bbNameWords(key)[own.length])));
    return hits.length===1?hits[0]:null;
  };
  const completedRecord=(name,minimum=0)=>{
    const found=resultKeyFor(name),r=found?resultRecords.get(found):null;
    return r&&r.pld>=minimum?{...r,gd:r.gf-r.ga,pts:r.w*3+r.d,form:r.form.slice(-5),record:`${r.w}-${r.l}`}:null;
  };
  payload.cfb_result_records=Object.fromEntries(
    [...resultRecords].map(([key,rec])=>[key,{pld:rec.pld,w:rec.w,l:rec.l,record:`${rec.w}-${rec.l}`}])
  );
  // The record with the most games wins. The ranking rows are as old as the last weekly
  // update and the results list holds only the newest finals, so on 2027-01-02 both
  // trailed the feed for 18 teams: Utah read 13-0 at 14-0, North Dakota State 6-3 at 10-3.
  const feedIsNewer=(team,played)=>!team.season_stale&&team.w!=null&&team.l!=null&&Number(team.pld)>played;
  (payload.matches||[]).forEach(m=>['home','away'].forEach(side=>{
    const team=m[side];if(!team?.name)return;
    const row=rankFor(team.name),latest=completedRecord(row?.name||team.name,Number(row?.season_games)||0);
    if(!row&&!latest)return;
    if(feedIsNewer(team,latest?.pld??(Number(row?.season_games)||0))){
      if(row?.rank<=25)team.model_rank=row.rank;
      if(!team.form)team.form=latest?.form||String(row?.recent_form||'').slice(-5);
      return;
    }
    const w=latest?.w??(Number(row?.wins)||0),l=latest?.l??(Number(row?.losses)||0),played=latest?.pld??(Number(row?.season_games)||(w+l));
    Object.assign(team,{w,l,d:latest?.d||0,pld:played,record:`${w}-${l}`,win_pct:played?w/played:0,
      form:latest?.form||String(row?.recent_form||team.form||'').slice(-5),season_stale:false,
      model_rank:row?.rank<=25?row.rank:(team.model_rank??null),_record_from:'completed_results'});
  }));

  // Records come from the ranking rows first.
  //
  // MATCHDAY_CFB_SNAPSHOT.records is a hand-maintained list of sixteen teams,
  // so every other conference row showed 0-0 however many games had been
  // played. The handoff carries wins, losses, games and form for all 133 rated
  // teams and is regenerated with the ratings, so it is the better source and
  // the hand list is only the fallback for anything it does not rate.
  const records=new Map((MATCHDAY_CFB_SNAPSHOT.records||[]).map(t=>[teamKey(t.name),t]));
  ((typeof MATCHDAY_CFB_RANKINGS!=='undefined'&&MATCHDAY_CFB_RANKINGS.rankings)||[]).forEach(r=>{
    const w=Number(r.wins)||0,l=Number(r.losses)||0,d=Number(r.draws)||0;
    const played=Number(r.season_games)||(w+l+d);
    if(!played)return;
    records.set(teamKey(r.name),completedRecord(r.name,played)||{name:r.name,pld:played,w,d,l,gf:0,ga:0,gd:0,pts:w*3+d,
      form:String(r.recent_form||'').slice(-5),record:`${w}-${l}`});
  });
  resultRecords.forEach((_,key)=>{
    const latest=completedRecord(key,Number(records.get(key)?.pld)||0);
    if(latest)records.set(key,latest);
  });
  // A team the poll withholds has no ranking row, and its results are filed
  // under the full name ("Delaware Blue Hens" for the table's "Delaware"), so
  // both keyed lookups miss and the conference table read 0-0 all season.
  const recordFor=name=>records.get(teamKey(name))||records.get(teamKey(rankFor(name)?.name))||completedRecord(name);
  const externalRating=name=>{const key=teamKey(name);return (MATCHDAY_CFB_SNAPSHOT.rankings||[]).find(row=>{const rk=teamKey(row.name);return rk===key||rk.startsWith(key+' ')||key.startsWith(rk+' ')})};
  payload.standings=(payload.standings||[]).filter(g=>g.group!=='Matchday Top 25').map(g=>{
    // A poll carries its own order. Attaching ratings is fine; re-sorting on
    // them, and renumbering pos, publishes a different table under the poll's
    // name.
    if(isPollTable(g))return {...g,teams:(g.teams||[]).map(team=>{
      const ranked=externalRating(team.name);
      return {...team,rating:ranked?.rating??team.rating??null,
              external_rank:ranked?.rank??team.external_rank??null};
    })};
    const teams=(g.teams||[]).map((team,index)=>{
      const current=recordFor(team.name);
      const ranked=externalRating(team.name);
      // Prefer the ranking row's own record: it is regenerated with the
      // ratings and covers every rated team, where the hand list covers 16.
      if(feedIsNewer(team,Number(current?.pld)||0))return {...team,pos:index+1,rating:ranked?.rating??null,external_rank:ranked?.rank??null,
        form:team.form||current?.form||'',record:team.record||`${team.w}-${team.l}`};
      return {...team,pos:index+1,rating:ranked?.rating??null,external_rank:ranked?.rank??null,pld:current?.pld||0,w:current?.w||0,d:current?.d||0,l:current?.l||0,
        gf:current?.gf||0,ga:current?.ga||0,gd:current?.gd||0,pts:current?.pts||0,
        form:current?.form||'',record:current?.record||'0-0'};
    });
    const sorted=conferenceOrder(teams,gameLog,t=>[t.name,rankFor(t.name)?.name,resultKeyFor(t.name)]);
    teams.length=0;teams.push(...sorted);
    teams.forEach((team,index)=>team.pos=index+1);
    return {...g,teams};
  });
  const ap=apPollFor('ncaaf');
  payload.standings=withApPoll(payload.standings,ap&&{group:ap.poll_name||AP_POLL_NAME,table_type:'official_poll',
    source:ap.source||'',updated:apPollReleased('ncaaf'),teams:ap.rankings});
  const cfp=typeof MATCHDAY_CFB_CFP_POLL!=='undefined'?MATCHDAY_CFB_CFP_POLL:null;
  if(cfp?.rankings?.length===25)payload.standings=[{group:cfp.poll_name,table_type:'official_poll',note:'Released '+cfp.published_on+' · updated Tuesdays',source:cfp.source,updated:cfp.published_on,teams:cfp.rankings},...(payload.standings||[])];
  payload.bracket=(typeof MATCHDAY_CFB_AP_BRACKET!=='undefined'&&MATCHDAY_CFB_AP_BRACKET.length)
    ?MATCHDAY_CFB_AP_BRACKET:(MATCHDAY_CFB_SNAPSHOT.bracket||[]);
  payload.bracketology=null;
  payload.position_views_note='Current-season results only. The playoff projection is recalibrating.';
  return payload;
}
function buildNcaamBracketology(rankings){
  const regions={East:[],West:[],South:[],Midwest:[]},names=Object.keys(regions);
  (rankings||[]).forEach((team,index)=>{
    const seed=Math.floor(index/4)+1,zigzag=seed%2===0?3-index%4:index%4;
    regions[names[zigzag]].push({...team,seed});
  });
  return {version:'Top 25 preview',field_size:(rankings||[]).length,
    methodology:'Current Matchday rankings snapshot; conference auto-bids and the full 76-team field begin when the new season produces results.',
    source_note:'Provisional Matchday bracketology based on the imported college-basketball rankings snapshot.',
    first_four:[],last_four_byes:(rankings||[]).slice(17,21),first_four_out:(rankings||[]).slice(21,25),next_four_out:[],regions};
}
function applyCurrentNcaamSnapshot(payload){
  if(String(payload?.comp_key||'').toUpperCase()!=='NCAAM'||typeof MATCHDAY_NCAAM_SNAPSHOT==='undefined')return payload;
  const externalRating=name=>{const key=teamKey(name);return (MATCHDAY_NCAAM_SNAPSHOT.rankings||[]).find(row=>{const rk=teamKey(row.name);return rk===key||rk.startsWith(key+' ')||key.startsWith(rk+' ')})};
  payload.standings=(payload.standings||[]).filter(g=>g.group!=='Matchday Top 25').map(g=>{
    const teams=(g.teams||[]).map(team=>{
      const ranked=externalRating(team.name);
      return {...team,rating:ranked?.model_score??team.rating??null,external_rank:ranked?.rank??null};
    });
    if(isPollTable(g))return {...g,teams};
    const games=(g.conference_games||[]).map(game=>({...game,home:teamKey(game.home),away:teamKey(game.away)}));
    const sorted=conferenceOrder(teams,games,t=>[t.name]);
    sorted.forEach((team,index)=>team.pos=index+1);
    return {...g,teams:sorted};
  });
  // The basketball AP poll, on basketball's calendar. Out of season the latest
  // poll is last season's final one, so the table says which poll it is
  // ("2025-26 final poll") instead of passing it off as this season's.
  const poll=apPollFor('ncaam'),period=String(poll?.period||'').toLowerCase();
  payload.standings=withApPoll(payload.standings,poll&&{group:poll.poll_name||AP_POLL_NAME,table_type:'official_poll',source:poll.source||'',updated:apPollReleased('ncaam'),
    note:['official national poll',[poll.season,period].filter(Boolean).join(' ')].filter(Boolean).join(' · '),
    // Last season's final poll is not this season's: until the AP publishes
    // its preseason poll the table says it is waiting rather than showing
    // a finished season under this season's name.
    teams:poll.is_final?[]:poll.rankings,waiting:!!poll.is_final});
  payload.bracketology=buildNcaamBracketology(MATCHDAY_NCAAM_SNAPSHOT.rankings);
  payload.bracket=[];
  payload.updated=_freshestUpdated(payload.updated,MATCHDAY_NCAAM_SNAPSHOT.updated);
  // Each team's basketball profile on every fixture, matched the same way as
  // football's: exact key first, then the prefix matcher with other schools
  // that share the prefix ruled out.
  const hoops=(typeof MATCHDAY_ENGINE_NCAAM_PROFILES!=='undefined'&&MATCHDAY_ENGINE_NCAAM_PROFILES)||{};
  const hoopsTeams=hoops.teams||{},hoopsNames=Object.keys(hoopsTeams);
  if(hoopsNames.length){
    const byKey=new Map(hoopsNames.map(n=>[teamKey(n),n])),cache=new Map();
    const profileFor=name=>{
      const label=String(name||'');if(cache.has(label))return cache.get(label);
      let found=byKey.get(teamKey(label));found=found?hoopsTeams[found]:null;
      const search=text=>{
        const own=bbNameWords(text);
        const extra=n=>Math.abs(bbNameWords(n).length-own.length);
        // Whole words that match exactly: "Jackson State" prefixes Jacksonville
        // State too, but only Jackson State Tigers matches both words outright.
        const exact=n=>own.filter((w,i)=>bbNameWords(n)[i]===w).length;
        const score=n=>exact(n)*10-extra(n);
        const hits=hoopsNames.filter(n=>bbNameMatches(n,text)&&!(bbNameWords(n).length>own.length&&_BB_SCHOOL_SUFFIX.has(bbNameWords(n)[own.length])))
          .sort((a,b)=>score(b)-score(a));
        // "Florida" also prefixes Florida Gulf Coast Eagles; the closest name
        // length (school + mascot) wins when it is strictly better.
        return hits.length===1||(hits.length>1&&score(hits[0])>score(hits[1]))?hoopsTeams[hits[0]]:null;
      };
      // "St. Thomas-Minnesota": the part after the hyphen locates the school,
      // it is not part of its name.
      if(!found)found=search(label)||(label.includes('-')?search(label.split('-')[0]):null);
      cache.set(label,found);return found;
    };
    (payload.matches||[]).forEach(m=>{
      const home=profileFor(m.home?.name),away=profileFor(m.away?.name);
      if(!home&&!away)return;
      m.advanced_metrics={...(home?{home}:{}),...(away?{away}:{})};
      m.advanced_metrics_meta={source:hoops.source||'Box scores and opponent-adjusted efficiency',
        generated_at:hoops.generated_through||null,shadow_only:true,production_weight:0,
        coverage:{season:hoops.season,season_role:hoops.season_role,factors_season:hoops.factors_season,teams:hoopsNames.length}};
    });
  }
  return payload;
}
/* The scorecard is the engine's, and it is generated.

   What was here before was eight games typed into matchday-cfb-snapshot.js on
   the day the site went college-only. That block sits outside the file's
   BEGIN/END GENERATED markers, so build_cfb_snapshot.py never touched it and
   nothing else ever wrote it: weeks later the page still showed the 29 August
   slate and called six of eight "model hits" for a model this site no longer
   publishes.

   The handoff carries the real one -- cards frozen an hour before kickoff and
   never rewritten -- so the page reads that instead.

   One rule travels with the data and is obeyed here rather than paraphrased:
   the hit rate is never rendered on its own. These cards are mostly heavy
   favourites, so a high hit rate is what the model already expected; the
   number that says whether it is any good is the distance between what it hit
   and what it expected to hit, and whether it beat the price. Expected sits
   beside actual in the same tile, and the engine's own caveat is printed
   underneath. */
function engineScorecard(){
  const all=(typeof MATCHDAY_ENGINE_SCORECARD!=='undefined')?MATCHDAY_ENGINE_SCORECARD:null;
  if(!all)return null;
  const key=(typeof currentSportKey==='function'?currentSportKey():'')||'';
  const sport=key?(all.sports||{})[key]:null;
  // `caveat` and `scope` sit on the document, not on the sport, because they
  // are the same sentences whichever board is loaded. Carried onto the sport
  // object so the renderer reads one shape.
  return sport?{...sport,caveat:all.caveat,scope:all.scope}:null;
}
// The engine's caveat is addressed partly to whoever renders it -- it names its
// own JSON fields. The warning is printed as written except for those
// identifiers, which are swapped for the words the page uses for the same
// numbers. Nothing is softened, dropped or reordered: a reader gets the same
// sentence, and the structural half of the instruction ("never render the hit
// rate on its own") is obeyed by the layout above rather than by editing it out.
const SCORECARD_FIELD_WORDS={
  hit_rate_pct:'the hit rate',
  expected_hit_rate_pct:'what it expected to hit',
  beat_market_pct:'how often it beat the price',
  calibration_gap_points:'the calibration gap',
};
function scorecardCaveat(text){
  let out=String(text||'');
  // Longest field name first: hit_rate_pct is a substring of
  // expected_hit_rate_pct, and replacing the short one first turns the long one
  // into "expected_the hit rate".
  Object.keys(SCORECARD_FIELD_WORDS).sort((a,b)=>b.length-a.length)
    .forEach(k=>{out=out.split(k).join(SCORECARD_FIELD_WORDS[k])});
  // The closing sentence is an instruction to whoever builds this page, not a
  // fact about the record, and the layout above already obeys it. It is dropped
  // from the reader's copy; nothing that describes the numbers is.
  return out.replace(/\s*Never render[^.]*\.\s*$/,'').trim();
}
// Scorecard. One anchor (the record), then three short sections. Explanation
// lives behind "Methodology" rather than as prose between the numbers.
function _scNum(v,d=1){const n=v==null?NaN:Number(v);return Number.isFinite(n)?n.toFixed(d):null;}
function _scPct(v){const n=v==null?NaN:Number(v);return Number.isFinite(n)?n.toFixed(1)+'%':'—';}
function _scGap(v,unit=' pts'){
  const n=v==null?NaN:Number(v);
  if(!Number.isFinite(n))return '<span class="scGap flat">—</span>';
  // Above expectation is not "good" and below is not "bad" -- a model that hits
  // exactly what it forecast is the calibrated one. Neutral colour, signed number.
  // The unit is its own small span so a big figure never wraps onto two lines.
  return `<span class="scGap">${n>0?'+':n<0?'−':''}${Math.abs(n).toFixed(1)}${unit?`<small class="scUnit">${unit.trim()}</small>`:''}</span>`;
}
function _scHead(label,hint,aside){
  // The hint is a tooltip on a ?, not a sentence under the heading.
  const help=hint?`<button type="button" class="metricHelp boardHelp scHelp" aria-label="${esc(hint)}" data-tip="${esc(hint)}">?</button>`:'';
  return `<div class="scHead"><div class="seclbl">${label}${help}</div>${aside?`<span class="scAside">${aside}</span>`:''}</div>`;
}
function _scStat(value,label,sub){
  return `<div class="scStat"><b>${value}</b><span>${label}</span>${sub?`<small>${sub}</small>`:''}</div>`;
}
/* Scorecard layout, on the same grid and panels as Research: numbered parts,
   titled panels sized by what they hold, and long lists behind View all.
   Every panel here is graded, so each carries the Graded label. */
/* A value on a scale with its 95% range and a reference mark: the same
   numbers the panel states, drawn so the range reads at a glance. */
function _scRange({value,ref,lo,hi,min,max,refLabel,leftLabel,rightLabel}){
  const pos=v=>Math.max(0,Math.min(100,(Number(v)-min)/(max-min)*100));
  const ok=value!=null&&Number.isFinite(Number(value));
  if(!ok)return '';
  const band=lo!=null&&hi!=null&&Number.isFinite(Number(lo))&&Number.isFinite(Number(hi))?`<i class="scRangeBand" style="left:${pos(lo)}%;width:${Math.max(1,pos(hi)-pos(lo))}%"></i>`:'';
  return `<div class="scRange"><div class="scRangeTrack">${band}`
    +(Number.isFinite(Number(ref))?`<i class="scRangeRef" title="${esc(refLabel)}" style="left:${pos(ref)}%"></i>`:'')
    +`<i class="scRangeDot" style="left:${pos(value)}%"></i></div>`
    +`<div class="scRangeAxis"><span>${leftLabel??min+'%'}</span><span>${rightLabel??max+'%'}</span></div></div>`;
}
function _scCompare(items){
  return `<div class="rsCompare">${items.map(([k,v,sub])=>`<div><span class="rsKicker">${k}</span><b>${v}</b>${sub?`<span>${sub}</span>`:''}</div>`).join('')}</div>`;
}
function _scBands(bands){
  if(!bands||!bands.length)return '';
  const n=bands.reduce((a,b)=>a+(Number(b.picks)||0),0);
  // Observed hit rates can fall anywhere on the 0–100% scale.
  const pos=v=>Math.max(0,Math.min(100,currentSportKey()==='ncaam'?Number(v):(Number(v)-50)*2));
  const rows=bands.map(b=>{
    const hit=Number(b.hit_rate_pct),exp=Number(b.expected_hit_rate_pct);
    const ok=Number.isFinite(hit)&&Number.isFinite(exp);
    return `<div class="scCalRow"><span class="scCalBand">${esc(b.band||'')}</span>`
      +`<span class="scCalTrack" aria-hidden="true">${ok?`<i class="scCalFill" style="width:${pos(hit)}%"></i><i class="scCalExp" style="left:${pos(exp)}%"></i>`:''}</span>`
      +`<span class="scCalNums"><b>${ok?Math.round(hit)+'%':'—'}</b> / ${ok?Math.round(exp)+'%':'—'}</span>`
      +`<span class="scCalGap">${_scGap(b.calibration_gap_points,'')}</span></div>`;
  }).join('');
  return `<section class="rsBlock rsSpan5">${rsTop('Calibration','graded',`${n} picks`)}`
    +`<div class="scCalKey"><span><i class="scCalFill"></i>Hit rate</span><span><i class="scCalExp"></i>Expected</span></div>`
    +`<div class="scCal">${rows}</div>`
    +`</section>`;
}
/* Picks that agreed with the market and picks that disagreed. The lift stat
   never renders without the record it earned taking that side: showing it
   alone would claim an edge the results do not support. */
/* Basketball locks often store no market price: the odds feed never listed
   the game (most small-conference games, and every game while its credits were
   spent), or listed it without a price an hour before tip-off. Those picks are
   in the record but in neither market row, so the rows cannot add up to it.
   The count is the record minus the priced picks, both already on the page. */
function _scUnpriced(vm,rec){
  if(currentSportKey()!=='ncaam')return null;
  const total=Number(rec?.picks);
  const priced=(Number(vm?.agreed_with_market?.picks)||0)+(Number(vm?.disagreed_with_market?.picks)||0);
  return Number.isFinite(total)&&total>priced?{priced,total,missing:total-priced}:null;
}
function _scMarket(vm,c,rec){
  const unpriced=_scUnpriced(vm,rec);
  const d=c&&c.available!==false?c.outright_disagreements:null;
  const lift=c?.underdog_lift_points;
  const stats=(d&&d.picks&&lift!=null)
    ? _scCompare([['Underdog lean',`${lift>0?'+':''}${esc(lift)} pts`,`${esc(c.contested_underdogs??'—')} selections`],
        ['Avg. price gap',`${esc(c.mean_divergence_points??'—')} pts`,'priced selections only'],
        ['Model underdogs',`${esc(d.wins)}–${esc(d.losses)}`,'record vs market'],
        ...(Number.isFinite(Number(vm?.disagreement_share_pct))?[['Different side',`${Number(vm.disagreement_share_pct).toFixed(1)}%`,'of priced picks']]:[])])
    : '';
  const pairs=[['Agreed',vm?.agreed_with_market],['Disagreed',vm?.disagreed_with_market]]
    .filter(([,b])=>b&&b.picks>0&&b.hit_rate_pct!=null&&Number.isFinite(Number(b.hit_rate_pct)));
  if(!stats&&!pairs.length)return '';
  // Agreed vs disagreed as bars: hit rate filled, expected as a tick. The
  // same numbers the table held, drawn so the gap between the two reads first.
  const rows=pairs.map(([label,b])=>{
    const ci=Array.isArray(b.confidence_interval_pct)?b.confidence_interval_pct:null;
    const hit=Number(b.hit_rate_pct),exp=Number(b.expected_hit_rate_pct);
    return `<div class="scVs"><div class="scVsHead"><b>${label} with the market</b><span>${esc(b.wins??'—')}–${esc(b.losses??'—')} · ${esc(b.picks??'—')} picks</span></div>`
      +`<div class="scVsBar"><i class="scVsTrack"><b style="width:${Math.max(0,Math.min(100,hit))}%"></b>${Number.isFinite(exp)?`<em style="left:${Math.max(0,Math.min(100,exp))}%"></em>`:''}</i>`
      +`<span class="scVsNum"${ci?` title="95% CI ${_scNum(ci[0])}–${_scNum(ci[1])}%"`:''}><b>${_scPct(hit)}</b><small>hit · ${_scPct(exp)} expected</small></span>`
      +`<span class="scVsGap">${_scGap(b.calibration_gap_points,'')}</span></div></div>`;
  }).join('');
  const share=Number(vm?.disagreement_share_pct);
  const aside=unpriced?`<span title="${unpriced.missing} graded picks had no market price when the card locked. They count in the model record, not in these rows.">Priced at lock · ${unpriced.priced} of ${unpriced.total} picks</span>`:'';
  return `<section class="rsBlock rsSpan12 scMarketBlock">${rsTop('Against the market','graded',aside)}`
    +`<div class="rsSplit"><div class="rsSplitMain">${stats}`
    +`</div>`
    +(rows?`<div class="rsSplitSide">${rows}<div class="scRangeKey"><span><i class="scKeyFill"></i>Hit rate</span><span><i class="scKeyRef"></i>Expected</span></div></div>`:'')
    +`</div></section>`;
}
/* Did the market come around: on graded games only, how the market's price for
   the picked side moved between the first quote after the forecast was made and
   the last before kickoff (line_movement.py). Moving toward the model's number
   is evidence it knew something early. A look back for grading the model, never
   shown for an upcoming game, and no odds formats, stakes or returns. */
function lineMovement(){
  const all=(typeof MATCHDAY_LINE_MOVEMENT!=='undefined')?MATCHDAY_LINE_MOVEMENT:null;
  const m=all&&all[currentSportKey()];
  return m&&m.available&&m.all&&Number(m.all.games)>0?m:null;
}
function _scMovement(m){
  if(!m)return '';
  const a=m.all,far=m.far_apart,ci=Array.isArray(a.confidence_interval_points)?a.confidence_interval_points:null;
  const pts=v=>{const n=Number(v);return Number.isFinite(n)?n.toFixed(1):null};
  const reach=Math.max(2,...[a.mean_points,ci?.[0],ci?.[1]].map(v=>Math.ceil(Math.abs(Number(v)||0)+.5)));
  const stats=_scCompare([
    ['Toward Matchday',_scPct(a.toward_pct),`${esc(a.toward)} of ${esc(a.games)} games`],
    ['Away from it',_scPct(a.away_pct),`${esc(a.away)} games · ${esc(a.unchanged)} unchanged`],
    ['Average move',_scGap(a.mean_points),'toward Matchday'],
    ...(far&&Number(far.games)>0?[[`${esc(m.far_apart_points)}+ pts apart`,_scGap(far.mean_points),`${esc(far.games)} games`]]:[])]);
  const range=_scRange({value:a.mean_points,ref:0,lo:ci?.[0],hi:ci?.[1],min:-reach,max:reach,refLabel:'No movement',
    leftLabel:`← Moved away ${reach} pts`,rightLabel:`Moved toward ${reach} pts →`});
  // Each group as one bar: toward Matchday, no move, away from it.
  const split=(label,g)=>{
    const n=Number(g?.games)||0;if(!n)return '';
    const w=k=>(Number(g[k])||0)/n*100;
    return `<div class="scVs"><div class="scVsHead"><b>${label}</b><span>${esc(g.toward)} toward · ${esc(g.unchanged)} no move · ${esc(g.away)} away</span></div>`
      +`<div class="scMoveBar" role="img" aria-label="${esc(g.toward)} toward Matchday, ${esc(g.unchanged)} no move, ${esc(g.away)} away, of ${n} games">`
      +`<i class="scMoveToward" style="width:${w('toward')}%"></i><i class="scMoveFlat" style="width:${w('unchanged')}%"></i><i class="scMoveAway" style="width:${w('away')}%"></i></div></div>`;
  };
  const bars=split('All graded games',a)+(far&&Number(far.games)>0?split(`${esc(m.far_apart_points)}+ pts apart at the start`,far):'');
  return `<section class="rsBlock rsSpan12 scMarketBlock scMoveBlock">${rsTop('Did the market come around?','graded',`${esc(a.games)} graded games`)}`
    +`<div class="rsSplit"><div class="rsSplitMain">${stats}</div>`
    +`<div class="rsSplitSide">${bars}${range}<div class="scRangeKey"><span><i class="scKeyDot"></i>Average move</span><span><i class="scKeyRef"></i>No movement</span>${ci?'<span><i class="scKeyBand"></i>95% range</span>':''}`
    +`<a class="scMoveLegal" href="legal.html#not-gambling-advice">Not betting advice</a></div></div></div></section>`;
}
/* Scorecard redesign (owner, 2026-12-16): four headline cards, the weeks as
   bars, calibration beside them, then the latest picks and the market. Every
   card that shows a hit rate shows what was expected beside it. */
function _scHeroCard(label,value,sub,tone){
  return `<div class="scHeroCard"><span class="rsKicker">${label}</span><strong class="scHeroVal${tone?' '+tone:''}">${value}</strong>${sub?`<small>${sub}</small>`:''}</div>`;
}
function _scHero(rec,vm,bands){
  const ci=Array.isArray(rec.confidence_interval_pct)?rec.confidence_interval_pct:null;
  const dis=vm?.disagreed_with_market,close=(bands||[]).find(b=>Number(b.picks)>0);
  const cards=[
    _scHeroCard('Season record',`${esc(rec.wins??'—')}–${esc(rec.losses??'—')}`,`<b class="rsWin">${_scPct(rec.hit_rate_pct)}</b> right · expected ${_scPct(rec.expected_hit_rate_pct)}`),
    _scHeroCard('Graded picks',esc(Number(rec.picks||0).toLocaleString(uiLocale())),ci?`95% range ${_scNum(ci[0])}–${_scNum(ci[1])}% right`:'locked an hour before kickoff'),
    dis&&Number(dis.picks)>0?_scHeroCard('When we disagreed',`${esc(dis.wins)}–${esc(dis.losses)}`,`with the market · ${_scPct(dis.hit_rate_pct)} right, ${_scPct(dis.expected_hit_rate_pct)} expected`):'',
    close?_scHeroCard(`Close calls · ${esc(close.band)}`,_scPct(close.hit_rate_pct),`right of ${esc(close.picks)} picks · expected ${_scPct(close.expected_hit_rate_pct)}`):'',
  ].filter(Boolean);
  return `<div class="scHero" style="--n:${cards.length}">${cards.join('')}</div>`;
}
// Week by week from the graded picks the page holds (Monday-start weeks). The
// game day is the US one, as on Home: read in UTC, Sunday night's last six games
// became a week of their own at 100% (owner, 2026-12-22). A week shows once it is over.
function _scWeeks(rows){
  const graded=(rows||[]).filter(r=>['win','loss'].includes(String(r.result||'').toLowerCase())&&r.starts_at);
  const weeks=new Map();
  const monday=day=>{const d=new Date(day+'T12:00:00Z');if(isNaN(d))return '';d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)};
  const now=monday(centralDayKey(Date.now()));
  for(const r of graded){
    const at=String(r.starts_at),ms=Date.parse(at);
    const k=monday(at.length>10&&Number.isFinite(ms)?centralDayKey(ms):at.slice(0,10));if(!k||(now&&k>=now))continue;
    const w=weeks.get(k)||{n:0,won:0,exp:0};w.n++;w.exp+=Number(r.probability_pct)||0;if(String(r.result).toLowerCase()==='win')w.won++;weeks.set(k,w);
  }
  const list=[...weeks].sort((a,b)=>a[0]<b[0]?-1:1).filter(([,w])=>w.n>=3).slice(-8);
  if(list.length<2)return '';
  // Bars start at 40%, so week-to-week change reads (every week sits 70-90%).
  const h=v=>Math.max(2,Math.min(100,(v-40)/60*100)).toFixed(1);
  const bars=list.map(([k,w])=>{const hit=100*w.won/w.n,exp=w.exp/w.n;
    const day=new Date(k+'T12:00:00Z').toLocaleDateString(uiLocale(),{month:'short',day:'numeric',timeZone:'UTC'});
    return `<div class="scWeek" title="Week of ${esc(day)}: ${w.won}–${w.n-w.won}, ${hit.toFixed(1)}% right, ${exp.toFixed(1)}% expected">`
      +`<b>${Math.round(hit)}%</b><span class="scWeekTrack"><i style="height:${h(hit)}%"></i><em style="bottom:${h(exp)}%"></em></span><small>${esc(day)}</small></div>`}).join('');
  return `<section class="rsBlock rsSpan7">${rsTop('Week by week','graded',`last ${list.length} weeks`)}<div class="scWeeks">${bars}</div>`
    +`<div class="scRangeKey"><span><i class="scKeyFill"></i>Right</span><span><i class="scKeyRef"></i>Expected</span><span>Scale starts at 40%</span></div></section>`;
}
function _scTeamLine(name,score,won,prefix,plain){
  const short=!plain&&typeof rsShortName==='function'?rsShortName(name):name;
  return `<div class="scTeam${won?' won':''}" title="${esc(name)}" style="--line-c:${teamLineColour(name)}">`
    +`<span>${prefix?`<em>${prefix}</em> `:''}${esc(short)}</span><b>${esc(score??'')}</b></div>`;
}
// A finished game in the Games tab: the Scorecard's own result card, with
// Matchday's locked pick under it when there was one.
function resultCardHTML(m){
  const hs=Number(m.score?.home),as=Number(m.score?.away),bb=bbLockedPickFor(m);
  const side=bb?(bbNameMatches(bb.selection,m.home?.name)?'h':bbNameMatches(bb.selection,m.away?.name)?'a':null):null;
  const won=side&&hs!==as?(side==='h')===(hs>as):null,p=Number(bb?.probability_pct);
  // Most fixture names are the school alone; only a full rated name ("LSU
  // Tigers") has a nickname to drop, or "William & Mary" reads "William &".
  const plain=t=>teamKey(teamRatedRow(t?.name,m._comp)?.name||'')!==teamKey(t?.name);
  const special=/^(regular|week \d+)$/i.test(String(m.stage||'').trim())?'':m.stage;
  const note=won==null?esc(special||new Date(m.kickoff).toLocaleDateString(uiLocale(),{weekday:'short',month:'short',day:'numeric'}))
    :`Pick · ${esc(rsShortName(bb.selection))}${Number.isFinite(p)?` ${modelPctLabel(p)}`:''}`;
  return `<article class="card resCard scGame${won==null?'':won?' hit':' miss'}${isFavoriteMatch(m)?' favCard':''}" data-id="${esc(m.id)}"><div class="head" onclick="openMatchModal(this.closest('article').dataset.id)">`
    +_scTeamLine(m.away?.name||'Away',m.score?.away,as>hs,'',plain(m.away))+_scTeamLine(m.home?.name||'Home',m.score?.home,hs>as,m.neutral===true?'vs':'at',plain(m.home))
    +`<div class="scGamePick"><span>${note}</span><button type="button" class="wstar${isFavoriteMatch(m)?' on':''}" onclick="event.stopPropagation();gameStarMenu(this,this.closest('article').dataset.id)" aria-label="Follow a team in this game" title="Follow a team">&#9733;</button><b>${won==null?'Final':won?'✓ Won':'✗ Lost'}</b></div></div></article>`;
}
function _scRecent(rows){
  const graded=(rows||[]).filter(r=>['win','loss'].includes(String(r.result||'').toLowerCase()));
  if(!graded.length)return '';
  // The latest 50, eight shown first (owner, 2026-12-16: "the recent 50").
  const list=graded.slice(0,50);
  return `<section class="rsBlock rsSpan12 rsExpandable">${rsTop('Recent results','graded','Newest first')}<ul class="scGames scGamesWide">`
    +list.map((r,i)=>{
      const won=String(r.result||'').toLowerCase()==='win';
      const p=Number(r.probability_pct);
      const [away,home]=String(r.event_name||'').split(' at ');
      // Scores are published home–away.
      const [hs,as]=String(r.score||'').split(/[–-]/).map(s=>s.trim());
      const hn=Number(hs),an=Number(as);
      const teams=home
        ? _scTeamLine(away,as,an>hn)+_scTeamLine(home,hs,hn>an,'at')
        : `<div class="scTeam"><span>${esc(r.event_name||'')}</span><b>${esc(r.score||'')}</b></div>`;
      return `<li class="scGame ${won?'hit':'miss'}${i>=8?' rsExtra':''}">${teams}`
        +`<div class="scGamePick"><span>Pick · ${esc(typeof rsShortName==='function'?rsShortName(r.selection):(r.selection||''))}${Number.isFinite(p)?` ${modelPctLabel(p)}`:''}</span>`
        +`<b>${won?'✓ Won':'✗ Lost'}</b></div>${gameOpenHTML({away,home,kickoff:r.starts_at,comp:r.sport,score:r.score})}</li>`;
    }).join('')+`</ul>`
    +(list.length>8?rsMoreBtn(list.length,'View all','Recent results'):'')+`</section>`;
}
/* The games the record leaves out (FCS, non-Division I) and how they went,
   misses included. Null until the engine's own record says it leaves them out,
   so no page can state the rule before the numbers follow it (Build 1234E). */
function leftOutOfRecord(sport){
  const all=(typeof MATCHDAY_ENGINE_SCORECARD!=='undefined')?MATCHDAY_ENGINE_SCORECARD:null;
  const card=all?.sports?.[String(sport||'').toLowerCase()],x=card?.excluded;
  if(card?.totals?.lower_division_games_not_counted==null||!x||![x.games,x.graded,x.wins,x.losses].every(Number.isInteger))return null;
  return x;
}
function _scLeftOut(){
  const hoops=String(DATA.comp_key||'').toLowerCase()==='ncaam',x=leftOutOfRecord(DATA.comp_key);
  if(!x)return ` The record includes ${hoops?'many games against teams outside Division I':'some games against FCS teams'}, which are usually easy wins.`;
  return ` ${hoops?'Games against teams outside Division I':'Games against FCS teams'} are left out of the record`
    +(x.graded?`: ${x.games} so far, and the model went ${x.wins}–${x.losses} on ${x.graded===x.games?'them':`the ${x.graded} graded`}.`:'.');
}
function renderScore(){
  const host=$('#view-score'),sc=engineScorecard();
  if(!sc||sc.available===false||sc.record?.picks===0){
    // The engine states its own reason ("no locked cards stored for ncaam"),
    // which is the honest one -- but it is a field value, not a sentence.
    const why=String(sc?.record?.picks===0?'No graded picks for this sport yet':sc?.reason||'no graded record for this sport yet');
    host.innerHTML=`<div class="vhead">Scorecard</div><div class="empty">`
      +`<b>${esc(why.charAt(0).toUpperCase()+why.slice(1).replace(/\.$/,''))}.</b> `
      +`Cards freeze an hour before kickoff and are graded once the game is final.</div>`;
    return;
  }
  const rec=sc.record||{},totals=sc.totals||{},vm=sc.versus_market||{},scope=sc.scope||{};
  const priced=Number(vm.graded_priced_selections);
  // Beating the price is a pairwise comparison, so its baseline is a coin flip
  // at 50%. The interval settles it: straddling 50 means "not yet separable".
  const bm=vm.beat_market||null;
  const bmCi=bm&&Array.isArray(bm.confidence_interval_pct)?bm.confidence_interval_pct:null;
  const straddles=bmCi&&Number(bmCi[0])<50&&Number(bmCi[1])>50;
  const pending=Number(totals.awaiting_result)||0;
  const unpriced=_scUnpriced(vm,rec);
  // Two fixed columns, not CSS columns: flowed text split wherever it
  // balanced, so a column could open on an unlabelled paragraph.
  const method=`<details class="scMethod"><summary>Methodology <span aria-hidden="true">ⓘ</span></summary><div class="scMethodGrid"><div class="scMethodCol">`
    +`<p><b>Locking.</b> Forecasts are published about once a week, and most stay the same until the game. The model can run a game again closer to kickoff. Its last forecast at least 60 minutes before, and the market price then, are recorded and never changed. Only verified final results are graded. A final recorded wrong is corrected, and the correction is recorded.</p>`
    +(unpriced?`<p><b>Missing prices.</b> A basketball card sometimes locks without a market price: the odds feed did not list the game, or had no price for it an hour before tip-off. ${unpriced.missing} of ${unpriced.total} graded picks have none. They count in the model record but not in Against the price or Against the market.</p>`:'')
    +`<p><b>Model record</b> is wins over graded picks. <b>Expected</b> is the average probability the model gave its picks; the gap between the two is calibration.</p>`
    +`<p><b>Against the price</b> is how often the model's probability beat the locked market price${Number.isFinite(priced)?` across ${priced} priced selections`:''}${bm&&bm.wins!=null?` <span class="nowrap">(${bm.wins}–${bm.losses}${bm.ties?`, ${bm.ties} tied`:''})</span>`:''}. Two forecasters on the same games are a coin flip at 50%.${vm.basis?` Price: ${esc(vm.basis)}.`:''}</p>`
    +(lineMovement()?`<p><b>Did the market come around</b> looks back at graded games only. For the side the model picked, it compares the market's win chance at the first price recorded after the forecast was made with the last price before kickoff, from one source per game. A move toward the model's number means the market later agreed more with it. Moves before the forecast existed are not counted. It grades the model; it is not a betting record or advice (<a href="legal.html#not-gambling-advice">Terms &amp; Privacy</a>). Median time between the two prices: ${esc(lineMovement().median_hours_tracked??'—')} hours.</p>`:'')
    +`<p><b>Intervals</b> are 95% confidence intervals; small samples move the point estimate a long way.</p>`
    +`<p><b>Sample.</b> ${esc(totals.graded_selections??'—')} graded selections across ${esc(totals.locked_events??'—')} locked cards; a card can carry more than one selection.${_scLeftOut()}${pending?` ${pending} await a final score.`:''}</p>`
    +`</div><div class="scMethodCol">`
    +(sc.caveat?`<p><b>Hit rate.</b> ${esc(scorecardCaveat(sc.caveat))}</p>`:'')
    +(scope.winner_note?`<p><b>It predicts ${esc(scope.predicts||'who wins')}.</b> ${esc(scope.winner_note)}</p>`:'')
    +(scope.spread_note?`<p><b>It does not predict ${esc(scope.does_not_predict||'the spread')}.</b> ${esc(scope.spread_note)}</p>`:'')
    +(TEAM_PAGE_PATHS[String(DATA.comp_key||'').toLowerCase()]?`<p><b>Download.</b> <a class="tpPageLink" href="/${TEAM_PAGE_PATHS[String(DATA.comp_key||'').toLowerCase()]}/data/">Every graded pick and the ratings as CSV <span aria-hidden="true">→</span></a></p>`:'')
    +`</div></div></details>`;
  const reportable=sc.reportable===false
    ? `<div class="banner" style="margin-bottom:14px"><b>Not yet a reportable record.</b> `
      +`Fewer than ${esc(sc.minimum_picks_to_read??'the minimum')} graded picks, so the rate below is not a measurement yet.</div>`
    : '';
  const price=`<section class="rsBlock rsSpan12 scPriceBlock">${rsTop('Against the price','graded',Number.isFinite(priced)?`${priced} priced selections`:'')}`
    +_scCompare([['Actual',_scPct(vm.beat_market_pct)],['Expected',bm?_scPct(bm.expected_hit_rate_pct):'50.0%'],['Difference',bm?_scGap(bm.calibration_gap_points):'—']])
    +_scRange({value:vm.beat_market_pct,ref:50,lo:bmCi?.[0],hi:bmCi?.[1],min:0,max:100,refLabel:'Coin flip',leftLabel:'← Market better',rightLabel:'Matchday better →'})
    +`<div class="scRangeKey"><span><i class="scKeyDot"></i>Beat the price</span><span><i class="scKeyRef"></i>Coin flip</span>${bmCi?'<span><i class="scKeyBand"></i>95% range</span>':''}</div>`
    +`</section>`;
  const grid=(...cells)=>{const c=cells.filter(Boolean);return c.length?`<div class="rsRow">${c.join('')}</div>`:''};
  const part=typeof rsPart==='function'?rsPart:(n,l,b)=>b;
  // Redesign (owner, 2026-12-16): headline cards first, then the season's
  // shape, then the record and the market. Methodology sits under the page title, as
  // on the other tabs (owner, 2026-12-22).
  host.innerHTML=`<div class="vhead">Scorecard</div>`+method+reportable
    +`<section class="collegeResearch scorecardPage">`
    +_scHero(rec,vm,sc.by_confidence)
    +part('01','The season',grid(_scWeeks(sc.recent||[]),_scBands(sc.by_confidence)))
    +part('02','The record',grid(price)+grid(_scRecent(sc.recent||[])))
    +part('03','Against the market',grid(_scMarket(vm,sc.conviction,rec))+grid(_scMovement(lineMovement())))
    +`</section>`;
}
function highlightFavoriteRows(){if(!favoriteTeam())return;document.querySelectorAll('.gtable .gteam').forEach(cell=>{if(teamKey(cell.dataset.team||cell.textContent).includes(teamKey(favoriteTeam())))cell.closest('tr')?.classList.add('favoriteTeamRow')})}
/* Page titles stand alone (owner, 2026-12-23: "why are the subheaders there").
   A tag beside a title is only for a fact, such as a count or a date, and the
   page that has one writes it itself. */
const PLAIN_HEADS=new Set(['news','learn','score','standings','groups','results','talk','lounge','community','players','profile','insights','customize']);
function tagPageHead(){
  const view=document.getElementById('view-'+VIEW),head=view?.querySelector('.vhead');
  // The page's name and its section labels are headings to a screen reader.
  if(head){head.setAttribute('role','heading');head.setAttribute('aria-level','1')}
  view?.querySelectorAll('.groupHead').forEach(h=>{h.setAttribute('role','heading');h.setAttribute('aria-level','2')});
  if(head&&PLAIN_HEADS.has(VIEW))head.classList.add('pageHead');
}
// A tab switch used to rebuild the view it opened from scratch every time --
// Rankings and Research are thousands of nodes -- even when nothing it shows
// had changed since the visitor last looked. Each view's last render is
// stamped; setView() reuses the existing DOM while the stamp still holds.
// Any other caller of renderCurrent() (data load, settings, language,
// watchlist...), any write to browser storage and any account change bumps
// VIEW_EPOCH, which invalidates every stamp, so a reused view is never behind
// its inputs.
// The age limit bounds relative labels ("in 2h", "updated 5m ago"): one
// minute for the views that count down to kickoff, ten for Research, the
// tables and the bracket, which change only with their data.
let VIEW_EPOCH=0;const VIEW_STAMPS=Object.create(null);
const VIEW_REUSE_MS={groups:600000,standings:600000,bracket:600000,score:600000,results:600000,learn:600000,news:600000};
const VIEW_REUSE_DEFAULT_MS=60000;
// The Teams list holds nothing that ages; one team's page counts down to its
// next game.
function viewReuseMs(v){return v==='teams'&&!window.TEAM_SLUG?600000:VIEW_REUSE_MS[v]||VIEW_REUSE_DEFAULT_MS}
function invalidateViewStamps(){VIEW_EPOCH++}
// For data only the named views show. Pick 'Em's and Talk's replies used to
// expire every view, so one visit to either rebuilt each tab opened after it.
function expireViews(...views){views.forEach(v=>{if(VIEW_STAMPS[v])VIEW_STAMPS[v].epoch=-1})}
// A game leaves the Games board when it kicks off, so a board built before a
// kickoff that has since passed is never shown again.
function kickoffSince(at){
  if(!at)return true;const now=Date.now();
  return (DATA.matches||[]).some(m=>{const k=kickMs(m);return k>at&&k<=now});
}
function viewIsReusable(v){
  if(v==='pending'||(v==='matches'&&kickoffSince(VIEW_STAMPS[v]?.at)))return false;
  const stamp=VIEW_STAMPS[v],host=document.getElementById('view-'+v);
  return !!(stamp&&host&&host.firstChild&&stamp.epoch===VIEW_EPOCH&&stamp.data===DATA&&stamp.lang===LANG&&stamp.sport===DATA_FILE&&Date.now()-stamp.at<viewReuseMs(v));
}
function renderViewChrome(){renderWelcome();highlightFavoriteRows();applyStaticI18n();tagPageHead()}
const VIEW_RENDERERS={page:()=>{},home:()=>renderHome(),reactions:()=>window.renderReactions(),matches:()=>renderMatches(),pending:()=>renderPending(),results:()=>renderResults(),groups:()=>renderStandings(),standings:()=>renderStandings(),bracket:()=>renderBracket(),score:()=>renderScore(),news:()=>renderNews(),learn:()=>window.renderLearn?.(),talk:()=>window.renderTalk?.(),lounge:()=>renderLounge(),watch:()=>renderWatch(),community:()=>renderCommunity(),players:()=>renderPlayers(),profile:()=>renderProfile(),workshop:()=>window.renderWorkshop?.()};
// The Lounge is a page of its own weight, so its script and styles are fetched
// on the first visit and never by any other page. Its picture stops drawing
// when it leaves the screen; setView() wakes it again.
let LOUNGE_LOADING=false;
function renderLounge(){
  const host=document.getElementById('view-lounge');if(!host)return;
  if(window.MatchdayLounge)return window.MatchdayLounge.open(host);
  if(LOUNGE_LOADING)return;LOUNGE_LOADING=true;
  host.innerHTML='<div class="empty">Loading…</div>';
  const css=document.createElement('link'),js=document.createElement('script');
  css.rel='stylesheet';css.href=matchdayAsset('lounge.css');js.src=matchdayAsset('app-lounge.js');
  const css2=css.cloneNode(),js2=document.createElement('script');css2.href=matchdayAsset('lounge-play.css');js2.src=matchdayAsset('lounge-play.js');
  const ready=file=>new Promise((ok,no)=>{file.onload=ok;file.onerror=no;document.head.appendChild(file)});
  Promise.all([ready(css),ready(css2),ready(js2)]).then(()=>ready(js)).then(()=>{if(VIEW==='lounge')window.MatchdayLounge.open(host);else delete VIEW_STAMPS.lounge})
    .catch(()=>{css.remove();js.remove();host.innerHTML='<div class="empty">The Lounge could not load.<br><button type="button" class="gamesTextLink" onclick="renderLounge()">Try again</button></div>'})
    .finally(()=>{LOUNGE_LOADING=false});
}
// The Watch Party, one game followed with other fans, is loaded the same way.
let WATCH_LOADING=false;
function renderWatch(){
  const host=document.getElementById('view-watch');if(!host)return;
  if(window.MatchdayWatch)return window.MatchdayWatch.open(host);
  if(WATCH_LOADING)return;WATCH_LOADING=true;
  host.innerHTML='<div class="empty">Loading…</div>';
  const css=document.createElement('link'),js=document.createElement('script');
  css.rel='stylesheet';css.href=matchdayAsset('watch.css');js.src=matchdayAsset('app-watch.js');
  const ready=file=>new Promise((ok,no)=>{file.onload=ok;file.onerror=no;document.head.appendChild(file)});
  Promise.all([ready(css),ready(js)]).then(()=>{if(VIEW==='watch')window.MatchdayWatch.open(host);else delete VIEW_STAMPS.watch})
    .catch(()=>{css.remove();js.remove();host.innerHTML='<div class="empty">The Watch Party could not load.<br><button type="button" class="gamesTextLink" onclick="renderWatch()">Try again</button></div>'})
    .finally(()=>{WATCH_LOADING=false});
}
function stampView(v){const stamp={epoch:VIEW_EPOCH,data:DATA,lang:LANG,sport:DATA_FILE,at:Date.now()};VIEW_STAMPS[v]=stamp;
  // renderGroups() builds Rankings and Conference standings together (it moves
  // the conference tables into #view-standings), so either visit builds both.
  if(v==='groups'||v==='standings'){VIEW_STAMPS.groups=stamp;VIEW_STAMPS.standings=stamp}}
function paintCurrentView(){captureSignalsIfFresh();(VIEW_RENDERERS[VIEW]||VIEW_RENDERERS.home)();stampView(VIEW);renderViewChrome();scheduleViewPrerender()}
function renderCurrent(){invalidateViewStamps();paintCurrentView()}
// State one view changes and another shows -- favourites, the watchlist,
// Pick 'Em picks and the Beat the Model record, settings, the language, the
// signed-in handle -- is all kept in browser storage, so a write there is what
// invalidates the other views. Every click used to, which meant opening a
// match card or a filter on one tab made the next switch rebuild every view.
// In-memory state a click changes (the Games filter, page sizes, the Research
// source/category toggle, Pick 'Em's show-all) belongs to the view it is
// clicked in, and that view re-renders itself.
// A write that stores what is already there changes nothing on any view.
try{for(const method of ['setItem','removeItem','clear']){const original=Storage.prototype[method];Storage.prototype[method]=function(...args){
  let same=false;try{same=method!=='clear'&&this.getItem(args[0])===(method==='setItem'?String(args[1]):null)}catch(e){}
  // No view shows the browser's own id, made on the first visit to Talk.
  if(!same&&!(method==='setItem'&&args[0]==='matchday.device'))invalidateViewStamps();return original.apply(this,args)}}}catch(e){}
function renderStrip(){const M=DATA.matches||[],next=M.filter(isVisibleUpcoming).sort((a,b)=>(a.kickoff||'').localeCompare(b.kickoff||''))[0];const parts=[];
const isSample=(DATA.source_note||'').toLowerCase().includes('sample');
const freshness=DATA.source_freshness||{},fallback=freshness.state==='fallback';
const syncedAt=typeof MATCHDAY_ENGINE_GENERATED_AT!=='undefined'?MATCHDAY_ENGINE_GENERATED_AT:'';
if(isSample)parts.push(`<span class="ls-badge sample">${t("sample data")}</span>`);
btmGrade(); // settles any of the fan's picks whose game has finished
if(next)parts.push(`<span class="ls-next ls-clickable" data-mid="${esc(next.id)}" onclick="openMatchModal(this.dataset.mid)" role="button" tabindex="0" title="Open expanded view">Next · <b>${esc(next.home.code)} v ${esc(next.away.code)}</b> ${kickIn(next.kickoff)}</span>`);else parts.push(`<span class="ls-next">No upcoming fixtures</span>`);parts.push(`<span class="ls-upd">${fallback&&syncedAt?`Predictions synced ${ago(syncedAt)}<span class="ls-extra"> · </span>`:fallback?`<b class="stale">data source ${ago(freshness.last_successful_at||DATA.updated)}</b><span class="ls-extra"> · </span>`:(()=>{try{const a=(Date.now()-new Date(DATA.updated))/60000;if(a>360)return `<b class="stale">data ${ago(DATA.updated)}</b><span class="ls-extra"> · </span>`;}catch(e){}return 'Updated '+ago(DATA.updated)+'<span class="ls-extra"> · </span>';})()}<span class="ls-extra">${t("Scorecard & Research update Sundays")} · ${t("independent · built for fans")} · <b style="color:var(--signal)">build ${currentBuild()}</b></span></span>`);$('#strip').innerHTML=parts.join('')}
/* removed duplicate (diverseNews) */
/* removed duplicate (renderInsight) */
const VIEW_PUBLIC_NAMES={home:'home',matches:'games',groups:'rankings',news:'research',players:'fans'};
// What is picked on a page travels in its address, so a shared link, a reload
// or Back opens the same view (1233A). Only a choice that differs from the
// page's own start is written, and an address is read against the real choices.
const LINK_KEYS=['filter','conf','tab','lesson','board','sort'];
const linkConf=p=>String(p.get('conf')||'').slice(0,60),linkOne=(v,list,other)=>list.includes(v)?v:other;
const LINK_VIEWS={
  matches:{get:()=>({filter:GAME_FILTER.kind==='all'?'':GAME_FILTER.kind,conf:GAME_FILTER.conf}),
    set:p=>{GAME_FILTER={kind:linkOne(p.get('filter'),['top25','ranked','conf','nonconf'],'all'),conf:linkConf(p)}}},
  news:{get:()=>({tab:RS_TOPIC===RS_TOPICS[0][0]?'':RS_TOPIC,filter:rsTeamFilterValue()==='all'?'':rsTeamFilterValue()}),
    set:p=>{RS_TOPIC=linkOne(p.get('tab'),RS_TOPICS.map(t=>t[0]),RS_TOPICS[0][0]);rsTeamFilterFrom(p.get('filter'))}},
  groups:{get:()=>({filter:powerFilterValue()==='all'?'':powerFilterValue()}),
    set:p=>{const v=String(p.get('filter')||'');POWER_FILTER={sport:currentSportKey(),v:teamFilterReal(v)?v:'all'}}},
  standings:{get:()=>({conf:STANDINGS_FILTER.conf}),set:p=>{STANDINGS_FILTER.conf=linkConf(p)}},
  teams:{get:()=>window.TEAM_SLUG?{}:{conf:TEAM_LIST.conf,sort:TEAM_LIST.sort==='rank'?'rank':''},
    set:p=>{if(!window.TEAM_SLUG)Object.assign(TEAM_LIST,{conf:linkConf(p),sort:p.get('sort')==='rank'?'rank':'az'})}},
  // Saved topics are the reader's own, so that list is never put in a link.
  talk:{get:()=>({board:['all','saved'].includes(TALK_BOARD)?'':TALK_BOARD,sort:TALK_SORT==='active'?'':TALK_SORT,show:TALK_SHOW==='all'?'':TALK_SHOW}),
    set:p=>{TALK_BOARD=linkOne(p.get('board'),Object.keys(TALK_BOARD_LABELS),'all');TALK_SORT=linkOne(p.get('sort'),['popular','new'],'active');TALK_SHOW=linkOne(p.get('show')||p.get('sort'),['fans','open'],'all')}},
  learn:{get:()=>window.__learnLink?.get()||{},set:p=>window.__learnLink?.set(p)},
};
function linkState(v){try{return LINK_VIEWS[v]?.get()||{}}catch(e){return {}}}
function applyLinkState(v,params){
  const link=LINK_VIEWS[v];if(!link)return;
  const before=JSON.stringify(linkState(v));try{link.set(params)}catch(e){return}
  if(JSON.stringify(linkState(v))===before)return;
  delete VIEW_STAMPS[v];if(v==='standings')delete VIEW_STAMPS.groups;if(v==='groups')delete VIEW_STAMPS.standings;
}
// A choice made inside a page updates the address in place, so Back leaves the page.
function linkView(){
  const here=pageParams(),want=linkState(VIEW);
  if(!VIEW_LOCATION_PENDING&&LINK_KEYS.some(k=>(here.get(k)||'')!==(want[k]||'')))queueViewLocation(VIEW,'replace');
}
function syncViewLocation(v,mode='push'){
  if(!window.history?.pushState)return;
  const url=new URL(window.location.href),here=pageParams(),publicName=VIEW_PUBLIC_NAMES[safeView(v)]||safeView(v),sport=currentSportKey();
  // One team in the Teams view has an address of its own (app-teams.js).
  const team=safeView(v)==='teams'?(window.TEAM_SLUG||''):'';
  // So does one player's profile (app-profile.js); your own has none.
  const pid=safeView(v)==='profile'&&typeof PROFILE_PID!=='undefined'?PROFILE_PID:'';
  const game=safeView(v)==='watch'?WATCH_GAME:'',link=linkState(safeView(v));
  if(here.get('view')===publicName&&here.get('sport')===sport&&(here.get('team')||'')===team&&(here.get('p')||'')===pid&&(here.get('game')||'')===game&&LINK_KEYS.every(k=>(here.get(k)||'')===(link[k]||'')))return;
  url.pathname='/';url.hash='';url.searchParams.delete('topic');url.searchParams.delete('finding');
  for(const k of LINK_KEYS)if(link[k])url.searchParams.set(k,link[k]);else url.searchParams.delete(k);
  url.searchParams.set('view',publicName);if(sport)url.searchParams.set('sport',sport);url.searchParams.delete('match');
  if(team)url.searchParams.set('team',team);else url.searchParams.delete('team');
  if(pid)url.searchParams.set('p',pid);else url.searchParams.delete('p');
  if(game)url.searchParams.set('game',game);else url.searchParams.delete('game');
  // i counts the entries this visit has pushed, so the team view's Back
  // button knows whether there is an in-app page to go back to.
  const i=(window.history.state?.i||0)+(mode==='replace'?0:1);
  window.history[mode==='replace'?'replaceState':'pushState']({view:publicName,sport,team,i},'',url);
}
// The address bar follows the view once the view is on screen. Any history
// entry -- even one for the URL already shown -- makes Chromium restyle the
// whole document, and done inside the click that put 20-80ms of style work in
// front of the switch. Switches faster than a frame record only the last view.
// A back/forward switch (history:false) drops any pending entry.
let VIEW_LOCATION_PENDING=null;
function queueViewLocation(v,mode){
  const scheduled=!!VIEW_LOCATION_PENDING;VIEW_LOCATION_PENDING={v,mode};if(scheduled)return;
  afterPaint(()=>{const p=VIEW_LOCATION_PENDING;VIEW_LOCATION_PENDING=null;if(p)syncViewLocation(p.v,p.mode)});
}
// Pick 'Em gets its own tab title so shared links and bookmarks say what it is.
const BASE_DOC_TITLE=ENTRY?.home||document.title;
function viewDocTitle(v){
  const own=entryTitle(v);if(own)return own;
  if(v==='teams'&&typeof teamDocTitle==='function')return teamDocTitle();
  if(v==='watch'&&BYID[WATCH_GAME])return `${homeShort(BYID[WATCH_GAME].home?.name)} vs. ${homeShort(BYID[WATCH_GAME].away?.name)} Watch Party · Matchday Terminal`;
  if(v!=='community')return BASE_DOC_TITLE;
  const sport={ncaaf:'College Football',ncaam:'College Basketball'}[currentSportKey()]||'College';
  return `${sport} Pick 'Em · Matchday Terminal`;
}
// Older browsers (Safari before 18) would render a content-visibility-parked
// view in full, so they keep display:none.
// Supporting the property is not enough: a parked view must also take no
// space. Where one kept its height (phone browsers), every other tab's full
// height sat as blank space above and below the one on screen, so a visitor
// scrolled through emptiness to reach Rankings. The probe parks a box that
// has already been laid out and requires it to collapse to zero.
let VIEW_PARK_DISPLAY=(()=>{try{
  if(!CSS.supports('content-visibility','hidden')||!document.body)return 'none';
  const probe=document.createElement('div'),inner=document.createElement('div');
  probe.style.cssText='position:absolute;left:-9999px;top:0;width:10px;visibility:hidden';inner.style.height='100px';
  probe.appendChild(inner);document.body.appendChild(probe);const laid=probe.offsetHeight;
  probe.style.contentVisibility='hidden';const parked=probe.offsetHeight;probe.remove();
  return laid>0&&parked===0?'block':'none';
}catch(e){return 'none'}})();
// The probe is one box; the views are the real thing. Once a switch has
// painted (layout is already clean, so this read is free), any parked view
// that still has height turns parking into display:none for the session.
function checkParkedViewsCollapse(){if(VIEW_PARK_DISPLAY==='none')return;
  const leak=[...document.querySelectorAll('.view.viewParked')].some(el=>el.offsetHeight>0);
  if(!leak)return;VIEW_PARK_DISPLAY='none';
  document.querySelectorAll('.view.viewParked').forEach(el=>{el.style.display='none'});
}
// Parked views leave the tab order and find-in-page by being inert. inert is
// inherited, so toggling it restyles every element of both views, and doing
// that in setView() was most of every switch (2026-12-22: 810ms of a slowed
// Rankings switch, 50ms without). It is set when a key that needs it goes
// down, before the browser acts on that key, and lifted by the next switch.
// aria-hidden, which costs no styling, covers screen readers throughout.
let PARKED_INERT=false;
function parkViewsInert(){if(PARKED_INERT)return;PARKED_INERT=true;document.querySelectorAll('.view.viewParked').forEach(el=>{el.inert=true})}
document.addEventListener('keydown',e=>{if(e.key==='Tab'||e.key==='F3'||((e.ctrlKey||e.metaKey)&&/^[fg]$/i.test(e.key)))parkViewsInert()},true);
function setView(v,options={}){VIEW=safeView(v);v=VIEW;try{document.title=viewDocTitle(v)}catch(e){}if(typeof closeNavSheet==='function')closeNavSheet();
  $('#app')?.classList.toggle('gamesWide',v==='matches'||v==='home');$('#app')?.classList.toggle('watching',v==='watch'&&!!window.MatchdayWatch);syncNavState(v);const reuse=viewIsReusable(v),stale=!reuse&&viewIsShowable(v);
  // Hidden views are parked clipped to nothing (.viewParked) rather than
  // display:none. display:none discards every computed style in the view, so
  // showing it again recalculated style and layout for the whole subtree
  // (~500ms for Rankings on a full basketball board); a parked view keeps that
  // rendering state and costs nothing while hidden. See .viewParked.
  // A parked view keeps its own display type. Games and Results are grids, and
  // parking them as display:block threw their layout away, so every return to
  // either re-laid out every card (~60ms of a ~110ms switch).
  document.querySelectorAll('.view').forEach(el=>{const on=el.id==='view-'+v;el.classList.toggle('viewParked',!on);if(PARKED_INERT)el.inert=false;on?el.removeAttribute('aria-hidden'):el.setAttribute('aria-hidden','true');el.style.display=(on||VIEW_PARK_DISPLAY!=='none')?((el.id==='view-matches'||el.id==='view-results')?'grid':'block'):'none'});if(options.history!==false)queueViewLocation(v,options.replace?'replace':'push');else VIEW_LOCATION_PENDING=null;
  PARKED_INERT=false;
  // A view whose stamp has merely lapsed (a minute passed, a setting was
  // saved, the hourly data arrived) is shown as it stands and rebuilt once it
  // is on screen: rebuilding inside the click held the switch for 100-400ms.
  // A view built for the other sport or language is never shown that way.
  if(v==='matches'&&MATCHES_FIT_PENDING&&(reuse||stale))fitMatchesBoard();
  if(options.keep)renderViewChrome();else if(reuse){captureSignalsIfFresh();renderViewChrome()}else if(stale){renderViewChrome();refreshViewAfterPaint(v)}else paintCurrentView();
  // A new view opens at its top. The scroll position used to carry over from
  // the previous view, so the CFP bracket opened scrolled to the bottom.
  const scroller=document.querySelector('.content');if(scroller)scroller.scrollTop=0;try{window.scrollTo(0,0)}catch(e){}
  if(v==='lounge')window.MatchdayLounge?.wake();
  if(v==='groups'||v==='standings')afterPaint(scheduleViewPrerender);
  if(VIEW_PARK_DISPLAY!=='none')afterPaint(checkParkedViewsCollapse);}
// There is no entrance motion on a switch. The fade and staggered card rise
// cost 370-600ms on every return to Games or Results -- each card's
// getAnimations()/animate() forced the view's style to be resolved inside the
// click -- and even when cheap it held the page half-faded for a third of a
// second, which read as lag. The owner asked for instant switches.
function viewIsShowable(v){
  if(v==='pending'||(v==='matches'&&kickoffSince(VIEW_STAMPS[v]?.at)))return false;
  const stamp=VIEW_STAMPS[v],host=document.getElementById('view-'+v);
  return !!(stamp&&host&&host.firstChild&&stamp.lang===LANG&&stamp.sport===DATA_FILE);
}
function afterPaint(fn){let done=false;const run=()=>{if(done)return;done=true;fn()};
  // requestAnimationFrame does not fire in a background tab; the timer does.
  try{requestAnimationFrame(()=>setTimeout(run,0))}catch(e){}setTimeout(run,120)}
function refreshViewAfterPaint(v){afterPaint(()=>{if(VIEW!==v||viewIsReusable(v))return;
  const scroller=document.querySelector('.content'),top=scroller?scroller.scrollTop:0,y=window.scrollY||0;
  paintCurrentView();
  if(scroller&&scroller.scrollTop!==top)scroller.scrollTop=top;if((window.scrollY||0)!==y)try{window.scrollTo(0,y)}catch(e){}})}
// First visits. Rankings (~360ms) and Research (~220ms) were built inside the
// first click on them. Views that do not measure their own layout while
// building are built ahead, one per idle moment, into their parked host, so a
// first visit is a reuse. Games fits its cards to measured heights, which a
// parked view cannot give, so its fit is held until the layout pass below
// (fitMatchesBoard). Home and the bracket measure throughout their build and
// are still built on the visit. Each build waits for a fully idle slice of
// the main thread and is skipped on data-saver connections.
const PRERENDER_VIEWS=['matches','groups','news','teams','score','results'];let PRERENDER_QUEUED=false;
function viewNeedsPrerender(v){
  if(v===VIEW||(v==='standings'&&VIEW==='groups')||(v==='groups'&&VIEW==='standings'))return false;
  // Pages are listed as sub-tabs; the rail's own buttons name sections. Asking
  // the rail for a page found none, so nothing was ever built ahead.
  if(!document.getElementById('view-'+v)||!sectionViews(sectionOf(v)).includes(v))return false;
  const stamp=VIEW_STAMPS[v];return !stamp||stamp.data!==DATA||stamp.lang!==LANG||stamp.sport!==DATA_FILE;
}
function scheduleViewPrerender(){
  if(PRERENDER_QUEUED||typeof requestIdleCallback!=='function'||!LAST_OK)return;
  try{if((navigator.connection||{}).saveData)return}catch(e){}
  PRERENDER_QUEUED=true;requestIdleCallback(prerenderNextView);
}
// A view built while parked has never been laid out, and its first showing
// paid for that layout inside the click (Research: ~550ms on a phone-speed
// CPU). So each built view is also laid out once, in its own idle slice: for
// the length of one task it is unparked as an absolutely positioned box the
// width of the view on screen, laid out, and parked again. It is never
// painted that way, and a parked view keeps its layout, so the first showing
// reuses it. Only non-inherited properties are touched: an inherited one
// (visibility) would make the whole subtree restyle when it was put back.
const VIEW_WARMED=Object.create(null);
function viewNeedsWarm(v){
  const stamp=VIEW_STAMPS[v],host=document.getElementById('view-'+v);
  return VIEW_PARK_DISPLAY==='block'&&!!stamp&&VIEW_WARMED[v]!==stamp&&!!host&&host.classList.contains('viewParked')&&!viewNeedsPrerender(v)&&v!==VIEW;
}
function warmViewLayout(v){
  const host=document.getElementById('view-'+v),shown=document.getElementById('view-'+VIEW);
  const width=shown&&!shown.classList.contains('viewParked')?shown.offsetWidth:0;
  VIEW_WARMED[v]=VIEW_STAMPS[v];if(!host||!width)return;
  const before=host.getAttribute('style');
  host.style.position='absolute';host.style.top='0';host.style.left='0';host.style.boxSizing='border-box';host.style.width=width+'px';
  host.classList.remove('viewParked');host.offsetHeight;
  if(v==='matches'&&MATCHES_FIT_PENDING)fitMatchesBoard();
  host.classList.add('viewParked');if(before==null)host.removeAttribute('style');else host.setAttribute('style',before);
}
// Conference tables below the screen are skipped until scrolled near
// (content-visibility, styles.css), and styling each one as it arrived froze
// the scroll. While Rankings or Standings is open they are styled and laid out
// one per idle moment instead. The browser keeps that work when a table is
// skipped again, so scrolling only has to draw it.
const STANDINGS_DRAWN=new WeakSet();
function nextStandingsTable(){
  if(VIEW!=='standings'&&(VIEW!=='groups'||VIEW_PARK_DISPLAY!=='block'))return null;
  return [...document.querySelectorAll('#view-standings>.tablewrap')].find(t=>!STANDINGS_DRAWN.has(t)&&!t.hidden&&t.style.display!=='none')||null;
}
function drawStandingsTable(table){
  STANDINGS_DRAWN.add(table);
  table.style.contentVisibility='visible';table.offsetHeight;table.style.contentVisibility='';
}
function prerenderNextView(deadline){PRERENDER_QUEUED=false;
  const v=PRERENDER_VIEWS.find(viewNeedsPrerender),w=v?null:PRERENDER_VIEWS.find(viewNeedsWarm),table=v||w?null:nextStandingsTable();if(!v&&!w&&!table)return;
  if(deadline.timeRemaining()<40){scheduleViewPrerender();return}
  if(v){try{captureSignalsIfFresh();VIEW_RENDERERS[v]();stampView(v)}catch(e){delete VIEW_STAMPS[v];return}}
  else if(table)drawStandingsTable(table);
  else{try{warmViewLayout(w);if(w==='groups'&&VIEW!=='standings')warmViewLayout('standings')}catch(e){}}
  scheduleViewPrerender();
}
$('#nav').addEventListener('click',e=>{const b=e.target.closest('.navbtn[data-v]');if(b?.dataset.v)setView(b.dataset.v)});
// aggregateScorecards() lived here: it merged every sport's scorecard into the
// one the merged "All college" board showed. Each board now reads its own
// sport's scorecard straight from that sport's data file.
// A unique ?_=<timestamp> on every poll made each request a distinct URL, so
// no browser or CDN cache could ever serve or revalidate it: each refresh
// re-downloaded the full payload -- 9.8MB across the all-sports view -- to
// receive bytes that only change when the hourly build publishes. cache
// 'no-cache' revalidates instead of guessing: the browser sends the ETag it
// holds and a server with nothing new answers 304 with no body at all. Data
// arrives exactly as promptly, having cost a few hundred bytes instead of
// megabytes. Not 'no-store', which would forbid keeping a copy to revalidate
// against and put us straight back to full downloads.
const REVALIDATE={cache:'no-cache'};
let LOAD_SEQUENCE=0;
const SPORT_DATA_CACHE=Object.create(null);
const SPORT_PREFETCH=Object.create(null);
function showSportData(payload,cached=false){
  DATA=cached?payload:stripPastSeasonCompetitionViews(payload);
  const loadAlert=$('#alertBar');if(loadAlert?.textContent==='The data connection failed. Use Retry loading below.'){loadAlert.style.display='none';loadAlert.textContent=''}
  if(!cached){applyCurrentCfbSnapshot(DATA);applyCurrentNcaamSnapshot(DATA);decodeNewsEntities(DATA);DATA.news=(DATA.news||[]).filter(isFreshNews).sort((a,b)=>newsTime(b)-newsTime(a))}
  SPORT_DATA_CACHE[DATA_FILE]=DATA;
  BYID={};(DATA.matches||[]).forEach(m=>BYID[m.id]=m);
  LAST_OK=true;LAST_ERROR='';
  const tb=document.querySelector('.navbtn[data-v="third"]');if(tb)tb.style.display=(DATA.third_race&&DATA.third_race.length)?'':'none';
  const gb2=document.querySelector('.navbtn[data-v="groups"]');if(gb2)gb2.style.display=(DATA.standings&&DATA.standings.length)?'':'none';
  applySportNav();renderStrip();renderInsight();renderCurrent();applyStaticI18n();renderAlerts();
  if(typeof pollLiveScores==='function')setTimeout(pollLiveScores,0);
}
function prefetchOtherSport(){
  const other=DATA_FILE==='data_ncaaf.json'?'data_ncaam.json':'data_ncaaf.json';
  if(SPORT_DATA_CACHE[other]||SPORT_PREFETCH[other])return;
  // The basketball payload is several megabytes. Pulling it immediately after
  // football made first visits compete with an invisible download on phones.
  // A switch still loads normally; only speculative background work is gated.
  const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
  if(connection?.saveData||/^(?:slow-)?2g|3g$/i.test(connection?.effectiveType||'')||matchMedia('(max-width:760px)').matches)return;
  const start=()=>{if(SPORT_DATA_CACHE[other]||SPORT_PREFETCH[other])return;SPORT_PREFETCH[other]=fetch(other,REVALIDATE).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).catch(()=>null)};
  if('requestIdleCallback' in window)requestIdleCallback(start,{timeout:5000});else setTimeout(start,2500);
}
// What the board on screen was built from, so a refresh that brings back the
// same file does not rebuild every tab.
let SHOWN_FILE={file:'',text:''};
function refreshUnchanged(){
  LAST_ERROR='';renderStrip();renderAlerts();
  // Only the views that count down to kickoff have anything to update.
  if(!viewIsReusable(VIEW)&&!VIEW_REUSE_MS[VIEW]&&viewReuseMs(VIEW)===VIEW_REUSE_DEFAULT_MS)paintCurrentView();
  if(typeof pollLiveScores==='function')setTimeout(pollLiveScores,0);
}
async function load(manual=false){const loadSequence=++LOAD_SEQUENCE,requestedFile=DATA_FILE;if(LOAD_TIMER){clearTimeout(LOAD_TIMER);LOAD_TIMER=null}try{
  // One board, one file. The merged "All college" view used to assemble itself
  // here out of board_summary.json (or, failing that, every per-sport file at
  // once) and then escalate to the full files when a visitor left the board;
  // none of that machinery is needed to load a single sport.
  const pending=SPORT_PREFETCH[requestedFile];const payload=pending?await pending:null;
  let text='',unchanged=false;
  const fresh=payload||await (async()=>{
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try{const r=await fetch(requestedFile,{...REVALIDATE,signal:controller.signal});if(!r.ok)throw new Error('HTTP '+r.status);text=await r.text()}
    finally{clearTimeout(timeout)}
    unchanged=!manual&&LAST_OK&&text===SHOWN_FILE.text&&SHOWN_FILE.file===requestedFile&&DATA_FILE===requestedFile&&DATA===SPORT_DATA_CACHE[requestedFile];
    return unchanged?null:JSON.parse(text);
  })();
  SPORT_PREFETCH[requestedFile]=null;
  if(loadSequence!==LOAD_SEQUENCE||requestedFile!==DATA_FILE)return;
  // .some() passes (element,index): the index landed on isForecastPaused's
  // `payload` parameter, so the competition check read match._comp, which only
  // the merged build set -- the banner fired on every board except MLB's own.
  if(unchanged){refreshUnchanged();return}
  SHOWN_FILE={file:requestedFile,text};
  showSportData(fresh);prefetchOtherSport()}catch(e){if(loadSequence!==LOAD_SEQUENCE||requestedFile!==DATA_FILE)return;console.error(e);if(SPORT_DATA_CACHE[requestedFile]&&LAST_OK){LAST_ERROR=String(e.message||e);return}applySportNav();
  const sel=currentSportKey();
  if(sel&&(!DATA||((DATA.comp_key||'').toLowerCase()!==sel))){
    DATA={matches:[],news:[],standings:[],third_race:[],bracket:null,scorecard:null,title_odds:[],scorers:[],team_of_tournament:null,
          comp_key:sel.toUpperCase(),competition:(SPORT_LABELS[sel]||sel),updated:'',_missing:true};
    BYID={};
  }
  applySportNav();LAST_OK=false;LAST_ERROR=String(e.message||e);$('#strip').textContent='data unavailable';
  const notice='<div class="empty scLoadError"><b>Matchday data did not load.</b><br>Check your connection, then try again.<br><button class="actionbtn" type="button" onclick="load(true)">Retry loading</button></div>';
  invalidateViewStamps();document.querySelectorAll('.view').forEach(view=>{view.innerHTML=notice;view.classList.remove('viewParked');view.style.display=view.id==='view-'+VIEW?'block':'none'});
  const alert=$('#alertBar');if(alert){alert.style.display='block';alert.textContent='The data connection failed. Use Retry loading below.'}
}finally{if(loadSequence===LOAD_SEQUENCE){const ss=$('#sportSel');if(ss)ss.value=(DATA_FILE.match(/data_(\w+)\.json/)||['','ncaaf'])[1];scheduleNextLoad()}}}
function scheduleNextLoad(){if(LOAD_TIMER)clearTimeout(LOAD_TIMER);LOAD_TIMER=setTimeout(()=>load(),Math.max(30,Number(SETTINGS.refresh)||60)*1000)}


/* ===== UI PATCH: keep data untouched; improve news source logic and match opening ===== */
/* removed duplicate (_srcClean) */
/* removed duplicate (_srcFromTitle) */
/* removed duplicate (_srcFromLink) */
/* removed duplicate (sourceName) */
/* removed duplicate (feedName) */
/* removed duplicate (newsBuckets) */
/* removed duplicate (newsSources) */
/* removed duplicate (diverseNews) */
/* removed duplicate (renderNews) */
// Polls and Matchday rankings are separate tables; keep their provenance
// visible even though the college table renderer is shared with conferences.
const _renderGroupsWithRankingSources=renderGroups;
renderGroups=function(){
  _renderGroupsWithRankingSources();
  if(!['NCAAF','NCAAM'].includes(String(DATA.comp_key||'').toUpperCase()))return;
  document.querySelectorAll('#view-groups .groupHead').forEach(head=>{
    const label=String(head.childNodes[0]?.textContent||'').trim();
    const note=head.querySelector('span');
    if(!note)return;
    if(label==='Matchday Top 25')note.textContent='Matchday model · separate from the poll';
    // Keep a season label ("2025-26 final poll") the table already carries.
    else if(/(?:AP Top 25|playoff|coaches|national poll)/i.test(label)&&!/^official national poll/i.test(note.textContent))note.textContent='official national poll';
  });
};
/* dedup */
function ensureMatchModal(){let modal=document.getElementById('matchModal');if(modal)return modal;modal=document.createElement('div');modal.id='matchModal';modal.className='matchModal';modal.addEventListener('click',e=>{if(e.target===modal)closeMatchModal()});document.body.appendChild(modal);return modal}

/* ===== Team Stats — compiled per-team profile, one page per team =========
   Every number here is data the app already collects (standings, form,
   class/Elo rating, split form, schedule) -- no new data source. No
   individual player stats: only soccer's top-20 scorers are ever
   available, and NFL/NBA have no free player-stat access at all, so a
   "per player" page would be mostly empty for most players. */
function ensureTeamModal(){let modal=document.getElementById('teamModal');if(modal)return modal;modal=document.createElement('div');modal.id='teamModal';modal.className='matchModal teamModal';modal.addEventListener('click',e=>{if(e.target===modal)closeTeamModal()});document.body.appendChild(modal);return modal}
function closeTeamModal(){const modal=document.getElementById('teamModal');if(modal)modal.classList.remove('show');document.body.classList.remove('modalOpen')}
function teamOverallForm(matches,name,cutoff){
  const unique=[];
  return matches.filter(m=>m.status==='FINISHED'&&Date.parse(m.kickoff)>=cutoff
    &&typeof m.score?.home==='number'&&Number.isFinite(m.score.home)
    &&typeof m.score?.away==='number'&&Number.isFinite(m.score.away))
    .filter(m=>{
      // Providers use different ids and occasionally different kickoff times for one game.
      const duplicate=unique.some(g=>bbNameMatches(g.home?.name,m.home?.name)
        &&bbNameMatches(g.away?.name,m.away?.name)
        &&Math.abs(Date.parse(g.kickoff)-Date.parse(m.kickoff))<18*3600000);
      if(!duplicate)unique.push(m);
      return !duplicate;
    })
    .slice().sort((a,b)=>String(a.kickoff).localeCompare(String(b.kickoff)))
    .map(m=>{const home=bbNameMatches(m.home?.name,name),own=home?m.score.home:m.score.away,opponent=home?m.score.away:m.score.home;return own>opponent?'W':own<opponent?'L':'D'}).join('');
}
// A rated team's record today. The rating table carries the record of its last
// edition, a day or more behind the standings: Kansas read 10-2 beside 11-2
// form (1225K). Whichever has counted more games wins. Indexed once per
// standings list, because Rankings asks for every rated team.
let TEAM_RECORD_INDEX=null;
function teamCurrentRecord(row){
  if(!row)return '';
  const tables=DATA.standings||[];
  if(TEAM_RECORD_INDEX?.tables!==tables||TEAM_RECORD_INDEX.length!==tables.length){
    const rows=tables.filter(g=>!isPollTable(g)&&g.table_type!=='power_ratings').flatMap(g=>g.teams||[]).filter(t=>t.record);
    const exact=new Map();rows.forEach(t=>{const key=teamKey(t.name);if(!exact.has(key))exact.set(key,t)});
    const rated=new Map();rows.forEach(t=>{const r=teamRatedRow(t.name,DATA.comp_key,t.record);if(r&&!rated.has(r))rated.set(r,t)});
    TEAM_RECORD_INDEX={tables,length:tables.length,rated,exact,fuzzy:bbNameFinder(rows,t=>t.name)};
  }
  const games=r=>String(r||'').split(/[-–]/).reduce((n,x)=>n+(Number(x)||0),0),own=row.record||'';
  const done=DATA.cfb_result_records?.[teamKey(row.name)];
  const index=TEAM_RECORD_INDEX,near=index.exact.get(teamKey(row.name))||index.rated.get(row)||index.fuzzy(row.name);
  // A near name already taken by another ranked team is not this one: "Kansas City Roos" is not Kansas.
  const taken=near&&near!==index.exact.get(teamKey(row.name))&&index.rated.get(row)!==near&&teamRatedRow(near.name,DATA.comp_key,near.record);
  const table=taken?null:near?.record;
  return [done?.record,table].reduce((best,now)=>now&&games(now)>=games(best)?now:best,own);
}
// A team's record on an upcoming game. A fixture carries the record from the day
// it was fetched, so one team read 11-1 on one card and 12-1 on the next: the
// standings table decides. Exact names only, or "Notre Dame (Md)" would borrow
// Notre Dame's record. A school in no table is outside the division; the card
// says so instead of leaving a gap (owner, 2026-12-26).
function upcomingTeamRecord(team,comp){
  const now=teamCurrentRecord(team);
  if(TEAM_RECORD_INDEX?.exact.has(teamKey(team?.name)))return now;
  const own=teamRecordText(team);
  if(own||!TEAM_RECORD_INDEX?.exact.size)return own;
  return String(comp||DATA.comp_key||'').toLowerCase()==='ncaaf'?'FCS':'Non-D1';
}
function computeTeamProfile(name){
  const key=teamKey(name);
  const rankings=String(DATA.comp_key||'').toUpperCase()==='NCAAM'
    ?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null)
    :(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null);
  const ranked=(rankings?.rankings||[]).find(r=>teamKey(r.name)===key)
    ||(rankings?.rankings||[]).find(r=>bbNameMatches(r.name,name))||null;
  let standRec=null;
  (DATA.standings||[]).filter(g=>g.table_type!=='power_ratings').forEach(g=>(g.teams||[]).forEach(t=>{if(bbNameMatches(t.name,name))standRec=t;}));
  const matches=(DATA.matches||[]).filter(m=>bbNameMatches(m.home?.name,name)||bbNameMatches(m.away?.name,name));
  let side=null;
  for(const m of matches){side=bbNameMatches(m.home?.name,name)?m.home:(bbNameMatches(m.away?.name,name)?m.away:null);if(side)break;}
  const archived=(window.MATCHDAY_TEAM_FORM?.[String(DATA.comp_key||'').toLowerCase()]||[])
    .filter(m=>bbNameMatches(m.home?.name,name)||bbNameMatches(m.away?.name,name));
  // Keep archived finals first; teamOverallForm also reconciles different provider ids.
  const formMatches=[...archived,...matches];
  const overallForm=teamOverallForm(formMatches,name,competitionSeasonCutoff(DATA.comp_key).getTime());
  const rec=standRec||side||{name};
  const record=teamCurrentRecord(ranked)||rec.record||'';
  const recordParts=/^(\d+)\s*[-–]\s*(\d+)/.exec(record);
  const finished=matches.filter(m=>m.status==='FINISHED').sort((a,b)=>(b.kickoff||'').localeCompare(a.kickoff||''));
  const next=matches.filter(isVisibleUpcoming).sort((a,b)=>(a.kickoff||'').localeCompare(b.kickoff||''))[0];
  return {
    name: ranked?.name||rec.name||name, code: rec.code||side?.code||'',
    pos: ranked?.rank??rec.pos??null, pld: recordParts?Number(recordParts[1])+Number(recordParts[2]):(rec.pld??side?.pld??null),
    w: recordParts?Number(recordParts[1]):rec.w??null, d: rec.d??null, l: recordParts?Number(recordParts[2]):rec.l??null,
    gf: rec.gf??side?.gf??null, ga: rec.ga??side?.ga??null, gd: rec.gd??side?.gd??null,
    pts: rec.pts??side?.pts??null, form: overallForm||rec.form||side?.form||'',
    formHome: side?.form_home||'', formAway: side?.form_away||'',
    rating: ranked?.rating??side?.rating??rec.rating??null,
    sos: ranked?.sos??null, offense: ranked?.adj_o??null, defense: ranked?.adj_d??null,
    conference: ranked?.conference||'', published: rankings?.published_on||'',
    ratingRow: ranked, ratingTable: rankings,
    // Oldest to newest, the same direction as the form dots above it.
    next, recent: finished.slice(0,5).reverse()
  };
}
// The static team page (build_static_pages.py) for a rated team: the same
// rankings table and the same slug rule, so the link exists exactly when the
// page does. Without it the pages could only be reached from search.
const TEAM_PAGE_PATHS={ncaaf:'college-football',ncaam:'college-basketball'};
function teamPageSlug(name){return String(name||'').normalize('NFKD').replace(/[^ -]/g,'').toLowerCase().replace(/['.&]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')}
function teamPageLink(p){
  const base=TEAM_PAGE_PATHS[String(DATA.comp_key||'').toLowerCase()],sl=p?.ratingRow?.name&&teamPageSlug(p.ratingRow.name);
  return base&&sl?`<a class="tpPageLink" href="/${base}/teams/${sl}/">Full team page <span aria-hidden="true">→</span></a>`:'';
}
function teamProfileHTML(p){
  const twoWay=TWO_WAY_COMPETITIONS.has(String(DATA.comp_key||'').toLowerCase());
  const winPct=p.pld?((Number(p.w)||0)/p.pld*100).toFixed(1)+'%':'—';
  const formRow=(label,str)=>str?`<div class="tpFormRow"><span class="tpFormLbl">${esc(label)}</span><span class="tpFormDots">${String(str).replace(/[^WLD]/gi,'').toUpperCase().split('').map(r=>`<i class="tpDot ${r}">${esc(r)}</i>`).join('')}</span></div>`:'';
  const recentRows=(p.recent||[]).map(m=>{
    const home=bbNameMatches(m.home.name,p.name);
    const opp=home?m.away:m.home;
    const gf=home?m.score?.home:m.score?.away, ga=home?m.score?.away:m.score?.home;
    const res=gf>ga?'W':gf<ga?'L':'D';
    return `<div class="tpRecentRow"><i class="tpDot ${res}">${res}</i><span>${home?'vs':'@'} ${esc(opp.name||opp.code)}</span><b>${gf}-${ga}</b><span class="tpFaint">${esc(dt(m.kickoff)||'')}</span></div>`;
  }).join('');
  const nextLine=p.next?`<div class="tpNext"><span class="tpFaint">Next</span> ${bbNameMatches(p.next.home.name,p.name)?'vs':'@'} <b>${esc(bbNameMatches(p.next.home.name,p.name)?p.next.away.name:p.next.home.name)}</b> · ${kickIn(p.next.kickoff)}</div>`:'';
  const record=(p.w!=null)?`${p.w}-${p.l}${!twoWay&&p.d!=null?`-${p.d}`:''}`:'—';
  return `<div class="tpHead"><button class="modalClose" onclick="closeTeamModal()" aria-label="Close">×</button>
    <div class="tpCode">${esc(p.code)}</div><div class="tpName">${teamMark(p.name)}${esc(p.name)}</div>
    <div class="tpMeta">${p.pos?`Power #${p.pos} · `:''}${p.conference?`${esc(p.conference)} · `:''}${record!=='—'?`record ${record}`:'record pending'}${p.published?` · rating ${esc(p.published)}`:''}</div>${teamPageLink(p)}</div>
    <div class="tpBody">
      <div class="tpStatGrid">
        ${p.w!=null&&p.pld?`<div class="tpStat"><span class="tpStatLbl">Win rate</span><b>${winPct}</b></div>`:''}
        ${p.rating!=null?`<div class="tpStat"><span class="tpStatLbl">Power rating</span><b>${Number(p.rating).toFixed(1)}</b></div>`:''}
        ${p.sos!=null?`<div class="tpStat"><span class="tpStatLbl">Schedule</span><b>${Number(p.sos).toFixed(1)}</b></div>`:''}
        ${p.offense!=null?`<div class="tpStat"><span class="tpStatLbl">Adjusted offense</span><b>${Number(p.offense).toFixed(1)}</b></div>`:''}
        ${p.defense!=null?`<div class="tpStat"><span class="tpStatLbl">Adjusted defense</span><b>${Number(p.defense).toFixed(1)}</b></div>`:''}
      </div>
      ${typeof ratingWhyHTML==='function'?ratingWhyHTML(p.ratingRow,p.ratingTable):''}
      ${formRow('Overall form',p.form)}
      ${formRow('Home form',p.formHome)}
      ${formRow('Away form',p.formAway)}
      ${nextLine}
      ${recentRows?`<div class="tpSeclbl">Recent results <span class="tpFaint">· oldest to newest</span></div>${recentRows}`:''}
    </div>`;
}
function openTeamModal(name){
  // A rated team opens its full view in the Teams tab; only a team with no
  // rating (an FCS opponent in a conference table) still gets the pop-up.
  if(typeof openTeamPage==='function'&&openTeamPage(name))return;
  const p=computeTeamProfile(name);
  const modal=ensureTeamModal();
  modal.innerHTML=`<section class="matchSheet teamSheet" role="dialog" aria-modal="true">${teamProfileHTML(p)}</section>`;
  modal.classList.add('show');document.body.classList.add('modalOpen');
}
/* modalModel removed */
/* removed duplicate (openMatchModal) */
function closeMatchModal(){const modal=document.getElementById('matchModal');if(modal)modal.classList.remove('show');document.body.classList.remove('modalOpen')}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeTeamModal()});
// A team name in a table opens the team from the keyboard as it does from a click.
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target?.matches?.('.teamClickable[role=link],.teamClickable [role=link]')){e.preventDefault();e.target.click()}});
/* removed duplicate (cardHTML) */



/* ===== PATCH: better source diversity + compact two-sided bracket ===== */
const _ISO3={AFG:'AF',ALB:'AL',ALG:'DZ',AND:'AD',ANG:'AO',ARG:'AR',ARM:'AM',AUS:'AU',AUT:'AT',AZE:'AZ',BAH:'BS',BHR:'BH',BAN:'BD',BEL:'BE',BIH:'BA',BOL:'BO',BRA:'BR',BUL:'BG',CAM:'CM',CAN:'CA',CHI:'CL',CHN:'CN',COL:'CO',CRC:'CR',CRO:'HR',CUB:'CU',CZE:'CZ',DEN:'DK',DOM:'DO',ECU:'EC',EGY:'EG',ENG:'GB',ESP:'ES',FIN:'FI',FRA:'FR',GER:'DE',GHA:'GH',GRE:'GR',GUA:'GT',HAI:'HT',HON:'HN',HUN:'HU',IND:'IN',IDN:'ID',IRN:'IR',IRQ:'IQ',IRL:'IE',ISR:'IL',ITA:'IT',JAM:'JM',JPN:'JP',KOR:'KR',KUW:'KW',MAR:'MA',MEX:'MX',NED:'NL',NOR:'NO',NZL:'NZ',PAN:'PA',PAR:'PY',PER:'PE',POL:'PL',POR:'PT',QAT:'QA',ROU:'RO',RSA:'ZA',RUS:'RU',KSA:'SA',SCO:'GB',SEN:'SN',SRB:'RS',SUI:'CH',SVK:'SK',SVN:'SI',SWE:'SE',TUN:'TN',TUR:'TR',UKR:'UA',URU:'UY',USA:'US',VEN:'VE',WAL:'GB',CPV:'CV',CIV:'CI',CUW:'CW'};
function flagEmoji(code){code=String(code||'').toUpperCase().trim();let c=_ISO3[code]||(/^[A-Z]{2}$/.test(code)?code:'');if(!c)return'';return c.replace(/./g,ch=>String.fromCodePoint(127397+ch.charCodeAt(0)))}
function codeForTeam(name,explicit){if(explicit)return explicit;const n=String(name||'').toLowerCase();for(const g of DATA.standings||[])for(const t of g.teams||[])if(String(t.name||'').toLowerCase()===n)return t.code||'';for(const m of DATA.matches||[]){if(String(m.home?.name||'').toLowerCase()===n)return m.home.code||'';if(String(m.away?.name||'').toLowerCase()===n)return m.away.code||''}return''}
function bracketTeam(name,code,slot,score,win,live){const nm=name||'TBD',cd=codeForTeam(nm,code),fl=uiFlag(cd);return `<div class="bmTeam ${win?'win':''} ${live?'live':''}"><div class="bmName">${slot?`<span class="bmSlot">${esc(slot)}</span>`:''}${fl?`<span class="flag">${fl}</span>`:''}<span class="bmCode">${esc(cd||'')}</span><span>${nm==='TBD'?'<span class="bmTbd">TBD</span>':esc(nm)}</span></div><div class="bmScore">${score!=null?esc(score):''}</div></div>`}
function compactBracketMatch(km,last=false,side='left',isFinal=false){const pending=km.status==='LIVE',done=km.status==='FINISHED';const hs=km.score?.home,as=km.score?.away;const hw=done&&Number(hs)>Number(as),aw=done&&Number(as)>Number(hs);const cls=`brMini ${done?'done':''} ${isFinal?'finalCard':''} ${last?'':side==='right'?'connectL':'connectR'} ${(!km.home&&!km.away)?'tbd':''}`;return `<div class="${cls}">${isFinal?'<div class="finalBadge">Final</div>':''}<div class="bmMeta"><span>${esc(km.stage||km.round||'Match')}</span><span>${pending?'AWAITING FINAL':done?'FT':km.kickoff?dt(km.kickoff):'TBD'}</span></div>${bracketTeam(km.home,km.home_code||km.homeCode||'',km.home_slot||'',done?hs:null,hw,false)}${bracketTeam(km.away,km.away_code||km.awayCode||'',km.away_slot||'',done?as:null,aw,false)}</div>`}
/* removed duplicate (compactProjectedMatch) */
/* removed duplicate (roundMatches) */
function shortRoundName(name){return name.replace('Round of ','R').replace('Quarter-finals','QF').replace('Semi-finals','SF').replace('Third-place playoff','3rd')}
/* removed duplicate (bracketColumn) */
/* removed duplicate (renderBracket) */

function _srcClean(x){x=String(x||'').replace(/\s+/g,' ').trim();if(!x)return'';return x.replace(/^www\./i,'').replace(/\.com$/i,'')}
function newsTime(a){const ts=Date.parse(a?.published||'');return Number.isFinite(ts)?ts:0}
function isFreshNews(a){const ts=newsTime(a),age=Date.now()-ts;return !!ts&&age>=-24*3600000&&age<=7*86400000}
function _srcFromTitle(a){const h=String(a.headline||a.title||'');const parts=h.split(/\s[-–—]\s/g).map(x=>x.trim()).filter(Boolean);if(parts.length>1){const tail=parts[parts.length-1];if(tail.length<=42&&!/world cup|football|soccer|latest|news|live/i.test(tail))return _srcClean(tail)}return''}
function _srcFromLink(a){try{const u=new URL(a.link||a.url||'',location.href);return _srcClean(u.hostname)}catch(e){return''}}
function sourceName(a){const raw=_srcClean(a.source_name||a.publisher||a.provider||a.source||a.feed_source||'');const feed=_srcClean(a.feed||'');const titleSrc=_srcFromTitle(a),linkSrc=_srcFromLink(a);const generic=s=>!s||/^(news|headlines|football|soccer|rss|world cup)$/i.test(s);if(raw&&!generic(raw))return raw;if(titleSrc&&!generic(titleSrc))return titleSrc;if(linkSrc&&!generic(linkSrc))return linkSrc;if(feed&&!generic(feed))return feed;return raw||feed||'News'}
function feedName(a){const f=_srcClean(a.feed||'');return f&&f!==sourceName(a)?f:''}
function newsBuckets(){const buckets={};(DATA.news||[]).filter(isFreshNews).forEach((a,i)=>{const src=sourceName(a);(buckets[src] ||= []).push({...a,_idx:i})});Object.values(buckets).forEach(items=>items.sort((a,b)=>newsTime(b)-newsTime(a)));return buckets}
function newsSources(){const buckets=newsBuckets();return ['all',...Object.keys(buckets).sort((a,b)=>a.localeCompare(b))]}
function diverseNews(limit=12){
  const all=(DATA.news||[]).filter(isFreshNews);
  const buckets={};
  all.forEach((a,i)=>{const key=sourceName(a);(buckets[key]||=[]).push({...a,_idx:i})});
  Object.values(buckets).forEach(items=>items.sort((a,b)=>newsTime(b)-newsTime(a)));
  const keys=Object.keys(buckets).sort((a,b)=>newsTime(buckets[b][0])-newsTime(buckets[a][0])),out=[];let row=0;
  while(out.length<limit&&keys.length){let moved=false;for(const key of keys){const item=buckets[key][row];if(item){out.push(item);moved=true;if(out.length>=limit)break}}if(!moved)break;row++}
  const result=out.length?out:all.slice(0,limit),fav=favoriteNewsTerm();
  return fav?result.sort((a,b)=>Number(teamKey(`${b.headline||b.title||''} ${b.desc||''}`).includes(fav))-Number(teamKey(`${a.headline||a.title||''} ${a.desc||''}`).includes(fav))):result;
}
// A story's kind, from its own headline and summary: the card's colour and
// tag, and the order the grid is grouped in. First rule that matches wins, so
// "ruled out vs. South Carolina" is an injury, not a preview.
const NEWS_KINDS=[
  {key:'injury',label:'Injuries',re:/\b(injur\w*|ruled out|out for|miss(es|ing)? (the )?(game|week|season|extended)|availability report|questionable|doubtful|sidelined|surgery|concussion|torn|season-ending)\b/i},
  {key:'recruiting',label:'Recruiting',re:/\b(recruit\w*|commit\w*|decommit\w*|visit|offer(ed)?|signee|signing|transfer( portal)?|portal|\d-star|class of 20\d\d|20\d\d class)\b/i},
  {key:'offfield',label:'Off the field',re:/\b(lawsuit|court|injunction|ruling|ncaa (rule|eligib)|eligib\w*|nil\b|president|congress|senate|legislat\w*|act\b|fired|hired|hires|coaching (search|change)|suspend\w*|arrest\w*|investigation|conference realignment)\b/i},
  {key:'preview',label:'Game preview',re:/\b(vs\.?|versus|preview|predictions?|picks?|odds|spread|matchup|what to know|things to know|keys to|tale of the tape|how to watch|kickoff|game day|gameday|showdown|week \d+)\b/i},
];
function newsKind(a){const text=`${a.headline||a.title||''} ${a.desc||a.description||''}`;return NEWS_KINDS.find(k=>k.re.test(text))||{key:'general',label:'News'}}
const NEWS_KIND_ORDER=['injury','preview','recruiting','offfield','general'];
/* The news feed. One filter bar that switches between publications and story
   types, and cards with a single colour signal (the left edge), the category
   and original publication on top, and the aggregator demoted to the footer
   so it never reads as the author. */
let NEWS_MODE='sources',NEWS_KIND_FILTER='all';
function newsCard(a,k,lead){
  const feed=feedName(a),when=a.published?ago(a.published):'';
  const foot=[when,feed?`via ${esc(feed)}`:''].filter(Boolean).join(' · ');
  return `<a class="ncard nk-${k.key}${lead?' ncardLead':''}" href="${safeHref(a.link||a.url)}" target="_blank" rel="noopener">`
    +`<div class="srcTop"><span class="newsKind">${esc(k.label)}</span><span class="srcName">${esc(sourceName(a))}</span></div>`
    +`<div class="nhead">${esc(a.headline||a.title||'Untitled')}</div>`
    +(a.desc||a.description?`<div class="ndesc">${esc(a.desc||a.description)}</div>`:'')
    +`<div class="nmeta"><span>${foot}</span><span class="narrow" aria-hidden="true">→</span></div></a>`;
}
function renderNews(){
  const n=DATA.news||[],host=$('#view-news');
  if(!n.length){host.innerHTML='<div class="vhead">News</div><p class="hint">News updates are paused.</p>';return}
  const buckets=newsBuckets(),srcs=newsSources();
  if(NEWS_FILTER!=='all'&&!buckets[NEWS_FILTER])NEWS_FILTER='all';
  const all=diverseNews(Math.max(n.length,18)).map((a,i)=>({a,i,k:newsKind(a)}));
  const kinds=NEWS_KIND_ORDER.map(key=>({key,label:key==='general'?'News':(NEWS_KINDS.find(k=>k.key===key)||{}).label,count:all.filter(x=>x.k.key===key).length})).filter(k=>k.count);
  if(NEWS_KIND_FILTER!=='all'&&!kinds.some(k=>k.key===NEWS_KIND_FILTER))NEWS_KIND_FILTER='all';
  let list;
  if(NEWS_MODE==='categories'){
    list=all.filter(x=>NEWS_KIND_FILTER==='all'||x.k.key===NEWS_KIND_FILTER);
  }else{
    list=NEWS_FILTER==='all'?all:(buckets[NEWS_FILTER]||[]).map((a,i)=>({a,i,k:newsKind(a)}));
  }
  list=list.slice().sort((x,y)=>NEWS_KIND_ORDER.indexOf(x.k.key)-NEWS_KIND_ORDER.indexOf(y.k.key)||x.i-y.i);
  const chip=(on,label,count,click)=>`<button class="chip ${on?'on':''}" onclick="${click}">${esc(label)}<span class="count">${count}</span></button>`;
  const chips=NEWS_MODE==='categories'
    ?chip(NEWS_KIND_FILTER==='all','All stories',all.length,"NEWS_KIND_FILTER='all';renderNews()")
      +kinds.map(k=>chip(NEWS_KIND_FILTER===k.key,k.label,k.count,`NEWS_KIND_FILTER='${k.key}';renderNews()`)).join('')
    :srcs.map(s=>`<button class="chip ${NEWS_FILTER===s?'on':''}" data-src="${esc(s)}" onclick="NEWS_FILTER=this.dataset.src;renderNews()">${esc(s==='all'?'All sources':s)}<span class="count">${s==='all'?n.length:(buckets[s]||[]).length}</span></button>`).join('');
  const mode=`<div class="newsMode" role="group" aria-label="Filter by">`
    +[['sources','Sources'],['categories','Categories']].map(([k,l])=>`<button type="button" aria-pressed="${NEWS_MODE===k}" onclick="NEWS_MODE='${k}';renderNews()">${l}</button>`).join('')+`</div>`;
  host.innerHTML=`<div class="vhead">News cycle</div>`
    +`<div class="newsTools">${mode}${chips}</div>`
    +(list.length?`<div class="newsGrid">${list.map((x,i)=>newsCard(x.a,x.k,i<2&&list.length>4)).join('')}</div>`:`<div class="empty">No headlines yet.</div>`);
}

const _renderNewsAsResearch=renderNews;
renderNews=function(){
  _renderNewsAsResearch();
  const host=$('#view-news');
  if(!host)return;
  const oldTitle=host.querySelector('.vhead');
  if(oldTitle)oldTitle.remove();
  // Research is useful even when the external headline feed is empty. Do not
  // leave a large empty news panel or expose fetch diagnostics to readers.
  host.querySelector('.diagList')?.remove();
  if(!diverseNews(Math.max((DATA.news||[]).length,18)).length){
    host.querySelector('.srcCount')?.remove();
    host.querySelector('.newsTools')?.remove();
    host.querySelector('.empty')?.remove();
  }
  const collegeAnalysis=typeof collegeResearchModules==='function'?collegeResearchModules():'';
  // College Research is model research only; the news feed is not shown.
  if(collegeAnalysis||currentSportKey()==='ncaam')host.replaceChildren();
  host.insertAdjacentHTML('afterbegin',`<div class="vhead">Research</div>
    ${collegeAnalysis}`);
}



/* ===== UI PATCH: model dashboard polish only; data untouched ===== */
/* dedup */
/* dedup */
function _canonRoundName(name){
  const x=String(name||'').toLowerCase().replace(/[_-]/g,' ');
  if(/knockout.*play.?off|play off round/.test(x))return 'Knockout phase play-offs';
  if(/round of 32|last 32|r32/.test(x))return 'Round of 32';
  if(/round of 16|last 16|r16/.test(x))return 'Round of 16';
  if(/quarter/.test(x)||/qf/.test(x))return 'Quarter-finals';
  if(/semi/.test(x)||/sf/.test(x))return 'Semi-finals';
  if(/third|3rd/.test(x))return 'Third-place playoff';
  if(/final/.test(x))return 'Final';
  return String(name||'');
}
function _bracketSourceMap(rounds){
  const map={};
  (Array.isArray(rounds)?rounds:[]).forEach(r=>{
    const key=_canonRoundName(r.round||r.stage||r.name);
    if(!key)return;
    (map[key] ||= []).push(...(r.matches||[]));
  });
  return map;
}
function _slotTBD(label){return {slot:label,team:'TBD',code:'',pts:0,gd:0,live:false}}
function _projectedSlots32(){
  const src=getProjectedSlots();
  const out=[];
  for(let i=0;i<32;i++)out.push(src[i]||_slotTBD(`Seed ${i+1}`));
  return out;
}
function _pairFromSlots(slots,i,label){
  const a=slots[i]||_slotTBD(`Seed ${i+1}`),b=slots[i+1]||_slotTBD(`Seed ${i+2}`);
  return {stage:label,home:a.team,home_code:a.code,home_slot:a.slot,away:b.team,away_code:b.code,away_slot:b.slot,status:'PROJECTED',score:{}};
}
function _winnerPair(prev,idx,label){
  return {stage:label,home:`Winner ${prev} ${idx*2+1}`,home_slot:'path',away:`Winner ${prev} ${idx*2+2}`,away_slot:'path',status:'TBD',score:{}};
}
function _completeProjectedRounds(){
  const slots=_projectedSlots32();
  return [
    {round:'Round of 32',matches:Array.from({length:16},(_,i)=>_pairFromSlots(slots,i*2,`R32 ${i+1}`))},
    {round:'Round of 16',matches:Array.from({length:8},(_,i)=>_winnerPair('R32',i,`R16 ${i+1}`))},
    {round:'Quarter-finals',matches:Array.from({length:4},(_,i)=>_winnerPair('R16',i,`QF ${i+1}`))},
    {round:'Semi-finals',matches:Array.from({length:2},(_,i)=>_winnerPair('QF',i,`SF ${i+1}`))},
    {round:'Final',matches:[{stage:'Final',home:'Winner SF 1',home_slot:'path',away:'Winner SF 2',away_slot:'path',status:'TBD',score:{}}]},
    {round:'Third-place playoff',matches:[{stage:'Third place',home:'Loser SF 1',home_slot:'path',away:'Loser SF 2',away_slot:'path',status:'TBD',score:{}}]}
  ];
}
function _completeRounds(){
  const source=_bracketSourceMap(DATA.bracket||[]),projected=_completeProjectedRounds(),wanted=['Round of 32','Round of 16','Quarter-finals','Semi-finals','Final','Third-place playoff'];
  return wanted.map(name=>{
    const fallback=projected.find(r=>r.round===name)?.matches||[];
    const official=source[name]||[];
    if(!official.length)return {round:name,matches:fallback};
    const need=fallback.length||official.length;
    const merged=[];
    for(let i=0;i<need;i++)merged.push(official[i]||fallback[i]);
    return {round:name,matches:merged};
  });
}
function projectedRounds(){return _completeProjectedRounds()}
function roundMatches(rounds,name){const key=_canonRoundName(name);const r=(rounds||[]).find(x=>_canonRoundName(x.round||x.stage||x.name)===key);return r?.matches||[]}
function compactProjectedMatch(km,last=false,side='left',isFinal=false){
  const cls=`brMini ${isFinal?'finalCard':''} ${last?'':side==='right'?'connectL':'connectR'} ${((km.home||'').includes('Winner')||(km.home||'')==='TBD')?'tbd':''}`;
  return `<div class="${cls}">${isFinal?'<div class="finalBadge">Final</div>':''}<div class="bmMeta"><span>${esc(km.stage||'Projected')}</span><span>${km.status==='PROJECTED'?'projected':'path'}</span></div>${bracketTeam(km.home,km.home_code||'',km.home_slot||'',null,false,false)}${bracketTeam(km.away,km.away_code||'',km.away_slot||'',null,false,false)}</div>`;
}
function bracketColumn(title,matches,side,official,connect=true){
  return `<section class="brCol"><div class="roundTitle">${esc(shortRoundName(title))}</div>${(matches||[]).map(m=>{
    const real=m&&m.status&&m.status!=='TBD'&&m.status!=='PROJECTED';
    return (official&&real)?compactBracketMatch(m,!connect,side,false):compactProjectedMatch(m,!connect,side,false);
  }).join('')}</section>`;
}
/* dedup */



/* ===== UI PATCH: pitch lineups, flags, and richer odds board; UI only ===== */
function uiFlag(code){return''}
function uiTeamFlag(team){return uiFlag(team?.code||codeForTeam(team?.name||'',team?.code||''))}
function teamFlagHTML(team,away=false){const fl=uiTeamFlag(team);return fl?`<span class="flagIcon ${away?'away':''}">${fl}</span>`:''}
function shortPlayerName(name){const s=String(name||'').trim();if(!s)return'';const parts=s.split(/\s+/).filter(Boolean);return parts.length>1?parts[parts.length-1]:s}
function formationParts(f){const nums=String(f||'').match(/\d+/g);return nums?nums.map(Number).filter(n=>n>0):[]}
function normalizePlayer(p){return {n:String(p?.n??p?.number??'').trim(),name:String(p?.name??p?.shortName??p?.athlete?.displayName??'').trim(),out:!!p?.out}}
function lineupRows(xi,formation){const players=(xi||[]).map(normalizePlayer).filter(p=>p.n||p.name);if(!players.length)return[];const parts=formationParts(formation);if(!parts.length){const rows=[];for(let i=0;i<players.length;i+=3)rows.push(players.slice(i,i+3));return rows}const rows=[];let idx=0;rows.push(players.slice(idx,idx+1));idx+=1;parts.forEach(c=>{rows.push(players.slice(idx,idx+c));idx+=c});if(idx<players.length)rows.push(players.slice(idx));return rows.filter(r=>r.length)}
function pitchPlayer(p){const nm=shortPlayerName(p.name)||`#${p.n||'?'}`;return `<div class="pitchPlayer ${p.out?'out':''}" title="${esc((p.n?('#'+p.n+' '):'')+(p.name||''))}"><div class="num">${esc(p.n||'—')}</div><div class="pname">${esc(nm)}</div>${p.out?'<span class="subMark">sub</span>':''}</div>`}
function pitchTeamCard(team,line,side){const rows=lineupRows(line?.xi||[],line?.formation||'');const fl=teamFlagHTML(team);const form=line?.formation||'XI';return `<div class="pitchCard ${side}"><div class="pitchHeader"><div class="pitchTeamName">${fl}<span>${esc(team?.name||side)}</span></div><div class="formationBadge">${esc(form)}</div></div>${rows.length?`<div class="pitch">${rows.map(r=>`<div class="pitchRow">${r.map(pitchPlayer).join('')}</div>`).join('')}</div>`:`<div class="emptyStats">Lineup not available.</div>`}<div class="lineupFoot"><span>${esc(team?.code||'')}</span><span>${rows.reduce((a,r)=>a+r.length,0)} players shown</span></div></div>`}
function rosterPlayer(p){
  const pos=String(p?.position||'').trim(),num=String(p?.n??p?.number??'').trim();
  const status=String(p?.roster_status||'').trim();
  return `<div class="rosterPlayer"><span class="rosterPos">${esc(pos||num||'—')}</span><b>${esc(p?.name||p?.shortName||p?.athlete?.displayName||'Player')}</b>${status&&status!=='ACT'?`<em>${esc(status)}</em>`:''}</div>`;
}
function rosterTeamCard(team,players,summary){
  return `<section class="rosterTeam"><div class="rosterTeamHead"><div><span>${esc(team?.code||'TEAM')}</span><b>${esc(team?.name||'Team')}</b></div><em>${players.length?`${players.length} listed`:'Roster profile'}</em></div>${players.length?`<div class="rosterPlayers">${players.map(rosterPlayer).join('')}</div>`:`<div class="rosterSummary"><b>${esc(summary.title)}</b>${summary.note?`<span>${esc(summary.note)}</span>`:''}</div>`}</section>`;
}
/* Closest match wins: "Florida" must find Florida Gators, not the first
   "Florida ..." key (Florida Atlantic). Fewest words, and only if unique. */
function rosterTierFor(name){
  const RT=(typeof MATCHDAY_ROSTER_TIERS!=='undefined'&&MATCHDAY_ROSTER_TIERS)||{};
  const tiers=RT.tiers||{};const hits=Object.keys(tiers).filter(k=>bbNameMatches(k,name||''));
  if(!hits.length)return null;const len=k=>k.split(/\s+/).length,min=Math.min(...hits.map(len)),best=hits.filter(k=>len(k)===min);
  return best.length===1?tiers[best[0]]:null;
}
function rosterPanel(m){
  const depth=m.personnel?.depth_chart||{},lineups=m.lineups||{};
  const rosterPlayers=raw=>(raw||[]).map(p=>({...normalizePlayer(p),position:p?.position||'',roster_status:p?.roster_status||''})).filter(p=>p.name);
  const homePlayers=rosterPlayers(depth.home?.players||lineups.home?.xi||[]);
  const awayPlayers=rosterPlayers(depth.away?.players||lineups.away?.xi||[]);
  const meta=sportClassMeta({},m);
  // Roster talent tier per team, derived from the 247Sports Team Talent
  // Composite (roster_talent.py). The old card compared an edge hard-coded to
  // zero, so every game read "Even roster grade".
  const RT=(typeof MATCHDAY_ROSTER_TIERS!=='undefined'&&MATCHDAY_ROSTER_TIERS)||{};
  const tierFor=rosterTierFor;
  const label=meta.label||'Roster profile';
  const source=RT.source?`${RT.source}, ${RT.composite_season||RT.season}.`:'Roster grade unavailable for this game.';
  const homeTier=tierFor(m.home?.name),awayTier=tierFor(m.away?.name);
  const homeTitle=homeTier?`${homeTier} roster`:'Roster grade unavailable';
  const awayTitle=awayTier?`${awayTier} roster`:'Roster grade unavailable';
  const available=homePlayers.length||awayPlayers.length||meta.coverage!=='unavailable';
  if(!available)return `<div class="lineupBoard rosterBoard"><div class="seclbl">Overall roster</div><div class="emptyStats"><b>Roster profile unavailable</b><span>Matchday does not have a verified roster source for this competition yet.</span></div></div>`;
  return `<div class="lineupBoard rosterBoard"><div class="rosterBoardTitle"><div><span class="seclbl">Overall roster</span><b>${esc(label)}</b></div><small>${esc(source)}</small></div><div class="rosterGrid">${rosterTeamCard(m.home,homePlayers,{title:homeTitle,note:homePlayers.length?'Current roster listing':''})}${rosterTeamCard(m.away,awayPlayers,{title:awayTitle,note:awayPlayers.length?'Current roster listing':''})}</div></div>`;
}
function teamSnap(team,side,comp){return `<div class="teamSnap ${side==='away'?'away':''}"><div class="snapCode">${teamFlagHTML(team,side==='away')}${esc(team?.code||side)}</div><div class="snapName">${esc(team?.name||'TBD')}</div><div class="snapMeta">${esc(teamStandingsMeta(team,comp,{diff:true,form:true,hideStaleRecord:String(comp||'').toUpperCase()==='NCAAF'}).join(' · '))}</div></div>`}
/* dedup */
function _v15RenderLeagueTable(st,host){const seen=new Set(),teams=[];(st||[]).forEach(g=>(g.teams||[]).forEach(t=>{const key=String(t.name||t.code||'').toLowerCase();if(key&&!seen.has(key)){seen.add(key);teams.push(t)}}));teams.sort((a,b)=>(Number(a.pos)||999)-(Number(b.pos)||999)||(Number(b.pts)||0)-(Number(a.pts)||0)||(Number(b.gd)||0)-(Number(a.gd)||0));host.innerHTML=`<div class="vhead">Table</div><div class="tablewrap leagueTableWrap"><div class="groupHead">${esc(DATA.competition||'League table')}<span>${teams.length} clubs · full table</span></div><table class="gtable"><thead><tr><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th><th>Form</th></tr></thead><tbody>${teams.map((t,i)=>{const q=t.qual?`<span class="qbadge ${esc(t.qual.status||'')}" title="${esc(t.qual.note||'')}">${esc(t.qual.status||t.qual.note||'')}</span>`:'';return `<tr><td><div class="gteam teamClickable" role="link" tabindex="0" data-team="${esc(t.name||'')}" onclick="openTeamModal(this.dataset.team)"><span class="pos">${t.pos||i+1}</span><span class="code">${esc(t.code||'')}</span>${esc(t.name||'')} ${q}</div></td><td>${t.pld??'—'}</td><td>${t.w??'—'}</td><td>${t.d??'—'}</td><td>${t.l??'—'}</td><td>${t.gf??'—'}</td><td>${t.ga??'—'}</td><td>${t.gd??'—'}</td><td><b>${t.pts??'—'}</b></td><td class="form">${esc(String(t.form||'').slice(-5))}</td></tr>`}).join('')}</tbody></table></div>`}
function renderStandings(){renderGroups()}
// Standings search: a team name keeps its row (and its conference table); the
// conference picker shows one table. Rows are hidden, never re-rendered, so
// typing keeps focus.
let STANDINGS_FILTER={q:'',conf:''};
function standingsFilter(k,v){STANDINGS_FILTER[k]=String(v||'');standingsApplyFilter();linkView()}
// Every conference shows its whole table, on a phone too: no button to open the
// rest (owner, 2026-12-31).
const LIST_PHONE=matchMedia('(max-width:640px)');
function standingsApplyFilter(){
  const host=$('#view-standings');if(!host)return;
  const q=STANDINGS_FILTER.q.trim().toLowerCase();let shown=0;
  host.querySelectorAll('.tablewrap').forEach(w=>{
    const conf=w.querySelector('.groupHead')?.textContent.trim()||'';
    let rows=0;const all=[...w.querySelectorAll('tbody tr')];
    all.forEach(tr=>{const name=(tr.querySelector('.gteam')?.dataset.team||tr.textContent).toLowerCase(),on=!q||name.includes(q);tr.hidden=!on;if(on)rows++});
    const on=(!STANDINGS_FILTER.conf||conf===STANDINGS_FILTER.conf)&&rows>0;w.hidden=!on;if(on)shown++;
    w.style.setProperty('--rows',rows);
  });
  const none=host.querySelector('.standingsNone');if(none)none.hidden=shown>0;
}
function basketballAverageCells(){
  const teams=new Map(),aliases=new Map();
  const games=typeof MATCHDAY_BASKETBALL_BOX_TOTALS==='undefined'?{}:MATCHDAY_BASKETBALL_BOX_TOTALS.box_averages||{};
  for(const sides of Object.values(games))for(const side of sides){
    const t=teams.get(side.name)||{games:0,rebounds:0,assists:0,reboundsGames:0,assistsGames:0};
    t.games++;
    for(const stat of ['rebounds','assists']){
      if(side[stat]!=null&&Number.isFinite(Number(side[stat]))){t[stat]+=Number(side[stat]);t[stat+'Games']++;}
    }
    teams.set(side.name,t);
    for(const label of [side.name,side.school,side.short].filter(Boolean)){
      const key=teamKey(label);
      aliases.set(key,aliases.has(key)&&aliases.get(key)!==t?null:t);
    }
  }
  return team=>{
    const t=aliases.get(teamKey(team.name));
    const avg=(value,count)=>count?`<td title="${count} completed games">${(value/count).toFixed(1)}</td>`:'<td>—</td>';
    return avg(team.gf,team.pld)+avg(t?.rebounds,t?.reboundsGames)+avg(t?.assists,t?.assistsGames);
  };
}
/* College conference tables (Build 1111D). "Overall" already states the record, so
   separate P, W and L columns only repeated it. Points for, against and the
   difference are shown only when every team that has played has them: the rows
   are filled from the results ledger by team name, a miss leaves zeros, and a
   column of 0 / 0 / 0 beside an 8-1 record reads as data. */
const _collegeTable=()=>['NCAAF','NCAAM'].includes(DATA.comp_key);
const _tableLacksPoints=g=>_collegeTable()&&!(g?.teams||[]).every(t=>!(Number(t.pld)>0)||(Number(t.gf)||0)+(Number(t.ga)||0)>0);
function renderGroups(){const _tables=deriveStandings(),polls=_tables.filter(isPollTable),st=_tables.filter(g=>!isPollTable(g)),host=$('#view-groups'),sc=DATA.scorers||[];if(!st.length&&!polls.length){host.innerHTML=`<div class="vhead">${['NCAAF','NCAAM'].includes(DATA.comp_key)?'Conferences':'Groups'}</div><div class="empty">No group data found yet.</div>`;return}if(navProfile()==='soccer_league'){_v15RenderLeagueTable(st,host);return}const averages=DATA.comp_key==='NCAAM'?basketballAverageCells():null;const groupsTwoWay=TWO_WAY_COMPETITIONS.has(String(DATA.comp_key||'').toLowerCase());const americanSport=['us_sport','college','college_basketball'].includes(navProfile());const ratingSorted=false;const US_SCORE_UNIT={ncaaf:['PF','PA'],ncaam:['PF','PA']};const[fLabel,aLabel]=US_SCORE_UNIT[String(DATA.comp_key||'').toLowerCase()]||['GF','GA'];const winPct=t=>t.pld?((Number(t.w)||0)/t.pld*100).toFixed(1)+'%':'—';host.innerHTML=pollSectionHTML(polls)+`<div class="vhead">${['NCAAF','NCAAM'].includes(DATA.comp_key)?'Conferences':americanSport?'Standings':'Groups'}</div>`+st.map(g=>`<div class="tablewrap"><div class="groupHead">${americanSport?esc(g.group||'Full table'):esc(g.group)}<span>${['NCAAF','NCAAM'].includes(DATA.comp_key)?'Conference record, then head-to-head':americanSport?(ratingSorted?'ranked by model rating':'ranked by win rate'):'Top 2 · 3rd'}</span></div><table class="gtable"><thead><tr><th>Team</th>${americanSport?'<th title="Power rating from the Matchday model">Power</th>':''}${['NCAAF','NCAAM'].includes(DATA.comp_key)?'<th title="Conference record: games against teams in this table only">Conf</th><th title="Non-conference record: every other game">Non-con</th><th title="Overall record">Overall</th>':''}${_collegeTable()?'':`<th>P</th><th>W</th>${groupsTwoWay?'':'<th>D</th>'}<th>L</th>`}${averages?'<th title="Points per game">PPG</th><th title="Rebounds per game">RPG</th><th title="Assists per game">APG</th>':_tableLacksPoints(g)?'':`<th>${fLabel}</th><th>${aLabel}</th><th>${americanSport?'Diff':'GD'}</th>`}<th>${americanSport?'Win%':'Pts'}</th><th>Form</th></tr></thead><tbody>${(g.teams||[]).map(t=>{const fl=uiFlag(t.code);const q=t.qual?`<span class="qbadge ${esc(t.qual.status)}" title="${esc(t.qual.note)}">${esc(t.qual.note)}</span>`:'';return `<tr class="${americanSport?'':(t.pos<=2?'qual':t.pos===3?'third':'')}"><td><div class="gteam teamClickable" role="link" tabindex="0" data-team="${esc(t.name||'')}" onclick="openTeamModal(this.dataset.team)"><span class="pos">${t.pos||''}</span>${esc(t.name)} ${t.live?'<span class="liveMark">*</span>':''}${q}</div></td>${americanSport?`<td>${t.rating!=null?Number(t.rating).toFixed(2):'—'}</td>`:''}${['NCAAF','NCAAM'].includes(DATA.comp_key)?`<td><b>${esc(t.conf_record||'0-0')}</b></td><td>${Math.max(0,(Number(t.w)||0)-(t.cw||0))}-${Math.max(0,(Number(t.l)||0)-(t.cl||0))}</td><td>${Number(t.w)||0}-${Number(t.l)||0}</td>`:''}${_collegeTable()?'':`<td>${t.pld??'—'}</td><td>${t.w??'—'}</td>${groupsTwoWay?'':`<td>${t.d??'—'}</td>`}<td>${t.l??'—'}</td>`}${averages?averages(t):_tableLacksPoints(g)?'':`<td>${t.gf??'—'}</td><td>${t.ga??'—'}</td><td>${t.gd??'—'}</td>`}<td><b>${americanSport?winPct(t):(t.pts??'—')}</b></td><td class="form">${esc(t.form||'')}</td></tr>`}).join('')}</tbody></table></div>`).join('')}

/* Why a team sits where it does this week, in results rather than numbers.
   A power rating answers "how good is this team now", and fans read a
   surprising order as a bug or an agenda unless the games behind it are shown
   (docs/research/2026-11-20-fan-complaints.md, findings 1 and 2). These are
   the team's finals in the seven days ending at the ratings edition, each with
   the chance the model gave the team in its locked pick before kickoff, read
   from the same graded record the Scorecard shows. Nothing here forecasts. */
// Asked for every row of the ratings table, twice (hover text and panel).
// Each call scanned every result of the season and re-split every graded
// pick's event name, which on the 365-team basketball table was ~800ms of a
// Rankings build. The week's results and the sport's picks are now indexed
// once per table edition; every match still goes through the same test
// (teamKey equality or bbNameMatches) in the same order, so the games and
// chances are exactly the ones the full scan found.
const RATING_WEEK_INDEX=new WeakMap();
function ratingWeekIndex(table){
  const edition=String(table?.published_on||'');
  const end=Date.parse(edition+'T12:00:00Z');
  if(!Number.isFinite(end))return null;
  const from=new Date(end-7*864e5).toISOString().slice(0,10);
  // The table names the sport, not whichever board happens to be open: both
  // sports have a "Duke Blue Devils".
  const sport=typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'&&table===MATCHDAY_NCAAM_RANKINGS?'ncaam':'ncaaf';
  const results=(typeof MATCHDAY_ENGINE_RESULTS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_RESULTS))?MATCHDAY_ENGINE_RESULTS:[];
  const picks=(typeof MATCHDAY_ENGINE_SCORECARD!=='undefined'&&MATCHDAY_ENGINE_SCORECARD?.sports?.[sport]?.recent)||[];
  const cached=RATING_WEEK_INDEX.get(table);
  if(cached&&cached.edition===edition&&cached.results===results&&cached.picks===picks)return cached;
  // bbNameMatches needs one name's first word to be a prefix of the other's,
  // so both start with the same character; teamKey equality is indexed apart.
  const firstChar=n=>(bbNameWords(n)[0]||'')[0]||'';
  const byFirst=new Map(),byKey=new Map(),add=(map,k,i)=>{if(!k)return;let l=map.get(k);if(!l)map.set(k,l=[]);if(l[l.length-1]!==i)l.push(i)};
  const week=results.filter(r=>String(r.sport||'').toLowerCase()===sport&&r.played_on>from&&r.played_on<=edition);
  week.forEach((r,i)=>{for(const side of [r.home,r.away]){add(byFirst,firstChar(side),i);add(byKey,teamKey(side),i)}});
  const DAY=864e5,pickDays=new Map();
  const parsed=picks.map((p,i)=>({p,i,ms:Date.parse(p.starts_at),sides:String(p.event_name||'').split(/ at | vs\.? /)}));
  parsed.forEach(x=>{if(Number.isFinite(x.ms))add(pickDays,Math.floor(x.ms/DAY),x)});
  const index={edition,results,picks,week,byFirst,byKey,parsed,pickDays,memo:new Map()};
  RATING_WEEK_INDEX.set(table,index);return index;
}
function ratingWeekGames(name,table){
  if(!name)return [];
  const index=ratingWeekIndex(table);if(!index)return [];
  const hit=index.memo.get(name);if(hit)return hit.slice();
  const same=(a,b)=>teamKey(a)===teamKey(b)||bbNameMatches(a,b);
  const first=(bbNameWords(name)[0]||'')[0]||'';
  const candidates=[...new Set([...(index.byFirst.get(first)||[]),...(index.byKey.get(teamKey(name))||[])])].sort((a,b)=>a-b);
  const DAY=864e5;
  const games=candidates.map(i=>index.week[i])
    .filter(r=>same(r.home,name)||same(r.away,name))
    .sort((a,b)=>String(a.kickoff||a.played_on).localeCompare(String(b.kickoff||b.played_on)))
    .map(r=>{
      const home=same(r.home,name),mine=Number(home?r.home_score:r.away_score),theirs=Number(home?r.away_score:r.home_score);
      const day=Date.parse(r.played_on+'T12:00:00Z');
      // Pick names differ from result names ("Michigan St" / "Michigan State"),
      // and a team plays at most once a day, so the team plus the date is the key.
      const near=[];
      if(Number.isFinite(day))for(let d=Math.floor((day-1.5*DAY)/DAY);d<=Math.floor((day+1.5*DAY)/DAY);d++)near.push(...(index.pickDays.get(d)||[]));
      const pick=near.sort((a,b)=>a.i-b.i)
        .filter(x=>x.sides.some(side=>same(side,name))&&Math.abs(x.ms-day)<1.5*DAY)
        .sort((a,b)=>Math.abs(a.ms-day)-Math.abs(b.ms-day))[0]?.p;
      const p=Number(pick?.probability_pct);
      const chance=pick&&Number.isFinite(p)?(same(pick.selection,name)?p:100-p):null;
      // The market's price on the locked pick, turned to this team's side; 0 and
      // 100 are a missing price, not a probability.
      const mk=Number(pick?.market_probability_pct);
      const market=pick&&Number.isFinite(mk)&&mk>0&&mk<100?(same(pick.selection,name)?mk:100-mk):null;
      // Football results carry the engine's play-by-play; basketball has none.
      const pm=r.play_metrics,plays=pm?.home&&pm?.away?{mine:home?pm.home:pm.away,theirs:home?pm.away:pm.home}:null;
      return {opponent:home?r.away:r.home,home,neutral:!!r.neutral,won:mine>theirs,mine,theirs,chance,market,plays,played_on:r.played_on};
    });
  index.memo.set(name,games);return games.slice();
}
// A 99.7% chance is not a certainty, so it never rounds to 100.
const ratingChancePct=c=>c>=99.5?'>99%':c<0.5?'<1%':Math.round(c)+'%';
// One line for a hover title: the move, then the games behind it.
function ratingWhyText(row,table){
  const m=Number(row?.movement);
  const games=ratingWeekGames(row?.name,table);
  const move=!Number.isFinite(m)?'':m>0?`Up ${m}`:m<0?`Down ${-m}`:'Unchanged';
  const list=games.map(g=>`${g.won?'beat':'lost to'} ${g.opponent} ${g.mine}–${g.theirs}${g.chance!=null?` (model gave ${ratingChancePct(g.chance)} before kickoff)`:''}`).join('; ');
  if(list)return `${move?move+': ':''}${list}`;
  return move&&m!==0?`${move}: did not play; teams around it moved`:move;
}
// extra: other finals to list with this week's, as {ms,html}; newest first.
function ratingWhyHTML(row,table,extra=[]){
  if(!row)return '';
  const games=ratingWeekGames(row.name,table);
  const m=Number(row.movement);
  const move=!Number.isFinite(m)?'':m>0?`<b class="tpUp">▲${m}</b> to #${row.rank}`:m<0?`<b class="tpDown">▼${-m}</b> to #${row.rank}`:`unchanged at #${row.rank}`;
  const pre=Number(row.preseason_rank)>0?`preseason #${Number(row.preseason_rank)}`:'';
  const rows=games.map(g=>({ms:Date.parse(g.played_on),html:`<div class="tpRecentRow"><i class="tpDot ${g.won?'W':'L'}">${g.won?'W':'L'}</i><span class="tmOpp">${typeof teamMark==='function'?teamMark(g.opponent,'tmOppMark'):''}<span>${g.home||g.neutral?'vs':'@'} ${esc(g.opponent)}</span></span><b>${g.mine}-${g.theirs}</b><span class="tpFaint">${typeof tmDay==='function'?`${esc(tmDay(g.played_on))} · `:''}${g.chance!=null?`model ${ratingChancePct(g.chance)}`:'no pick'}</span></div>`}))
    .concat(extra).sort((a,b)=>b.ms-a.ms).map(x=>x.html).join('');
  const quiet=!games.length&&Number.isFinite(m)&&m!==0?`<div class="tpWhyNote">Did not play this week; moved because teams around it did.</div>`:'';
  const head=[move&&`${move} this week`,pre].filter(Boolean).join(' · ');
  if(!head&&!rows)return '';
  return `<div class="tpSeclbl">Recent games <span class="tpFaint">· ${head}</span></div>${rows}${quiet}`;
}

/* The published power rating, on the Conferences tab.
   The tab previously held conference tables only, so the ranking that the whole
   site is built on existed nowhere outside the home board. This renders the
   full rated table -- not just the 25 -- because the handoff carries every
   rated team and "who is 61st" is a real question a conference table cannot
   answer.

   Strength of schedule sits beside every rating, and the move column shows the
   change against last week's edition once there is one to compare with. */
const POWER_ROWS=40;
// The nickname is its own element, so a phone can show the school on one line.
function powerName(name){
  const short=typeof homeShort==='function'?homeShort(name):name;
  return short&&name.startsWith(short+' ')?`${esc(short)}<span class="nick"> ${esc(name.slice(short.length+1))}</span>`:esc(name);
}
// Which teams the table shows: the same choices as Research, kept for this
// table alone. Places stay national, and rows are hidden, never re-rendered.
let POWER_FILTER={sport:'',v:'all'};
const powerFilterValue=()=>POWER_FILTER.sport===currentSportKey()?POWER_FILTER.v:'all';
function powerFilterRows(rows){
  const v=powerFilterValue();let n=0;
  return rows.map(r=>v!=='all'&&!teamFilterFits(r,v)?'powerOut':n++<POWER_ROWS?'':'powerLater');
}
// The provisional teams are all from smaller leagues, so they leave with them.
function powerFilterProvisional(rows){
  const v=powerFilterValue();
  return v==='all'||v==='tier:g5'||v.startsWith('conf:')&&!rows.some(r=>teamFilterFits(r,v)&&teamFilterFits(r,'tier:power'));
}
function powerFilterSet(v){
  POWER_FILTER={sport:currentSportKey(),v:v||'all'};linkView();
  const box=document.querySelector('#view-groups .powerScroll'),rows=collegeRankingTable()?.rankings||[];if(!box)return;
  const states=powerFilterRows(rows);
  [...box.querySelectorAll('tbody tr')].forEach((tr,i)=>{tr.classList.toggle('powerOut',states[i]==='powerOut');tr.classList.toggle('powerLater',states[i]==='powerLater')});
  box.scrollTop=0;
  const more=box.parentElement.querySelector('.pollProvisional');if(more)more.hidden=!powerFilterProvisional(rows);
  const menu=document.querySelector('#view-groups .rsTeamFilter');if(menu)menu.toggleAttribute('data-on',powerFilterValue()!=='all');
}
function powerMoreRows(box){
  if(box.scrollHeight-box.scrollTop-box.clientHeight>1200)return;
  [...box.querySelectorAll('tr.powerLater')].slice(0,POWER_ROWS).forEach(tr=>tr.classList.remove('powerLater'));
}
function collegeRankingTableHTML(){
  const table=String(DATA.comp_key||'').toUpperCase()==='NCAAM'
    ?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null)
    :(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null);
  const rows=table?.rankings||[];
  if(!rows.length)return '';
  const preseason=table?.coverage?.is_preseason_edition||table?.coverage?.first_poll;
  const num=(v,d=2)=>Number.isFinite(Number(v))?Number(v).toFixed(d):'—';
  // Before the season starts the ratings are still calibrating, so week-to-week
  // movement is noise from model changes, not from games.
  // No games played yet (basketball before tip-off) means no movement either.
  const played=rows.some(r=>Number(r.season_games)>0||Number(r.wins)+Number(r.losses)>0);
  const moved=played&&table.season_in_progress!==false&&rows.some(r=>r.movement!=null&&Number.isFinite(Number(r.movement)));
  const recordForRow=teamCurrentRecord;
  // Only the first rows are laid out with the tab; the rest join as the box is
  // scrolled (powerMoreRows). All 365 at once tripled the time to open Rankings.
  const states=powerFilterRows(rows);
  const body=rows.map((r,i)=>`<tr class="${r.rank<=25?'pollRanked':''}${states[i]?' '+states[i]:''}" style="--c:${spotColour({name:r.name})}">`
    +`<td class="pollRank">${r.rank}</td>`
    +(moved?`<td class="pollMove">${movementTag(r).replace(/title="[^"]*"/,`title="${esc(ratingWhyText(r,table))}"`)}</td>`:'')
    +`<td class="pollTeam teamClickable" data-team="${esc(r.name)}" onclick="openTeamModal(this.dataset.team)"><span class="pollTeamInner" role="link" tabindex="0">${teamMark(r.name)}<span>${powerName(r.name)}</span>${r.tier&&r.tier!=='power'?' <i class="pollTier">G5</i>':''}</span></td>`
    +`<td>${esc(r.conference||'—')}</td>`
    +`<td class="pollNum">${num(r.rating)}</td>`
    +`<td class="pollNum">${num(r.sos)}</td>`
    +`<td class="pollNum">${num(r.adj_o,1)}</td>`
    +`<td class="pollNum">${num(r.adj_d,1)}</td>`
    +`<td>${esc(recordForRow(r)||r.record||'')}</td></tr>`).join('');
  const withheld=(table?.withheld||[]).filter(w=>w?.team_name);
  const provisional=withheld.map(w=>`<tr><td>${esc(w.team_name)}</td><td>${num(w.rating)}</td><td>${Number.isFinite(Number(w.fcs_share))?(Number(w.fcs_share)*100).toFixed(1)+'%':'—'}</td></tr>`).join('');
  return `<section class="pollSection">
    <div class="pollScroll powerScroll" onscroll="powerMoreRows(this)" tabindex="0" role="region" aria-label="Power rating, every team"><table class="pollTable powerTable${moved?' hasMove':''}"><thead><tr>
      <th>#</th>${moved?'<th title="Change since last week">Move</th>':''}<th class="isTeam">Team</th><th>Conference</th><th>Rating</th><th>SoS</th><th>Off</th><th>Def</th><th>Rec</th>
    </tr></thead><tbody>${body}</tbody></table></div>
    ${provisional?`<details class="pollProvisional"${powerFilterProvisional(rows)?'':' hidden'}><summary>Provisional teams · ${withheld.length} unranked</summary><div class="pollScroll"><table class="pollTable"><thead><tr><th>Team</th><th>Model rating</th><th>FCS schedule</th></tr></thead><tbody>${provisional}</tbody></table></div></details>`:''}
  </section>`;
}
/* The full ballot on the Conferences tab, above the power rating: every team's
   résumé on the four criteria it was ranked by, and the best résumés left off,
   so leaving a team out reads as a decision rather than an oversight. */
function collegeBallotTableHTML(){
  const b=typeof collegeBallot==='function'?collegeBallot():null;
  if(!b)return '';
  if(b.source==='personal'){
    const rows=b.rankings.map(r=>`<tr${r.rank<=4?' class="pollRanked"':''}><td class="pollRank">${Number(r.rank)}</td><td class="pollTeam teamClickable" data-team="${esc(r.team_name)}" onclick="openTeamModal(this.dataset.team)"><span class="pollTeamInner" role="link" tabindex="0">${teamMark(r.team_name)}<span>${esc(r.team_name)}</span></span></td></tr>`).join('');
    return `<section class="pollSection ballotSection personalBallot"><div class="groupHead">Matchday Terminal Poll<span>not the model · published ${esc(b.published_on||'')}</span></div>
      <div class="pollScroll"><table class="pollTable officialPollTable"><thead><tr><th>#</th><th>Team</th></tr></thead><tbody>${rows}</tbody></table></div>
    </section>`;
  }
  // Same markup as the AP Top 25 table (pollSectionHTML), so the two polls
  // read as one design: rank, movement, team.
  const move=r=>{
    if(r.first_ballot)return '<span class="pollMove same" title="First ballot">—</span>';
    if(r.movement==null)return '<span class="pollMove up" title="Not on last week\'s ballot">new</span>';
    const m=Number(r.movement);
    if(m>0)return `<span class="pollMove up" title="Up ${m} place${m===1?'':'s'}">▲${m}</span>`;
    if(m<0)return `<span class="pollMove down" title="Down ${-m} place${m===-1?'':'s'}">▼${-m}</span>`;
    return '<span class="pollMove same" title="Unchanged">—</span>';
  };
  const body=b.rankings.map(r=>`<tr><td class="pollRank">${Number(r.rank)}</td><td class="pollMoveCell">${move(r)}</td>`
    +`<td><div class="gteam teamClickable" role="link" tabindex="0" data-team="${esc(r.team_name)}" onclick="openTeamModal(this.dataset.team)">`
    +`<span class="code"></span>${esc(r.team_name)}</div></td></tr>`).join('');
  return `<div class="tablewrap officialPoll ballotSection"><div class="groupHead">Matchday Terminal Poll<span>not the model · ${esc(b.published_on||'')} · ranked on résumé</span></div>`
    +`<table class="gtable officialPollTable"><thead><tr><th>#</th><th class="pollMoveCell">Move</th><th>Team</th></tr></thead>`
    +`<tbody>${body}</tbody></table></div>`;
}
function decorateRankingTeamMarks(host){
  host.querySelectorAll('.gteam[data-team]').forEach(cell=>{
    if(cell.querySelector('.teamMark'))return;
    const anchor=cell.querySelector('.code,.flagIcon,.pos');
    if(anchor)anchor.insertAdjacentHTML('afterend',teamMark(cell.dataset.team));
    if(cell.closest('.officialPollTable')){
      cell.style.setProperty('--c',spotColour({name:cell.dataset.team}));
      const text=[...cell.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
      if(text){const el=document.createElement('span');el.className='pollName';el.innerHTML=powerName(text.textContent.trim());text.replaceWith(el)}
    }
  });
  const power=String(DATA.comp_key||'').toUpperCase()==='NCAAM'
    ?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null)
    :(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null);
  const ballot=typeof collegeBallot==='function'?collegeBallot():null;
  [[host.querySelectorAll('.pollSection:not(.ballotSection):not(.officialPoll) .pollTeam'),power?.rankings||[],'name'],
   [host.querySelectorAll('.ballotSection .pollTeam'),ballot?.rankings||[],'team_name']].forEach(([cells,rows,key])=>{
    cells.forEach((cell,i)=>{
      if(cell.querySelector('.teamMark')||!rows[i]?.[key])return;
      (cell.querySelector('.pollTeamInner')||cell).insertAdjacentHTML('afterbegin',teamMark(rows[i][key]));
    });
  });
}
const _renderCollegeGroups=renderGroups;
renderGroups=function(){
  _renderCollegeGroups();
  if(!['NCAAF','NCAAM'].includes(String(DATA.comp_key||'').toUpperCase()))return;
  // Build rankings and conference tables together, then place each in its own view.
  const host=$('#view-groups'),poll=collegeRankingTableHTML();
  if(poll&&!host.querySelector('.pollSection'))host.insertAdjacentHTML('afterbegin',poll);
  const ballotTable=collegeBallotTableHTML();
  if(ballotTable&&!host.querySelector('.ballotSection'))host.insertAdjacentHTML('afterbegin',ballotTable);
  if(!host.querySelector('.rankingsIntro'))host.insertAdjacentHTML('afterbegin',`<section class="rankingsIntro">
    <div class="vhead">Rankings</div>
  </section>`);
  const ballot=host.querySelector('.ballotSection');
  if(ballot&&!host.querySelector('[data-ranking-section="top25"]'))ballot.insertAdjacentHTML('beforebegin',`<div class="seclbl" data-ranking-section="top25">Top 25</div>`);
  const power=host.querySelector('.pollSection:not(.ballotSection):not(.officialPoll)');
  if(power&&!host.querySelector('[data-ranking-section="power"]'))power.insertAdjacentHTML('beforebegin',`<div class="seclbl" data-ranking-section="power">Power Ratings <small class="pageTag">Matchday model</small>${rsTeamFilterMenu(currentSportKey()==='ncaaf',false,powerFilterValue(),'Filter the power ratings','powerFilterSet')}</div>`);
  const conference=host.querySelector('.tablewrap:not(.officialPoll)');
  if(conference&&!host.querySelector('[data-ranking-section="conferences"]'))conference.insertAdjacentHTML('beforebegin',`<div class="seclbl" data-ranking-section="conferences">Conferences</div>`);
  // Conference tables carry no caption: the rating/schedule description
  // belongs to the Power Ratings section, not to every conference.
  document.querySelectorAll('#view-groups .tablewrap:not(.officialPoll) .groupHead span').forEach(el=>el.remove());
  document.querySelectorAll('#view-groups .gtable:not(.officialPollTable)').forEach(table=>{
    table.classList.add('collegeConferenceTable');
    // Thirteen columns cannot share a phone's width; phones scroll sideways.
    if(!table.parentElement.classList.contains('confScroll')){const w=document.createElement('div');w.className='confScroll';table.before(w);w.appendChild(table)}
  });
  document.querySelectorAll('#view-groups .gtable:not(.officialPollTable):not([data-rating-last]) th:nth-child(2)').forEach(th=>{
    th.textContent='Rating · SoS';
    th.title='Opponent-adjusted scoring margin, with the strength of schedule it was earned against.';
  });
  // A rating without its schedule is misleading, so the two never appear apart.
  const table=String(DATA.comp_key||'').toUpperCase()==='NCAAM'
    ?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null)
    :(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null);
  const bySos={};(table?.rankings||[]).forEach(r=>{if(Number.isFinite(Number(r.sos)))bySos[teamKey(r.name)]=Number(r.sos)});
  document.querySelectorAll('#view-groups .gtable:not(.officialPollTable) tbody tr').forEach(tr=>{
    const name=tr.querySelector('.gteam')?.dataset.team||'';
    const cell=tr.closest('table')?.dataset.ratingLast?tr.querySelector('.ratingCol'):tr.children[1];
    // Standings rows carry the short school name ("Wake Forest"), the ratings
    // the full one, so an exact key alone left every SoS tag off.
    let sos=bySos[teamKey(name)];
    if(!Number.isFinite(sos)&&name&&typeof bbNameMatches==='function'){const row=(table?.rankings||[]).find(r=>bbNameMatches(r.name,name));if(row&&Number.isFinite(Number(row.sos)))sos=Number(row.sos)}
    if(cell&&Number.isFinite(sos)&&!cell.querySelector('.sosTag')){
      const tag=document.createElement('i');
      tag.className='sosTag';tag.textContent='SoS '+sos.toFixed(2);
      cell.appendChild(tag);
    }
  });
  // Standings lead with the standings (owner, 2026-12-16: "this should be
  // about standings"): the rating column moves to the end of each row, and a
  // column with no value for any team (rebounds and assists before the
  // provider fills them) is dropped instead of showing a row of dashes.
  document.querySelectorAll('#view-groups .gtable:not(.officialPollTable):not([data-rating-last])').forEach(t=>{
    t.dataset.ratingLast='1';
    t.querySelectorAll('tr').forEach(tr=>{const c=tr.children[1];if(c){c.classList.add('ratingCol');tr.appendChild(c)}});
    const rows=[...t.querySelectorAll('tbody tr')];if(!rows.length)return;
    const heads=[...(t.querySelector('thead tr')?.children||[])];
    for(let i=heads.length-1;i>0;i--){
      const empty=rows.every(tr=>{const v=(tr.children[i]?.textContent||'').trim();return !v||v==='—'||v==='-'});
      if(empty){heads[i].remove();rows.forEach(tr=>tr.children[i]?.remove())}
    }
  });
  // Order is fixed: the model's power rating first, the CFP committee
  // rankings second, the official AP poll third, the personal ballot last. Sections are inserted by separate renderers, so
  // they are moved into place here rather than relying on insertion order.
  // When the poll was last released, so a Sunday-morning visitor can tell
  // last week's poll from this week's (the AP releases Sunday afternoon).
  const _apPollDate=()=>{const d=apPollReleased(DATA.comp_key);const t=d&&new Date(d+'T12:00:00');return t&&!isNaN(t)?` <small class="pageTag">Released ${t.toLocaleDateString('en-US',{month:'short',day:'numeric'})}</small>`:''};
  const apTable=[...host.querySelectorAll('.tablewrap.officialPoll:not(.ballotSection)')].find(el=>isApPollName(el.querySelector('.groupHead')?.childNodes[0]?.textContent));
  if(apTable){
    const stray=apTable.previousElementSibling;
    if(stray?.classList.contains('vhead')&&stray.textContent.trim()==='Rankings')stray.remove();
    if(!host.querySelector('[data-ranking-section="ap"]'))apTable.insertAdjacentHTML('beforebegin',`<div class="seclbl" data-ranking-section="ap">AP Top 25${_apPollDate()}</div>`);
  }
  const cfpTable=[...host.querySelectorAll('.tablewrap.officialPoll')].find(el=>/CFP committee/i.test(el.querySelector('.groupHead')?.textContent||''));
  if(cfpTable&&!host.querySelector('[data-ranking-section="cfp"]'))cfpTable.insertAdjacentHTML('beforebegin','<div class="seclbl" data-ranking-section="cfp">CFP Committee Rankings</div>');
  const group=key=>{const lbl=host.querySelector(`[data-ranking-section="${key}"]`);if(!lbl)return[];const out=[lbl];let n=lbl.nextElementSibling;while(n&&!n.dataset.rankingSection&&!n.classList.contains('vhead')){out.push(n);n=n.nextElementSibling;if(out.length>2)break;}return out;};
  const intro=host.querySelector('.rankingsIntro');
  // The CFP committee table sits directly under the power rating so the two
  // rankings that decide the playoff picture read together, ahead of the AP
  // poll and the personal ballot.
  if(intro){let at=intro;['power','cfp','ap','top25'].forEach(k=>group(k).forEach(el=>{at.after(el);at=el;}));}
  decorateRankingTeamMarks(host);
  const standingsHost=$('#view-standings');
  const conferenceTables=[...host.querySelectorAll('.tablewrap:not(.officialPoll)')];
  standingsHost.innerHTML='<div class="vhead">Conference Standings</div><details class="scMethod"><summary>Methodology <span aria-hidden="true">ⓘ</span></summary><div><p>Ordered by conference record (games against conference opponents only), then head-to-head, overall record and model rating.</p></div></details>';
  // 32 basketball conference tables, almost all below the fold, were laid out
  // and painted in full before the tab could show (~490ms of a first visit).
  // content-visibility:auto (styles.css) skips them until they near the
  // viewport; the placeholder height is the table's real height, worked out
  // there from its number of teams, so the scrollbar stays honest.
  conferenceTables.forEach(table=>{
    table.style.setProperty('--rows',table.querySelectorAll('tbody tr').length);
    table.querySelectorAll('tbody tr').forEach(tr=>tr.style.setProperty('--c',spotColour({name:tr.querySelector('.gteam')?.dataset.team})));standingsHost.appendChild(table)});
  if(!conferenceTables.length)standingsHost.insertAdjacentHTML('beforeend','<div class="empty">No conference standings available yet.</div>');
  else{
    const confs=conferenceTables.map(t=>t.querySelector('.groupHead')?.textContent.trim()).filter(Boolean);
    if(STANDINGS_FILTER.conf&&!confs.includes(STANDINGS_FILTER.conf))STANDINGS_FILTER.conf='';
    standingsHost.querySelector('.scMethod').insertAdjacentHTML('afterend',`<div class="teamsTools fBar standingsTools"><label class="teamsSearch"><span class="srOnly">Find a team</span><input type="search" placeholder="Find a team" value="${esc(STANDINGS_FILTER.q)}" oninput="standingsFilter('q',this.value)" autocomplete="off"></label><label class="fPick"><span>Conference</span><select onchange="standingsFilter('conf',this.value)"><option value="">All conferences</option>${confs.map(c=>`<option value="${esc(c)}"${c===STANDINGS_FILTER.conf?' selected':''}>${esc(c)}</option>`).join('')}</select></label></div>`);
    standingsHost.insertAdjacentHTML('beforeend','<p class="empty standingsNone" hidden>No team matches.</p>');
    standingsApplyFilter();
  }
  const conferenceLabel=host.querySelector('[data-ranking-section="conferences"]');
  if(conferenceLabel?.nextElementSibling?.classList.contains('hint'))conferenceLabel.nextElementSibling.remove();
  conferenceLabel?.remove();
  host.querySelectorAll(':scope > .vhead, :scope > .empty').forEach(el=>el.remove());
  if(!host.querySelector('.pollSection, .officialPoll'))host.insertAdjacentHTML('beforeend','<div class="empty">No rankings available yet.</div>');
};
/* dedup */
// The board loads its sport's full data file, so every match on screen already
// carries the research detail the expanded view reads. The summary payload and
// the per-match hydration it needed went with the merged board.
function openMatchModal(id){const m=BYID[id]||(DATA.matches||[]).find(x=>String(x.id)===String(id));if(!m)return;const modal=ensureMatchModal();const hmeta=t=>esc(teamStandingsMeta(t,m._comp,{form:true}).join(' · '));modal.innerHTML=`<section class="matchSheet" role="dialog" aria-modal="true"><div class="modalHero"><button class="modalClose" onclick="closeMatchModal()" aria-label="Close">×</button><div class="modalStage">${esc(m.stage||'Fixture')} · ${esc(m.status==='LIVE'?'AWAITING FINAL':m.status||'')}</div><div class="modalFixture"><div class="modalTeam"><div class="modalCode">${teamFlagHTML(m.home)}${esc(m.home?.code||'HOME')}</div><div class="modalName">${esc(m.home?.name||'Home')}</div><div class="modalMeta">${hmeta(m.home)}</div></div><div class="modalScore"><div class="bigScore">${esc(scorePlainText(m))}</div><div class="modalStatus">${liveScore(m)?esc(liveScore(m).label):m.status==='LIVE'?'Score shown after final':kickIn(m.kickoff)}</div></div><div class="modalTeam away"><div class="modalCode">${esc(m.away?.code||'AWAY')}${teamFlagHTML(m.away,true)}</div><div class="modalName">${esc(m.away?.name||'Away')}</div><div class="modalMeta">${hmeta(m.away)}</div></div></div></div><div class="modalBody">${details(m)}</div></section>`;modal.classList.add('show');document.body.classList.add('modalOpen')}




/* ===== MODEL PICK REDESIGN — v3 =====
   This override intentionally avoids the old .pick/.fchip markup inside the modal.
   It prevents vertical letters, cramped chips, and overlap. */
/* dedup */
/* dedup */



/* ===== MATCH MODAL + FORECAST BOARD REDESIGN — v4 ===== */
function sportClassMeta(pr,m){
  if(pr?.class_meta)return pr.class_meta;
  // Locked predictions created before class provenance was added keep their
  // immutable snapshot. Derive only the honest display label here; pro-sport
  // legacy "class" values were market proxies, so never present them as a
  // roster/personnel edge.
  const comp=String(m?._comp||DATA.comp_key||'').toUpperCase();
  const labels={NCAAF:'Roster talent edge',NCAAM:'Recruiting edge'};
  return {label:labels[comp]||'Squad edge',coverage:'partial'};
}

/* The engine's own read on one fixture.
   The expanded view previously showed provider stats and a market price and
   nothing from the model that the rest of this site is built on. These are the
   same rated rows the Top 25 and the scatter draw, looked up per team, so the
   number in a matchup and the number in the ranking cannot disagree.

   Strength of schedule sits next to every rating here for the same reason it
   does everywhere else: a rating without the schedule behind it flatters
   whoever played nobody. */
/* The head to head below the forecast: every comparison in one place, in the
   same three columns as the forecast above it -- home value, what the row
   is, away value -- so a reader never has to match a number to a team.

   It replaced three collapsed boxes ("Team comparison", "Market", "More
   detail") that each restated part of the others in a different layout: the
   ratings appeared twice, the market's price sat apart from the forecast it
   is compared with, and nothing showed until a box was opened. The owner
   asked for one flowing view (2026-11-17).

   `higher` says which direction is stronger for that row (null: neither, as
   with schedule strength or a record), and the stronger side is the one
   drawn in full text. */
function tapeRow(label,left,right,lv,rv,higher){
  const lead=higher==null||lv==null||rv==null||lv===rv?'':((higher?lv>rv:lv<rv)?'l':'r');
  return `<div class="tapeRow" role="row"><b role="cell"${lead==='l'?' class="lead"':''}>${esc(left)}</b><span role="rowheader">${esc(label)}</span><b role="cell"${lead==='r'?' class="lead"':''}>${esc(right)}</b></div>`;
}
function tapeGroup(title,rows){return rows?`<div class="tapeGroup" role="rowgroup"><h4>${esc(title)}</h4>${rows}</div>`:''}
function matchupTape(m){
  const homeName=m?.home?.name||'Home',awayName=m?.away?.name||'Away';
  // The header's own lookup. A looser one here took the first name that began
  // the same way: San Diego showed San Diego State's numbers (fixed 2026-12-22).
  const h=teamRatedRow(homeName,m?._comp,teamRecordText(m?.home)),a=teamRatedRow(awayName,m?._comp,teamRecordText(m?.away));
  const n=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
  const f=(v,d)=>n(v)==null?'\u2014':n(v).toFixed(d);
  const ratings=h||a?tapeGroup('Ratings',[
    tapeRow('Power rank',h?.rank?'#'+h.rank:'\u2014',a?.rank?'#'+a.rank:'\u2014',n(h?.rank),n(a?.rank),false),
    tapeRow('Rating',f(h?.rating,2),f(a?.rating,2),n(h?.rating),n(a?.rating),true),
    tapeRow('Offense',f(h?.adj_o,1),f(a?.adj_o,1),n(h?.adj_o),n(a?.adj_o),true),
    tapeRow('Defense',f(h?.adj_d,1),f(a?.adj_d,1),n(h?.adj_d),n(a?.adj_d),false),
    tapeRow('Schedule strength',f(h?.sos,2),f(a?.sos,2),null,null,null),
    tapeRow('Record',h?.record||'\u2014',a?.record||'\u2014',null,null,null),
  ].join('')):'';
  // Talent tiers exist for football programmes only; a basketball game would
  // otherwise borrow the football tier of the same school.
  const football=String(m?._comp||DATA?.comp_key||'').toUpperCase()==='NCAAF';
  const ht=football?rosterTierFor(homeName):null,at=football?rosterTierFor(awayName):null;
  const roster=ht||at?tapeGroup('Roster',tapeRow('Talent',ht||'\u2014',at||'\u2014',null,null,null)):'';
  const advanced=!!m?.advanced_metrics_meta;
  if(!ratings&&!roster&&!advanced)return '';
  const RT=(typeof MATCHDAY_ROSTER_TIERS!=='undefined'&&MATCHDAY_ROSTER_TIERS)||{};
  const notes=['Rating: points better than an average team, schedule-adjusted. Offense and defense: points scored and allowed against an average opponent.'];
  if(roster&&RT.source)notes.push(`Talent: ${RT.source}, ${RT.composite_season||RT.season}.`);
  return `<section class="mTape" aria-label="Head to head"><div class="mTapeHead"><b>${esc(homeName)}</b><span>Head to head</span><b>${esc(awayName)}</b></div>`
    +`<div role="table" aria-label="Head to head: ratings, play and roster">${ratings}<!-- matchday-advanced-profile -->${roster}</div>`
    +`<p class="mTapeNote">${esc(notes.join(' '))}</p></section>`;
}
/* The model read, from the engine the rest of this board already quotes.

   The expanded view rendered `m.prediction` under the heading "Model read".
   That is Matchday's own forecast, not the engine behind the card, the Top 25,
   the rating scatter and the top-pick module -- so a card reading "Florida
   State 54.5%" opened onto a panel reading "TCU 55%": two different models
   under one name, and no way for a reader to tell which one the site stands
   behind. The heading now resolves to the engine's read, and `m.prediction`
   is not shown beside it as a second opinion, for the same reason the card
   stopped stacking two pick rows.

   Matchday publishes college football and college basketball only, and the
   engine covers both, so there is no sport left for a second forecast to serve.
   A fixture it has not modeled gets an empty state rather than another model's
   number under the engine's heading. */
function _bbFirstLetter(name){const first=bbNameWords(name)[0];return first?first[0]:''}
// Positions in the picks list keyed "<kickoff day>|<first letter of a team>".
// Rebuilt when the list is replaced or grows in place.
let _ENGINE_PICK_INDEX={list:null,length:-1,map:null};
function _enginePickIndex(list){
  if(_ENGINE_PICK_INDEX.list===list&&_ENGINE_PICK_INDEX.length===list.length)return _ENGINE_PICK_INDEX.map;
  const map=new Map();
  list.forEach((p,i)=>{
    const d=String(p?.kickoff||'').slice(0,10);
    for(const c of new Set([_bbFirstLetter(p?.home),_bbFirstLetter(p?.away)])){const k=d+'|'+c;if(!map.has(k))map.set(k,[]);map.get(k).push(i)}
  });
  _ENGINE_PICK_INDEX={list,length:list.length,map};
  return map;
}
function engineReadFor(m){
  // Only UPCOMING, matching what the handoff itself will attach: a live
  // forecast on a played game reads as a call that was made in advance.
  if(!m||String(m.status||'').toUpperCase()!=='UPCOMING')return null;
  // Two sources on purpose, as in modTopPick(): a scheduled build attaches the
  // pick to the fixture, a push build does not run the fetch that does, and the
  // handoff is committed either way.
  const list=(typeof MATCHDAY_ENGINE_PICKS!=='undefined')?MATCHDAY_ENGINE_PICKS:null;
  const day=String(m.kickoff||'').slice(0,10);
  if(!list||!list.length||!day)return m.engine_pick||null;
  const sport=String(m._comp||DATA.comp_key||'').toLowerCase();
  // A day either side, for the same reason the results settling allows it: a
  // late kickoff and its listed date land on opposite sides of midnight UTC.
  const days=[day,_bbShiftDay(day,-1),_bbShiftDay(day,1)];
  // Same filter as list.filter(), over only the picks that could pass it: a
  // name match needs the first characters to agree (see bbNameFinder), so the
  // index holds each pick under its kickoff day and both teams' first letters.
  // Scanning the whole list put ~1s of name matching into every Home render.
  const homeName=m.home?.name||m.home,awayName=m.away?.name||m.away;
  const pool=new Set();
  const index=_enginePickIndex(list),letter=_bbFirstLetter(homeName);
  for(const d of days)for(const i of index.get(d+'|'+letter)||[])pool.add(i);
  const candidates=[...pool].sort((a,b)=>a-b).map(i=>list[i]).filter(p=>(!p.sport||!sport||String(p.sport).toLowerCase()===sport)
    &&days.includes(String(p.kickoff||'').slice(0,10))
    &&((bbNameMatches(p.home,homeName)&&bbNameMatches(p.away,awayName))
      ||(bbNameMatches(p.home,awayName)&&bbNameMatches(p.away,homeName))));
  // The two schedules can name a small non-Division I opponent differently
  // ("Bryan (TN)" against "Bryan Lions"). A team cannot play twice within 90
  // minutes, so one matching team at the same tip-off is the game. The pick is
  // renamed to the card's names so every later name check reads it the same way.
  if(!candidates.length){
    const t=Date.parse(m.kickoff);
    for(const d of days)for(const i of index.get(d+'|'+_bbFirstLetter(awayName))||[])pool.add(i);
    const near=[...pool].map(i=>list[i]).filter(p=>(!p.sport||!sport||String(p.sport).toLowerCase()===sport)
      &&Math.abs(Date.parse(p.kickoff)-t)<=90*60000
      &&(bbNameMatches(p.home,homeName)||bbNameMatches(p.away,awayName)||bbNameMatches(p.home,awayName)||bbNameMatches(p.away,homeName)));
    if(near.length===1){
      const p=near[0],same=bbNameMatches(p.home,homeName)||bbNameMatches(p.away,awayName);
      const map={[p.home]:same?homeName:awayName,[p.away]:same?awayName:homeName},to=n=>map[n]??n;
      candidates.push({...p,home:to(p.home),away:to(p.away),pick_name:to(p.pick_name),
        sides:Array.isArray(p.sides)?p.sides.map(s=>({...s,selection:to(s.selection)})):p.sides});
    }
  }
  if(m.engine_pick)candidates.push(m.engine_pick);
  return basketballMarketPick(candidates.sort((a,b)=>(Date.parse(b.generated_at||'')||0)-(Date.parse(a.generated_at||'')||0))[0]||null,m);
}
/* How it played. A finished game has no live read to show, so the space goes
   to what happened: each team's plays, expected points per play and success
   rate from the engine's own play-by-play (result.play_metrics), and whether
   the scoreboard winner also won on efficiency. Basketball reads the four
   factors from its box scores (result.box_rates). Nothing here is a forecast. */
function playedResultFor(m){
  const list=(typeof MATCHDAY_ENGINE_RESULTS!=='undefined')?MATCHDAY_ENGINE_RESULTS:[];
  const day=String(m?.kickoff||'').slice(0,10);if(!day||!list.length)return null;
  const days=[day,_bbShiftDay(day,-1),_bbShiftDay(day,1)];
  const home=m.home?.name||m.home,away=m.away?.name||m.away;
  const r=list.find(x=>(x.play_metrics||x.box_rates)&&days.includes(String(x.played_on||x.kickoff||'').slice(0,10))
    &&((bbNameMatches(x.home,home)&&bbNameMatches(x.away,away))||(bbNameMatches(x.home,away)&&bbNameMatches(x.away,home))));
  if(!r)return null;
  // Orient to the card: the card's home team is always the left side.
  const flipped=!bbNameMatches(r.home,home);
  const pm=r.play_metrics||r.box_rates;
  return {pace:r.box_rates?.possessions,home:{name:home,score:Number(flipped?r.away_score:r.home_score),...(flipped?pm.away:pm.home)},
          away:{name:away,score:Number(flipped?r.home_score:r.away_score),...(flipped?pm.home:pm.away)}};
}
function howItPlayedPanel(m){
  if(String(m?.status||'').toUpperCase()!=='FINISHED')return '';
  const g=playedResultFor(m);if(!g)return '';
  // Short names, unless both teams shorten to the same word (Louisiana Tech vs
  // Louisiana): then the full names, or the verdict names one team twice.
  const H=g.home,A=g.away,rs=n=>typeof rsShortName==='function'?rsShortName(n):n;
  const clash=rs(H.name)===rs(A.name),short=n=>clash?n:rs(n);
  const sgn=(v,d)=>{const n=Number(v);if(!Number.isFinite(n))return '—';const r=Number(n.toFixed(d));return r===0?(0).toFixed(d):(r>0?'+':'−')+Math.abs(r).toFixed(d)};
  // One row per measure: both values, and a split bar showing each side's
  // share. EPA can be negative, so its bar compares the two values on a
  // shared scale centred between them rather than as a share of a total.
  const row=(label,h,a,fmt,kind,low)=>{
    let hs=50;
    if(kind==='share'){const t=Math.abs(h)+Math.abs(a);hs=t?Math.abs(h)/t*100:50}
    else{const span=Math.max(0.2,Math.abs(h-a)*2);hs=Math.max(8,Math.min(92,50+(h-a)/span*50))}
    const hw=low?h<a:h>a,aw=low?a<h:a>h;
    return `<div class="hipRow"><b class="${hw?'hipLead':''}">${fmt(h)}</b>`
      +`<div class="hipMid"><span>${label}</span><i class="hipBar"><em class="h${hw?' lead':''}" style="width:${hs.toFixed(1)}%"></em><em class="a${aw?' lead':''}" style="width:${(100-hs).toFixed(1)}%"></em></i></div>`
      +`<b class="${aw?'hipLead':''}">${fmt(a)}</b></div>`;
  };
  const team=(t,side)=>`<div class="hipTeam ${side}">${typeof teamMark==='function'?teamMark(t.name):''}<span>${esc(short(t.name))}</span></div>`;
  const open=`<section class="analystPanel hipPanel"><div class="analystTop"><div class="analystTitle">How it played</div><div class="analystBadge">final</div></div>`
    +`<div class="hipHead">${team(H,'h')}<span class="hipScore">${H.score}–${A.score}</span>${team(A,'a')}</div>`;
  // Basketball: the four factors, from the box score. Turnovers are the one
  // where the smaller number wins, so its lead goes to the lower side.
  if(H.efg!=null&&A.efg!=null){
    const pct=v=>(v*100).toFixed(1)+'%',F=[['Shooting (eFG%)','efg',1],['Turnover rate','tov_rate',-1],['Off. rebound rate','orb_rate',1],['Free-throw rate','ft_rate',1]];
    const won=t=>F.filter(([,k,s])=>s*(t[k]-(t===H?A:H)[k])>0).length,h=won(H),a=won(A),lead=h>a?H:a>h?A:null,n=Math.max(h,a);
    return open+row('Points per 100 possessions',H.points_per_100,A.points_per_100,v=>v.toFixed(1),'share')
      +F.map(([label,k,s])=>row(label,H[k],A[k],pct,'share',s<0)).join('')
      +`<p class="hipVerdict">${lead?`${esc(short(lead.name))} won ${n===4?'all four':['','one','two','three'][n]} of the four factors`:'The four factors were split evenly'} in a ${Math.round(g.pace)}-possession game.</p></section>`;
  }
  const effH=Number(H.epa_per_play),effA=Number(A.epa_per_play);
  const scoreWinner=H.score>A.score?H:A.score>H.score?A:null;
  const effWinner=effH>effA?H:effA>effH?A:null;
  const gap=Math.abs(effH-effA);
  const verdict=!effWinner?'Dead level on efficiency.'
    :scoreWinner&&scoreWinner!==effWinner
      ?`${esc(short(scoreWinner.name))} won on the scoreboard, but ${esc(short(effWinner.name))} was more efficient by ${gap.toFixed(2)} EPA per play.`
      :`${esc(short(effWinner.name))} won the efficiency battle by ${gap.toFixed(2)} EPA per play${scoreWinner?' and the game':''}.`;
  return open+row('EPA per play',effH,effA,v=>sgn(v,2),'diff')
    +row('Success rate',Number(H.success_rate),Number(A.success_rate),v=>Number.isFinite(v)?Math.round(v*100)+'%':'—','share')
    +row('Total EPA',Number(H.epa_total),Number(A.epa_total),v=>sgn(v,1),'diff')
    +row('Plays',Number(H.plays),Number(A.plays),v=>Number.isFinite(v)?String(v):'—','share')
    +`<p class="hipVerdict">${verdict}</p></section>`;
}
/* Final summary. Play-by-play reaches the results feed a few days late and
   never for some games, and a finished game must not fall back to a "model
   read" panel. What is always known after the whistle: the score, the pick
   the engine locked, and both teams' ratings. The ratings imply a margin
   (no home-field term); the summary states how far the result landed from it. */
// The graded picks by date, each with its place in the record: every result
// card looks its pick up, and only that day's picks can be the one.
let _LOCKED_PICK_DAYS=null;
function lockedPicksOn(recent,days){
  if(_LOCKED_PICK_DAYS?.recent!==recent){
    const byDay=new Map();
    recent.forEach((r,i)=>{const d=String(r.starts_at||'').slice(0,10);if(!byDay.has(d))byDay.set(d,[]);byDay.get(d).push({r,i})});
    _LOCKED_PICK_DAYS={recent,byDay};
  }
  return [...new Set(days)].flatMap(d=>_LOCKED_PICK_DAYS.byDay.get(d)||[]).sort((a,b)=>a.i-b.i).map(x=>x.r);
}
function bbLockedPickFor(m){
  const sc=typeof MATCHDAY_ENGINE_SCORECARD!=='undefined'?MATCHDAY_ENGINE_SCORECARD:null;
  const sport=String(m._comp||DATA.comp_key||'').toLowerCase();
  const recent=sc?.sports?.[sport]?.recent||[];
  const day=String(m.kickoff||'').slice(0,10);if(!day)return null;
  const days=[day,_bbShiftDay(day,-1),_bbShiftDay(day,1)];
  const home=m.home?.name||m.home,away=m.away?.name||m.away;
  return lockedPicksOn(recent,days).find(r=>{
    const [a,h]=String(r.event_name||'').split(' at ');
    return h&&((bbNameMatches(h,home)&&bbNameMatches(a,away))||(bbNameMatches(h,away)&&bbNameMatches(a,home)));
  })||lockedPickSpelledOtherwise(recent,days,m,home,away);
}
/* The record writes "Alabama St Hornets" and "UMKC Kangaroos" where the
   schedule writes "Alabama State" and "Kansas City", and the window then left
   its pick out (Build 1229A). Both teams by rating, or one team with the same
   hour and final; the pick comes back under the schedule's own name. */
function lockedPickSpelledOtherwise(recent,days,m,home,away){
  const at=Date.parse(m.kickoff),found=[];
  for(const r of lockedPicksOn(recent,days)){
    const [a,h]=String(r.event_name||'').split(' at ');if(!h)continue;
    const straight=+sameTeamInGame(h,home)+ +sameTeamInGame(a,away),flipped=+sameTeamInGame(h,away)+ +sameTeamInGame(a,home),n=Math.max(straight,flipped);
    if(n<2&&!(n===1&&Math.abs(Date.parse(r.starts_at)-at)<=90*6e4&&sameFinal(r.score,[m.score?.home,m.score?.away])))continue;
    const homeSide=straight>=flipped?h:a;
    found.push({n,r:{...r,selection:r.selection===homeSide?home:r.selection===(homeSide===h?a:h)?away:r.selection}});
  }
  found.sort((x,y)=>y.n-x.n);
  return found.length&&(found[0].n===2||found.length===1)?found[0].r:null;
}
function finalSummaryPanel(m){
  if(String(m?.status||'').toUpperCase()!=='FINISHED')return '';
  const hs=Number(m.score?.home),as=Number(m.score?.away);
  if(!Number.isFinite(hs)||!Number.isFinite(as))return '';
  const home=m.home?.name||m.home,away=m.away?.name||m.away;
  const rows=(typeof collegeRankingTable==='function'?collegeRankingTable()?.rankings:null)||[];
  const find=n=>rows.find(r=>bbNameMatches(r.name,n))||null;
  const H={name:home,score:hs,r:find(home)},A={name:away,score:as,r:find(away)};
  const rs=n=>typeof rsShortName==='function'?rsShortName(n):n;
  const short=n=>rs(home)===rs(away)?n:rs(n);
  const num=v=>{const n=Number(v);return Number.isFinite(n)?n:null};
  // The pick is the engine's locked one from its scorecard. m.prediction is
  // the retired in-house model and is never shown as Matchday's call.
  const winner=hs>as?'h':as>hs?'a':null;
  const bb=bbLockedPickFor(m);
  const pickSide=bb?(bbNameMatches(bb.selection,home)?'h':bbNameMatches(bb.selection,away)?'a':null):null;
  const tile=(cls,label,big,small)=>`<div class="fsTile${cls}"><small>${label}</small><b>${big}</b>${small?`<span>${small}</span>`:''}</div>`;
  const pick=pickSide&&winner?tile(pickSide===winner?' hit':' miss','Matchday&rsquo;s pick',pickSide===winner?'Correct':'Missed',`${esc(short(bb.selection))}${Number.isFinite(Number(bb.probability_pct))?` at ${Math.round(Number(bb.probability_pct))}%`:''}`):'';
  // One game has one surprise: actual margin minus the margin the two season
  // ratings implied. Stating it per team only mirrors the same number.
  const hr=num(H.r?.rating),ar=num(A.r?.rating);
  let story='';
  if(hr!=null&&ar!=null){
    const exp=hr-ar,act=hs-as,diff=act-exp;
    const by=(v,d)=>Math.abs(v)<0.05?'Even':`${esc(short(v>0?home:away))} by\u00a0${Math.abs(v).toFixed(d)}`;
    story=tile('','Expected',by(exp,1),'Season ratings')
      +tile('','Result',by(act,0),Math.abs(diff)<0.05?'Exactly as expected':`${esc(short(diff>0?home:away))} ${Math.abs(diff).toFixed(1)} better than expected`);
  }
  // The window's header already shows both teams and the score, and Head to
  // Head below lists the ratings, so neither is repeated here.
  const ratings=hr!=null&&ar!=null?'<p class="fsNote">Play-by-play efficiency is not available for this game.</p>':'';
  return `<section class="analystPanel hipPanel fsPanel"><div class="analystTop"><div class="analystTitle">Final summary</div></div>`
    +(pick||story?`<div class="fsTiles">${pick}${story}</div>`:'')+ratings+`</section>`;
}
/* Every finished game gets the same window, in the same order: the result and
   Matchday's locked pick, what the ratings expected, then how it played. It
   used to show only one of the three -- whichever had data -- so one game read
   as an efficiency chart, the next as a sentence, the next as "no model". */
function finishedPanel(m){
  if(String(m?.status||'').toUpperCase()!=='FINISHED')return '';
  const summary=finalSummaryPanel(m),played=howItPlayedPanel(m);
  if(!summary&&!played)return '';
  const rows=played?played.replace(/^[\s\S]*?<div class="hipHead">/,'<div class="hipHead">').replace(/<\/section>$/,''):'';
  const body=summary
    ?(played?summary.replace(/<p class="fsNote">[\s\S]*?<\/p>/,''):summary).replace(/<\/section>$/,'')
    :`<section class="analystPanel hipPanel fsPanel"><div class="analystTop"><div class="analystTitle">Final summary</div></div>`;
  // Some games against FCS (football) or non-Division I (basketball) opponents
  // carry no rating, pick or play-by-play; say so
  // rather than leave an empty box.
  const small=String(m._comp||DATA.comp_key||'').toUpperCase()==='NCAAM'?'non-Division I':'FCS';
  const unread=leftOutOfRecord(m._comp||DATA.comp_key)
    ?`Games against ${small} opponents are not graded, so there is no graded pick or play-by-play for this one.`
    :`There is no locked pick or play-by-play for this one, as with some games against ${small} opponents.`;
  const empty=!rows&&!/hipVerdict|fsNote|fsTile/.test(body)
    ?`<p class="hipVerdict">Final: ${esc(m.home?.name||'Home')} ${Number(m.score?.home)}, ${esc(m.away?.name||'Away')} ${Number(m.score?.away)}. ${unread}</p>`:'';
  // Basketball has a box score, not play-by-play, so its waiting line says so.
  const said=String(m._comp||DATA.comp_key||'').toUpperCase()==='NCAAM'?body.replace('Play-by-play efficiency is not available for this game.','Game stats are not available for this game yet.'):body;
  return said+empty+(rows?`<div class="fsPlayed"><span class="fsPlayedLabel">How it played</span>${rows}</div>`:'')+`</section>`;
}
function engineNoReadPanel(){
  return `<section class="analystPanel"><div class="analystTop"><div class="analystTitle">Model read</div>`
    +`<div class="analystBadge">not modeled</div></div>`
    +`<div class="emptyForecast">No model prediction is available for this fixture yet; `
    +`the opponent-adjusted ratings for both teams are in the matchup table below.</div></section>`;
}
function _bbNum(v){const n=Number(v);return Number.isFinite(n)?n:null;}
function _bbPct(v,d=1){const n=_bbNum(v);return n==null?'\u2014':chanceShown(n).toFixed(d)+'%';}
function _bbStamp(v){const t=Date.parse(v||'');return Number.isFinite(t)?new Date(t).toLocaleString(uiLocale(),{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';}
/* The engine's projected final, oriented to this fixture by team name (the
   handoff's home/away can be the reverse of the board's). */
function projectedPoints(m,p){
  const s=p?.projected_score;if(!s||!Number.isFinite(Number(s.home))||!Number.isFinite(Number(s.away)))return null;
  const homeName=s.home_name||p.home;
  const flipped=homeName&&m.home?.name&&!bbNameMatches(homeName,m.home.name)&&bbNameMatches(homeName,m.away?.name);
  return {home:Number(flipped?s.away:s.home),away:Number(flipped?s.home:s.away)};
}
/* The forecast as a head to head. Each number sits under its own team, in the
   header's order (home on the left, away on the right), so nothing has to be
   matched to a name by reading: win chance, projected score and the market's
   price for the same game, one row each.

   It used to show the favoured team's name in headline type with one number
   beside it. A 50.7% pick is a coin flip, and the other side's 49.3% is the
   only thing on the panel that says so. */
/* The forecast's numbers for one game, oriented to this game's home and away.
   The game window's panel and its share card both read them from here. */
function engineForecastNumbers(m,p){
  const homeName=m.home?.name||'Home',awayName=m.away?.name||'Away';
  // A missing number stays missing: Number(null) is 0, which once printed a
  // "0.0%" market price for a game that had none.
  const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
  // Oriented by the forecast's own home/away flags, not by spelling. The
  // engine can write "Murray St" where the board says "Murray State", and a
  // name lookup then lost one team's number and the market row with it. The
  // forecast's home is matched to this game's home once, as engineReadFor did.
  const same=!(p.home&&bbNameMatches(p.home,awayName)&&!bbNameMatches(p.home,homeName));
  const flag=h=>(p.sides||[]).find(s=>s.is_home===h);
  let fh=num(flag(true)?.model_pct),fa=num(flag(false)?.model_pct);
  if(fh==null&&fa!=null)fh=100-fa;
  if(fa==null&&fh!=null)fa=100-fh;
  const pickFH=p.pick==='h'?true:p.pick==='a'?false:(bbNameMatches(p.pick_name,p.home)?true:bbNameMatches(p.pick_name,p.away)?false:null);
  const model=num(p.model_pct);
  if(fh==null&&model!=null&&pickFH!=null){fh=pickFH?model:100-model;fa=100-fh}
  let hp=same?fh:fa,ap=same?fa:fh;
  const pickHome=pickFH==null?null:(pickFH===same);
  // The market price belongs to the picked team; without knowing which side
  // that is, it is left off rather than put under the wrong name.
  const price=pickHome==null?null:num(p.market_pct);
  const hm=price==null?null:(pickHome?price:100-price),am=price==null?null:100-hm;
  const pts=projectedPoints(m,p);
  const fav=hp!=null&&ap!=null&&hp!==ap?(hp>ap?'home':'away'):'';
  return {homeName,awayName,hp,ap,hm,am,pts,fav,num};
}
function engineModelRead(m,p){
  const engine=p.model_name||'Matchday model',when=_bbStamp(p.generated_at);
  const {homeName,awayName,hp,ap,hm,am,pts,fav,num}=engineForecastNumbers(m,p);
  const cell=(text,lead)=>`<b role="cell"${lead?' class="lead"':''}>${text}</b>`;
  const row=(cls,left,label,right,leftLeads,rightLeads)=>`<div class="h2hRow ${cls}" role="row">${cell(left,leftLeads)}<span role="rowheader">${label}</span>${cell(right,rightLeads)}</div>`;
  const rows=[
    `<div class="h2hRow h2hTeams" role="row"><b role="columnheader">${esc(homeName)}</b><span></span><b role="columnheader">${esc(awayName)}</b></div>`,
    row('h2hWin',_bbPct(hp),'Win chance',_bbPct(ap),fav==='home',fav==='away'),
    hp!=null&&ap!=null?`<div class="h2hBar" aria-hidden="true"><i${fav==='home'?' class="lead"':''} style="flex-basis:${hp.toFixed(1)}%"></i><i${fav==='away'?' class="lead"':''} style="flex-basis:${ap.toFixed(1)}%"></i></div>`:'',
    pts?row('h2hScore',pts.home,'Projected score',pts.away,pts.home>pts.away,pts.away>pts.home):'',
    hm!=null?row('h2hMarket',_bbPct(hm),'Market',_bbPct(am)):'',
  ].join('');
  // No line under the table: it restated the projected score as a margin and
  // a total ("Liberty by 13 · 47 points"), which the 30-17 row already says.
  // The market's book count lives in the help text with the rest of the basis.
  const x=m.markets?.['1x2']||{};
  const books=hm!=null&&num(x.books)?` It is the consensus of ${num(x.books)} books.`:'';
  return `<section class="analystPanel h2hPanel"><div class="analystTop"><div class="analystTitle">Live forecast</div>`
    +`${hp!=null&&ap!=null&&typeof rsShareBtn==='function'?rsShareBtn('game',{match:m.id}):''}<details class="readHelp"><summary aria-label="About this forecast">?</summary><p>${esc(engine)}${when?` · ${esc(when)}`:''}${p.model_version?` · ${esc(p.model_version)}`:''}. The model's last forecast at least an hour before kickoff is the one graded.${hm!=null?` Market is the sportsbook price with its margin removed, read as a win chance.${books}`:''}</p></details></div>`
    +`<div class="h2h" role="table" aria-label="Head to head: win chance, projected score and market">${rows}</div>`
    +`</section>`;
}
/* Share card for the game window (research-share.js draws it): Matchday's own
   forecast only, both teams with win chance and projected score. No market
   figure goes on a shared image. */
function gameShareSpec(id){
  const m=(typeof BYID!=='undefined'&&BYID[id])||(DATA.matches||[]).find(x=>String(x.id)===String(id));if(!m)return null;
  const p=typeof engineReadFor==='function'?engineReadFor(m):null;if(!p)return null;
  const f=engineForecastNumbers(m,p);if(f.hp==null||f.ap==null)return null;
  const meta=t=>{try{return (teamStandingsMeta(t,m._comp,{})||[]).join(' · ')}catch(e){return ''}};
  const k=Date.parse(m.kickoff||'');
  const when=Number.isFinite(k)?new Date(k).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}):'';
  const short=n=>typeof rsShortName==='function'?rsShortName(n):n;
  const fav=f.hp>=f.ap?[f.homeName,f.awayName]:[f.awayName,f.homeName];
  return {title:f.hp===f.ap?`${short(f.homeName)} and ${short(f.awayName)} are even`:`${short(fav[0])} over ${short(fav[1])}`,name:`${short(f.homeName)} vs ${short(f.awayName)}`,
    rows:typeof shareStatRows==='function'?shareStatRows(f.homeName,f.awayName):[],sub:[f.pts?.home!=null&&f.pts?.away!=null?`Projected ${f.pts.home}–${f.pts.away}`:'',when].filter(Boolean).join(' · '),
    home:{name:f.homeName,meta:meta(m.home),pct:f.hp,pts:f.pts?.home},away:{name:f.awayName,meta:meta(m.away),pct:f.ap,pts:f.pts?.away}};
}
function details(m){
  if(awaitingResult(m))return liveScore(m)&&!liveScore(m).final?liveStatsHTML(m)+gameLinksHTML(m):'<p class="hint">Awaiting a confirmed final score.</p>';
  const bb=engineReadFor(m);
  const read=bb?engineModelRead(m,bb):(finishedPanel(m)||engineNoReadPanel());
  return `<div class="detailGrid v4Detail modernExpandedView"><div class="expandedDecision"><div class="readCard modelReadCard">${read.replace(/<\/section>$/,()=>gamePickHTML(m)+'</section>')}</div></div>${gameLinksHTML(m)}${matchupTape(m)||matchProfilePanel(m)}</div>`;
}
/* dedup */



/* ===== IN-FOCUS PANEL RESTORE — v5 =====
   Keep the expanded match window using the new v4 analyst card,
   but restore the right-side In Focus panel to the original compact read.
   This prevents the large expanded-window model layout from breaking the sidebar. */
/* dedup */
