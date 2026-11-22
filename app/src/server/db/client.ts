import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { DDL } from './ddl'
import * as schema from './schema'

// Embedded Postgres so the app runs with zero setup. Treat it as Postgres 16.
export const pg = new PGlite()
export const db = drizzle(pg, { schema })

export async function initDb() {
  await pg.exec(DDL)
}

export async function resetDb() {
  await pg.exec('TRUNCATE activity, cards, columns, board_members, boards, users RESTART IDENTITY CASCADE')
}
