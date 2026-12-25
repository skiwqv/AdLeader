import { loginInputSchema, userSchema, type LoginInput, type User } from '@adledger/schemas'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { ApiError, request, send } from '@/shared/lib/http'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const canEdit = computed(() => user.value?.role === 'admin')
  let restoring: Promise<void> | null = null

  async function loadUser() {
    try {
      user.value = await request(userSchema, '/auth/me')
    } catch (error) {
      // no session is a normal answer; anything else is shown by the pages themselves
      if (!(error instanceof ApiError)) throw error
    }
  }

  /** Asks the server who is signed in. Runs once, on the first navigation. */
  const restore = () => (restoring ??= loadUser())

  async function login(input: LoginInput) {
    const body = loginInputSchema.parse(input)
    user.value = await request(userSchema, '/auth/login', { method: 'POST', body })
  }

  async function logout() {
    await send('/auth/logout', { method: 'POST' })
    user.value = null
  }

  const forget = () => (user.value = null)

  return { user, canEdit, restore, login, logout, forget }
})
