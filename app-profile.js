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

// The pic- ids name the first set of subjects. Fans have them saved: keep them.
const PROFILE_AVATARS={
  'mono-lime':{label:'Lime',kind:'mono'},'mono-sky':{label:'Sky',kind:'mono'},'mono-coral':{label:'Coral',kind:'mono'},
  'mono-violet':{label:'Violet',kind:'mono'},'mono-gold':{label:'Gold',kind:'mono'},'mono-mint':{label:'Mint',kind:'mono'},
  'team':{label:'Your team',kind:'team'},
  'icon-football':{label:'Football',kind:'icon'},'icon-basketball':{label:'Basketball',kind:'icon'},'icon-trophy':{label:'Trophy',kind:'icon'},
  'icon-flame':{label:'Flame',kind:'icon'},'icon-crown':{label:'Crown',kind:'icon'},'icon-star':{label:'Star',kind:'icon'},
  'icon-whistle':{label:'Whistle',kind:'icon'},'icon-megaphone':{label:'Megaphone',kind:'icon'},'icon-chart':{label:'Chart',kind:'icon'},
  'mono-red':{label:'Solid red',kind:'mono'},'mono-orange':{label:'Solid orange',kind:'mono'},'mono-blue':{label:'Solid blue',kind:'mono'},
  'mono-pink':{label:'Solid pink',kind:'mono'},'mono-green':{label:'Solid green',kind:'mono'},'mono-white':{label:'Solid white',kind:'mono'},
  'pic-blackout':{label:'Blackout',kind:'pic'},'pic-streetball':{label:'Streetball',kind:'pic'},'pic-yardline':{label:'On the line',kind:'pic'},'pic-midfield':{label:'Foam finger',kind:'pic'},
  'pic-laces':{label:'Drumline',kind:'pic'},'pic-swish':{label:'Cowbell',kind:'pic'},'pic-gameclock':{label:'The 40',kind:'pic'},'pic-megaphone':{label:'Cheer megaphone',kind:'pic'},
  'pic-referee':{label:'On camera',kind:'pic'},'pic-cooler':{label:'Sideline cooler',kind:'pic'},'pic-roundball':{label:'Tailgate',kind:'pic'},
  'pic-centercourt':{label:'Popcorn',kind:'pic'},'pic-uprights':{label:'Snow day',kind:'pic'},'pic-floodlights':{label:'The tunnel',kind:'pic'},
  'pic-helmet':{label:'Road trip',kind:'pic'},'pic-jersey':{label:'Blimp',kind:'pic'},'pic-playcall':{label:'Headset',kind:'pic'},
  'photo':{label:'Your picture',kind:'photo'},
};
// Fans' own pictures and photos are off (owner, 2026-12-30): none is offered or
// drawn. The server decides (FAN_UPLOADS in api/_profiles.js); change both.
const PROFILE_UPLOADS_OPEN=false;
// The art avatars offered in the picker; "Your picture" has its own field. A
// retired picture shows only to a fan who already wears it.
const PROFILE_RETIRED=['pic-centercourt','pic-uprights','pic-floodlights','pic-helmet','pic-jersey','pic-playcall'];
const profileArtAvatars=worn=>Object.fromEntries(Object.entries(PROFILE_AVATARS).filter(([id])=>id!=='photo'&&(!PROFILE_RETIRED.includes(id)||worn.includes(id))));
const PROFILE_FRAMES={none:'No border',lime:'Lime',gold:'Gold',ice:'Ice',ember:'Ember',neon:'Neon',pixel:'Pixel',
  silver:'Silver',bronze:'Bronze',carbon:'Carbon',ruby:'Ruby',emerald:'Emerald',holo:'Holo',
  football:'Football',basketball:'Basketball',crest:'Team colors',ticket:'Ticket',goalposts:'Goalposts',backboard:'Backboard',jumbotron:'Jumbotron',stadium:'Stadium',laurel:'Laurel',ring:'Championship Ring',
  corners:'Corners',stripes:'Three Stripes',hashmarks:'Hash Marks',pennants:'Pennants',letterman:'Letter Jacket',marquee:'Marquee',whistle:'Referee',checkers:'Checkerboard',net:'Rim and Net',rope:'Gold Rope',steel:'Steel Plate'};
// Extras on the fan card (Build 1229V), all earned. Same lists as AURAS
// and INKS in api/_profiles.js.
const PROFILE_AURAS={none:'No glow',team:'Team Aura',pulse:'Crowd Pulse',stardust:'Stardust',comet:'Comet',lightning:'Lightning',fire:'On Fire',
  sunburst:'Sunburst',halftone:'Halftone',echo:'Echo',homeaway:'Home and Away',aurora:'Aurora',pixels:'Pixels',confetti:'Confetti'};
const PROFILE_INKS={none:'Plain',stitched:'Stitched',neon:'Neon Sign',chrome:'Chrome',ice:'Ice Cold',fire:'On Fire',foil:'Gold Foil'};
// The neon frame's glow colour is the player's pick; lime is plain 'neon',
// the rest are stored as 'neon-<colour>'. Must match NEON_COLORS on the server.
const PROFILE_NEON_COLORS={lime:'Lime',sky:'Sky',coral:'Coral',violet:'Violet',gold:'Gold',mint:'Mint',rainbow:'Rainbow',
  orange:'Orange',pink:'Pink',crimson:'Crimson',teal:'Teal',white:'White',
  blue:'Blue',sunset:'Sunset',flag:'Red, white, blue'};
