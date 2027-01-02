"""Back up (and restore) the community accounts database.

The Vercel API keeps everything fans make -- accounts, profiles, pictures,
picks, brackets, debates -- in one Postgres database reached through
DATABASE_URL. Until 2026-12-19 nothing copied it anywhere: the engine backups
(backup_engine.py, exact_database_backup.py) cover the engine's SQLite only.

    python scripts/backup_accounts_db.py                 # take a backup
    python scripts/backup_accounts_db.py verify FILE     # check a backup reads back whole
    python scripts/backup_accounts_db.py restore FILE --target URL

The connection string comes from the DATABASE_URL environment variable, else
from DATABASE_URL in config_keys.py at the repository root (local, gitignored).
Backups hold fans' personal data, so they are written outside this public
repository, to Desktop\\MatchdayEngine\\data\\accounts-backups, and never committed.
The newest KEEP files are kept.

Taking a backup only reads: one READ ONLY transaction, so every table is
copied from the same moment. Restore writes to the --target database and
refuses the live one; it creates any missing table from the backup's column
list and inserts rows it does not already have (ON CONFLICT DO NOTHING).
To bring the site back: point the API at a new database, open the site once so
it makes its own tables (with their defaults and indexes), then restore.

Needs pg8000 (pure Python): pip install pg8000
"""
from __future__ import annotations

import argparse
import base64
import datetime as dt
import gzip
import json
import os
import re
import ssl
import sys
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DIR = Path.home() / "Desktop" / "MatchdayEngine" / "data" / "accounts-backups"
KEEP = 30
FORMAT = "matchday-accounts-backup/1"
NAME_RE = re.compile(r"^[a-z_][a-z0-9_]*$")


def database_url() -> str:
    url = os.environ.get("DATABASE_URL", "").strip()
    if url:
        return url
    sys.path.insert(0, str(ROOT))
    try:
        from config_keys import DATABASE_URL  # type: ignore
    except Exception:
        DATABASE_URL = ""
    if not str(DATABASE_URL or "").strip():
        raise SystemExit(
            "No DATABASE_URL. Copy it from the Vercel project's environment variables "
            "into config_keys.py as DATABASE_URL = \"postgres://...\" and run again."
        )
    return str(DATABASE_URL).strip()


def connect(url: str):
    import pg8000.native

    parts = urlparse(url)
    if parts.scheme not in ("postgres", "postgresql"):
        raise SystemExit("DATABASE_URL must start with postgres:// or postgresql://")
    query = parse_qs(parts.query)
    sslmode = (query.get("sslmode") or ["require"])[0]
    context = None if sslmode == "disable" else ssl.create_default_context()
    return pg8000.native.Connection(
        user=unquote(parts.username or ""),
        password=unquote(parts.password or ""),
        host=parts.hostname or "localhost",
        port=parts.port or 5432,
        database=(parts.path or "/").lstrip("/") or "postgres",
        ssl_context=context,
        timeout=60,
    )


def same_database(a: str, b: str) -> bool:
    pa, pb = urlparse(a), urlparse(b)
    return (pa.hostname, pa.port or 5432, pa.path) == (pb.hostname, pb.port or 5432, pb.path)


# ---- Values to and from JSON ------------------------------------------------
def encode(value):
    if isinstance(value, (bytes, bytearray, memoryview)):
        return {"$b64": base64.b64encode(bytes(value)).decode("ascii")}
    if isinstance(value, (dt.datetime, dt.date, dt.time)):
        return {"$iso": value.isoformat()}
    if hasattr(value, "is_finite"):  # Decimal
        return {"$dec": str(value)}
    return value


def decode(value):
    if isinstance(value, dict) and len(value) == 1:
        if "$b64" in value:
            return base64.b64decode(value["$b64"])
        if "$iso" in value or "$dec" in value:
            return next(iter(value.values()))  # Postgres casts the text back
    return value


