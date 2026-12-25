<script setup lang="ts">
import { Check, TriangleAlert } from '@lucide/vue'
import { useToasts } from '@/shared/composables/useToasts'

const { toasts } = useToasts()
</script>

<template>
  <Teleport to="body">
    <div
      role="status"
      aria-live="polite"
      class="pointer-events-none fixed right-6 bottom-[76px] z-50 grid justify-items-end gap-2"
    >
      <p
        v-for="toast in toasts"
        :key="toast.id"
        class="flex max-w-95 animate-toast items-center gap-2.5 rounded-xl bg-ink py-3 pr-4 pl-3.5 font-medium text-canvas"
      >
        <component
          :is="toast.tone === 'error' ? TriangleAlert : Check"
          class="size-[18px] shrink-0"
        />
        {{ toast.text }}
      </p>
    </div>
  </Teleport>
</template>
