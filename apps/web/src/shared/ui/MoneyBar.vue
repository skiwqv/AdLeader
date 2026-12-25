<script setup lang="ts">
import { computed } from 'vue'

/** Spend to the left of the axis, revenue to the right, on one shared scale. */
const { spend, revenue, max } = defineProps<{ spend: number; revenue: number; max: number }>()

const share = (value: number) => (value > 0 && max > 0 ? Math.max(1, (value / max) * 100) : 0)
const left = computed(() => `${share(spend)}%`)
const right = computed(() => `${share(revenue)}%`)
</script>

<template>
  <span class="axis relative grid min-h-[26px] grid-cols-2 items-center">
    <span class="flex h-2 justify-end px-[3px]">
      <i
        class="h-full origin-right animate-grow rounded-l-[4px] rounded-r-[1px] bg-spend"
        :style="{ width: left }"
      />
    </span>
    <span class="flex h-2 px-[3px]">
      <i
        class="h-full origin-left animate-grow rounded-l-[1px] rounded-r-[4px] bg-rev"
        :style="{ width: right }"
      />
    </span>
  </span>
</template>

<style scoped>
.axis::after {
  content: '';
  position: absolute;
  inset-block: 3px;
  left: calc(50% - 0.5px);
  width: 1px;
  background: var(--line-2);
}
</style>
