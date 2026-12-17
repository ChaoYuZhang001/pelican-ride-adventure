import { tr } from './i18n.js'
import { sequence, clipFrom, playback, clipInfo, decodeClip, encodeClip } from './reel.js'
import { icon, command, row, note, read, write } from './postoffice.js'
import { copy, alertText } from './menus.js'
import { homeUrl } from './league.js'
import { formatTime } from './replay.js'
import { stages } from './course.js'
const key = 'pelican.reel.v8'
const $ = (id) => document.getElementById(id)
const btn = (a, ...args) => command('film-' + a, ...args)
export function downloadBlob(blob, name) {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(blob)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
const nameOf = (c) => {
  const { index, adventure, day } = clipInfo(c)
  return (
    adventure?.title ||
    (adventure?.author ? tr('工坊赛道') : (day ? tr('每日挑战 · ') : '') + stages[index].name)
  )
}
export function cinema({ panel, screen, view, sound, home, game, back }) {
  let returnToChallenge = null,
    clip = null,
    films = null,
    time = 0,
    reel = null,
    rec = null,
    preview = null,
    ret = false,
    source = false,
    full = false,
    paused = false,
    recording = false
  const exportOK = () => typeof MediaRecorder !== 'undefined' && !!$('view').captureStream
  function remember(g) {
    if (g.clip || g.options.online || g.phase !== 'win') return
    const c = clipFrom(g)
    if (c && sequence(c)) {
      g.clip = c
      write(key, c)
    }
  }
  function menu() {
    const available = exportOK()
    const blob = preview
      ? btn('save', tr('下载 ') + preview.ext.toUpperCase(), 'arrow-up-right', 'small accent')
      : ''
    panel(
      'cinema',
      source ? tr('好友的骑行片段') : tr('骑行放映室'),
      'PICO FILMS　/　9.1',
      (clip
        ? '<div class="ribbon8"><b>' +
          icon('bicycle') +
          ' ' +
          nameOf(clip) +
          '</b><span>' +
          formatTime(clip.frames) +
          '</span></div>' +
          note(tr('自动选取出发、途中亮点和抵达三个片段。回放由本局操作重新生成。')) +
          btn('watch', tr('精彩 15 秒'), 'play-fill', 'cta') +
          row(
            btn('full', tr('全程回放'), 'clock-fill'),
            btn('export', tr('录制短片'), 'broadcast', 'small', !available),
            btn('share', tr('分享回放'), 'share-fill'),
          ) +
          (preview ? row(blob) : '') +
          note(
            available
              ? tr('录制时请保持前台。短片只包含游戏画面和已开启的声音。')
              : tr('本浏览器暂不支持录制，可以分享回放链接。'),
          )
        : note(tr('从起点完成一次冒险或送信后，这里会保留最近的通关回放。'))) +
        row(
          ret ? btn('return', tr('返回结算'), 'arrow-left') : '',
          command('home', tr('主菜单'), 'house-fill'),
        ),
    )
  }
  function open(local = null, shared = false, challenge = null) {
    returnToChallenge = challenge
    source = shared
    ret = !!local && !shared
    preview = null
    clip = local || read(key, null)
    if (clip && (!clipInfo(clip) || !sequence(clip))) clip = null
    if (clip && returnToChallenge) return play('full')
    menu()
  }
  function stopRecorder(cancel = false) {
    if (!rec) return
    const session = rec
    rec = null
    session.cancel = cancel
    if (session.recorder.state !== 'inactive') session.recorder.stop()
    session.stream.getTracks().forEach((t) => t.stop())
    session.disconnect?.()
  }
  function record() {
    const stream = $('view').captureStream(30)
    const audio = sound.tap()
    if (audio) stream.addTrack(audio.stream.getAudioTracks()[0])
    const mimeType = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ].find((v) => MediaRecorder.isTypeSupported(v))
    if (!mimeType) {
      audio?.disconnect()
      stream.getTracks().forEach((t) => t.stop())
      throw Error()
    }
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6500000 })
    const frames = [],
      session = (rec = { recorder, stream, disconnect: audio?.disconnect })
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) frames.push(e.data)
    }
    recorder.onerror = () => {
      session.cancel = true
      alertText(tr('录制未完成，请重试。'))
    }
    recorder.onstop = () => {
      if (session.cancel || !frames.length) return
      preview = {
        blob: new Blob(frames, { type: mimeType }),
        ext: mimeType.includes('webm') ? 'webm' : 'mp4',
      }
      if ($('card').dataset.screen === 'cinema' && !reel && !$('modal').hidden) {
        menu()
        alertText(tr('录制完成，点击下载保存。'))
      }
    }
    recorder.start(1000)
  }
  function finish(cancel = false) {
    stopRecorder(cancel)
    reel = null
    paused = recording = false
    $('film8').hidden = true
    if (returnToChallenge) {
      const done = returnToChallenge
      returnToChallenge = null
      home()
      return done()
    }
    if (ret && game()) {
      view().setup(game())
      view().draw(0)
    } else home()
    menu()
  }
  function play(a) {
    full = a === 'full'
    recording = a === 'export'
    paused = false
    films = full ? [[0, clip.frames + 214]] : sequence(clip)
    reel = playback(clip)
    if (!reel || !films) {
      reel = null
      return alertText(tr('回放数据已失效'))
    }
    time = 0
    view().setup(reel.g)
    screen('film')
    for (const id of ['home', 'utility', 'hud', 'profile']) $(id).hidden = true
    $('film8').hidden = false
    $('filmText').textContent = returnToChallenge
      ? tr('开发者AI') + ' · ' + formatTime(clip.frames)
      : recording
        ? tr('正在录制')
        : full
          ? tr('全程回放')
          : tr('精彩回放')
    $('holdFilm').hidden = recording
    $('holdFilm').firstElementChild.className = 'i-pause-fill'
    update(0)
    if (recording)
      try {
        record()
      } catch {
        finish(true)
        alertText(tr('此浏览器无法录制短片。'))
      }
  }
  function update(dt) {
    if (!reel || paused) return
    const len = full ? films[0][1] / 120 : 15
    time = Math.min(len, time + dt)
    const cut = full ? 0 : Math.min(2, Math.floor(time / 5))
    const [start, n] = films[cut],
      t = full ? time / len : (time - cut * 5) / 5
    if (reel.n < start) reel.seek(start)
    const ok = reel.seek(start + Math.round(n * t), (kind, o) => {
      sound.play(kind, reel.g)
      view().event(kind, o)
    })
    if (!ok) {
      finish(true)
      return
    }
    view().draw(dt, full ? null : { cut, t })
    sound.tick(reel.g.map.index)
    $('filmBar').style.transform = 'scaleX(' + time / len + ')'
    $('filmTime').textContent = Math.floor(time) + ' / ' + Math.ceil(len) + tr(' 秒')
    if (time === len) finish()
  }
  function pause() {
    if (recording) return
    paused = !paused
    $('holdFilm').firstElementChild.className = paused ? 'i-play-fill' : 'i-pause-fill'
  }
  $('holdFilm').onclick = pause
  $('stopFilm').onclick = () => finish(true)
  function choose(a) {
    if (a === 'return') {
      if (ret) back()
      else home()
      return
    }
    if (a === 'latest') return open()
    if (a === 'result') return open(game()?.clip)
    if (a === 'share') {
      const link = homeUrl + '#clip=' + encodeClip(clip)
      if (link.length > 15000) return alertText(tr('回放较长，请录制短片后分享。'))
      return copy(link)
    }
    if (a === 'save' && preview) return downloadBlob(preview.blob, 'Pico-ride-8.' + preview.ext)
    play(a)
  }
  return {
    remember,
    choose,
    update,
    open,
    stop: () => finish(true),
    pause,
    get active() {
      return !!reel
    },
    invite(q) {
      if (!q.has('clip')) return false
      const c = decodeClip(q.get('clip'))
      if (c) open(c, true)
      else alertText(tr('分享的回放无法读取。'))
      return true
    },
    hidden() {
      if (reel) {
        if (recording) {
          finish(true)
          alertText(tr('录制已中止，请保持前台。'))
        } else if (!paused) pause()
      }
    },
  }
}
