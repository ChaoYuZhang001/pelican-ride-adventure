import { tr } from './i18n.js'
import { gameOrigin } from './transport.js'
import { verify } from './replay.js'

// A fixed, public practice ghost, outside the player leaderboard.
// Each number is a controller change at a fixed simulation tick.
const inputs = [
  1, 4305, 8686, 8706, 11313, 18573, 18593, 21873, 25538, 28718, 29061, 31381, 40881, 46221, 53521,
  59534, 59554, 64129, 69026, 71713, 75441, 81358, 81378, 83713, 84337, 93553,
]
export const devTrack = 'island-1'
export const gameURL = gameOrigin + '/?v=9.1.0'
export const eventURL = gameURL + '#challenge=1'
export function developerRide() {
  const run = { version: 2, track: devTrack, frames: 3006, events: [...inputs] }
  const stats = verify(run)
  if (!stats) throw Error('Developer replay incompatible')
  return {
    track: devTrack,
    name: tr('开发者AI'),
    paint: 1,
    run,
    stats,
    developer: true,
    scoreRace: true,
  }
}
// Positive means the challenger won. This is the same ordering as score boards.
export function compareRun(attempt, target) {
  return attempt.score - target.score || target.ticks - attempt.ticks
}
