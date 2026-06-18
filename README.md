# NexuShop - Self-Healing Microservices E-Commerce Platform

A production-grade, event-driven e-commerce platform demonstrating microservices architecture, self-healing patterns, and full observability -- built with Python, Angular, Docker Compose, and CI/CD.

## Architecture

```mermaid
graph TB
    Client([Client / Angular Frontend])
    GW[API Gateway<br/>FastAPI + Redis]

    Client --> GW

    GW --> PS[Product Service<br/>Flask + PostgreSQL]
    GW --> OS[Order Service<br/>FastAPI + PostgreSQL]
    GW --> IS[Inventory Service<br/>Flask + PostgreSQL]
    GW --> US[User Service<br/>Flask + PostgreSQL]

    OS -- order.created --> RMQ[(RabbitMQ)]
    RMQ -- inventory.reserve --> IS
    IS -- inventory.reserved --> RMQ
    RMQ -- order.confirmed --> OS
    RMQ -- notification.send --> NS[Notification Service<br/>FastAPI + Mailhog]

    PS --> PG[(PostgreSQL<br/>products_db)]
    OS --> PG2[(PostgreSQL<br/>orders_db)]
    IS --> PG3[(PostgreSQL<br/>inventory_db)]
    US --> PG4[(PostgreSQL<br/>users_db)]

    subgraph Observability
        PROM[Prometheus]
        GRAF[Grafana]
        JAEG[Jaeger]
    end

    PS -.-> PROM
    OS -.-> PROM
    IS -.-> PROM
    PROM --> GRAF
    PS -.-> JAEG
    OS -.-> JAEG
    IS -.-> JAEG
```

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| API Gateway | FastAPI + Redis | Routing, JWT auth, rate limiting |
| User Service | Flask + PostgreSQL | Registration, login, JWT authentication |
| Product Service | Flask + PostgreSQL | Product catalog CRUD |
| Order Service | FastAPI + PostgreSQL | Order lifecycle, saga pattern |
| Inventory Service | Flask + PostgreSQL | Stock management |
| Notification Service | FastAPI | Event-driven email notifications |
| Messaging | RabbitMQ | Async event bus with dead letter queues |
| Caching | Redis | Rate limiting, response caching |
| Frontend | Angular 18 + nginx | Product browsing, cart, checkout, order tracking |
| Monitoring | Prometheus + Grafana | Metrics and dashboards |
| Tracing | OpenTelemetry + Jaeger | Distributed request tracing |
| CI/CD | GitHub Actions | Lint, test, build, integration tests |
| Load Testing | Locust | Performance benchmarking |

## Self-Healing Patterns

- **Circuit Breakers** (pybreaker) -- open after 5 failures, auto-reset after 30s
- **Retry with Exponential Backoff** (tenacity) -- transient failure recovery
- **Health Checks** -- `/health` and `/ready` endpoints on every service
- **Docker Healthchecks** -- automatic container restart on failure
- **Dead Letter Queues** -- failed messages captured for inspection
- **Graceful Degradation** -- cached responses when downstream services are unavailable

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Make (optional, for convenience commands)

### Run

```bash
# Start all services
make up
# or: docker compose up -d --build

# Check service health
make health

# View logs
make logs

# Seed sample products
make seed

# Run tests
make test

# Stop everything
make down

# Full cleanup (removes volumes)
make clean
```

### Service Endpoints

| Service | URL | Description |
|---|---|---|
| API Gateway | http://localhost:8000 | Unified entry point (JWT, rate limiting, circuit breakers) |
| Product Service | http://localhost:8001 | Product CRUD API |
| Order Service | http://localhost:8002 | Order lifecycle + saga orchestration |
| Inventory Service | http://localhost:8003 | Stock management + reservations |
| Notification Service | http://localhost:8004 | Event-driven email notifications |
| User Service | http://localhost:8005 | User registration + login + JWT |
| RabbitMQ Management | http://localhost:15672 | Message broker UI (guest/guest) |
| Frontend | http://localhost:4200 | Angular storefront |
| Mailhog | http://localhost:8025 | Email testing UI |
| Prometheus | http://localhost:9090 | Metrics collection + queries |
| Grafana | http://localhost:3000 | Dashboards (admin/admin) |
| Jaeger | http://localhost:16686 | Distributed tracing UI |

