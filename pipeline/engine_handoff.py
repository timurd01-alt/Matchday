"""Reads the pick handoff written by the Matchday Terminal Engine.

The engine writes one JSON document (`engine_picks.json`) holding its live
model read on upcoming games. This module loads that document, checks it, and
attaches each pick to the matching fixture. It is the only place Matchday
trusts anything from that engine, so every guard lives here.

Where the pick is attached
--------------------------
An engine pick lands on `match["engine_pick"]`. Removing the engine is
deleting one key.

What is refused
---------------
These picks are *live* forecasts: they keep moving until kickoff. So this
module refuses, rather than merely labels:

  * a document whose `handoff_version` this code does not know,
  * any pick claiming `official_pick` — the handoff has no authority to mint
    one, and a document that tries is treated as broken rather than trimmed,
  * any pick for a fixture that is not `UPCOMING`, so a live number can never
    be attached to a game whose result is already known.

One bad pick is held back rather than refusing the document: see `hold_back`.

It stamps `official_publication_eligible: False` on every pick it attaches.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import re
import unicodedata
from datetime import date, datetime, timedelta, timezone
from statistics import NormalDist
from typing import Any

import scorecard_corrections
import sealed_results

# Handoff major versions this reader understands. A document outside this set
# is refused whole: a partly-understood pick is worse than no pick.
# 11 adds the selected side's no-vig market probability and model-minus-market
# probability gap; raw sportsbook quotes, book coverage and wagers stay private.
# The same export also carries `scorecard.scope` and
# `scorecard.sports.<sport>.conviction`. `scope` separates what the record
# claims ("who wins") from what it does not (the spread). `conviction` is the
# model's distance from the price: how far above the market it prices a
# contested underdog, and the record it earned taking that side outright. The
# two travel together and must render together -- the lift alone reads as an
# edge the results do not support.
# 10 carried prediction-only rows for every modeled fixture.
# 9 added `game_of_the_week` -- the best matchup on the board, chosen on the
# two teams' ratings and the gap between them rather than on the model's
# confidence. Confidence alone always names a Power Four side hosting an FCS
# opponent at 97-99%, which is not a call.
# 8 added `scorecard` -- the graded record of the cards frozen an hour before
# kickoff, per sport, with the caveat that must be rendered beside it. The
# college scorecard on this site was eight games typed in by hand and never
# refreshed; this is the engine's own, and it moves on its own.
# 7 added `play_metrics` on settled results -- EPA per snap and success rate
# for each side, so a scoreline can be shown next to how the game was played.
# The key is absent, not null, on games with no play-by-play behind them, so
# "not measured" stays distinguishable from "measured as zero".
# 6 added `fixtures` (the upcoming schedule the engine already holds, so the
# board survives Matchday's own fixture provider running out of quota).
# 2 added `rankings` (the published Top 25 per sport). A v1 document is
# still readable -- it simply carries no rankings -- so both are accepted.
SUPPORTED_VERSIONS = frozenset({1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11})

DEFAULT_HANDOFF_PATH = "engine_picks.json"
# The name the owner's PC still ships under; see "The changeover" below.
OLD_HANDOFF_PATH = "platform26_picks.json"
ENGINE_SOURCE = "matchday-engine"
# Compared without punctuation. The later ones are the engine's earlier names,
# which the PC's exports and older copies of the file still carry.
ENGINE_SOURCES = frozenset({"matchdayengine", "matchdayterminalengine",
                            "platform26", "trdlab", "sigmalab", "betbetter"})

# Reads the owner has reviewed and withheld from display. Each entry names one
# fixture and why; a withheld game shows no engine read at all rather than
# a number Matchday believes is wrong. Nothing here edits a probability: the
# engine's number is either shown as the engine produced it or not shown.
DEFAULT_WITHHELD_PATH = "engine_withheld.json"
OLD_WITHHELD_PATH = "platform26_withheld.json"

# The one basis this reader accepts. If the engine ever sends frozen cards they
# will arrive under a different basis, and that path has to be written
# deliberately rather than inherited by a string that happens to match.
LIVE_BASIS = "live_shadow_forecast"

# Only a fixture that has not started can carry a live pick.
ATTACHABLE_STATUS = "UPCOMING"


# Shorter than this, a prefix match means nothing. Three is deliberate: TCU,
# USC, LSU and UCF are whole school names on the Matchday side, so a floor of
# four would silently drop them, while a floor of two lets a stub like "NC"
# prefix half the slate. Within a single kickoff day the uniqueness check in
# `find` is what actually prevents a wrong match; this only rules out stubs
# too short to mean anything.
MIN_PREFIX_LENGTH = 3


def _team_name(value: object) -> str:
    """The team's name, whichever shape the feed uses.

    Matchday carries a team as an object (`{"name": "TCU", "code": "T", ...}`);
    the engine carries a plain string. Reading `str()` of the object would
    normalize a whole dict into the key and match nothing, which is exactly
    what happened before this existed.
    """
    if isinstance(value, dict):
        return str(value.get("name") or value.get("shortName") or "")
    return str(value or "")


def _normalize(name: object) -> str:
    """A team name reduced to what two feeds actually agree on.

    The two projects source names from different providers, so
    "San José State" and "San Jose State Spartans" have to reduce to
    comparable text. Accents, punctuation, case and spacing are all noise.
    """
    text = unicodedata.normalize("NFKD", _team_name(name))
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9]+", "", text.lower())


# Exact provider names for schools whose campus or mascot differs across feeds.
_BASKETBALL_SCHOOLS = {
    "Allen Yellow Jackets": "Allen University",
    "Northwestern (OK) Rangers": "Northwestern Oklahoma State",
    "St. Thomas Tommies": "St. Thomas-Minnesota",
    "Bryant & Stratton (OH) Bobcats": "Bryant & Stratton (Ohio)",
    "Midway Eagles": "Midway University",
    "Bridgewater Eagles": "Bridgewater College (VA)",
    "Lawrence Vikings": "Lawrence University",
    "IU Kokomo Cougars": "Indiana-Kokomo",
    "Crookston (MN) Golden Eagles": "Minnesota Crookston",
    "Maryville (MO) Saints": "Maryville University (MO)",
    "Jessup Warriors": "Jessup University",
    "Cal State San Marcos Cougars": "CSU San Marcos",
    "Cornell (IA) Rams": "Cornell College (IA)",
    "LSU New Orleans Privateers": "New Orleans",
    "Regis University REGIS UNIVERSITY": "Regis (CO)",
    "Bethesda Flames": "Bethesda University",
    "Randolph Wildcats": "Randolph College",
    "Saint Mary of the Woods Pomeroys": "Saint Mary of the Woods College",
    "King's Monarchs": "Kings (PA)",
    "Mount St Mary Knights": "Mount Saint Mary (NY)",
    "SUNY Old Westbury Panthers": "Old Westbury",
    "Centre Colonels": "Centre College",
    "East West Phantoms": "East-West University",
    "Central State Marauders": "Central State (OH)",
    "Calumet St. Joseph Crimson Wave": "Calumet College",
    "New College Mighty Banyans": "New College (FL)",
    "Mississippi U for Women Owls": "Mississippi University For Women",
    "Lincoln (CA) Oaklanders": "Lincoln University (CA)",
}


def _pick_team(pick, side):
    name = pick.get(side)
    if pick.get('sport') == 'ncaam' and isinstance(name, str):
        name = _BASKETBALL_SCHOOLS.get(name, name)
    return _normalize(name)


def _kickoff_day(value: object) -> str:
    """The UTC date portion, which is all the two feeds reliably share.

    Kickoff times differ by minutes between providers (a scheduled 19:45 shows
    as 19:30 on the other side), so matching on the exact instant loses real
    fixtures. The day plus both team names is specific enough: a pair of teams
    does not play twice in one day.
    """
    return str(value or "")[:10]


def _compatible(one: str, other: str) -> bool:
    """Whether two normalized names plausibly denote the same team.

    Matchday names a team the short way and the engine appends the mascot —
    "tcu" against "tcuhornedfrogs", "ncstate" against "ncstatewolfpack" — so
    equality never fires and one name being a prefix of the other is the real
    relationship. The length floor stops a stub like "nc" from matching
    everything, and `attach` still requires the resulting candidate to be
    unique, so a prefix shared by two schools resolves to no pick rather than
    to the wrong one.
    """
    if not one or not other:
        return False
    if one == other:
        return True
    shorter, longer = sorted((one, other), key=len)
    return len(shorter) >= MIN_PREFIX_LENGTH and longer.startswith(shorter)


class HandoffError(ValueError):
    """The document exists but cannot be trusted."""


# ---------------------------------------------------------------- The changeover
# The file was platform26_picks.json until Build 1234B, and the PC's ship scripts
# still copy, merge, stage and commit it under that name. So both names stay in
# the repository, and every reader asks `current_path` which one is newer.
#
# Dates cannot answer that: a scorecard-only ship keeps the export's date, and a
# second ship of one export repeats it. Instead the new file records which copy of
# the old one it already holds (TAKEN_IN). Any other old file arrived since, by
# a ship, and is the newer of the two. A new file without that record was written
# by a ship that knows the new name, and there the later export wins.
#
# The PC keeps the old name until an online engine replaces it. Once that engine
# ships engine_picks.json and the PC has stopped, delete platform26_picks.json,
# pipeline/platform26_handoff.py and this section.
TAKEN_IN = "old_name_copy"


def known_source(document: dict[str, Any]) -> bool:
    return re.sub(r"[^a-z0-9]", "", str(document.get("source")).lower()) in ENGINE_SOURCES


def _digest(data: bytes) -> str:
    return hashlib.sha256(data.replace(b"\r\n", b"\n")).hexdigest()


def old_is_newer(new: bytes | None, old: bytes | None) -> bool:
    """Whether the old-named file holds the later ship. Takes the files' bytes."""
    if old is None or new is None:
        return old is not None
    try:
        document = json.loads(new.decode("utf-8-sig"))
        if document.get(TAKEN_IN):
            return document[TAKEN_IN] != _digest(old)
        made = [datetime.fromisoformat(str(d.get("generated_at")).replace("Z", "+00:00"))
                for d in (document, json.loads(old.decode("utf-8-sig")))]
        return made[1] > made[0]
    except (ValueError, TypeError, AttributeError):
        return False


