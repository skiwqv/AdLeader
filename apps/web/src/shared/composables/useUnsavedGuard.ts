import { useEventListener } from '@vueuse/core'
import { toValue, type MaybeRefOrGetter } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useConfirm } from './useConfirm'

/** Asks before unsaved edits are lost: on navigation and on tab close. Use it inside a route. */
export function useUnsavedGuard(isDirty: MaybeRefOrGetter<boolean>) {
  const { confirm } = useConfirm()

  onBeforeRouteLeave(
    () =>
      !toValue(isDirty) ||
      confirm({
        title: 'Discard changes?',
        text: 'What you entered in this form will be lost.',
        confirm: 'Discard',
        cancel: 'Keep editing',
        isDanger: true,
      }),
  )
  useEventListener(window, 'beforeunload', (event) => {
    if (toValue(isDirty)) event.preventDefault()
  })
}
