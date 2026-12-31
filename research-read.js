/* Research, read at a glance: each panel's heading is its finding, with one
   chart or short list under it. The data comes from the functions in
   app-2-views.js, so the team filter and the share images follow it. "rr" names
   everything here. Loaded after research-graphics.js. */
const RR_PHONE=matchMedia('(max-width:700px)'),RR_MID=matchMedia('(max-width:1280px)');
const rrN=n=>esc(rsShortName(n).replace(/ St$/,' State'));
const rrOrd=n=>{n=Number(n);const t=n%100;return n+(t>10&&t<14?'th':['th','st','nd','rd'][n%10]||'th')};
const rrPct=(v,d=0)=>(100*Number(v)).toFixed(d)+'%';
const rrAnd=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
// A name with one very long word is set a little smaller, never broken.
const rrName=n=>{const t=rrN(n);return `<b${t.split(/[ -]/).some(w=>w.length>11)?' class="rrLong"':''}>${t}</b>`};
const rrNw=t=>`<span class="rrNw">${t}</span>`;
const rrCount=n=>['No','One','Two','Three','Four','Five'][n]||String(n);
const rrColor=n=>teamColors(n)||{bg:'#33445a',fg:'#fff',ring:'rgba(255,255,255,.22)'};
const rrConfName=n=>({'Southeastern Conference':'SEC','Atlantic Coast Conference':'ACC'}[n]||String(n).replace(/ Conference$/,''));
const rrTheConf=n=>/^(conference usa|.*independents)$/i.test(n)?rrConfName(n):'The '+rrConfName(n);
// The filtered teams in words: "the SEC", "the top 25", or nothing.
function rrGroup(){
  const v=rsTeamFilterValue();
  if(v.startsWith('top:'))return 'the top '+v.slice(4);
  if(v==='tier:power')return 'the Power Four';
  if(v==='tier:g5')return 'the Group of Five';
  if(v.startsWith('conf:'))return rrTheConf(v.slice(5)).replace(/^The /,'the ');
  return '';
}
function rrMark(name,size=38){
  const c=rrColor(name),t=teamLetters(name);
  return `<i class="rrMk" aria-hidden="true" style="width:${size}px;height:${size}px;font-size:${(size*(t.length>3?.27:.34)).toFixed(1)}px;background:${c.bg};color:${c.fg};border-color:${c.ring}">${esc(t)}</i>`;
}
// Panels in one row, by share of the width; a missing one leaves no hole.
function rrRow(...cells){
  const c=cells.filter(x=>x[1]);
  return c.length?`<div class="rrRow" data-n="${c.length}" style="--c:${c.map(x=>`minmax(0,${x[0]}fr)`).join(' ')}">${c.map(x=>x[1]).join('')}</div>`:'';
}
// Two boxes on top of each other, as tall together as the chart beside them.
const rrStack=(a,b)=>a&&b?`<div class="rrStack">${a}${b}</div>`:a||b;
/* "See all": the rows are only built when the window opens. */
const RR_ALL=new Map();let RR_SEQ=0;
function rrAll(label,title,cols,rows){
  const key='rr'+(++RR_SEQ);RR_ALL.set(key,{title,cols,rows});
  return `<button type="button" class="rrAll" aria-haspopup="dialog" onclick="rrOpen(this,'${key}')">${label} <span aria-hidden="true">→</span></button>`;
}
function rrOpen(btn,key){
  const a=RR_ALL.get(key);if(!a)return;
  const el=document.createElement('div');el.className='rrTable';
  el.innerHTML=`<table><thead><tr>${a.cols.map(c=>`<th scope="col"${c[2]?' class="rrLeft"':''}>${c[0]}</th>`).join('')}</tr></thead><tbody>${a.rows.map((r,i)=>`<tr>${a.cols.map(c=>`<td${c[2]?' class="rrLeft"':''}>${c[1](r,i)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  rsShowDialog(a.title,[el],btn);
}
const rrNo=['#',(r,i)=>i+1,1],rrRank=['Rank',r=>r.rank??r.row?.rank??'–'],rrTeam=['Team',r=>`<span class="rrTm">${rrMark(r.name,30)}${rrName(r.name)}</span>`,1];
const rrMore=(rows,shown,title,cols)=>rows.length>shown?rrAll('See all '+rows.length,title,cols,rows):'';
const rrFoot=(more,share)=>more||share?`<div class="rrFoot">${more||'<span></span>'}${share&&typeof rsShareBtn==='function'?rsShareBtn(share):''}</div>`:'';
/* What a box's Share image draws: the box's own title, caption and rows, kept
   as the box is built, so the image and the page cannot disagree. */
const RR_CARD=new Map();
const rrText=html=>{const d=document.createElement('div');d.innerHTML=html;return d.textContent};
function rrShare(kind,spec){RR_CARD.set(kind,{...spec,title:rrText(spec.title),cap:rrText(spec.cap||'')});return kind}
const rrBox=(title,cap,body,foot='',cls='',attr='')=>`<section class="rrBox${cls}"${attr}><h3>${title}</h3>${foot?`<div class="rrBar"><p class="rrCap">${cap}</p>${foot}</div>`:cap?`<p class="rrCap">${cap}</p>`:''}${body}</section>`;
const rrWait=title=>rsTeamFilterOn()?rrBox(title,'','<p class="rrNone">None of these teams has anything here yet.</p>'):'';
const rrFill=(w,tone='')=>`<span class="rrBr${tone?' '+tone:''}" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,w)).toFixed(1)}%"></i></span>`;
const rrLine=(name,num,w,tone)=>`<li class="rrRw">${rrMark(name)}${rrName(name)}${rrFill(Math.max(2,w),tone)}<em>${num}</em></li>`;
// One block per game, on the same track as the bars: wins filled, losses hollow.
const rrDots=(name,w,l,most)=>`<li class="rrRw rrWl">${rrMark(name)}${rrName(name)}<span class="rrDt" style="--n:${Math.max(most,3)}" aria-hidden="true">${'<i class="w"></i>'.repeat(w)}${'<i></i>'.repeat(l)}</span><em>${w}-${l}</em></li>`;
const rrList=rows=>`<ol class="rrL">${rows.join('')}</ol>`;
const rrVs=(label,v,mkt)=>`<div class="rrM"><span>${label}</span>${rrFill(v,mkt?'grey':'')}<em>${Math.min(99.9,v).toFixed(1)}%</em></div>`;
const rrHd=(label,name,val,foot='')=>`<div class="rrHd" style="--c:${rrColor(name).bg}"><div class="rrHt"><h3>${label}</h3>${foot}</div><div>${rrMark(name,50)}<strong>${rrN(name)}</strong><em>${val}</em></div></div>`;
// A leader in its team's colour, then the next four.
function rrLead(label,rows,val,share,cols,size,show=5){
  // size: the number behind each row, for a card wide enough to carry a bar.
  const most=size&&rows.length?Math.max(...rows.slice(0,5).map(size)):0;
  if(!rows.length)return rrWait(label);
  return `<section class="rrCard">${rrHd(label,rows[0].name,val(rows[0]),rrFoot(rrMore(rows,show,label,cols||[rrNo,rrTeam,['',val]]),share))}<div class="rrRest"><ol class="rrL">${rows.slice(1,show).map((r,i)=>`<li class="rrLn${most?' rrLb2':''}"><s>${i+2}</s>${rrMark(r.name,34)}${rrName(r.name)}${most?rrFill(100*size(r)/most):''}<em>${val(r)}</em></li>`).join('')}</ol></div></section>`;
}
/* Named teams are badges, nudged apart; everyone else is a dot. Each mark
   carries the values rsScatterPoint shows on hover or tap. */
