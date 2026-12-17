// Original Web Audio score. The scheduler keeps a short look-ahead window,
// so pausing the tab cannot queue a backlog of notes.
export function music() {
  let ctx,
    out,
    enabled = true,
    stage = -1,
    beat = 0,
    next = 0
  function unlock() {
    if (!enabled) return
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)()
        out = ctx.createGain()
        out.gain.value = 0.38
        out.connect(ctx.destination)
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    } catch {}
  }
  function note(key, delay, duration, volume, wave = 'sine', gliss = 0) {
    if (!ctx || !enabled || ctx.state !== 'running') return
    const f = 440 * 2 ** ((key - 69) / 12)
    const o = ctx.createOscillator(),
      env = ctx.createGain(),
      t = ctx.currentTime + delay
    o.type = wave
    o.frequency.setValueAtTime(f, t)
    if (gliss) o.frequency.exponentialRampToValueAtTime(f * 2 ** (gliss / 12), t + duration * 0.69)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(volume, t + 0.009)
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(env).connect(out)
    o.start(t)
    o.stop(t + duration + 0.01)
  }
  function riff(keys, delta = 0.075, v = 0.16, len = 0.33) {
    keys.forEach((k, i) => note(k, delta * i, len, v))
  }
  function play(kind, g) {
    switch (kind) {
      case 'bell':
        riff([90, 90], 0.132, 0.27, 0.41)
        break
      case 'send':
        riff([71, 78, 82], 0.04, 0.18, 0.31)
        break
      case 'fish':
        note(76 + [0, 4, 7, 9, 12][(g.chain - 1) % 5], 0, 0.19, 0.12)
        break
      case 'style':
      case 'hit':
        riff([71, 76, 83, 88], 0.064, 0.17)
        break
      case 'pickup':
        riff([74, 81, 83], 0.049, 0.11)
        break
      case 'spray':
        note(88, 0, 0.43, 0.14, 'triangle', -41)
        break
      case 'trick':
        note(69, 0, 0.48, 0.14, 'triangle', 19)
        break
      case 'jump':
        note(56, 0, 0.28, 0.26, 'triangle', 17)
        break
      case 'star':
      case 'spark':
        riff([80, 83, 88, 92])
        break
      case 'pop':
        note(71, 0, 0.18, 0.32, 'triangle', -19)
        break
      case 'land':
        note(43, 0, 0.095, 0.11, 'sine', -7)
        break
      case 'dash':
      case 'wind':
        note(49, 0, 0.57, 0.22, 'triangle', 29)
        riff([69, 76, 80, 83, 88], 0.046, 0.115)
        break
      case 'hurt':
        riff([56, 51, 43], 0.07, 0.31)
        break
      case 'splash':
        note(80, 0, 0.49, 0.27, 'triangle', -33)
        break
      case 'click':
        note(78, 0, 0.151, 0.14)
        break
      case 'flag':
      case 'heart':
      case 'start':
      case 'retry':
        riff([76, 83], 0.077, 0.18, 0.32)
        break
      case 'storm':
        riff([47, 42, 37], 0.22, 0.27, 0.88)
        break
      case 'finish':
        riff([69, 73, 76, 81, 83, 88, 85, 88], 0.119, 0.26, 0.66)
        break
      case 'loss':
        riff([71, 66, 62, 59], 0.17, 0.22, 0.58)
        break
    }
  }
  const chords = [
    [38, 57, 61, 64, 66],
    [35, 54, 57, 61, 62],
    [31, 55, 59, 62, 66],
    [33, 52, 57, 59, 64],
  ]
  function tick(id) {
    if (!ctx || ctx.state !== 'running' || !enabled) return
    if (id < 0) {
      stage = -1
      return
    }
    if (stage !== id) {
      stage = id
      beat = 0
      next = ctx.currentTime + 0.02
    }
    if (next < ctx.currentTime) next = ctx.currentTime
    while (next < ctx.currentTime + 0.12) {
      const off = [0, 3, 5, -2, 2, 7][id],
        i = beat % 8,
        bar = Math.floor(beat / 8)
      const ch = chords[(bar + id) % 4],
        time = next - ctx.currentTime
      if (i === 0 || i === 4) {
        note(ch[0] + off + (i === 4 ? 7 : 0), time, 0.57, 0.151)
        note(40, time, 0.127, 0.081, 'sine', -16)
      }
      if (i === 0 || i === 3 || i === 6)
        for (let j = 1; j < 4; j++) note(ch[j] + off, time + j * 0.02, 0.369, 0.041, 'triangle')
      if (bar % 4 !== 3 && [0, 2, 3, 5, 7].includes(i))
        note(ch[1 + ((bar * 3 + i * 3 + id) % 4)] + off + (i === 5 ? 0 : 12), time, 0.451, 0.069)
      if (i === 2 || i === 6) note(79, time, 0.051, 0.028, 'triangle', -13)
      beat++
      next += 0.252 - id * 0.009
    }
  }
  function set(on) {
    enabled = on
    if (out) out.gain.setTargetAtTime(on ? 0.38 : 0, ctx.currentTime, 0.01)
  }
  function tap() {
    if (!ctx || !out || !enabled || !ctx.createMediaStreamDestination) return null
    const tap = ctx.createMediaStreamDestination()
    out.connect(tap)
    return { stream: tap.stream, disconnect: () => out.disconnect(tap) }
  }
  return { set, unlock, play, tick, tap }
}
