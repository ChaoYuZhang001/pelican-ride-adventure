import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './d1.mjs'
import { travel } from './expedition.mjs'
import { trackInfo, verify } from '../src/replay.js'
import { ranks, weekInfo, relayRoutes, lineup, dailyMs } from '../src/circuit.js'
import { getCup, cupWriter, getBaton } from '../server/cup.js'
const monday = Date.parse('2026-12-14T00:00:00+08:00'),
  f = weekInfo(monday)
const runs = relayRoutes.map((t) => travel(trackInfo(t).adventure).run)
const uid = (i) => i.toString(16).padStart(16, '0')
const data = (city, leg, extra = {}) => ({
  op: 'cup',
  city,
  week: f.week,
  leg,
  paint: 0,
  name: 'Pico',
  run: runs[leg],
  ...extra,
})
const check = (n) => n === 'Pico'
const sqlTest = async (fn) => {
  const db = await fixture()
  try {
    await fn(db)
  } finally {
    db.close()
  }
}
test('City heats use Shanghai time and a minimum distinct-rider combination', () => {
  assert.equal(weekInfo(monday - 1).weekend, true)
  assert.equal(f.weekend, false)
  assert.equal(weekInfo(f.cutoff).weekend, true)
  assert.equal(weekInfo(f.end).week, '2026-12-21')
  const sample = [
    [3, 4, 5],
    [5, 73, 30],
    [9, 37, 27],
  ].flatMap((list, i) => list.map((ticks, leg) => ({ id: uid(i), leg, ticks, seed: ticks, city: 0 })))
  assert.equal(lineup(sample).ticks, 36)
  assert.equal(lineup(sample.filter((r) => r.id !== uid(0))), null)
  const mix = sample.map((o, i) => ({ ...o, city: i < 3 ? 0 : 1 }))
  assert.equal(ranks(mix)[0].name, '华东联队')
  assert.equal(ranks(mix)[0].ticks, 36)
  const draw = ranks([...sample, ...sample.map((o) => ({ ...o, city: 1, id: 'a' + o.id.slice(1) }))])
  assert.deepEqual(
    draw.map((o) => o.rank),
    [1, 1, 0, 0],
  )
})
test('Replay-checked selection, locked city and weekend roster, season points, trace withdrawal', () =>
  sqlTest(async (db) => {
    const post = (id, city, leg, when = monday, extra) =>
      cupWriter(db, uid(id), data(city, leg, extra), check, when)
    const read = (when = monday, q = {}) => getCup(db, new URLSearchParams(q), when)
    for (let i = 0; i < 6; i++) await post(i, Math.floor(i / 3), i % 3)
    assert.equal((await read()).teams.filter((o) => o.ticks).length, 2)
    assert.equal((await post(0, 0, 0)).improved, false)
    await assert.rejects(post(1, 1, 0), /cityLock/)
    await assert.rejects(post(0, 0, 1, f.cutoff), /reserve/)
    await assert.rejects(post(6, 1, 0, f.cutoff), /reserve/)
    await assert.rejects(post(0, 0, 0, f.end), /newweek/)
    await assert.rejects(post(0, 0, 1, monday, { run: runs[0] }), /route/)
    await assert.rejects(
      post(0, 0, 0, monday, { run: { ...runs[0], frames: runs[0].frames + 1 } }),
      /mismatch/,
    )
    await post(0, 0, 0, f.cutoff)
    const next = await read(f.end, { ago: '1', me: uid(0) })
    assert.equal(next.season[0].points, 10)
    assert.equal(next.season[1].points, 10)
    assert.equal(next.signed, 0)
    const replay = await read(monday, { rider: uid(1), leg: 1 })
    assert.equal(verify(replay.run).ticks, runs[1].frames)
    await db.prepare('DELETE FROM riders WHERE id=?').bind(uid(0)).run()
    assert.equal((await read()).teams.filter((o) => o.ticks).length, 1)
  }))
test('A handoff cannot skip a leg, race another guest for it, repeat a rider or run after expiry', () =>
  sqlTest(async (db) => {
    const code = 'dca07e994c180fa7'
    const post = (id, leg, when = monday) =>
      cupWriter(db, uid(id), data(0, leg, { op: 'baton', code }), check, when)
    await assert.rejects(post(1, 1), /batonGone/)
    await post(1, 0)
    await assert.rejects(post(2, 2), /batonGone/)
    await assert.rejects(post(1, 1), /already/)
    await post(2, 1)
    await assert.rejects(post(3, 1), /occupied/)
    assert.equal((await post(3, 2)).rows.length, 3)
    assert.equal((await post(3, 2)).rows.length, 3)
    await assert.rejects(getBaton(db, code, monday + 7 * dailyMs), /batonGone/)
    await cupWriter(db, uid(2), { op: 'withdraw' }, check, monday)
    await assert.rejects(getBaton(db, code, monday), /batonGone/)
  }))
