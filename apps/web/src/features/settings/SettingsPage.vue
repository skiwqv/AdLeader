<script setup lang="ts">
import { LogOut } from '@lucide/vue'
import { useSignOut } from '@/features/auth/useSignOut'
import { CURRENCIES, type Currency } from '@/shared/lib/format'
import { ROLE_LABELS } from '@/shared/lib/labels'
import AppButton from '@/shared/ui/AppButton.vue'
import PageHeader from '@/shared/ui/PageHeader.vue'
import SegmentedControl from '@/shared/ui/SegmentedControl.vue'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore, type ThemePreference } from '@/stores/settings'
import SettingsRow from './SettingsRow.vue'

const THEMES: { id: ThemePreference; name: string }[] = [
  { id: 'light', name: 'Light' },
  { id: 'dark', name: 'Dark' },
  { id: 'system', name: 'System' },
]
const currencies = (Object.keys(CURRENCIES) as Currency[]).map((id) => ({ id, name: id }))

const settings = useSettingsStore()
const auth = useAuthStore()
const signOut = useSignOut()
</script>

<template>
  <PageHeader title="Settings" />
  <div class="max-w-215 rounded-panel border border-line bg-panel px-5.5 py-1">
    <SettingsRow title="Theme" text="System follows your device settings.">
      <SegmentedControl
        :model-value="settings.theme"
        label="Theme"
        :options="THEMES"
        @update:model-value="$event && settings.setTheme($event)"
      />
    </SettingsRow>
    <SettingsRow
      title="Display currency"
      text="Amounts are stored in USD and converted at sample rates."
    >
      <SegmentedControl v-model="settings.currency" label="Currency" :options="currencies" />
    </SettingsRow>
    <SettingsRow
      v-if="auth.user"
      title="Account"
      :text="`${auth.user.email}, ${ROLE_LABELS[auth.user.role].hint.toLowerCase()}`"
    >
      <AppButton @click="signOut"><LogOut />Sign out</AppButton>
    </SettingsRow>
  </div>
</template>
