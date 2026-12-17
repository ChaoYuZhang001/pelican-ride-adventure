import { languageMenu, selectLocale } from './language.js'
import { tr } from './i18n.js'
import { prefs, settings } from './settings.js'
import { cinema } from './cinema.js'
import { games } from './party.js'
import { personalCup } from './personal.js'
import { competition } from './cup.js'
import { tales, boxAt } from './special.js'
import { expedition, harbor, reward, buttons } from './port.js'
import { command, row, note } from './postoffice.js'
import { multiplayer } from './arena.js'
import { workshopUI } from './studio.js'
import { postOffice, rank, progress } from './postoffice.js'
import { createMenus, alertText } from './menus.js'
import { formatTime, valid } from './replay.js'
import { setupRace, raceStep, profile, keep, today } from './league.js'
import { makeView } from './view.js'
import { stages, paints } from './course.js'
import { createGame, newKeys, step, advance, bits, retryCheckpoint } from './physics.js'
import { music } from './sound.js'
import { motorClub } from './garage.js'
import { compareRun } from './developer.js'
import { imageStudio } from './sharing.js'

const $ = (id) => document.getElementById(id)
const icon = (i) => '<i class="i-' + i + '" aria-hidden="true"></i>'
const number = (n) => String(n).padStart(2, '0')
const duration = (t) => number(Math.floor(t / 60)) + ':' + number(Math.floor(t % 60))
const icons = ['water', 'flower1', 'tree-fill', 'snow2', 'buildings-fill']
const rating = (mask) =>
  [1, 2, 4].map((i) => '<i class="i-star-fill ' + (mask & i ? 'on' : '') + '"></i>').join('')
const profileKey = 'pelican.ride.v1'
let data = { sound: true, paint: 0, records: [] }
try {
  const saved = JSON.parse(localStorage.getItem(profileKey))
  if (Array.isArray(saved?.records)) {
    data.sound = saved.sound !== false
    data.records = stages.map((_, i) => {
      const r = saved.records[i]
      return r && Number.isFinite(r.time) && Number.isFinite(r.score)
        ? { score: r.score, time: r.time, stars: r.stars & 7 }
        : null
    })
    if (Number.isInteger(saved.paint) && paints[saved.paint]) data.paint = saved.paint
  }
} catch {}
const save = () => {
  try {
    localStorage.setItem(profileKey, JSON.stringify(data))
  } catch {}
}
const sum = () => data.records.reduce((s, r) => s + bits(r?.stars || 0), 0)
const level = () => {
  let i = stages.findIndex((_, j) => !data.records[j])
  return i < 0 ? 0 : i
}
const touch = () => document.body.classList.contains('touch')
document.body.classList.toggle(
  'touch',
  navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches,
)
let g = null,
  mode = 'home',
  view,
  frameTime = 0,
  lag = 0,
  key = newKeys(),
  savedFocus
