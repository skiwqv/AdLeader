<script setup lang="ts">
import { ChevronDown, X } from '@lucide/vue'
import AppPopover from '@/shared/ui/AppPopover.vue'

/** The shared look of a filter: shows its value, opens a panel, clears with one click. */
const { value } = defineProps<{
  label: string
  value?: string
  count?: number
  contentClass?: string
}>()
const emit = defineEmits<{ clear: [] }>()
defineSlots<{ default: (props: { close: () => void }) => unknown }>()
</script>

<template>
  <span
    class="inline-flex rounded-control transition-colors"
    :class="
      value ? 'bg-select shadow-[0_0_0_1.5px_var(--focus)]' : 'bg-panel shadow-ring hover:bg-hover'
    "
  >
    <AppPopover :label="label" :content-class="contentClass">
      <template #trigger>
        <button
          type="button"
          class="group flex h-[38px] items-center gap-1.5 rounded-control pl-3 font-medium whitespace-nowrap max-lg:h-[42px]"
          :class="value ? 'pr-1.5' : 'pr-2.5'"
        >
          <template v-if="value">
            <span class="sr-only">{{ label }}: </span>
            <span class="max-w-44 truncate">{{ value }}</span>
          </template>
          <template v-else>{{ label }}</template>
          <em
            v-if="count && count > 1"
            class="grid h-5 min-w-5 place-items-center rounded-full bg-act px-1 text-[13px] text-act-ink not-italic"
          >
            {{ count }}
          </em>
          <ChevronDown
            v-if="!value"
            class="size-4 text-ink-2 transition-transform group-data-[state=open]:rotate-180"
          />
        </button>
      </template>
      <template #default="{ close }"><slot :close="close" /></template>
    </AppPopover>
    <button
      v-if="value"
      type="button"
      :aria-label="`Clear ${label} filter`"
      class="rounded-control pr-2.5 pl-0.5 text-ink-2 hover:text-ink"
      @click="emit('clear')"
    >
      <X class="size-4" />
    </button>
  </span>
</template>
