SHELL := bash
.SHELLFLAGS := -euo pipefail -c
.DEFAULT_GOAL := help

.PHONY: help help-all fmt fmt-check lint test validate build generate release

help: ## One-screen help (make help-all for every target)
	@grep -hE '^(fmt|fmt-check|lint|test|validate|build|generate|release):.*##' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  make %-12s %s\n", $$1, $$2}'
	@echo ""
	@echo "Everything else: make help-all; the Vite dev server is pnpm dev."

help-all: ## Every target with its description
	@grep -hE '^[a-zA-Z0-9_-]+:.*##' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  make %-24s %s\n", $$1, $$2}'

fmt: ## Rewrite formatting in place (buf format)
	pnpm format

fmt-check: ## Check formatting without modifying files (buf format)
	buf format --diff --exit-code

lint: ## Run offline static lint checks without Playwright downloads
	pnpm lint

test: export PLAYWRIGHT_SHARD := 1/1
test: export PLAYWRIGHT_PROJECTS := all
test: test-unit test-storybook test-browser test-performance ## Run the full test suite (unit + storybook + browser)

define ensure_node_modules
	@if [ ! -d node_modules ]; then pnpm install --frozen-lockfile; fi
endef

define ensure_browsers
	@if [ "$${PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD:-0}" != "1" ] && ! node -e "import { existsSync } from 'node:fs'; import { chromium, firefox, webkit } from '@playwright/test'; const ok = { chromium: () => existsSync(chromium.executablePath()), webkit: () => existsSync(webkit.executablePath()), firefox: () => existsSync(firefox.executablePath()) || (process.platform === 'linux' && process.arch === 'x64' && Boolean(process.env.FLOX_ENV) && existsSync(process.env.FLOX_ENV + '/firefox/firefox')) }; process.exit(process.argv.slice(1).every(b => ok[b]?.()) ? 0 : 1);" $(1); then \
		pnpm exec playwright install $(1); \
	fi
endef

validate: ## Run the everyday Chromium offline gate
	$(call ensure_node_modules)
	$(call ensure_browsers,chromium)
	PLAYWRIGHT_PROJECTS=chromium pnpm validate

build: ## Build the app and library bundles
	pnpm build && pnpm build:lib

generate: ## Regenerate proto-derived types
	pnpm gen:proto

release: ## Tag and push vVERSION from a clean pushed tree
	$(MAKE) validate-full VALIDATE_FULL_SLICE=
	node scripts/release.mjs

include make/tasks.mk
