import { gameURL } from './developer.js'
import { tr, localized, locale } from './i18n.js'
import { raceWeek, division } from './solo.js'
import { directory, recommend, searchPlaces } from './regions.js'
import { command, icon, row, note, read, write } from './postoffice.js'
import { trackInfo, formatTime, valid, verify } from './replay.js'
import { api, profile, persist, ready, safeName, problem, paintColor } from './league.js'
import { copy, alertText } from './menus.js'

const $ = (id) => document.getElementById(id)
const btn = (k, ...args) => command('sr-' + k, ...args)
const scopes = ['world', 'country', 'region', 'city']
const labels = localized(() => [tr('全球'), tr('全国'), tr('全省'), tr('全市')])
const signs = ['globe-americas', 'flag-fill', 'map-fill', 'buildings-fill']
const slot = 'pelican.solo.v81'
const back = () => btn('back', tr('返回赛事'), 'arrow-left')
const exit = () => command('home', tr('主菜单'), 'house-fill')
const fmt = (date) => new Date(date + 8 * 3600000).toISOString().slice(5, 10).replace('-', '/')
const placeName = (city) => [...new Set([city.nation, city.province, city.name])].join(' · ')
const namesFor = (c) => [tr('全球'), c?.nation, c?.province, c?.name]
const localCity = (key) => (division(key) ? directory().cities.get(key) : null)
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const loadCity = () => localCity(read(slot, ''))?.id || ''
const tag = () => tr('WORLD TOUR　/　个人周赛')
const team = () => command('teamcup', tr('城市接力'), 'people-fill')
const pinned = (c) =>
  c?.signed
    ? icon('lock-fill') + tr(' 已锁定至 ') + fmt(c.race.seasonEnd - 1)
    : tr('首次提交后锁定赛区')
