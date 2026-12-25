<script setup lang="ts" generic="T extends string">
import { computed } from 'vue'
import type { UiOption } from '@/shared/ui/option'
import OptionList from '@/shared/ui/OptionList.vue'
import FilterChip from './FilterChip.vue'

const { label, options } = defineProps<{
  label: string
  options: UiOption<T>[]
  hasAvatars?: boolean
}>()
const model = defineModel<T[] | undefined>({ required: true })

const text = computed(() => {
  if (!model.value?.length) return undefined
  const [first] = model.value
  // names load separately, so the label stands in until they arrive
  return model.value.length === 1
    ? (options.find((option) => option.id === first)?.name ?? label)
    : label
})
</script>

<template>
  <FilterChip :label="label" :value="text" :count="model?.length" @clear="model = undefined">
    <OptionList
      :label="label"
      :options="options"
      :selected="model ?? []"
      :has-avatars="hasAvatars"
      is-multiple
      @select="model = $event.length ? $event : undefined"
    />
  </FilterChip>
</template>
