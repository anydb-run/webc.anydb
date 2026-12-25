let cache_job

const CACHE_CONTROL = 'Cache-Control',
  EXPIRY = 'x-expire',
  LOCAL = self.location.origin + '/',
  STATUS_LI = [200, 203, 204, 301, 308],
  SKIP_LI = ['no-store', 'only-if-cached', 'force-cache'],
  BYPASS_LI = ['Authorization', 'Range', 'If-None-Match', 'If-Modified-Since'],
  expiresAt = ({ status, redirected, headers }, now) => {
    if (redirected || !STATUS_LI.includes(status)) return 0
    const control = headers.get(CACHE_CONTROL) ?? '',
      vary = headers.get('Vary')
    if (
      /(?:^|,)\s*(?:no-store|no-cache|private)\b/i.test(control) ||
      /(?:^|,)\s*(?:\*|cookie|authorization)\s*(?:,|$)/i.test(vary)
    )
      return 0

    const max = control.match(/(?:^|,)\s*max-age\s*=\s*"?(\d+)"?\s*(?:,|$)/i),
      date = Date.parse(headers.get('Date')) || now,
      age = Number(headers.get('Age')) * 1000,
      ttl = max
        ? Number(max[1]) * 1000
        : Date.parse(headers.get('Expires')) - date
    return Math.min(date, now - age) + ttl
  },
  serve = async (event, refresh) => {
    cache_job ??= caches.open('v1').catch((err) => {
      cache_job = undefined
      console.warn(err)
    })
    const { request } = event,
      cache = await cache_job
    if (!cache) return fetch(request)

    const key_li = refresh
        ? null
        : await cache.keys(request).catch(console.warn),
      key = key_li?.[0],
      now = Date.now()
    if (key && Number(key.headers.get(EXPIRY)) > now) {
      const hit = await cache.match(request).catch(console.warn)
      if (hit) return hit
    }

    const response = await fetch(request),
      until = expiresAt(response, now)
    if (until > now) {
      // Keep metadata on the key to preserve the original response.
      const next = new Request(request.url, { headers: request.headers })
      next.headers.set(EXPIRY, until)
      event.waitUntil(cache.put(next, response.clone()).catch(console.warn))
    } else if (key || refresh) {
      event.waitUntil(cache.delete(request).catch(console.warn))
    }
    return response
  }

self.addEventListener('activate', (event) =>
  event.waitUntil(self.clients.claim())
)
self.addEventListener('fetch', (event) => {
  const { method, url, cache, headers, mode, credentials } = event.request
  if (
    method !== 'GET' ||
    url.split('?', 1)[0] === LOCAL + 'B.js' ||
    SKIP_LI.includes(cache) ||
    BYPASS_LI.some((name) => headers.has(name))
  )
    return
  if (
    !url.startsWith(LOCAL) &&
    (mode !== 'cors' || credentials === 'include' || !/^https?:/.test(url))
  )
    return

  const control = headers.get(CACHE_CONTROL)
  if (control && /\bno-store\b/i.test(control)) return
  const refresh =
    cache !== 'default' || control !== null || headers.has('Pragma')
  event.respondWith(serve(event, refresh))
})
