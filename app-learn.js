/* Learn: in-depth lessons on the numbers the rest of the site shows.

   The page is a topic-led library of lesson cards. A card opens the lesson in its own window: several short
   sections, a chart drawn from the same live data, and links into the part of
   the site the lesson explains. Every figure comes from data the site already
   publishes; a missing feed leaves its chart out rather than inventing one. */
(function(){
  // Named one by one: the page's security policy blocks eval(), and these are
  // top-level consts, which window[name] cannot see.
  const FEEDS={
    MATCHDAY_CFB_RANKINGS:()=>typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null,
    MATCHDAY_NCAAM_RANKINGS:()=>typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null,
    MATCHDAY_TRDLAB_NCAAM_PROFILES:()=>typeof MATCHDAY_TRDLAB_NCAAM_PROFILES!=='undefined'?MATCHDAY_TRDLAB_NCAAM_PROFILES:null,
    MATCHDAY_TRDLAB_PICKS:()=>typeof MATCHDAY_TRDLAB_PICKS!=='undefined'?MATCHDAY_TRDLAB_PICKS:null,
    MATCHDAY_TRDLAB_RESULTS:()=>typeof MATCHDAY_TRDLAB_RESULTS!=='undefined'?MATCHDAY_TRDLAB_RESULTS:null,
    MATCHDAY_TRDLAB_SCORECARD:()=>typeof MATCHDAY_TRDLAB_SCORECARD!=='undefined'?MATCHDAY_TRDLAB_SCORECARD:null,
  };
  const g=n=>FEEDS[n]();
  const cfb=()=>g('MATCHDAY_CFB_RANKINGS')?.rankings||[];
  const hoopsTeams=()=>g('MATCHDAY_TRDLAB_NCAAM_PROFILES')?.teams||{};
  const picks=()=>(g('MATCHDAY_TRDLAB_PICKS')||[]).filter(p=>p.sport==='ncaaf'&&p.model_pct!=null&&Date.parse(p.kickoff||'')>Date.now());
  const card=()=>g('MATCHDAY_TRDLAB_SCORECARD')?.sports?.ncaaf||null;
  const results=()=>(g('MATCHDAY_TRDLAB_RESULTS')||[]).filter(r=>r.play_metrics&&r.play_metrics.home&&r.play_metrics.away&&r.sport==='ncaaf');
  const short=n=>typeof rsShortName==='function'?rsShortName(n):String(n||'');
  // Of this season's football finals on file, how often the team ahead on one
  // stat also won. Ties on the stat, and tied scores, are left out.
  const statWins=key=>{let n=0,w=0;results().forEach(r=>{const h=r.play_metrics.home[key],a=r.play_metrics.away[key];
    if(h==null||a==null||h===a||r.home_score===r.away_score)return;n++;if((h>a)===(r.home_score>r.away_score))w++});return n>=50?{n,pct:Math.round(w/n*100)}:null};
  const mark=n=>typeof teamMark==='function'?teamMark(n):'';
  const f1=v=>Number(v).toFixed(1);
  // Bracketology's snapshot loads on demand; a lesson that reads it re-renders once it arrives.
  let BRK=null;
  const loadBrk=()=>window.MatchdayBracketology?.snapshot?.().then(d=>{if(d)BRK=d;return BRK}).catch(()=>BRK)||Promise.resolve(BRK);
  // Each conference's tournament favourite and its chance, shortest odds first.
  const confFavs=()=>(BRK?.conferences||[]).map(c=>{const e=Object.entries(c.auto_bid_odds||{}).sort((x,y)=>y[1]-x[1])[0];
    return e?{conf:c.conference,name:BRK.teams?.[e[0]]?.team_name||'',p:e[1]}:null}).filter(x=>x&&x.name).sort((x,y)=>y.p-x.p);

  const bars=(rows,{max,fmt=f1,tone='signal'}={})=>{
    const top=max??Math.max(...rows.map(r=>Math.abs(r.value)),1);
    return `<div class="lnBars">${rows.map(r=>`<div class="lnBar"><span class="lnBarName">${r.team?mark(r.team):''}<span>${esc(r.label)}</span></span>`
      +`<i><b class="lnTone-${r.tone||tone}" style="width:${Math.max(3,Math.min(100,Math.abs(r.value)/top*100)).toFixed(1)}%"></b></i>`
      +`<em>${fmt(r.value)}</em></div>`).join('')}</div>`;
  };
  const stat=(big,label)=>`<div class="lnStat"><b>${big}</b><span>${esc(label)}</span></div>`;
  const goSport=(view,sport,label)=>`<a class="lnGo" href="/?view=${view}&sport=${sport}">${esc(label)} <span aria-hidden="true">→</span></a>`;
  const go=(view,label)=>`<button type="button" class="lnGo" onclick="window.__learnClose();setView('${view}')">${esc(label)} <span aria-hidden="true">→</span></button>`;

  const LESSONS=[
    {id:'rating',title:'What a rating is',hook:'One number for how good a team is, and what it is not.',
     figure:()=>{const r=cfb()[0];return r?{big:f1(r.rating),cap:short(r.name)}:null},
     sections:()=>{const top=cfb().slice(0,10),a=top[0],b=cfb()[24];return [
      ['The idea','A rating is how many points a team is better than an average FBS team, on a neutral field. A team rated +20 would be expected to beat an average opponent by about 20. It is built from every game the team has played, with each result adjusted for how strong the opponent was.'],
      ['The top of the board right now',top.length?bars(top.map(t=>({label:short(t.name),team:t.name,value:t.rating}))):''],
      ['Reading two ratings together',a&&b?`Subtract one rating from another to get the expected margin on a neutral field. ${esc(short(a.name))} (${f1(a.rating)}) against ${esc(short(b.name))} (${f1(b.rating)}) works out to about ${f1(a.rating-b.rating)} points. Add about three and a half points for the home team.`:'Subtract one rating from another to get the expected margin on a neutral field, then add about three and a half points for the home team.'],
      ['What it is not','A rating is not a ranking of résumés. A team can rate highly after a narrow loss to a great opponent, and lower after a sloppy win over a weak one. It answers one question: how good is this team now?'],
      ['',go('groups','Open the ratings')]]}},
    {id:'sos',title:'Strength of schedule',hook:'Why a 5-0 team can rank below a 4-1 team.',
     figure:()=>{const r=[...cfb()].filter(x=>x.sos!=null).sort((x,y)=>y.sos-x.sos)[0];return r?{big:f1(r.sos),cap:`${short(r.name)}'s schedule`}:null},
     sections:()=>{const rs=cfb().filter(x=>x.sos!=null),hard=[...rs].sort((x,y)=>y.sos-x.sos).slice(0,5),easy=[...rs].sort((x,y)=>x.sos-y.sos).slice(0,5);return [
      ['The idea','Strength of schedule is the average rating of the opponents a team has played. It is why records alone mislead: going 5-0 against weak teams proves less than going 4-1 against strong ones.'],
      ['Toughest schedules so far',hard.length?bars(hard.map(t=>({label:short(t.name),team:t.name,value:t.sos}))):''],
      ['Easiest schedules so far',easy.length?bars(easy.map(t=>({label:short(t.name),team:t.name,value:t.sos,tone:'muted'}))):''],
      ['How the rating uses it','The rating does not add schedule strength on top; it is already inside. Every result is measured against what an average team would have done against the same opponent, so beating a strong team counts for more and losing to one costs less.'],
      ['',go('news','See Rating vs Schedule on Research')]]}},
    {id:'probability',title:'Win probability',hook:'70% means the favorite loses three times in ten.',
     figure:()=>{const sc=card();return sc?.record?{big:`${Math.round(sc.record.hit_rate_pct)}%`,cap:'of picks won'}:null},
     sections:()=>{const p=picks().find(x=>x.model_pct>=65&&x.model_pct<=80),pct=p?Number(p.model_pct):70,won=Math.round(pct/10);
      const dots=Array.from({length:10},(_,i)=>`<i class="${i<won?'win':'loss'}"></i>`).join(''),bands=card()?.by_confidence||[];return [
      ['The idea','A win probability is how often a team would win if the same game were played many times. It is not a promise that the favorite wins; it says how often it should.'],
      [p?`${short(p.pick_name)} at ${f1(pct)}%, ten times`:'A 70% favorite, ten times',`<div class="lnDots">${dots}</div><p class="lnNote">Played ten times, a ${Math.round(pct)}% favorite loses about ${10-won} of them. When one of those losses happens, the model was not wrong.</p>`],
      ['Did the model mean what it said?',bands.length?`<div class="lnCal">${bands.map(b=>`<div><span>${esc(b.band)}</span><i><b style="width:${b.hit_rate_pct}%"></b><s style="left:${b.expected_hit_rate_pct}%"></s></i><em>${Math.round(b.hit_rate_pct)}%</em></div>`).join('')}</div><p class="lnNote">Each bar is how often picks in that confidence band won; the tick is what the model said. Bars that end near their ticks mean the probabilities can be taken at face value. This is called calibration.</p>`:''],
      ['',go('score','Open the Scorecard')]]}},
    {id:'market',title:'Model vs market',hook:'The betting market is the toughest benchmark there is.',
     figure:()=>{const v=card()?.versus_market?.disagreed_with_market;return v?{big:`${v.wins}–${v.losses}`,cap:'against the market'}:null},
     sections:()=>{const vm=card()?.versus_market||{},rows=[['Agreed with the market',vm.agreed_with_market,'win'],['Disagreed with the market',vm.disagreed_with_market,'muted']].filter(([,b])=>b&&b.picks);return [
      ['The idea','Sportsbook prices, with the bookmaker\'s margin taken out, are the market\'s own win probabilities. A lot of money and information goes into them, so they are very hard to beat. Where a price exists, the published win probability takes some account of it, and the model-only number is shown beside it. Matchday compares against the market as a test of the model, not as betting advice.'],
      ['The record so far',rows.length?bars(rows.map(([l,b,t])=>({label:`${l} · ${b.wins}–${b.losses}`,value:b.hit_rate_pct,tone:t})),{max:100,fmt:v=>`${Math.round(v)}%`}):''],
      ['How to read a disagreement',`When the model and the market agree, the model mostly inherits the market's record: favorites win. The interesting games are the disagreements: they show what the model adds, or costs, beyond backing the favorite.${vm.disagreed_with_market?.picks&&vm.agreed_with_market?.picks?` So far they have won ${Math.round(vm.disagreed_with_market.hit_rate_pct)}% of the time, against ${Math.round(vm.agreed_with_market.hit_rate_pct)}% when the two agreed.`:''} That is why Matchday shows them as games to watch and grade, not as tips.`],
      ['',go('news','See Model–market watch')]]}},
    {id:'efficiency',title:'Football efficiency',hook:'EPA and success rate: who actually played better.',
     figure:()=>{const r=results()[0];if(!r)return null;const v=Number(r.play_metrics.home.epa_per_play);return {big:`${v>=0?'+':''}${v.toFixed(2)}`,cap:`${short(r.home)}, EPA per play`}},
     sections:()=>{const all=results(),r=all.find(x=>Math.sign(x.home_score-x.away_score)!==Math.sign(x.play_metrics.home.epa_per_play-x.play_metrics.away.epa_per_play))||all[0];let ex='';
      if(r){const h=r.play_metrics.home,a=r.play_metrics.away,flip=Math.sign(r.home_score-r.away_score)!==Math.sign(h.epa_per_play-a.epa_per_play);
       ex=bars([{label:short(r.home),team:r.home,value:h.epa_per_play*100},{label:short(r.away),team:r.away,value:a.epa_per_play*100,tone:'muted'}],{fmt:v=>(v>=0?'+':'')+(v/100).toFixed(2)})
        +`<p class="lnNote">${esc(short(r.home))} ${r.home_score}, ${esc(short(r.away))} ${r.away_score}. ${flip?'The more efficient team lost: turnovers and short fields can swing a game against the run of play.':'The more efficient team also won.'}</p>`}
      return [
      ['Expected points added','Every snap starts with an expected number of points, based on down, distance and field position. EPA is how much a play changed that number. A 10-yard gain on 3rd and 5 is worth much more than the same 10 yards on 3rd and 15.'],
      ['Success rate','A simpler measure: the share of plays that kept the offense on schedule. That means gaining about half the yards needed on first down, 70% on second, and all of them on third or fourth.'],
      [r?'Expected points per play in a recent game':'',ex],
      ['',go('results','Open any result for How it played')]]}},
    {id:'basketball',title:'Basketball is different',hook:'Tempo, efficiency and why one game says little.',
     figure:()=>{const t=Object.entries(hoopsTeams()).filter(([,v])=>v.tempo&&v.games>=20).sort((a,b)=>b[1].tempo-a[1].tempo)[0];return t?{big:f1(t[1].tempo),cap:`${short(t[0])} tempo`}:null},
     sections:()=>{const all=Object.entries(hoopsTeams()).filter(([,v])=>v.tempo&&v.games>=20),fast=[...all].sort((a,b)=>b[1].tempo-a[1].tempo).slice(0,4),slow=[...all].sort((a,b)=>a[1].tempo-b[1].tempo).slice(0,4);return [
      ['Possessions, not points','Basketball teams play very different numbers of possessions, so points per game reward fast teams and punish slow ones. Ratings use efficiency instead: points scored and allowed per 100 possessions, adjusted for the opponent.'],
      ['Fastest and slowest teams',all.length?bars([...fast.map(([n,v])=>({label:short(n),team:n,value:v.tempo})),...slow.map(([n,v])=>({label:short(n),team:n,value:v.tempo,tone:'muted'}))],{max:Math.max(...all.map(([,v])=>v.tempo))}):''],
      ['The four factors','Most of a team\'s efficiency comes from four things: shooting (effective field-goal percentage), protecting the ball (turnover rate), second chances (offensive rebounding) and getting to the line (free-throw rate). Open any basketball game to see all four, for and against.'],
      ['One game says little','A season is about thirty games and shooting swings a lot from night to night, so one result moves a basketball rating far less than one football result does.']]}},
    {id:'preseason',title:'Preseason ratings',hook:'The shakiest numbers on the site, and how they are built.',
     figure:()=>{const r=g('MATCHDAY_NCAAM_RANKINGS')?.rankings?.[0];return r?{big:f1(r.rating),cap:short(r.name)}:null},
     sections:()=>{const top=(g('MATCHDAY_NCAAM_RANKINGS')?.rankings||[]).slice(0,8);return [
      ['Where it starts','Before a game is played, a team starts from last season\'s rating, pulled part of the way back toward average because rosters change.'],
      ['What moves it','Then the roster: the minutes and production that return, the transfers who arrive and how good their old teams were, the players who left for the NBA, the incoming recruiting class, and whether the team changed head coach. Each piece is weighted by how much it mattered in past seasons.'],
      ['The basketball preseason top eight',top.length?bars(top.map(t=>({label:short(t.name),team:t.name,value:t.rating}))):''],
      ['Why it fades','A preseason rating counts for about five games\' worth of evidence. By December the season\'s own results outweigh it, and by conference play it barely matters.']]}},
    {id:'scorecard',title:'Reading the scorecard',hook:'Locked an hour before kickoff, graded after, never rewritten.',
     figure:()=>{const sc=card();return sc?.record?{big:`${sc.record.wins}–${sc.record.losses}`,cap:'season record'}:null},
     sections:()=>{const sc=card();return [
      ['Locked, then graded','Every pick freezes an hour before kickoff, with the market price as it stood at that moment, and is graded once the game is final. A locked pick is never edited, so the record cannot be improved after the fact.'],
      ['The season so far',sc?.record?`<div class="lnStats">${stat(`${sc.record.wins}–${sc.record.losses}`,'record')}${stat(`${Math.round(sc.record.hit_rate_pct)}%`,'won')}${stat(`${Math.round(sc.record.expected_hit_rate_pct)}%`,'the model expected')}</div>`:''],
      ['Why the record alone misleads','Picking every favorite wins most college football games, so a strong record is the minimum, not the proof. The better questions: did picks win about as often as the model said, and how did the model do when it disagreed with the market?'],
      ['',go('score','Open the Scorecard')]]}},
    {id:'correlation',title:'Correlation vs. causation',hook:'Why the stat that explains a win rarely predicts the next one.',
     figure:()=>{const p=statWins('plays');return p?{big:`${p.pct}%`,cap:'won by the team that ran more plays'}:null},
     sections:()=>{const plays=statWins('plays'),epa=statWins('epa_per_play'),succ=statWins('success_rate');return [
      ['The idea','Two things that rise and fall together are correlated. That does not mean one causes the other. In sports the usual reason is the scoreboard itself: what a team does during a game depends on whether it is already winning.'],
      ['The score drives the stats','Teams that run the ball a lot win a lot, but mostly because a team with a lead runs to burn the clock, and a team that is behind throws. In basketball the winning team shoots more free throws at the end, because the losing team fouls on purpose to stop the clock. In both cases the result causes the stat, not the other way around.'],
      ['This season, in numbers',plays&&epa?`<div class="lnStats lnStatsRow">${stat(`${epa.pct}%`,'better EPA per play')}${succ?stat(`${succ.pct}%`,'better success rate'):''}${stat(`${plays.pct}%`,'more plays run')}</div><p>The share of games won by the team that was ahead on each stat, from ${plays.n} college football finals on file this season. EPA almost always agrees with the score because it measures the game itself, and you only know it once the game is over. Running more plays barely beats a coin flip.</p>`:''],
      ['A hidden third factor','Sometimes a third thing drives both. Big crowds go with winning at home, but the best programs also draw the biggest crowds, so part of that edge is simply the better team. Before crediting the crowd, ask what else comes with it.'],
      ['Luck that looks like skill','Some records are mostly chance. Who falls on a fumble, or how a run of one-score games breaks, swings a season, and it tends not to repeat. A team that won every close game last year usually splits them the next. That is regression to the mean: an extreme result drifts back toward normal.'],
      ['How Matchday handles it','The model only uses what is known before kickoff, mostly ratings built from games already played and where the game is. Every input is judged on games it had not seen, so a pattern that only shows up after the fact, or only in one season, does not survive. Picks lock an hour before kickoff, so nothing from the game itself can leak in.'],
      ['Three questions to ask','Could the score have caused the stat? Could something else cause both? Does it hold up next season, on games nobody has looked at yet? A claim that passes all three is worth taking seriously.'],
      ['',go('score','See how the forecasts hold up')]]}},
    {id:'net',title:'NET and quadrants',hook:'How the selection committee sorts a résumé, and why it is not a power rating.',
     figure:()=>({big:'Q1',cap:'the wins the committee looks at first'}),
     sections:()=>[
      ['What the NET is','The NET (NCAA Evaluation Tool) is the sorting tool the men\'s basketball selection committee has used since the 2018-19 season. Since 2020-21 it has two parts: a results-based Team Value Index (who you beat, where, and who you lost to) and an adjusted net efficiency (points scored minus points allowed per 100 possessions, adjusted for the opponent and the site).'],
      ['Quadrants','Every game is filed into one of four quadrants by the opponent\'s NET rank and where it was played. Quadrant 1 is a home game against a top-30 team, a neutral-site game against a top-50 team, or a road game against a top-75 team. Quadrant 2 is home 31-75, neutral 51-100, away 76-135. Quadrant 3 is home 76-160, neutral 101-200, away 136-240. Everything below that is Quadrant 4.'],
      ['Why the road counts more','Winning away from home is harder, so the bar for a Quadrant 1 game is lower on the road: beating the 70th-best team at its place counts the same as beating the 25th-best at yours.'],
      ['How the committee uses it','The NET is a sorting tool, not a formula that picks the field. Each team gets a team sheet with its NET, its record in each quadrant, its schedule strength and a few other results-based and predictive measures. Quadrant 1 wins and Quadrant 3 or 4 losses tend to get the most attention.'],
      ['Résumé or strength?','Matchday\'s power rating answers how good a team is: how many points better than an average team on a neutral floor. Quadrant records answer what a team has accomplished. The committee seeds mostly on accomplishment, so a team can rate higher here and still be seeded lower, or the other way around.'],
      ['Reading it in March','When a bubble team has more Quadrant 1 wins but a worse power rating than a rival, expect the committee to lean toward the wins. When two résumés look alike, strength of schedule and bad losses usually break the tie.'],
      ['',goSport('bracket','ncaam','Open basketball Bracketology')]]},
    {id:'bracketguide',title:'Filling out a bracket',hook:'Seeds, upsets and why a favorite\'s chances shrink round by round.',
     figure:()=>({big:'12%',cap:'chance a 70% favorite wins six in a row'}),
     sections:()=>[
      ['The field','Matchday\'s Bracketology projects the 76-team field the NCAA adopted for 2027: one automatic bid for each conference tournament champion, and at-large bids for the best of the rest. Twelve play-in games, the Opening Round, cut it to 64 before the first round: six between the last at-large teams and six between the lowest-seeded conference champions.'],
      ['Seeds are a forecast','The committee seeds teams 1 to 16 in each of four regions, and a 1 seed plays a 16 seed, a 2 plays a 15, and so on. Seeds are the committee\'s view of strength and résumé on Selection Sunday, so a seed and a rating can disagree, and the rating is often the better guide to a single game.'],
      ['Upsets are normal','The middle of the bracket is where seeds mislead most. A 12 seed beats a 5 seed about a third of the time, and the 8-9 games are close to coin flips. A bracket with no first-round upsets is almost certainly wrong somewhere.'],
      ['Chances multiply','A team that is a 70% favorite in every game has only about a 12% chance to win all six, because 0.7 multiplied by itself six times is 0.12. That is why even the best team in the country is usually an underdog against the field.'],
      ['Using the numbers','Bracketology shows each team\'s chance to reach every round, which already multiplies those chances through every possible path. For a single game, the Matchup tool in Rankings gives each team\'s chance on a neutral floor.'],
      ['Picking for a pool','In a pool, the champion pick decides the most points. Taking the team with the best chance to win it all is the steady choice; a less popular team with a close chance can pay off in a big pool, because fewer people share the pick.'],
      ['',goSport('bracket','ncaam','Open basketball Bracketology')]]},
    {id:'conftourney',title:'Conference tournaments',hook:'One automatic bid per conference, and rarely a safe bet who takes it.',needs:'bracket',
     figure:()=>{const f=confFavs(),n=f.filter(x=>x.p<.5).length;return f.length?{big:`${n} of ${f.length}`,cap:'conference favorites under 50% to win their tournament'}:null},
     sections:()=>{const f=confFavs(),n=f.filter(x=>x.p<.5).length,sims=Number(BRK?.simulations);return [
      ['The automatic bid','Every Division I conference sends the winner of its conference tournament to the NCAA field. Win three or four games in a few days and a team is in, whatever its record before that week.'],
      ['Why favorites lose','A conference tournament is a short bracket, often on back-to-back days. A team that is a 75% favorite in each of three games wins all three only about 42% of the time, because 0.75 × 0.75 × 0.75 is 0.42.'],
      [f.length?'This season\'s strongest favorites':'',f.length?bars(f.slice(0,8).map(x=>({label:short(x.name),team:x.name,value:x.p*100})),{max:100,fmt:v=>`${Math.round(v)}%`})+`<p>${n} of ${f.length} conference favorites are under 50% to win their tournament.</p>`:''],
      ['Bid thieves','When a conference\'s best team would make the field at-large anyway, an upset champion takes the automatic bid and the favorite still gets in. That leaves one fewer at-large place for the bubble, so bubble teams root for favorites in other conferences\' tournaments.'],
      ['How Matchday projects it',`Bracketology plays every conference tournament in its own format, seeded by projected conference finish${Number.isFinite(sims)?`, ${sims.toLocaleString('en-US')} times`:''}. Each percentage is the share of those simulations a team wins.`],
      ['',goSport('bracket','ncaam','Open basketball Bracketology')]]}},
  ];

  const GLOSSARY=[
    ['Rating','Points better than an average opponent on a neutral field, schedule-adjusted.'],
    ['Strength of schedule','The average rating of the opponents a team has played.'],
    ['Adjusted offense / defense','Points a team would score / allow against an average opponent.'],
    ['Home edge','Points added for playing at home: about three and a half in football. None is added at a neutral site.'],
    ['Résumé','What a team has earned: its wins and losses, and who they came against.'],
    ['Win probability','How often a team would win the same game played many times.'],
    ['Model-only probability','The model\'s win chance before any market price is taken into account.'],
    ['Calibration','Whether picks at a given probability won about that often.'],
    ['Market','The sportsbook price with its margin removed, read as a win probability.'],
    ['Agreement / disagreement','Whether the model picks the same team as the market favorite. Disagreements show what the model adds.'],
    ['Spread','The expected winning margin, in points.'],
    ['Total','The expected combined points scored by both teams.'],
    ['Lock','The moment a pick freezes, an hour before kickoff. A locked pick is never edited.'],
    ['Graded','A locked pick scored against the final result.'],
    ['Hit rate','The share of graded picks that won.'],
    ['Expected hit rate','How often the picks should have won, going by their own probabilities.'],
    ['Upset watch','Market underdogs the model rates closer than their price suggests. Up to three a week, and never official picks.'],
    ['AP Top 25','The Associated Press media poll, shown for comparison. It never feeds the model.'],
    ['Matchday Terminal Poll','One person\'s weekly Top 25, ranked on résumé. It is not the model.'],
    ['Projected score','A typical final: in football, the middle of thousands of simulated games; in basketball, the projected margin and total split into two scores.'],
    ['EPA per play','Expected points added per play: how much each play changed the expected score.'],
    ['Success rate','Share of plays that kept the offense on schedule.'],
    ['Efficiency','Basketball points scored or allowed per 100 possessions.'],
    ['Tempo','Basketball possessions per game.'],
    ['Four factors','Shooting, turnovers, offensive rebounding and free throws: what basketball efficiency is made of.'],
    ['Effective field-goal %','Basketball shooting percentage that counts a made three as one and a half makes.'],
    ['Turnover rate','Turnovers per 100 possessions.'],
    ['Offensive rebound rate','The share of its own missed shots a team rebounds.'],
    ['Free-throw rate','Free-throw attempts per field-goal attempt: how often a team gets to the line.'],
    ['Bracketology','A projection of the NCAA tournament field and seeds before the real bracket is announced.'],
    ['Automatic bid','A tournament place earned by winning a conference.'],
    ['Bubble','Teams near the cut line for the last at-large places.'],
    ['Opening Round','The twelve play-in games of the 76-team field: six for the last at-large teams, six for the lowest-seeded conference champions. It replaced the four-game First Four in 2027.'],
    ['Preseason rating','A team\'s starting rating before games, from last season and its roster changes.'],
    ['FCS','The football division below FBS; games against FCS opponents are not graded.'],
    ['Correlation','Two things that tend to move together. It does not say which, if either, causes the other.'],
    ['Causation','One thing actually making another happen. Proving it needs more than a pattern in past results.'],
    ['Regression to the mean','An extreme result, often lucky, drifting back toward normal the next time.'],
    ['NET','The NCAA Evaluation Tool: the selection committee\'s sorting tool, built from results and adjusted efficiency.'],
    ['Quadrant','A game\'s tier on a team sheet, set by the opponent\'s NET rank and the site. Quadrant 1 is the hardest.'],
    ['Team sheet','The one-page résumé the committee reads for each team: NET, record by quadrant and schedule strength.'],
  ];

  let OPEN=null,lastFocus=null;
  function lessonHTML(l){
    const i=LESSONS.indexOf(l),prev=LESSONS[i-1],next=LESSONS[i+1];
    const body=(()=>{try{return l.sections()}catch(e){return []}})().filter(([,h])=>h)
      .map(([t,h])=>`<section class="lnSection">${t?`<h3>${esc(t)}</h3>`:''}${/^\s*</.test(h)?h:`<p>${h}</p>`}</section>`).join('');
    const nav=`<nav class="lnNav">${prev?`<button type="button" onclick="window.__learnOpen('${prev.id}')"><span aria-hidden="true">←</span> ${esc(prev.title)}</button>`:'<span></span>'}${next?`<button type="button" onclick="window.__learnOpen('${next.id}')">${esc(next.title)} <span aria-hidden="true">→</span></button>`:''}</nav>`;
    return `<div class="lnSheet" role="dialog" aria-modal="true" aria-labelledby="lnTitle"><header class="lnHead"><div><span class="lnCount">Matchday field guide</span><h2 id="lnTitle">${esc(l.title)}</h2><p>${esc(l.hook)}</p></div><button type="button" class="lnClose" aria-label="Close lesson" onclick="window.__learnClose()">×</button></header><div class="lnBody">${body}${nav}</div></div>`;
  }
  const showSheet=(id,html)=>{
    let host=document.getElementById('learnModal');
    if(!host){host=document.createElement('div');host.id='learnModal';host.className='lnModal';
      host.addEventListener('click',e=>{if(e.target===host)window.__learnClose()});
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&OPEN)window.__learnClose()});
      document.body.appendChild(host)}
    if(!OPEN)lastFocus=document.activeElement;
    OPEN=id;host.innerHTML=html;host.classList.add('show');host.scrollTop=0;
    host.querySelector('.lnClose')?.focus();
  };
  window.__learnOpen=id=>{
    const l=LESSONS.find(x=>x.id===id);if(!l)return;showSheet(id,lessonHTML(l));
    if(l.needs==='bracket'&&!BRK)loadBrk().then(d=>{if(d&&OPEN===id){const host=document.getElementById('learnModal'),y=host?.scrollTop||0;showSheet(id,lessonHTML(l));if(host)host.scrollTop=y}});
  };

  /* Findings: what Matchday tested and what held up, written for the public.
     The articles live in learn-findings.json, which the static page builder
     also reads to publish /learn/findings/<id>/. They are fetched when Learn
     first renders (or at idle), so the text is not on every page load. */
  let FINDINGS=null,FINDINGS_P=null;
  const loadFindings=()=>FINDINGS_P||(FINDINGS_P=fetch('learn-findings.json').then(r=>r.ok?r.json():null)
    .then(d=>(FINDINGS=Array.isArray(d?.articles)?d.articles:[])).catch(()=>{FINDINGS_P=null;return []}));
  const blockHTML=b=>b.code!=null?`<pre class="lnCode"><code>${esc(b.code)}</code></pre>`
    :b.table?`<div class="lnTableWrap"><table class="lnTable"><thead><tr>${b.table.head.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(r=>`<tr>${r.map((c,i)=>i?`<td>${esc(c)}</td>`:`<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`
    :b.list?`<ul class="lnList">${b.list.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`
    :`<p${b.note?' class="lnNote"':''}>${esc(b.p||'')}</p>`;
  function findingHTML(f){
    const all=FINDINGS||[],i=all.indexOf(f),prev=all[i-1],next=all[i+1];
    const body=f.sections.map(([t,blocks])=>`<section class="lnSection">${t?`<h3>${esc(t)}</h3>`:''}${blocks.map(blockHTML).join('')}</section>`).join('');
    const page=`<section class="lnSection"><a class="lnGo" href="/learn/findings/${encodeURIComponent(f.id)}/" target="_blank" rel="noopener">Shareable page <span aria-hidden="true">↗</span></a></section>`;
    const nav=`<nav class="lnNav">${prev?`<button type="button" onclick="window.__findingOpen('${prev.id}')"><span aria-hidden="true">←</span> ${esc(prev.title)}</button>`:'<span></span>'}${next?`<button type="button" onclick="window.__findingOpen('${next.id}')">${esc(next.title)} <span aria-hidden="true">→</span></button>`:''}</nav>`;
    return `<div class="lnSheet" role="dialog" aria-modal="true" aria-labelledby="lnTitle"><header class="lnHead"><div><span class="lnCount">Matchday findings · ${esc(f.sport)}</span><h2 id="lnTitle">${esc(f.title)}</h2><p>${esc(f.hook)}</p></div><button type="button" class="lnClose" aria-label="Close finding" onclick="window.__learnClose()">×</button></header><div class="lnBody">${body}${page}${nav}</div></div>`;
  }
  window.__findingOpen=id=>{
    const f=(FINDINGS||[]).find(x=>x.id===id);if(f){showSheet(id,findingHTML(f));return}
    if(!FINDINGS)loadFindings().then(()=>{const g=FINDINGS.find(x=>x.id===id);if(g)showSheet(id,findingHTML(g))});
  };
  const findingCards=()=>(FINDINGS||[]).map(f=>`<button type="button" class="lnCard" onclick="window.__findingOpen('${f.id}')"><span class="lnTopic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7 15h10"/></svg>${esc(f.sport)}</span><strong>${esc(f.title)}</strong><span class="lnDescription">${esc(f.hook)}</span><span class="lnRead">Read finding <span aria-hidden="true">↗</span></span></button>`).join('');
  let findingLinked=false;
  const fillFindings=()=>{
    const grid=document.getElementById('lnFindGrid');if(!grid||!FINDINGS)return;
    const wrap=grid.closest('.lnFindings');if(!FINDINGS.length){if(wrap)wrap.hidden=true;return}
    grid.innerHTML=findingCards();grid.removeAttribute('aria-busy');
    // A shared link (?view=learn&finding=<id>) opens its article once.
    const want=new URLSearchParams(location.search).get('finding');
    if(want&&!findingLinked){findingLinked=true;window.__findingOpen(want)}
  };
  (window.requestIdleCallback||(f=>setTimeout(f,1500)))(()=>loadFindings());
  window.__learnClose=()=>{const host=document.getElementById('learnModal');if(host)host.classList.remove('show');OPEN=null;lastFocus?.focus?.()};
  window.openLesson=id=>{setView('learn');window.__learnOpen(id)};

  window.renderLearn=function(){
    const host=document.getElementById('view-learn');if(!host)return;
    const topics={rating:['Ratings','How team strength is measured.'],sos:['Schedule','Why the opponents matter as much as the record.'],probability:['Probability','What a win chance tells you—and what it cannot.'],market:['Market','How the model compares with sportsbook expectations.'],efficiency:['Football','Understand EPA, success rate and the story behind the score.'],basketball:['Basketball','Read the game through possessions, tempo and efficiency.'],preseason:['Preseason','Where the starting ratings come from, and why they change.'],scorecard:['Results','Follow every locked pick through to its final result.'],correlation:['Thinking','Why the stat that explains a win rarely predicts the next one.'],net:['Selection','How the committee reads a résumé: NET and quadrants.'],bracketguide:['March','Seeds, upsets and how chances shrink round by round.'],conftourney:['Conferences','Automatic bids, upset champions and bid thieves.']};
    const icons={rating:'M5 19V13M12 19V8M19 19V4',sos:'M4 18l5-5 4 2 7-10M15 5h5v5',probability:'M12 3a9 9 0 1 0 9 9h-9V3Zm4 0v5h5',market:'M4 8h16M4 16h16M7 5 4 8l3 3M17 13l3 3-3 3',efficiency:'M4 17C4 8 8 4 20 4c0 12-4 16-16 16v-3Zm5-2 6-6M9 10l5 5M12 7l5 5',basketball:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3v18M6 5c6 5 6 9 0 14M18 5c-6 5-6 9 0 14',preseason:'M5 5h14v16H5V5Zm3-2v4m8-4v4M5 10h14M9 15h6',scorecard:'M5 3h14v18H5V3Zm3 5 2 2 5-5M8 14h8M8 17h5',correlation:'M4 4v16h16M8 15h.01M11 11h.01M14 13h.01M17 7h.01',net:'M4 4h16v16H4zM12 4v16M4 12h16',bracketguide:'M3 5h5v4h4M3 19h5v-4h4M12 9v6h5M17 12h4',conftourney:'M8 4h8v5a4 4 0 0 1-8 0V4ZM12 13v4M8 20h8M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4'};
    const cards=LESSONS.map(l=>{
      const [category,description]=topics[l.id];
      return `<button type="button" class="lnCard" onclick="window.__learnOpen('${l.id}')"><span class="lnTopic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[l.id]}"/></svg>${category}</span><strong>${esc(l.title)}</strong><span class="lnDescription">${esc(description)}</span><span class="lnRead">Explore topic <span aria-hidden="true">↗</span></span></button>`;
    }).join('');
    const terms=GLOSSARY.map(([t,d])=>`<div data-term="${esc((t+' '+d).toLowerCase())}"><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('');
    host.innerHTML=`<div class="vhead pageHead" role="heading" aria-level="1">Learn<small class="pageTag">How to read the numbers</small></div>
      <div class="lnGrid">${cards}</div>
      <section class="lnFindings" aria-labelledby="lnFindLabel"><h2 class="seclbl" id="lnFindLabel">Matchday findings</h2><div class="lnFindGrid" id="lnFindGrid"${FINDINGS?'':' aria-busy="true"'}>${findingCards()}</div></section>
      <div class="lnGlossary"><input type="search" class="lnSearch" placeholder="Search the glossary" aria-label="Search the glossary" oninput="window.__learnFilter(this.value)"><dl class="learnGlossary">${terms}</dl></div>`;
    if(FINDINGS)fillFindings();else loadFindings().then(fillFindings);
  };
  window.__learnFilter=q=>{q=String(q||'').toLowerCase().trim();document.querySelectorAll('#view-learn .learnGlossary>div').forEach(d=>{d.hidden=!!q&&!d.dataset.term.includes(q)})};
})();
