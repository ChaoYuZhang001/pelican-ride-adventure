import { tr, localized } from './i18n.js'
import { stages } from './course.js'
import { encodeRide, decodeRide } from './scorecard.js'
import { developerRide, eventURL, gameURL, compareRun } from './developer.js'
import { formatTime, trackInfo, normalTrack, dailyTrack, valid } from './replay.js'
import {
  api,
  profile,
  today,
  board,
  rename,
  link,
  label,
  follow,
  download,
  parseInvite,
  guide,
  publish,
  persist,
  problem,
  removeOnline,
  safeName,
  paintColor,
} from './league.js'

const $ = (id) => document.getElementById(id)
const tabs = localized(() => ({
  global: tr('全球榜'),
  fast: tr('极速榜'),
  full: tr('全星榜'),
  daily: tr('每日榜'),
  friends: tr('好友榜'),
}))
const desc = localized(() => ({
  global: tr('五关最高分相加，完成一关即可上榜'),
  fast: tr('同一赛道，用时越短排名越高'),
  full: tr('单次集齐三颗海星，按用时排名'),
  daily: tr('按得分排名，同分看用时。北京时间零点更新'),
  friends: tr('你和已关注骑手的五关总分'),
}))
const fmt = (n) => Number(n).toLocaleString('en-US')
const ico = (k) => '<i class="i-' + k + '" aria-hidden="true"></i>'
const btn = (key, text, icon, cl = 'small') =>
  '<button data-a="lg-' +
  key +
  '" class="' +
  cl +
  '">' +
  (icon ? ico(icon) : '') +
  text +
  '</button>'
const select = (...b) => '<div class="select">' + b.join('') + '</div>'
const note = (x) => '<p class="leagueNote">' + x + '</p>'
const avatar = (paint) =>
  '<span class="avatar" style="--paint:' + paintColor(paint) + '">' + ico('bicycle') + '</span>'
