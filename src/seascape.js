import {
  T,
  group,
  box,
  rod,
  mesh,
  ball,
  pebble,
  disc,
  ring,
  bake,
  skin,
  mat,
  cream,
  navy,
  TAU,
  PI,
  cos,
  sin,
  sides,
  white,
  V,
  clamp,
  cube,
  sphere,
  low,
  cyl,
  rand,
  randomSeed,
  pick,
} from './geometry.js'
import { poi, plots, gems, islands, islandRadius, height, coast, bridge, forest } from './harbor.js'
import { rider } from './rider.js'
import { vehicle } from './machines.js'
import { accessories, companion } from './companions.js'
const brown = 0x954939,
  tan = 0xfab777,
  teal = 0x01829a,
  sun = 0xffb02b,
  tile = 0xf44b30,
  ink = 0x154763
const roofs = [
  tile,
  0xe57a35,
  0x398fac,
  0x8165d5,
  0x1162a6,
  0xf0332a,
  0xf16629,
  0x1a9eb9,
  0xdb7287,
  sun,
  teal,
]
function post(g, x, z, h = 1.5) {
  rod(g, brown, [x, 0, z], [x, h, z], 0.12)
  rod(g, cream, [x, h - 0.26, z], [x, h - 0.16, z], 0.127)
}
export function tree(g, x, y, z, r, palm = false) {
  const base = group(g, x, y, z)
  base.scale.setScalar(r)
  rod(base, 0xb55d37, [0, 0, 0], [0.18, 2.7, 0], 0.29, 0.16, 7)
  if (palm) {
    for (let i = 0; i < 7; i++) {
      const b = group(base, 0.18, 2.68, 0)
      b.rotation.y = (i * TAU) / 7
      pebble(b, i % 2 ? 0x16ad66 : 0x80ce3b, 0.91, 0.31, 0, 1.22, 0.15, 0.49).rotation.z = 0.27
      pebble(b, i % 2 ? 0x16ad66 : 0x80ce3b, 2, 0.34, 0, 0.79, 0.088, 0.26).rotation.z = -0.56
      if (i % 2) pebble(b, 0xba692b, 0.32, -0.08, 0, 0.27)
    }
  } else
    for (let i = 0; i < 3; i++)
      pebble(
        base,
        [0x218d55, 0x50b333, 0xa4d342][i],
        sin(i * 4.7) * 0.55,
        2 + i * 0.61,
        0,
        1.32 - i * 0.14,
        1.38 - i * 0.1,
        1.1,
      )
}
function flowers(g, x, z, y = 0.22) {
  for (let i = 0; i < 5; i++) {
    const X = x + cos(1.257 * i) * 0.35,
      Z = z + sin(1.257 * i) * 0.29
    pebble(g, 0x56b648, X, y + 0.03, Z, 0.19, 0.15, 0.13)
    pebble(g, [0xffbb24, 0xffffe2, 0xf75c4f, 0xfef7ba, 0xff99b0][i], X, y + 0.14, Z, 0.12)
  }
}
export function cottage(g, c, style = 0) {
  box(g, 0xf7dcaa, 0, 1.31, 0, 4.32, 2.68, 3.67)
  box(g, tan, 0, 0.35, 0, 4.47, 0.52, 3.79)
  for (const s of sides) {
    box(g, c, s * 1.18, 3.25, 0, 2.96, 0.29, 4.32).rotation.z = -s * 0.484
    for (let i = 0; i < 5; i++)
      box(
        g,
        [0xffe3a2, c][i === 4 ? 0 : 1],
        s * (0.21 + i * 0.46),
        3.923 - i * 0.241,
        0,
        0.175,
        0.155,
        4.35,
      ).rotation.z = -s * 0.484
    for (const z of sides) {
      box(g, brown, s * 2.099, 1.64, z * 1.78, 0.16, 2.29, 0.18)
      box(g, cream, s * 1.32, 1.52, z * 1.854, 0.87, 1.12, 0.133)
      box(g, ink, s * 1.32, 1.52, z * 1.927, 0.72, 0.91, 0.085)
      box(g, white, s * 1.32, 1.52, z * 1.98, 0.064, 0.94, 0.06)
      box(g, white, s * 1.32, 1.52, z * 1.98, 0.74, 0.07, 0.06)
      box(g, c, s * 1.32, 2.14, z * 1.94, 1.09, 0.15, 0.37)
      box(g, teal, s * 2.16, 1.68, z * 0.7, 0.07, 0.87, 0.8)
    }
    for (let j = 0; j < 6; j++)
      box(g, 0xffca71, 0, 2.65 + j * 0.203, s * 1.79, 4.29 - j * 0.65, 0.21, 0.11)
    box(g, style === 3 ? teal : brown, 0, 1.04, s * 1.86, 1.08, 2.06, 0.172)
    box(g, cream, 0, 1.48, s * 1.96, 0.63, 0.41, 0.073)
    pebble(g, sun, 0.39, 0.98, s * 2, 0.08)
    for (let j = 0; j < 7; j++)
      box(g, j % 2 ? cream : c, (j - 3) * 0.27, 2.336, s * 2.16, 0.275, 0.125, 0.8).rotation.x =
        0.22 * s
    disc(g, ink, 0, 3.14, s * 1.93, 0.36, 0.15)
    disc(g, sun, 0, 3.14, s * 2.018, 0.252, 0.067)
  }
  box(g, brown, 1.48, 3.78, -0.95, 0.52, 1.7, 0.6)
  box(g, cream, 1.48, 4.59, -0.95, 0.71, 0.24, 0.72)
}
export function mailbox(p, x, y, z, size = 1) {
  const g = group(p, x, y, z)
  g.scale.setScalar(size)
  rod(g, navy, [0, 0, 0], [0, 1.21, 0], 0.119)
  box(g, tile, 0, 1.47, 0, 0.83, 0.71, 0.75, 0.117)
  box(g, ink, 0, 1.6, 0.38, 0.55, 0.125, 0.04)
  box(g, cream, 0, 1.347, 0.38, 0.43, 0.21, 0.041)
  rod(g, navy, [0.42, 1.42, 0], [0.42, 2.12, 0], 0.04)
  box(g, sun, 0.548, 2.05, 0, 0.315, 0.21, 0.066)
  return bake(g, true)
}
export function beacon(g) {
  for (let i = 0; i < 6; i++)
    rod(
      g,
      i % 2 ? tile : cream,
      [0, i * 1.53, 0],
      [0, (i + 1) * 1.53, 0],
      2.05 - i * 0.196,
      2.05 - (i + 1) * 0.196,
      12,
    )
  rod(g, navy, [0, 9.1, 0], [0, 9.42, 0], 1.74)
  rod(g, 0xffdb5b, [0, 9.42, 0], [0, 10.81, 0], 1.11)
  for (let i = 0; i < 8; i++)
    rod(
      g,
      ink,
      [cos(i * 0.785), 9.31, sin(i * 0.785)],
      [cos(i * 0.785), 10.86, sin(i * 0.785)],
      0.072,
    )
  rod(g, tile, [0, 10.81, 0], [0, 11.87, 0], 1.59, 0.12)
  rod(g, ink, [0, 11.3, 0], [0, 12.55, 0], 0.064)
  ball(g, sun, 0, 12.55, 0, 0.183)
  box(g, navy, 0, 1.26, 1.935, 1.14, 2.42, 0.21)
}
export function sailBoat(g, size) {
  const hull = group(g)
  hull.scale.setScalar(size)
  box(hull, cream, 0, 0.14, 0, 3.58, 0.69, 1.51, 0.29)
  box(hull, tile, 0, 0.36, 0, 3.7, 0.26, 1.55, 0.12)
  rod(hull, brown, [0, 0.21, 0], [0, 4.86, 0], 0.047)
  for (let j = 0; j < 17; j++) {
    box(
      hull,
      white,
      -0.102 - (16 - j) * 0.047,
      0.89 + j * 0.22,
      0,
      0.13 + (16 - j) * 0.094,
      0.226,
      0.096,
    )
    box(
      hull,
      j > 9 || j < 6 ? sun : tile,
      0.15 + (16 - j) * 0.032,
      0.99 + j * 0.19,
      0,
      0.13 + (16 - j) * 0.064,
      0.194,
      0.096,
    )
  }
  return bake(g, true)
}
function building(g, i) {
  if (i === 5) {
    beacon(g)
    return
  }
  if (i === 6 || i === 8) {
    rod(g, cream, [0, 0, 0], [0, 6.2, 0], 2.35, 1.58, 10)
    rod(g, roofs[i], [0, 6.2, 0], [0, 8.45, 0], 2.3, 0.08, 10)
    box(g, brown, 0, 1.04, 2.21, 1.21, 2.11, 0.19)
    if (i === 8)
      for (let j = 0; j < 4; j++) {
        const face = group(g, 0, 4.81, 0)
        face.rotation.y = (j * PI) / 2
        disc(face, navy, 0, 0, 1.88, 1.38, 0.3)
        disc(face, cream, 0, 0, 2.06, 1.197, 0.06)
        box(face, navy, 0, 0.384, 2.14, 0.112, 0.86, 0.096)
        box(face, navy, 0.271, 0.16, 2.14, 0.72, 0.11, 0.096).rotation.z = 0.55
        for (let k = 0; k < 12; k++)
          pebble(face, ink, cos((k * PI) / 6) * 1.026, sin((k * PI) / 6) * 1.026, 2.144, 0.055)
      }
  } else if (i === 3) {
    box(g, 0xffb96b, 0, 2, 0, 5.5, 4, 4.5)
    ball(g, roofs[3], 0, 4, 0, 2.84, 2.34, 2.5)
    for (let k = 0; k < 4; k++) {
      let turn = group(g)
      turn.rotation.y = (k * PI) / 2
      box(turn, 0x244973, 0, 1.67, 2.22, 1.71, 3.36, 0.17)
      for (let s of sides) rod(turn, cream, [s * 1.67, 0, 2.2], [s * 1.67, 4, 2.2], 0.33)
    }
    box(g, cream, 0, 4, 0, 6, 0.46, 5.17)
    rod(g, navy, [0, 6.3, 0], [0, 7.32, 0], 0.099)
    ball(g, sun, 0, 7.44, 0, 0.28)
  } else if (i === 9 || i === 4) {
    for (let s of sides) post(g, s * 2.14, 0, 4.9)
    box(g, roofs[i], 0, 4.3, 0, 4.64, 1.03, 0.26)
    for (let j = 0; j < 8; j++)
      box(g, j % 2 ? white : tile, -1.96 + j * 0.56, 4.276, 0.149, 0.51, 0.35, 0.05)
    ring(g, cream, 0, 2.8, 0, 1.14, 0.184)
  } else {
    cottage(g, roofs[i])
    if (i === 0 || i === 7) {
      const sign = group(g, 0, 3.39, 2.24)
      box(sign, 0xfffaf0, 0, 0, 0, 1.49, 0.97, 0.13)
      for (let s of sides) rod(sign, 0xe63227, [0, -0.14, 0.1], [s * 0.7, 0.401, 0.1], 0.05)
      mailbox(g, -2.58, 0, 1.95, 1.34)
    }
  }
}
function project(g, kind) {
  switch (kind) {
    case 0:
    case 3:
      cottage(g, kind ? teal : tile, kind)
      break
    case 1:
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) flowers(g, i * 0.87, j * 0.87, 0.33)
      tree(g, 0, 0.05, 0, 0.94)
      break
    case 2:
      for (let i = 0; i < 9; i++) box(g, tan, 0, 0.17, i * 0.55 - 2, 4, 0.19, 0.51)
      sailBoat(g, 1).position.y = 0.44
      break
    case 4:
      building(g, 3)
      break
    case 5:
      for (let s of sides) post(g, s * 1.61, 0, 3.12)
      box(g, 0xff813f, 0, 0.77, 0, 3.7, 1.35, 2.1)
      for (let i = 0; i < 9; i++)
        box(g, i % 2 ? white : tile, -1.91 + i * 0.48, 3.21, 0, 0.482, 0.22, 2.83)
      for (let i = 0; i < 3; i++)
        rod(
          g,
          [0x32e6a3, sun, 0xf44a40][i],
          [i * 0.74 - 0.74, 1.5, 0.79],
          [i * 0.74 - 0.74, 2.08, 0.79],
          0.22,
        )
  }
}
function landscape(root) {
  const flat = group(root),
    foliage = []
  for (let [i, [x, z, r]] of islands.entries()) {
    const points = [],
      colors = [],
      indices = [],
      N = 104,
      K = 34
    for (let a = 0; a <= N; a++) {
      const h = (TAU * a) / N,
        length = islandRadius(i, h)
      for (let j = 0; j <= K; j++) {
        let rad = (length * j) / K
        const px = x + rad * cos(h),
          pz = z + rad * sin(h)
        let y = height(px, pz)
        const edge = length - rad
        const path = Math.min(
          Math.abs(px),
          Math.abs(pz),
          Math.abs(Math.hypot(px, pz) - 25),
          Math.abs(px + pz) * 0.72,
          Math.abs(px - pz) * 0.72,
        )
        const color = new T.Color(
          edge < 3 ? 0xffde96 : path < 2.55 ? 0xf7c982 : i === 2 ? 0x8bd9a6 : 0x9ecf58,
        )
        color.multiplyScalar(0.975 + rand(-0.08, 0.051))
        points.push(px, y, pz)
        colors.push(color.r, color.g, color.b)
        if (j && a) {
          const k = a * (K + 1) + j
          indices.push(k - K - 2, k - 1, k, k - K - 2, k, k - K - 1)
        }
      }
    }
    const surface = new T.BufferGeometry()
    surface.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    surface.setIndex(indices)
    surface.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    surface.computeVertexNormals()
    const ground = mesh(
      root,
      surface,
      mat(white, 0.91, 0, { vertexColors: true, side: T.DoubleSide }),
    )
    ground.castShadow = false
    for (let j = 0; j < 76; j++) {
      const a = (TAU * j) / 76,
        rad = islandRadius(i, a)
      if (!bridge(x + cos(a) * rad, z + sin(a) * rad))
        pebble(
          flat,
          0xf4cb88,
          x + cos(a) * (rad - 1.83),
          -0.78,
          z + sin(a) * (rad - 1.83),
          r * 0.057,
          0.78,
          r * 0.057,
        )
    }
    if (!i)
      for (const { x: px, z: pz, scale, palm } of forest) {
        const grove = group(root, px, height(px, pz) - 0.11, pz)
        tree(grove, 0, 0, 0, scale, palm)
        bake(grove, true)
        foliage.push(grove)
      }
    for (let j = 0; j < (i ? 30 : 145); j++) {
      const px = x + rand(-r, r),
        pz = z + rand(-r, r)
      if (coast(px, pz) < -1 && Math.min(Math.abs(px), Math.abs(pz)) > 2.9)
        flowers(flat, px, pz, height(px, pz) + 0.039)
    }
  }
  for (let i = 0; i < 2; i++) {
    const road = group(flat)
    road.rotation.y = (i * PI) / 2
    for (let j = 0; j < 34; j++) {
      const x = 42 + j * 0.745
      box(road, j % 2 ? 0xbd784a : 0xdc9059, x, 0.126, 0, 0.712, 0.24, 8.26)
      if (!(j % 3))
        for (let s of sides) {
          post(road, x, 4.07 * s, 1.4)
          if (j < 33) rod(road, cream, [x, 1.13, 4 * s], [x + 2.24, 1.13, 4 * s], 0.068)
        }
    }
  }
  for (let i = 0; i < 25; i++) {
    const a = (TAU * i) / 25,
      r = rand(136, 182)
    pebble(
      flat,
      i % 2 ? 0x4fb4a3 : 0x6bb5b4,
      r * cos(a),
      -6,
      r * sin(a),
      rand(21, 45),
      rand(16, 41),
      32,
    )
  }
  const arch = group(root, -12, 0, 38)
  for (let j = 0; j < 9; j++)
    pebble(
      arch,
      j % 2 ? 0x5c8090 : 0x527483,
      4 * cos((j * PI) / 8),
      0.15 + 6.06 * sin((j * PI) / 8),
      0,
      1.64,
      1.68,
      2.63,
    )
  bake(arch, true)
  foliage.push(arch)
  bake(flat, true)
  return foliage
}

