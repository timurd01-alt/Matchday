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
  defence:{title:'Defense against a real zero',chip:'current',bars:()=>rsShareDefenceBars()},
  heat:{title:'Heat index',chip:'current',bars:()=>rsShareHeatBars()},
};
let RS_SHARE_STATE=null;

function rsShareBtn(kind){
  return `<button type="button" class="rsShareBtn" data-share="${esc(kind)}" aria-haspopup="dialog" onclick="rsShareOpen(this)">`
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

async function rsShareFonts(){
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
  ctx.fillStyle=rsShareCss('--panel2')||'#172030';
  ctx.beginPath();ctx.arc(x+s/2,y+s/2,s/2,0,Math.PI*2);ctx.fill();
  const letters=String(name||'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
  rsShareText(ctx,letters,x+s/2,y+s/2+1,{font:`700 ${Math.round(s*.38)}px ${rsShareCss('--mono')}`,color:rsShareCss('--muted'),align:'center',base:'middle'});
}

/* The frame every card shares: mark and name, badge, title, subtitle, and a
   footer with the legend, the address, the date and the independence line.
   Returns the box left for the chart. */
function rsShareFrame(ctx,W,H,{title,chip,sub,legend}){
  const C={bg:rsShareCss('--bg'),text:rsShareCss('--text'),muted:rsShareCss('--muted'),faint:rsShareCss('--faint'),
    line:rsShareCss('--line'),signal:rsShareCss('--signal'),brand:rsShareCss('--brand')};
  const D=rsShareCss('--display'),M=rsShareCss('--mono'),pad=Math.round(W*.04);
  ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);
  // The logo M, in the logo's own lime -- the one place --brand is used.
  ctx.save();ctx.translate(pad,pad);ctx.scale(20/182,20/182);ctx.fillStyle=C.brand;
  ctx.fill(new Path2D('M0 0 94 79 188 0v146l-39 36V86l-55 45-55-45v96L0 146Z'));ctx.restore();
  rsShareText(ctx,'MATCHDAY TERMINAL',pad+30,pad+16,{font:`700 15px ${M}`,color:C.text,spacing:1.5});
  rsShareText(ctx,rsShareSport().toUpperCase(),pad+30+ctx.measureText('MATCHDAY TERMINAL').width+40,pad+16,{font:`600 13px ${M}`,color:C.muted,spacing:1.2});
  // Badge, as on the page: a coloured dot and the kind in capitals.
  const chips={current:['Season','#6cb6ff'],season:['Season to date','#6cb6ff'],blend:['Rating','#e0b44c'],live:['Live',C.signal],graded:['Graded',C.text]};
  const [label,col]=chips[chip]||['',C.muted];
  if(label){
    ctx.font=`700 13px ${M}`;if('letterSpacing' in ctx)ctx.letterSpacing='1.3px';
    const tw=ctx.measureText(label.toUpperCase()).width;if('letterSpacing' in ctx)ctx.letterSpacing='0px';
    const cw=tw+34,cx=W-pad-cw,cy=pad-2;
    ctx.strokeStyle=col+'66';ctx.lineWidth=1;ctx.strokeRect(cx+.5,cy+.5,cw,24);
    ctx.fillStyle=col;ctx.beginPath();ctx.arc(cx+13,cy+12.5,3.5,0,Math.PI*2);ctx.fill();
    rsShareText(ctx,label.toUpperCase(),cx+23,cy+17,{font:`700 13px ${M}`,color:col,spacing:1.3});
  }
  const tFont=`700 ${W>1100?46:42}px ${D}`;
  rsShareText(ctx,rsShareFit(ctx,title,tFont,W-2*pad),pad,pad+78,{font:tFont,color:C.text,spacing:.5});
  if(sub)rsShareText(ctx,rsShareFit(ctx,sub,`500 16px ${M}`,W-2*pad),pad,pad+108,{font:`500 16px ${M}`,color:C.muted});
  // Footer.
  const fy=H-pad;
  ctx.fillStyle=C.line;ctx.fillRect(pad,fy-40,W-2*pad,1);
  const right=`${RS_SHARE_SITE} · ${rsShareDate()}`;
  ctx.font=`700 15px ${M}`;const rw=ctx.measureText(right).width;
  rsShareText(ctx,RS_SHARE_SITE,W-pad-rw,fy-8,{font:`700 15px ${M}`,color:C.signal});
  rsShareText(ctx,` · ${rsShareDate()}`,W-pad,fy-8,{font:`700 15px ${M}`,color:C.muted,align:'right'});
  rsShareText(ctx,'Independent · not affiliated with any team or league',W-pad,fy+12,{font:`400 12px ${M}`,color:C.faint,align:'right'});
  let lx=pad;
  (legend||[]).forEach(item=>{
    if(item.dot){
      ctx.beginPath();ctx.arc(lx+5,fy-13,4.5,0,Math.PI*2);
      if(item.ring){ctx.strokeStyle=item.dot;ctx.lineWidth=1.4;ctx.stroke()}else{ctx.fillStyle=item.dot;ctx.fill()}
      lx+=16;
    }
    if(item.zone){ctx.fillStyle='rgba(180,214,44,.18)';ctx.fillRect(lx,fy-19,14,12);ctx.strokeStyle=C.signal;ctx.setLineDash([3,2]);ctx.strokeRect(lx+.5,fy-18.5,13,11);ctx.setLineDash([]);lx+=20}
    const font=`500 13px ${M}`;
    const t=rsShareFit(ctx,item.text,font,Math.max(40,W-pad-rw-40-lx));
    lx+=rsShareText(ctx,t,lx,fy-8,{font,color:C.faint})+22;
  });
  return {x:pad,y:pad+(sub?128:100),w:W-2*pad,h:H-pad-56-(pad+(sub?128:100)),C};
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
  const {c,key}=spec,k=box.w>1000?1.5:1.35;
  const W=Math.round(box.w/k),H=Math.round(box.h/k);
  const shown=key==='all'?null:rsShareZoomTeams(c,key).shown;
  const chart=shown?{...c,zoomSet:()=>shown,allLogos:true}:c;
  const svgHtml=rsZoomDraw(chart,key,W,H,56,16,key==='all'?30:16,44,'rsWide');
  const host=document.createElement('div');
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
    contender:`${c.pts.length} teams · rating against road form`}[kind];
  const sub=key==='all'?base:shown<zoomN?`${c.groups[key]} · top ${shown} of ${zoomN} teams by power rating`:`${c.groups[key]} · ${zoomN} teams`;
  if(key!=='all')return {sub,legend:kind==='contender'?[{zone:true,text:'Top 5% in rating and road form'}]:[{text:'Zoomed into one corner of the chart'}]};
  const football=currentSportKey()!=='ncaam';
  const legend=kind==='contender'?[{zone:true,text:'Top 5% in rating and road form'},{text:c.allLogos?'Logos: every team':'Logos: zone and top 10'}]
    :[...(football?[{dot:rsShareCss('--muted'),text:'Power Four'},{dot:rsShareCss('--faint'),ring:true,text:'Group of Five'}]:[]),
      {text:key==='all'?`${c.allLogos?'Logos: every team':'Logos: top 10'} · lines are medians`:'Zoomed into one corner of the chart'}];
  return {sub,legend};
}

