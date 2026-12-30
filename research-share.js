/* Share a box as an image: a PNG in the look of the page, to post or save.
   A Research image is drawn from what its box handed over as it was built
   (rrShare() in research-read.js): its finding and its rows, so
   the image and the page cannot disagree. The game, playoff, bracketology and
   Compare images take their data from the view they belong to.

   What may go on an image (docs/research/2026-12-01-share-stat-graphics.md):
   one finding or a short list, never a whole table; no bookmaker names or
   prices; the site's address and the date always. */
const RS_SHARE_SITE='matchdayterminal.com';
/* Social formats, not a square: a square card of a wide chart left bands of
   empty space (owner, 2026-12-04). Each shape draws the chart at its own
   proportions.
   x: 16:9, the X / link-preview shape. portrait: 4:5, the tallest feed post
   (Instagram, Threads, Facebook). story: 9:16, TikTok, Reels and Stories. */
const RS_SHARE_SIZES={x:[1200,675],portrait:[1080,1350],story:[1080,1920]};
const RS_SHARE_SHAPES=[['x','X · 16:9'],['portrait','Portrait · 4:5'],['story','TikTok / Story · 9:16']];
const RS_SHARE_SCALE=2;
const RS_SHARE_KINDS={
  rating:{title:'Rating and schedule',wide:1},
  efficiency:{title:'Offenses that work',wide:1},
  contender:{title:'Title contenders',wide:1},
  luckChart:{title:'Wins and expected wins',wide:1},
  netEff:{title:'Scoring margin',wide:1},
  defence:{title:'Plays stopped'},
  heat:{title:'Hottest and coldest'},
  movers:{title:'Biggest moves'},
  schedules:{title:'Hardest schedules'},
  conferences:{title:'Strongest conferences'},
  luck:{title:'Luckiest and unluckiest'},
  closeGames:{title:'Close games'},
  qualityWins:{title:'Best wins'},
  consistency:{title:'Steady and wild'},
  pollGap:{title:'Voters and Matchday'},
  // Beyond Research: their data functions live beside the views they belong to.
  game:{title:'Game forecast',card:src=>typeof gameShareSpec==='function'?gameShareSpec(src.match):null},
  matchup:{title:'Matchup',card:()=>typeof matchupShareSpec==='function'?matchupShareSpec():null},
  cfp:{title:'Playoff field',list:()=>typeof cfpShareSpec==='function'?cfpShareSpec():null},
  bracketology:{title:'Bracketology',list:()=>window.MatchdayBracketology?.shareSpec?.()||null},
};
const rsShareSpec=(kind,src)=>{const K=RS_SHARE_KINDS[kind];return K.card?K.card(src||{}):K.list?K.list():typeof RR_CARD!=='undefined'?RR_CARD.get(kind)||null:null};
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
function rsShareSport(){return currentSportKey()==='ncaam'?"Men's basketball":'College football'}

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
  const d=rsShareCss('--display'),s=rsShareCss('--sans');
  await Promise.all([`800 40px ${d}`,`700 40px ${d}`,`500 14px ${s}`,`600 14px ${s}`,`700 14px ${s}`].map(f=>document.fonts.load(f).catch(()=>null)));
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
// A team's round badge, as on the page.
function rsShareBadge(ctx,name,cx,cy,size){
  const c=teamColors(name)||{bg:'#33445a',fg:'#ffffff',ring:'rgba(255,255,255,.22)'},t=teamLetters(name),w=Math.max(2,size*.05),px=size*(t.length>3?.29:.37);
  // Letters too close to their disc (black on red) turn white, or dark on a light one.
  const fg=/^#[\da-f]{6}$/i.test(c.fg)&&_contrast(c.fg,c.bg)<4?(_contrast('#ffffff',c.bg)>=3?'#ffffff':'#0c1118'):c.fg;
  ctx.beginPath();ctx.arc(cx,cy,size/2,0,Math.PI*2);ctx.fillStyle=c.bg;ctx.fill();
  if(c.ring){ctx.beginPath();ctx.arc(cx,cy,size/2-w/2,0,Math.PI*2);ctx.strokeStyle=c.ring;ctx.lineWidth=w;ctx.stroke()}
  rsShareText(ctx,t,cx,cy+px*.36,{font:`800 ${px}px ${rsShareCss('--display')}`,color:fg,align:'center'});
}
function rsShareWidth(ctx,text,font){ctx.font=font;if('letterSpacing' in ctx)ctx.letterSpacing='0px';return ctx.measureText(text).width}
// The largest size at which the text fits, wrapped onto as few lines as it needs.
function rsShareWrap(ctx,text,{weight,face,max,min,lines,width}){
  const lay=(size,room)=>{const font=`${weight} ${size}px ${face}`,a=[''];
    text.split(' ').forEach(w=>{const t=(a[a.length-1]+' '+w).trim();if(rsShareWidth(ctx,t,font)<=room||!a[a.length-1])a[a.length-1]=t;else a.push(w)});
    return a.length<=lines&&a.every(l=>rsShareWidth(ctx,l,font)<=room)?a:null};
  let size=max,out=null;
  // One line at a slightly smaller size beats two with a word left over.
  if(lines>1)for(let z=max;z>=max*.8&&!out;z-=2){const a=lay(z,width);if(a?.length===1){out=a;size=z}}
  if(!out){for(size=max;size>min&&!(out=lay(size,width));size-=2);if(!out){size=min;out=lay(min,width)||[text]}
    // Even lines: narrow the room until one more line would be needed.
    for(let room=width-8;out.length>1;room-=8){const a=lay(size,room);if(!a||a.length>out.length)break;out=a}}
  return {size,font:`${weight} ${size}px ${face}`,lines:out.map(l=>rsShareFit(ctx,l,`${weight} ${size}px ${face}`,width))};
}
// Type sizes per shape: a tall image is read on a phone held upright.
const RS_SHARE_TYPE={
  x:{pad:44,bar:92,head:50,title:52,titleMin:38,lines:2,cap:25,foot:22},
  portrait:{pad:56,bar:140,head:76,title:72,titleMin:52,lines:3,cap:33,foot:28},
  story:{pad:60,bar:170,head:86,title:84,titleMin:60,lines:3,cap:39,foot:34},
};
/* The frame every image shares: Matchday's name across the top, the finding,
   its caption, the address and the date, over a soft fade of the team's color.
   Returns the box left for the chart or list. */
