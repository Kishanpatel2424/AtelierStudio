# Private blue-green releases

The stable hostname serves blue at 100% while the operator checks green at its Access-protected version URL. Switch the stable hostname to green at 100% after the checks pass. Both versions within an environment use the same database, identity configuration and buckets when those services are connected.

## One-time setup

1. After owner approval, create staging and production with the checked-in closed configuration. For each environment, run `wrangler deploy --config infra/cloudflare/wrangler.json --env stg` or the equivalent with `--env prod` for the first deployment only.
2. Attach a separate Cloudflare Access policy to each Worker. Protect **all traffic**, including stable and version URLs. Enable One-Time PIN and allow only the email roster for that environment. Give each Worker a **Service Auth** policy that accepts only its own smoke-check token. Once these policies are active, enable stable and version URLs in the Cloudflare dashboard. Verify that an incognito visit is challenged, an approved account can load the studio, and a staging-only user or token cannot access production.
3. From the checked-in configuration copy `infra/cloudflare/wrangler.json` to `infra/cloudflare/wrangler.local.json` in the extracted release directory. Set `workers_dev` and `preview_urls` to `true` only for the protected hosted environment being released. Keep the local configuration beside the base so asset and Worker paths resolve. Update these flags to match the approved route settings on each release.
4. Create independent Supabase projects for staging and production when server-side projects begin. Configure exact Auth callback origins, keep app signups restricted to the pilot, and use private Storage buckets and workspace-scoped Postgres and object policies. Verify access denial from an unauthorized user and from the other environment before adding real data.

The Worker currently exposes version health and static assets. Cloudflare Access controls entry to both. Application sessions, persistence and uploads are workspace-phase features.

## Prepare one release

1. Download the main-branch artifact from the successful **Studio build** workflow. Run `sha256sum -c atelier-release.sha256` and extract `atelier-release.tar.gz` into an empty directory. Keep the same archive and commit ID for staging and production.
2. In that directory configure Wrangler authentication with a scoped Cloudflare edit token and account ID via environment variables. For the smoke check set `ATELIER_WORKERS_SUBDOMAIN` to the account's Workers subdomain and load `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET` from the selected environment's secret store. Use the pinned Wrangler release in every command.

```sh
wrangler() { npx --yes wrangler@4.168.0 "$@"; }
release_commit=$(cat atelier-release.commit)
release_config=infra/cloudflare/wrangler.local.json

wrangler deployments status --config "$release_config" --env stg
wrangler versions upload --config "$release_config" --env stg --tag "$release_commit"
```

Record the current version ID as blue and the uploaded version ID and protected Version URL as green. Uploading a version does not send ordinary traffic to it. A hosted environment requires an initial deployment before this release flow.

## Verify and switch

Set `green_url`, `green_id` and `live_url` from Cloudflare for staging. Use the actual Version URL printed during upload.

```sh
node infra/cloudflare/check-release.mjs stg "$green_url" "$green_id" "$release_commit"
wrangler versions deploy "${green_id}@100%" --config "$release_config" --env stg
node infra/cloudflare/check-release.mjs stg "$live_url" "$green_id" "$release_commit"
```

The check probes the studio shell, its entry script and release health. Requests without credentials must hit the Access gate. The authorized health response must match the selected environment, version ID and release commit. Run the garment selection, edit and undo smoke in a signed-in browser on staging.

For production, an owner reviews staging results, then repeats the commands with `prod`, the production URLs and credentials, and the same verified archive. Before cutover, use the production candidate only for read-only checks because it shares production bindings. Record who switched traffic, the commit, both version IDs, and the result of post-switch checks. Watch for access failures, missing assets and Worker errors. Keep frontend asset paths and API contracts compatible across consecutive versions. In-flight page requests can overlap a cutover.

## Roll back

If the live release fails its checks, select the previous healthy version and send 100% of traffic to it. Use `stg` for staging and `prod` for production. Verify the old version and access gate on the live hostname. If the first deployment has no commit tag, omit the last argument to the release check.

```sh
wrangler versions deploy "${blue_id}@100%" --config "$release_config" --env prod
node infra/cloudflare/check-release.mjs prod "$live_url" "$blue_id" "$blue_commit"
```

Deployment rollback changes the application version. For database changes, apply additive migrations before upload, verify compatibility with both app versions, and remove fields after the rollback window. Restore data separately only when data was lost or corrupted.

## Provider references

- [Cloudflare Access for Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)
- [Access service tokens](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/)
- [Cloudflare Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)
- [Wrangler version and deployment commands](https://developers.cloudflare.com/workers/wrangler/commands/workers/)
- [Version skew and static assets](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)
- [Supabase private buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals)
