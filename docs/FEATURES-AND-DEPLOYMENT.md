# Atelier Studio feature and deployment plan

The current editor supports direct 3D selection and part editing. The service and infrastructure designs below are proposed. The current prototype runs as a static site with data stored in the browser.

## Current editor

Click or tap visible geometry to highlight the nearest part and open its inspector. Drag to orbit. The Layers list provides the same selection with a keyboard and lets you restore hidden or uncovered parts. Choose **Whole garment** to set length and shared fabric, trim, and thread defaults. The opposite-side copy command is a one-time edit, and **Reset part** restores inheritance from the garment. Collection palettes set shared fabric and trim colors. Explicit part colors remain in effect until reset.

| Garment element | Editable controls | Availability |
| --- | --- | --- |
| Front and back panels | Fabric and color | Each side independently, including separate skirt panels for the lehenga |
| Left and right sleeves | Length, width, fabric and color | Independent lengths, including sleeveless on one side |
| Collar and neckline | Style, scale, fabric and color | Five shapes on the six prototypes |
| Left and right pockets | Style, width, height, horizontal and vertical offsets, fabric and color | Independently enabled per side. Positive horizontal offsets move a pocket outward |
| Shoulder patches | Visibility, width, height, fabric and color | Each side with a sleeve |
| Cuffs and hems | Finish, width and color | Independent cuffs, a main hem and a separate lehenga bodice hem |
| Placket and individual buttons | Placket visibility, width, fabric and color. Button shape, size, color and visibility | Shirt, kurti, sherwani and blazer |
| Embroidery | Motif, size, offset and thread color | Independent placket, chest, back, hem and left/right cuff groups. Cuff groups require a sleeve |
| Lining | Visibility, fabric and color | Visible at neckline, sleeves and hems where the template exposes it |

The current controls use relative percentages. They describe an illustrative mesh. The production pattern phase introduces measured millimeters, seam validation and manufacturable anchors. Local drafts, saved designs, undo/redo and JSON export include the part overrides. Both renderers consume the same tagged mesh, and the PNG export omits the selection tint.

## Features by phase

| Phase | User workflow and engineering deliverable | Exit criteria |
| --- | --- | --- |
| 1. Part editor | Six editable silhouettes, direct 3D picking, layer list, independent parts, mirrored copy, local drafts, four collections, PNG and JSON. | Click a pocket over the body and get the pocket inspector. Independently recolor front and back, resize one sleeve, reselect a hidden element from Layers, and round-trip saved edits. |
| 2. Authored patterns | Start with the shirt and kurti. Build a 2D panel editor, Bézier seam curves, notches, measured ease and seam allowance. Assign pockets, patches and embroidery to panel-local coordinates. Keep the 2D and 3D selection synchronized. Add a material library with swatch metadata and texture previews. | A patternmaker verifies the first two blocks and seam tolerances. Panel-local placements survive length and size changes. Undo, redo and JSON import preserve object IDs and dimensions. |
| 3. Private team workspace | Add Projects, template versions, multi-look collections, user roles, local-first autosave, cross-device reopen, version history and review links with expiry. | Verify isolation between two teams. An offline edit survives reload. Concurrent writes raise a conflict and preserve both versions. Test closing and revoking a review link. |
| 4. Fit, motion and rendering | Add a measurement profile and canonical avatar, seam/cloth collision analysis, calibrated fabric presets, a motion timeline and an offline Blender worker. Produce thumbnail, still render and cloth motion jobs. | Compare first shirt and kurti samples with physical fittings. Agree tolerances with a patternmaker. Report job states accurately and prove cancellation, retry and artifact cleanup. |
| 5. Production pilot | Add reviewed SVG/DXF patterns and a spec pack with measurements, seams, materials and BOM. Add GLB for review and MP4 when the motion worker is ready. Test with a small tailor cohort. | A tailor reproduces an approved design using the handoff. Review the checklist, costs, retention and release audience before any wider launch. |

## Private free-tier pilot

