import { pilot } from './pilot.mjs'
import { capture, record, trackInfo } from '../src/replay.js'
import { newKeys, advance, createGame } from '../src/physics.js'
export function example(track, variant = 0) {
  const { index, day } = trackInfo(track),
    g = createGame(index, day),
    key = newKeys(),
    r = capture(track)
  for (let i = 0; i < 14400 && !['lost', 'finish'].includes(g.phase); i++) {
    pilot(g, key)
    key.gas = i < variant * 30
    record(r, key)
    advance(g, key)
  }
  return { run: r, g }
}
