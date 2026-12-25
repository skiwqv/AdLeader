import { today } from '@adledger/schemas'
import { app } from './app'
import { resetDemo } from './db/demo'
import type { Env } from './env'

export default {
  fetch: app.fetch,
  scheduled: (_controller, env) => resetDemo(env.DB, today()),
} satisfies ExportedHandler<Env>
