import { fleet, vehicleOf, routeCount } from './fleet.js'

// The renderer and collision simulation share metres, lanes and gate heights.
// Timing is fixed so the same lane change has the same reach on slower phones.
export const tick = 1 / 120
export const width = 3.8
export const altitude = 4.1
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const patterns = [
  [0, 0, -1, -1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 0],
  [0, -1, 0, 1, 1, 0, -1, 0, 1, 0, -1, -1, 0, 1, 0, 0],
  [0, 1, 0, -1, 0, 1, 1, 0, -1, -1, 0, 1, 0, -1, 0, 0, 1, 0],
]
export function newRally(id, trial = false) {
  if (!Number.isInteger(id) || id < 0 || id >= routeCount) throw Error('route')
  const type = vehicleOf(id),
    stage = id % 3
  const speed = fleet[type].speed
  const count = trial ? 7 : patterns[stage].length
  const spacing = (1.63 - 0.173 * stage - 0.048 * type) * speed
  const gates = []
  for (let i = 0; i < count; i++) {
    const lane = patterns[stage][i] * ((type + stage) % 2 === 0 ? 1 : -1)
    const x = (i + 1) * spacing + speed * 0.78
    const high =
      type >= 3 && i >= 2 && (Math.floor((i - 2) / (stage === 2 ? 2 : 3)) + stage) % 2 === 0
    const obstacles = []
    if (i >= 2) {
      const options = [-1, 0, 1].filter((v) => v !== lane)
      if (stage > 0 || i % 3 !== 0) obstacles.push(options[(i + type) % 2])
      if ((stage === 2 && i % 3 === 1) || (stage === 1 && i % 5 === 4))
        obstacles.push(options[(i + type + 1) % 2])
    }
    gates.push({ x, lane, high, obstacles })
  }
  return {
    id,
    type,
    stage,
    trial,
    phase: 'run',
    gates,
    count,
    goal: Math.ceil(count * [0.5, 0.625, 0.72][stage]),
    finish: gates.at(-1).x + speed * 1.6,
    index: 0,
    x: 0,
    y: 0,
    z: 0,
    dy: 0,
    lane: 0,
    time: 0,
    ticks: 0,
    charge: 1,
    skill: 0,
    boost: 0,
    stun: 0,
    speed,
    rings: 0,
    combo: 0,
    hits: 0,
    lean: 0,
    paid: false,
  }
}
export function steer(g, step) {
  if (g.phase === 'run' && Math.abs(step) === 1) g.lane = clamp(g.lane + step, -1, 1)
}
export function action(g) {
  if (g.phase !== 'run' || g.charge < 1 || g.type === 3) return false
  g.charge = 0
  const v = g.type
  g.skill = [0.84, 1.25, 2.35, 0, 1.85][v]
  if (!v) g.dy = 9.5
  if (v === 1 || v === 4) g.boost = g.skill
  return true
}
const noop = () => {}
export function driveTick(g, held, fx = noop) {
  if (g.phase !== 'run') return
  const { type, gates } = g,
    air = type >= 3
  g.time = ++g.ticks * tick
  g.charge = Math.min(1, g.charge + tick / [1.25, 3.4, 4.5, 1, 4.5][type])
  for (const key of ['skill', 'boost', 'stun']) g[key] = Math.max(0, g[key] - tick)
  const v = fleet[type].speed * (g.stun ? 0.56 : g.boost ? (type === 4 ? 1.4 : 1.33) : 1)
  g.speed += (v - g.speed) * (1 - Math.exp(-tick * 7))
  g.x += g.speed * tick
  const target = width * g.lane
  const dz = clamp((target - g.z) * 11, -12 - type * 1.5, 12 + type * 1.5)
  g.lean += (dz / 14 - g.lean) * (1 - Math.exp(-tick * 10))
  g.z += dz * tick
  if (air) {
    const prev = g.y
    g.y += ((held ? altitude : 0) - g.y) * (1 - Math.exp(-tick * (type === 4 ? 6.7 : 5)))
    g.dy = (g.y - prev) / tick
  } else if (g.y > 0 || g.dy > 0) {
    g.dy -= 23 * tick
    g.y = Math.max(0, g.y + g.dy * tick)
    if (g.y <= 0) g.dy = 0
  }
  const gate = gates[g.index]
  if (gate && g.x >= gate.x) {
    g.index++
    const covered = type === 0 ? g.y > 0.85 : g.skill > 0
    const atRing =
      Math.abs(g.z - gate.lane * width) <= 1.72 &&
      (!air || Math.abs(g.y - (gate.high ? altitude : 0)) <= 1.75)
    if (atRing || (type === 4 && g.skill > 0)) {
      gate.collected = true
      g.rings++
      g.combo++
      if (g.combo % 4 === 0) g.boost = Math.max(0.68, g.boost)
      fx('ring')
    } else {
      g.combo = 0
      if (gate.obstacles.some((l) => Math.abs(g.z - l * width) < 1.73)) {
        if (covered) fx('save')
        else {
          g.hits++
          g.stun = 1.05
          g.boost = 0
          fx('ouch')
        }
      } else fx('miss')
    }
    gate.passed = true
  }
  if ((!g.trial && g.hits >= 3) || g.x >= g.finish)
    g.phase = g.trial ? 'trial' : g.hits < 3 && g.rings >= g.goal ? 'won' : 'lost'
}
