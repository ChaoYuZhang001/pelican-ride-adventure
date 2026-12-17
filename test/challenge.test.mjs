import test from 'node:test'
import assert from 'node:assert/strict'
import { developerRide, compareRun, eventURL, gameURL } from '../src/developer.js'
import { verify, formatTime, player } from '../src/replay.js'
import { posterContent } from '../src/poster.js'
import { decodeRide } from '../src/scorecard.js'
import { encode } from 'uqr'

test('The developer ghost reaches the finish on real inputs with every fish and star', () => {
  const first = developerRide(),
    { game, play } = player(first.run)
  for (let t = 0; t < first.run.frames; t++) play()
  assert.equal(game.phase, 'finish')
  assert.equal(game.fish, game.map.items.filter((item) => item.kind === 'fish').length)
  assert.deepEqual(verify(first.run), { score: 4790, ticks: 3006, mask: 7, fish: 88, health: 3 })
  assert.equal(formatTime(first.stats.ticks), '00:25.05')
  first.run.events.pop()
  assert.equal(developerRide().run.events.length, 26)
  assert.equal(verify({ ...first.run, frames: 1200 }), null)
})
test('Stage points win even over a faster time. Equal scores compare exact simulation ticks.', () => {
  const { stats } = developerRide()
  for (const [score, ticks, result] of [
    [4780, 2900, -1],
    [4800, 3800, 1],
    [4790, 3006, 0],
    [4790, 3005, 1],
    [4790, 3007, -1],
  ]) {
    assert.equal(Math.sign(compareRun({ score, ticks }, stats)), result)
  }
})
test('Event and vehicle posters only point to public entry links, including after a player rematch', () => {
  const ride = developerRide()
  for (const event of [
    { ride },
    { ride: { ...ride, name: 'Sample', developer: false }, versus: true },
  ]) {
    const content = posterContent(event)
    assert.equal(content.url, eventURL)
    assert.equal(content.qrURL, eventURL)
    assert.equal(new URL(content.qrURL).hash, '#challenge=1')
    assert.doesNotMatch(content.caption, /Sample|#ride=/)
    assert.ok(encode(content.qrURL, { border: 4, ecc: 'M' }).size <= 42)
  }
  const rally = {
    id: 14,
    model: 'Rocket',
    title: 'Final',
    rings: 11,
    count: 12,
    stars: 2,
    ticks: 1200,
    pay: 53,
  }
  const poster = posterContent({ rally })
  assert.equal(poster.model, 4)
  assert.equal(poster.qrURL, gameURL + '#garage=1')
  assert.equal(poster.collected, '11/12')
})
test('Player poster QR can replay offline and never carries private profile fields', () => {
  const ride = {
    ...developerRide(),
    developer: false,
    id: 'privateID',
    token: 'unused',
    city: 'privateCity',
    name: 'Sample',
  }
  const card = posterContent({ ride })
  const portable = decodeRide(new URL(card.qrURL).hash.slice(6))
  assert.deepEqual(portable.stats, ride.stats)
  assert.equal(portable.name, 'Sample')
  assert.equal(portable.paint, ride.paint)
  assert.equal(card.url, card.qrURL)
  assert.ok(card.privateReplay)
  assert.doesNotMatch(JSON.stringify([card, portable]), /privateID|privateCity|unused/)
  // Redundant held inputs preserve the race but would make the printed code too dense.
  const events = Array.from({ length: 200 }, (_, i) => (i + 1) * 32 + 1).filter(
    (e) => !ride.run.events.some((v) => v >> 5 === e >> 5),
  )
  const run = { ...ride.run, events: [...ride.run.events, ...events].sort((a, b) => a - b) }
  const longer = posterContent({ ride: { ...ride, run } })
  assert.equal(longer.qrURL, gameURL)
  assert.ok(longer.long)
  assert.deepEqual(decodeRide(new URL(longer.url).hash.slice(6)).stats, ride.stats)
})
