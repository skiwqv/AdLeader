import { expect, test } from '@playwright/test'
import { signIn } from './helpers'

test('sign in and see the dashboard', async ({ page }) => {
  await signIn(page, 'Admin')
  await expect(page).toHaveURL('/dashboard')
  await expect(page.getByRole('link', { name: /^Revenue/ })).toContainText('$')
  await expect(page.getByRole('img', { name: /Spend and revenue by day/ })).toBeVisible()

  await page.getByRole('button', { name: '7 days' }).click()
  await expect(page).toHaveURL('/dashboard?period=7')
})

test('filter transactions and open the same view from a link', async ({ page, context }) => {
  await signIn(page, 'Viewer', '/transactions')
  await page.getByRole('button', { name: 'Refund' }).click()
  await page.getByRole('button', { name: 'Client', exact: true }).first().click()
  await page.getByRole('option', { name: /Lumen Dental/ }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('searchbox').fill('invalid')
  await page.getByRole('columnheader', { name: 'Amount' }).getByRole('button').first().click()
  await expect(page).toHaveURL(/type=refund/)
  await expect(page).toHaveURL(/clientId=c3/)
  await expect(page).toHaveURL(/q=invalid/)
  await expect(page).toHaveURL(/sort=amount/)

  const rows = page.locator('tbody tr')
  await expect(rows.first()).toContainText('Invalid clicks')
  const expected = await rows.allInnerTexts()

  const other = await context.newPage()
  await other.goto(page.url())
  await expect(other.getByRole('button', { name: 'Refund' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(other.getByRole('searchbox')).toHaveValue('invalid')
  await expect.poll(() => other.locator('tbody tr').allInnerTexts()).toEqual(expected)
})

test('create a campaign', async ({ page }) => {
  await signIn(page, 'Admin', '/campaigns')
  await page.getByRole('link', { name: 'New campaign' }).click()
  const form = page.getByRole('dialog', { name: 'New campaign' })
  await form.getByLabel('Name').fill('Spring launch')
  await form.getByLabel('Client').click()
  await page
    .getByRole('listbox')
    .getByRole('option', { name: /Lumen Dental/ })
    .click()
  await form.getByText('Meta').click()
  await form.getByLabel('Budget').fill('12500')
  await form.getByRole('button', { name: 'Create campaign' }).click()

  await expect(page.getByRole('heading', { name: 'Spring launch', level: 1 })).toBeVisible()
  await expect(page.getByText('$0 of $12,500')).toBeVisible()
  await page.getByRole('link', { name: 'Campaigns' }).first().click()
  await page.getByRole('searchbox').fill('Spring launch')
  await expect(page.locator('tbody tr')).toHaveCount(1)
})

test('a viewer sees no way to edit', async ({ page }) => {
  await signIn(page, 'Viewer', '/campaigns')
  await expect(page.locator('tbody tr').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'New campaign' })).toHaveCount(0)

  await page.locator('tbody tr').first().click()
  await expect(page.getByRole('heading', { name: 'Latest transactions' })).toBeVisible()
  for (const name of ['Edit', 'Pause', 'Delete campaign']) {
    await expect(
      page.getByRole('button', { name }).or(page.getByRole('link', { name })),
    ).toHaveCount(0)
  }
  await page.goto('/campaigns/k1/edit')
  await expect(page).toHaveURL('/campaigns/k1')
})
