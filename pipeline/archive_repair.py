"""One-off, logged repairs to rows the archive already holds (Build 1112T).

The archive's rule is that a settled score is never rewritten, and nothing
here touches a score. Two defects in rows written by the handoff backfill are
repaired, each change appended to `archive/corrections.jsonl` with the row's
before and after so it can be audited or reversed:

* `names` -- football rows seeded from the handoff on 2026-10-21 had an FCS
  opponent cut down to an FBS school sharing its first word ("Texas" for Texas
  Southern, "Utah" for Utah Tech). Each row's names are recomputed from the
  handoff that seeded it with the corrected `archive_backfill.handoff_name_map`.
  Only `home_name` / `away_name` change, and only when the handoff result for
  that event id has the same final score as the row.
* `foreign-ids` -- basketball rows written under LegacyFeed event ids (the handoff's)
  in a season the pipeline archives under CBBD ids. A row whose game CBBD
  already holds is removed; a row that is the only record of its game is
  relabelled `legacyfeed` and kept as a provisional placeholder until CBBD's copy is
  archived (`game_archive.retire_provisional`).
* `restore` -- re-adds, as provisional rows, the 215 games Build 1112T removed
  with no CBBD copy, read back from their own `corrections.jsonl` entries.
* `twins` -- second copies of one game (Build 1203M): neutral-site games
  listed with home and away reversed, provider copies a point apart on the
  score, and owner listings known to be wrong (`WRONG_LISTINGS`).

Both are idempotent: a second run finds nothing to change.

Usage:
    python archive_repair.py names --handoff engine_picks.json --handoff old.json
    python archive_repair.py foreign-ids --handoff engine_picks.json
    python archive_repair.py restore
    python archive_repair.py twins
"""

from __future__ import annotations

import argparse
import datetime as _dt
import json
from pathlib import Path
from typing import Any, Iterable, Sequence

import archive_backfill
import game_archive



def _results(documents: Iterable[dict[str, Any]], comp: str) -> dict[str, dict[str, Any]]:
    """Handoff results for `comp` by event id; an earlier document wins a tie."""
    found: dict[str, dict[str, Any]] = {}
    for document in documents:
        for result in document.get("results") or []:
            if str(result.get("competition") or "").upper() == comp and result.get("event_id"):
                found.setdefault(str(result["event_id"]), result)
    return found


def _log(entries: list[dict[str, Any]]) -> None:
    game_archive.record_corrections(entries)


def _now() -> str:
    return _dt.datetime.now(_dt.timezone.utc).isoformat(timespec="seconds")


def _score_matches(row: dict[str, Any], result: dict[str, Any]) -> bool:
    try:
        return (int(float(row["home_score"])) == int(float(result["home_score"]))
                and int(float(row["away_score"])) == int(float(result["away_score"])))
    except (KeyError, TypeError, ValueError):
        return False


def correct_names(documents: Sequence[dict[str, Any]], comp: str = "NCAAF",
                  shorts: Sequence[str] | None = None) -> dict[str, int]:
    """Recompute handoff-seeded team names; never touch a score."""
    results = _results(documents, comp)
    if not results:
        return {"checked": 0, "corrected": 0, "skipped": 0}
    shorts = list(shorts if shorts is not None else archive_backfill._short_names(comp))
    names = archive_backfill.handoff_name_map(
        (result.get(side) for result in results.values() for side in ("home", "away")), shorts)
    prefix = f"{comp.lower()}-"
    stamp = _now()
    log: list[dict[str, Any]] = []
    checked = corrected = skipped = 0
    comp_dir = game_archive.GAMES_DIR / comp.lower()
    for partition in sorted(comp_dir.glob("*.csv")) if comp_dir.exists() else []:
        rows = game_archive.read_partition(partition)
        changed = False
        for row in rows:
            game_id = str(row.get("game_id") or "")
            # Only rows the handoff wrote: its label, and an id it carries.
            if row.get("source") != comp.lower() or not game_id.startswith(prefix):
                continue
            result = results.get(game_id[len(prefix):])
            if result is None:
                continue
            checked += 1
            if not _score_matches(row, result):
                skipped += 1
                log.append({"at": stamp, "kind": "name_correction_skipped", "game_id": game_id,
                            "reason": "handoff final score differs from the archived one",
                            "row": dict(row), "handoff": {k: result.get(k) for k in
                                                          ("home", "away", "home_score", "away_score")}})
                continue
            after = {side: names.get(str(result.get(side) or ""), str(result.get(side) or ""))
                     for side in ("home", "away")}
            before = {"home": row.get("home_name"), "away": row.get("away_name")}
            if before == after:
                continue
            log.append({"at": stamp, "kind": "team_name_correction", "game_id": game_id,
                        "partition": partition.as_posix(), "before": before, "after": after,
                        "handoff": {"home": result.get("home"), "away": result.get("away")},
                        "score": [row.get("home_score"), row.get("away_score")],
                        "reason": "handoff backfill matched an FCS team to an FBS school sharing "
                                  "its first word; score unchanged"})
            row["home_name"], row["away_name"] = after["home"], after["away"]
            corrected += 1
            changed = True
        if changed:
            game_archive._write_partition(partition, game_archive.GAME_FIELDS, rows)
    _log(log)
    return {"checked": checked, "corrected": corrected, "skipped": skipped}


