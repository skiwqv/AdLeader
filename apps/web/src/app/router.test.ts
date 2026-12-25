import { flushPromises } from '@vue/test-utils'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'
import { find, openApp, until } from '@/test/mount'
import { server } from '@/test/server'

describe('access', () => {
  it('sends a guest to sign in and brings them back to the same filters', async () => {
    const { router } = await openApp('/clients?country=Germany')
    expect(router.currentRoute.value).toMatchObject({
      name: 'login',
      query: { redirect: '/clients?country=Germany' },
    })
    find('button', 'Continue as Viewer').click()
    await until(() => {
      expect(router.currentRoute.value.fullPath).toBe('/clients?country=Germany')
    })
  })

  it('does not follow a redirect to another site', async () => {
    const { router } = await openApp('/login?redirect=//evil.example')
    find('button', 'Continue as Admin').click()
    await until(() => {
      expect(router.currentRoute.value.name).toBe('dashboard')
    })
  })

  it('keeps a viewer out of forms and hides the buttons', async () => {
    const { router } = await openApp('/campaigns/new', 'viewer')
    expect(router.currentRoute.value.name).toBe('campaigns')
    await until(() => find('td'))
    expect(() => find('a', 'New campaign')).toThrow()
  })

  it('lets an admin create', async () => {
    const { router } = await openApp('/campaigns/new', 'admin')
    expect(router.currentRoute.value.name).toBe('campaign-new')
    expect(find('a', 'New campaign')).toBeTruthy()
  })
})

describe('screen states', () => {
  it('offers a retry after a failure and recovers', async () => {
    server.use(
      http.get('*/api/clients', () => HttpResponse.json(null, { status: 500 }), { once: true }),
    )
    await openApp('/clients', 'viewer')
    const retry = await until(() => find('[role=alert] button', 'Try again'))
    retry.click()
    expect(await until(() => find('td', 'Real estate'))).toBeTruthy()
  })

  it('explains an empty list and clears the filters', async () => {
    const { router } = await openApp('/clients?q=nothing-like-this', 'viewer')
    await until(() => find('h2', 'No clients match these filters'))
    find('button', 'Clear filters').click()
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({})
  })

  it('tells a missing record from a failure', async () => {
    await openApp('/campaigns/nope', 'viewer')
    expect(await until(() => find('h2', 'This page doesn’t exist'))).toBeTruthy()
  })
})
