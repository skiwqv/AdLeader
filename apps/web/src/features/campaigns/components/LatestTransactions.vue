<script setup lang="ts">
import { transactionQuerySchema } from '@adledger/schemas'
import { computed } from 'vue'
import { useTransactions } from '@/features/transactions/api'
import AmountCell from '@/features/transactions/components/AmountCell.vue'
import TypeTag from '@/features/transactions/components/TypeTag.vue'
import { formatDay, formatNumber } from '@/shared/lib/format'
import AppButton from '@/shared/ui/AppButton.vue'
import AppPanel from '@/shared/ui/AppPanel.vue'
import AppSkeleton from '@/shared/ui/AppSkeleton.vue'
import ChannelPill from '@/shared/ui/ChannelPill.vue'
import QueryState from '@/shared/ui/QueryState.vue'
import StateBlock from '@/shared/ui/StateBlock.vue'

const { campaignId } = defineProps<{ campaignId: string }>()

const SHOWN = 8

const result = useTransactions(
  computed(() => transactionQuerySchema.parse({ campaignId, pageSize: '25' })),
)
const latest = computed(() => result.data.value?.items.slice(0, SHOWN) ?? [])
const max = computed(() => Math.max(1, ...latest.value.map((item) => item.amount)))
</script>

<template>
  <AppPanel title="Latest transactions">
    <template #actions>
      <AppButton
        v-if="result.data.value?.total"
        size="sm"
        :to="{ name: 'transactions', query: { campaignId } }"
      >
        View all {{ formatNumber(result.data.value.total) }}
      </AppButton>
    </template>
    <QueryState :query="result">
      <template #loading><AppSkeleton class="h-90" /></template>
      <div v-if="latest.length" class="overflow-x-auto">
        <table class="simple">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Channel</th>
              <th class="w-[36%] min-w-38 text-center!">Amount</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in latest" :key="item.id">
              <td>{{ formatDay(item.date, true) }}</td>
              <td><TypeTag :type="item.type" /></td>
              <td><ChannelPill :channel="item.channel" /></td>
              <td><AmountCell :transaction="item" :max="max" /></td>
              <td class="text-ink-2">{{ item.note }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <StateBlock
        v-else
        title="No transactions yet"
        text="They appear here once the campaign starts running."
      />
    </QueryState>
  </AppPanel>
</template>
