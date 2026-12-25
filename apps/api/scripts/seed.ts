import { mkdir, writeFile } from 'node:fs/promises'
import { today } from '@adledger/schemas'
import { seedStatements } from '../src/db/demo'

/** Writes the demo data to `.wrangler/seed.sql` for `wrangler d1 execute --file`. */
const statements = await seedStatements(today())
await mkdir('.wrangler', { recursive: true })
await writeFile('.wrangler/seed.sql', `${statements.join(';\n')};\n`)