function rsShareFrame(ctx,W,H,shape,{title,cap,lead,duel}){
  const T=RS_SHARE_TYPE[shape],D=rsShareCss('--display'),F=rsShareCss('--sans'),pad=T.pad,w=W-2*pad;
  const C={bg:'#0c1118',text:'#ffffff',muted:'#b4bfcc',line:'#253142',track:'#1a2430',signal:rsShareCss('--signal'),win:'#2bb463',loss:'#ff5c69',grey:'#8492a4',D,F};
  const col=n=>(typeof teamColors==='function'&&teamColors(n)?.bg)||'#33445a';
  ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);
  if(lead||duel){
    const g=ctx.createLinearGradient(0,0,W,0),[a,b]=duel||[lead];
    g.addColorStop(0,col(a));g.addColorStop(duel?.48:.8,C.bg);if(duel){g.addColorStop(.52,C.bg);g.addColorStop(1,col(b))}
    const light=n=>{const v=(col(n).match(/[\da-f]{2}/gi)||[]).map(h=>parseInt(h,16));return v.length===3&&.2126*v[0]+.7152*v[1]+.0722*v[2]>120};
    ctx.globalAlpha=(duel||[lead]).some(light)?.42:.6;ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    const v=ctx.createLinearGradient(0,0,0,H*(duel?.8:shape==='x'?.62:.42));v.addColorStop(0,C.bg+'00');v.addColorStop(1,C.bg);
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  }
  // The masthead: a bar like the site's own, with the logo and the name large.
  ctx.fillStyle='#070a0f';ctx.fillRect(0,0,W,T.bar);ctx.fillStyle=C.signal;ctx.fillRect(0,T.bar-4,W,4);
  const L=Math.round(T.head*1.16),mid=(T.bar-4)/2;
  if(RS_SHARE_MARK_IMG){ctx.save();ctx.beginPath();ctx.arc(pad+L/2,mid,L*.47,0,Math.PI*2);ctx.clip();ctx.drawImage(RS_SHARE_MARK_IMG,pad,mid-L/2,L,L);ctx.restore()}
  rsShareText(ctx,'MATCHDAY TERMINAL',pad+(RS_SHARE_MARK_IMG?L+T.head*.3:0),mid+T.head*.36,{font:`800 ${T.head}px ${D}`,color:C.text,spacing:.6});
  const t=rsShareWrap(ctx,title,{weight:800,face:D,max:T.title,min:T.titleMin,lines:T.lines,width:w});
  let y=T.bar+pad*(shape==='x'?.55:.8);
  t.lines.forEach(l=>{rsShareText(ctx,l,pad,y+t.size*.86,{font:t.font,color:C.text});y+=t.size*1.1});
  if(cap){const c=rsShareWrap(ctx,cap,{weight:500,face:F,max:T.cap,min:T.cap,lines:shape==='x'?2:3,width:w});y+=T.cap*.1;
    c.lines.forEach(l=>{rsShareText(ctx,l,pad,y+c.size*.95,{font:c.font,color:C.muted});y+=c.size*1.35})}
  const fy=H-pad*.8,top=y+T.cap*.6;
  rsShareText(ctx,RS_SHARE_SITE,pad,fy,{font:`700 ${T.foot}px ${F}`,color:C.signal});
  rsShareText(ctx,`${rsShareSport()} · ${rsShareDate()}`,W-pad,fy,{font:`500 ${T.foot}px ${F}`,color:C.muted,align:'right'});
  return {x:pad,y:top,w,h:fy-T.foot*1.9-top,C,T,shape};
}

