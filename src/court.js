import { tr, localized } from './i18n.js'
// Shared 60 Hz simulation. A missing controller is replaced by a local bot.
export const partyNames = localized(() => [tr('金鱼争夺战'), tr('海滩足球'), tr('守护灯塔')])
export const partyRules = localized(() => [
  tr('抢到小鱼得 1 分，金鱼得 3 分。按住技能冲刺，碰到对手可以把它撞开。'),
  tr('红队攻右门，蓝队攻左门。靠近球时按技能向对方球门射门，没球时可冲刺。'),
  tr('四人合力挡住巨蟹！靠近后按住技能自动喷水。红圈亮起时迅速离开，避免被击晕。'),
])
export const skillNames = localized(() => [tr('冲刺'), tr('射门'), tr('喷水')])
export const colors = [0xe94031, 0x1673ed, 0xff9b05, 0x7536cf]
export const botNames = localized(() => [tr('泡芙'), tr('小北'), tr('珊瑚'), tr('咸鱼')])
const limit = (a, b) => Math.max(-b, Math.min(b, a))
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const riderRadius = 1.39
const touchBall = 1.8
// Solve contacts together so one impact cannot push another pair through the rail.
// Apply the same constraints to interpolated frames on the client.
export function separate(players, kind, q, b = null) {
  let gap = 0
  for (let pass = 0; pass < 26; pass++) {
    gap = 0
    for (let i = 0; i < players.length; i++) {
      const p = players[i]
      for (let j = i + 1; j < players.length; j++) {
        const other = players[j],
          x = p.x - other.x,
          z = p.z - other.z,
          d = Math.hypot(x, z),
          over = 2 * riderRadius - d
        if (over <= 0) continue
        const nx = d ? x / d : i % 2 ? 1 : -1,
          nz = d ? z / d : 0
        const f = 0.501 * over
        p.x += nx * f
        p.z += nz * f
        other.x -= nx * f
        other.z -= nz * f
        gap = Math.max(gap, over)
      }
    }
    for (const p of players) {
      if (kind === 2) {
        const x = p.x - q.x,
          z = p.z - q.z
        const l = Math.hypot(x / 4.59, z / 3.39)
        if (l < 1) {
          const a = Math.atan2(z / 3.39, x / 4.59)
          p.x = q.x + 4.59 * Math.cos(a)
          p.z = q.z + 3.39 * Math.sin(a)
          gap = Math.max(gap, 1 - l)
        }
      }
      if (kind === 1 && b && !b.goal) {
        const x = p.x - b.x,
          z = p.z - b.z,
          d = Math.hypot(x, z)
        if (d < touchBall) {
          const sign = p.i % 2 ? 1 : -1
          const ax = d ? x / d : sign,
            az = d ? z / d : 0
          const push = touchBall - d
          p.x += ax * push * 0.64
          p.z += az * push * 0.64
          b.x = limit(b.x - ax * push * 0.36, 12.24)
          b.z = limit(b.z - az * push * 0.36, 6.61)
          gap = Math.max(gap, push)
        }
      }
      const oldX = p.x,
        oldZ = p.z
      p.x = limit(p.x, 11.03)
      p.z = limit(p.z, 5.61)
      gap = Math.max(gap, Math.abs(p.x - oldX), Math.abs(p.z - oldZ))
    }
    if (gap < 0.00025) break
  }
}
const newBall = () => ({ x: 0, z: 0, u: 0, v: 0, cool: 0, goal: 0, who: -1 })
function spawn(s, i) {
  const n = (s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0)
  const j = (s.seed = (Math.imul(1664525, n) + 1013904223) >>> 0)
  return {
    x: (n / 4294967296) * 22 - 11,
    z: (j / 4294967296) * 12.4 - 6.2,
    value: i % 5 === 0 ? 3 : 1,
    t: 0,
  }
}
function kickoff(s) {
  for (let p of s.players) {
    p.x = p.i % 2 ? 6 : -6
    p.z = p.i < 2 ? -3 : 3
    p.h = p.i % 2 ? Math.PI : 0
    p.u = p.v = p.burst = p.stun = 0
  }
}
export function makeParty(kind, seed = 5687) {
  const s = {
    kind,
    seed,
    tick: 0,
    end: [35, 48, 42][kind] * 60,
    done: false,
    score: [0, 0],
    players: colors.map((_, i) => ({ i, cool: 0, roll: 0, points: 0, fire: 0 })),
    fish: [],
    ball: newBall(),
    boss: { x: 0, z: 0, pulse: 0, radius: 0, hp: 92, max: 92, flash: 0 },
  }
  kickoff(s)
  if (!kind) for (let i = 0; i < 12; i++) s.fish.push(spawn(s, i))
  return s
}
export function assist(s, p) {
  const i = p.i,
    team = i % 2 ? -1 : 1
  let x,
    z,
    act = false
  if (!s.kind) {
    let min = Infinity
    for (const f of s.fish) {
      if (f.t) continue
      const d = distance(p, f) / Math.sqrt(f.value)
      if (d < min) {
        x = f.x
        z = f.z
        min = d
      }
    }
    if (!Number.isFinite(min)) return 0
    act = min > 4.5 && (s.tick + 31 * i) % 105 < 18
  } else if (s.kind === 1) {
    const b = s.ball,
      lead = distance(p, b)
    x = b.x - 0.64 * team + limit(0.16 * b.u, 1.8)
    z = b.z + limit(b.v * 0.15, 1.65)
    if (i >= 2 && b.x * team > -1.9 && lead > 2.6) {
      x = -6.8 * team + b.x * 0.34
      z = b.z * 0.59
    }
    act = lead < 2.36 && ((b.x - p.x) * team > -0.06 || b.x * team < -10.4)
  } else {
    const q = s.boss,
      a = i * 1.57 + 0.24 * Math.sin((s.tick + i * 52) * 0.027)
    const fleeing = q.pulse > 172 && q.pulse < 246
    x = q.x + Math.cos(a) * (fleeing ? 7 : 4.1)
    z = q.z + Math.sin(a) * (fleeing ? 7 : 4.1)
    act = (s.tick + 14 * i) % 87 < 7
  }
  const dx = x - p.x,
    dz = z - p.z,
    t = 0.21
  return (dx < -t ? 1 : dx > t ? 2 : 0) | (dz < -t ? 4 : dz > t ? 8 : 0) | (act ? 16 : 0)
}
export function advanceParty(s, inputs = []) {
  if (s.done) return
  const k = s.kind,
    b = s.ball,
    q = s.boss
  s.tick++
  if (k === 1 && b.goal) {
    if (!--b.goal) {
      kickoff(s)
      s.ball = newBall()
    }
    s.done = s.tick >= s.end
    return
  }
  if (k === 2) {
    q.x = 4.15 * Math.sin(s.tick * 0.012)
    q.z = 1.78 * Math.sin(s.tick * 0.017)
    q.pulse = s.tick % 264
    q.radius = q.pulse < 170 ? 0 : Math.min(5.8, (q.pulse - 170) * 0.115)
    q.flash = Math.max(0, q.flash - 1)
  }
  for (const p of s.players) {
    const bot = inputs[p.i] == null
    const m = bot ? assist(s, p) : inputs[p.i]
    const x = (m & 2 ? 1 : 0) - (m & 1),
      z = (m & 8 ? 1 : 0) - (m & 4 ? 1 : 0),
      d = Math.hypot(x, z) || 1
    p.cool = Math.max(0, p.cool - 1)
    p.stun = Math.max(0, p.stun - 1)
    p.fire = Math.max(0, p.fire - 1)
    p.burst = Math.max(0, p.burst - 1)
    if (!p.stun && !p.burst && (x || z)) p.h = Math.atan2(-z, x)
    if (!p.stun && !p.cool && m & 16) {
      if (k === 2) {
        if (distance(p, q) < 7.6) {
          p.cool = 45
          p.fire = 13
          p.h = Math.atan2(p.z - q.z, q.x - p.x)
          if (q.hp > 0) {
            q.hp--
            p.points++
            q.flash = 8
          }
        }
      } else if (k === 1 && distance(b, p) < 2.6 && !b.cool) {
        const side = p.i % 2 ? -1 : 1
        b.u = side * 18.4
        b.v = limit(((z * 1.95 - b.z) * 18.4) / Math.max(3, 12.6 - b.x * side), 13)
        b.cool = 13
        b.who = p.i
        p.fire = 12
        p.cool = 34
      } else if (!bot || k === 0) {
        p.burst = 14
        p.cool = 87
      }
    }
    const speed = bot ? 5.15 : 7.9
    if (p.burst) {
      p.u = 16 * Math.cos(p.h)
      p.v = -16 * Math.sin(p.h)
    } else if (!p.stun) {
      p.u += ((x * speed) / d - p.u) * 0.23
      p.v += ((z * speed) / d - p.v) * 0.23
    } else {
      p.u *= 0.93
      p.v *= 0.93
    }
    p.x += p.u / 60
    p.z += p.v / 60
    p.roll += Math.hypot(p.u, p.v) / 21.24
    if (!k)
      for (let f of s.fish) {
        if (!f.t && distance(f, p) < 1.6) {
          p.points += f.value
          f.t = 72
          p.fire = 10
        }
      }
    if (k === 2) {
      const dist = distance(p, q) || 0.001
      if (q.pulse === 231 && dist < 5.8) {
        p.stun = 60
        p.u = ((p.x - q.x) / dist) * 22
        p.v = ((p.z - q.z) / dist) * 22
      }
      if (p.fire) p.h = Math.atan2(p.z - q.z, q.x - p.x)
    }
  }
  for (let a of s.players) {
    for (let b of s.players) {
      if (a.i >= b.i) continue
      const d = distance(a, b) || 0.01
      if (d > 2 * riderRadius) continue
      const dx = (a.x - b.x) / d,
        dz = (a.z - b.z) / d
      if (a.burst && !b.burst && !b.stun) {
        b.stun = 16
        b.u = -dx * 14
        b.v = -dz * 14
      }
      if (b.burst && !a.burst && !a.stun) {
        a.stun = 16
        a.u = dx * 14
        a.v = dz * 14
      }
    }
  }
  separate(s.players, k, q)
  if (!k)
    s.fish.forEach((f, i) => {
      if (f.t && !--f.t) s.fish[i] = spawn(s, i)
    })
  if (k === 1) {
    b.cool = Math.max(0, b.cool - 1)
    for (let p of s.players) {
      const d = distance(b, p) || 0.001
      if (!b.cool && d < touchBall + 0.05) {
        b.u = ((b.x - p.x) / d) * 5.2 + p.u * 0.81
        b.v = ((b.z - p.z) / d) * 5.2 + p.v * 0.81
        b.who = p.i
        b.cool = 5
      }
    }
    b.u *= 0.991
    b.v *= 0.991
    b.x += b.u / 60
    b.z += b.v / 60
    if (Math.abs(b.z) > 6.47) {
      b.v *= -0.88
      b.z = limit(b.z, 6.47)
    }
    separate(s.players, k, q, b)
    if (Math.abs(b.x) > 12.22) {
      if (Math.abs(b.z) < 2.19) {
        const team = b.x > 0 ? 0 : 1
        s.score[team]++
        b.goal = 76
        if (b.who >= 0 && b.who % 2 === team) s.players[b.who].points++
      } else {
        b.x = limit(b.x, 11.88)
        b.u *= -0.85
      }
    }
  }
  s.done = s.tick >= s.end || q.hp === 0
}
export function verdict(s, i) {
  if (s.kind === 2) return s.boss.hp ? 'lose' : 'win'
  if (s.kind === 1)
    return s.score[0] === s.score[1] ? 'draw' : s.score[i % 2] > s.score[1 - (i % 2)] ? 'win' : 'lose'
  const top = Math.max(...s.players.map((p) => p.points))
  return s.players[i].points === top
    ? s.players.filter((p) => p.points === top).length > 1
      ? 'draw'
      : 'win'
    : 'lose'
}
