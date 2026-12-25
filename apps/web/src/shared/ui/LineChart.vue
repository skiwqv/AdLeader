<script setup lang="ts">
import {
  CategoryScale,
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  type ChartData,
  type ChartOptions,
} from 'chart.js'
import { usePreferredReducedMotion } from '@vueuse/core'
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { useMoney } from '@/shared/composables/useMoney'
import { formatDay } from '@/shared/lib/format'
import { useSettingsStore } from '@/stores/settings'
import { crosshair, referenceLine } from './chart-plugins'
import { hideTip, showTip } from './tooltip'

const { days, series, hasGap, reference } = defineProps<{
  label: string
  days: string[]
  series: ChartSeries[]
  /** tints the space between the first and the second line: profit or loss */
  hasGap?: boolean
  reference?: { name: string; value: number }
}>()

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  crosshair,
  referenceLine,
)

export interface ChartSeries {
  name: string
  values: number[]
  /** name of a colour token, e.g. `--spend` */
  color: `--${string}`
}

const settings = useSettingsStore()
const { money } = useMoney()
const reducedMotion = usePreferredReducedMotion()
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
let chart: Chart<'line'> | null = null

/** Canvas can't use CSS variables, so tokens are read where the chart stands (it may be on navy). */
function readTokens() {
  const style = getComputedStyle(canvas.value ?? document.documentElement)
  return (name: string) => style.getPropertyValue(name).trim()
}
const withAlpha = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`

function buildData(): ChartData<'line'> {
  const token = readTokens()
  return {
    labels: days,
    datasets: series.map(({ name, values, color }, i) => ({
      label: name,
      data: values,
      borderColor: token(color),
      pointHoverBackgroundColor: token(color),
      pointHoverBorderColor: token('--panel'),
      fill:
        hasGap && i === 1
          ? {
              target: 0,
              above: withAlpha(token(color), 20),
              below: withAlpha(token(series[0]?.color ?? color), 28),
            }
          : false,
    })),
  }
}

function buildOptions(): ChartOptions<'line'> {
  const token = readTokens()
  const ticks = { color: token('--ink-2'), font: { family: 'Geist Variable', size: 13 } }
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: reducedMotion.value === 'reduce' ? false : { duration: 600, easing: 'easeOutQuart' },
    interaction: { mode: 'index', intersect: false },
    layout: { padding: { top: reference ? 22 : 8 } },
    elements: {
      // monotone: smooth, but never bulges past the real values
      line: { borderWidth: 2, cubicInterpolationMode: 'monotone' },
      point: { radius: 0, hoverRadius: 5, hoverBorderWidth: 2 },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          ...ticks,
          maxRotation: 0,
          autoSkipPadding: 40,
          callback: (_, i) => formatDay(days[i] ?? ''),
        },
      },
      y: {
        beginAtZero: true,
        suggestedMax: reference?.value,
        grid: { color: token('--line') },
        border: { display: false },
        ticks: { ...ticks, maxTicksLimit: 6, padding: 8, callback: (v) => money(+v, 'compact') },
      },
    },
    plugins: {
      crosshair: { color: token('--line-2') },
      referenceLine: reference && {
        value: reference.value,
        text: `${reference.name} ${money(reference.value)}`,
        color: token('--ink-2'),
        textColor: token('--ink'),
      },
    },
    onHover: (event, active) => showPoint(active[0]?.index, event.native),
  }
}

function showPoint(index: number | undefined, event?: Event | null) {
  const day = index === undefined ? undefined : days[index]
  if (index === undefined || !day || !chart) return hideTip()
  const rows = series
    .map(({ name, values, color }) => ({
      label: name,
      value: money(values[index] ?? 0),
      color: readTokens()(color),
    }))
    .reverse()
  const [first, second] = series
  if (hasGap && first && second) {
    const net = (second.values[index] ?? 0) - (first.values[index] ?? 0)
    rows.push({ label: 'Net', value: money(net), color: 'transparent' })
  }
  const box = chart.canvas.getBoundingClientRect()
  const y = event instanceof MouseEvent ? event.clientY : box.top + box.height / 2
  showTip(
    { title: formatDay(day, true), rows },
    box.left + (chart.scales.x?.getPixelForValue(index) ?? 0),
    y,
  )
}

let keyIndex = -1
function moveBy(step: number) {
  if (!chart) return
  const start = step > 0 ? -1 : days.length
  keyIndex = Math.min(days.length - 1, Math.max(0, (keyIndex < 0 ? start : keyIndex) + step))
  chart.setActiveElements(series.map((_, datasetIndex) => ({ datasetIndex, index: keyIndex })))
  chart.update('none')
  showPoint(keyIndex)
}
function leave() {
  keyIndex = -1
  hideTip()
  chart?.setActiveElements([])
  chart?.update('none')
}

onMounted(() => {
  if (!canvas.value) return
  chart = new Chart(canvas.value, { type: 'line', data: buildData(), options: buildOptions() })
})
onBeforeUnmount(() => {
  chart?.destroy()
  chart = null
  hideTip()
})

watch(
  [() => days, () => series, () => reference, () => settings.isDark, () => settings.currency],
  () => {
    if (!chart) return
    chart.data = buildData()
    chart.options = buildOptions()
    chart.update()
  },
  { flush: 'post' },
)
</script>

<template>
  <!-- arrow keys walk through the days, the tooltip follows -->
  <!-- eslint-disable vuejs-accessibility/no-static-element-interactions -->
  <div
    class="relative h-74 rounded-md"
    role="img"
    :aria-label="label"
    tabindex="0"
    @pointerleave="leave"
    @blur="leave"
    @keydown.left.prevent="moveBy(-1)"
    @keydown.right.prevent="moveBy(1)"
  >
    <canvas ref="canvas" />
  </div>
  <!-- eslint-enable vuejs-accessibility/no-static-element-interactions -->
</template>
