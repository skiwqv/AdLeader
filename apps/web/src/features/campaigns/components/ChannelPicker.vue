<script setup lang="ts">
import type { Channel } from '@adledger/schemas'
import { Check } from '@lucide/vue'
import { useId } from 'vue'
import { CHANNEL_LABELS, toOptions } from '@/shared/lib/labels'
import ColorDot from '@/shared/ui/ColorDot.vue'

defineProps<{ error?: string }>()
const model = defineModel<Channel[]>({ required: true })

const CHANNELS = toOptions(CHANNEL_LABELS)
const errorId = useId()
</script>

<template>
  <fieldset :aria-describedby="error ? errorId : undefined">
    <legend class="mb-[7px] font-medium">Channels</legend>
    <div class="grid grid-cols-2 gap-2">
      <label
        v-for="{ id, name } in CHANNELS"
        :key="id"
        class="flex h-11 cursor-pointer items-center gap-2.5 rounded-control border border-line-2 bg-field px-3 font-medium transition-colors has-checked:border-focus has-checked:bg-select has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
      >
        <input v-model="model" type="checkbox" :value="id" class="peer sr-only" />
        <ColorDot :color="`var(--ch-${id})`" />{{ name }}
        <Check
          class="ml-auto size-[18px] scale-50 text-focus opacity-0 transition peer-checked:scale-100 peer-checked:opacity-100"
        />
      </label>
    </div>
    <p v-if="error" :id="errorId" class="mt-[7px] animate-nudge text-danger">{{ error }}</p>
  </fieldset>
</template>
