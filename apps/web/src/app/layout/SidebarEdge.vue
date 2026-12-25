<script setup lang="ts">
import { ChevronLeft } from '@lucide/vue'
import { useEventListener } from '@vueuse/core'
import { vTip } from '@/shared/ui/tooltip'
import { SIDEBAR, useSettingsStore } from '@/stores/settings'

/** Drag to resize; dragging far left collapses the sidebar and keeps the width it had. */
const isResizing = defineModel<boolean>('isResizing', { required: true })
const settings = useSettingsStore()

const KEY_STEP = 16
let widthBefore = SIDEBAR.default

function start(event: PointerEvent) {
  if (event.button !== 0) return
  event.preventDefault()
  widthBefore = settings.sidebarWidth
  isResizing.value = true
}

useEventListener(window, 'pointermove', (event) => {
  if (!isResizing.value) return
  const isCollapsed = event.clientX < SIDEBAR.collapseBelow
  settings.isSidebarCollapsed = isCollapsed
  settings.sidebarWidth = isCollapsed ? widthBefore : event.clientX
})
useEventListener(window, ['pointerup', 'pointercancel', 'blur'], () => (isResizing.value = false))

function resizeBy(delta: number) {
  if (settings.isSidebarCollapsed) settings.isSidebarCollapsed = delta < 0
  else if (settings.sidebarWidth + delta < SIDEBAR.min) settings.isSidebarCollapsed = true
  else settings.sidebarWidth += delta
}
function reset() {
  settings.isSidebarCollapsed = false
  settings.sidebarWidth = SIDEBAR.default
}
</script>

<template>
  <div class="edge max-md:hidden" :class="{ 'is-active': isResizing }">
    <!-- a focusable separator is the ARIA pattern for a splitter -->
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -->
    <span
      class="line"
      role="separator"
      aria-orientation="vertical"
      aria-label="Sidebar width"
      :aria-valuenow="settings.sidebarWidth"
      :aria-valuemin="SIDEBAR.min"
      :aria-valuemax="SIDEBAR.max"
      tabindex="0"
      @pointerdown="start"
      @dblclick="reset"
      @keydown.left.prevent="resizeBy(-KEY_STEP)"
      @keydown.right.prevent="resizeBy(KEY_STEP)"
    />
    <button
      v-tip="`${settings.isSidebarCollapsed ? 'Expand' : 'Collapse'} sidebar, Ctrl B`"
      type="button"
      class="absolute top-[22px] grid size-7 place-items-center rounded-full bg-brand text-brand-ink shadow-[0_0_0_3px_var(--canvas)] transition-transform hover:scale-110"
      :class="settings.isSidebarCollapsed ? '-left-[3px]' : '-left-2'"
      :aria-label="settings.isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
      :aria-expanded="!settings.isSidebarCollapsed"
      @click="settings.isSidebarCollapsed = !settings.isSidebarCollapsed"
    >
      <ChevronLeft
        class="size-4 stroke-[2.4] transition-transform duration-300"
        :class="{ 'rotate-180': settings.isSidebarCollapsed }"
      />
    </button>
  </div>
</template>

<style scoped>
.edge {
  position: absolute;
  inset-block: 0;
  left: var(--sidebar);
  z-index: 5;
  width: 12px;
  margin-left: -6px;
  transition: left 0.28s var(--ease);
}
.edge.is-active {
  transition: none;
}
.line {
  position: absolute;
  inset: 0;
  cursor: col-resize;
  touch-action: none;
  outline: none;
}
.line::after {
  content: '';
  position: absolute;
  inset-block: 0;
  left: 5px;
  width: 3px;
  background: var(--brand);
  opacity: 0;
  transition: opacity 0.15s;
}
.line:hover::after,
.line:focus-visible::after,
.is-active .line::after {
  opacity: 1;
}
</style>
