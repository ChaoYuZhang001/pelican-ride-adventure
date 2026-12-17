import {
  group,
  ball,
  pebble,
  box,
  rod,
  bake,
  sides,
  navy,
  white,
  amber,
  cream,
  ring,
  TAU,
  cos,
  sin,
} from './geometry.js'
export function companion(parent, type = 1) {
  const g = group(parent),
    body = group(g),
    eyes = [],
    fins = []
  const dark = 0x152947,
    skin = type === 1 ? 0x234773 : type === 2 ? 0xaad8e5 : 0xef5b38
  if (type === 3) {
    ball(body, 0xffab39, -0.13, 0.34, 0, 0.43, 0.43, 0.405)
    for (const s of sides) {
      ring(body, 0xfee1a4, -0.13, 0.36, s * 0.34, 0.205, 0.052, 24)
      ball(body, 0xee6022, -0.13, 0.36, s * 0.39, 0.09)
      for (let j = 0; j < 3; j++) pebble(body, skin, 0.13 - j * 0.195, 0.09, s * 0.32, 0.13, 0.1, 0.19)
      rod(body, skin, [0.2, 0.24, s * 0.25], [0.37, 0.61, s * 0.19], 0.038)
      eyes.push(ball(g, dark, 0.385, 0.625, s * 0.187, 0.096, 0.124, 0.096))
      ball(body, white, 0.436, 0.686, s * 0.218, 0.032)
      const fin = group(g, 0.25, 0.18, s * 0.38)
      fins.push(fin)
      for (let t of sides)
        ball(fin, skin, 0.126, 0.108 * t, 0, 0.161, 0.095, 0.116).rotation.z = t * 0.43
    }
  } else {
    ball(body, skin, 0, 0.384, 0, 0.366, 0.434, 0.346)
    ball(body, 0xfff5db, 0.177, 0.39, 0, 0.271, 0.364, 0.315)
    ball(body, skin, 0.1, 0.817, 0, 0.419, 0.392, 0.411)
    for (let s of sides) {
      ball(body, white, 0.263, 0.83, 0.139 * s, 0.239, 0.238, 0.21)
      eyes.push(ball(g, dark, 0.443, 0.874, 0.216 * s, 0.072, 0.104, 0.064))
      ball(body, white, 0.501, 0.907, 0.218 * s, 0.022)
      ball(body, 0xff9883, 0.418, 0.739, 0.267 * s, 0.048, 0.038, 0.074)
      const f = group(g, 0, 0.59, 0.297 * s)
      fins.push(f)
      ball(f, skin, -0.077, -0.135, s * 0.048, 0.108, 0.239, 0.088)
      ball(body, type === 1 ? amber : skin, 0.157, 0.056, 0.165 * s, 0.197, 0.066, 0.124)
    }
    if (type === 1) ball(body, amber, 0.51, 0.786, 0, 0.138, 0.062, 0.104)
    else {
      ball(body, cream, 0.486, 0.744, 0, 0.131, 0.118, 0.16)
      ball(body, navy, 0.605, 0.796, 0, 0.058, 0.039, 0.072)
      for (let s of sides)
        for (let j = -1; j < 2; j++)
          rod(body, navy, [0.536, 0.738, 0.07 * s], [0.555, 0.74 + j * 0.055, s * 0.286], 0.007)
    }
    ball(body, type === 1 ? 0xf5423b : 0x5b42b0, 0.054, 0.56, 0, 0.393, 0.077, 0.385)
  }
  bake(body, true)
  return {
    g,
    move(t, excite = 0) {
      g.position.y = 0.032 + 0.018 * Math.sin(4 * t) + excite * 0.078 * Math.abs(Math.sin(t * 7))
      body.rotation.z = 0.051 * sin(t * 4)
      eyes.forEach(
        (o) =>
          (o.scale.y = (1 - 0.95 * Math.max(0, cos(t * 1.78)) ** 154) * (type === 3 ? 0.124 : 0.104)),
      )
      fins.forEach((o, i) => (o.rotation.x = (i ? 1 : -1) * (0.35 + 0.23 * sin(t * 6) + excite * 0.55)))
    },
  }
}
export function accessories(parent) {
  const rack = group(parent, -2.29, 1.81, 0)
  box(rack, 0x9d512b, 0, -0.06, 0, 1.08, 0.105, 1.09, 0.05)
  for (let s of sides) rod(rack, navy, [1.15, -1.1, s * 0.178], [-0.23, -0.08, s * 0.36], 0.045)
  const seat = group(rack)
  let c,
    kind = 0
  const rims = [-1.14, 1.14].map((x) => ring(parent, 0xf6a527, x, 0.71, 0.045, 0.604, 0.034, 35))
  function show(save, t, boost = 0, compact = false) {
    if ((save.pet || 0) !== kind) {
      if (c) seat.remove(c.g)
      kind = save.pet
      c = kind ? companion(seat, kind) : null
    }
    rack.visible = !!kind && save.pet > 0
    seat.scale.setScalar(compact ? 0.78 : 1.05)
    seat.position.x = compact ? -0.31 : 0
    if (c) c.move(t, boost)
    rims.forEach((o) => {
      o.visible = !!save.rim
      if (o.visible) o.material = shades[save.rim]
    })
  }
  const shades = [null, 0xffd44a, 0x5ee7ff, 0xf379bb].map((c) => (c ? ringMat(c) : null))
  return { show }
}
import { mat as ringMat } from './geometry.js'
