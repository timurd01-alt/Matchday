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
const PROFILE_FRAMES={none:'No border',lime:'Lime',gold:'Gold',ice:'Ice',ember:'Ember',neon:'Neon',pixel:'Pixel',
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
const PROFILE_SHOWCASE_LEVELS={rivalry:50,memories:75,scout:125,career:150,ring:300};
const PROFILE_FOIL_LEVEL=250,PROFILE_FAN_SINCE_MIN=1930;
function profileShowcaseLock(id,level){const need=PROFILE_SHOWCASE_LEVELS[id]||0;return (Number(level)||0)>=need?0:need}
// Fixed parts of the fan card layout; never in the extras list.
const PROFILE_CORE_CASES=new Set(['next','potw','dna','diary','record','form','badges']);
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
  PROFILE_EDIT=null;PROFILE_PEEK=null;profileDropAdjust();PROFILE_EDIT_ERR=null;PROFILE_BADGE_NOTE='';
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
// Class years (Build 1217J): every level costs the same 300 XP and the levels
// group into classes. Twelve of them on round numbers (owner, 2026-12-25:
// "lets say u reach rookie at 25 not some random ugly number"): a new one
// every 25 levels to 100, every 50 to 400, and the last at 500. The level mark
// takes the class's shape and colour. Same bands as CLASS_YEARS in
// api/_profiles.js.
function profileStarPath(n,inner){const pts=[];for(let i=0;i<n*2;i++){const r=i%2?inner:22,a=Math.PI*i/n-Math.PI/2;pts.push(`${(24+r*Math.cos(a)).toFixed(1)} ${(24+r*Math.sin(a)).toFixed(1)}`)}return 'M'+pts.join('L')+'z'}
const PROFILE_CLASS_YEARS=[
  {id:'walkon',name:'Walk-on',from:0,path:'M24 2a22 22 0 1 1 0 44a22 22 0 1 1 0-44z'},
  {id:'rookie',name:'Rookie',from:25,path:'M9 3h30a5 5 0 0 1 5 5v21L24 46 4 29V8a5 5 0 0 1 5-5z'},
  {id:'freshman',name:'Freshman',from:50,path:'M12 2h24a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10H12A10 10 0 0 1 2 36V12A10 10 0 0 1 12 2z'},
  {id:'sophomore',name:'Sophomore',from:75,path:'M13 3h22l11 21-11 21H13L2 24z'},
  {id:'junior',name:'Junior',from:100,path:'M24 2l22 6v20c0 9-9 15-22 18C11 43 2 37 2 28V8z'},
  {id:'senior',name:'Senior',from:150,path:'M16 2h16l14 14v16L32 46H16L2 32V16z'},
  {id:'captain',name:'Captain',from:200,path:'M24 1l23 23-23 23L1 24z'},
  {id:'allconference',name:'All-Conference',from:250,path:profileStarPath(6,17.5)},
  {id:'allamerican',name:'All-American',from:300,path:profileStarPath(8,18)},
  {id:'halloffame',name:'Hall of Fame',from:350,path:profileStarPath(12,19.4)},
  {id:'legend',name:'Legend',from:400,path:profileStarPath(16,19.6)},
  {id:'immortal',name:'Immortal',from:500,path:profileStarPath(20,20)},
];
function profileClassYear(level){
  const n=Math.max(0,Math.floor(Number(level)||0));
  let cy=PROFILE_CLASS_YEARS[0];for(const c of PROFILE_CLASS_YEARS)if(n>=c.from)cy=c;
  return cy;
}
function profileLevelBadge(level,cls=''){
  const n=Math.max(0,Math.floor(Number(level)||0)),cy=profileClassYear(n);
  const prism=n>=350?'<defs><linearGradient id="lvPrism" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#defa10"/><stop offset=".35" stop-color="#ffffff"/><stop offset=".65" stop-color="#7cf7ff"/><stop offset="1" stop-color="#ffd76a"/></linearGradient></defs>':'';
  return `<span class="profLevel cy-${cy.id} ${esc(cls)}" title="Level ${n} · ${esc(cy.name)}"><svg viewBox="0 0 48 48" aria-hidden="true">${prism}<path class="lvShape" d="${cy.path}"/></svg><b>${n}</b></span>`;
}
// The level medal: the class year's own shape, cast in richer metal each year,
// with a ring that fills toward the next level, laurels from Junior and a
// star at the top (owner, 2026-12-24: "it gets cooler as time goes on").
// [metal light, mid, dark, enamel light, enamel dark, laurels, rays, top]
const PROFILE_MEDALS=[
  ['#d5dde6','#7f8d9d','#3a4552','#3c4856','#1b222b',0,0,''],['#ffd3a3','#b8713a','#5a2f14','#6b3b20','#2e170b',0,0,''],
  ['#ffe0bd','#c98a4c','#64381a','#1d6f7d','#0a3039',0,0,''],['#ffffff','#a9b9ca','#4d5b6b','#2f6ea8','#10304f',0,0,''],
  ['#ffffff','#b4c4c0','#4c5f5a','#1f8a5b','#0a3a27',1,0,''],['#fff0b8','#dba63a','#7a4b0c','#a8283a','#470b18',1,0,''],
  ['#fff0b8','#e0a92f','#7a4b0c','#2356b8','#0b1f52',1,1,''],['#fff3c4','#e8b03a','#80500c','#0f8f8a','#053b3d',1,1,'star'],
  ['#fff6cf','#efb93a','#87530c','#7a35c9','#2c0c58',1,2,'star'],['#ffffff','#f3d27a','#9a6a1c','#1d1830','#07050f',1,3,'star'],
  ['#ffffff','#ffd25e','#8f4d0a','#c8102e','#4a0210',1,4,'crown'],['#ffffff','#e6ecff','#5b62a8','#3b1fae','#0b0538',2,5,'crown']];
let PROFILE_MEDAL_NO=0; // each medal's gradients need ids of their own
function profileMedalSVG(n,fill){
  const cy=profileClassYear(n),top=n>=350;
  const [light,mid,dark,enamel,deep,laurel,rays,cap]=PROFILE_MEDALS[PROFILE_CLASS_YEARS.indexOf(cy)],k='pmd'+(++PROFILE_MEDAL_NO);
  const leaves=laurel?Array.from({length:9},(_,j)=>{const deg=156-j*15,t=deg*Math.PI/180;
    return `<g transform="translate(${(24+31*Math.sin(t)).toFixed(1)} ${(24-31*Math.cos(t)).toFixed(1)}) rotate(${deg-62})"><path d="M0 0C2.2-3.6 2.2-7.4 0-10.6C-3-7.4-3-3.6 0 0Z" fill="url(#${k}m)" stroke="${dark}" stroke-width=".5"/></g>`}).join(''):'';
  // The last class trades its laurels for wings.
  const wing=laurel===2?[[-34,30],[-20,29],[-6,26],[9,22],[24,17]].map(([deg,len],j)=>`<path d="M0-3.6Q${len*.62} -7.4 ${len} 0Q${len*.6} 4.6 0 3.6Z" transform="translate(39 ${20+j*3.4}) rotate(${deg})" fill="url(#${k}m)" stroke="${dark}" stroke-width=".6"/>`).reverse().join(''):'';
  const sides=wing||leaves;
  const count=rays?rays*4+12:0,prism=['#ffe9a8','#9ff3ff','#ffc4ec','#fff'];
  const beams=Array.from({length:count},(_,j)=>`<path d="M19.5 4L24 ${j%2?-9:-17}L28.5 4z" fill="${top?prism[j%4]:mid}" opacity="${j%2?.55:.95}" transform="rotate(${j*360/count} 24 24)"/>`).join('');
  const at=(s,x)=>`<g transform="translate(24 24) scale(${s}) translate(-24 -24)">${x}</g>`,size=String(n).length>2?14.5:19;
  return `<svg class="profMedal${laurel?'':' plain'}" viewBox="${laurel?'-19 -19 86 86':'-7 -7 62 62'}" aria-hidden="true"><defs><linearGradient id="${k}m" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${mid}"/><stop offset=".55" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient><radialGradient id="${k}e" cx=".4" cy=".25" r=".9"><stop offset="0" stop-color="${enamel}"/><stop offset="1" stop-color="${deep}"/></radialGradient>${top?`<linearGradient id="${k}p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".3" stop-color="#fff"/><stop offset=".5" stop-color="#8df0ff"/><stop offset=".7" stop-color="#ffb3e6"/><stop offset="1" stop-color="#ffd76a"/></linearGradient>`:''}</defs>
    ${beams}${laurel?`${sides}<g transform="matrix(-1 0 0 1 48 0)">${sides}</g>`:''}
    ${at(1.1,`<path d="${cy.path}" fill="${dark}" transform="translate(0 1.6)"/><path d="${cy.path}" fill="url(#${k}${top?'p':'m'})" stroke="${light}" stroke-width=".7"/>`)}${at(.9,`<path d="${cy.path}" fill="${dark}"/>`)}${at(.85,`<path d="${cy.path}" fill="url(#${k}e)"/>`)}
    ${at(.74,`<path d="${cy.path}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="3"/>${fill>0?`<path d="${cy.path}" fill="none" stroke="${light}" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="${fill} 100"/>`:''}`)}
    <text x="24" y="${(24+size*.36).toFixed(1)}" text-anchor="middle" font-size="${size}" fill="#fff" stroke="${deep}" stroke-width="2.4" paint-order="stroke">${n}</text>${cap==='star'?'<path d="M24-15l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="#fff3b8" stroke="#9a6a1c" stroke-width=".8"/>':cap?'<path d="M12.5 2L10-11l7.6 5.2L24-16l6.4 10.2L38-11 35.5 2z" fill="#ffe08a" stroke="#8a5310" stroke-width="1" stroke-linejoin="round"/><path d="M12.5 2h23l-.6 3h-21.8z" fill="#c98a1e" stroke="#8a5310" stroke-width=".8"/><g fill="#fff" stroke="#8a5310" stroke-width=".6"><circle cx="10" cy="-11.4" r="1.7"/><circle cx="24" cy="-16.4" r="2"/><circle cx="38" cy="-11.4" r="1.7"/></g>':''}</svg>`;
}
function profileMedalHTML(lvl){
  const n=Math.max(0,Math.floor(Number(lvl?.level)||0)),cy=profileClassYear(n);
  const span=Math.max(1,(lvl?.next||300)-(lvl?.floor||0)),into=Math.max(0,(lvl?.xp||0)-(lvl?.floor||0)),fill=Math.min(100,Math.round(into/span*100));
  const tip=`Level ${n} · ${cy.name} · ${Math.max(0,span-into).toLocaleString()} XP to level ${n+1}`;
  return `<div class="pgLevel" role="img" aria-label="${esc(tip)}" title="${esc(tip)}">${profileMedalSVG(n,fill)}<b>${esc(cy.name)}</b></div>`;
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
function profileRecord(x){return `${(x?.hits||0).toLocaleString('en-US')}–${Math.max(0,(x?.graded||0)-(x?.hits||0)).toLocaleString('en-US')}`}

// ---- Showcases -------------------------------------------------------------
// One palette a profile (owner, 2026-12-24: "we need to find harmony"): the
// backdrop sets a dark base and one accent, and every panel, title, line and
// bar on the page is mixed from those two in profile.css.
const PROFILE_PALETTES={terminal:['#121a14','#c5e64a'],night:['#0d1836','#f2e6b4'],dusk:['#2a1440','#ffb27a'],gridiron:['#0c3018','#d6f2a0'],hardwood:['#3a2010','#ffcf8f'],frost:['#12304a','#bfe8ff'],
  sunset:['#331640','#ffc07a'],playbook:['#0b3632','#9df5c4'],varsity:['#142c3a','#ffcb7d'],alpine:['#10304e','#a6e4f2'],rafters:['#3a1428','#f2c878'],
  fiftyyard:['#07382c','#b9ffdb'],centercourt:['#43202a','#ffc98a'],finallap:['#431736','#ffc2a0'],flowstate:['#101a4a','#b3b6ff'],netripple:['#083650','#84f0e4'],redstitch:['#381228','#ffb3c0'],topspin:['#0f302e','#c7f28e'],
  lotnine:['#33222f','#ffc08a'],pregame:['#2d1a38','#ffc27d'],runout:['#33121e','#ffb8a0'],raincheck:['#141d48','#a9c8ff'],flyover:['#0f2a42','#ffcf9c'],grudge:['#1e1c32','#ffc75a'],
  quad:['#36291a','#ffc67a'],snowbowl:['#1c3350','#cfe6ff'],oldgym:['#371f14','#ffca8c'],aurora:['#0a2238','#8ff0c8'],roadtrip:['#2f1b4a','#ffd98a'],bracketnight:['#20104a','#ffd676']};
function profileMix(a,b,t){const n=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=n(a),y=n(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function profilePalette(id,team){
  if(id!=='team'||!team)return PROFILE_PALETTES[id]||PROFILE_PALETTES.terminal;
  const hex=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:'#ffffff',base=profileMix(hex(team.bg),'#0a0d14',.66);
  // The school's own second colour, lightened until it reads on the panels.
  let accent=_contrast(hex(team.fg),base)>=_contrast(hex(team.bg),base)?hex(team.fg):hex(team.bg);
  for(let i=0;i<8&&_contrast(accent,base)<6.5;i++)accent=profileMix(accent,'#ffffff',.25);
  return [base,accent];
}
// A panel. `side` is what sits across from the title.
function profilePanel(title,body,cls='',side=''){
  return `<section class="pgPanel ${esc(cls)}"><div class="pgHeadRow"><h3>${esc(title)}</h3>${side}</div>${body}</section>`;
}
const profileAside=text=>text?`<span>${esc(text)}</span>`:'';
const profileShort=n=>typeof homeShort==='function'?homeShort(n):n;
// A round team mark at one of the page's sizes, opening the team's page.
function profileTeamItem(name,note='',size='lg'){
  const inner=`${teamMark(name,'pgMark '+size)}<b>${esc(profileShort(name))}</b>${note?`<small>${esc(note)}</small>`:''}`;
  return `<li>${profileFollowRow(name)?`<button type="button" class="pgTeam" data-team="${esc(name)}" title="${esc(name)}" onclick="profileOpenTeam(this.dataset.team)">${inner}</button>`:`<span class="pgTeam" title="${esc(name)}">${inner}</span>`}</li>`;
}
let PROFILE_BADGES_ALL=false; // "All" open on the trophies
function profileBadgeTile(id,st,on,note=false){
  const b=PROFILE_BADGES[id];
  const name=on?profileBadgeName(id,st):b.name;
  const joined=id==='welcome'&&on?profileJoinLabel(st.createdAt):'';
  const desc=joined?`Joined ${joined}`:profileBadgeDesc(id,st,on);
  return `<div class="profTrophy${on?' on':''}" tabindex="0" role="img" aria-label="${esc(name)}${on?'':', not earned'}: ${esc(desc)}">${profileBadgeImg(id)}<em class="profTroName" aria-hidden="true">${esc(name)}</em>${note?`<small aria-hidden="true">${esc(desc.split(' · ')[0])}</small>`:`<span class="profTip" aria-hidden="true"><b>${esc(name)}</b><small>${esc(desc)}</small></span>`}</div>`;
}
// The player's chosen badges (up to twelve); "All" opens every badge under
// them, earned ones lit. A player who shows none has no trophies at all.
// Before the server sends a chosen list (an older API), the latest twelve.
function profileShownBadges(st){return (st.badgesShown||(st.badges||[]).slice(-PROFILE_BADGE_MAX).reverse()).filter(id=>PROFILE_BADGES[id])}
// The trophy in the big spot gives its place here to another earned one.
function caseBadges(st,beside=false,inSpot=''){
  const earned=new Set((st.badges||[]).filter(id=>PROFILE_BADGES[id])),all=profileShownBadges(st);
  const shown=all.includes(inSpot)?all.filter(id=>id!==inSpot).concat([...earned].filter(id=>!all.includes(id)).slice(0,1)):all;
  if(!shown.length)return '';
  const n=shown.length,cols=beside?(n<3?n:n<5?2:3):Math.min(n,6);
  const toggle=`<button type="button" class="pgLink" aria-expanded="${PROFILE_BADGES_ALL}" onclick="PROFILE_BADGES_ALL=!PROFILE_BADGES_ALL;renderProfile(true)">${PROFILE_BADGES_ALL?'Show fewer':`All ${earned.size}`} <span aria-hidden="true">${PROFILE_BADGES_ALL?'←':'→'}</span></button>`;
  return profilePanel('Trophies',`<div class="pgTrophies${n>6?' many':''}" style="--n:${cols}">${shown.map(id=>profileBadgeTile(id,st,earned.has(id),!beside)).join('')}</div>`,`trophies${beside?' beside':''}`,toggle);
}
function caseAllBadges(st){
  if(!PROFILE_BADGES_ALL||!profileShownBadges(st).length)return '';
  const all=Object.keys(PROFILE_BADGES),earned=new Set(st.badges||[]);
  return profilePanel('All trophies',`<div class="pgTrophies all" style="--n:6">${[...all.filter(id=>earned.has(id)),...all.filter(id=>!earned.has(id))].map(id=>profileBadgeTile(id,st,earned.has(id),true)).join('')}</div>`,'trophies',profileAside(`${all.filter(id=>earned.has(id)).length} of ${all.length} earned`));
}
// ---- Games, drawn -------------------------------------------------------------
// The final of a pick, from the finals the site already loads. Only this
// season's are there; an older game shows its teams without a score.
function profileFinal(x){
  const list=window.MATCHDAY_TEAM_FORM?.[x?.comp]||[],at=Number(x?.kickoff)||0;
  if(!at||!x.home||!x.away)return null;
  const near=list.filter(g=>Math.abs(Date.parse(g.kickoff)-at)<18*3600000&&g.status==='FINISHED');
  const g=near.find(g=>g.home?.name===x.home&&g.away?.name===x.away)||near.find(g=>homeSame(g.home?.name,x.home)&&homeSame(g.away?.name,x.away));
  const h=Number(g?.score?.home),a=Number(g?.score?.away);
  return g&&Number.isFinite(h)&&Number.isFinite(a)&&h!==a&&(!x.result||x.result===(h>a?'h':'a'))?{h,a}:null;
}
function profileVenueSVG(comp,a,b){
  const col=n=>(typeof teamColors==='function'?teamColors(n):null)?.bg||'#3a4654',ca=esc(col(a)),cb=esc(col(b)),W=1000,H=430,m=H/2;
  if(comp==='ncaaf')return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="${W}" height="${H}" fill="#1f7a48"/>${[0,1,2,3,4].map(i=>`<rect x="${120+i*152}" width="76" height="${H}" fill="#fff" opacity=".05"/>`).join('')}<rect width="${W}" height="${H}" class="pgTint" opacity=".22"/><rect width="120" height="${H}" fill="${ca}"/><rect x="880" width="120" height="${H}" fill="${cb}"/><g stroke="#fff" stroke-width="4" opacity=".8">${Array.from({length:11},(_,i)=>`<path d="M${120+i*76} 0V${H}"/>`).join('')}</g><path d="M120 ${m-60}h760M120 ${m+60}h760" stroke="#fff" stroke-width="4" stroke-dasharray="3 12" opacity=".7"/></svg>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="${W}" height="${H}" fill="#c98a4b"/>${Array.from({length:18},(_,i)=>`<rect y="${(i*H/18).toFixed(1)}" width="${W}" height="${(H/18-1.5).toFixed(1)}" fill="${['#cf9152','#c4844a','#d59a5b'][i%3]}"/>`).join('')}<rect width="${W}" height="${H}" class="pgTint" opacity=".34"/><path d="M0 ${m-92}h210v184H0z" fill="${ca}"/><path d="M${W} ${m-92}h-210v184h210z" fill="${cb}"/><g fill="none" stroke="#fff" stroke-width="5" opacity=".9"><path d="M0 ${m-92}h210v184H0M${W} ${m-92}h-210v184h210M500 0V${H}M0 ${m-185}h90a215 215 0 0 1 0 370H0M${W} ${m-185}h-90a215 215 0 0 0 0 370h90"/><circle cx="210" cy="${m}" r="62"/><circle cx="790" cy="${m}" r="62"/><circle cx="500" cy="${m}" r="86"/></g></svg>`;
}
// The game as a court or a field in both teams' colours, the side the fan
// took on the left, so it reads in the same order as its title.
function profileVenueHTML(x,big=false){
  const flip=x.pick==='h',left=flip?x.home:x.away,right=flip?x.away:x.home,f=profileFinal(x);
  const l=f?(flip?f.h:f.a):null,r=f?(flip?f.a:f.h):null;
  const side=(n,v,lost)=>`<span class="${lost?'lost':''}">${teamMark(n,'pgMark '+(big?'xl':'md'))}${v==null?'':`<em>${v}</em>`}</span>`;
  return `<div class="pgVenue${big?' big':''}${f?'':' bare'}">${profileVenueSVG(x.comp,left,right)}<div class="pgScore">${side(left,l,f&&l<r)}${side(right,r,f&&r<l)}</div></div>`;
}
const profileGameKey=x=>x?`${x.comp}|${x.home}|${x.away}|${x.kickoff}`:'';
function profileCallNote(x){return x.chance!=null&&x.result===x.pick?`Called it at ${Math.round(x.chance)}%`:x.result===x.pick?'Called it':'Got away'}
function profilePickLine(x){
  const side=x.pick==='h'?x.home:x.pick==='a'?x.away:'Draw',other=x.pick==='h'?x.away:x.home;
  return x.pick==='d'?`${esc(x.home)} and ${esc(x.away)} draw`:`${esc(side)} over ${esc(other)}`;
}
function profileTile(art,note,title,foot,open=''){
  return `<section class="pgPanel pgTile">${art}<div class="pgCap"><small>${note}</small><b>${title}</b>${foot?`<small class="dim">${foot}</small>`:''}</div>${open}</section>`;
}
function profileGameTile(x,note='',foot=''){
  return profileTile(profileVenueHTML(x),esc(note||profileCallNote(x)),profilePickLine(x),esc(foot||profileDay(x.kickoff)),gameOpenHTML(x));
}
function profileChampion(b){
  const team=PROFILE_CFP_FIELD?.seeds?.[String(b.champion)]||`Seed ${b.champion}`;
  if(!PROFILE_CFP_FIELD)loadCfpFieldForProfile().then(()=>{if(VIEW==='profile')renderProfile(true)});
  return team;
}
function caseBracket(st,mine){
  const b=st.bracket,art=mark=>`<div class="pgVenue pgBracket"><div class="pgArt bd-bracketnight"></div>${mark}</div>`;
  if(!b)return mine&&currentSportKey()==='ncaaf'?profileTile(art(''),'Playoff bracket','No bracket yet',`<button type="button" class="pgLink" onclick="try{CFPX_MODE='pick';localStorage.setItem('matchday.cfpMode','pick')}catch(e){};setView('bracket')">Fill your bracket <span aria-hidden="true">→</span></button>`):'';
  if(!b.locked)return profileTile(art(''),`${esc(String(b.season))} playoff bracket`,'Bracket filed','Picks show after the lock');
  const team=profileChampion(b);
  return profileTile(art(teamMark(team,'pgMark md')),`${esc(String(b.season))} playoff bracket`,`${esc(profileShort(team))} wins it all`,'Champion pick');
}
// The big spot: the game the fan pinned; with nothing pinned, their best call
// (owner, 2026-12-24: "there has to be good use for the space").
function profileSpotHTML(art,note,title,extra='',open=''){
  return `<section class="pgPanel pgSpot">${art}<div class="pgCap"><small>${note}</small><b>${title}</b></div>${extra}${open}</section>`;
}
// Another player's side stays hidden until kickoff (pinnedPickView).
function profilePinned(p,st,mine){
  const x=st.potw;
  if(!x||!x.home||!x.away)return null;
  const kick=Number(x.kickoff)||0;
  const when=kick?new Date(kick).toLocaleString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})+', '+new Date(kick).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'}):'';
  // Your own side before kickoff comes from this browser's own picks; the
  // server never sends it before kickoff, to anyone.
  let side=x.pick||'';
  if(!side&&mine&&p.potw){try{side=(btmLoad().picks||{})[String(p.potw).slice(String(p.potw).indexOf(':')+1)]?.pick||''}catch(e){}}
  const view={...x,pick:side};
  return {view,title:side?profilePickLine(view):`${esc(x.away)} at ${esc(x.home)}`,note:x.result?profileCallNote(view):mine?'Your call':'Their call',when:x.result?profileDay(kick):`${x.hidden&&!side?'shown at kickoff, ':''}${when}`};
}
function profileSpotChange(label='Change'){return `<button type="button" class="pgLink pgChange" onclick="startProfileEdit('.pkSpot [aria-pressed=true]')">${label}</button>`}
function casePinned(p,st,mine){
  const x=profilePinned(p,st,mine);
  return x?profileSpotHTML(profileVenueHTML(x.view,true),esc(`${x.note} · ${x.when}`),x.title,mine?profileSpotChange():'',gameOpenHTML(st.potw)):'';
}
// ---- What fills the big spot (owner, 2026-12-25): a game, the rivalry, a
// trophy, the bracket or the fan's teams. Each is drawn in the page's colours.
const PROFILE_SPOTS={game:'A game',rivalry:'My rivalry',trophy:'A trophy',bracket:'My bracket',teams:'My teams',photo:'My photo'};
const profileSpotKind=spot=>PROFILE_BADGES[spot]?'trophy':PROFILE_SPOTS[spot]?spot:'game';
let PROFILE_ART_N=0;
const profileTeamBg=n=>(typeof teamColors==='function'?teamColors(n):null)?.bg||'#3a4654';
const profileArtSVG=body=>`<svg viewBox="0 0 1000 430" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
// This season's latest meeting of two teams, football before basketball.
function profileMeeting(a,b){
  for(const comp of ['ncaaf','ncaam']){
    const is=(g,h,w)=>homeSame(g.home?.name,h)&&homeSame(g.away?.name,w);
    const g=(window.MATCHDAY_TEAM_FORM?.[comp]||[]).filter(g=>g.status==='FINISHED'&&(is(g,a,b)||is(g,b,a))).sort((x,y)=>Date.parse(y.kickoff)-Date.parse(x.kickoff))[0];
    const h=Number(g?.score?.home),w=Number(g?.score?.away);
    if(!g||!Number.isFinite(h)||!Number.isFinite(w))continue;
    const flip=homeSame(g.home.name,a);
    return {game:{comp,home:g.home.name,away:g.away.name,kickoff:Date.parse(g.kickoff)},l:flip?h:w,r:flip?w:h};
  }
  return null;
}
function profileRivalArt(team,rival,m){
  const id='pgR'+(++PROFILE_ART_N),line=x=>`M${x+45} 0L${x-45} 430`;
  const side=(n,v,lost)=>`<span class="${lost?'lost':''}">${teamMark(n,'pgMark xl')}${m?`<em>${v}</em>`:''}</span>`;
  return `<div class="pgVenue big pgRival${m?'':' bare'}">${profileArtSVG(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs><path d="M0 0H545L455 430H0z" fill="${esc(profileTeamBg(team))}"/><path d="M545 0H1000V430H455z" fill="${esc(profileTeamBg(rival))}"/><rect width="1000" height="430" fill="url(#${id})"/><path d="${[100,200,300,400,600,700,800,900].map(line).join('')}" stroke="#fff" stroke-opacity=".13" stroke-width="3"/><path d="${Array.from({length:21},(_,i)=>`M${i*50} 0v16M${i*50} 430v-16`).join('')}" stroke="#fff" stroke-opacity=".4" stroke-width="3"/><path d="${line(500)}" stroke="#fff" stroke-width="7"/>`)}<div class="pgScore">${side(team,m?.l,m&&m.l<m.r)}${side(rival,m?.r,m&&m.r<m.l)}</div></div>`;
}
const profileDot=(x,y,r)=>`M${(x-r).toFixed(1)} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
function profileTrophyArt(badge){
  const n=++PROFILE_ART_N,beam='pgB'+n,glow='pgG'+n,crowd=['','','','','',''];
  for(let r=0;r<5;r++)for(let i=0;i<43;i++)crowd[(i*7+r*5)%6]+=profileDot(i*24.6+(r%2)*12,232+r*17,9+r);
  return `<div class="pgVenue big pgStage">${profileArtSVG(`<defs><linearGradient id="${beam}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--pa)" stop-opacity=".62"/><stop offset="1" stop-color="var(--pa)" stop-opacity=".05"/></linearGradient><radialGradient id="${glow}"><stop offset="0" stop-color="var(--pa)" stop-opacity=".5"/><stop offset="1" stop-color="var(--pa)" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="430" fill="var(--pb)"/><rect width="1000" height="430" fill="#04060b" opacity=".28"/><g fill="var(--pa)">${crowd.map((d,i)=>`<path d="${d}" opacity="${(.05+i*.018).toFixed(3)}"/>`).join('')}</g><path d="M0 318H1000V430H0z" fill="var(--pb)"/><path d="M0 318H1000V430H0z" fill="var(--pa)" opacity=".12"/><path d="M0 318H1000${[-900,-560,-300,-110,110,300,560,900].map(d=>`M${500+d*.5} 318L${500+d*1.5} 430`).join('')}" stroke="var(--pa)" stroke-opacity=".2" stroke-width="2"/><path d="M130 0H176L640 372H360z" fill="url(#${beam})"/><path d="M870 0H824L360 372H640z" fill="url(#${beam})"/><path d="M112 0h82v10h-82zM806 0h82v10h-82z" fill="#fff"/><ellipse cx="500" cy="200" rx="260" ry="190" fill="url(#${glow})"/><path d="M352 366v30a148 26 0 0 0 296 0v-30z" fill="var(--pb)"/><path d="M352 366v30a148 26 0 0 0 296 0v-30z" fill="var(--pa)" opacity=".32"/><ellipse cx="500" cy="366" rx="148" ry="26" fill="var(--pa)"/>`)}${profileBadgeImg(badge)}</div>`;
}
function profileCrownArt(b){
  return `<div class="pgVenue big pgCrown"><div class="pgArt bd-bracketnight"></div>${b?.locked?teamMark(profileChampion(b),'pgMark xl'):''}</div>`;
}
function profileSpotTeams(p){return [p.team,...(p.topTeams||[])].filter((n,i,a)=>n&&a.findIndex(x=>homeSame(x,n))===i).slice(0,5)}
function profileFlagsArt(teams){
  const id='pgH'+(++PROFILE_ART_N);
  const crowd=[0,1,2,3].map(r=>{
    const d=Array.from({length:32},(_,i)=>{const x=i*33+(r%2)*16;return profileDot(x,322+r*30,12+r)+`M${x-17} ${362+r*30}a17 22 0 0 1 34 0z`}).join('');
    return `<path d="${d}" fill="var(--pb)"/><path d="${d}" fill="${r%2?'#04060b':'var(--pa)'}" opacity="${r%2?.3:.13}"/>`;
  }).join('');
  const lights=[72,215,358,501,644,787,930];
  return `<div class="pgVenue big pgHall">${profileArtSVG(`<defs><radialGradient id="${id}" cx=".5" cy="1" r=".95"><stop offset="0" stop-color="var(--pa)" stop-opacity=".5"/><stop offset="1" stop-color="var(--pa)" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="430" fill="var(--pb)"/><rect width="1000" height="430" fill="#04060b" opacity=".34"/><rect width="1000" height="430" fill="url(#${id})"/><path d="M0 5H1000M0 62H1000${[0,1,2,3,4,5,6,7].map(i=>`M${i*143-72} 5L${i*143} 62L${i*143+72} 5`).join('')}" fill="none" stroke="var(--pa)" stroke-opacity=".2" stroke-width="6"/><path d="${lights.map(x=>profileDot(x,70,7)).join('')}" fill="#fff"/><path d="${lights.map(x=>profileDot(x,70,19)).join('')}" fill="#fff" opacity=".16"/>${crowd}`)}<div class="pgFlags" style="--n:${teams.length}">${teams.map(t=>`<div style="--k:${esc(profileTeamBg(t))};--t:${esc((typeof teamColors==='function'?teamColors(t):null)?.fg||'#fff')}">${teamMark(t,'pgMark xl')}</div>`).join('')}</div></div>`;
}
// The fan's own choice, or nothing when what it needs is gone; the page then
// falls back to the game. `key` names what is not repeated below.
// The fan's own photo (Build 1229Z). Others are never told of one that waits.
let PROFILE_PHOTO_ERR='';
const PROFILE_CAPTION_MAX=40;
function profilePhotoSrc(p){
  return p?.photo?p.photo.data||(p.pid&&LEADERBOARD_URL?`${LEADERBOARD_URL}?action=photo&id=${encodeURIComponent(p.pid)}&v=${encodeURIComponent(p.photo.version)}`:''):'';
}
const profilePhotoArt=src=>`<div class="pgVenue big phShot"><img src="${esc(src)}" alt=""></div>`;
async function reportProfilePhoto(btn){
  const pid=PROFILE_SHOWN?.pid;if(!pid)return;
  btn.disabled=true;
  const d=await lbPost('photo-report',{deviceId:deviceId(),handle:guestHandle(),pid});
  if(d&&d.ok)btn.textContent='Reported';else{btn.textContent='Try again';btn.disabled=false}
}
function profileChosenSpot(p,st,mine){
  const kind=profileSpotKind(p.spot),change=mine?profileSpotChange():'',short=n=>esc(profileShort(n));
  if(kind==='rivalry'&&p.team&&p.rival){
    const m=profileMeeting(p.team,p.rival);
    return {key:'rival',html:profileSpotHTML(profileRivalArt(p.team,p.rival,m),m?`Last meeting · ${esc(profileDay(m.game.kickoff))}`:'My team, my rival',`${short(p.team)} vs ${short(p.rival)}`,change,m?gameOpenHTML(m.game):'')};
  }
  if(kind==='photo'&&profilePhotoSrc(p)){
    const wait=mine&&p.photo.status==='pending'?'<span class="phWait">Waiting for approval. Only you can see it.</span>':'',cap=p.photo.caption;
    return {key:'photo',html:profileSpotHTML(profilePhotoArt(profilePhotoSrc(p))+wait,cap?'My favorite moment':'My photo',esc(cap||'My favorite moment'),
      change||'<button type="button" class="pgLink pgChange" onclick="reportProfilePhoto(this)">Report</button>')};
  }
  if(kind==='trophy'&&(st.badges||[]).includes(p.spot))return {key:'trophy',html:profileSpotHTML(profileTrophyArt(p.spot),esc(profileBadgeDesc(p.spot,st,true).split(' · ')[0]),esc(profileBadgeName(p.spot,st)),change)};
  if(kind==='bracket'&&st.bracket){
    const b=st.bracket;
    return {key:'bracket',html:profileSpotHTML(profileCrownArt(b),`${esc(String(b.season))} playoff bracket`,b.locked?`${short(profileChampion(b))} wins it all`:'Bracket filed',change)};
  }
  const teams=kind==='teams'?profileSpotTeams(p):[];
  if(teams.length)return {key:'teams',html:profileSpotHTML(profileFlagsArt(teams),teams.length>1?'My teams':'My team',teams.length<3?teams.map(short).join(' and '):`${short(teams[0])} and ${teams.length-1} more`,change)};
  return null;
}
// Right picks, hardest first. An older API sends no `bold`; the season's right
// picks stand in, latest first.
function profileBoldCalls(st){
  if(Array.isArray(st.bold))return st.bold;
  const d=st.diary;
  return (d?.weeks||[]).flatMap(w=>w.picks||[]).filter(x=>x.home&&x.away&&x.result===x.pick).map(x=>({comp:d.comp,...x})).sort((a,b)=>b.kickoff-a.kickoff).slice(0,5);
}
function profileSpot(p,st,mine,memories){
  const chosen=profileChosenSpot(p,st,mine);
  if(chosen)return chosen;
  const pinned=casePinned(p,st,mine);
  if(pinned)return {html:pinned,key:profileGameKey(st.potw)};
  const x=memories[0]||profileBoldCalls(st)[0],pin=mine?profileSpotChange():'';
  if(x)return {html:profileSpotHTML(profileVenueHTML(x,true),esc(`${memories.length?'Never forget it':profileCallNote(x)} · ${profileDay(x.kickoff)}`),profilePickLine(x),pin,gameOpenHTML(x)),key:profileGameKey(x)};
  if(p.team&&p.rival)return {html:profileSpotHTML(`<div class="pgVenue big bare">${profileVenueSVG(currentSportKey(),p.team,p.rival)}<div class="pgScore"><span>${teamMark(p.team,'pgMark xl')}</span><span>${teamMark(p.rival,'pgMark xl')}</span></div></div>`,'My team, my rival',`${esc(profileShort(p.team))} vs ${esc(profileShort(p.rival))}`,pin),key:'rival'};
  if(p.team){const c=(typeof teamColors==='function'?teamColors(p.team):null)?.bg||'#3a4654';
    return {html:profileSpotHTML(`<div class="pgVenue big bare pgBanner" style="--k:${esc(c)}">${teamMark(p.team,'pgMark xl')}</div>`,p.fanSince?`Fan since ${esc(String(p.fanSince))}`:'My team',esc(profileShort(p.team)),pin),key:'team'}}
  if(!mine)return {html:'',key:''};
  // Your own empty profile: one thing to do, on the floor it will fill.
  return {html:profileSpotHTML(`<div class="pgVenue big bare">${profileVenueSVG(currentSportKey(),'','')}</div>`,'Your best call goes here','Make your first pick',`<button type="button" class="profBtn pgChange" onclick="setView('community')">Pick 'Em</button>`),key:''};
}
function caseTeam(p,mine){
  if(!p.team)return mine?profilePanel('My team',`<p class="profEmpty">Pick a favorite team in Edit profile.</p>`):'';
  return profilePanel(p.rival?'My teams':'My team',`<ul class="pgMarks" style="--n:${p.rival?2:1}">${profileTeamItem(p.team,p.fanSince?`Since ${p.fanSince}`:'')}${p.rival?profileTeamItem(p.rival,'Rival'):''}</ul>`);
}
function caseTop5(p,mine){
  const list=(p.topTeams||[]).slice(0,PROFILE_TOP_MAX);
  if(!list.length)return mine?profilePanel('Top five','<p class="profEmpty">Rank your top five in Edit profile.</p>'):'';
  return profilePanel(list.length===5?'Top five':`Top ${list.length===1?'team':list.length}`,`<ol class="pgMarks" style="--n:${list.length}">${list.map((n,i)=>profileTeamItem(n,list.length>1?`No. ${i+1}`:'')).join('')}</ol>`);
}
// The other teams a fan follows (Build 1229F). The favorite team is already
// in the header.
let PROFILE_FOLLOWS_ALL=false;
const PROFILE_FOLLOWS_ROW=6;
function profileFollowRow(name){return teamRatedRow(name,'ncaam')||teamRatedRow(name,'ncaaf')}
function caseFollows(p,mine){
  const list=[];
  for(const raw of mine?favoriteTeams():p.follows||[]){
    const name=profileFollowRow(raw)?.name||raw;
    if(!(p.team&&homeSame(name,p.team))&&!list.some(x=>x.name===name))list.push({name});
  }
  if(!list.length)return mine?profilePanel('Teams I follow','<p class="profEmpty">Star a team on any game card and it shows here.</p>'):'';
  const more=list.length>PROFILE_FOLLOWS_ROW,shown=PROFILE_FOLLOWS_ALL?list:list.slice(0,PROFILE_FOLLOWS_ROW);
  const toggle=more?`<button type="button" class="pgLink" aria-expanded="${PROFILE_FOLLOWS_ALL}" onclick="PROFILE_FOLLOWS_ALL=!PROFILE_FOLLOWS_ALL;renderProfile(true)">${PROFILE_FOLLOWS_ALL?'Show fewer':`All ${list.length}`} <span aria-hidden="true">${PROFILE_FOLLOWS_ALL?'←':'→'}</span></button>`:'';
  return profilePanel('Teams I follow',`<ul class="pgMarks" style="--n:${Math.min(shown.length,PROFILE_FOLLOWS_ROW)}">${shown.map(x=>profileTeamItem(x.name)).join('')}</ul>`,'',toggle);
}
// A profile isn't tied to a sport: a team rated only in the other one (Gonzaga
// has no football team) opens there.
function profileOpenTeam(name){
  if(openTeamPage(name))return;
  const other=currentSportKey()==='ncaam'?'ncaaf':'ncaam';
  if(!teamRatedRow(name,other))return;
  pickSport(other);openTeamPage(name);
}
// Best pick and worst miss against the crowd (Build 1216Z): the right pick
// the fewest players made, and the miss most players got right. Graded games
// only, each with at least three players on it (crowdCalls in api/_profiles.js).
function caseCalls(st,mine){
  const c=st.calls;
  if(!c)return mine?profilePanel('Best pick and worst miss','<p class="profEmpty">Shows once your picks are graded on games other players picked too.</p>'):'';
  const row=(label,x,good)=>x?`<li>${teamMark(profileSideName(x),'pgMark md')}<div><small class="hi">${label}</small><b>${profilePickLine(x)}</b><small>${good?`Only ${x.share}% of ${x.pickers} players picked it`:`${100-x.share}% of ${x.pickers} players got it right`}</small></div></li>`:'';
  return profilePanel('Best pick and worst miss',`<ul class="pgRows">${row('Best pick',c.best,true)}${row('Worst miss',c.worst,false)}</ul>`);
}