The [infrastructure guide](../infra/README.md) defines local development and isolated staging and production. The studio runs on Cloudflare Workers behind Access. Use one Supabase Free project per hosted environment when login sessions, data and file storage are integrated. The [release runbook](../infra/cloudflare/RELEASE.md) covers blue-green cutover and rollback for the same build artifact.

## Future production service map

| Capability | Local development | Global hosted target | Add when |
| --- | --- | --- | --- |
| UI and preview | Current static JS, WebGL and Canvas fallback. Evaluate TypeScript, React, Storybook and Three.js on a shirt + kurti fixture. Use Playwright for pointer and keyboard tests. | Build a versioned static bundle. Serve through CloudFront and a private S3 origin. The current owner-only Sites app can serve prototype reviews while the hosted application is built. | Static now. Evaluate the UI and geometry libraries in phase 2. |
| Geometry | TypeScript browser Web Worker, shared canonical document and deterministic fixtures. Evaluate Konva for 2D panels separately from 3D. | Keep routine CAD edits in the browser. Use Rust/WASM only for operations with a measured bottleneck and a validated fallback. | Phase 2 |
| Project API | Java 21 and Spring Boot, Maven Wrapper, Flyway, OpenAPI, JUnit and Testcontainers. Use modules for projects, catalog, assets, access and jobs. | One containerized API service on ECS Fargate, with an ALB, ECR and Secrets Manager. Keep the first deployment in one approved home region. | Phase 3 |
| Identity | OIDC test issuer for predictable integration tests, then a sandbox identity tenant. | Amazon Cognito or an approved OIDC provider. API authorizes every project and asset by workspace and role. CDN access is separately restricted for private builds. | Phase 3 |
| Designs and revisions | PostgreSQL in Docker Compose with a named volume. IndexedDB for local drafts and queued edits when sync is added. | Private encrypted RDS PostgreSQL, Flyway, automated backups and point-in-time recovery. | Phase 3 |
| Files and renders | Filesystem adapter for local work. Use an approved S3-compatible emulator or an isolated R2 sandbox to verify signed requests. | Private Cloudflare R2 buckets for project uploads and render outputs, consistent with the platform decision register. Use S3 only for the static bundle in the AWS hosting option. Lifecycle-expire temporary outputs and issue narrowly scoped, short-lived URLs after authorization. | Phase 3 |
| Work queue and render worker | Fixture-driven job runner and Blender background mode with pinned versions. | SQS job queue and dead-letter queue. A dedicated worker reads immutable revisions and writes output manifests. Use CPU workers first and evaluate GPU batch only after benchmarks. | Phase 4 |
| Delivery and operations | Docker Compose, seeded test fixtures, local developer profiles, source-controlled schema migrations. | Terraform with isolated state and scoped Cloudflare credentials for R2, GitHub Actions OIDC for AWS, CloudWatch metrics and alarms, OpenTelemetry traces, AWS Budgets. | Phase 3 |

## Run the editor locally

Install Git, Python 3 and Node.js 22 or newer. From the cloned repository:

```sh
npm test
npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open `http://127.0.0.1:4173/`. Test front and back selection, drag to orbit, an independent pocket edit, the opposite-side copy, undo/redo, reload, and PNG export. The app uses browser storage on the serving origin. Export JSON if moving a draft between origins becomes necessary.

## Planned local service setup

1. Build the existing UI from `apps/web/src`. Implement the project API in `services/api` during the workspace phase. Add `workers/render`, `infra/terraform` and `compose.yaml` as those services start.
2. Run PostgreSQL with a named data volume, a `pg_isready` health check and a development-only login. Bind the web app, API and integration ports to loopback by default. Provide defaults for `WEB_PORT=4173`, `API_PORT=8080` and the database port. Keep real secrets out of `.env.example`.
3. Make `docker compose up -d --wait` start the required dependencies once the manifest exists. Keep the render worker and object-store emulator in optional profiles. Run the API via `./mvnw spring-boot:run` from `services/api` once the Maven project exists. The development web server should proxy `/api` to the local API to exercise session behavior.
4. Seed synthetic shirt and kurti fixtures, a palette, two demo users in separate workspaces and one render job. Run the same Flyway migrations locally, in CI and in staging. Have CI run Node and Java unit tests, Testcontainers integration tests and browser smoke tests before publishing a build.
5. Document the local data path, browser-origin storage behavior, how to reset only local seed records, and how to reproduce failures using fixture design, template revision and app commit.

