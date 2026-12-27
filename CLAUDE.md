# TM-59.github.io

A place to try the public simulations in a browser. English is the main language; Japanese is at `/ja/`.

- Reader: someone who searched for an interactive simulation of tunnelling, orbits or solitons and wants to move something within ten seconds.
- Write the words in `locales/en.json` first, then `locales/ja.json`. Both must have the same keys, steps and numbers (`make test`).
- `docs/` is generated and is what GitHub Pages serves. Edit `src/`, `locales/` and `exhibits.json`, then run `make build`.
- An exhibit must be a public repository whose browser build works from a sub-path, loads nothing from outside, and opens in Japanese with `?lang=ja`. Take numbers in the text from that repository's own measurements.
- No sign-in, tracking, advertising, third-party images, audio or fonts.
- Before a pull request: `make check`. CI runs only `make test`; browser tests are local.
- Work branch → pull request into `dev` → `main` through a pull request from `dev`. `main` is protected. Merging into `main` publishes the site.
- Public repository: English commits and pull requests, no private names or paths, no generative-AI signature.
