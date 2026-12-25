import {
  campaignInputSchema,
  campaignPatchSchema,
  campaignQuerySchema,
  clientInputSchema,
  clientQuerySchema,
  DEMO_ACCOUNTS,
  loginInputSchema,
  parseQuery,
  periodSchema,
  roleSchema,
  timeseriesQuerySchema,
  transactionQuerySchema,
  type LoginInput,
  type User,
} from '@adledger/schemas'
import { http, HttpResponse } from 'msw/http'
import { z } from 'zod'
import { ConflictError, type Db } from './db'

const ACCOUNTS: (User & LoginInput)[] = roleSchema.options.map((role) => ({
  id: role,
  role,
  ...DEMO_ACCOUNTS[role],
}))

const SESSION_KEY = 'adledger:mock-session'

/** Stands in for the httpOnly cookie the real API will set. */
const session = {
  get: () => ACCOUNTS.find((account) => account.id === localStorage.getItem(SESSION_KEY)) ?? null,
  set: (id: string | null) => {
    if (id) localStorage.setItem(SESSION_KEY, id)
    else localStorage.removeItem(SESSION_KEY)
  },
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Record<string, string>,
  ) {
    super(message)
  }
}

const notFound = (what: string) => new HttpError(404, 'not_found', `${what} not found`)

function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error
  if (error instanceof ConflictError)
    return new HttpError(409, 'conflict', error.message, error.details)
  if (error instanceof z.ZodError) {
    const details = Object.fromEntries(error.issues.map((i) => [i.path.join('.'), i.message]))
    return new HttpError(422, 'validation', 'Check the highlighted fields', details)
  }
  throw error
}

interface Context {
  request: Request
  params: Record<string, string | readonly string[] | undefined>
}

/** Wraps a resolver with the access check and the shared error format. */
function endpoint(
  access: 'public' | 'user' | 'admin',
  resolve: (ctx: Context) => unknown,
  latency: number,
) {
  return async (ctx: Context) => {
    if (latency) await new Promise((done) => setTimeout(done, latency))
    try {
      const user = session.get()
      if (access !== 'public' && !user) throw new HttpError(401, 'unauthorized', 'Sign in first')
      if (access === 'admin' && user?.role !== 'admin')
        throw new HttpError(403, 'forbidden', 'Only admins can change data')
      const body = await resolve(ctx)
      if (body instanceof Response) return body
      return body === undefined
        ? new HttpResponse(null, { status: 204 })
        : HttpResponse.json(body as Record<string, unknown>)
    } catch (error) {
      const { status, code, message, details } = toHttpError(error)
      return HttpResponse.json({ error: { code, message, details } }, { status })
    }
  }
}

const queryOf = ({ request }: Context) => Object.fromEntries(new URL(request.url).searchParams)
const idOf = ({ params }: Context) => String(params.id)
const bodyOf = async <T>(schema: z.ZodType<T>, { request }: Context) =>
  schema.parse(await request.json())

const csvCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`

export function createHandlers(db: Db, latency = 0) {
  const user = (resolve: (ctx: Context) => unknown) => endpoint('user', resolve, latency)
  const admin = (resolve: (ctx: Context) => unknown) => endpoint('admin', resolve, latency)
  const anyone = (resolve: (ctx: Context) => unknown) => endpoint('public', resolve, latency)
  const publicUser = ({ id, email, role }: User): User => ({ id, email, role })

  return [
    http.post(
      '*/api/auth/login',
      anyone(async (ctx) => {
        const input = await bodyOf(loginInputSchema, ctx)
        const account = ACCOUNTS.find(
          (a) => a.email === input.email.toLowerCase() && a.password === input.password,
        )
        if (!account) throw new HttpError(401, 'bad_credentials', 'Wrong email or password')
        session.set(account.id)
        return publicUser(account)
      }),
    ),
    http.post(
      '*/api/auth/logout',
      anyone(() => session.set(null)),
    ),
    http.get(
      '*/api/auth/me',
      user(() => publicUser(session.get() as User)),
    ),

    http.get(
      '*/api/transactions/export',
      user((ctx) => {
        const rows = db.filterTransactions(parseQuery(transactionQuerySchema, queryOf(ctx)))
        const header = [
          'Number',
          'Date',
          'Client',
          'Campaign',
          'Channel',
          'Type',
          'Amount, USD',
          'Note',
        ]
        const lines = rows.map((t) => [
          t.id,
          t.date,
          t.clientName,
          t.campaignName,
          t.channel,
          t.type,
          t.amount,
          t.note,
        ])
        const csv = [header, ...lines].map((line) => line.map(csvCell).join(',')).join('\r\n')
        // the BOM makes Excel read the file as UTF-8
        return new HttpResponse(`\uFEFF${csv}`, { headers: { 'Content-Type': 'text/csv' } })
      }),
    ),
    http.get(
      '*/api/transactions',
      user((ctx) => db.listTransactions(parseQuery(transactionQuerySchema, queryOf(ctx)))),
    ),

    http.get(
      '*/api/campaigns/options',
      user((ctx) => db.campaignOptions(queryOf(ctx).clientId?.split(','))),
    ),
    http.get(
      '*/api/campaigns',
      user((ctx) => db.listCampaigns(parseQuery(campaignQuerySchema, queryOf(ctx)))),
    ),
    http.post(
      '*/api/campaigns',
      admin(async (ctx) => db.createCampaign(await bodyOf(campaignInputSchema, ctx))),
    ),
    http.get(
      '*/api/campaigns/:id',
      user((ctx) => {
        const campaign = db.getCampaign(idOf(ctx))
        if (!campaign) throw notFound('Campaign')
        return campaign
      }),
    ),
    http.patch(
      '*/api/campaigns/:id',
      admin(async (ctx) => {
        const campaign = db.updateCampaign(idOf(ctx), await bodyOf(campaignPatchSchema, ctx))
        if (!campaign) throw notFound('Campaign')
        return campaign
      }),
    ),
    http.delete(
      '*/api/campaigns/:id',
      admin((ctx) => {
        if (!db.deleteCampaign(idOf(ctx))) throw notFound('Campaign')
      }),
    ),

    http.get(
      '*/api/clients/options',
      user(() => db.clientOptions()),
    ),
    http.get(
      '*/api/clients/facets',
      user(() => db.clientFacets()),
    ),
    http.get(
      '*/api/clients',
      user((ctx) => db.listClients(parseQuery(clientQuerySchema, queryOf(ctx)))),
    ),
    http.post(
      '*/api/clients',
      admin(async (ctx) => db.createClient(await bodyOf(clientInputSchema, ctx))),
    ),
    http.get(
      '*/api/clients/:id',
      user((ctx) => {
        const client = db.getClient(idOf(ctx))
        if (!client) throw notFound('Client')
        return client
      }),
    ),
    http.patch(
      '*/api/clients/:id',
      admin(async (ctx) => {
        const client = db.updateClient(idOf(ctx), await bodyOf(clientInputSchema, ctx))
        if (!client) throw notFound('Client')
        return client
      }),
    ),

    http.get(
      '*/api/stats/summary',
      user((ctx) => db.summary(periodSchema.parse(queryOf(ctx)))),
    ),
    http.get(
      '*/api/stats/timeseries',
      user((ctx) => db.timeseries(timeseriesQuerySchema.parse(queryOf(ctx)))),
    ),
    http.get(
      '*/api/stats/by-channel',
      user((ctx) => db.byChannel(periodSchema.parse(queryOf(ctx)))),
    ),
    http.get(
      '*/api/stats/top-clients',
      user((ctx) => db.topClients(periodSchema.parse(queryOf(ctx)))),
    ),
  ]
}