function stats(board, scope, click = true) {
  const city = localCity(board.city)
  return (
    '<div class="tiers">' +
    scopes
      .map((key, i) => {
        const record = board.ranks.find((r) => r.scope === key)
        const action = click
          ? ' data-a="sr-tier' + i + '" aria-pressed="' + (scope === key) + '"'
          : ''
        const detail = record
          ? tr('{n} 人', { n: record.total })
          : city
            ? tr('待联网')
            : tr('待选城市')
        const label = labels[i]
        const cls = 'tier' + (scope === key ? ' on' : '')
        const element = click ? 'button' : 'div'
        return (
          '<' +
          element +
          action +
          ' class="' +
          cls +
          '"><span>' +
          icon(signs[i]) +
          label +
          '</span><b>' +
          (record?.place ? '#' + record.place : '—') +
          '</b><small>' +
          detail +
          '</small></' +
          element +
          '>'
        )
      })
      .join('') +
    '</div>'
  )
}
export function personalCup({ panel, start, mode, game, tint }) {
  let board = null,
    scope = 'world',
    ago = 0,
    city = '',
    version = 0,
    offline = false,
    view = '',
    pendingScope = 'world'
  const active = (v) => mode() === 'solo' && version === v
  function show(title, body, kind = 'main', close = true, kicker = tag()) {
    view = kind
    version++
    panel('solo', title, kicker, body, close)
    return version
  }
  const wait = (text) =>
    show(
      tr('四级个人赛'),
      '<div class="blank busy">' + icon('arrow-repeat') + text + '</div>' + exit(),
      'loading',
    )
  function open() {
    scope = 'world'
    ago = 0
    city = loadCity()
    load()
  }
  async function load() {
    const v = wait(tr('正在连接赛场…'))
    try {
      await ready
      const q = new URLSearchParams({ me: profile.id, scope, ago })
      if (city) q.set('city', city)
      const info = await api('solo?' + q)
      if (!active(v)) return
      board = info
      if (!ago) city = board.city
      if (!ago && board.signed) write(slot, city)
      offline = false
    } catch (e) {
      if (!active(v)) return
      if (e.message === 'division' && scope !== 'world') {
        scope = 'world'
        city = ''
        return load()
      }
      scope = 'world'
      ago = 0
      offline = true
      board = { race: raceWeek(), scope, city, ranks: [], entries: [], signed: '', ticks: 0 }
    }
    lobby()
  }
  function lobby() {
    if (!board) return open()
    const c = localCity(board.city),
      r = board.race
    const i = scopes.indexOf(scope)
    const mark = board.ranks[i]
    const name = c ? placeName(c) : tr('选择参赛城市')
    const locked = !!board.signed || !!ago
    const line = offline
      ? tr('离线试骑 · 联网后可参赛')
      : ago
        ? tr('上周成绩 · 可追影试骑')
        : c
          ? pinned(board)
          : tr('选好城市，跑一次看四个名次')
    const ribbon =
      '<div class="soloBanner"><div><small>' +
      icon('flag-fill') +
      (ago ? tr('上周赛道') : tr('本周赛道')) +
      '</small><b>' +
      tr(r.name) +
      '</b></div><div><small>' +
      tr('第 {n} / 4 周', { n: r.round }) +
      '</small><b>' +
      fmt(r.end - 604800000) +
      ' – ' +
      fmt(r.end - 1) +
      '</b></div></div>'
    const chosen =
      '<div class="soloCity"><div><strong>' +
      icon('compass-fill') +
      ' ' +
      esc(name) +
      '</strong><small>' +
      line +
      '</small></div>' +
      (locked
        ? board.ticks
          ? '<b>' + formatTime(board.ticks) + '</b>'
          : ''
        : btn('pick', c ? tr('更改') : tr('选城市'), 'pencil-fill', 'soft')) +
      '</div>'
    const list = board.entries
      .map((e, j) => {
        const me = e.id === profile.id
        const zone = localCity(e.city)
        return (
          '<div class="tourLine' +
          (me ? ' self' : '') +
          '"><em>#' +
          e.place +
          '</em><span style="color:' +
          paintColor(e.paint) +
          '">' +
          icon('bicycle') +
          '</span><div><b>' +
          safeName(e.name) +
          (me ? tr(' · 我') : '') +
          '</b><small>' +
          esc(zone?.name || '') +
          '</small></div><strong>' +
          formatTime(e.ticks) +
          '</strong>' +
          btn('ghost' + j, tr('追影'), 'play-fill', 'soft') +
          '</div>'
        )
      })
      .join('')
    const empty = offline
      ? tr('暂时连不上服务器，可以先熟悉赛道。')
      : ago
        ? tr('上周该赛区没有完赛记录。')
        : tr('还没有人完赛，来拿下第一个名次！')
    const ranks =
      '<div class="soloListTitle"><span>' +
      (i ? esc(namesFor(c)[i]) + ' · ' : '') +
      labels[i] +
      tr('榜') +
      '</span><small>' +
      (mark ? tr('{n} 人 · 最快用时', { n: mark.total }) : tr('离线')) +
      '</small></div>' +
      (list
        ? '<div class="soloList">' + list + '</div>'
        : '<div class="soloEmpty">' + icon('flag-fill') + empty + '</div>')
    const primary = ago
      ? btn('now', tr('回到本周'), 'arrow-left', 'cta')
      : offline
        ? btn('play', tr('离线试骑'), 'bicycle', 'cta')
        : c
          ? btn('play', board.ticks ? tr('刷新个人纪录') : tr('参加本周比赛'), 'play-fill', 'cta')
          : btn('pick', tr('选城市参赛'), 'compass-fill', 'cta')
    show(
      tr('四级个人赛'),
      ribbon +
        chosen +
        stats(board, scope) +
        '<div class="tourPlay">' +
        primary +
        (offline
          ? btn('reload', tr('重连'), 'arrow-repeat', 'soft')
          : !c && !ago
            ? btn('play', tr('先试骑'), 'bicycle', 'soft')
            : btn('reload', tr('刷新'), 'arrow-repeat', 'soft')) +
        '</div>' +
        ranks +
        '<div class="soloLinks">' +
        (offline ? '' : btn('ago', ago ? tr('本周') : tr('上周'), 'clock-fill')) +
        btn('rules', tr('规则'), 'question-lg') +
        team() +
        btn('invite', tr('邀请'), 'share-fill') +
        '</div>',
    )
  }
  let selected = '',
    locationRequest = 0
  function pick(next = 'world') {
    if (board.signed) return lobby()
    pendingScope = next
    const d = directory()
    const initial = localCity(board.city)
    const countryOrder = ['CN', 'US', 'JP', 'KR', 'SG', 'CA', 'AU', 'GB', 'DE', 'FR']
    const sort = (a, b) => a.name.localeCompare(b.name, locale)
    const countries = [...d.countries.values()].sort((a, b) => {
      const order = (x) => (countryOrder.includes(x.code) ? countryOrder.indexOf(x.code) : 100)
      return order(a) - order(b) || sort(a, b)
    })
    const options = (items, label = '') =>
      (label ? '<option value="">' + label + '</option>' : '') +
      items
        .map((c) => '<option value="' + (c.id || c.code) + '">' + esc(c.name) + '</option>')
        .join('')
    const shortcuts = {
      'zh-TW': ['7101', '7102', '7104', '7106', '8101', '8201', '3301', '3101'],
      en: [
        'g5128581',
        'g2643743',
        'g1880252',
        'g1850147',
        'g2988507',
        'g2147714',
        '3301',
        'g1835848',
      ],
      ja: [
        'g1850147',
        'g1853909',
        'g1848354',
        'g1856057',
        'g1857910',
        'g2128295',
        'g1863967',
        'g1859171',
      ],
      ko: [
        'g1835848',
        'g1838524',
        'g1843564',
        'g1835329',
        'g1835235',
        'g1841811',
        'g1835553',
        'g1846266',
      ],
    }
    const suggestions = shortcuts[locale] || [
      '3301',
      '3101',
      '3201',
      '3302',
      '1101',
      '4401',
      '4403',
      '5101',
    ]
    const places = suggestions
      .map((id) => btn('choose' + id, localCity(id).name.replace(/市$/, ''), '', 'spot'))
      .join('')
    show(
      tr('选择参赛城市'),
      '<div class="tourPicker"><input type="search" id="srSearch" aria-label="' +
        tr('搜索城市') +
        '" placeholder="' +
        tr('搜索城市名或拼音') +
        '" autocomplete="off" maxlength="45" spellcheck="false">' +
        '<div id="srMatches" hidden></div><div id="srPicks"><div class="spots">' +
        places +
        '</div>' +
        '<div class="srSelect"><label>' +
        tr('国家或地区') +
        '<select id="srCountry">' +
        options(countries) +
        '</select></label>' +
        '<label>' +
        tr('省级赛区') +
        '<select id="srProvince"></select></label><label>' +
        tr('城市赛区') +
        '<select id="srCity"></select></label></div></div>' +
        '<div class="srLocate">' +
        btn('locate', tr('定位推荐城市'), 'compass-fill', 'soft') +
        '<span>' +
        tr('仅点击时申请一次定位。游戏在本机匹配城市，不保存或上传经纬度。拒绝也可手选。') +
        '</span></div>' +
        '<div id="srSuggestion" role="status"></div>' +
        '<p class="leagueNote">' +
        tr('确认后可更改。首次公开成绩后，赛区锁定至 ') +
        fmt(board.race.seasonEnd - 1) +
        tr('。确认后将用城市代码查询榜单。') +
        '</p>' +
        '<div class="tourPlay">' +
        back() +
        btn('confirm', tr('确认城市'), 'check-lg', 'cta', true) +
        '</div></div>',
      'picker',
    )
    const country = $('srCountry'),
      region = $('srProvince'),
      town = $('srCity'),
      input = $('srSearch')
    function setRegion(key = '') {
      const list = d.countries.get(country.value).regions
      region.innerHTML = options(country.value === 'CN' ? list : [...list].sort(sort), tr('请选择'))
      region.value = key
    }
    function setTown(key = '') {
      const list = d.regions.get(region.value)?.cities || []
      town.disabled = !list.length
      town.innerHTML = options(list, tr('请选择'))
      town.value = key
    }
    function manual() {
      locationRequest++
      setLocating(false)
      showSelection(town.value, '')
    }
    country.onchange = () => {
      setRegion()
      setTown()
      manual()
    }
    region.onchange = () => {
      setTown()
      manual()
    }
    town.onchange = manual
    input.oninput = () => {
      const text = input.value.trim()
      $('srMatches').hidden = !text
      $('srPicks').hidden = !!text
      locationRequest++
      setLocating(false)
      if (!text) {
        $('srMatches').replaceChildren()
        showSelection(town.value, '')
        return
      }
      const choices = searchPlaces(text)
      $('srMatches').innerHTML = choices.length
        ? choices
            .map((o) =>
              btn(
                'choose' + o.id,
                '<b>' +
                  esc(o.name) +
                  '</b><small>' +
                  esc(o.nation + ' · ' + o.province) +
                  '</small>',
                '',
                'tourMatch',
              ),
            )
            .join('')
        : note(tr('没有找到。试试上级城市、拼音或附近的参赛城市。'))
      showSelection('', '')
    }
    input.onkeydown = (e) => {
      if (!e.isComposing && e.key === 'Enter' && input.value.trim()) {
        e.preventDefault()
        $('srMatches').querySelector('button')?.click()
      }
    }
    country.value = initial?.country || localCity(suggestions[0])?.country || 'CN'
    setRegion(initial?.region)
    setTown(initial?.id)
    showSelection(initial?.id || '', '')
  }
  function setLocating(on) {
    const b = document.querySelector('[data-a="sr-locate"]')
    b.disabled = on
    b.innerHTML =
      icon(on ? 'arrow-repeat' : 'compass-fill') + (on ? tr('正在定位…') : tr('定位推荐城市'))
  }
  function showSelection(id, reason) {
    const c = localCity(id)
    selected = c?.id || ''
    $('srSuggestion').textContent =
      reason + (c ? placeName(c) : reason ? '' : tr('请搜索城市或从上方选择'))
    document.querySelector('[data-a="sr-confirm"]').disabled = !selected
    for (const button of document.querySelectorAll('.spots button'))
      button.setAttribute('aria-pressed', button.dataset.a === 'sr-choose' + selected)
  }
  function selectPlace(id, recommended = false) {
    const c = localCity(id)
    if (!c) return
    $('srSearch').value = ''
    $('srMatches').hidden = true
    $('srMatches').replaceChildren()
    $('srPicks').hidden = false
    $('srCountry').value = c.country
    $('srCountry').onchange()
    $('srProvince').value = c.region
    $('srProvince').onchange()
    $('srCity').value = c.id
    showSelection(c.id, recommended ? tr('附近推荐，请核对　') : '')
  }
  function locate() {
    const v = version,
      request = ++locationRequest
    setLocating(true)
    showSelection('', tr('正在匹配附近的城市…'))
    const current = () => active(v) && view === 'picker' && locationRequest === request
    const fallback = (reason) => {
      if (!current()) return
      setLocating(false)
      showSelection(
        $('srSearch').value.trim() ? '' : $('srCity').value,
        reason + tr('，可以手动选择。'),
      )
    }
    try {
      if (!navigator.geolocation || !window.isSecureContext) return fallback(tr('此页面无法定位'))
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!current()) return
          const suggestion = recommend(pos.coords)
          if (!suggestion) return fallback(tr('未找到可靠的附近赛区'))
          selectPlace(suggestion.id, true)
        },
        (err) =>
          fallback(
            err.code === 1
              ? tr('未授权定位')
              : err.code === 3
                ? tr('定位超时')
                : tr('暂时无法定位'),
          ),
        { enableHighAccuracy: false, maximumAge: 0, timeout: 8500 },
      )
    } catch {
      fallback(tr('此浏览器无法定位'))
    }
  }
  function rules() {
    show(
      tr('个人赛规则'),
      '<div class="cupRules"><b>' +
        tr('一场比赛，四个名次') +
        '</b>' +
        tr(
          '全球共用一条赛道。完成全程，手动提交后同时参与全球、全国、全省、全市排名。每周取最快用时，按 1/120 秒计时，同用时并列。榜单展示前 30 人，自己在榜外也能看到名次。',
        ) +
        '<b>' +
        tr('每周一零点换赛道') +
        '</b>' +
        tr('按北京时间，每四周一个赛季。本赛季最后一天为 ') +
        fmt(board.race.seasonEnd - 1) +
        tr(
          '。首次有效提交后锁定个人赛城市，城市接力另选队伍。直辖市等只有一座参赛城市的赛区，两级排名相同。',
        ) +
        '<b>' +
        tr('城市由你选择') +
        '</b>' +
        tr(
          '定位可选，按城市中心距离推荐，边界附近请核对。游戏不保存或上传定位坐标。未收录的城市可选附近赛区。城市参考数据来自 GeoNames（CC BY 4.0）等。',
        ) +
        '<b>' +
        tr('公开范围') +
        '</b>' +
        tr(
          '提交后公开骑手昵称、配色、参赛城市、用时和按键回放。可从「我的骑手名片」撤下云端记录。试骑和上周追影不计入比赛。',
        ) +
        '</div>' +
        row(back(), team()),
      'rules',
    )
  }
  function play(opponent = null) {
    const race = board.race
    const { index, adventure } = trackInfo(race.track)
    const ranked = !!board.city && !offline && !ago
    start(index, {
      adventure,
      open: true,
      competition: { op: 'solo', race, ranked, city: ranked ? board.city : '' },
      opponent,
    })
  }
  async function ghost(i) {
    const e = board.entries[i]
    if (!e) return
    const v = wait(tr('正在载入骑手回放…'))
    try {
      const info = await api(
        'solo?' + new URLSearchParams({ rider: e.id, ago, week: board.race.week }),
      )
      if (!active(v)) return
      if (info.run?.track !== board.race.track || !verify(info.run)) throw Error('mismatch')
      play({ ...info, name: safeName(info.name) })
    } catch (e) {
      if (active(v)) {
        lobby()
        alertText(problem(e))
      }
    }
  }
  function result(g, message = '') {
    const c = g.options.competition,
      cityInfo = localCity(c.city),
      won = g.phase === 'win'
    const saved = g.soloBoard
    const validRide = won && c.ranked && !g.unranked && valid(g.trace) && !saved && !g.soloExpired
    const title = saved
      ? saved.improved
        ? tr('个人新纪录！')
        : tr('已保留更快成绩')
      : !won
        ? tr('再试一次')
        : validRide
          ? tr('冲线成功！')
          : tr('试骑完成')
    const detail = saved
      ? tr('四榜已更新 · ') +
        esc(placeName(cityInfo)) +
        (saved.ticks !== g.ticks ? tr('　此次 ') + formatTime(g.ticks) : '')
      : validRide
        ? tr(
            '以「{name}」代表 {city} 参赛。提交后公开昵称、配色、赛区、成绩和按键回放，城市锁定至 {date}。',
            {
              name: safeName(profile.name),
              city: esc(placeName(cityInfo)),
              date: fmt(c.race.seasonEnd - 1),
            },
          )
        : !won
          ? tr('轻按跳跃，长按滑翔，留意前方的断桥。')
          : !c.ranked
            ? tr('本次为试骑。回到本周赛事，选好城市后就能参赛。')
            : tr('请从起点重新挑战。')
    show(
      title,
      '<div class="finishTime"><small>' +
        icon('stopwatch-fill') +
        (saved ? tr(' 个人最佳') : tr(' 本次用时')) +
        '</small><strong>' +
        formatTime(saved?.ticks || g.ticks) +
        '</strong></div>' +
        (saved ? stats(saved, '', false) : '') +
        note(message || detail) +
        (validRide
          ? btn('publish', tr('提交成绩，查看四榜'), 'cloud-arrow-up-fill', 'cta')
          : saved
            ? btn('return', tr('查看四级榜单'), 'trophy-fill', 'cta')
            : g.soloExpired
              ? btn('return', tr('返回本周赛事'), 'arrow-left', 'cta')
              : command('again', tr('再来一圈'), 'arrow-repeat', 'cta')) +
        row(
          ...(saved || validRide ? [command('again', tr('重跑'), 'arrow-repeat')] : []),
          ...(!saved && !g.soloExpired ? [btn('return', tr('赛事大厅'), 'arrow-left')] : []),
          exit(),
        ),
      'result',
      false,
      tr('个人赛　/　') + tr(c.race.name),
    )
  }
  async function publish() {
    const g = game(),
      c = g?.options.competition
    if (
      !g ||
      g.busy ||
      g.soloBoard ||
      g.phase !== 'win' ||
      c?.op !== 'solo' ||
      !c.ranked ||
      g.unranked ||
      g.soloExpired
    )
      return
    g.busy = true
    const v = wait(tr('正在核对完赛时间…'))
    try {
      if (!(await ready) || !persist()) throw Error('guest')
      const info = await api(
        'solo',
        { name: profile.name, paint: tint(), city: c.city, week: c.race.week, run: g.trace },
        18000,
      )
      profile.id = info.id
      profile.posted = true
      persist()
      write(slot, info.signed)
      g.soloBoard = info
      if (active(v)) {
        city = info.signed
        scope = 'world'
        board = info
        result(g)
      }
    } catch (e) {
      if (['newweek', 'soloLock', 'soloRoute'].includes(e.message)) g.soloExpired = true
      if (active(v)) result(g, problem(e))
    } finally {
      g.busy = false
    }
  }
  function choose(a) {
    if (a === 'back') return lobby()
    if (a === 'pick') return pick(scope)
    if (a.startsWith('choose')) return selectPlace(a.slice(6))
    if (a === 'locate') return locate()
    if (a === 'confirm' && selected && view === 'picker') {
      city = selected
      write(slot, city)
      scope = pendingScope
      return load()
    }
    if (a.startsWith('tier')) {
      const target = scopes[+a.slice(4)]
      if (offline) return alertText(tr('联网后可查看实时名次'))
      if (!board.city && target !== 'world') return pick(target)
      if (scope !== target) {
        scope = target
        return load()
      }
      return
    }
    if (a === 'rules') return rules()
    if (a === 'play') return play()
    if (a.startsWith('ghost')) return ghost(+a.slice(5))
    if (a === 'publish') return publish()
    if (a === 'return') return open()
    if (a === 'ago' || a === 'now') {
      ago = 1 - ago
      scope = 'world'
      return load()
    }
    if (a === 'reload') return load()
    if (a === 'invite') return copy(gameURL + '#solo=1')
  }
  function invite(params) {
    if (params.get('solo') !== '1') return false
    open()
    return true
  }
  return { open, choose, result, invite }
}
