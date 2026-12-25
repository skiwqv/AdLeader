<script setup lang="ts">
const { title, isNavy } = defineProps<{ title?: string; isNavy?: boolean }>()
</script>

<template>
  <section
    class="min-w-0 rounded-panel border border-line bg-panel px-5 py-5 max-sm:px-4"
    :class="{ 'navy border-transparent': isNavy }"
    :aria-label="title"
  >
    <header v-if="title" class="mb-3.5 flex min-h-[34px] flex-wrap items-center gap-x-4 gap-y-2">
      <h2 class="mr-auto font-display text-[17px] leading-tight font-semibold tracking-[-0.01em]">
        {{ title }}
      </h2>
      <slot name="actions" />
    </header>
    <slot />
  </section>
</template>
