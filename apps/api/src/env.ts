import type { User } from '@adledger/schemas'
import type { Database } from './db/client'

export interface Env {
  DB: D1Database
  JWT_SECRET: string
}

export interface AppEnv {
  Bindings: Env
  Variables: { db: Database; user: User }
}
