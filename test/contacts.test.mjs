import test from 'node:test'
import assert from 'node:assert/strict'
import {
  freshRide,
  hydrate,
  rideIsland,
  blockedRide,
  arrive,
  poi,
  forest,
  plots,
  gems,
} from '../src/harbor.js'
import { makeParty, advanceParty } from '../src/court.js'
import { ridingPose } from '../src/contacts.js'
import { createGame, advance, newKeys } from '../src/physics.js'
import { tales } from '../src/special.js'
import { pilot } from './pilot.mjs'

test('Full-bike footprint stops forwards, reversing and turning at all points of interest, trees and lots', () => {
  const r = freshRide(),
    s = hydrate({ places: [0, 1, 2, 3, 4, 5] })
  for (const [i, [name, x, z]] of poi.entries()) {
    for (const reverse of [false, true]) {
      assert(arrive(r, i, s.places), name)
      if (reverse) r.h += Math.PI
      const dx = r.x - x,
        dz = r.z - z
      for (let j = 0; j < 180; j++) {
        rideIsland(r, { up: !reverse, down: reverse, dash: !reverse && j === 0 }, s, 1 / 90)
        assert(!blockedRide(r.x, r.z, r.h, s.places, r.lean), name)
        assert((r.x - x) * dx + (r.z - z) * dz > 0, name)
      }
      for (let j = 0; j < 260; j++) {
        rideIsland(r, { left: true, up: true }, s, 1 / 90)
        assert(!blockedRide(r.x, r.z, r.h, s.places, r.lean), name)
      }
    }
  }
  for (const { x, z } of forest) assert(blockedRide(x - 1.3, z, 0, s.places))
  for (const [x, z] of plots) assert(blockedRide(x + 2.67, z, 0, s.places))
})
test('A long dash cannot skip bridge rails or enter an occupied lot between frames', () => {
  const s = hydrate({ places: [0, 1, 2, 3, 4, 5] })
  const r = { ...freshRide(), x: 51, z: 0, h: -Math.PI * 0.5, v: 19 }
  rideIsland(r, { dash: true, up: true }, s, 0.45)
  assert(r.z > 0 && r.z < 2.5)
  const p = { ...freshRide(), x: 8, z: 0, h: Math.PI, v: 19 }
  rideIsland(p, { dash: true, up: true }, s, 0.81)
  assert(p.x > 3)
})
test('An advancing rider waits clear of a closed drawbridge, then rides across after the first loop catches up', () => {
  const g = createGame(1, '', tales.bridge),
    k = newKeys()
  g.options = { echo: Array.from({ length: 2000 }, (_, i) => [i / 21, 0, 0, 0, 0]) }
  let waited = 0
  while (g.ticks < 3900 && g.phase !== 'finish' && g.phase !== 'lost') {
    pilot(g, k)
    k.gas = true
    advance(g, k)
    if (!g.map.open) {
      assert(g.x <= 64.83)
      if (g.x >= 64.81) waited++
    }
  }
  assert(waited > 160)
  assert.equal(g.phase, 'finish')
})
test('Wheels stay over both ramp surfaces throughout takeoff and touchdown', () => {
  for (let index = 0; index < 4; index++) {
    const g = createGame(index),
      k = newKeys()
    while (g.ticks < 8500 && g.phase !== 'finish' && g.phase !== 'lost') {
      pilot(g, k)
      advance(g, k)
      if (g.phase === 'fall') continue
      const r = ridingPose(g)
      for (let side of [-1, 1]) {
        const x = g.x + r.x + side * 1.14 * Math.cos(r.angle) - 0.71 * Math.sin(r.angle) * r.scale
        const y = r.y + side * 1.14 * Math.sin(r.angle) + 0.71 * Math.cos(r.angle) * r.scale
        if (!g.map.hole(x)) assert(y - g.map.height(x) >= 0.71 * r.scale - 0.002)
      }
    }
  }
})
test('Arena riders stay separated when charging into the same corner or surrounding the crab', () => {
  for (const k of [0, 1, 2]) {
    const s = makeParty(k)
    while (!s.done) {
      const inputs = s.tick < 370 ? [26, 26, 26, 26] : s.tick < 640 ? [21, 21, 21, 21] : []
      advanceParty(s, inputs)
      for (const p of s.players) {
        assert(Math.abs(p.z) <= 5.62 && Math.abs(p.x) < 11.04)
        if (k === 2) assert(Math.hypot((p.x - s.boss.x) / 4.59, (p.z - s.boss.z) / 3.39) > 0.957)
        for (const other of s.players)
          if (p !== other) assert(Math.hypot(p.x - other.x, p.z - other.z) > 2.64)
      }
    }
  }
})

test('Every generated tree blocks an approaching rider from all free directions, including reverse and jump', () => {
  const s = hydrate({ places: [0, 1, 2, 3, 4, 5] })
  let attempts = 0
  for (const t of forest) {
    let hits = 0
    for (let n = 0; n < 16; n++) {
      const angle = (n * Math.PI) / 8,
        dx = Math.cos(angle),
        dz = -Math.sin(angle)
      const reverse = n % 2
      const r = { ...freshRide(), x: t.x - dx * 5.8, z: t.z - dz * 5.8, h: angle + reverse * Math.PI }
      if (blockedRide(r.x, r.z, r.h, s.places)) continue
      hits++
      attempts++
      for (let j = 0; j < 98; j++) {
        rideIsland(
          r,
          { up: !reverse, down: reverse, dash: !reverse && j === 0, jump: j === 11 },
          s,
          1 / 90,
        )
        assert(!blockedRide(r.x, r.z, r.h, s.places, r.lean))
        assert((t.x - r.x) * dx + (t.z - r.z) * dz > 0.42, 'tree crossed')
      }
    }
    assert(hits > 0)
  }
  assert(attempts > 200)
})
