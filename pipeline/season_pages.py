"""Two pages a fan searches for in season: the bowls and playoff, and bracketology.

`/college-football/bowls/` reads the same postseason rows as the app's Bowls
section (bowl_slate.py) and the committed playoff field. `/college-basketball/
bracketology/` reads the committed bracketology file. Neither forecasts
anything: every chance is a published pick or lock, matched by the same rules
the team pages use. A bowl nobody forecast before the start shows a dash.
"""

from __future__ import annotations

import datetime as dt
import json
import pathlib

import bowl_slate
import build_static_pages as bsp
import team_percentages
from post_layout import BASE_URL, _esc

POSTSEASON = pathlib.Path("cfbd_postseason.json")
FIELD = pathlib.Path("cfp_field_ncaaf.json")
SAME_GAME, SAME_START = dt.timedelta(hours=36), dt.timedelta(hours=3)
DASH = "–"


def load_slate(names: list[str], path: pathlib.Path = POSTSEASON) -> dict | None:
    """The bowls as bowl_slate.py builds them; None when the rows are not here."""
    try:
        saved = json.loads(path.read_text(encoding="utf-8"))
        return bowl_slate.build(int(saved["season"]), names, saved["rows"])
    except Exception:
        return None


def _season(year) -> str:
    return f"{int(year)}-{(int(year) + 1) % 100:02d}"


def _round(note: str) -> str:
    """"College Football Playoff Quarterfinal at the Vrbo Fiesta Bowl" -> "Quarterfinal, Vrbo Fiesta Bowl"."""
    text = str(note).replace("College Football Playoff", "").replace("CFP", "").strip()
    return text.removesuffix(" Game").replace(" at the ", ", ").replace("First Round", "First round") or "Playoff"


def _page_for(sport: "bsp.Sport", g: dict, when: dt.datetime) -> dict | None:
    """The game's own page. Both teams match by name; an unrated opponent is spelled
    freely ("North Dakota State"), so there the rated team and the start settle it."""
    pair = {g["home"], g["away"]}
    near = [x for x in sport.games.values() if abs(x["when"] - when) <= SAME_GAME]
    both = next((x for x in near if {x["home"], x["away"]} == pair), None)
    if both or all(n in sport.by_name for n in pair):
        return both
    return next((x for x in near if abs(x["when"] - when) <= SAME_START
                 and {x["home"], x["away"]} & pair & set(sport.by_name)), None)


def _rows(sport: "bsp.Sport", games: list[dict]) -> list[dict]:
    """Each bowl with its game page, pick and result."""
    rated = team_percentages.Names(sport.key, list(sport.by_name))
    published = team_percentages.Lookup(rated, team_percentages.from_ledger(team_percentages.load_ledger(), sport.key))
    out = []
    for g in games:
        when = bsp.eastern(g.get("kickoff"))
        if not when:
            continue
        page = _page_for(sport, g, when)
        row = {"when": when, "tbd": g.get("time_tbd"), "home": g["home"], "away": g["away"], "page": page,
               "name": _round(g["playoff_round"]) if g.get("playoff_round") else g.get("bowl") or "Bowl game",
               "playoff": bool(g.get("playoff_round")), "final": g.get("state") == "final",
               "scores": (g.get("away_score"), g.get("home_score")),
               "pick": None, "pct": None, "market": None, "locked": False, "winner": None}
        for side in ("home", "away"):
            other = "away" if side == "home" else "home"
            if page and row[side] not in (page["home"], page["away"]):
                row[side] = page["home"] if row[other] == page["away"] else page["away"]
        if row["final"] and None not in row["scores"] and row["scores"][0] != row["scores"][1]:
            row["winner"] = row["away"] if row["scores"][0] > row["scores"][1] else row["home"]
        if page and "locked" in page:
            lock = page["locked"]
            row.update(pick=lock.get("selection"), pct=lock.get("probability_pct"),
                       market=lock.get("market_probability_pct"), locked=True)
        elif page:
            pick = page["pick"]
            row.update(pick=pick.get("pick_name"), pct=pick.get("model_pct"), market=pick.get("market_pct"))
        else:
            # Published before the start but missed by the lock: shown, never graded.
            home = published.find(g["home"], g["away"], g["kickoff"])
            if home is not None:
                row.update(pick=g["home"] if home >= 50 else g["away"], pct=max(home, 100 - home))
        out.append(row)
    return out


