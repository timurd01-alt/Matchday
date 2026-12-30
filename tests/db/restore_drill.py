"""Back up a throwaway database, restore it twice, and compare every row.

Once into an empty database, once into one where the site already made its
tables. Run by .github/workflows/accounts-db.yml after signin_flow.mjs.
Usage: restore_drill.py SOURCE EMPTY READY
"""
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
import backup_accounts_db as bk  # noqa: E402


def read(url):
    conn = bk.connect(url)
    try:
        return bk.dump(conn)
    finally:
        conn.close()


def rows(tables):
    return {t: sorted(map(repr, d["rows"])) for t, d in tables.items()}


source, *targets = sys.argv[1:]
if any("localhost" not in url for url in sys.argv[1:]):
    raise SystemExit("throwaway local databases only")
before = read(source)
path = bk.write_backup(before, Path(tempfile.mkdtemp()))
counts = bk.verify(path)
if not (counts["accounts"] and counts["profiles"] and counts["profile_pictures"] and counts["profile_photos"]):
    raise SystemExit(f"nothing worth restoring: {counts}")
for target in targets:
    if bk.main(["restore", str(path), "--target", target]):
        raise SystemExit("restore failed")
    after, want = rows(read(target)), rows(before)
    wrong = [t for t in want if after.get(t) != want[t]]
    if wrong:
        raise SystemExit(f"{target}: rows differ in {wrong}")
    print("every row matches in", target.rsplit("/", 1)[-1])
