<script setup lang="ts">
import { X } from '@lucide/vue'
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'
import AppButton from './AppButton.vue'

/** Side panel. `close` is a request: the parent decides whether to actually close. */
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()

/** In a form the first field is a better start than the close button. */
function focusFirstField(event: Event) {
  const field = (event.target as Element).querySelector<HTMLElement>('form input')
  if (!field) return
  event.preventDefault()
  field.focus()
}
</script>

<template>
  <DialogRoot open @update:open="emit('close')">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-30 animate-fade bg-scrim" />
      <DialogContent
        class="fixed inset-y-2.5 right-2.5 z-30 flex w-[min(470px,calc(100vw-20px))] animate-slide flex-col rounded-panel bg-panel shadow-float outline-none"
        :aria-describedby="undefined"
        @open-auto-focus="focusFirstField"
      >
        <header class="flex items-center justify-between gap-3 py-4 pr-4 pl-6">
          <DialogTitle class="font-display text-[21px] leading-tight font-semibold">
            {{ title }}
          </DialogTitle>
          <DialogClose as-child>
            <AppButton variant="ghost" size="icon" aria-label="Close"><X /></AppButton>
          </DialogClose>
        </header>
        <slot />
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
