<script setup lang="ts">
import { roi, type ChannelStats, type Period } from '@adledger/schemas'
import { computed } from 'vue'
import { useMoney } from '@/shared/composables/useMoney'
import { formatPercent } from '@/shared/lib/format'
import { CHANNEL_LABELS } from '@/shared/lib/labels'
import AppPanel from '@/shared/ui/AppPanel.vue'
import { vTip } from '@/shared/ui/tooltip'

const { channels, period } = defineProps<{ channels: ChannelStats; period: Period }>()

const { money } = useMoney()
const columns = computed(() => {
  const max = Math.max(1, ...channels.map((item) => item.spend))
  const total = channels.reduce((sum, item) => sum + item.spend, 0)
  return channels.map(({ channel, spend, revenue }) => ({
    channel,
    spend,
    height: spend / max,
    tip: {
      title: CHANNEL_LABELS[channel],
      rows: [
        { label: 'Spend', value: money(spend), color: 'var(--spend)' },
        { label: 'Share of spend', value: formatPercent(total ? spend / total : null, 1) },
        { label: 'Revenue', value: money(revenue), color: 'var(--rev)' },
        { label: 'ROI', value: formatPercent(roi(spend, revenue), 1) },
      ],
    },
  }))
})
</script>

<template>
  <AppPanel title="Spend by channel">
    <div class="grid h-74 grid-cols-4 gap-2">
      <RouterLink
        v-for="(column, i) in columns"
        :key="column.channel"
        v-tip="column.tip"
        :to="{
          name: 'transactions',
          query: { type: 'spend', channel: column.channel, ...period },
        }"
        class="group flex flex-col rounded-control py-1.5"
      >
        <span class="flex min-h-0 flex-1 flex-col items-center justify-end gap-[7px]">
          <b class="font-medium">{{ money(column.spend, 'compact') }}</b>
          <i class="bar" :style="{ '--height': column.height, animationDelay: `${i * 60}ms` }" />
        </span>
        <span class="pt-2 text-center text-ink-2 group-hover:text-ink">
          {{ CHANNEL_LABELS[column.channel] }}
        </span>
      </RouterLink>
    </div>
  </AppPanel>
</template>

<style scoped>
.bar {
  width: 100%;
  max-width: 84px;
  height: calc((100% - 30px) * var(--height));
  border-radius: 10px 10px 3px 3px;
  background: repeating-linear-gradient(
    -45deg,
    var(--spend) 0 5px,
    color-mix(in srgb, var(--spend) 62%, var(--panel)) 5px 10px
  );
  transform-origin: bottom;
  transition: height 0.4s var(--ease);
  animation: rise 0.6s var(--ease) both;
}
.group:hover .bar,
.group:focus-visible .bar {
  background: var(--spend);
}
@keyframes rise {
  from {
    transform: scaleY(0);
  }
}
</style>
