import { RaceRoom } from './room.js'
import { makeParty, advanceParty } from '../src/court.js'
export class PartyRoom extends RaceRoom {
  constructor(state) {
    super(state)
    this.timer = null
    this.match = null
    if (this.start && this.players.size) {
      // A server reboot during play sends everyone back to the same lobby.
      this.start = 0
      for (let p of this.players.values()) p.ready = p.id === this.host
      this.roster()
    }
  }
  accepts(t) {
    return typeof t === 'string' && /^[012]$/.test(t)
  }
  async webSocketMessage(ws, s) {
    if (typeof s !== 'string' || s.length > 96) return
    const p = this.players.get(ws)
    if (!p) return
    let m
    try {
      m = JSON.parse(s)
    } catch {
      return
    }
    if (!m) return
    if (!this.start) {
      if (m.type === 'ready' || m.type === 'clock') return super.webSocketMessage(ws, s)
      if (
        m.type === 'go' &&
        p.id === this.host &&
        this.players.size >= 2 &&
        [...this.players.values()].every((p) => p.ready)
      ) {
        this.start = Date.now() + 3200
        this.match = makeParty(Number(this.track), this.start >>> 0)
        let i = 0
        for (let h of this.players.values()) {
          h.seat = i++
          h.mask = 0
          h.at = 0
        }
        this.roster()
        this.timer = setInterval(() => this.tick(), 66)
        await this.state.storage.setAlarm(this.start + 95000)
      }
      return
    }
    if (m.type === 'pad' && Number.isInteger(m.mask) && m.mask >= 0 && m.mask < 32) {
      const stamp = Date.now()
      if (p.at && stamp - p.at < 13) return
      p.at = stamp
      p.mask = m.mask
    }
    if (m.type === 'reset' && p.id === this.host && this.match?.done) {
      this.start = 0
      this.match = null
      for (let r of this.players.values()) {
        r.ready = r.id === this.host
        r.seat = null
      }
      this.roster()
      await this.state.storage.setAlarm(Date.now() + 900000)
    }
  }
  tick() {
    const s = this.match,
      now = Date.now()
    if (!s || s.done || !this.players.size) return this.stop()
    const target = Math.floor((now - this.start) * 0.06)
    if (target <= s.tick) return
    const input = []
    for (let p of this.players.values()) input[p.seat] = now - p.at < 1800 ? p.mask : 0
    while (s.tick < target && !s.done) advanceParty(s, input)
    const data = JSON.stringify({ type: 'play', state: s }, (k, v) =>
      typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v,
    )
    for (let ws of this.players.keys())
      try {
        ws.send(data)
      } catch {}
    if (s.done) this.stop()
  }
  stop() {
    clearInterval(this.timer)
    this.timer = null
  }
  leave(ws) {
    super.leave(ws)
    if (!this.players.size) {
      this.stop()
      this.match = null
    }
  }
  async alarm() {
    this.stop()
    this.match = null
    this.start = 0
    await super.alarm()
  }
}
