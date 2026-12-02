import { expect, test } from '@playwright/test'

test('production app shell and install assets remain available offline', async ({ page, context, request }) => {
  const manifestResponse = await request.get('manifest.webmanifest')
  expect(manifestResponse.ok()).toBeTruthy()
  const manifest = await manifestResponse.json() as { start_url: string; icons: Array<{ src: string; sizes: string; type: string }> }
  expect(manifest.start_url).toBe('/shifty-demo/')
  for (const size of ['192x192', '512x512']) {
    const icon = manifest.icons.find(item => item.sizes === size && item.type === 'image/png')
    expect(icon).toBeDefined()
    expect((await request.get(`http://127.0.0.1:5176${icon!.src}`)).ok()).toBeTruthy()
  }
  await page.goto('./')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Try the demo' })).toBeVisible()
  await expect(page.getByText('You’re offline.', { exact: false })).toBeVisible()
})
