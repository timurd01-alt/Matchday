"""Try the Lounge's shared activities on this computer, with no live database.

    python docs/lounge-play/demo.py        then open http://localhost:8750/demo

Two copies of the real site sit side by side, each a different fan, sharing one
empty database that lives in memory and is gone when this stops. The site's own
API code runs inside the page (there is no Node on this computer); this file
gives it a database and serves the site's files with the Lounge's new calls
(HOOKS below) put in on the way out. Nothing in the repository is changed and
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

# ---- The exact calls the Lounge makes. Each is (what is there now, what it
# becomes) in app-lounge.js as of 1227V; test_lounge_play.py checks they apply.
HOOKS = [
    # 1. Start it with the page, once the room's elements exist.
    ("  EMOTES.forEach(([k,n],i)=>{const b=btn('','',()=>{emote(k)",
     "  LoungePlay.start({mount:$$('stage'),post:(a,b)=>lbPost(a,{...who(),...b}),me:()=>MYPID||g_(()=>myProfileId())||'',name:myName,muted,tell,\n"
     "    cols:pid=>{const p=playFan(pid);return p&&cols(p)},face:pid=>{const p=playFan(pid);return p&&avatar(p)},act:(pid,k)=>{const p=playFan(pid);if(p)act(k,p)},fan:(g,pid,x,y,u,pose)=>{const p=playFan(pid);if(p)blit(g,sprite({...p,seat:null},false,false,false,0,pose||'',false),x,y,u)},\n"
     "    refresh:()=>{chatAt=0},look:()=>{regsAt=0},touch:()=>{touchedAt=Date.now()},changed:()=>{if(DESK==='room')drawSide();kick()}});\n"
     "  EMOTES.forEach(([k,n],i)=>{const b=btn('','',()=>{emote(k)"),
    ("let ring=null;\n", "let ring=null;\nconst playFan=pid=>pid&&(pid===MYPID||pid===g_(()=>myProfileId()))?me:regulars.find(p=>p.pid===pid)||null;\n"),
    # 2. In and out of a room.
    ("  JOINED=true;touchedAt=Date.now();", "  JOINED=true;LoungePlay.enter(HALL);touchedAt=Date.now();"),
    ("here(true);JOINED=false;", "here(true);JOINED=false;LoungePlay.enter(null);"),
    ("if(JOINED)here();if(say&&JOINED)", "if(JOINED){here();LoungePlay.enter(HALL)}if(say&&JOINED)"),
    # 3. What the room is doing comes with its chat, sooner while something is on.
    ("if(d?.ok)hear(d.messages||[]);", "if(d?.ok){hear(d.messages||[]);LoungePlay.hear(d.play)}"),
    ("const chatWait=()=>{const quiet", "const chatWait=()=>{if(LoungePlay.busy())return 4000;const quiet"),
    # 4. Drawn over the fans, at full speed while it moves.
    ("regulars].forEach(p=>sayBubble(g,p,now,said));",
     "regulars].forEach(p=>sayBubble(g,p,now,said));\n LoungePlay.paint(g,pid=>{const p=playFan(pid);if(!p||p===me&&!JOINED)return null;const b=bodyBox(p);return{x:b.x+b.w/2,y:Math.min(b.y,p.tag?p.tag.y:b.y)}},now,sc);"),
    ("function busy(now){return ", "function busy(now){return LoungePlay.moving(now)||"),
    # 5. A fan's body does what they are doing.
    (" if(!calm)regulars.forEach((p,i)=>{if(p.seat",
     " [me,...regulars].forEach(p=>{const d=LoungePlay.doing(p===me?MYPID:p.pid);if(d==='High five')p.em={k:d,t:now-300};else if(d==='Shoot'&&p!==me&&!calm&&!(p.em&&now-p.em.t<1700))p.em={k:d,t:now}});\n if(!calm)regulars.forEach((p,i)=>{if(p.seat"),
    # 6. Ways in: the fan card, a tap on a raised hand, the High five emote, the hoop.
    ("  box.append(btn('lgBtn wide','View full profile',()=>openProfile(f.pid)));placeFan()}",
     "  const two=el('div','lgRow');two.append(btn('lgBtn main',LoungePlay.waiting(f.pid)?'High five back':'High five',()=>{showFan(null);LoungePlay.five(f.pid)}),btn('lgBtn main','Pop-a-shot',()=>{showFan(null);LoungePlay.challenge(f.pid)}));\n"
     "  box.append(two,btn('lgBtn wide','View full profile',()=>openProfile(f.pid)));placeFan()}"),
    ("const p=spot(e),f=fanAt(p);if(f)return touch", "const p=spot(e),f=fanAt(p);if(f&&LoungePlay.waiting(f.pid))return LoungePlay.five(f.pid);if(f)return touch"),
    ("function emote(k){act(k);",
     "function emote(k){if(k==='High five'){const f=regulars.map(p=>[Math.hypot(p.x-me.x,p.y-me.y),p]).sort((a,b)=>a[0]-b[0])[0];if(f&&f[0]<4)return LoungePlay.five(f[1].pid)}act(k);"),
    ("function show(id){const pop=id==='hoops';", "function show(id){if(id==='hoops'){show(null);return LoungePlay.shoot()}const pop=false;"),
    # 7. The side panel.
    ("  if(had&&!p.contains(document.activeElement))$$('zone').focus();", "  p.prepend(LoungePlay.card());\n  if(had&&!p.contains(document.activeElement))$$('zone').focus();"),
]
# The two new files load with the Lounge (app-3-panels.js).
LOADER = [
    ("css.rel='stylesheet';css.href=matchdayAsset('lounge.css');js.src=matchdayAsset('app-lounge.js');",
     "css.rel='stylesheet';css.href=matchdayAsset('lounge.css');js.src=matchdayAsset('app-lounge.js');\n"
     "  const css2=css.cloneNode(),js2=document.createElement('script');css2.href=matchdayAsset('lounge-play.css');js2.src=matchdayAsset('lounge-play.js');"),
    ("Promise.all([ready(css),ready(js)])", "Promise.all([ready(css),ready(css2),ready(js2)]).then(()=>ready(js))"),
]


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
        self.count = 0

    def run(self, sql, params):
        text = re.sub(r"\$(\d+)", r"?\1", sql)
        text = re.sub(r"::(?:int|bigint|text|boolean|regclass)\b", "", text)
        text = re.sub(r"= ?ANY\((\?\d+)\)", r"IN (SELECT value FROM json_each(\1))", text)
        text = re.sub(r"\b(UPDATE|DELETE FROM) (\w+) ([a-z])\b(?=\s)", r"\1 \2 AS \3", text)
        params = [json.dumps(p) if isinstance(p, (list, dict)) else p for p in params]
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
