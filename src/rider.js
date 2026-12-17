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
  red as enamel,
  wine,
  leather,
  amber,
  gold,
  cream,
} from './geometry.js'
export function rider(parent) {
  // 自行车沿 X 轴向前，曲柄与轮子的转轴均平行于 Z 轴。
  const red = enamel.clone()
  const rig = group(parent),
    frame = group(rig),
    wheels = [],
    R = 0.71,
    B = -0.09,
    H = 0.73,
    rear = -1.14,
    front = 1.14,
    L = 0.346,
    G = 2
  for (let x of [rear, front]) {
    let w = group(rig, x, R, 0)
    wheels.push(w)
    ring(w, rubber, 0, 0, 0, R - 0.063, 0.063, 112)
    ring(w, chrome, 0, 0, 0, 0.605, 0.026, 96)
    ring(w, navy, 0, 0, 0, 0.581, 0.009)
    disc(w, chrome, 0, 0, 0, 0.066, 0.21)
    disc(w, navy, 0, 0, 0, 0.069, 0.094)
    for (let s of sides) {
      ring(w, 0xe7b272, 0, 0, s * 0.027, 0.634, 0.027, 104)
      ring(w, cream, 0, 0, s * 0.053, 0.634, 0.008, 104)
      disc(w, chrome, 0, 0, 0.075 * s, 0.09, 0.017)
      disc(frame, chrome, x, R, 0.143 * s, 0.046, 0.045, 6)
    }
    for (let i = 0; i < 28; i++) {
      const a = (i * TAU) / 28,
        b = a + (i % 4 < 2 ? 0.35 : -0.35)
      rod(
        w,
        0x8d9fa8,
        [0.075 * cos(b), 0.075 * sin(b), i % 2 ? 0.073 : -0.073],
        [0.599 * cos(a), 0.599 * sin(a), 0],
        0.005,
        0.005,
        6,
      )
    }
    for (let s of sides) {
      box(w, brass, s * 0.466, 0, 0, 0.064, 0.135, 0.033, 0.015)
      box(w, cream, s * 0.46, 0, 0.017, 0.016, 0.104, 0.003)
    }
    bake(w, true)
    // enamel mudguards
    let arc = x === rear ? [0.8, 2.37] : [0.99, 1.59]
    let f = ring(frame, red, x, R, 0, 0.764, 0.046, 60, arc[1])
    f.rotation.z = arc[0]
    f.scale.z = 1.75
    for (let s of sides) {
      let a = x === rear ? 2.87 : 2.54
      rod(
        frame,
        chrome,
        [x, R, s * 0.112],
        [x + 0.757 * cos(a), R + 0.757 * sin(a), s * 0.072],
        0.012,
      )
    }
  }
  rod(frame, red, [B, H, 0], [-0.39, 1.739, 0], 0.052)
  rod(frame, chrome, [-0.39, 1.73, 0], [-0.44, 1.924, 0], 0.036)
  rod(frame, navy, [-0.385, 1.7, 0], [-0.4, 1.755, 0], 0.061)
  rod(frame, red, [B, H, 0], [0.862, 1.48, 0], 0.063)
  rod(frame, red, [-0.362, 1.607, 0], [0.806, 1.68, 0], 0.047)
  rod(frame, cream, [0.34, 1.07, 0], [0.59, 1.267, 0], 0.064)
  for (let i of [0.3, 0.63])
    rod(
      frame,
      brass,
      [i, H + (i - B) * 0.787, 0],
      [i + 0.023, H + (i + 0.023 - B) * 0.787, 0],
      0.065,
    )
  for (let s of sides) {
    let hub = [rear, R, s * 0.113]
    rod(frame, red, [B, H, s * 0.069], hub, 0.029)
    rod(frame, red, [-0.36, 1.597, s * 0.034], hub, 0.027)
    tube(
      frame,
      red,
      [
        [0.882, 1.389, 0.045 * s],
        [0.939, 1.23, 0.111 * s],
        [1.056, 0.829, 0.118 * s],
        [front, R, 0.118 * s],
      ],
      0.036,
    )
    ball(frame, red, front, R, 0.115 * s, 0.052)
  }
  rod(frame, red, [0.899, 1.381, 0], [0.774, 1.798, 0], 0.071)
  for (let y of [1.406, 1.74])
    rod(
      frame,
      brass,
      [0.899 - (y - 1.381) * 0.3, y, 0],
      [0.89 - (y - 1.381) * 0.3, y + 0.03, 0],
      0.074,
    )
  rod(frame, chrome, [0.78, 1.79, 0], [0.692, 2.092, 0], 0.041)
  tube(
    frame,
    chrome,
    [
      [0.709, 2.02, 0],
      [0.768, 2.086, 0],
      [0.926, 2.11, 0],
    ],
    0.04,
  )
  disc(frame, chrome, 0.926, 2.11, 0, 0.057, 0.16)
  for (let s of sides) {
    tube(
      frame,
      chrome,
      [
        [0.926, 2.11, 0],
        [0.926, 2.112, 0.242 * s],
        [0.896, 2.2, 0.398 * s],
        [0.775, 2.208, 0.505 * s],
        [0.602, 2.208, 0.548 * s],
      ],
      0.029,
    )
    rod(frame, leather, [0.82, 2.206, 0.489 * s], [0.576, 2.206, 0.558 * s], 0.05)
    ball(frame, brass, 0.576, 2.206, 0.558 * s, 0.052)
    tube(
      frame,
      navy,
      [
        [0.837, 2.18, 0.475 * s],
        [1, 2.06, 0.38 * s],
        [1.067, 1.808, 0.113 * s],
        [0.86, 1.633, 0.061 * s],
      ],
      0.009,
    )
  }
  rod(frame, navy, [0.92, 2.15, 0.274], [0.92, 2.19, 0.274], 0.07)
  ball(frame, brass, 0.92, 2.19, 0.274, 0.082, 0.068, 0.082)
  ball(frame, navy, 0.92, 2.257, 0.274, 0.021)
  rod(frame, chrome, [0.836, 1.68, 0], [1.04, 1.76, 0], 0.023)
  ball(frame, navy, 1.037, 1.793, 0, 0.145, 0.133, 0.133)
  ring(frame, brass, 1.125, 1.793, 0, 0.105, 0.019).rotation.y = PI / 2
  ball(
    frame,
    mat(0xfff2bf, 0.15, 0, { emissive: 0xffd173, emissiveIntensity: 0.53 }),
    1.13,
    1.793,
    0,
    0.042,
    0.102,
    0.102,
  )
  ball(frame, navy, -0.47, 1.895, 0, 0.293, 0.065, 0.176)
  ball(frame, leather, -0.47, 1.94, 0, 0.339, 0.091, 0.21)
  for (let s of sides)
    for (let i = 0; i < 3; i++)
      pebble(frame, brass, -0.637 + 0.07 * i, 1.931, s * (0.184 + i * 0.011), 0.013)
  ball(frame, wine, -1.864, 0.981, 0, 0.061, 0.091, 0.074)
  ball(frame, red, -1.897, 0.99, 0, 0.043, 0.064, 0.058)
  disc(frame, chrome, B, H, 0, 0.098, 0.32)
  bake(frame, true)

  const crank = group(rig, B, H, 0),
    pinion = group(rig, rear, R, 0.163),
    legs = []
  for (let [p, r, z] of [
    [crank, 0.21, 0.163],
    [pinion, 0.105, 0],
  ]) {
    ring(p, navy, 0, 0, z, r, 0.022)
    ring(p, chrome, 0, 0, z + 0.011, r - 0.015, 0.012)
    disc(p, slate, 0, 0, z, 0.066, 0.05)
    for (let i = 0; i < 5; i++) {
      let a = (i * TAU) / 5
      rod(p, slate, [0, 0, z], [cos(a) * r, sin(a) * r, z], 0.021)
    }
  }
  // 链条由两段外公切线和前后齿轮上的圆弧组成。
  const chain = new T.CurvePath(),
    big = 0.213,
    small = big / G,
    tilt = atan2(H - R, B - rear),
    da = Math.acos((small - big) / Math.hypot(B - rear, H - R)),
    a1 = tilt + da,
    a2 = tilt - da
  const link = (x, y, r, a) => V(x + r * cos(a), y + r * sin(a), 0.163)
  function arc(x, y, r, a, b) {
    for (let j = 0; j < 32; j++)
      chain.add(
        new T.LineCurve3(
          link(x, y, r, a + ((b - a) * j) / 32),
          link(x, y, r, a + ((b - a) * (j + 1)) / 32),
        ),
      )
  }
  arc(B, H, big, a1, a2)
  chain.add(new T.LineCurve3(link(B, H, big, a2), link(rear, R, small, a2)))
  arc(rear, R, small, a2, a1 - TAU)
  chain.add(new T.LineCurve3(link(rear, R, small, a1), link(B, H, big, a1)))
  const chainMesh = mesh(rig, new T.TubeGeometry(chain, 144, 0.014, 6, true), navy)
  const count = 74,
    links = new T.InstancedMesh(low, material(0xaab1aa), count),
    dummy = new T.Object3D()
  rig.add(links)
  dummy.scale.set(0.011, 0.011, 0.011)
  for (let s of sides) {
    rod(crank, chrome, [0, 0, 0.207 * s], [L * s, 0, 0.207 * s], 0.037, 0.026)
    disc(crank, slate, 0, 0, s * 0.231, 0.044, 0.023, 6)
    disc(crank, chrome, L * s, 0, s * 0.31, 0.029, 0.233)
    const foot = group(rig)
    box(foot, navy, 0, 0, 0, 0.203, 0.061, 0.298, 0.021)
    box(foot, brass, 0, 0, 0.15 * s, 0.131, 0.03, 0.009, 0.004)
    ball(foot, amber, -0.093, 0.102, 0, 0.102, 0.075, 0.096)
    skin(foot, amber, [
      [-0.174, 0.103, 0, 0, 0],
      [-0.102, 0.108, 0, 0.065, 0.081],
      [0.062, 0.076, 0, 0.046, 0.137],
      [0.215, 0.07, 0, 0.038, 0.181],
      [0.253, 0.066, 0, 0, 0],
    ])
    for (let j = -1; j <= 1; j++)
      ball(foot, amber, 0.116, 0.082, j * 0.084, 0.195, 0.049, 0.058).rotation.y = -j * 0.39
    bake(foot, true)
    let thigh = rod(rig, amber, [0, 0, 0], [0, 1, 0], 0.104, 0.079),
      shin = rod(rig, amber, [0, 0, 0], [0, 1, 0], 0.078, 0.069)
    let knee = ball(rig, amber, 0, 0, 0, 0.09),
      ankle = ball(rig, amber, 0, 0, 0, 0.079)
    let pants = ball(rig, snow, 0, 0, 0, 0.173, 0.28, 0.161)
    legs.push({ s, foot, thigh, shin, knee, ankle, pants })
  }
  bake(crank, true)
  bake(pinion, true)
  // 鹈鹕的翅膀围绕握把转动，身体可独立摇摆。
  const torso = group(rig),
    body = group(torso)
  skin(body, snow, [
    [-1.58, 2.79, 0, 0, 0],
    [-1.28, 2.64, 0, 0.253, 0.264],
    [-0.96, 2.53, 0, 0.456, 0.466],
    [-0.53, 2.51, 0, 0.568, 0.556],
    [-0.15, 2.54, 0, 0.542, 0.519],
    [0.18, 2.614, 0, 0.398, 0.385],
    [0.323, 2.68, 0, 0, 0],
  ])
  skin(
    body,
    snow,
    [
      [-0.142, 2.349, 0, 0, 0],
      [-0.144, 2.622, 0, 0.471, 0.443],
      [-0.064, 2.91, 0, 0.39, 0.369],
      [-0.08, 3.19, 0, 0.312, 0.313],
      [-0.076, 3.45, 0, 0.323, 0.328],
      [0.027, 3.824, 0, 0.417, 0.417],
      [0.16, 4.15, 0, 0, 0],
    ],
    1,
  )
  for (let i = -2; i <= 2; i++) {
    let o = ball(
      body,
      abs(i) === 2 ? slate : ink,
      -1.324,
      2.773,
      0.116 * i,
      0.441 - 0.026 * abs(i),
      0.106,
      0.108,
    )
    o.rotation.z = -0.33 + 0.04 * abs(i)
    o.rotation.y = 0.107 * i
  }
  ball(body, snow, -1.091, 2.779, 0, 0.439, 0.143, 0.345).rotation.z = -0.31
  const wings = []
  for (let s of sides) {
    let w = group(rig, 0.719, 2.218, 0.521 * s),
      feather = group(w)
    skin(feather, snow, [
      [-1.445, 0.503, -0.222 * s, 0, 0],
      [-1.266, 0.486, -0.077 * s, 0.244, 0.169],
      [-0.903, 0.361, 0.01 * s, 0.266, 0.181],
      [-0.531, 0.212, 0.029 * s, 0.175, 0.139],
      [-0.21, 0.111, 0.005 * s, 0.125, 0.106],
      [0.044, 0.044, 0, 0, 0],
    ])
    for (let i = 0; i < 3; i++) {
      let x = -0.211 - i * 0.091,
        y = 0.065 + i * 0.07
      ball(
        feather,
        i === 0 ? slate : 0x496077,
        x,
        y,
        s * (0.038 + i * 0.021),
        0.314,
        0.084,
        0.094,
      ).rotation.z = -0.24 - i * 0.064
      ball(
        feather,
        i === 0 ? 0xe3e4db : 0xfffaf0,
        x - 0.286,
        y + 0.105,
        s * (0.082 + i * 0.016),
        0.258,
        0.097,
        0.084,
      ).rotation.z = -0.316
    }
    for (let i = 0; i < 3; i++)
      ball(
        feather,
        snow,
        -1.06 + i * 0.158,
        0.417 - i * 0.039,
        0.118 * s,
        0.175,
        0.106,
        0.074,
      ).rotation.z = -0.433
    bake(feather, true)
    wings.push(w)
  }
  const scarf = mat(0xec2c21, 0.58)
  ball(body, wine, -0.081, 3.113, 0, 0.391, 0.132, 0.391).rotation.z = -0.105
  ball(body, scarf, -0.083, 3.186, 0, 0.406, 0.141, 0.401).rotation.z = -0.143
  ball(body, red, -0.437, 3.235, 0.061, 0.132, 0.137, 0.146)
  bake(body, true)
  let ribbons = []
  for (let i = 0; i < 2; i++) {
    let g = group(torso, -0.443, 3.24, 0.04)
    let band = box(g, scarf, 0, 0, 0, 1, 1, 1)
    let geo = new T.BoxGeometry(1, 0.19, 0.055, 48, 2, 1)
    band.geometry = geo
    band.scale.setScalar(1)
    let colors = [],
      att = geo.attributes.position
    for (let j = 0; j < att.count; j++) {
      colors.push(1, 1, 1)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    band.material = mat(white, 0.65, 0, { vertexColors: true })
    ribbons.push({ i, geo, base: att.clone() })
  }
  const head = group(torso, 0.17, 3.948, 0),
    face = group(head),
    eyes = []
  skin(
    face,
    snow,
    [
      [0.011, -0.604, 0, 0, 0],
      [0.011, -0.555, 0, 0.267, 0.226],
      [0.011, -0.461, 0, 0.43, 0.367],
      [0.008, -0.281, 0, 0.565, 0.488],
      [0, -0.081, 0, 0.615, 0.528],
      [0, 0.102, 0, 0.603, 0.519],
      [0, 0.283, 0, 0.533, 0.46],
      [0, 0.433, 0, 0.404, 0.343],
      [0, 0.535, 0, 0.224, 0.189],
      [0, 0.574, 0, 0, 0],
    ],
    1,
    44,
    56,
  )

  for (let j = 0; j < 3; j++)
    ball(face, snow, -0.488 + j * 0.067, 0.244 - j * 0.115, 0, 0.311, 0.088, 0.183).rotation.z =
      -0.359 + j * 0.081
  const billTop = mat(0xffb52e, 0.4),
    pouch = mat(0xff8125, 0.54)
  const throat = group(head, 0.295, -0.13, 0),
    lower = group(throat, -0.295, 0.13, 0)
  skin(lower, pouch, [
    [0.202, -0.192, 0, 0, 0],
    [0.362, -0.321, 0, 0.228, 0.344],
    [0.541, -0.419, 0, 0.298, 0.393],
    [0.757, -0.465, 0, 0.296, 0.371],
    [1.019, -0.475, 0, 0.256, 0.322],
    [1.36, -0.458, 0, 0.178, 0.251],
    [1.734, -0.398, 0, 0.071, 0.134],
    [1.875, -0.36, 0, 0.009, 0.032],
    [1.891, -0.363, 0, 0, 0],
  ])
  skin(lower, 0x983e20, [
    [0.271, -0.111, 0, 0, 0],
    [0.4, -0.123, 0, 0.039, 0.373],
    [0.625, -0.176, 0, 0.048, 0.406],
    [1, -0.236, 0, 0.045, 0.346],
    [1.521, -0.301, 0, 0.033, 0.223],
    [1.81, -0.346, 0, 0.024, 0.119],
    [1.924, -0.366, 0, 0, 0],
  ])
  skin(face, billTop, [
    [0.244, -0.016, 0, 0, 0],
    [0.39, -0.026, 0, 0.097, 0.357],
    [0.558, -0.023, 0, 0.157, 0.417],
    [0.774, -0.052, 0, 0.136, 0.394],
    [1.176, -0.155, 0, 0.105, 0.325],
    [1.705, -0.24, 0, 0.094, 0.19],
    [1.882, -0.298, 0, 0.088, 0.104],
    [1.916, -0.399, 0, 0.044, 0.061],
    [1.93, -0.421, 0, 0, 0],
  ])
  for (let s of sides) {
    let eye = group(head, 0.199, 0.077, 0.472 * s)
    eye.rotation.y = 0.319 * s
    ball(eye, 0xffbc41, 0, 0, 0, 0.155, 0.185, 0.047)
    ball(eye, mat(0x16202d, 0.21), 0.006, 0, 0.03 * s, 0.125, 0.155, 0.065)
    ball(eye, new T.MeshBasicMaterial({ color: white }), 0.049, 0.062, 0.088 * s, 0.036)
    ball(eye, white, -0.031, -0.052, 0.094 * s, 0.014)
    eyes.push(eye)
    ball(face, 0xfaa380, 0.086, -0.14, 0.519 * s, 0.089, 0.045, 0.024)
    ball(face, 0xb25c21, 0.796, -0.038, 0.388 * s, 0.061, 0.022, 0.012).rotation.z = -0.193
  }
  // sailor cap with rolled band and brass badge
  const cap = group(head, -0.113, 0.449, 0)
  cap.rotation.z = 0.148
  cap.rotation.y = -0.26
  rod(cap, navy, [0, -0.045, 0], [0, 0.102, 0], 0.398, 0.422, 64)
  ball(cap, navy, 0.244, 0.018, 0, 0.332, 0.048, 0.39).rotation.z = -0.106
  rod(cap, brass, [0, 0.035, 0], [0, 0.059, 0], 0.416, 0.42, 64)
  ball(cap, snow, -0.026, 0.163, 0, 0.494, 0.183, 0.487)
  ball(cap, navy, -0.044, 0.332, 0, 0.067, 0.039, 0.068)
  ball(cap, navy, 0.406, 0.123, 0, 0.046, 0.107, 0.107)
  ring(cap, brass, 0.452, 0.154, 0, 0.022, 0.008, 16).rotation.y = PI / 2
  rod(cap, brass, [0.452, 0.054, 0], [0.452, 0.142, 0], 0.009)
  tube(
    cap,
    brass,
    [
      [0.451, 0.104, -0.057],
      [0.452, 0.073, -0.04],
      [0.452, 0.061, 0],
      [0.452, 0.073, 0.04],
      [0.451, 0.104, 0.057],
    ],
    0.009,
  )
  bake(face, true)
  bake(lower, true)
  bake(cap, true)
  const plume = group(cap, -0.24, 0.289, 0.217)
  for (let j = 0; j < 3; j++)
    ball(plume, gold, -0.071 * j, 0.111 * j, 0, 0.238, 0.089, 0.066).rotation.z = -0.23 - j * 0.2
  const bag = group(torso, -0.966, 2.781, 0)
  box(bag, 0x844233, 0, 0, 0, 0.47, 0.796, 1.12, 0.114)
  const flap = mat(0xd78a37, 0.5)
  box(bag, flap, -0.172, 0.128, 0, 0.245, 0.52, 1.16, 0.073)
  for (const s of sides) {
    box(bag, 0xffc455, -0.08, -0.016, 0.556 * s, 0.39, 0.698, 0.083, 0.04)
    box(bag, cream, -0.063, 0.082, 0.614 * s, 0.279, 0.187, 0.041, 0.012)
    box(bag, 0xbb591d, -0.063, 0.089, 0.642 * s, 0.087, 0.091, 0.021).rotation.z = 0.785
  }
  bake(bag, true)
  bag.rotation.z = 0.34
  const badge = group(cap)
  for (let j = 0; j < 3; j++) pebble(badge, gold, -0.037 + j * 0.084, 0.112, 0.41, 0.037)
  function express(g) {
    const load = g?.cargo || 0,
      mouth = g?.jet > 0 ? 0.18 : Math.sin(Math.PI * Math.min(1, (g?.gulp || 0) / 0.243)) * 0.128
    throat.rotation.z = -mouth
    throat.scale.set(1, 1 + load * 0.055 + (g?.water || 0) * 0.038 + mouth * 0.26, 1 + load * 0.047)
    throat.rotation.z += load * 0.008
    cap.rotation.z =
      0.148 + 0.024 * Math.sin((g?.time || 0) * 6.4) + (g?.phase === 'fall' ? 0.24 : 0)
    cap.position.y = 0.449 + (g?.phase === 'fall' ? 0.15 : 0)
    flap.color.setHex([0xd78a37, 0xba6d32, 0x36adce, 0xff7721][g?.pack || 0])
    bag.visible = !!load
    plume.visible = !!g?.options?.goldHat
    badge.visible = !!g?.options?.logRank && g.options.logRank >= 3
  }
  express(null)
  let seat = 0
  // Keep the same animated bird and costume when switching to a cockpit.
  function mount(type) {
    seat = type
    for (const part of [frame, ...wheels, crank, pinion, links, chainMesh]) part.visible = !type
    for (const { foot, thigh, shin, knee, ankle, pants } of legs)
      for (const part of [foot, thigh, shin, knee, ankle, pants]) part.visible = type < 2
  }
  // 距离 d 控制轮子滚动，传动比 G 决定曲柄转速。两个踏板相差半圈。
  function update(t, d, spread = 0, lean = 0) {
    let a = seat ? Math.PI / 4 : d / (G * R) + 0.12
    if (!seat) {
      crank.rotation.z = -a
      pinion.rotation.z = -a * G
      wheels.forEach((w) => (w.rotation.z = -a * G))
      for (let i = 0; i < count; i++) {
        dummy.position.copy(chain.getPoint(mod(i / count + (a * big) / chain.getLength(), 1)))
        dummy.updateMatrix()
        links.setMatrixAt(i, dummy.matrix)
      }
      links.instanceMatrix.needsUpdate = true
    }
    rig.rotation.x = 0.026 * sin(a + 0.52)
    torso.position.set(0.024 * cos(a * 2), 0.026 * sin(a * 2 - 0.6), -0.047 * sin(a))
    torso.rotation.x = -0.017 * sin(a)
    if (seat) {
      rig.rotation.x = 0
      torso.position.set(0, 0.016 * sin(t * 5), 0)
      torso.rotation.x = 0
    }
    head.rotation.z = 0.027 * cos(2 * a - 0.77) + 0.039 * sin(1.34 * t)
    head.rotation.y =
      -0.066 - 0.113 * sin(0.83 * t) - 0.116 * Math.pow(Math.max(0, sin(1.41 * t)), 6)
    head.position.x = 0.17 + 0.028 * cos(2 * a - 0.51)
    eyes.forEach((o) => (o.scale.y = 1 - 0.954 * Math.pow(Math.max(0, cos(1.69 * t + 2.3)), 170)))
    wings.forEach((w, i) => {
      const s = i ? 1 : -1
      const bend = spread * (0.22 + 0.16 * sin(6.4 * t))
      w.rotation.set(
        0,
        torso.position.z * 0.94 * (1 - spread) - s * 2.09 * spread,
        -torso.position.y * 0.85 + bend,
      )
      w.scale.x = 1 + spread * 0.68
      // Keep the shoulder pinned even as the primary feathers unfold.
      w.position.set(-0.455, 2.685 + torso.position.y, 0.445 * s + torso.position.z)
      w.position.sub(V(-1.174 * w.scale.x, 0.467, -0.076 * s).applyQuaternion(w.quaternion))
      w.position.lerp(V(0.719, 2.218, 0.521 * s), 1 - spread)
    })
    head.rotation.z -= 0.052 * lean
    ribbons.forEach(({ i, geo, base }) => {
      const att = geo.attributes.position
      for (let j = 0; j < base.count; j++) {
        let u = 0.5 - base.getX(j)
        att.setXYZ(
          j,
          -u * (1.22 - 0.309 * i),
          base.getY(j) * (1 - i * 0.28) +
            u * (0.174 - 0.42 * i) +
            0.104 * sin(u * 8 - 7 * t + i) * u,
          base.getZ(j) + u * (0.147 - 0.276 * i) + 0.047 * u * sin(9 * u - t * 6),
        )
      }
      att.needsUpdate = true
      geo.computeVertexNormals()
    })
    if (seat >= 2) return
    for (let { s, foot, thigh, shin, knee, ankle, pants } of legs) {
      let f = a + (s < 0 ? PI : 0),
        z = s * 0.374
      foot.position.set(B + L * cos(f), H - L * sin(f), z)
      foot.rotation.z = -0.146 + 0.173 * cos(f - 0.58)
      if (seat === 1) {
        foot.position.set(-0.18, 0.71, s * 0.51)
        foot.rotation.z = -0.055
      }
      let hip = V(-0.401 + torso.position.x, 2.223 + torso.position.y, z + torso.position.z * 0.35)
      let end = V(-0.094, 0.127, 0).applyQuaternion(foot.quaternion).add(foot.position)
      // 髋与踝之间构成三角形的底边。用余弦定理计算膝部的投影和高度。
      let v = end.clone().sub(hip),
        len = v.length(),
        dir = v.normalize()
      let h = (0.861 ** 2 - 0.918 ** 2 + len ** 2) / (2 * len)
      let mid = hip
        .clone()
        .addScaledVector(dir, h)
        .addScaledVector(
          V(-dir.y, dir.x, s * 0.074)
            .addScaledVector(dir, -s * 0.074 * dir.z)
            .normalize(),
          sqrt(Math.max(0, 0.861 ** 2 - h * h)),
        )
      align(thigh, hip, mid)
      align(shin, mid, end)
      knee.position.copy(mid)
      ankle.position.copy(end)
      pants.position.lerpVectors(hip, mid, 0.155)
      pants.quaternion.copy(thigh.quaternion)
    }
  }

  function setColor(tint) {
    const c = new T.Color(tint),
      stripe = new T.Color(0xfff2ce)
    red.color.copy(c)
    scarf.color.copy(c)
    ribbons.forEach(({ geo, base }) => {
      const a = geo.attributes.color
      for (let i = 0; i < a.count; i++) {
        let u = 0.5 - base.getX(i)
        const v = (u > 0.85 && u < 0.9) || (u > 0.77 && u < 0.794) ? stripe : c
        a.setXYZ(i, v.r, v.g, v.b)
      }
      a.needsUpdate = true
    })
  }
  return { rig, update, setColor, express, mount }
}
