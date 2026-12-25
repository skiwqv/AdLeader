<script setup lang="ts" generic="T extends string | number | undefined">
const {
  prefix,
  suffix,
  type = 'text',
} = defineProps<{
  prefix?: string
  suffix?: string
  type?: 'text' | 'email' | 'password' | 'number'
}>()
defineOptions({ inheritAttrs: false })
const [model, modifiers] = defineModel<T>({
  set: (value) => (modifiers.number && value !== '' ? (Number(value) as T) : value),
})
</script>

<template>
  <span class="relative block">
    <span
      v-if="prefix"
      class="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-ink-2"
    >
      {{ prefix }}
    </span>
    <!-- the label comes from FormField through the passed id -->
    <!-- eslint-disable-next-line vuejs-accessibility/form-control-has-label -->
    <input
      v-model="model"
      v-bind="$attrs"
      :type="type"
      class="number field h-11 text-[15px]"
      :class="{ 'pl-7': prefix, 'pr-13': suffix }"
    />
    <span
      v-if="suffix"
      class="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-ink-2"
    >
      {{ suffix }}
    </span>
    <slot />
  </span>
</template>

<style scoped>
.number {
  appearance: textfield;
}
.number::-webkit-inner-spin-button {
  appearance: none;
}
</style>
