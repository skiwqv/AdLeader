<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import type { RouteLocationRaw } from 'vue-router'
import AnimatedNumber from '@/shared/ui/AnimatedNumber.vue'
import DeltaPill from './DeltaPill.vue'

defineProps<{
  label: string
  value: number | null
  previous: number | null
  format: (value: number) => string
  to: RouteLocationRaw
  isLead?: boolean
  unit?: 'percent' | 'points'
  isNeutral?: boolean
}>()
</script>

<template>
  <RouterLink :to="to" class="card group" :class="{ 'is-lead': isLead }">
    <h2 class="pr-10 text-[15px] leading-tight font-medium">{{ label }}</h2>
    <span class="badge go">
      <ArrowUpRight class="size-[18px] transition-transform group-hover:rotate-45" />
    </span>
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span v-if="value === null" class="font-display text-[clamp(24px,2.05vw,36px)] font-semibold">
        n/a
      </span>
      <AnimatedNumber
        v-else
        :value="value"
        :format="format"
        class="text-[clamp(24px,2.05vw,36px)]"
      />
      <DeltaPill
        class="badge"
        :current="value"
        :previous="previous"
        :unit="unit"
        :is-neutral="isNeutral"
      />
    </div>
  </RouterLink>
</template>

<style scoped>
.card {
  position: relative;
  display: grid;
  align-content: space-between;
  gap: 14px;
  min-height: 128px;
  padding: 18px 20px;
  border-radius: 14px;
  background: var(--tint);
  transition: background-color 0.15s;
}
.card:hover {
  background: var(--select);
}
.badge {
  background: var(--panel);
}
[data-theme='dark'] .badge {
  background: var(--track);
}
.go {
  position: absolute;
  top: 14px;
  right: 14px;
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
}
.card.is-lead {
  background: var(--brand);
  color: var(--brand-ink);
}
.card.is-lead:hover {
  background: color-mix(in srgb, var(--brand) 86%, #fff);
}
.card.is-lead .badge {
  background: #fff;
  color: var(--brand-ink);
}
</style>
