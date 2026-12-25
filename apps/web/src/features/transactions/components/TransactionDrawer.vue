<script setup lang="ts">
import type { Transaction } from '@adledger/schemas'
import { useMoney } from '@/shared/composables/useMoney'
import { formatDay } from '@/shared/lib/format'
import AppButton from '@/shared/ui/AppButton.vue'
import AppDrawer from '@/shared/ui/AppDrawer.vue'
import ChannelPill from '@/shared/ui/ChannelPill.vue'
import TypeTag from './TypeTag.vue'

defineProps<{ transaction: Transaction }>()
const emit = defineEmits<{ close: [] }>()

const { money } = useMoney()
</script>

<template>
  <AppDrawer :title="`Transaction ${transaction.id}`" @close="emit('close')">
    <div class="flex-1 overflow-y-auto px-6 pt-2 pb-6">
      <p class="mb-6 font-display text-[40px] leading-none font-semibold tracking-[-0.015em]">
        {{ transaction.type === 'revenue' ? '+' : '−' }}{{ money(transaction.amount, 'exact') }}
      </p>
      <dl class="grid grid-cols-[110px_1fr] gap-x-4 gap-y-3.5 [&>dd]:font-medium [&>dt]:text-ink-2">
        <dt>Type</dt>
        <dd><TypeTag :type="transaction.type" /></dd>
        <dt>Date</dt>
        <dd>{{ formatDay(transaction.date, true) }}</dd>
        <dt>Client</dt>
        <dd>
          <RouterLink
            :to="{ name: 'client', params: { id: transaction.clientId } }"
            class="underline underline-offset-3"
          >
            {{ transaction.clientName }}
          </RouterLink>
        </dd>
        <dt>Campaign</dt>
        <dd>
          <RouterLink
            :to="{ name: 'campaign', params: { id: transaction.campaignId } }"
            class="underline underline-offset-3"
          >
            {{ transaction.campaignName }}
          </RouterLink>
        </dd>
        <dt>Channel</dt>
        <dd><ChannelPill :channel="transaction.channel" /></dd>
        <dt>Note</dt>
        <dd>{{ transaction.note }}</dd>
      </dl>
      <div class="mt-7 grid gap-2">
        <AppButton
          :to="{ name: 'transactions', query: { clientId: transaction.clientId } }"
          @click="emit('close')"
        >
          All transactions of this client
        </AppButton>
        <AppButton
          :to="{ name: 'transactions', query: { campaignId: transaction.campaignId } }"
          @click="emit('close')"
        >
          All transactions of this campaign
        </AppButton>
      </div>
    </div>
  </AppDrawer>
</template>
