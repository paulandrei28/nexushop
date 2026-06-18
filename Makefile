.PHONY: up down build logs test lint clean seed help load-test

COMPOSE = docker compose

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

up: ## Start all services
	$(COMPOSE) up -d --build

down: ## Stop all services
	$(COMPOSE) down

build: ## Build all images without starting
	$(COMPOSE) build

logs: ## Tail logs for all services
	$(COMPOSE) logs -f

logs-service: ## Tail logs for a specific service (usage: make logs-service SVC=product-service)
	$(COMPOSE) logs -f $(SVC)

restart: ## Restart a specific service (usage: make restart SVC=product-service)
	$(COMPOSE) restart $(SVC)

ps: ## Show running services
	$(COMPOSE) ps

test: ## Run all unit tests
	$(COMPOSE) exec product-service pytest tests/ -v
	$(COMPOSE) exec order-service pytest tests/ -v
	$(COMPOSE) exec inventory-service pytest tests/ -v
	$(COMPOSE) exec user-service pytest tests/ -v
	$(COMPOSE) exec gateway pytest tests/ -v

test-local: ## Run tests locally (no Docker)
	cd product-service && python -m pytest tests/ -v
	cd order-service && python -m pytest tests/ -v
	cd inventory-service && python -m pytest tests/ -v
	cd user-service && python -m pytest tests/ -v
	cd gateway && python -m pytest tests/ -v

lint: ## Run linters (black + flake8)
	black --check .
	flake8 --max-line-length=88 --extend-ignore=E203,W503,E402 --exclude=node_modules,dist,.angular,__pycache__,venv .

format: ## Auto-format code with black
	black .

seed: ## Seed the database with sample data
	$(COMPOSE) exec product-service python -m scripts.seed_data

clean: ## Remove all containers, volumes, and images
	$(COMPOSE) down -v --rmi local

migrate: ## Run database migrations for a service (usage: make migrate SVC=product-service)
	$(COMPOSE) exec $(SVC) alembic upgrade head

health: ## Check health of all services
	@echo "Gateway:" && curl -s http://localhost:8000/health | python -m json.tool || echo "DOWN"
	@echo "Product Service:" && curl -s http://localhost:8001/health | python -m json.tool || echo "DOWN"
	@echo "Order Service:" && curl -s http://localhost:8002/health | python -m json.tool || echo "DOWN"
	@echo "Inventory Service:" && curl -s http://localhost:8003/health | python -m json.tool || echo "DOWN"
	@echo "Notification Service:" && curl -s http://localhost:8004/health | python -m json.tool || echo "DOWN"
	@echo "User Service:" && curl -s http://localhost:8005/health | python -m json.tool || echo "DOWN"

load-test: ## Run Locust load tests (usage: make load-test or make load-test USERS=50 RATE=5)
	@echo "Starting Locust -- open http://localhost:8089"
	cd load-tests && pip install -q -r requirements.txt && \
		locust -f locustfile.py --host=http://localhost:8000 \
		$(if $(USERS),--users $(USERS),) \
		$(if $(RATE),--spawn-rate $(RATE),)

load-test-headless: ## Run load test without UI (usage: make load-test-headless USERS=20 RATE=2 TIME=60s)
	cd load-tests && pip install -q -r requirements.txt && \
		locust -f locustfile.py --host=http://localhost:8000 \
		--headless --users $(or $(USERS),20) --spawn-rate $(or $(RATE),2) \
		--run-time $(or $(TIME),60s) --html load-test-report.html
