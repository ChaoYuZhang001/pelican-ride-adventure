import { tr } from './i18n.js'
import {
  partyNames,
  partyRules,
  skillNames,
  botNames,
  makeParty,
  advanceParty,
  verdict,
} from './court.js'
import { stadium } from './stadium.js'
import { root, homeUrl, profile, safeName } from './league.js'
import { randomRoom, validRoom, labels } from './arena.js'
import { command, row, icon, note } from './postoffice.js'
import { copy, alertText } from './menus.js'
import { reward } from './port.js'
const btn = (k, ...a) => command('py-' + k, ...a)
const $ = (id) => document.getElementById(id)
const exit = () => command('home', tr('主菜单'), 'house-fill')
const binds = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'],
]
const teamColor = (i, k) => ['#c53d2c', '#1760b8', '#a35704', '#813abb'][k === 1 ? i % 2 : i]
export function games({ panel, mode, screen, render, sound, home }) {
  let ws = null,
    code = '',
    room = null,
    id = '',
    timer,
    kind = 0,
    scene = null,
    match = null,
    seat = 0,
    two = false,
    lag = 0,
    countdown = 0,
    resultShown = false,
    controllers = [0, 0],
    sent = -1,
    last = 0,
    names = [],
    readyTime = 0
  function send(m) {
    if (ws?.readyState === 1) ws.send(JSON.stringify(m))
  }
  function closeScene() {
    scene?.dispose()
    scene = null
    match = null
    $('games8').hidden = true
    controllers = [0, 0]
    resultShown = false
  }
  function reset() {
    closeScene()
    clearTimeout(timer)
    if (ws) {
      const old = ws
      ws = null
      old.close()
    }
    room = null
    id = ''
    code = ''
  }
  function menu(invitation = '') {
    reset()
    code = validRoom(invitation) ? invitation : ''
    panel(
      'party',
      tr('海岛派对'),
      'BEACH CLUB　/　1 – 4 P',
      '<div class="partyChoice">' +
        partyNames
          .map((name, i) =>
            btn(
              'kind' + i,
              '<span>' +
                name +
                '<small>' +
                [tr('个人赛 · 35 秒'), tr('2 对 2 · 48 秒'), tr('合作战 · 42 秒')][i] +
                '</small></span>',
              ['stars', 'flag-fill', 'droplet-fill'][i],
              i === kind ? 'tile8 picked' : 'tile8',
            ),
          )
          .join('') +
        '</div>' +
        '<div class="playRule">' +
        partyRules[kind] +
        '</div>' +
        row(
          btn('solo', tr('单人练习'), 'controller', 'small accent'),
          btn('two', tr('双人同屏'), 'keyboard'),
          btn('host', tr('创建房间'), 'broadcast'),
        ) +
        '<div class="roomJoin"><input id="partyKey" aria-label="' +
        tr('派对房间码') +
        '" placeholder="' +
        tr('6 位派对房间码') +
        '" value="' +
        code +
        '" maxlength="6" autocomplete="off" spellcheck="false">' +
        btn('join', tr('加入派对'), 'arrow-right', 'small' + (code ? ' accent' : '')) +
        '</div>' +
        note(tr('联网房间支持 2 至 4 人。其他席位由电脑补齐。加入后展示你的昵称。')) +
        row(
          btn('help', tr('操作说明'), 'question-lg'),
          command('arena', tr('多人竞速'), 'bicycle'),
          exit(),
        ),
    )
  }
  function help() {
    panel(
      'partyHelp',
      tr('派对操作'),
      'BEACH CLUB',
      '<div class="cupRules"><b>' +
        tr('单人或联网') +
        '</b>' +
        tr('W A S D 或方向键移动，空格施放技能。手机拖动左下摇杆，右手按技能。头顶有标记的是你。') +
        '<b>' +
        tr('双人同屏') +
        '</b>' +
        tr('玩家一使用 W A S D 和空格，玩家二使用方向键和回车。触屏时两人各控制一侧摇杆与技能。') +
        '<b>' +
        partyNames[kind] +
        '</b>' +
        partyRules[kind] +
        '</div>' +
        row(btn('menu', tr('返回派对'), 'arrow-left')),
    )
  }
  function lobby() {
    if (!room) return
    const host = id === room.host,
      me = room.riders.find((p) => p.id === id)
    panel(
      'party',
      tr('好友派对'),
      partyNames[kind] + '　/　' + tr('{n} 人', { n: room.riders.length }),
      '<div class="roomCode"><strong id="partyCode">' +
        code +
        '</strong>' +
        btn('copy', tr('邀请好友'), 'share-fill', 'soft') +
        '</div>' +
        '<div class="cupList">' +
        Array.from({ length: 4 }, (_, i) => {
          const p = room.riders[i]
          return (
            '<div class="cupRow"><em style="color:' +
            teamColor(i, kind) +
            '">' +
            icon('bicycle') +
            '</em><span>' +
            (p ? safeName(p.name) + (p.id === id ? tr(' · 我') : '') : botNames[i]) +
            '</span><strong>' +
            (!p
              ? tr('电脑补位')
              : p.id === room.host
                ? tr('房主')
                : p.ready
                  ? tr('已准备')
                  : tr('等待中')) +
            '</strong></div>'
          )
        }).join('') +
        '</div>' +
        note(partyRules[kind]) +
        (host
          ? btn(
              'go',
              tr('开始派对'),
              'play-fill',
              'cta',
              room.riders.length < 2 || room.riders.some((p) => !p.ready),
            )
          : btn('ready', me?.ready ? tr('取消准备') : tr('我准备好了'), 'check-lg', 'cta')) +
        row(btn('menu', tr('离开房间'), 'arrow-left')),
      false,
    )
  }
  function join(create) {
    const newCode = create ? randomRoom() : $('partyKey').value.trim().toUpperCase()
    if (!validRoom(newCode)) return alertText(tr('请填写 6 位派对房间码'))
    reset()
    code = newCode
    const q = new URLSearchParams({
      code,
      create: create ? '1' : '0',
      track: String(kind),
      name: profile.name,
      paint: '0',
    })
    panel(
      'party',
      tr('正在连接'),
      partyNames[kind],
      note(tr('正在进入派对房间…')) + btn('menu', tr('取消'), 'x-lg'),
    )
    const socket = (ws = new WebSocket(root.replace(/^http/, 'ws') + '/party?' + q))
    function error(message) {
      if (socket !== ws) return
      home()
      menu()
      alertText(message)
    }
    timer = setTimeout(() => error(tr('连接超时，请稍后再试')), 12000)
    socket.onclose = () => error(tr('派对房间已关闭，可以重新加入。'))
    socket.onmessage = (e) => {
      if (socket !== ws) return
      const m = JSON.parse(e.data)
      clearTimeout(timer)
      if (m.type === 'error') return error(labels[m.error] || tr('连接失败'))
      if (m.type === 'hello') id = m.id
      if (m.type === 'room') {
        room = m
        kind = +m.track
        if (m.start) {
          if (!scene) begin(false, m)
          else if (resultShown) results()
        } else {
          if (scene) {
            closeScene()
            screen('home')
          }
          lobby()
        }
      }
      if (m.type === 'play' && scene) {
        match = m.state
        countdown = 0
        if (match.done && !resultShown) {
          draw(0)
          results()
        }
      }
    }
  }
  function begin(duo = false, online = null) {
    closeScene()
    two = duo
    seat = online ? online.riders.findIndex((p) => p.id === id) : 0
    names = botNames.map((n, i) =>
      online?.riders[i]
        ? safeName(online.riders[i].name)
        : !online && i === 0
          ? tr('一号')
          : duo && i === 1
            ? tr('二号')
            : n + tr(' · 电脑'),
    )
    match = makeParty(kind)
    scene = stadium(render(), kind)
    screen('playing')
    $('utility').hidden = true
    $('games8').hidden = false
    $('games8').classList.toggle('two', two)
    $('hints8').textContent = two
      ? tr('1P　WASD ＋ 空格　　2P　方向键 ＋ 回车')
      : tr('WASD / 方向键 移动　　 空格 ') + skillNames[kind] + tr('　　 Esc 退出')
    $('stop8').firstElementChild.className = ws ? 'i-x-lg' : 'i-pause-fill'
    for (const b of document.querySelectorAll('.fire8')) b.textContent = skillNames[kind]
    $('players8').innerHTML = names
      .map(
        (n, i) =>
          '<span style="--team:' +
          teamColor(i, kind) +
          '">' +
          (i === seat ? tr('我') : two && i === 1 ? '2P' : n.split(' ·')[0]) +
          ' <b id="points8' +
          i +
          '">0</b></span>',
      )
      .join('')
    countdown = online ? (online.start - online.now) / 1000 : 2.25
    readyTime = performance.now() + countdown * 1000
    lag = 0
    sent = -1
    last = 0
    sound.play('start')
    draw(0)
  }
  let prevGoal = 0,
    prevPoints = 0
  function draw(dt) {
    const s = match,
      p = s.players[seat]
    scene.draw(s, dt, seat)
    const status = $('partyTime')
    status.textContent = Math.ceil((s.end - s.tick) / 60) + tr(' 秒')
    $('gameTitle8').textContent =
      kind === 0
        ? tr('金鱼争夺战')
        : kind === 1
          ? tr('红 ') + s.score[0] + '　·　' + s.score[1] + tr(' 蓝')
          : tr('巨蟹 ') + s.boss.hp + ' / ' + s.boss.max
    for (const p of s.players) $('points8' + p.i).textContent = p.points
    const words =
      countdown > 0
        ? (s.kind === 1 ? (seat % 2 ? tr('蓝队向左　') : tr('红队向右　')) : '') + Math.ceil(countdown)
        : s.ball.goal
          ? tr('进球啦！')
          : s.tick < 32
            ? tr('出发！')
            : s.kind === 2 && s.boss.pulse >= 188 && s.boss.pulse < 231
              ? tr('躲开红圈！')
              : ''
    $('partyAlert').textContent = words
    $('partyAlert').hidden = !words
    const hints =
      kind === 2 && Math.hypot(p.x - s.boss.x, p.z - s.boss.z) > 7.6
        ? tr('靠近巨蟹')
        : p.stun
          ? tr('眩晕')
          : p.cool
            ? skillNames[kind] + ' ' + (p.cool / 60).toFixed(1)
            : skillNames[kind] + tr('就绪')
    $('skillStatus').textContent = hints
    if (prevPoints < p.points) sound.play(kind === 2 ? 'send' : 'fish', { chain: Math.max(1, p.points) })
    if (!prevGoal && s.ball.goal) sound.play('star')
    prevPoints = p.points
    prevGoal = s.ball.goal
  }
  function update(dt) {
    if (mode() !== 'playing') return
    if (ws) {
      const now = performance.now()
      if (match.tick === 0) countdown = Math.max(0, (readyTime - now) / 1000)
      if ((sent !== controllers[0] && now - last > 29) || now - last > 680) {
        sent = controllers[0]
        last = now
        send({ type: 'pad', mask: sent })
      }
    } else if (countdown > 0) countdown = Math.max(0, countdown - dt)
    else {
      lag += dt
      while (lag >= 1 / 60 && !match.done) {
        advanceParty(match, two ? controllers : [controllers[0]])
        lag -= 1 / 60
      }
    }
    draw(dt)
    if (match.done && !resultShown) results()
  }
  function results() {
    if (!match) return
    const v = verdict(match, seat)
    const title =
      kind === 2
        ? v === 'win'
          ? tr('灯塔保卫成功！')
          : tr('巨蟹逃走了')
        : v === 'draw'
          ? tr('平分秋色！')
          : kind === 1
            ? match.score[0] > match.score[1]
              ? tr('红队获胜！')
              : tr('蓝队获胜！')
            : v === 'win'
              ? tr('金鱼冠军！')
              : tr('争夺战结束')
    if (!resultShown) {
      resultShown = true
      reward(v === 'win' ? 'party' : 'partyPlayed', v === 'win' ? 6 : 2)
      sound.play('finish')
    }
    panel(
      'partyResult',
      title,
      partyNames[kind] + '　/　+' + (v === 'win' ? 6 : 2) + tr(' 贝壳'),
      (kind === 1
        ? note(tr('红队 ') + match.score[0] + '　·　' + match.score[1] + tr(' 蓝队'))
        : kind === 2
          ? note(tr('合力击中巨蟹 {n} 次', { n: match.boss.max - match.boss.hp }))
          : '') +
        '<div class="cupList">' +
        [...match.players]
          .sort((a, b) => b.points - a.points)
          .map(
            (p) =>
              '<div class="cupRow' +
              (p.i === seat ? ' me' : '') +
              '"><em style="color:' +
              teamColor(p.i, kind) +
              '">' +
              icon('bicycle') +
              '</em><span>' +
              names[p.i] +
              '</span><strong>' +
              tr(['{n} 分', '{n} 球', '{n} 次'][kind], { n: p.points }) +
              '</strong></div>',
          )
          .join('') +
        '</div>' +
        (ws
          ? room.host === id
            ? btn('reset', tr('回到房间'), 'arrow-repeat', 'cta')
            : note(tr('等待房主开启下一局。'))
          : btn(two ? 'two' : 'solo', tr('再来一局'), 'arrow-repeat', 'cta')) +
        row(btn('back', tr('其他派对'), 'controller'), exit()),
      false,
    )
  }
  function clear() {
    controllers = [0, 0]
    document.querySelectorAll('.stick8 b').forEach((o) => (o.style.translate = '0 0'))
  }
  function stop() {
    clear()
    if (mode() === 'partyHelp') return menu()
    if (mode() === 'partyPause') {
      screen('playing')
      $('utility').hidden = true
      return
    }
    if (mode() !== 'playing') return home()
    if (ws) return home()
    panel(
      'partyPause',
      tr('暂停派对'),
      partyNames[kind],
      note(partyRules[kind]) +
        btn('resume', tr('继续'), 'play-fill', 'cta') +
        row(btn('back', tr('其他派对'), 'controller'), exit()),
    )
  }
  function key(code, down) {
    if (code === 'Escape' || code === 'KeyP') {
      if (down) stop()
      return
    }
    for (let j = 0; j < 2; j++) {
      const bit = binds[j].indexOf(code)
      if (bit < 0) continue
      const i = two ? j : 0
      if (down) controllers[i] |= 1 << bit
      else controllers[i] &= ~(1 << bit)
    }
  }
  function choose(a) {
    if (a.startsWith('kind')) {
      kind = +a[4]
      return menu(code)
    }
    if (a === 'menu') return menu()
    if (a === 'help') return help()
    if (a === 'back') {
      home()
      return menu()
    }
    if (a === 'join' || a === 'host') return join(a === 'host')
    if (a === 'solo' || a === 'two') return begin(a === 'two')
    if (a === 'copy') return copy(homeUrl + '#party=' + code)
    if (['ready', 'go', 'reset'].includes(a)) return send({ type: a })
    if (a === 'resume') return stop()
  }
  for (const [i, o] of document.querySelectorAll('.stick8').entries()) {
    const knob = o.firstElementChild
    function aim(e) {
      if (!o.hasPointerCapture(e.pointerId)) return
      const rect = o.getBoundingClientRect()
      const x = (e.clientX - rect.x) / rect.width - 0.5,
        z = (e.clientY - rect.y) / rect.height - 0.5
      const norm = Math.hypot(x, z) || 0.01,
        m = Math.min(1, 0.34 / norm) * rect.width
      const dir = (v, bit) => (Math.abs(v) / norm > 0.365 ? (v > 0 ? bit * 2 : bit) : 0)
      controllers[i] = (controllers[i] & 16) | (norm > 0.074 ? dir(x, 1) | dir(z, 4) : 0)
      knob.style.translate = x * m + 'px ' + z * m + 'px'
    }
    o.onpointerdown = (e) => {
      e.preventDefault()
      o.setPointerCapture(e.pointerId)
      aim(e)
    }
    o.onpointermove = aim
    o.onlostpointercapture = () => {
      knob.style.translate = '0 0'
      controllers[i] &= 16
    }
  }
  for (const [i, b] of document.querySelectorAll('.fire8').entries()) {
    b.onpointerdown = (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      controllers[i] |= 16
    }
    b.onlostpointercapture = () => (controllers[i] &= 15)
  }
  $('stop8').onclick = stop
  return {
    menu,
    choose,
    update,
    clear,
    key,
    stop,
    reset,
    blur() {
      clear()
      if (!ws && mode() === 'playing') stop()
    },
    invite(q) {
      if (!validRoom(q.get('party'))) return false
      menu(q.get('party'))
      return true
    },
    get active() {
      return !!scene
    },
    get scene() {
      return scene
    },
    get state() {
      return match
    },
  }
}
