import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const { env: environments } = JSON.parse(await readFile(new URL('./wrangler.json', import.meta.url)))
const paths = ['/', '/studio.mjs', '/api/v1/health']

function accessDenied(response, origin) {
  if (response.status === 401 || response.status === 403) return true
  const location = response.headers.get('location')
  if (![301, 302, 303, 307, 308].includes(response.status) || !location) return false
  const destination = new URL(location, origin)
  return destination.protocol === 'https:' && (
    destination.hostname.endsWith('.cloudflareaccess.com') ||
    (destination.origin === origin && destination.pathname.startsWith('/cdn-cgi/access/'))
  )
}

export async function checkRelease({ stage, endpoint, subdomain, version, release, clientId, clientSecret }, request = fetch) {
  const worker = environments[stage]?.name
  if (!worker || !/^[a-z\d-]+$/.test(subdomain ?? '')) throw new Error('Use stg or prod and the account Workers subdomain.')
  if (!/^[\da-f-]{36}$/i.test(version ?? '')) throw new Error('Supply the expected Worker version ID.')
  if (release && !/^[\da-f]{40}$/.test(release)) throw new Error('Supply the full release commit SHA.')
  if (!clientId || !clientSecret) throw new Error('Set the Access service token in the environment.')

  const url = new URL(endpoint)
  const [label, ...suffix] = url.hostname.split('.')
  if (url.href !== `${url.origin}/` || url.protocol !== 'https:' || url.port ||
      suffix.join('.') !== `${subdomain}.workers.dev` ||
      (label !== worker && !label.endsWith(`-${worker}`))) {
    throw new Error('Use the live or candidate Workers URL for this environment.')
  }

  const fetchPath = (path, headers = {}) => request(new URL(path, url), {
    headers, redirect: 'manual', signal: AbortSignal.timeout(10000)
  })

  const anonymous = await Promise.all(paths.map(path => fetchPath(path)))
  for (const [index, response] of anonymous.entries()) {
    if (!accessDenied(response, url.origin)) throw new Error(`Anonymous access check failed for ${paths[index]} (${response.status}).`)
  }

  const headers = { 'CF-Access-Client-Id': clientId, 'CF-Access-Client-Secret': clientSecret }
  const authenticated = await Promise.all(paths.map(path => fetchPath(path, headers)))
  for (const [index, response] of authenticated.entries()) {
    if (!response.ok) throw new Error(`Authenticated check failed for ${paths[index]} (${response.status}).`)
  }
  const [page, script, health] = authenticated
  if (!page.headers.get('content-type')?.includes('text/html') ||
      !script.headers.get('content-type')?.includes('javascript')) {
    throw new Error('The studio shell and script did not return their expected content types.')
  }
  const status = await health.json()
  if (status.status !== 'ok' || status.environment !== stage || status.version !== version ||
      (release && status.release !== release)) {
    throw new Error('Health response does not match the expected environment and release.')
  }
  return status
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [stage, endpoint, version, release] = process.argv.slice(2)
  try {
    const status = await checkRelease({
      stage, endpoint, version, release,
      subdomain: process.env.ATELIER_WORKERS_SUBDOMAIN,
      clientId: process.env.CF_ACCESS_CLIENT_ID,
      clientSecret: process.env.CF_ACCESS_CLIENT_SECRET
    })
    console.log(`Verified private ${status.environment} release ${status.version}`)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