// ---- Fan card showcases (Build 1217J) -----------------------------------------
const PROFILE_SPORT_NAMES={ncaaf:'Football',ncaam:'Basketball'};
function profileWeekDay(ms){try{return new Date(ms).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})}catch(e){return ''}}
function profileDay(ms){try{return new Date(ms).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})}catch(e){return ''}}
function profileSeasonLabel(comp,season){return comp==='ncaam'?`${season}–${String((Number(season)||0)+1).slice(-2)}`:String(season)}
function profileResult(x){return x.result===x.pick?'<em class="profRes w">Right</em>':'<em class="profRes l">Wrong</em>'}
function profileSideName(x){return x.pick==='h'?x.home:x.pick==='a'?x.away:'Draw'}
// What kind of fan: built from graded picks on the server (fanDna). Four at
// most, and only what there is something to say about.
function caseDna(p,st,mineDna=true){
  const d=st.dna||{},items=[],team=p.team?profileShort(p.team):'';
  const mark=n=>teamMark(n,'pgMark lg'),ring=v=>`<span class="pgRing">${esc(String(v))}</span>`;
  const add=(art,title,note)=>items.push({art,title,note});
  if(d.team&&d.team.games){const share=d.team.backed/d.team.games;
    add(mark(p.team),share>=.7?`Rides with ${team}`:`Honest about ${team}`,share===1&&d.team.games>1?`Picked them in all ${d.team.games} games`:`Picked them in ${d.team.backed} of ${d.team.games} game${d.team.games===1?'':'s'}`)}
  if(d.best&&d.best.hits*2>d.best.graded)add(mark(d.best.team),`Reads ${profileShort(d.best.team)} best`,`${profileRecord(d.best)} on their games`);
  const cold=st.scout?.worst;
  if(cold&&cold.hits*2<cold.graded)add(mark(cold.team),`Can’t figure out ${profileShort(cold.team)}`,`${profileRecord(cold)} on their games`);
  // How hard the picks were (Build 1218G, owner: "identify if the person
  // only picks easy games"): the hits the model's chances add up to beside
  // the real ones.
  const o=d.odds,exp=Math.round(o?.expected||0),read=o&&o.games>=5&&o.avg!=null;
  if(read&&(o.avg>=70||o.avg<=45))add(ring(`${o.avg}%`),o.avg>=70?'Chalk eater':'Upset hunter',`${o.hits} right, ${exp} expected`);
  if(d.crowd&&d.crowd.games>=5&&d.crowd.against/d.crowd.games>=.3)add(ring(d.crowd.against),'Goes own way',`${d.crowd.hits} right against the crowd`);
  if(st.bestRun>=3)add(ring(st.bestRun),'Got hot',`${st.bestRun} right in a row`);
  if(read&&o.avg<70&&o.avg>45)add(ring(`${o.avg}%`),'Picks it straight',`${o.hits} right, ${exp} expected`);
  const list=items.slice(0,4);
  if(!list.length)return '';
  const body=`<ul class="pgDna" style="--n:${list.length}">${list.map(x=>`<li>${x.art}<div><b>${esc(x.title)}</b><small>${esc(x.note)}</small></div></li>`).join('')}</ul>`;
  return profilePanel('Fan DNA',body,'dna',profileAside(st.graded?`${st.graded.toLocaleString()} graded pick${st.graded===1?'':'s'}`:''));
}
let PROFILE_DIARY_WEEK=-1,PROFILE_DIARY_ALL=false;
// This season: one bar a sport, as long as the share called right.
function caseSeason(st){
  const now=Math.max(0,...(st.career||[]).map(x=>Number(x.season)||0));
  const rows=['ncaaf','ncaam'].map(k=>({k,...((st.career||[]).find(x=>x.comp===k&&Number(x.season)===now)||{})})).filter(x=>x.graded);
  if(!rows.length)return '';
  return profilePanel('This season',`<ul class="pgBars">${rows.map(x=>`<li><div><b>${PROFILE_SPORT_NAMES[x.k]}</b><b class="hi">${profileRecord(x)}</b></div><i><u style="width:${Math.round(x.hits/x.graded*100)}%"></u></i></li>`).join('')}</ul>`,'season',rows.length>1?profileAside(profileRecord({hits:rows[0].hits+rows[1].hits,graded:rows[0].graded+rows[1].graded})):'');
}
// Right calls a week, a column each. A column opens that week's picks.
function caseWeeks(st){
  const d=st.diary,weeks=d?.weeks||[];
  if(weeks.length<2)return '';
  const open=PROFILE_DIARY_WEEK>=0&&PROFILE_DIARY_WEEK<weeks.length?PROFILE_DIARY_WEEK:-1,top=Math.max(...weeks.map(x=>x.hits),1);
  const every=Math.ceil(weeks.length/6);
  const cols=weeks.map((x,j)=>{const label=`Week of ${profileWeekDay(x.start)}: ${x.hits} of ${x.graded} right`;
    return `<li><button type="button" class="pgCol${j===open?' on':''}" aria-pressed="${j===open}" title="${esc(label)}" aria-label="${esc(label)}" onclick="PROFILE_DIARY_WEEK=PROFILE_DIARY_WEEK===${j}?-1:${j};PROFILE_DIARY_ALL=false;renderProfile(true)"><b>${x.hits}</b><i style="height:${Math.max(4,Math.round(x.hits/top*100))}px"></i><small>${j%every?'':esc(profileWeekDay(x.start))}</small></button></li>`}).join('');
  return profilePanel('Right calls by week',`<ul class="pgCols">${cols}</ul>`,'weeks',profileAside(`${profileSeasonLabel(d.comp,d.season)} ${(PROFILE_SPORT_NAMES[d.comp]||'').toLowerCase()}`));
}
// The open week's picks, on a row of their own under the columns.
function caseWeekPicks(st){
  const d=st.diary,w=(d?.weeks||[]).length>1?d.weeks[PROFILE_DIARY_WEEK]:null;
  if(!w)return '';
  const all=w.picks||[],cap=PROFILE_DIARY_ALL?all.length:6;
  const picks=all.slice(0,cap).map(x=>`<li><span>${esc(x.away)} at ${esc(x.home)}<small>${esc(profileDay(x.kickoff))}</small></span><span class="profWkYou">${esc(profileSideName(x))}</span>${profileResult(x)}${gameOpenHTML({comp:d.comp,...x})}</li>`).join('');
  return profilePanel(`Week of ${profileWeekDay(w.start)}`,`<ul class="profWkList">${picks}</ul>${all.length>6?`<button type="button" class="pgLink more" onclick="PROFILE_DIARY_ALL=!PROFILE_DIARY_ALL;renderProfile(true)">${PROFILE_DIARY_ALL?'Show fewer':`Show all ${all.length}`}</button>`:''}`,'',profileAside(`${w.hits} of ${w.graded} right`));
}
function caseRivalry(p,st,mine){
  if(!p.rival)return mine?profilePanel('Rivalry','<p class="profEmpty">Pick a rival in Edit profile.</p>','rivalry'):'';
  const r=st.rival||{graded:0,hits:0},g=st.rivalGame,f=g&&profileFinal(g);
  const one=n=>`<div>${teamMark(n,'pgMark xl')}<b>${esc(profileShort(n))}</b></div>`;
  const last=g?`<div class="pgLast"><span>${f?`${esc(f.h>f.a?g.home:g.away)} ${Math.max(f.h,f.a)}, ${esc(f.h>f.a?g.away:g.home)} ${Math.min(f.h,f.a)}`:`${esc(g.away)} at ${esc(g.home)}`}</span><small>${esc(profileDay(g.kickoff))}</small>${gameOpenHTML(g)}</div>`:'';
  return profilePanel('Rivalry',`<div class="pgVs">${p.team?`${one(p.team)}<i>vs</i>`:''}${one(p.rival)}</div>${r.graded?`<p class="pgBig"><b>${profileRecord(r)}</b><small>on ${esc(profileShort(p.rival))} games</small></p>`:''}${last}`,'rivalry');
}
function caseScout(st){
  const s=st.scout;
  if(!s)return '';
  const row=(t,label)=>`<li>${teamMark(t.team,'pgMark md')}<div><b>${esc(profileShort(t.team))}</b><small>${label}</small></div><b class="hi">${profileRecord(t)}</b></li>`;
  return profilePanel('Scouting report',`<ul class="pgRows">${s.best.map((t,i)=>row(t,i?'Reads well':'Reads best')).join('')}${s.worst?row(s.worst,'Blind spot'):''}</ul>`);
}
// Talk (Build 1217Q): what a fan brought to the debates, never which way
// they answered.
function caseDebates(st,mine){
  const r=st.debate;
  if(!r||!(r.votes||r.takes))return mine?profilePanel('In Talk','<p class="profEmpty">Answer a debate in Talk and this fills in.</p>'):'';
  const row=(l,v)=>v?`<li><div><b>${l}</b></div><b class="hi">${v}</b></li>`:'';
  return profilePanel('In Talk',`<ul class="pgRows">${row('Debates answered',r.votes)}${row('Takes written',r.takes)}${row('Fair points from the other side',r.fairOther)}${row('Minds changed',r.changedMinds)}${row('Taught someone something',r.learned)}${row('Topics started',r.topics)}</ul>`);
}
function caseCareer(st){
  const list=(st.career||[]).slice(0,6).reverse();
  if(!list.length)return '';
  const top=Math.max(...list.map(x=>x.hits),1);
  return profilePanel('Right calls by season',`<ul class="pgCols">${list.map(x=>`<li><div class="pgCol"><b>${x.hits}</b><i style="height:${Math.max(4,Math.round(x.hits/top*100))}px"></i><small>${esc(profileSeasonLabel(x.comp,x.season))}<br>${esc(PROFILE_SPORT_NAMES[x.comp]||'')}</small></div></li>`).join('')}</ul>`,'weeks',profileAside(profileRecord(st)));
}
// Banners for a player's best: best season, longest run, their team, class year.
function caseRing(p,st){
  const banners=[],seasons=(st.career||[]).filter(x=>x.graded>=10);
  const best=seasons.sort((a,b)=>b.hits/b.graded-a.hits/a.graded)[0];
  if(best)banners.push({b:profileSeasonLabel(best.comp,best.season),s:`${profilePct(best.hits,best.graded)} · best season`,gold:true});
  if(st.bestRun)banners.push({b:`W${st.bestRun}`,s:'Longest run'});
  if(st.dna?.team?.games)banners.push({b:`${st.dna.team.hits}–${st.dna.team.games-st.dna.team.hits}`,s:`${profileShort(p.team||'')} games`});
  banners.push({b:`${st.level?.level||0}`,s:profileClassYear(st.level?.level).name,gold:true});
  const c=p.team&&typeof teamColors==='function'?teamColors(p.team):null;
  return profilePanel('Ring of Honor',`<div class="profRing"${c?` style="--rb:${esc(c.bg)};--rf:${esc(c.fg)}"`:''}>${banners.map(x=>`<div class="profBanner2${x.gold?' gold':''}"><b>${esc(x.b)}</b><span>${esc(x.s)}</span></div>`).join('')}</div>`);
}

