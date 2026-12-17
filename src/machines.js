import {
  T,
  PI,
  TAU,
  cos,
  sin,
  group,
  box,
  ball,
  rod,
  ring,
  tube,
  skin,
  disc,
  bake,
  mat,
  white,
  cream,
  navy,
  slate,
  chrome,
  brass,
  rubber,
  leather,
  amber,
  sides,
} from './geometry.js'
const tangerine = 0xf04224,
  coral = 0xff6027,
  race = 0x0bb9ae,
  blue = 0x1074bf,
  violet = 0x6552cf
const glass = mat(0x70ddee, 0.14, 0.12, { transparent: true, opacity: 0.25, depthWrite: false })
const headlamp = mat(0xffffdc, 0.19, 0.05, { emissive: 0xffc45a, emissiveIntensity: 0.36 })
const signal = mat(0xf5232b, 0.27, 0.04, { emissive: 0xef1521, emissiveIntensity: 0.45 })
function wheel(root, spinners, x, y, z, r, w, paint) {
  const hub = group(root, x, y, z)
  disc(hub, rubber, 0, 0, 0, r * 0.95, w)
  for (const sign of sides) {
    const lip = (sign * w) / 2
    ring(hub, rubber, 0, 0, lip * 0.72, r * 0.81, r * 0.19, 44)
    ring(hub, cream, 0, 0, lip * 1.04, r * 0.735, r * 0.032, 44)
    disc(hub, slate, 0, 0, lip, r * 0.59, 0.062)
    ring(hub, chrome, 0, 0, lip * 1.08, r * 0.59, r * 0.051, 42)
    disc(hub, paint, 0, 0, lip * 1.11, r * 0.295, 0.09)
    disc(hub, brass, 0, 0, lip * 1.18, r * 0.134, 0.1, 6)
    for (let j = 0; j < 6; j++) {
      const a = (TAU * j) / 6
      rod(
        hub,
        cream,
        [0, 0, lip * 1.1],
        [r * 0.56 * cos(a), r * 0.56 * sin(a), lip * 1.1],
        0.065,
        0.035,
        6,
      )
    }
  }
  bake(hub, true)
  spinners.push({ hub, r })
}
function cafe(root, spinners) {
  const body = group(root)
  for (const s of sides) {
    const x = s * 1.37
    wheel(root, spinners, x, 0.72, 0, 0.72, 0.34, coral)
    ring(body, tangerine, x, 0.72, 0, 0.83, 0.108, 44, PI * 0.81).rotation.z = PI * 0.095
    rod(body, chrome, [x, 0.72, 0.24 * s], [0.04, 0.8, 0.24 * s], 0.075)
    rod(body, chrome, [1.37, 0.71, 0.24 * s], [0.84, 2.13, 0.24 * s], 0.064)
    rod(body, brass, [1.22, 1.12, 0.24 * s], [0.91, 1.95, 0.24 * s], 0.092)
    rod(body, navy, [-0.73, 1.67, 0.24 * s], [-1.45, 0.76, 0.23 * s], 0.084)
    box(body, navy, 0, 1.12, 0.23 * s, 1, 0.66, 0.32, 0.11)
    for (let j = 0; j < 5; j++) box(body, chrome, 0, 1 + 0.087 * j, 0.35 * s, 0.87, 0.032, 0.17)
    disc(body, slate, -0.32, 0.91, 0.37 * s, 0.27, 0.069)
    disc(body, brass, -0.32, 0.91, 0.42 * s, 0.119, 0.038)
    tube(
      body,
      chrome,
      [
        [0.5, 1.19, 0.24 * s],
        [0.61, 0.68, 0.28 * s],
        [-0.13, 0.49, 0.33 * s],
        [-1.5, 0.67, 0.41 * s],
      ],
      0.078,
    )
    rod(body, navy, [-0.8, 0.58, 0.39 * s], [-1.86, 0.71, 0.45 * s], 0.13, 0.155)
    rod(body, chrome, [-1.75, 0.695, 0.44 * s], [-1.88, 0.71, 0.45 * s], 0.163)
    rod(body, rubber, [-1.88, 0.71, 0.45 * s], [-1.9, 0.71, 0.45 * s], 0.098)
    disc(body, navy, -0.18, 0.65, 0.46 * s, 0.052, 0.38)
    rod(body, chrome, [0.93, 2, 0], [0.72, 2.21, 0.53 * s], 0.044)
    disc(body, rubber, 0.72, 2.21, 0.54 * s, 0.077, 0.32)
    ball(body, amber, 1.28, 1.78, 0.37 * s, 0.07)
  }
  ball(body, coral, 0.27, 1.69, 0, 0.75, 0.372, 0.398)
  ball(body, cream, 0.27, 1.7, 0, 0.748, 0.117, 0.409)
  box(body, leather, -0.75, 1.88, 0, 1.29, 0.192, 0.685, 0.093)
  box(body, tangerine, -1.24, 1.735, 0, 0.8, 0.22, 0.69, 0.1)
  box(body, signal, -1.654, 1.735, 0, 0.075, 0.129, 0.362, 0.035)
  ball(body, navy, 1.125, 1.909, 0, 0.295, 0.32, 0.32)
  ring(body, brass, 1.301, 1.909, 0, 0.266, 0.046).rotation.y = PI / 2
  ball(body, headlamp, 1.328, 1.909, 0, 0.11, 0.257, 0.257)
  bake(body, true)
}

