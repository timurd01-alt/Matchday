/* Matchday stream overlays. One script draws every layout; each page sets
   <body data-layout="bug|ticker|matchup|final">.

   URL options (the studio writes them):
     sport=ncaam|ncaaf   game=auto|featured|<id>   filter=ranked|all (ticker)
     sec=6..30 (ticker page time)   chance=0 (hide Matchday's read)
     canvas=portrait (1080x1920 for TikTok LIVE; default 1920x1080)
     name=<stream name> (up to 32 characters, on the ticker and the final card)
     frame=1 (stand-in video, previews only)   control=0 (ignore the studio)
   With control on (the default), the overlay follows the studio through
   serve.py's /overlays/state: sport, game, and whether this layer is on air.

   Data: data/<sport>.json (build_overlay_data.py, rebuilt by serve.py) for the
   pregame read, and Matchday's live relay for scores, polled every 30 s.
   Nothing is typed in and nothing is invented: a game with no score yet shows none. */
(function () {
  'use strict';
  var LIVE_URL = 'https://matchday-lake-omega.vercel.app/api/live?sport=';
  var LAYER = document.body.getAttribute('data-layout');
  var q = new URLSearchParams(location.search);
  var opt = {
    sport: q.get('sport') === 'ncaaf' ? 'ncaaf' : 'ncaam',
    game: (q.get('game') || 'auto').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || 'auto',
    filter: q.get('filter') === 'all' ? 'all' : 'ranked',
    sec: Math.max(6, Math.min(30, parseInt(q.get('sec'), 10) || 10)),
    chance: q.get('chance') !== '0',
    control: q.get('control') !== '0',
    portrait: q.get('canvas') === 'portrait',
    name: String(q.get('name') || '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 32)
  };
  // A local test feed may stand in for the relay; never another site.
  var liveOverride = /^http:\/\/(127\.0\.0\.1|localhost):\d+\//.test(q.get('live') || '') ? q.get('live') : '';
  if (q.get('frame') === '1') document.body.classList.add('frame');
  // Portrait keeps every overlay inside the area TikTok leaves clear (overlay.css).
  if (opt.portrait) document.body.classList.add('portrait');

  var DATA = {}, LIVE = {}, onAir = true, rev = -1, page = 0, pageTimer = 0;
  var root = document.getElementById('o');

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function word() { return opt.sport === 'ncaaf' ? 'kickoff' : 'tip'; }
  function logo(t, size) {
    if (t.logo) return '<img class="lg" src="../team-logos/' + esc(t.logo) + '" width="' + size + '" height="' + size + '" alt="">';
    var letters = String(t.short || t.name || '?').split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
    return '<span class="mark" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.34) + 'px">' + esc(letters) + '</span>';
  }
  function rankRec(t) {
    var parts = [];
    if (t.rank) parts.push('#' + t.rank);
    if (t.record) parts.push(t.record);
    return parts.join(' · ');
  }
  function when(iso, withDay) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var day = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    var time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
    return withDay ? day + ' · ' + time : time;
  }
  function shortDay(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('en-US', { weekday: 'short' });
  }

  /* ---------------------------------------------------------------- game state */
  function view(g) {
    var x = g.live_id ? LIVE[g.live_id] : null;
    var v = { g: g, state: 'pre', a: null, h: null, p: '', c: '' };
    if (x && isFinite(x.a) && isFinite(x.h) && x.a !== null && x.h !== null) {
      v.a = g.flip ? x.h : x.a;
      v.h = g.flip ? x.a : x.h;
      v.state = x.s === 'final' ? 'final' : 'live';
      v.p = String(x.p || '').trim();
      v.c = String(x.c || '').trim().replace(/^0(\d:)/, '$1');
    } else if (g.final) {
      v.state = 'final'; v.a = g.final.a; v.h = g.final.h;
    } else if (Date.parse(g.kickoff) <= Date.now()) {
      // Tipped off with no score from the relay yet. After four hours it is over;
      // its final arrives with the site's next data update, and nothing is guessed.
      v.state = Date.now() - Date.parse(g.kickoff) < 4 * 3600e3 ? 'started' : 'ended';
    }
    v.favA = g.pct_away > g.pct_home;
    v.fav = v.favA ? g.away : g.home;
    v.favPct = v.favA ? g.pct_away : g.pct_home;
    if (v.state === 'final') {
      v.winA = v.a > v.h;
      v.hit = v.a !== v.h && v.winA === v.favA;
    }
    return v;
  }
  function period(v) {
    var p = v.p.toUpperCase();
    if (!p) return { top: 'Live', clock: '' };
    if (/^HALF/.test(p)) return { top: 'Halftime', clock: '' };
    if (/^(END|FINAL)/.test(p)) return { top: p.charAt(0) + p.slice(1).toLowerCase(), clock: '' };
    var unit = /^\d(ST|ND|RD|TH)$/.test(p) ? (opt.sport === 'ncaam' ? ' half' : ' qtr') : '';
    // "2nd half", not "2ND half": the bug and ticker set it in capitals themselves.
    var name = unit ? p.toLowerCase() : p;
    if (!v.c || /^0?0:00$/.test(v.c)) return { top: 'End ' + name + unit, clock: '' };
    return { top: name + unit, clock: v.c };
  }
  function ot(v) { var m = /(\d?OT)/i.exec(v.p); return m ? m[1].toUpperCase() : ''; }
  function best(g) { return Math.min(g.away.rank || 999, g.home.rank || 999); }

  function games() { return (DATA[opt.sport] && DATA[opt.sport].games) || []; }
  function pick() {
    var list = games(), want = opt.game, data = DATA[opt.sport] || {};
    if (want !== 'auto' && want !== 'featured') {
      for (var i = 0; i < list.length; i++) if (list[i].id === want) return list[i];
    }
    var featured = null;
    for (var j = 0; j < list.length; j++) if (list[j].id === data.featured) featured = list[j];
    if (want === 'featured') return featured;
    // auto: the biggest game in progress, else the featured game, else the next ranked game.
    var live = list.filter(function (g) { var s = view(g).state; return s === 'live' || s === 'started'; });
    if (featured && live.indexOf(featured) >= 0) return featured;
    if (live.length) return live.sort(function (x, y) { return best(x) - best(y); })[0];
    if (featured) return featured;
    var next = list.filter(function (g) { return Date.parse(g.kickoff) > Date.now(); }).sort(function (x, y) { return best(x) - best(y); });
    return next[0] || null;
  }

  /* ---------------------------------------------------------------- layouts */
  function bug() {
    var g = pick();
    if (!g) return '';
    var v = view(g), started = v.state !== 'pre';
    function team(t, s) {
      return '<div class="t">' + logo(t, 52) + '<div style="min-width:0"><b class="dsp fit">' + esc(t.short) + '</b><small>' + esc(rankRec(t)) + '</small></div>' +
        '<span class="dsp sc">' + (s == null ? '' : esc(s)) + '</span></div>';
    }
    var clk;
    if (v.state === 'live') {
      var p = period(v);
      clk = '<span class="live">LIVE</span><span class="meta">' + esc(p.top) + '</span>' + (p.clock ? '<span class="dsp">' + esc(p.clock) + '</span>' : '');
    } else if (v.state === 'final') {
      clk = '<span class="dsp">Final</span>' + (ot(v) ? '<span class="meta">' + ot(v) + '</span>' : '');
    } else if (v.state === 'started') {
      clk = '<span class="live">LIVE</span><span class="meta">Score soon</span>';
    } else if (v.state === 'ended') {
      clk = '<span class="dsp">Final</span><span class="meta">Score soon</span>';
    } else {
      clk = '<span class="meta">' + esc(shortDay(g.kickoff)) + '</span><span class="dsp">' + esc(when(g.kickoff).replace(/ [A-Z]{2,4}$/, '')) + '</span>';
    }
    var strip = '';
    if (opt.chance) {
      var head = v.state === 'pre' ? 'Matchday win chance' : (v.state === 'final' || v.state === 'ended') ? 'Matchday had' : 'Matchday before ' + word();
      strip = '<div class="strip"><img src="mark-64.png" width="28" height="28" alt="" style="border-radius:6px"><span class="lbl">' + head + '</span>' +
        '<span class="dsp">' + esc(v.fav.short) + '</span><span class="dsp win">' + v.favPct.toFixed(1) + '%</span>' +
        (v.state === 'final' && v.a !== v.h ? '<i class="' + (v.hit ? 'ok' : 'no') + '">' + (v.hit ? '✓' : '✗') + '</i>' : '') + '</div>';
    }
    return '<div id="bug" class="P"><div class="g">' + team(g.away, started ? v.a : null) + team(g.home, started ? v.h : null) +
      '<div class="clk">' + clk + '</div></div>' + strip + '</div>';
  }

  function tickerItem(v) {
    var g = v.g, st, sa = '', sh = '', ca = '', ch = '', md = '';
    if (v.state === 'live' || v.state === 'started') {
      var p = period(v);
      st = '<span class="live">LIVE</span>' + esc(v.state === 'started' ? '' : (p.top + (p.clock ? ' ' + p.clock : '')));
      sa = v.a == null ? '' : v.a; sh = v.h == null ? '' : v.h;
      if (opt.chance) md = '<div class="md">Before ' + word() + '<br><b>' + esc(v.fav.short) + '</b> <span class="win">' + Math.round(v.favPct) + '%</span></div>';
    } else if (v.state === 'final') {
      st = 'Final' + (ot(v) ? '<span>' + ot(v) + '</span>' : '');
      sa = v.a; sh = v.h; ca = v.winA ? '' : 'mut'; ch = v.winA ? 'mut' : '';
      if (opt.chance) md = '<div class="md">Matchday had<br><b>' + esc(v.fav.short) + '</b> <span class="win">' + Math.round(v.favPct) + '%</span> ' +
        (v.a !== v.h ? '<i class="' + (v.hit ? 'ok' : 'no') + '">' + (v.hit ? '✓' : '✗') + '</i>' : '') + '</div>';
    } else {
      st = esc(shortDay(g.kickoff)) + '<span>' + esc(when(g.kickoff)) + '</span>';
      if (opt.chance) { sa = Math.round(g.pct_away) + '%'; sh = Math.round(g.pct_home) + '%'; ca = v.favA ? 'win' : ''; ch = v.favA ? '' : 'win'; }
    }
    function side(t, s, c) {
      return '<span class="sd"><span class="rk">' + (t.rank && t.rank <= 25 ? t.rank : '') + '</span>' + logo(t, 38) +
        '<span class="dsp tn fit ' + c + '">' + esc(t.short) + '</span><span class="dsp sc ' + c + '">' + esc(s) + '</span></span>';
    }
    return '<div class="it"><div class="st">' + st + '</div>' + side(g.away, sa, ca) + side(g.home, sh, ch) + md + '</div>';
  }
  function tickerList() {
    var now = Date.now(), list = games().map(view);
    function inWindow(v) {
      var k = Date.parse(v.g.kickoff);
      if (v.state === 'live' || v.state === 'started') return true;
      if (v.state === 'ended') return false;
      if (v.state === 'final') return now - k < 30 * 3600e3;
      return k - now < 30 * 3600e3;
    }
    list = list.filter(inWindow);
    var ranked = list.filter(function (v) { return best(v.g) <= 25; });
    if (opt.filter === 'ranked' && ranked.length >= 3) list = ranked;
    var order = { live: 0, started: 0, final: 1, ended: 1, pre: 2 };
    return list.sort(function (x, y) {
      return (order[x.state] - order[y.state]) ||
        (x.state === 'final' ? Date.parse(y.g.kickoff) - Date.parse(x.g.kickoff) : 0) ||
        (x.state === 'pre' ? Date.parse(x.g.kickoff) - Date.parse(y.g.kickoff) : 0) ||
        (best(x.g) - best(y.g));
    }).slice(0, 40);
  }
  function tickerBrand() {
    // A stream name leads; Matchday stays credited under it. Portrait has room for the mark only.
    var mark = '<img src="mark-64.png" width="44" height="44" alt="">';
    if (opt.portrait) return '<div class="bc"><div class="brand">' + mark + '</div></div>';
    var text = opt.name ? '<span class="nm"><b class="dsp fit">' + esc(opt.name) + '</b><small>Scores · Matchday</small></span>' : 'Matchday';
    return '<div class="bc"><div class="brand">' + mark + text + '</div></div>';
  }
  function ticker() {
    var items = tickerList();
    if (!items.length) return '';
    // Lay every item out once, then split into pages that fit the bar.
    var html = items.map(tickerItem);
    root.innerHTML = '<div id="tk" class="P" style="visibility:hidden">' + tickerBrand() +
      '<div class="items">' + html.join('') + '</div><div class="pg">0/0</div></div>';
    var box = root.querySelector('.items'), room = box.clientWidth, pages = [[]], used = 0;
    [].forEach.call(box.children, function (el, i) {
      var w = el.getBoundingClientRect().width;
      if (used + w > room && pages[pages.length - 1].length) { pages.push([]); used = 0; }
      pages[pages.length - 1].push(html[i]); used += w;
    });
    page = page % pages.length;
    return '<div id="tk" class="P">' + tickerBrand() +
      '<div class="items paged">' + pages[page].join('') + '</div>' + (pages.length > 1 ? '<div class="pg">' + (page + 1) + '/' + pages.length + '</div>' : '') + '</div>';
  }

  function matchup() {
    var g = pick();
    if (!g) return '';
    var v = view(g), label = (DATA[opt.sport] || {}).label || '';
    function tm(t, cls) {
      return '<div class="tm ' + cls + '">' + logo(t, 92) + '<div><b class="dsp fit">' + esc(t.short) + '</b><small>' + esc(rankRec(t)) + '</small></div></div>';
    }
    var mid;
    if (v.state === 'live' || v.state === 'final') {
      var p = v.state === 'final' ? 'Final' + (ot(v) ? ' · ' + ot(v) : '') : (function (x) { return x.top + (x.clock ? ' · ' + x.clock : ''); })(period(v));
      mid = '<div class="meta">' + esc(p) + '</div><b class="dsp">' + esc(v.a) + '–' + esc(v.h) + '</b>';
    } else if (g.proj_away != null && g.proj_home != null) {
      mid = '<div class="meta">Projected</div><b class="dsp">' + esc(g.proj_away) + '–' + esc(g.proj_home) + '</b>';
    } else mid = '';
    var chance = opt.chance ? '<div class="ch"><span class="dsp ' + (v.favA ? 'win' : 'mut') + '">' + g.pct_away.toFixed(1) + '%</span><div class="mid2"><div class="meta">Matchday win chance' +
      (v.state === 'pre' ? '' : ' · before ' + word()) + '</div><div class="bar"><b class="' + (v.favA ? 'fav' : '') + '" style="flex:' + g.pct_away + '"></b><b class="' + (v.favA ? '' : 'fav') + '" style="flex:' + g.pct_home + '"></b></div></div>' +
      '<span class="dsp ' + (v.favA ? 'mut' : 'win') + '">' + g.pct_home.toFixed(1) + '%</span></div>' : '<div style="height:18px"></div>';
    return '<div id="mu" class="P"><div class="strip"><div class="brand"><img src="mark-64.png" width="36" height="36" alt="">Matchday Terminal</div>' +
      '<span class="lbl">' + esc(label) + '</span><span class="meta">' + esc(when(g.kickoff, true)) + '</span></div>' +
      '<div class="vs">' + tm(g.away, 'a') + '<div class="mid">' + mid + '</div>' + tm(g.home, 'h') + '</div>' + chance + '</div>';
  }

  function final() {
    var g = pick();
    if (!g) return '';
    var v = view(g), label = (DATA[opt.sport] || {}).label || '';
    var head = v.state === 'final' ? 'Final' + (ot(v) ? ' · ' + ot(v) : '') : v.state === 'live' ? (function (x) { return x.top + (x.clock ? ' · ' + x.clock : ''); })(period(v)) : v.state === 'started' ? 'Live' : v.state === 'ended' ? 'Final' : 'Up next';
    function row(t, s, lo) {
      return '<div class="row' + (lo ? ' lo' : '') + '">' + logo(t, 84) + '<div style="min-width:0"><b class="dsp fit">' + esc(t.short) + '</b><small>' + esc(rankRec(t)) + '</small></div>' +
        '<span class="dsp sc">' + (s == null ? '' : esc(s)) + '</span></div>';
    }
    var done = v.state === 'final';
    var foot = '';
    if (opt.chance) {
      foot = '<div class="ft"><div><span class="lbl">' + (done ? 'Matchday had' : 'Matchday win chance') + '</span><div class="v"><span class="dsp fit">' + esc(v.fav.short) + '</span>' +
        '<span class="dsp win">' + v.favPct.toFixed(1) + '%</span>' + (done && v.a !== v.h ? '<i class="' + (v.hit ? 'ok' : 'no') + '">' + (v.hit ? '✓' : '✗') + '</i>' : '') + '</div></div>' +
        '<div><span class="lbl">Projected</span><div class="v"><span class="dsp">' + (g.proj_away != null ? esc(g.proj_away) + '–' + esc(g.proj_home) : '—') + '</span></div></div></div>';
    }
    return '<div id="fin" class="P"><div class="strip hd"><span class="dsp">' + esc(head) + '</span><span class="meta">' + esc(when(g.kickoff, true)) + '<span class="sp"> · ' + esc(label) + '</span></span></div>' +
      row(g.away, v.a, done && !v.winA) + row(g.home, v.h, done && v.winA) + foot +
      '<div class="strip brandrow">' + (opt.name ? '<b class="dsp fit nm">' + esc(opt.name) + '</b>' : '') +
      '<div class="brand"><img src="mark-64.png" width="34" height="34" alt="">Matchday Terminal</div><span class="meta">matchdayterminal.com</span></div></div>';
  }

  var LAYOUTS = { bug: bug, ticker: ticker, matchup: matchup, final: final };
  function draw() {
    var html = onAir && DATA[opt.sport] ? LAYOUTS[LAYER]() : '';
    // The ticker lays itself out to measure, so it is always redrawn; the rest only on change.
    if (LAYER === 'ticker' || html !== last) { root.innerHTML = html; last = html; fitText(); }
    document.body.setAttribute('data-ready', '1');
  }
  var last = null;
  // A long name ("Bethune-Cookman") steps down in size until it fits, to 60% at most,
  // and only then is cut with an ellipsis.
  function fitText() {
    [].forEach.call(root.querySelectorAll('.fit'), function (el) {
      var base = parseFloat(getComputedStyle(el).fontSize), size = base;
      while (el.scrollWidth > el.clientWidth + 1 && size > base * 0.6) {
        size -= 2;
        el.style.fontSize = size + 'px';
      }
    });
  }

  /* ---------------------------------------------------------------- feeds */
  function loadData(sport) {
    return fetch('data/' + sport + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.games) DATA[sport] = d; }).catch(function () { /* keep the last copy */ });
  }
  function loadLive() {
    var sport = opt.sport, url = liveOverride || LIVE_URL + sport;
    return fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.games && sport === opt.sport) LIVE = d.games; }).catch(function () { /* keep the last scores */ });
  }
  function loadState() {
    if (!opt.control) return Promise.resolve();
    return fetch('state', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (s) {
      if (!s || s.rev === rev) return;
      rev = s.rev;
      var sportChanged = s.sport && s.sport !== opt.sport;
      if (s.sport) opt.sport = s.sport;
      if (s.game) opt.game = s.game;
      onAir = !(s.show && s.show[LAYER] === false);
      if (sportChanged) { LIVE = {}; return Promise.all([loadData(opt.sport), loadLive()]); }
    }).catch(function () { opt.control = false; /* not served by serve.py: run on the URL alone */ });
  }

  Promise.all([loadState()]).then(function () { return Promise.all([loadData(opt.sport), loadLive()]); }).then(draw);
  // Sizes and ticker pages are measured, so measure again once the fonts have arrived.
  if (document.fonts) document.fonts.ready.then(function () { last = null; draw(); });
  setInterval(function () { loadState().then(draw); }, 2000);
  setInterval(function () { loadLive().then(draw); }, 30000);
  setInterval(function () { loadData(opt.sport).then(draw); }, 5 * 60000);
  if (LAYER === 'ticker') pageTimer = setInterval(function () { page++; draw(); }, opt.sec * 1000);
})();
