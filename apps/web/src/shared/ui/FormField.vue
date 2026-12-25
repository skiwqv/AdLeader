<script setup lang="ts">
import { computed, useId } from 'vue'

const { error, hint } = defineProps<{ label: string; error?: string; hint?: string }>()
defineSlots<{
  default: (props: {
    field: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }
  }) => unknown
}>()

const id = useId()
const field = computed(() => ({
  id,
  'aria-invalid': Boolean(error),
  'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
}))
</script>

<template>
  <div class="grid min-w-0 gap-[7px]">
    <!-- eslint-disable-next-line vuejs-accessibility/label-has-for -- the control gets this id through the slot -->
    <label :for="id" class="font-medium">{{ label }}</label>
    <slot :field="field" />
    <p v-if="error" :id="`${id}-error`" class="animate-nudge text-danger">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-hint`" class="text-ink-2">{{ hint }}</p>
  </div>
</template>