function racer(root, spinners) {
  const body = group(root)
  box(body, navy, 0, 0.53, 0, 4.68, 0.37, 2.08, 0.145)
  box(body, race, 0.09, 0.94, 0, 4.81, 0.81, 2.12, 0.34)
  box(body, cream, 0, 0.78, 0, 4.72, 0.127, 2.156, 0.051)
  box(body, 0x11364a, -0.12, 1.32, 0, 2.65, 0.325, 1.8, 0.14)
  box(body, leather, -0.9, 1.63, 0, 0.51, 0.94, 1.27, 0.22)
  box(body, race, -1.46, 1.476, 0, 1.21, 0.542, 1.86, 0.26)
  box(body, race, 1.53, 1.34, 0, 1.85, 0.54, 1.89, 0.234)
  const wind = box(body, glass, 0.91, 1.82, 0, 0.093, 0.692, 1.814, 0.043)
  wind.rotation.z = 0.35
  tube(
    body,
    chrome,
    [
      [1.065, 1.474, -0.905],
      [0.821, 2.126, -0.876],
      [0.784, 2.146, 0],
      [0.821, 2.126, 0.876],
      [1.065, 1.474, 0.905],
    ],
    0.033,
  )
  ring(body, navy, 0.502, 1.779, 0, 0.399, 0.06).rotation.set(0, PI / 2, 0.412)
  rod(body, chrome, [0.5, 1.76, 0], [1.16, 1.31, 0], 0.068)
  for (const s of sides) {
    for (const a of sides) {
      wheel(root, spinners, a * 1.513, 0.601, s * 1.133, 0.601, 0.48, race)
      const f = ring(body, race, a * 1.513, 0.616, s * 1.177, 0.706, 0.102, 38, PI)
      f.scale.z = 1.97
    }
    box(body, cream, 1.56, 1.616, s * 0.217, 1.35, 0.015, 0.23)
    box(body, cream, -1.587, 1.751, s * 0.217, 0.62, 0.019, 0.23)
    box(body, cream, 2.497, 1.1, s * 0.217, 0.016, 0.234, 0.231)
    rod(body, chrome, [0.62, 1.42, 1.01 * s], [0.66, 1.68, 1.27 * s], 0.039)
    ball(body, coral, 0.7, 1.72, s * 1.29, 0.134, 0.114, 0.184)
    box(body, navy, -1.99, 1.627, s * 0.756, 0.15, 0.55, 0.08, 0.025)
    box(body, navy, -2.052, 1.94, s * 1.215, 0.58, 0.245, 0.059, 0.028)
    ball(body, navy, 2.372, 1.11, s * 0.716, 0.159, 0.247, 0.24)
    ball(body, headlamp, 2.451, 1.11, s * 0.716, 0.125, 0.18, 0.176)
    box(body, signal, -2.324, 1.167, s * 0.562, 0.08, 0.139, 0.663, 0.037)
    rod(body, slate, [-2.2, 0.466, s * 0.674], [-2.476, 0.471, s * 0.674], 0.123)
    rod(body, chrome, [-2.421, 0.474, s * 0.674], [-2.495, 0.474, s * 0.674], 0.128)
    rod(body, navy, [-2.48, 0.474, s * 0.674], [-2.5, 0.474, s * 0.674], 0.097)
    disc(body, cream, 0, 1.073, s * 1.076, 0.374, 0.037)
    disc(body, navy, 0, 1.073, s * 1.101, 0.271, 0.023)
    ring(body, cream, 0.016, 1.137, s * 1.12, 0.096, 0.031, 25)
    box(body, cream, -s * 0.055, 1.009, s * 1.12, 0.063, 0.211, 0.019).rotation.z = -s * 0.416
  }
  box(body, tangerine, -2.04, 1.927, 0, 0.487, 0.124, 2.498, 0.049)
  box(body, navy, 2.503, 0.824, 0, 0.086, 0.28, 1.082, 0.042)
  box(body, navy, -2.329, 0.866, 0, 0.086, 0.294, 0.905, 0.041)
  box(body, amber, -2.387, 0.866, 0, 0.044, 0.184, 0.664, 0.017)
  bake(body, true)
}
function sky(root, spinners) {
  const body = group(root)
  skin(body, amber, [
    [-3.4, 1.52, 0, 0.045, 0.06],
    [-2.73, 1.5, 0, 0.23, 0.25],
    [-1.16, 1.32, 0, 0.533, 0.656],
    [0.1, 1.29, 0, 0.759, 0.811],
    [1.42, 1.35, 0, 0.694, 0.73],
    [1.95, 1.4, 0, 0.53, 0.56],
    [1.97, 1.4, 0, 0, 0],
  ])
  ball(body, navy, -0.22, 1.875, 0, 1.049, 0.194, 0.695)
  ball(body, leather, -0.822, 1.988, 0, 0.448, 0.425, 0.607)
  rod(body, blue, [1.46, 1.36, 0], [2.002, 1.397, 0], 0.745, 0.606, 36)
  rod(body, cream, [1.53, 1.37, 0], [1.664, 1.377, 0], 0.745, 0.71, 36)
  rod(body, navy, [2, 1.4, 0], [2.154, 1.4, 0], 0.602, 0.474, 36)
  ball(body, tangerine, -2.86, 1.947, 0, 0.483, 0.823, 0.098).rotation.z = 0.39
  ball(body, cream, -2.901, 2.112, 0, 0.469, 0.091, 0.113)
  ball(body, blue, -2.61, 1.451, 0, 0.65, 0.093, 1.544)
  for (const s of sides) {
    box(body, amber, 0.095, 1.046, 2.086 * s, 1.45, 0.217, 4.317, 0.1)
    ball(body, amber, 0.09, 1.046, 4.225 * s, 0.725, 0.111, 0.447)
    box(body, tangerine, 0.095, 1.046, 3.619 * s, 1.455, 0.227, 0.41, 0.091)
    box(body, cream, 0.095, 1.046, 3.227 * s, 1.455, 0.232, 0.19, 0.088)
    box(body, blue, -0.598, 1.046, 2.68 * s, 0.181, 0.132, 2.879, 0.06)
    ball(body, signal, 0.234, 1.116, s * 4.501, 0.096, 0.065, 0.084)
    rod(body, navy, [0.21, 0.958, 0.497 * s], [0.42, 0.32, 0.896 * s], 0.072)
    wheel(root, spinners, 0.42, 0.32, 0.906 * s, 0.313, 0.185, blue)
    disc(body, blue, -1.62, 1.427, s * 0.517, 0.24, 0.054)
    disc(body, cream, -1.62, 1.427, s * 0.555, 0.166, 0.018)
    disc(body, tangerine, -1.62, 1.427, s * 0.569, 0.102, 0.018)
  }
  bake(body, true)
  const prop = group(root, 2.264, 1.4, 0)
  for (const s of sides) {
    ball(prop, navy, 0, 0.695 * s, 0, 0.075, 0.683, 0.142).rotation.x = 0.17
    ball(prop, cream, 0, 1.212 * s, 0.088 * s, 0.057, 0.098, 0.11)
  }
  ball(prop, tangerine, 0.029, 0, 0, 0.335, 0.245, 0.245)
  bake(prop, true)
  return prop
}

