import { tr } from './i18n.js'
import {
  blocks,
  scenery,
  themeColor,
  motifs,
  workshopCode,
  partList,
  safeCourse,
  workshop,
  courseName,
} from './voyage.js'
import { command, row, icon, note, read, write } from './postoffice.js'
import { api, profile, persist, ready, problem, safeName, homeUrl } from './league.js'
import { copy, alertText } from './menus.js'
import { valid, verify, formatTime } from './replay.js'
const slot = 'pelican.studio.v5'
const $ = (s) => document.getElementById(s)
const btn = (id, ...rest) => command('st-' + id, ...rest)
const title = (o) => courseName(o.code, o.tag)
const token = (id) => typeof id === 'string' && /^[a-f0-9]{16}$/.test(id)
const presets = [
  { code: '0ajcgb', tag: 0 },
  { code: '2jichjgh', tag: 3 },
  { code: '5ijdcfjbc', tag: 6 },
]
const strip = (code, pick = -1, edit = false) =>
  '<div class="strip" style="--theme:' +
  themeColor[+code[0]] +
  '">' +
  partList(code)
    .map((v, i) => {
      const b = blocks[v]
      return edit
        ? btn(
            'pick' + i,
            '<small>' + (i + 1) + '</small>' + b[1],
            b[2],
            pick === i ? 'seg current' : 'seg',
          )
        : '<span title="' + b[1] + '">' + icon(b[2]) + '</span>'
    })
    .join('') +
  '</div>'
