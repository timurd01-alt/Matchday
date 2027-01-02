"""Build welcome_feed.json: the small file the welcome page reads.

The welcome page is shown before the application bundles load (they are
injected only after a visitor enters), so it cannot use the app's data or its
helpers. This writes the handful of facts its spotlight needs -- the game of
the week, a few featured games with the model's read, the CFP field and the
graded record -- into one file of a few kilobytes, with every team's display
name and logo file already resolved.

Everything here comes from files Matchday already publishes: engine_picks.json
(the engine handoff), cfp_field_ncaaf.json, the AP poll snapshots and
bracketology_ncaam.json. Nothing is fetched from a provider.

Run from the repository root:
    python pipeline/build_welcome_feed.py _site/welcome_feed.json
"""
from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import scorecard_corrections  # noqa: E402
import engine_handoff  # noqa: E402
FEATURED_WINDOW_DAYS = 7
# Home shows one as its big game and three to pick, and drops a game once it
# has started. Six per sport leaves two spare until the next build.
FEATURED_COUNT = 6
# A game the model gives one side more than this is a dull one to pick, so it
# comes after the closer games unless both teams are ranked (owner, 2026-12-23).
LOPSIDED_PCT = 75
# Home's one-tap debate: only Matchday's own two-sided topics, so nothing a
# visitor writes reaches the front page unread.
DEBATE_COUNT = 8
DEBATE_SIDE_MAX = 16
DEBATE_QUESTION_MAX = 90


def _load(name):
    path = ROOT / name
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


# ---- logos: the same rules as teamLogoCandidates() in app-1-core.js --------
_DISTINCT = {"state", "tech", "university", "college", "international", "christian", "baptist", "a&m", "a"}


def _logo_tables():
    core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
    available = set(re.findall(r'"([^"]+\.png)"', re.search(r"const TEAM_LOGO_AVAILABLE=new Set\(\[(.*?)\]\)", core, re.S).group(1)))
    block = core[core.index("const TEAM_LOGO_FILES"):]
    block = block[:block.index("});")]
    mapped = {}
    for quoted1, quoted2, bare, file in re.findall(r"""(?:'([^']+)'|"([^"]+)"|([A-Za-z][A-Za-z0-9]*))\s*:\s*'([^']+\.png)'""", block):
        mapped[quoted1 or quoted2 or bare] = file
    return available, mapped


def _words(label):
    return re.sub(r"[^A-Za-z0-9]+", " ", label.replace("&", " and ")).split()


def _inferred(words):
    return "".join(w.lower() if i == 0 else w[0].upper() + w[1:] for i, w in enumerate(words)) + ".png" if words else ""


def team_identity(name, tables):
    """Return (short display name, logo file or '') for a full team name."""
    available, mapped = tables
    label = str(name or "").strip()
    words = _words(label)
    ranked = []
    for end in range(len(words), 0, -1):
        nxt = words[end].lower() if end < len(words) else ""
        if nxt not in _DISTINCT:
            ranked.append((len(" ".join(words[:end])), 1, _inferred(words[:end]), " ".join(words[:end])))
    for school, file in mapped.items():
        if label.startswith(school + " "):
            nxt = label[len(school):].strip().split(" ")[0].lower()
            if nxt not in _DISTINCT:
                ranked.append((len(school), 0, file, school))
    ranked.sort(key=lambda r: (-r[0], r[1]))
    exact = mapped.get(label)
    if exact and exact in available:
        short = next((r[3] for r in ranked if r[2] == exact), label)
        return short, exact
    for _, _, file, school in ranked:
        if file in available:
            return school, file
    return label, ""


def _team(name, tables, rank=None, record=None):
    short, logo = team_identity(name, tables)
    out = {"name": name, "short": short, "logo": logo}
    if rank:
        out["rank"] = rank
    if record:
        out["record"] = record
    return out


def _poll_ranks(snapshot):
    rows = (snapshot or {}).get("rankings") or []
    return {r.get("name"): r for r in rows if r.get("name")}


def _is_neutral(game):
    """Whether the published schedule marks this game neutral, so Home writes
    "vs" for a bowl instead of "at"."""
    day = str(game.get("kickoff"))[:10]
    want = [engine_handoff._normalize(game[s].get("name")) for s in ("home", "away")]
    same = engine_handoff._compatible
    for m in (_load(f"data_{game['sport']}.json") or {}).get("matches") or []:
        if m.get("neutral") is not True or str(m.get("kickoff"))[:10] != day:
            continue
        h, a = (engine_handoff._normalize((m.get(s) or {}).get("name")) for s in ("home", "away"))
        if (same(h, want[0]) and same(a, want[1])) or (same(h, want[1]) and same(a, want[0])):
            return True
    return False


