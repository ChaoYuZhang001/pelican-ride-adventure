import test from 'node:test'
import assert from 'node:assert/strict'
import {
  missions,
  canEnter,
  postReport,
  postRanks,
  levelOf,
  stampCount,
  starsOf,
  safeCourse,
  partList,
  workshop,
  workshopCode,
} from '../src/voyage.js'
import { verify, trackInfo } from '../src/replay.js'
import { travel } from './expedition.mjs'

test('the complete postal route unlocks the cloud island, all stamps and the final rank', () => {
  const log = []
  assert.equal(missions.length, 6)
  for (const [i, route] of missions.entries()) {
    assert.equal(canEnter(log, i), true)
    assert.equal(canEnter(log, 5), i === 5)
    const { g } = travel(route, { trick: true })
    assert.equal(g.phase, 'finish', route.title)
    assert.equal(g.cargo, route.mass)
    assert.equal(g.health, 3)
    assert.equal(g.starMask, 7)
    assert.equal(g.stamp, true)
    assert.ok(g.tricks > 0)
    if (i === 0 || i === 5) assert.equal(g.bossHits, 3)
    if (i === 4) assert.equal(g.sparks, 3)
    const first = postReport(g, log)
    assert.equal(first.newRank, postRanks[i + 1])
    assert.equal(first.firstStamp, true)
    const best = { ...log[i] }
    const repeat = postReport(
      { ...g, starMask: 0, points: 0, stamp: false, tricks: 0, ticks: g.ticks + 80 },
      log,
    )
    assert.deepEqual(repeat, { newRank: '', firstStamp: false })
    assert.deepEqual(log[i], best)
  }
  assert.equal(levelOf(log), 6)
  assert.equal(stampCount(log), 6)
  assert.equal(
    log.reduce((total, item) => total + starsOf(item.stars), 0),
    18,
  )
})
test('course links have bounded length, valid islands and an unambiguous block alphabet', () => {
  for (const code of [null, 1, '', '0abc', '0abcdefghijkla', '1abmcd', '6dddd', '1abcD', '1abcd\n']) {
    assert.equal(safeCourse(code), false)
    assert.throws(() => workshop(code))
    assert.equal(trackInfo('studio-' + code), null)
  }
  for (let i = 0; i < 6; i++) {
    const code = i + 'abcdefghijkl'
    assert.equal(workshopCode(i, partList(code)), code)
    const { g, run } = travel(workshop(code), { trick: true })
    assert.equal(g.phase, 'finish')
    assert.ok(g.tricks > 0)
    assert.equal(verify(run)?.score, g.points)
    assert.equal(verify({ ...run, frames: run.frames - 1 }), null)
  }
})
test('hands-free terrain is replayable without inputs but cannot be submitted as a classic run', () => {
  const { g, run } = travel(workshop('0dddd'))
  assert.equal(g.phase, 'finish')
  assert.equal(run.events.length, 0)
  assert.equal(verify(run)?.ticks, g.ticks)
  assert.equal(verify({ ...run, track: 'island-0' }), null)
})
