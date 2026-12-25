<script setup lang="ts">
import { TransitionPresets, usePreferredReducedMotion, useTransition } from '@vueuse/core'
import { computed, onMounted, ref, watch } from 'vue'

const { value, format } = defineProps<{ value: number; format: (value: number) => string }>()

const reducedMotion = usePreferredReducedMotion()
const target = ref(reducedMotion.value === 'reduce' ? value : 0)
onMounted(() => (target.value = value))
watch(
  () => value,
  (next) => (target.value = next),
)

const shown = useTransition(target, {
  duration: 600,
  easing: TransitionPresets.easeOutQuart,
  disabled: computed(() => reducedMotion.value === 'reduce'),
})
</script>

<template>
  <!-- screen readers get the final value, not every frame -->
  <span class="font-display leading-none font-semibold tracking-[-0.015em] whitespace-nowrap">
    <span class="sr-only">{{ format(value) }}</span>
    <span aria-hidden="true">{{ format(shown) }}</span>
  </span>
</template>
