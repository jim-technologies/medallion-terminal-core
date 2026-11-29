# Router only, per MAKEFILE-CONTRACT.md: targets delegate to native tooling
# (pnpm) or guard; logic lives in scripts/.
.DEFAULT_GOAL := help

# Prevent implicit remakes before validation can run.
.SUFFIXES:
Makefile: ;

.PHONY: help help-all fmt test test-unit test-storybook test-browser test-performance validate validate-checks audit public-surface build build-storybook generate release

help: ## One-screen help (make help-all for every target)
	@echo "Daily:"
	@echo "  make fmt        rewrite formatting in place"
	@echo "  make test       full test suite (unit + storybook + browser)"
	@echo "  make validate   the everyday Chromium gate"
	@echo "  make generate   regenerate proto-derived types"
	@echo ""
	@echo "Everything else: make help-all; the Vite dev server is pnpm dev."

help-all: ## Every target with its description
	@grep -hE '^[a-zA-Z0-9_-]+:.*##' $(MAKEFILE_LIST) | sed -E 's/:.*## /\t/'

fmt: ## Rewrite formatting in place (buf format; TypeScript is gated by tsc, not a rewriter).
	pnpm format

test: export PLAYWRIGHT_SHARD := 1/1
test: export PLAYWRIGHT_PROJECTS := all
test: test-unit test-storybook test-browser test-performance ## Run the full test suite.

test-unit: ## Run the Node unit test project.
	pnpm test

test-storybook: ## Render every Storybook story in headless Chromium.
	pnpm install --frozen-lockfile
	pnpm exec playwright install chromium
	scripts/check-everyday-gate-report vitest-storybook -- pnpm test:storybook --reporter=default --reporter=json --outputFile.json=@REPORT@

test-browser: ## Run Playwright behavior checks (PLAYWRIGHT_SHARD=current/total and PLAYWRIGHT_PROJECTS=chromium,firefox select a CI slice).
	pnpm install --frozen-lockfile
	pnpm exec playwright install chromium firefox webkit
	pnpm test:browser

test-performance: ## Run the unsharded, single-worker browser performance phase (PLAYWRIGHT_PROJECTS selects browsers).
	pnpm install --frozen-lockfile
	pnpm exec playwright install chromium firefox webkit
	pnpm test:performance

.PHONY: validate-everyday validate-full
validate: ## Run the everyday gate.
	$(MAKE) check-everyday-gate
	$(MAKE) validate-everyday

# Dry-run safety applies across this Makefile and its inspected includes.
# Use recursive Make only as a standalone gate command, propagate recipe errors
# without - or + prefixes, and avoid side-effecting Make functions such as shell.
.PHONY: check-everyday-gate
check-everyday-gate: ## Check validation direction and run the guard self-test.
	@scripts/check-everyday-gate "$(MAKE_COMMAND)" chromium .
	@scripts/check-everyday-gate-test "$(MAKE_COMMAND)" chromium .

validate-everyday:
	scripts/check-dep-tools
	pnpm install --frozen-lockfile
	pnpm exec playwright install chromium
	PLAYWRIGHT_PROJECTS=chromium pnpm validate

# Hosted CI runs the full gate in slices with its existing project selection.
ifdef VALIDATE_FULL_SLICE
FULL_SLICE_TARGETS := validate-checks test-storybook test-browser test-performance
ifeq ($(filter $(VALIDATE_FULL_SLICE),$(FULL_SLICE_TARGETS)),)
$(error Unknown VALIDATE_FULL_SLICE: $(VALIDATE_FULL_SLICE))
endif
validate-full: $(VALIDATE_FULL_SLICE)
else
validate-full: check-everyday-gate ## Run the gate on all three engines.
	scripts/check-dep-tools
	pnpm install --frozen-lockfile
	pnpm exec playwright install chromium firefox webkit
	PLAYWRIGHT_PROJECTS=all pnpm validate
endif

validate-checks: check-everyday-gate ## Run the gate's guards, unit tests, builds and artifact checks without browsers.
	scripts/check-dep-tools
	pnpm install --frozen-lockfile
	pnpm validate:checks

audit: ## Network-dependent supply-chain audit, outside the gate (weekly in audit.yml): shipped dependencies' advisories, then a Git-history secret scan.
	pnpm audit --prod
	gitleaks git . --no-banner --redact

public-surface: ## Guard the public surface: tracked content, paths, and unpushed commit messages (the first step of validate).
	pnpm check:surface

build: ## Build the app and library bundles.
	pnpm build && pnpm build:lib

build-storybook: ## Build the static Storybook catalog (the docs/pages artifact).
	pnpm install --frozen-lockfile
	pnpm build:storybook

generate: ## Regenerate proto-derived types (validate fails if committed output is stale).
	pnpm gen:proto

release: ## Tag and push vVERSION from a clean tree whose HEAD is on origin/main (Git-only distribution; no registry publish).
	$(MAKE) validate-full VALIDATE_FULL_SLICE=
	node scripts/release.mjs

.PHONY: pin-everyday-gate
pin-everyday-gate: ## Refresh reviewed CI and validation pins.
	@scripts/check-everyday-gate --pin "$(MAKE_COMMAND)" chromium .
