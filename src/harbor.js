import { tr, localized } from './i18n.js'
import { fleetSave } from './fleet.js'
import { trees, footprint, intersects, drive } from './shore.js'
// Public island coordinates are in world units. All save data remains device-local.
export const poi = localized(() => [
  [tr('潮汐邮局'), 0, 0, 'envelope-fill', tr('开始海岛邮路')],
  [tr('贝壳小屋'), -21, 11, 'hammer', tr('建造我的家园')],
  [tr('伙伴牧场'), -28, -9, 'heart-fill', tr('选择同行伙伴')],
  [tr('航海博物馆'), -8, -22, 'collection-fill', tr('打开我的收藏')],
  [tr('竞速码头'), 17, -18, 'trophy-fill', tr('四级赛事与城市接力')],
  [tr('灯塔驿站'), 36, 6, 'flag-fill', tr('参与海岛特快')],
  [tr('春日风车'), 0, 28, 'flower1', tr('更换天气')],
  [tr('鲸歌岛'), 78, 0, 'water', tr('挑战鲸背邮局')],
  [tr('钟摆岛'), 0, -79, 'clock-fill', tr('挑战等我一下')],
  [tr('竞技沙滩'), -42, 0, 'controller', tr('参加海岛派对')],
  [tr('珊瑚车行'), 20, 17, 'bicycle', tr('改装自行车')],
])
export const gems = localized(() => [
  [tr('海盐风铃'), 8, 1, 0, tr('邮局东边的小路')],
  [tr('红珊瑚'), -17, 7, 1, tr('小屋前的花丛')],
  [tr('企鹅脚印'), -29, -14, 2, tr('牧场以北')],
  [tr('远航罗盘'), -6, -27, 3, tr('博物馆的背面')],
  [tr('蓝帆船'), 20, -23, 4, tr('码头的尽头')],
  [tr('灯芯石'), 36, 11, 5, tr('灯塔南面')],
  [tr('四叶草'), 4, 32, 6, tr('风车脚下')],
  [tr('鲸鱼之歌'), 83, 6, 7, tr('穿过东面的木桥')],
  [tr('旧时钟'), 6, -82, 8, tr('北边小岛的钟楼')],
  [tr('琥珀海星'), -42, 6, 9, tr('西岸的派对沙滩')],
  [tr('彩虹铃铛'), 23, 21, 10, tr('车行的门前')],
  [tr('星河化石'), -12, 38, 6, tr('南岸的岩洞里')],
])
export const petNames = localized(() => [
  tr('独自出发'),
  tr('团团 · 小企鹅'),
  tr('泡泡 · 小海豹'),
  tr('阿壳 · 寄居蟹'),
])
export const buildings = localized(() => [
  [tr('海风木屋'), 6, 'house-fill'],
  [tr('向日葵园'), 4, 'flower1'],
  [tr('小船坞'), 9, 'water'],
  [tr('单车仓库'), 8, 'bicycle'],
  [tr('天文台'), 12, 'moon-stars-fill'],
  [tr('果汁摊'), 5, 'umbrella-fill'],
])
export const plots = [
  [-22, 16],
  [-30, 18],
  [-23, 24],
  [-16, 22],
  [-13, 14],
  [-31, 11],
]
export const seasons = localized(() => [tr('晴光'), tr('晚霞'), tr('星夜'), tr('阵雨'), tr('海风')])
export const islandKey = 'pelican.harbor.v8'
export const islands = [
  [0, 0, 48],
  [78, 0, 17],
  [0, -79, 18],
]
export function islandRadius(i, angle) {
  return (
    islands[i][2] +
    (Math.sin(5 * angle + i) * 0.68 + Math.sin(8 * angle) * 0.65 + Math.cos(3 * angle + 1) * 0.86) *
      (i ? 1 : 1.47)
  )
}
export function coast(x, z) {
  return Math.min(
    ...islands.map(
      ([a, b], i) => Math.hypot(x - a, z - b) - islandRadius(i, Math.atan2(z - b, x - a)),
    ),
  )
}
export const bridge = (x, z) =>
  (x > 38 && x < 70 && Math.abs(z) < 3.8) || (z < -39 && z > -70 && Math.abs(x) < 3.8)
