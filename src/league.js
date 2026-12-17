import { tr } from './i18n.js'
import { nameOk } from './names.js'
import { dayKey, stages, paints } from './course.js'
import { record, valid, capture, trackInfo, normalTrack, dailyTrack, player, verify } from './replay.js'
import { advance, createGame, newKeys } from './physics.js'

import { transport } from './transport.js'
export { root } from './transport.js'
// The old custom domain has geographic restrictions, even for public links.
// Share a static entry point so a replay can open without the ranking service.
export const homeUrl = 'https://chaoyuzhang001.github.io/pelican-ride-adventure/'
export const keyOf = (g) =>
  g.map.adventure
    ? g.map.adventure.author
      ? 'studio-' + g.map.adventure.code
      : 'dispatch'
    : g.map.day
      ? dailyTrack(g.map.day)
      : normalTrack(g.map.index)
const uid = /^[a-f0-9]{16}$/,
  token = /^[a-f0-9]{64}$/
export const safeName = (n) => (nameOk(n) ? n : tr('骑手'))
const byteHex = (b) => Array.from(b, (c) => c.toString(16).padStart(2, '0')).join('')
const storage = 'pelican.league.v2'
function load() {
  try {
    const profile = JSON.parse(localStorage.getItem(storage))
    if (profile && token.test(profile.token) && nameOk(profile.name)) {
      profile.friends = (profile.friends || [])
        .filter((f) => uid.test(f.id) && nameOk(f.name))
        .slice(0, 25)
      profile.id = uid.test(profile.id) ? profile.id : ''
      profile.best = profile.best || {}
      return profile
    }
  } catch {}
  return {
    token: byteHex(crypto.getRandomValues(new Uint8Array(32))),
    id: '',
    name: tr('骑手') + String(Math.floor(Math.random() * 9000 + 1000)),
    friends: [],
    best: {},
    auto: false,
    posted: false,
  }
}
export const profile = load()
export function persist() {
  try {
    localStorage.setItem(storage, JSON.stringify(profile))
    return true
  } catch {
    return false
  }
}
export const ready = (async () => {
  if (crypto.subtle)
    profile.id = byteHex(
      new Uint8Array(
        await crypto.subtle.digest('SHA-256', new TextEncoder().encode(profile.token)),
      ).slice(0, 8),
    )
  return persist()
})()
export const paintColor = (i) => '#' + (paints[i]?.[1] || paints[0][1]).toString(16).padStart(6, '0')
let refDay = '',
  syncStamp = 0
export const today = () =>
  refDay && Date.now() - syncStamp < 60000 && dayKey(syncStamp) === dayKey() ? refDay : dayKey()
