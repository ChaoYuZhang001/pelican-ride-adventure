import { advance, createGame, newKeys } from './physics.js'
import { safeCourse, workshop } from './voyage.js'
import { daily } from './course.js'
export const version = 2
export const maxFrames = 120 * 120
export const maxEvents = 1500
export const normalTrack = (i) => 'island-' + i
export const dailyTrack = (d) => 'day-' + d
export const formatTime = (t) => {
  const cs = Math.round((t * 100) / 120)
  return (
    String(Math.floor(cs / 6000)).padStart(2, '0') +
    ':' +
    String(Math.floor(cs / 100) % 60).padStart(2, '0') +
    '.' +
    String(cs % 100).padStart(2, '0')
  )
}
export function trackInfo(track) {
  if (typeof track !== 'string') return null
  if (track.startsWith('studio-') && safeCourse(track.slice(7)))
    return { index: +track[7], day: '', adventure: workshop(track.slice(7)) }
  if (/^island-[0-4]$/.test(track)) return { index: Number(track.slice(-1)), day: '' }
  if (/^day-[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(track)) {
    const day = track.slice(4)
    const time = Date.parse(day + 'T00:00:00Z')
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== day) return null
    return { index: daily(day).index, day }
  }
  return null
}
// Delta input stream, not snapshots of position. High bits carry the simulation
// tick. Bits 0–2 are held controls; bits 3–4 are individual jump/dash edges.
export function record(run, key) {
  if (run.events.length > maxEvents) return
  const m =
    Number(key.gas) +
    2 * Number(key.brake) +
    4 * Number(key.jump) +
    8 * Number(key.press) +
    16 * Number(key.dash)
  if (m !== run.prev) {
    run.events.push(run.frames * 32 + m)
    run.prev = m & 7
  }
  run.frames++
}
export const capture = (track) => ({ track, frames: 0, events: [], prev: 0, version })
export function valid(run) {
  if (!run || run.version !== version || !trackInfo(run.track)) return false
  if (
    !Number.isInteger(run.frames) ||
    run.frames < 1200 ||
    run.frames > maxFrames ||
    !Array.isArray(run.events) ||
    (!run.events.length && !run.track.startsWith('studio-')) ||
    run.events.length > maxEvents
  )
    return false
  let last = -1
  for (let e of run.events) {
    if (!Number.isSafeInteger(e) || e < 0 || e >= run.frames * 32 || Math.floor(e / 32) <= last)
      return false
    last = e >> 5
  }
  return true
}
export function player(run) {
  const info = trackInfo(run.track)
  const game = createGame(info.index, info.day, info.adventure),
    key = newKeys(),
    events = run.events
  let input = 0,
    index = 0
  const play = () => {
    if (game.phase === 'finish' || game.phase === 'win' || game.phase === 'lost') return
    if (events[index] >> 5 === game.ticks && index < events.length) {
      input = events[index++] & 31
    }
    key.gas = !!(input & 1)
    key.brake = !!(input & 2)
    key.jump = !!(input & 4)
    key.press = !!(input & 8)
    key.dash = !!(input & 16)
    input &= 7
    advance(game, key)
  }
  return { game, play }
}
export function verify(run) {
  if (!valid(run)) return null
  const { game, play } = player(run)
  for (let i = 0; i < run.frames; i++) {
    play()
    if (game.phase === 'lost') return null
    if (game.phase === 'finish' && game.ticks !== run.frames) return null
  }
  if (game.phase !== 'finish' || game.health < 1) return null
  return {
    ticks: game.ticks,
    score: game.points,
    mask: game.starMask,
    fish: game.fish,
    health: game.health,
  }
}