/* A chart, from the points the box's own chart draws: every team is a badge big
   enough to read, spread so none overlap. The teams the headline is about are
   larger. One wide shape only: a tall one squeezed the graph (owner,
   2026-12-24). */
function rsSharePaintChart(ctx,box,spec){
  const {C,T}=box,F=C.F,[pts,o]=spec.chart;
  const cx=box.x,cy=box.y,cw=box.w,ch=box.h;
  const r=pts.length>30?22:26,star=new Set(o.zone?[]:spec.stars||[spec.lead]),big=r*1.55,lf=`700 ${T.cap}px ${F}`,lh=T.cap*1.4,top=cy+lh*.9,bot=cy+ch+2-lh,right=cx+cw;
  const span=k=>{const v=pts.map(p=>p[k]).concat(k==='y'&&o.zero?[0]:[],o.zone?[o.zone[k]]:[]),a=Math.min(...v),b=Math.max(...v),m=(b-a)*.04||1;return [a-m,b+m]};
  const [x0,x1]=span('x'),[y0,y1]=span('y'),X=v=>cx+r+(cw-2*r)*(v-x0)/(x1-x0),Y=v=>bot-r-(bot-top-2*r)*(v-y0)/(y1-y0);
  // No axes or grid: one line under the teams, and the corner where both
  // measures are good glows.
  if(o.good){const g=ctx.createRadialGradient(right,top,0,right,top,cw*.55);g.addColorStop(0,C.signal+'38');g.addColorStop(1,C.signal+'00');ctx.fillStyle=g;ctx.fillRect(cx,top,cw,bot-top)}
  ctx.fillStyle='#2c3a4d';ctx.fillRect(cx,bot,cw,2);
  if(o.zone){const zx=X(o.zone.x),zy=Y(o.zone.y);ctx.beginPath();ctx.roundRect(zx,top,right-zx,zy-top,10);ctx.globalAlpha=.13;ctx.fillStyle=C.signal;ctx.fill();ctx.globalAlpha=.9;ctx.strokeStyle=C.signal;ctx.lineWidth=2;ctx.stroke();ctx.globalAlpha=1}
  if(o.zero){ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=2;ctx.setLineDash([7,7]);ctx.beginPath();ctx.moveTo(cx,Y(0));ctx.lineTo(right,Y(0));ctx.stroke();ctx.setLineDash([])}
  const B=pts.map(p=>({p,x:X(p.x),y:Y(p.y),r:star.has(p.name)?big:r}));
  for(let n=0;n<240;n++){
    B.forEach((a,i)=>B.slice(i+1).forEach(b=>{const dx=b.x-a.x||.1,dy=b.y-a.y,d=Math.hypot(dx,dy),gap=a.r+b.r+3;if(d<gap){const m=(gap-d)/2/d;a.x-=dx*m;a.y-=dy*m;b.x+=dx*m;b.y+=dy*m}}));
    // A team stays on its own side of the zone's edge, however crowded it is.
    if(o.zone)B.forEach(q=>{const zx=X(o.zone.x),zy=Y(o.zone.y),g=q.r+4;
      if(q.p.x>=o.zone.x&&q.p.y>=o.zone.y){q.x=Math.max(q.x,zx+g);q.y=Math.min(q.y,zy-g)}
      else if(q.x>zx-g&&q.y<zy+g){if(q.p.x<o.zone.x&&(q.p.y>=o.zone.y||q.x-zx<zy-q.y))q.x=zx-g;else q.y=zy+g}});
    B.forEach(q=>{q.x=Math.max(cx+q.r,Math.min(right-q.r,q.x));q.y=Math.max(top+q.r,Math.min(bot-q.r,q.y))});
  }
  B.sort((a,b)=>(b.p.row?.rank||999)-(a.p.row?.rank||999)).forEach(q=>{ctx.beginPath();ctx.arc(q.x,q.y,q.r+2,0,Math.PI*2);ctx.fillStyle=C.bg;ctx.fill();rsShareBadge(ctx,q.p.name,q.x,q.y,q.r*2)});
  const lab=(t,lx,ly,align)=>t&&rsShareText(ctx,t,lx,ly,{font:lf,color:C.muted,align});
  lab(o.top,cx,top-lh*.25);lab(o.left||(o.bot||''),cx,bot+lh*.92);lab(o.right,right,bot+lh*.92,'right');
}

