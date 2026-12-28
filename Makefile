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
	scripts/check-dep-tools
	pnpm lint

test: export PLAYWRIGHT_SHARD := 1/1
test: export PLAYWRIGHT_PROJECTS := all
test: test-unit test-storybook test-browser test-performance ## Run the full test suite (unit + storybook + browser)

validate: ## Run the everyday Chromium offline gate
	scripts/check-dep-tools
	pnpm install --frozen-lockfile
	pnpm exec playwright install chromium
	PLAYWRIGHT_PROJECTS=chromium pnpm validate

build: ## Build the app and library bundles
	pnpm build && pnpm build:lib

generate: ## Regenerate proto-derived types
	pnpm gen:proto

release: ## Tag and push vVERSION from a clean pushed tree
	$(MAKE) validate-full VALIDATE_FULL_SLICE=
	node scripts/release.mjs

include make/tasks.mk
