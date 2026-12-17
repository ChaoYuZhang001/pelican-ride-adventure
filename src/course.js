import { tr, localized } from './i18n.js'
import { scenery, themeColor } from './voyage.js'
// All lengths are expressed in wheel-scale world units. A lane has a continuous
// elevation profile, cut into platforms only where an authored gap occurs.
export const stages = localized(() => [
  {
    name: tr('晴帆海岸'),
    en: 'SUNSAIL BAY',
    sub: tr('跟随小鱼，跃过断桥'),
    color: '#038abb',
    speed: 8.7,
    route: ['beach', 'crab*', 'short', 'bank', 'short*', 'flag', 'crab', 'wind*', 'long', 'finish'],
  },
  {
    name: tr('樱花水镇'),
    en: 'SAKURA QUAY',
    sub: tr('穿过樱雨，躲开水母'),
    color: '#cf5279',
    speed: 9.0,
    route: [
      'beach',
      'jelly',
      'crab*',
      'short',
      'bank',
      'long*',
      'flag',
      'jelly',
      'wind',
      'pair*',
      'finish',
    ],
  },
  {
    name: tr('萤火森林'),
    en: 'FIREFLY WOODS',
    sub: tr('乘上风柱，寻找高空海星'),
    color: '#148666',
    speed: 9.35,
    route: [
      'beach',
      'wind*',
      'pair',
      'long',
      'updraft*',
      'flag',
      'jelly',
      'step',
      'crab',
      'updraft*',
      'long',
      'finish',
    ],
  },
  {
    name: tr('极光雪岭'),
    en: 'AURORA PASS',
    sub: tr('控制车速，连续飞越冰谷'),
    color: '#4268b9',
    speed: 9.7,
    route: [
      'bank',
      'long',
      'step*',
      'updraft',
      'pair',
      'flag',
      'long*',
      'jelly',
      'step',
      'wind',
      'flag',
      'updraft*',
      'pair',
      'finish',
    ],
  },
  {
    name: tr('霓虹港湾'),
    en: 'NEON HARBOR',
    sub: tr('收集三颗光珠，平息章鱼风暴'),
    color: '#8548be',
    speed: 10,
    route: [
      'beach',
      'pair*',
      'long',
      'wind',
      'step*',
      'flag',
      'updraft',
      'jelly',
      'long*',
      'pair',
      'flag',
      'storm',
    ],
  },
])
export const paints = localized(() => [
  [tr('珊瑚红'), 0xeb3422, 0],
  [tr('海盐蓝'), 0x178ce7, 2],
  [tr('薄荷绿'), 0x15b58a, 5],
  [tr('晚霞紫'), 0x9954ed, 8],
  [tr('柠檬金'), 0xffad0d, 11],
  [tr('玫瑰粉'), 0xff569d, 15],
])
// All players get the same daily sequence at 00:00 UTC+8. Seeded randomness
// only selects safe, hand-authored elements and three reachable stars.
export const dayKey = (ms = Date.now()) => new Date(ms + 8 * 3600000).toISOString().slice(0, 10)
export function daily(day) {
  const ordinal = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000)
  let seed = Math.imul(ordinal ^ 0x52b8cb, 0x9e3779b1) >>> 0
  function indexFor(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed * n) / 4294967296)
  }
  function take(a) {
    return a.splice(indexFor(a.length), 1)[0]
  }
  const index = ((ordinal % 5) + 5) % 5,
    a = ['crab*', 'short*', 'pair*', 'wind*', 'updraft*'],
    b = ['step', 'long', 'jelly', 'crab', 'bank', 'wind']
  const route = [
    'beach',
    take(a),
    take(b),
    take(b),
    take(a),
    'flag',
    take(b),
    take(b),
    take(a),
    'finish',
  ]
  return { index, route }
}
export function course(index, day = '', adventure = null) {
  if (day) index = daily(day).index
  if (adventure) index = adventure.theme
  const def = adventure
      ? {
          name: scenery[index],
          en: adventure.author ? 'STUDIO' : 'PICO POST',
          sub: adventure.goal || tr('跟着鱼群起跳，长按滑翔'),
          speed: adventure.author ? 9.15 : 8.65 + index * 0.21,
          color: themeColor[index],
          route: adventure.route,
        }
      : day
        ? {
            ...stages[index],
            route: daily(day).route,
            sub: tr('每日挑战 · 同一条赛道，比拼收集和速度'),
            speed: 9.15,
          }
        : stages[index],
    items = [],
    gaps = [],
    hills = [],
    segments = []
  let length = 0,
    stars = 0,
    storm = 0,
    battle = 0
  const buckets = new Map()
  const add = (kind, x, h = 0, data = {}) => {
    const o = { kind, x, h, id: items.length, ...data }
    items.push(o)
    for (let n = Math.floor((x - 2.601) / 6); n <= Math.floor((x + 2.601) / 6); n++) {
      if (!buckets.has(n)) buckets.set(n, [])
      buckets.get(n).push(o)
    }
  }
  const empty = []
  const near = (x) => buckets.get(Math.floor(x / 6)) || empty
  function discardWaves(before = Infinity) {
    for (let [k, list] of buckets) {
      if (k * 6 > before + 3) continue
      if (list.some((o) => o.wave !== undefined && o.x < before)) {
        const keep = list.filter((o) => o.wave === undefined || o.x >= before)
        if (keep.length) buckets.set(k, keep)
        else buckets.delete(k)
      }
    }
    for (let i = items.length - 1; i >= 0; i--)
      if (items[i].wave !== undefined && items[i].x < before) items.splice(i, 1)
  }
  const trail = (x, n, step = 2.22, h = 1.7) => {
    for (let i = 0; i < n; i++) add('fish', x + i * step, h + 0.18 * Math.sin(i * 1.5))
  }
  const arc = (x, w, peak = 3.4, star = false) => {
    const n = Math.round(w / 4)
    for (let i = -n; i <= n; i++) {
      const u = i / n
      if (i === 0 && star) add('star', x, peak + 1.82, { bit: 1 << stars++ })
      else add('fish', x + 0.5 * w * u, 1.54 + peak * (1 - u * u))
    }
  }
  function hill(x, w, h) {
    hills.push([x, w, h])
  }
  for (let part of def.route) {
    const x = length,
      star = part.includes('*'),
      key = part.replace('*', '')
    segments.push({ key, x })
    switch (key) {
      case 'switch':
        trail(x + 4, 12, 2.62)
        length += 39
        break
      case 'bridge':
        gaps.push([x + 13, x + 36])
        trail(x + 5, 11, 2.86)
        length += 39
        break
      case 'launch':
        hill(x, 22, 1.8)
        trail(x + 3, 8, 2.6)
        length += 27
        break
      case 'whale':
        trail(x + 3, 5)
        arc(x + 17, 12, 2.32)
        length += 43
        break
      case 'drift':
        gaps.push([x, x + 14.5])
        trail(x + 5, 6, 2.24, 7.42)
        length += 24
        break
      case 'beach':
        trail(x + 6, 7, 2.65)
        hill(x, 28, 0.95)
        length += 25
        break
      case 'fountain':
        trail(x + 3, 4)
        add('water', x + 14, 2.1)
        add('crab', x + 24)
        arc(x + 24, 10, 3.21)
        length += 33
        break
      case 'roof':
        hill(x, 27, 3.65)
        trail(x + 3, 10, 2.14)
        add('pad', x + 20)
        if (!adventure.author) add('water', x + 10, 1.85)
        length += 30
        break
      case 'surf':
        hill(x, 13, 1.41)
        hill(x + 13, 14, 1.52)
        trail(x + 2, 11, 2.21)
        if (!adventure.author) add('water', x + 19, 2.12)
        length += 29
        break
      case 'bounce':
        add('spring', x + 9)
        for (let i = 0; i < 6; i++) add('fish', x + 9 + i * 1.84, 2.47 + 4.5 * Math.sin(i * 0.31))
        if (star) add('star', x + 19, 7.62, { bit: 1 << stars++ })
        else add('fish', x + 19, 7.62)
        trail(x + 28, 2)
        length += 34
        break
      case 'battle':
        battle = x
        length += 119
        break
      case 'bank':
        hill(x, 30, 2.15)
        trail(x + 5, 9, 2.52)
        add('pad', x + 19)
        length += 31
        break
      case 'crab':
        add('crab', x + 14)
        arc(x + 14, 12, 3.22, star)
        trail(x + 23, 2)
        length += 30
        break
      case 'pair':
        add('crab', x + 13)
        add('crab', x + 16.95)
        arc(x + 14.6, 13, 3.45, star)
        trail(x + 26, 3)
        length += 33
        break
      case 'short':
      case 'long':
      case 'step': {
        const w = key === 'short' ? 5.2 : key === 'long' ? 8.85 : 7.25
        gaps.push([x + 11, x + 11 + w])
        arc(x + 11 + w * 0.42, w + 7, 3.33, star)
        if (key === 'step') {
          gaps.push([x + 28, x + 34.4])
          arc(x + 31, 13.25, 3.21)
          trail(x + 40, 2)
          length += 46
        } else {
          trail(x + 24, 3)
          length += 32
        }
        break
      }
      case 'flag':
        add('flag', x + 4)
        add('heart', x + 8, 2)
        length += 12
        break
      case 'wind':
        add('wind', x + 9)
        for (let i = 0; i < 5; i++) add('fish', x + 9 + i * 2, 2.7 + 5 * Math.sin(i * 0.32))
        if (star) add('star', x + 20, 7.92, { bit: 1 << stars++ })
        else add('fish', x + 20, 7.65)
        add('crab', x + 15)
        trail(x + 28, 2)
        length += 34
        break
      case 'updraft':
        add('wind', x + 10)
        gaps.push([x + 13, x + 26.2])
        for (let i = 0; i < 8; i++)
          if (i === 4 && star) add('star', x + 19.7, 8.1, { bit: 1 << stars++ })
          else add('fish', x + 10.5 + i * 2.3, 3.3 + 4.8 * Math.sin(i * 0.383))
        trail(x + 33, 2)
        length += 40
        break
      case 'jelly':
        trail(x + 4, 3)
        add('jelly', x + 13, 1.97)
        arc(x + 13, 10.8, 3.72)
        hill(x + 18, 19, 1.1)
        add('pad', x + 23)
        length += 35
        break
      case 'storm':
        storm = x
        length += 3 * 38 + 20
        break
      case 'finish':
        trail(x + 4, 6, 2.3)
        length += 22
        break
    }
  }
  if (adventure && !adventure.author) {
    const star = items.find((o) => o.kind === 'star' && o.bit === 2)
    if (star) add('stamp', star.x + 2.18, Math.max(3.8, star.h - 0.57))
    add('parcel', 3, 1.84)
  }
  const height = (x) => {
    for (const [start, width, h] of hills)
      if (x > start && x < start + width) return h * Math.sin(((x - start) * Math.PI) / width) ** 2
    return 0
  }
  const hole = function (x) {
    if (adventure?.special === 'bridge' && this?.open) return undefined
    return gaps.find(([l, r]) => x > l && x < r)
  }
  // The storm can last longer than the route. New bands keep arriving until
  // the player has recovered three sparks. Never strand a missed objective.
  function wave(n) {
    if (battle) {
      const x = battle + 34 * n
      add('water', x + 6, 1.76, { wave: n })
      add(n % 2 ? 'jelly' : 'crab', x + 22, n % 2 ? 1.9 : 0, { wave: n })
      if (n % 2 === 1) add('heart', x + 29, 1.8, { wave: n })
      trailBattle(x, n)
      return
    }
    let x = storm + 38 * n
    add(n % 2 ? 'jelly' : 'crab', x + 20, n % 2 ? 1.72 : 0, { wave: n })
    add('spark', x + 20, 5.13, { wave: n })
    for (let i of [-3, -2, -1, 1, 2, 3])
      add('fish', x + 20 + i * 2.08, 1.64 + 3.42 * (1 - (i / 3) ** 2), { wave: n })
    if (n % 3 === 2) add('heart', x + 30, 2.1, { wave: n })
  }
  function trailBattle(x, n) {
    for (let i = 0; i < 5; i++)
      add('fish', x + 13 + i * 2.23, 1.89 + 1.49 * Math.sin(i * 0.66), { wave: n })
  }
  return {
    ...def,
    adventure,
    battle,
    day,
    index,
    length,
    items,
    gaps,
    hills,
    segments,
    storm,
    height,
    hole,
    wave,
    near,
    discardWaves,
  }
}
