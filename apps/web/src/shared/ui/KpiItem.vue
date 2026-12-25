<script setup lang="ts">
import AnimatedNumber from './AnimatedNumber.vue'
import ColorDot from './ColorDot.vue'

defineProps<{
  label: string
  value: number | null
  format: (value: number) => string
  color?: string
}>()
</script>

<template>
  <div class="grid content-start justify-items-start gap-2">
    <h2 class="flex items-center gap-2 font-medium text-ink-2">
      <ColorDot v-if="color" :color="color" />{{ label }}
    </h2>
    <span v-if="value === null" class="font-display text-[clamp(26px,2.9vw,42px)] font-semibold">
      n/a
    </span>
    <AnimatedNumber v-else :value="value" :format="format" class="text-[clamp(26px,2.9vw,42px)]" />
  </div>
</template>
