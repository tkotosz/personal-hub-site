# personal-hub-site's tasks. Everything runs in containers (Node from the pinned image; the browser tests in Playwright's
# image). No platform needed: the browser tests run the built site on invented data.
export HOST_UID := $(shell id -u)
export HOST_GID := $(shell id -g)
PORT := 5197
NODE_IMAGE := node:26.15.0-alpine
NODE := docker run --rm -u $(HOST_UID):$(HOST_GID) -e npm_config_cache=/tmp/npm -v $(CURDIR):/app -w /app
# Dependabot updates the exact playwright-core pin. Its Chromium build must match the image.
PLAYWRIGHT_VERSION := $(shell sed -nE 's/^[[:space:]]*"playwright-core":[[:space:]]*"([0-9]+\.[0-9]+\.[0-9]+)".*/\1/p' package.json)
PLAYWRIGHT := mcr.microsoft.com/playwright:v$(PLAYWRIGHT_VERSION)-noble

.PHONY: lint test test-browser test-image check mock

lint: ## TypeScript (strict, no emit)
	$(NODE) $(NODE_IMAGE) sh -c 'npm ci -s --no-audit --no-fund && npm run -s lint'

test: ## Unit tests (Vitest): the server, the saved queries, what is computed
	$(NODE) $(NODE_IMAGE) sh -c 'npm ci -s --no-audit --no-fund && npm run -s test'

test-browser: ## Browser tests: Chromium on the built site with invented data (mock/)
	$(NODE) -e HOME=/tmp $(PLAYWRIGHT) sh -c 'npm ci -s --no-audit --no-fund && npx vite build --logLevel warn && npm run -s test:browser'

test-image: ## Builds the image and tries it: it starts, hands out the app and brings the saved queries
	tests/image.sh

check: lint test test-browser test-image ## Everything above

mock: ## The site on http://localhost:$(PORT) with invented data (no platform needed)
	$(NODE) -p 127.0.0.1:$(PORT):$(PORT) $(NODE_IMAGE) sh -c 'npm ci -s --no-audit --no-fund && npm run -s mock'
