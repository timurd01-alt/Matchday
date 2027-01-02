"""Matchday status board: one page that answers "is everything OK?".

Read-only, and light on the disk. It never opens the engine database (file
times only), never runs a refresh, and never writes anywhere except its own
page. It gathers, in parallel:

  - the live site's data freshness (matchdayterminal.com data_<sport>.json)
  - GitHub: the deploy workflow's runs, and the last ship / daily-scorecard
    commits of the engine's picks file (gh CLI, already signed in on this PC)
  - Windows: the Matchday scheduled tasks, unexpected shutdowns in the
    last 7 days, free space on C: (one PowerShell call)
  - the engine database's last write, the newest ship logs, this week's ballot

and writes automation/logs/status-board.html. `--open` opens it.

Run from the Desktop button "Matchday Status", or:
    python automation/status_board.py --open
"""
from __future__ import annotations

import argparse
import html
import json
import os
import re
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
HOME = Path(os.environ.get("USERPROFILE") or Path.home())
DESKTOP = HOME / "Desktop"
MATCHDAY_ENGINE = Path(os.environ.get("MATCHDAY_ENGINE_ROOT") or DESKTOP / "MatchdayEngine")
PUBLISHER = HOME / "Matchday Publisher"
SITE = "https://matchdayterminal.com"
OUT = REPO / "automation" / "logs" / "status-board.html"

LEVELS = ("bad", "warn", "ok", "info")
# Disabled on purpose; reporting them as "turned off" every time is noise.
RETIRED_TASKS = {"Matchday Terminal Engine QB Injury Experiment", "Matchday Terminal Engine Weekly Top 25"}
# Windows Task Scheduler result codes, in plain words.
TASK_RESULTS = {
    0: "finished OK",
    0x41301: "running now",
    0x41303: "has never run",
    0x41306: "was stopped by someone",
    0xC000013A: "stopped early (window closed or PC shut down mid-run)",
    0x8004131F: "skipped: the previous run was still going",
    0x800710E0: "refused to start (a condition such as battery power was not met)",
}


@dataclass
class Check:
    section: str
    name: str
    level: str  # bad | warn | ok | info
    text: str
    when: datetime | None = None


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def parse_time(value: str | None) -> datetime | None:
    if not value:
        return None
    text = value.strip().replace("Z", "+00:00")
    # PowerShell's round-trip format carries 7 fractional digits.
    text = re.sub(r"(\.\d{6})\d+", r"\1", text)
    try:
        dt = datetime.fromisoformat(text)
    except ValueError:
        return None
    return dt if dt.tzinfo else dt.astimezone()


def ago(dt: datetime | None, now: datetime | None = None) -> str:
    if dt is None:
        return "never"
    seconds = ((now or now_utc()) - dt).total_seconds()
    if seconds < 0:
        return "just now"
    if seconds < 90:
        return "just now"
    if seconds < 3600:
        return f"{round(seconds / 60)} min ago"
    if seconds < 48 * 3600:
        return f"{round(seconds / 3600)} h ago"
    return f"{round(seconds / 86400)} days ago"


def by_age(dt: datetime | None, warn_h: float, bad_h: float, now: datetime | None = None) -> str:
    if dt is None:
        return "bad"
    hours = ((now or now_utc()) - dt).total_seconds() / 3600
    return "ok" if hours < warn_h else "warn" if hours < bad_h else "bad"


def run(cmd: list[str], timeout: int = 40) -> str:
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8",
                          errors="replace", timeout=timeout, creationflags=flags)
    if proc.returncode != 0:
        tail = (proc.stderr or proc.stdout).strip().splitlines()
        raise RuntimeError(tail[-1] if tail else f"{cmd[0]} exited {proc.returncode}")
    return proc.stdout


def in_season(sport: str, today: datetime) -> bool:
    month = today.month
    if sport == "ncaaf":  # late August through the title game in January
        return month >= 8 or month == 1
    return month >= 11 or month <= 4  # ncaam: November through April


# ---------------------------------------------------------------- the site

SPORTS = (("ncaaf", "College football"), ("ncaam", "College basketball"))


