.PHONY: test-unit test-storybook test-browser test-performance \
        validate-full validate-checks audit build-storybook

test-unit: ## Run the Node unit test project
	pnpm test

test-storybook: ## Render every Storybook story in headless Chromium
	$(call ensure_node_modules)
	$(call ensure_browsers,chromium)
	pnpm test:storybook

test-browser: ## Run Playwright behavior checks (PLAYWRIGHT_SHARD and PLAYWRIGHT_PROJECTS select a slice)
	$(call ensure_node_modules)
	$(call ensure_browsers,chromium firefox webkit)
	pnpm test:browser

test-performance: ## Run the unsharded, single-worker browser performance phase
	$(call ensure_node_modules)
	$(call ensure_browsers,chromium firefox webkit)
	pnpm test:performance

ifdef VALIDATE_FULL_SLICE
FULL_SLICE_TARGETS := validate-checks test-storybook test-browser test-performance
ifeq ($(filter $(VALIDATE_FULL_SLICE),$(FULL_SLICE_TARGETS)),)
$(error Unknown VALIDATE_FULL_SLICE: $(VALIDATE_FULL_SLICE))
endif
validate-full: $(VALIDATE_FULL_SLICE)
else
validate-full: ## Run the gate on all three engines
	$(call ensure_node_modules)
	$(call ensure_browsers,chromium firefox webkit)
	PLAYWRIGHT_PROJECTS=all pnpm validate
endif

validate-checks: ## Run guards, unit tests, builds, and artifact checks without browsers
	$(call ensure_node_modules)
	pnpm validate:checks

audit: ## Network-dependent supply-chain audit (shipped dependency advisories)
	pnpm audit --prod

build-storybook: ## Build the static Storybook catalog
	$(call ensure_node_modules)
	pnpm build:storybook
