"""The visitor count stores daily totals and nothing about anyone (Build 1229R)."""
import pathlib
import re
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
CORE = (ROOT / "app-1-core.js").read_text(encoding="utf-8")
SERVER = (ROOT / "api" / "_visits.js").read_text(encoding="utf-8")
ACCOUNTS = (ROOT / "api" / "_accounts.js").read_text(encoding="utf-8")
LEGAL = (ROOT / "legal.html").read_text(encoding="utf-8")

CHECK = r"""
const assert=require('assert');
let LEADERBOARD_URL='https://api/x',BEEN_HERE=false,sent=[],store={};
const localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}};
const location={hostname:'matchdayterminal.com'},document={visibilityState:'visible',addEventListener(){}};
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});
const fetch=async(u,o)=>{sent.push([u,o])},setTimeout=()=>{};
%s
(async()=>{
  await countVisit();await countVisit();
  assert.equal(sent.length,1,'once a day');
  assert.equal(sent[0][1].body,'{"back":false}','nothing else is sent');
  assert.equal(sent[0][1].credentials,'omit');
  store={'matchday.lastVisit':'2026-01-01'};BEEN_HERE=true;await countVisit();
  assert.equal(sent[1][1].body,'{"back":true}');
  const quiet=async set=>{store={};const undo=set();await countVisit();undo();assert.equal(sent.length,2)};
  for(const k of ['webdriver','globalPrivacyControl'])await quiet(()=>{navigator[k]=true;return()=>{delete navigator[k]}});
  await quiet(()=>{navigator.doNotTrack='1';return()=>{delete navigator.doNotTrack}});
  await quiet(()=>{location.hostname='localhost';return()=>{location.hostname='matchdayterminal.com'}});
  await quiet(()=>{document.visibilityState='hidden';return()=>{document.visibilityState='visible'}});
  await quiet(()=>{store['matchday.notCounted']='1';return()=>{}});
})().catch(e=>{console.error(e);process.exit(1)});
"""


class VisitorCountTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "node is not installed")
    def test_browser_side(self):
        code = CORE[CORE.index("async function countVisit(){"):CORE.index("// Sign-in is bound to this browser")]
        done = subprocess.run(["node", "-e", CHECK.replace("%s", code, 1)], capture_output=True, text=True, timeout=30)
        self.assertEqual(done.returncode, 0, done.stderr)

    def test_the_table_holds_totals_only(self):
        table = re.search(r"CREATE TABLE IF NOT EXISTS site_visits\((.*?)\)`", ACCOUNTS, re.S).group(1)
        self.assertEqual(re.findall(r"^\s+(\w+) ", table, re.M), ["day", "first_time", "came_back"])

    def test_the_count_stops_before_the_database_hours_run_out(self):
        self.assertIn("FREE_AWAKE_HOURS * 0.75", SERVER)
        self.assertIn("awakeHours >= PAUSE_AT_HOURS) { pausedUntil", SERVER)

    def test_the_view_is_offered_to_the_founder_only(self):
        profile = (ROOT / "app-profile.js").read_text(encoding="utf-8")
        self.assertIn("p0.role==='founder'?'<button type=\"button\" class=\"profBtn ghost\" onclick=\"openVisitors()\"", profile)
        self.assertIn("if (!await isFounder(db, await resolveOwner(db, body))) return { status: 403",
                      (ROOT / "api" / "leaderboard.js").read_text(encoding="utf-8").split("async function founderVisits(")[1])

    def test_the_privacy_page_says_so(self):
        self.assertIn("<h3>Visitor count</h3>", LEGAL)
        self.assertIn("Global Privacy Control", LEGAL)


if __name__ == "__main__":
    unittest.main()
