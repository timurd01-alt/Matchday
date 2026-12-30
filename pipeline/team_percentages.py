"""The model's and the market's chance for every game on a team's page.

The page used to join three lists by exact spelling, in the browser. The pick
record writes "Sam Houston State Bearkats", "UMass Minutemen" and "Michigan St
Spartans" where the ratings write "Sam Houston Bearkats", "Massachusetts
Minutemen" and "Michigan State Spartans", so some teams showed a dash on every
game they had played (audited 2026-12-23). The join is made here instead, once,
at deploy, and `picks_check.py` reports any team it stops working for.

For each final, in this order:
  1. the locked pick (the graded record);
  2. the last forecast the site published before kickoff. A game can miss the
     lock (a tournament's second day, a ship after the lock closed). Those
     forecasts are kept in `pregame_picks.json`, because the handoff carries
     upcoming games only. They are shown on the team page and never graded.

Only the model's own numbers are kept or written here. The Odds API lets a price
appear on a page but not in a data file, so the page reads the market's chance
from the pick itself, or from a CollegeFootballData/CollegeBasketballData line
(`market_lines.py`).

Names are joined by rule plus a short list, never by likeness: an unknown name
is left out, because a dash beats another team's number.
"""
from __future__ import annotations

import datetime as dt
import json
from pathlib import Path
import re
import unicodedata

LEDGER = Path("pregame_picks.json")
SAME_GAME = dt.timedelta(hours=36)
SAME_START = dt.timedelta(hours=3)
RECENT = dt.timedelta(days=14)

# The pick record's spelling -> the ratings' spelling, where no rule joins them.
ALIASES = {
    "ncaaf": {
        "Sam Houston State Bearkats": "Sam Houston Bearkats",
        "Southern Mississippi Golden Eagles": "Southern Miss Golden Eagles",
        "Appalachian State Mountaineers": "App State Mountaineers",
        "UMass Minutemen": "Massachusetts Minutemen",
    },
    "ncaam": {
        "Sam Houston St Bearkats": "Sam Houston Bearkats",
        "Nicholls St Colonels": "Nicholls Colonels",
        "Grambling St Tigers": "Grambling Tigers",
        "Miss Valley St Delta Devils": "Mississippi Valley State Delta Devils",
        "Appalachian St Mountaineers": "App State Mountaineers",
        "UMKC Kangaroos": "Kansas City Roos",
        "LIU Sharks": "Long Island University Sharks",
    },
}


def name_key(name: object) -> str:
    """Spelling without accents, punctuation, and the "St"/"State" difference."""
    text = unicodedata.normalize("NFKD", str(name or ""))
    text = "".join(c for c in text if not unicodedata.combining(c)).lower()
    words = re.sub(r"[^a-z0-9&()]+", " ", re.sub(r"['‘’ʻʼ`.]", "", text)).split()
    swap = {"st": "state", "univ": "university"}
    return " ".join(swap.get(w, w) if i else w for i, w in enumerate(words))


class Names:
    """Any source's team name -> the rated team's name, or None."""

    def __init__(self, sport: str, rated, short: dict[str, str] | None = None):
        self.rated = set(rated)
        self._by_key = {name_key(n): n for n in self.rated}
        self._known = {**(short or {}), **ALIASES.get(sport, {})}

    def __call__(self, name: object) -> str | None:
        name = str(name or "")
        if name in self.rated:
            return name
        found = self._known.get(name)
        return found if found in self.rated else self._by_key.get(name_key(name))


def moment(value) -> dt.datetime | None:
    if isinstance(value, dt.datetime):
        return value if value.tzinfo else value.replace(tzinfo=dt.timezone.utc)
    text = str(value or "")
    try:
        when = dt.datetime.fromisoformat(text.replace("Z", "+00:00") if len(text) > 10 else text + "T12:00:00+00:00")
    except ValueError:
        return None
    return when if when.tzinfo else when.replace(tzinfo=dt.timezone.utc)


def from_card(row: dict, names: Names) -> dict | None:
    """One row of the graded record, as the home side's chance."""
    away, sep, home = str(row.get("event_name") or "").partition(" at ")
    when, side, chance = moment(row.get("starts_at")), row.get("selection"), row.get("probability_pct")
    if not sep or not when or chance is None:
        return None
    if side not in (home, away):  # "Michigan State at Wisconsin", picking "Wisconsin Badgers"
        side = {names(home): home, names(away): away}.get(names(side) or side)
        if side is None:
            return None
    return {"home": home, "away": away, "when": when, "model": float(chance) if side == home else 100 - float(chance)}


def from_pick(pick: dict) -> dict | None:
    """One published pick, as the home side's chance; None unless made before kickoff."""
    when, made = moment(pick.get("kickoff")), moment(pick.get("generated_at"))
    model = next((s.get("model_pct") for s in pick.get("sides") or [] if s.get("is_home")), None)
    if not when or not made or made >= when or model is None or not pick.get("home") or not pick.get("away"):
        return None
    return {"home": pick["home"], "away": pick["away"], "when": when, "model": float(model)}


def load_ledger(path: Path = LEDGER) -> dict[str, dict[str, list]]:
    """{sport: {event id: [kickoff, home, away, the home side's chance]}}."""
    try:
        found = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return found if isinstance(found, dict) else {}


