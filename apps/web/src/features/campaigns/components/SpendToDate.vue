<script setup lang="ts">
import { today, type Campaign } from '@adledger/schemas'
import { computed } from 'vue'
import { useTimeseries } from '@/features/dashboard/api'
import AppPanel from '@/shared/ui/AppPanel.vue'
import AppSkeleton from '@/shared/ui/AppSkeleton.vue'
import LineChart, { type ChartSeries } from '@/shared/ui/LineChart.vue'
import QueryState from '@/shared/ui/QueryState.vue'

const { campaign } = defineProps<{ campaign: Campaign }>()

const timeseries = useTimeseries(
  computed(() => {
    const now = today()
    return {
      from: campaign.startDate,
      to: campaign.endDate < now ? campaign.endDate : now,
      campaignId: campaign.id,
    }
  }),
)

const days = computed(() => timeseries.data.value?.map((point) => point.date) ?? [])
const series = computed<ChartSeries[]>(() => {
  let sum = 0
  const values = timeseries.data.value?.map((point) => (sum += point.spend)) ?? []
  return [{ name: 'Spent so far', values, color: '--spend' }]
})
</script>

<template>
  <AppPanel title="Spend to date">
    <QueryState :query="timeseries">
      <template #loading><AppSkeleton class="h-74" /></template>
      <LineChart
        label="Cumulative campaign spend against the budget"
        :days="days"
        :series="series"
        :reference="{ name: 'Budget', value: campaign.budget }"
      />
    </QueryState>
  </AppPanel>
</template>
