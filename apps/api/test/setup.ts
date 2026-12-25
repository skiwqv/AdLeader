import { today } from '@adledger/schemas'
import { applyD1Migrations } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { beforeAll } from 'vitest'
import { seedStatements } from '../src/db/demo'
import { CAMPAIGNS } from './helpers'

/** Every test file starts with a real local D1 and the same demo data. */
beforeAll(async () => {
  await applyD1Migrations(env.DB, env.MIGRATIONS)
  const statements = await seedStatements(today(), CAMPAIGNS)
  await env.DB.batch(statements.map((statement) => env.DB.prepare(statement)))
})
