<script setup lang="ts">
import { Search } from '@lucide/vue'
import { useDebounceFn, useEventListener } from '@vueuse/core'
import { ref, useTemplateRef, watch } from 'vue'

const { value = '' } = defineProps<{ value?: string; label: string }>()

const emit = defineEmits<{ search: [value: string | undefined] }>()

const DEBOUNCE_MS = 300

const text = ref(value)
const input = useTemplateRef<HTMLInputElement>('input')

const commit = useDebounceFn(() => {
  const next = text.value.trim()
  if (next !== value) emit('search', next || undefined)
}, DEBOUNCE_MS)

// follow the URL (back button, "Clear all") unless the person is still typing the same text
watch(
  () => value,
  (next) => {
    if (next !== text.value.trim()) text.value = next
  },
)

useEventListener('keydown', (event) => {
  const isTyping = (event.target as Element).closest('input, textarea, [role=dialog]')
  if (event.code !== 'Slash' || event.ctrlKey || event.metaKey || event.altKey || isTyping) return
  event.preventDefault()
  input.value?.focus()
})
</script>

<template>
  <div class="relative">
    <Search
      class="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-ink-2"
    />
    <input
      ref="input"
      v-model="text"
      type="search"
      :placeholder="label"
      :aria-label="label"
      maxlength="100"
      class="peer field bg-panel pr-9 pl-[38px] shadow-ring not-focus-visible:border-transparent focus-visible:border-focus max-lg:h-[42px] dark:bg-panel [&::-webkit-search-cancel-button]:hidden"
      @input="commit"
    />
    <kbd
      class="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded-[5px] bg-track px-[7px] py-1 font-sans text-xs leading-none font-medium text-ink-2 peer-placeholder-shown:not-peer-focus:block max-lg:hidden!"
    >
      /
    </kbd>
  </div>
</template>
