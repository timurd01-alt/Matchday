"""Recovery codes (Build 1212B).

A guest's record lived only in one browser: clearing it or switching
devices lost everything. A recovery code brings the profile back without any
sign-in provider. These tests hold the rules that keep a code from becoming
a way into someone else's record: only a hash is stored, guesses are
rate-limited before the lookup, a code follows its record when the record
moves, and it is deleted with it.
"""
import pathlib
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
SIGNIN = (ROOT / "api" / "_signin.js").read_text(encoding="utf-8")
ACCOUNTS = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
BOARD = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
CORE = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
CLIENT = (ROOT / "app-profile.js").read_text(encoding="utf-8")


def _section(source, start, end):
    return source[source.index(start):source.index(end, source.index(start))]


class StorageTests(unittest.TestCase):
    def test_only_a_hash_is_kept(self):
        self.assertIn("code_hash CHAR(64) NOT NULL UNIQUE", ACCOUNTS)
        store = _section(ACCOUNTS, "export async function setRecoveryCode", "export async function recoveryOwner")
        self.assertIn("recoveryHash(normalizeRecoveryCode(code))", store)
        self.assertNotIn("code,", store.split("VALUES")[1].split("]")[0].replace("code_hash", ""))

    def test_a_code_follows_and_dies_with_its_record(self):
        move = _section(ACCOUNTS, "async function moveOwnerRows", "export async function setRecoveryCode")
        self.assertIn("UPDATE recovery_codes r SET owner_id=$1", move)
        self.assertIn('DELETE FROM recovery_codes WHERE owner_id=$1", [deviceId]', move)
        self.assertIn('DELETE FROM recovery_codes WHERE owner_id=$1", [ownerKey]', ACCOUNTS)
        self.assertIn("DELETE FROM recovery_codes r WHERE r.owner_id LIKE 'mdx-%'", ACCOUNTS)


class RedeemTests(unittest.TestCase):
    def test_guesses_are_limited_before_the_lookup(self):
        redeem = _section(BOARD, "async function redeemRecoveryCode", "// ---- Public")\
            if "// ---- Public" in BOARD else BOARD[BOARD.index("async function redeemRecoveryCode"):]
        self.assertIn("`restore:${opaqueKey(requestIp(req))}`, 3600000, 10", redeem)
        self.assertLess(redeem.index("consumeLimit("), redeem.index("recoveryOwner("))

    def test_making_codes_is_rationed(self):
        self.assertIn("`recovery:${opaqueKey(owner.ownerId)}`, 86400000, 5", BOARD)

    def test_routes_are_post_only(self):
        self.assertIn('action === "recovery-create" && req.method === "POST"', BOARD)
        self.assertIn('action === "recovery-redeem" && req.method === "POST" ? await redeemRecoveryCode(db, body, req)', BOARD)

    def test_the_code_is_never_echoed_by_profile_reads(self):
        own = _section(BOARD, "async function ownProfile", "// ---- Recovery codes")
        self.assertIn("recoveryAt", own)
        self.assertNotIn("code_hash", own)


class BrowserTests(unittest.TestCase):
    def test_guest_ids_use_the_secure_random_source(self):
        device = _section(CORE, "function deviceId()", "function myHandle()")
        self.assertIn("crypto.getRandomValues(new Uint8Array(20))", device)

    def test_restore_takes_the_restored_identity(self):
        restore = _section(CLIENT, "function applyRestore(d,flash)", "function restoreOpenPicks(")
        self.assertIn("if(d.token)setAuthToken(d.token)", restore)
        self.assertIn("localStorage.setItem('matchday.device',d.deviceId)", restore)
        self.assertIn("PROFILE_ME=null", restore)
        self.assertIn("lbPost('recovery-redeem',{code:R.input,deviceId:deviceId()", CLIENT)

    def test_panel_is_reachable_from_profile_and_account_menu(self):
        self.assertIn('onclick="openRecovery()">Recovery code</button>', CLIENT)
        self.assertIn("acctGo(()=>openRecovery())", CORE)


@unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
class CodeFormatTests(unittest.TestCase):
    def test_codes_are_long_unambiguous_and_forgiving_to_type(self):
        script = r"""
import assert from 'node:assert/strict';
const m=await import(new URL('./api/_signin.js', 'file://'+process.cwd().replace(/\\/g,'/')+'/').href);
const seen=new Set();
for(let i=0;i<200;i++){
  const c=m.newRecoveryCode();
  assert.match(c,/^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){3}$/);
  seen.add(c);
}
assert.equal(seen.size,200);
const c=m.newRecoveryCode(),n=m.normalizeRecoveryCode(c);
assert.equal(n,c.replace(/-/g,''));
assert.equal(m.normalizeRecoveryCode(' '+c.toLowerCase().replace(/-/g,' ')+' '),n);
assert.equal(m.normalizeRecoveryCode('OOOO-IIII-LLLL-0000'),'0000111111110000');
assert.equal(m.normalizeRecoveryCode('ABCD-1234'),null);
assert.equal(m.normalizeRecoveryCode('UUUU-UUUU-UUUU-UUUU'),null);
assert.equal(m.recoveryHash(n).length,64);
assert.notEqual(m.recoveryHash(n),n);
"""
        path = ROOT / "tests" / "_recovery_check.mjs"
        path.write_text(script, encoding="utf-8")
        try:
            result = subprocess.run(["node", str(path)], cwd=ROOT, capture_output=True, text=True, timeout=60)
        finally:
            path.unlink(missing_ok=True)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)


if __name__ == "__main__":
    unittest.main()
