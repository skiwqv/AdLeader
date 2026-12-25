import { shallowRef, type ObjectDirective } from 'vue'

export interface TipRow {
  label: string
  value: string
  color?: string
}
export interface TipContent {
  title: string
  rows?: TipRow[]
}

export const activeTip = shallowRef<(TipContent & { x: number; y: number }) | null>(null)

export const showTip = (content: TipContent, x: number, y: number) =>
  (activeTip.value = { ...content, x, y })
export const hideTip = () => (activeTip.value = null)

const contents = new WeakMap<Element, TipContent | null>()

function followPointer(event: PointerEvent) {
  const content = contents.get(event.currentTarget as Element)
  if (content) showTip(content, event.clientX, event.clientY)
}

function showAtElement(event: FocusEvent) {
  const element = event.currentTarget as HTMLElement
  const content = contents.get(element)
  if (!content || !element.matches(':focus-visible, :has(:focus-visible)')) return
  const box = element.getBoundingClientRect()
  showTip(content, box.right - 8, box.top + box.height / 2)
}

/** `v-tip="'text'"` or `v-tip="{ title, rows }"`. A falsy value turns the tooltip off. */
export const vTip: ObjectDirective<HTMLElement, TipContent | string | null | false | undefined> = {
  mounted(element, { value }) {
    contents.set(element, normalize(value))
    element.addEventListener('pointermove', followPointer)
    element.addEventListener('pointerleave', hideTip)
    element.addEventListener('focusin', showAtElement)
    element.addEventListener('focusout', hideTip)
  },
  updated(element, { value }) {
    contents.set(element, normalize(value))
  },
  beforeUnmount(element) {
    if (element.matches(':hover, :focus-within')) hideTip()
  },
}

function normalize(value: TipContent | string | null | false | undefined): TipContent | null {
  if (typeof value === 'string') return { title: value }
  return value === false ? null : (value ?? null)
}
