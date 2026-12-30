import datetime
import unittest
from email.utils import format_datetime
from unittest import mock

import fetch_data


class NewsFreshnessTests(unittest.TestCase):
    def test_stale_future_and_undated_articles_are_rejected(self):
        now = datetime.datetime(2026, 7, 27, 12, tzinfo=datetime.timezone.utc)
        fresh = {"published": (now - datetime.timedelta(days=2)).isoformat()}
        stale = {"published": (now - datetime.timedelta(days=8)).isoformat()}
        future = {"published": (now + datetime.timedelta(hours=25)).isoformat()}

        self.assertTrue(fetch_data._news_is_fresh(fresh, now))
        self.assertFalse(fetch_data._news_is_fresh(stale, now))
        self.assertFalse(fetch_data._news_is_fresh(future, now))
        self.assertFalse(fetch_data._news_is_fresh({"published": ""}, now))

    def test_balancing_cannot_resurface_stale_cached_article(self):
        now = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0)
        items = [
            {"headline": "Fresh", "source": "A", "published": now.isoformat()},
            {"headline": "Ancient", "source": "B",
             "published": (now - datetime.timedelta(days=30)).isoformat()},
        ]
        self.assertEqual([item["headline"] for item in fetch_data._balanced_news(items)], ["Fresh"])



if __name__ == "__main__":
    unittest.main()

