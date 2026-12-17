import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { fixture } from './d1.mjs'
import { travel } from './expedition.mjs'
import { getSolo, submitSolo } from '../server/solo.js'
import { raceWeek, division, routes } from '../src/solo.js'
import { directory, recommend, searchPlaces } from '../src/regions.js'
import { verify, trackInfo } from '../src/replay.js'
import { workshop } from '../src/voyage.js'
import worker from '../server/worker.js'

const monday = Date.parse('2026-12-14T00:00:00+08:00')
const id = (n) => n.toString(16).padStart(16, '0')
const samples = new Map()
function sample(city, gas = 0, now = monday) {
  const { track, week } = raceWeek(now)
  const key = week + '-' + gas
  if (!samples.has(key)) samples.set(key, travel(trackInfo(track).adventure, { gas }).run)
  return { city, name: '候鸟', paint: 2, week, run: samples.get(key) }
}
const game = (label, fn) =>
  test(label, async (t) => {
    const db = await fixture()
    t.after(() => db.close())
    const read = (q = {}, now = monday) => getSolo(db, new URLSearchParams(q), now)
    const post = (n, data, now = monday) => submitSolo(db, id(n), data, (name) => name === '候鸟', now)
    await fn({ db, read, post })
  })
test('Every week has a finishable course and rolls at Monday 00:00 in China', () => {
  const seen = new Set()
  for (let n = 0; n < routes.length; n++) {
    const now = monday + 604800000 * n
    const race = raceWeek(now)
    assert.equal(raceWeek(now - 1).end, now)
    assert.equal(raceWeek(race.end, 1).week, race.week)
    assert.equal(raceWeek(race.end - 1).week, race.week)
    seen.add(race.track)
    for (const gas of [0, 14400]) assert.ok(verify(travel(workshop(race.track.slice(7)), { gas }).run))
  }
  assert.equal(seen.size, routes.length)
})
test('Place search, nearest-centre suggestion, date-line math and unresolvable fixes', () => {
  const d = directory()
  assert.equal(d.countries.get('CN').regions.length, 34)
  assert.ok(d.cities.size > 7000)
  for (const city of d.cities.values()) {
    assert.ok(Math.abs(city.lat) <= 90 && Math.abs(city.lon) <= 180)
    assert.ok(d.regions.has(city.region) && d.countries.has(city.country))
  }
  for (const [latitude, longitude, place] of [
    [30.27, 120.16, '3301'],
    [31.23, 121.47, '3101'],
    [23.13, 113.27, '4401'],
    [22.54, 114.05, '4403'],
    [39.91, 116.4, '1101'],
    [35.69, 139.69, 'g1850147'],
    [51.5, -0.13, 'g2643743'],
    [40.713, -74.005, 'g5128581'],
    [-33.87, 151.21, 'g2147714'],
  ]) {
    const city = recommend({ latitude, longitude, accuracy: 40 })
    assert.equal(city?.id, place)
    assert.deepEqual(division(place), { country: city.country, region: city.region, city: place })
  }
  assert.deepEqual(
    recommend({ latitude: -16.8, longitude: 180 }),
    recommend({ latitude: -16.8, longitude: -180 }),
  )
  for (const pos of [
    { latitude: 999, longitude: 12 },
    { latitude: 0, longitude: 0 },
    { latitude: 31, longitude: 120, accuracy: 130000 },
    {},
  ])
    assert.equal(recommend(pos), null)
  for (const [term, place] of [
    ['杭州', '3301'],
    ['hangzhou', '3301'],
    ['Tokyo', 'g1850147'],
    ['纽约', 'g5128581'],
    ['sao paulo', 'g3448439'],
  ])
    assert.equal(searchPlaces(term)[0]?.id, place)
  for (const code of ['CN33', 'CN', 'g1234567890', '', 3301, '30294', '1234|3301', null])
    assert.equal(division(code), null)
})
game(
  'One verified run is placed in four nested fields, with ties, updates and replay retrieval',
  async ({ post, read }) => {
    const empty = await read()
    assert.equal(empty.ranks[0].total, 0)
    assert.equal((await read({ city: '3301' })).signed, '')
    const mark = sample('3301')
    const a = await post(0, mark)
    assert.equal(a.improved, true)
    await post(1, sample('3301'))
    await post(2, sample('3301', 450))
    await post(3, sample('3302', 450))
    await post(4, sample('3101', 450))
    await post(5, sample('g1850147', 450))
    const mine = await read({ me: id(0) })
    assert.deepEqual(
      mine.ranks.map((r) => [r.place, r.total]),
      [
        [5, 6],
        [4, 5],
        [3, 4],
        [2, 3],
      ],
    )
    const scope = async (s) => (await read({ me: id(0), scope: s })).entries.map((i) => i.place)
    assert.deepEqual(await scope('world'), [1, 1, 1, 1, 5, 5])
    assert.deepEqual(await scope('country'), [1, 1, 1, 4, 4])
    assert.deepEqual(await scope('region'), [1, 1, 3, 3])
    assert.deepEqual(await scope('city'), [1, 2, 2])
    const better = await post(0, sample('3301', 14400))
    assert.ok(better.ranks.every((r) => r.place === 1))
    const slower = await post(0, mark)
    assert.equal(slower.improved, false)
    assert.equal(slower.ticks, better.ticks)
    const ghost = await read({ week: mark.week, rider: id(0) })
    assert.equal(verify(ghost.run).ticks, better.ticks)
    assert.equal(ghost.name, '候鸟')
  },
)
game(
  'Invalid or late runs do not enrol. A season lock survives week changes and clears at season end',
  async ({ post, read }) => {
    const p = sample('3301')
    await assert.rejects(post(0, { ...p, run: { ...p.run, frames: p.run.frames + 11 } }), /mismatch/)
    await assert.rejects(post(0, { ...p, run: { ...p.run, track: 'studio-0dabcje' } }), /soloRoute/)
    await assert.rejects(post(0, { ...p, city: '000000' }), /division/)
    await assert.rejects(post(0, { ...p, name: '<me>' }), /profile/)
    await assert.rejects(read({ scope: 'test' }), /division/)
    await assert.rejects(read({ scope: 'region' }), /division/)
    assert.equal((await read({ me: id(0) })).signed, '')
    const { end, seasonEnd } = raceWeek(monday)
    const clash = await Promise.allSettled([post(0, p), post(0, sample('3201', 450))])
    assert.equal(clash.filter((s) => s.status === 'fulfilled').length, 1)
    assert.equal(clash.find((s) => s.status === 'rejected').reason.message, 'soloLock')
    const current = await read({ me: id(0), city: '4401' })
    assert.equal(current.city, '3301')
    assert.equal(current.ticks, p.run.frames)
    await assert.rejects(post(0, p, end), /newweek/)
    await assert.rejects(post(0, sample('3302', 0, end), end), /soloLock/)
    assert.equal((await read({ me: id(0) }, end)).ticks, 0)
    assert.equal((await read({ me: id(0), ago: 1 }, end)).ticks, p.run.frames)
    assert.equal((await read({ me: id(0) }, end)).signed, '3301')
    await post(0, sample('3301', 0, end), end)
    assert.equal((await read({ me: id(0) }, seasonEnd)).signed, '')
    const next = await post(0, sample('4401', 0, seasonEnd), seasonEnd)
    assert.equal(next.signed, '4401')
  },
)
game(
  'Personal ranks stay accurate beyond the public 30, and profile removal clears memberships and replays',
  async ({ post, read, db }) => {
    for (let n = 0; n < 31; n++) await post(n, sample('3301', 450))
    const last = await post(31, sample('3301'))
    assert.equal(last.entries.length, 30)
    assert.ok(last.ranks.every((r) => r.total === 32 && r.place === 32))
    await db.prepare('DELETE FROM riders WHERE id=?').bind(id(0)).run()
    await assert.rejects(read({ week: last.race.week, rider: id(0) }), /absent/)
    assert.ok((await read({ me: id(31) })).ranks.every((r) => r.place === 31 && r.total === 31))
    assert.equal((await read({ me: id(0) })).signed, '')
  },
)
game(
  'Worker accepts only the chosen city, derives higher tiers, strips extras and honours deletion',
  async ({ db }) => {
    const token = randomBytes(32).toString('hex')
    const api = async (endpoint, data) => {
      const res = await worker.fetch(
        new Request(
          'https://test.invalid/v2/' + endpoint,
          data
            ? {
                method: 'POST',
                headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
              }
            : {},
        ),
        { DB: db },
      )
      const result = await res.json()
      assert.equal(res.status, 200, JSON.stringify(result))
      return result
    }
    const payload = sample('3301', 0, Date.now())
    const r = await api('solo', {
      ...payload,
      country: 'US',
      region: 'USNY',
      ticks: 1,
      run: { ...payload.run, extra: 'discard' },
    })
    assert.ok(r.ticks > 1200)
    const row = await db.prepare('SELECT * FROM solo_marks WHERE rider=?').bind(r.id).first()
    assert.equal(row.country, 'CN')
    assert.equal(row.region, 'CN33')
    assert.ok(!row.trace.includes('discard'))
    assert.equal((await api('solo?scope=city&me=' + r.id)).ranks[3].place, 1)
    await api('delete', { id: r.id })
    const removed = await api('solo?me=' + r.id)
    assert.equal(removed.signed, '')
    assert.equal(removed.ranks[0].total, 0)
  },
)
