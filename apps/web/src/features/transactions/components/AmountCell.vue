<script setup lang="ts">
import type { Transaction } from '@adledger/schemas'
import { computed } from 'vue'
import { useMoney } from '@/shared/composables/useMoney'
import { CHANNEL_LABELS, TYPE_COLORS, TYPE_LABELS } from '@/shared/lib/labels'
import { vTip } from '@/shared/ui/tooltip'

/** Money out on the left of the axis, money in on the right. A narrow column keeps only the sum. */
const { transaction, max } = defineProps<{ transaction: Transaction; max: number }>()

const { money } = useMoney()
const isIncome = computed(() => transaction.type === 'revenue')
const amount = computed(() => money(transaction.amount, 'exact'))
const color = computed(() => TYPE_COLORS[transaction.type])
const width = computed(() => `${Math.max(3, (transaction.amount / max) * 100)}%`)
const tip = computed(() => ({
  title: TYPE_LABELS[transaction.type],
  rows: [
    { label: 'Amount', value: amount.value, color: color.value },
    { label: 'Channel', value: CHANNEL_LABELS[transaction.channel] },
  ],
}))
</script>

<template>
  <div class="wrap">
    <div v-tip="tip" class="cell" :class="transaction.type">
      <span class="sum pr-2.5">{{ isIncome ? '' : `−${amount}` }}</span>
      <span class="side justify-end border-r border-line-2">
        <i v-if="!isIncome" class="out" :style="{ width, background: color }" />
      </span>
      <span class="side"
        ><i v-if="isIncome" class="in" :style="{ width, background: color }"
      /></span>
      <span class="sum">{{ isIncome ? `+${amount}` : '' }}</span>
    </div>
  </div>
</template>

<style scoped>
.wrap {
  container-type: inline-size;
}
.cell {
  display: grid;
  grid-template-columns: minmax(88px, 1fr) minmax(0, 56px) minmax(0, 56px) minmax(88px, 1fr);
  align-items: center;
  max-width: 360px;
  height: calc(var(--row) - 1px);
  margin-inline: auto;
  font-weight: 500;
  white-space: nowrap;
}
.sum {
  text-align: right;
}
.side {
  display: flex;
  align-items: center;
  height: 100%;
  padding-inline: 3px;
}
.side i {
  height: 8px;
}
.out {
  border-radius: 4px 1px 1px 4px;
}
.in {
  border-radius: 1px 4px 4px 1px;
}
.revenue {
  color: var(--rev-ink);
}
.refund {
  color: var(--refund-ink);
}
@container (width < 235px) {
  .cell {
    display: flex;
    justify-content: flex-end;
  }
  .side,
  .sum:empty {
    display: none;
  }
  .sum {
    padding: 0;
  }
}
</style>
