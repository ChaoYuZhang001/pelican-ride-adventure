import { hydrate, islandKey } from './harbor.js'
import { motifs, safeCourse } from './voyage.js'
const num = (n) => (Number.isFinite(n) && n >= 0 ? Math.min(n, 1e9) : 0)
export const saveKeys = ['pelican.ride.v1', 'pelican.post.v5', 'pelican.studio.v5', islandKey]
export function portable(raw) {
  if (raw?.format !== 'pico8' || !Array.isArray(raw.items) || raw.items.length !== 4)
    throw Error('format')
  const [ride, mail, studio, island] = raw.items
  if (
    !Array.isArray(ride?.records) ||
    !Array.isArray(mail) ||
    !Array.isArray(studio) ||
    !Array.isArray(island?.places)
  )
    throw Error('data')
  return {
    format: 'pico8',
    items: [
      {
        paint: Number.isInteger(ride.paint) && ride.paint >= 0 && ride.paint < 6 ? ride.paint : 0,
        sound: ride.sound !== false,
        records: ride.records
          .slice(0, 5)
          .map((r) =>
            num(r?.time) ? { time: r.time, score: num(r.score), stars: r.stars & 7 } : null,
          ),
      },
      mail
        .slice(0, 6)
        .map((r) =>
          r?.delivered
            ? {
                delivered: true,
                stars: r.stars & 7,
                stamp: !!r.stamp,
                score: num(r.score),
                ticks: num(r.ticks),
                tricks: num(r.tricks),
              }
            : null,
        ),
      studio
        .slice(0, 3)
        .map((c) =>
          safeCourse(c?.code) && Number.isInteger(c.tag) && motifs[c.tag]
            ? { code: c.code, tag: c.tag }
            : null,
        ),
      hydrate(island),
    ],
  }
}
export function restore(store, raw) {
  const { items } = portable(raw)
  const old = saveKeys.map((k) => store.getItem(k))
  try {
    saveKeys.forEach((k, i) => store.setItem(k, JSON.stringify(items[i])))
  } catch (e) {
    saveKeys.forEach((k, i) => {
      if (store.getItem(k) !== old[i]) old[i] === null ? store.removeItem(k) : store.setItem(k, old[i])
    })
    throw e
  }
}