function rrChart(pts,o){
  const ph=RR_PHONE.matches,mid=!ph&&RR_MID.matches,W=ph?340:mid?590:760,H=ph?318:(mid?390:430)+(o.more||0),r=ph?14:mid?16:18,L=ph?32:50,R=ph?10:16,T=28,B=ph?46:52;
  const span=k=>{const v=pts.map(p=>p[k]).concat(k==='y'&&o.zero?[0]:[],o.zone?[o.zone[k]]:[]),a=Math.min(...v),b=Math.max(...v),m=(b-a)*.06||1;return [a-m,b+m]};
  const [x0,x1]=span('x'),[y0,y1]=span('y'),X=v=>L+(W-L-R)*(v-x0)/(x1-x0),Y=v=>H-B-(H-B-T)*(v-y0)/(y1-y0);
  const at=pts.map(p=>({p,x:X(p.x),y:Y(p.y),on:o.named.has(p.name)})),B2=at.filter(q=>q.on),gap=r*2+2;
  for(let n=0;n<90;n++){
    B2.forEach((a,i)=>B2.slice(i+1).forEach(b=>{const dx=b.x-a.x||.1,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<gap){const m=(gap-d)/2/d;a.x-=dx*m;a.y-=dy*m;b.x+=dx*m;b.y+=dy*m}}));
    B2.forEach(q=>{q.x=Math.max(L+r+2,Math.min(W-R-r,q.x));q.y=Math.max(T+r,Math.min(H-B-r-2,q.y))});
  }
  const f=v=>v.toFixed(1),info=p=>`data-team="${esc(p.name)}" data-rank="${esc(p.row?.rank??'')}" data-conf="${esc(p.row?.conference||'')}" ${p.data}`;
  // Round numbers along both axes, about five to a side.
  const ticks=(a,b,n)=>{const w=b-a,p=10**Math.floor(Math.log10(w/n)),off=k=>Math.abs(w/k-n),s=[1,2,5,10].map(k=>k*p).sort((c,d)=>off(c)-off(d))[0],out=[];for(let i=Math.ceil(a/s);i*s<=b;i++)out.push(+(i*s).toFixed(6));return out};
  const say=(v,fmt)=>fmt?fmt(v):String(v).replace('-','−');
  const nums=ticks(y0,y1,ph?4:5).filter(v=>Y(v)>T+4).map(v=>`<path class="rrGrid" d="M${L} ${f(Y(v))}H${W-R}"/><text class="rrNum" x="${L-7}" y="${f(Y(v)+(ph?4:5))}" text-anchor="end">${say(v,o.fy)}</text>`).join('')
    +ticks(x0,x1,ph?5:mid?5:7).filter(v=>X(v)>L+8&&X(v)<W-R-8).map(v=>`<path class="rrGrid" d="M${f(X(v))} ${T}V${H-B}"/><text class="rrNum" x="${f(X(v))}" y="${H-B+(ph?15:19)}" text-anchor="middle">${say(v,o.fx)}</text>`).join('');
  const zone=o.zone?`<rect class="rrZone" x="${f(X(o.zone.x))}" y="${T}" width="${f(W-R-X(o.zone.x))}" height="${f(Math.max(0,Y(o.zone.y)-T))}" rx="8"/>`:'';
  const zero=o.zero?`<path class="rrZero" d="M${L} ${f(Y(0))}H${W-R}"/>`:'';
  return `<svg class="rsScatter rrCh" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label)}">${nums}${zone}<path class="rrAx" d="M${L} ${T}V${H-B}H${W-R}"/>${zero}`
    +at.filter(q=>!q.on).map(q=>`<circle class="rrPt" cx="${f(q.x)}" cy="${f(q.y)}" r="${ph?3:4}" ${info(q.p)}/>`).join('')
    +B2.sort((a,b)=>(b.p.row?.rank||999)-(a.p.row?.rank||999)).map(q=>{const c=rrColor(q.p.name),t=teamLetters(q.p.name),s=r*(t.length>3?.54:.64);
      return `<g><circle class="rrDisc" cx="${f(q.x)}" cy="${f(q.y)}" r="${r}" fill="${c.bg}" stroke="${c.ring}"/><text class="rrTx" x="${f(q.x)}" y="${f(q.y+s*.36)}" font-size="${f(s)}" fill="${c.fg}">${esc(t)}</text><circle class="rrHit" style="r:${r}px" cx="${f(q.x)}" cy="${f(q.y)}" r="${r}" ${info(q.p)}/></g>`}).join('')
    +`<text class="rrLb" x="${ph?2:L}" y="18">${o.top}</text>${o.bot?`<text class="rrLb" x="${L+10}" y="${H-B-9}">${o.bot}</text>`:''}${o.left&&!ph?`<text class="rrLb" x="${L}" y="${H-6}">${o.left}</text>`:''}<text class="rrLb" x="${W-R}" y="${H-6}" text-anchor="end">${o.right}</text></svg>`;
}
// A share image shows the best 25 of the chart's teams, all with badges.
const rrTop25=(pts,...keep)=>{const a=pts.slice().sort((p,q)=>(p.row?.rank||999)-(q.row?.rank||999));return {pts:a.filter((p,i)=>i<25||keep.includes(p.name)),note:a.length>25&&!rsTeamFilterOn()?'Our top 25':''}};
const rrSplit=(left,chart,kind)=>`<section class="rrBox rrBig rrSplit"${kind?` data-chart="${kind}" data-zoom="all"`:''}><div class="rrSay">${left}</div><div class="rrPlot">${chart}<div class="rsReadout" aria-live="polite"></div></div></section>`;
const rrWho=(name,big,small)=>`<div>${rrMark(name,44)}<span><b>${big}</b><small>${small}</small></span></div>`;
// The best-rated teams on a chart get badges.
const rrTopNames=(pts,n=10)=>new Set(pts.slice().sort((a,b)=>(a.row?.rank||999)-(b.row?.rank||999)).slice(0,n).map(p=>p.name));
// Four groups around the middle team on both measures; each opens its list.
function rrGroups(rows,x,y,mx,my,labels,cols){
  return `<div class="rrQs">${[[1,1],[0,1],[1,0],[0,0]].map(([a,b],i)=>{
    const g=rows.filter(r=>(x(r)>=mx)===!!a&&(y(r)>=my)===!!b).sort((p,q)=>(p.rank??p.row?.rank??999)-(q.rank??q.row?.rank??999)),inner=`<b>${g.length}</b>${labels[i]}`;
    if(!g.length)return `<div class="rrQ">${inner}</div>`;
    const key='rr'+(++RR_SEQ);RR_ALL.set(key,{title:labels[i],cols,rows:g});
    return `<button type="button" class="rrQ" aria-haspopup="dialog" onclick="rrOpen(this,'${key}')">${inner}</button>`}).join('')}</div>`;
}