export const height = (x, z) =>
  bridge(x, z)
    ? 0.25
    : Math.min(0.38, Math.max(0, -coast(x, z) * 0.12)) *
      (0.64 + 0.19 * Math.sin(x * 0.21) + 0.17 * Math.cos(z * 0.24))
export const landAt = (x, z) => coast(x, z) < -1 || bridge(x, z)
export const defaultSave = () => ({
  fleet: fleetSave(),
  shells: 8,
  pet: 1,
  pets: [0, 1],
  places: [-1, -1, -1, -1, -1, -1],
  collection: 0,
  seen: 0,
  buildHistory: [],
  weather: 0,
  rim: 0,
  trail: 0,
  pack: 0,
  awards: {},
  missions: {},
  times: {},
  night: false,
  info: false,
  delivery: 0,
})
export function hydrate(input) {
  const o = defaultSave()
  if (!input || typeof input !== 'object') return o
  o.fleet = fleetSave(input.fleet)
  for (const k of [
    'collection',
    'shells',
    'seen',
    'weather',
    'pet',
    'rim',
    'trail',
    'pack',
    'delivery',
  ])
    if (Number.isSafeInteger(input[k]) && input[k] >= 0) o[k] = input[k]
  for (const k of ['awards', 'missions', 'times'])
    if (input[k] && typeof input[k] === 'object' && !Array.isArray(input[k]))
      o[k] = Object.fromEntries(
        Object.entries(input[k]).filter(
          ([id, v]) =>
            /^[a-z0-9-]{1,40}$/i.test(id) &&
            (typeof v === 'boolean' ||
              Number.isSafeInteger(v) ||
              ['杭州', '上海', '南京', '宁波'].includes(v)),
        ),
      )
  o.info = input.info === true
  o.collection &= 4095
  o.seen &= 2047
  o.weather %= seasons.length
  o.pets = [0, 1, ...[2, 3].filter((i) => Array.isArray(input.pets) && input.pets.includes(i))]
  if (!o.pets.includes(o.pet)) o.pet = 1
  if (Array.isArray(input.places))
    o.places = o.places.map((_, i) =>
      Number.isInteger(input.places[i]) && buildings[input.places[i]] ? input.places[i] : -1,
    )
  o.rim %= 4
  o.trail %= 4
  o.pack %= 4
  return o
}
export function buildHouse(save, slot, kind, from = -1) {
  if (
    !plots[slot] ||
    !Number.isInteger(slot) ||
    !Number.isInteger(kind) ||
    (!buildings[kind] && kind !== -1)
  )
    return false
  const prior = save.places[slot]
  if (from === slot || prior === kind) return false
  const price = (i) => buildings[i]?.[1] || 0
  let delta = price(prior) - price(kind)
  if (from >= 0) {
    if (!plots[from] || save.places[from] !== kind) return false
    delta = 0
  }
  if (save.shells + delta < 0) return false
  save.buildHistory.push({ places: save.places.slice(), delta })
  if (save.buildHistory.length > 30) save.buildHistory.shift()
  save.shells += delta
  if (from >= 0) save.places[from] = prior
  save.places[slot] = kind
  return true
}
export function undoHouse(save) {
  const last = save.buildHistory.at(-1)
  if (!last || save.shells < last.delta) return false
  save.shells -= last.delta
  save.places = last.places
  save.buildHistory.pop()
  return true
}
export const countBits = (v) => {
  let n = 0
  for (; v; v >>>= 1) n += v & 1
  return n
}
export function findGem(s, i) {
  if (!gems[i] || s.collection & (1 << i)) return false
  s.collection |= 1 << i
  s.shells += 3
  if (countBits(s.collection) === gems.length) {
    s.shells += 10
    s.awards.master = true
  }
  return true
}
export function adopt(s, i) {
  if (!petNames[i]) return false
  if (!s.pets.includes(i)) {
    if (s.shells < 6) return false
    s.shells -= 6
    s.pets.push(i)
  }
  s.pet = i
  return true
}
export const freshRide = () => ({
  x: -9.5,
  z: 4.6,
  h: 0.04,
  v: 0,
  roll: 0,
  y: 0,
  vy: 0,
  dash: 0,
  energy: 1,
  time: 0,
  lean: 0,
  turn: 0,
})
export const forest = trees(islands, coast, poi, gems, plots)
export const space = footprint(poi, plots, forest)
export const blockedRide = (x, z, h, places, tilt = 0) =>
  intersects(x, z, h, places, landAt, space, tilt)
