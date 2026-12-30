import json
import pathlib
import re
import tempfile
import unittest

import security_check


ROOT = pathlib.Path(__file__).resolve().parent.parent


class SecretScannerTests(unittest.TestCase):
    def scan_text(self, text):
        with tempfile.TemporaryDirectory() as tmp:
            path = pathlib.Path(tmp) / "sample.txt"
            path.write_text(text, encoding="utf-8")
            return security_check.scan(path)

    def label_id(self, label):
        """scan() addresses labels by index into the fixed LABELS table rather
        than returning their text. Resolve the index here so these tests still
        read by name and stay correct if the table is ever reordered."""
        return security_check.LABELS.index(label)

    def test_detects_literal_secret_assignment_without_echoing_value(self):
        findings = self.scan_text('SERVICE_API_' + 'KEY = "abcdefghijklmnopqrstuvwxyz123456"')
        self.assertEqual(findings, [(1, self.label_id("literal credential assignment"))])

    def test_allows_placeholders_and_environment_references(self):
        self.assertEqual(self.scan_text('SERVICE_API_KEY = "PASTE_SERVICE_API_KEY"'), [])
        self.assertEqual(self.scan_text('SERVICE_API_KEY = "${SERVICE_API_KEY}"'), [])

    def test_detects_private_key_material(self):
        findings = self.scan_text("-----BEGIN " + "PRIVATE KEY-----\nnot-real\n")
        self.assertEqual(findings, [(1, self.label_id("private key"))])

    def test_findings_never_carry_text_read_out_of_the_scanned_file(self):
        """The point of indexing labels: main() prints LABELS[label_id], so a
        finding cannot smuggle a matched substring -- part of the secret
        itself, or anything else an attacker put in a scanned file -- into the
        report. Returning a plain string here would quietly reopen that path,
        so pin the shape rather than trusting the convention to hold."""
        findings = self.scan_text(
            'SERVICE_API_' + 'KEY = "abcdefghijklmnopqrstuvwxyz123456"')
        self.assertTrue(findings)
        for line_no, label_id in findings:
            self.assertIsInstance(line_no, int)
            self.assertIsInstance(label_id, int)
            self.assertNotIsInstance(label_id, bool)
            self.assertIn(label_id, range(len(security_check.LABELS)))

    def test_every_pattern_has_a_printable_label(self):
        """main() indexes LABELS with an id scan() produced. If a pattern were
        added to KNOWN_SECRET_PATTERNS without extending LABELS in step, that
        lookup would raise mid-scan -- and it would raise on the one file that
        actually held a secret, turning a fail-closed check into a crash."""
        self.assertEqual(
            len(security_check.LABELS),
            len(security_check.KNOWN_SECRET_PATTERNS) + 1,
        )
        self.assertEqual(
            security_check.LABELS[security_check.ASSIGNMENT_LABEL_ID],
            security_check.ASSIGNMENT_LABEL,
        )


