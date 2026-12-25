<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMoney } from '@/shared/composables/useMoney'
import { formatNumber } from '@/shared/lib/format'
import AppButton from '@/shared/ui/AppButton.vue'
import FormField from '@/shared/ui/FormField.vue'
import TextInput from '@/shared/ui/TextInput.vue'
import FilterChip from './FilterChip.vue'

type Range = { min?: number; max?: number }

/** The range is kept in USD; the person types it in the display currency. */
const { min, max } = defineProps<{ label: string } & Range>()
const emit = defineEmits<{ change: [range: Range] }>()

const { symbol, toDisplay, fromDisplay } = useMoney()
const show = (usd: number) => symbol.value + formatNumber(toDisplay(usd))
const text = computed(() => {
  if (min !== undefined && max !== undefined) return `${show(min)} – ${show(max)}`
  if (min !== undefined) return `From ${show(min)}`
  return max === undefined ? undefined : `Up to ${show(max)}`
})

const draft = ref<{ from: number | ''; to: number | '' }>({ from: '', to: '' })
const syncDraft = () => {
  draft.value = {
    from: min === undefined ? '' : toDisplay(min),
    to: max === undefined ? '' : toDisplay(max),
  }
}

function apply() {
  const bounds = [draft.value.from, draft.value.to].map((value) =>
    value === '' ? undefined : fromDisplay(Math.abs(value)),
  )
  const [from, to] = bounds
  const isReversed = from !== undefined && to !== undefined && from > to
  emit('change', isReversed ? { min: to, max: from } : { min: from, max: to })
}
</script>

<template>
  <FilterChip
    :label="label"
    :value="text"
    @clear="emit('change', { min: undefined, max: undefined })"
  >
    <template #default="{ close }">
      <form
        class="grid gap-3.5 p-1.5"
        @vue:before-mount="syncDraft"
        @submit.prevent="(apply(), close())"
      >
        <div class="grid grid-cols-2 gap-3">
          <FormField v-slot="{ field }" label="From">
            <TextInput
              v-bind="field"
              v-model.number="draft.from"
              type="number"
              min="0"
              step="any"
              :prefix="symbol"
              placeholder="0"
            />
          </FormField>
          <FormField v-slot="{ field }" label="To">
            <TextInput
              v-bind="field"
              v-model.number="draft.to"
              type="number"
              min="0"
              step="any"
              :prefix="symbol"
              placeholder="Any"
            />
          </FormField>
        </div>
        <AppButton type="submit" variant="primary">Apply</AppButton>
      </form>
    </template>
  </FilterChip>
</template>
