<script setup lang="ts">
import { today, type TransactionQuery, type TransactionType } from '@adledger/schemas'
import { computed } from 'vue'
import { useCampaignOptions } from '@/features/campaigns/api'
import { useClientOptions } from '@/features/clients/api'
import { CHANNEL_LABELS, toOptions, TYPE_LABELS } from '@/shared/lib/labels'
import FilterAmount from '@/shared/list/FilterAmount.vue'
import FilterDates from '@/shared/list/FilterDates.vue'
import FilterMulti from '@/shared/list/FilterMulti.vue'
import SegmentedControl from '@/shared/ui/SegmentedControl.vue'

const { query } = defineProps<{ query: TransactionQuery }>()
const emit = defineEmits<{ change: [changes: Partial<TransactionQuery>] }>()

const TYPES = [{ id: 'all' as const, name: 'All' }, ...toOptions(TYPE_LABELS)]
const CHANNELS = toOptions(CHANNEL_LABELS)

const { data: clients } = useClientOptions()
const { data: campaigns } = useCampaignOptions(computed(() => query.clientId))

const setType = (type: TransactionType | 'all' | undefined) =>
  emit('change', { type: type === 'all' ? undefined : type })
</script>

<template>
  <SegmentedControl
    :model-value="query.type ?? 'all'"
    label="Type"
    :options="TYPES"
    @update:model-value="setType"
  />
  <!-- campaigns belong to a client, so a new client choice drops the campaign filter -->
  <FilterMulti
    :model-value="query.clientId"
    label="Client"
    :options="clients ?? []"
    has-avatars
    @update:model-value="emit('change', { clientId: $event, campaignId: undefined })"
  />
  <FilterMulti
    :model-value="query.campaignId"
    label="Campaign"
    :options="campaigns ?? []"
    @update:model-value="emit('change', { campaignId: $event })"
  />
  <FilterMulti
    :model-value="query.channel"
    label="Channel"
    :options="CHANNELS"
    @update:model-value="emit('change', { channel: $event })"
  />
  <FilterAmount label="Amount" :min="query.min" :max="query.max" @change="emit('change', $event)" />
  <FilterDates
    label="Dates"
    :from="query.from"
    :to="query.to"
    :max="today()"
    @change="emit('change', $event)"
  />
</template>
