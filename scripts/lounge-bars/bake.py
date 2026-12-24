"""Draw a Lounge room and save it as the pictures the site loads.

    python scripts/lounge-bars/bake.py            # the Matchday bar
    python scripts/lounge-bars/bake.py --facts    # print the seats and furniture as JSON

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


def main():
    facts_only = "--facts" in sys.argv
    # --live draws one mood only, for a quick look.
    moods = ("live",) if "--live" in sys.argv else MOODS
    rooms = [a for a in sys.argv[1:] if not a.startswith("-")] or ["main"]
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as pool, sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge")
        for room in rooms:
            page = browser.new_page()
            page.goto((HERE / "bake.html").as_uri() + "?bar=" + room)
            facts = page.evaluate("facts()")
            print(json.dumps(facts, separators=(",", ":")))
            size = (facts["w"], facts["h"])
            if not facts_only:
                save = lambda mode, data, name: pool.submit(lambda: Image.frombytes(mode, size, base64.b64decode(data)).save(
                    OUT / f"{room}-{name}.webp", lossless=True, quality=100, method=4))
                for mood in moods:
                    save("RGB", page.evaluate("m=>still(m)", mood), mood)
                save("L", page.evaluate("near()"), "near")
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
