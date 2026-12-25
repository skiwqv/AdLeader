<script setup lang="ts">
import { SearchX, TriangleAlert } from '@lucide/vue'

/** Empty and error states. The slot holds the way out. */
const {
  tone = 'empty',
  title,
  text,
} = defineProps<{
  tone?: 'empty' | 'error'
  title: string
  text: string
}>()
</script>

<template>
  <div
    class="m-auto grid max-w-110 justify-items-center gap-2 px-5 py-14 text-center"
    :role="tone === 'error' ? 'alert' : undefined"
  >
    <span
      class="mb-2 grid size-13 place-items-center rounded-2xl"
      :class="tone === 'error' ? 'bg-danger/15 text-danger' : 'bg-track text-ink-2'"
    >
      <component :is="tone === 'error' ? TriangleAlert : SearchX" class="size-6" />
    </span>
    <h2 class="font-display text-xl leading-tight font-semibold">{{ title }}</h2>
    <p class="mb-2.5 text-ink-2">{{ text }}</p>
    <slot />
  </div>
</template>
