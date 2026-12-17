// These two HTTPS origins serve the same Worker. Never take an API endpoint
// from a game link or storage, even when the current endpoint is unreachable.
export const gameOrigin = 'https://pelican.caotaihub.com'
const primary = gameOrigin + '/v2'
const backup = 'https://pelican-ride-league.zhangchaoyu123456.workers.dev/v2'
export let root = primary
let lastSuccess = 0

async function request(base, endpoint, signal, post) {
  const response = await fetch(base + '/' + endpoint, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    cache: 'no-store',
    ...post,
  })
  // A real application error, including a rate limit, is authoritative on
  // both routes. A failed edge, captive portal or malformed body is not.
  if (response.status === 429) return { base, ok: false, info: { error: 'slow_down' } }
  if (response.status >= 500) throw Error('service')
  const info = await response.json()
  if (
    !info ||
    typeof info !== 'object' ||
    Array.isArray(info) ||
    (!response.ok && typeof info.error !== 'string') ||
    (response.ok && endpoint === 'day' && !info.day) ||
    (response.ok && endpoint.startsWith('board?') && !Array.isArray(info.entries))
  )
    throw Error('service')
  return { base, ok: response.ok, info }
}

async function read(endpoint, signal, ms) {
  const first = root,
    other = first === primary ? backup : primary
  let start, timer
  const fallback = new Promise((resolve) => {
    start = () => {
      if (!timer) return
      clearTimeout(timer)
      timer = null
      resolve(request(other, endpoint, signal))
    }
    timer = setTimeout(start, Math.min(2300, ms / 3))
  })
  try {
    return await Promise.any([
      request(first, endpoint, signal).catch((error) => {
        start()
        throw error
      }),
      fallback,
    ])
  } finally {
    clearTimeout(timer)
  }
}

export async function transport(endpoint, post, ms = 11000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    // Cold writes first locate a working route with a public read. A POST
    // whose response was lost may already have committed. Never replay it.
    let result
    if (!post || !lastSuccess || Date.now() - lastSuccess > 120000) {
      result = await read(post ? 'day' : endpoint, controller.signal, ms)
      root = result.base
      lastSuccess = Date.now()
      if (!post || !result.ok) return result
    }
    result = await request(root, endpoint, controller.signal, post)
    lastSuccess = Date.now()
    return result
  } catch {
    lastSuccess = 0
    throw Error('offline')
  } finally {
    controller.abort()
    clearTimeout(timer)
  }
}
