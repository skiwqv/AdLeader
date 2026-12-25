<script setup lang="ts">
import { roi, type Campaign } from '@adledger/schemas'
import { Pause, Pencil, Play, Trash2 } from '@lucide/vue'
import { useRouter } from 'vue-router'
import { useConfirm } from '@/shared/composables/useConfirm'
import { useMoney } from '@/shared/composables/useMoney'
import { useToasts } from '@/shared/composables/useToasts'
import { formatDayRange, formatPercent } from '@/shared/lib/format'
import AppAvatar from '@/shared/ui/AppAvatar.vue'
import AppButton from '@/shared/ui/AppButton.vue'
import AppPanel from '@/shared/ui/AppPanel.vue'
import ChannelPill from '@/shared/ui/ChannelPill.vue'
import DetailSkeleton from '@/shared/ui/DetailSkeleton.vue'
import KpiItem from '@/shared/ui/KpiItem.vue'
import PageHeader from '@/shared/ui/PageHeader.vue'
import QueryState from '@/shared/ui/QueryState.vue'
import StatusTag from '@/shared/ui/StatusTag.vue'
import { vTip } from '@/shared/ui/tooltip'
import { useAuthStore } from '@/stores/auth'
import { useCampaign, useDeleteCampaign, useSaveCampaign } from './api'
import BudgetBar from './components/BudgetBar.vue'
import LatestTransactions from './components/LatestTransactions.vue'
import SpendToDate from './components/SpendToDate.vue'

const { id } = defineProps<{ id: string }>()

const router = useRouter()
const auth = useAuthStore()
const { money } = useMoney()
const { confirm } = useConfirm()
const toasts = useToasts()

const result = useCampaign(() => id)
const { mutateAsync: save, isPending: isSaving } = useSaveCampaign()
const { mutateAsync: remove } = useDeleteCampaign()

async function toggle({ status }: Campaign) {
  const isPausing = status === 'active'
  try {
    await save({ id, input: { status: isPausing ? 'paused' : 'active' } })
    toasts.success(isPausing ? 'Campaign paused' : 'Campaign launched')
  } catch (error) {
    toasts.error(error)
  }
}

async function askAndDelete({ name }: Campaign) {
  const isConfirmed = await confirm({
    title: `Delete “${name}”?`,
    text: 'The campaign leaves the list. Its transactions stay in the ledger.',
    confirm: 'Delete',
    isDanger: true,
  })
  if (!isConfirmed) return
  try {
    await remove(id)
    toasts.success('Campaign deleted')
    await router.push({ name: 'campaigns' })
  } catch (error) {
    toasts.error(error)
  }
}
</script>

<template>
  <QueryState :query="result" :list-route="{ name: 'campaigns' }">
    <template #loading><DetailSkeleton /></template>
    <template #default="{ data: campaign }">
      <PageHeader :title="campaign.name" :back="{ to: { name: 'campaigns' }, name: 'Campaigns' }">
        <template v-if="auth.canEdit">
          <AppButton
            v-tip="'Delete campaign'"
            variant="ghost"
            size="icon"
            aria-label="Delete campaign"
            @click="askAndDelete(campaign)"
          >
            <Trash2 />
          </AppButton>
          <AppButton
            v-if="campaign.status !== 'done'"
            :disabled="isSaving"
            @click="toggle(campaign)"
          >
            <component :is="campaign.status === 'active' ? Pause : Play" />
            {{ campaign.status === 'active' ? 'Pause' : 'Launch' }}
          </AppButton>
          <AppButton variant="primary" :to="{ name: 'campaign-edit', params: { id } }">
            <Pencil />Edit
          </AppButton>
        </template>
      </PageHeader>

      <div class="flex flex-wrap items-center gap-x-5.5 gap-y-2 px-1 pb-4 text-ink-2">
        <StatusTag :status="campaign.status" class="text-ink" />
        <RouterLink
          :to="{ name: 'client', params: { id: campaign.clientId } }"
          class="flex items-center gap-[9px] font-medium text-ink hover:underline"
        >
          <AppAvatar :name="campaign.clientName" />{{ campaign.clientName }}
        </RouterLink>
        <span class="flex flex-wrap gap-[5px]">
          <ChannelPill v-for="channel in campaign.channels" :key="channel" :channel="channel" />
        </span>
        <span>{{ formatDayRange(campaign.startDate, campaign.endDate) }}</span>
      </div>

      <div class="grid gap-3">
        <AppPanel>
          <div class="mb-5.5 grid grid-cols-3 gap-5 max-md:grid-cols-2">
            <KpiItem label="Spend" :value="campaign.spent" :format="money" color="var(--spend)" />
            <KpiItem label="Revenue" :value="campaign.revenue" :format="money" color="var(--rev)" />
            <KpiItem
              label="ROI"
              :value="roi(campaign.spent, campaign.revenue)"
              :format="(value) => formatPercent(value, 1)"
            />
          </div>
          <BudgetBar :campaign="campaign" is-large />
        </AppPanel>
        <SpendToDate v-if="campaign.spent" :campaign="campaign" />
        <LatestTransactions :campaign-id="id" />
      </div>
    </template>
  </QueryState>
  <RouterView />
</template>
