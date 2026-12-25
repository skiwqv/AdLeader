<script setup lang="ts">
import { addDays, diffDays, today } from '@adledger/schemas'
import { CalendarDays, ChevronDown } from '@lucide/vue'
import { computed } from 'vue'
import { useMoney } from '@/shared/composables/useMoney'
import { pastPresets } from '@/shared/lib/date-presets'
import { formatDayRange, formatNumber, formatPercent } from '@/shared/lib/format'
import AppButton from '@/shared/ui/AppButton.vue'
import AppPanel from '@/shared/ui/AppPanel.vue'
import AppPopover from '@/shared/ui/AppPopover.vue'
import AppSkeleton from '@/shared/ui/AppSkeleton.vue'
import PageHeader from '@/shared/ui/PageHeader.vue'
import QueryState from '@/shared/ui/QueryState.vue'
import RangeCalendar from '@/shared/ui/RangeCalendar.vue'
import SegmentedControl from '@/shared/ui/SegmentedControl.vue'
import StateBlock from '@/shared/ui/StateBlock.vue'
import { useChannelStats, useSummary, useTimeseries, useTopClients } from './api'
import ChannelColumns from './components/ChannelColumns.vue'
import KpiCard from './components/KpiCard.vue'
import SpendRevenueChart from './components/SpendRevenueChart.vue'
import TopClients from './components/TopClients.vue'
import { PERIOD_PRESETS, usePeriod } from './composables/usePeriod'

const { period, preset, setPeriod } = usePeriod()
const { money } = useMoney()

const summary = useSummary(period)
const timeseries = useTimeseries(period)
const channels = useChannelStats(period)
const topClients = useTopClients(period)

const now = today()
const previous = computed(() => {
  const { from, to } = period.value
  return formatDayRange(addDays(from, -diffDays(from, to) - 1), addDays(from, -1))
})
const percent = (value: number) => formatPercent(value, 1)
</script>

<template>
  <PageHeader title="Dashboard">
    <SegmentedControl v-model="preset" label="Period" :options="[...PERIOD_PRESETS]" />
    <AppPopover label="Custom period" content-class="w-auto">
      <template #trigger>
        <AppButton>
          <CalendarDays />{{ formatDayRange(period.from, period.to) }}<ChevronDown />
        </AppButton>
      </template>
      <template #default="{ close }">
        <RangeCalendar
          :period="period"
          :presets="pastPresets(now)"
          :max="now"
          @apply="(setPeriod($event), close())"
        />
      </template>
    </AppPopover>
  </PageHeader>

  <QueryState :query="summary">
    <template #loading>
      <div class="grid gap-3">
        <AppSkeleton class="h-32" />
        <AppSkeleton class="h-90" />
      </div>
    </template>
    <template #default="{ data: { current, previous: before } }">
      <AppPanel v-if="!current.transactions">
        <StateBlock
          title="No transactions in this period"
          text="Pick other dates to see the numbers."
        >
          <AppButton variant="primary" @click="preset = '30'">Show last 30 days</AppButton>
        </StateBlock>
      </AppPanel>
      <template v-else>
        <section
          aria-label="Totals for the period"
          class="grid grid-cols-4 gap-3 max-lg:grid-cols-2"
        >
          <KpiCard
            label="Revenue"
            :value="current.revenue"
            :previous="before.revenue"
            :format="money"
            :to="{ name: 'transactions', query: { type: 'revenue', ...period } }"
            is-lead
          />
          <KpiCard
            label="Spend"
            :value="current.spend"
            :previous="before.spend"
            :format="money"
            :to="{ name: 'transactions', query: { type: 'spend', ...period } }"
            is-neutral
          />
          <KpiCard
            label="ROI"
            :value="current.roi"
            :previous="before.roi"
            :format="percent"
            unit="points"
            :to="{ name: 'clients', query: { sort: 'roi' } }"
          />
          <KpiCard
            label="Active campaigns"
            :value="current.activeCampaigns"
            :previous="before.activeCampaigns"
            :format="(value) => formatNumber(Math.round(value))"
            :to="{ name: 'campaigns', query: { status: 'active' } }"
          />
        </section>
        <p class="mx-0.5 mt-2.5 mb-4 text-ink-2">
          Compared with {{ previous }}. Revenue is after refunds.
        </p>
        <div class="grid gap-3 pb-1">
          <div class="grid grid-cols-[minmax(0,8fr)_minmax(0,5fr)] gap-3 max-lg:grid-cols-1">
            <QueryState v-slot="{ data }" :query="timeseries">
              <SpendRevenueChart :points="data" />
            </QueryState>
            <QueryState v-slot="{ data }" :query="channels">
              <ChannelColumns :channels="data" :period="period" />
            </QueryState>
          </div>
          <QueryState v-slot="{ data }" :query="topClients">
            <TopClients :clients="data" />
          </QueryState>
        </div>
      </template>
    </template>
  </QueryState>
</template>
