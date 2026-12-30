"""Draw a Lounge room and save it as the pictures the site loads.

    python scripts/lounge-bars/bake.py            # the Matchday bar
    python scripts/lounge-bars/bake.py --facts    # print the seats and furniture as JSON
    python scripts/lounge-bars/bake.py --tiles    # small pictures for the menu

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
TILE = (520, 350)
MOODS = ("quiet", "pre", "live", "half", "close", "final")


def write(mode, size, data, name):
    Image.frombytes(mode, size, base64.b64decode(data)).save(OUT / name, lossless=True, quality=100, method=6)


def tile(browser, room):
    """The menu picture: the whole bar up close, with the big thing from its part of the country behind it."""
    layers = []
    for alone in (1, 0):
        page = browser.new_page()
        page.goto((HERE / "bake.html").as_uri() + f"?bar={room}&alone={alone}")
        facts = page.evaluate("({w:W,h:H,tint:tint()})")
        layer = Image.frombytes("RGBA", (facts["w"], facts["h"]), base64.b64decode(page.evaluate("a=>cut(a)", alone)))
        layers.append(layer.crop(layer.getbbox()))
        page.close()
    land, bar = layers
    top, low = (Image.new("RGB", (1, 1), c).getpixel((0, 0)) for c in (facts["tint"], "#0c1020"))
    sky = Image.new("RGB", (1, TILE[1]))
    for y in range(TILE[1]):
        k = .62 * (1 - y / TILE[1])
        sky.putpixel((0, y), tuple(round(b + (a - b) * k) for a, b in zip(top, low)))
    picture = sky.resize(TILE).convert("RGBA")
    size = min(290 / land.width, 200 / land.height)
    land = land.resize((round(land.width * size), round(land.height * size)), Image.LANCZOS)
    picture.alpha_composite(land, (6, max(6, 172 - land.height)))
    bar = bar.resize((round(bar.width * .94), round(bar.height * .94)), Image.LANCZOS)
    picture.alpha_composite(bar.crop((0, 0, bar.width, min(bar.height, TILE[1] - 44))), (TILE[0] - bar.width - 4, 44))
    picture.convert("RGB").save(OUT / f"{room}-tile.webp", quality=86, method=6)


def main():
    if "--tiles" in sys.argv:
        named = [a for a in sys.argv[1:] if not a.startswith("-")]
        with sync_playwright() as p:
            browser = p.chromium.launch(channel="msedge")
            for room in named or sorted(path.name[:-len("-pre.webp")] for path in OUT.glob("*-pre.webp")):
                tile(browser, room)
            browser.close()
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
