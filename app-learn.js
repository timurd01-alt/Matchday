/* Learn: a board you pick a lesson on, one step at a time.

   The lessons are listed on the board; picking one draws it there, and Next
   goes through its steps. Findings and the glossary are the other two tabs.
   Every live figure comes from data the site already publishes; a missing feed
   leaves its drawing out rather than inventing one. */
(function(){
  // Named one by one: the page's security policy blocks eval(), and these are
  // top-level consts, which window[name] cannot see.
  const FEEDS={
    MATCHDAY_CFB_RANKINGS:()=>typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null,
    MATCHDAY_NCAAM_RANKINGS:()=>typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null,
    MATCHDAY_ENGINE_NCAAM_PROFILES:()=>typeof MATCHDAY_ENGINE_NCAAM_PROFILES!=='undefined'?MATCHDAY_ENGINE_NCAAM_PROFILES:null,
    MATCHDAY_ENGINE_PICKS:()=>typeof MATCHDAY_ENGINE_PICKS!=='undefined'?MATCHDAY_ENGINE_PICKS:null,
    MATCHDAY_ENGINE_RESULTS:()=>typeof MATCHDAY_ENGINE_RESULTS!=='undefined'?MATCHDAY_ENGINE_RESULTS:null,
    MATCHDAY_ENGINE_SCORECARD:()=>typeof MATCHDAY_ENGINE_SCORECARD!=='undefined'?MATCHDAY_ENGINE_SCORECARD:null,
  };
  const g=n=>FEEDS[n]();
  const cfb=()=>g('MATCHDAY_CFB_RANKINGS')?.rankings||[];
  const hoopsTeams=()=>g('MATCHDAY_ENGINE_NCAAM_PROFILES')?.teams||{};
  const picks=()=>(g('MATCHDAY_ENGINE_PICKS')||[]).filter(p=>p.sport==='ncaaf'&&p.model_pct!=null&&Date.parse(p.kickoff||'')>Date.now());
  const card=()=>g('MATCHDAY_ENGINE_SCORECARD')?.sports?.ncaaf||null;
  const results=()=>(g('MATCHDAY_ENGINE_RESULTS')||[]).filter(r=>r.play_metrics&&r.play_metrics.home&&r.play_metrics.away&&r.sport==='ncaaf');
  const short=n=>typeof rsShortName==='function'?rsShortName(n):String(n||'');
  // Of this season's football finals on file, how often the team ahead on one
  // stat also won. Ties on the stat, and tied scores, are left out.
  const statWins=key=>{let n=0,w=0;results().forEach(r=>{const h=r.play_metrics.home[key],a=r.play_metrics.away[key];
    if(h==null||a==null||h===a||r.home_score===r.away_score)return;n++;if((h>a)===(r.home_score>r.away_score))w++});return n>=50?{n,pct:Math.round(w/n*100)}:null};
  const f1=v=>Number(v).toFixed(1);
  // Bracketology's snapshot loads on demand; a lesson that reads it re-renders once it arrives.
  let BRK=null;
  const loadBrk=()=>window.MatchdayBracketology?.snapshot?.().then(d=>{if(d)BRK=d;return BRK}).catch(()=>BRK)||Promise.resolve(BRK);
  // Each conference's tournament favourite and its chance, shortest odds first.
  const confFavs=()=>(BRK?.conferences||[]).map(c=>{const e=Object.entries(c.auto_bid_odds||{}).sort((x,y)=>y[1]-x[1])[0];
    return e?{conf:c.conference,name:BRK.teams?.[e[0]]?.team_name||'',p:e[1]}:null}).filter(x=>x&&x.name).sort((x,y)=>y.p-x.p);

  /* The words. Each section is one step on the board and has one drawing in
     DRAW, in the same order. Plain strings only: build_static_pages.py reads
     them from here for /learn/<lesson>/, so keep live numbers in the drawings. */
  const LESSONS=[
    {id:'rating',title:'What a rating is',hook:'One number for how good a team is, and what it is not.',sections:[
      ['The idea','A rating is how many points better a team is than an average one, on a neutral field. To compare two teams, take the gap between them.'],
      ['Add the home field','Playing at home is worth about three points in football, so give the home team three before you compare. At a neutral site, add nothing.'],
      ['Every result counts','The rating is built from every game a team has played, each one adjusted for the opponent. The same ten-point win says more against a strong team than against a weak one.'],
      ['What it is not','A rating is not a ranking of résumés. A team can rate highly after a narrow loss to a great opponent, and lower after a sloppy win over a weak one. It answers one question: how good is this team now?']]},
    {id:'sos',title:'Strength of schedule',hook:'Why a 5-0 team can rank below a 4-1 team.',sections:[
      ['The idea','Strength of schedule is the average rating of the opponents a team has played. It is why records alone mislead: going 5-0 against weak teams proves less than going 4-1 against strong ones.'],
      ['Schedules are far from equal','Some teams meet a strong opponent almost every week. Others go most of a season without one, so the same record can mean very different things.'],
      ['The rating already knows','Schedule strength is not added on top of the rating; it is already inside. By the same margin, beating a strong team lifts a team more, and losing to one costs less.']]},
    {id:'probability',title:'Win probability',hook:'70% means the favorite loses three times in ten.',sections:[
      ['The idea','A win probability is how often a team would win if the same game were played many times. A 70% favorite still loses about three times in ten, and that does not make the 70% wrong.'],
      ['Read the losses too','Turn the number around and ask how often the favorite loses. Even a 90% favorite is beaten one time in ten, so a full weekend of games always has a few upsets.'],
      ['Did the model mean it?','Group the picks by how sure the model was, then check how often each group won. When that is close to what the model said, the numbers can be taken at face value. This is called calibration.']]},
    {id:'market',title:'Model vs market',hook:'The betting market is the toughest benchmark there is.',sections:[
      ['The idea','Sportsbook prices, with the bookmaker\'s margin taken out, are the market\'s own win probabilities. A lot of information goes into them, so they are very hard to beat.'],
      ['When they disagree','When both pick the same team, the model mostly shares the market\'s record. The games where they disagree show what the model adds, or costs.'],
      ['A test, not a tip','Where a price exists, the published chance takes some account of it, and the model-only number is shown beside it. Matchday compares itself with the market to test the model, not as betting advice.']]},
    {id:'efficiency',title:'Football efficiency',hook:'EPA and success rate: who actually played better.',sections:[
      ['The idea','Ten yards on 3rd and 5 keeps the drive alive. The same ten yards on 3rd and 15 usually means a punt. Efficiency asks what a play was worth, not how far it went.'],
      ['Expected points added','Every snap starts with an expected number of points, based on down, distance and field position. EPA is how much a play changed that number.'],
      ['Success rate','A simpler measure: the share of plays that kept the offense on schedule. That means gaining about half the yards needed on first down, 70% on second, and all of them on third or fourth.'],
      ['It can lose the game','The more efficient team usually wins, but not always. Turnovers and short fields can swing a game against the run of play.']]},
    {id:'basketball',title:'Basketball is different',hook:'Tempo, efficiency and why one game says little.',sections:[
      ['The idea','Basketball teams play at very different speeds, so points per game reward fast teams and punish slow ones. Tempo is the number of possessions a team plays in a game.'],
      ['Points per 100 possessions','Ratings use efficiency instead: points scored and allowed per 100 possessions, adjusted for the opponent. A slow team that scores less can still have the better offense.'],
      ['The four factors','Most of a team\'s efficiency comes from four things. Open any basketball game to see all of them, for and against.'],
      ['One game says little','A season is about thirty games and shooting swings a lot from night to night, so one result moves a basketball rating far less than one football result does.']]},
    {id:'preseason',title:'Preseason ratings',hook:'The shakiest numbers on the site, and how they are built.',sections:[
      ['The idea','Before a game is played, a team starts from last season\'s rating, pulled part of the way back toward average because rosters change.'],
      ['Then the roster','Next come the players: who returns, who transfers in, who left for the NBA, who was recruited, and whether the head coach changed. Each piece counts by how much it mattered in past seasons.'],
      ['Why it fades','A preseason rating counts for about five games\' worth of evidence. By December the season\'s own results outweigh it, and by conference play it barely matters.']]},
    {id:'scorecard',title:'Reading the scorecard',hook:'Locked an hour before kickoff, graded after, never rewritten.',sections:[
      ['The idea','Every pick freezes an hour before kickoff and is graded once the game is final. A locked forecast is never edited. If a final score was recorded wrong, it is corrected and the correction is recorded.'],
      ['Won against expected','Compare how often the picks won with how often the model said they would. The closer the two are, the more its numbers can be trusted.'],
      ['Why the record alone misleads','Picking big favorites wins most games, so a strong record can hide weak picks. Winning 80% when 85% was expected is worse than winning 60% when 55% was.']]},
    {id:'correlation',title:'Correlation vs. causation',hook:'Why the stat that explains a win rarely predicts the next one.',sections:[
      ['The idea','Two things that rise together are correlated, but one may not cause the other. Teams that run the ball a lot win a lot, mostly because a team with a lead runs to burn the clock.'],
      ['Some stats just follow the score','Efficiency lines up with the winner because it measures the game itself. The number of plays a team ran tells you far less.'],
      ['A hidden third cause','Sometimes a third thing drives both. Big crowds go with winning at home, but the best programs also draw the biggest crowds, so part of that edge is simply the better team.'],
      ['Luck that looks like skill','A team that won every close game last year usually splits them the next. That is regression to the mean: an extreme result drifts back toward normal.'],
      ['Three questions to ask','A claim that passes all three is worth taking seriously. Matchday only uses what is known before kickoff, and judges every input on games it had not seen.']]},
    {id:'net',title:'NET and quadrants',hook:'How the selection committee sorts a résumé, and why it is not a power rating.',sections:[
      ['The idea','The NET is the sorting tool the men\'s basketball selection committee uses. It combines who you beat, and where, with points per possession adjusted for the opponent.'],
      ['Quadrants','Every game is filed into one of four quadrants by the opponent\'s NET rank and where it was played. Quadrant 1 wins and Quadrant 3 or 4 losses get the most attention.'],
      ['Why the road counts more','Winning away from home is harder, so the bar for a Quadrant 1 game is lower there. Beating the 70th-best team at its place counts the same as beating the 25th-best at yours.'],
      ['Résumé or strength?','A power rating says how good a team is. Quadrant records say what it has done. The committee seeds mostly on what a team has done, so a team can rate higher here and still be seeded lower.'],
      ['Reading it in March','When a bubble team has more Quadrant 1 wins but a worse power rating than a rival, expect the committee to lean toward the wins.']]},
    {id:'bracketguide',title:'Filling out a bracket',hook:'Seeds, upsets and why a favorite\'s chances shrink round by round.',sections:[
      ['The idea','A team with a 70% chance in every game has only about a 12% chance to win all six. That is why even the best team in the country is usually an underdog against the field.'],
      ['The field','The 2027 tournament has 76 teams: every conference tournament champion, plus the best of the rest. Twelve play-in games, the Opening Round, cut it to 64.'],
      ['Seeds','The committee seeds teams 1 to 16 in each of four regions, and the best play the worst first. A seed is an opinion on Selection Sunday, so the rating is often the better guide to a single game.'],
      ['Upsets are normal','The middle of the bracket is where seeds mislead most. A bracket with no first-round upsets is almost certainly wrong somewhere.'],
      ['Picking for a pool','In most pools each round is worth double the last, so the champion pick decides the most points. In a big pool, a less popular team with a close chance can pay off, because fewer people share it.'],
      ['Reading our odds','Odds to make the field, and to get each seed, cover the whole season. Round and title odds are for the bracket as drawn, so they assume the team is in it.']]},
    {id:'conftourney',title:'Conference tournaments',hook:'One automatic bid per conference, and rarely a sure thing who takes it.',needs:'bracket',sections:[
      ['The idea','Every Division I conference sends the winner of its tournament to the NCAA field. Win three or four games in a few days and a team is in, whatever its record before that week.'],
      ['Why favorites lose','A conference tournament is a short bracket, often on back-to-back days. A 75% favorite in each of three games wins all three only about 42% of the time.'],
      ['This season\'s favorites','Bracketology plays every conference tournament thousands of times, in its own format. Even the strongest favorites are not certain to win theirs.'],
      ['Bid thieves','When a conference\'s best team would make the field anyway, an upset champion takes a place from someone else. So bubble teams root for favorites in other conferences.']]},
  ];

  const GLOSSARY=[
    ['Rating','Points better than an average opponent on a neutral field, schedule-adjusted.'],
    ['Strength of schedule','The average rating of the opponents a team has played.'],
    ['Adjusted offense / defense','Points a team would score / allow against an average opponent.'],
    ['Home edge','Points added for playing at home: about three in football. None is added at a neutral site.'],
    ['Résumé','What a team has earned: its wins and losses, and who they came against.'],
    ['Win probability','How often a team would win the same game played many times.'],
    ['Calibration','Whether picks at a given probability won about that often.'],
    ['Market','The sportsbook price with its margin removed, read as a win probability.'],
    ['Lock','The moment a pick freezes, an hour before kickoff. A locked pick is never edited.'],
    ['Hit rate','The share of graded picks that won.'],
    ['Pick rating','How fans are ranked. Hard picks and longer records count for more, and 50 means a fan picks as well as the model expected.'],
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
    ['FCS','The football division below FBS. Games against FCS opponents are not graded.'],
    ['Correlation','Two things that tend to move together. It does not say which, if either, causes the other.'],
    ['Causation','One thing actually making another happen. Proving it needs more than a pattern in past results.'],
    ['Regression to the mean','An extreme result, often lucky, drifting back toward normal the next time.'],
    ['NET','The NCAA Evaluation Tool: the selection committee\'s sorting tool, built from results and adjusted efficiency.'],
    ['Quadrant','A game\'s tier on a team sheet, set by the opponent\'s NET rank and the site. Quadrant 1 is the hardest.'],
    ['Team sheet','The one-page résumé the committee reads for each team: NET, record by quadrant and schedule strength.'],
  ];

  /* The drawings. One per section, same order as the words. Each takes `ph`
     (true on a phone) and returns an SVG drawn like a coach's sketch: outlines,
     plain fills, big labels. Live numbers come from the feeds; when a feed is
     missing the drawing falls back to an example or is left out. */
  const INK='#eef2f6',LIME='#b7d92e',GREEN='#2fb76b',RED='#ff5d6c',SOFT='#a9b5c3';
  const tint=n=>typeof compareBarColour==='function'?compareBarColour(n):LIME;
  const name=n=>typeof homeShort==='function'?homeShort(n):short(n);
  const tx=(x,y,t,size,fill=INK,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${fill}">${esc(String(t))}</text>`;
  const fit=(t,max,room)=>Math.min(max,Math.floor(room/(String(t).length*.47)));
  const wrap=(t,n)=>String(t).split(' ').reduce((a,w)=>{const k=a.length-1;if(k>=0&&(a[k]+' '+w).length<=n)a[k]+=' '+w;else a.push(w);return a},[]);
  const svg=(w,h,body)=>{const say=[...body.matchAll(/<text[^>]*>([^<]*)</g)].map(m=>m[1]).join(', ');
    return `<svg class="lnDraw" viewBox="0 0 ${w} ${h}" role="img" aria-label="${say}">${body}</svg>`};
  const stroke=(d,c=INK,w=4.5)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // A bar with one calm, even fill. The slight lean keeps it hand drawn.
  const sketch=(x,y,w,h,c)=>{const d=`M${x} ${y+h}L${x+1} ${y+1}L${x+w} ${y}L${x+w-1} ${y+h-1}Z`;return `<path d="${d}" fill="#0d131a"/><path d="${d}" fill="${c}" fill-opacity=".32"/>`+stroke(d,c)};
  const arrow=(x,y,down)=>stroke(down?`M${x} ${y-15}V${y+15}M${x-11} ${y+4}L${x} ${y+15}L${x+11} ${y+4}`:`M${x-19} ${y}H${x+19}M${x+7} ${y-12}L${x+19} ${y}L${x+7} ${y+12}`,LIME);

  // Side-by-side bars standing on a line: {l:label under it, v:number above, p:0-100, c}.
  const cols=items=>ph=>{const W=ph?620:960,base=ph?300:290,H=base+44,st=(W-60)/items.length,ls=Math.min(...items.map(it=>fit(it.l,27,st-6))),bw=Math.min(st*.72,130),top=ph?230:225;
    return svg(W,H,stroke(`M26 ${base}H${W-26}`,INK,5)+items.map((it,i)=>{const x=30+st*(i+.5)-bw/2,h=Math.max(10,it.p/100*top);
      return sketch(x,base-h,bw,h-2,it.c||LIME)+tx(x+bw/2,base-h-14,it.v,fit(it.v,ph?32:36,st))+tx(x+bw/2,base+36,it.l,ls,SOFT)}).join(''))};
  // Bars lying down: {l:label, v:number, p:0-100, c, tick:0-100}. On a phone the label sits on top.
  const rows=(items,{cap}={})=>ph=>{const n=items.length;if(!n)return '';
    if(ph){const rh=n>5?68:80,t0=cap?42:6,W=620;
      return svg(W,t0+n*rh,(cap?tx(10,28,cap,26,SOFT,'start'):'')+items.map((it,i)=>{const y=t0+i*rh,w=Math.max(10,it.p/100*600);
        return tx(10,y+27,it.l,fit(it.l,29,430),INK,'start')+tx(610,y+28,it.v,32,it.vc||it.c||LIME,'end')+sketch(10,y+38,w,rh-52,it.c||LIME)+(it.tick!=null?stroke(`M${10+it.tick*6} ${y+35}V${y+rh-8}`,INK,6):'')}).join(''))}
    const H=340,t0=cap?48:8,rh=Math.min(126,(H-t0-4)/n),y0=t0+(H-t0-rh*n)/2,bh=Math.min(72,rh*.66);
    return svg(960,H,(cap?tx(300,30,cap,24,SOFT,'start'):'')+items.map((it,i)=>{const y=y0+i*rh+(rh-bh)/2,w=Math.max(10,it.p/100*540),mid=y+bh/2;
      return tx(280,mid+9,it.l,fit(it.l,Math.min(33,rh*.72),270),INK,'end')+sketch(300,y,w,bh,it.c||LIME)+(it.tick!=null?stroke(`M${300+it.tick*5.4} ${y-7}V${y+bh+7}`,INK,6):'')
        +tx(300+Math.max(w,it.tick!=null?it.tick*5.4:0)+18,mid+11,it.v,Math.min(38,rh*.8),it.vc||it.c||LIME,'start')}).join(''))};
  // Boxes in a row (stacked on a phone): {b:big words, s:small words, c}. `seps` go between them.
  const boxes=(items,seps=[])=>ph=>{const n=items.length;
    if(ph){const bh=items.map(it=>it.s?64+wrap(it.s,46).length*30:76),gap=i=>seps[i]?46:14;let y=4,out='';
      items.forEach((it,i)=>{const c=it.c||INK;out+=stroke(`M8 ${y+bh[i]}L9 ${y+1}L612 ${y}L611 ${y+bh[i]-1}Z`,c)+tx(310,y+(it.s?44:49),it.b,fit(it.b,38,570),c)
        +(it.s?wrap(it.s,46).map((l,k)=>tx(310,y+76+k*30,l,26,SOFT)).join(''):'');y+=bh[i];
        if(i<n-1){if(seps[i])out+=seps[i]==='→'?arrow(310,y+23,1):tx(310,y+36,seps[i],40,LIME);y+=gap(i)}});
      return svg(620,y+4,out)}
    const g=seps.length?64:24,w=(952-(n-1)*g)/n,y=44,h=252,bs=Math.min(...items.map(it=>fit(it.b,58,w-26)));
    return svg(960,340,items.map((it,i)=>{const x=4+i*(w+g),c=it.c||INK,lines=it.s?wrap(it.s,Math.floor((w-24)/11.5)):[],t=y+(h-(bs+lines.length*31))/2;
      return stroke(`M${x} ${y+h}L${x+2} ${y+1}L${x+w} ${y}L${x+w-1} ${y+h-2}Z`,c)+tx(x+w/2,t+bs*.82,it.b,bs,c)+lines.map((l,k)=>tx(x+w/2,t+bs+26+k*31,l,26,SOFT)).join('')
        +(i<n-1&&seps[i]?(seps[i]==='→'?arrow(x+w+g/2,y+h/2):tx(x+w+g/2,y+h/2+16,seps[i],48,LIME)):'')}).join(''))};
  // Ten games as ten circles.
  const tenGames=ph=>{const W=ph?620:960,r=ph?46:62,dx=ph?118:168;return svg(W,ph?270:320,Array.from({length:10},(_,i)=>{const x=W/2+((i%5)-2)*dx,y=i<5?(ph?66:80):(ph?196:238),w=i<7;
    return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r-3}" transform="rotate(${i*37%30-15} ${x} ${y})" fill="${w?'none':RED}" stroke="${w?INK:RED}" stroke-width="4.5"/>${tx(x,y+15,w?'W':'L',42,w?INK:'#0a0e14')}`}).join(''))};
  // Two teams and the average on one line, with the gap marked.
  const ratingLine=ph=>{const a=cfb()[0],z=cfb()[24];if(!a||!z)return '';
    const W=ph?620:960,k=ph?70:90,top=Math.max(50,a.rating+4),X=v=>k+v*((W-2*k)/top),xa=X(a.rating)-(ph?14:0),xz=X(z.rating),y=170,s=ph?29:31;
    return svg(W,300,stroke(`M30 ${y}H${W-30}`,INK,5)+[10,20,30,40].map(v=>stroke(`M${X(v)} ${y-9}V${y+9}`)).join('')+stroke(`M${xz} ${y-54}V${y-70}H${xa}V${y-54}`,LIME,5)
      +tx((xa+xz)/2,y-88,`${f1(f1(a.rating)-f1(z.rating))} points`,ph?32:36,LIME)
      +[[xa,a,s],[xz,z,s]].map(([x,t])=>`<circle cx="${x}" cy="${y}" r="27" fill="${tint(t.name)}" stroke="${INK}" stroke-width="4"/>${tx(x,y+68,name(t.name),s)}${tx(x,y+106,f1(t.rating),s+3,LIME)}`).join('')
      +`<circle cx="${X(0)}" cy="${y}" r="13" fill="${INK}"/>${tx(X(0),y+68,'Average',s)}${tx(X(0),y+106,'0',s+3,LIME)}`)};
  // The same ten yards, twice.
  const sameTen=ph=>{const W=ph?620:960,x0=ph?14:190,fw=ph?592:560,yd=fw/20,rh=ph?166:160,one=(i,label,need)=>{const y=i*rh+(ph?52:26),h=ph?86:104,ok=need<=10;
    return tx(ph?14:170,ph?y-16:y+h/2+11,label,ph?31:34,INK,ph?'start':'end')+tx(ph?606:778,ph?y-16:y+h/2+11,ok?'First down':'Short',ph?31:34,ok?GREEN:RED,ph?'end':'start')
      +`<path d="${Array.from({length:21},(_,k)=>`M${x0+k*yd} ${y}v${h}`).join('')}" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>`+stroke(`M${x0} ${y}H${x0+fw}M${x0} ${y+h}H${x0+fw}`)
      +stroke(`M${x0+need*yd} ${y-6}V${y+h+6}`,'#ffd23d',7)+stroke(`M${x0+6} ${y+h/2}H${x0+10*yd-8}M${x0+10*yd-26} ${y+h/2-15}L${x0+10*yd-8} ${y+h/2}L${x0+10*yd-26} ${y+h/2+15}`,INK,7)};
    return svg(W,ph?316:336,one(0,'3rd & 5',5)+one(1,'3rd & 15',15))};
  // Two records with the opponents' ratings inside the circles.
  const twoRecords=ph=>{const W=ph?620:960,one=(i,rec,opp,lost,avg)=>{const y=i*(ph?172:168),x0=ph?62:300,dx=ph?116:104,r=ph?44:42,cy=y+(ph?112:84);
    return tx(ph?14:40,ph?y+42:cy+18,rec,ph?46:64,INK,'start')+tx(ph?606:948,ph?y+42:cy-4,ph?`Average opponent ${avg}`:avg,ph?30:46,LIME,'end')+(ph?'':tx(948,cy+30,'average opponent',24,SOFT,'end'))
      +opp.map((o,k)=>{const x=x0+k*dx-(ph?0:60),l=k===lost;return `<circle cx="${x}" cy="${cy}" r="${r}" fill="none" stroke="${l?RED:GREEN}" stroke-width="5"/>${tx(x,cy+11,o,31)}`}).join('')};
    return svg(W,ph?338:336,one(0,'5–0',['−4','−9','+1','−6','+3'],-1,'−3')+one(1,'4–1',['+18','+24','+15','+31','+12'],3,'+20'))};
  // One thing causing two others.
  const fork=(from,to)=>ph=>{const W=ph?620:960,box=(x,y,w,h,t,c)=>stroke(`M${x} ${y+h}L${x+2} ${y+1}L${x+w} ${y}L${x+w-1} ${y+h-2}Z`,c)+tx(x+w/2,y+h/2+13,t,fit(t,38,w-30),c);
    if(ph)return svg(W,300,box(120,8,380,92,from,LIME)+stroke('M250 108L172 182M176 158L172 182L195 176M370 108L448 182M425 176L448 182L444 158',LIME)+box(8,196,292,92,to[0],INK)+box(320,196,292,92,to[1],INK));
    return svg(W,330,box(20,112,330,108,from,LIME)+stroke('M368 150L560 74M536 70L560 74L546 94M368 182L560 258M546 238L560 258L536 262',LIME)+box(584,18,356,108,to[0],INK)+box(584,206,356,108,to[1],INK))};
  // Every quadrant at every site.
  const quadrants=ph=>{const W=ph?620:960,rh=ph?66:66,cx=ph?[205,370,535]:[380,600,820],T=[['Home','Neutral','Away'],['1–30','1–50','1–75'],['31–75','51–100','76–135'],['76–160','101–200','136–240'],['161+','201+','241+']],C=[SOFT,GREEN,LIME,INK,RED];
    return svg(W,rh*5+4,T.map((r,i)=>{const y=i*rh+44;return (i?tx(ph?10:60,y,ph?`Q${i}`:`Quadrant ${i}`,ph?36:36,C[i],'start')+stroke(`M8 ${i*rh}H${W-8}`,'#3a4757',2.5):'')+r.map((t,k)=>tx(cx[k],y,t,i?(ph?33:36):28,C[i])).join('')}).join(''))};
  // First-round pairings.
  const pairings=ph=>{const P=[[1,16],[8,9],[5,12],[4,13],[6,11],[3,14],[7,10],[2,15]],W=ph?620:960,n=ph?2:4,w=ph?290:220,rh=ph?82:160,gx=(W-n*w)/(n-1||1);
    return svg(W,ph?rh*4:330,P.map(([a,b],i)=>{const x=(i%n)*(w+gx)+4,y=Math.floor(i/n)*(rh+(ph?0:6))+8,m=w-8,h=ph?62:140;
      return stroke(`M${x} ${y+h}L${x+2} ${y+1}L${x+m} ${y}L${x+m-1} ${y+h-2}Z`,a>4?LIME:INK)+(ph?tx(x+m*.24,y+44,a,38)+tx(x+m*.5,y+41,'vs',25,SOFT)+tx(x+m*.76,y+44,b,38):tx(x+m*.24,y+91,a,58)+tx(x+m*.5,y+86,'vs',28,SOFT)+tx(x+m*.76,y+91,b,58))}).join(''))};
  // How big a slice one game is of a season.
  const oneOf=ph=>{const W=ph?620:960,one=(y,l,n,per)=>{const x0=ph?10:250,room=ph?600:690,s=room/per;return tx(ph?10:225,ph?y+30:y+s*Math.ceil(n/per)/2+12,l,ph?31:36,INK,ph?'start':'end')
      +Array.from({length:n},(_,k)=>{const x=x0+(k%per)*s,yy=y+(ph?44:0)+Math.floor(k/per)*s;return k?stroke(`M${x+2} ${yy+2}h${s-9}v${s-9}h${9-s}Z`,'#5b6b7e',3.5):`<rect x="${x+2}" y="${yy+2}" width="${s-9}" height="${s-9}" fill="${LIME}"/>`}).join('')};
    return svg(W,ph?350:320,one(ph?0:36,'Football',12,ph?12:15)+one(ph?120:158,'Basketball',30,ph?10:15))};

  const rec=b=>`${b.wins}–${b.losses}`,pctOf=v=>`${Math.round(v)}%`;
  const DRAW={
    rating:[ratingLine,
      ph=>{const a=cfb()[0],z=cfb()[24];if(!a||!z)return '';const gap=f1(a.rating)-f1(z.rating)-3;
        return boxes([{b:f1(a.rating),s:name(a.name)},{b:f1(z.rating),s:`${name(z.name)}, at home`},{b:'3',s:'home field'},{b:f1(Math.abs(gap)),s:`${name(gap>=0?a.name:z.name)} by`,c:LIME}],['−','−','='])(ph)},
      rows([{l:'Beat a +20 team by 10',v:'+30',p:100,c:GREEN},{l:'Beat a +5 team by 10',v:'+15',p:50},{l:'Beat a −5 team by 10',v:'+5',p:17,c:SOFT}],{cap:'What each win looks like'}),
      ph=>rows(cfb().slice(0,5).map(t=>({l:`${name(t.name)} ${t.record||''}`.trim(),v:f1(t.rating),p:100*t.rating/cfb()[0].rating,c:tint(t.name),vc:INK})),{cap:'The highest ratings right now'})(ph)],
    sos:[twoRecords,
      ph=>{const r=cfb().filter(x=>x.sos!=null).sort((x,y)=>y.sos-x.sos);if(r.length<20)return '';const hi=Math.max(1,r[0].sos),row=(t,c)=>({l:name(t.name),v:f1(t.sos),p:Math.max(2,100*t.sos/hi),c});
        return rows([...r.slice(0,3).map(t=>row(t,LIME)),...r.slice(-3).map(t=>row(t,SOFT))],{cap:'Toughest and easiest football schedules so far'})(ph)},
      boxes([{b:'▲ ▲',s:'beat a strong team',c:GREEN},{b:'▲',s:'beat a weak team',c:GREEN},{b:'▼',s:'lose to a strong team',c:RED},{b:'▼ ▼',s:'lose to a weak team',c:RED}])],
    probability:[tenGames,
      rows([['50% favorite','1 in 2',50],['60% favorite','2 in 5',40],['70% favorite','3 in 10',30],['80% favorite','1 in 5',20],['90% favorite','1 in 10',10]].map(([l,v,p])=>({l,v,p:p*1.6,c:RED})),{cap:'How often the favorite loses'}),
      ph=>rows((card()?.by_confidence||[]).map(b=>({l:`Said ${b.band}`,v:pctOf(b.hit_rate_pct),p:b.hit_rate_pct,tick:b.expected_hit_rate_pct,c:GREEN})),{cap:'Bar: how often they won. White line: what the model expected.'})(ph)],
    market:[ph=>{const p=picks().filter(x=>x.market_pct!=null).sort((x,y)=>Math.abs(y.model_pct-y.market_pct)-Math.abs(x.model_pct-x.market_pct))[0];
        return rows([{l:'Matchday says',v:pctOf(p?p.model_pct:62),p:p?p.model_pct:62},{l:'The market says',v:pctOf(p?p.market_pct:55),p:p?p.market_pct:55,c:SOFT}],{cap:p?`The chance ${name(p.pick_name)} wins its next game`:'One team, two opinions'})(ph)},
      ph=>{const v=card()?.versus_market||{};return rows([['Both agreed',v.agreed_with_market,GREEN],['They disagreed',v.disagreed_with_market,LIME]].filter(([,b])=>b?.picks).map(([l,b,c])=>({l,v:pctOf(b.hit_rate_pct),p:b.hit_rate_pct*.9,c})),{cap:'How often the football picks won'})(ph)},
      boxes([{b:'The model',s:'built from results'},{b:'The market',s:'where a price exists'},{b:'The chance',s:'you see on a game',c:LIME}],['+','='])],
    efficiency:[sameTen,
      boxes([{b:'3.2',s:'expected points after the play'},{b:'2.0',s:'expected points before it'},{b:'+1.2',s:'expected points added',c:LIME}],['−','=']),
      cols([{l:'1st & 10',v:'5 yards',p:50},{l:'2nd & 10',v:'7 yards',p:70},{l:'3rd & 10',v:'10 yards',p:100},{l:'4th & 10',v:'10 yards',p:100}]),
      ph=>{const all=results(),r=all.find(x=>Math.sign(x.home_score-x.away_score)!==Math.sign(x.play_metrics.home.epa_per_play-x.play_metrics.away.epa_per_play))||all[0];
        if(!r)return rows([{l:'Lost, 24 points',v:'+0.18',p:90},{l:'Won, 27 points',v:'+0.09',p:45,c:SOFT}],{cap:'Expected points added per play'})(ph);
        const h=r.play_metrics.home.epa_per_play,a=r.play_metrics.away.epa_per_play,lo=Math.min(0,h,a),span=Math.max(h,a)-lo||1,one=(n,s,o,v)=>({l:`${name(n)} ${s}`,v:`${v>=0?'+':'−'}${Math.abs(v).toFixed(2)}`,p:Math.max(4,90*(v-lo)/span),c:s>o?SOFT:LIME});
        return rows([one(r.home,r.home_score,r.away_score,h),one(r.away,r.away_score,r.home_score,a)].sort((x,y)=>y.p-x.p),{cap:'Expected points added per play, and the final score'})(ph)}],
    basketball:[ph=>{const all=Object.entries(hoopsTeams()).filter(([,v])=>v.tempo&&v.games>=5).sort((x,y)=>y[1].tempo-x[1].tempo);if(all.length<8)return '';
        return rows([...all.slice(0,3).map(([n,v])=>({l:name(n),v:f1(v.tempo),p:92*v.tempo/all[0][1].tempo})),...all.slice(-3).map(([n,v])=>({l:name(n),v:f1(v.tempo),p:92*v.tempo/all[0][1].tempo,c:SOFT}))],{cap:'Possessions a game: the fastest three and the slowest three'})(ph)},
      rows([{l:'84 points, 80 trips',v:'105',p:80,c:SOFT},{l:'72 points, 60 trips',v:'120',p:91}],{cap:'A fast team and a slow one, per 100 possessions'}),
      boxes([{b:'Shooting',s:'with threes worth more'},{b:'Turnovers',s:'keeping the ball'},{b:'Rebounds',s:'second chances on offense'},{b:'Free throws',s:'getting to the line'}]),
      oneOf],
    preseason:[ph=>{const W=ph?620:960,y=150,a=ph?90:140,b=ph?520:800,m=ph?345:540,s=ph?30:34;return svg(W,280,stroke(`M30 ${y}H${W-30}`,INK,5)+`<circle cx="${a}" cy="${y}" r="13" fill="${INK}"/><circle cx="${b}" cy="${y}" r="26" fill="none" stroke="${INK}" stroke-width="5" stroke-dasharray="9 9"/><circle cx="${m}" cy="${y}" r="26" fill="${LIME}" stroke="${INK}" stroke-width="4"/>`
        +stroke(`M${b-6} ${y-44}C${b-40} ${y-104} ${m+40} ${y-104} ${m+8} ${y-46}M${m+10} ${y-74}L${m+8} ${y-46}L${m+34} ${y-58}`,LIME,5)+tx(a,y+72,'Average',s,SOFT)+tx(m,y+72,'This season starts',s,LIME)+tx(b,y+(ph?112:72),'Last season',s))},
      boxes([{b:'Returning',s:'minutes and points that stay',c:GREEN},{b:'Transfers',s:'players who arrive',c:GREEN},{b:'Recruits',s:'the new class',c:GREEN},{b:'Departures',s:'players who left',c:RED},{b:'Coach',s:'a new one or not'}]),
      cols([{l:'No games',v:'100%',p:100},{l:'5 games',v:'50%',p:50},{l:'10 games',v:'33%',p:33},{l:'20 games',v:'20%',p:20}])],
    scorecard:[boxes([{b:'Pick',s:'made before the game'},{b:'Lock',s:'an hour before kickoff',c:LIME},{b:'Final',s:'the game ends'},{b:'Graded',s:'by the final score',c:GREEN}],['→','→','→']),
      ph=>{const s=g('MATCHDAY_ENGINE_SCORECARD')?.sports||{};return rows([['Football',s.ncaaf],['Basketball',s.ncaam]].filter(([,c])=>c?.record?.expected_hit_rate_pct!=null).flatMap(([l,c])=>[{l:`${l} won`,v:pctOf(c.record.hit_rate_pct),p:c.record.hit_rate_pct,c:GREEN},{l:`${l} expected`,v:pctOf(c.record.expected_hit_rate_pct),p:c.record.expected_hit_rate_pct,c:SOFT}]),{cap:'This season so far'})(ph)},
      rows([{l:'Big favorites',v:'80%',p:80,tick:85,c:RED},{l:'Close games',v:'60%',p:60,tick:55,c:GREEN}],{cap:'Bar: how often they won. White line: what was expected.'})],
    correlation:[boxes([{b:'A lead',s:'the team is already winning',c:LIME},{b:'More runs',s:'to burn the clock'},{b:'A big total',s:'that did not cause the win'}],['→','→']),
      ph=>{const e=statWins('epa_per_play'),s=statWins('success_rate'),p=statWins('plays');return rows([['Better per play',e,GREEN],['Better success rate',s,LIME],['Ran more plays',p,SOFT]].filter(([,x])=>x).map(([l,x,c])=>({l,v:`${x.pct}%`,p:x.pct*.9,c})),{cap:'How often that team won this football season'})(ph)},
      fork('A great program',['Big crowds','Home wins']),
      cols([{l:'Close games last year',v:'6–0',p:100},{l:'Close games this year',v:'3–3',p:50,c:SOFT}]),
      boxes([{b:'1',s:'Did the score cause the stat?',c:LIME},{b:'2',s:'Did something else cause both?',c:LIME},{b:'3',s:'Does it hold up next season?',c:LIME}])],
    net:[boxes([{b:'Results',s:'who you beat, and where'},{b:'Efficiency',s:'points per possession, adjusted'},{b:'NET rank',s:'1 is the best',c:LIME}],['+','=']),
      quadrants,
      rows([{l:'At home',v:'top 30',p:38,c:SOFT},{l:'Neutral site',v:'top 50',p:63},{l:'On the road',v:'top 75',p:90,c:GREEN}],{cap:'Opponents that count as Quadrant 1'}),
      boxes([{b:'Power rating',s:'How good is this team?'},{b:'Résumé',s:'What has this team done?',c:LIME}]),
      boxes([{b:'5 big wins',s:'48th in the power rating. The committee leans here.',c:GREEN},{b:'2 big wins',s:'35th in the power rating.'}])],
    bracketguide:[cols([70,49,34,24,17,12].map((p,i)=>({l:i?i===5?'6 wins':String(i+1):'1 win',v:`${p}%`,p:p*1.35}))),
      boxes([{b:'76',s:'teams in the field'},{b:'12',s:'games in the Opening Round'},{b:'64',s:'teams in the bracket',c:LIME}],['→','→']),
      pairings,
      rows([{l:'A 9 seed beats an 8',v:'about half the time',p:50},{l:'A 12 seed beats a 5',v:'about 1 in 3',p:34}]),
      cols([['Round 1','1',1],['Round 2','2',2],['Sweet 16','4',4],['Elite 8','8',8],['Final 4','16',16],['Champion','32',32]].map(([l,v,p])=>({l,v,p:p/.32}))),
      boxes([{b:'Field and seed odds',s:'cover the whole season'},{b:'Round and title odds',s:'once the team is in',c:LIME}],['→'])],
    conftourney:[boxes([{b:'3 or 4 wins',s:'in a few days'},{b:'Champion',s:'of the conference'},{b:'In',s:'the NCAA tournament',c:LIME}],['→','→']),
      cols([{l:'1 win',v:'75%',p:95},{l:'2 wins',v:'56%',p:71},{l:'3 wins',v:'42%',p:53}]),
      ph=>rows(confFavs().slice(0,5).map(x=>({l:name(x.name),v:pctOf(100*x.p),p:90*x.p,c:tint(x.name),vc:INK})),{cap:'Chance to win their conference tournament'})(ph),
      boxes([{b:'Upset',s:'a surprise champion takes a bid',c:RED},{b:'Still in',s:'the favorite makes the field anyway'},{b:'One less',s:'place for the bubble',c:RED}],['→','→'])],
  };
  // The list on the left, the page each lesson leads to, and the floor behind it.
  const GROUPS=[['The basics',['rating','sos','probability']],['Inside the games',['efficiency','basketball','correlation']],['Check the model',['scorecard','market','preseason']],['March',['net','bracketguide','conftourney']]];
  const LEADS_TO={rating:['groups','Open the ratings'],sos:['news','See it in Research'],probability:['score','Open the Scorecard'],market:['score','Open the Scorecard'],efficiency:['results','Open a result'],basketball:['groups','Open the ratings','ncaam'],preseason:['groups','Open the ratings','ncaam'],
    scorecard:['score','Open the Scorecard'],correlation:['score','Open the Scorecard'],net:['bracket','Open Bracketology','ncaam'],bracketguide:['bracket','Open Bracketology','ncaam'],conftourney:['bracket','Open Bracketology','ncaam']};
  const HOOPS=new Set(['basketball','preseason','net','bracketguide','conftourney']);
  const ORDER=GROUPS.flatMap(([,ids])=>ids),lesson=id=>LESSONS.find(l=>l.id===id);
  let TAB='lessons',LESSON=ORDER[0],PART=0,QUERY='';
  const PHONE=window.matchMedia('(max-width:700px)');

  function stageHTML(){
    const l=lesson(LESSON),n=l.sections.length,[head,text]=l.sections[PART],last=PART===n-1,next=lesson(ORDER[ORDER.indexOf(LESSON)+1]),to=LEADS_TO[LESSON];
    let art='';try{art=DRAW[LESSON][PART](PHONE.matches)}catch(e){}
    const open=!last?'':to[2]?`<a class="lnStep ghost" href="/?view=${to[0]}&sport=${to[2]}">${esc(to[1])}</a>`:`<button type="button" class="lnStep ghost" onclick="setView('${to[0]}')">${esc(to[1])}</button>`;
    return `<h2>${esc(PART?head:l.title)}</h2><p>${esc(text)}</p><div class="lnArt">${art}</div>
      <div class="lnFoot"><span>Part ${PART+1} of ${n}</span>${PART?'<button type="button" class="lnStep ghost" data-step="back" onclick="window.__learnStep(-1)">Back</button>':''}${open}${!last?'<button type="button" class="lnStep" data-step="next" onclick="window.__learnStep(1)">Next <span aria-hidden="true">→</span></button>'
        :next?`<button type="button" class="lnStep onward" data-step="next" onclick="window.__learnOpen('${next.id}')"><span class="lnNextWord">Next: </span>${esc(next.title)} <span aria-hidden="true">→</span></button>`:''}</div>`;
  }
  // Lessons and Findings share one folding menu: a topic, then what it holds.
  const topicsHTML=(menu,groups,kind,open)=>groups.map(([h,items],i)=>`<div class="lnTopic"><h3><button type="button" aria-expanded="false" aria-controls="${menu}${i}" onclick="window.__learnTopic('${menu}',${i})">${h}</button></h3><div id="${menu}${i}">${items.map(([id,t])=>`<button type="button" data-${kind}="${id}" onclick="${open}('${id}')">${esc(t)}</button>`).join('')}</div></div>`).join('');
  const boardHTML=()=>`<div class="lnBoard" id="lnBoard"><button type="button" class="lnPick" aria-expanded="false" aria-controls="lnMenu" onclick="window.__learnPick()"><span></span></button>
      <nav class="lnMenu" id="lnMenu" aria-label="Lessons">${topicsHTML('lnMenu',GROUPS.map(([h,ids])=>[h,ids.map(id=>[id,lesson(id).title])]),'lesson','window.__learnOpen')}</nav>
      <section class="lnStage" id="lnStage" aria-live="polite"></section></div>`;
  // One topic is open at a time.
  const openTopic=(menu,k)=>document.querySelectorAll(`#${menu} .lnTopic`).forEach((t,i)=>{t.classList.toggle('open',i===k);t.querySelector('h3 button').setAttribute('aria-expanded',String(i===k))});
  window.__learnTopic=(menu,i)=>openTopic(menu,document.querySelectorAll(`#${menu} .lnTopic`)[i]?.classList.contains('open')?-1:i);
  function paintBoard(){
    const board=document.getElementById('lnBoard');if(!board)return;
    openTopic('lnMenu',GROUPS.findIndex(([,ids])=>ids.includes(LESSON)));
    const stage=document.getElementById('lnStage'),step=document.activeElement?.dataset?.step;
    stage.innerHTML=stageHTML();stage.classList.toggle('hoops',HOOPS.has(LESSON));
    board.querySelectorAll('[data-lesson]').forEach(b=>{if(b.dataset.lesson===LESSON)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
    pickLabel(false);
    // Keep the keyboard on the button that was pressed.
    if(step)(stage.querySelector(`[data-step="${step}"]`)||stage.querySelector('[data-step="next"]'))?.focus({preventScroll:true});
    if(lesson(LESSON).needs==='bracket'&&!BRK)loadBrk().then(d=>{if(d&&lesson(LESSON).needs==='bracket')paintBoard()});
  }
  function pickLabel(open){
    const board=document.getElementById('lnBoard'),pick=board?.querySelector('.lnPick');if(!pick)return;
    board.classList.toggle('picking',open);pick.setAttribute('aria-expanded',String(open));pick.firstElementChild.textContent=open?'Pick a lesson':lesson(LESSON).title;
  }
  const boardInView=()=>{const b=document.getElementById('lnBoard');if(b&&b.getBoundingClientRect().top<0)b.scrollIntoView({block:'start'})};
  window.__learnPick=()=>pickLabel(!document.getElementById('lnBoard')?.classList.contains('picking'));
  window.__learnStep=d=>{PART=Math.max(0,Math.min(lesson(LESSON).sections.length-1,PART+d));paintBoard();boardInView()};
  window.__learnOpen=id=>{if(!lesson(id))return;LESSON=id;PART=0;if(TAB!=='lessons'||!document.getElementById('lnBoard')){TAB='lessons';renderLearn()}else paintBoard();boardInView();if(VIEW==='learn')linkView()};
  // The open tab or lesson, for the page's address (app-3-panels.js).
  window.__learnLink={get:()=>TAB!=='lessons'?{tab:TAB}:LESSON===ORDER[0]?{}:{lesson:LESSON},
    set:p=>{if(p.get('finding'))return;TAB=['findings','glossary'].includes(p.get('tab'))?p.get('tab'):'lessons';const l=lesson(p.get('lesson'))?p.get('lesson'):ORDER[0];if(l!==LESSON){LESSON=l;PART=0}}};
  window.__learnTab=t=>{TAB=t;linkView();renderLearn();document.querySelector(`#view-learn [data-tab="${t}"]`)?.focus({preventScroll:true})};
  PHONE.addEventListener?.('change',()=>{paintBoard();paintTerm()});

  let OPEN=null,lastFocus=null;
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
    const nav=`<nav class="lnNav">${prev?`<button type="button" onclick="window.__findingOpen('${prev.id}')"><span aria-hidden="true">←</span> ${esc(prev.title)}</button>`:'<span></span>'}${next?`<button type="button" onclick="window.__findingOpen('${next.id}')">${esc(next.title)} <span aria-hidden="true">→</span></button>`:''}</nav>`;
    return `<div class="lnSheet" role="dialog" aria-modal="true" aria-labelledby="lnTitle"><header class="lnHead"><div><span class="lnCount">Matchday findings · ${esc(f.sport)}</span><h2 id="lnTitle">${esc(f.title)}</h2><p>${esc(f.hook)}</p></div><button type="button" class="lnClose" aria-label="Close finding" onclick="window.__learnClose()">×</button></header><div class="lnBody">${body}${nav}</div></div>`;
  }
  window.__findingOpen=id=>{
    const f=(FINDINGS||[]).find(x=>x.id===id);if(f){showSheet(id,findingHTML(f));return}
    if(!FINDINGS)loadFindings().then(()=>{const g=FINDINGS.find(x=>x.id===id);if(g)showSheet(id,findingHTML(g))});
  };
  /* The board (owner picked it 2026-12-24): findings on the left, the picked one on
     the right with its chart. Words, numbers and charts come from each article's
     `board`; the two charts about our own record read the live Scorecard. */
  const FIND_GROUPS=[['Basketball',f=>f.sport==='Basketball'],['Football',f=>f.sport==='Football'],['Do it yourself',f=>f.sport==='Both sports']];
  const FC={green:GREEN,red:RED,soft:'#7d8b9c'};
  const fdRows=items=>`<div class="fdRows">${items.map(([l,v,p,c])=>`<div><span>${esc(l)}</span><b>${esc(v)}</b><u><i style="width:${Math.max(2,p)}%;background:${FC[c]||LIME}"></i></u></div>`).join('')}</div>`;
  const FIND_CHART={
    rows:c=>fdRows(c.items),
    cols:c=>`<div class="fdCols">${c.items.map(([l,v,p,k])=>`<div><i style="height:${p}%;background:${FC[k]||LIME}"><b>${esc(v)}</b></i><span>${esc(l)}</span></div>`).join('')}</div>`,
    squares:c=>`<div class="fdSquares">${c.items.map(([l,v])=>`<div class="${v==='worse'?'bad':''}"><b>${esc(l)}</b><span>${v==='worse'?'Made it worse':'No help'}</span></div>`).join('')}</div>`,
    range:c=>{const at=v=>50+50*v/c.max;return `<div class="fdRange"><p><span>Helped</span><span>Hurt</span></p>${c.items.map(([l,lo,mid,hi])=>`<div><u><s></s><i style="left:${at(lo)}%;width:${at(hi)-at(lo)}%"></i><em style="left:${at(mid)}%"></em></u><span>${esc(l)}</span></div>`).join('')}</div>`},
    pairs:()=>{const b=card()?.by_confidence||[];return b.length?`<div class="fdPairs">${b.map(x=>`<div><u><i style="height:${x.expected_hit_rate_pct}%"><b>${Math.round(x.expected_hit_rate_pct)}</b></i><i class="won" style="height:${x.hit_rate_pct}%"><b>${Math.round(x.hit_rate_pct)}</b></i></u><span>${esc(x.band)}</span></div>`).join('')}</div>`:''},
    market:()=>{const v=card()?.versus_market||{},r=(l,b,c)=>b?.picks?[l,rec(b),b.hit_rate_pct,c]:null,rowsOf=[r('We agreed',v.agreed_with_market,'green'),r('We disagreed',v.disagreed_with_market,'red')].filter(Boolean);return rowsOf.length?fdRows(rowsOf):''},
    steps:c=>`<ol class="fdSteps">${c.items.map(([b,t],i)=>`<li><i>${i+1}</i><b>${esc(b)}</b><span>${esc(t)}</span></li>`).join('')}</ol>`,
    bell:()=>{const pts=[];for(let x=0;x<=600;x+=6)pts.push([x,176-160*Math.exp(-(((x-330)/115)**2)/2)]);const at=q=>q.map(([x,y])=>`${x} ${y.toFixed(1)}`).join('L'),z=222;
      return `<svg class="fdBell" viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true"><path d="M0 178L${at(pts.filter(q=>q[0]<=z))}L${z} 178Z" fill="#44546a"/><path d="M${z} 178L${at(pts.filter(q=>q[0]>=z))}L600 178Z" fill="${GREEN}"/></svg><div class="fdKey"><span><i></i>Loses</span><span><i class="won"></i>Wins</span></div>`},
  };
  let FINDING='';
  const picked=()=>FINDINGS.find(f=>f.id===FINDING)||FINDINGS[0];
  function findingStage(f){
    const c=f.board?.chart,art=c&&FIND_CHART[c.kind]?FIND_CHART[c.kind](c):'',key=c?.kind==='pairs'?'<div class="fdKey"><span><i></i>We said</span><span><i class="won"></i>They won</span></div>':'';
    return `<small class="fdSport">${esc(f.sport)}</small><h2>${esc(f.title)}</h2><p>${esc(f.hook)}</p><div class="fdArt">${art}${art?key:''}${art&&c.cap&&!key?`<p class="fdCap">${esc(c.cap)}</p>`:''}</div>
      <div class="fdFacts">${(f.board?.facts||[]).map(([b,t])=>`<div><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join('')}</div>
      <div class="fdFoot"><button type="button" class="lnStep" onclick="window.__findingOpen('${f.id}')">${f.sport==='Both sports'?'Read the guide':'Read the full study'}</button><button type="button" class="lnStep ghost" onclick="window.__findingShare('${f.id}')"><span role="status">Share</span></button></div>`;
  }
  const findingBoard=()=>`<div class="lnBoard fdBoard" id="fdBoard"><button type="button" class="lnPick" aria-expanded="false" aria-controls="fdMenu" onclick="window.__findingMenu()"><span></span></button>
      <nav class="lnMenu" id="fdMenu" aria-label="Findings">${topicsHTML('fdMenu',FIND_GROUPS.map(([h,is])=>[h,FINDINGS.filter(is).map(f=>[f.id,f.title])]),'finding','window.__findingPick')}</nav>
      <section class="lnStage fdStage" id="fdStage" aria-live="polite"></section></div>`;
  function findingMenu(open){
    const b=document.getElementById('fdBoard'),pick=b?.querySelector('.lnPick');if(!pick)return;
    b.classList.toggle('picking',open);pick.setAttribute('aria-expanded',String(open));pick.firstElementChild.textContent=open?'Pick a finding':picked().title;
  }
  function paintFinding(){
    const board=document.getElementById('fdBoard');if(!board)return;const f=picked(),stage=document.getElementById('fdStage');
    openTopic('fdMenu',FIND_GROUPS.findIndex(([,is])=>is(f)));
    stage.innerHTML=findingStage(f);stage.classList.toggle('hoops',f.sport==='Basketball');
    board.querySelectorAll('[data-finding]').forEach(b=>{if(b.dataset.finding===f.id)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
    findingMenu(false);
  }
  window.__findingMenu=()=>findingMenu(!document.getElementById('fdBoard')?.classList.contains('picking'));
  window.__findingPick=id=>{FINDING=id;paintFinding();const b=document.getElementById('fdBoard');if(b&&b.getBoundingClientRect().top<0)b.scrollIntoView({block:'start'})};
  window.__findingShare=async id=>{
    const f=(FINDINGS||[]).find(x=>x.id===id),say=document.querySelector('#fdStage [role="status"]');if(!f)return;
    const url=`${location.origin}/learn/findings/${encodeURIComponent(id)}/`;
    try{if(navigator.share&&PHONE.matches){await navigator.share({title:f.title,url});return}await navigator.clipboard.writeText(url);if(say)say.textContent='Link copied'}
    catch(e){if(e?.name!=='AbortError'&&say)say.textContent='Could not copy'}
  };
  let findingLinked=false,linkRead=false;
  const fillFindings=()=>{
    const host=document.getElementById('lnFindGrid');if(!host||!FINDINGS)return;
    if(!FINDINGS.length){host.innerHTML='<p class="fdNone">The findings did not load. Try again in a moment.</p>';return}
    // A shared link (?view=learn&finding=<id>) opens on its article, once.
    const want=pageParams().get('finding'),linked=want&&!findingLinked&&FINDINGS.some(f=>f.id===want);
    if(linked)FINDING=want;
    host.innerHTML=findingBoard();host.removeAttribute('aria-busy');paintFinding();
    if(linked){findingLinked=true;window.__findingOpen(want)}
  };
  (window.requestIdleCallback||(f=>setTimeout(f,1500)))(()=>loadFindings());
  window.__learnClose=()=>{const host=document.getElementById('learnModal');if(host)host.classList.remove('show');OPEN=null;lastFocus?.focus?.()};
  window.openLesson=id=>{setView('learn');window.__learnOpen(id)};

  // The glossary (owner, 2026-12-26: 42 definitions at once was "a bit much"):
  // the terms sorted by topic, and only the picked one's meaning on show.
  const TERM_GROUPS=[['Ratings',['Rating','Adjusted offense / defense','Strength of schedule','Home edge','Preseason rating','Résumé']],
    ['Picks',['Win probability','Projected score','Lock','Hit rate','Expected hit rate','Calibration','Pick rating']],
    ['Football and polls',['EPA per play','Success rate','FCS','AP Top 25','Matchday Terminal Poll']],
    ['Basketball',['Efficiency','Tempo','Four factors','Effective field-goal %','Offensive rebound rate','Free-throw rate','Turnover rate']],
    ['March',['Bracketology','Bubble','Automatic bid','NET','Quadrant','Team sheet','Opening Round']],
    ['Good to know',['Market','Upset watch','Correlation','Causation','Regression to the mean']]];
  let TERM='Rating';
  const meaning=t=>GLOSSARY.find(([x])=>x===t)?.[1]||'';
  const termsHTML=()=>`<div class="gl"><input type="search" class="lnSearch" value="${esc(QUERY)}" placeholder="Search the glossary" aria-label="Search the glossary" oninput="window.__learnFilter(this.value)">
      <div class="glPick" id="glPick" aria-live="polite"></div>
      <div class="glTerms">${TERM_GROUPS.map(([h,ts])=>`<section><h3>${h}</h3>${ts.map(t=>`<button type="button" data-term="${esc(t)}" onclick="window.__learnTerm(this.dataset.term)">${esc(t)}</button>`).join('')}</section>`).join('')}<p class="glNone" hidden>No term matches that.</p></div></div>`;
  // On a phone the meaning opens right under the tapped term.
  function paintTerm(){
    const box=document.getElementById('glPick'),gl=box?.closest('.gl');if(!box)return;let on=null;
    gl.querySelectorAll('[data-term]').forEach(b=>{if(b.dataset.term===TERM){on=b;b.setAttribute('aria-current','true')}else b.removeAttribute('aria-current')});
    box.innerHTML=`<h2>${esc(TERM)}</h2><p>${esc(meaning(TERM))}</p>`;
    if(PHONE.matches&&on)on.after(box);else gl.querySelector('.glTerms').before(box);
  }
  window.__learnTerm=t=>{TERM=t;paintTerm()};
  window.renderLearn=function(){
    const host=document.getElementById('view-learn');if(!host)return;
    // A link to a finding, a lesson or the glossary opens on it, once.
    if(!linkRead){linkRead=true;const q=pageParams();
      if(q.get('finding')||q.get('tab')==='findings')TAB='findings';else if(q.get('tab')==='glossary')TAB='glossary';
      if(lesson(q.get('lesson')))LESSON=q.get('lesson')}
    const tabs=[['lessons','Lessons'],['findings','Findings'],['glossary','Glossary']].map(([k,l])=>`<button type="button" data-tab="${k}" aria-pressed="${k===TAB}" onclick="window.__learnTab('${k}')">${l}</button>`).join('');
    const body=TAB==='findings'?`<section class="lnFindings" aria-label="Matchday findings"><div class="lnFindHost" id="lnFindGrid"${FINDINGS?'':' aria-busy="true"'}></div></section>`
      :TAB==='glossary'?termsHTML()
      :boardHTML();
    host.innerHTML=`<div class="vhead pageHead" role="heading" aria-level="1">Learn</div><div class="lnTabs" role="group" aria-label="Learn sections">${tabs}</div>${body}`;
    if(TAB==='lessons')paintBoard();
    else if(TAB==='glossary')window.__learnFilter(QUERY);
    else if(FINDINGS)fillFindings();else loadFindings().then(fillFindings);
  };
  window.__learnFilter=q=>{
    QUERY=String(q||'');const k=QUERY.toLowerCase().trim(),all=[...document.querySelectorAll('#view-learn .gl [data-term]')];if(!all.length)return;
    // A term's own name first, so "NET" opens NET and not a term that mentions it.
    const score=t=>{const n=t.toLowerCase();return n===k?4:n.startsWith(k)?3:n.includes(k)?2:meaning(t).toLowerCase().includes(k)?1:0};
    all.forEach(b=>{b.hidden=!!k&&!score(b.dataset.term)});
    document.querySelectorAll('#view-learn .glTerms section').forEach(x=>{x.hidden=!x.querySelector('[data-term]:not([hidden])')});
    const best=k?all.filter(b=>!b.hidden).sort((x,y)=>score(y.dataset.term)-score(x.dataset.term))[0]:null;
    if(best)TERM=best.dataset.term;
    document.querySelector('#view-learn .glNone').hidden=!k||!!best;document.getElementById('glPick').hidden=!!k&&!best;paintTerm();
  };
})();
