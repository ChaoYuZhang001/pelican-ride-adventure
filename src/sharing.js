import { tr } from './i18n.js'
import { sizes, posterContent } from './poster.js'
import { artwork, portrait } from './artwork.js'

const button = (key, icon, label, cls = '') =>
  '<button type="button" class="' +
  cls +
  '" data-share="' +
  key +
  '"><i aria-hidden="true" class="i-' +
  icon +
  '"></i>' +
  label +
  '</button>'

export function imageStudio(getRenderer) {
  let current = null
  function open(data) {
    if (current) return
    const content = posterContent(data)
    const formats = sizes()
    const previous = document.activeElement
    const dialog = document.createElement('dialog')
    dialog.id = 'shareStudio'
    dialog.setAttribute('aria-labelledby', 'shareHeading')
    dialog.innerHTML =
      '<header><h2 id="shareHeading">' +
      tr('分享战绩图') +
      '</h2>' +
      '<button type="button" class="round" data-share="close" aria-label="' +
      tr('关闭') +
      '" autofocus><i class="i-x-lg"></i></button></header>' +
      '<div class="shareBody"><div class="sharePreview"><img hidden><span role="status"></span></div>' +
      '<div class="shareTools"><div class="shareSizes">' +
      formats
        .map(
          ([id, label, w, h]) =>
            '<button type="button" data-format="' +
            id +
            '"><strong>' +
            label +
            '</strong><small>' +
            w +
            ' × ' +
            h +
            '</small></button>',
        )
        .join('') +
      '</div><label><input type="checkbox" checked>' +
      tr('带二维码') +
      '</label>' +
      '<div class="shareMain">' +
      button('save', 'archive-fill', tr('保存图片'), 'cta') +
      button('send', 'share-fill', tr('系统分享'), 'cta') +
      '</div>' +
      '<div class="shareCopy">' +
      button('caption', 'pencil-fill', tr('复制配文')) +
      button('link', 'link-45deg', tr('复制链接')) +
      button('image', 'clipboard-check', tr('复制图片')) +
      '</div>' +
      '<p class="shareStatus" role="status"></p><p class="shareDetail"></p><textarea hidden readonly aria-label="' +
      tr('复制配文') +
      '"></textarea></div></div>'
    document.body.append(dialog)
    current = dialog
    const find = (sel) => dialog.querySelector(sel)
    const control = (name) => find('[data-share="' + name + '"]')
    const qr = find('input'),
      img = find('img'),
      hint = find('.sharePreview span'),
      status = find('.shareStatus'),
      detail = find('.shareDetail'),
      manual = find('textarea')
    const helper = tr('长按图片保存，再到应用里发布。')
    const canCopy = !!(
      navigator.clipboard?.write &&
      window.ClipboardItem &&
      (!ClipboardItem.supports || ClipboardItem.supports('image/png'))
    )
    const share = control('send'),
      image = control('image'),
      save = control('save')
    image.hidden = !canCopy
    share.hidden = true
    img.alt =
      content.title +
      ' · ' +
      content.track +
      ' · ' +
      content.score +
      ' ' +
      content.units +
      ' · ' +
      content.time
    let url = '',
      file = null,
      format = 0,
      generation = 0,
      pending,
      photo,
      photoSize
    function release() {
      if (url) URL.revokeObjectURL(url)
      url = ''
      file = null
      img.hidden = true
      img.removeAttribute('src')
    }
    function close() {
      if (current !== dialog) return
      clearTimeout(pending)
      generation++
      release()
      photo = null
      current = null
      if (dialog.open) dialog.close()
      dialog.remove()
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
    dialog.onclose = close
    dialog.oncancel = (e) => {
      e.preventDefault()
      close()
    }
    dialog.onclick = (e) => {
      if (e.target === dialog) {
        const r = dialog.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          close()
      }
    }
    control('close').onclick = close
    async function copyText(value, message) {
      manual.hidden = true
      try {
        await navigator.clipboard.writeText(value)
        status.textContent = message
      } catch {
        if (current !== dialog) return
        manual.value = value
        manual.hidden = false
        manual.focus()
        manual.select()
        try {
          if (document.execCommand('copy')) {
            manual.hidden = true
            status.textContent = message
          }
        } catch {}
      }
    }
    control('caption').onclick = () => copyText(content.caption, tr('已复制配文'))
    control('link').onclick = () => copyText(content.url, tr('已复制'))
    save.onclick = () => {
      if (!file) return
      const link = document.createElement('a')
      link.href = url
      link.download = file.name
      dialog.append(link)
      link.click()
      link.remove()
    }
    image.onclick = async () => {
      if (!file) return
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })])
        status.textContent = tr('已复制图片')
      } catch {
        status.textContent = helper
      }
    }
    share.onclick = async () => {
      if (!file) return
      try {
        await navigator.share({ files: [file] })
      } catch (e) {
        if (e.name !== 'AbortError') status.textContent = helper
      }
    }
    function update() {
      clearTimeout(pending)
      release()
      const id = ++generation
      const [slug, , w, h] = formats[format]
      status.textContent = helper
      manual.hidden = true
      detail.textContent = [
        content.privateReplay ? tr('链接含昵称、配色和按键回放。') : '',
        content.long && qr.checked ? tr('回放较长，扫码进入游戏。完整挑战请复制链接。') : '',
      ]
        .join(' ')
        .trim()
      for (const btn of dialog.querySelectorAll('[data-format]'))
        btn.setAttribute('aria-pressed', btn.dataset.format === slug)
      save.disabled = share.disabled = image.disabled = true
      hint.hidden = false
      hint.textContent = tr('生成中…')
      pending = setTimeout(async () => {
        try {
          if (photoSize !== slug) {
            photo = null
            photoSize = null
            photo = portrait(getRenderer(), content, w, h)
            photoSize = slug
          }
          const blob = await artwork(photo, content, w, h, qr.checked)
          if (id !== generation) return
          file = new File([blob], 'Pelican-' + slug + '-' + w + 'x' + h + '.png', {
            type: 'image/png',
          })
          url = URL.createObjectURL(file)
          img.src = url
          await img.decode()
          if (id !== generation) return
          img.hidden = false
          hint.hidden = true
          save.disabled = share.disabled = image.disabled = false
          try {
            share.hidden = !(navigator.share && navigator.canShare?.({ files: [file] }))
          } catch {
            share.hidden = true
          }
        } catch (error) {
          if (id !== generation) return
          if (__DEV__) console.error(error)
          release()
          hint.textContent = tr('图片生成失败，请重试或复制链接。')
        }
      }, 48)
    }
    qr.onchange = update
    dialog.querySelectorAll('[data-format]').forEach((b, i) => {
      b.onclick = () => {
        format = i
        update()
      }
    })
    dialog.showModal()
    update()
  }
  return {
    open,
    get active() {
      return !!current
    },
  }
}
