<script setup lang="ts">
import { campaignQuerySchema } from '@adledger/schemas'
import { computed } from 'vue'
import { useCampaigns } from '@/features/campaigns/api'
import BudgetBar from '@/features/campaigns/components/BudgetBar.vue'
import { formatDayRange } from '@/shared/lib/format'
import AppPanel from '@/shared/ui/AppPanel.vue'
import AppSkeleton from '@/shared/ui/AppSkeleton.vue'
import ChannelPill from '@/shared/ui/ChannelPill.vue'
import QueryState from '@/shared/ui/QueryState.vue'
import StateBlock from '@/shared/ui/StateBlock.vue'
import StatusTag from '@/shared/ui/StatusTag.vue'
import { useAuthStore } from '@/stores/auth'

const { clientId } = defineProps<{ clientId: string }>()

const auth = useAuthStore()
const result = useCampaigns(
  computed(() =>
    campaignQuerySchema.parse({ clientId, sort: 'dates', order: 'desc', pageSize: '100' }),
  ),
)
</script>

<template>
  <AppPanel title="Campaigns">
    <QueryState :query="result">
      <template #loading><AppSkeleton class="h-60" /></template>
      <template #default="{ data }">
        <div v-if="data.items.length" class="overflow-x-auto">
          <table class="simple">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Status</th>
                <th>Channels</th>
                <th>Dates</th>
                <th class="w-[34%] min-w-62">Budget</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="campaign in data.items" :key="campaign.id">
                <td>
                  <RouterLink
                    :to="{ name: 'campaign', params: { id: campaign.id } }"
                    class="font-medium underline-offset-3 hover:underline"
                  >
                    {{ campaign.name }}
                  </RouterLink>
                </td>
                <td><StatusTag :status="campaign.status" /></td>
                <td>
                  <span class="flex gap-[5px]">
                    <ChannelPill
                      v-for="channel in campaign.channels"
                      :key="channel"
                      :channel="channel"
                    />
                  </span>
                </td>
                <td>{{ formatDayRange(campaign.startDate, campaign.endDate) }}</td>
                <td><BudgetBar :campaign="campaign" /></td>
              </tr>
            </tbody>
          </table>
        </div>
        <StateBlock
          v-else
          title="No campaigns yet"
          :text="
            auth.canEdit
              ? 'Create the first one to start tracking spend.'
              : 'They appear here once someone creates one.'
          "
        />
      </template>
    </QueryState>
  </AppPanel>
</template>