### API Examples

```bash
# --- Via API Gateway (port 8000) ---
# Browse products (public, no auth)
curl http://localhost:8000/products

# Register a new account
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "demo@nexushop.com", "password": "password123", "name": "Demo User"}'

# Login with credentials
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "demo@nexushop.com", "password": "password123"}'
# Response: {"access_token": "eyJ...", "token_type": "bearer", "user": {...}}

# Use token for protected endpoints
export TOKEN="eyJ..."

# Place an order (requires auth)
curl -X POST http://localhost:8000/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"customer_email": "buyer@example.com", "items": [{"product_id": "<id>", "product_name": "Keyboard", "quantity": 2, "unit_price": 49.99}]}'

# Check circuit breaker status
curl http://localhost:8000/gateway/circuits

# Check your JWT claims
curl http://localhost:8000/auth/me -H "Authorization: Bearer $TOKEN"

# --- Direct Service Access ---
# List products
curl http://localhost:8001/products

# Create a product
curl -X POST http://localhost:8001/products \
  -H "Content-Type: application/json" \
  -d '{"name": "Keyboard", "price": 49.99, "category": "Electronics"}'

# Get a product
curl http://localhost:8001/products/{id}

# Search products
curl "http://localhost:8001/products?search=keyboard&category=Electronics"

# Health check
curl http://localhost:8001/health
curl http://localhost:8001/ready

# --- Order Flow (Saga Pattern) ---
# 1. Set inventory for a product
curl -X POST http://localhost:8003/inventory \
  -H "Content-Type: application/json" \
  -d '{"product_id": "<product-id>", "quantity": 50}'

# 2. Place an order (triggers saga: order -> reserve -> confirm -> notify)
curl -X POST http://localhost:8002/orders \
  -H "Content-Type: application/json" \
  -d '{"customer_email": "buyer@example.com", "items": [{"product_id": "<product-id>", "product_name": "Keyboard", "quantity": 2, "unit_price": 49.99}]}'

# 3. Check order status (pending -> confirmed/failed)
curl http://localhost:8002/orders/<order-id>

# 4. Check emails sent (Mailhog UI)
# Open http://localhost:8025 in your browser
```

## Project Structure