def quote(name: str) -> str:
    if not NAME_RE.match(name):
        raise ValueError(f"unexpected identifier {name!r}")
    return '"' + name + '"'


# ---- Backup -----------------------------------------------------------------
# Lounge chat is deleted from the site after a day, so no copy of it is kept.
# Neither is what fans play together there; only the weekly records are.
NOT_KEPT = {"lounge_chat", "lounge_chat_reports"} | {"lounge_play", "lounge_play_fans"}


def dump(conn) -> dict:
    conn.run("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY")
    try:
        tables = [r[0] for r in conn.run(
            "SELECT table_name FROM information_schema.tables "
            "WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY table_name"
        ) if r[0] not in NOT_KEPT]
        out = {}
        for table in tables:
            cols = conn.run(
                "SELECT column_name, data_type, is_nullable FROM information_schema.columns "
                "WHERE table_schema='public' AND table_name=:t ORDER BY ordinal_position", t=table)
            pk = [r[0] for r in conn.run(
                "SELECT a.attname FROM pg_index i JOIN pg_attribute a "
                "ON a.attrelid=i.indrelid AND a.attnum=ANY(i.indkey) "
                "WHERE i.indrelid=CAST(:t AS regclass) AND i.indisprimary", t=table)]
            names = [c[0] for c in cols]
            rows = conn.run(f"SELECT {', '.join(quote(n) for n in names)} FROM {quote(table)}")
            out[table] = {
                "columns": [{"name": c[0], "type": c[1], "nullable": c[2] == "YES"} for c in cols],
                "primary_key": pk,
                "rows": [[encode(v) for v in row] for row in rows],
            }
    finally:
        conn.run("ROLLBACK")
    return out


def write_backup(tables: dict, folder: Path, now: dt.datetime | None = None) -> Path:
    now = now or dt.datetime.now(dt.timezone.utc)
    folder.mkdir(parents=True, exist_ok=True)
    doc = {
        "format": FORMAT,
        "taken_at": now.isoformat(timespec="seconds"),
        "counts": {t: len(v["rows"]) for t, v in tables.items()},
        "tables": tables,
    }
    path = folder / f"accounts-{now:%Y%m%d-%H%M%S}.json.gz"
    tmp = path.with_suffix(".tmp")
    with gzip.open(tmp, "wt", encoding="utf-8") as fh:
        json.dump(doc, fh, separators=(",", ":"))
    os.replace(tmp, path)
    return path


def prune(folder: Path, keep: int = KEEP) -> list[Path]:
    files = sorted(folder.glob("accounts-*.json.gz"))
    gone = files[:-keep] if keep > 0 else []
    for f in gone:
        f.unlink()
    return gone


def read_backup(path: Path) -> dict:
    with gzip.open(path, "rt", encoding="utf-8") as fh:
        doc = json.load(fh)
    if doc.get("format") != FORMAT:
        raise SystemExit(f"{path} is not a Matchday accounts backup")
    return doc


def verify(path: Path) -> dict:
    """Reads the file back whole; every table's rows must match its header count."""
    doc = read_backup(path)
    problems = []
    for table, count in doc["counts"].items():
        data = doc["tables"].get(table)
        if data is None:
            problems.append(f"{table}: missing")
            continue
        width = len(data["columns"])
        if len(data["rows"]) != count:
            problems.append(f"{table}: {len(data['rows'])} rows, header says {count}")
        if any(len(r) != width for r in data["rows"]):
            problems.append(f"{table}: a row has the wrong number of columns")
    if problems:
        raise SystemExit("Backup is damaged:\n  " + "\n  ".join(problems))
    return doc["counts"]


# ---- Restore ----------------------------------------------------------------
# "character" alone means CHAR(1): every ten-letter public id was refused.
TYPE_MAP = {"character varying": "VARCHAR", "character": "BPCHAR", "timestamp with time zone": "TIMESTAMPTZ",
            "timestamp without time zone": "TIMESTAMP", "double precision": "DOUBLE PRECISION"}


