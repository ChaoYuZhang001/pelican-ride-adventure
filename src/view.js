import { ridingPose, contactY } from './contacts.js'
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
import { taleScene } from './tales.js'
import { accessories } from './companions.js'
import { rider } from './rider.js'
import { buildTrack } from './track.js'
import { actors } from './actors.js'
import { backdrop } from './backdrop.js'
import { course } from './course.js'
import { approach, objectY } from './physics.js'

export function makeView() {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 0.075, 408)
  const render = new T.WebGLRenderer({
    canvas: $('view'),
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  })
  render.shadowMap.enabled = true
  render.shadowMap.type = T.PCFSoftShadowMap
  const sun = new T.DirectionalLight(0xfff0df, 2.04)
  sun.position.set(7, 13, 5)
  sun.target.position.set(0, 1.63, 0)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -10,
    right: 10,
    top: 10,
    bottom: -10,
    near: 0.1,
    far: 33,
  })
  sun.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 1536)
  sun.shadow.bias = -0.00025
  sun.shadow.normalBias = 0.018
  const rim = new T.DirectionalLight(0xfff9ed, 1.7)
  rim.position.set(-4, 5, -5)
  const hemi = new T.HemisphereLight(0xe0f4ff, 0xf2dace, 1.56)
  scene.add(sun, sun.target, rim, hemi)
  const bird = rider(scene)
  const wardrobe = accessories(bird.rig)
  let dress = {},
    steady = false
  let ghost
  const peloton = []
  function createGhost(team = -1) {
    const echo = rider(scene)
    const palette = new Map()
    echo.rig.traverse((o) => {
      if (!o.isMesh) return
      let key = o.material
      if (!palette.has(key)) {
        let m = key.clone()
        m.transparent = true
        m.opacity = team < 0 ? 0.53 : 0.79
        m.depthWrite = false
        if (m.emissive) m.emissive.setHex(team < 0 ? 0x187abb : 0x182f31)
        if (m.color)
          m.color.lerp(
            new T.Color(team < 0 ? 0x52faff : [0x71fdde, 0xffba31, 0xc4a0fa][team]),
            team < 0 ? 0.47 : 0.45,
          )
        m.side = T.FrontSide
        palette.set(key, m)
      }
      o.material = palette.get(key)
      o.castShadow = false
      o.receiveShadow = false
    })
    return echo
  }
  const fx = effects(scene)
  const contacts = []
  for (let x of [0, -1.14, 1.14]) {
    const shadow = mesh(
      scene,
      new T.PlaneGeometry(x ? 1.09 : 5.68, x ? 0.356 : 1.56),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { a: { value: 0 } },
        vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;uniform float a;void main(){gl_FragColor=vec4(.23,.127,.088,a*pow(max(0.,1.-dot(v,v)),2.));}`,
      }),
      x,
      0.02,
      0,
    )
    shadow.castShadow = false
    shadow.rotation.x = -PI / 2
    contacts.push(shadow)
  }
  let specialScene,
    world,
    terrain,
    props,
    land,
    home,
    current,
    shake = 0,
    zoom = 0,
    menuT = 0,
    menuX = 0,
    last = 0,
    energy = 0,
    baseFog = 0,
    quality = 1
  function size() {
    cam.aspect = innerWidth / innerHeight
    render.setPixelRatio(
      Math.min(devicePixelRatio, 1.85, Math.sqrt(2488320 / (innerWidth * innerHeight))) * quality,
    )
    render.setSize(innerWidth, innerHeight)
    cam.updateProjectionMatrix()
  }
  addEventListener('resize', size)
  size()
  function setup(g) {
    if (world) {
      scene.remove(world)
      const geo = new Set(),
        mats = new Set()
      world.traverse((o) => {
        if (o.isMesh) {
          if (o.isInstancedMesh) o.dispose()
          geo.add(o.geometry)
          mats.add(o.material)
        }
      })
      geo.forEach((b) => {
        if (![sphere, low, cube, cyl].includes(b)) b.dispose()
      })
      mats.forEach((m) => {
        if (m.isShaderMaterial || m.isMeshBasicMaterial) m.dispose()
      })
    }
    home = !g
    current = g
    if (g?.duel && !ghost) ghost = createGhost()
    if (ghost) ghost.rig.visible = false
    for (const rider of peloton) rider.rig.visible = false
    if (g?.options.online)
      while (peloton.length < g.options.online.peers.length)
        peloton.push(createGhost(peloton.length))
    world = group(scene)
    let map = g ? g.map : course(0)
    land = backdrop(world, map.index, home)
    baseFog = scene.fog.density
    terrain = buildTrack(world, map, home, g?.options.online?.peers?.length || (g?.duel ? 1 : 0))
    props = home ? null : actors(world, map)
    specialScene = map.adventure?.special ? taleScene(world, map.adventure.special) : null
    sun.color.setHex([0xfff0df, 0xffe5da, 0xe4fff5, 0xebeaff, 0xffd9df, 0xfff0d5][map.index])
    sun.intensity = map.index >= 3 ? 1.55 : 2.11
    hemi.color.setHex(map.index >= 3 ? 0xc0d5ff : 0xe0f4ff)
    rim.color.setHex([0xfff9ed, 0xffd9cf, 0xf5ffb1, 0xd9f8ff, 0xd399ff, 0xffe59c][map.index])
    fx.clear()
    shake = zoom = last = energy = 0
    if (home) menuT = menuX = 0
  }
  function event(type, o) {
    if (type === 'hurt') shake = 0.27
    if (type === 'splash') shake = 0.17
    fx.trigger(type, current, o)
  }
  function draw(dt, film = null) {
    const g = current
    if (home) {
      menuT += dt
      menuX += dt * 4.78
    }
    const t = home ? menuT : g.time,
      d = home ? menuX : g.x,
      rig = bird.rig
    const finish = g && (g.phase === 'win' || g.phase === 'finish')
    shake = Math.max(0, shake - dt)
    const y = home ? 0 : g.y
    const narrow = cam.aspect < 0.92
    const speed = home ? 0 : (g.v - g.map.speed) / 6
    const lift = home ? 0 : Math.max(0, y - g.map.height(g.x))
    bird.update(t, home ? d : g.roll, home ? 0 : g.fly, speed)
    bird.express(g)
    wardrobe.show(
      g?.map.adventure?.special === 'tandem' ? { pet: 0 } : dress,
      t,
      g?.boost ? 1 : 0,
      !!g?.cargo,
    )
    const pose = home ? { x: 0, y: 0.014, angle: 0, scale: 1 } : ridingPose(g)
    rig.position.set(pose.x, pose.y, 0)
    rig.rotation.z = pose.angle
    rig.scale.y = pose.scale
    rig.visible = !g || g.shield <= 0 || sin(t * 29) > 0.0
    for (let o of contacts) {
      let x = o.position.x,
        h = home ? 0 : g.map.height(d + x)
      o.position.y = h + 0.022
      o.rotation.order = 'ZXY'
      o.rotation.z = home ? 0 : atan2(g.map.height(d + x + 0.6) - g.map.height(d + x - 0.6), 1.2)
      o.visible = home || !g.map.hole(d + x)
      o.material.uniforms.a.value = (x ? 0.52 : 0.185) / (1 + lift * 1.25)
    }
    let targetX, targetY, elevation, az, r
    if (home) {
      r = narrow
        ? Math.max(innerHeight < 675 ? 23.6 : 19.46, 8.21 / cam.aspect)
        : Math.max(10.47, 14.02 / cam.aspect)
      az = 0.29 + 0.057 * sin(t * 0.46)
      elevation = 0.126 + 0.009 * sin(t * 0.61)
      targetY = narrow ? (innerHeight < 675 ? 1.78 : 2.36) : 2.25
      targetX = narrow ? 0.08 : -Math.min(4.35, r * 0.115 * cam.aspect)
    } else {
      const rush = g.boost > 0 ? 1 : 0
      zoom = approach(zoom, rush, dt * 2.5)
      energy = approach(energy, clamp(lift * 0.22, 0, 1), dt * 1.48)
      const victory = finish ? clamp(g.eventTime / 1.83, 0, 1) : 0
      const spin = steady ? 0 : victory * victory * (3 - 2 * victory)
      const factor = clamp((1.38 - cam.aspect) * 0.75, 0, 1)
      let width = Math.min(46, 27 + Math.max(0, cam.aspect - 1.53) * 8) - factor * 9.25
      r = Math.max(22.9, width / (cam.aspect * 0.612)) * (1 + zoom * 0.094 + energy * 0.037)
      r = T.MathUtils.lerp(r, narrow ? 19.8 : 12.2, spin)
      az = T.MathUtils.lerp(0.067 - 0.214 * zoom + 0.16 * energy, 0.28 + TAU, spin)
      elevation = T.MathUtils.lerp(0.119 + zoom * 0.077 + 0.039 * energy, 0.148, spin)
      let h = g.map.height(g.x)
      targetX = width * (0.196 - 0.039 * factor) * (1 - spin)
      targetY = T.MathUtils.lerp(
        3.7 + h * 0.69 + clamp(lift * 0.37, 0, 2.56) + Math.min(4.1, factor * 4.6),
        2.19,
        spin,
      )
      if (last) targetY = last + (targetY - last) * (1 - Math.exp(-dt * 5.6))
      last = targetY
      targetY += steady ? 0 : 0.53 * shake * cos(t * 103)
      targetX += steady ? 0 : shake * sin(t * 72)
    }
    if (g?.map.adventure?.special === 'whale' && !finish && g.x > 138 && g.x < 236) {
      const k = Math.max(0, Math.min(1, (g.x - 138) / 17, (236 - g.x) / 18))
      const v = clamp((g.x - 184) / 22, 0, 1)
      r += k * 5.2
      targetY -= k * (2.21 - 3.13 * v)
      elevation -= k * 0.09
    }
    if (film && !finish) {
      const u = film.t,
        wide = narrow ? Math.max(1, 0.95 / cam.aspect) : 1
      if (film.cut === 0) {
        r = (12.8 + 4.4 * u) * wide
        az = 0.62 - 0.49 * u
        targetY = 2.18 + y * 0.83
        targetX = 0.8 + 1.08 * u
        elevation = 0.092 + 0.112 * u
      }
      if (film.cut === 1) {
        r *= 0.88
        az = -0.34 + u * 0.43
        targetX *= 0.66
        targetY += 0.3
        elevation += 0.055
      }
      if (film.cut === 2) {
        r = (19 - 4 * u) * wide
        targetY = 2.78 + y * 0.78
        targetX = 1.9
        az = 0.43 + 0.24 * u
      }
    }
    const reach = r * cos(elevation)
    cam.position.set(targetX + reach * sin(az), targetY + r * sin(elevation), reach * cos(az))
    cam.lookAt(targetX, targetY, 0)
    // Preserve foreground contrast when the portrait camera pulls back.
    scene.fog.density = baseFog * Math.min(1, 27 / r)
    land(t, d, cam)
    terrain(d)
    if (props) props(g, t)
    if (specialScene) specialScene(g, t, pose)
    fx.tick(dt, t, d, g)
    if (g?.duel && ghost) {
      const opponent = g.duel.game
      const dif = opponent.x - g.x
      ghost.rig.visible = !finish && Math.abs(dif) < 29 && opponent.phase !== 'lost'
      const tag = $('specter')
      tag.hidden = !ghost.rig.visible
      if (ghost.rig.visible) {
        ghost.update(opponent.time, opponent.roll, opponent.fly, 0)
        const echo = ridingPose(opponent)
        ghost.rig.position.set(dif + echo.x, echo.y, -1.96)
        ghost.rig.rotation.z = echo.angle
        ghost.rig.scale.y = echo.scale
        cam.updateMatrixWorld()
        const pt = V(dif, opponent.y + 5.11, -1.56).project(cam)
        tag.hidden =
          pt.x > 0.87 ||
          pt.x < -0.83 ||
          pt.y > (narrow ? 0.27 : cam.aspect > 1.9 ? 0.26 : 0.52) ||
          pt.y < -0.72 ||
          Math.abs(dif) < 1.1
        tag.style.left = 50 + pt.x * 50 + '%'
        tag.style.top = 50 - pt.y * 50 + '%'
      }
    } else $('specter').hidden = true
    if (g?.options.online) {
      cam.updateMatrixWorld()
      for (const p of g.options.online.peers) {
        const racer = peloton[p.lane],
          gap = p.x - g.x,
          depth = -1.95 * (p.lane + 1),
          tag = $('pacer' + p.lane)
        racer.rig.visible = !p.left && !finish && Math.abs(gap) < 32
        if (!racer.rig.visible) {
          if (tag) tag.hidden = true
          continue
        }
        racer.update(t, p.r, p.f, 0)
        racer.rig.position.set(gap, p.y < -0.3 ? p.y : contactY(g.map, p.x, p.y, p.a), depth)
        racer.rig.rotation.z = p.a
        const v = V(gap, p.y + 5.19, depth).project(cam)
        if (tag) {
          tag.hidden = Math.abs(gap) < 1.35 || Math.abs(v.x) > 0.88 || v.y > 0.44 || v.y < -0.81
          tag.style.left = 50 + v.x * 50 + '%'
          tag.style.top = 'calc(' + (50 - v.y * 50) + '% - ' + p.lane * 1.1 + 'em)'
        }
      }
    }
    render.render(scene, cam)
  }
  function tune(scale) {
    quality = clamp(scale, 0.54, 1)
    render.shadowMap.enabled = scale > 0.58
    size()
  }
  return {
    setup,
    event,
    draw,
    tune,
    render,
    steady: (s) => {
      steady = s
    },
    dress: (s) => {
      dress = s
    },
    paint: bird.setColor,
    info: render.info,
  }
}
function effects(scene) {
  const count = 160,
    head = new T.Object3D()
  const meshFX = new T.InstancedMesh(cube, new T.MeshBasicMaterial({ color: 0xffffff }), count)
  meshFX.frustumCulled = false
  scene.add(meshFX)
  let parts = [],
    prev = 0
  function spawn(n, x, y, base, spread, size, rate = 1) {
    for (let i = 0; i < n; i++)
      parts.push({
        x,
        y,
        z: rand(0.06, 0.75),
        vx: rand(-1, 1) * spread,
        vy: rand(0.2, 1.3) * spread,
        vz: rand(-0.58, 0.58) * spread,
        c: new T.Color(pick(base)),
        r: rand(0.39, 1.3) * size,
        life: rand(0.29, 0.78) * rate,
        age: 0,
        s: rand(-7, 7),
      })
    if (parts.length > count) parts = parts.slice(-count)
  }
  let confetti = 0
  const palette = [0xff5d49, 0xffdd34, 0xfff9df, 0x46edd2, 0xf799ff]
  function trigger(kind, g, o) {
    if (kind === 'style' || kind === 'pickup')
      spawn(16, 0.4, g.y + 3, [0xffcf25, white, 0x85fff3], 3.05, 0.12)
    if (kind === 'hit') spawn(42, 9.6, 4.81, [0x65ecff, white, 0xffffc2], 6.2, 0.22)
    if (kind === 'calm') spawn(73, 9.6, 5.5, [0x6affff, 0xffffff, 0xc567ff], 7.4, 0.232, 2.7)
    if (kind === 'finish') {
      spawn(84, 0, 5, palette, 9, 0.217, 2.8)
      confetti = 1.63
    }
    if (kind === 'jump' || kind === 'land')
      spawn(8, -0.2, 0.23, [0xffffff, 0xffd398], 2, 0.114, 0.74)
    if (kind === 'wind' || kind === 'dash') spawn(18, -0.4, 0.43, [0x90faff, 0xffffff], 5, 0.173)
    if (kind === 'splash') spawn(42, 0.9, -1.9, [0x6ad4ff, 0xffffff], 9, 0.266)
    if (kind === 'hurt') spawn(17, 0.9, 1.89, [0xffb214, 0xf75c36], 4, 0.19)
    if (
      kind === 'fish' ||
      kind === 'star' ||
      kind === 'heart' ||
      kind === 'spark' ||
      kind === 'pop'
    )
      spawn(
        kind === 'fish' ? 6 : 24,
        o.x - g.x,
        objectY(g.map, o, g.time),
        kind === 'fish' ? [0xffdd3e, 0xffffff] : palette,
        kind === 'fish' ? 2.4 : 4.35,
        kind === 'fish' ? 0.091 : 0.18,
      )
  }
  function tick(dt, t, d, g) {
    if (g && dt > 0) {
      if (g.jet > 0.04)
        spawn(
          4,
          2 + rand(0, 7.8),
          3.51 + g.y + rand(-0.24, 0.33),
          [0x76e6ff, white, 0x188ae7],
          2.51,
          0.119,
          0.61,
        )
      if (g.boost > 0) spawn(2, -1.72, g.y + 1, [0xffab21, 0xffef8a, 0x49ffff], 2, 0.131, 0.6)
      if (confetti > 0) {
        confetti -= dt
        spawn(3, rand(-4, 4), rand(3, 6), palette, 3.7, 0.174, 2.18)
      }
    }
    let i = 0
    for (let p of parts) {
      p.age += dt
      if (p.age > p.life) continue
      p.x += p.vx * dt - (d - prev) * 0.61
      p.vy -= dt * 11
      p.y += p.vy * dt
      p.z += p.vz * dt
      head.position.set(p.x, p.y, p.z)
      head.rotation.set(p.s * t, p.s * p.age, t * p.s)
      const k = p.r * (1 - p.age / p.life)
      head.scale.set(k, k * 1.38, 0.039)
      head.updateMatrix()
      meshFX.setMatrixAt(i, head.matrix)
      meshFX.setColorAt(i, p.c)
      parts[i++] = p
    }
    parts.length = meshFX.count = i
    meshFX.instanceMatrix.needsUpdate = true
    if (i) meshFX.instanceColor.needsUpdate = true
    prev = d
  }
  return {
    tick,
    trigger,
    clear: () => {
      parts.length = 0
      confetti = prev = 0
    },
  }
}
