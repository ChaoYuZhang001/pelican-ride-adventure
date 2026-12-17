import { paints } from './course.js'
import { nameOk } from './names.js'
import { normalTrack, valid, verify, version, maxEvents } from './replay.js'

// A portable Classic ride carries only the nickname, paint and replay inputs.
// Never serialize the profile or accept a claimed score, place or rider identity.
const classic = (run) => valid(run) && run.track.startsWith('island-')
const validPaint = (i) => Number.isInteger(i) && i >= 0 && i < paints.length
const maxBytes = 6 + 30 + 3 * maxEvents
export function encodeRide({ name, paint, run }) {
  if (!nameOk(name) || !validPaint(paint) || !classic(run)) return null
  const utf8 = new TextEncoder().encode(name)
  const bytes = [
    version,
    Number(run.track.slice(-1)),
    paint,
    run.frames >> 8,
    run.frames & 255,
    utf8.length,
    ...utf8,
  ]
  // Delta varints keep a typical link short enough to scan as a QR code.
  let last = 0
  for (const e of run.events) {
    let delta = e - last
    last = e
    while (delta >= 128) {
      bytes.push(128 | (delta & 127))
      delta >>>= 7
    }
    bytes.push(delta)
  }
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

export function decodeRide(code) {
  if (
    typeof code !== 'string' ||
    !code ||
    code.length > (maxBytes * 4) / 3 ||
    !/^[a-zA-Z0-9_-]+$/.test(code)
  )
    return null
  try {
    const b = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
      c.charCodeAt(0),
    )
    const [v, index, paint, hi, lo, size] = b
    if (v !== version || !validPaint(paint) || !size || size > 30 || b.length <= 6 + size) return null
    const name = new TextDecoder('utf-8', { fatal: true }).decode(b.slice(6, 6 + size))
    if (!nameOk(name)) return null
    const events = []
    let last = 0,
      shift = 0
    for (let p = 6 + size; p < b.length; p++) {
      last += (b[p] & 127) << shift
      if (b[p] & 128) {
        shift += 7
        if (shift > 14) return null
      } else {
        events.push(last)
        if (events.length > maxEvents) return null
        shift = 0
      }
    }
    if (shift) return null
    const track = normalTrack(index)
    const run = { version: v, track, frames: hi * 256 + lo, events }
    const stats = verify(run)
    if (!stats || encodeRide({ name, paint, run }) !== code) return null
    return { name, paint, run, track, stats }
  } catch {
    return null
  }
}
