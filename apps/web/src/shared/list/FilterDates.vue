<script setup lang="ts">
import { today, type Period } from '@adledger/schemas'
import { computed } from 'vue'
import { pastPresets } from '@/shared/lib/date-presets'
import { formatDay, formatDayRange } from '@/shared/lib/format'
import RangeCalendar from '@/shared/ui/RangeCalendar.vue'
import FilterChip from './FilterChip.vue'

const { from, to } = defineProps<{ label: string; from?: string; to?: string; max?: string }>()
const emit = defineEmits<{ change: [period: Partial<Period>] }>()

const presets = pastPresets(today())
const text = computed(() => {
  if (from && to) return formatDayRange(from, to)
  if (from) return `From ${formatDay(from, true)}`
  return to ? `Up to ${formatDay(to, true)}` : undefined
})
const clear = () => emit('change', { from: undefined, to: undefined })
</script>

<template>
  <FilterChip :label="label" :value="text" content-class="w-auto" @clear="clear">
    <template #default="{ close }">
      <RangeCalendar
        :period="{ from, to }"
        :presets="presets"
        :max="max"
        is-clearable
        @apply="(emit('change', $event), close())"
        @clear="(clear(), close())"
      />
    </template>
  </FilterChip>
</template>
