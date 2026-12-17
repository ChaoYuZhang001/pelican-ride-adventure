import { multiplayer } from './arena.js'
import { workshopUI } from './studio.js'
import { postOffice, rank, progress } from './postoffice.js'
import { createMenus, alertText } from './menus.js'
import { formatTime } from './replay.js'
import { setupRace, raceStep, profile, keep, today } from './league.js'
import { makeView } from './view.js'
import { stages, paints } from './course.js'
import { createGame, newKeys, step, advance, bits, retryCheckpoint } from './physics.js'
import { music } from './sound.js'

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
const league = createMenus({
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
const post = postOffice({ panel, start, rating })
function audioState() {
  sound.set(data.sound)
  $('audio').innerHTML = icon(data.sound ? 'volume-up-fill' : 'volume-mute-fill')
  $('audio').setAttribute('aria-label', data.sound ? '静音' : '开启声音')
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
    val($('cargo'), m.adventure.parcel + ' · ' + (g.stamp ? '已盖戳' : '配送中'))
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
        ? '并驾齐驱'
        : delta > 0
          ? '你领先 ' + delta.toFixed(1) + ' m'
          : '你落后 ' + (-delta).toFixed(1) + ' m'
    val($('vs'), g.duel.name + ' · ' + (g.duel.game.phase === 'finish' ? '已抵达' : diff))
  }
  if ($('stars').dataset.mask !== String(g.starMask)) {
    $('stars').dataset.mask = g.starMask
    $('stars').innerHTML = rating(g.starMask)
  }
  $('charge').style.transform = 'scaleX(' + g.energy + ')'
  $('dash').classList.toggle('wait', g.energy < 0.999)
  const boss = m.battle && g.enemySeen && g.bossHits < 3
  const storm = m.storm && g.enemySeen && g.sparks < 3
  val($('stage'), m.day ? '每日 · ' + m.name : number(index + 1) + '  ' + m.name)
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
      ? '喷水 ' + g.bossHits + '/3'
      : storm
        ? '光珠 ' + g.sparks + '/3'
        : Math.min(100, Math.floor(progress * 100)) + '%',
  )
  $('trail').style.width = Math.min(100, progress * 100) + '%'
  let hint = '',
    warning = ''
  if (g.time < 3.38)
    hint = m.adventure
      ? story
        ? touch()
          ? '自动骑行 · 长按 ↑ 滑翔'
          : '自动骑行 · 长按空格滑翔'
        : '创作工坊 · 空中再按跳跃可翻转'
      : index === 0 && !m.day
        ? touch()
          ? '自动骑行 · 轻点 ↑ 跳跃，长按滑翔'
          : '自动骑行 · 轻按空格跳跃，长按滑翔'
        : m.sub
  if (g.ground && g.phase === 'ride') {
    const next = m.gaps.find(([l, r]) => l > g.x && l - g.x < g.v * 1.45 && r - l < 12)
    if (next) {
      const [l, r] = next
      const now = l - g.x < g.v * 0.46
      if (index === 0 || r - l > 7.5)
        warning = now ? '↑  现在起跳' : r - l > 7.5 ? '前方长桥缺口 · 长按滑翔' : '断桥在前方'
    }
    if (!m.adventure && !m.day && index === 0 && g.x > 28 && g.x < 38.7) {
      hint = ''
      warning = g.x > 32.85 ? '↑  起跳拿海星' : '跟着小鱼起跳'
    }
    if (!m.adventure && !m.day && index === 0 && g.x > 99 && g.x < 111)
      hint = touch() ? '闪电键冲刺 · 收集小鱼充能' : '按 Shift 冲刺 · 收集小鱼充能'
  }
  if (g.tipTime > 0) hint = g.tip
  if (g.phase === 'fall') {
    warning = ''
    hint = g.health ? '扑通！' : '落水了…'
  }
  if (g.phase === 'finish' || g.phase === 'win') {
    hint = ''
    warning = ''
  }
  if (warning) hint = ''
  for (const [name, txt] of [
    ['tip', hint],
    ['warning', warning],
    ['toast', g.chain >= 6 && g.chainTime > 0.08 && !warning ? '连续收集  × ' + g.chain : ''],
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
  $('profile').hidden = name !== 'home'
  if (name === 'home') {
    league.title()
    $('post').lastElementChild.textContent = rank() ? '海岛邮路　' + progress() : '海岛邮路'
  }
  if (g) hud()
  $('start').firstElementChild.nextElementSibling.textContent = level() > 0 ? '继续冒险' : '经典冒险'
}
function panel(name, title, tag, body, canClose = true) {
  mode = name
  key = newKeys()
  if ($('modal').hidden) savedFocus = document.activeElement
  $('profile').inert = true
  $('home').inert = true
  $('utility').inert = true
  $('hud').inert = true
  $('modal').hidden = false
  $('card').innerHTML =
    (canClose
      ? '<button class="round" data-a="close" aria-label="关闭">' + icon('x-lg') + '</button>'
      : '') +
    '<div class="kicker">' +
    tag +
    '</div><h2 id="heading">' +
    title +
    '</h2>' +
    body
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
const back = () => action('home', '主菜单', 'house-fill')
const restart = () => action('again', '重玩本关', 'arrow-repeat')
const menu = () => action('map', '选关', 'map-fill')
function home(keepRoom = false) {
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
    alertText('比赛还在继续，再按一次退出比赛')
    return
  }
  if (mode === 'game' && !['finish', 'win', 'lost'].includes(g.phase)) {
    panel(
      'pause',
      '暂停骑行',
      number(g.map.index + 1) + ' / ' + g.map.en,
      '<div class="sub">轻按跳跃，长按滑翔。收集小鱼为冲刺充能。</div>' +
        action('resume', '继续骑行', 'play-fill', true) +
        '<div class="select">' +
        restart() +
        action('controls', '玩法', 'question-lg') +
        back() +
        '</div>',
    )
  }
}
function controls() {
  const a = touch()
  panel(
    'help',
    '怎么玩',
    'HOW TO PLAY',
    '<div class="how">' +
      [
        ['bicycle', a ? '自动骑行，按住左侧的 − 或 + 控速。' : '自动骑行，按住 ← 减速、→ 加速。'],
        ['wind', a ? '点 ↑ 跳跃，长按展开翅膀滑翔。' : '轻按空格跳跃，长按展开翅膀滑翔。'],
        [
          'lightning-charge-fill',
          a
            ? '收集小鱼充能。按闪电键冲刺，撞开挡路的螃蟹和水母。'
            : '收集小鱼充能。按 Shift 冲刺，撞开挡路的螃蟹和水母。',
        ],
        [
          'droplet-fill',
          a
            ? '送信时拾取水滴，按水滴键喷水。空中再点一次 ↑ 可翻转。'
            : '送信时拾取水滴，按 E 喷水。起跳后再按一次空格可翻转。',
        ],
        ['star-fill', '跟着鱼群穿过断桥和风柱。经典冒险中收集海星可以解锁新配色。'],
      ]
        .map(([k, text]) => '<span>' + icon(k) + text + '</span>')
        .join('') +
      '</div>' +
      action(g ? 'resume' : 'post-map', g ? '继续骑行' : '海岛邮路', 'play-fill', true),
  )
}
function mapMenu() {
  panel(
    'levels',
    '航线图',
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
              ? '通过上一关解锁'
              : r
                ? '最佳 ' + duration(r.time) + ' · ' + r.score + ' 分'
                : s.sub) +
            '</em></span><span class="rating">' +
            (locked ? icon('lock-fill') : rating(r?.stars || 0)) +
            '</span></button>'
          )
        })
        .join('') +
      '</div><div class="sub">已收集 ' +
      sum() +
      ' / 15 颗海星</div>',
  )
}
function wardrobe() {
  const n = sum()
  panel(
    'colors',
    '骑行配色',
    'BIKE & SCARF',
    '<p class="sub">已收集 ' +
      n +
      ' / 15 颗海星</p><div class="colors">' +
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
            (on ? '使用中' : locked ? num + ' 颗海星' : '已解锁') +
            '</small></button>'
          )
        })
        .join('') +
      '</div>' +
      action('close', '完成', 'check-lg', true),
  )
}
function result() {
  if (g.options.online) {
    arena.end(g)
    return arena.results()
  }
  const s = g.map.index,
    win = g.phase === 'win',
    last = s === 4,
    r = data.records[s]
  const before = sum()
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
      ? action('again', g.duel ? '再比一次' : '再跑一次', 'play-fill', true)
      : win
        ? last
          ? action('map', '查看航线', 'map-fill', true)
          : action('next', '下一关', 'play-fill', true)
        : action('retry', g.checkpoint && !g.duel ? '回到存档旗' : '再次出发', 'arrow-repeat', true)
  const diff = g.duel ? g.ticks - g.duel.run.frames : 0
  const title = !win
    ? '再试一次'
    : g.duel
      ? diff === 0
        ? '同时抵达！'
        : diff < 0
          ? '超越对手！'
          : '完成追逐！'
      : g.map.day
        ? '今日挑战完成！'
        : last && !special
          ? '五岛冒险完成！'
          : '成功抵达！'
  panel(
    'result',
    title,
    g.map.day ? 'DAILY · ' + g.map.day : number(s + 1) + ' / ' + g.map.en,
    '<div class="roundSummary"><div class="rating big">' +
      rating(g.starMask) +
      '</div><div class="stats">' +
      ['得分', '小鱼', '用时']
        .map(
          (n, i) => '<span>' + n + '<b>' + [g.points, g.fish, formatTime(g.ticks)][i] + '</b></span>',
        )
        .join('') +
      '</div>' +
      '<div class="sub">' +
      (win && g.duel
        ? diff === 0
          ? '不分胜负'
          : (diff < 0 ? '领先 ' : '落后 ') +
            g.duel.name +
            ' ' +
            (Math.abs(diff) / 120).toFixed(2) +
            ' 秒'
        : win && g.map.day
          ? g.personalBest
            ? '本机最快！'
            : '刷新纪录，挑战每日榜'
          : win
            ? newColor
              ? '解锁新配色 · ' + newColor
              : special
                ? '挑战本关最佳成绩，和其他骑手一较高下'
                : last
                  ? '海风重归平静。你已集齐 ' + sum() + ' / 15 颗海星！'
                  : '下一站 · ' + stages[s + 1].name
            : '沿着鱼群起跳，长按滑翔跨过断桥。') +
      '</div>' +
      '</div><div class="roundActions">' +
      (win ? '<div id="postbox">' + league.postUI(g) + '</div>' : '') +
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
function choose(a) {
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
  start: () => start(level()),
  post: post.map,
  studio: studio.editor,
  arena: () => arena.menu(),
  map: mapMenu,
  help: controls,
  wardrobe,
  daily: () => league.dailyMenu(),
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
  if (e.target.tagName === 'INPUT' && e.code !== 'Escape') {
    if (e.key === 'Enter' && !e.isComposing)
      e.target.id === 'roomKey'
        ? arena.choose('join')
        : league.choose(e.target.id === 'nickname' ? 'save' : 'add')
    return
  }
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const c = e.code,
    k = controlsByCode[c]
  if (c === 'Tab' && !$('modal').hidden) {
    const buttons = [...$('card').querySelectorAll('button:not(:disabled),input')],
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
  if (mode === 'home' && (c === 'Enter' || c === 'Space') && e.target.tagName !== 'BUTTON') {
    e.preventDefault()
    $('post').click()
    return
  }
  if (k) control(k, true)
})
addEventListener('keyup', (e) => {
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
document.addEventListener('contextmenu', (e) => e.preventDefault())
addEventListener('blur', () => {
  if (!g?.options.online) goPause()
  else key = newKeys()
})
document.onvisibilitychange = () => {
  frameTime = 0
  if (document.hidden) goPause()
}
let performanceFrames = 0,
  scale = 1,
  slow = 0
let redraw = true
addEventListener('resize', () => {
  redraw = true
})
function update(dt) {
  if (mode === 'game') {
    if (g.options.online) lag = arena.clock(g, dt)
    else lag += dt
    while (lag >= step && mode === 'game') {
      raceStep(g, key)
      advance(g, key, onEvent)
      lag -= step
    }
    hud()
  }
  sound.tick(mode === 'game' ? g.map.index : -1)
  view.draw(mode === 'game' || !g ? dt : 0)
}
function loop(now) {
  let dt = frameTime ? Math.min(0.075, (now - frameTime) / 1000) : 0
  frameTime = now
  if (document.hidden) {
    frameTime = 0
    requestAnimationFrame(loop)
    return
  }
  if (redraw || !g || mode === 'game') {
    update(dt)
    redraw = false
  } else sound.tick(-1)
  if (dt > 0.031) slow++
  if (++performanceFrames >= 110) {
    if (slow > 62 && scale > 0.57 && (!g || mode === 'game')) {
      scale = Math.max(0.56, scale - 0.16)
      view.tune(scale)
    }
    performanceFrames = slow = 0
  }
  requestAnimationFrame(loop)
}
try {
  view = makeView()
  audioState()
  home()
  $('loader').hidden = true
  function receiveInvite() {
    const params = new URLSearchParams(location.hash.slice(1))
    if (mode !== 'home') return
    if (arena.invite(params) || studio.invite(params)) {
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
    '<strong>场景启动失败</strong><p>请检查 WebGL 与硬件加速是否开启，再刷新页面。</p>'
}