/* Lists: a badge, the name, a bar and the number, as in the page's boxes. Two
   lists stand side by side on the wide image and are stacked on a tall one,
   unless that would make the rows too small to read.
   Rows always share the height, so no image ends half empty. */
function rsSharePaintLists(ctx,box,spec){
  const {C,shape}=box,x=shape==='x',F=C.F,D=C.D,tones={win:C.win,loss:C.loss,grey:C.grey};
  const single=spec.lists.length===1,lists=spec.lists.map(l=>({...l,rows:l.rows.slice(0,single?(x?5:8):4)})).filter(l=>l.rows.length);
  if(!lists.length)return;
  const side=lists.length>1&&(x||(shape==='portrait'&&lists.flatMap(l=>l.rows).length>12)),gap=side?52:shape==='story'?44:30,colW=side?(box.w-gap)/2:box.w,all=lists.flatMap(l=>l.rows);
  const heads=lists[0].rows[0].cols?.map(c=>c[0]),headH=heads||lists.some(l=>l.label)?box.T.cap*1.75:0,most=Math.max(...lists.map(l=>l.rows.length));
  const rowH=Math.min(x?96:shape==='portrait'?150:190,side||lists.length===1?(box.h-headH)/most:(box.h-headH*lists.length-gap*(lists.length-1))/all.length);
  // A tall row holds the name and number above, the bar across below.
  const two=!x&&(rowH>=112||side)&&!all[0].cols,top=Math.max(1e-9,...all.map(r=>r.size||0)),games=Math.max(3,...all.map(r=>r.games?r.games[0]+r.games[1]:0));
  const dense=rowH<(x?56:78),hasMark=all.some(r=>r.name),hasRank=all.some(r=>r.rank!=null);
  const mark=hasMark?Math.min(rowH*(dense?.8:.66),x?62:96):0,fs=Math.min(two?rowH*.33:rowH*(dense?.5:.4),x?34:shape==='portrait'?42:50),nf=`700 ${fs}px ${F}`,vf=`800 ${fs*1.3}px ${D}`,rf=`600 ${fs*.9}px ${F}`;
  const rankW=hasRank?Math.max(...all.map(r=>rsShareWidth(ctx,String(r.rank??''),rf)))+fs*.6:0;
  const label=r=>r.label??rsShortName(r.name).replace(/ St$/,' State');
  const valueW=Math.max(...all.map(r=>r.value?rsShareWidth(ctx,r.value,vf):0)),nameX=rankW+(hasMark?mark+fs*.55:0);
  const nameW=Math.min(Math.max(...all.map(r=>rsShareWidth(ctx,label(r),nf)))+fs*.9,(colW-nameX-valueW)*(side?.66:.6));
  lists.forEach((l,i)=>{
    const lx=box.x+(side?i*(colW+gap):0);
    let y=box.y+(side?0:lists.slice(0,i).reduce((a,b)=>a+headH+gap+b.rows.length*rowH,0));
    if(headH){rsShareText(ctx,l.label||'',lx,y+box.T.cap,{font:`700 ${box.T.cap*.95}px ${F}`,color:C.muted});
      heads?.forEach((h,c)=>rsShareText(ctx,h,lx+colW-(heads.length-1-c)*colW*.22,y+box.T.cap,{font:`700 ${box.T.cap*.95}px ${F}`,color:C.muted,align:'right'}));y+=headH}
    l.rows.forEach((r,j)=>{
      const t=y+j*rowH,cy=t+rowH/2,color=tones[r.tone]||C.signal,nameY=two?cy-rowH*.1:cy+fs*.36;
      ctx.fillStyle=C.line;ctx.fillRect(lx,t,colW,1.5);
      if(r.rank!=null)rsShareText(ctx,String(r.rank),lx,cy+fs*.3,{font:rf,color:C.muted});
      if(r.name)rsShareBadge(ctx,r.name,lx+rankW+mark/2,cy,mark);
      const nm=rsShareWrap(ctx,label(r),{weight:700,face:F,max:fs,min:fs*.55,lines:1,width:two?colW-nameX-valueW-fs:r.cols?colW*.5-nameX:nameW-fs*.3});
      rsShareText(ctx,nm.lines[0],lx+nameX,nameY,{font:nm.font,color:C.text});
      if(r.cols){r.cols.forEach(([,v,tone],c)=>{
        const rx=lx+colW-(r.cols.length-1-c)*colW*.22;
        rsShareText(ctx,v,rx,cy+fs*.42,{font:`800 ${fs*1.15}px ${D}`,color:tones[tone]||C.text,align:'right'})});return}
      rsShareText(ctx,r.value,lx+colW,two?nameY+fs*.08:cy+fs*.46,{font:vf,color:C.text,align:'right'});
      const bx=lx+nameX+(two?0:nameW),bw=lx+colW-bx-(two?0:valueW+fs*.7),bh=Math.max(12,Math.min(rowH*.17,22)),by=two?cy+rowH*.14:cy-bh/2;
      if(bw<50)return;
      const bar=(a,b,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(a,by,Math.max(bh,b),bh,bh/2);ctx.fill()};
      bar(bx,bw,C.track);
      if(r.games){
        const g=4,sw=(bw-g*(games-1))/games;ctx.save();ctx.beginPath();ctx.roundRect(bx,by,bw,bh,bh/2);ctx.clip();
        for(let n=0;n<r.games[0]+r.games[1];n++){const sx=bx+n*(sw+g);
          if(n<r.games[0]){ctx.fillStyle=C.win;ctx.fillRect(sx,by,sw,bh)}else{ctx.strokeStyle='#6a7a8e';ctx.lineWidth=2.5;ctx.strokeRect(sx+1.25,by+1.25,sw-2.5,bh-2.5)}}
        ctx.restore();
      }else if(r.mid!=null){const m=bw*r.mid;bar(bx+(bw-m)/2,m,color);ctx.fillStyle='#dfe6ee';ctx.fillRect(bx+bw/2-1.5,by-6,3,bh+12)}
      else bar(bx,bw*Math.max(0,Math.min(1,r.frac??(r.size||0)/top)),color);
    });
  });
}

