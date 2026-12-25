<script setup lang="ts">
import type { Channel } from '@adledger/schemas'
import { CHANNEL_LABELS } from '@/shared/lib/labels'

const { channel } = defineProps<{ channel: Channel }>()
</script>

<template>
  <span
    class="pill inline-flex h-[25px] items-center rounded-full px-2.5 text-[13px] font-medium whitespace-nowrap"
    :style="{ '--hue': `var(--ch-${channel})` }"
  >
    {{ CHANNEL_LABELS[channel] }}
  </span>
</template>

<style scoped>
.pill {
  color: color-mix(in oklab, var(--hue) 58%, var(--ink));
  background: color-mix(in srgb, var(--hue) 15%, var(--panel));
}
[data-theme='dark'] .pill {
  background: color-mix(in srgb, var(--hue) 26%, var(--panel));
}
</style>
