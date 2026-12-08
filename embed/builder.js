/* The Embed Matchday page: pick a widget, make it yours, preview it live, copy the iframe code.
   The preview is the real widget page; the code's height is measured from it. */
(function () {
  'use strict';
  var PUBLIC = 'https://matchdayterminal.com/embed/';
  var TITLES = { ratings: 'Ratings table', game: 'Game card' };
  var state = { widget: 'ratings', sport: 'ncaam', n: '10', theme: 'dark', width: '360', game: 'featured',
    data: 'matchday', src: '', source: '', sourceUrl: '', title: '', accent: '', hide: {} };
  var frame = document.getElementById('preview');
  var code = document.getElementById('code');
  var pick = document.getElementById('gamePick');
  var note = document.getElementById('copied');
  var accentPick = document.getElementById('accentPick');
  var height = 600;
  var timer = 0;

  function https(v) {
    try { var u = new URL(v); return u.protocol === 'https:' ? u.href : ''; } catch (e) { return ''; }
  }
  function query() {
    var p = new URLSearchParams({ sport: state.sport, theme: state.theme });
    if (state.widget === 'ratings') p.set('n', state.n);
    else if (state.data === 'matchday') p.set('game', state.game);
    var hidden = Object.keys(state.hide).filter(function (k) {
      return state.hide[k] && (k === 'logo' || k === 'record' || (k === 'move' && state.widget === 'ratings') || (k === 'proj' && state.widget === 'game'));
    });
    if (hidden.length) p.set('hide', hidden.join(','));
    if (state.title) p.set('title', state.title);
    if (state.accent) p.set('accent', state.accent);
    if (state.data === 'own') {
      if (state.src) p.set('src', state.src);
      if (state.source) p.set('source', state.source);
      if (state.sourceUrl) p.set('source_url', state.sourceUrl);
    }
    return state.widget + '.html?' + p.toString();
  }
  function snippet() {
    var name = (state.title || TITLES[state.widget]).replace(/[<>&"]/g, '');
    return '<iframe src="' + PUBLIC + query().replace(/&/g, '&amp;') + '" title="' + name + '" width="' + state.width +
      '" height="' + height + '" style="border:0;max-width:100%" loading="lazy"></iframe>';
  }
  function problem() {
    if (state.data !== 'own') return '';
    if (!state.src) return 'Paste the link to your CSV or JSON file.';
    if (!https(state.src)) return 'The data link must start with https://';
    if (!state.source) return 'Name your source. The widget shows it as “Data: …”.';
    if (/matchday|trdlab/i.test(state.source)) return 'Name your own source here.';
    return '';
  }
  function sync() {
    document.querySelectorAll('.seg').forEach(function (seg) {
      seg.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === state[seg.getAttribute('data-key')]));
      });
    });
    var custom = state.accent && !document.querySelector('.bAccent button[data-v="' + state.accent + '"]');
    accentPick.parentNode.classList.toggle('on', !!custom);
    document.querySelectorAll('.bControls [data-for], .bControls [data-data]').forEach(function (el) {
      var w = el.getAttribute('data-for'), d = el.getAttribute('data-data');
      el.hidden = (w && w !== state.widget) || (d && d !== state.data);
    });
    document.getElementById('template').setAttribute('href', 'template-' + state.widget + '.csv');
    frame.width = state.width;
    frame.style.width = state.width + 'px';
    var next = query();
    if (frame.getAttribute('src') !== next) frame.setAttribute('src', next);
    var issue = problem();
    note.textContent = issue;
    note.classList.toggle('warn', !!issue);
    code.value = issue ? '' : snippet();
  }
  function later() { clearTimeout(timer); timer = setTimeout(sync, 450); }
  function measure() {
    try {
      var doc = frame.contentDocument;
      if (!doc || doc.body.getAttribute('data-ready') !== '1') return setTimeout(measure, 80);
      // The widget's own height: the document's scroll height never drops below the frame's.
      height = Math.ceil(doc.getElementById('w').getBoundingClientRect().height);
      frame.height = height;
      if (!problem()) code.value = snippet();
    } catch (e) { /* cross-origin preview: keep the last height */ }
  }
  function loadGames() {
    fetch('data/' + state.sport + '.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (data) {
      var list = (data.games || []).filter(function (g) { return (g.away.rank && g.away.rank <= 50) || (g.home.rank && g.home.rank <= 50); });
      if (list.length < 5) list = data.games || [];
      pick.innerHTML = '<option value="featured">Featured game (updates itself)</option>' + list.slice(0, 60).map(function (g) {
        var d = new Date(g.kickoff).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        var name = function (t) { return (t.rank && t.rank <= 25 ? '#' + t.rank + ' ' : '') + t.short; };
        return '<option value="' + String(g.id).replace(/[<>&"]/g, '') + '">' + (name(g.away) + ' at ' + name(g.home) + ' · ' + d).replace(/[<>&"]/g, '') + '</option>';
      }).join('');
      if (![].some.call(pick.options, function (o) { return o.value === state.game; })) state.game = 'featured';
      pick.value = state.game;
      sync();
    }).catch(function () { pick.innerHTML = '<option value="featured">Featured game (updates itself)</option>'; });
  }

  document.querySelectorAll('.seg').forEach(function (seg) {
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var key = seg.getAttribute('data-key');
      state[key] = b.getAttribute('data-v');
      if (key === 'sport') { state.game = 'featured'; loadGames(); }
      sync();
    });
  });
  [['src', 'src'], ['source', 'source'], ['sourceUrl', 'sourceUrl'], ['title', 'title']].forEach(function (pair) {
    document.getElementById(pair[0]).addEventListener('input', function (e) {
      var v = e.target.value.trim();
      state[pair[1]] = pair[1] === 'sourceUrl' ? https(v) : v;
      later();
    });
  });
  accentPick.addEventListener('input', function () { state.accent = accentPick.value.replace('#', '').toLowerCase(); later(); });
  document.querySelectorAll('[data-hide]').forEach(function (box) {
    box.addEventListener('change', function () { state.hide[box.getAttribute('data-hide')] = !box.checked; sync(); });
  });
  pick.addEventListener('change', function () { state.game = pick.value; sync(); });
  frame.addEventListener('load', measure);
  document.getElementById('copy').addEventListener('click', function () {
    if (!code.value) return;
    var done = function () { note.classList.remove('warn'); note.textContent = 'Copied. Paste it into your page\'s HTML.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code.value).then(done, function () { code.select(); });
    else { code.select(); try { document.execCommand('copy'); done(); } catch (e) { /* the code stays selected */ } }
  });
  sync();
  loadGames();
})();