# The label a handoff (LegacyFeed-id) basketball row carries once it is known to be
# one. "ncaam" was the label it was written under, and that label aliases to
# CBBD, which is what hid it from overlap resolution.
PROVISIONAL_LABEL = "legacyfeed"


def remove_foreign_ids(documents: Sequence[dict[str, Any]], comp: str = "NCAAM",
                       label: str = "ncaam") -> dict[str, int]:
    """Remove LegacyFeed-id copies of games the pipeline already holds under its own id.

    Only a row with a pipeline twin is removed. A row that is the only record
    of its game is kept and relabelled `legacyfeed`, which makes it a provisional
    placeholder that `game_archive.upsert_games` retires once CBBD's copy
    lands. Build 1112T removed those too, on the expectation that CBBD would
    re-record them, and basketball Results lost 215 finals in the meantime.
    """
    foreign = {f"{comp.lower()}-{event_id}" for event_id in _results(documents, comp)}
    stamp = _now()
    log: list[dict[str, Any]] = []
    removed = kept_alone = 0
    comp_dir = game_archive.GAMES_DIR / comp.lower()
    for partition in sorted(comp_dir.glob("*.csv")) if comp_dir.exists() else []:
        rows = game_archive.read_partition(partition)
        doomed = [row for row in rows if row.get("source") == label and row.get("game_id") in foreign]
        if not doomed:
            continue
        twin_of: dict[str, str] = {}
        for one, two in game_archive.cross_id_duplicates(rows):
            for mine, theirs in ((one, two), (two, one)):
                if mine.get("game_id") in foreign and theirs.get("game_id") not in foreign:
                    twin_of.setdefault(str(mine["game_id"]), str(theirs["game_id"]))
        keep = []
        for row in rows:
            if row not in doomed:
                keep.append(row)
            elif row["game_id"] in twin_of:
                log.append({"at": stamp, "kind": "foreign_id_row_removed", "game_id": row["game_id"],
                            "partition": partition.as_posix(), "row": dict(row),
                            "pipeline_twin": twin_of[row["game_id"]],
                            "reason": "LegacyFeed-id copy of a game archived under its CBBD id "
                                      "(one provider per competition-season)"})
                removed += 1
            else:
                log.append({"at": stamp, "kind": "provisional_relabel", "game_id": row["game_id"],
                            "partition": partition.as_posix(), "before": row.get("source"),
                            "after": PROVISIONAL_LABEL,
                            "reason": "only record of this game; kept as a provisional row until "
                                      "CBBD's copy is archived. Label only, row otherwise unchanged"})
                keep.append(dict(row, source=PROVISIONAL_LABEL))
                kept_alone += 1
        game_archive._write_partition(partition, game_archive.GAME_FIELDS, keep)
    _log(log)
    return {"removed": removed, "kept_without_twin": kept_alone}


def restore_removed(log_path: Path | None = None) -> dict[str, int]:
    """Re-add rows Build 1112T removed although no pipeline copy existed.

    Read back from their own log entries, unchanged except for the
    provisional label. `upsert_games` retires any whose CBBD copy has since
    arrived, so this never re-creates a duplicate.
    """
    path = log_path or Path(game_archive.ARCHIVE_ROOT) / game_archive.CORRECTIONS_NAME
    entries = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    present = {str(row["game_id"]) for row in game_archive.load_games()}
    rows = [dict(entry["row"], source=PROVISIONAL_LABEL) for entry in entries
            if entry.get("kind") == "foreign_id_row_removed" and entry.get("pipeline_twin") is None
            and str(entry["game_id"]) not in present]
    if not rows:
        return {"restored": 0}
    before = {str(row["game_id"]) for row in game_archive.load_games()}
    game_archive.upsert_games(rows)
    after = {str(row["game_id"]) for row in game_archive.load_games()}
    restored = sorted((after - before) & {str(row["game_id"]) for row in rows})
    _log([{"at": _now(), "kind": "provisional_row_restored", "game_id": game_id,
           "reason": "removed in Build 1112T with no CBBD copy; restored as a provisional row "
                     "(Build 1112U)"} for game_id in restored])
    return {"restored": len(restored), "offered": len(rows)}


