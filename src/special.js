import { tr, localized } from './i18n.js'
export const tales = localized(() => ({
  whale: {
    title: tr('鲸背邮局'),
    theme: 0,
    parcel: tr('鲸歌信'),
    special: 'whale',
    mass: 0,
    route: ['beach', 'crab*', 'long*', 'roof', 'flag', 'launch', 'whale', 'drift', 'bounce*', 'finish'],
  },
  echo: {
    title: tr('等我一下'),
    theme: 1,
    parcel: tr('昨日的信'),
    special: 'echo',
    mass: 0,
    route: ['beach', 'crab*', 'switch', 'bank', 'finish'],
  },
  bridge: {
    title: tr('等我一下'),
    theme: 1,
    parcel: tr('未来的信'),
    special: 'bridge',
    mass: 0,
    route: ['beach', 'crab*', 'bridge', 'bank', 'finish'],
  },
  tandem: {
    title: tr('双人自行车'),
    theme: 2,
    parcel: tr('双人包裹'),
    special: 'tandem',
    mass: 1,
    route: ['beach', 'fountain', 'short*', 'pair*', 'flag', 'long*', 'bounce', 'battle'],
    boss: 'crabKing',
  },
}))
export const switchAt = 59,
  bridgeStart = 68,
  whaleCentre = 182,
  boxAt = 184
export function beforeSpecial(g, key, emit) {
  const kind = g.map.adventure?.special
  if (!kind) return
  if (kind === 'bridge') {
    const prev = g.options.echo
    if (!prev?.length) return
    const ride = prev[Math.min(g.ticks - 1, prev.length - 1)]
    g.shadow = ride
    if (!g.gate && ride[0] >= switchAt) {
      g.gate = g.ticks
      emit('flag', { kind: 'flag', x: switchAt, h: 0.2, id: 0 })
      emit('bell')
      g.tip = tr('昨天的你放下了吊桥！')
      g.tipTime = 2
    }
    g.bridge = g.gate ? Math.min(1, (g.ticks - g.gate) / 68) : 0
    g.map.open = g.bridge >= 0.93
  }
  if (kind === 'whale') {
    if (key.spray && g.x >= boxAt - 23 && g.x <= boxAt - 1.3 && !g.letter && !g.delivered) {
      const d = boxAt - g.x - 1.9
      g.letter = {
        x: g.x + 1.9,
        y: g.y + 3.81,
        start: g.ticks,
        flight: Math.round((0.33 + d * 0.022) * 120),
      }
      g.gulp = 0.23
      emit('send')
    }
    if (g.letter && !g.delivered && g.ticks - g.letter.start >= g.letter.flight) {
      g.delivered = true
      g.tip = tr('邮件送达！准备乘水柱升空')
      g.tipTime = 2
      g.points += 1500
      emit('star', { kind: 'star', x: boxAt, h: 3.08, id: 0 })
    }
    if (g.x > boxAt + 5 && !g.delivered && !g.letter) {
      g.health--
      g.falls++
      g.phase = 'fall'
      g.eventTime = 0
      g.rescue = boxAt - 28
      emit('splash')
      return
    }
    if (g.delivered && g.x > boxAt + 9 && !g.spout) {
      g.spout = g.ticks
      g.vy = 24
      g.wind = 1.86
      g.ground = false
      g.air = 0
      emit('wind')
    }
    key.spray = false
  }
}
export function afterSpecial(g) {
  if (g.map.adventure?.special === 'bridge' && !g.map.open && g.x > bridgeStart - 3.18) {
    g.x = bridgeStart - 3.18
    g.v = 0
    g.boost = 0
    if (!g.gate) {
      g.tip = tr('等高架上的你放下吊桥')
      g.tipTime = 0.75
    }
  }
  if (g.map.adventure?.special === 'echo') {
    g.past ??= []
    g.past.push([g.x, g.y, g.roll, g.angle, g.fly])
    if (!g.switch && g.x >= switchAt) {
      g.switch = g.ticks
      g.tip = tr('踏板已触发 · 下一圈走上层')
      g.tipTime = 2.4
    }
  }
}
