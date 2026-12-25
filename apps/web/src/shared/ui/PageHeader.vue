<script setup lang="ts">
import { ChevronLeft } from '@lucide/vue'
import { useTitle } from '@vueuse/core'
import type { RouteLocationRaw } from 'vue-router'
import AppAvatar from './AppAvatar.vue'

const { title } = defineProps<{
  title: string
  back?: { to: RouteLocationRaw; name: string }
  hasAvatar?: boolean
}>()

useTitle(() => `${title} – AdLedger`)
</script>

<template>
  <header class="flex flex-wrap items-end justify-between gap-x-5 gap-y-2.5 pt-5 pb-4">
    <div class="min-w-0">
      <RouterLink
        v-if="back"
        :to="back.to"
        class="mb-1.5 -ml-1 inline-flex items-center text-ink-2 hover:text-ink"
      >
        <ChevronLeft class="size-[18px]" />{{ back.name }}
      </RouterLink>
      <h1
        class="flex items-center gap-3 font-display text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] text-balance"
      >
        <AppAvatar v-if="hasAvatar" :name="title" is-large />{{ title }}
      </h1>
    </div>
    <div class="flex flex-wrap items-center gap-2"><slot /></div>
  </header>
</template>