/* Two teams on Home's own picture (spotCourtHTML in app-1-core.js): the field
   or court from above, each team's end in its color. It fills the room it is
   given: the lines scale to cover it, so no shape leaves a gap beside it. */
function rsShareCourt(ctx,bx,by,w,h,spec,box){
  const {D,F}=box.C,k=Math.max(w/690,h/380),hoops=currentSportKey()==='ncaam',teams=[spec.home,spec.away],hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const mix=(c,to,p)=>'#'+hex(c).map((v,n)=>Math.round(v*p+to[n]*(1-p)).toString(16).padStart(2,'0')).join('');
  // Black and near-black schools get a slate, or their end vanishes.
  const base=n=>{const c=spotColour({name:n});return Math.max(...hex(c))<48?'#44505f':c};
  ctx.save();ctx.translate(bx,by);ctx.beginPath();ctx.roundRect(0,0,w,h,22);ctx.clip();
  teams.forEach((t,i)=>{const g=ctx.createLinearGradient(0,0,0,h),c=base(t.name);g.addColorStop(0,mix(c,[16,22,31],.84));g.addColorStop(1,mix(c,[5,7,11],.56));ctx.fillStyle=g;ctx.fillRect(i*w/2,0,w/2,h)});
  ctx.save();ctx.translate(w/2-345*k,h/2-190*k);ctx.scale(k,k);ctx.strokeStyle='#fff';ctx.globalAlpha=.26;ctx.lineWidth=3/Math.sqrt(k);ctx.beginPath();
  if(hoops){ctx.stroke(new Path2D('M12 12H678V368H12ZM345 12V368M12 128H128V252H12M678 128H562V252H678M128 146a44 44 0 0 1 0 88M562 146a44 44 0 0 0 0 88M12 36H60C230 80 230 300 60 344H12M678 36H630C460 80 460 300 630 344H678'));ctx.arc(345,190,62,0,Math.PI*2)}
  else{for(let i=0;i<11;i++){ctx.moveTo(46+i*59.8,0);ctx.lineTo(46+i*59.8,380)}[128,243].forEach(y=>{for(let i=0;i<51;i++){ctx.moveTo(46+i*11.96,y);ctx.lineTo(46+i*11.96,y+9)}})}
  ctx.stroke();ctx.restore();
  const v=ctx.createLinearGradient(0,h*.45,0,h);v.addColorStop(0,'#05070b00');v.addColorStop(1,'#05070bdb');ctx.fillStyle=v;ctx.fillRect(0,0,w,h);
  const x=box.shape==='x',nameF=x?38:52,metaF=x?22:30,pad=x?28:34,foot=nameF+metaF+pad,r=Math.min(w*.065,h*.17),my=x?(h-foot*.62)/2:h*.46;
  ctx.beginPath();ctx.arc(w/2,my,r,0,Math.PI*2);ctx.fillStyle='#0a0e14';ctx.fill();ctx.strokeStyle='#aeb6c0';ctx.lineWidth=4;ctx.stroke();
  rsShareText(ctx,'VS',w/2,my+r*.3,{font:`800 ${r*.84}px ${D}`,color:'#f4f6f8',align:'center'});
  // One size for both, so neither team looks bigger than the other.
  const word=teams.map(t=>teamLetters(t.name)),side=w/2-r,size=Math.min(h*(x?.56:.5),100*(side-pad*1.6)/Math.max(...word.map(t=>rsShareWidth(ctx,t,`800 100px ${D}`))),x?200:300);
  teams.forEach((t,i)=>{
    const tx=i?w-pad:pad,align=i?'right':'left',nm=rsShareWrap(ctx,rsShortName(t.name).replace(/ St$/,' State'),{weight:800,face:D,max:nameF,min:nameF*.55,lines:1,width:w/2-pad*1.5});
    rsShareText(ctx,word[i],i?w-side/2:side/2,my+size*.36,{font:`800 ${size}px ${D}`,color:'#f4f6f8',align:'center'});
    rsShareText(ctx,nm.lines[0],tx,h-pad*.8-(t.meta?metaF*1.3:0),{font:nm.font,color:'#ffffff',align});
    if(t.meta)rsShareText(ctx,t.meta,tx,h-pad*.8,{font:`600 ${metaF}px ${F}`,color:'#e3e8ee',align});
  });
  ctx.restore();
}
/* A head to head: the court, then each side's chance under its own end, with
   one bar between them in the two teams' colors. The tallest image adds how
   the teams compare. */
