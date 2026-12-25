<script setup lang="ts">
/** A drawing of the ledger, not data: nothing to hover and hidden from screen readers. */
const rows = Array.from({ length: 30 }, (_, i) => {
  const wave = (speed: number, shift: number) => (Math.sin(i * speed + shift) + 1) / 2
  const spent = 22 + 34 * wave(0.9, 1) + 18 * wave(2.3, 0)
  return { spent, earned: Math.min(96, spent * (0.95 + 0.6 * wave(0.45, 4))) }
})
</script>

<template>
  <section
    aria-hidden="true"
    class="navy pointer-events-none flex flex-col rounded-[20px] bg-panel px-[5vw] pt-[30px] pb-6"
  >
    <div class="grid grid-cols-2 gap-7 pb-4 font-display text-[22px] leading-none font-semibold">
      <span class="text-right">Spent</span><span>Earned</span>
    </div>
    <div class="relative flex flex-1 flex-col">
      <i class="absolute inset-y-0 left-1/2 w-px bg-line-2" />
      <div
        v-for="(row, i) in rows"
        :key="i"
        class="grid min-h-3.5 flex-1 grid-cols-2 items-center"
        :style="{ '--delay': `${i * 18}ms` }"
      >
        <span class="flex h-[58%] justify-end px-[3px]">
          <i class="bar origin-right bg-spend" :style="{ width: `${row.spent}%` }" />
        </span>
        <span class="flex h-[58%] px-[3px]">
          <i class="bar origin-left bg-brand" :style="{ width: `${row.earned}%` }" />
        </span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.bar {
  height: 100%;
  border-radius: 5px;
  animation: grow-x 0.8s var(--ease) both;
  animation-delay: var(--delay);
}
@keyframes grow-x {
  from {
    transform: scaleX(0);
  }
}
</style>