// A shared renderer drives the open island and the side-view game.
export function seaScene(render, save, tint) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(44, 1, 0.14, 395),
    base = group(scene)
  randomSeed(66829)
  const hemi = new T.HemisphereLight(0xf4feff, 0xf7c993, 1.87)
  const sunLight = new T.DirectionalLight(0xfff0c7, 2.15)
  sunLight.castShadow = true
  sunLight.shadow.mapSize.setScalar(1024)
  Object.assign(sunLight.shadow.camera, {
    left: -18,
    right: 18,
    top: 18,
    bottom: -18,
    near: 0.4,
    far: 88,
  })
  sunLight.shadow.normalBias = 0.021
  sunLight.shadow.bias = -0.00045
  scene.add(hemi, sunLight, sunLight.target)
  scene.fog = new T.Fog(0xafedff, 47, 139)
  const sky = mesh(
    scene,
    new T.SphereGeometry(270, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { lo: { value: new T.Color(0xbde9ff) }, hi: { value: new T.Color(0x389dec) } },
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `varying vec3 v;uniform vec3 lo;uniform vec3 hi; void main(){vec3 d=normalize(v);float k=pow(max(0.,d.y),.56);float sun=pow(max(0.,dot(d,normalize(vec3(.4,.31,-1)))),500.);gl_FragColor=vec4(mix(lo,hi,k)+vec3(1.,.72,.27)*sun,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  sky.castShadow = false
  const ocean = mesh(
    scene,
    new T.PlaneGeometry(540, 540),
    new T.ShaderMaterial({
      uniforms: {
        u: { value: 0 },
        water: { value: new T.Color(0x10b8dd) },
        mist: { value: new T.Color(0xbde9ff) },
      },
      vertexShader:
        'varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}',
      fragmentShader: `varying vec3 world; uniform float u;uniform vec3 water;uniform vec3 mist;
 void main(){vec2 p=world.xz*.46;
 float a=sin(p.x*1.4+p.y*3.2+u)+sin(p.x*.67-p.y*4.1+u*1.1);
 float b=sin(p.y*13.+u*2.1+sin(p.x*1.36)*1.65)+cos(p.x*3.3+p.y*.6+u);
 float d=length(cameraPosition-world);
 vec3 base=water*(.81+a*.103+b*.028)+vec3(.73,.9,1.)*smoothstep(1.89,2.,b)*.73;
 gl_FragColor=vec4(mix(base,mist,smoothstep(25.,131.,d)),1.);
 #include <colorspace_fragment>
 }`,
    }),
    0,
    -0.445,
    0,
  )
  ocean.rotation.x = -PI / 2
  ocean.castShadow = false
  const foliage = landscape(base)
  const clouds = group(base),
    boats = []
  const nightsky = group(base)
  for (let i = 0; i < 285; i++) {
    const a = i * 2.411,
      d = rand(49, 83)
    pebble(nightsky, 0xfff8c9, d * cos(a), rand(8, 71), d * sin(a), rand(0.069, 0.193))
  }
  ball(nightsky, 0xffedab, 44, 25, -39, 4.82)
  bake(nightsky, false, false)
  nightsky.traverse((o) => {
    if (o.isMesh) o.material = new T.MeshBasicMaterial({ vertexColors: true, fog: false })
  })
  for (let j = 0; j < 28; j++) {
    let a = j * 2.4,
      x = cos(a) * 101,
      z = sin(a) * 101
    const y = rand(13, 34)
    for (let i = 0; i < 5; i++)
      pebble(
        clouds,
        0xfffaf0,
        x + i * 4,
        y + 2 * sin(i * 0.76),
        z + cos(i),
        rand(6, 11),
        rand(2.2, 5.4),
        5.4,
      )
  }
  bake(clouds, false, false)
  for (let j = 0; j < 13; j++) {
    let a = (j * TAU) / 13,
      x = cos(a) * 66,
      z = sin(a) * 61
    if (bridge(x, z) || coast(x, z) < 4) continue
    const boat = sailBoat(group(base, x, 0, z), 1.18)
    boat.rotation.y = a
    boats.push(boat)
  }
  const landmarks = poi.map(([, x, z], i) => {
    const root = group(base, x, height(x, z), z)
    const house = group(root)
    building(house, i)
    if (i === 0) house.rotation.y = -1.2
    if (i === 2) {
      for (let p = 1; p <= 3; p++) {
        const h = companion(house, p)
        h.g.position.set(-3.17 + p * 1.65, 0, 3.31)
        h.g.rotation.y = -0.92
        h.g.scale.setScalar(1.19)
      }
    }
    bake(house, true)
    return root
  })
  const blades = group(landmarks[6], 0, 5.21, 2.24)
  for (let i = 0; i < 4; i++) {
    let axis = group(blades)
    axis.rotation.z = (i * PI) / 2
    box(axis, brown, 0, 2.05, 0, 0.17, 4.23, 0.15)
    box(axis, cream, 0.37, 2.788, 0, 0.81, 2.69, 0.12)
    for (let j = 0; j < 6; j++) box(axis, tile, 0.369, 1.46 + 0.51 * j, 0.09, 0.83, 0.056, 0.063)
  }
  disc(blades, sun, 0, 0, 0, 0.36, 0.66)
  bake(blades, true)
  const projects = plots.map(([x, z]) => group(base, x, height(x, z), z))
  const orbs = gems.map(([, x, z], i) => {
    const a = group(base, x, 1.39, z)
    ring(a, 0xff8b18, 0, 0, 0, 0.69, 0.079, 32)
    const star = group(a)
    for (let s = 0; s < 5; s++) {
      const g = group(star)
      g.rotation.z = (s * TAU) / 5
      rod(g, 0xffdc28, [0, 0, 0], [0, 0.59, 0], 0.231, 0.041, 5)
    }
    pebble(a, cream, 0, 0, 0.11, 0.15)
    return bake(a, true)
  })
  const hero = group(scene),
    main = rider(hero),
    extra = !save.fleet?.selected && accessories(main.rig)
  main.setColor(tint)
  const type = save.fleet?.selected || 0,
    air = type >= 3
  const model = type ? vehicle(hero, main, type) : null
  const size = [0.59, 0.546, 0.45, 0.694, 0.679][type]
  hero.scale.setScalar(size)
  const shadow = mesh(
    scene,
    new T.CircleGeometry(1, 27),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.24,
      color: 0x274549,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -PI / 2
  shadow.scale.set(1.32, 0.43, 1)
  shadow.castShadow = false
  const marker = group(scene)
  rod(marker, 0xff482b, [0, -0.48, 0], [0, 0.19, 0], 0.025, 0.49, 4)
  ring(marker, white, 0, 0.21, 0, 0.39, 0.05).rotation.x = -PI / 2
  const streak = mat(sun)
  const trail = Array.from({ length: 10 }, () => pebble(scene, streak, 0, 0, 0, 0.11))
  let weather = -1,
    yaw = null,
    camPos = V(),
    look = V()
  const rain = group(scene)
  for (let k = 0; k < 306; k++)
    box(rain, 0xb2e5f3, rand(-18, 18), rand(-6, 24), rand(-18, 18), 0.022, 0.49, 0.022).rotation.z =
      0.155
  bake(rain)
  const palette = [
    [0x3f9fee, 0xc1f1ff, 0x039ed5, 0xffefa9, 2.1, 1.8],
    [0xf67177, 0xffcf97, 0x3677b0, 0xff9c4a, 2.95, 1.48],
    [0x1d1857, 0x635499, 0x153670, 0xffcff8, 1.13, 0.92],
    [0x5276a1, 0x9ad1dc, 0x307396, 0xb7c4f9, 1.6, 1.32],
    [0x22bdc5, 0xfff6e2, 0x008bbb, 0xffeaaa, 2.18, 1.86],
  ]
  function updatePlots() {
    projects.forEach((o, i) => {
      const kind = save.places[i]
      if (o.userData.kind === kind) return
      if (o.children.length) release(o)
      o.clear()
      o.userData.kind = kind
      if (kind >= 0) {
        project(o, kind)
        o.scale.setScalar(kind === 4 ? 0.55 : 0.81)
      } else {
        o.scale.setScalar(1)
        box(o, 0xceb773, 0, 0.028, 0, 4.07, 0.066, 3.97)
        for (let s of sides) for (let t of sides) post(o, s * 1.92, t * 1.91, 0.69)
        for (let j = 0; j < 2; j++)
          box(o, cream, 0, 0.13, 0, j ? 0.31 : 1.66, 0.092, j ? 1.66 : 0.31)
      }
      bake(o, true)
    })
  }
  const cameraObstacles = [...landmarks, ...foliage, ...projects]
  const ray = new T.Ray(),
    probe = V(),
    cut = V(),
    start = V()
  let pitch = 0,
    arm = 1
  const endpoint = V(),
    bearing = V(),
    nearby = []
  function fitCamera(focus, building, custom, dt) {
    if (building || custom) {
      for (const o of cameraObstacles) o.visible = true
      pitch = 0
      arm = 1
      return
    }
    start.copy(hero.position)
    start.y += 1.42
    nearby.length = 0
    for (const o of cameraObstacles) {
      o.visible = true
      if (o.position.distanceToSquared(start) > 27 * 27) continue
      if (!o.userData.box || o.userData.boxKind !== o.userData.kind) {
        o.updateWorldMatrix(true, true)
        o.userData.box = new T.Box3().setFromObject(o, true).expandByScalar(0.48)
        o.userData.boxKind = o.userData.kind
        if (o === landmarks[6])
          o.userData.box.expandByPoint(V(4.84, 10.15, 31.1)).expandByPoint(V(-4.84, 1, 31.1))
      }
      nearby.push(o)
    }
    // Move the camera along an arc above the rider. The padded AABB includes
    // the near clipping plane, both when pulling in and on the way back out.
    bearing.subVectors(cam.position, start)
    const distance = Math.max(8, bearing.length())
    const baseAngle = Math.max(0.31, Math.asin(clamp(bearing.y / distance, -1, 1)))
    bearing.y = 0
    if (bearing.lengthSq() < 0.001) bearing.set(-cos(hero.rotation.y), 0, sin(hero.rotation.y))
    bearing.normalize()
    function placeAt(a, d = distance) {
      endpoint.copy(start).addScaledVector(bearing, d * cos(a))
      endpoint.y += d * sin(a)
      return endpoint
    }
    function limitAt(a) {
      placeAt(a)
      ray.set(start, probe.subVectors(endpoint, start).normalize())
      let span = distance
      for (const o of nearby) {
        const box = o.userData.box
        if (box.containsPoint(start)) continue
        if (ray.intersectBox(box, cut)) span = Math.min(span, cut.distanceTo(start) - 0.24)
      }
      return span
    }
    const minimum = cam.aspect < 0.9 ? 10.15 : 7.25
    let angle = baseAngle
    // Close obstacles need elevation. Distant obstacles just shorten the boom.
    for (; angle < 1.27; angle += 0.045) if (limitAt(angle) >= minimum) break
    angle = Math.min(1.28, angle)
    pitch = !dt || pitch < angle ? angle : angle + (pitch - angle) * Math.exp(-dt * 3.45)
    const goal = clamp(limitAt(pitch) / distance, Math.min(1, minimum / distance), 1)
    arm = !dt || goal < arm ? goal : goal + (arm - goal) * Math.exp(-dt * 3.9)
    cam.position.copy(placeAt(pitch, distance * arm))
    // At a corner the target may already be inside the loose envelope of a
    // sloped roof. Enforce camera clearance separately, even for hidden meshes.
    for (const o of nearby) {
      const b = o.userData.box
      if (b.containsPoint(cam.position)) cam.position.y = b.max.y + 0.33
    }
    const blend = clamp((pitch - baseAngle) * 1.85 + 1 - arm, 0, 0.94)
    cam.lookAt(probe.copy(focus).lerp(start, blend))
    // Only obstructing geometry between the lens and the rider can be culled.
    for (const o of nearby) {
      const box = o.userData.box
      if ((o.position.x - start.x) * bearing.x + (o.position.z - start.z) * bearing.z <= 0) continue
      for (const forward of [-1.36, 0, 1.31]) {
        if (!o.visible) break
        for (const y of [0.23, 1.44, 2.8]) {
          const target = probe.set(
            hero.position.x + cos(hero.rotation.y) * forward,
            hero.position.y + y,
            hero.position.z - sin(hero.rotation.y) * forward,
          )
          const d = cam.position.distanceTo(target)
          ray.set(cam.position, target.sub(cam.position).normalize())
          if (ray.intersectBox(box, cut) && cut.distanceTo(cam.position) < d - 0.08) {
            o.visible = false
            break
          }
        }
      }
    }
  }
  function draw(r, dt, aim = -1, building = false, custom = null) {
    updatePlots()
    const t = r.time,
      w = save.weather
    if (w !== weather) {
      weather = w
      const [hi, lo, water, light, s, h] = palette[w]
      sky.material.uniforms.hi.value.setHex(hi)
      sky.material.uniforms.lo.value.setHex(lo)
      ocean.material.uniforms.water.value.setHex(water)
      ocean.material.uniforms.mist.value.setHex(lo)
      sunLight.color.setHex(light)
      sunLight.intensity = s
      hemi.intensity = h
      scene.fog.color.setHex(lo)
      scene.background = new T.Color(lo)
    }
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
    const ground = height(r.x, r.z),
      a = r.h
    if (model) model.update(t, r.roll / size, 0, r.turn, !!r.dash)
    else main.update(t, r.roll / 0.59, r.y * 0.43, r.v * 0.04)
    main.express({
      time: t,
      options: { goldHat: save.awards.master },
      cargo: !type && save.pack ? 1 : 0,
      pack: save.pack,
    })
    if (!type) extra.show(save, t, Math.abs(r.v) / 13)
    const ax = cos(a) * 0.6726,
      az = -sin(a) * 0.6726
    const rear = height(r.x - ax, r.z - az),
      front = height(r.x + ax, r.z + az)
    hero.position.set(r.x, Math.max(ground, (rear + front) * 0.5) + r.y + 0.037, r.z)
    hero.rotation.z = Math.atan2(front - rear, 1.3452)
    hero.rotation.order = 'YXZ'
    hero.rotation.y = a
    hero.rotation.x = r.lean
    if (type === 2) hero.rotation.x = 0
    if (air) {
      hero.position.y = 16 + r.y + 0.165 * sin(t * 2.36)
      hero.rotation.z = ((r.high ? 9 : 0) - r.y) * 0.018
    }
    shadow.visible = !air
    if (type === 2) shadow.scale.set(1.22, 0.713, 1)
    shadow.position.set(r.x, ground + 0.089, r.z)
    shadow.rotation.z = a
    if (yaw == null || dt === 0) yaw = a
    yaw += Math.atan2(sin(a - yaw), cos(a - yaw)) * (1 - Math.exp(-dt * 5.5))
    const offset = r.orbit || 0,
      dist = cam.aspect < 0.9 ? 14 : 11.5
    const view = yaw + offset
    const to = V(r.x + cos(yaw) * 2, ground + 1.3 + r.y * 0.29, r.z - sin(yaw) * 2)
    const from = V(
      r.x - dist * cos(view),
      ground + (cam.aspect < 0.9 ? 8.2 : 5.8),
      r.z + dist * sin(view),
    )
    if (air) {
      to.y = hero.position.y - 1.56
      from.y = hero.position.y + (cam.aspect < 0.9 ? 8.7 : 7.7)
    }
    if (building) {
      from.set(-26, 23, 37)
      to.set(-22, 0, 18)
    }
    if (custom) {
      from.fromArray(custom.from)
      to.fromArray(custom.to)
    }
    const lerp = dt > 0 && !custom && camPos.length() > 0 ? 1 - Math.exp(-dt * 10) : 1
    camPos.lerp(from, lerp)
    look.lerp(to, lerp)
    cam.position.copy(camPos)
    cam.lookAt(look)
    fitCamera(look, building || air, custom, dt)
    cam.updateMatrixWorld()
    sky.position.copy(camPos)
    nightsky.position.copy(camPos)
    nightsky.visible = w === 2
    sunLight.position.set(r.x + 14, 31, r.z + 8)
    sunLight.target.position.set(r.x, 0, r.z)
    ocean.material.uniforms.u.value = t
    blades.rotation.z = -t * (w === 4 ? 2.1 : 0.86)
    clouds.rotation.y = t * (w === 4 ? 0.008 : 0.002)
    boats.forEach((boat, j) => {
      boat.position.y = -0.14 + 0.112 * sin(2.26 * t + j)
      boat.rotation.z = 0.135 * sin(t * 1.85 + j)
    })
    rain.visible = w === 3
    rain.position.set(r.x, 7 - ((t * 18) % 12), r.z)
    orbs.forEach((o, i) => {
      o.visible = !(save.collection & (1 << i))
      o.position.y = 1.29 + 0.21 * sin(2.9 * t + i)
      o.rotation.y = t * 1.4 + i
    })
    trail.forEach((o, i) => {
      o.visible = !!save.trail && Math.abs(r.v) > 4
      if (o.visible) {
        const d = ((i * 0.39 + t * 7) % 3.9) + 1
        o.position.set(
          r.x - d * cos(a),
          hero.position.y + (air ? 0.89 : 0.28) + 0.2 * sin(8 * t + i),
          r.z + d * sin(a),
        )
        o.scale.setScalar((0.156 * (5 - d)) / 4)
        o.material.color.setHex([sun, 0xffdc47, 0x38ecff, 0xff799d][save.trail])
      }
    })
    marker.visible = !!aim && typeof aim === 'object'
    if (marker.visible) marker.position.set(aim[1], 2.52 + sin(t * 4) * 0.26, aim[2])
    render.render(scene, cam)
  }
  function projectToScreen(x, y, z) {
    return V(x, y, z).project(cam)
  }
  return {
    draw,
    projectToScreen,
    dispose: () => {
      sunLight.shadow.dispose()
      release(scene)
    },
    main,
    hero,
    cameraObstacles,
    cam,
    scene,
  }
}
export function release(root) {
  const geo = new Set(),
    materials = new Set()
  root.traverse((o) => {
    if (o.isMesh) {
      if (o.isInstancedMesh) o.dispose()
      geo.add(o.geometry)
      materials.add(o.material)
    }
  })
  for (let g of geo) if (![cube, sphere, cyl, low].includes(g)) g.dispose()
  for (let m of materials)
    if (m.isShaderMaterial || m.isMeshBasicMaterial || m.vertexColors) m.dispose()
}
