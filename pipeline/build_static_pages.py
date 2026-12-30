"""build_static_pages.py -- crawlable pages for teams, games and the field guide.

The app is one document: every view is `/?view=...`, and the HTML a crawler
receives is the welcome copy followed by "Loading...". Nothing on the site had
an address of its own, so a search engine or an assistant had no page to send
anyone to for a team, a game or a term.

This writes a plain HTML page for each of those at deploy time:

    /learn/                               Learn: the lessons
    /learn/glossary/                      every term, each with an anchor
    /college-football/                    hub, plus /teams/ and /games/
    /college-football/teams/<team>/       one page per rated team
    /college-football/games/<game>/       upcoming forecasts and graded picks
    /college-basketball/...               the same for men's basketball

It forecasts nothing. Every number is read from `matchday-cfb-snapshot.js`,
the same file the app renders, so a page can never disagree with the app. The
lesson and glossary copy is read from `app-learn.js` for the same reason: one
place to edit, two places it shows.

Game pages exist for two kinds of game only: one with a live forecast, and one
with a locked, graded pick. Both carry something to read. A finished game that
was never graded gets no page, because the results window in the snapshot
slides and its address would stop working within days.

    python build_static_pages.py _site
"""

from __future__ import annotations

import csv
import datetime as dt
import io
import json
import os
import pathlib
import re
import shutil
import sys
import unicodedata
import urllib.parse
from html import unescape as _unescape

import market_lines
import team_percentages
from post_layout import BASE_URL, SOCIAL_IMAGE_URL, _esc

SNAPSHOT = pathlib.Path("matchday-cfb-snapshot.js")
LEARN_SOURCE = pathlib.Path("app-learn.js")
FINDINGS_SOURCE = pathlib.Path("learn-findings.json")
STYLESHEET = pathlib.Path("pages.css")
APP_SHELL = pathlib.Path("index.html")
NEWEST_GRADED = 60  # rows on a games page; every pick is on its month's page
NEXT_UPCOMING = 60  # the same; every later game is linked from its teams' pages
HISTORY = pathlib.Path("rating_history.json")
BRACKETOLOGY = pathlib.Path("bracketology_ncaam.json")
ARCHIVE = pathlib.Path("archive/games")
TALK_SOURCE = pathlib.Path("app-debates.js")
NAMES_SOURCE = pathlib.Path("app-2-views.js")
# The community API's public topic list: the same read the Talk tab makes.
TALK_API = os.environ.get("MATCHDAY_TALK_API", "https://matchday-lake-omega.vercel.app/api/leaderboard")

SPORTS = {
    "ncaaf": {
        "path": "college-football",
        "label": "College football",
        "rankings": "MATCHDAY_CFB_RANKINGS",
        "profiles": "MATCHDAY_ENGINE_TEAM_PROFILES",
        "average": "an average FBS team",
        "start": "kickoff",
        # Month-day the season opens; the rating line starts at the last
        # edition before it (the preseason rating) and runs weekly after.
        "opens": (8, 20),
    },
    "ncaam": {
        "path": "college-basketball",
        "label": "Men's college basketball",
        "rankings": "MATCHDAY_NCAAM_RANKINGS",
        "profiles": "MATCHDAY_ENGINE_NCAAM_PROFILES",
        "average": "an average Division I team",
        "start": "tipoff",
        "opens": (11, 1),
    },
}

NOT_ADVICE = ("Matchday compares against the market as a test of the model, "
              "not as betting advice.")


# --------------------------------------------------------------------------
# Reading the two sources
# --------------------------------------------------------------------------

def load_snapshot(path: pathlib.Path = SNAPSHOT) -> dict:
    """Every `const NAME=<json>` block in the snapshot, by name."""
    text = path.read_text(encoding="utf-8")
    decoder = json.JSONDecoder()
    out: dict = {}
    for match in re.finditer(r"^\s*const ([A-Z][A-Z0-9_]*)\s*=\s*", text, re.M):
        try:
            out[match.group(1)], _ = decoder.raw_decode(text, match.end())
        except ValueError:
            continue
    return out


def _js_string(raw: str) -> str:
    return raw.replace("\\'", "'").replace('\\"', '"').replace("\\\\", "\\")


_QUOTED = r"'((?:[^'\\]|\\.)*)'"


def load_learn(path: pathlib.Path = LEARN_SOURCE) -> tuple[list[dict], list[tuple[str, str]]]:
    """Lessons and glossary as written in app-learn.js.

    Only sections whose body is a plain string are taken; the ones the app
    builds from live data are rebuilt here by `_lesson_data`.
    """
    text = path.read_text(encoding="utf-8")
    start, glossary_at = text.index("const LESSONS=["), text.index("const GLOSSARY=[")
    body = text[start:glossary_at]
    heads = list(re.finditer(r"\{id:'(\w+)',title:" + _QUOTED + r",hook:" + _QUOTED, body))
    lessons = []
    for i, head in enumerate(heads):
        span = body[head.end():heads[i + 1].start() if i + 1 < len(heads) else len(body)]
        sections = [(_js_string(t), _js_string(b))
                    for t, b in re.findall(r"\[" + _QUOTED + r"," + _QUOTED + r"\]", span) if t and b]
        lessons.append({"id": head.group(1), "title": _js_string(head.group(2)),
                        "hook": _js_string(head.group(3)), "sections": sections})
    glossary_body = text[glossary_at:text.index("];", glossary_at)]
    glossary = [(_js_string(t), _js_string(d))
                for t, d in re.findall(r"\[" + _QUOTED + r"," + _QUOTED + r"\]", glossary_body)]
    return lessons, glossary


def load_findings(path: pathlib.Path = FINDINGS_SOURCE) -> list[dict]:
    """The Findings articles the Learn tab reads; none if the file is missing."""
    try:
        articles = json.loads(path.read_text(encoding="utf-8")).get("articles") or []
    except (OSError, ValueError):
        return []
    return [a for a in articles if a.get("id") and a.get("title") and a.get("sections")]


def _finding_block(block: dict) -> str:
    """One block of a Findings article; every string is escaped."""
    if block.get("code") is not None:
        return f'<pre class="pgCode"><code>{_esc(block["code"])}</code></pre>'
    if block.get("table"):
        head = "".join(f'<th scope="col">{_esc(h)}</th>' for h in block["table"]["head"])
        rows = "".join("<tr>" + "".join(
            f'<td class="n">{_esc(c)}</td>' if i else f'<th scope="row">{_esc(c)}</th>' for i, c in enumerate(row)) + "</tr>"
            for row in block["table"]["rows"])
        return f'<div class="pgScroll"><table class="pgTable pgFindTable"><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></div>'
    if block.get("list"):
        return '<ul class="pgList">' + "".join(f"<li>{_esc(x)}</li>" for x in block["list"]) + "</ul>"
    cls = ' class="pgNote"' if block.get("note") else ""
    return f'<p{cls}>{_esc(block.get("p", ""))}</p>'


def _finding_cards(findings: list[dict]) -> str:
    return '  <div class="pgCards pgCards3">' + "".join(
        f'<a class="pgCard" href="/learn/findings/{_esc(f["id"])}/"><strong>{_esc(f["title"])}</strong><span>{_esc(f["hook"])}</span></a>'
        for f in findings) + "</div>\n"


def _findings_pages(site: "Site", findings: list[dict], generated: str) -> None:
    """/learn/findings/ and one shareable page per article, laid out like a lesson."""
    if not findings:
        return
    today = generated[:10]
    site.write(
        "learn/findings/",
        title="Matchday findings: what we tested in college sports analytics, and what held up",
        description=("Short public research notes from Matchday: build your own power rating, turn it into win "
                     "probabilities, test it honestly, and which college football and basketball statistics matter."),
        crumbs=[("Learn", "learn/"), ("Findings", "learn/findings/")],
        heading="Matchday findings", tag=f"{len(findings)} articles",
        body=_finding_cards(findings), lastmod=today, changefreq="weekly", priority="0.7", app="/?view=learn&tab=findings",
    )
    for i, f in enumerate(findings):
        body = '  <div class="pgLessonWrap">\n  <div class="pgLesson pgFinding">\n'
        body += "".join(
            f'  <section class="pgSection"><h2 class="seclbl">{_esc(t)}</h2>{"".join(_finding_block(b) for b in blocks)}</section>\n'
            for t, blocks in f["sections"])
        prev, nxt = (findings[i - 1] if i else None), (findings[i + 1] if i + 1 < len(findings) else None)
        body += '  <nav class="pgPager" aria-label="Previous and next finding">' + (
            f'<a href="/learn/findings/{prev["id"]}/">← {_esc(prev["title"])}</a>' if prev else "<span></span>") + (
            f'<a href="/learn/findings/{nxt["id"]}/">{_esc(nxt["title"])} →</a>' if nxt else "") + "</nav>\n  </div>\n"
        rail = "".join(
            f'<li><a href="/learn/findings/{g["id"]}/"{CURRENT if j == i else ""}>'
            f'<span>{j + 1}</span><strong>{_esc(g["title"])}</strong></a></li>'
            for j, g in enumerate(findings))
        body += (f'  <aside class="pgRail" aria-label="All findings"><h2 class="seclbl">All findings</h2><ol>{rail}</ol>'
                 f'<p class="pgMore"><a href="/learn/">The Learn lessons</a></p></aside>\n  </div>\n')
        url = f"learn/findings/{f['id']}/"
        site.write(
            url,
            title=f["title"], brand="Matchday",
            description=(f.get("summary") or f["hook"])[:300],
            crumbs=[("Learn", "learn/"), ("Findings", "learn/findings/"), (f["title"], url)],
            heading=f["title"], tag=f"{f.get('sport', '')} · finding {i + 1} of {len(findings)}",
            body=body,
            schema=[{"@type": "Article", "headline": f["title"], "description": f.get("summary") or f["hook"],
                     "datePublished": f.get("date") or today, "url": BASE_URL + url,
                     "author": {"@type": "Organization", "name": "Matchday Terminal", "url": BASE_URL},
                     "publisher": {"@type": "Organization", "name": "Matchday Terminal", "url": BASE_URL}}],
            lastmod=f.get("date") or today, changefreq="monthly", priority="0.7",
            app=f"/?view=learn&finding={f['id']}",
        )


# --------------------------------------------------------------------------
# Small helpers
# --------------------------------------------------------------------------

def slug(value: object) -> str:
    text = unicodedata.normalize("NFKD", str(value or "")).encode("ascii", "ignore").decode()
    text = re.sub(r"['’.&]", "", text.lower())
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def _nth_sunday(year: int, month: int, n: int) -> dt.date:
    first = dt.date(year, month, 1)
    return first + dt.timedelta(days=(6 - first.weekday()) % 7 + 7 * (n - 1))


def eastern(value: str) -> dt.datetime | None:
    """A provider UTC timestamp as US Eastern wall time.

    Done by hand so the build needs no time-zone database: daylight time runs
    from 07:00 UTC on March's second Sunday to 06:00 UTC on November's first.
    """
    match = re.match(r"(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)", str(value or ""))
    if not match:
        return None
    utc = dt.datetime(*map(int, match.groups()))
    begins = dt.datetime.combine(_nth_sunday(utc.year, 3, 2), dt.time(7))
    ends = dt.datetime.combine(_nth_sunday(utc.year, 11, 1), dt.time(6))
    return utc - dt.timedelta(hours=4 if begins <= utc < ends else 5)


