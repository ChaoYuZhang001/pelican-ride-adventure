import { tr, localized } from './i18n.js'
import { weekInfo, relayRoutes, relayNames, cityNames } from './circuit.js'
import { command, row, icon, note, read, write } from './postoffice.js'
import { formatTime as time, trackInfo, valid, verify } from './replay.js'
import { api, profile, persist, ready, homeUrl, safeName, problem } from './league.js'
import { alertText, copy } from './menus.js'
import { harbor, reward } from './port.js'

const btn = (k, title, sign = '', cls = 'small', disabled = false) =>
  command('cp-' + k, title, sign, cls, disabled)
const exit = () => command('home', tr('主菜单'), 'house-fill')
const letter = localized(() => [tr('第一棒'), tr('第二棒'), tr('第三棒')])
const signs = ['flower1', 'buildings-fill', 'water']
const validCode = (s) => typeof s === 'string' && /^[0-9a-f]{16}$/.test(s)
const batonKey = 'pelican.baton.v8',
  clubKey = 'pelican.club.v8'
const pin = (d) => new Date(d + 8 * 3600000).toISOString().slice(5, 16).replace('T', ' ')
const tabs = (names, selected, k) =>
  '<div class="cTabs">' +
  names.map((c, i) => btn(k + i, c, '', selected === i ? 'cur' : '')).join('') +
  '</div>'
const list = (lines) => '<div class="cupList">' + lines.join('') + '</div>'
const line = (a, b, c, d = '', on = false) =>
  '<div class="cupRow' +
  (on ? ' me' : '') +
  '"><em>' +
  a +
  '</em><span>' +
  b +
  '</span><strong>' +
  c +
  '</strong>' +
  d +
  '</div>'
const makeCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(16).padStart(2, '0')).join('')
export function competition({ panel, start, mode, tint, game }) {
  let city = read(clubKey, 0),
    leg = 0,
    tab = 0,
    ago = 0,
    cache = null,
    baton = null,
    version = 0,
    offline = false
  if (!Number.isInteger(city) || !cityNames[city]) city = 0
  const active = (v) => v === version && mode() === 'cup'
  const show = (title, tag, html, close = true) => panel('cup', title, tag, html, close)
  const wait = (title = tr('正在读取成绩')) => {
    show(title, 'COAST CUP', note(tr('正在连接海岸联赛…')) + exit())
    return ++version
  }
  function qualified(k) {
    return (
      !offline &&
      !ago &&
      (cache.signed < 0 || cache.signed === city) &&
      (!cache.time.weekend ||
        cache.teams.some((c) =>
          c.team.some((r) => r.id === profile.id && r.leg === k && r.city === city),
        ))
    )
  }
  function boards() {
    if (!cache) return load()
    const { time: t, local, teams, signed, mine, season } = cache
    const ta = ago ? tr('上周回顾') : t.weekend ? tr('周末区域赛') : tr('城市选拔')
    const me = cityNames[signed]
    const own = teams.find((c) => c.city === city)
    const stamp = me ? tr('本赛季代表') + me : tr('首次提交后锁定本赛季城市')
    const header =
      '<div class="ribbon8"><b>' +
      icon('flag-fill') +
      (offline ? tr('离线试骑') : ta) +
      '</b><span>' +
      t.week.slice(5) +
      tr(' 起　·　第 ') +
      t.round +
      tr(' / 4 周') +
      '</span></div>' +
      tabs([tr('城市赛'), tr('华东区'), tr('赛季榜'), tr('规则')], tab, 'tab')
    let content = ''
    if (tab === 0) {
      const next = offline
        ? tr('联网后可提交成绩')
        : ago
          ? tr('点击骑手可挑战历史成绩')
          : t.weekend
            ? tr('每队入选者可刷新指定棒次')
            : stamp
      content =
        tabs(cityNames, city, 'city') +
        '<div class="cupLead"><b>' +
        tr('{city}队', { city: cityNames[city] }) +
        ' · ' +
        tr('{n} 人', { n: own?.lights || 0 }) +
        '</b><small>' +
        next +
        '</small></div>' +
        list(
          relayNames.map((name, k) => {
            const m = mine.find((r) => r.leg === k && r.city === city),
              best = local[k][0]
            const detail = m
              ? tr('我的 ') + time(m.ticks)
              : best
                ? tr('最快 ') + time(best.ticks)
                : tr('等待首位骑手')
            return line(
              icon(signs[k]),
              letter[k] + ' · ' + name + '<small>' + detail + '</small>',
              btn('leg' + k, tr('榜单'), '', 'soft'),
              btn('run' + k, qualified(k) ? tr('参赛') : tr('试骑'), 'play-fill', 'soft hot'),
            )
          }),
        ) +
        note(
          offline ? tr('连接失败，可以先熟悉赛道。') : tr('同城三名不同骑手各跑一棒，按最快组合出战。'),
        ) +
        row(btn('invite', tr('邀请队友'), 'share-fill'), btn('baton', tr('好友接力'), 'send-fill'))
    } else if (tab === 1) {
      content =
        list(
          teams.map((c) =>
            line(
              c.rank ? '#' + c.rank : '·',
              tr(c.name) + '<small>' + tr('{n} 位骑手', { n: c.lights }) + '</small>',
              c.ticks ? time(c.ticks) : tr('待组队'),
              btn('team' + c.city, c.ticks ? tr('阵容') : tr('查看'), 'chevron-right', 'soft'),
              signed === c.city,
            ),
          ),
        ) + note(tr('三棒总用时越短，区域排名越高。未成队的城市有机会组成华东联队。'))
    } else if (tab === 2) {
      content =
        list(
          season.map((c, i) =>
            line(
              c.points ? '#' + (1 + season.findIndex((o) => o.points === c.points)) : '·',
              tr(c.name),
              tr('{n} 分', { n: c.points }),
              '',
              c.city === signed,
            ),
          ),
        ) + note(tr('每周结束后结算，至少两支队伍完赛才计分。四周取最高三周之和。'))
    } else {
      content =
        '<div class="cupRules"><b>' +
        tr('周一至周五　城市选拔') +
        '</b>' +
        tr(
          '四座城市自由选择，无需定位。可尝试任意棒次，每棒只取个人最快。首次公开成绩后，本赛季固定代表该城市。',
        ) +
        '<b>' +
        tr('周六至周日　华东区域赛') +
        '</b>' +
        tr('每支队伍取三位不同骑手的最快总用时组合。周末各人只能更新入选棒次。小城可跨城组成联队。') +
        '<b>' +
        tr('北京时间周一零点　结算') +
        '</b>' +
        tr(
          '至少两队完赛才计分，按名次得 10、7、5、3、2 分。同分并列。四周一个赛季，取最高三周。每周首次提交可得一枚邮戳和 5 贝壳。',
        ) +
        '</div>'
    }
    show(
      tr('海岸城市杯'),
      tr('COAST CUP　/　华东赛区'),
      header +
        content +
        row(
          btn('ago', ago ? tr('本周') : tr('上周'), 'clock-fill'),
          btn('reload', tr('刷新'), 'arrow-repeat'),
          command('solo', tr('个人赛'), 'globe2'),
        ),
    )
  }
  async function load() {
    const v = wait()
    try {
      await ready
      const data = await api('cup?' + new URLSearchParams({ city, ago, me: profile.id }))
      if (!active(v)) return
      cache = data
      offline = false
    } catch {
      if (!active(v)) return
      offline = true
      cache = { time: weekInfo(), local: [[], [], []], teams: [], signed: -1, mine: [], season: [] }
      tab = 0
      ago = 0
    }
    boards()
  }
  function menu(c) {
    ago = tab = 0
    if (Number.isInteger(c) && cityNames[c]) city = c
    load()
  }
  function riders(n) {
    leg = n
    const people = cache.local[n]
    show(
      relayNames[n],
      cityNames[city] + '　/　' + letter[n] + '　·　' + cache.time.week,
      (people.length
        ? list(
            people.map((r, i) =>
              line(
                '#' + (1 + people.findIndex((p) => p.ticks === r.ticks)),
                safeName(r.name),
                time(r.ticks),
                btn('ghost' + i, tr('追影'), 'play-fill', 'soft'),
                r.id === profile.id,
              ),
            ),
          )
        : note(tr('这一棒还没有成绩，来跑第一圈吧！'))) +
        note(tr('展示前 12 名，可与骑手的公开回放同场比赛。')) +
        row(
          btn('back', tr('城市杯'), 'arrow-left'),
          btn('run' + n, qualified(n) ? tr('参赛') : tr('试骑'), 'bicycle', 'small accent'),
        ),
    )
  }
  function roster(n) {
    const c = cache.teams.find((r) => r.city === n)
    if (!c?.ticks) {
      city = n
      tab = 0
      return load()
    }
    show(
      tr('{city}队', { city: tr(c.name) }),
      tr('华东赛区　/　') + time(c.ticks),
      list(
        c.team.map((r) =>
          line(
            letter[r.leg],
            safeName(r.name) + '<small>' + cityNames[r.city] + '</small>',
            time(r.ticks),
            btn('chase' + n + '-' + r.leg, tr('追影'), 'play-fill', 'soft'),
            r.id === profile.id,
          ),
        ),
      ) + btn('back', tr('返回'), 'arrow-left'),
    )
  }
  function play(k, opponent = null, relay = false) {
    const info = trackInfo(relayRoutes[k])
    const competition = relay
      ? { op: 'baton', code: k ? baton.code : makeCode(), leg: k, ranked: true }
      : { op: 'cup', week: cache.time.week, city, leg: k, ranked: qualified(k) }
    start(info.index, { adventure: info.adventure, open: true, competition, opponent })
  }
  async function ghost(r) {
    const v = wait(tr('正在载入回放'))
    try {
      const o = await api('cup?' + new URLSearchParams({ rider: r.id, leg: r.leg, ago }))
      if (!active(v)) return
      if (!valid(o.run) || o.run.track !== relayRoutes[r.leg] || !verify(o.run)) throw Error('mismatch')
      play(r.leg, { ...o, name: safeName(o.name) })
    } catch (e) {
      if (active(v)) {
        boards()
        alertText(problem(e))
      }
    }
  }
  function relayMenu(info = null, error = '') {
    baton = info
    const last = read(batonKey, ''),
      n = info?.rows.length || 0,
      done = n === 3,
      mine = info?.rows.some((r) => r.id === profile.id)
    const total = info?.rows.reduce((s, r) => s + r.ticks, 0) || 0
    show(
      done ? tr('三棒齐心，送达！') : tr('候鸟接力'),
      'FRIENDS　/　3 RIDERS',
      '<div class="ribbon8"><b>' +
        icon('send-fill') +
        n +
        tr(' / 3 棒') +
        '</b><span>' +
        (n ? time(total) : tr('三位好友各跑一棒')) +
        '</span></div>' +
        list(
          relayNames.map((name, i) =>
            line(
              icon(signs[i]),
              name,
              info?.rows[i] ? time(info.rows[i].ticks) : i === n ? tr('下一棒') : tr('待接力'),
              '<small>' + (info?.rows[i] ? safeName(info.rows[i].name) : letter[i]) + '</small>',
              info?.rows[i]?.id === profile.id,
            ),
          ),
        ) +
        note(
          error ||
            (info
              ? tr('有效至 ') +
                pin(info.expires) +
                tr('（北京时间）。') +
                (done
                  ? tr('分享全队成绩。')
                  : mine
                    ? tr('你已跑完一棒，发链接邀请下一位骑手。')
                    : tr('现在可以接棒了！'))
              : tr('首棒完赛后生成链接。好友无需同时在线，七天内完成三棒即可。')),
        ) +
        (!done && !mine
          ? btn('next', n ? tr('接过第 {n} 棒', { n: n + 1 }) : tr('发起接力'), 'play-fill', 'cta')
          : btn('share', done ? tr('分享战报') : tr('传给下一棒'), 'share-fill', 'cta')) +
        row(
          ...(info
            ? [btn('refresh', tr('刷新'), 'arrow-repeat'), btn('baton', tr('新接力'), 'plus-lg')]
            : validCode(last)
              ? [btn('recent', tr('最近接力'), 'clock-fill')]
              : []),
          btn('open', tr('城市杯'), 'trophy-fill'),
          exit(),
        ),
    )
  }
  async function fetchBaton(code) {
    const v = wait(tr('正在接收接力棒'))
    try {
      const info = await api('baton?code=' + code)
      if (active(v)) {
        write(batonKey, code)
        relayMenu(info)
      }
    } catch (e) {
      if (active(v)) relayMenu(null, problem(e))
    }
  }
  function result(g, msg = '') {
    const c = g.options.competition,
      relay = c.op === 'baton',
      win = g.phase === 'win'
    const ok = win && c.ranked && !g.unranked && valid(g.trace) && !g.submitted
    const txt = g.submitted
      ? tr('已保存本棒成绩')
      : !win
        ? tr('再试一次')
        : !c.ranked
          ? tr('试骑完成')
          : relay
            ? tr('顺利交棒！')
            : tr('冲线成功！')
    show(
      txt,
      (relay ? tr('候鸟接力') : tr('{city}队', { city: cityNames[c.city] })) +
        '　/　' +
        relayNames[c.leg],
      '<div class="career"><strong>' +
        time(g.ticks) +
        '</strong><span>' +
        letter[c.leg] +
        '</span><span>' +
        tr('{n} 分', { n: g.points }) +
        '</span></div>' +
        note(
          msg ||
            (ok
              ? tr('以「') +
                safeName(profile.name) +
                tr('」提交。') +
                (relay
                  ? tr('持链接者可见昵称和成绩，任一队员注销会撤下整队。')
                  : tr('公开昵称、城市、成绩及回放。本赛季将代表') + cityNames[c.city] + tr('队。'))
              : win
                ? tr('回到城市杯查看本周入选资格。')
                : tr('长按跳跃可以滑翔，留意前方的缺口。')),
        ) +
        (ok
          ? btn('send', relay ? tr('提交并交棒') : tr('提交城市成绩'), 'cloud-arrow-up-fill', 'cta')
          : command('again', tr('再来一圈'), 'arrow-repeat', 'cta')) +
        row(
          ok ? command('again', tr('重跑'), 'arrow-repeat') : '',
          btn('return', relay ? tr('接力进度') : tr('城市杯'), 'arrow-left'),
          exit(),
        ),
      false,
    )
  }
  async function send() {
    const g = game(),
      c = g.options.competition
    if (g.busy || g.submitted || g.phase !== 'win' || !c.ranked || g.unranked) return
    g.busy = true
    const v = wait(tr('正在核对本棒成绩'))
    try {
      if (!(await ready) || !persist()) throw Error('guest')
      const info = await api('cup', { ...c, paint: tint(), name: profile.name, run: g.trace }, 18000)
      profile.posted = true
      persist()
      g.submitted = true
      const stamp = c.op === 'cup' ? 'cup-' + c.week : 'relay-' + c.code
      if (!harbor.awards[stamp]) {
        harbor.awards[stamp] = c.op === 'cup' ? ['杭州', '上海', '南京', '宁波'][c.city] : 1
        reward(c.op, 5)
      }
      if (c.op === 'baton') {
        write(batonKey, info.code)
        if (active(v)) relayMenu(info)
      } else {
        write(clubKey, c.city)
        if (active(v)) {
          city = c.city
          ago = tab = 0
          await load()
          if (mode() === 'cup')
            alertText(info.improved ? tr('成绩已通过校验，计入城市杯！') : tr('已保留本周更快的成绩'))
        }
      }
    } catch (e) {
      if (active(v)) result(g, problem(e))
    } finally {
      g.busy = false
    }
  }
  function choose(a) {
    if (a === 'open') return menu()
    if (a === 'back') return boards()
    if (a === 'reload') return load()
    if (a === 'ago') {
      ago = 1 - ago
      return load()
    }
    if (a.startsWith('tab')) {
      if (offline && a !== 'tab3') return load()
      tab = +a[3]
      return boards()
    }
    if (a.startsWith('city')) {
      city = +a[4]
      return load()
    }
    if (a.startsWith('leg')) return riders(+a[3])
    if (a.startsWith('team')) return roster(+a[4])
    if (a.startsWith('run')) return play(+a[3])
    if (a.startsWith('ghost')) return ghost(cache.local[leg][+a.slice(5)])
    if (a.startsWith('chase')) return ghost(cache.teams.find((c) => c.city === +a[5]).team[+a[7]])
    if (a === 'send') return send()
    if (a === 'return') return game().options.competition.op === 'baton' ? relayMenu(baton) : load()
    if (a === 'invite') return copy(homeUrl + '#cup=' + city)
    if (a === 'baton') return relayMenu()
    if (a === 'share') return copy(homeUrl + '#baton=' + baton.code)
    if (a === 'recent') return fetchBaton(read(batonKey, ''))
    if (a === 'refresh') return fetchBaton(baton.code)
    if (a === 'next') return play(baton?.rows.length || 0, null, true)
  }
  function invite(q) {
    if (validCode(q.get('baton'))) fetchBaton(q.get('baton'))
    else if (/^[0-3]$/.test(q.get('cup'))) menu(+q.get('cup'))
    else return false
    return true
  }
  return { menu, choose, relayMenu, invite, result }
}
