import { computed } from 'vue'
import { CURRENCIES, formatMoney, type MoneyStyle } from '@/shared/lib/format'
import { useSettingsStore } from '@/stores/settings'

/** Money formatting in the currency picked in Settings. Reactive when used in templates. */
export function useMoney() {
  const settings = useSettingsStore()
  const symbol = computed(() => CURRENCIES[settings.currency].symbol)
  const rate = computed(() => CURRENCIES[settings.currency].rate)
  const round = (value: number) => Math.round(value * 100) / 100

  return {
    symbol,
    money: (usd: number, style?: MoneyStyle) => formatMoney(usd, settings.currency, style),
    toDisplay: (usd: number) => round(usd * rate.value),
    fromDisplay: (amount: number) => round(amount / rate.value),
  }
}
