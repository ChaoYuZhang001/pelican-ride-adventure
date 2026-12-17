import { tr } from './i18n.js'
import { bits } from './physics.js'
import { formatTime, trackInfo } from './replay.js'
import { stages, paints } from './course.js'
import { encodeRide } from './scorecard.js'
import { compareRun, developerRide, eventURL, gameURL } from './developer.js'
import { vehicleOf } from './fleet.js'

// QR codes are intentionally kept small enough to scan from a resized post.
// A long input stream remains available in full via the copy-link action.
export function posterContent({ ride, versus, rally }) {
  const dev = ride?.developer
  const duel = dev || versus
  const name = tr('鹈鹕骑行大冒险')
  const track = rally ? rally.title : stages[trackInfo(ride.track).index].name
  const time = formatTime((rally || ride.stats).ticks)
  const place = rally
    ? rally.model
    : dev
      ? tr('开发者AI')
      : versus
        ? tr('开发者挑战')
        : tr('单关得分')
  const stars = rally ? rally.stars : bits(ride.stats.mask)
  const outcome = versus ? compareRun(ride.stats, developerRide().stats) : 0
  const title = dev
    ? tr('谁能打败开发者？')
    : versus
      ? outcome > 0
        ? tr('打败开发者！')
        : outcome === 0
          ? tr('不分胜负')
          : tr('挑战完成')
      : rally
        ? tr('载具闯关')
        : tr('超越我的纪录')
  const score = rally ? '+' + rally.pay : ride.stats.score.toLocaleString('en-US')
  const units = rally ? tr('贝壳') : 'PTS'
  const collected = rally ? rally.rings + '/' + rally.count : String(ride.stats.fish)
  const kind = rally ? tr('金环') : tr('小鱼')
  const url = duel
    ? eventURL
    : rally
      ? gameURL + '#garage=1'
      : gameURL + '#ride=' + encodeRide(ride)
  const long = url.length > 240
  const summary =
    [name, track, place].join(' · ') +
    '\n' +
    (rally ? tr('{n} 贝壳', { n: rally.pay }) : tr('{n} 分', { n: score })) +
    '  /  ' +
    time +
    '  /  ' +
    kind +
    ' × ' +
    collected +
    '  ' +
    '★'.repeat(stars)
  const caption = [
    title,
    summary,
    duel ? tr('追逐蓝色的 AI 幽灵。单关得分高者胜，同分比用时。') : '',
    url,
  ]
    .filter(Boolean)
    .join('\n')
  return {
    title,
    track,
    name,
    time,
    score,
    units,
    kind,
    collected,
    place,
    stars,
    model: rally ? vehicleOf(rally.id) : 0,
    tint: paints[ride?.paint || 0][1],
    caption,
    url,
    privateReplay: !duel && !rally,
    long,
    qrURL: long ? gameURL : url,
    scan: long ? tr('扫码开玩') : rally ? tr('扫码进车库') : tr('扫码挑战'),
  }
}
export function sizes() {
  return [
    ['moments', tr('朋友圈'), 1080, 1080],
    ['group', tr('群聊'), 1080, 1350],
    ['douyin', tr('抖音'), 1080, 1920],
    ['rednote', tr('小红书'), 1080, 1440],
    ['bilibili', tr('B站'), 1920, 1080],
  ]
}
