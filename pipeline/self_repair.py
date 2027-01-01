"""Notice a failed job, run the repair for it, and tell the owner when that is not enough.

    python pipeline/self_repair.py            # needs gh and GH_TOKEN; --dry-run only prints

The engine timer runs this about every fifteen minutes. Three faults are known:

- played games still have no result: run the finals job, which reads the official
  scores again (at most twice, then ask for help);
- the site refresh, or the finals job, stopped with an error: run it again, once;
- a game locked without the engine's last look: nothing can be done after a lock,
  so it only asks for help.

Asking for help is one GitHub issue, "Matchday needs a hand", closed again when all
is well. It never writes a score, a pick or any file: a repair only starts a job
that already exists. A quiet site produces no action at all.
"""
import datetime as dt
import json
import os
import subprocess
import sys
import urllib.request

import engine_timer

REFRESH, FINALS = "deploy.yml", "publish-snapshot.yml"
NAMES = {REFRESH: "The hourly site refresh", FINALS: "The job that reads final scores"}
TITLE = "Matchday needs a hand"
STALE = "stale"      # the refresh worked, and then said a played game has no result
BROKEN = "broken"    # the job itself failed, so nothing new was published
FINALS_TRIES = 2     # score repairs that did not help before asking for help
BROKEN_TRIES = 3     # failures in a row before asking for help
SAME_LOOK = dt.timedelta(minutes=45)
JUST_LOCKED = dt.timedelta(minutes=30)
LIVE = "https://matchday-lake-omega.vercel.app/api/live?picks=1"
ORIGIN = "https://matchdayterminal.com"


def when(text):
    return dt.datetime.fromisoformat(text.replace("Z", "+00:00"))


def finished(runs):
    """Newest first, without the runs GitHub cancelled to make room for another."""
    done = [r for r in runs if r["status"] == "completed" and r["conclusion"] in ("success", "failure", "timed_out")]
    return sorted(done, key=lambda r: r["createdAt"], reverse=True)


def failing(runs):
    """The unbroken row of failures at the top of the list."""
    row = []
    for run in runs:
        if run["conclusion"] == "success":
            break
        row.append(run)
    return row


def busy(runs):
    return any(r["status"] != "completed" for r in runs)


def decide(refresh, finals, kind):
    """(jobs to start, problems to report). `kind(run)` says STALE or BROKEN."""
    start, problems = [], []
    for name, runs in ((REFRESH, refresh), (FINALS, finals)):
        row = failing(finished(runs))
        if not row or (name == REFRESH and kind(row[0]) == STALE):
            continue
        if len(row) >= BROKEN_TRIES:
            problems.append(f"{NAMES[name]} has failed {len(row)} times in a row.")
        elif len(row) == 1 and not busy(runs):
            start.append(name)
    # A push does not check the scores, so it neither starts nor ends this row.
    checked = [r for r in finished(refresh) if r["event"] != "push"]
    row = failing(checked)
    if row and kind(row[0]) == STALE:
        since = row[-1]["createdAt"]
        tries = [r for r in finished(finals) if r["conclusion"] == "success" and r["createdAt"] > since]
        if any(r["createdAt"] > row[0]["createdAt"] for r in tries):
            pass  # the next refresh will say whether that one worked
        elif len(tries) >= FINALS_TRIES:
            problems.append(f"Played games still have no result after {len(tries)} tries at reading the official scores.")
        elif not busy(finals) and FINALS not in start:
            start.append(FINALS)
    return start, problems


def just_locked(kickoffs, now):
    """Locks of the last half hour. None means there is no look to check, so the database is left asleep:
    asking it every quarter hour, day and night, would use over half of its free hours."""
    return [k - engine_timer.LOCK for k in kickoffs if now - JUST_LOCKED <= k - engine_timer.LOCK <= now]


def missed_look(kickoffs, sent, now):
    """Problems: games locked in the last half hour, but the fresh win chances are older."""
    late = [lock for lock in just_locked(kickoffs, now) if sent < lock - SAME_LOOK]
    return [f"{len(late)} game(s) locked without the engine's last look."] if late else []


def gh(*args):
    done = subprocess.run(["gh", *args], capture_output=True, text=True, timeout=60)
    if done.returncode:
        raise RuntimeError(f"gh {args[0]} {args[1]}: {done.stderr.strip()[:200]}")
    return done.stdout


def main(dry=False):
    repo = os.environ["GITHUB_REPOSITORY"]

    def runs(name):
        return json.loads(gh("run", "list", "-R", repo, "-w", name, "-L", "30",
                             "--json", "databaseId,createdAt,event,status,conclusion,url"))

    def kind(run):
        jobs = json.loads(gh("run", "view", str(run["databaseId"]), "-R", repo, "--json", "jobs"))["jobs"]
        bad = {j["name"] for j in jobs if j["conclusion"] not in ("success", "skipped")}
        return STALE if bad == {"freshness-alarm"} else BROKEN

    refresh, finals = runs(REFRESH), runs(FINALS)
    start, problems = decide(refresh, finals, kind)
    try:
        now, games = dt.datetime.now(dt.timezone.utc), engine_timer.kickoffs()
        if just_locked(games, now):
            ask = urllib.request.Request(LIVE, headers={"Origin": ORIGIN, "User-Agent": "matchday-self-repair"})
            with urllib.request.urlopen(ask, timeout=20) as answer:
                live = json.load(answer)
            if live.get("ok"):
                sent = dt.datetime.fromtimestamp(live["at"] / 1000, dt.timezone.utc)
                problems += missed_look(games, sent, now)
    except Exception as exc:  # the site check already reports a service that is down
        print(f"fresh win chances not checked: {type(exc).__name__}")
    for name in start:
        print(f"repair: starting {name}")
        if not dry:
            gh("workflow", "run", name, "-R", repo, "--ref", "main")
    for line in problems:
        print(f"needs a hand: {line}")
    if not start and not problems:
        print("nothing to repair")
    if dry:
        return
    found = json.loads(gh("issue", "list", "-R", repo, "--state", "open", "--author", "app/github-actions",
                          "--limit", "50", "--json", "number,title"))
    number = next((str(i["number"]) for i in found if i["title"] == TITLE), None)
    if problems and not number:  # already open: stay quiet, so a long problem is one email
        latest = [finished(r)[0]["url"] for r in (refresh, finals) if finished(r)]
        gh("issue", "create", "-R", repo, "--title", TITLE, "--body",
           "\n".join(["The automatic repair could not fix this:", ""] + [f"- {p}" for p in problems]
                     + ["", "Latest runs:"] + [f"- {u}" for u in latest]))
    # A refresh that is still failing keeps the issue open until it passes.
    elif number and not problems and not start and not failing(finished(refresh)) and not failing(finished(finals)):
        gh("issue", "close", number, "-R", repo, "--comment", "Working again.")


if __name__ == "__main__":
    main(dry="--dry-run" in sys.argv)
