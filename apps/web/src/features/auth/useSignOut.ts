import { useQueryClient } from '@tanstack/vue-query'
import { useRouter } from 'vue-router'
import { useToasts } from '@/shared/composables/useToasts'
import { useAuthStore } from '@/stores/auth'

export function useSignOut() {
  const auth = useAuthStore()
  const router = useRouter()
  const queryClient = useQueryClient()
  const toasts = useToasts()

  return async () => {
    try {
      await auth.logout()
      await router.push({ name: 'login' })
      queryClient.clear() // the next person must not see cached data
    } catch (error) {
      toasts.error(error)
    }
  }
}
