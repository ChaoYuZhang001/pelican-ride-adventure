import { districts } from './districts.js'
import { locale } from './i18n.js'
import places from './places.json' with { type: 'json' }

let atlas, builtFor
function display(code, original) {
  const options = places[code]
  if (locale === 'zh-CN' || !options) return original
  return options[locale] || options.en || original
}
const fold = (s) =>
  s
    .normalize('NFKD')
    .replaceAll('臺', '台')
    .replace(/[\u0300-\u036f\s'’.-]/g, '')
    .toLowerCase()
export function directory() {
  if (atlas && builtFor === locale) return atlas
  const cities = new Map(),
    regions = new Map(),
    countries = new Map()
  let names
  try {
    names = new Intl.DisplayNames([locale], { type: 'region' })
  } catch {}
  for (const line of districts.split('\n')) {
    const [region, sourceProvince, ...rows] = line.split('|'),
      country = region.slice(0, 2),
      province = display(region, sourceProvince)
    if (!countries.has(country)) {
      const name = names?.of(country) || country
      countries.set(country, { code: country, name, regions: [] })
    }
    const nation = countries.get(country)
    const group = { code: region, name: province, cities: [] }
    regions.set(region, group)
    nation.regions.push(group)
    for (const row of rows) {
      const [id, sourceName, x, y, alias = ''] = row.split(';')
      const name = display(id, sourceName)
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
      // Search all known spellings independently of the selected interface language.
      city.keys = [
        ...new Set([sourceName, alias, ...Object.values(places[id] || {})].filter(Boolean).map(fold)),
      ]
      city.areas = [province, nation.name, sourceProvince, ...Object.values(places[region] || {})].map(
        fold,
      )
      city.full = [nation.name + province + name, sourceProvince + sourceName].map(fold)
      group.cities.push(city)
      cities.set(id, city)
    }
  }
  builtFor = locale
  return (atlas = { cities, regions, countries })
}
export function searchPlaces(input, limit = 8) {
  const term = fold(input)
  if (!term) return []
  const hits = []
  for (const city of directory().cities.values()) {
    const score = city.keys.includes(term)
      ? 0
      : city.keys.some((k) => k.startsWith(term))
        ? 1
        : city.keys.some((k) => k.includes(term))
          ? 2
          : city.areas.some((k) => k.startsWith(term))
            ? 3
            : city.full.some((k) => k.includes(term))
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