export function workshopUI({ panel, start, game, paint, host }) {
  const saved = read(slot, {})
  let index = 0,
    deck = Array.from({ length: 3 }, (_, i) =>
      safeCourse(saved?.[i]?.code) && Number.isInteger(saved[i].tag) && motifs[saved[i].tag]
        ? saved[i]
        : { ...presets[i] },
    )
  let sel = 0,
    changes = [],
    open = null,
    tab = 'new',
    request = 0
  const active = () => deck[index]
  const edit = (next, at) => {
    const old = active()
    changes.push({ ...old, sel })
    if (changes.length > 40) changes.shift()
    deck[index] = next
    sel = at
    save()
    editor()
  }
  const save = () => {
    if (!write(slot, deck)) alertText(tr('本机存储不可用，请复制赛道链接保存'))
  }
  function editor() {
    const m = active(),
      parts = partList(m.code),
      n = parts.length
    sel = Math.min(Math.max(sel, 0), n - 1)
    panel(
      'studio',
      tr('创作工坊'),
      'TRACK STUDIO',
      '<div class="studioHead"><div class="tabStrip">' +
        deck
          .map((_, i) => btn('slot' + i, tr('草稿 ') + (i + 1), '', index === i ? 'chosen' : ''))
          .join('') +
        '</div>' +
        btn('browse', tr('社区赛道'), 'globe2', 'soft') +
        '</div>' +
        '<div class="draftName"><button data-a="st-scene" style="--theme:' +
        themeColor[+m.code[0]] +
        '">' +
        icon('arrow-repeat') +
        scenery[+m.code[0]] +
        '</button>' +
        btn('tag', motifs[m.tag], 'pencil-fill', 'soft') +
        '<span>' +
        n +
        tr(' / 12 段') +
        '</span></div>' +
        strip(m.code, sel, true) +
        '<div class="editActions">' +
        btn('left', tr('左移'), 'arrow-left', 'soft', sel === 0) +
        btn('right', tr('右移'), 'arrow-right', 'soft', sel >= n - 1) +
        btn('minus', tr('删除'), 'trash3-fill', 'soft', n <= 4) +
        btn('undo', tr('撤销'), 'arrow-counterclockwise', 'soft', !changes.length) +
        '</div>' +
        note(tr('点上方赛段选中位置，再点下方图块插入新赛段。点场景名可换岛。')) +
        '<div class="blocks">' +
        blocks.map((b, i) => btn('add' + i, b[1], b[2], 'block', n >= 12)).join('') +
        '</div>' +
        '<div class="studioBar">' +
        btn('link', tr('复制链接'), 'link-45deg') +
        btn('lobby', tr('多人赛'), 'people-fill') +
        btn('ride', tr('试骑'), 'play-fill', 'small accent') +
        '</div>',
    )
  }
  const item = (o, local) =>
    '<button data-a="st-' +
    (local ? 'preset' + o.idx : 'view' + o.id) +
    '" class="workRow"><span class="courseFlag" style="--theme:' +
    themeColor[+o.code[0]] +
    '">' +
    icon('flag-fill') +
    '</span><span><b>' +
    title(o) +
    '</b><small>' +
    (local ? tr('官方练习赛') : safeName(o.name) + ' · ' + tr('{n} 位骑手', { n: o.competitors })) +
    '　' +
    (o.code.length - 1) +
    tr(' 段') +
    '</small></span>' +
    icon('chevron-right') +
    '</button>'
  async function browse(order = tab) {
    tab = order
    const ticket = ++request
    panel(
      'gallery',
      tr('社区赛道'),
      'PICO COMMUNITY',
      '<div class="tabStrip">' +
        ['new', 'top', 'by', 'staff']
          .map((t, i) =>
            btn(
              'sort' + i,
              [tr('最新'), tr('热门'), tr('我的'), tr('精选')][i],
              '',
              t === tab ? 'chosen' : '',
            ),
          )
          .join('') +
        '</div>' +
        '<div class="works" id="works">' +
        note(tr('正在查看作品…')) +
        '</div>' +
        row(btn('edit', tr('返回工坊'), 'pencil-square'), btn('browse', tr('刷新'), 'arrow-repeat')),
    )
    const list = $('works')
    if (order === 'staff') {
      list.innerHTML = presets.map((m, idx) => item({ ...m, idx }, true)).join('')
      return
    }
    try {
      await ready
      const feed = await api('courses?' + (order === 'by' ? 'by=' + profile.id : 'order=' + order))
      if (ticket !== request || !list.isConnected) return
      list.innerHTML =
        feed.entries
          .filter((o) => safeCourse(o.code) && token(o.id))
          .map((o) => item(o, false))
          .join('') ||
        '<div class="blank">' +
          icon('pencil-square') +
          '<strong>' +
          tr('这里还没有作品') +
          '</strong><span>' +
          tr('通关自己的草稿后，可以在这里发布。') +
          '</span>' +
          btn('sort3', tr('先试试精选赛道'), 'flag-fill', 'soft') +
          '</div>'
    } catch (e) {
      if (list.isConnected)
        list.innerHTML = note(problem(e)) + btn('sort3', tr('离线精选'), 'flag-fill', 'soft')
    }
  }
  function display(o) {
    open = o
    const board = o.fastest?.length
      ? '<div class="laplist">' +
        o.fastest
          .map(
            (l, i) =>
              '<div><strong>#' +
              (i + 1) +
              '</strong><span>' +
              safeName(l.name) +
              '</span><b>' +
              formatTime(l.ticks) +
              '</b></div>',
          )
          .join('') +
        '</div>'
      : ''
    panel(
      'blueprint',
      title(o),
      'COURSE　/　' + (o.code.length - 1) + tr(' 段'),
      strip(o.code) +
        note(
          o.id
            ? tr('作者 · ') + safeName(o.name) + tr('　最快用时榜')
            : tr('可试骑、邀请好友，或复制到本地修改。'),
        ) +
        board +
        btn('play', tr('挑战赛道'), 'play-fill', 'cta') +
        row(
          ...(o.run ? [btn('ghost', tr('追最快'), 'wind')] : []),
          btn('lobbyOpen', tr('多人赛'), 'people-fill'),
          btn('copyOpen', tr('分享'), 'share-fill'),
        ) +
        row(
          btn('browse', tr('社区'), 'globe2'),
          btn('import', tr('另存'), 'pencil-square'),
          ...(o.creator === profile.id ? [btn('remove', tr('撤下'), 'trash3-fill')] : []),
        ),
    )
  }
  async function view(id) {
    if (!token(id)) return
    const ticket = ++request
    panel('blueprint', tr('社区赛道'), 'COURSE', note(tr('读取赛道中…')))
    const head = $('heading')
    try {
      const o = await api('courses?id=' + id)
      if (!head.isConnected || ticket !== request) return
      if (
        !safeCourse(o.code) ||
        o.id !== id ||
        !motifs[o.tag] ||
        (o.run && (o.run.track !== 'studio-' + o.code || !verify(o.run)))
      )
        throw Error('route')
      display(o)
    } catch (e) {
      if (head.isConnected) {
        alertText(problem(e))
        browse()
      }
    }
  }
  function run(o, ghost) {
    const adventure = workshop(o.code)
    const opponent =
      ghost && o.run ? { run: o.run, name: safeName(o.fastest[0].name), track: o.run.track } : null
    start(adventure.theme, {
      open: true,
      adventure,
      course: { code: o.code, tag: o.tag, id: o.id || '', external: o === open },
      opponent,
    })
  }
  const share = (o) =>
    copy(homeUrl + (o.id ? '#course=' + o.id : '#build=' + o.code + '&title=' + o.tag))
  function result(g) {
    const o = g.options.course,
      win = g.phase === 'win',
      ranked = win && !g.unranked && valid(g.trace)
    const prize = ranked
      ? g.shared
        ? note(tr('已公开 · ') + (g.shared.improved ? tr('新纪录') : tr('已保留个人最佳'))) +
          row(
            btn('posted', tr('查看成绩'), 'trophy-fill'),
            btn('sharePosted', tr('分享作品'), 'share-fill'),
          )
        : g.sharing
          ? note(tr('正在验证通关回放…'))
          : btn(
              'publish',
              o.id ? tr('提交本关用时') : tr('发布到社区'),
              'cloud-arrow-up-fill',
              'publish',
            ) + note(tr('将公开作品、骑手昵称、配色和通关回放。'))
      : note(win ? tr('本次为练习。完整试骑后才能发布。') : tr('跟着鱼群起跳，长按滑翔。'))
    const diff = g.duel ? g.ticks - g.duel.run.frames : 0
    panel(
      'workEnd',
      !win
        ? tr('再试一次')
        : g.duel
          ? diff < 0
            ? tr('超越纪录！')
            : diff === 0
              ? tr('同时抵达！')
              : tr('挑战完成！')
          : tr('试骑完成！'),
      title(o),
      '<div class="career"><strong>' +
        icon('flag-fill') +
        formatTime(g.ticks) +
        '</strong><span>' +
        tr('{n} 分', { n: g.points }) +
        '</span><span>' +
        tr('{n} 次空翻', { n: g.tricks }) +
        '</span></div>' +
        (g.duel && win
          ? note(tr('与最快回放相差 ') + (Math.abs(diff) / 120).toFixed(2) + tr(' 秒'))
          : '') +
        prize +
        row(
          command('again', tr('重玩'), 'arrow-repeat'),
          o.external
            ? btn('return', tr('赛道详情'), 'flag-fill')
            : btn('edit', tr('编辑'), 'pencil-square'),
          command('home', tr('主菜单'), 'house-fill'),
        ),
      false,
    )
  }
  async function publish() {
    const g = game(),
      o = g?.options.course
    if (!o || g.sharing || g.phase !== 'win' || g.unranked || !valid(g.trace)) return
    if (!(await ready) || !persist()) throw Error('guest')
    if (game() !== g || g.sharing || g.shared) return
    g.sharing = true
    result(g)
    try {
      const r = await api(
        'course',
        {
          id: o.id,
          code: o.code,
          tag: o.tag,
          op: o.id ? 'lap' : 'make',
          name: profile.name,
          paint: paint(),
          run: g.trace,
        },
        20000,
      )
      g.shared = r
      profile.posted = true
      persist()
    } finally {
      g.sharing = false
      if (game() === g && $('card').dataset.screen === 'workEnd') result(g)
    }
  }
  async function choose(k) {
    try {
      const m = active(),
        p = partList(m.code),
        moved = (n) => {
          ;[p[sel], p[n]] = [p[n], p[sel]]
          edit({ ...m, code: workshopCode(+m.code[0], p) }, n)
        }
      if (k.startsWith('slot')) {
        index = +k.slice(4)
        sel = 0
        changes = []
        return editor()
      }
      if (k.startsWith('pick')) {
        sel = +k.slice(4)
        return editor()
      }
      if (k.startsWith('add') && p.length < 12) {
        p.splice(sel + 1, 0, +k.slice(3))
        return edit({ ...m, code: workshopCode(+m.code[0], p) }, sel + 1)
      }
      if (k.startsWith('sort')) return browse(['new', 'top', 'by', 'staff'][+k.slice(4)])
      if (k.startsWith('view')) return view(k.slice(4))
      if (k.startsWith('preset')) return display(presets[+k.slice(6)])
      switch (k) {
        case 'scene':
          return edit({ ...m, code: workshopCode((+m.code[0] + 1) % 6, p) }, sel)
        case 'tag':
          return edit({ ...m, tag: (m.tag + 1) % motifs.length }, sel)
        case 'left':
          if (sel > 0) moved(sel - 1)
          return
        case 'right':
          if (sel < p.length - 1) moved(sel + 1)
          return
        case 'undo':
          if (changes.length) {
            const { sel: s, code, tag } = changes.pop()
            sel = s
            deck[index] = { code, tag }
            save()
            editor()
          }
          return
        case 'minus':
          if (p.length > 4) {
            p.splice(sel, 1)
            edit({ ...m, code: workshopCode(+m.code[0], p) }, Math.max(0, sel - 1))
          }
          return
        case 'edit':
          return editor()
        case 'return':
          return game().options.course.id ? view(game().options.course.id) : display(open)
        case 'link':
          return share(m)
        case 'ride':
          return run(m)
        case 'lobby':
          return host(m.code)
        case 'lobbyOpen':
          return host(open.code)
        case 'browse':
          return browse()
        case 'copyOpen':
          return share(open)
        case 'play':
          return run(open)
        case 'ghost':
          return run(open, true)
        case 'publish':
          return await publish()
        case 'posted':
          return view(game().shared.id)
        case 'sharePosted':
          return share(game().shared)
        case 'import':
          return panel(
            'blueprint',
            tr('复制赛道'),
            'SAVE AS',
            note(tr('替换草稿 ') + (index + 1) + tr('？可用撤销恢复。')) +
              row(btn('detail', tr('取消'), 'x-lg'), btn('importYes', tr('确认复制'), 'check-lg')),
          )
        case 'detail':
          return display(open)
        case 'importYes':
          return edit({ code: open.code, tag: open.tag }, 0)
        case 'remove':
          return panel(
            'blueprint',
            tr('撤下作品？'),
            'PICO COMMUNITY',
            note(tr('将删除此作品和本关的公开用时。')) +
              row(btn('detail', tr('取消'), 'x-lg'), btn('removeYes', tr('确认撤下'), 'check-lg')),
          )
        case 'removeYes': {
          const head = $('heading')
          await api('course', { op: 'remove', id: open.id })
          if (head.isConnected) return browse('by')
          return
        }
      }
    } catch (e) {
      alertText(problem(e))
    }
  }
  function invite(params) {
    const id = params.get('course'),
      code = params.get('build'),
      tag = Number(params.get('title'))
    if (token(id)) view(id)
    else if (safeCourse(code)) display({ code, tag: Number.isInteger(tag) && motifs[tag] ? tag : 0 })
    else return false
    return true
  }
  return { editor, choose, invite, result, browse }
}
