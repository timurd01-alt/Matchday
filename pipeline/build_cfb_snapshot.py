"""Regenerates the college ranking blocks in `matchday-cfb-snapshot.js`.

The rankings in that file used to be hand-typed Elo numbers. They were computed
on an LegacyFeed ingest that silently capped every scoreboard request at 25 events,
so roughly half of each season was missing and FCS teams -- who enter the data
only through money games -- looked like they played the hardest schedules in
the country. Those numbers cannot be repaired by editing them; they have to be
replaced by the engine's own.

So this script is the only writer of those two arrays. It reads the engine's
handoff through `engine_handoff`, which is the one place Matchday validates
anything from that engine, and rewrites the marked regions in place. Everything
else in the snapshot -- news, records, the bracket -- is left untouched.

Rewriting a marked region rather than the whole file is deliberate: the file is
partly hand-maintained, and a generator that owned all of it would either
discard that work or have to reproduce it.

    python build_cfb_snapshot.py
"""

from __future__ import annotations

import json
import os
import pathlib
import re
import sys
from datetime import datetime, timezone
import urllib.request

import line_movement
import engine_handoff
import cfp_poll
import ap_poll
import roster_talent
import sealed_results
import team_percentages

SNAPSHOT = pathlib.Path("matchday-cfb-snapshot.js")
BEGIN = "  /* BEGIN GENERATED RANKINGS -- build_cfb_snapshot.py */"
END = "  /* END GENERATED RANKINGS */"


def _team_key(value: object) -> str:
    """Stable join key for the AP poll and Matchday's rating table."""
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").casefold()).strip()


def _dedupe(rows: list[dict], entry: dict) -> list[dict]:
    """One edition per table.

    The NCAAM handoff currently concatenates two rankings into one array -- the
    completed season and a new preseason poll -- so 433 ranks appear twice
    (Michigan is #1 with 40 games played and #1 again with 0). Rendering that
    would show every ranked team twice with two different ratings.

    The envelope says which edition the table is describing, so that is the one
    kept: when the note reports a completed season, prefer the rows that
    actually played games. Reported upstream; this guard should outlive the fix
    because a duplicate rank is never correct here.
    """
    completed = entry.get("season_in_progress") is False
    best: dict[int, dict] = {}
    for row in rows:
        rank = row.get("rank")
        if rank is None:
            continue
        played = row.get("season_games") or 0
        current = best.get(rank)
        if current is None:
            best[rank] = row
            continue
        current_played = current.get("season_games") or 0
        take = played > current_played if completed else played < current_played
        if take:
            best[rank] = row
    return [best[k] for k in sorted(best)]


def _rows(entry: dict) -> list[dict]:
    """The ranked rows, carrying the schedule each rating was earned against.

    `sos` ships with every row now, and it is not optional context: the whole
    point of the ingest fix was that a rating means nothing without the
    schedule behind it. Anything the row does not carry stays absent rather
    than being defaulted to a number that would read as measured.
    """
    out = []
    for row in entry.get("rankings") or []:
        out.append({
            "rank": row.get("rank"),
            "name": row.get("team_name"),
            # Both keys, because the conference table reads `rating` for
            # football and `model_score` for basketball.
            "rating": row.get("rating"),
            "model_score": row.get("rating"),
            "adj_o": row.get("adj_o"),
            "adj_d": row.get("adj_d"),
            "sos": row.get("sos"),
            "wins": row.get("wins"),
            "losses": row.get("losses"),
            "season_games": row.get("season_games"),
            "record": f"{row.get('wins') or 0}-{row.get('losses') or 0}",
            "scoring_margin": row.get("scoring_margin"),
            # Division and FCS schedule share are how a reader tells a 1-0 FCS
            # side from a ranked FBS one; the truncated-ingest bug was exactly a
            # failure to make that distinction visible.
            "division": row.get("division"),
            # Tier and its offset travel together. A measured correction put the
            # Power Four and Group of Five on one scale -- across 521 cross-tier
            # games the model had been crediting non-power teams +8.91 points
            # they had not earned -- and the unadjusted rating is kept beside it
            # so the correction is inspectable rather than invisible.
            "tier": row.get("tier"),
            "tier_offset": row.get("tier_offset"),
            "rating_unadjusted": row.get("rating_unadjusted"),
            "conference": row.get("conference"),
            "fcs_schedule_share": row.get("fcs_schedule_share"),
            "rated_games": row.get("rated_games"),
            "recent_form": row.get("recent_form") or "",
            "previous_rank": row.get("previous_rank"),
            "movement": row.get("movement"),
            "preseason_rank": row.get("preseason_rank"),
            "movement_since_preseason": row.get("movement_since_preseason"),
        })
    return out


