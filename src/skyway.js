import {
  T,
  PI,
  TAU,
  cos,
  sin,
  group,
  box,
  ball,
  pebble,
  rod,
  ring,
  mesh,
  bake,
  navy,
  white,
  cream,
  amber,
  clamp,
  sides,
  V,
} from './geometry.js'
import { tree, beacon, sailBoat, release } from './seascape.js'
import { rider } from './rider.js'
import { vehicle } from './machines.js'
import { width, altitude } from './rally.js'

const red = 0xf45530,
  teal = 0x1d9fa1
const palettes = [
  [0x098ee9, 0xb0f4ff, 0x10bfcb, 0xfff5bd],
  [0x2787ee, 0xffd3a5, 0x29a9ce, 0xffe5a8],
  [0x1174c8, 0xe2fcff, 0x36c0d6, 0xfbf8ee],
  [0x275bca, 0xfbd7ec, 0x7f9ddc, 0xffeff3],
  [0x080e38, 0x6053ba, 0x141854, 0x5679db],
]
const clear = (p) => {
  if (p) {
    p.removeFromParent()
    release(p)
  }
}
function sky(scene, colors, night) {
  const [top, horizon] = colors
  const geo = new T.SphereGeometry(299, 48, 40)
  const lo = new T.Color(horizon),
    hi = new T.Color(top)
  const c = [],
    pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const v = clamp((pos.getY(i) / 299 + 0.055) * 1.56, 0, 1)
    c.push(...lo.clone().lerp(hi, Math.pow(v, 0.57)).toArray())
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  const dome = mesh(
    scene,
    geo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  )
  dome.castShadow = dome.receiveShadow = false
  const distant = group(scene)
  if (night) {
    const stars = new T.MeshBasicMaterial({ color: 0xfff6d2, fog: false })
    for (let j = 0; j < 600; j++) {
      const a = j * 3.3221,
        y = sin(j * 21.2) * 143
      pebble(distant, stars, 133 * cos(a), y, 133 * sin(a), 0.079 + (0.137 * (j % 5)) / 5)
    }
    const planet = group(distant, 93, 17, -31)
    planet.rotation.x = 0.49
    ball(planet, new T.MeshBasicMaterial({ color: 0xff8363, fog: false }), 0, 0, 0, 11)
    for (let i = 0; i < 3; i++)
      ring(
        planet,
        new T.MeshBasicMaterial({ color: [0xffeda3, 0xffb053, 0xf89285][i], fog: false }),
        0,
        0,
        0,
        14 + 1.6 * i,
        0.81,
      ).rotation.x = PI / 2
    ball(distant, new T.MeshBasicMaterial({ color: 0x86e0ff, fog: false }), 112, 8, 54, 6.5)
  } else {
    const mat = new T.MeshBasicMaterial({ color: 0xfffdf2, fog: false })
    for (let j = 0; j < 28; j++) {
      const a = (j * TAU) / 28,
        base = group(distant, 115 * cos(a), 8 + 17 * (1 + sin(j * 7.39)), 115 * sin(a))
      base.rotation.y = -a
      for (let i = -2; i < 3; i++)
        pebble(base, mat, 0, 1.42 * cos(i), i * 4.5, 4, 4.84 - Math.abs(i) * 1.58, 6)
    }
  }
  bake(distant, false, false)
  return (p, t) => {
    dome.position.copy(p)
    distant.position.copy(p)
    distant.rotation.y = night ? 0 : 0.021 * sin(t * 0.32)
  }
}
function coast(root) {
  const bay = group(root)
  box(bay, 0x21bcd8, 0, -1.7, -18, 285, 0.2, 260)
  for (let i = 0; i < 185; i++) {
    const x = sin(i * 127) * 41,
      z = -4 - (i % 19) * 1.38
    box(bay, i % 5 ? 0x77e6e6 : white, x, -1.578, z, 0.43 + (i % 6) * 0.405, 0.016, 0.082)
  }
  for (const [x, z, s] of [
    [-19, -20, 0.55],
    [19, -24, 0.79],
    [-34, 6, 0.83],
    [-8, -51, 0.52],
  ]) {
    const isle = group(bay, x, -1.98, z)
    isle.scale.setScalar(s)
    pebble(isle, cream, 0, 0, 0, 9, 2.04, 6)
    pebble(isle, 0x8ac64a, 0, 0.819, 0, 7, 1.742, 5)
    tree(isle, -3, 1.9, 1, 1.5, true)
    tree(isle, -5, 1.81, -1, 1.25, true)
    if (z !== -51) beacon(group(isle, 1, 2.28, 0))
  }
  for (const i of [-1, 1]) sailBoat(group(bay, i * 8.7, -1.57, -8.7), 0.74)
  bake(bay)
  const deck = group(root)
  for (let i = -17; i <= 17; i++)
    box(deck, i % 2 ? 0xd6955b : 0xeaae72, i * 0.747, -0.67, 2, 0.717, 0.28, 13.8)
  for (let j = -5; j <= 5; j++) {
    const x = j * 2.5
    rod(deck, 0x9d5137, [x, -1.68, -4.64], [x, 0.77, -4.64], 0.145)
    rod(deck, cream, [x, 0.52, -4.64], [x, 0.73, -4.64], 0.155)
    if (j < 5) rod(deck, 0xffe0a2, [x, 0.396, -4.64], [x + 2.5, 0.396, -4.64], 0.053)
    if (j === -2 || j === 2) {
      const buoy = group(deck, x, 0.54, -4.36)
      ring(buoy, red, 0, 0, 0, 0.51, 0.154)
      for (let k = 0; k < 4; k++)
        ring(buoy, white, 0, 0, 0, 0.51, 0.159, 9, 0.46).rotation.z = (k * PI) / 2
    }
  }
  for (const [r, y, c] of [
    [4.36, -0.26, navy],
    [4.25, -0.17, teal],
    [4.12, -0.098, cream],
    [3.88, -0.067, 0xffcc34],
    [3.77, -0.043, 0xfff5d6],
  ]) {
    rod(deck, c, [0, -0.533, 0], [0, y, 0], r, r, 96)
  }
  for (let j = 0; j < 48; j++) {
    const a = (j * TAU) / 48
    box(
      deck,
      j % 6 === 0 ? navy : 0xe8ac4e,
      3.53 * cos(a),
      -0.031,
      3.53 * sin(a),
      j % 6 === 0 ? 0.29 : 0.132,
      0.012,
      0.045,
    ).rotation.y = -a
  }
  bake(deck, false, true)
}

