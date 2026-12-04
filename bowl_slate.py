"""Bowl season: every FBS postseason game, for the CFP Playoff tab's Bowls section.

Source: LegacyBoard's postseason scoreboard through the free legacy-board relay, the
same public-facts scope the site already uses for scores (two teams, kickoff,
status, score). No provider quota: CFBD has the bowl names too, but every CFBD
call comes out of the shared monthly allowance, and the relay costs nothing.

The relay names schools its own way ("Penn St.", "Miami (FL)"); each is mapped
to the rated name Matchday uses ("Penn State Nittany Lions") with the same
matcher the game archive uses, which refuses any short name two rated teams
would both claim. A team it cannot place keeps the relay's name and the page
simply shows no rating-based chance for that game.

Writes `<out>/bowls_ncaaf.json`. A failure never fails the deploy.

    python bowl_slate.py _site [season]
"""
from __future__ import annotations

import datetime as dt
import json
import pathlib
import sys

import next_sources

BOARD = "/scoreboard/football/fbs/{season}/P/all-conf"
# Army-Navy is a regular-season game that LegacyBoard files on the postseason
# board because it is played after the conference championships.
NOT_A_BOWL = {frozenset({"Army", "Navy"}), frozenset({"Army West Point", "Navy"})}
# LegacyBoard's names (after next_sources.expand) that no prefix rule can reach.
# Found by matching all 134 rated teams against every 2026 FBS weekly board.
ALIASES = {"Miami (FL)": "Miami Hurricanes", "Southern California": "USC Trojans",
           "Army West Point": "Army Black Knights", "FIU": "Florida International Panthers",
           "Southern Mississippi": "Southern Miss Golden Eagles", "ULM": "UL Monroe Warhawks",
           "NIU": "Northern Illinois Huskies"}


def _rated_names(snapshot: dict) -> list[str]:
    return [t["name"] for t in (snapshot.get("MATCHDAY_CFB_RANKINGS") or {}).get("rankings") or [] if t.get("name")]


def build(season: int, rated: list[str], fetch=next_sources._ncaa_get) -> dict:
    data = fetch(BOARD.format(season=season))
    games = [item["game"] for item in data.get("games") or [] if item.get("game")]
    raw = lambda team: str(((team or {}).get("names") or {}).get("short") or "")
    shorts = sorted({next_sources.expand(raw(g.get(side))) for g in games for side in ("home", "away")} - {""})
    import archive_backfill
    mapped = archive_backfill.handoff_name_map(rated, shorts)
    full_for = {short: full for full, short in mapped.items() if short != full and short in shorts}
    full_for.update({short: full for short, full in ALIASES.items() if full in rated})
    out = []
    for g in games:
        home_raw, away_raw = raw(g.get("home")), raw(g.get("away"))
        if frozenset({home_raw, away_raw}) in NOT_A_BOWL:
            continue
        home, away = next_sources.expand(home_raw), next_sources.expand(away_raw)
        epoch = int(g.get("startTimeEpoch") or 0)
        state = {"final": "final", "live": "live"}.get(str(g.get("gameState") or "").lower(), "pre")
        score = lambda side: (str((g.get(side) or {}).get("score") or "").strip() or None) if state != "pre" else None
        playoff = (((g.get("championshipGame") or {}).get("round") or {}).get("title")) or None
        out.append({
            "id": f"ncaa-{g.get('gameID')}",
            "kickoff": dt.datetime.fromtimestamp(epoch, dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ") if epoch else None,
            "time_tbd": str(g.get("startTime") or "").upper() in {"", "TBA", "TBD"},
            "home": full_for.get(home, home), "away": full_for.get(away, away),
            "rated": [full_for.get(home) is not None, full_for.get(away) is not None],
            "playoff_round": playoff, "state": state,
            "home_score": score("home"), "away_score": score("away"),
        })
    out.sort(key=lambda g: (g["kickoff"] or "9999", g["home"]))
    return {"season": season, "read_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
            "source": "LegacyBoard postseason scoreboard (public facts)", "games": out}


def main(argv: list[str]) -> int:
    out = pathlib.Path(argv[1] if len(argv) > 1 else "_site")
    try:
        import build_static_pages
        snapshot = build_static_pages.load_snapshot()
        season = int(argv[2]) if len(argv) > 2 else int((snapshot.get("MATCHDAY_CFB_RANKINGS") or {}).get("season"))
        slate = build(season, _rated_names(snapshot))
    except Exception as error:  # the section is optional; the deploy is not
        print(f"bowl slate not built: {type(error).__name__}: {error}")
        return 0
    out.mkdir(parents=True, exist_ok=True)
    (out / "bowls_ncaaf.json").write_text(json.dumps(slate, ensure_ascii=False, separators=(",", ":")),
                                          encoding="utf-8", newline="\n")
    print(f"bowl slate: {len(slate['games'])} games, {sum(all(g['rated']) for g in slate['games'])} fully rated")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
