.PHONY: build exhibits shots test smoke check play
build: ## write the pages into docs/
	python3 build.py
exhibits: ## rebuild docs/play/ from the public repositories (needs emcc on PATH)
	python3 build.py --exhibits
shots: ## retake the front-page pictures from the exhibits (needs Playwright)
	node tests/shots.cjs
test:
	python3 -m unittest discover -s tests
smoke: ## drive the site in a browser (needs Playwright)
	node tests/smoke.cjs
check: test smoke
play:
	python3 -m http.server 4309 --bind 127.0.0.1 --directory docs
