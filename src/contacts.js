// Avoid clipping on landings without changing the 120 Hz race clock or its replay format.
// A wheel touches a ramp on its circumference, not necessarily vertically under its axle.
export function contactY(map, x, y, angle, scale = 1) {
  const sn = Math.sin(angle),
    cs = Math.cos(angle),
    r = 0.71
  let support = -Infinity
  for (const side of [-1, 1]) {
    const ax = x + side * 1.14 * cs - r * sn * scale
    const ay = side * 1.14 * sn + r * cs * scale
    for (const dx of [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36]) {
      if (map.hole(ax + dx)) continue
      const floor = map.height(ax + dx)
      support = Math.max(support, floor - ay + Math.sqrt(r * r - dx * dx) * scale + 0.014)
    }
  }
  return Math.max(y, support)
}
export function ridingPose(g) {
  const phase = g.twirl > 0 ? 1 - g.twirl / 0.52 : 0
  const flip = phase * phase * (3 - 2 * phase) * 2 * Math.PI
  const x = -2.1 * Math.sin(flip),
    angle = g.angle - flip
  const scale = 1 - 0.045 * Math.sin(((g.squash || 0) / 0.156) * Math.PI)
  const base = g.y + 2.1 * (1 - Math.cos(flip))
  const y = g.phase === 'fall' ? base : contactY(g.map, g.x + x, base, angle, scale)
  return { x, y, angle, scale }
}
