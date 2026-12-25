<script setup lang="ts">
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui'

const { contentClass = 'w-[300px] p-2' } = defineProps<{ label: string; contentClass?: string }>()
const isOpen = defineModel<boolean>('open', { default: false })
defineSlots<{ trigger: () => unknown; default: (props: { close: () => void }) => unknown }>()
</script>

<template>
  <PopoverRoot v-model:open="isOpen">
    <PopoverTrigger as-child><slot name="trigger" /></PopoverTrigger>
    <PopoverPortal>
      <PopoverContent
        :aria-label="label"
        align="start"
        :side-offset="6"
        :collision-padding="8"
        class="z-50 max-h-(--reka-popover-content-available-height) max-w-[calc(100vw-16px)] animate-pop overflow-auto rounded-[14px] bg-raised shadow-float outline-none"
        :class="contentClass"
      >
        <slot :close="() => (isOpen = false)" />
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
