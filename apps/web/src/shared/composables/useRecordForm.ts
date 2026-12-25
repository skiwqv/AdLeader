import { useForm, type GenericObject } from 'vee-validate'
import { computed, ref } from 'vue'
import type { z } from 'zod'
import { ApiError } from '@/shared/lib/http'
import { toTypedSchema } from '@/shared/lib/typed-schema'
import { useToasts } from './useToasts'

/** Errors appear after leaving a field or submitting, and go away while typing. */
export const lazyValidation = (state: { errors: string[] }) => ({
  validateOnModelUpdate: state.errors.length > 0,
})

/** Create and edit forms: validation, dirty state, saving and server-side field errors. */
export function useRecordForm<TInput extends GenericObject, TRecord>(options: {
  schema: z.ZodType<TInput>
  initial: Partial<TInput>
  save: (input: TInput) => Promise<TRecord>
  onSaved: (record: TRecord) => unknown
}) {
  const toasts = useToasts()
  const isSaved = ref(false)
  const form = useForm<TInput>({
    validationSchema: toTypedSchema(options.schema),
    // vee-validate types initial values through its own deep partial
    initialValues: options.initial as never,
  })

  const submit = form.handleSubmit(async (values) => {
    try {
      const record = await options.save(values)
      isSaved.value = true
      await options.onSaved(record)
    } catch (error) {
      const details = error instanceof ApiError ? error.details : {}
      if (Object.keys(details).length) form.setErrors(details as never)
      else toasts.error(error)
    }
  })

  return {
    errors: form.errors,
    defineField: form.defineField,
    isSubmitting: form.isSubmitting,
    isDirty: computed(() => form.meta.value.dirty && !isSaved.value),
    submit,
  }
}
