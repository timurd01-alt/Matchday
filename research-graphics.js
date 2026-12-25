/* Research: Just for fun, and Style twins under Playing style. How safe a lead is, comebacks, win chains, conference loops, every final score,
   weather games and style twins. Everything but the lead counts is read from finals already on the
   page (team-form-history.js), the team profiles in the snapshot, and
   research_weather_ncaaf.json (pipeline/weather_games.py) and
   research_comebacks.json (pipeline/comebacks.py). Nothing here is a forecast. Loaded straight after app-2-views.js, whose helpers it uses. */
const RS_GFX_STATE={ncaaf:{},ncaam:{}};
const RS_GFX_CACHE=new Map();
let RS_GFX_WEATHER; // undefined: not asked for · null: loading · false: none · object
const RS_GFX_STYLE={
  ncaaf:[['Passing',t=>t.style?.early_down_pass_rate],['Big plays',t=>t.style?.explosive_rate],['4th-down tries',t=>t.style?.fourth_down_go_rate],
    ['Pace',t=>t.snaps_per_game],['Sacks made',t=>t.style?.def_sack_rate],['Big plays allowed',t=>t.style?.def_explosive_rate]],
  ncaam:[['Pace',t=>t.tempo],['Shooting',t=>t.efg],['Free throws',t=>t.ft_rate],['Offensive boards',t=>t.orb_rate],
    ['Turnovers',t=>t.tov_rate],['Takeaways',t=>t.def_tov_rate]]
};

/* A loop through every team in `teams`, each having beaten the next, or null.
   Fewest-options-first search with a step limit, so a conference that has no
   loop costs a few milliseconds instead of an exhaustive search. null only
   means none was found; the page never says one is impossible. */
function rsGfxLoop(teams,beat,limit=20000){
  const inside=new Set(teams),out=new Map(teams.map(t=>[t,[...(beat.get(t)?.keys()||[])].filter(u=>inside.has(u))]));
  const beaten=new Set([...out.values()].flat());
  if(teams.length<4||teams.some(t=>!out.get(t).length||!beaten.has(t)))return null;
  const start=teams.slice().sort((a,b)=>out.get(a).length-out.get(b).length)[0];
  const path=[start],used=new Set(path);let steps=0;
  const go=()=>{
    const last=path[path.length-1];
    if(path.length===teams.length)return out.get(last).includes(start);
    if(++steps>limit)return false;
    const next=out.get(last).filter(u=>!used.has(u)).map(u=>[out.get(u).filter(v=>!used.has(v)).length,u]).sort((a,b)=>a[0]-b[0]);
    for(const [,u] of next){path.push(u);used.add(u);if(go())return true;path.pop();used.delete(u);if(steps>limit)return false}
    return false;
  };
  return go()?path:null;
}
/* For every team, the next step of its shortest chain of wins to `target`. */
function rsGfxChains(target,beat){
  const lostTo=new Map();
  for(const [w,ls] of beat)for(const l of ls.keys()){if(!lostTo.has(l))lostTo.set(l,[]);lostTo.get(l).push(w)}
  const next=new Map([[target,null]]),queue=[target];
  for(let i=0;i<queue.length;i++)for(const w of lostTo.get(queue[i])||[])if(!next.has(w)){next.set(w,queue[i]);queue.push(w)}
  return next;
}
function rsGfxData(){
  const sport=currentSportKey(),table=collegeRankingTable();
  const ranked=(table?.rankings||[]).filter(r=>r?.name&&Number(r.rank)>0).slice().sort((a,b)=>a.rank-b.rank);
  const finals=typeof MATCHDAY_TEAM_FORM==='undefined'?[]:MATCHDAY_TEAM_FORM[sport]||[];
  if(ranked.length<20||finals.length<50)return null;
  const key=`${sport}|${finals.length}|${ranked.length}|${table?.published_on||''}`;
  if(RS_GFX_CACHE.has(key))return RS_GFX_CACHE.get(key);
  const map=rsFinalNameMap(ranked,finals),beat=new Map(),scores=new Map(),games=[];
  for(const g of finals){
    const hs=Number(g?.score?.home),as=Number(g?.score?.away);
    if(!Number.isFinite(hs)||!Number.isFinite(as)||hs===as)continue;
    const h=map.get(g.home?.name)?.name,a=map.get(g.away?.name)?.name;
    if(!h&&!a)continue;
    const homeWon=hs>as,win=homeWon?h:a,lose=homeWon?a:h,ws=Math.max(hs,as),ls=Math.min(hs,as);
    games.push({win,lose,ws,ls,winName:homeWon?g.home.name:g.away.name,loseName:homeWon?g.away.name:g.home.name});
    if(win&&lose){if(!beat.has(win))beat.set(win,new Map());beat.get(win).set(lose,[ws,ls])}
  }
  const byConf=new Map();
  for(const r of ranked)if(r.conference&&!/independent/i.test(r.conference)){if(!byConf.has(r.conference))byConf.set(r.conference,[]);byConf.get(r.conference).push(r)}
  const loops=[...byConf].map(([conf,rows])=>({conf,avg:rows.reduce((s,r)=>s+r.rank,0)/rows.length,loop:rsGfxLoop(rows.map(r=>r.name),beat)}))
    .filter(c=>c.loop).sort((a,b)=>a.avg-b.avg);
  const D={sport,ranked,beat,games,loops,top:ranked[0].name,next:rsGfxChains(ranked[0].name,beat)};
  RS_GFX_CACHE.clear();RS_GFX_CACHE.set(key,D);
  return D;
}
function rsGfxSelect(kind,label,options,value){
  return `<select class="rrSel" data-gfx="${kind}" aria-label="${esc(label)}" onchange="rsGfxSet(this)">${options.map(n=>`<option value="${esc(n)}"${n===value?' selected':''}>${esc(rsShortName(n))}</option>`).join('')}</select>`;
}
function rrChips(kind,label,options,value){
  return `<div class="rrChips" role="group" aria-label="${label}">${options.map(([v,text])=>`<button type="button" data-gfx="${kind}" data-value="${esc(v)}" aria-pressed="${v===value}" onclick="rsGfxSet(this)">${text}</button>`).join('')}</div>`;
}
function rsGfxPicked(kind,options,fallback){
  const v=RS_GFX_STATE[currentSportKey()]?.[kind];
  return options.includes(v)?v:options.find(n=>isFavoriteTeam(n))||(options.includes(fallback)?fallback:options[0]);
}
function rsGfxTeams(names){return names.filter(rsTeamOK).sort((a,b)=>rsShortName(a).localeCompare(rsShortName(b)))}