def _meta(entry: dict) -> dict:
    """What the table has to say about itself before anyone reads a number."""
    return {
        "available": bool(entry.get("available")),
        "season": entry.get("season"),
        "published_on": entry.get("published_on"),
        # season_in_progress is the difference between a poll and a record of
        # last season. The UI must render `note` either way.
        "season_in_progress": bool(entry.get("season_in_progress")),
        "note": entry.get("note") or "",
        "basis": entry.get("basis") or {},
        "coverage": entry.get("coverage") or {},
        # Teams held out of the ranking, each with its reason. Publishing the
        # exclusions is the difference between a filtered table and a quiet one.
        "withheld": entry.get("withheld") or [],
    }


# A conference title is what earns an automatic bid, so a listing that is not a
# conference cannot produce a champion. Independents reach the field only as an
# at-large -- which is exactly how Notre Dame gets in when it is ranked high
# enough, and how it misses when it is not.
NON_CONFERENCE_GROUPS = frozenset({"FBS Independents"})

CFP_FIELD = 12
# 2026-27: the four named conference champions and the highest-ranked champion
# of these six conferences qualify. Notre Dame also qualifies automatically
# if ranked in the top 12; otherwise seven places are at-large.
CFP_POWER_FOUR = frozenset({"ACC", "Big Ten", "Big 12", "SEC"})
CFP_OTHER_AUTO = frozenset({"American", "American Athletic", "Conference USA",
                            "Mid-American", "Mountain West", "Pac-12", "Sun Belt"})

# 5v12, 6v11, 7v10, 8v9, higher seed at home. The four winners meet the seeds on
# bye in the order below -- 1 plays the 8/9 winner, not whoever it likes.
CFP_FIRST_ROUND = ((5, 12), (6, 11), (7, 10), (8, 9))
CFP_QUARTERS = ((1, (8, 9)), (2, (7, 10)), (3, (6, 11)), (4, (5, 12)))


def title_games(document: dict, rows: list[dict]) -> dict[str, dict]:
    """conference -> its championship game: both participants' rows, and the
    winner's once it is played.

    A conference's champion comes out of its title game. Before this existed
    the bracket projected each conference's highest-rated team, which in
    championship week 2026 sent James Madison (rated best in the Sun Belt) to
    the playoff although the Sun Belt final was Louisiana Tech at Georgia
    Southern. A title game is a meeting of two members of one conference in the
    first eight days of December; Army-Navy, a week later, is not one.
    """
    by_key = {_team_key(r.get("team_name") or r.get("name")): r for r in rows}
    conference_of = lambda row: str((row or {}).get("conference") or "").strip()
    found: dict[str, dict] = {}

    def window(day: str) -> bool:
        return len(day) >= 10 and day[5:7] == "12" and "01" <= day[8:10] <= "08"

    for game in document.get("fixtures") or []:
        if game.get("sport") != "ncaaf" or not window(str(game.get("kickoff") or "")[:10]):
            continue
        home, away = by_key.get(_team_key(game.get("home"))), by_key.get(_team_key(game.get("away")))
        conference = conference_of(home)
        if home and away and conference and conference == conference_of(away) \
                and conference not in NON_CONFERENCE_GROUPS:
            found[conference] = {"teams": [home, away], "winner": None}
    for game in document.get("results") or []:
        if game.get("sport") != "ncaaf" or not window(str(game.get("played_on") or game.get("kickoff") or "")[:10]):
            continue
        home, away = by_key.get(_team_key(game.get("home"))), by_key.get(_team_key(game.get("away")))
        conference = conference_of(home)
        if home and away and conference and conference == conference_of(away) \
                and conference not in NON_CONFERENCE_GROUPS:
            winner = by_key.get(_team_key(game.get("winner")))
            found[conference] = {"teams": [home, away], "winner": winner}
    return found


