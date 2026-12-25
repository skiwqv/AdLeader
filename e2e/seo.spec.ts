import { expect, test } from '@playwright/test'

test('has everything search engines and link previews ask for', async ({ page, request }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/^AdLedger – /)

  const attribute = (selector: string, name: string) =>
    page.locator(selector).first().getAttribute(name)
  expect(await attribute('meta[name=description]', 'content')).toContain('ad agencies')
  expect(await attribute('link[rel=canonical]', 'href')).toMatch(/^https:.*\/login$/)

  // a missing file would come back as the app's HTML with status 200, so the type matters
  const image = new URL((await attribute('meta[property="og:image"]', 'content')) ?? '').pathname
  const files = {
    [image]: 'image/png',
    '/favicon.ico': 'image/',
    '/favicon.svg': 'image/svg+xml',
    '/apple-touch-icon.png': 'image/png',
    '/icon-192.png': 'image/png',
    '/icon-512.png': 'image/png',
    '/icon-maskable-512.png': 'image/png',
    '/manifest.webmanifest': 'application/manifest+json',
    '/sitemap.xml': 'xml',
    '/robots.txt': 'text/plain',
  }
  for (const [path, type] of Object.entries(files)) {
    const response = await request.get(path)
    expect(response.headers()['content-type'], path).toContain(type)
  }
})