/* This week */
function rrFeatured(){
  const fp=rsFeaturedPair();if(!fp)return '';
  const {m,p}=fp,us=Math.min(99.4,Number(p.model_pct)),mk=Number(p.market_pct),priced=p.market_pct!=null&&mk>0&&mk<100,gap=us-mk;
  const home=m.home?.name||p.home||'',away=m.away?.name||p.away||'',pick=rrN(p.pick_name),kick=kickIn(p.kickoff||m.kickoff);
  const head=!priced?`We give ${pick} ${/^8|^11\b|^18\b/.test(us.toFixed(0))?'an':'a'} ${us.toFixed(0)}% chance`:Math.abs(gap)<2?`We agree with the market on ${pick}`:`We give ${pick} a ${gap>0?'better':'smaller'} chance than the market does`;
  // Our pick's colour down the edge, fading out, with its letters behind the
  // numbers (owner's pick, 2026-12-28). A black school takes its second colour.
  const picked=p.pick==='h'?home:away,other=p.pick==='h'?away:home,c=rrColor(picked),dark=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c.bg)?.slice(1).every(v=>parseInt(v,16)<72);
  const when=!kick||/result/.test(kick)?'':kick[0].toUpperCase()+kick.slice(1),box=(l,v,cls)=>`<div${cls?` class="${cls}"`:''}><small>${l}</small><em>${Math.min(99.9,v).toFixed(1)}%</em></div>`;
  return `<section class="rrBox rrGame" style="--c:${dark?c.fg:c.bg}"><i class="rrGhost" aria-hidden="true">${esc(teamLetters(picked))}</i><div class="rrSays"><h3>${rrN(picked)} over ${rrN(other)}</h3><p>${head}</p>${when?`<p>${when}</p>`:''}`
    +(currentSportKey()==='ncaaf'&&m.id?`<button type="button" class="rrAll" onclick="openMatchModal('${esc(String(m.id))}')">Open matchup <span aria-hidden="true">→</span></button>`:'')+`</div><div class="rrNums">${box('Matchday',us,'us')}${priced?box('Market',mk):''}</div></section>`;
}
function rrDogs(){
  const calls=rsWatchCalls().map(c=>{
    const sel=String(c.selection||'').toLowerCase(),same=n=>sel===String(n||'').toLowerCase(),away=same(c.away)||(!same(c.home)&&bbNameMatches(c.selection,c.away));
    return {name:c.selection,opp:away?c.home:c.away,at:away?'at':'vs',us:Number(c.model_pct),mk:c.market_pct==null?NaN:Number(c.market_pct),when:c.market_pct==null?kickIn(c.kickoff):upsetStatusText(c,away)}});
  if(!calls.length)return rrWait('Underdogs we like');
  const up=calls.every(c=>c.us>c.mk),n=rrCount(calls.length),s=calls.length===1?'':'s';
  const title=up?`${n} ${calls.every(c=>c.mk<50)?'underdog':'team'}${s} we rate higher than the market`:`${n} game${s} to watch`;
  return rrBox(title,'Chance to win',`<ol class="rrL">${calls.map(c=>`<li class="rrDg">${rrMark(c.name,44)}<div>${rrName(c.name)}<small>${c.at} ${rrN(c.opp)}${c.when?' · '+esc(c.when):''}</small></div><div>${rrVs('Matchday',c.us)}${Number.isFinite(c.mk)?rrVs('Market',c.mk,1):''}</div></li>`).join('')}</ol>`);
}
function rrRecord(){
  const rows=rsWatchRecord();if(!rows.length)return rrWait('Us against the market');
  const get=l=>rows.find(r=>r[0]===l)?.[1],dis=get('Disagreed with market'),all=get('All picks'),pct=b=>Math.round(Number(b.hit_rate_pct));
  const title=dis&&dis.picks>=20?`When we disagree with the market, we're right ${pct(dis)}% of the time`:dis?`We're ${rrNw(`${dis.wins}-${dis.losses}`)} when we disagree with the market`:`We're right ${pct(all||rows[0][1])}% of the time`;
  const tone={'Agreed with market':'win','Disagreed with market':'loss'};
  return rrBox(title,rsTeamFilterOn()?'Graded picks with these teams':'Every graded pick',`<ol class="rrL">${rows.map(([l,b])=>`<li class="rrRc"><span><b>${l}</b><small>${esc(b.wins)}–${esc(b.losses)}</small></span><em>${pct(b)}%</em>${rrFill(Number(b.hit_rate_pct),tone[l]||'grey')}</li>`).join('')}</ol>`);
}
function rrMovers(){
  const M=rsMoversData();if(!M)return rrWait('Biggest climb since the preseason');
  const f=M.field,R=M.riser,when=M.period==='This week'?'this week':'since the preseason',up=M.up(3),down=M.down(3);
  const col=(label,rows,cls,sign)=>`<div><h4>${label} ${when}</h4>${rows.length?rrList(rows.map(r=>`<li class="rrRw rrMv">${rrMark(r.name)}${rrName(r.name)}<em class="${cls}">${sign}${Math.abs(Number(r[f]))}</em></li>`)):'<p class="rrNone">Nobody yet</p>'}</div>`;
  const line=(r,sign,tone)=>({name:r.name,value:sign+Math.abs(Number(r[f])),size:Math.abs(Number(r[f])),tone});
  const n=Number(R.movement_since_preseason);
  rrShare('movers',{title:`${rrN(R.name)} is up ${n} place${n===1?'':'s'}`,cap:'Our ranking, since the preseason',lead:R.name,
    lists:[{label:'Up '+when,rows:M.up(5).map(r=>line(r,'+','win')).sort((a,b)=>b.size-a.size)},{label:'Down '+when,rows:M.down(5).map(r=>line(r,'−','loss')).sort((a,b)=>b.size-a.size)}]});
  const note=!M.played?'Weekly moves appear after games are played.':'No moves this week.';
  return `<section class="rrCard">${rrHd('Biggest climb since the preseason',R.name,'↑'+Number(R.movement_since_preseason),up.length||down.length?rrFoot('','movers'):'')}<div class="rrRest">${up.length||down.length?`<div class="rrUd">${col('Up',up,'up','↑')}${col('Down',down,'dn','↓')}</div>`:`<p class="rrNone">${note}</p>`}</div></section>`;
}
function rrUpsets(){
  const U=rsUpsetsData();if(!U.length)return rrWait('The biggest upsets');
  const chance=u=>Math.max(1,Math.round(Number(u.winner_pregame_pct)))+'%',score=u=>`${Number(u.winner_score)}–${Number(u.loser_score)}`,n=U.length>=6?6:U.length===5?4:U.length;
  const day=u=>{const d=new Date(String(u.played_on||'').slice(0,10)+'T12:00:00Z');return isNaN(d)?'':d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})};
  const c=chance(U[0]),cols=[rrNo,['Winner',u=>`<span class="rrTm">${rrMark(u.winner,30)}${rrName(u.winner)}</span>`,1],['Beat',u=>`${rrN(u.loser)} ${score(u)}`,1],['Chance',chance],['Date',day]];
  return rrBox(`${rrN(U[0].winner)} won with ${/^(8|11%|18%)/.test(c)?'an':'a'} ${c} chance`,"The season's biggest upsets, by the market's chance",
    `<ol class="rrTiles" data-n="${n}">${U.slice(0,n).map(u=>`<li class="rrTile" style="--c:${rrColor(u.winner).bg}"><em>${chance(u)}</em><div>${rrMark(u.winner,34)}${rrName(u.winner)}</div><span>beat ${rrN(u.loser)} <span class="rrNw">${score(u)}</span></span></li>`).join('')}</ol>`,rrFoot(rrMore(U,n,'The biggest upsets',cols)));
}
function rrHeat(){
  const D=rsHeatData();if(!D)return '';
  const T=D.teams.filter(t=>rsTeamOK(t.name)),val=t=>rsSigned(t.heat,1),cols=[rrNo,rrTeam,['Last 5',t=>t.form],['Heat',val]],R=RS_HEAT.record;
  const st=(v,l)=>`<div class="rrQ"><b>${v}</b>${l}</div>`;
  const hot=T.filter(t=>t.heat>0),cold=T.filter(t=>t.heat<0).reverse(),line=t=>({name:t.name,value:val(t),size:Math.abs(t.heat),tone:t.heat>0?'win':'loss'});
  if(hot.length)rrShare('heat',{title:`${rrN(hot[0].name)} is the hottest team`,cap:`Points against their usual, last ${RS_HEAT.games} games`,lead:hot[0].name,
    lists:[{label:'Hottest',rows:hot.slice(0,5).map(line)},{label:'Coldest',rows:cold.slice(0,5).map(line)}]});
  return rrRow([4,rrLead('Hottest: points above their usual',T.filter(t=>t.heat>0),val,'heat',cols)],[4,rrLead('Coldest: points below their usual',T.filter(t=>t.heat<0).reverse(),val,'',cols)],
    [4,rrBox(`About ${R.carry} of a hot streak lasts`,`Tested on ${R.years}`,`<div class="rrQs rrTall">${st(R.seasons.replace('/',' of '),'seasons it carried into the next two weeks')}${st('5 games','make up a streak')}${st(R.error,'smaller miss when we count it')}</div>`)]);
}
const rrWeek=football=>rrRow([12,rrFeatured()||(rsTeamFilterOn()?rrWait('The next game'):'')])+rrRow([7,rrDogs()],[5,rrRecord()])+rrRow([5,rrMovers()],[7,rrUpsets()])+(football?'':rrHeat());