class DeploymentSecurityTests(unittest.TestCase):
    def test_release_notes_render_without_an_html_sink(self):
        source = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        renderer = source[source.index("function renderSystemUpdates"):
                          source.index("function renderStatus")]
        self.assertNotIn("innerHTML", renderer)
        self.assertIn("textContent", renderer)
        self.assertIn("replaceChildren", renderer)

    def test_score_plain_text_does_not_strip_tags_with_a_regex(self):
        for name in ("app-1-core.js", "app-3-panels.js", "app-4-features.js"):
            source = (ROOT / name).read_text(encoding="utf-8")
            self.assertNotRegex(source, r"replace\(/<\[\^>\]\+>/g")
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
        self.assertIn("function scorePlainText", core)

    def test_round_labels_do_not_replace_text_with_itself(self):
        source = (ROOT / "app-4-features.js").read_text(encoding="utf-8")
        self.assertNotIn("replace('Round of 32','Round of 32')", source)
        self.assertNotIn("replace('Round of 16','Round of 16')", source)

    def test_leaderboard_uses_verified_pick_rows_not_client_totals(self):
        source = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        self.assertIn("verified_picks", source)
        self.assertIn('action === "pick"', source)
        self.assertIn('action === "sync"', source)
        self.assertNotIn('action === "score"', source)
        self.assertNotRegex(source, r"const\s*\{[^}]*hits[^}]*graded")

    def test_leaderboard_reads_public_data_and_allows_the_production_site(self):
        """The origin allowlist moved to _accounts.js when accounts were added;
        this follows it there rather than being deleted.

        The assertion is about a security property -- which origins the API
        trusts -- not about which file holds the constant, so a refactor that
        preserves the property should keep the test, pointed at the new
        location. Worth noting this test is not in deploy.yml's suite list, so
        CI never ran it and the stale assertion sat green in every PR."""
        accounts = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
        self.assertIn(
            'process.env.PUBLIC_SITE_ORIGIN || "https://matchdayterminal.com"',
            accounts,
        )
        self.assertIn("process.env.PUBLIC_DATA_ORIGIN || PUBLIC_SITE_ORIGIN", accounts)
        safe_origins = accounts[accounts.index("const SAFE_ORIGINS"):
                                accounts.index("export const HANDLE_POOL")]
        self.assertIn("PUBLIC_SITE_ORIGIN", safe_origins)
        self.assertIn("PUBLIC_DATA_ORIGIN", safe_origins)
        # And the endpoint must actually consume them rather than defining its
        # own origin, which is the way this property would quietly regress.
        leaderboard = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        self.assertIn("PUBLIC_DATA_ORIGIN", leaderboard)
        self.assertNotIn("matchdayterminal.com", leaderboard)

    def test_edge_cached_leaderboard_reads_never_echo_an_origin(self):
        """A response with a shared-cache lifetime (s-maxage) is stored once at
        Vercel's edge and served to every caller, and that cache does not key on
        Vary: Origin. If it echoes the request origin, the first caller's origin
        is what everyone gets -- on 2026-11-08 production visitors received
        Access-Control-Allow-Origin: http://localhost:8749 and every consensus
        and activity call failed CORS. Any shared-cached branch must send "*"."""
        leaderboard = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        lines = leaderboard.splitlines()
        cached = [i for i, line in enumerate(lines) if "s-maxage" in line]
        self.assertTrue(cached, "expected the public reads to stay edge-cached")
        for i in cached:
            block = "\n".join(lines[max(0, i - 12):i + 1])
            self.assertIn('res.setHeader("Access-Control-Allow-Origin", "*")', block,
                          f"line {i + 1} sets s-maxage without a wildcard origin")
        # Browsers that stored a bad copy keep it: Vercel's 304 carries no
        # Allow-Origin, so revalidation never replaces the stored header. The
        # client asks for a fresh URL; dropping the bust brings them back.
        views = (ROOT / "app-2-views.js").read_text(encoding="utf-8")
        # (A read right after a submit may add &t=..., past the edge cache.)
        self.assertIn("&comp=${encodeURIComponent(comp)}&c=2", views)
        accounts = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
        self.assertNotIn("s-maxage", accounts)
        self.assertIn('res.setHeader("Cache-Control", "no-store")', accounts)

    def test_security_headers_are_configured(self):
        config = (ROOT / "vercel.json").read_text(encoding="utf-8")
        for header in ("Content-Security-Policy", "X-Content-Type-Options",
                       "Referrer-Policy", "Permissions-Policy"):
            self.assertIn(header, config)

    def test_workflow_actions_are_immutable(self):
        # Every workflow, not only the deploy: a tag can be moved to new code.
        for path in sorted((ROOT / ".github" / "workflows").glob("*.yml")):
            workflow = path.read_text(encoding="utf-8")
            refs = re.findall(r"^\s*-?\s*uses:\s*[^@\s]+@([^\s#]+)", workflow, re.M)
            for ref in refs:
                self.assertRegex(ref, r"^[0-9a-f]{40}$", f"{path.name}: action pinned to a tag, not a commit")

    def test_rate_limit_key_has_no_guessable_fallback(self):
        """Rate-limit buckets are keyed by an HMAC so the table never stores a
        raw IP or device id. A literal fallback secret defeats that: anyone
        could compute the bucket key for an identifier that is not theirs and
        spend that victim's allowance, locking them out with the limiter
        working exactly as designed."""
        source = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
        signature = source[source.index("export function opaqueKey"):]
        signature = signature[:signature.index("\n}")]
        self.assertIn("process.env.RATE_LIMIT_SECRET", signature)
        self.assertNotRegex(
            signature,
            r"process\.env\.\w+\s*\|\|\s*[\"'][^\"']+[\"']",
            "opaqueKey must not fall back to a literal secret",
        )
        self.assertIn("throw new Error", signature)


