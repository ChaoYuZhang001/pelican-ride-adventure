import {
  T,
  group,
  rod,
  mesh,
  pebble,
  ball,
  ring,
  box,
  rand,
  sin,
  cos,
  sides,
  PI,
  TAU,
  bake,
  navy,
  white,
  V,
  randomSeed,
} from './geometry.js'
import { rider } from './rider.js'
import { guard, makeObject } from './actors.js'
import { companion } from './companions.js'
import { colors, separate } from './court.js'
import { tree, sailBoat, release, beacon } from './seascape.js'
const cream = 0xfff3c6,
  teal = 0x038bac,
  sea = 0x16b7d4
function lines(p, k) {
  box(p, 0xeb9540, 0, -0.75, 0, 28.5, 1.29, 17.5, 0.62)
  box(p, 0xffdc8a, 0, -0.39, 0, 28.55, 0.74, 17.52, 0.36)
  for (let i = 0; i < 12; i++)
    box(
      p,
      i % 2 ? (k === 1 ? 0x45ca88 : 0xffd37a) : k === 1 ? 0x52d091 : 0xffdd85,
      i * 2.11 - 11.605,
      0,
      0,
      2.112,
      0.048,
      13.94,
    )
  for (const j of sides) {
    const c = colors[(j + 1) / 2]
    box(p, white, j * 12.42, 0.043, 0, 0.127, 0.058, 13.82)
    box(p, white, 0, 0.043, j * 6.86, 24.94, 0.057, 0.13)
    if (k === 1) {
      box(p, cream, j * 9.71, 0.053, 0, 0.124, 0.05, 7.2)
      for (let sign of sides) {
        box(p, cream, j * 11.09, 0.053, sign * 3.51, 2.82, 0.05, 0.11)
        rod(p, c, [j * 12.52, 0, sign * 2.79], [j * 12.52, 2.13, sign * 2.79], 0.125)
        for (let q = 1; q < 5; q++) box(p, cream, 13.02 * j, q * 0.413, sign * 2.79, 1.15, 0.044, 0.038)
      }
      rod(p, c, [j * 12.52, 2.13, -2.79], [j * 12.52, 2.13, 2.79], 0.125)
      for (let n = 0; n < 17; n++) {
        const z = (n - 8) * 0.345
        rod(p, white, [j * 13.64, 0, z], [j * 13.42, 1.8, z], 0.024)
        rod(p, white, [j * 13.42, 1.8, z], [j * 12.52, 2.13, z], 0.024)
      }
      for (let n = 1; n < 6; n++)
        box(p, white, (13.64 - 0.04 * n) * j, n * 0.309, 0, 0.046, 0.042, 5.57)
    }
    for (let t = -8; t <= 8; t++)
      box(p, t % 2 === 0 ? teal : cream, t * 1.54, 0.21, j * 7.22, 1.47, 0.41, 0.36, 0.09)
    for (let t = -4; t <= 4; t++)
      if (k !== 1 || Math.abs(t) > 1)
        box(p, t % 2 === 0 ? c : white, j * 12.89, 0.25, t * 1.572, 0.532, 0.64, 1.46, 0.17)
  }
  if (k === 1) box(p, cream, 0, 0.047, 0, 0.124, 0.052, 13.75)
  ring(p, white, 0, 0.06, 0, 2.85, 0.065).rotation.x = PI * 0.5
  rod(p, white, [0, 0.042, 0], [0, 0.071, 0], 0.19)
}
function resort(p, k) {
  box(p, sea, 0, -1.56, 0, 320, 0.4, 320)
  for (let i = 0; i < 394; i++)
    pebble(
      p,
      i % 4 ? 0x45d5de : 0xbffdf6,
      rand(-47, 47),
      -1.343,
      rand(-46, 48),
      rand(0.33, 2.28),
      0.052,
      rand(0.055, 0.27),
    )
  for (const j of sides) {
    for (const v of sides) {
      pebble(p, 0xffd37b, j * 17.8, -1.14, v * 7, 3.8, 1.31, 3.27)
      tree(p, j * 17.8, -0.12, v * 7, 1.65, true)
      tree(p, j * 19.3, -0.29, v * 7 + 1.7, 0.91, true)
      for (let a = 0; a < 9; a++)
        pebble(
          p,
          a % 2 ? 0x19985c : 0x89cf57,
          j * 17.8 + rand(-1.6, 1.6),
          0,
          v * 7 + rand(-1.8, 1.8),
          0.65,
          0.77,
          0.69,
        )
      for (let h = 0; h < 4; h++)
        rod(
          p,
          h % 2 ? white : 0xd55824,
          [j * 13.25, 0.59 * h, v * 7.36],
          [j * 13.25, 0.59 * (h + 1), v * 7.36],
          0.14,
        )
      box(p, colors[(j + 1) / 2], j * 13.79, 2.02, v * 7.36, 1.06, 0.7, 0.078)
    }
  }
  for (let i = 0; i < 3; i++) {
    const h = group(p, (i - 1) * 9, 0, -9.2)
    box(h, 0xe08141, 0, 0, 0, 8.77, 1.66, 2.66, 0.2)
    box(h, i === 1 ? teal : 0xf64839, 0, 0.84, 0, 8.76, 0.5, 2.77, 0.24)
    for (let j = 0; j < 7; j++) {
      const g = group(h, (j - 3) * 1.21, 1.1, rand(-0.47, 0.5))
      const o = companion(g, 1 + ((i + j) % 3))
      o.g.rotation.y = -PI * 0.5 + rand(-0.55, 0.55)
    }
  }
  for (let a of sides) rod(p, navy, [12 * a, 0.7, -10], [12 * a, 4.7, -10], 0.08)
  for (let j = 0; j < 29; j++) {
    const t = j / 28,
      x = -12 + t * 24,
      y = 4.69 - 1.93 * sin(t * PI)
    rod(p, navy, [x, y, -10], [x + 0.87, 4.69 - 1.93 * sin((t + 1 / 28) * PI), -10], 0.023)
    rod(p, colors[j % 4], [x, y - 0.84, -10], [x, y, -10], 0.001, 0.39, 4)
  }
  const lighthouse = group(p, 8, -1.49, -23)
  beacon(lighthouse)
  for (let x of [-25, -8, 22]) sailBoat(group(p, x, -0.88, -19), 1.6)
}
export function stadium(render, k) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(39, 1, 0.15, 235)
  randomSeed(8802)
  scene.fog = new T.Fog(0x9be5ff, 44, 143)
  scene.background = new T.Color(0x84deff)
  const light = new T.DirectionalLight(0xffefd2, 2.45)
  light.position.set(8, 21, 11)
  light.castShadow = true
  Object.assign(light.shadow.camera, {
    left: -18,
    right: 18,
    top: 18,
    bottom: -18,
    near: 0.25,
    far: 67,
  })
  light.shadow.mapSize.setScalar(1024)
  light.shadow.normalBias = 0.02
  light.shadow.bias = -0.0003
  scene.add(new T.HemisphereLight(0xfffffa, 0xffdbb8, 1.69), light)
  const floor = group(scene),
    decor = group(scene)
  lines(floor, k)
  bake(floor)
  resort(decor, k)
  bake(decor, true)
  const team = colors.map((v, i) => {
    const base = group(scene),
      o = rider(base),
      color = k === 1 ? colors[i % 2] : v
    o.setColor(color)
    o.rig.scale.setScalar(0.54)
    const disk = ring(scene, color, 0, 0.11, 0, 1.077, 0.115, 34)
    disk.rotation.x = PI / 2
    const spray = Array.from({ length: k === 2 ? 6 : 0 }, () => ball(scene, 0x03d3ff, 0, 0, 0, 0.164))
    const hat = group(scene)
    rod(hat, color, [0, 0, 0], [0, 0.47, 0], 0.015, 0.25, 6)
    return { o, base, disk, spray, hat }
  })
  const targets = []
  if (!k)
    for (let j = 0; j < 12; j++) {
      const fish = makeObject('fish')
      scene.add(fish)
      const mark = ring(scene, j % 5 ? 0xf17420 : 0xfa5a26, 0, 0.118, 0, j % 5 ? 0.41 : 0.63, 0.054, 25)
      mark.rotation.x = PI / 2
      targets.push({ fish, mark })
    }
  const football = group(scene)
  if (k === 1) {
    ball(football, white, 0, 0, 0, 0.605)
    for (let s of sides)
      for (let j = 0; j < 3; j++) {
        const a = V()
        a.setComponent(j, s * 0.566)
        pebble(football, navy, a.x, a.y, a.z, 0.223).scale.multiplyScalar(0.87)
      }
    bake(football, true)
  }
  const enemy = group(scene)
  const boss = k === 2 ? guard(enemy, 'crabKing') : null
  const warning = ring(scene, 0xff311b, 0, 0.14, 0, 5.8, 0.108, 64)
  warning.rotation.x = PI / 2
  warning.visible = false
  const disc = mesh(
    scene,
    new T.CircleGeometry(5.8, 64),
    new T.MeshBasicMaterial({ color: 0xff4e36, transparent: true, opacity: 0.28, depthWrite: false }),
  )
  disc.rotation.x = -PI / 2
  disc.visible = false
  function draw(s, dt, me = 0, custom = null) {
    const t = s.tick / 60,
      aspect = innerWidth / innerHeight
    cam.aspect = aspect
    cam.updateProjectionMatrix()
    const touch = document.body.classList.contains('touch')
    const dist = Math.max(touch && aspect > 1.55 ? 34.8 : 29.8, 43.8 / aspect + 3.9)
    cam.position.set(0, dist * 0.73, dist * 0.68)
    cam.lookAt(0, 0.1, touch && aspect > 1.55 ? 1.55 : 0)
    if (custom) {
      cam.position.fromArray(custom.from)
      cam.lookAt(...custom.to)
    }
    cam.updateMatrixWorld()
    const q = s.boss
    const lift = 1 - Math.exp(-dt * 22)
    const poses = s.players.map((p) => {
      const { base } = team[p.i]
      const snap = !dt || !base.userData.drawn || Math.abs(p.x - base.position.x) > 4
      return {
        ...p,
        x: snap ? p.x : base.position.x + (p.x - base.position.x) * lift,
        z: snap ? p.z : base.position.z + (p.z - base.position.z) * lift,
      }
    })
    const ballPose = { ...s.ball }
    separate(poses, k, q, ballPose)
    for (const p of poses) {
      const { o, base, disk, spray, hat } = team[p.i]
      if (!dt || !base.userData.drawn || (s.ball.goal === 0 && Math.abs(p.x - base.position.x) > 5)) {
        base.position.set(p.x, 0.036, p.z)
        base.rotation.y = p.h
        base.userData.drawn = true
      } else {
        base.position.x = p.x
        base.position.z = p.z
        base.rotation.y += Math.atan2(sin(p.h - base.rotation.y), cos(p.h - base.rotation.y)) * lift
      }
      disk.position.set(base.position.x, 0.136, base.position.z)
      disk.scale.setScalar(p.burst ? 1.26 : p.i === me ? 1.07 : 0.93)
      hat.visible = p.i === me && !custom
      hat.position.set(base.position.x, 2.83 + sin(t * 6) * 0.09, base.position.z)
      o.update(t, p.roll, p.burst ? 0.64 : 0, 0)
      o.rig.rotation.z = p.stun ? 0.16 * sin(23 * t) : 0
      base.position.y = 0.05 + 0.62 * Math.abs(sin(o.rig.rotation.z))
      spray.forEach((drop, i) => {
        drop.visible = !!p.fire
        if (p.fire) {
          const a = (i + 1) / 7
          drop.position.set(p.x * (1 - a) + q.x * a, 1.8 + 0.7 * sin(a * PI), p.z * (1 - a) + q.z * a)
          drop.scale.setScalar(0.148 + 0.08 * sin(26 * t + i))
        }
      })
    }
    targets.forEach(({ fish, mark }, i) => {
      const f = s.fish[i]
      fish.visible = mark.visible = !f.t
      fish.position.set(f.x, 0.79 + 0.125 * sin(4 * t + i), f.z)
      fish.rotation.set(-0.47, 0.49 * sin(3 * t + i), 0.13 * sin(t + i))
      fish.scale.setScalar(f.value > 1 ? 1.23 : 0.87)
      mark.position.set(f.x, 0.095, f.z)
    })
    if (k === 1) {
      football.position.set(ballPose.x, 0.68 + Math.abs(sin(14 * t)) * 0.012 * s.ball.cool, ballPose.z)
      football.rotation.set(s.ball.z * 1.4, 0, -s.ball.x * 1.4)
    }
    if (boss) {
      boss({ enemySeen: true, bossHits: 0, stun: q.flash * 0.044 }, t)
      const king = enemy.children[0]
      king.scale.setScalar(0.61)
      king.position.set(q.x, 1.58 + 0.14 * sin(t * 7), q.z)
      king.rotation.x = -0.39
      king.rotation.y = 0.17 * sin(t * 3)
      warning.visible = disc.visible = q.radius > 0 && q.pulse < 248
      disc.material.opacity = q.pulse > 225 ? 0.54 : 0.25
      disc.position.set(q.x, 0.104, q.z)
      warning.position.set(q.x, 0.138, q.z)
      disc.scale.setScalar(q.radius / 5.8)
    }
    render.render(scene, cam)
  }
  return {
    draw,
    cam,
    dispose() {
      light.shadow.dispose()
      release(scene)
    },
  }
}
