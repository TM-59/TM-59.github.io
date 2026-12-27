"""Build the site into docs/, which GitHub Pages serves.

python3 build.py            write the pages (English at /, Japanese at /ja/)
python3 build.py --check    fail if the pages in docs/ differ from what the sources give
python3 build.py --exhibits rebuild docs/play/ from the main branch of each public repository (needs git and emcc)
"""

import argparse
import html
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from string import Template

ROOT = Path(__file__).resolve().parent
DOCS = ROOT / "docs"
SITE = "https://tm-59.github.io"


def load(name: str) -> dict:
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def template(name: str) -> Template:
    return Template((ROOT / "src" / name).read_text(encoding="utf-8"))


def escaped(values: dict) -> dict:
    return {key: html.escape(value) for key, value in values.items() if isinstance(value, str)}


def card(exhibit: dict, words: dict) -> str:
    text = words["exhibits_text"][exhibit["id"]]
    query = "?lang=ja" if words["lang"] == "ja" else ""
    return template("card.html").substitute(
        escaped(text),
        id=exhibit["id"],
        shot=exhibit["shot"],
        repository=exhibit["repository"],
        link=f"/play/{exhibit['id']}/{query}",
        steps="\n".join(f"<li>{html.escape(step)}</li>" for step in text["try"]),
        try_h=html.escape(words["try"]),
        check_h=html.escape(words["check"]),
        open=html.escape(words["open"]),
    )


def pages() -> dict[str, str]:
    strings = {lang: load(f"locales/{lang}.json") for lang in ("en", "ja")}
    exhibits = load("exhibits.json")["exhibits"]
    made = {}
    for path, lang in (("index.html", "en"), ("ja/index.html", "ja")):
        words = strings[lang]
        cards = "\n".join(card(exhibit, words) for exhibit in exhibits)
        made[path] = template("page.html").substitute(escaped(words), site=SITE, cards=cards)
    made["404.html"] = template("missing.html").substitute(
        {f"{lang}_{key}": html.escape(strings[lang][name]) for lang in strings
         for key, name in (("missing", "missing"), ("back", "back_home"))}
    )
    urls = "\n".join(f"<url><loc>{SITE}{path}</loc></url>" for path in ("/", "/ja/"))
    made["sitemap.xml"] = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n'
    )
    made["robots.txt"] = f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n"
    for name in ("site.css", "hero.mjs", "icon.svg"):
        made[name] = (ROOT / "src" / name).read_text(encoding="utf-8")
    return made


def build_exhibits() -> None:
    commits = {}
    for exhibit in load("exhibits.json")["exhibits"]:
        with tempfile.TemporaryDirectory() as work:
            clone = Path(work) / exhibit["id"]
            subprocess.run(["git", "clone", "-q", "--depth", "1", "--branch", "main",
                            exhibit["repository"], str(clone)], check=True)
            subprocess.run(["make", "-s", "web"], cwd=clone, check=True)
            head = subprocess.run(["git", "rev-parse", "HEAD"], cwd=clone, check=True,
                                  capture_output=True, text=True).stdout.strip()
            target = DOCS / "play" / exhibit["id"]
            shutil.rmtree(target, ignore_errors=True)
            shutil.copytree(clone / "dist", target)
            commits[exhibit["id"]] = head
            print(exhibit["id"], head[:7])
    (DOCS / "play" / "commits.json").write_text(json.dumps(commits, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--exhibits", action="store_true")
    options = parser.parse_args()
    if options.exhibits:
        build_exhibits()
    made = pages()
    if options.check:
        stale = [path for path, text in made.items()
                 if not (DOCS / path).is_file() or (DOCS / path).read_text(encoding="utf-8") != text]
        print("stale: " + " ".join(stale) if stale else f"{len(made)} files up to date")
        return 1 if stale else 0
    for path, text in made.items():
        (DOCS / path).parent.mkdir(parents=True, exist_ok=True)
        (DOCS / path).write_text(text, encoding="utf-8")
    print(f"wrote {len(made)} files")
    return 0


if __name__ == "__main__":
    sys.exit(main())
