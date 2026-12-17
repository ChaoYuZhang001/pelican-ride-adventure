import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultSave, hydrate, freshRide, blockedRide, rideIsland, height } from '../src/harbor.js'
import { portable } from '../src/saves.js'
import { canRun, settle, purchase, equip, nextRoute, fleet } from '../src/fleet.js'
import { newRally, steer, driveTick, action } from '../src/rally.js'

// Drive using ordinary inputs with a short reaction delay after each gate.
// No direct changes to vehicle position, results or progress.
function play(id, trial = false, follow = true) {
  const g = newRally(id, trial)
  let since = 0
  while (g.phase === 'run' && g.time < 70) {
    const gate = g.gates[g.index]
    const followNow = follow && gate && since > 0.28
    if (followNow && gate.lane !== g.lane) steer(g, Math.sign(gate.lane - g.lane))
    const previous = g.index
    driveTick(g, !!(followNow && gate.high))
    since = g.index === previous ? since + 1 / 120 : 0
  }
  return g
}
test('A zero-shell save can buy each next vehicle after two first clears, and all 15 routes can be mastered', () => {
  const s = hydrate({ shells: 0 })
  for (let i = 0; i < 5; i++) {
    assert.equal(nextRoute(s), i * 3)
    for (let j = 0; j < 3; j++) {
      const id = i * 3 + j
      assert.ok(canRun(s, id))
      if (j < 2) assert.ok(!canRun(s, id + 1))
      const g = play(id)
      assert.equal(g.phase, 'won', 'route ' + id)
      assert.equal(g.rings, g.count)
      const r = settle(s, g)
      assert.equal(r.stars, 3)
      assert.equal(r.complete, id === 14)
      const balance = s.shells
      assert.equal(settle(s, g), null)
      assert.equal(s.shells, balance)
      if (j === 1 && i < 4) {
        assert.equal(2 * (fleet[i].pay + fleet[i].bonus), fleet[i + 1].price)
        assert.ok(purchase(s, i + 1))
        assert.equal(s.shells, balance - fleet[i + 1].price)
        assert.ok(!purchase(s, i + 1))
        assert.equal(s.shells, balance - fleet[i + 1].price)
      }
    }
  }
  const backup = portable({ format: 'pico8', items: [{ records: [] }, [], [], s] })
  const restored = hydrate(backup.items[3])
  assert.deepEqual(restored.fleet, s.fleet)
  assert.equal(restored.shells, s.shells)
  assert.ok(equip(restored, 0))
  assert.ok(equip(restored, 4))
  assert.equal(restored.shells, s.shells)
})
test('Trial, incomplete, failed, locked and replayed routes cannot receive a first-clear bonus', () => {
  const s = defaultSave(),
    before = structuredClone(s)
  for (const k of [-1, 1, 1.01, NaN, 3, 5, '1', null]) assert.equal(purchase(s, k), false)
  for (const k of [1, 2, 4, -1, 5, '0', null]) assert.equal(equip(s, k), false)
  const lost = play(1, false, false)
  assert.equal(lost.phase, 'lost')
  for (const r of [play(0, true), play(12, true), newRally(0), play(5), lost])
    assert.equal(settle(s, r), null)
  assert.deepEqual(s, before)
  assert.ok(settle(s, play(0)).first > 0)
  const paid = settle(s, play(0))
  assert.ok(paid.pay > 0)
  assert.equal(paid.first, 0)
  assert.deepEqual(
    hydrate({ fleet: { owned: 98, selected: 4, best: [null, {}, {}] } }).fleet,
    before.fleet,
  )
})
test('Skills have cooldowns and the rocket can collect a distant ring while boosting', () => {
  for (const id of [0, 3, 6, 12]) {
    const g = newRally(id)
    assert.ok(action(g))
    assert.equal(action(g), false)
    driveTick(g, false)
    if (!id) assert.ok(g.y > 0)
    if (id === 12 || id === 3) assert.ok(g.speed > fleet[g.type].speed)
    if (id === 6) assert.ok(g.skill > 0)
  }
  const r = newRally(12)
  steer(r, 1)
  while (r.x < r.gates[0].x - 10) driveTick(r, false)
  assert.ok(action(r))
  while (!r.index) driveTick(r, false)
  assert.equal(r.rings, 1)
})
test('Ground vehicles stay clear at boost speed. Air vehicles can cross open water and descend safely', () => {
  const s = hydrate({ shells: 500, places: [0, 1, 2, 3, 4, 5] })
  for (let i = 1; i < 5; i++) {
    purchase(s, i)
    const r = freshRide()
    for (let j = 0; j < 3200; j++) {
      rideIsland(
        r,
        { up: true, left: i < 3 && j % 430 < 84, dash: j % 500 === 0, jump: i >= 3 && j === 5 },
        s,
        1 / 90,
      )
      if (i < 3) assert.equal(blockedRide(r.x, r.z, r.h, s.places, r.lean), false)
    }
    if (i >= 3) {
      assert.ok(r.x > 95 && r.x <= 99)
      assert.equal(height(r.x, r.z), 0)
      assert.ok(r.y > 8.9)
      for (let j = 0; j < 300; j++) rideIsland(r, { jump: j === 0 }, s, 1 / 90)
      assert.ok(r.y < 0.01)
    }
  }
})
