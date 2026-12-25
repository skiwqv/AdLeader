<script setup lang="ts">
import type { TopClients } from '@adledger/schemas'
import { computed } from 'vue'
import { useMoney } from '@/shared/composables/useMoney'
import { useMoneyTip } from '@/shared/composables/useMoneyTip'
import AppAvatar from '@/shared/ui/AppAvatar.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import AppPanel from '@/shared/ui/AppPanel.vue'
import MoneyBar from '@/shared/ui/MoneyBar.vue'
import { vTip } from '@/shared/ui/tooltip'

const { clients } = defineProps<{ clients: TopClients }>()

const { money } = useMoney()
const moneyTip = useMoneyTip()
const max = computed(() => Math.max(...clients.flatMap((c) => [c.spend, c.revenue])))
</script>

<template>
  <AppPanel title="Top 5 clients by spend">
    <template #actions>
      <AppButton size="sm" :to="{ name: 'clients' }">All clients</AppButton>
    </template>
    <RouterLink
      v-for="client in clients"
      :key="client.id"
      v-tip="moneyTip(client.name, client.spend, client.revenue)"
      :to="{ name: 'client', params: { id: client.id } }"
      class="-mx-3 grid min-h-[45px] grid-cols-[24px_minmax(0,1.1fr)_72px_minmax(0,2fr)_72px] items-center gap-3 rounded-control px-3 transition-colors hover:bg-hover max-md:grid-cols-[24px_62px_1fr_62px] max-md:py-2"
    >
      <AppAvatar :name="client.name" />
      <span class="truncate font-medium max-md:col-span-3">{{ client.name }}</span>
      <span class="text-right max-md:col-span-2">{{ money(client.spend, 'compact') }}</span>
      <MoneyBar :spend="client.spend" :revenue="client.revenue" :max="max" />
      <span>{{ money(client.revenue, 'compact') }}</span>
    </RouterLink>
  </AppPanel>
</template>
