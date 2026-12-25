import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { signIn } from './helpers'

test('columns: hide, resize and keep both after a reload', async ({ page }) => {
  await signIn(page, 'Viewer', '/transactions')
  const head = (name: string) => page.getByRole('columnheader', { name })
  await expect(head('Note')).toBeVisible()

  await page.getByRole('button', { name: 'Columns' }).click()
  await page.getByRole('switch', { name: 'Note' }).click()
  await page.keyboard.press('Escape')
  await expect(head('Note')).toHaveCount(0)

  const before = await head('Client').boundingBox()
  const handle = await page.getByRole('separator', { name: 'Resize Client column' }).boundingBox()
  if (!before || !handle) throw new Error('The table is not on screen')
  const x = handle.x + handle.width / 2
  await page.mouse.move(x, handle.y + 10)
  await page.mouse.down()
  await page.mouse.move(x + 60, handle.y + 10, { steps: 5 })
  await page.mouse.up()
  const width = async () => (await head('Client').boundingBox())?.width ?? 0
  await expect.poll(width).toBeCloseTo(before.width + 60, -1)

  const resized = await width()
  await page.reload()
  await expect(head('Client')).toBeVisible()
  await expect(head('Note')).toHaveCount(0)
  await expect.poll(width).toBeCloseTo(resized, -1)
})

test('the CSV holds every filtered row', async ({ page }) => {
  await signIn(page, 'Viewer', '/transactions?type=refund&clientId=c3')
  const total = await page.locator('footer').innerText()
  const count = Number(/of ([\d,]+)/.exec(total)?.[1]?.replace(',', ''))
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download CSV' }).click()
  const csv = await readFile(await (await download).path(), 'utf8')
  const lines = csv.split('\r\n')
  expect(count).toBeGreaterThan(0)
  expect(lines).toHaveLength(count + 1)
  expect(lines[1]).toContain('Lumen Dental')
})

test('works without a mouse', async ({ page }) => {
  await signIn(page, 'Viewer', '/transactions')
  const rows = page.locator('tbody tr')
  await rows.first().focus()
  await page.keyboard.press('ArrowDown')
  await expect(rows.nth(1)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: /^Transaction/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(rows.nth(1)).toBeFocused()

  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('Page, client, campaign or action').fill('Lumen')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Lumen Dental', level: 1 })).toBeVisible()
})
