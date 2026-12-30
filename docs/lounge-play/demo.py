"""Try the Lounge's shared activities on this computer, with no live database.

    python docs/lounge-play/demo.py        then open http://localhost:8750/demo

Two copies of the real site sit side by side, each a different fan, sharing one
empty database that lives in memory and is gone when this stops. The site's own
API code runs inside the page (there is no Node on this computer); this file
gives it a database and serves the site's files. Nothing in the repository is changed and
nothing leaves this computer.
"""
import json
import re
import sqlite3
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]

# The calls live in app-lounge.js and app-3-panels.js themselves since Build 1228D.
HOOKS = []
LOADER = []


def hooked(text, pairs):
    for old, new in pairs:
        if text.count(old) != 1:
            raise SystemExit(f"The Lounge has changed: this is there {text.count(old)} times, not once:\n{old}")
        text = text.replace(old, new)
    return text


class Database:
    """Enough of Postgres for the API's own statements, over SQLite."""

    def __init__(self):
        self.lock = threading.Lock()
        self.db = sqlite3.connect(":memory:", check_same_thread=False, isolation_level=None)
        self.db.row_factory = sqlite3.Row
        for name, pick in (("GREATEST", max), ("LEAST", min)):
            self.db.create_function(name, -1, lambda *a, pick=pick: pick(x for x in a if x is not None))
        # One shared connection: every statement already waits for the one before it.
        self.db.create_function("hashtext", 1, lambda text: 0)
        self.db.create_function("pg_advisory_xact_lock", 1, lambda key: None)
        self.count = 0

    def run(self, sql, params):
        text = re.sub(r"\$(\d+)", r"?\1", sql)
        text = re.sub(r"::(?:int|bigint|text|boolean|regclass)\b", "", text)
        text = re.sub(r"= ?ANY\((\?\d+)\)", r"IN (SELECT value FROM json_each(\1))", text)
        text = re.sub(r"\b(UPDATE|DELETE FROM) (\w+) ([a-z])\b(?=\s)", r"\1 \2 AS \3", text)
        params = [json.dumps(p) if isinstance(p, (list, dict)) else p for p in params]
        if text in ("BEGIN", "COMMIT", "ROLLBACK"):
            return []
        # SQLite ignores column lengths, so widening one has nothing to do here.
        if re.match(r"\s*ALTER TABLE \w+ ALTER COLUMN \w+ TYPE VARCHAR\(\d+\)\s*$", text):
            return []
        add = re.match(r"\s*ALTER TABLE (\w+) ADD COLUMN IF NOT EXISTS (\w+)(.*)", text, re.S)
        with self.lock:
            self.count += 1
            if add:
                if add[2] in [r["name"] for r in self.db.execute(f"PRAGMA table_info({add[1]})")]:
                    return []
                text = f"ALTER TABLE {add[1]} ADD COLUMN {add[2]}{add[3]}"
            used = max([int(n) for n in re.findall(r"\?(\d+)", text)] or [0])
            return [dict(r) for r in self.db.execute(text, params[:used]).fetchall()]


DB = Database()
BOOT = '<script type="importmap">{"imports":{"node:crypto":"/docs/lounge-play/stub.js","pg":"/docs/lounge-play/stub.js"}}</script><script src="/docs/lounge-play/boot.js"></script>'


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass

    def reply(self, body, kind="application/json", status=200):
        data = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != "/sql":
            return self.reply("{}", status=404)
        ask = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        try:
            self.reply(json.dumps({"rows": DB.run(ask["sql"], ask["params"])}))
        except sqlite3.IntegrityError as error:
            self.reply(json.dumps({"error": str(error), "code": "23505"}))
        except sqlite3.Error as error:
            self.reply(json.dumps({"error": f"{error}: {ask['sql'][:200]}"}))

    def do_GET(self):
        path = self.path.split("?")[0]
        read = lambda name: (ROOT / name).read_text(encoding="utf-8")
        if path == "/demo":
            return self.reply((HERE / "demo.html").read_text(encoding="utf-8"), "text/html")
        if path == "/api-only":  # the API with no site around it, for the tests
            return self.reply("<!doctype html><title>api</title>" + BOOT, "text/html")
        if path in ("/", "/index.html"):
            page = read("index.html")
            return self.reply(page.replace("<head>", "<head>" + BOOT, 1), "text/html")
        if path == "/app-lounge.js":
            return self.reply(hooked(read("app-lounge.js"), HOOKS), "text/javascript")
        if path == "/app-3-panels.js":
            return self.reply(hooked((ROOT / "app-3-panels.js").read_text(encoding="utf-8", errors="replace"), LOADER), "text/javascript")
        # The hourly data files are not kept in the repository.
        if re.fullmatch(r"/\w+\.json", path) and not (ROOT / path[1:]).exists():
            return self.reply('{"matches":[],"groups":[],"generated":"2026-12-24T12:00:00Z"}')
        super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class Server(ThreadingHTTPServer):
    daemon_threads = True


def serve(port=8750):
    # Every request opens its own connection; keep a full burst of them waiting.
    Server.request_queue_size = 128
    return Server(("127.0.0.1", port), Handler)


if __name__ == "__main__":
    print("Open http://localhost:8750/demo   (Ctrl+C stops it)", flush=True)
    try:
        serve(int(sys.argv[1]) if len(sys.argv) > 1 else 8750).serve_forever()
    except KeyboardInterrupt:
        pass
