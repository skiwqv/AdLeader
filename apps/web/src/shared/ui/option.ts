import type { Component } from 'vue'

export interface UiOption<T extends string = string> {
  id: T
  name: string
  hint?: string
  icon?: Component
}

/** For lists where the name is the value. */
export const plainOptions = (names: string[] = []): UiOption[] =>
  names.map((name) => ({ id: name, name }))
