import { trackInfo, verify } from '../src/replay.js'
import { dayKey } from '../src/course.js'
export const roomPattern = /^[A-HJ-NP-Z2-9]{6}$/
export function allowedTrack(track) {
  const o = trackInfo(track)
  return !!o && (!o.day || o.day === dayKey())
}
const clean = (n) => typeof n === 'string' && /^[a-zA-Z0-9_\u3400-\u9fff]{1,10}$/.test(n)
const timeout = 135000
// One object per private code. All race state lives on the sockets and expires
// when the last player leaves. No high-frequency D1 writes.
export class RaceRoom {
  constructor(state) {
    this.state = state
    this.players = new Map()
    this.start = 0
    this.host = ''
    this.track = ''
    for (let ws of state.getWebSockets()) {
      const p = ws.deserializeAttachment()
      if (!p || p.quit) continue
      this.players.set(ws, p)
      this.track = p.track
      this.start = p.start
      if (p.host) this.host = p.id
    }
    this.state.setHibernatableWebSocketEventTimeout?.(5000)
  }
  send(ws, data) {
    try {
      ws.send(JSON.stringify(data))
    } catch {}
  }
  broadcast(data, exclude = null) {
    for (let ws of this.players.keys()) if (ws !== exclude) this.send(ws, data)
  }
  save() {
    for (const [ws, p] of this.players) {
      p.host = p.id === this.host
      p.start = this.start
      ws.serializeAttachment(p)
    }
  }
  roster() {
    this.save()
    this.broadcast({
      type: 'room',
      now: Date.now(),
      start: this.start,
      track: this.track,
      host: this.host,
      riders: [...this.players.values()].map(({ id, name, paint, ready, result }) => ({
        id,
        name,
        paint,
        ready,
        result,
      })),
    })
  }
  accepts(track) {
    return allowedTrack(track)
  }
  async fetch(req) {
    const params = new URL(req.url).searchParams
    if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('WebSocket required', { status: 426 })
    const [client, server] = Object.values(new WebSocketPair())
    const connect = () => new Response(null, { status: 101, webSocket: client })
    const fail = (error) => {
      server.accept()
      this.send(server, { type: 'error', error })
      server.close(1000, error)
      return connect()
    }
    const create = params.get('create') === '1'
    if (create && this.players.size) return fail('occupied')
    if (!create && !this.players.size) return fail('missing')
    if (this.players.size >= 4) return fail('full')
    if (this.players.size && this.start) return fail('running')
    const name = params.get('name'),
      paint = Number(params.get('paint'))
    if (!clean(name) || !Number.isInteger(paint) || paint < 0 || paint > 5) return fail('profile')
    if (create) {
      this.track = params.get('track')
      if (!this.accepts(this.track)) return fail('route')
      this.start = 0
    }
    const id = crypto.randomUUID().slice(0, 8)
    if (create) this.host = id
    this.state.acceptWebSocket(server)
    this.players.set(server, {
      id,
      name,
      paint,
      ready: create,
      track: this.track,
      result: null,
      last: 0,
      joined: Date.now(),
    })
    this.send(server, { type: 'hello', id })
    this.roster()
    if (create) await this.state.storage.setAlarm(Date.now() + 900000)
    return connect()
  }
  async webSocketMessage(ws, s) {
    const p = this.players.get(ws),
      now = Date.now()
    if (!p || typeof s !== 'string' || s.length > 13900) return
    let m
    try {
      m = JSON.parse(s)
    } catch {
      return
    }
    if (!m || typeof m.type !== 'string') return
    if (m.type === 'clock') {
      this.send(ws, { type: 'clock', t: m.t, now })
      return
    }
    if (!this.start) {
      if (m.type === 'ready' && p.id !== this.host) {
        p.ready = !p.ready
        this.roster()
      }
      if (
        m.type === 'go' &&
        p.id === this.host &&
        this.players.size >= 2 &&
        [...this.players.values()].every((o) => o.ready)
      ) {
        if (!this.accepts(this.track)) {
          this.broadcast({ type: 'error', error: 'route' })
          return
        }
        this.start = now + 4400
        this.roster()
        await this.state.storage.setAlarm(this.start + timeout)
      }
      return
    }
    if (m.type === 'reset' && p.id === this.host && [...this.players.values()].every((o) => o.result)) {
      this.start = 0
      for (const r of this.players.values()) {
        r.result = null
        r.last = 0
        r.ready = r.id === this.host
      }
      this.roster()
      await this.state.storage.setAlarm(Date.now() + 900000)
      return
    }
    if (p.result || now < this.start) return
    if (m.type === 'position') {
      if (
        now - p.last < 80 ||
        ![m.x, m.y, m.a, m.r, m.f, m.t, m.v].every(Number.isFinite) ||
        m.t < 0 ||
        m.t > 136 ||
        m.v < 0 ||
        m.v > 48 ||
        m.x < 0 ||
        m.x > 2200 ||
        m.y < -12 ||
        m.y > 22 ||
        Math.abs(m.a) > 18 ||
        Math.abs(m.r) > 2900 ||
        m.f < 0 ||
        m.f > 1
      )
        return
      p.last = now
      this.broadcast(
        { type: 'position', id: p.id, t: m.t, v: m.v, x: m.x, y: m.y, a: m.a, r: m.r, f: m.f },
        ws,
      )
    } else if (m.type === 'end') {
      const run = m.run
      if (!run) {
        p.result = { out: true }
      } else {
        const result = run.track === this.track && verify(run)
        if (result && (result.ticks / 120) * 1000 <= now - this.start + 1400)
          p.result = { ticks: result.ticks, score: result.score }
        else p.result = { out: true, invalid: true }
      }
      this.roster()
    }
  }
  leave(ws) {
    const p = this.players.get(ws)
    if (!p) return
    try {
      ws.serializeAttachment({ quit: true })
    } catch {}
    this.players.delete(ws)
    if (!this.players.size) {
      this.host = ''
      this.start = 0
      this.track = ''
      return
    }
    if (p.id === this.host) {
      const newHost = this.players.values().next().value
      this.host = newHost.id
      newHost.ready = true
    }
    this.roster()
  }
  webSocketClose(ws, code, reason) {
    this.leave(ws)
    try {
      ws.close(1000, 'closed')
    } catch {}
  }
  webSocketError(ws) {
    this.leave(ws)
  }
  async alarm() {
    const now = Date.now()
    if (this.start && now >= this.start + timeout - 1000) {
      const unfinished = [...this.players.values()].filter((p) => !p.result)
      if (unfinished.length) {
        unfinished.forEach((p) => (p.result = { out: true }))
        this.roster()
        await this.state.storage.setAlarm(now + 180000)
        return
      }
    }
    for (const ws of this.players.keys()) {
      try {
        ws.close(1000, 'expired')
      } catch {}
    }
    this.players.clear()
  }
}
