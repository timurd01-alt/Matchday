/* Share a Research chart as an image.
   A visitor taps Share on a chart and gets a PNG card of exactly what they are
   looking at -- the zoomed corner included -- framed with the chart's title,
   its data badge, the date and the site address, to post or save.

   Drawn on a canvas, not screenshotted: the scatter charts are re-drawn from
   the same rsZoomDraw() the page uses and painted element by element with the
   page's own computed styles, so the card cannot disagree with the chart. The
   bar panels (Defense, Heat index) are drawn from their data functions.

   What may go on a card (docs/research/2026-12-01-share-stat-graphics.md):
   one finding or a short list, never a whole table; no bookmaker names or
   prices; the badge, the date and "independent, not affiliated" always. */
const RS_SHARE_SITE='matchdayterminal.com';
/* Social formats, not a square: a square card of a wide chart left bands of
   empty space (owner, 2026-12-04). Each shape draws the chart at its own
   proportions, so a tall card gets a tall chart.
   x: 16:9, the X / link-preview shape. portrait: 4:5, the tallest feed post
   (Instagram, Threads, Facebook). story: 9:16, TikTok, Reels and Stories. */
const RS_SHARE_SIZES={x:[1200,675],portrait:[1080,1350],story:[1080,1920]};
const RS_SHARE_SHAPES=[['x','X · 16:9'],['portrait','Portrait · 4:5'],['story','TikTok / Story · 9:16']];
const RS_SHARE_SCALE=2;
const RS_SHARE_LOGOS=new Map();
// Card kinds: zoomable scatters share one painter; bar lists share another.
const RS_SHARE_KINDS={
  rating:{title:'Rating vs schedule',chip:'blend',scatter:true},
  efficiency:{title:'Efficiency vs net points per success',chip:'current',scatter:true},
  contender:{title:'Contender zone',chip:'blend',scatter:true},
  luckChart:{title:'Luck chart',chip:'current',scatter:true},
  defence:{title:'Plays stopped',chip:'current',bars:()=>rsShareDefenceBars()},
  heat:{title:'Heat index',chip:'current',bars:()=>rsShareHeatBars()},
  // Ranked lists from the rest of Research (1206E).
  movers:{title:'Risers & fallers',chip:'blend',bars:()=>rsShareMoversBars()},
  schedules:{title:'Toughest schedules',chip:'blend',bars:()=>rsShareSchedulesBars()},
  conferences:{title:'Conference landscape',chip:'blend',bars:()=>rsShareConferenceBars()},
  netEff:{title:'Efficiency per 100 possessions',chip:'current',bars:()=>rsShareNetEffBars()},
  // Results vs reality (1216K): drawn from rsResumeData(), the same numbers as the panels.
  luck:{title:'Luck',chip:'current',bars:()=>rsShareResumeBars('luck')},
  closeGames:{title:'Close games',chip:'current',bars:()=>rsShareResumeBars('close')},
  qualityWins:{title:'Quality wins',chip:'current',bars:()=>rsShareResumeBars('quality')},
  consistency:{title:'Consistency',chip:'current',bars:()=>rsShareResumeBars('consistency')},
  pollGap:{title:'Poll vs rating',chip:'blend',bars:()=>rsShareResumeBars('poll')},
  // Beyond Research: the game window and the football playoff tab. Their data
  // functions live beside the views they belong to (app-3-panels.js, app-4-features.js).
  game:{title:'Game forecast',chip:'forecast',card:src=>typeof gameShareSpec==='function'?gameShareSpec(src.match):null},
  cfp:{title:'Projected playoff field',chip:'forecast',bars:()=>typeof cfpShareSpec==='function'?cfpShareSpec():null},
  bracketology:{title:'Bracketology',chip:'forecast',bars:()=>window.MatchdayBracketology?.shareSpec?.()||null},
  matchup:{title:'Matchup',chip:'forecast',card:()=>typeof matchupShareSpec==='function'?matchupShareSpec():null},
};
let RS_SHARE_STATE=null;

function rsShareBtn(kind,data){
  const extra=Object.entries(data||{}).map(([k,v])=>` data-${k}="${esc(v)}"`).join('');
  return `<button type="button" class="rsShareBtn" data-share="${esc(kind)}"${extra} aria-haspopup="dialog" onclick="rsShareOpen(this)">`
    +`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 13v7h14v-7"/></svg>Share</button>`;
}

