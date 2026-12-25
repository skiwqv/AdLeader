<script setup lang="ts">
import { Megaphone, Moon, Plus, Search, Sun } from '@lucide/vue'
import {
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  ListboxContent,
  ListboxFilter,
  ListboxItem,
  ListboxRoot,
} from 'reka-ui'
import { computed, ref, watch, type Component } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { useCampaignOptions } from '@/features/campaigns/api'
import { useClientOptions } from '@/features/clients/api'
import AppAvatar from '@/shared/ui/AppAvatar.vue'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { NAVIGATION } from './navigation'

interface Command {
  id: string
  name: string
  kind: string
  /** no icon means a client: it gets an avatar */
  icon?: Component
  to?: RouteLocationRaw
  run?: () => void
}

const MAX_SHOWN = 12

const isOpen = defineModel<boolean>('open', { required: true })
const router = useRouter()
const auth = useAuthStore()
const settings = useSettingsStore()
const { data: clients } = useClientOptions(isOpen)
const { data: campaigns } = useCampaignOptions(undefined, isOpen)

const search = ref('')
watch(isOpen, () => (search.value = ''))

const basics = computed<Command[]>(() => [
  ...NAVIGATION.map(({ route, name, icon }) => ({
    id: route,
    name,
    kind: 'Page',
    icon,
    to: { name: route },
  })),
  ...(auth.canEdit
    ? [
        {
          id: 'new-campaign',
          name: 'New campaign',
          kind: 'Action',
          icon: Plus,
          to: { name: 'campaign-new' },
        },
        {
          id: 'new-client',
          name: 'New client',
          kind: 'Action',
          icon: Plus,
          to: { name: 'client-new' },
        },
      ]
    : []),
  {
    id: 'theme',
    name: settings.isDark ? 'Switch to light theme' : 'Switch to dark theme',
    kind: 'Action',
    icon: settings.isDark ? Sun : Moon,
    run: settings.toggleTheme,
  },
])

const records = computed<Command[]>(() => [
  ...(clients.value ?? []).map(({ id, name }) => ({
    id: `client-${id}`,
    name,
    kind: 'Client',
    to: { name: 'client', params: { id } },
  })),
  ...(campaigns.value ?? []).map(({ id, name, hint }) => ({
    id: `campaign-${id}`,
    name,
    kind: hint ?? 'Campaign',
    icon: Megaphone,
    to: { name: 'campaign', params: { id } },
  })),
])

const shown = computed(() => {
  const text = search.value.trim().toLowerCase()
  if (!text) return basics.value
  return [...basics.value, ...records.value]
    .filter(({ name, kind }) => `${name} ${kind}`.toLowerCase().includes(text))
    .slice(0, MAX_SHOWN)
})

function choose({ to, run }: Command) {
  isOpen.value = false
  run?.()
  if (to) void router.push(to)
}
</script>

<template>
  <DialogRoot v-model:open="isOpen">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-40 animate-fade bg-scrim" />
      <DialogContent
        :aria-describedby="undefined"
        class="fixed inset-x-0 top-[12vh] z-40 mx-auto w-[min(580px,calc(100vw-32px))] animate-pop rounded-panel bg-raised p-2.5 shadow-float outline-none"
      >
        <DialogTitle class="sr-only">Quick search</DialogTitle>
        <ListboxRoot highlight-on-hover :model-value="undefined">
          <div class="relative mb-2">
            <Search
              class="pointer-events-none absolute top-[15px] left-3.5 size-[18px] text-ink-2"
            />
            <ListboxFilter
              v-model="search"
              auto-focus
              class="field h-12 pl-[42px] text-base dark:bg-track"
              placeholder="Page, client, campaign or action"
              aria-label="Quick search"
            />
          </div>
          <ListboxContent class="max-h-100 overflow-auto" aria-label="Results">
            <ListboxItem
              v-for="command in shown"
              :key="command.id"
              :value="command.id"
              class="flex min-h-[38px] cursor-pointer items-center gap-2.5 rounded-lg px-2.5 outline-none data-highlighted:bg-track"
              @select.prevent="choose(command)"
            >
              <component
                :is="command.icon"
                v-if="command.icon"
                class="size-[18px] shrink-0 text-ink-2"
              />
              <AppAvatar v-else :name="command.name" />
              <span class="flex-1 truncate">{{ command.name }}</span>
              <small class="text-[13px] text-ink-2">{{ command.kind }}</small>
            </ListboxItem>
            <p v-if="!shown.length" class="p-3 text-ink-2">Nothing found. Try part of a name.</p>
          </ListboxContent>
        </ListboxRoot>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