/* Bar cards: two short ranked lists with a bar per row. Side by side on the
   wide card, stacked on the tall ones. */
function rsShareDefenceBars(){
  const D=typeof rsDefenceData==='function'?rsDefenceData():null;if(!D)return null;
  const max=Math.max(...[...D.best,...D.worst].map(r=>Math.abs(r.v)))||1;
  const row=r=>({name:r.name,frac:Math.abs(r.v)/max,good:r.v<0,value:rsSigned(r.v,3),meta:`${Math.round(r.stop*100)}% stopped`});
  return {sub:`EPA allowed per play · opponent-adjusted · ${D.rows.length} defenses`,
    lists:[{label:'Best 8',rows:D.best.map(row)},{label:'Worst 8',rows:D.worst.map(row)}],
    legend:[{text:'Below zero: the defense wins the average snap'}]};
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
async function rsSharePaintBars(ctx,box,spec){
  const {C}=box,M=rsShareCss('--mono'),Sx=rsShareCss('--display');
  const win=rsShareCss('--win'),loss=rsShareCss('--loss'),track=rsShareCss('--bg2');
  const side=box.w>1000&&box.h<box.w*.6,cols=side?2:1;
  const colW=side?(box.w-48)/2:box.w;
  const rowsPer=Math.max(...spec.lists.map(l=>l.rows.length));
  const headH=30,blocks=side?1:spec.lists.length;
  // A tall card (portrait, story) lets rows grow to fill it instead of
  // leaving the lower half empty; the type and logos scale with the row.
  const tall=box.h>box.w*1.05;
  const rowH=Math.min(tall?96:46,(box.h-blocks*headH-(blocks-1)*14)/(side?rowsPer:spec.lists.reduce((a,l)=>a+l.rows.length,0)));
  const logos=await Promise.all(spec.lists.flatMap(l=>l.rows).map(r=>rsShareTeamLogo(r.name)));
  let li=0;
  spec.lists.forEach((list,i)=>{
    const x=box.x+(side?i*(colW+48):0);
    let y=box.y+(side?0:spec.lists.slice(0,i).reduce((a,l)=>a+headH+14+l.rows.length*rowH,0));
    rsShareText(ctx,list.label.toUpperCase(),x,y+16,{font:`700 13px ${M}`,color:C.signal,spacing:1.3});
    y+=headH;
    const logoS=Math.min(tall?48:28,rowH-8),nameW=colW*.34,valueW=tall?110:86,metaW=side?110:tall?190:150;
    const barX=x+36+logoS+10+nameW,barW=colW-(barX-x)-valueW-metaW-12;
    list.rows.forEach((r,j)=>{
      const cy=y+j*rowH+rowH/2,logo=logos[li++];
      rsShareText(ctx,String(j+1),x,cy+5,{font:`600 14px ${M}`,color:C.faint});
      if(logo)ctx.drawImage(logo,x+30,cy-logoS/2,logoS,logoS);else rsShareMonogram(ctx,r.name,x+30,cy-logoS/2,logoS);
      const nf=`700 ${Math.round(Math.min(tall?36:24,rowH*.55))}px ${Sx}`;
      rsShareText(ctx,rsShareFit(ctx,rsShortName(r.name),nf,nameW-8),x+30+logoS+10,cy+7,{font:nf,color:C.text});
      ctx.fillStyle=track;ctx.beginPath();ctx.roundRect(barX,cy-5,barW,10,5);ctx.fill();
      ctx.fillStyle=r.good?win:loss;ctx.beginPath();ctx.roundRect(barX,cy-5,Math.max(6,barW*r.frac),10,5);ctx.fill();
      rsShareText(ctx,r.value,barX+barW+12+valueW-8,cy+6,{font:`700 ${tall?22:16}px ${M}`,color:r.good?win:loss,align:'right'});
      rsShareText(ctx,r.meta,x+colW,cy+5,{font:`500 ${tall?17:13}px ${M}`,color:C.muted,align:'right'});
      if(j<list.rows.length-1){ctx.fillStyle=C.line;ctx.fillRect(x,y+(j+1)*rowH,colW,1)}
    });
  });
}

async function rsShareRender(kind,block,shape){
  const K=RS_SHARE_KINDS[kind];if(!K)return null;
  const [W,H]=RS_SHARE_SIZES[shape]||RS_SHARE_SIZES.x;
  await rsShareFonts();
  const canvas=document.createElement('canvas');canvas.width=W*RS_SHARE_SCALE;canvas.height=H*RS_SHARE_SCALE;
  const ctx=canvas.getContext('2d');ctx.scale(RS_SHARE_SCALE,RS_SHARE_SCALE);
  if(K.scatter){
    const spec=rsShareScatterSpec(kind,block);if(!spec)return null;
    const t=rsShareScatterText(kind,spec);
    const box=rsShareFrame(ctx,W,H,{title:K.title,chip:K.chip,sub:t.sub,legend:t.legend});
    await rsSharePaintScatter(ctx,box,spec,block);
  }else{
    const spec=K.bars();if(!spec)return null;
    const box=rsShareFrame(ctx,W,H,{title:K.title,chip:K.chip,sub:spec.sub,legend:spec.legend});
    await rsSharePaintBars(ctx,box,spec);
  }
  return canvas;
}

/* The share window: a preview, the two shapes, and Share / Download / Copy.
   The PNG is made before a button is pressed, because a phone only opens its
   share sheet from inside the tap itself. */
function rsShareOpen(btn){
  const kind=btn.dataset.share,K=RS_SHARE_KINDS[kind];if(!K)return;
  const block=btn.closest('.rsBlock');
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
  rsShowDialog(`Share · ${K.title}`,[wrap],btn);
  const status=wrap.querySelector('.rsShareStatus'),img=wrap.querySelector('img'),wait=wrap.querySelector('.rsShareWait');
  const acts=[...wrap.querySelectorAll('.rsShareAct')];
  const state=RS_SHARE_STATE={kind,block,shape:'x',blob:null,url:null,rev:0,title:K.title};
  const draw=async()=>{
    const rev=++state.rev;state.blob=null;acts.forEach(a=>a.disabled=true);wait.hidden=false;status.textContent='';
    try{
      const canvas=await rsShareRender(kind,block,state.shape);
      if(rev!==state.rev)return;
      if(!canvas){status.textContent='This chart has no data to share yet.';wait.hidden=true;return}
      const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
      if(rev!==state.rev)return;
      if(!blob){status.textContent='Could not make the image. Try again.';wait.hidden=true;return}
      if(state.url)URL.revokeObjectURL(state.url);
      state.blob=blob;state.url=URL.createObjectURL(blob);
      img.src=state.url;img.alt=`${K.title}, as an image to share`;img.hidden=false;wait.hidden=true;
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