def load_name_rule(path: pathlib.Path = NAMES_SOURCE) -> tuple[re.Pattern, re.Pattern] | None:
    """The app's own short-name patterns (rsShortName): two-word nicknames, and last words that are the school's."""
    try:
        source = path.read_text(encoding="utf-8")
        body = source[source.index("function rsShortName("):]
        two = re.search(r"const two=/(.+?)/;", body).group(1)
        keep = re.search(r"if\(/(.+?)/\.test\(parts\[parts\.length-1\]\)\)return s;", body).group(1)
        return re.compile(two), re.compile(keep)
    except (OSError, ValueError, AttributeError, re.error):
        return None


def short_names(names, rule: tuple[re.Pattern, re.Pattern] | None) -> dict[str, str]:
    """"Texas A&M Aggies" -> "Texas A&M" for page titles, by the app's rule.

    Two teams that would share a short name both keep the full one.
    """
    def cut(name: str) -> str:
        if rule is None:
            return name
        two, keep = rule
        found = two.search(name)
        if found:
            return name[:found.start()].strip() or name
        head, _, last = name.rpartition(" ")
        return name if not head or keep.search(last) or head.endswith(".") else head
    out = {name: cut(name) for name in {str(n) for n in names if n}}
    # The bare school name and a second spelling ("Ragin Cajuns") are the same
    # team, not a clash.
    claims: dict[str, set[str]] = {}
    for name, short in out.items():
        if name != short:
            claims.setdefault(short, set()).add(slug(name))
    return {name: short if len(claims.get(short, ())) < 2 else name for name, short in out.items()}


def _day(when: dt.datetime) -> str:
    return f"{when:%a}, {when:%b} {when.day}, {when.year}"


def _short_day(when: dt.datetime) -> str:
    return f"{when:%a}, {when:%b} {when.day}"


def _clock(when: dt.datetime) -> str:
    return f"{(when.hour % 12) or 12}:{when:%M} {'AM' if when.hour < 12 else 'PM'} ET"


def _num(value, places: int = 1, sign: bool = False) -> str:
    if value is None:
        return "–"
    return f"{float(value):{'+' if sign else ''}.{places}f}"


def _pct(value, places: int = 1) -> str:
    return "–" if value is None else f"{float(value):.{places}f}%"


def _win_pct(value) -> str:
    """A chance to win a game. Never 0 or 100, as in the app's chanceShown()."""
    return _pct(None if value is None else max(0.1, min(99.9, float(value))))


def _ordinal(n: int) -> str:
    suffix = "th" if 10 <= n % 100 <= 20 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return f"{n}{suffix}"


# True: a higher value is better.
FACTOR_DIRECTION = {"efg": True, "tov_rate": False, "orb_rate": True, "ft_rate": True,
                    "def_efg": False, "def_tov_rate": True, "def_orb_rate": False, "def_ft_rate": False}


def _ranks(rows: list[dict], key: str, high_is_first: bool = True) -> dict[str, int]:
    have = [r for r in rows if r.get(key) is not None]
    have.sort(key=lambda r: r[key], reverse=high_is_first)
    return {r["name"]: i + 1 for i, r in enumerate(have)}


# --------------------------------------------------------------------------
# The page shell
# --------------------------------------------------------------------------

# The app's address names that differ from its view ids (VIEW_ALIASES in app-1-core.js).
APP_VIEWS = {"games": "matches", "rankings": "groups"}


class Shell:
    """The app itself, index.html, as the frame of every page (2026-12-23).

    A visitor from a search lands in Matchday, not on a copy of it: the same
    file, with this page's title, description and text put in. The text is what
    a search engine reads before any script runs, and what a browser
    without scripts gets; everyone else sees only the app, open at the same
    address (.appOpens in pages.css, ENTRY and pageParams() in app-1-core.js).
    """

    def __init__(self, build: str, source: pathlib.Path = APP_SHELL):
        html = source.read_text(encoding="utf-8").replace("__BUILD__", build)
        self.home_title = re.search(r"<title>(.*?)</title>", html).group(1)
        # The other tabs start empty: only this page's text is on screen first.
        html, views = re.subn(r'(<div class="view" id="view-home">).*?(</div>)(<div class="view" id="view-matches">)<div class="empty">[^<]*</div></div>',
                              lambda m: m.group(1) + "</div>" + m.group(3) + "</div>", html, flags=re.S)
        html, base = re.subn(r'(<meta charset="UTF-8">\n)', r'\1<base href="/">\n', html)
        html, ld = re.subn(r'<script type="application/ld\+json">.*?</script>', "@@LD@@", html, flags=re.S)
        if (views, base, ld) != (1, 1, 1):
            raise ValueError("index.html no longer has the parts a page is built from")
        self.html = html

    @staticmethod
    def _put(html: str, pattern: str, value: str) -> str:
        html, found = re.subn(pattern, lambda m: m.group(1) + value + m.group(2), html)
        if not found:
            raise ValueError(f"index.html has nothing matching {pattern}")
        return html

    def page(self, *, url: str, path: str, title: str, description: str, ld: str, query: str, view: str, inside: str) -> str:
        entry = json.dumps({"path": path, "search": query, "title": title, "home": _unescape(self.home_title)},
                           ensure_ascii=False).replace("</", "<\\/")
        html = self.html
        for pattern, value in (
            (r"(<title>).*?(</title>)", title),
            (r'(<meta name="description" content=")[^"]*(">)', description),
            (r'(<link rel="canonical" href=")[^"]*(">)', url),
            (r'(<meta property="og:url" content=")[^"]*(">)', url),
            (r'(<meta (?:property="og|name="twitter):title" content=")[^"]*(">)', title),
            (r'(<meta (?:property="og|name="twitter):description" content=")[^"]*(">)', description),
        ):
            html = self._put(html, pattern, _esc(value))
        html = html.replace("@@LD@@", f'<script type="application/ld+json">{ld}</script>\n'
                            f'<link rel="stylesheet" href="pages.css?v={_esc(self.build_of())}">\n'
                            f"<script>window.MATCHDAY_ENTRY={entry};document.documentElement.classList.add('appOpens')</script>", 1)
        if view == "page":
            return self._put(html, r'(<div class="view" id="view-home">)(</div>)', f'</div><div class="view" id="view-page">{inside}')
        return self._put(html, rf'(<div class="view" id="view-{re.escape(view)}">)(</div>)', inside)

    def build_of(self) -> str:
        return re.search(r'name="matchday-build-sha" content="([^"]*)"', self.html).group(1)


class Site:
    def __init__(self, out: pathlib.Path, build: str, keep: bool = False):
        self.out, self.build, self.urls = out, build, []
        self.shell = Shell(build)
        # path -> html, held only when asked, so tests can read the pages
        # without re-opening two thousand files.
        self.pages: dict[str, str] | None = {} if keep else None

    def write(self, path: str, *, title: str, description: str, crumbs: list[tuple[str, str]],
              heading: str, tag: str, body: str, schema: list[dict] | None = None, app: str = "/",
              lastmod: str = "", changefreq: str = "daily", priority: str = "0.6",
              brand: str = "Matchday Terminal", own: bool = False) -> None:
        url = BASE_URL + path
        trail = [("Matchday", "")] + crumbs
        graph = [{
            "@type": "BreadcrumbList",
            "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": name,
                                 "item": BASE_URL + href} for i, (name, href) in enumerate(trail)],
        }] + (schema or [])
        ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/")
        crumb_html = " <span aria-hidden=\"true\">/</span> ".join(
            f'<a href="/{_esc(href)}">{_esc(name)}</a>' for name, href in trail[:-1])
        # Every address opens on the real page it stands for, and a visitor
        # never sees this text (owner, 2026-12-28): it is there for a search
        # engine, and for a browser without scripts. Only a page the app has no
        # version of (the CSV downloads) shows its own.
        query = "view=page" if own else app.partition("?")[2] or "view=home"
        view = dict(p.split("=", 1) for p in query.split("&") if "=" in p).get("view", "home")
        inside = f"""<div class="pgIn">
  <nav class="pgCrumbs" aria-label="Breadcrumb">{crumb_html}</nav>
  <div class="pgHead"><h1>{_esc(heading)}</h1><span class="pgTag">{_esc(tag)}</span></div>
{body}
  <p class="pgNote">{_esc(NOT_ADVICE)}</p>
</div>"""
        html = self.shell.page(url=url, path=f"/{path}", title=f"{title} | {brand}", description=description,
                               ld=ld, query=query, view=APP_VIEWS.get(view, view), inside=inside)
        target = self.out / path / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(html, encoding="utf-8", newline="\n")
        if self.pages is not None:
            self.pages[f"/{path}"] = html
        self.urls.append((url, lastmod, changefreq, priority))


def _section(label: str, inner: str) -> str:
    return f'  <section class="pgSection"><h2 class="seclbl">{_esc(label)}</h2>{inner}</section>\n' if inner else ""


def _tiles(items: list[tuple[str, str, str]]) -> str:
    """(label, value, note) cards; `value` may carry markup."""
    cells = "".join(
        f'<div class="pgTile"><span>{_esc(label)}</span><b>{value}</b>{f"<em>{_esc(note)}</em>" if note else ""}</div>'
        for label, value, note in items if value not in (None, "", "–"))
    return f'<div class="pgTiles">{cells}</div>' if cells else ""


def _table(head: list[str], rows: list[list[str]], numeric: set[int] = frozenset()) -> str:
    if not rows:
        return ""
    cls = lambda i: ' class="n"' if i in numeric else ""
    thead = "".join(f"<th scope=\"col\"{cls(i)}>{_esc(h)}</th>" for i, h in enumerate(head))
    tbody = "".join("<tr>" + "".join(f"<td{cls(i)}>{c}</td>" for i, c in enumerate(r)) + "</tr>" for r in rows)
    return f'<div class="pgScroll"><table class="pgTable"><thead><tr>{thead}</tr></thead><tbody>{tbody}</tbody></table></div>'


def _explain(summary: str, paragraphs: list[str]) -> str:
    inner = "".join(f"<p>{p}</p>" for p in paragraphs if p)
    return f'  <details class="pgExplain"><summary>{_esc(summary)}</summary>{inner}</details>\n' if inner else ""


def _green(text: str) -> str:
    return f'<span class="pct">{_esc(text)}</span>'


# --------------------------------------------------------------------------
# One sport's data, joined once
# --------------------------------------------------------------------------

