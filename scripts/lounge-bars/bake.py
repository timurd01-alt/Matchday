"""Draw a Lounge room and save it as the pictures the site loads.

    python scripts/lounge-bars/bake.py            # the Matchday bar
    python scripts/lounge-bars/bake.py --facts    # print the seats and furniture as JSON
    python scripts/lounge-bars/bake.py --tiles    # small pictures for the menu, from what is saved

Needs Playwright with Edge, and Pillow. The room itself is drawn by engine.js,
themes.js and room.js beside this file.
"""
import base64
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "assets" / "lounge"
MOODS = ("quiet", "pre", "live", "half", "close", "final")


def write(mode, size, data, name):
    Image.frombytes(mode, size, base64.b64decode(data)).save(OUT / name, lossless=True, quality=100, method=6)


def tile(room):
    """The small picture in the menu: the view beside the bar and its left wall."""
    picture = Image.open(OUT / f"{room}-pre.webp").convert("RGB").crop((36, 30, 612, 390))
    picture.resize((432, 270), Image.LANCZOS).save(OUT / f"{room}-tile.webp", quality=80, method=6)


def main():
    if "--tiles" in sys.argv:
        for path in sorted(OUT.glob("*-pre.webp")):
            tile(path.name[:-len("-pre.webp")])
        return
    facts_only = "--facts" in sys.argv
    # --only=live draws one mood, for a quick look or a small fix.
    moods = [a[7:] for a in sys.argv if a.startswith("--only=")] or MOODS
    rooms = [a for a in sys.argv[1:] if not a.startswith("-")] or ["main"]
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = []
    with ThreadPoolExecutor(4) as pool, sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge")
        for room in rooms:
            page = browser.new_page()
            page.goto((HERE / "bake.html").as_uri() + "?bar=" + room)
            facts = page.evaluate("facts()")
            print(json.dumps(facts, separators=(",", ":")))
            size = (facts["w"], facts["h"])
            if not facts_only:
                save = lambda mode, data, name: jobs.append(pool.submit(write, mode, size, data, f"{room}-{name}.webp"))
                for mood in moods:
                    save("RGB", page.evaluate("m=>still(m)", mood), mood)
                save("L", page.evaluate("near()"), "near")
            page.close()
        browser.close()
        for job in jobs:
            job.result()  # a picture that failed to save must stop the run


if __name__ == "__main__":
    main()