// Rewards (Build 1216ZO): same table and rule as UNLOCKS in api/_profiles.js,
// which is the one that counts. Anything not listed is free.
const PROFILE_RATE_MIN=25;
// Talk and the Lounge open one look each: the short label, then the whole of it.
const PROFILE_FEATS={'rally-cry':['5 debate answers','get 5 fans to answer a debate you started'],'halftime-show':['Pop-a-shot','play Pop-a-shot against 2 fans in one day']};
const PROFILE_UNLOCKS={'frame:silver':{level:1},'frame:bronze':{level:2},'frame:carbon':{level:5},'frame:ruby':{level:12},'frame:emerald':{level:19},'frame:holo':{rate:60},
  'glow:orange':{level:1},'glow:pink':{level:2},'glow:crimson':{level:5},'glow:teal':{level:10},'glow:white':{rate:60},'glow:rainbow':{level:70,rate:65,picks:100},
  'frame:ember':{level:4},'frame:pixel':{level:7},'glow:violet':{level:4},'glow:gold':{level:7},
  'frame:football':{sport:{ncaaf:75}},'frame:basketball':{sport:{ncaam:75}},'frame:crest':{level:10},'frame:ticket':{level:12},'frame:goalposts':{sport:{ncaaf:150}},'frame:backboard':{sport:{ncaam:150}},'frame:jumbotron':{both:100},'frame:stadium':{level:25},'frame:laurel':{rate:60,picks:150},'frame:ring':{both:250,rate:60,streak:15},
  'aura:team':{level:8},'aura:pulse':{feat:'rally-cry'},'aura:stardust':{level:20},'aura:comet':{streak:14},'aura:lightning':{rate:60,picks:200},'aura:fire':{streak:18},
  'ink:stitched':{level:10},'ink:neon':{feat:'halftime-show'},'ink:chrome':{level:18},'ink:ice':{rate:60,picks:100},'ink:fire':{streak:16},'ink:foil':{rate:65,picks:150},
  'glow:blue':{level:9},'glow:sunset':{level:16},'glow:flag':{level:28},
  'frame:corners':{level:8},'frame:stripes':{level:15},'frame:hashmarks':{sport:{ncaaf:100}},'frame:pennants':{level:22},'frame:letterman':{level:30},'frame:marquee':{badges:20},'frame:whistle':{streak:13},'frame:checkers':{both:75},'frame:net':{sport:{ncaam:100}},'frame:rope':{days:180},'frame:steel':{level:35},
  'aura:echo':{level:9},'aura:halftone':{level:14},'aura:homeaway':{level:24},'aura:aurora':{level:40},'aura:pixels':{badges:25},'aura:sunburst':{streak:15},'aura:confetti':{both:125}};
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
  if(rule.feat&&!(st.feats||st.badges||[]).includes(rule.feat))return PROFILE_FEATS[rule.feat][0];
  const sg=k=>Number(st.bySport?.[k]?.graded)||0,SN={ncaaf:'football',ncaam:'hoops'};
  for(const [k,n] of Object.entries(rule.sport||{}))if(sg(k)<n)return `${n} ${SN[k]} picks`;
  if(rule.both&&(sg('ncaaf')<rule.both||sg('ncaam')<rule.both))return `${rule.both} in each sport`;
  if(rule.streak&&(Number(st.bestRun)||0)<rule.streak)return `${rule.streak} in a row`;
  if(rule.badges&&(st.badges||[]).length<rule.badges)return `${rule.badges} trophies`;
  if(rule.days&&Date.now()-(Number(st.createdAt)||Date.now())<rule.days*86400000)return `${rule.days} days a member`;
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
  if(r.feat)add(PROFILE_FEATS[r.feat][1].replace(/^./,c=>c.toUpperCase()),(st.feats||st.badges||[]).includes(r.feat)?1:0,1);
  if(r.rate){if(!r.picks)add('Graded picks',g,PROFILE_RATE_MIN);add('Picks right',g?Math.floor(n(st.hits)*100/g):0,r.rate,'%')}
  if(r.sport?.ncaaf||r.both)add('Football picks graded',sg('ncaaf'),r.sport?.ncaaf||r.both);
  if(r.sport?.ncaam||r.both)add('Basketball picks graded',sg('ncaam'),r.sport?.ncaam||r.both);
  if(r.streak)add('Best run of right picks',n(st.bestRun),r.streak);
  if(r.badges)add('Trophies',(st.badges||[]).length,r.badges);
  if(r.days)add('Days as a member',Math.max(0,Math.floor((Date.now()-(n(st.createdAt)||Date.now()))/86400000)),r.days);
  if(r.bracket)add('Bracket locked in',st.bracket?.locked?1:0,1);
  return steps;
}
function profileLockTip(key){const r=PROFILE_UNLOCKS[key]||{};return [r.level?`reach level ${r.level}`:'',r.picks?`have ${r.picks} graded picks`:'',...Object.entries(r.sport||{}).map(([k,n])=>`have ${n} graded ${k==='ncaaf'?'football':'basketball'} picks`),r.both?`have ${r.both} graded picks in each sport`:'',r.streak?`get ${r.streak} picks right in a row`:'',r.badges?`earn ${r.badges} trophies`:'',r.hits?`get ${r.hits} picks right`:'',r.feat?PROFILE_FEATS[r.feat][1]:'',r.days?`be a member for ${r.days} days`:'',r.bracket?'lock in a bracket':'',r.rate?`get ${r.rate}% of your picks right (at least ${PROFILE_RATE_MIN} graded)`:''].filter(Boolean).join(' and ').replace(/^./,c=>c.toUpperCase())+' to unlock'}
// Team colours for art that takes them; the site's own without a team.
function profileTeamVars(team){
  const c=team&&typeof teamColors==='function'?teamColors(team):null;
  return `--t1:${esc(c?.bg||'#2c381c')};--t2:${esc(c?.fg||'#b4d62c')}`;
}
function profileFrameParts(frame){
  const m=/^neon-([a-z]+)$/.exec(String(frame||''));
  if(m&&PROFILE_NEON_COLORS[m[1]]&&m[1]!=='lime')return {base:'neon',color:m[1]};
  return {base:PROFILE_FRAMES[frame]?frame:'none',color:'lime'};
}
const PROFILE_BACKDROPS={terminal:'Black',frost:'Gray',night:'Navy',alpine:'Blue',playbook:'Teal',gridiron:'Green',hardwood:'Brown',sunset:'Orange',finallap:'Red',flowstate:'Purple',
  gold:'Gold',pink:'Pink',lime:'Lime',maroon:'Maroon',aqua:'Aqua',white:'White',orangeblue:'Orange and blue',purplegold:'Purple and gold',greengold:'Green and gold',redblack:'Red and black',crimsoncream:'Crimson and cream',navyred:'Navy and red',team:'Team colors'};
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
// Build 1215G: showcases (every one can be on since 1216Z), a top five. Must match
// SHOWCASE_MAX and TOP_TEAMS_MAX in api/_profiles.js.
const PROFILE_SHOWCASE_MAX=18,PROFILE_TOP_MAX=5,PROFILE_MEMORIES_MAX=3;
// Showcases that open as a player climbs (Build 1217J). Same as
// SHOWCASE_LEVELS in api/_profiles.js, which decides what is shown.
const PROFILE_SHOWCASE_LEVELS={rivalry:50,memories:75,scout:125,career:150,ring:300};
const PROFILE_FAN_SINCE_MIN=1930;
function profileShowcaseLock(id,level){const need=PROFILE_SHOWCASE_LEVELS[id]||0;return (Number(level)||0)>=need?0:need}
// The fifty trophies (owner, 2026-12-26), in the approved catalogue's order: its
// names and requirements, and its artwork as supplied. The rules are trophiesFor
// in api/_trophies.js.
const PROFILE_BADGES={
  'by-one':{name:"By One",desc:"Pick the winner of a game decided by one point",sport:'both'},
  'at-the-horn':{name:"At the Horn",desc:"Pick the winner of a game decided by a buzzer-beater",sport:'basketball'},
  'regular':{name:"Regular",desc:"Have a pick graded on 25 different game days",sport:'both'},
  'fourth-and-short':{name:"Fourth and Short",desc:"Call four straight college football winners",sport:'football'},
  'sixth-seed':{name:"Sixth Seed",desc:"Pick a No. 6 seed to win a men’s tournament game",sport:'basketball'},
  'sweet-sixteen':{name:"Sweet Sixteen",desc:"Pick a winner in the round of 16 of the men’s tournament",sport:'basketball'},
  'extra-session':{name:"Extra Session",desc:"Pick the winner of a game that goes to overtime",sport:'both'},
  'three-will-do':{name:"Three Will Do",desc:"Pick the winner of a college football game decided by three points",sport:'football'},
  'snip-the-net':{name:"Snip the Net",desc:"Correctly pick the winner of the men’s national championship game",sport:'basketball'},
  'bowl-bound':{name:"Bowl Bound",desc:"Correctly pick three bowl winners in a single postseason",sport:'football'},
  'century-club':{name:"Century Club",desc:"Back a team that scores at least 100 points in a win",sport:'basketball'},
  'bring-the-chains':{name:"Bring the Chains",desc:"Correctly pick ten different college football teams in one season",sport:'football'},
  'maple-palace':{name:"Maple Palace",desc:"Pick five basketball home winners on a single Saturday",sport:'basketball'},
  'home-stand':{name:"Home Stand",desc:"Pick five home winners in one day, including both sports",sport:'both'},
  'clean-sweep':{name:"Clean Sweep",desc:"Go 6 for 6 on a single game day",sport:'both'},
  'throwback-saturday':{name:"Throwback Saturday",desc:"Pick five home winners on a single college football Saturday",sport:'football'},
  'heat-check':{name:"Heat Check",desc:"Get six straight men’s basketball picks right",sport:'basketball'},
  'all-access':{name:"All Access",desc:"Get a football pick and a basketball pick right on the same Saturday",sport:'both'},
  'fifty-yard-line':{name:"Fifty Yard Line",desc:"Pick the winner of 50 regular-season football games",sport:'football'},
  'night-kick':{name:"Night Kick",desc:"Pick three college football winners on games starting at 8 p.m. ET or later",sport:'football'},
  'bracket-buster':{name:"Bracket Buster",desc:"Pick a double-digit seed to win in the first round of the men’s tournament",sport:'basketball'},
  'season-opener':{name:"Season Opener",desc:"Pick a winner in the first week of the college football season",sport:'football'},
  'triple-splash':{name:"Triple Splash",desc:"Correctly call three basketball games decided by exactly three points",sport:'basketball'},
  'keeper-of-the-jug':{name:"Keeper of the Jug",desc:"Back your favorite team in a college football win by seven points or fewer",sport:'football'},
  'road-kicks':{name:"Road Kicks",desc:"Pick three different men’s basketball teams to win on the road",sport:'basketball'},
  'league-sweep':{name:"League Sweep",desc:"Pick five conference game winners without a miss on a single day",sport:'both'},
  'shutout':{name:"Shutout",desc:"Back the winning team in a football shutout",sport:'football'},
  'inside-the-pylon':{name:"Inside the Pylon",desc:"Back a football team that wins by exactly eight points",sport:'football'},
  'beyond-the-arc':{name:"Beyond the Arc",desc:"Pick the winner of a men’s basketball game decided by exactly three points",sport:'basketball'},
  'raise-the-banner':{name:"Raise the Banner",desc:"Pick all three winners from the men’s national semifinals through the final",sport:'basketball'},
  'twelve-over-five':{name:"Twelve over Five",desc:"Pick a No. 12 seed to beat a No. 5 seed in the men’s tournament",sport:'basketball'},
  'end-zone':{name:"End Zone",desc:"Correctly pick a college football team that scores at least 49 points",sport:'football'},
  'timeout':{name:"Timeout",desc:"Pick a winner in each of three different conferences on the same night",sport:'basketball'},
  'letter-club':{name:"Letter Club",desc:"Pick ten winners in each sport during one school year",sport:'both'},
  'toppled':{name:"Toppled",desc:"Pick an unranked team to beat the No. 1 team",sport:'both'},
  'pigskin-classic':{name:"Pigskin Classic",desc:"Get a graded pick on opening weekend of the college football season",sport:'football'},
  'board-work':{name:"Board Work",desc:"Correctly pick the winner in four men’s basketball games with fewer than 120 combined points",sport:'basketball'},
  'road-dog':{name:"Road Dog",desc:"Back a visiting winner with less than a quarter of the fan picks",sport:'both'},
  'elite-eight':{name:"Elite Eight",desc:"Correctly pick all four men’s national quarterfinal winners in one season",sport:'basketball'},
  'postseason-citrus':{name:"Postseason Citrus",desc:"Pick a bowl winner on New Year’s Day",sport:'football'},
  'crown-jewel':{name:"Crown Jewel",desc:"Pick the eventual national champion in each of its final four tournament games",sport:'basketball'},
  'drawn-up':{name:"Drawn Up",desc:"Pick three basketball winners from the same conference in a single day",sport:'basketball'},
  'touchdown-margin':{name:"Touchdown Margin",desc:"Call the winner of a football game decided by six points",sport:'football'},
  'coachs-call':{name:"Coach’s Call",desc:"Correctly back the less popular team in five college football games with at least 20 fan picks each",sport:'football'},
  'march-glory':{name:"March Glory",desc:"Get 20 men’s tournament picks right in a single March",sport:'basketball'},
  'front-page-upset':{name:"Front Page Upset",desc:"Pick a winner backed by fewer than 10% of at least 50 voters",sport:'both'},
  'two-for-two':{name:"Two for Two",desc:"Go 2 for 2 on the same day with one football pick and one basketball pick",sport:'both'},
  'ring-season':{name:"Ring Season",desc:"Pick the winner of the college football national championship before kickoff",sport:'football'},
  'glass-slipper':{name:"Glass Slipper",desc:"Correctly back the same double-digit men’s seed in two tournament rounds",sport:'basketball'},
  'next-possession':{name:"Next Possession",desc:"Pick the winner of five basketball games decided by two points or fewer",sport:'basketball'},
};
const PROFILE_BADGE_MAX=5;
// The pictures share names for their gradients, so each stays a file of its own.
function profileBadgeImg(id,alt=''){return `<img class="trophyArt" src="assets/trophies/${esc(id)}.svg" width="100" height="100" alt="${esc(alt)}" loading="lazy" decoding="async">`}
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
// Who works on the site wears the Matchday badge (owner, 2026-12-26); it cannot be earned or chosen.
const PROFILE_ROLES={founder:'Matchday'};
function profileRoleTag(p,cls=''){const label=PROFILE_ROLES[p?.role];return label?`<span class="roleTag ${esc(cls)}" title="Works on Matchday Terminal"><img src="icon-192.png?v=4" alt="" width="20" height="20">${esc(label)}</span>`:''}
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
  PROFILE_SMALL_AT++;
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
  const photo=PROFILE_UPLOADS_OPEN&&kind==='photo'?(p?.pictureData||(p?.picture&&p?.pid&&LEADERBOARD_URL?`${LEADERBOARD_URL}?action=picture&id=${encodeURIComponent(p.pid)}&v=${encodeURIComponent(p.picture)}`:'')):'';
  if(kind==='photo'&&!photo)return profileAvatarHTML({...p,avatar:'mono-lime'},size);
  if(photo)inner=`<img class="profAvPhoto" src="${esc(photo)}" alt="" decoding="async" loading="lazy">`;
  else if(kind==='team'&&p?.team)inner=teamMark(p.team,'profAvTeam');
  else if(kind==='pic')inner=PROFILE_ART.picture(avatar.slice(4));
  else if(kind==='icon')inner=profileIconSVG(avatar,'profAvIcon');
  else inner=`<span class="profAvMono">${esc(profileInitials(p?.name))}</span>`;
  const tone=kind==='mono'?avatar.slice(5):kind==='icon'?'icon':kind==='pic'?'pic':kind==='photo'?'photo':'team';
  // A border is one thin line; a glow is a still light behind it, on the
  // profile itself and its previews only.
  const aura=/^(xl|lg|sm aura)$/.test(size)&&PROFILE_AURAS[p?.aura]&&p.aura!=='none'?` au-${esc(p.aura)}`:'';
  const bd=PROFILE_ART.border(fp.base);
  return `<span class="profAv ${esc(size)} av-${esc(tone)} pf-${esc(frame)}${bd?' bd':''}${aura}" style="${profileTeamVars(p?.team)}" aria-hidden="true">${aura?PROFILE_ART.glow(p.aura):''}${bd}<span class="profAvFace">${inner}</span></span>`;
}
// Ranks: every level costs the same 300 XP, and the levels group into 14 ranks
// on round numbers: one every ten levels to 100, every fifty to 250 (owner,
// 2026-12-26: "keep these for now, the rest can go"). That is the top
// level. Each has its own shape in profile-grounds.js. Same bands as CLASS_YEARS in api/_profiles.js.
const PROFILE_CLASS_YEARS=[
  {id:'walkon',name:'Walk-on',from:0}, {id:'freshman',name:'Freshman',from:10}, {id:'sophomore',name:'Sophomore',from:20}, {id:'junior',name:'Junior',from:30},
  {id:'senior',name:'Senior',from:40}, {id:'varsity',name:'Varsity',from:50}, {id:'starter',name:'Starter',from:60}, {id:'allconference',name:'All-Conference',from:70},
  {id:'champion',name:'Champion',from:80}, {id:'allamerican',name:'All-American',from:90}, {id:'ringseason',name:'Ring Season',from:100}, {id:'captain',name:'Captain',from:150},
  {id:'prestige',name:'Prestige',from:200}, {id:'collector',name:'Collector',from:250},
];
function profileClassYear(level){
  const n=Math.max(0,Math.floor(Number(level)||0));
  let cy=PROFILE_CLASS_YEARS[0];for(const c of PROFILE_CLASS_YEARS)if(n>=c.from)cy=c;
  return cy;
}
// The level badge. In lists its rim is whole; on a profile it fills toward the
// next level.
function profileLevelBadge(level,cls=''){
  const n=Math.min(250,Math.max(0,Math.floor(Number(level)||0))),cy=profileClassYear(n);
  return `<span class="profLevel ${esc(cls)}" title="Level ${n} · ${esc(cy.name)}">${PROFILE_ART.ring(cy,n)}</span>`;
}
function profileRingHTML(lvl){
  const n=Math.min(250,Math.max(0,Math.floor(Number(lvl?.level)||0))),cy=profileClassYear(n),span=Math.max(1,(lvl?.next||300)-(lvl?.floor||0));
  return `<span class="fpRing" role="img" aria-label="Level ${n}, ${esc(cy.name)}" title="${esc(cy.name)}">${PROFILE_ART.ring(cy,n,((lvl?.xp||0)-(lvl?.floor||0))/span)}</span>`;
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

// ---- The page a fan sets up (Build 1230H, owner 2026-12-26: "simple, it shows
// activity ... a rundown of what the person owns, what they like and also they
// get to design it themselves"). The lists match PAGE_BLOCKS, PAGE_SIDES and
// PAGE_SMALLS in api/_profiles.js.
const PROFILE_BLOCKS={fav:'Favorite game',badges:'Trophies',diary:'Recent activity',photo:'My photo',memories:"Games I'll never forget",rivalry:'Rivalry',top5:'My top five',season:'This season',
  dna:'How I pick',career:'Season by season',debates:'In Talk',follows:'Teams I follow',ring:'Ring of Honor',scout:'Scouting report',calls:'Best pick and worst miss'};
if(!PROFILE_UPLOADS_OPEN)delete PROFILE_BLOCKS.photo;
const PROFILE_BASE_BLOCKS=['fav','badges','diary'],PROFILE_EXTRAS_MAX=4;
const PROFILE_SIDES={calls:'Best calls',weeks:'Pick by pick',reads:'How I pick'};
const PROFILE_SMALLS={champion:'Playoff champion',team:'My team',next:'Next game',rival:'Rival',trophy:'Top trophy',run:'Best run'},PROFILE_SMALL_MAX=3;
// A profile that never set its page up gets the three basics, then whatever its
// owner had already turned on.
function profilePageOf(p){
  if(p?.page)return p.page;
  const had=new Set(p?.showcases||[]),spot=p?.spot||'',blocks=[...PROFILE_BASE_BLOCKS],add=id=>{if(!blocks.includes(id))blocks.push(id)};
  if(p?.photo&&spot==='photo')blocks.splice(1,0,'photo');
  if(spot==='rivalry')add('rivalry');
  if(spot==='teams')add('top5');
  for(const id of ['memories','rivalry','top5','career','debates','follows','ring','scout','calls'])if(had.has(id))add(id);
  const first=spot==='trophy'||PROFILE_BADGES[spot]?'trophy':'';
  return {blocks,side:'calls',small:[first,'champion','team'].filter(Boolean),own:null,notes:{}};
}
// Only a full name loses its mascot: picks come as "Seton Hall", which has none
// to lose.
const profileShort=n=>profileFollowRow(n)?.name===n&&typeof homeShort==='function'?homeShort(n):n;
// A team's own colours, with lettering that can be read on them.
function profileTeamStyle(name){
  const c=(typeof teamColors==='function'?teamColors(name):null)||{},bg=/^#[0-9a-f]{6}$/i.test(c.bg||'')?c.bg:'#38424b',fg=/^#[0-9a-f]{6}$/i.test(c.fg||'')?c.fg:'#ffffff';
  return `background:${bg};color:${_contrast(bg,fg)>=4.5?fg:_contrast(bg,'#ffffff')>=_contrast(bg,'#0b0b0b')?'#ffffff':'#0b0b0b'}`;
}
const profileCap=(a,b,cls='')=>`<span class="fpCap ${cls}" aria-hidden="true"><i style="${profileTeamStyle(a)}">${esc(teamLetters(a))}</i><i style="${profileTeamStyle(b)}">${esc(teamLetters(b))}</i></span>`;
// A section. `side` stands across from the title.
function profileBox(title,body,cls='',side=''){
  return `<section class="fpBox ${esc(cls)}"><h3>${esc(title)}${side?`<small>${side}</small>`:''}</h3>${body}</section>`;
}
const profileWaits=(title,text,button='')=>profileBox(title,`<p class="profEmpty">${text}${button}</p>`,'waits');
// A block of team colour that opens the team's page.
function profileTeamPlate(name,small,extra='',cls='',end=''){
  const inner=`${small?`<small>${esc(small)}</small>`:''}<b>${esc(profileShort(name))}</b>${extra?`<u>${esc(extra)}</u>`:''}${end?`<s aria-hidden="true">${esc(end)}</s>`:''}`;
  return profileFollowRow(name)?`<button type="button" class="fpPlate ${cls}" style="${profileTeamStyle(name)}" data-team="${esc(name)}" onclick="profileOpenTeam(this.dataset.team)">${inner}</button>`:`<span class="fpPlate ${cls}" style="${profileTeamStyle(name)}">${inner}</span>`;
}
const profileFactPlate=(small,big,extra='')=>`<span class="fpPlate plain"><small>${esc(small)}</small><b>${esc(String(big))}</b>${extra?`<u>${esc(extra)}</u>`:''}</span>`;
// What an empty case shows its owner: five that a first week can bring.
const PROFILE_FIRST_BADGES=['by-one','beyond-the-arc','century-club','two-for-two','heat-check'];
// A long list opens in the site's "View all" window, so the page never grows
// (owner, 2026-12-27). The list is built when the window opens.
const PROFILE_LISTS={};
function profileListButton(key,label,title,html,cls=''){
  PROFILE_LISTS[key]={title,html};
  return `<button type="button" class="pgLink${cls?' '+cls:''}" aria-haspopup="dialog" onclick="profileOpenList('${key}',this)">${esc(label)}</button>`;
}
function profileOpenList(key,button){
  const list=PROFILE_LISTS[key];
  if(!list)return;
  const body=document.createElement('div');
  body.className='fp fpAll';body.innerHTML=list.html();
  // A game or a team opened from the list takes the window's place.
  body.addEventListener('click',e=>{if(e.target.closest('button,a'))rsCloseAll()},true);
  rsShowDialog(list.title,[body],button);
}
// Fifty in one column is a very long phone page (owner, 2026-12-27): the edit
// tab shows a phone nine, three to a row, and the rest in the window.
const PROFILE_BADGES_PHONE=9;
const profileTrophyList=(ids,earned)=>`<ul class="fpTrophies all">${ids.map(id=>profileTrophyHTML(id,earned.has(id),true)).join('')}</ul>`;
// The player's chosen badges (up to five). A player who shows none has no
// trophies at all. Before the server sends a chosen list (an older API), the
// latest five.
function profileShownBadges(st){return (st.badgesShown||(st.badges||[]).slice().reverse()).filter(id=>PROFILE_BADGES[id]).slice(0,PROFILE_BADGE_MAX)}
// A trophy stands on its sport's color, and the row says which sport that is
// (owner, 2026-12-29: the colors must follow a rule).
const PROFILE_TROPHY_SPORT={football:'Football',basketball:'Basketball',both:'Both'};
function profileTrophyHTML(id,on,full=false){
  const {name,desc,sport}=PROFILE_BADGES[id];
  return `<li class="ts-${sport}${on?'':' off'}" title="${esc(`${name}: ${desc}`)}">${profileBadgeImg(id)}<span><b>${esc(name)}</b>${full?`<small>${esc(desc)}</small>`:`<span class="srOnly">${PROFILE_TROPHY_SPORT[sport]}</span>`}</span></li>`;
}
function caseBadges(p,st,mine){
  const earned=new Set((st.badges||[]).filter(id=>PROFILE_BADGES[id])),shown=profileShownBadges(st);
  // Your own case stays while it is empty, with five to aim for.
  if(!shown.length&&(!mine||p.badgesOff||earned.size))return '';
  // The window holds what this fan has earned, never the ones they have not
  // (owner, 2026-12-28); the edit page lists the rest under To earn.
  const toggle=earned.size>shown.length?profileListButton('badges',`All ${earned.size}`,'Trophies earned',()=>profileTrophyList(Object.keys(PROFILE_BADGES).filter(id=>earned.has(id)),earned)):'';
  if(!shown.length)return profileBox('Trophies to earn',`<ul class="fpTrophies" style="--n:5">${PROFILE_FIRST_BADGES.map(id=>profileTrophyHTML(id,false)).join('')}</ul>`,'trophies',toggle);
  return profileBox('Trophies',shown.length<4?`<ul class="fpTrophies all few" style="--n:${shown.length}">${shown.map(id=>profileTrophyHTML(id,earned.has(id),true)).join('')}</ul>`
    :`<ul class="fpTrophies" style="--n:${shown.length}">${shown.map(id=>profileTrophyHTML(id,earned.has(id))).join('')}</ul>`,shown.length===1?'trophies solo':'trophies',toggle);
}
// ---- Games ------------------------------------------------------------------------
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
const PROFILE_SPORT_NAMES={ncaaf:'Football',ncaam:'Basketball'};
function profileWeekDay(ms){try{return new Date(ms).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})}catch(e){return ''}}
function profileDay(ms){try{return new Date(ms).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})}catch(e){return ''}}
function profileSeasonLabel(comp,season){return comp==='ncaam'?`${season}–${String((Number(season)||0)+1).slice(-2)}`:String(season)}
function profileSideName(x){return x.pick==='h'?x.home:x.pick==='a'?x.away:'Draw'}
const profileOther=x=>x.pick==='h'?x.away:x.home;
// The game in the order the fan sees it: their side first.
const profilePair=x=>x.pick==='a'||!x.pick?[x.away,x.home]:[x.home,x.away];
function profileScoreLine(x){const f=profileFinal(x);return f?(profilePair(x)[0]===x.home?[f.h,f.a]:[f.a,f.h]).join('–'):''}
// Another player's side stays hidden until kickoff (pinnedPickView). Your own
// comes from this browser's picks; the server never sends it before kickoff.
function profilePinned(p,st,mine){
  const x=st.potw;
  if(!x||!x.home||!x.away)return null;
  let side=x.pick||'';
  if(!side&&mine&&p.potw){try{side=(btmLoad().picks||{})[String(p.potw).slice(String(p.potw).indexOf(':')+1)]?.pick||''}catch(e){}}
  return {...x,pick:side};
}
// Right picks, hardest first. An older API sends no `bold`; the season's right
// picks stand in, latest first.
function profileBoldCalls(st){
  if(Array.isArray(st.bold))return st.bold;
  const d=st.diary;
  return (d?.weeks||[]).flatMap(w=>w.picks||[]).filter(x=>x.home&&x.away&&x.result===x.pick).map(x=>({comp:d.comp,...x})).sort((a,b)=>b.kickoff-a.kickoff).slice(0,5);
}
function profileGameHTML(title,a,b,{info,score,note,why,open='',link=''}){
  return profileBox(title,`<div class="fpGame">${profileCap(a,b,'big')}<div class="fpT"><b>${esc(profileShort(a))} vs ${esc(profileShort(b))}</b><small>${esc(info)}</small></div>${score?`<div class="fpFinal"><b>${esc(score)}</b><small>${esc(note||'Final')}</small></div>`:''}${open}</div>${why?`<p class="fpWhy">${esc(why)}</p>`:''}`,'fav',link);
}
// The favorite game: one of the fan's own picks, or any game they typed in.
// With neither, their best call stands there under its own name.
function caseFav(p,st,mine){
  const own=p.page.own,link=mine?`<button type="button" class="pgLink" onclick="startProfileEdit('#profFav','sections')">Change</button>`:'';
  if(own)return profileGameHTML('Favorite game',own.a,own.b,{info:[PROFILE_SPORT_NAMES[own.comp],own.when].filter(Boolean).join(' · '),score:own.as==null?'':`${own.as}–${own.bs}`,why:own.why,link});
  const pin=profilePinned(p,st,mine),x=pin||profileBoldCalls(st)[0];
  if(!x)return mine?profileWaits('Favorite game','A game you picked, or any game you remember. ',`<button type="button" class="pgLink" onclick="startProfileEdit('#profFav','sections')">Add yours</button>`):'';
  const [a,b]=profilePair(x),kick=Number(x.kickoff)||0,hidden=!x.result&&kick>Date.now();
  const when=hidden?`${profileDay(kick)}, ${new Date(kick).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})}`:profileDay(kick);
  return profileGameHTML(pin?'Favorite game':'Best call',a,b,{info:`${PROFILE_SPORT_NAMES[x.comp]||''} · ${when}`,score:profileScoreLine(x),link,open:gameOpenHTML(x)});
}
// The five latest graded picks; the window holds the rest.
const PROFILE_ACTS=5;
function caseActivity(st,mine){
  const weeks=st.diary?.weeks||[],all=weeks.flatMap(w=>w.picks||[]).filter(x=>x.home&&x.away).map(x=>({comp:st.diary.comp,...x})).sort((a,b)=>b.kickoff-a.kickoff);
  if(!all.length)return mine?profileWaits('Recent activity','Your picks show here once their games finish. ',`<button type="button" class="pgLink" onclick="setView('community')">Make a pick</button>`):'';
  const rec=weeks.filter(w=>w.start>Date.now()-14*864e5),g=rec.reduce((n,w)=>n+w.graded,0),h=rec.reduce((n,w)=>n+w.hits,0);
  const row=x=>{const w=x.pick===x.result,o=esc(profileShort(profileOther(x)));
    return `<li>${profileCap(...profilePair(x))}<div class="fpT"><b>${esc(profileShort(profileSideName(x)))}<q> over ${o}</q></b><small><q>over ${o}</q><s>${esc(profileDay(x.kickoff))}</s></small></div><span class="fpSc">${esc(profileScoreLine(x))}</span><span class="fpRes${w?' w':''}">${w?'Right':'Wrong'}</span>${gameOpenHTML(x)}</li>`};
  const more=all.length>PROFILE_ACTS?profileListButton('acts','Show all','Recent activity',()=>`<ul class="fpActs">${all.map(row).join('')}</ul>`):'';
  return profileBox('Recent activity',`<ul class="fpActs">${all.slice(0,PROFILE_ACTS).map(row).join('')}</ul>`,'acts',g?`${h} of ${g} right lately${more}`:more);
}
// The fan's own photo (Build 1229Z). Others are never told of one that waits.
let PROFILE_PHOTO_ERR='';
const PROFILE_CAPTION_MAX=40;
function profilePhotoSrc(p){
  return PROFILE_UPLOADS_OPEN&&p?.photo?p.photo.data||(p.pid&&LEADERBOARD_URL?`${LEADERBOARD_URL}?action=photo&id=${encodeURIComponent(p.pid)}&v=${encodeURIComponent(p.photo.version)}`:''):'';
}
async function reportProfilePhoto(btn){
  const pid=PROFILE_SHOWN?.pid;if(!pid)return;
  btn.disabled=true;
  const d=await lbPost('photo-report',{deviceId:deviceId(),handle:guestHandle(),pid});
  if(d&&d.ok)btn.textContent='Reported';else{btn.textContent='Try again';btn.disabled=false}
}
function casePhoto(p,mine){
  const src=profilePhotoSrc(p);if(!src)return '';
  const wait=mine&&p.photo.status==='pending'?'<span class="phWait">Waiting for approval. Only you can see it.</span>':'',cap=p.photo.caption;
  return profileBox('My photo',`<figure><img src="${esc(src)}" alt="${esc(cap||'My photo')}">${wait}</figure>${cap?`<p class="fpWhy">${esc(cap)}</p>`:''}`,'photo',mine?'':'<button type="button" class="pgLink" onclick="reportProfilePhoto(this)">Report</button>');
}
function caseMemories(p,st,mine){
  const list=st.memories||[];
  if(!list.length)return mine?profileWaits("Games I'll never forget",'Choose up to three in Edit profile.'):'';
  const ids=p.memories||[];
  return profileBox("Games I'll never forget",`<ul class="fpActs mem${list.length===1?' one':' cards'}" style="--n:${list.length}">${list.map((x,i)=>{const [a,b]=profilePair(x),note=p.page.notes?.[x.id||(list.length===ids.length?ids[i]:'')]||'';
    return `<li>${profileCap(a,b,'mid')}<div class="fpT"><b>${esc(profileShort(a))} vs ${esc(profileShort(b))}</b><small>${esc(note||`${PROFILE_SPORT_NAMES[x.comp]||''} · ${profileDay(x.kickoff)}`)}</small></div>${profileScoreLine(x)?`<b class="fpBig">${esc(profileScoreLine(x))}</b>`:x.result?`<span class="fpRes${x.pick===x.result?' w':''}">${x.pick===x.result?'Right':'Wrong'}</span>`:''}${gameOpenHTML(x)}</li>`}).join('')}</ul>`);
}
function caseRivalry(p,st,mine){
  if(!p.rival)return mine?profileWaits('Rivalry','Pick a rival in Edit profile.'):'';
  const r=st.rival||{graded:0,hits:0},g=st.rivalGame,f=g&&profileFinal(g),team=p.team||p.rival,wrong=r.graded-r.hits;
  const half=(n,v,k)=>`<div style="${profileTeamStyle(n)};flex-grow:${Math.max(1,v||0)}"><b>${v==null?esc(teamLetters(n)):v}</b><span>${esc(profileShort(n))}${k?`<small>${k}</small>`:''}</span></div>`;
  const last=g?`<div class="fpLast"><span>${f?`${esc(profileShort(f.h>f.a?g.home:g.away))} ${Math.max(f.h,f.a)}, ${esc(profileShort(f.h>f.a?g.away:g.home))} ${Math.min(f.h,f.a)}`:`${esc(profileShort(g.away))} at ${esc(profileShort(g.home))}`}</span><small>${esc(profileDay(g.kickoff))}</small>${gameOpenHTML(g)}</div>`:'';
  return profileBox('Rivalry',`<div class="fpHalves">${r.graded?half(team,r.hits,'Right')+half(p.rival,wrong,'Wrong'):half(team,null,'')+half(p.rival,null,'')}</div>${last}`,'rivalry',r.graded?`Picks on ${esc(profileShort(p.rival))} games`:'');
}
function caseTop5(p,mine){
  const list=(p.topTeams||[]).slice(0,PROFILE_TOP_MAX);
  if(!list.length)return mine?profileWaits('My top five','Rank your top five in Edit profile.'):'';
  return profileBox('My top five',`<ol class="fpRank" style="--n:${list.length}">${list.map((n,i)=>`<li>${profileTeamPlate(n,'',String(i+1),list.length<4?'rank slim':'rank',teamLetters(n))}</li>`).join('')}</ol>`,list.length===1?'solo':'');
}
const profileSquares=(y,n)=>`<p class="fpSq" aria-hidden="true">${'<i class="y"></i>'.repeat(y)}${'<i></i>'.repeat(n)}</p>`;
function caseSeason(st,mine){
  const now=Math.max(0,...(st.career||[]).map(x=>Number(x.season)||0));
  const rows=['ncaaf','ncaam'].map(k=>({k,...((st.career||[]).find(x=>x.comp===k&&Number(x.season)===now)||{})})).filter(x=>x.graded);
  if(!rows.length)return mine?profileWaits('This season','Fills in once your picks are graded.'):'';
  // A long season is drawn to scale, one square for every few picks.
  const per=Math.max(1,Math.ceil(Math.max(...rows.map(x=>x.graded))/56)),right=rows.reduce((n,x)=>n+x.hits,0),all=rows.reduce((n,x)=>n+x.graded,0);
  return profileBox('This season',`<div class="fpSeason" style="--n:${rows.length}">${rows.map(x=>`<div><b>${profileRecord(x)}</b><small>${PROFILE_SPORT_NAMES[x.k]}</small>${profileSquares(Math.round(x.hits/per),Math.round((x.graded-x.hits)/per))}</div>`).join('')}</div>`,'season',`${right.toLocaleString('en-US')} right, ${(all-right).toLocaleString('en-US')} wrong`);
}
// How a fan picks, from graded picks on the server (fanDna, scoutingReport):
// only what there is something to say about.
function profileReads(p,st){
  const d=st.dna||{},out=[],o=d.odds;
  if(d.team?.games&&p.team){const share=d.team.backed/d.team.games;out.push([p.team,share===1?'Always pick':share>=.5?'Usually pick':'Rarely pick',`${d.team.backed} of ${d.team.games}`])}
  if(d.best&&d.best.hits*2>d.best.graded)out.push([d.best.team,'Read best',profileRecord(d.best)]);
  const cold=st.scout?.worst;
  if(cold&&cold.hits*2<cold.graded)out.push([cold.team,'Can’t figure out',profileRecord(cold)]);
  // How hard the picks were: the hits the model's chances add up to beside the
  // real ones (Build 1218G).
  if(o&&o.games>=5&&o.avg!=null)out.push([null,o.avg>=70?'Mostly favorites':o.avg<=45?'Mostly underdogs':'Average pick',`${o.avg}%`,`${o.hits} right, ${Math.round(o.expected||0)} expected`]);
  if(out.length<4&&d.crowd?.games>=5&&d.crowd.against/d.crowd.games>=.3)out.push([null,'Against the crowd',d.crowd.against,`${d.crowd.hits} right`]);
  return out;
}
const profileReadPlates=list=>list.map(([n,k,v,x])=>`<li>${n?profileTeamPlate(n,k,v):profileFactPlate(k,v,x)}</li>`).join('');
function caseDna(p,st,mine){
  const list=profileReads(p,st).slice(0,4);
  if(!list.length)return mine?profileWaits('How I pick','Fills in after a few graded picks.'):'';
  return profileBox('How I pick',`<ul class="fpPlates" style="--n:${list.length}">${profileReadPlates(list)}</ul>`,list.length===1?'solo':'');
}
function caseCareer(st,mine){
  const list=(st.career||[]).slice(0,6);
  if(!list.length)return mine?profileWaits('Season by season','Fills in once your picks are graded.'):'';
  return profileBox('Season by season',`<ul class="fpBars">${list.map(x=>{const v=Math.round(x.hits/Math.max(1,x.graded)*100);return `<li><span>${esc(profileSeasonLabel(x.comp,x.season))} <small>${esc(PROFILE_SPORT_NAMES[x.comp]||'')}</small></span><i><u style="width:${v}%"></u></i><b>${v}%</b><small>${profileRecord(x)}</small></li>`}).join('')}</ul>`);
}
// Talk (Build 1217Q): what a fan brought to the debates, never which way
// they answered.
function caseDebates(st,mine){
  const r=st.debate,list=r?[['Fair points earned',r.fairOther],['Minds changed',r.changedMinds],['Debates answered',r.votes],['Takes written',r.takes],['Topics started',r.topics],['Taught someone',r.learned]].filter(x=>x[1]).slice(0,4):[];
  if(!list.length)return mine?profileWaits('In Talk','Answer a debate in Talk and this fills in.'):'';
  return profileBox('In Talk',`<ul class="fpNums" style="--n:${list.length}">${list.map(([k,v])=>`<li><b>${Number(v).toLocaleString('en-US')}</b><small>${k}</small></li>`).join('')}</ul>`,list.length===1?'line':'');
}
// The other teams a fan follows (Build 1229F).
const PROFILE_FOLLOWS_ROW=6;
function profileFollowRow(name){return teamRatedRow(name,'ncaam')||teamRatedRow(name,'ncaaf')}
function caseFollows(p,mine){
  const list=[];
  for(const raw of mine?favoriteTeams():p.follows||[]){
    const name=profileFollowRow(raw)?.name||raw;
    if(!(p.team&&homeSame(name,p.team))&&!list.includes(name))list.push(name);
  }
  if(!list.length)return mine?profileWaits('Teams I follow','Star a team on any game card and it shows here.'):'';
  const shown=list.slice(0,PROFILE_FOLLOWS_ROW),plates=names=>names.map(n=>`<li>${profileTeamPlate(n,'','','',teamLetters(n))}</li>`).join('');
  const toggle=list.length>shown.length?profileListButton('follows',`All ${list.length}`,'Teams I follow',()=>`<ul class="fpPlates teams" style="--n:3">${plates(list)}</ul>`):'';
  return profileBox('Teams I follow',`<ul class="fpPlates teams" style="--n:${Math.min(3,shown.length)}">${plates(shown)}</ul>`,shown.length===1?'solo':'',toggle);
}
// A profile isn't tied to a sport: a team rated only in the other one (Gonzaga
// has no football team) opens there.
function profileOpenTeam(name){
  if(openTeamPage(name))return;
  const other=currentSportKey()==='ncaam'?'ncaaf':'ncaam';
  if(!teamRatedRow(name,other))return;
  pickSport(other);openTeamPage(name);
}
// A player's best: best season, longest run, their team, their rank.
function caseRing(p,st){
  const list=[],best=(st.career||[]).filter(x=>x.graded>=10).sort((a,b)=>b.hits/b.graded-a.hits/a.graded)[0];
  if(best)list.push(['Best season',profilePct(best.hits,best.graded),`${PROFILE_SPORT_NAMES[best.comp]||''} ${profileSeasonLabel(best.comp,best.season)}`]);
  if(st.bestRun)list.push(['Longest run',st.bestRun,'right in a row']);
  if(st.dna?.team?.games)list.push([`${profileShort(p.team||'')} games`,`${st.dna.team.hits}–${st.dna.team.games-st.dna.team.hits}`,'my picks']);
  list.push(['Rank',profileClassYear(st.level?.level).name,`Level ${st.level?.level||0}`]);
  return profileBox('Ring of Honor',`<ul class="fpPlates honor" style="--n:${list.length}">${list.map(x=>`<li>${profileFactPlate(...x)}</li>`).join('')}</ul>`,list.length===1?'solo':'');
}
function caseScout(st,mine){
  const s=st.scout;
  if(!s)return mine?profileWaits('Scouting report','Fills in once you have three graded picks on a team.'):'';
  const list=[...(s.best||[]).map((t,i)=>[t.team,i?'Read well':'Read best',profileRecord(t)]),...(s.worst?[[s.worst.team,'Blind spot',profileRecord(s.worst)]]:[])];
  return profileBox('Scouting report',`<ul class="fpPlates" style="--n:${list.length}">${profileReadPlates(list)}</ul>`,list.length===1?'solo':'');
}
// Best pick and worst miss against the crowd (Build 1216Z): the right pick
// the fewest players made, and the miss most players got right. Graded games
// only, each with at least three players on it (crowdCalls in api/_profiles.js).
function caseCalls(st,mine){
  const c=st.calls;
  if(!c)return mine?profileWaits('Best pick and worst miss','Shows once your picks are graded on games other players picked too.'):'';
  const row=(label,x,good)=>x?`<li>${profileCap(...profilePair(x),'mid')}<div class="fpT"><small>${label}</small><b>${esc(profileShort(profileSideName(x)))} over ${esc(profileShort(profileOther(x)))}</b></div><div class="fpFinal"><b>${good?x.share:100-x.share}%</b><small>${good?'picked it':'got it right'}</small></div></li>`:'';
  return profileBox('Best pick and worst miss',`<ul class="fpActs mem calls">${row('Best pick',c.best,true)}${row('Worst miss',c.worst,false)}</ul>`);
}
function profileBlockHTML(id,p,st,mine){
  switch(id){
    case 'fav':return caseFav(p,st,mine);case 'badges':return caseBadges(p,st,mine);case 'diary':return caseActivity(st,mine);case 'photo':return casePhoto(p,mine);
    case 'memories':return caseMemories(p,st,mine);case 'rivalry':return caseRivalry(p,st,mine);case 'top5':return caseTop5(p,mine);case 'season':return caseSeason(st,mine);
    case 'dna':return caseDna(p,st,mine);case 'career':return caseCareer(st,mine);case 'debates':return caseDebates(st,mine);case 'follows':return caseFollows(p,mine);
    case 'ring':return caseRing(p,st);case 'scout':return caseScout(st,mine);case 'calls':return caseCalls(st,mine);
  }
  return '';
}
// ---- The side column -----------------------------------------------------------------
function profileSheet(st){
  const n=v=>Number(v||0).toLocaleString('en-US'),rec=k=>st.bySport?.[k]?.graded?profileRecord(st.bySport[k]):'–';
  return `<section class="fpBox sheet"><ul>${[['Picks',n(st.picks)],['Trophies',n((st.badges||[]).length)],['Picks right',st.graded?profilePct(st.hits,st.graded):'–'],['Best run',n(st.bestRun)],['Football',rec('ncaaf')],['Basketball',rec('ncaam')]].map(([k,v])=>`<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul></section>`;
}
// The box the fan chose. While it has little to show, the next one with
// something in it stands there or joins it.
function profileSideBox(p,st,side){
  const calls=profileBoldCalls(st).filter(x=>x.chance!=null).length,own=profileSideHTML(p,st,side);
  if(own&&!(side==='calls'&&calls<3))return own;
  return own+(['weeks','reads'].filter(x=>x!==side).map(x=>profileSideHTML(p,st,x,own?2:6)).find(Boolean)||'');
}
function profileSideHTML(p,st,side,most=6){
  if(side==='weeks'){
    const weeks=(st.diary?.weeks||[]).slice(-most).reverse();
    return weeks.length?profileBox('Pick by pick',`<ul class="fpWeeks">${weeks.map(w=>`<li><div><small>Week of ${esc(profileWeekDay(w.start))}</small><b>${w.hits}–${w.graded-w.hits}</b></div>${profileSquares(w.hits,w.graded-w.hits)}</li>`).join('')}</ul>`,'list'):'';
  }
  if(side==='reads'){const list=profileReads(p,st).slice(0,Math.min(4,most));return list.length?profileBox('How I pick',`<ul class="fpPlates one">${profileReadPlates(list)}</ul>`,'list'):''}
  const list=profileBoldCalls(st).filter(x=>x.chance!=null).slice(0,5);
  return list.length?profileBox('Best calls',`<ul class="fpCalls">${list.map(x=>`<li><b>${Math.round(x.chance)}%</b><div class="fpT"><b>${esc(profileShort(profileSideName(x)))}</b><small>beat ${esc(profileShort(profileOther(x)))}</small></div><span class="fpSc">${esc(profileScoreLine(x))}</span>${gameOpenHTML(x)}</li>`).join('')}</ul>`,'list','Chance to win'):'';
}
function profileChampion(b){
  const team=PROFILE_CFP_FIELD?.seeds?.[String(b.champion)];
  if(!PROFILE_CFP_FIELD)loadCfpFieldForProfile().then(()=>{if(VIEW==='profile'&&!PROFILE_EDIT)renderProfile(true)});
  return team||'';
}
// Up to three things take turns in the small box: a new one each time a
// profile is opened, never while someone is reading it.
let PROFILE_SMALL_AT=Math.floor(Math.random()*6);
function profileSmallHTML(id,p,st){
  const title=PROFILE_SMALLS[id];
  if(id==='champion'){const b=st.bracket,team=b?.locked&&profileChampion(b);return team?profileBox(title,profileTeamPlate(team,`${b.season} bracket`,teamLetters(team),'lone'),'small'):''}
  if(id==='team')return p.team?profileBox(title,profileTeamPlate(p.team,p.fanSince?`Fan since ${p.fanSince}`:'Favorite team',teamLetters(p.team),'lone'),'small'):'';
  if(id==='rival'){const r=st.rival;return p.rival?profileBox(title,profileTeamPlate(p.rival,r?.graded?`${profileRecord(r)} on their games`:'My rival',teamLetters(p.rival),'lone'),'small'):''}
  if(id==='run')return st.bestRun>1?profileBox(title,`<div class="fpRun"><b>${st.bestRun}</b><small>right in a row</small></div>`,'small'):'';
  if(id==='trophy'){
    // The first one the player chose; the latest when they have not.
    const top=profileShownBadges(st)[0],b=PROFILE_BADGES[top];
    return b?profileBox(title,`<div class="fpTopTrophy">${profileBadgeImg(top)}<div class="fpT"><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div></div>`,'small'):'';
  }
  const m=p.team&&(DATA?.matches||[]).filter(m=>Date.parse(m.kickoff)>Date.now()&&(homeSame(m.home?.name,p.team)||homeSame(m.away?.name,p.team))).sort((a,b)=>Date.parse(a.kickoff)-Date.parse(b.kickoff))[0];
  return m?profileBox(title,`<div class="fpNext">${profileCap(m.away.name,m.home.name)}<small>${esc(profileShort(m.away.name))} at ${esc(profileShort(m.home.name))}<br>${esc(profileDay(m.kickoff))}</small><button type="button" class="gameOpen" aria-label="${esc(`Open ${m.away.name} at ${m.home.name}`)}" onclick="openMatchModal('${esc(String(m.id))}')"></button></div>`,'small'):'';
}
function profileSmallBox(p,st){
  const has=ids=>ids.map(id=>profileSmallHTML(id,p,st)).filter(Boolean);
  let list=has(p.page.small||[]);
  if(!list.length)list=has(['champion','team','run','trophy']).slice(0,1);
  return list.length?list[PROFILE_SMALL_AT%list.length]:'';
}
// The page: the first three sections stand beside the side column, the rest two
// to a row. A visitor never sees an empty section; the owner's own empty ones
// wait at the end, a slim row each.
function profilePageHTML(p,st,mine){
  const level=Number(st.level?.level)||0,blocks=p.page.blocks.filter(id=>PROFILE_BLOCKS[id]&&!profileShowcaseLock(id,level)).map(id=>[id,profileBlockHTML(id,p,st,mine)]).filter(x=>x[1]);
  const waits=x=>x[1].includes('class="profEmpty"'),full=blocks.filter(x=>!waits(x)),top=full.slice(0,3),rest=full.slice(3);
  const early=top.length<2?blocks.filter(waits).slice(0,2):[],late=blocks.filter(x=>waits(x)&&!early.includes(x));
  const side=profileSheet(st)+profileSideBox(p,st,p.page.side)+profileSmallBox(p,st),html=list=>list.map(x=>x[1]).join('');
  return `<div class="fpCols"><div class="fpMain">${html(top)}${html(early)}</div><div class="fpSide">${side}</div></div>${rest.length?`<div class="fpMore${rest.length%2?' odd':''}">${html(rest)}</div>`:''}${html(late)}`;
}

// Balance the page (Build 1230J, owner: no showcase with empty space). Boxes
// keep their own height: the main column takes sections, in order, until it is
// as tall as the side column, and the rest go two to a row beside one of about
// the same height, or a full row alone. What is left over, a list spreads.
const PROFILE_NARROW=typeof matchMedia==='function'?matchMedia('(max-width:900px)'):null;
PROFILE_NARROW?.addEventListener?.('change',()=>{if(VIEW==='profile'&&!PROFILE_EDIT&&PROFILE_SHOWN)renderProfile(true)});
function profileFit(host,p,st){
  const cols=host.querySelector('.fpCols');
  if(PROFILE_NARROW?.matches)cols?.querySelector('.small')?.classList.add('solo');
  if(!cols||!cols.offsetHeight||PROFILE_NARROW?.matches)return;
  const [main,side]=cols.children,gap=14,tall=e=>e.offsetHeight;
  let more=host.querySelector('.fpMore');
  const pool=[...main.children,...(more?more.children:[])];
  cols.classList.add('measure');
  main.append(...pool);
  const sum=list=>list.reduce((n,e)=>n+tall(e)+gap,-gap);
  const small=side.querySelector('.small');
  // Too little for the main column: the small box moves over.
  if(small&&sum(pool)<sum([...side.children])-40){small.classList.add('solo');main.append(small);pool.push(small)}
  const want=sum([...side.children]),sizes=pool.map(tall);
  let k=pool.length,best=Infinity;
  for(let i=0,h=-gap;i<pool.length;i++){h+=sizes[i]+gap;const d=h-want,cost=d<0?-d*2:d;if(cost<best){best=cost;k=i+1}}
  const rest=pool.slice(k);
  if(rest.length&&!more){more=document.createElement('div');more.className='fpMore';cols.after(more)}
  if(more){
    more.classList.add('measure');more.replaceChildren(...rest);
    const left=rest.map(e=>[e,tall(e)]),out=[];
    while(left.length){
      const [e,h]=left.shift(),near=left.map((x,i)=>[Math.abs(x[1]-h),i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])[0];
      out.push(e);
      if(near&&near[0]<=48)out.push(left.splice(near[1],1)[0][0]);else e.classList.add('wide');
    }
    more.replaceChildren(...out);
    more.classList.remove('measure');
    if(!rest.length)more.remove();
  }
  // Room left beside a tall main column: something else the fan has.
  {
    const has=new Set([...host.querySelectorAll('.fpBox>h3')].map(h=>h.firstChild.textContent));
    for(const html of [...Object.keys(PROFILE_SIDES).map(x=>profileSideHTML(p,st,x)),...Object.keys(PROFILE_SMALLS).map(x=>profileSmallHTML(x,p,st))]){
      if(!html||sum([...main.children])-sum([...side.children])<100)continue;
      const t=document.createElement('template');t.innerHTML=html;const box=t.content.firstElementChild;
      if(has.has(box.querySelector('h3').firstChild.textContent))continue;
      side.append(box);
      if(sum([...side.children])>sum([...main.children])+20)box.remove();else has.add(box.querySelector('h3').firstChild.textContent);
    }
  }
  (main.querySelector(':scope>:is(.acts,.photo,.waits)')||main.lastElementChild)?.classList.add('grow');
  const lists=[...side.children].filter(e=>e.matches('.list')&&e.querySelectorAll('li').length>1);
  const rows=lists.reduce((n,e)=>n+e.querySelectorAll('li').length,0);
  for(const e of rows>3?lists:side.children)e.classList.add('grow');
  cols.classList.remove('measure');
}

// ---- Profile page ------------------------------------------------------------
// The name in the style its owner earned.
function profileInkHTML(p){
  const ink=PROFILE_INKS[p?.ink]&&p.ink!=='none'?p.ink:'';
  return ink?`<span class="profInk ink-${esc(ink)}">${esc(p.name)}</span>`:esc(p?.name||'');
}
function profileDraftView(base){
  if(!PROFILE_EDIT)return {...base,page:profilePageOf(base)};
  const worn={...base,page:profilePageOf(base),...PROFILE_EDIT,name:PROFILE_EDIT.name||base.handle||base.name},peek=PROFILE_PEEK;
  // A locked choice being tried on shows on the card only, never in the draft.
  if(peek){if(peek.key==='neonColor')worn.frame=peek.id==='lime'?'neon':'neon-'+peek.id;else worn[peek.key]=peek.id}
  return worn;
}
// The ground behind the page: one plain color (profile-grounds.js). "Team
// colors" needs a team whose colors are known.
function profileGroundHTML(p){
  const c=n=>n&&typeof teamColors==='function'?teamColors(n):null;
  return `<div class="fpGround" aria-hidden="true">${PROFILE_ART.ground(PROFILE_BACKDROPS[p.backdrop]&&(p.backdrop!=='team'||c(p.team))?p.backdrop:'terminal',c(p.team))}</div>`;
}
function tagPageHeadSafe(){if(typeof tagPageHead==='function')tagPageHead()}
// The top of a profile: picture, name, where they are from, their teams and the
// level ring.
function profileHeadHTML(p,p0,mine,busy){
  const st=p0.stats||{},joined=p0.memberSince?new Date(Number(p0.memberSince)).toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'}):'';
  const from=[profileHometown(p),joined&&`Joined ${joined}`,p.fanSince&&`Fan since ${p.fanSince}`].filter(Boolean);
  const tags=[['Team',p.team],['Rival',p.rival]].filter(x=>x[1]).map(([k,n])=>`<li><small>${k}</small><b style="${profileTeamStyle(n)}">${esc(profileShort(n))}</b></li>`);
  return `<header class="fpTop">${profileAvatarHTML(p,'xl')}
    <h2>${profileInkHTML(p)}${profileRoleTag(p)}${mine&&p0.private?'<span class="profPrivTag">Private</span>':''}</h2>
    ${from.length?`<p class="fpFrom">${from.map(t=>`<i>${esc(t)}</i>`).join('')}</p>`:''}
    ${p.bio?`<p class="fpBio">${esc(p.bio)}</p>`:''}
    ${tags.length?`<ul class="fpTags">${tags.join('')}</ul>`:''}
    <div class="fpLevel"><b>Level</b>${profileRingHTML(st.level)}</div>
    ${mine&&!busy?'<button type="button" class="profBtn fpEdit" onclick="startProfileEdit()">Edit profile</button>':''}
  </header>`;
}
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
    host.innerHTML=head+`<div class="prof fp profPrivate">${profileGroundHTML(p0)}<div class="fpIn"><header class="fpTop">${profileAvatarHTML(p0,'xl')}<h2>${esc(p0.name)}${profileRoleTag(p0)}</h2><p class="fpFrom">This profile is private.</p></header></div></div>`;
    tagPageHeadSafe();return;
  }
  const p=profileDraftView(p0),st=p0.stats||{};
  const editing=mine&&!!PROFILE_EDIT,recovering=mine&&!editing&&!!PROFILE_RECOVERY,reviewing=mine&&!editing&&!recovering&&!!(PROFILE_REVIEW||PROFILE_VISITS),busy=editing||recovering||reviewing;
  // Account actions sit in a bar above the framed card (owner, 2026-12-17).
  const barInner=`${mine?(busy?'':`<div class="profBtns"><button type="button" class="profBtn ghost" onclick="openRecovery()">Recovery code</button>${PROFILE_PICTURES_WAITING&&p0.role==='founder'?`<button type="button" class="profBtn ghost" onclick="openPictureReview()">Review pictures (${PROFILE_PICTURES_WAITING})</button>`:''}${p0.role==='founder'?'<button type="button" class="profBtn ghost" onclick="openVisitors()">Visitors</button>':''}</div>`):`<div class="profBtns"><button type="button" class="profBtn ghost" onclick="setView('players')">All fans</button>${PROFILE_ME?.role==='founder'?`${PROFILE_UPLOADS_OPEN?'':`<button type="button" class="profBtn ghost" onclick="moderateProfile('remove');moderateProfile('remove','photo')">Delete stored pictures</button>`}${p0.picture?`<button type="button" class="profBtn ghost" onclick="moderateProfile('remove')">Remove picture</button>`:''}${p0.photo?`<button type="button" class="profBtn ghost" onclick="moderateProfile('remove','photo')">Remove photo</button>`:''}${p0.bio||p0.cardLine?`<button type="button" class="profBtn ghost" onclick="moderateProfile('clear-bio')">Clear text</button>`:''}`:''}</div>`}`;
  // The buttons sit in the page title row, so they take no row of their own
  // (owner, 2026-12-17: "wasted space").
  const bar=barInner.trim()?`<div class="profBar">${barInner}</div>`:'';
  host.innerHTML=head.replace(/<\/div>$/,()=>bar+'</div>')+(mine&&PROFILE_FLASH?`<div class="commFlash" role="status">${esc(PROFILE_FLASH)}</div>`:'')+`<div class="prof fp">${profileGroundHTML(p)}<div class="fpIn">${profileHeadHTML(p,p0,mine,busy)}${editing?profileEditorHTML(p0):recovering?profileRecoveryHTML():reviewing?PROFILE_VISITS?profileVisitsHTML():profileReviewHTML():profilePageHTML(p,st,mine)}</div></div>`;
  if(!busy)profileFit(host,p,st);
  if(VIEW==='profile'&&typeof tagPageHead==='function')tagPageHead();
  if(editing&&PROFILE_EDIT_FOCUS){const el=host.querySelector(PROFILE_EDIT_FOCUS);if(el){el.focus();if(el.setSelectionRange&&typeof el.value==='string')el.setSelectionRange(el.value.length,el.value.length)}PROFILE_EDIT_FOCUS=''}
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
    const read=typeof engineReadFor==='function'?engineReadFor(m):m.engine_pick;
    db.picks[m.id]={pick:p.pick,ts:Date.now(),home:m.home.name,away:m.away.name,code:{h:m.home.code,a:m.away.code},
      comp:m._comp||DATA.comp_key||p.comp||'',modelPick:read?.pick||null,marketPick:null};
    changed=true;
  }
  if(changed)btmSave(db);
}

// ---- Editing -----------------------------------------------------------------
let PROFILE_EDIT_FOCUS='';
function startProfileEdit(focus,tab='about'){
  const p=PROFILE_ME||PROFILE_SHOWN;if(!p)return;
  PROFILE_RECOVERY=null;PROFILE_FLASH='';
  PROFILE_EDIT={name:p.chosenName?p.name:'',avatar:p.avatar,frame:p.frame,backdrop:PROFILE_BACKDROPS[p.backdrop]?p.backdrop:'terminal',aura:p.aura||'none',ink:p.ink||'none',page:JSON.parse(JSON.stringify(profilePageOf(p))),team:p.team||'',
    badges:profileShownBadges(p.stats||{}),badgesOff:!!p.badgesOff,
    homeCountry:p.homeCountry||'',homeRegion:p.homeRegion||'',rival:p.rival||'',topTeams:[...(p.topTeams||[])],potw:p.potw||'',bio:p.bio||'',
    fanSince:p.fanSince?String(p.fanSince):'',memories:[...(p.memories||[])],private:!!p.private};
  PROFILE_EDIT.caption=p.photo?.caption||'';
  PROFILE_REVIEW=null;PROFILE_VISITS=null;PROFILE_PICTURE_ERR=PROFILE_PHOTO_ERR='';
  PROFILE_EDIT_ERR=null;PROFILE_TAB=tab;PROFILE_SLOT='avatar';PROFILE_PEEK=null;PROFILE_OWN_KEPT=null;PROFILE_SECTION_NOTE='';PROFILE_EDIT_FOCUS=focus||'#profNameInput';renderProfile(true);
  // "Pin a pick" lands on the pick list itself, not the top of the form.
  if(focus)document.querySelector(focus)?.scrollIntoView({block:'center'});
}
function cancelProfileEdit(){PROFILE_EDIT=null;PROFILE_PEEK=null;profileDropAdjust();PROFILE_EDIT_ERR=null;PROFILE_BADGE_NOTE='';renderProfile(true)}
function profileEditSet(key,value,focus){
  if(!PROFILE_EDIT)return;
  // Picking Neon again keeps its colour; a colour swatch rewrites the frame.
  if(key==='neonColor'){key='frame';value=value==='lime'?'neon':'neon-'+value}
  else if(key==='frame'&&value==='neon'&&profileFrameParts(PROFILE_EDIT.frame).base==='neon')value=PROFILE_EDIT.frame;
  PROFILE_EDIT[key]=value;PROFILE_PEEK=null;
  if(PROFILE_EDIT_ERR?.field===key)PROFILE_EDIT_ERR=null;
  PROFILE_EDIT_FOCUS=focus||'';renderProfile(true);
}
// The top five and the games to remember are ordered slots. A slot keeps its place while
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
  if(PROFILE_EDIT_ERR?.field===key)PROFILE_EDIT_ERR=null;
  renderProfile(true);
}
// Filling in a top five or pinning a pick turns its section on, so what you
// add is what you see.
function profileEditAutoShow(id){
  const b=PROFILE_EDIT?.page.blocks;if(b&&!b.includes(id)&&profileExtras().length<PROFILE_EXTRAS_MAX)b.push(id);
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
// Badge choice: tick up to five earned badges, in the order ticked.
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
    PROFILE_TAB=PROFILE_PIC_ADJUST.wide?'sections':'look';if(!PROFILE_PIC_ADJUST.wide)PROFILE_SLOT='avatar';
    await profileSaveAdjusted();if(PROFILE_PIC_ADJUST||!PROFILE_EDIT)return;
  }else if(PROFILE_ME?.photo&&PROFILE_EDIT.caption.trim()!==PROFILE_ME.photo.caption){
    PROFILE_SAVING=true;renderProfile(true);
    const c=await lbPost('photo-upload',{deviceId:deviceId(),handle:guestHandle(),caption:PROFILE_EDIT.caption});
    PROFILE_SAVING=false;if(!PROFILE_EDIT)return;
    if(!c?.ok){PROFILE_PHOTO_ERR=c?.error||'Could not save the caption. Try again.';PROFILE_TAB='sections';PROFILE_EDIT_FOCUS='#profCaption';renderProfile(true);return}
    PROFILE_PHOTO_ERR='';profileApplyOwn(c);
  }
  PROFILE_SAVING=true;renderProfile(true);
  const d=await lbPost('profile-save',{deviceId:deviceId(),handle:guestHandle(),...PROFILE_EDIT,showcases:PROFILE_EDIT.page.blocks});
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
const PROFILE_TABS={about:'About you',look:'Your look',sections:'Sections',badges:'Trophies'};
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
  return field==='badges'?'badges':['page','own','potw','memories','topTeams'].includes(field)?'sections':field?'about':PROFILE_TAB;
}
// The locked choice on the card above: its name, how rare it is and every
// condition with the player's own progress.
function profileUnlockHTML(){
  if(!PROFILE_PEEK)return '';
  const {key,id}=PROFILE_PEEK,steps=profileUnlockSteps(PROFILE_LOCK_KIND[key]+':'+id);
  // The card can be off screen by now, so the bar shows it too.
  const worn=profileDraftView(PROFILE_ME||{}),mini=key==='backdrop'?'':key==='ink'?`<span class="pkTry" style="${profileTeamVars(worn.team)}">${profileInkHTML(worn)}</span>`:`<span class="pkTry">${profileAvatarHTML(worn,'sm aura')}</span>`;
  return `<div class="profUnlock" role="status"><p>${mini}<b>${esc(PROFILE_PICKS[key][id])}</b><span>Trying it on</span></p>
    <ul>${steps.map(s=>`<li class="${s.done?'done':''}"><span>${esc(s.label)}</span><b>${s.done?'✓ ':''}${s.have}${s.unit} / ${s.need}${s.unit}</b><i aria-hidden="true"><u style="width:${Math.round(s.have*100/s.need)}%"></u></i></li>`).join('')}</ul>
    <button type="button" class="profBtn ghost" onclick="profilePeekEnd()">Take off</button></div>`;
}
const profileLockMark=text=>`<em class="pkLock"><svg viewBox="0 0 12 14" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="1" y="6" width="10" height="7.4" rx="1.6" fill="currentColor"/></svg>${esc(text)}</em>`;
function profileGroup(title,tiles,cls){return tiles.length?`<div class="pkGroup"><h4>${title} <b>${tiles.length}</b></h4><div class="pkGrid ${cls}">${tiles.join('')}</div></div>`:''}
function profileChoiceGroups(key,options,current,render){
  const kind=PROFILE_LOCK_KIND[key],lockOf=id=>kind?profileLock(kind+':'+id):'',ids=Object.keys(options),own=ids.filter(id=>!lockOf(id));
  const js=v=>esc(JSON.stringify(v)),tile=id=>{
    const lock=lockOf(id),on=id===current,name=render.label(id),art=`<span class="pkArt">${render.html(id)}</span><small>${esc(name)}</small>`;
    if(lock)return `<button type="button" class="pkTile locked${PROFILE_PEEK?.id===id&&PROFILE_PEEK.key===key?' on':''}" data-pick="${esc(id)}" aria-label="${esc(`Try on ${name}, locked. ${profileLockTip(kind+':'+id)}`)}" onclick="profilePeek(${js(key)},${js(id)})">${art}${profileLockMark(lock)}</button>`;
    return `<button type="button" class="pkTile${on?' on':''}" data-pick="${esc(id)}" aria-pressed="${on}" onclick="profileEditSet(${js(key)},${js(id)},${js(`[data-pick="${id}"]`)})">${art}${on?'<span class="pkTick" aria-hidden="true"></span>':''}</button>`;
  };
  return profileGroup('Yours',own.map(tile),'of-'+key)+profileGroup('To earn',ids.filter(id=>!own.includes(id)).map(tile),'of-'+key);
}
function profileLookHTML(base,preview){
  const e=PROFILE_EDIT,fp=profileFrameParts(e.frame),has=!!(base.pictureData||base.picture);
  const av=(over,size='sm')=>profileAvatarHTML({...preview,aura:'none',...over},size);
  const look={
    avatar:{o:{...(has?{photo:1}:{}),...profileArtAvatars([e.avatar,base.avatar])},c:e.avatar,label:id=>PROFILE_AVATARS[id]?.label||'Your picture',html:id=>av({avatar:id,frame:'none'})},
    frame:{o:PROFILE_FRAMES,c:fp.base,label:id=>PROFILE_FRAMES[id],html:id=>av({frame:id==='neon'&&fp.base==='neon'?e.frame:id})},
    neonColor:{o:PROFILE_NEON_COLORS,c:fp.base==='neon'?fp.color:'',label:id=>PROFILE_NEON_COLORS[id]||'Off',html:id=>`<span class="profGlowDot nc-${esc(id||'off')}"></span>`},
    aura:{o:PROFILE_AURAS,c:e.aura,label:id=>PROFILE_AURAS[id],html:id=>av({aura:id},'sm aura')},
    ink:{o:PROFILE_INKS,c:e.ink,label:id=>PROFILE_INKS[id],html:id=>`<span class="profInkSwatch" style="${profileTeamVars(e.team)}">${profileInkHTML({name:'Aa',ink:id})}</span>`},
    backdrop:{o:PROFILE_BACKDROPS,c:e.backdrop,label:id=>PROFILE_BACKDROPS[id],html:id=>profileGroundHTML({backdrop:id,team:e.team}).replace('class="fpGround"','class="fpGround swatch"')}};
  const slot=look[PROFILE_SLOT],err=PROFILE_EDIT_ERR||{};
  return `<div class="pkLook"><div class="pkSlots" role="group" aria-label="Parts of your look">${Object.entries(PROFILE_SLOTS).map(([k,name])=>`<button type="button" class="pkSlot${k===PROFILE_SLOT?' on':''}" data-slot="${k}" aria-pressed="${k===PROFILE_SLOT}" onclick="profileSlotOpen('${k}')"><span class="pkArt">${look[k].html(look[k].c)}</span><span><b>${name}</b><small>${esc(look[k].label(look[k].c))}</small></span></button>`).join('')}</div>
    <div class="pkPick">${PROFILE_LOCK_KIND[err.field]===PROFILE_LOCK_KIND[PROFILE_SLOT]&&err.field===PROFILE_SLOT&&err.error?`<p class="profErr" role="alert">${esc(err.error)}</p>`:''}${PROFILE_SLOT==='avatar'?profilePictureField(base):''}${profileChoiceGroups(PROFILE_SLOT,slot.o,slot.c,slot)}</div></div>`;
}
// The Sections tab: the page in order, what can be added, the side column, the
// small box, and what each section is filled with.
function profileExtras(){return (PROFILE_EDIT?.page.blocks||[]).filter(id=>!PROFILE_BASE_BLOCKS.includes(id))}
let PROFILE_SECTION_NOTE='';
function profileSectionsHTML(base,opts,fieldErr){
  const e=PROFILE_EDIT,page=e.page,level=Number(PROFILE_ME?.stats?.level?.level)||0,name=id=>esc(PROFILE_BLOCKS[id]);
  const ids=Object.keys(PROFILE_BLOCKS),locked=ids.filter(id=>profileShowcaseLock(id,level)).sort((a,b)=>PROFILE_SHOWCASE_LEVELS[a]-PROFILE_SHOWCASE_LEVELS[b]);
  const on=page.blocks.filter(id=>ids.includes(id)&&!locked.includes(id)),off=ids.filter(id=>!on.includes(id)&&!locked.includes(id));
  const move=(id,dir,off,word,mark)=>`<button type="button" data-move="${id}${dir}" aria-label="Move ${name(id)} ${word}"${off?' disabled':''} onclick="profileEditSectionMove('${esc(id)}',${dir})">${mark}</button>`;
  const pick=(k,list,isOn,call)=>`<div class="pkChips" role="group" aria-label="${k}">${Object.entries(list).map(([id,n])=>`<button type="button" class="${isOn(id)?'on':''}" data-chip="${k}-${id}" aria-pressed="${isOn(id)}" onclick="${call}('${id}')">${esc(n)}</button>`).join('')}</div>`;
  return `<div class="pkCols"><div><h4>On your profile</h4>${on.length?`<ol class="pkList">${on.map((id,i)=>`<li data-row="${esc(id)}"><b>${i+1}</b><span>${name(id)}</span>${move(id,-1,i===0,'up','↑')}${move(id,1,i===on.length-1,'down','↓')}<button type="button" aria-label="Remove ${name(id)}" onclick="profileEditSection('${esc(id)}',false)">×</button></li>`).join('')}</ol>`:'<p class="profHint">Nothing yet. Add a section.</p>'}
    <h4>Side column</h4>${pick('side',PROFILE_SIDES,id=>page.side===id,'profileEditSide')}
    <h4>Small box <small>Up to ${PROFILE_SMALL_MAX}. Visitors see a different one each time.</small></h4>${pick('small',PROFILE_SMALLS,id=>page.small.includes(id),'profileEditSmall')}</div>
    <div><h4>Add a section</h4>${PROFILE_SECTION_NOTE?`<p class="profErr" role="alert">${esc(PROFILE_SECTION_NOTE)}</p>`:''}${off.length?`<ol class="pkList">${off.map(id=>`<li><span>${name(id)}</span><button type="button" class="add" data-add="${esc(id)}" aria-label="Add ${name(id)}" onclick="profileEditSection('${esc(id)}',true)">Add</button></li>`).join('')}</ol>`:'<p class="profHint">Everything you have is on your profile.</p>'}
    ${locked.length?`<h4>To earn</h4><div class="pkNext">${locked.map(id=>`<span><b>${name(id)}</b>${profileLockMark(`Level ${PROFILE_SHOWCASE_LEVELS[id]}`)}</span>`).join('')}</div>`:''}</div></div>
    ${profileFavForm(base,opts,fieldErr)}${PROFILE_UPLOADS_OPEN?profilePhotoField(base,fieldErr):''}${profileFillForms(opts,fieldErr)}`;
}
function profileEditSide(id){if(PROFILE_EDIT&&PROFILE_SIDES[id]){PROFILE_EDIT.page.side=id;PROFILE_EDIT_FOCUS=`[data-chip="side-${id}"]`;renderProfile(true)}}
function profileEditSmall(id){
  if(!PROFILE_EDIT||!PROFILE_SMALLS[id])return;
  const list=PROFILE_EDIT.page.small;
  // A fourth choice takes the place of the oldest.
  PROFILE_EDIT.page.small=list.includes(id)?list.filter(x=>x!==id):[...list,id].slice(-PROFILE_SMALL_MAX);
  PROFILE_EDIT_FOCUS=`[data-chip="small-${id}"]`;renderProfile(true);
}
function profileEditSection(id,show){
  if(!PROFILE_EDIT||!PROFILE_BLOCKS[id]||profileShowcaseLock(id,PROFILE_ME?.stats?.level?.level))return;
  PROFILE_SECTION_NOTE='';
  if(show&&!PROFILE_BASE_BLOCKS.includes(id)&&profileExtras().length>=PROFILE_EXTRAS_MAX){
    PROFILE_SECTION_NOTE=`Up to ${PROFILE_EXTRAS_MAX} extra sections. Remove one first.`;PROFILE_EDIT_FOCUS=`[data-add="${id}"]`;renderProfile(true);return;
  }
  if(id==='photo'&&show&&!PROFILE_ME?.photo){profilePhotoChoose();return}
  const list=PROFILE_EDIT.page.blocks.filter(x=>x!==id);
  if(show)list.push(id);
  PROFILE_EDIT.page.blocks=list;
  PROFILE_EDIT_FOCUS=show?`[data-row="${id}"] button:not(:disabled)`:`[data-add="${id}"]`;renderProfile(true);
}
function profileEditSectionMove(id,dir){
  if(!PROFILE_EDIT)return;
  // A section still locked at this level keeps its place; a move steps over it.
  const list=[...PROFILE_EDIT.page.blocks],i=list.indexOf(id),shut=x=>!PROFILE_BLOCKS[x]||profileShowcaseLock(x,PROFILE_ME?.stats?.level?.level);let j=i+dir;
  while(list[j]&&shut(list[j]))j+=dir;
  if(i<0||j<0||j>=list.length)return;
  [list[i],list[j]]=[list[j],list[i]];
  PROFILE_EDIT.page.blocks=list;
  // Stay on the same arrow until it runs out, then on the other one.
  PROFILE_EDIT_FOCUS=`[data-move="${id}${dir}"]:not(:disabled)`;renderProfile(true);
  if(!document.activeElement?.dataset?.move)document.querySelector(`[data-move="${id}${-dir}"]`)?.focus();
}
// The favorite game: a pick of the fan's own, or any game they remember.
const PROFILE_OWN_WHY=120,PROFILE_NOTE_MAX=80;
let PROFILE_OWN_KEPT=null; // what was typed, while "From my picks" is tried
function profileOwnMode(own){
  const e=PROFILE_EDIT;if(!e||own===!!e.page.own)return;
  if(own)e.page.own=PROFILE_OWN_KEPT||{a:e.team||'',b:'',as:'',bs:'',when:'',comp:currentSportKey()==='ncaaf'?'ncaaf':'ncaam',why:''};
  else{PROFILE_OWN_KEPT=e.page.own;e.page.own=null}
  if(PROFILE_EDIT_ERR?.field==='own')PROFILE_EDIT_ERR=null;
  PROFILE_EDIT_FOCUS='#profFav .on';renderProfile(true);
}
function profileOwnInput(key,el){if(PROFILE_EDIT?.page.own)PROFILE_EDIT.page.own[key]=el.value}
function profileFavForm(base,opts,fieldErr){
  const e=PROFILE_EDIT,own=e.page.own,tab=(on,text)=>`<button type="button" class="${on===!!own?'on':''}" aria-pressed="${on===!!own}" onclick="profileOwnMode(${on})">${text}</button>`;
  const f=(k,label,max,more='',cls='')=>`<label class="profField ${cls}"><span>${label}</span><input type="text" maxlength="${max}" autocomplete="off" value="${esc(own[k]??'')}" oninput="profileOwnInput('${k}',this)"${more}></label>`;
  return `<div class="pkWide" id="profFav" tabindex="-1"><h4>Favorite game</h4><div class="pkChips pkHalf" role="group" aria-label="Favorite game">${tab(false,'From my picks')}${tab(true,'Add my own')}</div>
    ${own?`<div class="pkOwn">${f('a','My team',60,' list="profTeamList"')}${f('b','Other team',60,' list="profTeamList"')}${f('as','My team’s score',3,' inputmode="numeric"')}${f('bs','Other score',3,' inputmode="numeric"')}${f('when','Year or date',20,' placeholder="Mar 2008"')}<label class="profField"><span>Sport</span><select onchange="profileOwnInput('comp',this)">${opts(Object.entries(PROFILE_SPORT_NAMES),own.comp)}</select></label>${f('why','Why it’s my favorite',PROFILE_OWN_WHY,'','wide')}</div><datalist id="profTeamList">${profileTeamOptions().map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist>`
      :`<label class="profField"><span>Which game</span><select id="profPin" onchange="profileEditSet('potw',this.value,'#profPin')"><option value="">Your best call</option>${opts(profilePinOptions(e.potw).map(o=>[o.value,o.label]),e.potw)}</select></label><p class="profHint">Your side stays hidden from others until kickoff.</p>`}${fieldErr('own')}${fieldErr('potw')}</div>`;
}
function profilePhotoField(base){
  const photo=profilePhotoSrc(base),framing=!!PROFILE_PIC_ADJUST?.wide;
  return `<div class="pkWide" id="profPhoto"><h4>My photo</h4>${framing||photo?profilePhotoHTML(base,photo):`<button type="button" class="profBtn" onclick="profilePhotoChoose()">Add a photo</button>${PROFILE_PHOTO_ERR?`<p class="profErr" role="alert">${esc(PROFILE_PHOTO_ERR)}</p>`:''}`}<input id="profPhotoFile" type="file" accept="image/jpeg,image/png,image/webp" hidden onchange="profilePickPicture(this,true)"></div>`;
}
function profileNoteInput(id,el){if(PROFILE_EDIT)PROFILE_EDIT.page.notes[id]=el.value}
function profileFillForms(opts,fieldErr){
  const e=PROFILE_EDIT,teams=profileTeamOptions(e.team,e.rival,e.topTeams||[]),teamOpts=now=>opts(teams.map(n=>[n,n]),now);
  return `<div class="pkWide"><h4>My top five</h4><div class="profSlots five">${[0,1,2,3,4].map(i=>`<label class="profField"><span>${i+1}</span><select aria-label="Top five, number ${i+1}" onchange="profileEditSlot('topTeams',${i},this.value,PROFILE_TOP_MAX)"><option value="">None</option>${teamOpts((e.topTeams||[])[i]||'')}</select></label>`).join('')}</div>${fieldErr('topTeams')}</div>
    ${profileShowcaseLock('memories',PROFILE_ME?.stats?.level?.level)?'':`<div class="pkWide"><h4>Games I'll never forget</h4><div class="profSlots">${[0,1,2].map(i=>{const id=(e.memories||[])[i]||'';return `<div class="profField"><select aria-label="Game to remember ${i+1}" onchange="profileEditSlot('memories',${i},this.value,PROFILE_MEMORIES_MAX)"><option value="">None</option>${opts(profileMemoryOptions(id).map(o=>[o.value,o.label]),id)}</select>${id?`<input type="text" maxlength="${PROFILE_NOTE_MAX}" aria-label="A few words on game ${i+1}" placeholder="Down 16 at the half" value="${esc(e.page.notes[id]||'')}" oninput="profileNoteInput(${esc(JSON.stringify(id))},this)">`:''}</div>`}).join('')}</div>${fieldErr('memories')}</div>`}`;
}
function profileBadgesHTML(base){
  const e=PROFILE_EDIT,st=base.stats||{},earned=new Set(st.badges||[]),chosen=e.badges||[],ids=Object.keys(PROFILE_BADGES);
  const own=id=>{const on=chosen.includes(id);return `<button type="button" class="pkTile${on?' on':''}" data-badge="${esc(id)}" role="checkbox" aria-checked="${on}" onclick="profileEditBadge('${esc(id)}')"><span class="pkArt ts-${PROFILE_BADGES[id].sport}">${profileBadgeImg(id)}</span><small>${esc(PROFILE_BADGES[id].name)}</small><em>${esc(PROFILE_BADGES[id].desc)}</em>${on?'<span class="pkTick" aria-hidden="true"></span>':''}</button>`};
  const todo=sport=>ids.filter(id=>!earned.has(id)&&PROFILE_BADGES[id].sport===sport).map(id=>`<div class="pkTile locked"><span class="pkArt ts-${sport}">${profileBadgeImg(id)}</span><small>${esc(PROFILE_BADGES[id].name)}</small>${profileLockMark(PROFILE_BADGES[id].desc)}</div>`);
  const max=PROFILE_NARROW?.matches?PROFILE_BADGES_PHONE:Infinity,left=[...todo('both'),...todo('football'),...todo('basketball')];
  const toEarn=max<left.length?profileGroup('To earn',left.slice(0,max),'of-badge').replace(`<b>${max}</b>`,`<b>${left.length}</b>`)+profileListButton('toEarn',`Show all ${left.length}`,'Trophies to earn',()=>profileTrophyList(ids.filter(id=>!earned.has(id)),earned),'more')
    :['both','football','basketball'].map(sport=>profileGroup(`To earn: ${sport==='both'?'both sports':sport}`,todo(sport),'of-badge')).join('');
  return `<div class="pkBar"><label class="profSwitch"><input id="profBadgesOn" type="checkbox"${e.badgesOff?'':' checked'} onchange="profileEditBadgesOn(this.checked)"><i aria-hidden="true"></i>Show trophies on my profile</label>
      <span><b>${chosen.length} / ${PROFILE_BADGE_MAX}</b> chosen</span><button type="button" class="profBadgeClear gamesTextLink" onclick="profileEditBadgesClear()">Clear all</button></div>
    ${PROFILE_BADGE_NOTE?`<p class="profErr" role="alert">${esc(PROFILE_BADGE_NOTE)}</p>`:''}
    <div class="${e.badgesOff?'pkOff':''}">${profileGroup('Yours',ids.filter(id=>earned.has(id)).map(own),'of-badge')}${toEarn}</div>`;
}
// Saved choices stay in the list even when today's ratings lack them, so
// saving never quietly drops a team.
function profileTeamOptions(...saved){
  let names=[];
  try{names=typeof acctRatedNames==='function'?acctRatedNames():[]}catch(e){}
  const follow=typeof favoriteTeams==='function'?favoriteTeams():[];
  return [...new Set([...saved.flat(),...follow,...names])].filter(Boolean);
}
function profilePhotoChoose(){if(!PROFILE_PICTURE_BUSY)document.getElementById('profPhotoFile')?.click()}
function profileCaptionInput(el){
  if(!PROFILE_EDIT)return;
  PROFILE_EDIT.caption=el.value;
  const n=document.getElementById('profCaptionCount');if(n)n.textContent=`${el.value.length}/${PROFILE_CAPTION_MAX}`;
}
// The photo being framed, or the one already there, beside its caption.
function profilePhotoHTML(base,src){
  const a=PROFILE_PIC_ADJUST?.wide?PROFILE_PIC_ADJUST:null,e=PROFILE_EDIT,busy=PROFILE_PICTURE_BUSY,off=busy?' disabled':'';
  const frame=a?`<div class="profPicCrop phFrame" tabindex="0" role="img" aria-label="Your photo. Drag or use the arrow keys to move it, plus and minus to zoom." onpointerdown="profilePicDragStart(event)" onwheel="profilePicWheel(event)" onkeydown="profilePicKey(event)"><img src="${esc(a.url)}" alt="" draggable="false" style="${profilePicStyle(a)}"></div>`
    :`<div class="profPicCrop phFrame still"><img src="${esc(src)}" alt="Your photo"></div>`;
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
    if(PROFILE_EDIT){PROFILE_EDIT.caption='';PROFILE_EDIT.page.blocks=PROFILE_EDIT.page.blocks.filter(x=>x!=='photo')}
  }else PROFILE_PHOTO_ERR=d?.error||'Could not remove it. Try again.';
  renderProfile(true);
}
function profileAboutHTML(base,opts,fieldErr){
  const e=PROFILE_EDIT,err=PROFILE_EDIT_ERR||{},shapeErr=profileNameShapeError(e.name);
  const teams=profileTeamOptions(e.team,e.rival,e.topTeams||[]);
  const teamOpts=(list,now)=>opts(list.map(n=>[n,n]),now);
  return `<div class="pkCols"><div><h4>You</h4>
      <label class="profField"><span>Name</span><input id="profNameInput" type="text" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(e.name)}" placeholder="${esc(base.handle||'Your name')}" oninput="profileNameInput(this)" onkeydown="if(event.key==='Enter')saveProfileEdit()"></label>
      <p id="profNameErr" class="profErr" role="alert"${shapeErr?'':' hidden'}>${esc(shapeErr)}</p>${err.field==='name'&&!shapeErr?fieldErr('name'):''}
      <label class="profField"><span>Description <small id="profBioCount">${(e.bio||'').length}/${PROFILE_BIO_MAX}</small></span><textarea id="profBioInput" rows="4" maxlength="${PROFILE_BIO_MAX}" spellcheck="true" placeholder="A line about you as a fan" oninput="profileBioInput(this)">${esc(e.bio||'')}</textarea></label>${fieldErr('bio')}
      <label class="profSwitch profPrivacy"><input id="profPrivateOn" type="checkbox"${e.private?' checked':''} onchange="PROFILE_EDIT.private=this.checked"><i aria-hidden="true"></i><span><b>Private profile</b> Other players see only your name and picture, and you're left off Fans.</span></label></div>
    <div><h4>Your team and home</h4>
      <div class="profSlots two"><label class="profField"><span>Favorite team</span><select onchange="profileEditSet('team',this.value)"><option value="">None</option>${teamOpts(teams,e.team)}</select></label>
      <label class="profField"><span>Rival</span><select onchange="profileEditSet('rival',this.value)"><option value="">None</option>${teamOpts(teams.filter(n=>n!==e.team),e.rival)}</select></label></div>${fieldErr('team')}${fieldErr('rival')}
      <div class="profSlots two"><label class="profField"><span>Fan since</span><select onchange="profileEditSet('fanSince',this.value)"><option value="">Not shown</option>${opts(profileFanSinceYears().map(y=>[y,y]),e.fanSince)}</select></label></div>${fieldErr('fanSince')}
      <div class="profSlots ${e.homeCountry==='US'?'two':'one'}"><label class="profField"><span>Country</span><select onchange="profileEditHome(this.value,'')"><option value="">None</option>${opts(profileCountryOptions(),e.homeCountry)}</select></label>
      ${e.homeCountry==='US'?`<label class="profField"><span>State</span><select onchange="profileEditHome('US',this.value)"><option value="">None</option>${opts(Object.entries(PROFILE_US_STATES),e.homeRegion)}</select></label>`:''}</div>${fieldErr('home')}</div></div>
    ${profileAccountHTML()}`;
}
function profileEditorHTML(base){
  const e=PROFILE_EDIT,err=PROFILE_EDIT_ERR||{},preview={...base,...e,name:e.name||base.handle};
  const opts=(list,now)=>list.map(([v,n])=>`<option value="${esc(v)}"${String(now)===String(v)?' selected':''}>${esc(n)}</option>`).join(''),fieldErr=f=>err.field===f&&err.error?`<p class="profErr" role="alert">${esc(err.error)}</p>`:'';
  const body=PROFILE_TAB==='look'?profileLookHTML(base,preview):PROFILE_TAB==='sections'?profileSectionsHTML(base,opts,fieldErr):PROFILE_TAB==='badges'?profileBadgesHTML(base):profileAboutHTML(base,opts,fieldErr);
  const placed=['name','team','rival','topTeams','potw','own','bio','home','fanSince','memories'].includes(err.field)||PROFILE_LOCK_KIND[err.field];
  return `<section class="profEditor" aria-label="Edit profile"><div class="pkTabs" role="group" aria-label="Edit profile">${Object.entries(PROFILE_TABS).map(([k,t])=>`<button type="button" class="${k===PROFILE_TAB?'on':''}" data-tab="${k}" aria-pressed="${k===PROFILE_TAB}" onclick="profileTabOpen('${k}')">${t}</button>`).join('')}</div>
    <div class="pkBody">${body}${err.error&&!placed?`<p class="profErr" role="alert">${esc(err.error)}</p>`:''}</div>
    <div class="profEditFoot">${PROFILE_TAB==='look'?profileUnlockHTML():''}<div class="profEditBar"><button type="button" class="profBtn ghost" onclick="cancelProfileEdit()">Cancel</button><button type="button" class="profBtn" onclick="saveProfileEdit()"${PROFILE_SAVING?' aria-busy="true"':''}>${PROFILE_SAVING?'Saving…':'Save profile'}</button></div></div>
  </section>`;
}

// Sign out and Delete account, at the end of Edit profile (owner, 2026-12-22).
function profileAccountHTML(){
  if(!ACCOUNT.signedIn)return '';
  return `<section class="profAccount" aria-label="Account"><span><b>Account</b> Signed in. Your profile and picks are saved to it.</span>
    <div class="acctQuiet"><button type="button" onclick="signOut()">Sign out</button><button type="button" onclick="deleteAccount()">Delete account</button></div>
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
  if(!PROFILE_UPLOADS_OPEN)return base.stored?`<div class="profField"><div class="profPicActions"><button type="button" class="profBtn ghost" onclick="profileRemoveStored()"${PROFILE_PICTURE_BUSY?' disabled':''}>Delete my stored pictures</button></div>
    <p class="${PROFILE_PICTURE_ERR?'profErr" role="alert':'profHint'}">${esc(PROFILE_PICTURE_ERR||'Uploads are off. Pictures you added before are kept privately and not shown on the site.')}</p></div>`:'';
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
// or 1200x516 for the photo section) before sending it, so the original (and its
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
  // The frame's own units: the square is 220 wide, the photo 1000 by 430.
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
        <p class="profHint">Drag the picture until it sits how you like.</p>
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
    if(PROFILE_EDIT&&a.wide){if(!PROFILE_EDIT.page.blocks.includes('photo'))PROFILE_EDIT.page.blocks.splice(1,0,'photo');PROFILE_EDIT.caption=d.profile.photo?.caption||'';PROFILE_EDIT_FOCUS='#profCaption'}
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
// Pictures kept from before uploads were turned off: delete whichever there are.
async function profileRemoveStored(){
  const kept=PROFILE_ME?.stored;if(!kept||PROFILE_PICTURE_BUSY)return;
  PROFILE_PICTURE_BUSY=true;PROFILE_PICTURE_ERR='';renderProfile(true);
  for(const kind of ['picture','photo'])if(kept[kind]){
    const d=await lbPost(kind+'-remove',{deviceId:deviceId(),handle:guestHandle()});
    if(d?.ok&&d.profile)profileApplyOwn(d);else{PROFILE_PICTURE_ERR=d?.error||'Could not delete them. Try again.';break}
  }
  PROFILE_PICTURE_BUSY=false;renderProfile(true);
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
    <div><button type="button" class="pgLink" onclick="openProfile(${esc(JSON.stringify(x.pid))})">${esc(x.name)}</button><small>${wide?'Photo':'Profile picture'} · ${x.reported?'Reported by a fan':esc(profileDate(x.uploadedAt))}</small>${x.caption?`<b>${esc(x.caption)}</b>`:''}</div>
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
  const me=PROFILE_ME;
  let h=`<div class="vhead">Fans${ACCOUNTS_BETA_TAG}</div>`;
  h+=`<div class="playersTop">`;
  h+=me
    ?`<button type="button" class="playerMe" onclick="openMyProfile()">${profileAvatarHTML(me,'md')}<span class="playerWho"><small>You</small><b>${esc(me.name)}</b></span>${profileLevelBadge(me.stats?.level?.level||0)}<span class="playerMeGo">Your profile →</span></button>`
    :`<button type="button" class="playerMe" onclick="openMyProfile()"><span class="playerWho"><small>You</small><b>${esc(myShownName()||'Guest')}</b></span><span class="playerMeGo">Your profile →</span></button>`;
  h+=`<div class="playersTools fBar"><input type="search" class="playersSearch" placeholder="Search fans or teams" aria-label="Search fans" value="${esc(PLAYERS_QUERY)}" oninput="setPlayersQuery(this.value)">${fMenu('fansSort','Sort by',[['season','Season'],['week','This week'],['level','Level'],['new','Newest']],PLAYERS_SORT,'setPlayersSort(this.value)')}<span id="playersCount" class="playersCount"></span></div></div>`;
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
