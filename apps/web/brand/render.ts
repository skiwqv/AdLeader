import { readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, type Page } from '@playwright/test'

/**
 * Draws every picture in `public` from `favicon.svg`, `share.html` and the live dashboard.
 * Run it after changing the logo: `pnpm --filter @adledger/web brand`.
 */
const SITE = process.env.BRAND_SITE_URL ?? 'https://adledger.andreus0212.workers.dev'
const path = (name: string) => fileURLToPath(new URL(name, import.meta.url))

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL })
const svg = await readFile(path('../public/favicon.svg'), 'utf8')

/** `isFull` fills the corners: phones cut their own shape. `scale` leaves room for that cut. */
async function icon(page: Page, size: number, { isFull = false, scale = 1 } = {}) {
  const image = isFull ? svg.replace(' rx="8"', '') : svg
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(
    `<style>body{margin:0;${isFull ? 'background:#58c7d8;' : ''}display:grid;place-items:center;height:100vh}svg{width:${scale * 100}%;display:block}</style>${image}`,
  )
  return page.screenshot({ omitBackground: !isFull })
}

/** An .ico file is a short table of contents followed by ordinary PNG files. */
function toIco(images: { size: number; png: Buffer }[]) {
  const head = Buffer.alloc(6 + images.length * 16)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(images.length, 4)
  let offset = head.length
  images.forEach(({ size, png }, i) => {
    const entry = 6 + i * 16
    head.writeUInt8(size, entry)
    head.writeUInt8(size, entry + 1)
    head.writeUInt16LE(1, entry + 4)
    head.writeUInt16LE(32, entry + 6)
    head.writeUInt32LE(png.length, entry + 8)
    head.writeUInt32LE(offset, entry + 12)
    offset += png.length
  })
  return Buffer.concat([head, ...images.map(({ png }) => png)])
}

const page = await browser.newPage()
const small = []
for (const size of [16, 32, 48]) small.push({ size, png: await icon(page, size) })
await writeFile(path('../public/favicon.ico'), toIco(small))
await writeFile(path('../public/icon-192.png'), await icon(page, 192))
await writeFile(path('../public/icon-512.png'), await icon(page, 512))
await writeFile(
  path('../public/icon-maskable-512.png'),
  await icon(page, 512, { isFull: true, scale: 0.8 }),
)
await writeFile(
  path('../public/apple-touch-icon.png'),
  await icon(page, 180, { isFull: true, scale: 0.9 }),
)

const app = await browser.newPage({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1.5,
  colorScheme: 'light',
  reducedMotion: 'reduce',
})
await app.goto(`${SITE}/login`)
await app.getByRole('button', { name: 'Continue as Viewer' }).click()
await app.getByRole('img', { name: /Spend and revenue by day/ }).waitFor()
await app.getByRole('link', { name: /^Revenue/ }).waitFor()
await app.waitForTimeout(1500) // charts and counters finish drawing
await app.screenshot({ path: path('dashboard.png') })

await page.setViewportSize({ width: 1200, height: 630 })
await page.goto(new URL('share.html', import.meta.url).href)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: path('../public/share.png') })

await rm(path('dashboard.png'))
await browser.close()
