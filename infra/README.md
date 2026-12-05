# Studio infrastructure

The owner-only Sites prototype serves `dist/`. This directory also contains a Cloudflare deployment configuration and a local Supabase configuration for a private pilot. Cloud resources and access policies are configured separately.

## Environments

| Environment | Web and server | Login | Database and file storage |
| --- | --- | --- | --- |
| `dev` | Wrangler on loopback, or the plain static preview | Local Supabase development users when the workspace API is added | Local Supabase CLI stack in Docker |
| `stg` | `atelier-studio-stg` on Workers Free, with blue and green versions | Cloudflare Access email one-time PIN for approved testers | Dedicated Supabase Free project, synthetic data and private buckets |
| `prod` | `atelier-studio-prod` on Workers Free, with blue and green versions | Cloudflare Access email one-time PIN for the approved pilot roster | Separate Supabase Free project, isolated users, data and private buckets |

Cloudflare Workers serves the static editor and a release health endpoint. Supabase Auth can provide application sessions when workspace sync is implemented. The planned Spring Boot workspace API will need a JVM host if that design is adopted. Use the same Postgres contract and repeat the isolation checks before adding a backend.

## Free-tier planning limits

| Service | Allowance to plan against |
| --- | --- |
| Cloudflare Workers | 100,000 Worker requests per day on Free. Requests served directly from static assets are free and unlimited. |
| Cloudflare Access | Free plan for up to 50 users. Apply an explicit email allowlist. |
| Supabase | Two active Free projects. Plan for 500 MB of Postgres data per project, 1 GB of storage, 5 GB of uncached egress and 5 GB of cached egress under the published Free allowances. Free projects can pause after seven days of low activity. |
| GitHub Actions | Build and test with standard hosted runners in the public source repository. Release artifacts contain static application code and the Worker, with a checksum and commit ID. |

For a 2–10 person pilot, use the provider's `workers.dev` hostnames behind Cloudflare Access and choose the same approved Supabase region for staging and production. Budget for private pilot storage by monitoring database size, storage and egress. Keep owner-controlled encrypted database exports and separate object backups once durable project data is enabled. Rehearse restoring a synthetic copy before storing pilot data.

## Local commands

Use Node.js 22 or newer. Run from the repository root.

```sh
npm test
npm run build
npx --yes wrangler@4.168.0 dev --config infra/cloudflare/wrangler.json --ip 127.0.0.1 --port 4173
```

The local Worker exposes the browser studio and `GET /api/v1/health`. To run Postgres, Auth and Storage locally, install Docker and the Supabase CLI, then run `supabase --workdir infra start`. The local database listens on port 54322 and Supabase Studio uses port 54323. Run `supabase --workdir infra stop` when finished. A plain static preview still works without a running database.

## Deployment

Follow the [blue-green runbook](cloudflare/RELEASE.md) to initialize protected routes, verify staging, promote production and roll back. See the [pilot architecture decision record](../docs/architecture/adr-016-free-tier-pilot.md) for the hosting tradeoffs and acceptance criteria.

- [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Workers static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)
- [Cloudflare plans](https://www.cloudflare.com/plans/)
- [Supabase pricing](https://supabase.com/pricing)
- [Supabase local development](https://supabase.com/docs/guides/local-development)
