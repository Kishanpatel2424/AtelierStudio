---
paths:
  - "services/api/**/*"
  - "infra/**/*"
  - "docs/api/**/*"
---
# Backend and infrastructure rules
Use [the API guidelines](../../docs/api/GUIDELINES.md) and the linked OpenAPI example for public contracts. Use Java 21 and Spring Boot modular boundaries: domain/application/infrastructure. Constructor injection; immutable DTOs/records where suitable; validate inputs; use explicit transactions; avoid entity serialization. REST /api/v1, consistent RFC 9457-style problem details, pagination, optimistic revision/If-Match and idempotency for commands/jobs. Authorize tenant + resource ownership at each boundary; never trust client tenant ID. Flyway append-only migrations after release; plan backwards-compatible migrations and rollback. Bound connection pools and concurrency. Queue/outbox durable, retries bounded, idempotent consumers, lease fencing and dead-letter handling. Use structured redacted logs, tracing and metrics. No cloud provisioning or secrets without owner approval. Test with JUnit/Testcontainers and contract checks; do not silently change schema or API.
