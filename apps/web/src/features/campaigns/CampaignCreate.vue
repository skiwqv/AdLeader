<script setup lang="ts">
import { addDays, today, type Campaign } from '@adledger/schemas'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToasts } from '@/shared/composables/useToasts'
import CampaignForm from './components/CampaignForm.vue'

/** Opens over the campaign list, or over a client page with that client already chosen. */
const { clientId = '' } = defineProps<{ clientId?: string }>()

const route = useRoute()
const router = useRouter()
const toasts = useToasts()

const pageBelow = computed(() =>
  clientId
    ? { name: 'client', params: { id: clientId } }
    : { name: 'campaigns', query: route.query },
)

async function openCreated({ id }: Campaign) {
  toasts.success('Campaign created')
  await router.push({ name: 'campaign', params: { id } })
}
</script>

<template>
  <CampaignForm
    title="New campaign"
    submit-label="Create campaign"
    :initial="{
      name: '',
      clientId,
      channels: [],
      startDate: today(),
      endDate: addDays(today(), 29),
      status: 'draft',
    }"
    @saved="openCreated"
    @close="router.push(pageBelow)"
  />
</template>