function rsShareCss(name){return getComputedStyle(document.documentElement).getPropertyValue(name).trim()}
function rsShareDate(){return new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
// The viewer's own calendar day, matching the date printed on the card.
function rsShareDay(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function rsShareSlug(t){return String(t).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
function rsShareSport(){return currentSportKey()==='ncaam'?"Men's college basketball":'College football'}

/* Logos load once per file and are reused across cards. A school with no
   usable mark resolves to null and is drawn as a monogram, as on the page. */
function rsShareLogo(files){
  const list=files.filter(Boolean);if(!list.length)return Promise.resolve(null);
  const key=list.join('|');
  if(!RS_SHARE_LOGOS.has(key))RS_SHARE_LOGOS.set(key,new Promise(done=>{
    const next=i=>{
      if(i>=list.length)return done(null);
      const img=new Image();
      img.onload=()=>img.decode?img.decode().then(()=>done(img),()=>done(img)):done(img);
      img.onerror=()=>next(i+1);
      img.src='team-logos/'+list[i];
    };
    next(0);
  }));
  return RS_SHARE_LOGOS.get(key);
}
function rsShareTeamLogo(name){return rsShareLogo(typeof teamLogoCandidates==='function'?teamLogoCandidates(name):[])}

// The site's own logo (the app icon), loaded once before the first card is
// drawn. Same origin, so the canvas stays exportable.
let RS_SHARE_MARK=null,RS_SHARE_MARK_IMG=null;
function rsShareMark(){
  if(!RS_SHARE_MARK)RS_SHARE_MARK=new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src='icon-512.png?v=4'});
  return RS_SHARE_MARK;
}
async function rsShareFonts(){
  RS_SHARE_MARK_IMG=await rsShareMark();
  if(!document.fonts?.load)return;
  const d=rsShareCss('--display'),m=rsShareCss('--mono'),s=rsShareCss('--sans');
  await Promise.all([`700 40px ${d}`,`600 14px ${m}`,`700 14px ${m}`,`400 14px ${m}`,`500 14px ${s}`].map(f=>document.fonts.load(f).catch(()=>null)));
}

function rsShareText(ctx,text,x,y,{font,color,align='left',spacing=0,base='alphabetic'}){
  ctx.font=font;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline=base;
  if('letterSpacing' in ctx)ctx.letterSpacing=spacing+'px';
  ctx.fillText(text,x,y);
  const w=ctx.measureText(text).width;
  if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  return w;
}
function rsShareFit(ctx,text,font,max){
  ctx.font=font;if(ctx.measureText(text).width<=max)return text;
  let t=text;while(t.length>1&&ctx.measureText(t+'…').width>max)t=t.slice(0,-1);
  return t+'…';
}
function rsShareMonogram(ctx,name,x,y,s){
  const tc=typeof teamColors==='function'?teamColors(name):null;
  ctx.fillStyle=tc?tc.bg:(rsShareCss('--panel2')||'#172030');
  ctx.beginPath();ctx.arc(x+s/2,y+s/2,s/2,0,Math.PI*2);ctx.fill();
  if(tc&&tc.ring&&tc.ring[0]==='#'){ctx.strokeStyle=tc.ring;ctx.lineWidth=Math.max(1.5,s*.05);ctx.beginPath();ctx.arc(x+s/2,y+s/2,s/2-ctx.lineWidth/2,0,Math.PI*2);ctx.stroke()}
  const letters=typeof teamLetters==='function'?teamLetters(name):(String(name||'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?');
  const px=Math.round(s*(letters.length>3?.3:.38));
  rsShareText(ctx,letters,x+s/2,y+s/2+px*.365,{font:`700 ${px}px ${rsShareCss('--mono')}`,color:tc?tc.fg:rsShareCss('--muted'),align:'center',base:'alphabetic'});
}

/* The frame every card shares: mark and name, badge, title, subtitle, and a
   footer with the legend, the address and the date. The independence line and
   the bracket cards' "Projection" legend were dropped as repetitive (owner,
   2026-12-12): the titles already say "Projected".
   Returns the box left for the chart. */
function rsShareFrame(ctx,W,H,{title,chip,sub,legend}){
  const C={bg:rsShareCss('--bg'),text:rsShareCss('--text'),muted:rsShareCss('--muted'),faint:rsShareCss('--faint'),
    line:rsShareCss('--line'),signal:rsShareCss('--signal'),brand:rsShareCss('--brand')};
  const D=rsShareCss('--display'),M=rsShareCss('--mono'),pad=Math.round(W*.04);
  // Frame type grows with the card: a tall card is read on a phone held
  // upright, where 13px reads as a smudge.
  const k=H>W*1.5?1.45:H>W?1.3:1.15,z=n=>Math.round(n*k);
  // The header and footer grow further on a tall card: Story is read full
  // screen on a phone, where the frame type sat small above a big scoreboard.
  const kh=H>W*1.5?1.85:H>W?1.5:1.15,zh=n=>Math.round(n*kh),kf=H>W*1.5?1.6:H>W?1.35:1.15,zf=n=>Math.round(n*kf);
  ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);
  // The site's logo (the app icon); the bare M only if the icon failed to load.
  const LS=zh(32),tx=pad+LS+zh(12);
  if(RS_SHARE_MARK_IMG)ctx.drawImage(RS_SHARE_MARK_IMG,pad,pad-zh(6),LS,LS);
  else{ctx.save();ctx.translate(pad,pad);ctx.scale(20/182,20/182);ctx.fillStyle=C.brand;
    ctx.fill(new Path2D('M0 0 94 79 188 0v146l-39 36V86l-55 45-55-45v96L0 146Z'));ctx.restore()}
  rsShareText(ctx,'MATCHDAY TERMINAL',tx,pad+zh(16),{font:`700 ${zh(15)}px ${M}`,color:C.text,spacing:1.5});
  ctx.font=`700 ${zh(15)}px ${M}`;
  rsShareText(ctx,rsShareSport().toUpperCase(),tx+ctx.measureText('MATCHDAY TERMINAL').width+zh(36),pad+zh(16),{font:`600 ${zh(13)}px ${M}`,color:C.muted,spacing:1.2});
  // Badge, as on the page: a coloured dot and the kind in capitals.
  const chips={forecast:['Forecast',C.signal],current:['Season','#6cb6ff'],season:['Season to date','#6cb6ff'],blend:['Rating','#e0b44c'],live:['Live',C.signal],graded:['Graded',C.text]};
  const [label,col]=chips[chip]||['',C.muted];
  if(label){
    ctx.font=`700 ${zh(13)}px ${M}`;if('letterSpacing' in ctx)ctx.letterSpacing='1.3px';
    const tw=ctx.measureText(label.toUpperCase()).width;if('letterSpacing' in ctx)ctx.letterSpacing='0px';
    const cw=tw+zh(34),cx=W-pad-cw,cy=pad-zh(2),ch=zh(24);
    ctx.strokeStyle=col+'66';ctx.lineWidth=1;ctx.strokeRect(cx+.5,cy+.5,cw,ch);
    ctx.fillStyle=col;ctx.beginPath();ctx.arc(cx+zh(13),cy+ch/2,zh(3.5),0,Math.PI*2);ctx.fill();
    rsShareText(ctx,label.toUpperCase(),cx+zh(23),cy+ch/2+zh(5),{font:`700 ${zh(13)}px ${M}`,color:col,spacing:1.3});
  }
  const tFont=`700 ${zh(W>1100?46:42)}px ${D}`,sFont=`500 ${zh(17)}px ${M}`;
  let tf=tFont;for(let sz=zh(W>1100?46:42);sz>zh(30);sz--){tf=`700 ${sz}px ${D}`;ctx.font=tf;if(ctx.measureText(title).width<=W-2*pad)break}
  rsShareText(ctx,rsShareFit(ctx,title,tf,W-2*pad),pad,pad+zh(78),{font:tf,color:C.text,spacing:.5});
  if(sub)rsShareText(ctx,rsShareFit(ctx,sub,sFont,W-2*pad),pad,pad+zh(110),{font:sFont,color:C.muted});
  // Footer.
  const fy=H-pad;
  ctx.fillStyle=C.line;ctx.fillRect(pad,fy-zf(42),W-2*pad,1);
  const right=`${RS_SHARE_SITE} · ${rsShareDate()}`,fF=`700 ${zf(15)}px ${M}`;
  ctx.font=fF;const rw=ctx.measureText(right).width;
  rsShareText(ctx,RS_SHARE_SITE,W-pad-rw,fy-zf(9),{font:fF,color:C.signal});
  rsShareText(ctx,` · ${rsShareDate()}`,W-pad,fy-zf(9),{font:fF,color:C.muted,align:'right'});
  // On a tall card the legend gets its own line above the rule; beside the
  // address it would be cut short.
  const own=H>W,ly=own?fy-zf(42)-zf(16):fy-zf(9);
  let lx=pad;
  (legend||[]).forEach(item=>{
    if(item.dot){
      ctx.beginPath();ctx.arc(lx+5,ly-zf(5),4.5,0,Math.PI*2);
      if(item.ring){ctx.strokeStyle=item.dot;ctx.lineWidth=1.4;ctx.stroke()}else{ctx.fillStyle=item.dot;ctx.fill()}
      lx+=16;
    }
    if(item.zone){ctx.fillStyle='rgba(180,214,44,.18)';ctx.fillRect(lx,ly-11,14,12);ctx.strokeStyle=C.signal;ctx.setLineDash([3,2]);ctx.strokeRect(lx+.5,ly-10.5,13,11);ctx.setLineDash([]);lx+=20}
    const font=`500 ${zf(H>W*1.5?16:13)}px ${M}`;
    const t=rsShareFit(ctx,item.text,font,Math.max(40,(own?W-pad:W-pad-rw-40)-lx));
    lx+=rsShareText(ctx,t,lx,ly,{font,color:C.faint})+22;
  });
  const top=pad+zh(sub?130:100);
  return {x:pad,y:top,w:W-2*pad,h:H-pad-zf(own&&legend?.length?84:58)-top,C};
}

/* Scatter charts: draw the chart with the page's own function at the card's
   shape, put it in the page (hidden) so the stylesheet applies, then paint
   each element with its computed style. */
function rsShareScatterSpec(kind,block){
  const c=RS_ZOOM_CHARTS[kind]?.();if(!c)return null;
  const key=block?.dataset.zoom||'all';
  c.allLogos=block?.dataset.allLogos==='1';
  return {c,key};
}
async function rsSharePaintScatter(ctx,box,spec,block){
  // Drawn smaller and scaled up, so ticks and logos read on a phone-sized post.
  // Story (9:16) scales 2.3x: at 1.35 its ticks were ~13px on a 1080px image.
  const {c,key}=spec,k=box.h>box.w*1.3?2.3:box.w>1000?1.5:1.35;
  const W=Math.round(box.w/k),H=Math.round(box.h/k);
  const shown=key==='all'?null:rsShareZoomTeams(c,key).shown;
  const chart=shown?{...c,zoomSet:()=>shown,allLogos:true}:c;
  const svgHtml=rsZoomDraw(chart,key,W,H,56,16,key==='all'?30:16,44,'rsWide');
  const host=document.createElement('div');
  host.className='rsZoomBlock'; // the stylesheet colors the chart through this class
  host.setAttribute('aria-hidden','true');
  host.style.cssText=`position:fixed;left:-20000px;top:0;width:${W}px;visibility:hidden;pointer-events:none`;
  host.innerHTML=svgHtml;
  (block||document.querySelector('#view-news')||document.body).appendChild(host);
  try{
    const svg=host.querySelector('svg');
    const els=[...svg.children];
    // Logos first, all at once.
    const imgs=new Map();
    await Promise.all(els.filter(e=>e.tagName.toLowerCase()==='image').map(async e=>{
      const first=String(e.getAttribute('href')||'').replace(/^team-logos\//,'');
      const rest=String(e.dataset.fb||'').split('|');
      imgs.set(e,await rsShareLogo([first,...rest]));
    }));
    ctx.save();ctx.translate(box.x,box.y);ctx.scale(k,k);
    const num=v=>parseFloat(v)||0,attr=(e,n)=>num(e.getAttribute(n));
    for(const e of els){
      const tag=e.tagName.toLowerCase(),s=getComputedStyle(e),cls=e.getAttribute('class')||'';
      if(cls.includes('rsZHit')||tag==='title')continue;
      // A zoomed card shows teams as logos only: the gray dots for teams past
      // the logo cut read as stray marks once the image leaves the page.
      if(key!=='all'&&tag==='circle')continue;
      const op=s.opacity===''?1:num(s.opacity);
      const fill=s.fill&&s.fill!=='none'&&!/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(s.fill)?s.fill:null;
      const stroke=s.stroke&&s.stroke!=='none'?s.stroke:null;
      const dash=s.strokeDasharray&&s.strokeDasharray!=='none'?s.strokeDasharray.split(/[\s,]+/).map(num):[];
      ctx.globalAlpha=op;
      if(tag==='line'){
        if(!stroke)continue;
        ctx.strokeStyle=stroke;ctx.lineWidth=num(s.strokeWidth)||1;ctx.setLineDash(dash);
        ctx.beginPath();ctx.moveTo(attr(e,'x1'),attr(e,'y1'));ctx.lineTo(attr(e,'x2'),attr(e,'y2'));ctx.stroke();ctx.setLineDash([]);
      }else if(tag==='rect'){
        if(fill){ctx.globalAlpha=op*(s.fillOpacity===''?1:num(s.fillOpacity));ctx.fillStyle=fill;ctx.fillRect(attr(e,'x'),attr(e,'y'),attr(e,'width'),attr(e,'height'))}
      }else if(tag==='circle'){
        ctx.beginPath();ctx.arc(attr(e,'cx'),attr(e,'cy'),attr(e,'r'),0,Math.PI*2);
        if(fill){ctx.globalAlpha=op*(s.fillOpacity===''?1:num(s.fillOpacity));ctx.fillStyle=fill;ctx.fill()}
        if(stroke&&num(s.strokeWidth)>0){ctx.globalAlpha=op;ctx.strokeStyle=stroke;ctx.lineWidth=num(s.strokeWidth);ctx.stroke()}
      }else if(tag==='image'){
        const img=imgs.get(e),x=attr(e,'x'),y=attr(e,'y'),w=attr(e,'width'),h=attr(e,'height');
        if(img)ctx.drawImage(img,x,y,w,h);
        else rsShareMonogram(ctx,e.nextElementSibling?.dataset.team||'',x,y,w);
      }else if(tag==='text'){
        let t=e.textContent||'';if(s.textTransform==='uppercase')t=t.toUpperCase();
        const anchor=e.getAttribute('text-anchor')||s.textAnchor||'start';
        const font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        const tr=(e.getAttribute('transform')||'').match(/rotate\(([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\)/);
        ctx.save();
        if(tr){ctx.translate(num(tr[2]),num(tr[3]));ctx.rotate(num(tr[1])*Math.PI/180);ctx.translate(-num(tr[2]),-num(tr[3]))}
        rsShareText(ctx,t,attr(e,'x'),attr(e,'y'),{font,color:fill||rsShareCss('--faint'),align:anchor==='middle'?'center':anchor==='end'?'right':'left',spacing:s.letterSpacing==='normal'?0:num(s.letterSpacing)});
        ctx.restore();
      }
    }
    ctx.restore();ctx.globalAlpha=1;
  }finally{host.remove()}
}
/* A zoomed card shows every team as a logo and nothing else. Past 40 teams
   the page keeps logos for the 40 best-rated and dots for the rest; the card
   leaves the rest out, says so in its subtitle, and fits its axes to the
   teams it shows, so no half of the chart is left empty. */
function rsShareZoomTeams(c,key){
  const set=c.zoomSet?c.zoomSet(key):c.pts.filter(p=>{const hi=p.y>=c.my,r=p.x>=c.mx;return key==='e'?hi&&r:key==='s'?hi&&!r:key==='t'?!hi&&r:!hi&&!r});
  const rank=p=>Number(p.row?.rank)||999,cut=set.length>40&&!c.allLogos?set.map(rank).sort((a,b)=>a-b)[39]:Infinity;
  return {set,shown:set.filter(p=>rank(p)<=cut)};
}
function rsShareScatterText(kind,spec){
  const {c,key}=spec;
  const Z=key==='all'?null:rsShareZoomTeams(c,key);
  const zoomN=Z?Z.set.length:0,shown=Z?Z.shown.length:0;
  const base={rating:`${c.pts.length} teams · power rating against strength of schedule`,
    efficiency:`${c.pts.length} FBS offenses · opponent-adjusted`,
    contender:`${c.pts.length} teams · rating against road form`,
    luckChart:`${c.pts.length} teams · wins above or below what points scored and allowed give`}[kind];
  const sub=key==='all'?base:shown<zoomN?`${c.groups[key]} · top ${shown} of ${zoomN} teams by power rating`:`${c.groups[key]} · ${zoomN} teams`;
  if(key!=='all')return {sub,legend:kind==='contender'?[{zone:true,text:'Top 5% in rating and road form'}]:[{text:'Zoomed into one corner of the chart'}]};
  const football=currentSportKey()!=='ncaam';
  const legend=kind==='contender'?[{zone:true,text:'Top 5% in rating and road form'},{text:c.allLogos?'Logos: every team':'Logos: zone and top 10'}]
    :[...(football?[{dot:rsShareCss('--muted'),text:'Power Four'},{dot:rsShareCss('--faint'),ring:true,text:'Group of Five'}]:[]),
      {text:key==='all'?`${c.allLogos?'Logos: every team':'Logos: top 10'} · ${kind==='luckChart'?'flat line is zero luck':'lines are medians'}`:'Zoomed into one corner of the chart'}];
  return {sub,legend};
}

/* Bar cards: two short ranked lists with a bar per row. Side by side on the
   wide card, stacked on the tall ones. */
function rsShareDefenceBars(){
  const D=typeof rsDefenceData==='function'?rsDefenceData():null;if(!D)return null;
  const s=D.rows.slice().sort((a,b)=>b.stop-a.stop||a.v-b.v),k=D.k;
  const row=good=>r=>({name:r.name,frac:r.stop,good,value:Math.round(r.stop*100)+'%',meta:`${rsSigned(r.v,2)} pts a play`});
  return {title:'Plays stopped',sub:`Share of plays the defense keeps short of success · opponent-adjusted · ${s.length} teams`,
    lists:[{label:`Most ${k}`,rows:s.slice(0,k).map(row(true))},{label:`Fewest ${k}`,rows:s.slice(-k).reverse().map(row(false))}]};
}
function rsShareHeatBars(){
  const D=typeof rsHeatData==='function'?rsHeatData():null;if(!D)return null;
  const n=RS_HEAT.show,hot=D.teams.slice(0,n),cold=D.teams.slice(-n).reverse();
  const max=Math.max(...hot.concat(cold).map(t=>Math.abs(t.heat)))||1;
  const row=t=>({name:t.name,frac:Math.abs(t.heat)/max,good:t.heat>0,value:rsSigned(t.heat,1),meta:`${t.form} last ${RS_HEAT.games}`});
  return {sub:`Last ${RS_HEAT.games} games against the team's own rating · ${D.teams.length} teams`,
    lists:[{label:'Running hot',rows:hot.map(row)},{label:'Running cold',rows:cold.map(row)}],
    legend:[{text:'Points per 100 possessions above or below rating, opponent-adjusted'}]};
}
/* Two halves of one ranked list, 1-5 and 6-10, so a wide card fills both
   columns instead of leaving one empty. */
function rsShareHalves(rows,label){
  const half=Math.ceil(rows.length/2);
  return [{label:`${label} 1–${half}`,rows:rows.slice(0,half)},{label:`${half+1}–${rows.length}`,rows:rows.slice(half)}];
}
function rsShareMoversBars(){
  const M=typeof rsMoversData==='function'?rsMoversData():null;if(!M)return null;
  const up=M.up(5),down=M.down(5),f=M.field;
  if(!up.length&&!down.length)return null;
  const max=Math.max(...up.concat(down).map(r=>Math.abs(Number(r[f]))))||1;
  const row=(r,good)=>({name:r.name,frac:Math.abs(Number(r[f]))/max,good,value:`${good?'↑':'↓'}${Math.abs(Number(r[f]))}`,meta:`PR #${r.rank}`});
  const R=M.riser,from=R.preseason_rank!=null?` #${R.preseason_rank} → #${R.rank}`:` up ${Number(R.movement_since_preseason)}`;
  return {sub:`Power rating places gained and lost · ${M.period.toLowerCase()}`,
    lists:[{label:`${M.period} · up`,rows:up.map(r=>row(r,true))},{label:`${M.period} · down`,rows:down.map(r=>row(r,false))}].filter(l=>l.rows.length),
    legend:[{text:`Biggest since the preseason: ${rsShortName(R.name)}${from}`}]};
}
function rsShareSchedulesBars(){
  const D=typeof rsSchedulesData==='function'?rsSchedulesData():null;if(!D)return null;
  const top=D.top.slice(0,10);if(top.length<4)return null;
  const all=D.rows.map(r=>Number(r.sos)),lo=Math.min(...all),hi=Math.max(...all);
  const rows=top.map((r,i)=>({name:r.name,rank:i+1,frac:(Number(r.sos)-lo)/((hi-lo)||1),good:true,
    value:Number(r.sos).toFixed(2),meta:`PR #${r.rank}`}));
  return {chip:'blend',
    sub:`Average rating of the teams they played · ${D.top.length} teams`,
    lists:rsShareHalves(rows,'Toughest'),legend:[{text:'Higher = tougher opponents'}]};
}
function rsShareConferenceBars(){
  const D=typeof rsConferencesData==='function'?rsConferencesData():null;if(!D)return null;
  const {confs,parity}=D,top=confs.slice(0,10),conf=n=>n.replace(/ Conference$/,'');
  const all=confs.map(c=>c.mean),lo=Math.min(...all),hi=Math.max(...all);
  const rows=top.map((c,i)=>({name:c.name,label:conf(c.name),rank:i+1,frac:(c.mean-lo)/((hi-lo)||1),good:c.mean>=0,
    value:rsSigned(c.mean,1),meta:`${c.n} teams`}));
  return {plain:true,sub:`Average team power rating · ${confs.length} conferences`,
    lists:rsShareHalves(rows,'Strongest'),
    legend:parity.length?[{text:`Most balanced: ${conf(parity[0].name)} · widest spread: ${conf(parity[parity.length-1].name)}`}]:[]};
}
function rsShareResumeBars(kind){
  const D=typeof rsResumeData==='function'?rsResumeData():null;if(!D)return null;
  const pool=rsResumePool(D),signed=(v,d)=>rsSigned(v,d);
  if(kind==='luck'){
    const s=pool.slice().sort((a,b)=>b.luck-a.luck),best=s.slice(0,5),worst=s.slice(-5).reverse();
    if(s.length<10)return null;
    const max=Math.max(...best.concat(worst).map(r=>Math.abs(r.luck)),.1);
    const row=r=>({name:r.name,frac:Math.abs(r.luck)/max,good:r.luck>=0,value:signed(r.luck,1),meta:r.record});
    return {sub:'Wins above or below what points scored and allowed would give',
      lists:[{label:'Luckiest 5',rows:best.map(row)},{label:'Unluckiest 5',rows:worst.map(row)}],legend:[{text:`Record shown beside each team · ${D.hoops?'power top 100':'FBS'}`}]};
  }
  if(kind==='close'){
    const s=pool.filter(r=>r.cw+r.cl>0),net=r=>r.cw-r.cl;if(s.length<10)return null;
    const best=s.slice().sort((a,b)=>net(b)-net(a)||b.cw-a.cw).slice(0,5),worst=s.slice().sort((a,b)=>net(a)-net(b)||b.cl-a.cl).slice(0,5);
    const row=r=>({name:r.name,frac:r.cw/(r.cw+r.cl),good:r.cw>=r.cl,value:`${r.cw}-${r.cl}`,meta:r.record});
    return {sub:`Record in games decided by ${D.close} or fewer`,
      lists:[{label:'Best finishers',rows:best.map(row)},{label:'Worst finishers',rows:worst.map(row)}],legend:[{text:'Overall record shown beside each team'}]};
  }
  if(kind==='quality'){
    const L=D.tierLabels,s=D.teams.filter(r=>r.rank<=25).sort((a,b)=>b.tiers[0][0]-a.tiers[0][0]||(b.tiers[0][0]+b.tiers[1][0])-(a.tiers[0][0]+a.tiers[1][0])||a.rank-b.rank).slice(0,10);
    if(s.length<4)return null;
    const max=Math.max(...s.map(r=>r.tiers[0][0]+r.tiers[1][0]),1);
    const rows=s.map((r,i)=>({name:r.name,rank:i+1,frac:(r.tiers[0][0]+r.tiers[1][0])/max,good:true,
      value:`${r.tiers[0][0]}-${r.tiers[0][1]}`,meta:`${L[1]}: ${r.tiers[1][0]}-${r.tiers[1][1]}`}));
    return {sub:`Record against the power rating's ${L[0].toLowerCase()} · power top 25`,lists:rsShareHalves(rows,`Most ${L[0].toLowerCase()} wins`),legend:[{text:`Value: record vs ${L[0].toLowerCase()} · right: vs ${L[1]}`}]};
  }
  if(kind==='consistency'){
    const s=D.teams.filter(r=>r.rank<=40&&r.swing!=null).sort((a,b)=>a.swing-b.swing);if(s.length<10)return null;
    const max=Math.max(...s.map(r=>r.swing));
    const row=(r,good)=>({name:r.name,frac:r.swing/max,good,value:'±'+r.swing.toFixed(1),meta:`PR #${r.rank}`});
    return {sub:'Typical miss, in points, between a result and what the ratings expected · power top 40',
      lists:[{label:'Steadiest 5',rows:s.slice(0,5).map(r=>row(r,true))},{label:'Wildest 5',rows:s.slice(-5).reverse().map(r=>row(r,false))}]};
  }
  if(kind==='poll'){
    const g=D.gaps;if(g.length<10)return null;
    const hi=g.slice().sort((a,b)=>b.gap-a.gap).filter(r=>r.gap>0).slice(0,5),lo=g.slice().sort((a,b)=>a.gap-b.gap).filter(r=>r.gap<0).slice(0,5);
    const max=Math.max(...g.map(r=>Math.abs(r.gap)),1);
    const row=r=>({name:r.name,frac:Math.abs(r.gap)/max,good:r.gap>0,value:(r.gap>0?'+':'−')+Math.abs(r.gap),meta:`AP ${r.ap} · PR ${r.pr}`});
    return {sub:'AP rank against power rating rank · AP top 25',
      lists:[{label:'Voters rate higher',rows:hi.map(row)},{label:'Voters rate lower',rows:lo.map(row)}].filter(l=>l.rows.length)};
  }
  return null;
}
function rsShareNetEffBars(){
  const teams=typeof rsBasketballTeams==='function'?rsBasketballTeams().filter(t=>t.adj_o!=null&&t.adj_d!=null):[];if(teams.length<10)return null;
  const net=t=>t.adj_o-t.adj_d;
  const sorted=teams.slice().sort((a,b)=>net(b)-net(a)),best=sorted.slice(0,5),worst=sorted.slice(-5).reverse();
  const max=Math.max(...best.concat(worst).map(t=>Math.abs(net(t))))||1;
  const row=t=>({name:t.name,frac:Math.abs(net(t))/max,good:net(t)>0,value:rsSigned(net(t),1),meta:`${t.games} game${t.games===1?'':'s'}`});
  return {sub:`Net points per 100 possessions · ${teams.length} teams`,
    lists:[{label:'Best 5',rows:best.map(row)},{label:'Worst 5',rows:worst.map(row)}],
    legend:[{text:'Division I teams, games this season'}]};
}
/* TikTok / Story (9:16) list cards, 1206G. The owner found the Story cards
   too small to read and gappy: they used the Portrait sizes (13-22px type on
   a 1080px image, ~5pt on a phone) and stopped ~130px above the footer.
   Here rows always fill the height. With room (10-12 rows) each row is two
   lines: a big name and value, then the bar with its detail; longer lists
   (Heat index, Defense) keep one line at larger sizes. */
async function rsSharePaintStoryBars(ctx,box,spec){
  const {C}=box,M=rsShareCss('--mono'),Sx=rsShareCss('--display');
  const win=rsShareCss('--win'),loss=rsShareCss('--loss'),track=rsShareCss('--bg2');
  const lists=spec.lists.filter(l=>l.rows.length),plain=!!spec.plain;
  const total=lists.reduce((a,l)=>a+l.rows.length,0),headH=56,gapH=18;
  const rowH=Math.min(190,(box.h-lists.length*headH-(lists.length-1)*gapH)/total);
  const two=rowH>=104,colW=box.w;
  const logos=plain?[]:await Promise.all(lists.flatMap(l=>l.rows).map(r=>rsShareTeamLogo(r.name)));
  const rankF=`600 ${two?28:22}px ${M}`,rankW=two?52:42;
  const valF=`700 ${Math.round(two?Math.min(52,rowH*.33):Math.min(32,rowH*.42))}px ${M}`;
  const metaF=`500 ${two?28:25}px ${M}`;
  const width=(t,f)=>{ctx.font=f;if('letterSpacing' in ctx)ctx.letterSpacing='0px';return ctx.measureText(t).width};
  const all=lists.flatMap(l=>l.rows);
  const valueW=Math.max(...all.map(r=>width(r.value,valF)))+(two?28:22);
  const metaW=Math.max(...all.map(r=>width(r.meta||'',metaF)))+(two?24:20);
  let li=0,y=box.y;
  lists.forEach((list,i)=>{
    const x=box.x;
    if(i)y+=gapH;
    rsShareText(ctx,list.label.toUpperCase(),x,y+32,{font:`700 26px ${M}`,color:C.signal,spacing:1.6});
    y+=headH;
    const logoS=plain?0:Math.round(two?Math.min(88,rowH*.58):Math.min(58,rowH-12));
    const nameX=x+rankW+(plain?0:logoS+18);
    list.rows.forEach((r,j)=>{
      const top=y+j*rowH,cy=top+rowH/2,logo=logos[li++],col=r.good?win:loss;
      rsShareText(ctx,String(r.rank??j+1),x,cy+9,{font:rankF,color:C.faint});
      if(!plain){if(logo)ctx.drawImage(logo,x+rankW,cy-logoS/2,logoS,logoS);else rsShareMonogram(ctx,r.name,x+rankW,cy-logoS/2,logoS)}
      const name=r.label??rsShortName(r.name);
      if(two){
        // Line 1: name and value. Line 2: the bar, then the detail.
        const nf=`700 ${Math.round(Math.min(60,rowH*.37))}px ${Sx}`,base=cy-rowH*.05;
        rsShareText(ctx,rsShareFit(ctx,name,nf,colW-(nameX-x)-valueW),nameX,base,{font:nf,color:C.text});
        rsShareText(ctx,r.value,x+colW,base,{font:valF,color:col,align:'right'});
        const by=cy+rowH*.2,bw=colW-(nameX-x)-metaW;
        ctx.fillStyle=track;ctx.beginPath();ctx.roundRect(nameX,by-8,bw,16,8);ctx.fill();
        ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(nameX,by-8,Math.max(10,bw*r.frac),16,8);ctx.fill();
        if(r.meta)rsShareText(ctx,r.meta,x+colW,by+10,{font:metaF,color:C.muted,align:'right'});
      }else{
        const nf=`700 ${Math.round(Math.min(42,rowH*.56))}px ${Sx}`,nameW=colW*.36;
        const barX=nameX+nameW,barW=colW-(barX-x)-valueW-metaW;
        rsShareText(ctx,rsShareFit(ctx,name,nf,nameW-12),nameX,cy+13,{font:nf,color:C.text});
        ctx.fillStyle=track;ctx.beginPath();ctx.roundRect(barX,cy-7,barW,14,7);ctx.fill();
        ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(barX,cy-7,Math.max(8,barW*r.frac),14,7);ctx.fill();
        rsShareText(ctx,r.value,barX+barW+valueW-12,cy+11,{font:valF,color:col,align:'right'});
        if(r.meta)rsShareText(ctx,r.meta,x+colW,cy+9,{font:metaF,color:C.muted,align:'right'});
      }
      if(j<list.rows.length-1){ctx.fillStyle=C.line;ctx.fillRect(x,top+rowH,colW,1)}
    });
    y+=list.rows.length*rowH;
  });
}
async function rsSharePaintBars(ctx,box,spec){
  if(box.h>box.w*1.3)return rsSharePaintStoryBars(ctx,box,spec);
  const {C}=box,M=rsShareCss('--mono'),Sx=rsShareCss('--display');
  const win=rsShareCss('--win'),loss=rsShareCss('--loss'),track=rsShareCss('--bg2');
  const side=box.w>1000&&box.h<box.w*.6&&spec.lists.length>1;
  const colW=side?(box.w-48)/2:box.w;
  const rowsPer=Math.max(...spec.lists.map(l=>l.rows.length));
  const headH=30,blocks=side?1:spec.lists.length;
  // A tall card (portrait, story) lets rows grow to fill it instead of
  // leaving the lower half empty; the type and logos scale with the row.
  // A portrait card with ten rows or fewer (five-a-side lists) sizes like a
  // tall one too; capped at 64px its rows stopped halfway down the card.
  // Longer lists (Heat index, Defense, the playoff field) are unchanged.
  const tall=box.h>box.w*1.05||(box.h>box.w*.9&&spec.lists.reduce((a,l)=>a+l.rows.length,0)<=10);
  // A short list (the six-a-side playoff field) grows its rows on a wide card
  // too, rather than stopping at 46px and leaving a band under the last row.
  const rowH=Math.min(tall?132:64,(box.h-blocks*headH-(blocks-1)*14)/(side?rowsPer:spec.lists.reduce((a,l)=>a+l.rows.length,0)));
  // plain: rows that are not teams (conferences) get no logo column.
  const plain=!!spec.plain;
  const logos=plain?[]:await Promise.all(spec.lists.flatMap(l=>l.rows).map(r=>rsShareTeamLogo(r.name)));
  let li=0;
  spec.lists.forEach((list,i)=>{
    const x=box.x+(side?i*(colW+48):0);
    let y=box.y+(side?0:spec.lists.slice(0,i).reduce((a,l)=>a+headH+14+l.rows.length*rowH,0));
    rsShareText(ctx,list.label.toUpperCase(),x,y+16,{font:`700 13px ${M}`,color:C.signal,spacing:1.3});
    y+=headH;
    const logoS=plain?0:Math.min(tall?48:rowH>50?36:28,rowH-8),nameX=x+30+(plain?0:logoS+10),nameW=colW*(plain||side?.38:.34),valueW=tall?110:side?72:86;
    // The note at the end of a row gets the room it needs; the bar gives way.
    ctx.font=`500 ${tall?17:13}px ${M}`;
    const noteW=Math.max(...list.rows.map(r=>ctx.measureText(r.meta||'').width)),metaW=Math.max(side?92:tall?190:150,Math.ceil(noteW)+14);
    const barX=nameX+6+nameW,barW=colW-(barX-x)-valueW-metaW-12;
    list.rows.forEach((r,j)=>{
      const cy=y+j*rowH+rowH/2,logo=logos[li++];
      rsShareText(ctx,String(r.rank??j+1),x,cy+5,{font:`600 14px ${M}`,color:C.faint});
      if(!plain){if(logo)ctx.drawImage(logo,x+30,cy-logoS/2,logoS,logoS);else rsShareMonogram(ctx,r.name,x+30,cy-logoS/2,logoS)}
      const nf=`700 ${Math.round(Math.min(tall?36:rowH>50?28:24,rowH*.55))}px ${Sx}`;
      rsShareText(ctx,rsShareFit(ctx,r.label??rsShortName(r.name),nf,nameW-8),nameX,cy+7,{font:nf,color:C.text});
      ctx.fillStyle=track;ctx.beginPath();ctx.roundRect(barX,cy-5,barW,10,5);ctx.fill();
      ctx.fillStyle=r.good?win:loss;ctx.beginPath();ctx.roundRect(barX,cy-5,Math.max(6,barW*r.frac),10,5);ctx.fill();
      rsShareText(ctx,r.value,barX+barW+12+valueW-8,cy+6,{font:`700 ${tall?22:16}px ${M}`,color:r.good?win:loss,align:'right'});
      rsShareText(ctx,r.meta,x+colW,cy+5,{font:`500 ${tall?17:13}px ${M}`,color:C.muted,align:'right'});
      if(j<list.rows.length-1){ctx.fillStyle=C.line;ctx.fillRect(x,y+(j+1)*rowH,colW,1)}
    });
  });
}

/* One game, drawn as a scoreboard: the two teams face each other across the
   top with the projected score between them, and the win chances sit at the
   two ends of one thick bar below, as in the game window. A tall card stacks
   the same three parts and spreads them over the height. The favourite's
   number and its side of the bar are lime. */
async function rsSharePaintGame(ctx,box,spec){
  const {C}=box,M=rsShareCss('--mono'),D=rsShareCss('--display'),track=rsShareCss('--bg2');
  const [lh,la]=await Promise.all([rsShareTeamLogo(spec.home.name),rsShareTeamLogo(spec.away.name)]);
  const lead=spec.home.pct===spec.away.pct?'':spec.home.pct>spec.away.pct?'home':'away';
  const pct=v=>`${Number(v).toFixed(1)}%`;
  const colour=side=>lead===side?C.signal:C.text;
  const logo=(img,name,x,y,s)=>{if(img)ctx.drawImage(img,x,y,s,s);else rsShareMonogram(ctx,name,x,y,s)};
  // A name steps its size down to fit its room before it is ever cut short.
  const fitName=(name,size,room)=>{let sz=size;const nm=rsShortName(name);
    while(sz>Math.round(size*.6)){ctx.font=`700 ${sz}px ${D}`;if(ctx.measureText(nm).width<=room)break;sz--}
    const f=`700 ${sz}px ${D}`;return [rsShareFit(ctx,nm,f,room),f]};
  const h=spec.home.pts,a=spec.away.pts,hasScore=h!=null&&a!=null;
  // The projected score, centred on cx with its baseline at y.
  const score=(cx,y,f)=>{
    const sf=`700 ${f}px ${D}`;ctx.font=sf;const dw=ctx.measureText('–').width/2+f*.3;
    rsShareText(ctx,'–',cx,y,{font:sf,color:C.faint,align:'center'});
    rsShareText(ctx,String(h),cx-dw,y,{font:sf,color:colour('home'),align:'right'});
    rsShareText(ctx,String(a),cx+dw,y,{font:sf,color:colour('away'),align:'left'});
    ctx.font=sf;return dw+Math.max(ctx.measureText(String(h)).width,ctx.measureText(String(a)).width);
  };
  // Win chance: the two numbers at the ends, the label between, the bar under.
  const chance=(x,y,w,pf,barH,lf)=>{
    // The two numbers step down until the label fits between them.
    ctx.font=`700 ${lf}px ${M}`;const lw=ctx.measureText('WIN CHANCE').width+lf*1.4*10/10+48;
    for(;pf>lf;pf--){ctx.font=`700 ${pf}px ${D}`;if(ctx.measureText(pct(spec.home.pct)).width+ctx.measureText(pct(spec.away.pct)).width+lw<=w)break}
    rsShareText(ctx,pct(spec.home.pct),x,y,{font:`700 ${pf}px ${D}`,color:colour('home')});
    rsShareText(ctx,pct(spec.away.pct),x+w,y,{font:`700 ${pf}px ${D}`,color:colour('away'),align:'right'});
    rsShareText(ctx,'WIN CHANCE',x+w/2,y-pf*.32,{font:`700 ${lf}px ${M}`,color:C.faint,align:'center',spacing:1.4});
    const by=y+Math.round(pf*.32),hw=w*spec.home.pct/100;
    ctx.fillStyle=track;ctx.beginPath();ctx.roundRect(x,by,w,barH,barH/2);ctx.fill();
    ctx.fillStyle=lead==='away'?C.muted:C.signal;ctx.beginPath();ctx.roundRect(x,by,Math.max(barH,hw-3),barH,barH/2);ctx.fill();
    ctx.fillStyle=lead==='away'?C.signal:C.muted;ctx.beginPath();ctx.roundRect(x+hw+3,by,Math.max(barH,w-hw-3),barH,barH/2);ctx.fill();
    return Math.round(pf*.32)+barH;
  };
  if(box.w>box.h*1.3){
    const s=Math.round(Math.min(box.h*.42,180)),nameF=Math.round(s*.27),metaF=Math.round(Math.max(20,s*.14));
    const scoreF=Math.round(s*.72),pf=Math.round(s*.58),barH=Math.round(Math.max(20,s*.14)),lf=metaF;
    const chanceH=pf+Math.round(pf*.32)+barH,gap=(box.h-s-chanceH)/3;
    const y0=box.y+gap,cx=box.x+box.w/2;
    const half=hasScore?(()=>{ctx.font=`700 ${scoreF}px ${D}`;return ctx.measureText('–').width/2+scoreF*.3+ctx.measureText('100').width})():60;
    const room=box.w/2-s-20-half-28;
    [['home',spec.home,lh],['away',spec.away,la]].forEach(([side,t,img])=>{
      const left=side==='home',lx=left?box.x:box.x+box.w-s;
      logo(img,t.name,lx,y0,s);
      const tx=left?box.x+s+20:box.x+box.w-s-20,align=left?'left':'right';
      const [nm,nf]=fitName(t.name,nameF,room);
      rsShareText(ctx,nm,tx,y0+s/2+(t.meta?-4:nameF*.35),{font:nf,color:C.text,align});
      if(t.meta){const mf=`500 ${metaF}px ${M}`;rsShareText(ctx,rsShareFit(ctx,t.meta,mf,room),tx,y0+s/2+metaF+12,{font:mf,color:C.muted,align})}
    });
    if(hasScore){
      score(cx,y0+s/2+scoreF*.3,scoreF);
      rsShareText(ctx,'PROJECTED SCORE',cx,y0+s/2+scoreF*.3+metaF+18,{font:`700 ${metaF}px ${M}`,color:C.faint,align:'center',spacing:1.4});
    }
    chance(box.x,y0+s+gap+pf,box.w,pf,barH,lf);
    return;
  }
  // Tall: teams side by side, the score, then the win-chance bar. Sizes are
  // fitted to the card, largest first, until the three parts fill about 86%
  // of its height, so the type grows into the space instead of gaps taking it.
  const lay=s=>{
    const nameF=Math.round(s*.26),metaF=Math.round(Math.max(24,s*.13)),scoreF=Math.round(Math.min(box.w*.19,s*1.05));
    const pf=Math.round(Math.min(box.w*.13,s*.6)),barH=Math.round(Math.max(24,s*.13)),ng=Math.round(s*.1),mg=Math.round(s*.05);
    const teamsH=s+ng+nameF+mg+metaF,scoreH=hasScore?scoreF+Math.round(s*.07)+metaF:0,chanceH=Math.round(pf*1.32)+barH;
    return {s,nameF,metaF,scoreF,pf,barH,ng,mg,teamsH,scoreH,chanceH,T:teamsH+scoreH+chanceH};
  };
  let L=lay(Math.round(box.w*.32));while(L.s>90&&L.T>box.h*.9)L=lay(L.s-4);
  // Space goes between the parts; the card's top and bottom keep a slim margin.
  const n=hasScore?3:2,gap=(box.h-L.T)/(n-1+.5);
  let y=box.y+gap*.25;
  [['home',spec.home,lh],['away',spec.away,la]].forEach(([side,t,img],i)=>{
    const cx=box.x+box.w*(i?.75:.25);
    logo(img,t.name,cx-L.s/2,y,L.s);
    const [nm,nf]=fitName(t.name,L.nameF,box.w/2-Math.round(box.w*.06));
    rsShareText(ctx,nm,cx,y+L.s+L.ng+L.nameF*.8,{font:nf,color:C.text,align:'center'});
    if(t.meta){const mf=`500 ${L.metaF}px ${M}`;rsShareText(ctx,rsShareFit(ctx,t.meta,mf,box.w/2-Math.round(box.w*.06)),cx,y+L.s+L.ng+L.nameF+L.mg+L.metaF*.8,{font:mf,color:C.muted,align:'center'})}
  });
  y+=L.teamsH+gap;
  if(hasScore){
    score(box.x+box.w/2,y+L.scoreF*.8,L.scoreF);
    rsShareText(ctx,'PROJECTED SCORE',box.x+box.w/2,y+L.scoreF+Math.round(L.s*.07)+L.metaF*.8,{font:`700 ${L.metaF}px ${M}`,color:C.faint,align:'center',spacing:1.4});
    y+=L.scoreH+gap;
  }
  chance(box.x,y+L.pf*.85,box.w,L.pf,L.barH,L.metaF);
}

// Research cards name the page's team filter (1216P); game and playoff cards do not.
const RS_SHARE_NOT_RESEARCH=new Set(['game','cfp','bracketology','matchup']);
function rsShareFilterSub(kind,sub){
  const f=!RS_SHARE_NOT_RESEARCH.has(kind)&&typeof rsTeamFilterLabel==='function'?rsTeamFilterLabel():'';
  return f?(sub?`${sub} · ${f}`:f):sub;
}
async function rsShareRender(kind,block,shape,src){
  const K=RS_SHARE_KINDS[kind];if(!K)return null;
  const [W,H]=RS_SHARE_SIZES[shape]||RS_SHARE_SIZES.x;
  await rsShareFonts();
  const canvas=document.createElement('canvas');canvas.width=W*RS_SHARE_SCALE;canvas.height=H*RS_SHARE_SCALE;
  const ctx=canvas.getContext('2d');ctx.scale(RS_SHARE_SCALE,RS_SHARE_SCALE);
  if(K.scatter){
    const spec=rsShareScatterSpec(kind,block);if(!spec)return null;
    const t=rsShareScatterText(kind,spec);
    const box=rsShareFrame(ctx,W,H,{title:K.title,chip:K.chip,sub:rsShareFilterSub(kind,t.sub),legend:t.legend});
    await rsSharePaintScatter(ctx,box,spec,block);
  }else if(K.card){
    const spec=K.card(src||{});if(!spec)return null;
    const box=rsShareFrame(ctx,W,H,{title:spec.title||K.title,chip:K.chip,sub:spec.sub,legend:spec.legend});
    await rsSharePaintGame(ctx,box,spec);
  }else{
    const spec=K.bars();if(!spec)return null;
    const box=rsShareFrame(ctx,W,H,{title:spec.title||K.title,chip:spec.chip||K.chip,sub:rsShareFilterSub(kind,spec.sub),legend:spec.legend});
    await rsSharePaintBars(ctx,box,spec);
  }
  return canvas;
}

/* The share window: a preview, the two shapes, and Share / Download / Copy.
   The PNG is made before a button is pressed, because a phone only opens its
   share sheet from inside the tap itself. */
function rsShareOpen(btn){
  const kind=btn.dataset.share,K=RS_SHARE_KINDS[kind];if(!K)return;
  const block=btn.closest('.rsBlock,.rrBox'),src={...btn.dataset};
  // Cards outside Research name their own subject ("Utah vs Washington").
  const title=(()=>{try{return (K.card?K.card(src):K.bars?.())?.title||K.title}catch(e){return K.title}})();
  const wrap=document.createElement('div');wrap.className='rsShare';
  const canFiles=typeof navigator.canShare==='function'&&navigator.canShare({files:[new File([''],'x.png',{type:'image/png'})]});
  const canCopy=typeof ClipboardItem!=='undefined'&&!!navigator.clipboard?.write;
  wrap.innerHTML=`<div class="rsShareShapes" role="group" aria-label="Image shape">`
    +RS_SHARE_SHAPES.map(([key,label],i)=>`<button type="button" class="rsFilterChip" data-shape="${key}" aria-pressed="${i===0}">${label}</button>`).join('')+`</div>`
    +`<div class="rsSharePreview"><img alt="" hidden><span class="rsShareWait">Drawing the image…</span></div>`
    +`<div class="rsShareActions">${canFiles?'<button type="button" class="rsShareAct rsSharePrimary" data-act="share" disabled>Share</button>':''}`
    +`<button type="button" class="rsShareAct${canFiles?'':' rsSharePrimary'}" data-act="download" disabled>Download PNG</button>`
    +(canCopy?'<button type="button" class="rsShareAct" data-act="copy" disabled>Copy image</button>':'')+`</div>`
    +`<p class="rsShareStatus" role="status" aria-live="polite"></p>`;
  rsShowDialog(`Share · ${title}`,[wrap],btn);
  const status=wrap.querySelector('.rsShareStatus'),img=wrap.querySelector('img'),wait=wrap.querySelector('.rsShareWait');
  const acts=[...wrap.querySelectorAll('.rsShareAct')];
  const state=RS_SHARE_STATE={kind,block,src,shape:'x',blob:null,url:null,rev:0,title};
  const draw=async()=>{
    const rev=++state.rev;state.blob=null;acts.forEach(a=>a.disabled=true);wait.hidden=false;status.textContent='';
    try{
      const canvas=await rsShareRender(kind,block,state.shape,src);
      if(rev!==state.rev)return;
      if(!canvas){status.textContent='This chart has no data to share yet.';wait.hidden=true;return}
      const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
      if(rev!==state.rev)return;
      if(!blob){status.textContent='Could not make the image. Try again.';wait.hidden=true;return}
      if(state.url)URL.revokeObjectURL(state.url);
      state.blob=blob;state.url=URL.createObjectURL(blob);
      img.src=state.url;img.alt=`${title}, as an image to share`;img.hidden=false;wait.hidden=true;
      acts.forEach(a=>a.disabled=false);
    }catch(e){console.error(e);if(rev===state.rev){status.textContent='Could not make the image. Try again.';wait.hidden=true}}
  };
  wrap.querySelectorAll('[data-shape]').forEach(b=>b.addEventListener('click',()=>{
    wrap.querySelectorAll('[data-shape]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    state.shape=b.dataset.shape;draw();
  }));
  acts.forEach(a=>a.addEventListener('click',()=>rsShareAct(a.dataset.act,state,status)));
  draw();
}
function rsShareFile(state){
  const name=`matchday-${rsShareSlug(state.title)}${state.block?.dataset.zoom&&state.block.dataset.zoom!=='all'?'-zoom':''}-${rsShareDay()}.png`;
  return new File([state.blob],name,{type:'image/png'});
}
async function rsShareAct(act,state,status){
  if(!state.blob)return;
  const file=rsShareFile(state);
  if(act==='share'){
    try{await navigator.share({files:[file],title:state.title,text:`${state.title} · ${RS_SHARE_SITE}`});status.textContent=''}
    catch(e){if(e?.name!=='AbortError')status.textContent='Sharing is not available here. Use Download PNG.'}
  }else if(act==='download'){
    const a=document.createElement('a');a.href=state.url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();
    status.textContent='Saved as '+file.name;
  }else if(act==='copy'){
    try{await navigator.clipboard.write([new ClipboardItem({'image/png':state.blob})]);status.textContent='Image copied. Paste it anywhere.'}
    catch(e){status.textContent='Copying images is not allowed here. Use Download PNG.'}
  }
}
