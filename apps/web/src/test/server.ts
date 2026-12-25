import { createDb } from '@adledger/demo'
import { setupServer } from 'msw/node'
import { createHandlers } from '@/mocks/handlers'

export const TODAY = '2026-12-25'

/** The same mock API as in the browser, with fewer campaigns and a fixed date. */
export const db = createDb(TODAY, 60)
export const server = setupServer(...createHandlers(db))
