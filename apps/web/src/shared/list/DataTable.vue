<script setup lang="ts" generic="TRow extends { id: string | number }">
import type { Order } from '@adledger/schemas'
import {
  columnOrderingFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  tableFeatures,
  useTable,
  type ColumnSizingState,
  type Header,
  type Updater,
} from '@tanstack/vue-table'
import { useElementSize, useMediaQuery } from '@vueuse/core'
import { computed, ref, useTemplateRef } from 'vue'
import ColumnHeader from './ColumnHeader.vue'
import { COLUMN_WIDTH, fitWidths, type ListColumn } from './columns'
import type { TableColumns } from './useTableColumns'

const { rows, columns, sort, order } = defineProps<{
  label: string
  rows: TRow[]
  columns: TableColumns
  sort: string
  order: Order
}>()
const emit = defineEmits<{ sort: [sort: string, order: Order]; open: [row: TRow] }>()
defineSlots<Record<`cell-${string}`, (props: { row: TRow }) => unknown>>()

const features = tableFeatures({
  columnOrderingFeature,
  columnVisibilityFeature,
  columnSizingFeature,
  columnResizingFeature,
})
type Head = Header<typeof features, TRow>

const scroller = useTemplateRef<HTMLElement>('scroller')
const { width: available } = useElementSize(scroller)
const isCompact = useMediaQuery('(max-width: 1000px)')

// columns fill the table until someone drags an edge; from then on their widths are kept
const defaultWidth = (column: ListColumn) =>
  isCompact.value ? (column.compactSize ?? column.size) : column.size
const sizing = computed<ColumnSizingState>(() => {
  const saved = columns.widths.value
  const widths = columns.visible.value.map((column) => ({
    id: column.id,
    width: saved?.[column.id] ?? defaultWidth(column),
  }))
  return saved
    ? Object.fromEntries(widths.map(({ id, width }) => [id, width]))
    : fitWidths(widths, available.value)
})

function setSizing(update: Updater<ColumnSizingState>) {
  const next = typeof update === 'function' ? update(sizing.value) : update
  columns.setWidths({ ...columns.widths.value, ...next })
}

const table = useTable({
  features,
  data: computed(() => rows),
  columns: columns.ordered.value.map((column) => ({
    id: column.id,
    size: column.size,
    minSize: COLUMN_WIDTH.min,
    maxSize: COLUMN_WIDTH.max,
  })),
  getRowId: (row: TRow) => String(row.id),
  columnResizeMode: 'onChange',
  onColumnSizingChange: setSizing,
  state: computed(() => ({
    columnSizing: sizing.value,
    columnOrder: columns.order.value,
    columnVisibility: Object.fromEntries(
      columns.ordered.value.map((c) => [c.id, columns.visible.value.includes(c)]),
    ),
  })),
})

const columnById = computed(() => new Map(columns.ordered.value.map((c) => [c.id, c])))
const heads = computed(() =>
  (table.getHeaderGroups()[0]?.headers ?? []).flatMap((head) => {
    const column = columnById.value.get(head.column.id)
    return column ? [{ head, column }] : []
  }),
)
const total = computed(() => heads.value.reduce((sum, { head }) => sum + head.getSize(), 0))
const spare = computed(() => Math.max(0, available.value - total.value))

function resizeBy(head: Head, delta: number) {
  const width = Math.min(COLUMN_WIDTH.max, Math.max(COLUMN_WIDTH.min, head.getSize() + delta))
  setSizing((old) => ({ ...old, [head.column.id]: width }))
}
const resetWidth = (column: ListColumn) =>
  setSizing((old) => ({ ...old, [column.id]: defaultWidth(column) }))

// one tab stop for the whole body, arrows move between rows
const current = ref(0)
function onRowKeydown(event: KeyboardEvent, index: number, row: TRow) {
  if (event.target !== event.currentTarget) return
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
  if (!step && event.key !== 'Enter') return
  // without this the same Enter also presses whatever gets focus in the opened panel
  event.preventDefault()
  if (!step) return emit('open', row)
  const next = Math.min(rows.length - 1, Math.max(0, index + step))
  current.value = next
  const body = (event.currentTarget as HTMLElement).parentElement
  ;(body?.children[next] as HTMLElement | undefined)?.focus()
}

