import { course } from './course.js'

export const step = 1 / 120
const { abs, min, max } = Math
export const approach = (a, b, d) => (a < b ? min(a + d, b) : max(a - d, b))
export const bits = (x) => (x & 1) + ((x >> 1) & 1) + ((x >> 2) & 1)
export const newKeys = () => ({ gas: false, brake: false, jump: false, dash: false, press: false })
export function createGame(index) {
  const map = course(index)
  return {
    map,
    x: 0,
    y: 0,
    v: map.speed,
    vy: 0,
    roll: 0,
    ground: true,
    time: 0,
    health: 3,
    energy: 1,
    boost: 0,
    shield: 0,
    fish: 0,
    starMask: 0,
    chain: 0,
    chainTime: 0,
    points: 0,
    clock: 0,
    checkpoint: 0,
    falls: 0,
    phase: 'ride',
    eventTime: 0,
    marks: [],
    sparks: 0,
    wind: 0,
    fly: 0,
    squash: 0,
    angle: 0,
    coyote: 0.11,
    buffer: 0,
    air: 0,
    waves: 0,
    goal: map.length,
    rescue: 0,
    tip: '',
    tipTime: 0,
    enemySeen: false,
  }
}
export function objectY(map, obj, t) {
  return (
    map.height(obj.x) +
    obj.h +
    (obj.kind === 'jelly'
      ? 0.49 * Math.sin(t * 2.8 + obj.id)
      : ['star', 'heart', 'spark', 'fish'].includes(obj.kind)
        ? 0.126 * Math.sin(3.28 * t + obj.id * 0.71)
        : 0)
  )
}
export function message(g, txt, sec = 1.6) {
  g.tip = txt
  g.tipTime = sec
}

