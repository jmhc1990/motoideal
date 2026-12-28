import { expect, test, type Page } from '@playwright/test'

// El script de visitas solo cuenta en el dominio real, así que en los tests
// servimos la web local como si estuviera en motoideal.es. El beacon de
// Cloudflare se intercepta: ningún test cuenta como visita real.
async function openAsProduction(page: Page, path = '/'): Promise<{ beaconRequests: () => number }> {
  let beaconRequests = 0

  await page.route('https://static.cloudflareinsights.com/**', async (route) => {
    beaconRequests += 1
    await route.fulfill({
      contentType: 'application/javascript',
      body: '',
    })
  })

  await page.route('https://motoideal.es/**', async (route) => {
    const url = new URL(route.request().url())
    const response = await route.fetch({
      url: `http://127.0.0.1:5173${url.pathname}${url.search}`,
    })
    await route.fulfill({ response })
  })

  await page.goto(`https://motoideal.es${path}`)
  return { beaconRequests: () => beaconRequests }
}

test('un visitante normal carga Cloudflare Web Analytics', async ({ page }) => {
  const analytics = await openAsProduction(page)

  await expect.poll(analytics.beaconRequests).toBe(1)
  await expect(page.locator('script[src*="cloudflareinsights.com/beacon"]')).toHaveAttribute(
    'data-cf-beacon',
    /382ab80571a34c599324e115889f091f/,
  )
})

test('?interno=1 marca el dispositivo y no cuenta la visita', async ({ page }) => {
  const analytics = await openAsProduction(page, '/?interno=1')

  await expect(page).toHaveURL('https://motoideal.es/')
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('motoIdealInterno')))
    .toBe('1')
  expect(analytics.beaconRequests()).toBe(0)
})

test('un dispositivo marcado sigue sin contar hasta ?interno=0', async ({ page }) => {
  const analytics = await openAsProduction(page, '/?interno=1')
  expect(analytics.beaconRequests()).toBe(0)

  await page.goto('https://motoideal.es/')
  expect(analytics.beaconRequests()).toBe(0)

  await page.goto('https://motoideal.es/?interno=0')
  await expect.poll(analytics.beaconRequests).toBe(1)
})
