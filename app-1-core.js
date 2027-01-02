// Temporarily paused; keep the editorial code and drafts ready to restore.
window.MATCHDAY_REACTIONS_ENABLED=false;
// The Lounge is open to everyone (owner, 2026-12-22). False closes the tab, the
// view and its address.
window.MATCHDAY_LOUNGE_ENABLED=true;
const viewOpen=v=>(v!=='reactions'||window.MATCHDAY_REACTIONS_ENABLED)&&(v!=='lounge'||window.MATCHDAY_LOUNGE_ENABLED)&&(v!=='watch'||window.MATCHDAY_LOUNGE_ENABLED);

// Read before anything below saves a setting: was this browser here before?
const BEEN_HERE=(()=>{try{return !!(localStorage.getItem('matchday.lastVisit')||localStorage.getItem('matchday.handle'))}catch(e){return false}})();
const $=s=>document.querySelector(s);let DATA={matches:[],news:[],standings:[]},BYID={},VIEW='matches',LAST_OK=false,LAST_ERROR='',LOAD_TIMER=null,NEWS_FILTER='all';
const CAROUSELS={};
function prefersReducedMotion(){return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}
// Small rotating carousel used by the welcome preview and the insight panel's
// "In focus" match -- cycles a fade-transitioned item every `intervalMs`,
// pauses on hover, and never auto-rotates for prefers-reduced-motion users
// (a single static item is shown instead, not a softened animation).
function runCarousel(key,items,host,renderFn,intervalMs){
  if(!host)return;
  const prev=CAROUSELS[key];if(prev&&prev.timer)clearInterval(prev.timer);
  if(!items||items.length<2){delete CAROUSELS[key];return}
  const st=CAROUSELS[key]={idx:0,items,renderFn,timer:null};
  st.advance=()=>{
    const s=CAROUSELS[key];if(!s)return;
    s.idx=(s.idx+1)%s.items.length;
    host.classList.remove('carouselFade');void host.offsetWidth;
    host.innerHTML=s.renderFn(s.items[s.idx]);
    host.classList.add('carouselFade');
  };
  if(!prefersReducedMotion())st.timer=setInterval(st.advance,intervalMs);
  if(!host.dataset.carouselBound){
    host.addEventListener('mouseenter',()=>{const s=CAROUSELS[key];if(s&&s.timer){clearInterval(s.timer);s.timer=null}});
    host.addEventListener('mouseleave',()=>{const s=CAROUSELS[key];if(s&&!s.timer&&s.items.length>1&&!prefersReducedMotion())s.timer=setInterval(s.advance,intervalMs)});
    host.dataset.carouselBound='1';
  }
}
const DEFAULT_SETTINGS={accent:'lime',density:'normal',panel:'glass',defaultView:'home',refresh:900,showFinished:false,showDetails:false,favoriteTeam:'',favoriteTeams:[],alertsToday:true,alertsFinal:true,alertsRank:true,alertsPicks:true,alertsReplies:true,alertsBadges:true,alertsIdeas:true,alertsWeek:true,censor:true};
let SETTINGS={...DEFAULT_SETTINGS};try{SETTINGS={...DEFAULT_SETTINGS,...JSON.parse(localStorage.getItem('matchday.settings')||'{}')}}catch(e){}
// Lime (the logo colour) replaced green as the default accent; green now means
// a good result. Saved settings still on the old default move to lime once.
if(SETTINGS.accent==='green'&&SETTINGS.accentV!==2)SETTINGS.accent='lime';SETTINGS.accentV=2;
// Refresh cadence is product-controlled so visitors cannot accidentally create
// excessive polling or make the dashboard feel stale.
SETTINGS.refresh=900;
let LANG='';try{LANG=localStorage.getItem('matchday.lang')||''}catch(e){}
function translateUiText(source,dict){
  if(!LANG||!dict||!source)return source;
  if(dict[source])return dict[source];
  // Generated UI commonly combines a stable phrase with a number or timestamp.
  // Translate those known fragments without touching provider-owned content.
  return i18nFragmentKeys(dict).reduce((out,key)=>out.split(key).join(dict[key]),source);
}
// Sorting the whole dictionary used to happen once per text node, inside the
// walk below -- thousands of sorts per tab switch for a translated page.
const I18N_FRAGMENT_KEYS=new WeakMap();
function i18nFragmentKeys(dict){
  let keys=I18N_FRAGMENT_KEYS.get(dict);
  if(!keys){keys=Object.keys(dict).filter(key=>key.length>2).sort((a,b)=>b.length-a.length);I18N_FRAGMENT_KEYS.set(dict,keys)}
  return keys;
}
// True once any text node has been rewritten to another language, so a switch
// back to English still restores them. Until then an English page (nearly
// every visit) has nothing to translate or restore.
let I18N_APPLIED=false;
function applyStaticI18n(){
  const dict=(LANG&&window.MD_I18N&&MD_I18N[LANG])||{};
  document.querySelectorAll('.navbtn .lbl,.subtab .lbl,.navExternal .lbl').forEach(el=>{const en=el.getAttribute('data-en')||el.textContent.trim();if(el.getAttribute('data-en')!==en)el.setAttribute('data-en',en);const label=dict[en]||en;if(el.textContent!==label)el.textContent=label;});
  // Rewriting an unchanged label still replaces its text node and dirties layout.
  if(document.documentElement.lang!==(LANG||'en'))document.documentElement.lang=LANG||'en';
  // This walk visited every text node in the document -- every hidden view
  // included -- with a closest() lookup each, on every tab switch: ~60% of
  // a switch's script time while doing nothing at all in English.
  if(!LANG&&!I18N_APPLIED)return;
  // Hidden views are skipped: renderCurrent() rebuilds a view when it is
  // shown and calls this again, so none is ever displayed untranslated.
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode(node){
    if(node.nodeType!==1)return NodeFilter.FILTER_ACCEPT;
    if(node.tagName==='SCRIPT'||node.tagName==='STYLE'||(node.classList.contains('view')&&(node.style.display==='none'||node.classList.contains('viewParked'))))return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_SKIP;
  }});
  let node;
  while((node=walker.nextNode())){
    if(node.parentElement?.closest('.navbtn,.navExternal,.nhead,.ndesc,.teamName,.modalName,.ins-match'))continue;
    const raw=node.nodeValue||'',trimmed=raw.trim();if(!trimmed)continue;
    const en=node.__matchdayEnglish||trimmed;node.__matchdayEnglish=en;
    const translated=translateUiText(en,dict);
    if(translated!==trimmed){node.nodeValue=raw.replace(trimmed,translated);if(LANG)I18N_APPLIED=true}
  }
  if(!LANG)I18N_APPLIED=false;
}
function t(s){if(!LANG||!window.MD_I18N||!MD_I18N[LANG])return s;return translateUiText(s,MD_I18N[LANG]);}
function setLang(v){LANG=v;try{localStorage.setItem('matchday.lang',v)}catch(e){};renderStrip();renderCurrent();renderInsight&&renderInsight();applyStaticI18n();renderAlerts();}
// Every board is a single sport's. A stored selection from before the merged
// "All college" board was removed (or from a sport we no longer publish) names
// a file nothing would load, so it is migrated to the default rather than left
// to fail: an empty DATA_FILE has no meaning now.
const DEFAULT_SPORT_FILE='data_ncaaf.json';
let DATA_FILE=DEFAULT_SPORT_FILE;try{const saved=localStorage.getItem('matchday.sport')||'';DATA_FILE=/^data_(ncaaf|ncaam)\.json$/i.test(saved)?saved:DEFAULT_SPORT_FILE;if(DATA_FILE!==saved)localStorage.setItem('matchday.sport',DATA_FILE)}catch(e){}
const SPORT_LABELS={ncaaf:'College Football',ncaam:"Men's College Basketball"};
// The only sports Matchday covers.
const ALL_SPORT_KEYS=['ncaaf','ncaam'];
const TWO_WAY_COMPETITIONS=new Set(ALL_SPORT_KEYS);
const FIXTURE_PAGE_SIZE=40;
// The model board used to render every pick in one scroll (1,300+ rows on a
// full slate). Same pager the fixture list already uses, smaller page: a pick
// row is denser reading than a match card.
let MATCH_VISIBLE=FIXTURE_PAGE_SIZE,RESULT_VISIBLE=FIXTURE_PAGE_SIZE,RESULT_QUERY='';
// Providers can keep the season that just ended until the next schedule
// opens. Keep its games in Results, but never label its table or bracket as
// the new season's live competition state.
function competitionSeasonCutoff(comp,now=new Date()){
  const key=String(comp||'').toUpperCase(),year=now.getUTCFullYear();
  const startYear=now.getUTCMonth()>=6?year:year-1;
  return new Date(Date.UTC(startYear,6,1));
}
function stripPastSeasonCompetitionViews(payload,now=new Date()){
  if(!payload)return payload;
  if(payload.season_context?.position_views_current===true)return payload;
  const key=String(payload.comp_key||'').toUpperCase(),cutoff=competitionSeasonCutoff(key,now);
  const matches=Array.isArray(payload.matches)?payload.matches:[];
  const currentResult=matches.some(m=>{
    const when=new Date(m?.kickoff||0);
    return ['FINISHED','LIVE'].includes(String(m?.status||'').toUpperCase())&&!Number.isNaN(+when)&&when>=cutoff;
  });
  const future=matches.some(m=>String(m?.status||'').toUpperCase()==='UPCOMING'&&new Date(m?.kickoff||0)>now);
  if(currentResult)return payload;
  const teams=(payload.standings||[]).flatMap(group=>group?.teams||[]);
  const cleanPreseasonTable=future&&teams.length&&teams.every(team=>team?.pld==null||Number(team.pld)===0);
  const currentProjection=payload.season_context?.projection_current===true;
  if(currentProjection){
    payload.standings=(payload.standings||[]).filter(group=>/projection/i.test(String(group?.group||'')));
  }else if(!cleanPreseasonTable){
    payload.standings=[];
  }
  if(!currentProjection)payload.bracket=[];
  if(!currentProjection)payload.bracketology=null;
  payload.third_race=[];
  payload.advancement=[];
  payload._season_views_suppressed=true;
  return payload;
}

// ---- per-sport sidebar (data-driven, follows the SELECTION) ---------------
// Each sport declares exactly which views exist for it, in order.
const NAV_DEF={
  // Matchday covers college football and men's college basketball only. Every
  // profile exposes the same destinations. The established route keys remain
  // in place so saved preferences and bookmarks continue to work.
  college:           ['home','reactions','matches','pending','groups','teams','standings','results','news','learn','score','bracket','talk','lounge','watch','community','players','profile','workshop'].filter(viewOpen),
  college_basketball:['home','reactions','matches','pending','groups','teams','standings','results','news','learn','score','bracket','talk','lounge','watch','community','players','profile','workshop'].filter(viewOpen)
};
// The only views that exist after the college pivot. A stored defaultView or a
// bookmarked hash can still name a removed one (Customize let people save
// 'news' or 'updates' for years), so every entry point clamps through this
// rather than trusting what it was handed and rendering into a null host.
const VIEWS=new Set(['home','reactions','matches','pending','results','groups','teams','standings','bracket','score','news','learn','talk','lounge','watch','community','players','profile','workshop'].filter(viewOpen));
const VIEW_ALIASES={games:'matches',rankings:'groups',research:'news',fans:'players',roadmap:'workshop'};
function safeView(v){v=VIEW_ALIASES[v]||v;return VIEWS.has(v)?v:'home';}
// Every team, game, lesson and debate has an address of its own that serves this
// app with its text already on the page (pipeline/build_static_pages.py). The
// address stands for a ?view=; one with no tab of its own shows as 'page'.
const ENTRY=window.MATCHDAY_ENTRY||null;
if(ENTRY&&document.getElementById('view-page'))VIEWS.add('page');
function pageParams(){
  const params=new URLSearchParams(location.search);
  if(ENTRY&&location.pathname===ENTRY.path&&!params.has('view'))new URLSearchParams(ENTRY.search).forEach((v,k)=>{if(!params.has(k))params.set(k,v)});
  return params;
}
// The Watch Party (app-watch.js) is always about one game, named in its address:
// ?view=watch&game=<the game's id>. The id says which sport it is.
var WATCH_GAME='';
const watchSport=id=>({cfbd:'ncaaf',cbbd:'ncaam'})[(/^(cfbd|cbbd)-\d{1,11}$/.exec(String(id||''))||[])[1]]||'';
function setWatchGame(id){id=watchSport(id)?String(id):'';if(id===WATCH_GAME)return;WATCH_GAME=id;if(typeof VIEW_STAMPS!=='undefined')delete VIEW_STAMPS.watch}
// The page keeps the title it was found under while it is the one on screen.
function entryTitle(v){
  if(!ENTRY)return '';
  const p=new URLSearchParams(ENTRY.search),sport=p.get('sport');
  return safeView(p.get('view'))===v&&(!sport||sport===currentSportKey())&&(v!=='teams'||(p.get('team')||'')===(window.TEAM_SLUG||''))?ENTRY.title:'';
}
const SPORT_KIND={ncaaf:'college',ncaam:'college_basketball'};
function currentSportKey(){const m=(DATA_FILE||'').match(/data_(\w+)\.json/);return m?m[1]:'';}
function navProfile(){return SPORT_KIND[currentSportKey()]||'college';}
const NAV_LABELS={college:{home:'Home',matches:'Games',groups:'Rankings',standings:'Standings',news:'Research',bracket:'CFP Playoff'},college_basketball:{home:'Home',matches:'Games',groups:'Rankings',standings:'Standings',news:'Research',bracket:'Bracketology'}};
function tottTitle(){return 'Team of the Tournament'}
function applySportNav(){syncSportChips();
  const prof=navProfile();
  const allowed=NAV_DEF[prof];
  const labels=NAV_LABELS[prof]||{};
  const hasBracket=DATA?.comp_key==='NCAAM'||(Array.isArray(DATA?.bracket)&&DATA.bracket.some(r=>(r?.matches||[]).length))||!!DATA?.bracketology;
  document.querySelectorAll('.subtab[data-v]').forEach(b=>{
    const hasViewData=b.dataset.v==='bracket'?hasBracket:true;
    b.style.display=allowed.includes(b.dataset.v)&&hasViewData?'':'none';
    const l=b.querySelector('.lbl');
    // Only the bracket's tab takes the sport's own name; the others keep the
    // tab names in the markup (the rail button already says "Games").
    if(l){const en=l.getAttribute('data-en')||l.textContent.trim();l.setAttribute('data-en',en);l.textContent=(b.dataset.v==='bracket'&&labels.bracket)||t(en);}});
  // The panels list the same pages; a page this sport doesn't have, and a
  // heading left with no page under it, drop out.
  document.querySelectorAll('.navLink[data-v]').forEach(b=>{
    b.hidden=!allowed.includes(b.dataset.v)||(b.dataset.v==='bracket'&&!hasBracket);
    const l=b.querySelector('.lbl');
    if(l){if(!b.dataset.base)b.dataset.base=l.textContent.trim();
      // data-en is what the translation pass reads, so it carries the sport's own label.
      const en=(b.dataset.v==='bracket'&&labels.bracket)||b.dataset.base;l.setAttribute('data-en',en);l.textContent=t(en)}});
  document.querySelectorAll('.navSet').forEach(s=>{s.hidden=!s.querySelector('.navLink:not([hidden])')});
  const reachable=VIEW==='community'||VIEW==='watch'||sectionViews(sectionOf(VIEW)).includes(VIEW);
  if(!allowed.includes(VIEW)||!reachable)setView('matches');
  else syncNavState(VIEW);
}
// ---- Main menu (1226F, owner's pick of 2026-12-23) -------------------------
// Home, Games, Explore, Community, Workshop. Explore and Community open a
// panel that names every page inside, so no page is hidden behind a section
// name (the five-section rail of 1211A was undone the same day for that). On a
// phone Explore is a sheet, Community opens Pick 'Em with its tabs, and
// Profile takes Workshop's place in the bar.
// Every page keeps its own view key and URL, so bookmarks and links still land.
const NAV_SECTIONS={home:['home','reactions'],matches:['matches','pending','results'],groups:['groups'],standings:['standings'],teams:['teams'],news:['news'],learn:['learn'],score:['score'],bracket:['bracket'],community:['community','talk','lounge','players'],workshop:['workshop'],profile:['profile']};
const NAV_MENUS={explore:['teams','standings','groups','news','score','learn','bracket'],community:['community']};
const SECTION_LAST={};
function sectionOf(v){for(const [k,views] of Object.entries(NAV_SECTIONS))if(views.includes(v))return k;return ''}
function sectionViews(sec){
  return [...document.querySelectorAll(`.subtab[data-section="${sec}"]`)].filter(b=>b.style.display!=='none').map(b=>b.dataset.v);
}
// A section opens on the page last used in it this visit, else its first.
function goSection(sec){
  const views=sectionViews(sec);if(!views.length)return;
  const last=SECTION_LAST[sec];
  // Teams always opens the full list, never the team looked at last.
  if(sec==='teams'&&typeof setTeamSlug==='function')setTeamSlug('');
  setView(views.includes(last)?last:views[0]);
}
function syncNavState(v){
  const sec=sectionOf(v);if(sec)SECTION_LAST[sec]=v;
  // Someone else's profile was reached through the community; only your own is "Profile".
  const own=v==='profile'&&!(typeof PROFILE_PID!=='undefined'&&PROFILE_PID),lit=v==='profile'&&!own?'community':sec;
  document.querySelectorAll('.navbtn[data-section]').forEach(b=>{const on=b.dataset.section===lit;b.setAttribute('aria-pressed',String(on));if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
  document.querySelectorAll('.navTop').forEach(b=>{if(NAV_MENUS[b.dataset.menu].includes(lit))b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');b.classList.toggle('navHolds',b.dataset.menu==='explore'&&sec==='workshop')});
  document.querySelectorAll('.navLink').forEach(b=>{if(b.dataset.v===v)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  ['phoneAcct','phoneSite'].forEach(id=>{const el=document.getElementById(id);if(el)el.hidden=!own});
  const bar=document.getElementById('subnav');if(!bar)return;
  const visible=sec?sectionViews(sec):[];
  bar.querySelectorAll('.subtab').forEach(b=>{
    b.hidden=b.dataset.section!==sec;
    const on=b.dataset.v===v;b.setAttribute('aria-pressed',String(on));
    if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  // A one-page section needs no tab row.
  bar.hidden=visible.length<2;
  const acct=document.getElementById('acctBtn');if(acct)acct.classList.toggle('on',own);
}
function loadingBoardHTML(){return '<div class="loadingBoard" aria-label="Loading matches"><span></span><span></span><span></span><span></span></div>'}
function showMatchLoading(){if(typeof invalidateViewStamps==='function')invalidateViewStamps();const host=$('#view-matches');if(host)host.innerHTML=loadingBoardHTML()}
function clearCompetitionViewsForLoad(){
  if(typeof invalidateViewStamps==='function')invalidateViewStamps();
  ['groups','standings','bracket','third'].forEach(view=>{const host=$('#view-'+view);if(host)host.innerHTML='<div class="empty">Loading current-season data…</div>'});
}
// Top bar (1211C): two sport buttons and a team search stand in for the
// select on wide screens. The select stays the one source of the sport.
function pickSport(v){const sel=$('#sportSel');if(sel)sel.value=v;changeSport(v);syncSportChips()}
function syncSportChips(){
  const v=(DATA_FILE.match(/data_(\w+)\.json/)||['',''])[1]||$('#sportSel')?.value||'ncaaf';
  document.querySelectorAll('.sportChips [data-sport]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sport===v)));
}
function teamFindNames(){return ((typeof teamsTable==='function'&&teamsTable()?.rankings)||[]).map(r=>r.name).filter(Boolean)}
// The search covers both sports: "Gonzaga" typed on football opens basketball.
function teamFindOtherNames(){
  const t=currentSportKey()==='ncaam'?(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null)
    :(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null);
  return (t?.rankings||[]).map(r=>r.name).filter(Boolean);
}
function teamFindFill(){
  const list=$('#teamFindList'),names=[...new Set([...teamFindNames(),...teamFindOtherNames()])].sort();if(!list||list.dataset.n===String(names.length)+DATA_FILE)return;
  list.innerHTML=names.map(n=>`<option value="${esc(n)}">`).join('');list.dataset.n=String(names.length)+DATA_FILE;
}
function teamFindGo(ev){
  ev?.preventDefault?.();
  const input=$('#teamFind'),q=String(input?.value||'').trim().toLowerCase();if(!q)return false;
  // The sport on screen wins a tie; an exact name beats a partial one anywhere.
  const here=teamFindNames(),there=teamFindOtherNames();let hit='',other=false;
  for(const fits of [n=>n===q,n=>n.startsWith(q),n=>n.includes(q)]){
    hit=here.find(n=>fits(n.toLowerCase()));if(hit)break;
    hit=there.find(n=>fits(n.toLowerCase()));if(hit){other=true;break}
  }
  if(other)pickSport(currentSportKey()==='ncaam'?'ncaaf':'ncaam');
  if(hit&&typeof openTeamPage==='function'&&openTeamPage(hit)){input.value='';input.blur()}
  else{input.setCustomValidity('No team by that name');input.reportValidity();setTimeout(()=>input.setCustomValidity(''),2500)}
  return false;
}
function changeSport(v){if(VIEW==='page')setView('home',{history:false});DATA_FILE=/^(ncaaf|ncaam)$/.test(v)?('data_'+v+'.json'):DEFAULT_SPORT_FILE;MATCH_VISIBLE=FIXTURE_PAGE_SIZE;RESULT_VISIBLE=FIXTURE_PAGE_SIZE;try{localStorage.setItem('matchday.sport',DATA_FILE)}catch(e){};if(typeof syncViewLocation==='function')syncViewLocation(VIEW,'replace');const cached=SPORT_DATA_CACHE[DATA_FILE];if(cached){showSportData(cached,true)}else{applySportNav();showMatchLoading();clearCompetitionViewsForLoad()}load(true);}

const COLORS={lime:'#b4d62c',orange:'#ffb02e',blue:'#4cc2ff',green:'#3ad17a',red:'#ff4d5e',purple:'#b16cff'};
function saveSettings(){localStorage.setItem('matchday.settings',JSON.stringify(SETTINGS))}
function applySettings(){document.documentElement.style.setProperty('--signal',COLORS[SETTINGS.accent]||COLORS.lime);document.body.classList.toggle('compact',SETTINGS.density==='compact');document.body.classList.toggle('spacious',SETTINGS.density==='spacious');$('#app').classList.toggle('flat',SETTINGS.panel==='flat');document.body.classList.toggle('hideStats',!SETTINGS.showDetails)}
function updateSetting(k,v){if(k==='refresh')return;if(k==='showDetails'||k==='showFinished'||k.startsWith('alerts'))v=!!v;SETTINGS[k]=v;saveSettings();applySettings();renderCurrent();if(k.startsWith('alerts'))renderAlerts();if(k==='favoriteTeams'){ALERT_BOARD=null;renderAlerts();alertBoardLoad();if(typeof followsSoon==='function')followsSoon()}scheduleNextLoad()}
function resetSettings(){SETTINGS={...DEFAULT_SETTINGS};saveSettings();applySettings();setView(SETTINGS.defaultView);scheduleNextLoad()}
// Feeds hand over headlines with HTML entities still in them ("Ducks&#39;"),
// and esc() would then print the entity itself. Decode once, on load.
const _NAMED_ENTITIES={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',rsquo:'\u2019',lsquo:'\u2018',rdquo:'\u201d',ldquo:'\u201c',ndash:'\u2013',mdash:'\u2014',hellip:'\u2026'};
// Pure string decoding: the text never passes through the DOM, so a headline
// can never be reinterpreted as markup. Callers still esc() before rendering.
function decodeEntities(s){let out=String(s??'');for(let i=0;i<3;i++){const next=out.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi,(whole,body)=>{if(body[0]==='#'){const code=body[1]==='x'||body[1]==='X'?parseInt(body.slice(2),16):parseInt(body.slice(1),10);return Number.isFinite(code)&&code>0&&code<=0x10ffff?String.fromCodePoint(code):whole}const named=_NAMED_ENTITIES[body.toLowerCase()];return named===undefined?whole:named});if(next===out)break;out=next}return out}
function decodeNewsEntities(payload){(payload?.news||[]).forEach(a=>{for(const k of ['headline','title','desc','source','feed'])if(typeof a[k]==='string')a[k]=decodeEntities(a[k])});return payload}
function esc(s){return String(s??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
// A link that came from a feed: only a web address, never javascript: or data:.
function safeHref(u,fallback='#'){const s=String(u??'').trim();return /^https?:\/\/[^\s]+$/i.test(s)?esc(s):fallback}
// English unless a reader picked a language in Customize: dates and "3 hours
// ago" used to follow the browser's locale and mixed languages on one page.
function uiLocale(){return({es:'es',fr:'fr',de:'de',pt:'pt-BR',ru:'ru'})[LANG]||'en-US'}
// Building an Intl formatter costs far more than using one, and the board
// formats hundreds of times per render, so each is built once (per locale).
const INTL_FORMATS=new Map();
function intlFormat(Kind,locale,options){const key=Kind.name+'|'+locale+'|'+JSON.stringify(options);let f=INTL_FORMATS.get(key);if(!f){f=new Kind(locale,options);INTL_FORMATS.set(key,f)}return f}
function relativeTime(value,unit){return intlFormat(Intl.RelativeTimeFormat,uiLocale(),{numeric:'auto'}).format(value,unit)}
function dt(iso){try{return new Date(iso).toLocaleString(uiLocale(),{weekday:'short',hour:'numeric',minute:'2-digit',month:'short',day:'numeric'})}catch(e){return''}}
// Clock time only ("8:00 PM"), asked for directly. Cards used to take the part
// of dt() after its last comma, but Safari writes "Tue, Dec 15 at 8:00 PM"
// with no comma before the time, so iPhones got the whole date on one
// unbreakable line across both team names (1206E).
// The visitor's own time, with its zone, as everywhere on the site.
function kickClock(iso){try{const d=new Date(iso);return Number.isNaN(d.getTime())?'':d.toLocaleTimeString(uiLocale(),{hour:'numeric',minute:'2-digit',timeZoneName:'short'})}catch(e){return''}}
// The same on a game card, zone on its own line: the column between the two
// names holds a time and no more, and "11:00 AM CST" ran into them (1222T).
function kickClockHTML(iso){
  try{
    const parts=new Intl.DateTimeFormat(uiLocale(),{hour:'numeric',minute:'2-digit',timeZoneName:'short'}).formatToParts(new Date(iso));
    const zone=parts.find(p=>p.type==='timeZoneName')?.value||'';
    const clock=parts.filter(p=>p.type!=='timeZoneName').map(p=>p.value).join('').trim();
    return `${esc(clock)}${zone?` <small class="kickZone">${esc(zone)}</small>`:''}`;
  }catch(e){return''}
}
function ago(iso){try{const s=(Date.now()-new Date(iso).getTime())/1000;if(!isFinite(s))return'';if(s<70)return relativeTime(0,'second');if(s<3600)return relativeTime(-Math.round(s/60),'minute');if(s<86400)return relativeTime(-Math.round(s/3600),'hour');return relativeTime(-Math.round(s/86400),'day')}catch(e){return''}}
// Past kickoffs read "in play" (a game an hour old said "this minute"), and
// anything older than a game lasts reads as time ago.
function kickIn(iso){try{const m=Math.round((new Date(iso)-Date.now())/60000);if(m<-300)return relativeTime(Math.round(m/60),'hour');if(m<-1)return 'awaiting result';if(m<=0)return relativeTime(0,'minute');if(m<60)return relativeTime(m,'minute');if(m<1440)return relativeTime(Math.round(m/60),'hour');return relativeTime(Math.round(m/1440),'day')}catch(e){return''}}
// Where to watch (1210A): the channels the build stamped on a match from LegacyFeed's
// public scoreboard (schedule_fallback.refresh_broadcasts). Accepts a match, a
// published pick or a team-page row; the last two are joined to their match.
// A finished game, or one with no listing, gets nothing, so the card reads
// exactly as it did before.
function watchOf(x){
  if(!x||x.status==='FINISHED')return[];
  let w=x.watch;
  if(!Array.isArray(w)&&typeof homeFindMatch==='function'){
    const kickoff=x.kickoff||(Number.isFinite(x.ms)?new Date(x.ms).toISOString():'');
    try{const m=homeFindMatch({event_id:x.event_id??x.id,kickoff,home:x.home?.name||x.home||'',away:x.away?.name||x.away||''});
      if(m&&m.status!=='FINISHED')w=m.watch}catch(e){}
  }
  return Array.isArray(w)?w.filter(s=>typeof s==='string'&&s.trim()).slice(0,3):[];
}
// " · CBS": the first channel, for a one-line time label.
function watchTag(x){const w=watchOf(x)[0];return w?` · ${w}`:''}
const ODDS_WINDOW_HOURS=24; // mirrors fetch_data.py's PREGAME_ODDS_WINDOW_HOURS quota gate
function oddsEtaLabel(m){try{const mins=(new Date(m.kickoff)-Date.now())/60000;if(mins>ODDS_WINDOW_HOURS*60)return `Market odds checked from ${ODDS_WINDOW_HOURS}h before kickoff`}catch(e){}return null}
const STALE_MATCH_MINUTES=150;
// A kickoff with no announced time. The college feed stores those as midnight
// US Eastern on the game's date (04:00Z / 05:00Z), which rendered as "11:00 PM"
// the night before in Central time and filed a Saturday game under Friday. An
// explicit provider flag wins; otherwise exactly 00:00 Eastern is the marker.
function kickoffTimeTbd(m){
  if(m?.time_tbd===true)return true;if(m?.time_tbd===false)return false;
  const t=Date.parse(m?.kickoff||'');if(!Number.isFinite(t))return false;
  try{const p=intlFormat(Intl.DateTimeFormat,'en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t));
    return p.find(x=>x.type==='hour')?.value==='00'&&p.find(x=>x.type==='minute')?.value==='00'}catch(e){return false}
}
function easternDayKey(ms){try{return intlFormat(Intl.DateTimeFormat,'en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms))}catch(e){return boardDayKey(ms)}}
function kickMs(m){const t=Date.parse(m?.kickoff||'');return Number.isFinite(t)?t:0}
// A game with no announced time is stamped midnight Eastern, so it runs any
// time that day: it goes stale from the end of its date, not 2.5h after
// midnight, which had filed six of one Saturday's games under Results at dawn.
// The hourly feed never marks a game live: it stays UPCOMING until a run sees
// the final. A football game runs about 3.5 hours, so it keeps its place for 4
// (150 minutes dropped games mid-third quarter); basketball keeps 150.
function staleMatchMinutes(m){return String(m?._comp||DATA?.comp_key||'').toLowerCase()==='ncaaf'?240:STALE_MATCH_MINUTES}
function isStaleUpcoming(m){const t=kickMs(m);if(m?.status!=='UPCOMING'||t<=0)return false;const L=liveScore(m);if(L&&!L.final)return false;const past=Date.now()-t,lim=staleMatchMinutes(m);return past>lim*60000&&(past>(24*60+lim)*60000||!kickoffTimeTbd(m))}
// A LIVE game whose final never arrives must not sit on the board for good.
function isStuckLive(m){const t=kickMs(m);return m?.status==='LIVE'&&t>0&&Date.now()-t>12*3600e3}
// The live board already says final. The game stays under In Play, marked
// Final, until the build confirms the score and grades it.
function isLiveFinal(m){return !!liveScore(m)?.final}
function hasFinalScore(m){
  const valid=n=>(typeof n==='number'||typeof n==='string'&&n.trim()!=='')&&Number.isFinite(Number(n))&&Number(n)>=0;
  return m?.status==='FINISHED'&&valid(m.score?.home)&&valid(m.score?.away);
}
function isCompleteOrPast(m){return hasFinalScore(m)}
function awaitingResult(m,now=Date.now()){
  if(m?.status==='LIVE'||(m?.status==='FINISHED'&&!hasFinalScore(m)))return true;
  if(typeof liveScore==='function'&&liveScore(m))return true;
  const t=kickMs(m);
  return m?.status==='UPCOMING'&&t>0&&t<=now&&!kickoffTimeTbd(m);
}
function hasTeams(m){return !!(m?.home?.name?.trim()&&m?.away?.name?.trim())}
function isVisibleUpcoming(m){return m?.status==='UPCOMING'&&!awaitingResult(m)&&hasTeams(m)}
function fixtureSort(a,b){const o={LIVE:0,UPCOMING:1,FINISHED:2};return (o[a.status]??9)-(o[b.status]??9)||(a.kickoff||'').localeCompare(b.kickoff||'')}
// Pure function of the name, and the fixture merge calls it millions of times
// across a few hundred distinct schools, so the answer is kept.
const _TEAM_KEY_CACHE=new Map();
/* Apostrophes are deleted, not turned into a space.
   LegacyFeed files the school as "Hawai'i Rainbow Warriors" and the odds feed as
   "Hawaii Rainbow Warriors". Replacing the apostrophe with a space gives
   "hawai i rainbow warriors", which matches "hawaii rainbow warriors" on no
   test at all -- not the exact key, and not the prefix rule either, since
   "hawai" is not a word in the other name. So the engine's card for Hawai'i at
   Wyoming sat in the payload unattached, and the fixture fell through to
   Matchday's own preseason model, which had zero games of evidence for either
   side. The same miss empties Hawai'i's record and its ratings lookup.
   The engine's `comparison._fold` deletes them for exactly this reason. */
function teamKey(name){
  const label=String(name||'');
  const hit=_TEAM_KEY_CACHE.get(label);
  if(hit!==undefined)return hit;
  const key=label.toLowerCase().replace(/['‘’ʻʼ]/g,'')
                 .replace(/[^a-z0-9]+/g,' ').trim();
  _TEAM_KEY_CACHE.set(label,key);
  return key;
}
function teamInitials(team){
  const code=String(team?.code||'').replace(/[^A-Za-z0-9]/g,'').slice(0,3).toUpperCase();
  if(code)return code;
  const words=String(team?.name||'Team').replace(/\b(fc|cf|afc|sc|club|united)\b/ig,' ').trim().split(/\s+/).filter(Boolean);
  return (words.length>1?words.slice(0,3).map(w=>w[0]).join(''):words[0]?.slice(0,3)||'TM').toUpperCase();
}
function teamHue(team){let h=0;for(const ch of String(team?.name||team?.code||'team'))h=(h*31+ch.charCodeAt(0))%360;return h}
function teamMarkHTML(team,extra=''){
  return teamMark(team?.name,extra);
}
function metricHelp(label,copy){return `<button type="button" class="metricHelp" aria-label="${esc(label)}: ${esc(copy)}" aria-expanded="false" aria-controls="metricHelpPopover" data-tip="${esc(copy)}">?</button>`}
function metricHelpPopover(){
  let pop=document.querySelector('#metricHelpPopover');
  if(pop)return pop;
  pop=document.createElement('div');
  pop.id='metricHelpPopover';
  pop.className='metricHelpPopover';
  pop.setAttribute('role','tooltip');
  pop.setAttribute('aria-live','polite');
  pop.hidden=true;
  document.body.appendChild(pop);
  return pop;
}
function syncMetricHelpPopover(help,open){
  const pop=document.querySelector('#metricHelpPopover');
  document.querySelectorAll('.metricHelp[aria-describedby="metricHelpPopover"]').forEach(item=>item.removeAttribute('aria-describedby'));
  if(pop)pop.hidden=true;
  if(!open||!help||!window.matchMedia('(max-width: 760px)').matches)return;
  const mobilePop=metricHelpPopover();
  mobilePop.textContent=help.getAttribute('aria-label')||help.dataset.tip||'';
  mobilePop.hidden=false;
  help.setAttribute('aria-describedby',mobilePop.id);
}
function closeMetricHelps(except){
  document.querySelectorAll('.metricHelp.isOpen').forEach(help=>{
    if(help===except)return;
    help.classList.remove('isOpen');
    help.setAttribute('aria-expanded','false');
  });
  syncMetricHelpPopover(null,false);
}
document.addEventListener('click',event=>{
  const help=event.target.closest?.('.metricHelp');
  if(!help){closeMetricHelps();return;}
  event.preventDefault();
  event.stopImmediatePropagation();
  const open=!help.classList.contains('isOpen');
  closeMetricHelps(help);
  help.classList.toggle('isOpen',open);
  help.setAttribute('aria-expanded',String(open));
  syncMetricHelpPopover(help,open);
  if(!open)help.blur();
},true);
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  const open=document.querySelector('.metricHelp.isOpen');
  if(!open)return;
  event.preventDefault();
  event.stopImmediatePropagation();
  closeMetricHelps();
  open.blur();
});
// Following was a single team, stored as a string. Plenty of people follow a
// handful -- three NFL teams, or a club and a national side -- and got a board
// no different from an anonymous visitor's. favoriteTeams() is the list;
// favoriteTeam() stays as the first entry because the news term and the insight
// rail are built around one subject and reading them for a whole list would just
// dilute both.
function favoriteTeams(){
  const raw=SETTINGS.favoriteTeams;
  if(Array.isArray(raw))return raw.map(name=>String(name||'').trim()).filter(Boolean);
  // Migration: honour a previously saved single favourite until it is re-saved.
  const one=String(SETTINGS.favoriteTeam||'').trim();
  return one?[one]:[];
}
function favoriteTeam(){return favoriteTeams()[0]||''}
// One school, one name (1229J): a game card says "Duke", the team page and the
// account menu "Duke Blue Devils". Every rated football team is in the
// basketball table too, so that one is asked first.
function followName(name){const clean=String(name||'').trim();return clean&&(teamRatedRow(clean,'ncaam')||teamRatedRow(clean,'ncaaf'))?.name||clean}
function isFollowingTeam(name){const favs=favoriteTeams();if(!favs.length)return false;const key=teamKey(followName(name));return !!key&&favs.some(fav=>teamKey(followName(fav))===key)}
function toggleFavoriteTeam(name){
  const clean=String(name||'').trim();if(!clean)return;
  const full=followName(clean),next=isFollowingTeam(clean)?favoriteTeams().filter(fav=>teamKey(followName(fav))!==teamKey(full)):[...favoriteTeams(),full];
  updateSetting('favoriteTeams',next);
}
function favoriteNewsTerm(){return teamKey(favoriteTeam()).replace(/\b(fc|afc|cf|sc|football club)\b/g,'').replace(/\s+/g,' ').trim()}
function isFavoriteTeam(name){return isFollowingTeam(name)}
function isFavoriteMatch(m){return !!m&&(isFavoriteTeam(m.home?.name)||isFavoriteTeam(m.away?.name))}
function favoriteFixtureSort(a,b){return Number(isFavoriteMatch(b))-Number(isFavoriteMatch(a))||fixtureSort(a,b)}
function favoriteTeamNames(){
  const names=new Set();
  (DATA.matches||[]).forEach(m=>{if(m.home?.name)names.add(m.home.name);if(m.away?.name)names.add(m.away.name)});
  (DATA.standings||[]).forEach(g=>(g.teams||[]).forEach(team=>{if(team.name)names.add(team.name)}));
  // A followed team whose sport is out of season isn't on the current slate;
  // keep it listed so it can still be removed.
  favoriteTeams().forEach(name=>names.add(name));
  return [...names].sort((a,b)=>a.localeCompare(b));
}
// The followed list, plus a picker that adds to it. Rendered as chips rather
// than a multi-select because removing one entry from a native multi-select
// means ctrl-clicking, which nobody discovers.
function favoriteTeamsControl(){
  const following=favoriteTeams();
  const chips=following.length
    ?following.map(name=>`<button type="button" class="favChip" onclick="toggleFavoriteTeam(${JSON.stringify(name).replace(/"/g,'&quot;')})" aria-label="${esc('Stop following '+name)}">${esc(name)}<span aria-hidden="true">&times;</span></button>`).join('')
    :`<span class="favEmpty">${t('No favorite selected')}</span>`;
  const available=favoriteTeamNames().filter(name=>!isFollowingTeam(name));
  const picker=`<select class="favAdd" onchange="if(this.value){toggleFavoriteTeam(this.value);this.value=''}" aria-label="${esc('Add a team to follow')}"><option value="">${t('Add a team')}…</option>${available.map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join('')}</select>`;
  return `<div class="favChips">${chips}</div>${picker}`;
}
const SCORE_DIFF_TERM={ncaaf:'point diff',ncaam:'point diff'};
function scoreDiffLabel(m){return SCORE_DIFF_TERM[String(m?._comp||DATA.comp_key||'').toLowerCase()]||'point diff';}
const SCORE_DIFF_ABBR={ncaaf:'PD',ncaam:'PD'};
// College tables rank on win-loss record, so the pts value the pipeline derives
// (wins x 3) is not a number any fan recognises -- NCAAF showed "27 pts" for a
// 9-4 team. No competition shows a standings-points column.
const TABLE_POINTS_COMPS=new Set();
function usesTablePoints(comp){return TABLE_POINTS_COMPS.has(String(comp??DATA.comp_key??'').toUpperCase())}
function teamRecordText(team){
  if(team?.record)return String(team.record);
  const w=Number(team?.w),l=Number(team?.l),d=Number(team?.d);
  if(!Number.isFinite(w)||!Number.isFinite(l))return '';
  return `${w}-${l}${Number.isFinite(d)&&d?`-${d}`:''}`;
}
// One standings blurb shared by the fixture card, the expanded view's hero and
// its match-read panel, so all three stay honest about the same sport.
// Lookups over a list are cached per list object. The length is part of the
// key too, so a list grown in place (a late-arriving row) is never answered
// from a cache built before the row existed.
function listCache(store,list,make){let hit=store.get(list);if(!hit||hit.length!==list.length){hit={length:list.length,value:make()};store.set(list,hit)}return hit.value}
const TEAM_RATED_ROW_CACHE=new WeakMap();
// The one rated team a fixture's name means, or null when that is unclear.
function teamRatedRow(name,comp,record){
  const key=String(comp||DATA.comp_key||currentSportKey()).toLowerCase();
  const table=key==='ncaam'
    ?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null)
    :key==='ncaaf'?(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null):null;
  const rows=table?.rankings||[];
  // Asked twice per fixture card, each a scan of every ranked team; the answer
  // is a pure function of the table and the name, so it is kept per table.
  let cache=listCache(TEAM_RATED_ROW_CACHE,rows,()=>new Map());
  const label=String(name||'')+'|'+String(record||'');if(cache.has(label))return cache.get(label);
  const exact=rows.find(row=>teamKey(row.name)===teamKey(name));
  let matches=exact?[exact]:rows.filter(row=>bbNameMatches(row.name,name));
  // The fixture feed's short name can open two ranked names: "LSU" is both
  // "LSU Tigers" and "LSU New Orleans Privateers", "Purdue" both Purdue and
  // Purdue Fort Wayne. Giving up there left LSU and Purdue with no rank in
  // the expanded view while their opponents showed one. Prefer the name that
  // adds the fewest words (school + mascot), then the one with this record.
  if(matches.length>1){
    // Whole words before abbreviations: "Jackson State" is Jackson State, not
    // "Jacksonville State", which matches only because "jackson" opens it.
    const words=bbNameWords(name);
    const whole=matches.filter(row=>{const w=bbNameWords(row.name);return words.every((word,i)=>w[i]===word)});
    if(whole.length)matches=whole;
    const extra=row=>bbNameWords(row.name).length;
    const fewest=Math.min(...matches.map(extra));
    matches=matches.filter(row=>extra(row)===fewest);
    if(matches.length>1&&record)matches=matches.filter(row=>String(row.record||'')===String(record));
  }
  const answer=matches.length===1?matches[0]:null;
  cache.set(label,answer);return answer;
}
function teamPowerRank(name,comp,record){
  const rank=Number(teamRatedRow(name,comp,record)?.rank);
  return Number.isInteger(rank)&&rank>0?rank:null;
}
function teamStandingsMeta(team,comp,opts){
  opts=opts||{};
  const parts=[];
  const rank=teamPowerRank(team?.name,comp,teamRecordText(team));
  if(rank!=null)parts.push(`#${rank}`);
  if(usesTablePoints(comp)){
    const pts=Number(team?.pts);
    // Preseason there is no table yet, so "0 pts" is a placeholder pretending
    // to be a standing. Say nothing until a game has been played.
    if(Number.isFinite(pts)&&Number(team?.pld))parts.push(`${pts} pts`);
  }else if(!(opts.hideStaleRecord&&team?.season_stale)){
    const rec=teamRecordText(team);
    if(rec)parts.push(rec);
  }
  if(opts.diff){
    const gd=Number(team?.gd);
    // A team whose provider gave no scoring data at all reads gd 0 with gf/ga
    // 0 -- that is "unknown", not "dead even", so leave the row off entirely.
    if(Number.isFinite(gd)&&(gd||Number(team?.gf)||Number(team?.ga)))parts.push(`${SCORE_DIFF_ABBR[String(comp??DATA.comp_key??'').toLowerCase()]||'PD'} ${gd>0?'+':''}${gd}`);
  }
  const form=String(team?.form||'').trim();
  if(opts.form&&form)parts.push(form);
  return parts;
}
// Live scores: api/live.js holds one CFBD/CBBD board per sport, keyed by the
// same fixture ids the build uses. `var` so the helpers below are safe to call
// before the poller further down has run.
var LIVE_SCORES={};
// A score nobody has refreshed for this long is no longer shown as live.
const LIVE_STALE_MS=6*60000;
function liveKey(m){const id=String(m?.id||'');return /^(cfbd|cbbd)-\d+$/.test(id)?id:''}
function liveLabel(x){if(x.s==='final')return 'Final';const p=String(x.p||'').trim(),c=String(x.c||'').trim().replace(/^0(\d:)/,'$1');if(!p)return 'Live';if(/^HALF/i.test(p))return 'Halftime';if(!c)return p;return /^0:00$/.test(c)?'End '+p:p+' · '+c}
function liveScore(m){if(!m||!liveKey(m)||m.status==='FINISHED'||!LIVE_SCORES)return null;const x=LIVE_SCORES[liveKey(m)];if(!x||!Number.isFinite(x.h)||!Number.isFinite(x.a))return null;if(x.s!=='final'&&!(Date.now()-x.at<LIVE_STALE_MS))return null;const f=!!m.live_flip;return {home:f?x.a:x.h,away:f?x.h:x.a,final:x.s==='final',label:liveLabel(x)}}
function scoreText(m){const L=liveScore(m);if(L)return `<span class="liveScore${L.final?' liveFinal':''}">${L.home}<span class="sep">–</span>${L.away}</span>`;if(awaitingResult(m))return'<span class="pendingScore" aria-label="Score shown after final">—</span>';const done=m.status==='FINISHED';if(isStaleUpcoming(m))return'<span class="kick">Past kickoff</span>';return done?`${m.score?.home??'-'}<span class="sep">–</span>${m.score?.away??'-'}${m.score?.pens?`<span class="pensTag">(${m.score.pens.home}-${m.score.pens.away} pens)</span>`:''}`:`<span class="kick">${kickoffTimeTbd(m)?'Time TBA':(kickClockHTML(m.kickoff)||'TBD')}</span>`}
function scorePlainText(m){const L=liveScore(m);if(L)return `${L.home}–${L.away}`;if(m?.status==='LIVE')return '—';if(isStaleUpcoming(m))return 'Past kickoff';if(m?.status==='FINISHED'){const pens=m.score?.pens?` (${m.score.pens.home}-${m.score.pens.away} pens)`:'';return `${m.score?.home??'-'}–${m.score?.away??'-'}${pens}`;}return kickClock(m?.kickoff)||'TBD';}
function statNum(v){const m=String(v??'').match(/-?\d+(\.\d+)?/);return m?Number(m[0]):0}
function pressure(stats,side){if(!stats)return 0;const s=stats[side]||{};return statNum(s.shots_on_target)*4+statNum(s.shots)*1.2+statNum(s.corners)*1.4+statNum(String(s.possession).replace('%',''))*.08-statNum(s.red_cards)*4}
function pct(v){v=Number(v);return Number.isFinite(v)?Math.max(0,Math.min(100,Math.round(v))):0}
// No game is certain (1229N): a chance to win shows as 0.1 to 99.9, so the two
// sides of a game always add up. The forecast itself is not changed.
function chanceShown(v){return Math.max(.1,Math.min(99.9,Number(v)))}
function modelPctLabel(v){return v==null||!Number.isFinite(Number(v))?'—':chanceShown(v).toFixed(1)+'%'}
// The same in whole numbers, with a decimal only where rounding would reach 0 or 100.
function chanceWhole(v){const n=chanceShown(v);return n<.5||n>=99.5?Math.round(n*10)/10:Math.round(n)}
function bar1x2(h,d,a){const shown=v=>v==null||!Number.isFinite(Number(v))?0:chanceWhole(v),hs=shown(h),as=shown(a);h=pct(h);a=pct(a);const dSeg=d==null?'':(d=>`<div class="seg d" style="flex-basis:${d}%"><span>${d}%</span></div>`)(pct(d));return `<div class="bar"><div class="seg h" style="flex-basis:${h}%"><span>${hs}%</span></div>${dSeg}<div class="seg a" style="flex-basis:${a}%"><span>${as}%</span></div></div>`}
function duo(xl,xv,yl,yv){xv=pct(xv);yv=pct(yv);return `<div class="mkt"><div class="lbls"><span>${esc(xl)} <b>${xv}%</b></span><span><b>${yv}%</b> ${esc(yl)}</span></div><div class="duo"><i class="x" style="flex-basis:${xv}%">${xv}%</i><i class="y" style="flex-basis:${yv}%">${yv}%</i></div></div>`}
function marketPanel(m){
  const mk=m.markets||{},x=mk['1x2']||{},twoWay=_isTwoWay(m);
  let h='<div class="seclbl">Market price</div>';
  if(x.home_pct!=null){
    h+=`<div class="problbl"><span>${esc(m.home.name||m.home.code)} win</span>${twoWay?'':'<span>draw</span>'}<span>${esc(m.away.name||m.away.code)} win</span></div>${bar1x2(x.home_pct,twoWay?null:x.draw_pct,x.away_pct)}<div class="faintline" style="margin-top:6px">${twoWay?'Win market':'1X2 market'} · ${x.books||'?'} books</div>`;
    const arr=v=>v>0?`<span class="up">▲${v}</span>`:v<0?`<span class="down">▼${Math.abs(v)}</span>`:`<span class="flat">·</span>`;
    if(x.move&&(x.move.h||(!twoWay&&x.move.d)||x.move.a)){
      h+=`<div class="oddsMove"><span class="mvlbl">Since open</span><span>${esc(m.home.name||m.home.code)} ${arr(x.move.h)}</span>${twoWay?'':`<span>X ${arr(x.move.d)}</span>`}<span>${esc(m.away.name||m.away.code)} ${arr(x.move.a)}</span></div>`;
    }else if(x.open){
      h+=`<div class="faintline" style="margin-top:4px">No line movement recorded yet.</div>`;
    }
    if(x.confidence){
      h+=`<div class="oddsDisagree ${esc(x.confidence)}"><span class="dgtag">${esc(x.confidence)}</span><span>books range ${x.spread_lo}–${x.spread_hi}% on ${esc(m.home.name||m.home.code)} win</span><span class="dgspread">±${x.spread}</span></div>`;
    }
  }else if(String(m.status||'').toUpperCase()==='FINISHED'){
    // The live feed drops a game's prices once it kicks off, so a final used to
    // read "No market price available yet". The price that counts is the one
    // frozen with the locked pick, kept in the scorecard.
    const lock=typeof bbLockedPickFor==='function'?bbLockedPickFor(m):null;
    const price=lock?.market_probability_pct==null?NaN:Number(lock.market_probability_pct);
    if(Number.isFinite(price)&&price>=0&&price<=100){
      const model=Number(lock.probability_pct);
      h+=`<div class="readSide"><span>${esc(lock.selection||'Locked pick')}</span><strong>${Math.min(99.9,price).toFixed(1)}%</strong></div>`
        +`<div class="faintline">Market probability at lock, an hour before kickoff${Number.isFinite(model)?` · model ${Math.min(99.9,model).toFixed(1)}%`:''}. Recorded with the pick and never changed.</div>`;
    }else{
      h+=`<div class="nomk">No market price was recorded before kickoff.</div>`;
    }
  }else{
    const read=typeof engineReadFor==='function'?engineReadFor(m):null;
    const price=read?.market_pct==null?NaN:Number(read.market_pct);
    if(Number.isFinite(price)&&price>=0&&price<=100){
      const stamp=Date.parse(read.generated_at||read.handoff_generated_at||'');
      const when=Number.isFinite(stamp)?` · ${esc(new Date(stamp).toLocaleString(uiLocale()))}`:'';
      h+=`<div class="readSide"><span>${esc(read.pick_name||'Model pick')}</span><strong>${Math.min(99.9,price).toFixed(1)}%</strong></div><div class="faintline">Market probability recorded with the published forecast${when}. Snapshot, not a live quote.</div>`;
    }else{
      h+=`<div class="nomk">${esc(oddsEtaLabel(m)||'No market price available yet.')}</div>`;
    }
  }
  if(mk.totals)h+=`<div class="seclbl">Goals — over/under ${esc(mk.totals.line)}</div>`+duo(`Over ${mk.totals.line}`,mk.totals.over_pct,`Under ${mk.totals.line}`,mk.totals.under_pct);
  return h;
}
/* dedup */
/* dedup */
/* dedup */
/* dedup */
/* removed duplicate (cardHTML) */

// ---- landing hero (first thing a visitor sees) ----------------------------
let HERO_FIRST_VISIT=false;try{HERO_FIRST_VISIT=!localStorage.getItem('matchday.heroVisited');if(HERO_FIRST_VISIT)localStorage.setItem('matchday.heroVisited','1')}catch(e){}
function heroSeen(){try{return localStorage.getItem('matchday.heroSeen')==='1'||!HERO_FIRST_VISIT}catch(e){return false}}
function heroDismiss(){try{localStorage.setItem('matchday.heroSeen','1')}catch(e){};renderCurrent();}
function welcomeDismissed(){if(window.MATCHDAY_ENTERED)return true;try{return sessionStorage.getItem('matchday.welcome.entered')==='1'}catch(e){return false}}
// The Matchday wordmark in the top bar takes a fan back to the welcome page.
// The welcome page is gone (1211C); anything that still asks for it gets Home.
function openWelcome(){setView('home')}
function enterMatchday(targetView='',startWithTour=false){
  window.MATCHDAY_ENTERED=true;
  try{sessionStorage.setItem('matchday.welcome.entered','1');localStorage.setItem('matchday.heroSeen','1')}catch(e){}
  const gate=$('#welcomeGate'),app=$('#app');
  const finish=()=>{
    if(gate){gate.hidden=true;gate.classList.remove('welcomeLeaving')}
    document.body.classList.remove('welcomeOpen','welcomeExiting');
    if(app)app.classList.remove('appRevealing');
    window.scrollTo?.(0,0);
    if(typeof setView==='function')setView(targetView||VIEW||'home',{replace:!targetView});else renderCurrent();
    const main=document.querySelector('.content');if(main)main.focus?.();
    if(startWithTour)setTimeout(startTour,500);
  };
  if(!gate||prefersReducedMotion()){finish();return}
  gate.classList.add('welcomeLeaving');
  document.body.classList.remove('welcomeOpen');document.body.classList.add('welcomeExiting');
  if(app)app.classList.add('appRevealing');
  setTimeout(finish,260);
}

// ---- guided tour (first-visit walkthrough) --------------------------------
const TOUR_STEPS=[
  {target:'#sportSel',title:'Start here',body:'Switch between College Football and Men’s College Basketball. Each has its own predictions, accuracy tracking and playoff picture.'},
  {target:'.navbtn[data-section="matches"]',title:'Games',body:'Every game with the model’s locked pregame pick, and the results once they are final.'},
  {target:'.navTop[data-menu="explore"]',title:'Explore',body:'Teams, standings, rankings and research, the playoff picture, and the Scorecard, where every locked pick is tracked in public.'},
  {target:'.navTop[data-menu="community"],.navPhone[data-section="community"]',title:'Community',body:"Pick 'Em against the model, debates in Talk, the Lounge, and every Matchday fan."},
  {target:'.navPhone[data-section="profile"]',title:'You',body:"Your fan card, the teams you follow and your settings."},
  {target:'#acctBtn',title:'You',body:"Follow your teams, play Pick 'Em against the model, and sign in to keep your record."}
];
let TOUR_I=0;
function tourSeen(){try{return localStorage.getItem('matchday.tourSeen')==='1'}catch(e){return true}}
function tourMarkSeen(){try{localStorage.setItem('matchday.tourSeen','1')}catch(e){}}
function tourTarget(s){return [...document.querySelectorAll(s.target)].find(el=>el.offsetParent!==null)}
function tourVisibleSteps(){return TOUR_STEPS.filter(tourTarget)}
function startTour(){
  const steps=tourVisibleSteps();
  if(!steps.length)return;
  window._tourSteps=steps;TOUR_I=0;
  document.body.classList.add('tourOpen');
  tourRenderStep();
}
function tourEnd(){
  tourMarkSeen();
  document.body.classList.remove('tourOpen');
  document.querySelectorAll('.tourHighlight').forEach(el=>el.classList.remove('tourHighlight'));
  const ov=$('#tourOverlay');if(ov)ov.remove();
}
function tourNext(){
  const steps=window._tourSteps||[];
  if(TOUR_I>=steps.length-1){tourEnd();return;}
  TOUR_I++;tourRenderStep();
}
function tourBack(){if(TOUR_I<=0)return;TOUR_I--;tourRenderStep();}
function tourRenderStep(){
  const steps=window._tourSteps||[];
  const step=steps[TOUR_I];if(!step){tourEnd();return;}
  document.querySelectorAll('.tourHighlight').forEach(el=>el.classList.remove('tourHighlight'));
  const target=tourTarget(step);
  if(!target){tourNext();return;}
  target.classList.add('tourHighlight');
  target.scrollIntoView({block:'center',inline:'center',behavior:'smooth'});
  let ov=$('#tourOverlay');
  if(!ov){ov=document.createElement('div');ov.id='tourOverlay';ov.className='tourOverlay';document.body.appendChild(ov);}
  const last=TOUR_I===steps.length-1;
  ov.innerHTML=`<div class="tourBackdrop" onclick="tourEnd()"></div>
    <div class="tourCard" role="dialog" aria-modal="true" aria-label="Guided tour">
      <div class="tourStepNum">${TOUR_I+1} / ${steps.length}</div>
      <h3>${esc(step.title)}</h3>
      <p>${esc(step.body)}</p>
      <div class="tourActions">
        <button class="tourSkip" type="button" onclick="tourEnd()">Skip tour</button>
        <div class="tourNav">
          ${TOUR_I>0?'<button class="tourBack" type="button" onclick="tourBack()">Back</button>':''}
          <button class="tourNextBtn" type="button" onclick="tourNext()">${last?'Done':'Next'}</button>
        </div>
      </div>
    </div>`;
  tourPositionCard(target,ov.querySelector('.tourCard'));
}
function tourPositionCard(target,card){
  const r=target.getBoundingClientRect();
  const cw=card.offsetWidth||300,ch=card.offsetHeight||160;
  const vw=window.innerWidth,vh=window.innerHeight;
  let left=r.right+16,top=r.top+r.height/2-ch/2;
  if(left+cw>vw-12){
    left=Math.max(12,Math.min(vw-cw-12,r.left));
    top=r.bottom+14;
    if(top+ch>vh-12)top=Math.max(12,r.top-ch-14);
  }
  top=Math.max(12,Math.min(vh-ch-12,top));
  left=Math.max(12,Math.min(vw-cw-12,left));
  card.style.left=left+'px';card.style.top=top+'px';
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('tourOpen'))tourEnd();});
// The gate's IN FOCUS card is a model read like any other on the site, so it
// comes from the same engine as every other one. It used to read
// m.prediction through _v10OfficialPick -- Matchday's own forecast -- so the
// front door quoted one model and every screen behind it quoted another, under
// the same word, "MODEL". A fixture the engine has not priced now shows the
// fixture with no number, rather than another model's number in its place.
function _welcomeCardHTML(m){
  const bb=typeof engineReadFor==='function'?engineReadFor(m):null;
  const pick=bb?.pick_name||'';
  // Number(null) is 0, and the handoff writes null for a fixture it never got
  // a price on -- straight through Number.isFinite, that renders "market 0.0%"
  // and "0.0 pts vs market" for a game with no market at all. A missing number
  // has to stay missing.
  const num=v=>{const n=Number(v);return v==null||v===''||!Number.isFinite(n)?NaN:n};
  const model=num(bb?.model_pct),market=num(bb?.market_pct),edge=num(bb?.edge_points);
  // renderWelcome only ever hands this a priced fixture, so there is no
  // no-number branch: a game without a read is not shown at all.
  const hasEdge=Number.isFinite(edge)&&Number.isFinite(market);
  const edgeChip=hasEdge
    ?`<em class="welcomeEdge ${edge>0?'up':edge<0?'down':''}">${edge>0?'+':''}${edge.toFixed(1)} pts vs market</em>`
    :'';
  // Two numbers on one bar rather than two numbers in a sentence: the fill is
  // the model's probability and the notch is the market's, so the gap between
  // them -- the only thing the pair is actually saying -- is the thing you see.
  const meter=Number.isFinite(model)
    ?`<div class="welcomeMeter" aria-hidden="true"><i style="--welcome-p:${pct(model)}%"></i>${Number.isFinite(market)?`<u style="--welcome-m:${pct(market)}%"></u>`:''}</div>
      <div class="welcomeMeterKey"><span><b></b>model ${modelPctLabel(model)}</span>${Number.isFinite(market)?`<span><i></i>market ${market.toFixed(1)}%</span>`:''}</div>`
    :'';
  const read=pick&&Number.isFinite(model)
    ?`<div class="welcomeRead"><div class="welcomeReadTop"><span>MODEL PICK</span>${edgeChip}</div>
       <div class="welcomeReadPick"><b>${esc(pick)}</b><strong>${modelPctLabel(model).slice(0,-1)}<small>%</small></strong></div>
       ${meter}</div>`
    :'';
  return `<div class="welcomeMatchMeta"><span>${esc(m._comp||DATA.comp_key||m.stage||'NEXT')}</span><span>${kickIn(m.kickoff)}</span></div><div class="welcomeTeams"><div><small>${esc(m.home?.code||'HOME')}</small><b>${esc(m.home?.name||'Home')}</b></div><em>v</em><div class="away"><small>${esc(m.away?.code||'AWAY')}</small><b>${esc(m.away?.name||'Away')}</b></div></div>${read}`;
}


// Real coverage numbers, counted from the slate that just loaded. Deliberately
// three short figures rather than another paragraph of claims.
// Every sport's graded record, not just the loaded board's. The scorecard is a
// static script carrying all of them, so this costs nothing -- and the gate is
// the front door for the whole site, where a per-sport figure understates it.
function scorecardTotals(){
  const all=(typeof MATCHDAY_ENGINE_SCORECARD!=='undefined')?MATCHDAY_ENGINE_SCORECARD:null;
  const sports=Object.values(all?.sports||{}).filter(s=>s?.available);
  return {picks:sports.reduce((n,s)=>n+(Number(s.record?.picks)||0),0),
          lockMinutes:sports.map(s=>Number(s.lock_policy?.lead_minutes)).find(Number.isFinite)??null};
}
function renderWelcomeStats(){
  const host=$('#welcomeStats');if(!host)return;
  const M=DATA.matches||[];
  const weekEnd=new Date();weekEnd.setHours(23,59,59,999);weekEnd.setDate(weekEnd.getDate()+7);
  const upcoming=M.filter(m=>isVisibleUpcoming(m)&&new Date(m.kickoff)<=weekEnd);
  if(!upcoming.length){host.innerHTML='';return}
  // The first two cells used to disagree about what they were counting: the
  // fixture count came from whichever board was loaded while the second cell
  // read a constant ("2 competitions") for the whole product. A board is one
  // sport now, so the fixture count says which sport it is counting, and the
  // product-wide claim is the graded record, which really is product-wide.
  // "Model coverage" is gone: it was 100% on every board that had a model at
  // all, which is not information, and 0% while picks were paused, which read
  // like a broken site.
  const sportLabel=SPORT_LABELS[currentSportKey()]||DATA.competition||'fixtures';
  const totals=scorecardTotals();
  const cells=[[upcoming.length,`${sportLabel} games next 7 days`]];
  if(totals.picks)cells.push([totals.picks,'picks graded in public']);
  else if(totals.lockMinutes)cells.push([`${totals.lockMinutes} min`,'locked before kickoff']);
  else cells.push([ALL_SPORT_KEYS.length,'sports covered']);
  host.innerHTML=cells.map(([v,l])=>`<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
}
// The gate used to state in hand-written copy that published picks were paused.
// That sentence outlived the pause: the flag went back to false, every fixture
// on the board carried a model read again, and the front door still told first
// -time visitors there were no forecasts. Render it from the flag instead, so
// it cannot describe a state the site is not in.
// The week's upset call, from the same handoff as everything else. The engine
// attaches a caveat to this one that the board already honours and the gate has
// to as well: disagreement of this kind has predicted WORSE results on its
// graded college samples, and it is to be published as something to watch and
// graded afterwards, never as a recommended bet. So it is labelled UPSET WATCH,
// it says what it is in a line underneath, and it never borrows the word "pick"
// from the locked read above it.
// "Won 24–17" / "Lost 10–31" with the selection's score first, "result
// pending" once kicked off without one, otherwise the countdown.
function upsetStatusText(p,selectionIsAway){
  if(!p)return'';
  const hs=Number(p.home_score),as=Number(p.away_score);
  if((p.result==='won'||p.result==='lost')&&p.home_score!=null&&p.away_score!=null&&Number.isFinite(hs)&&Number.isFinite(as)){
    const mine=selectionIsAway?as:hs,theirs=selectionIsAway?hs:as;
    return `${p.result==='won'?'Won':'Lost'} ${mine}–${theirs}`;
  }
  if(!p.kickoff)return'';
  return Date.parse(p.kickoff)<=Date.now()?'result pending':kickIn(p.kickoff);
}
function renderWelcomeUpset(){
  const host=$('#welcomeUpset');if(!host)return;
  const u=(typeof MATCHDAY_ENGINE_UPSET!=='undefined')?MATCHDAY_ENGINE_UPSET:null;
  const p=u&&u.available?u.pick:null;
  const sport=(typeof currentSportKey==='function'?currentSportKey():'')||'';
  // Scoped to the board being shown: an NCAAF upset above an NCAAM board would
  // be a call about a sport the visitor is not looking at.
  if(!p||(sport&&String(p.sport||'').toLowerCase()!==sport)){host.hidden=true;host.innerHTML='';return}
  const model=Number(p.model_pct),market=Number(p.market_pct),gap=Number(p.disagreement_points);
  if(!Number.isFinite(model)){host.hidden=true;host.innerHTML='';return}
  const bar=(cls,label,v)=>`<div class="${cls}"><span>${label}</span><i style="width:${Math.max(2,Math.min(100,v))}%"></i><b>${Number.isFinite(v)?(label==='model'?modelPctLabel(v):v.toFixed(1)+'%'):'—'}</b></div>`;
  host.hidden=false;
  // Name the opponent, not the fixture: the selection is already the headline,
  // so "Iowa State Cyclones / Iowa State Cyclones at Iowa Hawkeyes" said it twice.
  const norm=v=>String(v||'').toLowerCase();
  const sel=norm(p.selection);
  const opponent=sel&&norm(p.home)===sel?p.away:(sel&&norm(p.away)===sel?p.home:`${p.away||''} at ${p.home||''}`);
  const away=sel&&norm(p.away)===sel;
  // The week's recorded call stays up after kickoff, so a countdown would read
  // "now" all Saturday night. Past kickoff it shows the result, or that one is
  // still to come.
  const when=upsetStatusText(p,away);
  // The strip shows the biggest call; the board card lists the rest.
  const others=Math.max(0,(u.picks||[]).length-1);
  host.innerHTML=`<div class="wuTop"><span>UPSET WATCH${others?` · +${others} more on the board`:''}</span>${Number.isFinite(gap)?`<em class="wuGap">+${gap.toFixed(1)} pts clear of the market</em>`:'<em>up to 3 calls a week</em>'}</div>`
    +`<div class="wuPick"><b>${esc(p.selection||'')}</b><span>${away?'at':'vs'} ${esc(opponent)}${when?` · ${esc(when)}`:''}</span></div>`
    +`<div class="wuBars">${bar('','model',model)}${Number.isFinite(market)?bar('mkt','market',market):''}</div>`
    +`<p class="wuNote">To watch and grade, not a recommended bet.</p>`;
}
// The record line under THE RECORD, summed from the scorecard's own graded
// totals. Absent data hides it -- the gate never states a number it cannot source.
function renderWelcomeRecord(){
  const host=$('#welcomeRecord');if(!host)return;
  const all=(typeof MATCHDAY_ENGINE_SCORECARD!=='undefined')?MATCHDAY_ENGINE_SCORECARD:null;
  const sports=Object.values(all?.sports||{}).filter(s=>s?.available);
  const w=sports.reduce((n,s)=>n+(Number(s.record?.wins)||0),0),l=sports.reduce((n,s)=>n+(Number(s.record?.losses)||0),0);
  if(!(w+l)){host.hidden=true;host.innerHTML='';return}
  host.hidden=false;
  host.innerHTML=`<b>${w}–${l}</b><span>${(100*w/(w+l)).toFixed(1)}% of graded picks correct</span>`;
}
function renderWelcomeStatusNote(){
  const host=$('#welcomeStatusNote');if(!host)return;
  const totals=scorecardTotals();
  host.innerHTML=`<p>The site covers college football and men's college basketball only. Fixtures on the
      board carry a model probability alongside the market's own number where one is priced${totals.lockMinutes?`, locked ${totals.lockMinutes} minutes before kickoff`:''}${totals.picks?` — ${totals.picks} of them have been graded against the result so far`:''}.</p>`;
}
// Slight parallax on the preview card. Pointer-only and opt-out aware, so it
// never interferes with touch scrolling or reduced-motion preferences.
function bindWelcomeTilt(){
  const card=document.querySelector('.welcomePreview');
  if(!card||card.dataset.tiltBound||prefersReducedMotion())return;
  if(!window.matchMedia?.('(hover:hover) and (pointer:fine)').matches)return;
  card.dataset.tiltBound='1';
  const reset=()=>{card.style.transform=''};
  card.addEventListener('pointermove',e=>{
    const r=card.getBoundingClientRect();
    const dx=(e.clientX-r.left)/r.width-0.5,dy=(e.clientY-r.top)/r.height-0.5;
    card.style.transform=`perspective(900px) rotateY(${dx*5.5}deg) rotateX(${-dy*5.5}deg) translateZ(6px)`;
  });
  card.addEventListener('pointerleave',reset);
  card.addEventListener('blur',reset,true);
}
function renderWelcome(){
  const gate=$('#welcomeGate');if(!gate)return;
  const dismissed=welcomeDismissed();gate.hidden=dismissed;document.body.classList.toggle('welcomeOpen',!dismissed);if(dismissed){runCarousel('welcome',null);return}
  renderWelcomeStats();renderWelcomeStatusNote();renderWelcomeUpset();renderWelcomeRecord();bindWelcomeTilt();
  // The card only ever shows a fixture the engine has priced. It is a model
  // read, so a game without one has nothing to say here -- an out-of-season
  // board (nothing 55 days out is priced) gets the standing panel below rather
  // than a fixture with an empty number beside it.
  const priced=(DATA.matches||[]).filter(m=>isVisibleUpcoming(m)&&(typeof engineReadFor==='function'&&engineReadFor(m)));
  const soonest=[...priced].sort(fixtureSort)[0],host=$('#welcomeNext');
  if(!host)return;
  if(!soonest){
    host.innerHTML=`<div class="welcomeFallback"><span class="welcomeFallbackKicker">BOARD READY</span><strong>Model reads appear as games are priced.</strong><p>Nothing on this board is priced yet. The scorecard, ratings and every graded pick are inside.</p><div aria-hidden="true"><i></i><i></i><i></i></div></div>`;
    const state=$('#welcomeFeedState');if(state)state.textContent='ANALYSIS';
    return;
  }
  // Soonest kickoff leads, then a small near-term pool behind it.
  const featured=nearTermPool(priced.filter(m=>m.id!==soonest.id),4)
    .sort((a,b)=>(b.watchability||0)-(a.watchability||0)).slice(0,4);
  const pool=[soonest,...featured];
  host.innerHTML=_welcomeCardHTML(soonest);
  runCarousel('welcome',pool,host,_welcomeCardHTML,4500);
  const state=$('#welcomeFeedState');if(state)state.textContent='PREGAME';
}
function landingHero(){
  // The engine's graded record, not the hand-typed block this used to read.
  const sc=typeof engineScorecard==='function'?engineScorecard():null;
  const gradedPicks=Number(sc?.record?.picks)||0;
  const slim=heroSeen();
  // What leads here is the property that is true regardless of how the model is
  // performing this month: the pick was published before kickoff and graded from
  // the record afterward. A bare W-L and a raw Brier score led instead, and both
  // mislead a first-time reader — a 139-129 record reads as a coin flip, and a
  // Brier score is unreadable without knowing that lower is better and that 0.25
  // is the do-nothing baseline. The full numbers, favourable or not, stay one
  // click away on the Scorecard, which has the room to give them context.
  // Both halves live in one baseline-aligned group: the count is set larger than
  // the words around it, so centring the two spans as separate flex items lined
  // up their boxes and left the second line's text visibly riding high.
  const rec=`<span class="heroRecLine">${gradedPicks?`<span class="heroRec"><b>${gradedPicks}</b> picks locked pregame and graded</span><span class="heroRec faintline">never edited after the result</span>`:`<span class="heroRec faintline">Model record begins as completed picks are graded</span>`}</span>`;
  if(slim)return `<div class="heroSlim">${rec}<button class="heroSlimLink" type="button" onclick="setView('score')">Open scorecard <span aria-hidden="true">→</span></button></div>`;
  return `<div class="heroBand">
    <img src="icon-192.png?v=4" class="heroLogo" alt="Matchday" width="192" height="192">
    <div class="heroTitle">Every pick, on the record.</div>
    <div class="heroSub">Locked before kickoff, graded after the final whistle, never edited in between. Free, and no ads.</div>
    <div class="heroRow">${rec}</div>
    <div class="heroActions">
      <button class="btmbtn heroBtn" onclick="heroDismiss()">Open the analysis</button>
      <button class="btmbtn heroBtn ghost" onclick="heroDismiss();setView('community')">Play against the model</button>
    </div>
  </div>`;
}
function enhanceMatchCards(host){
  host.querySelectorAll('.card .head').forEach(head=>{
    const card=head.closest('.card'),m=BYID[card?.dataset.id];
    if(isFavoriteMatch(m)){card.classList.add('favoriteMatch');if(!head.querySelector('.favoriteTag')){
      // Beside the star on an upcoming game: at the end it fell below the model line.
      const star=card.classList.contains('gameSplit')?head.querySelector('.metarow .wstar'):null;
      (star||head).insertAdjacentHTML(star?'afterend':'beforeend',`<span class="favoriteTag">${t('My team')}</span>`);
    }}
    head.setAttribute('role','button');head.setAttribute('tabindex','0');
    if(m)head.setAttribute('aria-label',`Open ${m.home?.name||'home'} versus ${m.away?.name||'away'}`);
    // This used to relabel the card's first `.pick` row as "Model" and rewrite
    // its note with `m.prediction`'s market and edge. Once a card carried both
    // prediction systems, the first row was the engine's pick, so the site
    // model's label and market numbers were stamped onto a different model's
    // pick -- which is how "MODEL Florida State 60.4%" came to sit above
    // "PICK SMU 53%". cardHTML now renders one pick row that labels and
    // annotates itself from its own source, so there is nothing to restate.
    if(m?.status==='FINISHED'){const when=card.querySelector('.center>.kick');if(when)when.textContent='FT'}
    head.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openMatchModal(card.dataset.id)}});
  });
}
// A fixture's own kickoff says nothing about whether the schedule around it is
// busy: between seasons, the nearest game can be months out. Widen the window
// in steps until enough candidates exist, so the welcome card and the in-focus
// rail feature this week's games when there are any and fall back gracefully
// when there are not.
const NEAR_TERM_WINDOWS_DAYS=[14,30,60,120];
function nearTermPool(matches,minCount){
  const now=Date.now();
  for(const days of NEAR_TERM_WINDOWS_DAYS){
    const cutoff=now+days*86400000;
    const within=matches.filter(m=>m.status==='LIVE'||(kickMs(m)&&kickMs(m)<=cutoff));
    if(within.length>=minCount)return within;
  }
  return matches;
}
// The merged "All college" board is gone, and with it the cross-sport marquee:
// watchability ranking, the per-competition round-robin and the widening
// near-term window all existed to stop one sport filling a shared strip. A
// single sport's board shows that sport's own schedule in kickoff order,
// grouped by horizon below.
// A schedule can reach months ahead, and a game 62 days out looked exactly like
// one tomorrow, leaving the whole board reading as stale. Group by horizon so a
// quiet week is legible as a quiet week.
// One heading per calendar day, in the visitor's own time zone, after
// anything in play. The old horizons ("Today", "This week", "Further ahead")
// put Thursday night and Saturday noon under one label, so a week's slate read
// as one long list. Order inside a day is the order handed in (favourites
// pinned, then kickoff).
function boardDayKey(ms){const d=new Date(ms);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function boardDayLabel(key,now){
  const [y,mo,d]=key.split('-').map(Number),day=new Date(y,mo-1,d);
  const today=new Date(now);today.setHours(0,0,0,0);
  const diff=Math.round((day-today)/86400000);
  const date=day.toLocaleDateString(uiLocale(),{month:'short',day:'numeric'});
  const weekday=day.toLocaleDateString(uiLocale(),{weekday:'long'});
  if(diff===0)return `Today · ${weekday}, ${date}`;
  if(diff===1)return `Tomorrow · ${weekday}, ${date}`;
  return `${weekday} · ${date}`;
}
function groupedBoardHTML(list){
  const now=Date.now(),buckets=new Map();
  list.forEach(m=>{
    const ms=kickMs(m);
    // An unannounced kickoff belongs to its Eastern calendar date, and sits
    // after that day's timed games.
    const key=ms?'1-'+(kickoffTimeTbd(m)?easternDayKey(ms):boardDayKey(ms)):'2-tbd';
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(m);
  });
  buckets.forEach(games=>games.sort((a,b)=>Number(kickoffTimeTbd(a))-Number(kickoffTimeTbd(b))));
  return [...buckets.keys()].sort().map(key=>{
    const games=buckets.get(key);
    const label=key==='2-tbd'?'Date to be announced':boardDayLabel(key.slice(2),now);
    return `<div class="boardHorizon"><span>${esc(label)}</span><i>${games.length} ${games.length===1?'game':'games'}</i></div>`+games.map(cardHTML).join('');
  }).join('');
}

// The games-first summary deliberately reads the same engine handoff as
// the fixture card and expanded view. Do not fill its gaps from m.prediction:
// that is a different forecast system and previously produced contradictory
// picks on the same fixture.
function gamesBoardRead(m){
  const read=typeof engineReadFor==='function'?engineReadFor(m):null;
  if(!read)return null;
  const number=v=>v==null||v===''?null:(Number.isFinite(Number(v))?Number(v):null);
  const model=number(read.model_pct),market=number(read.market_pct);
  if(!read.pick_name||model==null)return null;
  const supplied=number(read.edge_points);
  return {match:m,pick:read.pick_name,model,market,
    difference:market==null?null:(supplied==null?model-market:supplied)};
}
// The game Research features (featuredPick), so Home and Research never name
// different games when the engine's game of the week is not on the board.
function sitewideFeaturedRead(reads){
  const fp=typeof featuredPick==='function'?featuredPick(currentSportKey()==='ncaam'):null;if(!fp)return null;
  const h=fp.m.home?.name||fp.m.home||fp.p.home,a=fp.m.away?.name||fp.m.away||fp.p.away;
  return reads.find(r=>(bbNameMatches(r.match.home?.name,h)&&bbNameMatches(r.match.away?.name,a))||(bbNameMatches(r.match.home?.name,a)&&bbNameMatches(r.match.away?.name,h)))||null;
}
function featuredMatchupRead(reads){
  // The engine's game of the week is selected for two strong, closely rated
  // teams, not for the largest edge or simply the earliest kickoff.
  const game=(typeof MATCHDAY_ENGINE_GAME_OF_THE_WEEK!=='undefined'
    &&MATCHDAY_ENGINE_GAME_OF_THE_WEEK.available)?MATCHDAY_ENGINE_GAME_OF_THE_WEEK.game:null;
  if(!game)return null;
  return reads.find(read=>{
    const m=read.match;
    if(String(m.kickoff||'').slice(0,10)!==String(game.kickoff||'').slice(0,10))return false;
    return (bbNameMatches(m.home?.name,game.home?.team)&&bbNameMatches(m.away?.name,game.away?.team))
      ||(bbNameMatches(m.home?.name,game.away?.team)&&bbNameMatches(m.away?.name,game.home?.team));
  })||null;
}
const TEAM_LOGO_FILES={
  'Texas Longhorns':'texas.png','Georgia Bulldogs':'georgia.png','Miami Hurricanes':'miami.png','Ole Miss Rebels':'oleMiss.png','Ohio State Buckeyes':'ohioState.png','Notre Dame Fighting Irish':'notreDame.png','Indiana Hoosiers':'indiana.png','Alabama Crimson Tide':'alabama.png','BYU Cougars':'byu.png','USC Trojans':'usc.png','Texas Tech Red Raiders':'texasTech.png','LSU Tigers':'lsu.png','Utah Utes':'utah.png','Louisville Cardinals':'louisville.png','Iowa Hawkeyes':'iowa.png','Penn State Nittany Lions':'pennState.png','Tennessee Volunteers':'tennessee.png','Florida Gators':'florida.png','Missouri Tigers':'missouri.png','Mississippi State Bulldogs':'mississippiState.png','Kentucky Wildcats':'kentucky.png','Houston Cougars':'houston.png','SMU Mustangs':'smu.png','Michigan Wolverines':'michigan.png','Duke Blue Devils':'duke.png','Coastal Carolina Chanticleers':'coastalCarolina.png','Liberty Flames':'liberty.png'
};
Object.assign(TEAM_LOGO_FILES,{
  Texas:'texas.png',Georgia:'georgia.png',Miami:'miami.png','Ole Miss':'oleMiss.png','Ohio State':'ohioState.png','Notre Dame':'notreDame.png',Indiana:'indiana.png',Alabama:'alabama.png',BYU:'byu.png',USC:'usc.png','Texas Tech':'texasTech.png',LSU:'lsu.png',Utah:'utah.png',Louisville:'louisville.png',Iowa:'iowa.png','Penn State':'pennState.png',Tennessee:'tennessee.png',Florida:'florida.png',Missouri:'missouri.png','Mississippi State':'mississippiState.png',Kentucky:'kentucky.png',Houston:'houston.png',SMU:'smu.png',Michigan:'michigan.png',Duke:'duke.png','Coastal Carolina':'coastalCarolina.png',Liberty:'liberty.png',
  Louisiana:'louisianaLafayette.png','UL Monroe':'louisianaMonroe.png','Louisiana Tech':'LouisianaTech.png',
  'Miami (OH)':'miamiOH.png',UConn:'connecticut.png','NC State':'ncState.png',
  'App State':'appalachianState.png','Southern Miss':'southernMississippi.png',FIU:'floridaIntl.png',
  FAU:'floridaAtlantic.png',NIU:'northernIllinois.png',UTSA:'texasSanAntonio.png',
  'Sam Houston':'samHoustonState.png','UT Martin':'tennesseeMartin.png',McNeese:'mcNeeseState.png',
  'Boston College':'boston.png','East Tennessee State':'eastTennessee.png','Florida A&M':'floridaAM.png',
  'Florida International':'floridaIntl.png','Houston Christian':'houstonBaptist.png',Nicholls:'nichollsState.png',
  'North Carolina A&T':'northCarolinaAT.png','San José State':'sanJoseState.png','SE Louisiana':'southeasternLouisiana.png',
  'Texas A&M':'texasAM.png','The Citadel':'citadel.png',UAlbany:'albany.png',
  'Michigan State':'michiganState.png','Michigan State Spartans':'michiganState.png',
  'Florida Atlantic':'floridaAtlantic.png','Florida Atlantic Owls':'floridaAtlantic.png',
  'Georgia Southern':'georgiaSouthern.png','Georgia Southern Eagles':'georgiaSouthern.png',
  'Georgia State':'georgiaState.png','Georgia State Panthers':'georgiaState.png',
  TCU:'TCU.png',"Hawai'i":'hawaii.png','Oklahoma State':'OklahomaState.png',
  Pennsylvania:'penn.png',Grambling:'gramblingState.png',Presbyterian:'presbyterianCollege.png','William & Mary':'williamMary.png'
});
// No team logos are served. School marks are trademarks Matchday has no
// licence to redistribute (owner rule 2026-12-14), so every team is drawn as
// its initials. Candidates are filtered to this empty list, so no page ever
// requests a logo file.
const TEAM_LOGO_AVAILABLE=new Set([]);
const _INFERRED_LOGO_CACHE=new Map();
function inferredTeamLogoFile(name){
  const label=String(name||'');
  const hit=_INFERRED_LOGO_CACHE.get(label);
  if(hit!==undefined)return hit;
  const words=label.replace(/&/g,' and ').replace(/[^A-Za-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);
  const file=words.length?words.map((word,i)=>i?word[0].toUpperCase()+word.slice(1):word.toLowerCase()).join('')+'.png':'';
  _INFERRED_LOGO_CACHE.set(label,file);
  return file;
}
// Hoisted out of the function: these never change, and rebuilding the set and
// the entry list on every call made the fixture merge quadratic in wall time.
const _DISTINCT_SCHOOL_WORD=new Set(['state','tech','university','college','international','christian','baptist','a&m','a']);
const _safeLogoSuffix=remaining=>!_DISTINCT_SCHOOL_WORD.has(String(remaining||'').toLowerCase());
// Longest school name first, so the prefix search can keep its ordering without
// re-sorting the table on every lookup.
const _TEAM_LOGO_ENTRIES=Object.entries(TEAM_LOGO_FILES).sort((a,b)=>b[0].length-a[0].length);
// The snapshot merge asks for the same few hundred schools millions of times.
// The computed list is kept and handed out as a copy, because callers such as
// teamMark() shift entries off the array they are given.
const _LOGO_CANDIDATE_CACHE=new Map();
function teamLogoCandidates(name){
  const label=String(name||'').trim();
  let candidates=_LOGO_CANDIDATE_CACHE.get(label);
  if(candidates===undefined){
    const words=label.replace(/&/g,' and ').replace(/[^A-Za-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);
    const exact=TEAM_LOGO_FILES[label];
    // Every candidate is a school name the label starts with, tried longest
    // first whether it comes from the mapped table or from the words: "Utah
    // Valley" must be tried before a mapped "Utah", or Utah Valley wears the
    // Utes' mark (likewise Florida Gulf Coast, Texas A&M-Corpus Christi). A
    // mapped name wins a tie, because the map exists to correct inference.
    const ranked=[];
    for(let end=words.length;end>0;end--)if(_safeLogoSuffix(words[end]))ranked.push([words.slice(0,end).join(' ').length,1,inferredTeamLogoFile(words.slice(0,end).join(' '))]);
    for(const [school,file] of _TEAM_LOGO_ENTRIES){
      if(label.startsWith(school+' ')&&_safeLogoSuffix(label.slice(school.length).trim().split(/\s+/)[0]))ranked.push([school.length,0,file]);
    }
    ranked.sort((a,b)=>(b[0]-a[0])||(a[1]-b[1]));
    candidates=[...new Set([exact,...ranked.map(r=>r[2])].filter(Boolean))];
    _LOGO_CANDIDATE_CACHE.set(label,candidates);
  }
  // Display only: files the site serves. primaryTeamLogo() below stays on the
  // unfiltered list, because it doubles as a school identity key.
  return candidates.filter(f=>TEAM_LOGO_AVAILABLE.has(f));
}
// The fixture merge only ever wants the first candidate, and copying the array
// for each of a few million comparisons is itself most of the cost.
function primaryTeamLogo(name){
  const label=String(name||'').trim();
  let candidates=_LOGO_CANDIDATE_CACHE.get(label);
  if(candidates===undefined){teamLogoCandidates(label);candidates=_LOGO_CANDIDATE_CACHE.get(label)}
  return candidates[0];
}
function teamLogoFallback(img){
  const remaining=String(img.dataset.logoFallback||'').split('|').filter(Boolean);
  if(remaining.length){img.dataset.logoFallback=remaining.slice(1).join('|');img.src='team-logos/'+remaining[0];return}
  img.hidden=true;img.nextElementSibling.hidden=false;
}
// School colours (1214U): a disc in the primary colour with the school's
// abbreviation in its second colour, from team-colors.js (CollegeFootballData /
// CollegeBasketballData team facts). When the two colours are too close to
// read, the letters switch to white or black, whichever reads better.
const _TEAM_COLOR_CACHE=new Map();
function _lum(hex){const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]}
function _contrast(a,b){const x=_lum(a),y=_lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function teamColors(name){
  const label=String(name||'');
  if(_TEAM_COLOR_CACHE.has(label))return _TEAM_COLOR_CACHE.get(label);
  const table=window.TEAM_COLORS||{};
  // The table lists every school with and without its mascot, so a longer name
  // that is not in it is another school: cutting words gave Virginia-Lynchburg
  // Virginia's letters and colours (1225K).
  // Finals write "Florida St Seminoles"; two schools go by two names.
  const key=teamKey(label).replace(/(?!^)\bst\b/,'state').replace('sam houston state','sam houston').replace('southern mississippi','southern miss');
  const row=table[teamKey(label)]||table[key]||table[key.replace(/ university$/,'')]||null;
  let out=null;
  if(row){
    const [bg,second,abbr]=row,white='#ffffff',black='#111111';
    const best=_contrast(bg,white)>=_contrast(bg,black)?white:black;
    const fg=second&&_contrast(bg,second)>=3?second:best;
    // A near-black disc vanishes on the dark interface: ring it in its own second colour.
    out={bg,fg,abbr:abbr||null,ring:_lum(bg)<.04?fg:'rgba(255,255,255,.22)'};
  }
  _TEAM_COLOR_CACHE.set(label,out);
  return out;
}
function teamLetters(name){
  const c=teamColors(name);
  if(c&&c.abbr)return c.abbr;
  // No listed letters: initials, or the start of a one-word name. "(TN)" is not
  // a word, but tells Notre Dame (Md) from Notre Dame.
  const s=String(name||''),place=(s.match(/\(([A-Za-z]{2})\)/)||[])[1]||'';
  const words=s.replace(/\([^)]*\)/g,' ').replace(/['‘’ʻʼ.]/g,'').split(/[^\p{L}\p{N}]+/u).filter(w=>w&&!/^(of|the|and|university)$/i.test(w));
  if(words.length<2)return (words[0]||'?').slice(0,4).toUpperCase();
  return (words.slice(0,4).map(w=>w[0]).join('')+(words.length===2?place:'')).toUpperCase();
}
function teamColorStyle(name){const c=teamColors(name);return c?` style="--tm-bg:${c.bg};--tm-fg:${c.fg};--tm-ring:${c.ring}"`:''}
function teamMark(name,extra=''){
  const candidates=teamLogoCandidates(name),file=candidates.shift()||'';
  const letters=teamLetters(name),tc=(teamColors(name)?' tc':'')+(letters.length>3?' l4':'');
  if(!file)return `<span class="teamMark${tc} ${esc(extra)}"${teamColorStyle(name)}><span class="teamMonogramText" aria-hidden="true">${esc(letters)}</span></span>`;
  return `<span class="teamMark ${esc(extra)}"><img src="team-logos/${esc(file)}" data-logo-fallback="${esc(candidates.join('|'))}" alt="" width="32" height="32" loading="lazy" onerror="teamLogoFallback(this)"><span class="teamMonogramText" hidden aria-hidden="true">${esc(letters)}</span></span>`;
}
function gamesSummaryHTML(active,options={}){
  const sport=SPORT_LABELS[currentSportKey()]||DATA.competition||'College sports';
  const weekEnd=Date.now()+7*86400000;
  const week=active.filter(m=>m.status==='LIVE'||(kickMs(m)&&kickMs(m)<=weekEnd));
  const reads=week.map(gamesBoardRead).filter(Boolean);
  const comparable=reads.filter(r=>r.market!=null&&r.difference!=null);
  const featured=featuredMatchupRead(reads)
    ||sitewideFeaturedRead(reads)
    ||[...comparable].sort((a,b)=>fixtureSort(a.match,b.match))[0]
    ||[...reads].sort((a,b)=>fixtureSort(a.match,b.match))[0]
    ||(week[0]&&{match:week[0],pick:'',model:null,market:null,difference:null});
  let top=[...comparable].sort((a,b)=>Math.abs(b.difference)-Math.abs(a.difference)||fixtureSort(a.match,b.match)).slice(0,6);
  // A list whose only game is the featured game repeats the numbers right
  // above it (football's Army-Navy week, Build 1207C): leave it out.
  const onlyFeatured=top.length===1&&!!featured&&top[0].match===featured.match;
  if(onlyFeatured)top=[];
  const feature=featured?gamesFeaturedHTML(featured):`<div class="gamesEmpty">No games in the next seven days. The full schedule remains below.</div>`;
  return `<section class="gamesLandingHead"><span>GAMES</span><h1>${esc(sport)}</h1></section>`
    // Home's Spotlight already leads with the game of the week (1211D); the
    // block below only stands in when the Spotlight's feed failed to load.
    +(!featured||options.spotlight&&SPOT_FEED!==null?'':`<section class="gamesFeatured"><div class="gamesSectionHead"><span>This week's featured game</span><small>${featured?.model!=null?'Model forecast':'Next 7 days'}</small></div>${feature}${onlyFeatured?`<button type="button" class="gamesTextLink gamesFeaturedAll" onclick="openAllGames()">View all games <span aria-hidden="true">→</span></button>`:''}</section>`)
    // Home draws neither the market card grid (removed 1211N) nor the record,
    // calls and seeds row (removed 1211L), both at the owner's request: their
    // numbers live on Research, Scorecard, Results and Bracketology.
    +(options.spotlight?'':`<div class="gamesSupportGrid${options.spotlight||onlyFeatured?' fewComparisons':top.length?top.length<4?' fewComparisons':'':' noComparisons'}">${top.length&&!options.spotlight?`<div class="gamesMainCol">${gamesDifferencesHTML(top)}<div class="gamesSideCol gamesSideSpill"></div></div>`:''}<div class="gamesSideCol">${gamesRecordHTML()}${gamesNotableHTML()}${gamesBracketHTML()}</div></div>`);
}
function homeLatestReactionHTML(){
  if(!window.MATCHDAY_REACTIONS_ENABLED)return "";
  // The builder orders published entries newest first; drafts never enter this feed.
  const post=(window.MATCHDAY_REACTIONS||[])[0];
  if(!post)return '';
  const date=new Date(post.date+'T12:00:00').toLocaleDateString(typeof uiLocale==='function'?uiLocale():'en-US',{month:'long',day:'numeric',year:'numeric'});
  const href='reactions/'+encodeURIComponent(post.slug)+'.html';
  return `<section class="homeLatestReaction reactionCard" aria-labelledby="homeReactionTitle"><div class="reactionKicker">LATEST REACTION · <time datetime="${esc(post.date)}">${esc(date)}</time></div><h2 id="homeReactionTitle"><a href="${esc(href)}">${esc(post.title)}</a></h2><p>${esc(post.summary)}</p><div class="homeReactionLinks"><a class="reactionRead" href="${esc(href)}" aria-label="Read reaction: ${esc(post.title)}">Read reaction <span aria-hidden="true">↗</span></a><a class="reactionRead" href="?view=reactions">All reactions <span aria-hidden="true">→</span></a></div></section>`;
}
/* "This week" is the calendar week, Monday to Sunday in Central time, the same
   week the weekly update publishes. It used to be the next seven rolling days
   of unfinished games: on a Saturday that counted 43 games left in Week 11
   plus 57 of Week 12 and showed 100. */
// toLocaleDateString() builds a new Intl formatter on every call, and Home's
// week count calls this for every result of the season against every listed
// game: 6.5s of an 8s Home render on the basketball board. One formatter, and
// a cache per clock hour -- Central's UTC offsets are whole hours, so every
// instant in an hour falls on the same Central date.
const _CENTRAL_DAY_FMT=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
const _CENTRAL_DAY_CACHE=new Map();
function centralDayKey(ms){
  const t=new Date(ms).getTime();
  if(!Number.isFinite(t))return new Date(ms).toLocaleDateString('en-CA',{timeZone:'America/Chicago'});
  const hour=Math.floor(t/3600000);
  let key=_CENTRAL_DAY_CACHE.get(hour);
  if(key===undefined){key=_CENTRAL_DAY_FMT.format(t);if(_CENTRAL_DAY_CACHE.size>20000)_CENTRAL_DAY_CACHE.clear();_CENTRAL_DAY_CACHE.set(hour,key)}
  return key;
}
function centralWeekKeys(now=Date.now()){
  const today=new Date(centralDayKey(now)+'T12:00:00Z'),back=(today.getUTCDay()+6)%7;
  return new Set(Array.from({length:7},(_,i)=>new Date(today.getTime()+(i-back)*86400000).toISOString().slice(0,10)));
}
function inCentralWeek(kickoff,keys){const t=Date.parse(kickoff||'');return Number.isFinite(t)&&keys.has(centralDayKey(t))}
/* Every game this week, finished ones included. The hourly feed keeps only the
   newest finals (40 for basketball, against ~280 a week), so finished games the
   board no longer lists come from the engine's results for the season. */
function weekGameCount(matches,keys=centralWeekKeys()){
  const listed=(matches||[]).filter(m=>inCentralWeek(m.kickoff,keys));
  const same=(a,b)=>typeof bbNameMatches==='function'?bbNameMatches(a,b):String(a||'').toLowerCase()===String(b||'').toLowerCase();
  const sport=currentSportKey();
  const results=typeof MATCHDAY_ENGINE_RESULTS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_RESULTS)?MATCHDAY_ENGINE_RESULTS:[];
  const extra=results.filter(r=>r.sport===sport&&inCentralWeek(r.kickoff,keys)).filter(r=>{
    const day=centralDayKey(Date.parse(r.kickoff));
    return !listed.some(m=>centralDayKey(kickMs(m))===day&&(
      (same(r.home,m.home?.name||m.home)&&same(r.away,m.away?.name||m.away))||
      (same(r.home,m.away?.name||m.away)&&same(r.away,m.home?.name||m.home))));
  });
  return listed.length+extra.length;
}
/* Spotlight (1211C): the top of Home, and the site's front door since the
   separate welcome page was retired. A banner that steps through what is
   happening across both sports -- the CFP bracket challenge, the game of the
   week, a featured game, the bracketology field -- the sport on screen first,
   with a dot for each slide (the thumbnail row went in 1226G). Built from welcome_feed.json (pipeline/build_welcome_feed.py),
   so it shows both sports whichever one the visitor has open. No slide
   animates in; a slide changes in place. */
let SPOT_FEED,SPOT_LOADING=null,SPOT_SLIDE=0,SPOT_TIMER=0,SPOT_HELD=0,SPOT_SPORT='';
function spotlightFeed(){
  if(!SPOT_LOADING)SPOT_LOADING=fetch('welcome_feed.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>(SPOT_FEED=d));
  return SPOT_LOADING;
}
const SPOT_TZ='America/New_York';
function spotWhen(iso){
  const d=new Date(iso);if(isNaN(d))return '';
  // The visitor's own clock, like every game card: Eastern here and local there
  // gave one game two start times (1225K).
  // A game nearly a week out names its date: "Wed" alone reads as today's.
  const far=d-Date.now()>5*864e5;
  return d.toLocaleString('en-US',{weekday:'short',...(far?{month:'short',day:'numeric'}:{}),hour:'numeric',minute:'2-digit',timeZoneName:'short'}).replace(/,/g,'');
}
function spotDay(iso){const d=new Date(iso);return isNaN(d)?'':d.toLocaleDateString('en-US',{timeZone:SPOT_TZ,month:'short',day:'numeric'})}
// Team colours and letters stand in for round badges on Home (owner, 2026-12-22):
// a slanted two-team split, and slanted columns for the No. 1 seeds.
function spotColour(t){return (teamColors(t.name||t.short)||{bg:'#2f3b4c'}).bg}
// A row in the team's own colour, darkened step by step until white text reads on it.
function teamRowColour(name){return whiteTextColour(spotColour({name}))}
function whiteTextColour(colour){
  const from=[1,3,5].map(i=>parseInt(colour.slice(i,i+2),16)),to=[12,17,24];
  for(let k=.88;;k-=.04){
    const hex='#'+from.map((v,i)=>Math.round(v*k+to[i]*(1-k)).toString(16).padStart(2,'0')).join('');
    if(k<.3||_contrast(hex,'#ffffff')>=4.6)return hex;
  }
}
// The same colour lifted until a thin line of it shows on a dark card; the hue stays.
const _LINE_COLOURS=new Map();
function teamLineColour(name){
  if(_LINE_COLOURS.has(name))return _LINE_COLOURS.get(name);
  const [r,g,b]=[1,3,5].map(i=>parseInt(spotColour({name}).slice(i,i+2),16)/255),hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
  let l=(hi+lo)/2;const s=d?d/(1-Math.abs(2*l-1)):0,h=d?60*(hi===r?((g-b)/d+6)%6:hi===g?(b-r)/d+2:(r-g)/d+4):0;
  const hex=()=>{const a=s*Math.min(l,1-l);return '#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join('')};
  let out=hex();while(_contrast(out,'#111821')<3&&l<.95){l+=.03;out=hex()}
  _LINE_COLOURS.set(name,out);return out;
}
function spotSplit(a,b){return `<span class="spotSplit" style="--a:${spotColour(a)};--b:${spotColour(b)}" aria-hidden="true"><i>${esc(teamLetters(a.name||a.short))}</i><i>${esc(teamLetters(b.name||b.short))}</i></span>`}
function spotColumns(teams,note,extra=()=>''){return `<div class="spotSeeds">${teams.map(t=>`<div class="spotSeed${extra(t)}" style="--a:${spotColour(t)}"><i aria-hidden="true">${esc(teamLetters(t.name||t.short))}</i><b>${esc(t.short)}</b><small>${esc(note(t))}</small></div>`).join('')}</div>`}
function spotName(t){return `${t.rank?`<span class="spotRank">#${esc(t.rank)}</span> `:''}${esc(t.short)}`}
// A neutral-site game has no host, so it reads "vs".
function spotAt(g){return g.neutral===true?'vs':'at'}
function spotPct(v){return modelPctLabel(v)}
// The game slides' picture (owner's pick, 2026-12-23): the real court or field
// from above, each team's end in its colour. The model's chance stays in the
// sentence beside it: on the picture nobody could tell whose it was.
function spotCourtHTML(l,r,at,sport,label){
  // Black and near-black schools get a slate, or their end vanishes into the page.
  const base=t=>{const c=(teamColors(t.name||t.short)||{bg:'#2f3b4c'}).bg,v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));return Math.max(...v)<48?'#44505f':c};
  const word=t=>teamLetters(t.name||t.short),wide=w=>[...w].reduce((n,ch)=>n+(ch==='I'?.27:/[MW]/.test(ch)?.68:.47),0);
  // One size for both, so neither team looks bigger than the other.
  const size=Math.round(Math.min(118,215/Math.max(wide(word(l)),wide(word(r)))));
  const side=(t,right)=>{
    const school=homeShort(t.name||t.short),full=String(t.short||''),nick=full.startsWith(school+' ')?full.slice(school.length+1):'',name=`${t.rank?`#${t.rank} `:''}${school}`;
    const x=right?662:28,a=right?'end':'start',fit=(max,room)=>Math.min(max,Math.floor(room/(name.length*.45)));
    return `<text x="${right?535:155}" y="${190+Math.round(size*.36)}" text-anchor="middle" font-size="${size}" fill="#f4f6f8">${esc(word(t))}</text>`
      +`<text class="spotCourtName" style="--d:${fit(28,300)}px;--m:${fit(40,305)}px" x="${x}" y="326" text-anchor="${a}" fill="#fff">${esc(name)}</text>`
      +`<text class="spotCourtSub" x="${x}" y="354" text-anchor="${a}">${nick?`<tspan class="spotCourtNick">${esc(nick)}${t.record?' · ':''}</tspan>`:''}${esc(t.record||'')}</text>`;
  };
  const end=(id,c)=>`<linearGradient id="${id}" x2="0" y2="1"><stop style="stop-color:color-mix(in srgb,${c} 74%,#10161f)"/><stop offset="1" style="stop-color:color-mix(in srgb,${c} 46%,#05070b)"/></linearGradient>`;
  const ticks=[0,128,243,371].map(y=>Array.from({length:51},(_,k)=>`M${(46+k*11.96).toFixed(1)} ${y}v9`).join('')).join('');
  const lines=sport==='ncaam'
    ?'<rect x="12" y="12" width="666" height="356" rx="4"/><path d="M345 12V368M12 128H128V252H12M678 128H562V252H678M128 146a44 44 0 0 1 0 88M562 146a44 44 0 0 0 0 88M12 36H60C230 80 230 300 60 344H12M678 36H630C460 80 460 300 630 344H678"/><circle cx="345" cy="190" r="62"/>'
    :`<path d="${Array.from({length:11},(_,k)=>`M${(46+k*59.8).toFixed(1)} 0V380`).join('')}${ticks}"/>`;
  return `<div class="spotPanel spotCourt"><svg viewBox="0 0 690 380" role="img" aria-label="${esc(label)}"><defs>${end('spotLeft',base(l))}${end('spotRight',base(r))}
      <linearGradient id="spotFoot" x2="0" y2="1"><stop offset=".5" stop-color="#05070b" stop-opacity="0"/><stop offset="1" stop-color="#05070b" stop-opacity=".86"/></linearGradient></defs>
    <rect width="345" height="380" fill="url(#spotLeft)"/><rect x="345" width="345" height="380" fill="url(#spotRight)"/>
    ${sport==='ncaam'?'':'<path d="M0 0H46V380H0ZM644 0H690V380H644Z" fill="#000" fill-opacity=".28"/>'}<g fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3">${lines}</g>
    <rect width="690" height="380" fill="url(#spotFoot)"/>
    <circle cx="345" cy="190" r="46" fill="#0a0e14" stroke="#aeb6c0" stroke-width="3"/><text x="345" y="204" text-anchor="middle" font-size="38" fill="#f4f6f8">${esc(at)}</text>
    ${side(l,false)}${side(r,true)}</svg></div>`;
}
function spotGameSlide(g,kicker){
  const pickHome=g.pick===g.home.short,first=pickHome?g.home:g.away,second=pickHome?g.away:g.home;
  const title=g.market_pct!=null?`${esc(first.short)} <em>vs ${esc(second.short)}</em>`:`${esc(g.away.short)} <em>${spotAt(g)} ${esc(g.home.short)}</em>`;
  const lead=`The model gives ${esc(g.pick)} a ${spotPct(g.model_pct)} chance${g.market_pct!=null?`. The market's chance is ${spotPct(g.market_pct)}`:''}.`;
  // Named, because a football game leads Home while Basketball is chosen, and
  // Arizona-Duke could be either.
  const sport=g.sport==='ncaam'?'Basketball':'Football';
  return {sport:g.sport,view:'matches',
    kicker:`${sport} · ${kicker} · ${spotWhen(g.kickoff)}`,title,lead,
    actions:[['Open the game','matches'],['Make your pick','pick']],game:g,
    panel:g.market_pct!=null?spotCourtHTML(first,second,'vs',g.sport,`${first.short} vs ${second.short}`):spotCourtHTML(g.away,g.home,spotAt(g),g.sport,`${g.away.short} ${spotAt(g)} ${g.home.short}`)};
}
// The feed is written when the site is built; the cards below read the live pick. One
// game must not show two chances, two start times or two records (50.1% over 52.5%, 2027-01-02).
function spotGameNow(g){
  const list=typeof MATCHDAY_ENGINE_PICKS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_PICKS)?MATCHDAY_ENGINE_PICKS:[];
  const p=list.find(x=>x.sport===g.sport&&x.home===g.home.name&&x.away===g.away.name&&x.model_pct!=null&&Math.abs(Date.parse(x.kickoff)-Date.parse(g.kickoff))<3*864e5);
  if(!p)return g;
  const m=DATA&&currentSportKey()===g.sport?homeFindMatch(p):null,games=r=>String(r||'').split(/[-–]/).reduce((n,x)=>n+(Number(x)||0),0);
  const team=t=>{const side=[m?.home,m?.away].find(x=>x&&homeSame(x.name,t.name)),now=side?teamRecordText(side):'';return games(now)>games(t.record)?{...t,record:now}:t};
  return {...g,kickoff:p.kickoff,home:team(g.home),away:team(g.away),pick:(p.pick==='h'?g.home:g.away).short,
    model_pct:p.model_pct,...(g.market_pct!=null&&p.market_pct!=null?{market_pct:p.market_pct}:{})};
}
function spotlightSlides(f){
  const out=[];if(!f)return out;
  const here=currentSportKey()==='ncaam'?'ncaam':'ncaaf';
  const cfp=f.cfp;
  if(cfp&&cfp.open&&(cfp.seeds||[]).length){
    const n=cfp.seeds.length,word={12:'Twelve',8:'Eight',4:'Four'}[n]||n,top=cfp.seeds.slice(0,4),rest=cfp.seeds.slice(4);
    out.push({sport:'ncaaf',kicker:`CFP bracket challenge · locks ${spotDay(cfp.lock_at)}`,
      title:`${word} teams.<br><em>One bracket.</em>`,
      lead:`Pick every round of the College Football Playoff, then see how your bracket does against the model's, which is frozen in public.`,
      actions:[['Fill your bracket','bracket'],['CFP rankings','groups']],
      panel:`<div class="spotPanel spotField spotSeedPanel"><div class="spotPanelHead"><span>The field</span><small>Byes · seeds 1–4</small></div>
        ${spotColumns(top,t=>t.short===cfp.model_champion?`Model's pick`:`${t.seed} seed`,t=>t.short===cfp.model_champion?' champ':'')}
        ${rest.length?`<div class="spotPanelHead"><span>First round</span><small>Seeds 5–${n}</small></div><div class="spotRest" style="--n:${rest.length}">${rest.map(t=>`<span title="${esc(t.seed)} ${esc(t.short)}" style="--a:${spotColour(t)}">${esc(teamLetters(t.name||t.short))}</span>`).join('')}</div>`:''}</div>`});
  }
  if(f.game_of_the_week)out.push(spotGameSlide(spotGameNow(f.game_of_the_week),'Game of the week'));
  const feat=(f.featured||[]).find(g=>g.sport===here&&Date.parse(g.kickoff)>Date.now())||(f.featured||[])[0];
  if(feat)out.push(spotGameSlide(spotGameNow(feat),'Featured game'));
  const bk=f.bracketology;
  if(bk&&(bk.one_seeds||[]).length){
    out.push({sport:'ncaam',kicker:`Bracketology · updated ${spotDay(bk.as_of)}`,
      title:`The field of ${esc(bk.field_size||68)},<br><em>projected.</em>`,
      lead:`Every seed line for March, rebuilt from the model as results come in.`,
      actions:[['See the bracket','bracket']],
      panel:`<div class="spotPanel spotSeedPanel"><div class="spotPanelHead"><span>Projected No. 1 seeds</span><small>Men's basketball</small></div>
        ${spotColumns(bk.one_seeds,t=>t.region||'No. 1 seed')}</div>`});
  }
  // The sport on screen leads (owner, 2026-12-23); the other sport still gets its turn.
  return [...out.filter(x=>x.sport===here),...out.filter(x=>x.sport!==here)].slice(0,4);
}
function spotlightGo(sport,view){
  const sel=$('#sportSel');
  setView(view);
  if(sel&&sel.value!==sport){sel.value=sport;changeSport(sport)}
}
// "Open the game" opens that game's window, not the Games list (1211J). The
// feed carries kickoff and names, not the match id, so the match is found in
// the sport's own data once it has loaded; without a match it falls back to
// the list.
function spotGameAttrs(g){return `data-sport="${esc(g.sport)}" data-kick="${esc(g.kickoff)}" data-home="${esc(g.home.name||g.home.short)}" data-away="${esc(g.away.name||g.away.short)}" data-home-short="${esc(g.home.short)}" data-away-short="${esc(g.away.short)}"`}
function spotGameKey(g){return {kick:g.kickoff,home:g.home.name||g.home.short,away:g.away.name||g.away.short,homeShort:g.home.short,awayShort:g.away.short}}
function spotMatch(d){
  const same=(a,b)=>homeSame(a,b);
  return (DATA?.matches||[]).find(m=>{
    const kickOk=Math.abs(new Date(m.kickoff)-new Date(d.kick))<36e5;
    const h=m.home?.name,a=m.away?.name;
    const pair=(x,y)=>(same(h,x)||same(h,y))&&(same(a,x)||same(a,y));
    return kickOk&&(pair(d.home,d.away)||pair(d.homeShort,d.awayShort)||same(h,d.home)||same(h,d.homeShort));
  });
}
// "Make your pick" opens the same window with the first team's button focused.
function spotlightOpenGame(d,pick=false){
  const sel=$('#sportSel'),want=d.sport==='ncaam'?'NCAAM':'NCAAF';
  if(sel&&sel.value!==d.sport){sel.value=d.sport;changeSport(d.sport);if(typeof syncSportChips==='function')syncSportChips()}
  const t0=Date.now();
  (function tryOpen(){
    if(DATA?.comp_key===want){const m=spotMatch(d);if(m){openMatchModal(m.id);if(pick)setTimeout(()=>document.querySelector('#matchModal.show .gamePick button')?.focus(),60);return}setView('matches');return}
    if(Date.now()-t0>8000){setView('matches');return}
    setTimeout(tryOpen,150);
  })();
}
function spotlightSlideHTML(s,i,n){
  return `<div class="spotCopy"><p class="spotKicker">${s.kicker}</p><h2 class="spotTitle${s.title.replace(/<[^>]*>/g,'').length>46?' spotLong':''}">${s.title}</h2><p class="spotLead">${s.lead}</p>
    <div class="spotActions">${s.actions.map(([label,view],k)=>`<button type="button" class="spotBtn${k?' ghost':''}" ${s.game?`${spotGameAttrs(s.game)} onclick="spotlightOpenGame(this.dataset${k?',true':''})"`:`onclick="spotlightGo('${s.sport}','${view}')"`}>${esc(label)}${k?'':' <span aria-hidden="true">→</span>'}</button>`).join('')}</div></div>${s.panel}`;
}
const SPOT_H1=`<h1 class="srOnly">Matchday Terminal, a free hobby project about college football and men's college basketball: predictions, research and Pick 'Em</h1>`;
function spotlightHTML(){
  // Not loaded yet: hold the banner's space so Home does not jump when it
  // arrives. Failed or empty: no banner at all, the week below leads.
  if(SPOT_FEED===undefined)return SPOT_H1;
  const slides=spotlightSlides(SPOT_FEED);
  if(!slides.length)return SPOT_H1;
  if(SPOT_SPORT!==currentSportKey()){SPOT_SPORT=currentSportKey();SPOT_SLIDE=0}
  const i=Math.min(SPOT_SLIDE,slides.length-1);
  return SPOT_H1+`<section class="spot" aria-roledescription="carousel" aria-label="This week on Matchday">
    <div class="spotHero"><div class="spotSlide" aria-live="polite">${spotlightSlideHTML(slides[i],i,slides.length)}</div>${spotlightDots(slides.length,i)}</div>
  </section>`;
}
// One dot per slide. Choosing one also stops the slides from moving on.
function spotlightDots(n,i){return n<2?'':`<div class="spotDots" role="group" aria-label="Choose what shows here">${Array.from({length:n},(_,k)=>`<button type="button" aria-label="${k+1} of ${n}" aria-current="${k===i}" onclick="spotlightShow(${k},true)"></button>`).join('')}</div>`}
function spotlightShow(k,byHand){
  const host=$('#view-home'),spot=host&&host.querySelector('.spot');if(!spot)return;
  const slides=spotlightSlides(SPOT_FEED);if(!slides.length)return;
  SPOT_SLIDE=((k%slides.length)+slides.length)%slides.length;
  // The box never shrinks between slides: a shorter one pulled the page up on a phone.
  const box=spot.querySelector('.spotSlide'),wide=String(innerWidth);
  box.style.minHeight=!box.dataset.w||box.dataset.w===wide?box.offsetHeight+'px':'';box.dataset.w=wide;
  box.innerHTML=spotlightSlideHTML(slides[SPOT_SLIDE],SPOT_SLIDE,slides.length);
  spot.querySelectorAll('.spotDots button').forEach((b,j)=>b.setAttribute('aria-current',String(j===SPOT_SLIDE)));
  if(byHand)SPOT_HELD=1;
}
function spotlightHydrate(host){
  clearInterval(SPOT_TIMER);
  if(SPOT_FEED===undefined){spotlightFeed().then(()=>{if(host.isConnected&&VIEW==='home')renderHome()});return}
  const spot=host.querySelector('.spot');if(!spot||spot.classList.contains('spotWaiting'))return;
  // Steps on its own only for visitors who have not asked for reduced motion,
  // every ten seconds. It waits while a button in it is pointed at or reached
  // by keyboard, and stops for good once a dot is chosen by hand. A mouse
  // merely resting on the banner no longer freezes it (owner, 2026-12-22).
  if(prefersReducedMotion())return;
  SPOT_TIMER=setInterval(()=>{
    if(!spot.isConnected||VIEW!=='home'||document.hidden){if(!spot.isConnected)clearInterval(SPOT_TIMER);return}
    if(SPOT_HELD||spot.querySelector('button:hover,button:focus-visible'))return;
    spotlightShow(SPOT_SLIDE+1,false);
  },10000);
}
function renderHome(){
  const host=$('#view-home'),active=(DATA.matches||[]).filter(isVisibleUpcoming).sort(favoriteFixtureSort);
  // The week's count strip (games, market gaps, graded picks) gave way to the
  // Spotlight in 1211C; those numbers live on Games and the Scorecard.
  // app-home.js loads last and draws Home again if the data beat it here.
  const front=typeof homeJumpHTML==='function';
  host.innerHTML=spotlightHTML()
    +(front?homeMineHTML()+homeJumpHTML()+homePicksHTML():'')
    +homeWeekHTML()
    +homeLatestReactionHTML()
    +gamesSummaryHTML(active,{spotlight:true});
  homeWeekHydrate();
  spotlightHydrate(host);
  if(front)homeJumpHydrate();
  requestAnimationFrame(balanceHomeSupport);
  const seedsHost=host.querySelector('[data-home-basketball-seeds]');
  if(seedsHost&&window.MatchdayBracketology)window.MatchdayBracketology.projectedTopSeeds().then(seeds=>{
    if(!seedsHost.isConnected||DATA.comp_key!=='NCAAM')return;
    if(!seeds.length){seedsHost.textContent='Current projections are unavailable.';return}
    if(seeds.basis==='preseason'){const label=seedsHost.parentElement?.querySelector('span');if(label)label.textContent='Projected No. 1 seeds · preseason'}
    // Same row as football's playoff seeds: mark, name, then the region (1211E).
    seedsHost.innerHTML=`<ul class="gamesSeeds">${seeds.map(team=>`<li>${teamMark(team.team_name)}<b>${esc(typeof rsShortName==='function'?rsShortName(team.team_name):team.team_name)}</b><small class="gamesSeedRegion">${esc(team.region)}</small></li>`).join('')}</ul>`;
    requestAnimationFrame(balanceHomeSupport);
  });
}
/* Even the two columns under the featured game. The games list grows with
   the number of priced games -- two in some basketball weeks -- while the
   side column does not, which left up to 300px empty under the list. Whole
   side blocks move under the list when that evens the columns; on one-column
   layouts everything stays where it was. */
function balanceHomeSupport(){
  const grid=document.querySelector('#view-home .gamesSupportGrid:not(.noComparisons)');if(!grid)return;
  const side=grid.querySelector(':scope>.gamesSideCol'),spill=grid.querySelector('.gamesSideSpill'),list=grid.querySelector('.gamesDifferences');
  if(!side||!spill||!list)return;
  [...side.children].forEach((b,i)=>{if(b.dataset.order==null)b.dataset.order=i});
  [...spill.children].forEach(b=>side.appendChild(b));
  [...side.children].sort((a,b)=>a.dataset.order-b.dataset.order).forEach(b=>side.appendChild(b));
  if(getComputedStyle(grid).gridTemplateColumns.split(' ').length<2)return;
  const H=e=>e.getBoundingClientRect().height,blocks=[...side.children],hs=blocks.map(H),base=H(list),total=hs.reduce((a,b)=>a+b,0);
  let best={mask:0,gap:Math.abs(base-total)};
  for(let mask=1;mask<(1<<blocks.length)-1;mask++){
    const moved=hs.reduce((t,h,i)=>mask&(1<<i)?t+h:t,0),gap=Math.abs(base+moved-(total-moved));
    if(gap<best.gap)best={mask,gap};
  }
  if(!best.mask||Math.abs(base-total)-best.gap<40)return;
  blocks.forEach((b,i)=>{if(best.mask&(1<<i))spill.appendChild(b)});
}
let HOME_BALANCE_TIMER=0;
window.addEventListener('resize',()=>{clearTimeout(HOME_BALANCE_TIMER);HOME_BALANCE_TIMER=setTimeout(balanceHomeSupport,150)});
/* The week on Home (Build 1120A). One section, two tabs:
   - "Last week": the most recent Monday-to-Sunday week whose Saturday is over:
     the model's locked-pick record that week, its best call and worst miss,
     the other upsets, the biggest ranking moves, and the visitor's own teams.
   - "Games that matter": the next seven days ranked by playoff stakes.
   Sunday to Wednesday opens on the recap and Thursday to Saturday on the games
   (Central time, the week the Sunday update publishes). Every number is read
   from what the page already has: the graded scorecard, the engine's results,
   rankings and picks, the CFP committee ranking, the projected bracket and, for
   basketball, the bracketology file Home already loads. Nothing here forecasts.
   Football stakes are labels from public rankings, never invented odds. */
let HOME_WEEK_TAB='';
const HOME_WEEK_TABS=[['recap','Last week'],['stakes','Games that matter'],['yours','Your team']];
function homeWeekDefaultTab(now=Date.now()){
  const day=new Date(centralDayKey(now)+'T12:00:00Z').getUTCDay();
  return day<=3?'recap':'stakes';
}
// Someone who follows a team opens on it: Today is ordered around them.
// A week with nothing graded opens on the games ahead, not on an empty recap.
function homeWeekTab(){
  if(HOME_WEEK_TAB)return HOME_WEEK_TAB;
  if(homeFollowsHere())return 'yours';
  const tab=homeWeekDefaultTab();
  return tab==='recap'&&!homeRecapData().graded.length?'stakes':tab;
}
function homeFollowsHere(){const t=homeRankingTable(),favs=favoriteTeams();return !!(t&&favs.length)&&favs.some(f=>(t.rankings||[]).some(r=>homeSame(r.name||r.team_name,f)))}
// The Saturday the recap is about: the most recent one that is over. On a
// Saturday that is the previous one, because today's games are still going.
function homeRecapAnchor(now=Date.now()){
  const today=new Date(centralDayKey(now)+'T12:00:00Z'),day=today.getUTCDay();
  return today.getTime()-(day===6?7:day+1)*86400000;
}
function homeWeekLabel(keys){
  const days=[...keys].sort(),first=days[0],last=days[days.length-1];
  const fmt=k=>new Date(k+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
  return first.slice(0,7)===last.slice(0,7)?`${fmt(first)}–${Number(last.slice(8))}`:`${fmt(first)} – ${fmt(last)}`;
}
function homeShort(name){return typeof rsShortName==='function'?rsShortName(name):String(name||'')}
function homeSame(a,b){return typeof bbNameMatches==='function'?bbNameMatches(a,b):String(a||'').toLowerCase()===String(b||'').toLowerCase()}
function homeNum(v){return v==null||v===''||!Number.isFinite(Number(v))?null:Number(v)}
function homeRankingTable(){
  const key=currentSportKey();
  const t=key==='ncaaf'?(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null)
    :key==='ncaam'?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null):null;
  return t?.available&&Array.isArray(t.rankings)?t:null;
}
// A market value of 0 or 100 is a missing price, not a real probability.
function homeMarket(r){const v=homeNum(r.market_probability_pct);return v!=null&&v>0&&v<100?v:null}
function homeRecapData(now=Date.now()){
  const anchor=homeRecapAnchor(now),keys=centralWeekKeys(anchor);
  const sc=typeof engineScorecard==='function'?engineScorecard():null;
  const graded=(sc?.recent||[]).filter(r=>['win','loss'].includes(String(r.result||'').toLowerCase())
    &&homeNum(r.probability_pct)!=null&&inCentralWeek(r.starts_at,keys));
  const won=r=>String(r.result).toLowerCase()==='win',p=r=>homeNum(r.probability_pct);
  const wins=graded.filter(won),losses=graded.filter(r=>!won(r));
  const expected=graded.length?graded.reduce((s,r)=>s+p(r),0)/graded.length:null;
  // The record counts every graded row, as the Scorecard does; a named call
  // needs a real final to print (a 0-0 row is a game graded without a score).
  const scored=r=>{const [h,a]=String(r.score||'').split(/[–-]/).map(x=>homeNum(String(x).trim()));return h!=null&&a!=null&&h+a>0};
  // Best call: the win where the model stood furthest above the market. With no
  // priced win that week, its least confident win.
  const priced=wins.filter(r=>scored(r)&&homeMarket(r)!=null&&p(r)>homeMarket(r)).sort((a,b)=>(p(b)-homeMarket(b))-(p(a)-homeMarket(a)));
  const best=priced[0]||wins.filter(scored).sort((a,b)=>p(a)-p(b))[0]||null;
  const miss=losses.filter(scored).sort((a,b)=>p(b)-p(a))[0]||null;
  // An upset is a loss on a pick the model gave 60% or more: the winner had 40% or less.
  const upsets=losses.filter(r=>r!==miss&&scored(r)&&p(r)>=60).sort((a,b)=>p(b)-p(a)).slice(0,2);
  // Against the market: picks where the market made the model's team the
  // underdog. Agreeing with the market proves little; these are the games
  // that test the model. Biggest split: the widest gap among them.
  const split=graded.filter(r=>homeMarket(r)!=null&&homeMarket(r)<50);
  const splits=split.filter(scored).sort((a,b)=>(p(b)-homeMarket(b))-(p(a)-homeMarket(a))),biggest=splits[0]||null;
  return {anchor,keys,graded,wins:wins.length,losses:losses.length,expected,best,miss,upsets,split,splitWins:split.filter(won).length,biggest,splits};
}
// "Oklahoma 24, Ole Miss 17" from a graded row: event "Away at Home", score home–away.
function homeGradedGame(r){
  const [away,home]=String(r.event_name||'').split(' at ');
  const [hs,as]=String(r.score||'').split(/[–-]/).map(x=>homeNum(String(x).trim()));
  if(!home||hs==null||as==null)return esc(r.event_name||'');
  const [w,ws,l,ls]=hs>as?[home,hs,away,as]:[away,as,home,hs];
  return `${esc(homeShort(w))} ${ws}, ${esc(homeShort(l))} ${ls}`;
}
// Ranking movement is the change at the last publication. It belongs to the
// recap week only if that publication came after the Saturday and before the next.
function homeRankingsFresh(t,anchor){
  const pub=Date.parse(String(t?.published_on||'')+'T12:00:00Z');
  return Number.isFinite(pub)&&pub>=anchor&&pub<anchor+7*86400000;
}
function homeMovers(anchor){
  const t=homeRankingTable();if(!t||!homeRankingsFresh(t,anchor))return null;
  const rows=t.rankings.map(r=>({name:r.name||r.team_name,rank:homeNum(r.rank),prev:homeNum(r.previous_rank)})).filter(r=>r.name&&r.rank!=null&&r.prev!=null);
  const up=rows.filter(r=>r.rank<=25&&r.prev>r.rank).sort((a,b)=>(b.prev-b.rank)-(a.prev-a.rank)||a.rank-b.rank).slice(0,3);
  const down=rows.filter(r=>r.prev<=25&&r.rank>r.prev).sort((a,b)=>(b.rank-b.prev)-(a.rank-a.prev)||a.prev-b.prev).slice(0,3);
  return up.length||down.length?{up,down}:null;
}
// "Next: at Indiana · in 2 days · 38.2%" -- the team's next game in the week
// ahead, with the model's chance for it when a read is published.
function homeYourNextHTML(team){
  const p=typeof homeUpcomingFor==='function'?homeUpcomingFor(team)[0]:null;
  if(!p)return `<li class="homeTileRow homeYourNext"><small>Next: no game in the next 7 days</small></li>`;
  const home=homeSame(p.home,team),opp=home?p.away:p.home,pct=p.sides?.length||p.model_pct!=null?homeSidePct(p,team):null;
  return `<li class="homeTileRow homeYourNext"><small>Next: <b>${home?'vs':'at'} ${esc(homeShort(opp))}</b> <span class="yrWhen"> · ${esc(kickIn(p.kickoff)+watchTag(p))}</span></small>${pct!=null?`<strong title="Model's chance">${modelPctLabel(pct)}</strong>`:''}</li>`;
}
function homeYourTeams(keys,anchor){
  const favs=favoriteTeams().slice(0,3);if(!favs.length)return [];
  const sport=currentSportKey(),t=homeRankingTable(),fresh=homeRankingsFresh(t,anchor);
  const results=typeof MATCHDAY_ENGINE_RESULTS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_RESULTS)?MATCHDAY_ENGINE_RESULTS:[];
  return favs.map(team=>{
    const row=t?.rankings.find(r=>homeSame(r.name||r.team_name,team));
    const games=results.filter(r=>r.sport===sport&&inCentralWeek(r.kickoff,keys)&&(homeSame(r.home,team)||homeSame(r.away,team)))
      .sort((a,b)=>String(a.kickoff).localeCompare(String(b.kickoff)));
    if(!row&&!games.length)return null; // followed in the other sport
    const lines=games.slice(-3).map(g=>{
      const home=homeSame(g.home,team),us=home?g.home_score:g.away_score,them=home?g.away_score:g.home_score;
      return `${us>them?'Beat':'Lost to'} ${esc(homeShort(home?g.away:g.home))} ${us}–${them}`;
    });
    return {team:row?.name||team,lines,form:String(row?.recent_form||'').replace(/[^WL]/g,'').slice(-5),rank:homeNum(row?.rank),prev:fresh?homeNum(row?.previous_rank):null};
  }).filter(Boolean);
}
function homeMoveTag(prev,rank){
  if(prev==null||rank==null||prev===rank)return '';
  const up=prev>rank,n=Math.abs(prev-rank);
  return `<span class="homeWeekMove ${up?'up':'down'}" aria-label="${up?'up':'down'} ${n}">${up?'▲':'▼'}${n}</span>`;
}
/* One row of tiles -- the model's week, best call, worst miss, other upsets --
   then the six ranking moves in a compact row under it. Two wide columns left
   most of each line empty at desktop widths (owner, 2026-11-20). */
function homeRecapHTML(){
  const d=homeRecapData(),movers=homeMovers(d.anchor),yours=homeYourTeams(d.keys,d.anchor);
  if(!d.graded.length&&!movers&&!yours.length)return `<div class="gamesEmpty">No graded games in the week of ${esc(homeWeekLabel(d.keys))}.</div>`;
  const hit=d.graded.length?d.wins/d.graded.length*100:null;
  const tiles=[d.graded.length
    ?`<div class="homeWeekTile homeWeekRecord"><span>Model's week</span><div class="homeTileRow"><strong>${d.wins}–${d.losses}</strong><p><span>${hit.toFixed(0)}% of ${d.graded.length} locked picks</span> · <span>${d.expected.toFixed(0)}% expected</span></p></div><div class="homeHitBar" role="img" aria-label="Hit ${hit.toFixed(0)}% against ${d.expected.toFixed(0)}% expected"><i style="width:${Math.max(0,Math.min(100,hit)).toFixed(1)}%"></i><b style="left:${Math.max(0,Math.min(100,d.expected)).toFixed(1)}%"></b></div><small class="homeHitGap">${hit-d.expected>=0?'+':'−'}${Math.abs(hit-d.expected).toFixed(1)} pts against its own forecast</small></div>`
    :`<div class="homeWeekTile homeWeekRecord"><span>Model's week</span><p>No locked picks were graded this week.</p></div>`];
  // Each line runs edge to edge: the team on the left, the number on the right.
  // The model's chance as a bar, the market's as the mark on it.
  const p=r=>Number(r.probability_pct),cap=v=>Math.max(0,Math.min(100,v)).toFixed(1);
  const bar=(v,mark,cls='')=>`<div class="homeHitBar ${cls}" aria-hidden="true"><i style="width:${cap(v)}%"></i>${mark!=null?`<b style="left:${cap(mark)}%"></b>`:''}</div>`;
  const call=(r,cls,label,mark,aria,right)=>`<div class="homeWeekTile ${cls}"${right?` title="Model ${modelPctLabel(r.probability_pct)}, ${right}"`:''}><span>${label}</span><div class="homeTileRow homeCallWho"><b>${teamMark(r.selection)}${esc(homeShort(r.selection))} <i aria-label="${aria}">${mark}</i></b></div><div class="homeTileRow homeCallNums"><strong title="Model">${modelPctLabel(r.probability_pct)}</strong>${right?`<small class="homeCallMkt">${right}</small>`:''}</div>${bar(p(r),homeMarket(r))}<div class="homeTileRow"><small>${homeGradedGame(r)}</small></div></div>`;
  if(d.best)tiles.push(call(d.best,'hit','Best call','✓','correct',homeMarket(d.best)!=null?`market ${modelPctLabel(homeMarket(d.best))}`:''));
  if(d.miss)tiles.push(call(d.miss,'miss','Worst miss','✗','missed',homeMarket(d.miss)!=null?`market ${modelPctLabel(homeMarket(d.miss))}`:''));
  if(d.split.length){
    // The pick's own score first: event is "Away at Home", score is home–away.
    const own=r=>{const [away,home]=String(r.event_name||'').split(' at '),[hs,as]=String(r.score||'').split(/[–-]/).map(x=>homeNum(String(x).trim()));
      return home&&hs!=null&&as!=null?(homeSame(r.selection,home)?`${hs}–${as}`:`${as}–${hs}`):''};
    tiles.push(`<div class="homeWeekTile homeWeekRecord homeWeekMarket" title="Picks where the market made the model's team the underdog: the games that test the model."><span>Against the market</span><div class="homeTileRow"><strong>${d.splitWins}–${d.split.length-d.splitWins}</strong><p>on ${d.split.length} ${d.split.length===1?'disagreement':'disagreements'}</p></div>${bar(d.splitWins/d.split.length*100,null,'isRecord')}`
      +(d.splits.length?`<ul class="homeSplits">${d.splits.slice(0,3).map(r=>{const w=String(r.result).toLowerCase()==='win';
        return `<li class="homeTileRow ${w?'hit':'miss'}" title="${esc(homeShort(r.selection))}: model ${modelPctLabel(r.probability_pct)}, market ${modelPctLabel(homeMarket(r))}, ${w?'won':'lost'} ${own(r)}"><small><b>${esc(homeShort(r.selection))}</b> ${Math.round(r.probability_pct)}%<span class="splitMkt"> vs ${Math.round(homeMarket(r))}%</span></small><small><i aria-label="${w?'won':'lost'}">${w?'✓':'✗'}</i> ${own(r)}</small></li>`}).join('')}</ul>`:'')+`</div>`);
  }else if(d.upsets.length)tiles.push(`<div class="homeWeekTile"><span>Other upsets</span><ul>${d.upsets.map(r=>`<li class="homeTileRow"><small>${homeGradedGame(r)}</small><small>had ${esc(homeShort(r.selection))} <b>${modelPctLabel(r.probability_pct)}</b></small></li>`).join('')}</ul></div>`);
  const mv=r=>`<li>${homeMoveTag(r.prev,r.rank)}${teamMark(r.name)}<span><b>${esc(homeShort(r.name))}</b><small><span class="mvFrom">${r.prev} → </span><span class="mvHash">#</span>${r.rank}</small></span></li>`;
  const moves=movers?`<div class="homeWeekMoves"><span>Ranking moves</span><ul class="homeWeekMovers" style="--m:${movers.up.length+movers.down.length}">${[...movers.up,...movers.down].map(mv).join('')}</ul></div>`:'';
  // The visitor's teams are one more cell of the strip, not a row of their
  // own: a single followed team left the rest of that row empty.
  const one=yours.length===1,rankTag=y=>`<span class="homeYourRank">${homeMoveTag(y.prev,y.rank)}${y.rank!=null?`<b>#${y.rank}</b>`:''}</span>`;
  if(yours.length)tiles.push(`<div class="homeWeekTile homeWeekYours"><span class="homeTileLabel">Your ${one?'team':'teams'}${one?rankTag(yours[0]):''}</span><ul>${yours.map(y=>`<li class="homeTileRow"><span class="homeYourWho">${teamMark(y.team)}<b>${esc(homeShort(y.team))}</b></span>${one?'':rankTag(y)}</li><li class="homeTileRow homeYourNext"><small title="${y.lines.length?y.lines.join(' · '):''}">${y.lines.length?y.lines.map((l,i)=>`<span class="yrLine${i<y.lines.length-1?' yrOlder':''}">${l}</span>`).join('<span class="yrOlder"> · </span>'):'No game this week'}</small></li>${homeYourNextHTML(y.team)}`).join('')}</ul>${one&&yours[0].form?`<span class="homeYourForm" role="img" aria-label="Last ${yours[0].form.length} games, newest last: ${yours[0].form.split('').map(c=>c==='W'?'won':'lost').join(', ')}">${yours[0].form.split('').map(c=>`<i class="${c==='W'?'w':'l'}" aria-hidden="true">${c}</i>`).join('')}</span>`:''}</div>`);
  // Boxed strips like the Home overview above them, one cell per item, so
  // every cell is a filled panel and the row has no loose gaps.
  return `<div class="homeWeekRecap"><div class="homeWeekTiles t${tiles.length}" style="--n:${tiles.length}">${tiles.join('')}</div>${moves}</div>`;
}
/* Games in the next seven days that carry a published read for this sport. */
function homeStakesGames(now=Date.now()){
  const sport=currentSportKey(),end=now+7*86400000;
  const picks=typeof MATCHDAY_ENGINE_PICKS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_PICKS)?MATCHDAY_ENGINE_PICKS:[];
  return picks.filter(p=>{const t=Date.parse(p.kickoff);return p.sport===sport&&Number.isFinite(t)&&t>now&&t<=end});
}
function homeSidePct(p,name){
  const side=(p.sides||[]).find(s=>homeSame(s.selection,name)),v=homeNum(side?.model_pct);
  if(v!=null)return v;
  const m=homeNum(p.model_pct);if(m==null)return null;
  return homeSame(p.pick_name,name)?m:100-m;
}
function homeFindMatch(p){
  const day=centralDayKey(Date.parse(p.kickoff));
  return (DATA.matches||[]).find(m=>String(m.id)===String(p.event_id))
    ||(DATA.matches||[]).find(m=>centralDayKey(kickMs(m))===day&&homeSame(m.home?.name,p.home)&&homeSame(m.away?.name,p.away))||null;
}
/* Games that matter (Build 1121D). Every game in the next seven days is read
   for the stories this site's own data can back, and each card shows its
   strongest one; no story type takes more than two of the six cards, so the
   grid reads as a week, not one list (owner, 2026-11-21: "more variety ...
   rivalry, hot seat?"). There is no coaching data, so no hot seat: every
   label below is a fact from the rankings, results, polls, bracket or the
   model and market prices already on the page. */
const HOME_RIVALRIES={
  ncaaf:[['Michigan Wolverines','Ohio State Buckeyes','The Game'],['Alabama Crimson Tide','Auburn Tigers','Iron Bowl'],
    ['Texas Longhorns','Texas A&M Aggies','Lone Star Showdown'],['Texas Longhorns','Oklahoma Sooners','Red River Rivalry'],
    ['USC Trojans','UCLA Bruins','Crosstown rivalry'],['USC Trojans','Notre Dame Fighting Irish','Jeweled Shillelagh'],
    ['Florida Gators','Florida State Seminoles','Sunshine Showdown'],['Florida Gators','Georgia Bulldogs','Georgia–Florida'],
    ['Georgia Bulldogs','Georgia Tech Yellow Jackets','Clean, Old-Fashioned Hate'],['Clemson Tigers','South Carolina Gamecocks','Palmetto Bowl'],
    ['Ole Miss Rebels','Mississippi State Bulldogs','Egg Bowl'],['Oregon Ducks','Oregon State Beavers','Oregon rivalry'],
    ['Washington Huskies','Washington State Cougars','Apple Cup'],['Tennessee Volunteers','Vanderbilt Commodores','Tennessee–Vanderbilt'],
    ['Kentucky Wildcats','Louisville Cardinals',"Governor's Cup"],['Minnesota Golden Gophers','Wisconsin Badgers',"Paul Bunyan's Axe"],
    ['Iowa Hawkeyes','Nebraska Cornhuskers','Heroes Game'],['Iowa Hawkeyes','Iowa State Cyclones','Cy-Hawk'],
    ['Kansas Jayhawks','Kansas State Wildcats','Sunflower Showdown'],['Arizona Wildcats','Arizona State Sun Devils','Territorial Cup'],
    ['Utah Utes','BYU Cougars','Holy War'],['Stanford Cardinal','California Golden Bears','Big Game'],
    ['Army Black Knights','Navy Midshipmen','Army–Navy'],['LSU Tigers','Arkansas Razorbacks','Battle for the Boot'],
    ['LSU Tigers','Alabama Crimson Tide','LSU–Alabama'],['Indiana Hoosiers','Purdue Boilermakers','Old Oaken Bucket'],
    ['Michigan Wolverines','Michigan State Spartans','Paul Bunyan Trophy'],['Virginia Cavaliers','Virginia Tech Hokies','Commonwealth Clash'],
    ['North Carolina Tar Heels','NC State Wolfpack','Carolina rivalry'],['North Carolina Tar Heels','Duke Blue Devils','Victory Bell'],
    ['Miami Hurricanes','Florida State Seminoles','Miami–FSU'],['Oklahoma Sooners','Oklahoma State Cowboys','Bedlam'],
    ['Baylor Bears','TCU Horned Frogs','Revivalry'],['Pittsburgh Panthers','West Virginia Mountaineers','Backyard Brawl'],
    ['Illinois Fighting Illini','Northwestern Wildcats','Land of Lincoln Trophy'],['Colorado Buffaloes','Colorado State Rams','Rocky Mountain Showdown'],
    ['Missouri Tigers','Kansas Jayhawks','Border War'],['Missouri Tigers','Arkansas Razorbacks','Battle Line Rivalry'],
    ['Penn State Nittany Lions','Ohio State Buckeyes','Penn State–Ohio State'],['Auburn Tigers','Georgia Bulldogs',"Deep South's Oldest Rivalry"]],
  ncaam:[['Duke Blue Devils','North Carolina Tar Heels','Tobacco Road'],['Kentucky Wildcats','Louisville Cardinals','Battle of the Bluegrass'],
    ['Indiana Hoosiers','Purdue Boilermakers','Indiana–Purdue'],['Kansas Jayhawks','Kansas State Wildcats','Sunflower Showdown'],
    ['Kansas Jayhawks','Missouri Tigers','Border War'],['Michigan Wolverines','Michigan State Spartans','Michigan rivalry'],
    ['Michigan Wolverines','Ohio State Buckeyes','Michigan–Ohio State'],['Syracuse Orange','Georgetown Hoyas','Syracuse–Georgetown'],
    ['Villanova Wildcats',"Saint Joseph's Hawks",'Holy War'],['Cincinnati Bearcats','Xavier Musketeers','Crosstown Shootout'],
    ['Arizona Wildcats','Arizona State Sun Devils','Territorial rivalry'],['UCLA Bruins','USC Trojans','Crosstown rivalry'],
    ['Gonzaga Bulldogs',"Saint Mary's Gaels",'WCC rivalry'],['Iowa Hawkeyes','Iowa State Cyclones','Cy-Hawk'],
    ['BYU Cougars','Utah Utes','Holy War'],['Marquette Golden Eagles','Wisconsin Badgers','I-94 rivalry'],
    ['Texas Longhorns','Texas A&M Aggies','Lone Star rivalry'],['Alabama Crimson Tide','Auburn Tigers','Alabama–Auburn'],
    ['Florida Gators','Florida State Seminoles','Florida–FSU'],['Virginia Cavaliers','Virginia Tech Hokies','Commonwealth Clash'],
    ['North Carolina Tar Heels','NC State Wolfpack','Carolina rivalry'],['Oregon Ducks','Oregon State Beavers','Oregon rivalry'],
    ['Washington Huskies','Washington State Cougars','Apple Cup'],['UConn Huskies','Syracuse Orange','Big East rivalry'],
    ['Kentucky Wildcats','Indiana Hoosiers','Kentucky–Indiana'],['Memphis Tigers','Tennessee Volunteers','Memphis–Tennessee']]
};
function homeRivalry(sport,a,b){
  const hit=(HOME_RIVALRIES[sport]||[]).find(([x,y])=>(homeSame(a,x)&&homeSame(b,y))||(homeSame(a,y)&&homeSame(b,x)));
  return hit?hit[2]:null;
}
// The current run of results, newest last in recent_form: {kind:'W'|'L', n}.
function homeStreakOf(row){const m=String(row?.recent_form||'').match(/(W+|L+)$/);return m?{kind:m[1][0],n:m[1].length}:null}
function homePollRanks(sport){
  const cfp=sport==='ncaaf'&&typeof MATCHDAY_CFB_CFP_POLL!=='undefined'&&MATCHDAY_CFB_CFP_POLL?.rankings?.length?MATCHDAY_CFB_CFP_POLL:null;
  const poll=cfp||(sport==='ncaaf'?(typeof MATCHDAY_CFB_AP_POLL!=='undefined'?MATCHDAY_CFB_AP_POLL:null):(typeof MATCHDAY_NCAAM_AP_POLL!=='undefined'?MATCHDAY_NCAAM_AP_POLL:null));
  const list=Array.isArray(poll?.rankings)?poll.rankings:[];
  return {tag:cfp?'CFP':'AP',rankOf:name=>homeNum(list.find(r=>homeSame(r.name,name))?.rank)};
}
/* Shared stories for both sports. `extra(p,teams)` adds the sport's own
   (playoff field and bubble for football, tournament bubble for basketball). */
function homeGameStories(sport,extra){
  const table=homeRankingTable(),poll=homePollRanks(sport);
  const rowOf=name=>table?.rankings?.find(r=>homeSame(r.name||r.team_name,name))||null;
  const nm=n=>esc(homeShort(n));
  return homeStakesGames().map(p=>{
    // The fixture's record once it counts more games: rankings are a week old by Sunday,
    // and leave out a team that is new to the division.
    const match=homeFindMatch(p),teams=[p.home,p.away].map(name=>{
      const row=rowOf(name),side=[match?.home,match?.away].find(t=>t&&homeSame(t.name,name));
      const newer=side&&!side.season_stale&&side.w!=null&&side.l!=null&&Number(side.pld)>(homeNum(row?.wins)||0)+(homeNum(row?.losses)||0);
      return {name,row,rank:poll.rankOf(name),pct:homeSidePct(p,name),record:newer?teamRecordText(side):row?.record||'',
        wins:homeNum(newer?side.w:row?.wins),losses:homeNum(newer?side.l:row?.losses),streak:homeStreakOf(row)}});
    const stories=[...(extra?extra(p,teams):[])];
    // Coin flips, streaks and market splits are everywhere; prefer games
    // between teams our own ratings put near the top.
    const best=Math.min(...teams.map(t=>homeNum(t.row?.rank)??999)),notable=Math.max(0,(80-best)/8),known=best<=(sport==='ncaam'?120:90);
    const rival=homeRivalry(sport,p.home,p.away);
    if(rival)stories.push({kind:'rivalry',label:rival,score:96+(teams.some(t=>t.rank!=null)?3:0),why:`Rivalry game: ${rival}.`});
    const ranked=teams.filter(t=>t.rank!=null);
    // The tag names the tightest tier both teams sit in: #6 against #15 is a Top 15 clash.
    if(ranked.length===2)stories.push({kind:'top25',label:`Top ${[5,10,15].find(t=>Math.max(ranked[0].rank,ranked[1].rank)<=t)||25} clash`,score:80+(50-ranked[0].rank-ranked[1].rank)/5,why:`${poll.tag} #${ranked[0].rank} meets ${poll.tag} #${ranked[1].rank}.`});
    if(ranked.length===1&&ranked[0].pct!=null&&ranked[0].pct<60)stories.push({kind:'upset',label:'Upset alert',score:72+(60-ranked[0].pct)/2,why:`The model gives ${poll.tag} #${ranked[0].rank} ${nm(ranked[0].name)} only ${modelPctLabel(ranked[0].pct)}.`});
    if(sport==='ncaaf'){
      const bowl=teams.filter(t=>t.wins===5&&t.losses!=null&&t.losses<=6);
      if(bowl.length)stories.push({kind:'bowl',label:'Bowl on the line',score:82+(bowl.some(t=>t.losses===6)?4:0),why:`${bowl.map(t=>`${nm(t.name)} is ${t.record}`).join(' and ')}: one more win makes ${bowl.length>1?'them':'it'} bowl eligible.`});
    }
    const mkt=homeNum(p.market_pct),model=homeNum(p.model_pct);
    if(known&&mkt!=null&&model!=null&&mkt>0&&mkt<100){
      if(mkt<50)stories.push({kind:'market',label:'Model vs market',score:70+(model-mkt)/2+notable,why:`The model backs ${nm(p.pick_name)} at ${modelPctLabel(model)}; the market has ${modelPctLabel(mkt)}.`});
      else if(Math.abs(model-mkt)>=10)stories.push({kind:'market',label:'Model vs market',score:58+Math.abs(model-mkt)/3+notable,why:`The model has ${nm(p.pick_name)} at ${modelPctLabel(model)}, the market at ${modelPctLabel(mkt)}.`});
    }
    if(known&&model!=null&&model<=55)stories.push({kind:'coin',label:'Coin flip',score:53+(55-model)+notable,why:`The model has it ${Math.round(model)}–${100-Math.round(model)}.`});
    // A streak is a story only in a game it could change: both sides 25-75%.
    const close=teams.every(t=>t.pct!=null&&t.pct>=25&&t.pct<=75);
    const hot=close?teams.filter(t=>t.streak&&t.streak.n>=4&&(homeNum(t.row?.rank)??999)<=(sport==='ncaam'?120:90)).sort((a,b)=>b.streak.n-a.streak.n)[0]:null;
    if(hot)stories.push({kind:'streak',label:hot.streak.kind==='W'?'Hot streak':'Cold streak',score:48+hot.streak.n+Math.max(0,(80-(homeNum(hot.row?.rank)??999))/8),why:`${nm(hot.name)} has ${hot.streak.kind==='W'?'won':'lost'} ${hot.streak.n} straight.`,team:hot.name,streak:hot.streak});
    return {p,teams,stories:stories.sort((a,b)=>b.score-a.score)};
  }).filter(g=>g.stories.length);
}
// Variety first: the best game for each of five different story types, then
// the last card by strength (rivalries may take three cards, others two). A
// game shows a story other than its best only if that one is strong too, so
// the Iron Bowl is never relabelled as a streak. Caps relax only if the grid
// would otherwise run short.
function homePickStories(games,meta){
  const pool=[...games].sort((a,b)=>b.stories[0].score-a.stories[0].score||Date.parse(a.p.kickoff)-Date.parse(b.p.kickoff));
  const ok=(g,x)=>x===g.stories[0]||x.score>=75,used={},out=[],cap=k=>k==='rivalry'?3:2;
  const take=(g,st)=>{used[st.kind]=(used[st.kind]||0)+1;out.push({g,st})};
  const kinds=[...new Set(pool.flatMap(g=>g.stories.filter(x=>ok(g,x)).map(x=>x.kind)))];
  const bestOf=k=>pool.filter(g=>!out.some(o=>o.g===g)).map(g=>({g,st:g.stories.find(x=>x.kind===k&&ok(g,x))})).filter(c=>c.st).sort((a,b)=>b.st.score-a.st.score)[0];
  kinds.map(k=>bestOf(k)).filter(Boolean).sort((a,b)=>b.st.score-a.st.score).slice(0,5).forEach(({g,st})=>{if(!out.some(o=>o.g===g))take(g,st)});
  for(const relax of [false,true])for(const g of pool){
    if(out.length>=6)break;if(out.some(o=>o.g===g))continue;
    const st=relax?g.stories[0]:g.stories.find(x=>(used[x.kind]||0)<cap(x.kind)&&ok(g,x));if(!st)continue;
    take(g,st);
  }
  out.sort((a,b)=>b.st.score-a.st.score);
  return out.map(({g,st})=>({p:g.p,label:st.label,why:st.why,teams:g.teams.map(t=>({name:t.name,pct:t.pct,meta:meta(t,st,g.p)}))}));
}
/* The committee's field (cfp_field_ncaaf.json). Once it is announced there
   is no bubble and nothing is projected: games after that date use the real
   seeds (owner, 2026-12-12). undefined = not loaded yet, null = none. */
let HOME_CFP_FIELD,HOME_CFP_FIELD_LOADING=false;
function homeCfpField(){
  if(HOME_CFP_FIELD!==undefined||HOME_CFP_FIELD_LOADING)return HOME_CFP_FIELD||null;
  HOME_CFP_FIELD_LOADING=true;
  fetch('cfp_field_ncaaf.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(f=>{
    const seeds=Object.entries(f?.seeds||{}).map(([k,v])=>[String(v),Number(k)]),at=Date.parse(f?.announced||'');
    HOME_CFP_FIELD=seeds.length===12&&Number.isFinite(at)&&at<=Date.now()?{at,seeds}:null;
    if(VIEW==='home'&&currentSportKey()==='ncaaf')renderHome();
  });
  return null;
}
function homeFootballStakes(){
  const set=homeCfpField();
  const cfp=typeof MATCHDAY_CFB_CFP_POLL!=='undefined'&&Array.isArray(MATCHDAY_CFB_CFP_POLL?.rankings)&&MATCHDAY_CFB_CFP_POLL.rankings.length?MATCHDAY_CFB_CFP_POLL:null;
  const seeds=[];
  (typeof MATCHDAY_CFB_AP_BRACKET!=='undefined'&&Array.isArray(MATCHDAY_CFB_AP_BRACKET)?MATCHDAY_CFB_AP_BRACKET:[]).forEach(round=>(round.matches||[]).forEach(m=>
    [[m.home,m.home_slot],[m.away,m.away_slot]].forEach(([team,slot])=>{if(team&&/^\d+$/.test(String(slot||''))&&!/^winner/i.test(team))seeds.push([team,Number(slot)])})));
  const after=p=>set&&Date.parse(p.kickoff)>=set.at;
  const seedOf=(name,p)=>(after(p)?set.seeds:seeds).find(([team])=>homeSame(team,name))?.[1]??null;
  const nm=n=>esc(homeShort(n));
  const playoff=(p,teams)=>{
    if(!cfp)return [];
    const field=teams.filter(t=>seedOf(t.name,p)!=null),out=[];
    if(after(p)){
      if(field.length===2)out.push({kind:'playoff',label:'Playoff game',score:100,why:`CFP: No. ${seedOf(field[0].name,p)} ${nm(field[0].name)} and No. ${seedOf(field[1].name,p)} ${nm(field[1].name)}.`});
      // Every other game after selection is a bowl (Army–Navy keeps its rivalry tag).
      else if(!field.length&&!homeRivalry('ncaaf',p.home,p.away)){
        const top=Math.min(...teams.map(t=>t.rank??99));
        out.push({kind:'bowl',label:'Bowl game',score:60+(top<=25?(30-top)/2:0),why:`${nm(p.away)} and ${nm(p.home)} meet in a bowl game.`});
      }
      return out;
    }
    // Before the field is announced. The bubble waits for the field file to
    // load, so a postseason game never flashes the tag.
    const bubble=HOME_CFP_FIELD!==undefined&&teams.find(t=>t.rank>=9&&t.rank<=16&&seedOf(t.name,p)==null);
    if(field.length===2)out.push({kind:'playoff',label:'Playoff teams meet',score:100,why:'Both teams are in the projected playoff field.'});
    else if(field.length===1&&field[0].pct!=null&&field[0].pct<70)out.push({kind:'playoff',label:'Playoff team at risk',score:90+(70-field[0].pct)/5,why:`A loss puts ${nm(field[0].name)}'s projected ${seedOf(field[0].name,p)} seed at risk.`});
    if(bubble)out.push({kind:'bubble',label:'Playoff bubble',score:76,why:`${nm(bubble.name)} sits on the playoff bubble at CFP #${bubble.rank}.`});
    return out;
  };
  const meta=(t,st,p)=>{const seed=seedOf(t.name,p);
    return [t.rank!=null?`CFP #${t.rank}`:'',st.kind==='playoff'&&seed!=null?`${seed} seed`:st.kind==='streak'&&st.team===t.name?`${st.streak.kind}${st.streak.n}`:t.record].filter(Boolean).join(' · ')};
  return {rows:homePickStories(homeGameStories('ncaaf',playoff),meta),empty:'No games in the next seven days have a published read yet.'};
}
async function homeBasketballStakes(){
  const data=window.MatchdayBracketology?.snapshot?await window.MatchdayBracketology.snapshot():null;
  const pool=Object.values(data?.teams||{});
  const odds=v=>window.MatchdayBracketology?.formatOdds?window.MatchdayBracketology.formatOdds(v):Math.round(v*100)+'%';
  const nm=n=>esc(homeShort(n));
  const bubbleOf=name=>{const t=pool.find(x=>homeSame(x.team_name,name));return t?.status==='bubble'&&homeNum(t?.odds?.make_field)!=null?t:null};
  const bubble=(p,ts)=>{const b=ts.filter(t=>bubbleOf(t.name));
    return !b.length?[]:[{kind:'bubble',label:b.length===2?'Bubble teams meet':'Tournament bubble',score:b.length===2?74:66,why:b.length===2?'Both teams are on the tournament bubble.':`${nm(b[0].name)} is on the tournament bubble.`}]};
  const meta=(t,st)=>{const b=bubbleOf(t.name);
    return [t.rank!=null?`AP #${t.rank}`:'',st.kind==='bubble'&&b?`${odds(b.odds.make_field)} to make field`:st.kind==='streak'&&st.team===t.name?`${st.streak.kind}${st.streak.n}`:t.record].filter(Boolean).join(' · ')};
  return {rows:homePickStories(homeGameStories('ncaam',bubble),meta),empty:'No games in the next seven days have a published read yet.'};
}
/* Each game is a small scoreboard: both teams stacked with their standing and
   the model's chance, then one sentence on why the game matters. Six fit a
   three-by-two grid; full-width rows left the middle of the line empty. */
function homeStakesRowsHTML(result){
  if(!result.rows.length)return `<div class="gamesEmpty">${esc(result.empty)}</div>`;
  const shown=result.rows.slice(0,6);
  return homeStakesGridOpen(shown.length)+shown.map(r=>homeStakesCardHTML({...r,quiet:true})).join('')+`</div>`;
}
// Columns follow the count so the boxed grid never has an empty cell: four
// cards are two by two; five are three, then two sharing a row (.n5 in styles.css).
function homeStakesGridOpen(n){
  const cols=n===4?2:Math.max(1,Math.min(3,n));
  return `<div class="homeStakesGrid n${n}" style="--c:${cols}">`;
}
function homeStakesCardHTML(r){
  const pickSide=r=>{const a=homeNum(r.teams[0]?.pct),b=homeNum(r.teams[1]?.pct);return a!=null&&b!=null&&a!==b?(a>b?0:1):r.teams.findIndex(t=>homeSame(t.name,r.p.pick_name))};
  {
    const p=r.p,match=homeFindMatch(p),pick=pickSide(r);
    // Away team on top, home below, the usual scoreboard order.
    const order=[...r.teams].sort((a,b)=>(homeSame(a.name,p.away)?0:1)-(homeSame(b.name,p.away)?0:1));
    const line=t=>{const pct=homeNum(t.pct),fav=r.teams.indexOf(t)===pick;
      const bar=pct!=null?`<i class="homeStakesBar" aria-hidden="true"><i style="width:${Math.max(2,Math.min(100,pct))}%"></i></i>`:'<i></i>';
      return `<li class="${fav?'fav':''}">${teamMark(t.name)}<span><b>${esc(homeShort(t.name))}</b>${t.meta?`<small>${t.meta}</small>`:''}</span>${bar}<strong>${pct!=null?modelPctLabel(pct):''}</strong></li>`};
    // On Games that matter the label and each team's rank and seed already say
    // why the game matters, so that sentence moves to the accessible name and
    // tooltip. Your team cards keep theirs: it carries the market price or the
    // race, which nothing else on the card shows.
    const why=r.why&&!r.quiet?`<small class="homeStakesWhy">${r.why}</small>`:'';
    const body=`<span class="homeStakesHead"><em>${esc(r.label)}</em><small>${esc(kickIn(p.kickoff)+watchTag(p))}</small></span><ul>${order.map(line).join('')}</ul>${why}`;
    const name=`${homeShort(p.away)} at ${homeShort(p.home)}.${r.why?' '+String(r.why).replace(/<[^>]*>/g,''):''}`;
    return match?`<button type="button" class="homeStakesGame" title="${esc(name)}" aria-label="${esc(name)} Open match." onclick="openMatchModal('${esc(String(match.id))}')">${body}</button>`:`<div class="homeStakesGame" title="${esc(name)}">${body}</div>`;
  }
}
/* "Your team" (Build 1120F): each followed team in this sport, as three
   things -- what moved its rating, its next game, and the games around it
   that bear on it. Fans asked for relevance, not more data
   (docs/research/2026-11-20-fan-complaints.md, finding 7), so this reads only
   what the page already holds and says nothing where nothing applies:
   - What changed: its finals in the week to the ratings edition, with the
     model's locked-pick chance, and the power-rating move.
   - Next: its games in the next seven days, with the model's and market's chance.
   - Games to watch: football teams within three places of it in the CFP
     ranking, then the conference teams directly ahead of it once conference
     play has begun (directly behind if it leads). Never invented odds. */
function homeOrdinal(n){const s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])}
function homeUpcomingFor(name,now=Date.now()){
  // A game already under way is still the team's next game until it is final:
  // Buffalo's live game read "No game on the schedule" while Games listed it in play.
  const mine=m=>homeSame(m.home?.name,name)||homeSame(m.away?.name,name);
  const live=(DATA.matches||[]).filter(m=>m.status!=='FINISHED'&&mine(m)&&(m.status==='LIVE'||(kickMs(m)<=now&&kickMs(m)>now-8*3600e3)))
    .sort((a,b)=>kickMs(b)-kickMs(a))[0];
  if(live){
    const all=typeof MATCHDAY_ENGINE_PICKS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_PICKS)?MATCHDAY_ENGINE_PICKS:[];
    const pick=all.find(p=>p.sport===currentSportKey()&&(homeSame(p.home,name)||homeSame(p.away,name))&&Math.abs(Date.parse(p.kickoff)-kickMs(live))<36*3600e3);
    return [pick||{event_id:live.id,home:live.home?.name,away:live.away?.name,kickoff:live.kickoff,sides:[]}];
  }
  const picks=homeStakesGames(now).filter(p=>homeSame(p.home,name)||homeSame(p.away,name));
  if(picks.length)return picks.sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff));
  // No published read yet: the fixture still counts as the next game.
  const end=now+7*86400000;
  return (DATA.matches||[]).filter(m=>m.status!=='FINISHED'&&(homeSame(m.home?.name,name)||homeSame(m.away?.name,name)))
    .filter(m=>{const t=kickMs(m);return t>now&&t<=end})
    .sort((a,b)=>kickMs(a)-kickMs(b))
    .map(m=>({event_id:m.id,home:m.home?.name,away:m.away?.name,kickoff:m.kickoff,sides:[]}));
}
function homeConferenceSpot(name){
  const groups=(DATA.standings||[]).filter(g=>!(typeof isPollTable==='function'&&isPollTable(g))&&Array.isArray(g.teams));
  for(const g of groups){
    const i=g.teams.findIndex(t=>homeSame(t.name,name));
    if(i<0)continue;
    const started=g.teams.some(t=>(Number(t.cw)||0)+(Number(t.cl)||0)>0);
    return {group:g.group,teams:g.teams,index:i,started};
  }
  return null;
}
function homeYourTeamData(){
  const sport=currentSportKey(),t=homeRankingTable();if(!t)return {teams:[],followed:favoriteTeams().length};
  const cfp=sport==='ncaaf'&&typeof MATCHDAY_CFB_CFP_POLL!=='undefined'&&Array.isArray(MATCHDAY_CFB_CFP_POLL?.rankings)?MATCHDAY_CFB_CFP_POLL.rankings:[];
  const cfpRank=name=>homeNum(cfp.find(r=>homeSame(r.name,name))?.rank);
  const powerRank=name=>homeNum(t.rankings.find(r=>homeSame(r.name||r.team_name,name))?.rank);
  const meta=name=>{const c=cfpRank(name);return c!=null?`CFP #${c}`:(powerRank(name)!=null?`Power #${powerRank(name)}`:'')};
  const side=(p,name)=>{const v=homeSidePct(p,name);return v};
  const teams=favoriteTeams().map(fav=>t.rankings.find(r=>homeSame(r.name||r.team_name,fav))).filter(Boolean)
    .filter((row,i,all)=>all.indexOf(row)===i).slice(0,3).map(row=>{
    const name=row.name||row.team_name,short=homeShort(name),mine=cfpRank(name);
    const changed=typeof ratingWeekGames==='function'?ratingWeekGames(name,t):[];
    let next=homeUpcomingFor(name);
    // A bye week still has a next game: show the first one, whenever it is.
    if(!next.length){
      const picks=typeof MATCHDAY_ENGINE_PICKS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_PICKS)?MATCHDAY_ENGINE_PICKS:[];
      const ahead=[...picks.filter(p=>p.sport===sport),...(DATA.matches||[]).filter(m=>m.status!=='FINISHED').map(m=>({event_id:m.id,home:m.home?.name,away:m.away?.name,kickoff:m.kickoff,sides:[]}))]
        .filter(p=>(homeSame(p.home,name)||homeSame(p.away,name))&&Date.parse(p.kickoff)>Date.now())
        .sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff)||(b.sides?.length||0)-(a.sides?.length||0));
      if(ahead[0])next=[ahead[0]];
    }
    const inPlay=p=>(DATA.matches||[]).some(m=>homeSame(m.home?.name,p.home)&&homeSame(m.away?.name,p.away)&&liveScore(m)&&!liveScore(m).final);
    const cards=next.map(p=>{
      const opp=homeSame(p.home,name)?p.away:p.home,mkt=homeNum(p.market_pct);
      const ours=mkt==null||!p.pick_name?null:homeSame(p.pick_name,name)?mkt:100-mkt;
      return {p,label:Date.parse(p.kickoff)<=Date.now()?(inPlay(p)?'In play':'Awaiting result'):'Next game',why:ours!=null&&ours>0&&ours<100?`Market gives ${esc(short)} ${modelPctLabel(ours)}.`:(p.sides?.length||p.model_pct!=null?'No market price yet.':'No model read yet.'),
        teams:[name,opp].map(n=>({name:n,pct:p.sides?.length||p.model_pct!=null?side(p,n):null,meta:meta(n)}))};
    });
    // Games to watch: one game of each kind that applies, so the board never
    // repeats one idea three times (owner, 2026-11-20: three "Conference race"
    // cards for a 3-7 team). Every kind says why it bears on this team.
    const conf=homeConferenceSpot(name);
    const seen=new Set(next.map(p=>String(p.event_id)));
    const involves=(p,n)=>homeSame(p.home,n)||homeSame(p.away,n);
    const gameOf=(team,before=Infinity)=>homeUpcomingFor(team).find(p=>p.sides?.length&&!seen.has(String(p.event_id))&&!involves(p,name)&&Date.parse(p.kickoff)<before);
    const day=iso=>new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric'});
    const kinds=[];
    // Playoff race: CFP neighbours within three places, nearest first.
    if(mine!=null)kinds.push(cfp.filter(r=>!homeSame(r.name,name)&&Math.abs(homeNum(r.rank)-mine)<=3)
      .sort((a,b)=>Math.abs(a.rank-mine)-Math.abs(b.rank-mine)||a.rank-b.rank)
      .map(r=>({team:r.name,label:'Playoff race',why:`${esc(homeShort(r.name))} is CFP #${r.rank}, ${Math.abs(r.rank-mine)} ${r.rank<mine?'above':'below'} ${esc(short)}.`})));
    // Conference race: only while the team is within a game of the leader.
    if(conf?.started){
      const lead=conf.teams[0],me=conf.teams[conf.index];
      if((Number(me.cl)||0)-(Number(lead.cl)||0)<=1){
        const spot=(tm,i)=>`${homeOrdinal(i+1)} in the ${esc(conf.group)}${tm.conf_record?` at ${esc(tm.conf_record)}`:''}`;
        const rivals=conf.index>0?conf.teams.slice(0,conf.index).reverse():conf.teams.slice(1,3);
        kinds.push(rivals.map(tm=>({team:tm.name,label:'Conference race',why:`${esc(homeShort(tm.name))} is ${spot(tm,conf.teams.indexOf(tm))}; ${esc(short)} is ${spot(me,conf.index)}.`})));
      }
    }
    // Future opponent: a team still on the schedule after the next seven days.
    const soon=Date.now()+7*86400000,sportPicks=typeof MATCHDAY_ENGINE_PICKS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_PICKS)?MATCHDAY_ENGINE_PICKS.filter(p=>p.sport===sport):[];
    const later=[...sportPicks.map(p=>({home:p.home,away:p.away,kickoff:p.kickoff})),...(DATA.matches||[]).filter(m=>m.status!=='FINISHED').map(m=>({home:m.home?.name,away:m.away?.name,kickoff:m.kickoff}))]
      .filter(g=>involves(g,name)&&Date.parse(g.kickoff)>soon).sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff));
    const laterOpps=[];const nextOpps=next.map(p=>homeSame(p.home,name)?p.away:p.home);
    later.forEach(g=>{const opp=homeSame(g.home,name)?g.away:g.home;if(opp&&!nextOpps.some(n=>homeSame(n,opp))&&!laterOpps.some(o=>homeSame(o.name,opp)))laterOpps.push({name:opp,kickoff:g.kickoff})});
    kinds.push(laterOpps.map(o=>({team:o.name,label:'Future opponent',why:`${esc(short)} plays ${esc(homeShort(o.name))} on ${esc(day(o.kickoff))}.`})));
    // Past opponent: the rating is opponent-adjusted, so how a beaten (or
    // beating) team does now changes this team's schedule strength.
    const results=typeof MATCHDAY_ENGINE_RESULTS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_RESULTS)?MATCHDAY_ENGINE_RESULTS:[];
    const pastOpps=[];results.filter(r=>r.sport===sport&&involves(r,name)).sort((a,b)=>String(b.played_on).localeCompare(String(a.played_on))).forEach(r=>{
      const home=homeSame(r.home,name),opp=home?r.away:r.home,us=Number(home?r.home_score:r.away_score),them=Number(home?r.away_score:r.home_score);
      if(!pastOpps.some(o=>homeSame(o.team,opp)))pastOpps.push({team:opp,label:'Past opponent',
        why:`${esc(homeShort(opp))} ${them>us?'beat':'lost to'} ${esc(short)} ${Math.max(us,them)}–${Math.min(us,them)} on ${esc(day(r.played_on+'T12:00:00Z'))}. Its results feed ${esc(short)}'s schedule strength.`});
    });
    kinds.push(pastOpps);
    // Conference headliner: the best-ranked meeting in the conference this week.
    if(conf){
      const inConf=n=>conf.teams.some(tm=>homeSame(tm.name,n)),rk=n=>powerRank(n)??999;
      kinds.push(homeStakesGames().filter(p=>p.sides?.length&&inConf(p.home)&&inConf(p.away)&&!involves(p,name))
        .sort((a,b)=>(rk(a.home)+rk(a.away))-(rk(b.home)+rk(b.away)))
        .map(p=>({p,label:`${conf.group} headliner`,why:`The best-ranked ${esc(conf.group)} meeting this week by power rating.`})));
    }
    const watch=[];
    // A team appears on the board once: the next opponent is already in Next
    // game, so a card about its other game reads as a repeat (owner, 2026-11-20).
    const shown=next.flatMap(p=>[p.home,p.away]).filter(Boolean);
    const onBoard=n=>shown.some(x=>homeSame(x,n));
    const take=c=>{
      if(c.used)return false;
      const p=c.p?(!seen.has(String(c.p.event_id))?c.p:null):gameOf(c.team,c.before);
      if(!p||onBoard(p.home)||onBoard(p.away))return false;
      c.used=true;seen.add(String(p.event_id));shown.push(p.home,p.away);
      watch.push({p,label:c.label,why:c.why,teams:[p.home,p.away].map(n=>({name:n,pct:side(p,n),meta:meta(n)}))});
      return true;
    };
    // One game per kind, never two of a kind (owner, 2026-11-20): fewer cards
    // when fewer kinds apply.
    for(const list of kinds){if(watch.length>=3)break;list.some(take)}
    return {row,name,short,cfp:mine,conf,changed,cards,watch};
  });
  return {teams,followed:favoriteTeams().length};
}
/* What changed (Build 1121E): the week's story on the left, the rating behind
   it on the right. Owner, 2026-11-21, on the three-line version: "a bit
   boring, there has to be some more info". Everything here is already on the
   page -- the ranking row, the locked picks and the results -- so nothing is
   estimated: a missing value drops its line instead of showing a placeholder.
   Story: the rank move and where it came from, then each final with the
   opponent's rank, the venue, the model's and market's pregame chance, an
   upset tag, and (football) the play-by-play that sits behind the score.
   Tiles: rating, offense, defense, schedule, scoring margin and form, each
   ranked among the rated teams. */
function homeRankAmong(rows,key,value,higherIsBetter){
  const v=homeNum(value);if(v==null)return null;
  return 1+rows.filter(r=>{const o=homeNum(r[key]);return o!=null&&(higherIsBetter?o>v:o<v)}).length;
}
function homeYourChangedHTML(y,edition){
  const t=homeRankingTable(),rows=t?.rankings||[],row=y.row;
  const m=homeNum(row.movement),rank=homeNum(row.rank),prev=homeNum(row.previous_rank);
  const arrow=(n,tail)=>n>0?`<span class="homeWeekMove up">▲${n}</span>${tail}`:n<0?`<span class="homeWeekMove down">▼${-n}</span>${tail}`:'';
  // Build 1123A: the left column was five lines of prose beside half-empty
  // tiles. The preseason rank rides on the move line, the record on the form
  // tile, and the "now, not earned" footnote became the Rating tile's tooltip.
  const pre=homeNum(row.preseason_rank);
  const from=[prev!=null&&m?`from #${prev}`:'',pre!=null?`preseason #${pre}`:''].filter(Boolean).join(' · ');
  const move=m==null?'':`${m?arrow(m,` to #${rank} in the power rating`):`Unchanged at #${rank} in the power rating`}${from?`<small> ${from}</small>`:''}`;
  const pct=c=>typeof ratingChancePct==='function'?ratingChancePct(c):Math.round(c)+'%';
  const powerOf=n=>homeNum(rows.find(r=>homeSame(r.name||r.team_name,n))?.rank);
  const sign=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2);
  const games=y.changed.map(g=>{
    const opp=esc(homeShort(g.opponent)),orank=powerOf(g.opponent);
    const where=g.neutral?'Neutral site':g.home?'Home':'Away';
    const c=g.chance;
    const tag=c==null?'':g.won&&c<45?['up','Upset win']:!g.won&&c>55?['down','Upset loss']:c>=45&&c<=55?['','Coin flip']:['','As expected'];
    const odds=c!=null?`<span title="${esc(y.short)}'s pregame chance to win">Model ${pct(c)}${g.market!=null?`, market ${pct(g.market)}`:''}</span>`:'No locked pick';
    let plays='';
    if(g.plays){
      const a=homeNum(g.plays.mine.epa_per_play),b=homeNum(g.plays.theirs.epa_per_play);
      const sa=homeNum(g.plays.mine.success_rate),sb=homeNum(g.plays.theirs.success_rate);
      if(a!=null&&b!=null){
        const better=a>b,verdict=better===g.won?(better?`Out-played ${opp}`:`Out-played by ${opp}`):(better?'Won the plays, lost the score':'Lost the plays, won the score');
        plays=`<small class="homeYourPlays"><b>${verdict}.</b> ${sign(a)} vs ${sign(b)} EPA/play${sa!=null&&sb!=null?` · ${Math.round(sa*100)}% vs ${Math.round(sb*100)}% success`:''}</small>`;
      }
    }
    return `<li><span class="homeYourResult"><b>${g.won?'Beat':'Lost to'} ${opp} ${g.mine}–${g.theirs}</b>${tag?`<i class="${tag[0]}">${tag[1]}</i>`:''}</span>`
      +`<small>${where}${orank!=null?` vs Power #${orank}`:''} · ${odds}</small>${plays}</li>`;
  }).join('');
  const quiet=!y.changed.length?`<li><small>${m?'Did not play; teams around it moved.':'Did not play this week.'}</small></li>`:'';
  // Tiles: each value with its rank among the rated teams. Defense is points
  // allowed, so lower ranks higher; schedule strength is higher-is-harder.
  const n=rows.length,f1=v=>homeNum(v)==null?null:homeNum(v).toFixed(1);
  const margin=homeNum(row.scoring_margin),form=String(row.recent_form||'').replace(/[^WL]/g,'').slice(-5).split('');
  // Neither sport can end level: a "D" in the engine's form string is a game
  // its record does not count (8 basketball teams on 2026-11-16), so it is dropped.
  const tiles=[
    ['Rating',f1(row.rating),rank!=null?`#${rank} of ${n}`:'','How good the team is now, not what it has earned'],
    ['Offense',(r=>r?`#${r}`:null)(homeRankAmong(rows,'adj_o',row.adj_o,true)),f1(row.adj_o)!=null?`${f1(row.adj_o)} scored`:''],
    ['Defense',(r=>r?`#${r}`:null)(homeRankAmong(rows,'adj_d',row.adj_d,false)),f1(row.adj_d)!=null?`${f1(row.adj_d)} allowed`:''],
    ['Schedule',(r=>r?`#${r}`:null)(homeRankAmong(rows,'sos',row.sos,true)),f1(row.sos)!=null?`Strength ${f1(row.sos)}`:''],
    ['Margin',margin==null?null:(margin>0?'+':margin<0?'−':'')+Math.abs(margin).toFixed(1),margin==null?'':'Per game'],
    [`Last ${form.length}`,form.length?`<span class="homeYourForm">${form.map(c=>`<i class="${c==='W'?'w':'l'}">${c}</i>`).join('')}</span>`:null,row.record?`${esc(row.record)} season`:''],
  ].filter(x=>x[1]!=null);
  // Direction A (owner, 2026-12-16): one headline, then plain rows you scan
  // down -- no boxes, no tiles, nothing to hunt for.
  // Direction A2 (owner, 2026-12-16): the next game on top, the numbers as one
  // strip, the week's story beneath. Returns the pieces; homeYourTeamHTML
  // places them.
  const strip=tiles.map(([label,value,note,tip])=>`<div${tip?` title="${tip}"`:''}><span>${label}</span><strong>${value}</strong>${note?`<small>${note}</small>`:''}</div>`).join('');
  return {move,story:`<ul class="homeYourResults">${games}${quiet}</ul>`,strip:tiles.length?`<div class="homeYourStrip">${strip}</div>`:'',
    rank,m,form,f1,n,margin,offRank:homeRankAmong(rows,'adj_o',row.adj_o,true),defRank:homeRankAmong(rows,'adj_d',row.adj_d,false),powerOf,pct};
}
// One plain row per game that bears on the team: what kind of game, who,
// when, and the chance that matters (the followed team's, or the favourite's).
function homeYourGameRowHTML(r,y){
  const p=r.p,match=homeFindMatch(p);
  const mine=r.teams.find(t=>homeSame(t.name,y.name));
  const fav=[...r.teams].sort((a,b)=>(homeNum(b.pct)??-1)-(homeNum(a.pct)??-1))[0];
  const side=mine||fav,pct=homeNum(side?.pct);
  const who=mine?`vs ${esc(homeShort(r.teams.find(t=>t!==mine)?.name||''))}`:`${esc(homeShort(p.away))} at ${esc(homeShort(p.home))}`;
  const chance=pct!=null?`<strong class="${pct>=50?'win':''}">${modelPctLabel(pct)}</strong><small>${mine?'to win':esc(homeShort(side.name))}</small>`:'<strong>–</strong><small></small>';
  const why=r.why?`<p>${r.why}</p>`:'';
  const body=`<span class="homeYourGameKind">${esc(r.label)}<small>${esc(kickIn(p.kickoff))}</small></span><span class="homeYourGameWho">${teamMark((mine?r.teams.find(t=>t!==mine):side)?.name||'')}<b>${who}</b>${why}</span><span class="homeYourGamePct">${chance}</span>`;
  return match?`<li><button type="button" onclick="openMatchModal('${esc(String(match.id))}')">${body}</button></li>`:`<li><div>${body}</div></li>`;
}
function homeYourTeamHTML(){
  const d=homeYourTeamData(),sport=currentSportKey()==='ncaam'?'college basketball':'college football';
  if(!d.teams.length){
    const lead=d.followed?`None of the teams you follow play ${sport}. Add one to see its next game, what moved its rating, and the games around it.`:`Follow a team to see its next game, what moved its rating, and the games around it.`;
    // Rated teams only, by their full names: the Settings list also holds every
    // feed's short name, so each school appears there twice.
    const names=(homeRankingTable()?.rankings||[]).map(r=>r.name||r.team_name).filter(Boolean).sort((a,b)=>a.localeCompare(b));
    const picker=`<select class="favAdd" onchange="if(this.value){toggleFavoriteTeam(this.value);this.value=''}" aria-label="Choose a team to follow"><option value="">Choose a team…</option>${names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select>`;
    return `<div class="homeYourEmpty"><p>${lead}</p>${picker}</div>`;
  }
  const edition=homeRankingTable()?.published_on;
  const fmt=edition?new Date(edition+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'';
  return `<div class="homeYour">`+d.teams.map(y=>{
    const rec=y.row.record?` · ${esc(y.row.record)}`:'';
    const conf=y.conf?.started?` · ${homeOrdinal(y.conf.index+1)} in the ${esc(y.conf.group)}`:'';
    // No game ahead: say so in the header line instead of a near-empty box (1211D).
    const idle=!y.cards.length&&!y.watch.length;
    const head=`<div class="homeYourHead">${teamMark(y.name)}<b>${esc(y.name)}</b><small>Power #${y.row.rank}${y.cfp!=null?` · CFP #${y.cfp}`:''}${rec}${conf}${idle?' · No game scheduled':''}</small></div>`;
    const parts=homeYourChangedHTML(y,fmt),first=y.cards[0];
    // The hero: the next game, big, with the team's chance. No game ahead:
    // the rating move takes the hero instead.
    let hero;
    if(first){
      const p=first.p,match=homeFindMatch(p),mine=first.teams.find(t=>homeSame(t.name,y.name)),opp=first.teams.find(t=>t!==mine);
      const pct=homeNum(mine?.pct);
      const body=`<span class="homeYourHeroText"><em>${esc(first.label)} · ${esc(kickIn(p.kickoff))}</em><b>${teamMark(opp?.name||'')}${esc(homeShort(y.name))} ${homeSame(p.home,y.name)?'vs':'at'} ${esc(homeShort(opp?.name||''))}</b><small>${parts.move}</small></span>`
        +`<span class="homeYourHeroPct${pct!=null&&pct>=50?' win':''}">${pct!=null?modelPctLabel(pct):'–'}<small>to win</small></span>`;
      hero=match?`<button type="button" class="homeYourHero" onclick="openMatchModal('${esc(String(match.id))}')">${body}</button>`:`<div class="homeYourHero">${body}</div>`;
    }else hero=`<div class="homeYourHero"><span class="homeYourHeroText"><em>This week</em><b>${parts.move}</b></span></div>`;
    const rest=[...y.cards.slice(1),...y.watch];
    // Layout A (owner, 2026-12-17: "A", the scoreboard): the matchup leads,
    // three numbers under it, then everything else as one plain list.
    {
      const P=parts,row=y.row,f1=P.f1;
      // Two halves in team colours, the followed team's chance on its own side.
      const half=(nm,sub,right,extra='')=>`<span class="ysHalf${right?' r':''}" style="--c:${teamRowColour(nm)}"><span class="ysName"><i aria-hidden="true">${esc(teamLetters(nm))}</i><b>${esc(homeShort(nm))}</b><small>${sub}</small></span>${extra}</span>`;
      const own=`${esc(row.record||'')}${row.record?' · ':''}Power #${esc(row.rank)}`;
      let board;
      if(first){
        const p=first.p,match=homeFindMatch(p),mine=first.teams.find(t=>homeSame(t.name,y.name)),opp=first.teams.find(t=>t!==mine);
        const pct=homeNum(mine?.pct),orank=P.powerOf(opp?.name||''),chance=pct!=null?modelPctLabel(pct):'–';
        const where=p.neutral?'Neutral site':homeSame(p.home,y.name)?'Home':'Away';
        const inner=`<span class="ysTop"><em>${esc([...new Set([first.label,kickIn(p.kickoff)].map(x=>String(x||'').toLowerCase()))].filter(Boolean).join(' · '))}</em><small>${where}</small><strong>${chance} <small>to win</small></strong></span>`
          +half(y.name,own,false,`<strong class="ysChance">${chance}<small>to win</small></strong>`)
          +half(opp?.name||'',[homeRankingTable()?.rankings.find(r=>homeSame(r.name,opp?.name||''))?.record,orank!=null?`Power #${orank}`:''].filter(Boolean).map(esc).join(' · '),true);
        board=match?`<button type="button" class="ysBoard" onclick="openMatchModal('${esc(String(match.id))}')">${inner}</button>`:`<div class="ysBoard">${inner}</div>`;
      }else board=`<div class="ysBoard ysIdle"><span class="ysTop"><em>No game in the next 7 days</em></span>${half(y.name,own,false)}</div>`;
      const mv=P.m?`<span class="${P.m>0?'up':'down'}">${P.m>0?'▲':'▼'}${Math.abs(P.m)}</span> this week`:'unchanged this week';
      const g=y.changed[0];
      const last=g?`${g.won?'Beat':'Lost to'} ${esc(homeShort(g.opponent))} ${g.mine}–${g.theirs}`:(row.record?`${esc(row.record)} season`:'');
      const tiles=[
        ['Rating',f1(row.rating)??'–',`#${esc(P.rank??'–')} · ${mv}`],
        ['Offense · Defense',`#${P.offRank??'–'} · #${P.defRank??'–'}`,[f1(row.adj_o)!=null?`${f1(row.adj_o)} scored`:'',f1(row.adj_d)!=null?`${f1(row.adj_d)} allowed`:''].filter(Boolean).join(' · ')],
        [P.form.length?'Form':'Record',P.form.length?`<span class="homeYourForm">${P.form.map(c=>`<i class="${c==='W'?'w':'l'}">${c}</i>`).join('')}</span>`:esc(row.record||'–'),last],
      ].map(([l,v,s2])=>`<div class="ysTile"><span>${l}</span><strong>${v}</strong><small>${s2}</small></div>`).join('');
      const also=rest.map(r=>{
        const p=r.p,match=homeFindMatch(p),mn=r.teams.find(t=>homeSame(t.name,y.name));
        const fav=[...r.teams].sort((a,b)=>(homeNum(b.pct)??-1)-(homeNum(a.pct)??-1))[0],sd=mn||fav,pc=homeNum(sd?.pct);
        const who=mn?`${esc(homeShort(y.name))} vs ${esc(homeShort(r.teams.find(t=>t!==mn)?.name||''))}`:`${esc(homeShort(p.away))} at ${esc(homeShort(p.home))}`;
        const body=`${teamMark((mn?r.teams.find(t=>t!==mn):sd)?.name||'')}<span class="ysWho"><b>${who}</b><small>${esc(r.label)} · ${esc(kickIn(p.kickoff))}</small></span><span class="ysPct"><strong class="${pc!=null&&pc>=50&&mn?'win':''}">${pc!=null?modelPctLabel(pc):'–'}</strong><small>${mn?'to win':esc(homeShort(sd?.name||''))}</small></span>`;
        return `<li>${match?`<button type="button" onclick="openMatchModal('${esc(String(match.id))}')">${body}</button>`:`<div>${body}</div>`}</li>`;
      }).join('');
      const list=also?`<div class="ysAlso"><span class="ysAlsoHead">Also this week</span><ul>${also}</ul></div>`:'';
      const rootingA=currentSportKey()==='ncaam'?`<div class="homeRooting" data-home-rooting="${esc(y.name)}" hidden></div>`:'';
      return `<section class="homeYourTeam ysA" aria-label="${esc(y.name)}">${board}<div class="ysTiles">${tiles}</div>${list}${rootingA}</section>`;
    }
    // What changed spans the grid's first row, so the columns are sized for
    // the game cards below it.
    // Basketball: the rooting guide fills in once bracketology has loaded, and
    // stays hidden for a team with nothing that clears its noise floor.
    const rooting=currentSportKey()==='ncaam'?`<div class="homeRooting" data-home-rooting="${esc(y.name)}" hidden></div>`:'';
    return `<section class="homeYourTeam" aria-label="${esc(y.name)}">${head}<div class="homeYourA2">${hero}${parts.strip}${parts.story}${gameList}</div>${rooting}</section>`;
  }).join('')+`</div>`;
}
function homeWeekHTML(){
  const sport=currentSportKey();if(!['ncaaf','ncaam'].includes(sport))return '';
  const tab=homeWeekTab();
  const meta=tab==='recap'?homeWeekLabel(centralWeekKeys(homeRecapAnchor()))
    :tab==='yours'?'Teams you follow · next 7 days'
    :sport==='ncaaf'?'Next 7 days · CFP ranking':'Next 7 days · bracketology';
  const body=tab==='recap'?homeRecapHTML()
    :tab==='yours'?homeYourTeamHTML()
    :sport==='ncaaf'?homeStakesRowsHTML(homeFootballStakes())
    :`<div data-home-stakes><div class="gamesEmpty">Loading bracketology…</div></div>`;
  const tabs=HOME_WEEK_TABS.map(([key,label])=>
    `<button type="button" role="tab" id="homeWeekTab-${key}" aria-selected="${key===tab}" aria-controls="homeWeekPanel" tabindex="${key===tab?0:-1}" onclick="setHomeWeekTab('${key}')" onkeydown="homeWeekTabKey(event)">${label}</button>`).join('');
  // Links live in the header line beside the date: a button alone under the
  // content left a full-width empty row (owner, 2026-11-20).
  const link=(go,label)=>`<button type="button" class="homeWeekLink" onclick="${go}">${label} <span aria-hidden="true">→</span></button>`;
  const links=tab==='recap'?link("setView('score')",'Scorecard')+link("setView('groups')",'Rankings'):tab==='yours'?link("toggleAccountMenu(true)",'Change teams'):link('openAllGames()','All games');
  return `<section class="homeWeek" data-home-week><div class="gamesSectionHead homeWeekHead"><div class="homeWeekTabs" role="tablist" aria-label="The week">${tabs}</div><div class="homeWeekMeta"><small>${esc(meta)}</small>${links}</div></div>`
    +`<div id="homeWeekPanel" role="tabpanel" aria-labelledby="homeWeekTab-${tab}">${body}</div></section>`;
}
/* Rooting guide (basketball): this week's games whose result moves a followed
   team's NCAA tournament odds most, from bracketology's own simulated seasons
   (the engine splits them by who won each game; nothing is computed here).
   One compact row of tiles, one per game; the engine sends at most five. */
function homeRootingHTML(rows,teams,name){
  const nm=k=>esc(homeShort(teams[k]?.team_name||k));
  const odds=v=>window.MatchdayBracketology?.formatOdds?window.MatchdayBracketology.formatOdds(v):Math.round(v*100)+'%';
  const day=d=>{const t=Date.parse(String(d||'')+'T12:00:00Z');return Number.isFinite(t)?new Date(t).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'}):''};
  const tiles=rows.map(r=>{
    const own=r.own_game,root=teams[r.root_for]?.team_name;
    const head=own?`${homeSame(root,name)?'Win':'Root for'} vs ${nm(r.against)}`:`Root for ${nm(r.root_for)}`;
    const sub=own?day(r.date):`over ${nm(r.against)} · ${esc(day(r.date))}`;
    const tip=`${homeShort(name)} makes the field in ${odds(r.if_root_wins)} of simulated seasons when ${homeShort(root)} wins, ${odds(r.if_root_loses)} when ${homeShort(teams[r.against]?.team_name||'')} wins.`;
    // The swing drawn on a 0–100% track: from the odds if it goes the other way to the odds if it goes yours.
    const pct=v=>Math.max(0,Math.min(100,Number(v)*100));
    const lo=pct(r.if_root_loses),hi=pct(r.if_root_wins);
    return `<div class="homeRootTile" title="${esc(tip)}"><span><b>${head}</b><small>${sub}</small></span>`
      +`<i class="homeRootBar" aria-hidden="true"><i style="left:${lo}%;width:${Math.max(.5,hi-lo)}%"></i><em style="left:${hi}%"></em></i>`
      +`<strong><small>${odds(r.if_root_loses)} →</small> ${odds(r.if_root_wins)}</strong></div>`;
  }).join('');
  // Up to three across; more fold onto two lines, the last tile widening so no cell sits empty.
  const n=rows.length,cols=n<=3?n:Math.ceil(n/2),rest=n%cols;
  return `<span class="homeStakesHead"><em>Rooting guide</em><small title="Share of simulated seasons ${esc(homeShort(name))} makes the NCAA field, if each game goes the other way, then your way. Read off bracketology's simulations; shown only when the difference is well clear of simulation noise.">Tournament odds if it goes your way</small></span>`
    +`<div class="homeRootRow" style="--n:${cols};--last:${rest?cols-rest+1:1}">${tiles}</div>`;
}
/* Rooting guide 2 (owner, 2026-12-16: "bracketology and seeding implications,
   wins from other teams we benefit from"). Everything is read from
   bracketology's snapshot and the engine's picks; nothing is forecast here.
   Left: where the team stands (in-field odds, likely seed, the seed spread).
   Right: who to root for this week, in three kinds: games bracketology finds
   move the team's odds, past opponents the team beat (their wins lift the
   team's resume), and bubble teams (their losses free a spot), the last only
   while the team is not already safely in. */
function homeRooting2HTML(key,data,name){
  const T=data.teams||{},me=T[key],odds=me?.odds||{};if(!me)return '';
  const short=n=>esc(homeShort(n||''));
  const pct=v=>v==null||!Number.isFinite(Number(v))?'–':(v>=0.995?'>99%':v<0.005&&v>0?'<1%':Math.round(v*100)+'%');
  const day=d=>{const t=Date.parse(String(d||'').slice(0,10)+'T12:00:00Z');return Number.isFinite(t)?new Date(t).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'}):''};
  const seeds=odds.seed||{},nums=Object.keys(seeds).filter(k=>k!=='out').map(Number).sort((a,b)=>a-b);
  const mode=nums.reduce((b,n)=>seeds[n]>(seeds[b]||0)?n:b,nums[0]);
  const maxP=Math.max(...nums.map(n=>seeds[n]),seeds.out||0,0.0001);
  const move=me.movement?.make_field,mv=Number.isFinite(move)&&Math.abs(move)>=0.005?`<span class="${move>0?'up':'down'}">${move>0?'▲':'▼'} ${Math.abs(Math.round(move*100))} pts this week</span>`:'';
  const bars=[...nums,'out'].map(n=>{const v=seeds[n]||0;return `<li class="${n===mode?'on':''}" title="${n==='out'?'Misses the field':n+' seed'}: ${pct(v)}"><i style="height:${Math.max(2,v/maxP*100)}%"></i><span>${n==='out'?'Out':n}</span></li>`}).join('');
  const q1=me.quadrants?.Q1,facts=[me.record?`<b>${esc(me.record)}</b><span>Record</span>`:'',me.resume_rank?`<b>#${esc(me.resume_rank)}</b><span>Resume</span>`:'',q1?`<b>${q1[0]}–${q1[1]}</b><span>Quad 1</span>`:'',me.conference_record?`<b>${esc(me.conference_record)}</b><span>${esc(String(me.conference||'').replace(/ Conference$/,''))}</span>`:''].filter(Boolean).map(x=>`<div>${x}</div>`).join('');
  const picture=`<div class="rgPicture"><div class="rgPicHead"><em>Tournament picture</em>${mv}</div>`
    +`<div class="rgBig"><div><strong>${pct(odds.make_field)}</strong><small>in the field</small></div><div><strong>${mode?mode:'–'}</strong><small>likely seed</small></div><div><strong>${pct(odds.rounds?.S16)}</strong><small>Sweet 16</small></div></div>`
    +`<ol class="rgSeeds" aria-label="Chance of each seed">${bars}</ol><div class="rgFacts">${facts}</div></div>`;
  // Root for: three kinds of game, each row one plain sentence and a number.
  const picks=typeof bbSportRows==='function'&&typeof MATCHDAY_ENGINE_PICKS!=='undefined'?bbSportRows(MATCHDAY_ENGINE_PICKS):[];
  const now=Date.now(),soon=now+14*86400000,same=(a,b)=>typeof bbNameMatches==='function'?bbNameMatches(a,b):homeSame(a,b);
  const upcoming=picks.filter(p=>{const t=Date.parse(p.kickoff);return t>now&&t<soon});
  const chanceOf=(p,team)=>{const m=Number(p.model_pct);if(!Number.isFinite(m))return null;return same(p.pick_name,team)?m:100-m};
  const rows=[];
  for(const r of (data.rooting||{})[key]||[]){
    if(!T[r.root_for]||!T[r.against])continue;
    const root=T[r.root_for].team_name,vs=T[r.against].team_name;
    rows.push({kind:'swing',mark:root,head:r.own_game?`Beat ${short(vs)}`:`${short(root)} over ${short(vs)}`,sub:day(r.date),
      num:`${pct(r.if_root_loses)} → ${pct(r.if_root_wins)}`,why:'your odds of making the field'});
  }
  const seen=new Set(rows.map(r=>r.head));
  for(const w of me.best_wins||[]){
    const g=upcoming.find(p=>same(p.home,w.opponent)||same(p.away,w.opponent));if(!g)continue;
    const opp=same(g.home,w.opponent)?g.away:g.home,c=chanceOf(g,w.opponent);
    const head=`${short(w.opponent)} over ${short(opp)}`;if(seen.has(head))continue;seen.add(head);
    rows.push({kind:'past',mark:w.opponent,head,sub:`${day(g.kickoff)} · you beat them ${day(w.date).replace(/^\w+, /,'')}`,num:c==null?'':modelPctLabel(c),why:'their win makes yours worth more'});
    if(rows.filter(r=>r.kind==='past').length>=5)break;
  }
  if(!(odds.make_field>=0.9)){
    const bub=data.bubble||{},label={last_four_in:'last four in',first_four_out:'first four out',next_four_out:'next four out',last_four_byes:'last four byes'};
    for(const [grp,keys] of Object.entries(bub)){for(const k of keys||[]){
      if(k===key||!T[k])continue;const nm=T[k].team_name;
      const g=upcoming.find(p=>same(p.home,nm)||same(p.away,nm));if(!g)continue;
      const opp=same(g.home,nm)?g.away:g.home,c=chanceOf(g,opp);
      rows.push({kind:'bubble',mark:opp,head:`${short(opp)} over ${short(nm)}`,sub:`${day(g.kickoff)} · ${esc(homeShort(nm))} is ${label[grp]||'on the bubble'}`,num:c==null?'':modelPctLabel(c),why:'a bubble loss frees a spot'});
      if(rows.filter(r=>r.kind==='bubble').length>=3)break;}
      if(rows.filter(r=>r.kind==='bubble').length>=3)break;}
  }
  // The box is always full (owner, 2026-12-22): short of five rows, it adds the
  // other games of teams this one plays next, then this team's own games.
  const mine=upcoming.filter(p=>same(p.home,me.team_name)||same(p.away,me.team_name)).sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff));
  const against=g=>same(g.home,me.team_name)?g.away:g.home,FULL=5;
  for(const g of mine){
    if(rows.length>=FULL)break;
    const foe=against(g),o=upcoming.find(p=>p!==g&&Date.parse(p.kickoff)<Date.parse(g.kickoff)&&(same(p.home,foe)||same(p.away,foe)));if(!o)continue;
    const vs=same(o.home,foe)?o.away:o.home,c=chanceOf(o,foe),head=`${short(foe)} over ${short(vs)}`;
    if(same(vs,me.team_name)||seen.has(head))continue;seen.add(head);
    rows.push({kind:'next',mark:foe,head,sub:`${day(o.kickoff)} · you play them ${day(g.kickoff).replace(/^\w+, /,'')}`,num:c==null?'':modelPctLabel(c)});
  }
  for(const g of mine){
    if(rows.length>=FULL)break;
    const foe=against(g),c=chanceOf(g,me.team_name),head=`Beat ${short(foe)}`;if(seen.has(head))continue;seen.add(head);
    rows.push({kind:'own',mark:foe,head,sub:`${day(g.kickoff)} · ${same(g.home,me.team_name)?'home':'away'}`,num:c==null?'':modelPctLabel(c)});
  }
  const bar=num=>{const p=/^\D?([\d.]+)%$/.exec(num);return p?`<i class="rgBar" aria-hidden="true"><i style="width:${p[1]}%"></i></i>`:''};
  const groups=[['swing','This week','Odds in the field: if it goes the other way → your way'],['past','Teams you beat','Their chance to win'],['bubble','Bubble','Chance the bubble team loses'],['next','Teams you play next','Their chance to win'],['own','Your games','Your chance to win']]
    .map(([k,t,n])=>{const rs=rows.filter(r=>r.kind===k);if(!rs.length)return '';
      return `<div class="rgGroup" style="--rows:${rs.length}"><div class="rgGroupHead"><em>${t}</em><small>${n}</small></div><ul>${rs.map(r=>`<li><span class="rgMark">${teamMark(r.mark)}</span><span class="rgText"><b>${r.head}</b><small>${r.sub}</small></span>${bar(r.num)}<strong>${r.num}</strong></li>`).join('')}</ul></div>`}).join('');
  const root=`<div class="rgRoot"><div class="rgPicHead"><em>Root for</em></div>${groups||`<p class="rgNone">No games this week change ${short(name)}'s picture.</p>`}</div>`;
  return `<div class="rgPanel">${picture}${root}</div>`;
}
function homeRootingHydrate(){
  const hosts=[...document.querySelectorAll('[data-home-rooting]')];
  if(!hosts.length||!window.MatchdayBracketology?.snapshot)return;
  window.MatchdayBracketology.snapshot().then(data=>{
    const teams=data?.teams||{};
    hosts.forEach(host=>{
      if(!host.isConnected)return;
      const name=host.dataset.homeRooting;
      const key=Object.keys(teams).find(k=>homeSame(teams[k].team_name,name));
      const html=key?homeRooting2HTML(key,data,teams[key].team_name):'';
      if(!html)return;
      host.innerHTML=`<span class="homeStakesHead"><em>Rooting guide</em><small>From bracketology's simulated seasons</small></span>`+html;
      host.hidden=false;
    });
  }).catch(()=>{});
}
function homeWeekHydrate(){
  if(currentSportKey()==='ncaam')homeRootingHydrate();
  const host=document.querySelector('[data-home-stakes]');
  if(!host||currentSportKey()!=='ncaam')return;
  homeBasketballStakes().then(result=>{if(host.isConnected)host.innerHTML=homeStakesRowsHTML(result)})
    .catch(()=>{if(host.isConnected)host.innerHTML=`<div class="gamesEmpty">Bracketology is not available right now.</div>`});
}
function setHomeWeekTab(tab){
  HOME_WEEK_TAB=HOME_WEEK_TABS.some(([key])=>key===tab)?tab:'recap';
  // Only this section is redrawn, and the button stays where it was pressed.
  // Redrawing all of Home moved the page (owner, 2026-12-16 and 2026-12-24).
  const old=document.querySelector('#view-home [data-home-week]');if(!old){renderHome();return}
  const id='homeWeekTab-'+HOME_WEEK_TAB;
  homeHoldPlace(()=>document.getElementById(id),()=>{old.outerHTML=homeWeekHTML();homeWeekHydrate();balanceHomeSupport()});
  document.getElementById(id)?.focus({preventScroll:true});
}
/* Redraw part of Home with one element kept at the same height on screen. A
   computer scrolls the .content panel, a phone the window. When the new content
   is shorter the page would run out and slide, so room is left at the very
   bottom, and it goes away as the visitor scrolls up. */
function homeHoldPlace(anchor,draw){
  const panel=document.querySelector('.content'),inner=panel&&/auto|scroll/.test(getComputedStyle(panel).overflowY);
  const box=inner?panel:document.scrollingElement,host=$('#view-home'),top=()=>anchor()?.getBoundingClientRect().top||0,was=top();
  let room=host.querySelector('.homeRoom');
  if(!room){room=document.createElement('div');room.className='homeRoom';room.setAttribute('aria-hidden','true');host.append(room);
    const on=inner?panel:window,trim=()=>{if(!room.isConnected){on.removeEventListener('scroll',trim);return}
      const h=room.offsetHeight,spare=box.scrollHeight-box.clientHeight-box.scrollTop;if(h&&spare>0)room.style.height=Math.max(0,h-Math.floor(spare))+'px'};
    on.addEventListener('scroll',trim,{passive:true});room.trim=trim}
  const kept=room.offsetHeight;draw();
  const hold=()=>{box.scrollTop+=top()-was;const short=top()-was;if(short>1){room.style.height=room.offsetHeight+Math.ceil(short)+'px';box.scrollTop+=short}};
  if(kept)room.style.height=kept+'px';hold();requestAnimationFrame(()=>{hold();room.trim()});
}
function homeWeekTabKey(event){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  const keys=HOME_WEEK_TABS.map(([key])=>key),i=keys.indexOf(homeWeekTab()),n=keys.length;
  setHomeWeekTab(event.key==='Home'?keys[0]:event.key==='End'?keys[n-1]:keys[(i+(event.key==='ArrowRight'?1:n-1))%n]);
}
function gamesFeaturedHTML(read){
  const m=read.match;
  const comparison=read.market==null
    ?`<div><span>Market</span><b>No snapshot yet</b></div><div><span>Difference</span><b>Not available</b></div>`
    :`<div><span>Market</span><b>${read.market.toFixed(1)}%</b></div><div><span>Difference</span><b class="${read.difference>0?'up':read.difference<0?'down':''}">${read.difference>0?'+':''}${read.difference.toFixed(1)} pts</b></div>`;
  const model=read.model==null
    ?`<div><span>Live model</span><b>No prediction yet</b></div>`
    :`<div><span>Live model · ${esc(read.pick)}</span><b>${modelPctLabel(read.model)}</b></div>`;
  return `<button type="button" class="gamesFeaturedButton" onclick="openMatchModal('${esc(String(m.id))}')"><span class="gamesFeaturedWhen">${esc(m.stage||'Fixture')} · ${esc(kickIn(m.kickoff)+watchTag(m))}</span><strong><span class="gamesFeaturedTeam">${teamMark(m.home?.name)}<span>${esc(m.home?.name||'Home')}</span></span><i>vs</i><span class="gamesFeaturedTeam away">${teamMark(m.away?.name)}<span>${esc(m.away?.name||'Away')}</span></span></strong><div class="gamesFeaturedCompare">${model}${comparison}</div><em>View analysis <span aria-hidden="true">→</span></em></button>`;
}
// Home has no fixture board of its own, so "View all games" opens the Games
// view; where the board is on the same page, it scrolls to it instead.
// Only the open view counts: every view keeps a layout box, so offsetParent
// once found the hidden Games board from Home and the click did nothing.
function openAllGames(){
  const board=VIEW==='matches'&&document.querySelector('#view-matches .gamesFixtureBoard');
  if(board){board.scrollIntoView({behavior:prefersReducedMotion()?'auto':'smooth'});return}
  setView('matches');
}
// Home's market differences (1211E): the same reads as the list below,
// stated from the side Matchday rates above the market, as cards.
function gamesDifferencesHTML(reads){
  const rows=reads.length?reads.map(read=>{
    const m=read.match;
    // Stated from the side Matchday rates above the market, the way Research's
    // Model-Market Watch states it (Build 1111D). From the pick's side the same
    // gap read -11.4 here and +11.3 there.
    const flip=read.difference<0,sameName=(a,b)=>typeof bbNameMatches==='function'?bbNameMatches(a,b):a===b;
    const otherSide=sameName(m.home?.name,read.pick)?m.away?.name:m.home?.name;
    const team=flip&&otherSide?otherSide:read.pick,turned=flip&&otherSide;
    const model=turned?100-read.model:read.model,market=turned?100-read.market:read.market,d=turned?-read.difference:read.difference;
    const mk=n=>typeof teamMark==='function'?teamMark(n):'';
    const content=`<i class="gdMarks">${mk(m.home?.name)}${mk(m.away?.name)}</i><span><b>${esc(m.home?.name||'Home')} vs ${esc(m.away?.name||'Away')}</b><small>${esc(typeof rsShortName==='function'?rsShortName(team):team)} ${modelPctLabel(model)} · market ${market.toFixed(1)}%</small></span><strong class="${d>0?'up':d<0?'down':''}">${d>0?'+':''}${d.toFixed(1)} pts</strong>`;
    return `<button type="button" onclick="openMatchModal('${esc(String(m.id))}')">${content}</button>`;
  }).join(''):`<div class="gamesEmpty">Model and market comparisons will appear as games are priced.</div>`;
  return `<section class="gamesDifferences${reads.length<4?' gamesDifferencesCompact':''}"><div class="gamesSectionHead"><span>Largest model / market differences</span><small>${reads.length?'Top '+reads.length:'Awaiting prices'}</small></div><div class="gamesDifferenceRows">${rows}</div><button type="button" class="gamesTextLink" onclick="openAllGames()">View all games <span aria-hidden="true">→</span></button></section>`;
}
/* The projected playoff field's top four seeds, from the same bracket data
   the Bracket tab draws, as a way into that tab from the home page. */
function gamesBracketHTML(){
  if(DATA.comp_key==='NCAAM')return `<section class="gamesRecord gamesBracket"><div><span>Projected No. 1 seeds</span><div class="homeBasketballSeeds" data-home-basketball-seeds>Loading projections…</div></div>
    <button type="button" onclick="setView('bracket')">Bracketology <span aria-hidden="true">→</span></button></section>`;
  if(String(DATA?.comp_key||'').toUpperCase()!=='NCAAF')return '';
  // The selected CFP field, once there is one, so this agrees with the
  // Spotlight above it (1211D); before Selection Day, the AP projection.
  const field=(SPOT_FEED&&SPOT_FEED.cfp&&SPOT_FEED.cfp.seeds||[]).slice(0,4).map(t=>({home_slot:t.seed,home:t.name}));
  const rounds=(typeof MATCHDAY_CFB_AP_BRACKET!=='undefined'&&MATCHDAY_CFB_AP_BRACKET)||[];
  const byes=field.length===4?field:(rounds.find(r=>/quarter/i.test(r.round||''))?.matches||[])
    .filter(m=>/^[1-4]$/.test(String(m.home_slot||''))).sort((a,b)=>Number(a.home_slot)-Number(b.home_slot));
  if(!byes.length)return '';
  const short=n=>typeof rsShortName==='function'?rsShortName(n):n;
  return `<section class="gamesRecord gamesBracket"><div><span>Playoff picture</span>`
    +`<ol class="gamesSeeds">${byes.map(m=>`<li><em>${esc(m.home_slot)}</em>${typeof teamMark==='function'?teamMark(m.home):''}<b>${esc(short(m.home))}</b></li>`).join('')}</ol></div>`
    +`<button type="button" onclick="setView('bracket')">View bracket <span aria-hidden="true">→</span></button></section>`;
}
// The post-game half of the loop on the landing page: the biggest correct
// underdog call (best call; see below)
// and the loss it was most confident in (toughest miss). Both come from the
// same locked, graded rows as the Scorecard; nothing is recomputed here.
function gamesNotableHTML(){
  const sc=typeof engineScorecard==='function'?engineScorecard():null;
  const graded=(sc?.recent||[]).filter(r=>['win','loss'].includes(String(r.result||'').toLowerCase())).slice(0,10);
  if(!graded.length)return '';
  const num=v=>Number.isFinite(Number(v))?Number(v):null;
  // A market value of 0 or 100 is a missing price, not a real probability.
  const mkt=r=>{const v=num(r.market_probability_pct);return v!=null&&v>0&&v<100?v:null};
  const wins=graded.filter(r=>String(r.result).toLowerCase()==='win'&&num(r.probability_pct)!=null&&mkt(r)!=null);
  const losses=graded.filter(r=>String(r.result).toLowerCase()==='loss'&&num(r.probability_pct)!=null);
  // Best call is the biggest upset Matchday got right: a win on the market's
  // underdog (market under 50%), lowest market price first, from the whole
  // recent record rather than the last ten. Only when there is none does it
  // fall back to the win where Matchday stood furthest above the market.
  const underdogWins=(sc?.underdog_wins||sc?.recent||[]).filter(r=>String(r.result||'').toLowerCase()==='win'&&num(r.probability_pct)!=null&&mkt(r)!=null&&mkt(r)<50)
    .sort((a,b)=>mkt(a)-mkt(b));
  const best=underdogWins[0]||wins.sort((a,b)=>(b.probability_pct-mkt(b))-(a.probability_pct-mkt(a)))[0];
  const bestLabel=underdogWins[0]?'Best underdog call':'Best call';
  const miss=losses.sort((a,b)=>b.probability_pct-a.probability_pct)[0];
  const short=n=>typeof rsShortName==='function'?rsShortName(n):n;
  const item=(r,label,won)=>{
    if(!r)return '';
    const [away,home]=String(r.event_name||'').split(' at ');
    const [hs,as]=String(r.score||'').split(/[–-]/).map(x=>x.trim());
    const game=home?`${esc(short(away))} ${esc(as||'')}, ${esc(short(home))} ${esc(hs||'')}`:esc(r.event_name||'');
    return `<li class="${won?'hit':'miss'}"><em>${label}</em><b>${typeof teamMark==='function'?teamMark(r.selection):''}${esc(short(r.selection))} <i>${won?'✓':'✗'}</i></b>`
      +`<small>${game}</small></li>`;
  };
  const body=item(best,bestLabel,true)+item(miss,'Toughest miss',false);
  if(!body)return '';
  return `<section class="gamesRecord gamesNotable"><div><span>Latest calls</span><ul>${body}</ul></div><button type="button" onclick="setView('results')">View results <span aria-hidden="true">→</span></button></section>`;
}
function gamesRecordHTML(){
  const sc=typeof engineScorecard==='function'?engineScorecard():null;
  const r=sc?.record;
  if(!sc?.available||!r?.picks)return `<section class="gamesRecord"><div><span>Public record</span><strong>Record begins after picks are graded.</strong></div><button type="button" onclick="setView('score')">View Scorecard <span aria-hidden="true">→</span></button></section>`;
  const expected=Number(r.expected_hit_rate_pct),actual=Number(r.hit_rate_pct),gap=Number(r.calibration_gap_points);
  // Last ten graded picks, from the same locked rows as the Scorecard (1211D).
  const last=(sc.recent||[]).filter(x=>['win','loss'].includes(String(x.result||'').toLowerCase())).slice(0,10);
  const lastW=last.filter(x=>String(x.result).toLowerCase()==='win').length;
  const stat=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const stats=(Number.isFinite(actual)?stat('Hit rate',`${actual.toFixed(1)}%`):'')+(Number.isFinite(expected)?stat('Expected',`${expected.toFixed(1)}%`):'')+(last.length>=5?stat(`Last ${last.length}`,`${lastW}–${last.length-lastW}`):'')+stat('Locked picks',Number(r.picks).toLocaleString('en-US'));
  return `<section class="gamesRecord"><div><span>Public record</span><strong>${Number(r.wins)||0}–${Number(r.losses)||0}</strong><p>${Number.isFinite(actual)?`${actual.toFixed(1)}% of ${r.picks} locked picks`:`${r.picks} locked picks`}${Number.isFinite(expected)?` · ${expected.toFixed(1)}% expected`:''}</p>${stats?`<dl class="gamesRecStats">${stats}</dl>`:''}</div><button type="button" onclick="setView('score')">View Scorecard <span aria-hidden="true">→</span></button></section>`;
}
/* Games-board filters. Kind is one of all / top25 / ranked (both teams in the
   poll) / conf (same-conference game) / nonconf; conf narrows to one league.
   Poll rank is the published poll (AP for football, the ranking table's top
   25 for basketball) -- the same source the upset module reads. */
let GAME_FILTER={kind:'all',conf:''},GAME_TEAM_CACHE=new Map();
// Per-render memo: every chip count re-filters the whole schedule.
function gameTeamMemo(kind,name,fn){const k=kind+'|'+name;if(!GAME_TEAM_CACHE.has(k))GAME_TEAM_CACHE.set(k,fn());return GAME_TEAM_CACHE.get(k)}
function gamePollRank(name){return gameTeamMemo('rank',name,()=>gamePollRankUncached(name))}
function gamePollRankUncached(name){
  const poll=currentSportKey()==='ncaaf'
    ?(typeof MATCHDAY_CFB_AP_POLL!=='undefined'?MATCHDAY_CFB_AP_POLL.rankings||[]:[])
    :(typeof MATCHDAY_NCAAM_AP_POLL!=='undefined'&&MATCHDAY_NCAAM_AP_POLL.is_final===false&&MATCHDAY_NCAAM_AP_POLL.rankings?.length>=25)
      // Last season's final poll says nothing about this season's games.
      ?MATCHDAY_NCAAM_AP_POLL.rankings
      :(typeof collegeRankingTable==='function'?(collegeRankingTable()?.top25||collegeRankingTable()?.rankings||[]):[]);
  const r=Number(poll.find(r=>bbNameMatches(r.name||r.team_name,name))?.rank);
  return Number.isFinite(r)&&r<=25?r:null;
}
// Live fixtures carry no conference; the power-rating table does.
const GAME_CONFERENCE_FINDERS=new WeakMap();
function gameConference(side){
  if(side?.group)return side.group;
  return gameTeamMemo('conf',side?.name,()=>{
  const rows=typeof collegeRankingTable==='function'?(collegeRankingTable()?.rankings||[]):[];
  // Same first match as rows.find(), without comparing against every team.
  const find=listCache(GAME_CONFERENCE_FINDERS,rows,()=>bbNameFinder(rows,r=>r.name));
  const long=find(side?.name)?.conference||'';
  return long&&gameShortConferences().get(long)||long;
  });
}
// Fixtures say "SWAC", the rating table "Southwestern Athletic Conference": a
// team whose fixture names no league took the long name and listed it twice.
function gameShortConferences(){return gameTeamMemo('confShort','',()=>{
  const rows=typeof collegeRankingTable==='function'?(collegeRankingTable()?.rankings||[]):[],out=new Map();
  const find=listCache(GAME_CONFERENCE_FINDERS,rows,()=>bbNameFinder(rows,r=>r.name));
  for(const m of DATA.matches||[])for(const t of [m.home,m.away]){
    if(!t?.group)continue;const long=find(t.name)?.conference;
    if(long&&!out.has(long))out.set(long,t.group);
  }
  return out;
})}
function gameMatchesFilter(m,f){
  const hc=gameConference(m.home),ac=gameConference(m.away);
  if(f.conf&&hc!==f.conf&&ac!==f.conf)return false;
  const hr=gamePollRank(m.home?.name),ar=gamePollRank(m.away?.name);
  if(f.kind==='top25')return hr!=null||ar!=null;
  if(f.kind==='ranked')return hr!=null&&ar!=null;
  // Every game is one or the other, so the two chips add up to All games: a
  // non-D1 opponent has no conference here and used to fall in neither.
  const confGame=!!hc&&hc===ac&&!/independent/i.test(hc);
  if(f.kind==='conf')return confGame;
  if(f.kind==='nonconf')return !confGame;
  return true;
}
function setGameFilter(patch){GAME_FILTER={...GAME_FILTER,...patch};MATCH_VISIBLE=FIXTURE_PAGE_SIZE;renderMatches();linkView()}
// The one filter control (owner, 2026-12-31): a labeled menu, never pills. The
// first option is the normal view; the menu turns lime on any other.
function fMenu(key,label,options,value,onchange,attrs=''){
  return `<label class="fPick"><span>${esc(label)}</span><select data-f="${key}" ${attrs} onchange="${onchange};fKeep('${key}')">${options.map(([v,text])=>`<option value="${esc(v)}"${String(v)===String(value)?' selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
}
// A choice can redraw its page: keep the keyboard on the menu.
function fKeep(key){[...document.querySelectorAll(`[data-f="${key}"]`)].find(x=>x.offsetParent)?.focus({preventScroll:true})}
function gameFilterBarHTML(active){
  const confs=[...new Set(active.flatMap(m=>[gameConference(m.home),gameConference(m.away)]).filter(Boolean))].sort();
  if(GAME_FILTER.conf&&!confs.includes(GAME_FILTER.conf))GAME_FILTER.conf='';
  const kinds=[['all','All games'],['top25','Top 25'],['ranked','Ranked vs ranked'],['conf','Conference games'],['nonconf','Non-conference']];
  const shown=kinds.map(([k,label])=>[k,`${label} (${active.filter(m=>gameMatchesFilter(m,{...GAME_FILTER,kind:k})).length})`]);
  const select=confs.length?fMenu('gameConf','Conference',[['','All conferences'],...confs.map(c=>[c,c])],GAME_FILTER.conf||'','setGameFilter({conf:this.value})'):'';
  return `<div class="fBar gameFilters" role="group" aria-label="Filter games">${select}${fMenu('gameKind','Show',shown,GAME_FILTER.kind,'setGameFilter({kind:this.value})')}</div>`;
}
let boardTipTimer;
function scheduleBoardChange(matches){
  clearTimeout(boardTipTimer);
  const now=Date.now();
  const next=matches.reduce((t,m)=>m.status==='UPCOMING'&&!kickoffTimeTbd(m)&&kickMs(m)>now?Math.min(t,kickMs(m)):t,Infinity);
  if(Number.isFinite(next))boardTipTimer=setTimeout(()=>{
    invalidateViewStamps();
    if(VIEW==='matches'||VIEW==='pending')paintCurrentView();
  },Math.min(2147483647,Math.max(1,next-now+1)));
}
function renderPending(){
  const games=DATA.matches||[],now=Date.now();
  scheduleBoardChange(games);
  // The feed never scores some games against small schools. After a day and a half
  // the game leaves this page; a late score still puts it on Results.
  const given=m=>m.status==='UPCOMING'&&!liveScore(m)&&now-kickMs(m)>36*3600e3;
  const waiting=games.filter(m=>hasTeams(m)&&awaitingResult(m,now)&&!given(m)).map(m=>({m,L:liveScore(m)}))
    .sort((a,b)=>kickMs(b.m)-kickMs(a.m));
  // One card a game, away team over home team with its score at the end of its
  // row. A game that is over is never listed as one being played: it waits
  // under Just finished until its score is confirmed and it moves to Results.
  const card=({m,L})=>{
    // The day too once it is not today's: "Started 6:00 PM" at noon was last night.
    const kick=new Date(m.kickoff),today=kick.toDateString()===new Date(now).toDateString();
    const started=kickMs(m)&&!kickoffTimeTbd(m)?kick.toLocaleString(uiLocale(),{...(today?{}:{weekday:'short'}),hour:'numeric',minute:'2-digit'}):'';
    const row=(team,own,other)=>`<span class="ipTeam${L?.final&&Number(own)<Number(other)?' ipLost':''}" style="--line-c:${teamLineColour(team.name)}"><strong>${esc(team.name)}</strong>${L?`<b>${esc(String(own))}</b>`:''}</span>`;
    const label=L?L.label:started?`Started ${started}`:'Time not listed';
    return `<button type="button" class="ipCard" onclick="openMatchModal('${esc(String(m.id))}')"><span class="ipState${L&&!L.final?' isLive':''}">${esc(label)}</span>${row(m.away,L?.away,L?.home)}${row(m.home,L?.home,L?.away)}</button>`;
  };
  const group=(title,list,empty='')=>list.length||empty?`<section class="ipGroup"><h2>${title}${list.length?`<small>${list.length} game${list.length===1?'':'s'}</small>`:''}</h2>${list.length?`<div class="ipGrid">${list.map(card).join('')}</div>`:`<p class="hint">${empty}</p>`}</section>`:'';
  const live=waiting.filter(x=>x.L&&!x.L.final),done=waiting.filter(x=>x.L?.final),noScore=waiting.filter(x=>!x.L);
  const underway=noScore.filter(x=>now-kickMs(x.m)<staleMatchMinutes(x.m)*60000),over=noScore.filter(x=>!underway.includes(x));
  const html=`<div class="vhead pageHead">In Play${waiting.length?'<small class="pageTag">Updates every minute</small>':''}</div>`+
    group('Live now',live,underway.length?'':'No games are being played right now.')+group('Started',underway)+group('Just finished',done)+group('Waiting for a final score',over);
  const box=$('#view-pending');if(box.dataset.html!==html){box.innerHTML=html;box.dataset.html=html}
}
function renderMatches(){const M=DATA.matches||[];
  const now=Date.now();
  GAME_TEAM_CACHE=new Map();
  const all=M.filter(isVisibleUpcoming).sort(favoriteFixtureSort);
  scheduleBoardChange(M);
  const filterBar=gameFilterBarHTML(all);
  const active=all.filter(m=>gameMatchesFilter(m,GAME_FILTER));
  const filtered=GAME_FILTER.kind!=='all'||!!GAME_FILTER.conf;
  // Paging starts after today: every game in play or due today is on the first
  // page, so a busy Saturday (80+ basketball games) never hides some of today's
  // slate behind Load more.
  const todayKey=boardDayKey(now);
  const dueToday=m=>{const ms=kickMs(m);return m.status==='LIVE'||(ms>0&&(ms<=now||(kickoffTimeTbd(m)?easternDayKey(ms):boardDayKey(ms))<=todayKey))};
  const shown=active.filter((m,i)=>i<MATCH_VISIBLE||dueToday(m)),remaining=Math.max(0,active.length-shown.length);
  const missing=DATA._missing?`<div class="banner" style="grid-column:1/-1"><b>No ${esc(DATA.competition||'this sport')} data yet.</b> Check back when the schedule is available.</div>`:'';
  const intro=`<div class="vhead pageHead">Games<small class="pageTag">${filtered?`${active.length} of ${all.length}`:active.length} to play</small></div>`;
  const empty=filtered&&all.length
    ?`<div class="empty" style="grid-column:1/-1">No upcoming games match these filters. <button type="button" class="actionbtn" onclick="setGameFilter({kind:'all',conf:''})">Clear filters</button></div>`
    :`<div class="empty" style="grid-column:1/-1">No upcoming games on the published schedule.</div>`;
  const html=missing+intro+(all.length?filterBar:'')+
    (shown.length?groupedBoardHTML(shown):empty)+
    (remaining?`<div class="fixturePager"><span>Showing ${shown.length} of ${active.length} fixtures</span><button class="actionbtn" onclick="MATCH_VISIBLE=${shown.length}+FIXTURE_PAGE_SIZE;renderMatches()">Load ${Math.min(FIXTURE_PAGE_SIZE,remaining)} more</button></div>`:'');
  $('#view-matches').innerHTML=html;enhanceMatchCards($('#view-matches'));
  // Notes go behind each card's ? first, so the power rating card is trimmed
  // against the cards' real, shorter heights.
  if(typeof collapseBoardNotes==='function')collapseBoardNotes($('#view-matches'));
  fitMatchesBoard();}
// The board fits its cards to measured heights. Built while parked (ahead of
// a first visit, see prerenderNextView) it has no heights yet, so the fit
// waits for the view's idle layout pass or its first showing, whichever is
// first.
let MATCHES_FIT_PENDING=false;
function fitMatchesBoard(){
  if($('#view-matches')?.classList.contains('viewParked')){MATCHES_FIT_PENDING=true;return}
  MATCHES_FIT_PENDING=false;
  if(typeof fitRankingCard==='function')fitRankingCard();
  if(typeof balanceBoardMods==='function')balanceBoardMods();}
/* Season finals for the Results tab (Build 1111SR). The hourly college feed
   holds a window of a few days, so basketball Results showed only tonight's
   22 games while the season had 600+. The game archive -- shipped as
   team-form-history.js -- holds every final, but under a second provider's ids
   and, for basketball, under two providers at once. A game is the same game
   when both teams match within 18 hours, the rule teamOverallForm uses; the
   feed's own copy wins, then the archive copy with the shorter (feed-style)
   names. Cached per payload. Games are kept in 18-hour slots, so each one is
   only compared with the games close enough in time to be the same. */
let _seasonFinalsCache=null;
function seasonFinalMatches(M){
  const comp=String(DATA.comp_key||'').toLowerCase();
  // Both sports. Football was held back (Build 1112R) while its handoff-seeded
  // rows cut FCS names to an FBS school ("Indiana" for Indiana State); those
  // rows were corrected and the backfill fixed in Build 1112T.
  if(comp!=='ncaam'&&comp!=='ncaaf')return [];
  const archived=(window.MATCHDAY_TEAM_FORM&&window.MATCHDAY_TEAM_FORM[comp])||[];
  if(!archived.length||typeof bbNameMatches!=='function')return [];
  const c=_seasonFinalsCache;
  const register=list=>{if(typeof BYID==='object'&&BYID)list.forEach(m=>{if(!BYID[m.id])BYID[m.id]=m});return list};
  if(c&&c.data===DATA&&c.archived===archived)return register(c.games);
  const cutoff=competitionSeasonCutoff(DATA.comp_key).getTime(),window18=18*3600000;
  const slots=new Map(),keep=(m,t)=>{const k=Math.floor(t/window18);if(!slots.has(k))slots.set(k,[]);slots.get(k).push({m,t})};
  M.forEach(m=>{const t=m.kickoff?Date.parse(m.kickoff):NaN;if(Number.isFinite(t))keep(m,t)});
  // No date cutoff against the feed's window: the feed drops finished games
  // through the day while keeping others with the same tip time, so a cutoff at
  // its earliest kickoff hid nine of one night's finals (Build 1112V). The
  // same-game check below is what keeps the feed's copy.
  const nameLen=g=>String(g.home?.name||'').length+String(g.away?.name||'').length;
  const games=[];
  archived.filter(g=>g.status==='FINISHED'&&Date.parse(g.kickoff)>=cutoff
      &&Number.isFinite(Number(g.score?.home))&&Number.isFinite(Number(g.score?.away)))
    .slice().sort((a,b)=>nameLen(a)-nameLen(b))
    .forEach(g=>{
      const t=Date.parse(g.kickoff);
      const same=x=>Math.abs(x.t-t)<window18&&bbNameMatches(x.m.home?.name,g.home?.name)&&bbNameMatches(x.m.away?.name,g.away?.name);
      const slot=Math.floor(t/window18);
      if([slot-1,slot,slot+1].some(k=>(slots.get(k)||[]).some(same)))return;
      const m={...g,stage:g.stage||'Regular',home:{code:'',...g.home},away:{code:'',...g.away},_archived:true};
      keep(m,t);games.push(m);
    });
  _seasonFinalsCache={data:DATA,archived,games};
  return register(games);
}
/* One way to find a game, however long ago it was played (Build 1229A). A game
   changes its id when it leaves the feed ("cbbd-376257" becomes
   "ncaam-376257"), but never its number, so an old link or debate still names
   it. Only these spellings carry the schedule's own number: a bare number can
   be another provider's. */
const GAME_ID_FEEDS={ncaaf:/^(?:cfbd|ncaaf|bb-result)-(\d+)$/,ncaam:/^(?:cbbd|ncaam)-(\d+)$/};
let _gameBook=null;
function gameBook(){
  const M=DATA?.matches||[],old=seasonFinalMatches(M);
  if(_gameBook&&_gameBook.M===M&&_gameBook.old===old)return _gameBook;
  const feed=GAME_ID_FEEDS[String(DATA?.comp_key||'').toLowerCase()],numbers=new Map(),days=new Map();
  for(const m of M.concat(old)){
    const no=feed?.exec(String(m.id))?.[1],day=Math.floor(Date.parse(m.kickoff)/864e5);
    if(no&&!numbers.has(no))numbers.set(no,m);
    if(Number.isFinite(day)){if(!days.has(day))days.set(day,[]);days.get(day).push(m)}
  }
  return _gameBook={M,old,numbers,days,finals:null};
}
function gameById(id){
  const key=String(id??'');if(!key||!DATA?.matches)return null;
  if(BYID[key])return BYID[key];
  const no=GAME_ID_FEEDS[String(DATA.comp_key||'').toLowerCase()]?.exec(key)?.[1];
  return no&&gameBook().numbers.get(no)||null;
}
// The lists spell teams differently ("Alabama St Hornets", "Alabama State");
// the rated team both names lead to settles it. Only for a game whose day is
// known too: on its own a short name can lead to the wrong school.
function sameTeamInGame(a,b){
  if(!a||!b)return false;if(homeSame(a,b)||bbNameMatches(a,b))return true;
  const x=typeof teamsRated==='function'&&teamsRated(a)?.name;return !!x&&x===teamsRated(b)?.name;
}
// The same final, whichever side is written first. Two sources can be a basket
// apart, so three points either way still count.
function sameFinal(a,b){
  const two=s=>(Array.isArray(s)?s:String(s||'').split(/[\u2013-]/)).map(v=>v==null||String(v).trim()===''?NaN:Number(v)).sort((x,y)=>x-y);
  const x=two(a),y=two(b);return x.length===2&&y.length===2&&x.every((v,i)=>Math.abs(v-y[i])<=3);
}
// By its teams and day, for lists that carry no id. A neutral-site game may name the sides the other way round.
function gameByTeams(home,away,kickoff,score){
  const at=typeof kickoff==='number'?kickoff:Date.parse(kickoff),day=Math.floor(at/864e5);if(!Number.isFinite(at)||!home||!away)return null;
  const same=sameTeamInGame,book=gameBook(),off=m=>Math.abs(Date.parse(m.kickoff)-at);
  const near=[-2,-1,0,1,2].flatMap(d=>book.days.get(day+d)||[]).filter(m=>off(m)<36*36e5).sort((a,b)=>off(a)-off(b));
  const found=near.find(m=>same(m.home?.name,home)&&same(m.away?.name,away))||near.find(m=>same(m.home?.name,away)&&same(m.away?.name,home));
  if(found)return found;
  // One name alone is not enough ("Southern" is also Southern Miss): the same
  // hour and the same final have to agree as well.
  if(!score)return null;
  const one=near.filter(m=>off(m)<=90*6e4&&sameFinal(score,[m.score?.home,m.score?.away])&&[m.home?.name,m.away?.name].some(n=>same(n,home)||same(n,away)));
  return one.length===1?one[0]:null;
}
// Finished games in order, for Previous and Next in the game window.
function gameFinals(){
  const b=gameBook();
  return b.finals||(b.finals=b.M.filter(isCompleteOrPast).concat(b.old).sort(fixtureSort));
}
function renderResults(){const M=DATA.matches||[];
  // Strictly by date, newest first: favourites used to float to the top, out of order.
  const past=M.filter(isCompleteOrPast).concat(seasonFinalMatches(M)).filter(m=>hasTeams(m)&&hasFinalScore(m)).sort((a,b)=>(b.kickoff||'').localeCompare(a.kickoff||''));
  const q=RESULT_QUERY.trim().toLowerCase(),hit=m=>!q||[m.home?.name,m.away?.name].some(n=>String(n||'').toLowerCase().includes(q));
  const done=past.filter(hit);
  const shown=done.slice(0,RESULT_VISIBLE),remaining=Math.max(0,done.length-shown.length);
  const typing=document.activeElement?.id==='resultsSearch',caret=typing?document.activeElement.selectionStart:null;
  $('#view-results').innerHTML=`<div class="vhead">${t('Results')}</div>`+
    `<div class="teamsTools resultsTools" style="grid-column:1/-1"><label class="teamsSearch"><span class="srOnly">Find a team's results</span><input type="search" id="resultsSearch" placeholder="Find a team" value="${esc(RESULT_QUERY)}" oninput="RESULT_QUERY=this.value;RESULT_VISIBLE=FIXTURE_PAGE_SIZE;renderResults()" autocomplete="off"></label></div>`+
    (shown.length?shown.map(resultCardHTML).join(''):`<div class="empty" style="grid-column:1/-1">${q?'No results for that team.':'No completed matches yet.'}</div>`)+
    (remaining?`<div class="fixturePager"><span>Showing ${shown.length} of ${done.length} results</span><button class="actionbtn" onclick="RESULT_VISIBLE+=FIXTURE_PAGE_SIZE;renderResults()">Load ${Math.min(FIXTURE_PAGE_SIZE,remaining)} more</button></div>`:'');enhanceMatchCards($('#view-results'));
  if(typing){const box=$('#resultsSearch');box?.focus();if(box&&caret!=null)box.setSelectionRange(caret,caret)}}
function groupLetter(g){return String(g||'').replace(/^Group\s*/i,'').replace(/^GROUP_/i,'').trim()}
function cleanGroup(g){g=String(g||'').trim();if(!g)return'';if(/^GROUP_/i.test(g))return g.replace('GROUP_','Group ').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());if(/^Group\s+/i.test(g))return 'Group '+groupLetter(g).toUpperCase();return g}
function rowKey(n){return String(n||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function ensureRow(map,team,group){const key=rowKey(team?.name);if(!key)return null;if(!map[key])map[key]={name:team?.name||'',code:team?.code||'',group:cleanGroup(group||team?.group),pld:0,w:0,d:0,l:0,gf:0,ga:0,gd:0,pts:0,form:'',live:false,results:[]};else{map[key].code=map[key].code||team?.code||'';map[key].group=map[key].group||cleanGroup(group||team?.group)}return map[key]}
function addResult(row,gf,ga,live,kick){row.pld++;row.gf+=gf;row.ga+=ga;row.gd=row.gf-row.ga;if(gf>ga){row.w++;row.pts+=3;row.results.push([kick,'W'+(live?'*':'')])}else if(gf<ga){row.l++;row.results.push([kick,'L'+(live?'*':'')])}else{row.d++;row.pts+=1;row.results.push([kick,'D'+(live?'*':'')])}row.live=row.live||live}
/* A feed that carries only a poll (basketball's AP Top 25) still needs its
   conference tables derived from the schedule; the poll goes in front. */
function deriveStandings(){const given=Array.isArray(DATA.standings)?DATA.standings:[],polls=typeof isPollTable==='function'?given.filter(isPollTable):[];if(given.length>polls.length)return given;return polls.concat(_deriveStandingsFromMatches())}
function _deriveStandingsFromMatches(){const rows={},M=DATA.matches||[];M.forEach(m=>{const g=cleanGroup(m.home?.group||m.away?.group||(/^Group/i.test(m.stage||'')?m.stage:''));if(!g)return;/* Each side keeps its own conference: filing both under the home side's put Cornell and Navy in the A-10. */const own=m.home?.group||m.away?.group,side=t=>cleanGroup(t?.group)||(own?'':g);const h=ensureRow(rows,m.home,side(m.home)),a=ensureRow(rows,m.away,side(m.away));[[h,m.home],[a,m.away]].forEach(([r,t])=>{if(r&&r.rating==null&&Number.isFinite(Number(t?.rating)))r.rating=Number(t.rating)});const sh=m.score?.home,sa=m.score?.away;if(h&&a&&m.status==='FINISHED'&&Number.isFinite(Number(sh))&&Number.isFinite(Number(sa))){addResult(h,Number(sh),Number(sa),false,m.kickoff||'');addResult(a,Number(sa),Number(sh),false,m.kickoff||'');if(h.group===a.group&&Number(sh)!==Number(sa)){const[w,l]=Number(sh)>Number(sa)?[h,a]:[a,h];w.cw=(w.cw||0)+1;l.cl=(l.cl||0)+1}}});Object.values(rows).forEach(r=>{r.results.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));r.form=r.results.slice(-5).map(x=>x[1]).join(' ')});const by={};Object.values(rows).forEach(r=>{if(!r.group)return;(by[r.group] ||= []).push(r)});return Object.keys(by).sort((a,b)=>groupLetter(a).localeCompare(groupLetter(b))).map(g=>{const pct=(w,l)=>w+l?w/(w+l):0;by[g].forEach(r=>{r.cw=r.cw||0;r.cl=r.cl||0;r.conf_record=`${r.cw}-${r.cl}`});by[g].sort(DATA.comp_key==='NCAAM'?(x,y)=>(pct(y.cw,y.cl)-pct(x.cw,x.cl))||(y.cw-x.cw)||(pct(y.w,y.l)-pct(x.w,x.l))||((Number(y.rating)||0)-(Number(x.rating)||0))||String(x.name).localeCompare(y.name):(x,y)=>(y.pts-x.pts)||(y.gd-x.gd)||(y.gf-x.gf)||String(x.name).localeCompare(y.name));by[g].forEach((r,i)=>r.pos=i+1);return {group:g,teams:by[g]}})}
function getThirdRace(){let third=Array.isArray(DATA.third_race)&&DATA.third_race.length?DATA.third_race.map(x=>({...x})):deriveStandings().flatMap(g=>(g.teams||[]).filter(t=>t.pos===3).map(t=>({team:t.name,name:t.name,code:t.code,group:g.group,pts:t.pts,gd:t.gd,gf:t.gf,live:t.live})));third.sort((a,b)=>(b.pts-a.pts)||(b.gd-a.gd)||(b.gf-a.gf)||String(a.team||a.name).localeCompare(String(b.team||b.name)));third.forEach((t,i)=>{t.in=i<8;t.team=t.team||t.name});return third}
function getProjectedSlots(){const slots=[];deriveStandings().forEach(g=>{const gl=groupLetter(g.group);(g.teams||[]).forEach(t=>{if(t.pos===1||t.pos===2)slots.push({slot:`${gl}${t.pos}`,team:t.name,code:t.code,pts:t.pts,gd:t.gd,live:t.live})})});getThirdRace().slice(0,8).forEach((t,i)=>slots.push({slot:`3rd #${i+1}`,team:t.team,code:t.code,pts:t.pts,gd:t.gd,live:t.live}));return slots}
/* removed duplicate (sourceName) */
/* removed duplicate (renderGroups) */
/* removed duplicate (bracketTeam) */
function bracketMatch(km,ri,mi,last=false){const pending=km.status==='LIVE',done=km.status==='FINISHED';const hs=km.score?.home,as=km.score?.away;const hw=done&&Number(hs)>Number(as),aw=done&&Number(as)>Number(hs);return `<div class="bracketMatch ${last?'':'hasNext'}"><div class="bmMeta"><span>${esc(km.stage||km.round||`Match ${mi+1}`)}</span><span>${pending?'AWAITING FINAL':done?'FT':km.kickoff?dt(km.kickoff):'TBD'}</span></div>${bracketTeam(km.home,km.home_code,'',done?hs:null,hw,false)}${bracketTeam(km.away,km.away_code,'',done?as:null,aw,false)}</div>`}
/* removed duplicate (projectedRounds) */
/* removed duplicate (renderBracket) */
function renderThird(){const host=$('#view-third'),third=getThirdRace();if(!third.length){host.innerHTML=`<div class="vhead">Third-place tracker</div><div class="empty">Third-place race not available yet.</div>`;return}const cut=third[7];host.innerHTML=`<div class="vhead">Third-place tracker</div><div class="thirdList"><div class="thirdHead"><span>Rank</span><span>Team</span><span>Group</span><span>Pts</span><span>GD</span><span>Status</span></div>${third.map((t,i)=>`<div class="thirdRow ${t.in?'in':'out'}"><div class="thirdRank">#${i+1}</div><div class="thirdTeam"><div class="name">${esc(t.code||'')} ${esc(t.team||'')} ${t.live?'<span class="liveMark">*</span>':''}</div><div class="group">${esc(t.group||'')} · GF ${t.gf??0}</div></div><div class="thirdNum">${esc(t.group||'')}</div><div class="thirdNum pts">${t.pts}</div><div class="thirdNum gd">${t.gd>0?'+':''}${t.gd}</div><div class="thirdBadge ${t.in?'in':''}">${t.in?'IN':'CHASE'}</div></div>`).join('')}<div class="thirdCut">Cut line: ${cut?`${esc(cut.team||cut.name)} at ${cut.pts} pts, GD ${cut.gd>0?'+':''}${cut.gd}`:'waiting for enough teams'}.</div></div>`}


/* removed duplicate (newsSources) */
/* removed duplicate (renderNews) */

// Release notes live one-per-file in updates/, assembled into updates.js by
// build_updates.py and loaded when the Updates page opens. They used to be a single
// array literal right here, which made the same lines a guaranteed conflict
// for every concurrent branch (see build_updates.py's docstring).
// 136 KB that only the Updates page reads, so no other page downloads it.
let SYSTEM_UPDATES=[],UPDATES_LOADING=false;
function loadSystemUpdates(){
  if(UPDATES_LOADING)return;
  UPDATES_LOADING=true;
  const script=document.createElement('script');
  script.src=typeof matchdayAsset==='function'?matchdayAsset('updates.js'):'updates.js';
  script.onload=()=>{SYSTEM_UPDATES=Array.isArray(window.SYSTEM_UPDATES)?window.SYSTEM_UPDATES:[];if(SYSTEM_UPDATES.length&&VIEW==='updates')renderSystemUpdates()};
  script.onerror=()=>{UPDATES_LOADING=false};
  document.body.appendChild(script);
}
// The displayed build label is whatever the newest release note says, so no
// one hand-edits a build string in two places and leaves them disagreeing --
// which is exactly what had happened: the strip said 0728B while the Updates
// page said 0730A.
// "0830F" alone cannot be tracked back to anything: it carries no year, its
function currentBuild(){
  return String(SYSTEM_UPDATES[0]?.date||'').replace(/^Build\s*/i,'').trim()||'dev';
}
const UPDATES_PAGE_SIZE=10;
let UPDATES_EXPANDED=false;
function toggleUpdatesHistory(){UPDATES_EXPANDED=!UPDATES_EXPANDED;renderSystemUpdates()}
function markUpdatesRead(){localStorage.setItem('matchday.updates.lastSeen',new Date().toISOString());renderSystemUpdates()}
function renderSystemUpdates(){
  const host=$('#view-updates');if(!host)return;
  if(!SYSTEM_UPDATES.length){loadSystemUpdates();host.replaceChildren();return}
  const seen=localStorage.getItem('matchday.updates.lastSeen');
  const el=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=String(text);return node};
  const shell=el('div','updatesShell'),hero=el('div','updatesHero'),intro=el('section','updatesIntro');
  intro.append(el('h2','', 'System updates'),el('span','safePill','UI'));
  const build=el('aside','buildCard');
  build.append(el('div','tiny','Current build'),el('div','build','build '+currentBuild()),el('div','hint',`Last viewed: ${seen?ago(seen):'not marked yet'}`));
  const actions=el('div','updateActions'),mark=el('button','miniBtn','Mark as read'),status=el('button','miniBtn','Open Status');
  const roadmap=el('button','miniBtn','Workshop');roadmap.type='button';roadmap.addEventListener('click',()=>setView('workshop'));
  mark.type=status.type='button';mark.addEventListener('click',markUpdatesRead);status.addEventListener('click',()=>setView('status'));actions.append(mark,status,roadmap);build.append(actions);hero.append(intro,build);
  const timeline=el('section','timeline'),head=el('div','timelineHead');head.append(el('h3','','Release notes'),el('span','',`${SYSTEM_UPDATES.length} entries`));timeline.append(head);
  const visibleUpdates=UPDATES_EXPANDED?SYSTEM_UPDATES:SYSTEM_UPDATES.slice(0,UPDATES_PAGE_SIZE);
  visibleUpdates.forEach(update=>{const article=el('article','updateItem'),body=el('div'),title=el('div','updateTitle'),items=el('ul');title.append(el('span','',update?.title??''),el('span','updateBadge',update?.tag??''));(Array.isArray(update?.items)?update.items:[]).forEach(item=>items.append(el('li','',item)));body.append(title,items);article.append(el('div','updateDate',update?.date??''),body);timeline.append(article)});
  const hiddenCount=SYSTEM_UPDATES.length-visibleUpdates.length;
  if(hiddenCount>0||UPDATES_EXPANDED){const pager=el('div','fixturePager');
    pager.append(el('span','',`Showing ${visibleUpdates.length} of ${SYSTEM_UPDATES.length} releases`));
    const more=el('button','actionbtn',UPDATES_EXPANDED?'Show recent only':`Older releases (${hiddenCount})`);
    more.type='button';more.addEventListener('click',toggleUpdatesHistory);pager.append(more);timeline.append(pager)}
  shell.append(hero,timeline);host.replaceChildren(shell);
}

function renderStatus(){const host=$('#view-status'),M=DATA.matches||[],st=deriveStandings(),third=getThirdRace(),fresh=DATA.source_freshness||{};const up=M.filter(m=>m.status==='UPCOMING').length,fin=M.filter(m=>m.status==='FINISHED').length;const next=M.filter(isVisibleUpcoming).sort((a,b)=>(a.kickoff||'').localeCompare(b.kickoff||''))[0];host.innerHTML=`<div class="vhead">App Status</div><div class="hint" style="margin-bottom:10px">menu profile: <b>${esc(navProfile())}</b> · sport file: <b>${esc(DATA_FILE)}</b></div><div class="status-grid"><div class="statuscard ${LAST_OK?'ok':'warn'}"><span class="slbl">Data file</span><div class="sval">${LAST_OK?'loaded':'not loaded'}</div><div class="hint">${LAST_ERROR?esc(LAST_ERROR):'Loaded'}</div></div><div class="statuscard info"><span class="slbl">Source</span><div class="sval">${esc(DATA.source_note||'unknown')}</div><div class="hint">${esc(fresh.primary_provider||'')}</div></div><div class="statuscard ${fresh.state==='fresh'?'ok':fresh.state?'warn':'info'}"><span class="slbl">Source freshness</span><div class="sval">${esc(fresh.state||'legacy snapshot')}</div><div class="hint">${esc(fresh.note||DATA.updated||'No source-age receipt')}</div></div><div class="statuscard info"><span class="slbl">Last successful</span><div class="sval">${fresh.last_successful_at?ago(fresh.last_successful_at):DATA.updated?ago(DATA.updated):'unknown'}</div><div class="hint">${esc(fresh.last_successful_at||DATA.updated||'—')}</div></div><div class="statuscard ${(DATA.quota_blocked_providers||[]).length?'warn':'ok'}"><span class="slbl">Provider quota</span><div class="sval">${(DATA.quota_blocked_providers||[]).length?'limited':'ok'}</div><div class="hint">${(DATA.quota_blocked_providers||[]).length?`${esc((DATA.quota_blocked_providers||[]).join(', '))} hit its safety reserve this run`:'no provider hit its safety reserve this run'}</div></div><div class="statuscard ${DATA.fixture_count_check?.anomaly?'warn':'ok'}"><span class="slbl">Fixture count</span><div class="sval">${DATA.fixture_count_check?.current??'—'}</div><div class="hint">${DATA.fixture_count_check?.anomaly?`well below the recent average of ${DATA.fixture_count_check.trailing_avg} — possible partial slate`:DATA.fixture_count_check?.trailing_avg!=null?`recent average ${DATA.fixture_count_check.trailing_avg}`:'building trailing history'}</div></div><div class="statuscard info"><span class="slbl">Matches</span><div class="sval">${M.length}</div><div class="hint">${up} upcoming · ${fin} final</div></div><div class="statuscard info"><span class="slbl">Groups</span><div class="sval">${st.length}</div><div class="hint">${third.length} third-place teams tracked</div></div><div class="statuscard info"><span class="slbl">News Items</span><div class="sval">${(DATA.news||[]).length}</div><div class="hint">${newsSources().filter(s=>s!=='all').join(' · ')}</div></div></div><div class="btnline"><button class="actionbtn" onclick="load(true)">Reload Data Now</button><button class="actionbtn" onclick="setView('groups')">Open Groups</button><button class="actionbtn" onclick="setView('third')">Open Thirds</button><button class="actionbtn" onclick="setView('updates')">System Updates</button></div>`}
function lopt(v,label,cur){return `<option value="${v}" ${v===cur?'selected':''}>${label}</option>`}
function opt(v,label,cur){return `<option value="${v}" ${String(cur)===String(v)?'selected':''}>${label}</option>`}function checked(v){return v?'checked':''}

// ---- Watchlist + in-app alerts -------------------------------------------
function wlLoad(){try{return JSON.parse(localStorage.getItem('matchday.watch')||'[]')}catch(e){return []}}
function wlSave(a){try{localStorage.setItem('matchday.watch',JSON.stringify(a))}catch(e){}}
function wlHas(team){return wlLoad().includes(team)}
/* The star on a game card follows either team, the same list Home's Your team
   tab pins, so a followed team's games are starred and highlighted on Games. */
function gameStarMenu(el,id){
  document.querySelector('.starMenu')?.remove();
  const m=(DATA.matches||[]).find(x=>String(x.id)===String(id));if(!m||!el)return;
  const menu=document.createElement('div');menu.className='starMenu';menu.setAttribute('role','menu');
  menu.innerHTML=[m.away?.name,m.home?.name].filter(Boolean).map(n=>`<button type="button" role="menuitemcheckbox" aria-checked="${isFollowingTeam(n)}" data-team="${esc(n)}"><i aria-hidden="true">${isFollowingTeam(n)?'&#9733;':'&#9734;'}</i>${isFollowingTeam(n)?'Following':'Follow'} ${esc(n)}</button>`).join('');
  const r=el.getBoundingClientRect();menu.style.top=`${Math.round(r.bottom+window.scrollY+6)}px`;menu.style.left=`${Math.round(Math.max(8,Math.min(r.left+window.scrollX,window.scrollX+document.documentElement.clientWidth-260)))}px`;
  document.body.appendChild(menu);
  const close=()=>{menu.remove();document.removeEventListener('click',outside,true);document.removeEventListener('keydown',esc_)};
  const outside=e=>{if(!menu.contains(e.target)&&e.target!==el)close()};
  const esc_=e=>{if(e.key==='Escape'){close();el.focus()}};
  menu.addEventListener('click',e=>{const b=e.target.closest('button[data-team]');if(!b)return;e.stopPropagation();close();toggleFavoriteTeam(b.dataset.team);renderAlerts()});
  setTimeout(()=>{document.addEventListener('click',outside,true);document.addEventListener('keydown',esc_)},0);
  menu.querySelector('button')?.focus();
}
function wlToggle(team){let a=wlLoad();if(a.includes(team))a=a.filter(t=>t!==team);else a.push(team);wlSave(a);renderCurrent();renderAlerts();}
// What the model's chance did between visits (the small line on a game card).
let MATCH_SIGNAL_CHANGES={},SCORE_SIGNAL_CHANGES={},LIVE_ENTRY_CHANGES={},MODEL_HISTORY={},LAST_SIGNAL_CAPTURE='';
function _signalId(m){return `${m?._comp||DATA.comp_key||'sport'}:${m?.id||''}`}
function _alertReadJSON(key,fallback){try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback))}catch(e){return fallback}}
function captureMatchSignals(matches){
  const previous=_alertReadJSON('matchday.signalSnapshot',{}),next={},history=_alertReadJSON('matchday.modelHistory',{}),now=Date.now();
  MATCH_SIGNAL_CHANGES={};SCORE_SIGNAL_CHANGES={};LIVE_ENTRY_CHANGES={};
  (matches||[]).filter(m=>m&&m.status!=='FINISHED').slice(0,220).forEach(m=>{
    const id=_signalId(m),bb=typeof engineReadFor==='function'?engineReadFor(m):null;
    const confidence=Number(bb?.model_pct),market=Number(bb?.market_pct);
    const score=`${m.score?.home??''}-${m.score?.away??''}`;
    next[id]={confidence:Number.isFinite(confidence)?confidence:null,market:Number.isFinite(market)?market:null,status:m.status,score,at:now};
    const old=previous[id];
    if(old&&m.status==='LIVE'&&old.score!==score)SCORE_SIGNAL_CHANGES[id]={previous:old.score,current:score};
    if(old&&old.status!=='LIVE'&&m.status==='LIVE')LIVE_ENTRY_CHANGES[id]=true;
    if(old&&Number.isFinite(old.confidence)&&Number.isFinite(confidence)){
      const delta=Math.round(confidence-old.confidence);
      if(Math.abs(delta)>=3)MATCH_SIGNAL_CHANGES[id]={delta,previous:old.confidence,current:confidence};
    }
    const points=Array.isArray(history[id])?history[id]:[];
    if(Number.isFinite(confidence)&&(!points.length||points[points.length-1].p!==confidence))points.push({t:now,p:confidence});
    history[id]=points.slice(-8);
  });
  MODEL_HISTORY=history;
  try{localStorage.setItem('matchday.signalSnapshot',JSON.stringify(next));localStorage.setItem('matchday.modelHistory',JSON.stringify(history))}catch(e){}
}
function captureSignalsIfFresh(){const fingerprint=(DATA.matches||[]).slice(0,80).map(m=>`${m.id}:${m.engine_pick?.model_pct??''}:${m.status}:${m.score?.home??''}-${m.score?.away??''}`).join('|');const token=`${DATA.comp_key||''}:${DATA.updated||''}:${fingerprint}`;if(token!==LAST_SIGNAL_CAPTURE){LAST_SIGNAL_CAPTURE=token;captureMatchSignals(DATA.matches||[])}}
function probabilityMovement(m){return MATCH_SIGNAL_CHANGES[_signalId(m)]||null}
function probabilitySparkline(m){
  const points=MODEL_HISTORY[_signalId(m)]||[];if(points.length<2)return '';
  const vals=points.map(x=>Number(x.p)).filter(Number.isFinite),lo=Math.min(...vals),hi=Math.max(...vals),span=Math.max(1,hi-lo);
  const coords=vals.map((v,i)=>`${Math.round(i/(vals.length-1)*54)+1},${Math.round(17-(v-lo)/span*14)}`).join(' ');
  const delta=Math.round(vals[vals.length-1]-vals[0]),cls=delta>0?'up':delta<0?'down':'flat';
  return `<span class="probTrend ${cls}" title="Model probability movement: ${delta>0?'+':''}${delta} points"><svg viewBox="0 0 56 20" aria-hidden="true"><polyline points="${coords}"/></svg><b>${delta>0?'+':''}${delta}</b></span>`;
}
// The menu's panels: a box under its button on a wide screen, a sheet above
// the bar on a phone. One is open at a time.
function navSheetOpen(){return !!document.querySelector('.navPanel:not([hidden])')}
function closeNavSheet(refocus){
  const panel=document.querySelector('.navPanel:not([hidden])');if(!panel)return;
  panel.hidden=true;document.body.classList.remove('navSheetOpen');
  const btn=document.querySelector(`#nav [aria-controls="${panel.id}"]`);btn?.setAttribute('aria-expanded','false');
  if(refocus===true)btn?.focus();
}
function toggleNavMenu(name){
  const btn=document.querySelector(`#nav .navTop[data-menu="${name}"]`),panel=btn&&document.getElementById(btn.getAttribute('aria-controls'));if(!panel)return;
  const open=panel.hidden;closeNavSheet();if(!open)return;
  const r=btn.getBoundingClientRect(),bar=document.getElementById('nav').getBoundingClientRect();
  panel.style.setProperty('--navX',Math.round(r.left)+'px');panel.style.setProperty('--navB',Math.round(window.innerHeight-bar.top)+'px');
  panel.hidden=false;btn.setAttribute('aria-expanded','true');document.body.classList.add('navSheetOpen');
  panel.querySelector('.navLink:not([hidden])')?.focus({preventScroll:true});
}
function navGo(v){closeNavSheet();if(v==='teams'&&typeof setTeamSlug==='function')setTeamSlug('');setView(v)}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&navSheetOpen())closeNavSheet(true)});
document.addEventListener('click',e=>{if(navSheetOpen()&&!e.target.closest('.navPanel,.navTop'))closeNavSheet()});
document.addEventListener('focusout',e=>{const p=e.target.closest?.('.navPanel');if(p&&e.relatedTarget&&!e.relatedTarget.closest('.navPanel,.navTop'))closeNavSheet()});
window.addEventListener('resize',()=>closeNavSheet());
// The bell (Build 1227F, the owner's pick of three groups with game tiles):
// Your teams, You and This week, for football and basketball together whichever
// one is open. An alert stays new until it is tapped or "Mark all read".
//
// Every alert carries a stable `key` that never includes relative text such as
// "3h ago": keyed on its text, the clock alone minted a new alert each refresh.
//
// Published data is read by name, one by one: these are top-level consts, so
// window[name] misses them, and looking a name up with Function() or eval() is
// blocked by the page's security policy (that emptied the bell from 1205R to 1227B).
const ALERT_SWITCHES=[
  ['Your teams',[['alertsToday','Game today','Once, the day they play'],['alertsFinal','Final scores','When the game ends'],['alertsRank','Ranking moves','When a new Top 25 has them moving']]],
  ['You',[['alertsPicks',"Pick 'Em results",'When your week is graded'],['alertsReplies','Replies in Talk','When someone answers your take'],['alertsBadges','Badges','When you earn one'],['alertsIdeas','Your Workshop ideas','When one is approved or answered']]],
  ['This week',[['alertsWeek','Ratings, poll and picks','One alert a week']]],
];
const ALERT_MINE_KEY='matchday.alertsMine',ALERT_MINE_MS=30*60e3,ALERT_BOARD_MS=15*60e3;
let ALERT_SETTINGS_OPEN=false,ALERT_BOARD=null,ALERT_BOARD_BUSY=false,ALERT_MINE_BUSY=false,ALERT_LIST=[];
const alertOn=k=>SETTINGS[k]!==false;
function _alertSeen(){return new Set(_alertReadJSON('matchday.alertsSeen',[]))}
function _alertRatings(sport){const t=sport==='ncaam'?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null):(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null);return t?.available&&t.rankings?.length?t:null}
function _alertPoll(sport){const p=sport==='ncaam'?(typeof MATCHDAY_NCAAM_AP_POLL!=='undefined'?MATCHDAY_NCAAM_AP_POLL:null):(typeof MATCHDAY_CFB_AP_POLL!=='undefined'?MATCHDAY_CFB_AP_POLL:null);return p?.rankings?.length?p:null}
function _alertAgo(ms){const m=Math.max(0,Math.round((Date.now()-ms)/60000));return !Number.isFinite(m)?'':m<60?`${Math.max(1,m)}m`:m<1440?`${Math.floor(m/60)}h`:`${Math.floor(m/1440)}d`}
function _alertDayName(ms){
  const day=t=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5},back=day(Date.now())-day(ms);
  return back<=0?'Today':back===1?'Yesterday':new Date(ms).toLocaleDateString(uiLocale(),{weekday:'short'});
}
// The final on the board, from the hourly file or the live scoreboard.
function _alertFinal(m){
  const live=m&&liveScore(m);if(live)return live.final?{home:live.home,away:live.away}:null;
  return m?.status==='FINISHED'&&m.score?.home!=null&&m.score.away!=null?{home:m.score.home,away:m.score.away}:null;
}
// Teams are followed as "New Mexico" from a game card and "New Mexico Lobos"
// from the account menu, so they are compared as names, not as text.
function _alertFollows(){
  const names=[...new Set([...favoriteTeams(),...wlLoad()])],known=new Map();
  return name=>{if(!names.length||!name)return false;let hit=known.get(name);if(hit===undefined){hit=names.some(f=>homeSame(f,name));known.set(name,hit)}return hit};
}
const alertSport=m=>String(m._comp||'').toLowerCase()==='ncaam'||/^cbbd-/.test(String(m.id))?'ncaam':'ncaaf';
const alertSportName=s=>s==='ncaam'?'Basketball':'Football';
// Both boards: the one on screen, and the other one if a team is followed.
function _alertBoards(){
  const here=currentSportKey(),other=here==='ncaam'?'ncaaf':'ncaam';
  const kept=ALERT_BOARD?.sport===other?ALERT_BOARD.matches:SPORT_DATA_CACHE[`data_${other}.json`]?.matches||[];
  return [[here,DATA.matches||[]],[other,kept]];
}
async function alertBoardLoad(){
  const other=currentSportKey()==='ncaam'?'ncaaf':'ncaam',file=`data_${other}.json`;
  if(ALERT_BOARD_BUSY||document.visibilityState==='hidden'||!(alertOn('alertsToday')||alertOn('alertsFinal'))||!(favoriteTeams().length||wlLoad().length))return;
  if(ALERT_BOARD?.sport===other&&Date.now()-ALERT_BOARD.at<ALERT_BOARD_MS)return;
  ALERT_BOARD_BUSY=true;
  try{
    const d=await SPORT_PREFETCH[file]||await fetch(file,REVALIDATE).then(r=>r.ok?r.json():null);
    // Only what an alert shows, not a second copy of a multi-megabyte board.
    const follows=_alertFollows();
    if(d?.matches)ALERT_BOARD={sport:other,at:Date.now(),matches:d.matches.filter(m=>follows(m.home?.name)||follows(m.away?.name)).map(m=>({id:m.id,_comp:other.toUpperCase(),kickoff:m.kickoff,time_tbd:m.time_tbd,status:m.status,score:m.score,live_flip:m.live_flip,home:{name:m.home?.name},away:{name:m.away?.name}}))};
  }catch(e){}finally{ALERT_BOARD_BUSY=false}
  renderAlerts();
}
// The fan's own group comes from the server, and only for a browser that has
// played: a visitor with no pick, take or profile has nothing to ask about.
const alertWho=()=>(typeof myProfileId==='function'&&myProfileId())||(authToken()?'signed-in':'guest');
function _alertMine(){const c=_alertReadJSON(ALERT_MINE_KEY,null);return c&&c.who===alertWho()?c:null}
async function alertMineLoad(){
  if(!LEADERBOARD_URL||ALERT_MINE_BUSY||document.visibilityState==='hidden'||!['alertsPicks','alertsReplies','alertsBadges','alertsIdeas'].some(alertOn))return;
  let talked=false;try{talked=localStorage.getItem('matchday.talked')==='1'}catch(e){}
  if(!authToken()&&!talked&&!(typeof myProfileId==='function'&&myProfileId())&&!Object.keys(btmLoad().picks||{}).length)return;
  const kept=_alertMine();if(kept&&Date.now()-kept.at<ALERT_MINE_MS)return;
  ALERT_MINE_BUSY=true;const who=alertWho();
  const d=await lbPost('alerts-mine',{deviceId:deviceId(),handle:guestHandle()});
  ALERT_MINE_BUSY=false;
  // A failed read waits its turn too, keeping what was already known.
  if(who!==alertWho())return;
  const next=d?.ok?{picks:d.picks||null,replies:d.replies||[],badges:d.badges||[],ideas:d.ideas||[]}:{picks:kept?.picks||null,replies:kept?.replies||[],badges:kept?.badges||[],ideas:kept?.ideas||[]};
  try{localStorage.setItem(ALERT_MINE_KEY,JSON.stringify({who,at:Date.now(),...next}))}catch(e){}
  renderAlerts();
}
function _alertTeams(){
  const out=[],now=Date.now(),follows=_alertFollows();
  for(const [sport,matches] of _alertBoards())for(const raw of matches){
    if(!follows(raw.home?.name)&&!follows(raw.away?.name))continue;
    const m=raw._comp?raw:{...raw,_comp:sport.toUpperCase()},at=kickMs(m);if(!at)continue;
    const final=_alertFinal(m),live=!final&&liveScore(m),base={g:'teams',m,sport,at};
    if(final){
      if(!alertOn('alertsFinal')||now-at>48*36e5)continue;
      // Only a locked, graded pick gets a verdict; until then there is none.
      const pick=typeof bbLockedPickFor==='function'?bbLockedPickFor(m):null,won=final.home>final.away?m.home.name:m.away.name;
      const hit=pick?.selection&&final.home!==final.away?homeSame(pick.selection,won):null;
      out.push({...base,t:'final',key:`final:${m.id}`,final,hit});
    }else if(alertOn('alertsToday')&&(live||at>now&&_alertDayName(at)==='Today'&&new Date(at).toDateString()===new Date().toDateString()))out.push({...base,t:'today',key:`today:${m.id}`,live});
  }
  // Tonight's games first, soonest first; then finals, newest first.
  out.sort((a,b)=>(a.t==='final')-(b.t==='final')||(a.t==='final'?b.at-a.at:a.at-b.at));
  if(alertOn('alertsRank'))for(const sport of ['ncaaf','ncaam']){
    const poll=_alertPoll(sport),date=Date.parse(`${poll?.published_on||poll?.fetched_on||''}T12:00:00`);
    if(!poll||!(now-date<8*864e5)||!poll.rankings.some(r=>r.previous_rank!=null))continue;
    for(const r of poll.rankings){
      if(!follows(r.name)||Number(r.previous_rank)===Number(r.rank))continue;
      const fresh=r.previous_rank==null,by=fresh?0:r.previous_rank-r.rank,name=homeShort(r.name);
      out.push({g:'teams',t:'rank',key:`rank:${sport}:${r.name}:${r.previous_rank??'new'}:${r.rank}`,sport,at:date,team:r.name,
        title:fresh?`${name} joined the Top 25`:`${name} ${by>0?'up':'down'} ${Math.abs(by)} to No. ${r.rank}`,sub:fresh?`No. ${r.rank} in the AP poll`:`AP Top 25 · ${alertSportName(sport)}`});
    }
  }
  return out;
}
function _alertYou(){
  const d=_alertMine(),out=[];if(!d)return out;
  if(alertOn('alertsPicks')&&d.picks?.graded){
    const from=new Date(`${d.picks.week}T12:00:00`),to=new Date(from.getTime()+6*864e5),day=(x,o)=>x.toLocaleDateString(uiLocale(),o);
    const same=from.getMonth()===to.getMonth();
    out.push({g:'you',t:'picks',key:`picks:${d.picks.week}`,at:d.picks.at,title:`You went ${d.picks.hits} for ${d.picks.graded} in Pick 'Em`,sub:`Week of ${day(from,{month:'short',day:'numeric'})}–${day(to,same?{day:'numeric'}:{month:'short',day:'numeric'})}`});
  }
  if(alertOn('alertsReplies'))for(const r of d.replies||[])out.push({g:'you',t:'reply',key:`reply:${r.takeId}:${r.at}`,at:r.at,topic:r.topicId,title:r.n>1?`${r.n} replies to your take`:'New reply to your take',sub:`“${r.text}”`});
  if(alertOn('alertsBadges')&&typeof PROFILE_BADGES!=='undefined')for(const b of d.badges||[])if(PROFILE_BADGES[b.id])out.push({g:'you',t:'badge',key:`badge:${b.id}:${b.at}`,at:b.at,badge:b.id,title:`New badge: ${PROFILE_BADGES[b.id].name}`,sub:'Added to your profile'});
  if(alertOn('alertsIdeas'))for(const i of d.ideas||[])out.push({g:'you',t:'idea',key:`idea:${i.id}:${i.at}`,at:i.at,title:({up:'Your idea is up for votes',merged:'Your idea joined another',removed:"Your idea wasn't added"})[i.what]||'We answered your idea',sub:i.what==='merged'?`Now part of “${i.kept}”`:i.note||`“${i.title}”`});
  return out.sort((a,b)=>b.at-a.at).slice(0,6);
}
function _alertWeek(){
  const sport=currentSportKey(),t=_alertRatings(sport);if(!alertOn('alertsWeek')||!t?.published_on)return [];
  const day=new Date(`${t.published_on}T12:00:00Z`);if(!Number.isFinite(day.getTime()))return [];
  day.setUTCDate(day.getUTCDate()-(day.getUTCDay()+6)%7);
  return [{g:'week',t:'week',key:`week:${sport}:${day.toISOString().slice(0,10)}`,sport}];
}
function computeSignalAlerts(){
  const list=[..._alertTeams(),..._alertYou(),..._alertWeek()];
  return list.filter((a,i)=>list.findIndex(b=>b.key===a.key)===i);
}
function markAlertsRead(keys=ALERT_LIST.map(a=>a.key)){
  try{const kept=[..._alertSeen()].filter(k=>!keys.includes(k));localStorage.setItem('matchday.alertsSeen',JSON.stringify(kept.concat(keys).slice(-200)))}catch(e){}
  renderAlerts();
}
// Each alert opens what it names, switching sport first when it has to.
function openAlert(i,view){
  const a=ALERT_LIST[i];if(!a)return;
  toggleAlertCenter(false);markAlertsRead([a.key]);
  if(a.m){if(BYID[a.m.id])openMatchModal(a.m.id);else spotlightOpenGame({sport:a.sport,kick:a.m.kickoff,home:a.m.home.name,away:a.m.away.name,homeShort:a.m.home.name,awayShort:a.m.away.name});return}
  if(a.t==='reply'){if(typeof talkOpen==='function')talkOpen(a.topic);return}
  if(a.t==='badge'){openMyProfile();return}
  if(a.t==='idea'){setView('workshop');return}
  if(a.t==='picks'){setView('community');return}
  if(a.sport&&a.sport!==currentSportKey())pickSport(a.sport);
  setView(view||'groups');
}
function setAlertSwitch(k,on){SETTINGS[k]=!!on;saveSettings();renderAlertCount();if(on){alertBoardLoad();alertMineLoad()}}
function openAlertSettings(on){ALERT_SETTINGS_OPEN=on;renderAlerts();$('#alertCenter')?.querySelector(on?'.alBack':'.alGear')?.focus()}
function toggleAlertCenter(force){
  const panel=$('#alertCenter'),bell=$('#alertBell');if(!panel)return;
  const was=!panel.hidden,open=force===undefined?!was:!!force;panel.hidden=!open;ALERT_SETTINGS_OPEN=false;
  if(open&&!$('#acctPanel')?.hidden)toggleAccountMenu(false);
  if(bell){bell.setAttribute('aria-expanded',String(open));bell.setAttribute('aria-label',open?'Close alerts':'Open alerts')}
  renderAlerts();
  if(open){alertBoardLoad();alertMineLoad();panel.querySelector('.alertCenterClose')?.focus()}
}
const ALERT_ICONS={idea:'<path d="M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0z"/>',picks:'<path d="M5 12.5l4.500 4.500L19 7.500"/>',reply:'<path d="M4 5h16v11H10l-5 4v-4H4z"/>',star:'<path d="M12 4l2.500 5.200 5.500.700-4 3.900 1 5.600-5-2.700-5 2.700 1-5.600-4-3.900 5.500-.700z"/>'};
const alertIcon=k=>`<span class="alIcon"><svg viewBox="0 0 24 24" aria-hidden="true">${ALERT_ICONS[k]}</svg></span>`;
const alertDot=on=>on?'<i class="alDot"><span class="srOnly">New</span></i>':'';
function alertRowHTML(a,i,isNew){
  let mark,title=a.title,sub=esc(a.sub||''),when=_alertAgo(a.at);
  if(a.m){
    const us=_alertFollows()(a.m.home.name)?'home':'away',them=us==='home'?'away':'home',name=k=>a.m[k].name;
    mark=teamMark(name(us));when=a.t==='final'?_alertDayName(a.at):'';
    if(a.t==='final'){const [w,l]=a.final.home>=a.final.away?['home','away']:['away','home'];title=`${name(w)} ${a.final[w]}, ${name(l)} ${a.final[l]}`;sub=alertSportName(a.sport)+(a.hit==null?'':` · ${alertVerdict(a.hit)}`)}
    else{title=`${name(us)} ${a.live?'is playing now':'plays today'}`;sub=esc(`${alertSportName(a.sport)} vs ${name(them)}, ${alertClock(a)}`)}
  }else mark=a.t==='rank'?teamMark(a.team):a.t==='badge'?`<span class="alIcon alBadge">${profileBadgeImg(a.badge)}</span>`:alertIcon(a.t);
  return `<button type="button" class="alRow${isNew?'':' read'}" onclick="openAlert(${i})">${mark}<span class="alText"><b>${esc(title)}</b><small>${sub}</small></span><span class="alWhen">${esc(when)}${alertDot(isNew)}</span></button>`;
}
const alertVerdict=hit=>`<em class="${hit?'hit':'miss'}">${hit?'Model got it right':'Model missed'}</em>`;
function alertClock(a){if(a.live)return `${a.live.away}–${a.live.home}`;return kickoffTimeTbd(a.m)?'time TBD':new Date(a.at).toLocaleTimeString(uiLocale(),{hour:'numeric',minute:'2-digit'})}
function alertTileHTML(a,i,isNew){
  const side=k=>`<span class="alSide"><strong>${esc(teamLetters(a.m[k].name))}</strong><span>${esc(a.m[k].name)}</span></span>`,color=k=>teamColors(a.m[k].name)?.bg||'#2f3b4c';
  const tag=a.t==='final'?'Final':a.live?'In play':new Date(a.at).getHours()>=17?'Tonight':'Today';
  const mid=a.t==='final'?`<span class="alScore">${a.final.away}–${a.final.home}</span>`:`<span class="alScore${a.live?'':' time'}">${esc(alertClock(a))}</span>`;
  return `<button type="button" class="alTile${isNew?'':' read'}" onclick="openAlert(${i})"><span class="alTop"><em>${tag} · ${alertSportName(a.sport)}</em><span class="alWhen">${a.t==='final'?_alertDayName(a.at):esc(a.live?.label||'')}${alertDot(isNew)}</span></span>`
    +`<span class="alGame" style="--a:${color('away')};--b:${color('home')}">${side('away')}${mid}${side('home')}</span><span class="alFoot">${a.t==='final'&&a.hit!=null?alertVerdict(a.hit):a.t==='final'?'See the game':'See the matchup'}</span></button>`;
}
function alertWeekHTML(a,i,isNew){
  const top=_alertRatings(a.sport)?.rankings[0],poll=_alertPoll(a.sport),list=poll?.rankings||[],known=list.some(r=>r.previous_rank!=null);
  const came=known&&list.find(r=>r.previous_rank==null),up=known&&[...list].filter(r=>r.previous_rank-r.rank>0&&r.previous_rank!=null).sort((x,y)=>(y.previous_rank-y.rank)-(x.previous_rank-x.rank))[0];
  const who=came||up||list[0],box=(mark,title,sub,view)=>`<button type="button" class="alBox3" onclick="openAlert(${i},'${view}')">${mark}<b>${title}</b><small>${esc(sub)}</small></button>`;
  return `<div class="alWeek${isNew?'':' read'}">${box(teamMark(top.name),'Ratings',`${homeShort(top.name)} No. 1`,'groups')}${who?box(teamMark(who.name),'AP Top 25',came?`${homeShort(who.name)} in`:up?`${homeShort(who.name)} up ${up.previous_rank-up.rank}`:`${homeShort(who.name)} No. 1`,'groups'):''}${box(alertIcon('star'),'Picks','See this week','matches')}</div>`;
}
function alertListHTML(seen){
  const at=g=>ALERT_LIST.map((a,i)=>({a,i,isNew:!seen.has(a.key)})).filter(x=>x.a.g===g),rows=list=>list.length?`<div class="alBox">${list.map(x=>alertRowHTML(x.a,x.i,x.isNew)).join('')}</div>`:'';
  const teams=at('teams'),you=at('you'),week=at('week'),tiles=teams.filter(x=>x.a.m).slice(0,2),following=favoriteTeams().length||wlLoad().length;
  const none=`<div class="alNone"><b>${following?'No games today':'Follow a team'}</b>${following?'':`<button type="button" class="alPick" onclick="toggleAlertCenter(false);toggleAccountMenu(true)">Pick your teams</button>`}</div>`;
  return `<h3>Your teams</h3>${tiles.map(x=>alertTileHTML(x.a,x.i,x.isNew)).join('')}${rows(teams.filter(x=>!tiles.includes(x)))}${teams.length?'':none}`
    +(you.length?`<h3>You</h3>${rows(you)}`:'')
    +(week.length?`<h3>This week${alertDot(week[0].isNew)}</h3>${alertWeekHTML(week[0].a,week[0].i,week[0].isNew)}`:'');
}
function alertSettingsHTML(){
  return ALERT_SWITCHES.map(([group,list])=>`<h3>${group}</h3><div class="alBox">${list.map(([k,title,sub])=>`<label class="alRow alSwitch"><span class="alText"><b>${esc(title)}</b><small>${sub}</small></span><input type="checkbox"${alertOn(k)?' checked':''} onchange="setAlertSwitch('${k}',this.checked)"><i aria-hidden="true"></i></label>`).join('')}</div>`).join('');
}
function renderAlertCount(){
  ALERT_LIST=computeSignalAlerts();
  const bell=$('#alertBell'),count=$('#alertCount'),seen=_alertSeen(),unseen=ALERT_LIST.filter(a=>!seen.has(a.key)).length;
  if(count){count.textContent=unseen;count.hidden=!unseen}bell?.classList.toggle('hasAlerts',!!ALERT_LIST.length);bell?.classList.toggle('hasUnseen',unseen>0);
  return {seen,unseen};
}
function renderAlerts(){
  const {seen,unseen}=renderAlertCount(),bar=$('#alertBar'),panel=$('#alertCenter');
  // The strip above every tab only ever carries the "connection failed" notice.
  if(bar){bar.style.display='none';bar.innerHTML=''}
  if(!panel||panel.hidden)return;
  const list=panel.querySelector('.alertCenterList'),top=list&&panel.dataset.pane===String(ALERT_SETTINGS_OPEN)?list.scrollTop:0,held=panel.contains(document.activeElement)&&document.activeElement.getAttribute('onclick');
  panel.dataset.pane=String(ALERT_SETTINGS_OPEN);
  panel.innerHTML=`<div class="alertCenterHead"><h2>${ALERT_SETTINGS_OPEN?'Alert settings':'Alerts'}</h2>${unseen&&!ALERT_SETTINGS_OPEN?'<button type="button" class="alAll" onclick="markAlertsRead()">Mark all read</button>':''}<button type="button" class="alertCenterClose" onclick="toggleAlertCenter(false)" aria-label="Close alerts">&times;</button></div>`
    +`<div class="alertCenterList">${ALERT_SETTINGS_OPEN?alertSettingsHTML():alertListHTML(seen)}</div>`
    +`<div class="alertCenterFoot">${ALERT_SETTINGS_OPEN?'<button type="button" class="alBack" onclick="openAlertSettings(false)">Back to alerts</button>':'<button type="button" onclick="toggleAlertCenter(false);toggleAccountMenu(true)">Your teams</button><button type="button" class="alGear" onclick="openAlertSettings(true)">Alert settings</button>'}</div>`;
  if(top)panel.querySelector('.alertCenterList').scrollTop=top;
  if(held)([...panel.querySelectorAll('button')].find(b=>b.getAttribute('onclick')===held)||panel.querySelector('.alertCenterClose'))?.focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#alertCenter')?.hidden){toggleAlertCenter(false);$('#alertBell')?.focus()}});
// A button that redraws the panel is gone by the time its click gets here.
document.addEventListener('click',e=>{const panel=$('#alertCenter');if(panel&&!panel.hidden&&e.target.isConnected&&!e.target.closest('#alertCenter,#alertBell'))toggleAlertCenter(false)});
function alertsRefresh(){alertBoardLoad();alertMineLoad()}
setTimeout(alertsRefresh,5000);setInterval(alertsRefresh,ALERT_BOARD_MS);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')alertsRefresh()});

// ---- Beat the Model (local, server-ready) --------------------------------
// All persistence flows through these two seams. Tier 2 swaps their bodies to
// also hit a server; nothing else in the feature changes.
// ---- Tier 2 leaderboard (dormant until LEADERBOARD_URL is set) -----------
const LEADERBOARD_URL = "https://matchday-lake-omega.vercel.app/api/leaderboard";
// ---- Live scores ----------------------------------------------------------
// While a game on the loaded board is past kickoff and not final, ask
// api/live.js every 30 s for the sport's board (shared by every visitor, and
// refreshed from the provider at most once a minute) and repaint just the score lines that changed.
// Nothing polls when no game is in play or the tab is hidden; if the
// service is down the games simply read as awaiting a result.
const LIVE_URL="https://matchday-lake-omega.vercel.app/api/live";
const LIVE_POLL_MS=15000;
function liveSportsNeeded(now=Date.now()){
  const need=new Set();
  for(const m of (DATA&&DATA.matches)||[]){
    if(!m||!liveKey(m)||m.status==='FINISHED')continue;
    const t=kickMs(m);if(!t||t>now+2*60e3||now-t>12*3600e3)continue;
    if(LIVE_SCORES[liveKey(m)]?.s==='final')continue;
    const comp=String(m._comp||DATA.comp_key||'').toLowerCase();
    if(comp==='ncaam'||comp==='ncaaf')need.add(comp);
  }
  return need;
}
var LIVE_FINALS_SEEN=new Set();
function paintLiveScores(){
  // A game that just went final leaves Games for Results: redraw the view once.
  let newFinal=false;
  for(const m of (DATA&&DATA.matches)||[]){if(isLiveFinal(m)&&!LIVE_FINALS_SEEN.has(liveKey(m))){LIVE_FINALS_SEEN.add(liveKey(m));newFinal=true}}
  if(newFinal&&typeof renderCurrent==='function'){try{renderCurrent()}catch(e){}try{renderAlerts()}catch(e){}}
  for(const m of (DATA&&DATA.matches)||[]){
    const L=liveScore(m);if(!L)continue;
    const sel=`article.card[data-id="${CSS.escape(String(m.id))}"]`;
    document.querySelectorAll(sel).forEach(card=>{
      const sc=card.querySelector('.center .score');if(sc)sc.innerHTML=scoreText(m);
      const k=card.querySelector('.center .kick');if(k)k.textContent=L.label;
      const pill=card.querySelector('.pill');if(pill){pill.className='pill '+(L.final?'FINISHED':'LIVE');pill.textContent=L.final?'FINAL':'IN PLAY'}
    });
  }
  window.MatchdayLounge?.live();
  const modal=document.getElementById('matchModal'),key=modal?.dataset.matchId;
  if(modal&&key&&modal.classList.contains('show')){
    const m=BYID[key]||(DATA.matches||[]).find(x=>String(x.id)===String(key)),L=liveScore(m);
    if(L){const b=modal.querySelector('.bigScore');if(b)b.textContent=scorePlainText(m);const st=modal.querySelector('.modalStatus');if(st)st.textContent=L.label;
      // Opened before the first score arrived: the stats take the waiting line's place.
      const line=modal.querySelector('.modalBody>.hint');if(line&&!L.final)line.outerHTML=liveStatsHTML(m)}
  }
}
// Team stats for a game in play (Design A, 2026-12-23): both teams' numbers with
// a bar for who leads. api/live.js works them out and sends only these; until
// the first read arrives, or when a game has none, the window keeps its line.
var LIVE_STATS={};
const LIVE_STATS_BUSY={};
// [key, label, higher is better (null: neither), text]
const LIVE_STAT_ROWS=(()=>{
  const pct=v=>v+'%',plain=v=>String(v),made=v=>v.join('-'),epa=v=>(v>0?'+':v<0?'\u2212':'')+Math.abs(v).toFixed(2);
  return {
    ncaaf:[['Who is playing better',[['epa','EPA per play',true,epa],['success','Success rate',true,pct],['chance','Points per scoring chance',true,v=>v.toFixed(1)],['pass','EPA per pass',true,epa]]],
      ['Team stats',[['rush','EPA per rush',true,epa],['chances','Scoring chances',true,plain],['plays','Plays',null,plain],['drives','Drives',null,plain]]]],
    ncaam:[['Who is playing better',[['ppp','Points per possession',true,v=>v.toFixed(2)],['efg','Effective shooting',true,pct],['tov','Turnover rate',false,pct],['orb','Offensive rebound rate',true,pct]]],
      ['Team stats',[['fg','Field goals',true,made],['three','Threes',true,made],['reb','Rebounds',true,plain],['to','Turnovers',false,plain]]]]};
})();
const LIVE_STAT_HELP={
  ncaaf:'EPA is expected points added: how much each play helped a team score. Success rate is the share of plays that kept the offense on track. A scoring chance is a drive that got close enough to score. Updates about every two minutes. Data provided by CollegeFootballData.com.',
  ncaam:'Effective shooting counts a three as worth more than a two. Turnover rate is turnovers per 100 possessions; lower is better. Offensive rebound rate is the share of a team\u2019s own misses it got back. Updates about every two minutes. Data provided by CollegeBasketballData.com.'};
function liveStatRow([key,label,higher,text],stats,flip){
  const p=stats[key];if(!Array.isArray(p)||p[0]==null||p[1]==null)return '';
  const [l,r]=flip?[p[1],p[0]]:p,share=v=>Array.isArray(v)?(v[1]?v[0]/v[1]:0):v;
  let a=share(l),b=share(r);
  const lead=higher==null||a===b?'':(higher?a>b:a<b)?'l':'r';
  // EPA runs below zero, so its bar is split by the gap, not by the ratio.
  if(a<0||b<0||/^EPA/.test(label)){const half=Math.max(-.4,Math.min(.4,(a-b)*.8));a=.5+half;b=.5-half}
  const wide=a+b>0?Math.max(6,Math.min(94,a/(a+b)*100)):50,on=k=>lead===k?' class="lead"':'';
  return `<div class="lsRow" role="row"><b role="cell"${on('l')}>${esc(text(l))}</b><span role="rowheader">${esc(label)}</span><b role="cell"${on('r')}>${esc(text(r))}</b><div class="lsBar" aria-hidden="true"><i${on('l')} style="flex:${wide.toFixed(1)} 0 0"></i><i${on('r')} style="flex:${(100-wide).toFixed(1)} 0 0"></i></div></div>`;
}
function liveStatsInner(m){
  const comp=String(m._comp||DATA?.comp_key||'').toLowerCase(),d=LIVE_STATS[liveKey(m)],groups=LIVE_STAT_ROWS[comp];
  const boxes=d&&groups?groups.map(([title,rows])=>{const html=rows.map(r=>liveStatRow(r,d.stats,!!m.live_flip)).join('');
    return html?`<div class="lsBox" role="table" aria-label="${esc(title)}: ${esc(m.home?.name||'Home')} on the left, ${esc(m.away?.name||'Away')} on the right"><h4>${esc(title)}</h4>${html}</div>`:''}).filter(Boolean):[];
  if(!boxes.length)return '<p class="hint">In play. The score updates about once a minute.</p>';
  return `<div class="lsTop"><h3>Live stats</h3><details class="readHelp"><summary aria-label="About these stats">?</summary><p>${LIVE_STAT_HELP[comp]}</p></details></div><div class="lsCols${boxes.length<2?' one':''}">${boxes.join('')}</div>`;
}
function liveStatsHTML(m){
  setTimeout(()=>{try{fetchLiveStats(m)}catch(e){}},0);
  return `<section class="liveStats" data-live-stats="${esc(String(m.id))}">${liveStatsInner(m)}</section>`;
}
async function fetchLiveStats(m){
  const key=liveKey(m),comp=String(m?._comp||DATA?.comp_key||'').toLowerCase(),L=liveScore(m);
  if(!LIVE_URL||!key||!L||L.final||!LIVE_STAT_ROWS[comp]||LIVE_STATS_BUSY[key])return;
  LIVE_STATS_BUSY[key]=true;
  try{
    const r=await fetch(`${LIVE_URL}?sport=${comp}&game=${encodeURIComponent(key)}`);if(!r.ok)return;
    const d=await r.json();if(!d?.ok||!d.stats||LIVE_STATS[key]?.at===d.at)return;
    LIVE_STATS[key]=d;
    document.querySelectorAll(`[data-live-stats="${CSS.escape(String(m.id))}"]`).forEach(el=>{
      const open=!!el.querySelector('.readHelp')?.open;el.innerHTML=liveStatsInner(m);
      if(open){const h=el.querySelector('.readHelp');if(h)h.open=true}
    });
  }catch(e){}finally{LIVE_STATS_BUSY[key]=false}
}
let LIVE_BUSY=false;
async function pollLiveScores(){
  if(!LIVE_URL||LIVE_BUSY||document.visibilityState==='hidden')return;
  const need=liveSportsNeeded();if(!need.size)return;
  LIVE_BUSY=true;let changed=false;
  try{
    for(const sport of need){
      try{
        const r=await fetch(`${LIVE_URL}?sport=${sport}`);if(!r.ok)continue;
        const d=await r.json();if(!d||!d.ok)continue;
        for(const [id,x] of Object.entries(d.games||{})){
          const old=LIVE_SCORES[id];x.at=Number(d.at)||0;
          if(!old||old.s!==x.s||old.p!==x.p||old.c!==x.c||old.h!==x.h||old.a!==x.a){LIVE_SCORES[id]=x;changed=true}else old.at=x.at;
        }
      }catch(e){}
    }
  }finally{LIVE_BUSY=false}
  if(changed){try{paintLiveScores()}catch(e){}}
  // Every pass, so a score that stopped updating also leaves the list.
  if(VIEW==='pending'){try{renderPending()}catch(e){}}
  // The open match window's stats refresh on the same clock.
  const modal=document.getElementById('matchModal'),key=modal?.dataset.matchId;
  if(modal&&key&&modal.classList.contains('show')){const m=BYID[key]||(DATA.matches||[]).find(x=>String(x.id)===String(key));if(m)fetchLiveStats(m)}
}
if(LIVE_URL&&typeof window!=='undefined'){
  setInterval(pollLiveScores,LIVE_POLL_MS);
  setTimeout(pollLiveScores,1500);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pollLiveScores()});
}
// Fresh win chances (2026-12-30). The engine re-reads each game in its last three
// hours; these replace the numbers the page was built with. One made less than an
// hour before kickoff is never shown: by then the pick is locked.
const PICK_POLL_MS=120000,PICK_LOCK_MS=3600e3;
function applyFreshPicks(rows){
  const list=typeof MATCHDAY_ENGINE_PICKS!=='undefined'&&Array.isArray(MATCHDAY_ENGINE_PICKS)?MATCHDAY_ENGINE_PICKS:[];
  const byId=new Map(list.map(p=>[String(p.event_id),p]));let changed=0;
  for(const r of rows||[]){
    const p=byId.get(String(r.id)),made=Date.parse(r.t);
    if(!p||!(made>(Date.parse(p.generated_at)||0))||made>Date.parse(p.kickoff)-PICK_LOCK_MS)continue;
    const home=(p.sides||[]).find(s=>s.is_home),away=(p.sides||[]).find(s=>!s.is_home);if(!home||!away)continue;
    if(p.model_pct!==r.m||p.pick!==r.p)changed++;
    home.model_pct=r.s[0];away.model_pct=r.s[1];
    p.pick=r.p;p.pick_name=(r.p==='h'?home:away).selection;p.model_pct=r.m;p.generated_at=r.t;
    p.market_pct=r.x??null;p.edge_points=r.x==null?null:Math.round((r.m-r.x)*10)/10;
    if(r.c)p.projected_score={...p.projected_score,home:r.c[0],away:r.c[1]};
    if(r.l)p.model_line={home_margin:r.l[0],total:r.l[1]};
  }
  // A scheduled build also hangs the pick on the fixture itself.
  if(changed&&typeof engineReadFor==='function')for(const m of (DATA&&DATA.matches)||[]){
    const old=m.engine_pick;if(!old)continue;const now=engineReadFor(m);
    if(now&&now!==old&&(Date.parse(now.generated_at)||0)>(Date.parse(old.generated_at)||0))m.engine_pick={...old,...now};
  }
  return changed;
}
// Locked means final: the hour before kickoff has begun, and this number was made before it.
function pickLocked(p,now=Date.now()){
  const lock=Date.parse(p?.kickoff)-PICK_LOCK_MS;
  return !!p&&p.graded!==false&&now>=lock&&Date.parse(p.generated_at)<=lock;
}
let PICKS_UNSHOWN=false,NEXT_LOCK=Infinity;
// Each open pick a card draws leaves its lock time here, so the card can change on time.
function awaitLock(p){
  const lock=Date.parse(p?.kickoff)-PICK_LOCK_MS;
  if(lock>Date.now()&&lock<NEXT_LOCK)NEXT_LOCK=lock;
}
function redrawPicks(){
  if(document.visibilityState==='hidden')return;
  if(Date.now()>=NEXT_LOCK)PICKS_UNSHOWN=true;
  // Never redraw under an open window or a half-typed search.
  if(!PICKS_UNSHOWN||document.querySelector('.modal.show')||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||''))return;
  PICKS_UNSHOWN=false;NEXT_LOCK=Infinity;renderCurrent();
}
// Ask only when a number could have changed since this page last asked: a game within five
// hours whose lock has not passed, or passed since (three minutes' grace for the last look).
// A page that asks for nothing new keeps the free database awake.
let PICKS_ASKED=0;
function freshPicksDue(list,asked,now=Date.now()){
  return list.some(p=>{const t=Date.parse(p.kickoff);return t>now&&t<now+5*3600e3&&t-PICK_LOCK_MS+180e3>asked});
}
async function pollFreshPicks(){
  if(document.visibilityState==='hidden'||typeof MATCHDAY_ENGINE_PICKS==='undefined')return;
  const now=Date.now();
  if(!freshPicksDue(MATCHDAY_ENGINE_PICKS,PICKS_ASKED,now))return;
  try{
    const r=await fetch(`${LIVE_URL}?picks=1`);if(!r.ok)return;
    const d=await r.json();
    if(d?.ok){PICKS_ASKED=now;if(applyFreshPicks(d.picks))PICKS_UNSHOWN=true}
    redrawPicks();
  }catch(e){}
}
if(LIVE_URL&&typeof window!=='undefined'){setTimeout(pollFreshPicks,2500);setInterval(pollFreshPicks,PICK_POLL_MS)}
if(typeof window!=='undefined'){
  setInterval(redrawPicks,5000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){redrawPicks();if(LIVE_URL)pollFreshPicks()}});
}
// The device id is a guest's only credential (a recovery code leads to it),
// so it is drawn from the browser's secure random source (1212B).
function deviceId(){let id;try{id=localStorage.getItem('matchday.device')}catch(e){}
  if(!id){
    try{id='mdx-'+[...crypto.getRandomValues(new Uint8Array(20))].map(b=>'abcdefghijklmnopqrstuvwxyz0123456789'[b%36]).join('')}
    catch(e){id='mdx-'+Math.random().toString(36).slice(2)+Date.now().toString(36)}
    try{localStorage.setItem('matchday.device',id)}catch(e){}}
  return id;}
function myHandle(){try{return localStorage.getItem('matchday.handle')||''}catch(e){return ''}}
// ---- Accounts: identity that outlives the browser ------------------------
// A device id lives and dies with localStorage, so clearing a browser or
// switching devices used to mean a new handle and an empty record. Signing in
// with Google/GitHub maps this browser onto a durable server-side account; the
// session token below is disposable, because signing in again finds the same
// account. Anonymous play is unchanged for anyone who never signs in.
const AUTH_BASE=LEADERBOARD_URL?LEADERBOARD_URL.replace(/\/api\/leaderboard\/?$/,''):'';
let ACCOUNT={signedIn:false,handle:'',canReshuffle:false};
let AUTH_PROVIDERS=[];
function authToken(){try{return localStorage.getItem('matchday.session')||''}catch(e){return ''}}
function setAuthToken(t){try{t?localStorage.setItem('matchday.session',t):localStorage.removeItem('matchday.session')}catch(e){}}
function applyAccount(d){
  if(!d)return;const before=JSON.stringify(ACCOUNT);
  // `canReshuffle` is absent from pick responses; absent means unchanged, not false.
  ACCOUNT={signedIn:!!d.signedIn,handle:d.handle||ACCOUNT.handle,
    canReshuffle:d.canReshuffle===undefined?ACCOUNT.canReshuffle:!!d.canReshuffle};
  if(typeof invalidateViewStamps==='function'&&JSON.stringify(ACCOUNT)!==before)invalidateViewStamps();
  if(d.handle){try{localStorage.setItem('matchday.handle',d.handle);localStorage.setItem('matchday.handleAssigned','1')}catch(e){}}
  // Profiles (Build 1211N): the name shown on the board and the profile link.
  if(typeof rememberProfileIdentity==='function')rememberProfileIdentity(d);
}
async function lbPost(action,body){
  if(!LEADERBOARD_URL)return null;
  try{const r=await fetch(LEADERBOARD_URL+'?action='+action,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({token:authToken()||undefined,...body})});return await r.json();}catch(e){return null;}
}
// The visitor count (Build 1229R): once a day this browser says it came by, and
// whether it has been here before. Nothing else is sent: no ID, page or team.
// A browser that asks not to be tracked is left out, and so are the founder's.
async function countVisit(){
  if(!LEADERBOARD_URL||!/^(www\.)?matchdayterminal\.com$/.test(location.hostname)||navigator.webdriver)return;
  if(navigator.globalPrivacyControl||navigator.doNotTrack==='1'||document.visibilityState!=='visible')return;
  try{
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date());
    if(localStorage.getItem('matchday.lastVisit')===today||localStorage.getItem('matchday.notCounted'))return;
    // Marked first, so a second tab or a failed request never counts twice.
    localStorage.setItem('matchday.lastVisit',today);
    await fetch(LEADERBOARD_URL+'?action=visit',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({back:BEEN_HERE})});
  }catch(e){}
}
setTimeout(countVisit,5000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(countVisit,5000)});
// Sign-in is bound to this browser: it keeps a random verifier and sends only
// its hash. The server will not hand out a session for the returning code
// without the verifier, so a sign-in link finished by someone else (with
// their own account) cannot sign this browser into it.
async function signIn(provider){
  if(!AUTH_BASE||!await confirmSignIn(provider))return;
  let challenge='';
  try{
    const bytes=crypto.getRandomValues(new Uint8Array(32));
    const verifier=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    localStorage.setItem('matchday.signinVerifier',verifier);
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
    challenge=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
  }catch(e){SIGNIN_ERROR='Sign-in needs a secure connection — please try again.';try{renderCommunity()}catch(_){}return;}
  const url=AUTH_BASE+'/api/auth?provider='+encodeURIComponent(provider)
    +'&return='+encodeURIComponent(location.origin)+'&deviceId='+encodeURIComponent(deviceId())
    +'&challenge='+challenge;
  location.assign(url);
}
async function signOut(){
  await lbPost('signout',{});
  setAuthToken('');ACCOUNT={signedIn:false,handle:'',canReshuffle:false};SIGNIN_CLAIMED=0;
  if(typeof forgetProfileIdentity==='function')forgetProfileIdentity();
  // Drop the account's handle too, or a guest would keep wearing a name the
  // board no longer knows them by.
  try{localStorage.removeItem('matchday.handle');localStorage.removeItem('matchday.handleAssigned')}catch(e){}
  // The local record stays put; only the server identity is released.
  accountChanged('You are signed out.');
}
// Deletion is irreversible and takes the graded picks with it, so it asks in
// those words rather than the usual "are you sure?" -- the cost of the action
// is the thing worth confirming, not the click.
async function deleteAccount(){
  const warning='Delete your account?\n\nThis removes your profile, picture, badges, picks, bracket, Talk takes and Lounge look. It cannot be undone.\n\nSigning out instead keeps all of it.';
  if(!confirm(warning))return;
  const d=await lbPost('delete-account',{});
  if(!d||!d.ok){ACCOUNT_ERROR='Could not delete the account — please try again.';if(VIEW==='profile'&&typeof renderProfile==='function')renderProfile(true);return;}
  setAuthToken('');ACCOUNT={signedIn:false,handle:'',canReshuffle:false};SIGNIN_CLAIMED=0;ACCOUNT_ERROR='';
  if(typeof forgetProfileIdentity==='function')forgetProfileIdentity();
  // Local picks are this browser's own copy and were never the server's to
  // delete; clearing them keeps the app from re-uploading what was just erased.
  try{localStorage.removeItem('matchday.handle');localStorage.removeItem('matchday.handleAssigned');
    localStorage.removeItem('matchday.btm');localStorage.removeItem('matchday.device')}catch(e){}
  ACCOUNT_DELETED=true;
  accountChanged('Your account was deleted. You are playing as a guest again.');
}
// The page on screen follows a sign-out or a deletion: an open profile of
// your own closes its editor and becomes the guest's.
function accountChanged(message){
  try{renderCommunity()}catch(e){}
  if(VIEW==='profile'&&typeof profileSignedOut==='function')profileSignedOut(message);
}
let ACCOUNT_ERROR='';
let ACCOUNT_DELETED=false;
let SIGNIN_ERROR='';
let SIGNIN_CLAIMED=0;
// The callback hands back a single-use code in the fragment (never sent to a
// server). Trade it for a session token, then scrub it from the URL so a
// shared or reloaded link cannot replay a sign-in.
async function consumeSigninRedirect(){
  const m=/(?:^|&)mdsignin=([^&]+)/.exec(String(location.hash||'').replace(/^#/,''));
  if(!m)return false;
  const code=decodeURIComponent(m[1]);
  history.replaceState(null,'',location.pathname+location.search);
  if(code==='cancelled'||code==='failed'){SIGNIN_ERROR=code==='cancelled'?'Sign-in cancelled.':'Sign-in failed — please try again.';return false;}
  let verifier='';try{verifier=localStorage.getItem('matchday.signinVerifier')||'';localStorage.removeItem('matchday.signinVerifier')}catch(e){}
  const d=await lbPost('session-exchange',{code,verifier,deviceId:deviceId()});
  if(d&&d.ok){
    SIGNIN_CLAIMED=Number(d.claimed||0);
    // Lands on the profile it just opened, with this browser's old copy gone.
    if(typeof applyRestore==='function')applyRestore(d,'You are signed in. Your profile and picks are saved to your account.');
    else{setAuthToken(d.token||'');applyAccount(d)}
    return true;
  }
  SIGNIN_ERROR='Sign-in failed — please try again.';return false;
}
async function refreshSession(){
  if(!authToken())return;
  const d=await lbPost('session',{});
  if(d&&d.ok){applyAccount(d);if(!d.signedIn)setAuthToken('');}
}
// Sign-in stays out of sight until it is opened for everyone; a browser that
// opened the site once with ?signin=test can try it first.
function signinTester(){
  try{
    if(new URLSearchParams(location.search).get('signin')==='test')localStorage.setItem('matchday.signinTest','1');
    return localStorage.getItem('matchday.signinTest')==='1';
  }catch(e){return false}
}
async function loadAuthProviders(){
  if(!LEADERBOARD_URL)return;
  // Read before the wait: the app rewrites the address while this is loading.
  const tester=signinTester();
  try{const r=await fetch(LEADERBOARD_URL+'?action=providers');const d=await r.json();
    if(d&&d.ok)AUTH_PROVIDERS=d.open||tester?d.providers||[]:[];}catch(e){}
}
async function bootAccount(){
  if(!LEADERBOARD_URL)return;
  await loadAuthProviders();
  const signedInNow=await consumeSigninRedirect();
  if(!signedInNow)await refreshSession();
  // The community view may already have painted a guest state while this was
  // in flight, so repaint it whether or not it is the visible tab.
  try{renderCommunity()}catch(e){}
  if(!$('#acctPanel')?.hidden)renderAccountMenu();
}
// ---- Account menu: the visitor's own corner of the site ---------------------
// One place for what belongs to the person rather than to the sport: the teams
// they follow, the games they play against the model, and the sign-in that
// keeps both. It replaces the Pick 'Em entry that used to sit in the rail.
function acctRatedNames(){
  const names=(homeRankingTable()?.rankings||[]).map(r=>r.name||r.team_name).filter(Boolean);
  return [...new Set(names)].sort((a,b)=>a.localeCompare(b));
}
function acctToggleTeam(name){toggleFavoriteTeam(name);renderAccountMenu()}
function acctGo(go){toggleAccountMenu(false);go()}
function renderAccountMenu(){
  const panel=$('#acctPanel');if(!panel)return;
  const q=v=>esc(JSON.stringify(v));
  const following=favoriteTeams();
  const chips=following.length
    ?following.map(name=>`<button type="button" class="favChip" onclick="acctToggleTeam(${q(name)})" aria-label="${esc('Stop following '+name)}">${esc(name)}<span aria-hidden="true">&times;</span></button>`).join('')
    :`<span class="acctMuted">No teams yet</span>`;
  const rated=acctRatedNames().filter(n=>!isFollowingTeam(n));
  const picker=`<select class="favAdd" onchange="if(this.value){acctToggleTeam(this.value)}" aria-label="Add a team to follow"><option value="">Add a team…</option>${rated.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select>`;
  const football=currentSportKey()==='ncaaf';
  const play=`<button type="button" class="acctLink" onclick="acctGo(()=>setView('community'))"><b>Pick 'Em</b><small>Pick this week's games against the model</small><span aria-hidden="true">→</span></button>`
    +(football?`<button type="button" class="acctLink" onclick="acctGo(()=>{try{CFPX_MODE='pick';localStorage.setItem('matchday.cfpMode','pick')}catch(e){};setView('bracket')})"><b>CFP bracket challenge</b><small>Fill your playoff bracket</small><span aria-hidden="true">→</span></button>`:'');
  const label={google:'Google',github:'GitHub'};
  const name=typeof myShownName==='function'?myShownName():(ACCOUNT.signedIn?(ACCOUNT.handle||myHandle()):myHandle());
  const who=ACCOUNT.signedIn
    ?`<p class="acctState"><b>${esc(name||'Signed in')}</b><small>Signed in · your record is saved to your account</small></p>`
    :AUTH_PROVIDERS.length
      ?`<p class="acctState"><b>${esc(name||'Guest')}</b><small>Guest · sign in to keep your profile and picks on any device</small></p><div class="acctBtns">${AUTH_PROVIDERS.map(p=>`<button type="button" class="btmbtn" onclick="signIn(${q(p)})">Continue with ${esc(label[p]||p)}</button>`).join('')}</div>`
      :`<p class="acctState"><b>${esc(name||'Guest')}</b><small>Guest · your teams and picks are saved in this browser</small></p>`;
  const err=SIGNIN_ERROR?`<p class="acctErr">${esc(SIGNIN_ERROR)}</p>`:ACCOUNT_DELETED&&!ACCOUNT.signedIn?'<p class="acctMuted" role="status">Your account was deleted.</p>':'';
  // Leaving or deleting the account sits last, under Settings (owner, 2026-12-31).
  const quiet=ACCOUNT.signedIn?`<div class="acctQuiet"><button type="button" onclick="signOut().then(renderAccountMenu)">Sign out</button><button type="button" onclick="deleteAccount().then(renderAccountMenu)">Delete account</button></div>${ACCOUNT_ERROR?`<p class="acctErr" role="alert">${esc(ACCOUNT_ERROR)}</p>`:''}`:'';
  panel.innerHTML=`<div class="acctHead"><span>You</span><button type="button" class="alertCenterClose" onclick="toggleAccountMenu(false)" aria-label="Close your account">&times;</button></div>`
    +`<div class="acctBody"><section class="acctSec">${who}${err}</section>`
    +`<section class="acctSec"><button type="button" class="acctLink" onclick="acctGo(()=>openMyProfile())"><b>Your profile <span class="betaTag" title="Accounts are in beta testing">Beta</span></b><small>Name, avatar, badges and showcases</small><span aria-hidden="true">→</span></button><button type="button" class="acctLink" onclick="acctGo(()=>setView('players'))"><b>Fans</b><small>Every Matchday fan</small><span aria-hidden="true">→</span></button><button type="button" class="acctLink" onclick="acctGo(()=>openRecovery())"><b>Recovery code</b><small>Save your profile, or restore it here</small><span aria-hidden="true">→</span></button></section>`
    +`<section class="acctSec"><h3>Your teams</h3><div class="favChips">${chips}</div>${picker}</section>`
    +`<section class="acctSec"><h3>Play</h3>${play}</section>`
    +`<section class="acctSec"><h3>Settings</h3><label class="profSwitch acctSwitch"><span><b>Censor swearing</b><small>Stars out swearing in Talk and the Lounge. Slurs and hate are always blocked.</small></span><input type="checkbox"${SETTINGS.censor===false?'':' checked'} onchange="setCensor(this.checked)"><i aria-hidden="true"></i></label>${quiet}</section></div>`;
}
function setCensor(on){SETTINGS.censor=!!on;saveSettings();if(VIEW==='talk'&&typeof renderTalk==='function')renderTalk(true);window.MatchdayLounge?.censor()}
function toggleAccountMenu(force){
  const panel=$('#acctPanel'),btn=$('#acctBtn');if(!panel)return;
  const open=force===undefined?panel.hidden:!!force;
  if(open&&typeof toggleAlertCenter==='function'&&!$('#alertCenter')?.hidden)toggleAlertCenter(false);
  if(open)renderAccountMenu();
  panel.hidden=!open;
  if(btn){btn.setAttribute('aria-expanded',String(open));btn.setAttribute('aria-label',open?'Close your account':'Open your account')}
  if(open)panel.querySelector('.alertCenterClose')?.focus();
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#acctPanel')?.hidden){toggleAccountMenu(false);$('#acctBtn')?.focus()}});
document.addEventListener('click',e=>{const p=$('#acctPanel');if(p&&!p.hidden&&!e.target.closest('#acctPanel,#acctBtn,.acctOpen'))toggleAccountMenu(false)});
// ---- Community identity: assigned names, never free text -----------------
// A free-text handle on a shared public board is an open door for offensive
// or trolling names. Rather than moderate input, there's no input at all --
// everyone is assigned a made-up football or basketball name, redrawn from the
// same pool as often as they like ("new name"). Never real people
// (2026-12-16): a stranger's picks must not read as an athlete's own.
// Keep in step with FOOTBALL_HANDLES / BASKETBALL_HANDLES in
// api/_accounts.js: the server takes only names from its own list.
const US_SPORT_NAME_POOL={
  ncaaf:['Blitz Hound','Red Zone Rover','Hail Mary','Fourth and Long','Two Minute Drill','Goal Line Stand',
    'Option Pitch','Wishbone','Flea Flicker','Onside Kick','Coffin Corner','Fair Catch',
    'Play Action','Quarterback Sneak','Hook and Ladder','Victory Formation','Wildcat Snap','Shotgun Snap',
    'Pocket Passer','Chain Gang','Gridiron Ghost','Tailgate Captain','Fight Song','Saturday Lights',
    'Homecoming King','Student Section','Marching Band','Stadium Echo','Crossbar Kick','Bowl Season',
    'Rivalry Week','Trick Play'],
  ncaam:['Press Break','Bank Shot','Buzzer Beater','Fast Break','Alley Oop','Sixth Man',
    'Shot Clock','Bounce Pass','Box Out','Pick and Roll','Backdoor Cut','Zone Defense',
    'Corner Three','Free Throw','Fadeaway','Floater','Jump Ball','Tip Off',
    'Nothing But Net','Swish','Glass Cleaner','Pep Band','Bench Mob','Court Storm',
    'Overtime','Half Court Heave','Triple Double','Post Up','Euro Step','Charge Taken',
    'Rim Runner','Bracket Watcher'],
};
const GENERAL_NAME_POOL=[].concat(...Object.values(US_SPORT_NAME_POOL));
function _handlePool(){
  const sportKey=String(DATA?.comp_key||'').toLowerCase();
  return US_SPORT_NAME_POOL[sportKey]||GENERAL_NAME_POOL;
}
function _drawHandle(exclude){
  const pool=_handlePool();
  const options=exclude?pool.filter(n=>n!==exclude):pool;
  const name=(options.length?options:GENERAL_NAME_POOL)[Math.floor(Math.random()*(options.length||GENERAL_NAME_POOL.length))]||'Anonymous Player';
  const tag=1+Math.floor(Math.random()*99); // jersey-style number; tells apart two users with the same player
  return `${name} #${tag}`;
}
function assignHandle(){
  const h=_drawHandle();
  try{localStorage.setItem('matchday.handle',h);localStorage.setItem('matchday.handleAssigned','1');localStorage.setItem('matchday.handleReshuffled','0')}catch(e){}
  return h;
}
function canReshuffleHandle(){
  if(ACCOUNT.signedIn)return ACCOUNT.canReshuffle; // the account, not the browser, owns the name
  return true;
}
async function reshuffleHandle(){
  if(!canReshuffleHandle())return;
  if(ACCOUNT.signedIn){
    const d=await lbPost('reshuffle',{});
    if(d&&d.ok)applyAccount({signedIn:true,handle:d.handle,canReshuffle:d.canReshuffle!==false});
    renderCommunity();return;
  }
  const base=myHandle().replace(/\s#\d+$/,'');
  const h=_drawHandle(base);
  try{localStorage.setItem('matchday.handle',h);localStorage.setItem('matchday.handleReshuffled','1')}catch(e){}
  renderCommunity();
  // The board renames the guest right away, not only at their next pick.
  COMM_SYNCED=Date.now();pushScore().then(()=>{COMM_FETCHED='';COMM_FRESH=true;renderCommunity()}).catch(()=>{});
}
function ensureHandle(){
  if(ACCOUNT.signedIn)return; // server-assigned, and it outranks anything local
  try{
    const assigned=localStorage.getItem('matchday.handleAssigned')==='1';
    const collegeName=GENERAL_NAME_POOL.some(name=>myHandle().startsWith(name+' #'));
    if(!myHandle()||!assigned||!collegeName)assignHandle(); // older names (pro or real college athletes) are replaced without losing device picks
    else{ // four-digit tags (#6669) become jersey numbers, same formula as the server
      const m=myHandle().match(/^(.*) #(\d+)$/);
      if(m&&Number(m[2])>99){const h=`${m[1]} #${1+(Number(m[2])%99)}`;localStorage.setItem('matchday.handle',h);}
    }
  }catch(e){}
}
// A guest sends the name the page shows, so the board shows the same one.
function guestHandle(){if(ACCOUNT.signedIn)return undefined;ensureHandle();return myHandle()||undefined}
async function pushScore(){ // server grades only picks it locked before kickoff
  const d=await lbPost('sync',{deviceId:deviceId(),handle:guestHandle()});
  if(d&&d.ok)applyAccount(d);
}
async function fetchLeaderboard(period){
  if(!LEADERBOARD_URL)return null;
  try{const r=await fetch(LEADERBOARD_URL+'?action=leaderboard&period='+(period||'all'));const d=await r.json();return d.ok?d.board:null;}catch(e){return null;}
}
function lbPeriod(){try{return localStorage.getItem('matchday.lbPeriod')||'all'}catch(e){return 'all'}}
function setLbPeriod(p){try{localStorage.setItem('matchday.lbPeriod',p)}catch(e){};if(typeof COMM_BOARD!=='undefined'){COMM_BOARD=null;COMM_FETCHED=''}renderCommunity();}
function btmLoad(){try{return JSON.parse(localStorage.getItem('matchday.btm')||'{}')}catch(e){return {}}}
function btmSave(o){if(VIEW!=='home'&&typeof expireViews==='function')expireViews('home');try{localStorage.setItem('matchday.btm',JSON.stringify(o))}catch(e){}}
function communityScope(){return String(DATA?.comp_key||'').toUpperCase();}
function btmScoped(db){const scope=communityScope();if(!scope)return db;
  const picks={};Object.entries(db.picks||{}).forEach(([id,p])=>{if(String(p.comp||'NCAAF').toUpperCase()===scope)picks[id]=p;});
  return {...db,picks};}
// Football's bowls and playoff open as soon as they are scheduled: the
// postseason is one slate spread over a month, and a 7-day window left only
// Army-Navy open while 37 bowl and CFP games sat on the Games page (2026-12-06).
function isFootballPostseason(m,kickoff){const sport=String(m?._comp||DATA?.comp_key||currentSportKey()).toLowerCase();const month=new Date(kickoff).getUTCMonth();return sport==='ncaaf'&&(month===11||month===0)}
function isCommunityPickOpen(m){const kickoff=kickMs(m),now=Date.now();return m?.status==='UPCOMING'&&kickoff>now&&(kickoff-now<=7*864e5||isFootballPostseason(m,kickoff))&&!isStaleUpcoming(m)}
/* Resolves true only once the server has stored the pick. A failed lock used
   to be dropped silently: submitting five picks fired five requests at once,
   and only the one the server happened to accept ever reached Recent activity
   or the leaderboard. One retry covers a cold start or a momentary 429/500. */
async function lockGlobalPick(matchId,pick,comp){
  const body={deviceId:deviceId(),handle:guestHandle(),matchId:String(matchId),pick,comp:String(comp||'').toLowerCase()};
  for(let attempt=0;attempt<2;attempt++){
    if(attempt)await new Promise(r=>setTimeout(r,1500));
    const d=await lbPost('pick',body);
    if(d&&d.ok){applyAccount(d);return true}
    // A closed window or a rejected pick will not change on retry.
    if(d&&/window closed|invalid pick/.test(String(d.error||'')))return false;
  }
  return false;
}
function submitPick(matchId,pick,render=true,lock=true){
  ensureHandle();
  const db=btmLoad();db.picks=db.picks||{};
  // One pick per match. It can be changed until kickoff, then it is locked.
  const m=(DATA.matches||[]).find(x=>String(x.id)===String(matchId));if(!m)return false;
  if(db.picks[matchId]&&(db.picks[matchId].pick===pick||db.picks[matchId].result))return false;
  // A feed can still say UPCOMING after the clock has passed kickoff. The
  // timestamp is therefore a second, mandatory lock check.
  if(!isCommunityPickOpen(m))return false;
  const read=typeof engineReadFor==='function'?engineReadFor(m):m.engine_pick;
  db.picks[matchId]={pick,ts:Date.now(),
    home:m.home.name,away:m.away.name,code:{h:m.home.code,a:m.away.code},
    comp:m._comp||DATA.comp_key||'',
    modelPick:read?.pick||null,
    marketPick:(()=>{const x=(m.markets||{})['1x2'];if(!x||x.home_pct==null)return null;const tr={h:x.home_pct,d:x.draw_pct,a:x.away_pct};return Object.keys(tr).reduce((a,b)=>tr[b]>tr[a]?b:a)})()};
  btmSave(db);if(render)renderCommunity();if(lock)lockGlobalPick(matchId,pick,db.picks[matchId].comp);return true;
}
/* Stale-page check. GitHub Pages lets a browser keep index.html for ten
   minutes, so right after a deploy a visitor -- or the owner checking a fix
   (2026-11-20: a fixed Your team board still showed the old cards) -- keeps
   running the previous build. The deployed page names its commit in
   <meta name="matchday-build-sha">. On load, and when the tab comes back after
   five minutes hidden, a fresh copy is compared with it and the page reloads
   once when a newer build is live. Locally the tag still reads __BUILD__ and
   nothing runs. Without sessionStorage there is no reload loop guard, so it
   does nothing at all. */
(function(){
  const mine=document.querySelector('meta[name="matchday-build-sha"]')?.content||'';
  if(!/^[0-9a-f]{6,40}$/.test(mine))return;
  let store=null;try{store=window.sessionStorage;store.getItem('mdReloadedFor')}catch(e){return}
  let hiddenAt=0,busy=false;
  async function checkBuild(){
    if(busy)return;busy=true;
    try{
      const r=await fetch('/index.html?build-check='+Date.now(),{cache:'no-store'});
      if(!r.ok)return;
      const live=(/name="matchday-build-sha" content="([0-9a-f]{6,40})"/.exec(await r.text())||[])[1];
      // One reload per build: if the CDN is still catching up, wait for it.
      if(!live||live===mine||store.getItem('mdReloadedFor')===live)return;
      store.setItem('mdReloadedFor',live);
      location.reload();
    }catch(e){}finally{busy=false}
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){hiddenAt=Date.now();return}
    if(hiddenAt&&Date.now()-hiddenAt>5*60000)checkBuild();
  });
  if(document.readyState==='complete')setTimeout(checkBuild,1500);
  else window.addEventListener('load',()=>setTimeout(checkBuild,1500),{once:true});
})();
/* The page scrolls inside <main>, not the window, so a scroll aimed anywhere
   else went nowhere: the wheel over the sidebar or the top bar did nothing,
   and after a sidebar click Page Down, the arrows and space did nothing
   either, because focus stayed on the sidebar button (2026-12-05: "sometimes
   the up and down scroll doesn't work"). Both are passed on to the page here,
   unless an overlay is open or something under the pointer scrolls itself. */
(function(){
  if(typeof document==='undefined')return;
  const page=()=>document.querySelector('main.content');
  const covered=()=>['modalOpen','tourOpen','welcomeOpen','navSheetOpen'].some(c=>document.body.classList.contains(c));
  function scrollsItself(el,dy){
    for(let n=el;n&&n!==document.body&&n!==document.documentElement;n=n.parentElement){
      const s=getComputedStyle(n);
      if(/(auto|scroll)/.test(s.overflowY)&&n.scrollHeight>n.clientHeight+1&&(dy>0?n.scrollTop+n.clientHeight<n.scrollHeight-1:n.scrollTop>0))return true;
    }
    return false;
  }
  document.addEventListener('wheel',e=>{
    const m=page();if(!m||e.defaultPrevented||e.ctrlKey||covered())return;
    const t=e.target instanceof Element?e.target:null;
    if(!t||m.contains(t)||t.closest('.matchModal,dialog,[role="dialog"]'))return;
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    const dy=e.deltaMode===1?e.deltaY*16:e.deltaMode===2?e.deltaY*m.clientHeight:e.deltaY;
    if(!dy||scrollsItself(t,dy))return;
    m.scrollBy({top:dy,left:0});
  },{passive:true});
  document.addEventListener('keydown',e=>{
    const m=page();if(!m||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||covered())return;
    const a=document.activeElement,onBody=!a||a===document.body;
    // Only when focus sits outside the page: on the body, or on a sidebar or
    // top-bar control. Inside the page the browser already does this.
    if(!onBody&&!a.closest('.sidebar,.livestrip'))return;
    if(!onBody&&a.matches('input,textarea,select,[contenteditable],[role="tab"],[role="slider"],[role="listbox"],[role="menu"],[role="menuitem"]'))return;
    const screen=m.clientHeight*0.9;
    const keys={PageDown:screen,PageUp:-screen,ArrowDown:48,ArrowUp:-48,Home:-m.scrollHeight,End:m.scrollHeight};
    // Space presses a focused button, so it scrolls only from the body.
    const step=e.key in keys?keys[e.key]:(e.key===' '&&onBody?(e.shiftKey?-screen:screen):null);
    if(step==null)return;
    e.preventDefault();m.scrollBy({top:step,left:0});
  });
})();