def projected_champions(rows: list[dict], titles: dict[str, dict] | None = None) -> dict[str, dict]:
    """Each conference's projected champion.

    Where a title game is set, the champion is one of its two teams: the winner
    once it is played, until then the better-ranked of the two. Elsewhere the
    best-rated team in the conference stands in, as before -- a champion is
    decided on a field, and until one is, the rating is the honest guess.
    """
    best: dict[str, dict] = {}
    rank_of = {_team_key(r.get("team_name") or r.get("name")): r.get("rank") for r in rows}
    for conference, game in (titles or {}).items():
        if game.get("winner"):
            winner_key = _team_key(game["winner"].get("team_name") or game["winner"].get("name"))
            best[conference] = next((r for r in rows if _team_key(r.get("team_name") or r.get("name")) == winner_key),
                                    game["winner"])
            continue
        ranked = [r for r in rows if _team_key(r.get("team_name") or r.get("name")) in
                  {_team_key(t.get("team_name") or t.get("name")) for t in game["teams"]} and r.get("rank")]
        if ranked:
            best[conference] = min(ranked, key=lambda r: r["rank"])
    for row in rows:
        conference = str(row.get("conference") or "").strip()
        rank = row.get("rank")
        if not conference or conference in NON_CONFERENCE_GROUPS or not rank or conference in (titles or {}):
            continue
        if conference not in best or rank < best[conference]["rank"]:
            best[conference] = row
    return best


def cfp_field(entry: dict) -> list[dict]:
    """The projected twelve, in seed order.

    AP rank is a provisional selection proxy, not a claim that the AP selects
    the CFP. The four power-conference champions, best eligible other champion,
    and (when AP top-12) Notre Dame take automatic places. Remaining teams enter
    by ranking. Automatic qualifiers outside the top 12 are seeded at the bottom.
    """
    rows = sorted((r for r in (entry.get("rankings") or []) if r.get("rank")),
                  key=lambda r: r["rank"])
    if len(rows) < CFP_FIELD:
        return []
    champions = projected_champions(rows, entry.get("title_games"))
    auto = [champions[c] for c in CFP_POWER_FOUR if c in champions]
    other = sorted((champions[c] for c in CFP_OTHER_AUTO if c in champions),
                   key=lambda r: r["rank"])
    if other:
        auto.append(other[0])
    notre_dame = next((r for r in rows if str(r.get("team_name") or "").startswith("Notre Dame")
                       and r["rank"] <= 12), None)
    if notre_dame:
        auto.append(notre_dame)
    if len(auto) < 5:
        return []
    taken = {r["team_key"] for r in auto}
    at_large = [r for r in rows if r["team_key"] not in taken][:CFP_FIELD - len(auto)]
    field = sorted(auto + at_large, key=lambda r: r["rank"])
    if len(field) < CFP_FIELD:
        return []
    for seed, row in enumerate(field, 1):
        row["cfp_seed"] = seed
        row["cfp_bid"] = ("Notre Dame" if notre_dame and row["team_key"] == notre_dame["team_key"]
                          else "champion" if row["team_key"] in taken else "at-large")
    return field


def cfp_bracket(entry: dict) -> list[dict]:
    """A 12-team CFP field, selected and seeded the way the format selects and
    seeds one, and labelled a projection throughout.

    This is a projection in the strict sense: no selection committee has met and
    no conference championship has been played, so nothing here is a result.
    Every round says so in its own title, because a bracket screenshotted out of
    context has no other way to carry the caveat.
    """
    field = cfp_field(entry)
    if not field:
        return []
    seed = {row["cfp_seed"]: row for row in field}
    name = lambda n: seed[n]["team_name"]
    return [
        {"round": "CFP First Round — projected: 2026 automatic bids and at-large",
         "matches": [{"home": name(h), "away": name(a), "home_slot": str(h),
                      "away_slot": str(a), "status": "PROJECTED", "score": {}}
                     for h, a in CFP_FIRST_ROUND]},
        {"round": "CFP Quarter-finals — projected, top four seeds on bye",
         "matches": [{"home": name(n), "away": f"Winner {a} v {b}",
                      "home_slot": str(n), "away_slot": f"{a}/{b}",
                      "status": "PROJECTED", "score": {}}
                     for n, (a, b) in CFP_QUARTERS]},
    ]


