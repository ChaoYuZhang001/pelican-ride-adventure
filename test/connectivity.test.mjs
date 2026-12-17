import test from 'node:test'
import assert from 'node:assert/strict'
import { encodeRide, decodeRide } from '../src/scorecard.js'
import { example } from './samples.mjs'
import { createMenus } from '../src/menus.js'
import { verify } from '../src/replay.js'
import { board, profile, removeOnline, ready } from '../src/league.js'
import worker from '../server/worker.js'

const primary = 'https://pelican.caotaihub.com'
const legacy = 'https://pelican-ride-league.zhangchaoyu123456.workers.dev'
const gh = 'https://chaoyuzhang001.github.io'
const day = () => Response.json({ day: '2026-12-17', version: 2 })
const healthy = () => Response.json({ entries: [], total: 0 })
const offline = async () => {
  throw TypeError('network')
}
const boardURL = 'board?board=global&track=island-0'
const post = { method: 'POST', body: '{}', headers: { Authorization: 'Bearer fixture' } }
// Each test starts with a fresh in-memory route preference.
async function setup(t, respond) {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const u = new URL(url)
    calls.push([u.origin, u.pathname, options.method || 'GET'])
    assert.equal(options.credentials, 'omit')
    assert.equal(options.referrerPolicy, 'no-referrer')
    assert.equal(options.redirect, 'error')
    if (!options.method) assert.equal(options.headers, undefined)
    return respond(u, options, calls.length)
  })
  const net = await import('../src/transport.js?case=' + encodeURIComponent(t.name))
  return { calls, net }
}
test('Pages, the game origin and local HTML share the same API without wildcard CORS', async () => {
  for (const origin of [gh, primary, 'null', 'https://unrelated.invalid']) {
    for (const method of ['OPTIONS', 'GET']) {
      const response = await worker.fetch(
        new Request(primary + '/v2/day', { method, headers: { Origin: origin } }),
        {},
      )
      if (origin === 'https://unrelated.invalid') {
        assert.equal(response.status, 403)
        assert.equal(response.headers.get('access-control-allow-origin'), null)
      } else {
        assert.equal(response.headers.get('access-control-allow-origin'), origin)
        assert.equal(response.status, method === 'OPTIONS' ? 204 : 200)
      }
    }
  }
})
test('One healthy read needs one request and no background traffic', async (t) => {
  const { net, calls } = await setup(t, healthy)
  assert.deepEqual((await net.transport(boardURL)).info, { entries: [], total: 0 })
  assert.deepEqual(calls, [[primary, '/v2/board', 'GET']])
})
test('Failed reads fall back and remember the last working route in either direction', async (t) => {
  const { net, calls } = await setup(t, (u, o, n) => (n === 1 || n === 4 ? offline() : healthy()))
  for (let i = 0; i < 3; i++) assert.ok((await net.transport(boardURL)).ok)
  assert.deepEqual(
    calls.map((x) => x[0]),
    [primary, legacy, legacy, legacy, primary],
  )
  assert.equal(net.root, primary + '/v2')
})
test('A stalled route is cancelled after the second responds, including when both hang', async (t) => {
  let aborted = 0
  const { net, calls } = await setup(t, (u, { signal }, n) =>
    n === 2
      ? healthy()
      : new Promise((resolve, reject) => {
          signal.addEventListener(
            'abort',
            () => {
              aborted++
              reject(Error('aborted'))
            },
            { once: true },
          )
        }),
  )
  assert.ok((await net.transport(boardURL, null, 120)).ok)
  assert.equal(aborted, 1)
  await assert.rejects(net.transport(boardURL, null, 120), /offline/)
  assert.equal(aborted, 3)
  assert.equal(calls.length, 4)
})
test('HTML, broken JSON, an invalid board and a 5xx response use the alternate route', async (t) => {
  const bad = [
    () => new Response('<!DOCTYPE html>'),
    () => new Response('{'),
    () => Response.json({}),
    () => Response.json({ error: 'service' }, { status: 503 }),
  ]
  const { net, calls } = await setup(t, (u, o, n) => (n % 2 === 0 ? healthy() : bad.shift()()))
  while (bad.length) assert.ok((await net.transport(boardURL)).ok)
  assert.equal(calls.length, 8)
})
test('Intentional application errors and rate limits never trigger a retry', async (t) => {
  const { net, calls } = await setup(t, (u, o, n) =>
    n === 1
      ? Response.json({ error: 'absent' }, { status: 404 })
      : new Response('Busy', { status: 429 }),
  )
  assert.equal((await net.transport('rider?id=0')).info.error, 'absent')
  assert.equal((await net.transport('day')).info.error, 'slow_down')
  assert.equal(calls.length, 2)
})
test('A cold write probes without credentials and never resends an ambiguous POST', async (t) => {
  const { net, calls } = await setup(t, (u, o, n) => {
    if (o.method === 'POST') {
      assert.equal(o.headers.Authorization, post.headers.Authorization)
      return offline()
    }
    return n === 1 ? offline() : day()
  })
  await assert.rejects(net.transport('submit', post), /offline/)
  assert.deepEqual(calls, [
    [primary, '/v2/day', 'GET'],
    [legacy, '/v2/day', 'GET'],
    [legacy, '/v2/submit', 'POST'],
  ])
  await assert.rejects(net.transport('submit', post), /offline/)
  assert.deepEqual(calls.slice(-2), [
    [legacy, '/v2/day', 'GET'],
    [legacy, '/v2/submit', 'POST'],
  ])
})
test('A healthy read lets one POST use the same origin. A failed preflight sends no POST', async (t) => {
  const { net, calls } = await setup(t, (u, o, n) =>
    n === 1 ? healthy() : n === 2 ? Response.json({ posted: true }) : offline(),
  )
  await net.transport(boardURL)
  assert.equal((await net.transport('submit', post)).info.posted, true)
  await assert.rejects(net.transport('day'), /offline/)
  await assert.rejects(net.transport('delete', post), /offline/)
  assert.deepEqual(
    calls.map((x) => x[2]),
    ['GET', 'POST', 'GET', 'GET', 'GET', 'GET'],
  )
})