const sound = music()
const studio10 = imageStudio(() => view.render)
const league = createMenus({
  poster: studio10.open,
  watch: (run, returnToChallenge) => {
    films.open({ ...run, spray: [] }, true, returnToChallenge)
    if (returnToChallenge) view.paint(paints[1][1])
  },
  panel,
  start,
  back: () => screen('home'),
  game: () => g,
  mode: () => mode,
  paint: () => data.paint,
})
const arena = multiplayer({
  panel,
  start,
  home,
  game: () => g,
  mode: () => mode,
  paint: () => data.paint,
})
const studio = workshopUI({
  panel,
  start,
  game: () => g,
  paint: () => data.paint,
  host: (code) => arena.menu(code),
})
const opts = settings({ panel, data, apply: applyPrefs })
function applyPrefs() {
  document.body.classList.toggle('bigTouch', prefs.big)
  scale = prefs.quality === 1 ? 0.56 : 1
  view.tune(scale)
  view.steady(prefs.calm)
  redraw = true
}
const films = cinema({ panel, screen, view: () => view, sound, home, game: () => g, back: result })
const party = games({ panel, mode: () => mode, screen, render: () => view.render, sound, home })
const solo = personalCup({ panel, start, mode: () => mode, game: () => g, tint: () => data.paint })
const cup = competition({ panel, start, mode: () => mode, tint: () => data.paint, game: () => g })
const port = expedition({
  panel,
  screen,
  mode: () => mode,
  render: () => view.render,
  tint: () => data.paint,
  sound,
  home,
  open: (a) => {
    home()
    choose(a)
  },
})
const post = postOffice({ panel, start, rating })
const club = motorClub({
  poster: studio10.open,
  render: () => view.render,
  screen,
  sound,
  home,
  tint: () => paints[data.paint][1],
  calm: () => prefs.calm,
  explore: () => port.choose('ride'),
})
function audioState() {
  sound.set(data.sound)
  $('audio').innerHTML = icon(data.sound ? 'volume-up-fill' : 'volume-mute-fill')
  $('audio').setAttribute('aria-label', data.sound ? tr('静音') : tr('开启声音'))
}
function hud() {
  const m = g.map,
    index = m.index
  $('hud').classList.toggle('night', index === 3 || index === 4)
  Array.from($('hearts').children).forEach((e, i) => e.classList.toggle('off', i >= g.health))
  const val = (e, s) => {
    if (e.textContent !== String(s)) e.textContent = s
  }
  const story = m.adventure && !m.adventure.author
  $('spray').hidden = $('cargo').hidden = !story
  if (story) {
    val($('cargo'), m.adventure.parcel + ' · ' + (g.stamp ? tr('已盖戳') : tr('配送中')))
    val($('spray').lastElementChild, (touch() ? '' : 'E · ') + g.water)
    $('spray').classList.toggle('empty', !g.water)
  }
  val($('total'), g.fish)
  val($('timebox'), formatTime(g.ticks))
  $('vs').hidden = !g.duel || g.phase === 'finish' || g.phase === 'win'
  if (g.duel) {
    const delta = g.x - g.duel.game.x
    const diff =
      Math.abs(delta) < 0.12
        ? tr('并驾齐驱')
        : delta > 0
          ? tr('你领先 ') + delta.toFixed(1) + ' m'
          : tr('你落后 ') + (-delta).toFixed(1) + ' m'
    val(
      $('vs'),
      g.duel.scoreRace
        ? tr('得分') +
            ' ' +
            g.points +
            ' / ' +
            g.duel.stats.score +
            ' · AI ' +
            formatTime(g.duel.stats.ticks)
        : g.duel.name + ' · ' + (g.duel.game.phase === 'finish' ? tr('已抵达') : diff),
    )
  }
  if ($('stars').dataset.mask !== String(g.starMask)) {
    $('stars').dataset.mask = g.starMask
    $('stars').innerHTML = rating(g.starMask)
  }
  $('charge').style.transform = 'scaleX(' + g.energy + ')'
  $('dash').classList.toggle('wait', g.energy < 0.999)
  const boss = m.battle && g.enemySeen && g.bossHits < 3
  const storm = m.storm && g.enemySeen && g.sparks < 3
  val(
    $('stage'),
    g.options?.competition?.op === 'solo'
      ? tr('个人赛 · ') + tr(g.options.competition.race.name)
      : m.day
        ? tr('每日 · ') + m.name
        : number(index + 1) + '  ' + m.name,
  )
  const progress = boss
    ? 0.72 + g.bossHits * 0.08
    : m.battle
      ? g.bossHits === 3
        ? 0.96 + 0.04 * (1 - (g.goal - g.x) / 22)
        : (0.72 * g.x) / m.battle
      : storm
        ? 0.72 + g.sparks * 0.08
        : m.storm
          ? g.sparks === 3
            ? 0.96 + 0.04 * (1 - (g.goal - g.x) / 19)
            : (0.72 * g.x) / m.storm
          : g.x / g.goal
  val(
    $('distance'),
    boss
      ? tr('喷水 ') + g.bossHits + '/3'
      : storm
        ? tr('光珠 ') + g.sparks + '/3'
        : Math.min(100, Math.floor(progress * 100)) + '%',
  )
  $('trail').style.width = Math.min(100, progress * 100) + '%'
  let hint = '',
    warning = ''
  if (g.time < 3.38)
    hint = m.adventure
      ? story
        ? touch()
          ? tr('自动骑行 · 长按 ↑ 滑翔')
          : tr('自动骑行 · 长按空格滑翔')
        : tr('创作工坊 · 空中再按跳跃可翻转')
      : index === 0 && !m.day
        ? touch()
          ? tr('自动骑行 · 轻点 ↑ 跳跃，长按滑翔')
          : tr('自动骑行 · 轻按空格跳跃，长按滑翔')
        : m.sub
  if (g.ground && g.phase === 'ride') {
    const next = m.gaps.find(([l, r]) => l > g.x && l - g.x < g.v * 1.45 && r - l < 12)
    if (next) {
      const [l, r] = next
      const now = l - g.x < g.v * 0.46
      if (index === 0 || r - l > 7.5)
        warning = now
          ? tr('↑  现在起跳')
          : r - l > 7.5
            ? tr('前方长桥缺口 · 长按滑翔')
            : tr('断桥在前方')
    }
    if (!m.adventure && !m.day && index === 0 && g.x > 28 && g.x < 38.7) {
      hint = ''
      warning = g.x > 32.85 ? tr('↑  起跳拿海星') : tr('跟着小鱼起跳')
    }
    if (!m.adventure && !m.day && index === 0 && g.x > 99 && g.x < 111)
      hint = touch() ? tr('闪电键冲刺 · 收集小鱼充能') : tr('按 Shift 冲刺 · 收集小鱼充能')
  }
  if (g.tipTime > 0) hint = g.tip
  if (m.adventure?.special) {
    const kind = m.adventure.special
    val($('stage'), m.adventure.title)
    const duo = kind === 'tandem'
    $('spray').hidden = !duo && kind !== 'whale'
    if (kind === 'whale') {
      val($('cargo'), g.delivered ? tr('鲸歌信 · 已送达') : tr('鲸歌信 · 待投递'))
      $('spray').firstElementChild.className = 'i-envelope-fill'
      val($('spray').lastElementChild, (touch() ? '' : 'E · ') + tr('投信'))
      const ready = g.x >= boxAt - 23 && g.x <= boxAt - 1.3 && !g.letter
      $('spray').classList.toggle('empty', !ready)
      if (ready) hint = touch() ? tr('现在点信封投递！') : tr('现在按 E 投递！')
      if (g.x > 135 && g.x < 161) hint = tr('靠近鲸鱼时，准备投信')
      if (g.delivered) warning = ''
    }
    if (kind === 'echo' && g.x > 30 && !g.switch) hint = tr('第一圈 · 骑过金色踏板')
    if (kind === 'bridge' && !g.gate) {
      hint = tr('第二圈 · 等待下层的你开启吊桥')
      warning = ''
    }
    if (duo && g.time < 4) hint = tr('前座 A / D 控速 · 后座 ↑ 跳跃，E 喷水')
  }
  if (g.phase === 'fall') {
    warning = ''
    hint = g.health ? tr('扑通！') : tr('落水了…')
  }
  if (g.phase === 'finish' || g.phase === 'win') {
    hint = ''
    warning = ''
  }
  if (warning) hint = ''
  for (const [name, txt] of [
    ['tip', hint],
    ['warning', warning],
    ['toast', g.chain >= 6 && g.chainTime > 0.08 && !warning ? tr('连续收集  × ') + g.chain : ''],
  ]) {
    $(name).hidden = !txt
    val($(name), txt)
  }
  $('hotkeys').hidden = g.time > 7.59
}
function closeModal() {
  $('modal').hidden = true
  $('card').innerHTML = ''
  $('profile').inert = false
  $('home').inert = false
  $('utility').inert = false
  $('games8').inert = false
  $('harbor').inert = false
  $('hud').inert = false
  if (savedFocus && savedFocus.isConnected) savedFocus.focus({ preventScroll: true })
  savedFocus = null
}
function screen(name) {
  mode = name
  key = newKeys()
  lag = 0
  frameTime = 0
  closeModal()
  $('home').hidden = !['home'].includes(name)
  $('hud').hidden = !g
  $('pause').hidden = !g
  $('map').hidden = $('help').hidden = !!g
  $('utility').hidden = false
  $('profile').hidden = $('language').hidden = $('github').hidden = name !== 'home'
  if (name === 'home') {
    league.title()
    $('post').lastElementChild.textContent = rank() ? tr('海岛邮路　') + progress() : tr('海岛邮路')
  }
  if (g) hud()
  $('harbor').hidden = name !== 'explore'
}
function panel(name, title, tag, body, canClose = true) {
  mode = name
  key = newKeys()
  if ($('modal').hidden) savedFocus = document.activeElement
  $('profile').inert = true
  $('home').inert = true
  $('utility').inert = true
  $('games8').inert = true
  $('harbor').inert = true
  $('hud').inert = true
  $('modal').hidden = false
  $('card').innerHTML =
    (canClose
      ? '<button class="round" data-a="close" aria-label="' +
        tr('关闭') +
        '">' +
        icon('x-lg') +
        '</button>'
      : '') +
    '<div class="kicker">' +
    tag +
    '</div><h2 id="heading">' +
    title +
    '</h2>' +
    body
  if (
    g?.clip &&
    (['workEnd', 'letterEnd', 'result', 'taleEnd'].includes(name) ||
      (['cup', 'solo'].includes(name) && !canClose))
  )
    $('card').insertAdjacentHTML(
      'beforeend',
      command('film-result', tr('精彩回放'), 'play-fill', 'replay8'),
    )
  $('card').scrollTop = 0
  $('card').dataset.screen = name
  const focus =
    $('card').querySelector('.cta:enabled,button[aria-pressed=true],button.accent:enabled') ||
    $('card').querySelector('button:not(:disabled)')
  if (focus && !touch()) focus.focus({ preventScroll: true })
}
function action(a, label, sign, primary = false) {
  return (
    '<button data-a="' +
    a +
    '" class="' +
    (primary ? 'cta' : 'small') +
    '">' +
    icon(sign) +
    label +
    '</button>'
  )
}
const back = () => action('home', tr('主菜单'), 'house-fill')
const restart = () => action('again', tr('重玩本关'), 'arrow-repeat')
const menu = () => action('map', tr('选关'), 'map-fill')
function home(keepRoom = false) {
  club.reset()
  party.reset()
  port.reset()
  $('notice').hidden = true
  if (keepRoom !== true) arena.exit()
  g = null
  view.setup(null)
  view.paint(paints[data.paint][1])
  screen('home')
  view.draw(0)
}
function start(i, options = {}) {
  if (!options.online && options.day && options.day !== today()) return league.dailyMenu()
  if (i > 0 && !data.records[i - 1] && !options.open) return
  $('notice').hidden = true
  $('spray').firstElementChild.className = 'i-droplet-fill'
  port.reset()
  g = createGame(i, options.day || '', options.adventure)
  g.options = options
  setupRace(g, options.opponent)
  $('specter').textContent = options.opponent?.name || ''
  view.setup(g)
  screen('game')
  sound.play('start')
  view.draw(0)
  document.activeElement?.blur()
}
function goPause() {
  if (g?.options.online && mode === 'game') {
    const race = g.options.online
    if (document.hidden || performance.now() < race.leaveUntil) {
      home()
      return
    }
    race.leaveUntil = performance.now() + 3200
    alertText(tr('比赛还在继续，再按一次退出比赛'))
    return
  }
  if (mode === 'game' && !['finish', 'win', 'lost'].includes(g.phase)) {
    panel(
      'pause',
      tr('暂停骑行'),
      number(g.map.index + 1) + ' / ' + g.map.en,
      '<div class="sub">' +
        tr('轻按跳跃，长按滑翔。收集小鱼为冲刺充能。') +
        '</div>' +
        action('resume', tr('继续骑行'), 'play-fill', true) +
        '<div class="select">' +
        restart() +
        action('controls', tr('玩法'), 'question-lg') +
        back() +
        '</div>',
    )
  }
}
function controls() {
  const a = touch()
  panel(
    'help',
    tr('怎么玩'),
    'HOW TO PLAY',
    '<div class="how">' +
      [
        [
          'bicycle',
          a ? tr('自动骑行，按住左侧的 − 或 + 控速。') : tr('自动骑行，按住 ← 减速、→ 加速。'),
        ],
        ['wind', a ? tr('点 ↑ 跳跃，长按展开翅膀滑翔。') : tr('轻按空格跳跃，长按展开翅膀滑翔。')],
        [
          'lightning-charge-fill',
          a
            ? tr('收集小鱼充能。按闪电键冲刺，撞开挡路的螃蟹和水母。')
            : tr('收集小鱼充能。按 Shift 冲刺，撞开挡路的螃蟹和水母。'),
        ],
        [
          'droplet-fill',
          a
            ? tr('送信时拾取水滴，按水滴键喷水。空中再点一次 ↑ 可翻转。')
            : tr('送信时拾取水滴，按 E 喷水。起跳后再按一次空格可翻转。'),
        ],
        ['star-fill', tr('跟着鱼群穿过断桥和风柱。经典冒险中收集海星可以解锁新配色。')],
      ]
        .map(([k, text]) => '<span>' + icon(k) + text + '</span>')
        .join('') +
      '</div>' +
      action(g ? 'resume' : 'post-map', g ? tr('继续骑行') : tr('海岛邮路'), 'play-fill', true),
  )
}
function mapMenu() {
  panel(
    'levels',
    tr('航线图'),
    'ISLAND HOPPING',
    '<div class="itinerary">' +
      stages
        .map((s, i) => {
          const r = data.records[i],
            locked = i > 0 && !data.records[i - 1]
          return (
            '<button class="stage" data-a="level' +
            i +
            '" ' +
            (locked ? 'disabled' : '') +
            '><span class="emblem" style="--color:' +
            s.color +
            '">' +
            icon(icons[i]) +
            '</span><span><strong>' +
            number(i + 1) +
            '　' +
            s.name +
            '</strong><em>' +
            (locked
              ? tr('通过上一关解锁')
              : r
                ? tr('最佳 ') + duration(r.time) + ' · ' + tr('{n} 分', { n: r.score })
                : s.sub) +
            '</em></span><span class="rating">' +
            (locked ? icon('lock-fill') : rating(r?.stars || 0)) +
            '</span></button>'
          )
        })
        .join('') +
      '</div><div class="sub">' +
      tr('已收集 ') +
      sum() +
      tr(' / 15 颗海星') +
      '</div>',
  )
}
function wardrobe() {
  const n = sum()
  panel(
    'colors',
    tr('骑行配色'),
    'BIKE & SCARF',
    '<p class="sub">' +
      tr('已收集 ') +
      n +
      tr(' / 15 颗海星') +
      '</p><div class="colors">' +
      paints
        .map(([name, c, num], i) => {
          const on = data.paint === i,
            locked = n < num
          return (
            '<button data-a="paint' +
            i +
            '" class="paint" aria-pressed="' +
            on +
            '" style="--color:#' +
            c.toString(16).padStart(6, '0') +
            '" ' +
            (locked ? 'disabled' : '') +
            '>' +
            icon(on ? 'check-lg' : locked ? 'lock-fill' : 'bicycle') +
            name +
            '<small>' +
            (on ? tr('使用中') : locked ? num + tr(' 颗海星') : tr('已解锁')) +
            '</small></button>'
          )
        })
        .join('') +
      '</div>' +
      action('close', tr('完成'), 'check-lg', true),
  )
}
function storyMenu() {
  panel(
    'story',
    tr('特别关卡'),
    'SPECIAL DELIVERY',
    buttons([
      ['whale', tr('鲸背邮局'), 'water', tr('骑到鲸背，按 E 投信')],
      ['echo', tr('等我一下'), 'clock-fill', tr('和上一圈的自己合作')],
      ['tandem', tr('双人自行车'), 'people-fill', tr('两人同屏送快递')],
      ['relay', tr('候鸟接力'), 'send-fill', tr('用链接把下一棒交给好友')],
    ]) + note(tr('特别关卡独立计分，送达后可获得贝壳。')),
  )
}
function taleStart(kind) {
  const tale = tales[kind]
  panel(
    'tale',
    tale.title,
    'SPECIAL DELIVERY',
    '<div class="guide8">' +
      icon(kind === 'whale' ? 'water' : kind === 'echo' ? 'clock-fill' : 'people-fill') +
      {
        whale: tr('跳过断桥，看见鲸背上的红色信箱时按 E 或点投信。搭乘水柱飞过海沟！'),
        echo: tr('第一圈骑过踏板，第二圈要让上一圈的自己先到，放下吊桥。记得在桥前减速。'),
        tandem: tr(
          '同一台设备，两人合作。前座用 A / D 控速、Shift 冲刺。后座按 ↑ 跳跃，长按滑翔，按 E 用水滴击退巨蟹。手机上各管一侧。',
        ),
      }[kind] +
      '</div>' +
      command('launch-' + kind, tr('出发'), 'play-fill', 'cta') +
      row(command('story', tr('返回关卡'), 'arrow-left')),
  )
}
function taleResult() {
  const kind = g.map.adventure.special,
    win = g.phase === 'win'
  if (win && kind === 'echo')
    return panel(
      'taleEnd',
      tr('第一圈完成！'),
      'TIME LOOP',
      note(tr('第二圈你将骑上吊桥。等高架上的你压下踏板，听到车铃就能通过。')) +
        command('nextLoop', tr('出发 · 第二圈'), 'play-fill', 'cta') +
        row(restart(), back()),
      false,
    )
  if (win && !g.rewarded) {
    g.rewarded = true
    reward(kind === 'bridge' ? 'echo' : kind, 6)
  }
  const label = win
    ? kind === 'bridge'
      ? tr('与自己并肩冲线！')
      : kind === 'whale'
        ? tr('鲸歌信已送达！')
        : tr('双人快递送达！')
    : tr('再试一次')
  panel(
    'taleEnd',
    label,
    g.map.adventure.title,
    '<div class="career"><strong>' +
      formatTime(g.ticks) +
      '</strong><span>' +
      tr('{n} 分', { n: g.points }) +
      '</span><span>' +
      (win ? tr('+6 贝壳') : tr('未送达')) +
      '</span></div>' +
      note(
        win
          ? tr('回到家园可以用贝壳建造新建筑。')
          : kind === 'whale'
            ? tr('看准提示，按 E 或点信封投递。')
            : kind === 'bridge'
              ? tr('桥前先减速，等昨天的自己按下踏板。')
              : tr('跟着小鱼起跳，长按滑翔。'),
      ) +
      command(
        'again',
        kind === 'bridge' ? tr('重跑第二圈') : tr('再来一次'),
        'arrow-repeat',
        'cta',
      ) +
      row(command('story', tr('特别关卡'), 'stars'), back()),
    false,
  )
}
function result() {
  films.remember(g)
  if (g.options.competition?.op === 'solo') return solo.result(g)
  if (g.options.competition) return cup.result(g)
  if (g.map.adventure?.special) return taleResult()
  if (g.options.online) {
    arena.end(g)
    return arena.results()
  }
  const s = g.map.index,
    win = g.phase === 'win',
    last = s === 4,
    r = data.records[s]
  const before = sum()
  if (win && !g.rewarded) {
    g.rewarded = true
    reward('ride', 3)
  }
  if (g.map.adventure?.author) return studio.result(g)
  if (win && g.map.adventure && !g.map.adventure.author) return post.result(g)
  if (win && !g.evaluated) {
    g.evaluated = true
    g.personalBest = keep(g, g.trace)
  }
  const special = g.map.day || g.options.open || g.duel
  if (win && !g.map.day && (s === 0 || data.records[s - 1])) {
    data.records[s] = {
      time: Math.min(r?.time || Infinity, g.ticks / 120),
      stars: (r?.stars || 0) | g.starMask,
      score: Math.max(r?.score || 0, g.points),
    }
    save()
  }
  const newColor = paints
    .filter((p) => p[2] > before && p[2] <= sum())
    .map((p) => p[0])
    .join('、')
  const next =
    win && special
      ? action('again', g.duel ? tr('再比一次') : tr('再跑一次'), 'play-fill', true)
      : win
        ? last
          ? action('map', tr('查看航线'), 'map-fill', true)
          : action('next', tr('下一关'), 'play-fill', true)
        : action(
            'retry',
            g.checkpoint && !g.duel ? tr('回到存档旗') : tr('再次出发'),
            'arrow-repeat',
            true,
          )
  const diff = g.duel ? g.ticks - g.duel.run.frames : 0
  const target = g.duel?.scoreRace ? g.duel.stats : null
  const margin = target ? compareRun({ score: g.points, ticks: g.ticks }, target) : 0
  const title = !win
    ? tr('再试一次')
    : target
      ? margin > 0
        ? tr('打败开发者！')
        : margin === 0
          ? tr('不分胜负')
          : tr('挑战完成')
      : g.duel
        ? diff === 0
          ? tr('同时抵达！')
          : diff < 0
            ? tr('超越对手！')
            : tr('完成追逐！')
        : g.map.day
          ? tr('今日挑战完成！')
          : last && !special
            ? tr('五岛冒险完成！')
            : tr('成功抵达！')
  panel(
    'result',
    title,
    g.map.day ? 'DAILY · ' + g.map.day : number(s + 1) + ' / ' + g.map.en,
    '<div class="roundSummary"><div class="rating big">' +
      rating(g.starMask) +
      '</div><div class="stats">' +
      [tr('得分'), tr('小鱼'), tr('用时')]
        .map(
          (n, i) =>
            '<span>' + n + '<b>' + [g.points, g.fish, formatTime(g.ticks)][i] + '</b></span>',
        )
        .join('') +
      '</div>' +
      '<div class="sub">' +
      (win && target && g.points !== target.score
        ? (g.points > target.score ? tr('领先 ') : tr('落后 ')) +
          tr('{n} 分', { n: Math.abs(g.points - target.score) })
        : win && g.duel
          ? diff === 0
            ? target
              ? tr('开发者AI') + ' · ' + formatTime(target.ticks)
              : tr('不分胜负')
            : (diff < 0 ? tr('领先 ') : tr('落后 ')) +
              g.duel.name +
              ' ' +
              (Math.abs(diff) / 120).toFixed(2) +
              tr(' 秒')
          : win && g.map.day
            ? g.personalBest
              ? tr('本机最快！')
              : tr('刷新纪录，挑战每日榜')
            : win
              ? newColor
                ? tr('解锁新配色 · ') + newColor
                : special
                  ? tr('挑战本关最佳成绩，和其他骑手一较高下')
                  : last
                    ? tr('海风重归平静。你已集齐 ') + sum() + tr(' / 15 颗海星！')
                    : tr('下一站 · ') + stages[s + 1].name
              : tr('沿着鱼群起跳，长按滑翔跨过断桥。')) +
      '</div>' +
      '</div><div class="roundActions">' +
      (win ? '<div id="postbox">' + league.postUI(g) + '</div>' : '') +
      (win && !g.map.day && !g.unranked && valid(g.trace)
        ? command('lg-myimage', tr('分享战绩图'), 'share-fill', 'shareImage10')
        : '') +
      next +
      '<div class="select">' +
      (win && special ? menu() : restart()) +
      back() +
      '</div></div>',
    false,
  )
  if (win && profile.auto && !g.postedOnce) {
    g.postedOnce = true
    league.send(g)
  }
}
function onEvent(type, obj) {
  if (g.options.online && type === 'finish') arena.end(g)
  sound.play(type, g)
  view.event(type, obj)
  if (type === 'result' || type === 'loss') result()
}
function dismiss() {
  if (mode === 'language') return fromPrefs ? opts.menu() : screen('home')
  if (mode === 'prefsConfirm') return opts.menu()
  if (mode === 'prefs') return more()
  if (mode === 'film') return films.stop()
  if (mode === 'cinema') return films.choose('return')
  if (mode.startsWith('party') || mode === 'playing') return party.stop()
  if (mode === 'tale') return storyMenu()
  if (mode.startsWith('port')) return port.choose('ride')
  if (['more', 'story', 'party', 'cup', 'solo'].includes(mode)) return home()
  if (['multiplayer', 'connecting'].includes(mode)) return home()
  if (['studio', 'gallery', 'blueprint'].includes(mode)) {
    if (mode === 'studio') home()
    else if (mode === 'blueprint') studio.browse()
    else studio.editor()
    return
  }
  if (['atlas', 'mail', 'letters'].includes(mode)) {
    if (mode === 'mail' || mode === 'letters') post.map()
    else home()
    return
  }
  if (['league', 'race', 'day', 'personal', 'friends', 'rider', 'practice'].includes(mode)) {
    if (g && (g.phase === 'win' || g.phase === 'lost')) result()
    else if (g) home()
    else screen('home')
    return
  }
  if (mode === 'pause') screen('game')
  else if (mode === 'help' && g) {
    mode = 'game'
    goPause()
  } else if (['levels', 'colors', 'help'].includes(mode)) {
    if (g) home()
    else screen('home')
  }
}
function more() {
  panel(
    'more',
    tr('更多玩法'),
    'PICO　/　9.1',
    buttons([
      ['start', level() ? tr('继续冒险') : tr('经典冒险'), 'play-fill', tr('五岛闯关')],
      ['fleet', tr('载具车库'), 'speedometer2', tr('闯关赚贝壳')],
      ['arena', tr('多人竞速'), 'people-fill', tr('2 至 4 人联网')],
      ['studio', tr('创作工坊'), 'pencil-square', tr('编辑与分享赛道')],
      ['daily', tr('每日挑战'), 'sunset-fill', tr('每日同场竞速')],
      ['wardrobe', tr('骑行配色'), 'palette-fill', tr('车架与围巾')],
      ['garage', tr('珊瑚车行'), 'bicycle', tr('轮圈、尾迹和邮包')],
      ['album', tr('博物馆'), 'collection-fill', tr('藏品与成就')],
      ['pets', tr('牧场'), 'heart-fill', tr('选择伙伴')],
      ['build', tr('我的家园'), 'house-fill', tr('搭建与分享')],
      ['map', tr('群岛地图'), 'map-fill', tr('前往任意地点')],
      ['reel', tr('放映室'), 'play-fill', tr('回看与分享精彩片段')],
      ['prefs', tr('骑行设置'), 'gear-fill', tr('画质与进度备份')],
    ]),
  )
}
let fromPrefs = false
function choose(a) {
  if (a === 'port-fleet') {
    if (port.active || g) home()
    return club.open()
  }
  if (a === 'language') {
    fromPrefs = mode === 'prefs'
    return languageMenu(panel)
  }
  if (a.startsWith('lang-')) {
    $('notice').hidden = true
    const saved = selectLocale(a.slice(5))
    audioState()
    screen('home')
    if (fromPrefs) opts.menu()
    if (!saved) alertText(tr('仅本次生效，请允许本地存储以记住语言。'))
    return
  }
  if (a === 'port-prefs') return opts.menu()
  if (a.startsWith('pref-')) return opts.choose(a.slice(5))
  if (a === 'port-reel') return films.open()
  if (a.startsWith('film-')) return films.choose(a.slice(5))
  if (mode === 'story' && a.startsWith('port-')) return choose(a.slice(5))
  if (
    mode === 'more' &&
    a.startsWith('port-') &&
    ['start', 'arena', 'studio', 'daily', 'wardrobe'].includes(a.slice(5))
  )
    return choose(a.slice(5))
  if (a.startsWith('port-')) return port.choose(a.slice(5))
  if (a === 'post') return post.map()
  if (a === 'arena') return arena.menu()
  if (a === 'daily') return league.dailyMenu()
  if (a === 'studio') return studio.editor()
  if (a === 'wardrobe') return wardrobe()
  if (a === 'more') return more()
  if (a === 'story') return storyMenu()
  if (a === 'nextLoop')
    return start(1, { open: true, adventure: tales.bridge, echo: g.past, first: g.clip })
  if (a.startsWith('launch-')) {
    const t = tales[a.slice(7)]
    return start(t.theme, { adventure: t, open: true })
  }
  if (['echo', 'whale', 'tandem'].includes(a)) return taleStart(a)
  if (a === 'cup' || a === 'solo') return solo.open()
  if (a === 'teamcup') return cup.menu()
  if (a.startsWith('sr-')) return solo.choose(a.slice(3))
  if (a === 'relay') return cup.relayMenu()
  if (a.startsWith('cp-')) return cup.choose(a.slice(3))
  if (a === 'party') return party.menu()
  if (a.startsWith('py-')) return party.choose(a.slice(3))
  if (a.startsWith('mp-')) return arena.choose(a.slice(3))
  if (a.startsWith('st-')) return studio.choose(a.slice(3))
  if (a.startsWith('post-')) return post.choose(a.slice(5))
  if (a.startsWith('lg-')) return league.choose(a.slice(3))
  if (a.startsWith('level')) return start(+a.slice(5))
  if (a.startsWith('paint')) {
    let i = +a.slice(5)
    if (sum() >= paints[i][2]) {
      data.paint = i
      save()
      view.paint(paints[i][1])
      wardrobe()
    }
    return
  }
  switch (a) {
    case 'close':
      dismiss()
      break
    case 'controls':
      controls()
      break
    case 'home':
      home()
      break
    case 'start':
      start(level())
      break
    case 'next':
      start(g.map.index + 1)
      break
    case 'again':
      start(g.map.index, g.options)
      break
    case 'resume':
      screen('game')
      break
    case 'map':
      mapMenu()
      break
    case 'retry':
      if (g.checkpoint && !g.duel) {
        g.unranked = true
        retryCheckpoint(g)
        screen('game')
      } else start(g.map.index, g.options)
      break
  }
}
function playClick() {
  sound.unlock()
  sound.play('click')
}
$('card').onclick = (e) => {
  const a = e.target.closest('button')?.dataset.a
  if (a) {
    playClick()
    choose(a)
  }
}
$('modal').onclick = (e) => {
  if (e.target === $('modal')) dismiss()
}
for (let [id, fn] of Object.entries({
  post: post.map,
  explore: () => port.choose('enter'),
  open9: () => club.open(),
  dev10: () => choose('lg-developer'),
  more,
  party: () => choose('party'),
  story: () => choose('story'),
  cup: () => choose('cup'),
  language: () => choose('language'),
  map: mapMenu,
  help: controls,
  rank: () => league.leaderboard('global'),
  profile: () => league.openProfile(),
  pause: goPause,
})) {
  $(id).onclick = () => {
    playClick()
    fn()
  }
}
$('audio').onclick = () => {
  data.sound = !data.sound
  save()
  audioState()
  playClick()
  $('audio').blur()
}
if (!document.fullscreenEnabled) $('screen').hidden = true
$('screen').onclick = async () => {
  try {
    document.fullscreenElement
      ? await document.exitFullscreen()
      : await document.documentElement.requestFullscreen()
  } catch {}
  $('screen').blur()
}
document.onfullscreenchange = () => {
  $('screen').innerHTML = icon(document.fullscreenElement ? 'fullscreen-exit' : 'fullscreen')
}
addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'touch') document.body.classList.add('touch')
  },
  { passive: true },
)
const controlsByCode = {
  ArrowRight: 'gas',
  KeyD: 'gas',
  KeyW: 'gas',
  ArrowLeft: 'brake',
  KeyA: 'brake',
  ArrowDown: 'brake',
  KeyS: 'brake',
  KeyE: 'spray',
  KeyX: 'dash',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  Space: 'jump',
  ArrowUp: 'jump',
}
function control(k, down) {
  if (mode !== 'game' || (g.options.online && performance.now() < g.options.online.goAt)) return
  if (k === 'jump' && down && !key.jump) key.press = true
  if (k === 'spray') {
    if (down) key.spray = true
    return
  }
  if (k === 'dash') {
    if (down) key.dash = true
  } else key[k] = down
}
addEventListener('keydown', (e) => {
  if (studio10.active) return
  if (e.isComposing || e.keyCode === 229) return
  if (mode === 'solo' && ['SELECT', 'INPUT'].includes(e.target.tagName) && e.code !== 'Tab') {
    if (e.code === 'Escape' && e.target.tagName === 'INPUT') solo.choose('back')
    return
  }
  if (e.target.tagName === 'INPUT' && e.code !== 'Escape' && e.code !== 'Tab') {
    if (e.target.id === 'partyKey') {
      if (e.key === 'Enter') party.choose('join')
      return
    }
    if (e.key === 'Enter')
      e.target.id === 'roomKey'
        ? arena.choose('join')
        : league.choose(e.target.id === 'nickname' ? 'save' : 'add')
    return
  }
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (club.active && !['KeyM', 'KeyF'].includes(e.code)) {
    if (e.repeat && e.code !== 'Tab') e.preventDefault()
    else if (club.key(e.code, true)) e.preventDefault()
    return
  }
  if (mode === 'film' && e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) films.pause()
    return
  }
  if (mode === 'playing' && !['KeyM', 'KeyF'].includes(e.code)) {
    e.preventDefault()
    if (!e.repeat) party.key(e.code, true)
    return
  }
  if (mode === 'explore' && !['KeyM', 'KeyF'].includes(e.code)) {
    e.preventDefault()
    if (!e.repeat) port.key(e.code, true)
    return
  }
  const c = e.code,
    k = controlsByCode[c]
  if (c === 'Tab' && !$('modal').hidden) {
    const buttons = [
        ...$('card').querySelectorAll(
          'button:not(:disabled),input:not([hidden]),select:not(:disabled)',
        ),
      ].filter((el) => el.getClientRects().length),
      i = buttons.indexOf(document.activeElement)
    e.preventDefault()
    if (!buttons.length) return
    buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus()
    return
  }
  if (k && mode === 'game') e.preventDefault()
  if (e.repeat) return
  if (c === 'Escape' || c === 'KeyP') {
    if (mode === 'game') goPause()
    else dismiss()
    return
  }
  if (c === 'KeyF' && !$('screen').hidden) {
    $('screen').click()
    return
  }
  if (c === 'KeyM') {
    $('audio').click()
    return
  }
  if (mode === 'home' && (c === 'Enter' || c === 'Space') && !e.target.closest('button, a')) {
    e.preventDefault()
    $('explore').click()
    return
  }
  if (k) control(k, true)
})
addEventListener('keyup', (e) => {
  if (studio10.active) return
  if (club.active) return club.key(e.code, false)
  if (mode === 'playing') return party.key(e.code, false)
  if (mode === 'explore') return port.key(e.code, false)
  let k = controlsByCode[e.code]
  if (k) control(k, false)
})
for (let b of document.querySelectorAll('[data-control]')) {
  const k = b.dataset.control
  b.onpointerdown = (e) => {
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    b.classList.add('down')
    control(k, true)
  }
  b.onpointerup =
    b.onpointercancel =
    b.onlostpointercapture =
      () => {
        b.classList.remove('down')
        control(k, false)
      }
}
$('view').onpointerdown = (e) => {
  if (mode === 'game' && !touch()) {
    e.preventDefault()
    $('view').setPointerCapture(e.pointerId)
    control('jump', true)
  }
}
$('view').onpointerup = $('view').onpointercancel = () => {
  if (!touch()) control('jump', false)
}
document.addEventListener('contextmenu', (e) => {
  if (!e.target.closest('a,#shareStudio')) e.preventDefault()
})
addEventListener('blur', () => {
  club.blur()
  party.blur()
  port.clear()
  if (!g?.options.online) goPause()
  else key = newKeys()
})
document.onvisibilitychange = () => {
  frameTime = 0
  if (document.hidden) {
    club.blur()
    films.hidden()
    goPause()
  }
}
let performanceFrames = 0,
  scale = 1,
  slow = 0
