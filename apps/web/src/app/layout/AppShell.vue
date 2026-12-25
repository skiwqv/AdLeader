<script setup lang="ts">
import { onKeyStroke } from '@vueuse/core'
import { nextTick, ref, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { SIDEBAR, useSettingsStore } from '@/stores/settings'
import AppSidebar from './AppSidebar.vue'
import CommandPalette from './CommandPalette.vue'
import SidebarEdge from './SidebarEdge.vue'

const route = useRoute()
const settings = useSettingsStore()
const isPaletteOpen = ref(false)
const isResizing = ref(false)
const main = useTemplateRef<HTMLElement>('main')

const onShortcut = (key: string, run: () => void) =>
  onKeyStroke(
    // by position, so shortcuts work in any keyboard layout
    (event) => (event.ctrlKey || event.metaKey) && event.code === key,
    (event) => {
      event.preventDefault()
      run()
    },
  )
onShortcut('KeyK', () => (isPaletteOpen.value = true))
onShortcut('KeyB', () => (settings.isSidebarCollapsed = !settings.isSidebarCollapsed))

watch(
  () => route.path,
  async () => {
    await nextTick()
    main.value?.scrollTo(0, 0)
  },
)
</script>

<template>
  <div
    class="shell"
    :class="{ 'is-resizing': isResizing }"
    :style="{
      '--sidebar': `${settings.isSidebarCollapsed ? SIDEBAR.collapsed : settings.sidebarWidth}px`,
    }"
  >
    <a
      href="#main"
      class="fixed -top-16 left-3 z-50 rounded-control bg-act px-3.5 py-2.5 text-act-ink focus:top-3"
      @click.prevent="main?.focus()"
    >
      Skip to content
    </a>
    <AppSidebar @search="isPaletteOpen = true" />
    <SidebarEdge v-model:is-resizing="isResizing" />
    <main
      id="main"
      ref="main"
      tabindex="-1"
      class="overflow-y-auto pr-5 pb-5 pl-6 outline-none max-md:px-3 max-md:pb-4"
    >
      <RouterView />
    </main>
    <CommandPalette v-model:open="isPaletteOpen" />
  </div>
</template>

<style scoped>
.shell {
  position: relative;
  display: grid;
  grid-template-columns: var(--sidebar) minmax(0, 1fr);
  height: 100dvh;
  transition: grid-template-columns 0.28s var(--ease);
}
.is-resizing {
  cursor: col-resize;
  user-select: none;
  transition: none;
}
@media (width < 47.5rem) {
  .shell {
    grid-template: minmax(0, 1fr) auto / minmax(0, 1fr);
  }
}
</style>
