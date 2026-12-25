<script
  setup
  lang="ts"
  generic="TData extends { items: { id: string | number }[]; total: number }, TSort extends string"
>
import type { Order, PAGE_SIZES } from '@adledger/schemas'
import type { UseQueryReturnType } from '@tanstack/vue-query'
import { computed, watch } from 'vue'
import AppButton from '@/shared/ui/AppButton.vue'
import AppSkeleton from '@/shared/ui/AppSkeleton.vue'
import PageHeader from '@/shared/ui/PageHeader.vue'
import QueryState from '@/shared/ui/QueryState.vue'
import StateBlock from '@/shared/ui/StateBlock.vue'
import type { ListColumn } from './columns'
import ColumnsMenu from './ColumnsMenu.vue'
import DataTable from './DataTable.vue'
import ListPager from './ListPager.vue'
import SearchInput from './SearchInput.vue'
import { useTableColumns } from './useTableColumns'

type Row = TData['items'][number]
type Changes = {
  q?: string
  sort?: TSort
  order?: Order
  page?: number
  pageSize?: (typeof PAGE_SIZES)[number]
}

const { storageKey, columns, query, result } = defineProps<{
  title: string
  storageKey: string
  /** plural, for "No … match these filters" */
  unit: string
  columns: readonly ListColumn<TSort>[]
  query: Changes & Required<Pick<Changes, 'sort' | 'order' | 'page' | 'pageSize'>>
  result: UseQueryReturnType<TData, Error>
  hasFilters: boolean
}>()
const emit = defineEmits<{ change: [changes: Changes]; clear: []; open: [row: Row] }>()
defineSlots<
  {
    actions?: () => unknown
    filters: () => unknown
    totals: (props: { data: TData }) => unknown
  } & Record<`cell-${string}`, (props: { row: Row }) => unknown>
>()

const tableColumns = useTableColumns(storageKey, columns)
const isRefreshing = computed(() => result.isPlaceholderData.value)

// a link can point past the last page, for example after rows were deleted
watch(
  () => result.data.value,
  (data) => {
    if (!data || data.items.length || !data.total || isRefreshing.value) return
    emit('change', { page: Math.ceil(data.total / query.pageSize) })
  },
)
</script>

<template>
  <div class="flex h-full flex-col max-md:h-auto">
    <PageHeader :title="title"><slot name="actions" /></PageHeader>

    <div class="flex flex-wrap items-start gap-2 pb-3">
      <SearchInput
        class="w-[230px] max-lg:flex-1 max-lg:basis-50 max-md:basis-full"
        :value="query.q"
        :label="`Search ${unit}`"
        @search="emit('change', { q: $event })"
      />
      <div
        role="group"
        aria-label="Filters"
        class="flex min-w-0 flex-1 flex-wrap items-center gap-2 max-lg:order-1 max-lg:basis-full"
      >
        <slot name="filters" />
        <AppButton v-if="hasFilters" variant="ghost" @click="emit('clear')">Clear all</AppButton>
      </div>
      <ColumnsMenu :columns="tableColumns" />
    </div>

    <section
      class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-panel border border-line bg-panel"
      :aria-label="title"
      :aria-busy="isRefreshing"
    >
      <QueryState :query="result">
        <template #loading>
          <div class="grid gap-3 p-5">
            <AppSkeleton class="h-11 w-3/5" />
            <AppSkeleton v-for="i in 12" :key="i" class="h-[30px]" />
          </div>
        </template>
        <template #default="{ data }">
          <template v-if="data.total">
            <div class="flex flex-wrap items-center gap-x-8 gap-y-3 bg-tint px-5 py-3.5">
              <slot name="totals" :data="data" />
            </div>
            <DataTable
              class="transition-opacity"
              :class="{ 'opacity-60': isRefreshing }"
              :label="title"
              :rows="data.items as Row[]"
              :columns="tableColumns"
              :sort="query.sort"
              :order="query.order"
              @sort="(sort, order) => emit('change', { sort: sort as TSort, order })"
              @open="emit('open', $event)"
            >
              <template v-for="column in columns" :key="column.id" #[`cell-${column.id}`]="cell">
                <slot :name="`cell-${column.id}`" v-bind="cell" />
              </template>
            </DataTable>
            <ListPager
              :page="query.page"
              :page-size="query.pageSize"
              :total="data.total"
              @page="emit('change', { page: $event })"
              @page-size="emit('change', { pageSize: $event })"
            />
          </template>
          <StateBlock
            v-else
            :title="`No ${unit} match these filters`"
            text="Remove one of the filters or clear them all."
          >
            <AppButton variant="primary" @click="emit('clear')">Clear filters</AppButton>
          </StateBlock>
        </template>
      </QueryState>
    </section>
  </div>
</template>
