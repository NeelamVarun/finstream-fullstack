# FinStream Backend

Spring Boot 3.3 / Java 17 REST API.

## Prerequisites
Java 17+, Maven 3.9+, Docker Desktop.

## Start infrastructure
From the directory containing `docker-compose.yml`:
`docker compose up -d`

## Start API
From this `backend` directory:
`mvn spring-boot:run`

Swagger UI: `http://localhost:8082/swagger-ui.html`
Health: `http://localhost:8082/actuator/health`

Configure environment variables using `.env.example`. Spring Boot does not automatically load `.env`; export variables in your shell or configure them in your IDE run configuration.

The Kafka event consumer and producer require the Kafka service. PostgreSQL is required for the API. Redis is included in Docker Compose but is not yet integrated into the transfer path.
