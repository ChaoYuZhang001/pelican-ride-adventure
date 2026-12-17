// Garage progress is local and belongs to the island wallet. No vehicle or
// campaign state enters classic replays, online submissions or shared URLs.
export const fleet = [
  { price: 0, pay: 8, bonus: 7, speed: 13, color: '#ed5640' },
  { price: 30, pay: 15, bonus: 13, speed: 19, color: '#ef6735' },
  { price: 56, pay: 24, bonus: 20, speed: 23, color: '#09a798' },
  { price: 88, pay: 34, bonus: 30, speed: 29, color: '#2785d1' },
  { price: 128, pay: 48, bonus: 42, speed: 38, color: '#8b62d6' },
]
export const perVehicle = 3
export const vehicleOf = (id) => Math.floor(id / perVehicle)
export const routeCount = fleet.length * perVehicle
const validId = (i) => Number.isInteger(i) && i >= 0 && i < fleet.length
const validRoute = (i) => Number.isInteger(i) && i >= 0 && i < routeCount
export function fleetSave(raw) {
  const owned = validId(raw?.owned) ? raw.owned : 0
  const selected = validId(raw?.selected) && raw.selected <= owned ? raw.selected : owned
  const best = []
  for (let i = 0; i < routeCount; i++) {
    const r = raw?.best?.[i]
    best.push(
      vehicleOf(i) <= owned &&
        (i % perVehicle === 0 || best[i - 1]) &&
        [1, 2, 3].includes(r?.stars) &&
        Number.isSafeInteger(r.ticks) &&
        r.ticks > 0 &&
        Number.isInteger(r.rings) &&
        r.rings >= 0 &&
        r.rings <= 60
        ? { stars: r.stars, ticks: r.ticks, rings: r.rings }
        : null,
    )
  }
  return { owned, selected, best }
}
export const canRun = (s, id) =>
  validRoute(id) &&
  vehicleOf(id) <= s.fleet.owned &&
  (id % perVehicle === 0 || !!s.fleet.best[id - 1])
export function nextRoute(s, vehicle = s.fleet.selected) {
  const first = vehicle * perVehicle
  for (let j = 0; j < perVehicle; j++) if (!s.fleet.best[first + j]) return first + j
  return first
}
export function purchase(s, id) {
  if (
    !validId(id) ||
    id !== s.fleet.owned + 1 ||
    !Number.isSafeInteger(s.shells) ||
    s.shells < fleet[id].price
  )
    return false
  s.shells -= fleet[id].price
  s.fleet.owned = s.fleet.selected = id
  return true
}
export function equip(s, id) {
  if (!validId(id) || id > s.fleet.owned) return false
  s.fleet.selected = id
  return true
}
// Stars record the best run. The first-clear award is separate from the
// repeatable reward, so a low-star finish cannot block a later improvement.
export function settle(s, game) {
  const { id, phase, trial, rings, hits, ticks, goal, count } = game
  if (phase !== 'won' || trial || game.paid || !canRun(s, id) || rings < goal || rings > count)
    return null
  const f = fleet[vehicleOf(id)]
  const prev = s.fleet.best[id]
  const stars = 1 + Number(rings >= Math.ceil(count * 0.8)) + Number(hits === 0)
  const first = prev ? 0 : f.bonus
  const extra = (stars - 1) * (1 + vehicleOf(id))
  const pay = f.pay + first + extra
  s.shells += pay
  s.fleet.best[id] = {
    stars: Math.max(stars, prev?.stars || 0),
    rings: Math.max(rings, prev?.rings || 0),
    ticks: Math.min(ticks, prev?.ticks || Infinity),
  }
  game.paid = true
  return { stars, first, extra, pay, complete: s.fleet.best.every(Boolean) }
}