class Sport:
    def __init__(self, key: str, snap: dict, now: dt.datetime | None = None,
                 history: dict | None = None, bracketology: dict | None = None):
        self.key, self.cfg = key, SPORTS[key]
        # Eastern wall time of this build. The snapshot is only as new as the
        # engine's last push, so some of its "upcoming" games have started.
        self.now = now or eastern(dt.datetime.now(dt.timezone.utc).isoformat())
        self.path = self.cfg["path"]
        table = snap.get(self.cfg["rankings"]) or {}
        self.table = table
        self.teams = [t for t in table.get("rankings") or [] if t.get("name")]
        self.by_name = {t["name"]: t for t in self.teams}
        self.slugs = {t["name"]: slug(t["name"]) for t in self.teams}
        self.profiles = (snap.get(self.cfg["profiles"]) or {}).get("teams") or {}
        self.card = ((snap.get("MATCHDAY_ENGINE_SCORECARD") or {}).get("sports") or {}).get(key) or {}
        self.results = [r for r in snap.get("MATCHDAY_ENGINE_RESULTS") or [] if r.get("sport") == key]
        self.rank = {k: _ranks(self.teams, k, hi) for k, hi in
                     (("sos", True), ("adj_o", True), ("adj_d", False))}
        # Four factors ranked among the rated teams, each in the direction that
        # helps: fewer turnovers on offense, more forced on defense.
        rated = [{"name": n, **p} for n, p in self.profiles.items() if n in self.by_name]
        self.factor_rank = {k: _ranks(rated, k, hi) for k, hi in FACTOR_DIRECTION.items()}
        self.app = f"/?view=home&sport={key}"
        self.past = load_past_season(key, self.table.get("season"), self.teams)
        self.weeks = _weekly(((history or {}).get(key) or {}).get("editions") or {}, self.cfg["opens"])
        self.tourney = _tourney_by_name(bracketology) if key == "ncaam" else {}
        self.tourney_as_of = str((bracketology or {}).get("as_of") or "")[:10]
        self.picks = [p for p in snap.get("MATCHDAY_ENGINE_PICKS") or [] if p.get("sport") == key]
        self.games = self._games(snap)
        self.short = short_names([t["name"] for t in self.teams]
                                 + [g[side] for g in self.games.values() for side in ("home", "away")], load_name_rule())
        self._upcoming = sorted((g for g in self.games.values() if "pick" in g and g["when"] > self.now),
                                key=lambda g: g["when"])
        self._graded = sorted((g for g in self.games.values() if "locked" in g),
                              key=lambda g: g["when"], reverse=True)

    def team_link(self, name: str) -> str:
        if name in self.slugs:
            return f'<a href="/{self.path}/teams/{self.slugs[name]}/">{_esc(name)}</a>'
        return _esc(name)

    def _games(self, snap: dict) -> dict[str, dict]:
        """Every game that earns a page, by slug. A locked pick outranks a live read."""
        games: dict[str, dict] = {}
        result_by_key = {(r.get("home"), r.get("away"), r.get("played_on")): r for r in self.results}
        for row in self.card.get("recent") or []:
            away, sep, home = str(row.get("event_name") or "").partition(" at ")
            when = eastern(row.get("starts_at"))
            if not sep or not when:
                continue
            key = f"{when:%Y-%m-%d}-{slug(away)}-at-{slug(home)}"
            games.setdefault(key, {"slug": key, "home": home, "away": away, "when": when, "locked": row,
                                   "result": result_by_key.get((home, away, f"{when:%Y-%m-%d}"))})
        for pick in snap.get("MATCHDAY_ENGINE_PICKS") or []:
            when = eastern(pick.get("kickoff"))
            if pick.get("sport") != self.key or not when or pick.get("model_pct") is None:
                continue
            key = f"{when:%Y-%m-%d}-{slug(pick.get('away'))}-at-{slug(pick.get('home'))}"
            games.setdefault(key, {"slug": key, "home": pick.get("home"), "away": pick.get("away"),
                                   "when": when, "pick": pick})
        return games

    def game_link(self, game: dict, text: str) -> str:
        return f'<a href="/{self.path}/games/{game["slug"]}/">{text}</a>'

    def upcoming(self) -> list[dict]:
        return self._upcoming

    def graded(self) -> list[dict]:
        return self._graded

    def side_pct(self, pick: dict, name: str):
        for side in pick.get("sides") or []:
            if side.get("selection") == name:
                return side.get("model_pct")
        return None

    def market_pct(self, pick: dict, name: str):
        market = pick.get("market_pct")
        if market is None:
            return None
        return market if pick.get("pick_name") == name else round(100 - market, 1)


# --------------------------------------------------------------------------
# Rating history and tournament odds
# --------------------------------------------------------------------------

def _load_json(path: pathlib.Path) -> dict:
    try:
        return json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _weekly(editions: dict, opens: tuple[int, int]) -> list[tuple[dt.date, dict]]:
    """One edition per week, the latest, from the preseason edition onward.

    A Sunday ship and a Monday or Tuesday correction are the same week, so
    dates are grouped by the ISO week of the date two days earlier.
    """
    weeks: dict = {}
    for date in sorted(editions):
        try:
            day = dt.date.fromisoformat(date)
        except ValueError:
            continue
        weeks[(day - dt.timedelta(days=2)).isocalendar()[:2]] = (day, editions[date])
    rows = sorted(weeks.values(), key=lambda r: r[0])
    if not rows:
        return []
    last = rows[-1][0]
    start = dt.date(last.year, *opens)
    if start > last:
        start = dt.date(last.year - 1, *opens)
    before = [r for r in rows if r[0] < start]
    return before[-1:] + [r for r in rows if r[0] >= start]


def _tourney_by_name(bracketology: dict | None) -> dict[str, dict]:
    out: dict[str, dict] = {}
    for row in ((bracketology or {}).get("teams") or {}).values():
        if row.get("team_name"):
            out[row["team_name"]] = row
    # A team in the field carries round odds for the bracket as drawn.
    for row in (bracketology or {}).get("field") or []:
        if row.get("team_name"):
            out[row["team_name"]] = {**out.get(row["team_name"], {}), **row}
    return out


def _chance(p) -> str:
    if p is None:
        return ""
    v = float(p) * 100
    if 0 < v < 0.1:
        return "<0.1%"
    if 99.9 < v < 100:
        return ">99.9%"
    return f"{v:.1f}%"


def _md(day: dt.date) -> str:
    return f"{day:%b} {day.day}"


def _history_points(name: str, sport: "Sport") -> tuple[list[tuple], bool]:
    """(date, rating, rank) per weekly edition, and whether the first is the preseason one."""
    points = [(day, *teams[name]) for day, teams in sport.weeks if name in teams]
    if len(points) < 2:
        return [], False
    opens = dt.date(points[-1][0].year, *sport.cfg["opens"])
    if opens > points[-1][0]:
        opens = dt.date(opens.year - 1, *sport.cfg["opens"])
    return points, points[0][0] < opens


def _history_section(name: str, sport: "Sport") -> str:
    points, preseason = _history_points(name, sport)
    if not points:
        return ""
    label = lambda i: "Preseason" if i == 0 and preseason else _md(points[i][0])
    ratings = [p[1] for p in points]
    lo, hi = min(ratings), max(ratings)
    if hi - lo < 4:
        lo, hi = lo - (4 - (hi - lo)) / 2, hi + (4 - (hi - lo)) / 2
    W, H, L, R, T, B = 640, 180, 44, 74, 16, 28
    x = lambda i: L + (W - L - R) * i / (len(points) - 1)
    y = lambda v: T + (H - T - B) * (1 - (v - lo) / (hi - lo))
    grid = "".join(f'<line x1="{L}" x2="{W - R}" y1="{y(v):.1f}" y2="{y(v):.1f}"/>'
                   f'<text x="{L - 8}" y="{y(v) + 4:.1f}" text-anchor="end">{v:.1f}</text>'
                   for v in (hi, (hi + lo) / 2, lo))
    line = " ".join(f"{x(i):.1f},{y(p[1]):.1f}" for i, p in enumerate(points))
    dots = "".join(f'<circle cx="{x(i):.1f}" cy="{y(p[1]):.1f}" r="{4.5 if i == len(points) - 1 else 2.5}">'
                   f'<title>{_esc(label(i))}: rating {p[1]:.2f}, #{p[2]}</title></circle>'
                   for i, p in enumerate(points))
    end = points[-1]
    first = points[0]
    owner = name + ("'" if name.endswith("s") else "'s")
    summary = (f"{owner} power rating by week, from {first[1]:.1f} (#{first[2]}) "
               f"{'in the preseason' if preseason else 'on ' + label(0)} to {end[1]:.1f} (#{end[2]}) on {_md(end[0])}.")
    chart = (f'<figure class="pgChart"><svg viewBox="0 0 {W} {H}" role="img" aria-label="{_esc(summary)}">'
             f'<g class="pgChartGrid">{grid}</g><polyline class="pgChartLine" points="{line}"/>'
             f'<g class="pgChartDots">{dots}</g>'
             f'<text class="pgChartEnd" x="{x(len(points) - 1) + 10:.1f}" y="{y(end[1]) + 4:.1f}">{end[1]:.1f}</text>'
             f'<text class="pgChartAxis" x="{L}" y="{H - 6}">{_esc(label(0))}</text>'
             f'<text class="pgChartAxis" x="{W - R}" y="{H - 6}" text-anchor="end">{_esc(label(len(points) - 1))}</text>'
             f'</svg></figure>')
    best = min(range(len(points)), key=lambda i: (points[i][2], points[i][0]))
    worst = min(range(len(points)), key=lambda i: (-points[i][2], points[i][0]))
    change = end[1] - first[1]
    tone = "pct" if change > 0 else "loss" if change < 0 else ""
    tiles = _tiles([
        ("Start", f"#{first[2]}", f"{label(0)} · rating {first[1]:.1f}"),
        ("Best rank", f"#{points[best][2]}", "now" if points[best][2] == end[2] and best == len(points) - 1
         else f"first on {label(best)}"),
        ("Lowest rank", f"#{points[worst][2]}", f"first on {label(worst)}"),
        ("Change", f'<span class="{tone}">{change:+.1f}</span>' if tone else f"{change:+.1f}",
         "rating points since the preseason" if preseason else f"rating points since {label(0)}"),
    ])
    note = (f'<p class="pgNote">One point per weekly ratings edition, {len(points)} in all. '
            f'<a href="/learn/what-a-rating-is/">What a rating is</a>.</p>')
    return _section("Rating this season", f'<div class="pgHistory">{chart}{tiles}</div>{note}')


def _tourney_section(name: str, sport: "Sport") -> str:
    row = sport.tourney.get(name)
    odds = (row or {}).get("odds") or {}
    if odds.get("make_field") is None:
        return ""
    seeds = {k: v for k, v in (odds.get("seed") or {}).items() if k != "out" and v}
    likely = max(seeds.items(), key=lambda kv: (kv[1], -int(kv[0]))) if seeds and odds["make_field"] >= 0.05 else None
    rounds = odds.get("rounds") or {}
    tiles = _tiles([
        ("Make the field", _green(_chance(odds["make_field"])), "at-large or automatic bid"),
        ("Likeliest seed", likely[0] if likely else "", f"{_chance(likely[1])} chance" if likely else ""),
        ("Sweet 16", _green(_chance(rounds.get("S16"))) if rounds.get("S16") is not None else "", ""),
        ("Final Four", _green(_chance(rounds.get("F4"))) if rounds.get("F4") is not None else "", ""),
        ("Title", _green(_chance(rounds.get("champion"))) if rounds.get("champion") is not None else "", ""),
    ])
    note = (f'<p class="pgNote">From bracketology{" as of " + _esc(sport.tourney_as_of) if sport.tourney_as_of else ""}. '
            + ("Round odds are for the bracket as it is drawn today. " if rounds else "")
            + f'<a href="/college-basketball/bracketology/">See the projected bracket</a>.</p>')
    return _section("Tournament odds", f'<div class="pgTourney">{tiles}</div>' + note)


# --------------------------------------------------------------------------
# Team pages
# --------------------------------------------------------------------------

# --------------------------------------------------------------------------
# Last season, from Matchday's own game archive
# --------------------------------------------------------------------------

# Rated names the archive spells too differently for the prefix match.
ARCHIVE_ALIASES = {"St. Thomas Tommies": "St. Thomas-Minnesota", "LSU New Orleans Privateers": "New Orleans"}


def _previous_label(key: str, season) -> str:
    """The archive's label for the season before this one (both sports -> "2025-26" this winter).

    Basketball seasons are named for the year they end (2027 = 2026-27),
    football for the year they start (2026 = 2026-27).
    """
    try:
        year = int(season)
    except (TypeError, ValueError):
        return ""
    start = year - 2 if key == "ncaam" else year - 1
    return f"{start}-{str(start + 1)[2:]}"


