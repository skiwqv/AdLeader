import { ref } from 'vue'

export interface Toast {
  id: number
  text: string
  tone: 'success' | 'error'
}

const DURATION_MS = 3600
const toasts = ref<Toast[]>([])
let nextId = 1

function show(text: string, tone: Toast['tone']) {
  const id = nextId++
  toasts.value.push({ id, text, tone })
  setTimeout(() => (toasts.value = toasts.value.filter((toast) => toast.id !== id)), DURATION_MS)
}

export function useToasts() {
  return {
    toasts,
    success: (text: string) => show(text, 'success'),
    error: (error: unknown) =>
      show(error instanceof Error ? error.message : 'Something went wrong. Try again', 'error'),
  }
}
