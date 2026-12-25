import { createDb } from '@adledger/demo'
import { today } from '@adledger/schemas'
import { network } from 'virtual:msw'
import { createHandlers } from './handlers'

/** A little latency keeps loading states visible, like on a real network. */
const LATENCY_MS = 180

export async function enableMockApi() {
  network.configure({
    handlers: createHandlers(createDb(today()), LATENCY_MS),
    onUnhandledFrame: 'bypass',
  })
  await network.enable()
}
