---
name: atelier-backend
description: Implement Spring Boot endpoints, persistence, migrations, cloud job orchestration or API contracts.
---
# atelier-backend

Read [API guidelines](../../../docs/api/GUIDELINES.md) before changing a contract. Match its OpenAPI example layout, model the endpoint and errors, and update contract tests with the implementation. Inspect module boundaries and API contracts. Validate authorization, tenant isolation, idempotency, revision and error responses. Add migration if needed with compatibility and rollback plan. Test with local database and integration fixtures. Check queue duplicate delivery, retries and cancellation if relevant. Do not provision or deploy without approval.

Follow repository CLAUDE.md and relevant rules. Use the standard review output format.
