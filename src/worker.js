export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    if (pathname !== '/api/claims') return new Response(null, { status: 404 })
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
    }
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60' }
    try {
      const { results } = await env.DB.prepare('SELECT login, figure FROM public_claims ORDER BY published_at DESC, login').all()
      if (request.method === 'HEAD') return new Response(null, { headers })
      return Response.json(results.map(({ login, figure }) => ({ login, figure: JSON.parse(figure) })), { headers })
    } catch (error) {
      console.error({ event: 'claims_unavailable', message: error.message })
      return Response.json({ error: 'claims_unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
    }
  }
}