function comet(root) {
  const body = group(root)
  skin(body, 0xf4faf8, [
    [-2.53, 1.27, 0, 0.38, 0.41],
    [-1.91, 1.27, 0, 0.77, 0.76],
    [-1.32, 1.27, 0, 0.874, 0.914],
    [0.33, 1.27, 0, 0.939, 0.94],
    [1.751, 1.27, 0, 0.78, 0.78],
    [2.782, 1.27, 0, 0.42, 0.42],
    [3.301, 1.27, 0, 0, 0],
  ])
  skin(body, tangerine, [
    [1.47, 1.27, 0, 0.835, 0.835],
    [2.296, 1.27, 0, 0.661, 0.661],
    [3.02, 1.27, 0, 0.361, 0.361],
    [3.37, 1.27, 0, 0.012, 0.012],
  ])
  rod(body, violet, [1.279, 1.27, 0], [1.5, 1.27, 0], 0.892, 0.859, 48)
  rod(body, violet, [-2.483, 1.27, 0], [-1.737, 1.27, 0], 0.664, 0.846, 48)
  rod(body, navy, [-2.93, 1.27, 0], [-2.34, 1.27, 0], 0.774, 0.561, 36)
  rod(body, brass, [-2.99, 1.27, 0], [-2.841, 1.27, 0], 0.799, 0.778, 36)
  rod(body, 0x83fdfd, [-3.031, 1.27, 0], [-2.99, 1.27, 0], 0.667, 0.664, 36)
  ball(body, navy, -0.232, 2.088, 0, 1.246, 0.267, 0.793)
  ball(body, glass, -0.084, 2.23, 0, 1.666, 1.855, 1.014)
  for (const s of sides) {
    ball(body, coral, -1.857, 1.11, 1.057 * s, 1.17, 0.214, 1.047).rotation.y = s * 0.64
    rod(body, violet, [-2.576, 1.059, s * 1.537], [-1.032, 1.059, s * 1.537], 0.318, 0.214)
    ball(body, amber, -1.069, 1.059, s * 1.537, 0.513, 0.226, 0.226)
    rod(body, 0x86ffff, [-2.593, 1.059, s * 1.537], [-2.57, 1.059, s * 1.537], 0.251)
    for (const i of [-1, 0, 1]) {
      disc(body, navy, 0.647 * i, 1.27, s * 0.919, 0.241, 0.112)
      disc(body, 0x19bef8, 0.647 * i, 1.27, s * 0.993, 0.188, 0.066)
      ball(body, white, 0.647 * i + 0.051, 1.331, s * 1.029, 0.069, 0.027, 0.011).rotation.z = -0.62
    }
  }
  ball(body, coral, -2.023, 2.064, 0, 0.477, 0.888, 0.11).rotation.z = 0.501
  bake(body, true)
  const flames = group(root, -2.997, 1.27, 0)
  for (const [z, r] of [
    [0, 0.64],
    [-1.54, 0.235],
    [1.54, 0.235],
  ]) {
    const jet = group(flames, z === 0 ? 0 : 0.425, z === 0 ? 0 : -0.209, z)
    rod(jet, new T.MeshBasicMaterial({ color: 0x2fccff }), [0, 0, 0], [-3.31 * r, 0, 0], r, 0.021)
    rod(
      jet,
      new T.MeshBasicMaterial({ color: 0xfffbd1 }),
      [0, 0, 0],
      [-2.181 * r, 0, 0],
      r * 1.04,
      0.032,
    )
  }
  return flames
}

// Use the existing pelican rig. The steering grips, seat and wheel radius
// share their coordinate system with the bike's animated wings and feet.
export function vehicle(root, pilot, id) {
  const shell = group(root),
    spinners = []
  const moving = [null, cafe, racer, sky, comet][id]?.(shell, spinners)
  pilot.mount(id)
  const s = [1, 1, 0.87, 0.802, 0.768][id]
  pilot.rig.scale.setScalar(s)
  pilot.rig.position.set(id === 4 ? -0.187 : 0, [0, 0, -0.175, 0.195, 0.513][id], 0)
  function update(t, d, air = 0, tilt = 0, power = false) {
    pilot.update(t, d, id === 0 ? air : 0, tilt)
    for (const { hub, r } of spinners) hub.rotation.z = -d / r
    if (id === 3) moving.rotation.x = -t * (power ? 38 : 21)
    if (id === 4)
      moving.scale.x = (1 + 0.15 * sin(t * 32) + 0.074 * cos(t * 15)) * (power ? 1.65 : 0.8)
  }
  update(0, 0)
  return { shell, update }
}