/* Strength */
function rrStrengthChart(){
  const T=(collegeRankingTable()?.rankings||[]).filter(r=>Number.isFinite(Number(r.rating))&&Number.isFinite(Number(r.sos))&&rsTeamOK(r.name)).sort((a,b)=>a.rank-b.rank);
  if(!T.length)return rrWait('Rating and schedule');
  const v=rsTeamFilterValue(),conf=v.startsWith('conf:'),pool=conf?T:T.slice(0,25),byS=pool.slice().sort((a,b)=>a.sos-b.sos),easy=byS[0],hard=byS[byS.length-1];
  const where=conf?'in '+rrGroup():v.startsWith('tier:')?`of ${rrGroup()}'s best ${Math.min(25,T.length)}`:`in the top ${Math.min(25,T.length)}`;
  const title=T.length<2?`${rrN(easy.name)} is ${rrOrd(easy.rank)}`:easy.rank<=10?`${rrN(easy.name)} is ${rrOrd(easy.rank)}, but on the easiest schedule ${where}`:`${rrN(easy.name)} has the easiest schedule ${where}`;
  const pts=T.slice(0,25).map(r=>({name:r.name,row:r,x:Number(r.sos),y:Number(r.rating),data:`data-rating="${Number(r.rating).toFixed(1)}" data-sos="${Number(r.sos).toFixed(1)}"`}));
  const chart={named:rrTopNames(pts,25),top:'↑ Better team',left:'← Easier',right:'Harder schedule →',label:'Team rating against schedule strength',more:currentSportKey()==='ncaam'?44:0};
  rrShare('rating',{title:T.length<2?title:`${rrN(easy.name)} has the easiest schedule`,cap:T.length>1&&!rsTeamFilterOn()?'Our top 25':'',lead:easy.name,chart:[pts,chart],stars:[easy.name,hard.name]});
  return rrSplit(`<h3>${title}</h3><div class="rrTwo">${T.length>1?rrWho(hard.name,rrN(hard.name),'Hardest schedule '+where):''}${rrWho(easy.name,rrN(easy.name),T.length>1?'Easiest schedule '+where:'Rating '+Number(easy.rating).toFixed(1))}</div>`
    +rrFoot(rrMore(T,1,'Rating and schedule',[rrRank,rrTeam,['Rating',r=>Number(r.rating).toFixed(1)],['Schedule',r=>Number(r.sos).toFixed(1)]]).replace(/See all (\d+)/,'See all $1 teams'),'rating'),
    rrChart(pts,chart),'rating');
}
function rrZone(){
  const D=rsContenderData();if(!D)return '';
  const T=D.teams.filter(t=>rsTeamOK(t.name)).sort((a,b)=>b.rating-a.rating);if(!T.length)return rrWait('The contender zone');
  const Z=T.filter(t=>t.zone),R=RS_CONTENDER.record,named=new Set(Z.map(t=>t.name));if(!Z.length)T.slice(0,8).forEach(t=>named.add(t.name));
  const near=T.filter(t=>t.rating>=D.wideRating&&t.road>=D.wideRoad),pts=(near.length>1?near:T).map(t=>({name:t.name,row:t.row,x:t.road,y:t.rating,data:`data-m1l="Rating" data-m1="${t.rating.toFixed(1)}" data-m2l="On the road" data-m2="${rsSigned(t.road,1)}" data-m3l="Road games" data-m3="${t.n}" data-games="${esc(t.row.season_games??'')}"`}));
  const st=(v,l)=>`<div class="rrQ"><b>${v[0]} of ${v[1]}</b>${l}</div>`;
  const title=Z.length===1?`${rrN(Z[0].name)} plays like a title contender`:Z.length?`${Z.length} teams${rrGroup()?' in '+rrGroup():''} play like title contenders`:'None of these teams plays like a title contender yet';
  const cap=`Top 5% in rating and on the road. Who was in the zone before the ${R.seasons} tournaments:`,of=v=>`${v[0]} of ${v[1]}`;
  const chart={named,zone:{x:D.cutRoad,y:D.cutRating},top:'↑ Better team',left:'← Worse',right:'Better on the road →',label:'Team rating against road results'};
  rrShare('contender',{title,cap:'Top 5% in rating and on the road',lead:(Z[0]||T[0]).name,chart:[rrTop25(pts,...named).pts,chart]});
  return rrSplit(`<h3>${title}</h3><p class="rrCap">${cap}</p>`
    +`<div class="rrQs">${st(R.champ,'champions')}${st(R.f4,'Final Four teams')}${st(R.e8,'Elite Eight teams')}${st([R.ratingOnly[0],R.champ[1]],'champions by rating alone')}</div>`
    +rrFoot(rrMore(T,1,'The contender zone',[rrNo,rrTeam,['Rating',t=>t.rating.toFixed(1)],['Road',t=>rsSigned(t.road,1)],['In the zone',t=>t.zone?'Yes':t.near?'Close':'–']]).replace(/See all (\d+)/,'See all $1 teams'),'contender'),
    rrChart(pts,chart),'contender');
}
function rrSchedules(){
  const D=rsSchedulesData();if(!D)return rrWait('Hardest schedules');
  const T=D.top,hi=Number(T[0].sos),val=r=>Number(r.sos).toFixed(1),g=rrGroup();
  const title=`${rrN(T[0].name)} has played the hardest schedule${g?' in '+g:''}`,cap='Average opponent rating';
  rrShare('schedules',{title:`${rrN(T[0].name)} has the hardest schedule`,cap,lead:T[0].name,lists:[{rows:T.slice(0,10).map(r=>({name:r.name,value:val(r),size:Math.max(0,r.sos)}))}]});
  return rrBox(title,cap,rrList(T.slice(0,5).map(r=>rrLine(r.name,val(r),hi>0?100*r.sos/hi:0))),rrFoot(rrMore(T,5,'Hardest schedules',[rrNo,rrTeam,rrRank,['Schedule',val]]),'schedules'));
}
function rrConferences(){
  const D=rsConferencesData();if(!D)return rrWait('Strongest conferences');
  const f=v=>rsSigned(v,1);
  if(D.single){
    const T=D.teams,hi=Number(T[0].rating),c=rrTheConf(D.single).replace(/^The /,'the ');
    return rrBox(`${rrN(T[0].name)} is the best team in ${esc(c)}`,'Team rating',rrList(T.slice(0,5).map(t=>rrLine(t.name,f(Number(t.rating)),hi>0?100*t.rating/hi:0))),rrFoot(rrMore(T,5,esc(rrConfName(D.single))+' teams',[rrNo,rrTeam,rrRank,['Rating',t=>f(Number(t.rating))]])));
  }
  const C=D.confs,hi=C[0].mean,g=rrGroup();
  const title=`${esc(rrTheConf(C[0].name))} is the strongest conference${g?' in '+g:''}`,cap=rsTeamFilterOn()?'Average rating of these teams':'Average team rating';
  rrShare('conferences',{title,cap,lists:[{rows:C.slice(0,10).map(c=>({label:rrConfName(c.name),value:f(c.mean),size:Math.max(0,c.mean)}))}]});
  return rrBox(title,cap,
    rrList(C.slice(0,5).map(c=>`<li class="rrRw rrNc"><b>${esc(rrConfName(c.name))}</b>${rrFill(Math.max(2,hi>0?100*c.mean/hi:0))}<em>${f(c.mean)}</em></li>`)),
    rrFoot(rrMore(C,5,'Strongest conferences',[rrNo,['Conference',c=>`<b>${esc(rrConfName(c.name))}</b>`,1],['Teams',c=>c.n],['Rating',c=>f(c.mean)]]),'conferences'));
}
function rrBigWins(){
  const D=rsResumeData(),L=['the top '+(D?.hoops?25:10),'teams ranked '+(D?.hoops?'26–50':'11–25'),'teams ranked '+(D?.hoops?'51–100':'26–50')];
  const i=D?[0,1,2].find(k=>D.teams.some(t=>t.tiers[k][0]>0)):undefined;if(i===undefined)return rrWait('Best wins');
  const w=t=>t.tiers[i][0],l=t=>t.tiers[i][1],T=D.teams.filter(t=>w(t)+l(t)>0).sort((a,b)=>w(b)-w(a)||l(a)-l(b)||a.rank-b.rank);
  const best=T.filter(t=>w(t)===w(T[0])&&l(t)===l(T[0])),rec=rrNw(`${w(T[0])}-${l(T[0])}`),H=D.hoops?['Top 25','26–50','51–100']:['Top 10','11–25','26–50'];
  const all=D.teams.filter(t=>t.tiers.some(x=>x[0]+x[1])).sort((a,b)=>w(b)-w(a)||l(a)-l(b)||a.rank-b.rank);
  const title=best.length>3?`${best.length} teams are ${rec} against ${L[i]}`:`${rrAnd(best.map(t=>rrN(t.name)))} ${best.length>1?'are':'is'} ${rec} against ${L[i]}`,cap='Wins and losses';
  rrShare('qualityWins',{title:best.length>2?`${best.length} teams are ${w(T[0])}-${l(T[0])} against ${L[i]}`:title,lead:T[0].name,lists:[{rows:T.slice(0,10).map(t=>({name:t.name,value:`${w(t)}-${l(t)}`,games:[w(t),l(t)]}))}]});
  return rrBox(title,cap,
    rrList(T.slice(0,5).map((t,_,a)=>rrDots(t.name,w(t),l(t),Math.max(...a.map(x=>w(x)+l(x)))))),rrFoot(rrMore(all,5,'Records against good teams',[rrRank,rrTeam,...H.map((h,k)=>[h,t=>t.tiers[k][0]+t.tiers[k][1]?t.tiers[k].join('-'):'–'])]),'qualityWins'));
}
function rrVoters(){
  const D=rsResumeData(),on=rsTeamFilterOn();if(!D)return rrWait('Voters and us');
  const G=D.gaps.slice().sort((a,b)=>Math.abs(b.gap)-Math.abs(a.gap)||a.ap-b.ap),have=new Set(G.map(g=>g.name));
  // Few of a filter's teams are in the poll: the rest follow by our rank.
  const rest=on&&G.length<5?(collegeRankingTable()?.rankings||[]).filter(r=>rsTeamOK(r.name)&&!have.has(r.name)).sort((a,b)=>a.rank-b.rank).map(r=>({name:r.name,pr:r.rank})):[],T=G.concat(rest);
  if(!T.length||(!on&&!G.length))return rrWait('Voters and us');
  const g=G[0],title=!g?'Voters have none of these teams in their top 25':g.gap?`Voters have ${rrN(g.name)} ${rrOrd(g.ap)}. We have them ${rrOrd(g.pr)}`:`Voters and Matchday agree on ${rrN(g.name)}`;
  const ap=r=>r.ap?rrOrd(r.ap):'–';
  if(g)rrShare('pollGap',{title:g.gap?`We disagree on ${rrN(g.name)}`:title,lead:g.name,lists:[{rows:G.slice(0,10).map(r=>({name:r.name,cols:[['Voters',rrOrd(r.ap)],['Matchday',rrOrd(r.pr),!r.gap?'':r.pr<r.ap?'win':'loss']]}))}]});
  return rrBox(title,g?'Biggest disagreements':'Our ranks',rrList(T.slice(0,5).map(r=>`<li class="rrRw rrPl">${rrMark(r.name)}${rrName(r.name)}<span><u>Voters</u><strong>${ap(r)}</strong></span><span><u>Matchday</u><strong class="${!r.ap||!r.gap?'':r.pr<r.ap?'up':'dn'}">${rrOrd(r.pr)}</strong></span></li>`)),
    rrFoot(rrMore(T,5,'Voters and Matchday',[rrTeam,['Voters',ap],['Matchday',r=>rrOrd(r.pr)],['Apart',r=>r.ap?Math.abs(r.gap):'–']]),G.length>=10?'pollGap':''));
}
// No poll on file: the three lists share one row.
function rrStrengthLists(football){
  const a=football?[4,'']:[4,rrSchedules()],b=[4,rrConferences()],c=[4,rrBigWins()],d=rrVoters();
  return d&&!football?rrRow(a,b)+rrRow(c,[4,d]):rrRow(a,b,c,[4,d]);
}
const rrStrength=football=>rrRow([6,rrStrengthChart()],[6,football?rrSchedules():rrZone()])+rrStrengthLists(football);