def create_sql(table: str, data: dict) -> str:
    cols = []
    for c in data["columns"]:
        kind = TYPE_MAP.get(c["type"], c["type"].upper())
        if not re.match(r"^[A-Z ]+$", kind):
            raise ValueError(f"unexpected type {c['type']!r}")
        cols.append(f"{quote(c['name'])} {kind}{'' if c['nullable'] else ' NOT NULL'}")
    if data["primary_key"]:
        cols.append(f"PRIMARY KEY ({', '.join(quote(k) for k in data['primary_key'])})")
    return f"CREATE TABLE IF NOT EXISTS {quote(table)} ({', '.join(cols)})"


# Rows that others point at go in first, so a restore also works into a
# database where the site has already made its tables (the usual case: point
# the API at a new database, open the site once, then restore).
PARENTS = ("accounts", "profiles")
# The site puts its starter topics into a new database by itself; the backup's
# copy of those (hidden or not, last answered) replaces them.
SEEDED = {"debate_topics", "workshop_ideas"}


def restore_order(tables) -> list[str]:
    return [t for t in PARENTS if t in tables] + [t for t in tables if t not in PARENTS]


def restore(doc: dict, conn) -> dict:
    added = {}
    conn.run("BEGIN")
    try:
        for table in restore_order(doc["tables"]):
            data = doc["tables"][table]
            conn.run(create_sql(table, data))
            names = [c["name"] for c in data["columns"]]
            params = ", ".join(f":p{i}" for i in range(len(names)))
            sql = (f"INSERT INTO {quote(table)} ({', '.join(quote(n) for n in names)}) "
                   f"VALUES ({params}) ON CONFLICT DO NOTHING")
            if table in SEEDED and data["primary_key"]:
                keys = ", ".join(quote(k) for k in data["primary_key"])
                sets = ", ".join(f"{quote(n)}=EXCLUDED.{quote(n)}" for n in names)
                sql = sql.replace("ON CONFLICT DO NOTHING", f"ON CONFLICT ({keys}) DO UPDATE SET {sets}")
            n = 0
            for row in data["rows"]:
                conn.run(sql, **{f"p{i}": decode(v) for i, v in enumerate(row)})
                n += conn.row_count or 0
            added[table] = n
        conn.run("COMMIT")
    except Exception:
        conn.run("ROLLBACK")
        raise
    return added


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("command", nargs="?", default="backup", choices=["backup", "verify", "restore"])
    ap.add_argument("file", nargs="?")
    ap.add_argument("--dir", default=str(DEFAULT_DIR))
    ap.add_argument("--target", help="restore: the database to restore INTO (never the live one)")
    args = ap.parse_args(argv)

    if args.command == "backup":
        conn = connect(database_url())
        try:
            tables = dump(conn)
        finally:
            conn.close()
        path = write_backup(tables, Path(args.dir))
        counts = verify(path)
        prune(Path(args.dir))
        print(f"Saved {path} ({path.stat().st_size // 1024} KB): "
              + ", ".join(f"{t} {n}" for t, n in counts.items()))
        return 0

    if not args.file:
        ap.error(f"{args.command} needs a backup file")
    path = Path(args.file)
    if args.command == "verify":
        counts = verify(path)
        print(f"OK: {path.name} reads back whole: " + ", ".join(f"{t} {n}" for t, n in counts.items()))
        return 0

    if not args.target:
        ap.error("restore needs --target URL: the empty database to restore into")
    live = os.environ.get("DATABASE_URL") or ""
    try:
        live = live or database_url()
    except SystemExit:
        pass
    if live and same_database(live, args.target):
        raise SystemExit("Refusing to restore over the live database. Restore into a new, empty one.")
    verify(path)
    conn = connect(args.target)
    try:
        added = restore(read_backup(path), conn)
    finally:
        conn.close()
    print("Restored: " + ", ".join(f"{t} +{n}" for t, n in added.items()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