```
.
├── docker-compose.yml          # Full stack orchestration
├── Makefile                    # Developer convenience commands
├── shared/                     # Shared libraries across services
│   ├── messaging.py            # RabbitMQ connection + helpers
│   ├── health.py               # Health check blueprint
│   ├── circuit_breaker.py      # Circuit breaker wrapper
│   ├── logging_config.py       # Structured JSON logging
│   ├── metrics.py              # Prometheus metric definitions
│   ├── metrics_flask.py        # Flask metrics middleware
│   ├── metrics_fastapi.py      # FastAPI metrics middleware
│   ├── tracing.py              # OpenTelemetry tracer setup
│   ├── tracing_flask.py        # Flask tracing middleware
│   └── tracing_fastapi.py      # FastAPI tracing middleware
├── monitoring/                 # Observability configuration
│   ├── prometheus.yml          # Scrape targets for all services
│   └── grafana/                # Grafana provisioning + dashboards
├── gateway/                    # API Gateway (FastAPI + Redis)
│   ├── Dockerfile
│   ├── app/
│   │   ├── main.py, auth.py, rate_limiter.py, service_proxy.py
│   └── tests/
├── product-service/            # Product catalog (Flask)
│   ├── Dockerfile
│   ├── app/
│   │   ├── main.py, models.py, routes.py, repository.py
│   └── tests/
├── order-service/              # Order lifecycle + saga (FastAPI)
│   ├── Dockerfile
│   ├── app/
│   │   ├── main.py, models.py, routes.py, events.py
│   └── tests/
├── inventory-service/          # Stock management (Flask)
│   ├── Dockerfile
│   ├── app/
│   │   ├── main.py, models.py, routes.py, events.py
│   └── tests/
├── notification-service/       # Email notifications (FastAPI)
│   ├── Dockerfile
│   ├── app/
│   │   ├── main.py, events.py, email_sender.py
│   └── tests/
├── user-service/               # User auth (Flask + bcrypt)
│   ├── Dockerfile
│   ├── app/
│   │   ├── main.py, models.py, routes.py
│   └── tests/
├── frontend/                   # Angular 18 storefront
│   ├── Dockerfile              # Multi-stage: node build + nginx serve
│   ├── nginx.conf              # SPA routing + API proxy to gateway
│   └── src/app/                # Standalone components, signals, lazy routes
├── scripts/
│   ├── init-databases.sql      # Creates per-service databases
│   └── seed_data.py            # Sample product data
├── load-tests/                 # Locust performance benchmarks
│   ├── locustfile.py           # Traffic simulation (shoppers + browsers)
│   └── requirements.txt
└── .github/workflows/          # CI/CD pipelines
    └── ci.yml                  # Lint, test, build, integration
```

## Observability

### Metrics (Prometheus + Grafana)

Every service exposes a `/metrics` endpoint with:
- **Request rate, latency (p50/p95/p99), error rate** per endpoint
- **Requests in-progress** gauge
- **Circuit breaker state and failure counts** (gateway)
- **Events published/consumed** counters (RabbitMQ)
- **Database query duration** histograms

Prometheus scrapes all 5 services every 15 seconds. Grafana ships with a pre-built **NexuShop Microservices Overview** dashboard (9 panels) auto-provisioned on startup.

### Distributed Tracing (OpenTelemetry + Jaeger)

All services are instrumented with OpenTelemetry and export traces via OTLP/gRPC to Jaeger. Trace context is propagated across service boundaries through HTTP headers, enabling end-to-end request visualization through the gateway, downstream services, and async event handlers.

## Development Roadmap

- [x] Phase 1: Foundation (infrastructure + Product Service)
- [x] Phase 2: Core Services (Order + Inventory + event-driven flow)
- [x] Phase 3: API Gateway + Self-Healing patterns
- [x] Phase 4: Observability (Prometheus, Grafana, Jaeger)
- [x] Phase 5: Angular Frontend (product browsing, cart, checkout, order tracking)
- [x] Phase 6: CI/CD + Load Testing + Polish

## CI/CD Pipeline

GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every push and PR to `main`:

```
lint (black + flake8)
  |
  +---> test-product-service
  +---> test-order-service
  +---> test-inventory-service
  +---> test-user-service
  +---> test-gateway
  +---> test-frontend (Angular build)
          |
          +---> docker-build (all images)
                  |
                  +---> integration (full stack smoke tests)
```

- **Lint**: black formatting check + flake8 linting
- **Unit Tests**: Each service tested in parallel with pytest
- **Frontend Build**: Angular production build verification
- **Docker Build**: All service images build successfully
- **Integration Tests**: Full stack up via Docker Compose -- health checks, auth flow, and order saga smoke tests

## Load Testing

[Locust](https://locust.io/) simulates realistic e-commerce traffic patterns:

```bash
# Interactive mode (web UI at http://localhost:8089)
make load-test

# Headless mode with report
make load-test-headless USERS=50 RATE=5 TIME=120s
```

**Traffic mix**: 60% product browsing, 20% order placement (full saga), 15% search/filter, 5% auth flow. Two user classes: authenticated shoppers and anonymous browsers.