def site_checks() -> list[Check]:
    checks = []
    quota_blocked = set()
    for sport, label in SPORTS:
        req = urllib.request.Request(f"{SITE}/data_{sport}.json",
                                     headers={"User-Agent": "matchday-status-board"})
        with urllib.request.urlopen(req, timeout=25) as resp:
            payload = json.load(resp)
        # The publisher adds finals and upcoming games without a full rebuild
        # and stamps results_updated when it does, so take the newer stamp.
        stamps = [t for t in (parse_time(payload.get("updated")),
                              parse_time(payload.get("results_updated"))) if t]
        updated = max(stamps) if stamps else None
        level = by_age(updated, 30, 72) if in_season(sport, datetime.now()) else "info"
        checks.append(Check("Live site", f"{label} data", level,
                            f"Site data last changed {ago(updated)}.", updated))
        freshness = payload.get("source_freshness") or {}
        quota_blocked.update(freshness.get("quota_blocked_providers") or [])
    if quota_blocked:
        names = ", ".join(sorted(p.upper() for p in quota_blocked))
        checks.append(Check("Live site", "Provider calls", "info",
                            f"{names} out of free calls this period; the site is using cached data "
                            "and free fallbacks until the allowance resets."))
    return checks


def plan_checks() -> list[Check]:
    """How full the free plans are (pipeline/usage_check.py has the same rule)."""
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
    import usage_check
    report = json.loads(usage_check.fetch(usage_check.URL)[1])
    found = usage_check.problems(report)
    return [Check("Live site", "Free plans", "warn" if found else "ok",
                  "; ".join(found) + "." if found else
                  f"About {report['awakeHours']:g} of {report['freeHours']} free database hours used this month.")]


# ------------------------------------------------------------------ GitHub

def repo_slug() -> str:
    url = run(["git", "-C", str(REPO), "remote", "get-url", "origin"]).strip()
    match = re.search(r"github\.com[:/](.+?)(?:\.git)?$", url)
    if not match:
        raise RuntimeError(f"origin is not a GitHub remote: {url}")
    return match.group(1)


def deploy_checks(slug: str) -> list[Check]:
    # publish-snapshot.yml is the live publisher (deploy.yml was retired
    # 2026-12-14). It runs on push, every 3 hours, and when the hourly
    # refresh task dispatches it.
    runs = json.loads(run(["gh", "run", "list", "-R", slug, "--workflow", "publish-snapshot.yml",
                           "-L", "30", "--json", "status,conclusion,createdAt,event"]))
    checks = []
    done = [r for r in runs if r.get("status") == "completed"]
    if done:
        latest = done[0]
        when = parse_time(latest["createdAt"])
        failed = sum(1 for r in done[:10] if r.get("conclusion") not in ("success", "skipped", "cancelled"))
        if latest.get("conclusion") == "success":
            level = "ok" if failed == 0 else "warn"
            text = "Last publish succeeded." + (f" {failed} of the last 10 failed." if failed else "")
        else:
            level, text = "bad", f"Last publish ended: {latest.get('conclusion')}. Open GitHub Actions to see why."
        checks.append(Check("Publishing", "Site publish", level, text, when))
    # Timed runs: the 3-hour schedule plus the hourly task's dispatches.
    timed = [r for r in done if r.get("event") in ("schedule", "workflow_dispatch")]
    when = parse_time(timed[0]["createdAt"]) if timed else None
    level = by_age(when, 4, 12)
    text = f"Last timed data refresh started {ago(when)}."
    if timed and timed[0].get("conclusion") != "success":
        level, text = "bad", text[:-1] + f" and ended: {timed[0].get('conclusion')}."
    failed = sum(1 for r in timed[:10] if r.get("conclusion") == "failure")
    if failed:
        text += f" {failed} of the last {min(10, len(timed))} failed."
    checks.append(Check("Publishing", "Timed data refresh", level, text, when))
    return checks


