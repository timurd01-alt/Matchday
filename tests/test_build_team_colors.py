"""build_team_colors.py: Wikipedia's college colour table fills basketball-only schools."""
import unittest

from pipeline import build_team_colors as tc

LUA = '''return {
["Gonzaga Bulldogs"] = {"041E42", "FFFFFF", "C8102E", name1="navy blue"},
["Same Color Cats"] = {"112233", "112233", "AABBCC"},
  ["Seattle Chieftains"] = "Gonzaga Bulldogs",
["Miami RedHawks"] = {"C3142D", "FFFFFF"},
}'''


class WikipediaColourTests(unittest.TestCase):
    def test_table_reads_rows_and_aliases(self):
        table = tc.wikipedia_table(LUA)
        self.assertEqual(table["gonzaga bulldogs"], ("#041e42", "#ffffff"))
        self.assertEqual(table["same color cats"], ("#112233", "#aabbcc"))
        self.assertEqual(table["seattle chieftains"], table["gonzaga bulldogs"])

    def test_entries_key_full_name_and_the_schedules_school(self):
        out, missing = tc.wikipedia_entries(tc.wikipedia_table(LUA), ["Gonzaga Bulldogs", "Nowhere Owls"],
                                            ["Gonzaga", "Gonzaga State"])
        self.assertEqual(out["gonzaga bulldogs"], ["#041e42", "#ffffff", "GONZ"])
        self.assertEqual(out["gonzaga"], out["gonzaga bulldogs"])
        self.assertNotIn("gonzaga state", out)
        self.assertEqual(missing, ["Nowhere Owls"])

    def test_letters(self):
        self.assertEqual([tc.letters(n) for n in ("Yale", "Gonzaga", "Long Island University", "Saint Mary's")],
                         ["YALE", "GONZ", "LIU", "SM"])


if __name__ == "__main__":
    unittest.main()