function raceway(root, g, colors) {
  const { type, stage, gates, finish } = g,
    air = type >= 3,
    outer = type === 4
  const road = group(root)
  const span = finish + 190,
    center = span * 0.5 - 60
  if (!outer) {
    box(road, colors[2], center, air ? -17 : -1.8, 0, span, 0.25, 420)
    for (let i = 0; i < 160; i++) {
      box(
        road,
        0x83e0ee,
        ((i * 161) % span) - 18,
        air ? -16.84 : -1.656,
        sin(79 * i) * 67,
        3,
        0.018,
        0.33,
      )
    }
  }
  const asphalt = [0xd19563, 0x817774, 0x54617b][type]
  if (!air) box(road, asphalt, center, -0.39, 0, span, 0.78, 12)
  if (!type)
    for (let x = -12; x < span - 60; x += 1.26)
      box(road, 0x96603f, x, 0.004, 0, 0.036, 0.016, 11.87)
  for (const s of sides) {
    if (!air) {
      box(road, cream, center, 0.012, 5.535 * s, span, 0.012, 0.129)
      box(road, white, center, 0.199, 5.95 * s, span, 0.42, 0.342)
    }
    for (let x = -25; x < span - 66; x += 5.5) {
      box(road, outer ? 0x99abfe : white, x, 0.023, s * width * 0.5, 2.5, 0.014, 0.088)
      box(road, air ? 0x4acfee : red, x, 0.207, s * 5.95, 2.76, air ? 0.047 : 0.431, 0.354)
    }
  }
  const start = group(road, finish, 0, 0)
  for (const sign of sides) rod(start, navy, [0, 0, 6 * sign], [0, air ? 9.5 : 6, 6 * sign], 0.148)
  for (let j = 0; j < 22; j++)
    for (let k = 0; k < 3; k++)
      box(
        start,
        (k + j) % 2 ? white : navy,
        0,
        (air ? 9.3 : 5.45) + 0.534 * k,
        -5.596 + j * 0.533,
        0.128,
        0.534,
        0.533,
      )
  bake(road)
  const props = group(root)
  const heightScale = 1 + stage * 0.26
  for (let x = -2, i = 0; x < finish + 95; x += air ? 27 : 15, i++) {
    for (const s of sides) {
      const z = (13 + 4 * sin(9 * i + 0.8 * s)) * s
      if (outer) {
        const a = group(props, x, 2 + sin(i * 3.416 + s) * 6, z * 1.5)
        for (let k = 0; k < 4; k++)
          pebble(
            a,
            [0x865c99, 0x565886, 0xa679a5, 0x6171ae][k],
            k * 1.75,
            k * 0.86,
            0,
            2.9,
            2.54,
            2.22,
          ).rotation.z = k * 1.4
        const star = group(props, x, 6 + 4 * cos(i), z * 2.74)
        for (let j = 0; j < 4; j++)
          rod(star, cream, [0, 0, 0], [sin((j * PI) / 2), cos((j * PI) / 2), 0], 0.22, 0.004, 4)
        star.rotation.y = PI / 2
      } else if (air) {
        for (let k = -2; k <= 2; k++)
          pebble(props, 0xf5ecff, x + 2.46 * k, cos(k) * 2 - 3.2, z * 2, 4, 2.92, 4)
        if ((i + s) % 3 === 0) {
          const b = group(props, x, 8 + 3 * sin(i * 1.33), z * 1.739)
          for (let j = 0; j < 8; j++)
            pebble(
              b,
              j % 2 ? white : stage === 0 ? red : 0xec6e97,
              1.43 * cos(j * 0.7854),
              0,
              1.43 * sin(j * 0.7854),
              1.94,
              3.72,
              1.94,
            )
          box(b, 0x955129, 0, -4.99, 0, 1.76, 1.19, 1.43)
          for (const q of sides) rod(b, navy, [0, -4.61, q * 0.55], [0, -2.117, q * 1.38], 0.049)
        }
      } else if (type === 2) {
        const h = 4.37 + Math.abs(sin(i * 6.6 + s)) * 8 * heightScale
        const building = group(props, x, 0, z * 1.5)
        box(
          building,
          [0xe56954, 0xffc657, 0x307ca0, 0xdd8daf][(i + 1 + s) % 4],
          0,
          h * 0.5,
          0,
          8.9,
          h,
          7,
        )
        box(building, cream, 0, h, 0, 9.31, 0.39, 7.5)
        for (let k = 0; k < 4; k++)
          for (let l = 0; l < 3; l++)
            box(
              building,
              0xfffadb,
              -3.07 + l * 3.08,
              h - 0.93 - k * 1.54,
              -s * 3.51,
              1.84,
              0.78,
              0.1,
            )
        tree(props, x + 5, 0, 7.94 * s, 0.96, true)
        box(props, 0x7dc990, x, -0.624, 13 * s, 15, 1.16, 13.8)
      } else {
        pebble(props, colors[3], x, -1.24, 1.28 * z, 6, 2.411, 4.41)
        pebble(props, type ? 0xd88d47 : 0x7aca45, x, 0.13, z * 1.28, 4.64, 1.39, 3.18)
        if (type) {
          for (let j = 0; j < 3; j++) {
            const h = (3 + 3 * cos(i * 21 + j) + j) * heightScale
            rod(
              props,
              j % 2 ? 0xc9694d : 0xe99055,
              [x + j, 0, z * 1.36],
              [x + j, h, z * 1.36],
              2.61,
              1.431,
              6,
            )
            rod(props, cream, [x + j, h, z * 1.36], [x + j, h + 0.42, z * 1.36], 1.47, 1.53, 6)
          }
        } else if (i % 6 === 2) {
          const b = group(props, x, 1.1, z * 1.28)
          b.scale.setScalar(0.785)
          beacon(b)
        } else tree(props, x, 1.06, z * 1.28, 1.22 * heightScale, stage !== 1)
      }
    }
  }
  bake(props)

  const ringBase = new T.Group()
  ring(ringBase, amber, 0, 0, 0, 1.58, 0.153, 48)
  ring(ringBase, 0xfff5a5, 0, 0, 0.082, 1.58, 0.082, 48)
  for (let j = 0; j < 6; j++) {
    const a = (j * TAU) / 6
    ring(ringBase, cream, 0, 0, 0, 1.58, 0.177, 6, 0.122).rotation.z = a
  }
  bake(ringBase)
  const block = new T.Group()
  if (air) {
    for (const y of [1.1, 3.4, 5.7]) {
      const cloud = group(block, 0, y, 0)
      for (let k = -1; k <= 1; k++)
        pebble(cloud, outer ? 0xab6a9d : 0x48578d, 0, 0.32 * cos(k), 0.813 * k, 0.871, 1.06, 0.82)
      box(cloud, 0xff6048, -0.998, 0.175, 0, 0.09, 0.297, 1.836)
    }
  } else {
    for (const q of sides) {
      box(block, navy, 0, 0.63, 0.823 * q, 0.196, 1.21, 0.17)
      box(block, navy, 0, 0.074, 0.823 * q, 0.855, 0.14, 0.36)
    }
    box(block, red, 0, 0.859, 0, 0.267, 0.752, 2.662)
    for (let j = -2; j <= 2; j++)
      box(block, white, -0.14, 0.86, 0.544 * j, 0.029, 0.76, 0.221).rotation.x = 0.37
  }
  bake(block, true)
  const rows = gates.map((gate) => {
    const set = group(root, gate.x, 0, 0)
    const coin = ringBase.clone()
    set.add(coin)
    coin.position.set(0, (gate.high ? altitude : 0) + 1.56, gate.lane * width)
    coin.rotation.y = -PI / 2
    for (const b of gate.obstacles) {
      const o = block.clone()
      set.add(o)
      o.position.z = b * width
    }
    return { gate, set, coin }
  })
  const sparks = group(root)
  for (let i = 0; i < 15; i++) {
    const spark = pebble(sparks, i % 3 ? 0xffd12c : white, 0, 0, 0, 0.135)
    spark.castShadow = false
  }
  let burst = -1,
    last = 0
  return () => {
    if (last !== g.rings) {
      burst = g.time
      last = g.rings
    }
    const elapsed = g.time - burst
    sparks.visible = elapsed < 0.48
    if (sparks.visible) {
      const u = elapsed / 0.48
      sparks.position.set(g.x, g.y + 1.4, g.z)
      sparks.children.forEach((o, i) => {
        const a = (i * TAU) / 15
        o.scale.setScalar((1 - u) * (0.16 + 0.04 * (i % 3)))
        o.position.set(
          -u * 2.94,
          Math.sin(a) * (0.56 + u * 1.78) + u * 0.28,
          (0.63 + u * 1.46) * Math.cos(a),
        )
      })
    }
    for (const { gate, set, coin } of rows) {
      const d = gate.x - g.x
      set.visible = d > -0.19 && d < 139
      if (set.visible) coin.rotation.x = 0.86 * g.time
    }
  }
}

