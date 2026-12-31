.DEFAULT_GOAL := help

.PHONY: help install build dev start

help: ## Show available make commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-14s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	npm install

build: ## Compile TypeScript
	npm run build

dev: ## Watch and compile TypeScript
	npm run dev

start: ## Start MCP server
	npm start
