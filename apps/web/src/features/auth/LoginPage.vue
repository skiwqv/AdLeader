<script setup lang="ts">
import { DEMO_ACCOUNTS, loginInputSchema, type LoginInput, type Role } from '@adledger/schemas'
import { ChevronRight, Eye, EyeOff, Pencil } from '@lucide/vue'
import { useTitle } from '@vueuse/core'
import { useForm } from 'vee-validate'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { lazyValidation } from '@/shared/composables/useRecordForm'
import { toTypedSchema } from '@/shared/lib/typed-schema'
import AppButton from '@/shared/ui/AppButton.vue'
import AppLogo from '@/shared/ui/AppLogo.vue'
import FormField from '@/shared/ui/FormField.vue'
import TextInput from '@/shared/ui/TextInput.vue'
import { useAuthStore } from '@/stores/auth'
import LoginArt from './components/LoginArt.vue'

const DEMO: { role: Role; title: string; text: string; icon: typeof Eye }[] = [
  { role: 'admin', title: 'Continue as Admin', text: 'View and edit everything', icon: Pencil },
  { role: 'viewer', title: 'Continue as Viewer', text: 'Read-only access', icon: Eye },
]

// the only page search engines see, so it is named after the product
useTitle('AdLedger – ad campaign budgets, spend and ROI in one place')
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const isPasswordShown = ref(false)
const isBusy = ref(false)
const failure = ref('')

async function signIn(input: LoginInput) {
  failure.value = ''
  isBusy.value = true
  try {
    await auth.login(input)
    const { redirect } = route.query
    // only paths inside the app: "//host" would leave it
    const isLocal = typeof redirect === 'string' && /^\/(?!\/)/.test(redirect)
    await router.push(isLocal ? redirect : { name: 'dashboard' })
  } catch (error) {
    failure.value = error instanceof Error ? error.message : 'Could not sign in'
  } finally {
    isBusy.value = false
  }
}

const { handleSubmit, defineField, errors } = useForm<LoginInput>({
  validationSchema: toTypedSchema(loginInputSchema),
  initialValues: { email: '', password: '' },
})
const [email, emailAttrs] = defineField('email', lazyValidation)
const [password, passwordAttrs] = defineField('password', lazyValidation)
const onSubmit = handleSubmit(signIn)
</script>

<template>
  <div class="grid min-h-dvh grid-cols-[minmax(0,1.15fr)_minmax(430px,1fr)] p-3 max-md:grid-cols-1">
    <LoginArt class="max-md:hidden" />

    <main class="grid place-items-center px-[clamp(20px,5vw,72px)] py-8">
      <div class="w-full max-w-105">
        <div class="flex items-center gap-[11px] font-display text-[19px] font-semibold">
          <AppLogo />AdLedger
        </div>
        <h1
          class="mt-[30px] mb-3 font-display text-4xl leading-[1.08] font-semibold tracking-[-0.025em] text-balance"
        >
          Every campaign, down to the last dollar
        </h1>
        <p class="mb-7 text-[15px] text-ink-2">
          Budgets, spend, revenue and ROI for every client of your ad agency. Look around the demo,
          no sign-up needed.
        </p>

        <div class="grid gap-2.5">
          <button
            v-for="demo in DEMO"
            :key="demo.role"
            type="button"
            :disabled="isBusy"
            class="group flex items-center gap-3.5 rounded-panel bg-panel p-[13px] pr-4 text-left text-[15px] font-semibold shadow-ring transition hover:bg-select active:scale-[0.985]"
            @click="signIn(DEMO_ACCOUNTS[demo.role])"
          >
            <span
              class="grid size-10 place-items-center rounded-[11px]"
              :class="demo.role === 'admin' ? 'bg-act text-act-ink' : 'bg-track'"
            >
              <component :is="demo.icon" class="size-[18px]" />
            </span>
            <span class="flex-1">
              {{ demo.title }}
              <small class="block text-sm font-normal text-ink-2">{{ demo.text }}</small>
            </span>
            <ChevronRight
              class="size-[18px] text-ink-2 transition-transform group-hover:translate-x-[3px]"
            />
          </button>
        </div>

        <p
          class="mt-6 mb-5 flex items-center gap-3.5 text-ink-2 before:h-px before:flex-1 before:bg-track after:h-px after:flex-1 after:bg-track"
        >
          or sign in with email
        </p>

        <form novalidate class="grid gap-4" @submit="onSubmit">
          <FormField v-slot="{ field }" label="Email" :error="errors.email">
            <TextInput
              v-model="email"
              v-bind="field"
              type="email"
              placeholder="you@company.com"
              autocomplete="username"
              @blur="emailAttrs.onBlur"
            />
          </FormField>
          <FormField v-slot="{ field }" label="Password" :error="errors.password">
            <TextInput
              v-model="password"
              v-bind="field"
              :type="isPasswordShown ? 'text' : 'password'"
              autocomplete="current-password"
              @blur="passwordAttrs.onBlur"
            >
              <AppButton
                variant="ghost"
                size="icon"
                class="absolute top-[5px] right-[5px]"
                aria-label="Show password"
                :aria-pressed="isPasswordShown"
                @click="isPasswordShown = !isPasswordShown"
              >
                <component :is="isPasswordShown ? EyeOff : Eye" />
              </AppButton>
            </TextInput>
          </FormField>
          <p v-if="failure" role="alert" class="text-danger">{{ failure }}</p>
          <AppButton type="submit" variant="primary" size="lg" :disabled="isBusy"
            >Sign in</AppButton
          >
        </form>
      </div>
    </main>
  </div>
</template>
