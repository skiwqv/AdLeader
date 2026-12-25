import type { Role } from '@adledger/schemas'
import { DEMO_ACCOUNTS } from '@adledger/schemas'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '@/app/App.vue'
import { installGuards, routes } from '@/app/router'
import { useAuthStore } from '@/stores/auth'

/** Opens the real app at a path, signed in as the given role. */
export async function openApp(path: string, role?: Role) {
  const pinia = createPinia()
  setActivePinia(pinia)
  if (role) await useAuthStore().login(DEMO_ACCOUNTS[role])

  const router = installGuards(createRouter({ history: createMemoryHistory(), routes }))
  await router.push(path)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = mount(App, {
    attachTo: document.body,
    global: {
      plugins: [pinia, router, [VueQueryPlugin, { queryClient }]],
      stubs: { LineChart: true }, // the test DOM has no canvas
    },
  })
  return { wrapper, router }
}

/** Finds an element in the whole document: drawers and popovers live outside the app root. */
export function find(selector: string, text?: string | RegExp): HTMLElement {
  const match = [...document.querySelectorAll<HTMLElement>(selector)].find((element) => {
    const label = `${element.getAttribute('aria-label') ?? ''} ${element.textContent}`.trim()
    return typeof text === 'string' ? label.includes(text) : (text?.test(label) ?? true)
  })
  if (!match) throw new Error(`No "${selector}" with "${String(text ?? '')}"`)
  return match
}

/** The control that a visible label points to. */
export function field(label: string): HTMLInputElement {
  const id = find('label', label).getAttribute('for')
  return document.getElementById(id ?? '') as HTMLInputElement
}

/** Retries until it passes. Pages load lazily, so the first one can take over a second on a busy machine. */
export function until<T>(check: () => T | Promise<T>): Promise<T> {
  return vi.waitFor(check, { timeout: 8000 })
}
