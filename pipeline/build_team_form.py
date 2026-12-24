"""Expose current-season final scores already held in Matchday's game archive.

One script, team-form-history.js: the finals packed as numbers for the site's
own pages, which unpack them in the browser. There is deliberately no JSON copy
(removed in Build 1227G): a clean public file of every game is the "standalone
dataset" CFBD's and CBBD's terms forbid. The Pick 'Em server reads this script
through api/_finals.js.
"""
import csv
import datetime as dt
import json
from pathlib import Path
import re
import sys
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
NAME = 'team-form-history.js'
UTC = dt.timezone.utc
# Rebuilds the shape the pages read. api/_finals.js unpacks the same rows.
UNPACK = """(function(d){var o={};Object.keys(d).forEach(function(c){var t=d[c].t;o[c]=d[c].g.map(function(g){
return {id:typeof g[0]==='number'?c+'-'+g[0]:g[0],kickoff:typeof g[1]==='number'?new Date(g[1]*6e4).toISOString().replace('.000',''):g[1],status:'FINISHED',home:{name:t[g[2]]},away:{name:t[g[3]]},score:{home:g[4],away:g[5]}}})});window.MATCHDAY_TEAM_FORM=o})(window.MATCHDAY_FINALS);
"""


def season_games(root=ROOT, today=None):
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
                    games.append((row['game_id'], row['date_utc'], row['home_name'], row['away_name'], home, away))
        result[comp] = games
    return result


def _kickoff(value):
    """Minutes since 1970 when that says the same thing, else the text itself."""
    try:
        when = dt.datetime.strptime(value, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=UTC)
    except ValueError:
        return value
    return int(when.timestamp()) // 60 if when.second == 0 else value


def pack(games):
    packed = {}
    for comp, rows in games.items():
        teams = sorted({name for row in rows for name in row[2:4]})
        at = {name: i for i, name in enumerate(teams)}
        number = re.compile(re.escape(comp) + r'-([1-9]\d{0,14})')
        packed[comp] = {'t': teams, 'g': [
            [int(m[1]) if (m := number.fullmatch(gid)) else gid, _kickoff(when), at[home], at[away], hs, as_]
            for gid, when, home, away, hs, as_ in rows]}
    return packed


def build(output=ROOT, root=ROOT, today=None):
    games = season_games(root, today)
    Path(output).mkdir(parents=True, exist_ok=True)
    (Path(output) / NAME).write_text(
        "/* This season's finals for Matchday's own pages. Data provided by CollegeFootballData.com and CollegeBasketballData.com. */\n"
        'window.MATCHDAY_FINALS=' + json.dumps(pack(games), separators=(',', ':'), ensure_ascii=True) + ';\n' + UNPACK,
        encoding='utf-8', newline='\n')
    return games


def keep_live(output):
    """An empty archive must never publish an empty file over a full one."""
    request = urllib.request.Request('https://matchdayterminal.com/' + NAME, headers={'User-Agent': 'Matchday/1.0'})
    (Path(output) / NAME).write_bytes(urllib.request.urlopen(request, timeout=30).read())
    print('::warning::archive empty in this run; kept the published team form')


if __name__ == '__main__':
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT
    if not any(build(target).values()) and len(sys.argv) > 1:
        keep_live(target)
