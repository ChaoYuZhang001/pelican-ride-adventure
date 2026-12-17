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

// Sky, ocean and layered scenery. The near world scrolls one-to-one with
// the rider. Distant objects wrap well outside the active frustum.
const palettes = [
  ['#d9f9ff', '#0c98ee', '#095ecf', '#23d4c7', '#169cd8', 0xbee6f5, 0xfff8e7, 0x67b7ba],
  ['#ffeadd', '#ffadbb', '#747bcc', '#f6b6b6', '#889bcd', 0xffe1d7, 0xfffaf4, 0xb884ab],
  ['#c4fbe8', '#55b6d6', '#153895', '#209c86', '#147b87', 0xbde8db, 0xc9ffdc, 0x488373],
  ['#b1e0fc', '#354891', '#131757', '#68b9da', '#344f94', 0xabc0eb, 0xdce6ff, 0x6375b4],
  ['#ca83ba', '#363581', '#130d42', '#514592', '#171f62', 0x8160a4, 0xf0b2e4, 0x675498],
  ['#fff1d3', '#47cdeb', '#164ca9', '#caf1ff', '#7dcee9', 0xd7f9ff, 0xffffed, 0x80c5da],
]
export function backdrop(scene, idx, menu = false) {
  const env = group(scene),
    scroll = [],
    birds = []
  randomSeed(idx * 4931 + 768)
  const colors = palettes[idx],
    night = idx === 3 || idx === 4
  scene.parent.fog = new T.FogExp2(
    colors[5],
    menu ? 0.0083 : idx === 2 ? 0.0175 : night ? 0.0094 : 0.012,
  )
  function rolling(g, x, dist, speed = 1) {
    g.position.x = x
    scroll.push({ g, x, dist, speed })
  }
  const uniform = (s) => ({ value: new T.Color(s).convertLinearToSRGB() })

  const sky = mesh(
    env,
    new T.SphereGeometry(330, 48, 32),
    new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        aurora: { value: idx === 3 ? 1 : 0 },
        night: { value: night ? 1 : 0 },
        A: uniform(colors[0]),
        B: uniform(colors[1]),
        C: uniform(colors[2]),
      },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;
uniform float time,aurora,night;
uniform vec3 A,B,C;
void main(){vec3 d=normalize(v);
float h=smoothstep(-.06,.36,d.y);
vec3 c=mix(A,B,pow(h,.55));
c=mix(c,C,smoothstep(.28,.75,d.y));
if(night>0.5){
 float a=atan(d.x,-d.z),y=d.y;
 float g=y-.22-.074*sin(a*7.+time*.23)-.03*sin(a*13.+time*.39);
 c+=vec3(.09,.39,.24)*exp(-abs(g)*14.)*(.77+.23*sin(221.*a+time))*aurora;
 vec2 cells=vec2(a,y)*53.,grid=floor(cells);
 float n=fract(sin(dot(grid,vec2(41.7,23.9)))*8132.);
 c+=smoothstep(.12,.34,y)*step(.94,n)*(1.-smoothstep(.0,.1,length(fract(cells)-.5)))*(.7+.24*sin(31.*n+time));
 }
 gl_FragColor=vec4(c,1.);}`,
    }),
  )
  sky.castShadow = false
  const seaMat = new T.ShaderMaterial({
    uniforms: {
      A: uniform(colors[3]),
      B: uniform(colors[4]),
      C: uniform(colors[0]),
      t: { value: 0 },
      d: { value: 0 },
    },
    vertexShader: `varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,
    fragmentShader: `varying vec3 v;uniform float t,d; uniform vec3 A,B,C;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
float dst=distance(cameraPosition,v);
vec2 p=v.xz+vec2(d,0.);
float n=noise(p*vec2(.24,.8)+.18*t);
vec3 c=mix(A,B,smoothstep(4.,57.,dst+n*15.));
float a=noise(p*vec2(.91,4.)+vec2(.33*t,n*2.))*.66+noise(p*vec2(.56,3.1)-.44*t)*.34;
c+=.12*(n-.4)+smoothstep(.52,.73,a)*.066;
c=mix(c,mix(A,vec3(1.),.78),smoothstep(.73,.865,a)*.78);
c=mix(c,C,smoothstep(44.,195.,dst));
gl_FragColor=vec4(c,1.);}`,
  })
  const sea = mesh(env, new T.PlaneGeometry(560, 560), seaMat, 0, menu ? -0.72 : -2.55, 0)
  sea.rotation.x = -PI / 2
  sea.castShadow = false

  function coast(x, z, scale, tower) {
    let p = group(env, 0, menu ? -0.87 : -2.67, z)
    p.scale.setScalar(scale)
    pebble(p, 0x769a65, 0, 0.21, 0, 8.8, 2.3, 4.61)
    pebble(p, 0x9bc153, 0, 1, 0, 6.82, 1.69, 4.3)
    for (let i = 0; i < 41; i++) {
      let a = rand(0, TAU)
      let rock = pebble(
        p,
        pick([0x617b80, 0x929382, 0xa9a492, 0x73929a]),
        cos(a) * rand(6.2, 9.67),
        -0.25,
        sin(a) * 4.15,
        rand(0.65, 2.03),
        rand(0.66, 1.93),
        rand(1, 2),
      )
      rock.rotation.z = rand(-0.73, 0.73)
    }
    for (let i = 0; i < 14; i++) {
      let u = pick([-1, 1]) * rand(2.43, 6.4),
        v = rand(-1.5, 1.5)
      pebble(
        p,
        pick([0x237e65, 0x2e8361, 0x579750]),
        u,
        2.32 - abs(u) * 0.1,
        v,
        0.479,
        rand(0.84, 2.43),
        0.521,
      )
    }
    if (tower) {
      let towerRed = 0xec4126
      for (let i = 0; i < 5; i++) {
        let y = 2.51 + i * 1.21
        rod(
          p,
          i % 2 ? towerRed : snow,
          [0, y, 0],
          [0, y + 1.21, 0],
          1.297 - 0.11 * i,
          1.187 - 0.11 * i,
          36,
        )
        if (!(i % 2))
          for (let j = 0; j < 4; j++)
            box(
              p,
              navy,
              0,
              y + 0.577,
              0,
              j % 2 ? 0.27 : 2.563 - i * 0.22,
              0.537,
              j % 2 ? 2.563 - i * 0.22 : 0.27,
            )
      }
      rod(p, navy, [0, 8.51, 0], [0, 8.84, 0], 1.01, 1.188, 36)
      rod(p, 0xffda78, [0, 8.84, 0], [0, 10.09, 0], 0.705)
      for (let i = 0; i < 10; i++) {
        let a = (i * TAU) / 10
        rod(
          p,
          navy,
          [0.711 * cos(a), 8.84, 0.711 * sin(a)],
          [0.711 * cos(a), 10.09, 0.711 * sin(a)],
          0.048,
        )
        rod(p, navy, [1.12 * cos(a), 8.84, 1.12 * sin(a)], [1.12 * cos(a), 9.43, 1.12 * sin(a)], 0.033)
      }
      ring(p, navy, 0, 9.43, 0, 1.12, 0.047).rotation.x = PI / 2
      rod(p, towerRed, [0, 10, 0], [0, 10.93, 0], 1.046, 0.064, 32)
      rod(p, navy, [0, 10.72, 0], [0, 11.66, 0], 0.059)
      box(p, snow, 2.33, 2.88, 1, 2.54, 1.422, 1.806)
      rod(p, towerRed, [2.33, 3.55, 1], [2.33, 4.48, 1], 1.82, 0.03, 4).scale.z = 1.62
      box(p, navy, 2.58, 2.94, 1.913, 0.49, 1, 0.078)
    }
    bake(p, false, false)
    rolling(p, x, 220, menu ? 0.064 : 0.38)
  }
  function sail(x, z, sc, hue) {
    let p = group(env, 0, menu ? -0.7 : -2.52, z)
    p.scale.setScalar(sc)
    ball(p, navy, 0, 0.18, 0, 1.38, 0.285, 0.43)
    ball(p, snow, 0, 0.325, 0, 1.42, 0.209, 0.442)
    rod(p, leather, [0, 0.337, 0], [0, 3.989, 0], 0.036)
    for (let s of sides) {
      let g = new T.BufferGeometry()
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [
            0.086 * s,
            0.722,
            0,
            0.086 * s,
            s < 0 ? 3.93 : 3.51,
            0,
            1.26 * s,
            0.722,
            0,
            0.422 * s,
            1.69,
            0.237,
          ],
          3,
        ),
      )
      g.setIndex([0, 1, 3, 1, 2, 3, 2, 0, 3])
      g.computeVertexNormals()
      mesh(p, g, mat(s < 0 ? white : hue, 0.82, 0, { side: T.DoubleSide }))
    }
    bake(p, false, false)
    rolling(p, x, 125, menu ? 0.24 : 0.61)
  }

  const far = group(env)
  for (let i = 0; i < 32; i++) {
    const x = -174 + i * 11.1 + rand(-3, 3),
      y = rand(7, night ? 21 : 15)
    if (idx === 3) {
      rod(far, colors[7], [x, -5, -85], [x, y, -85], rand(13, 26), 0.18, 7)
      rod(far, 0xc2eaff, [x, y - 5, -85], [x, y + 0.5, -85], 6, 0.12, 7)
    } else pebble(far, colors[7], x, -6, rand(-114, -76), rand(13, 30), y, rand(10, 24))
  }
  bake(far, false, false)
  const cloudMat = new T.MeshStandardMaterial({
    color: colors[6],
    roughness: 1,
    fog: true,
    emissive: night ? 0x251f3f : 0x7bbbf1,
    emissiveIntensity: night ? 0.29 : 0.43,
  })
  for (let i = 0; i < 17; i++) {
    let p = group(env, 0, rand(9, 32), rand(-103, -78))
    p.scale.setScalar(rand(0.44, 1.04))
    pebble(p, cloudMat, 0, 0, 0, 11, 1.24, 4)
    for (let j = -2; j <= 2; j++)
      pebble(
        p,
        cloudMat,
        j * 3.64,
        rand(0.3, 1.66),
        rand(-1, 1),
        rand(3, 5),
        rand(2.4, 5.42) - abs(j) * 0.55,
        4,
      )
    bake(p, false, false)
    rolling(p, (i - 8) * 17, 289, 0.13)
  }
  for (let i = 0; i < 7; i++) {
    let g = group(env, 0, rand(5.9, 12.5), rand(-31, -16)),
      flap = []
    let m = i % 2 ? 0x326178 : 0xffffff
    for (let s of sides) {
      let o = group(g)
      tube(
        o,
        m,
        [
          [0, 0, 0],
          [0.177 * s, 0.178, 0],
          [0.439 * s, 0.215, 0.058],
          [0.69 * s, 0.138, 0.185],
        ],
        0.035,
        9,
      )
      flap.push(o)
    }
    g.scale.setScalar(rand(0.44, 1))
    birds.push({ g, flap })
    rolling(g, rand(-34, 23), 96, menu ? 0.31 : 0.72)
  }
  if (idx === 0) {
    coast(menu ? -22 : 17, -53, menu ? 0.95 : 1.06, true)
    coast(-57, -61, 1.48, false)
    coast(67, -64, 1.273, false)
    coast(103, -59, 1.07, true)
    sail(-24, -31, 1.06, 0xff5030)
    sail(16, -33, 0.96, 0xffb021)
    sail(2, -24, 0.67, 0xff6530)
    sail(-46, -39, 1.16, 0xffaa32)
  }
  const lights = mat(idx === 4 ? 0xffac6c : 0xffd67d, 0.45, 0, {
    emissive: 0xffc684,
    emissiveIntensity: 0.68,
  })
  function tree(p, x, y, z, h) {
    rod(p, 0x653e3a, [x, y, z], [x, y + h * 0.7, z], (0.14 * h) / 4, 0.074, 8)
    if (idx === 1) {
      for (let j = 0; j < 8; j++) {
        const a = j * 2.38
        pebble(
          p,
          pick([0xe8729f, 0xffb2c7, 0xfd8fa8, 0xffcbd5]),
          x + cos(a) * h * 0.237,
          y + h * (0.8 + j * 0.026),
          z + sin(a) * h * 0.237,
          h * 0.31,
          h * 0.231,
          h * 0.275,
        )
      }
    } else {
      for (let j = 0; j < 3; j++) {
        let r = h * (0.27 - j * 0.054),
          t = y + h * (j * 0.19 + 0.25)
        rod(
          p,
          idx === 3 ? 0x274d79 : pick([0x07736b, 0x0f8168, 0x3b9d56, 0x1a6752]),
          [x, t, z],
          [x, t + h * 0.456, z],
          r,
          0.036,
          9,
        )
        if (idx === 3)
          rod(p, 0xe5f7ff, [x, t + h * 0.055, z], [x, t + h * 0.483, z], r * 0.977, 0.03, 9)
      }
    }
  }
  function pagoda(p, x, y, z, h) {
    for (let j = 0; j < h; j++) {
      let size = 3 - j * 0.34,
        t = y + j * 1.58
      box(p, 0xffead3, x, t + 0.69, z, size * 1.52, 1.5, 3.2)
      for (let s of sides) box(p, 0xb12e29, x + s * size * 0.74, t + 0.74, z + 1.57, 0.19, 1.5, 0.19)
      for (let i = -1; i < 2; i++) box(p, lights, x + i * 0.92, t + 0.73, z + 1.605, 0.57, 0.87, 0.06)
      let roof = rod(p, 0x563550, [x, t + 1.33, z], [x, t + 2.3, z], size * 1.53, size * 0.71, 4)
      roof.rotation.y = PI / 4
      roof.scale.z *= 0.765
    }
    rod(p, 0x7e4357, [x, y + h * 1.58, z], [x, y + h * 1.58 + 1.8, z], 0.21, 0.025)
  }
  if (idx === 5) {
    for (let i = 0; i < 9; i++) {
      const p = group(env, 0, rand(-4, 6), rand(-46, -23))
      const h = rand(3.9, 8)
      rod(p, 0x9297b1, [0, -h * 0.91, 0], [0, -0.28, 0], 0.58, h * 0.89, 9)
      pebble(p, 0x77d9b9, 0, -0.23, 0, h, 0.98, h * 0.69)
      for (let j = 0; j < 8; j++) {
        let angle = j * 2.43
        pebble(
          p,
          cloudMat,
          Math.sin(angle) * h * 0.87,
          -1.2,
          Math.cos(angle) * h * 0.46,
          2.42,
          1.22,
          1.36,
        )
      }
      for (let j = -1; j <= 1; j++) {
        const x = j * 2.3,
          t = rand(2.7, 4.1)
        rod(p, 0xfffacd, [x, 0.42, 0], [x, t, 0], 1.04, 0.95, 12)
        rod(p, i % 2 ? 0x17abb5 : 0xf39f38, [x, t, 0], [x, t + 2.08, 0], 1.31, 0.04, 12)
        pebble(p, 0xffcd65, x, t + 2.08, 0, 0.202)
        box(p, 0x08778b, x, t - 0.79, 0.95, 0.413, 0.82, 0.072, 0.056)
      }
      for (let s of sides) tree(p, s * h * 0.69, 0.49, 1.08, 3.64)
      bake(p, false, false)
      rolling(p, (i - 4) * 21, 189, 0.46)
    }
    for (let j = 0; j < 8; j++) {
      const cloud = group(env, 0, -1.67, rand(-20, -5))
      for (let z = 0; z < 6; z++)
        pebble(cloud, cloudMat, z * 1.91, rand(-1.4, 0.49), 0, 3.06, rand(1.3, 2), 2.94)
      bake(cloud, false, false)
      rolling(cloud, j * 12, 96, 0.79)
    }
  }
  if (idx > 0 && idx < 5) {
    for (let i = 0; i < 10; i++) {
      let p = group(env, 0, -2.85, rand(-38, -26))
      if (idx === 4) {
        for (let j = 0; j < 5; j++) {
          const x = -5 + j * 2.63,
            h = rand(6, 19),
            z = rand(-8, 0),
            c = pick([0x241949, 0x24336a, 0x4c3a7f, 0x272456])
          box(p, c, x, h * 0.5, z, 2.39, h, 3.5)
          for (let k = 0; k < 10; k++)
            for (let l = -1; l <= 1; l++) {
              if (rand() < 0.39) continue
              box(
                p,
                pick([lights, 0x8cb3ff, 0xd484fb]),
                x + l * 0.58,
                1.5 + (k * (h - 2)) / 10,
                z + 1.762,
                0.347,
                0.26,
                0.05,
              )
            }
          box(p, pick([0x6be6ff, 0xff5fae, lights]), x, h - 0.16, z, 2.424, 0.17, 3.54)
          if (j % 2) rod(p, 0x434479, [x, h, z], [x, h + 1.96, z], 0.075)
        }
      } else {
        pebble(p, [0, 0x7a7e56, 0x437e63, 0x799dcc][idx], 0, -1, 0, 10, 2.6, 6)
        pebble(p, [0, 0x99b768, 0x78aa55, 0xd1f2fc][idx], 0, 0.16, 0, 8.8, 1.869, 5.8)
        if (idx === 1) pagoda(p, 0, 1.8, -0.5, 2 + (i % 3))
        if (idx === 3 && i % 2) {
          box(p, 0x875249, 0, 3.0, 1, 5, 2.95, 3)
          for (let x of [-1.52, 0, 1.52]) box(p, lights, x, 3.1, 2.53, 0.88, 1.057, 0.06)
          for (let s of sides)
            box(p, 0xf6faff, s * 1.31, 5.087, 1, 3.65, 0.41, 4.14).rotation.z = -s * 0.54
          box(p, 0x944941, 1.8, 5.41, 0, 0.736, 2, 0.8)
        }
        if (idx === 2 && i % 3 === 0) {
          rod(p, 0xc89c69, [0, 2, 0], [0, 6.5, 0], 1.25, 1.12)
          pebble(p, 0xde462e, 0, 6, 0, 3.2, 2.61, 3.2)
          box(p, lights, 0, 3.7, 1.14, 1.12, 1.59, 0.13)
          for (let x of [-1, 1]) pebble(p, cream, x * 1.681, 7.23, 2.12, 0.43, 0.41, 0.21)
        }
        for (let j = 0; j < 13; j++) {
          const x = rand(-8.57, 8.57)
          if (abs(x) < 3.25 && idx !== 2) continue
          tree(p, x, 1.24, rand(-4, 3), rand(3.75, idx === 2 ? 11 : 7))
        }
      }
      bake(p, false, false)
      rolling(p, (i - 4) * 15, 150, 0.52)
    }
  }
  if (idx === 1) {
    sail(-9, -17, 0.93, 0xd45465)
    sail(28, -18, 0.72, 0xbd4959)
  }
  // A second, faster layer of little rocky landings with local foliage.
  if (idx > 0 && idx < 4)
    for (let j = 0; j < 5; j++) {
      let p = group(env, 0, -2.39, -12 - rand(0, 5))
      for (let i = 0; i < 11; i++)
        pebble(
          p,
          idx === 3 ? 0xb1cbda : 0x639278,
          rand(-5, 5),
          -0.2,
          rand(-1, 1),
          rand(1, 2.7),
          rand(0.9, 1.65),
          2,
        )
      for (let x of [-3, -1, 2.8]) tree(p, x, 0.85, 0, rand(2.1, 5.8))
      bake(p, false, false)
      rolling(p, j * 22, 110, 0.74)
    }
  let drift
  if (idx > 0) {
    let color = [0, 0xffc0d6, 0xffec5b, 0xf8ffff, 0x85ffff, 0xffec88][idx]
    drift = new T.InstancedMesh(low, new T.MeshBasicMaterial({ color }), idx === 3 ? 130 : 52)
    env.add(drift)
    drift.frustumCulled = false
  }
  let helper = new T.Object3D()
  return (t, x, camera) => {
    sky.position.copy(camera.position)
    sky.material.uniforms.time.value = t
    seaMat.uniforms.t.value = t
    seaMat.uniforms.d.value = x
    scroll.forEach(
      ({ g, x: start, dist, speed }) =>
        (g.position.x = mod(start - x * speed + dist * 0.5, dist) - dist * 0.5),
    )
    birds.forEach(({ g, flap }, i) => {
      flap[0].rotation.z = sin(t * 3 + i) * 0.437
      flap[1].rotation.z = -flap[0].rotation.z
    })
    if (drift) {
      for (let i = 0; i < drift.count; i++) {
        const v = sin(i * 2 + t),
          k = idx === 2 ? 0.069 + 0.036 * v : idx === 3 ? 0.057 : 0.08
        helper.position.set(
          mod(i * 7.93 - x * 0.82 + v, 46) - 18,
          idx === 2
            ? 2.7 + 2 * sin(i * 2.3) + 0.69 * v
            : mod(7 * i + 0.3 * v - t * (idx === 1 ? 1.26 : 2.58), 19) - 3,
          -8 + mod(3.14 * i, 11),
        )
        helper.rotation.set(i + v, i + t, i * 0.53 + t * 1.37)
        helper.scale.set(k, idx === 1 || idx === 4 ? k * 2.3 : k, k * 0.7)
        helper.updateMatrix()
        drift.setMatrixAt(i, helper.matrix)
      }
      drift.instanceMatrix.needsUpdate = true
    }
  }
}