def remember(picks, now: dt.datetime, path: Path = LEDGER) -> int:
    """Keep each upcoming pick as published. The last copy before kickoff stands."""
    ledger = load_ledger(path)
    if not ledger and Path(path).exists():
        raise ValueError(f"{path} is unreadable; not overwriting the published record")
    changed = 0
    for pick in picks or []:
        game = from_pick(pick)
        if not game or game["when"] <= now or not pick.get("event_id"):
            continue
        row = [game["when"].strftime("%Y-%m-%dT%H:%MZ"), game["home"], game["away"], round(game["model"], 1)]
        rows = ledger.setdefault(str(pick.get("sport")), {})
        if rows.get(str(pick["event_id"])) != row:
            rows[str(pick["event_id"])] = row
            changed += 1
    if changed:
        # One game per line, so a ship's diff shows the games it changed.
        body = ",\n".join(
            f"{json.dumps(sport)}: {{\n" + ",\n".join(
                f"{json.dumps(key)}: {json.dumps(row, ensure_ascii=False)}" for key, row in sorted(rows.items())) + "\n}"
            for sport, rows in sorted(ledger.items()))
        Path(path).write_text("{\n" + body + "\n}\n", encoding="utf-8", newline="\n")
    return changed


def from_ledger(ledger: dict, sport: str) -> list[dict]:
    return [{"home": r[1], "away": r[2], "when": moment(r[0]), "model": r[3]}
            for r in (ledger.get(sport) or {}).values()]


class Lookup:
    """The stored chance for a game, whatever each source calls the teams."""

    def __init__(self, names: Names, games):
        self.names, self._by_team = names, {}
        for game in games:
            if not game:
                continue
            sides = names(game["home"]), names(game["away"])
            for team in {s for s in sides if s}:
                self._by_team.setdefault(team, []).append((game, sides))

    def find(self, home: str, away: str, when) -> float | None:
        """The model's chance for `home`, in percent."""
        when, one, two = moment(when), self.names(home), self.names(away)
        if not when or not (one or two):
            return None
        best = None
        for game, sides in self._by_team.get(one or two, []):
            gap = abs(game["when"] - when)
            if one and two:
                fit = set(sides) == {one, two} and gap <= SAME_GAME
            else:
                # An unrated opponent is spelled freely ("Regis (CO)"), but a
                # team plays one game at a time, so the start time settles it.
                fit = None in sides and gap <= SAME_START
            if fit and (best is None or gap < best[0]):
                best = gap, game, sides
        if best is None:
            return None
        _, game, sides = best
        # The two sources can disagree on the home side at a neutral site.
        same = sides[0] == one if one else sides[1] == two
        return round(game["model"] if same else 100 - game["model"], 1)


def fill(games, names: Names, card, pregame) -> list[float | None]:
    """The model's chance for the home side of each [when, home, away, ...] row."""
    locked, published = Lookup(names, (from_card(row, names) for row in card or [])), Lookup(names, pregame or [])
    out = []
    for when, home, away, *_ in games:
        chance = locked.find(home, away, when)
        out.append(published.find(home, away, when) if chance is None else chance)
    return out


def unlocked(season: dict[str, list[dict]], names: Names, card, pregame, now: dt.datetime | None = None):
    """(chances, coverage) for one archived season, `{rated team: [its games]}`.

    chances: {provider game number: the home side's chance}, only for games the
    graded record holds no lock for. Numbers, never the games: a public list of
    every final is the dataset the providers' terms forbid (Build 1227G).
    coverage: what the pages still cannot show, for `picks_check.py`.
    """
    now = now or dt.datetime.now(dt.timezone.utc)
    games, chances, coverage = {}, {}, {"recent": [0, 0], "teams": {}}
    for team, rows in season.items():
        for g in rows:
            home, away = (team, g["opponent"]) if g["home"] else (g["opponent"], team)
            games[g["id"]] = [g["kickoff"] or g["date"], home, away]
    rows = list(games.items())
    locked = fill([g for _, g in rows], names, card, [])
    shown = fill([g for _, g in rows], names, card, pregame)
    for (number, (when, home, away)), lock, chance in zip(rows, locked, shown):
        digits = re.sub(r"^\D+", "", str(number))
        if lock is None and chance is not None and digits:
            chances[digits] = chance
        if home not in names.rated or away not in names.rated:
            continue
        for team in (home, away):
            tally = coverage["teams"].setdefault(team, [0, 0])
            tally[0] += 1
            tally[1] += chance is None
        played = moment(when)
        if played and now - played <= RECENT:
            coverage["recent"][0] += 1
            coverage["recent"][1] += chance is None
    coverage["teams"] = {t: n for t, n in sorted(coverage["teams"].items()) if n[1]}
    return dict(sorted(chances.items())), coverage


def spellings(names: Names, card, picks) -> dict[str, str]:
    """{the record's spelling: the rated name} for the page, where they differ."""
    seen = {n for row in card or [] for n in str(row.get("event_name") or "").split(" at ")}
    seen |= {str(p.get(side) or "") for p in picks or [] for side in ("home", "away")}
    return {n: names(n) for n in sorted(seen) if names(n) and names(n) != n}