def _current_label(key: str, season) -> str:
    """The archive's label for this season: "2026-27" for football 2026 and basketball 2027."""
    try:
        year = int(season)
    except (TypeError, ValueError):
        return ""
    start = year - 1 if key == "ncaam" else year
    return f"{start}-{str(start + 1)[2:]}"


def load_past_season(key: str, season, teams: list[dict], archive: pathlib.Path = ARCHIVE) -> dict:
    """Every rated team's finished games last season, keyed by its rated name."""
    return load_archive_season(key, _previous_label(key, season), teams, archive)


def load_archive_season(key: str, label: str, teams: list[dict], archive: pathlib.Path = ARCHIVE) -> dict:
    """Every rated team's finished games in one archived season, keyed by its rated name.

    The archive names schools the way its source did ("Duke"); the ratings use
    full names ("Duke Blue Devils"). archive_backfill's matcher joins them and
    refuses any short name two rated teams would both claim, so a game is never
    filed under the wrong school. Teams it cannot place simply get no section.
    """
    import csv as _csv
    path = archive / key / f"{label}.csv"
    if not label or not path.is_file():
        return {}
    with open(path, encoding="utf-8", newline="") as handle:
        rows = [r for r in _csv.DictReader(handle) if r.get("status") == "FINISHED"
                and str(r.get("home_score") or "").strip() and str(r.get("away_score") or "").strip()]
    shorts = sorted({n for r in rows for n in (r["home_name"], r["away_name"]) if n})
    try:
        import archive_backfill
        mapped = archive_backfill.handoff_name_map([t["name"] for t in teams], shorts)
    except Exception:  # the section is optional; a matcher failure never fails the build
        mapped = {}
    known = set(shorts)
    full_for = {}
    for team in teams:
        short = ARCHIVE_ALIASES.get(team["name"]) or mapped.get(team["name"])
        if short in known:
            full_for[short] = team["name"]
    games: dict[str, list[dict]] = {}
    for r in sorted(rows, key=lambda r: r.get("date_utc") or ""):
        for side, other in (("home", "away"), ("away", "home")):
            name = full_for.get(r[f"{side}_name"])
            if not name:
                continue
            games.setdefault(name, []).append({
                "id": r.get("game_id") or "", "date": (r.get("date_utc") or "")[:10], "kickoff": r.get("date_utc") or "", "home": side == "home",
                "opponent": full_for.get(r[f"{other}_name"]) or r[f"{other}_name"],
                "for": int(float(r[f"{side}_score"])), "against": int(float(r[f"{other}_score"])),
                "post": (r.get("stage") or "").lower() == "postseason",
            })
    return {"label": label, "games": games, "names": full_for}


def _past_summary(name: str, sport: "Sport") -> dict | None:
    """Last season in a few numbers, plus its postseason (or its last six games)."""
    past = sport.past or {}
    games = (past.get("games") or {}).get(name) or []
    if len(games) < 5:
        return None
    n = len(games)
    streak = best = 0
    for g in games:
        streak = streak + 1 if g["for"] > g["against"] else 0
        best = max(best, streak)
    post = [g for g in games if g["post"]]
    return {"label": past["label"], "n": n, "wins": sum(g["for"] > g["against"] for g in games),
            "scored": sum(g["for"] for g in games) / n, "allowed": sum(g["against"] for g in games) / n,
            "streak": best, "post": bool(post), "last": (post or games)[-6:]}


def _past_section(name: str, sport: "Sport") -> str:
    s = _past_summary(name, sport)
    if not s:
        return ""
    wins, n, scored, allowed, post, past = s["wins"], s["n"], s["scored"], s["allowed"], s["post"], s
    tiles = _tiles([
        ("Record", f"{wins}–{n - wins}", f"{n} games"),
        ("Points per game", _esc(_num(scored)), f"allowed {_num(allowed)}"),
        ("Average margin", _esc(_num(scored - allowed, sign=True)), "per game"),
        ("Longest win streak", str(s["streak"]), "games"),
    ])
    rows = []
    for g in s["last"]:
        when = dt.date.fromisoformat(g["date"]) if g["date"] else None
        won = g["for"] > g["against"]
        rows.append([
            _esc(f"{when:%b} {when.day}" if when else ""),
            ("vs " if g["home"] or g["post"] else "at ") + sport.team_link(g["opponent"]),
            f'<span class="{"win" if won else "loss"}">{"W" if won else "L"}</span> {g["for"]}–{g["against"]}',
        ])
    label = "Postseason" if post else "How it ended"
    note = '<p class="pgNote">Every final from Matchday’s own game archive.</p>'
    return _section(f"Last season, {past['label']}",
                    tiles + f'<h3 class="pgSub">{label}</h3>' + _table(["Date", "Opponent", "Result"], rows, {2}) + note)


def _team_page(site: Site, sport: Sport) -> None:
    total, edition = len(sport.teams), sport.table.get("published_on") or ""
    season = sport.table.get("season")
    for team in sport.teams:
        name, path = team["name"], f"{sport.path}/teams/{sport.slugs[team['name']]}/"
        rank, rating = team.get("rank"), team.get("rating")
        move = team.get("movement")
        moved = "" if not move else (f"up {move} this week" if move > 0 else f"down {-move} this week")
        tiles = _tiles([
            ("Power rating", _esc(_num(rating, 2)), ""),
            ("Rank", f"#{rank}", f"of {total}" + (f" · {moved}" if moved else "")),
            ("Record", _esc(team.get("record") or ""), ""),
            ("Strength of schedule", _esc(_num(team.get("sos"), 2)),
             f"{_ordinal(sport.rank['sos'][name])} toughest" if name in sport.rank["sos"] else ""),
            ("Offense vs average", _esc(_num(team.get("adj_o"))),
             f"{_ordinal(sport.rank['adj_o'][name])}" if name in sport.rank["adj_o"] else ""),
            ("Defense vs average", _esc(_num(team.get("adj_d"))),
             f"{_ordinal(sport.rank['adj_d'][name])}" if name in sport.rank["adj_d"] else ""),
        ])
        body = "  " + tiles + "\n"
        body += _history_section(name, sport)
        if sport.key == "ncaam":
            body += _tourney_section(name, sport)

        ahead = [g for g in sport.upcoming() if name in (g["home"], g["away"])]
        rows = []
        for game in ahead:
            pick, home = game["pick"], game["home"] == name
            other = game["away"] if home else game["home"]
            rows.append([
                sport.game_link(game, _esc(_short_day(game["when"]))),
                ("vs " if home else "at ") + sport.team_link(other),
                _green(_win_pct(sport.side_pct(pick, name))),
                _esc(_win_pct(sport.market_pct(pick, name))),
            ])
        body += _section("Upcoming games", _table(["Date", "Opponent", "Model win chance", "Market"], rows, {2, 3}))

        played = sorted((r for r in sport.results if name in (r.get("home"), r.get("away"))),
                        key=lambda r: r.get("played_on") or "", reverse=True)
        rows = []
        for res in played:
            home = res["home"] == name
            mine, theirs = (res["home_score"], res["away_score"]) if home else (res["away_score"], res["home_score"])
            won = res.get("winner") == name
            when = eastern(res.get("kickoff"))
            rows.append([
                _esc(_short_day(when) if when else res.get("played_on") or ""),
                ("vs " if home or res.get("neutral") else "at ") + sport.team_link(res["away"] if home else res["home"]),
                f'<span class="{"win" if won else "loss"}">{"W" if won else "L"}</span> {int(mine)}–{int(theirs)}',
            ])
        body += _section("Recent results", _table(["Date", "Opponent", "Result"], rows, {2}))

        prof = sport.profiles.get(name) or {}
        if sport.key == "ncaaf" and prof.get("ppa_adj") is not None:
            body += _section("Efficiency, opponent-adjusted", _tiles([
                ("EPA per play", _esc(_num(prof.get("ppa_adj"), 3, sign=True)), "offense"),
                ("EPA allowed per play", _esc(_num(prof.get("def_ppa_allowed_adj"), 3, sign=True)), "defense"),
                ("Success rate", _green(_pct((prof.get("success_rate_adj") or 0) * 100)), "offense"),
                ("Success rate allowed", _green(_pct((prof.get("def_success_rate_allowed_adj") or 0) * 100)), "defense"),
            ]))
        if sport.key == "ncaam" and prof.get("efg") is not None:
            ranked = len(sport.factor_rank["efg"])
            factor = lambda k: (_green(_pct((prof.get(k) or 0) * 100))
                                + (f'<small class="pgRank">{_ordinal(sport.factor_rank[k][name])}</small>'
                                   if name in sport.factor_rank[k] else ""))
            body += _section("Four factors", _table(
                ["", "Shooting (eFG%)", "Turnover rate", "Off. rebound rate", "Free-throw rate"],
                [["Offense", factor("efg"), factor("tov_rate"), factor("orb_rate"), factor("ft_rate")],
                 ["Defense", factor("def_efg"), factor("def_tov_rate"), factor("def_orb_rate"), factor("def_ft_rate")]],
                {1, 2, 3, 4}) + f'<p class="pgNote">Each rank is out of {ranked} Division I teams, 1st being best: '
                'the lowest turnover rate on offense, the most turnovers forced on defense.'
                + (f' Tempo {_esc(_num(prof.get("tempo")))} possessions per game, over {int(prof.get("games") or 0)} games.'
                   if prof.get("tempo") else "") + '</p>')

        body += _past_section(name, sport)

        margin = abs(float(rating or 0))
        verb = "beat" if (rating or 0) >= 0 else "lose to"
        body += _explain("What these numbers mean", [
            f"A rating of {_esc(_num(rating, 2))} means {_esc(name)} would be expected to {verb} "
            f"{sport.cfg['average']} by about {margin:.0f} points on a neutral field. "
            f'<a href="/learn/what-a-rating-is/">What a rating is</a>.',
            (f"Its opponents so far average a rating of {_esc(_num(team.get('sos'), 2))}, the "
             f"{_ordinal(sport.rank['sos'][name])} toughest schedule of {total}. "
             f'<a href="/learn/strength-of-schedule/">Why schedule matters</a>.') if name in sport.rank["sos"] else "",
            (f"Against an average opponent it would be expected to score about {_esc(_num(team.get('adj_o')))} "
             f"points and allow about {_esc(_num(team.get('adj_d')))}.") if team.get("adj_o") is not None else "",
            (f"It started the season ranked {_ordinal(team['preseason_rank'])}. "
             f'<a href="/learn/preseason-ratings/">How preseason ratings are built</a>.')
            if team.get("preseason_rank") else "",
            'A win chance is how often a team would win the same game played many times. '
            '<a href="/learn/win-probability/">Reading a win probability</a>.',
        ])
        body += (f'  <p class="pgNote">Ratings edition {_esc(edition)}. '
                 f'<a href="/?view=rankings&amp;sport={sport.key}">See every team</a>.</p>\n')

        conf = team.get("conference") or ""
        site.write(
            path,
            title=f"{sport.short.get(name, name)} {sport.cfg['label'].split()[-1].capitalize()} Rating, Schedule and Predictions",
            brand="Matchday",
            description=(f"{name} are rated {_num(rating, 2)}, #{rank} of {total}, at {team.get('record') or 'no record yet'}. "
                         f"Strength of schedule, offense and defense ratings, and a win probability for every upcoming game."),
            crumbs=[(sport.cfg["label"], f"{sport.path}/"), ("Teams", f"{sport.path}/teams/"), (name, path)],
            heading=name,
            tag=" · ".join(x for x in (conf, f"{season} team rating") if x),
            body=body,
            schema=[{"@type": "SportsTeam", "name": name, "sport": sport.cfg["label"],
                     **({"memberOf": {"@type": "SportsOrganization", "name": conf}} if conf else {})}],
            lastmod=edition, priority="0.7",
            app=f"/?view=teams&sport={sport.key}&team={sport.slugs[name]}",
        )


