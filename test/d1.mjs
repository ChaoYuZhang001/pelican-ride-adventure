// Exercise the production Worker against an isolated in-memory SQLite database.
// Only the D1 prepared-statement API used by the Worker is adapted here.
import { readFileSync } from 'node:fs'
export async function fixture() {
  const { DatabaseSync } = await import('node:sqlite')
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('../server/schema.sql', import.meta.url), 'utf8'))
  return {
    prepare(sql) {
      const statement = db.prepare(sql)
      return {
        bind(...args) {
          return {
            first: () => statement.get(...args),
            all: () => ({ results: statement.all(...args) }),
            run: () => ({ meta: statement.run(...args) }),
          }
        },
      }
    },
    batch(items) {
      db.exec('BEGIN')
      try {
        const changes = items.map((s) => s.run())
        db.exec('COMMIT')
        return changes
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
    close: () => db.close(),
  }
}
