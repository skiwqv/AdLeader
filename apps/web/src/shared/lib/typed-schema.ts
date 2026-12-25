import type { TypedSchema } from 'vee-validate'
import type { z } from 'zod'

/** Connects Zod 4 schemas to VeeValidate, whose own adapter still targets Zod 3. */
export function toTypedSchema<TInput, TOutput>(
  schema: z.ZodType<TOutput, TInput>,
): TypedSchema<TInput, TOutput> {
  return {
    __type: 'VVTypedSchema',
    async parse(values) {
      const result = await schema.safeParseAsync(values)
      if (result.success) return { value: result.data, errors: [] }
      const byPath = new Map<string, string[]>()
      for (const { path, message } of result.error.issues) {
        const key = path.join('.')
        byPath.set(key, [...(byPath.get(key) ?? []), message])
      }
      return { errors: [...byPath].map(([path, errors]) => ({ path, errors })) }
    },
  }
}
