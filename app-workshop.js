// ---- Workshop (1226F) ------------------------------------------------------
// What is being built and how fans can help. It replaced the Roadmap page; why
// some things aren't on the site is on How it works. Edit the lists here.
(function(){
  const X='https://x.com/MatchdayTRM';
  const BUILDING=[
    ['Now',[['Sign in with Google','Keep your profile and picks on every device. In testing.'],['A simpler menu and Home','Everything easier to find.'],['Connected games','Go from a game to its teams, its debate and its room.']]],
    ['Planned',[['Fan Top 25','Rank the teams each week.'],["Women's college basketball",'The next sport on the list.'],['More frequent forecasts','Updated as results come in.'],['Download your data','Your picks and profile as a file.']]],
    ['Exploring',[['Fan-made rooms','Your own version of the Lounge.'],['A phone app','The same site, installable.'],['More sports','Each needs a licensed source.']]]];
  const LAUNCHER=[['Overlays','Live scores on screen while you watch or stream'],['Widgets','Your teams, always on your desktop'],['Rooms','Fan-made hangouts to visit'],['Themes and packs','Looks, art and sounds to download']];
  // An idea is a Talk discussion in the Matchday category, so others can answer it.
  window.workshopIdea=function(){Object.assign(TALK_DRAFT.start,{board:'matchday',format:'open',tags:[]});talkStartOpen(true)};
  window.renderWorkshop=function(){
    const host=document.getElementById('view-workshop');if(!host)return;
    host.innerHTML=`<div class="vhead pageHead" role="heading" aria-level="1">Workshop</div>
      <p class="wsLead">Matchday is one person's project, built in the open. See what's coming, and help shape it.</p>
      <section aria-labelledby="wsHelp"><h2 class="wsH" id="wsHelp">Help build Matchday</h2><div class="wsThree">
        <div class="wsHelp ws-idea"><h3>Share an idea</h3><p>What would make following your team better? Other fans can weigh in.</p><button type="button" class="wsBtn" onclick="workshopIdea()">Post an idea</button></div>
        <div class="wsHelp ws-test"><h3>Test something new</h3><p>Google sign-in works and needs people to try it before it opens to everyone.</p><a class="wsBtn" href="qa.html#testers">Help test it</a></div>
        <div class="wsHelp ws-art"><h3>Make art</h3><p>Draw something for the Lounge, trophies or profile backdrops.</p><a class="wsBtn" href="${X}" target="_blank" rel="noopener">Message us on X</a></div>
      </div></section>
      <section aria-labelledby="wsNow"><h2 class="wsH" id="wsNow">What we're building</h2><div class="wsThree">${BUILDING.map(([name,items])=>`<div class="wsBox"><h3 class="wsStage">${name}</h3><ul>${items.map(([b,s])=>`<li><b>${b}</b><small>${s}</small></li>`).join('')}</ul></div>`).join('')}</div></section>
      <section class="wsLaunch" aria-labelledby="wsLaunchName"><div><span class="wsSoon">Future idea</span><h2 id="wsLaunchName">The Matchday Launcher</h2><p>A free desktop app for everything fans make. Find it in the Workshop, download it and run it on game day.</p>
        <ul class="wsParts">${LAUNCHER.map(([b,s])=>`<li><b>${b}</b><small>${s}</small></li>`).join('')}</ul></div>
        <div class="wsWin" aria-hidden="true"><div class="wsBar"><i></i><i></i><i></i><span>Matchday Launcher</span></div><div class="wsBody"><div class="wsSide"><b>Library</b><span>Overlays</span><span>Widgets</span><span>Rooms</span><span>Themes</span></div>
          <div class="wsTiles"><div class="ws-score"><em>7</em><em>0</em><b>Score overlay</b></div><div class="ws-rank"><u></u><u></u><u></u><u></u><b>Rankings widget</b></div><div class="ws-room"><b>Fan-made room</b></div><div class="ws-theme"><b>Theme pack</b></div></div></div></div></section>
      <div class="wsTwo"><section class="wsBox"><h2>Waiting on a data source</h2><p>Player pages, injury reports, play-by-play and in-game win chances.</p></section><section class="wsBox"><h2>Not planned</h2><p>Betting tips, ads, paid tiers and private messages.</p></section></div>`;
  };
})();
