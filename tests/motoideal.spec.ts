import { test, expect } from '@playwright/test'

async function completeTest(page, answers) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Empezar el test' }).click()
  for (const answer of answers) {
    await page.getByRole('button', { name: answer, exact: true }).click()
  }
}

test('inicio: tu moto ideal en 5 pasos', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'MotoIdeal' })).toBeVisible()
  await expect(page.getByText('Tu moto ideal en 5 pasos')).toBeVisible()
})

test('perfil trail veterano: top 3 completo y dentro de presupuesto', async ({ page }) => {
  await completeTest(page, ['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '7.000 a 12.000 €'])
  await expect(page.getByRole('heading', { name: /Tu top 3/ })).toBeVisible()
  await expect(page.locator('.card')).toHaveCount(3)
  const prices = await page.locator('.card .price').allTextContents()
  for (const price of prices) {
    expect(Number(price.replace(/[^\d]/g, ''))).toBeLessThanOrEqual(12000)
  }
})

test('carnet B: nunca recomienda motos de más de 15 CV', async ({ page }) => {
  await completeTest(page, ['B', 'Empiezo ahora', '1,65 a 1,75', 'Ciudad', '3.000 a 7.000 €'])
  const cards = page.locator('.card')
  await expect(cards.first()).toBeVisible()
  for (const text of await cards.allTextContents()) {
    expect(Number(text.match(/(\d+) CV/)?.[1])).toBeLessThanOrEqual(15)
  }
})

test('presupuesto bajo: pregunta segunda mano en vez de pasarse', async ({ page }) => {
  await completeTest(page, ['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', 'Hasta 3.000 €'])
  await expect(page.getByRole('button', { name: 'Sí, segunda mano' })).toBeVisible()
  await page.getByRole('button', { name: 'Sí, segunda mano' }).click()
  await expect(page.getByRole('heading', { name: /segunda mano/ })).toBeVisible()
})

test('cada moto del top 3 tiene enlaces de segunda mano', async ({ page }) => {
  await completeTest(page, ['A2', '1 a 3 años', '1,65 a 1,75', 'Viajes', '7.000 a 12.000 €'])
  await expect(page.locator('.card')).toHaveCount(3)
  await expect(page.getByRole('link', { name: 'Wallapop' })).toHaveCount(3)
})

