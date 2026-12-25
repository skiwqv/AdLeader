<script setup lang="ts">
import type { Order } from '@adledger/schemas'
import { ArrowDown, ArrowUp, EllipsisVertical, EyeOff, RotateCcw } from '@lucide/vue'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from 'reka-ui'
import { computed, type Component } from 'vue'
import type { ListColumn } from './columns'

const { column, order, canHide } = defineProps<{
  column: ListColumn
  /** set when the list is sorted by this column */
  order?: Order
  canHide: boolean
}>()
const emit = defineEmits<{ sort: [order: Order]; hide: []; resetWidths: [] }>()

const nextOrder = computed<Order>(() => {
  if (order) return order === 'asc' ? 'desc' : 'asc'
  return column.isDescFirst ? 'desc' : 'asc'
})

const actions = computed<{ name: string; icon: Component; run: () => void }[]>(() => [
  { name: 'Sort ascending', icon: ArrowUp, run: () => emit('sort', 'asc') },
  { name: 'Sort descending', icon: ArrowDown, run: () => emit('sort', 'desc') },
  { name: 'Reset widths', icon: RotateCcw, run: () => emit('resetWidths') },
  ...(canHide ? [{ name: 'Hide column', icon: EyeOff, run: () => emit('hide') }] : []),
])
</script>

<template>
  <div
    class="group/head flex h-full items-center pr-1.5 pl-3.5"
    :class="{ 'flex-row-reverse pr-3.5 pl-1.5': column.align === 'right' }"
  >
    <button
      type="button"
      class="group/sort flex h-[30px] min-w-0 items-center gap-1 rounded-md font-medium text-ink-2 hover:text-ink"
      :class="{
        'text-ink': order,
        'flex-row-reverse': column.align === 'right',
        'mx-auto': column.align === 'center',
      }"
      @click="emit('sort', nextOrder)"
    >
      <span class="truncate">{{ column.name }}</span>
      <component
        :is="order === 'asc' ? ArrowUp : ArrowDown"
        class="size-[15px] shrink-0 transition-opacity"
        :class="
          order ? '' : 'opacity-0 group-hover/sort:opacity-50 group-focus-visible/sort:opacity-50'
        "
      />
    </button>
    <DropdownMenuRoot :modal="false">
      <DropdownMenuTrigger
        :aria-label="`${column.name} column options`"
        class="grid size-[26px] shrink-0 place-items-center rounded-md text-ink-2 opacity-0 transition-opacity group-hover/head:opacity-100 hover:bg-track hover:text-ink focus-visible:opacity-100 data-[state=open]:opacity-100 max-lg:hidden"
        :class="{ 'mr-auto': column.align === 'right', 'ml-auto': !column.align }"
      >
        <EllipsisVertical class="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent
          align="end"
          :side-offset="4"
          class="z-50 w-52 animate-pop rounded-[14px] bg-raised p-2 font-normal shadow-float outline-none"
        >
          <DropdownMenuItem
            v-for="action in actions"
            :key="action.name"
            class="flex h-[38px] cursor-pointer items-center gap-2.5 rounded-lg px-2.5 outline-none data-highlighted:bg-track"
            @select="action.run()"
          >
            <component :is="action.icon" class="size-[18px] text-ink-2" />{{ action.name }}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </div>
</template>
