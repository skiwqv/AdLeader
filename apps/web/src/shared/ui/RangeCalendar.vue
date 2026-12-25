<script setup lang="ts">
import { type Period, today } from '@adledger/schemas'
import { parseDate, type DateValue } from '@internationalized/date'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { useMediaQuery } from '@vueuse/core'
import {
  RangeCalendarCell,
  RangeCalendarCellTrigger,
  RangeCalendarGrid,
  RangeCalendarGridBody,
  RangeCalendarGridHead,
  RangeCalendarGridRow,
  RangeCalendarHeadCell,
  RangeCalendarNext,
  RangeCalendarPrev,
  RangeCalendarRoot,
} from 'reka-ui'
import { computed, shallowRef } from 'vue'
import type { DatePreset } from '@/shared/lib/date-presets'
import { formatDay, formatDayRange, formatDuration } from '@/shared/lib/format'
import AppButton from './AppButton.vue'

const { period, presets, max, isCompact } = defineProps<{
  period: Partial<Period>
  presets: DatePreset[]
  max?: string
  /** one month, for narrow places like a form */
  isCompact?: boolean
  isClearable?: boolean
}>()
const emit = defineEmits<{ apply: [period: Period]; clear: [] }>()

const isWide = useMediaQuery('(min-width: 821px)')
const months = computed(() => (isWide.value && !isCompact ? 2 : 1))

const toValue = (date?: string) => (date ? parseDate(date) : undefined)
const range = shallowRef<{ start: DateValue | undefined; end: DateValue | undefined }>({
  start: toValue(period.from),
  end: toValue(period.to),
})
const startValue = shallowRef<DateValue>()

// two months in the past view end with the current one, so the last weeks are in sight
const anchor = parseDate(period.to ?? period.from ?? today())
const placeholder = shallowRef<DateValue>(
  max && months.value === 2 ? anchor.subtract({ months: 1 }) : anchor,
)

const picked = computed<Period | null>(() =>
  range.value.start && range.value.end
    ? { from: range.value.start.toString(), to: range.value.end.toString() }
    : null,
)
const summary = computed(() => {
  if (picked.value) {
    const { from, to } = picked.value
    return months.value === 2
      ? `${formatDayRange(from, to)}, ${formatDuration(from, to)}`
      : formatDayRange(from, to)
  }
  return startValue.value
    ? `${formatDay(startValue.value.toString(), true)} – pick an end date`
    : 'Pick a start date'
})
const monthTitle = (value: DateValue) =>
  value
    .toDate('UTC')
    .toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const isCurrent = (preset: DatePreset) =>
  preset.from === picked.value?.from && preset.to === picked.value.to
</script>

<template>
  <div class="flex" :class="{ 'flex-col': months === 1 }">
    <div
      class="flex gap-0.5"
      :class="
        months === 1 ? 'overflow-x-auto px-3 pt-2.5' : 'flex-col border-r border-line px-2 py-3'
      "
    >
      <button
        v-for="preset in presets"
        :key="preset.label"
        type="button"
        :aria-pressed="isCurrent(preset)"
        class="h-[34px] shrink-0 rounded-lg px-3 text-left font-medium whitespace-nowrap text-ink-2 hover:bg-track hover:text-ink aria-pressed:bg-select aria-pressed:text-ink"
        @click="emit('apply', { from: preset.from, to: preset.to })"
      >
        {{ preset.label }}
      </button>
    </div>

    <div>
      <RangeCalendarRoot
        v-slot="{ grid, weekDays }"
        v-model:placeholder="placeholder"
        :model-value="range"
        :max-value="toValue(max)"
        :number-of-months="months"
        :week-starts-on="1"
        weekday-format="short"
        locale="en-US"
        initial-focus
        class="relative px-4 pt-3.5 pb-2.5"
        @update:model-value="range = $event"
        @update:start-value="startValue = $event"
      >
        <RangeCalendarPrev as-child>
          <AppButton variant="ghost" size="icon" class="absolute left-4"><ChevronLeft /></AppButton>
        </RangeCalendarPrev>
        <RangeCalendarNext as-child>
          <AppButton variant="ghost" size="icon" class="absolute right-4">
            <ChevronRight />
          </AppButton>
        </RangeCalendarNext>
        <div class="flex gap-6">
          <div v-for="month in grid" :key="month.value.toString()" class="animate-fade">
            <p class="mb-2 text-center leading-[34px] font-semibold">
              {{ monthTitle(month.value) }}
            </p>
            <RangeCalendarGrid class="border-collapse">
              <RangeCalendarGridHead>
                <RangeCalendarGridRow>
                  <RangeCalendarHeadCell
                    v-for="name in weekDays"
                    :key="name"
                    class="h-7 w-9 text-[13px] font-normal text-ink-2"
                  >
                    {{ name.slice(0, 2) }}
                  </RangeCalendarHeadCell>
                </RangeCalendarGridRow>
              </RangeCalendarGridHead>
              <RangeCalendarGridBody>
                <RangeCalendarGridRow v-for="(week, i) in month.rows" :key="i">
                  <RangeCalendarCell
                    v-for="date in week"
                    :key="date.toString()"
                    :date="date"
                    class="p-0 py-px"
                  >
                    <RangeCalendarCellTrigger :day="date" :month="month.value" class="day" />
                  </RangeCalendarCell>
                </RangeCalendarGridRow>
              </RangeCalendarGridBody>
            </RangeCalendarGrid>
          </div>
        </div>
      </RangeCalendarRoot>

      <div class="flex items-center gap-2 border-t border-line px-4 py-2.5">
        <span class="mr-auto whitespace-nowrap text-ink-2" aria-live="polite">{{ summary }}</span>
        <AppButton v-if="isClearable" variant="ghost" size="sm" @click="emit('clear')">
          Any dates
        </AppButton>
        <AppButton
          variant="primary"
          size="sm"
          :disabled="!picked"
          @click="picked && emit('apply', picked)"
        >
          Apply
        </AppButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.day {
  position: relative;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 9px;
  cursor: pointer;
}
.day:hover {
  background: var(--track);
}
.day[data-today]::after {
  content: '';
  position: absolute;
  bottom: 5px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: currentColor;
}
.day[data-outside-view] {
  visibility: hidden;
}
.day[data-disabled] {
  color: var(--ink-2);
  opacity: 0.45;
  pointer-events: none;
}
.day[data-selected],
.day[data-highlighted] {
  background: var(--select);
  border-radius: 0;
}
.day[data-selection-start],
.day[data-highlighted-start] {
  border-radius: 9px 0 0 9px;
}
.day[data-selection-end],
.day[data-highlighted-end] {
  border-radius: 0 9px 9px 0;
}
.day[data-selection-start],
.day[data-selection-end] {
  background: var(--act);
  color: var(--act-ink);
  font-weight: 600;
}
.day[data-selection-start][data-selection-end] {
  border-radius: 9px;
}
</style>
