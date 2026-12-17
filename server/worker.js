import { nameOk as cleanName } from '../src/names.js'
import { getSolo, submitSolo } from './solo.js'
import { cupWriter, getCup, getBaton } from './cup.js'
import { verify, valid, version, trackInfo } from '../src/replay.js'
export { PartyRoom } from './party.js'
export { RaceRoom } from './room.js'
import { roomPattern } from './room.js'
import { readCourses, submitCourse } from './studio.js'
import { dayKey } from '../src/course.js'

const site = 'https://chaoyuzhang001.github.io'
const idOk = (s) => typeof s === 'string' && /^[a-f0-9]{16}$/.test(s)

const fail = (code, message) => {
  throw Object.assign(new Error(message), { status: code })
}
async function identity(request) {
  const value = request.headers.get('Authorization') || ''
  if (!/^Bearer [a-f0-9]{64}$/.test(value)) fail(401, 'identity')
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value.slice(7)))
  return Array.from(new Uint8Array(bytes).slice(0, 8), (c) => c.toString(16).padStart(2, '0')).join('')
}
async function body(request) {
  const limit = 14500
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) fail(415, 'json')
  if (+request.headers.get('Content-Length') > limit || !request.body) fail(413, 'size')
  const stream = request.body.getReader()
  let len = 0,
    text = '',
    decoder = new TextDecoder()
  while (true) {
    const { done, value } = await stream.read()
    if (done) break
    len += value.byteLength
    if (len > limit) {
      await stream.cancel()
      fail(413, 'size')
    }
    text += decoder.decode(value, { stream: true })
  }
  let obj
  try {
    obj = JSON.parse(text + decoder.decode())
  } catch {
    fail(400, 'malformed')
  }
  if (!obj || typeof obj !== 'object') fail(400, 'malformed')
  return obj
}
const isTime = (cat) => cat === 'full' || cat === 'fast'
function rankParams(category, track) {
  if (!['fast', 'full', 'daily', 'score'].includes(category)) fail(400, 'category')
  let info = trackInfo(track)
  if (!info || info.adventure || !!info.day !== (category === 'daily')) fail(400, 'track')
  if (info.day && info.day !== dayKey()) fail(409, 'rollover')
  return info
}
// Allocate no row for a visitor until they opt in and post a verified run.
async function rankings(db, q) {
  const category = q.get('board') || 'global',
    track = q.get('track'),
    me = q.get('me') || ''
  if (category !== 'global') rankParams(category, track)
  if (me && !idOk(me)) fail(400, 'id')
  const ids = q.has('ids') ? [...new Set(q.get('ids').split(','))] : []
  if (ids.length > 26 || ids.some((i) => !idOk(i))) fail(400, 'friends')
  const global = category === 'global'
  const where = global ? '1' : 'category=? AND track=?'
  const restrict = ids.length ? ' AND rider IN (' + ids.map(() => '?').join(',') + ')' : ''
  const order = global ? 'score DESC' : isTime(category) ? 'ticks,score DESC' : 'score DESC,ticks'
  const args = global ? ids : [category, track, ...ids]
  const { results } = await db
    .prepare(
      `WITH places AS (
   SELECT rider id, score, ${global ? 'tracks' : 'ticks,mask,fish'},
     RANK() OVER(ORDER BY ${order}) AS position,
     ROW_NUMBER() OVER(ORDER BY ${order},rider) AS n,
     COUNT(*) OVER() AS total
   FROM ${global ? 'totals' : 'best'} WHERE ${where}${restrict}
 ) SELECT places.*, riders.nickname name,riders.paint
 FROM places JOIN riders ON riders.id=places.id
 WHERE places.n <= 30 OR places.id=?
 ORDER BY places.n`,
    )
    .bind(...args, me)
    .all()
  return { total: results[0]?.total || 0, entries: results, day: dayKey() }
}
async function submit(db, id, body) {
  const { run, name, paint } = body
  if (!valid(run)) fail(400, 'inputs')
  if (!cleanName(name) || !Number.isInteger(paint) || paint < 0 || paint > 5) fail(400, 'profile')
  const info = trackInfo(run.track)
  if (info.adventure) fail(400, 'track')
  if (info.day && info.day !== dayKey()) fail(409, 'rollover')
  const result = verify(run)
  if (!result) fail(422, 'mismatch')
  const { ticks, score, mask, fish } = result,
    stamp = Date.now()
  const trace = JSON.stringify({ version, track: run.track, frames: ticks, events: run.events })
  const categories = info.day ? ['daily'] : mask === 7 ? ['score', 'fast', 'full'] : ['score', 'fast']
  const statements = [
    db
      .prepare(
        `INSERT INTO riders(id,nickname,paint,changed) VALUES (?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET nickname=excluded.nickname,paint=excluded.paint,changed=excluded.changed
    WHERE nickname<>excluded.nickname OR paint<>excluded.paint`,
      )
      .bind(id, name, paint, stamp),
  ]
  for (const cat of categories) {
    const better = isTime(cat)
      ? 'excluded.ticks<best.ticks OR (excluded.ticks=best.ticks AND excluded.score>best.score)'
      : 'excluded.score>best.score OR (excluded.score=best.score AND excluded.ticks<best.ticks)'
    statements.push(
      db
        .prepare(
          `INSERT INTO best(rider,category,track,score,ticks,mask,fish,trace,stamp)
       VALUES(?,?,?,?,?,?,?,?,?)
       ON CONFLICT(rider,category,track) DO UPDATE SET
       score=excluded.score,ticks=excluded.ticks,mask=excluded.mask,
       fish=excluded.fish,trace=excluded.trace,stamp=excluded.stamp
       WHERE ${better}`,
        )
        .bind(id, cat, run.track, score, ticks, mask, fish, trace, stamp),
    )
  }
  if (!info.day)
    statements.push(
      db
        .prepare(
          `INSERT INTO totals(rider,score,tracks)
   SELECT rider,SUM(score),COUNT(*) FROM best WHERE rider=? AND category='score' GROUP BY rider
   ON CONFLICT(rider) DO UPDATE SET score=excluded.score,tracks=excluded.tracks
   WHERE totals.score<>excluded.score OR totals.tracks<>excluded.tracks`,
        )
        .bind(id),
    )
  else
    statements.push(
      db.prepare("DELETE FROM best WHERE category='daily' AND stamp<?").bind(stamp - 7 * 86400000),
    )
  const updates = await db.batch(statements)
  const improved = categories.filter((_, i) => updates[i + 1].meta.changes > 0)
  const target = new URLSearchParams({ board: info.day ? 'daily' : 'global', track: run.track, me: id })
  const table = await rankings(db, target)
  return { result, id, improved, standing: table.entries.find((r) => r.id === id) }
}
async function handle(req, env, url) {
  const method = req.method,
    path = url.pathname,
    q = url.searchParams,
    db = env.DB
  if (method === 'GET' && path === '/v2/day') return { version, day: dayKey() }
  const limiter = method === 'GET' ? env.READS : env.POSTS
  if (limiter && !(await limiter.limit({ key: req.headers.get('CF-Connecting-IP') || 'test' })).success)
    fail(429, 'slow_down')
  if (method === 'GET') {
    if (path === '/v2/solo') return getSolo(db, q)
    if (path === '/v2/cup') return getCup(db, q)
    if (path === '/v2/baton') return getBaton(db, q.get('code'))
    if (path === '/v2/courses') return readCourses(db, q)
    if (path === '/v2/board') return rankings(db, q)
    const id = q.get('id')
    if (!idOk(id)) fail(400, 'id')
    if (path === '/v2/rider') {
      const rider = await db
        .prepare('SELECT id,nickname name,paint FROM riders WHERE id=?')
        .bind(id)
        .first()
      if (!rider) fail(404, 'absent')
      const { results } = await db
        .prepare(
          "SELECT track,score,ticks,mask,fish FROM best WHERE rider=? AND category='score' ORDER BY track",
        )
        .bind(id)
        .all()
      return { ...rider, bests: results }
    }
    if (path === '/v2/replay') {
      const cat = q.get('board'),
        track = q.get('track')
      rankParams(cat, track)
      const o = await db
        .prepare(
          'SELECT nickname name,paint,trace,ticks,score FROM best JOIN riders ON rider=id WHERE rider=? AND category=? AND track=?',
        )
        .bind(id, cat, track)
        .first()
      if (!o) fail(404, 'absent')
      return { name: o.name, paint: o.paint, run: JSON.parse(o.trace), score: o.score, ticks: o.ticks }
    }
  }
  if (method === 'POST') {
    const id = await identity(req)
    const data = await body(req)
    if (path === '/v2/solo') return submitSolo(db, id, data, cleanName)
    if (path === '/v2/cup') return cupWriter(db, id, data, cleanName)
    if (path === '/v2/course') return submitCourse(db, id, data, cleanName)
    if (path === '/v2/submit') return submit(db, id, data)
    if (path === '/v2/delete' && data.id === id) {
      await db.batch(
        [
          'DELETE FROM batons WHERE code IN (SELECT code FROM batons WHERE rider=?)',
          'DELETE FROM best WHERE rider=?',
          'DELETE FROM totals WHERE rider=?',
          'DELETE FROM riders WHERE id=?',
        ].map((sql) => db.prepare(sql).bind(id)),
      )
      return { deleted: true }
    }
    if (path === '/v2/name' && cleanName(data.name)) {
      await db
        .prepare('UPDATE riders SET nickname=?,changed=? WHERE id=?')
        .bind(data.name, Date.now(), id)
        .run()
      return { id, name: data.name }
    }
  }
  fail(404, 'not_found')
}
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin')
    if (
      origin &&
      origin !== site &&
      origin !== 'https://pelican.caotaihub.com' &&
      origin !== 'null' &&
      !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    )
      return new Response('Unavailable', { status: 403 })
    const url = new URL(req.url)
    if (['/v2/room', '/v2/party'].includes(url.pathname) && req.method === 'GET') {
      const code = url.searchParams.get('code')
      if (!roomPattern.test(code) || req.headers.get('upgrade')?.toLowerCase() !== 'websocket')
        return new Response('Invalid room', { status: 400 })
      if (
        env.POSTS &&
        !(await env.POSTS.limit({ key: 'room:' + req.headers.get('CF-Connecting-IP') })).success
      )
        return new Response('Busy', { status: 429 })
      const party = url.pathname === '/v2/party',
        rooms = party ? env.PARTIES : env.ROOMS
      const object = rooms.idFromName((party ? 'party8/' : 'v5/') + code)
      return rooms.get(object).fetch(req)
    }
    const headers = {
      'Access-Control-Allow-Origin': origin || site,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '3600',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
      'X-Content-Type-Options': 'nosniff',
      'Content-Type': 'application/json; charset=utf-8',
    }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    try {
      const value = await handle(req, env, new URL(req.url))
      return new Response(JSON.stringify(value), { headers })
    } catch (e) {
      const known = Number.isInteger(e.status) && e.status >= 400 && e.status < 500
      return new Response(JSON.stringify({ error: known ? e.message : 'service', day: dayKey() }), {
        status: known ? e.status : 503,
        headers,
      })
    }
  },
}