// ---- Profile page ------------------------------------------------------------
// The name in the style its owner earned.
function profileInkHTML(p){
  const ink=PROFILE_INKS[p?.ink]&&p.ink!=='none'?p.ink:'';
  return ink?`<span class="profInk ink-${esc(ink)}">${esc(p.name)}</span>`:esc(p?.name||'');
}
function profileDraftView(base){
  if(!PROFILE_EDIT)return base;
  const worn={...base,...PROFILE_EDIT,name:PROFILE_EDIT.name||base.handle||base.name},peek=PROFILE_PEEK;
  // A locked choice being tried on shows on the card only, never in the draft.
  if(peek){if(peek.key==='neonColor')worn.frame=peek.id==='lime'?'neon':'neon-'+peek.id;else worn[peek.key]=peek.id}
  return worn;
}
// Drawn backdrops (1216ZH) are SVG scenes, not CSS: mount them behind the
// profile and inside each picker swatch after every render.
function profileMountBackdrops(host){
  const B=window.MatchdayBackdrops;if(!B||!host)return;
  host.querySelectorAll('.pgArt,.profSwatch').forEach(el=>{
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
    host.innerHTML=head+`<div class="prof pg plain profPrivate" style="--pb:${PROFILE_PALETTES.terminal[0]};--pa:${PROFILE_PALETTES.terminal[1]}"><div class="pgArt pgSky bd-terminal"></div><div class="profShell"><header class="pgPanel pgTop">${profileAvatarHTML(p0,'xl')}
      <div class="pgWho"><h2>${esc(p0.name)}${profileRoleTag(p0)}</h2><p>This profile is private.</p></div></header></div></div>`;
    tagPageHeadSafe();return;
  }
  const p=profileDraftView(p0),st=p0.stats||{},lvl=st.level||{level:0,xp:0,floor:0,next:100};
  const hometown=profileHometown(p);
  const teamTheme=p.backdrop==='team'&&p.team&&typeof teamColors==='function'?teamColors(p.team):null;
  const editing=mine&&!!PROFILE_EDIT,recovering=mine&&!editing&&!!PROFILE_RECOVERY,reviewing=mine&&!editing&&!recovering&&!!(PROFILE_REVIEW||PROFILE_VISITS);
  // "Team colors" needs a team whose colours are known; otherwise the terminal look.
  const backdrop=p.backdrop==='team'?(teamTheme?'team':'terminal'):(PROFILE_BACKDROPS[p.backdrop]?p.backdrop:'terminal');
  const [base,accent]=profilePalette(backdrop,teamTheme);
  const themeVars=` style="--pb:${esc(base)};--pa:${esc(accent)}${teamTheme?`;--tb:${esc(teamTheme.bg)};--tb-fg:${esc(teamTheme.fg)}`:''}"`;
  let h=head+(mine&&PROFILE_FLASH?`<div class="commFlash" role="status">${esc(PROFILE_FLASH)}</div>`:'')+'\u0000BAR\u0000'+`<div class="prof pg${window.MatchdayBackdrops?.ids.includes(backdrop)||backdrop==='dusk'?'':' plain'}"${themeVars}><div class="pgArt pgSky bd-${esc(backdrop)}"></div><div class="profShell">`;
  const stamps=profileTaglineList(p);
  // One quiet line of facts under the name.
  const facts=[p.team?`${esc(homeShort(p.team))} fan${p.fanSince?` since ${esc(String(p.fanSince))}`:''}`:p.fanSince?`Fan since ${esc(String(p.fanSince))}`:'',
    p.rival?`Rival: ${esc(homeShort(p.rival))}`:'',esc(hometown),p0.memberSince?`Joined ${esc(new Date(Number(p0.memberSince)).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'}))}`:''].filter(Boolean);
  // Account actions sit in a bar above the framed card (owner, 2026-12-17).
  const barInner=`${mine?(editing||recovering||reviewing?'':`<div class="profBtns"><button type="button" class="profBtn" onclick="startProfileEdit()">Edit profile</button><button type="button" class="profBtn ghost" onclick="openRecovery()">Recovery code</button>${PROFILE_PICTURES_WAITING&&p0.role==='founder'?`<button type="button" class="profBtn ghost" onclick="openPictureReview()">Review pictures (${PROFILE_PICTURES_WAITING})</button>`:''}${p0.role==='founder'?'<button type="button" class="profBtn ghost" onclick="openVisitors()">Visitors</button>':''}</div>`):`<div class="profBtns"><button type="button" class="profBtn ghost" onclick="setView('players')">All fans</button>${PROFILE_ME?.role==='founder'?`${p0.picture?`<button type="button" class="profBtn ghost" onclick="moderateProfile('remove')">Remove picture</button>`:''}${p0.photo?`<button type="button" class="profBtn ghost" onclick="moderateProfile('remove','photo')">Remove photo</button>`:''}${p0.bio||p0.cardLine?`<button type="button" class="profBtn ghost" onclick="moderateProfile('clear-bio')">Clear text</button>`:''}`:''}</div>`}`;
  // The buttons sit in the page title row, so they take no row of their own
  // (owner, 2026-12-17: "wasted space").
  h=h.replace('\u0000BAR\u0000','');
  if(barInner.trim())h=h.replace(`${ACCOUNTS_BETA_TAG}</div>`,`${ACCOUNTS_BETA_TAG}<div class="profBar">${barInner}</div></div>`);
  h+=`<header class="pgPanel pgTop${(lvl.level||0)>=PROFILE_FOIL_LEVEL?' foil':''}">${profileAvatarHTML(p,'xl')}
    <div class="pgWho"><h2>${profileInkHTML(p)}${profileRoleTag(p)}${mine&&p0.private?'<span class="profPrivTag">Private</span>':''}</h2>
      ${p.bio?`<p>${esc(p.bio)}</p>`:''}${stamps.length?`<p class="hi">${stamps.map(id=>`${esc(PROFILE_TAGLINES[id])}`).join('')}</p>`:''}
      ${facts.length?`<small>${facts.map(x=>`<span>${x}</span>`).join('')}</small>`:''}</div>
    ${profileMedalHTML(lvl)}
  </header>`;
  if(editing)h+=profileEditorHTML(p0);
  else if(recovering)h+=profileRecoveryHTML();
  else if(reviewing)h+=PROFILE_VISITS?profileVisitsHTML():profileReviewHTML();
  else{
    const shown=p.showcases&&p.showcases.length?p.showcases:['next','record','form','badges'];
    const lv=Number(lvl.level)||0,on=k=>shown.includes(k)&&!profileShowcaseLock(k,lv);
    // The page (owner, 2026-12-24): the big spot beside the rivalry or the
    // trophies, then games as tiles, Fan DNA, the season, and the sections the
    // player chose, in their order. A visitor never sees an empty section.
    const memories=on('memories')?st.memories||[]:[],spot=profileSpot(p,st,mine,memories);
    const rivalry=on('rivalry')&&spot.key!=='rival'?caseRivalry(p,st,mine):'',trophies=caseBadges(st,!rivalry&&!!spot.html,spot.key==='trophy'?p.spot:'');
    const beside=rivalry||trophies;
    h+=`<div class="pgBody">${spot.html&&beside?`<div class="pgTwo">${spot.html}${beside}</div>`:spot.html+beside}${rivalry?trophies:''}${caseAllBadges(st)}`;
    // Game tiles: the fan's chosen games first, then their hardest right calls.
    const used=new Set([spot.key]),games=[];
    const add=(x,note,foot)=>{const k=profileGameKey(x);if(!used.has(k)){used.add(k);games.push(profileGameTile(x,note,foot))}};
    // With something else in the big spot, the pinned game leads the tiles.
    const pinned=['rival','trophy','bracket','teams','photo'].includes(spot.key)&&profilePinned(p,st,mine);
    if(pinned){used.add(profileGameKey(st.potw));games.push(profileTile(profileVenueHTML(pinned.view),esc(pinned.note),pinned.title,esc(pinned.when),gameOpenHTML(st.potw)))}
    memories.forEach(x=>add(x,'Never forget it',`${profileCallNote(x)} · ${profileDay(x.kickoff)}`));
    const bracket=on('bracket')&&spot.key!=='bracket'?caseBracket(st,mine):'',room=4-(bracket?1:0);
    for(const x of profileBoldCalls(st))if(games.length<Math.min(room,bracket?2:3))add(x);
    const tiles=games.slice(0,room).concat(bracket||[]);
    if(tiles.length)h+=`<div class="pgTiles" style="--n:${tiles.length}">${tiles.join('')}</div>`;
    h+=caseDna(p,st,mine);
    const caseHTML=k=>profileShowcaseLock(k,lv)?'':k==='team'?caseTeam(p,mine):k==='top5'?caseTop5(p,mine):k==='calls'?caseCalls(st,mine)
      :k==='scout'?caseScout(st):k==='career'?caseCareer(st):k==='ring'?caseRing(p,st):k==='debates'?caseDebates(st,mine):k==='follows'?caseFollows(p,mine):'';
    // Two to a row; an odd one out takes the whole row.
    // Your own sections that wait for something come last, a slim row each.
    const all=[caseSeason(st),caseWeeks(st),...shown.filter(k=>!PROFILE_CORE_CASES.has(k)&&!(spot.key==='teams'&&(k==='team'||k==='top5'))).map(caseHTML)].filter(Boolean);
    const waits=x=>x.includes('class="profEmpty"'),rest=all.filter(x=>!waits(x));
    for(let i=0;i<rest.length;i+=2)h+=(rest[i+1]?`<div class="pgHalf">${rest[i]}${rest[i+1]}</div>`:rest[i])+(i?'':caseWeekPicks(st));
    h+=all.filter(waits).join('');
    h+=`</div>`;
  }
  h+=`</div></div>`;
  host.innerHTML=h;
  profileMountBackdrops(host);
  profilePauseOffscreen(host);
  if(VIEW==='profile'&&typeof tagPageHead==='function')tagPageHead();
  if(editing&&PROFILE_EDIT_FOCUS){const el=host.querySelector(PROFILE_EDIT_FOCUS);if(el){el.focus();if(el.setSelectionRange&&typeof el.value==='string')el.setSelectionRange(el.value.length,el.value.length)}PROFILE_EDIT_FOCUS=''}
}

// Scrolling stays smooth (1217R, owner: "scrolling is a bit laggy"): the
// spinning frame and the holo plate stop while the card is off screen, so
// nothing repaints behind the page as it scrolls.
let PROFILE_CARD_OBSERVER=null;
function profilePauseOffscreen(host){
  const card=host.querySelector('.pgTop');
  if(!card||typeof IntersectionObserver!=='function')return;
  PROFILE_CARD_OBSERVER?.disconnect();
  PROFILE_CARD_OBSERVER=new IntersectionObserver(es=>{for(const e of es)host.querySelector('.prof')?.classList.toggle('offscreen',!e.isIntersecting)});
  PROFILE_CARD_OBSERVER.observe(card);
}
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
  PROFILE_EDIT={name:p.chosenName?p.name:'',avatar:p.avatar,frame:p.frame,backdrop:p.backdrop,aura:p.aura||'none',ink:p.ink||'none',spot:p.spot||'',tagline:p.tagline,team:p.team||'',showcases:[...(p.showcases||[])],
    badges:profileShownBadges(p.stats||{}),badgesOff:!!p.badgesOff,
    taglines:profileTaglineList(p),homeCountry:p.homeCountry||'',homeRegion:p.homeRegion||'',rival:p.rival||'',topTeams:[...(p.topTeams||[])],potw:p.potw||'',bio:p.bio||'',
    fanSince:p.fanSince?String(p.fanSince):'',memories:[...(p.memories||[])],private:!!p.private};
  PROFILE_EDIT.caption=p.photo?.caption||'';
  PROFILE_REVIEW=null;PROFILE_VISITS=null;PROFILE_PICTURE_ERR=PROFILE_PHOTO_ERR='';
  PROFILE_EDIT_ERR=null;PROFILE_TAB='about';PROFILE_SLOT='avatar';PROFILE_PEEK=null;PROFILE_EDIT_FOCUS=focus||'#profNameInput';renderProfile(true);
  // "Pin a pick" lands on the pick list itself, not the top of the form.
  if(focus)document.querySelector(focus)?.scrollIntoView({block:'center'});
}
function cancelProfileEdit(){PROFILE_EDIT=null;PROFILE_PEEK=null;profileDropAdjust();PROFILE_EDIT_ERR=null;PROFILE_BADGE_NOTE='';renderProfile(true)}
function profileEditSet(key,value,focus){
  if(!PROFILE_EDIT)return;
  // Picking Neon again keeps its colour; a colour swatch rewrites the frame.
  if(key==='neonColor'){key='frame';value=value==='lime'?'neon':'neon-'+value}
  else if(key==='frame'&&value==='neon'&&profileFrameParts(PROFILE_EDIT.frame).base==='neon')value=PROFILE_EDIT.frame;
  if(key==='spot'&&PROFILE_PIC_ADJUST?.wide){if(PROFILE_PICTURE_BUSY)return;profileDropAdjust()}
  PROFILE_EDIT[key]=value;PROFILE_PEEK=null;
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
  if(shape){PROFILE_EDIT_ERR={field:'name',error:shape};PROFILE_TAB='about';PROFILE_EDIT_FOCUS='#profNameInput';renderProfile(true);return}
  if(PROFILE_PICTURE_BUSY)return;
  // A picture still being framed, or a new caption, goes first: Save means all of it.
  if(PROFILE_PIC_ADJUST){
    PROFILE_TAB=PROFILE_PIC_ADJUST.wide?'about':'look';if(!PROFILE_PIC_ADJUST.wide)PROFILE_SLOT='avatar';
    await profileSaveAdjusted();if(PROFILE_PIC_ADJUST||!PROFILE_EDIT)return;
  }else if(PROFILE_EDIT.spot==='photo'&&PROFILE_ME?.photo&&PROFILE_EDIT.caption.trim()!==PROFILE_ME.photo.caption){
    PROFILE_SAVING=true;renderProfile(true);
    const c=await lbPost('photo-upload',{deviceId:deviceId(),handle:guestHandle(),caption:PROFILE_EDIT.caption});
    PROFILE_SAVING=false;if(!PROFILE_EDIT)return;
    if(!c?.ok){PROFILE_PHOTO_ERR=c?.error||'Could not save the caption. Try again.';PROFILE_TAB='about';PROFILE_EDIT_FOCUS='#profCaption';renderProfile(true);return}
    PROFILE_PHOTO_ERR='';profileApplyOwn(c);
  }
  PROFILE_SAVING=true;renderProfile(true);
  const d=await lbPost('profile-save',{deviceId:deviceId(),handle:guestHandle(),...PROFILE_EDIT});
  PROFILE_SAVING=false;
  if(d&&d.ok&&d.profile){
    PROFILE_ME=PROFILE_SHOWN=d.profile;PROFILE_EDIT=null;PROFILE_EDIT_ERR=null;
    if(d.picturesWaiting!==undefined)PROFILE_PICTURES_WAITING=d.picturesWaiting;
    rememberProfileIdentity(d.profile);
    PLAYERS_AT=0;if(typeof COMM_BOARD!=='undefined'){COMM_BOARD=null;COMM_FETCHED=''}
  }else{
    PROFILE_EDIT_ERR={field:d?.field||'',error:d?.error||'Could not save. Try again.'};PROFILE_TAB=profileTabFor(PROFILE_EDIT_ERR.field);PROFILE_PEEK=null;
    if(d?.field==='name')PROFILE_EDIT_FOCUS='#profNameInput';
    else if(d?.field==='bio')PROFILE_EDIT_FOCUS='#profBioInput';
  }
  renderProfile(true);
}
// ---- Edit profile (Build 1229W, owner 2026-12-24: "the edit screen is great")
// Four tabs, one group at a time. Everything a player wears is under "Your
// look": what they have first, then what is left to earn with what it takes.
// The fan card above the tabs is the preview.
let PROFILE_TAB='about',PROFILE_SLOT='avatar';
let PROFILE_PEEK=null;  // a locked choice being looked at: {key,id}. Never in the draft.
const PROFILE_TABS={about:'About you',look:'Your look',sections:'Sections',badges:'Badges'};
const PROFILE_SLOTS={avatar:'Picture',frame:'Border',neonColor:'Neon color',aura:'Glow',ink:'Name style',backdrop:'Backdrop'};
const PROFILE_LOCK_KIND={frame:'frame',neonColor:'glow',backdrop:'backdrop',aura:'aura',ink:'ink'};
const PROFILE_PICKS={frame:PROFILE_FRAMES,neonColor:PROFILE_NEON_COLORS,backdrop:PROFILE_BACKDROPS,aura:PROFILE_AURAS,ink:PROFILE_INKS};
function profileTabOpen(tab){if(!PROFILE_TABS[tab])return;PROFILE_TAB=tab;PROFILE_PEEK=null;PROFILE_EDIT_FOCUS=`[data-tab="${tab}"]`;renderProfile(true)}
function profileSlotOpen(key){if(!PROFILE_SLOTS[key])return;PROFILE_SLOT=key;PROFILE_PEEK=null;PROFILE_EDIT_FOCUS=`[data-slot="${key}"]`;renderProfile(true)}
function profilePeek(key,id){
  if(!PROFILE_EDIT||!PROFILE_PICKS[key]?.[id])return;
  PROFILE_PEEK={key,id};PROFILE_EDIT_FOCUS=`[data-pick="${id}"]`;renderProfile(true);
}
function profilePeekEnd(){const id=PROFILE_PEEK?.id;PROFILE_PEEK=null;PROFILE_EDIT_FOCUS=id?`[data-pick="${id}"]`:'';renderProfile(true)}
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&PROFILE_EDIT&&PROFILE_PEEK)profilePeekEnd()});
// A save that fails opens the tab the problem is on.
function profileTabFor(field){
  if(PROFILE_LOCK_KIND[field]||field==='avatar'){PROFILE_SLOT=field;return 'look'}
  return field==='badges'?'badges':field==='showcases'?'sections':field?'about':PROFILE_TAB;
}
function profileRarityTag(id){const r=PROFILE_RARITY[id];return r?`<span class="profRarity ${esc(r.toLowerCase())}">${esc(r)}</span>`:''}
// The locked choice on the card above: its name, how rare it is and every
// condition with the player's own progress.
function profileUnlockHTML(){
  if(!PROFILE_PEEK)return '';
  const {key,id}=PROFILE_PEEK,steps=profileUnlockSteps(PROFILE_LOCK_KIND[key]+':'+id);
  // The card can be off screen by now, so the bar shows it too.
  const worn=profileDraftView(PROFILE_ME||{}),mini=key==='backdrop'?'':key==='ink'?`<span class="pkTry" style="${profileTeamVars(worn.team)}">${profileInkHTML(worn)}</span>`:`<span class="pkTry">${profileAvatarHTML(worn,'sm aura')}</span>`;
  return `<div class="profUnlock" role="status"><p>${mini}<b>${esc(PROFILE_PICKS[key][id])}</b>${key==='backdrop'?profileRarityTag(id):''}<span>Trying it on</span></p>
    <ul>${steps.map(s=>`<li class="${s.done?'done':''}"><span>${esc(s.label)}</span><b>${s.done?'✓ ':''}${s.have}${s.unit} / ${s.need}${s.unit}</b><i aria-hidden="true"><u style="width:${Math.round(s.have*100/s.need)}%"></u></i></li>`).join('')}</ul>
    <button type="button" class="profBtn ghost" onclick="profilePeekEnd()">Take off</button></div>`;
}
const profileLockMark=text=>`<em class="pkLock"><svg viewBox="0 0 12 14" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="1" y="6" width="10" height="7.4" rx="1.6" fill="currentColor"/></svg>${esc(text)}</em>`;
function profileGroup(title,tiles,cls){return tiles.length?`<div class="pkGroup"><h4>${title} <b>${tiles.length}</b></h4><div class="pkGrid ${cls}">${tiles.join('')}</div></div>`:''}
function profileChoiceGroups(key,options,current,render){
  const kind=PROFILE_LOCK_KIND[key],lockOf=id=>kind?profileLock(kind+':'+id):'',ids=Object.keys(options),own=ids.filter(id=>!lockOf(id));
  const js=v=>esc(JSON.stringify(v)),tile=id=>{
    const lock=lockOf(id),on=id===current,name=render.label(id),rare=key==='backdrop'?profileRarityTag(id):'',art=`<span class="pkArt">${render.html(id)}</span>${rare}<small>${esc(name)}</small>`;
    if(lock)return `<button type="button" class="pkTile locked${PROFILE_PEEK?.id===id&&PROFILE_PEEK.key===key?' on':''}" data-pick="${esc(id)}" aria-label="${esc(`Try on ${name}, locked. ${profileLockTip(kind+':'+id)}`)}" onclick="profilePeek(${js(key)},${js(id)})">${art}${profileLockMark(lock)}</button>`;
    return `<button type="button" class="pkTile${on?' on':''}" data-pick="${esc(id)}" aria-pressed="${on}" onclick="profileEditSet(${js(key)},${js(id)},${js(`[data-pick="${id}"]`)})">${art}${on?'<span class="pkTick" aria-hidden="true"></span>':''}</button>`;
  };
  return profileGroup('Yours',own.map(tile),'of-'+key)+profileGroup('To earn',ids.filter(id=>!own.includes(id)).map(tile),'of-'+key);
}
function profileLookHTML(base,preview){
  const e=PROFILE_EDIT,fp=profileFrameParts(e.frame),has=!!(base.pictureData||base.picture);
  const av=(over,size='sm')=>profileAvatarHTML({...preview,aura:'none',...over},size);
  const look={
    avatar:{o:has?{photo:1,...PROFILE_ART_AVATARS}:PROFILE_ART_AVATARS,c:e.avatar,label:id=>PROFILE_AVATARS[id]?.label||'Your picture',html:id=>av({avatar:id,frame:'none'})},
    frame:{o:PROFILE_FRAMES,c:fp.base,label:id=>PROFILE_FRAMES[id],html:id=>av({frame:id==='neon'&&fp.base==='neon'?e.frame:id})},
    neonColor:{o:PROFILE_NEON_COLORS,c:fp.base==='neon'?fp.color:'',label:id=>PROFILE_NEON_COLORS[id]||'Off',html:id=>`<span class="profGlowDot nc-${esc(id||'off')}"></span>`},
    aura:{o:PROFILE_AURAS,c:e.aura,label:id=>PROFILE_AURAS[id],html:id=>av({aura:id},'sm aura')},
    ink:{o:PROFILE_INKS,c:e.ink,label:id=>PROFILE_INKS[id],html:id=>`<span class="profInkSwatch" style="${profileTeamVars(e.team)}">${profileInkHTML({name:'Aa',ink:id})}</span>`},
    backdrop:{o:PROFILE_BACKDROPS,c:e.backdrop,label:id=>PROFILE_BACKDROPS[id],html:id=>`<span class="profSwatch bd-${esc(id)}"${id==='team'&&e.team&&typeof teamColors==='function'&&teamColors(e.team)?` style="--tb:${esc(teamColors(e.team).bg)}"`:''}></span>`}};
  const slot=look[PROFILE_SLOT],err=PROFILE_EDIT_ERR||{};
  return `<div class="pkLook"><div class="pkSlots" role="group" aria-label="Parts of your look">${Object.entries(PROFILE_SLOTS).map(([k,name])=>`<button type="button" class="pkSlot${k===PROFILE_SLOT?' on':''}" data-slot="${k}" aria-pressed="${k===PROFILE_SLOT}" onclick="profileSlotOpen('${k}')"><span class="pkArt">${look[k].html(look[k].c)}</span><span><b>${name}</b><small>${esc(look[k].label(look[k].c))}</small></span></button>`).join('')}</div>
    <div class="pkPick">${PROFILE_LOCK_KIND[err.field]===PROFILE_LOCK_KIND[PROFILE_SLOT]&&err.field===PROFILE_SLOT&&err.error?`<p class="profErr" role="alert">${esc(err.error)}</p>`:''}${PROFILE_SLOT==='avatar'?profilePictureField(base):''}${profileChoiceGroups(PROFILE_SLOT,slot.o,slot.c,slot)}</div></div>`;
}
function profileSectionsHTML(e){
  const level=Number(PROFILE_ME?.stats?.level?.level)||0,name=id=>esc(PROFILE_SHOWCASES[id]);
  // The fan card's fixed parts (Fan DNA, this season, trophies) always show,
  // so only the extras are listed. What a level opens comes last, lowest first.
  const ids=Object.keys(PROFILE_SHOWCASES).filter(id=>!PROFILE_CORE_CASES.has(id)),locked=ids.filter(id=>profileShowcaseLock(id,level)).sort((a,b)=>PROFILE_SHOWCASE_LEVELS[a]-PROFILE_SHOWCASE_LEVELS[b]);
  const on=(e.showcases||[]).filter(id=>ids.includes(id)&&!locked.includes(id)),off=ids.filter(id=>!on.includes(id)&&!locked.includes(id));
  const move=(id,dir,off,word,mark)=>`<button type="button" data-move="${id}${dir}" aria-label="Move ${name(id)} ${word}"${off?' disabled':''} onclick="profileEditSectionMove('${esc(id)}',${dir})">${mark}</button>`;
  return `<div class="pkCols"><div><h4>On your profile</h4>${on.length?`<ol class="pkList">${on.map((id,i)=>`<li data-row="${esc(id)}"><b>${i+1}</b><span>${name(id)}</span>${move(id,-1,i===0,'up','↑')}${move(id,1,i===on.length-1,'down','↓')}<button type="button" aria-label="Remove ${name(id)}" onclick="profileEditSection('${esc(id)}',false)">×</button></li>`).join('')}</ol>`:'<p class="profHint">No extra sections yet.</p>'}</div>
    <div><h4>Add a section</h4>${off.length?`<ol class="pkList">${off.map(id=>`<li><span>${name(id)}</span><button type="button" class="add" data-add="${esc(id)}" aria-label="Add ${name(id)}" onclick="profileEditSection('${esc(id)}',true)">Add</button></li>`).join('')}</ol>`:'<p class="profHint">Everything you have is on your profile.</p>'}</div></div>
    ${locked.length?`<div class="pkWide"><h4>To earn</h4><div class="pkNext">${locked.map(id=>`<span><b>${name(id)}</b>${profileLockMark(`Level ${PROFILE_SHOWCASE_LEVELS[id]}`)}</span>`).join('')}</div></div>`:''}`;
}
function profileEditSection(id,show){
  if(!PROFILE_EDIT||!PROFILE_SHOWCASES[id]||profileShowcaseLock(id,PROFILE_ME?.stats?.level?.level))return;
  const list=(PROFILE_EDIT.showcases||[]).filter(x=>x!==id);
  if(show)list.push(id);
  PROFILE_EDIT.showcases=list.slice(0,PROFILE_SHOWCASE_MAX);
  PROFILE_EDIT_FOCUS=show?`[data-row="${id}"] button:not(:disabled)`:`[data-add="${id}"]`;renderProfile(true);
}
function profileEditSectionMove(id,dir){
  if(!PROFILE_EDIT)return;
  // The saved list also holds the card's fixed parts; a move steps over them.
  const list=[...(PROFILE_EDIT.showcases||[])],i=list.indexOf(id);let j=i+dir;
  while(list[j]&&(PROFILE_CORE_CASES.has(list[j])||!PROFILE_SHOWCASES[list[j]]))j+=dir;
  if(i<0||j<0||j>=list.length)return;
  [list[i],list[j]]=[list[j],list[i]];
  PROFILE_EDIT.showcases=list;
  // Stay on the same arrow until it runs out, then on the other one.
  PROFILE_EDIT_FOCUS=`[data-move="${id}${dir}"]:not(:disabled)`;renderProfile(true);
  if(!document.activeElement?.dataset?.move)document.querySelector(`[data-move="${id}${-dir}"]`)?.focus();
}
function profileBadgesHTML(base){
  const e=PROFILE_EDIT,st=base.stats||{},earned=new Set(st.badges||[]),chosen=e.badges||[],ids=Object.keys(PROFILE_BADGES);
  const own=id=>{const on=chosen.includes(id);return `<button type="button" class="pkTile${on?' on':''}" data-badge="${esc(id)}"${id==='welcome'&&profileJoinLabel(base.memberSince)?` title="Joined ${profileJoinLabel(base.memberSince)}"`:''} role="checkbox" aria-checked="${on}" onclick="profileEditBadge('${esc(id)}')"><span class="pkArt">${profileBadgeImg(id)}</span><small>${esc(profileBadgeName(id,st))}</small><em>${esc(profileBadgeDesc(id,st,true))}</em>${on?'<span class="pkTick" aria-hidden="true"></span>':''}</button>`};
  const todo=id=>`<div class="pkTile locked"><span class="pkArt">${profileBadgeImg(id)}</span><small>${esc(PROFILE_BADGES[id].name)}</small>${profileLockMark(profileBadgeDesc(id,st,false))}</div>`;
  return `<div class="pkBar"><label class="profSwitch"><input id="profBadgesOn" type="checkbox"${e.badgesOff?'':' checked'} onchange="profileEditBadgesOn(this.checked)"><i aria-hidden="true"></i>Show badges on my profile</label>
      <span><b>${chosen.length} / ${PROFILE_BADGE_MAX}</b> chosen</span><button type="button" class="profBadgeClear gamesTextLink" onclick="profileEditBadgesClear()">Clear all</button></div>
    ${PROFILE_BADGE_NOTE?`<p class="profErr" role="alert">${esc(PROFILE_BADGE_NOTE)}</p>`:''}
    <div class="${e.badgesOff?'pkOff':''}">${profileGroup('Yours',ids.filter(id=>earned.has(id)).map(own),'of-badge')}${profileGroup('To earn',ids.filter(id=>!earned.has(id)).map(todo),'of-badge')}</div>`;
}
// Saved choices stay in the list even when today's ratings lack them, so
// saving never quietly drops a team.
function profileTeamOptions(...saved){
  let names=[];
  try{names=typeof acctRatedNames==='function'?acctRatedNames():[]}catch(e){}
  const follow=typeof favoriteTeams==='function'?favoriteTeams():[];
  return [...new Set([...saved.flat(),...follow,...names])].filter(Boolean);
}
// The big spot, picked by picture. A choice that is missing what it shows says
// what it needs; a game and a trophy ask which one.
function profileSpotPicker(base,opts,fieldErr){
  const e=PROFILE_EDIT,st=base.stats||{},earned=(st.badges||[]).filter(id=>PROFILE_BADGES[id]),framing=!!PROFILE_PIC_ADJUST?.wide,kind=framing?'photo':profileSpotKind(e.spot),teams=profileSpotTeams(e),photo=profilePhotoSrc(base);
  const trophy=kind==='trophy'?e.spot:profileShownBadges(st).find(id=>earned.includes(id))||earned[earned.length-1]||'';
  const pinned=e.potw&&e.potw===base.potw&&st.potw?profilePinned(base,st,true)?.view:null,best=!e.potw&&profileBoldCalls(st)[0];
  const art={
    game:()=>pinned||best?profileVenueHTML(pinned||best):`<div class="pgVenue bare">${profileVenueSVG(currentSportKey(),'','')}</div>`,
    rivalry:()=>e.team&&e.rival?profileRivalArt(e.team,e.rival,profileMeeting(e.team,e.rival)):'',
    trophy:()=>trophy?profileTrophyArt(trophy):'',
    bracket:()=>st.bracket?profileCrownArt(st.bracket):'',
    teams:()=>teams.length?profileFlagsArt(teams):'',
    photo:()=>framing||photo?profilePhotoArt(framing?PROFILE_PIC_ADJUST.url:photo):'<span class="phAdd"><svg viewBox="0 0 48 40" aria-hidden="true"><path d="M4 11h9l4-6h14l4 6h9v25H4z"/><circle cx="24" cy="22.5" r="7.5"/></svg></span>'
  };
  const needs={rivalry:'Pick a team and a rival first',trophy:'Earn a trophy first',bracket:'Fill a playoff bracket first',teams:'Pick a team first'};
  const tiles=Object.entries(PROFILE_SPOTS).map(([k,name])=>{
    const html=art[k](),on=k===kind,value=k==='game'?'':k==='trophy'?trophy:k;
    return `<button type="button" class="pkTile${on?' on':''}" data-spot="${k}" aria-pressed="${on}"${html||on?'':' disabled'} onclick="${k==='photo'&&!photo?'profilePhotoChoose()':`profileEditSet('spot','${esc(value)}','[data-spot=${k}]')`}"><span class="pkArt">${html||`<em>${needs[k]}</em>`}</span><small>${name}</small>${on?'<i class="pkTick" aria-hidden="true"></i>':''}</button>`;
  }).join('');
  const which=kind==='game'?`<label class="profField"><span>Which game</span><select id="profPin" onchange="profileEditSet('potw',this.value,'#profPin')"><option value="">Your best call</option>${opts(profilePinOptions(e.potw).map(o=>[o.value,o.label]),e.potw)}</select></label>${fieldErr('potw')}<p class="profHint">Your side stays hidden from others until kickoff.</p>`
    :kind==='trophy'?`<label class="profField"><span>Which trophy</span><select id="profTrophyPick" onchange="profileEditSet('spot',this.value,'#profTrophyPick')">${opts(earned.map(id=>[id,profileBadgeName(id,st)]),e.spot)}</select></label>`:'';
  const own=kind==='photo'&&(framing||photo)?profilePhotoHTML(base,photo):PROFILE_PHOTO_ERR?`<p class="profErr" role="alert">${esc(PROFILE_PHOTO_ERR)}</p>`:'';
  return `<div class="pkWide pkSpot"><h4>Big spot</h4><div class="pkSpots" role="group" aria-label="Big spot">${tiles}</div>${which?`<div class="pkWhich">${which}</div>`:''}${own}<input id="profPhotoFile" type="file" accept="image/jpeg,image/png,image/webp" hidden onchange="profilePickPicture(this,true)">${fieldErr('spot')}</div>`;
}
function profilePhotoChoose(){if(!PROFILE_PICTURE_BUSY)document.getElementById('profPhotoFile')?.click()}
function profileCaptionInput(el){
  if(!PROFILE_EDIT)return;
  PROFILE_EDIT.caption=el.value;
  const n=document.getElementById('profCaptionCount');if(n)n.textContent=`${el.value.length}/${PROFILE_CAPTION_MAX}`;
}
// The photo being framed, or the one already there, beside its caption. The
// lines mark what a phone shows of it.
function profilePhotoHTML(base,src){
  const a=PROFILE_PIC_ADJUST?.wide?PROFILE_PIC_ADJUST:null,e=PROFILE_EDIT,busy=PROFILE_PICTURE_BUSY,off=busy?' disabled':'',guide='<i class="phPhone"><b>Phones show this part</b></i>';
  const frame=a?`<div class="profPicCrop phFrame" tabindex="0" role="img" aria-label="Your photo. Drag or use the arrow keys to move it, plus and minus to zoom." onpointerdown="profilePicDragStart(event)" onwheel="profilePicWheel(event)" onkeydown="profilePicKey(event)"><img src="${esc(a.url)}" alt="" draggable="false" style="${profilePicStyle(a)}">${guide}</div>`
    :`<div class="profPicCrop phFrame still"><img src="${esc(src)}" alt="Your photo">${guide}</div>`;
  const btn=(text,fn,ghost)=>`<button type="button" class="profBtn${ghost?' ghost':''}" onclick="${fn}()"${off}>${text}</button>`;
  return `<div class="phCrop">${frame}<div class="phSide">
    <label class="profField"><span>Caption <small id="profCaptionCount">${e.caption.length}/${PROFILE_CAPTION_MAX}</small></span><input id="profCaption" type="text" maxlength="${PROFILE_CAPTION_MAX}" autocomplete="off" value="${esc(e.caption)}" placeholder="Snow, overtime, section 14" oninput="profileCaptionInput(this)"></label>
    ${a?`<div class="profField"><label class="profPicZoom"><span>Zoom</span><input id="profPicZoom" type="range" min="1" max="4" step="0.01" value="${a.zoom}" oninput="profilePicZoom(this.value)"${off}></label></div>`:''}
    <p class="profHint">${!a&&base.photo?.status==='pending'?'Waiting for approval. Only you can see it until then.':'Use a photo you took, and only with people who said yes. Every photo is checked before others see it.'}</p>
    <div class="profPicActions">${a?btn(busy?'Checking…':'Use this photo','profileSaveAdjusted')+btn('Choose another','profilePhotoChoose',1)+btn('Cancel','profileCancelAdjust',1):btn('Change photo','profilePhotoChoose',1)+btn('Remove','profileRemovePhoto',1)}</div>
    ${PROFILE_PHOTO_ERR?`<p class="profErr" role="alert">${esc(PROFILE_PHOTO_ERR)}</p>`:''}</div></div>`;
}
async function profileRemovePhoto(){
  if(PROFILE_PICTURE_BUSY)return;
  PROFILE_PICTURE_BUSY=true;PROFILE_PHOTO_ERR='';renderProfile(true);
  const d=await lbPost('photo-remove',{deviceId:deviceId(),handle:guestHandle()});
  PROFILE_PICTURE_BUSY=false;
  if(d&&d.ok&&d.profile){
    profileApplyOwn(d);
    if(PROFILE_EDIT){PROFILE_EDIT.caption='';if(PROFILE_EDIT.spot==='photo')PROFILE_EDIT.spot=''}
  }else PROFILE_PHOTO_ERR=d?.error||'Could not remove it. Try again.';
  renderProfile(true);
}
function profileAboutHTML(base){
  const e=PROFILE_EDIT,err=PROFILE_EDIT_ERR||{},shapeErr=profileNameShapeError(e.name);
  const fieldErr=f=>err.field===f&&err.error?`<p class="profErr" role="alert">${esc(err.error)}</p>`:'';
  const teams=profileTeamOptions(e.team,e.rival,e.topTeams||[]);
  const opts=(list,now)=>list.map(([v,n])=>`<option value="${esc(v)}"${String(now)===String(v)?' selected':''}>${esc(n)}</option>`).join(''),teamOpts=(list,now)=>opts(list.map(n=>[n,n]),now);
  return `<div class="pkCols"><div><h4>You</h4>
      <label class="profField"><span>Name</span><input id="profNameInput" type="text" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(e.name)}" placeholder="${esc(base.handle||'Your name')}" oninput="profileNameInput(this)" onkeydown="if(event.key==='Enter')saveProfileEdit()"></label>
      <p id="profNameErr" class="profErr" role="alert"${shapeErr?'':' hidden'}>${esc(shapeErr)}</p>${err.field==='name'&&!shapeErr?fieldErr('name'):''}
      <label class="profField"><span>Description <small id="profBioCount">${(e.bio||'').length}/${PROFILE_BIO_MAX}</small></span><textarea id="profBioInput" rows="4" maxlength="${PROFILE_BIO_MAX}" spellcheck="true" placeholder="A line about you as a fan" oninput="profileBioInput(this)">${esc(e.bio||'')}</textarea></label>${fieldErr('bio')}
      <div class="profSlots ${e.homeCountry==='US'?'two':'one'}"><label class="profField"><span>Country</span><select onchange="profileEditHome(this.value,'')"><option value="">None</option>${opts(profileCountryOptions(),e.homeCountry)}</select></label>
      ${e.homeCountry==='US'?`<label class="profField"><span>State</span><select onchange="profileEditHome('US',this.value)"><option value="">None</option>${opts(Object.entries(PROFILE_US_STATES),e.homeRegion)}</select></label>`:''}</div>${fieldErr('home')}</div>
    <div><h4>Your team</h4>
      <div class="profSlots two"><label class="profField"><span>Favorite team</span><select onchange="profileEditSet('team',this.value)"><option value="">None</option>${teamOpts(teams,e.team)}</select></label>
      <label class="profField"><span>Rival</span><select onchange="profileEditSet('rival',this.value)"><option value="">None</option>${teamOpts(teams.filter(n=>n!==e.team),e.rival)}</select></label></div>${fieldErr('team')}${fieldErr('rival')}
      <div class="profSlots two"><label class="profField"><span>Fan since</span><select onchange="profileEditSet('fanSince',this.value)"><option value="">Not shown</option>${opts(profileFanSinceYears().map(y=>[y,y]),e.fanSince)}</select></label>
      <label class="profField"><span>Stamp on your card</span><select onchange="profileEditSlot('taglines',0,this.value,PROFILE_TAGLINE_MAX)"><option value="">None</option>${opts(Object.entries(PROFILE_TAGLINES).filter(([id])=>id!=='none'),(e.taglines||[])[0]||'')}</select></label></div>${fieldErr('fanSince')}
      <label class="profSwitch profPrivacy"><input id="profPrivateOn" type="checkbox"${e.private?' checked':''} onchange="PROFILE_EDIT.private=this.checked"><i aria-hidden="true"></i><span><b>Private profile</b> Other players see only your name and picture, and you're left off Fans.</span></label></div></div>
    ${profileSpotPicker(base,opts,fieldErr)}
    <div class="pkWide"><h4>My top 5</h4><div class="profSlots five">${[0,1,2,3,4].map(i=>`<label class="profField"><span>${i+1}</span><select aria-label="Top five, number ${i+1}" onchange="profileEditSlot('topTeams',${i},this.value,PROFILE_TOP_MAX)"><option value="">None</option>${teamOpts(teams,(e.topTeams||[])[i]||'')}</select></label>`).join('')}</div>${fieldErr('topTeams')}</div>
    ${profileShowcaseLock('memories',PROFILE_ME?.stats?.level?.level)?'':`<div class="pkWide"><h4>Games I'll never forget</h4><div class="profSlots">${[0,1,2].map(i=>`<select aria-label="Game to remember ${i+1}" onchange="profileEditSlot('memories',${i},this.value,PROFILE_MEMORIES_MAX)"><option value="">None</option>${opts(profileMemoryOptions((e.memories||[])[i]).map(o=>[o.value,o.label]),(e.memories||[])[i]||'')}</select>`).join('')}</div>${fieldErr('memories')}</div>`}${profileAccountHTML()}`;
}
function profileEditorHTML(base){
  const e=PROFILE_EDIT,err=PROFILE_EDIT_ERR||{},preview={...base,...e,name:e.name||base.handle};
  const body=PROFILE_TAB==='look'?profileLookHTML(base,preview):PROFILE_TAB==='sections'?profileSectionsHTML(e):PROFILE_TAB==='badges'?profileBadgesHTML(base):profileAboutHTML(base);
  const placed=['name','team','rival','topTeams','potw','spot','bio','home','fanSince','memories'].includes(err.field)||PROFILE_LOCK_KIND[err.field];
  return `<section class="profEditor" aria-label="Edit profile"><div class="pkTabs" role="group" aria-label="Edit profile">${Object.entries(PROFILE_TABS).map(([k,t])=>`<button type="button" class="${k===PROFILE_TAB?'on':''}" data-tab="${k}" aria-pressed="${k===PROFILE_TAB}" onclick="profileTabOpen('${k}')">${t}</button>`).join('')}</div>
    <div class="pkBody">${body}${err.error&&!placed?`<p class="profErr" role="alert">${esc(err.error)}</p>`:''}</div>
    <div class="profEditFoot">${PROFILE_TAB==='look'?profileUnlockHTML():''}<div class="profEditBar"><button type="button" class="profBtn ghost" onclick="cancelProfileEdit()">Cancel</button><button type="button" class="profBtn" onclick="saveProfileEdit()"${PROFILE_SAVING?' aria-busy="true"':''}>${PROFILE_SAVING?'Saving…':'Save profile'}</button></div></div>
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
function profilePictureField(base){
  const has=!!(base.pictureData||base.picture);
  const status=base.pictureStatus==='pending'?'Waiting for approval. Only you can see it until then.':'';
  if(PROFILE_PIC_ADJUST&&!PROFILE_PIC_ADJUST.wide)return profilePictureAdjustHTML();
  return `<div class="profField">
    <div class="profPicRow">
      <div class="profPicActions">
        <label class="profBtn ghost profPicUpload${PROFILE_PICTURE_BUSY?' busy':''}">${PROFILE_PICTURE_BUSY?'Checking…':has?'Change picture':'Upload picture'}<input type="file" accept="image/jpeg,image/png,image/webp" onchange="profilePickPicture(this)"${PROFILE_PICTURE_BUSY?' disabled':''}></label>
        ${has?`<button type="button" class="profBtn ghost" onclick="profileRemovePicture()"${PROFILE_PICTURE_BUSY?' disabled':''}>Remove</button>`:''}
      </div>
    </div>
    ${PROFILE_PICTURE_ERR?`<p class="profErr" role="alert">${esc(PROFILE_PICTURE_ERR)}</p>`:status?`<p class="profHint">${esc(status)}</p>`:'<p class="profHint">Every picture is checked before others can see it.</p>'}
  </div>`;
}
// The page crops the picture to what the player framed and shrinks it (256x256,
// or 1200x516 for the big spot) before sending it, so the original (and its
// location data) never leaves the device. crop is in the file's own pixels.
async function profilePictureJpeg(file,crop){
  const bmp=await createImageBitmap(file);
  if(Math.min(bmp.width,bmp.height)<64)throw new Error('small');
  const c=document.createElement('canvas');c.width=crop.wide?1200:256;c.height=crop.wide?516:256;
  const g=c.getContext('2d');g.fillStyle='#0c1118';g.fillRect(0,0,c.width,c.height);
  g.imageSmoothingQuality='high';
  g.drawImage(bmp,crop.sx,crop.sy,crop.w,crop.h,0,0,c.width,c.height);
  if(bmp.close)bmp.close();
  let q=.86,data=c.toDataURL('image/jpeg',q);
  while(data.length>(crop.wide?199000:78000)&&q>(crop.wide?.2:.4)){q-=.12;data=c.toDataURL('image/jpeg',q)}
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
function profilePicError(wide,text){if(wide)PROFILE_PHOTO_ERR=text;else PROFILE_PICTURE_ERR=text;if(text)renderProfile(true)}
async function profilePickPicture(input,wide=false){
  const file=input.files&&input.files[0];input.value='';
  if(!file||PROFILE_PICTURE_BUSY)return;
  profilePicError(wide,'');
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)){profilePicError(wide,'Use a JPEG, PNG or WebP picture.');return}
  if(file.size>15e6){profilePicError(wide,'That picture is too large. Try one under 15 MB.');return}
  let size;
  try{const bmp=await createImageBitmap(file);size={w:bmp.width,h:bmp.height};if(bmp.close)bmp.close()}
  catch(e){profilePicError(wide,'That picture could not be read. Try another.');return}
  if(wide?size.w<600||size.h<258:Math.min(size.w,size.h)<64){profilePicError(wide,'That picture is too small. Try a bigger one.');return}
  if(!PROFILE_EDIT)return;
  profileDropAdjust();
  // The frame's own units: the square is 220 wide, the big spot 1000 by 430.
  const a={file,wide,url:URL.createObjectURL(file),w:size.w,h:size.h,zoom:1,vw:wide?1000:PROFILE_PIC_VIEW,vh:wide?430:PROFILE_PIC_VIEW};
  const s=profilePicScale(a);a.x=(a.vw-a.w*s)/2;a.y=(a.vh-a.h*s)/2;
  PROFILE_PIC_ADJUST=a;renderProfile(true);
  document.querySelector('.profPicCrop')?.focus();
  profileNsfwModel().catch(()=>{});
}
function profilePicScale(a){return Math.max(a.vw/a.w,a.vh/a.h)*a.zoom}
function profilePicStyle(a){profilePicClamp(a);const s=profilePicScale(a);return `width:${a.w*s/a.vw*100}%;height:${a.h*s/a.vh*100}%;left:${a.x/a.vw*100}%;top:${a.y/a.vh*100}%`}
function profileDropAdjust(){if(PROFILE_PIC_ADJUST)URL.revokeObjectURL(PROFILE_PIC_ADJUST.url);PROFILE_PIC_ADJUST=null}
function profilePicClamp(a){
  const s=profilePicScale(a);
  a.x=Math.min(0,Math.max(a.vw-a.w*s,a.x));
  a.y=Math.min(0,Math.max(a.vh-a.h*s,a.y));
}
function profilePicPlace(){
  const a=PROFILE_PIC_ADJUST,img=document.querySelector('.profPicCrop img');
  if(!a||!img)return;
  img.style.cssText=profilePicStyle(a);
  const z=document.getElementById('profPicZoom');if(z)z.value=a.zoom;
}
function profilePicZoom(value,cx,cy){
  const a=PROFILE_PIC_ADJUST;if(!a)return;
  const before=profilePicScale(a);
  cx=cx??a.vw/2;cy=cy??a.vh/2;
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
  const start={px:ev.clientX,py:ev.clientY,x:a.x,y:a.y},k=a.vw/box.clientWidth;
  const move=e=>{a.x=start.x+(e.clientX-start.px)*k;a.y=start.y+(e.clientY-start.py)*k;profilePicPlace()};
  const end=()=>{box.removeEventListener('pointermove',move);box.removeEventListener('pointerup',end);box.removeEventListener('pointercancel',end)};
  box.addEventListener('pointermove',move);box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
}
function profilePicWheel(ev){
  const a=PROFILE_PIC_ADJUST;if(!a)return;
  ev.preventDefault();
  const r=ev.currentTarget.getBoundingClientRect(),k=a.vw/r.width;
  profilePicZoom(a.zoom*(ev.deltaY<0?1.1:1/1.1),(ev.clientX-r.left)*k,(ev.clientY-r.top)*k);
}
function profilePicKey(ev){
  const a=PROFILE_PIC_ADJUST;if(!a)return;
  const step=ev.shiftKey?20:6,moves={ArrowLeft:[step,0],ArrowRight:[-step,0],ArrowUp:[0,step],ArrowDown:[0,-step]};
  if(moves[ev.key]){ev.preventDefault();a.x+=moves[ev.key][0];a.y+=moves[ev.key][1];profilePicPlace()}
  else if(ev.key==='+'||ev.key==='='){ev.preventDefault();profilePicZoom(a.zoom*1.1)}
  else if(ev.key==='-'){ev.preventDefault();profilePicZoom(a.zoom/1.1)}
}
function profilePictureAdjustHTML(){
  const a=PROFILE_PIC_ADJUST;
  return `<div class="profField"><span>Your picture</span>
    <div class="profPicAdjust">
      <div class="profPicCrop" tabindex="0" role="img" aria-label="Your picture. Drag or use the arrow keys to move it, plus and minus to zoom." onpointerdown="profilePicDragStart(event)" onwheel="profilePicWheel(event)" onkeydown="profilePicKey(event)"><img src="${esc(a.url)}" alt="" draggable="false" style="${profilePicStyle(a)}"></div>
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
  profileDropAdjust();PROFILE_PICTURE_ERR=PROFILE_PHOTO_ERR='';renderProfile(true);
}
async function profileSaveAdjusted(){
  const a=PROFILE_PIC_ADJUST;
  if(!a||PROFILE_PICTURE_BUSY)return;
  profilePicClamp(a);const s=profilePicScale(a);
  const w=Math.min(a.w,a.vw/s),h=Math.min(a.h,a.vh/s);
  const crop={wide:a.wide,w,h,sx:Math.min(a.w-w,Math.max(0,-a.x/s)),sy:Math.min(a.h-h,Math.max(0,-a.y/s))};
  PROFILE_PICTURE_BUSY=true;PROFILE_PICTURE_ERR=PROFILE_PHOTO_ERR='';renderProfile(true);
  let d=null;
  try{
    const image=await profilePictureJpeg(a.file,crop);
    d=await profilePictureFlagged(image)
      ?{ok:false,error:'That picture is not allowed. Choose another.'}
      :a.wide?await lbPost('photo-upload',{deviceId:deviceId(),handle:guestHandle(),image,caption:PROFILE_EDIT?.caption||''})
      :await lbPost('picture-upload',{deviceId:deviceId(),handle:guestHandle(),image});
  }catch(e){d={ok:false,error:e?.message==='small'?'That picture is too small. Try a bigger one.':'That picture could not be read. Try another.'}}
  PROFILE_PICTURE_BUSY=false;
  if(d&&d.ok&&d.profile){
    if(PROFILE_PIC_ADJUST===a)profileDropAdjust();
    profileApplyOwn(d);
    if(PROFILE_EDIT&&a.wide){PROFILE_EDIT.spot='photo';PROFILE_EDIT.caption=d.profile.photo?.caption||'';PROFILE_EDIT_FOCUS='[data-spot=photo]'}
    else if(PROFILE_EDIT)PROFILE_EDIT.avatar='photo';
  }else{profilePicError(a.wide,d?.error||'Could not upload. Try again.');return}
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
async function reviewPicture(at,act){
  if(!PROFILE_REVIEW||PROFILE_REVIEW.busy)return;
  const {pid,kind,version}=(PROFILE_REVIEW.queue||[])[at]||{};if(!pid)return;
  PROFILE_REVIEW.busy=true;renderProfile(true);
  const d=await lbPost('moderate',{deviceId:deviceId(),handle:guestHandle(),pid,act,kind,version});
  if(!PROFILE_REVIEW)return;
  PROFILE_REVIEW={queue:d&&d.ok?d.queue:PROFILE_REVIEW.queue,busy:false,err:d&&d.ok?'':'That did not work. Try again.'};
  PROFILE_PICTURES_WAITING=(PROFILE_REVIEW.queue||[]).length;PLAYERS_AT=0;
  renderProfile(true);
}
function profileReviewHTML(){
  const R=PROFILE_REVIEW,list=R.queue||[];
  const items=list.map((x,i)=>{
    const wide=x.kind==='photo',btn=(text,act,ghost)=>`<button type="button" class="profBtn${ghost?' ghost':''}" onclick="reviewPicture(${i},'${act}')"${R.busy?' disabled':''}>${text}</button>`;
    return `<li class="profReviewItem${wide?' wide':''}"><img src="${esc(x.image)}" alt="${wide?'Photo':'Picture'} from ${esc(x.name)}"${wide?'':' width="96" height="96"'}>
    <div><button type="button" class="pgLink" onclick="openProfile(${esc(JSON.stringify(x.pid))})">${esc(x.name)}</button><small>${wide?'Big spot photo':'Profile picture'} · ${x.reported?'Reported by a fan':esc(profileDate(x.uploadedAt))}</small>${x.caption?`<b>${esc(x.caption)}</b>`:''}</div>
    <div class="profBtns">${btn(x.reported?'Keep':'Approve','approve')}${btn('Remove','remove',1)}${btn('Block uploads','block',1)}</div></li>`;
  }).join('');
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
async function moderateProfile(act,kind){
  const pid=PROFILE_SHOWN?.pid;if(!pid||PROFILE_ME?.role!=='founder')return;
  const d=await lbPost('moderate',{deviceId:deviceId(),handle:guestHandle(),pid,act,kind});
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
