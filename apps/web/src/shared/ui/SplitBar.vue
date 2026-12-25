<script setup lang="ts">
import { computed } from 'vue'
import { useMoney } from '@/shared/composables/useMoney'
import { formatPercent } from '@/shared/lib/format'
import { vTip } from './tooltip'

const { parts } = defineProps<{ parts: { label: string; value: number; color: string }[] }>()

const { money } = useMoney()
const visible = computed(() => parts.filter((part) => part.value > 0))
const total = computed(() => visible.value.reduce((sum, part) => sum + part.value, 0))
</script>

<template>
  <div
    class="flex h-3.5 origin-left animate-grow gap-[3px] overflow-hidden rounded-full"
    aria-hidden="true"
  >
    <i
      v-for="part in visible"
      :key="part.label"
      v-tip="{
        title: part.label,
        rows: [
          { label: 'Amount', value: money(part.value), color: part.color },
          { label: 'Share of turnover', value: formatPercent(part.value / total, 1) },
        ],
      }"
      class="min-w-[5px] basis-0 rounded-[3px] transition-[flex-grow,filter] duration-500 hover:brightness-110"
      :style="{ flexGrow: part.value / total, background: part.color }"
    />
  </div>
</template>
