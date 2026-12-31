/* ===== Teams: every rated team, and one full view per team =================
   One team view, inside the app. It replaced the small team pop-up and holds
   what the pop-up and the static team page (build_static_pages.py) each had
   on their own: the rating, its line through the season, this week's move,
   form, every game with the model's locked chance, efficiency, tournament
   odds and last season.

   Almost everything is data the app already loads (rankings, profiles,
   picks, results, scorecard). What it does not load -- the weekly rating
   line, last season, tournament odds and the stat ranks -- comes from
   team_extras_<sport>.json, which build_static_pages.py writes at deploy with
   the same code as the static pages, so the two can never disagree.

   ?view=teams lists every team; ?view=teams&team=<slug> opens one. The slug
   is the static page's, so a team's app address and page address match. */
var TEAM_SLUG='';
const TEAM_EXTRAS={};
const TEAM_SCROLL={};
const TEAM_LIST={q:'',conf:'',sort:'az'};
let TEAM_FROM_APP=false;

function teamsTable(){
  return currentSportKey()==='ncaam'
    ?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null)
    :(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null);
}
// One resolution per name per ratings edition: the team view resolves every
// archived game's two names, and the loose pass below scans the whole table.
const TEAMS_RATED_MEMO={rows:null,map:new Map(),names:new Map(),keys:new Map()};
function teamsRated(name){
  const rows=teamsTable()?.rankings||[];
  if(TEAMS_RATED_MEMO.rows!==rows){
    const names=new Map(),keys=new Map();
    for(const r of rows){const k=teamKey(r.name);if(!names.has(r.name))names.set(r.name,r);if(!keys.has(k))keys.set(k,r)}
    Object.assign(TEAMS_RATED_MEMO,{rows,map:new Map(),names,keys});
  }
  const memo=TEAMS_RATED_MEMO.map,k=String(name||'');
  if(!memo.has(k))memo.set(k,teamsRatedFind(rows,name));
  return memo.get(k);
}
// This season's rows already carry the rated name, so an opponent there is a
// rated team only under that exact name. The looser reading below sent
// "Southern" to Southern Miss and "Mercy" to Mercyhurst.
const teamsOpponent=name=>{const r=teamsRated(name);return r&&r.name===name?r:null};
function teamsRatedFind(rows,name){
  const key=teamKey(name);
  const exact=TEAMS_RATED_MEMO.names.get(name)||TEAMS_RATED_MEMO.keys.get(key);
  if(exact)return exact;
  // The name matcher reads a short name as a prefix, so "Southern" matches
  // Southern Jaguars and Southern Illinois Salukis alike, and "Jackson State"
  // matched Jacksonville State. Of the matches, take the one that adds the
  // least: whole words before partial ones, then the fewest extra words.
  const words=n=>String(n||'').toLowerCase().replace(/[^a-z0-9& ]/g,' ').split(/\s+/).filter(Boolean);
  const mine=words(name);
  const fit=r=>{const w=words(r.name),whole=mine.every((x,i)=>w[i]===x)||w.every((x,i)=>mine[i]===x);return [whole?0:1,Math.abs(w.length-mine.length)]};
  return rows.filter(r=>bbNameMatches(r.name,name))
    .map(r=>[fit(r),r]).sort((a,b)=>a[0][0]-b[0][0]||a[0][1]-b[0][1])[0]?.[1]||null;
}
function teamsProfile(name){
  const src=currentSportKey()==='ncaam'
    ?(typeof MATCHDAY_ENGINE_NCAAM_PROFILES!=='undefined'?MATCHDAY_ENGINE_NCAAM_PROFILES:null)
    :(typeof MATCHDAY_ENGINE_TEAM_PROFILES!=='undefined'?MATCHDAY_ENGINE_TEAM_PROFILES:null);
  return src?.teams?.[name]||null;
}
function teamsExtras(){
  const key=currentSportKey(),have=TEAM_EXTRAS[key];
  if(have&&have!=='loading')return have;
  if(!have&&key){
    TEAM_EXTRAS[key]='loading';
    fetch(`team_extras_${key}.json`,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(j=>{
      TEAM_EXTRAS[key]=j&&j.teams?j:{teams:{}};
      if(VIEW==='teams'&&currentSportKey()===key){renderTeams();stampView('teams')}
    });
  }
  return null;
}
function setTeamSlug(slug){slug=String(slug||'');if(slug!==TEAM_SLUG){TEAM_SLUG=slug;delete VIEW_STAMPS.teams}}

// Every way into a team now lands here. Returns false for a team with no
// rating (an FCS opponent in a conference table), which keeps the pop-up.
function openTeamPage(name){
  const row=teamsRated(name);if(!row)return false;
  const scroller=document.querySelector('.content');
  TEAM_SCROLL[location.href]={el:scroller?scroller.scrollTop:0,win:window.scrollY||0};
  setTeamSlug(teamPageSlug(row.name));
  TEAM_FROM_APP=true;
  setView('teams');
  return true;
}
// After a back/forward switch, put the view where the visitor left it.
function restoreViewScroll(){
  const s=TEAM_SCROLL[location.href];if(!s)return;
  const scroller=document.querySelector('.content');
  if(scroller)scroller.scrollTop=s.el;try{window.scrollTo(0,s.win)}catch(e){}
}
function teamBack(){
  if((history.state?.i||0)>0){history.back();return}
  setTeamSlug('');setView('teams');
}
// The Teams button always opens the list, even from inside a team.
document.addEventListener('click',e=>{if(e.target.closest?.('.subtab[data-v="teams"]'))setTeamSlug('')},true);

/* ---- formatting ---------------------------------------------------------- */
const tmNum=(v,d=1,sign=false)=>{const n=Number(v);if(v==null||!Number.isFinite(n))return '—';const s=n.toFixed(d);return sign&&n>0?'+'+s:s.replace('-','−')};
const tmPct=v=>{const n=Number(v);return v==null||!Number.isFinite(n)?'—':n>99.9?'>99.9%':n>0&&n<0.1?'<0.1%':n.toFixed(1)+'%'};
const tmOrd=n=>{n=Number(n);const t=n%100;return n+((t>=11&&t<=13)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'))};
const tmChance=p=>{if(p==null)return '—';const v=Number(p)*100;return v>0&&v<0.1?'<0.1%':v>99.9&&v<100?'>99.9%':v.toFixed(1)+'%'};
// One formatter per language: toLocaleDateString builds a new one on every call,
// and a team page writes dozens of dates (1227H).
const TM_DAY_FORMATS=new Map();
const tmDay=iso=>{const d=new Date(iso.length<=10?iso+'T12:00:00Z':iso);if(isNaN(d))return String(d);const l=uiLocale();
  if(!TM_DAY_FORMATS.has(l))TM_DAY_FORMATS.set(l,new Intl.DateTimeFormat(l,{month:'short',day:'numeric'}));return TM_DAY_FORMATS.get(l).format(d)};
const tmTile=(label,value,sub='')=>`<div class="tpStat"><span class="tpStatLbl">${esc(label)}</span><b>${value}</b>${sub?`<small>${sub}</small>`:''}</div>`;
const tmTeamBtn=(name,rated=teamsRated)=>rated(name)?`<button type="button" class="teamLink" onclick="openTeamPage(this.dataset.team)" data-team="${esc(name)}">${esc(name)}</button>`:esc(name);
// An opponent with its logo, as on the Games tab.
const tmOpp=(prefix,name,rated=teamsRated)=>`<span class="tmOpp">${typeof teamMark==='function'?teamMark(name,'tmOppMark'):''}<span>${prefix} ${tmTeamBtn(name,rated)}</span></span>`;
const tmLesson=(id,text)=>`<button type="button" class="teamLink teamLesson" onclick="openLesson('${id}')">${esc(text)}</button>`;

// Basketball seasons are named for the year they end: 2027 is 2026-27.
function teamSeasonLabel(season){const s=Number(season);return currentSportKey()==='ncaam'&&s?`${s-1}-${String(s).slice(2)}`:String(season||'')}

/* ---- the list ------------------------------------------------------------- */
// The name fans use, so a card never cuts a conference off. The full name stays
// in the filter and in the card's title.
const TEAMS_CONF_SHORT={'Southeastern Conference':'SEC','Atlantic Coast Conference':'ACC','Southwestern Athletic Conference':'SWAC','Mid-Eastern Athletic Conference':'MEAC','Mid-American Conference':'MAC','Mid-American':'MAC','American Athletic':'American','FBS Independents':'Independent','Coastal Athletic Association':'CAA'};
function teamsConfShort(name){return TEAMS_CONF_SHORT[name]||String(name||'').replace(/ (Conference|League)$/,'')}
function teamsListHTML(table){
  const rows=(table?.rankings||[]).filter(r=>r.name);
  const sport=currentSportKey()==='ncaam'?'Basketball':'Football';
  if(!rows.length)return `<div class="vhead pageHead">Teams<small class="pageTag">${sport}</small></div><div class="empty">The ratings have not been published yet.</div>`;
  const confs=[...new Set(rows.map(r=>r.conference).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  if(TEAM_LIST.conf&&!confs.includes(TEAM_LIST.conf))TEAM_LIST.conf='';
  const sorted=rows.slice().sort(TEAM_LIST.sort==='rank'?(a,b)=>a.rank-b.rank:(a,b)=>a.name.localeCompare(b.name));
  const chips=sorted.map(r=>{const rec=teamCurrentRecord(r),conf=r.conference||'';
    return `<li data-name="${esc(r.name.toLowerCase())}" data-conf="${esc(conf)}"><button type="button" class="teamChip" style="--line-c:${teamLineColour(r.name)}" title="${esc(r.name)} · ${esc(conf)}" data-team="${esc(r.name)}" onclick="openTeamPage(this.dataset.team)"><span class="teamChipText"><span class="teamChipName">${esc(r.name)}</span><span class="teamChipMeta">${[teamsConfShort(conf),rec].filter(Boolean).map(esc).join(' · ')}</span></span><span class="teamChipRank"><small>Rank</small> <b>${r.rank}</b></span></button></li>`}).join('');
  const sortBtn=(v,label)=>`<button type="button" class="rsFilterChip" aria-pressed="${TEAM_LIST.sort===v}" onclick="teamsSort('${v}')">${label}</button>`;
  return `<div class="vhead pageHead">Teams<small class="pageTag">${rows.length} rated ${sport.toLowerCase()} teams${table.published_on?` · edition ${esc(table.published_on)}`:''}</small></div>
    <div class="teamsTools">
      <label class="teamsSearch"><span class="srOnly">Find a team</span><input type="search" placeholder="Find a team" value="${esc(TEAM_LIST.q)}" oninput="teamsFilter('q',this.value)" autocomplete="off"></label>
      <label><span class="srOnly">Conference</span><select onchange="teamsFilter('conf',this.value)"><option value="">All conferences</option>${confs.map(c=>`<option value="${esc(c)}"${c===TEAM_LIST.conf?' selected':''}>${esc(c)}</option>`).join('')}</select></label>
      <div class="teamsSort" role="group" aria-label="Order">${sortBtn('az','A–Z')}${sortBtn('rank','By rank')}</div>
    </div>
    <ul class="teamsGrid">${chips}</ul><button type="button" class="listMore" onclick="teamsMore()" hidden></button><p class="empty teamsNone" hidden>No team matches.</p>`;
}
// A phone shows twenty teams and twenty more a tap; a search or a conference
// shows everything it found (1233A).
const TEAMS_STEP=20;let TEAMS_SHOWN=TEAMS_STEP;
// Filtering only hides chips: rebuilding a 364-team grid on every keystroke
// would lag behind the typing.
function teamsApplyFilter(){
  const host=document.getElementById('view-teams');if(!host)return;
  const q=TEAM_LIST.q.trim().toLowerCase(),max=LIST_PHONE.matches&&!q&&!TEAM_LIST.conf?TEAMS_SHOWN:Infinity;let shown=0,left=0;
  host.querySelectorAll('.teamsGrid li').forEach(li=>{const on=(!q||li.dataset.name.includes(q))&&(!TEAM_LIST.conf||li.dataset.conf===TEAM_LIST.conf);if(on&&shown>=max)left++;li.hidden=!on||shown>=max;if(!li.hidden)shown++});
  const more=host.querySelector('.listMore');if(more){more.hidden=!left;more.textContent=`Show ${Math.min(left,TEAMS_STEP)} more (${left} left)`}
  const none=host.querySelector('.teamsNone');if(none)none.hidden=shown>0;
}
function teamsFilter(k,v){TEAM_LIST[k]=String(v||'');teamsApplyFilter();linkView()}
function teamsSort(v){TEAM_LIST.sort=v;TEAMS_SHOWN=TEAMS_STEP;renderTeams();stampView('teams');linkView()}
function teamsMore(){
  const next=document.querySelector('.teamsGrid li[hidden] button');
  TEAMS_SHOWN+=TEAMS_STEP;teamsApplyFilter();next?.focus({preventScroll:true});
}
LIST_PHONE.addEventListener?.('change',()=>teamsApplyFilter());

// The width a team page has, kept current by the browser. Reading clientWidth
// while a page was being built made the browser lay out the page it was about
// to replace, on every team opened (1227P).
let TEAM_ROOM=0;
function teamRoom(){return TEAM_ROOM||document.getElementById('view-teams')?.clientWidth||0}
if(typeof ResizeObserver!=='undefined'){
  const page=document.getElementById('view-teams');
  if(page)new ResizeObserver(es=>{TEAM_ROOM=Math.round(es[es.length-1].borderBoxSize?.[0]?.inlineSize||0)}).observe(page);
}
/* ---- one team --------------------------------------------------------------- */
function teamHistoryHTML(name,h){
  const pts=h?.points||[];if(pts.length<2)return '';
  const label=i=>i===0&&h.preseason?'Before opener':tmDay(pts[i][0]);
  const ratings=pts.map(p=>p[1]);let lo=Math.min(...ratings),hi=Math.max(...ratings);
  if(hi-lo<4){const pad=(4-(hi-lo))/2;lo-=pad;hi+=pad}
  // A full-width block on a desktop is two to three times a phone's width, so
  // the chart's shape follows the room it has rather than stretching tall.
  const room=teamRoom();
  const [W,H]=room>760?[1000,230]:room>480?[640,180]:[380,220],L=44,R=74,T=16,B=28;
  const x=i=>L+(W-L-R)*i/(pts.length-1),y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
  const grid=[hi,(hi+lo)/2,lo].map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text x="${L-8}" y="${(y(v)+4).toFixed(1)}" text-anchor="end">${v.toFixed(1)}</text>`).join('');
  const line=pts.map((p,i)=>`${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ');
  const dots=pts.map((p,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="${i===pts.length-1?4.5:2.5}"><title>${esc(label(i))}: rating ${p[1].toFixed(2)}, #${p[2]}</title></circle>`).join('');
  const first=pts[0],end=pts[pts.length-1];
  const best=pts.reduce((b,p,i)=>p[2]<pts[b][2]?i:b,0),worst=pts.reduce((b,p,i)=>p[2]>pts[b][2]?i:b,0);
  const change=end[1]-first[1],tone=change>0?'up':change<0?'down':'';
  const summary=`${name} power rating by week, from ${first[1].toFixed(1)} (#${first[2]}) ${h.preseason?'before the opener':'on '+label(0)} to ${end[1].toFixed(1)} (#${end[2]}) on ${label(pts.length-1)}.`;
  return `<figure class="teamChart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(summary)}"><g class="teamChartGrid">${grid}</g><polyline class="teamChartLine" points="${line}"/><g class="teamChartDots">${dots}</g><text class="teamChartEnd" x="${(x(pts.length-1)+10).toFixed(1)}" y="${(y(end[1])+4).toFixed(1)}">${end[1].toFixed(1)}</text><text class="teamChartAxis" x="${L}" y="${H-6}">${esc(label(0))}</text><text class="teamChartAxis" x="${W-R}" y="${H-6}" text-anchor="end">${esc(label(pts.length-1))}</text></svg></figure>
    <div class="tpStatGrid teamHistoryTiles">${tmTile('Start',`#${first[2]}`,`${esc(label(0))} · rating ${first[1].toFixed(1)}`)}${tmTile('Best rank',`#${pts[best][2]}`,best===pts.length-1&&pts[best][2]===end[2]?'now':`first on ${esc(label(best))}`)}${tmTile('Lowest rank',`#${pts[worst][2]}`,`first on ${esc(label(worst))}`)}${tmTile('Change',`<span class="${tone==='up'?'tpUp':tone==='down'?'tpDown':''}">${tmNum(change,1,true)}</span>`,h.preseason?'since the preseason':`since ${esc(label(0))}`)}</div>`;
}
// Upcoming games first (soonest first), then every result this season
// (newest first). A locked card outranks the live read for the same game.
function teamGamesRows(name){
  const key=currentSportKey(),now=Date.now(),near=(a,b)=>Math.abs(a-b)<36*3600e3;
  // The pick record spells some teams its own way ("Sam Houston State", "Michigan
  // St"); team_extras says which rated team each one is (team_percentages.py).
  const rec=n=>TEAM_EXTRAS[key]?.record?.[n]||TEAM_EXTRAS[key]?.names?.[n]||n;
  const card=(typeof MATCHDAY_ENGINE_SCORECARD!=='undefined'?MATCHDAY_ENGINE_SCORECARD?.sports?.[key]?.recent:null)||[];
  const locks=card.map(r=>{const s=String(r.event_name||''),at=s.indexOf(' at ');return at<0?null:{away:rec(s.slice(0,at)),home:rec(s.slice(at+4)),ms:Date.parse(r.starts_at),r}})
    .filter(x=>x&&(x.home===name||x.away===name));
  // The card and the schedule can name the opponent differently ("Kennesaw St
  // Owls" against "Kennesaw State Owls"), so the opponent matches loosely; and
  // a team plays one game at a time, so a lock within three hours is that game.
  const opp=(h,a)=>h===name?a:h;
  // The named opponent comes first: tournaments leave a team two locks hours apart.
  const lockFor=(home,away,ms)=>locks.find(x=>near(x.ms,ms)&&opp(x.home,x.away)===opp(home,away))
    ||locks.find(x=>Math.abs(x.ms-ms)<3*3600e3)
    ||locks.find(x=>near(x.ms,ms)&&bbNameMatches(opp(x.home,x.away),opp(home,away)));
  const lockedPct=(l,field)=>{const p=l?.r?.[field];return p==null?null:(rec(l.r.selection)===name?Number(p):100-Number(p))};
  const ahead=new Map(),published=[];
  for(const l of locks)if(l.ms>now)ahead.set(`${l.home}|${l.away}|${l.ms}`,{home:l.home,away:l.away,ms:l.ms,model:lockedPct(l,'probability_pct'),market:lockedPct(l,'market_probability_pct'),locked:true});
  for(const p of (typeof MATCHDAY_ENGINE_PICKS!=='undefined'?MATCHDAY_ENGINE_PICKS:[])||[]){
    const ms=Date.parse(p.kickoff),home=rec(p.home),away=rec(p.away);
    if(p.sport!==key||(home!==name&&away!==name)||p.model_pct==null)continue;
    if(ms>now&&[...ahead.values()].some(g=>near(g.ms,ms)&&(g.home===home||g.home===away)))continue;
    // By side of the field, not by spelling: "Coppin St" is Coppin State here.
    const side=(p.sides||[]).find(s=>s.model_pct!=null&&s.is_home===(home===name));
    const game={home,away,ms,model:side?side.model_pct:null,market:p.market_pct==null?null:((p.pick==='h')===(home===name)?p.market_pct:100-p.market_pct),locked:false};
    if(ms>now)ahead.set(`${home}|${away}|${ms}`,game);
    // Played since the last update, so not graded yet: the forecast stands.
    else if(Date.parse(p.generated_at)<ms)published.push(game);
  }
  const upcoming=[...ahead.values()].sort((a,b)=>a.ms-b.ms);
  const results=((typeof MATCHDAY_ENGINE_RESULTS!=='undefined'?MATCHDAY_ENGINE_RESULTS:[])||[])
    .filter(r=>r.sport===key&&(r.home===name||r.away===name)).slice()
    .sort((a,b)=>String(b.kickoff||b.played_on).localeCompare(String(a.kickoff||a.played_on)))
    .map(r=>({...r,ms:Date.parse(r.kickoff||r.played_on)}));
  // The engine's results list keeps only the latest 1,200 games across both
  // sports, so the rest of the season comes from Matchday's game archive
  // (team-form-history.js), under the rated names team_extras gives.
  // Names, not strings: an unrated opponent is "Merrimack Warriors" in the
  // engine's results and "Merrimack" in the archive, and Wake Forest's 77-0
  // was listed twice. Within 36 hours one name match on each side is one game.
  const nm=(a,b)=>a===b||bbNameMatches(a,b);
  // Or any game within three hours of one already listed: a team plays one
  // game at a time, so a second source's copy is that game whatever it calls
  // the opponent ("New Orleans" against "LSU New Orleans Privateers"), or a
  // misnamed one (LegacyFeed's Alabama State-"Georgia" was Georgia College, while
  // Georgia played FGCU).
  const same=(r,home,away,ms)=>Math.abs(r.ms-ms)<3*3600e3
    ||(near(r.ms,ms)&&((nm(r.home,home)&&nm(r.away,away))||(nm(r.home,away)&&nm(r.away,home))));
  const ex=TEAM_EXTRAS[key]||{},gameNo=id=>String(id).replace(/^\D+/,''),lineOf=id=>ex.lines?.[gameNo(id)];
  // A team the archive already names cannot also be a name that only looks like
  // it: Mercy's loss at Fordham was on Mercyhurst's page.
  const claimed=new Set(Object.values(ex.names||{}));
  const ratedName=n=>{if(ex.names?.[n])return ex.names[n];const t=teamsRated(n)?.name;return t&&(t===n||!claimed.has(t))?t:undefined};
  const cutoff=competitionSeasonCutoff(DATA.comp_key).getTime();
  for(const m of (window.MATCHDAY_TEAM_FORM?.[key]||[])){
    const ms=Date.parse(m.kickoff),hs=m.score?.home,as=m.score?.away;
    if(m.status!=='FINISHED'||!(ms>=cutoff)||!Number.isFinite(hs)||!Number.isFinite(as))continue;
    // Resolved to the rated team, not matched loosely: "Southern" starts
    // "Southern Illinois" too, and pulled the Jaguars' games onto its page.
    const rh=ratedName(m.home?.name),ra=ratedName(m.away?.name);
    if(rh!==name&&ra!==name)continue;
    const home=rh===name?name:(rh||m.home?.name);
    const away=ra===name&&home!==name?name:(ra||m.away?.name);
    // The home side's pregame-line chance, turned to this team's side.
    const mine=pct=>pct==null?null:home===name?pct:100-pct,line=mine(lineOf(m.id)),chance=mine(ex.chances?.[gameNo(m.id)]);
    const known=results.find(r=>same(r,home,away,ms));
    if(known){known.line??=line;known.chance??=chance;continue}
    results.push({home,away,ms,home_score:hs,away_score:as,winner:hs>as?home:as>hs?away:'',neutral:false,line,chance});
  }
  results.sort((a,b)=>b.ms-a.ms);
  // A game locked without a market number shows the pregame line's chance
  // instead (team_extras, pipeline/market_lines.py). The lock itself is unchanged.
  for(const r of results){
    const l=lockFor(r.home,r.away,r.ms);r.model=lockedPct(l,'probability_pct');r.market=lockedPct(l,'market_probability_pct');
    // A game that missed the lock shows the last forecast published before
    // kickoff (team_percentages.py); it is not part of the graded record.
    const p=published.find(x=>same(r,x.home,x.away,x.ms));
    r.model??=p?.model??r.chance??null;r.market??=p?.market??null;
    r.market??=r.line??null;
  }
  for(const g of upcoming){
    if(g.market!=null)continue;
    const m=(DATA.matches||[]).find(x=>near(Date.parse(x.kickoff),g.ms)&&nm(x.home?.name,g.home)&&nm(x.away?.name,g.away));
    const pct=m&&lineOf(m.id);
    if(pct!=null)g.market=g.home===name?pct:100-pct;
  }
  return {upcoming,results};
}
function teamGameCell(home,away,ms,score){
  const m=gameByTeams(home,away,ms,score);
  const day=tmDay(new Date(ms).toISOString());
  return m?`<button type="button" class="teamLink" data-mid="${esc(m.id)}" onclick="openMatchModal(this.dataset.mid)" title="Open the game">${esc(day)}</button>`:esc(day);
}
function teamGamesHTML(name,games){
  const {upcoming,results}=games||teamGamesRows(name);
  if(!upcoming.length&&!results.length)return '';
  const pct=v=>v==null?'<span class="tpFaint">—</span>':`<span class="tmPct">${modelPctLabel(v)}</span>`;
  const up=upcoming.map(g=>{const home=g.home===name;return `<tr class="teamUpcoming"><td>${teamGameCell(g.home,g.away,g.ms)}</td><td>${tmOpp(home?'vs':'at',home?g.away:g.home,teamsOpponent)}</td><td><span class="teamWhen">${kickIn(new Date(g.ms).toISOString())}${esc(watchTag(g))}</span></td><td>${pct(g.model)}${g.locked?' <span class="tpFaint">locked</span>':''}</td><td>${pct(g.market)}</td></tr>`}).join('');
  const done=results.map(r=>{const home=r.home===name,mine=home?r.home_score:r.away_score,theirs=home?r.away_score:r.home_score,won=r.winner===name;
    return `<tr><td>${teamGameCell(r.home,r.away,r.ms,[r.home_score,r.away_score])}</td><td>${tmOpp(home||r.neutral?'vs':'at',home?r.away:r.home,teamsOpponent)}</td><td><span class="${won?'tmWin':'tmLoss'}">${won?'W':'L'}</span> ${Math.round(mine)}–${Math.round(theirs)}</td><td>${pct(r.model)}</td><td>${pct(r.market)}</td></tr>`}).join('');
  return `<section class="rsBlock rsSpan12"><div class="rsTop"><h3 class="rsTitle">Schedule and results</h3><span class="rsAside">${upcoming.length?`${upcoming.length} ahead · `:''}${results.length} played</span></div>
    <div class="teamTableWrap"><table class="pollTable teamGames"><thead><tr><th>Date</th><th>Opponent</th><th>Result</th><th>Matchday</th><th>Market</th></tr></thead><tbody>${up}${done}</tbody></table></div></section>`;
}
// The next game, on the page's first line: it used to sit below the season's
// results. Same row the schedule table has, with the model's and market's chance.
function teamNextHTML(name,g){
  if(!g)return '';
  const home=g.home===name,m=(DATA.matches||[]).find(x=>bbNameMatches(x.home?.name,g.home)&&bbNameMatches(x.away?.name,g.away)&&Math.abs(Date.parse(x.kickoff)-g.ms)<36*3600e3);
  // The opponent is a link of its own, so the strip cannot be one button around it.
  const when=kickIn(new Date(g.ms).toISOString());
  const inner=`<small>Next game</small><span class="teamNextOpp">${tmOpp(home||(m?m.neutral===true:isFootballPostseason(null,g.ms))?'vs':'at',home?g.away:g.home,teamsOpponent)}</span>`
    +(m?`<button type="button" class="teamLink teamWhen" data-mid="${esc(m.id)}" onclick="openMatchModal(this.dataset.mid)" title="Open the game">${when} <span aria-hidden="true">→</span></button>`:`<span class="teamWhen">${when}</span>`)
    +(g.model!=null?`<span class="teamNextPct">Matchday <b>${modelPctLabel(g.model)}</b></span>`:'')+(g.market!=null?`<span class="teamNextPct">Market <b>${modelPctLabel(g.market)}</b></span>`:'');
  return `<div class="teamNext">${inner}</div>`;
}
// Form comes from the same season list as the schedule table, so the strips
// and the table can never disagree; neutral-site games count in Overall only.
function teamFormHTML(name,results){
  const seq=list=>list.slice().reverse().map(r=>r.winner===name?'W':r.winner?'L':'D').join('');
  // Conference games: the opponent is rated in the same conference. Independents have none.
  const conf=teamsRated(name)?.conference,inConf=r=>{const opp=r.home===name?r.away:r.home;return teamsOpponent(opp)?.conference===conf};
  const p={form:seq(results),formHome:seq(results.filter(r=>r.home===name&&!r.neutral)),formAway:seq(results.filter(r=>r.away===name&&!r.neutral)),formNeutral:seq(results.filter(r=>r.neutral)),
    formConf:conf&&!/independent/i.test(conf)?seq(results.filter(inConf)):''};
  // Each strip ends with its record, so the row reads without counting dots.
  const row=(label,str)=>{const d=String(str||'').replace(/[^WLD]/gi,'').toUpperCase();if(!d)return '';const w=(d.match(/W/g)||[]).length,l=(d.match(/L/g)||[]).length;
    return `<div class="tpFormRow"><span class="tpFormLbl">${esc(label)}</span><span class="tpFormDots">${d.split('').map(r=>`<i class="tpDot ${r}">${esc(r)}</i>`).join('')}</span><b class="tpFormRec">${w}–${l}</b></div>`};
  const rows=row('Overall',p.form)+row('Home',p.formHome)+row('Away',p.formAway)+row('Neutral',p.formNeutral)+row('Conference',p.formConf);
  return rows?`<div class="tpSeclbl">Form <span class="tpFaint">· oldest to newest</span></div>${rows}`:'';
}
/* Scouting read: a written take on how the team wins, from the same numbers
   as the tables above, ranked against every team Matchday rates. Football reads
   the model's own play-by-play (run/pass, 4th downs, explosives); basketball has
   no play-type data, so it reads the four factors, never schemes. */
function tmScoutRank(src,name,get,high){
  const me=Number(get(src[name]||{}));if(!Number.isFinite(me))return null;
  let of=0,better=0;
  for(const p of Object.values(src)){const v=Number(get(p||{}));if(!Number.isFinite(v))continue;of++;if(high?v>me:v<me)better++}
  return {rank:better+1,of,q:(better+1)/of};
}
// Each line is split for reading (1211N): its lead-in ("Adjusted offense")
// becomes a small label, its rank a chip coloured by where it sits among every
// rated team, and what is left is the fact itself, in larger type.
function tmScoutLine(l,of){
  let key='',text=String(l),chip='';
  const k=text.match(/^(?:<b>)?([^:<]{3,40}):(?:<\/b>)?\s+/);
  if(k){key=k[1];text=text.slice(k[0].length)}
  const r=text.match(/\s*\((\d+)(?:st|nd|rd|th)(?: of (\d+))?\)/);
  if(r){
    const rank=+r[1],total=+(r[2]||of||0),q=total?rank/total:null;
    chip=`<em class="tpRank${q==null?'':q<=1/3?' good':q>=2/3?' bad':''}">${r[0].trim().slice(1,-1)}</em>`;
    text=text.replace(r[0],'').replace(/\s+\./,'.').replace(/,\s*\./,'.');
  }
  text=text.charAt(0).toUpperCase()+text.slice(1);
  if(!key)return `<div class="tpScoutLine noKey"><p>${text}</p>${chip}</div>`;
  return `<div class="tpScoutLine"><span class="tpScoutHead"><span class="tpScoutKey">${esc(key)}</span>${chip}</span><p>${text}</p></div>`;
}
const tmScoutCard=(label,lines)=>{
  const ls=lines.filter(Boolean),of=Math.max(0,...ls.map(l=>+(String(l).match(/ of (\d+)\)/)||[])[1]||0));
  return `<div class="tpScoutCard"><span class="tpStatLbl">${esc(label)}</span>${ls.map(l=>tmScoutLine(l,of)).join('')}</div>`;
};
function tmScoutSection(cards,of){
  return `<section class="rsBlock rsSpan12"><div class="rsTop"><h3 class="rsTitle">Scouting read</h3></div><div class="tpScout">${cards}</div></section>`;
}
function teamScoutHoopsHTML(name,prof,ranks,factorsRanked){
  const src=MATCHDAY_ENGINE_NCAAM_PROFILES?.teams||{};
  const F={
    efg:{off:true,high:true,good:'Shoots well: an effective field-goal rate of {v}',bad:'Shot-making: an effective field-goal rate of only {v}',route:'Make it score from the floor; this offense misses more than most.'},
    tov_rate:{off:true,high:false,good:'Protects the ball: turns it over on just {v} of trips',bad:'Ball security: turns it over on {v} of trips',route:'Pressure the ball; turnovers are where its possessions leak.'},
    orb_rate:{off:true,high:true,good:'Crashes the offensive glass: rebounds {v} of its own misses',bad:'Second chances: rebounds only {v} of its own misses',route:'A miss usually ends its trip, so a defense can load up on the first shot.'},
    ft_rate:{off:true,high:true,good:'Gets to the line: a free-throw rate of {v}',bad:'Getting to the line: a free-throw rate of {v}',route:'It rarely draws fouls, so a defense can play physical without paying for it at the line.'},
    def_efg:{off:false,high:false,good:'Contests shots: opponents post an effective field-goal rate of {v}',bad:'Shot defense: opponents post an effective field-goal rate of {v}',route:'Shots go in against this defense; generate clean looks and take them.'},
    def_tov_rate:{off:false,high:true,good:'Forces turnovers on {v} of opponent trips',bad:'Forcing mistakes: opponents turn it over on only {v} of trips',route:'This defense rarely takes the ball away, so a patient offense gets a shot almost every trip.'},
    def_orb_rate:{off:false,high:false,good:'Finishes possessions on the glass: allows only {v} offensive rebounds',bad:'Defensive rebounding: allows {v} offensive rebounds',route:'Crash the offensive glass; second chances are there.'},
    def_ft_rate:{off:false,high:false,good:'Defends without fouling: an opponent free-throw rate of {v}',bad:'Fouling: an opponent free-throw rate of {v}',route:'Attack the rim and draw fouls; this defense sends opponents to the line.'},
  };
  const rows=Object.entries(F).map(([k,f])=>{
    const own=Number(ranks?.[k]),r=own>0&&factorsRanked?{rank:own,of:factorsRanked,q:own/factorsRanked}:tmScoutRank(src,name,p=>p[k],f.high);
    return r&&prof[k]!=null?{k,f,r,v:tmPct(prof[k]*100)}:null}).filter(Boolean);
  if(rows.length<8)return '';
  const of=rows[0].r.of,say=(row,which)=>`${row.f[which].replace('{v}',row.v)} (${tmOrd(row.r.rank)}).`;
  // Each card carries three lines, so the three boxes read evenly: the
  // overall number, then the two strongest factors on that side (a factor in
  // the bottom half is described plainly, never praised).
  const best=off=>rows.filter(x=>x.f.off===off).sort((a,b)=>a.r.rank-b.r.rank);
  const line=x=>say(x,x.r.q<=.5?'good':'bad');
  const pace=tmScoutRank(src,name,p=>p.tempo,true);
  const paceLine=pace&&prof.tempo?(pace.q<=.25?`Plays fast: about ${tmNum(prof.tempo)} possessions a game (${tmOrd(pace.rank)} of ${pace.of}).`
    :pace.q>=.75?`Slows the game down: about ${tmNum(prof.tempo)} possessions a game, among the slower teams (${tmOrd(pace.rank)} of ${pace.of}).`
    :`Plays at an ordinary pace: about ${tmNum(prof.tempo)} possessions a game.`):'';
  const worst=rows.slice().sort((a,b)=>b.r.rank-a.r.rank)[0];
  const next=rows.slice().sort((a,b)=>b.r.rank-a.r.rank)[1];
  const hurt=worst.r.q>.5?[say(worst,'bad'),`<b>Opponents' route:</b> ${worst.f.route}`,`Next weakest: ${say(next,'bad').replace(/^[^:]+: /,'')}`]
    :[`No soft spot: all four factors on both ends sit in the top half of Division I.`,`The lowest is ${worst.f.bad.replace(/^[^:]+: /,'').replace('{v}',worst.v)}, ${tmOrd(worst.r.rank)} of ${worst.r.of}.`,`<b>Opponents' best route:</b> ${worst.f.route}`];
  const dr=tmScoutRank(src,name,p=>p.adj_d,false),or=tmScoutRank(src,name,p=>p.adj_o,true);
  const defLine=dr&&prof.adj_d!=null?`Adjusted defense: ${tmNum(prof.adj_d)} points allowed per 100 possessions (${tmOrd(dr.rank)} of ${dr.of}).`:'';
  const offLine=or&&prof.adj_o!=null?`Adjusted offense: ${tmNum(prof.adj_o)} points per 100 possessions (${tmOrd(or.rank)} of ${or.of}).`:'';
  const [o1]=best(true),[d1,d2]=best(false);
  return tmScoutSection(tmScoutCard('How it plays',[offLine,line(o1),paceLine])
    +tmScoutCard('How it defends',[defLine,line(d1),line(d2)])
    +tmScoutCard('Where it can be hurt',hurt),of);
}
/* Play style (basketball): how each team scores and what it allows, from this
   season's box scores (threes made, field goals made, points). Free-throw
   points are what is left: points minus two per field goal minus one more per
   three. Ranked among Division I teams with at least four games. Descriptive
   only: nothing here feeds a rating or a pick. */
let TM_HOOPS_STYLE=null;
function tmHoopsStyle(){
  if(TM_HOOPS_STYLE)return TM_HOOPS_STYLE;
  const games=typeof MATCHDAY_BASKETBALL_BOX_TOTALS==='undefined'?{}:MATCHDAY_BASKETBALL_BOX_TOTALS.games||{};
  const d1=(typeof MATCHDAY_ENGINE_NCAAM_PROFILES!=='undefined'?MATCHDAY_ENGINE_NCAAM_PROFILES?.teams:null)||{};
  const acc={};
  for(const [,sides] of Object.values(games)){
    if(!Array.isArray(sides)||sides.length!==2||sides.some(x=>!x?.[3]))continue;
    sides.forEach(([name,pts,,f],i)=>{
      const o=sides[1-i],of=o[3];
      const t=acc[name]||(acc[name]={games:0,pts:0,fgm:0,threes:0,opts:0,ofgm:0,othrees:0});
      t.games++;t.pts+=Number(pts)||0;t.fgm+=Number(f.fgm)||0;t.threes+=Number(f.threes)||0;
      t.opts+=Number(o[1])||0;t.ofgm+=Number(of.fgm)||0;t.othrees+=Number(of.threes)||0;
    });
  }
  const out={};
  for(const [name,t] of Object.entries(acc)){
    const ft=t.pts-2*t.fgm-t.threes,oft=t.opts-2*t.ofgm-t.othrees;
    if(!d1[name]||t.games<4||t.pts<=0||t.opts<=0||ft<0||oft<0)continue;
    out[name]={games:t.games,threes_pg:t.threes/t.games,three_share:3*t.threes/t.pts,two_share:2*(t.fgm-t.threes)/t.pts,ft_share:ft/t.pts,
      opp_threes_pg:t.othrees/t.games,opp_three_share:3*t.othrees/t.opts,opp_two_share:2*(t.ofgm-t.othrees)/t.opts,opp_ft_share:oft/t.opts};
  }
  return TM_HOOPS_STYLE=out;
}
function teamPlayStyleHoopsHTML(name,prof){
  const all=tmHoopsStyle(),st=all[name];if(!st)return '';
  // A tendency is ranked from whichever end is nearer: "3rd fewest", not "360th most".
  const near=k=>{const m=tmScoutRank(all,name,p=>p[k],true),f=tmScoutRank(all,name,p=>p[k],false);
    return !m?'':f&&f.rank<m.rank?`${tmOrd(f.rank)} fewest of ${f.of}`:`${tmOrd(m.rank)} most of ${m.of}`};
  const pc=k=>`<span class="tmPct">${tmPct(st[k]*100)}</span>`;
  const tiles=tmTile('Threes per game',tmNum(st.threes_pg),near('threes_pg'))+tmTile('Points from threes',pc('three_share'),near('three_share'))
    +tmTile('Points from twos',pc('two_share'),near('two_share'))+tmTile('Points from the line',pc('ft_share'),near('ft_share'))
    +tmTile('Threes allowed per game',tmNum(st.opp_threes_pg),near('opp_threes_pg'))+tmTile('Opp. points from threes',pc('opp_three_share'),near('opp_three_share'))
    +tmTile('Opp. points from twos',pc('opp_two_share'),near('opp_two_share'))+tmTile('Opp. points from the line',pc('opp_ft_share'),near('opp_ft_share'));
  const pace=prof?.tempo!=null?tmScoutRank(MATCHDAY_ENGINE_NCAAM_PROFILES?.teams||{},name,p=>p.tempo,true):null;
  const paceTxt=pace?` (${pace.q<=.5?`${tmOrd(pace.rank)} fastest`:`${tmOrd(pace.of-pace.rank+1)} slowest`})`:'';
  const aside=`${prof?.tempo!=null?`${tmNum(prof.tempo)} possessions a game${paceTxt} · `:''}${st.games} games`;
  return `<section class="rsBlock rsSpan12"><div class="rsTop"><h3 class="rsTitle">Play style</h3><span class="rsAside">${aside}</span></div><div class="tpStatGrid tpStyleGrid">${tiles}</div></section>`;
}
/* How it plays (football): tendencies and run/pass efficiency from the
   model's own play-by-play (profile.style, garbage time left out), ranked
   against every FBS team that has them. Descriptive only: nothing here feeds
   a rating or a pick. The scouting read under it is written from the same
   numbers. */
// Ranked among the teams in the power ratings (FBS), so "50th of N" uses the
// same field as the Rank tile: the profiles also carry a few FCS opponents,
// which read as "of 138" beside "#42 of 134". The team itself always stays in.
let _TM_FBS_STYLE=null;
function tmFbsStyleSource(name){
  const all=MATCHDAY_ENGINE_TEAM_PROFILES?.teams||{},rows=(typeof collegeRankingTable==='function'?collegeRankingTable()?.rankings:null)||[];
  if(!rows.length)return all;
  if(!_TM_FBS_STYLE||_TM_FBS_STYLE.all!==all||_TM_FBS_STYLE.rows!==rows){
    const names=new Set(rows.map(r=>r.name)),same=(a,b)=>typeof bbNameMatches==='function'&&bbNameMatches(a,b);
    _TM_FBS_STYLE={all,rows,src:Object.fromEntries(Object.entries(all).filter(([n])=>names.has(n)||rows.some(r=>same(r.name,n))))};
  }
  return name in _TM_FBS_STYLE.src||!(name in all)?_TM_FBS_STYLE.src:{..._TM_FBS_STYLE.src,[name]:all[name]};
}
function teamPlayStyleHTML(name,prof){
  const st=prof?.style;if(!st||st.early_down_pass_rate==null||st.rush_epa_adj==null||st.pass_epa_adj==null)return '';
  const src=tmFbsStyleSource(name);
  const rk=(k,high)=>tmScoutRank(src,name,p=>p?.style?.[k],high);
  const pc=v=>tmPct(Number(v)*100),ep=v=>tmNum(v,3,true);
  const most=r=>r?`${tmOrd(r.rank)} most of ${r.of}`:'',fewest=r=>r?`${tmOrd(r.rank)} fewest of ${r.of}`:'',of=r=>r?`${tmOrd(r.rank)} of ${r.of}`:'';
  const pass=rk('early_down_pass_rate',true),go=rk('fourth_down_go_rate',true),sy=rk('short_yardage_run_rate',true),boom=rk('explosive_rate',true);
  const run=rk('rush_epa_adj',true),air=rk('pass_epa_adj',true),dRun=rk('def_rush_epa_adj',false),dAir=rk('def_pass_epa_adj',false);
  const dBoom=rk('def_explosive_rate',false),dSack=rk('def_sack_rate',true);
  if(!pass||!run||!air||!dRun||!dAir)return '';
  // A tendency is ranked from whichever end is nearer: "3rd fewest", not "136th most".
  const near=(k,r)=>{if(!r)return '';const f=rk(k,false);return f&&f.rank<r.rank?fewest(f):most(r)};
  const tiles=tmTile('Early-down passing',`<span class="tmPct">${pc(st.early_down_pass_rate)}</span>`,near('early_down_pass_rate',pass))
    +tmTile('Goes for it on 4th',`<span class="tmPct">${pc(st.fourth_down_go_rate)}</span>`,go?`${st.fourth_down_tries} tries · ${near('fourth_down_go_rate',go)}`:'')
    +tmTile('Runs on 3rd/4th & short',`<span class="tmPct">${pc(st.short_yardage_run_rate)}</span>`,near('short_yardage_run_rate',sy))
    +tmTile('Explosive plays',`<span class="tmPct">${pc(st.explosive_rate)}</span>`,near('explosive_rate',boom))
    +tmTile('EPA per run',ep(st.rush_epa_adj),of(run))+tmTile('EPA per pass',ep(st.pass_epa_adj),of(air))
    +tmTile('EPA per run allowed',ep(st.def_rush_epa_adj),of(dRun))+tmTile('EPA per pass allowed',ep(st.def_pass_epa_adj),of(dAir));
  const fewPass=rk('early_down_pass_rate',false);
  const identity=pass.q<=.2?`Pass-first: throws on ${pc(st.early_down_pass_rate)} of early downs (${most(pass)}).`
    :fewPass&&fewPass.q<=.2?`Run-first: throws on only ${pc(st.early_down_pass_rate)} of early downs (${fewest(fewPass)}).`
    :`Balanced: throws on ${pc(st.early_down_pass_rate)} of early downs, near the middle of FBS.`;
  const strong=air.rank<=run.rank?['passing game',ep(st.pass_epa_adj),'pass',air,'run',ep(st.rush_epa_adj),run]:['run game',ep(st.rush_epa_adj),'run',run,'pass',ep(st.pass_epa_adj),air];
  const halves=`Its ${strong[0]} is the stronger half: ${strong[1]} EPA per ${strong[2]} (${of(strong[3])}), against ${strong[5]} per ${strong[4]} (${tmOrd(strong[6].rank)}).`;
  const fewBoom=rk('explosive_rate',false),fewGo=rk('fourth_down_go_rate',false);
  const bigLine=boom&&boom.q<=.25?`Hits big plays: ${pc(st.explosive_rate)} of its snaps go 10+ yards on the ground or 20+ in the air (${most(boom)}).`
    :fewBoom&&fewBoom.q<=.25?`Rarely hits big plays: ${pc(st.explosive_rate)} of its snaps go 10+ on the ground or 20+ in the air (${fewest(fewBoom)}).`:'';
  const goLine=go&&go.q<=.2?`Aggressive on 4th down: goes for it ${pc(st.fourth_down_go_rate)} of the time (${most(go)}).`
    :fewGo&&fewGo.q<=.2?`Conservative on 4th down: goes for it only ${pc(st.fourth_down_go_rate)} of the time (${fewest(fewGo)}).`:'';
  const defs=[['run',dRun,st.def_rush_epa_adj,'Stops the run'],['pass',dAir,st.def_pass_epa_adj,'Defends the pass']].sort((a,b)=>a[1].rank-b[1].rank);
  // Both halves of the defense always get a line, graded by rank, then big plays.
  const grade=(d,good,bad,mid)=>d[1].q<=.33?good:d[1].q>.67?bad:mid;
  const defLines=defs.map(d=>`${d[0]==='run'?grade(d,'Stops the run','Gives ground on the run','Run defense, mid-pack'):grade(d,'Defends the pass','Gives up yards through the air','Pass defense, mid-pack')}: ${ep(d[2])} EPA per ${d[0]} allowed (${of(d[1])}).`);
  const manyBoom=rk('def_explosive_rate',true);
  if(dBoom&&dBoom.q<=.25)defLines.push(`Limits big plays: ${pc(st.def_explosive_rate)} of opponent snaps go for 10+ on the ground or 20+ in the air (${fewest(dBoom)}).`);
  else if(manyBoom&&manyBoom.q<=.25)defLines.push(`Gives up big plays: ${pc(st.def_explosive_rate)} of opponent snaps go for 10+ on the ground or 20+ in the air (${most(manyBoom)}).`);
  else if(dSack&&dSack.q<=.25)defLines.push(`Gets after the quarterback: sacks on ${pc(st.def_sack_rate)} of opponent pass plays (${of(dSack)}).`);
  else if(dBoom)defLines.push(`Allows big plays on ${pc(st.def_explosive_rate)} of opponent snaps, about average (${near('def_explosive_rate',manyBoom)}).`);
  const weakD=defs[1],weakO=strong[6],weakOName=strong[4];
  const hurt=weakD[1].q>.5
    ?[`${weakD[0]==='run'?'Run':'Pass'} defense: ${ep(weakD[2])} EPA per ${weakD[0]} allowed (${of(weakD[1])}).`,`<b>Opponents' route:</b> ${weakD[0]==='run'?'run at it; this defense gives ground on the ground.':'throw on it; this pass defense gives up yards through the air.'}`]
    :[`No soft spot on defense: run ${tmOrd(dRun.rank)} and pass ${tmOrd(dAir.rank)} of ${dRun.of}, both in the top half.`];
  if(weakO.q>.5)hurt.push(`<b>Against its offense:</b> ${weakOName==='pass'?`crowd the line; its passing game ranks ${of(weakO)}.`:`drop into coverage; its run game ranks ${of(weakO)}.`}`);
  else hurt.push(`<b>Against its offense:</b> no half to sell out against; run ${tmOrd(run.rank)} and pass ${tmOrd(air.rank)}, both in the top half.`);
  const playLines=[identity,halves,bigLine,goLine].filter(Boolean);
  if(playLines.length<3&&sy&&st.short_yardage_run_rate!=null)playLines.push(`On 3rd or 4th and short it runs ${pc(st.short_yardage_run_rate)} of the time (${near('short_yardage_run_rate',sy)}).`);
  // Tempo: the engine's count of offensive snaps, ranked from the nearer end.
  const fast=prof.snaps_per_game!=null?tmScoutRank(src,name,p=>p?.snaps_per_game,true):null,slow=fast&&tmScoutRank(src,name,p=>p?.snaps_per_game,false);
  const tempo=fast?`${tmNum(prof.snaps_per_game)} snaps a game (${slow&&slow.rank<fast.rank?`${tmOrd(slow.rank)} fewest`:`${tmOrd(fast.rank)} most`} of ${fast.of}) · `:'';
  return `<section class="rsBlock rsSpan12"><div class="rsTop"><h3 class="rsTitle">Play style</h3><span class="rsAside">${tempo}${Number(st.games)} games</span></div><div class="tpStatGrid tpStyleGrid">${tiles}</div></section>`
    +tmScoutSection(tmScoutCard('How it plays',playLines)+tmScoutCard('How it defends',defLines)+tmScoutCard('Where it can be hurt',hurt),run.of);
}
function teamStyleHTML(name,ranks,factorsRanked){
  const prof=teamsProfile(name)||{};const rk=k=>ranks?.[k]?` <small class="tmRank">${tmOrd(ranks[k])}</small>`:'';
  if(currentSportKey()==='ncaaf'&&prof.ppa_adj!=null){
    return `<section class="rsBlock rsSpan12"><div class="rsTop"><h3 class="rsTitle">Efficiency, opponent-adjusted</h3></div><div class="tpStatGrid">${
      tmTile('EPA per play',tmNum(prof.ppa_adj,3,true),'offense')+tmTile('EPA allowed per play',tmNum(prof.def_ppa_allowed_adj,3,true),'defense')
      +tmTile('Success rate',`<span class="tmPct">${tmPct((prof.success_rate_adj||0)*100)}</span>`,'offense')+tmTile('Success rate allowed',`<span class="tmPct">${tmPct((prof.def_success_rate_allowed_adj||0)*100)}</span>`,'defense')}</div></section>`+teamPlayStyleHTML(name,prof);
  }
  if(currentSportKey()==='ncaam'&&prof.efg!=null){
    const cell=k=>`<span class="tmPct">${tmPct((prof[k]||0)*100)}</span>${rk(k)}`;
    return `<section class="rsBlock rsSpan12"><div class="rsTop"><h3 class="rsTitle">Four factors</h3><span class="rsAside">${prof.games?`${Number(prof.games)} games`:''}</span></div>
      <div class="teamTableWrap"><table class="pollTable teamFactors"><thead><tr><th></th><th>Shooting (eFG%)</th><th>Turnover rate</th><th>Off. rebound rate</th><th>Free-throw rate</th></tr></thead><tbody>
      <tr><td>Offense</td><td>${cell('efg')}</td><td>${cell('tov_rate')}</td><td>${cell('orb_rate')}</td><td>${cell('ft_rate')}</td></tr>
      <tr><td>Defense</td><td>${cell('def_efg')}</td><td>${cell('def_tov_rate')}</td><td>${cell('def_orb_rate')}</td><td>${cell('def_ft_rate')}</td></tr></tbody></table></div></section>`+teamPlayStyleHoopsHTML(name,prof)+teamScoutHoopsHTML(name,prof,ranks,factorsRanked);
  }
  return '';
}
function teamTourneyHTML(t,asOf){
  if(!t||t.make_field==null)return '';
  const g=v=>v==null?'—':`<span class="tmPct">${tmChance(v)}</span>`;
  return `<section class="rsBlock rsSpan12"><div class="rsTop"><h3 class="rsTitle">Tournament odds</h3><span class="rsAside">${asOf?`bracketology as of ${esc(asOf)}`:'bracketology'}</span></div><div class="tpStatGrid">${
    tmTile('Make the field',g(t.make_field),'at-large or automatic bid')+tmTile('Likeliest seed',t.seed?String(t.seed[0]):'—',t.seed?`${tmChance(t.seed[1])} chance`:'')
    +tmTile('Sweet 16',g(t.S16))+tmTile('Final Four',g(t.F4))+tmTile('Title',g(t.champion))}</div>
    <p class="tpWhyNote"><button type="button" class="teamLink" onclick="setView('bracket')">See the projected bracket</button></p></section>`;
}
function teamPastHTML(p,label){
  if(!p)return '';
  // Each game is [date, home, opponent, for, against, postseason].
  const rows=(p.last||[]).map(([date,home,opp,f,a,post])=>{const won=f>a;return `<div class="tpRecentRow"><i class="tpDot ${won?'W':'L'}">${won?'W':'L'}</i>${tmOpp(home||post?'vs':'at',opp)}<b>${f}–${a}</b><span class="tpFaint">${esc(date?tmDay(date):'')}</span></div>`}).join('');
  return `<section class="rsBlock rsSpan12"><div class="rsTop"><h3 class="rsTitle">${p.post?'Postseason':'How it ended'}</h3></div>
    <div class="teamPast"><div class="tpStatGrid">${tmTile('Record',`${p.wins}–${p.n-p.wins}`,`${p.n} games`)+tmTile('Points per game',tmNum(p.scored),`allowed ${tmNum(p.allowed)}`)
      +tmTile('Average margin',tmNum(p.scored-p.allowed,1,true),'per game')+tmTile('Longest win streak',String(p.streak),'games')}</div><div class="teamPastGames">${rows}</div></div></section>`;
}
/* Program history: the program's record in public facts (team_history_<sport>.json,
   built by build_team_history.py from Wikipedia's list pages). Tiles for the
   counts, then the milestones, newest first. A team shows only what it has:
   a tile at zero is left out, and a team with no record has no block. */
const TEAM_HISTORY={};
function teamsHistory(){
  const key=currentSportKey(),have=TEAM_HISTORY[key];
  if(have&&have!=='loading')return have;
  if(!have&&key){
    TEAM_HISTORY[key]='loading';
    fetch(`team_history_${key}.json`,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(j=>{
      TEAM_HISTORY[key]=j&&j.teams?j:{teams:{}};
      if(VIEW==='teams'&&TEAM_SLUG&&currentSportKey()===key){renderTeams();stampView('teams')}
    });
  }
  return null;
}
const tmPlural=(n,one,many)=>`${n} ${n===1?one:many}`;
// A milestone: the year, what happened, and (for a title game) the opponent and score.
const tmMile=(year,what,opp='',score='')=>({year,html:`<div class="tpMile"><b class="tpMileYr">${year}</b><span class="tpMileWhat">${what}${opp?` ${opp}`:''}</span>${score?`<b class="tpMileScore">${esc(score)}</b>`:''}</div>`});
function teamHistoryHoops(h){
  const t=h.tourney||{},f4=(h.final4_years||[]).length||t.final4||0,titles=(h.title_years||[]).length||t.titles||0;
  const last=a=>a&&a.length?Math.max(...a):null;
  const tiles=[
    t.bids?tmTile('NCAA tournaments',String(t.bids),t.first_bid?`first in ${t.first_bid}`:''):'',
    t.last_bid?tmTile('Last tournament',String(t.last_bid),t.last_win?`last win ${t.last_win}`:'no wins yet'):'',
    t.sweet16?tmTile('Sweet 16s',String(t.sweet16),t.elite8?tmPlural(t.elite8,'Elite Eight','Elite Eights'):''):'',
    f4?tmTile('Final Fours',String(f4),last(h.final4_years)?`last in ${last(h.final4_years)}`:''):'',
    titles?tmTile('National titles',`<span class="tmPct">${titles}</span>`,last(h.title_years)?`last in ${last(h.title_years)}`:''):'',
  ];
  const games=new Map((h.title_games||[]).map(g=>[g.year,g]));
  const miles=[];
  for(const g of games.values()){
    const [a,b]=String(g.score||'').split(/[–-]/),score=a&&b?(g.won?`${a.trim()}–${b.trim()}`:`${b.trim()}–${a.trim()}`):g.score;
    miles.push(tmMile(g.year,g.won?'<em class="tpMileWin">National champion</em>':'Title game',tmOpp('vs',g.opponent),score?`${g.won?'W':'L'} ${score}`:''));
  }
  for(const y of h.final4_years||[])if(!games.has(y))miles.push(tmMile(y,'Final Four'));
  return {tiles,miles};
}
function teamHistoryFootball(h){
  const titles=h.poll_titles||[],heis=h.heisman||[],b=h.bowls,p=h.playoff;
  const last=a=>a.length?Math.max(...a.map(x=>x.year)):null;
  const tiles=[
    titles.length?tmTile('National titles',`<span class="tmPct">${titles.length}</span>`,`since 1936, last in ${last(titles)}`):'',
    p&&p.apps?tmTile('Playoff appearances',String(p.apps),`${p.wins}–${p.losses}${p.titles?` · ${tmPlural(p.titles,'title','titles')}`:''}`):'',
    b&&b.games?tmTile('Bowl record',`${b.wins}–${b.losses}${b.ties?`–${b.ties}`:''}`,tmPlural(b.games,'bowl game','bowl games')):'',
    b&&b.last_season?tmTile('Last bowl',String(b.last_season),`${b.last_game?`${esc(String(b.last_game).replace(/^\d{4}\s+/,''))} · `:''}${b.last_win?`last win ${b.last_win}`:'no bowl wins yet'}`):'',
    heis.length?tmTile('Heisman winners',String(heis.length),`last ${esc(heis.slice().sort((x,y)=>y.year-x.year)[0].name)}`):'',
  ];
  const miles=[];
  for(const t of titles)miles.push(tmMile(t.year,`<em class="tpMileWin">National champion</em>${t.poll?` <span class="tpFaint">${esc(t.poll)}</span>`:''}`));
  for(const x of heis)miles.push(tmMile(x.year,`Heisman Trophy: <span class="tpMileName">${esc(x.name)}</span> <span class="tpFaint">${esc(x.position||'')}</span>`));
  return {tiles,miles};
}
function teamProgramHistoryHTML(name){
  const src=teamsHistory(),h=src?.teams?.[name];
  if(!h)return '';
  const {tiles,miles}=currentSportKey()==='ncaam'?teamHistoryHoops(h):teamHistoryFootball(h);
  const have=tiles.filter(Boolean);
  // The written history: Matchday's own words on who the program is. It
  // always runs as one full-width paragraph, never in columns.
  const paras=String(h.story||'').split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
  const story=paras.length?`<div class="tpStory"><p>${esc(paras.join(' '))}</p></div>`:'';
  if(!have.length&&!miles.length&&!story)return '';
  miles.sort((a,b)=>b.year-a.year);
  const SHOW=12,head=miles.slice(0,SHOW),rest=miles.slice(SHOW);
  const list=miles.length?`<div class="tpMiles${miles.length<4?' tpMilesOne':''}">${head.map(m=>m.html).join('')}</div>${rest.length?`<details class="tpMilesMore"><summary>${tmPlural(rest.length,'earlier milestone','earlier milestones')}</summary><div class="tpMiles">${rest.map(m=>m.html).join('')}</div></details>`:''}`:'';
  return `<section class="rsBlock rsSpan12 tpHistory">${story}${have.length?`<div class="tpStatGrid tpHistTiles">${have.join('')}</div>`:''}${list?`<div class="rsTop tpMilesTop"><h3 class="rsTitle">Milestones</h3><span class="rsAside">${tmPlural(miles.length,'entry','entries')}</span></div>${list}`:''}</section>`;
}
function teamExplainHTML(name,row,total){
  const rating=Number(row.rating)||0,average=currentSportKey()==='ncaam'?'an average Division I team':'an average FBS team';
  const paras=[
    `A rating of ${tmNum(row.rating,2)} means ${esc(name)} would be expected to ${rating>=0?'beat':'lose to'} ${average} by about ${Math.abs(rating).toFixed(0)} points on a neutral field. ${tmLesson('rating','What a rating is')}`,
    row.sos!=null?`Its opponents so far average a rating of ${tmNum(row.sos,2)}. ${tmLesson('sos','Why schedule matters')}`:'',
    row.adj_o!=null?`Against an average opponent it would be expected to score about ${tmNum(row.adj_o)} points and allow about ${tmNum(row.adj_d)}.`:'',
    Number(row.preseason_rank)>0?`Its first preseason rank was ${tmOrd(row.preseason_rank)} of ${total}. ${tmLesson('preseason','How preseason ratings are built')}`:'',
    `A dash under Matchday means no forecast was made before the game. A game that missed the pick lock shows the last forecast published before it started, and does not count in the scorecard. A dash under Market means there was no pregame price we could verify.`,
    `A win chance is how often a team would win the same game played many times. ${tmLesson('probability','Reading a win probability')}`,
    `In the schedule, Matchday is the model's chance for this team: the pick locked before kickoff, or the current read for a game ahead. Market is the sportsbook price as a chance${currentSportKey()==='ncaam'?': the one saved with the pick, or the pregame line from CollegeBasketballData when none was saved. Some neutral-site games stay blank because that source can mix up the two teams':''}. A dash means no pick or no price.`,
    currentSportKey()==='ncaam'?`Four-factor ranks run from 1st, the best in Division I: the lowest turnover rate on offense, the most turnovers forced on defense. ${tmLesson('basketball','The four factors explained')}`
      :`Efficiency is expected points added per play and the share of plays that succeed, adjusted for the opponents faced. ${tmLesson('efficiency','Efficiency explained')}`,
    currentSportKey()==='ncaam'?`Program history counts NCAA tournament appearances and results; a Final Four or title the NCAA later vacated may still be listed. Records are compiled from Wikipedia's list pages (CC BY-SA), facts only. The written history above the numbers is Matchday's own, drawn from each program's Wikipedia article and public school history.`
      :`Program history counts national titles in the poll era (since 1936) as Wikipedia's list credits them, with the poll that named each one, plus Heisman winners, bowl games and College Football Playoff appearances. Records are compiled from Wikipedia's list pages (CC BY-SA), facts only. The written history above the numbers is Matchday's own, drawn from each program's Wikipedia article and public school history.`,
    currentSportKey()==='ncaam'?`The scouting read is written from these numbers. Matchday has no play-type data, so it describes how the team wins and loses possessions, not its schemes.`
      :teamsProfile(name)?.style?`Play style counts the model's own play-by-play, leaving out garbage time (a lead of 28 or more in the 1st quarter, 24 in the 2nd, 21 in the 3rd, 16 in the 4th). Early downs are 1st and 2nd. Short yardage is 3rd or 4th and 2 or less. Going for it on 4th is a run or pass, against a punt or field-goal try. An explosive play is a run of 10 or more yards or a pass of 20 or more. The feed files quarterback scrambles as runs. EPA per run and per pass are adjusted for the opponents faced, like the efficiency numbers. Ranks are among FBS teams with at least four games.`:'',
  ].filter(Boolean);
  return `<details class="scMethod teamExplain"><summary>Methodology <span aria-hidden="true">ⓘ</span></summary><div class="teamExplainBody">${paras.map(p=>`<p>${p}</p>`).join('')}</div></details>`;
}
function teamPageHTML(row,table){
  const name=row.name,total=(table.rankings||[]).length,ex=teamsExtras(),data=ex?.teams?.[name]||{},ranks=data.ranks||{};
  const p=computeTeamProfile(name);
  const m=Number(row.movement),moved=Number.isFinite(m)&&m?`${m>0?'up':'down'} ${Math.abs(m)} this week`:'';
  const pld=(Number(p.w)||0)+(Number(p.l)||0),winRate=pld?`${((Number(p.w)||0)/pld*100).toFixed(1)}% won`:'';
  const tiles=tmTile('Power rating',tmNum(row.rating,2),row.published_on||table.published_on?`edition ${esc(table.published_on||'')}`:'')
    +tmTile('Rank',`#${row.rank}`,`of ${total}${moved?` · ${moved}`:''}`)
    +tmTile('Record',esc(teamCurrentRecord(row)||'—'),winRate)
    +tmTile('Schedule',tmNum(row.sos,2),ranks.sos?`${tmOrd(ranks.sos)} toughest`:'strength of schedule')
    +tmTile('Offense vs average',tmNum(row.adj_o),ranks.adj_o?tmOrd(ranks.adj_o):'points scored vs average')
    +tmTile('Defense vs average',tmNum(row.adj_d),ranks.adj_d?tmOrd(ranks.adj_d):'points allowed vs average');
  const chart=ex?teamHistoryHTML(name,data.history):'<div class="teamLoading">Loading the rating line…</div>';
  // This week and form sit side by side in one block, and the chart gets a
  // full-width block of its own: beside the chart, the week's few lines left
  // a column 40% empty.
  const why=typeof ratingWhyHTML==='function'?ratingWhyHTML(row,table):'',games=teamGamesRows(name),form=teamFormHTML(name,games.results);
  // The two columns are one table: every week line and every form strip is the
  // same row height, so the week list takes exactly as many earlier finals as
  // it needs to match the form strips and both columns end on the same line.
  const weekMs=(typeof ratingWeekGames==='function'?ratingWeekGames(name,table):[]).map(g=>Date.parse(g.played_on)).filter(Number.isFinite);
  const earlierNeed=why&&form?Math.max(0,(form.match(/tpFormRow/g)||[]).length-(why.match(/tpRecentRow/g)||[]).length):0;
  const earlier=games.results.filter(r=>Number.isFinite(r.ms)&&!weekMs.some(ms=>Math.abs(ms-r.ms)<3*86400e3)).slice(0,earlierNeed).map(r=>{
    const home=r.home===name,mine=home?r.home_score:r.away_score,theirs=home?r.away_score:r.home_score,won=r.winner===name,opp=home?r.away:r.home;
    return {ms:r.ms,html:`<div class="tpRecentRow"><i class="tpDot ${won?'W':'L'}">${won?'W':'L'}</i><span class="tmOpp">${teamMark(opp,'tmOppMark')}<span>${home||r.neutral?'vs':'@'} ${esc(opp)}</span></span><b>${Math.round(mine)}-${Math.round(theirs)}</b><span class="tpFaint">${esc(tmDay(new Date(r.ms).toISOString()))} · ${r.model!=null?`model ${ratingChancePct(r.model)}`:'no pick'}</span></div>`};
  });
  const whyAll=earlier.length?ratingWhyHTML(row,table,earlier):why;
  const nowRow=(why||form?`<section class="rsBlock rsSpan12 teamWeek"><div class="teamWeekGrid${why&&form?'':' teamWeekOne'}">${why?`<div>${whyAll}</div>`:''}${form?`<div class="teamWeekForm">${form}</div>`:''}</div></section>`:'')
    +(chart?`<section class="rsBlock rsSpan12"><div class="rsTop"><h3 class="rsTitle">Rating this season</h3></div>${chart}</section>`:'');
  const part=(num,label,body)=>body?`<div class="rsPart"><h2 class="rsPartHead">${label}</h2>${body}</div>`:'';
  const parts=[
    ['Rating',`${teamNextHTML(name,games.upcoming[0])}<div class="tpStatGrid teamStats">${tiles}</div>${nowRow}${currentSportKey()==='ncaam'?teamTourneyHTML(data.tourney,ex?.tourney_as_of):''}`],
    ['Games',teamGamesHTML(name,games)],
    ['Style of play',teamStyleHTML(name,ranks,ex?.factors_ranked)],
    [`Last season${ex?.past_label?`, ${esc(ex.past_label)}`:''}`,teamPastHTML(data.past,ex?.past_label)],
    ['Program history',teamProgramHistoryHTML(name)],
  ].filter(x=>x[1]);
  // The address is pushed after this paints, so an in-app arrival is known by
  // the flag openTeamPage sets, a back/forward one by the entry's own count.
  const back=TEAM_FROM_APP||(history.state?.i||0)>0?'Back':'All teams';
  const conf=row.conference?`${esc(row.conference)} · `:'';
  const page=TEAM_PAGE_PATHS[currentSportKey()]?`/${TEAM_PAGE_PATHS[currentSportKey()]}/teams/${teamPageSlug(name)}/`:'';
  return `<div class="teamNav"><button type="button" class="rsFilterChip teamBack" onclick="teamBack()"><span aria-hidden="true">←</span> ${back}</button>${teamFollowHTML(name)}</div>
    <div class="vhead pageHead teamHead" style="--c:${(teamColors(name)||{bg:'#2f3b4c'}).bg}"><span class="teamHeadName">${esc(name)}</span><span class="teamHeadLetters" aria-hidden="true">${esc(teamLetters(name))}</span><small class="pageTag">${conf}${esc(teamSeasonLabel(table.season))} team rating</small></div>
    <section class="collegeResearch teamPage">${parts.map((x,i)=>part(String(i+1).padStart(2,'0'),x[0],x[1])).join('')}
    ${teamExplainHTML(name,row,total)}
    ${page?`<p class="teamFoot">This team also has a page of its own for sharing: <a class="tpPageLink" href="${page}">${esc(name)} <span aria-hidden="true">→</span></a></p>`:''}</section>`;
}
// Follow, and how many fans the team has (Build 1229J, owner's pick B: the row
// above the banner). The server sends only teams with ten fans or more.
let TEAM_FANS=null,TEAM_FANS_AT=0,TEAM_FANS_BUSY=false;
const TEAM_FANS_MS=900000;
function teamFansText(name){const n=Number(TEAM_FANS?.[String(name).toLowerCase()])||0;return n?`<b>${n.toLocaleString('en-US')}</b> fans`:''}
function teamFollowHTML(name){
  const on=isFollowingTeam(name),fans=teamFansText(name);
  return `<div class="teamFollowRow"><span class="teamFans" data-team="${esc(name)}"${fans?'':' hidden'}>${fans}</span><button type="button" class="teamFollow${on?' on':''}" aria-pressed="${on}" aria-label="${esc('Follow '+name)}" data-team="${esc(name)}" onclick="teamFollowToggle(this.dataset.team)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.7l6.2-.9z"/></svg>${on?'Following':'Follow'}</button></div>`;
}
function teamFollowToggle(name){
  toggleFavoriteTeam(name);
  const row=document.querySelector('#view-teams .teamFollowRow');if(!row)return;
  row.outerHTML=teamFollowHTML(name);document.querySelector('#view-teams .teamFollow')?.focus({preventScroll:true});
}
async function teamFansLoad(){
  if(TEAM_FANS_BUSY||!LEADERBOARD_URL||Date.now()-TEAM_FANS_AT<TEAM_FANS_MS)return;
  TEAM_FANS_BUSY=true;
  try{const d=await fetch(`${LEADERBOARD_URL}?action=team-fans`).then(r=>r.json());if(d?.ok)TEAM_FANS=d.teams||{}}catch(e){}
  // A failed read waits as long as a good one: a count is never worth a retry storm.
  TEAM_FANS_AT=Date.now();TEAM_FANS_BUSY=false;
  const el=document.querySelector('#view-teams .teamFans');
  if(el){el.innerHTML=teamFansText(el.dataset.team);el.hidden=!el.innerHTML}
}
function renderTeams(){
  const host=document.getElementById('view-teams');if(!host)return;
  const table=teamsTable();
  let row=null;
  if(TEAM_SLUG){
    row=(table?.rankings||[]).find(r=>teamPageSlug(r.name)===TEAM_SLUG)||null;
    // A team of the other sport (the sport was switched) falls back to the list.
    if(!row){TEAM_SLUG='';queueViewLocation('teams','replace')}
  }
  host.innerHTML=row?teamPageHTML(row,table):teamsListHTML(table);
  if(!row)teamsApplyFilter();else if(VIEW==='teams')teamFansLoad();
  // Built ahead from another page, it must not rename the tab.
  if(VIEW==='teams')try{document.title=teamDocTitle()}catch(e){}
}
// Shared links and bookmarks name the team (or say Teams), not the home page.
function teamDocTitle(){
  const own=entryTitle('teams');if(own)return own;
  const row=TEAM_SLUG&&(teamsTable()?.rankings||[]).find(r=>teamPageSlug(r.name)===TEAM_SLUG);
  const sport={ncaaf:'College Football',ncaam:'College Basketball'}[currentSportKey()]||'College';
  return row?`${row.name} · Matchday Terminal`:`${sport} Teams · Matchday Terminal`;
}
// Built ahead from another page, it also fetches the team details, so the first
// team opened is not drawn once without them and then again with them.
VIEW_RENDERERS.teams=()=>{renderTeams();if(VIEW!=='teams')teamsExtras()};
