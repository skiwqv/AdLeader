import { QueryClient } from '@tanstack/vue-query'
import { ApiError } from '@/shared/lib/http'

const MAX_RETRIES = 1

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // a 4xx answer will not change by itself, only network and server failures are worth repeating
      retry: (failures, error) =>
        failures < MAX_RETRIES && !(error instanceof ApiError && error.status < 500),
    },
  },
})
