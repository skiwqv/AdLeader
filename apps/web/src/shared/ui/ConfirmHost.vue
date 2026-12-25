<script setup lang="ts">
import {
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from 'reka-ui'
import { useConfirm } from '@/shared/composables/useConfirm'
import AppButton from './AppButton.vue'

const { pending, settle } = useConfirm()
</script>

<template>
  <AlertDialogRoot :open="pending !== null" @update:open="!$event && settle(false)">
    <AlertDialogPortal>
      <AlertDialogOverlay class="fixed inset-0 z-40 animate-fade bg-scrim" />
      <AlertDialogContent
        v-if="pending"
        class="fixed inset-0 z-40 m-auto h-fit w-[min(410px,calc(100vw-32px))] animate-pop rounded-panel bg-panel p-6 shadow-float outline-none"
      >
        <AlertDialogTitle class="font-display text-[21px] leading-tight font-semibold">
          {{ pending.title }}
        </AlertDialogTitle>
        <AlertDialogDescription class="mt-2 mb-6 text-ink-2">
          {{ pending.text }}
        </AlertDialogDescription>
        <div class="flex justify-end gap-2">
          <AlertDialogCancel as-child>
            <AppButton>{{ pending.cancel ?? 'Cancel' }}</AppButton>
          </AlertDialogCancel>
          <!-- a plain button: AlertDialogAction closes the dialog first, which reads as "no" -->
          <AppButton :variant="pending.isDanger ? 'danger' : 'primary'" @click="settle(true)">
            {{ pending.confirm }}
          </AppButton>
        </div>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
</template>
