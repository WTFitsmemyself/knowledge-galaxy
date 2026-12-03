"""Run: python -m unittest discover -s tests"""
import os
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent.parent))
import server  # noqa: E402


class ServerTest(unittest.TestCase):
    def test_title_match_outranks_body_match(self):
        nodes = [{"id": 0, "label": "Other", "excerpt": "pricing"}, {"id": 1, "label": "Pricing Formula", "excerpt": "x"}]
        self.assertEqual(server.top_notes("pricing formula", nodes), [1, 0])

    def test_environment_fills_in_a_missing_key_but_config_wins(self):
        with mock.patch.dict(os.environ, {"ANTHROPIC_API_KEY": "from-env"}):
            with mock.patch.object(server, "CONFIG", Path("/nonexistent/config.json")):
                self.assertEqual(server.load_config()["api_key"], "from-env")
            with mock.patch.object(server, "CONFIG", Path(__file__).parent.parent / "config.example.json"):
                cfg = server.load_config()
                self.assertEqual(cfg["api_key"], "from-env")  # placeholder key is not a key
                self.assertEqual(cfg["base_url"], "http://127.0.0.1:31415")  # config value kept


if __name__ == "__main__":
    unittest.main()