/* Playing style */
// Two lists off one measure, best and worst, that never share a team. Three
// rows each, so the pair stands beside the topic's chart.
function rrEnds(rows,val,o){
  if(!rows.length)return rrWait(o.none);
  const s=rows.slice().sort(o.sort),k=Math.min(5,Math.ceil(s.length/2)),lo=s.slice(k).reverse().slice(0,k),cols=[rrNo,rrTeam].concat(o.cols),num=r=>rrPct(val(r)),g=rrGroup();
  const box=(title,list,tone,share,all)=>rrBox(title,o.cap,rrList(list.map(r=>rrLine(r.name,num(r),100*val(r),tone))),rrFoot(rrMore(all,3,o.title,cols),share));
  const line=tone=>r=>({name:r.name,value:num(r),frac:val(r),tone});
  if(o.share)rrShare(o.share,{title:`${rrN(s[0].name)} stops the most plays`,cap:o.cap,lead:s[0].name,lists:[{label:'The most',rows:s.slice(0,k).map(line('win'))},{label:'The fewest',rows:lo.map(line('loss'))}]});
  return rrStack(box(o.best(rrN(s[0].name),g),s.slice(0,Math.min(k,3)),'win',o.share,s),lo.length?box(o.worst(rrN(lo[0].name),g),lo.slice(0,3),'loss','',s):'');
}
const rrBy=(rows,f)=>rows.filter(r=>f(r)!=null&&Number.isFinite(Number(f(r)))).sort((a,b)=>f(b)-f(a));
function rrStyleFootball(){
  const E=rsEfficiencyData(),F=rsDefenceData(),P=rsProfiles().filter(t=>t.style),g=rrGroup();let lead='';
  if(E){
    const best=E.rows.slice().sort((a,b)=>b.x-a.x)[0],pts=E.rows.map(r=>({name:r.name,row:r.row,x:r.x,y:r.y,data:`data-m1l="Plays that work" data-m1="${rrPct(r.x,1)}" data-m2l="Points per success" data-m2="${rsSigned(r.y,2)}"`}));
    const title=`${rrN(best.name)} has the offense that works most often${g?' in '+g:''}`,cap=`${rrPct(best.x)} of their plays do their job`,groups=['Steady and explosive','Big plays only','Steady, few big plays','Struggling'];
    const chart={named:rrTopNames(pts),top:'↑ Gains more when it works',right:'More plays work →',fx:v=>rrPct(v),label:'How often plays work against how much they gain'};
    rrShare('efficiency',{title:`${rrN(best.name)}'s offense works most often`,cap:rrTop25(pts).note,lead:best.name,chart:[rrTop25(pts,best.name).pts,{...chart,good:1}]});
    lead=rrSplit(`<h3>${title}</h3><p class="rrCap">${cap}</p>`
      +rrGroups(E.rows,r=>r.x,r=>r.y,E.mx,E.my,groups,[rrRank,rrTeam,['Plays that work',r=>rrPct(r.x,1)],['Points per success',r=>rsSigned(r.y,2)]])+rrFoot('','efficiency'),
      rrChart(pts,chart),'efficiency');
  }else lead=rrWait('Offenses that work');
  const card=(label,f,val)=>[3,rrLead(label,rrBy(P,f),r=>val(f(r)))],one=v=>Number(v).toFixed(0),pc=v=>rrPct(v);
  return rrRow([6,lead],[6,rrEnds(F?.rows||[],r=>r.stop,{none:'Defenses that stop plays',title:'Share of plays stopped',cap:'Share of plays stopped',share:'defence',sort:(a,b)=>b.stop-a.stop||a.v-b.v,cols:[['Stopped',r=>rrPct(r.stop,1)],['Points allowed per play',r=>rsSigned(r.v,2)]],
      best:(n,w)=>w?`${n} stops the most plays in ${w}`:`${n} stops more plays than anyone`,worst:(n,w)=>`${n} stops the fewest${w?' in '+w:''}`})])
    +rrRow(card('Fastest: plays a game',t=>t.snaps_per_game,one),card('Throws the most on early downs',t=>t.style.early_down_pass_rate,pc),card('Goes for it most on 4th down',t=>t.style.fourth_down_go_rate,pc),card('Most big plays',t=>t.style.explosive_rate,pc));
}
function rrStyleHoops(){
  const P=rsBasketballTeams().map(t=>({...t,row:rsTeamRowFor(t.name)||{}})),N=P.filter(t=>t.adj_o!=null&&t.adj_d!=null),net=t=>t.adj_o-t.adj_d,g=rrGroup();let lead='';
  if(N.length){
    const best=N.slice().sort((a,b)=>net(b)-net(a))[0],mid=a=>rsMedian(a),pts=N.map(t=>({name:t.name,row:t.row,x:t.adj_o,y:-t.adj_d,data:`data-m1l="Scores" data-m1="${t.adj_o.toFixed(1)}" data-m2l="Allows" data-m2="${t.adj_d.toFixed(1)}" data-m3l="Net" data-m3="${rsSigned(net(t),1)}" data-games="${t.games}"`}));
    const title=`${rrN(best.name)} has the best scoring margin in ${g||'the country'}`,cap=`${rsSigned(net(best),0)} points per 100 possessions, adjusted for opponents`,groups=['Good at both ends','Defense first','Offense first','Struggling'],mx=mid(N.map(t=>t.adj_o)),my=mid(N.map(t=>-t.adj_d));
    const chart={named:rrTopNames(pts),top:'↑ Better defense',right:'Better offense →',fy:v=>String(Math.abs(v)),label:'Offense against defense, per 100 possessions'};
    rrShare('netEff',{title:`${rrN(best.name)} has the best scoring margin`,cap:rrTop25(pts).note,lead:best.name,chart:[rrTop25(pts,best.name).pts,{...chart,good:1}]});
    lead=rrSplit(`<h3>${title}</h3><p class="rrCap">${cap}</p>`
      +rrGroups(N,t=>t.adj_o,t=>-t.adj_d,mx,my,groups,[rrRank,rrTeam,['Scores',t=>t.adj_o.toFixed(1)],['Allows',t=>t.adj_d.toFixed(1)],['Net',t=>rsSigned(net(t),1)]])
      +rrFoot(rrMore(N.slice().sort((a,b)=>net(b)-net(a)),1,'Points per 100 possessions',[rrNo,rrTeam,['Scores',t=>t.adj_o.toFixed(1)],['Allows',t=>t.adj_d.toFixed(1)],['Net',t=>rsSigned(net(t),1)]]).replace(/See all (\d+)/,'See all $1 teams'),N.length>=10?'netEff':''),
      rrChart(pts,chart));
  }else lead=rrWait('Offense and defense');
  const card=(label,f,val=v=>rrPct(v))=>[3,rrLead(label,rrBy(P,f),r=>val(f(r)))];
  return rrRow([6,lead],[6,rrEnds(P.filter(t=>t.def_efg!=null),t=>t.def_efg,{none:'Teams that are hard to shoot on',title:'Shooting allowed',cap:'Opponents\' shooting, with threes worth more',sort:(a,b)=>a.def_efg-b.def_efg,cols:[['Shooting allowed',t=>rrPct(t.def_efg,1)],['Takeaways',t=>rrPct(t.def_tov_rate,1)],['Games',t=>t.games]],
      best:(n,w)=>`${n} is the hardest team to shoot on${w?' in '+w:''}`,worst:(n,w)=>`${n} is the easiest to shoot on${w?' in '+w:''}`})])
    +rrRow(card('Fastest: possessions a game',t=>t.tempo,v=>Number(v).toFixed(0)),card('Best shooting',t=>t.efg),card('Takes the ball away most',t=>t.def_tov_rate),card('Best on the defensive boards',t=>t.def_orb_rate==null?null:1-t.def_orb_rate));
}
const rrStyle=football=>(football?rrStyleFootball():rrStyleHoops())+rsGraphics('twins');

