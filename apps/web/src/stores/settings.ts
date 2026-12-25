import { usePreferredDark, useStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, watch } from 'vue'
import { CURRENCIES, type Currency } from '@/shared/lib/format'

export type ThemePreference = 'light' | 'dark' | 'system'

export const SIDEBAR = { min: 200, max: 360, default: 236, collapsed: 68, collapseBelow: 140 }

export const useSettingsStore = defineStore('settings', () => {
  const theme = useStorage<ThemePreference>('adledger:theme', 'system')
  const storedCurrency = useStorage<Currency>('adledger:currency', 'USD')
  const isSidebarCollapsed = useStorage('adledger:sidebar-collapsed', window.innerWidth < 1120)
  const storedSidebarWidth = useStorage('adledger:sidebar-width', SIDEBAR.default)

  const prefersDark = usePreferredDark()
  const isDark = computed(
    () => theme.value === 'dark' || (theme.value === 'system' && prefersDark.value),
  )
  watch(
    isDark,
    (dark) => {
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    },
    { immediate: true, flush: 'sync' },
  )

  // storage can hold anything, so both values are checked on the way out
  const currency = computed<Currency>({
    get: () => (storedCurrency.value in CURRENCIES ? storedCurrency.value : 'USD'),
    set: (value) => (storedCurrency.value = value),
  })
  const sidebarWidth = computed<number>({
    get: () => storedSidebarWidth.value || SIDEBAR.default,
    set: (value) =>
      (storedSidebarWidth.value = Math.round(Math.min(SIDEBAR.max, Math.max(SIDEBAR.min, value)))),
  })

  function setTheme(value: ThemePreference) {
    const apply = () => (theme.value = value)
    const isAnimated =
      'startViewTransition' in document && !matchMedia('(prefers-reduced-motion: reduce)').matches
    if (isAnimated) document.startViewTransition(apply)
    else apply()
  }

  return {
    theme,
    isDark,
    setTheme,
    toggleTheme: () => setTheme(isDark.value ? 'light' : 'dark'),
    currency,
    isSidebarCollapsed,
    sidebarWidth,
  }
})