def _bytes(path: str) -> bytes | None:
    try:
        with open(path, "rb") as handle:
            return handle.read()
    except FileNotFoundError:
        return None


def current_path(path=DEFAULT_HANDOFF_PATH):
    """The handoff to read: `path`, or the old-named file beside it when that is newer."""
    folder, name = os.path.split(str(path))
    old = os.path.join(folder, OLD_HANDOFF_PATH)
    if name != DEFAULT_HANDOFF_PATH or not os.path.exists(old):
        return path
    return type(path)(old) if old_is_newer(_bytes(str(path)), _bytes(old)) else path


def _write(path: str, document: dict[str, Any]) -> None:
    with open(path + ".tmp", "w", encoding="utf-8", newline="\n") as handle:
        handle.write(json.dumps(document, ensure_ascii=False, indent=2) + "\n")
    os.replace(path + ".tmp", path)


def save(document: dict[str, Any], path: str = DEFAULT_HANDOFF_PATH) -> None:
    """Write an updated handoff, under the old name too while that file exists.

    The PC's script commits only the old file. A script that commits only the new
    one works as well: the record still names the old copy in the repository.
    """
    sealed_results.drop_bookmaker_fields(document)
    old = os.path.join(os.path.dirname(path), OLD_HANDOFF_PATH)
    held = _bytes(old) if os.path.basename(path) == DEFAULT_HANDOFF_PATH else None
    if held is not None:
        _write(old, {k: v for k, v in document.items() if k != TAKEN_IN})
        document = {**document, TAKEN_IN: _digest(held)}
    _write(path, {**document, "source": ENGINE_SOURCE})


