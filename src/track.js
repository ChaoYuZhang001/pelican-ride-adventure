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

// Road cross-sections are bent onto the same height function as the two wheels.
// Actual breaks in the mesh let the sky and ocean show through below the player.
const paints = [
  [0xeab988, 0xffe3a8, 0xc17d54, 0x91614d, 0xa76540, 0x82ae39, 0xf8ae21],
  [0xd59a7c, 0xffe2bb, 0xa94e46, 0x663647, 0xb73331, 0xff87aa, 0xffbed1],
  [0xbe9663, 0xc6d873, 0x895642, 0x604239, 0x644e39, 0x5cad4f, 0xff7352],
  [0xa9e2ff, 0xf6fdff, 0x79b5df, 0x546daf, 0x385777, 0xc0faff, 0xffffff],
  [0x495078, 0x57eaff, 0x2c3157, 0x191b49, 0x514387, 0x584996, 0xff71cd],
  [0xeac698, 0xffffee, 0x8dd2cd, 0x6484aa, 0x99694d, 0x3bb6ad, 0xfe994e],
]
function roadside(p, idx, menu) {
  const [road, edge, side, under, post, leaf, bud] = paints[idx]
  for (let s of menu ? [-1, 1] : [-1]) {
    let z = (menu ? 2.88 : 2.14) * s
    for (let i = 0; i < 2; i++) {
      let x = i * 3
      rod(p, post, [x, 0.018, z], [x, 0.805, z], 0.107, 0.092, 9)
      rod(p, edge, [x, 0.806, z], [x, 0.864, z], 0.103)
      for (let h of [0.145, 0.629, 0.693])
        rod(p, h < 0.2 ? under : cream, [x, h, z], [x, h + 0.046, z], 0.106, 0.106, 9)
      tube(
        p,
        idx === 4 ? edge : 0xffe5bc,
        [
          [x, 0.679, z],
          [x + 1.5, 0.367, z],
          [x + 3, 0.679, z],
        ],
        0.031,
        11,
      )
    }
    for (let i = 0; i < 6; i++) {
      let x = rand(0.35, 5.56),
        v = z - s * rand(0.07, 0.33)
      pebble(p, leaf, x, 0.038, v, rand(0.24, 0.53), rand(0.12, 0.25), 0.198)
      for (let j = -2; j <= 2; j++)
        pebble(
          p,
          j % 2 === 0 ? leaf : idx === 3 ? 0xa3c8ee : idx === 4 ? 0x7165df : 0xa9ca49,
          x + j * 0.067,
          0.17,
          v,
          0.052,
          rand(0.12, 0.236),
          0.046,
        ).rotation.z = -j * 0.41
      if (i % 2 === 1)
        for (let j = 0; j < 3; j++)
          pebble(
            p,
            pick([white, bud, 0xff7252]),
            x + rand(-0.16, 0.16),
            rand(0.26, 0.39),
            v + 0.041,
            0.057,
          )
    }
  }
}
function piece(p, idx, length, menu) {
  const [road, edge, side, under, post, leaf, bud] = paints[idx],
    width = menu ? 6.45 : 4.87
  box(p, road, length / 2, -0.193, 0, length, 0.386, width)
  box(p, side, length / 2, -0.713, 0, length, 0.784, width - 0.16)
  box(p, under, length / 2, -1.924, 0, length, 1.66, width - 0.44)
  for (let s of sides) {
    box(p, edge, length / 2, -0.031, (width * 0.5 - 0.167) * s, length, 0.097, 0.321)
    box(
      p,
      idx === 4 ? 0xee79df : 0xffebbc,
      length / 2,
      0.005,
      (width * 0.5 - 0.76) * s,
      length,
      0.01,
      0.065,
    )
    box(p, edge, length / 2, -0.273, width * 0.5 * s, length, 0.161, 0.052)
  }
  const n = Math.max(1, Math.round(length / 1.43))
  for (let i = 0; i < n; i++) {
    let x = (length * (i + 0.5)) / n
    box(p, side, x, -0.725, width * 0.5 - 0.089, length / n - 0.056, 0.701, 0.126)
    for (let dx of [-0.38, 0.38]) disc(p, under, x + dx, -0.67, width * 0.5 - 0.015, 0.053, 0.028, 8)
    box(p, side, x, -1.71, width * 0.5 - 0.3, 0.286, 1.249, 0.197)
    if (idx === 3)
      rod(
        p,
        0xa6deff,
        [x, -1.086, width * 0.5 - 0.049],
        [x, -1.756 - rand(0, 0.667), width * 0.5 - 0.049],
        0.204,
        0.003,
        6,
      )
    if (i % 2 === 0)
      box(p, idx === 4 ? 0xff6fc5 : 0xffefcb, x, 0.009, menu ? 1.77 : 1.24, 0.91, 0.009, 0.133)
  }
  for (let i = 0; i < length * (menu ? 23 : 5); i++) {
    const x = rand(0.1, length - 0.1),
      z = rand(-0.641, 0.641) * width * 0.5
    box(
      p,
      idx === 4 ? under : pick([side, edge]),
      x,
      0.006,
      z,
      rand(0.036, 0.11),
      0.003,
      rand(0.024, 0.053),
    ).rotation.y = rand(-0.45, 0.45)
  }
}
function warning(parent, x, side) {
  let p = group(parent, x, 0, 0)
  for (let s of sides) {
    const z = s * 2.16
    rod(p, navy, [0, 0, z], [0, 1.05, z], 0.082)
    for (let i = 0; i < 3; i++) rod(p, 0xffbb22, [0, 0.16 + i * 0.3, z], [0, 0.31 + i * 0.3, z], 0.085)
    pebble(p, 0xff6537, 0, 1.1, z, 0.135)
  }
  for (let i = -3; i <= 3; i++)
    box(p, i % 2 ? 0xffb414 : navy, side * 0.02, 0.013, i * 0.604, 0.65, 0.052, 0.619)
  if (side === -1) {
    for (let j = 0; j < 3; j++)
      for (let s of sides)
        box(p, 0xffffff, -1.55 - j * 0.97, 0.021, 0.427 * s, 0.24, 0.026, 1.09).rotation.y = -s * 0.59
  }
}
function bend(g, x, h) {
  for (let o of g.children) {
    const a = o.geometry.attributes.position
    for (let i = 0; i < a.count; i++) {
      let pos = x + a.getX(i)
      a.setY(i, a.getY(i) + h(pos))
    }
    o.geometry.computeVertexNormals()
  }
}
function floorChunk(root, idx, from, to, h, scenery) {
  const g = group(root, from, 0, 0)
  // Split the slab into short lengths so curved banks have no flat shortcuts.
  let k = Math.max(1, Math.ceil((to - from) / 1.94)),
    dx = (to - from) / k
  for (let i = 0; i < k; i++) piece(group(g, i * dx, 0, 0), idx, dx, false)
  for (let i = 0; i + 6 < to - from; i += 6) {
    const o = scenery[Math.abs(Math.floor(from + i)) % scenery.length].clone()
    o.position.x = i
    // scenery geometry remains shared until transformed by bake()
    g.add(o)
  }
  bake(g, false)
  bend(g, from, h)
  return g
}
export function buildTrack(scene, map, menu, lanes = 0) {
  const root = group(scene),
    idx = map.index
  randomSeed(122 + idx)
  let chunks = []
  if (menu) {
    const p = group(root)
    piece(p, 0, 6, true)
    roadside(p, 0, true)
    bake(p, true)
    for (let j = -8; j < 9; j++) chunks.push(j === 0 ? p : place(root, p.clone(), j * 6))
    return (x) => {
      for (let j = 0; j < chunks.length; j++) chunks[j].position.x = mod(6 * (j - 8) - x + 51, 102) - 51
    }
  }
  const decor = []
  for (let i = 0; i < 3; i++) {
    let p = new T.Group()
    roadside(p, idx, false)
    bake(p)
    decor.push(p)
  }
  const steady = new T.Group()
  for (let i = 0; i < 2; i++) {
    piece(group(steady, 6 * i), idx, 6, false)
    roadside(group(steady, 6 * i), idx, false)
  }
  bake(steady)
  let a = -48
  function span(start, end) {
    for (let x = start; x < end - 0.01; x += 12) {
      let y = Math.min(end, x + 12)
      const curve = map.hills.some(([from, width]) => x < from + width && y > from)
      if (curve || y - x < 11.999) chunks.push(floorChunk(root, idx, x, y, map.height, decor))
      else chunks.push(place(root, steady.clone(), x))
    }
  }
  for (let [l, r] of map.gaps) {
    // The whale deck replaces only the last 39 m before the open sea.
    if (map.adventure?.special === 'whale' && l === 199) {
      span(a, 160)
    } else span(a, l)
    let p = group(root, l, 0, 0)
    warning(p, -0.34, -1)
    warning(p, r - l + 0.34, 1)
    chunks.push(bake(p, true))
    a = r
  }
  if (map.adventure)
    for (let { key, x } of map.segments) {
      if (key === 'roof') {
        const roof = group(root, x, 0, 0)
        for (let j = 0; j < 9; j++) {
          const h = map.height(x + 1.5 + j * 3)
          box(roof, 0xb34b37, 1.5 + j * 3, h - 1.8, 1.91, 3.04, 2.82, 1.24)
          for (let i = 0; i < 3; i++)
            box(roof, 0x273356, j * 3 + i + 0.5, h - 0.43, 2.64, 1.03, 0.29, 0.33, 0.078)
          box(roof, 0xffce66, 1.5 + j * 3, h - 1.55, 2.56, 1.8, 1.22, 0.12, 0.076)
          for (let z of [-0.6, 0, 0.6])
            box(roof, 0x9e422c, 1.5 + j * 3 + z, h - 1.55, 2.66, 0.066, 1.22, 0.12)
        }
        chunks.push(bake(roof))
      }
    }
  const end = map.storm || map.battle || map.length + 60
  span(a, end)
  let extra = []
  if (map.storm || map.battle)
    for (let i = 0; i < 12; i++) extra.push(place(root, steady.clone(), end + i * 12))
  if (lanes) {
    // Expand away from the local rider. Rails and warnings use the same transform.
    const extension = lanes * 1.95
    root.scale.z = 1 + extension / 4.87
    root.position.z = -extension / 2
  }
  return (x) => {
    root.position.x = -x
    for (let o of chunks) o.visible = o.position.x > x - 56 && o.position.x < x + 81
    extra.forEach(
      (o, i) => (o.position.x = end + (i + Math.max(0, Math.floor((x - end - 56) / 12))) * 12),
    )
  }
}
