<script setup lang="ts">
import type { Timeseries } from '@adledger/schemas'
import { computed, ref } from 'vue'
import { useMoney } from '@/shared/composables/useMoney'
import { formatDay } from '@/shared/lib/format'
import AppPanel from '@/shared/ui/AppPanel.vue'
import ColorDot from '@/shared/ui/ColorDot.vue'
import LineChart, { type ChartSeries } from '@/shared/ui/LineChart.vue'
import SegmentedControl from '@/shared/ui/SegmentedControl.vue'

const { points } = defineProps<{ points: Timeseries }>()

const { money } = useMoney()
const view = ref<'chart' | 'table'>('chart')

const days = computed(() => points.map((point) => point.date))
const series = computed<ChartSeries[]>(() => [
  { name: 'Spend', values: points.map((point) => point.spend), color: '--spend' },
  { name: 'Revenue', values: points.map((point) => point.revenue), color: '--rev' },
])
const newestFirst = computed(() => [...points].reverse())
</script>

<template>
  <AppPanel title="Spend and revenue by day" is-navy>
    <template #actions>
      <div class="flex gap-4 text-ink-2">
        <span class="flex items-center gap-[7px]"><ColorDot color="var(--spend)" />Spend</span>
        <span class="flex items-center gap-[7px]"><ColorDot color="var(--rev)" />Revenue</span>
      </div>
      <SegmentedControl
        v-model="view"
        label="View"
        :options="[
          { id: 'chart', name: 'Chart' },
          { id: 'table', name: 'Table' },
        ]"
      />
    </template>
    <LineChart
      v-if="view === 'chart'"
      label="Spend and revenue by day. The same numbers are in the table view."
      :days="days"
      :series="series"
      has-gap
    />
    <div v-else class="h-74 overflow-auto">
      <table class="w-full">
        <thead>
          <tr
            class="text-right text-ink-2 [&>th]:sticky [&>th]:top-0 [&>th]:bg-panel [&>th]:pb-2 [&>th]:font-medium"
          >
            <th class="text-left">Day</th>
            <th>Spend</th>
            <th>Revenue</th>
            <th class="pr-2">Net</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="point in newestFirst"
            :key="point.date"
            class="text-right [&>td]:h-10 [&>td]:border-t [&>td]:border-line"
          >
            <td class="text-left">{{ formatDay(point.date, true) }}</td>
            <td>{{ money(point.spend) }}</td>
            <td>{{ money(point.revenue) }}</td>
            <td class="pr-2">{{ money(point.revenue - point.spend) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </AppPanel>
</template>
