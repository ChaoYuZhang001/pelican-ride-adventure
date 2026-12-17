import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { dayKey, daily } from '../src/course.js'
import { normalTrack, dailyTrack, verify, trackInfo } from '../src/replay.js'
import { guide, link, parseInvite } from '../src/league.js'
import { example } from './samples.mjs'
import { fixture } from './d1.mjs'
import worker from '../server/worker.js'

test('daily rollover is at UTC+8 midnight, with one shared course across clients', () => {
  const midnight = Date.parse('2026-12-31T16:00Z')
  assert.equal(dayKey(midnight - 1), '2026-12-31')
  assert.equal(dayKey(midnight), '2027-01-01')
  assert.equal(trackInfo('day-2027-02-29'), null)
  const islands = new Set()
  for (let i = 0; i < 10; i++) {
    const day = dayKey(midnight + i * 86400000)
    islands.add(daily(day).index)
    const { run } = guide(dailyTrack(day))
    assert.equal(verify(run)?.mask, 7)
  }
  assert.equal(islands.size, 5)
})

test('each island can be replayed with identical time, health, points and stars', () => {
  for (let i = 0; i < 5; i++) {
    const { run, g } = example(normalTrack(i))
    assert.deepEqual(verify(run), {
      ticks: g.ticks,
      score: g.points,
      mask: 7,
      fish: g.fish,
      health: g.health,
    })
    assert.equal(verify({ ...run, frames: run.frames - 1 }), null)
    assert.equal(verify({ ...run, frames: run.frames + 1 }), null)
    assert.equal(verify({ ...run, events: run.events.concat(run.events) }), null)
  }
})

test('invites refer to a public rider and a specific replay', () => {
  const id = 'abc123ffabc123ff',
    track = normalTrack(2)
  assert.deepEqual(parseInvite(link(id, track, 'full')), { id, board: 'full', track })
  assert.equal(parseInvite(id.toUpperCase()).id, id)
  assert.equal(parseInvite('unrelated string'), null)
})

const sqlite = process.getBuiltinModule?.('node:sqlite')
test(
  'verified records, ties, personal bests, private friend filtering and removal',
  { skip: !sqlite && 'Node 22.13+ required for built-in SQLite' },
  async (t) => {
    const DB = await fixture()
    t.after(() => DB.close())
    async function call(path, token, body, status = 200) {
      const init = body
        ? {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }
        : {}
      const res = await worker.fetch(new Request('https://test.invalid/v2/' + path, init), { DB })
      const data = await res.json()
      assert.equal(res.status, status, JSON.stringify(data))
      return data
    }
    const token = () => randomBytes(32).toString('hex')
    const a = token(),
      b = token(),
      c = token()
    const { run, g } = example(normalTrack(0))
    const payload = { name: '海风', paint: 3, run: { ...run, score: 999999 }, points: 999999 }
    await call('submit', 'invalid', payload, 401)
    await call('submit', a, { ...payload, run: { ...run, frames: run.frames - 1 } }, 422)
    await call('submit', a, { ...payload, name: '<tag>' }, 400)
    await call('submit', a, { ...payload, run: { ...run, track: dailyTrack('2000-01-01') } }, 409)
    assert.equal((await call('board')).total, 0)
    const first = await call('submit', a, payload)
    assert.equal(first.result.score, g.points)
    assert.equal(first.standing.position, 1)
    assert.deepEqual(first.improved, ['score', 'fast', 'full'])
    assert.deepEqual((await call('submit', a, payload)).improved, [])
    const other = await call('submit', b, { ...payload, name: '小岛' })
    await call('submit', c, { ...payload, name: '晚霞' })
    const tied = await call('board?board=full&track=island-0')
    assert.deepEqual(
      tied.entries.map((x) => x.position),
      [1, 1, 1],
    )
    const two = example(normalTrack(1))
    const next = await call('submit', a, { ...payload, run: two.run })
    assert.equal(next.standing.score, g.points + two.g.points)
    const friends = await call('board?ids=' + [first.id, other.id].join(','))
    assert.deepEqual(
      friends.entries.map((e) => e.position),
      [1, 2],
    )
    await call('name', a, { name: '清晨' })
    const replay = await call('replay?board=fast&track=island-0&id=' + first.id)
    assert.equal(replay.name, '清晨')
    assert.equal(verify(replay.run).score, g.points)
    assert.ok(!JSON.stringify(replay).includes(a))
    await call('delete', b, { id: first.id }, 404)
    await call('delete', a, { id: first.id })
    await call('rider?id=' + first.id, null, null, 404)
    await call('replay?board=fast&track=island-0&id=' + first.id, null, null, 404)
    assert.equal((await call('board')).total, 2)
  },
)
