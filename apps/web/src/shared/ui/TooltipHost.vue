<script setup lang="ts">
import { useElementSize, useEventListener, useWindowSize } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'
import { activeTip, hideTip } from './tooltip'

const GAP = 16
const EDGE = 8

const box = useTemplateRef<HTMLElement>('box')
const size = useElementSize(box, undefined, { box: 'border-box' })
const screen = useWindowSize()

const position = computed(() => {
  const tip = activeTip.value
  if (!tip) return {}
  const { width, height } = { width: size.width.value, height: size.height.value }
  const isTight = tip.x + GAP + width > screen.width.value - EDGE
  const x = isTight ? tip.x - width - GAP : tip.x + GAP
  const y = Math.min(tip.y - height / 2, screen.height.value - height - EDGE)
  return {
    transform: `translate(${Math.max(EDGE, Math.round(x))}px, ${Math.max(EDGE, Math.round(y))}px)`,
    visibility: width ? ('visible' as const) : ('hidden' as const),
  }
})

useEventListener(window, 'scroll', hideTip, { capture: true, passive: true })
</script>

<template>
  <Teleport to="body">
    <div
      v-if="activeTip"
      ref="box"
      role="tooltip"
      class="pointer-events-none fixed top-0 left-0 z-60 max-w-80 min-w-15 rounded-[11px] bg-raised px-3 py-2.5 shadow-float"
      :style="position"
    >
      <p :class="activeTip.rows?.length ? 'mb-1.5 font-semibold' : 'font-medium'">
        {{ activeTip.title }}
      </p>
      <p
        v-for="row in activeTip.rows"
        :key="row.label"
        class="flex items-center gap-2 leading-[1.65] whitespace-nowrap"
      >
        <i
          class="size-2 shrink-0 rounded-full"
          :style="{ background: row.color ?? 'transparent' }"
        />
        <span class="mr-3.5 text-ink-2">{{ row.label }}</span>
        <b class="ml-auto font-semibold">{{ row.value }}</b>
      </p>
    </div>
  </Teleport>
</template>
