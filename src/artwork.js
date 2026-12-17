import { T } from './geometry.js'
import { skyway } from './skyway.js'
import { encode } from 'uqr'
import { print } from './print.js'
import { gameOrigin } from './transport.js'

function layout(w, h) {
  const wide = w > h,
    square = h === w,
    tall = h > 1500
  const foot = wide ? 0 : square ? 342 : tall ? 568 : 420
  const top = square ? 196 : tall ? 353 : 265
  const bottom = h - foot
  const rect = wide
    ? { left: 859, top: 90, width: 1030, height: 929 }
    : { left: 20, top, width: 1040, height: bottom - top }
  return { wide, square, tall, foot, bottom, rect }
}
// Render into an isolated framebuffer so the game camera, controls, resolution
// and the player's current race are untouched by sharing.
export function portrait(render, card, w, h) {
  const target = new T.WebGLRenderTarget(w, h, {
    colorSpace: T.SRGBColorSpace,
    samples: render.capabilities.isWebGL2 ? Math.min(4, render.capabilities.maxSamples) : 0,
  })
  const old = render.getRenderTarget()
  let scene
  try {
    scene = skyway(render, card.tint, true)
    scene.set(card.model)
    scene.turn(-0.15)
    render.setRenderTarget(target)
    const { rect } = layout(w, h)
    if (card.model === 2) rect.height *= 0.92
    scene.draw(0, null, { fullWidth: w, fullHeight: h, ...rect })
    const rgba = new Uint8Array(w * h * 4)
    render.readRenderTargetPixels(target, 0, 0, w, h, rgba)
    if (render.getContext().isContextLost()) throw Error('WebGL')
    for (let y = 0; y < h / 2; y++) {
      const i = y * w * 4,
        j = (h - 1 - y) * w * 4,
        row = rgba.slice(i, i + 4 * w)
      rgba.copyWithin(i, j, j + 4 * w)
      rgba.set(row, j)
    }
    return rgba
  } finally {
    render.setRenderTarget(old)
    target.dispose()
    scene?.dispose()
  }
}

export function artwork(photo, card, w, h, showQR) {
  const { wide, square, tall, foot, bottom } = layout(w, h)
  const { box, pixel, text, star, save } = print(w, h, photo)
  const navy = 0x09264b,
    blue = 0x124877,
    gold = 0xffd345,
    white = 0xfff9e7,
    mint = 0x69f4da
  const host = showQR ? gameOrigin.slice(8) : 'PELICAN RIDE'
  const checker = (x, y, n, size, c) => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 2; j++)
        if ((i + j) % 2 === 0) box(x + i * size, y + j * size, size, size, c)
  }
  const rating = (x, y, r) => {
    for (let i = 0; i < 3; i++) {
      const angle = (i - 1) * 0.14
      star(x + i * r * 2.32, y + 5, r, 0x081931, angle)
      star(x + i * r * 2.32, y, r, i < card.stars ? gold : blue, angle)
    }
  }
  const qr = (x, y, width) => {
    const code = encode(card.qrURL, { ecc: 'M', border: 4 })
    const step = Math.floor(width / code.size)
    const half = Math.floor((code.size * step) / 2)
    box(x - width / 2, y - width / 2, width, width, 0xffffff, 24)
    for (let i = 0; i < code.size; i++)
      for (let j = 0; j < code.size; j++)
        if (code.data[i][j]) box(x - half + j * step, y - half + i * step, step, step, 0x061933)
  }
  const stamp = (x, y, width) => {
    box(x - width / 2, y - 31, width, 62, gold, 31)
    text(card.name, x, y, 34, navy, width - 62, 'center', 5)
    checker(x - width / 2 - 102, y - 16, 5, 16, navy)
    checker(x + width / 2 + 22, y - 16, 5, 16, navy)
  }
  const stats = card.time + '    /    ' + card.kind + ' ' + card.collected
  if (wide) {
    for (let y = 0; y < h; y++) {
      const edge = Math.floor(966 - (170 * y) / h + 36 * Math.sin((y / h) * 3.14))
      box(0, y, edge + 24, 1, gold)
      box(0, y, edge + 9, 1, white)
      box(0, y, edge, 1, navy)
    }
    box(78, 67, 448, 72, gold, 36)
    text(card.name, 302, 103, 40, navy, 399, 'center', 4)
    checker(550, 79, 8, 24, gold)
    text(card.title, 76, 245, 105, white, 805)
    text(card.track + '  /  ' + card.place, 85, 391, 49, mint, 757)
    const width = text(card.score, 73, 542, 248, gold, 550)
    text(card.units, 102 + width, 581, 60, gold, 138)
    text(stats, 86, 698, 57, white, 386)
    rating(117, 815, 36)
    text(host, 83, 964, 41, white, 384)
    if (showQR) {
      qr(646, 799, 336)
      text(card.scan, 648, 1011, 33, mint, 305, 'center')
    } else checker(552, 803, 8, 20, mint)
  } else {
    const headline = square ? 126 : tall ? 245 : 162
    stamp(w / 2, square ? 47 : tall ? 111 : 64, 454)
    text(card.title, w / 2, headline + 7, square ? 84 : 106, 0xffffff, 979, 'center')
    text(card.title, w / 2, headline, square ? 84 : 106, navy, 979, 'center')
    for (let x = 0; x < w; x++) {
      const edge = Math.floor(bottom + 21 * Math.sin(x * 0.005 + 0.45))
      for (let y = edge - 18; y < h; y++) pixel(x, y, y < edge - 9 ? white : y < edge ? gold : navy)
    }
    const center = showQR ? 381 : 540
    const scale = square ? 0.89 : tall ? 1.22 : 1
    const span = showQR ? 658 : 940
    text(
      card.track + '  /  ' + card.place,
      center,
      bottom + foot * 0.187,
      46 * scale,
      mint,
      span,
      'center',
    )
    const scoreY = bottom + foot * 0.46
    const scoreW = text(card.score, center - 64, scoreY, 191 * scale, gold, span - 147, 'center')
    text(card.units, center - 45 + scoreW / 2, scoreY + foot * 0.044, 48 * scale, gold, 120)
    text(stats, center, bottom + foot * 0.69, 53 * scale, white, span, 'center')
    const r = 23 * scale
    rating(center - r * 2.32, bottom + foot * 0.87, r)
    if (showQR) {
      const width = square ? 254 : tall ? 290 : 272
      const qrY = square ? bottom + 151 : bottom + foot * 0.45
      qr(square ? 885 : 882, qrY, width)
      text(card.scan, 882, qrY + width / 2 + 33, 34, mint, 290, 'center')
    } else {
      checker(80, h - foot * 0.16, 7, 18, mint)
      checker(874, h - foot * 0.16, 7, 18, mint)
    }
    box(38, bottom - 74, 394, 52, navy, 26, 0.92)
    text(host, 235, bottom - 48, 34, white, 355, 'center')
  }
  return save()
}