def _game(sport, row: dict) -> str:
    away, home = (_esc(sport.short.get(row[s], row[s])) for s in ("away", "home"))
    if row["final"] and None not in row["scores"]:
        text = f"{away} {row['scores'][0]}, {home} {row['scores'][1]}"
    else:
        text = f"{away} vs {home}"
    return sport.game_link(row["page"], text) if row["page"] else f"<strong>{text}</strong>"


def _mark(row: dict) -> str:
    if not (row["pick"] and row["winner"]):
        return DASH
    if not row["locked"]:
        return "Not graded"
    won = row["pick"] == row["winner"]
    return f'<span class="{"win" if won else "loss"}">{"Won" if won else "Lost"}</span>'


def _pick(sport, row: dict) -> str:
    return _esc(sport.short.get(row["pick"], row["pick"]) if row["pick"] else DASH)


def _when(row: dict) -> str:
    """Day and time, each kept whole so a phone stacks them."""
    day = f"<span>{_esc(bsp._short_day(row['when']))}</span>"
    return day if row["tbd"] else f"{day} <i>· </i><span>{_esc(bsp._clock(row['when']))}</span>"


def _coming(sport, rows: list[dict]) -> str:
    return _wide(bsp._table(["When", "Game", "Matchday pick", "Win chance", "Market", "Bowl"], [
        [_when(r), _game(sport, r), _pick(sport, r),
         bsp._green(bsp._pct(r["pct"])), _esc(bsp._pct(r["market"])), _esc(r["name"])] for r in rows], {3, 4}))


def _played(sport, rows: list[dict]) -> str:
    return _wide(bsp._table(["Date", "Final", "Matchday pick", "Win chance", "Pick", "Bowl"], [
        [_esc(bsp._short_day(r["when"])), _game(sport, r), _pick(sport, r),
         bsp._green(bsp._pct(r["pct"])), _mark(r), _esc(r["name"])] for r in rows], {3}))


def _wide(table: str) -> str:
    """A table that tightens on a phone (pages.css .pgSeason)."""
    return f'<div class="pgSeason">{table}</div>' if table else ""


def _field_table(sport, field: dict, rows: list[dict]) -> str:
    out_in = {}
    for r in rows:
        if r["playoff"] and r["winner"]:
            loser = r["home"] if r["winner"] == r["away"] else r["away"]
            out_in[loser] = r["name"].split(",")[0].lower()
    table = []
    for seed, name in sorted(field["seeds"].items(), key=lambda kv: int(kv[0])):
        team = sport.by_name.get(name) or {}
        state = f"Out, {out_in[name]}" if name in out_in else '<span class="win">Still in</span>'
        table.append([_esc(seed), sport.team_link(name), _esc(team.get("record") or DASH),
                      _esc(f"#{team['rank']}" if team.get("rank") else DASH), _esc(bsp._num(team.get("rating"))), state])
    return _wide(bsp._table(["Seed", "Team", "Record", "Power rank", "Rating", "Playoff"], table, {3, 4}))


