import { useStorage } from '@vueuse/core'
import { computed } from 'vue'
import { restoreOrder, type ListColumn } from './columns'

interface StoredColumns {
  order: string[] | null
  hidden: string[] | null
  widths: Record<string, number> | null
}

/** Column choice, order and widths, remembered per list. */
export function useTableColumns(key: string, columns: readonly ListColumn[]) {
  const ids = columns.map((column) => column.id)
  const byId = new Map(columns.map((column) => [column.id, column]))
  const hiddenByDefault = columns.filter((c) => c.isHiddenByDefault).map((c) => c.id)

  const empty: StoredColumns = { order: null, hidden: null, widths: null }
  const stored = useStorage<StoredColumns>(`adledger:columns:${key}`, empty, undefined, {
    mergeDefaults: true,
  })

  const order = computed(() => restoreOrder(stored.value.order, ids))
  const hidden = computed(() => new Set(stored.value.hidden ?? hiddenByDefault))
  const ordered = computed(() => order.value.flatMap((id) => byId.get(id) ?? []))
  const visible = computed(() => {
    const shown = ordered.value.filter((column) => !hidden.value.has(column.id))
    return shown.length ? shown : ordered.value
  })

  function setVisible(id: string, isVisible: boolean) {
    const next = new Set(hidden.value)
    if (isVisible) next.delete(id)
    else next.add(id)
    stored.value.hidden = [...next]
  }

  function move(id: string, toIndex: number) {
    if (toIndex < 0 || toIndex >= ids.length) return
    const next = order.value.filter((other) => other !== id)
    next.splice(toIndex, 0, id)
    stored.value.order = next
  }

  const setWidths = (widths: Record<string, number> | null) => (stored.value.widths = widths)
  const reset = () => (stored.value = { ...empty })

  return {
    ordered,
    visible,
    hidden,
    order,
    widths: computed(() => stored.value.widths),
    setVisible,
    move,
    setWidths,
    reset,
  }
}

export type TableColumns = ReturnType<typeof useTableColumns>
