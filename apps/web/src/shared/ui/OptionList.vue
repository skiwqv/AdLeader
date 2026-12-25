<script setup lang="ts" generic="T extends string">
import { Check, Search } from '@lucide/vue'
import { ListboxContent, ListboxFilter, ListboxItem, ListboxRoot } from 'reka-ui'
import { computed, ref } from 'vue'
import AppAvatar from './AppAvatar.vue'
import type { UiOption } from './option'

const { options, selected, isMultiple, hasAvatars } = defineProps<{
  label: string
  options: UiOption<T>[]
  selected: T[]
  isMultiple?: boolean
  hasAvatars?: boolean
}>()
const emit = defineEmits<{ select: [ids: T[]]; pick: [id: T] }>()

const SEARCH_FROM = 9
const isSearchable = computed(() => options.length >= SEARCH_FROM)
const search = ref('')
const shown = computed(() => {
  const text = search.value.trim().toLowerCase()
  return text
    ? options.filter((option) => `${option.name} ${option.hint ?? ''}`.toLowerCase().includes(text))
    : options
})

function pick(id: T) {
  emit('pick', id)
  if (!isMultiple) return
  emit('select', selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
}
</script>

<template>
  <ListboxRoot :model-value="selected" multiple highlight-on-hover>
    <div v-if="isSearchable" class="relative mb-2">
      <Search class="pointer-events-none absolute top-2.5 left-3 size-[18px] text-ink-2" />
      <ListboxFilter
        v-model="search"
        auto-focus
        class="field pl-[38px] dark:bg-track"
        placeholder="Search"
        :aria-label="`Search: ${label}`"
      />
    </div>
    <ListboxContent class="max-h-74 overflow-auto outline-none" :aria-label="label">
      <ListboxItem
        v-for="option in shown"
        :key="option.id"
        :value="option.id"
        class="flex min-h-[38px] cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1 outline-none data-highlighted:bg-track"
        @select.prevent="pick(option.id)"
      >
        <span
          v-if="isMultiple"
          class="grid size-[18px] shrink-0 place-items-center rounded-[5px] border-[1.5px] transition-colors"
          :class="
            selected.includes(option.id)
              ? 'border-act bg-act text-act-ink'
              : 'border-line-2 text-transparent'
          "
        >
          <Check class="size-3.5 stroke-3" />
        </span>
        <AppAvatar v-if="hasAvatars" :name="option.name" />
        <component :is="option.icon" v-if="option.icon" class="size-[18px] shrink-0 text-ink-2" />
        <span class="min-w-0 flex-1">
          {{ option.name }}
          <small v-if="option.hint" class="block text-[13px] leading-tight text-ink-2">
            {{ option.hint }}
          </small>
        </span>
        <Check
          v-if="!isMultiple && selected.includes(option.id)"
          class="size-[18px] shrink-0 text-focus"
        />
      </ListboxItem>
      <p v-if="!shown.length" class="p-3 text-ink-2">No matches. Check the spelling.</p>
    </ListboxContent>
  </ListboxRoot>
</template>
