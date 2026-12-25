<script setup lang="ts">
import AnimatedNumber from '@/shared/ui/AnimatedNumber.vue'
import ColorDot from '@/shared/ui/ColorDot.vue'

defineProps<{
  label: string
  value: number
  format: (value: number) => string
  color?: string
}>()
</script>

<template>
  <div>
    <span class="mb-1.5 flex items-center gap-[7px] whitespace-nowrap text-ink-2">
      <ColorDot v-if="color" :color="color" />{{ label }}
    </span>
    <AnimatedNumber :value="value" :format="format" class="block text-[22px]" />
  </div>
</template>
