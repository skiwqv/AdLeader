import { shallowRef } from 'vue'

export interface ConfirmOptions {
  title: string
  text: string
  confirm: string
  cancel?: string
  isDanger?: boolean
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (isConfirmed: boolean) => void
}

const pending = shallowRef<PendingConfirm | null>(null)

/** `if (await confirm({...}))`: the dialog itself is rendered once by ConfirmHost. */
export function useConfirm() {
  const confirm = (options: ConfirmOptions) =>
    new Promise<boolean>((resolve) => {
      pending.value?.resolve(false)
      pending.value = { ...options, resolve }
    })

  function settle(isConfirmed: boolean) {
    pending.value?.resolve(isConfirmed)
    pending.value = null
  }

  return { pending, confirm, settle }
}
