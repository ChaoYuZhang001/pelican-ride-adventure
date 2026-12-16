import {
  T,
  $,
  PI,
  TAU,
  sin,
  cos,
  abs,
  sqrt,
  atan2,
  V,
  up,
  sides,
  clamp,
  mod,
  rand,
  pick,
  mat,
  material,
  place,
  group,
  mesh,
  sphere,
  low,
  cube,
  cyl,
  ball,
  pebble,
  box,
  align,
  rod,
  disc,
  ring,
  tube,
  skin,
  bake,
  snow,
  white,
  slate,
  navy,
  ink,
  chrome,
  brass,
  rubber,
  red,
  wine,
  leather,
  amber,
  gold,
  cream,
  randomSeed,
} from './geometry.js'
import { objectY } from './physics.js'

const lemon = mat(0xffbe00, 0.26, 0.13, { emissive: 0xfa7d00, emissiveIntensity: 0.31 })
const coral = mat(0xff432c, 0.41, 0.08)
const pearl = mat(0xffffb7, 0.21, 0, { emissive: 0xffc023, emissiveIntensity: 0.71 })
const aqua = mat(0x32fffe, 0.23, 0.1, { emissive: 0x01aee6, emissiveIntensity: 0.6 })
function eyes(p, x, y, z, w, r) {
  for (let s of sides) {
    pebble(p, white, x + s * w, y, z, r, r * 1.19, r)
    pebble(p, ink, x + s * w, y, z + r * 0.821, r * 0.63, r * 0.84, r * 0.47)
    pebble(p, white, x + s * w + 0.02, y + r * 0.29, z + r * 1.22, r * 0.2)
  }
}
function badge(g, type) {
  let shape = new T.Shape()
  if (type === 'star') {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.436 : 0.921,
        a = (TAU * i) / 10
      shape[i ? 'lineTo' : 'moveTo'](r * sin(a), r * cos(a))
    }
  } else {
    shape.moveTo(0, -0.65)
    shape.bezierCurveTo(-1.25, 0.067, -0.47, 0.97, 0, 0.391)
    shape.bezierCurveTo(0.47, 0.97, 1.25, 0.067, 0, -0.65)
  }
  shape.closePath()
  mesh(
    g,
    new T.ExtrudeGeometry(shape, {
      depth: 0.163,
      bevelThickness: 0.094,
      bevelSize: 0.088,
      bevelSegments: 3,
    }),
    type === 'star' ? lemon : coral,
  )
  if (type === 'star') {
    for (let s of sides) ball(g, navy, s * 0.157, 0.046, 0.249, 0.049, 0.119, 0.051)
    tube(
      g,
      0x8f340e,
      [
        [-0.079, -0.101, 0.256],
        [0, -0.151, 0.261],
        [0.079, -0.101, 0.256],
      ],
      0.024,
      8,
    )
    for (let s of sides) pebble(g, coral, s * 0.293, -0.062, 0.252, 0.055, 0.035, 0.033)
    ring(g, pearl, 0, 0, 0, 1.12, 0.037, 54)
  } else ball(g, white, -0.354, 0.28, 0.245, 0.119, 0.078, 0.043).rotation.z = 0.71
}
function makeObject(kind) {
  const g = new T.Group()
  switch (kind) {
    case 'fish':
      ball(g, lemon, 0.053, 0, 0, 0.443, 0.284, 0.191, low)
      for (let s of sides)
        pebble(g, amber, -0.377, 0.071 * s, 0, 0.198, 0.088, 0.081).rotation.z = -0.58 * s
      for (let s of sides) {
        pebble(g, ink, 0.259, 0.043, 0.141 * s, 0.058)
        pebble(g, cream, -0.036, 0.139, 0.143 * s, 0.125, 0.044, 0.046)
      }
      ring(g, 0xef9e05, 0, 0, 0, 0.606, 0.033, 28)
      ring(g, pearl, 0, 0.01, 0, 0.589, 0.024, 24, 2.566)
      break
    case 'star':
    case 'heart':
      badge(g, kind)
      break
    case 'spark':
      ball(g, aqua, 0, 0, 0, 0.751)
      ball(g, pearl, -0.235, 0.283, 0.535, 0.217)
      ring(g, pearl, 0, 0, 0, 0.987, 0.066)
      ring(g, lemon, 0, 0, 0, 1.077, 0.042)
      break
    case 'crab':
      for (let s of sides) {
        for (let i = 0; i < 3; i++) {
          tube(
            g,
            0x941b29,
            [
              [s * 0.429, 0.456, 0.286 - i * 0.278],
              [s * (0.89 + i * 0.075), 0.335, 0.343 - i * 0.314],
              [s * (1.03 + i * 0.029), 0.039, 0.43 - i * 0.39],
            ],
            0.083,
            7,
          )
        }
        rod(g, coral, [0.65 * s, 0.467, 0], [1.227 * s, 0.924, 0], 0.157, 0.114)
        ball(g, coral, s * 1.25, 1.037, 0.017, 0.38, 0.275, 0.284)
        for (let j of sides)
          pebble(g, coral, s * (1.24 + j * 0.195), 1.214, 0.025, 0.139, 0.262, 0.165).rotation.z =
            j * 0.162
        rod(g, 0xae2616, [0.303 * s, 0.818, 0.045], [0.303 * s, 1.156, 0.079], 0.103)
      }
      ball(g, coral, 0, 0.613, 0, 0.949, 0.517, 0.56)
      ball(g, 0xffab5a, 0, 0.432, 0.422, 0.604, 0.241, 0.179)
      tube(
        g,
        ink,
        [
          [-0.209, 0.583, 0.57],
          [0, 0.682, 0.577],
          [0.209, 0.583, 0.57],
        ],
        0.036,
        9,
      )
      eyes(g, 0, 1.157, 0.112, 0.318, 0.204)
      for (let s of sides)
        box(g, 0x402234, s * 0.302, 1.341, 0.293, 0.415, 0.087, 0.109).rotation.z = s * 0.349
      break
    case 'jelly':
      ball(g, 0x7d36ca, 0, 0.114, 0, 0.961, 0.849, 0.744)
      ball(g, 0xb768f0, 0, 0.325, 0, 0.915, 0.76, 0.689)
      for (let j = -2; j <= 2; j++) {
        ball(g, 0x7127aa, j * 0.361, -0.289, 0.143, 0.276, 0.305, 0.461, low)
        tube(
          g,
          0xcf42b3,
          [
            [j * 0.343, -0.284, 0.1],
            [j * 0.4 + 0.095, -0.764, 0.1],
            [j * 0.41 - 0.122, -1.074, 0.1],
            [j * 0.42, -1.273 - (j % 2) * 0.107, 0.1],
          ],
          0.088,
          7,
        )
      }
      eyes(g, 0, 0.273, 0.643, 0.255, 0.16)
      for (let s of sides)
        box(g, 0x4b2357, s * 0.255, 0.454, 0.759, 0.355, 0.077, 0.103).rotation.z = s * 0.337
      break
    case 'flag':
      rod(g, white, [0, 0, -1.53], [0, 4.5, -1.53], 0.084)
      pebble(g, lemon, 0, 4.49, -1.53, 0.163)
      box(g, 0xff5b31, 0.87, 3.668, -1.55, 1.79, 1.163, 0.11)
      box(g, white, 0.801, 3.668, -1.45, 0.646, 0.646, 0.098).rotation.z = PI / 4
      break
    case 'pad':
      box(g, navy, 0, 0.062, 0, 3.66, 0.103, 2.4)
      for (let a = -1; a <= 1; a++)
        for (let s of sides)
          box(g, lemon, a, 0.145, s * 0.51, 0.448, 0.076, 1.236).rotation.y = -s * 0.61
      break
    case 'wind':
      disc(g, aqua, 0, 0.085, 0, 0.26, 0.18)
      for (let i = 0; i < 4; i++) {
        ring(g, i % 2 ? aqua : white, 0, i * 0.69 + 0.176, 0, 1.56 - 0.102 * i, 0.069, 36).rotation.x =
          PI * 0.5
        if (i < 3)
          for (let s of sides)
            box(g, pearl, s * 0.43, 1.082 + i * 1.067, 0.458, 1.074, 0.219, 0.227).rotation.z =
              -s * 0.475
      }
      break
    case 'end':
      for (let s of sides) {
        rod(g, navy, [0, 0, s * 2.44], [0, 8.86, s * 2.44], 0.096)
        for (let j = 0; j < 9; j++)
          rod(g, white, [0, 0.41 + j * 0.9, s * 2.44], [0, 0.83 + j * 0.9, s * 2.44], 0.099)
        pebble(g, lemon, 0, 8.89, s * 2.44, 0.263)
        for (let k = 0; k < 4; k++) {
          const x = (k - 1.5) * 0.64,
            y = 8.95 + sin(k + 4) * 1.3,
            z = s * 2.412
          rod(g, snow, [0, 7.4, z], [x, y, z], 0.016)
          ball(g, [0xf04939, 0x43e1da, lemon, 0xff7670][k], x, y, z, 0.422, 0.56, 0.41)
        }
      }
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 3; j++)
          box(
            g,
            (i + j) % 2 ? white : ink,
            0.01,
            7.461 + 0.484 * j,
            (i - 4.5) * 0.486,
            0.123,
            0.485,
            0.49,
          )
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 3; j++)
          box(
            g,
            (i + j) % 2 ? white : ink,
            j * 0.55 - 0.55,
            0.039,
            (i - 3.5) * 0.552,
            0.55,
            0.058,
            0.554,
          )
      break
  }
  return bake(g, kind !== 'fish')
}
function octopus(root) {
  const actor = group(root),
    g = group(actor)
  const violet = mat(0x7432bd, 0.41),
    hot = mat(0xe15bd3, 0.39)
  ball(g, violet, 0, 0.42, 0, 2.93, 2.73, 2.29)
  ball(g, hot, 0, -0.91, 1.095, 1.86, 1.392, 0.995)
  eyes(g, 0, 0.339, 2.022, 1.06, 0.55)
  for (let s of sides) {
    box(g, 0x391558, s * 1.06, 0.878, 2.498, 1.336, 0.224, 0.24).rotation.z = s * 0.337
    ball(g, 0x9a50db, s * 1.62, 1.65, 1.24, 0.352, 0.226, 0.227)
    rod(g, lemon, [s * 0.721, 2.594, 0.216], [s * 1.48, 3.88, 0.216], 0.68, 0.073)
    ball(g, pearl, s * 1.48, 3.88, 0.216, 0.201)
  }
  rod(g, lemon, [0, 2.56, 0.2], [0, 4.06, 0.2], 0.8, 0.035)
  ball(g, pearl, 0, 4.06, 0.2, 0.231)
  ring(g, hot, 0, -0.968, 2.146, 0.567, 0.199)
  disc(g, 0x3f124f, 0, -0.968, 2.086, 0.444, 0.156)
  bake(g, false)
  const legs = []
  for (let s of sides)
    for (let i = 0; i < 4; i++) {
      let p = group(actor, (1.95 - i * 0.447) * s, -1.02, 1 - i * 0.7)
      tube(
        p,
        violet,
        [
          [0, 0, 0],
          [s * 1.276, -1.342, 0.19],
          [s * 2.263, -1.551, 0.26],
          [s * 2.53, -0.663, 0.497],
        ],
        0.421,
        17,
      )
      for (let j = 0; j < 3; j++)
        pebble(p, hot, (j * 0.523 + 1.071) * s, -1.39 - 0.178 * sin(j), 0.571, 0.179)
      ball(p, violet, s * 2.53, -0.663, 0.497, 0.425)
      legs.push(bake(p))
    }
  return (g, t) => {
    actor.visible = g.enemySeen && g.sparks < 3
    if (!actor.visible) return
    actor.position.set(11 + sin(t * 0.981) * 1.68, 6.457 + cos(t * 2.4) * 0.56, -9)
    actor.rotation.set(0, -0.331, 0.062 * sin(t * 2))
    legs.forEach((p, i) => (p.rotation.z = sin(i * 1.97 + t * 3.48) * 0.32))
  }
}
export function actors(root, map) {
  const templates = {},
    live = new Map(),
    end = place(root, makeObject('end'))
  const storm = map.storm ? octopus(root) : null
  return (g, t) => {
    for (const [o, p] of live) {
      if (o.used || o.x < g.x - 29 || o.x > g.x + 51) {
        root.remove(p)
        live.delete(o)
      }
    }
    for (const o of map.items) {
      if (o.used || o.x < g.x - 29 || o.x > g.x + 51) continue
      let p = live.get(o)
      if (!p) {
        const model = (templates[o.kind] ??= makeObject(o.kind))
        p = place(root, model.clone())
        live.set(o, p)
      }
      p.position.set(o.x - g.x, objectY(map, o, t), 0)
      switch (o.kind) {
        case 'spark':
        case 'star':
        case 'fish':
        case 'heart':
          p.rotation.y = sin(t * 3 + o.x * 0.34) * 0.47
          p.rotation.z = sin(t * 2.1 + o.x * 0.29) * 0.096
          break
        case 'crab':
          p.rotation.z = 0.069 * sin(t * 9)
          p.scale.y = 0.99 + 0.061 * sin(t * 5)
          break
        case 'jelly':
          p.rotation.z = 0.077 * cos(t * 5)
          p.scale.y = 1 + 0.091 * sin(t * 7)
          break
        case 'wind':
          p.scale.y = 0.94 + 0.16 * sin(4.5 * t)
          break
        case 'pad':
          p.rotation.z = atan2(map.height(o.x + 1) - map.height(o.x - 1), 2)
          break
      }
    }
    if (storm) storm(g, t)
    end.visible = (!map.storm || g.sparks === 3) && g.goal - g.x < 47
    end.position.x = g.goal - g.x
  }
}
