"""Research's weather games: which games are listed, and what is never published."""
import datetime as dt
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import provider_adapters  # noqa: E402
import weather_games as wg  # noqa: E402

NOW = dt.datetime(2026, 12, 22, 12, tzinfo=dt.timezone.utc)


def final(i, hs=20, as_=10, status="FINISHED"):
    return {"game_id": f"ncaaf-{i}", "date_utc": f"2026-10-{i:02d}T18:00Z", "status": status,
            "home_name": f"Home{i}", "away_name": f"Away{i}", "home_score": str(hs), "away_score": str(as_)}


def weather(i, **kw):
    return {"id": i, "gameIndoors": False, "temperature": 50.0 + i, "windSpeed": float(i), "precipitation": 0, "snowfall": 0, **kw}


class WeatherGames(unittest.TestCase):
    def test_lists_are_short_sorted_and_only_finished_outdoor_games(self):
        rows = [weather(i) for i in range(1, 13)] + [weather(20, temperature=-9.0), weather(21, gameIndoors=True, temperature=-9.0)]
        finals = [final(i) for i in range(1, 13)] + [final(20, status="SCHEDULED"), final(21)]
        data = wg.payload(2026, rows, finals)
        self.assertEqual([g["home"] for g in data["coldest"]], [f"Home{i}" for i in range(1, 9)])
        self.assertEqual(data["windiest"][0]["home"], "Home12")
        self.assertEqual(data["wettest"], [])  # a dry season lists nothing, never a dry "wettest" game
        self.assertEqual(data["games"], 12)

    def test_missing_readings_are_skipped_not_read_as_zero(self):
        data = wg.payload(2026, [weather(1, temperature=None, windSpeed=None), weather(2)], [final(1), final(2)])
        self.assertEqual([g["home"] for g in data["coldest"]], ["Home2"])
        self.assertEqual(sum(b["games"] for b in data["bands"]), sum(n for n, _ in wg.PAST) + 1)

    def test_bands_add_this_season_to_the_past(self):
        data = wg.payload(2026, [weather(1, windSpeed=25.0)], [final(1, 30, 11)])
        n, pts = wg.PAST[-1]
        self.assertEqual(data["bands"][-1], {"label": "20+", "games": n + 1, "points": round((pts + 41) / (n + 1), 1)})

    def test_one_read_a_day_and_none_out_of_season(self):
        class Adapter:
            calls = 0

            def _get(self, path, params):
                Adapter.calls += 1
                return [weather(1)]
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(wg, "STORE", Path(tmp)):
            self.assertEqual(wg.refresh(NOW, Adapter()), 2)
            self.assertEqual(wg.refresh(NOW + dt.timedelta(hours=3), Adapter()), 0)
            self.assertEqual(Adapter.calls, 2)
            self.assertEqual(wg.refresh(NOW + dt.timedelta(days=100), Adapter()), 0)
            self.assertEqual(Adapter.calls, 2)

    def test_a_missing_store_never_fails_the_publish(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(wg, "STORE", Path(tmp) / "none"):
            self.assertEqual(wg.main(["x", tmp]), 0)
            self.assertFalse((Path(tmp) / "research_weather_ncaaf.json").exists())

    def test_the_read_is_background_tier_and_the_rows_stay_private(self):
        self.assertEqual(provider_adapters.endpoint_tier("https://api.collegefootballdata.com/games/weather?year=2026"), 4)
        self.assertEqual(wg.STORE.parts[0], "archive")
        self.assertIn("archive/", (ROOT / ".gitignore").read_text(encoding="utf-8").splitlines())
        for name in ("deploy.yml", "publish-snapshot.yml"):
            text = (ROOT / ".github/workflows" / name).read_text(encoding="utf-8")
            self.assertIn("research-graphics.js", text)
            self.assertIn("python pipeline/weather_games.py _site", text)


class CardCredit(unittest.TestCase):
    def test_a_card_with_weather_shows_the_credit_in_words(self):
        # Open-Meteo's licence asks for it beside the data; a tooltip is not enough.
        source = (Path(__file__).resolve().parent.parent / "app-4-features.js").read_text(encoding="utf-8")
        self.assertRegex(source, r'class="wxCredit"[^`]*>Weather data by Open-Meteo\.com</a>')
        self.assertIn("</div>${wxCredit}", source)


if __name__ == "__main__":
    unittest.main()
