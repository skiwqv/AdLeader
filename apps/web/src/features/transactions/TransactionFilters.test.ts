import { transactionQuerySchema, type TransactionQuery } from '@adledger/schemas'
import { VueQueryPlugin } from '@tanstack/vue-query'
import userEvent from '@testing-library/user-event'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_ACCOUNTS } from '@adledger/schemas'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { field, find, until } from '@/test/mount'
import TransactionFilters from './components/TransactionFilters.vue'

const user = userEvent.setup()

function mountFilters(params: Record<string, string> = {}) {
  const wrapper = mount(TransactionFilters, {
    attachTo: document.body,
    props: { query: transactionQuerySchema.parse(params) },
    global: { plugins: [VueQueryPlugin] },
  })
  const changes = () =>
    (wrapper.emitted<[Partial<TransactionQuery>]>('change') ?? []).map(([change]) => change)
  return { wrapper, changes }
}

describe('TransactionFilters', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    await useAuthStore().login(DEMO_ACCOUNTS.viewer)
  })

  it('switches the type and back to all', async () => {
    const { changes } = mountFilters({ type: 'spend' })
    expect(find('button', 'Spend').getAttribute('aria-pressed')).toBe('true')
    await user.click(find('button', 'Refund'))
    await user.click(find('button', 'All'))
    expect(changes()).toEqual([{ type: 'refund' }, { type: undefined }])
  })

  it('picks a client and drops the campaign of the previous one', async () => {
    const { changes } = mountFilters({ campaignId: 'k1' })
    await user.click(find('button', 'Client'))
    await user.click(await until(() => find('[role=option]', 'Lumen Dental')))
    expect(changes()).toEqual([{ clientId: ['c3'], campaignId: undefined }])
  })

  it('takes amounts in the display currency and stores USD, in the right order', async () => {
    useSettingsStore().currency = 'EUR'
    const { changes } = mountFilters()
    await user.click(find('button', 'Amount'))
    await user.type(field('From'), '900')
    await user.type(field('To'), '90')
    await user.click(find('button', 'Apply'))
    expect(changes()).toEqual([{ min: 100, max: 1000 }])
  })

  it('shows a value from the link and clears it', async () => {
    const { changes } = mountFilters({ min: '1000', from: '2026-01-01', to: '2026-01-31' })
    expect(find('button', 'From $1,000')).toBeTruthy()
    expect(find('button', 'Jan 1 – Jan 31, 2026')).toBeTruthy()
    await user.click(find('button', 'Clear Amount filter'))
    await user.click(find('button', 'Clear Dates filter'))
    expect(changes()).toEqual([
      { min: undefined, max: undefined },
      { from: undefined, to: undefined },
    ])
  })
})
