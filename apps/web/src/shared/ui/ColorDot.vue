<script setup lang="ts">
const { color } = defineProps<{ color: string }>()
</script>

<template>
  <i class="inline-block size-2 shrink-0 rounded-full" :style="{ background: color }" />
</template>