def _load(paths: Sequence[str]) -> list[dict[str, Any]]:
    documents = []
    for path in paths:
        with open(path, encoding="utf-8") as handle:
            documents.append(archive_backfill.sealed_results.unseal(json.load(handle)))
    return documents


# One game, two providers, scores a point or two apart (a late stat correction
# one of them never took). Kickoffs must agree to the minute and both teams
# match the same way round, so two different games cannot meet this.
SCORE_DISAGREEMENT_POINTS = 2

# Listings the season's own provider got wrong, each with the evidence. The
# rules above cannot judge these: both rows come from the owner.
WRONG_LISTINGS: dict[str, str] = {
    "ncaam-372907": (
        "CBBD listed Loyola Chicago at Seattle U, Redhawk Center, 2026-11-23T05:00Z, with the same 63-76 "
        "final as its ncaam-378701, Seattle U v Loyola Chicago at Acrisure Arena, 2026-11-24T02:30Z. "
        "the engine's results have Seattle U playing UC San Diego (02:45Z) and Loyola Chicago playing San Jose "
        "State (04:59Z) that night, and this game on Nov 24 at a neutral site: one game, listed twice."),
}

# Team names a provider got wrong, with the evidence: (side, was, now, why).
# Only the name changes; the score is never touched.
NAME_FIXES: dict[str, tuple[str, str, str, str]] = {
    "ncaam-401925662": (
        "away_name", "Georgia", "Georgia College",
        "LegacyFeed's 'Georgia' at Alabama State, 2026-11-10T00:00Z. Georgia played Florida Gulf Coast at "
        "Stegeman Coliseum at that minute (ncaam-372740), and CBBD listed this game, at Alabama State's "
        "Dunn-Oliver Acadome, as Alabama State v Georgia College (its 0-0 placeholder ncaam-374807)."),
}


