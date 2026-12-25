<script setup lang="ts">
import type { Client, ClientInput } from '@adledger/schemas'
import { useRouter } from 'vue-router'
import { useToasts } from '@/shared/composables/useToasts'
import { useClient } from './api'
import ClientForm from './components/ClientForm.vue'

const { id } = defineProps<{ id: string }>()

const router = useRouter()
const toasts = useToasts()
const { data: client } = useClient(() => id)

const toInput = (c: Client): ClientInput => ({
  name: c.name,
  industry: c.industry,
  country: c.country,
  contactName: c.contactName,
  contactEmail: c.contactEmail,
})
const close = () => router.push({ name: 'client', params: { id } })
async function finish() {
  toasts.success('Changes saved')
  await close()
}
</script>

<template>
  <ClientForm
    v-if="client"
    :id="id"
    title="Edit client"
    submit-label="Save changes"
    :initial="toInput(client)"
    @saved="finish"
    @close="close"
  />
</template>
