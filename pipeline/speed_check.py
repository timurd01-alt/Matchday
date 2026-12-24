"""Open the built site in a real browser and fail if a known cause of lag is back.

Usage: python pipeline/speed_check.py _site
       python pipeline/speed_check.py https://matchdayterminal.com/ [folder of changed files]

It counts work instead of timing it, so a slow runner cannot fail it:

1. Hidden pages rest. After every page has been visited, with a spinning
   profile ring left on each, a still page must not keep restyling.
   (1227H: a ring on the hidden Fans page cost every tab 60 restyles a second.)
2. The speed features are on. Parked pages keep their layout, and pages are
   built ahead of the first click. (1222W, 1222Y: both had switched off.)

tests/test_site_speed.py holds the rules that can be read from the source.

Exit 1 is a finding. A browser that will not start, or a page that never
loads, is a warning and exit 0: this check must not be able to hold back the
site for reasons of its own.
"""
import functools
import http.server
import os
import sys
import threading

VIEWS = ["matches", "pending", "results", "groups", "standings", "teams", "news", "learn",
         "score", "bracket", "community", "talk", "players", "workshop", "lounge"]
BUILT_AHEAD = {"matches", "groups", "news", "teams", "score", "results"}
MAX_IDLE_RESTYLES = 10  # a second; one endless animation gives 60, a still page 0-2
SECONDS = 3
RING = ("()=>document.querySelectorAll('.view').forEach(v=>{const r=document.createElement('i');"
        "r.className='pf-neon speedCheck';r.style.cssText='display:block;position:relative;width:60px;height:60px';"
        "v.append(r)})")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(folder):
    handler = functools.partial(Quiet, directory=folder)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}/"


def launch(p):
    wanted = os.environ.get("SPEED_CHECK_BROWSER")
    for channel in [wanted] if wanted else ["chrome", "msedge"]:
        try:
            return p.chromium.launch(channel=channel, headless=True)
        except Exception as error:  # noqa: BLE001 - try the next browser
            last = error
    raise last


def check(url, swap=None):
    from playwright.sync_api import sync_playwright
    problems = []
    with sync_playwright() as p:
        browser = launch(p)
        page = browser.new_page(viewport={"width": 1400, "height": 900})

        def route(r):
            name = r.request.url.split("?")[0].rsplit("/", 1)[-1]
            if r.request.method not in ("GET", "HEAD", "OPTIONS"):
                r.abort()  # a check never writes to the community API
            elif swap and name.endswith((".css", ".js")) and not name.startswith(("matchday-cfb", "team-form")) \
                    and r.request.url.startswith(url) and os.path.exists(os.path.join(swap, name)):
                r.fulfill(path=os.path.join(swap, name),
                          content_type="text/css" if name.endswith(".css") else "text/javascript")
            else:
                r.continue_()
        page.route("**/*", route)
        cdp = page.context.new_cdp_session(page)
        cdp.send("Performance.enable")

        def restyles():
            return next(m["value"] for m in cdp.send("Performance.getMetrics")["metrics"]
                        if m["name"] == "RecalcStyleCount")

        page.goto(url, wait_until="load")
        for _ in range(300):
            if page.evaluate("typeof LAST_OK!=='undefined'&&LAST_OK"):
                break
            page.wait_for_timeout(100)
        else:
            raise RuntimeError("the site's data did not load within 30 seconds")

        built = set()
        for _ in range(40):
            built = set(page.evaluate("Object.keys(VIEW_STAMPS)"))
            if BUILT_AHEAD <= built:
                break
            page.wait_for_timeout(500)
        if not BUILT_AHEAD <= built:
            problems.append("pages are no longer built ahead of the first click: " + ", ".join(sorted(BUILT_AHEAD - built)))

        for view in VIEWS:
            page.evaluate("v=>setView(v)", view)
            page.wait_for_timeout(350)
        page.evaluate(RING)
        for view in ("home", "learn"):
            page.evaluate("v=>setView(v)", view)
            page.evaluate("v=>document.querySelectorAll('#view-'+v+' .speedCheck').forEach(x=>x.remove())", view)
            page.wait_for_timeout(2500)
            before = restyles()
            page.wait_for_timeout(SECONDS * 1000)
            rate = (restyles() - before) / SECONDS
            running = page.evaluate(
                "()=>[...new Set(document.getAnimations().filter(a=>a.playState==='running'&&a.effect?.target?.closest('.viewParked'))"
                ".map(a=>(a.animationName||'animation')+' in #'+a.effect.target.closest('.viewParked').id))]")
            print(f"{view}: {rate:.0f} restyles a second while still; {len(running)} animations running in hidden pages")
            if rate > MAX_IDLE_RESTYLES or running:
                problems.append(f"{view} keeps working while nothing happens ({rate:.0f} restyles a second)"
                                + (": " + ", ".join(running[:6]) if running else ""))
        if page.evaluate("VIEW_PARK_DISPLAY") != "block":
            problems.append("hidden pages lose their layout, so every tab switch starts over (VIEW_PARK_DISPLAY)")
        browser.close()
    return problems


def main(argv):
    target = argv[0] if argv else "_site"
    try:
        url = target if target.startswith("http") else serve(target)
        problems = check(url, argv[1] if len(argv) > 1 else None)
    except Exception as error:  # noqa: BLE001 - see the docstring
        print(f"::warning::Speed check could not run: {str(error)[:300]}")
        return 0
    for problem in problems:
        print(f"::error::Lag check: {problem}")
    print("Speed check passed." if not problems else f"Speed check found {len(problems)} problem(s).")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
