import { districts } from './districts.js'
let atlas
const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f\s'’.-]/g, '')
    .toLowerCase()
export function directory() {
  if (atlas) return atlas
  const cities = new Map(),
    regions = new Map(),
    countries = new Map()
  let names
  try {
    names = new Intl.DisplayNames(['zh-CN'], { type: 'region' })
  } catch {}
  for (const line of districts.split('\n')) {
    const [region, province, ...rows] = line.split('|'),
      country = region.slice(0, 2)
    if (!countries.has(country)) {
      const name = country === 'CN' ? '中国' : names?.of(country) || country
      countries.set(country, { code: country, name, regions: [] })
    }
    const nation = countries.get(country)
    const group = { code: region, name: province, cities: [] }
    regions.set(region, group)
    nation.regions.push(group)
    for (const row of rows) {
      const [id, name, x, y, alias = ''] = row.split(';')
      const city = {
        id,
        name,
        region,
        country,
        province,
        nation: nation.name,
        lat: Number(x) / 1000,
        lon: Number(y) / 1000,
        alias,
      }
      city.keys = [
        name,
        alias,
        province,
        nation.name,
        nation.name + province + name,
        province + name,
      ].map(fold)
      group.cities.push(city)
      cities.set(id, city)
    }
  }
  return (atlas = { cities, regions, countries })
}
export function searchPlaces(input, limit = 8) {
  const term = fold(input)
  if (!term) return []
  const hits = []
  for (const city of directory().cities.values()) {
    const [name, alias, province, nation, combined, local] = city.keys
    const score =
      name === term || alias === term
        ? 0
        : name.startsWith(term) || alias.startsWith(term)
          ? 1
          : name.includes(term) || alias.includes(term)
            ? 2
            : province.startsWith(term) || nation.startsWith(term)
              ? 3
              : combined.includes(term) || local.includes(term)
                ? 4
                : 5
    if (score < 5) hits.push({ city, score })
  }
  return hits
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((v) => v.city)
}
const rad = Math.PI / 180
export function recommend({ latitude: lat, longitude: lon, accuracy }) {
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180 ||
    accuracy > 120000
  )
    return null
  let nearest = null,
    min = Infinity
  for (const city of directory().cities.values()) {
    const a =
      Math.sin(((lat - city.lat) * rad) / 2) ** 2 +
      Math.cos(lat * rad) * Math.cos(city.lat * rad) * Math.sin(((lon - city.lon) * rad) / 2) ** 2
    if (a < min) {
      nearest = city
      min = a
    }
  }
  return min <= Math.sin(150 / 12742) ** 2 ? nearest : null
}
