import { tr, localized } from './i18n.js'
// UTC+8, four-week seasons. All riders use the same versioned three routes.
import { dayKey } from './course.js'
export const cityNames = localized(() => [tr('杭州'), tr('上海'), tr('南京'), tr('宁波')])
export const relayRoutes = ['studio-1bdac', 'studio-4jdgc', 'studio-0aijb']
export const relayNames = localized(() => [tr('樱花溪桥'), tr('霓虹渡口'), tr('晴帆灯塔')])
export const dailyMs = 86400000
export function weekInfo(time = Date.now()) {
  const day = dayKey(time)
  const local = Date.parse(day + 'T00:00:00+08:00')
  const weekday = (new Date(local + 8 * 3600000).getUTCDay() + 6) % 7
  const monday = local - weekday * dailyMs
  const round = Math.floor((monday - Date.parse('2026-01-05T00:00:00+08:00')) / dailyMs / 7)
  return {
    day,
    week: dayKey(monday),
    weekend: weekday >= 5,
    season: Math.floor(round / 4),
    round: (((round % 4) + 4) % 4) + 1,
    cutoff: monday + 5 * dailyMs,
    end: monday + 7 * dailyMs,
  }
}
export function lineup(rows) {
  const sorted = (k) =>
    rows
      .filter((r) => r.leg === k)
      .sort((a, b) => a.ticks - b.ticks || a.id.localeCompare(b.id))
      .slice(0, 3)
  // For each leg at most two candidates can be taken by the other two legs.
  const legs = [0, 1, 2].map(sorted)
  let best = null
  for (let a of legs[0])
    for (let b of legs[1])
      for (let c of legs[2]) {
        if (a.id === b.id || b.id === c.id || a.id === c.id) continue
        const ticks = a.ticks + b.ticks + c.ticks
        if (!best || ticks < best.ticks) best = { ticks, team: [a, b, c] }
      }
  return best
}
export function ranks(rows) {
  const clubs = cityNames.map((name, city) => {
    const club = rows.filter((o) => o.city === city)
    const pick = lineup(club.map((o) => ({ ...o, ticks: o.seed })))
    const team = pick?.team.map((o) => club.find((c) => c.id === o.id && c.leg === o.leg)) || []
    return {
      city,
      name,
      lights: new Set(club.map((a) => a.id)).size,
      team,
      ticks: team.length ? team.reduce((sum, c) => sum + c.ticks, 0) : 0,
    }
  })
  const small = clubs.filter((o) => !o.ticks && o.lights)
  if (small.length > 1) {
    const pool = rows.filter((o) => small.some((c) => c.city === o.city))
    const pick = lineup(pool.map((o) => ({ ...o, ticks: o.seed })))
    if (pick) {
      const team = pick.team.map((o) => pool.find((c) => c.id === o.id && c.leg === o.leg))
      clubs.push({
        city: 4,
        name: tr('华东联队'),
        lights: small.reduce((n, o) => n + o.lights, 0),
        team,
        ticks: team.reduce((n, o) => n + o.ticks, 0),
      })
    }
  }
  clubs.sort((a, b) => (a.ticks || Infinity) - (b.ticks || Infinity))
  return clubs.map((c) => ({
    ...c,
    rank: c.ticks ? clubs.findIndex((t) => t.ticks === c.ticks) + 1 : 0,
  }))
}
