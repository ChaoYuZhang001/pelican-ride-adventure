// CPU compositing for the offline poster. The source photo is an actual WebGL
// render. Text uses a compact atlas made from the same fonts as the menus.
import { unzlibSync, zlibSync } from 'fflate'
import atlas from '../assets/poster.bin'
let alphabet
function lettering() {
  if (alphabet) return alphabet
  const data = unzlibSync(Uint8Array.from(atob(atlas), (ch) => ch.charCodeAt(0)))
  const fields = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const map = new Map()
  for (let i = 0; i < data.length;) {
    const key = String.fromCharCode(fields.getUint16(i, true))
    const x = fields.getInt8(i + 2),
      y = fields.getInt8(i + 3),
      w = data[i + 4],
      h = data[i + 5],
      advance = data[i + 6]
    i += 7
    map.set(key, { x, y, w, h, advance, pixels: data.subarray(i, i + w * h) })
    i += w * h
  }
  alphabet = map
  return map
}
const bytes = (n) => new Uint8Array([n >>> 24, n >>> 16, n >>> 8, n])
const crc = new Uint32Array(256).map((_, i) => {
  let n = i
  for (let j = 0; j < 8; j++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0)
  return n
})
function chunk(name, payload = new Uint8Array()) {
  const type = new TextEncoder().encode(name)
  let sum = -1
  for (const data of [type, payload]) for (const b of data) sum = (sum >>> 8) ^ crc[(sum ^ b) & 255]
  return [bytes(payload.length), type, payload, bytes(~sum)]
}
async function encodePNG(w, h, rgba) {
  // PNG Sub filter. CompressionStream runs away from the game's render loop.
  const scan = new Uint8Array(h * (3 * w + 1))
  for (let y = 0, p = 0, i = 0; y < h; y++) {
    scan[i++] = 1
    for (let x = 0; x < w; x++, p += 4) {
      scan[i++] = rgba[p] - (x ? rgba[p - 4] : 0)
      scan[i++] = rgba[p + 1] - (x ? rgba[p - 3] : 0)
      scan[i++] = rgba[p + 2] - (x ? rgba[p - 2] : 0)
    }
  }
  let packed
  try {
    const stream = new Blob([scan]).stream().pipeThrough(new CompressionStream('deflate'))
    packed = new Uint8Array(await new Response(stream).arrayBuffer())
  } catch {
    packed = zlibSync(scan, { level: 3 })
  }
  return new Blob(
    [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      ...chunk('IHDR', new Uint8Array([...bytes(w), ...bytes(h), 8, 2, 0, 0, 0])),
      ...chunk('IDAT', packed),
      ...chunk('IEND'),
    ],
    { type: 'image/png' },
  )
}
export function print(w, h, photo) {
  const font = lettering(),
    buffer = photo.slice()
  function pixel(x, y, c, a = 1) {
    if (x < 0 || x >= w || y < 0 || y >= h || a <= 0) return
    const p = (y * w + x) * 4
    if (a >= 1) {
      buffer[p] = c >> 16
      buffer[p + 1] = (c >> 8) & 255
      buffer[p + 2] = c & 255
    } else {
      buffer[p] += ((c >> 16) - buffer[p]) * a
      buffer[p + 1] += (((c >> 8) & 255) - buffer[p + 1]) * a
      buffer[p + 2] += ((c & 255) - buffer[p + 2]) * a
    }
  }
  function box(x, y, width, height, c, r = 0, a = 1) {
    const end = Math.min(w, Math.ceil(x + width)),
      bottom = Math.min(h, Math.ceil(y + height))
    for (let j = Math.max(0, Math.floor(y)); j < bottom; j++) {
      const dy = Math.max(0, Math.abs(j + 0.5 - y - height / 2) - height / 2 + r)
      for (let i = Math.max(0, Math.floor(x)); i < end; i++) {
        const dx = Math.max(0, Math.abs(i + 0.5 - x - width / 2) - width / 2 + r)
        pixel(i, j, c, r && dx && dy ? a * Math.min(1, r + 0.5 - Math.sqrt(dx * dx + dy * dy)) : a)
      }
    }
  }
  function star(x, y, r, c, phase = 0) {
    const points = Array.from({ length: 10 }, (_, i) => {
      const angle = (i * Math.PI) / 5 + phase,
        size = i % 2 ? r * 0.53 : r
      return [x + size * Math.sin(angle), y - size * Math.cos(angle)]
    })
    for (let j = Math.floor(y - r); j < y + r; j++) {
      const cuts = []
      points.forEach(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % 10]
        if (y1 > j !== y2 > j) cuts.push(x1 + ((x2 - x1) * (j - y1)) / (y2 - y1))
      })
      cuts.sort((a, b) => a - b)
      for (let k = 0; k < cuts.length; k += 2) {
        for (let i = Math.floor(cuts[k]); i < cuts[k + 1]; i++)
          pixel(i, j, c, Math.min(i + 1, cuts[k + 1]) - Math.max(i, cuts[k]))
      }
    }
  }
  function text(str, x, y, em, color, limit = w, align = 'left', spacing = 0) {
    const glyphs = Array.from(String(str), (ch) => font.get(ch) || font.get('?'))
    const length = glyphs.reduce((s, g) => s + g.advance + spacing, 0) - spacing
    const scale = Math.min(em / 100, limit / length)
    // Align the optical centre, including the lower cap height of Baloo.
    const upper = Math.min(...glyphs.map((g) => g.y)),
      lower = Math.max(...glyphs.map((g) => g.y + g.h))
    const base = y - (upper + lower) * 0.5 * scale
    let xpos = x - (align === 'center' ? 0.5 : align === 'right' ? 1 : 0) * length * scale
    for (const g of glyphs) {
      const left = xpos + g.x * scale,
        top = base + g.y * scale
      for (let j = 0; j < g.h * scale; j++) {
        const sy = Math.max(0, (j + 0.5) / scale - 0.5),
          row = Math.min(g.h - 1, Math.floor(sy))
        const u = row * g.w,
          v = Math.min(row + 1, g.h - 1) * g.w,
          fy = sy - row
        for (let i = 0; i < g.w * scale; i++) {
          const sx = Math.max(0, (i + 0.5) / scale - 0.5),
            p = Math.min(g.w - 1, Math.floor(sx))
          const q = Math.min(g.w - 1, p + 1),
            fx = sx - p
          const a = g.pixels[u + p] * (1 - fx) + g.pixels[u + q] * fx
          const b = g.pixels[v + p] * (1 - fx) + g.pixels[v + q] * fx
          pixel(Math.round(left) + i, Math.round(top) + j, color, (a * (1 - fy) + b * fy) / 255)
        }
      }
      xpos += (g.advance + spacing) * scale
    }
    return length * scale
  }
  return { pixel, box, star, text, save: () => encodePNG(w, h, buffer) }
}
