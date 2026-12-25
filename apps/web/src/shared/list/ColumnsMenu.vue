<script setup lang="ts">
import { ArrowDown, ArrowUp, Columns3, GripVertical, RotateCcw } from '@lucide/vue'
import { SwitchRoot, SwitchThumb } from 'reka-ui'
import { ref } from 'vue'
import AppButton from '@/shared/ui/AppButton.vue'
import AppPopover from '@/shared/ui/AppPopover.vue'
import type { TableColumns } from './useTableColumns'

const { columns } = defineProps<{ columns: TableColumns }>()

const { ordered, visible, hidden } = columns
const dragged = ref<string | null>(null)

function drop(index: number) {
  if (dragged.value) columns.move(dragged.value, index)
  dragged.value = null
}
</script>

<template>
  <AppPopover label="Columns">
    <template #trigger>
      <AppButton><Columns3 />Columns</AppButton>
    </template>
    <ul>
      <!-- dragging is a shortcut for the pointer; the arrow buttons do the same from the keyboard -->
      <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -->
      <li
        v-for="(column, i) in ordered"
        :key="column.id"
        draggable="true"
        class="flex cursor-grab items-center gap-0.5 rounded-lg hover:bg-hover"
        :class="{ 'opacity-40': dragged === column.id }"
        @dragstart="dragged = column.id"
        @dragend="dragged = null"
        @dragover.prevent
        @drop.prevent="drop(i)"
      >
        <GripVertical class="size-[18px] shrink-0 text-line-2" />
        <SwitchRoot
          :id="`column-${column.id}`"
          :model-value="!hidden.has(column.id)"
          :disabled="visible.length === 1 && !hidden.has(column.id)"
          class="ml-1.5 h-[18px] w-8 shrink-0 rounded-full bg-line-2 p-0.5 transition-colors disabled:opacity-50 data-[state=checked]:bg-act"
          @update:model-value="columns.setVisible(column.id, $event)"
        >
          <SwitchThumb
            class="block size-3.5 rounded-full bg-panel transition-transform data-[state=checked]:translate-x-3.5"
          />
        </SwitchRoot>
        <label :for="`column-${column.id}`" class="flex-1 cursor-pointer py-2 pl-2.5">
          {{ column.name }}
        </label>
        <AppButton
          variant="ghost"
          size="icon"
          :aria-label="`Move ${column.name} left`"
          :disabled="i === 0"
          @click="columns.move(column.id, i - 1)"
        >
          <ArrowUp />
        </AppButton>
        <AppButton
          variant="ghost"
          size="icon"
          :aria-label="`Move ${column.name} right`"
          :disabled="i === ordered.length - 1"
          @click="columns.move(column.id, i + 1)"
        >
          <ArrowDown />
        </AppButton>
      </li>
    </ul>
    <div class="mt-2 border-t border-line pt-2">
      <AppButton variant="ghost" size="sm" @click="columns.reset"
        ><RotateCcw />Reset columns</AppButton
      >
    </div>
  </AppPopover>
</template>