function rsSharePaintGame(ctx,box,spec){
  const {C,shape}=box,x=shape==='x',D=C.D,F=C.F,pct=v=>`${Math.max(.1,Math.min(99.9,Number(v))).toFixed(1)}%`,a=spec.home,b=spec.away;
  const pf=x?80:shape==='portrait'?146:150,barH=x?20:32,lf=x?26:shape==='portrait'?34:40;
  const rows=shape==='story'?spec.rows||[]:[],rh=100,gap=x?16:shape==='portrait'?40:46,parts=pf*1.02+barH;
  // The court takes every bit of height the numbers do not need.
  const ch=box.h+(x?14:0)-parts-gap-(rows.length?gap+rows.length*rh:0);
  rsShareCourt(ctx,box.x,box.y,box.w,ch,spec,box);
  let y=box.y+ch+gap+pf*.72;
  const strong=(m,n)=>m>=n?'#ffffff':C.muted;
  rsShareText(ctx,pct(a.pct),box.x,y,{font:`800 ${pf}px ${D}`,color:strong(a.pct,b.pct)});
  rsShareText(ctx,pct(b.pct),box.x+box.w,y,{font:`800 ${pf}px ${D}`,color:strong(b.pct,a.pct),align:'right'});
  rsShareText(ctx,'Win chance',box.x+box.w/2,y-pf*.24,{font:`700 ${lf}px ${F}`,color:C.muted,align:'center'});
  y+=pf*.3;
  const w=box.w,hw=Math.max(barH+3,Math.min(w-barH-3,w*a.pct/100));
  // Two teams in nearly the same color: the underdog's side goes grey.
  const tint=[a,b].map(t=>teamLineColour(t.name)),rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),[p1,p2]=tint.map(rgb);
  if(Math.hypot(...p1.map((v,i)=>v-p2[i]))<110)tint[a.pct>=b.pct?1:0]=C.grey;
  ctx.fillStyle=tint[0];ctx.beginPath();ctx.roundRect(box.x,y,hw-3,barH,barH/2);ctx.fill();
  ctx.fillStyle=tint[1];ctx.beginPath();ctx.roundRect(box.x+hw+3,y,w-hw-3,barH,barH/2);ctx.fill();
  y+=barH+gap;
  rows.forEach(([label,p,q,best],i)=>{
    const t=y+i*rh,f=n=>({font:`800 56px ${D}`,color:best===n?C.signal:C.text});
    ctx.fillStyle=C.line;ctx.fillRect(box.x,t,box.w,1.5);
    rsShareText(ctx,p,box.x,t+rh*.7,f(0));rsShareText(ctx,q,box.x+box.w,t+rh*.7,{...f(1),align:'right'});
    rsShareText(ctx,label,box.x+box.w/2,t+rh*.64,{font:`600 36px ${F}`,color:C.muted,align:'center'});
  });
}

