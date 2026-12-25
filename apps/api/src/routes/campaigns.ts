import {
  campaignInputSchema,
  campaignPatchSchema,
  campaignQuerySchema,
  csvOf,
} from '@adledger/schemas'
import { Hono } from 'hono'
import { z } from 'zod'
import {
  campaignOptions,
  createCampaign,
  deleteCampaign,
  getCampaign,
  listCampaigns,
  updateCampaign,
} from '../db/campaigns'
import type { AppEnv } from '../env'
import { notFound, orNotFound } from '../lib/errors'
import { body, filters } from '../lib/validate'

const optionsQuerySchema = z.object({ clientId: csvOf(z.string()).optional() })

export const campaigns = new Hono<AppEnv>()
  .get('/', filters(campaignQuerySchema), async (c) =>
    c.json(await listCampaigns(c.var.db, c.req.valid('query'))),
  )
  .post('/', body(campaignInputSchema), async (c) =>
    c.json(await createCampaign(c.var.db, c.req.valid('json')), 201),
  )
  .get('/options', filters(optionsQuerySchema), async (c) =>
    c.json(await campaignOptions(c.var.db, c.req.valid('query').clientId)),
  )
  .get('/:id', async (c) =>
    c.json(orNotFound(await getCampaign(c.var.db, c.req.param('id')), 'Campaign')),
  )
  .patch('/:id', body(campaignPatchSchema), async (c) => {
    const campaign = await updateCampaign(c.var.db, c.req.param('id'), c.req.valid('json'))
    return c.json(orNotFound(campaign, 'Campaign'))
  })
  .delete('/:id', async (c) => {
    if (!(await deleteCampaign(c.var.db, c.req.param('id')))) throw notFound('Campaign')
    return c.body(null, 204)
  })
