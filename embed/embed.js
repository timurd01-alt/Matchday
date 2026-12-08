/* Matchday embeddable widgets: the ratings table and the game card.
   Each widget page sets data-widget on <body>; options come from the URL:
     sport=ncaam|ncaaf   theme=dark|light   n=5..25 (ratings)   game=<id>|featured (game card)
     title=<text>        accent=<6 hex digits>   hide=logo,record,move,proj
   Own data: src=<https CSV or JSON link>  source=<name shown as "Data: name">  source_url=<https link>
   Matchday data: data/<sport>.json, written at deploy by build_embed_data.py.
   Own data is the embedder's: it is labelled with their source, never as Matchday's rating. */
(function () {
  'use strict';
  var SITE = 'https://matchdayterminal.com/';
  var SPORTS = { ncaam: 1, ncaaf: 1 };
  var LABELS = { ncaam: "Men's basketball", ncaaf: 'College football' };
  var MAX_BYTES = 300000;
  var q = new URLSearchParams(location.search);
  var sport = SPORTS[q.get('sport')] ? q.get('sport') : 'ncaam';
  var theme = q.get('theme') === 'light' ? 'light' : 'dark';
  var title = (q.get('title') || '').trim().slice(0, 60);
  var accent = /^[0-9a-f]{6}$/i.test(q.get('accent') || '') ? '#' + q.get('accent') : '';
  var hide = {};
  (q.get('hide') || '').split(',').forEach(function (k) { if (k) hide[k.trim()] = 1; });
  var rawSrc = (q.get('src') || '').trim();
  var src = httpsUrl(rawSrc);
  var source = (q.get('source') || '').trim().slice(0, 40);
  var sourceUrl = httpsUrl(q.get('source_url'));
  var root = document.getElementById('w');
  var widget = document.body.getAttribute('data-widget');

  function httpsUrl(v) {
    try { var u = new URL(String(v || '')); return u.protocol === 'https:' ? u.href : ''; } catch (e) { return ''; }
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function logo(team, cls) {
    if (hide.logo) return '';
    if (team.logo) return '<img class="lg ' + (cls || '') + '" src="../team-logos/' + esc(team.logo) + '" alt="" loading="lazy">';
    var letters = String(team.short || team.name || '?').split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
    return '<span class="lg mono-mark ' + (cls || '') + '" aria-hidden="true">' + esc(letters) + '</span>';
  }
  function move(m) {
    if (m > 0) return '<i class="up" aria-label="up ' + m + '">▲' + m + '</i>';
    if (m < 0) return '<i class="dn" aria-label="down ' + (-m) + '">▼' + (-m) + '</i>';
    return '<i class="eq" aria-label="no change">—</i>';
  }
  function day(iso, withTime) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var opts = withTime ? { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' } : { month: 'short', day: 'numeric' };
    return d.toLocaleString('en-US', opts).replace(',', ' ·').replace(/,/g, '');
  }
  function footer(label, href) {
    if (rawSrc) {
      if (!source) return '<div class="ft own"><a href="' + SITE + 'embed/" target="_blank" rel="noopener">Matchday widget →</a></div>';
      var name = sourceUrl ? '<a class="src" href="' + esc(sourceUrl) + '" target="_blank" rel="noopener nofollow">' + esc(source) + '</a>' : '<span class="src">' + esc(source) + '</span>';
      return '<div class="ft own"><b>Data</b>' + name + '<a href="' + SITE + 'embed/" target="_blank" rel="noopener">Matchday widget →</a></div>';
    }
    return '<div class="ft"><img src="mark-64.png" alt="" width="22" height="22"><b>Matchday</b>' +
      '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(label) + ' →</a></div>';
  }
  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }
  function lum(c) {
    var v = c.map(function (x) { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  // An embedder's accent colours labels and links, which are small text: it is
  // moved toward black (light theme) or white (dark) until it reads at 4.5:1.
  function readable(hex) {
    var bg = theme === 'light' ? [255, 255, 255] : [18, 24, 33], to = theme === 'light' ? [0, 0, 0] : [255, 255, 255];
    var c = rgb(hex);
    for (var t = 0; t <= 1.0001; t += 0.05) {
      var m = c.map(function (x, i) { return Math.round(x + (to[i] - x) * t); });
      if (contrast(m, bg) >= 4.5) return '#' + m.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    }
    return theme === 'light' ? '#000000' : '#ffffff';
  }
  function shell(inner) {
    root.innerHTML = '<div class="W' + (theme === 'light' ? ' light' : '') + '">' + inner + '</div>';
    if (accent) root.firstChild.style.setProperty('--signal', readable(accent));
  }
  // The game card's header stacks, with the title on one line: the featured
  // game changes every day, and an embed's iframe height is fixed when the code
  // is copied, so the card must be the same height for every matchup.
  function stackHead(label, ttl, meta) {
    return '<div class="hd stack"><div class="lbl">' + esc(label) + '</div><div class="ttl" title="' + esc(ttl) + '">' + esc(ttl) + '</div>' +
      '<div class="meta">' + (meta ? esc(meta) : '&nbsp;') + '</div></div>';
  }
  function head(label, ttl, meta) {
    return '<div class="hd"><div><div class="lbl">' + esc(label) + '</div><div class="ttl">' + esc(ttl) + '</div></div>' +
      '<div class="meta">' + esc(meta || '') + '</div></div>';
  }
  function empty(text) {
    shell('<div class="hd"><div><div class="lbl">' + esc(title || LABELS[sport]) + '</div></div></div>' +
      '<p class="empty">' + esc(text) + '</p>' +
      (rawSrc ? '<div class="ft own"><a href="' + SITE + 'embed/" target="_blank" rel="noopener">Matchday widget →</a></div>' : footer('Matchday', SITE)));
  }
  function done() {
    var mark = function () { document.body.setAttribute('data-ready', '1'); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mark, mark); else mark();
  }

  /* ---------------------------------------------------------------- ratings */
  function ratingsView(data) {
    var n = Math.max(5, Math.min(25, parseInt(q.get('n'), 10) || 10));
    var rows = (data.rankings || []).slice(0, n);
    if (!rows.length) return empty(rawSrc ? 'No teams found in that data. Check the column names.' : 'The ratings are not published yet.');
    var showRec = !hide.record, showMove = !hide.move && rows.some(function (t) { return t.movement != null; });
    var cols = ['22px'].concat(hide.logo ? [] : ['26px'], ['minmax(0,1fr)', 'minmax(58px,auto)'], showMove ? ['40px'] : []).join(' ');
    var grid = ' style="grid-template-columns:' + cols + '"';
    var body = rows.map(function (t) {
      var rec = showRec && t.record ? '<small>' + esc(t.record) + '</small>' : '';
      return '<div class="row"' + grid + '><span class="rk">' + esc(t.rank) + '</span>' + logo(t) +
        '<span class="nm" title="' + esc(t.name) + '">' + esc(t.short) + rec + '</span>' +
        '<span class="rt">' + esc(t.ratingText) + '</span>' + (showMove ? '<span class="mv">' + move(t.movement || 0) + '</span>' : '') + '</div>';
    }).join('');
    var ttl = title || (rawSrc ? 'Top ' + rows.length : 'Power rating · Top ' + rows.length);
    shell(head(data.label, ttl, data.published_on ? day(data.published_on + 'T12:00:00Z') : '') +
      '<div class="th"' + grid + '><span>#</span>' + (hide.logo ? '' : '<span></span>') + '<span>Team</span><span>' + esc(data.valueLabel || 'Rating') + '</span>' +
      (showMove ? '<span>Move</span>' : '') + '</div>' + body +
      footer('Full table', SITE + '?view=rankings&sport=' + sport));
  }

  /* ---------------------------------------------------------------- game card */
  function gameView(data) {
    var want = q.get('game') || 'featured';
    var games = data.games || [];
    var g = null;
    for (var i = 0; i < games.length; i++) if (games[i].id === (want === 'featured' ? data.featured : want)) g = games[i];
    // A chosen game drops off the board once it tips off; the widget then shows
    // the current featured game rather than an empty box.
    if (!g) for (var j = 0; j < games.length; j++) if (games[j].id === data.featured) g = games[j];
    if (!g) return empty(rawSrc ? 'No game found in that data. Check the column names.' : 'No upcoming game to show right now.');
    var favAway = g.pct_away >= g.pct_home;
    function side(t, cls) {
      var sub = (t.rank ? '#' + esc(t.rank) + (t.record && !hide.record ? ' · ' : '') : '') + (hide.record ? '' : esc(t.record));
      return '<div class="tm ' + cls + '">' + logo(t) + '<b title="' + esc(t.name) + '">' + esc(t.short) + '</b><small>' + (sub || '&nbsp;') + '</small></div>';
    }
    var proj = (!hide.proj && g.proj_away != null && g.proj_home != null) ? '<div class="meta">Projected</div><b>' + esc(g.proj_away) + '–' + esc(g.proj_home) + '</b>' : '';
    var a = g.pct_away.toFixed(1), h = g.pct_home.toFixed(1);
    shell(stackHead(data.label, title || (g.away.short + ' at ' + g.home.short), g.kickoff ? day(g.kickoff, true) : '') +
      '<div class="vs">' + side(g.away, 'a') + '<div class="mid">' + proj + '</div>' + side(g.home, 'h') + '</div>' +
      '<div class="chance"><div class="pcts"><b class="' + (favAway ? 'fav' : 'oth') + '">' + a + '%</b>' +
      '<span class="meta">Win chance</span><b class="' + (favAway ? 'oth' : 'fav') + '">' + h + '%</b></div>' +
      '<div class="bar" role="img" aria-label="' + esc(g.away.short) + ' ' + a + ' percent, ' + esc(g.home.short) + ' ' + h + ' percent">' +
      '<b class="' + (favAway ? 'fav' : '') + '" style="flex:' + g.pct_away + '"></b><b class="' + (favAway ? '' : 'fav') + '" style="flex:' + g.pct_home + '"></b></div></div>' +
      footer('Game page', SITE + '?view=games&sport=' + sport));
  }

  /* ---------------------------------------------------------------- own data */
  // Team logos for names in someone else's data: the same rule as the site
  // (app-1-core.js teamLogoCandidates), from the table build_embed_data.py publishes.
  var DISTINCT = { state: 1, tech: 1, university: 1, college: 1, international: 1, christian: 1, baptist: 1, 'a&m': 1, a: 1 };
  function words(s) { return s.replace(/&/g, ' and ').replace(/[^A-Za-z0-9]+/g, ' ').trim().split(' ').filter(Boolean); }
  function inferred(s) {
    var w = words(s);
    return w.length ? w[0].toLowerCase() + w.slice(1).map(function (x) { return x[0].toUpperCase() + x.slice(1); }).join('') + '.png' : '';
  }
  function logoFinder(table) {
    var files = {};
    (table.files || []).forEach(function (f) { files[f] = 1; });
    var map = table.table || {};
    var entries = Object.keys(map).sort(function (x, y) { return y.length - x.length; });
    function file(name) {
      var label = String(name || '').trim(), w = words(label), ranked = [];
      for (var end = w.length; end > 0; end--) {
        if (!DISTINCT[(w[end] || '').toLowerCase()]) ranked.push([w.slice(0, end).join(' ').length, 1, inferred(w.slice(0, end).join(' '))]);
      }
      entries.forEach(function (school) {
        if (label.indexOf(school + ' ') === 0) {
          var rest = label.slice(school.length).trim().split(/\s+/)[0] || '';
          if (!DISTINCT[rest.toLowerCase()]) ranked.push([school.length, 0, map[school]]);
        }
      });
      ranked.sort(function (x, y) { return (y[0] - x[0]) || (x[1] - y[1]); });
      var cands = [map[label]].concat(ranked.map(function (r) { return r[2]; }));
      for (var i = 0; i < cands.length; i++) if (cands[i] && files[cands[i]]) return cands[i];
      return '';
    }
    function short(name) {
      var label = String(name || '').trim(), target = file(label), t = label.split(/\s+/);
      if (!target) return label;
      for (var k = t.length - 1; k > 0; k--) {
        var p = t.slice(0, k).join(' ');
        if (/[,-]$/.test(p)) continue;
        if (map[p] === target || inferred(p) === target) return p;
      }
      return label;
    }
    return { file: file, short: short };
  }

  function parseCsv(text) {
    var rows = [], row = [], cell = '', quoted = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (v) { return String(v).trim(); }); });
    if (rows.length < 2) return { header: [], records: [] };
    var header = rows[0].map(function (h) { return String(h).trim(); });
    return { header: header, records: rows.slice(1).map(function (r) {
      var o = {};
      header.forEach(function (h, k) { o[h] = r[k] == null ? '' : String(r[k]).trim(); });
      return o;
    }) };
  }
  function parseJson(text) {
    var d = JSON.parse(text);
    var list = Array.isArray(d) ? d : (d && (d.rows || d.teams || d.games || d.data)) || (d && typeof d === 'object' ? [d] : []);
    list = list.filter(function (o) { return o && typeof o === 'object'; });
    return { header: list.length ? Object.keys(list[0]) : [], records: list };
  }
  function key(h) { return String(h).toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function pickCol(header, names) {
    for (var i = 0; i < header.length; i++) if (names.indexOf(key(header[i])) >= 0) return header[i];
    return null;
  }
  function num(v) {
    var x = parseFloat(String(v == null ? '' : v).replace(/[%+,\s]/g, ''));
    return isFinite(x) ? x : null;
  }
  function clean(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 40); }

  function ownRatings(t, logos) {
    var cTeam = pickCol(t.header, ['team', 'name', 'school']);
    var cVal = pickCol(t.header, ['rating', 'value', 'score', 'points', 'net', 'elo', 'power']);
    var cRank = pickCol(t.header, ['rank', 'rk', 'no', 'pos']);
    var cRec = pickCol(t.header, ['record', 'wl', 'winloss']);
    var cMove = pickCol(t.header, ['move', 'movement', 'change', 'chg']);
    var rows = [];
    if (cTeam && cVal) t.records.forEach(function (r, i) {
      var name = clean(r[cTeam]), val = clean(r[cVal], 10);
      if (!name || !val) return;
      var rank = cRank ? parseInt(r[cRank], 10) : NaN;
      rows.push({ rank: isFinite(rank) ? rank : i + 1, name: name, short: logos.short(name), logo: logos.file(name), ratingText: val,
        record: cRec ? clean(r[cRec], 12) : '', movement: cMove ? (parseInt(String(r[cMove]).replace('+', ''), 10) || 0) : null });
    });
    return { label: LABELS[sport], valueLabel: cVal ? clean(cVal, 10) : 'Rating', rankings: rows };
  }
  function ownGame(t, logos) {
    var h = t.header, r = t.records[0] || {};
    var cA = pickCol(h, ['away', 'awayteam', 'visitor', 'team1']), cH = pickCol(h, ['home', 'hometeam', 'team2']);
    var cPa = pickCol(h, ['awaychance', 'awaypct', 'awaywin', 'awayprob', 'awaywinpct']);
    var cPh = pickCol(h, ['homechance', 'homepct', 'homewin', 'homeprob', 'homewinpct']);
    var cSa = pickCol(h, ['awayscore', 'awayproj', 'awaypoints']), cSh = pickCol(h, ['homescore', 'homeproj', 'homepoints']);
    var cD = pickCol(h, ['date', 'kickoff', 'tipoff', 'time', 'start']);
    var cRa = pickCol(h, ['awayrank']), cRh = pickCol(h, ['homerank']);
    var cWa = pickCol(h, ['awayrecord']), cWh = pickCol(h, ['homerecord']);
    // "62%" and "62" are percent; 0.62 is a share. Both chances must be 0-100
    // and, when both are given, add up to 100.
    function chance(v) {
      var x = num(v);
      if (x == null) return null;
      return /%/.test(String(v)) || x > 1 ? x : x * 100;
    }
    var pa = cPa ? chance(r[cPa]) : null, ph = cPh ? chance(r[cPh]) : null;
    if (!cA || !cH || !r[cA] || !r[cH] || (pa == null && ph == null)) return { label: LABELS[sport], games: [] };
    if (pa == null) pa = 100 - ph;
    if (ph == null) ph = 100 - pa;
    if (pa < 0 || pa > 100 || ph < 0 || ph > 100 || Math.abs(pa + ph - 100) > 1)
      throw new Error('The two win chances must each be between 0 and 100% and add up to 100%.');
    function team(name, rank, rec) {
      name = clean(name);
      var rk = rank ? parseInt(rank, 10) : NaN;
      return { name: name, short: logos.short(name), logo: logos.file(name), rank: isFinite(rk) ? rk : null, record: clean(rec, 12) };
    }
    var when = cD ? new Date(r[cD]) : null;
    var g = { id: 'own', kickoff: when && !isNaN(when) ? when.toISOString() : '',
      away: team(r[cA], cRa && r[cRa], cWa && r[cWa]), home: team(r[cH], cRh && r[cRh], cWh && r[cWh]),
      pct_away: pa, pct_home: ph, proj_away: cSa ? num(r[cSa]) : null, proj_home: cSh ? num(r[cSh]) : null };
    return { label: LABELS[sport], games: [g], featured: 'own' };
  }

  function loadOwn() {
    // A link that is not https never falls back to Matchday's numbers: the
    // embedder would be showing someone else's data under their own name.
    if (!src) return Promise.reject(new Error('The data link must start with https://'));
    if (!source) return Promise.reject(new Error('Name the source of this data (the "source" option).'));
    if (/matchday|trdlab/i.test(source)) return Promise.reject(new Error('Name your own data source. Matchday data does not need a link.'));
    return Promise.all([
      fetch(src, { credentials: 'omit', redirect: 'follow' }).then(function (r) {
        if (!r.ok) throw new Error('That data link answered ' + r.status + '.');
        return r.text();
      }),
      fetch('data/logos.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
    ]).then(function (res) {
      var text = res[0];
      if (text.length > MAX_BYTES) throw new Error('That data file is too large for a widget.');
      var t;
      try { t = /^\s*[[{]/.test(text) ? parseJson(text) : parseCsv(text); } catch (e) { throw new Error('Could not read that file as CSV or JSON.'); }
      var logos = logoFinder(res[1] || {});
      return widget === 'game' ? ownGame(t, logos) : ownRatings(t, logos);
    }, function (e) {
      if (e && /answered/.test(e.message)) throw e;
      throw new Error('Could not read that data link. It must be public and allow other sites to read it.');
    });
  }

  var load = rawSrc ? loadOwn() : fetch('data/' + sport + '.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('Matchday data is unavailable right now.'); return r.json(); })
    .then(function (data) {
      (data.rankings || []).forEach(function (t) { t.ratingText = Number(t.rating).toFixed(1); });
      return data;
    });
  load.then(function (data) { (widget === 'game' ? gameView : ratingsView)(data); done(); })
    .catch(function (e) { empty(e && e.message ? e.message : 'Matchday data is unavailable right now.'); done(); });
})();
