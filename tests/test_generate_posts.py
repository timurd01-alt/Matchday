import json
import os
import shutil
import tempfile
import unittest

import generate_posts as gp

POST = {
    "id": "matchday-10-college-football-2026-08-10",
    "slug": "matchday-10-college-football-2026-08-10",
    "comp": "ncaaf", "comp_label": "College Football · Matchday 10",
    "type": "ranking", "date": "2026-08-10",
    "title": "Matchday 10: Ten Names, No New Evidence",
    "summary": "The ten teams worth watching.",
    "body": ["Ten teams."],
}


class RenderAndSitemapTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.cwd = os.getcwd()
        os.chdir(self.tmp)

    def tearDown(self):
        os.chdir(self.cwd)
        shutil.rmtree(self.tmp, ignore_errors=True)

    def _write_posts(self, posts):
        with open(gp.POSTS_FILE, "w", encoding="utf-8") as f:
            json.dump(posts, f)

    def test_a_retired_post_forwards_to_the_home_page(self):
        html = gp.render_retired_html(POST)
        self.assertIn('http-equiv="refresh" content="0; url=https://matchdayterminal.com/"', html)
        self.assertIn('rel="canonical" href="https://matchdayterminal.com/"', html)
        # None of the old article survives at its address.
        self.assertNotIn(POST["title"], html)
        self.assertNotIn(POST["body"][0], html)

    def test_the_sitemap_lists_the_site_pages_and_no_retired_post(self):
        private = dict(POST, id="internal", slug="internal", comp="internal")
        self._write_posts([POST, private])
        n = gp.regenerate_sitemap()
        self.assertEqual(n, 3)  # index, legal, qa
        with open("sitemap.xml", encoding="utf-8") as f:
            xml = f.read()
        self.assertIn("qa.html", xml)
        self.assertNotIn("roadmap.html", xml)  # forwards to the Workshop
        self.assertNotIn("posts/", xml)
        page = os.path.join(gp.POSTS_DIR, f"{POST['slug']}.html")
        with open(page, encoding="utf-8") as f:
            self.assertIn('http-equiv="refresh"', f.read())
        import xml.etree.ElementTree as ET
        ET.fromstring(xml)  # raises if malformed

    def test_publish_writes_empty_feeds_and_a_forward_for_every_old_address(self):
        self._write_posts([POST])
        with open(gp.RESEARCH_POSTS_FILE, "w", encoding="utf-8") as f:
            json.dump([{"slug": "research-002-calibration-mlb"}], f)
        gp.publish("_site")
        for name in ("posts.json", "research_posts.json"):
            with open(os.path.join("_site", name), encoding="utf-8") as f:
                self.assertEqual(json.load(f), [])
        for slug in (POST["slug"], "research-002-calibration-mlb"):
            with open(os.path.join("_site", "posts", f"{slug}.html"), encoding="utf-8") as f:
                self.assertIn('http-equiv="refresh"', f.read())

    def test_the_deploy_workflows_publish_no_old_article(self):
        root = os.path.dirname(os.path.dirname(os.path.abspath(gp.__file__)))
        for name in ("deploy.yml", "publish-snapshot.yml"):
            with open(os.path.join(root, ".github", "workflows", name), encoding="utf-8") as f:
                text = f.read()
            self.assertIn("python pipeline/generate_posts.py publish _site", text)
            self.assertNotIn('pathlib.Path("posts") / f"', text)

    def test_an_empty_post_list_still_writes_a_valid_sitemap(self):
        self.assertEqual(gp.regenerate_sitemap(), 3)
        import xml.etree.ElementTree as ET
        with open("sitemap.xml", encoding="utf-8") as f:
            ET.fromstring(f.read())


if __name__ == "__main__":
    unittest.main()
