import { tr } from './i18n.js'
import {
  missions,
  scenery,
  themeColor,
  levelOf,
  postRanks,
  stampCount,
  starsOf,
  postReport,
  canEnter,
} from './voyage.js'
import { formatTime } from './replay.js'

export const icon = (s) => '<i aria-hidden="true" class="i-' + s + '"></i>'
export function command(id, title, sign = '', cls = 'small', disabled = false) {
  return (
    '<button class="' +
    cls +
    '" data-a="' +
    id +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    (sign ? icon(sign) : '') +
    title +
    '</button>'
  )
}
export const row = (...html) => '<div class="select">' + html.join('') + '</div>'
export const note = (text) => '<p class="leagueNote">' + text + '</p>'
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
export function write(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
const slot = 'pelican.post.v5'
const saved = read(slot, [])
export const log = missions.map((m, i) => (saved[i]?.delivered ? saved[i] : null))
export const rank = () => levelOf(log)
const stamps = () => stampCount(log)
export const progress = () => rank() + ' / 6'
export const job = () => Math.min(5, rank())
const pinIcons = ['water', 'flower1', 'tree-fill', 'snow2', 'buildings-fill', 'cloud-fill']
const coords = [
  [16, 72],
  [19, 27],
  [49, 69],
  [51, 25],
  [81, 71],
  [84, 25],
]
export function postOffice({ panel, start, rating }) {
  function map() {
    const n = rank(),
      selected = job()
    const path = []
    const ports = missions.map((m, i) => {
      const rec = log[i],
        locked = !canEnter(log, i),
        [x, y] = coords[i]
      if (i) {
        const [sx, sy] = coords[i - 1]
        for (let j = 1; j < 8; j++)
          path.push(
            '<i class="wake ' +
              (i <= n ? 'gold' : '') +
              '" style="left:' +
              (sx + ((x - sx) * j) / 8) +
              '%;top:' +
              (sy + ((y - sy) * j) / 8) +
              '%"></i>',
          )
      }
      const status = locked ? icon('lock-fill') : rec ? rating(rec.stars) : tr('接信')
      return (
        '<button data-a="post-' +
        i +
        '" class="port ' +
        (locked ? 'lock' : i === selected && !rec ? 'now' : '') +
        '" style="--c:' +
        themeColor[i] +
        ';left:' +
        x +
        '%;top:' +
        y +
        '%" ' +
        (locked ? 'disabled' : '') +
        '>' +
        '<span class="islet">' +
        icon(locked && i === 5 ? 'question-lg' : pinIcons[i]) +
        '</span><strong>' +
        (i === 5 && locked ? tr('神秘岛') : scenery[i]) +
        '</strong><span class="seals">' +
        status +
        '</span>' +
        (rec?.stamp ? '<em>' + icon('patch-check-fill') + '</em>' : '') +
        '</button>'
      )
    })
    panel(
      'atlas',
      tr('海岛邮路'),
      'PICO POST　/　' + progress(),
      '<div class="ocean">' +
        path.join('') +
        ports.join('') +
        '</div>' +
        '<div class="career"><strong>' +
        icon('award-fill') +
        postRanks[n] +
        '</strong><span>' +
        icon('star-fill') +
        log.reduce((s, r) => s + starsOf(r?.stars || 0), 0) +
        ' / 18</span><span>' +
        icon('postcard-fill') +
        stamps() +
        ' / 6</span></div>' +
        note(
          n < 5
            ? tr('送达五份邮件，揭开云层后的秘密。')
            : n < 6
              ? tr('云端邮路已打开，最后一封信等着你。')
              : stamps() === 6
                ? tr('六枚邮戳已集齐，金羽纪念帽归你啦！')
                : tr('重访各岛，集齐六枚隐藏邮戳。'),
        ) +
        row(
          command(
            'post-' + selected,
            n === 6 ? tr('重访云端') : tr('下一封信'),
            'envelope-fill',
            'small accent',
          ),
          command('post-log', tr('邮差手册'), 'collection-fill'),
        ),
    )
  }
  function journal() {
    panel(
      'letters',
      tr('邮差手册'),
      'PICO · ' + postRanks[rank()],
      '<div class="letters">' +
        missions
          .map((m, i) =>
            command(
              'post-' + i,
              '<b>' +
                (!canEnter(log, i) ? tr('尚未解锁') : m.title) +
                '</b><small>' +
                (log[i]
                  ? formatTime(log[i].ticks) + ' · ' + tr('{n} 次空翻', { n: log[i].tricks })
                  : tr('第 {n} 站', { n: i + 1 })) +
                '</small><span>' +
                icon(
                  log[i]?.stamp ? 'patch-check-fill' : canEnter(log, i) ? 'chevron-right' : 'lock-fill',
                ) +
                '</span>',
              m.mark,
              'mail',
              !canEnter(log, i),
            ),
          )
          .join('') +
        '</div>' +
        note(
          tr('隐藏邮戳在第二颗海星附近。完成三次不同委托可获得帽徽，集齐六枚邮戳可获得金羽纪念帽。'),
        ) +
        command('post-map', tr('返回邮路'), 'map-fill', 'small'),
    )
  }
  function letter(i) {
    if (!canEnter(log, i)) return
    const m = missions[i],
      rec = log[i]
    panel(
      'mail',
      m.title,
      tr('第 {n} 站', { n: i + 1 }) + '　/　' + scenery[i],
      '<div class="letter" style="--c:' +
        themeColor[i] +
        '"><div class="mailMark">' +
        icon(m.mark) +
        '</div><b>' +
        tr('皮可，见信好！') +
        '</b><p>' +
        m.intro +
        '</p><div class="signed">—— ' +
        m.person +
        '</div></div>' +
        '<div class="weight">' +
        icon('box-seam-fill') +
        m.parcel +
        '<span>' +
        tr('重量 ') +
        ['', tr('轻'), tr('中'), tr('重')][m.mass] +
        '</span>' +
        (rec?.stamp ? icon('patch-check-fill') : '') +
        '</div>' +
        note(m.goal) +
        command('post-go' + i, rec ? tr('再送一次') : tr('接单出发'), 'send-fill', 'cta') +
        row(
          command('post-map', tr('海岛地图'), 'map-fill'),
          command('post-log', tr('邮差手册'), 'collection-fill'),
        ),
    )
  }
  function launch(i) {
    if (!missions[i] || !canEnter(log, i)) return
    start(i, { adventure: missions[i], open: true, logRank: rank(), goldHat: stamps() === 6 })
  }
  function result(g) {
    const i = g.map.index,
      m = missions[i]
    if (!g.report) {
      g.report = postReport(g, log)
      g.report.saved = write(slot, log)
    }
    const r = g.report
    panel(
      'letterEnd',
      i === 5 ? tr('云端来信') : tr('邮件送达！'),
      'PICO POST　/　' + scenery[i],
      '<div class="delivery"><div class="rating big">' +
        rating(g.starMask) +
        '</div><div class="stampWin">' +
        icon(g.stamp ? 'patch-check-fill' : 'postcard-fill') +
        (g.stamp ? tr('获得隐藏邮戳') : tr('邮戳未收集')) +
        '</div></div>' +
        '<div class="mailStory">' +
        m.end +
        '</div>' +
        '<div class="career"><strong>' +
        icon('award-fill') +
        postRanks[rank()] +
        '</strong><span>' +
        tr('{n} 次空翻', { n: g.tricks }) +
        '</span><span>' +
        formatTime(g.ticks) +
        '</span></div>' +
        note(
          !r.saved
            ? tr('浏览器未能保存进度，请允许本地存储。')
            : (r.newRank ? tr('晋升 · ') + r.newRank + '　' : '') +
                g.points +
                tr(' 分　') +
                g.fish +
                tr(' 条小鱼'),
        ) +
        command(
          i === 5 ? 'post-map' : 'post-' + (i + 1),
          i === 5 ? tr('查看邮路') : tr('下一封信'),
          i === 5 ? 'map-fill' : 'envelope-fill',
          'cta',
        ) +
        row(
          command('again', tr('重送'), 'arrow-repeat'),
          command('post-map', tr('地图'), 'map-fill'),
          command('home', tr('主菜单'), 'house-fill'),
        ),
      false,
    )
  }
  function choose(key) {
    if (key === 'map') return map()
    if (key === 'log') return journal()
    if (key.startsWith('go')) return launch(+key.slice(2))
    return letter(+key)
  }
  return { map, choose, result, letter }
}
