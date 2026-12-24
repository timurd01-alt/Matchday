// ---- Compare, in Research (1227E) ------------------------------------------
// Everything under the Compare card: how the two teams rate, where one has the
// edge, and each offense against the other defense. Reads the published
// rankings and team profiles only; it forecasts nothing of its own.
// A row: [label, the defense's side of it, offense field, higher is better,
// defense field, higher is better, format].
const COMPARE={
  ncaam:{profiles:()=>typeof MATCHDAY_TRDLAB_NCAAM_PROFILES!=='undefined'?MATCHDAY_TRDLAB_NCAAM_PROFILES:null,pace:['tempo','possessions a game'],rows:[
    ['Shooting','Shooting defense','efg',1,'def_efg',0,'%'],
    ['Ball security','Forcing turnovers','tov_rate',0,'def_tov_rate',1,'%'],
    ['Offensive rebounds','Defensive rebounds','orb_rate',1,'def_orb_rate',0,'%'],
    ['Getting to the line','Defending without fouling','ft_rate',1,'def_ft_rate',0,'%']]},
  ncaaf:{profiles:()=>typeof MATCHDAY_TRDLAB_TEAM_PROFILES!=='undefined'?MATCHDAY_TRDLAB_TEAM_PROFILES:null,pace:['snaps_per_game','plays a game'],rows:[
    ['Running','Stopping the run','rush_epa_adj',1,'def_rush_epa_adj',0,''],
    ['Passing','Stopping the pass','pass_epa_adj',1,'def_pass_epa_adj',0,''],
    ['Staying on schedule','Getting early stops','success_rate_adj',1,'def_success_rate_allowed_adj',0,'%'],
    ['Big plays','Preventing big plays','explosive_rate',1,'def_explosive_rate',0,'%']]}
};
function compareNum(v){return v!=null&&v!==''&&Number.isFinite(Number(v))?Number(v):null}
// A team's place among the rows that have the number; ties share the better one.
function comparePlace(rows,key,high,row){
  const own=compareNum(row?.[key]);if(own==null)return null;
  const all=rows.map(r=>compareNum(r[key])).filter(v=>v!=null);
  return {rank:1+all.filter(v=>high?v>own:v<own).length,of:all.length,value:own};
}
// A dark school's bar would vanish into its track (Notre Dame's navy), so the
// colour is lightened until it stands out.
function compareBarColour(name){
  const from=teamRowColour(name),v=[1,3,5].map(i=>parseInt(from.slice(i,i+2),16));
  for(let k=0;k<=.8;k+=.05){
    const hex='#'+v.map(x=>Math.round(x+(255-x)*k).toString(16).padStart(2,'0')).join('');
    if(_contrast(hex,'#1b2430')>=2.2)return hex;
  }
  return '#9aa7b6';
}
function compareRowHTML(label,x,y,show,ca,cb,rankFirst){
  const bar=(p,c,cls)=>`<u class="${cls}" aria-hidden="true" style="--c:${c}"><i style="width:${Math.max(4,100*(p.of-p.rank+1)/p.of).toFixed(0)}%"></i></u>`;
  const num=(p,cls,best)=>`<b class="${cls}${best?' best':''}">${rankFirst?`#${p.rank}<small>${show(p.value)}</small>`:`${show(p.value)}<small>#${p.rank}</small>`}</b>`;
  return `<li>${num(x,'',x.rank<y.rank)}${bar(x,ca,'')}<span>${label}</span>${bar(y,cb,'r')}${num(y,'r',y.rank<x.rank)}</li>`;
}
function compareMoreHTML(part,t,a,b){
  const C=COMPARE[t.key];if(!C)return '';
  const ca=teamRowColour(a.name),cb=teamRowColour(b.name),na=homeShort(a.name),nb=homeShort(b.name);
  if(part==='table'){
    const rows=[['Rating','rating',1],['Points scored','adj_o',1],['Points allowed','adj_d',0],['Schedule','sos',1]].map(([label,key,high])=>{
      const x=comparePlace(t.rows,key,high,a),y=comparePlace(t.rows,key,high,b);
      return x&&y?compareRowHTML(label,x,y,v=>v.toFixed(1),compareBarColour(a.name),compareBarColour(b.name),false):'';
    }).join('');
    return rows?`<ul class="cmpRows">${rows}</ul>`:'';
  }
  // Rates from last season would describe other players.
  const doc=C.profiles(),now=doc&&(doc.factors_season==null||doc.factors_season===doc.season)?doc.teams||{}:{};
  const flat=n=>now[n]?{...now[n],...(now[n].style||{})}:null,pool=t.rows.map(r=>flat(r.name)).filter(Boolean);
  const pa=flat(a.name),pb=flat(b.name),edges=[];
  const ball=(o,d,on,dn,oc,dc,ob,db)=>{
    const rows=C.rows.map(([label,stop,ok,oh,dk,dh,unit])=>{
      const x=comparePlace(pool,ok,oh,o),y=comparePlace(pool,dk,dh,d);if(!x||!y)return '';
      if(x.rank!==y.rank)edges.push({gap:Math.abs(x.rank-y.rank),who:x.rank<y.rank?on:dn,c:x.rank<y.rank?oc:dc,what:x.rank<y.rank?label:stop,how:`${on} offense #${x.rank}, ${dn} defense #${y.rank}`});
      return compareRowHTML(label,x,y,v=>unit==='%'?`${(100*v).toFixed(1)}%`:`${v<0?'−':'+'}${Math.abs(v).toFixed(2)}`,ob,db,true);
    }).join('');
    return rows?`<section class="cmpBox"><h3>When ${esc(on)} has the ball</h3><div class="cmpHead"><span>Offense</span><span>${esc(dn)} defense</span></div><ul class="cmpRows">${rows}</ul></section>`:'';
  };
  const boxes=pa&&pb?ball(pa,pb,na,nb,ca,cb,compareBarColour(a.name),compareBarColour(b.name))+ball(pb,pa,nb,na,cb,ca,compareBarColour(b.name),compareBarColour(a.name)):'';
  const top=edges.sort((x,y)=>y.gap-x.gap).slice(0,3);
  const [key,unit]=C.pace,xa=compareNum(pa?.[key]),xb=compareNum(pb?.[key]);
  const pace=xa!=null&&xb!=null?`<section class="cmpBox"><h3>Pace</h3><p class="cmpPair"><b>${xa.toFixed(1)}</b><span>${unit}</span><b>${xb.toFixed(1)}</b></p></section>`:'';
  const last=r=>String(r.recent_form||'').replace(/[^WL]/g,'').slice(-5).split('').filter(Boolean);
  const form=r=>`<span class="homeYourForm" role="img" aria-label="${esc(homeShort(r.name))}, newest last: ${last(r).map(x=>x==='W'?'won':'lost').join(', ')}">${last(r).map(x=>`<i class="${x.toLowerCase()}" aria-hidden="true">${x}</i>`).join('')}</span>`;
  const five=last(a).length&&last(b).length?`<section class="cmpBox"><h3>Last five</h3><p class="cmpPair">${form(a)}<span>${esc(a.record||'')} · ${esc(b.record||'')}</span>${form(b)}</p></section>`:'';
  return (top.length?`<h3 class="cmpEdgeHead">Where the edge is</h3><div class="cmpEdges" style="--n:${top.length}">${top.map(e=>`<div style="--c:${e.c}"><small>${esc(e.who)} edge</small><strong>${e.what}</strong><p>${esc(e.how)}</p></div>`).join('')}</div>`:'')
    +(boxes?`<div class="cmpTwo">${boxes}</div>`:'')+(pace||five?`<div class="cmpTwo">${pace}${five}</div>`:'');
}
