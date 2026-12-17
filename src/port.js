import {
  poi,
  gems,
  buildings,
  plots,
  seasons,
  petNames,
  hydrate,
  rideIsland,
  buildHouse,
  undoHouse,
  arrive,
  islandKey,
  freshRide,
  countBits,
  nearest,
  findGem,
  adopt,
  blockedRide,
} from './harbor.js'
import { seaScene } from './seascape.js'
import { log, read, write, command, icon, note, row } from './postoffice.js'
import { alertText, copy } from './menus.js'
import { homeUrl } from './league.js'
import { paints } from './course.js'
const $ = (id) => document.getElementById(id)
const btn = (k, t, i = '', cls = 'small', off = false) => command('port-' + k, t, i, cls, off)
const waypoints = [5, 0, 7, 4, 8, 3, 2, 9, 1, 6, 10]
const controls = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'jump',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyX: 'dash',
}
export const harbor = hydrate(read(islandKey, null))
export function storeHarbor() {
  if (!write(islandKey, harbor)) alertText('进度只在本次游玩中保留，请允许浏览器本地存储。')
}
export function reward(kind, n = 2) {
  harbor.shells += n
  harbor.missions[kind] = (harbor.missions[kind] || 0) + 1
  storeHarbor()
}
const stat = (s) =>
  '<div class="harStat"><b>' +
  icon('stars') +
  s.shells +
  ' 贝壳</b><span>' +
  icon('patch-check-fill') +
  ' 藏品 ' +
  countBits(s.collection) +
  ' / ' +
  gems.length +
  '</span></div>'
export const buttons = (items, selected = -1) =>
  '<div class="optGrid">' +
  items
    .map(([key, title, mark, detail, off], i) =>
      btn(
        key,
        '<span>' + title + '<small>' + detail + '</small></span>',
        mark,
        i === selected ? 'tile8 picked' : 'tile8',
        off,
      ),
    )
    .join('') +
  '</div>'
