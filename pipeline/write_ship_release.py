"""Append a release entry for a changed engine shipment; never edit past notes."""
from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess
from build_updates import load_entries

LEFT_OUT = {'ncaaf': 'Football games against FCS teams', 'ncaam': 'Basketball games against teams outside Division I'}


def _cards(document):
    return ((document or {}).get('scorecard') or {}).get('sports') or {}


def _record(card):
    r = card['record']
    return (f"{r['wins']}\u2013{r['losses']} ({r['hit_rate_pct']}% right, "
            f"{r['expected_hit_rate_pct']}% expected)")


def record_rule_notes(old, new):
    """One line a sport, the first time its record leaves the lower-division
    games out: the record before and after and how the model did on those games,
    every number read from the two published files. Empty ever after."""
    notes = []
    for sport, says in LEFT_OUT.items():
        before, after = _cards(old).get(sport) or {}, _cards(new).get(sport) or {}
        key, out = 'lower_division_games_not_counted', after.get('excluded') or {}
        if (after.get('totals') or {}).get(key) is None or (before.get('totals') or {}).get(key) is not None \
                or not (before.get('record') or {}).get('picks') or not (after.get('record') or {}).get('picks') \
                or not out.get('graded'):
            continue
        notes.append(f"{says} no longer count in the record. It read {_record(before)} and now reads {_record(after)}, "
                     f"with the finals added since. The model went {out['wins']}\u2013{out['losses']} on all the games "
                     "left out this season.")
    return notes


def _handoffs():
    """(the published handoff, this shipment's); None where one cannot be read."""
    found = []
    for name in ('engine_picks.json', 'platform26_picks.json'):
        try:
            new = json.loads(Path(name).read_text(encoding='utf-8-sig'))
            old = subprocess.run(['git', 'show', 'HEAD:' + name], capture_output=True, check=True).stdout
            found.append((json.loads(old.decode('utf-8-sig')), new))
        except (OSError, ValueError, subprocess.CalledProcessError):
            continue
    # The PC's older name can sit beside the new one: the file that changed ships.
    return next((pair for pair in found if pair[0] != pair[1]), (None, None))


def main():
    entries = load_entries()
    rank = max(entry['rank'] for entry in entries) + 1
    build = datetime.now(timezone.utc).strftime('%m%d') + 'S' + str(rank)
    entry = {'rank': rank, 'date': 'Build ' + build, 'tag': 'Data',
             'title': 'Engine publication refreshed',
             'items': ['Refreshed the engine publication. Market comparisons use the probabilities frozen before the game; missing historical prices remain unavailable.']}
    notes = record_rule_notes(*_handoffs())
    if notes:
        entry['title'] = 'The record now leaves out games against lower-division teams'
        entry['items'] = notes + entry['items']
    with (Path('updates') / (build + '.json')).open('x', encoding='utf-8', newline='\n') as handle:
        handle.write(json.dumps(entry, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