# --------------------------------------------------------------------------
# Game pages
# --------------------------------------------------------------------------

def _compare(sport: Sport, game: dict) -> str:
    rows = []
    for name in (game["away"], game["home"]):
        team = sport.by_name.get(name)
        if team:
            rows.append([sport.team_link(name), f"#{team.get('rank')}", _esc(_num(team.get("rating"), 2)),
                         _esc(team.get("record") or ""), _esc(_num(team.get("adj_o"))),
                         _esc(_num(team.get("adj_d"))), _esc(_num(team.get("sos"), 2))])
    return _table(["Team", "Rank", "Rating", "Record", "Adj. offense", "Adj. defense", "Schedule"], rows,
                  {1, 2, 3, 4, 5, 6})


def load_venues(key: str) -> list[tuple[dt.datetime, str, str, str]]:
    """(Eastern start, home, away, venue) for every fixture in data_<key>.json.

    The fixture feed names the venue; the snapshot does not. Missing file, no venues.
    """
    rows = []
    for m in (_load_json(pathlib.Path(f"data_{key}.json")) or {}).get("matches") or []:
        when, venue = eastern(m.get("kickoff")), str(m.get("venue") or "").strip()
        home, away = (m.get("home") or {}).get("name"), (m.get("away") or {}).get("name")
        if when and venue and home and away:
            rows.append((when, home, away, venue))
    return rows


def _same_team(full: str, short: str) -> bool:
    """The snapshot's "Clemson Tigers" is the fixture feed's "Clemson"."""
    return full == short or full.startswith(short + " ")


def _venue_for(game: dict, venues: list[tuple[dt.datetime, str, str, str]]) -> str:
    """A game's venue, only when exactly one fixture matches its start and both teams."""
    found = {v for when, home, away, v in venues
             if abs((when - game["when"]).total_seconds()) <= 3 * 3600
             and _same_team(str(game["home"] or ""), home) and _same_team(str(game["away"] or ""), away)}
    return found.pop() if len(found) == 1 else ""


def _iso_eastern(when: dt.datetime) -> str:
    """An Eastern wall time with its UTC offset, as Google's event dates require."""
    for hours in (4, 5):
        if eastern((when + dt.timedelta(hours=hours)).isoformat()) == when:
            return f"{when.isoformat()}-0{hours}:00"
    return when.isoformat()


def _place(venue: str) -> dict:
    """"Memorial Stadium (Clemson, SC)" as a schema.org Place."""
    name, _, where = venue.partition(" (")
    place = {"@type": "Place", "name": name.strip() or venue}
    if where.rstrip(")"):
        place["address"] = where.rstrip(")")
    else:
        place["address"] = place["name"]
    return place


def _event_schema(sport: Sport, game: dict, path: str, final: tuple[str, str] | None = None) -> dict | None:
    """schema.org SportsEvent for a game page: who, where, when, and the score once final.

    Google requires a location, so a game with no known venue gets no event markup
    rather than an invented one.
    """
    if not game.get("venue"):
        return None
    def team(name: str) -> dict:
        out = {"@type": "SportsTeam", "name": name}
        if name in sport.slugs:
            out["url"] = f"{BASE_URL}{sport.path}/teams/{sport.slugs[name]}/"
        return out
    event = {
        "@type": "SportsEvent",
        "name": f"{game['away']} at {game['home']}",
        "url": BASE_URL + path,
        "sport": sport.cfg["label"],
        "startDate": _iso_eastern(game["when"]),
        "eventStatus": "https://schema.org/EventScheduled",
        "homeTeam": team(game["home"]),
        "awayTeam": team(game["away"]),
        "competitor": [team(game["away"]), team(game["home"])],
        "performer": [team(game["away"]), team(game["home"])],
        "location": _place(game["venue"]),
        "image": SOCIAL_IMAGE_URL,
    }
    if final:
        event["description"] = f"Final: {game['away']} {final[0]}, {game['home']} {final[1]}."
    return event


def _game_app(sport: Sport, game: dict, view: str) -> str:
    """The app with this game's window open. The graded record carries no game
    id, so the app finds the game by its teams and day (gameByTeams())."""
    return f"/?view={view}&sport={sport.key}&" + urllib.parse.urlencode(
        {"away": game["away"], "home": game["home"], "on": _iso_eastern(game["when"])})


def _game_page(site: Site, sport: Sport, game: dict, generated: str) -> None:
    home, away, when = game["home"], game["away"], game["when"]
    path = f"{sport.path}/games/{game['slug']}/"
    crumbs = [(sport.cfg["label"], f"{sport.path}/"), ("Games", f"{sport.path}/games/"),
              (f"{away} at {home}", path)]
    lock_rule = str((sport.card.get("lock_policy") or {}).get("rule") or "").replace("the market price", "the market's chance")
    # Search results cut a title near 60 characters, so it is the matchup in
    # the names people type, what the page is, and the date.
    matchup = f"{sport.short.get(away, away)} vs {sport.short.get(home, home)}"
    date = f"{when:%b} {when.day}"

    if "locked" in game:
        row, res = game["locked"], game.get("result")
        pending = row.get("result") not in ("win", "loss")
        won = row.get("result") == "win"
        home_score, _, away_score = str(row.get("score") or "").partition("–")
        final = (f"{_esc(away)} {_esc(away_score)}, {_esc(home)} {_esc(home_score)}"
                 if home_score and away_score and not pending else "")
        tiles = _tiles([
            ("Locked pick", _esc(row.get("selection") or ""), "frozen an hour before the start"),
            ("Model win chance", _green(_win_pct(row.get("probability_pct"))), "at the lock"),
            ("Market's chance", _esc(_win_pct(row.get("market_probability_pct"))), "at the lock"),
            ("Result", "Awaiting final" if pending else
             f'<span class="{"win" if won else "loss"}">{"Won" if won else "Lost"}</span>', ""),
        ])
        body = (f'  <p class="pgFinal">{final}</p>\n' if final else "") + "  " + tiles + "\n"
        metrics = (res or {}).get("play_metrics") or {}
        if metrics.get("home") and metrics.get("away"):
            rows = [[sport.team_link(n), str(m.get("plays") or ""), _esc(_num(m.get("epa_per_play"), 3, sign=True)),
                     _green(_pct((m.get("success_rate") or 0) * 100))]
                    for n, m in ((away, metrics["away"]), (home, metrics["home"]))]
            body += _section("How it played", _table(["Team", "Plays", "EPA per play", "Success rate"], rows, {1, 2, 3}))
        rates = (res or {}).get("box_rates") or {}
        if rates.get("home") and rates.get("away"):
            rows = [[sport.team_link(n), _esc(_num(r.get("points_per_100"), 1)),
                     *(_esc(_pct((r.get(k) or 0) * 100)) for k in ("efg", "tov_rate", "orb_rate", "ft_rate"))]
                    for n, r in ((away, rates["away"]), (home, rates["home"]))]
            body += _section("How it played", _table(
                ["Team", "Points per 100", "eFG%", "Turnover rate", "Off. rebound rate", "Free-throw rate"],
                rows, {1, 2, 3, 4, 5}))
        body += _section("The two teams today", _compare(sport, game))
        body += _explain("How a pick is locked and graded", [
            _esc(lock_rule),
            'The pick is graded on one question: did the team the model favoured win. '
            '<a href="/learn/reading-the-scorecard/">Reading the scorecard</a>.',
            'EPA per play is how much each play changed the expected score; success rate is the share of plays '
            'that kept the offense on schedule. <a href="/learn/football-efficiency/">Football efficiency</a>.'
            if metrics else "",
        ])
        body += (f'  <p class="pgNote"><a href="/?view=score&amp;sport={sport.key}">'
                 f'See the full graded record</a>.</p>\n')
        outcome = "awaiting a final score" if pending else ("won" if won else "lost")
        site.write(
            path,
            title=f"{matchup} {'Prediction' if pending else 'Pick and Result'}, {date}", brand="Matchday",
            description=(f"Matchday locked {row.get('selection')} at {_win_pct(row.get('probability_pct'))} before "
                         f"{away} at {home}. The pick {outcome}." + (f" Final: {away} {away_score}, {home} {home_score}." if final else "")),
            crumbs=crumbs, heading=f"{away} at {home}",
            tag=f"{_day(when)} · {'locked' if pending else 'final'}",
            body=body, lastmod=f"{when:%Y-%m-%d}", changefreq="monthly" if not pending else "daily", priority="0.4",
            schema=[x for x in [_event_schema(sport, game, path, final=(away_score, home_score) if final else None)] if x],
            app=_game_app(sport, game, "results"),
        )
        return

    pick = game["pick"]
    favourite = pick.get("pick_name") or ""
    line, score = pick.get("model_line") or {}, pick.get("projected_score") or {}
    margin = line.get("home_margin")
    # A near coin flip can lean the other way from the pick: show no margin then.
    if margin is not None and ((pick.get("pick") == "h" and margin < 0) or (pick.get("pick") == "a" and margin > 0)):
        margin = None
    tiles = _tiles([
        (f"{away} win chance", _green(_win_pct(sport.side_pct(pick, away))), "model"),
        (f"{home} win chance", _green(_win_pct(sport.side_pct(pick, home))), "model"),
        ("Market's chance", _esc(_win_pct(pick.get("market_pct"))), favourite if pick.get("market_pct") is not None else ""),
        ("Projected score", _esc(f"{score.get('away')}–{score.get('home')}") if score.get("home") is not None else "",
         f"{away} – {home}"),
        ("Projected margin", _esc(f"{home if margin >= 0 else away} by {abs(margin):.1f}") if margin is not None else "", ""),
        ("Projected total", _esc(_num(line.get("total"))), "points"),
    ])
    body = "  " + tiles + "\n"
    body += '  <p class="pgNote">The model\'s last forecast at least an hour before the start is the one graded.</p>\n'
    body += _section("The two teams", _compare(sport, game))
    body += _explain("How to read this forecast", [
        f"A win chance is how often a team would win if this game were played many times. It is not a promise. "
        f'<a href="/learn/win-probability/">Reading a win probability</a>.',
        "The market's chance is the win probability the wider market gives the same team. "
        f'{_esc(NOT_ADVICE)} <a href="/learn/model-vs-market/">Model vs market</a>.',
        _esc(lock_rule),
    ])
    body += (f'  <p class="pgNote">Forecast generated {_esc(str(pick.get("generated_at") or generated)[:16].replace("T", " "))} UTC. '
             f'<a href="/?view=games&amp;sport={sport.key}">See this week\'s games</a>.</p>\n')
    site.write(
        path,
        title=f"{matchup} Prediction, {date}", brand="Matchday",
        description=(f"Matchday's live forecast for {away} at {home} on {_day(when)}: {favourite} "
                     f"{_win_pct(pick.get('model_pct'))} to win" +
                     (f", against the market's chance of {_win_pct(pick.get('market_pct'))}" if pick.get("market_pct") is not None else "") +
                     ". Projected score, margin and both teams' ratings."),
        crumbs=crumbs, heading=f"{away} at {home}",
        tag=f"{_day(when)} · {_clock(when)} · " + ("live forecast" if when > sport.now else "forecast, awaiting result"),
        body=body, lastmod=generated[:10], changefreq="hourly", priority="0.6",
        schema=[x for x in [_event_schema(sport, game, path)] if x],
        app=_game_app(sport, game, "games"),
    )