def handoff_checks(slug: str, today: datetime) -> list[Check]:
    # Newest first. The PC ships the file under its old name.
    commits = [c for name in ("engine_picks.json",)
               for c in json.loads(run(["gh", "api", f"repos/{slug}/commits?path={name}&per_page=40"]))]
    found: dict[str, datetime] = {}
    for c in commits:
        message = c["commit"]["message"].splitlines()[0]
        for prefix in ("Sunday ship", "Daily scorecard"):
            if message.startswith(prefix) and prefix not in found:
                found[prefix] = parse_time(c["commit"]["committer"]["date"])
    ship = found.get("Sunday ship")
    level = by_age(ship, 8 * 24, 15 * 24) if in_season("ncaaf", today) else "info"
    checks = [Check("Publishing", "Weekly ship (ratings, picks)", level,
                    f"Last weekly ship reached the site {ago(ship)}.", ship)]
    # The weekly ship grades the week too, so either commit counts.
    card = max((t for t in (found.get("Daily scorecard"), ship) if t), default=None)
    level = by_age(card, 30, 8 * 24) if in_season("ncaam", today) else "info"
    checks.append(Check("Publishing", "Basketball grading", level,
                        f"Graded basketball cards last published {ago(card)}.", card))
    return checks


def github_checks() -> list[Check]:
    slug = repo_slug()
    today = datetime.now()
    return deploy_checks(slug) + handoff_checks(slug, today)


# ----------------------------------------------------------------- Windows

PS_SCRIPT = r"""
$ErrorActionPreference = 'SilentlyContinue'
function T($d) { if ($d -and $d.Year -gt 2000) { $d.ToString('o') } else { $null } }
$tasks = @(Get-ScheduledTask | Where-Object { $_.TaskName -match 'Matchday' } | ForEach-Object {
    $i = $_ | Get-ScheduledTaskInfo
    [ordered]@{ name = $_.TaskName; state = [string]$_.State; last = (T $i.LastRunTime);
                result = [int64]$i.LastTaskResult; next = (T $i.NextRunTime) } })
$crashes = @(Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 41; StartTime = (Get-Date).AddDays(-7) } |
    ForEach-Object { $_.TimeCreated.ToString('o') })
$c = Get-PSDrive C
[ordered]@{ tasks = $tasks; crashes = $crashes; free = [int64]$c.Free; used = [int64]$c.Used } | ConvertTo-Json -Depth 4 -Compress
"""


def describe_result(code: int) -> str:
    return TASK_RESULTS.get(code & 0xFFFFFFFF, f"failed (code 0x{code & 0xFFFFFFFF:X})")


def task_check(task: dict) -> Check:
    name, state = task["name"], task.get("state", "")
    last = parse_time(task.get("last"))
    code = int(task.get("result") or 0) & 0xFFFFFFFF
    result = describe_result(code)
    if state == "Disabled":
        tail = f" Last run {ago(last)}: {result}." if last else ""
        return Check("This PC", name, "warn", f"Turned off.{tail}", last)
    if state == "Running":
        return Check("This PC", name, "ok", "Running now.", last)
    if last is None:
        return Check("This PC", name, "info", "On; has not run yet.", None)
    level = "ok" if code in (0, 0x41301) else "warn"
    return Check("This PC", name, level, f"On. Last run {ago(last)}: {result}.", last)


def windows_checks() -> list[Check]:
    data = json.loads(run(["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", PS_SCRIPT], 90))
    tasks = data.get("tasks") or []
    if isinstance(tasks, dict):
        tasks = [tasks]
    live = sorted((t for t in tasks if t["name"] not in RETIRED_TASKS), key=lambda t: t["name"])
    checks = [task_check(t) for t in live]
    retired = sorted(t["name"] for t in tasks if t["name"] in RETIRED_TASKS)
    if retired:
        checks.append(Check("This PC", "Retired tasks", "info", f"{', '.join(retired)}: off on purpose."))
    crashes = sorted(filter(None, (parse_time(t) for t in data.get("crashes") or [])))
    if crashes:
        checks.append(Check("This PC", "Unexpected shutdowns", "bad",
                            f"{len(crashes)} in the last 7 days; most recent {ago(crashes[-1])}.", crashes[-1]))
    else:
        checks.append(Check("This PC", "Unexpected shutdowns", "ok", "None in the last 7 days."))
    free_gb = (data.get("free") or 0) / 1e9
    level = "ok" if free_gb >= 50 else "warn" if free_gb >= 20 else "bad"
    checks.append(Check("This PC", "Free space on C:", level, f"{free_gb:.0f} GB free."))
    return checks