class PrivacyPromiseTests(unittest.TestCase):
    """The privacy policy is a promise users and Google's OAuth review rely on,
    and it is the one artefact in this repo that can be wrong without anything
    failing. It already went stale once: it claimed the leaderboard was
    "disabled in the current release" for as long as the live endpoint was
    shipping picks to a server. These tests tie the claims to the code."""

    def setUp(self):
        self.legal = (ROOT / "legal.html").read_text(encoding="utf-8")
        self.accounts = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
        self.core = (ROOT / "app-1-core.js").read_text(encoding="utf-8")

    def test_policy_does_not_claim_the_leaderboard_is_off_while_it_is_on(self):
        live = re.search(r'LEADERBOARD_URL\s*=\s*"([^"]*)"', self.core)
        self.assertIsNotNone(live, "LEADERBOARD_URL not found")
        if live.group(1):
            self.assertNotIn("disabled in the current release", self.legal)
            self.assertIn("When you lock a pick, the site sends", self.legal)

    def test_policy_matches_browser_only_profiles(self):
        # Sign-in is optional, and what Google hands over is spelled out (1223O).
        self.assertIn("You can browse, make picks and keep a profile without an account", self.legal)
        self.assertIn("We don't ask for or receive your email address", self.legal)
        self.assertIn('scope: "openid",', (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8"))
        self.assertIn("never asks for your email address", self.legal)
        for stale in ("sign-in button is available", "linked account", "If you are signed in"):
            self.assertNotIn(stale, self.legal)

    def test_stated_retention_window_matches_the_purge(self):
        window = re.search(r"RETENTION_MS = (\d+) \* 86400000", self.accounts)
        self.assertIsNotNone(window, "RETENTION_MS not found")
        months = round(int(window.group(1)) / 30)
        self.assertIn(f"{months} months", self.legal)

    def test_deletion_removes_every_table_that_holds_the_account(self):
        """A deletion that leaves the identity row behind would let the same
        provider login return to a hollow account, and would not be erasure."""
        body = self.accounts[self.accounts.index("export async function deleteAccount"):]
        body = body[:body.index("\n}")]
        for table in ("verified_picks", "sessions", "signin_codes",
                      "account_identities", "accounts"):
            self.assertIn(f"FROM {table}", body, f"{table} survives deletion")
        self.assertIn("BEGIN", body)
        self.assertIn("ROLLBACK", body)

    def test_policy_covers_what_the_server_keeps(self):
        for words in ("run by a company called Neon", "CFP bracket challenge</h3>", "Without an account there is no delete button yet",
                      "type in a favorite game", "marked as removed", "within 48 hours"):
            self.assertIn(words, self.legal)
        # Guests' picks age out; an account's stay until it is deleted or unused.
        self.assertIn("DELETE FROM verified_picks WHERE device_id LIKE 'mdx-%' AND created_at < $1", self.accounts)
        self.assertIn("Without an account, a pick is removed automatically 540 days", self.legal)
        # Before the lock the bracket board sends a champion and nothing else picked.
        board = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")
        self.assertIn("picks: locked ? picks : null", board)
        self.assertIn("only your name and your champion", self.legal)


class PublicWordsTests(unittest.TestCase):
    """The help page, Learn and the Scorecard say what the code does (1234C)."""

    def setUp(self):
        self.qa = (ROOT / "qa.html").read_text(encoding="utf-8")
        self.board = (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8")

    def test_search_engines_get_the_answers_the_page_shows(self):
        data = re.search(r'<script type="application/ld\+json">(.*?)</script>', self.qa, re.S).group(1)
        for item in json.loads(data)["mainEntity"]:
            shown = re.search(r"<h3>" + re.escape(item["name"]) + r"</h3>\s*<p>(.*?)</p>", self.qa, re.S)
            self.assertIsNotNone(shown, item["name"])
            self.assertEqual(re.sub(r"<[^>]+>", "", shown.group(1)), item["acceptedAnswer"]["text"])

    def test_a_private_profile_is_described_as_it_works(self):
        self.assertIn("left off the Pick 'Em leaderboards", self.qa)
        self.assertIn("AND NOT COALESCE(p.is_private, FALSE)", self.board)
        self.assertIn("recent activity, on the bracket challenge board", self.qa)

    def test_release_notes_hold_no_email_address(self):
        notes = (ROOT / "updates.js").read_text(encoding="utf-8")
        self.assertNotRegex(notes, r"[\w.+-]+@[\w-]+\.[a-z]{2,}")



class SourceSafetyTests(unittest.TestCase):
    """Nothing a data source sends can run code on the site (2026-12-06 audit)."""

    def test_the_app_refuses_outside_scripts_and_unknown_hosts(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        found = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)"', html)
        self.assertIsNotNone(found, "index.html must carry its own policy: GitHub Pages sends no headers")
        policy = dict((part.split()[0], part.split()[1:]) for part in found.group(1).split(";") if part.strip())
        self.assertEqual(policy["script-src"], ["'self'", "'unsafe-inline'"])
        self.assertNotIn("'unsafe-eval'", found.group(1))
        self.assertEqual(policy["connect-src"], ["'self'", "https://matchday-lake-omega.vercel.app"])
        self.assertEqual(policy["object-src"], ["'none'"])
        self.assertEqual(policy["frame-src"], ["'none'"])
        # Images come from the site itself, plus approved profile pictures from
        # the API (Build 1216J) -- never from any other host.
        self.assertEqual(policy["img-src"], ["'self'", "data:", "blob:", "https://matchday-lake-omega.vercel.app"])
        self.assertFalse(re.search(r'<script[^>]+src="https?://', html), "no third-party script tags")

    def test_feed_links_must_be_web_addresses(self):
        import xml.etree.ElementTree as ET
        import fetch_data
        link = lambda xml: fetch_data._entry_link(ET.fromstring(xml))
        self.assertEqual(link("<item><link>https://www.legacynews/a?b=1</link></item>"), "https://www.legacynews/a?b=1")
        for bad in ("javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "vbscript:x", "//evil.example"):
            self.assertEqual(link(f"<item><link>{bad}</link></item>"), "", bad)
        app = "".join((ROOT / f).read_text(encoding="utf-8", errors="replace")
                      for f in ("app-1-core.js", "app-2-views.js", "app-3-panels.js", "app-4-features.js"))
        self.assertIn("function safeHref(", app)
        self.assertNotIn("href=\"${esc(a.link", app)
        self.assertNotIn("href=\"${esc(m.weather.source_url", app)

    def test_live_scores_render_only_numbers(self):
        core = (ROOT / "app-1-core.js").read_text(encoding="utf-8", errors="replace")
        self.assertIn("!Number.isFinite(x.h)||!Number.isFinite(x.a)", core)
        # The first live-score relay read an unlicensed source and was removed.
        # Its replacement may reach the two licensed college APIs and nothing else.
        api = "".join((ROOT / "api" / f).read_text(encoding="utf-8") for f in ("live.js", "_live.js"))
        self.assertEqual(set(re.findall(r"https?://([^/\"'`]+)", api)),
                         {"api.collegefootballdata.com", "api.collegebasketballdata.com"})

    def test_api_dependencies_are_locked_with_hashes(self):
        import json
        package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
        lock = json.loads((ROOT / "package-lock.json").read_text(encoding="utf-8"))
        self.assertEqual(lock["lockfileVersion"], 3)
        self.assertEqual(lock["packages"][""]["dependencies"], package["dependencies"])
        for name, version in package["dependencies"].items():
            self.assertEqual(lock["packages"][f"node_modules/{name}"]["version"], version)
        for path, entry in lock["packages"].items():
            if not path:
                continue
            self.assertTrue(entry["resolved"].startswith("https://registry.npmjs.org/"), path)
            self.assertTrue(entry["integrity"].startswith("sha512-"), path)


if __name__ == "__main__":
    unittest.main()