def take_in_old(folder: str = ".") -> bool:
    """Copy a ship that arrived under the old name into engine_picks.json.

    deploy.yml runs this hourly and commits the result, so the new file is never
    a week behind when the PC's scripts start merging into it.
    """
    path = os.path.join(folder, DEFAULT_HANDOFF_PATH)
    held = _bytes(os.path.join(folder, OLD_HANDOFF_PATH))
    if not old_is_newer(_bytes(path), held):
        return False
    document = json.loads(held.decode("utf-8-sig"))
    if not known_source(document):
        raise HandoffError(f"{OLD_HANDOFF_PATH} is not an engine handoff")
    sealed_results.drop_bookmaker_fields(document)
    sealed_results.seal(document)  # never a plain list of games in a public file
    _write(path, {**document, "source": ENGINE_SOURCE, TAKEN_IN: _digest(held)})
    return True


def load_withheld(path: str = DEFAULT_WITHHELD_PATH) -> list[dict[str, Any]]:
    """The withheld-read entries, or an empty list when there is no file.

    A malformed file raises: silently ignoring it would put back on the site
    exactly the reads someone decided to take down.
    """
    folder, name = os.path.split(path)
    if name == DEFAULT_WITHHELD_PATH:  # an entry added under the old name still counts
        return _withheld_in(path) + _withheld_in(os.path.join(folder, OLD_WITHHELD_PATH))
    return _withheld_in(path)


