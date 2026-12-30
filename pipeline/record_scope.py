"""Say which games the record leaves out only once the record leaves them out.

The site states a rule: football games against FCS teams and basketball games
against teams outside Division I are not graded. Until the engine's export of
2026-12-30 some were, and the pages said so (Build 1234C). The source files
carry the rule. A deploy runs this last over the built site, and while the
published record does not follow the rule it puts the earlier, true sentence
back. The words and the numbers change in the same deploy, whichever
repository is released first.

The app's own lines ask the data themselves (`leftOutOfRecord` in
app-3-panels.js); this is for pages with no data of their own.

    python pipeline/record_scope.py _site
"""
from __future__ import annotations

import json
from pathlib import Path
import sys

SNAPSHOT = "matchday-cfb-snapshot.js"
# (the sports it speaks for, the rule, what is true until the record follows it)
SENTENCES = [
    (("ncaaf", "ncaam"),
     "Football games against FCS teams and basketball games against teams outside Division I are left out of the "
     "record. The Scorecard says how many there are and how Matchday did on them, misses included.",
     "The record includes some football games against FCS teams and many basketball games against teams outside "
     "Division I. Those are usually easy wins, so read the hit rate beside the rate the model expected."),
    (("ncaaf",),
     "The football division below FBS. Games against FCS opponents are not graded.",
     "The football division below FBS. Some games against FCS opponents are graded; they are usually easy wins."),
]


def follows(scorecard: dict | None, sport: str) -> bool:
    """Does this sport's published record say it leaves these games out?"""
    card = ((scorecard or {}).get("sports") or {}).get(sport) or {}
    return ((card.get("totals") or {}).get("lower_division_games_not_counted") is not None
            and isinstance(card.get("excluded"), dict))


def words(text: str, scorecard: dict | None) -> str:
    for sports, rule, until_then in SENTENCES:
        if not all(follows(scorecard, sport) for sport in sports):
            text = text.replace(rule, until_then)
    return text


def published_scorecard(site: Path) -> dict | None:
    for line in (site / SNAPSHOT).read_text(encoding="utf-8").splitlines():
        head, sep, body = line.partition("MATCHDAY_ENGINE_SCORECARD=")
        if sep and head.strip() == "const":
            return json.JSONDecoder().raw_decode(body)[0]
    return None


def apply(site: Path) -> list[str]:
    """Rewrite the built pages in place; returns the ones changed."""
    scorecard, changed = published_scorecard(site), []
    pages = [site / "legal.html", site / "qa.html", site / "app-learn.js", *sorted((site / "learn").rglob("*.html"))]
    for page in pages:
        if not page.is_file():
            continue
        before = page.read_text(encoding="utf-8")
        after = words(before, scorecard)
        if after != before:
            page.write_text(after, encoding="utf-8", newline="\n")
            changed.append(page.relative_to(site).as_posix())
    return changed


if __name__ == "__main__":
    done = apply(Path(sys.argv[1] if len(sys.argv) > 1 else "_site"))
    print("record scope: " + (f"not in the data yet; earlier wording kept in {', '.join(done)}" if done
                              else "pages match the record"))
