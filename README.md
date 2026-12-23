# FinStream — Full-stack Neo-Banking Demo

FinStream is an educational full-stack banking simulation built with Java 17, Spring Boot 3, PostgreSQL, Flyway, Redis, Kafka and React.

## Project structure
- `backend/` Spring Boot REST API, JPA entities, security, Flyway migrations and Kafka transaction-event pipeline.
- `frontend/` React + Vite dashboard.
- `docker-compose.yml` PostgreSQL, Redis and single-node Kafka (KRaft).

## Run locally
1. Install Java 17+, Maven 3.9+, Node 20+ and Docker Desktop.
2. From the project root run `docker compose up -d`.
3. In `backend`, copy `.env.example` values into your environment (or use local defaults), then run `mvn spring-boot:run`.
4. In `frontend`, run `npm install` and `npm run dev`.
5. Open `http://localhost:5173`. Backend Swagger UI: `http://localhost:8080/swagger-ui.html`.

## Main API routes
- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`
- `GET /api/v1/accounts/me`, `PUT /api/v1/accounts/{number}/status`
- `POST /api/v1/transfers` (requires `X-Idempotency-Key`), `GET /api/v1/transfers/history`
- `GET|POST /api/v1/beneficiaries`
- `GET|POST /api/v1/autopay`, `DELETE /api/v1/autopay/{id}`

## Important implementation notes
- Transfers are database transactions with pessimistic account-row locks, balance checks, and paired debit/credit ledger entries.
- Transfer requests require a caller-supplied idempotency key. The key is persisted with a unique constraint.
- Successful transfers publish a domain event after database commit; the Kafka consumer applies a simple high-value review log rule.
- AutoPay instructions can be created and cancelled. **The scheduled debit execution engine is not implemented**; no future debit will occur automatically.
- Redis is included in the local infrastructure but distributed locks, velocity windows and Redis-backed idempotency are not yet wired into transfer execution.
- The UI provides transaction history, summary analytics, beneficiaries, transfer, AutoPay instruction management, account freeze/unfreeze and theme switching.
- Fraud detection is a demonstration rule, not a production fraud model. This project is not suitable for handling real money, real credentials or production banking.

## Demo data
Flyway migration V2 inserts demo records. Inspect `V2__seed_demo_data.sql` for demo login details. Do not use those credentials outside a local disposable environment.

## Configuration
See `backend/.env.example`. Always replace the development JWT secret and database password before exposing the service.
