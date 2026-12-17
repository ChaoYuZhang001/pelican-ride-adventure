import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { workshop } from '../src/voyage.js'
import { verify } from '../src/replay.js'
import { travel } from './expedition.mjs'
import { fixture } from './d1.mjs'
import worker from '../server/worker.js'
import { RaceRoom, allowedTrack } from '../server/room.js'

test(
  'community races verify, keep the fastest run and respect authorship and rider removal',
  { skip: !process.getBuiltinModule?.('node:sqlite') && 'Node 22.13+ required for built-in SQLite' },
  async (t) => {
    const DB = await fixture()
    t.after(() => DB.close())
    const a = randomBytes(32).toString('hex'),
      b = randomBytes(32).toString('hex')
    async function call(path, key, body, status = 200) {
      const req = new Request(
        'https://test.invalid/v2/' + path,
        body
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
              body: JSON.stringify(body),
            }
          : {},
      )
      const res = await worker.fetch(req, { DB })
      const reply = await res.json()
      assert.equal(res.status, status, JSON.stringify(reply).slice(0, 140))
      return reply
    }
    const code = '0dddd',
      route = workshop(code)
    const { run } = travel(route),
      faster = travel(route, { gas: 250 }).run
    assert.ok(faster.frames < run.frames)
    const draft = { name: 'Pico', paint: 1, code, tag: 3, op: 'make', run }
    await call('course', a, { ...draft, run: { ...run, frames: run.frames - 1 } }, 422)
    await call('course', a, { ...draft, code: '0ddddx' }, 400)
    await call('course', a, { ...draft, code: '2dddd' }, 400)
    await call('submit', a, draft, 400)
    const first = await call('course', a, draft)
    assert.equal((await call('course', a, draft)).id, first.id)
    assert.equal((await call('courses')).entries.length, 1)
    const path = 'courses?id=' + first.id
    const own = await call(path)
    assert.equal(own.competitors, 1)
    const lap = { ...draft, id: first.id, op: 'lap', name: 'Sail', run: faster }
    assert.equal((await call('course', b, lap)).improved, true)
    assert.equal((await call('course', b, { ...lap, run })).improved, false)
    const board = await call(path)
    assert.equal((await call('board')).total, 0)
    assert.deepEqual(
      board.fastest.map((o) => o.name),
      ['Sail', 'Pico'],
    )
    assert.equal(verify(board.run).ticks, faster.frames)
    const remove = { op: 'remove', id: first.id }
    await call('course', b, remove, 404)
    await call('delete', b, { id: board.fastest[0].rider })
    assert.equal((await call(path)).competitors, 1)
    await call('course', a, remove)
    await call(path, null, null, 404)
    await call('course', a, draft)
    await call('delete', a, { id: own.creator })
    assert.deepEqual((await call('courses')).entries, [])
  },
)

function socket(id, host) {
  let attachment = {
    id,
    host,
    track: 'studio-0dddd',
    start: 0,
    name: id,
    paint: 0,
    last: 0,
    ready: host,
    result: null,
  }
  return {
    events: [],
    send(data) {
      this.events.push(JSON.parse(data))
    },
    serializeAttachment(a) {
      attachment = structuredClone(a)
    },
    deserializeAttachment() {
      return structuredClone(attachment)
    },
  }
}
test('a private race survives hibernation, rejects unverified times, transfers host and resets readiness', async () => {
  const a = socket('a', true),
    b = socket('b', false),
    c = socket('c', false)
  const state = { getWebSockets: () => [a, b, c], storage: { setAlarm: async () => {} } }
  let room = new RaceRoom(state)
  const action = (ws, type, data = {}) => room.webSocketMessage(ws, JSON.stringify({ type, ...data }))
  await action(a, 'go')
  assert.equal(room.start, 0)
  await action(b, 'ready')
  await action(c, 'ready')
  await action(c, 'go')
  assert.equal(room.start, 0)
  await action(a, 'go')
  assert.ok(room.start > Date.now())
  const { run } = travel(workshop('0dddd'))
  await action(a, 'end', { run })
  assert.equal(room.players.get(a).result, null)
  room.start = Date.now() - 20000
  room.roster()
  room = new RaceRoom(state)
  assert.equal(room.host, 'a')
  assert.equal(room.track, 'studio-0dddd')
  await action(b, 'position', { x: 25, y: 1, v: 12, t: 2, a: 0, r: 1, f: 0 })
  assert.equal(a.events.at(-1).type, 'position')
  await action(b, 'end', { run })
  assert.equal(room.players.get(b).result.ticks, run.frames)
  await action(c, 'end', { run: { ...run, frames: run.frames - 2 } })
  assert.equal(room.players.get(c).result.invalid, true)
  await action(a, 'reset')
  assert.ok(room.start > 0)
  room.leave(a)
  assert.equal(room.host, 'b')
  await action(b, 'reset')
  assert.equal(room.start, 0)
  assert.equal(room.players.get(c).ready, false)
  assert.equal(room.players.get(b).result, null)
  assert.equal(allowedTrack('day-2001-05-02'), false)
  assert.equal(allowedTrack('island-4'), true)
})