def _withheld_in(path: str) -> list[dict[str, Any]]:
    if not os.path.exists(path):
        return []
    try:
        with open(path, encoding="utf-8") as handle:
            entries = json.load(handle).get("withheld")
    except (OSError, json.JSONDecodeError, AttributeError) as error:
        raise HandoffError(f"{path} could not be read: {error}") from error
    if not isinstance(entries, list):
        raise HandoffError(f"{path} has no withheld list")
    for entry in entries:
        if not isinstance(entry, dict) or not all(
                entry.get(key) for key in ("sport", "home", "away", "kickoff_day", "reason")):
            raise HandoffError(
                f"{path} has an entry without sport, home, away, kickoff_day and reason")
    return entries


def _is_withheld(pick: dict[str, Any], entries: list[dict[str, Any]]) -> bool:
    """Whether a pick is one of the withheld fixtures, in either orientation."""
    home, away = _normalize(pick.get("home")), _normalize(pick.get("away"))
    day = _kickoff_day(pick.get("kickoff"))
    sport = str(pick.get("sport") or "").lower()
    for entry in entries:
        if str(entry["sport"]).lower() != sport or entry["kickoff_day"] != day:
            continue
        want_home, want_away = _normalize(entry["home"]), _normalize(entry["away"])
        if ((_compatible(home, want_home) and _compatible(away, want_away))
                or (_compatible(home, want_away) and _compatible(away, want_home))):
            return True
    return False


