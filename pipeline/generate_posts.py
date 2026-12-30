"""generate_posts.py — the sitemap, and the retired posts' addresses.

posts.json still lists the posts the site once published, but every one was
written from the retired in-house model, so since Build 1218E none is shown:
each address forwards to the home page and the sitemap leaves them out.
Called once per run from multi_fetch.py; the deploy workflows call
`generate_posts.py publish _site` to write the published copies.

The weekly model recaps this module used to write were graded from the retired
in-house model and were removed with it.
"""
import json
import os

from post_layout import BASE_URL, _esc

POSTS_FILE = "posts.json"
POSTS_DIR = "posts"
RESEARCH_POSTS_FILE = "research_posts.json"
PUBLIC_CONTENT_COMPETITIONS = (
    # College only. The hourly job was still writing Serie A recaps for a site
    # that no longer publishes Serie A.
    ("ncaaf", "College Football", "ncaaf"),
    ("ncaam", "Men's College Basketball", "basketball"),
)
PUBLIC_CONTENT_KEYS = {key for key, _, _ in PUBLIC_CONTENT_COMPETITIONS}

def _load_json(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def _is_public_comp(comp_key):
    return str(comp_key or "").lower() in PUBLIC_CONTENT_KEYS


# Whether an ALREADY-PUBLISHED post may stay in posts.json. Deliberately wider
# than _is_public_comp: that answers "may this competition publish a recap",
# where "all" is not a competition and must stay rejected. Editorial desk posts
# (weekly scorecards, market audits, availability trackers, methodology notes)
# cover the whole board and are stored with comp "all", so reusing the
# competition gate as a retention filter silently deleted 9 of 13 published
# posts the first time any competition published a recap -- posts.json is
# rewritten from this filtered list, so the drop was permanent, and it took
# out refining-the-record-2026-07-26, which test_analysis_mode pins by id via
# next(...) -> StopIteration -> "Run required test suite" fails -> the hourly
# refresh/deploy fails. It presented as intermittent only because whether a
# given CI run saw a culled posts.json depended on what the actions/cache
# restore handed it. deploy.yml's site-assembly step already carries this exact
# allowlist ({"all", "wc", ...}); this is the same rule at the source.
EDITORIAL_CONTENT_KEY = "all"


def _is_public_post(post):
    comp = str((post or {}).get("comp") or "").lower()
    return comp == EDITORIAL_CONTENT_KEY or _is_public_comp(comp)


def load_posts():
    return _load_json(POSTS_FILE, [])


# Addresses the site published before 2026-09-25 that no longer exist: every
# post page ever committed (git history), the research write-ups and the old
# root pages. Search engines still hold them; each forwards to the nearest
# live page instead of a 404.
OLD_POST_SLUGS = (
    "epl-2026-08-22", "epl-2026-08-30", "friday-model-vs-market-2026-08-07",
    "friday-model-vs-market-2026-08-14", "hypothetical-bills-lions-2026-08-01",
    "laliga-2026-08-21", "laliga-2026-08-28", "ligue1-2026-08-29",
    "matchday-10-college-football-2026-07-27", "matchday-10-college-football-2026-08-10",
    "matchday-10-premier-league-2026-08-17", "mlb-2026-08-21", "mlb-2026-08-28",
    "ncaaf-2026-09-04", "ncaaf-2026-09-11", "refining-the-record-2026-07-26",
    "seriea-2026-08-24", "seriea-2026-08-31",
    "transparent-weekly-scorecard-2026-07-26", "transparent-weekly-scorecard-2026-08-02",
    "transparent-weekly-scorecard-2026-08-09", "transparent-weekly-scorecard-2026-08-16",
    "wednesday-availability-tracker-2026-07-29", "wednesday-availability-tracker-2026-08-05",
    "wednesday-availability-tracker-2026-08-12",
    "research-001-model-experiments", "research-002-calibration-mlb",
)
OLD_ROOT_PAGES = {
    "tactics-football.html": "learn/",
    "tactics-basketball.html": "learn/",
    "tactics-soccer.html": "",
    "tactics-baseball.html": "",
    "tactics-hockey.html": "",
    "content.html": "",
    "mini.html": "",
    "roadmap.html": "?view=workshop",
}


def render_retired_html(post, target=""):
    """The page left at a retired post's address.

    Every post here was written from the in-house model retired on 2026-09-25:
    its picks, injury notes and market talk describe a site Matchday no longer
    is, and search engines kept sending people to them (owner, 2026-12-18).
    An instant refresh is read by Google as a permanent move, so the address
    hands its search standing to the home page and a visitor lands on the live
    site instead of an old article.
    """
    title = "Matchday Terminal"
    url = BASE_URL + target
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{_esc(title)}</title>
<link rel="canonical" href="{url}">
<meta http-equiv="refresh" content="0; url={url}">
<script>location.replace("{url}")</script>
</head>
<body>
<p>This page has moved. <a href="{url}">Go to Matchday Terminal</a>.</p>
</body>
</html>
"""


def _slugs(posts):
    return [str(post.get("slug") or post.get("id")) for post in posts
            if post.get("slug") or post.get("id")]


def rewrite_all_post_files():
    """Keep each retired post's address as a forward to the home page."""
    posts = [post for post in load_posts() if _is_public_post(post)]
    if not posts:
        return 0
    os.makedirs(POSTS_DIR, exist_ok=True)
    for post in posts:
        with open(os.path.join(POSTS_DIR, f"{post['slug']}.html"), "w", encoding="utf-8", newline="\n") as f:
            f.write(render_retired_html(post))
    return len(posts)


def publish(site_dir):
    """Write the posts part of the published site into site_dir.

    No article is published any more: the feeds go out empty, and every
    address a post or research write-up ever had forwards to the home page.
    """
    out = os.path.join(site_dir, POSTS_DIR)
    os.makedirs(out, exist_ok=True)
    retired = list(dict.fromkeys(
        _slugs(load_posts()) + _slugs(_load_json(RESEARCH_POSTS_FILE, [])) + list(OLD_POST_SLUGS)))
    for slug in retired:
        with open(os.path.join(out, f"{slug}.html"), "w", encoding="utf-8", newline="\n") as f:
            f.write(render_retired_html({"slug": slug}))
    for page, target in OLD_ROOT_PAGES.items():
        path = os.path.join(site_dir, page)
        if not os.path.exists(path):  # never cover a live page
            with open(path, "w", encoding="utf-8", newline="\n") as f:
                f.write(render_retired_html({}, target))
    for name in (POSTS_FILE, RESEARCH_POSTS_FILE):
        with open(os.path.join(site_dir, name), "w", encoding="utf-8", newline="\n") as f:
            f.write("[]\n")
    return len(retired)


def write_sitemap():
    """sitemap.xml for the site's own pages. build_static_pages.py appends
    every team, game and lesson page to it at deploy. Retired posts are left
    out: a sitemap that lists a forward tells a search engine to keep it."""
    urls = [
        (BASE_URL, "hourly", "1.0"),
        (BASE_URL + "legal.html", "monthly", "0.3"),
        (BASE_URL + "qa.html", "monthly", "0.5"),
    ]
    lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, freq, priority in urls:
        lines.append("  <url>")
        lines.append(f"    <loc>{_esc(loc)}</loc>")
        lines.append(f"    <changefreq>{freq}</changefreq>")
        lines.append(f"    <priority>{priority}</priority>")
        lines.append("  </url>")
    lines.append("</urlset>")
    with open("sitemap.xml", "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")
    return len(urls)


def regenerate_sitemap():
    """Called once per run from multi_fetch.py."""
    rewrite_all_post_files()
    return write_sitemap()


if __name__ == "__main__":
    import sys
    if len(sys.argv) == 3 and sys.argv[1] == "publish":
        print(f"retired post addresses: {publish(sys.argv[2])}")
    elif len(sys.argv) == 2 and sys.argv[1] == "sitemap":
        print(f"sitemap: {write_sitemap()} URLs")
    else:
        sys.exit("usage: generate_posts.py publish <site_dir> | sitemap")
