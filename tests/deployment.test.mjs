import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import worker from '../infra/cloudflare/worker.mjs'
import { checkRelease } from '../infra/cloudflare/check-release.mjs'

const candidate = {
  stage: 'stg',
  endpoint: 'https://cafe0123-atelier-studio-stg.atelier-fixture.workers.dev',
  subdomain: 'atelier-fixture',
  version: '095f00a7-23a7-43b7-a227-e4c97cab5f22',
  release: 'a'.repeat(40),
  clientId: 'fixture-id',
  clientSecret: 'fixture-secret'
}

test('Worker environments default to closed URLs and use distinct names', async () => {
  const config = JSON.parse(await readFile(new URL('../infra/cloudflare/wrangler.json', import.meta.url)))
  assert.deepEqual([config, config.env.stg, config.env.prod].map(env => env.vars.ATELIER_ENV), ['dev','stg','prod'])
  const environments = [config, ...Object.values(config.env)]
  assert.equal(new Set(environments.map(env => env.name)).size, 3)
  assert.ok(environments.every(env => env.workers_dev === false && env.preview_urls === false && !env.routes))
})

test('release health identifies the serving version and reserves the API prefix', async () => {
  const env = {
    ATELIER_ENV: 'stg',
    CF_VERSION_METADATA: { id: candidate.version, tag: candidate.release },
    ASSETS: { fetch: request => new Response(new URL(request.url).pathname) }
  }
  const call = (path, method = 'GET') => worker.fetch(new Request(new URL(path, candidate.endpoint), { method }), env)
  const health = call('/api/v1/health')
  assert.equal(health.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await health.json(), {
    status: 'ok', environment: 'stg', version: candidate.version, release: candidate.release
  })
  assert.equal(call('/api/v1/health', 'POST').status, 405)
  assert.equal(call('/api/v1/projects').status, 404)
  assert.equal(await call('/studio.mjs').text(), '/studio.mjs')
})

function protectedEndpoint(url, { headers, redirect }) {
  assert.equal(redirect, 'manual')
  if (!headers['CF-Access-Client-Id']) return new Response(null, {
    status: 302,
    headers: { Location: 'https://fixture.cloudflareaccess.com/cdn-cgi/access/login/' }
  })
  assert.equal(headers['CF-Access-Client-Secret'], candidate.clientSecret)
  if (url.pathname === '/api/v1/health') {
    return Response.json({ status: 'ok', environment: candidate.stage, version: candidate.version, release: candidate.release })
  }
  const contentType = url.pathname === '/' ? 'text/html' : 'text/javascript'
  return new Response('', { headers: { 'Content-Type': contentType } })
}

test('release check verifies private access and the exact candidate version', async () => {
  assert.equal((await checkRelease(candidate, protectedEndpoint)).version, candidate.version)
  await assert.rejects(checkRelease({ ...candidate, version: 'b'.repeat(36) }, protectedEndpoint), /does not match/)
})

test('release check withholds credentials for an unexpected host or public assets', async () => {
  const request = (url, options) => {
    assert.equal(options.headers['CF-Access-Client-Secret'], undefined)
    return url.pathname === '/studio.mjs' ? new Response('public') : protectedEndpoint(url, options)
  }
  await assert.rejects(checkRelease(candidate, request), /Anonymous access check failed for \/studio.mjs/)
  await assert.rejects(checkRelease({ ...candidate, endpoint: 'https://atelier-studio-prod.atelier-fixture.workers.dev' }, request), /this environment/)
})