export function resetAt(g, x) {
  g.x = x
  g.y = g.map.height(x)
  g.v = g.map.speed
  g.ground = true
  g.vy = 0
  g.shield = 1.95
  g.fly = g.wind = g.air = g.buffer = g.boost = g.angle = 0
  g.chain = g.chainTime = g.eventTime = 0
  g.coyote = 0.11
  g.energy = max(0.6, g.energy)
  g.phase = 'ride'
  // Launchers and ramps must work again after a fall.
  g.map.items.forEach((o) => {
    if (o.x >= x && ['wind', 'pad'].includes(o.kind)) o.used = false
  })
}
export function retryCheckpoint(g) {
  g.health = 3
  g.falls++
  if (g.map.storm && g.checkpoint >= g.map.storm - 16) {
    const first = g.map.items.findIndex((o) => o.wave !== undefined)
    if (first >= 0) g.map.items.splice(first)
    g.waves = g.sparks = 0
    g.enemySeen = false
  }
  resetAt(g, g.checkpoint)
  message(g, '从存档旗出发')
}
// Simulation does not read DOM, timing or random input. Feed it exactly 120
// steps per simulated second on every device, even during a camera transition.
export function advance(g, key, emit = () => {}) {
  const d = step,
    map = g.map
  g.time += d
  g.tipTime = max(0, g.tipTime - d)
  if (g.phase === 'win' || g.phase === 'lost') return
  if (g.phase === 'finish') {
    g.eventTime += d
    g.v = max(0, g.v - 9 * d)
    g.roll += g.v * d
    g.x += g.v * d
    g.fly = approach(g.fly, 1, 3 * d)
    g.angle *= 0.88
    if (g.eventTime >= 2.15) {
      g.phase = 'win'
      emit('result')
    }
    return
  }
  if (g.phase === 'fall') {
    g.eventTime += d
    g.y -= d * 5
    g.angle -= d * 2
    if (g.eventTime > 0.84) {
      if (g.health <= 0) {
        g.phase = 'lost'
        emit('loss')
      } else {
        resetAt(g, g.rescue)
        message(g, '再试一次 · 按住滑翔', 1.35)
        emit('retry')
      }
    }
    return
  }
  g.clock += d
  for (const p of ['boost', 'shield', 'wind', 'chainTime', 'squash', 'buffer']) g[p] = max(0, g[p] - d)
  if (g.chainTime === 0) g.chain = 0
  if (key.press) g.buffer = 0.155
  key.press = false
  if (key.dash && g.energy >= 0.999 && !g.boost) {
    g.boost = 1.42
    g.energy = 0
    emit('dash')
  }
  key.dash = false
  if (!g.boost) g.energy = min(1, g.energy + d * 0.047)
  let target = g.boost
    ? map.speed * 1.62
    : key.brake
      ? map.speed * 0.48
      : key.gas
        ? map.speed * 1.25
        : map.speed
  if (!g.ground) target = max(map.speed * 0.91, target)
  g.v = approach(g.v, target, d * (g.boost ? 33 : g.ground ? 16 : 6))
  let lastX = g.x,
    lastY = g.y
  g.x += g.v * d
  const gap = map.hole(g.x)
  const slope = Math.atan2(map.height(g.x + 1.14) - map.height(g.x - 1.14), 2.28)
  const groundY = (map.height(g.x - 1.14) + map.height(g.x + 1.14)) * 0.5
  if (g.ground) g.coyote = 0.119
  else g.coyote = max(0, g.coyote - d)
  if (g.buffer > 0 && g.coyote > 0) {
    g.vy = 15.45
    g.ground = false
    g.coyote = 0
    g.buffer = 0
    g.air = 0
    emit('jump')
  }
  if (g.ground && gap && g.x > gap[0] + 0.65) {
    g.ground = false
    g.vy = 0
    g.air = 0
  }
  let glide = !g.ground && (g.wind > 0 || (key.jump && g.air > 0.24 && g.air < 1.79))
  if (!g.ground) {
    g.air += d
    g.vy -= 32 * d
    if (glide && g.vy < 0) g.vy = max(g.vy, -3.08)
    g.y += g.vy * d
    if (g.y <= groundY && g.vy <= 0 && (!gap || gap[1] - g.x < 0.86) && lastY > groundY - 0.51) {
      emit('land', g.vy)
      g.ground = true
      g.vy = g.wind = 0
      g.air = 0
      g.squash = 0.156
      glide = false
    }
  }
  if (g.ground) g.y = groundY
  g.roll += Math.hypot(g.x - lastX, g.ground ? g.y - lastY : 0)
  g.fly = approach(g.fly, glide ? 1 : 0, 5.4 * d)
  let pitch = g.ground ? slope : glide ? 0.062 : max(-0.305, min(0.347, g.vy * 0.026))
  g.angle = approach(g.angle, pitch, (g.ground ? 3.23 : 2.36) * d)
  if (g.y < -1.52) {
    g.phase = 'fall'
    g.eventTime = 0
    g.health--
    g.falls++
    g.rescue = max(g.checkpoint, gap ? gap[0] - 10.5 : lastX - 17)
    if (map.hole(g.rescue)) g.rescue = map.hole(g.rescue)[0] - 8
    emit('splash')
    return
  }
  if (map.storm && g.x > map.storm - 38 && g.sparks < 3) {
    while (g.x + 61 > map.storm + g.waves * 38) map.wave(g.waves++)
    if (g.x > map.storm && !g.enemySeen) {
      g.enemySeen = true
      message(g, '风暴章鱼 · 跳起收集 3 颗光珠', 3.5)
      emit('storm')
    }
    if (g.waves > 12 && map.items.length > 140)
      map.items.splice(
        0,
        map.items.findIndex((o) => o.x > g.x - 70 && o.wave !== undefined),
      )
  }
  for (const o of map.items) {
    if (o.used || o.x < g.x - 2.6 || o.x > g.x + 2.6) continue
    let dx = o.x - g.x,
      dy = objectY(map, o, g.time) - g.y
    switch (o.kind) {
      case 'fish':
      case 'star':
      case 'heart':
      case 'spark': {
        const magnet = g.boost ? 1.2 : 0
        if (
          abs(dx) > (o.kind === 'fish' ? 1.28 : 1.55) + magnet ||
          dy < -0.32 - magnet ||
          dy > (o.kind === 'fish' ? 3.35 : 3.81) + magnet
        )
          break
        o.used = true
        if (o.kind === 'fish') {
          g.fish++
          g.chain++
          g.chainTime = 1.34
          g.energy = min(1, g.energy + 0.095)
          g.points += 10 * min(5, 1 + Math.floor((g.chain - 1) / 6))
        } else if (o.kind === 'star') {
          g.starMask |= o.bit
          g.points += 250
          g.energy = 1
          message(g, '海星  ' + bits(g.starMask) + ' / 3', 1.18)
        } else if (o.kind === 'heart') {
          g.health = min(g.health + 1, 3)
          g.points += 50
        } else {
          g.sparks++
          g.points += 400
          message(g, '风暴光珠  ' + g.sparks + ' / 3', 1.4)
          if (g.sparks === 3) {
            g.goal = o.x + 19
            map.items.forEach((p) => {
              if (p.wave !== undefined && p.x > o.x + 5) p.used = true
            })
            message(g, '风暴平息啦！', 1.6)
            emit('calm')
          }
        }
        emit(o.kind, o)
        break
      }
      case 'pad':
        if (abs(dx) < 1.1 && g.ground) {
          o.used = true
          g.boost = 1.03
          emit('dash', o)
        }
        break
      case 'wind':
        if (dx < 0.65 && dx > -0.69) {
          o.used = true
          g.ground = false
          g.vy = max(14, 20.55 - 0.92 * g.y)
          g.v = max(map.speed, g.v)
          g.coyote = g.air = 0
          g.wind = 1.49
          g.buffer = 0
          emit('wind', o)
        }
        break
      case 'flag':
        if (dx <= 0) {
          o.used = true
          g.checkpoint = o.x
          message(g, '已到达存档旗', 1.3)
          emit('flag', o)
        }
        break
      case 'crab':
      case 'jelly': {
        if (abs(dx) > 1.56 || dy < -(o.kind === 'crab' ? 1.18 : 0.82) || dy > 3.8) break
        if (g.shield > 0 && !g.boost) break
        o.used = true
        if (g.boost > 0 || (!g.ground && g.vy < 0 && dy < -0.61)) {
          g.points += 100
          emit('pop', o)
          if (!g.boost) {
            g.vy = 10.25
            g.air = 0
          }
        } else {
          g.health--
          g.shield = 2.3
          g.v = map.speed * 0.67
          g.chain = 0
          emit('hurt', o)
          if (g.health < 1) {
            g.phase = 'lost'
            emit('loss')
            return
          }
        }
        break
      }
    }
  }
  if ((!map.storm || g.sparks >= 3) && g.x >= g.goal) {
    g.phase = 'finish'
    g.eventTime = 0
    g.boost = 0
    g.shield = 0
    g.tipTime = 0
    g.points += 500 + 100 * g.health
    g.vy = 0
    g.y = 0
    g.ground = true
    emit('finish')
  }
}
