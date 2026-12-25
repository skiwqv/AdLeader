<script setup lang="ts">
import { ArrowDown, ArrowUp } from '@lucide/vue'
import { computed } from 'vue'
import { formatNumber } from '@/shared/lib/format'
import { change } from '../lib/change'

const {
  current,
  previous,
  unit = 'percent',
} = defineProps<{
  current: number | null
  previous: number | null
  /** ratios change by points, not by percent */
  unit?: 'percent' | 'points'
  /** spend going up is neither good nor bad */
  isNeutral?: boolean
}>()

const delta = computed(() => change(current, previous, unit))
</script>

<template>
  <span
    class="pill inline-flex h-[26px] items-center gap-0.5 rounded-full pr-2.5 pl-2 text-[13px] font-medium"
    :class="!delta || isNeutral ? 'text-ink-2' : delta > 0 ? 'text-good' : 'text-danger'"
  >
    <template v-if="delta === null">Nothing to compare</template>
    <template v-else>
      <component :is="delta > 0 ? ArrowUp : ArrowDown" v-if="delta" class="size-4" />
      <span class="sr-only">{{ delta < 0 ? 'Down' : 'Up' }} </span>
      {{ formatNumber(Math.abs(delta)) }}{{ unit === 'points' ? ' pts' : '%' }}
    </template>
  </span>
</template>
