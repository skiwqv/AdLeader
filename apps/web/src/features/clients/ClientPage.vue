<script setup lang="ts">
import { ArrowLeftRight, Pencil, Plus } from '@lucide/vue'
import { useMoney } from '@/shared/composables/useMoney'
import { formatDay, formatPercent } from '@/shared/lib/format'
import AppButton from '@/shared/ui/AppButton.vue'
import AppPanel from '@/shared/ui/AppPanel.vue'
import DetailSkeleton from '@/shared/ui/DetailSkeleton.vue'
import KpiItem from '@/shared/ui/KpiItem.vue'
import PageHeader from '@/shared/ui/PageHeader.vue'
import QueryState from '@/shared/ui/QueryState.vue'
import SplitBar from '@/shared/ui/SplitBar.vue'
import { useAuthStore } from '@/stores/auth'
import { useClient } from './api'
import ClientCampaigns from './components/ClientCampaigns.vue'

const { id } = defineProps<{ id: string }>()

const auth = useAuthStore()
const { money } = useMoney()
const result = useClient(() => id)
</script>

<template>
  <QueryState :query="result" :list-route="{ name: 'clients' }">
    <template #loading><DetailSkeleton /></template>
    <template #default="{ data: client }">
      <PageHeader
        :title="client.name"
        :back="{ to: { name: 'clients' }, name: 'Clients' }"
        has-avatar
      >
        <AppButton :to="{ name: 'transactions', query: { clientId: id } }">
          <ArrowLeftRight />Transactions
        </AppButton>
        <template v-if="auth.canEdit">
          <AppButton :to="{ name: 'client-edit', params: { id } }"><Pencil />Edit</AppButton>
          <AppButton variant="primary" :to="{ name: 'client-campaign-new', params: { id } }">
            <Plus />New campaign
          </AppButton>
        </template>
      </PageHeader>

      <div class="flex flex-wrap items-center gap-x-5.5 gap-y-2 px-1 pb-4 text-ink-2">
        <span>{{ client.industry }}</span>
        <span>{{ client.country }}</span>
        <span>{{ client.contactName }}</span>
        <a :href="`mailto:${client.contactEmail}`" class="text-ink underline underline-offset-3">
          {{ client.contactEmail }}
        </a>
        <span>Client since {{ formatDay(client.createdAt, true) }}</span>
      </div>

      <div class="grid gap-3">
        <AppPanel>
          <div class="grid grid-cols-3 gap-5 max-md:grid-cols-2">
            <KpiItem
              label="Total spend"
              :value="client.spend"
              :format="money"
              color="var(--spend)"
            />
            <KpiItem
              label="Total revenue"
              :value="client.revenue"
              :format="money"
              color="var(--rev)"
            />
            <KpiItem label="ROI" :value="client.roi" :format="(value) => formatPercent(value, 1)" />
          </div>
          <SplitBar
            v-if="client.spend"
            class="mt-5.5"
            :parts="[
              { label: 'Spend', value: client.spend, color: 'var(--spend)' },
              { label: 'Revenue', value: client.revenue, color: 'var(--rev)' },
            ]"
          />
        </AppPanel>
        <ClientCampaigns :client-id="id" />
      </div>
    </template>
  </QueryState>
  <RouterView />
</template>
