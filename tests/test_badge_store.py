"""Earned badges are kept (Build 1215D).

Badges used to be recomputed on every profile view, so changing a rule took
the badge away from everyone who held it. Every earned one is now stored once
and never dropped, also when the fifty trophies replaced the set before them. These tests hold the parts that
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
        self.assertIn("await keepBadges(db, profile.public_id, computed)", stats)
        self.assertIn("stats.badges = kept.badges;", stats)

    def test_the_store_never_deletes_and_cannot_break_a_profile(self):
        keep = _function(PROFILES, "keepBadges")
        self.assertNotIn("DELETE", keep)
        self.assertIn("ON CONFLICT DO NOTHING", keep)
        self.assertIn("catch (error)", keep)
        self.assertIn("return read(today);", keep[keep.index("catch (error)"):])

    def test_every_profile_with_graded_picks_is_credited_once(self):
        sweep = _function(PROFILES, "storeMissingBadges")
        self.assertIn("NOT EXISTS (SELECT 1 FROM profile_badges b WHERE b.public_id = p.public_id AND b.badge = $1)", sweep)
        self.assertIn("if (!games?.ready) return 0;", sweep)
        self.assertLess(sweep.index("await profileStats("), sweep.index("INSERT INTO profile_badges"))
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
assert.equal(p.BADGE_IDS.length,50);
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
// Rows of the badges before the fifty stay in the table and out of view.
const old=['welcome','pick-six','move-the-chains:3','sharp','rally-cry'].map(badge=>({public_id:'AbCdEfGhIj',badge,earned_at:5}));
const db=fakeDb([...old,{public_id:'AbCdEfGhIj',badge:'heat-check',earned_at:7},{public_id:'AbCdEfGhIj',badge:p.CREDITED,earned_at:8}]);
let kept=await p.keepBadges(db,'AbCdEfGhIj',['shutout','by-one']);
assert.deepEqual(kept.badges,['heat-check','by-one','shutout']);
assert.deepEqual(kept.feats,['rally-cry']);
for(const row of old)assert.ok(db.rows.includes(row));
// A trophy that is no longer worked out is still held; nothing is stored twice.
kept=await p.keepBadges(db,'AbCdEfGhIj',['by-one']);
assert.deepEqual(kept.badges,['heat-check','by-one','shutout']);assert.equal(db.rows.length,9);
// Another profile's rows never leak in.
assert.deepEqual((await p.keepBadges(db,'ZzZzZzZzZz',['by-one'])).badges,['by-one']);
// A broken store falls back to today's list rather than failing the profile.
const broken={query:async()=>{throw Object.assign(new Error('down'),{code:'XX000'});}};
assert.deepEqual(await p.keepBadges(broken,'AbCdEfGhIj',['by-one','rally-cry']),{badges:['by-one'],feats:['rally-cry']});
// A bad public id never touches the store.
assert.deepEqual((await p.keepBadges(broken,'not an id',['by-one'])).badges,['by-one']);
// The looks two of them opened stay open for whoever did it.
assert.equal(p.lockedReason('ink:neon',{feats:['halftime-show']}),null);
assert.equal(p.lockedReason('ink:neon',{badges:['halftime-show']}),'Play Pop-a-shot against 2 fans in one day to unlock this.');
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