def _stored(path: pathlib.Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


# This run's football schedule: a pick against another opponent is held back.
DATA_FOOTBALL = pathlib.Path("data_ncaaf.json")


# What the pages read from a result (app-1-core, app-2-views, app-3-panels,
# app-teams, app-lounge, build_static_pages).
RESULT_FIELDS = ("event_id", "sport", "season", "played_on", "kickoff", "home", "away",
                 "home_score", "away_score", "winner", "neutral", "play_metrics")
PUBLISHED = "https://matchdayterminal.com/matchday-cfb-snapshot.js"


def last_published_poll(text: str, const: str) -> dict:
    """The poll already in the snapshot being rewritten, if it is a whole one.

    Used when the stored poll file is missing or unreadable and no read
    replaced it, so a publish never swaps a good poll for an empty one."""
    found = re.search(rf"^  const {const}=(.*);$", text, flags=re.MULTILINE)
    try:
        poll = json.loads(found.group(1)) if found else {}
    except ValueError:
        poll = {}
    kept = poll if ap_poll.is_complete(poll.get("rankings") or []) else {}
    print(f"::warning::No stored poll for {const}; "
          + ("keeping the one already published" if kept else "none has been published either"))
    return kept


def published_results() -> str:
    """The finals already on the site, for a build that cannot open the seal.

    Raises when there are none either: a failed deploy leaves the last good
    site up, and a page with no finals would replace it."""
    print("::warning::engine results could not be opened; keeping the ones already on the site")
    request = urllib.request.Request(PUBLISHED, headers={"User-Agent": "Matchday/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        text = response.read().decode("utf-8")
    found = re.search(r"^  const MATCHDAY_(?:ENGINE|PLATFORM26)_RESULTS=(\[.+\]);$", text, re.MULTILINE)
    if not found or not json.loads(found[1]):
        raise ValueError("no engine results here or on the site")
    return found[1]


# A browser can hold scripts cached before Build 1234B, which ask for these by the
# names used until then. The page reloads itself onto a new build, so this can go
# a week after that build is live.
OLD_NAMES = "  Object.assign(globalThis,{" + ",".join(
    f"MATCHDAY_PLATFORM26_{name}:MATCHDAY_ENGINE_{name}" for name in (
        "GENERATED_AT", "RESULTS", "FIXTURES", "GAME_OF_THE_WEEK", "NCAAM_PROFILES", "TEAM_PROFILES",
        "UPSETS", "BALLOT", "BALLOT_NCAAM", "UPSET", "USER_PICKS", "SCORECARD", "PICKS", "HELD",
        "SPORTS", "EDGE_WARNING")) + "});"


def plain_words(block: str) -> str:
    """The engine's notes cite its own command by name; the site never names the engine."""
    return re.sub(r"`[^`\"]* hoops rate`", "the Matchday model", block)


def build(path: pathlib.Path = SNAPSHOT, ledger: pathlib.Path | None = None) -> str:
    document = engine_handoff.load()
    if not document:
        raise SystemExit("no engine handoff found; nothing regenerated")
    engine_handoff.hold_back(document, _stored(DATA_FOOTBALL).get("matches"))
    if ledger:
        # The next handoff drops these once they kick off; the team pages keep them.
        team_percentages.remember(document.get("picks"), datetime.now(timezone.utc), ledger)

    # Raw box totals are CBBD's data and stay private; the site shows the rates
    # derived from them (team profiles, and `box_rates` on each result).
    blocks = ["  const MATCHDAY_BASKETBALL_BOX_TOTALS={};"]
    # The browser can distinguish a current engine repair layer from the
    # older quota-limited fixture payload. Without this timestamp the header
    # permanently advertised "fallback snapshot" even immediately after a
    # fresh prediction handoff had repaired the slate.
    blocks.append("  const MATCHDAY_ENGINE_GENERATED_AT="
                  + json.dumps(document.get("generated_at") or "",
                               ensure_ascii=False) + ";")
    for sport, const in (("ncaaf", "MATCHDAY_CFB_RANKINGS"),
                         ("ncaam", "MATCHDAY_NCAAM_RANKINGS")):
        entry = engine_handoff.rankings(document, sport)
        rows = _dedupe(_rows(entry), entry)
        payload = {**_meta(entry), "rankings": rows,
                   # The published poll is the first 25 of the same table.
                   "top25": [r for r in rows if (r.get("rank") or 999) <= 25]}
        if sport == "ncaaf":
            raw = entry.get("rankings") or []
            payload["projected_bracket"] = cfp_bracket({**entry, "title_games": title_games(document, raw)})
        blocks.append(f"  const {const}={json.dumps(payload, ensure_ascii=False)};")

    # The official poll and the model power rating are deliberately separate.
    # Refresh the former from the published AP ranks; if the network response
    # is incomplete, ap_poll keeps the last complete 1-25 snapshot.
    # MATCHDAY_POLL_READS=0 publishes the stored polls without a provider call:
    # the three-hourly publish cannot keep next_sources' release-window cache,
    # so reading there would spend the shared CFBD/CBBD month on every run.
    reads = os.environ.get("MATCHDAY_POLL_READS", "1") != "0"
    published = path.read_text(encoding="utf-8")
    poll = ((ap_poll.refresh() if reads else ap_poll.load())
            or last_published_poll(published, "MATCHDAY_CFB_AP_POLL"))
    poll_rows = poll.get("rankings") or []
    rating_entry = engine_handoff.rankings(document, "ncaaf")
    raw_rating_rows = rating_entry.get("rankings") or []
    rating_rows = _dedupe(_rows(rating_entry), rating_entry)
    by_name = {_team_key(r.get("name")): r for r in rating_rows}
    raw_by_name = {_team_key(r.get("team_name")): r for r in raw_rating_rows}
    committee = cfp_poll.refresh() if reads else _stored(cfp_poll.SNAPSHOT)
    selection_rows = committee.get("rankings") or poll_rows
    bracket_rows = []
    for item in selection_rows:
        rated = raw_by_name.get(_team_key(item.get("name")))
        if not rated:
            continue
        bracket_rows.append({**rated, "rank": item["rank"]})
    # The AP publishes only 25 teams, while an automatic qualifier can be
    # unranked. Keep the AP order for its 25, then use model order solely to
    # choose and place otherwise-unranked projected conference champions.
    ap_keys = {r["team_key"] for r in bracket_rows}
    for model_rank, rated in enumerate(sorted(raw_rating_rows,
                                               key=lambda r: r.get("rank") or 9999), 1):
        if rated.get("team_key") not in ap_keys:
            bracket_rows.append({**rated, "rank": 1000 + model_rank})
    bracket = cfp_bracket({"rankings": bracket_rows, "title_games": title_games(document, bracket_rows)}) \
        if len(ap_keys) >= 25 else []
    poll_payload = {**poll, "rankings": []}
    for row in poll_rows:
        rated = by_name.get(_team_key(row.get("name"))) or {}
        poll_payload["rankings"].append({
            **row,
            "pos": row["rank"],
            # The AP publishes each ranked team's record alongside the rank,
            # and that is the record belonging to this table. The model
            # ranking's copy is frozen at the moment its own poll was
            # published, so the week's results are missing from it: on
            # 23 September six ranked teams read a game short, with LSU shown
            # at 2-0 after losing. Fall back to the model's only when the AP
            # sends none.
            "record": row.get("record") or rated.get("record") or "—",
            "rating": rated.get("rating"),
            "external_rank": rated.get("rank"),
            "code": "",
        })
    blocks.append("  const MATCHDAY_CFB_AP_POLL="
                  + json.dumps(poll_payload, ensure_ascii=False) + ";")
    committee_payload = {**committee, "rankings": [
        {**r, "pos": r["rank"], "code": ""} for r in committee.get("rankings", [])]}
    blocks.append("  const MATCHDAY_CFB_CFP_POLL=" + json.dumps(committee_payload, ensure_ascii=False) + ";")
    blocks.append("  const MATCHDAY_CFB_BRACKET_SOURCE=" + json.dumps("CFP committee rankings" if committee else "AP Poll") + ";")
    blocks.append("  const MATCHDAY_CFB_AP_BRACKET="
                  + json.dumps(bracket, ensure_ascii=False) + ";")

    # The basketball AP poll, kept apart from the model's basketball rating in
    # the same way. It carries its own season and period ("2025-26", "Final
    # poll") because out of season the latest poll belongs to last season.
    ncaam_poll = ((ap_poll.refresh(ap_poll.NCAAM_SNAPSHOT,
                                   fetch_rankings=ap_poll._download_ncaam_rankings,
                                   sport="ncaam") if reads else ap_poll.load(ap_poll.NCAAM_SNAPSHOT))
                  or last_published_poll(published, "MATCHDAY_NCAAM_AP_POLL"))
    print(f"basketball AP poll: {ncaam_poll.get('period')} published {ncaam_poll.get('published_on')}")
    ncaam_entry = engine_handoff.rankings(document, "ncaam")
    ncaam_by_name = {_team_key(r.get("name")): r
                     for r in _dedupe(_rows(ncaam_entry), ncaam_entry)}
    ncaam_payload = {**ncaam_poll, "rankings": []}
    for row in ncaam_poll.get("rankings") or []:
        rated = ncaam_by_name.get(_team_key(row.get("name"))) or {}
        ncaam_payload["rankings"].append({
            **row, "pos": row["rank"],
            "record": row.get("record") or "—",
            "rating": rated.get("rating"),
            "external_rank": rated.get("rank"),
            "code": "",
        })
    blocks.append("  const MATCHDAY_NCAAM_AP_POLL="
                  + json.dumps(ncaam_payload, ensure_ascii=False) + ";")

    results = [r for r in (document.get("results") or [])
               if r.get("home") and r.get("away")
               and r.get("home_score") is not None and r.get("away_score") is not None]
    # Only the site build carries the finals: the committed copy of this file is
    # in a public repository, where a list of every game is the dataset the
    # providers' terms forbid (sealed_results.py). The site gets the fields its
    # pages read and nothing else.
    if os.environ.get("MATCHDAY_SITE_BUILD") == "1":
        blocks.append("  const MATCHDAY_ENGINE_RESULTS=" + (
            json.dumps([{k: r[k] for k in RESULT_FIELDS if r.get(k) is not None} for r in results],
                       ensure_ascii=False, separators=(",", ":")) if results else published_results()) + ";")
    else:
        blocks.append("  const MATCHDAY_ENGINE_RESULTS=[];")

    # The editorial underdog call and the owner's own picks. Both ship whole --
    # the upset carries a caveat that must be rendered verbatim, and the picks
    # carry their own exclusions and a reportability flag that decide how the
    # record may be described.
    fixtures = [f for f in (document.get("fixtures") or [])
                if f.get("home") and f.get("away") and f.get("kickoff")]
    blocks.append("  const MATCHDAY_ENGINE_FIXTURES="
                  + json.dumps(fixtures, ensure_ascii=False) + ";")

    # The marquee game. Distinct from the upset: that one is the model's most
    # contrarian call and carries the inverted-sign warning, this one is simply
    # the best matchup on the board and is not selected on the market at all.
    # Roster talent tiers (derived labels only; see roster_talent.py). Empty
    # when no tiers are stored, and the roster card then says so.
    talent = roster_talent.load()
    blocks.append("  const MATCHDAY_ROSTER_TIERS="
                  + json.dumps({k: talent.get(k) for k in ("season", "composite_season", "source", "tiers")},
                               ensure_ascii=False) + ";")
    blocks.append("  const MATCHDAY_ENGINE_GAME_OF_THE_WEEK="
                  + json.dumps(document.get("game_of_the_week") or {},
                               ensure_ascii=False) + ";")

    # This season's per-team offense and defense from the engine's own
    # play-by-play. The expanded view's profile used a previous-season CFBD file
    # that never refreshed; these move every week with the ratings.
    # The basketball counterpart: four factors both ways, plus the adjusted
    # ratings the game picks read.
    blocks.append("  const MATCHDAY_ENGINE_NCAAM_PROFILES="
                  + json.dumps((document.get("team_profiles") or {}).get("ncaam") or {},
                               ensure_ascii=False) + ";")
    blocks.append("  const MATCHDAY_ENGINE_TEAM_PROFILES="
                  + json.dumps((document.get("team_profiles") or {}).get("ncaaf") or {},
                               ensure_ascii=False) + ";")

    # The season's biggest upsets, judged against the closing price, for the
    # board card that used to list the most recent finals.
    blocks.append("  const MATCHDAY_ENGINE_UPSETS="
                  + json.dumps((document.get("upsets") or {}).get("ncaaf") or {},
                               ensure_ascii=False) + ";")

    # The owner's own Top 25 ballot, with each team's résumé frozen on the day
    # it was cast. Kept apart from the power rating on purpose: that table is
    # the model's, this one is a person's judgement. {} until the first ballot.
    blocks.append("  const MATCHDAY_ENGINE_BALLOT="
                  + json.dumps((document.get("ballots") or {}).get("ncaaf") or {},
                               ensure_ascii=False) + ";")
    # The basketball ballot, cast from its own desktop button. {} until the
    # first one, so the basketball Rankings tab shows no ballot rather than
    # the football one.
    blocks.append("  const MATCHDAY_ENGINE_BALLOT_NCAAM="
                  + json.dumps((document.get("ballots") or {}).get("ncaam") or {},
                               ensure_ascii=False) + ";")

    blocks.append("  const MATCHDAY_ENGINE_UPSET="
                  + json.dumps(document.get("upset_of_the_week") or {}, ensure_ascii=False) + ";")
    blocks.append("  const MATCHDAY_ENGINE_USER_PICKS="
                  + json.dumps(document.get("user_picks") or {}, ensure_ascii=False) + ";")

    # The engine's graded record. The block this replaces was eight games typed
    # into the snapshot by hand on the day the site went college-only, sitting
    # outside the generated region so nothing ever refreshed it -- it still
    # described the 29 August slate weeks later. Generated now, so it moves.
    blocks.append("  const MATCHDAY_ENGINE_SCORECARD="
                  + json.dumps(document.get("scorecard") or {},
                               ensure_ascii=False) + ";")

    # Did the market come around: price movement after each graded forecast,
    # from the committed market ledger. Graded games only; {} on any failure.
    blocks.append("  const MATCHDAY_LINE_MOVEMENT="
                  + json.dumps(line_movement.build(document), ensure_ascii=False) + ";")

    picks = [p for p in (document.get("picks") or [])
             if str(p.get("basis") or "") == engine_handoff.LIVE_BASIS
             and not p.get("official_pick")]
    blocks.append("  const MATCHDAY_ENGINE_PICKS="
                  + json.dumps(picks, ensure_ascii=False) + ";")
    # Picks that contradicted themselves or the schedule; picks_check.py reports them.
    blocks.append("  const MATCHDAY_ENGINE_HELD="
                  + json.dumps(document.get("held") or [], ensure_ascii=False) + ";")

    # Which sports the engine actually covers. The expanded view needs it to
    # tell "the engine has not priced this fixture" apart from "this sport has
    # no engine read at all, so Matchday's own forecast is the model read".
    blocks.append("  const MATCHDAY_ENGINE_SPORTS="
                  + json.dumps(document.get("sports") or [],
                               ensure_ascii=False) + ";")

    # The gap caveat lives on the document, not on each pick, so a baked pick
    # arrives without it -- `_display_block` only copies it onto picks the fetch
    # attaches. The expanded view renders the gap either way, so the warning
    # that must travel with it is baked once here rather than retyped in JS.
    blocks.append("  const MATCHDAY_ENGINE_EDGE_WARNING="
                  + json.dumps(document.get("edge_warning") or "",
                               ensure_ascii=False) + ";")

    blocks = [plain_words(block) for block in blocks]
    blocks.append(OLD_NAMES)

    text = path.read_text(encoding="utf-8")
    start, stop = text.index(BEGIN), text.index(END)
    generated = BEGIN + "\n" + "\n".join(blocks) + "\n"
    path.write_text(text[:start] + generated + text[stop:], encoding="utf-8", newline="\n")
    return f"regenerated {sum(len(b) for b in blocks)} bytes of rankings"


def build_scorecard(path: pathlib.Path = SNAPSHOT) -> str:
    """Update only graded cards; daily publication needs no AP/CFP fetch."""
    document = engine_handoff.load()
    if not document or not document.get('scorecard'):
        raise ValueError('No engine scorecard; snapshot left unchanged')
    text = path.read_text(encoding='utf-8')
    replacement = '  const MATCHDAY_ENGINE_SCORECARD=' + json.dumps(document['scorecard'], ensure_ascii=False) + ';'
    updated, count = re.subn(r'^  const MATCHDAY_ENGINE_SCORECARD=.*;$', lambda _: replacement, text, flags=re.MULTILINE)
    if count != 1:
        raise ValueError('Expected exactly one generated scorecard block')
    path.write_text(updated, encoding='utf-8', newline='\n')
    return 'regenerated engine scorecard only'


if __name__ == "__main__":
    # A ship runs this between writing the handoff and committing it.
    if os.environ.get("MATCHDAY_SITE_BUILD") != "1":
        # The old name too: that is the file the PC's ship commits.
        for name in (engine_handoff.DEFAULT_HANDOFF_PATH, engine_handoff.OLD_HANDOFF_PATH):
            if os.path.exists(name) and sealed_results.seal_file(pathlib.Path(name)):
                print("engine handoff made ready for the public repository:", name)
    print(build_scorecard() if '--scorecard-only' in sys.argv else build(ledger=team_percentages.LEDGER))
    sys.exit(0)
