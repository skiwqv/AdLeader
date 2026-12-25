import type { ChartType, Plugin } from 'chart.js'

interface CrosshairOptions {
  color?: string
}
interface ReferenceLineOptions {
  value?: number
  text?: string
  color?: string
  textColor?: string
}

declare module 'chart.js' {
  // the parameter has to match the original declaration
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface PluginOptionsByType<TType extends ChartType> {
    crosshair?: CrosshairOptions
    referenceLine?: ReferenceLineOptions
  }
}

/** A vertical line through the hovered day. */
export const crosshair: Plugin<'line', CrosshairOptions> = {
  id: 'crosshair',
  beforeDatasetsDraw(chart, _, { color }) {
    const { ctx, chartArea } = chart
    const [active] = chart.getActiveElements()
    if (!active || !color) return
    ctx.save()
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.moveTo(active.element.x, chartArea.top)
    ctx.lineTo(active.element.x, chartArea.bottom)
    ctx.stroke()
    ctx.restore()
  },
}

/** A dashed horizontal line with a caption, e.g. the campaign budget. */
export const referenceLine: Plugin<'line', ReferenceLineOptions> = {
  id: 'referenceLine',
  afterDatasetsDraw({ ctx, chartArea, scales }, _, { value, text, color, textColor }) {
    if (value === undefined || !scales.y || !color || !textColor) return
    const y = scales.y.getPixelForValue(value)
    ctx.save()
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.setLineDash([6, 4])
    ctx.beginPath()
    ctx.moveTo(chartArea.left, y)
    ctx.lineTo(chartArea.right, y)
    ctx.stroke()
    ctx.fillStyle = textColor
    ctx.font = "500 13px 'Geist Variable', sans-serif"
    ctx.fillText(text ?? '', chartArea.left + 6, y - 8)
    ctx.restore()
  },
}