def bowls_page(site: "bsp.Site", sport: "bsp.Sport", generated: str, slate: dict | None, field: dict | None) -> None:
    year = int(sport.table.get("season") or sport.now.year)
    season = _season(year)
    field = field if field and int(field.get("season") or 0) == year and field.get("seeds") else None
    known = slate is not None and int(slate.get("season") or 0) == year
    rows = _rows(sport, slate["games"]) if known else []
    coming, played = [r for r in rows if not r["final"]], [r for r in rows if r["final"]]
    graded = [r for r in played if r["locked"] and r["winner"]]
    won = sum(r["pick"] == r["winner"] for r in graded)
    body = '  <div class="pgTourney">' + bsp._tiles([
        ("Games to come", str(len(coming)) if rows else "", ""),
        ("Bowl picks", f"{won}{DASH}{len(graded) - won}" if graded else "", "locked picks, wins–losses"),
        ("Hit rate", bsp._green(bsp._pct(100 * won / len(graded))) if graded else "",
         f"{bsp._pct(sum(r['pct'] for r in graded) / len(graded))} expected" if graded else ""),
    ]) + "</div>\n" if rows else ""
    body += bsp._section("Playoff games to come", _coming(sport, [r for r in coming if r["playoff"]]))
    body += bsp._section("Bowls to come", _coming(sport, [r for r in coming if not r["playoff"]]))
    if field:
        body += bsp._section("The 12-team playoff field", _field_table(sport, field, rows))
    body += bsp._section("Finished bowls and playoff games", _played(sport, played[::-1]))
    if not rows:
        body += ('  <p class="pgNote">Bowl matchups are announced in early December. '
                 f'<a href="/{sport.path}/games/">Every game with a forecast</a>.</p>\n')
    body += bsp._explain("How to read these picks", [
        "The win chance is Matchday's own forecast for the team it picks. Before the start it can still change; "
        "the last forecast at least an hour before the start is the one graded. "
        '<a href="/learn/win-probability/">Reading a win probability</a>.',
        "Market is the win probability the wider market gives the same team. "
        f'{_esc(bsp.NOT_ADVICE)} <a href="/learn/model-vs-market/">Model vs market</a>.',
        "A dash means there was no forecast or no market number before the start. Not graded means a forecast was "
        "published but missed the lock, so it does not count in the record.",
    ])
    path = f"{sport.path}/bowls/"
    nxt = next((r for r in coming if r["playoff"] and r["pick"]), None) or next((r for r in coming if r["pick"]), None)
    site.write(
        path, title=f"Bowl and Playoff Predictions, {season}", brand="Matchday",
        description=(f"A win chance for every {season} college football bowl and playoff game, with results." +
                     (f" Next {'playoff game' if nxt['playoff'] else 'bowl'}: {sport.short.get(nxt['pick'], nxt['pick'])} {bsp._pct(nxt['pct'])} in the "
                      f"{nxt['name'].split(', ')[-1]}." if nxt else "")),
        crumbs=[(sport.cfg["label"], f"{sport.path}/"), ("Bowls and playoff", path)],
        heading="Bowl and playoff predictions", tag=f"{season} season", body=body, lastmod=generated[:10],
        changefreq="hourly", priority="0.9", app="/?view=bracket&sport=ncaaf", live=True,
        schema=[{"@type": "ItemList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": f"{r['name']}: {r['away']} vs {r['home']}",
             "url": f"{BASE_URL}{sport.path}/games/{r['page']['slug']}/"}
            for i, r in enumerate(x for x in coming if x["page"])]}] if any(r["page"] for r in coming) else None,
    )


