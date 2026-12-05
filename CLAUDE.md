# Atelier Studio repository instructions

Build a browser-first clothing editor for Indian, Western and fusion wear. The prototype source is in [apps/web/src](apps/web/src) and uses browser JavaScript, WebGL and a Canvas fallback. Run `npm run build` to regenerate the deployment output in `dist/`. Proposals for the production stack are tracked in [architecture decisions](docs/architecture/decisions.md) and the [feature and deployment plan](docs/FEATURES-AND-DEPLOYMENT.md).

## Start every feature here

1. Read the affected code, tests, applicable rules in `.claude/rules/` and the relevant project workflow below. Check Git status and preserve unrelated changes.
2. State the user outcome, acceptance conditions and any affected UI, data or API contracts. Keep changes small and use the existing architecture and dependencies.
3. Keep design changes in the canonical versioned garment document. Use stable part IDs, keep transient pointer and camera data separate, and commit one undo entry per completed gesture. Future pattern documents use panel-local millimeters and explicit degrees.
4. Add regression coverage where the behavior changes. Run the applicable checks that exist and report results and unverified cases. For visible changes, exercise desktop and narrow layouts, keyboard focus, selection and failure states. Add Storybook coverage once the relevant components have Storybook support.
5. Keep designs, customer measurements, uploaded content and credentials private. Inspect the diff for data exposure, accessibility and regressions. Publish or provision only with authorization. Record material architectural, API compatibility and spending decisions as ADRs.

## Project layout

Use [apps/web](apps/web/) for the editor and its garment catalog, [services/api](services/api/) for the planned project API, and [infra](infra/) for builds and deployment. Add garment-specific profiles, options and placement to the template catalog and reuse the shared geometry builders.

## Shared UI standards

Use the [design system](docs/ux/design-system.md) and [screen contracts](docs/ux/screen-contracts.md). The source for live CSS tokens is [studio.css](apps/web/src/studio.css). Use `--font-ui` for controls, data and supporting text, and `--font-display` for the wordmark and major titles. Use the shared dark shell, warm stage, muted gold primary actions and blue selection states. Reuse semantic tokens, keyboard interaction, focus treatment and labels across screens.

## Shared API standards

Follow the [API guidelines](docs/api/GUIDELINES.md) and its OpenAPI example for all REST endpoints. Use the agreed rules for JSON fields, payloads, status codes, cursor pagination, problem details, ETag revisions and idempotent actions. Authorize the workspace and resource on each request. Keep Spring Boot modules, database migrations and generated client contracts aligned as the services are introduced.

## Project workflows

| Workflow | Use for |
| --- | --- |
| `/atelier-change` and `/atelier-review` | Implementation and independent diff review |
| `/atelier-screen` and `/atelier-editor` | UI screens, inspector interactions, garment selection and editing |
| `/atelier-geometry` | Mesh, pattern and simulation work |
| `/atelier-backend` | REST contracts, persistence, migrations and jobs |
| `/atelier-test` | Regression, integration, accessibility and visual verification |
| `/atelier-adr` and `/atelier-release` | Architecture decisions, release checks and rollback planning |

The workflows are scoped to this repository. Use [the roadmap](docs/ROADMAP.md) to distinguish implemented features from future work. Report the outcome, affected files, meaningful decisions, checks actually run and any outstanding verification.
