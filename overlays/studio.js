/* The overlay studio. What it changes goes on air at once: it writes serve.py's
   /overlays/state, and every overlay in OBS (and in the preview) follows within
   two seconds. The links only carry settings that stay put (sport-independent
   look options); the game and what is on air live in the state. */
(function () {
  'use strict';
  var LIVE_URL = 'https://matchday-lake-omega.vercel.app/api/live?sport=';
  var LAYERS = [['bug', 'Score bug'], ['ticker', 'Ticker'], ['matchup', 'Matchup'], ['final', 'Final card']];
  var state = null;
  var gameSel = document.getElementById('game');
  var status = document.getElementById('status');
  var stage = document.getElementById('stage');
  var preview = stage.closest('.sPreview');
  var controls = document.querySelector('.sControls');
  var canvas = 'landscape';
  function portrait() { return canvas === 'portrait'; }

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function base() { return location.origin + '/overlays/'; }
  function query() {
    var p = new URLSearchParams();
    if (!document.getElementById('chance').checked) p.set('chance', '0');
    if (!document.getElementById('rankedOnly').checked) p.set('filter', 'all');
    var sec = document.getElementById('sec').value;
    if (sec !== '10') p.set('sec', sec);
    if (portrait()) p.set('canvas', 'portrait');
    var name = document.getElementById('name').value.replace(/\s+/g, ' ').trim().slice(0, 32);
    if (name) p.set('name', name);
    var s = p.toString();
    return s ? '?' + s : '';
  }
  function links() {
    var q = query();
    document.getElementById('links').innerHTML = LAYERS.map(function (l) {
      var url = base() + l[0] + '.html' + q;
      return '<div class="link"><b>' + l[1] + '</b><input readonly value="' + esc(url) + '" aria-label="' + l[1] + ' link for OBS">' +
        '<button type="button" data-copy="' + esc(url) + '">Copy</button></div>';
    }).join('');
    [].forEach.call(stage.querySelectorAll('iframe'), function (f) {
      var src = f.getAttribute('data-layer') + '.html' + q;
      if (f.getAttribute('src') !== src) f.setAttribute('src', src);
    });
    document.getElementById('dims').textContent = portrait() ? '1080 × 1920' : '1920 × 1080';
    document.querySelectorAll('#canvas button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === canvas));
    });
    preview.classList.toggle('portrait', portrait());
    scale();
  }
  // Portrait on a wide screen: the links sit beside the phone-shaped preview, under the
  // TikTok steps. Anywhere narrower they keep their own panel below.
  function place() {
    var list = document.getElementById('links'), sources = document.querySelector('.sSources');
    var group = document.getElementById('ttLinksGroup');
    var beside = portrait() && window.innerWidth > 900 && document.querySelector('.tiktok').getBoundingClientRect().width >= 440;
    if (beside) group.appendChild(list); else sources.appendChild(list);
    group.hidden = !beside;
    sources.hidden = beside;
  }
  function scale() {
    var w = portrait() ? 1080 : 1920, h = portrait() ? 1920 : 1080;
    stage.style.height = stage.style.width = '';
    if (portrait() && window.innerWidth > 900) {
      // A phone-shaped stage as tall as the controls beside it, so neither column ends early.
      // Measured from the controls' own content: the panel itself stretches to match this one.
      var label = preview.querySelector('.lbl');
      var content = controls.lastElementChild.getBoundingClientRect().bottom - controls.getBoundingClientRect().top + 19;
      var room = content - 38 - label.getBoundingClientRect().height - 12;
      if (window.innerWidth < 1400) room = 640; // stacked: the controls are above, not beside
      stage.style.height = Math.max(420, Math.round(room)) + 'px';
      stage.style.width = Math.round(Math.max(420, room) * 9 / 16) + 'px';
    }
    var s = stage.clientWidth / w;
    [].forEach.call(stage.querySelectorAll('iframe'), function (f) {
      f.style.width = w + 'px'; f.style.height = h + 'px';
      f.style.transform = 'scale(' + s + ')';
    });
    place();
  }

  function paint() {
    if (!state) return;
    document.querySelectorAll('.seg[data-key="sport"] button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === state.sport));
    });
    document.querySelectorAll('#air button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(state.show[b.getAttribute('data-layer')] !== false));
    });
    if ([].some.call(gameSel.options, function (o) { return o.value === state.game; })) gameSel.value = state.game;
    var build = state.build || {};
    status.className = 'sStatus ' + (build.ok === false ? 'bad' : 'ok');
    status.textContent = build.ok === false ? 'Data update failed · showing the last copy' : 'On air · data ' + (build.at ? new Date(build.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'ready');
  }
  function send(change) {
    return fetch('state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(change) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (s) { state = Object.assign(state || {}, s); paint(); })
      .catch(function () { status.className = 'sStatus bad'; status.textContent = 'Not connected · start overlays/serve.py'; });
  }
  function readState() {
    return fetch('state', { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (s) { state = s; paint(); })
      .catch(function () { status.className = 'sStatus bad'; status.textContent = 'Not connected · start overlays/serve.py'; });
  }

  function label(t) { return (t.rank && t.rank <= 25 ? '#' + t.rank + ' ' : '') + t.short; }
  function loadGames() {
    if (!state) return Promise.resolve();
    var sport = state.sport;
    return Promise.all([
      fetch('data/' + sport + '.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }),
      fetch(LIVE_URL + sport, { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return { games: {} }; })
    ]).then(function (res) {
      var data = res[0], live = (res[1] && res[1].games) || {}, now = Date.now();
      var groups = { live: [], today: [], later: [], done: [] };
      (data.games || []).forEach(function (g) {
        var x = g.live_id && live[g.live_id], k = Date.parse(g.kickoff);
        var best = Math.min(g.away.rank || 999, g.home.rank || 999);
        var item = { g: g, best: best, x: x };
        if ((x && x.s === 'final') || g.final) groups.done.push(item);
        else if (x || (k <= now && now - k < 4 * 3600e3)) groups.live.push(item);
        else if (k > now && k - now < 24 * 3600e3) groups.today.push(item);
        else if (k > now) groups.later.push(item);
      });
      function opts(list, cap) {
        return list.sort(function (a, b) { return a.best - b.best; }).slice(0, cap).map(function (it) {
          var g = it.g, extra = it.x && isFinite(it.x.a) && it.x.a !== null ? ' · ' + (g.flip ? it.x.h : it.x.a) + '–' + (g.flip ? it.x.a : it.x.h) : '';
          var day = new Date(g.kickoff).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
          return '<option value="' + esc(g.id) + '">' + esc(label(g.away) + ' at ' + label(g.home) + extra + (it.x ? '' : ' · ' + day)) + '</option>';
        }).join('');
      }
      var html = '<option value="auto">Auto: the biggest game on now</option><option value="featured">Featured game of the week</option>';
      if (groups.live.length) html += '<optgroup label="Live now">' + opts(groups.live, 40) + '</optgroup>';
      if (groups.today.length) html += '<optgroup label="Next 24 hours">' + opts(groups.today, 40) + '</optgroup>';
      if (groups.later.length) html += '<optgroup label="Later">' + opts(groups.later, 40) + '</optgroup>';
      if (groups.done.length) html += '<optgroup label="Finished">' + opts(groups.done, 30) + '</optgroup>';
      gameSel.innerHTML = html;
      paint();
    }).catch(function () { /* keep the current list */ });
  }

  document.querySelector('.seg[data-key="sport"]').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) send({ sport: b.getAttribute('data-v'), game: 'auto' }).then(loadGames);
  });
  gameSel.addEventListener('change', function () { send({ game: gameSel.value }); });
  document.getElementById('air').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || !state) return;
    var layer = b.getAttribute('data-layer'), show = {};
    show[layer] = state.show[layer] === false;
    send({ show: show });
  });
  ['chance', 'rankedOnly', 'sec', 'name'].forEach(function (id) { document.getElementById(id).addEventListener('change', links); });
  // Typing a name updates the links once the typing stops, not on every key (each reloads the preview).
  var typing = 0;
  document.getElementById('name').addEventListener('input', function () { clearTimeout(typing); typing = setTimeout(links, 700); });
  document.getElementById('canvas').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) { canvas = b.getAttribute('data-v'); links(); }
  });
  document.getElementById('links').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-copy]');
    if (!b) return;
    var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.getAttribute('data-copy')).then(done, function () { b.previousSibling.select(); });
    else b.previousSibling.select();
  });
  window.addEventListener('resize', scale);

  links();
  scale();
  readState().then(loadGames);
  setInterval(readState, 5000);
  setInterval(loadGames, 30000);
})();
