<script setup lang="ts">
import { PAGE_SIZES } from '@adledger/schemas'
import { ChevronDown, ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed } from 'vue'
import { formatNumber } from '@/shared/lib/format'
import AppButton from '@/shared/ui/AppButton.vue'
import AppPopover from '@/shared/ui/AppPopover.vue'
import OptionList from '@/shared/ui/OptionList.vue'

type PageSize = (typeof PAGE_SIZES)[number]

const { page, pageSize, total } = defineProps<{ page: number; pageSize: number; total: number }>()
const emit = defineEmits<{ page: [page: number]; pageSize: [size: PageSize] }>()

const pages = computed(() => Math.max(1, Math.ceil(total / pageSize)))
const range = computed(() => {
  const from = (page - 1) * pageSize + 1
  return `${formatNumber(from)}–${formatNumber(Math.min(page * pageSize, total))} of ${formatNumber(total)}`
})
const sizes = PAGE_SIZES.map((size) => ({ id: String(size), name: `${size} per page` }))

function jump(event: Event) {
  const input = event.target as HTMLInputElement
  const next = Math.min(pages.value, Math.max(1, Math.floor(Number(input.value)) || page))
  input.value = String(next)
  emit('page', next)
}
</script>

<template>
  <footer class="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line px-3.5 py-2">
    <AppPopover label="Rows per page" content-class="w-44 p-2">
      <template #trigger>
        <AppButton variant="ghost" size="sm">{{ pageSize }} per page<ChevronDown /></AppButton>
      </template>
      <template #default="{ close }">
        <OptionList
          label="Rows per page"
          :options="sizes"
          :selected="[String(pageSize)]"
          @pick="(emit('pageSize', Number($event) as PageSize), close())"
        />
      </template>
    </AppPopover>
    <span class="ml-auto">{{ range }}</span>
    <AppButton
      size="icon"
      aria-label="Previous page"
      :disabled="page <= 1"
      @click="emit('page', page - 1)"
    >
      <ChevronLeft />
    </AppButton>
    <label class="flex items-center gap-1.5 whitespace-nowrap">
      <span class="sr-only">Page</span>
      <input
        class="field h-[34px] w-14 px-1 text-center"
        inputmode="numeric"
        :value="page"
        @change="jump"
      />
      of {{ formatNumber(pages) }}
    </label>
    <AppButton
      size="icon"
      aria-label="Next page"
      :disabled="page >= pages"
      @click="emit('page', page + 1)"
    >
      <ChevronRight />
    </AppButton>
  </footer>
</template>
