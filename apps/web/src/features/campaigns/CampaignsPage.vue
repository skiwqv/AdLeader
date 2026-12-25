<script setup lang="ts">
import { campaignQuerySchema } from '@adledger/schemas'
import { Plus } from '@lucide/vue'
import { useRouter } from 'vue-router'
import { useMoney } from '@/shared/composables/useMoney'
import { formatDayRange, formatNumber } from '@/shared/lib/format'
import ListPage from '@/shared/list/ListPage.vue'
import TotalItem from '@/shared/list/TotalItem.vue'
import { useListQuery } from '@/shared/list/useListQuery'
import AppAvatar from '@/shared/ui/AppAvatar.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import ChannelPill from '@/shared/ui/ChannelPill.vue'
import StatusTag from '@/shared/ui/StatusTag.vue'
import { useAuthStore } from '@/stores/auth'
import { useCampaigns } from './api'
import { CAMPAIGN_COLUMNS } from './columns'
import BudgetBar from './components/BudgetBar.vue'
import CampaignFilters from './components/CampaignFilters.vue'

const router = useRouter()
const auth = useAuthStore()
const { query, patch, clearFilters, hasFilters } = useListQuery(campaignQuerySchema)
const result = useCampaigns(query)
const { money } = useMoney()

const whole = (value: number) => formatNumber(Math.round(value))
const open = (id: string) => router.push({ name: 'campaign', params: { id } })
</script>

<template>
  <ListPage
    title="Campaigns"
    storage-key="campaigns"
    unit="campaigns"
    :columns="CAMPAIGN_COLUMNS"
    :query="query"
    :result="result"
    :has-filters="hasFilters"
    @change="patch"
    @clear="clearFilters"
    @open="open($event.id)"
  >
    <template #actions>
      <AppButton
        v-if="auth.canEdit"
        variant="primary"
        :to="{ name: 'campaign-new', query: $route.query }"
      >
        <Plus />New campaign
      </AppButton>
    </template>
    <template #filters>
      <CampaignFilters :query="query" :counts="result.data.value?.statusCounts" @change="patch" />
    </template>
    <template #totals="{ data: { total, totals } }">
      <TotalItem label="Found" :value="total" :format="whole" />
      <TotalItem label="Budget" :value="totals.budget" :format="money" />
      <TotalItem label="Spent" :value="totals.spent" :format="money" color="var(--spend)" />
      <TotalItem
        label="Budget issues"
        :value="totals.atRisk"
        :format="whole"
        color="var(--refund)"
      />
    </template>

    <template #cell-name="{ row }">
      <RouterLink
        :to="{ name: 'campaign', params: { id: row.id } }"
        tabindex="-1"
        class="font-medium underline-offset-3 hover:underline"
      >
        {{ row.name }}
      </RouterLink>
    </template>
    <template #cell-client="{ row }">
      <span class="flex items-center gap-[9px]">
        <AppAvatar :name="row.clientName" /><span class="truncate">{{ row.clientName }}</span>
      </span>
    </template>
    <template #cell-status="{ row }"><StatusTag :status="row.status" /></template>
    <template #cell-channels="{ row }">
      <span class="flex gap-[5px]">
        <ChannelPill v-for="channel in row.channels" :key="channel" :channel="channel" />
      </span>
    </template>
    <template #cell-dates="{ row }">{{ formatDayRange(row.startDate, row.endDate) }}</template>
    <template #cell-budget="{ row }"><BudgetBar :campaign="row" /></template>
  </ListPage>
  <RouterView />
</template>
