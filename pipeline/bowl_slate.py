"""Bowl season: every FBS postseason game, for the CFP Playoff tab's Bowls section.

Source: LegacyBoard's postseason scoreboard through the free legacy-board relay, the
same public-facts scope the site already uses for scores (two teams, kickoff,
status, score). No provider quota: CFBD has the bowl names too, but every CFBD
call comes out of the shared monthly allowance, and the relay costs nothing.

The relay names schools its own way ("Penn St.", "Miami (FL)"); each is mapped
to the rated name Matchday uses ("Penn State Nittany Lions") with the same
matcher the game archive uses, which refuses any short name two rated teams
would both claim. A team it cannot place keeps the relay's name and the page
simply shows no rating-based chance for that game.

Bowl names and sites: the relay has none, so they come from Wikipedia's
"<season>-<yy> NCAA football bowl games" page (its "Non-College Football Playoff
games" table: date, kickoff, bowl, stadium and city, and the two teams once
they are paired), read only once the relay lists bowls. Facts only, no prose.
A game is matched to its row by its two teams on the same date, or failing
that by date and kickoff time; one that matches neither simply has no name.

Writes `<out>/bowls_ncaaf.json`. A failure never fails the deploy.

    python bowl_slate.py _site [season]
"""
from __future__ import annotations

import datetime as dt
import html.parser
import json
import pathlib
import re
import sys
import urllib.parse
import urllib.request

import next_sources

BOARD = "/scoreboard/football/fbs/{season}/P/all-conf"
# Army-Navy is a regular-season game that LegacyBoard files on the postseason
# board because it is played after the conference championships.
NOT_A_BOWL = {frozenset({"Army", "Navy"}), frozenset({"Army West Point", "Navy"})}
# LegacyBoard's names (after next_sources.expand) that no prefix rule can reach.
# Found by matching all 134 rated teams against every 2026 FBS weekly board.
ALIASES = {"Miami (FL)": "Miami Hurricanes", "Southern California": "USC Trojans",
           "Army West Point": "Army Black Knights", "FIU": "Florida International Panthers",
           "Southern Mississippi": "Southern Miss Golden Eagles", "ULM": "UL Monroe Warhawks",
           "NIU": "Northern Illinois Huskies"}


WIKI_PAGE = "https://en.wikipedia.org/api/rest_v1/page/html/"
WIKI_CAPTION = "Non-College Football Playoff games"
# Bowls run from mid-December to early January, all inside Eastern Standard
# Time, which is what the page's kickoff column states.
EST = dt.timezone(dt.timedelta(hours=-5))
MONTHS = {m: i for i, m in enumerate(("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug",
                                       "sep", "oct", "nov", "dec"), 1)}


