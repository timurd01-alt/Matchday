"""Matchday stream overlays: the local server OBS reads from.

    python overlays/serve.py            # then open http://127.0.0.1:8797/overlays/studio.html

It does three things, all on this machine only (it binds to 127.0.0.1):
  - serves the overlay pages and the team logos, and nothing else in the repo;
  - rebuilds `overlays/data/` from Matchday's published data every 30 minutes
    (build_overlay_data.py; no provider quota is spent);
  - holds the studio's "on air" state, so overlays already in OBS switch game or
    show and hide without anyone touching OBS. Overlays poll GET /overlays/state;
    the studio writes it with POST, from this server's own pages only.

Live scores do not pass through here: the overlays read Matchday's live relay
(api/live.js), which answers localhost pages.
"""

from __future__ import annotations

import json
import mimetypes
import pathlib
import sys
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT))

import build_overlay_data  # noqa: E402

HOST, PORT = "127.0.0.1", 8797
REBUILD_SECONDS = 30 * 60
MAX_STATE_BYTES = 4096
LAYERS = ("bug", "ticker", "matchup", "final")
# The bug and the ticker sit apart; the matchup and final card are brought on when wanted.
DEFAULT_STATE = {"sport": "ncaam", "game": "auto", "show": {"bug": True, "ticker": True, "matchup": False, "final": False}, "rev": 0}
# Only these folders are served; everything else in the repository stays private.
SERVED = {"overlays": HERE, "team-logos": ROOT / "social" / "logos-web"}
STATE_FILE = HERE / "data" / "state.json"

_state_lock = threading.Lock()
_build_status = {"ok": None, "at": None, "error": ""}


def load_state() -> dict:
    try:
        saved = json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        saved = {}
    return clean_state(saved, DEFAULT_STATE)


def clean_state(incoming: object, current: dict) -> dict:
    """Accept only known keys with sane values; anything else keeps the current value."""
    state = json.loads(json.dumps(current))
    if not isinstance(incoming, dict):
        return state
    if incoming.get("sport") in ("ncaam", "ncaaf"):
        state["sport"] = incoming["sport"]
    game = incoming.get("game")
    if isinstance(game, str) and 0 < len(game) <= 64 and all(c.isalnum() or c in "-_" for c in game):
        state["game"] = game
    show = incoming.get("show")
    if isinstance(show, dict):
        for name in LAYERS:
            if isinstance(show.get(name), bool):
                state["show"][name] = show[name]
    return state


def rebuild_forever() -> None:
    while True:
        try:
            build_overlay_data.build(HERE / "data")
            _build_status.update(ok=True, at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), error="")
        except (Exception, SystemExit) as error:  # keep serving the last good files
            _build_status.update(ok=False, at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), error=str(error)[:200])
        time.sleep(REBUILD_SECONDS)


class Handler(BaseHTTPRequestHandler):
    server_version = "MatchdayOverlays/1.0"
    state: dict = {}

    def log_message(self, fmt, *args):  # quiet: OBS polls every two seconds
        if not str(args[0] if args else "").startswith(("GET /overlays/state", "GET /overlays/data")):
            sys.stderr.write("%s - %s\n" % (self.log_date_time_string(), fmt % args))

    def _send(self, status: int, body: bytes, kind: str, cache: str = "no-store") -> None:
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, status: int, payload: dict) -> None:
        self._send(status, json.dumps(payload).encode("utf-8"), "application/json; charset=utf-8")

    def _local_host(self) -> bool:
        # Refuse a page reached through another host name (DNS rebinding).
        return self.headers.get("Host", "") in (f"{HOST}:{PORT}", f"localhost:{PORT}")

    def do_GET(self) -> None:  # noqa: N802
        if not self._local_host():
            return self._json(HTTPStatus.FORBIDDEN, {"error": "use http://127.0.0.1:%d" % PORT})
        path = self.path.split("?", 1)[0].split("#", 1)[0]
        if path in ("/", "/overlays", "/overlays/"):
            self.send_response(HTTPStatus.FOUND)
            self.send_header("Location", "/overlays/studio.html")
            self.end_headers()
            return None
        if path == "/overlays/state":
            with _state_lock:
                return self._json(HTTPStatus.OK, {**Handler.state, "build": _build_status})
        parts = [p for p in path.split("/") if p]
        if len(parts) < 2 or parts[0] not in SERVED or any(p.startswith(".") or "\\" in p for p in parts):
            return self._send(HTTPStatus.NOT_FOUND, b"not found", "text/plain; charset=utf-8")
        base = SERVED[parts[0]].resolve()
        target = base.joinpath(*parts[1:]).resolve()
        if base not in target.parents or not target.is_file() or target.suffix == ".py":
            return self._send(HTTPStatus.NOT_FOUND, b"not found", "text/plain; charset=utf-8")
        kind = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if kind.startswith("text/") or kind in ("application/javascript", "application/json"):
            kind += "; charset=utf-8"
        cache = "max-age=86400" if parts[0] == "team-logos" else "no-cache"
        return self._send(HTTPStatus.OK, target.read_bytes(), kind, cache)

    def do_POST(self) -> None:  # noqa: N802
        if self.path.split("?", 1)[0] != "/overlays/state":
            return self._send(HTTPStatus.NOT_FOUND, b"not found", "text/plain; charset=utf-8")
        origin = self.headers.get("Origin", "")
        # Only the studio served from here may change what is on air. A JSON body
        # also forces any other site's request through a preflight this server refuses.
        if (not self._local_host() or origin not in (f"http://{HOST}:{PORT}", f"http://localhost:{PORT}")
                or not self.headers.get("Content-Type", "").startswith("application/json")):
            return self._json(HTTPStatus.FORBIDDEN, {"error": "forbidden"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if not 0 < length <= MAX_STATE_BYTES:
            return self._json(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, {"error": "too large"})
        try:
            incoming = json.loads(self.rfile.read(length).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return self._json(HTTPStatus.BAD_REQUEST, {"error": "not json"})
        with _state_lock:
            state = clean_state(incoming, Handler.state)
            state["rev"] = int(Handler.state.get("rev", 0)) + 1
            Handler.state = state
            try:
                STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
                STATE_FILE.write_text(json.dumps(state), encoding="utf-8")
            except OSError:
                pass
            return self._json(HTTPStatus.OK, state)


def main() -> int:
    Handler.state = load_state()
    if not (HERE / "data" / "ncaam.json").exists():
        print("Building overlay data for the first time...")
        build_overlay_data.build(HERE / "data")
    threading.Thread(target=rebuild_forever, daemon=True).start()
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Matchday overlays: open http://{HOST}:{PORT}/overlays/studio.html  (Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
