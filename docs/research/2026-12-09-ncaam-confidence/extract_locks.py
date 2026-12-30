"""Dump every 2026-27 NCAAM scorecard lock that carries its stored margin and neutral flag.

Run from Desktop\\Platform26 (reads the engine DB read-only through the registered
experiment's own cohort query, with the date window widened to the whole season):

    python <this file> lock_rows.json
"""
import json
import sys
from datetime import datetime, timezone

from scripts.ncaam_early_season_experiment import ReadOnlyDB, cohort

rows = cohort(ReadOnlyDB("C:/Platform26Data/platform26.sqlite3"),
              datetime(2026, 10, 1, tzinfo=timezone.utc),
              datetime(2027, 6, 1, tzinfo=timezone.utc))
json.dump(rows, open(sys.argv[1], "w"))
print(len(rows), "locks")