# --------------------------------------------------------------------------
# Hubs and lists
# --------------------------------------------------------------------------

def _ratings_rows(sport: Sport, teams: list[dict]) -> list[list[str]]:
    return [[f"{t.get('rank')}", sport.team_link(t["name"]), _esc(t.get("conference") or ""),
             _esc(_num(t.get("rating"), 2)), _esc(t.get("record") or ""), _esc(_num(t.get("sos"), 2))] for t in teams]


def _upcoming_rows(sport: Sport, games: list[dict]) -> list[list[str]]:
    return [[_esc(f"{_short_day(g['when'])} · {_clock(g['when'])}"),
             sport.game_link(g, f"{_esc(g['away'])} at {_esc(g['home'])}"),
             _esc(g["pick"].get("pick_name") or ""), _green(_win_pct(g["pick"].get("model_pct"))),
             _esc(_win_pct(g["pick"].get("market_pct")))] for g in games]


def _graded_rows(sport: Sport, games: list[dict]) -> list[list[str]]:
    rows = []
    for g in games:
        row = g["locked"]
        state = row.get("result")
        mark = (f'<span class="{state}">{"Won" if state == "win" else "Lost"}</span>'
                if state in ("win", "loss") else "Awaiting final")
        rows.append([_esc(_short_day(g["when"])), sport.game_link(g, f"{_esc(g['away'])} at {_esc(g['home'])}"),
                     _esc(row.get("selection") or ""), _green(_win_pct(row.get("probability_pct"))), mark])
    return rows


def _record_tiles(sport: Sport) -> str:
    rec = sport.card.get("record") or {}
    if not rec.get("picks"):
        return ""
    # Never the hit rate alone: the cards are mostly favourites, so it is read
    # next to what the model's own probabilities expected.
    return _tiles([
        ("Graded picks", f"{rec.get('wins')}–{rec.get('losses')}", "wins–losses"),
        ("Hit rate", _green(_pct(rec.get("hit_rate_pct"))), f"{_pct(rec.get('expected_hit_rate_pct'))} expected"),
    ])


def _sport_pages(site: Site, sport: Sport, generated: str) -> None:
    label, season = sport.cfg["label"], sport.table.get("season")
    edition = sport.table.get("published_on") or ""
    head = ["#", "Team", "Conference", "Rating", "Record", "Schedule"]
    up, graded = sport.upcoming(), sport.graded()

    body = "  " + _tiles([
        ("Teams rated", str(len(sport.teams)), ""),
        ("Games with a forecast", str(len(up)), ""),
    ]) + "\n"
    body += _section("Next games", _table(["When", "Game", "Model pick", "Win chance", "Market"],
                                          _upcoming_rows(sport, up[:12]), {3, 4})
                     + f'<p class="pgMore"><a href="/{sport.path}/games/">All games and graded picks</a> · '
                     + ('<a href="/college-football/bowls/">Bowl and playoff predictions</a>' if sport.key == "ncaaf"
                        else '<a href="/college-basketball/bracketology/">Bracketology</a>') + '</p>')
    body += _section("Top 25 by power rating", _table(head, _ratings_rows(sport, sport.teams[:25]), {0, 3, 4, 5})
                     + f'<p class="pgMore"><a href="/{sport.path}/teams/">All {len(sport.teams)} teams</a></p>')
    body += _section("The public record", _record_tiles(sport)
                     + f'<p class="pgMore"><a href="/{sport.path}/data/">Download the ratings and record (CSV)</a></p>')
    body += _explain("What a power rating is", [
        f"A rating is how many points a team is better than {sport.cfg['average']} on a neutral field, "
        f"adjusted for the opponents it has played. <a href=\"/learn/what-a-rating-is/\">What a rating is</a>.",
        _esc(str(sport.table.get("note") or "").replace("`", "")),
    ])
    site.write(
        f"{sport.path}/",
        title=f"{label}: {season} power ratings, predictions and graded picks",
        description=(f"Free {label.lower()} ratings, predictions and research for fans: power ratings for "
                     f"{len(sport.teams)} teams, a win probability for every upcoming game, every locked pick "
                     f"graded in public, and Pick 'Em against other fans."),
        crumbs=[(label, f"{sport.path}/")], heading=label, tag=f"{season} ratings · predictions",
        body=body, lastmod=generated[:10], changefreq="hourly", priority="0.9", app=sport.app,
    )

    site.write(
        f"{sport.path}/teams/",
        title=f"{label} power ratings: all {len(sport.teams)} teams, {season}",
        description=(f"Every {label.lower()} team ranked by opponent-adjusted power rating, with record and "
                     f"strength of schedule. Each team links to its own page."),
        crumbs=[(label, f"{sport.path}/"), ("Teams", f"{sport.path}/teams/")],
        heading=f"{label} teams", tag=f"power ratings · edition {edition}",
        body=_section("Power ratings", _table(head, _ratings_rows(sport, sport.teams), {0, 3, 4, 5})),
        lastmod=edition, priority="0.8", app=f"/?view=rankings&sport={sport.key}",
    )

    # Every graded game keeps a link here, by month: 2,900 rows on the games page
    # itself made a slow phone wait 10 seconds for the app (2026-12-24).
    months: dict[str, list[dict]] = {}
    for g in graded:
        months.setdefault(f"{g['when']:%Y-%m}", []).append(g)
    links = " · ".join(f'<a href="/{sport.path}/games/{key}/">{rows[0]["when"]:%B %Y}</a>' for key, rows in months.items())
    for key, rows in months.items():
        name, path = f"{rows[0]['when']:%B %Y}", f"{sport.path}/games/{key}/"
        site.write(
            path,
            title=f"{label} graded picks, {name}",
            description=f"Every {label.lower()} pick Matchday locked in {name}, with its win chance and the result.",
            crumbs=[(label, f"{sport.path}/"), ("Games", f"{sport.path}/games/"), (name, path)],
            heading=f"{label} picks, {name}", tag=f"{len(rows)} graded picks",
            body=_section("Graded picks", _table(["Date", "Game", "Locked pick", "Win chance", "Result"],
                                                 _graded_rows(sport, rows), {3})
                          + f'<p class="pgMore">{links}</p>'),
            lastmod=generated[:10], changefreq="weekly", priority="0.4", app=f"/?view=score&sport={sport.key}",
        )

    body = _section("Upcoming", _table(["When", "Game", "Model pick", "Win chance", "Market"],
                                       _upcoming_rows(sport, up[:NEXT_UPCOMING]), {3, 4}))
    body += _section("Graded picks", _record_tiles(sport) + _table(
        ["Date", "Game", "Locked pick", "Win chance", "Result"], _graded_rows(sport, graded[:NEWEST_GRADED]), {3})
        + (f'<p class="pgMore">Every pick by month: {links}</p>' if links else ""))
    site.write(
        f"{sport.path}/games/",
        title=f"{label} predictions and graded picks, {season}",
        description=(f"A win probability for every upcoming {label.lower()} game, and the result of every pick "
                     f"Matchday locked before the start."),
        crumbs=[(label, f"{sport.path}/"), ("Games", f"{sport.path}/games/")],
        heading=f"{label} games", tag="forecasts · graded picks",
        body=body, lastmod=generated[:10], changefreq="hourly", priority="0.8",
        app=f"/?view=games&sport={sport.key}",
    )


# --------------------------------------------------------------------------
# Downloads: the ratings and the graded record as CSV
# --------------------------------------------------------------------------

RATING_COLUMNS = ["rank", "team", "conference", "rating", "offense", "defense", "schedule",
                  "wins", "losses", "edition"]
RECORD_COLUMNS = ["date", "away", "home", "pick", "matchday_win_chance_pct", "result"]


def _csv(rows: list[list]) -> str:
    buffer = io.StringIO()
    csv.writer(buffer, lineterminator="\n").writerows(rows)
    return buffer.getvalue()


def ratings_csv(sport: "Sport") -> str:
    edition = sport.table.get("published_on") or ""
    return _csv([RATING_COLUMNS] + [
        [t.get("rank"), t["name"], t.get("conference") or "", t.get("rating"), t.get("adj_o"), t.get("adj_d"),
         t.get("sos"), t.get("wins"), t.get("losses"), edition] for t in sport.teams])


def record_csv(sport: "Sport") -> str:
    """Every graded locked pick, oldest first.

    Matchday's own numbers only. The market price and the final scores stay
    off the file: the providers' terms allow them on a page but not in a
    downloadable data file.
    """
    rows = []
    for g in sorted(sport.graded(), key=lambda g: g["when"]):
        row = g["locked"]
        if row.get("result") not in ("win", "loss"):
            continue
        rows.append([f"{g['when']:%Y-%m-%d}", g["away"], g["home"], row.get("selection") or "",
                     row.get("probability_pct"), row["result"]])
    return _csv([RECORD_COLUMNS] + rows)


def _data_page(site: Site, sport: "Sport", generated: str) -> None:
    label, season = sport.cfg["label"], sport.table.get("season")
    edition = sport.table.get("published_on") or ""
    folder = site.out / sport.path / "data"
    folder.mkdir(parents=True, exist_ok=True)
    ratings, record = ratings_csv(sport), record_csv(sport)
    (folder / "ratings.csv").write_text(ratings, encoding="utf-8", newline="\n")
    (folder / "record.csv").write_text(record, encoding="utf-8", newline="\n")
    graded = record.count("\n") - 1
    cite = (f"Matchday Terminal, {label.lower()} power ratings (edition {edition}) and graded pick record, "
            f"{BASE_URL}{sport.path}/data/, retrieved {generated[:10]}.")
    body = "  " + _tiles([
        ("Teams rated", str(len(sport.teams)), f"edition {edition}"),
        ("Graded picks", str(graded), "every pick locked before the start"),
    ]) + "\n"
    body += _section("Download", (
        f'<ul class="pgList"><li><a href="/{sport.path}/data/ratings.csv" download>ratings.csv</a> · '
        f'every rated team: {", ".join(RATING_COLUMNS)}</li>'
        f'<li><a href="/{sport.path}/data/record.csv" download>record.csv</a> · '
        f'every graded pick, oldest first: {", ".join(RECORD_COLUMNS)}</li></ul>'))
    body += _section("Cite it", f"<p>{_esc(cite)}</p>")
    body += _explain("What is in the files", [
        f"<b>rating</b> is points better than {sport.cfg['average']} on a neutral field. <b>offense</b> and "
        "<b>defense</b> are points scored and allowed against an average opponent (basketball: per 100 "
        "possessions), so lower is better for defense. <b>schedule</b> "
        "is strength of schedule. <b>edition</b> is the date the ratings were published.",
        "<b>pick</b> and <b>matchday_win_chance_pct</b> are the forecast as it was frozen 60 minutes before "
        "the start; it is never rewritten afterwards. <b>result</b> is whether that pick won.",
        "Both files are rebuilt with every deploy. Final scores and the market's chance are on the "
        "site but not in the files: their providers' terms do not allow them in a download.",
    ])
    site.write(
        f"{sport.path}/data/",
        title=f"{label} data: {season} power ratings and graded picks (CSV)",
        description=(f"Download Matchday's {label.lower()} power ratings for {len(sport.teams)} teams and "
                     f"every graded pick as CSV, free, with a citation line."),
        crumbs=[(label, f"{sport.path}/"), ("Data", f"{sport.path}/data/")],
        heading=f"{label} data", tag="CSV · free to use with credit",
        body=body, lastmod=generated[:10], changefreq="daily", priority="0.6",
        app=f"/?view=score&sport={sport.key}", own=True,
    )