def build(now=None):
    now = now or datetime.now(timezone.utc)
    tables = _logo_tables()
    picks_doc = _load("engine_picks.json") or {}
    # The same picks the app shows: one held back there is not featured here.
    football = (_load("data_ncaaf.json") or {}).get("matches")
    engine_handoff.hold_back(picks_doc, football)
    engine_handoff.follow_schedule(picks_doc, football)
    # The same corrected grades the Scorecard shows.
    scorecard_corrections.apply(picks_doc, str(ROOT / scorecard_corrections.DEFAULT_PATH))
    ap = {"ncaam": _poll_ranks(_load("ap_poll_ncaam_snapshot.json")),
          "ncaaf": _poll_ranks(_load("cfp_poll_snapshot.json")) or _poll_ranks(_load("ap_poll_snapshot.json"))}
    feed = {"generated_at": now.isoformat(timespec="seconds")}

    # graded record, per sport
    record = {}
    for sport, block in ((picks_doc.get("scorecard") or {}).get("sports") or {}).items():
        r = (block or {}).get("record") or {}
        if r.get("picks"):
            record[sport] = {"wins": r.get("wins"), "losses": r.get("losses"),
                             "picks": r.get("picks"), "hit_rate_pct": r.get("hit_rate_pct")}
    feed["record"] = record

    def rank_of(sport, name):
        row = ap.get(sport, {}).get(name)
        return row.get("rank") if row else None

    rated = {sport: {r.get("team_name") or r.get("name"): r for r in (table or {}).get("rankings") or []}
             for sport, table in (picks_doc.get("rankings") or {}).items()}

    def record_of(sport, name):
        # Every rated team has a record in the rankings; the polls list only 25
        # teams, which left Providence without one (owner, 2026-12-23).
        row = rated.get(sport, {}).get(name) or {}
        if row.get("wins") is not None and row.get("losses") is not None:
            return f"{int(row['wins'])}-{int(row['losses'])}"
        return row.get("record") or (ap.get(sport, {}).get(name) or {}).get("record")

    def parse(ts):
        try:
            return datetime.fromisoformat(str(ts).replace("Z", "+00:00"))
        except ValueError:
            return None

    # game of the week
    gotw = (picks_doc.get("game_of_the_week") or {})
    game = gotw.get("game") if gotw.get("available") else None
    gotw_id = None
    if game and parse(game.get("kickoff")) and parse(game["kickoff"]) > now - timedelta(hours=4):
        sport = "ncaaf" if game.get("competition") == "NCAAF" else "ncaam"
        h, a = game.get("home") or {}, game.get("away") or {}
        gotw_id = game.get("event_id")
        feed["game_of_the_week"] = {
            "sport": sport, "kickoff": game.get("kickoff"),
            "home": _team(h.get("team"), tables, record=h.get("record") or record_of(sport, h.get("team"))) | {"power_rank": h.get("rank")},
            "away": _team(a.get("team"), tables, record=a.get("record") or record_of(sport, a.get("team"))) | {"power_rank": a.get("rank")},
            "pick": team_identity(game.get("model_pick"), tables)[0],
            "model_pct": game.get("model_pct"), "market_pct": game.get("market_pct"),
        }

    # featured: closer games first, then ranked teams, then the better pair by
    # Matchday's own ranking, then the sooner one
    power = {sport: {name: r.get("rank") for name, r in rows.items()} for sport, rows in rated.items()}
    pool = []
    for p in picks_doc.get("picks") or []:
        k = parse(p.get("kickoff"))
        if not k or not (now <= k <= now + timedelta(days=FEATURED_WINDOW_DAYS)):
            continue
        if p.get("model_pct") is None or p.get("event_id") == gotw_id:
            continue
        sport = p.get("sport")
        # The picture shows both records, so a game missing one is not featured.
        if rated.get(sport) and not (record_of(sport, p.get("home")) and record_of(sport, p.get("away"))):
            continue
        hr, ar = rank_of(sport, p.get("home")), rank_of(sport, p.get("away"))
        ranked = [r for r in (hr, ar) if r]
        lopsided = p["model_pct"] > LOPSIDED_PCT and len(ranked) < 2
        strength = sum(power.get(sport, {}).get(p.get(side)) or 999 for side in ("home", "away"))
        pool.append((lopsided, -len(ranked), min(ranked, default=999), strength, k, p, hr, ar))
    pool.sort(key=lambda r: r[:5])
    # FEATURED_COUNT per sport: Home shows only the sport on screen, so one
    # shared cap let ranked bowl games take every slot and left basketball
    # Home with a single game in December (2026-12-14).
    featured, seen, per_sport = [], set(), {}
    for *_, p, hr, ar in pool:
        if p.get("event_id") in seen or per_sport.get(p.get("sport"), 0) >= FEATURED_COUNT:
            continue
        seen.add(p.get("event_id"))
        per_sport[p.get("sport")] = per_sport.get(p.get("sport"), 0) + 1
        featured.append({
            "sport": p.get("sport"), "kickoff": p.get("kickoff"),
            "home": _team(p.get("home"), tables, rank=hr, record=record_of(p.get("sport"), p.get("home"))),
            "away": _team(p.get("away"), tables, rank=ar, record=record_of(p.get("sport"), p.get("away"))),
            "pick": team_identity(p.get("pick_name"), tables)[0], "model_pct": p.get("model_pct"),
        })
    feed["featured"] = featured
    for game in [feed.get("game_of_the_week"), *featured]:
        if game and _is_neutral(game):
            game["neutral"] = True

    # CFP field and the bracket challenge
    cfp = _load("cfp_field_ncaaf.json")
    if cfp and cfp.get("seeds"):
        seeds = [{"seed": int(s), **_team(n, tables)} for s, n in sorted(cfp["seeds"].items(), key=lambda kv: int(kv[0]))]
        champ = None
        picks = ((cfp.get("model_bracket") or {}).get("picks")) or []
        if picks:
            champ_seed = str(picks[-1])
            champ = team_identity(cfp["seeds"].get(champ_seed), tables)[0]
        lock = parse(cfp.get("lock_at"))
        feed["cfp"] = {"lock_at": cfp.get("lock_at"), "open": bool(lock and lock > now),
                       "seeds": seeds, "model_champion": champ}

    # bracketology: the projected 1 seeds
    bk = _load("bracketology_ncaam.json")
    if bk and bk.get("field"):
        ones = sorted((t for t in bk["field"] if t.get("seed") == 1), key=lambda t: t.get("overall_seed") or 99)
        feed["bracketology"] = {"as_of": bk.get("as_of"), "field_size": bk.get("field_size"),
                                "one_seeds": [_team(t.get("team_name"), tables) | {"region": t.get("region")}
                                              for t in ones[:4]],
                                "final_four": _final_four(bk)}
    return feed


