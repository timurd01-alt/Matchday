import datetime as dt
import gzip
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

_PATH = Path(__file__).resolve().parent.parent / "scripts" / "backup_accounts_db.py"
_spec = importlib.util.spec_from_file_location("backup_accounts_db", _PATH)
bk = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(bk)

TABLES = {
    "profiles": {
        "columns": [{"name": "owner_id", "type": "character varying", "nullable": False},
                    {"name": "bio", "type": "text", "nullable": True}],
        "primary_key": ["owner_id"],
        "rows": [["mdx-1", "hi"], ["mdx-2", None]],
    },
    "profile_pictures": {
        "columns": [{"name": "public_id", "type": "text", "nullable": False},
                    {"name": "jpeg", "type": "bytea", "nullable": False}],
        "primary_key": ["public_id"],
        "rows": [["abc", bk.encode(b"\xff\xd8jpeg\xff\xd9")]],
    },
}


class FakeConn:
    def __init__(self):
        self.sql, self.row_count = [], 0

    def run(self, sql, **params):
        self.sql.append((sql, params))
        self.row_count = 1 if sql.startswith("INSERT") else 0
        return []


class BackupAccountsDbTest(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())

    def test_write_then_verify_round_trips(self):
        path = bk.write_backup(TABLES, self.dir, dt.datetime(2026, 12, 19, tzinfo=dt.timezone.utc))
        self.assertEqual(bk.verify(path), {"profiles": 2, "profile_pictures": 1})
        doc = bk.read_backup(path)
        self.assertEqual(bk.decode(doc["tables"]["profile_pictures"]["rows"][0][1]), b"\xff\xd8jpeg\xff\xd9")

    def test_damaged_backup_is_refused(self):
        path = bk.write_backup(TABLES, self.dir)
        with gzip.open(path, "rt", encoding="utf-8") as fh:
            doc = json.load(fh)
        doc["tables"]["profiles"]["rows"].pop()
        with gzip.open(path, "wt", encoding="utf-8") as fh:
            json.dump(doc, fh)
        with self.assertRaises(SystemExit):
            bk.verify(path)

    def test_prune_keeps_the_newest(self):
        for i in range(5):
            (self.dir / f"accounts-2026121{i}-000000.json.gz").write_bytes(b"")
        gone = bk.prune(self.dir, keep=2)
        self.assertEqual(len(gone), 3)
        self.assertEqual(sorted(p.name for p in self.dir.iterdir()),
                         ["accounts-20261213-000000.json.gz", "accounts-20261214-000000.json.gz"])

    def test_restore_creates_tables_and_inserts_without_overwriting(self):
        conn = FakeConn()
        added = bk.restore({"tables": TABLES}, conn)
        self.assertEqual(added, {"profiles": 2, "profile_pictures": 1})
        create = [s for s, _ in conn.sql if s.startswith("CREATE TABLE")]
        self.assertIn('"owner_id" VARCHAR NOT NULL', create[0])
        self.assertIn('PRIMARY KEY ("owner_id")', create[0])
        inserts = [(s, p) for s, p in conn.sql if s.startswith("INSERT")]
        self.assertTrue(all("ON CONFLICT DO NOTHING" in s for s, _ in inserts))
        self.assertEqual(inserts[-1][1]["p1"], b"\xff\xd8jpeg\xff\xd9")
        self.assertEqual(conn.sql[-1][0], "COMMIT")

    def test_odd_identifiers_are_refused(self):
        with self.assertRaises(ValueError):
            bk.quote('x"; DROP TABLE accounts; --')

    def test_restore_never_targets_the_live_database(self):
        live = "postgres://u:p@db.example.com/main?sslmode=require"
        self.assertTrue(bk.same_database(live, "postgresql://other:pw@db.example.com:5432/main"))
        self.assertFalse(bk.same_database(live, "postgres://u:p@db.example.com/restore_test"))


if __name__ == "__main__":
    unittest.main()
