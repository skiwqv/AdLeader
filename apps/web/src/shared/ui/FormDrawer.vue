<script setup lang="ts">
import { useUnsavedGuard } from '@/shared/composables/useUnsavedGuard'
import AppButton from './AppButton.vue'
import AppDrawer from './AppDrawer.vue'

const { isDirty } = defineProps<{
  title: string
  submitLabel: string
  isDirty: boolean
  isSaving: boolean
}>()
const emit = defineEmits<{ submit: []; close: [] }>()

// closing is a navigation, so the guard covers the buttons, Escape and the browser's Back alike
useUnsavedGuard(() => isDirty)
</script>

<template>
  <AppDrawer :title="title" @close="emit('close')">
    <form novalidate class="flex min-h-0 flex-1 flex-col" @submit.prevent="emit('submit')">
      <div class="grid flex-1 content-start gap-5 overflow-y-auto px-6 pt-2 pb-6"><slot /></div>
      <footer class="flex items-center justify-end gap-2 border-t border-line py-3.5 pr-5 pl-6">
        <span v-if="isDirty" class="mr-auto font-medium text-refund-ink">Unsaved changes</span>
        <AppButton @click="emit('close')">Cancel</AppButton>
        <AppButton type="submit" variant="primary" :disabled="isSaving">{{
          submitLabel
        }}</AppButton>
      </footer>
    </form>
  </AppDrawer>
</template>
