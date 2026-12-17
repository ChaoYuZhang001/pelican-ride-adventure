import { createGame, advance, newKeys } from '../src/physics.js'
import { pilot } from './pilot.mjs'
import { capture, record } from '../src/replay.js'
export function travel(route, { trick = false, gas = 0 } = {}) {
  let g = createGame(route.theme, '', route),
    key = newKeys(),
    r = capture(route.code ? 'studio-' + route.code : 'dispatch')
  for (let i = 0; i < 14400 && !['lost', 'finish'].includes(g.phase); i++) {
    pilot(g, key)
    key.gas = i < gas
    key.spray = g.water > 0 && g.enemySeen && !g.stun
    if (trick && g.air >= 0.249 && g.air <= 0.259 && !g.flipped) key.press = true
    record(r, key)
    advance(g, key)
  }
  return { g, run: r }
}
