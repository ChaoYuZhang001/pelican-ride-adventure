import test from 'node:test'
import assert from 'node:assert/strict'
import {
  poi,
  gems,
  arrive,
  findGem,
  solid,
  buildHouse,
  undoHouse,
  adopt,
  hydrate,
  freshRide,
  rideIsland,
} from '../src/harbor.js'
import { portable, restore, saveKeys } from '../src/saves.js'
import { tales } from '../src/special.js'
import { createGame, newKeys, advance } from '../src/physics.js'
import { capture, record } from '../src/replay.js'
import { clipFrom, sequence, playback, encodeClip, decodeClip } from '../src/reel.js'
import { makeParty, advanceParty, verdict } from '../src/court.js'
import { pilot } from './pilot.mjs'
test('Every island, collectible and fast-travel point remains reachable on a fully built island', () => {
  const h = hydrate({ places: [0, 1, 2, 3, 4, 5] }),
    r = freshRide()
  const q = [[Math.round(r.x), Math.round(r.z)]],
    seen = new Set()
  for (const [x, z] of q) {
    if (solid(x, z, h.places) || seen.has(x + ',' + z)) continue
    seen.add(x + ',' + z)
    q.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1])
  }
  for (const [name, x, z] of [...poi, ...gems]) {
    const near = [...seen].some((t) => {
      const [a, b] = t.split(',').map(Number)
      return Math.hypot(a - x, b - z) < (gems.some((v) => v[0] === name) ? 1.89 : 7.6)
    })
    assert.ok(near, name)
  }
  for (let i = 0; i < poi.length; i++) {
    assert(arrive(r, i))
    assert.equal(solid(r.x, r.z, h.places), false)
  }
  for (let i = 0; i < 2500; i++) {
    rideIsland(r, { up: true, dash: true, left: i % 720 < 16 }, h, 1 / 90)
    assert(!solid(r.x, r.z, h.places))
  }
})
test('Housing refunds, exchange, adoption and undo never lose an unrelated delivery or award', () => {
  const h = hydrate()
  assert(!buildHouse(h, 0, 4))
  assert(buildHouse(h, 0, 0))
  assert.equal(h.shells, 2)
  assert(!adopt(h, 3))
  assert(buildHouse(h, 1, 0, 0))
  assert(undoHouse(h))
  assert.deepEqual(h.places, [0, -1, -1, -1, -1, -1])
  for (let i = 0; i < 12; i++) {
    assert(findGem(h, i))
    assert(!findGem(h, i))
  }
  assert(h.awards.master)
  assert(adopt(h, 2))
  assert(undoHouse(h))
  assert.equal(h.shells, 48)
  assert.equal(h.pet, 2)
  assert.deepEqual(hydrate(JSON.parse(JSON.stringify(h))).places, h.places)
})
test('Save migration ignores guest identity and restores all original values on an interrupted write', () => {
  const p = {
    format: 'pico8',
    items: [{ records: [{ time: 57, score: 88, stars: 9 }] }, [{ delivered: true }], [], hydrate()],
  }
  p.items[0].token = 'do-not-export'
  p.items[3].token = 'do-not-export'
  assert(!JSON.stringify(portable(p)).includes('do-not-export'))
  const db = new Map(saveKeys.map((k) => [k, 'old']))
  const store = {
    getItem: (k) => db.get(k),
    setItem: (k, v) => {
      if (k === saveKeys[2]) throw Error('full')
      db.set(k, v)
    },
  }
  assert.throws(() => restore(store, p), /full/)
  assert(saveKeys.every((k) => db.get(k) === 'old'))
  assert.throws(() => portable({ format: 'pico8', items: [{}, [], [], {}] }))
})
function sendMail(kind, prev = null, missed = false) {
  const a = tales[kind],
    g = createGame(a.theme, '', a),
    keys = newKeys()
  g.options = { adventure: a, echo: prev?.past, first: prev?.clip }
  g.trace = capture('dispatch')
  g.sprays = []
  while (g.ticks < 10800 && !['lost', 'finish'].includes(g.phase)) {
    pilot(g, keys)
    keys.spray =
      kind === 'whale'
        ? g.x > 168 && !g.letter && (!missed || g.falls > 0)
        : !!(g.water && g.enemySeen && !g.stun)
    if (keys.spray && g.phase === 'ride') g.sprays.push(g.ticks)
    record(g.trace, keys)
    advance(g, keys)
  }
  assert.equal(g.phase, 'finish')
  g.clip = clipFrom(g)
  return g
}
test('Mail, missed throws, gate release, tandem combat and replays share the same input timeline', () => {
  const whale = sendMail('whale'),
    retry = sendMail('whale', null, true),
    echo = sendMail('echo'),
    bridge = sendMail('bridge', echo),
    two = sendMail('tandem')
  assert(whale.delivered && whale.spout)
  assert.equal(retry.falls, 1)
  assert.equal(bridge.gate, echo.switch)
  assert.equal(two.bossHits, 3)
  for (const g of [whale, retry, echo, bridge, two]) {
    const clip = decodeClip(encodeClip(g.clip))
    assert(clip)
    const sim = playback(clip)
    for (const [at, span] of sequence(clip)) {
      assert(sim.seek(at))
      assert(sim.seek(at + span))
    }
    assert.equal(sim.g.points, g.points)
    assert.equal(sim.g.health, g.health)
    assert.equal(decodeClip(encodeClip({ ...clip, frames: clip.frames + 1 })), null)
  }
})
test('Party games finish reproducibly on bot substitution, collisions and team play', () => {
  for (const k of [0, 1, 2]) {
    const s = makeParty(k),
      remote = makeParty(k)
    while (!s.done) {
      const input = s.tick < 180 ? [18, 1] : s.tick < 600 ? [24] : []
      advanceParty(s, input)
      advanceParty(remote, input)
      for (const p of s.players) assert(Math.abs(p.x) <= 11.75 && Math.abs(p.z) <= 6.35)
    }
    assert.deepEqual(s, remote)
    if (!k) assert(s.players.some((p) => p.points > 0))
    if (k === 1) {
      assert.equal(verdict(s, 0), verdict(s, 2))
      assert.equal(verdict(s, 1), verdict(s, 3))
    }
    if (k === 2)
      assert.equal(
        s.players.reduce((n, v) => n + v.points, 0),
        s.boss.max - s.boss.hp,
      )
  }
})