# ------------------------------------------------------------------ engine

def engine_db_path() -> Path:
    env = MATCHDAY_ENGINE / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8", errors="replace").splitlines():
            key, _, value = line.partition("=")
            if key.strip() == "MATCHDAY_ENGINE_DB" and value.strip():
                return Path(value.strip().strip('"'))
    return Path(r"C:\MatchdayEngineData\matchday_engine.sqlite3")


def engine_checks() -> list[Check]:
    db = engine_db_path()
    if not db.exists():
        return [Check("Engine", "Engine database", "bad", f"Not found at {db}.")]
    times = [datetime.fromtimestamp(p.stat().st_mtime, timezone.utc)
             for p in (db, Path(f"{db}-wal"), Path(f"{db}-shm")) if p.exists()]
    last = max(times)
    size_gb = db.stat().st_size / 1e9
    checks = [Check("Engine", "Data poller", by_age(last, 0.25, 3),
                    f"Engine database last written {ago(last)} ({size_gb:.0f} GB).", last)]
    compact = db.with_name(db.stem + ".compact" + db.suffix)
    if compact.exists():
        checks.append(Check("Engine", "Compacted copy", "info",
                            f"{compact.name} ({compact.stat().st_size / 1e9:.0f} GB) is ready "
                            "but not swapped in."))
    return checks


# ------------------------------------------------------------- ship logs

def parse_ship_log(text: str, modified: datetime, now: datetime | None = None) -> tuple[str, str]:
    """Return (level, sentence) for one sunday_ship.ps1 log."""
    lines = [line.rstrip() for line in text.splitlines() if line.strip()]
    for line in reversed(lines):
        if re.match(r"^\d\d:\d\d:\d\d shipped ", line):
            sha = line.split()[2].rstrip(";")
            return "ok", f"Shipped {sha}."
        if "nothing changed; site already current" in line or "already shipped; nothing to do" in line:
            return "ok", "Nothing new to ship; the site was already current."
        if "not pushed (-NoPush)" in line:
            return "info", "Test run: committed but not pushed."
    steps = [line.split("== ", 1)[1] for line in lines if re.match(r"^\d\d:\d\d:\d\d == ", line)]
    step = steps[-1] if steps else "start-up"
    if ((now or now_utc()) - modified) < timedelta(minutes=10):
        return "info", f"Running now (at: {step})."
    return "bad", f"Stopped during \u201c{step}\u201d and published nothing."


def ship_log_checks() -> list[Check]:
    checks = []
    # The Publisher clone's own ship logs belong to the daily scorecard run,
    # which daily-scorecard.log already summarises below.
    for label, folder in (("Desktop ship", REPO / "automation" / "logs"),):
        logs = sorted(folder.glob("sunday-ship-*.log")) if folder.exists() else []
        if not logs:
            continue
        newest = logs[-1]
        modified = datetime.fromtimestamp(newest.stat().st_mtime, timezone.utc)
        level, text = parse_ship_log(newest.read_text(encoding="utf-8-sig", errors="replace"), modified)
        week_ago = now_utc() - timedelta(days=7)
        earlier = [p for p in logs[-30:-1]
                   if datetime.fromtimestamp(p.stat().st_mtime, timezone.utc) > week_ago]
        stopped = sum(1 for p in earlier
                      if parse_ship_log(p.read_text(encoding="utf-8-sig", errors="replace"),
                                        datetime.fromtimestamp(p.stat().st_mtime, timezone.utc))[0] == "bad")
        if stopped:
            text += f" {stopped} earlier run{'s' if stopped > 1 else ''} this week stopped early."
        checks.append(Check("Publishing", f"{label}: newest log", level, text, modified))
    daily = PUBLISHER / "automation" / "logs" / "daily-scorecard.log"
    if daily.exists():
        finished = [l for l in daily.read_text(encoding="utf-8-sig", errors="replace").splitlines()
                    if " finished exit=" in l]
        if finished:
            runs = [m for m in (re.match(r"^(\S+ \S+) finished exit=(\d+)", l) for l in finished) if m]
            if runs:
                when = parse_time(runs[-1].group(1).replace(" ", "T"))
                code = runs[-1].group(2)
                text = "Last run finished OK." if code == "0" else f"Last run failed (exit {code})."
                week_ago = now_utc() - timedelta(days=7)
                failed = sum(1 for m in runs[:-1] if m.group(2) != "0"
                             and (parse_time(m.group(1).replace(" ", "T")) or week_ago) > week_ago)
                if failed:
                    text += f" {failed} earlier run{'s' if failed > 1 else ''} this week failed."
                checks.append(Check("Publishing", "Daily scorecard run", "ok" if code == "0" else "bad", text, when))
    return checks


