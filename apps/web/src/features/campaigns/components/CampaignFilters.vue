<script setup lang="ts">
import type { CampaignList, CampaignQuery, CampaignStatus } from '@adledger/schemas'
import { TriangleAlert } from '@lucide/vue'
import { computed } from 'vue'
import { useClientOptions } from '@/features/clients/api'
import { CHANNEL_LABELS, STATUS_LABELS, toOptions } from '@/shared/lib/labels'
import FilterAmount from '@/shared/list/FilterAmount.vue'
import FilterDates from '@/shared/list/FilterDates.vue'
import FilterMulti from '@/shared/list/FilterMulti.vue'
import FilterToggle from '@/shared/list/FilterToggle.vue'
import SegmentedControl from '@/shared/ui/SegmentedControl.vue'

const { query, counts } = defineProps<{
  query: CampaignQuery
  counts?: CampaignList['statusCounts']
}>()
const emit = defineEmits<{ change: [changes: Partial<CampaignQuery>] }>()

const CHANNELS = toOptions(CHANNEL_LABELS)
const { data: clients } = useClientOptions()

const statuses = computed(() => {
  const all = counts && Object.values(counts).reduce((sum, count) => sum + count, 0)
  return [
    { id: 'all' as const, name: 'All', count: all },
    ...toOptions(STATUS_LABELS).map((option) => ({ ...option, count: counts?.[option.id] })),
  ]
})
const setStatus = (status: CampaignStatus | 'all' | undefined) =>
  emit('change', { status: status === 'all' ? undefined : status })
</script>

<template>
  <SegmentedControl
    :model-value="query.status ?? 'all'"
    label="Status"
    :options="statuses"
    @update:model-value="setStatus"
  />
  <FilterMulti
    :model-value="query.clientId"
    label="Client"
    :options="clients ?? []"
    has-avatars
    @update:model-value="emit('change', { clientId: $event })"
  />
  <FilterMulti
    :model-value="query.channel"
    label="Channel"
    :options="CHANNELS"
    @update:model-value="emit('change', { channel: $event })"
  />
  <FilterAmount label="Budget" :min="query.min" :max="query.max" @change="emit('change', $event)" />
  <FilterDates
    label="Running in"
    :from="query.from"
    :to="query.to"
    @change="emit('change', $event)"
  />
  <FilterToggle
    :model-value="query.risk"
    label="Budget issues"
    :icon="TriangleAlert"
    @update:model-value="emit('change', { risk: $event })"
  />
</template>
