import { clientInputSchema, clientQuerySchema } from '@adledger/schemas'
import { Hono } from 'hono'
import {
  clientFacets,
  clientOptions,
  createClient,
  getClient,
  listClients,
  updateClient,
} from '../db/clients'
import type { AppEnv } from '../env'
import { orNotFound } from '../lib/errors'
import { body, filters } from '../lib/validate'

export const clients = new Hono<AppEnv>()
  .get('/', filters(clientQuerySchema), async (c) =>
    c.json(await listClients(c.var.db, c.req.valid('query'))),
  )
  .post('/', body(clientInputSchema), async (c) =>
    c.json(await createClient(c.var.db, c.req.valid('json')), 201),
  )
  .get('/options', async (c) => c.json(await clientOptions(c.var.db)))
  .get('/facets', async (c) => c.json(await clientFacets(c.var.db)))
  .get('/:id', async (c) =>
    c.json(orNotFound(await getClient(c.var.db, c.req.param('id')), 'Client')),
  )
  .patch('/:id', body(clientInputSchema), async (c) => {
    const client = await updateClient(c.var.db, c.req.param('id'), c.req.valid('json'))
    return c.json(orNotFound(client, 'Client'))
  })
