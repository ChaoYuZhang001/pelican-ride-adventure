import {
  ball,
  pebble,
  box,
  group,
  bake,
  rod,
  ring,
  white,
  cream,
  navy,
  TAU,
  PI,
  sin,
  cos,
  sides,
  skin,
} from './geometry.js'
import { cottage, mailbox } from './seascape.js'
import { boxAt, whaleCentre, bridgeStart, switchAt } from './special.js'
import { rider } from './rider.js'
import { companion } from './companions.js'
const blue = 0x1664a8
export function whaleModel(parent) {
  const whale = group(parent),
    body = group(whale)
  skin(body, blue, [
    [-18, 1.71, 0, 0.13, 0.18],
    [-15, 0.39, 0, 0.72, 0.78],
    [-9, 0, 0, 2.34, 2.34],
    [-3, 0, 0, 3.71, 4.36],
    [4, 0.08, 0, 3.84, 4.31],
    [9, 0, 0, 3.17, 3.92],
    [11.63, -0.45, 0, 1.68, 2.52],
    [12.4, -0.57, 0, 0.05, 0.12],
  ])
  ball(body, 0xbee9ee, 2.4, -1.14, 0.02, 9.98, 2.86, 4.13)
  for (let s of sides) {
    ball(body, 0x0a4471, 7.41, 0.448, s * 3.701, 0.81, 0.91, 0.623)
    ball(body, white, 7.61, 0.61, s * 4.06, 0.54, 0.62, 0.37)
    ball(body, navy, 7.69, 0.57, s * 4.294, 0.391, 0.453, 0.181)
    ball(body, white, 7.83, 0.764, s * 4.434, 0.134)
    ball(body, 0xf28a92, 6.65, -0.201, s * 4.15, 0.51, 0.18, 0.075)
    for (let j = 0; j < 4; j++)
      ball(body, 0x539acf, -1 - j * 1.19, 1.47 + sin(j), s * (3.82 - j * 0.24), 0.36, 0.22, 0.21)
    ball(body, 0x10689b, -17.2, 2.1, s * 1.11, 2.61, 0.71, 1.27).rotation.z = s * 0.6
    const fin = ball(body, 0x3188bb, 1.3, -1.49, s * 4.14, 3.42, 0.567, 1.34)
    fin.rotation.z = 0.41
  }
  bake(body, true)
  return whale
}
function whaleRide(root) {
  const pod = group(root),
    whale = whaleModel(pod)
  whale.position.set(0, -3.4, -0.46)
  const house = group(pod, -3, 0.06, -4.45)
  cottage(house, 0xff432a)
  house.scale.setScalar(1.23)
  bake(house, true)
  mailbox(pod, boxAt - whaleCentre, 0.06, -1.72, 1.93)
  const flag = group(pod, 2.1, 6, 0.5)
  for (let j = 0; j < 12; j++)
    pebble(flag, 0xffdc3e, sin((j * PI) / 6) * 1.36, cos((j * PI) / 6) * 1.36, 0, 0.084)
  bake(flag)
  const letter = group(root)
  box(letter, 0xfff2ca, 0, 0, 0, 1.19, 0.791, 0.177, 0.054)
  for (let s of sides) rod(letter, 0x97293b, [0, -0.14, 0.106], [0.56 * s, 0.36, 0.106], 0.032)
  box(letter, 0xff3e1c, 0, -0.076, 0.107, 0.224, 0.224, 0.06).rotation.z = 0.75
  bake(letter, true)
  const jets = Array.from({ length: 34 }, (_, i) =>
    pebble(root, [0x2ad5fb, 0xd6fbff, 0x94efff][i % 3], 0, 0, 0, 0.215, 0.52, 0.226),
  )
  const pad = group(pod)
  for (let i = 0; i < 39; i++) box(pad, 0xb95a27, 160.5 + i - whaleCentre, -0.092, 0, 0.97, 0.18, 4.4)
  box(pad, 0xa35425, -3, -0.1, -4.15, 7.54, 0.26, 4.3)
  bake(pad)
  return (g, t) => {
    pod.position.x = whaleCentre - g.x
    pod.visible = Math.abs(pod.position.x) < 57
    whale.scale.y = 0.66
    whale.position.y = -2.79 + 0.11 * sin(2 * t)
    flag.rotation.z = t
    flag.visible = !g.delivered
    letter.visible = !!g.letter && !g.delivered
    if (letter.visible) {
      const q = Math.min(1, (g.ticks - g.letter.start) / g.letter.flight)
      letter.position.set(
        g.letter.x + (boxAt - g.letter.x) * q - g.x,
        g.letter.y * (1 - q) + q * 3.08 + sin(q * PI) * 2.71,
        0.6 - 2.14 * q,
      )
      letter.rotation.z = 0.29 - 0.81 * q
    }
    jets.forEach((o, i) => {
      o.visible = g.delivered && g.x < boxAt + 46
      const a = (t * 1.24 + i * 0.132) % 1
      o.position.set(boxAt + 9 - g.x + sin(i) * a * 1.74, a * 10.75 - 1, cos(i * 4) * 0.74 - 0.55)
    })
  }
}
function bridgeRide(root, type) {
  const lever = group(root),
    gate = group(root)
  box(lever, 0x043b56, 0, 0.125, 0, 3.25, 0.22, 3.4)
  box(lever, 0xffcc2a, 0, 0.28, 0, 2.82, 0.14, 3.13)
  for (let i = 0; i < 23; i++) {
    box(gate, 0xd78b47, i + 0.5, -0.15, 0, 0.94, 0.29, 5)
    if (i % 3 === 0) rod(gate, navy, [i, 0, -2.34], [i, 1.19, -2.34], 0.088)
  }
  rod(gate, cream, [0, 1, -2.34], [23, 1, -2.34], 0.061)
  bake(gate, true)
  const shadow = type === 'bridge' ? rider(root) : null
  let road
  if (shadow) {
    road = group(root)
    for (let j = 0; j < 48; j++)
      box(road, j % 2 ? 0x206a94 : 0x2575a1, j * 4 - 12, 1.63, -4.71, 4, 0.254, 3.45)
    bake(road, true)
    shadow.setColor(0x0084c6)
  }
  return (g, t) => {
    lever.position.set(
      switchAt - g.x,
      (type === 'bridge' ? 1.76 : 0) - 0.31,
      type === 'bridge' ? -4.71 : 0,
    )
    gate.visible = type === 'bridge'
    gate.position.x = bridgeStart - g.x
    gate.rotation.z = g.map.open ? 0 : (1 - (g.bridge || 0)) * 1.12
    if (shadow && g.shadow) {
      road.position.x = -g.x
      lever.position.y -= g.gate ? 0.035 : 0
      const [x, y, roll, a, fly] = g.shadow
      shadow.rig.position.set(x - g.x, y + 1.76, -4.71)
      shadow.rig.rotation.z = a
      shadow.update(t, roll, fly)
    }
  }
}
export function taleScene(root, type) {
  if (type === 'whale') return whaleRide(root)
  if (type === 'tandem') {
    const tandem = group(root),
      seat = group(tandem, -2.51, 1.89, 0),
      pal = companion(seat, 2)
    box(seat, 0xe33124, 0, -0.115, 0, 1.12, 0.19, 0.78, 0.089)
    pal.g.scale.setScalar(1.33)
    const frame = group(tandem),
      axle = [-2.17, 0.93, 0]
    rod(frame, 0xdc321e, [-2.55, 1.75, 0], axle, 0.075)
    rod(frame, navy, [-2.53, 1.66, 0], [-2.53, 1.86, 0], 0.082)
    rod(frame, 0xd83222, [-2.54, 1.64, 0], [-0.41, 1.64, 0], 0.054)
    rod(frame, navy, [-1.63, 1.64, 0], [-1.7, 2.31, 0], 0.042)
    rod(frame, navy, [-1.7, 2.31, -0.46], [-1.7, 2.31, 0.46], 0.057)
    const feet = []
    for (let s of sides) {
      rod(frame, 0xd83222, [-2.17, 0.93, 0.14 * s], [-1.14, 0.71, 0.14 * s], 0.045)
      rod(frame, navy, [-2.56, 1.7, 0.14 * s], [-1.14, 0.71, 0.14 * s], 0.032)
      rod(frame, navy, [-2.17, 0.93 + 0.217 * s, -0.26], [-0.09, 0.73 + 0.217 * s, -0.26], 0.017)
      const hinge = group(tandem, -2.17, 0.93, s * 0.356)
      rod(hinge, navy, [0, 0, 0], [0.243, 0, 0], 0.039)
      const foot = group(hinge, 0.243, 0, 0)
      box(foot, navy, 0, 0, 0, 0.32, 0.09, 0.215)
      ball(foot, 0x84bcce, -0.034, 0.081, 0, 0.186, 0.087, 0.133)
      const fin = rod(tandem, 0x8cc5d8, [0, 0, 0], [0, 1, 0], 0.113, 0.072)
      feet.push({ hinge, foot, s, fin })
    }
    ring(frame, navy, -2.17, 0.93, -0.26, 0.217, 0.047)
    bake(frame, true)
    return (g, t, pose) => {
      const a = g.roll / 1.42 + 0.12
      tandem.position.set(pose.x, pose.y, 0)
      tandem.rotation.z = pose.angle
      tandem.scale.y = pose.scale
      tandem.visible = g.shield <= 0 || sin(g.time * 29) > 0
      pal.move(g.time, g.jet ? 1 : 0)
      for (let { hinge, foot, s, fin } of feet) {
        const angle = -a + (s < 0 ? PI : 0)
        hinge.rotation.z = angle
        foot.rotation.z = -angle
        const x = -2.17 + 0.243 * cos(angle),
          y = 1.02 + 0.243 * sin(angle)
        fin.position.set((x - 2.36) * 0.5, (y + 1.99) * 0.5, s * 0.356)
        fin.rotation.z = Math.atan2(x + 2.36, 1.99 - y)
        fin.scale.y = Math.hypot(x + 2.36, 1.99 - y)
      }
    }
  }
  return bridgeRide(root, type)
}