/* Luck */
function rrLuckChart(){
  const D=rsResumeData();if(!D?.teams.length)return rrWait('Lucky and unlucky');
  const L=D.teams.slice().sort((a,b)=>b.luck-a.luck),A=L[0],Z=L[L.length-1],n=Math.round(A.luck);
  const title=n>=1?`${rrN(A.name)} has ${n} more win${n===1?'':'s'} than their scores say they should`:A.luck>0?`${rrN(A.name)} has had the most luck`:`${rrN(A.name)} has had the least bad luck`;
  const pts=D.teams.map(t=>({name:t.name,row:t.row,x:t.expPct,y:t.luck,data:`data-m1l="Luck" data-m1="${rsSigned(t.luck,1)} wins" data-m2l="Record" data-m2="${esc(t.record)}" data-m3l="Wins earned" data-m3="${rrPct(t.expPct)}" data-games="${t.games}"`}));
  const named=rrTopNames(pts,8);L.slice(0,3).concat(L.slice(-3)).forEach(t=>named.add(t.name));
  const chart={named,zero:1,top:'↑ Lucky',bot:'↓ Unlucky',right:'Outscores opponents more →',fx:v=>rrPct(v),fy:v=>rsSigned(v,Number.isInteger(v)?0:1),label:'Luck against scoring'};
  const few=L.length<17,ends=new Set(L.slice(0,8).concat(L.slice(-8)).map(t=>t.name));
  rrShare('luckChart',{title:n>=1?`${rrN(A.name)} has ${n} more win${n===1?'':'s'} than expected`:title,cap:few?'':'The 8 luckiest and the 8 unluckiest',lead:A.name,stars:[A.name,Z.name],chart:[pts.filter(p=>few||ends.has(p.name)),chart]});
  return rrSplit(`<h3>${title}</h3><div class="rrTwo">${rrWho(A.name,`${rrN(A.name)}, ${A.record}`,'Luckiest')}${L.length>1?rrWho(Z.name,`${rrN(Z.name)}, ${Z.record}`,'Unluckiest'):''}</div>`+rrFoot('','luckChart'),
    rrChart(pts,chart),'luckChart');
}
function rrLucky(){
  const T=(rsResumeData()?.teams||[]).slice().sort((a,b)=>b.luck-a.luck),val=t=>rsSigned(t.luck,1),cols=[rrNo,rrTeam,['Record',t=>t.record],['Luck',val]];
  if(T.length>=10){
    const line=t=>({name:t.name,value:val(t),size:Math.abs(t.luck),tone:t.luck>0?'win':'loss'}),A=T[0],Z=T[T.length-1];
    rrShare('luck',{title:`${rrN(A.name)} is the luckiest team`,cap:'Wins above or below what their scores say',lead:A.name,
      lists:[{label:'Extra wins',rows:T.filter(t=>t.luck>0).slice(0,5).map(line)},{label:'Missing wins',rows:T.filter(t=>t.luck<0).reverse().slice(0,5).map(line)}]});
  }
  return rrStack(rrLead('Luckiest: extra wins',T.filter(t=>t.luck>0),val,T.length>=10?'luck':'',cols,t=>Math.abs(t.luck),3),rrLead('Unluckiest: missing wins',T.filter(t=>t.luck<0).reverse(),val,'',cols,t=>Math.abs(t.luck),3));
}
function rrClose(){
  const D=rsResumeData(),T=(D?.teams||[]).filter(t=>t.cw+t.cl>0).sort((a,b)=>(b.cw-b.cl)-(a.cw-a.cl)||b.cw-a.cw||a.rank-b.rank);if(!T.length)return rrWait('Close games');
  const title=`${rrN(T[0].name)} is ${rrNw(`${T[0].cw}-${T[0].cl}`)} in close games`,cap=`Decided by ${D.close} points or fewer`;
  rrShare('closeGames',{title,cap,lead:T[0].name,lists:[{rows:T.slice(0,10).map(t=>({name:t.name,value:`${t.cw}-${t.cl}`,games:[t.cw,t.cl]}))}]});
  return rrBox(title,cap,rrList(T.slice(0,6).map((t,_,a)=>rrDots(t.name,t.cw,t.cl,Math.max(...a.map(x=>x.cw+x.cl))))),rrFoot(rrMore(T,6,'Close games',[rrNo,rrTeam,['Record',t=>t.record],['Close games',t=>`${t.cw}-${t.cl}`]]),T.length>=10?'closeGames':''));
}
function rrSteady(){
  const T=(rsResumeData()?.teams||[]).filter(t=>(rsTeamFilterOn()||t.rank<=40)&&t.swing!=null).sort((a,b)=>a.swing-b.swing);if(!T.length)return rrWait('Steady and wild');
  const n=T.length,show=n<=6?T:T.slice(0,3).concat(T.slice(-3)),hi=T[n-1].swing||1,A=T[0],Z=T[n-1];
  const bar=t=>{const e=(50-48*t.swing/hi).toFixed(1);return `<li class="rrRw">${rrMark(t.name)}${rrName(t.name)}<span class="rrSw" aria-hidden="true"><i style="left:${e}%;right:${e}%"></i></span><em>±${t.swing.toFixed(0)}</em></li>`};
  const title=n>1?`You know what you'll get from ${rrN(A.name)}. Not from ${rrN(Z.name)}`:`${rrN(A.name)} usually lands within ${A.swing.toFixed(0)} points`,cap='Usual miss from our forecast, in points';
  if(n>=10){const line=t=>({name:t.name,value:'±'+t.swing.toFixed(0),mid:t.swing/hi});
    rrShare('consistency',{title:`${rrN(A.name)} is the steadiest team`,cap:'Points off our forecast'+(rsTeamFilterOn()?'':', our top 40'),lead:A.name,lists:[{label:'Steadiest',rows:T.slice(0,5).map(line)},{label:'Wildest',rows:T.slice(-5).reverse().map(line)}]})}
  return rrBox(title,cap,rrList(show.map(bar)),rrFoot(rrMore(T,6,'Steady and wild',[rrNo,rrTeam,rrRank,['Points off',t=>'±'+t.swing.toFixed(1)]]),n>=10&&!rsTeamFilterOn()?'consistency':''));
}
const rrLuck=()=>rrRow([6,rrLuckChart()],[6,rrLucky()])+rrRow([6,rrClose()],[6,rrSteady()]);

// Charts are drawn for the screen they are on; crossing a limit draws them again.
[RR_PHONE,RR_MID].forEach(q=>q.addEventListener?.('change',()=>{if(VIEW==='news')rsResearchRedraw()}));