# ------------------------------------------------------------------ ballot

def ballot_checks() -> list[Check]:
    today = datetime.now()
    sunday = (today - timedelta(days=(today.weekday() + 1) % 7)).date()
    checks = []
    for sport, label in SPORTS:
        folder = MATCHDAY_ENGINE / "ballots" / sport
        target = folder / f"{sunday.isoformat()}.txt"
        if target.exists():
            checks.append(Check("Publishing", f"{label} ballot", "ok",
                                f"This week's ballot ({sunday:%b %d}) is written."))
            continue
        files = sorted(folder.glob("*.txt")) if folder.exists() else []
        if not files:
            checks.append(Check("Publishing", f"{label} ballot", "info", "No ballot on file for this sport."))
            continue
        level = "warn" if in_season(sport, today) else "info"
        checks.append(Check("Publishing", f"{label} ballot", level,
                            f"No ballot for {sunday:%b %d} yet; the site keeps {files[-1].stem}'s."))
    return checks


def checkout_checks() -> list[Check]:
    branch = run(["git", "-C", str(REPO), "rev-parse", "--abbrev-ref", "HEAD"]).strip()
    behind = run(["git", "-C", str(REPO), "rev-list", "--count", "HEAD..origin/main"]).strip()
    if branch == "main" and behind == "0":
        return [Check("Publishing", "Matchday folder on Desktop", "ok", "On main and up to date (as of last fetch).")]
    return [Check("Publishing", "Matchday folder on Desktop", "info",
                  f"On branch {branch}, {behind} commits behind main (as of last fetch). "
                  "The Sunday ship runs its script from this folder.")]


# -------------------------------------------------------------------- page

COLLECTORS = (("Live site", site_checks), ("Live site", plan_checks), ("Publishing", github_checks), ("Publishing", ship_log_checks),
              ("Publishing", ballot_checks), ("Engine", engine_checks), ("This PC", windows_checks),
              ("Publishing", checkout_checks))
SECTION_ORDER = ("Live site", "Publishing", "Engine", "This PC")


def collect() -> list[Check]:
    checks: list[Check] = []
    with ThreadPoolExecutor(max_workers=len(COLLECTORS)) as pool:
        futures = [(section, fn.__name__, pool.submit(fn)) for section, fn in COLLECTORS]
        for section, name, future in futures:
            try:
                checks.extend(future.result())
            except Exception as exc:  # a broken source is itself a finding
                checks.append(Check(section, name.replace("_checks", "").replace("_", " ").capitalize(),
                                    "warn", f"Couldn't check: {exc}"))
    return checks


