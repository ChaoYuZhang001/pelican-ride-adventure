import { advance, createGame, newKeys } from './physics.js'
import { trackInfo, version, maxEvents, maxFrames } from './replay.js'
import { missions } from './voyage.js'
import { tales } from './special.js'
export function clipFrom(g) {
  const a = g.map.adventure,
    run = g.trace
  if (g.unranked || !run || run.frames !== g.ticks || g.phase === 'lost') return
  const track = !a || a.author ? run.track : a.special || 'post-' + g.map.index
  const clip = { track, frames: run.frames, events: run.events, spray: g.sprays || [], version }
  if (track === 'bridge') clip.first = g.options.first
  return clipInfo(clip) ? clip : null
}
function ordered(list, frames, unit = 1) {
  if (!Array.isArray(list) || list.length > maxEvents) return false
  let last = -1
  for (const n of list) {
    const tick = Math.floor(n / unit)
    if (!Number.isSafeInteger(n) || tick <= last || tick >= frames) return false
    last = tick
  }
  return true
}
export function clipInfo(c) {
  if (
    !c ||
    c.version !== version ||
    typeof c.track !== 'string' ||
    !Number.isInteger(c.frames) ||
    c.frames < 360 ||
    c.frames > maxFrames ||
    !ordered(c.events, c.frames, 32) ||
    !ordered(c.spray, c.frames)
  )
    return null
  const t = c.track
  if (t === 'bridge' && (c.first?.track !== 'echo' || !clipInfo(c.first))) return null
  const a = /^post-[0-5]$/.test(t) ? missions[+t[5]] : Object.hasOwn(tales, t) ? tales[t] : null
  if (a) return { index: a.theme, adventure: a, day: '' }
  return trackInfo(t)
}
export function playback(c) {
  const info = clipInfo(c)
  if (!info) return null
  const g = createGame(info.index, info.day, info.adventure),
    keys = newKeys()
  g.options = { adventure: info.adventure }
  if (c.track === 'bridge') {
    const prev = playback(c.first)
    if (!prev || !prev.seek(c.first.frames) || prev.g.phase !== 'finish') return null
    g.options.echo = prev.g.past
  }
  let at = 0,
    jet = 0,
    mask = 0,
    n = 0
  function seek(target, emit) {
    if (target < n || target > c.frames + 250) return false
    while (n < target) {
      const ev = c.events[at]
      if (ev !== undefined && ev >> 5 === n) {
        mask = ev & 31
        at++
      }
      keys.gas = !!(mask & 1)
      keys.brake = !!(mask & 2)
      keys.jump = !!(mask & 4)
      keys.press = !!(mask & 8)
      keys.dash = !!(mask & 16)
      mask &= 7
      keys.spray = c.spray[jet] === n
      if (keys.spray) jet++
      advance(g, keys, emit)
      n++
      if (g.phase === 'lost' || (g.phase === 'finish' && g.ticks !== c.frames)) return false
    }
    return n < c.frames || g.phase === 'finish'
  }
  return {
    g,
    seek,
    get n() {
      return n
    },
  }
}
export function sequence(c) {
  const r = playback(c)
  if (!r) return
  const weights = {
    jump: 1,
    dash: 4,
    wind: 5,
    trick: 6,
    star: 4,
    spark: 6,
    hit: 7,
    send: 9,
    bell: 9,
    style: 5,
  }
  const end = c.frames + 214
  const span = Math.min(510, Math.floor(end * 0.29))
  let peak = 0,
    weight = -1
  if (
    !r.seek(c.frames, (type) => {
      const tick = r.g.ticks,
        score = weights[type]
      if (tick >= span * 1.34 && tick < end - span * 1.34 && score > weight) {
        peak = tick
        weight = score
      }
    })
  )
    return null
  const mid = Math.min(
    end - span * 2,
    Math.max(span, Math.floor((peak || c.frames * 0.52) - span * 0.4)),
  )
  return [
    [0, span],
    [mid, span],
    [end - span, span],
  ]
}
export const encodeClip = (c) =>
  btoa(JSON.stringify(c)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
export function decodeClip(s) {
  try {
    if (!s || s.length > 16000 || !/^[a-zA-Z0-9_-]+$/.test(s)) return null
    const c = JSON.parse(atob(s.replaceAll('-', '+').replaceAll('_', '/')))
    if (clipInfo(c) && sequence(c)) {
      const clean = (r) => ({
        track: r.track,
        events: r.events,
        frames: r.frames,
        spray: r.spray,
        version,
      })
      const clip = clean(c)
      if (c.track === 'bridge') clip.first = clean(c.first)
      return clip
    }
  } catch {}
  return null
}
