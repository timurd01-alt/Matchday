"""Earned badges are kept (Build 1215D).

Badges used to be recomputed on every profile view, so changing a rule took
the badge away from everyone who held it. The badge rules are about to change
(Pick Six from five in a row to six, Sharp split by sport), so every earned
badge is now stored once and never dropped. These tests hold the parts that
must not drift: the store is keyed on the public id (which survives a sign-in
or a recovery-code restore), it never removes a badge, it cannot break a
profile, it holds nothing private, and erasure clears it.
"""
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
PROFILES = (ROOT / "api" / "_profiles.js").read_text(encoding="utf-8")
ACCOUNTS = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
BOARD = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")


def _function(source, name):
    start = source.index(f"async function {name}(")
    end = source.find("\n}\n", start)
    return source[start:end]


class StoreShapeTests(unittest.TestCase):
    def test_table_is_keyed_on_the_public_id_and_holds_nothing_private(self):
        table = PROFILES[PROFILES.index("CREATE TABLE IF NOT EXISTS profile_badges"):]
        table = table[:table.index(")`")]
        self.assertIn("PRIMARY KEY(public_id, badge)", table)
        for private in ("owner_id", "device_id", "owner_key", "handle"):
            self.assertNotIn(private, table)

    def test_profile_stats_returns_the_kept_badges(self):
        stats = _function(PROFILES, "profileStats")
        self.assertIn("await keepBadges(db, profile.public_id, badgesFor(stats))", stats)

    def test_the_store_never_deletes_and_cannot_break_a_profile(self):
        keep = _function(PROFILES, "keepBadges")
        self.assertNotIn("DELETE", keep)
        self.assertIn("ON CONFLICT DO NOTHING", keep)
        self.assertIn("catch (error)", keep)
        self.assertIn("return computed;", keep[keep.index("catch (error)"):])

    def test_the_backfill_only_picks_profiles_that_earn_something(self):
        sweep = _function(PROFILES, "storeMissingBadges")
        self.assertIn("NOT EXISTS (SELECT 1 FROM profile_badges", sweep)
        self.assertIn("LIMIT $2", sweep)
        # Housekeeping rides on the board, rate limited, and never fails it.
        board = BOARD[BOARD.index("async function leaderboard("):]
        board = board[:board.index("\n}\n")]
        self.assertIn('consumeLimit(db, "badges:store", 300000, 1)', board)
        self.assertIn('console.error("badge store sweep failed"', board)


class ErasureTests(unittest.TestCase):
    def test_deleting_an_account_clears_its_badges_before_its_profile(self):
        body = _function(ACCOUNTS, "deleteAccount")
        badges = body.index("DELETE FROM profile_badges WHERE public_id IN (SELECT public_id FROM profiles WHERE owner_id=$1)")
        self.assertLess(badges, body.index('DELETE FROM profiles WHERE owner_id=$1'))
        self.assertLess(body.index('"BEGIN"'), badges)

    def test_a_dropped_guest_profile_takes_its_badges(self):
        body = _function(ACCOUNTS, "moveOwnerRows")
        badges = body.index("DELETE FROM profile_badges WHERE public_id IN (SELECT public_id FROM profiles WHERE owner_id=$1)")
        self.assertLess(badges, body.index('DELETE FROM profiles WHERE owner_id=$1", [deviceId]'))

    def test_the_daily_sweep_clears_orphaned_badges(self):
        body = _function(ACCOUNTS, "purgeDormantAccounts")
        self.assertRegex(body, r"DELETE FROM profile_badges b\s+WHERE NOT EXISTS \(SELECT 1 FROM profiles p WHERE p\.public_id = b\.public_id\)")


class LeakTests(unittest.TestCase):
    def test_only_badge_ids_are_read_back(self):
        reads = re.findall(r"SELECT [^`\"()]*FROM profile_badges WHERE public_id=\$1", PROFILES)
        self.assertTrue(reads)
        for read in reads:
            self.assertEqual(read.split("FROM")[0].strip(), "SELECT badge, earned_at", read)

    def test_no_public_handler_reads_the_table_directly(self):
        self.assertNotIn("profile_badges", BOARD)


@unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
class BehaviourTests(unittest.TestCase):
    def test_kept_badges_are_never_dropped_and_ordered_by_when_earned(self):
        script = r"""
import assert from 'node:assert/strict';
const base='file://'+process.cwd().replace(/\\/g,'/')+'/';
const p=await import(new URL('./api/_profiles.js', base).href);
assert.deepEqual(p.BADGE_IDS,['rookie','ten','fifty','century','two-sport','hot-hand','sharp','bracket','founder','verified']);
// A fake table: inserts never overwrite, reads return everything stored.
function fakeDb(rows=[]){
  const db={rows,query:async(sql,args)=>{
    if(sql.includes('INSERT INTO profile_badges')){
      for(const b of args[1]) if(!db.rows.some(r=>r.public_id===args[0]&&r.badge===b)) db.rows.push({public_id:args[0],badge:b,earned_at:args[2]});
      return {rows:[]};
    }
    if(sql.includes('FROM profile_badges')) return {rows:db.rows.filter(r=>r.public_id===args[0]).map(({badge,earned_at})=>({badge,earned_at}))};
    throw new Error('unexpected '+sql);
  }};
  return db;
}
// Earned earlier, no longer awarded by today's rules: still kept.
const db=fakeDb([{public_id:'AbCdEfGhIj',badge:'hot-hand',earned_at:5},{public_id:'AbCdEfGhIj',badge:'retired-id',earned_at:1}]);
const kept=await p.keepBadges(db,'AbCdEfGhIj',['founder','rookie']);
assert.deepEqual(kept,['hot-hand','rookie','founder']);
assert.equal(kept.at(-1),'founder');
// Second view: nothing new, same list, no duplicates.
assert.deepEqual(await p.keepBadges(db,'AbCdEfGhIj',['rookie','founder']),['hot-hand','rookie','founder']);
// Another profile's rows never leak in.
assert.deepEqual(await p.keepBadges(db,'ZzZzZzZzZz',['rookie']),['rookie']);
// A broken store falls back to today's list rather than failing the profile.
const broken={query:async()=>{throw Object.assign(new Error('down'),{code:'XX000'});}};
assert.deepEqual(await p.keepBadges(broken,'AbCdEfGhIj',['rookie']),['rookie']);
// A bad public id never touches the store.
assert.deepEqual(await p.keepBadges(broken,'not an id',['ten']),['ten']);
"""
        path = ROOT / "tests" / "_badge_store_check.mjs"
        path.write_text(script, encoding="utf-8")
        try:
            result = subprocess.run(["node", str(path)], cwd=ROOT, capture_output=True, text=True, timeout=60)
        finally:
            path.unlink(missing_ok=True)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)


if __name__ == "__main__":
    unittest.main()