export async function api(endpoint, payload, ms = 11000) {
  let post
  if (payload) {
    await ready
    post = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + profile.token },
      body: JSON.stringify(payload),
    }
  }
  const { ok, info } = await transport(endpoint, post, ms)
  if (info.day) {
    refDay = info.day
    syncStamp = Date.now()
  }
  if (!ok) throw Error(info.error || 'service')
  return info
}
export function problem(e) {
  return (
    {
      newweek: tr('新一周已开始，请返回赛事页面刷新。'),
      division: tr('请选择名录中的参赛城市。'),
      soloRoute: tr('本周赛道已更新，请回个人赛重新出发。'),
      soloLock: tr('本赛季已锁定其他城市，请回个人赛刷新。'),
      cityLock: tr('本赛季已经选好城市，请切回原来的城市。'),
      reserve: tr('周末只能由入选骑手更新本棒。'),
      batonGone: tr('接力已结束或链接已失效。'),
      already: tr('每位好友只能参加一棒。'),
      occupied: tr('这棒已由其他好友接走，请刷新接力进度。'),
      removed: tr('作品已撤下或链接已失效。'),
      capacity: tr('最多公开 12 件作品。请先在我的作品里撤下一件。'),
      route: tr('赛道信息不完整，请先检查赛段。'),
      absent: tr('找不到这个成绩，骑手可能已撤下记录。'),
      slow_down: tr('请求太频繁，请稍后再试。'),
      mismatch: tr('回放未通过校验，请刷新页面后重新挑战。'),
      rollover: tr('今日赛道已更新，请进入新的每日挑战。'),
      inputs: tr('回放不完整，请从起点重新挑战。'),
      profile: tr('昵称限 1 至 10 个汉字、假名、韩文、英文字母、数字或下划线。'),
      guest: tr('浏览器无法保存身份。请允许本地存储后再参加排名。'),
      full: tr('好友已满，先移除一位再试。'),
      self: tr('这是你自己的骑手码。'),
      id: tr('请输入 16 位骑手码或好友的挑战链接。'),
    }[e.message] || tr('暂时连不上服务器，可先在本机游玩。')
  )
}
const snapshotKey = 'pelican.global.recent'
function forgetBoard() {
  try {
    sessionStorage.removeItem(snapshotKey)
  } catch {}
}
// Keep only the public global standings, for this tab and for up to 15 minutes.
// Never show an old ranking as current or reuse another profile's view.
function offlineBoard() {
  try {
    const { at, me, total, entries } = JSON.parse(sessionStorage.getItem(snapshotKey))
    if (
      me !== profile.id ||
      !Number.isSafeInteger(at) ||
      at > Date.now() ||
      Date.now() - at > 900000 ||
      !Number.isSafeInteger(total) ||
      total < 1 ||
      !Array.isArray(entries) ||
      !entries.length ||
      entries.length > Math.min(31, total) ||
      !entries.every(
        (e) =>
          typeof e.id === 'string' &&
          uid.test(e.id) &&
          nameOk(e.name) &&
          [e.paint, e.score, e.tracks, e.position].every(Number.isSafeInteger) &&
          e.position > 0 &&
          e.position <= total &&
          e.score >= 0 &&
          e.tracks >= 1 &&
          e.tracks <= 5 &&
          e.paint >= 0 &&
          e.paint < paints.length,
      )
    )
      return null
    return { entries, total, offlineAt: at }
  } catch {
    return null
  }
}
export async function board(tab, track) {
  await ready
  const q = new URLSearchParams({ board: tab === 'friends' ? 'global' : tab, track, me: profile.id })
  if (tab === 'friends') q.set('ids', [profile.id, ...profile.friends.map((f) => f.id)].join(','))
  try {
    const data = await api('board?' + q)
    if (tab === 'global') {
      forgetBoard()
      if (data.entries.length) {
        try {
          sessionStorage.setItem(
            snapshotKey,
            JSON.stringify({ at: Date.now(), me: profile.id, total: data.total, entries: data.entries }),
          )
        } catch {}
      }
    }
    return data
  } catch (e) {
    if (tab === 'global' && e.message === 'offline') {
      const recent = offlineBoard()
      if (recent) return recent
      forgetBoard()
    }
    throw e
  }
}
export async function rename(name, auto) {
  if (!nameOk(name)) throw Error('profile')
  if (!(await ready) || !persist()) throw Error('guest')
  if (profile.posted && profile.name !== name) await api('name', { name })
  if (profile.name !== name) forgetBoard()
  profile.name = name
  profile.auto = auto
  persist()
}
export async function removeOnline() {
  await api('delete', { id: profile.id })
  profile.auto = false
  forgetBoard()
  profile.posted = false
  profile.last = null
  persist()
}
export function parseInvite(input) {
  try {
    const s = input.trim().toLowerCase(),
      q = new URLSearchParams(s.includes('#') ? s.split('#').pop() : s)
    const id = uid.test(s) ? s : q.get('race') || q.get('friend')
    if (!uid.test(id)) return null
    const board = q.get('board'),
      track = q.get('track')
    return {
      id,
      board: ['fast', 'full', 'score', 'daily'].includes(board) ? board : 'fast',
      track: trackInfo(track) && !track.startsWith('studio-') ? track : null,
    }
  } catch {
    return null
  }
}
export async function follow(input) {
  const id = parseInvite(input)?.id
  if (!id) throw Error('id')
  if (id === profile.id) throw Error('self')
  if (profile.friends.length >= 25) throw Error('full')
  if (!(await ready) || !persist()) throw Error('guest')
  const friend = await api('rider?id=' + id)
  if (!profile.friends.find((f) => f.id === id))
    profile.friends.push({ id, name: safeName(friend.name) })
  persist()
  return safeName(friend.name)
}
export async function download({ id, track, board }) {
  const result = await api('replay?' + new URLSearchParams({ id, track, board }))
  if (!valid(result.run) || track !== result.run.track || !verify(result.run)) throw Error('mismatch')
  return { ...result, id, track, board, name: safeName(result.name) }
}
export function link(id, track, board) {
  return homeUrl + '#' + new URLSearchParams(track ? { race: id, track, board } : { friend: id })
}
export function label(track) {
  const { index, day, adventure } = trackInfo(track)
  if (adventure) return tr('创作赛道')
  return day ? tr('每日挑战 · ') + stages[index].name : stages[index].name
}
export function keep(g, r) {
  if (!valid(r) || g.unranked) return false
  const prev = profile.best[r.track]
  if (!valid(prev) || prev.frames > r.frames) {
    profile.best[r.track] = r
    for (const k of Object.keys(profile.best))
      if (k.startsWith('day-') && k !== dailyTrack(today())) delete profile.best[k]
    persist()
    return true
  }
  return false
}
export async function publish(run, paint) {
  if (!(await ready) || !persist()) throw Error('guest')
  if (!valid(run)) throw Error('inputs')
  const info = await api('submit', { name: profile.name, paint, run }, 17000)
  forgetBoard()
  profile.id = info.id
  profile.posted = true
  profile.last = { track: run.track, board: run.track.startsWith('day-') ? 'daily' : 'fast' }
  persist()
  return info
}
export function setupRace(g, opponent) {
  g.trace = capture(keyOf(g))
  if (opponent) g.duel = { ...opponent, ...player(opponent.run) }
}
export function raceStep(g, key) {
  if (g.phase === 'ride' || g.phase === 'fall') {
    record(g.trace, key)
    if (g.duel) g.duel.play()
  }
}
// A transparent, clearly labeled practice rider is available even when no
// players have posted yet. This local reference run never enters a leaderboard.
export function guide(track) {
  const { index, day } = trackInfo(track),
    g = createGame(index, day)
  const r = capture(track),
    k = newKeys()
  while (g.ticks < 14400 && g.phase !== 'lost' && g.phase !== 'finish') {
    const d = g.v * 0.51
    const obstacle = g.map.items.find(
      (o) => !o.used && ['jelly', 'crab'].includes(o.kind) && o.x >= g.x && o.x < g.x + d,
    )
    const hole = g.map.gaps.find(([l, end]) => l >= g.x && l - g.x < g.v * 0.32 && end - l < 12)
    k.press = !!(g.ground && (obstacle || hole))
    if (k.press)
      k.jump =
        !!hole ||
        obstacle.kind === 'jelly' ||
        g.map.items.some((o) => o.kind === 'crab' && o.x > obstacle.x && o.x < obstacle.x + 5)
    else if (g.ground) k.jump = false
    record(r, k)
    advance(g, k)
  }
  return { name: tr('皮可领骑'), run: r, track, board: 'fast' }
}