def bracketology_page(site: "bsp.Site", sport: "bsp.Sport", generated: str, data: dict) -> None:
    field, teams = data.get("field") or [], data.get("teams") or {}
    year = int(sport.table.get("season") or sport.now.year)
    path = f"{sport.path}/bracketology/"
    as_of = bsp.eastern(data.get("as_of"))
    official = (data.get("bracket") or {}).get("kind") == "official"
    chance = lambda p: bsp._green(bsp._chance(p)) if p is not None else DASH

    def link(name: str) -> str:
        short = _esc(sport.short.get(name, name))
        return f'<a href="/{sport.path}/teams/{sport.slugs[name]}/">{short}</a>' if name in sport.slugs else short

    body, tag, ones = "", "projected field", []
    if field:
        regions = [r for r in data.get("regions") or [] if any(t["region"] == r for t in field)]
        spots: dict = {}
        for t in field:
            spots.setdefault((int(t["seed"]), t["region"]), []).append(t["team_name"])
        ones = [n for r in regions for n in spots.get((1, r), [])]
        rows = [[str(seed)] + [" / ".join(link(n) for n in spots.get((seed, r), [])) or DASH for r in regions]
                for seed in sorted({s for s, _ in spots})]
        body += bsp._section("The bracket" if official else "Projected bracket", _wide(bsp._table(["Seed", *regions], rows))
                             + '<p class="pgNote">Two names in one box meet in the Opening Round for that spot. '
                               '<a href="/?view=bracket&amp;sport=ncaam">See it drawn as a bracket</a>.</p>')
        if not official:
            labels = (("last_four_byes", "Last four byes"), ("last_four_in", "Last four in"),
                      ("first_four_out", "First four out"), ("next_four_out", "Next four out"))
            rows = []
            for key, label in labels:
                for team_key in (data.get("bubble") or {}).get(key) or []:
                    t = teams.get(str(team_key))
                    if t:
                        rows.append([_esc(label), sport.team_link(t["team_name"]), _esc(t.get("record") or DASH),
                                     _esc(f"#{t['resume_rank']}" if t.get("resume_rank") else DASH),
                                     chance((t.get("odds") or {}).get("make_field"))])
            body += bsp._section("The bubble", _wide(bsp._table(["Standing", "Team", "Record", "Résumé rank", "Make the field"], rows, {3, 4})))
        best = sorted((t for t in field if ((t.get("odds") or {}).get("rounds") or {}).get("champion")),
                      key=lambda t: -t["odds"]["rounds"]["champion"])[:12]
        body += bsp._section("Best chances to win the title", _wide(bsp._table(
            ["Team", "Seed", "Sweet 16", "Final Four", "Title"],
            [[sport.team_link(t["team_name"]), str(t["seed"]), *(chance(t["odds"]["rounds"].get(k)) for k in ("S16", "F4", "champion"))]
             for t in best], {1, 2, 3, 4})))
        leagues: dict = {}
        for t in sorted(field, key=lambda t: t["overall_seed"]):
            leagues.setdefault(t["conference"], []).append(t["team_name"])
        many = sorted(((c, n) for c, n in leagues.items() if len(n) > 1), key=lambda x: (-len(x[1]), x[0]))
        body += bsp._section("Conferences with more than one team", _wide(bsp._table(
            ["Conference", "Teams", "Best seed line first"],
            [[_esc(c.removesuffix(" Conference")), str(len(n)), _esc(", ".join(sport.short.get(x, x) for x in n))] for c, n in many], {1})))
        tag = f"{len(field)} teams" + (f" · as of {bsp._day(as_of)}" if as_of else "")
    else:
        body += '  <p class="pgNote">The projected field opens once the season has enough games.</p>\n'
    sims = data.get("simulations")
    body += bsp._explain("How the field is projected", [
        (f"Matchday plays out the rest of the season {int(sims):,} times from its own power ratings. " if sims else "") +
        "A team's chance to make the field is how often it got in.",
        "It is a projection, not the selection committee's bracket, and it can change with every week's results.",
        'The committee sorts wins by how hard they were to get: <a href="/learn/net-and-quadrants/">NET and quadrants</a>. '
        'Picking your own? <a href="/learn/filling-out-a-bracket/">Filling out a bracket</a>.',
    ])
    names = ", ".join(sport.short.get(n, n) for n in ones)
    site.write(
        path, title=f"Bracketology {year}: Projected NCAA Tournament Field", brand="Matchday",
        description=(f"Projected {year} men's NCAA tournament bracket: " + (f"1 seeds {names}. " if names else "")
                     + "Every seed, the bubble, and title chances."),
        crumbs=[(sport.cfg["label"], f"{sport.path}/"), ("Bracketology", path)],
        heading=f"Bracketology {year}", tag=tag, body=body, lastmod=str(data.get("as_of") or generated)[:10],
        changefreq="daily", priority="0.9", app="/?view=bracket&sport=ncaam", live=True,
    )
