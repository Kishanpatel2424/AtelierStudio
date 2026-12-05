const healthPath = '/api/v1/health'
const responseHeaders = { 'Cache-Control': 'no-store' }

function problem(status, title, headers = {}) {
  return Response.json({ type: 'about:blank', title, status }, {
    status,
    headers: { ...responseHeaders, 'Content-Type': 'application/problem+json', ...headers }
  })
}

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (pathname === healthPath) {
      if (request.method !== 'GET') return problem(405, 'Method Not Allowed', { Allow: 'GET' })
      return Response.json({
        status: 'ok',
        environment: env.ATELIER_ENV,
        version: env.CF_VERSION_METADATA?.id ?? null,
        release: env.CF_VERSION_METADATA?.tag ?? null
      }, { headers: responseHeaders })
    }

    if (pathname === '/api' || pathname.startsWith('/api/')) return problem(404, 'Not Found')
    return env.ASSETS.fetch(request)
  }
}
