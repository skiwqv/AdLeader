import type { CampaignInput } from '@adledger/schemas'
import userEvent from '@testing-library/user-event'
import { http } from 'msw/http'
import { describe, expect, it, vi } from 'vitest'
import { field, find, openApp, until } from '@/test/mount'
import { server } from '@/test/server'

const user = userEvent.setup()

async function openForm(path = '/campaigns/new') {
  const app = await openApp(path, 'admin')
  await until(() => field('Name'))
  return app
}
const submit = () => user.click(find('button[type=submit]'))
const errors = () =>
  [...document.querySelectorAll('[role=dialog] .text-danger')].map((e) => e.textContent.trim())

describe('campaign form', () => {
  it('names every problem and sends nothing', async () => {
    const onPost = vi.fn()
    server.use(http.post('*/api/campaigns', onPost))
    await openForm()
    await submit()
    await until(() => {
      expect(errors()).toEqual([
        'Use at least 3 characters',
        'Choose a client',
        'Pick at least one channel',
        'Enter a budget',
      ])
    })
    expect(onPost).not.toHaveBeenCalled()

    await user.type(field('Name'), 'Spring')
    await until(() => {
      expect(errors()).not.toContain('Use at least 3 characters')
    })
  })

  it('creates a campaign and opens it', async () => {
    let sent: CampaignInput | undefined
    server.use(
      http.post('*/api/campaigns', async ({ request }) => {
        sent = (await request.clone().json()) as CampaignInput
      }),
    )
    const { router } = await openForm()
    await user.type(field('Name'), '  Spring launch ')
    await user.click(field('Client'))
    await user.click(await until(() => find('[role=option]', 'Lumen Dental')))
    await user.click(find('label', 'Google'))
    await user.click(find('label', 'TikTok'))
    await user.type(field('Budget'), '12500.5')
    await submit()

    await until(() => {
      expect(router.currentRoute.value.name).toBe('campaign')
    })
    expect(sent).toMatchObject({
      name: 'Spring launch',
      clientId: 'c3',
      channels: ['google', 'tiktok'],
      budget: 12500.5,
      status: 'draft',
    })
    await until(() => find('h1', 'Spring launch'))
  })

  it('asks before throwing away edits', async () => {
    const { router } = await openForm('/campaigns/k1/edit')
    await user.type(field('Name'), ' changed')
    await user.click(find('button', 'Cancel'))
    await user.click(await until(() => find('[role=alertdialog] button', 'Keep editing')))
    expect(router.currentRoute.value.name).toBe('campaign-edit')
    expect(field('Name').value).toMatch(/ changed$/)

    await user.click(find('button', 'Cancel'))
    await user.click(await until(() => find('[role=alertdialog] button', 'Discard')))
    await until(() => {
      expect(router.currentRoute.value.name).toBe('campaign')
    })
  })

  it('closes without questions when nothing changed', async () => {
    const { router } = await openForm()
    await user.click(find('button', 'Cancel'))
    await until(() => {
      expect(router.currentRoute.value.name).toBe('campaigns')
    })
  })
})

describe('client form', () => {
  it('puts a server-side conflict next to its field', async () => {
    await openApp('/clients/c3/edit', 'admin')
    const name = await until(() => field('Company name'))
    await user.clear(name)
    await user.type(name, 'Aurelle')
    await submit()
    await until(() => {
      expect(errors()).toEqual(['A client with this name already exists'])
    })
  })
})
