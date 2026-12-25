<script setup lang="ts">
import type { CampaignStatus } from '@adledger/schemas'
import { STATUS_LABELS } from '@/shared/lib/labels'

const { status } = defineProps<{ status: CampaignStatus }>()
</script>

<template>
  <span
    class="inline-flex items-center gap-2 font-medium whitespace-nowrap"
    :class="{ 'text-ink-2': status === 'draft' || status === 'done' }"
  >
    <i class="mark" :class="status" />{{ STATUS_LABELS[status] }}
  </span>
</template>

<style scoped>
/* shape changes along with colour, so status never relies on colour alone */
.mark {
  width: 10px;
  height: 10px;
  flex: none;
  border-radius: 50%;
}
.active {
  background: var(--st-active);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--st-active) 24%, transparent);
}
.paused {
  border-radius: 3px;
  background: linear-gradient(
    90deg,
    var(--st-paused) 38%,
    transparent 38% 62%,
    var(--st-paused) 62%
  );
}
.draft {
  border: 1.5px dashed var(--ink-2);
}
.done {
  background: var(--line-2);
}
</style>
