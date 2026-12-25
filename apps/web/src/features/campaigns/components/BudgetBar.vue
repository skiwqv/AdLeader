<script setup lang="ts">
import { pace, today, type Campaign } from '@adledger/schemas'
import { TriangleAlert } from '@lucide/vue'
import { computed } from 'vue'
import { useMoney } from '@/shared/composables/useMoney'
import { formatPercent } from '@/shared/lib/format'
import { vTip, type TipContent } from '@/shared/ui/tooltip'

/** Spent share of the budget; the mark shows how much of the run has passed. */
const { campaign } = defineProps<{ campaign: Campaign; isLarge?: boolean }>()

const ISSUES = { over: 'Over budget', fast: 'Fast pace' }

const { money } = useMoney()
const progress = computed(() => pace(campaign, today()))
const isRunning = computed(() => campaign.status === 'active')
const tip = computed<TipContent>(() => {
  const { spent, budget, name } = campaign
  const { spent: share, time } = progress.value
  const left = budget - spent
  return {
    title: name,
    rows: [
      { label: 'Spent', value: `${money(spent)}, ${formatPercent(share)}`, color: 'var(--spend)' },
      { label: left < 0 ? 'Over by' : 'Left', value: money(Math.abs(left)) },
      { label: 'Budget', value: money(budget) },
      ...(isRunning.value
        ? [{ label: 'Time passed', value: formatPercent(time), color: 'var(--ink)' }]
        : []),
    ],
  }
})
</script>

<template>
  <div v-tip="tip" class="grid gap-1.5" :class="{ 'py-2': !isLarge }">
    <div class="flex justify-between gap-3 leading-tight whitespace-nowrap">
      <span class="truncate">
        <b class="font-medium">{{ money(campaign.spent) }}</b> of {{ money(campaign.budget) }}
      </span>
      <span v-if="progress.issue" class="flex items-center gap-1 font-medium text-refund-ink">
        <TriangleAlert class="size-[15px]" />{{ ISSUES[progress.issue] }}
      </span>
      <span v-else class="text-ink-2">{{ formatPercent(progress.spent) }}</span>
    </div>
    <div class="relative rounded-full bg-track" :class="isLarge ? 'h-2.5' : 'h-1.5'">
      <i
        v-if="campaign.spent"
        class="block h-full min-w-[3px] origin-left animate-grow rounded-full"
        :class="progress.issue ? 'bg-refund' : 'bg-spend'"
        :style="{ width: `${Math.min(100, progress.spent * 100)}%` }"
      />
      <i
        v-if="isRunning"
        class="rounded-px absolute -inset-y-[3px] -ml-px w-0.5 bg-ink shadow-[0_0_0_1.5px_var(--panel)]"
        :style="{ left: `${progress.time * 100}%` }"
      />
    </div>
  </div>
</template>
