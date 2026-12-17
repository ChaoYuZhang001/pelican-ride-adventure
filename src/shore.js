// The same transforms are used for the town, the grove and collision queries.
export function trees(islands, coast, poi, gems, plots) {
  let seed = 66829
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const forest = []
  for (const [i, [x, z, r]] of islands.entries()) {
    for (let j = 0; j < (i ? 42 : 187); j++) {
      let px = x + (random() * 2 - 1) * r,
        pz = z + (random() * 2 - 1) * r
      if (
        coast(px, pz) > -3.4 ||
        Math.min(
          Math.abs(px),
          Math.abs(pz),
          Math.abs(Math.hypot(px, pz) - 25),
          Math.abs(px + pz) * 0.72,
          Math.abs(px - pz) * 0.72,
        ) < 3.85
      )
        continue
      if (
        [...poi, ...gems].some(([, u, v]) => Math.hypot(px - u, pz - v) < 6.5) ||
        plots.some(([u, v]) => Math.hypot(px - u, pz - v) < 5.4)
      )
        continue
      if (Math.hypot(px + 9.5, pz - 4.6) < 4 || Math.hypot(px + 12, pz - 38) < 7) continue
      if (forest.some((t) => Math.hypot(px - t.x, pz - t.z) < 5.15)) continue
      if (px < -11 && px > -34 && pz > 22 && pz < 35) continue
      if (px > 10 && px < 34 && pz > 1 && pz < 11) continue
      const palm = !!(j % 3)
      // Keep the underside of palm crowns above a seated pelican.
      const scale = palm ? 1.42 + random() * 0.29 : 0.79 + random() * 0.57
      forest.push({ x: px, z: pz, scale, palm })
    }
  }
  return forest
}
export function footprint(poi, plots, forest) {
  const objects = [],
    cells = new Map()
  // x/z centres, half lengths, corner radius and optional rotation.
  function add(kind, x, z, w, d, r = 0, h = 0, lot = -1, empty = false) {
    const extent = Math.hypot(w, d) + r + 1.1
    const obj = { kind, x, z, w, d, r, h, lot, empty, c: Math.cos(h), s: Math.sin(h) }
    objects.push(obj)
    for (let i = Math.floor((x - extent) / 7); i <= Math.floor((x + extent) / 7); i++)
      for (let j = Math.floor((z - extent) / 7); j <= Math.floor((z + extent) / 7); j++) {
        const id = i * 1000 + j
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id).push(obj)
      }
  }
  for (const [i, [, x, z]] of poi.entries()) {
    if (i === 5 || i === 6 || i === 8) {
      add('tower', x, z, 0, 0, i === 5 ? 2.18 : 2.42)
      if (i === 6) add('blades', x, z + 2.27, 4.25, 0.19)
    } else if (i === 3) add('museum', x, z, 2.85, 2.46, 0.14)
    else if (i === 4 || i === 9) add('gate', x, z, 2.2, 0.04, 0.19)
    else {
      const h = i === 0 ? -1.2 : 0
      add('house', x, z, 2.4, 2.17, 0.17, h)
      if (i === 0 || i === 7) {
        const a = -2.58,
          b = 1.95
        add(
          'mailbox',
          x + a * Math.cos(h) + b * Math.sin(h),
          z - a * Math.sin(h) + b * Math.cos(h),
          0.64,
          0.49,
          0.14,
          h,
        )
      }
      if (i === 2) add('pets', x + 0.11, z + 3.32, 1.71, 0.15, 0.68)
    }
  }
  for (const [i, [x, z]] of plots.entries()) {
    add('plot', x, z, 1.95, 1.83, 0.12, 0, i)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) add('stake', x + a * 1.92, z + b * 1.91, 0, 0, 0.136, 0, i, true)
  }
  for (const t of forest) add('tree', t.x + 0.08 * t.scale, t.z, 0, 0, (t.palm ? 0.53 : 1.6) * t.scale)
  for (const sign of [-1, 1]) {
    add('railing', 54.3, sign * 4.03, 12.4, 0.04, 0.135)
    add('railing', sign * 4.03, -54.3, 0.04, 12.4, 0.135)
    add('rocks', -12 + sign * 3.79, 38, 0, 1.05, 1.69)
  }
  const emptyList = []
  function blocked(x, z, radius, places) {
    const cell = cells.get(Math.floor(x / 7) * 1000 + Math.floor(z / 7)) || emptyList
    for (const o of cell) {
      if (o.lot >= 0 && o.empty !== (places[o.lot] === -1)) continue
      const dx = x - o.x,
        dz = z - o.z
      const a = Math.max(0, Math.abs(dx * o.c - dz * o.s) - o.w)
      const b = Math.max(0, Math.abs(dx * o.s + dz * o.c) - o.d)
      if (a * a + b * b < (o.r + radius) ** 2) return true
    }
    return false
  }
  return { objects, blocked }
}
// A bike, long bill and occupied luggage rack are all wider than one point.
// Five overlapping circles approximate the projected swept shape at all yaws.
export const wheelbase = [-1.25, -0.625, 0, 0.625, 1.25]
export function intersects(x, z, h, places, landAt, space, tilt = 0) {
  const c = Math.cos(h),
    s = Math.sin(h)
  for (const a of wheelbase) {
    const xx = x + a * c,
      zz = z - a * s
    if (!landAt(xx, zz) || space.blocked(xx, zz, 0.72, places)) return true
    if (Math.abs(tilt) > 0.055 && a >= 0) {
      const lean = Math.sin(tilt) * 2.45
      if (space.blocked(xx + lean * s, zz + lean * c, 0.57, places)) return true
    }
  }
  return false
}
export function drive(r, dt, places, hit) {
  const ox = r.x,
    oz = r.z,
    delta = r.turn * dt * (2.32 - Math.abs(r.v) * 0.042)
  const dist = r.v * dt,
    steps = Math.max(1, Math.ceil((Math.abs(dist) + Math.abs(delta) * 1.5) / 0.114))
  for (let i = 0; i < steps; i++) {
    const h = r.h + delta / steps,
      c = Math.cos(h),
      s = Math.sin(h)
    const tilt = Math.max(-0.24, Math.min(0.24, r.turn * r.v * 0.019))
    if (!hit(r.x, r.z, h, places, tilt)) {
      r.h = h
      r.lean = tilt
    } else {
      r.lean = 0
      if (!hit(r.x, r.z, h, places)) r.h = h
      else {
        // Move the centre with the steering arc to pivot about a blocked wheel.
        const dx = (c - Math.cos(r.h)) * 1.28,
          dz = (Math.sin(r.h) - s) * 1.28
        for (const sign of [1, -1]) {
          if (!hit(r.x + dx * sign, r.z + dz * sign, h, places)) {
            r.x += dx * sign
            r.z += dz * sign
            r.h = h
            break
          }
        }
      }
    }
    const dx = (Math.cos(r.h) * dist) / steps,
      dz = (-Math.sin(r.h) * dist) / steps
    if (!hit(r.x + dx, r.z + dz, r.h, places, r.lean)) {
      r.x += dx
      r.z += dz
      continue
    }
    if (!hit(r.x + dx, r.z, r.h, places, r.lean)) r.x += dx
    if (!hit(r.x, r.z + dz, r.h, places, r.lean)) r.z += dz
    r.dash = 0
  }
  const moved = Math.hypot(r.x - ox, r.z - oz)
  if (moved < Math.abs(dist) * 0.15) r.v = 0
  r.roll += Math.sign(r.v) * moved
}
