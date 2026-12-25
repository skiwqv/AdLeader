<script setup lang="ts">
import type { ClientQuery } from '@adledger/schemas'
import { Megaphone } from '@lucide/vue'
import { useClientFacets } from '@/features/clients/api'
import FilterAmount from '@/shared/list/FilterAmount.vue'
import FilterMulti from '@/shared/list/FilterMulti.vue'
import FilterToggle from '@/shared/list/FilterToggle.vue'
import { plainOptions } from '@/shared/ui/option'

const { query } = defineProps<{ query: ClientQuery }>()
const emit = defineEmits<{ change: [changes: Partial<ClientQuery>] }>()

const { data: facets } = useClientFacets()
</script>

<template>
  <FilterMulti
    :model-value="query.industry"
    label="Industry"
    :options="plainOptions(facets?.industries)"
    @update:model-value="emit('change', { industry: $event })"
  />
  <FilterMulti
    :model-value="query.country"
    label="Country"
    :options="plainOptions(facets?.countries)"
    @update:model-value="emit('change', { country: $event })"
  />
  <FilterAmount label="Spend" :min="query.min" :max="query.max" @change="emit('change', $event)" />
  <FilterToggle
    :model-value="query.active"
    label="Has active campaigns"
    :icon="Megaphone"
    @update:model-value="emit('change', { active: $event })"
  />
</template>
