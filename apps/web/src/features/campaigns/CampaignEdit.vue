<script setup lang="ts">
import type { Campaign, CampaignInput } from '@adledger/schemas'
import { useRouter } from 'vue-router'
import { useToasts } from '@/shared/composables/useToasts'
import { useCampaign } from './api'
import CampaignForm from './components/CampaignForm.vue'

const { id } = defineProps<{ id: string }>()

const router = useRouter()
const toasts = useToasts()
const { data: campaign } = useCampaign(() => id)

const toInput = (c: Campaign): CampaignInput => ({
  name: c.name,
  clientId: c.clientId,
  channels: [...c.channels],
  budget: c.budget,
  startDate: c.startDate,
  endDate: c.endDate,
  status: c.status,
})
const close = () => router.push({ name: 'campaign', params: { id } })
async function finish() {
  toasts.success('Changes saved')
  await close()
}
</script>

<template>
  <CampaignForm
    v-if="campaign"
    :id="id"
    title="Edit campaign"
    submit-label="Save changes"
    :initial="toInput(campaign)"
    @saved="finish"
    @close="close"
  />
</template>