// A Research image names the page's team filter unless its title already does.
async function rsShareRender(kind,shape,src){
  const K=RS_SHARE_KINDS[kind],spec=K&&rsShareSpec(kind,src);if(!spec)return null;
  shape=RS_SHARE_SIZES[shape]&&!K.wide?shape:'x';
  const [W,H]=RS_SHARE_SIZES[shape];
  await rsShareFonts();
  const canvas=document.createElement('canvas');canvas.width=W*RS_SHARE_SCALE;canvas.height=H*RS_SHARE_SCALE;
  const ctx=canvas.getContext('2d');ctx.scale(RS_SHARE_SCALE,RS_SHARE_SCALE);
  const label=!K.card&&!K.list&&typeof rsTeamFilterLabel==='function'?rsTeamFilterLabel():'',named=label&&typeof rrGroup==='function'&&rrGroup()&&spec.title.includes(rrText(rrGroup()));
  const cap=[K.card?spec.sub:spec.cap,label&&!named?label:''].filter(Boolean).join(' · ');
  const box=rsShareFrame(ctx,W,H,shape,{title:spec.title,cap,lead:spec.lead,duel:K.card?[spec.home.name,spec.away.name]:null});
  if(K.card)rsSharePaintGame(ctx,box,spec);else if(spec.chart)rsSharePaintChart(ctx,box,spec);else rsSharePaintLists(ctx,box,spec);
  return canvas;
}

