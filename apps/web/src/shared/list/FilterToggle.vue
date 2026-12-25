<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{ label: string; icon: Component }>()
const model = defineModel<true | undefined>({ required: true })
</script>

<template>
  <button
    type="button"
    :aria-pressed="model ?? false"
    class="flex h-[38px] items-center gap-1.5 rounded-control bg-panel px-3 font-medium whitespace-nowrap shadow-ring transition-colors hover:bg-hover aria-pressed:bg-select aria-pressed:shadow-[0_0_0_1.5px_var(--focus)] max-lg:h-[42px]"
    @click="model = model ? undefined : true"
  >
    <component :is="icon" class="size-[18px] text-ink-2" />{{ label }}
  </button>
</template>
