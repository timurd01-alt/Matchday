// Player profiles and the Community tab (Build 1211N).
//
// A profile is a player's own page: a chosen name, an avatar and frame, a
// backdrop, a level that grows with play, earned badges and up to three
// showcases they arrange. Community lists every player who has one.
//
// The name is the only thing a player types; api/_names.js screens it. Every
// other choice comes from the lists below, which match api/_profiles.js
// (tests/test_profiles.py keeps the two in step). Nothing here is ever drawn
// without esc().

const PROFILE_AVATARS={
  'mono-lime':{label:'Lime',kind:'mono'},'mono-sky':{label:'Sky',kind:'mono'},'mono-coral':{label:'Coral',kind:'mono'},
  'mono-violet':{label:'Violet',kind:'mono'},'mono-gold':{label:'Gold',kind:'mono'},'mono-mint':{label:'Mint',kind:'mono'},
  'team':{label:'Your team',kind:'team'},
  'icon-football':{label:'Football',kind:'icon'},'icon-basketball':{label:'Basketball',kind:'icon'},'icon-trophy':{label:'Trophy',kind:'icon'},
  'icon-flame':{label:'Flame',kind:'icon'},'icon-crown':{label:'Crown',kind:'icon'},'icon-star':{label:'Star',kind:'icon'},
  'icon-whistle':{label:'Whistle',kind:'icon'},'icon-megaphone':{label:'Megaphone',kind:'icon'},'icon-chart':{label:'Chart',kind:'icon'},
  'photo':{label:'Your picture',kind:'photo'},
};
// The art avatars offered in the picker; "Your picture" has its own field.
const PROFILE_ART_AVATARS=Object.fromEntries(Object.entries(PROFILE_AVATARS).filter(([id])=>id!=='photo'));
const PROFILE_FRAMES={none:'No frame',lime:'Lime',gold:'Gold',ice:'Ice',ember:'Ember',neon:'Neon',pixel:'Pixel',
  silver:'Silver',bronze:'Bronze',carbon:'Carbon',ruby:'Ruby',emerald:'Emerald',holo:'Holo',
  football:'Football',basketball:'Basketball',crest:'Crest',ticket:'Ticket',goalposts:'Goalposts',backboard:'Backboard',jumbotron:'Jumbotron',stadium:'Stadium',laurel:'Laurel',ring:'Championship Ring'};
// Borders with a shape of their own (Build 1229V): the picture is cut to fit and
// the art in assets/extras goes over it. profile.css holds each cut.
const PROFILE_SHAPED=new Set(['football','basketball','crest','ticket','goalposts','backboard','jumbotron','stadium','laurel','ring']);
const PROFILE_BOXY=new Set(['ticket','goalposts','backboard','jumbotron']);
// Extras on the fan card (Build 1229V), all earned. Same lists as AURAS
// and INKS in api/_profiles.js.
const PROFILE_AURAS={none:'No glow',team:'Team Aura',pulse:'Crowd Pulse',stardust:'Stardust',comet:'Comet',lightning:'Lightning',fire:'On Fire'};
const PROFILE_INKS={none:'Plain',stitched:'Stitched',neon:'Neon Sign',chrome:'Chrome',ice:'Ice Cold',fire:'On Fire',foil:'Gold Foil'};
// The neon frame's glow colour is the player's pick; lime is plain 'neon',
// the rest are stored as 'neon-<colour>'. Must match NEON_COLORS on the server.
const PROFILE_NEON_COLORS={lime:'Lime',sky:'Sky',coral:'Coral',violet:'Violet',gold:'Gold',mint:'Mint',rainbow:'Rainbow',
  orange:'Orange',pink:'Pink',crimson:'Crimson',teal:'Teal',white:'White'};
// Rewards (Build 1216ZO): same table and rule as UNLOCKS in api/_profiles.js,
// which is the one that counts. Anything not listed is free.
const PROFILE_RATE_MIN=25;
const PROFILE_UNLOCKS={'frame:silver':{level:1},'frame:bronze':{level:2},'frame:carbon':{level:5},'frame:ruby':{level:12},'frame:emerald':{level:19},'frame:holo':{rate:60},
  'glow:orange':{level:1},'glow:pink':{level:2},'glow:crimson':{level:5},'glow:teal':{level:10},'glow:white':{rate:60},'glow:rainbow':{level:70,rate:65,picks:100},
  'frame:ember':{level:4},'frame:pixel':{level:7},'glow:violet':{level:4},'glow:gold':{level:7},'backdrop:dusk':{level:5},'backdrop:frost':{level:10},'backdrop:sunset':{rate:55},
  'backdrop:fiftyyard':{sport:{ncaaf:25}},'backdrop:centercourt':{sport:{ncaam:25}},'backdrop:topspin':{both:10},
  'backdrop:flowstate':{badges:6},'backdrop:finallap':{days:30},'backdrop:netripple':{bracket:true},'backdrop:redstitch':{streak:10},
  'backdrop:varsity':{level:2},'backdrop:alpine':{level:4},'backdrop:rafters':{level:7},
  'backdrop:lotnine':{days:90,sport:{ncaaf:100}},'backdrop:pregame':{badges:12,sport:{ncaam:100}},'backdrop:runout':{streak:12,sport:{ncaaf:150}},'backdrop:raincheck':{streak:12,sport:{ncaam:150}},'backdrop:flyover':{badges:14,sport:{ncaaf:250}},'backdrop:grudge':{both:200,streak:15},
  'backdrop:quad':{days:60,sport:{ncaaf:75}},'backdrop:oldgym':{days:60,sport:{ncaam:75}},'backdrop:snowbowl':{streak:10,sport:{ncaaf:150}},'backdrop:roadtrip':{badges:10,both:75},'backdrop:aurora':{rate:60,picks:250},'backdrop:bracketnight':{streak:15,sport:{ncaam:250}},
  'frame:football':{sport:{ncaaf:75}},'frame:basketball':{sport:{ncaam:75}},'frame:crest':{level:10},'frame:ticket':{level:12},'frame:goalposts':{sport:{ncaaf:150}},'frame:backboard':{sport:{ncaam:150}},'frame:jumbotron':{both:100},'frame:stadium':{level:25},'frame:laurel':{rate:60,picks:150},'frame:ring':{both:250,rate:60,streak:15},
  'aura:team':{level:8},'aura:pulse':{badge:'rally-cry'},'aura:stardust':{level:20},'aura:comet':{streak:14},'aura:lightning':{rate:60,picks:200},'aura:fire':{streak:18},
  'ink:stitched':{level:10},'ink:neon':{badge:'halftime-show'},'ink:chrome':{level:18},'ink:ice':{rate:60,picks:100},'ink:fire':{streak:16},'ink:foil':{rate:65,picks:150}};
// How rare the hardest backdrops are.
const PROFILE_RARITY={lotnine:'Rare',pregame:'Rare',runout:'Epic',raincheck:'Epic',flyover:'Legendary',grudge:'Legendary',
  quad:'Rare',oldgym:'Rare',snowbowl:'Epic',roadtrip:'Epic',aurora:'Legendary',bracketnight:'Legendary'};
// Short label of what still has to happen, or '' when the item is open. What
// the player already wears stays open.
function profileLock(key){
  const rule=PROFILE_UNLOCKS[key];if(!rule)return '';
  const own=PROFILE_ME||{},worn=key==='backdrop:'+(own.backdrop||'')||['aura','ink'].some(k=>key===k+':'+(own[k]||'none'))||key===(/^neon-/.test(own.frame||'')?'glow:'+String(own.frame).slice(5):'frame:'+(own.frame||''));
  if(worn)return '';
  const st=own.stats||{},level=Number(st.level?.level)||0,g=Number(st.graded)||0,h=Number(st.hits)||0;
  if(rule.level&&level<rule.level)return `Level ${rule.level}`;
  if(rule.picks&&g<rule.picks)return `${rule.picks} picks`;
  if(rule.rate&&(g<PROFILE_RATE_MIN||h*100/g<rule.rate))return `${rule.rate}% right`;
  if(rule.hits&&h<rule.hits)return `${rule.hits} right`;
  if(rule.badge&&!(st.badges||[]).includes(rule.badge))return `${PROFILE_BADGES[rule.badge]?.name||'A'} badge`;
  const sg=k=>Number(st.bySport?.[k]?.graded)||0,SN={ncaaf:'football',ncaam:'hoops'};
  for(const [k,n] of Object.entries(rule.sport||{}))if(sg(k)<n)return `${n} ${SN[k]} picks`;
  if(rule.both&&(sg('ncaaf')<rule.both||sg('ncaam')<rule.both))return `${rule.both} in each sport`;
  if(rule.streak&&(Number(st.bestRun)||0)<rule.streak)return `${rule.streak} in a row`;
  if(rule.badges&&(st.badges||[]).length<rule.badges)return `${rule.badges} badges`;
  if(rule.days&&Date.now()-(Number(st.createdAt)||Date.now())<rule.days*86400000)return `${rule.days} days`;
  if(rule.bracket&&!st.bracket?.locked)return 'Lock a bracket';
  return '';
}
// Every condition of an unlock with where the player stands, for the preview.
function profileUnlockSteps(key){
  const r=PROFILE_UNLOCKS[key]||{},st=PROFILE_ME?.stats||{},n=v=>Number(v)||0,g=n(st.graded),sg=k=>n(st.bySport?.[k]?.graded),steps=[];
  const add=(label,have,need,unit='')=>steps.push({label,have:Math.min(have,need),need,unit,done:have>=need});
  if(r.level)add('Level',n(st.level?.level),r.level);
  if(r.picks)add('Graded picks',g,r.picks);
  if(r.hits)add('Picks right',n(st.hits),r.hits);
  if(r.badge)add(`${PROFILE_BADGES[r.badge]?.name||''} badge`,(st.badges||[]).includes(r.badge)?1:0,1);
  if(r.rate){if(!r.picks)add('Graded picks',g,PROFILE_RATE_MIN);add('Picks right',g?Math.floor(n(st.hits)*100/g):0,r.rate,'%')}
  if(r.sport?.ncaaf||r.both)add('Football picks graded',sg('ncaaf'),r.sport?.ncaaf||r.both);
  if(r.sport?.ncaam||r.both)add('Basketball picks graded',sg('ncaam'),r.sport?.ncaam||r.both);
  if(r.streak)add('Best run of right picks',n(st.bestRun),r.streak);
  if(r.badges)add('Trophies',(st.badges||[]).length,r.badges);
  if(r.days)add('Days as a member',Math.max(0,Math.floor((Date.now()-(n(st.createdAt)||Date.now()))/86400000)),r.days);
  if(r.bracket)add('Bracket locked in',st.bracket?.locked?1:0,1);
  return steps;
}
function profileLockTip(key){const r=PROFILE_UNLOCKS[key]||{};return [r.level?`reach level ${r.level}`:'',r.picks?`have ${r.picks} graded picks`:'',...Object.entries(r.sport||{}).map(([k,n])=>`have ${n} graded ${k==='ncaaf'?'football':'basketball'} picks`),r.both?`have ${r.both} graded picks in each sport`:'',r.streak?`get ${r.streak} picks right in a row`:'',r.badges?`earn ${r.badges} badges`:'',r.hits?`get ${r.hits} picks right`:'',r.badge?`earn the ${PROFILE_BADGES[r.badge]?.name||''} badge`:'',r.days?`be a member for ${r.days} days`:'',r.bracket?'lock in a bracket':'',r.rate?`get ${r.rate}% of your picks right (at least ${PROFILE_RATE_MIN} graded)`:''].filter(Boolean).join(' and ').replace(/^./,c=>c.toUpperCase())+' to unlock'}
// Team colours for art that takes them; the site's own without a team.
function profileTeamVars(team){
  const c=team&&typeof teamColors==='function'?teamColors(team):null;
  return `--t1:${esc(c?.bg||'#2c381c')};--t2:${esc(c?.fg||'#b4d62c')}`;
}
const PROFILE_STAR='M0-10 2.4-3.2 9.5-3.1 3.8 1.2 5.9 8.1 0 4 -5.9 8.1 -3.8 1.2 -9.5-3.1 -2.4-3.2Z';
const PROFILE_CREST=['<svg class="profArtSvg" viewBox="0 0 100 100"><path d="M50-6Q72 6 97 6V52C97 82 73 98 50 108 27 98 3 82 3 52V6Q28 6 50-6Z" fill="var(--t1)" stroke="#0a0d12" stroke-width="1.5"/><path transform="translate(2.75 2.75) scale(.945)" d="M50-6Q72 6 97 6V52C97 82 73 98 50 108 27 98 3 82 3 52V6Q28 6 50-6Z" fill="none" stroke="var(--t2)" stroke-width="2.2"/></svg>',
  `<svg class="profArtSvg top" viewBox="0 0 100 100"><path d="M-6 84L10 78H90L106 84 99 91 106 98H88L84 100H16L12 98H-6L1 91Z" fill="var(--t2)" stroke="#0a0d12" stroke-width="1.4" stroke-linejoin="round"/><g fill="var(--t1)">${[[50,.7],[33,.46],[67,.46],[20,.3],[80,.3]].map(([x,s])=>`<path transform="translate(${x} 89) scale(${s})" d="${PROFILE_STAR}"/>`).join('')}</g></svg>`];
function profileFrameParts(frame){
  const m=/^neon-([a-z]+)$/.exec(String(frame||''));
  if(m&&PROFILE_NEON_COLORS[m[1]]&&m[1]!=='lime')return {base:'neon',color:m[1]};
  return {base:PROFILE_FRAMES[frame]?frame:'none',color:'lime'};
}
const PROFILE_BACKDROPS={terminal:'Terminal',night:'Night game',dusk:'Dusk city',gridiron:'Gridiron',hardwood:'Hardwood',frost:'Frost bowl',sunset:'Sunset Bowl',playbook:'Playbook',varsity:'Varsity',alpine:'Alpine Kickoff',rafters:'Rafters',fiftyyard:'Fifty Yard',centercourt:'Center Court',finallap:'Final Lap',flowstate:'Flow State',netripple:'Net Ripple',redstitch:'Red Stitch',topspin:'Topspin',team:'Team colors',
  lotnine:'Lot Nine',pregame:'Before Tipoff',runout:'Run Out',raincheck:'Rain Delay',flyover:'Flyover',grudge:'Rivalry Week',
  quad:'Fall Quad',snowbowl:'Snow Bowl',oldgym:'Old Gym',aurora:'Northern Lights',roadtrip:'Road Trip',bracketnight:'Bracket Night'};
const PROFILE_TAGLINES={none:'',chalk:'Chalk eater',upsets:'Upset hunter',vibes:'Here for the vibes',fade:'Fading the model',
  ride:'Riding with the model',bracket:'Bracket brain',hoops:'Hoops head',saturday:'Saturday lifer',numbers:'Numbers first',
  homer:'Proud homer',lurker:'Lurking the board',rookie:'Rookie season',closer:'Late-week closer'};
// Hometown (Build 1216X): a country and, in the US, a state, from lists only.
// Keep in step with COUNTRIES / US_STATES in api/_profiles.js.
const PROFILE_COUNTRIES="AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const PROFILE_US_STATES={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'};
let PROFILE_REGION_NAMES=null;
function profileCountryName(code){
  if(!code)return '';
  try{PROFILE_REGION_NAMES=PROFILE_REGION_NAMES||new Intl.DisplayNames(['en'],{type:'region'});return PROFILE_REGION_NAMES.of(code)||code}catch(e){return code}
}
function profileHometown(p){
  const c=p?.homeCountry||'';if(!c)return '';
  const state=c==='US'&&PROFILE_US_STATES[p.homeRegion]||'';
  return state?`${state}, ${c==='US'?'USA':profileCountryName(c)}`:profileCountryName(c);
}
function profileCountryOptions(){
  if(!profileCountryOptions.list)profileCountryOptions.list=PROFILE_COUNTRIES.map(c=>[c,profileCountryName(c)]).sort((a,b)=>a[1].localeCompare(b[1]));
  return profileCountryOptions.list;
}
function profileEditHome(country,region){
  if(!PROFILE_EDIT)return;
  PROFILE_EDIT.homeCountry=country||'';
  PROFILE_EDIT.homeRegion=country==='US'?(region||''):'';
  if(PROFILE_EDIT_ERR?.field==='home')PROFILE_EDIT_ERR=null;
  renderProfile(true);
}
const PROFILE_SHOWCASES={record:'Pick record',form:'Recent form',badges:'Trophy case',bracket:'CFP bracket',team:'Favorite team',top5:'My top 5',potw:'Pinned pick',calls:'Best pick and worst miss',
  next:'Your next game',dna:'Fan DNA',diary:'Season diary',rivalry:'Rivalry',memories:"Games I'll never forget",scout:'Scouting report',career:'Career',ring:'Ring of Honor',debates:'In Talk',follows:'Teams I follow'};
