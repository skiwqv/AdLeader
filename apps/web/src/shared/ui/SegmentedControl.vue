<script setup lang="ts" generic="T extends string">
import { useElementSize } from '@vueuse/core'
import { ref, useTemplateRef, watch } from 'vue'

const { label, options } = defineProps<{
  label: string
  options: { id: T; name: string; count?: number }[]
}>()
const model = defineModel<T | undefined>({ required: true })

const root = useTemplateRef<HTMLElement>('root')
const { width } = useElementSize(root)
const thumb = ref<{ x: number; width: number } | null>(null)

watch(
  [model, () => options, width],
  () => {
    const active = root.value?.querySelector<HTMLElement>('[aria-pressed="true"]')
    thumb.value = active ? { x: active.offsetLeft, width: active.offsetWidth } : null
  },
  { flush: 'post', immediate: true, deep: true },
)
</script>

<template>
  <div
    ref="root"
    role="group"
    :aria-label="label"
    class="relative inline-flex max-w-full [scrollbar-width:none] overflow-x-auto rounded-control bg-track p-[3px]"
  >
    <span
      v-if="thumb"
      class="absolute inset-y-[3px] left-0 rounded-chip bg-thumb shadow-sm transition-[transform,width] duration-300 ease-out-soft"
      :style="{ transform: `translateX(${thumb.x}px)`, width: `${thumb.width}px` }"
    />
    <button
      v-for="option in options"
      :key="option.id"
      type="button"
      :aria-pressed="model === option.id"
      class="relative inline-flex h-8 items-center gap-1.5 rounded-chip px-3 font-medium whitespace-nowrap text-ink-2 transition-colors hover:text-ink focus-visible:-outline-offset-2 aria-pressed:text-ink max-lg:h-9"
      @click="model = option.id"
    >
      {{ option.name }}
      <span v-if="option.count !== undefined" class="font-normal opacity-75">
        {{ option.count }}
      </span>
    </button>
  </div>
</template>
