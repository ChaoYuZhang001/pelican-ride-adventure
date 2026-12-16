import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const $ = (id) => document.getElementById(id),
  PI = Math.PI,
  TAU = 2 * PI,
  { sin, cos, abs, sqrt, atan2 } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  up = V(0, 1, 0),
  sides = [-1, 1],
  clamp = T.MathUtils.clamp,
  mod = T.MathUtils.euclideanModulo
let seed = 74195
function rand(a = 0, b = 1) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return a + ((b - a) * seed) / 4294967296
}
function pick(list) {
  return list[Math.floor(rand(0, list.length))]
}
const materials = new Map()
function mat(c, rough = 0.6, metal = 0, opts = {}) {
  return new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...opts })
}
function material(c) {
  if (c.isMaterial) return c
  if (!materials.has(c)) materials.set(c, mat(c))
  return materials.get(c)
}
function place(p, o, x = 0, y = 0, z = 0) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
const group = (p, ...xyz) => place(p, new T.Group(), ...xyz)
function mesh(p, g, m, ...xyz) {
  const o = place(p, new T.Mesh(g, material(m)), ...xyz)
  o.castShadow = o.receiveShadow = true
  return o
}
const sphere = new T.SphereGeometry(1, 24, 16),
  low = new T.SphereGeometry(1, 10, 6),
  cube = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(1, 1, 1, 16)
function ball(p, m, x, y, z, a, b = a, c = a, g = sphere) {
  let o = mesh(p, g, m, x, y, z)
  o.scale.set(a, b, c)
  return o
}
const pebble = (p, m, x, y, z, a, b = a, c = a) => ball(p, m, x, y, z, a, b, c, low)
function box(p, m, x, y, z, a, b, c, r = 0) {
  let o = mesh(p, r ? new RoundedBoxGeometry(a, b, c, 3, r) : cube, m, x, y, z)
  if (!r) o.scale.set(a, b, c)
  return o
}
function align(o, a, b) {
  const dir = b.clone().sub(a)
  o.position.lerpVectors(a, b, 0.5)
  o.scale.y = dir.length()
  o.quaternion.setFromUnitVectors(up, dir.normalize())
  return o
}
function rod(p, m, a, b, r, r2 = r, n = 16) {
  let o = mesh(p, r === r2 && n === 16 ? cyl : new T.CylinderGeometry(r2 / r, 1, 1, n), m)
  o.scale.set(r, 1, r)
  return align(o, V(...a), V(...b))
}
function disc(p, m, x, y, z, r, w, n = 36) {
  return rod(p, m, [x, y, z - w / 2], [x, y, z + w / 2], r, r, n)
}
function ring(p, m, x, y, z, R, r, L = 60, arc = TAU) {
  return mesh(p, new T.TorusGeometry(R, r, 9, L, arc), m, x, y, z)
}
function tube(p, m, pts, r, n = 24) {
  return mesh(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => V(...a))), n, r, 10, false),
    m,
  )
}
// Sections define a smooth elliptical cross-section at each station.
function skin(p, m, rows, axis = 0, n = 29, k = 26) {
  let curve = new T.CatmullRomCurve3(
      rows.map((a) => V(...a)),
      false,
      'catmullrom',
    ),
    width = new T.CatmullRomCurve3(
      rows.map((a) => V(a[3], a[4], 0)),
      false,
      'catmullrom',
    )
  let pos = [],
    idx = []
  for (let i = 0; i <= n; i++) {
    let c = curve.getPoint(i / n),
      w = width.getPoint(i / n)
    for (let j = 0; j < k; j++) {
      const a = (TAU * j) / k,
        b = Math.max(0.0001, w.x) * cos(a),
        d = Math.max(0.0001, w.y) * sin(a)
      pos.push(c.x + (axis ? b : 0), c.y + (axis ? 0 : b), c.z + d)
      if (i) {
        let h = (i - 1) * k + j,
          l = (i - 1) * k + ((j + 1) % k)
        if (axis) idx.push(h, h + k, l, l, h + k, l + k)
        else idx.push(h, l, h + k, l, l + k, h + k)
      }
    }
  }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(p, geo, m)
}
// 将静态零件按材质合并，重复的路段可共享网格。
const paint = mat(0xffffff, 0.6, 0, { vertexColors: true })
function bake(g, cast = false, receive = true) {
  g.updateWorldMatrix(true, true)
  let batches = new Map(),
    inv = g.matrixWorld.clone().invert()
  g.traverse((o) => {
    if (!o.isMesh) return
    let geo = o.geometry.clone()
    geo.deleteAttribute('uv')
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
    let key = o.material
    if (key.roughness === 0.6 && key.metalness === 0 && key.side === T.FrontSide && !key.vertexColors) {
      let colors = new Float32Array(geo.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) key.color.toArray(colors, i)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      key = paint
    }
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key).push(geo)
  })
  g.clear()
  batches.forEach((arr, m) => {
    let o = mesh(g, mergeGeometries(arr), m)
    o.castShadow = cast
    o.receiveShadow = receive
  })
  return g
}
const snow = mat(0xfffcf4, 0.72),
  white = 0xffffff,
  slate = 0x344659,
  navy = 0x142d42,
  ink = 0x102237,
  chrome = mat(0xd3e0e1, 0.26, 0.46),
  brass = mat(0xffbb43, 0.24, 0.32),
  rubber = mat(0x182636, 0.78),
  red = mat(0xe72d20, 0.32, 0.12),
  wine = 0x982021,
  leather = mat(0x923f25, 0.47),
  amber = 0xff9221,
  gold = 0xffb42e,
  cream = 0xffe5a8

export function randomSeed(s) {
  seed = s
}
export {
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
}
