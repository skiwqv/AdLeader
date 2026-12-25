<script setup lang="ts">
import { clientQuerySchema, roi } from '@adledger/schemas'
import { Plus } from '@lucide/vue'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useMoney } from '@/shared/composables/useMoney'
import { useMoneyTip } from '@/shared/composables/useMoneyTip'
import { formatNumber, formatPercent } from '@/shared/lib/format'
import ListPage from '@/shared/list/ListPage.vue'
import TotalItem from '@/shared/list/TotalItem.vue'
import { useListQuery } from '@/shared/list/useListQuery'
import AppAvatar from '@/shared/ui/AppAvatar.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import MoneyBar from '@/shared/ui/MoneyBar.vue'
import SplitBar from '@/shared/ui/SplitBar.vue'
import { vTip } from '@/shared/ui/tooltip'
import { useAuthStore } from '@/stores/auth'
import { useClients } from './api'
import { CLIENT_COLUMNS } from './columns'
import ClientFilters from './components/ClientFilters.vue'

const router = useRouter()
const auth = useAuthStore()
const { query, patch, clearFilters, hasFilters } = useListQuery(clientQuerySchema)
const result = useClients(query)
const { money } = useMoney()
const moneyTip = useMoneyTip()

const maxFlow = computed(() =>
  Math.max(1, ...(result.data.value?.items.flatMap((c) => [c.spend, c.revenue]) ?? [])),
)
const open = (id: string) => router.push({ name: 'client', params: { id } })
</script>

<template>
  <ListPage
    title="Clients"
    storage-key="clients"
    unit="clients"
    :columns="CLIENT_COLUMNS"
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
        :to="{ name: 'client-new', query: $route.query }"
      >
        <Plus />New client
      </AppButton>
    </template>
    <template #filters><ClientFilters :query="query" @change="patch" /></template>
    <template #totals="{ data: { total, totals } }">
      <TotalItem label="Found" :value="total" :format="(n) => formatNumber(Math.round(n))" />
      <TotalItem label="Spend" :value="totals.spend" :format="money" color="var(--spend)" />
      <TotalItem label="Revenue" :value="totals.revenue" :format="money" color="var(--rev)" />
      <TotalItem
        label="ROI"
        :value="roi(totals.spend, totals.revenue) ?? 0"
        :format="(value) => formatPercent(totals.spend ? value : null, 1)"
      />
      <SplitBar
        class="flex-1 basis-50"
        :parts="[
          { label: 'Spend', value: totals.spend, color: 'var(--spend)' },
          { label: 'Revenue', value: totals.revenue, color: 'var(--rev)' },
        ]"
      />
    </template>

    <template #cell-name="{ row }">
      <RouterLink
        :to="{ name: 'client', params: { id: row.id } }"
        tabindex="-1"
        class="flex items-center gap-[9px] font-medium underline-offset-3 hover:underline"
      >
        <AppAvatar :name="row.name" /><span class="truncate">{{ row.name }}</span>
      </RouterLink>
    </template>
    <template #cell-industry="{ row }">{{ row.industry }}</template>
    <template #cell-country="{ row }">{{ row.country }}</template>
    <template #cell-contact="{ row }">
      {{ row.contactName }} <span class="text-ink-2">{{ row.contactEmail }}</span>
    </template>
    <template #cell-active="{ row }">
      <span :class="{ 'text-ink-2': !row.activeCampaigns }">{{ row.activeCampaigns }}</span>
    </template>
    <template #cell-spend="{ row }">{{ money(row.spend) }}</template>
    <template #cell-balance="{ row }">
      <MoneyBar
        v-tip="moneyTip(row.name, row.spend, row.revenue)"
        :spend="row.spend"
        :revenue="row.revenue"
        :max="maxFlow"
      />
    </template>
    <template #cell-revenue="{ row }">{{ money(row.revenue) }}</template>
    <template #cell-roi="{ row }">{{ formatPercent(row.roi) }}</template>
  </ListPage>
  <RouterView />
</template>
