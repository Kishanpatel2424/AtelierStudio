# ADR-016 Private free-tier pilot

- **Status** Proposed for cloud activation
- **Date** 2026-12-05
- **Owner** Atelier Studio owner

The pilot needs distinct development, staging and production with a private login and a reversible application cutover. The proposed dedicated AWS stack includes services that carry ongoing costs. Cloudflare Workers and Access can host the current browser studio globally and gate entry. Supabase supplies the planned Postgres, authentication and storage capabilities.

Use local development and save the two hosted Supabase Free projects for staging and production. Use native Cloudflare Worker versions as the two application slots within each hosted environment. Build once, verify green behind Access, switch 100% of ordinary traffic, and retain the previous version ID for rollback. This also avoids maintaining a separate traffic router. Store staging and production data in different projects. Select the database region after measuring pilot latency and checking data location requirements.

The free pilot is suitable for intermittent review and a small invited cohort. Supabase can pause projects for inactivity. Test Postgres and private storage recovery before the workspace pilot. Reconsider paid availability, capacity and recovery needs if the pilot becomes continuous or holds business-critical data. Re-evaluate the JVM deployment when Spring Boot is introduced. Cloudflare Workers can run the initial edge health and delivery code.

Accept the cloud release after anonymous access fails on both stable and version URLs, an approved tester passes the staging workflow, the same release artifact is verified in production, and a rollback drill restores the previous app version. See the [blue-green runbook](../../infra/cloudflare/RELEASE.md) for the executable steps.
