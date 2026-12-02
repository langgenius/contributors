import { launchCampaign, launchSources, milestones } from './launch.js'

const maxEventBytes = 512
const knownMilestones = Object.values(milestones).reduce((mask, value) => mask | value, 0)
const visitPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const noStore = { 'Cache-Control': 'no-store' }
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "worker-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'"
].join('; ')

function mediaType(message) {
  return message.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase()
}

function secureResponse(response) {
  const secured = new Response(response.body, response)
  secured.headers.set('X-Content-Type-Options', 'nosniff')
  if (mediaType(secured) === 'text/html') {
    secured.headers.set('Content-Security-Policy', contentSecurityPolicy)
    secured.headers.set('X-Frame-Options', 'DENY')
    secured.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    if (!secured.headers.has('Referrer-Policy')) secured.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  }
  return secured
}

async function eventPayload(request) {
  if (!request.body || Number(request.headers.get('content-length')) > maxEventBytes) return null
  const reader = request.body.getReader()
  const buffer = new Uint8Array(maxEventBytes)
  let length = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return JSON.parse(new TextDecoder().decode(buffer.subarray(0, length)))
      if (length + value.byteLength > buffer.length) {
        await reader.cancel()
        return null
      }
      buffer.set(value, length)
      length += value.byteLength
    }
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}

async function launchEvent(request, env, url) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { ...noStore, Allow: 'POST' } })
  if (request.headers.get('Origin') !== url.origin) return new Response(null, { status: 403, headers: noStore })
  if (request.headers.get('Sec-GPC') === '1') return new Response(null, { status: 204, headers: noStore })
  if (mediaType(request) !== 'application/json') return new Response(null, { status: 415, headers: noStore })
  const payload = await eventPayload(request)
  const { visit, source, campaign, language, progress } = payload || {}
  if (!payload || Object.keys(payload).length !== 5 || typeof visit !== 'string' || !visitPattern.test(visit) || !launchSources.includes(source) || !['en', 'zh-CN', 'ja'].includes(language) ||
      (campaign !== '' && campaign !== launchCampaign) ||
      !Number.isInteger(progress) || progress < 1 || progress > knownMilestones) {
    return new Response(null, { status: 400, headers: noStore })
  }
  try {
    const key = request.headers.get('CF-Connecting-IP') || 'unidentified'
    const { success } = await env.LAUNCH_EVENT_LIMIT.limit({ key })
    if (!success) return new Response(null, { status: 429, headers: { ...noStore, 'Retry-After': '60' } })
    await env.DB.prepare(`INSERT INTO launch_visits (visit, source, campaign, language, progress) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(visit) DO UPDATE SET progress = launch_visits.progress | excluded.progress
      WHERE (launch_visits.progress | excluded.progress) <> launch_visits.progress`)
      .bind(visit, source, campaign, language, progress).run()
    return new Response(null, { status: 204, headers: noStore })
  } catch (error) {
    console.error({ event: 'launch_metrics_unavailable', message: error.message })
    return new Response(null, { status: 503, headers: noStore })
  }
}

async function claims(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
  }
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60' }
  try {
    if (request.method === 'HEAD') return new Response(null, { headers })
    const { results } = await env.DB.prepare('SELECT login, figure FROM public_claims ORDER BY published_at DESC, login').all()
    return Response.json(results.map(({ login, figure }) => ({ login, figure: JSON.parse(figure) })), { headers })
  } catch (error) {
    console.error({ event: 'claims_unavailable', message: error.message })
    return Response.json({ error: 'claims_unavailable' }, { status: 503, headers: noStore })
  }
}

async function asset(request, env, url) {
  const response = await env.ASSETS.fetch(request)
  if (url.pathname !== '/' || request.method !== 'GET' || !response.ok || mediaType(response) !== 'text/html') return response
  const image = new URL('/brand/share-preview.jpg', url).href
  return new HTMLRewriter()
    .on('meta[property="og:url"]', { element: element => element.setAttribute('content', new URL('/', url).href) })
    .on('meta[property="og:image"], meta[name="twitter:image"]', { element: element => element.setAttribute('content', image) })
    .transform(response)
}

function route(request, env, url) {
  if (url.pathname === '/api/claims') return claims(request, env)
  if (url.pathname === '/api/launch-events') return launchEvent(request, env, url)
  if (url.pathname.startsWith('/api/')) return new Response(null, { status: 404 })
  return asset(request, env, url)
}

export default {
  async fetch(request, env) {
    return secureResponse(await route(request, env, new URL(request.url)))
  }
}
