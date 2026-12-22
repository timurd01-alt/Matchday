"""Put right graded cards whose stored final is wrong, when the handoff is read.

2026-12-21: four basketball picks were published as losses on a final that never
happened -- three on a blank 0-0 and one with the score the wrong way round. A
lock is never touched; only the grade read against a verified final changes, and
every change is listed with its source in scorecard_corrections.json.

An entry applies only while the row still carries the wrong score it names, so
once the engine regrades the game the entry does nothing. "Against the price"
(`beat_market`) is left as published: the handoff does not say which sides of a
card were priced, so it cannot be recomputed here.
"""
from __future__ import annotations

import json
import math
import os
from typing import Any

DEFAULT_PATH = "scorecard_corrections.json"


def _load(path: str) -> list[dict[str, Any]]:
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)["corrections"]


def _wilson(wins: int, count: int, z: float = 1.96) -> list[float]:
    p, zz = wins / count, z * z
    centre = p + zz / (2 * count)
    spread = z * math.sqrt(p * (1 - p) / count + zz / (4 * count * count))
    return [round((centre - spread) / (1 + zz / count) * 100, 1),
            round((centre + spread) / (1 + zz / count) * 100, 1)]


def _regrade(block: dict[str, Any] | None, probability: float, void: bool) -> None:
    """Move one loss in a summary block to a win, or take it out."""
    if not block or not block.get("picks"):
        return
    count = block["picks"]
    wins = block.get("wins")
    if wins is None:                      # confidence bands carry rates only
        wins = round(block["hit_rate_pct"] * count / 100)
    expected = block["expected_hit_rate_pct"] * count if "expected_hit_rate_pct" in block else None
    if void:
        count -= 1
        if expected is not None:
            expected -= probability
    else:
        wins += 1
    if not count:
        return
    block["picks"] = count
    if "wins" in block:
        block["wins"], block["losses"] = wins, count - wins
    block["hit_rate_pct"] = round(wins / count * 100, 1)
    if expected is not None:
        block["expected_hit_rate_pct"] = round(expected / count, 1)
        block["calibration_gap_points"] = round(wins / count * 100 - expected / count, 1)
    if block.get("confidence_interval_pct"):
        block["confidence_interval_pct"] = _wilson(wins, count)


def _band(card: dict[str, Any], probability: float) -> dict[str, Any] | None:
    for band in card.get("by_confidence") or []:
        low = float(str(band["band"])[:2])
        if low <= probability < low + 10:
            return band
    return None


def apply(document: dict[str, Any], path: str = DEFAULT_PATH) -> int:
    """Correct the document in place; returns how many cards changed."""
    changed = 0
    sports = (document.get("scorecard") or {}).get("sports") or {}
    for fix in _load(path):
        card = sports.get(fix["sport"]) or {}
        rows = card.get("recent") or []
        row = next((r for r in rows if r.get("event_name") == fix["event_name"]
                    and str(r.get("starts_at"))[:10] == fix["date"]
                    and r.get("score") == fix["wrong_score"] and r.get("result") == "loss"), None)
        if row is None:
            continue
        void = fix["final"] is None
        if not void:
            home, away = fix["final"]
            winner = fix["event_name"].split(" at ")[1 if home > away else 0]
            if row["selection"] != winner:
                raise ValueError(f"correction for {fix['event_name']} would not change the grade")
        probability, market = float(row["probability_pct"]), row.get("market_probability_pct")
        _regrade(card.get("record"), probability, void)
        _regrade(_band(card, probability), probability, void)
        if market is not None:
            split = card.get("versus_market") or {}
            side = "agreed_with_market" if float(market) >= 50 else "disagreed_with_market"
            _regrade(split.get(side), probability, void)
        if void:
            rows.remove(row)
            totals = card.get("totals") or {}
            if totals.get("graded_selections"):
                totals["graded_selections"] -= 2
        else:
            row["score"], row["result"] = f"{home}–{away}", "win"
        changed += 1
    for sport, card in sports.items():
        for row in (card or {}).get("recent") or []:
            if row.get("score") == "0–0" and row.get("result") in ("win", "loss"):
                # Named, not refused: one bad grade must not stop a publish.
                print(f"::warning::{sport}: {row.get('event_name')} is graded on a blank 0-0 final; "
                      f"add it to {DEFAULT_PATH}")
    return changed
