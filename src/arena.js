import { tr, localized } from './i18n.js'
import { root, homeUrl, profile, today, safeName, paintColor } from './league.js'
import { formatTime, trackInfo, dailyTrack, normalTrack } from './replay.js'
import { safeCourse, scenery } from './voyage.js'
import { command, icon, note } from './postoffice.js'
import { copy, alertText } from './menus.js'
const $ = (id) => document.getElementById(id)
const btn = (k, ...a) => command('mp-' + k, ...a)
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const randomRoom = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => alphabet[x % 32]).join('')
export const validRoom = (s) => /^[A-HJ-NP-Z2-9]{6}$/.test(s)
export const labels = localized(() => ({
  full: tr('房间已满，最多四人'),
  running: tr('这场比赛已经出发'),
  missing: tr('房间已关闭或房间码有误'),
  occupied: tr('房间码重复，请重新创建'),
  route: tr('赛道已更新，请重新建房'),
  profile: tr('请先检查骑手名片'),
}))
const place = (t) => {
  const info = trackInfo(t)
  return (info.adventure ? tr('工坊 · ') : info.day ? tr('今日 · ') : '') + scenery[info.index]
}
export function multiplayer({ panel, start, home, game, mode, paint }) {
  let ws = null,
    code = '',
    id = '',
    room = null,
    choice = normalTrack(0),
    pending = '',
    timer,
    offset = 0,
    bestPing = Infinity,
    run = null
  const send = (msg) => {
    if (ws?.readyState === 1) ws.send(JSON.stringify(msg))
  }
  function exit() {
    clearTimeout(timer)
    if (ws) {
      const old = ws
      ws = null
      old.close()
    }
    room = run = null
    id = ''
    $('raceClock').hidden = true
    $('rivals').innerHTML = ''
    $('positions').hidden = true
    $('pause').title = tr('暂停 (Esc)')
    $('pause').setAttribute('aria-label', tr('暂停'))
    $('pause').innerHTML = icon('pause-fill')
  }
  function menu(build = '', invite = '') {
    exit()
    choice = safeCourse(build) ? 'studio-' + build : normalTrack(0)
    pending = validRoom(invite) ? invite : ''
    lobbyMenu()
  }
  function lobbyMenu() {
    const own = choice.startsWith('studio-')
    panel(
      'multiplayer',
      tr('多人竞速'),
      'LIVE RACE  /  2–4',
      '<div class="roomJoin"><input id="roomKey" aria-label="' +
        tr('六位房间码') +
        '" placeholder="' +
        tr('输入六位房间码') +
        '" maxlength="6" autocomplete="off" value="' +
        pending +
        '">' +
        btn('join', tr('加入'), 'arrow-right', 'soft') +
        '</div>' +
        '<div class="divider"><span>' +
        tr('或创建房间') +
        '</span></div>' +
        (own
          ? '<div class="privateTrack">' +
            icon('pencil-square') +
            tr(' 自制赛道 · ') +
            scenery[+choice[7]] +
            '</div>'
          : '<div class="sceneGrid">' +
            Array.from({ length: 6 }, (_, i) => {
              const t = i === 5 ? dailyTrack(today()) : normalTrack(i)
              return btn(
                'track' + i,
                i === 5 ? tr('每日挑战') : scenery[i],
                '',
                choice === t ? 'selected' : '',
              )
            }).join('') +
            '</div>') +
        note(tr('房内会显示你的昵称、配色与实时位置。比赛结果仅在房间内展示。')) +
        btn('create', tr('创建房间'), 'people-fill', 'cta') +
        note(tr('房主发车后无法暂停，切到后台会退出比赛。')),
    )
  }
  function fail(reason) {
    if (game()) home()
    else exit()
    lobbyMenu()
    alertText(reason)
  }
  function connect(create) {
    const input = create ? '' : $('roomKey').value.trim().toUpperCase()
    if (!create && !validRoom(input)) {
      alertText(tr('请输入六位房间码'))
      return
    }
    code = create ? randomRoom() : input
    const q = new URLSearchParams({
      create: create ? '1' : '0',
      name: profile.name,
      paint: paint(),
      track: choice,
      code,
    })
    panel('connecting', tr('正在连接房间'), 'LIVE RACE', note(code) + btn('cancel', tr('取消'), 'x-lg'))
    const socket = (ws = new WebSocket(root.replace(/^https:/, 'wss:') + '/room?' + q))
    bestPing = Infinity
    offset = 0
    timer = setTimeout(() => {
      if (ws === socket && !room) fail(tr('房间连接超时，请检查网络后重试'))
    }, 12000)
    socket.onopen = () => {
      if (socket === ws) send({ type: 'clock', t: Date.now() })
    }
    socket.onclose = (ev) => {
      if (socket === ws)
        fail(ev.reason === 'expired' ? tr('房间已到期，请重新创建') : tr('房间连接已断开，请重新加入'))
    }
    socket.onmessage = (event) => {
      if (socket !== ws) return
      const data = JSON.parse(event.data)
      switch (data.type) {
        case 'error':
          return fail(labels[data.error] || tr('连接失败'))
        case 'hello':
          id = data.id
          break
        case 'clock': {
          const ping = Date.now() - data.t
          if (ping < bestPing) {
            offset = data.now - (Date.now() + data.t) / 2
            bestPing = ping
          }
          break
        }
        case 'room': {
          clearTimeout(timer)
          room = data
          if (!room.start) {
            run = null
            if (game()) {
              home(true)
              $('raceClock').hidden = $('positions').hidden = true
              $('rivals').innerHTML = ''
            }
            waiting()
            send({ type: 'clock', t: Date.now() })
          } else if (!run) launch()
          else {
            for (const peer of run.peers)
              peer.left = !room.riders.find((p) => p.id === peer.id && !p.result)
            if (local()?.result?.out && mode() === 'game' && !run.sent) {
              run.sent = true
              run.finished = true
            }
            if (run.finished) results()
          }
          break
        }
        case 'position': {
          const other = run?.peers.find((p) => p.id === data.id)
          if (other) other.sample = data
          break
        }
      }
    }
  }
  const local = () => room?.riders.find((p) => p.id === id)
  const lineup = (rows, results = false) =>
    '<div class="lineup">' +
    rows
      .map((p, i) => {
        const desc = results
          ? p.result?.invalid
            ? tr('校验失败')
            : p.result?.out
              ? tr('未完赛')
              : p.result
                ? formatTime(p.result.ticks)
                : tr('骑行中')
          : p.ready
            ? tr('已准备')
            : tr('等待准备')
        return (
          '<div class="' +
          (p.id === id ? 'myLane' : '') +
          '"><span class="avatar" style="--paint:' +
          paintColor(p.paint) +
          '">' +
          icon('bicycle') +
          '</span><b>' +
          safeName(p.name) +
          (p.id === id ? tr(' · 我') : '') +
          '</b>' +
          (results && p.result?.ticks
            ? '<em>#' + (rows.findIndex((x) => x.result?.ticks === p.result.ticks) + 1) + '</em>'
            : room.host === p.id
              ? '<em>' + tr('房主') + '</em>'
              : '') +
          '<strong>' +
          desc +
          '</strong></div>'
        )
      })
      .join('') +
    '</div>'
  function waiting() {
    const owner = room.host === id,
      ready = room.riders.length > 1 && room.riders.every((p) => p.ready)
    panel(
      'room',
      place(room.track),
      'LIVE RACE　/　' + tr('{n} 人', { n: room.riders.length }),
      '<div class="roomCode"><span>' +
        tr('房间码') +
        '</span><strong>' +
        code +
        '</strong>' +
        btn('share', tr('复制邀请'), 'link-45deg', 'soft') +
        '</div>' +
        lineup(room.riders) +
        note(
          owner
            ? room.riders.length === 1
              ? tr('把邀请链接发给好友，至少两人即可开始。')
              : tr('邀请的朋友都准备好后，就能发车。')
            : tr('准备后请留在房间，等待房主发车。'),
        ) +
        (owner
          ? btn('go', tr('全员出发'), 'flag-fill', 'cta', !ready)
          : btn('ready', local()?.ready ? tr('取消准备') : tr('准备好了'), 'check-lg', 'cta')) +
        btn('leave', tr('退出房间'), 'x-lg'),
      false,
    )
  }
  function launch() {
    const info = trackInfo(room.track)
    if (!info) return fail(tr('赛道不可用，请重新加入'))
    const now = Date.now()
    const left = room.start - (bestPing < Infinity ? now + offset : room.now)
    run = {
      goAt: performance.now() + Math.max(0, left),
      last: 0,
      sent: false,
      finished: false,
      peers: room.riders
        .filter((p) => p.id !== id)
        .map((p, i) => ({ ...p, x: 0, y: 0, r: 0, a: 0, f: 0, lane: i })),
    }
    $('rivals').innerHTML = run.peers
      .map((p, i) => '<span id="pacer' + i + '" class="pacer" hidden>' + safeName(p.name) + '</span>')
      .join('')
    start(info.index, { open: true, online: run, day: info.day, adventure: info.adventure })
    $('pause').title = tr('连按两次退出比赛 (Esc)')
    $('pause').setAttribute('aria-label', tr('连按两次退出比赛'))
    $('pause').innerHTML = icon('x-lg')
  }
  function clock(g, dt) {
    const now = performance.now(),
      time = (now - run.goAt) / 1000
    $('raceClock').hidden = time > 0.68
    $('raceClock').textContent =
      time > 0 ? tr('出发！') : time < -3 ? tr('准备') : Math.max(1, Math.ceil(-time))
    if (time <= 0) return 0
    if (!run.sent && now - run.last > 109) {
      const pack = (n) => Math.round(n * 1000) / 1000
      send({
        type: 'position',
        t: pack(g.time),
        v: pack(g.phase === 'ride' ? g.v : 0),
        x: pack(g.x),
        y: pack(g.y),
        a: pack(g.angle),
        f: pack(g.fly),
        r: pack(g.roll),
      })
      run.last = now
    }
    for (const p of run.peers) {
      if (!p.sample) continue
      const ease = 1 - Math.exp(-dt * 14)
      const ahead = Math.min(0.32, Math.max(0, time - p.sample.t))
      p.x = p.sample.x + p.sample.v * ahead
      for (const k of ['y', 'r', 'a', 'f']) p[k] += (p.sample[k] - p[k]) * ease
    }
    const others = run.peers.filter((p) => !p.left)
    const position =
      1 +
      others.filter((p) => p.x > g.x + g.v * Math.max(0, time - g.time) + 0.18).length +
      room.riders.filter((p) => p.id !== id && p.result?.ticks).length
    $('positions').hidden = run.sent
    $('positions').textContent = tr('第 {n} 名', { n: position }) + ' / ' + room.riders.length
    return Math.min(0.18, Math.max(0, time - g.time))
  }
  function end(g) {
    if (!run || run.sent) return
    run.sent = true
    send({ type: 'end', run: g.phase === 'finish' && !g.unranked ? g.trace : null })
  }
  function results() {
    if (!run) return
    run.finished = true
    $('raceClock').hidden = $('positions').hidden = true
    const riders = [...room.riders].sort(
      (a, b) => (a.result?.ticks || Infinity) - (b.result?.ticks || Infinity),
    )
    const all = riders.every((p) => p.result),
      mine = local()?.result
    panel(
      'roomEnd',
      all ? tr('比赛结束') : tr('等待冲线'),
      'LIVE RACE　/　' + place(room.track),
      lineup(riders, true) +
        note(
          mine?.ticks
            ? tr('你的用时 ') + formatTime(mine.ticks)
            : mine
              ? tr('本局未能完赛，再来一场吧。')
              : tr('正在验证本局用时…'),
        ) +
        (all && room.host === id
          ? btn('reset', tr('再来一局'), 'arrow-repeat', 'cta')
          : note(all ? tr('等待房主重开比赛。') : tr('所有人完赛后，房主可发起下一局。'))) +
        btn('leave', tr('离开房间'), 'x-lg'),
      false,
    )
  }
  function choose(k) {
    if (k.startsWith('track')) {
      const i = +k.slice(5)
      choice = i === 5 ? dailyTrack(today()) : normalTrack(i)
      pending = $('roomKey')
        .value.trim()
        .toUpperCase()
        .replace(/[^A-Z2-9]/g, '')
      return lobbyMenu()
    }
    switch (k) {
      case 'create':
        return connect(true)
      case 'join':
        return connect(false)
      case 'share':
        return copy(homeUrl + '#room=' + code)
      case 'ready':
      case 'go':
      case 'reset':
        return send({ type: k })
      case 'cancel':
      case 'leave':
        return home()
    }
  }
  const invite = (q) => {
    const c = q.get('room')?.toUpperCase()
    if (!validRoom(c)) return false
    menu('', c)
    return true
  }
  return { menu, choose, exit, clock, results, end, invite, live: () => !!ws }
}