function rsGfxChain(D){
  const linked=D.ranked.map(r=>r.name).filter(n=>n!==D.top&&D.next.has(n)),options=rsGfxTeams(linked);
  if(!options.length)return '';
  const team=rsGfxPicked('chain',options,linked[linked.length-1]),steps=[];
  for(let t=team;D.next.get(t);t=D.next.get(t))steps.push([t,...D.beat.get(t).get(D.next.get(t))]);
  const n=steps.length+1,fill=c=>c-(n-1)%c,
    // The last tile stretches over whatever its row has left.
    tile=(name,text,end='')=>`<li class="rrTile${end}" style="--c:${rrColor(name).bg}${end?`;--s5:${n<5?1:fill(5)};--s4:${n<5?1:fill(4)};--s2:${fill(2)}`:''}"><div>${rrMark(name)}${rrName(name)}</div><span>${text}</span></li>`;
  return `<section class="rrBox rrBig" data-gfx-block="chain"><div class="rrPick"><h3>${rrN(team)} can say they're better than ${rrN(D.top)}</h3>${rsGfxSelect('chain','Team to start the chain from',options,team)}</div>`
    +`<ol class="rrTiles rrChain" data-n="${Math.min(n,5)}">${steps.map(([t,w,l])=>tile(t,`beat <b class="rrNw">${w}–${l}</b> <i aria-hidden="true">→</i>`)).join('')}${tile(D.top,'Our No. 1',' rrEnd')}</ol></section>`;
}
function rsGfxCircle(D){
  const v=rsTeamFilterValue(),only=v.startsWith('conf:')?v.slice(5):'';
  const loops=D.loops.filter(c=>!only||c.conf===only);
  if(!loops.length)return '';
  const names=loops.map(c=>c.conf),conf=names.includes(RS_GFX_STATE[D.sport].loop)?RS_GFX_STATE[D.sport].loop:names[0];
  // Phones get a smaller ring and two-line names, so the text stays readable.
  const tall=RS_TALL.matches,R=tall?116:182,Ry=tall?116:226,cx=tall?200:300,cy=tall?170:290,dot=tall?12:13,off=tall?16:20;
  const loop=loops.find(c=>c.conf===conf).loop,n=loop.length;
  const at=i=>{const a=i/n*2*Math.PI-Math.PI/2;return [cx+R*Math.cos(a),cy+Ry*Math.sin(a),a]};
  const label=(name,x,y,side)=>{
    const w=name.split(' '),cut=tall&&side!=='middle'&&name.length>9&&w.length>1?Math.ceil(w.length/2):0;
    return cut?`<tspan x="${x}" y="${(y-7).toFixed(1)}">${esc(w.slice(0,cut).join(' '))}</tspan><tspan x="${x}" y="${(y+7).toFixed(1)}">${esc(w.slice(cut).join(' '))}</tspan>`:esc(name);
  };
  let lines='',teams='';const list=[];
  loop.forEach((t,i)=>{
    const u=loop[(i+1)%n],[x,y,a]=at(i),[p,q]=at(i+1),f=(dot+4)/Math.hypot(p-x,q-y),[w,l]=D.beat.get(t).get(u);
    const text=`${rsShortName(t)} beat ${rsShortName(u)} ${w}–${l}`,f1=v=>v.toFixed(1);list.push(text);
    lines+=`<path class="rsLoopLine" marker-end="url(#rsLoopTip)" d="M${f1(x+(p-x)*f)} ${f1(y+(q-y)*f)}L${f1(p-(p-x)*f)} ${f1(q-(q-y)*f)}"/><path class="rsLoopHit" data-gfx-tip="${esc(text)}" d="M${f1(x)} ${f1(y)}L${f1(p)} ${f1(q)}"/>`;
    const tc=teamColors(t),c=Math.cos(a),letters=teamLetters(t),fs=letters.length>3?7.5:9;
    teams+=`<circle cx="${f1(x)}" cy="${f1(y)}" r="${dot}" fill="${tc?.bg||'var(--bg2)'}" stroke="${tc?.ring||'var(--line2)'}"/><text class="rsZDiscTxt" x="${f1(x)}" y="${f1(y+fs*.365)}" text-anchor="middle" font-size="${fs}" fill="${tc?.fg||'var(--text)'}">${esc(letters)}</text>`
      +(()=>{const mid=Math.abs(c)<.2,side=mid?'middle':c>0?'start':'end',lx=f1(x+off*c),near=tall&&Math.abs(c)<.6,two=near&&label(rsShortName(t),0,0,side).includes('<tspan'),ly=y+(mid?(tall?22:24):near?(two?27:20):tall?15:18)*Math.sin(a)+5;return `<text class="rsGfxName" x="${lx}" y="${f1(ly)}" text-anchor="${side}">${label(rsShortName(t),lx,ly,side)}</text>`})();
  });
  const short=esc(rrConfName(conf));
  return `<section class="rrBox" data-gfx-block="loop"><h3>All ${n} ${short} teams beat the next one, all the way around</h3>`
    +(names.length>1?rrChips('loop','Conference',names.map(c=>[c,esc(rrConfName(c))]),conf):'')
    +`<div class="rsGfxPlot"><svg viewBox="${tall?'-8 14 416 312':'-6 24 612 534'}" role="img" aria-label="${esc(conf)}: ${n} teams, each beat the next"><defs><marker id="rsLoopTip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path class="rsLoopTip" d="M0 0L8 4L0 8z"/></marker></defs>${lines}${teams}<text class="rsLoopMid" x="${cx}" y="${cy+2}" text-anchor="middle">${short}</text><text class="rsGfxAxis" x="${cx}" y="${cy+24}" text-anchor="middle">${n} teams, one loop</text></svg></div>`
    +`<ol class="srOnly">${list.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></section>`;
}
function rsGfxScores(D,full){
  const on=rsTeamFilterOn(),games=on?D.games.filter(g=>(g.win&&rsTeamOK(g.win))||(g.lose&&rsTeamOK(g.lose))):D.games;
  if(!games.length)return '';
  const seen=new Map();
  for(const g of games){const k=`${g.ws}-${g.ls}`;if(!seen.has(k))seen.set(k,{...g,n:0});seen.get(k).n++}
  const cells=[...seen.values()],most=cells.slice().sort((a,b)=>b.n-a.n||b.ws-a.ws)[0],once=cells.filter(c=>c.n===1).length;
  // The axes cover all but the most extreme 1% of games; the count of what
  // falls outside is stated, never dropped silently.
  const hoops=D.sport==='ncaam',q=(vals,p)=>vals.slice().sort((a,b)=>a-b)[Math.min(vals.length-1,Math.floor(vals.length*p))];
  const x0=hoops?Math.floor(q(games.map(g=>g.ws),.005)/10)*10:0,x1=Math.ceil((q(games.map(g=>g.ws),.99)+1)/10)*10;
  const y0=hoops?Math.floor(q(games.map(g=>g.ls),.005)/10)*10:0,y1=Math.ceil((q(games.map(g=>g.ls),.995)+1)/10)*10;
  const W=full&&!RS_TALL.matches?1140:560,H=446,L=40,B=40,T=22,sx=(W-L-4)/(x1-x0),sy=(H-B-T)/(y1-y0),X=v=>L+(v-x0)*sx,Y=v=>H-B-(v-y0+1)*sy;
  let g='';
  for(let v=x0;v<x1;v+=10)g+=`<text class="rsGfxAxis" x="${(X(v)+sx/2).toFixed(1)}" y="${H-B+16}" text-anchor="middle">${v}</text>`;
  for(let v=y0;v<y1;v+=10)g+=`<text class="rsGfxAxis" x="${L-7}" y="${(Y(v)+sy/2+4).toFixed(1)}" text-anchor="end">${v}</text>`;
  let out=0;
  for(const c of cells){
    if(c.ws<x0||c.ws>=x1||c.ls<y0||c.ls>=y1){out+=c.n;continue}
    const tip=`${c.ws}–${c.ls}: ${c.n===1?`once, ${c.winName} over ${c.loseName}`:c.n+' games'}`;
    g+=`<rect class="rsScoreCell" x="${X(c.ws).toFixed(1)}" y="${Y(c.ls).toFixed(1)}" width="${(sx-.8).toFixed(1)}" height="${(sy-.8).toFixed(1)}" rx="1" opacity="${(.32+.68*(most.n>1?(c.n-1)/(most.n-1):1)).toFixed(2)}" data-gfx-tip="${esc(tip)}"/>`;
  }
  g+=`<text class="rsGfxAxis" x="${(L+W)/2}" y="${H-4}" text-anchor="middle">Winner's points${out?` · ${out} game${out===1?'':'s'} off the grid`:''}</text><text class="rsGfxAxis" x="${L}" y="12">Loser's points</text>`;
  const tied=cells.filter(c=>c.n===most.n).sort((a,b)=>b.ws-a.ws).map(c=>`${c.ws}–${c.ls}`);
  const title=most.n<2?'No two games have ended the same':tied.length===1?`${tied[0]} is the most common score`:tied.length<4?`${rrAnd(tied)} are the most common scores`:`${tied.length} scores are tied for most common`;
  return `<section class="rrBox" data-gfx-block="scores"><h3>${title}</h3><p class="rrCap">Every final this season${most.n>1?'. Brighter means it happened more':''}</p>`
    +`<div class="rsGfxPlot"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grid of ${cells.length} final scores. ${esc(title)}.">${g}</svg></div>`
    +`<div class="rrQs"><div class="rrQ"><b>${most.n>1?most.n:games.length}</b>${most.n>1?'games ended '+(tied.length>1?'each way':'that way'):games.length===1?'game played':'games played'}</div><div class="rrQ"><b>${once.toLocaleString('en-US')}</b>${once===1?'score':'scores'} happened only once</div></div></section>`;
}
/* The season's biggest comebacks. The file holds six checked games a sport, each
   already reduced to the few [second, margin] points this curve runs through. */
