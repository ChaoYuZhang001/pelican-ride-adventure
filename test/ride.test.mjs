import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, newKeys, advance, step, retryCheckpoint } from '../src/physics.js'
import { pilot } from './pilot.mjs'

for (let index = 0; index < 5; index++) {
  test('Stage ' + (index + 1) + ' can be cleared without damage and all stars are reachable', () => {
    const g = createGame(index),
      key = newKeys(),
      seen = []
    for (let i = 0; i < 120 / step && g.phase !== 'win' && g.phase !== 'lost'; i++) {
      pilot(g, key)
      advance(g, key, (e, o) => {
        if (['hurt', 'star', 'splash', 'flag', 'spark', 'finish'].includes(e))
          seen.push([e, Math.round(g.x)])
      })
    }
    const s = JSON.stringify({ phase: g.phase, health: g.health, mask: g.starMask, events: seen })
    assert.equal(g.phase, 'win', s)
    assert.equal(g.health, 3, s)
    assert.equal(g.starMask, 7, s)
    assert.equal(seen.filter((x) => ['hurt', 'splash'].includes(x[0])).length, 0, s)
    assert.ok(g.clock > 20 && g.clock < 80, s)
    if (index === 4) assert.equal(g.sparks, 3, s)
  })
}
test('Falls expend hearts, and retry resets the vehicle at the saved flag', () => {
  const g = createGame(0),
    k = newKeys()
  for (let i = 0; i < 80 / step && g.phase !== 'lost'; i++) advance(g, k)
  assert.equal(g.phase, 'lost')
  assert.equal(g.health, 0)
  retryCheckpoint(g)
  assert.equal(g.health, 3)
  assert.equal(g.x, g.checkpoint)
  assert.equal(g.phase, 'ride')
})
test('A held jump floats farther than a tap. Dash consumes one energy bar', () => {
  const k = newKeys(),
    g = createGame(0),
    h = createGame(0),
    j = newKeys()
  k.jump = k.press = j.press = true
  for (let n = 0; n < 130; n++) {
    advance(g, k)
    advance(h, j)
  }
  assert.ok(g.fly > 0.99 && g.y > 1 + h.y)
  assert.ok(h.ground)
  const rider = createGame(0)
  k.dash = true
  advance(rider, k)
  assert.ok(rider.energy === 0 && rider.boost > 1)
})

test('A short press and a held jump have different outcomes on an 8.85 unit gap', () => {
  const jump = (held) => {
    const g = createGame(0),
      key = newKeys()
    const [l, r] = g.map.gaps.at(-1)
    g.x = l - g.v * 0.32
    key.jump = held
    key.press = true
    for (let i = 0; i < 1.98 / step && g.phase === 'ride'; i++) advance(g, key)
    return { g, r }
  }
  const a = jump(true),
    b = jump(false)
  assert.ok(a.g.ground && a.g.x > a.r && a.g.health === 3)
  assert.equal(b.g.health, 2)
})
test('Missing an orb does not lock the finale', () => {
  const g = createGame(4),
    k = newKeys()
  let missed = false
  for (let i = 0; i < 90 / step && g.phase !== 'win' && g.phase !== 'lost'; i++) {
    pilot(g, k)
    if (g.enemySeen && g.x < g.map.storm + 23) {
      if (g.x > g.map.storm + 14 && !missed) {
        k.dash = true
        missed = true
      }
      k.jump = k.press = false
    }
    advance(g, k)
  }
  assert.equal(missed, true)
  assert.equal(g.phase, 'win')
  assert.ok(g.goal > g.map.storm + 125)
  assert.equal(g.sparks, 3)
})
test('Buffered presses on the last moments of a landing trigger the next jump', () => {
  const g = createGame(1),
    k = newKeys()
  k.press = true
  let jumps = 0
  for (let i = 0; i < 1.16 / step; i++) {
    if (i === 101) k.press = true
    advance(g, k, (kind) => {
      if (kind === 'jump') jumps++
    })
  }
  assert.equal(jumps, 2)
})