# --------------------------------------------------------------------------
# The field guide
# --------------------------------------------------------------------------

def _lesson_data(lesson_id: str, sports: dict[str, Sport]) -> list[tuple[str, str]]:
    """The sections the app draws from live data, as tables."""
    cfb, hoops = sports["ncaaf"], sports["ncaam"]
    rated = lambda sport, rows: _table(["#", "Team", "Rating"], [
        [str(t.get("rank")), sport.team_link(t["name"]), _esc(_num(t.get("rating"), 2))] for t in rows], {0, 2})
    if lesson_id == "rating" and len(cfb.teams) >= 25:
        a, b = cfb.teams[0], cfb.teams[24]
        return [("The top of the board right now", rated(cfb, cfb.teams[:10])),
                ("Reading two ratings together",
                 f"<p>Subtract one rating from another to get the expected margin on a neutral field. "
                 f"{_esc(a['name'])} ({_num(a['rating'], 1)}) against {_esc(b['name'])} ({_num(b['rating'], 1)}) "
                 f"works out to about {_num(a['rating'] - b['rating'], 1)} points.</p>")]
    if lesson_id == "sos":
        have = sorted((t for t in cfb.teams if t.get("sos") is not None), key=lambda t: t["sos"], reverse=True)
        sched = lambda rows: _table(["Team", "Schedule strength"], [
            [cfb.team_link(t["name"]), _esc(_num(t["sos"], 2))] for t in rows], {1})
        return [("Toughest schedules so far", sched(have[:5])), ("Easiest schedules so far", sched(have[-5:][::-1]))] if have else []
    if lesson_id == "probability":
        bands = cfb.card.get("by_confidence") or []
        return [("Did the model mean what it said?", _table(
            ["Model said", "Picks", "Won", "Expected"],
            [[_esc(b.get("band") or ""), str(b.get("picks") or ""), _green(_pct(b.get("hit_rate_pct"), 0)),
              _esc(_pct(b.get("expected_hit_rate_pct"), 0))] for b in bands], {1, 2, 3})
            + '<p class="pgNote">College football picks this season. Rows where "won" sits near "expected" mean '
              'the probabilities can be taken at face value. This is called calibration.</p>')] if bands else []
    if lesson_id == "market":
        rows = []
        for sport in (cfb, hoops):
            vm = sport.card.get("versus_market") or {}
            for name, key in (("agreed with the market", "agreed_with_market"),
                              ("disagreed with the market", "disagreed_with_market")):
                block = vm.get(key) or {}
                if block.get("picks"):
                    rows.append([_esc(f"{sport.cfg['label']}, {name}"), f"{block.get('wins')}–{block.get('losses')}",
                                 _green(_pct(block.get("hit_rate_pct"), 0)), _esc(_pct(block.get("expected_hit_rate_pct"), 0))])
        return [("The record so far", _table(["Picks", "Record", "Won", "Expected"], rows, {1, 2, 3}))] if rows else []
    if lesson_id == "efficiency":
        have = sorted(((n, p) for n, p in cfb.profiles.items() if n in cfb.by_name and p.get("ppa_adj") is not None),
                      key=lambda x: x[1]["ppa_adj"], reverse=True)[:8]
        return [("The most efficient offenses right now", _table(
            ["Team", "EPA per play", "Success rate"],
            [[cfb.team_link(n), _esc(_num(p["ppa_adj"], 3, sign=True)), _green(_pct((p.get("success_rate_adj") or 0) * 100))]
             for n, p in have], {1, 2}) + '<p class="pgNote">Opponent-adjusted.</p>')] if have else []
    if lesson_id == "basketball":
        have = sorted(((n, p) for n, p in hoops.profiles.items() if p.get("tempo")), key=lambda x: x[1]["tempo"], reverse=True)
        if len(have) < 8:
            return []
        pace = lambda rows: _table(["Team", "Possessions per game"], [
            [hoops.team_link(n), _esc(_num(p["tempo"]))] for n, p in rows], {1})
        return [("Fastest teams", pace(have[:4])), ("Slowest teams", pace(have[-4:][::-1]))]
    if lesson_id == "net":
        return [("The four quadrants, by the opponent's NET rank", _table(["Quadrant", "Home", "Neutral", "Away"], [
            ["1", "1–30", "1–50", "1–75"], ["2", "31–75", "51–100", "76–135"],
            ["3", "76–160", "101–200", "136–240"], ["4", "161+", "201+", "241+"]], {1, 2, 3}))]
    if lesson_id == "preseason" and hoops.teams:
        return [("The basketball top eight today", rated(hoops, hoops.teams[:8]))]
    if lesson_id == "scorecard":
        return [(f"{s.cfg['label']}, the season so far", _record_tiles(s)) for s in (cfb, hoops) if _record_tiles(s)]
    return []


CURRENT = ' aria-current="page"'


def _learn_pages(site: Site, sports: dict[str, Sport], generated: str) -> None:
    lessons, glossary = load_learn()
    for lesson in lessons:
        lesson["slug"] = slug(lesson["title"])
    today = generated[:10]

    cards = "".join(
        f'<a class="pgCard" href="/learn/{l["slug"]}/"><strong>{_esc(l["title"])}</strong><span>{_esc(l["hook"])}</span></a>'
        for l in lessons)
    body = f'  <div class="pgCards">{cards}</div>\n'
    findings = load_findings()
    if findings:
        body += ('  <section class="pgSection"><h2 class="seclbl">Matchday findings</h2>\n' + _finding_cards(findings)
                 + '  <p class="pgMore"><a href="/learn/findings/">All findings</a></p></section>\n')
    body += _section("Glossary", f'<p class="pgMore"><a href="/learn/glossary/">All {len(glossary)} terms, defined in a sentence each</a></p>')
    site.write(
        "learn/",
        title="Learn: ratings, win probability and efficiency explained",
        description=("Plain-language lessons on the numbers behind college football and basketball: power ratings, "
                     "strength of schedule, win probability, EPA, tempo and how a prediction is graded."),
        crumbs=[("Learn", "learn/")], heading="Learn", tag="the Matchday field guide",
        body=body, lastmod=today, changefreq="weekly", priority="0.8", app="/?view=learn",
    )

    for i, lesson in enumerate(lessons):
        # The lesson reads down the left; every lesson is listed on the right,
        # so the page uses its width and the next read is one click away.
        body = '  <div class="pgLessonWrap">\n  <div class="pgLesson">\n'
        body += "".join(_section(t, f"<p>{_esc(b)}</p>") for t, b in lesson["sections"])
        body += "".join(_section(t, b) for t, b in _lesson_data(lesson["id"], sports))
        prev, nxt = (lessons[i - 1] if i else None), (lessons[i + 1] if i + 1 < len(lessons) else None)
        body += '  <nav class="pgPager" aria-label="Previous and next lesson">' + (
            f'<a href="/learn/{prev["slug"]}/">← {_esc(prev["title"])}</a>' if prev else "<span></span>") + (
            f'<a href="/learn/{nxt["slug"]}/">{_esc(nxt["title"])} →</a>' if nxt else "") + "</nav>\n  </div>\n"
        rail = "".join(
            f'<li><a href="/learn/{l["slug"]}/"{CURRENT if j == i else ""}>'
            f'<span>{j + 1}</span><strong>{_esc(l["title"])}</strong></a></li>'
            for j, l in enumerate(lessons))
        body += (f'  <aside class="pgRail" aria-label="All lessons"><h2 class="seclbl">All lessons</h2><ol>{rail}</ol>'
                 f'<p class="pgMore"><a href="/learn/glossary/">Glossary: {len(glossary)} terms</a></p></aside>\n  </div>\n')
        site.write(
            f"learn/{lesson['slug']}/",
            title=f"{lesson['title']}: {lesson['hook']}",
            description=(lesson["sections"][0][1] if lesson["sections"] else lesson["hook"])[:300],
            crumbs=[("Learn", "learn/"), (lesson["title"], f"learn/{lesson['slug']}/")],
            heading=lesson["title"], tag=f"lesson {i + 1} of {len(lessons)}",
            body=body, lastmod=today, changefreq="weekly", priority="0.7", app=f"/?view=learn&lesson={lesson['id']}",
        )

    terms = "".join(f'<div id="{slug(t)}"><dt>{_esc(t)}</dt><dd>{_esc(d)}</dd></div>' for t, d in glossary)
    site.write(
        "learn/glossary/",
        title="College sports analytics glossary: every term on Matchday, defined",
        description=("Short definitions of the terms used across Matchday: rating, strength of schedule, EPA per play, "
                     "success rate, tempo, the four factors, calibration, lock, bubble and more."),
        crumbs=[("Learn", "learn/"), ("Glossary", "learn/glossary/")],
        heading="Glossary", tag=f"{len(glossary)} terms",
        body=f'  <dl class="pgGlossary">{terms}</dl>\n',
        schema=[{"@type": "DefinedTermSet", "name": "Matchday glossary", "hasDefinedTerm": [
            {"@type": "DefinedTerm", "name": t, "description": d,
             "url": f"{BASE_URL}learn/glossary/#{slug(t)}"} for t, d in glossary]}],
        lastmod=today, changefreq="monthly", priority="0.6", app="/?view=learn&tab=glossary",
    )


# --------------------------------------------------------------------------
# Talk: one page per live topic, so a debate has an address a search engine
# can index. Read from the same public list the Talk tab reads; the labels
# come from app-debates.js so a page cannot name a format the app does not.
# --------------------------------------------------------------------------

TALK_SPORTS = (("ncaaf", "College football"), ("ncaam", "College basketball"))
TALK_TOPIC_ID = re.compile(r"^[a-z0-9]{4,32}$")


def _js_labels(source: str, name: str) -> dict[str, str]:
    block = re.search(rf"const {name}=\{{(.*?)\}};", source, re.S)
    return dict(re.findall(r"(\w+):'([^']*)'", block.group(1))) if block else {}


def load_talk_labels(path: pathlib.Path = TALK_SOURCE) -> tuple[dict[str, str], dict[str, str]]:
    try:
        source = path.read_text(encoding="utf-8")
    except OSError:
        return {}, {}
    return _js_labels(source, "TALK_FORMATS"), _js_labels(source, "TALK_BOARD_LABELS")


def load_talk(api: str = TALK_API, timeout: float = 15) -> dict[str, list[dict]]:
    """Live topics by sport. Empty on any failure: Talk pages are extra, and
    an unreachable API must never stop the rest of the site being built."""
    import urllib.request
    topics: dict[str, list[dict]] = {}
    for key, _ in TALK_SPORTS:
        try:
            req = urllib.request.Request(f"{api}?action=debate-topics&comp={key}",
                                         headers={"User-Agent": "matchday-static-pages"})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
        except Exception as exc:  # noqa: BLE001 -- see docstring
            print(f"  talk: {key} topics not read ({exc})", file=sys.stderr)
            continue
        if payload.get("ok"):
            topics[key] = [t for t in payload.get("topics") or []
                           if TALK_TOPIC_ID.match(str(t.get("id") or "")) and t.get("question")]
    return topics