let RS_GFX_COMEBACKS; // undefined: not asked for · null: loading · false: none · object
function rsGfxComebackLoad(){
  if(RS_GFX_COMEBACKS!==undefined)return;
  RS_GFX_COMEBACKS=null;
  fetch('research_comebacks.json',{cache:'no-cache'}).then(r=>r.ok?r.json():false).catch(()=>false).then(d=>{RS_GFX_COMEBACKS=d||false;rsGfxRedraw()});
}
function rsGfxComebackLine(r,sport){
  const tall=RS_TALL.matches,W=720,H=330,pts=r.path,end=pts[pts.length-1][0],top=Math.max(6,...pts.map(p=>p[1])),low=-r.down;
  const X=t=>12+t/end*(W-24),Y=m=>22+(top-m)/(top-low)*(H-52-(tall?44:36)),f=v=>v.toFixed(1),zero=f(Y(0));
  // A curve that never swings past a score: flat where the margin turns.
  const P=pts.map(([t,m])=>[X(t),Y(m)]),S=P.slice(1).map((q,i)=>(q[1]-P[i][1])/Math.max(.01,q[0]-P[i][0]));
  const M=P.map((_,i)=>i===0?0:i===P.length-1?S[i-1]:S[i-1]*S[i]<=0?0:2*S[i-1]*S[i]/(S[i-1]+S[i]));
  const curve=`M${f(P[0][0])} ${f(P[0][1])}`+P.slice(1).map((q,i)=>{const p=P[i],h=(q[0]-p[0])/3;return `C${f(p[0]+h)} ${f(p[1]+M[i]*h)} ${f(q[0]-h)} ${f(q[1]-M[i+1]*h)} ${f(q[0])} ${f(q[1])}`}).join('');
  const parts=sport==='ncaaf'?['1st','2nd','3rd','4th']:['1st half','2nd half'],regular=sport==='ncaaf'?3600:2400;
  const half=(id,color,y,h,edge,soft,deep)=>`<clipPath id="${id}"><rect y="${f(y)}" width="${W}" height="${f(h)}"/></clipPath><linearGradient id="${id}Fill" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${zero}" y2="${f(edge)}"><stop style="stop-color:var(${color})" stop-opacity="${soft}"/><stop offset="1" style="stop-color:var(${color})" stop-opacity="${deep}"/></linearGradient>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${rsShortName(r.win)} went from ${r.down} down to a ${r.ws}–${r.ls} win`)}"><defs>${half('rsCbUp','--win',0,Y(0),Y(top),.08,.5)}${half('rsCbDown','--loss',Y(0),H-Y(0),Y(low),.04,.42)}</defs>`
    +parts.map((t,i)=>`<text x="${f(X(regular*(i+.5)/parts.length))}" y="${H-6}" text-anchor="middle">${t}</text>`).join('')
    +[['rsCbUp','--win'],['rsCbDown','--loss']].map(([id,color])=>`<g clip-path="url(#${id})"><path d="${curve}V${zero}H${f(X(0))}Z" fill="url(#${id}Fill)"/><path class="rsCbLine" d="${curve}" style="stroke:var(${color})"/></g>`).join('')
    +`<path class="rsCbTied" d="M${f(X(0))} ${zero}H${f(X(end))}"/><text x="16" y="${f(Y(0)-9)}">Tied</text>`
    +`<circle class="rsCbLow" cx="${f(X(r.sec))}" cy="${f(Y(low))}" r="8"/><circle class="rsCbEnd" cx="${f(X(end))}" cy="${f(P[P.length-1][1])}" r="8"/>`
    +`<text class="rsCbDown" x="${f(Math.min(W-60,Math.max(60,X(r.sec))))}" y="${f(Y(low)+(tall?36:30))}" text-anchor="middle">Down ${r.down}</text></svg>`;
}
function rsGfxComeback(){
  rsGfxComebackLoad();
  const sport=currentSportKey();
  if(RS_GFX_COMEBACKS===null)return rrBox('Comebacks','','<p class="rrNone">Loading the comebacks.</p>');
  const games=RS_GFX_COMEBACKS&&RS_GFX_COMEBACKS[sport];if(!Array.isArray(games)||!games.length)return '';
  const pick=Math.min(games.length-1,Number(RS_GFX_STATE[sport].comeback)||0),r=games[pick];
  const day=new Date(r.date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
  const clock=`${Math.floor(r.left/60)}:${String(r.left%60).padStart(2,'0')}`,part=['1st','2nd','3rd','4th'][r.period-1]+(sport==='ncaaf'?' quarter':' half');
  return `<section class="rrBox rrBig rsCb" data-gfx-block="comeback"><h3>${rrN(r.win)} trailed ${rrN(r.lose)} by ${r.down} and won</h3><div class="rsCbCols"><div><div class="rsCbTop">${rrMark(r.win,46)}<span>Down ${r.at[1]}–${r.at[0]} with ${clock} left in the ${part}</span><em>${r.ws}–${r.ls}</em></div><p>${day}${r.ot?', in overtime':''}</p>${rsGfxComebackLine(r,sport)}</div>`
    +`<ol>${games.map((g,i)=>`<li><button type="button" data-gfx="comeback" data-value="${i}" aria-pressed="${i===pick}" onclick="rsGfxSet(this)"><strong>${g.down}</strong>${rrMark(g.win)}<span><b>${rrN(g.win)}</b><small>beat ${rrN(g.lose)}</small></span><em>${g.ws}–${g.ls}</em></button></li>`).join('')}</ol></div></section>`;
}
function rsGfxWeatherLoad(){
  if(RS_GFX_WEATHER!==undefined)return;
  RS_GFX_WEATHER=null;
  fetch('research_weather_ncaaf.json',{cache:'no-cache'}).then(r=>r.ok?r.json():false).catch(()=>false).then(d=>{
    RS_GFX_WEATHER=d&&Array.isArray(d.coldest)&&Array.isArray(d.bands)?d:false;
    if(currentSportKey()==='ncaaf')rsGfxRedraw();
  });
}
// [the games, points by wind], each its own panel.
function rsGfxWeather(){
  rsGfxWeatherLoad();
  const d=RS_GFX_WEATHER;
  if(!d)return d===false?['','']:['',rrBox('Weather games','','<p class="rrNone">Loading the weather.</p>')];
  const tabs=[['coldest','Coldest',g=>`${Math.round(g.temp)}°`,g=>`The coldest game was ${Math.round(g.temp)}°F`],['windiest','Windiest',g=>`${Math.round(g.wind)} mph`,g=>`The windiest game was ${Math.round(g.wind)} mph`],
    ['wettest','Wettest',g=>`${g.wet.toFixed(2)} in${g.snow?' snow':''}`,g=>`The wettest game had ${g.wet.toFixed(2)} inches of ${g.snow?'rain and snow':'rain'}`]].filter(t=>d[t[0]]?.length);
  const tab=tabs.find(t=>t[0]===RS_GFX_STATE.ncaaf.weather)||tabs[0];
  const day=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
  const side=(g,home)=>{const won=home?g.hs>g.as:g.as>g.hs,t=`${esc(home?g.home:g.away)} ${home?g.hs:g.as}`;return won?`<b>${t}</b>`:t};
  const list=tab?`<section class="rrBox" data-gfx-block="weather"><h3>${tab[3](d[tab[0]][0])} at ${esc(d[tab[0]][0].home)}</h3>${rrChips('weather','Weather',tabs.map(t=>[t[0],t[1]]),tab[0])}`
    +`<ol class="rrL">${d[tab[0]].slice(0,6).map(g=>`<li class="rrWx"><em>${tab[2](g)}</em><span>${side(g,false)} at ${side(g,true)}</span><small>${day(g.date)}</small></li>`).join('')}</ol></section>`:'';
  const B=d.bands.filter(b=>b.points!=null);if(B.length<2)return [list,''];
  const max=Math.max(...B.map(b=>b.points)),less=Math.round(B[0].points-B[B.length-1].points);
  return [list,rrBox(less>=1?`Windy games have ${less} fewer point${less===1?'':'s'} than calm ones`:'Wind hardly changes how many points are scored',`Average points a game since ${d.since}`,
    `<ol class="rrL">${B.map(b=>`<li class="rrRc"><span><b>${esc(b.label)} mph</b><small>${b.games.toLocaleString('en-US')} games</small></span><em>${b.points.toFixed(1)}</em>${rrFill(100*b.points/max)}</li>`).join('')}</ol>`)];
}
function rsGfxStyleTeams(sport){
  const P=sport==='ncaam'?(typeof MATCHDAY_TRDLAB_NCAAM_PROFILES!=='undefined'?MATCHDAY_TRDLAB_NCAAM_PROFILES:null):(typeof MATCHDAY_TRDLAB_TEAM_PROFILES!=='undefined'?MATCHDAY_TRDLAB_TEAM_PROFILES:null);
  if(!P?.teams||(sport==='ncaam'&&P.season_role!=='current'))return [];
  const rated=new Map((collegeRankingTable()?.rankings||[]).map(r=>[r.name,r])),F=RS_GFX_STYLE[sport];
  const rows=Object.entries(P.teams).filter(([n,t])=>rated.has(n)&&Number(t.games)>=4).map(([name,t])=>({name,rank:rated.get(name).rank,v:F.map(f=>f[1](t))}))
    .filter(t=>t.v.every(x=>x!=null&&Number.isFinite(Number(x)))).map(t=>({...t,v:t.v.map(Number)}));
  if(rows.length<20)return [];
  const sorted=F.map((_,i)=>rows.map(t=>t.v[i]).sort((a,b)=>a-b));
  const mean=F.map((_,i)=>rows.reduce((s,t)=>s+t.v[i],0)/rows.length),sd=F.map((_,i)=>Math.sqrt(rows.reduce((s,t)=>s+(t.v[i]-mean[i])**2,0)/rows.length)||1);
  rows.forEach(t=>{t.z=t.v.map((x,i)=>(x-mean[i])/sd[i]);t.p=t.v.map((x,i)=>sorted[i].filter(y=>y<x).length/(rows.length-1))});
  return rows;
}
// A team and its two closest matches, each trait on its own line.
function rsGfxTwins(D){
  const rows=rsGfxStyleTeams(D.sport),F=RS_GFX_STYLE[D.sport];
  const options=rsGfxTeams(rows.map(t=>t.name));if(!options.length)return '';
  const name=rsGfxPicked('twins',options,D.top),me=rows.find(t=>t.name===name);
  const gap=t=>Math.hypot(...t.z.map((x,i)=>x-me.z[i]));
  const show=[me,...rows.filter(t=>t!==me).sort((a,b)=>gap(a)-gap(b)).slice(0,2)],ends={Pace:['Slower','Faster'],Shooting:['Worse','Better']};
  // Badges that would overlap are moved apart, never off the line.
  const track=i=>{
    const P=show.map(t=>({t,x:3+94*t.p[i]})),min=RR_PHONE.matches?14:RR_MID.matches?7:4.8;
    for(let n=0;n<60;n++)P.forEach((a,k)=>P.slice(k+1).forEach(b=>{const d=b.x-a.x,s=d<0?-1:1;if(Math.abs(d)<min){const m=(min-Math.abs(d))/2;a.x-=s*m;b.x+=s*m}}));
    const lo=Math.min(...P.map(a=>a.x)),hi=Math.max(...P.map(a=>a.x)),by=lo<3?3-lo:hi>97?97-hi:0;
    return P.map(a=>`<span style="left:${(a.x+by).toFixed(1)}%" data-gfx-tip="${esc(`${rsShortName(a.t.name)}: above ${Math.round(a.t.p[i]*100)}% of teams`)}">${rrMark(a.t.name)}</span>`).join('');
  };
  return `<section class="rrBox rrBig" data-gfx-block="twins"><div class="rrPick"><h3>${rrN(name)} plays most like ${rrAnd(show.slice(1).map(t=>rrN(t.name)))}</h3>${rsGfxSelect('twins','Team to find style twins for',options,name)}</div>`
    +`<ol class="rrTw">${F.map((f,i)=>{const [a,b]=ends[f[0]]||['Fewer','More'];return `<li><b>${f[0]}</b><small>${a}</small><div role="img" aria-label="${esc(show.map(t=>`${rsShortName(t.name)} above ${Math.round(t.p[i]*100)}%`).join(', '))} of teams">${track(i)}</div><small>${b}</small></li>`}).join('')}</ol></section>`;
}
/* Is this lead safe? How often a team ahead by 1 to 25 points went on to win,
   and how many teams that rests on. Our own counts from past finals, fixed
   until they are worked out again. Each lead includes the ones a point either side
   ("any" counts leads of that many or more), and a bigger lead is never shown
   as less safe. */
const RS_LEAD={
  ncaaf:{since:'since 2021',at:{q1:['After the 1st quarter','after one quarter',[61.2,61.2,63.5,63.5,67.3,72.8,73.1,73.6,80.5,83.1,83.5,87.7,87.7,87.7,88.2,96.2,96.3,96.3,96.3,96.3,96.3,96.3,96.3,99.9,99.9],[118,820,1226,1208,599,1588,1610,1544,442,581,565,231,707,721,688,133,134,125,39,170,176,168,23,20,17]],
    half:['At halftime','at halftime',[60.7,61.3,62.2,62.5,66.4,74.5,75.8,76.5,78.4,80.7,81.6,86.8,91.2,91.6,93.4,95.6,95.8,95.9,97.4,98.3,98.3,98.7,99.9,99.9,99.9],[244,777,1030,1012,657,873,943,826,564,695,674,423,617,645,564,360,452,439,269,354,357,312,203,239,220]],
    q3:['After the 3rd quarter','after three quarters',[55.1,60.5,63.7,65.5,68.6,78.1,79.9,81.7,88.5,88.5,89.2,89.2,92.6,93.9,95.2,96.3,96.4,96.5,98.6,99.0,99.0,99.4,99.8,99.8,99.8],[225,610,771,811,573,759,752,678,504,619,614,400,501,538,538,434,472,424,288,387,380,324,229,292,289]]}},
  ncaam:{since:'since 2022-23',at:{half:['At halftime','at halftime',[56.6,58.4,61.8,65.0,68.5,72.1,76.4,79.6,83.3,85.2,87.4,89.1,90.8,92.5,94.4,95.4,96.1,96.6,97.9,98.8,99.0,99.1,99.5,99.6,99.7],[3751,5600,5516,5284,4963,4714,4457,4218,3869,3529,3216,2901,2665,2341,2053,1756,1554,1370,1198,1022,838,700,595,493,384]],
    any:['Any point in the game','at any point',[55.5,57.4,61.4,65.2,68.9,72.6,76.1,79.5,82.5,85.2,87.9,90.2,92.1,93.7,95.1,96.1,97.0,97.8,98.3,98.8,99.3,99.5,99.6,99.8,99.9],[45168,43601,40506,37777,35226,32645,30146,27748,25574,23353,21262,19304,17540,15914,14421,13008,11748,10611,9549,8586,7675,6869,6179,5517,4919]]}}
};
function rsGfxLead(){
  const sport=currentSportKey(),L=RS_LEAD[sport],pick=RS_GFX_STATE[sport]?.lead||{};if(!L)return '';
  const at=L.at[pick.at]?pick.at:'half',n=pick.n||(sport==='ncaaf'?7:10),[,when,pct,teams]=L.at[at];
  const held=Math.min(99,Math.round(pct[n-1])),v=pct[n-1],W=620,H=RS_TALL.matches?300:270,B=RS_TALL.matches?44:34;
  const X=i=>(48+(i-1)/24*(W-64)).toFixed(1),Y=p=>(H-B-(p-50)/50*(H-B-26)).toFixed(1);
  const line=pct.map((p,i)=>`${i?'L':'M'}${X(i+1)} ${Y(p)}`).join('');
  const title=at==='any'?`Lead by ${n} at any point and you win ${held}% of the time`:`${[8,11,18].includes(n)?'An':'A'} ${n}-point lead ${when} holds up ${held}% of the time`;
  const who=at==='any'?`${n} or more`:n===1?'1 or 2':`${n-1} to ${n+1}`;
  return `<section class="rrBox rrBig rsLead" data-gfx-block="lead"><div class="rsLeadTop"><h3>${title}</h3><div class="rrChips" role="group" aria-label="When in the game">${Object.entries(L.at).map(([k,m])=>`<button type="button" data-lead-at="${k}" aria-pressed="${k===at}" onclick="rsGfxLeadSet({at:'${k}'})">${m[0]}</button>`).join('')}</div></div>`
    +`<div class="rsLeadPick"><button type="button" aria-label="One point less" onclick="rsGfxLeadSet({step:-1})">−</button><input type="range" min="1" max="25" value="${n}" style="--p:${(n-1)/24*100}%" aria-label="Points ahead" aria-valuetext="${n} point${n===1?'':'s'} ahead" oninput="rsGfxLeadSet({n:Number(this.value)})"><button type="button" aria-label="One point more" onclick="rsGfxLeadSet({step:1})">+</button></div>`
    +`<div class="rsLeadCols"><div class="rsLeadNum"><strong>${held}%</strong><b>${100-held} in 100 still lose</b><span>${teams[n-1].toLocaleString('en-US')} teams led by ${who}, ${L.since}</span></div>`
    +`<div class="rsLeadDots" role="img" aria-label="${held} of 100 leads held">${Array.from({length:100},(_,i)=>i<held?'<i></i>':'<i class="x"></i>').join('')}</div>`
    +`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="How often a lead held, from 1 point (${Math.round(pct[0])}%) to 25 points (${Math.min(99,Math.round(pct[24]))}%)">${[50,75,100].map(p=>`<path class="rsLeadGrid" d="M48 ${Y(p)}H${W-16}"/><text x="40" y="${+Y(p)+5}" text-anchor="end">${p}</text>`).join('')}${[1,5,10,15,20,25].map(i=>`<text x="${X(i)}" y="${H-6}" text-anchor="middle">${i}</text>`).join('')}`
    +`<path class="rsLeadArea" d="${line}L${X(25)} ${Y(50)}L${X(1)} ${Y(50)}Z"/><path class="rsLeadLine" d="${line}"/><path class="rsLeadDrop" d="M${X(n)} ${Y(v)}V${Y(50)}"/><circle cx="${X(n)}" cy="${Y(v)}" r="9"/></svg></div></section>`;
}
// Updates the box in place: replacing the slider would drop the fan's grip on it.
function rsGfxLeadSet({at,n,step}){
  const sport=currentSportKey(),box=document.querySelector('#view-news .rsLead');if(!box)return;
  const input=box.querySelector('input'),next=Math.max(1,Math.min(25,n||Number(input.value)+(step||0)));
  RS_GFX_STATE[sport].lead={at:at||RS_GFX_STATE[sport].lead?.at,n:next};
  const t=document.createElement('template');t.innerHTML=rsGfxLead();
  for(const q of ['h3','.rsLeadCols'])box.querySelector(q).replaceWith(t.content.querySelector(q));
  const fresh=t.content.querySelector('input');
  input.value=next;input.style.setProperty('--p',fresh.style.getPropertyValue('--p'));input.setAttribute('aria-valuetext',fresh.getAttribute('aria-valuetext'));
  box.querySelectorAll('[data-lead-at]').forEach(b=>b.setAttribute('aria-pressed',t.content.querySelector(`[data-lead-at="${b.dataset.leadAt}"]`).getAttribute('aria-pressed')));
}
// part: 'fun' (lead, comebacks, chain, loop, scores, weather) or 'twins'.
function rsGraphics(part){
  const D=rsGfxData(),lead=part==='fun'?rrRow([12,rsGfxLead()])+rrRow([12,rsGfxComeback()]):'';
  if(!D)return lead?`<div class="rsGfx" data-part="${part}">${lead}</div>`:'';
  // The score grid takes the whole row when no conference has a loop to sit beside it.
  const loop=part==='fun'?rsGfxCircle(D):'',[games,wind]=part==='fun'&&D.sport==='ncaaf'?rsGfxWeather():['',''];
  const body=part==='twins'?rrRow([12,rsGfxTwins(D)]):lead+rrRow([12,rsGfxChain(D)])+rrRow([6,loop],[6,rsGfxScores(D,!loop)])+rrRow([7,games],[5,wind]);
  return body?`<div class="rsGfx" data-part="${part}">${body}</div>`:'';
}
function rsGfxRedraw(){
  document.querySelectorAll('#view-news .rsGfx').forEach(el=>{el.outerHTML=rsGraphics(el.dataset.part)});
}
function rsGfxSet(el){
  const kind=el.dataset.gfx,sport=currentSportKey(),value=el.dataset.value??el.value;
  RS_GFX_STATE[sport][kind]=value;
  const y=scrollY;rsGfxRedraw();scrollTo(0,y);
  const same=[...document.querySelectorAll(`#view-news .rsGfx [data-gfx="${kind}"]`)].find(x=>x.tagName==='SELECT'||x.dataset.value===value);
  same?.focus({preventScroll:true});
}
/* One small label for any mark that carries data-gfx-tip, for mouse and tap.
   Runs after rsScatterPoint, which shares the tooltip element. */
function rsGfxTip(e){
  const mark=e.target.closest?.('[data-gfx-tip]'),tip=rsScatterTip();
  if(!mark){if(tip.dataset.gfx){tip.hidden=true;delete tip.dataset.gfx}return}
  tip.dataset.gfx='1';tip.innerHTML=`<b>${esc(mark.dataset.gfxTip)}</b>`;tip.hidden=false;
  const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.max(12,Math.min(innerWidth-w-12,e.clientX+14))+'px';
  tip.style.top=Math.max(12,e.clientY-h-12)+'px';
}
RS_TALL.addEventListener?.('change',rsGfxRedraw);
document.addEventListener('pointermove',rsGfxTip);
document.addEventListener('pointerdown',rsGfxTip);
