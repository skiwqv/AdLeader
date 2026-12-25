import '@fontsource-variable/geist'
import '@fontsource/funnel-display/600.css'
import './styles/main.css'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { setUnauthorizedHandler } from '@/shared/lib/http'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import App from './App.vue'
import { queryClient } from './query-client'
import { router } from './router'

async function start() {
  if (import.meta.env.VITE_API !== 'real') {
    const { enableMockApi } = await import('@/mocks/browser')
    await enableMockApi()
  }

  const app = createApp(App).use(createPinia()).use(VueQueryPlugin, { queryClient })

  useSettingsStore() // applies the theme, also on the sign-in page
  const auth = useAuthStore()
  setUnauthorizedHandler(() => {
    if (!auth.user) return
    auth.forget()
    void router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
  })

  app.use(router).mount('#app')
}

void start()