let noteTimer
export function alertText(txt) {
  $('notice').textContent = txt
  $('notice').hidden = false
  clearTimeout(noteTimer)
  noteTimer = setTimeout(() => ($('notice').hidden = true), 3200)
}
export async function copy(text) {
  if (!text) return alertText(tr('请在支持安全存储的浏览器中打开游戏'))
  try {
    await navigator.clipboard.writeText(text)
    alertText(tr('已复制，发给好友就能一起挑战'))
  } catch {
    const inp = document.createElement('textarea')
    inp.value = text
    inp.style.cssText = 'position:fixed;left:0;bottom:0;opacity:.01'
    $('card').append(inp)
    inp.focus()
    inp.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {}
    inp.remove()
    if (ok) alertText(tr('已复制'))
    else window.prompt(tr('请复制这条挑战链接'), text)
  }
}
export function createMenus({ panel, start, back, game, mode, paint, watch, poster }) {
  let tab = 'global',
    index = 0,
    track = normalTrack(0),
    seq = 0,
    readyToRace = null,
    viewed = ''
  const title = () => {
    $('profile').innerHTML =
      avatar(paint()) + '<span>' + safeName(profile.name) + '</span>' + ico('chevron-right')
  }
  const delay = (text = tr('正在读取成绩…')) =>
    '<div class="blank busy">' + ico('arrow-repeat') + text + '</div>'
  const loading = (title) =>
    panel('league', title, 'ISLAND LEAGUE', '<div id="wait">' + delay() + '</div>')
  function openProfile() {
    panel(
      'personal',
      tr('我的骑手名片'),
      'RIDER CARD',
      '<div class="nameBox">' +
        avatar(paint()) +
        '<input id="nickname" type="text" aria-label="' +
        tr('公开昵称') +
        '" maxlength="10" autocomplete="off" spellcheck="false" value="' +
        safeName(profile.name) +
        '"></div>' +
        note(tr('昵称限 1 至 10 个汉字、假名、韩文、英文字母、数字或下划线。')) +
        '<div class="riderCode">' +
        tr('骑手码 ') +
        '<strong>' +
        (profile.id || tr('暂不可用')) +
        '</strong>' +
        btn('copy', tr('复制'), '', 'soft') +
        '</div>' +
        '<label class="auto"><input id="auto" type="checkbox" ' +
        (profile.auto ? 'checked' : '') +
        '>' +
        tr('自动公开经典冒险与每日挑战成绩') +
        '</label>' +
        note(
          tr(
            '公开后，其他人可以查看昵称、配色和成绩，下载按键回放进行幽灵竞速。身份保存在当前浏览器，清除数据后将无法管理旧记录。',
          ),
        ) +
        btn('save', tr('保存'), 'check-lg', 'cta') +
        (profile.posted
          ? select(
              btn('invite', tr('邀请好友'), 'plus-lg'),
              btn('remove', tr('撤下记录'), '', 'soft'),
            )
          : note(tr('首次公开成绩后，就可以邀请好友。'))),
    )
  }
  async function leaderboard(next = tab) {
    tab = next
    const clock = ++seq
    const daily = tab === 'daily',
      global = tab === 'global' || tab === 'friends',
      friends = tab === 'friends'
    track = daily ? dailyTrack(today()) : normalTrack(global ? 0 : index)
    const filters =
      !global && !daily
        ? '<div class="chips">' +
          stages.map((s, i) => btn('stage' + i, s.name, '', index === i ? 'chosen' : '')).join('') +
          '</div>'
        : ''
    let actions = global
      ? select(
          btn('friend', tr('加好友'), 'plus-lg'),
          btn('daily', tr('每日挑战'), 'sunset-fill'),
          btn('train', tr('幽灵竞速'), 'wind'),
        )
      : select(
          btn('train', tr('跟随领骑'), 'wind'),
          btn('go', daily ? tr('今日挑战') : tr('挑战本关'), 'play-fill', 'small accent'),
        )
    if (friends)
      actions = select(
        btn('friend', tr('管理好友'), 'plus-lg'),
        btn('invite', tr('邀请好友'), 'arrow-right'),
      )
    panel(
      'league',
      tr('海岛排行榜'),
      'ISLAND LEAGUE',
      '<div class="arena"><div class="tabs">' +
        Object.keys(tabs)
          .map((k) => btn('board-' + k, tabs[k], null, tab === k ? 'chosen' : ''))
          .join('') +
        '</div>' +
        filters +
        note(
          (daily ? today().slice(5) + ' · ' + label(track).split(' · ')[1] + '　' : '') + desc[tab],
        ) +
        '<div id="syncStatus" role="status"></div>' +
        '<div id="boardRows" aria-live="polite">' +
        delay() +
        '</div>' +
        '<div id="boardFoot"></div>' +
        (tab === 'global'
          ? btn('developer', tr('谁能打败开发者？'), 'flag-fill', 'devInvite') +
            '<button class="soft" data-a="solo">' +
            ico('trophy-fill') +
            tr('四级个人赛 · 查看同城名次') +
            '</button>'
          : '') +
        actions +
        '</div>',
    )
    const active = () => clock === seq && $('boardRows') && mode() === 'league'
    try {
      const resp = await board(tab, track)
      if (!active()) return
      if (daily && track !== dailyTrack(today())) return leaderboard('daily')
      if (resp.offlineAt) {
        const stamp = new Date(resp.offlineAt)
        const time = [stamp.getHours(), stamp.getMinutes()]
          .map((n) => String(n).padStart(2, '0'))
          .join(':')
        $('syncStatus').innerHTML =
          '<span>' +
          tr('离线 · 上次同步于 {time}', { time }) +
          '</span>' +
          btn('retry', tr('重新加载'), 'arrow-repeat', 'soft')
      }
      const mine = resp.entries.find((e) => e.id === profile.id)
      const empty =
        '<div class="blank">' +
        ico(friends ? 'bicycle' : 'trophy-fill') +
        '<strong>' +
        (friends ? tr('还没有好友成绩') : tr('等待第一位骑手')) +
        '</strong><span>' +
        (friends
          ? tr('添加好友的骑手码，或把邀请链接分享给对方。')
          : tr('通关后选择公开成绩，就能留下自己的纪录。')) +
        '</span></div>'
      const html = resp.entries
        .map((e) => {
          const me = e.id === profile.id,
            score = global || daily
          const rowTitle = global
            ? e.tracks + tr(' / 5 关')
            : score
              ? formatTime(e.ticks)
              : tr('{n} 分', { n: fmt(e.score) })
          const lead = score ? fmt(e.score) : formatTime(e.ticks)
          return (
            '<button class="row ' +
            (me ? 'mine' : '') +
            (resp.offlineAt ? '" disabled' : '"') +
            ' data-a="lg-row-' +
            e.id +
            '"><span class="pos p' +
            e.position +
            '">' +
            (e.position <= 3 ? ico('trophy-fill') : '') +
            e.position +
            '</span>' +
            avatar(e.paint) +
            '<span class="who"><b>' +
            safeName(e.name) +
            (me ? tr(' · 我') : '') +
            '</b><small>#' +
            e.id.slice(-5).toUpperCase() +
            '</small></span>' +
            '<span class="value">' +
            lead +
            '<small>' +
            rowTitle +
            '</small></span><span class="duel">' +
            (resp.offlineAt ? '' : ico(global ? 'chevron-right' : 'wind')) +
            (global ? '' : tr('挑战')) +
            '</span></button>'
          )
        })
        .join('')
      $('boardRows').innerHTML = html || empty
      $('boardFoot').innerHTML =
        '<span>' +
        (mine ? tr('我的排名　#') + mine.position : tr('我的排名　未上榜')) +
        '</span><span>' +
        tr('{n} 位骑手', { n: fmt(resp.total) }) +
        (resp.total > 30 ? tr(' · 显示前 30') : '') +
        '</span>'
    } catch (e) {
      if (active() && daily && e.message === 'rollover' && track !== dailyTrack(today()))
        return leaderboard('daily')
      if (active())
        $('boardRows').innerHTML =
          '<div class="blank">' +
          ico('arrow-repeat') +
          '<span>' +
          (e.message === 'offline'
            ? tr('实时排行榜连接失败。请换个网络或用系统浏览器重试。')
            : problem(e)) +
          '</span>' +
          btn('retry', tr('重新加载'), null, 'soft') +
          '</div>'
    }
  }
  async function rider(id) {
    const ticket = ++seq
    viewed = id
    loading(tr('骑手战绩'))
    try {
      const o = await api('rider?id=' + id)
      if (ticket !== seq || !$('wait')) return
      const me = id === profile.id,
        added = profile.friends.some((f) => f.id === id)
      panel(
        'rider',
        safeName(o.name),
        '#' + id.toUpperCase(),
        '<div class="recordList">' +
          o.bests
            .map(
              (b) =>
                '<button class="row" data-a="lg-best-' +
                b.track +
                '">' +
                avatar(o.paint) +
                '<span class="who"><b>' +
                label(b.track) +
                '</b><small>' +
                tr('最高分回放 · ') +
                formatTime(b.ticks) +
                '</small></span><span class="value">' +
                fmt(b.score) +
                '</span><span class="duel">' +
                ico('wind') +
                tr('挑战') +
                '</span></button>',
            )
            .join('') +
          '</div>' +
          (o.bests.length ? '' : note(tr('这位骑手还没有常规赛道记录。'))) +
          select(
            btn('retry', tr('返回榜单'), 'trophy-fill'),
            me
              ? btn('invite', tr('分享'), 'arrow-right')
              : added
                ? btn('friend', tr('已关注'), 'check-lg')
                : btn('addview', tr('加好友'), 'plus-lg'),
          ),
      )
    } catch (e) {
      if (clockStill(ticket)) {
        alertText(problem(e))
        leaderboard()
      }
    }
  }
  function friend() {
    panel(
      'friends',
      tr('好友骑手'),
      'FRIENDS',
      '<div class="find"><input id="code" autocomplete="off" aria-label="' +
        tr('骑手码或链接') +
        '" maxlength="250" placeholder="' +
        tr('输入骑手码或好友链接') +
        '">' +
        btn('add', tr('添加'), 'plus-lg', 'soft') +
        '</div>' +
        note(tr('好友列表只保存在此设备，最多关注 25 位骑手。')) +
        '<div class="friendlist">' +
        profile.friends
          .map(
            (f) =>
              '<div><b>' +
              safeName(f.name) +
              '</b><small>#' +
              f.id.slice(-5).toUpperCase() +
              '</small>' +
              btn('remove-' + f.id, tr('移除'), null, 'soft') +
              '</div>',
          )
          .join('') +
        '</div>' +
        select(
          btn('board-friends', tr('好友榜'), 'trophy-fill'),
          btn('invite', tr('邀请好友'), 'arrow-right'),
        ),
    )
  }
  async function getDuel(info) {
    const ticket = ++seq
    loading(tr('幽灵竞速'))
    try {
      const rival = await download(info)
      if (ticket !== seq || !$('wait')) return
      showDuel(rival)
    } catch (e) {
      if (clockStill(ticket)) {
        alertText(problem(e))
        leaderboard()
      }
    }
  }
  function clockStill(id) {
    return id === seq && $('wait')
  }
  function showDuel(rival) {
    readyToRace = rival
    const marker = rival.id ? tr('全球回放') : rival.local ? tr('个人最佳') : tr('练习搭档')
    const add =
      rival.id && rival.id !== profile.id && !profile.friends.some((f) => f.id === rival.id)
    panel(
      'race',
      tr('幽灵竞速'),
      'GHOST RACE',
      '<div class="pair">' +
        avatar(paint()) +
        '<b>VS</b>' +
        avatar(1) +
        '</div>' +
        '<div class="rival">' +
        safeName(profile.name) +
        '　×　' +
        safeName(rival.name) +
        '</div>' +
        note(marker + ' · ' + label(rival.track) + ' · ' + formatTime(rival.run.frames)) +
        note(tr('蓝色骑手会复现原来的路线，彼此不会碰撞。')) +
        btn('duel', tr('开始追逐'), 'play-fill', 'cta') +
        select(
          btn('retry', tr('排行榜'), 'trophy-fill'),
          ...(rival.id && rival.track.startsWith('island-')
            ? [btn('rivalcard', tr('战绩卡'), 'share-fill')]
            : []),
          ...(add ? [btn('addrival', tr('加好友'), 'plus-lg')] : []),
        ),
    )
  }
  function developer() {
    const dev = developerRide()
    readyToRace = dev
    const s = dev.stats
    panel(
      'race',
      tr('谁能打败开发者？'),
      'PICO  /  AI 01',
      '<div class="devCard"><div>' +
        ico('flag-fill') +
        label(dev.track) +
        ' · ' +
        tr('开发者AI') +
        '</div>' +
        '<strong>' +
        tr('{n} 分', { n: fmt(s.score) }) +
        '</strong>' +
        '<div>' +
        ico('stopwatch-fill') +
        formatTime(s.ticks) +
        '　' +
        tr('小鱼') +
        ' × ' +
        s.fish +
        '　' +
        ico('star-fill').repeat([1, 2, 4].filter((bit) => s.mask & bit).length) +
        '</div></div>' +
        note(tr('追逐蓝色的 AI 幽灵。单关得分高者胜，同分比用时。')) +
        btn('duel', tr('挑战开发者'), 'play-fill', 'cta') +
        select(
          btn('watchride', tr('精彩回放'), 'play-fill'),
          btn('poster', tr('分享战绩图'), 'share-fill'),
        ) +
        select(
          btn('copyride', tr('复制链接'), 'link-45deg', 'soft'),
          btn('devboard', tr('本关高分榜'), 'trophy-fill', 'soft'),
        ),
    )
  }
  async function devboard() {
    const dev = developerRide()
    const clock = ++seq
    panel(
      'race',
      tr('本关高分榜'),
      label(dev.track),
      '<div id="devRows">' +
        delay() +
        '</div>' +
        note(tr('展示本关前 30 名和你的名次，奖杯代表打败了开发者 AI。')) +
        btn('developer', tr('挑战开发者'), 'flag-fill', 'cta'),
    )
    const list = $('devRows')
    try {
      const data = await board('score', dev.track)
      if (seq !== clock || !list.isConnected) return
      list.innerHTML = data.entries.length
        ? data.entries
            .map(
              (row) =>
                '<div class="devRow"><span>#' +
                row.position +
                '</span><strong>' +
                safeName(row.name) +
                '</strong><b>' +
                fmt(row.score) +
                '</b><small>' +
                formatTime(row.ticks) +
                '</small>' +
                (compareRun(row, dev.stats) > 0 ? ico('trophy-fill') : '') +
                '</div>',
            )
            .join('')
        : note(tr('等待第一位骑手'))
    } catch {
      if (list.isConnected) list.innerHTML = btn('devboard', tr('重新加载'), 'arrow-repeat')
    }
  }
  function showRide(ride) {
    if (!ride) return alertText(tr('分享的回放无法读取。'))
    readyToRace = ride
    const { score, mask, fish, ticks } = ride.stats
    const stars = [1, 2, 4]
      .map(
        (bit) =>
          '<i class="i-star-fill' + (mask & bit ? ' earned' : '') + '" aria-hidden="true"></i>',
      )
      .join('')
    panel(
      'race',
      tr('骑行战绩'),
      'PICO  /  CLASSIC',
      '<div class="rideCard">' +
        '<div class="rideName">' +
        avatar(ride.paint) +
        safeName(ride.name) +
        '</div>' +
        '<div class="rideTrack">' +
        label(ride.track) +
        '</div>' +
        '<strong>' +
        tr('{n} 分', { n: fmt(score) }) +
        '</strong>' +
        '<div class="rideStars" role="img" aria-label="' +
        [1, 2, 4].filter((bit) => mask & bit).length +
        tr(' 颗海星') +
        '">' +
        stars +
        '</div>' +
        '<div class="rideStats"><span>' +
        ico('stopwatch-fill') +
        formatTime(ticks) +
        '</span><span>' +
        tr('小鱼') +
        ' × ' +
        fish +
        '</span></div>' +
        '</div>' +
        note(tr('本机已按回放验算单关成绩。实时名次请看全球榜。')) +
        btn('duel', tr('开始追逐'), 'play-fill', 'cta') +
        btn('poster', tr('分享战绩图'), 'share-fill', 'shareImage10') +
        select(
          btn('watchride', tr('精彩回放'), 'clock-fill'),
          btn('board-global', tr('全球榜'), 'trophy-fill'),
          btn('copyride', tr('复制链接'), 'share-fill'),
        ) +
        note(tr('链接含昵称、配色和本局操作，拿到链接的人都能查看。')),
    )
  }
  function dailyMenu() {
    const day = today(),
      r = dailyTrack(day),
      info = trackInfo(r),
      b = profile.best[r]
    index = info.index
    tab = 'daily'
    track = r
    panel(
      'day',
      tr('每日挑战'),
      day.replaceAll('-', ' · '),
      '<div class="dailyBadge" style="--theme:' +
        stages[info.index].color +
        '">' +
        ico('sunset-fill') +
        '<strong>' +
        stages[info.index].name +
        '</strong></div>' +
        note(tr('每天一条共同赛道。收集小鱼和海星，用最高分争夺今日榜首。同分时用时更短者领先。')) +
        note(
          (valid(b) ? tr('本机最快 ') + formatTime(b.frames) + ' · ' : '') +
            tr('每天北京时间 00:00 更新'),
        ) +
        btn('go', tr('即刻出发'), 'play-fill', 'cta') +
        select(
          btn('board-daily', tr('查看每日榜'), 'trophy-fill'),
          btn('train', tr('幽灵竞速'), 'wind'),
        ),
    )
  }
  function practice() {
    const local = profile.best[track]
    if (!valid(local)) return showDuel(guide(track))
    panel(
      'practice',
      tr('选择对手'),
      'GHOST RACE',
      note(label(track)) +
        '<div class="how">' +
        btn('myghost', tr('个人最快　') + formatTime(local.frames), 'stopwatch-fill') +
        btn('pico', tr('皮可领骑'), 'bicycle') +
        btn('retry', tr('到排行榜挑选对手'), 'trophy-fill') +
        '</div>',
    )
  }
  function postUI(g) {
    const run = g.trace,
      daily = !!g.map.day
    if (g.unranked) return note(tr('从存档旗重试属于练习。从起点完整通关可参加排名。'))
    if (!valid(run)) return note(tr('本次回放超出上限，成绩仅保存在本机。'))
    if (g.published) {
      const { standing: r, improved } = g.published
      return (
        '<div class="posted">' +
        ico('trophy-fill') +
        (daily ? tr('每日榜') : tr('全球榜')) +
        '　#' +
        r.position +
        '　·　' +
        tr('{n} 分', { n: fmt(r.score) }) +
        (improved?.length ? tr('　新纪录') : '') +
        '</div>' +
        select(
          btn('resultboard', tr('排行榜'), 'trophy-fill'),
          btn('share', tr('分享挑战'), 'arrow-right'),
          ...(daily ? [] : [btn('mycard', tr('战绩卡'), 'share-fill')]),
        )
      )
    }
    if (g.posting) return note(tr('正在验证回放…'))
    return (
      '<button class="publish" data-a="lg-post">' +
      ico('trophy-fill') +
      tr(' 以「') +
      profile.name +
      tr('」公开成绩') +
      '</button>' +
      note(tr('公开昵称、配色和按键回放，加入排行榜。')) +
      (daily ? '' : btn('mycard', tr('战绩卡'), 'share-fill', 'soft')) +
      (g.failed ? '<div class="trouble">' + g.failed + '</div>' : '')
    )
  }
  async function send(g) {
    if (g.posting || g.unranked || g.published || !valid(g.trace)) return
    const render = () => {
      if (g === game() && $('postbox')) $('postbox').innerHTML = postUI(g)
    }
    g.posting = true
    g.failed = ''
    render()
    try {
      g.published = await publish(g.trace, paint())
    } catch (e) {
      g.failed = problem(e)
    } finally {
      g.posting = false
      render()
    }
  }
  function challenge() {
    if (!profile.posted) {
      alertText(tr('先通关并公开一次成绩，即可邀请好友'))
      return
    }
    const r = profile.last
    return copy(
      r && (!r.track.startsWith('day-') || r.track === dailyTrack(today()))
        ? link(profile.id, r.track, r.board)
        : link(profile.id),
    )
  }
  async function choose(a) {
    try {
      if (['go', 'train', 'duel', 'myghost', 'pico'].includes(a)) {
        const t = a === 'duel' ? readyToRace.track : track
        if (t.startsWith('day-') && t !== dailyTrack(today())) {
          alertText(problem(Error('rollover')))
          return dailyMenu()
        }
      }
      if (a.startsWith('board-')) return leaderboard(a.slice(6))
      if (a.startsWith('stage')) {
        index = Number(a.slice(5))
        return leaderboard()
      }
      if (a.startsWith('remove-')) {
        profile.friends = profile.friends.filter((f) => f.id !== a.slice(7))
        persist()
        return friend()
      }
      if (a.startsWith('row-')) {
        const id = a.slice(4)
        if (tab === 'global' || tab === 'friends') return rider(id)
        return getDuel({ id, board: tab, track })
      }
      if (a.startsWith('best-')) return getDuel({ id: viewed, board: 'score', track: a.slice(5) })
      switch (a) {
        case 'developer':
          return developer()
        case 'devboard':
          return devboard()
        case 'poster':
          return poster({ ride: readyToRace })
        case 'myimage': {
          const ride = decodeRide(
            encodeRide({ name: profile.name, paint: paint(), run: game().trace }),
          )
          if (!ride) return alertText(tr('分享的回放无法读取。'))
          return poster({ ride, versus: game().duel?.developer })
        }
        case 'go':
          return start(trackInfo(track).index, { day: trackInfo(track).day, open: true })
        case 'duel':
          return start(trackInfo(readyToRace.track).index, {
            day: trackInfo(readyToRace.track).day,
            opponent: readyToRace,
            open: true,
          })
        case 'train':
          return practice()
        case 'myghost':
          return showDuel({ track, name: tr('我的最佳'), run: profile.best[track], local: true })
        case 'pico':
          return showDuel(guide(track))
        case 'resultboard':
          index = game().map.index
          return leaderboard(game().map.day ? 'daily' : 'global')
        case 'retry':
          return leaderboard()
        case 'daily':
          return dailyMenu()
        case 'friend':
          return friend()
        case 'invite':
          return challenge()
        case 'post':
          return send(game())
        case 'mycard':
          return showRide(
            decodeRide(encodeRide({ name: profile.name, paint: paint(), run: game().trace })),
          )
        case 'rivalcard':
          return showRide(decodeRide(encodeRide(readyToRace)))
        case 'watchride':
          return watch(readyToRace.run, readyToRace.developer ? developer : null)
        case 'copyride':
          return copy(
            readyToRace.developer ? eventURL : gameURL + '#ride=' + encodeRide(readyToRace),
          )
        case 'share':
          return share(game())
        case 'copy':
          return copy(profile.id)
        case 'add':
        case 'addview':
        case 'addrival': {
          let input = a === 'add' ? $('code').value : a === 'addrival' ? readyToRace.id : viewed
          const saved = $('card').lastElementChild
          const name = await follow(input)
          if (!saved?.isConnected) return
          alertText(tr('已关注 ') + name)
          if (a === 'addrival') return showDuel(readyToRace)
          return leaderboard('friends')
        }
        case 'save':
          await rename($('nickname').value.trim(), $('auto').checked)
          title()
          alertText(tr('已保存骑手名片'))
          return back()
        case 'remove':
          return panel(
            'personal',
            tr('撤下公开记录？'),
            'PRIVACY',
            note(
              tr(
                '将从云端删除此骑手的昵称、成绩、个人赛赛区和记录、城市接力记录、参与的整队接力、工坊作品和公开回放。保留本机游戏进度。',
              ),
            ) +
              select(btn('personal', tr('取消'), 'x-lg'), btn('erase', tr('确认撤下'), 'check-lg')),
          )
        case 'personal':
          return openProfile()
        case 'erase':
          await removeOnline()
          alertText(tr('已撤下公开记录'))
          return openProfile()
      }
    } catch (e) {
      alertText(problem(e))
    }
  }
  function inviteFromURL() {
    if (mode() !== 'home') return
    const q = new URLSearchParams(location.hash.slice(1))
    if (q.get('challenge') === '1') return developer()
    if (q.has('ride')) return showRide(decodeRide(q.get('ride')))
    if (q.get('rank') === 'global') return leaderboard('global')
    const r = parseInvite(location.hash)
    if (!r) return
    try {
      history.replaceState(null, '', location.pathname + location.search)
    } catch {}
    index = r.track ? trackInfo(r.track).index : 0
    track = r.track || normalTrack(0)
    tab = r.track?.startsWith('day-') ? 'daily' : r.track ? 'fast' : 'global'
    if (r.track) getDuel(r)
    else rider(r.id)
  }
  function share(g) {
    const t = g.trace.track,
      d = t.startsWith('day-')
    return copy(link(profile.id, t, d ? 'daily' : 'fast'))
  }
  return { title, openProfile, dailyMenu, leaderboard, choose, postUI, send, inviteFromURL }
}
