import { verify } from '../src/replay.js'
import { weekInfo, relayRoutes, ranks, cityNames, dailyMs } from '../src/circuit.js'
const bad = (type = 'route', status = 400) => {
  throw Object.assign(new Error(type), { status })
}
const idOK = (s) => typeof s === 'string' && /^[0-9a-f]{16}$/.test(s)
const select = `SELECT l.rider id,l.leg,l.ticks,l.seed,t.city,r.nickname name,r.paint
FROM cup_laps l JOIN cup_teams t ON l.rider=t.rider AND t.season=l.season
JOIN riders r ON r.id=l.rider WHERE l.week=? ORDER BY l.ticks,l.rider`
const entries = async (db, week) => (await db.prepare(select).bind(week).all()).results
function onTrack(leg, run) {
  if (!Number.isInteger(leg) || !relayRoutes[leg] || run?.track !== relayRoutes[leg]) bad()
  const rr = verify(run)
  if (!rr) bad('mismatch', 422)
  return [
    rr.ticks,
    JSON.stringify({ version: run.version, track: run.track, frames: run.frames, events: run.events }),
  ]
}
export async function getCup(db, q, now = Date.now()) {
  const active = weekInfo(now)
  const index = Number(q.get('ago') || 0)
  if (!Number.isInteger(index) || index < 0 || index > 12) bad()
  const time = weekInfo(now - index * 7 * dailyMs)
  const me = q.get('me') || '',
    leg = Number(q.get('leg')),
    id = q.get('rider')
  if (id) {
    if (!idOK(id) || !Number.isInteger(leg) || !relayRoutes[leg]) bad()
    const result = await db
      .prepare(
        'SELECT l.trace,r.nickname name FROM cup_laps l JOIN riders r ON r.id=l.rider WHERE week=? AND rider=? AND leg=?',
      )
      .bind(time.week, id, leg)
      .first()
    if (!result) bad('absent', 404)
    return { run: JSON.parse(result.trace), name: result.name, day: active.day }
  }
  const rows = await entries(db, time.week)
  const city = Number(q.get('city') || 0)
  if (!Number.isInteger(city) || !cityNames[city]) bad()
  const signed =
    me && idOK(me)
      ? await db
          .prepare('SELECT city FROM cup_teams WHERE season=? AND rider=?')
          .bind(time.season, me)
          .first()
      : null
  const mine = rows.filter((r) => r.id === me)
  const local = [0, 1, 2].map((k) => rows.filter((o) => o.city === city && o.leg === k).slice(0, 12))
  const teams = ranks(rows)
  const weekPoints = []
  for (let i = 0; i < time.round; i++) {
    const week = weekInfo(time.end - 1 - i * 7 * dailyMs)
    const results = i ? ranks(await entries(db, week.week)) : teams
    const qualified = results.filter((c) => c.ticks)
    if (qualified.length >= 2 && now >= week.end)
      for (const c of qualified) weekPoints.push({ city: c.city, pts: [0, 10, 7, 5, 3, 2][c.rank] })
  }
  const season = cityNames
    .concat('华东联队')
    .map((name, city) => ({
      name,
      city,
      points: weekPoints
        .filter((i) => i.city === city)
        .map((i) => i.pts)
        .sort((a, b) => b - a)
        .slice(0, 3)
        .reduce((a, b) => a + b, 0),
    }))
    .sort((a, b) => b.points - a.points)
  return {
    time,
    day: active.day,
    now,
    ago: index,
    local,
    teams,
    signed: signed?.city ?? -1,
    mine,
    season,
  }
}
export async function getBaton(db, code, now = Date.now()) {
  if (!idOK(code)) bad()
  const { results } = await db
    .prepare(
      'SELECT b.rider id,b.leg,b.ticks,r.nickname name,b.expires FROM batons b JOIN riders r ON r.id=b.rider WHERE b.code=? AND b.expires>? ORDER BY b.leg',
    )
    .bind(code, now)
    .all()
  if (!results.length || results.some((r, i) => r.leg !== i)) bad('batonGone', 404)
  return { code, rows: results, expires: results[0].expires }
}
export async function cupWriter(db, id, data, check, now = Date.now()) {
  const { op, run, city, name, paint, leg, code } = data
  if (op === 'withdraw') {
    await db
      .prepare('DELETE FROM batons WHERE code IN (SELECT code FROM batons WHERE rider=?)')
      .bind(id)
      .run()
    return { ok: true }
  }
  if (!check(name) || !Number.isInteger(paint) || paint < 0 || paint > 5) bad('profile')
  const [ticks, trace] = onTrack(leg, run)
  const reg = db
    .prepare(
      'INSERT INTO riders(id,nickname,paint,changed) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET nickname=excluded.nickname,paint=excluded.paint,changed=excluded.changed',
    )
    .bind(id, name, paint, now)
  if (op === 'baton') {
    if (!idOK(code)) bad()
    const prev = leg ? await getBaton(db, code, now) : null
    if (prev?.rows.some((r) => r.id === id && r.leg !== leg)) bad('already', 409)
    if (prev && prev.rows.length < leg) bad('batonGone', 409)
    const expires = prev?.expires || now + 7 * dailyMs
    await db.batch([
      reg,
      db
        .prepare('INSERT OR IGNORE INTO batons(code,leg,rider,ticks,trace,expires) VALUES(?,?,?,?,?,?)')
        .bind(code, leg, id, ticks, trace, expires),
      db.prepare('DELETE FROM batons WHERE expires<=?').bind(now),
    ])
    const info = await getBaton(db, code, now)
    if (info.rows[leg]?.id !== id) bad('occupied', 409)
    return info
  }
  const { season, week, weekend } = weekInfo(now)
  if (op !== 'cup' || !Number.isInteger(city) || !cityNames[city]) bad()
  if (week !== data.week) bad('newweek', 409)
  if (weekend) {
    const rep = ranks(await entries(db, week)).some((c) =>
      c.team.some((p) => p.id === id && p.leg === leg && p.city === city),
    )
    if (!rep) bad('reserve', 409)
  }
  const team = db
    .prepare('INSERT OR IGNORE INTO cup_teams(season,rider,city) VALUES(?,?,?)')
    .bind(season, id, city)
  const insert = weekend
    ? db
        .prepare('UPDATE cup_laps SET ticks=?,trace=? WHERE week=? AND rider=? AND leg=? AND ticks>?')
        .bind(ticks, trace, week, id, leg, ticks)
    : db
        .prepare(
          `INSERT INTO cup_laps(week,season,rider,leg,seed,ticks,trace) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM cup_teams WHERE rider=? AND season=? AND city=?) ON CONFLICT(week,rider,leg) DO UPDATE SET seed=excluded.seed,ticks=excluded.ticks,trace=excluded.trace WHERE excluded.ticks<cup_laps.ticks`,
        )
        .bind(week, season, id, leg, ticks, ticks, trace, id, season, city)
  const changes = await db.batch([reg, team, insert])
  const current = await db
    .prepare('SELECT city FROM cup_teams WHERE season=? AND rider=?')
    .bind(season, id)
    .first()
  if (current?.city !== city) bad('cityLock', 409)
  return { week, leg, ticks, city, improved: !!changes[2].meta.changes }
}
