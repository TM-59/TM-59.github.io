"""Checks that need no browser: python3 -m unittest discover -s tests"""

import importlib.util
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
spec = importlib.util.spec_from_file_location("build", ROOT / "build.py")
build = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build)


def shape(value: object) -> object:
    """The keys and list lengths of a value, without its words."""
    if isinstance(value, dict):
        return {key: shape(item) for key, item in value.items()}
    return len(value) if isinstance(value, list) else None


class Site(unittest.TestCase):
    def test_docs_match_the_sources(self) -> None:
        for path, text in build.pages().items():
            self.assertEqual((DOCS / path).read_text(encoding="utf-8"), text, path)

    def test_both_languages_say_the_same_things(self) -> None:
        english, japanese = (build.load(f"locales/{lang}.json") for lang in ("en", "ja"))
        self.assertEqual(shape(english), shape(japanese))
        for name, text in english["exhibits_text"].items():
            numbers = re.findall(r"\d+\.\d+", text["check"])
            self.assertTrue(numbers, name)
            for number in numbers:
                self.assertIn(number, japanese["exhibits_text"][name]["check"])

    def test_every_local_link_and_picture_exists(self) -> None:
        for page in ("index.html", "ja/index.html", "404.html"):
            text = (DOCS / page).read_text(encoding="utf-8")
            for link in re.findall(r'(?:href|src)="(/[^"#?]*)', text):
                target = DOCS / link.lstrip("/")
                self.assertTrue((target / "index.html" if link.endswith("/") else target).is_file(), f"{page}: {link}")

    def test_every_exhibit_records_the_commit_it_was_built_from(self) -> None:
        commits = json.loads((DOCS / "play/commits.json").read_text(encoding="utf-8"))
        self.assertEqual(set(commits), {exhibit["id"] for exhibit in build.load("exhibits.json")["exhibits"]})
        for commit in commits.values():
            self.assertRegex(commit, r"^[0-9a-f]{40}$")


if __name__ == "__main__":
    unittest.main()
