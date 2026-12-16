// Repeatable input trace for testing the same abilities a player has.
// No writes to the game's position, score or collision state.
export function pilot(g, k) {
  const m = g.map
  let enemy = m.items.find(
    (o) => !o.used && ['crab', 'jelly'].includes(o.kind) && o.x >= g.x && o.x - g.x < g.v * 0.51,
  )
  let edge = m.gaps.find(([l, r]) => l >= g.x && l - g.x < g.v * 0.32 && r - l < 12)
  k.press = !!(g.ground && (enemy || edge))
  if (k.press)
    k.jump =
      !!edge ||
      enemy.kind === 'jelly' ||
      !!m.items.find((o) => o.kind === 'crab' && o.x > enemy.x && o.x < enemy.x + 5)
  if (g.ground && !k.press) k.jump = false
  return k
}
