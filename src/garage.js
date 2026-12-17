import { tr } from './i18n.js'
import { fleet, equip, purchase, nextRoute, canRun, settle, vehicleOf } from './fleet.js'
import { newRally, tick, steer, action, driveTick } from './rally.js'
import { skyway } from './skyway.js'
import { harbor as wallet, storeHarbor } from './port.js'

const $ = (id) => document.getElementById(id)
const icon = (i) => '<i class="i-' + i + '" aria-hidden="true"></i>'
const icons = ['bicycle', 'speedometer2', 'car-front-fill', 'airplane-fill', 'rocket-takeoff-fill']
const names = () => [tr('自行车'), tr('摩托车'), tr('汽车'), tr('飞机'), tr('火箭')]
const models = () => [tr('海风单车'), tr('赤焰摩托'), tr('薄荷跑车'), tr('云雀号'), tr('星梭号')]
const skills = () => [tr('跳跃'), tr('疾驰'), tr('护盾'), tr('抬升'), tr('磁吸')]
const hints = () => [
  tr('跳过路障，沿木桥收集金环。'),
  tr('疾驰时能撞开路障，穿越峡谷。'),
  tr('开启护盾，在城市弯道保护车身。'),
  tr('按住抬升，松开下降，穿过高低金环。'),
  tr('控制高度，开启磁吸收集整排金环。'),
]
const titles = () => [
  tr('灯塔码头'),
  tr('松林栈桥'),
  tr('日光航道'),
  tr('红岩谷'),
  tr('落日沙丘'),
  tr('峡谷快线'),
  tr('彩虹大道'),
  tr('滨海车站'),
  tr('霓虹街区'),
  tr('浮云港'),
  tr('气球巡游'),
  tr('天际航线'),
  tr('月光引力'),
  tr('小行星带'),
  tr('星环之旅'),
]
const num = (n) => ('0' + n).slice(-2)
const label = (n) => tr('{n} 贝壳', { n })
const time = (ticks) => (ticks / 120).toFixed(2) + ' s'
const stars = (n) =>
  '<span class="vStars">' +
  [1, 2, 3].map((i) => '<i class="i-star-fill ' + (i <= n ? 'lit' : '') + '"></i>').join('') +
  '</span>'
const coin = '<i class="seashell" aria-hidden="true"></i>'
const btn = (k, t, cls = '', off = false) =>
  '<button class="' +
  cls +
  '" data-v="' +
  k +
  '"' +
  (off ? ' disabled' : '') +
  '>' +
  t +
  '</button>'
