"""Build team_history_<sport>.json: each program's history in public-record facts.

The team pages show a "Program history" block from these files. Every number
is a fact from a public record (years, counts, names of award winners), read
from Wikipedia's list pages and written into Matchday's own fields; no prose
is copied. Re-run after a season ends:

    python build_team_history.py --fetch      # download the list pages
    python build_team_history.py              # parse what was downloaded

Sources (Wikipedia, CC BY-SA; facts only):
  NCAA Division I men's basketball tournament bids by school
  List of NCAA Division I men's basketball champions
  List of NCAA Division I men's basketball tournament Final Four participants
  College football national championships in NCAA Division I FBS (poll era)
  List of Heisman Trophy winners
  List of NCAA Division I FBS football bowl records
  College Football Playoff (appearances by team)

A school is matched to Matchday's team name by its school part ("Kentucky"
in "Kentucky Wildcats"); ALIASES covers the names the lists spell another
way, including old names (Texas Western is UTEP). Unmatched schools that
carry a title or a Final Four are printed so a gap is never silent.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
# Downloaded pages stay local (gitignored): the site keeps the facts, not
# copies of the pages.
SRC = ROOT / ".history_src"
PAGES = {
    "bids": "NCAA Division I men's basketball tournament bids by school",
    "champs": "List of NCAA Division I men's basketball champions",
    "ff": "List of NCAA Division I men's basketball tournament Final Four participants",
    "natl": "College football national championships in NCAA Division I FBS",
    "heisman": "List of Heisman Trophy winners",
    "bowls": "List of NCAA Division I FBS football bowl records",
    "cfp": "College Football Playoff",
}
SOURCE_NOTE = ("Public records compiled from Wikipedia list pages (CC BY-SA); facts only. "
               "Program stories are written by Matchday from public sources.")

# List spelling -> the school part of Matchday's name.
ALIASES = {
    "Texas Western": "UTEP", "Oklahoma A&M": "Oklahoma State", "Connecticut": "UConn",
    "Miami (FL)": "Miami", "Miami (Florida)": "Miami", "Miami (OH)": "Miami (OH)", "Miami (Ohio)": "Miami (OH)",
    "Ole Miss": "Ole Miss", "Mississippi": "Ole Miss", "Pittsburgh": "Pittsburgh", "Pitt": "Pittsburgh",
    "USC": "USC", "Southern California": "USC", "LSU": "LSU", "Louisiana State": "LSU",
    "SMU": "SMU", "Southern Methodist": "SMU", "TCU": "TCU", "Texas Christian": "TCU",
    "BYU": "BYU", "Brigham Young": "BYU", "UCF": "UCF", "Central Florida": "UCF",
    "NC State": "NC State", "North Carolina State": "NC State", "N.C. State": "NC State",
    "UNLV": "UNLV", "Nevada–Las Vegas": "UNLV", "UCLA": "UCLA", "VCU": "VCU", "Virginia Commonwealth": "VCU",
    "Loyola–Chicago": "Loyola Chicago", "Loyola (IL)": "Loyola Chicago", "Loyola Chicago": "Loyola Chicago",
    "St. John's": "St. John's", "Saint Joseph's": "Saint Joseph's", "Saint Mary's": "Saint Mary's",
    "Penn": "Penn", "Pennsylvania": "Penn", "Army": "Army", "Navy": "Navy",
    "Florida Atlantic": "Florida Atlantic", "FAU": "Florida Atlantic", "UAB": "UAB",
    "Hawaii": "Hawai'i", "Hawaiʻi": "Hawai'i", "San Jose State": "San José State", "San José State": "San José State",
    "Louisiana–Lafayette": "Louisiana", "Louisiana-Lafayette": "Louisiana", "Louisiana": "Louisiana",
    "Louisiana–Monroe": "UL Monroe", "Louisiana-Monroe": "UL Monroe", "ULM": "UL Monroe",
    "UTSA": "UTSA", "Texas–San Antonio": "UTSA", "UT Martin": "UT Martin", "Southern Miss": "Southern Miss",
    "Southern Mississippi": "Southern Miss", "Middle Tennessee": "Middle Tennessee", "App State": "App State",
    "Appalachian State": "App State", "UMass": "UMass", "Massachusetts": "UMass", "FIU": "FIU",
    "Florida International": "FIU", "Kent State": "Kent State", "Sam Houston": "Sam Houston",
    "Sam Houston State": "Sam Houston", "Texas A&M–Commerce": "East Texas A&M", "Saint Louis": "Saint Louis",
    "Detroit": "Detroit Mercy", "Detroit Mercy": "Detroit Mercy", "Long Island": "Long Island University",
    "LIU": "Long Island University", "UIC": "UIC", "Illinois–Chicago": "UIC", "UMBC": "UMBC",
    "UNC Wilmington": "UNC Wilmington", "UNC Greensboro": "UNC Greensboro", "UNC Asheville": "UNC Asheville",
    "Cal State Fullerton": "Cal State Fullerton", "Cal State Northridge": "CSU Northridge",
    "Cal State Bakersfield": "CSU Bakersfield", "Long Beach State": "Long Beach State",
    "Arkansas–Little Rock": "Little Rock", "Little Rock": "Little Rock", "Arkansas–Pine Bluff": "Arkansas-Pine Bluff",
    "Texas–Arlington": "UT Arlington", "UT Arlington": "UT Arlington", "Texas–Rio Grande Valley": "UT Rio Grande Valley",
    "Wisconsin–Milwaukee": "Milwaukee", "Milwaukee": "Milwaukee", "Wisconsin–Green Bay": "Green Bay",
    "Green Bay": "Green Bay", "Purdue Fort Wayne": "Purdue Fort Wayne", "IUPUI": "IU Indianapolis",
    "SIU Edwardsville": "SIU Edwardsville", "Southeast Missouri State": "Southeast Missouri State",
    "McNeese State": "McNeese", "McNeese": "McNeese", "Nicholls State": "Nicholls", "Nicholls": "Nicholls",
    "Southeastern Louisiana": "SE Louisiana", "Texas A&M–Corpus Christi": "Texas A&M-Corpus Christi",
    "Mount St. Mary's": "Mount St. Mary's", "St. Francis (PA)": "Saint Francis", "Saint Francis (PA)": "Saint Francis",
    "St. Bonaventure": "St. Bonaventure", "Saint Peter's": "Saint Peter's", "Grambling State": "Grambling",
    "Grambling": "Grambling", "Mississippi Valley State": "Mississippi Valley State", "Prairie View A&M": "Prairie View A&M",
    "Bethune–Cookman": "Bethune-Cookman", "Gardner–Webb": "Gardner-Webb", "Winston-Salem State": "Winston-Salem",
    "Central Connecticut": "Central Connecticut", "Central Connecticut State": "Central Connecticut",
    "Fairleigh Dickinson": "Fairleigh Dickinson", "Florida Gulf Coast": "Florida Gulf Coast", "UC Santa Barbara": "UC Santa Barbara",
    "UC Irvine": "UC Irvine", "UC Davis": "UC Davis", "UC Riverside": "UC Riverside", "UC San Diego": "UC San Diego",
    "Omaha": "Omaha", "Nebraska–Omaha": "Omaha", "Kansas City": "Kansas City", "UMKC": "Kansas City",
    "Queens": "Queens University", "Charleston": "Charleston", "College of Charleston": "Charleston",
    "William & Mary": "William & Mary", "Loyola Marymount": "Loyola Marymount", "Loyola (MD)": "Loyola Maryland",
    "Loyola Maryland": "Loyola Maryland", "Ohio": "Ohio", "Albany": "UAlbany", "UAlbany": "UAlbany",
    "Stony Brook": "Stony Brook", "Southern": "Southern", "Southern University": "Southern",
    "Tennessee–Martin": "UT Martin", "Tennessee Tech": "Tennessee Tech", "Louisiana Tech": "Louisiana Tech",
    "UTEP": "UTEP", "Texas–El Paso": "UTEP", "UConn": "UConn", "Utah State": "Utah State",
    "Cal Baptist": "California Baptist", "IU Indy": "IU Indianapolis",
}


def fetch() -> None:
    SRC.mkdir(parents=True, exist_ok=True)
    for key, title in PAGES.items():
        url = "https://en.wikipedia.org/api/rest_v1/page/html/" + urllib.parse.quote(title.replace(" ", "_"), safe="")
        req = urllib.request.Request(url, headers={"User-Agent": "matchday-history-builder/1.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            (SRC / f"{key}.html").write_bytes(r.read())
        print("fetched", key)


def grid(table) -> list[list[str]]:
    """The table as rows of cell text, with rowspans and colspans expanded."""
    out: list[list[str]] = []
    pending: dict[int, tuple[str, int]] = {}
    for tr in table.find_all("tr"):
        row: list[str] = []
        cells = tr.find_all(["th", "td"], recursive=False)
        col = 0
        it = iter(cells)
        cell = next(it, None)
        while cell is not None or col in pending:
            if col in pending:
                text, left = pending[col]
                row.append(text)
                if left > 1:
                    pending[col] = (text, left - 1)
                else:
                    del pending[col]
                col += 1
                continue
            for sup in cell.find_all("sup"):
                sup.decompose()
            text = re.sub(r"\s+", " ", cell.get_text(" ", strip=True)).strip()
            span = int(re.sub(r"\D", "", cell.get("colspan", "1")) or 1)
            rows = int(re.sub(r"\D", "", cell.get("rowspan", "1")) or 1)
            for _ in range(span):
                row.append(text)
                if rows > 1:
                    pending[col] = (text, rows - 1)
                col += 1
            cell = next(it, None)
        out.append(row)
    return out


def tables(key: str):
    return BeautifulSoup((SRC / f"{key}.html").read_text(encoding="utf-8"), "html.parser").find_all("table")


def find_table(key: str, *headers: str):
    for t in tables(key):
        g = grid(t)
        if len(g) > 3 and all(any(h.lower() in c.lower() for c in g[0]) for h in headers):
            return g
    raise SystemExit(f"{key}: no table with headers {headers}")


def years(text: str) -> list[int]:
    return sorted({int(y) for y in re.findall(r"\b(18[6-9]\d|19\d\d|20[0-4]\d)\b", text)})


def num(text: str) -> int | None:
    m = re.match(r"\s*(\d+)", text or "")
    return int(m.group(1)) if m else None


def clean_school(s: str) -> str:
    s = re.sub(r"\[.*?\]|\*|†|‡|#|\^", "", s).strip()
    s = re.sub(r"\s*\(vacated\)|\s*\(\d+(?:,\s*\d+)*\)$", "", s, flags=re.I).strip()
    return s


def clean_label(s: str) -> str:
    """A name or game title without footnote marks or a trailing (qualifier)."""
    s = re.sub(r"\[.*?\]", "", s or "")
    s = re.sub(r"\s*\([^)]*\)\s*$", "", s)
    return re.sub(r"[\s*†‡§#^�]+$", "", s).strip()


def _norm(s: str) -> str:
    s = s.lower().replace("–", "-").replace("’", "'").replace("é", "e")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9&()' -]", "", s)).strip()


def matcher(names: list[str], schools: set[str]):
    """School name -> Matchday team name, or None.

    The team must be the school plus its mascot: "Texas" takes Texas
    Longhorns, never Texas Tech Red Raiders, because "Texas Tech" is itself a
    school; "Miami" takes Miami Hurricanes, never Miami (OH) RedHawks.
    """
    known = {_norm(ALIASES.get(clean_school(x), clean_school(x))) for x in schools} | {_norm(v) for v in ALIASES.values()}
    def one(key: str) -> str | None:
        hits = [n for n in names if _norm(n).startswith(key + " ")]
        hits = [n for n in hits if not any(len(k) > len(key) and k.startswith(key + " ") and _norm(n).startswith(k + " ") for k in known)]
        # A word like State, Tech or A&M after the school makes it another
        # school: Florida State is not Florida.
        hits = [n for n in hits if _norm(n)[len(key) + 1:].split(" ")[0].split("-")[0] not in QUALIFIERS]
        return hits[0] if len(hits) == 1 else None
    def find(school: str) -> str | None:
        school = clean_school(school)
        alt = ALIASES.get(school)
        for cand in (school, *([alt] if isinstance(alt, str) else alt or []), *EXTRA.get(school, [])):
            if cand and (hit := one(_norm(cand))):
                return hit
        return None
    return find


# Spellings that differ between Matchday's own sports (App State in
# basketball, Appalachian State in football) or from the lists.
EXTRA = {
    "App State": ["Appalachian State"], "Appalachian State": ["App State"], "FIU": ["Florida International"],
    "Florida International": ["FIU"], "UMass": ["Massachusetts"], "Massachusetts": ["UMass"],
    "Penn": ["Pennsylvania"], "Pennsylvania": ["Penn"], "Memphis State": ["Memphis"],
}

QUALIFIERS = {"state", "lowell", "a&t", "lynchburg", "tech", "a&m", "atlantic", "international", "gulf", "christian", "southern", "northern",
              "eastern", "western", "central", "baptist", "valley", "upstate", "military", "poly", "wesleyan",
              "southeastern", "st", "st.", "(oh)", "kentucky", "illinois", "michigan", "carolina", "texas",
              "georgia", "washington", "colorado", "arizona", "new", "mexico", "dakota", "florida", "alabama",
              "indiana"}


def first_col(key: str, header: str, *more: str) -> set[str]:
    g = find_table(key, header, *more)
    i = g[0].index(header) if header in g[0] else 0
    return {r[i] for r in g[1:] if len(r) > i}


def basketball(names: list[str]) -> dict:
    schools = first_col("ff", "School", "Appearances", "Years")
    g = find_table("bids", "Bids by school")
    schools |= {r[1] for r in g[2:] if len(r) > 1}
    find = matcher(names, schools)
    out: dict[str, dict] = {}
    unmatched: list[str] = []

    def team(school: str) -> dict | None:
        n = find(school)
        if n is None:
            return None
        return out.setdefault(n, {})

    bids = find_table("bids", "Bids by school")
    # Header rows: 0 = groups, 1 = sub-labels. Data from row 2.
    hdr = [f"{a}|{b}" for a, b in zip(bids[0], bids[1])]
    def col(label: str) -> int:
        return hdr.index(label)
    for r in bids[2:]:
        if len(r) < len(hdr):
            continue
        school = r[col("Bids by school|School")]
        t = team(school)
        rec = {
            "bids": num(r[col("Bids by school|#")]),
            "first_bid": num(r[col("First bid|Bid")]) if "First bid|Bid" in hdr else num(r[2]),
            "last_bid": num(r[col("Most recent|Bid")]),
            "last_win": num(r[col("Most recent|Win")]),
            "sweet16": num(r[hdr.index("Sweet 16|#")]), "elite8": num(r[hdr.index("Elite 8|#")]),
            "final4": num(r[hdr.index("Final 4|#")]), "finals": num(r[hdr.index("Finals|#")]),
            "titles": num(r[hdr.index("Champions|#")]),
        }
        if t is None:
            if (rec["final4"] or 0) > 0:
                unmatched.append(school)
            continue
        t["tourney"] = {k: v for k, v in rec.items() if v is not None}

    champs = find_table("champs", "Year", "Champion", "Runner-up")
    h = champs[0]
    for r in champs[1:]:
        if len(r) < len(h) or not re.match(r"\d{4}", r[0]):
            continue
        y = int(r[0][:4])
        for role, idx in (("title_years", h.index("Champion")), ("runner_up_years", h.index("Runner-up"))):
            t = team(r[idx])
            if t is None:
                unmatched.append(r[idx])
                continue
            t.setdefault(role, []).append(y)
            if role == "title_years":
                t.setdefault("title_games", []).append({"year": y, "score": r[h.index("Score")], "opponent": find(r[h.index("Runner-up")]) or clean_school(r[h.index("Runner-up")]), "won": True})
            else:
                t.setdefault("title_games", []).append({"year": y, "score": r[h.index("Score")], "opponent": find(r[h.index("Champion")]) or clean_school(r[h.index("Champion")]), "won": False})

    ff = find_table("ff", "School", "Appearances", "Years")
    for r in ff[1:]:
        if len(r) < 3:
            continue
        t = team(r[0])
        if t is None:
            unmatched.append(r[0])
            continue
        t["final4_years"] = years(r[2])
    return {"teams": out, "unmatched": sorted(set(unmatched))}


def football(names: list[str]) -> dict:
    schools = first_col("bowls", "University", "Wins") | first_col("natl", "School", "Titles", "Winning years")
    find = matcher(names, schools)
    out: dict[str, dict] = {}
    unmatched: list[str] = []

    def team(school: str) -> dict | None:
        n = find(school)
        return None if n is None else out.setdefault(n, {})

    natl = find_table("natl", "School", "Titles", "Winning years")
    for r in natl[1:]:
        if len(r) < 3:
            continue
        t = team(r[0])
        if t is None:
            unmatched.append(r[0])
            continue
        t["poll_titles"] = [{"year": int(y), "poll": (p or "").strip() or None}
                            for y, p in re.findall(r"(\d{4})\s*(?:\(([^)]*)\))?", r[2])]

    heis = find_table("heisman", "Year", "Name", "School", "Position")
    h = heis[0]
    for r in heis[1:]:
        if len(r) < len(h) or not re.match(r"\d{4}", r[0]):
            continue
        t = team(r[h.index("School")])
        if t is None:
            unmatched.append(r[h.index("School")])
            continue
        t.setdefault("heisman", []).append({"year": int(r[0][:4]), "name": clean_label(r[h.index("Name")]), "position": clean_label(r[h.index("Position")])})

    bowls = find_table("bowls", "University", "Wins", "Losses")
    h = bowls[0]
    for r in bowls[1:]:
        if len(r) < len(h):
            continue
        t = team(r[0])
        if t is None:
            unmatched.append(r[0])
            continue
        t["bowls"] = {"wins": num(r[h.index("Wins")]), "losses": num(r[h.index("Losses")]), "ties": num(r[h.index("Ties")]),
                      "games": num(r[h.index("Bowl Games Played")]),
                      "last_season": num(r[h.index("Last Bowl Season")]),
                      "last_game": clean_label(r[h.index("Last Bowl Game")]),
                      "last_win": num(r[h.index("Last Bowl Win")])}

    cfp = find_table("cfp", "Team", "Apps.", "Champs.", "W", "L")
    h = cfp[0]
    for r in cfp[1:]:
        if len(r) < 6 or not num(r[h.index("Apps.")]):
            continue
        t = team(r[0])
        if t is None:
            unmatched.append(r[0])
            continue
        t["playoff"] = {"apps": num(r[h.index("Apps.")]), "titles": num(r[h.index("Champs.")]),
                        "wins": num(r[h.index("W")]), "losses": num(r[h.index("L")])}
    return {"teams": out, "unmatched": sorted(set(unmatched))}


# Corrections to a source list, each checked against the title-game record:
# a team's title-game years must appear among its Final Four years. Butler
# reached the 2010 and 2011 finals; the Final Four list gives "2009, 2010".
FIXES = {
    "ncaam": {
        "Butler Bulldogs": {"final4_years": [2010, 2011]},
    },
}


def names_for(var: str) -> list[str]:
    s = (ROOT / "matchday-cfb-snapshot.js").read_text(encoding="utf-8")
    i = s.index(var + "=") + len(var) + 1
    data, _ = json.JSONDecoder().raw_decode(s[i:])
    # The team pages key on the ratings table's names, so the files do too.
    return sorted({r["name"] for r in data["rankings"]})


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--fetch", action="store_true")
    args = ap.parse_args(argv)
    if args.fetch:
        fetch()
    for sport, var, build in (("ncaam", "MATCHDAY_NCAAM_RANKINGS", basketball),
                              ("ncaaf", "MATCHDAY_CFB_RANKINGS", football)):
        names = names_for(var)
        res = build(names)
        teams = res["teams"]
        for name, fix in FIXES.get(sport, {}).items():
            teams.setdefault(name, {}).update(fix)
        # Each program's written history: Matchday's own words, kept by hand in
        # team_stories_<sport>.json (see that file's _about). A story is shown
        # even for a program with no title or tournament record.
        stories = json.loads((ROOT / f"team_stories_{sport}.json").read_text(encoding="utf-8"))
        stray = sorted(k for k in stories if not k.startswith("_") and k not in names)
        if stray:
            print(sport, "stories for names not in the ratings table:", stray)
        for name, text in stories.items():
            if name in names and text.strip():
                teams.setdefault(name, {})["story"] = text.strip()
        payload = {"sport": sport, "source": SOURCE_NOTE, "teams": teams}
        (ROOT / f"team_history_{sport}.json").write_bytes(
            (json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode("utf-8"))
        print(sport, len(res["teams"]), "teams; unmatched:", res["unmatched"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