def _final_four(bk):
    """The two semifinals as projected: each side is its region's likeliest
    team to get there. Empty when the bracket does not say who meets whom."""
    semis = [g for g in (bk.get("bracket") or {}).get("games") or [] if g.get("round") == "F4"]
    out = []
    for game in sorted(semis, key=lambda g: str(g.get("id"))):
        teams = []
        for slot in game.get("slots") or []:
            region = re.sub(r" champion$", "", str(slot.get("label") or ""))
            side = [t for t in bk["field"] if t.get("region") == region or t.get("team_key") == slot.get("team_key")]
            if slot.get("team_key"):
                side = [t for t in side if t.get("team_key") == slot["team_key"]]
            best = max(side, key=lambda t: ((t.get("odds") or {}).get("rounds") or {}).get("F4") or 0, default=None)
            if best:
                teams.append({"name": best.get("team_name"), "seed": best.get("seed"), "region": best.get("region")})
        if len(teams) == 2:
            out.append(teams)
    return out if len(out) == 2 else []


def debates(topics):
    """Home's debates, per sport, from the public topic list Talk itself reads."""
    out = {}
    for sport, rows in (topics or {}).items():
        fit = [t for t in rows if t.get("kind") == "sides" and not t.get("starter")
               and len(t.get("sides") or []) == 2
               and all(len(str(side)) <= DEBATE_SIDE_MAX for side in t["sides"])
               and len(str(t.get("question") or "")) <= DEBATE_QUESTION_MAX]
        if fit:
            out[sport] = [{k: t.get(k) for k in ("id", "board", "kind", "format", "question", "sides", "tags")}
                          for t in fit[:DEBATE_COUNT]]
    return out


def main(argv):
    out = Path(argv[1]) if len(argv) > 1 else ROOT / "welcome_feed.json"
    feed = build()
    try:
        # Read once here, at deploy, so opening Home never wakes the database.
        from build_static_pages import load_talk
        feed["debates"] = debates(load_talk())
    except Exception as exc:  # noqa: BLE001 -- the tile is extra, the feed is not
        print(f"  debates not read ({exc})", file=sys.stderr)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(feed, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {out} ({out.stat().st_size} bytes): "
          f"{'game of the week, ' if 'game_of_the_week' in feed else ''}{len(feed['featured'])} featured, "
          f"{'cfp, ' if 'cfp' in feed else ''}{'bracketology' if 'bracketology' in feed else ''}")


if __name__ == "__main__":
    main(sys.argv)
