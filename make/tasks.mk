.PHONY: test-unit test-storybook test-browser test-performance \
        validate-full validate-checks audit public-surface build-storybook

test-unit: ## Run the Node unit test project
	pnpm test

test-storybook: ## Render every Storybook story in headless Chromium
	pnpm install --frozen-lockfile
	pnpm exec playwright install chromium
	pnpm test:storybook

test-browser: ## Run Playwright behavior checks (PLAYWRIGHT_SHARD and PLAYWRIGHT_PROJECTS select a slice)
	pnpm install --frozen-lockfile
	pnpm exec playwright install chromium firefox webkit
	pnpm test:browser

test-performance: ## Run the unsharded, single-worker browser performance phase
	pnpm install --frozen-lockfile
	pnpm exec playwright install chromium firefox webkit
	pnpm test:performance

ifdef VALIDATE_FULL_SLICE
FULL_SLICE_TARGETS := validate-checks test-storybook test-browser test-performance
ifeq ($(filter $(VALIDATE_FULL_SLICE),$(FULL_SLICE_TARGETS)),)
$(error Unknown VALIDATE_FULL_SLICE: $(VALIDATE_FULL_SLICE))
endif
validate-full: $(VALIDATE_FULL_SLICE)
else
validate-full: ## Run the gate on all three engines
	scripts/check-dep-tools
	pnpm install --frozen-lockfile
	pnpm exec playwright install chromium firefox webkit
	PLAYWRIGHT_PROJECTS=all pnpm validate
endif

validate-checks: ## Run guards, unit tests, builds, and artifact checks without browsers
	scripts/check-dep-tools
	pnpm install --frozen-lockfile
	pnpm validate:checks

audit: ## Network-dependent supply-chain and secret audit
	pnpm audit --prod
	gitleaks git . --no-banner --redact

public-surface: ## Guard the public surface: tracked content, paths, and unpushed commit messages
	pnpm check:surface

build-storybook: ## Build the static Storybook catalog
	pnpm install --frozen-lockfile
	pnpm build:storybook
