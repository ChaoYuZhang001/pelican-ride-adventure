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
  [11, 69],
  [27, 30],
  [45, 65],
  [63, 26],
  [80, 66],
  [91, 24],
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
      const status = locked ? icon('lock-fill') : rec ? rating(rec.stars) : '接信'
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
        (i === 5 && locked ? '神秘岛' : scenery[i]) +
        '</strong><span class="seals">' +
        status +
        '</span>' +
        (rec?.stamp ? '<em>' + icon('patch-check-fill') + '</em>' : '') +
        '</button>'
      )
    })
    panel(
      'atlas',
      '海岛邮路',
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
            ? '送达五份邮件，揭开云层后的秘密。'
            : n < 6
              ? '云端邮路已打开，最后一封信等着你。'
              : stamps() === 6
                ? '六枚邮戳已集齐，金羽纪念帽归你啦！'
                : '重访各岛，集齐六枚隐藏邮戳。',
        ) +
        row(
          command(
            'post-' + selected,
            n === 6 ? '重访云端' : '下一封信',
            'envelope-fill',
            'small accent',
          ),
          command('post-log', '邮差手册', 'collection-fill'),
        ),
    )
  }
  function journal() {
    panel(
      'letters',
      '邮差手册',
      'PICO · ' + postRanks[rank()],
      '<div class="letters">' +
        missions
          .map((m, i) =>
            command(
              'post-' + i,
              '<b>' +
                (!canEnter(log, i) ? '尚未解锁' : m.title) +
                '</b><small>' +
                (log[i]
                  ? formatTime(log[i].ticks) + ' · ' + log[i].tricks + ' 次空翻'
                  : '第 ' + (i + 1) + ' 站') +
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
        note('隐藏邮戳在第二颗海星附近。完成三次不同委托可获得帽徽，集齐六枚邮戳可获得金羽纪念帽。') +
        command('post-map', '返回邮路', 'map-fill', 'small'),
    )
  }
  function letter(i) {
    if (!canEnter(log, i)) return
    const m = missions[i],
      rec = log[i]
    panel(
      'mail',
      m.title,
      '第 ' + (i + 1) + ' 站　/　' + scenery[i],
      '<div class="letter" style="--c:' +
        themeColor[i] +
        '"><div class="mailMark">' +
        icon(m.mark) +
        '</div><b>皮可，见信好！</b><p>' +
        m.intro +
        '</p><div class="signed">—— ' +
        m.person +
        '</div></div>' +
        '<div class="weight">' +
        icon('box-seam-fill') +
        m.parcel +
        '<span>重量 ' +
        ['', '轻', '中', '重'][m.mass] +
        '</span>' +
        (rec?.stamp ? icon('patch-check-fill') : '') +
        '</div>' +
        note(m.goal) +
        command('post-go' + i, rec ? '再送一次' : '接单出发', 'send-fill', 'cta') +
        row(
          command('post-map', '海岛地图', 'map-fill'),
          command('post-log', '邮差手册', 'collection-fill'),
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
      i === 5 ? '云端来信' : '邮件送达！',
      'PICO POST　/　' + scenery[i],
      '<div class="delivery"><div class="rating big">' +
        rating(g.starMask) +
        '</div><div class="stampWin">' +
        icon(g.stamp ? 'patch-check-fill' : 'postcard-fill') +
        (g.stamp ? '获得隐藏邮戳' : '邮戳未收集') +
        '</div></div>' +
        '<div class="mailStory">' +
        m.end +
        '</div>' +
        '<div class="career"><strong>' +
        icon('award-fill') +
        postRanks[rank()] +
        '</strong><span>' +
        g.tricks +
        ' 次空翻</span><span>' +
        formatTime(g.ticks) +
        '</span></div>' +
        note(
          !r.saved
            ? '浏览器未能保存进度，请允许本地存储。'
            : (r.newRank ? '晋升 · ' + r.newRank + '　' : '') + g.points + ' 分　' + g.fish + ' 条小鱼',
        ) +
        command(
          i === 5 ? 'post-map' : 'post-' + (i + 1),
          i === 5 ? '查看邮路' : '下一封信',
          i === 5 ? 'map-fill' : 'envelope-fill',
          'cta',
        ) +
        row(
          command('again', '重送', 'arrow-repeat'),
          command('post-map', '地图', 'map-fill'),
          command('home', '主菜单', 'house-fill'),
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