function openByClick(event: MouseEvent, row: TRow) {
  if (!(event.target as Element).closest('a')) emit('open', row)
}

const ariaSort = (id: string) =>
  id !== sort ? 'none' : order === 'asc' ? 'ascending' : 'descending'
const alignClass = (column: ListColumn) => ({
  'text-right': column.align === 'right',
  'text-ink-2': column.isMuted,
})
</script>

<template>
  <div ref="scroller" class="min-h-0 flex-1 overflow-auto">
    <table
      class="table-fixed border-separate border-spacing-0"
      :style="{ width: `${total + spare}px` }"
      :aria-label="label"
    >
      <colgroup>
        <col v-for="{ head } in heads" :key="head.id" :style="{ width: `${head.getSize()}px` }" />
        <col :style="{ width: `${spare}px` }" />
      </colgroup>
      <thead>
        <tr>
          <!-- earlier headers lie above later ones, so the next one doesn't cover the resize handle -->
          <th
            v-for="({ head, column }, i) in heads"
            :key="head.id"
            scope="col"
            :aria-sort="ariaSort(column.id)"
            :style="{ zIndex: heads.length - i + 1 }"
            class="sticky top-0 h-10 border-y border-line bg-panel p-0 text-left"
          >
            <ColumnHeader
              :column="column"
              :order="column.id === sort ? order : undefined"
              :can-hide="heads.length > 1"
              @sort="emit('sort', column.id, $event)"
              @hide="columns.setVisible(column.id, false)"
              @reset-widths="columns.setWidths(null)"
            />
            <!-- a focusable separator is the ARIA pattern for a resize handle -->
            <!-- eslint-disable vuejs-accessibility/no-static-element-interactions -->
            <span
              role="separator"
              aria-orientation="vertical"
              tabindex="0"
              :aria-label="`Resize ${column.name} column`"
              :aria-valuenow="head.getSize()"
              :aria-valuemin="COLUMN_WIDTH.min"
              :aria-valuemax="COLUMN_WIDTH.max"
              class="handle"
              :class="{
                'is-active': head.column.getIsResizing(),
                'is-last': i === heads.length - 1,
              }"
              @mousedown="head.getResizeHandler()($event)"
              @touchstart.passive="head.getResizeHandler()($event)"
              @dblclick="resetWidth(column)"
              @keydown.left.prevent="resizeBy(head, -COLUMN_WIDTH.step)"
              @keydown.right.prevent="resizeBy(head, COLUMN_WIDTH.step)"
            />
            <!-- eslint-enable vuejs-accessibility/no-static-element-interactions -->
          </th>
          <td class="sticky top-0 z-1 border-y border-line bg-panel p-0" />
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(row, i) in table.getRowModel().rows"
          :key="row.id"
          :tabindex="i === current ? 0 : -1"
          class="group/row cursor-pointer focus-visible:-outline-offset-2"
          @click="openByClick($event, row.original)"
          @keydown="onRowKeydown($event, i, row.original)"
        >
          <td
            v-for="{ column } in heads"
            :key="column.id"
            class="h-(--row) truncate border-b border-line px-3.5 transition-colors group-hover/row:bg-hover max-lg:pr-2 max-lg:pl-3"
            :class="alignClass(column)"
          >
            <slot :name="`cell-${column.id}`" :row="row.original" />
          </td>
          <td class="border-b border-line p-0 transition-colors group-hover/row:bg-hover" />
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.handle {
  position: absolute;
  inset-block: 0;
  right: -6px;
  z-index: 3;
  width: 12px;
  cursor: col-resize;
  touch-action: none;
  outline: none;
}
/* the last handle stays inside, otherwise it causes a scrollbar by itself */
.handle.is-last {
  right: 0;
}
.handle::after {
  content: '';
  position: absolute;
  inset-block: 11px;
  left: 5px;
  width: 1px;
  background: var(--line-2);
  opacity: 0.5;
  transition: all 0.15s;
}
.handle:hover::after,
.handle:focus-visible::after,
.handle.is-active::after {
  inset-block: 4px;
  left: 4px;
  width: 3px;
  border-radius: 2px;
  background: var(--focus);
  opacity: 1;
}
</style>