// Build 1215G: showcases (every one can be on since 1216Z), one tagline (a row of them squeezed the card), a top five. Must match
// SHOWCASE_MAX, TAGLINE_MAX and TOP_TEAMS_MAX in api/_profiles.js.
const PROFILE_SHOWCASE_MAX=18,PROFILE_TAGLINE_MAX=1,PROFILE_TOP_MAX=5,PROFILE_MEMORIES_MAX=3;
// The fan card (Build 1217J): showcases that open as a player climbs, and the
// level at which the card turns foil. Same as SHOWCASE_LEVELS and FOIL_LEVEL
// in api/_profiles.js, which decides what is shown.
const PROFILE_SHOWCASE_LEVELS={rivalry:70,memories:90,scout:140,career:160,ring:330};
const PROFILE_FOIL_LEVEL=260,PROFILE_FAN_SINCE_MIN=1930;
function profileShowcaseLock(id,level){const need=PROFILE_SHOWCASE_LEVELS[id]||0;return (Number(level)||0)>=need?0:need}
// Short showcases sit two to a row, so the main column has no half-empty
// cards. My top 5 is a full-width row of its own.
// Fixed parts of the fan card layout; never in the extras list.
const PROFILE_CORE_CASES=new Set(['next','potw','dna','diary','record','form','badges']);
const PROFILE_SMALL_CASES=new Set(['form','bracket','team','potw','rivalry','memories','scout','career','debates','follows']);
function profileTaglineList(p){
  const list=Array.isArray(p?.taglines)?p.taglines:[p?.tagline];
  return list.filter(id=>id&&id!=='none'&&PROFILE_TAGLINES[id]).slice(0,PROFILE_TAGLINE_MAX);
}
// The badge set (Build 1215F): art from the owner's Codex catalogue, rules
// on the server (badgesFor in api/_profiles.js). Order is the badge case's.
const PROFILE_BADGES={
  'welcome':{name:'Welcome',desc:'Joined Matchday'},
  'under-center':{name:'Under Center',desc:'First locked pick'},
  'move-the-chains':{name:'Move the Chains',desc:'10 graded picks',steps:[10,50,100],unit:'graded picks'},
  'pick-six':{name:'Pick Six',desc:'6 right in a row'},
  'full-court':{name:'Full Court',desc:'Graded picks in both sports'},
  'split-the-posts':{name:'Split the Posts',desc:'Football: 60% or better over 20+ graded'},
  'above-the-rim':{name:'Above the Rim',desc:'Basketball: 60% or better over 20+ graded'},
  'ground-game':{name:'Ground Game',desc:'Football picks graded in 6 weeks of a season'},
  'lace-up':{name:'Lace Up',desc:'Basketball picks graded in 6 weeks of a season'},
  'final-whistle':{name:'Final Whistle',desc:'A graded pick on a bowl, playoff or March game'},
  'under-the-lights':{name:'Under the Lights',desc:'5 right on 7 p.m. ET or later starts'},
  'nothing-but-net':{name:'Nothing but Net',desc:'A perfect basketball day, 4 or more picks'},
  'number-one':{name:'Number One',desc:'Joined in the founding season'},
  'school-pride':{name:'School Pride',desc:'5 graded picks on your favorite team'},
  'home-turf':{name:'Home Turf',desc:"10 of your team's games picked in a season"},
  'flag-on-the-play':{name:'Flag on the Play',desc:'Right picking against your own team'},
  'play-caller':{name:'Play Caller',desc:'Entered the CFP bracket challenge'},
  'championship':{name:'Championship',desc:'Called the national champion'},
  'on-the-air':{name:'On the Air',desc:'Talk: 3 fans marked your takes Fair point or Learned something'},
  'head-coach':{name:'Head Coach',desc:"Talk: your take changed a fan's mind"},
  'rally-cry':{name:'Rally Cry',desc:'Talk: 5 other fans answered a debate you started'},
  'sixth-man':{name:'Sixth Man',desc:'Lounge: swapped high fives with 3 fans in a day'},
  'halftime-show':{name:'Halftime Show',desc:'Lounge: finished a trivia round with 2 other fans'},
};
const PROFILE_BADGE_MAX=12;
const LEVEL_MARKS=['','I','II','III'];
function profileBadgeImg(id,alt=''){return `<img src="assets/badges/${esc(id)}.webp" alt="${esc(alt)}" width="128" height="128" loading="lazy" decoding="async">`}
// A levelled badge says what its earned level took and what the next one
// needs: "10, 50 and 100 graded picks" read as if 100 were required (owner,
// 2026-12-16).
function profileBadgeDesc(id,st,on){
  const b=PROFILE_BADGES[id];if(!b?.steps)return b?.desc||'';
  const lvl=on?(st?.badgeLevels?.[id]||1):0,got=b.steps[lvl-1],next=b.steps[lvl];
  if(!on)return `${b.steps[0]} ${b.unit}`;
  return `${got} ${b.unit}`+(next?` · next at ${next}`:' · top level');
}
function profileBadgeName(id,st){const lvl=st?.badgeLevels?.[id];return PROFILE_BADGES[id].name+(lvl?` ${LEVEL_MARKS[lvl]||lvl}`:'')}
const PROFILE_ICON_PATHS={
  'icon-football':'<ellipse cx="12" cy="12" rx="9" ry="5.6" transform="rotate(-35 12 12)"/><path d="M9 15l6-6M10.5 11.5l2 2M12 10l2 2M9 13l2 2"/>',
  'icon-basketball':'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8"/>',
  'icon-trophy':'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>',
  'icon-flame':'<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.4-3.8 2.4-5 .3 1.6 1 2.4 1.9 2.8C11 8 11.2 5.4 12 3z"/>',
  'icon-crown':'<path d="M4 8l4 3.5L12 5l4 6.5L20 8l-1.6 10H5.6zM5.6 18h12.8"/>',
  'icon-star':'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/>',
  'icon-whistle':'<circle cx="9" cy="14" r="5"/><path d="M12.5 10.5L20 6v4l-5 2.5M9 14h.01"/>',
  'icon-megaphone':'<path d="M4 10v4h3l7 4V6L7 10zM17 9.5a3 3 0 0 1 0 5M7 14l1.5 5h2.5l-1-5"/>',
  'icon-chart':'<path d="M4 20h16M7 16v-4M11 16V8M15 16v-6M19 16V5"/>',
};
function profileIconSVG(id,cls=''){
  const d=PROFILE_ICON_PATHS[id]||PROFILE_ICON_PATHS['icon-star'];
  return `<svg class="${esc(cls)}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
}

// ---- State -----------------------------------------------------------------
let PROFILE_PID='';            // the profile being viewed; '' means your own
let PROFILE_ME=null;           // your own profile, once loaded
let PROFILE_SHOWN=null;        // the profile on screen
let PROFILE_LOADING='';        // pid (or 'me') of a fetch in flight
let PROFILE_FAILED='',PROFILE_FAIL_REASON='';
let PROFILE_EDIT=null;         // a draft while editing
let PROFILE_EDIT_ERR=null;     // {field,error}
let PROFILE_SAVING=false;
let PLAYERS=null,PLAYERS_FAILED=false,PLAYERS_AT=0,PLAYERS_QUERY='',PLAYERS_SORT='season';
let PROFILE_CFP_FIELD=null;
// Site roles come from the server (ROLES in api/_profiles.js); unknown ones are ignored.
const PROFILE_ROLES={founder:'Founder'};
function profileRoleTag(p,cls=''){const label=PROFILE_ROLES[p?.role];return label?`<span class="roleTag ${esc(cls)}" title="Matchday Terminal's founder">${esc(label)}</span>`:''}
const ACCOUNTS_BETA_TAG='<span class="betaTag" title="Accounts are in beta testing">Beta</span>';
// Recovery codes (Build 1212B). PROFILE_RECOVERY is the open panel:
// {code (shown once, right after making it), copied, busy, err, input, restoreErr}.
let PROFILE_RECOVERY=null,PROFILE_RECOVERY_AT=null,PROFILE_FLASH='';
let PROFILE_PICTURES_WAITING=0;  // founder only: pictures waiting for review
let PROFILE_VISITS=null;          // founder only: {days,since,paused} or {busy} or {err}
let PROFILE_REVIEW=null;          // founder only: {queue,busy,err} while reviewing
let PROFILE_PICTURE_BUSY=false,PROFILE_PICTURE_ERR='';
// The picture adjuster (Build 1216R): the picked file waits here while the
// player drags and zooms it inside the square; nothing is sent until Save.
let PROFILE_PIC_ADJUST=null;
const PROFILE_PIC_VIEW=220;
function myProfileId(){try{return localStorage.getItem('matchday.pid')||''}catch(e){return ''}}
// The name the board knows you by: your chosen one, else the assigned handle.
function myShownName(){try{return localStorage.getItem('matchday.chosenName')||myHandle()}catch(e){return myHandle()}}
function rememberProfileIdentity(d){
  if(!d)return;
  // Signing in or out changes whose profile "yours" is.
  if(d.pid&&PROFILE_ME&&PROFILE_ME.pid!==d.pid){PROFILE_ME=null;if(!PROFILE_PID)PROFILE_SHOWN=null}
  try{
    if(d.pid)localStorage.setItem('matchday.pid',d.pid);
    // Only a reply that says whether the name was chosen may change it.
    if(d.chosenName===true&&d.name)localStorage.setItem('matchday.chosenName',d.name);
    else if(d.chosenName===false)localStorage.removeItem('matchday.chosenName');
  }catch(e){}
  if(typeof homeFanKeep==='function')homeFanKeep(d);
  // Only the fan's own profile carries the list (null: never saved one).
  if(d.pid&&'follows' in d&&Date.now()-FOLLOWS_AT>15000)setTimeout(()=>{if(myProfileId()===d.pid){followsTake(d.pid,d.follows);followsSoon()}},0);
}
// ---- Followed teams (Build 1229F) --------------------------------------------
// The follow list lives in this browser and is saved with the profile, so a
// restored profile or a sign-in brings it along. The browser remembers the
// list as last saved; what differs from it is what changed here, and only that
// is sent. Following keeps working when the server can't be reached.
const FOLLOWS_KEY='matchday.followsSaved';
let FOLLOWS_BUSY=false,FOLLOWS_AGAIN=false,FOLLOWS_TIMER=0,FOLLOWS_AT=0;
function followsHas(list,name){const k=teamKey(name);return list.some(x=>teamKey(x)===k)}
function followsSaved(pid){try{const k=JSON.parse(localStorage.getItem(FOLLOWS_KEY)||'null');return k&&k.pid===pid&&Array.isArray(k.teams)?k.teams:[]}catch(e){return []}}
function followsKeep(pid,teams){try{localStorage.setItem(FOLLOWS_KEY,JSON.stringify({pid,teams}))}catch(e){}}
function followsChanged(pid){
  // Another tab may have followed a team since this one loaded.
  try{const s=JSON.parse(localStorage.getItem('matchday.settings')||'{}');if(Array.isArray(s.favoriteTeams))SETTINGS.favoriteTeams=s.favoriteTeams}catch(e){}
  // Lists from before 1229J hold game-card names ("Duke"); one full name each.
  const here=[];favoriteTeams().forEach(n=>{const full=followName(n);if(!followsHas(here,full))here.push(full)});
  if(JSON.stringify(here)!==JSON.stringify(favoriteTeams())){SETTINGS.favoriteTeams=here;saveSettings()}
  const saved=followsSaved(pid);
  return {here,add:here.filter(n=>!followsHas(saved,n)),remove:saved.filter(n=>!followsHas(here,n))};
}
// The server's list, with what changed here still on top of it.
function followsTake(pid,server){
  if(!Array.isArray(server)){followsKeep(pid,[]);server=[]}
  const d=followsChanged(pid),next=server.filter(n=>!followsHas(d.remove,n));
  d.add.forEach(n=>{if(!followsHas(next,n))next.push(n)});
  followsKeep(pid,server);
  if(next.length===d.here.length&&next.every(n=>followsHas(d.here,n)))return;
  SETTINGS.favoriteTeams=next;saveSettings();ALERT_BOARD=null;renderAlerts();alertBoardLoad();
  if(VIEW==='profile'){if(!PROFILE_EDIT&&!PROFILE_RECOVERY)renderProfile(true)}else renderCurrent();
}
function followsSoon(){clearTimeout(FOLLOWS_TIMER);FOLLOWS_TIMER=setTimeout(followsSave,800)}
async function followsSave(){
  const pid=myProfileId();if(!pid||!LEADERBOARD_URL)return;
  if(FOLLOWS_BUSY){FOLLOWS_AGAIN=true;return}
  const d=followsChanged(pid);if(!d.add.length&&!d.remove.length)return;
  FOLLOWS_BUSY=true;
  // A request is capped at 4 KB, so a very long list goes in parts.
  const add=d.add.slice(0,25),remove=d.remove.slice(0,25);
  const r=await lbPost('profile-follows',{deviceId:deviceId(),handle:guestHandle(),add,remove});
  FOLLOWS_BUSY=false;
  if(r&&r.ok&&r.pid===pid&&pid===myProfileId()&&Array.isArray(r.follows)){
    FOLLOWS_AT=Date.now();
    // What was just sent is saved; a team unfollowed meanwhile still counts as
    // a change. A name the server left out stays followed in this browser.
    followsKeep(pid,[...followsSaved(pid).filter(n=>!followsHas(remove,n)),...add.filter(n=>followsHas(r.follows,n))]);
    followsTake(pid,r.follows);
    if(d.add.length>25||d.remove.length>25)followsSoon();
  }
  if(FOLLOWS_AGAIN){FOLLOWS_AGAIN=false;followsSoon()}
}
function forgetProfileIdentity(){
  PROFILE_ME=null;if(!PROFILE_PID)PROFILE_SHOWN=null;
  try{localStorage.removeItem('matchday.pid');localStorage.removeItem('matchday.chosenName');localStorage.removeItem('matchday.fanCard');localStorage.removeItem(FOLLOWS_KEY)}catch(e){}
}
function profileSignedOut(message){
  if(PROFILE_PID)return;
  PROFILE_EDIT=null;PROFILE_SHEET='';PROFILE_SHEET_WAS=null;PROFILE_PIC_ADJUST=null;PROFILE_EDIT_ERR=null;PROFILE_BADGE_NOTE='';
  PROFILE_RECOVERY=null;PROFILE_REVIEW=null;PROFILE_VISITS=null;PROFILE_FLASH=message;renderProfile();
}
function setProfileId(pid){
  pid=/^[A-Za-z0-9_-]{10}$/.test(String(pid||''))?String(pid):'';
  if(pid===myProfileId())pid='';
  if(pid!==PROFILE_PID){PROFILE_PID=pid;PROFILE_EDIT=null;PROFILE_EDIT_ERR=null;PROFILE_SHOWN=null;delete VIEW_STAMPS.profile}
}
function openProfile(pid){setProfileId(pid);setView('profile')}
function openMyProfile(){PROFILE_FLASH='';setProfileId('');setView('profile')}
// A name anywhere on the site that leads to its profile.
function profileNameLink(name,pid,cls=''){
  const label=esc(name||'Player');
  if(!pid)return `<b class="${esc(cls)}">${label}</b>`;
  return `<button type="button" class="profLink ${esc(cls)}" onclick="openProfile(${esc(JSON.stringify(pid))})">${label}</button>`;
}

// ---- Fetching --------------------------------------------------------------
async function profileGet(pid){
  if(!LEADERBOARD_URL)return null;
  try{const r=await fetch(`${LEADERBOARD_URL}?action=profile&id=${encodeURIComponent(pid)}`);return await r.json()}catch(e){return null}
}
const PROFILE_FETCHED={};
async function loadProfile(){
  const key=PROFILE_PID||'me';
  if(PROFILE_LOADING===key)return;
  PROFILE_LOADING=key;PROFILE_FAILED='';
  // A network blip or an API redeploy should not read as a broken profile
  // (owner, 2026-12-16): two quiet retries before saying so.
  const once=()=>PROFILE_PID?profileGet(PROFILE_PID):lbPost('profile-mine',{deviceId:deviceId(),handle:guestHandle()});
  let d=await once();
  for(const wait of [1200,3000]){if(d&&(d.ok||d.error))break;await new Promise(r=>setTimeout(r,wait));d=await once()}
  PROFILE_FAIL_REASON=d&&d.error?String(d.error):d?'':'no answer from the server';
  if((PROFILE_PID||'me')!==key){PROFILE_LOADING='';return}
  PROFILE_LOADING='';
  // An unchanged profile is not redrawn (1217W, owner: "slight lag when
  // switching tabs"): every visit used to rebuild the whole card about half a
  // second after it appeared, restarting its animations and layout.
  const unchanged=!!(d&&d.ok&&d.profile&&PROFILE_SHOWN&&JSON.stringify(d.profile)===JSON.stringify(PROFILE_SHOWN));
  if(d&&d.ok)PROFILE_FETCHED[key]=Date.now();
  if(d&&d.ok&&d.profile){
    PROFILE_SHOWN=d.profile;
    if(!PROFILE_PID){PROFILE_ME=d.profile;PROFILE_PINNABLE=Array.isArray(d.pinnable)?d.pinnable:[];rememberProfileIdentity(d.profile);PROFILE_RECOVERY_AT=d.recoveryAt||null;PROFILE_PICTURES_WAITING=d.picturesWaiting||0}
  }else if(!PROFILE_PID&&PROFILE_ME){PROFILE_SHOWN=PROFILE_ME}  // keep the last known profile
  else PROFILE_FAILED=key;
  // Never redraw under someone typing a name or a code; those redraw themselves.
  // (The recovery panel can be opened before the profile arrives: draw then.)
  if(unchanged&&document.querySelector('#view-profile .prof'))return;
  if(VIEW==='profile'&&!PROFILE_EDIT&&!(PROFILE_RECOVERY&&document.querySelector('#view-profile .profRecovery')))renderProfile(true);
}
async function loadPlayers(force){
  if(!LEADERBOARD_URL||(!force&&PLAYERS&&Date.now()-PLAYERS_AT<60000))return;
  try{
    const r=await fetch(`${LEADERBOARD_URL}?action=players`);const d=await r.json();
    if(d&&d.ok){PLAYERS=d.players||[];PLAYERS_FAILED=false;PLAYERS_AT=Date.now()}else PLAYERS_FAILED=true;
  }catch(e){PLAYERS_FAILED=true}
  if(VIEW==='players')renderPlayers(true);
}
async function loadCfpFieldForProfile(){
  if(PROFILE_CFP_FIELD)return PROFILE_CFP_FIELD;
  try{const r=await fetch('cfp_field_ncaaf.json');PROFILE_CFP_FIELD=await r.json()}catch(e){PROFILE_CFP_FIELD={}}
  return PROFILE_CFP_FIELD;
}

// ---- Pieces ----------------------------------------------------------------
function profileInitials(name){
  const words=String(name||'').replace(/[^A-Za-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);
  return (words.length>1?words[0][0]+words[1][0]:(words[0]||'?').slice(0,2)).toUpperCase();
}
function profileAvatarHTML(p,size=''){
  const avatar=PROFILE_AVATARS[p?.avatar]?p.avatar:'mono-lime',kind=PROFILE_AVATARS[avatar].kind;
  const fp=profileFrameParts(p?.frame),frame=fp.base+(fp.base==='neon'?' nc-'+fp.color:'');
  let inner;
  // An uploaded picture: the owner's own copy inline until it is approved,
  // everyone else's from the API once it is.
  const photo=kind==='photo'?(p?.pictureData||(p?.picture&&p?.pid&&LEADERBOARD_URL?`${LEADERBOARD_URL}?action=picture&id=${encodeURIComponent(p.pid)}&v=${encodeURIComponent(p.picture)}`:'')):'';
  if(kind==='photo'&&!photo)return profileAvatarHTML({...p,avatar:'mono-lime'},size);
  if(photo)inner=`<img class="profAvPhoto" src="${esc(photo)}" alt="" decoding="async" loading="lazy">`;
  else if(kind==='team'&&p?.team)inner=teamMark(p.team,'profAvTeam');
  else if(kind==='icon')inner=profileIconSVG(avatar,'profAvIcon');
  else inner=`<span class="profAvMono">${esc(profileInitials(p?.name))}</span>`;
  const tone=kind==='mono'?avatar.slice(5):kind==='icon'?'icon':kind==='photo'?'photo':'team';
  const face=`<span class="profAvFace">${inner}</span>`,shaped=PROFILE_SHAPED.has(fp.base);
  // Glows stay on the fan card and its previews: a long list of moving
  // pictures would slow the Fans page down.
  const aura=/^(xl|lg|sm aura)$/.test(size)&&PROFILE_AURAS[p?.aura]&&p.aura!=='none'?p.aura:'';
  if(!shaped&&!aura)return `<span class="profAv ${esc(size)} av-${esc(tone)} pf-${esc(frame)}" aria-hidden="true">${face}</span>`;
  const art=fp.base==='crest'?PROFILE_CREST[0]+face+PROFILE_CREST[1]:shaped?face+'<i class="profArt"></i>':face;
  return `<span class="profAv ${esc(size)} av-${esc(tone)} staged" style="${profileTeamVars(p?.team)}" aria-hidden="true">${aura?`<span class="profAura au-${esc(aura)}${shaped&&!PROFILE_BOXY.has(fp.base)?' onDisc':''}"><i class="profGlowA"></i><i class="profGlowB"></i></span>`:''}<span class="profStage ${shaped?'shaped sf-':'pf-'}${esc(shaped?fp.base:frame)}">${art}</span></span>`;
}
// Class years (Build 1217J, owner 2026-12-17): every level costs the same
// 300 XP and the levels group into class years 30 to 70 wide. The site never
// lists the ladder; players find each one as they climb. The level mark takes
// the class year's shape and colour. Same bands as CLASS_YEARS in
// api/_profiles.js.
function profileStarPath(n,inner){const pts=[];for(let i=0;i<n*2;i++){const r=i%2?inner:22,a=Math.PI*i/n-Math.PI/2;pts.push(`${(24+r*Math.cos(a)).toFixed(1)} ${(24+r*Math.sin(a)).toFixed(1)}`)}return 'M'+pts.join('L')+'z'}
function profileStarClip(n,inner){const pts=[];for(let i=0;i<n*2;i++){const r=i%2?inner:50,a=Math.PI*i/n-Math.PI/2;pts.push(`${(50+r*Math.cos(a)).toFixed(1)}% ${(50+r*Math.sin(a)).toFixed(1)}%`)}return `polygon(${pts.join(',')})`}
const PROFILE_CLASS_YEARS=[
  {id:'walkon',name:'Walk-on',from:0,stars:0,path:'M24 2a22 22 0 1 1 0 44a22 22 0 1 1 0-44z',clip:'circle(50%)'},
  {id:'freshman',name:'Freshman',from:30,stars:1,path:'M12 2h24a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10H12A10 10 0 0 1 2 36V12A10 10 0 0 1 12 2z',clip:'inset(0 round 22%)'},
  {id:'sophomore',name:'Sophomore',from:70,stars:1,path:'M13 3h22l11 21-11 21H13L2 24z',clip:'polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%)'},
  {id:'junior',name:'Junior',from:110,stars:2,path:'M24 2l22 6v20c0 9-9 15-22 18C11 43 2 37 2 28V8z',clip:'polygon(50% 0,100% 13%,100% 60%,50% 100%,0 60%,0 13%)'},
  {id:'senior',name:'Senior',from:160,stars:3,path:'M16 2h16l14 14v16L32 46H16L2 32V16z',clip:'polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)'},
  {id:'captain',name:'Captain',from:210,stars:3,path:'M24 1l23 23-23 23L1 24z',clip:'polygon(50% 0,100% 50%,50% 100%,0 50%)'},
  {id:'allamerican',name:'All-American',from:260,stars:4,path:profileStarPath(8,18),clip:profileStarClip(8,41)},
  {id:'halloffame',name:'Hall of Fame',from:330,stars:5,path:profileStarPath(12,19.4),clip:profileStarClip(12,44)},
];
function profileClassYear(level){
  const n=Math.max(0,Math.floor(Number(level)||0));
  let cy=PROFILE_CLASS_YEARS[0];for(const c of PROFILE_CLASS_YEARS)if(n>=c.from)cy=c;
  return cy;
}
function profileLevelBadge(level,cls=''){
  const n=Math.max(0,Math.floor(Number(level)||0)),cy=profileClassYear(n);
  const prism=cy.id==='halloffame'?'<defs><linearGradient id="lvPrism" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#defa10"/><stop offset=".35" stop-color="#ffffff"/><stop offset=".65" stop-color="#7cf7ff"/><stop offset="1" stop-color="#ffd76a"/></linearGradient></defs>':'';
  return `<span class="profLevel cy-${cy.id} ${esc(cls)}" title="Level ${n} · ${esc(cy.name)}"><svg viewBox="0 0 48 48" aria-hidden="true">${prism}<path class="lvShape" d="${cy.path}"/></svg><b>${n}</b></span>`;
}
// The fan card's level plate: the class year's shape with a ring that fills
// toward the next level, the class year in its own colour, and stars that
// grow with it. No sub-lines (owner, 2026-12-17: the old box was "way too
// chill to be at lvl 124"); the XP to go is in its title for anyone who asks.
function profilePlateHTML(lvl){
  const n=Math.max(0,Math.floor(Number(lvl?.level)||0)),cy=profileClassYear(n);
  const span=Math.max(1,(lvl?.next||300)-(lvl?.floor||0)),into=Math.max(0,(lvl?.xp||0)-(lvl?.floor||0)),fill=Math.min(100,Math.round(into/span*100));
  const tip=`Level ${n} · ${cy.name} · ${Math.max(0,span-into).toLocaleString()} XP to level ${n+1}`;
  const stars=Array.from({length:5},(_,i)=>`<i class="${i<cy.stars?'on':''}"></i>`).join('');
  return `<div class="profPlate cy-${cy.id}" role="img" aria-label="${esc(tip)}" title="${esc(tip)}"><div class="profPlateIn">
    <span class="profPlateMark" style="clip-path:${cy.clip};--fill:${fill}%"><span class="profPlateHole"><b${String(n).length>2&&cy.id==='captain'?' class="tight"':''}>${n}</b></span></span>
    <span class="profPlateText"><b class="profPlateYear">${esc(cy.name)}</b><span class="profPlateStars" aria-hidden="true">${stars}</span></span></div></div>`;
}
function profileAgo(ms){
  if(!ms)return 'No picks yet';
  const s=Math.max(0,(Date.now()-ms)/1000);
  if(s<3600)return 'Picked in the last hour';
  if(s<86400)return `Last pick ${Math.round(s/3600)}h ago`;
  return `Last pick ${Math.round(s/86400)}d ago`;
}
function profileSince(ms){
  try{return new Date(ms).toLocaleDateString(undefined,{month:'short',year:'numeric'})}catch(e){return ''}
}
function profilePct(h,g){return g?Math.round(h/g*100)+'%':'—'}
function profileRecord(x){return `${x?.hits||0}–${Math.max(0,(x?.graded||0)-(x?.hits||0))}`}

// ---- Showcases -------------------------------------------------------------
function profileCase(title,body,cls=''){
  return `<section class="profCase ${esc(cls)}"><h3 class="profCaseHead">${esc(title)}</h3><div class="profCaseBody">${body}</div></section>`;
}
let PROFILE_BADGES_ALL=false; // "See all" open on the badge case
// A trophy shows its picture only; the name, and what it took, appear over it
// on hover or keyboard focus (owner, 2026-12-17: the label beside a lone
// trophy looked off).
function profileBadgeTile(id,st,on){
  const b=PROFILE_BADGES[id];
  const name=on?profileBadgeName(id,st):b.name;
  const joined=id==='welcome'&&on?profileJoinLabel(st.createdAt):'';
  const desc=joined?`Joined ${joined}`:profileBadgeDesc(id,st,on);
  return `<div class="profBadge profTrophy${on?' on':''}" tabindex="0" role="img" aria-label="${esc(name)}${on?'':', not earned'}: ${esc(desc)}">${profileBadgeImg(id)}<em class="profTroName" aria-hidden="true">${esc(name)}</em><span class="profTip" aria-hidden="true"><b>${esc(name)}</b><small>${esc(desc)}</small></span></div>`;
}
// The player's chosen badges (up to twelve); "See all" opens every badge,
// earned ones lit. A player who shows none has no badge case at all.
// Before the server sends a chosen list (an older API), the latest twelve.
function profileShownBadges(st){return (st.badgesShown||(st.badges||[]).slice(-PROFILE_BADGE_MAX).reverse()).filter(id=>PROFILE_BADGES[id])}
function caseBadges(st){
  const shown=profileShownBadges(st),earned=new Set((st.badges||[]).filter(id=>PROFILE_BADGES[id]));
  if(!shown.length)return '';
  const ids=PROFILE_BADGES_ALL?[...Object.keys(PROFILE_BADGES).filter(id=>earned.has(id)),...Object.keys(PROFILE_BADGES).filter(id=>!earned.has(id))]:shown;
  const toggle=`<button type="button" class="profCaseLink" aria-expanded="${PROFILE_BADGES_ALL}" onclick="PROFILE_BADGES_ALL=!PROFILE_BADGES_ALL;renderProfile(true)">${PROFILE_BADGES_ALL?'Show chosen':'See all'} <span aria-hidden="true">${PROFILE_BADGES_ALL?'←':'→'}</span></button>`;
  return `<section class="profCase badges"><div class="profCaseHead"><h3>Trophy case <b>${shown.length} shown · ${earned.size} earned</b></h3>${toggle}</div><div class="profCaseBody"><div class="profBadges fit" style="--n:${Math.min(Math.max(ids.length,3),6)}">${ids.map(id=>profileBadgeTile(id,st,earned.has(id))).join('')}</div></div></section>`;
}
function caseBracket(st,mine){
  const b=st.bracket;let body;
  if(!b)body=`<p class="profEmpty">No bracket this season.</p>${mine&&currentSportKey()==='ncaaf'?`<button type="button" class="profBtn" onclick="try{CFPX_MODE='pick';localStorage.setItem('matchday.cfpMode','pick')}catch(e){};setView('bracket')">Fill your bracket</button>`:''}`;
  else if(!b.locked)body=`<div class="profBracket">${profileIconSVG('icon-trophy','profBracketIcon')}<div><b>Bracket filed</b><span>${esc(String(b.season))} playoff · picks show after the lock</span></div></div>`;
  else{
    const team=PROFILE_CFP_FIELD?.seeds?.[String(b.champion)]||`Seed ${b.champion}`;
    if(!PROFILE_CFP_FIELD)loadCfpFieldForProfile().then(()=>{if(VIEW==='profile')renderProfile(true)});
    body=`<div class="profBracket">${teamMark(team,'profBracketMark')}<div><b>${esc(team)}</b><span>Champion pick · ${esc(String(b.season))} playoff</span></div></div>`;
  }
  return profileCase('CFP bracket',body);
}
function caseTeam(p,mine){
  const body=p.team
    ?`<button type="button" class="profTeam" onclick="openTeamPage(${esc(JSON.stringify(p.team))})">${teamMark(p.team,'profTeamMark')}<span><b>${esc(p.team)}</b><small>Open team page →</small></span></button>`
    :`<p class="profEmpty">${mine?'Pick a favorite team in Edit profile.':'No favorite team yet.'}</p>`;
  return profileCase('Favorite team',body);
}
function caseTop5(p,mine){
  const list=(p.topTeams||[]).slice(0,PROFILE_TOP_MAX);
  const body=list.length
    // Ranked cards in each team's colours (owner, 2026-12-16: the plain row
    // "looks ugly"); as many columns as teams, so two never leave a gap.
    ?`<ol class="profTopCards" style="--n:${list.length}">${list.map((n,i)=>{const c=typeof teamColors==='function'?teamColors(n):null;const short=typeof homeShort==='function'?homeShort(n):n;
      return `<li><button type="button" class="profTopCard" style="${c?`--tc:${esc(c.bg)}`:''}" title="${esc(n)}" onclick="openTeamPage(${esc(JSON.stringify(n))})"><span class="profTopRank">${i+1}</span>${teamMark(n,'profTopMark')}<b>${esc(short)}</b></button></li>`}).join('')}</ol>`
    :`<p class="profEmpty">${mine?'Rank your top five in Edit profile.':'No top five yet.'}</p>`;
  return profileCase('My top 5',body,'top5');
}
// The other teams a fan follows (Build 1229F, owner's pick B: a badge row
// beside the CFP bracket). The favorite team is already on the card.
let PROFILE_FOLLOWS_ALL=false;
const PROFILE_FOLLOWS_ROW=6;
function profileFollowRow(name){return teamRatedRow(name,'ncaam')||teamRatedRow(name,'ncaaf')}
function caseFollows(p,mine){
  const list=[];
  for(const raw of mine?favoriteTeams():p.follows||[]){
    const name=profileFollowRow(raw)?.name||raw;
    if(!(p.team&&homeSame(name,p.team))&&!list.some(x=>x.name===name))list.push({name,rated:!!profileFollowRow(raw)});
  }
  if(!list.length)return mine?profileCase('Teams I follow','<p class="profEmpty">Star a team on any game card and it shows here.</p>','follows'):'';
  const more=list.length>PROFILE_FOLLOWS_ROW,shown=PROFILE_FOLLOWS_ALL?list:list.slice(0,PROFILE_FOLLOWS_ROW);
  const toggle=more?`<button type="button" class="profCaseLink" aria-expanded="${PROFILE_FOLLOWS_ALL}" onclick="PROFILE_FOLLOWS_ALL=!PROFILE_FOLLOWS_ALL;renderProfile(true)">${PROFILE_FOLLOWS_ALL?'Show fewer':`See all ${list.length}`} <span aria-hidden="true">${PROFILE_FOLLOWS_ALL?'←':'→'}</span></button>`:'';
  const badge=x=>{const inner=`${teamMark(x.name,'profFollowMark')}<b>${esc(homeShort(x.name))}</b>`;
    return `<li>${x.rated?`<button type="button" class="profFollow" data-team="${esc(x.name)}" title="${esc(x.name)}" onclick="profileOpenTeam(this.dataset.team)">${inner}</button>`:`<span class="profFollow" title="${esc(x.name)}">${inner}</span>`}</li>`};
  return `<section class="profCase follows"><div class="profCaseHead"><h3>Teams I follow</h3>${toggle}</div><div class="profCaseBody"><ul class="profFollows" style="--n:${Math.min(shown.length,PROFILE_FOLLOWS_ROW)}">${shown.map(badge).join('')}</ul></div></section>`;
}
// A profile isn't tied to a sport: a team rated only in the other one (Gonzaga
// has no football team) opens there.
function profileOpenTeam(name){
  if(openTeamPage(name))return;
  const other=currentSportKey()==='ncaam'?'ncaaf':'ncaam';
  if(!teamRatedRow(name,other))return;
  pickSport(other);openTeamPage(name);
}
function profilePickLine(x){
  const side=x.pick==='h'?x.home:x.pick==='a'?x.away:'Draw',other=x.pick==='h'?x.away:x.home;
  return x.pick==='d'?`${esc(x.home)} and ${esc(x.away)} draw`:`${esc(side)} over ${esc(other)}`;
}
// Best pick and worst miss against the crowd (Build 1216Z): the right pick
// the fewest players made, and the miss most players got right. Graded games
// only, each with at least three players on it (crowdCalls in api/_profiles.js).
function caseCalls(st,mine){
  const c=st.calls;
  if(!c&&!mine)return '';
  const tile=(label,x,good)=>x?`<div class="profCall ${good?'good':'bad'}"><span>${label}</span><b>${profilePickLine(x)}</b><em>${good?`Only ${x.share}% of ${x.pickers} players picked it`:`${100-x.share}% of ${x.pickers} players got it right`}</em></div>`
    :`<div class="profCall"><span>${label}</span><p class="profEmpty">${good?'No right pick against the crowd yet.':'No miss against the crowd yet.'}</p></div>`;
  const body=c?`<div class="profCalls">${tile('Best pick',c.best,true)}${tile('Worst miss',c.worst,false)}</div>`
    :`<p class="profEmpty">${mine?'Shows once your picks are graded on games other players picked too.':'No graded picks against the crowd yet.'}</p>`;
  return profileCase('Best pick and worst miss',body,'calls');
}

// ---- Fan card showcases (Build 1217J) -----------------------------------------
const PROFILE_SPORT_NAMES={ncaaf:'Football',ncaam:'Basketball'};
function profileWeekDay(ms){try{return new Date(ms).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})}catch(e){return ''}}
function profileDay(ms){try{return new Date(ms).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})}catch(e){return ''}}
function profileSeasonLabel(comp,season){return comp==='ncaam'?`${season}–${String((Number(season)||0)+1).slice(-2)}`:String(season)}
function profileResult(x){return x.result===x.pick?'<em class="profRes w">Right</em>':'<em class="profRes l">Wrong</em>'}
function profileSideName(x){return x.pick==='h'?x.home:x.pick==='a'?x.away:'Draw'}
// The pick the fan pinned (Build 1217Q). It replaced "Your next game", which
// the site chose and which followed the sport switch, so it changed as the
// visitor moved around (owner, 2026-12-17: "a random billboard and for
// what?"). This shows one game the fan chose, whatever sport the site is on.
// Another player's side stays hidden until kickoff (pinnedPickView).
function casePinned(p,st,mine){
  const x=st.potw;
  const head=(right,body,link)=>`<section class="profCase next pinned"><div class="profCaseHead"><h3>Pinned pick</h3>${link||(right?`<span>${esc(right)}</span>`:'')}</div><div class="profCaseBody">${body}</div></section>`;
  const change=mine?`<button type="button" class="profCaseLink" onclick="startProfileEdit('#profPin')">Change <span aria-hidden="true">→</span></button>`:'';
  if(!x||!x.home||!x.away)return head('',`<div class="profPinEmpty"><p class="profEmpty">${mine?'Pin one of your picks to show it here: a call you are proud of, or one you are sweating.':'No pick pinned yet.'}</p>${mine?`<button type="button" class="profBtn" onclick="startProfileEdit('#profPin')">Pin a pick</button>`:''}</div>`);
  const sport=PROFILE_SPORT_NAMES[x.comp]||'';
  const kick=Number(x.kickoff)||0;
  const when=kick?new Date(kick).toLocaleString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})+' · '+new Date(kick).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'}):'';
  const mono=n=>{const c=typeof teamColors==='function'?teamColors(n):null,l=typeof teamLetters==='function'?teamLetters(n):String(n||'').slice(0,3).toUpperCase();
    return `<span class="profNgMono"${c?` style="background:${esc(c.bg)};color:${esc(c.fg)}"`:''}>${esc(l)}</span>`};
  const short=n=>typeof homeShort==='function'?homeShort(n):n;
  // Your own side before kickoff comes from this browser's own picks; the
  // server never sends it before kickoff, to anyone.
  let side=x.pick||'';
  if(!side&&mine&&p.potw){try{side=(btmLoad().picks||{})[String(p.potw).slice(String(p.potw).indexOf(':')+1)]?.pick||''}catch(e){}}
  const backed=side==='h'?x.home:side==='a'?x.away:'';
  const tm=(n,r)=>`<div class="profNgTm${r?' r':''}${backed&&n===backed?' on':''}">${mono(n)}<div><div class="profNgNm">${esc(short(n))}</div><div class="profNgSub">${n===x.home?'Home':'Away'}</div></div></div>`;
  const status=x.hidden?'Locked in · shown at kickoff':!x.result?'Waiting on the final':x.result===x.pick?'<em class="profRes w">Right</em>':'<em class="profRes l">Wrong</em>';
  const call=backed?`<b>${esc(short(backed))}</b>`:side==='d'?'<b>Draw</b>':x.hidden&&!mine?'<b>Hidden until kickoff</b>':'';
  const body=`<div class="profNgRow">${tm(x.away,false)}<div class="profNgMid"><div class="k">${esc(when)}</div><div class="w">${esc(sport)}</div></div>${tm(x.home,true)}</div>
    ${gameOpenHTML(x)}<div class="profNgYou"><span class="q">${mine?'Your call':'Their call'}${call?` · ${call}`:''}</span><span class="q">${status}</span></div>`;
  return head('',body,change);
}
// What kind of fan: built from graded picks on the server (fanDna).
function caseDna(p,st,mineDna=true){
  const d=st.dna||{};
  const pct=(a,b)=>b?Math.round(a/b*100):0;
  const team=p.team?homeShort(p.team):'',tiles=[];
  // Four tiles always, as the fan card was approved (2026-12-17); one that
  // has nothing to read yet says what fills it instead of disappearing.
  if(d.team&&d.team.games){const r=pct(d.team.backed,d.team.games);
    tiles.push({v:r===100?'Ride or die':r>=70?'Loyal':'Head over heart',b:`${d.team.backed} / ${d.team.games}`,t:`Picked ${team} in their games`,bar:r})}
  else tiles.push({v:'Ride or die',b:'–',t:team?`Pick a ${team} game to fill this`:'Choose your team to fill this',bar:0});
  // How hard the picks were (Build 1218G, owner: "identify if the person
  // only picks easy games"): the model's average chance for the sides picked,
  // with the hits those chances add up to beside the real ones. It took the
  // home-or-road tile's place.
  const o=d.odds;
  if(o&&o.games>=5&&o.avg!=null){
    const exp=Math.round(o.expected),diff=o.hits-exp;
    tiles.push({v:o.avg>=70?'Chalk eater':o.avg<=45?'Upset hunter':'Picks it straight',b:`${o.avg}%`,
      t:`Avg model chance of ${mineDna?'your':'their'} picks · ${o.hits} right, ${exp} expected${diff?` (${diff>0?'+':''}${diff})`:''}`,bar:o.avg})}
  else tiles.push({v:'Pick difficulty',b:'–',t:'Fills after five graded picks the model rated',bar:0});
  if(d.best){const r=pct(d.best.hits,d.best.graded);
    tiles.push({v:'Reads best',b:`${r}%`,win:true,t:`Right on ${d.best.team} games · ${profileRecord(d.best)}`,bar:r})}
  else tiles.push({v:'Reads best',b:'–',t:'Fills after four graded games of one team',bar:0});
  if(d.crowd&&d.crowd.games>=5){const r=pct(d.crowd.against,d.crowd.games);
    tiles.push({v:r>=30?'Goes own way':'Runs with the crowd',b:`${r}%`,t:`Picks against most players · ${d.crowd.hits} of ${d.crowd.against} right`,bar:r})}
  else tiles.push({v:'Goes own way',b:'–',t:'Fills on games other players picked too',bar:0});
  const body=`<div class="profDna">${tiles.map(x=>`<div class="profDnaTile${x.b==='–'?' none':''}"><span>${esc(x.v)}</span><b${x.win?' class="win"':''}>${esc(x.b)}</b><small>${esc(x.t)}</small><i><em style="width:${x.bar}%"></em></i></div>`).join('')}</div>`;
  const head=st.picks?`From ${st.picks} pick${st.picks===1?'':'s'} this season`:'';
  return `<section class="profCase dna"><div class="profCaseHead"><h3>Fan DNA</h3>${head?`<span>${esc(head)}</span>`:''}</div><div class="profCaseBody">${body}</div></section>`;
}
let PROFILE_DIARY_WEEK=-1,PROFILE_DIARY_ALL=false;
// This season (Build 1217O, the fan card mockup): the record, the week-by-week
// diary and recent form in one block, in place of three showcases and the
// old stats sidebar.
function caseSeason(st){
  const d=st.diary;
  const sport=(k,label)=>{const x=st.bySport?.[k]||{};return x.graded?`${label} <b>${profileRecord(x)}</b>`:''};
  const meta=[sport('ncaaf','Football'),sport('ncaam','Basketball'),st.bestRun?`Best run <b>${st.bestRun}</b>`:''].filter(Boolean).join(' · ');
  let strip='',week='';
  if(d&&d.weeks?.length){
    const tone=x=>{const r=x.graded?x.hits/x.graded:0;return r>=.6?'g':r>=.5?'m':'b'};
    const open=PROFILE_DIARY_WEEK>=0&&PROFILE_DIARY_WEEK<d.weeks.length?PROFILE_DIARY_WEEK:-1;
    // The season's weeks still to come show as open squares, so the strip
    // reads as a whole season from its first week (the mockup's dashed square).
    const total=Math.max(d.weeks.length+1,d.comp==='ncaam'?19:16);
    const squares=d.weeks.map((x,j)=>`<button type="button" class="profWk ${tone(x)}${j===open?' on':''}" aria-pressed="${j===open}" title="Week of ${esc(profileWeekDay(x.start))}: ${x.hits} of ${x.graded} right" aria-label="Week of ${esc(profileWeekDay(x.start))}: ${x.hits} of ${x.graded} right" onclick="PROFILE_DIARY_WEEK=PROFILE_DIARY_WEEK===${j}?-1:${j};PROFILE_DIARY_ALL=false;renderProfile(true)"><b>${x.hits}–${x.graded-x.hits}</b></button>`).join('')
      +'<i class="profWk u" aria-hidden="true"></i>'.repeat(total-d.weeks.length);
    strip=`<div class="profWeeks" style="--n:${total};--half:${Math.ceil(total/2)}">${squares}</div>`;
    if(open>=0){const w=d.weeks[open],all=w.picks||[],cap=PROFILE_DIARY_ALL?all.length:6;
      const picks=all.slice(0,cap).map(x=>`<li><span>${esc(x.away)} at ${esc(x.home)}<small>${esc(profileDay(x.kickoff))}</small></span><span class="profWkYou">${esc(profileSideName(x))}</span>${profileResult(x)}${gameOpenHTML({comp:d.comp,...x})}</li>`).join('');
      week=`<div class="profWkHead"><span>Week of ${esc(profileWeekDay(w.start))}</span><b>${w.hits} of ${w.graded} right</b></div><ul class="profWkList">${picks}</ul>${all.length>6?`<button type="button" class="profMore" onclick="PROFILE_DIARY_ALL=!PROFILE_DIARY_ALL;renderProfile(true)">${PROFILE_DIARY_ALL?'Show fewer':`Show all ${all.length}`}</button>`:''}`;}
  } else if(meta) strip=`<div class="profSeasonMeta"><span>${meta}</span></div>`;
  const body=st.graded||st.picks?`${strip}${week}`:'<p class="profEmpty">No picks yet. Make some in Pick \'Em and your season shows here.</p>';
  // The strip is one sport's season, so the record beside it is that season's
  // too, not both sports together (1223H).
  const has=d&&d.weeks?.length,own=has?(st.career||[]).find(x=>x.comp===d.comp&&x.season===d.season)||st.bySport?.[d.comp]||st:st;
  return `<section class="profCase season"><div class="profCaseHead"><h3>${esc(has?`${profileSeasonLabel(d.comp,d.season)} ${(PROFILE_SPORT_NAMES[d.comp]||'').toLowerCase()} season`:'This season')}</h3><span>${profileRecord(own)} · <b class="win">${profilePct(own.hits,own.graded)}</b></span></div><div class="profCaseBody">${body}</div></section>`;
}
function caseRivalry(p,st,mine){
  if(!p.rival)return profileCase('Rivalry',`<p class="profEmpty">${mine?'Pick a rival in Edit profile.':'No rival yet.'}</p>`,'rivalry');
  const r=st.rival||{graded:0,hits:0},g=st.rivalGame;
  const body=`<div class="profRiv">${p.team?`<div>${teamMark(p.team,'profRivMark')}<b>${esc(homeShort(p.team))}</b></div><span>vs</span>`:''}<div>${teamMark(p.rival,'profRivMark')}<b>${esc(homeShort(p.rival))}</b></div></div>
    <div class="profRivMeta"><span>On ${esc(homeShort(p.rival))} games</span><b class="win">${profileRecord(r)}</b></div>
    ${g?`<div class="profRivMeta"><span>Last: ${esc(g.away)} at ${esc(g.home)}</span>${profileResult(g)}${gameOpenHTML(g)}</div>`:''}`;
  return profileCase('Rivalry',body,'rivalry');
}
function caseMemories(st,mine){
  const list=st.memories||[];
  const body=list.length?`<ul class="profMem">${list.map(x=>`<li><b>${esc(x.away)} at ${esc(x.home)}</b><span>${esc(profileDay(x.kickoff))} · Took ${esc(profileSideName(x))}</span>${profileResult(x)}${gameOpenHTML(x)}</li>`).join('')}</ul>`
    :`<p class="profEmpty">${mine?'Choose up to three of your graded picks in Edit profile.':'None chosen yet.'}</p>`;
  return profileCase("Games I'll never forget",body,'memories');
}
function caseScout(st){
  const s=st.scout;
  if(!s)return profileCase('Scouting report','<p class="profEmpty">Shows after three graded picks on a team.</p>','scout');
  const row=(t,label,good)=>`<li>${teamMark(t.team,'profScoutMark')}<span>${label}: <b>${esc(homeShort(t.team))}</b></span><em class="${good?'win':'loss'}">${profileRecord(t)}</em></li>`;
  return profileCase('Scouting report',`<ul class="profScout">${s.best.map((t,i)=>row(t,i?'Reads well':'Reads best',true)).join('')}${s.worst?row(s.worst,'Blind spot',false):''}</ul>`,'scout');
}
// Debate record (Build 1217Q): settled calls from the Debates page.
function caseDebates(st,mine){
  // Talk (Build 1217Q): what a fan brought to the debates, never which way
  // they answered.
  const r=st.debate;
  if(!r||!(r.votes||r.takes))return profileCase('In Talk',`<p class="profEmpty">${mine?'Answer a debate in Talk and this fills in.':'Nothing in Talk yet.'}</p>`,'debates');
  const row=(l,v,c='')=>v?`<li><span>${l}</span><em${c?` class="${c}"`:''}>${v}</em></li>`:'';
  return profileCase('In Talk',`<ul class="profScout profDebate">${row('Debates answered',r.votes)}${row('Takes written',r.takes)}${row('Fair points from the other side',r.fairOther,'win')}${row('Minds changed',r.changedMinds,'win')}${row('Taught someone something',r.learned)}${row('Topics started',r.topics)}</ul>`,'debates');
}
function caseCareer(st){
  const list=st.career||[];
  if(!list.length)return profileCase('Career','<p class="profEmpty">No graded seasons yet.</p>','career');
  return profileCase('Career',`<table class="profCareer"><thead><tr><th>Season</th><th>Picks</th><th>Right</th></tr></thead><tbody>${list.slice(0,6).map(x=>`<tr><td>${esc(profileSeasonLabel(x.comp,x.season))} ${esc(PROFILE_SPORT_NAMES[x.comp]||'')}</td><td>${profileRecord(x)}</td><td class="win">${profilePct(x.hits,x.graded)}</td></tr>`).join('')}</tbody></table>`,'career');
}
// Banners for a player's best: best season, longest run, their team, class year.
function caseRing(p,st){
  const banners=[],seasons=(st.career||[]).filter(x=>x.graded>=10);
  const best=seasons.sort((a,b)=>b.hits/b.graded-a.hits/a.graded)[0];
  if(best)banners.push({b:profileSeasonLabel(best.comp,best.season),s:`${profilePct(best.hits,best.graded)} · best season`,gold:true});
  if(st.bestRun)banners.push({b:`W${st.bestRun}`,s:'Longest run'});
  if(st.dna?.team?.games)banners.push({b:`${st.dna.team.hits}–${st.dna.team.games-st.dna.team.hits}`,s:`${homeShort(p.team||'')} games`});
  banners.push({b:`${st.level?.level||0}`,s:profileClassYear(st.level?.level).name,gold:true});
  const c=p.team&&typeof teamColors==='function'?teamColors(p.team):null;
  return profileCase('Ring of Honor',`<div class="profRing"${c?` style="--rb:${esc(c.bg)};--rf:${esc(c.fg)}"`:''}>${banners.map(x=>`<div class="profBanner2${x.gold?' gold':''}"><b>${esc(x.b)}</b><span>${esc(x.s)}</span></div>`).join('')}</div>`,'ring');
}

// ---- Profile page ------------------------------------------------------------
// The name in the style its owner earned.
function profileInkHTML(p){
  const ink=PROFILE_INKS[p?.ink]&&p.ink!=='none'?p.ink:'';
  return ink?`<span class="profInk ink-${esc(ink)}">${esc(p.name)}</span>`:esc(p?.name||'');
}
function profileDraftView(base){
  if(!PROFILE_EDIT)return base;
  return {...base,...PROFILE_EDIT,name:PROFILE_EDIT.name||base.handle||base.name};
}
// Drawn backdrops (1216ZH) are SVG scenes, not CSS: mount them behind the
// profile and inside each picker swatch after every render.
function profileMountBackdrops(host){
  const B=window.MatchdayBackdrops;if(!B||!host)return;
  host.querySelectorAll('.prof,.profSwatch').forEach(el=>{
    const id=[...el.classList].find(c=>c.startsWith('bd-'))?.slice(3);
    if(id&&B.ids.includes(id))B.mount(el,id);
  });
}
function tagPageHeadSafe(){if(typeof tagPageHead==='function')tagPageHead()}
function renderProfile(fromFetch){
  const host=$('#view-profile');if(!host)return;
  const mine=!PROFILE_PID;
  // Opening the page shows what is known at once and refreshes it behind.
  if(!fromFetch){
    if(!PROFILE_SHOWN||(mine&&PROFILE_SHOWN.pid!==PROFILE_ME?.pid)||(!mine&&PROFILE_SHOWN.pid!==PROFILE_PID))PROFILE_SHOWN=mine?PROFILE_ME:null;
    // A profile fetched in the last 30 seconds is current enough to show as is.
    if(!PROFILE_SHOWN||Date.now()-(PROFILE_FETCHED[PROFILE_PID||'me']||0)>30000)loadProfile();
  }
  // Accounts are in beta testing (owner, 2026-12-12): profiles, names and
  // recovery codes say so wherever they are titled.
  const head=`<div class="vhead">${mine?'Your profile':'Profile'}${ACCOUNTS_BETA_TAG}</div>`;
  const p0=PROFILE_SHOWN;
  if(!LEADERBOARD_URL){host.innerHTML=head+'<div class="empty">Profiles are unavailable right now.</div>';return}
  if(!p0){
    host.innerHTML=head+(PROFILE_FAILED===(PROFILE_PID||'me')
      ?`<div class="empty">${mine?'Your profile could not load.':'That profile could not be found.'}${PROFILE_FAIL_REASON?`<br><small>Reason: ${esc(PROFILE_FAIL_REASON)}</small>`:''}<br><button type="button" class="gamesTextLink" onclick="loadProfile()">Try again</button></div>`
      :'<div class="empty">Loading…</div>');
    return;
  }
  // Someone else's private profile (Build 1218B): the server sends only who it
  // is, so that is all that is drawn.
  if(!mine&&p0.private){
    host.innerHTML=head+`<div class="prof bd-terminal profPrivate"><div class="profShell"><header class="profHead profCard">${profileAvatarHTML(p0,'xl')}
      <div class="profWho">${profileRoleTag(p0)}<h2 class="profName">${esc(p0.name)}</h2><p class="profBio">This profile is private.</p></div></header></div></div>`;
    tagPageHeadSafe();return;
  }
  const p=profileDraftView(p0),st=p0.stats||{},lvl=st.level||{level:0,xp:0,floor:0,next:100};
  const hometown=profileHometown(p);
  const teamTheme=p.backdrop==='team'&&p.team&&typeof teamColors==='function'?teamColors(p.team):null;
  const editing=mine&&!!PROFILE_EDIT,recovering=mine&&!editing&&!!PROFILE_RECOVERY,reviewing=mine&&!editing&&!recovering&&!!(PROFILE_REVIEW||PROFILE_VISITS);
  // "Team colors" needs a team whose colours are known; otherwise the terminal look.
  const backdrop=p.backdrop==='team'?(teamTheme?'team':'terminal'):(PROFILE_BACKDROPS[p.backdrop]?p.backdrop:'terminal');
  const themeVars=teamTheme?` style="--tb:${esc(teamTheme.bg)};--tb-fg:${esc(teamTheme.fg)}"`:'';
  let h=head+(mine&&PROFILE_FLASH?`<div class="commFlash" role="status">${esc(PROFILE_FLASH)}</div>`:'')+'\u0000BAR\u0000'+`<div class="prof bd-${esc(backdrop)}"${themeVars}><div class="profShell">`;
  // The fan card (Build 1217J, owner 2026-12-17: the profile should show who
  // someone is as a fan). It takes the favourite team's colour; the player's
  // backdrop still frames the page. Its large line went in Build 1224M.
  const cardColor=p.team&&typeof teamColors==='function'?teamColors(p.team):null;
  const stamps=profileTaglineList(p);
  // The hometown has its own line under the team (owner, 2026-12-22).
  const sinceLine=p.team?`<b>${esc(homeShort(p.team))} Fan</b>${p.fanSince?` <span>since ${esc(String(p.fanSince))}</span>`:''}`
    :p.fanSince?`<b>Fan Since ${esc(String(p.fanSince))}</b>`:'';
  // Account actions sit in a bar above the framed card (owner, 2026-12-17).
  const barInner=`${mine?(editing||recovering||reviewing?'':`<div class="profBtns"><button type="button" class="profBtn" onclick="startProfileEdit()">Edit profile</button><button type="button" class="profBtn ghost" onclick="openRecovery()">Recovery code</button>${PROFILE_PICTURES_WAITING&&p0.role==='founder'?`<button type="button" class="profBtn ghost" onclick="openPictureReview()">Review pictures (${PROFILE_PICTURES_WAITING})</button>`:''}${p0.role==='founder'?'<button type="button" class="profBtn ghost" onclick="openVisitors()">Visitors</button>':''}</div>`):`<div class="profBtns"><button type="button" class="profBtn ghost" onclick="setView('players')">All fans</button>${PROFILE_ME?.role==='founder'?`${p0.picture?`<button type="button" class="profBtn ghost" onclick="moderateProfile('remove')">Remove picture</button>`:''}${p0.bio||p0.cardLine?`<button type="button" class="profBtn ghost" onclick="moderateProfile('clear-bio')">Clear text</button>`:''}`:''}</div>`}`;
  // The buttons sit in the page title row, so they take no row of their own
  // (owner, 2026-12-17: "wasted space").
  h=h.replace('\u0000BAR\u0000','');
  if(barInner.trim())h=h.replace(`${ACCOUNTS_BETA_TAG}</div>`,`${ACCOUNTS_BETA_TAG}<div class="profBar">${barInner}</div></div>`);
  h+=`<header class="profHead profCard${(lvl.level||0)>=PROFILE_FOIL_LEVEL?' foil':''}" style="${cardColor?`--card:${esc(cardColor.bg)};`:''}${profileTeamVars(p.team)}">${profileAvatarHTML(p,'xl')}
    <div class="profWho">${profileRoleTag(p)}${mine&&p0.private?'<span class="profPrivTag">Private</span>':''}<h2 class="profName">${profileInkHTML(p)}</h2>
      ${sinceLine?`<p class="profSince">${sinceLine}</p>`:''}
      ${hometown?`<p class="profSince profHome"><span>${esc(hometown)}</span></p>`:''}
      ${stamps.length||p.rival?`<p class="profStamps">${stamps.map(id=>`<span class="profStamp">${esc(PROFILE_TAGLINES[id])}</span>`).join('')}${p.rival?`<span class="profStamp">Rival: ${esc(homeShort(p.rival))}</span>`:''}</p>`:''}
      ${p.bio?`<p class="profBio">${esc(p.bio)}</p>`:''}</div>
    <div class="profLevelBox">${profilePlateHTML(lvl)}</div>
  </header>`;
  if(editing)h+=profileEditorHTML(p0);
  else if(recovering)h+=profileRecoveryHTML();
  else if(reviewing)h+=PROFILE_VISITS?profileVisitsHTML():profileReviewHTML();
  else{
    const shown=p.showcases&&p.showcases.length?p.showcases:['next','record','form','badges'];
    const lv=Number(lvl.level)||0;
    // The fan card layout (Build 1217O, owner 2026-12-17: "do the fan card,
    // the whole profile"): Fan DNA across, then the pinned pick beside the Trophy case and the season strip
    // across (1217Q); before that, Your next game beside This
    // season and the Trophy case, then the extras the player chose. No
    // sidebar -- the status rail was the most Steam-like part of the page.
    const caseHTML=k=>profileShowcaseLock(k,lv)?'':k==='bracket'?caseBracket(st,mine):k==='team'?caseTeam(p,mine):k==='top5'?caseTop5(p,mine):k==='calls'?caseCalls(st,mine)
      :k==='rivalry'?caseRivalry(p,st,mine):k==='memories'?caseMemories(st,mine):k==='scout'?caseScout(st):k==='career'?caseCareer(st):k==='ring'?caseRing(p,st):k==='debates'?caseDebates(st,mine):k==='follows'?caseFollows(p,mine):'';
    const extras=shown.filter(k=>!PROFILE_CORE_CASES.has(k));
    const built=extras.map(k=>({k,html:caseHTML(k)})).filter(x=>x.html);
    let cases='';
    for(let i=0;i<built.length;i++){
      const a=built[i];
      if(a.used)continue;
      const b=PROFILE_SMALL_CASES.has(a.k)?built.slice(i+1).find(x=>!x.used&&PROFILE_SMALL_CASES.has(x.k)):null;
      if(b){b.used=true;cases+=`<div class="profPair">${a.html}${b.html}</div>`}
      else cases+=a.html;
    }
    // A visitor never sees an empty Pinned pick; the Trophy case takes the row.
    const pinned=mine||(st.potw?.home&&st.potw?.away)?casePinned(p,st,mine):'',trophies=caseBadges(st);
    h+=`<div class="profBody">${caseDna(p,st,mine)}
      ${pinned&&trophies?`<div class="profFanGrid"><div class="profFanCol">${pinned}</div><div class="profFanCol">${trophies}</div></div>`:pinned+trophies}
      ${caseSeason(st)}
      ${cases}</div>`;
  }
  h+=`</div></div>`;
  host.innerHTML=h;
  profileMountBackdrops(host);
  if(!editing)balanceFanGrid(host);
  profilePauseOffscreen(host);
  if(VIEW==='profile'&&typeof tagPageHead==='function')tagPageHead();
  if(editing&&PROFILE_EDIT_FOCUS){const el=host.querySelector(PROFILE_EDIT_FOCUS);if(el){el.focus();if(el.setSelectionRange&&typeof el.value==='string')el.setSelectionRange(el.value.length,el.value.length)}PROFILE_EDIT_FOCUS=''}
}

// The Trophy case sits under whichever of the two columns is shorter, so
// neither ends far above the other (no empty space, owner's rule).
// Scrolling stays smooth (1217R, owner: "scrolling is a bit laggy"): the
// spinning frame and the holo plate stop while the card is off screen, so
// nothing repaints behind the page as it scrolls.
let PROFILE_CARD_OBSERVER=null;
function profilePauseOffscreen(host){
  const card=host.querySelector('.profCard');
  if(!card||typeof IntersectionObserver!=='function')return;
  PROFILE_CARD_OBSERVER?.disconnect();
  PROFILE_CARD_OBSERVER=new IntersectionObserver(es=>{for(const e of es)host.querySelector('.prof')?.classList.toggle('offscreen',!e.isIntersecting)});
  PROFILE_CARD_OBSERVER.observe(card);
}
function balanceFanGrid(host){
  const grid=host.querySelector('.profFanGrid');
  if(!grid||getComputedStyle(grid).gridTemplateColumns.split(' ').length<2)return;
  const [left,right]=grid.children;
  const movers=[...grid.querySelectorAll('.profCase.badges')];
  grid.classList.remove('even');
  if(!movers.length)return;
  // Measure natural heights: the stretch that lines the columns up would
  // otherwise make them read as equal.
  grid.classList.add('measuring');
  const height=col=>[...col.children].reduce((sum,el)=>sum+el.getBoundingClientRect().height,0)+14*Math.max(0,col.children.length-1);
  // Every placement of the movable cases (at most four); keep the closest.
  let best=null;
  for(let mask=0;mask<1<<movers.length;mask++){
    movers.forEach((el,k)=>(mask>>k&1?left:right).appendChild(el));
    const gap=Math.abs(height(left)-height(right));
    if(!best||gap<best.gap)best={gap,mask};
  }
  movers.forEach((el,k)=>(best.mask>>k&1?left:right).appendChild(el));
  grid.classList.remove('measuring');
  // Close enough to end together: the shorter column's last block takes up
  // the difference with its content centred, never a tall empty box.
  grid.classList.toggle('even',Math.abs(height(left)-height(right))<=60);
}

// The trophy case moves between the two columns only while they sit side by
// side. Crossing that width re-lays the page out (1217L, 1217O).
(function(){
  if(typeof window==='undefined'||!window.matchMedia)return;
  const mq=window.matchMedia('(max-width:1100px)');
  const relayout=()=>{if(typeof VIEW!=='undefined'&&VIEW==='profile'&&!PROFILE_EDIT&&document.querySelector('.profFanGrid'))renderProfile(true)};
  if(mq.addEventListener)mq.addEventListener('change',relayout);else if(mq.addListener)mq.addListener(relayout);
})();

// ---- Recovery codes -------------------------------------------------------------
// A code brings this profile back on another device or after clearing the
// browser; entering one here restores a profile into this browser.
function openRecovery(){
  PROFILE_EDIT=null;PROFILE_FLASH='';
  PROFILE_RECOVERY={code:'',copied:false,busy:false,err:'',input:'',restoreErr:''};
  if(VIEW!=='profile'||PROFILE_PID){setProfileId('');setView('profile')}else renderProfile(true);
}
function closeRecovery(){PROFILE_RECOVERY=null;renderProfile(true)}
function profileJoinLabel(ms){
  ms=Number(ms);
  if(!Number.isSafeInteger(ms)||ms<=0||ms>8640000000000000)return '';
  const date=new Date(ms);
  return date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
}
function profileWelcomeBadge(ms,cls,body){
  const label=profileJoinLabel(ms);
  if(!label)return body;
  const date=new Date(Number(ms));
  return `<button type="button" class="profWelcome ${cls}" aria-label="Welcome, joined ${label}"
    onclick="this.focus({preventScroll:true});this.removeAttribute('data-dismissed')"
    onkeydown="if(event.key==='Escape')this.dataset.dismissed=''"
    onpointerleave="if(!this.matches(':focus'))this.removeAttribute('data-dismissed')"
    onblur="this.removeAttribute('data-dismissed')">${body}<span class="profJoin" aria-hidden="true">Joined <time datetime="${date.toISOString().slice(0,10)}">${label}</time></span></button>`;
}
function profileDate(ms){try{return new Date(ms).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}catch(e){return ''}}
function profileRecoveryHTML(){
  const R=PROFILE_RECOVERY;
  let mine;
  if(R.code)mine=`<output class="profCode" aria-label="Your recovery code">${esc(R.code)}</output>
    <div class="profBtns"><button type="button" class="profBtn" onclick="copyRecoveryCode()">${R.copied?'Copied ✓':'Copy code'}</button></div>
    <p class="profHint">Save it somewhere safe. It won't be shown again.</p>`;
  else if(PROFILE_RECOVERY_AT)mine=`<p class="profRecLine">You made a code on <b>${esc(profileDate(PROFILE_RECOVERY_AT))}</b>.</p>
    <div class="profBtns"><button type="button" class="profBtn ghost" onclick="makeRecoveryCode()"${R.busy?' disabled':''}>Make a new code</button></div>
    <p class="profHint">A new code replaces the old one.</p>`;
  else mine=`<p class="profRecLine">Get this profile back on any device, or after clearing your browser.</p>
    <div class="profBtns"><button type="button" class="profBtn" onclick="makeRecoveryCode()"${R.busy?' disabled':''}>Make my code</button></div>`;
  return `<section class="profEditor profRecovery" aria-labelledby="profRecTitle"><h3 id="profRecTitle" class="profCaseHead">Recovery code</h3>
    <div class="profEditGrid">
      <div class="profEditCol"><div class="profField"><span>Your code</span>${mine}${R.err?`<p class="profErr" role="alert">${esc(R.err)}</p>`:''}</div></div>
      <div class="profEditCol"><label class="profField"><span>Restore a profile</span>
        <input id="profRestoreInput" type="text" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" value="${esc(R.input)}" oninput="PROFILE_RECOVERY.input=this.value" onkeydown="if(event.key==='Enter')restoreFromCode()"></label>
        ${R.restoreErr?`<p class="profErr" role="alert">${esc(R.restoreErr)}</p>`:''}
        <div class="profBtns"><button type="button" class="profBtn" onclick="restoreFromCode()"${R.busy?' disabled':''}>Restore</button></div>
        <p class="profHint">Picks made in this browser join the restored profile.</p></div>
    </div>
    <div class="profEditBar"><button type="button" class="profBtn ghost" onclick="closeRecovery()">Close</button></div></section>`;
}
async function makeRecoveryCode(){
  const R=PROFILE_RECOVERY;if(!R||R.busy)return;
  if(PROFILE_RECOVERY_AT&&!confirm('Make a new recovery code?\n\nYour old code will stop working.'))return;
  R.busy=true;R.err='';renderProfile(true);
  const d=await lbPost('recovery-create',{deviceId:deviceId(),handle:guestHandle()});
  if(PROFILE_RECOVERY!==R)return;
  R.busy=false;
  if(d&&d.ok&&d.code){R.code=d.code;R.copied=false;PROFILE_RECOVERY_AT=d.recoveryAt||Date.now()}
  else R.err=(d&&d.error)||'Could not make a code. Please try again.';
  renderProfile(true);
}
async function copyRecoveryCode(){
  const R=PROFILE_RECOVERY;if(!R?.code)return;
  try{await navigator.clipboard.writeText(R.code);R.copied=true}catch(e){R.err='Copy did not work. Select the code and copy it by hand.'}
  renderProfile(true);
}
async function restoreFromCode(){
  const R=PROFILE_RECOVERY;if(!R||R.busy)return;
  const input=document.getElementById('profRestoreInput');if(input)R.input=input.value;
  if(String(R.input).replace(/[^0-9A-Za-z]/g,'').length!==16){R.restoreErr='A code has 16 letters and numbers.';renderProfile(true);return}
  R.busy=true;R.restoreErr='';renderProfile(true);
  const d=await lbPost('recovery-redeem',{code:R.input,deviceId:deviceId(),handle:guestHandle()});
  if(PROFILE_RECOVERY!==R)return;
  R.busy=false;
  if(!d||!d.ok){R.restoreErr=(d&&d.error)||'Could not reach the server. Please try again.';renderProfile(true);return}
  applyRestore(d);
}
function applyRestore(d,flash){
  if(d.token)setAuthToken(d.token);
  if(d.deviceId){try{localStorage.setItem('matchday.device',d.deviceId)}catch(e){}}
  applyAccount(d);
  restoreOpenPicks(d.openPicks||[]);
  // Everything cached belonged to the identity this browser just left.
  PROFILE_ME=null;PROFILE_SHOWN=null;PROFILE_RECOVERY=null;PROFILE_RECOVERY_AT=null;PLAYERS=null;PLAYERS_AT=0;FAN_BOARDS={};
  if(typeof COMM_BOARD!=='undefined'){COMM_BOARD=null;COMM_FETCHED=''}
  PROFILE_FLASH=flash||`Welcome back, ${d.name||d.handle||'player'}. Your profile is restored.`;
  setProfileId('');delete VIEW_STAMPS.profile;
  if(VIEW==='profile')renderProfile();else setView('profile');
}
// Open picks come back as made, for games this page has loaded.
function restoreOpenPicks(list){
  if(!list.length||!DATA?.matches)return;
  const db=btmLoad();db.picks=db.picks||{};let changed=false;
  for(const p of list){
    const m=DATA.matches.find(x=>String(x.id)===String(p.matchId));
    if(!m||db.picks[m.id]||!['h','a','d'].includes(p.pick))continue;
    const read=typeof trdlabReadFor==='function'?trdlabReadFor(m):m.trdlab_pick;
    db.picks[m.id]={pick:p.pick,ts:Date.now(),home:m.home.name,away:m.away.name,code:{h:m.home.code,a:m.away.code},
      comp:m._comp||DATA.comp_key||p.comp||'',modelPick:read?.pick||null,marketPick:null};
    changed=true;
  }
  if(changed)btmSave(db);
}