def load(path: str = DEFAULT_HANDOFF_PATH,
         withheld_path: str = DEFAULT_WITHHELD_PATH) -> dict[str, Any] | None:
    """The validated handoff, or None when there is simply no file.

    A missing file is normal — the engine may not have run — and returns None.
    A file that exists but is malformed raises, because silently continuing
    with no picks would look identical to the engine having nothing to say.
    """
    path = current_path(path)
    if not os.path.exists(path):
        return None
    try:
        with open(path, encoding="utf-8") as handle:
            document = sealed_results.unseal(json.load(handle))
    except (OSError, json.JSONDecodeError) as error:
        raise HandoffError(f"{path} could not be read: {error}") from error

    if not isinstance(document, dict):
        raise HandoffError(f"{path} is not a JSON object")
    sealed_results.drop_bookmaker_fields(document)  # an older ship may still carry them
    version = document.get("handoff_version")
    if version not in SUPPORTED_VERSIONS:
        raise HandoffError(
            f"{path} declares handoff_version {version!r}; this reader "
            f"understands {sorted(SUPPORTED_VERSIONS)}")
    if not known_source(document):
        raise HandoffError(f"{path} is not an engine handoff")
    picks = document.get("picks")
    if not isinstance(picks, list):
        raise HandoffError(f"{path} has no picks list")
    for pick in picks:
        if not isinstance(pick, dict):
            raise HandoffError(f"{path} contains a non-object pick")
        if pick.get("official_pick"):
            # The handoff cannot mint an official receipt. A document that
            # claims one is not trimmed, it is rejected: something upstream
            # is wrong about what it is allowed to say.
            raise HandoffError(
                f"{path} contains a pick claiming official_pick; the handoff "
                "carries live forecasts and has no authority to mint receipts")
        if pick.get("basis") != LIVE_BASIS:
            raise HandoffError(
                f"{path} contains a pick with basis {pick.get('basis')!r}; "
                f"this reader accepts only {LIVE_BASIS!r}")
    entries = load_withheld(withheld_path)
    if entries:
        kept = [pick for pick in picks if not _is_withheld(pick, entries)]
        document["withheld_count"] = len(picks) - len(kept)
        document["picks"] = kept
    hold_back(document)
    for pick in document["picks"]:
        _score_from_line(pick)
    # Grades read against a wrong final are put right here, so every page that
    # shows the record shows the same one.
    scorecard_corrections.apply(document, os.path.join(os.path.dirname(path),
                                                       scorecard_corrections.DEFAULT_PATH))
    return document


# Points between a pick's win chance and the chance its own margin implies.
# Over 2,481 published picks (Nov-Dec 2026) the widest honest gap was 12; the
# pick that prompted this was off by 32.
MAX_MARGIN_GAP = 20.0
# Spread of real finals around the model's margin, in points.
_FINAL_SPREAD = {"ncaaf": 16.5, "ncaam": 11.5}
# A football team plays once in this many days, so another opponent is a mistake.
_ONE_GAME_DAYS = 3


def _self_contradiction(pick: dict[str, Any]) -> str | None:
    """Why this pick cannot be right on its own evidence, or None.

    Sides are read by home and away, never by name: the engine writes
    "Hawaii" in one field and "Hawai'i" in another.
    """
    sides = pick.get("sides")
    if sides:      # an empty list means "not supplied", as on a match card
        if not isinstance(sides, list) or not all(isinstance(side, dict) for side in sides):
            return "its list of teams cannot be read"
        if len(sides) != 2 or any(side.get("model_pct") is None for side in sides):
            return f"it lists {len(sides)} teams, or one without a chance, instead of two"
        if {bool(side.get("is_home")) for side in sides} != {True, False}:
            return "it does not list one home and one away team"
    line, spread = pick.get("model_line"), _FINAL_SPREAD.get(str(pick.get("sport")))
    if not isinstance(line, dict) or not spread or pick.get("pick") not in ("h", "a"):
        return None
    try:
        margin, chance = float(line["home_margin"]), float(pick["model_pct"])
    except (KeyError, TypeError, ValueError):
        return None
    if pick["pick"] == "a":
        margin = -margin
    implied = 100 * NormalDist(0, spread).cdf(margin)
    if abs(implied - chance) > MAX_MARGIN_GAP:
        return f"{chance:g}% does not fit its projected margin of {margin:+g} (about {implied:.0f}%)"
    return None


def _moment(value: object) -> datetime | None:
    try:
        moment = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None
    return moment if moment.tzinfo else moment.replace(tzinfo=timezone.utc)