def _talk_path(topic: dict) -> str:
    return f"talk/{slug(topic['question'])[:80].strip('-')}-{topic['id']}/"


def _talk_date(ms) -> str:
    try:
        return dt.datetime.fromtimestamp(int(ms) / 1000, dt.timezone.utc).isoformat(timespec="seconds")
    except (TypeError, ValueError, OverflowError, OSError):
        return ""


def _talk_pages(site: Site, topics: dict[str, list[dict]], generated: str) -> None:
    formats, boards = load_talk_labels()
    today = generated[:10]

    def board(topic: dict, label: str) -> str:
        return label if topic.get("board") == "sport" else boards.get(str(topic.get("board")), "")

    def counts(topic: dict) -> str:
        fans, takes = int(topic.get("fans") or 0), int(topic.get("takes") or 0)
        parts = ([f"{fans} answer{'s' if fans != 1 else ''}"] if fans else []) + [f"{takes} take{'s' if takes != 1 else ''}"]
        return " · ".join(parts)

    hub = ""
    for key, label in TALK_SPORTS:
        rows = [t for t in topics.get(key) or []
                if TALK_TOPIC_ID.match(str(t.get("id") or "")) and str(t.get("question") or "").strip()]
        if not rows:
            continue
        def card(t: dict) -> str:
            return (f'<a class="pgCard" href="/{_talk_path(t)}"><strong>{_esc(t["question"])}</strong>'
                    f'<span>{_esc(" · ".join(x for x in (board(t, label), formats.get(str(t.get("format")), ""), counts(t)) if x))}</span></a>')
        items = "".join(card(t) for t in rows)
        hub += _section(label, f'<div class="pgCards">{items}</div>')
        for t in rows:
            path = _talk_path(t)
            fmt = formats.get(str(t.get("format")), "")
            sides = [str(x) for x in t.get("sides") or [] if x]
            tags = [str(x) for x in t.get("tags") or [] if x]
            starter = (t.get("starter") or {}).get("name") or ""
            body = "  " + _tiles([
                ("Answers", str(int(t.get("fans") or 0)), "fans who picked a side" if sides else "fans who answered"),
                ("Takes", str(int(t.get("takes") or 0)), "written replies"),
            ]) + "\n"
            if sides:
                body += _section("The choices", "<ul>" + "".join(f"<li>{_esc(x)}</li>" for x in sides) + "</ul>")
            app = f"/?view=talk&sport={key}&topic={t['id']}"
            body += (f'  <p class="pgNote">{"Started by " + _esc(starter) + ". " if starter else ""}'
                     f'<a href="{_esc(app)}">Answer and read the takes</a>.</p>\n')
            others = [o for o in rows if o is not t][:6]
            if others:
                body += _section(f"More {label.lower()} debates", '<div class="pgCards">' + "".join(card(o) for o in others)
                                 + '</div><p class="pgMore"><a href="/talk/">Every debate</a></p>')
            created = _talk_date(t.get("createdAt"))
            posting = {"@type": "DiscussionForumPosting", "headline": t["question"], "url": BASE_URL + path,
                       "about": label,
                       "author": ({"@type": "Person", "name": starter} if starter
                                  else {"@type": "Organization", "name": "Matchday Terminal", "url": BASE_URL}),
                       "interactionStatistic": [{"@type": "InteractionCounter",
                                                 "interactionType": "https://schema.org/CommentAction",
                                                 "userInteractionCount": int(t.get("takes") or 0)}]}
            if created:
                posting["datePublished"] = created
            if tags:
                posting["keywords"] = ", ".join(tags)
            site.write(
                path,
                title=f"{t['question']} {label} debate",
                description=(f"{label} fans debate: {t['question']} " + (f"Pick from {', '.join(sides)}. " if sides else "")
                             + f"{counts(t)} so far on Matchday Terminal's free fan forum.")[:300],
                crumbs=[("Talk", "talk/"), (t["question"], path)],
                heading=t["question"], tag=" · ".join(x for x in (label, board(t, label) if board(t, label) != label else "", fmt, ", ".join(tags)) if x),
                body=body, schema=[posting], lastmod=(_talk_date(t.get("activityAt")) or today)[:10],
                changefreq="daily", priority="0.5", app=app,
            )
    if not hub:
        hub = '  <p class="pgNote"><a href="/?view=talk">Read and answer this week\'s debates</a>.</p>\n'
    site.write(
        "talk/",
        title="College football and basketball debates: fan polls and takes",
        description=("Free college football and men's college basketball debates: rankings, coaches, recruiting, "
                     "rivalries and history. Pick a side in one tap and read what other fans think."),
        crumbs=[("Talk", "talk/")], heading="Talk", tag="fan debates",
        body=hub, lastmod=today, changefreq="hourly", priority="0.7", app="/?view=talk",
    )


# --------------------------------------------------------------------------
# Sitemap and entry point
# --------------------------------------------------------------------------

def _write_sitemap(site: Site) -> int:
    """Add these pages to the sitemap the deploy copied in, keeping its entries."""
    target = site.out / "sitemap.xml"
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    if target.is_file():
        # Entries for these pages from an earlier build into the same folder
        # are dropped, so building twice never lists a page twice.
        mine = {url for url, *_ in site.urls}
        for block in re.findall(r"[ \t]*<url>.*?</url>", target.read_text(encoding="utf-8"), re.S):
            loc = re.search(r"<loc>([^<]+)</loc>", block)
            if loc and loc.group(1) not in mine:
                lines.append(block)
    for url, lastmod, changefreq, priority in site.urls:
        lines += ["  <url>", f"    <loc>{_esc(url)}</loc>"]
        if lastmod:
            lines.append(f"    <lastmod>{_esc(lastmod)}</lastmod>")
        lines += [f"    <changefreq>{changefreq}</changefreq>", f"    <priority>{priority}</priority>", "  </url>"]
    lines.append("</urlset>")
    target.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    return len(site.urls)


# --------------------------------------------------------------------------
# The app's team view
# --------------------------------------------------------------------------

def team_extras(sport: "Sport") -> dict:
    """What the app's team view needs that the app does not already load.

    The app carries the ratings, profiles, picks, results and scorecard. The
    weekly rating line (rating_history.json), last season (the game archive),
    tournament odds and the ranks below are computed here, once, by the same
    code as the static team pages, so the two views cannot disagree.
    Written to `<out>/team_extras_<sport>.json`.
    """
    teams: dict[str, dict] = {}
    for team in sport.teams:
        name, row = team["name"], {}
        points, preseason = _history_points(name, sport)
        if points:
            row["history"] = {"preseason": preseason,
                              "points": [[d.isoformat(), round(float(r), 2), int(k)] for d, r, k in points]}
        ranks = {k: sport.rank[k][name] for k in ("sos", "adj_o", "adj_d") if name in sport.rank[k]}
        ranks.update({k: v[name] for k, v in sport.factor_rank.items() if name in v})
        if ranks:
            row["ranks"] = ranks
        past = _past_summary(name, sport)
        if past:
            row["past"] = {k: (round(v, 2) if isinstance(v, float) else v) for k, v in past.items()
                           if k not in ("label", "last")}
            # [date, home, opponent, for, against, postseason], oldest first
            row["past"]["last"] = [[g["date"], int(g["home"]), g["opponent"], g["for"], g["against"], int(g["post"])]
                                   for g in past["last"]]
        odds = ((sport.tourney.get(name) or {}).get("odds") or {})
        if odds.get("make_field") is not None:
            seeds = {k: v for k, v in (odds.get("seed") or {}).items() if k != "out" and v}
            likely = (max(seeds.items(), key=lambda kv: (kv[1], -int(kv[0])))
                      if seeds and odds["make_field"] >= 0.05 else None)
            rounds = odds.get("rounds") or {}
            row["tourney"] = {"make_field": odds["make_field"], "seed": [int(likely[0]), likely[1]] if likely else None,
                              "S16": rounds.get("S16"), "F4": rounds.get("F4"), "champion": rounds.get("champion")}
        if row:
            teams[name] = row
    # The app holds the finals itself (team-form-history.js); this adds what it
    # cannot work out: which rated team each archive name is, and the home
    # side's chance from the licensed provider's pregame line by the provider's
    # game number, for games whose lock holds no market number
    # (market_lines.py). Never the list of games: a public file of every final
    # is the dataset the providers' terms forbid (Build 1227G).
    label = _current_label(sport.key, sport.table.get("season"))
    season = load_archive_season(sport.key, label, sport.teams)
    names = season.get("names") or {}
    lines = market_lines.load(label, sport=sport.key) if label else {}
    # How the pick record spells each team, and the model's chance for games the
    # record holds no lock for, by the same game number (team_percentages.py).
    card, picks = (getattr(sport, "card", None) or {}).get("recent") or [], getattr(sport, "picks", None) or []
    rated = team_percentages.Names(sport.key, [t["name"] for t in sport.teams], names)
    chances, coverage = team_percentages.unlocked(
        season.get("games") or {}, rated, card,
        team_percentages.from_ledger(team_percentages.load_ledger(), sport.key)
        + [team_percentages.from_pick(p) for p in picks])
    return {"sport": sport.key, "edition": sport.table.get("published_on") or "",
            "names": dict(sorted(names.items())),
            "record": team_percentages.spellings(rated, card, picks), "lines": dict(sorted(lines.items())),
            "chances": chances, "coverage": coverage,
            "past_label": (sport.past or {}).get("label") or "", "tourney_as_of": sport.tourney_as_of,
            "factors_ranked": len(sport.factor_rank.get("efg") or {}), "teams": teams}


def build(out: str | pathlib.Path, build_id: str | None = None) -> int:
    return len(render(out, build_id).urls)


def render(out: str | pathlib.Path, build_id: str | None = None, keep: bool = False,
           talk: dict[str, list[dict]] | None = None, slate: dict | None = None) -> Site:
    out = pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    snap = load_snapshot()
    generated = str(snap.get("MATCHDAY_ENGINE_GENERATED_AT") or dt.datetime.now(dt.timezone.utc).isoformat())
    site = Site(out, build_id or os.environ.get("GITHUB_SHA", "dev")[:8], keep)
    history, bracketology = _load_json(HISTORY), _load_json(BRACKETOLOGY)
    sports = {key: Sport(key, snap, history=history, bracketology=bracketology) for key in SPORTS}
    _learn_pages(site, sports, generated)
    _findings_pages(site, load_findings(), generated)
    _talk_pages(site, load_talk() if talk is None else talk, generated)
    import season_pages
    for sport in sports.values():
        if not sport.teams:
            continue
        if sport.key == "ncaaf":
            season_pages.bowls_page(site, sport, generated, slate or season_pages.load_slate(list(sport.by_name)),
                                    _load_json(season_pages.FIELD))
        else:
            season_pages.bracketology_page(site, sport, generated, bracketology)
        _sport_pages(site, sport, generated)
        _team_page(site, sport)
        _data_page(site, sport, generated)
        (out / f"team_extras_{sport.key}.json").write_text(
            json.dumps(team_extras(sport), ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
        venues = load_venues(sport.key)
        for game in sport.games.values():
            game["venue"] = _venue_for(game, venues)
            _game_page(site, sport, game, generated)
    if STYLESHEET.is_file():
        shutil.copy2(STYLESHEET, out / STYLESHEET.name)
    _write_sitemap(site)
    return site


if __name__ == "__main__":
    count = build(sys.argv[1] if len(sys.argv) > 1 else "_site")
    print(f"static pages: {count}")
