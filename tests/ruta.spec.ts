import { expect, test, type Page } from '@playwright/test'

// Ruta a tu moto (tanda 1): botón aparte en portada, sin tocar el test.
// Cada caso cubre una regla de carnet que Jose debe poder defender:
// B con más de 3 años, limitable con A2 y escalera A2 -> A.

async function abrirRuta(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /Ruta a tu moto/ }).click()
  await expect(page.getByRole('heading', { name: 'Ruta a tu moto' })).toBeVisible()
}

async function verRuta(page: Page) {
  await page.getByRole('button', { name: 'Ver mi ruta' }).click()
  await expect(page.locator('.ruta-result')).toBeVisible()
}

test('el botón de Ruta es aparte y el test sigue empezando igual', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: /Empezar mi test/ })).toBeVisible()
  await abrirRuta(page)
  await page.getByRole('button', { name: 'Volver a la página principal' }).click()
  await page.getByRole('button', { name: /Empezar mi test/ }).click()
  await expect(page.getByText('Paso 1 de 10')).toBeVisible()
})

test('con B de más de 3 años, la X-ADV pasa por 125 hoy y A2 limitada', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('Honda X-ADV 750')
  await page.locator('#ruta-edad').fill('30')
  await page.locator('#ruta-carnet').selectOption('B')
  await page.locator('#ruta-anos').fill('5')
  await page.locator('#ruta-provincia').selectOption('Málaga')
  await verRuta(page)

  const resultado = page.locator('.ruta-result')
  await expect(resultado).toContainText('Hoy ya puedes llevar una 125')
  await expect(resultado).toContainText('Sácate el carnet A2')
  await expect(resultado).toContainText('limitada a 47 CV')
  await expect(resultado).toContainText('Coste orientativo de la ruta en Málaga')
  await expect(resultado).toContainText('Siguiente paso')
})

test('sin carnet y 19 años, la MT-07 va A2 limitada y luego A', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('Yamaha MT-07')
  await page.locator('#ruta-edad').fill('19')
  await verRuta(page)

  const resultado = page.locator('.ruta-result')
  await expect(resultado).toContainText('Necesitas el carnet A')
  await expect(resultado).toContainText('Sácate el carnet A2')
  await expect(resultado).toContainText('Sácate el carnet A')
  await expect(resultado).toContainText('Moto puente')
})

test('con A2, la TMAX 560 ya se puede llevar sin limitar', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('Yamaha TMAX 560')
  await page.locator('#ruta-edad').fill('25')
  await page.locator('#ruta-carnet').selectOption('A2')
  await verRuta(page)

  await expect(page.locator('.ruta-result')).toContainText('Hoy ya puedes llevarla')
})

test('la provincia es opcional y los costes salen en rangos', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('Honda X-ADV 750')
  await page.locator('#ruta-edad').fill('30')
  await page.locator('#ruta-carnet').selectOption('B')
  await page.locator('#ruta-anos').fill('1')
  await verRuta(page)

  const resultado = page.locator('.ruta-result')
  // Con solo 1 año de B todavía no puede llevar una 125.
  await expect(resultado).not.toContainText('Hoy ya puedes llevar una 125')
  await expect(resultado).toContainText('500–900 € orientativo')
  await expect(page.locator('.ruta')).toContainText('sin precio cerrado')
})

test('un modelo fuera del catálogo avisa y no calcula nada', async ({ page }) => {
  await abrirRuta(page)
  await page.locator('#ruta-moto').fill('Moto Inventada 9000')
  await page.locator('#ruta-edad').fill('30')
  await page.getByRole('button', { name: 'Ver mi ruta' }).click()

  await expect(page.locator('.ruta-error')).toBeVisible()
  await expect(page.locator('.ruta-result')).toHaveCount(0)
})
