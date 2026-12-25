<script setup lang="ts">
defineProps<{ title: string; text: string }>()
</script>

<template>
  <section
    class="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-5 not-first:border-t not-first:border-line"
  >
    <div class="flex-1 basis-70">
      <h2 class="text-[15px] font-medium">{{ title }}</h2>
      <p class="text-ink-2">{{ text }}</p>
    </div>
    <slot />
  </section>
</template>
