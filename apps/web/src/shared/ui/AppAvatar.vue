<script setup lang="ts">
import { computed } from 'vue'

const { name, isLarge } = defineProps<{ name: string; isLarge?: boolean }>()

const HUES = [222, 16, 172, 322, 44, 262, 140, 200]
const hue = computed(() => {
  const sum = Array.from(name).reduce((total, char) => total + char.charCodeAt(0), 0)
  return HUES[sum % HUES.length]
})
</script>

<template>
  <i
    class="avatar inline-grid shrink-0 place-items-center leading-none font-semibold not-italic"
    :class="isLarge ? 'size-[38px] rounded-[11px] text-[19px]' : 'size-6 rounded-chip text-[13px]'"
    :style="{ '--hue': hue }"
    aria-hidden="true"
  >
    {{ name[0] }}
  </i>
</template>

<style scoped>
.avatar {
  background: hsl(var(--hue) 75% 90%);
  color: hsl(var(--hue) 65% 28%);
}
[data-theme='dark'] .avatar,
.navy .avatar {
  background: hsl(var(--hue) 38% 27%);
  color: hsl(var(--hue) 85% 84%);
}
</style>