class _Tables(html.parser.HTMLParser):
    """Every table's caption and rows; each cell keeps its text lines (split at
    <br>), the titles of the links inside it, and its row/col spans. Footnote
    markers (<sup>) are dropped."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tables, self._stack, self._cell, self._sup, self._caption = [], [], None, 0, None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "table":
            self._stack.append({"caption": "", "rows": []})
        elif not self._stack:
            return
        elif tag == "caption":
            self._caption = []
        elif tag == "tr":
            self._stack[-1]["rows"].append([])
        elif tag in ("td", "th") and self._stack[-1]["rows"]:
            self._cell = {"lines": [""], "links": [], "rowspan": int(a.get("rowspan") or 1),
                          "colspan": int(a.get("colspan") or 1)}
            self._stack[-1]["rows"][-1].append(self._cell)
        elif tag == "br" and self._cell is not None:
            self._cell["lines"].append("")
        elif tag == "sup":
            self._sup += 1
        elif tag == "a" and self._cell is not None and not self._sup and a.get("title"):
            self._cell["links"].append(a["title"])

    def handle_endtag(self, tag):
        if tag == "table" and self._stack:
            self.tables.append(self._stack.pop())
        elif tag == "caption" and self._caption is not None and self._stack:
            self._stack[-1]["caption"] = " ".join("".join(self._caption).split())
            self._caption = None
        elif tag in ("td", "th"):
            self._cell = None
        elif tag == "sup" and self._sup:
            self._sup -= 1

    def handle_data(self, data):
        if self._sup:
            return
        if self._caption is not None:
            self._caption.append(data)
        elif self._cell is not None:
            self._cell["lines"][-1] += data


def _grid(rows: list) -> list:
    """Rows with row and column spans expanded, so every row has every column."""
    out, carry = [], {}
    for row in rows:
        line, col, cells = [], 0, list(row)
        while cells or col in carry:
            if col in carry:
                cell, left = carry[col]
                line.append(cell)
                carry[col] = (cell, left - 1)
                if left - 1 <= 0:
                    del carry[col]
                col += 1
                continue
            cell = cells.pop(0)
            for _ in range(cell["colspan"]):
                line.append(cell)
                if cell["rowspan"] > 1:
                    carry[col] = (cell, cell["rowspan"] - 1)
                col += 1
        out.append(line)
    return out


def _clean(text: str) -> str:
    return " ".join(str(text or "").split())


def wiki_bowls(season: int, page_html: str) -> list[dict]:
    """The page's non-playoff bowls: date, EST kickoff, name, stadium, city, teams."""
    parser = _Tables()
    parser.feed(page_html)
    table = next((t for t in parser.tables if WIKI_CAPTION.lower() in t["caption"].lower()), None)
    if not table:
        return []
    out = []
    for row in _grid(table["rows"]):
        if len(row) < 5 or row[0].get("lines") is None:
            continue
        date = _clean(" ".join(row[0]["lines"]))
        found = re.match(r"([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})$", date)
        if not found or found.group(1).lower() not in MONTHS:
            continue
        month, day = MONTHS[found.group(1).lower()], int(found.group(2))
        year = season if month >= 7 else season + 1
        clock = _clean(" ".join(row[1]["lines"])).lower().replace(".", "")
        if clock.startswith("noon"):
            clock = "12:00 pm"
        when = None
        timed = re.match(r"(\d{1,2})(?::(\d{2}))?\s*([ap])m", clock)
        if timed:
            hour = int(timed.group(1)) % 12 + (12 if timed.group(3) == "p" else 0)
            when = dt.datetime(year, month, day, hour, int(timed.group(2) or 0), tzinfo=EST)
        name = _clean(row[2]["lines"][0] if row[2]["lines"] else "")
        site = [_clean(x) for x in row[3]["lines"] if _clean(x)]
        teams = [re.sub(r"^\d{4}\s+|\s+football team$", "", t) for t in row[4]["links"]
                 if re.match(r"^\d{4}\s+.+\s+football team$", t)]
        if not name or name.upper() == "TBD":
            continue
        out.append({"date": dt.date(year, month, day).isoformat(), "kickoff_est": when,
                    "bowl": name, "stadium": site[0] if site else None,
                    "city": site[1] if len(site) > 1 else None, "teams": teams})
    return out


def _wiki_get(season: int) -> str:
    title = f"{season}\u2013{str(season + 1)[-2:]} NCAA football bowl games".replace(" ", "_")
    request = urllib.request.Request(WIKI_PAGE + urllib.parse.quote(title, safe=""),
                                     headers={"User-Agent": next_sources.USER_AGENT})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8")


