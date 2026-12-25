<script setup lang="ts">
import type { TransactionType } from '@adledger/schemas'
import { TYPE_COLORS, TYPE_LABELS } from '@/shared/lib/labels'
import ColorDot from '@/shared/ui/ColorDot.vue'

defineProps<{ type: TransactionType }>()
</script>

<template>
  <span class="inline-flex items-center gap-[7px] whitespace-nowrap">
    <ColorDot :color="TYPE_COLORS[type]" />{{ TYPE_LABELS[type] }}
  </span>
</template>