export function expedition({ panel, screen, mode, render, tint, sound, home, open }) {
  const s = harbor
  let r = freshRide(),
    keys = {},
    map = null,
    active = false,
    nearestId = -1,
    aim = null,
    lot = 0,
    move = -1,
    visit = null,
    job = 0
  const data = () => visit || s
  const overlay = $('harbor')
  function enter(i = -1) {
    if (!active && i < 0) r = freshRide()
    if (blockedRide(r.x, r.z, r.h, data().places, r.lean)) arrive(r, 1, data().places)
    active = true
    if (!map) map = seaScene(render(), data(), paints[tint()][1])
    if (i >= 0) arrive(r, i, data().places)
    r.orbit = 0.29
    keys = {}
    screen('explore')
    overlay.hidden = false
    $('utility').hidden = true
    draw(0)
  }
  function reset() {
    if (active) map?.dispose()
    map = null
    active = false
    keys = {}
    visit = null
    aim = null
    job = 0
    move = -1
    lot = 0
    overlay.hidden = true
  }
  function openMap() {
    keys = {}
    const positions = [
      [37, 61],
      [22, 72],
      [22, 50],
      [36, 38],
      [54, 46],
      [64, 63],
      [36, 86],
      [86, 65],
      [37, 13],
      [8, 61],
      [52, 76],
    ]
    const labels = poi
      .map(
        ([title, x, z, i], idx) =>
          '<button class="pin8" data-a="port-go' +
          idx +
          '" style="left:' +
          positions[idx][0] +
          '%;top:' +
          positions[idx][1] +
          '%" aria-label="' +
          title +
          '">' +
          icon(i) +
          '<b>' +
          title +
          '</b></button>',
      )
      .join('')
    panel(
      'portMap',
      '海风群岛',
      'ISLANDS　/　' + countBits(s.seen) + ' 个足迹',
      '<div class="seaMap"><em></em><em></em><em></em><div class="jetty"></div><div class="jetty north"></div>' +
        labels +
        '<i class="dot8" style="left:' +
        ((r.x + 54) / 145) * 100 +
        '%;top:' +
        ((r.z + 93) / 140) * 100 +
        '%"></i></div>' +
        note('点地标快速前往。沿木桥向东去鲸歌岛，向北去钟摆岛。') +
        row(
          btn('album', '收藏', 'collection-fill'),
          btn('build', '家园', 'hammer'),
          btn('pets', '伙伴', 'heart-fill'),
        ) +
        row(
          btn('weather', '天气', 'sunset-fill'),
          btn('ride', '继续骑行', 'bicycle', 'small accent'),
          command('home', '主菜单', 'house-fill'),
        ),
    )
  }
  function build() {
    if (visit) return
    keys = {}
    if (!active) enter(1)
    const prev = s.places[lot]
    const slots = s.places
      .map((n, i) =>
        btn(
          'lot' + i,
          '<b>' + (i + 1) + '</b>' + (buildings[n]?.[0] || '空地'),
          '',
          lot === i ? 'plot chosen' : 'plot',
        ),
      )
      .join('')
    panel(
      'portBuild',
      '贝壳小屋',
      'MY ISLAND　/　' + s.shells + ' 贝壳',
      '<div class="plotGrid">' +
        slots +
        '</div>' +
        (move >= 0
          ? note('点选另一块地，与 ' + (move + 1) + ' 号地交换位置。') +
            btn('buildReset', '取消移动', 'x-lg')
          : buttons(
              buildings.map(([label, cost, sign], i) => [
                'make' + i,
                label,
                sign,
                i === prev ? '已建成' : cost + ' 贝壳',
                i === prev,
              ]),
              prev,
            ) +
            note('先选地块再建造。换建或拆除时全额返还贝壳。') +
            row(
              btn('move', '移动', 'arrow-left-right', 'small', prev < 0),
              btn('clear', '拆除', 'trash3-fill', 'small', prev < 0),
              btn('undo', '撤销', 'arrow-counterclockwise', 'small', !s.buildHistory.length),
            )) +
        row(
          btn('buildView', '回岛看看', 'house-fill', 'small accent'),
          btn('share', '邀请参观', 'share-fill'),
        ),
    )
    map.draw(r, 0, null, true)
  }
  function pets() {
    panel(
      'portMenu',
      '伙伴牧场',
      'CREW　/　' + s.shells + ' 贝壳',
      buttons(
        petNames.map((t, i) => [
          'pet' + i,
          t,
          ['bicycle', 'snow2', 'water', 'bug-fill'][i],
          i === s.pet ? '正在同行' : s.pets.includes(i) ? '可同行' : '领养 · 6 贝壳',
        ]),
        s.pet,
      ) +
        note('伙伴会坐上自行车的后座。探索藏品或完成骑行，都能赚取贝壳。') +
        row(btn('garage', '车行', 'bicycle'), btn('ride', '出发', 'play-fill', 'small accent')),
    )
  }
  function album() {
    const list = gems.map(([title, x, z, idx, clue], i) => [
      'find' + i,
      s.collection & (1 << i) ? title : '藏品 ' + String(i + 1).padStart(2, '0'),
      s.collection & (1 << i) ? 'patch-check-fill' : 'compass-fill',
      clue,
    ])
    panel(
      'portAlbum',
      '航海博物馆',
      'COLLECTION　/　' + countBits(s.collection) + ' · 12',
      stat(s) +
        '<div class="album8">' +
        buttons(list) +
        '</div>' +
        note('点击藏品可导航。集齐 12 件获得金羽纪念帽与 10 贝壳。') +
        '<div class="badges8">' +
        [
          ['海岛邮差', log.filter((a) => a?.delivered).length + ' / 6'],
          ['鲸背邮局', s.missions.whale || 0],
          ['时空接力', s.missions.echo || 0],
          ['派对胜场', s.missions.party || 0],
          ['港口快递', s.delivery],
          ['城市邮戳', Object.keys(s.awards).filter((k) => k.startsWith('cup')).length],
        ]
          .map(([label, n]) => '<span>' + label + '<b>' + n + '</b></span>')
          .join('') +
        '</div>' +
        row(btn('map', '地图', 'map-fill'), btn('ride', '继续骑行', 'bicycle', 'small accent')),
    )
  }
  function garage() {
    const l = [
      ['rim', '轮圈', 'bicycle', ['原装', '琥珀金', '薄荷蓝', '樱花粉']],
      ['trail', '车尾光点', 'stars', ['关闭', '流金', '浪花', '花瓣']],
      ['pack', '邮包', 'box-seam-fill', ['轻装', '经典', '海蓝', '柑橘']],
    ]
    panel(
      'portMenu',
      '珊瑚车行',
      'BIKE SHOP',
      '<div class="shop8">' +
        l
          .map(([k, t, i, n]) =>
            btn(
              'gear' + k,
              t + '<strong>' + n[s[k]] + '</strong>' + icon('arrow-repeat'),
              i,
              'shopRow',
            ),
          )
          .join('') +
        '</div>' +
        note('点选一行切换外观。尾迹和背包在自由骑行时展示，配色与轮圈也会带进冒险。') +
        row(btn('pets', '伙伴', 'heart-fill'), btn('ride', '试骑', 'bicycle', 'small accent')),
    )
  }
  function weather() {
    panel(
      'portMenu',
      '风车气象站',
      'FORECAST',
      buttons(
        seasons.map((v, i) => [
          'sky' + i,
          v,
          ['sunset-fill', 'sunset-fill', 'moon-stars-fill', 'droplet-fill', 'wind'][i],
          ['碧海晴空', '金色海岸', '紫色夜空', '雨天刹车更慢', '向东顺风加速'][i],
        ]),
        s.weather,
      ) +
        note('天气只影响自由骑行，比赛会使用统一条件。') +
        btn('ride', '继续骑行', 'play-fill', 'cta'),
    )
  }
  function stop() {
    if (visit) return
    if (nearestId < 0) return openMap()
    switch (nearestId) {
      case 0:
        return open('post')
      case 1:
        return build()
      case 2:
        return pets()
      case 3:
        return album()
      case 4:
        return open('cup')
      case 5:
        return express()
      case 6:
        return weather()
      case 7:
        return open('whale')
      case 8:
        return open('echo')
      case 9:
        return open('party')
      case 10:
        return garage()
    }
  }
  function express() {
    const i = waypoints[(s.delivery + 1) % waypoints.length]
    panel(
      'portMenu',
      '港口特快',
      'HARBOR EXPRESS',
      note('目的地 · ' + poi[i][0]) +
        note('跟随方向标骑到目的地附近，送达后领取 4 枚贝壳。传送会取消配送。') +
        btn('order' + i, '接单出发', 'envelope-fill', 'cta'),
    )
  }
  function intro() {
    panel(
      'portMenu',
      '欢迎回到海风群岛',
      'FREE RIDE',
      note('沿着金色小路收集发光的海星，攒贝壳建家园。遇到邮局和牧场，可以停车进去看看。') +
        '<div class="guide8">' +
        icon('compass-fill') +
        ' ' +
        (document.body.classList.contains('touch')
          ? '用左侧方向键转向，右侧按钮前进、后退和跳跃。'
          : 'W/S 前进与后退 · A/D 转向 · 空格跳跃 · Shift 冲刺 · E 互动') +
        '</div>' +
        btn('welcome', '出发找宝藏', 'bicycle', 'cta'),
    )
  }
  function choose(k) {
    if (visit && !['turn', 'home', 'ride', 'map'].includes(k)) return
    if (k.startsWith('go') && !visit) {
      job = 0
      aim = null
      return enter(+k.slice(2))
    }
    if (k.startsWith('find')) {
      job = 0
      aim = gems[+k.slice(4)]
      return enter()
    }
    if (k.startsWith('order')) {
      const n = +k.slice(5)
      aim = poi[n]
      job = n + 1
      return enter()
    }
    if (k.startsWith('sky')) {
      s.weather = +k.slice(3)
      storeHarbor()
      return enter()
    }
    if (/^pet\d$/.test(k)) {
      if (!adopt(s, +k.slice(3))) alertText('还缺贝壳，去找发光的海星吧。')
      storeHarbor()
      return pets()
    }
    if (k.startsWith('gear')) {
      const id = k.slice(4)
      s[id] = (s[id] + 1) % 4
      storeHarbor()
      return garage()
    }
    if (k.startsWith('lot')) {
      lot = +k.slice(3)
      if (move >= 0) {
        buildHouse(s, lot, s.places[move], move)
        move = -1
        storeHarbor()
      }
      return build()
    }
    if (k.startsWith('make') || k === 'clear') {
      if (!buildHouse(s, lot, k === 'clear' ? -1 : +k.slice(4)))
        alertText('贝壳不足，试试收集海星或完成配送。')
      else sound.play('star')
      storeHarbor()
      return build()
    }
    switch (k) {
      case 'enter':
        enter()
        if (!s.info) intro()
        break
      case 'welcome':
        s.info = true
        storeHarbor()
        return enter()
      case 'ride':
        move = -1
        return enter()
      case 'map':
        return visit ? home() : openMap()
      case 'build':
        return build()
      case 'buildView':
        job = 0
        aim = null
        move = -1
        return enter(1)
      case 'buildReset':
        move = -1
        return build()
      case 'move':
        move = lot
        return build()
      case 'undo':
        if (!undoHouse(s)) alertText('请先攒够撤销所需的贝壳。')
        storeHarbor()
        return build()
      case 'pets':
        return pets()
      case 'garage':
        return garage()
      case 'album':
        return album()
      case 'weather':
        return weather()
      case 'share':
        return copy(homeUrl + '#visit=' + s.places.map((p) => p + 1).join('') + s.pet + s.weather)
      case 'stop':
        return stop()
      case 'home':
        return home()
      case 'turn':
        r.orbit = r.orbit ? 0 : 1.14
        return
    }
  }
  function draw(dt) {
    if (!active || !map) return
    if (mode() !== 'explore') return
    const save = data()
    for (let left = dt; left > 0; left -= 1 / 90) {
      rideIsland(r, keys, save, Math.min(left, 1 / 90))
      keys.dash = keys.jump = false
    }
    if (mode() === 'explore' && !visit) {
      for (let i = 0; i < gems.length; i++)
        if (Math.hypot(gems[i][1] - r.x, gems[i][2] - r.z) < 1.89 && findGem(s, i)) {
          sound.play('star')
          alertText('发现 ' + gems[i][0] + ' · +3 贝壳')
          storeHarbor()
        }
      if (aim && Math.hypot(aim[1] - r.x, aim[2] - r.z) < (job ? 6.5 : 1.9)) {
        if (job) {
          s.delivery++
          reward('express', 4)
          sound.play('finish')
          alertText('已送至' + aim[0] + ' · +4 贝壳')
        }
        aim = null
        job = 0
      }
    }
    map.draw(r, dt, aim || (!visit && gems.find((o, j) => !(save.collection & (1 << j)))), false)
    const [i, d] = nearest(r)
    nearestId = d < 7.6 ? i : -1
    if (!visit && nearestId >= 0 && !(s.seen & (1 << i))) {
      s.seen |= 1 << i
      storeHarbor()
    }
    const label = visit ? '访客模式 · 只读' : d > 9 ? '海风群岛' : poi[i][0]
    $('where8').textContent = label
    $('cash8').textContent = visit
      ? '好友的家园'
      : s.shells + ' 贝壳　' + countBits(s.collection) + '/12'
    const next = aim || gems.find((o, j) => !(save.collection & (1 << j)))
    $('target8').hidden = !next || !!visit
    if (next && !visit) {
      const [, x, z] = next
      $('goal8').textContent = next[0] + ' · ' + Math.ceil(Math.hypot(x - r.x, z - r.z)) + ' 米'
      $('arrow8').style.transform = 'rotate(' + (r.h + r.orbit - Math.atan2(r.z - z, x - r.x)) + 'rad)'
    }
    $('interact8').hidden = nearestId < 0 || !!visit
    if (nearestId >= 0)
      $('interact8').textContent =
        (document.body.classList.contains('touch') ? '' : 'E　') + poi[nearestId][4]
    $('energy8').style.transform = 'scaleX(' + r.energy + ')'
    $('mini8').style.cssText =
      'left:' +
      ((r.x + 54) / 145) * 100 +
      '%;top:' +
      ((r.z + 93) / 140) * 100 +
      '%;transform:rotate(' +
      (Math.PI / 2 - r.h) +
      'rad)'
    $('at8').hidden = !!visit
  }
  function press(k, down) {
    if (mode() !== 'explore') return
    keys[k] = down
  }
  function key(code, down) {
    if (controls[code]) press(controls[code], down)
    else if (down) {
      if (!visit && (code === 'KeyE' || code === 'Enter')) stop()
      if (code === 'KeyQ') choose('turn')
      if (code === 'Escape' || code === 'KeyP' || code === 'Tab') choose('map')
    }
  }
  function invite(q) {
    const layout = q.get('visit')
    if (!/^[0-6]{6}[0-3][0-4]$/.test(layout)) return false
    visit = hydrate({
      places: [...layout.slice(0, 6)].map((x) => x - 1),
      pet: +layout[6],
      pets: [2, 3],
      weather: +layout[7],
      collection: 4095,
    })
    enter(1)
    alertText('欢迎参观好友的家园，点房子图标返回主菜单。')
    return true
  }
  overlay.querySelectorAll('[data-port]').forEach(
    (el) =>
      (el.onclick = () => {
        sound.unlock()
        sound.play('click')
        choose(el.dataset.port)
      }),
  )
  overlay.querySelectorAll('[data-dir]').forEach((el) => {
    el.onpointerdown = (e) => {
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      press(el.dataset.dir, true)
    }
    el.onlostpointercapture = el.onpointerup = el.onpointercancel = () => press(el.dataset.dir, false)
  })
  return {
    choose,
    draw,
    invite,
    reset,
    key,
    clear: () => {
      keys = {}
    },
    get active() {
      return active
    },
    get ride() {
      return r
    },
    get scene() {
      return map
    },
  }
}