def retire_twins(comp: str = "NCAAM", wrong: dict[str, str] | None = None,
                 names: dict[str, tuple[str, str, str, str]] | None = None) -> dict[str, int]:
    """Remove second copies of one game, keeping the season owner's row.

    * reversed -- a neutral-site game the providers list with home and away
      the other way round; `game_archive.cross_id_duplicates` now sees these,
      and `retire_provisional` retires the non-owner copy as it does for any twin.
    * score disagreement -- a non-owner copy at the same minute, its score
      within SCORE_DISAGREEMENT_POINTS, with both teams matching the same way
      round or one named identically (LegacyFeed cut LSU's opponent to "LSU"). The owner's
      score stands (a settled score is never rewritten); both are logged.
    * wrong listing -- an owner row in WRONG_LISTINGS, removed with its evidence.
    * name fix -- a team name in NAME_FIXES, corrected only while it still
      reads as the wrong name; the score is untouched.
    * scoreless placeholder -- a college "final" of 0-0, which overtime makes
      impossible. `normalize_match` has refused these since CBBD was caught
      reporting unplayed games that way; two were archived before it did.
      Removing one leaves the game's real score free to arrive.

    Every removed row is written whole to corrections.jsonl. Idempotent.
    """
    wrong = WRONG_LISTINGS if wrong is None else wrong
    names = NAME_FIXES if names is None else names
    stamp = _now()
    log: list[dict[str, Any]] = []
    counts = {"reversed": 0, "score_disagreement": 0, "wrong_listing": 0, "scoreless_placeholder": 0,
              "name_fix": 0}
    comp_dir = game_archive.GAMES_DIR / comp.lower()
    for partition in sorted(comp_dir.glob("*.csv")) if comp_dir.exists() else []:
        rows = game_archive.read_partition(partition)
        kept, corrections = game_archive.retire_provisional(rows)
        for entry in corrections:
            entry.update(partition=partition.as_posix(),
                         reason=entry["reason"] + "; listed with home and away reversed (neutral site)")
        counts["reversed"] += len(corrections)
        log.extend(corrections)

        providers = {game_archive.canonical_source(row.get("source")) for row in kept}
        owner = min(providers, key=lambda name: (game_archive.source_precedence(name), name)) if providers else ""
        owned = [row for row in kept if game_archive.canonical_source(row.get("source")) == owner]
        # "2026-11-04T00:00:00Z" and "2026-11-04T00:00Z" are one minute.
        minute = lambda row: str(row.get("date_utc") or "")[:16]
        drop: dict[str, dict[str, Any]] = {}
        for row in kept:
            if game_archive.canonical_source(row.get("source")) == owner:
                continue
            for twin in owned:
                try:
                    gap = max(abs(int(row["home_score"]) - int(twin["home_score"])),
                              abs(int(row["away_score"]) - int(twin["away_score"])))
                except (KeyError, TypeError, ValueError):
                    continue
                exact = lambda side: (game_archive._name_tokens(row.get(side)) == game_archive._name_tokens(twin.get(side)))
                # Both teams, or one named identically: at one minute no team
                # plays two games (LegacyFeed cut LSU's opponent to "LSU").
                if (minute(row) == minute(twin) and 0 < gap <= SCORE_DISAGREEMENT_POINTS
                        and ((game_archive._same_team(row.get("home_name"), twin.get("home_name"))
                              and game_archive._same_team(row.get("away_name"), twin.get("away_name")))
                             or exact("home_name") or exact("away_name"))):
                    drop[str(row["game_id"])] = {
                        "at": stamp, "kind": "provisional_row_retired", "game_id": str(row["game_id"]),
                        "partition": partition.as_posix(), "row": dict(row), "owner_copy": str(twin["game_id"]),
                        "owner_score": [twin["home_score"], twin["away_score"]],
                        "reason": f"same game as the {owner} row; the providers disagree on the score by "
                                  f"{gap}, and the owner's settled score stands"}
                    counts["score_disagreement"] += 1
                    break
        for row in kept:
            if str(row["game_id"]) in wrong:
                drop[str(row["game_id"])] = {
                    "at": stamp, "kind": "wrong_listing_removed", "game_id": str(row["game_id"]),
                    "partition": partition.as_posix(), "row": dict(row), "reason": wrong[str(row["game_id"])]}
                counts["wrong_listing"] += 1
            elif (comp.upper() in game_archive.SCORELESS_IMPOSSIBLE
                  and str(row.get("home_score")) == "0" and str(row.get("away_score")) == "0"):
                drop[str(row["game_id"])] = {
                    "at": stamp, "kind": "scoreless_placeholder_removed", "game_id": str(row["game_id"]),
                    "partition": partition.as_posix(), "row": dict(row),
                    "reason": "a 0-0 final cannot happen in college basketball or football; a placeholder "
                              "for a game whose score was never reported, archived before normalize_match "
                              "refused them"}
                counts["scoreless_placeholder"] += 1
        renamed = False
        for row in kept:
            fix = names.get(str(row["game_id"]))
            if fix and str(row["game_id"]) not in drop and row.get(fix[0]) == fix[1]:
                before = {"home": row.get("home_name"), "away": row.get("away_name")}
                row[fix[0]] = fix[2]
                log.append({"at": stamp, "kind": "team_name_correction", "game_id": str(row["game_id"]),
                            "partition": partition.as_posix(), "before": before,
                            "after": {"home": row.get("home_name"), "away": row.get("away_name")},
                            "score": [row.get("home_score"), row.get("away_score")], "reason": fix[3]})
                counts["name_fix"] += 1
                renamed = True
        log.extend(drop.values())
        if corrections or drop or renamed:
            game_archive._write_partition(partition, game_archive.GAME_FIELDS,
                                          [row for row in kept if str(row["game_id"]) not in drop])
    _log(log)
    return counts


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("repair", choices=("names", "foreign-ids", "restore", "twins"))
    parser.add_argument("--handoff", action="append", default=[],
                        help="a handoff document; repeatable, earliest first")
    args = parser.parse_args(argv)
    if args.repair not in ("restore", "twins") and not args.handoff:
        parser.error("--handoff is required for this repair")
    documents = _load(args.handoff)
    if args.repair == "names":
        result = correct_names(documents)
    elif args.repair == "foreign-ids":
        result = remove_foreign_ids(documents)
    elif args.repair == "twins":
        result = retire_twins()
    else:
        result = restore_removed()
    print(json.dumps(result))
    report = game_archive.validate()
    for problem in report["problems"]:
        print(f"::error::{problem}")
    return 1 if report["problems"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
