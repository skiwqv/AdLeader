import {
  addDays,
  today,
  type Campaign,
  type CampaignInput,
  type Client,
  type ClientInput,
  type TransactionList,
} from '@adledger/schemas'
import { env } from 'cloudflare:workers'
import { beforeAll, describe, expect, it } from 'vitest'
import { app } from '../src/app'
import { resetStatements } from '../src/db/demo'
import { CAMPAIGNS, signIn } from './helpers'

const NOW = today()
const CAMPAIGN: CampaignInput = {
  name: 'Spring launch',
  clientId: 'c3',
  channels: ['google', 'tiktok'],
  budget: 12500.5,
  startDate: NOW,
  endDate: addDays(NOW, 30),
  status: 'draft',
}
const CLIENT: ClientInput = {
  name: 'Acme Paper',
  industry: 'Services',
  country: 'Poland',
  contactName: 'Jan Nowak',
  contactEmail: 'jan@acme.example',
}

let admin: Awaited<ReturnType<typeof signIn>>
beforeAll(async () => {
  admin = await signIn('admin')
})

describe('campaigns', () => {
  it('creates, changes and deletes', async () => {
    const created = await admin.send('POST', '/campaigns', CAMPAIGN)
    expect(created.status).toBe(201)
    const campaign = await created.json<Campaign>()
    expect(campaign).toMatchObject({ ...CAMPAIGN, clientName: 'Lumen Dental', spent: 0 })

    const path = `/campaigns/${campaign.id}`
    const patched = await admin.send('PATCH', path, { status: 'active', budget: 9000 })
    expect(await patched.json()).toEqual({ ...campaign, status: 'active', budget: 9000 })

    expect((await admin.send('DELETE', path)).status).toBe(204)
    expect((await admin.send('GET', path)).status).toBe(404)
    expect((await admin.send('DELETE', path)).status).toBe(404)
  })

  it('checks a change together with the stored fields', async () => {
    const response = await admin.send('PATCH', '/campaigns/k1', { endDate: '2020-01-01' })
    expect(response.status).toBe(422)
    expect(await response.json()).toMatchObject({
      error: { details: { endDate: 'The campaign must run for at least 2 days' } },
    })
  })

  it('names the field when the client does not exist', async () => {
    const response = await admin.send('POST', '/campaigns', { ...CAMPAIGN, clientId: 'nobody' })
    expect(response.status).toBe(422)
    expect(await response.json()).toMatchObject({
      error: { details: { clientId: 'Choose a client' } },
    })
  })

  it('keeps the transactions of a deleted campaign', async () => {
    const before = await admin.get<TransactionList>('/transactions?campaignId=k2')
    await admin.send('DELETE', '/campaigns/k2')
    const after = await admin.get<TransactionList>('/transactions?campaignId=k2')
    expect(before.total).toBeGreaterThan(0)
    expect(after).toMatchObject({ total: before.total, totals: before.totals })
    expect(after.items[0]?.campaignName).toBe('Deleted campaign')
  })
})

describe('clients', () => {
  it('creates and changes', async () => {
    const created = await admin.send('POST', '/clients', CLIENT)
    expect(created.status).toBe(201)
    const client = await created.json<Client>()
    expect(client).toMatchObject({ ...CLIENT, createdAt: NOW, spend: 0, roi: null })
    const changed = await admin.send('PATCH', `/clients/${client.id}`, {
      ...CLIENT,
      country: 'Ukraine',
    })
    expect(await changed.json()).toEqual({ ...client, country: 'Ukraine' })
  })

  it('does not allow the same name twice, whatever the case', async () => {
    const taken = { ...CLIENT, name: 'LUMEN dental' }
    for (const response of [
      await admin.send('POST', '/clients', taken),
      await admin.send('PATCH', '/clients/c1', taken),
    ]) {
      expect(response.status).toBe(409)
      expect(await response.json()).toMatchObject({
        error: { code: 'conflict', details: { name: 'A client with this name already exists' } },
      })
    }
  })

  it('answers 404 for an unknown one', async () => {
    expect((await admin.send('PATCH', '/clients/nope', CLIENT)).status).toBe(404)
  })
})

describe('bad requests', () => {
  it('turns broken JSON into the usual error format', async () => {
    const init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' }
    const response = await app.request('/api/auth/login', init, env)
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ error: { code: 'bad_request' } })
  })

  it('refuses a period that would make an endless chart', async () => {
    const response = await admin.send('GET', '/stats/timeseries?from=1000-01-01&to=9999-01-01')
    expect(response.status).toBe(422)
  })

  it('has the usual format for an unknown address', async () => {
    const response = await admin.send('GET', '/nope')
    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ error: { code: 'not_found' } })
  })
})

describe('nightly reset', () => {
  const run = (from: string, to: string) =>
    env.DB.batch(resetStatements(from, to, CAMPAIGNS).map((sql) => env.DB.prepare(sql)))

  it('undoes everything visitors did and moves the dates', async () => {
    const lastDay = () => env.DB.prepare('select max(date) d from transactions').first<string>('d')
    const last = (await lastDay()) ?? ''

    // two clients swap names, a new client gets a campaign of its own, an old one is deleted
    const [first, second] = [
      await admin.get<Client>('/clients/c1'),
      await admin.get<Client>('/clients/c2'),
    ]
    await admin.send('PATCH', '/clients/c1', { ...first, name: 'Temporary' })
    await admin.send('PATCH', '/clients/c2', { ...second, name: first.name })
    await admin.send('PATCH', '/clients/c1', { ...first, name: second.name })
    const extra = await (
      await admin.send('POST', '/clients', { ...CLIENT, name: 'Extra' })
    ).json<Client>()
    await admin.send('POST', '/campaigns', { ...CAMPAIGN, clientId: extra.id })
    await admin.send('PATCH', '/campaigns/k4', { clientId: extra.id })
    await admin.send('DELETE', '/campaigns/k5')

    const tomorrow = addDays(NOW, 1)
    await run(NOW, tomorrow)

    expect(await admin.get('/clients/c1')).toMatchObject({ name: first.name })
    expect(await admin.get('/clients/c2')).toMatchObject({ name: second.name })
    expect(await admin.get('/clients')).toMatchObject({ total: 50 })
    expect(await admin.get('/campaigns')).toMatchObject({ total: CAMPAIGNS })
    expect(await admin.get('/campaigns/k4')).toMatchObject({ clientId: 'c4' })
    expect(await lastDay()).toBe(addDays(last, 1))

    await run(tomorrow, NOW)
    expect(await lastDay()).toBe(last)
  })
})