/* The share window: a preview, the two shapes, and Share / Download / Copy.
   The PNG is made before a button is pressed, because a phone only opens its
   share sheet from inside the tap itself. */
function rsShareOpen(btn){
  const kind=btn.dataset.share,K=RS_SHARE_KINDS[kind];if(!K)return;
  const src={...btn.dataset};
  // A game names its own teams; the rest go by a short name.
  const title=(()=>{try{return K.card?.(src)?.name||K.title}catch(e){return K.title}})();
  const wrap=document.createElement('div');wrap.className='rsShare';
  const canFiles=typeof navigator.canShare==='function'&&navigator.canShare({files:[new File([''],'x.png',{type:'image/png'})]});
  const canCopy=typeof ClipboardItem!=='undefined'&&!!navigator.clipboard?.write;
  // A chart has one shape, so it has no shapes to pick from.
  wrap.innerHTML=(K.wide?'':`<div class="rsShareShapes" role="group" aria-label="Image shape">`
    +RS_SHARE_SHAPES.map(([key,label],i)=>`<button type="button" class="rsFilterChip" data-shape="${key}" aria-pressed="${i===0}">${label}</button>`).join('')+`</div>`)
    +`<div class="rsSharePreview"><img alt="" hidden><span class="rsShareWait">Drawing the image…</span></div>`
    +`<div class="rsShareActions">${canFiles?'<button type="button" class="rsShareAct rsSharePrimary" data-act="share" disabled>Share</button>':''}`
    +`<button type="button" class="rsShareAct${canFiles?'':' rsSharePrimary'}" data-act="download" disabled>Download PNG</button>`
    +(canCopy?'<button type="button" class="rsShareAct" data-act="copy" disabled>Copy image</button>':'')+`</div>`
    +`<p class="rsShareStatus" role="status" aria-live="polite"></p>`;
  rsShowDialog(`Share · ${title}`,[wrap],btn);
  const status=wrap.querySelector('.rsShareStatus'),img=wrap.querySelector('img'),wait=wrap.querySelector('.rsShareWait');
  const acts=[...wrap.querySelectorAll('.rsShareAct')];
  const state=RS_SHARE_STATE={kind,src,shape:'x',blob:null,url:null,rev:0,title};
  const draw=async()=>{
    const rev=++state.rev;state.blob=null;acts.forEach(a=>a.disabled=true);wait.hidden=false;status.textContent='';
    try{
      const canvas=await rsShareRender(kind,state.shape,src);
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
  const name=`matchday-${rsShareSlug(state.title)}-${rsShareDay()}.png`;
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
