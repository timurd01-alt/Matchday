"""Expose current-season final scores already held in Matchday's game archive."""
import csv
import datetime as dt
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent


def build(output=ROOT, root=ROOT, today=None):
    today = today or dt.date.today()
    year = today.year if today.month >= 7 else today.year - 1
    season = f'{year}-{str(year+1)[-2:]}'
    result = {}
    for comp in ('ncaaf', 'ncaam'):
        games = []
        source = root / 'archive/games' / comp / (season+'.csv')
        if source.exists():
            with source.open(encoding='utf-8', newline='') as handle:
                for row in csv.DictReader(handle):
                    if row['status'] != 'FINISHED':
                        continue
                    try:
                        home, away = int(row['home_score']), int(row['away_score'])
                    except (ValueError, TypeError):
                        continue
                    games.append(dict(id=row['game_id'], kickoff=row['date_utc'], status='FINISHED', home={'name':row['home_name']}, away={'name':row['away_name']}, score={'home':home,'away':away}))
        # LegacyBoard game ids (ids only) so a final's match window can show its
        # box score; see live_ids.py. Absent cache, the rows go out as before.
        try:
            import live_ids
            cache_file = root / 'ncaa_ids_cache.json'
            if cache_file.exists():
                live_ids.apply_cached(games, comp, live_ids.load_cache(cache_file))
        except Exception:
            pass
        result[comp] = games
    Path(output).mkdir(parents=True, exist_ok=True)
    # The same finals as plain JSON for the Pick 'Em server, which cannot read
    # a script: data_<comp>.json holds only the current slate, so a pick whose
    # game rolled off it before its owner synced was never graded (2026-11-15).
    (Path(output) / 'team-form-history.json').write_text(json.dumps(result, separators=(',',':'), ensure_ascii=True), encoding='utf-8', newline='\n')
    (Path(output) / 'team-form-history.js').write_text('/* Generated from Matchday game archive. */\nwindow.MATCHDAY_TEAM_FORM = '+json.dumps(result, separators=(',',':'), ensure_ascii=True)+';\n', encoding='utf-8', newline='\n')
    return result


if __name__ == '__main__':
    build(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT)