export function skyway(render, tint, calm) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(35, 1, 0.12, 425)
  const sun = new T.DirectionalLight(0xffefd9, 2.09)
  const fill = new T.HemisphereLight(0xfffaff, 0xf8dfce, 1.82)
  const rim = new T.DirectionalLight(0xfff2de, 1.41)
  rim.position.set(-4, 5, -7)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -9, right: 9, bottom: -9, top: 9, near: 1, far: 46 })
  sun.shadow.mapSize.setScalar(1024)
  sun.shadow.normalBias = 0.021
  sun.shadow.bias = -0.00019
  scene.add(sun, fill, rim, sun.target)
  const root = group(scene)
  const pilot = rider(root)
  pilot.setColor(tint)
  const shadow = mesh(
    scene,
    new T.CircleGeometry(1, 42),
    new T.MeshBasicMaterial({ color: navy, transparent: true, opacity: 0.22, depthWrite: false }),
  )
  shadow.castShadow = false
  shadow.rotation.x = -PI / 2
  const barrier = mesh(
    root,
    new T.SphereGeometry(1, 24, 16),
    new T.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    }),
  )
  barrier.position.y = 1.64
  barrier.scale.set(3.2, 2.75, 2.12)
  barrier.castShadow = barrier.receiveShadow = false
  let id = -1,
    rig,
    area,
    backdrop,
    rows,
    time = 0,
    garage = false,
    twist = 0,
    base = 0
  function set(model, g = null) {
    if (model !== id) {
      if (rig) clear(rig.shell)
      id = model
      rig = vehicle(root, pilot, id)
      twist = 0
    }
    if (!g && garage) return
    garage = !g
    clear(area)
    area = group(scene)
    const colors = [...palettes[garage ? 0 : id]]
    if (g?.stage === 1) {
      colors[0] = id === 4 ? 0x091d4f : 0xe87285
      colors[1] = id === 4 ? 0x176d92 : 0xffdea9
      sun.color.setHex(0xffd5a4)
    } else if (g?.stage === 2) {
      colors[0] = 0x121541
      colors[1] = id === 4 ? 0x582879 : 0x7c7bd2
      colors[2] = 0x155184
      sun.color.setHex(0xc5dcff)
    } else sun.color.setHex(0xffefd9)
    scene.background = new T.Color(colors[1])
    scene.fog = new T.Fog(colors[1], garage ? 25 : 46, garage ? 105 : 143)
    backdrop = sky(area, colors, !garage && (id === 4 || g.stage === 2))
    if (garage) coast(area)
    else rows = raceway(area, g, colors)
  }
  function draw(dt, g, rect) {
    time += dt
    const t = calm && garage ? 0 : time,
      w = rect?.fullWidth || innerWidth,
      h = rect?.fullHeight || innerHeight
    cam.clearViewOffset()
    cam.aspect = w / h
    const air = id >= 3
    if (garage) {
      const { left, top, width: rw, height: rh } = rect
      const size = [5.38, 5.21, 5.02, 5.41, 5.75][id]
      const fullHeight = Math.max(
        (size * h) / Math.max(92, rh),
        ([5.46, 5.65, 6.33, 9.72, 9.77][id] * h) / Math.max(104, rw),
      )
      const d = fullHeight / (2 * Math.tan(0.263))
      cam.fov = 30
      cam.position.set(0.408 * d, 2 + 0.244 * d, 0.88 * d)
      cam.lookAt(0, 2, 0)
      cam.setViewOffset(w, h, (w - rw) / 2 - left, (h - rh) / 2 - top, w, h)
      base = 0.16 * sin(t * 0.71)
      root.rotation.set(0, twist + base, 0)
      root.position.set(0, air ? 0.501 + sin(t * 2.17) * 0.104 : 0, 0)
      root.scale.setScalar(1)
      rig.update(t, 0)
      shadow.position.set(0, -0.016, 0)
      shadow.scale.set(id === 0 ? 1.97 : 2.39, id < 2 ? 0.438 : 1.201, 1)
      shadow.rotation.z = twist + base
      shadow.material.opacity = air ? 0.12 : 0.19
      barrier.visible = false
    } else {
      rows()
      const scale = [0.595, 0.592, 0.648, 0.49, 0.529][id]
      const sway = calm ? 0 : g.lean
      root.scale.setScalar(scale)
      root.position.set(g.x, (air ? 0.657 : 0) + g.y + 0.031, g.z)
      root.rotation.set(
        sway * (air ? 0.42 : id === 2 ? 0.041 : 0.211),
        -sway * 0.182,
        clamp(g.dy * 0.018, -0.21, 0.27),
        'YXZ',
      )
      rig.update(g.time, g.x / scale, g.y * 0.36, g.lean, g.boost > 0)
      shadow.position.set(g.x, 0.055, g.z)
      shadow.scale.set(1.321, id < 2 ? 0.323 : 0.791, 1)
      shadow.rotation.z = 0
      shadow.material.opacity = air ? 0 : 0.213 / (1 + g.y)
      barrier.visible = g.skill > 0 && id !== 0
      const tight = w / h < 1
      cam.fov = (tight ? 62 : 53) + (calm ? 0 : clamp(g.boost * 9, 0, 4))
      const distance = tight ? clamp((6.35 * h) / w, 9.2, 16) : 8.6
      const eye = air ? g.y * 0.64 : 0
      cam.position.set(g.x - distance, eye + (air ? 4.89 : 4.71) + (tight ? 1.067 : 0), g.z * 0.64)
      cam.lookAt(g.x + 10, eye + (air ? 1.759 : 0), g.z * 0.5)
    }
    const x = root.position.x
    sun.position.set(x + 7, 15, 6)
    sun.target.position.set(x, 0, 0)
    cam.updateProjectionMatrix()
    backdrop(cam.position, t)
    render.render(scene, cam)
  }
  return {
    set,
    draw,
    turn: (d) => {
      twist += d
    },
    dispose() {
      sun.shadow.dispose()
      release(scene)
    },
  }
}
