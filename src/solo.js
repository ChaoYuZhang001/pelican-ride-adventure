import { weekInfo, dailyMs } from './circuit.js'
import { districts } from './districts.js'

// A single lookup can be done without building the full directory on a Worker.
export function division(city) {
  if (typeof city !== 'string' || !/^(?:[0-9]{4,6}|g[0-9]{1,10})$/.test(city)) return null
  const i = districts.indexOf('|' + city + ';')
  if (i < 0) return null
  const begin = districts.lastIndexOf('\n', i) + 1
  const region = districts.slice(begin, districts.indexOf('|', begin))
  return { city, region, country: region.slice(0, 2) }
}

export const routes = [
  ['0dabcje', '晴帆快线'],
  ['1bjdlca', '樱花溪谷'],
  ['2jdbacd', '萤火林道'],
  ['3lcajbg', '极光雪桥'],
  ['4bdgjec', '霓虹长街'],
  ['5dcbjal', '云端环线'],
]
export function raceWeek(now = Date.now(), ago = 0) {
  const { week, season, round, end } = weekInfo(now - ago * 7 * dailyMs)
  const index = (((season * 4 + round - 1) % routes.length) + routes.length) % routes.length
  const [code, name] = routes[index]
  return {
    week,
    season,
    round,
    end,
    seasonEnd: end + (4 - round) * 7 * dailyMs,
    name,
    track: 'studio-' + code,
  }
}
