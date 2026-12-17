import { motifs, safeCourse } from '../src/voyage.js'
import { verify } from '../src/replay.js'
const select =
  'SELECT c.id,c.creator,c.code,c.tag,c.ticks,c.updated,r.nickname name,r.paint,(SELECT COUNT(*) FROM laps WHERE course=c.id) competitors FROM courses c JOIN riders r ON c.creator=r.id '
const good = (id) => typeof id === 'string' && /^[a-f0-9]{16}$/.test(id)
const error = (e = 'route', status = 400) => {
  throw Object.assign(new Error(e), { status })
}
export async function readCourses(db, q) {
  const id = q.get('id'),
    creator = q.get('by')
  if (id) {
    if (!good(id)) error()
    const course = await db
      .prepare(select + 'WHERE c.id=?')
      .bind(id)
      .first()
    if (!course) error('removed', 404)
    const { results } = await db
      .prepare(
        'SELECT l.rider,l.ticks,r.nickname name,r.paint FROM laps l JOIN riders r ON r.id=l.rider WHERE l.course=? ORDER BY l.ticks,l.rider LIMIT 10',
      )
      .bind(id)
      .all()
    const ghost = await db
      .prepare('SELECT trace FROM laps WHERE course=? ORDER BY ticks,rider LIMIT 1')
      .bind(id)
      .first()
    return { ...course, fastest: results, run: ghost ? JSON.parse(ghost.trace) : null }
  }
  if (creator && !good(creator)) error()
  const args = creator ? [creator] : []
  const query =
    select +
    (creator ? 'WHERE c.creator=? ' : '') +
    (q.get('order') === 'top'
      ? 'ORDER BY competitors DESC,c.updated DESC'
      : 'ORDER BY c.updated DESC') +
    ' LIMIT 30'
  const { results } = await db
    .prepare(query)
    .bind(...args)
    .all()
  return { entries: results }
}
export async function submitCourse(db, creator, body, cleanName) {
  const { op, id, tag, code, name, paint, run } = body
  if (op === 'remove' && good(id)) {
    const result = await db
      .prepare('DELETE FROM courses WHERE id=? AND creator=?')
      .bind(id, creator)
      .run()
    if (!result.meta.changes) error('removed', 404)
    return { removed: true }
  }
  if (
    !safeCourse(code) ||
    !cleanName(name) ||
    !Number.isInteger(paint) ||
    paint < 0 ||
    paint > 5 ||
    !Number.isInteger(tag) ||
    !motifs[tag]
  )
    error()
  if (!['make', 'lap'].includes(op) || run?.track !== 'studio-' + code) error()
  const result = verify(run)
  if (!result) error('mismatch', 422)
  const ticks = result.ticks,
    now = Date.now()
  const trace = JSON.stringify({
    version: run.version,
    track: run.track,
    frames: ticks,
    events: run.events,
  })
  const batches = [
    db
      .prepare(
        'INSERT INTO riders(id,nickname,paint,changed) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET nickname=excluded.nickname,paint=excluded.paint,changed=excluded.changed',
      )
      .bind(creator, name, paint, now),
  ]
  let target = id
  if (op === 'make') {
    const own = await db
      .prepare('SELECT id FROM courses WHERE creator=? AND code=?')
      .bind(creator, code)
      .first()
    target = own?.id || crypto.randomUUID().replaceAll('-', '').slice(0, 16)
    if (!own) {
      const total = await db
        .prepare('SELECT COUNT(*) n FROM courses WHERE creator=?')
        .bind(creator)
        .first()
      if (total.n >= 12) error('capacity', 409)
    }
    batches.push(
      db
        .prepare(
          `INSERT INTO courses(id,creator,code,tag,ticks,trace,updated) VALUES(?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET tag=excluded.tag,updated=excluded.updated,ticks=MIN(courses.ticks,excluded.ticks),
     trace=CASE WHEN courses.ticks>excluded.ticks THEN excluded.trace ELSE courses.trace END`,
        )
        .bind(target, creator, code, tag, ticks, trace, now),
    )
  } else {
    if (!good(id)) error()
    const item = await db.prepare('SELECT code FROM courses WHERE id=?').bind(id).first()
    if (!item || item.code !== code) error('removed', 404)
  }
  batches.push(
    db
      .prepare(
        'INSERT INTO laps(course,rider,ticks,trace) VALUES(?,?,?,?) ON CONFLICT(course,rider) DO UPDATE SET ticks=excluded.ticks,trace=excluded.trace WHERE excluded.ticks<laps.ticks',
      )
      .bind(target, creator, ticks, trace),
  )
  const posted = await db.batch(batches)
  return { id: target, ticks, improved: !!posted.at(-1).meta.changes }
}
