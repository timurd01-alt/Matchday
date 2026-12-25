// ---- Workshop (1226F) ------------------------------------------------------
// What is being built and how fans can help. It replaced the Roadmap page; why
// some things aren't on the site is on How it works. Edit the lists here.
(function(){
  const X='https://x.com/MatchdayTRM';
  const BUILDING=[
    ['Now',[['Sign in with Google','Keep your profile and picks on every device. In testing.'],['Connected games','Go from a game to its teams, its debate and its room.']]],
    ['Planned',[["Women's college basketball",'The next sport on the list.'],['More frequent forecasts','Updated as results come in.'],['Download your data','Your picks and profile as a file.']]],
    ['Exploring',[['A phone app','The same site, installable.'],['More sports','Each needs a licensed source.']]]];
  const LAUNCHER=[['Overlays','Live scores on screen while you watch or stream'],['Widgets','Your teams, always on your desktop'],['Rooms','Fan-made hangouts to visit'],['Themes and packs','Looks, art and sounds to download']];
  // Each theme: name, color, text on it, dark shade. A tap recolors the small
  // screen only; nothing is saved and the site itself never changes.
  const THEMES=[['Lime','#b4d62c','#0b0f06','#26330a'],['Blue','#4c9bff','#04101f','#0f2f5c'],['Red','#ff5a5f','#1c0405','#561318'],['Orange','#ff8f33','#1c0c00','#5a2a08'],['Purple','#a98bff','#0f0722','#34206e'],['Gold','#f0c040','#1a1200','#4f3b08']];
  // Examples of what a fan could build, not things that exist.
  const TOOLS=[['Game day countdown','<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M9.5 2.5h5"/>'],['Road trip planner','<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'],['Rivalry tracker','<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 3 1 5 3.4 5.3M17 5h3c0 3-1 5-3.4 5.3M12 14v4M8.5 20.5h7"/>'],['Watch party list','<path d="M9.5 6.5H20M9.5 12H20M9.5 17.5H20M4 6.5l1 1 2-2M4 12l1 1 2-2M4 17.5l1 1 2-2"/>']];
  let theme=0;
  const themeVars=()=>{const [,t,k,d]=THEMES[theme];return `--t:${t};--k:${k};--d:${d}`};
  window.workshopTheme=function(i){
    if(!THEMES[i])return;theme=i;
    document.querySelector('#view-workshop .wsMini').style.cssText=themeVars();
    document.querySelectorAll('#view-workshop .wsSw button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
  };
  // The sample order is our own top five for the sport on screen, not fan votes.
  function sampleTop(){
    const t=currentSportKey()==='ncaam'?(typeof MATCHDAY_NCAAM_RANKINGS!=='undefined'?MATCHDAY_NCAAM_RANKINGS:null):(typeof MATCHDAY_CFB_RANKINGS!=='undefined'?MATCHDAY_CFB_RANKINGS:null);
    const names=(t?.rankings||[]).slice(0,5).map(r=>r.name);
    return names.length===5?names:[1,2,3,4,5].map(n=>`Your No. ${n}`);
  }
  function ideasHTML(){
    return `<section aria-labelledby="wsIdeas"><h2 class="wsH" id="wsIdeas">Ideas in development</h2><div class="wsLab">
      <div class="wsLabTheme"><div class="wsLabText"><span class="wsTag">Preview</span><h3>Color themes</h3><p>Tap a color to see it on Matchday. Only a preview for now.</p>
        <div class="wsSw" role="group" aria-label="Preview a color">${THEMES.map(([name,c],i)=>`<button type="button" style="--c:${c}" aria-label="${name}" aria-pressed="${i===theme}" onclick="workshopTheme(${i})"></button>`).join('')}</div></div>
        <div class="wsMini" style="${themeVars()}" aria-hidden="true"><div><div class="wsMiniNav"><b>Home</b><span>Games</span><span>Explore</span><i></i></div><div class="wsMiniBody"><div class="wsMiniGame"><small>Big game</small><strong>Rivalry week</strong><span>Make your pick</span></div><div class="wsMiniRows"><small>Rankings</small><u style="--w:96%"></u><u style="--w:80%"></u><u style="--w:66%"></u><u style="--w:50%"></u></div></div></div></div></div>
      <div class="wsLabRank"><div class="wsLabPic" aria-hidden="true">${sampleTop().map((n,i)=>`<div class="wsPos${i===2?' up':''}"><em>${i+1}</em>${esc(n)}<i>&#8597;</i></div>`).join('')}</div><div class="wsLabText"><span class="wsTag">Planned</span><h3>Fan Top 25</h3><p>Put the teams in your order each week and see where fans disagree.</p></div></div>
      <div class="wsLabRoom"><div class="wsLabPic"><img src="assets/lounge/main-live.webp" alt="" loading="lazy" decoding="async"></div><div class="wsLabText"><span class="wsTag">Exploring</span><h3>Fan-made rooms</h3><p>Your own version of the Lounge, with your colors on the wall.</p></div></div>
      <div class="wsLabTools"><div class="wsLabPic" aria-hidden="true">${TOOLS.map(([name,path])=>`<div class="wsTool"><svg viewBox="0 0 24 24">${path}</svg><b>${name}</b></div>`).join('')}</div><div class="wsLabText"><span class="wsTag">Exploring</span><h3>Fan-made tools</h3><p>Small extras built by fans, each one checked before anyone can use it.</p></div></div>
    </div></section>`;
  }
  // An idea is a Talk discussion in the Matchday category, so others can answer it.
  window.workshopIdea=function(){Object.assign(TALK_DRAFT.start,{board:'matchday',format:'open',tags:[]});talkStartOpen(true)};
  window.renderWorkshop=function(){
    const host=document.getElementById('view-workshop');if(!host)return;
    host.innerHTML=`<div class="vhead pageHead" role="heading" aria-level="1">Workshop <span class="betaTag" title="The Workshop is in beta">Beta</span></div>
      <p class="wsLead">Matchday is one person's project, built in the open. See what's coming, and help shape it.</p>
      <section aria-labelledby="wsHelp"><h2 class="wsH" id="wsHelp">Help build Matchday</h2><div class="wsThree">
        <div class="wsHelp ws-idea"><h3>Share an idea</h3><p>What would make following your team better? Other fans can weigh in.</p><button type="button" class="wsBtn" onclick="workshopIdea()">Post an idea</button></div>
        <div class="wsHelp ws-test"><h3>Test something new</h3><p>Google sign-in works and needs people to try it before it opens to everyone.</p><a class="wsBtn" href="qa.html#testers">Help test it</a></div>
        <div class="wsHelp ws-art"><h3>Make art</h3><p>Draw something for the Lounge, trophies or profile backdrops.</p><a class="wsBtn" href="${X}" target="_blank" rel="noopener">Message us on X</a></div>
      </div></section>
      ${ideasHTML()}
      <section aria-labelledby="wsNow"><h2 class="wsH" id="wsNow">What we're building</h2><div class="wsThree">${BUILDING.map(([name,items])=>`<div class="wsBox"><h3 class="wsStage">${name}</h3><ul>${items.map(([b,s])=>`<li><b>${b}</b><small>${s}</small></li>`).join('')}</ul></div>`).join('')}</div></section>
      <section class="wsLaunch" aria-labelledby="wsLaunchName"><div><span class="wsSoon">Future idea</span><h2 id="wsLaunchName">The Matchday Launcher</h2><p>A free desktop app for everything fans make. Find it in the Workshop, download it and run it on game day.</p>
        <ul class="wsParts">${LAUNCHER.map(([b,s])=>`<li><b>${b}</b><small>${s}</small></li>`).join('')}</ul></div>
        <div class="wsWin" aria-hidden="true"><div class="wsBar"><i></i><i></i><i></i><span>Matchday Launcher</span></div><div class="wsBody"><div class="wsSide"><b>Library</b><span>Overlays</span><span>Widgets</span><span>Rooms</span><span>Themes</span></div>
          <div class="wsTiles"><div class="ws-score"><em>7</em><em>0</em><b>Score overlay</b></div><div class="ws-rank"><u></u><u></u><u></u><u></u><b>Rankings widget</b></div><div class="ws-room"><b>Fan-made room</b></div><div class="ws-theme"><b>Theme pack</b></div></div></div></div></section>
      <div class="wsTwo"><section class="wsBox"><h2>Waiting on a data source</h2><p>Player pages, injury reports, play-by-play and in-game win chances.</p></section><section class="wsBox"><h2>Not planned</h2><p>Betting tips and private messages.</p></section></div>`;
  };
})();
