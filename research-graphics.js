/* Research: Just for fun, and Style twins under Playing style. Win chains, conference loops, every final score,
   weather games and style twins. Everything is read from finals already on the
   page (team-form-history.js), the team profiles in the snapshot, and
   research_weather_ncaaf.json (pipeline/weather_games.py). Nothing here is a
   forecast. Loaded straight after app-2-views.js, whose helpers it uses. */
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
  return `<select class="rsFilterConf rsGfxPick" data-gfx="${kind}" aria-label="${esc(label)}" onchange="rsGfxSet(this)">${options.map(n=>`<option value="${esc(n)}"${n===value?' selected':''}>${esc(rsShortName(n))}</option>`).join('')}</select>`;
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
  const cell=(name,extra='')=>`<span class="rsChainTeam${extra}">${teamMark(name)}<b>${esc(rsShortName(name))}</b></span>`;
  return `<section class="rsBlock rsSpan12" data-gfx-block="chain">${rsTop('We beat a team that beat a team','current',`${linked.length} of ${D.ranked.length-1} teams reach No. 1`)}`
    +`<div class="rsGfxBar">${rsGfxSelect('chain','Team to start the chain from',options,team)}</div>`
    +`<ol class="rsChain">${steps.map(([t,w,l])=>`<li>${cell(t)}<span class="rsChainBeat">beat <b>${w}–${l}</b> <i aria-hidden="true">→</i></span></li>`).join('')}<li>${cell(D.top,' rsChainTop')}</li></ol></section>`;
}
function rsGfxCircle(D,span){
  const v=rsTeamFilterValue(),only=v.startsWith('conf:')?v.slice(5):'';
  const loops=D.loops.filter(c=>!only||c.conf===only);
  if(!loops.length)return '';
  const names=loops.map(c=>c.conf),conf=names.includes(RS_GFX_STATE[D.sport].loop)?RS_GFX_STATE[D.sport].loop:names[0];
  // Phones get a smaller ring and two-line names, so the text stays readable.
  const tall=RS_TALL.matches,R=tall?116:182,cx=tall?200:300,cy=tall?170:246,dot=tall?12:13,off=tall?16:20;
  const loop=loops.find(c=>c.conf===conf).loop,n=loop.length;
  const at=i=>{const a=i/n*2*Math.PI-Math.PI/2;return [cx+R*Math.cos(a),cy+R*Math.sin(a),a]};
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
  return `<section class="rsBlock rsSpan${span}" data-gfx-block="loop">${rsTop('Circle of chaos','current','Each team beat the next')}`
    +`<div class="rsGfxBar" role="group" aria-label="Conference">${names.map(c=>`<button type="button" class="rsFilterChip" data-gfx="loop" data-value="${esc(c)}" aria-pressed="${c===conf}" onclick="rsGfxSet(this)">${esc(c.replace(/ Conference$/,''))}</button>`).join('')}</div>`
    +`<div class="rsGfxPlot"><svg viewBox="${tall?'-8 14 416 312':'-6 24 612 446'}" role="img" aria-label="${esc(conf)}: ${n} teams, each beat the next"><defs><marker id="rsLoopTip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path class="rsLoopTip" d="M0 0L8 4L0 8z"/></marker></defs>${lines}${teams}<text class="rsLoopMid" x="${cx}" y="${cy+2}" text-anchor="middle">${esc(conf.replace(/ Conference$/,''))}</text><text class="rsGfxAxis" x="${cx}" y="${cy+24}" text-anchor="middle">${n} teams, one loop</text></svg></div>`
    +`<ol class="srOnly">${list.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></section>`;
}
function rsGfxScores(D,span){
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
  const W=span===12&&!RS_TALL.matches?1140:560,H=446,L=40,B=40,T=22,sx=(W-L-4)/(x1-x0),sy=(H-B-T)/(y1-y0),X=v=>L+(v-x0)*sx,Y=v=>H-B-(v-y0+1)*sy;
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
  return `<section class="rsBlock rsSpan${span}" data-gfx-block="scores">${rsTop('Every final score','current',`${games.length.toLocaleString('en-US')} games`)}`
    +`<dl class="rsSummary"><div><dt>Different scores</dt><dd>${cells.length.toLocaleString('en-US')}</dd></div><div><dt>Happened once</dt><dd>${once.toLocaleString('en-US')}</dd></div><div><dt>Most common</dt><dd>${most.ws}–${most.ls}${most.n>1?` (${most.n})`:''}</dd></div></dl>`
    +`<div class="rsGfxPlot"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grid of ${cells.length} final scores. Most common: ${most.ws} to ${most.ls}, ${most.n} times.">${g}</svg></div></section>`;
}
function rsGfxWeatherLoad(){
  if(RS_GFX_WEATHER!==undefined)return;
  RS_GFX_WEATHER=null;
  fetch('research_weather_ncaaf.json',{cache:'no-cache'}).then(r=>r.ok?r.json():false).catch(()=>false).then(d=>{
    RS_GFX_WEATHER=d&&Array.isArray(d.coldest)&&Array.isArray(d.bands)?d:false;
    if(currentSportKey()==='ncaaf')rsGfxRedraw();
  });
}
function rsGfxWeather(span){
  rsGfxWeatherLoad();
  const d=RS_GFX_WEATHER;
  if(d===false)return '';
  if(!d)return rsWaiting('Weather games','current',span,'Loading the weather.');
  const tabs=[['coldest','Coldest',g=>`${Math.round(g.temp)}°F`],['windiest','Windiest',g=>`${Math.round(g.wind)} mph`],['wettest','Wettest',g=>`${g.wet.toFixed(2)} in${g.snow?' snow':''}`]].filter(t=>d[t[0]]?.length);
  const tab=tabs.find(t=>t[0]===RS_GFX_STATE.ncaaf.weather)||tabs[0];
  const day=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
  const bands=d.bands.filter(b=>b.points!=null),max=Math.max(...bands.map(b=>b.points));
  const side=(g,home)=>{const won=home?g.hs>g.as:g.as>g.hs;return `<span class="${won?'rsWxWon':''}">${esc(home?g.home:g.away)} ${home?g.hs:g.as}</span>`};
  return `<section class="rsBlock rsSpan${span}" data-gfx-block="weather">${rsTop('Weather games','current',`${d.season} season`)}`
    +`<div class="rsGfxBar" role="group" aria-label="Weather">${tabs.map(t=>`<button type="button" class="rsFilterChip" data-gfx="weather" data-value="${t[0]}" aria-pressed="${t===tab}" onclick="rsGfxSet(this)">${t[1]}</button>`).join('')}</div>`
    +`<div class="rsWxCols"><ol class="rsWx">${d[tab[0]].map(g=>`<li><b class="rsNum">${tab[2](g)}</b><span class="rsWxGame">${side(g,false)}<i>at</i>${side(g,true)}</span><span class="rsNum rsMuted">${day(g.date)}</span></li>`).join('')}</ol>`
    +`<div class="rsWxWind"><h4 class="rsWxHead">Points per game by wind, since ${d.since}</h4>`
    +`<ul class="rsWxBands">${bands.map(b=>`<li><span>${esc(b.label)} mph</span><i class="rsBar" aria-hidden="true"><b style="width:${(b.points/max*100).toFixed(1)}%"></b></i><b class="rsNum">${b.points.toFixed(1)}</b><span class="rsNum rsMuted">${b.games.toLocaleString('en-US')} games</span></li>`).join('')}</ul></div></div></section>`;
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
function rsGfxTwins(D,span){
  const rows=rsGfxStyleTeams(D.sport),F=RS_GFX_STYLE[D.sport];
  const options=rsGfxTeams(rows.map(t=>t.name));if(!options.length)return '';
  const name=rsGfxPicked('twins',options,D.top),me=rows.find(t=>t.name===name);
  const gap=t=>Math.hypot(...t.z.map((x,i)=>x-me.z[i]));
  const show=[me,...rows.filter(t=>t!==me).sort((a,b)=>gap(a)-gap(b)).slice(0,3)];
  const shape=t=>{
    const at=(r,i)=>{const a=i/F.length*2*Math.PI-Math.PI/2;return [100+r*Math.cos(a),100+r*Math.sin(a)]},pts=t.p.map((p,i)=>at(16+p*68,i));
    return `<svg viewBox="2 2 196 196" role="img" aria-label="${esc(rsShortName(t.name))}: ${F.map((f,i)=>`${f[0]} above ${Math.round(t.p[i]*100)}% of teams`).join(', ')}">${[16,50,84].map(r=>`<circle class="rsTwinRing" cx="100" cy="100" r="${r}"/>`).join('')}`
      +`<path class="rsTwinShape" d="M${pts.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')}Z"/>${pts.map((p,i)=>`<circle class="rsTwinDot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4"/><circle class="rsTwinHit" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="14" data-gfx-tip="${esc(`${F[i][0]}: above ${Math.round(t.p[i]*100)}% of teams`)}"/><text class="rsTwinNum" x="${at(92,i)[0].toFixed(1)}" y="${(at(92,i)[1]+3.5).toFixed(1)}" text-anchor="middle">${i+1}</text>`).join('')}</svg>`;
  };
  return `<section class="rsBlock rsSpan${span}" data-gfx-block="twins">${rsTop('Style twins','current','Teams that play most alike')}`
    +`<div class="rsGfxBar">${rsGfxSelect('twins','Team to find style twins for',options,name)}</div>`
    +`<ol class="rsTwinKey">${F.map((f,i)=>`<li><b>${i+1}</b>${f[0]}</li>`).join('')}</ol>`
    +`<div class="rsTwins">${show.map((t,i)=>`<figure${i?'':' class="rsTwinMe"'}>${shape(t)}<figcaption>${teamMark(t.name)}<span><b>${esc(rsShortName(t.name))}</b><small>${i?`Twin ${i} · `:''}PR #${t.rank}</small></span></figcaption></figure>`).join('')}</div></section>`;
}
// part: 'fun' (chain, loop, scores, weather) or 'twins'.
function rsGraphics(part){
  const D=rsGfxData();if(!D)return '';
  const row=(...c)=>{const x=c.filter(Boolean);return x.length?`<div class="rsRow">${x.join('')}</div>`:''};
  // The score grid takes the whole row when no conference has a loop to sit beside it.
  const loop=part==='fun'?rsGfxCircle(D,6):'';
  const body=part==='twins'?row(rsGfxTwins(D,12))
    :row(rsGfxChain(D))+row(loop,rsGfxScores(D,loop?6:12))+(D.sport==='ncaaf'?row(rsGfxWeather(12)):'');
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
