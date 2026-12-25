<script setup lang="ts">
import { clientInputSchema, type Client, type ClientInput } from '@adledger/schemas'
import { lazyValidation, useRecordForm } from '@/shared/composables/useRecordForm'
import FormDrawer from '@/shared/ui/FormDrawer.vue'
import FormField from '@/shared/ui/FormField.vue'
import { plainOptions } from '@/shared/ui/option'
import SelectField from '@/shared/ui/SelectField.vue'
import TextInput from '@/shared/ui/TextInput.vue'
import { useClientFacets, useSaveClient } from '../api'

const { id, initial } = defineProps<{
  title: string
  submitLabel: string
  /** set when editing */
  id?: string
  initial: ClientInput
}>()
const emit = defineEmits<{ saved: [client: Client]; close: [] }>()

const { data: facets } = useClientFacets()
const { mutateAsync: save } = useSaveClient()

const { errors, defineField, isDirty, isSubmitting, submit } = useRecordForm<ClientInput, Client>({
  schema: clientInputSchema,
  initial,
  save: (input) => save({ id, input }),
  onSaved: (client) => emit('saved', client),
})

const [name, nameAttrs] = defineField('name', lazyValidation)
const [industry] = defineField('industry')
const [country] = defineField('country')
const [contactName, contactNameAttrs] = defineField('contactName', lazyValidation)
const [contactEmail, contactEmailAttrs] = defineField('contactEmail', lazyValidation)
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
    <FormField v-slot="{ field }" label="Company name" :error="errors.name">
      <TextInput
        v-model="name"
        v-bind="field"
        maxlength="80"
        placeholder="Northwind Coffee"
        @blur="nameAttrs.onBlur"
      />
    </FormField>
    <div class="grid grid-cols-2 items-start gap-3">
      <FormField v-slot="{ field }" label="Industry" :error="errors.industry">
        <SelectField
          v-model="industry"
          v-bind="field"
          label="Industry"
          :options="plainOptions(facets?.industries)"
        />
      </FormField>
      <FormField v-slot="{ field }" label="Country" :error="errors.country">
        <SelectField
          v-model="country"
          v-bind="field"
          label="Country"
          :options="plainOptions(facets?.countries)"
        />
      </FormField>
    </div>
    <FormField v-slot="{ field }" label="Contact person" :error="errors.contactName">
      <TextInput
        v-model="contactName"
        v-bind="field"
        maxlength="80"
        placeholder="Full name"
        @blur="contactNameAttrs.onBlur"
      />
    </FormField>
    <FormField
      v-slot="{ field }"
      label="Contact email"
      :error="errors.contactEmail"
      hint="Reports and invoices go to this address."
    >
      <TextInput
        v-model="contactEmail"
        v-bind="field"
        type="email"
        placeholder="name@company.com"
        @blur="contactEmailAttrs.onBlur"
      />
    </FormField>
  </FormDrawer>
</template>
