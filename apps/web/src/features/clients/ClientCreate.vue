<script setup lang="ts">
import type { Client } from '@adledger/schemas'
import { useRoute, useRouter } from 'vue-router'
import { useToasts } from '@/shared/composables/useToasts'
import ClientForm from './components/ClientForm.vue'

const route = useRoute()
const router = useRouter()
const toasts = useToasts()

async function openCreated({ id }: Client) {
  toasts.success('Client created')
  await router.push({ name: 'client', params: { id } })
}
</script>

<template>
  <ClientForm
    title="New client"
    submit-label="Create client"
    :initial="{ name: '', industry: '', country: '', contactName: '', contactEmail: '' }"
    @saved="openCreated"
    @close="router.push({ name: 'clients', query: route.query })"
  />
</template>
