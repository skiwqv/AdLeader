<script setup lang="ts" generic="T">
import type { UseQueryReturnType } from '@tanstack/vue-query'
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { ApiError } from '@/shared/lib/http'
import AppButton from './AppButton.vue'
import StateBlock from './StateBlock.vue'

/** Loading, error with retry, not found, or data: every screen handles a request the same way. */
const { query } = defineProps<{
  query: Pick<UseQueryReturnType<T, Error>, 'data' | 'error' | 'refetch'>
  /** where to go when the record does not exist */
  listRoute?: RouteLocationRaw
}>()
defineSlots<{ default: (props: { data: T }) => unknown; loading: () => unknown }>()

const data = computed(() => query.data.value)
const isMissing = computed(
  () => query.error.value instanceof ApiError && query.error.value.status === 404,
)
</script>

<template>
  <slot v-if="data !== undefined" :data="data as T" />
  <StateBlock
    v-else-if="isMissing && listRoute"
    title="This page doesn’t exist"
    text="The record was deleted or the link is wrong."
  >
    <AppButton variant="primary" :to="listRoute">Back to the list</AppButton>
  </StateBlock>
  <StateBlock
    v-else-if="query.error.value"
    tone="error"
    title="Couldn’t load the data"
    text="The server took too long to respond or is not available. Your filters are still here."
  >
    <AppButton variant="primary" @click="query.refetch()">Try again</AppButton>
  </StateBlock>
  <div v-else aria-busy="true" aria-label="Loading"><slot name="loading" /></div>
</template>