const modeTouch = () => document.body.classList.contains('touch')
const dirKey = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }
const upKey = ['ArrowUp', 'KeyW', 'Space']
const extraKey = ['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyE']
export function motorClub({ render, screen, sound, home, tint, calm, explore, poster }) {
  const root = $('fleet9')
  let scene = null,
    run = null,
    selected = 0,
    route = 0,
    lag = 0,
    receipt = null,
    wait = 0,
    paused = false,
    pop = 0,
    drag = null,
    rect
  const held = new Set()
  const bind = () => {
    const target = $('vSpin')
    if (target) rect = target.getBoundingClientRect()
  }
  addEventListener('resize', bind)
  function save() {
    storeHarbor()
  }
  function reset() {
    scene?.dispose()
    scene = null
    run = null
    receipt = null
    held.clear()
    paused = false
    root.hidden = true
    root.replaceChildren()
    drag = null
  }
  function open(id = wallet.fleet.selected, celebrate = false) {
    if (!scene) scene = skyway(render(), tint(), calm())
    screen('fleet')
    $('utility').hidden = true
    root.hidden = false
    root.className = 'showroom'
    run = null
    held.clear()
    paused = false
    receipt = null
    preview(id, celebrate)
  }
  function preview(id, celebrate = false) {
    selected = id
    route = nextRoute(wallet, id)
    scene.set(id)
    const data = wallet.fleet,
      owned = data.owned >= id
    const cost = fleet[id].price
    const price = owned ? tr('已拥有') : label(cost)
    const canBuy = id === data.owned + 1 && wallet.shells >= cost
    const all = names()
    const tabs = all
      .map(
        (name, i) =>
          '<button class="vTab" data-v="pick' +
          i +
          '" aria-pressed="' +
          (i === id) +
          '" style="--accent9:' +
          fleet[i].color +
          '">' +
          icon(icons[i]) +
          '<b>' +
          name +
          '</b><em>' +
          (i <= data.owned ? icon('check-lg') : icon('lock-fill')) +
          '</em></button>',
      )
      .join('')
    const walletUI =
      '<div class="vWallet">' +
      coin +
      '<strong>' +
      wallet.shells +
      '</strong><span>' +
      tr('贝壳') +
      '</span></div>'
    const title =
      '<div class="vHeading"><button class="vBack" data-v="back" aria-label="' +
      tr('主菜单') +
      '">' +
      icon('arrow-left') +
      '</button><div><small>PICO MOTOR CLUB</small><b>' +
      tr('载具车库') +
      '</b></div></div>'
    let content = ''
    if (owned) {
      content =
        '<div class="vRoutes">' +
        [0, 1, 2]
          .map((j) => {
            const k = id * 3 + j,
              best = data.best[k],
              unlocked = canRun(wallet, k)
            return btn(
              'track' + k,
              '<span>' +
                num(k + 1) +
                '</span><strong>' +
                titles()[k] +
                '</strong>' +
                (best
                  ? stars(best.stars)
                  : unlocked
                    ? '<em>' + coin + ' +' + (fleet[id].pay + fleet[id].bonus) + '</em>'
                    : icon('lock-fill')),
              'vTrack' + (route === k ? ' chosen' : ''),
              !unlocked,
            )
          })
          .join('') +
        '</div><div id="vObjective"></div>' +
        btn('go', icon('flag-fill') + tr('开始闯关'), 'vPrimary') +
        btn('roam', icon('compass-fill') + tr('自由探索'), 'vAlt')
    } else {
      const need = Math.max(0, cost - wallet.shells)
      const info =
        id > data.owned + 1
          ? tr('先购买{v}', { v: all[id - 1] })
          : need
            ? tr('还差 {n} 贝壳', { n: need })
            : tr('可购买')
      content =
        '<div class="vCost"><strong>' +
        coin +
        cost +
        '</strong><b>' +
        info +
        '</b><div><i style="width:' +
        Math.min(100, (wallet.shells / cost) * 100) +
        '%"></i></div></div>' +
        (canBuy
          ? btn('buy', icon('unlock-fill') + tr('购买并装备'), 'vPrimary')
          : btn('earn', icon('flag-fill') + tr('闯关赚贝壳'), 'vPrimary')) +
        btn('try', icon('play-fill') + tr('免费试驾'), 'vAlt')
    }
    root.style.setProperty('--accent9', fleet[id].color)
    root.innerHTML =
      '<header>' +
      title +
      walletUI +
      '</header><div id="vSpin"><span>' +
      icon('arrow-left-right') +
      tr('拖动旋转') +
      '</span></div>' +
      '<section class="vPaper' +
      (celebrate ? ' unlocked' : '') +
      '"><div class="vKicker"><span>NO. ' +
      num(id + 1) +
      ' / 05</span><b>' +
      icon(owned ? 'check-circle-fill' : 'lock-fill') +
      price +
      '</b></div>' +
      '<h2>' +
      models()[id] +
      '</h2><div class="vSkill">' +
      icon('lightning-charge-fill') +
      hints()[id] +
      '</div>' +
      content +
      '</section>' +
      '<nav class="vTabs">' +
      tabs +
      '</nav>'
    if (owned) selectRoute(route)
    bind()
    if (celebrate) {
      sound.play('finish')
      flash(tr('已解锁') + ' · ' + models()[id])
    }
    scene.draw(0, null, rect)
  }

  function selectRoute(k) {
    if (!canRun(wallet, k) || vehicleOf(k) !== selected) return
    route = k
    for (const el of root.querySelectorAll('.vTrack')) {
      const chosen = el.dataset.v === 'track' + k
      el.classList.toggle('chosen', chosen)
      el.setAttribute('aria-pressed', chosen)
    }
    const g = newRally(k),
      best = wallet.fleet.best[k]
    $('vObjective').innerHTML =
      icon('flag-fill') +
      tr('收集 {n} 个金环', { n: g.goal }) +
      (best
        ? ' · ' + tr('最佳 ') + time(best.ticks)
        : ' · ' + tr('首次通关') + ' +' + fleet[selected].bonus)
  }
  function start(id, trial = false) {
    if (!trial && (!canRun(wallet, id) || !equip(wallet, vehicleOf(id)))) return
    if (!trial) save()
    run = newRally(id, trial)
    route = id
    selected = run.type
    receipt = null
    held.clear()
    paused = false
    wait = 1.55
    lag = 0
    pop = 0
    screen('rally')
    $('utility').hidden = true
    root.className = 'inRally'
    root.style.setProperty('--accent9', fleet[selected].color)
    scene.set(selected, run)
    const air = selected >= 3,
      skill = skills()[selected]
    const name = (trial ? tr('免费试驾') : num(route + 1)) + ' · ' + titles()[route]
    const pad = (key, body, label) =>
      '<button data-pad="' + key + '" aria-label="' + label + '">' + body + '</button>'
    const prompt = modeTouch() ? tr('左右换道') : tr('← → 换道')
    const info = air ? tr('按住升高，松开下降') : skill
    const actions =
      (modeTouch() ? '' : '　Space · ') +
      info +
      (selected === 4 ? '　' + (modeTouch() ? '' : 'X · ') + skill : '')
    root.innerHTML =
      '<header><div class="vBoard"><b>' +
      name +
      '</b><div class="vLine"><i id="vBar"></i></div><span><i class="vCircle"></i><strong id="vCount"></strong><em id="vLives"></em></span></div>' +
      '<div class="vSpeed"><b id="vSpeed"></b> km/h</div><button class="vBack" data-v="pause" aria-label="' +
      tr('暂停') +
      '">' +
      icon('pause-fill') +
      '</button></header>' +
      '<div id="vSign" role="status"></div><div id="vCheer" role="status" hidden></div>' +
      '<div class="vAdvice">' +
      prompt +
      '　' +
      actions +
      '</div>' +
      '<div class="vLeft">' +
      pad('left', icon('arrow-left'), tr('向左')) +
      pad('right', icon('arrow-right'), tr('向右')) +
      '</div>' +
      '<div class="vRight">' +
      (selected === 4
        ? pad('power', icon('lightning-charge-fill') + '<small>' + skill + '</small>', skill)
        : '') +
      pad(
        'act',
        icon(air || !selected ? 'arrow-up' : 'lightning-charge-fill') +
          '<small>' +
          (air ? tr('抬升') : skill) +
          '</small>',
        info,
      ) +
      '</div>'
    document.activeElement?.blur()
    sound.play('start')
    scene.draw(0, run)
    hud()
  }
  function flash(t) {
    let el = $('vCheer')
    if (!el) {
      el = document.createElement('div')
      el.id = 'vCheer'
      el.setAttribute('role', 'status')
      root.append(el)
    }
    el.textContent = t
    el.hidden = false
    pop = run ? 0.85 : 1.7
  }
  function hud() {
    const g = run
    $('vBar').style.transform = 'scaleX(' + Math.min(1, g.x / g.finish) + ')'
    $('vCount').textContent =
      g.rings >= g.goal ? '✓ ' + g.rings + ' / ' + g.count : g.rings + ' / ' + g.goal
    const hearts = g.trial ? 0 : Math.max(0, 3 - g.hits)
    if ($('vLives').dataset.hp !== String(hearts)) {
      $('vLives').dataset.hp = hearts
      $('vLives').innerHTML = icon('heart-fill').repeat(hearts)
    }
    $('vSpeed').textContent = Math.round(g.speed * 3.6)
    const skillEl = root.querySelector(selected === 4 ? '[data-pad="power"]' : '[data-pad="act"]')
    if (selected !== 3) skillEl.style.setProperty('--ready', g.charge * 100 + '%')
    skillEl.classList.toggle('vActive', g.skill > 0)
    const sign = $('vSign')
    sign.hidden = wait <= 0
    if (wait > 0) sign.textContent = tr('收集 {n} 个金环', { n: g.goal })
    root.classList.toggle('bump', g.stun > 0.83)
    root.classList.toggle('nitro', g.boost > 0.12)
  }
  function effect(name) {
    if (name === 'ring') {
      sound.play('fish', { chain: run.combo })
      if (run.rings === run.goal) flash(tr('目标达成'))
      else if (run.combo % 4 === 0) flash(tr('连击加速') + ' × ' + run.combo)
    } else if (name === 'ouch') {
      sound.play('hurt')
      flash(tr('碰撞减速'))
    } else if (name === 'save') {
      sound.play('hit')
      flash(tr('成功避险'))
    }
  }
  function overlay(title, body, buttons) {
    const panel = document.createElement('div')
    panel.className = 'vShade'
    panel.innerHTML =
      '<section class="vPaper" role="dialog" aria-modal="true" aria-labelledby="vHead"><small> PICO　/　' +
      num(route + 1) +
      '　' +
      titles()[route] +
      '</small><h2 id="vHead">' +
      title +
      '</h2>' +
      body +
      buttons +
      '</section>'
    for (const e of root.querySelectorAll('button')) e.disabled = true
    root.append(panel)
    panel.querySelector('button').focus({ preventScroll: true })
  }
  function leaveDialog() {
    root.querySelector('.vShade')?.remove()
    for (const e of root.querySelectorAll('button')) e.disabled = false
  }
  function pause() {
    if (!run || run.phase !== 'run') return
    held.clear()
    paused = !paused
    if (paused)
      overlay(
        tr('暂停'),
        '<p>' + hints()[selected] + '</p>',
        btn('pause', icon('play-fill') + tr('继续'), 'vPrimary') +
          btn('retry', tr('重玩本关'), 'vAlt') +
          btn('shop', tr('返回车库'), 'vAlt'),
      )
    else {
      leaveDialog()
      wait = Math.max(0.48, wait)
    }
  }

  function results() {
    receipt = settle(wallet, run)
    const won = !!receipt
    if (won) save()
    held.clear()
    sound.play(won ? 'finish' : run.trial ? 'bell' : 'loss')
    const r = receipt
    const summary =
      '<div class="vSummary"><b><i class="vCircle"></i>' +
      run.rings +
      ' / ' +
      run.count +
      '</b><span>' +
      time(run.ticks) +
      '</span></div>'
    const got = won
      ? stars(r.stars) +
        '<div class="vGain">' +
        coin +
        '+' +
        r.pay +
        '</div><p>' +
        tr('通关') +
        ' +' +
        fleet[selected].pay +
        '　' +
        tr('首通') +
        ' +' +
        r.first +
        '　' +
        tr('星级') +
        ' +' +
        r.extra +
        '</p><p>' +
        tr('余额') +
        ' ' +
        label(wallet.shells) +
        '</p>'
      : '<p>' +
        (run.trial
          ? tr('试驾可体验操作，正式闯关可赚贝壳。')
          : run.hits >= 3
            ? tr('躲开路障，保护三颗心。')
            : tr('收集 {n} 个金环', { n: run.goal })) +
        '</p>'
    const offer = wallet.fleet.owned + 1
    const next = won && canRun(wallet, route + 1)
    let ctas =
      won && offer < fleet.length && wallet.shells >= fleet[offer].price
        ? btn('offer', icon('unlock-fill') + tr('查看') + ' · ' + names()[offer], 'vPrimary')
        : ''
    if (next) ctas += btn('next', icon('arrow-right') + tr('下一关'), ctas ? 'vAlt' : 'vPrimary')
    if (!ctas || !next)
      ctas += btn('retry', icon('arrow-repeat') + tr('再来一次'), ctas ? 'vAlt' : 'vPrimary')
    if (won) ctas += btn('poster', icon('share-fill') + tr('分享战绩图'), 'vAlt')
    ctas += btn('shop', icon('speedometer2') + tr('返回车库'), 'vAlt')
    overlay(
      won
        ? r.complete
          ? tr('全线通关！')
          : tr('成功抵达！')
        : run.trial
          ? tr('试驾结束')
          : tr('再试一次'),
      summary + got,
      ctas,
    )
  }
  function click(k) {
    if (!scene) return
    sound.unlock()
    sound.play('click')
    if (k === 'back') return home()
    if (k === 'shop') return open(selected)
    if (k === 'pause') return pause()
    if (run) {
      if (k === 'poster' && receipt)
        return poster({
          rally: {
            id: route,
            model: models()[selected],
            title: titles()[route],
            stars: receipt.stars,
            rings: run.rings,
            count: run.count,
            ticks: run.ticks,
            pay: receipt.pay,
          },
        })
      if (k === 'retry') return start(route, run.trial)
      if (k === 'next' && receipt) return start(route + 1)
      if (k === 'offer' && receipt && wallet.fleet.owned + 1 < fleet.length)
        return open(wallet.fleet.owned + 1)
      return
    }
    if (/^pick[0-4]$/.test(k)) return preview(+k.slice(4))
    if (k.startsWith('track')) return selectRoute(+k.slice(5))
    if (k === 'go') return start(route)
    if (k === 'try') return start(selected * 3, true)
    if (k === 'earn') return start(nextRoute(wallet, wallet.fleet.owned))
    if (k === 'buy' && purchase(wallet, selected)) {
      save()
      return preview(selected, true)
    }
    if (k === 'roam' && equip(wallet, selected)) {
      save()
      reset()
      explore()
    }
  }
  function command(k, down, source) {
    if (!down) {
      held.delete(source)
      return
    }
    if (!run || paused || run.phase !== 'run') return
    if (k === 'left' || k === 'right') return steer(run, k === 'left' ? -1 : 1)
    if (k === 'act' && selected >= 3) {
      held.add(source)
      return
    }
    if (wait > 0) return
    if (action(run)) sound.play(selected === 0 ? 'jump' : 'dash')
  }
  function key(code, down) {
    if (!scene) return false
    if (code === 'Escape' || code === 'KeyP') {
      if (down) {
        if (!run) home()
        else if (run.phase === 'run') pause()
        else open(selected)
      }
      return true
    }
    if (!run) {
      if (dirKey[code] && down) preview((selected + dirKey[code] + 5) % 5)
      else if (down && ['Enter', 'Space'].includes(code) && !root.contains(document.activeElement))
        root.querySelector('.vPrimary')?.click()
      else return false
      return true
    }
    if (paused || run.phase !== 'run') return false
    const k =
      dirKey[code] === 1
        ? 'right'
        : dirKey[code] === -1
          ? 'left'
          : upKey.includes(code)
            ? 'act'
            : extraKey.includes(code)
              ? 'power'
              : ''
    if (!k) return false
    command(k, down, code)
    return true
  }
  root.addEventListener('click', (e) => {
    const k = e.target.closest('button')?.dataset.v
    if (k) click(k)
  })
  root.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-pad],#vSpin')
    if (!el || el.disabled) return
    sound.unlock()
    el.setPointerCapture(e.pointerId)
    if (el.id === 'vSpin') drag = { x: e.clientX, id: e.pointerId }
    else command(el.dataset.pad, true, e.pointerId)
  })
  root.addEventListener('pointermove', (e) => {
    if (drag?.id === e.pointerId && !run) {
      scene.turn((e.clientX - drag.x) * 0.012)
      drag.x = e.clientX
    }
  })
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    root.addEventListener(ev, (e) => {
      if (drag?.id === e.pointerId) drag = null
      held.delete(e.pointerId)
    })
  function draw(dt) {
    if (!scene) return
    if (pop > 0 && (pop -= dt) <= 0 && $('vCheer')) $('vCheer').hidden = true
    if (run && run.phase === 'run' && !paused) {
      if (wait > 0) wait -= dt
      else {
        lag += dt
        while (lag >= tick && run.phase === 'run') {
          driveTick(run, held.size > 0, effect)
          lag -= tick
        }
      }
      hud()
      if (run.phase !== 'run') results()
    }
    scene.draw(run && (paused || run.phase !== 'run') ? 0 : dt, run, rect)
  }
  return {
    draw,
    open,
    key,
    reset,
    blur() {
      held.clear()
      drag = null
      if (!paused) pause()
    },
    get active() {
      return !!scene
    },
    get playing() {
      return !!run && !paused && run.phase === 'run'
    },
    get game() {
      return run
    },
    invite(params) {
      if (params.get('garage') !== '1') return false
      open()
      return true
    },
  }
}
