<script setup lang="ts" generic="T extends string">
import { ChevronDown } from '@lucide/vue'
import { computed } from 'vue'
import AppAvatar from './AppAvatar.vue'
import AppPopover from './AppPopover.vue'
import type { UiOption } from './option'
import OptionList from './OptionList.vue'

const { options, placeholder = 'Choose' } = defineProps<{
  label: string
  options: UiOption<T>[]
  placeholder?: string
  hasAvatars?: boolean
}>()
defineOptions({ inheritAttrs: false })
const model = defineModel<T | ''>({ required: true })
const current = computed(() => options.find((option) => option.id === model.value))
</script>

<template>
  <AppPopover :label="label" content-class="w-(--reka-popover-trigger-width) min-w-60 p-2">
    <template #trigger>
      <button
        v-bind="$attrs"
        type="button"
        class="group flex field h-11 items-center gap-2 text-left text-[15px]"
      >
        <AppAvatar v-if="hasAvatars && current" :name="current.name" />
        <span class="flex-1 truncate" :class="{ 'text-ink-2': !current }">
          {{ current?.name ?? placeholder }}
        </span>
        <ChevronDown
          class="size-4 text-ink-2 transition-transform group-data-[state=open]:rotate-180"
        />
      </button>
    </template>
    <template #default="{ close }">
      <OptionList
        :label="label"
        :options="options"
        :selected="current ? [current.id] : []"
        :has-avatars="hasAvatars"
        @pick="((model = $event), close())"
      />
    </template>
  </AppPopover>
</template>