let redraw = true
addEventListener('resize', () => {
  redraw = true
})
function update(dt) {
  if (club.active) {
    club.draw(dt)
    sound.tick(club.playing ? club.game.type : -1)
    return
  }
  if (films.active) {
    films.update(dt)
    return
  }
  if (party.active) {
    party.update(dt)
    sound.tick(mode === 'playing' ? 2 : -1)
    return
  }
  if (port.active) {
    port.draw(dt)
    sound.tick(mode === 'explore' ? 1 : -1)
    return
  }
  if (mode === 'game') {
    if (g.options.online) lag = arena.clock(g, dt)
    else lag += dt
    while (lag >= step && mode === 'game') {
      if (key.spray && g.phase === 'ride' && (!g.sprays || g.sprays.length <= 1500))
        (g.sprays ??= []).push(g.ticks)
      raceStep(g, key)
      advance(g, key, onEvent)
      lag -= step
    }
    hud()
  }
  sound.tick(mode === 'game' ? g.map.index : -1)
  view.draw(mode === 'game' || !g ? dt : 0)
}
let padState = [],
  padMode = '',
  padUsed = false
addEventListener('gamepadconnected', () => {
  padUsed = true
  alertText(tr('已连接手柄'))
})
function padInput() {
  if (studio10.active) return
  if (!padUsed || !navigator.getGamepads) return
  const pad = Array.from(navigator.getGamepads()).find(Boolean)
  const axis = (i) => pad?.axes?.[i] || 0
  const down = (i) => !!pad?.buttons?.[i]?.pressed
  const states = [
    axis(0) < -0.31 || down(14),
    axis(0) > 0.31 || down(15),
    axis(1) < -0.31 || down(12),
    axis(1) > 0.31 || down(13),
    down(0),
    down(1),
    down(2),
    down(9),
  ]
  if (padMode !== mode) {
    padMode = mode
    padState = padState.map((b, i) => (i < 4 ? false : b))
  }
  for (let i = 0; i < states.length; i++) {
    const b = states[i]
    if (b === !!padState[i]) continue
    if (b) sound.unlock()
    const c = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'KeyX', 'KeyE', 'Escape'][i]
    if (club.active) {
      if (b && i === 4 && !club.playing)
        $('fleet9').querySelector('.vShade .vPrimary,.showroom .vPrimary')?.click()
      else club.key(c, b)
    } else if (mode === 'explore') port.key(c, b)
    else if (mode === 'playing') party.key(c, b)
    else if (mode === 'game') {
      if (i === 7 && b) goPause()
      else if (i < 7) control(controlsByCode[c], b)
    } else if (b && i === 7) dismiss()
    else if (b && i === 4 && mode === 'home') $('explore').click()
    else if (b && i === 4 && mode !== 'film')
      $('card').querySelector('.cta:enabled,button.accent:enabled')?.click()
  }
  padState = states
}
function loop(now) {
  let dt = frameTime ? Math.min(0.075, (now - frameTime) / 1000) : 0
  frameTime = now
  if (document.hidden) {
    frameTime = 0
    requestAnimationFrame(loop)
    return
  }
  padInput()
  if (redraw || !g || mode === 'game' || films.active) {
    update(dt)
    redraw = false
  } else sound.tick(-1)
  if (dt > 0.031) slow++
  if (++performanceFrames >= 110) {
    if (!prefs.quality && slow > 62 && scale > 0.57 && (!g || mode === 'game')) {
      scale = Math.max(0.56, scale - 0.16)
      view.tune(scale)
    }
    performanceFrames = slow = 0
  }
  requestAnimationFrame(loop)
}
try {
  view = makeView()
  view.dress(harbor)
  applyPrefs()
  audioState()
  home()
  $('loader').hidden = true
  function receiveInvite() {
    const params = new URLSearchParams(location.hash.slice(1))
    if (mode === 'cup' && /^(?:[0-9a-f]{16})$/.test(params.get('baton'))) home()
    if (mode !== 'home') return
    if (
      club.invite(params) ||
      films.invite(params) ||
      party.invite(params) ||
      solo.invite(params) ||
      cup.invite(params) ||
      port.invite(params) ||
      arena.invite(params) ||
      studio.invite(params)
    ) {
      try {
        history.replaceState(null, '', location.pathname + location.search)
      } catch {}
    } else league.inviteFromURL()
  }
  receiveInvite()
  addEventListener('hashchange', receiveInvite)
  requestAnimationFrame(loop)
  if (__DEV__)
    window.debugGame = {
      club,
      party,
      port,
      harbor,
      choose,
      home,
      view,
      post,
      start,
      update,
      get state() {
        return g
      },
      get mode() {
        return mode
      },
      get keys() {
        return key
      },
      get info() {
        return view.info.render
      },
    }
} catch (error) {
  console.error(error)
  $('loader').innerHTML =
    icon('bicycle') +
    '<strong>' +
    tr('场景启动失败') +
    '</strong><p>' +
    tr('请检查 WebGL 与硬件加速是否开启，再刷新页面。') +
    '</p>'
}
