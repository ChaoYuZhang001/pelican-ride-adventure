import { division, raceWeek } from '../src/solo.js'
import { valid, verify, version } from '../src/replay.js'

const scopes = ['world', 'country', 'region', 'city']
function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status })
}
const riderId = (s) => typeof s === 'string' && /^[0-9a-f]{16}$/.test(s)
function query(scope, area) {
  return scope === 'world'
    ? { where: '', args: [] }
    : { where: ' AND ' + scope + '=?', args: [area[scope]] }
}
// Ranking queries use numbers of strictly faster finishers, including when a
// personal best falls outside the public first page. No row per board is stored.
async function standings(db, race, me, city, scope) {
  const { week, season } = race
  const own = me
    ? await db
        .prepare(
          `SELECT m.city, s.ticks FROM solo_members m LEFT JOIN solo_marks s
    ON s.rider=m.rider AND s.season=m.season AND s.week=? WHERE m.season=? AND m.rider=?`,
        )
        .bind(week, season, me)
        .first()
    : null
  const area = division(own?.city || city)
  if (!area && scope !== 'world') fail('division')
  const buckets = area ? scopes : ['world']
  const binds = []
  const cols = buckets.map((key, i) => {
    const { where, args } = query(key, area)
    const base = ' FROM solo_marks WHERE week=?' + where
    binds.push(week, ...args)
    const total = '(SELECT COUNT(*)' + base + ') AS total' + i
    if (!own?.ticks) return total
    binds.push(week, ...args, own.ticks)
    return total + ', (SELECT COUNT(*)+1' + base + ' AND ticks<?) AS place' + i
  })
  const stats = await db
    .prepare('SELECT ' + cols.join(','))
    .bind(...binds)
    .first()
  const ranks = buckets.map((k, i) => ({
    scope: k,
    total: stats['total' + i],
    place: stats['place' + i] || 0,
  }))
  const { where, args } = query(scope, area)
  const { results } = await db
    .prepare(
      `SELECT s.rider id,s.ticks,s.city,r.nickname name,r.paint FROM
    (SELECT rider,city,ticks FROM solo_marks WHERE week=?${where} ORDER BY ticks,rider LIMIT 30) s
    JOIN riders r ON r.id=s.rider ORDER BY s.ticks,s.rider`,
    )
    .bind(week, ...args)
    .all()
  let place = 0
  const entries = results.map((r, i) => {
    if (!i || results[i - 1].ticks !== r.ticks) place = i + 1
    return { ...r, place }
  })
  return {
    race,
    scope,
    city: area?.city || '',
    signed: own?.city || '',
    ticks: own?.ticks || 0,
    ranks,
    entries,
  }
}
export async function getSolo(db, q, now = Date.now()) {
  const me = q.get('me') || '',
    city = q.get('city') || '',
    scope = q.get('scope') || 'world',
    ago = q.get('ago') || '0'
  if (me && !riderId(me)) fail('id')
  if (!scopes.includes(scope) || !['0', '1'].includes(ago) || (city && !division(city))) fail('division')
  const race = raceWeek(now, Number(ago))
  if (q.has('rider')) {
    const rider = q.get('rider')
    if (!riderId(rider)) fail('id')
    if (q.get('week') !== race.week) fail('newweek', 409)
    const row = await db
      .prepare(
        'SELECT trace,nickname name,paint FROM solo_marks JOIN riders ON rider=id WHERE week=? AND rider=?',
      )
      .bind(race.week, rider)
      .first()
    if (!row) fail('absent', 404)
    return { run: JSON.parse(row.trace), name: row.name, paint: row.paint }
  }
  return standings(db, race, me, city, scope)
}
export async function submitSolo(db, id, data, checkName, now = Date.now()) {
  const { city, run, name, paint } = data
  const race = raceWeek(now)
  const { season, week, track } = race
  if (data.week !== week) fail('newweek', 409)
  const area = division(city)
  if (!area) fail('division')
  if (!checkName(name) || !Number.isInteger(paint) || paint < 0 || paint > 5) fail('profile')
  if (!valid(run) || run.track !== track) fail('soloRoute')
  const result = verify(run)
  if (!result) fail('mismatch', 422)
  const { ticks } = result
  const trace = JSON.stringify({ version, track, frames: ticks, events: run.events })
  // Eligibility is checked inside the write transaction. Simultaneous first
  // finishes from different tabs cannot move a rider into another division.
  const statements = [
    db
      .prepare(
        `INSERT INTO riders (id,nickname,paint,changed)
    SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM solo_members WHERE season=? AND rider=? AND city<>?)
    ON CONFLICT(id) DO UPDATE SET nickname=excluded.nickname,paint=excluded.paint,changed=excluded.changed
    WHERE nickname<>excluded.nickname OR paint<>excluded.paint`,
      )
      .bind(id, name, paint, now, season, id, city),
    db
      .prepare('INSERT OR IGNORE INTO solo_members(season,rider,city) VALUES(?,?,?)')
      .bind(season, id, city),
    db
      .prepare(
        `INSERT INTO solo_marks(week,rider,season,city,region,country,ticks,trace)
    SELECT ?,rider,season,city,?,?,?,? FROM solo_members WHERE season=? AND rider=? AND city=?
    ON CONFLICT(week,rider) DO UPDATE SET ticks=excluded.ticks,trace=excluded.trace
    WHERE excluded.ticks<solo_marks.ticks`,
      )
      .bind(week, area.region, area.country, ticks, trace, season, id, city),
  ]
  const changes = await db.batch(statements)
  const board = await standings(db, race, id, city, 'world')
  if (board.signed !== city) fail('soloLock', 409)
  return { ...board, id, improved: !!changes[2].meta.changes }
}