def _key(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", str(name or "").lower())


def attach_names(games: list[dict], rows: list[dict]) -> int:
    """Give each non-playoff game its bowl, stadium and city. Returns how many matched."""
    matched = 0
    for g in games:
        if g.get("playoff_round") or not g.get("kickoff"):
            continue
        start = dt.datetime.strptime(g["kickoff"], "%Y-%m-%dT%H:%MZ").replace(tzinfo=dt.timezone.utc).astimezone(EST)
        day = [r for r in rows if r["date"] == start.date().isoformat()]
        mine = {_key(g["home"]), _key(g["away"])}
        row = next((r for r in day if len(mine & {_key(t) for t in r["teams"]}) == 2), None) \
            or next((r for r in day if mine & {_key(t) for t in r["teams"]}), None)
        if row is None and not g.get("time_tbd"):
            timed = [r for r in day if r["kickoff_est"] and r["kickoff_est"] == start]
            row = timed[0] if len(timed) == 1 else None
        if row is None:
            continue
        g.update({"bowl": row["bowl"], "stadium": row["stadium"], "city": row["city"]})
        matched += 1
    return matched


def _rated_names(snapshot: dict) -> list[str]:
    return [t["name"] for t in (snapshot.get("MATCHDAY_CFB_RANKINGS") or {}).get("rankings") or [] if t.get("name")]


def build(season: int, rated: list[str], fetch=next_sources._ncaa_get, wiki=_wiki_get) -> dict:
    data = fetch(BOARD.format(season=season))
    games = [item["game"] for item in data.get("games") or [] if item.get("game")]
    raw = lambda team: str(((team or {}).get("names") or {}).get("short") or "")
    shorts = sorted({next_sources.expand(raw(g.get(side))) for g in games for side in ("home", "away")} - {""})
    import archive_backfill
    mapped = archive_backfill.handoff_name_map(rated, shorts)
    full_for = {short: full for full, short in mapped.items() if short != full and short in shorts}
    full_for.update({short: full for short, full in ALIASES.items() if full in rated})
    out = []
    for g in games:
        home_raw, away_raw = raw(g.get("home")), raw(g.get("away"))
        if frozenset({home_raw, away_raw}) in NOT_A_BOWL:
            continue
        home, away = next_sources.expand(home_raw), next_sources.expand(away_raw)
        epoch = int(g.get("startTimeEpoch") or 0)
        state = {"final": "final", "live": "live"}.get(str(g.get("gameState") or "").lower(), "pre")
        score = lambda side: (str((g.get(side) or {}).get("score") or "").strip() or None) if state != "pre" else None
        playoff = (((g.get("championshipGame") or {}).get("round") or {}).get("title")) or None
        out.append({
            "id": f"ncaa-{g.get('gameID')}",
            "kickoff": dt.datetime.fromtimestamp(epoch, dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ") if epoch else None,
            "time_tbd": str(g.get("startTime") or "").upper() in {"", "TBA", "TBD"},
            "home": full_for.get(home, home), "away": full_for.get(away, away),
            "rated": [full_for.get(home) is not None, full_for.get(away) is not None],
            "playoff_round": playoff, "state": state,
            "home_score": score("home"), "away_score": score("away"),
        })
    out.sort(key=lambda g: (g["kickoff"] or "9999", g["home"]))
    named = 0
    if any(not g["playoff_round"] for g in out):
        try:
            named = attach_names(out, wiki_bowls(season, wiki(season)))
        except Exception as error:  # names are a nicety; the slate stands without them
            print(f"bowl names not read: {type(error).__name__}: {error}")
    return {"season": season, "read_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
            "source": "LegacyBoard postseason scoreboard (public facts)"
                      + ("; bowl names and sites from Wikipedia (CC BY-SA, facts only)" if named else ""),
            "games": out}


def main(argv: list[str]) -> int:
    out = pathlib.Path(argv[1] if len(argv) > 1 else "_site")
    try:
        import build_static_pages
        snapshot = build_static_pages.load_snapshot()
        season = int(argv[2]) if len(argv) > 2 else int((snapshot.get("MATCHDAY_CFB_RANKINGS") or {}).get("season"))
        slate = build(season, _rated_names(snapshot))
    except Exception as error:  # the section is optional; the deploy is not
        print(f"bowl slate not built: {type(error).__name__}: {error}")
        return 0
    out.mkdir(parents=True, exist_ok=True)
    (out / "bowls_ncaaf.json").write_text(json.dumps(slate, ensure_ascii=False, separators=(",", ":")),
                                          encoding="utf-8", newline="\n")
    print(f"bowl slate: {len(slate['games'])} games, {sum(all(g['rated']) for g in slate['games'])} fully rated,"
          f" {sum(1 for g in slate['games'] if g.get('bowl'))} named")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