## Future AWS deployment sequence

1. **Private staging.** Choose the home region from pilot latency, data residency, service availability and budget. Isolate staging and production with separate AWS accounts or equivalent boundaries. Create Terraform modules for the VPC, DNS and TLS, identity, compute, database, buckets and observability. Keep CloudFront origin access control separate from viewer access. Require sign-in for the studio shell and private assets, using signed CDN cookies or an authenticated origin. For unsigned application routes, expose only the OIDC login, callback and required public health response.
2. **Persist and protect projects.** Route `/api/*` through CloudFront with caching disabled toward the ALB. Put API tasks and PostgreSQL in private subnets. Limit database access to the API security group. Use least-privilege task roles, separate runtime and migration credentials, workspace scoping, audit events, and tested backup restore. Bind object keys and signed URLs to authenticated asset records. Validate file size and type before processing and quarantine untrusted uploads.
3. **Promote one build.** Build and test on pull requests using synthetic fixtures. Pin tool and dependency versions. Publish the tested static bundle and API image once by commit digest. Authenticate GitHub deploy jobs using OIDC roles restricted to this repository and environment. Run backward-compatible migrations before promoting the API image. Run smoke tests for sign-in, unauthorized access, project create/reopen and asset authorization. Use the previous image and bundle for application rollback and keep schema compatibility during rollout.
4. **Serve globally, write regionally.** Deliver application assets from edge locations. Keep one primary write region initially and collect p95 latency from pilot regions. Add a secondary API or data region only once measurements, residency or recovery objectives justify the cost and consistency work. Plan explicit replication lag, failover drills, data-loss targets and owner approval before adding regional writes.
5. **Add workers when needed.** Persist a job and an outbox event together. Publish job and immutable revision IDs to the queue. Make artifact writes idempotent, track progress and heartbeat, and move repeatedly failing jobs to the dead-letter queue. Set per-workspace concurrency, duration and output limits. Benchmark CPU minutes and storage per render, then price GPU capacity before enabling it.
6. **Operate the pilot.** Start with a 2–10-user invite-only cohort. Track sign-in failures, API p95 and 5xx, draft sync conflicts, database saturation, queue age, failed jobs and cost per render. Agree budget and alert thresholds before provisioning paid capacity. Price ALB, RDS, network egress, storage, backups, logging and worker hours explicitly. Test alert delivery and a database restore before admitting pilot data.

## Application contracts

| Area | Proposed contract |
| --- | --- |
| Design document | Stable design, panel, seam and accessory IDs. Schema and template revisions. Store geometry in millimeters and explicit angle units. Treat camera, selection and generated meshes as derived state. |
| Project save | Read returns an ETag revision. Save uses `If-Match` and a transaction. A stale revision returns `412` with a reload or save-copy path. Store immutable revisions separately from the project head. |
| Data ownership | Persist users, workspaces, memberships, designs, revisions, templates, assets, collections and jobs. Authorize every lookup by workspace and scope. Keep signed asset URLs out of logs. |
| Geometry workers | Send commands with document revision and request ID. Cancel superseded requests and discard stale results. Commit one undo entry per completed gesture. |
| Exports | Each output pins design revision, template revision, renderer image and options. Fine-grained export permissions follow the source project. Download links expire. |

## References

- [Docker Compose quickstart](https://docs.docker.com/compose/gettingstarted/)
- [CloudFront access to a private S3 origin](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html)
- [Load balancing for Amazon ECS](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-load-balancing.html)
- [GitHub Actions OIDC for AWS](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws)
- [R2 signed requests](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)
