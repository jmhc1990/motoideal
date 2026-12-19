import { test, expect } from '@playwright/test'
import { MotoIdealPage } from './pages/MotoIdealPage'

test('inicio: tu moto ideal en 7 pasos', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.goto()
  await motoideal.expectHome()
})

test('perfil trail veterano: top 3 completo y dentro de presupuesto', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '8.000 a 15.000', '7.000 a 12.000 €', 'Nueva'])
  await motoideal.expectTop3()
  for (const price of await motoideal.prices()) {
    expect(price).toBeLessThanOrEqual(12000)
  }
})

test('carnet B: nunca recomienda motos de más de 15 CV', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['B', 'Empiezo ahora', '1,65 a 1,75', 'Ciudad', '3.000 a 8.000', '3.000 a 7.000 €', 'Nueva'])
  for (const power of await motoideal.powers()) {
    expect(power).toBeLessThanOrEqual(15)
  }
})

test('presupuesto bajo: pregunta segunda mano en vez de pasarse', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '8.000 a 15.000', 'Hasta 3.000 €', 'Nueva'])
  await motoideal.acceptSecondHand()
})

test('cada moto del top 3 tiene enlaces de segunda mano', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A2', '1 a 3 años', '1,65 a 1,75', 'Viajes', '8.000 a 15.000', '7.000 a 12.000 €', 'Nueva'])
  await motoideal.expectTop3()
  await motoideal.expectUsedLinks()
})

test('resultado con comparativa, coste mensual y motivos', async ({ page }) => {
  const motoideal = new MotoIdealPage(page)
  await motoideal.completeTest(['A', 'Más de 3 años', '1,75 a 1,85', 'Campo', '8.000 a 15.000', '7.000 a 12.000 €', 'Nueva'])
  await expect(page.getByRole('heading', { name: 'Comparativa' })).toBeVisible()
  await expect(page.getByText(/€\/mes de uso estimado/).first()).toBeVisible()
  await expect(page.getByText(/✓/).first()).toBeVisible()
})