export const solid = (x, z, places) => !landAt(x, z) || space.blocked(x, z, 0.72, places)
export function rideIsland(r, k, s, dt) {
  const vehicle = s.fleet?.selected || 0
  const down = k.up ? 1 : k.down ? -1 : 0
  const bad = s.weather === 3,
    wind = s.weather === 4
  r.time += dt
  r.dash = Math.max(0, r.dash - dt)
  if (k.dash && r.energy >= 1) {
    r.dash = 1.2
    r.energy = 0
  }
  r.energy = Math.min(1, r.energy + dt * 0.225)
  if (vehicle >= 3) {
    // The lowest cruise level clears the tallest lighthouse. Keep the plane
    // inside the archipelago while allowing it to cross the open sea.
    if (k.jump) r.high = !r.high
    r.y += ((r.high ? 9 : 0) - r.y) * (1 - Math.exp(-dt * 2.3))
    const target = r.dash
      ? vehicle === 4
        ? 40
        : 32
      : down > 0
        ? vehicle === 4
          ? 25
          : 18
        : down < 0
          ? -7
          : 0
    r.v += (target - r.v) * (1 - Math.exp(-dt * 3.8))
    r.turn += (Number(!!k.left) - Number(!!k.right) - r.turn) * (1 - Math.exp(-dt * 8))
    r.h += r.turn * dt * 1.84
    r.lean = r.turn * 0.34
    r.x = Math.max(-53, Math.min(99, r.x + dt * r.v * Math.cos(r.h)))
    r.z = Math.max(-100, Math.min(50, r.z - dt * r.v * Math.sin(r.h)))
    r.roll += r.v * dt
    return
  }
  if (k.jump && r.y <= 0) {
    r.vy = 8.5
  }
  r.vy -= dt * 23
  r.y = Math.max(0, r.y + r.vy * dt)
  if (!r.y) r.vy = 0
  const target =
    (r.dash ? [19, 23, 26][vehicle] : down > 0 ? [11, 15, 18][vehicle] : down < 0 ? -5 : 0) +
    (wind && down ? 1.45 * Math.cos(r.h) : 0)
  r.v += Math.max(
    -dt * (bad ? 8 : 17 + vehicle * 5),
    Math.min(dt * (14 + vehicle * 4), target - r.v),
  )
  r.turn += (Number(!!k.left) - Number(!!k.right) - r.turn) * (1 - Math.exp(-dt * 13))
  drive(r, dt, s.places, blockedRide)
}
export function nearest(r, items = poi) {
  let n = -1,
    d = Infinity
  for (const [i, [, x, z]] of items.entries()) {
    let distance = Math.hypot(r.x - x, r.z - z)
    if (distance < d) {
      d = distance
      n = i
    }
  }
  return [n, d]
}
export function arrive(r, i, places = [1, 1, 1, 1, 1, 1]) {
  const [, x, z] = poi[i]
  for (let q = 0; q < 16; q++) {
    const a = (i === 0 ? Math.PI : i === 8 ? Math.PI / 2 : 0) + (q * Math.PI) / 8
    const px = x + 5.7 * Math.cos(a),
      pz = z + 5.7 * Math.sin(a)
    if (blockedRide(px, pz, Math.PI - a, places)) continue
    Object.assign(r, freshRide(), { x: px, z: pz, h: Math.PI - a, high: false })
    return true
  }
  return false
}
