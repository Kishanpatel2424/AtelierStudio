# Project API

The API implementation begins in the private workspace phase. The studio currently stores designs in the browser. The [private pilot configuration](../../infra/README.md) serves the UI and release health at the edge and reserves separate Supabase projects for staging and production.

The proposed Java 21 and Spring Boot service will own workspaces, projects, design revisions, catalog and asset metadata. Keep these as modules within one service. Use PostgreSQL for design and project records and Flyway for schema migrations. Add the Maven Wrapper and integration tests when the first project endpoint is implemented.

Follow the [API contract guidelines](../../docs/api/GUIDELINES.md) and the [project revision contract](../../docs/api/project-revisions.openapi.yaml). The first acceptance test should cover authenticated create and reopen, rejection of a stale revision, and isolation between workspaces.
