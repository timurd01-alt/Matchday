"""Sign-in hardening required before sign-ups open (Build 1211S).

The 2026-12-11 security audit (docs/research/2026-12-11-security-audit.md)
found three things to fix first:

1. Login CSRF: a sign-in finished by one person could be completed in
   another person's browser. Sign-in is now bound to the starting browser
   with a PKCE-style verifier.
2. Production trusted any localhost origin for CORS and as a sign-in return
   address.
3. `.env` files were not ignored, so a local secrets file could be committed
   to this public repository.
"""
import pathlib
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
ACCOUNTS = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
SIGNIN = (ROOT / "api" / "_signin.js").read_text(encoding="utf-8")
AUTH = (ROOT / "api" / "auth.js").read_text(encoding="utf-8")
CALLBACK = (ROOT / "api" / "auth-callback.js").read_text(encoding="utf-8")
BOARD = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
CORE = (ROOT / "app-1-core.js").read_text(encoding="utf-8")


class BrowserBindingTests(unittest.TestCase):
    def test_sign_in_cannot_start_without_a_challenge(self):
        self.assertIn('if (!CHALLENGE_RE.test(challenge)) return res.status(400)', AUTH)
        self.assertLess(AUTH.index("CHALLENGE_RE.test(challenge)"), AUTH.index("startOauth("))
        self.assertIn("String(req.query.deviceId || \"\"), challenge)", AUTH)

    def test_challenge_travels_from_state_to_code(self):
        self.assertIn("RETURNING provider,return_origin,device_id,challenge", ACCOUNTS)
        self.assertIn("issueSigninCode(db, account.owner_key, state.device_id, state.challenge)", CALLBACK)
        self.assertIn("ALTER TABLE oauth_states ADD COLUMN IF NOT EXISTS challenge CHAR(64)", ACCOUNTS)
        self.assertIn("ALTER TABLE signin_codes ADD COLUMN IF NOT EXISTS challenge CHAR(64)", ACCOUNTS)

    def test_code_is_spent_and_checked_against_the_verifier(self):
        redeem = ACCOUNTS[ACCOUNTS.index("export async function redeemSigninCode"):]
        redeem = redeem[:redeem.index("\n}\n")]
        # Deleted first, so a wrong verifier also burns the code.
        self.assertLess(redeem.index("DELETE FROM signin_codes"), redeem.index("verifierMatches("))
        self.assertIn("return null", redeem)
        self.assertIn("crypto.timingSafeEqual", SIGNIN)
        # Importable without the database driver, so CI can run the Node test.
        self.assertNotIn("from \"pg\"", SIGNIN)
        self.assertIn("redeemSigninCode(db, body?.code, body?.verifier)", BOARD)

    def test_browser_keeps_the_verifier_and_sends_only_its_hash(self):
        start = CORE[CORE.index("async function signIn(provider)"):CORE.index("async function signOut()")]
        self.assertIn("crypto.getRandomValues(new Uint8Array(32))", start)
        self.assertIn("localStorage.setItem('matchday.signinVerifier',verifier)", start)
        self.assertIn("crypto.subtle.digest('SHA-256'", start)
        self.assertIn("'&challenge='+challenge", start)
        self.assertNotIn("verifier=')", start)
        self.assertNotIn("'&verifier", start)
        exchange = CORE[CORE.index("async function consumeSigninRedirect()"):CORE.index("async function refreshSession()")]
        self.assertIn("localStorage.removeItem('matchday.signinVerifier')", exchange)
        self.assertIn("lbPost('session-exchange',{code,verifier,", exchange)


class OriginTests(unittest.TestCase):
    def test_localhost_is_trusted_only_outside_production(self):
        self.assertIn('process.env.VERCEL_ENV !== "production" && LOCAL_ORIGIN_RE.test', SIGNIN)
        for source in (ACCOUNTS, SIGNIN, AUTH, CALLBACK, BOARD):
            self.assertEqual(source.count("(localhost|127"), source.count("const LOCAL_ORIGIN_RE"))
        self.assertIn("if (isTrustedOrigin(origin))", ACCOUNTS)
        self.assertIn("const returnOrigin = isTrustedOrigin(requested) ? requested : PUBLIC_SITE_ORIGIN", AUTH)


class SecretsTests(unittest.TestCase):
    def test_env_files_are_ignored_but_an_example_is_not(self):
        lines = (ROOT / ".gitignore").read_text(encoding="utf-8").splitlines()
        for rule in (".env", ".env.*", "!.env.example"):
            self.assertIn(rule, lines)
        if shutil.which("git"):
            ignored = subprocess.run(["git", "check-ignore", ".env", ".env.local", "api/.env"],
                                     cwd=ROOT, capture_output=True, text=True)
            self.assertEqual(ignored.stdout.split(), [".env", ".env.local", "api/.env"])
            example = subprocess.run(["git", "check-ignore", ".env.example"], cwd=ROOT, capture_output=True)
            self.assertEqual(example.returncode, 1)


@unittest.skipUnless(shutil.which("node"), "Node.js is unavailable")
class VerifierLogicTests(unittest.TestCase):
    def test_only_the_matching_verifier_is_accepted(self):
        script = r"""
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
process.env.VERCEL_ENV='production';
const m=await import(new URL('./api/_signin.js', 'file://'+process.cwd().replace(/\\/g,'/')+'/').href);
const v=crypto.randomBytes(32).toString('base64url');
const c=crypto.createHash('sha256').update(v).digest('hex');
assert.equal(m.verifierMatches(c,v),true);
assert.equal(m.verifierMatches(c,v+'x'),false);
assert.equal(m.verifierMatches(null,v),false);
assert.equal(m.verifierMatches(c,''),false);
assert.equal(m.verifierMatches(c,undefined),false);
assert.equal(m.isLocalDevOrigin('http://localhost:8743'),false);
process.env.VERCEL_ENV='preview';
assert.equal(m.isLocalDevOrigin('http://localhost:8743'),true);
assert.equal(m.isLocalDevOrigin('http://evil.example'),false);
"""
        path = ROOT / "tests" / "_signin_check.mjs"
        path.write_text(script, encoding="utf-8")
        try:
            result = subprocess.run(["node", str(path)], cwd=ROOT, capture_output=True, text=True, timeout=60)
        finally:
            path.unlink(missing_ok=True)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)


if __name__ == "__main__":
    unittest.main()