// ---- Editing -----------------------------------------------------------------
let PROFILE_EDIT_FOCUS='';
function startProfileEdit(focus){
  const p=PROFILE_ME||PROFILE_SHOWN;if(!p)return;
  PROFILE_RECOVERY=null;PROFILE_FLASH='';
  PROFILE_EDIT={name:p.chosenName?p.name:'',avatar:p.avatar,frame:p.frame,backdrop:p.backdrop,aura:p.aura||'none',ink:p.ink||'none',tagline:p.tagline,team:p.team||'',showcases:[...(p.showcases||[])],
    badges:profileShownBadges(p.stats||{}),badgesOff:!!p.badgesOff,
    taglines:profileTaglineList(p),homeCountry:p.homeCountry||'',homeRegion:p.homeRegion||'',rival:p.rival||'',topTeams:[...(p.topTeams||[])],potw:p.potw||'',bio:p.bio||'',
    fanSince:p.fanSince?String(p.fanSince):'',memories:[...(p.memories||[])],private:!!p.private};
  PROFILE_REVIEW=null;PROFILE_VISITS=null;PROFILE_PICTURE_ERR='';
  PROFILE_EDIT_ERR=null;PROFILE_EDIT_FOCUS=focus||'#profNameInput';renderProfile(true);
  // "Pin a pick" lands on the pick list itself, not the top of the form.
  if(focus)document.querySelector(focus)?.scrollIntoView({block:'center'});
}
function cancelProfileEdit(){PROFILE_EDIT=null;PROFILE_SHEET='';PROFILE_SHEET_WAS=null;PROFILE_PIC_ADJUST=null;PROFILE_EDIT_ERR=null;PROFILE_BADGE_NOTE='';renderProfile(true)}
function profileEditSet(key,value,focus){
  if(!PROFILE_EDIT)return;
  // Picking Neon again keeps its colour; a colour swatch rewrites the frame.
  if(key==='neonColor'){key='frame';value=value==='lime'?'neon':'neon-'+value}
  else if(key==='frame'&&value==='neon'&&profileFrameParts(PROFILE_EDIT.frame).base==='neon')value=PROFILE_EDIT.frame;
  PROFILE_EDIT[key]=value;PROFILE_PEEK='';
  if(PROFILE_EDIT_ERR?.field===key)PROFILE_EDIT_ERR=null;
  PROFILE_EDIT_FOCUS=focus||'';renderProfile(true);
}
function profileEditShowcase(slot,value){
  if(!PROFILE_EDIT)return;
  const list=[...(PROFILE_EDIT.showcases||[])];
  list[slot]=value;
  // A showcase appears once; picking it in a second slot moves it there.
  PROFILE_EDIT.showcases=list.filter((v,i)=>v&&list.indexOf(v)===i).slice(0,PROFILE_SHOWCASE_MAX);
  renderProfile(true);
}
// Taglines and the top five are ordered slots. A slot keeps its place while
// editing (picking #3 first leaves #1 and #2 open; the server closes the gaps
// on save), and a value picked in a second slot moves there. Until 1216Y the
// list closed up on every pick, so #3 jumped to #1 and the next pick there
// replaced it.
function profileEditSlot(key,slot,value,max){
  if(!PROFILE_EDIT)return;
  const v=value&&value!=='none'?value:'';
  const list=Array.from({length:max},(_,i)=>(PROFILE_EDIT[key]||[])[i]||'');
  if(v)for(let i=0;i<max;i++)if(list[i]===v)list[i]='';
  list[slot]=v;
  let end=list.length;while(end&&!list[end-1])end--;
  PROFILE_EDIT[key]=list.slice(0,end);
  if(key==='topTeams'&&v)profileEditAutoShow('top5');
  if(key==='memories'&&v&&!profileShowcaseLock('memories',PROFILE_ME?.stats?.level?.level))profileEditAutoShow('memories');
  if(key==='taglines')PROFILE_EDIT.tagline=PROFILE_EDIT.taglines[0]||'none';
  if(PROFILE_EDIT_ERR?.field===key)PROFILE_EDIT_ERR=null;
  renderProfile(true);
}
// Sections (Build 1216Z, owner's direction A): one row per section with a
// switch and up/down, in place of five "Showcase" dropdowns that hid a filled
// top five until it was also picked as a showcase. Shown ones first, in order.
function profileSectionsHTML(e){
  const level=Number(PROFILE_ME?.stats?.level?.level)||0;
  // The fan card's fixed parts (next game, Fan DNA, This season, trophies)
  // always show, so only the extras have switches.
  const on=(e.showcases||[]).filter(id=>PROFILE_SHOWCASES[id]&&!PROFILE_CORE_CASES.has(id)&&!profileShowcaseLock(id,level));
  const off=Object.keys(PROFILE_SHOWCASES).filter(id=>!on.includes(id)&&!PROFILE_CORE_CASES.has(id)&&!profileShowcaseLock(id,level));
  // Locked showcases show dimmed with the level that opens them, lowest first,
  // so players see what is coming as they climb.
  const locked=Object.keys(PROFILE_SHOWCASES).filter(id=>!PROFILE_CORE_CASES.has(id)&&profileShowcaseLock(id,level)).sort((a,b)=>PROFILE_SHOWCASE_LEVELS[a]-PROFILE_SHOWCASE_LEVELS[b]);
  const lockedRow=id=>`<li class="profSection locked"><span class="profSwitch"><input type="checkbox" disabled aria-label="${esc(PROFILE_SHOWCASES[id])}, opens at level ${PROFILE_SHOWCASE_LEVELS[id]}"><i aria-hidden="true"></i>${esc(PROFILE_SHOWCASES[id])}</span><span class="profSectionLvl">LVL ${PROFILE_SHOWCASE_LEVELS[id]}</span></li>`;
  const row=(id,i)=>{
    const shown=i>=0;
    return `<li class="profSection${shown?' on':''}"><label class="profSwitch"><input type="checkbox"${shown?' checked':''} onchange="profileEditSection('${esc(id)}',this.checked)"><i aria-hidden="true"></i>${esc(PROFILE_SHOWCASES[id])}</label>
      ${shown?`<span class="profSectionMove"><button type="button" aria-label="Move ${esc(PROFILE_SHOWCASES[id])} up"${i===0?' disabled':''} onclick="profileEditSectionMove('${esc(id)}',-1)">↑</button><button type="button" aria-label="Move ${esc(PROFILE_SHOWCASES[id])} down"${i===on.length-1?' disabled':''} onclick="profileEditSectionMove('${esc(id)}',1)">↓</button></span>`:''}</li>`;
  };
  return `<div class="profField"><span>Sections on your profile</span><ul class="profSections">${on.map((id,i)=>row(id,i)).join('')}${off.map(id=>row(id,-1)).join('')}${locked.map(lockedRow).join('')}</ul></div>`;
}
function profileEditSection(id,show){
  if(!PROFILE_EDIT||!PROFILE_SHOWCASES[id]||profileShowcaseLock(id,PROFILE_ME?.stats?.level?.level))return;
  const list=(PROFILE_EDIT.showcases||[]).filter(x=>x!==id);
  if(show)list.push(id);
  PROFILE_EDIT.showcases=list.slice(0,PROFILE_SHOWCASE_MAX);
  renderProfile(true);
}
function profileEditSectionMove(id,dir){
  if(!PROFILE_EDIT)return;
  const list=[...(PROFILE_EDIT.showcases||[])],i=list.indexOf(id),j=i+dir;
  if(i<0||j<0||j>=list.length)return;
  [list[i],list[j]]=[list[j],list[i]];
  PROFILE_EDIT.showcases=list;
  renderProfile(true);
}
// Filling in a top five or pinning a pick turns its section on, so what you
// add is what you see.
function profileEditAutoShow(id){
  if(PROFILE_EDIT&&!(PROFILE_EDIT.showcases||[]).includes(id))PROFILE_EDIT.showcases=[...(PROFILE_EDIT.showcases||[]),id].slice(0,PROFILE_SHOWCASE_MAX);
}
// Pins come from this browser's own Pick 'Em picks; the server checks each one.
let PROFILE_PINNABLE=[];   // the owner's picks as the server holds them (1216ZE)
function profileFanSinceYears(){const out=[];for(let y=new Date().getFullYear();y>=PROFILE_FAN_SINCE_MIN;y--)out.push(y);return out}
// Games to remember: the owner's graded picks, as the server holds them.
// "Dec 19 · Gonzaga at Michigan State": two games between the same teams, or
// forty in a list, are told apart by their day.
function profilePickLabel(o){const day=Number(o.kickoff)?profileDay(Number(o.kickoff)):'';return day?`${day} · ${o.label}`:o.label}
function profileMemoryOptions(current){
  const out=(PROFILE_PINNABLE||[]).filter(o=>o&&o.value&&o.graded)
    .map(o=>({value:o.value,label:profilePickLabel(o)}));
  if(current&&!out.some(o=>o.value===current))out.unshift({value:current,label:'Your chosen game'});
  return out;
}
function profilePinOptions(current){
  let picks={};
  try{picks=(typeof btmLoad==='function'?btmLoad().picks:null)||{}}catch(e){}
  const out=[],seen=new Set();
  for(const o of PROFILE_PINNABLE||[]){
    if(!o||!o.value||seen.has(o.value))continue;seen.add(o.value);
    out.push({value:o.value,label:profilePickLabel(o),ts:Number(o.kickoff)||0});
  }
  const served=out.length>0;
  for(const [id,x] of Object.entries(picks)){
    const comp=x?.comp||'';if(!/^ncaa[fm]$/.test(comp)||!x.home||!x.away)continue;
    // The server's list is the one it accepts. A pick kept only in this browser
    // is offered when that list never came, or when it was made since.
    if(served&&!(Number(x.ts)>(PROFILE_FETCHED.me||0)))continue;
    const value=`${comp}:${id}`;if(seen.has(value))continue;seen.add(value);
    out.push({value,label:`${x.away} at ${x.home}`,ts:Number(x.ts)||0});
  }
  out.sort((a,b)=>b.ts-a.ts);
  if(current&&!out.some(o=>o.value===current))out.unshift({value:current,label:'Your pinned pick'});
  return out.slice(0,40);
}
// Badge choice: tick up to twelve earned badges, in the order ticked.
let PROFILE_BADGE_NOTE='';
function profileEditBadge(id){
  if(!PROFILE_EDIT)return;
  const list=[...(PROFILE_EDIT.badges||[])],at=list.indexOf(id);
  PROFILE_BADGE_NOTE='';
  if(at>=0)list.splice(at,1);
  else if(list.length>=PROFILE_BADGE_MAX)PROFILE_BADGE_NOTE=`Up to ${PROFILE_BADGE_MAX}. Untick one first.`;
  else list.push(id);
  PROFILE_EDIT.badges=list;PROFILE_EDIT_FOCUS=`[data-badge="${id}"]`;renderProfile(true);
}
function profileEditBadgesClear(){if(!PROFILE_EDIT)return;PROFILE_EDIT.badges=[];PROFILE_BADGE_NOTE='';PROFILE_EDIT_FOCUS='.profBadgeClear';renderProfile(true)}
function profileEditBadgesOn(on){if(!PROFILE_EDIT)return;PROFILE_EDIT.badgesOff=!on;PROFILE_EDIT_FOCUS='#profBadgesOn';renderProfile(true)}
function profileBadgeTiles(base,full){
  const e=PROFILE_EDIT,st=base.stats||{},earned=new Set(st.badges||[]),chosen=e.badges||[];
  const ids=[...Object.keys(PROFILE_BADGES).filter(id=>earned.has(id)),...Object.keys(PROFILE_BADGES).filter(id=>!earned.has(id))];
  const tiles=ids.map(id=>{
    const b=PROFILE_BADGES[id];
    if(!earned.has(id))return `<div class="profBadge pick">${profileBadgeImg(id)}<b>${esc(b.name)}</b><small>${esc(profileBadgeDesc(id,st,false))}</small></div>`;
    const on=chosen.includes(id);
    return `<button type="button" class="profBadge pick on${on?' sel':''}" data-badge="${esc(id)}"${id==='welcome'&&profileJoinLabel(base.memberSince)?` title="Joined ${profileJoinLabel(base.memberSince)}"`:''} role="checkbox" aria-checked="${on}" onclick="profileEditBadge('${esc(id)}')"><span class="profBadgeTick" aria-hidden="true"></span>${profileBadgeImg(id)}<b>${esc(profileBadgeName(id,st))}</b><small>${esc(profileBadgeDesc(id,st,true))}</small></button>`;
  }).join('');
  return `<div class="profBadges${e.badgesOff?' off':''}${full?' full':' shut'}">${tiles}</div>`;
}
function profileBadgePicker(base){
  const e=PROFILE_EDIT,chosen=e.badges||[];
  return `<div class="profField profBadgePick"><span>Trophies</span>
    <div class="profBadgeBar"><label class="profSwitch"><input id="profBadgesOn" type="checkbox"${e.badgesOff?'':' checked'} onchange="profileEditBadgesOn(this.checked)"><i aria-hidden="true"></i>Show badges on my profile</label>
      <span class="profBadgeCount"><b>${chosen.length} / ${PROFILE_BADGE_MAX}</b> chosen</span>
      <button type="button" class="profBadgeClear gamesTextLink" onclick="profileEditBadgesClear()">Clear all</button></div>
    ${PROFILE_BADGE_NOTE?`<p class="profErr" role="alert">${esc(PROFILE_BADGE_NOTE)}</p>`:''}
    ${profileBadgeTiles(base)}${profilePickerMore('badges',Object.keys(PROFILE_BADGES||{}).length||'','badges')}</div>`;
}
// Same shape rule as the server, for an instant answer; the server's word
// check is the one that counts.
function profileNameShapeError(name){
  const v=String(name||'').replace(/\s+/g,' ').trim();
  if(!v)return '';
  if(v.length<3||v.length>20)return 'Names are 3 to 20 characters.';
  if(!/^[A-Za-z0-9 _.'-]+$/.test(v))return "Use letters, numbers, spaces and _ . - ' only.";
  if((v.match(/[A-Za-z]/g)||[]).length<2)return 'Use at least two letters.';
  return '';
}
function profileNameInput(el){
  if(!PROFILE_EDIT)return;
  PROFILE_EDIT.name=el.value;
  const err=profileNameShapeError(el.value),slot=document.getElementById('profNameErr');
  if(PROFILE_EDIT_ERR?.field==='name')PROFILE_EDIT_ERR=null;
  if(slot){slot.textContent=err;slot.hidden=!err}
  const live=document.querySelector('#view-profile .profName .profInk')||document.querySelector('#view-profile .profName');if(live)live.textContent=el.value.trim()||PROFILE_SHOWN?.handle||'';
}
async function saveProfileEdit(){
  if(!PROFILE_EDIT||PROFILE_SAVING)return;
  const shape=profileNameShapeError(PROFILE_EDIT.name);
  if(shape){PROFILE_EDIT_ERR={field:'name',error:shape};PROFILE_EDIT_FOCUS='#profNameInput';renderProfile(true);return}
  PROFILE_SAVING=true;renderProfile(true);
  const d=await lbPost('profile-save',{deviceId:deviceId(),handle:guestHandle(),...PROFILE_EDIT});
  PROFILE_SAVING=false;
  if(d&&d.ok&&d.profile){
    PROFILE_ME=PROFILE_SHOWN=d.profile;PROFILE_EDIT=null;PROFILE_EDIT_ERR=null;
    if(d.picturesWaiting!==undefined)PROFILE_PICTURES_WAITING=d.picturesWaiting;
    rememberProfileIdentity(d.profile);
    PLAYERS_AT=0;if(typeof COMM_BOARD!=='undefined'){COMM_BOARD=null;COMM_FETCHED=''}
  }else{
    PROFILE_EDIT_ERR={field:d?.field||'',error:d?.error||'Could not save. Try again.'};
    if(d?.field==='name')PROFILE_EDIT_FOCUS='#profNameInput';
    else if(d?.field==='bio')PROFILE_EDIT_FOCUS='#profBioInput';
  }
  renderProfile(true);
}
// cols/phone set the row length so every grid fills whole rows (16 avatars in
// eights or fours, 7 frames and 7 backdrops in one row, or fours on a phone).
// Every picker in Edit profile shows one row until it is opened (owner,
// 2026-12-16: once backdrops and the rest stack up it gets too messy). Closed,
// the current choice leads the row so it is always visible.
// Each picker shows one row in the editor; "See all" opens it full size in a
// sheet over the page, with a live preview (owner, 2026-12-16: an expanded
// view for everything, so stacking choices never crowds the editor).
let PROFILE_PEEK='';  // a locked choice being looked at in the sheet but not chosen
let PROFILE_SHEET='',PROFILE_SHEET_WAS=null;  // the draft as it was when the sheet opened
const PROFILE_SHEET_TITLES={avatar:'Choose an avatar',frame:'Choose a frame',neonColor:'Choose a neon glow',backdrop:'Choose a backdrop',aura:'Choose a glow',ink:'Choose a name style',badges:'Choose badges'};
// A locked choice can be looked at; it is never put in the draft.
const PROFILE_PICKS={frame:PROFILE_FRAMES,neonColor:PROFILE_NEON_COLORS,backdrop:PROFILE_BACKDROPS,aura:PROFILE_AURAS,ink:PROFILE_INKS};
function profilePeek(key,id){
  if(!PROFILE_EDIT||!PROFILE_PICKS[key]?.[id])return;
  if(PROFILE_SHEET!==key){PROFILE_SHEET=key;PROFILE_SHEET_WAS=JSON.stringify(PROFILE_EDIT)}
  PROFILE_PEEK=id;PROFILE_EDIT_FOCUS=`.profSheet [data-peek="${id}"]`;renderProfile(true);
}
function profileSheetOpen(key){PROFILE_PEEK='';PROFILE_SHEET=key;PROFILE_SHEET_WAS=PROFILE_EDIT&&JSON.stringify(PROFILE_EDIT);PROFILE_EDIT_FOCUS='.profSheet .profChoice.on, .profSheet .profBadge.sel, .profSheetDone';renderProfile(true)}
// Cancel puts back what was chosen before the sheet opened; Done keeps it.
function profileSheetCancel(){if(PROFILE_SHEET_WAS)PROFILE_EDIT=JSON.parse(PROFILE_SHEET_WAS);PROFILE_BADGE_NOTE='';profileSheetClose()}
function profileSheetClose(){const k=PROFILE_SHEET;PROFILE_PEEK='';PROFILE_SHEET='';PROFILE_SHEET_WAS=null;PROFILE_EDIT_FOCUS=`[data-sheet="${k}"]`;renderProfile(true)}
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&PROFILE_SHEET)profileSheetCancel()});
function profilePickerMore(key,count,label){
  return `<button type="button" class="profPickerMore" data-sheet="${esc(key)}" onclick="profileSheetOpen(${esc(JSON.stringify(key))})">See all ${count}${label?' '+esc(label):''} →</button>`;
}
function profileRarityTag(id){const r=PROFILE_RARITY[id];return r?`<span class="profRarity ${esc(r.toLowerCase())}">${esc(r)}</span>`:''}
// Under the preview: the backdrop's name, how rare it is and, while it is
// locked, every condition with the player's own progress.
function profileUnlockHTML(kind,id){
  const key=PROFILE_LOCK_KIND[kind]+':'+id,locked=!!profileLock(key),rare=kind==='backdrop'?id:'';
  if(!locked&&!PROFILE_RARITY[rare])return '';
  const steps=locked?profileUnlockSteps(key):[];
  return `<div class="profUnlock" role="status"><p><b>${esc(PROFILE_PICKS[kind][id])}</b>${profileRarityTag(rare)}<span>${locked?'Locked':'Unlocked'}</span></p>
    ${steps.length?`<ul>${steps.map(s=>`<li class="${s.done?'done':''}"><span>${esc(s.label)}</span><b>${s.done?'✓ ':''}${s.have}${s.unit} / ${s.need}${s.unit}</b><i aria-hidden="true"><u style="width:${Math.round(s.have*100/s.need)}%"></u></i></li>`).join('')}</ul>`:''}</div>`;
}
const PROFILE_LOCK_KIND={frame:'frame',neonColor:'glow',backdrop:'backdrop',aura:'aura',ink:'ink'};
function profileChoiceGrid(key,options,current,render,cols,phone,full){
  let ids=Object.keys(options);
  if(!full&&ids.includes(current))ids=[current,...ids.filter(id=>id!==current)];
  // Collapsed: exactly one row, so nothing peeks out under it.
  if(!full)ids=ids.slice(0,cols);
  const grid=`<div class="profChoices${full?' full of-'+key:' shut'}" role="radiogroup" style="--cols:${cols};--cols-sm:${phone}">${ids.map(id=>{
    const on=id===current,lockKey=PROFILE_LOCK_KIND[key]?`${PROFILE_LOCK_KIND[key]}:${id}`:'',lock=lockKey?profileLock(lockKey):'';
    // A tap shows what these take, so the tile needs only the lock.
    const rare=key==='backdrop'?profileRarityTag(id):'',short=rare||['aura','ink'].includes(key)||PROFILE_SHAPED.has(id);
    if(lock)return `<button type="button" class="profChoice locked peek${PROFILE_PEEK===id?' on':''}" data-peek="${esc(id)}" aria-label="${esc(`Preview ${render.label(id)}, locked. ${profileLockTip(lockKey)}`)}" title="${esc(render.label(id)+' · '+profileLockTip(lockKey))}" onclick="profilePeek(${esc(JSON.stringify(key))},${esc(JSON.stringify(id))})">${render.html(id)}<small>${esc(render.label(id))}</small>${rare}<em class="profLock${short?' only':''}" aria-hidden="true">${short?'':esc(lock)}</em></button>`;
    return `<button type="button" class="profChoice${on?' on':''}" role="radio" aria-checked="${on}" title="${esc(render.label(id))}" onclick="profileEditSet(${esc(JSON.stringify(key))},${esc(JSON.stringify(id))})">${render.html(id)}<small>${esc(render.label(id))}</small>${rare}</button>`;
  }).join('')}</div>`;
  return grid;
}
// A picker's label row carries its "See all" link, so every block is label,
// one row of choices, and nothing under it.
function profilePickerField(label,key,options,grid){
  const n=Object.keys(options).length;
  return `<div class="profField profPickerField"><span class="profPickerHead">${label}${profilePickerMore(key,n,'')}</span>${grid}</div>`;
}
function profileSheetHTML(base,grids){
  if(!PROFILE_SHEET||!grids[PROFILE_SHEET])return '';
  const e=PROFILE_EDIT,preview={...base,...e,name:e.name||base.handle},key=PROFILE_SHEET,peek=PROFILE_PEEK;
  if(peek){if(key==='neonColor')preview.frame=peek==='lime'?'neon':'neon-'+peek;else preview[key]=peek}
  const shownBd=preview.backdrop||'terminal',tc=shownBd==='team'&&e.team&&typeof teamColors==='function'?teamColors(e.team):null;
  const look=profileFrameParts(preview.frame),shownId=key==='neonColor'?(look.base==='neon'?look.color:'lime'):key==='frame'?look.base:preview[key];
  const unlockNote=PROFILE_LOCK_KIND[key]?'<p class="profSheetNote">Tap a locked choice to preview it and see what it takes.</p>':'';
  return `<div class="profSheetBack" onclick="if(event.target===this)profileSheetClose()"><section class="profSheet" role="dialog" aria-modal="true" aria-labelledby="profSheetTitle">
    <header><h3 id="profSheetTitle">${esc(PROFILE_SHEET_TITLES[key]||'Choose')}</h3><span class="profBtns"><button type="button" class="profBtn ghost" onclick="profileSheetCancel()">Cancel</button><button type="button" class="profBtn profSheetDone" onclick="profileSheetClose()">Done</button></span></header>
    ${key==='badges'?'':`<div class="profSheetPreview${/^(backdrop|frame|aura|ink)$/.test(key)?' tall':''} prof bd-${esc(shownBd)}" style="${tc?`--tb:${esc(tc.bg)};`:''}${profileTeamVars(preview.team)}">${profileAvatarHTML(preview,'lg')}<b>${profileInkHTML(preview)}</b></div>`}
    ${PROFILE_LOCK_KIND[key]?profileUnlockHTML(key,shownId):''}${unlockNote}<div class="profSheetBody">${grids[PROFILE_SHEET]()}</div></section></div>`;
}
// Saved choices stay in the list even when today's ratings lack them, so
// saving never quietly drops a team.
function profileTeamOptions(...saved){
  let names=[];
  try{names=typeof acctRatedNames==='function'?acctRatedNames():[]}catch(e){}
  const follow=typeof favoriteTeams==='function'?favoriteTeams():[];
  return [...new Set([...saved.flat(),...follow,...names])].filter(Boolean);
}
function profileEditorHTML(base){
  const e=PROFILE_EDIT,err=PROFILE_EDIT_ERR||{};
  const fieldErr=f=>err.field===f&&err.error?`<p class="profErr" role="alert">${esc(err.error)}</p>`:'';
  const shapeErr=profileNameShapeError(e.name);
  const preview={...base,...e,name:e.name||base.handle};
  const avR={label:id=>PROFILE_AVATARS[id].label,html:id=>profileAvatarHTML({...preview,avatar:id,frame:'none'},'sm')};
  const avatars=profileChoiceGrid('avatar',PROFILE_ART_AVATARS,e.avatar,avR,8,4);
  const fp=profileFrameParts(e.frame);
  const frR={label:id=>PROFILE_FRAMES[id],html:id=>profileAvatarHTML({...preview,frame:id==='neon'&&fp.base==='neon'?e.frame:id},'sm')};
  const frames=profileChoiceGrid('frame',PROFILE_FRAMES,fp.base,frR,7,4);
  // Always shown, so the two columns stay level; a colour picked while another
  // frame is on switches to the neon frame in that colour.
  const glR={label:id=>PROFILE_NEON_COLORS[id],html:id=>`<span class="profGlowDot nc-${esc(id)}"></span>`};
  const glows=profileChoiceGrid('neonColor',PROFILE_NEON_COLORS,fp.base==='neon'?fp.color:'',glR,7,4);
  const bdR={label:id=>PROFILE_BACKDROPS[id],html:id=>`<span class="profSwatch bd-${esc(id)}"${id==='team'&&preview.team&&typeof teamColors==='function'&&teamColors(preview.team)?` style="--tb:${esc(teamColors(preview.team).bg)}"`:''}></span>`};
  const backdrops=profileChoiceGrid('backdrop',PROFILE_BACKDROPS,e.backdrop,bdR,6,3);
  const auR={label:id=>PROFILE_AURAS[id],html:id=>profileAvatarHTML({...preview,aura:id},'sm aura')};
  const inR={label:id=>PROFILE_INKS[id],html:id=>`<span class="profInkSwatch" style="${profileTeamVars(e.team)}">${profileInkHTML({name:'Aa',ink:id})}</span>`};
  const sheet=profileSheetHTML(base,{
    aura:()=>profileChoiceGrid('aura',PROFILE_AURAS,e.aura,auR,4,3,true),
    ink:()=>profileChoiceGrid('ink',PROFILE_INKS,e.ink,inR,4,3,true),
    avatar:()=>profileChoiceGrid('avatar',PROFILE_ART_AVATARS,e.avatar,avR,6,4,true),
    frame:()=>profileChoiceGrid('frame',PROFILE_FRAMES,fp.base,frR,6,4,true),
    neonColor:()=>profileChoiceGrid('neonColor',PROFILE_NEON_COLORS,fp.base==='neon'?fp.color:'',glR,6,4,true),
    backdrop:()=>profileChoiceGrid('backdrop',PROFILE_BACKDROPS,e.backdrop,bdR,4,2,true),
    badges:()=>profileBadgeTiles(base,true)});
  const teams=profileTeamOptions(e.team,e.rival,e.topTeams||[]);
  return `<section class="profEditor" aria-labelledby="profEditTitle"><h3 id="profEditTitle" class="profCaseHead">Edit profile</h3>
    <div class="profEditGrid">
      <div class="profEditCol">
        <label class="profField"><span>Name</span><input id="profNameInput" type="text" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(e.name)}" placeholder="${esc(base.handle||'Your name')}" oninput="profileNameInput(this)" onkeydown="if(event.key==='Enter')saveProfileEdit()"></label>
        <p id="profNameErr" class="profErr" role="alert"${shapeErr?'':' hidden'}>${esc(shapeErr)}</p>${err.field==='name'&&!shapeErr?fieldErr('name'):''}
        <p class="profHint">Leave empty to go by ${esc(base.handle||'your assigned name')}.</p>
        <label class="profField"><span>Description <small id="profBioCount">${(e.bio||'').length}/${PROFILE_BIO_MAX}</small></span><textarea id="profBioInput" rows="4" maxlength="${PROFILE_BIO_MAX}" spellcheck="true" placeholder="A line about you as a fan" oninput="profileBioInput(this)">${esc(e.bio||'')}</textarea></label>${fieldErr('bio')}
        <div class="profSlots ${e.homeCountry==='US'?'two':'one'}"><label class="profField"><span>Country</span><select onchange="profileEditHome(this.value,'')"><option value="">None</option>${profileCountryOptions().map(([c,n])=>`<option value="${esc(c)}"${e.homeCountry===c?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
        ${e.homeCountry==='US'?`<label class="profField"><span>State</span><select onchange="profileEditHome('US',this.value)"><option value="">None</option>${Object.entries(PROFILE_US_STATES).map(([c,n])=>`<option value="${esc(c)}"${e.homeRegion===c?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`:''}</div>${fieldErr('home')}
        <div class="profSlots two"><label class="profField"><span>Favorite team</span><select onchange="profileEditSet('team',this.value)"><option value="">None</option>${teams.map(n=>`<option value="${esc(n)}"${e.team===n?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="profField"><span>Rival</span><select onchange="profileEditSet('rival',this.value)"><option value="">None</option>${teams.filter(n=>n!==e.team).map(n=>`<option value="${esc(n)}"${e.rival===n?' selected':''}>${esc(n)}</option>`).join('')}</select></label></div>${fieldErr('team')}${fieldErr('rival')}
        <label class="profField"><span>Fan of your team since</span><select onchange="profileEditSet('fanSince',this.value)"><option value="">Not shown</option>${profileFanSinceYears().map(y=>`<option value="${y}"${String(e.fanSince)===String(y)?' selected':''}>${y}</option>`).join('')}</select></label>${fieldErr('fanSince')}
        <div class="profField"><span>Stamp on your card</span><div class="profSlots">${[0].map(i=>`<select aria-label="Stamp" onchange="profileEditSlot('taglines',${i},this.value,PROFILE_TAGLINE_MAX)"><option value="">None</option>${Object.entries(PROFILE_TAGLINES).filter(([id])=>id!=='none').map(([id,label])=>`<option value="${esc(id)}"${(e.taglines||[])[i]===id?' selected':''}>${esc(label)}</option>`).join('')}</select>`).join('')}</div></div>
        ${profileShowcaseLock('memories',PROFILE_ME?.stats?.level?.level)?'':`<div class="profField"><span>Games I'll never forget</span><div class="profSlots">${[0,1,2].map(i=>`<select aria-label="Game to remember ${i+1}" onchange="profileEditSlot('memories',${i},this.value,PROFILE_MEMORIES_MAX)"><option value="">None</option>${profileMemoryOptions((e.memories||[])[i]).map(o=>`<option value="${esc(o.value)}"${(e.memories||[])[i]===o.value?' selected':''}>${esc(o.label)}</option>`).join('')}</select>`).join('')}</div></div>${fieldErr('memories')}`}
        <label class="profField"><span>Pinned pick</span><select id="profPin" onchange="profileEditSet('potw',this.value,'#profPin')"><option value="">None</option>${profilePinOptions(e.potw).map(o=>`<option value="${esc(o.value)}"${e.potw===o.value?' selected':''}>${esc(o.label)}</option>`).join('')}</select></label>${fieldErr('potw')}
        <p class="profHint">Your side stays hidden from others until kickoff.</p>
        <div class="profField"><span>My top 5</span><div class="profSlots five">${[0,1,2,3,4].map(i=>`<select aria-label="Top five, number ${i+1}" onchange="profileEditSlot('topTeams',${i},this.value,PROFILE_TOP_MAX)"><option value="">${i+1}. None</option>${teams.map(n=>`<option value="${esc(n)}"${(e.topTeams||[])[i]===n?' selected':''}>${i+1}. ${esc(n)}</option>`).join('')}</select>`).join('')}</div></div>${fieldErr('topTeams')}
      </div>
      <div class="profEditCol">
        ${profilePictureField(base,e)}
        ${profilePickerField('Avatar','avatar',PROFILE_ART_AVATARS,avatars)}
        ${profilePickerField('Frame','frame',PROFILE_FRAMES,frames)}
        ${profilePickerField('Neon glow','neonColor',PROFILE_NEON_COLORS,glows)}
        ${profilePickerField('Backdrop','backdrop',PROFILE_BACKDROPS,backdrops)}
      </div>
    </div>
    <div class="profExtras">
      ${profilePickerField('Glow behind your picture','aura',PROFILE_AURAS,profileChoiceGrid('aura',PROFILE_AURAS,e.aura,auR,7,4))}
      ${profilePickerField('Name style','ink',PROFILE_INKS,profileChoiceGrid('ink',PROFILE_INKS,e.ink,inR,7,4))}
    </div>
    <div class="profEditWide">
      ${profileSectionsHTML(e)}
    </div>
    ${profileBadgePicker(base)}
    ${err.error&&!['name','team','rival','topTeams','potw','bio','fanSince','memories'].includes(err.field)?`<p class="profErr" role="alert">${esc(err.error)}</p>`:''}
    ${sheet}<label class="profSwitch profPrivacy"><input id="profPrivateOn" type="checkbox"${e.private?' checked':''} onchange="PROFILE_EDIT.private=this.checked"><i aria-hidden="true"></i><span><b>Private profile</b> Other players see only your name and picture, and you're left off Players.</span></label>${profileAccountHTML()}<div class="profEditBar"><button type="button" class="profBtn ghost" onclick="cancelProfileEdit()">Cancel</button><button type="button" class="profBtn" onclick="saveProfileEdit()"${PROFILE_SAVING?' aria-busy="true"':''}>${PROFILE_SAVING?'Saving…':'Save profile'}</button></div>
  </section>`;
}

// Sign out and Delete account, at the end of Edit profile (owner, 2026-12-22).
function profileAccountHTML(){
  if(!ACCOUNT.signedIn)return '';
  return `<section class="profAccount" aria-label="Account"><span><b>Account</b> Signed in. Your profile and picks are saved to it.</span>
    <div class="profBtns"><button type="button" class="profBtn ghost" onclick="signOut()">Sign out</button><button type="button" class="profBtn ghost danger" onclick="deleteAccount()">Delete account</button></div>
    ${ACCOUNT_ERROR?`<p class="profErr" role="alert">${esc(ACCOUNT_ERROR)}</p>`:''}</section>`;
}

// ---- Description and picture (Build 1216J) -----------------------------------
// Checked on the server by the same filter as names; links, emails, @handles
// and phone numbers are refused there too.
const PROFILE_BIO_MAX=160;
function profileBioInput(el){
  if(!PROFILE_EDIT)return;
  PROFILE_EDIT.bio=el.value;
  const n=document.getElementById('profBioCount');if(n)n.textContent=`${el.value.length}/${PROFILE_BIO_MAX}`;
  if(PROFILE_EDIT_ERR?.field==='bio'){PROFILE_EDIT_ERR=null;const e=el.closest('.profField')?.nextElementSibling;if(e?.classList.contains('profErr'))e.remove()}
}
function profilePictureField(base,e){
  const has=!!(base.pictureData||base.picture),on=e.avatar==='photo'&&has;
  const status=base.pictureStatus==='pending'?'Waiting for approval. Only you can see it until then.':'';
  const preview=has?profileAvatarHTML({...base,avatar:'photo',frame:'none'},'sm'):'<span class="profPicEmpty" aria-hidden="true">+</span>';
  if(PROFILE_PIC_ADJUST)return profilePictureAdjustHTML();
  return `<div class="profField"><span>Your picture</span>
    <div class="profPicRow">
      <button type="button" class="profChoice${on?' on':''}" aria-pressed="${on}" ${has?`onclick="profileEditSet('avatar','photo')"`:'disabled'} title="Use your picture">${preview}<small>${has?'Use it':'None yet'}</small></button>
      <div class="profPicActions">
        <label class="profBtn ghost profPicUpload${PROFILE_PICTURE_BUSY?' busy':''}">${PROFILE_PICTURE_BUSY?'Checking…':has?'Change picture':'Upload picture'}<input type="file" accept="image/jpeg,image/png,image/webp" onchange="profilePickPicture(this)"${PROFILE_PICTURE_BUSY?' disabled':''}></label>
        ${has?`<button type="button" class="profBtn ghost" onclick="profileRemovePicture()"${PROFILE_PICTURE_BUSY?' disabled':''}>Remove</button>`:''}
      </div>
    </div>
    ${PROFILE_PICTURE_ERR?`<p class="profErr" role="alert">${esc(PROFILE_PICTURE_ERR)}</p>`:status?`<p class="profHint">${esc(status)}</p>`:'<p class="profHint">Every picture is checked before others can see it.</p>'}
  </div>`;
}
// The page crops the picture square and shrinks it to 256x256 before sending
// it, so the original (and its location data) never leaves the device.
// crop is the square the player framed, in the file's own pixels; without one
// the centre square is used.
async function profilePictureJpeg(file,crop){
  const bmp=await createImageBitmap(file);
  const min=Math.min(bmp.width,bmp.height);
  if(min<64)throw new Error('small');
  const side=crop?crop.side:min,sx=crop?crop.sx:(bmp.width-side)/2,sy=crop?crop.sy:(bmp.height-side)/2;
  const c=document.createElement('canvas');c.width=c.height=256;
  const g=c.getContext('2d');g.fillStyle='#0c1118';g.fillRect(0,0,256,256);
  g.imageSmoothingQuality='high';
  g.drawImage(bmp,sx,sy,side,side,0,0,256,256);
  if(bmp.close)bmp.close();
  let q=.86,data=c.toDataURL('image/jpeg',q);
  while(data.length>78000&&q>.4){q-=.12;data=c.toDataURL('image/jpeg',q)}
  return data;
}
// Automatic picture check (Build 1216P): NSFWJS (MIT) with its small
// MobileNetV2 model, served from assets/nsfw and loaded only when a player
// picks a picture. It runs on the player's device; clearly explicit pictures
// are refused before upload. It can be bypassed, so every picture still waits
// for the founder's approval on the server.
const PROFILE_NSFW_BLOCK=.5;
let PROFILE_NSFW=null;
function profileNsfwModel(){
  if(!PROFILE_NSFW)PROFILE_NSFW=new Promise((ok,no)=>{
    if(window.nsfwjs)return ok();
    const s=document.createElement('script');s.src='assets/nsfw/nsfwjs.min.js';s.async=true;
    s.onload=ok;s.onerror=()=>no(new Error('nsfw script'));document.head.appendChild(s);
  }).then(()=>window.nsfwjs.load('assets/nsfw/model/model.json',{size:224}))
    .catch(e=>{PROFILE_NSFW=null;throw e});
  return PROFILE_NSFW;
}
async function profilePictureFlagged(dataUrl){
  let model;
  try{model=await profileNsfwModel()}catch(e){return false}
  const img=new Image();
  await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=dataUrl});
  const scores={};
  for(const r of await model.classify(img,5))scores[r.className]=r.probability;
  return (scores.Porn||0)+(scores.Hentai||0)>=PROFILE_NSFW_BLOCK;
}
async function profilePickPicture(input){
  const file=input.files&&input.files[0];input.value='';
  if(!file||PROFILE_PICTURE_BUSY)return;
  PROFILE_PICTURE_ERR='';
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)){PROFILE_PICTURE_ERR='Use a JPEG, PNG or WebP picture.';renderProfile(true);return}
  if(file.size>15e6){PROFILE_PICTURE_ERR='That picture is too large. Try one under 15 MB.';renderProfile(true);return}
  let size;
  try{const bmp=await createImageBitmap(file);size={w:bmp.width,h:bmp.height};if(bmp.close)bmp.close()}
  catch(e){PROFILE_PICTURE_ERR='That picture could not be read. Try another.';renderProfile(true);return}
  if(Math.min(size.w,size.h)<64){PROFILE_PICTURE_ERR='That picture is too small. Try a bigger one.';renderProfile(true);return}
  const a={file,url:URL.createObjectURL(file),w:size.w,h:size.h,zoom:1};
  const s=profilePicScale(a);a.x=(PROFILE_PIC_VIEW-a.w*s)/2;a.y=(PROFILE_PIC_VIEW-a.h*s)/2;
  PROFILE_PIC_ADJUST=a;renderProfile(true);
  document.querySelector('.profPicCrop')?.focus();
  profileNsfwModel().catch(()=>{});
}
function profilePicScale(a){return PROFILE_PIC_VIEW/Math.min(a.w,a.h)*a.zoom}
function profilePicClamp(a){
  const s=profilePicScale(a);
  a.x=Math.min(0,Math.max(PROFILE_PIC_VIEW-a.w*s,a.x));
  a.y=Math.min(0,Math.max(PROFILE_PIC_VIEW-a.h*s,a.y));
}
function profilePicPlace(){
  const a=PROFILE_PIC_ADJUST,img=document.querySelector('.profPicCrop img');
  if(!a||!img)return;
  profilePicClamp(a);const s=profilePicScale(a);
  img.style.width=a.w*s+'px';img.style.height=a.h*s+'px';
  img.style.transform=`translate(${a.x}px,${a.y}px)`;
  const z=document.getElementById('profPicZoom');if(z)z.value=a.zoom;
}
function profilePicZoom(value,cx,cy){
  const a=PROFILE_PIC_ADJUST;if(!a)return;
  const before=profilePicScale(a);
  cx=cx??PROFILE_PIC_VIEW/2;cy=cy??PROFILE_PIC_VIEW/2;
  a.zoom=Math.min(4,Math.max(1,+value||1));
  const after=profilePicScale(a);
  // Keep the point under the cursor (or the centre) where it is.
  a.x=cx-(cx-a.x)*after/before;a.y=cy-(cy-a.y)*after/before;
  profilePicPlace();
}
function profilePicDragStart(ev){
  const a=PROFILE_PIC_ADJUST;if(!a)return;
  ev.preventDefault();
  const box=ev.currentTarget;box.setPointerCapture?.(ev.pointerId);
  const start={px:ev.clientX,py:ev.clientY,x:a.x,y:a.y};
  const move=e=>{a.x=start.x+e.clientX-start.px;a.y=start.y+e.clientY-start.py;profilePicPlace()};
  const end=()=>{box.removeEventListener('pointermove',move);box.removeEventListener('pointerup',end);box.removeEventListener('pointercancel',end)};
  box.addEventListener('pointermove',move);box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
}
function profilePicWheel(ev){
  const a=PROFILE_PIC_ADJUST;if(!a)return;
  ev.preventDefault();
  const r=ev.currentTarget.getBoundingClientRect();
  profilePicZoom(a.zoom*(ev.deltaY<0?1.1:1/1.1),ev.clientX-r.left,ev.clientY-r.top);
}
function profilePicKey(ev){
  const a=PROFILE_PIC_ADJUST;if(!a)return;
  const step=ev.shiftKey?20:6,moves={ArrowLeft:[step,0],ArrowRight:[-step,0],ArrowUp:[0,step],ArrowDown:[0,-step]};
  if(moves[ev.key]){ev.preventDefault();a.x+=moves[ev.key][0];a.y+=moves[ev.key][1];profilePicPlace()}
  else if(ev.key==='+'||ev.key==='='){ev.preventDefault();profilePicZoom(a.zoom*1.1)}
  else if(ev.key==='-'){ev.preventDefault();profilePicZoom(a.zoom/1.1)}
}
function profilePictureAdjustHTML(){
  const a=PROFILE_PIC_ADJUST;profilePicClamp(a);const s=profilePicScale(a);
  return `<div class="profField"><span>Your picture</span>
    <div class="profPicAdjust">
      <div class="profPicCrop" tabindex="0" role="img" aria-label="Your picture. Drag or use the arrow keys to move it, plus and minus to zoom." onpointerdown="profilePicDragStart(event)" onwheel="profilePicWheel(event)" onkeydown="profilePicKey(event)"><img src="${esc(a.url)}" alt="" draggable="false" style="width:${a.w*s}px;height:${a.h*s}px;transform:translate(${a.x}px,${a.y}px)"></div>
      <div class="profPicAdjustSide">
        <label class="profPicZoom"><span>Zoom</span><input id="profPicZoom" type="range" min="1" max="4" step="0.01" value="${a.zoom}" oninput="profilePicZoom(this.value)"${PROFILE_PICTURE_BUSY?' disabled':''}></label>
        <p class="profHint">Drag the picture so your face sits inside the circle.</p>
        <div class="profPicActions">
          <button type="button" class="profBtn" onclick="profileSaveAdjusted()"${PROFILE_PICTURE_BUSY?' disabled':''}>${PROFILE_PICTURE_BUSY?'Checking…':'Save picture'}</button>
          <button type="button" class="profBtn ghost" onclick="profileCancelAdjust()"${PROFILE_PICTURE_BUSY?' disabled':''}>Cancel</button>
        </div>
      </div>
    </div>
    ${PROFILE_PICTURE_ERR?`<p class="profErr" role="alert">${esc(PROFILE_PICTURE_ERR)}</p>`:''}
  </div>`;
}
function profileCancelAdjust(){
  if(PROFILE_PIC_ADJUST)URL.revokeObjectURL(PROFILE_PIC_ADJUST.url);
  PROFILE_PIC_ADJUST=null;PROFILE_PICTURE_ERR='';renderProfile(true);
}
async function profileSaveAdjusted(){
  const a=PROFILE_PIC_ADJUST;
  if(!a||PROFILE_PICTURE_BUSY)return;
  profilePicClamp(a);const s=profilePicScale(a);
  const side=Math.min(a.w,a.h,PROFILE_PIC_VIEW/s);
  const crop={side,sx:Math.min(a.w-side,Math.max(0,-a.x/s)),sy:Math.min(a.h-side,Math.max(0,-a.y/s))};
  PROFILE_PICTURE_BUSY=true;PROFILE_PICTURE_ERR='';renderProfile(true);
  let d=null;
  try{
    const image=await profilePictureJpeg(a.file,crop);
    d=await profilePictureFlagged(image)
      ?{ok:false,error:'That picture is not allowed. Choose another.'}
      :await lbPost('picture-upload',{deviceId:deviceId(),handle:guestHandle(),image});
  }catch(e){d={ok:false,error:e?.message==='small'?'That picture is too small. Try a bigger one.':'That picture could not be read. Try another.'}}
  PROFILE_PICTURE_BUSY=false;
  if(d&&d.ok&&d.profile){
    URL.revokeObjectURL(a.url);PROFILE_PIC_ADJUST=null;
    profileApplyOwn(d);
    if(PROFILE_EDIT)PROFILE_EDIT.avatar='photo';
  }else PROFILE_PICTURE_ERR=d?.error||'Could not upload. Try again.';
  renderProfile(true);
}
async function profileRemovePicture(){
  if(PROFILE_PICTURE_BUSY)return;
  PROFILE_PICTURE_BUSY=true;PROFILE_PICTURE_ERR='';renderProfile(true);
  const d=await lbPost('picture-remove',{deviceId:deviceId(),handle:guestHandle()});
  PROFILE_PICTURE_BUSY=false;
  if(d&&d.ok&&d.profile){
    profileApplyOwn(d);
    if(PROFILE_EDIT&&PROFILE_EDIT.avatar==='photo')PROFILE_EDIT.avatar='mono-lime';
  }else PROFILE_PICTURE_ERR=d?.error||'Could not remove it. Try again.';
  renderProfile(true);
}
function profileApplyOwn(d){
  PROFILE_ME=PROFILE_SHOWN=d.profile;rememberProfileIdentity(d.profile);
  if(d.picturesWaiting!==undefined)PROFILE_PICTURES_WAITING=d.picturesWaiting;
  PLAYERS_AT=0;
}

// The founder's review list: pictures wait here, unseen by anyone else, until
// approved. Remove deletes one; Block also stops that profile uploading again.
async function openPictureReview(){
  PROFILE_EDIT=null;PROFILE_RECOVERY=null;
  PROFILE_VISITS=null;PROFILE_REVIEW={queue:null,busy:true,err:''};renderProfile(true);
  const d=await lbPost('picture-queue',{deviceId:deviceId(),handle:guestHandle()});
  if(!PROFILE_REVIEW)return;
  PROFILE_REVIEW={queue:d&&d.ok?d.queue:[],busy:false,err:d&&d.ok?'':'Could not load the pictures. Try again.'};
  PROFILE_PICTURES_WAITING=(PROFILE_REVIEW.queue||[]).length;
  renderProfile(true);
}
function closePictureReview(){PROFILE_REVIEW=null;renderProfile(true)}
async function reviewPicture(pid,act){
  if(!PROFILE_REVIEW||PROFILE_REVIEW.busy)return;
  PROFILE_REVIEW.busy=true;renderProfile(true);
  const d=await lbPost('moderate',{deviceId:deviceId(),handle:guestHandle(),pid,act});
  if(!PROFILE_REVIEW)return;
  PROFILE_REVIEW={queue:d&&d.ok?d.queue:PROFILE_REVIEW.queue,busy:false,err:d&&d.ok?'':'That did not work. Try again.'};
  PROFILE_PICTURES_WAITING=(PROFILE_REVIEW.queue||[]).length;PLAYERS_AT=0;
  renderProfile(true);
}
function profileReviewHTML(){
  const R=PROFILE_REVIEW,list=R.queue||[];
  const items=list.map(x=>`<li class="profReviewItem"><img src="${esc(x.image)}" alt="Picture from ${esc(x.name)}" width="96" height="96">
    <div><button type="button" class="gamesTextLink" onclick="openProfile(${esc(JSON.stringify(x.pid))})">${esc(x.name)}</button><small>${esc(profileDate(x.uploadedAt))}</small></div>
    <div class="profBtns"><button type="button" class="profBtn" onclick="reviewPicture(${esc(JSON.stringify(x.pid))},'approve')"${R.busy?' disabled':''}>Approve</button><button type="button" class="profBtn ghost" onclick="reviewPicture(${esc(JSON.stringify(x.pid))},'remove')"${R.busy?' disabled':''}>Remove</button><button type="button" class="profBtn ghost" onclick="reviewPicture(${esc(JSON.stringify(x.pid))},'block')"${R.busy?' disabled':''}>Block uploads</button></div></li>`).join('');
  return `<section class="profEditor profReview" aria-labelledby="profReviewTitle"><h3 id="profReviewTitle" class="profCaseHead">Pictures to review</h3>
    ${R.err?`<p class="profErr" role="alert">${esc(R.err)}</p>`:''}
    ${R.queue===null?'<p class="profHint">Loading…</p>':items?`<ul class="profReviewList">${items}</ul>`:'<p class="profHint">Nothing waiting. Every picture has been reviewed.</p>'}
    <div class="profEditBar"><button type="button" class="profBtn ghost" onclick="closePictureReview()">Done</button></div>
  </section>`;
}
// The visitor totals (Build 1229T), for the founder only: the server refuses
// anyone else. Opening them leaves this browser out of the count from then on.
async function openVisitors(){
  PROFILE_EDIT=null;PROFILE_RECOVERY=null;PROFILE_REVIEW=null;
  PROFILE_VISITS={busy:true};renderProfile(true);
  const d=await lbPost('visits',{deviceId:deviceId(),handle:guestHandle()});
  if(!PROFILE_VISITS)return;
  PROFILE_VISITS=d&&d.ok?d:{err:'Could not load the visitors. Try again.'};
  if(d&&d.ok){try{localStorage.setItem('matchday.notCounted','1')}catch(e){}}
  renderProfile(true);
}
function closeVisitors(){PROFILE_VISITS=null;renderProfile(true)}
function profileVisitsHTML(){
  const V=PROFILE_VISITS,all=d=>d.firstTime+d.cameBack,sum=(list,f)=>list.reduce((n,d)=>n+f(d),0);
  const label=(iso,o)=>new Date(iso+'T12:00:00').toLocaleDateString('en-US',o||{month:'short',day:'numeric'});
  let body=V.err?`<p class="profErr" role="alert">${esc(V.err)}</p>`:'<p class="profHint">Loading…</p>';
  if(V.days){
    const days=V.days,week=days.slice(-7),before=days.slice(-14,-7),n=sum(week,all),was=sum(before,all),back=sum(week,d=>d.cameBack),top=Math.max(1,...days.map(all));
    const best=days.reduce((a,b)=>all(b)>all(a)?b:a),counted=V.since&&V.since<=before[0].day;
    const stat=(k,v,note)=>`<div class="profStat"><span>${k}</span><b>${v}</b><em class="plain">${note}</em></div>`;
    body=`<div class="profStats">${stat('Today',all(days[29]),`${days[29].cameBack} came back`)}${stat('Last 7 days',n,counted?`${was} the week before`:V.since?`Counting since ${label(V.since)}`:'Counting starts now')}${stat('Came back',n?Math.round(back/n*100)+'%':'–','Last 7 days')}${stat('Busiest day',all(best)||'–',all(best)?label(best.day,{weekday:'short',month:'short',day:'numeric'}):'Last 30 days')}</div>
    <div class="visitChart"><div class="visitKey"><span><i></i>First visit</span><span><i class="back"></i>Came back</span></div>
      <div class="visitBars" role="img" aria-label="Visits a day over the last 30 days. Most in a day: ${all(best)}.">${days.map(d=>`<span title="${label(d.day)}: ${all(d)} visit${all(d)===1?'':'s'}, ${d.cameBack} came back"><i style="height:${d.firstTime/top*100}%"></i><i class="back" style="height:${d.cameBack/top*100}%"></i></span>`).join('')}</div>
      <div class="visitDays"><span>${label(days[0].day)}</span><span>${label(days[15].day)}</span><span>Today</span></div></div>${V.paused?'<p class="profErr">The count is paused until next month to save database hours.</p>':''}`;
  }
  return `<section class="profEditor profVisits" aria-labelledby="profVisitsTitle"><h3 id="profVisitsTitle" class="profCaseHead">Visitors</h3>${body}
    <div class="profEditBar"><button type="button" class="profBtn ghost" onclick="closeVisitors()">Done</button></div>
  </section>`;
}
// Founder tools on someone else's profile.
async function moderateProfile(act){
  const pid=PROFILE_SHOWN?.pid;if(!pid||PROFILE_ME?.role!=='founder')return;
  const d=await lbPost('moderate',{deviceId:deviceId(),handle:guestHandle(),pid,act});
  if(d&&d.ok){PLAYERS_AT=0;PROFILE_SHOWN=null;renderProfile()}
}

// ---- Community -------------------------------------------------------------
function setPlayersQuery(v){PLAYERS_QUERY=String(v||'');renderPlayersList()}
function setPlayersSort(v){PLAYERS_SORT=v;loadFanBoard(fansPeriod());renderPlayers(true)}
// The full board (Build 1229M). Places come from the server's own leaderboard,
// the one Pick 'Em shows five of, so the two pages cannot disagree.
let FAN_BOARDS={};
function fansPeriod(){return PLAYERS_SORT==='week'?'week':'all'}
function fansNeeded(period){return period==='week'?3:10}
function openFansBoard(period){PLAYERS_QUERY='';PLAYERS_SORT=period==='week'?'week':'season';setView('players')}
async function loadFanBoard(period,force){
  const had=FAN_BOARDS[period];
  if(!LEADERBOARD_URL||had?.busy||(!force&&had?.rows&&Date.now()-had.at<60000))return;
  const next=FAN_BOARDS[period]={rows:had?.rows||null,at:had?.at||0,busy:true,failed:false};
  const rows=await fetchLeaderboard(period);
  next.busy=false;
  if(rows){next.rows=rows;next.at=Date.now()}else next.failed=true;
  if(FAN_BOARDS[period]===next&&VIEW==='players')renderPlayersList();
}
function fansRetry(){loadPlayers(true);loadFanBoard(fansPeriod(),true);renderPlayersList()}
// Every fan with a place in this period; those still short of one say how many
// rated picks are left (rated: graded, with the model's chance on record). `season` keeps the season's record beside a week's.
function fansRanked(period){
  const need=fansNeeded(period),known=new Map((PLAYERS||[]).map(p=>[p.pid,p])),seen=new Set();let place=0;
  const listed=(FAN_BOARDS[period].rows||[]).map(r=>{
    seen.add(r.pid);const p=known.get(r.pid)||{...r,name:r.name||r.handle},on=r.qualified!==false;
    return {...p,season:p,graded:r.graded,hits:r.hits,rating:on?r.rating??null:null,place:on?++place:0,left:on?0:Math.max(1,need-(r.rated??r.graded))};
  });
  return [...listed,...(PLAYERS||[]).filter(p=>!seen.has(p.pid)).map(p=>({...p,season:p,graded:0,hits:0,place:0,left:need}))];
}
function playersFiltered(){
  const q=PLAYERS_QUERY.trim().toLowerCase();
  const list=fansRanked(fansPeriod()).filter(p=>!q||String(p.name).toLowerCase().includes(q)||String(p.team||'').toLowerCase().includes(q));
  if(PLAYERS_SORT==='new')list.sort((a,b)=>(b.memberSince||0)-(a.memberSince||0));
  else if(PLAYERS_SORT==='level')list.sort((a,b)=>(b.level||0)-(a.level||0)||(b.picks||0)-(a.picks||0));
  return list;
}
// The card takes the fan's team colour, like the profile it opens (1224).
function fanCardColor(p){const c=p.team&&typeof teamColors==='function'?teamColors(p.team):null;return c?` style="--card:${esc(c.bg)}"`:''}
function fanTeamLabel(p){return p.team?`${esc(homeShort(p.team))} Fan`:'Matchday player'}
function fanWait(p){return `${p.left} more rated pick${p.left===1?'':'s'} for a place`}
function fanRating(p){return p.rating==null?'–':String(Math.round(p.rating))}
function fanOpen(p){return p.pid?` onclick="openProfile(${esc(JSON.stringify(p.pid))})"`:' disabled'}
function fanForm(p){
  const form=Array.isArray(p.form)?p.form:[],right=form.filter(Boolean).length;
  return form.length?`<span class="playerForm" role="img" aria-label="${right} right of the last ${form.length}">${form.map(hit=>`<u${hit?' class="hit"':''}></u>`).join('')}</span>`:'–';
}
// The numbers a card and a row both show: this week's beside the season's, or
// the season's beside each sport's.
function fanNumbers(p){
  const week=fansPeriod()==='week',rec=x=>x?.graded?profileRecord(x):'–',s=p.season||p;
  return {
    rating:[fanRating(p),'Pick rating'],record:[rec(p),week?'This week':'Record'],rate:[p.graded?profilePct(p.hits,p.graded):'–','Hit rate'],
    a:week?[rec(s),'Season']:[rec(p.bySport?.ncaaf),'Football'],
    b:week?[s.graded?profilePct(s.hits,s.graded):'–','Season rate']:[rec(p.bySport?.ncaam),'Basketball'],
    form:[fanForm(p),'Last 5'],
  };
}
function playerCardHTML(p){
  const me=p.pid&&p.pid===myProfileId(),n=fanNumbers(p),cell=([value,label],cls='')=>`<span><b${cls?` class="${cls}"`:''}>${value}</b><i>${label}</i></span>`;
  return `<button type="button" class="playerCard${me?' me':''}"${fanCardColor(p)}${fanOpen(p)}><span class="fanFace">${p.place?`<span class="fanPlace${p.place===1?' first':''}" role="img" aria-label="Place ${p.place}">${p.place}</span>`:''}${profileAvatarHTML(p,'md')}</span>
    <span class="playerWho">${profileRoleTag(p,'sm')}<b>${esc(p.name)}</b><small>${fanTeamLabel(p)}</small>${p.place?'':`<small class="fanWait">${fanWait(p)}</small>`}</span>
    ${profileLevelBadge(p.level,'lg')}
    <span class="playerNums">${cell(n.rating,p.place?'win':'')}${cell(n.record)}${cell(n.rate)}${cell(n.a)}${cell(n.b)}${cell(n.form)}</span></button>`;
}
// From the fourth fan down: one row each, the same numbers.
function fanRowHTML(p){
  const me=p.pid&&p.pid===myProfileId(),n=fanNumbers(p);
  return `<button type="button" class="fanRow${me?' me':''}"${fanOpen(p)}><span class="fanNo">${p.place||'–'}</span><span class="fanWho">${profileAvatarHTML(p,'md')}<span class="fanName"><b>${esc(p.name)}</b><small>${p.place?fanTeamLabel(p):fanWait(p)}</small></span></span><span class="fanNum fanRec">${n.record[0]}</span><span class="fanNum fanRate${p.place?' win':''}">${n.rating[0]}</span><span class="fanNum fanWide">${n.rate[0]}</span><span class="fanNum fanWide">${n.a[0]}</span><span class="fanNum fanWide">${n.b[0]}</span><span class="fanFormCell">${n.form[0]}</span><span class="fanLevel">${profileLevelBadge(p.level)}</span></button>`;
}
function fansTableHTML(list){
  if(!list.length)return '';
  const n=fanNumbers(list[0]);
  return `<div class="fanTable"><div class="fanRow fanCols" aria-hidden="true"><span></span><span>Fan</span><span>${n.record[1]}</span><span>Pick rating</span><span class="fanWide">Hit rate</span><span class="fanWide">${n.a[1]}</span><span class="fanWide">${n.b[1]}</span><span class="fanFormCell">Last 5</span><span class="fanLevel">Level</span></div>${list.map(fanRowHTML).join('')}</div>`;
}
// While the first five places are not all taken, the next one invites a pick.
function fansOpenPlaceHTML(list){
  const period=fansPeriod(),next=list.filter(p=>p.place).length+1;
  if(PLAYERS_QUERY.trim()||!['season','week'].includes(PLAYERS_SORT)||next>5)return '';
  return `<button type="button" class="fanOpenPlace" onclick="setView('community')"><span><b>${['1st','2nd','3rd','4th','5th'][next-1]} place is open</b><small>${fansNeeded(period)} rated picks${period==='week'?' this week':''} get you on the board.</small></span><em>Make picks <span aria-hidden="true">→</span></em></button>`;
}
function renderPlayersList(){
  const box=document.getElementById('fansBoard');if(!box)return;
  const board=FAN_BOARDS[fansPeriod()],count=document.getElementById('playersCount');
  if(PLAYERS===null||!board?.rows){
    const failed=PLAYERS===null&&PLAYERS_FAILED||board?.failed;
    box.innerHTML=failed?`<div class="empty">Fans could not load.<br><button type="button" class="gamesTextLink" onclick="fansRetry()">Try again</button></div>`:`<div class="empty">Loading…</div>`;
    if(count)count.textContent='';return;
  }
  const list=playersFiltered();
  box.innerHTML=(list.length?`<div class="playersGrid">${list.slice(0,3).map(playerCardHTML).join('')}</div>${fansTableHTML(list.slice(3))}`:`<div class="empty">${PLAYERS_QUERY?'No fans match that search.':'No fans yet. Make a pick to join.'}</div>`)+fansOpenPlaceHTML(list);
  if(count)count.textContent=`${list.length} fan${list.length===1?'':'s'}`;
}
function renderPlayers(fromFetch){
  const host=$('#view-players');if(!host)return;
  if(!fromFetch){loadPlayers();loadFanBoard(fansPeriod())}
  if(!PROFILE_ME&&!PROFILE_LOADING)loadProfileQuietly();
  const me=PROFILE_ME,sortBtn=(id,label)=>`<button type="button" class="lbTab${PLAYERS_SORT===id?' on':''}" aria-pressed="${PLAYERS_SORT===id}" onclick="setPlayersSort('${id}')">${esc(label)}</button>`;
  let h=`<div class="vhead">Fans${ACCOUNTS_BETA_TAG}</div>`;
  h+=`<div class="playersTop">`;
  h+=me
    ?`<button type="button" class="playerMe" onclick="openMyProfile()">${profileAvatarHTML(me,'md')}<span class="playerWho"><small>You</small><b>${esc(me.name)}</b></span>${profileLevelBadge(me.stats?.level?.level||0)}<span class="playerMeGo">Your profile →</span></button>`
    :`<button type="button" class="playerMe" onclick="openMyProfile()"><span class="playerWho"><small>You</small><b>${esc(myShownName()||'Guest')}</b></span><span class="playerMeGo">Your profile →</span></button>`;
  h+=`<div class="playersTools"><input type="search" class="playersSearch" placeholder="Search fans or teams" aria-label="Search fans" value="${esc(PLAYERS_QUERY)}" oninput="setPlayersQuery(this.value)"><div class="lbTabs" role="group" aria-label="Sort fans">${sortBtn('season','Season')}${sortBtn('week','This week')}${sortBtn('level','Level')}${sortBtn('new','Newest')}</div><span id="playersCount" class="playersCount"></span></div></div>`;
  if(!LEADERBOARD_URL)h+=`<div class="empty">Community is unavailable right now.</div>`;
  else h+=`<div id="fansBoard"></div>`;
  host.innerHTML=h;
  renderPlayersList();
  if(VIEW==='players'&&typeof tagPageHead==='function')tagPageHead();
}
async function loadProfileQuietly(){
  if(!LEADERBOARD_URL||PROFILE_LOADING)return;
  PROFILE_LOADING='me-quiet';
  const d=await lbPost('profile-mine',{deviceId:deviceId(),handle:guestHandle()});
  PROFILE_LOADING='';
  if(d&&d.ok&&d.profile){PROFILE_ME=d.profile;rememberProfileIdentity(d.profile);if(VIEW==='players')renderPlayers(true)}
}
