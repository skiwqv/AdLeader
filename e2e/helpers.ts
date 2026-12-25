import { expect, type Page } from '@playwright/test'

export async function signIn(page: Page, role: 'Admin' | 'Viewer', path = '/') {
  await page.goto(path)
  await page.getByRole('button', { name: `Continue as ${role}` }).click()
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible()
}