test('The offline global snapshot cannot stand in for friends, other riders, stale or removed data', async (t) => {
  await ready
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  const storage = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
  })
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'sessionStorage', saved)
    else delete globalThis.sessionStorage
  })
  const sample = {
    total: 1,
    entries: [{ id: 'a'.repeat(16), name: 'Pico', score: 3100, tracks: 1, position: 1, paint: 1 }],
  }
  let respond = () => Response.json(sample)
  t.mock.method(globalThis, 'fetch', () => respond())
  const global = () => board('global', 'island-0')
  assert.deepEqual(await global(), sample)
  const [[key, original]] = storage
  assert.ok(!original.includes(profile.token))
  respond = offline
  const recent = await global()
  assert.deepEqual(recent.entries, sample.entries)
  assert.ok(recent.offlineAt > 0)
  await assert.rejects(board('friends', 'island-0'), /offline/)
  await assert.rejects(board('fast', 'island-0'), /offline/)
  for (const change of [
    { me: 'another' },
    { at: Date.now() - 901000 },
    { entries: [{ ...sample.entries[0], id: 'invalid' }] },
  ]) {
    storage.set(key, JSON.stringify({ ...JSON.parse(original), ...change }))
    await assert.rejects(global(), /offline/)
    assert.equal(storage.size, 0)
  }
  storage.set(key, original)
  respond = healthy
  assert.deepEqual((await global()).entries, [])
  assert.equal(storage.size, 0)
  storage.set(key, original)
  respond = () => Response.json({ deleted: true })
  await removeOnline()
  assert.equal(storage.size, 0)
})

test('Copying a completed ride yields a playable invitation without a leaderboard call', async (t) => {
  const { run } = example('island-1')
  let copied,
    calls = 0
  const notice = {}
  const restore = (key, value) => {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => (original ? Object.defineProperty(globalThis, key, original) : delete globalThis[key]))
  }
  restore('document', { getElementById: () => notice })
  restore('navigator', {
    clipboard: {
      writeText: async (text) => {
        copied = text
      },
    },
  })
  t.mock.method(globalThis, 'setTimeout', () => 0)
  t.mock.method(globalThis, 'fetch', () => {
    calls++
    throw Error('offline')
  })
  const menus = createMenus({ game: () => ({ trace: run }), paint: () => 2, panel: () => {} })
  await menus.choose('mycard')
  await menus.choose('copyride')
  assert.ok(copied, notice.textContent)
  const url = new URL(copied)
  assert.equal(url.origin, gh)
  assert.equal(url.pathname, '/pelican-ride-adventure/')
  const ride = decodeRide(new URLSearchParams(url.hash.slice(1)).get('ride'))
  assert.deepEqual(ride.stats, verify(run))
  assert.equal(ride.name, profile.name)
  assert.equal(calls, 0)
  assert.ok(!copied.includes(profile.token))
})

test('Portable scorecards recompute all stats on every island without the rider identity or claims', () => {
  for (const [i, name] of ['鹈鹕', '海風', 'Pico_12', 'ペリカン', '펠리컨'].entries()) {
    const { run } = example('island-' + i)
    const input = { name, paint: i, run }
    const code = encodeRide(input)
    assert.match(code, /^[a-zA-Z0-9_-]+$/)
    assert.equal(
      code,
      encodeRide({
        ...input,
        id: 'a'.repeat(16),
        token: 'b'.repeat(64),
        score: 99999,
        run: { ...run, score: 777 },
      }),
    )
    const result = decodeRide(code)
    assert.deepEqual(result.stats, verify(run))
    assert.deepEqual(result.run.events, run.events)
    assert.equal(result.name, name)
    assert.equal(result.paint, i)
    assert.equal(result.id, undefined)
    assert.equal(encodeRide(result), code)
  }
})
test('Scorecard decoder rejects unknown versions, bad nicknames, malformed data and unfinished runs', () => {
  const { run } = example('island-1')
  const input = { name: 'Pico', paint: 1, run }
  for (const changes of [
    { name: '<>' },
    { paint: -1 },
    { paint: 6 },
    { run: { ...run, track: 'day-2026-01-01' } },
  ]) {
    assert.equal(encodeRide({ ...input, ...changes }), null)
  }
  assert.equal(decodeRide(encodeRide({ ...input, run: { ...run, frames: run.frames + 1 } })), null)
  const code = encodeRide(input)
  const buf = Buffer.from(code, 'base64url')
  for (const [k, v] of [
    [0, 99],
    [1, 9],
    [2, 10],
    [3, 0],
    [5, 255],
    [6, 60],
    [7, 255],
  ]) {
    const b = Buffer.from(buf)
    b[k] = v
    assert.equal(decodeRide(b.toString('base64url')), null)
  }
  for (const invalid of [
    null,
    {},
    '',
    'A'.repeat(7000),
    code + '=',
    code + '!',
    Buffer.concat([buf, Buffer.from([128])]).toString('base64url'),
  ]) {
    assert.equal(decodeRide(invalid), null)
  }
})
