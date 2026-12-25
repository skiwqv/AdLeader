<script setup lang="ts">
import { netRevenue, today, transactionQuerySchema, type Transaction } from '@adledger/schemas'
import { Download, Link } from '@lucide/vue'
import { useClipboard } from '@vueuse/core'
import { computed, shallowRef } from 'vue'
import { useMoney } from '@/shared/composables/useMoney'
import { useToasts } from '@/shared/composables/useToasts'
import { downloadBlob } from '@/shared/lib/download'
import { formatDay, formatNumber, pluralize } from '@/shared/lib/format'
import ListPage from '@/shared/list/ListPage.vue'
import TotalItem from '@/shared/list/TotalItem.vue'
import { useListQuery } from '@/shared/list/useListQuery'
import AppAvatar from '@/shared/ui/AppAvatar.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import ChannelPill from '@/shared/ui/ChannelPill.vue'
import SplitBar from '@/shared/ui/SplitBar.vue'
import { useTransactions, useTransactionsExport } from './api'
import { TRANSACTION_COLUMNS } from './columns'
import AmountCell from './components/AmountCell.vue'
import TransactionDrawer from './components/TransactionDrawer.vue'
import TransactionFilters from './components/TransactionFilters.vue'
import TypeTag from './components/TypeTag.vue'

const { query, patch, clearFilters, hasFilters } = useListQuery(transactionQuerySchema)
const result = useTransactions(query)
const maxAmount = computed(() =>
  Math.max(...(result.data.value?.items.map((item) => item.amount) ?? [1])),
)

const { money } = useMoney()
const toasts = useToasts()
const opened = shallowRef<Transaction | null>(null)

const { copy } = useClipboard({ legacy: true })
async function copyLink() {
  await copy(location.href)
  toasts.success('Link with filters copied')
}

const { mutateAsync: exportRows, isPending: isExporting } = useTransactionsExport()
async function download() {
  const total = result.data.value?.total ?? 0
  try {
    downloadBlob(await exportRows(query.value), `adledger-transactions-${today()}.csv`)
    toasts.success(`Downloaded ${pluralize(total, 'row')}`)
  } catch (error) {
    toasts.error(error)
  }
}
</script>

<template>
  <ListPage
    title="Transactions"
    storage-key="transactions"
    unit="transactions"
    :columns="TRANSACTION_COLUMNS"
    :query="query"
    :result="result"
    :has-filters="hasFilters"
    @change="patch"
    @clear="clearFilters"
    @open="opened = $event"
  >
    <template #actions>
      <AppButton variant="ghost" @click="copyLink"><Link />Copy link</AppButton>
      <AppButton :disabled="isExporting" @click="download"><Download />Download CSV</AppButton>
    </template>
    <template #filters><TransactionFilters :query="query" @change="patch" /></template>
    <template #totals="{ data: { total, totals } }">
      <TotalItem label="Found" :value="total" :format="(n) => formatNumber(Math.round(n))" />
      <TotalItem label="Spend" :value="totals.spend" :format="money" color="var(--spend)" />
      <TotalItem label="Refunds" :value="totals.refund" :format="money" color="var(--refund)" />
      <TotalItem label="Revenue" :value="totals.revenue" :format="money" color="var(--rev)" />
      <TotalItem label="Net" :value="netRevenue(totals) - totals.spend" :format="money" />
      <SplitBar
        class="flex-1 basis-50"
        :parts="[
          { label: 'Spend', value: totals.spend, color: 'var(--spend)' },
          { label: 'Refunds', value: totals.refund, color: 'var(--refund)' },
          { label: 'Revenue', value: totals.revenue, color: 'var(--rev)' },
        ]"
      />
    </template>

    <template #cell-date="{ row }">{{ formatDay(row.date, true) }}</template>
    <template #cell-id="{ row }">{{ row.id }}</template>
    <template #cell-client="{ row }">
      <span class="flex items-center gap-[9px] font-medium">
        <AppAvatar :name="row.clientName" /><span class="truncate">{{ row.clientName }}</span>
      </span>
    </template>
    <template #cell-campaign="{ row }">{{ row.campaignName }}</template>
    <template #cell-channel="{ row }"><ChannelPill :channel="row.channel" /></template>
    <template #cell-type="{ row }"><TypeTag :type="row.type" /></template>
    <template #cell-amount="{ row }"><AmountCell :transaction="row" :max="maxAmount" /></template>
    <template #cell-note="{ row }">{{ row.note }}</template>
  </ListPage>
  <TransactionDrawer v-if="opened" :transaction="opened" @close="opened = null" />
</template>