def render(checks: list[Check], checked_at: datetime) -> str:
    esc = html.escape
    problems = [c for c in checks if c.level in ("bad", "warn")]
    problems.sort(key=lambda c: LEVELS.index(c.level))
    if not problems:
        headline, tone = "Everything looks fine", "ok"
    else:
        n = len(problems)
        headline = f"{n} thing{'s' if n > 1 else ''} need{'' if n > 1 else 's'} a look"
        tone = "bad" if any(c.level == "bad" for c in problems) else "warn"

    def row(c: Check) -> str:
        when = f'<time>{esc(c.when.astimezone().strftime("%a %b %d, %I:%M %p").replace(" 0", " "))}</time>' if c.when else ""
        return (f'<li class="{c.level}"><span class="dot" aria-hidden="true"></span>'
                f'<span class="sr">{c.level}: </span><b>{esc(c.name)}</b>'
                f'<span class="txt">{esc(c.text)}</span>{when}</li>')

    sections = []
    for section in SECTION_ORDER:
        rows = [c for c in checks if c.section == section]
        if rows:
            sections.append(f'<section><h2>{esc(section)}</h2><ul>{"".join(map(row, rows))}</ul></section>')
    attention = ""
    if problems:
        attention = f'<section class="attn"><h2>Needs a look</h2><ul>{"".join(map(row, problems))}</ul></section>'
    stamp = checked_at.astimezone().strftime("%a %b %d, %I:%M %p").replace(" 0", " ")
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Matchday status: {esc(headline)}</title>
<style>
:root {{ color-scheme: light dark; --bg:#f6f7f8; --card:#fff; --fg:#16181b; --muted:#5d636b; --line:#e3e6ea;
  --ok:#1e8e4a; --warn:#b26a00; --bad:#c62828; --info:#8a9099; }}
@media (prefers-color-scheme: dark) {{ :root {{ --bg:#0f1113; --card:#181b1f; --fg:#eceef0; --muted:#a3a9b1;
  --line:#2a2f35; --ok:#4cc27a; --warn:#f0a83a; --bad:#ff6b6b; --info:#7d848d; }} }}
* {{ box-sizing: border-box; }}
body {{ margin:0; background:var(--bg); color:var(--fg); font:15px/1.45 system-ui, "Segoe UI", sans-serif; }}
main {{ max-width:1400px; margin:0 auto; padding:24px 20px 32px; }}
h1 {{ font-size:26px; margin:0 0 2px; }}
h1 .dot {{ width:14px; height:14px; margin-right:10px; vertical-align:2px; }}
.meta {{ color:var(--muted); margin:0 0 20px; }}
.cols, .attn ul {{ columns:2 480px; column-gap:16px; }}
.attn ul {{ column-gap:32px; }} .attn li {{ break-inside:avoid; border-top:0; border-bottom:1px solid var(--line); }}
section {{ background:var(--card); border:1px solid var(--line); border-radius:10px; padding:14px 16px 6px;
  break-inside:avoid; margin:0 0 16px; }}
h2 {{ font-size:13px; letter-spacing:.06em; text-transform:uppercase; color:var(--ok); margin:0 0 6px; }}
ul {{ list-style:none; margin:0; padding:0; }}
li {{ display:grid; grid-template-columns:12px minmax(130px, 200px) 1fr auto; gap:4px 12px; align-items:baseline;
  padding:8px 0; border-top:1px solid var(--line); }}
li:first-child {{ border-top:0; }}
.dot {{ display:inline-block; width:10px; height:10px; border-radius:50%; background:var(--info); }}
.ok .dot, h1.ok .dot {{ background:var(--ok); }} .warn .dot, h1.warn .dot {{ background:var(--warn); }}
.bad .dot, h1.bad .dot {{ background:var(--bad); }}
li .txt {{ color:var(--fg); }} li.info .txt {{ color:var(--muted); }}
time {{ color:var(--muted); font-size:13px; white-space:nowrap; font-variant-numeric:tabular-nums; }}
.sr {{ position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); }}
@media (max-width:1400px) {{ li {{ grid-template-columns:12px minmax(120px, 180px) 1fr; }} li time {{ grid-column:3; }} }}
@media (max-width:700px) {{ li {{ grid-template-columns:12px 1fr; }} li .txt, li time {{ grid-column:2; }} }}
</style></head>
<body><main>
<h1 class="{tone}"><span class="dot" aria-hidden="true"></span>{esc(headline)}</h1>
<p class="meta">Checked {esc(stamp)}. Read-only: nothing was changed. Click the Desktop button again to refresh.</p>
{attention}<div class="cols">{"".join(sections)}</div>
</main></body></html>
"""


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--open", action="store_true", help="open the page when done")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args(argv)
    checked_at = now_utc()
    checks = collect()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(render(checks, checked_at), encoding="utf-8")
    problems = [c for c in checks if c.level in ("bad", "warn")]
    print(f"{len(problems)} need a look; page: {args.out}")
    if args.open and hasattr(os, "startfile"):
        os.startfile(args.out)  # noqa: S606 -- local file this script just wrote
    return 0


if __name__ == "__main__":
    sys.exit(main())