def _full_name(school: object, full_names: list[str]) -> str | None:
    """The engine's name for a schedule's short one, or None when unsure.

    "Texas" starts Texas Longhorns, Texas State Bobcats and Texas Tech Red
    Raiders; the one adding the fewest words is the school itself. A tie
    ("Louisiana") settles nothing.
    """
    def words(name):
        text = unicodedata.normalize("NFKD", _team_name(name))
        text = "".join(ch for ch in text if not unicodedata.combining(ch)).lower()
        return re.sub(r"[^a-z0-9&() ]", "", text).split()
    short = words(school)
    fits = sorted((len(words(name)), name) for name in full_names
                  if short and words(name)[:len(short)] == short)
    if not fits or (len(fits) > 1 and fits[0][0] == fits[1][0]):
        return None
    return fits[0][1]


def _wrong_opponent(pick: dict[str, Any], fixtures: list[tuple[datetime, str, str]]) -> str | None:
    kickoff, home, away = _moment(pick.get("kickoff")), pick.get("home"), pick.get("away")
    if not kickoff:
        return None
    near = [(one, two) for when, one, two in fixtures
            if abs(when - kickoff) <= timedelta(days=_ONE_GAME_DAYS)]
    if any({home, away} == {one, two} for one, two in near):
        return None
    for one, two in near:
        for team, other in ((one, two), (two, one)):
            if team in (home, away):
                return f"the schedule has {team} playing {other}"
    return None


