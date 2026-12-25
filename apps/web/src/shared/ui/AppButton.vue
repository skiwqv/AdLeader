<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'

const {
  variant = 'default',
  size = 'md',
  type = 'button',
  to,
} = defineProps<{
  variant?: 'default' | 'primary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg' | 'icon'
  type?: 'button' | 'submit'
  /** renders a link instead of a button */
  to?: RouteLocationRaw
}>()

const VARIANTS = {
  default: 'bg-panel shadow-ring hover:bg-hover',
  primary: 'bg-act text-act-ink font-semibold hover:bg-act-hover',
  danger: 'bg-danger text-panel font-semibold hover:brightness-110',
  ghost: 'text-ink-2 hover:bg-track hover:text-ink',
}
const SIZES = {
  sm: 'h-8 px-3',
  md: 'h-[38px] px-3.5 max-lg:h-[42px]',
  lg: 'h-[46px] px-4 text-[15px]',
  icon: 'size-[34px]',
}
</script>

<template>
  <component
    :is="to ? RouterLink : 'button'"
    v-bind="to ? { to } : { type }"
    class="inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-[18px] [&_svg]:shrink-0"
    :class="[VARIANTS[variant], SIZES[size]]"
  >
    <slot />
  </component>
</template>
