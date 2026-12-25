<script setup lang="ts">
import { campaignInputSchema, type Campaign, type CampaignInput } from '@adledger/schemas'
import { CalendarDays, ChevronDown } from '@lucide/vue'
import { useClientOptions } from '@/features/clients/api'
import { lazyValidation, useRecordForm } from '@/shared/composables/useRecordForm'
import { lengthPresets } from '@/shared/lib/date-presets'
import { formatDayRange } from '@/shared/lib/format'
import { STATUS_LABELS, toOptions } from '@/shared/lib/labels'
import AppPopover from '@/shared/ui/AppPopover.vue'
import FormDrawer from '@/shared/ui/FormDrawer.vue'
import FormField from '@/shared/ui/FormField.vue'
import RangeCalendar from '@/shared/ui/RangeCalendar.vue'
import SelectField from '@/shared/ui/SelectField.vue'
import TextInput from '@/shared/ui/TextInput.vue'
import { useSaveCampaign } from '../api'
import ChannelPicker from './ChannelPicker.vue'

const { id, initial } = defineProps<{
  title: string
  submitLabel: string
  /** set when editing */
  id?: string
  initial: Partial<CampaignInput>
}>()
const emit = defineEmits<{ saved: [campaign: Campaign]; close: [] }>()

const STATUSES = toOptions(STATUS_LABELS)
const { data: clients } = useClientOptions()
const { mutateAsync: save } = useSaveCampaign()

const { errors, defineField, isDirty, isSubmitting, submit } = useRecordForm<
  CampaignInput,
  Campaign
>({
  schema: campaignInputSchema,
  initial,
  save: (input) => save({ id, input }),
  onSaved: (campaign) => emit('saved', campaign),
})

const [name, nameAttrs] = defineField('name', lazyValidation)
const [clientId] = defineField('clientId')
const [channels] = defineField('channels')
const [budget, budgetAttrs] = defineField('budget', lazyValidation)
const [startDate] = defineField('startDate')
const [endDate] = defineField('endDate')
const [status] = defineField('status')
</script>

<template>
  <FormDrawer
    :title="title"
    :submit-label="submitLabel"
    :is-dirty="isDirty"
    :is-saving="isSubmitting"
    @submit="submit"
    @close="emit('close')"
  >
    <FormField v-slot="{ field }" label="Name" :error="errors.name">
      <TextInput
        v-model="name"
        v-bind="field"
        maxlength="80"
        placeholder="Spring collection launch"
        @blur="nameAttrs.onBlur"
      />
    </FormField>
    <FormField v-slot="{ field }" label="Client" :error="errors.clientId">
      <SelectField
        v-model="clientId"
        v-bind="field"
        label="Client"
        :options="clients ?? []"
        placeholder="Choose a client"
        has-avatars
      />
    </FormField>
    <ChannelPicker v-model="channels" :error="errors.channels" />
    <FormField v-slot="{ field }" label="Budget" :error="errors.budget">
      <TextInput
        v-model.number="budget"
        v-bind="field"
        type="number"
        min="1"
        step="any"
        inputmode="decimal"
        placeholder="10000"
        prefix="$"
        suffix="USD"
        @blur="budgetAttrs.onBlur"
      />
    </FormField>
    <FormField v-slot="{ field }" label="Dates" :error="errors.startDate ?? errors.endDate">
      <AppPopover label="Campaign dates" content-class="w-auto">
        <template #trigger>
          <button
            v-bind="field"
            type="button"
            class="flex field h-11 items-center gap-2 text-left text-[15px]"
          >
            <CalendarDays class="size-[18px] text-ink-2" />
            <span class="flex-1">{{ formatDayRange(startDate, endDate) }}</span>
            <ChevronDown class="size-4 text-ink-2" />
          </button>
        </template>
        <template #default="{ close }">
          <RangeCalendar
            :period="{ from: startDate, to: endDate }"
            :presets="lengthPresets(startDate, [30, 60, 90])"
            is-compact
            @apply="((startDate = $event.from), (endDate = $event.to), close())"
          />
        </template>
      </AppPopover>
    </FormField>
    <FormField v-slot="{ field }" label="Status" :error="errors.status">
      <SelectField v-model="status" v-bind="field" label="Status" :options="STATUSES" />
    </FormField>
  </FormDrawer>
</template>