def hold_back(document: dict[str, Any], football: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
    """Take picks that cannot be right off every page, and say which.

    On 2026-12-21 the odds feed listed guessed playoff quarterfinals. The engine
    merged them with the real games and published Wake Forest at 88.8% over
    Texas (a chance worked out against Boise State) and Utah against a team it
    was not playing. A game without a pick is better than either.

    `football` is the football schedule; with it, a pick whose team is down to
    play somebody else is held too. Basketball has no such rule: small schools
    are named so differently between the two feeds that every "wrong opponent"
    found on 2026-12-22 was the right game under another name.

    Held picks are listed in `document["held"]`, which the snapshot publishes
    and the hourly `picks_check.py` reports.
    """
    fixtures = []
    if football:
        ranked = ((document.get("rankings") or {}).get("ncaaf") or {}).get("rankings") or []
        names = [str(row.get("name") or row.get("team_name")) for row in ranked]
        for game in football:
            if str(game.get("status") or "").upper() != ATTACHABLE_STATUS:
                continue
            when = _moment(game.get("kickoff"))
            one, two = (_full_name(game.get(side), names) for side in ("home", "away"))
            if when and one and two:
                fixtures.append((when, one, two))
    kept, held = [], document.setdefault("held", [])
    for pick in document.get("picks") or []:
        reason = _self_contradiction(pick)
        if reason is None and pick.get("sport") == "ncaaf":
            reason = _wrong_opponent(pick, fixtures)
        if reason is None:
            kept.append(pick)
            continue
        held.append({"sport": pick.get("sport"), "home": pick.get("home"), "away": pick.get("away"),
                     "kickoff": pick.get("kickoff"), "event_id": pick.get("event_id"), "reason": reason})
        print(f"::warning::pick held back: {pick.get('away')} vs {pick.get('home')}: {reason}")
    document["picks"] = kept
    # The featured game is a copy of a pick, so it goes with it.
    gone = {row["event_id"] for row in held if row["event_id"]}
    featured = document.get("game_of_the_week")
    if isinstance(featured, dict) and (featured.get("game") or {}).get("event_id") in gone:
        document["game_of_the_week"] = {"available": False, "reason": "held back"}
    return held


def _score_from_line(pick: dict[str, Any]) -> None:
    """Write the projected score from the model's own margin and total.

    The engine's football score is one likely final out of 10,000 simulated
    games, so its gap wandered from the margin the win chance rests on: on
    2026-12-21 a 52.8% pick read "by 5" (margin 1.2) beside a 62.4% pick "by 1"
    (margin 5.3). The two sides here always differ by the rounded margin.

    A near coin flip can carry a margin leaning to the other side: on 2026-12-23
    a 50.5% Louisiana pick showed Jacksonville State winning 25-23. The pick is
    the published answer, so its side then wins the score by a single point.
    """
    score, line = pick.get("projected_score"), pick.get("model_line")
    if not isinstance(score, dict) or not isinstance(line, dict):
        return
    try:
        margin, total = float(line["home_margin"]), float(line["total"])
    except (KeyError, TypeError, ValueError):
        return
    side = pick.get("pick")
    if (side == "h" and margin < 0) or (side == "a" and margin > 0):
        margin = 0.0
    gap = int(math.floor(abs(margin) + 0.5))
    if gap == 0:      # a game has a winner: give the favoured side the point
        gap = 1
    loser = int(math.floor((total - gap) / 2 + 0.5))
    if loser < 0:
        return
    home_wins = side == "h" if abs(margin) < 0.5 else margin > 0
    score["home"], score["away"] = (loser + gap, loser) if home_wins else (loser, loser + gap)


def rankings(document: dict[str, Any] | None, sport: str) -> dict[str, Any]:
    """The published Top 25 for one sport, or why there is none.

    The ranking is computed by the Matchday Terminal Engine and only rendered here.
    It is an *edition* with a date on it, so it is read as published rather
    than recomputed -- a table that changed between two page loads would not
    be a poll.
    """
    if not document:
        return {"available": False, "sport": sport, "reason": "no handoff loaded"}
    entry = (document.get("rankings") or {}).get(sport)
    if not entry:
        return {"available": False, "sport": sport,
                "reason": f"handoff carries no ranking for {sport}"}
    return entry


def index(document: dict[str, Any] | None) -> dict[str, list[dict[str, Any]]]:
    """Picks bucketed by kickoff day.

    The day is the only part of a fixture the two feeds agree on exactly, so it
    is the index; team names are then compared within the day, where the
    candidate set is small enough that a near-match can be checked for
    uniqueness rather than accepted on faith.
    """
    if not document:
        return {}
    buckets: dict[str, list[dict[str, Any]]] = {}
    for pick in document.get("picks") or []:
        buckets.setdefault(_kickoff_day(pick.get("kickoff")), []).append(pick)
    return buckets


def find(buckets: dict[str, list[dict[str, Any]]], home: object, away: object,
         kickoff: object) -> dict[str, Any] | None:
    """The one pick for this fixture, or None when that is not unambiguous.

    Both sides must be compatible and exactly one candidate may survive. Two
    schools sharing a prefix on the same day therefore yield no pick, which is
    the right answer: showing the wrong team's number is worse than showing
    none.
    """
    wanted_home, wanted_away = _normalize(home), _normalize(away)
    if not wanted_home or not wanted_away:
        return None
    day = _kickoff_day(kickoff)
    pool = list(buckets.get(day, []))
    # Date-only basketball schedules use 05:00Z on the US game date.
    # An evening tip on that date can fall after midnight UTC.
    if str(kickoff)[11:13] in {'00', '01', '02', '03', '04', '05', '06', '07'}:
        try:
            previous_day = (date.fromisoformat(day) - timedelta(days=1)).isoformat()
        except ValueError:
            previous_day = None
        pool.extend(pick for pick in buckets.get(previous_day, [])
                    if pick.get('sport') == 'ncaam'
                    and str(pick.get('kickoff'))[11:16] == '05:00')
    candidates = [pick for pick in pool
                  if ((_compatible(_pick_team(pick, "home"), wanted_home)
                       and _compatible(_pick_team(pick, "away"), wanted_away))
                      or (_compatible(_pick_team(pick, "home"), wanted_away)
                          and _compatible(_pick_team(pick, "away"), wanted_home)))]
    same_day = [pick for pick in candidates if _kickoff_day(pick.get('kickoff')) == day]
    candidates = same_day or candidates
    if len(candidates) > 1 and all(p.get("sport") == "ncaam" for p in candidates):
        # Neutral-site feeds can reverse the sides. Only prefer the card's
        # orientation when the complete team names and game instant agree.
        identities = {(frozenset((_normalize(p.get("home")), _normalize(p.get("away")))),
                       str(p.get("kickoff"))[:16]) for p in candidates}
        if len(identities) == 1:
            candidates = [p for p in candidates
                          if _compatible(_pick_team(p, "home"), wanted_home)
                          and _compatible(_pick_team(p, "away"), wanted_away)]
    return candidates[0] if len(candidates) == 1 else None


def _display_block(pick: dict[str, Any], document: dict[str, Any]) -> dict[str, Any]:
    """Exactly what a match card may show, and nothing that implies more."""
    return {
        "pick_name": pick.get("pick_name"),
        "pick": pick.get("pick"),
        "model_pct": pick.get("model_pct"),
        "market_pct": pick.get("market_pct"),
        "edge_points": pick.get("edge_points"),
        # The engine's projected final (median of simulated games), football only.
        "projected_score": ({**pick["projected_score"], "home_name": pick.get("home"),
                             "away_name": pick.get("away")}
                            if isinstance(pick.get("projected_score"), dict) else None),
        # The model's own spread and total, before any market blending.
        "model_line": (pick["model_line"] if isinstance(pick.get("model_line"), dict) else None),
        "sides": pick.get("sides") or [],

        "model_name": pick.get("model_name"),
        "model_version": pick.get("model_version"),
        "generated_at": pick.get("generated_at"),
        "handoff_generated_at": document.get("generated_at"),

        # Repeated on every block rather than kept once at the top of the file,
        # because a match card is rendered on its own and whatever travels with
        # it is all the renderer can check.
        "engine": "matchday",
        "basis": LIVE_BASIS,
        "official_pick": False,
        "official_publication_eligible": False,
        "moves_until_kickoff": bool(pick.get("moves_until_kickoff", True)),
        "integrity_note": pick.get("integrity_note"),
        # FBS-versus-FCS games are priced for reference but never graded; the
        # card has to say so rather than look like any other call.
        "graded": pick.get("graded", True) is not False,
        "grading_note": pick.get("grading_note"),
    }


def attach(matches: list[dict[str, Any]] | None,
           document: dict[str, Any] | None) -> int:
    """Attach each pick to its fixture. Returns how many landed.

    Only `UPCOMING` fixtures are eligible: a live forecast attached to a played
    game would read as a call that was made in advance.
    """
    buckets = index(document)
    if not buckets:
        return 0
    attached = 0
    for match in matches or []:
        if not isinstance(match, dict):
            continue
        if str(match.get("status") or "").upper() != ATTACHABLE_STATUS:
            continue
        pick = find(buckets, match.get("home"), match.get("away"),
                    match.get("kickoff"))
        if pick is None:
            continue
        match["engine_pick"] = _display_block(pick, document)
        attached += 1
    return attached


def attach_from_file(matches: list[dict[str, Any]] | None,
                     path: str = DEFAULT_HANDOFF_PATH) -> dict[str, Any]:
    """Load and attach in one call, reporting what happened.

    A broken handoff is reported, not raised, so one bad export cannot stop a
    fetch that has a whole slate of other work to finish.
    """
    try:
        document = load(path)
    except HandoffError as error:
        return {"attached": 0, "available": False, "reason": str(error)}
    if document is None:
        return {"attached": 0, "available": False,
                "reason": f"no handoff at {path}"}
    attached = attach(matches, document)
    return {
        "attached": attached,
        "available": True,
        "picks_in_handoff": len(document.get("picks") or []),
        "generated_at": document.get("generated_at"),
        "reason": None,
    }


if __name__ == "__main__":
    print("took in the ship that arrived under the old file name" if take_in_old()
          else "engine_picks.json already holds the latest ship")
