# TM-59.github.io

**[tm-59.github.io](https://tm-59.github.io/)** ([Japanese](https://tm-59.github.io/ja/)) — physics simulations written in C, running in the browser.

| Exhibit | What you do | Measured against theory |
|---|---|---|
| [Tunnelling and the double slit](https://tm-59.github.io/play/quantum-hopper/) | Raise a wall and see how much of a quantum wave still gets through | Stripe spacing 28.7, thin-wall formula 29.6 |
| [Changing orbit](https://tm-59.github.io/play/gravity-well/) | Move a spacecraft to a wider orbit with short burns | Jacobi constant drifts by at most 9.4 × 10⁻⁸ over 60 time units |
| [Waves that pass through each other](https://tm-59.github.io/play/field-ripple/) | Throw two kinks at each other | Forward shift 1.20079, exact formula 1.20057 |

![A wave passing through two slits, and the stripes it leaves on a far screen](docs/shots/slits.jpg)

The solver, theory handbook and tests of each exhibit are in its own repository: [quantum-hopper](https://github.com/TM-59/quantum-hopper), [gravity-well](https://github.com/TM-59/gravity-well), [field-ripple](https://github.com/TM-59/field-ripple). The wave on the front page is the quantum-hopper solver as well.

## Build

Python 3 with its standard library writes the pages. The exhibits need Git and [Emscripten](https://emscripten.org/); the browser test needs [Playwright](https://playwright.dev/).

```sh
make build      # pages in docs/, from src/ and locales/
make exhibits   # docs/play/, from the main branch of the three repositories
make shots      # the pictures in docs/shots/, taken from the exhibits
make test       # pages up to date, both languages complete, no broken local links
make smoke      # send the wave, compare with theory, open every exhibit in both languages
make play       # http://127.0.0.1:4309
```

GitHub Pages serves `docs/` on `main`. The built exhibits are kept in the repository so that the site is exactly what was tested; `docs/play/commits.json` records the commit each one came from.

## Limits

- The browser test has run in Chromium, at desktop and phone sizes. Safari and Firefox are untested.
- The stripe spacing differs from the formula by 3 %. The formula assumes a wall without thickness.
- An exhibit changes here only after `make exhibits` is run again.

## License

[MIT](LICENSE). The illustrations and music were generated for the exhibits; each repository records how.
